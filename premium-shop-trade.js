// 假貨幣商店（第 2 段）：商品目錄與購買交易規則（純資料，不碰檔案與網路）。
// 架構：目錄由本檔定義，機率頁資料讀 premium-shop-probability.json（與 /workspace/shop-spec/probability-notice.json 同一份）。
// 資料流：客戶端只送 action／itemId／qty／seq／catalogVersion → premium-shop-trade-server.js 驗證身分與主城 → 本檔 applyTrade 在 db.updatePremiumShop 的複本上扣款與發放。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { CRATE_ID, HISTORY_MAX, walletTotal } from './premium-shop.js';
import { COSMETIC_META, POOL_VERSION, sanitizeEquippedCosmetics } from './premium-shop-stage3.js';

export const CATALOG_VERSION = 1;
export const RECENT_REQUESTS_MAX = 20;
export const BOOST_ITEM_CAP = 20;
export const CRATE_CAP = 50;

const ROOT = path.dirname(fileURLToPath(import.meta.url));
export const PROBABILITY_NOTICE = JSON.parse(fs.readFileSync(path.join(ROOT, 'premium-shop-probability.json'), 'utf8'));
const POOL = PROBABILITY_NOTICE.crates.find((c) => c.id === CRATE_ID);

// 商品目錄：價格只在伺服器決定。kind 決定發放方式。
const PRODUCTS = Object.create(null);
function def(p) { PRODUCTS[p.id] = Object.freeze(p); }
def({ id: 'boost_reward_30', name: '全隊獎勵加倍', kind: 'boost', boost: 'reward', price: 50, currency: 'red', qty: 1 });
def({ id: 'boost_drop_30', name: '全隊掉落增加', kind: 'boost', boost: 'drop', price: 50, currency: 'red', qty: 1 });
def({ id: 'bundle_boost_both', name: '全隊雙加成組', kind: 'bundle', price: 90, currency: 'red', qty: 1 });
def({ id: 'crate_cosmetic_s1', name: '星光造型箱 ×1', kind: 'crate', crates: 1, price: 100, currency: 'red', qty: 1 });
def({ id: 'crate_cosmetic_s1_x10', name: '星光造型箱 ×10', kind: 'crate', crates: 10, price: 900, currency: 'red', qty: 10 });
def({ id: 'skin:cyber_neon', name: '霓虹賽博', kind: 'skin', ref: 'cyber_neon', price: 300, currency: 'red', qty: 1 });
def({ id: 'skin:frost_lord', name: '冰霜領主', kind: 'skin', ref: 'frost_lord', price: 600, currency: 'red', qty: 1 });
def({ id: 'skin:abyss_dragon', name: '深淵魔龍', kind: 'skin', ref: 'abyss_dragon', price: 1000, currency: 'red', qty: 1 });
def({ id: 'mount:phoenix', name: '烈焰鳳凰', kind: 'mount', ref: 'phoenix', price: 600, currency: 'red', qty: 1 });
def({ id: 'mount:storm_wolf', name: '雷霆機甲戰狼', kind: 'mount', ref: 'storm_wolf', price: 600, currency: 'red', qty: 1 });
for (const it of POOL.items) {
  def({ id: 'exchange:' + it.id, name: it.name, kind: 'exchange', ref: it.id, itemType: it.type, rarity: it.rarity, price: it.exchangeShards, currency: 'shards', qty: 1 });
}

export function catalogProduct(id) {
  return typeof id === 'string' && Object.hasOwn(PRODUCTS, id) ? PRODUCTS[id] : null;
}

export function catalogOut() {
  return {
    catalogVersion: CATALOG_VERSION,
    poolVersion: POOL.poolVersion,
    products: Object.values(PRODUCTS).map((p) => ({ ...p })),
    poolItems: POOL.items.map((it) => ({ id: it.id, name: it.name, type: it.type, rarity: it.rarity })),
  };
}

const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const int0 = (v) => Math.max(0, Math.floor(Number(v) || 0));

// 實際擁有 = 原有 owned 清單 ∪ legacyGrants ∪ 新外觀 cosmetics
export function ownedSets(ps, row) {
  const lg = isObj(ps.legacyGrants) ? ps.legacyGrants : {};
  const skins = new Set([...(Array.isArray(row && row.owned_skins) ? row.owned_skins : []), ...(Array.isArray(lg.skins) ? lg.skins : [])]);
  const mounts = new Set([...(Array.isArray(row && row.owned_mounts) ? row.owned_mounts : []), ...(Array.isArray(lg.mounts) ? lg.mounts : [])]);
  const cosmetics = new Set(Array.isArray(ps.cosmetics) ? ps.cosmetics.map((c) => (typeof c === 'string' ? c : c && c.id)).filter(Boolean) : []);
  return { skins, mounts, cosmetics };
}

