// 玩家市場引擎（data/market.json 原子存檔、匿名掛單、價格上下限、8% 手續費、近期均價、隨機 15-45s 上架延遲、通關門檻、離線收益領取、48h 自動下架與序列化交易鎖）
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import * as db from './db.js';
import {
  GEAR_RARITIES, TOWER_GEAR_MAX_BAG, TOWER_DEFS,
  normalizeTowerGearBag, normalizeTowerGearEquipped, normalizeClearedStages,
} from './shared/world.js';
import { playerLevelFromExp } from './shared/progression.js';
import {
  MAGIC_CORES, MAGIC_CORE_KEYS, normalizeMagicCores,
  CORE_MATERIALS, CORE_MATERIAL_KEYS, normalizeMaterials,
  BOSS_COSMETICS, BOSS_COSMETIC_KEYS, normalizeBossCosmetics,
  PLANT_CORE_DEFS, PLANT_CORE_MAX_BAG, normalizePlantCores, normalizeEquippedPlantCoreId,
} from './shared/plant-cores.js';

export const MARKET_ALLOWED_KINDS = ['tower_gear', 'magic_core', 'core_material', 'plant_core', 'boss_cosmetic'];

export const MARKET_TAX_RATE = 0.08;
export const MARKET_LISTING_TTL_MS = 48 * 3600 * 1000;
export const MARKET_MAX_ACTIVE_PER_SELLER = 15;
export const MARKET_RECENT_SALES_CAP = 20;
export const MARKET_SALE_LOG_CAP = 30;

// 各類別／稀有度系統價格上下限（同時預留第 4 批魔核、核心材料、植核、Boss 3D 塔飾品）
export const MARKET_PRICE_BANDS = {
  tower_gear: {
    uncommon:  { min: 10,  max: 120,  lvMaxBonus: 10 },
    rare:      { min: 25,  max: 300,  lvMaxBonus: 20 },
    epic:      { min: 60,  max: 800,  lvMaxBonus: 40 },
    legendary: { min: 150, max: 2000, lvMaxBonus: 80 },
    mythic:    { min: 350, max: 5000, lvMaxBonus: 150 },
  },
  // Batch 4 plug-in ready
  magic_core: {
    uncommon:  { min: 15,  max: 150,  lvMaxBonus: 0 },
    rare:      { min: 40,  max: 400,  lvMaxBonus: 0 },
    epic:      { min: 100, max: 1000, lvMaxBonus: 0 },
    legendary: { min: 250, max: 2500, lvMaxBonus: 0 },
    mythic:    { min: 600, max: 6000, lvMaxBonus: 0 },
  },
  core_material: {
    uncommon:  { min: 5,   max: 80,   lvMaxBonus: 0 },
    rare:      { min: 15,  max: 200,  lvMaxBonus: 0 },
    epic:      { min: 40,  max: 500,  lvMaxBonus: 0 },
    legendary: { min: 100, max: 1200, lvMaxBonus: 0 },
    mythic:    { min: 250, max: 3000, lvMaxBonus: 0 },
  },
  plant_core: {
    uncommon:  { min: 20,  max: 200,  lvMaxBonus: 15 },
    rare:      { min: 50,  max: 500,  lvMaxBonus: 30 },
    epic:      { min: 120, max: 1200, lvMaxBonus: 60 },
    legendary: { min: 300, max: 3000, lvMaxBonus: 120 },
    mythic:    { min: 700, max: 7000, lvMaxBonus: 200 },
  },
  boss_cosmetic: {
    epic:      { min: 150, max: 1800, lvMaxBonus: 0 },
    legendary: { min: 300, max: 3500, lvMaxBonus: 0 },
    mythic:    { min: 600, max: 8000, lvMaxBonus: 0 },
  },
};

function getMarketFilePath() {
  return process.env.VOXEL_MARKET_FILE || path.join(db.getDataDir(), 'market.json');
}

let stateCache = null;
let writeChain = Promise.resolve();
let marketTxChain = Promise.resolve();

export function withMarketLock(fn) {
  const next = marketTxChain.catch(() => {}).then(fn);
  marketTxChain = next.catch(() => {});
  return next;
}

async function atomicWriteAsync(filePath, contents) {
  const dir = path.dirname(filePath);
  await fs.promises.mkdir(dir, { recursive: true });
  const tmp = `${filePath}.tmp.${process.pid}.${crypto.randomBytes(4).toString('hex')}`;
  await fs.promises.writeFile(tmp, contents, 'utf8');
  await fs.promises.rename(tmp, filePath);
}

