// 假貨幣商店（第 3 段）純資料規則：星光造型箱開箱／保底／碎片、全隊加成交易／退回、新武器造型裝備與免費坐騎。
// 架構：本檔不碰檔案與網路，所有修改都在 db.updatePremiumShop 的 premium_shop 複本上進行。
// 資料流：premium-shop-trade-server.js／premium-shop-boost-server.js 呼叫本檔 → 寫入成功才更新房間與玩家記憶體。
import crypto from 'node:crypto';
import { CRATE_ID, HISTORY_MAX, walletTotal } from './premium-shop.js';
import { CATALOG_VERSION, RECENT_REQUESTS_MAX, PROBABILITY_NOTICE, ownedSets } from './premium-shop-trade.js';

export const BOOST_TYPES = ['reward', 'drop'];
export const BOOST_UNIT_MS = 30 * 60 * 1000;   // 單個道具 30 分鐘
export const BOOST_MAX_MS = 120 * 60 * 1000;   // 每類上限 120 分鐘
export const BOOST_MULT = 1.5;                 // 獎勵加倍與掉落增加皆為 ×1.5
export const BOOST_SAVE_INTERVAL_MS = 10000;   // 戰鬥中每 10 秒保存一次消耗進度（定稿決定）
export const ACTIVE_BOOSTS_KEEP = 80;

const POOL = PROBABILITY_NOTICE.crates.find((c) => c.id === CRATE_ID);
export const POOL_VERSION = POOL ? POOL.poolVersion : 1;

const RARITY_BY_ID = Object.create(null);
const ITEMS_BY_RARITY = Object.create(null);
const ITEM_BY_ID = Object.create(null);
for (const r of (POOL && POOL.rarities) || []) {
  RARITY_BY_ID[r.id] = r;
  ITEMS_BY_RARITY[r.id] = [];
}
for (const it of (POOL && POOL.items) || []) {
  ITEM_BY_ID[it.id] = it;
  if (ITEMS_BY_RARITY[it.rarity]) ITEMS_BY_RARITY[it.rarity].push(it);
}

// 新商店外觀中繼資料：hasAsset=false 的項目可擁有與裝備，但渲染回退預設外觀並標「素材製作中」
export const COSMETIC_META = Object.freeze({
  ws_bamboo_stick:  Object.freeze({ id: 'ws_bamboo_stick',  name: '青竹・小木棒', type: 'weapon_skin', weaponKey: 'wooden_stick', hasAsset: true }),
  ws_ocean_sword:   Object.freeze({ id: 'ws_ocean_sword',   name: '海藍・劍',     type: 'weapon_skin', weaponKey: 'dragon_sword',        hasAsset: true }),
  ws_amber_cannon:  Object.freeze({ id: 'ws_amber_cannon',  name: '琥珀・手砲',   type: 'weapon_skin', weaponKey: 'demon_cannon',  hasAsset: true }),
  ws_aurora_stick:  Object.freeze({ id: 'ws_aurora_stick',  name: '極光・小木棒', type: 'weapon_skin', weaponKey: 'wooden_stick', hasAsset: false }),
  ws_aurora_sword:  Object.freeze({ id: 'ws_aurora_sword',  name: '極光・劍',     type: 'weapon_skin', weaponKey: 'dragon_sword',        hasAsset: false }),
  ws_aurora_cannon: Object.freeze({ id: 'ws_aurora_cannon', name: '極光・手砲',   type: 'weapon_skin', weaponKey: 'demon_cannon',  hasAsset: false }),
  fx_dawn_steps:    Object.freeze({ id: 'fx_dawn_steps',    name: '晨光腳印',     type: 'footsteps',   weaponKey: '',             hasAsset: false }),
});

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const int0 = (v) => Math.max(0, Math.floor(Number(v) || 0));

function pushHistory(ps, entry) {
  if (!Array.isArray(ps.history)) ps.history = [];
  ps.history.push(entry);
  if (ps.history.length > HISTORY_MAX) ps.history.splice(0, ps.history.length - HISTORY_MAX);
}

