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
  PLANT_CORE_DEFS, PLANT_CORE_MAX_BAG, WEAPON_DEFS, STARTER_WEAPON_KEY, normalizePlantCore, normalizePlantCores, normalizeEquippedPlantCoreId,
} from './shared/plant-cores.js';

export const MARKET_ALLOWED_KINDS = ['magic_core', 'core_material', 'plant_core', 'boss_cosmetic'];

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
    const wk = (itemData && (itemData.weaponKey || itemData.towerType)) || 'demon_cannon';
    const rar = (itemData && itemData.rarity) || 'rare';
    return `${wk}:${rar}`;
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
  for (const s of list) sum += Number(s.unitPrice ?? s.price) || 0;
  return Math.round(sum / list.length);
}

function recordSalePrice(st, itemKind, itemKey, unitPrice, qty = 1) {
  const bk = salesBucketKey(itemKind, itemKey);
  if (!Array.isArray(st.recentSales[bk])) st.recentSales[bk] = [];
  st.recentSales[bk].push({ price: Math.round(unitPrice), unitPrice: Math.round(unitPrice), qty: qty || 1, soldAt: Date.now() });
  if (st.recentSales[bk].length > MARKET_RECENT_SALES_CAP) {
    st.recentSales[bk] = st.recentSales[bk].slice(-MARKET_RECENT_SALES_CAP);
  }
}

// ===== 20261229f 單價零售：舊掛單相容（缺 quantity 視為 1；缺 unitPrice 視為 price）=====
export const MARKET_STACKABLE_KINDS = ['magic_core', 'core_material'];
export const MARKET_MAX_LIST_QTY = 999;
export const MARKET_HOT_WINDOW_MS = 24 * 3600 * 1000;
export const MARKET_HOT_MIN_SALES = 2;

export function listingRemainingQty(l) {
  const q = Math.floor(Number(l && l.quantity));
  return Number.isFinite(q) && q >= 1 ? q : 1;
}
export function listingUnitPrice(l) {
  const u = Number(l && l.unitPrice);
  if (l && l.unitPrice !== undefined && l.unitPrice !== null && Number.isFinite(u) && u > 0) return Math.round(u);
  return Math.max(0, Math.round(Number(l && l.price) || 0));
}
export function isStackableKind(kind) { return MARKET_STACKABLE_KINDS.includes(kind); }

function isPublicListing(l, now) {
  return l && l.status === 'active' && l.itemKind !== 'tower_gear' && l.expiresAt > now && l.visibleAt <= now;
}

// 市價統計：key = itemKind::itemKey
export function computeMarketStats(now = Date.now()) {
  const st = loadMarketState();
  const out = {};
  const ensure = (k) => {
    if (!out[k]) out[k] = { lowestUnitPrice: null, avgUnitPrice: null, activeSupply: 0, listingCount: 0, recentSalesCount: 0, recentSoldQty: 0, badge: null, _wsum: 0, _wq: 0 };
    return out[k];
  };
  for (const l of st.listings) {
    if (!isPublicListing(l, now)) continue;
    const e = ensure(salesBucketKey(l.itemKind, l.itemKey));
    const u = listingUnitPrice(l);
    e.activeSupply += listingRemainingQty(l);
    e.listingCount += 1;
    if (e.lowestUnitPrice === null || u < e.lowestUnitPrice) e.lowestUnitPrice = u;
  }
  for (const [bk, list] of Object.entries(st.recentSales || {})) {
    if (!Array.isArray(list) || !list.length) continue;
    const e = ensure(bk);
    for (const s of list) {
      const q = Math.max(1, Math.floor(Number(s.qty) || 1));
      const u = Number(s.unitPrice ?? s.price) || 0;
      e._wsum += u * q; e._wq += q;
      if (now - (Number(s.soldAt) || 0) <= MARKET_HOT_WINDOW_MS) { e.recentSalesCount += 1; e.recentSoldQty += q; }
    }
    if (e._wq > 0) e.avgUnitPrice = Math.round(e._wsum / e._wq);
  }
  for (const e of Object.values(out)) {
    e.badge = e.activeSupply <= 0 ? 'shortage' : (e.recentSalesCount >= MARKET_HOT_MIN_SALES ? 'hot' : null);
    delete e._wsum; delete e._wq;
  }
  return out;
}

