// 第 3 段驗收測試：機率模擬（開／關保底各 100,000 抽）、全隊加成全情境、開箱防重與碎片、坐騎統一、武器造型裝備與隊友同步。
// 使用獨立暫存目錄與獨立測試埠，完全不碰正式 data/players.json。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import WebSocket from 'ws';
import { FREE_MOUNT_BASE, MOUNTS } from './shared/world.js';
import {
  rollOneCrateDraw, applyOpenCrate, applyEquipCosmetic, applyFreeMountClaim,
  applyBoostReserve, applyBoostMarkActive, applyBoostProgress, applyBoostRefund, applyBoostStartupRecover,
  BOOST_UNIT_MS, BOOST_MAX_MS, POOL_VERSION,
} from './premium-shop-stage3.js';
import { defaultPremiumShop, CRATE_ID } from './premium-shop.js';

let passed = 0;
function ok(name, detail = '') {
  passed++;
  console.log('[PASS]', name, detail ? '— ' + detail : '');
}

// ==================== 1. 機率模擬：關閉保底 vs 開啟保底各 100,000 次 ====================
function runProbSim(usePity, N = 100000) {
  const counts = { rare: 0, epic: 0, legendary: 0, mythic: 0 };
  const nonPityCounts = { rare: 0, epic: 0, legendary: 0, mythic: 0 };
  let nonPityTotal = 0;
  const epicPityCounts = { rare: 0, epic: 0, legendary: 0, mythic: 0 };
  let epicPityTotal = 0;
  let mythicPityTotal = 0;
  let mythicPityNonMythic = 0;
  let maxNoEpicStreak = 0, curNoEpic = 0;
  let maxNoMythicStreak = 0, curNoMythic = 0;
  let pity = { sinceEpic: 0, sinceMythic: 0 };

  for (let i = 0; i < N; i++) {
    const r = rollOneCrateDraw(pity, { usePity });
    counts[r.rarity]++;
    if (r.pityTriggered === 'mythic') {
      mythicPityTotal++;
      if (r.rarity !== 'mythic') mythicPityNonMythic++;
    } else if (r.pityTriggered === 'epic') {
      epicPityTotal++;
      epicPityCounts[r.rarity]++;
    } else {
      nonPityTotal++;
      nonPityCounts[r.rarity]++;
    }
    if (r.rarity === 'rare') curNoEpic++; else curNoEpic = 0;
    if (r.rarity !== 'mythic') curNoMythic++; else curNoMythic = 0;
    if (curNoEpic > maxNoEpicStreak) maxNoEpicStreak = curNoEpic;
    if (curNoMythic > maxNoMythicStreak) maxNoMythicStreak = curNoMythic;
    pity = r.pityAfter;
  }
  const pct = (c, tot) => +((c / Math.max(1, tot)) * 100).toFixed(3);
  return {
    usePity, N,
    overallPct: { rare: pct(counts.rare, N), epic: pct(counts.epic, N), legendary: pct(counts.legendary, N), mythic: pct(counts.mythic, N) },
    nonPityPct: { rare: pct(nonPityCounts.rare, nonPityTotal), epic: pct(nonPityCounts.epic, nonPityTotal), legendary: pct(nonPityCounts.legendary, nonPityTotal), mythic: pct(nonPityCounts.mythic, nonPityTotal) },
    epicPityPct: { rare: pct(epicPityCounts.rare, epicPityTotal), epic: pct(epicPityCounts.epic, epicPityTotal), legendary: pct(epicPityCounts.legendary, epicPityTotal), mythic: pct(epicPityCounts.mythic, epicPityTotal) },
    epicPityTotal, mythicPityTotal, mythicPityNonMythic, maxNoEpicStreak, maxNoMythicStreak,
  };
}

const baseTarget = { rare: 60, epic: 28, legendary: 10, mythic: 2 };
const simOff = runProbSim(false, 100000);
const simOn = runProbSim(true, 100000);
console.log('PROB_SIM_OFF:', JSON.stringify(simOff));
console.log('PROB_SIM_ON:', JSON.stringify(simOn));