function remember(ps, seq, result) {
  if (!Array.isArray(ps.recentRequests)) ps.recentRequests = [];
  ps.recentRequests.push({ seq, result });
  if (ps.recentRequests.length > RECENT_REQUESTS_MAX) ps.recentRequests.splice(0, ps.recentRequests.length - RECENT_REQUESTS_MAX);
}

function checkSeq(ps, seq) {
  const nextSeq = Number.isSafeInteger(ps.nextSeq) && ps.nextSeq >= 1 ? ps.nextSeq : 1;
  ps.nextSeq = nextSeq;
  if (!Number.isSafeInteger(seq) || seq < 1) {
    return { done: true, out: { ok: false, noWrite: true, result: { ok: false, code: 'bad_seq', error: '序號格式錯誤', nextSeq } } };
  }
  if (seq < nextSeq) {
    const old = (Array.isArray(ps.recentRequests) ? ps.recentRequests : []).find((r) => r && r.seq === seq);
    if (old) return { done: true, out: { ok: false, replay: true, noWrite: true, result: { ...old.result, replay: true } } };
    return { done: true, out: { ok: false, noWrite: true, result: { ok: false, code: 'already_processed', error: '這個請求已經處理過', seq, nextSeq } } };
  }
  if (seq > nextSeq) {
    return { done: true, out: { ok: false, noWrite: true, result: { ok: false, code: 'seq_ahead', error: '序號不正確，請重新整理商店', seq, nextSeq } } };
  }
  return {
    done: false,
    nextSeq,
    finish(result) {
      const full = { ...result, seq, nextSeq: nextSeq + 1 };
      ps.nextSeq = nextSeq + 1;
      remember(ps, seq, full);
      return { ok: !!full.ok, result: full };
    },
  };
}

function grantLegacy(ps, row, field, id) {
  if (!isObj(ps.legacyGrants)) ps.legacyGrants = { skins: [], mounts: [] };
  if (!Array.isArray(ps.legacyGrants[field])) ps.legacyGrants[field] = [];
  if (!ps.legacyGrants[field].includes(id)) ps.legacyGrants[field].push(id);
  if (row) {
    const col = field === 'skins' ? 'owned_skins' : 'owned_mounts';
    const list = Array.isArray(row[col]) ? row[col] : (field === 'skins' ? ['default'] : []);
    if (!list.includes(id)) list.push(id);
    row[col] = list;
  }
}

function spendRed(ps, price) {
  const free = int0(ps.wallet && ps.wallet.free);
  const useFree = Math.min(free, price);
  ps.wallet.free = free - useFree;
  ps.wallet.paid = int0(ps.wallet && ps.wallet.paid) - (price - useFree);
  return { free: useFree, paid: price - useFree };
}

function refundRed(ps, spent) {
  if (!isObj(spent)) return;
  ps.wallet.free = int0(ps.wallet && ps.wallet.free) + int0(spent.free);
  ps.wallet.paid = int0(ps.wallet && ps.wallet.paid) + int0(spent.paid);
}

// ==================== 1. 免費蒼穹飛鳥（規格 4.2） ====================
export function applyFreeMountClaim(ps, row) {
  if (!isObj(ps.earn)) ps.earn = {};
  const sets = ownedSets(ps, row || {});
  const hadSkyBird = sets.mounts.has('sky_bird');
  const hadFlag = !!ps.earn.freeMountClaimed;
  if (hadSkyBird && hadFlag) return { changed: false };
  // 只寫入 premium_shop.legacyGrants.mounts，不動既有 row.owned_mounts（由 unionLegacyGrants 合併）
  if (!isObj(ps.legacyGrants)) ps.legacyGrants = { skins: [], mounts: [] };
  if (!Array.isArray(ps.legacyGrants.mounts)) ps.legacyGrants.mounts = [];
  if (!ps.legacyGrants.mounts.includes('sky_bird')) ps.legacyGrants.mounts.push('sky_bird');
  ps.earn.freeMountClaimed = true;
  return { changed: true, granted: !hadSkyBird };
}

