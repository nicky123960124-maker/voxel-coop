// 假貨幣商店（第 2 段）購買轉接層：WebSocket 商店請求 → 驗證 → db.updatePremiumShop → 回覆。
// 架構：server.js 只把 premium_shop_* 訊息轉交本檔；本檔負責訪客、頻率、主城判斷，交易本身由 premium-shop-trade.js 在帳號鎖內完成。
// 資料流：premium_shop_buy → 驗證 → updatePremiumShop(applyTrade) → 成功後同步玩家記憶體的紅鑽與擁有清單 → 回傳結果與最新商店狀態。
import * as db from './db.js';
import { walletTotal } from './premium-shop.js';
import {
  applyTrade, validateTradeInput, catalogOut, shopStateOut, CATALOG_VERSION, PROBABILITY_NOTICE,
} from './premium-shop-trade.js';

const RATE_MAX = 5;       // 每帳號每秒最多 5 次商店請求
const RATE_WINDOW = 1000;

export function createPremiumShopTradeServer({ auditLog, send }) {
  const hits = new Map(); // 帳號 → 最近請求時間

  function rateOk(key) {
    const now = Date.now();
    const arr = (hits.get(key) || []).filter((t) => now - t < RATE_WINDOW);
    if (arr.length >= RATE_MAX) { hits.set(key, arr); return false; }
    arr.push(now);
    hits.set(key, arr);
    return true;
  }

  const inHub = (p) => {
    const g = p && p.room && p.room.state && p.room.state.game;
    return !!g && (g.phase === 'hub' || g.phase === 'launching');
  };

  async function loadState(p, extra = {}) {
    if (!p.accountKey) return { guest: true, catalogVersion: CATALOG_VERSION, ...extra };
    const got = await db.getPremiumShop(p.accountKey);
    const ps = got && got.premiumShop;
    if (!ps) return { guest: false, catalogVersion: CATALOG_VERSION, ...extra };
    // 擁有清單以玩家記憶體為準再聯集 legacyGrants（記憶體在登入時已由 db 聯集）
    const row = { owned_skins: p.ownedSkins || ['default'], owned_mounts: p.ownedMounts || [] };
    return shopStateOut(ps, row, { guest: false, inHub: inHub(p), ...extra });
  }

  async function handleGet(p) {
    const state = await loadState(p);
    send(p.ws, { type: 'premium_shop_state', state, catalog: catalogOut(), probability: PROBABILITY_NOTICE });
  }

  function syncOwned(p, ps) {
    const lg = ps && ps.legacyGrants ? ps.legacyGrants : {};
    if (!Array.isArray(p.ownedSkins)) p.ownedSkins = ['default'];
    for (const id of lg.skins || []) if (!p.ownedSkins.includes(id)) p.ownedSkins.push(id);
    if (!Array.isArray(p.ownedMounts)) p.ownedMounts = [];
    for (const id of lg.mounts || []) if (!p.ownedMounts.includes(id)) p.ownedMounts.push(id);
  }

  async function handleBuy(p, msg) {
    const key = p.accountKey;
    if (!key) {
      auditLog('premium_trade_rejected', { account: null, reason: 'guest', itemId: typeof msg.itemId === 'string' ? msg.itemId.slice(0, 64) : null });
      send(p.ws, { type: 'premium_shop_result', result: { ok: false, code: 'guest', error: '訪客不能購買，請先登入帳號' } });
      return;
    }
    if (!rateOk(key)) {
      auditLog('premium_trade_rejected', { account: key, reason: 'rate_limit' });
      send(p.ws, { type: 'premium_shop_result', result: { ok: false, code: 'rate_limit', error: '操作太頻繁，請稍後再試' }, state: await loadState(p) });
      return;
    }
    const bad = validateTradeInput(msg);
    if (bad) {
      auditLog('premium_trade_rejected', { account: key, reason: 'invalid_input', error: bad });
      send(p.ws, { type: 'premium_shop_result', result: { ok: false, code: 'invalid_input', error: bad }, state: await loadState(p) });
      return;
    }
    const before = { red: Math.max(0, Math.round(p.redDiamonds || 0)) };
    let outcome = null;
    const r = await db.updatePremiumShop(key, (ps, row) => {
      outcome = applyTrade(ps, row, msg, { inHub: inHub(p) });
      // 重送或序號錯誤不寫入；業務拒絕仍要保存 nextSeq 與 recentRequests
      if (outcome.noWrite) return { ok: false, trade: outcome };
      return { ok: true, trade: outcome };
    });
    if (!outcome) {
      send(p.ws, { type: 'premium_shop_result', result: { ok: false, code: 'write_failed', error: (r && r.error) || '交易失敗' } });
      return;
    }
    if (r && r.writeFailed) {
      send(p.ws, { type: 'premium_shop_result', result: { ok: false, code: 'write_failed', error: '寫入失敗，未扣款' } });
      return;
    }
    const result = outcome.result;
    if (r && r.ok && r.premiumShop) {
      p.redDiamonds = walletTotal(r.premiumShop);
      syncOwned(p, r.premiumShop);
    }
    auditLog(result.ok ? 'premium_trade' : 'premium_trade_rejected', {
      account: key, seq: msg.seq, itemId: msg.itemId, action: msg.action,
      ok: !!result.ok, code: result.code || 'ok', replay: !!result.replay,
      beforeRed: before.red, afterRed: r && r.premiumShop ? walletTotal(r.premiumShop) : before.red,
    });
    const state = await loadState(p);
    send(p.ws, { type: 'premium_shop_result', result, state, catalog: result.code === 'catalog_changed' ? catalogOut() : undefined,
      ownedSkins: p.ownedSkins, ownedMounts: p.ownedMounts, redDiamonds: p.redDiamonds });
  }

  async function handle(p, msg) {
    if (!p || !msg || typeof msg.type !== 'string') return false;
    if (msg.type === 'premium_shop_get') { await handleGet(p); return true; }
    if (msg.type === 'premium_shop_buy') { await handleBuy(p, msg); return true; }
    return false;
  }

  return { handle };
}