function defaultState() {
  return {
    version: 1,
    nextListingId: 1,
    listings: [],
    recentSales: {},
    pendingEarnings: {},
  };
}

function loadMarketState() {
  if (stateCache) return stateCache;
  const filePath = getMarketFilePath();
  if (fs.existsSync(filePath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
      if (parsed && typeof parsed === 'object') {
        stateCache = {
          version: Number(parsed.version) || 1,
          nextListingId: Math.max(1, Number(parsed.nextListingId) || 1),
          listings: Array.isArray(parsed.listings) ? parsed.listings : [],
          recentSales: parsed.recentSales && typeof parsed.recentSales === 'object' ? parsed.recentSales : {},
          pendingEarnings: parsed.pendingEarnings && typeof parsed.pendingEarnings === 'object' ? parsed.pendingEarnings : {},
        };
        return stateCache;
      }
    } catch (e) {
      console.error('[market] load failed, starting fresh:', e.message);
    }
  }
  stateCache = defaultState();
  return stateCache;
}

function saveMarketState() {
  const data = JSON.stringify(loadMarketState(), null, 1);
  const filePath = getMarketFilePath();
  writeChain = writeChain.then(() => atomicWriteAsync(filePath, data)).catch((e) => {
    console.error('[market] save failed:', e.message);
  });
  return writeChain;
}

export function initMarket() {
  loadMarketState();
}

export function computeMarketTax(price) {
  const p = Math.max(0, Math.round(Number(price) || 0));
  const tax = p > 0 ? Math.max(1, Math.ceil(p * MARKET_TAX_RATE)) : 0;
  const net = Math.max(0, p - tax);
  return { gross: p, tax, net };
}

export function computeListingDelayMs() {
  if (process.env.MARKET_LISTING_DELAY_MS !== undefined && process.env.MARKET_LISTING_DELAY_MS !== '') {
    const ov = Number(process.env.MARKET_LISTING_DELAY_MS);
    if (Number.isFinite(ov) && ov >= 0) return Math.round(ov);
  }
  return 15000 + Math.floor(Math.random() * 30001); // 15s ~ 45s 隨機延遲，防私下指定秒拉
}

export function getPriceBand(itemKind, itemData, quantity = 1) {
  const kindTable = MARKET_PRICE_BANDS[itemKind] || MARKET_PRICE_BANDS.tower_gear;
  const rarity = (itemData && itemData.rarity) || 'uncommon';
  const base = kindTable[rarity] || kindTable.uncommon || kindTable.rare || kindTable.epic || { min: 10, max: 500, lvMaxBonus: 0 };
  const lv = Math.max(0, Math.min(20, Math.round(Number(itemData && itemData.level) || 0)));
  const qty = Math.max(1, Math.min(50, Math.round(Number(quantity) || 1)));
  return {
    min: base.min * qty,
    max: (base.max + lv * (base.lvMaxBonus || 0)) * qty,
  };
}

export function itemKeyOf(itemKind, itemData) {
  if (itemKind === 'tower_gear') {
    const tpl = (itemData && itemData.templateId) || 'unknown';
    const rar = (itemData && itemData.rarity) || 'uncommon';
    return `${tpl}:${rar}`;
  }
  if (itemKind === 'plant_core') {
    const tt = (itemData && itemData.towerType) || 'mg';
    const rar = (itemData && itemData.rarity) || 'rare';
    return `${tt}:${rar}`;
  }
  const key = (itemData && (itemData.key || itemData.templateId || itemData.id)) || 'item';
  const rar = (itemData && itemData.rarity) || 'uncommon';
  return `${key}:${rar}`;
}

export function salesBucketKey(itemKind, itemKey) {
  return `${itemKind}::${itemKey}`;
}

export function getRecentAvgPrice(itemKind, itemKey) {
  const st = loadMarketState();
  const list = st.recentSales[salesBucketKey(itemKind, itemKey)];
  if (!Array.isArray(list) || !list.length) return null;
  let sum = 0;
  for (const s of list) sum += Number(s.price) || 0;
  return Math.round(sum / list.length);
}

function recordSalePrice(st, itemKind, itemKey, price, qty = 1) {
  const bk = salesBucketKey(itemKind, itemKey);
  if (!Array.isArray(st.recentSales[bk])) st.recentSales[bk] = [];
  st.recentSales[bk].push({ price: Math.round(price), qty: qty || 1, soldAt: Date.now() });
  if (st.recentSales[bk].length > MARKET_RECENT_SALES_CAP) {
    st.recentSales[bk] = st.recentSales[bk].slice(-MARKET_RECENT_SALES_CAP);
  }
}