// ==================== 2. 星光造型箱抽取與保底（規格 6.2 - 6.4） ====================
// 單抽純函式：供實際開箱與 100,000 次機率模擬共用
export function rollOneCrateDraw(pityIn = { sinceEpic: 0, sinceMythic: 0 }, opts = {}) {
  const usePity = opts.usePity !== false;
  const rngInt = typeof opts.rngInt === 'function' ? opts.rngInt : crypto.randomInt;
  const sinceEpic = int0(pityIn && pityIn.sinceEpic);
  const sinceMythic = int0(pityIn && pityIn.sinceMythic);

  let rarity = 'rare';
  let pityTriggered = null;
  if (usePity && sinceMythic + 1 >= 40) {
    // 第 40 抽神話保底優先
    rarity = 'mythic';
    pityTriggered = 'mythic';
  } else if (usePity && sinceEpic + 1 >= 10) {
    // 第 10 抽保底：史詩 70%（28/40）、傳說 25%（10/40）、神話 5%（2/40）
    const r = rngInt(0, 100);
    rarity = r < 70 ? 'epic' : (r < 95 ? 'legendary' : 'mythic');
    pityTriggered = 'epic';
  } else {
    // 基礎機率：稀有 60%、史詩 28%、傳說 10%、神話 2%
    const r = rngInt(0, 100);
    rarity = r < 60 ? 'rare' : (r < 88 ? 'epic' : (r < 98 ? 'legendary' : 'mythic'));
  }

  const list = ITEMS_BY_RARITY[rarity] || [];
  const item = list[rngInt(0, list.length)];
  const nextPity = rarity === 'mythic'
    ? { sinceEpic: 0, sinceMythic: 0 }
    : (rarity === 'epic' || rarity === 'legendary'
      ? { sinceEpic: 0, sinceMythic: sinceMythic + 1 }
      : { sinceEpic: sinceEpic + 1, sinceMythic: sinceMythic + 1 });

  return { item, rarity, pityTriggered, pityAfter: nextPity };
}

export function validateOpenCrateInput(msg) {
  if (!isObj(msg)) return '請求格式錯誤';
  if (!Number.isSafeInteger(msg.seq) || msg.seq < 1) return '序號格式錯誤';
  if (msg.count !== 1 && msg.count !== 10) return '開箱數量只能是 1 或 10';
  if (msg.crateId !== undefined && msg.crateId !== CRATE_ID) return '未知的造型箱';
  for (const k of ['result', 'items', 'rarity', 'shards', 'account', 'accountKey']) {
    if (Object.hasOwn(msg, k)) return '請求不可包含結果或帳號欄位';
  }
  return null;
}