for (const k of Object.keys(baseTarget)) {
  assert(Math.abs(simOff.overallPct[k] - baseTarget[k]) <= 0.5, 'no-pity ' + k + ' out of ±0.5pp: ' + simOff.overallPct[k]);
  assert(Math.abs(simOn.nonPityPct[k] - baseTarget[k]) <= 0.5, 'pity-on non-pity-draws ' + k + ' out of ±0.5pp: ' + simOn.nonPityPct[k]);
}
assert.equal(simOn.maxNoEpicStreak, 9, 'with pity ON, max consecutive rare must be <= 9');
assert.equal(simOn.maxNoMythicStreak, 39, 'with pity ON, max consecutive non-mythic must be <= 39');
assert.equal(simOn.epicPityPct.rare, 0, '10th draw pity must never drop rare');
assert.equal(simOn.mythicPityNonMythic, 0, '40th draw pity must always drop mythic');

// 同時觸發第 10 抽與第 40 抽保底 → 神話保底優先
const bothPity = rollOneCrateDraw({ sinceEpic: 9, sinceMythic: 39 }, { usePity: true });
assert.equal(bothPity.rarity, 'mythic');
assert.equal(bothPity.pityTriggered, 'mythic');
assert.deepEqual(bothPity.pityAfter, { sinceEpic: 0, sinceMythic: 0 });
ok('機率模擬（關閉保底 & 開啟保底各 100,000 次）＋第 10／40 抽保底與優先順序', JSON.stringify({ off: simOff.overallPct, on: simOn.overallPct }));

// ==================== 2. 純規則：重複轉碎片、重啟不重複退回、坐騎統一 ====================
// 坐騎 7 款統一檢查
const mountIds = Object.keys(MOUNTS);
assert.equal(mountIds.length, 7, 'should have 7 mounts');
assert.equal(FREE_MOUNT_BASE.speedMult, 1.45);
assert.equal(FREE_MOUNT_BASE.flyHeight, 4.0);
for (const id of mountIds) {
  assert.equal(MOUNTS[id].speedMult, 1.45, id + ' speedMult must be 1.45');
  assert.equal(MOUNTS[id].flyHeight, 4.0, id + ' flyHeight must be 4.0');
}
ok('坐騎速度統一（7 款皆 ×1.45、高度 4.0）', mountIds.join(', '));

// 重複轉碎片精準檢查（固定 RNG 讓 4 個稀有度各自重複 1 次）
{
  const ps = defaultPremiumShop('clean_new');
  const row = { owned_skins: ['default', 'flame_mage', 'royal_mecha', 'celestial_seraph'], owned_mounts: ['sky_bird', 'star_bike', 'void_dragon'] };
  ps.cosmetics = ['ws_bamboo_stick', 'ws_ocean_sword', 'ws_amber_cannon', 'fx_dawn_steps', 'ws_aurora_stick', 'ws_aurora_sword', 'ws_aurora_cannon'];
  ps.crates[CRATE_ID] = 4;
  // 控制 rngInt 依序抽到 rare(0), epic(60), legendary(88), mythic(98)，並取 index 0
  const seqVals = [0, 0, 60, 0, 88, 0, 98, 0];
  let idx = 0;
  const rngInt = (a, b) => { const v = seqVals[idx++]; return Math.min(b - 1, Math.max(a, v)); };
  const expected = [10, 25, 60, 150];
  for (let i = 0; i < 4; i++) {
    const r = applyOpenCrate(ps, row, { seq: ps.nextSeq, count: 1, poolVersion: POOL_VERSION }, { inHub: true, rngInt });
    assert.equal(r.ok, true);
    assert.equal(r.result.draws[0].duplicate, true);
    assert.equal(r.result.draws[0].shards, expected[i]);
  }
  assert.equal(ps.shards, 10 + 25 + 60 + 150);
  ok('重複物品轉碎片精準檢查（稀有 10 / 史詩 25 / 傳說 60 / 神話 150）', 'total=' + ps.shards);
}