function ownsPoolItem(sets, itemId) {
  if (itemId.startsWith('skin:')) return sets.skins.has(itemId.slice(5));
  if (itemId.startsWith('mount:')) return sets.mounts.has(itemId.slice(6));
  return sets.cosmetics.has(itemId);
}

function grantLegacy(ps, row, field, id) {
  if (!isObj(ps.legacyGrants)) ps.legacyGrants = { skins: [], mounts: [] };
  if (!Array.isArray(ps.legacyGrants[field])) ps.legacyGrants[field] = [];
  if (!ps.legacyGrants[field].includes(id)) ps.legacyGrants[field].push(id);
  // 同一筆寫入也加入原有清單，讓既有裝備流程直接看得到
  const col = field === 'skins' ? 'owned_skins' : 'owned_mounts';
  const list = Array.isArray(row[col]) ? row[col] : (field === 'skins' ? ['default'] : []);
  if (!list.includes(id)) list.push(id);
  row[col] = list;
}

function spendRed(ps, price) {
  // 先扣免費紅鑽，再扣付費紅鑽
  const free = int0(ps.wallet.free);
  const useFree = Math.min(free, price);
  ps.wallet.free = free - useFree;
  ps.wallet.paid = int0(ps.wallet.paid) - (price - useFree);
  return { free: useFree, paid: price - useFree };
}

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

// 驗證輸入格式（不含序號比對）。回傳錯誤字串或 null。
export function validateTradeInput(msg) {
  if (!isObj(msg)) return '請求格式錯誤';
  if (msg.action !== 'buy' && msg.action !== 'exchange') return '未知的動作';
  if (typeof msg.itemId !== 'string' || msg.itemId.length === 0 || msg.itemId.length > 64) return '商品 ID 格式錯誤';
  if (!Number.isSafeInteger(msg.seq) || msg.seq < 1) return '序號格式錯誤';
  if (msg.qty !== undefined && (!Number.isSafeInteger(msg.qty) || msg.qty < 1)) return '數量必須是正整數';
  // 客戶端不得決定價格或餘額
  for (const k of ['price', 'cost', 'balance', 'redDiamonds', 'shards', 'account', 'accountKey']) {
    if (Object.hasOwn(msg, k)) return '請求不可包含價格或帳號欄位';
  }
  return null;
}

