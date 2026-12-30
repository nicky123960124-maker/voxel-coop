// 假貨幣商店（第 1 段）：premium_shop 資料結構、舊存檔遷移、紅鑽／造型箱取得規則。
// 架構：本檔只放純資料規則（不碰檔案與網路）；db.js 的 updatePremiumShop 是唯一寫入入口；
// server.js 只在登入、房間 tick、過波、勝負、回城等節點呼叫 premium-shop-server.js 轉接層。
// 資料流：房間事件 → 轉接層算出「誰、哪一局、哪一波」→ 本檔規則修改 premium_shop 複本 → db 寫入成功後才更新玩家記憶體並通知客戶端。

export const PREMIUM_SCHEMA_VERSION = 1;
export const CRATE_ID = 'crate_cosmetic_s1';
export const RED_DIAMOND_CAP = 99999;          // 每帳號紅鑽總額上限（規格建議值）
export const COMBAT_BLOCK_SEC = 600;           // 有效戰鬥每 10 分鐘
export const COMBAT_BLOCK_REWARD = 25;         // 發 25 紅鑽（定稿）
export const COMBAT_DAILY_CAP = 600;           // 戰鬥紅鑽每日上限（定稿）
export const DAILY_GIFT = 50;                  // 每日禮物（定稿）
export const STARTER_GIFT_RED = 100;           // 新手禮物紅鑽
export const STARTER_GIFT_CRATES = 1;          // 新手禮物特殊造型箱
export const CRATE_DROP_CHANCE = 0.10;         // 勝利掉箱機率
export const CRATE_DROP_PITY = 10;             // 連續 10 次合格判定沒掉，第 10 次必掉
export const CRATE_DROP_DAILY_CAP = 2;         // 掉落箱每日上限
export const CRATE_VICTORY_DAILY_CAP = 3;      // 每日首勝箱＋掉落箱合計每日上限（定稿）
export const RECENT_GRANT_KEYS_MAX = 100;
export const HISTORY_MAX = 50;

const clone = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const isObj = (v) => !!v && typeof v === 'object' && !Array.isArray(v);
const int0 = (v) => Math.max(0, Math.floor(Number(v) || 0));

// 台北時間日期字串 YYYY-MM-DD（每日重置以台北 00:00 為準）
export function taipeiDay(now = Date.now()) {
  return new Date(now + 8 * 3600 * 1000).toISOString().slice(0, 10);
}

export function defaultPremiumShop(cohort = 'legacy', now = Date.now()) {
  return {
    schemaVersion: PREMIUM_SCHEMA_VERSION,
    wallet: { free: 0, paid: 0 },
    shards: 0,
    boostItems: { reward: 0, drop: 0 },
    savedBoostMs: { reward: 0, drop: 0 },
    activeBoosts: [],
    crates: { [CRATE_ID]: 0 },
    cosmetics: [],
    equipped: { weapons: {}, footsteps: '' },
    legacyGrants: { skins: [], mounts: [] },
    pity: { [CRATE_ID]: { sinceEpic: 0, sinceMythic: 0 } },
    earn: {
      day: taipeiDay(now),
      playEarnedToday: 0,
      combatRemainderSec: 0,
      cratesDroppedToday: 0,
      crateDropMisses: 0,
      lastDailyGiftDay: '',
      starterGiftClaimed: false,
      freeMountClaimed: false,
      recentGrantKeys: [],
      firstWinDay: '',
      cratesFromVictoryToday: 0,
    },
    nextSeq: 1,
    recentRequests: [],
    history: [],
    cohort,
    migratedAt: new Date(now).toISOString(),
  };
}

// 只補缺少的預設欄位，未知欄位（未來版本新增）原樣保留
function fillDefaults(target, defaults) {
  for (const [k, v] of Object.entries(defaults)) {
    if (!Object.hasOwn(target, k) || target[k] === undefined || target[k] === null) target[k] = clone(v);
    else if (isObj(v) && isObj(target[k])) fillDefaults(target[k], v);
  }
  return target;
}

export function walletTotal(ps) {
  return int0(ps && ps.wallet && ps.wallet.free) + int0(ps && ps.wallet && ps.wallet.paid);
}

export function isFutureSchema(ps) {
  return isObj(ps) && Number(ps.schemaVersion) > PREMIUM_SCHEMA_VERSION;
}

export function needsPremiumMigration(row) {
  const ps = row && row.premium_shop;
  return !isObj(ps) || Object.keys(ps).length === 0;
}

// 舊帳號遷移：把既有 red_diamonds 轉入 wallet.free，不清除任何餘額；其他欄位不動
export function migratePremiumRow(row, cohort = 'legacy', now = Date.now()) {
  if (!needsPremiumMigration(row)) return false;
  const ps = defaultPremiumShop(cohort, now);
  ps.wallet.free = int0(row.red_diamonds);
  row.premium_shop = ps;
  row.red_diamonds = walletTotal(ps); // 鏡像
  return true;
}

// 已遷移的資料：補齊缺少欄位（保留未知欄位）；未來版本資料原樣保留
export function normalizePremiumShop(ps, now = Date.now()) {
  if (!isObj(ps) || isFutureSchema(ps)) return ps;
  return fillDefaults(ps, defaultPremiumShop(ps.cohort || 'legacy', now));
}