// 伺服器重啟還原（reserved / active / consumed / refunded）不重複退回
{
  const ps = defaultPremiumShop('clean_new');
  ps.boostItems.reward = 2;
  ps.boostItems.drop = 1;
  const row = {};
  const r1 = applyBoostReserve(ps, row, { seq: 1, boostType: 'reward', source: 'bag', roomCode: 'R1' }, { roomId: 'R1', phase: 'hub', roomSnapshot: {} });
  const r2 = applyBoostReserve(ps, row, { seq: 2, boostType: 'drop', source: 'bag', roomCode: 'R1' }, { roomId: 'R1', phase: 'hub', roomSnapshot: {} });
  assert.equal(r1.ok, true);
  assert.equal(r2.ok, true);
  // r1 維持 reserved；r2 進入 active 且消耗到剩 900000 ms
  applyBoostMarkActive(ps, [r2.reserved[0].boostId], 'R1');
  applyBoostProgress(ps, [{ boostId: r2.reserved[0].boostId, remainingMs: 900000 }]);
  // 第一次啟動還原
  const rec1 = applyBoostStartupRecover(ps);
  assert.equal(rec1.recovered, 2);
  assert.equal(ps.boostItems.reward, 2, 'reserved boost must refund item');
  assert.equal(ps.savedBoostMs.drop, 900000, 'active boost must refund remainingMs to savedBoostMs');
  // 第二次啟動還原：絕不可重複退回
  const rec2 = applyBoostStartupRecover(ps);
  assert.equal(rec2.recovered, 0);
  assert.equal(ps.boostItems.reward, 2);
  assert.equal(ps.savedBoostMs.drop, 900000);
  // 手動再呼叫退回同一 boostId：也絕不可重複退回
  const dupRef = applyBoostRefund(ps, r2.reserved[0].boostId, 900000);
  assert.equal(dupRef.changed, false);
  assert.equal(ps.savedBoostMs.drop, 900000);
  ok('activeBoosts 狀態機與重啟還原（reserved/active/consumed/refunded 絕不重複退回）');
}

// ==================== 3. 整合伺服器測試（獨立暫存目錄＋獨立埠） ====================
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'voxel-stage3-'));
const PORT = 3463;
const BASE_HTTP = 'http://127.0.0.1:' + PORT;
const BASE_WS = 'ws://127.0.0.1:' + PORT;

function startServer() {
  return new Promise((resolve, reject) => {
    const proc = spawn('node', ['server.js'], {
      cwd: process.cwd(),
      env: { ...process.env, PORT: String(PORT), ENABLE_DEBUG_COMMANDS: '1', DATABASE_URL: '', VOXEL_DATA_FILE: path.join(tmpDir, 'players.json'), VOXEL_BACKUP_FILE: path.join(tmpDir, 'players.backup.json'), VOXEL_MARKET_FILE: path.join(tmpDir, 'market.json'), VOXEL_AUDIT_LOG: path.join(tmpDir, 'audit.log'), LEADERBOARD_FILE: path.join(tmpDir, 'leaderboard.json') },
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    let out = '';
    const onData = (b) => {
      out += b.toString();
      if (out.includes('listening on')) resolve(proc);
    };
    proc.stdout.on('data', onData);
    proc.stderr.on('data', (b) => { out += b.toString(); });
    proc.on('exit', (code) => reject(new Error('Server exited early: ' + code + ' ' + out)));
    setTimeout(() => reject(new Error('Server start timeout: ' + out)), 12000);
  });
}

function stopServer(proc, sig = 'SIGTERM') {
  return new Promise((resolve) => {
    if (!proc || proc.exitCode !== null) return resolve();
    proc.once('exit', () => resolve());
    proc.kill(sig);
    setTimeout(() => { try { proc.kill('SIGKILL'); } catch {} resolve(); }, 5000);
  });
}

async function api(p, body) {
  const res = await fetch(BASE_HTTP + p, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  return res.json();
}

function connectWs(token, name = 'Tester', roomCode = null) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(BASE_WS);
    const msgs = [];
    const waiters = [];
    ws.on('message', (raw) => {
      const m = JSON.parse(raw.toString());
      msgs.push(m);
      for (let i = waiters.length - 1; i >= 0; i--) {
        if (waiters[i].pred(m)) { const w = waiters.splice(i, 1)[0]; w.resolve(m); }
      }
    });
    const waitFor = (pred, timeoutMs = 6000) => new Promise((res, rej) => {
      const hit = msgs.find(pred);
      if (hit) return res(hit);
      const t = setTimeout(() => rej(new Error('waitFor timeout')), timeoutMs);
      waiters.push({ pred, resolve: (m) => { clearTimeout(t); res(m); } });
    });
    const waitNext = (pred, timeoutMs = 6000) => new Promise((res, rej) => {
      const t = setTimeout(() => rej(new Error('waitNext timeout')), timeoutMs);
      waiters.push({ pred, resolve: (m) => { clearTimeout(t); res(m); } });
    });
    ws.on('open', () => {
      const join = token ? { type: 'join', name, token } : { type: 'join', name, guest: true };
      if (roomCode) join.roomCode = roomCode;
      ws.send(JSON.stringify(join));
    });
    waitFor((m) => m.type === 'welcome').then(async (initMsg) => {
      const rj = await waitFor((m) => m.type === 'room_joined', 4000).catch(() => null);
      if (rj && rj.room) initMsg.room = rj.room;
      if (roomCode && (!initMsg.room || initMsg.room.code !== roomCode)) {
        const joinedP = waitNext((m) => m.type === 'room_joined' && m.room && m.room.code === roomCode, 4000);
        ws.send(JSON.stringify({ type: 'room_join', code: roomCode }));
        const rj2 = await joinedP;
        initMsg.room = rj2.room;
      }
      resolve({
        ws, init: initMsg, msgs,
        send: (o) => ws.send(JSON.stringify(o)),
        waitFor, waitNext,
        close: () => new Promise((r) => { ws.once('close', r); ws.close(); }),
      });
    }).catch(reject);
    ws.on('error', reject);
  });
}