// 在單一交易內完成：扣箱 → 逐抽發獎／轉碎片 → 更新保底 → 寫 history
export function applyOpenCrate(ps, row, msg, ctx = {}) {
  const sq = checkSeq(ps, msg.seq);
  if (sq.done) return sq.out;
  const reject = (code, error, extra = {}) => sq.finish({ ok: false, code, error, action: 'open_crate', ...extra });

  if (msg.poolVersion !== POOL_VERSION) {
    return reject('pool_changed', '造型箱內容已更新，請重新確認', { poolVersion: POOL_VERSION });
  }
  if (msg.count !== 1 && msg.count !== 10) return reject('bad_qty', '開箱數量只能是 1 或 10');
  if (!ctx.inHub) return reject('not_hub', '造型箱限在主城開啟');

  if (!isObj(ps.crates)) ps.crates = { [CRATE_ID]: 0 };
  const have = int0(ps.crates[CRATE_ID]);
  if (have < msg.count) return reject('insufficient_crates', '星光造型箱數量不足');

  if (!isObj(ps.pity)) ps.pity = {};
  let pity = isObj(ps.pity[CRATE_ID])
    ? { sinceEpic: int0(ps.pity[CRATE_ID].sinceEpic), sinceMythic: int0(ps.pity[CRATE_ID].sinceMythic) }
    : { sinceEpic: 0, sinceMythic: 0 };

  const sets = ownedSets(ps, row || {});
  const before = { crates: have, shards: int0(ps.shards), pity: { ...pity } };
  ps.crates[CRATE_ID] = have - msg.count;

  const draws = [];
  let shardsGained = 0;
  for (let i = 0; i < msg.count; i++) {
    const roll = rollOneCrateDraw(pity, { usePity: true, rngInt: ctx.rngInt });
    pity = roll.pityAfter;
    const it = roll.item;
    let duplicate = false;
    let shards = 0;
    if (it.id.startsWith('skin:')) {
      const sid = it.id.slice(5);
      if (sets.skins.has(sid)) duplicate = true;
      else { sets.skins.add(sid); grantLegacy(ps, row, 'skins', sid); }
    } else if (it.id.startsWith('mount:')) {
      const mid = it.id.slice(6);
      if (sets.mounts.has(mid)) duplicate = true;
      else { sets.mounts.add(mid); grantLegacy(ps, row, 'mounts', mid); }
    } else {
      if (sets.cosmetics.has(it.id)) duplicate = true;
      else {
        sets.cosmetics.add(it.id);
        if (!Array.isArray(ps.cosmetics)) ps.cosmetics = [];
        ps.cosmetics.push(it.id);
      }
    }
    if (duplicate) {
      shards = int0(it.duplicateShards || (RARITY_BY_ID[it.rarity] && RARITY_BY_ID[it.rarity].duplicateShards));
      ps.shards = int0(ps.shards) + shards;
      shardsGained += shards;
    }
    const meta = COSMETIC_META[it.id] || null;
    draws.push({
      id: it.id,
      name: it.name,
      type: it.type,
      rarity: it.rarity,
      duplicate,
      shards,
      pityTriggered: roll.pityTriggered,
      hasAsset: meta ? meta.hasAsset : true,
    });
  }

  ps.pity[CRATE_ID] = pity;
  const after = { crates: int0(ps.crates[CRATE_ID]), shards: int0(ps.shards), pity: { ...pity } };
  pushHistory(ps, {
    at: new Date().toISOString(),
    type: 'open_crate',
    crateId: CRATE_ID,
    name: msg.count === 10 ? '開啟星光造型箱 ×10' : '開啟星光造型箱 ×1',
    count: msg.count,
    poolVersion: POOL_VERSION,
    shardsGained,
    draws: draws.map((d) => ({ id: d.id, rarity: d.rarity, duplicate: d.duplicate, shards: d.shards })),
    before,
    after,
    result: 'ok',
    seq: msg.seq,
  });

  return sq.finish({
    ok: true,
    action: 'open_crate',
    crateId: CRATE_ID,
    count: msg.count,
    poolVersion: POOL_VERSION,
    draws,
    shardsGained,
    pity,
  });
}

// ==================== 3. 新武器造型與腳步特效裝備（規格 6.4 / 10.11） ====================
export function resolveEquippedWeaponSkin(equipped, weaponKey) {
  if (!isObj(equipped) || !isObj(equipped.weapons) || typeof weaponKey !== 'string') return '';
  const sid = equipped.weapons[weaponKey];
  if (typeof sid !== 'string' || !Object.hasOwn(COSMETIC_META, sid)) return '';
  const m = COSMETIC_META[sid];
  return m.type === 'weapon_skin' && m.weaponKey === weaponKey ? sid : '';
}

