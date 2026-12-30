// 假貨幣商店（第 3 段）全隊加成伺服器模組：房間啟用佇列、戰鬥倒數、每 10 秒保存、退回與收益倍率。
// 架構：房間加成直接掛在 room.teamBoosts（不進 loadRoomState／saveRoomState）；每房獨立序列化啟用佇列防止競態。
// 資料流：premium_shop_boost_activate → 帳號交易預留 reserved → 確認房間仍在後寫入 room.teamBoosts 並標 active → 戰鬥中用 sdt 倒數並每 10 秒保存 → 房空或重啟依 boostId 去重退回。
import * as db from './db.js';
import { walletTotal } from './premium-shop.js';
import {
  BOOST_TYPES, BOOST_MAX_MS, BOOST_MULT, BOOST_SAVE_INTERVAL_MS,
  validateBoostActivateInput, applyBoostReserve, applyBoostMarkActive, applyBoostProgress, applyBoostRefund,
} from './premium-shop-stage3.js';

export function createPremiumBoostServer({ auditLog, send, getRooms, broadcastToRoom }) {
  const roomsMap = () => (typeof getRooms === 'function' ? getRooms() : new Map());
  const roomQueues = new WeakMap(); // room → Promise 鏈（同房逐筆處理啟用）

  function ensureRoomBoosts(room) {
    if (!room) return null;
    if (!room.teamBoosts) {
      room.teamBoosts = {
        reward: { queue: [], version: 0, lastOwnerName: '' },
        drop: { queue: [], version: 0, lastOwnerName: '' },
        lastSaveAt: 0,
        lastBroadcastAt: 0,
        pendingZero: [],
        closing: false,
      };
    }
    return room.teamBoosts;
  }

  function sumMs(bucket) {
    if (!bucket || !Array.isArray(bucket.queue)) return 0;
    let total = 0;
    for (const seg of bucket.queue) total += Math.max(0, Number(seg.remainingMs) || 0);
    return Math.round(total);
  }

  function roomSnapshot(room) {
    const tb = ensureRoomBoosts(room);
    const phase = room && room.state && room.state.game ? room.state.game.phase : 'hub';
    const playerCount = room && room.state && room.state.players ? room.state.players.size : 0;
    const out = { phase, paused: phase !== 'combat', playerCount };
    for (const t of BOOST_TYPES) {
      const b = tb ? tb[t] : null;
      const rem = sumMs(b);
      out[t] = {
        active: rem > 0,
        remainingMs: rem,
        version: b ? b.version : 0,
        ownerName: rem > 0 && b ? (b.queue[0]?.ownerName || b.lastOwnerName || '') : '',
        segments: b ? b.queue.length : 0,
        mult: rem > 0 ? BOOST_MULT : 1,
      };
    }
    return out;
  }

  function broadcastUpdate(room) {
    if (!room || !roomsMap().has(room.code)) return;
    const payload = { type: 'team_boost_update', roomCode: room.code, boosts: roomSnapshot(room) };
    if (broadcastToRoom) broadcastToRoom(room, payload);
  }

  function sendToPlayer(p, room) {
    if (!p || !p.ws || p.ws.readyState !== 1 || !room) return;
    send(p.ws, { type: 'team_boost_update', roomCode: room.code, boosts: roomSnapshot(room) });
  }

  // ==================== 覆蓋率與中央倍率函式（規格 5.1, 5.2） ====================
  function covKey(p) { return p && (p.accountKey ? 'a:' + p.accountKey : 'g:' + p.id); }

  function ensureCoverage(game) {
    if (!game.boostCoverage) game.boostCoverage = new Map();
    return game.boostCoverage;
  }

  function covEntry(game, p) {
    const map = ensureCoverage(game);
    const k = covKey(p);
    let e = map.get(k);
    if (!e) {
      e = { waveOnlineMs: 0, waveRewardMs: 0, waveDropMs: 0, runOnlineMs: 0, runRewardMs: 0, runDropMs: 0 };
      map.set(k, e);
    }
    return e;
  }

  function beginRun(game) {
    if (!game) return;
    game.boostCoverage = new Map();
    game.runBoosted = false;
  }

  function rewardMultNow(room) {
    const tb = room && room.teamBoosts;
    const g = room && room.state && room.state.game;
    if (!tb || !g || g.phase !== 'combat' || g.gameover) return 1;
    return sumMs(tb.reward) > 0 ? BOOST_MULT : 1;
  }

  function dropMultNow(room) {
    const tb = room && room.teamBoosts;
    const g = room && room.state && room.state.game;
    if (!tb || !g || g.phase !== 'combat' || g.gameover) return 1;
    return sumMs(tb.drop) > 0 ? BOOST_MULT : 1;
  }

  function waveRewardMult(game, p) {
    if (!game || !p) return 1;
    const e = game.boostCoverage && game.boostCoverage.get(covKey(p));
    if (!e || !(e.waveOnlineMs > 0) || !(e.waveRewardMs > 0)) return 1;
    const ratio = Math.max(0, Math.min(1, e.waveRewardMs / e.waveOnlineMs));
    return 1 + (BOOST_MULT - 1) * ratio;
  }

  function resetWaveCoverage(game) {
    if (!game || !game.boostCoverage) return;
    for (const e of game.boostCoverage.values()) {
      e.waveOnlineMs = 0;
      e.waveRewardMs = 0;
      e.waveDropMs = 0;
    }
  }

  function runCoverage(game, p) {
    const e = game && p && game.boostCoverage ? game.boostCoverage.get(covKey(p)) : null;
    if (!e || !(e.runOnlineMs > 0)) return { rewardRatio: 0, dropRatio: 0, rewardMult: 1, dropMult: 1, boosted: !!(game && game.runBoosted) };
    const rewardRatio = Math.max(0, Math.min(1, e.runRewardMs / e.runOnlineMs));
    const dropRatio = Math.max(0, Math.min(1, e.runDropMs / e.runOnlineMs));
    return {
      rewardRatio,
      dropRatio,
      rewardMult: 1 + (BOOST_MULT - 1) * rewardRatio,
      dropMult: 1 + (BOOST_MULT - 1) * dropRatio,
      boosted: !!(game && game.runBoosted) || rewardRatio > 0 || dropRatio > 0,
    };
  }

  // 安全掉落期望倍率包裝：mult <= 0 或 n <= 0 一律回 0（避免 scaleDropAmount 的 mult=0 回退 1 問題）
  function scaleBoostDrop(n, mult, rng = Math.random) {
    const baseN = Number(n);
    const m = Number(mult);
    if (!Number.isFinite(baseN) || baseN <= 0 || !Number.isFinite(m) || m <= 0) return 0;
    const raw = baseN * m;
    const floor = Math.floor(raw + 1e-9);
    return floor + (rng() < raw - floor ? 1 : 0);
  }

  function scaleBoostInt(n, mult) {
    const baseN = Number(n);
    const m = Number(mult);
    if (!Number.isFinite(baseN) || baseN <= 0 || !Number.isFinite(m) || m <= 0) return 0;
    return Math.round(baseN * m);
  }

  // ==================== 戰鬥倒數與每 10 秒保存 ====================
  function persistRoomBoosts(room) {
    const tb = room && room.teamBoosts;
    if (!tb) return Promise.resolve();
    const byAcc = new Map(); // accountKey → [{ boostId, remainingMs }]
    const add = (acc, boostId, rem) => {
      if (!acc || !boostId) return;
      let arr = byAcc.get(acc);
      if (!arr) { arr = []; byAcc.set(acc, arr); }
      arr.push({ boostId, remainingMs: Math.max(0, Math.round(rem)) });
    };
    for (const z of tb.pendingZero.splice(0)) add(z.ownerAccount, z.boostId, 0);
    for (const t of BOOST_TYPES) {
      for (const seg of tb[t].queue) add(seg.ownerAccount, seg.boostId, seg.remainingMs);
    }
    tb.lastSaveAt = Date.now();
    if (!byAcc.size) return Promise.resolve();
    const jobs = [];
    for (const [acc, updates] of byAcc) {
      jobs.push(db.updatePremiumShop(acc, (ps) => {
        const r = applyBoostProgress(ps, updates);
        return r.changed ? { ok: true } : { ok: false };
      }).catch(() => {}));
    }
    return Promise.all(jobs);
  }

  // runRoomTick 呼叫：只在 combat 階段以遊戲時間 sdt 倒數（2 倍速消耗 2 倍）
  function tick(room, game, players, sdt) {
    const tb = ensureRoomBoosts(room);
    if (!tb || !game || game.phase !== 'combat' || game.gameover) return;
    const dtMs = Math.max(0, (Number(sdt) || 0) * 1000);
    if (!(dtMs > 0)) return;

    const rewardWasActive = sumMs(tb.reward) > 0;
    const dropWasActive = sumMs(tb.drop) > 0;
    if (rewardWasActive || dropWasActive) game.runBoosted = true;

    // 累積每位在線玩家的波次與整局覆蓋時間
    for (const p of players.values()) {
      if (!p || !p.ws || p.ws.readyState !== 1) continue;
      const e = covEntry(game, p);
      e.waveOnlineMs += dtMs;
      e.runOnlineMs += dtMs;
      if (rewardWasActive) { e.waveRewardMs += dtMs; e.runRewardMs += dtMs; }
      if (dropWasActive) { e.waveDropMs += dtMs; e.runDropMs += dtMs; }
    }

    let endedAny = false;
    for (const t of BOOST_TYPES) {
      const q = tb[t].queue;
      let eat = dtMs;
      while (eat > 0 && q.length > 0) {
        const head = q[0];
        if (head.remainingMs > eat) {
          head.remainingMs -= eat;
          eat = 0;
        } else {
          eat -= head.remainingMs;
          head.remainingMs = 0;
          tb.pendingZero.push({ boostId: head.boostId, ownerAccount: head.ownerAccount });
          q.shift();
          endedAny = true;
        }
      }
      if (q.length === 0 && (t === 'reward' ? rewardWasActive : dropWasActive)) {
        tb[t].version++;
      }
    }

    const now = Date.now();
    if (endedAny || ((rewardWasActive || dropWasActive) && now - tb.lastSaveAt >= BOOST_SAVE_INTERVAL_MS)) {
      persistRoomBoosts(room);
    }
    if (endedAny || ((rewardWasActive || dropWasActive) && now - tb.lastBroadcastAt >= 1000)) {
      tb.lastBroadcastAt = now;
      broadcastUpdate(room);
    }
  }

  function onLeaveCombat(room) {
    if (!room || !room.teamBoosts) return Promise.resolve();
    const p = persistRoomBoosts(room);
    broadcastUpdate(room);
    return p;
  }

  // ==================== 退回：房間清空或伺服器關閉（規格 5.5） ====================
  async function refundRoomBoosts(room, reason = 'room_empty') {
    const tb = room && room.teamBoosts;
    if (!tb) return [];
    tb.closing = true;
    // 同步抽空佇列，確保重複呼叫不會重複退回
    const toRefund = [];
    for (const t of BOOST_TYPES) {
      for (const seg of tb[t].queue.splice(0)) {
        toRefund.push({ ...seg, type: t });
      }
    }
    const zeroList = tb.pendingZero.splice(0);
    const jobs = [];
    for (const z of zeroList) {
      jobs.push(db.updatePremiumShop(z.ownerAccount, (ps) => {
        const r = applyBoostProgress(ps, [{ boostId: z.boostId, remainingMs: 0 }]);
        return r.changed ? { ok: true } : { ok: false };
      }).catch(() => {}));
    }
    const results = [];
    for (const seg of toRefund) {
      jobs.push(db.updatePremiumShop(seg.ownerAccount, (ps) => {
        const r = applyBoostRefund(ps, seg.boostId, seg.remainingMs, reason);
        return r.changed ? { ok: true, refund: r } : { ok: false, refund: r };
      }).then((res) => {
        if (res && res.ok && res.refund && res.refund.changed) {
          auditLog('premium_boost_refund', {
            account: seg.ownerAccount, boostId: seg.boostId, boostType: seg.type,
            refundedMs: res.refund.refundedMs, reason, roomCode: room.code,
          });
          results.push({ account: seg.ownerAccount, boostId: seg.boostId, ...res.refund });
        }
      }).catch(() => {}));
    }
    await Promise.all(jobs);
    return results;
  }

  function onRoomEmptied(room) {
    return refundRoomBoosts(room, 'room_empty');
  }

  async function shutdownAll() {
    const jobs = [];
    for (const room of roomsMap().values()) {
      jobs.push(refundRoomBoosts(room, 'server_shutdown'));
    }
    await Promise.all(jobs);
  }

  // ==================== 多人同時啟用佇列（規格 5.3, 5.4） ====================
  function enqueueRoom(room, fn) {
    const prev = roomQueues.get(room) || Promise.resolve();
    const next = prev.then(fn, fn);
    roomQueues.set(room, next.catch(() => {}));
    return next;
  }

  async function activateBoost(p, msg) {
    const key = p && p.accountKey;
    if (!key) {
      auditLog('premium_boost_rejected', { account: null, reason: 'guest' });
      return { ok: false, code: 'guest', error: '訪客不能啟用全隊加成，請先登入帳號' };
    }
    const bad = validateBoostActivateInput(msg);
    if (bad) {
      auditLog('premium_boost_rejected', { account: key, reason: 'invalid_input', error: bad });
      return { ok: false, code: 'invalid_input', error: bad };
    }
    const room = p.room;
    if (!room || !roomsMap().has(room.code) || room.code !== msg.roomCode) {
      return { ok: false, code: 'room_mismatch', error: '房間代碼不符，請重新整理後再試' };
    }

    return enqueueRoom(room, async () => {
      const tb = ensureRoomBoosts(room);
      if (!roomsMap().has(room.code) || p.room !== room || tb.closing) {
        return { ok: false, code: 'room_closed', error: '房間已關閉或你已離開原房間' };
      }
      const g = room.state && room.state.game;
      const snap = roomSnapshot(room);
      const beforeRed = Math.max(0, Math.round(p.redDiamonds || 0));

      let outcome = null;
      const tx = await db.updatePremiumShop(key, (ps, row) => {
        outcome = applyBoostReserve(ps, row, msg, {
          roomId: room.code,
          roomSnapshot: snap,
          phase: g ? g.phase : 'hub',
          gameover: !!(g && g.gameover),
        });
        if (outcome.noWrite) return { ok: false, outcome };
        return { ok: true, outcome };
      });

      if (!outcome) return { ok: false, code: 'write_failed', error: (tx && tx.error) || '啟用失敗' };
      if (tx && tx.writeFailed) return { ok: false, code: 'write_failed', error: '寫入失敗，未扣款或扣道具' };
      if (tx && tx.ok && tx.premiumShop) p.redDiamonds = walletTotal(tx.premiumShop);

      const res = outcome.result;
      if (!res.ok || !Array.isArray(outcome.reserved) || !outcome.reserved.length) {
        auditLog('premium_boost_rejected', {
          account: key, seq: msg.seq, boostType: msg.boostType, source: msg.source || 'bag',
          code: res.code || 'rejected', replay: !!res.replay, roomCode: room.code,
        });
        return { ...res, boosts: roomSnapshot(room) };
      }

      // 非同步交易完成後再次確認房間仍在且玩家未換房，並確認未超上限
      const stillHere = roomsMap().has(room.code) && p.room === room && !tb.closing && !(g && (g.phase === 'harvest' || g.gameover));
      const capOk = stillHere && outcome.reserved.every((r) => sumMs(tb[r.type]) + r.remainingMs <= BOOST_MAX_MS);

      if (!capOk) {
        // 取消並退回，絕不加到其他房間
        for (const r of outcome.reserved) {
          await db.updatePremiumShop(key, (ps) => {
            const rf = applyBoostRefund(ps, r.boostId, null, 'room_changed_during_reserve');
            return rf.changed ? { ok: true } : { ok: false };
          }).catch(() => {});
        }
        const got = await db.getPremiumShop(key);
        if (got && got.premiumShop) p.redDiamonds = walletTotal(got.premiumShop);
        auditLog('premium_boost_cancelled', {
          account: key, seq: msg.seq, boostIds: outcome.reserved.map((r) => r.boostId),
          reason: stillHere ? 'cap_race' : 'room_changed', roomCode: room.code,
        });
        return { ok: false, code: 'room_changed', error: '處理期間房間狀態已變更，道具或紅鑽已退回', boosts: roomsMap().has(room.code) ? roomSnapshot(room) : null };
      }

      // 正式套用到房間並標記為 active
      const boostIds = [];
      for (const r of outcome.reserved) {
        tb[r.type].queue.push({
          boostId: r.boostId,
          ownerAccount: key,
          ownerName: p.name || key,
          remainingMs: r.remainingMs,
          initialMs: r.initialMs,
        });
        tb[r.type].version++;
        tb[r.type].lastOwnerName = p.name || key;
        boostIds.push(r.boostId);
      }

      await db.updatePremiumShop(key, (ps) => {
        const mk = applyBoostMarkActive(ps, boostIds, room.code);
        return mk.changed ? { ok: true } : { ok: false };
      }).catch(() => {});

      auditLog('premium_boost_activate', {
        account: key, seq: msg.seq, boostType: msg.boostType, source: msg.source || 'bag',
        boostIds, roomCode: room.code, beforeRed, afterRed: p.redDiamonds,
      });
      broadcastUpdate(room);
      return { ...res, boosts: roomSnapshot(room) };
    });
  }

  return {
    ensureRoomBoosts,
    roomSnapshot,
    broadcastUpdate,
    sendToPlayer,
    beginRun,
    rewardMultNow,
    dropMultNow,
    waveRewardMult,
    resetWaveCoverage,
    runCoverage,
    scaleBoostDrop,
    scaleBoostInt,
    tick,
    onLeaveCombat,
    persistRoomBoosts,
    refundRoomBoosts,
    onRoomEmptied,
    shutdownAll,
    activateBoost,
  };
}