export function canAccountListOnMarket(profile) {
  if (!profile) return { ok: false, reason: '請先登入正式帳號才能在市場上架商品' };
  const cleared = normalizeClearedStages(profile.clearedStages);
  const gamesCleared = Number(profile.careerStats && profile.careerStats.gamesCleared) || 0;
  const bestWave = Number(profile.bestWave) || 0;
  const lvInfo = playerLevelFromExp(profile.playerExp || 0);
  if (cleared.length >= 1 || gamesCleared >= 1 || bestWave >= 5 || (lvInfo && lvInfo.level >= 2)) {
    return { ok: true, reason: '' };
  }
  return { ok: false, reason: '需先通關至少 1 個關卡（或達到角色 Lv.2）才能在玩家市場上架商品' };
}

function equippedIdSet(eq) {
  const s = new Set();
  if (!eq || typeof eq !== 'object') return s;
  for (const arr of Object.values(eq)) {
    if (Array.isArray(arr)) for (const id of arr) if (typeof id === 'string') s.add(id);
  }
  return s;
}

export function getPendingEarningsSummary(accountKey) {
  const key = String(accountKey || '').trim().toLowerCase();
  if (!key) return { amount: 0, count: 0, logs: [] };
  const st = loadMarketState();
  const entry = st.pendingEarnings[key];
  if (!entry) return { amount: 0, count: 0, logs: [] };
  const logs = Array.isArray(entry.logs) ? entry.logs : [];
  return {
    amount: Math.max(0, Math.round(Number(entry.amount) || 0)),
    count: logs.length,
    logs: logs.slice(0, MARKET_SALE_LOG_CAP),
  };
}

// 匿名瀏覽清單（絕對不回傳 sellerAccount 或賣家名稱）
export function browseListings(viewerAccount, opts = {}) {
  const st = loadMarketState();
  const now = Date.now();
  const viewer = String(viewerAccount || '').trim().toLowerCase();
  const q = String(opts.query || '').trim().toLowerCase();
  const kindFilter = String(opts.itemKind || 'all');
  const rarityFilter = String(opts.rarity || 'all');
  const towerFilter = String(opts.towerType || 'all');
  const sort = String(opts.sort || 'price_asc');

  const items = [];
  for (const l of st.listings) {
    if (l.status !== 'active') continue;
    if (l.expiresAt <= now) continue;
    if (l.visibleAt > now) continue; // 上架隨機延遲期間對所有買家隱藏
    if (kindFilter !== 'all' && l.itemKind !== kindFilter) continue;
    const d = l.itemData || {};
    if (rarityFilter !== 'all' && d.rarity !== rarityFilter) continue;
    if (towerFilter !== 'all' && d.towerType !== towerFilter) continue;
    if (q) {
      const hay = [
        d.name || '',
        d.traitDesc || '',
        d.towerType && TOWER_DEFS[d.towerType] ? TOWER_DEFS[d.towerType].name : '',
        GEAR_RARITIES[d.rarity] ? GEAR_RARITIES[d.rarity].name : '',
      ].join(' ').toLowerCase();
      if (!hay.includes(q)) continue;
    }
    items.push({
      id: l.id,
      isMine: !!viewer && l.sellerAccount === viewer,
      itemKind: l.itemKind,
      itemKey: l.itemKey,
      itemData: l.itemData,
      quantity: l.quantity || 1,
      price: l.price,
      createdAt: l.createdAt,
      expiresAt: l.expiresAt,
      recentAvgPrice: getRecentAvgPrice(l.itemKind, l.itemKey),
      priceBand: getPriceBand(l.itemKind, l.itemData, l.quantity || 1),
    });
  }

  if (sort === 'price_desc') items.sort((a, b) => b.price - a.price || b.createdAt - a.createdAt);
  else if (sort === 'newest') items.sort((a, b) => b.createdAt - a.createdAt || a.price - b.price);
  else items.sort((a, b) => a.price - b.price || b.createdAt - a.createdAt);

  return items.slice(0, 120);
}