// 近期成交（全市場，新到舊）
export function getRecentMarketSales(limit = 12, now = Date.now()) {
  const st = loadMarketState();
  const rows = [];
  const nameOf = (itemKind, itemKey) => {
    for (const l of st.listings) if (l.itemKind === itemKind && l.itemKey === itemKey && l.itemData && l.itemData.name) return l.itemData.name;
    const base = String(itemKey || '').split(':')[0];
    const defs = itemKind === 'magic_core' ? MAGIC_CORES : itemKind === 'core_material' ? CORE_MATERIALS : itemKind === 'boss_cosmetic' ? BOSS_COSMETICS : null;
    if (defs && defs[base]) return defs[base].name;
    if (itemKind === 'plant_core' && WEAPON_DEFS[base]) return WEAPON_DEFS[base].name;
    return base;
  };
  for (const [bk, list] of Object.entries(st.recentSales || {})) {
    if (!Array.isArray(list)) continue;
    const [itemKind, itemKey] = bk.split('::');
    for (const s of list) rows.push({ itemKind, itemKey, name: nameOf(itemKind, itemKey), unitPrice: Math.round(Number(s.unitPrice ?? s.price) || 0), qty: Math.max(1, Math.floor(Number(s.qty) || 1)), soldAt: Number(s.soldAt) || 0 });
  }
  rows.sort((a, b) => b.soldAt - a.soldAt);
  return rows.slice(0, limit);
}

function parsePositiveInt(v) {
  if (v === undefined || v === null || v === '') return null;
  const n = Number(v);
  if (!Number.isFinite(n) || !Number.isInteger(n) || n < 1) return NaN;
  return n;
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
    if (l.itemKind === 'tower_gear') continue; // 舊版防禦塔裝備已退場，不再於市場展示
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
      quantity: listingRemainingQty(l),
      initialQuantity: Math.max(listingRemainingQty(l), Math.floor(Number(l.initialQuantity) || 0) || listingRemainingQty(l)),
      unitPrice: listingUnitPrice(l),
      stackable: isStackableKind(l.itemKind),
      price: listingUnitPrice(l),
      createdAt: l.createdAt,
      expiresAt: l.expiresAt,
      recentAvgPrice: getRecentAvgPrice(l.itemKind, l.itemKey),
      priceBand: getPriceBand(l.itemKind, l.itemData, 1),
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
    const qty = rawQty;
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
    const qty = rawQty;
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
    if (idx < 0) return { ok: false, error: '找不到該把武器植核' };
    const c = cores[idx];
    const wDef = WEAPON_DEFS[c.weaponKey];
    if (!wDef || !wDef.tradeable || c.weaponKey === STARTER_WEAPON_KEY) {
      return { ok: false, error: '小木棒是新手初始武器，不可上架交易' };
    }
    if (c.id === eqId) return { ok: false, error: '目前裝備中的武器不能上架，請先切換其他武器' };
    return {
      ok: true,
      itemData: { ...c },
      quantity: 1,
      commit: () => { cores.splice(idx, 1); meta.plantCores = normalizePlantCores(cores); meta.equippedPlantCoreId = normalizeEquippedPlantCoreId(eqId, meta.plantCores); },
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
      return { ok: false, error: `武器植核背包已滿（${PLANT_CORE_MAX_BAG} 把），請先清出空間` };
    }
    const nw = normalizePlantCore(itemData);
    if (!nw) return { ok: false, error: '武器植核資料異常' };
    cores.push(nw);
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
      quantity: listingRemainingQty(l),
      initialQuantity: Math.max(listingRemainingQty(l), Math.floor(Number(l.initialQuantity) || 0) || listingRemainingQty(l)),
      unitPrice: listingUnitPrice(l),
      price: listingUnitPrice(l),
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

  // 可上架背包物品：種族魔核／核心素材／未嵌星盤植核／Boss 3D 塔飾品（舊版防禦塔裝備已全面退場，不再列出）
  const tradableItems = [];
  if (profile) {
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
        stackable: true,
        maxQty: Math.min(MARKET_MAX_LIST_QTY, mc[k]),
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
        stackable: true,
        maxQty: Math.min(MARKET_MAX_LIST_QTY, mats[k]),
        ownedQty: mats[k],
        priceBand: getPriceBand('core_material', itemData, 1),
        recentAvgPrice: getRecentAvgPrice('core_material', ik),
      });
    }
    // 未裝備且可交易的武器植核（排除小木棒）
    const cores = normalizePlantCores(profile.plantCores);
    const eqCoreId = normalizeEquippedPlantCoreId(profile.equippedPlantCoreId, cores);
    for (const c of cores) {
      if (c.id === eqCoreId) continue;
      if (c.weaponKey === STARTER_WEAPON_KEY || !WEAPON_DEFS[c.weaponKey]?.tradeable) continue;
      const ik = itemKeyOf('plant_core', c);
      tradableItems.push({
        itemKind: 'plant_core',
        itemId: c.id,
        itemKey: ik,
        itemData: c,
        quantity: 1,
        maxQty: 1,
        stackable: false,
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
        stackable: false,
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
    maxListQty: MARKET_MAX_LIST_QTY,
    marketStats: computeMarketStats(now),
    recentMarketSales: getRecentMarketSales(12, now),
    serverNow: now,
  };
}

export async function createListing({ accountKey, itemKind = '', itemId, quantity = 1, price, unitPrice, auditLog }) {
  const key = String(accountKey || '').trim().toLowerCase();
  if (!key) return { ok: false, error: '請先登入正式帳號才能上架商品' };
  if (!MARKET_ALLOWED_KINDS.includes(itemKind)) return { ok: false, error: '目前尚未開放此類別物品上架' };
  const cleanId = String(itemId || '').trim();
  const rawUnit = (unitPrice !== undefined && unitPrice !== null && unitPrice !== '') ? unitPrice : price;
  const cleanPrice = Number(rawUnit);
  if (!cleanId) return { ok: false, error: '請選擇要上架的物品' };
  if (!Number.isFinite(cleanPrice) || !Number.isInteger(cleanPrice) || cleanPrice <= 0) return { ok: false, error: '請輸入有效的正整數市場幣單價' };
  let reqQty = parsePositiveInt(quantity === undefined || quantity === null || quantity === '' ? 1 : quantity);
  if (Number.isNaN(reqQty) || reqQty === null) return { ok: false, error: '上架數量必須是 1 以上的整數' };
  if (!isStackableKind(itemKind)) reqQty = 1;
  if (reqQty > MARKET_MAX_LIST_QTY) return { ok: false, error: '單筆最多只能上架 ' + MARKET_MAX_LIST_QTY + ' 個' };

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
      const taken = takeListingItemFromMeta(meta, itemKind, cleanId, reqQty);
      if (!taken.ok) return taken;
      const band = getPriceBand(itemKind, taken.itemData, 1);
      if (cleanPrice < band.min || cleanPrice > band.max) {
        bandErr = `此物品系統允許單價區間為 ${band.min} ～ ${band.max} 市場幣（防異常轉移）`;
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
      initialQuantity: pickedQty,
      unitPrice: cleanPrice,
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
      return grantListingItemToMeta(meta, listing.itemKind, listing.itemData, listingRemainingQty(listing), false);
    });

    if (!mutRes || !mutRes.ok) return { ok: false, error: (mutRes && mutRes.error) || '下架失敗' };

    listing.status = 'cancelled';
    listing.cancelledAt = Date.now();
    listing.returnedQuantity = listingRemainingQty(listing);
    await saveMarketState();

    if (auditLog) {
      auditLog('market_cancel', {
        listingId: listing.id, seller: key, itemKind: listing.itemKind, itemKey: listing.itemKey, price: listing.price,
      });
    }

    return { ok: true, listing, profile: mutRes.profile };
  }));
}