export function sanitizeEquippedCosmetics(ps) {
  const eq = isObj(ps && ps.equipped) ? ps.equipped : {};
  const owned = new Set(Array.isArray(ps && ps.cosmetics) ? ps.cosmetics.map((c) => (typeof c === 'string' ? c : c && c.id)).filter(Boolean) : []);
  const weapons = {};
  if (isObj(eq.weapons)) {
    for (const [wk, sid] of Object.entries(eq.weapons)) {
      if (typeof sid === 'string' && owned.has(sid) && Object.hasOwn(COSMETIC_META, sid)) {
        const m = COSMETIC_META[sid];
        if (m.type === 'weapon_skin' && m.weaponKey === wk) weapons[wk] = sid;
      }
    }
  }
  let footsteps = '';
  if (typeof eq.footsteps === 'string' && owned.has(eq.footsteps) && Object.hasOwn(COSMETIC_META, eq.footsteps)) {
    if (COSMETIC_META[eq.footsteps].type === 'footsteps') footsteps = eq.footsteps;
  }
  return { weapons, footsteps };
}

export function applyEquipCosmetic(ps, row, msg) {
  if (!isObj(msg)) return { ok: false, noWrite: true, result: { ok: false, code: 'invalid_input', error: '請求格式錯誤' } };
  const action = msg.action;
  if (action !== 'equip_cosmetic' && action !== 'unequip_cosmetic') {
    return { ok: false, noWrite: true, result: { ok: false, code: 'invalid_input', error: '未知的動作' } };
  }
  if (!isObj(ps.equipped)) ps.equipped = { weapons: {}, footsteps: '' };
  if (!isObj(ps.equipped.weapons)) ps.equipped.weapons = {};

  if (action === 'unequip_cosmetic') {
    const slot = typeof msg.slot === 'string' ? msg.slot : '';
    if (slot === 'footsteps') {
      ps.equipped.footsteps = '';
      return { ok: true, result: { ok: true, action, slot: 'footsteps', skinId: '' } };
    }
    if (slot === 'wooden_stick' || slot === 'dragon_sword' || slot === 'demon_cannon') {
      delete ps.equipped.weapons[slot];
      return { ok: true, result: { ok: true, action, slot, skinId: '' } };
    }
    return { ok: false, noWrite: true, result: { ok: false, code: 'bad_slot', error: '未知的裝備欄位' } };
  }

  const sid = typeof msg.skinId === 'string' ? msg.skinId : '';
  if (!Object.hasOwn(COSMETIC_META, sid)) {
    return { ok: false, noWrite: true, result: { ok: false, code: 'unknown_cosmetic', error: '沒有這個造型' } };
  }
  const sets = ownedSets(ps, row || {});
  if (!sets.cosmetics.has(sid)) {
    return { ok: false, noWrite: true, result: { ok: false, code: 'not_owned', error: '尚未擁有這個造型' } };
  }
  const meta = COSMETIC_META[sid];
  if (meta.type === 'weapon_skin') {
    // 若有傳 targetWeaponKey，嚴格檢查對應武器
    if (msg.weaponKey !== undefined && msg.weaponKey !== meta.weaponKey) {
      return { ok: false, noWrite: true, result: { ok: false, code: 'weapon_mismatch', error: '這個造型只能裝在對應的武器上' } };
    }
    ps.equipped.weapons[meta.weaponKey] = sid;
    return { ok: true, result: { ok: true, action, slot: meta.weaponKey, skinId: sid, hasAsset: meta.hasAsset, name: meta.name } };
  }
  if (meta.type === 'footsteps') {
    ps.equipped.footsteps = sid;
    return { ok: true, result: { ok: true, action, slot: 'footsteps', skinId: sid, hasAsset: meta.hasAsset, name: meta.name } };
  }
  return { ok: false, noWrite: true, result: { ok: false, code: 'unknown_cosmetic', error: '不支援的造型類型' } };
}

// ==================== 4. 全隊加成交易、進度保存與退回（規格 5.3 - 5.5 + 定稿） ====================
export function validateBoostActivateInput(msg) {
  if (!isObj(msg)) return '請求格式錯誤';
  if (!Number.isSafeInteger(msg.seq) || msg.seq < 1) return '序號格式錯誤';
  const bt = msg.boostType;
  if (bt !== 'reward' && bt !== 'drop' && bt !== 'both') return '未知的加成類型';
  const src = msg.source || 'bag';
  if (src !== 'bag' && src !== 'saved' && src !== 'buy') return '未知的啟用來源';
  if (bt === 'both' && src === 'saved') return '剩餘時間請分開種類啟用';
  if (typeof msg.roomCode !== 'string' || !msg.roomCode.length || msg.roomCode.length > 32) return '缺少房間代碼';
  for (const k of ['mult', 'remainingMs', 'price', 'account', 'accountKey']) {
    if (Object.hasOwn(msg, k)) return '請求不可包含倍率或價格欄位';
  }
  return null;
}