function takeListingItemFromMeta(meta, itemKind, cleanId, rawQty = 1) {
  if (itemKind === 'tower_gear') {
    const bag = normalizeTowerGearBag(meta.towerGearBag);
    const eq = normalizeTowerGearEquipped(meta.towerGearEquipped, bag);
    const eqIds = equippedIdSet(eq);
    const idx = bag.findIndex((g) => g.id === cleanId);
    if (idx < 0) return { ok: false, error: '背包中找不到該件裝備' };
    const g = bag[idx];
    if (eqIds.has(g.id)) return { ok: false, error: '已裝備在防禦塔上的裝備不能上架，請先卸下' };
    if (g.locked) return { ok: false, error: '已鎖定的裝備不能上架，請先解鎖' };
    return {
      ok: true,
      itemData: { ...g },
      quantity: 1,
      commit: () => { bag.splice(idx, 1); meta.towerGearBag = bag; meta.towerGearEquipped = eq; },
    };
  }
  if (itemKind === 'magic_core') {
    const def = MAGIC_CORES[cleanId];
    if (!def) return { ok: false, error: '無效的魔核類型' };
    const qty = Math.max(1, Math.min(10, Math.round(Number(rawQty) || 1)));
    const mc = normalizeMagicCores(meta.magicCores);
    if ((mc[cleanId] || 0) < qty) return { ok: false, error: `${def.name}數量不足（持有 ${mc[cleanId] || 0}）` };
    const itemData = { key: def.key, name: def.name, icon: def.icon, race: def.race, rarity: def.rarity, desc: def.desc };
    return {
      ok: true,
      itemData,
      quantity: qty,
      commit: () => { mc[cleanId] -= qty; meta.magicCores = mc; },
    };
  }
  if (itemKind === 'core_material') {
    const def = CORE_MATERIALS[cleanId];
    if (!def) return { ok: false, error: '無效的核心材料類型' };
    const qty = Math.max(1, Math.min(20, Math.round(Number(rawQty) || 1)));
    const mats = normalizeMaterials(meta.materials);
    if ((mats[cleanId] || 0) < qty) return { ok: false, error: `${def.name}數量不足（持有 ${mats[cleanId] || 0}）` };
    const itemData = { key: def.key, name: def.name, icon: def.icon, rarity: def.rarity, desc: def.desc };
    return {
      ok: true,
      itemData,
      quantity: qty,
      commit: () => { mats[cleanId] -= qty; meta.materials = mats; },
    };
  }
  if (itemKind === 'plant_core') {
    const cores = normalizePlantCores(meta.plantCores);
    const eqId = normalizeEquippedPlantCoreId(meta.equippedPlantCoreId, cores);
    const idx = cores.findIndex((c) => c.id === cleanId);
    if (idx < 0) return { ok: false, error: '找不到該顆植核' };
    if (cores[idx].id === eqId) return { ok: false, error: '目前裝備中的王牌植核不能上架，請先卸下' };
    const c = cores[idx];
    return {
      ok: true,
      itemData: { ...c, traits: (c.traits || []).map((t) => ({ ...t })), records: { ...(c.records || {}) } },
      quantity: 1,
      commit: () => { cores.splice(idx, 1); meta.plantCores = cores; meta.equippedPlantCoreId = normalizeEquippedPlantCoreId(eqId, cores); },
    };
  }
  if (itemKind === 'boss_cosmetic') {
    const def = BOSS_COSMETICS[cleanId];
    if (!def) return { ok: false, error: '無效的 Boss 3D 塔飾品' };
    const bc = normalizeBossCosmetics(meta.bossCosmetics);
    if ((bc.owned[cleanId] || 0) < 1) return { ok: false, error: `尚未擁有 ${def.name}` };
    const itemData = { key: def.key, name: def.name, icon: def.icon, race: def.race, rarity: def.rarity, desc: def.desc };
    return {
      ok: true,
      itemData,
      quantity: 1,
      commit: () => {
        bc.owned[cleanId] = Math.max(0, (bc.owned[cleanId] || 0) - 1);
        if (bc.owned[cleanId] <= 0) {
          delete bc.owned[cleanId];
          for (const [tt, ck] of Object.entries(bc.equipped)) {
            if (ck === cleanId) delete bc.equipped[tt];
          }
        }
        meta.bossCosmetics = bc;
      },
    };
  }
  return { ok: false, error: '不支援的商品類別' };
}