export async function buyListing({ buyerAccount, listingId, buyQty = 1, auditLog }) {
  const buyer = String(buyerAccount || '').trim().toLowerCase();
  const id = String(listingId || '').trim();
  if (!buyer || !id) return { ok: false, error: '請先登入正式帳號才能購買商品' };
  const wantQty = parsePositiveInt(buyQty === undefined || buyQty === null || buyQty === '' ? 1 : buyQty);
  if (Number.isNaN(wantQty) || wantQty === null) return { ok: false, error: '購買數量必須是 1 以上的整數' };

  return withMarketLock(async () => {
    const st = loadMarketState();
    const now = Date.now();
    const listing = st.listings.find((l) => l.id === id);
    if (!listing || listing.status !== 'active') return { ok: false, error: '此商品已被買走或已下架' };
    if (listing.expiresAt <= now) return { ok: false, error: '此商品已過期下架' };
    if (listing.visibleAt > now) return { ok: false, error: '此商品尚未通過上架驗證，請稍後再試' };
    if (listing.sellerAccount === buyer) return { ok: false, error: '無法購買自己上架的商品' };
    const remaining = listingRemainingQty(listing);
    if (!isStackableKind(listing.itemKind) && wantQty !== 1) return { ok: false, error: '此商品為單件商品，每次只能購買 1 件' };
    if (wantQty > remaining) return { ok: false, error: '購買數量超過剩餘庫存（剩餘 ' + remaining + ' 個）' };

    return db.withAccountLock(buyer, async () => {
      if (listing.status !== 'active') return { ok: false, error: '此商品已被其他玩家搶先買走' };
      const unitPrice = listingUnitPrice(listing);
      const totalPrice = unitPrice * wantQty;

      const buyRes = await db.updateMeta(buyer, (meta) => {
        const bal = Math.max(0, Math.round(Number(meta.marketCoins) || 0));
        if (bal < totalPrice) return { ok: false, error: '市場幣不足（需要 ' + totalPrice + '，目前持有 ' + bal + '）' };
        const gr = grantListingItemToMeta(meta, listing.itemKind, listing.itemData, wantQty, false);
        if (!gr.ok) return gr;
        meta.marketCoins = bal - totalPrice;
        return { ok: true };
      });

      if (!buyRes || !buyRes.ok) return { ok: false, error: (buyRes && buyRes.error) || '購買失敗' };

      const { tax, net } = computeMarketTax(totalPrice);
      const left = remaining - wantQty;
      listing.soldQuantity = Math.max(0, Math.floor(Number(listing.soldQuantity) || 0)) + wantQty;
      if (listing.initialQuantity === undefined) listing.initialQuantity = remaining;
      if (listing.unitPrice === undefined) listing.unitPrice = unitPrice;
      if (left > 0) {
        listing.quantity = left;
      } else {
        listing.quantity = 0;
        listing.status = 'sold';
        listing.soldAt = now;
        listing.buyerAccount = buyer;
        const idx = st.listings.indexOf(listing);
        if (idx >= 0) st.listings.splice(idx, 1);
      }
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
        qty: wantQty,
        unitPrice,
        grossPrice: totalPrice,
        tax,
        netPayout: net,
        soldAt: now,
      });
      if (st.pendingEarnings[seller].logs.length > MARKET_SALE_LOG_CAP) {
        st.pendingEarnings[seller].logs = st.pendingEarnings[seller].logs.slice(0, MARKET_SALE_LOG_CAP);
      }

      recordSalePrice(st, listing.itemKind, listing.itemKey, unitPrice, wantQty);
      await saveMarketState();

      if (auditLog) {
        auditLog('market_buy', {
          listingId: listing.id, buyer, seller, itemKind: listing.itemKind, itemKey: listing.itemKey,
          qty: wantQty, unitPrice, grossPrice: totalPrice, tax, netPayout: net, remaining: left,
        });
      }

      return {
        ok: true,
        listing,
        buyerProfile: buyRes.profile,
        sellerAccount: seller,
        buyQty: wantQty,
        unitPrice,
        remaining: left,
        grossPrice: totalPrice,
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
          return grantListingItemToMeta(meta, listing.itemKind, listing.itemData, listingRemainingQty(listing), true);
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

// 分解頁參考價格：優先使用近期成交，其次使用目前公開掛單；沒有實際資料就不回傳
export function getDismantleMarketPrices(now = Date.now()) {
  const st = loadMarketState();
  const median = (arr) => {
    const a = [...arr].sort((x, y) => x - y);
    if (!a.length) return null;
    const m = Math.floor(a.length / 2);
    return Math.round(a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2);
  };
  const listings = new Map();
  for (const l of st.listings) {
    if (!isPublicListing(l, now)) continue;
    if (l.itemKind !== 'plant_core' && l.itemKind !== 'core_material') continue;
    const u = listingUnitPrice(l);
    if (!(u > 0)) continue;
    const bk = salesBucketKey(l.itemKind, l.itemKey || itemKeyOf(l.itemKind, l.itemData));
    if (!listings.has(bk)) listings.set(bk, []);
    listings.get(bk).push(u);
  }
  const weapons = {};
  const materials = {};
  const keys = new Set([...listings.keys(), ...Object.keys(st.recentSales || {})]);
  for (const bk of keys) {
    const sep = bk.indexOf('::');
    if (sep < 0) continue;
    const kind = bk.slice(0, sep), key = bk.slice(sep + 2);
    if (kind !== 'plant_core' && kind !== 'core_material') continue;
    let price = null, source = '';
    const sales = Array.isArray(st.recentSales[bk]) ? st.recentSales[bk] : [];
    let sum = 0, qty = 0;
    for (const s of sales) {
      const u = Number(s && (s.unitPrice ?? s.price));
      if (!(u > 0) || !Number.isFinite(u)) continue;
      const q = Math.max(1, Math.floor(Number(s.qty) || 1));
      sum += u * q; qty += q;
    }
    if (qty > 0) { price = Math.round(sum / qty); source = 'sale'; }
    else if (listings.has(bk)) { price = median(listings.get(bk)); source = 'listing'; }
    if (!(price > 0)) continue;
    if (kind === 'plant_core') weapons[key] = { price, source };
    else materials[key.split(':')[0]] = { price, source };
  }
  const materialValues = {};
  for (const k of CORE_MATERIAL_KEYS) {
    const def = CORE_MATERIALS[k];
    const band = MARKET_PRICE_BANDS.core_material[def.rarity] || MARKET_PRICE_BANDS.core_material.uncommon;
    materialValues[k] = materials[k] ? materials[k].price : band.min;
  }
  return { weapons, materials: materialValues, taxRate: MARKET_TAX_RATE };
}