// 跨日重置每日計數（剩餘戰鬥秒數與掉箱保底跨日保留）
export function rollEarnDay(ps, now = Date.now()) {
  const today = taipeiDay(now);
  const e = ps.earn;
  if (e.day !== today) {
    e.day = today;
    e.playEarnedToday = 0;
    e.cratesDroppedToday = 0;
    e.cratesFromVictoryToday = 0;
  }
  return today;
}

function pushHistory(ps, entry) {
  if (!Array.isArray(ps.history)) ps.history = [];
  ps.history.push(entry);
  if (ps.history.length > HISTORY_MAX) ps.history.splice(0, ps.history.length - HISTORY_MAX);
}

function hasGrantKey(ps, key) {
  return Array.isArray(ps.earn.recentGrantKeys) && ps.earn.recentGrantKeys.includes(key);
}
function rememberGrantKey(ps, key) {
  if (!key) return;
  if (!Array.isArray(ps.earn.recentGrantKeys)) ps.earn.recentGrantKeys = [];
  ps.earn.recentGrantKeys.push(key);
  if (ps.earn.recentGrantKeys.length > RECENT_GRANT_KEYS_MAX) ps.earn.recentGrantKeys.splice(0, ps.earn.recentGrantKeys.length - RECENT_GRANT_KEYS_MAX);
}

// 加免費紅鑽（受總額上限限制），同步鏡像由 db 負責。回傳實際加入量
function addFree(ps, amount) {
  const room = Math.max(0, RED_DIAMOND_CAP - walletTotal(ps));
  const add = Math.max(0, Math.min(int0(amount), room));
  ps.wallet.free = int0(ps.wallet.free) + add;
  return add;
}
function addCrates(ps, n) {
  if (!isObj(ps.crates)) ps.crates = {};
  ps.crates[CRATE_ID] = int0(ps.crates[CRATE_ID]) + int0(n);
}

// 登入禮物：新手禮物（每帳號一次）＋每日禮物（每天一次）。grantKey 防重複
export function applyLoginGifts(ps, accountKey, now = Date.now()) {
  const today = rollEarnDay(ps, now);
  const out = { starter: false, daily: false, red: 0, crates: 0, capped: false };
  const e = ps.earn;
  if (!e.starterGiftClaimed) {
    const key = 'gift|' + accountKey + '|starter|1';
    e.starterGiftClaimed = true;
    if (!hasGrantKey(ps, key)) {
      rememberGrantKey(ps, key);
      const got = addFree(ps, STARTER_GIFT_RED);
      addCrates(ps, STARTER_GIFT_CRATES);
      out.starter = true; out.red += got; out.crates += STARTER_GIFT_CRATES;
      if (got < STARTER_GIFT_RED) out.capped = true;
      pushHistory(ps, { at: new Date(now).toISOString(), type: 'starter_gift', red: got, crates: STARTER_GIFT_CRATES });
    }
  }
  if (e.lastDailyGiftDay !== today) {
    const key = 'gift|' + accountKey + '|daily|' + today;
    e.lastDailyGiftDay = today;
    if (!hasGrantKey(ps, key)) {
      rememberGrantKey(ps, key);
      const got = addFree(ps, DAILY_GIFT);
      out.daily = true; out.red += got;
      if (got < DAILY_GIFT) out.capped = true;
      pushHistory(ps, { at: new Date(now).toISOString(), type: 'daily_gift', day: today, red: got });
    }
  }
  return out;
}

// 有效戰鬥秒數入帳：累積到剩餘秒數，每滿 10 分鐘發 25，受每日 600 上限
export function applyCombatSeconds(ps, accountKey, seconds, grantKey, now = Date.now()) {
  const out = { duplicate: false, addedSec: 0, blocks: 0, red: 0, dailyCapped: false };
  if (grantKey && hasGrantKey(ps, grantKey)) { out.duplicate = true; return out; }
  rollEarnDay(ps, now);
  rememberGrantKey(ps, grantKey);
  const e = ps.earn;
  const sec = Math.max(0, Number(seconds) || 0);
  e.combatRemainderSec = Math.max(0, Number(e.combatRemainderSec) || 0) + sec;
  out.addedSec = sec;
  const blocks = Math.floor(e.combatRemainderSec / COMBAT_BLOCK_SEC + 1e-9);
  if (blocks <= 0) return out;
  e.combatRemainderSec -= blocks * COMBAT_BLOCK_SEC;
  const roomBlocks = Math.max(0, Math.floor((COMBAT_DAILY_CAP - int0(e.playEarnedToday)) / COMBAT_BLOCK_REWARD));
  const payBlocks = Math.min(blocks, roomBlocks);
  if (payBlocks < blocks) out.dailyCapped = true;
  out.blocks = payBlocks;
  if (payBlocks > 0) {
    const want = payBlocks * COMBAT_BLOCK_REWARD;
    const got = addFree(ps, want);
    e.playEarnedToday = int0(e.playEarnedToday) + got;
    out.red = got;
    pushHistory(ps, { at: new Date(now).toISOString(), type: 'combat_reward', blocks: payBlocks, red: got, key: grantKey || '' });
  }
  return out;
}