// 預先寫入一個舊帳號到暫存 players.json，驗證啟動遷移會發免費蒼穹飛鳥且保留舊坐騎
fs.writeFileSync(path.join(tmpDir, 'players.json'), JSON.stringify({
  legacy_u: {
    username: 'legacy_u', display_name: '舊玩家', password_hash: 'x',
    diamonds: 500, red_diamonds: 400, owned_skins: ['default'], equipped_skin: 'default',
    owned_mounts: ['phoenix'], equipped_mount: 'phoenix',
  },
}, null, 2));

let proc = await startServer();
try {
  // 驗證舊帳號遷移：保留 phoenix 且補發 sky_bird + freeMountClaimed=true
  const dbAfterMig = JSON.parse(fs.readFileSync(path.join(tmpDir, 'players.json'), 'utf8'));
  assert(dbAfterMig.legacy_u.owned_mounts.includes('phoenix'), 'legacy mount preserved');
  assert(dbAfterMig.legacy_u.premium_shop.legacyGrants.mounts.includes('sky_bird'), 'legacy got free sky_bird via legacyGrants');
  assert.equal(dbAfterMig.legacy_u.premium_shop.earn.freeMountClaimed, true);
  assert.equal(dbAfterMig.legacy_u.premium_shop.wallet.free, 400);
  ok('舊帳號遷移保留既有坐騎並自動補發免費蒼穹飛鳥');

  // 建立 4 個新測試帳號
  const accs = [];
  for (let i = 1; i <= 4; i++) {
    const r = await api('/api/auth/register', { username: 's3u' + i, password: 'Password123!' });
    assert.ok(r.token, 'register s3u' + i + ': ' + JSON.stringify(r));
    const dbNow = JSON.parse(fs.readFileSync(path.join(tmpDir, 'players.json'), 'utf8'));
    assert(dbNow['s3u' + i].owned_mounts.includes('sky_bird'), 'new account gets free sky_bird');
    accs.push(r);
  }
  ok('新帳號自動取得免費蒼穹飛鳥（freeMountClaimed）');

  // 連線 p1（開啟房間），給紅鑽，購買箱子與加成道具
  const p1 = await connectWs(accs[0].token, 'P1');
  const room1 = p1.init.room.code;
  p1.send({ type: 'debug_red_diamonds', amount: 5000 });
  await new Promise((r) => setTimeout(r, 150));

  async function getShop(c) {
    const p = c.waitNext((m) => m.type === 'premium_shop_state');
    c.send({ type: 'premium_shop_get' });
    return p;
  }
  let st1 = (await getShop(p1)).state;
  assert.equal(st1.wallet.total, 5000);

  // 買 10 箱（+新手禮物原本有 1 箱 = 11 箱）
  let buyP = p1.waitNext((m) => m.type === 'premium_shop_result');
  p1.send({ type: 'premium_shop_buy', action: 'buy', itemId: 'crate_cosmetic_s1_x10', qty: 10, seq: st1.nextSeq, catalogVersion: st1.catalogVersion });
  let buyR = await buyP;
  assert.equal(buyR.result.ok, true);
  st1 = buyR.state;
  const cratesBeforeOpen = st1.crates;
  assert(cratesBeforeOpen >= 10);

  // 開 1 箱 + 重送同一 seq（防重送／連點）
  const openSeq = st1.nextSeq;
  let openP = p1.waitNext((m) => m.type === 'premium_shop_crate_result');
  p1.send({ type: 'premium_shop_open_crate', count: 1, seq: openSeq, poolVersion: st1.poolVersion });
  let openR = await openP;
  assert.equal(openR.result.ok, true);
  assert.equal(openR.result.draws.length, 1);
  assert.equal(openR.state.crates, cratesBeforeOpen - 1);

  // 重送同一 seq：回傳原結果且不重複扣箱
  let replayP = p1.waitNext((m) => m.type === 'premium_shop_crate_result');
  p1.send({ type: 'premium_shop_open_crate', count: 1, seq: openSeq, poolVersion: st1.poolVersion });
  let replayR = await replayP;
  assert.equal(replayR.result.replay, true);
  assert.equal(replayR.state.crates, cratesBeforeOpen - 1, 'replay must not deduct crate twice');

  // 十連開
  st1 = replayR.state;
  openP = p1.waitNext((m) => m.type === 'premium_shop_crate_result');
  p1.send({ type: 'premium_shop_open_crate', count: 10, seq: st1.nextSeq, poolVersion: st1.poolVersion });
  openR = await openP;
  assert.equal(openR.result.ok, true);
  assert.equal(openR.result.draws.length, 10);
  assert.equal(openR.state.crates, cratesBeforeOpen - 11);
  st1 = openR.state;
  ok('開箱（單開、十連、重送防重複扣箱）', 'draws=1+10, remaining=' + st1.crates);

  // ==================== 4. 武器造型裝備、重登保留、隊友同步 ====================
  // 確保 p1 擁有 ws_bamboo_stick 與 ws_aurora_stick（用碎片或直寫於暫存檔）
  // 先讓 p1 透過測試買到或直接在暫存測試把碎片/造型確認，這裡先開到或用碎片兌換：
  // 為了測試穩定，給 p1 買箱直到拿到或直接用碎片兌換 ws_bamboo_stick（80 碎）
  if (!st1.owned.cosmetics.includes('ws_bamboo_stick')) {
    // 補夠箱子開或直接驗證兌換；最快且走真實流程：再買 10 箱並開到有碎片再兌換，或檢查是否已擁有
    for (let round = 0; round < 5 && !st1.owned.cosmetics.includes('ws_bamboo_stick') && st1.shards < 80; round++) {
      await new Promise((r) => setTimeout(r, 1100));
      let bp = p1.waitNext((m) => m.type === 'premium_shop_result');
      p1.send({ type: 'premium_shop_buy', action: 'buy', itemId: 'crate_cosmetic_s1_x10', qty: 10, seq: st1.nextSeq, catalogVersion: st1.catalogVersion });
      st1 = (await bp).state;
      let op = p1.waitNext((m) => m.type === 'premium_shop_crate_result');
      p1.send({ type: 'premium_shop_open_crate', count: 10, seq: st1.nextSeq, poolVersion: st1.poolVersion });
      st1 = (await op).state;
    }
    if (!st1.owned.cosmetics.includes('ws_bamboo_stick')) {
      await new Promise((r) => setTimeout(r, 1100));
      let ep = p1.waitNext((m) => m.type === 'premium_shop_result');
      p1.send({ type: 'premium_shop_buy', action: 'exchange', itemId: 'exchange:ws_bamboo_stick', qty: 1, seq: st1.nextSeq, catalogVersion: st1.catalogVersion });
      st1 = (await ep).state;
    }
  }
  assert(st1.owned.cosmetics.includes('ws_bamboo_stick'), 'p1 owns ws_bamboo_stick');

  await new Promise((r) => setTimeout(r, 1100)); // 避開每秒 5 次頻率限制
  // 錯誤武器搭配（ws_bamboo_stick 裝在 sword）必須拒絕
  let eqBadP = p1.waitNext((m) => m.type === 'premium_shop_equip_result');
  p1.send({ type: 'premium_shop_equip', action: 'equip_cosmetic', skinId: 'ws_bamboo_stick', weaponKey: 'dragon_sword' });
  let eqBad = await eqBadP;
  assert.equal(eqBad.result.ok, false);
  assert.equal(eqBad.result.code, 'weapon_mismatch');

  // 讓 p2、p3、p4 加入同一房間（共 4 人）
  const p2 = await connectWs(accs[1].token, 'P2', room1);
  const p3 = await connectWs(accs[2].token, 'P3', room1);
  const p4 = await connectWs(accs[3].token, 'P4', room1);

  // p1 正確裝備 ws_bamboo_stick → p2 必須收到 player_weapon_changed 帶 weaponSkin='ws_bamboo_stick'，且不含 wallet/history
  const p2Watch = p2.waitNext((m) => m.type === 'player_weapon_changed' && m.equippedWeapon && m.equippedWeapon.weaponSkin === 'ws_bamboo_stick');
  const eqOkP = p1.waitNext((m) => m.type === 'premium_shop_equip_result');
  p1.send({ type: 'premium_shop_equip', action: 'equip_cosmetic', skinId: 'ws_bamboo_stick', weaponKey: 'wooden_stick' });
  const eqOk = await eqOkP;
  assert.equal(eqOk.result.ok, true);
  const p2Got = await p2Watch;
  assert.equal(p2Got.equippedWeapon.weaponSkin, 'ws_bamboo_stick');
  assert.equal(p2Got.wallet, undefined, 'must not leak wallet to teammates');
  assert.equal(p2Got.history, undefined, 'must not leak history to teammates');

  // p1 重新登入後造型還在
  await p1.close();
  const p1Re = await connectWs(accs[0].token, 'P1', room1);
  const selfAfterRe = p1Re.init.players.find((x) => x.id === p1Re.init.id);
  assert.equal(selfAfterRe.equippedWeapon.weaponSkin, 'ws_bamboo_stick', 'weaponSkin persists across relogin');
  ok('武器造型裝備、錯誤武器拒絕、重登保留、隊友即時同步（不洩露錢包）');

  // ==================== 5. 全隊加成：4 人共享、多人同時啟用、主城暫停、戰鬥 2x 倒數、換房、斷線、最後一人離開退回 ====================
  // 給 p1Re 與 p2 各買 2 個獎勵加成與 1 個掉落加成
  p1Re.send({ type: 'debug_red_diamonds', amount: 2000 });
  p2.send({ type: 'debug_red_diamonds', amount: 2000 });
  await new Promise((r) => setTimeout(r, 150));

  st1 = (await getShop(p1Re)).state;
  let st2 = (await getShop(p2)).state;
  for (const [c, stObj, id] of [
    [p1Re, st1, 'boost_reward_30'], [p1Re, null, 'boost_drop_30'],
    [p2, st2, 'boost_reward_30'], [p2, null, 'boost_drop_30'],
  ]) {
    const cur = stObj || (await getShop(c)).state;
    const bp = c.waitNext((m) => m.type === 'premium_shop_result');
    c.send({ type: 'premium_shop_buy', action: 'buy', itemId: id, qty: 1, seq: cur.nextSeq, catalogVersion: cur.catalogVersion });
    await bp;
  }
  st1 = (await getShop(p1Re)).state;
  st2 = (await getShop(p2)).state;

  await new Promise((r) => setTimeout(r, 1100)); // 避開每秒 5 次頻率限制
  // 兩人同時啟用同類加成（reward）：只有先到的成功，另一人拿到 version_mismatch（不扣道具）
  const b1P = p1Re.waitNext((m) => m.type === 'premium_shop_boost_result');
  const b2P = p2.waitNext((m) => m.type === 'premium_shop_boost_result');
  const b3Update = p3.waitNext((m) => m.type === 'team_boost_update' && m.boosts && m.boosts.reward && m.boosts.reward.active);
  const b4Update = p4.waitNext((m) => m.type === 'team_boost_update' && m.boosts && m.boosts.reward && m.boosts.reward.active);
  p1Re.send({ type: 'premium_shop_boost_activate', boostType: 'reward', source: 'bag', roomCode: room1, seq: st1.nextSeq });
  p2.send({ type: 'premium_shop_boost_activate', boostType: 'reward', source: 'bag', roomCode: room1, seq: st2.nextSeq });
  const [b1, b2] = await Promise.all([b1P, b2P]);
  await Promise.all([b3Update, b4Update]);
  const winner = b1.result.ok ? b1 : b2;
  const loser = b1.result.ok ? b2 : b1;
  assert.equal(winner.result.ok, true, 'one concurrent activator succeeds');
  assert.equal(loser.result.ok, false, 'other concurrent activator rejected');
  assert.equal(loser.result.code, 'version_mismatch', 'conflict returns version_mismatch');
  assert.equal(loser.state.boostItems.reward, 1, 'loser item must not be deducted');

  // 另一人帶正確 expectedVersion 確認延長 +30 分鐘 → 成功（總計 60 分鐘）
  const loserClient = b1.result.ok ? p2 : p1Re;
  const extP = loserClient.waitNext((m) => m.type === 'premium_shop_boost_result');
  loserClient.send({
    type: 'premium_shop_boost_activate', boostType: 'reward', source: 'bag', roomCode: room1,
    seq: loser.state.nextSeq, extend: true, expectedVersion: loser.result.currentVersion,
  });
  const extR = await extP;
  assert.equal(extR.result.ok, true);
  assert.equal(extR.result.boosts.reward.remainingMs, 2 * BOOST_UNIT_MS);

  // 同時開不同類加成（drop）→ 成功
  st1 = (await getShop(p1Re)).state;
  const dropP = p1Re.waitNext((m) => m.type === 'premium_shop_boost_result');
  p1Re.send({ type: 'premium_shop_boost_activate', boostType: 'drop', source: 'bag', roomCode: room1, seq: st1.nextSeq });
  const dropR = await dropP;
  assert.equal(dropR.result.ok, true);
  assert.equal(dropR.result.boosts.drop.remainingMs, BOOST_UNIT_MS);
  ok('4 人房間共享加成＋多人同時啟用競態（先到先得、版本確認延長、不同類並存）');

  // 確認主城暫停：等 1.2 秒，剩餘時間完全不變
  await new Promise((r) => setTimeout(r, 1200));
  const afterHubWait = (await getShop(p1Re)).state.roomBoosts;
  assert.equal(afterHubWait.reward.remainingMs, 2 * BOOST_UNIT_MS, 'boost must pause in hub');
  assert.equal(afterHubWait.paused, true);
  ok('主城階段加成暫停不倒數');

  // 戰鬥階段倒數測試（1× 與 2× 速度）：開啟關卡後只在 combat 倒數，2 倍速消耗加倍
  p2.send({ type: 'select_stage', stage: 'plains' });
  await p2.waitNext((m) => m.type === 'state' && m.phase === 'combat', 12000);
  const remStart = (await getShop(p1Re)).state.roomBoosts.reward.remainingMs;
  await new Promise((r) => setTimeout(r, 1100));
  const remAfter1x = (await getShop(p1Re)).state.roomBoosts.reward.remainingMs;
  const drop1x = remStart - remAfter1x;
  assert(drop1x >= 700 && drop1x <= 1800, 'combat 1x countdown should decrease ~1100ms, got ' + drop1x);
  p2.send({ type: 'toggle_speed' });
  await new Promise((r) => setTimeout(r, 1100));
  const remAfter2x = (await getShop(p1Re)).state.roomBoosts.reward.remainingMs;
  const drop2x = remAfter1x - remAfter2x;
  assert(drop2x >= 1600 && drop2x <= 3200, 'combat 2x countdown should decrease ~2200ms, got ' + drop2x);
  // 回到主城後立即暫停倒數（4 人房全體同意撤退）
  const hubWait = p2.waitNext((m) => m.type === 'state' && m.phase === 'hub', 8000);
  for (const c of [p1Re, p2, p3, p4]) c.send({ type: 'return_hub' });
  await hubWait;
  await new Promise((r) => setTimeout(r, 200));
  const remHub1 = (await getShop(p1Re)).state.roomBoosts.reward.remainingMs;
  await new Promise((r) => setTimeout(r, 900));
  const remHub2 = (await getShop(p1Re)).state.roomBoosts.reward.remainingMs;
  assert.equal(remHub2, remHub1, 'boost pauses immediately after returning to hub');
  ok('戰鬥階段倒數（1× 約 ' + drop1x + 'ms、2× 約 ' + drop2x + 'ms）＋回主城即暫停');

  // 換房測試：p4 離開建新房，新房不應帶走原房間的加成
  const p4SwitchP = p4.waitNext((m) => m.type === 'team_boost_update');
  p4.send({ type: 'leave_room' });
  const p4Sw = await p4SwitchP;
  assert.equal(p4Sw.boosts.reward.active, false, 'leaving to new room must not carry boost');
  await p4.close();

  // 啟用者之一（p1Re）斷線離開，但房內還有 p2、p3 → 加成留在原房間不退回
  await p1Re.close();
  await new Promise((r) => setTimeout(r, 300));
  const stillInRoom = (await getShop(p2)).state.roomBoosts;
  assert(stillInRoom.reward.remainingMs > BOOST_UNIT_MS && stillInRoom.reward.remainingMs <= 2 * BOOST_UNIT_MS, 'boost stays in room while others remain: ' + stillInRoom.reward.remainingMs);

  // 最後兩人（p2、p3）都離開 → cleanupEmptyRoom 退回剩餘時間到原啟用者帳號 savedBoostMs
  await p2.close();
  await p3.close();
  await new Promise((r) => setTimeout(r, 500));

  // 重新登入 p1 確認退回的 savedBoostMs，且重新啟用 savedBoostMs 成功
  const p1Back = await connectWs(accs[0].token, 'P1');
  const st1Back = (await getShop(p1Back)).state;
  assert(st1Back.savedBoostMs.reward > BOOST_UNIT_MS - 15000 && st1Back.savedBoostMs.reward <= BOOST_UNIT_MS, 'p1 reward boost refunded to savedBoostMs: ' + st1Back.savedBoostMs.reward);
  assert(st1Back.savedBoostMs.drop > BOOST_UNIT_MS - 15000 && st1Back.savedBoostMs.drop <= BOOST_UNIT_MS, 'p1 drop boost refunded to savedBoostMs: ' + st1Back.savedBoostMs.drop);
  const savedRewardExact = st1Back.savedBoostMs.reward;
  const reActP = p1Back.waitNext((m) => m.type === 'premium_shop_boost_result');
  p1Back.send({ type: 'premium_shop_boost_activate', boostType: 'reward', source: 'saved', roomCode: p1Back.init.room.code, seq: st1Back.nextSeq });
  const reActR = await reActP;
  assert.equal(reActR.result.ok, true);
  assert.equal(reActR.state.savedBoostMs.reward, 0);
  ok('換房不帶走＋啟用者斷線留房＋最後一人離開退回 savedBoostMs＋免費重啟用');

  // 伺服器重啟（SIGTERM 正常關閉再啟動）：進行中的加成退回 savedBoostMs，重啟後不重複退回
  await stopServer(proc, 'SIGTERM');
  proc = await startServer();
  const p1AfterRestart = await connectWs(accs[0].token, 'P1');
  const stAfterRestart = (await getShop(p1AfterRestart)).state;
  assert.equal(stAfterRestart.savedBoostMs.reward, savedRewardExact, 'shutdown + restart refunded active boost once');
  await p1AfterRestart.close();
  ok('伺服器重啟退回剩餘加成且不重複退回');
} finally {
  await stopServer(proc, 'SIGTERM');
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
console.log('ALL_STAGE3_TESTS_PASSED (' + passed + ' suites)');