// 在 premium_shop 複本上執行交易。回傳 { ok, result }；result 會保存供重送時回傳。
// ctx: { inHub }
export function applyTrade(ps, row, msg, ctx = {}) {
  const nextSeq = Number.isSafeInteger(ps.nextSeq) && ps.nextSeq >= 1 ? ps.nextSeq : 1;
  ps.nextSeq = nextSeq;
  const seq = msg.seq;
  if (seq < nextSeq) {
    const old = (Array.isArray(ps.recentRequests) ? ps.recentRequests : []).find((r) => r && r.seq === seq);
    if (old) return { ok: false, replay: true, result: { ...old.result, replay: true }, noWrite: true };
    return { ok: false, noWrite: true, result: { ok: false, code: 'already_processed', error: '這個請求已經處理過', seq, nextSeq } };
  }
  if (seq > nextSeq) return { ok: false, noWrite: true, result: { ok: false, code: 'seq_ahead', error: '序號不正確，請重新整理商店', seq, nextSeq } };

  // seq 等於 nextSeq：無論成功或業務拒絕，都記錄結果並遞增
  const finish = (result) => {
    const full = { ...result, seq, nextSeq: nextSeq + 1 };
    ps.nextSeq = nextSeq + 1;
    remember(ps, seq, full);
    return { ok: !!full.ok, result: full };
  };
  const reject = (code, error, extra = {}) => finish({ ok: false, code, error, itemId: msg.itemId, ...extra });

  if (msg.catalogVersion !== CATALOG_VERSION) return reject('catalog_changed', '商店目錄已更新，請重新確認', { catalogVersion: CATALOG_VERSION });
  const p = catalogProduct(msg.itemId);
  if (!p) return reject('unknown_item', '沒有這個商品');
  if ((p.kind === 'exchange') !== (msg.action === 'exchange')) return reject('unknown_item', '沒有這個商品');
  const qty = msg.qty === undefined ? p.qty : msg.qty;
  // 數量只能是商品定義的值：十連為 10，其餘為 1
  if (qty !== p.qty) return reject('bad_qty', '數量不正確');
  if (!ctx.inHub) return reject('not_hub', '購買與兌換限在主城進行');

  const sets = ownedSets(ps, row);
  const before = { red: walletTotal(ps), shards: int0(ps.shards) };
  let detail = {};

  if (p.kind === 'boost' || p.kind === 'bundle') {
    const add = p.kind === 'bundle' ? { reward: 1, drop: 1 } : { [p.boost]: 1 };
    for (const k of Object.keys(add)) if (int0(ps.boostItems[k]) + add[k] > BOOST_ITEM_CAP) return reject('cap', '加成道具已達持有上限 ' + BOOST_ITEM_CAP);
    if (before.red < p.price) return reject('insufficient', '紅鑽不足');
    detail.spent = spendRed(ps, p.price);
    for (const k of Object.keys(add)) ps.boostItems[k] = int0(ps.boostItems[k]) + add[k];
  } else if (p.kind === 'crate') {
    const have = int0(ps.crates[CRATE_ID]);
    if (have + p.crates > CRATE_CAP) return reject('cap', '未開啟的星光造型箱已達上限 ' + CRATE_CAP);
    if (before.red < p.price) return reject('insufficient', '紅鑽不足');
    detail.spent = spendRed(ps, p.price);
    ps.crates[CRATE_ID] = have + p.crates;
  } else if (p.kind === 'skin' || p.kind === 'mount') {
    const owned = p.kind === 'skin' ? sets.skins.has(p.ref) : sets.mounts.has(p.ref);
    if (owned) return reject('owned', '已經擁有這個物品');
    if (before.red < p.price) return reject('insufficient', '紅鑽不足');
    detail.spent = spendRed(ps, p.price);
    grantLegacy(ps, row, p.kind === 'skin' ? 'skins' : 'mounts', p.ref);
  } else if (p.kind === 'exchange') {
    if (ownsPoolItem(sets, p.ref)) return reject('owned', '已經擁有這個物品');
    if (before.shards < p.price) return reject('insufficient', '碎片不足');
    ps.shards = before.shards - p.price;
    detail.spent = { shards: p.price };
    if (p.ref.startsWith('skin:')) grantLegacy(ps, row, 'skins', p.ref.slice(5));
    else if (p.ref.startsWith('mount:')) grantLegacy(ps, row, 'mounts', p.ref.slice(6));
    else {
      if (!Array.isArray(ps.cosmetics)) ps.cosmetics = [];
      ps.cosmetics.push(p.ref);
    }
  }

  const after = { red: walletTotal(ps), shards: int0(ps.shards) };
  pushHistory(ps, {
    at: new Date().toISOString(), type: p.kind === 'exchange' ? 'exchange' : 'buy', itemId: p.id, name: p.name,
    currency: p.currency, cost: p.price, spent: detail.spent, before, after, result: 'ok', catalogVersion: CATALOG_VERSION, seq,
  });
  return finish({ ok: true, itemId: p.id, name: p.name, cost: p.price, currency: p.currency });
}

// 給客戶端的商店狀態（只含本人資料）
export function shopStateOut(ps, row, extra = {}) {
  const sets = ownedSets(ps, row || {});
  return {
    catalogVersion: CATALOG_VERSION,
    poolVersion: POOL_VERSION,
    nextSeq: Number.isSafeInteger(ps.nextSeq) ? ps.nextSeq : 1,
    wallet: { free: int0(ps.wallet && ps.wallet.free), paid: int0(ps.wallet && ps.wallet.paid), total: walletTotal(ps) },
    shards: int0(ps.shards),
    boostItems: { reward: int0(ps.boostItems && ps.boostItems.reward), drop: int0(ps.boostItems && ps.boostItems.drop) },
    savedBoostMs: { reward: int0(ps.savedBoostMs && ps.savedBoostMs.reward), drop: int0(ps.savedBoostMs && ps.savedBoostMs.drop) },
    crates: int0(ps.crates && ps.crates[CRATE_ID]),
    pity: (ps.pity && ps.pity[CRATE_ID]) || { sinceEpic: 0, sinceMythic: 0 },
    earn: { playEarnedToday: int0(ps.earn && ps.earn.playEarnedToday), cratesFromVictoryToday: int0(ps.earn && ps.earn.cratesFromVictoryToday), freeMountClaimed: !!(ps.earn && ps.earn.freeMountClaimed) },
    owned: { skins: [...sets.skins], mounts: [...sets.mounts], cosmetics: [...sets.cosmetics] },
    equipped: sanitizeEquippedCosmetics(ps),
    cosmeticMeta: COSMETIC_META,
    history: Array.isArray(ps.history) ? ps.history.slice(-HISTORY_MAX) : [],
    ...extra,
  };
}