// 勝利結算箱子：每日首勝 1 箱＋掉落判定（一般關卡 1 次；無盡每完成 10 波 1 次），合計每日上限 3
export function applyVictoryCrates(ps, accountKey, { runId, rolls = 0, contributed = true, rng = Math.random }, now = Date.now()) {
  const out = { firstWin: 0, drops: 0, rollsDone: 0, duplicate: false };
  if (!contributed) return out;
  rollEarnDay(ps, now);
  const e = ps.earn;
  const today = taipeiDay(now);
  const fwKey = 'run|' + runId + '|' + accountKey + '|first_win|1';
  if (!arguments[2].firstWinDisabled && e.firstWinDay !== today && !hasGrantKey(ps, fwKey)) {
    e.firstWinDay = today;
    rememberGrantKey(ps, fwKey);
    if (int0(e.cratesFromVictoryToday) < CRATE_VICTORY_DAILY_CAP) {
      e.cratesFromVictoryToday = int0(e.cratesFromVictoryToday) + 1;
      addCrates(ps, 1);
      out.firstWin = 1;
      pushHistory(ps, { at: new Date(now).toISOString(), type: 'first_win_crate', runId, crates: 1 });
    }
  }
  for (let i = 1; i <= rolls; i++) {
    const key = 'run|' + runId + '|' + accountKey + '|crate_drop|' + i;
    if (hasGrantKey(ps, key)) { out.duplicate = true; continue; }
    // 達掉落上限或合計上限後不再判定（也不累積保底）
    if (int0(e.cratesDroppedToday) >= CRATE_DROP_DAILY_CAP || int0(e.cratesFromVictoryToday) >= CRATE_VICTORY_DAILY_CAP) break;
    rememberGrantKey(ps, key);
    out.rollsDone++;
    const misses = int0(e.crateDropMisses);
    const win = misses + 1 >= CRATE_DROP_PITY || rng() < CRATE_DROP_CHANCE;
    if (win) {
      e.crateDropMisses = 0;
      e.cratesDroppedToday = int0(e.cratesDroppedToday) + 1;
      e.cratesFromVictoryToday = int0(e.cratesFromVictoryToday) + 1;
      addCrates(ps, 1);
      out.drops++;
      pushHistory(ps, { at: new Date(now).toISOString(), type: 'crate_drop', runId, roll: i, crates: 1 });
    } else {
      e.crateDropMisses = misses + 1;
    }
  }
  return out;
}

// 記錄本局每波戰鬥入帳，與發放在同一筆交易寫入，供中途使用除錯指令時收回
export function applyRunCombatSeconds(ps, accountKey, seconds, grantKey, runId, wave, now = Date.now()) {
  const before = Math.max(0, Number(ps.earn.combatRemainderSec) || 0);
  const out = applyCombatSeconds(ps, accountKey, seconds, grantKey, now);
  if (out.duplicate) return out;
  if (!isObj(ps.combatRunLedger) || ps.combatRunLedger.runId !== runId) {
    ps.combatRunLedger = { runId, remainderBefore: before, grants: [] };
  }
  ps.combatRunLedger.grants.push({ key: grantKey, wave, sec: out.addedSec, red: out.red, day: taipeiDay(now) });
  return out;
}

// 收回指定對局的戰鬥紅鑽：只扣免費紅鑽，最多扣到 0；刪除帳本避免重複收回
export function applyDebugRevoke(ps, runId, now = Date.now()) {
  const ledger = ps.combatRunLedger;
  if (!isObj(ledger) || ledger.runId !== runId) return [];
  const entries = [];
  let total = 0;
  for (const g of ledger.grants || []) {
    const requested = int0(g.red);
    const free = int0(ps.wallet.free);
    const removed = Math.min(free, requested);
    ps.wallet.free = free - removed;
    total += removed;
    // 同一天才退回當日戰鬥額度；跨日不動新的一天
    if (ps.earn.day === g.day && taipeiDay(now) === g.day) {
      ps.earn.playEarnedToday = Math.max(0, int0(ps.earn.playEarnedToday) - removed);
    }
    entries.push({ key: g.key, wave: g.wave, sec: g.sec, granted: requested, removed, unrecovered: requested - removed, balance: walletTotal(ps) });
  }
  // 本局累積的戰鬥秒數一併還原，避免之後換成紅鑽
  ps.earn.combatRemainderSec = Math.max(0, Number(ledger.remainderBefore) || 0);
  delete ps.combatRunLedger;
  if (total > 0) pushHistory(ps, { at: new Date(now).toISOString(), type: 'debug_revoke', runId, red: -total });
  return entries;
}

// 除錯指令設定紅鑽：改寫 wallet.free，paid 不動（總額 = amount）
export function applyDebugSetRed(ps, amount) {
  const v = Math.min(RED_DIAMOND_CAP, int0(amount));
  ps.wallet.free = Math.max(0, v - int0(ps.wallet.paid));
  return walletTotal(ps);
}