// 在帳號鎖內預留加成並寫入 activeBoosts（state='reserved'）
// ctx: { roomId, roomSnapshot: { reward: { remainingMs, version, ownerName }, drop: { ... } }, phase }
export function applyBoostReserve(ps, row, msg, ctx = {}) {
  const sq = checkSeq(ps, msg.seq);
  if (sq.done) return sq.out;
  const reject = (code, error, extra = {}) => sq.finish({ ok: false, code, error, action: 'boost_activate', ...extra });

  const source = msg.source || 'bag';
  const boostType = msg.boostType;
  if (source === 'buy' && msg.catalogVersion !== CATALOG_VERSION) {
    return reject('catalog_changed', '商店目錄已更新，請重新確認', { catalogVersion: CATALOG_VERSION });
  }
  if (!ctx.roomId) return reject('no_room', '找不到房間');
  if (ctx.phase === 'harvest' || ctx.gameover) return reject('not_allowed_phase', '收成或結算畫面不可啟用加成');

  const types = boostType === 'both' ? ['reward', 'drop'] : [boostType];
  const snap = ctx.roomSnapshot || {};
  const wantMs = {};

  // 先檢查版本號（多人同時啟用規則 5.4）與 120 分鐘上限
  for (const t of types) {
    const cur = snap[t] || { remainingMs: 0, version: 0, ownerName: '' };
    const curMs = int0(cur.remainingMs);
    if (curMs > 0) {
      const expVer = msg.expectedVersions && isObj(msg.expectedVersions) ? msg.expectedVersions[t] : msg.expectedVersion;
      if (!msg.extend || expVer !== cur.version) {
        return reject('version_mismatch', (cur.ownerName || '隊友') + '已啟用同類加成，請確認是否延長', {
          conflictType: t,
          ownerName: cur.ownerName || '隊友',
          currentVersion: cur.version,
          remainingMs: curMs,
        });
      }
    }
    let addMs = BOOST_UNIT_MS;
    if (source === 'saved') {
      const avail = int0(ps.savedBoostMs && ps.savedBoostMs[t]);
      if (avail <= 0) return reject('no_saved', '沒有可重新啟用的剩餘加成時間');
      const roomSpace = Math.max(0, BOOST_MAX_MS - curMs);
      if (roomSpace <= 0) return reject('cap', '該類加成已達 120 分鐘上限');
      addMs = Math.min(avail, roomSpace);
    } else if (curMs + addMs > BOOST_MAX_MS) {
      return reject('cap', '啟用後將超過 120 分鐘上限，未扣款或扣道具');
    }
    wantMs[t] = addMs;
  }

  if (!isObj(ps.boostItems)) ps.boostItems = { reward: 0, drop: 0 };
  if (!isObj(ps.savedBoostMs)) ps.savedBoostMs = { reward: 0, drop: 0 };
  if (!Array.isArray(ps.activeBoosts)) ps.activeBoosts = [];

  const before = { red: walletTotal(ps), boostItems: { ...ps.boostItems }, savedBoostMs: { ...ps.savedBoostMs } };
  let spentTotal = null;
  let price = 0;

  if (source === 'bag') {
    for (const t of types) {
      if (int0(ps.boostItems[t]) < 1) return reject('insufficient_item', '背包內的加成道具不足');
    }
    for (const t of types) ps.boostItems[t] = int0(ps.boostItems[t]) - 1;
  } else if (source === 'saved') {
    for (const t of types) ps.savedBoostMs[t] = int0(ps.savedBoostMs[t]) - wantMs[t];
  } else if (source === 'buy') {
    price = boostType === 'both' ? 90 : 50;
    if (walletTotal(ps) < price) return reject('insufficient', '紅鑽不足');
    spentTotal = spendRed(ps, price);
  }

  const nowIso = new Date().toISOString();
  const reserved = [];
  for (let i = 0; i < types.length; i++) {
    const t = types[i];
    const boostId = 'bst-' + Date.now().toString(36) + '-' + crypto.randomBytes(4).toString('hex');
    // 雙加成購買退回時按第一筆掛上全額 spent（或各半），以確保整筆預留失敗時能完整退回
    let entrySpent = null;
    if (spentTotal) {
      if (types.length === 1) entrySpent = { ...spentTotal };
      else if (i === 0) entrySpent = { free: Math.ceil(spentTotal.free / 2), paid: Math.ceil(spentTotal.paid / 2) };
      else entrySpent = { free: Math.floor(spentTotal.free / 2), paid: Math.floor(spentTotal.paid / 2) };
    }
    const rec = {
      boostId,
      roomId: ctx.roomId,
      type: t,
      source,
      state: 'reserved',
      initialMs: wantMs[t],
      remainingMs: wantMs[t],
      spent: entrySpent,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    ps.activeBoosts.push(rec);
    reserved.push({ ...rec });
  }
  pruneActiveBoosts(ps);

  const after = { red: walletTotal(ps), boostItems: { ...ps.boostItems }, savedBoostMs: { ...ps.savedBoostMs } };
  pushHistory(ps, {
    at: nowIso,
    type: 'boost_activate',
    boostType,
    source,
    roomId: ctx.roomId,
    boostIds: reserved.map((r) => r.boostId),
    cost: price,
    spent: spentTotal,
    before,
    after,
    result: 'ok',
    seq: msg.seq,
  });

  return {
    ...sq.finish({
      ok: true,
      action: 'boost_activate',
      boostType,
      source,
      reserved: reserved.map((r) => ({ boostId: r.boostId, type: r.type, remainingMs: r.remainingMs })),
    }),
    reserved,
  };
}

export function applyBoostMarkActive(ps, boostIds, roomId) {
  if (!Array.isArray(ps.activeBoosts) || !Array.isArray(boostIds) || !boostIds.length) return { changed: false };
  const set = new Set(boostIds);
  const nowIso = new Date().toISOString();
  let changed = false;
  for (const b of ps.activeBoosts) {
    if (!b || !set.has(b.boostId)) continue;
    if (b.state === 'reserved' && (!roomId || b.roomId === roomId)) {
      b.state = 'active';
      b.updatedAt = nowIso;
      changed = true;
    }
  }
  return { changed };
}

// 戰鬥中每 10 秒保存進度；歸零自動標為 consumed
export function applyBoostProgress(ps, updates) {
  if (!Array.isArray(ps.activeBoosts) || !Array.isArray(updates) || !updates.length) return { changed: false };
  const map = new Map(updates.map((u) => [u.boostId, Math.max(0, Math.round(Number(u.remainingMs) || 0))]));
  const nowIso = new Date().toISOString();
  let changed = false;
  for (const b of ps.activeBoosts) {
    if (!b || !map.has(b.boostId)) continue;
    if (b.state !== 'active') continue;
    const rem = Math.min(int0(b.initialMs || BOOST_UNIT_MS), map.get(b.boostId));
    if (rem <= 0) {
      b.remainingMs = 0;
      b.state = 'consumed';
      b.updatedAt = nowIso;
      changed = true;
    } else if (rem !== int0(b.remainingMs)) {
      b.remainingMs = rem;
      b.updatedAt = nowIso;
      changed = true;
    }
  }
  if (changed) pruneActiveBoosts(ps);
  return { changed };
}

// 以 boostId 去重退回：reserved 退回原道具／紅鑽／剩餘時間；active 退回 savedBoostMs；consumed／refunded 不重複退回
export function applyBoostRefund(ps, boostId, remainingMsOverride = null, reason = 'room_closed') {
  if (!Array.isArray(ps.activeBoosts) || typeof boostId !== 'string') return { changed: false, alreadyHandled: true };
  const b = ps.activeBoosts.find((x) => x && x.boostId === boostId);
  if (!b) return { changed: false, alreadyHandled: true };
  if (b.state === 'refunded' || b.state === 'consumed') return { changed: false, alreadyHandled: true };

  if (!isObj(ps.boostItems)) ps.boostItems = { reward: 0, drop: 0 };
  if (!isObj(ps.savedBoostMs)) ps.savedBoostMs = { reward: 0, drop: 0 };
  const nowIso = new Date().toISOString();
  let refundedMs = 0;
  let refundedKind = 'none';

  if (b.state === 'reserved') {
    if (b.source === 'bag') {
      ps.boostItems[b.type] = int0(ps.boostItems[b.type]) + 1;
      refundedKind = 'item';
    } else if (b.source === 'saved') {
      refundedMs = int0(b.initialMs);
      ps.savedBoostMs[b.type] = int0(ps.savedBoostMs[b.type]) + refundedMs;
      refundedKind = 'saved_ms';
    } else if (b.source === 'buy') {
      if (isObj(b.spent)) { refundRed(ps, b.spent); refundedKind = 'red'; }
      else { ps.boostItems[b.type] = int0(ps.boostItems[b.type]) + 1; refundedKind = 'item'; }
    }
    b.state = 'refunded';
    b.remainingMs = 0;
    b.updatedAt = nowIso;
  } else if (b.state === 'active') {
    const rawRem = remainingMsOverride !== null && remainingMsOverride !== undefined ? Number(remainingMsOverride) : Number(b.remainingMs);
    refundedMs = Math.max(0, Math.min(int0(b.initialMs || BOOST_UNIT_MS), Math.round(rawRem || 0)));
    if (refundedMs > 0) {
      ps.savedBoostMs[b.type] = int0(ps.savedBoostMs[b.type]) + refundedMs;
      b.state = 'refunded';
      b.refundedMs = refundedMs;
      b.remainingMs = 0;
      refundedKind = 'saved_ms';
    } else {
      b.state = 'consumed';
      b.remainingMs = 0;
      refundedKind = 'consumed';
    }
    b.updatedAt = nowIso;
  }

  if (refundedKind !== 'none' && refundedKind !== 'consumed') {
    pushHistory(ps, {
      at: nowIso,
      type: 'boost_refund',
      boostId,
      boostType: b.type,
      reason,
      refundedKind,
      refundedMs,
      result: 'ok',
    });
  }
  pruneActiveBoosts(ps);
  return { changed: true, refundedKind, refundedMs, boostType: b.type, state: b.state };
}

// 伺服器重啟還原：只處理 reserved 與 active，絕不重複退回已 consumed 或 refunded 的紀錄
export function applyBoostStartupRecover(ps) {
  if (!Array.isArray(ps.activeBoosts) || !ps.activeBoosts.length) return { recovered: 0, details: [] };
  const details = [];
  for (const b of ps.activeBoosts) {
    if (!b || (b.state !== 'reserved' && b.state !== 'active')) continue;
    const r = applyBoostRefund(ps, b.boostId, b.state === 'active' ? b.remainingMs : null, 'server_restart');
    if (r.changed) details.push({ boostId: b.boostId, ...r });
  }
  return { recovered: details.length, details };
}

function pruneActiveBoosts(ps) {
  if (!Array.isArray(ps.activeBoosts) || ps.activeBoosts.length <= ACTIVE_BOOSTS_KEEP) return;
  const open = ps.activeBoosts.filter((b) => b && (b.state === 'reserved' || b.state === 'active'));
  const closed = ps.activeBoosts.filter((b) => b && b.state !== 'reserved' && b.state !== 'active');
  const keepClosed = closed.slice(-Math.max(20, ACTIVE_BOOSTS_KEEP - open.length));
  ps.activeBoosts = [...keepClosed, ...open];
}
