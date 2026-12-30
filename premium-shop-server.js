// 假貨幣商店（第 1 段）伺服器轉接層：把房間事件轉成 premium_shop 交易。
// 架構：server.js 在節點呼叫本檔 → 本檔依房間狀態判斷資格（在線、貢獻、除錯局）→ db.updatePremiumShop 寫入 → 成功後更新玩家記憶體紅鑽並通知。
// 房間的計時狀態放在 game.premiumEarn（隨房間切換），每波每位玩家累積「在線秒數」與貢獻旗標；只有完成的波次才入帳。
import crypto from 'node:crypto';
import * as db from './db.js';
import {
  applyLoginGifts, applyRunCombatSeconds, applyDebugRevoke, applyVictoryCrates, applyDebugSetRed, walletTotal, CRATE_ID,
} from './premium-shop.js';

export function createPremiumShopServer({ auditLog }) {
  // 房間 → 該房間的 game 物件（房間狀態切換時 game 會變，所以事件當下記錄）
  const roomGames = new WeakMap();

  function earnState(game) {
    if (!game.premiumEarn) {
      game.premiumEarn = { runId: '', active: false, waveSeq: 0, completedWaves: 0, lastAt: 0, players: new Map(), victorySettled: false, endlessSettled: false, settledWaveNo: -1 };
    }
    return game.premiumEarn;
  }
  const debugRun = (game, room) => !!(game.runDebugUsed || (room && room.debugUsed) || (game.premiumEarn && game.premiumEarn.debug));
  const revoking = new Map(); // 帳號 → 進行中的收回交易
  const isOnline = (p) => !!(p && p.ws && p.ws.readyState === 1);

  function track(st, p) {
    let t = st.players.get(p.accountKey);
    if (!t) {
      t = { sec: 0, dmgBase: Number(p.damageDealt) || 0, builtBase: Number(p.matchTowersBuilt) || 0, contributed: false, runContributed: false, ref: p };
      st.players.set(p.accountKey, t);
    }
    t.ref = p;
    return t;
  }
  // 貢獻：自己或自己的塔造成傷害，或自己有建塔（與波次開始時的基準比較）
  function refreshContribution(t, p) {
    if ((Number(p.damageDealt) || 0) > t.dmgBase || (Number(p.matchTowersBuilt) || 0) > t.builtBase) t.contributed = true;
    if (t.contributed) t.runContributed = true;
  }

  function beginRun(game, room) {
    const st = earnState(game);
    if (room) roomGames.set(room, game);
    st.runId = Date.now().toString(36) + '-' + crypto.randomBytes(4).toString('hex');
    st.active = true;
    st.waveSeq = 1;
    st.completedWaves = 0;
    st.lastAt = Date.now();
    st.players = new Map();
    st.victorySettled = false;
    st.endlessSettled = false;
    st.settledWaveNo = -1;
    st.debug = false;
    st.pendingCrates = 0;
    st.revokeFailed = new Set();
    st.combatAccounts = new Set();
  }

  // 每個房間 tick 呼叫：只在 combat 階段累積伺服器實際經過時間（用 dt 真實時間，2 倍速不多算）
  function tick(game, players, room) {
    const st = game.premiumEarn;
    if (!st || !st.active) return;
    const now = Date.now();
    const elapsed = Math.max(0, Math.min(5, (now - st.lastAt) / 1000)); // 上限 5 秒，避免暫停後一次補太多
    st.lastAt = now;
    if (game.phase !== 'combat') return;
    for (const p of players.values()) {
      if (!p.accountKey || !isOnline(p)) continue;
      const t = track(st, p);
      refreshContribution(t, p);
      t.sec += elapsed;
    }
  }

  function syncPlayer(p, total) {
    if (!p) return;
    p.redDiamonds = total;
  }
  function notify(p, payload) {
    if (isOnline(p)) { try { p.ws.send(JSON.stringify(payload)); } catch {} }
  }

  // 寫入成功後才更新記憶體與通知；失敗只記稽核
  async function grant(accountKey, p, mutator, event, extra = {}) {
    const r = await db.updatePremiumShop(accountKey, mutator);
    if (!r || !r.ok) {
      auditLog('premium_grant_failed', { account: accountKey, event, error: r && r.error });
      return null;
    }
    syncPlayer(p, r.redDiamonds);
    return r;
  }

  // 波次完成：把該波在線且有貢獻的玩家秒數入帳
  async function settleWave(game, players, room, waveLabel) {
    const st = game.premiumEarn;
    if (!st || !st.active) return;
    if (st.revokeFailed && st.revokeFailed.size) onDebug(game, room).catch(() => {});
    st.completedWaves++;
    st.settledWaveNo = Number(game.endlessWave) || 0;
    const seq = st.waveSeq++;
    const skip = debugRun(game, room);
    const jobs = [];
    for (const [key, t] of st.players) {
      const p = [...players.values()].find((q) => q.accountKey === key);
      if (p) refreshContribution(t, p);
      const sec = t.sec;
      const contributedThisWave = t.contributed;
      // 下一波重新計算：基準改為目前數值
      t.sec = 0;
      t.contributed = false;
      if (p) { t.dmgBase = Number(p.damageDealt) || 0; t.builtBase = Number(p.matchTowersBuilt) || 0; }
      if (skip || !p || !isOnline(p) || !(sec > 0)) continue;
      if (!contributedThisWave) continue; // 該波沒有貢獻（掛機）不累積
      const runId = st.runId;
      const grantKey = 'run|' + runId + '|' + key + '|combat|' + seq;
      if (!st.combatAccounts) st.combatAccounts = new Set();
      st.combatAccounts.add(key);
      jobs.push(grant(key, p, (ps) => {
        // 排隊期間才使用除錯指令：這筆直接不發
        if (st.runId === runId && debugRun(game, room)) return { ok: true, out: { skipped: true, red: 0 } };
        return { ok: true, out: applyRunCombatSeconds(ps, key, sec, grantKey, runId, waveLabel) };
      }, 'combat').then((r) => {
        if (!r || !r.out || r.out.duplicate || r.out.skipped) return;
        auditLog('premium_combat', { account: key, runId: st.runId, wave: waveLabel, seq, sec: +sec.toFixed(2), red: r.out.red, balance: r.redDiamonds });
        notify(p, { type: 'meta_update', redDiamonds: r.redDiamonds });
        if (r.out.red > 0) notify(p, { type: 'premium_notice', text: '💎 有效戰鬥獎勵：紅鑽 +' + r.out.red, redDiamonds: r.redDiamonds });
      }));
    }
    if (skip) auditLog('premium_skip_debug_run', { runId: st.runId, wave: waveLabel });
    await Promise.all(jobs);
  }

  // 對局中使用除錯指令：收回全隊本局已發的戰鬥紅鑽，之後也不再發紅鑽或箱子
  async function onDebug(game, room) {
    const st = game && game.premiumEarn;
    if (!st) return;
    if (!st.revokeFailed) st.revokeFailed = new Set();
    // 已正常結束的對局不動；只有進行中或尚有待寫入箱子的對局要處理
    if (!st.active && !(st.pendingCrates > 0) && !st.revokeFailed.size) return;
    const first = !st.debug;
    st.debug = true;
    const runId = st.runId;
    const keys = new Set(first ? [...(st.combatAccounts || [])] : [...st.revokeFailed]);
    const jobs = [];
    for (const key of keys) {
      const job = db.updatePremiumShop(key, (ps) => ({ ok: true, entries: applyDebugRevoke(ps, runId) })).then((r) => {
        if (!r || !r.ok) {
          if (st.runId === runId) st.revokeFailed.add(key);
          auditLog('premium_debug_revoke_failed', { account: key, runId, error: r && r.error });
          return;
        }
        if (st.runId === runId) st.revokeFailed.delete(key);
        const entries = r.entries || [];
        for (const e of entries) auditLog('premium_debug_revoke', { account: key, runId, ...e });
        if (!entries.length) return;
        const removed = entries.reduce((n, e) => n + e.removed, 0);
        const online = room && room.state && room.state.players ? [...room.state.players.values()] : [];
        const t = st.players.get(key);
        const targets = online.filter((p) => p.accountKey === key);
        if (!targets.length && t && t.ref) targets.push(t.ref);
        for (const p of targets) {
          syncPlayer(p, r.redDiamonds);
          notify(p, { type: 'meta_update', redDiamonds: r.redDiamonds });
          if (removed > 0) notify(p, { type: 'premium_notice', text: '本局使用了除錯指令，已收回戰鬥紅鑽 ' + removed + '；本局不發放紅鑽與造型箱', redDiamonds: r.redDiamonds });
        }
      });
      const prev = revoking.get(key) || Promise.resolve();
      const tail = Promise.allSettled([prev, job]).then(() => {});
      revoking.set(key, tail);
      tail.then(() => { if (revoking.get(key) === tail) revoking.delete(key); });
      jobs.push(job);
    }
    await Promise.all(jobs);
  }

  // 箱子寫入前再檢查一次，避免結算空窗發箱
  async function grantCrates(game, room, key, p, opts, event) {
    const st = game.premiumEarn;
    st.pendingCrates = (st.pendingCrates || 0) + 1;
    try {
      return await grant(key, p, (ps) => {
        if ((st.runId === opts.runId && st.debug) || (st.runId === opts.runId && debugRun(game, room))) {
          return { ok: true, out: { firstWin: 0, drops: 0, rollsDone: 0, duplicate: false, skipped: true } };
        }
        return { ok: true, out: applyVictoryCrates(ps, key, opts) };
      }, event);
    } finally {
      if (st.runId === opts.runId) st.pendingCrates = Math.max(0, (st.pendingCrates || 1) - 1);
    }
  }

  // 勝利：先把最後一波算完成，再發首勝箱與掉落箱
  async function onVictory(game, players, room, { endless = false } = {}) {
    const st = game.premiumEarn;
    if (!st || !st.active || st.victorySettled) return;
    st.victorySettled = true;
    // 最終波若已由 endlessWaveCleared 結算過，就不再重複結算
    if (st.settledWaveNo !== (Number(game.endlessWave) || 0)) await settleWave(game, players, room, 'final');
    st.active = false;
    if (debugRun(game, room)) return;
    const jobs = [];
    for (const p of players.values()) {
      if (!p.accountKey || !isOnline(p)) continue;
      const t = st.players.get(p.accountKey);
      const contributed = !!(t && (refreshContribution(t, p), t.runContributed)) || (Number(p.damageDealt) || 0) > 0 || (Number(p.matchTowersBuilt) || 0) > 0;
      if (!contributed) continue;
      const rolls = endless ? Math.floor(st.completedWaves / 10) : 1;
      const key = p.accountKey;
      jobs.push(grantCrates(game, room, key, p, { runId: st.runId, rolls, contributed: true }, 'victory_crates').then((r) => {
        if (!r || !r.out) return;
        const got = r.out.firstWin + r.out.drops;
        auditLog('premium_victory_crates', { account: key, runId: st.runId, rolls, firstWin: r.out.firstWin, drops: r.out.drops, crates: r.premiumShop.crates && r.premiumShop.crates[CRATE_ID] });
        notify(p, { type: 'meta_update', redDiamonds: r.redDiamonds });
        if (got > 0) notify(p, { type: 'premium_notice', text: '🎁 勝利獎勵：造型箱 ×' + got, redDiamonds: r.redDiamonds });
      }));
    }
    await Promise.all(jobs);
  }

  // 無盡模式結束：沒有「勝利」，只依完成波次做掉箱判定（每 10 波 1 次），不發首勝箱
  async function onEndlessEnd(game, players, room) {
    const st = game.premiumEarn;
    if (!st || !st.active || st.endlessSettled) return;
    st.endlessSettled = true;
    st.active = false;
    if (debugRun(game, room)) return;
    const rolls = Math.floor(st.completedWaves / 10);
    if (rolls <= 0) return;
    const jobs = [];
    for (const p of players.values()) {
      if (!p.accountKey || !isOnline(p)) continue;
      const t = st.players.get(p.accountKey);
      const contributed = !!(t && t.runContributed) || (Number(p.damageDealt) || 0) > 0 || (Number(p.matchTowersBuilt) || 0) > 0;
      if (!contributed) continue;
      const key = p.accountKey;
      jobs.push(grantCrates(game, room, key, p, { runId: st.runId, rolls, contributed: true, firstWinDisabled: true }, 'endless_crates').then((r) => {
        if (!r || !r.out) return;
        auditLog('premium_endless_crates', { account: key, runId: st.runId, rolls, drops: r.out.drops });
        if (r.out.drops > 0) notify(p, { type: 'premium_notice', text: '🎁 無盡獎勵：造型箱 ×' + r.out.drops, redDiamonds: r.redDiamonds });
      }));
    }
    await Promise.all(jobs);
  }

  // 失敗／撤退／回城／房間清空：已完成波次先前已入帳；未完成波次的秒數直接丟棄
  function discardIncomplete(game, reason) {
    const st = game && game.premiumEarn;
    if (!st || !st.active) return;
    if (reason === 'defeat' && game.stage === 'endless') return; // 無盡結束由 onEndlessEnd 處理
    if (st.revokeFailed && st.revokeFailed.size) onDebug(game, null).catch(() => {});
    let lost = 0;
    for (const t of st.players.values()) lost += t.sec;
    st.active = false;
    for (const t of st.players.values()) t.sec = 0;
    if (lost > 0) auditLog('premium_discard_incomplete_wave', { runId: st.runId, reason, sec: +lost.toFixed(2) });
  }

  function onRoomEmptied(room) {
    const game = roomGames.get(room);
    if (game) discardIncomplete(game, 'room_empty');
  }

  // 登入禮物（新手＋每日）：只給登入帳號
  async function onLogin(p) {
    if (!p || !p.accountKey) return;
    const key = p.accountKey;
    const r = await grant(key, p, (ps) => ({ ok: true, out: applyLoginGifts(ps, key) }), 'login_gifts');
    if (!r || !r.out) return;
    const o = r.out;
    if (o.starter || o.daily) {
      auditLog('premium_login_gift', { account: key, starter: o.starter, daily: o.daily, red: o.red, crates: o.crates, balance: r.redDiamonds });
      notify(p, { type: 'meta_update', redDiamonds: r.redDiamonds });
      const parts = [];
      if (o.starter) parts.push('新手禮物：紅鑽 +' + 100 + '、造型箱 ×' + o.crates);
      if (o.daily) parts.push('每日禮物：紅鑽 +' + 50);
      notify(p, { type: 'premium_notice', text: '🎁 ' + parts.join('　'), redDiamonds: r.redDiamonds });
    } else {
      notify(p, { type: 'meta_update', redDiamonds: r.redDiamonds });
    }
  }

  async function debugSetRed(p, amount) {
    if (!p || !p.accountKey) { if (p) p.redDiamonds = Math.max(0, Math.round(Number(amount) || 0)); return; }
    // 先完成收回，再套用除錯指令指定的餘額
    if (revoking.has(p.accountKey)) await revoking.get(p.accountKey);
    const r = await db.updatePremiumShop(p.accountKey, (ps) => { applyDebugSetRed(ps, amount); return { ok: true }; });
    if (r && r.ok) syncPlayer(p, r.redDiamonds);
  }

  // 新帳號（clean_new）不發 10 萬鑽石登入郵件；舊帳號照舊
  async function loginMailAllowed(key) {
    const r = await db.getPremiumShop(key);
    const cohort = r && r.premiumShop && r.premiumShop.cohort;
    return cohort !== 'clean_new';
  }

  return { beginRun, tick, onDebug, settleWave, onVictory, onEndlessEnd, discardIncomplete, onRoomEmptied, onLogin, debugSetRed, loginMailAllowed, walletTotal };
}