function grantListingItemToMeta(meta, itemKind, itemData, quantity = 1, ignoreCap = false) {
  const qty = Math.max(1, Math.round(Number(quantity) || 1));
  if (itemKind === 'tower_gear') {
    const bag = normalizeTowerGearBag(meta.towerGearBag);
    if (!ignoreCap && bag.length >= TOWER_GEAR_MAX_BAG) {
      return { ok: false, error: `裝備背包已滿（${TOWER_GEAR_MAX_BAG} 件），請先清出空間` };
    }
    bag.push({ ...itemData });
    meta.towerGearBag = bag;
    return { ok: true };
  }
  if (itemKind === 'magic_core') {
    const k = itemData && itemData.key;
    if (!MAGIC_CORES[k]) return { ok: false, error: '魔核資料異常' };
    const mc = normalizeMagicCores(meta.magicCores);
    mc[k] = Math.min(9999, (mc[k] || 0) + qty);
    meta.magicCores = mc;
    return { ok: true };
  }
  if (itemKind === 'core_material') {
    const k = itemData && itemData.key;
    if (!CORE_MATERIALS[k]) return { ok: false, error: '材料資料異常' };
    const mats = normalizeMaterials(meta.materials);
    mats[k] = Math.min(99999, (mats[k] || 0) + qty);
    meta.materials = mats;
    return { ok: true };
  }
  if (itemKind === 'plant_core') {
    const cores = normalizePlantCores(meta.plantCores);
    if (!ignoreCap && cores.length >= PLANT_CORE_MAX_BAG) {
      return { ok: false, error: `植核背包已滿（${PLANT_CORE_MAX_BAG} 顆），請先清出空間` };
    }
    cores.push({ ...itemData });
    meta.plantCores = cores;
    return { ok: true };
  }
  if (itemKind === 'boss_cosmetic') {
    const k = itemData && itemData.key;
    if (!BOSS_COSMETICS[k]) return { ok: false, error: '飾品資料異常' };
    const bc = normalizeBossCosmetics(meta.bossCosmetics);
    bc.owned[k] = Math.min(999, (bc.owned[k] || 0) + qty);
    meta.bossCosmetics = bc;
    return { ok: true };
  }
  return { ok: false, error: '未知商品類別' };
}

export function getMyMarketState(accountKey, profile) {
  const key = String(accountKey || '').trim().toLowerCase();
  const st = loadMarketState();
  const now = Date.now();
  const myListings = st.listings
    .filter((l) => l.sellerAccount === key && l.status === 'active' && l.expiresAt > now)
    .sort((a, b) => b.createdAt - a.createdAt)
    .map((l) => ({
      id: l.id,
      itemKind: l.itemKind,
      itemKey: l.itemKey,
      itemData: l.itemData,
      quantity: l.quantity || 1,
      price: l.price,
      createdAt: l.createdAt,
      visibleAt: l.visibleAt,
      expiresAt: l.expiresAt,
      isVisible: l.visibleAt <= now,
      visibleInSec: Math.max(0, Math.ceil((l.visibleAt - now) / 1000)),
      recentAvgPrice: getRecentAvgPrice(l.itemKind, l.itemKey),
      taxPreview: computeMarketTax(l.price),
    }));

  const pending = getPendingEarningsSummary(key);
  const gate = canAccountListOnMarket(profile);

  // 可上架背包物品（目前為防禦塔裝備：未裝備、未鎖定）
  const tradableItems = [];
  if (profile) {
    const bag = normalizeTowerGearBag(profile.towerGearBag);
    const eqIds = equippedIdSet(normalizeTowerGearEquipped(profile.towerGearEquipped, bag));
    for (const g of bag) {
      if (eqIds.has(g.id) || g.locked) continue;
      const ik = itemKeyOf('tower_gear', g);
      tradableItems.push({
        itemKind: 'tower_gear',
        itemId: g.id,
        itemKey: ik,
        itemData: g,
        quantity: 1,
        maxQty: 1,
        priceBand: getPriceBand('tower_gear', g, 1),
        recentAvgPrice: getRecentAvgPrice('tower_gear', ik),
      });
    }
    // 五大種族未鑑定魔核
    const mc = normalizeMagicCores(profile.magicCores);
    for (const k of MAGIC_CORE_KEYS) {
      if ((mc[k] || 0) <= 0) continue;
      const def = MAGIC_CORES[k];
      const itemData = { key: def.key, name: def.name, icon: def.icon, race: def.race, rarity: def.rarity, desc: def.desc };
      const ik = itemKeyOf('magic_core', itemData);
      tradableItems.push({
        itemKind: 'magic_core',
        itemId: k,
        itemKey: ik,
        itemData,
        quantity: 1,
        maxQty: Math.min(10, mc[k]),
        ownedQty: mc[k],
        priceBand: getPriceBand('magic_core', itemData, 1),
        recentAvgPrice: getRecentAvgPrice('magic_core', ik),
      });
    }
    // 四大核心材料
    const mats = normalizeMaterials(profile.materials);
    for (const k of CORE_MATERIAL_KEYS) {
      if ((mats[k] || 0) <= 0) continue;
      const def = CORE_MATERIALS[k];
      const itemData = { key: def.key, name: def.name, icon: def.icon, rarity: def.rarity, desc: def.desc };
      const ik = itemKeyOf('core_material', itemData);
      tradableItems.push({
        itemKind: 'core_material',
        itemId: k,
        itemKey: ik,
        itemData,
        quantity: 1,
        maxQty: Math.min(20, mats[k]),
        ownedQty: mats[k],
        priceBand: getPriceBand('core_material', itemData, 1),
        recentAvgPrice: getRecentAvgPrice('core_material', ik),
      });
    }
    // 未裝備的植核
    const cores = normalizePlantCores(profile.plantCores);
    const eqCoreId = normalizeEquippedPlantCoreId(profile.equippedPlantCoreId, cores);
    for (const c of cores) {
      if (c.id === eqCoreId) continue;
      const ik = itemKeyOf('plant_core', c);
      tradableItems.push({
        itemKind: 'plant_core',
        itemId: c.id,
        itemKey: ik,
        itemData: c,
        quantity: 1,
        maxQty: 1,
        priceBand: getPriceBand('plant_core', c, 1),
        recentAvgPrice: getRecentAvgPrice('plant_core', ik),
      });
    }
    // Boss 專屬 3D 塔飾品
    const bc = normalizeBossCosmetics(profile.bossCosmetics);
    for (const k of BOSS_COSMETIC_KEYS) {
      if ((bc.owned[k] || 0) <= 0) continue;
      const def = BOSS_COSMETICS[k];
      const itemData = { key: def.key, name: def.name, icon: def.icon, race: def.race, rarity: def.rarity, desc: def.desc };
      const ik = itemKeyOf('boss_cosmetic', itemData);
      tradableItems.push({
        itemKind: 'boss_cosmetic',
        itemId: k,
        itemKey: ik,
        itemData,
        quantity: 1,
        maxQty: 1,
        ownedQty: bc.owned[k],
        priceBand: getPriceBand('boss_cosmetic', itemData, 1),
        recentAvgPrice: getRecentAvgPrice('boss_cosmetic', ik),
      });
    }
  }

  return {
    myListings,
    pendingEarnings: pending.amount,
    saleLogs: pending.logs,
    tradableItems,
    canList: gate.ok,
    listGateReason: gate.reason,
    taxRate: MARKET_TAX_RATE,
    maxActiveListings: MARKET_MAX_ACTIVE_PER_SELLER,
    serverNow: now,
  };
}

export async function createListing({ accountKey, itemKind = 'tower_gear', itemId, quantity = 1, price, auditLog }) {
  const key = String(accountKey || '').trim().toLowerCase();
  if (!key) return { ok: false, error: '請先登入正式帳號才能上架商品' };
  if (!MARKET_ALLOWED_KINDS.includes(itemKind)) return { ok: false, error: '目前尚未開放此類別物品上架' };
  const cleanId = String(itemId || '').trim();
  const cleanPrice = Math.round(Number(price));
  if (!cleanId) return { ok: false, error: '請選擇要上架的物品' };
  if (!Number.isFinite(cleanPrice) || cleanPrice <= 0) return { ok: false, error: '請輸入有效的正整數市場幣價格' };

  return withMarketLock(() => db.withAccountLock(key, async () => {
    const st = loadMarketState();
    const now = Date.now();
    const activeMine = st.listings.filter((l) => l.sellerAccount === key && l.status === 'active' && l.expiresAt > now);
    if (activeMine.length >= MARKET_MAX_ACTIVE_PER_SELLER) {
      return { ok: false, error: `同時最多只能上架 ${MARKET_MAX_ACTIVE_PER_SELLER} 件商品，請先下架或等售出` };
    }

    const upRes = await db.updateMeta(key, () => ({ ok: true }));
    if (!upRes || !upRes.ok || !upRes.profile) return { ok: false, error: (upRes && upRes.error) || '找不到帳號資料' };
    const gate = canAccountListOnMarket(upRes.profile);
    if (!gate.ok) return { ok: false, error: gate.reason };

    let pickedItem = null;
    let pickedQty = 1;
    let bandErr = null;
    const mutRes = await db.updateMeta(key, (meta) => {
      const taken = takeListingItemFromMeta(meta, itemKind, cleanId, quantity);
      if (!taken.ok) return taken;
      const band = getPriceBand(itemKind, taken.itemData, taken.quantity);
      if (cleanPrice < band.min || cleanPrice > band.max) {
        bandErr = `此物品系統允許定價區間為 ${band.min} ～ ${band.max} 市場幣（防異常轉移）`;
        return { ok: false, error: bandErr };
      }
      taken.commit();
      pickedItem = taken.itemData;
      pickedQty = taken.quantity;
      return { ok: true };
    });

    if (!mutRes || !mutRes.ok || !pickedItem) {
      return { ok: false, error: bandErr || (mutRes && mutRes.error) || '上架失敗' };
    }

    const delayMs = computeListingDelayMs();
    const listing = {
      id: 'mkt_' + (st.nextListingId++),
      sellerAccount: key,
      itemKind,
      itemKey: itemKeyOf(itemKind, pickedItem),
      itemData: pickedItem,
      quantity: pickedQty,
      price: cleanPrice,
      createdAt: now,
      visibleAt: now + delayMs,
      expiresAt: now + MARKET_LISTING_TTL_MS,
      status: 'active',
    };
    st.listings.push(listing);
    await saveMarketState();

    if (auditLog) {
      auditLog('market_list', {
        listingId: listing.id, seller: key, itemKind: listing.itemKind, itemKey: listing.itemKey,
        itemId: pickedItem.id, price: listing.price, delayMs,
      });
    }

    return { ok: true, listing, profile: mutRes.profile, delayMs };
  }));
}

export async function cancelListing({ accountKey, listingId, auditLog }) {
  const key = String(accountKey || '').trim().toLowerCase();
  const id = String(listingId || '').trim();
  if (!key || !id) return { ok: false, error: '無效的下架請求' };

  return withMarketLock(() => db.withAccountLock(key, async () => {
    const st = loadMarketState();
    const listing = st.listings.find((l) => l.id === id);
    if (!listing) return { ok: false, error: '找不到此筆上架商品' };
    if (listing.sellerAccount !== key) return { ok: false, error: '只能下架自己的商品' };
    if (listing.status !== 'active') return { ok: false, error: '此商品已售出或已下架' };

    const mutRes = await db.updateMeta(key, (meta) => {
      return grantListingItemToMeta(meta, listing.itemKind, listing.itemData, listing.quantity || 1, false);
    });

    if (!mutRes || !mutRes.ok) return { ok: false, error: (mutRes && mutRes.error) || '下架失敗' };

    listing.status = 'cancelled';
    listing.cancelledAt = Date.now();
    await saveMarketState();

    if (auditLog) {
      auditLog('market_cancel', {
        listingId: listing.id, seller: key, itemKind: listing.itemKind, itemKey: listing.itemKey, price: listing.price,
      });
    }

    return { ok: true, listing, profile: mutRes.profile };
  }));
}

export async function buyListing({ buyerAccount, listingId, auditLog }) {
  const buyer = String(buyerAccount || '').trim().toLowerCase();
  const id = String(listingId || '').trim();
  if (!buyer || !id) return { ok: false, error: '請先登入正式帳號才能購買商品' };

  return withMarketLock(async () => {
    const st = loadMarketState();
    const now = Date.now();
    const listing = st.listings.find((l) => l.id === id);
    if (!listing || listing.status !== 'active') return { ok: false, error: '此商品已被買走或已下架' };
    if (listing.expiresAt <= now) return { ok: false, error: '此商品已過期下架' };
    if (listing.visibleAt > now) return { ok: false, error: '此商品尚未通過上架驗證，請稍後再試' };
    if (listing.sellerAccount === buyer) return { ok: false, error: '無法購買自己上架的商品' };

    return db.withAccountLock(buyer, async () => {
      if (listing.status !== 'active') return { ok: false, error: '此商品已被其他玩家搶先買走' };
      const price = Math.max(1, Math.round(Number(listing.price) || 0));

      const buyRes = await db.updateMeta(buyer, (meta) => {
        const bal = Math.max(0, Math.round(Number(meta.marketCoins) || 0));
        if (bal < price) return { ok: false, error: `市場幣不足（需要 ${price} 🪙，目前持有 ${bal} 🪙）` };
        const gr = grantListingItemToMeta(meta, listing.itemKind, listing.itemData, listing.quantity || 1, false);
        if (!gr.ok) return gr;
        meta.marketCoins = bal - price;
        return { ok: true };
      });

      if (!buyRes || !buyRes.ok) return { ok: false, error: (buyRes && buyRes.error) || '購買失敗' };

      const { tax, net } = computeMarketTax(price);
      listing.status = 'sold';
      listing.soldAt = now;
      listing.buyerAccount = buyer;
      listing.tax = tax;
      listing.netPayout = net;

      const seller = listing.sellerAccount;
      if (!st.pendingEarnings[seller]) st.pendingEarnings[seller] = { amount: 0, logs: [] };
      st.pendingEarnings[seller].amount = Math.max(0, Math.round(Number(st.pendingEarnings[seller].amount) || 0)) + net;
      if (!Array.isArray(st.pendingEarnings[seller].logs)) st.pendingEarnings[seller].logs = [];
      st.pendingEarnings[seller].logs.unshift({
        id: listing.id,
        itemKind: listing.itemKind,
        itemName: (listing.itemData && listing.itemData.name) || '物品',
        rarity: (listing.itemData && listing.itemData.rarity) || 'uncommon',
        level: (listing.itemData && listing.itemData.level) || 0,
        grossPrice: price,
        tax,
        netPayout: net,
        soldAt: now,
      });
      if (st.pendingEarnings[seller].logs.length > MARKET_SALE_LOG_CAP) {
        st.pendingEarnings[seller].logs = st.pendingEarnings[seller].logs.slice(0, MARKET_SALE_LOG_CAP);
      }

      recordSalePrice(st, listing.itemKind, listing.itemKey, price, listing.quantity || 1);
      await saveMarketState();

      if (auditLog) {
        auditLog('market_buy', {
          listingId: listing.id, buyer, seller, itemKind: listing.itemKind, itemKey: listing.itemKey,
          grossPrice: price, tax, netPayout: net,
        });
      }

      return {
        ok: true,
        listing,
        buyerProfile: buyRes.profile,
        sellerAccount: seller,
        grossPrice: price,
        tax,
        netPayout: net,
      };
    });
  });
}

export async function claimPendingEarnings({ accountKey, auditLog }) {
  const key = String(accountKey || '').trim().toLowerCase();
  if (!key) return { ok: false, error: '請先登入正式帳號才能領取收益' };

  return withMarketLock(() => db.withAccountLock(key, async () => {
    const st = loadMarketState();
    const entry = st.pendingEarnings[key];
    const amount = entry ? Math.max(0, Math.round(Number(entry.amount) || 0)) : 0;
    if (amount <= 0) return { ok: false, error: '目前沒有待領取的市場賣出收益' };

    const upRes = await db.updateMeta(key, (meta) => {
      meta.marketCoins = Math.max(0, Math.round(Number(meta.marketCoins) || 0)) + amount;
      return { ok: true };
    });

    if (!upRes || !upRes.ok) return { ok: false, error: (upRes && upRes.error) || '領取失敗' };

    entry.amount = 0;
    await saveMarketState();

    if (auditLog) {
      auditLog('market_claim', { account: key, claimedAmount: amount, newMarketCoins: upRes.profile.marketCoins });
    }

    return { ok: true, claimedAmount: amount, profile: upRes.profile };
  }));
}

export async function sweepExpiredListings({ auditLog, onExpiredReturn } = {}) {
  return withMarketLock(async () => {
    const st = loadMarketState();
    const now = Date.now();
    const expired = st.listings.filter((l) => l.status === 'active' && l.expiresAt <= now);
    if (!expired.length) return 0;

    let returned = 0;
    for (const listing of expired) {
      const seller = listing.sellerAccount;
      try {
        const res = await db.withAccountLock(seller, () => db.updateMeta(seller, (meta) => {
          return grantListingItemToMeta(meta, listing.itemKind, listing.itemData, listing.quantity || 1, true);
        }));
        if (res && res.ok) {
          listing.status = 'expired';
          listing.expiredAt = now;
          returned++;
          if (auditLog) auditLog('market_expired', { listingId: listing.id, seller, itemKey: listing.itemKey });
          if (onExpiredReturn) onExpiredReturn(seller, res.profile, listing);
        }
      } catch (e) {
        console.error('[market] sweep expired failed:', listing.id, e.message);
      }
    }
    if (returned > 0) await saveMarketState();
    return returned;
  });
}
