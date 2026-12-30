// 商店第 1b 段：獨立測試資料，從開戰打到實際通關，驗證勝利箱與中途除錯收回。
// 加速只存在於本測試啟動的暫時程序：平原改為 2 波、每波 1 隻怪，打倒怪物後走原本的過波與通關流程。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as PS from './premium-shop.js';
import WebSocket from 'ws';
import { tileToWorld } from './shared/world.js';

let log = '';
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let passed = 0, failed = 0;
function check(name, fn) { try { fn(); passed++; console.log('PASS - ' + name); } catch (e) { failed++; console.log('FAIL - ' + name + ' :: ' + (e && e.message)); } }
const freePort = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); }); });
const port = await freePort();
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shop-victory-'));
const dataFile = path.join(dir, 'players.json');
const srv = spawn(process.execPath, ['--import', pathToFileURL(path.join(ROOT, 'test_shop_stage1b_preload.mjs')).href, 'server.js'], { cwd: ROOT, env: { ...process.env, DATABASE_URL: '', PORT: String(port), ENABLE_DEBUG_COMMANDS: '1',
  VOXEL_DATA_FILE: dataFile, VOXEL_BACKUP_FILE: path.join(dir, 'players.backup.json'), VOXEL_MARKET_FILE: path.join(dir, 'market.json'),
  VOXEL_AUDIT_LOG: path.join(dir, 'audit.log'), LEADERBOARD_FILE: path.join(dir, 'leaderboard.json') }, stdio: ['ignore', 'pipe', 'pipe', 'ipc'] });
srv.stdout.on('data', (d) => { log += d; if (log.length > 20000) log = log.slice(-10000); });
srv.stderr.on('data', (d) => { log += d; if (log.length > 20000) log = log.slice(-10000); });
let ipcId = 0;
function control(m) {
  return new Promise((resolve, reject) => {
    const id = ++ipcId;
    const timer = setTimeout(() => { srv.off('message', on); reject(new Error('ipc timeout ' + m.op)); }, 5000);
    function on(r) { if (!r || r.id !== id) return; clearTimeout(timer); srv.off('message', on); r.error ? reject(new Error(r.error)) : resolve(r.result); }
    srv.on('message', on);
    srv.send({ ...m, id });
  });
}
for (let i = 0; i < 100; i++) { try { if ((await fetch('http://127.0.0.1:' + port + '/')).ok) break; } catch {} await sleep(100); }
const acc = (k) => JSON.parse(fs.readFileSync(dataFile, 'utf8'))[k];
const earn = (k) => acc(k).premium_shop.earn;

async function register(u) {
  const r = await fetch('http://127.0.0.1:' + port + '/api/auth/register', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: u, password: 'test1234' }) });
  return (await r.json()).token;
}
class Client {
  async connect(name, token) {
    this.msgs = []; this.name = name;
    this.ws = new WebSocket('ws://127.0.0.1:' + port);
    await new Promise((res, rej) => { this.ws.once('open', res); this.ws.once('error', rej); });
    this.ws.on('message', (d) => { const m = JSON.parse(d.toString()); this.msgs.push(m); if (m.type === 'welcome') { this.ready = true; this.room = m.room; } if (m.type === 'state') this.state = m; });
    this.send({ type: 'join', name, ...(token ? { token } : { guest: true }) });
    await this.wait(() => this.ready, 'welcome');
    await sleep(300);
    return this;
  }
  send(o) { this.ws.send(JSON.stringify(o)); }
  async wait(fn, label, ms = 8000) { const end = Date.now() + ms; while (Date.now() < end) { const v = fn(); if (v) return v; await sleep(25); } throw new Error('timeout: ' + label + ' ' + this.name); }
  phase() { return this.state && this.state.phase; }
  count(t) { return this.msgs.filter((m) => m.type === t).length; }
  close() { try { this.ws.close(); } catch {} }
}
async function launch(c, stage = 'plains') {
  c.send({ type: 'select_stage', stage });
  await c.wait(() => c.phase() === 'combat', 'combat', 15000);
  await c.wait(() => c.state && c.state.crystalState === 'active', 'wave active', 15000);
}
function buildTowers(c) {
  for (const [gx, gz] of [[2, 2], [-2, 2], [2, -2], [-2, -2], [1, 2], [-1, -2], [3, 0], [-3, 0], [0, 3], [0, -3]]) {
    const w = tileToWorld(gx, gz);
    c.send({ type: 'place_tower', towerType: 'mg', x: w.x, z: w.z });
  }
}
const K = (c) => c.name.toLowerCase();
const shop = (c) => acc(K(c)).premium_shop;
const crateCount = (c) => shop(c).crates[PS.CRATE_ID];
const audit = () => {
  try { return fs.readFileSync(path.join(dir, 'audit.log'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)); }
  catch { return []; }
};
const clients = [];
async function make(name) {
  const c = await new Client().connect(name, await register(name));
  clients.push(c);
  return c;
}
async function hub(c) {
  c.send({ type: 'return_hub' });
  await c.wait(() => c.phase() === 'hub', 'hub', 10000);
  await sleep(250);
  c.state = { ...c.state, crystalState: null };
}
async function start(c) {
  await control({ op: 'hold', account: K(c) });
  const old = c.count('stage_victory');
  c.victoriesBefore = old;
  c.waveCount = c.count('wave_cleared');
  await launch(c);
  buildTowers(c);
}
async function finish(c, label, expected) {
  const before = crateCount(c);
  await control({ op: 'release', account: K(c) });
  await c.wait(() => c.count('stage_victory') > c.victoriesBefore, 'victory ' + label, 30000);
  await sleep(500);
  const state = await control({ op: 'state', account: K(c) });
  const got = crateCount(c) - before;
  const e = earn(K(c));
  const victory = audit().filter((a) => a.event === 'premium_victory_crates' && a.account === K(c)).at(-1);
  console.log(label, JSON.stringify({ got, crates: crateCount(c), day: e.day, firstWinDay: e.firstWinDay, cratesFromVictoryToday: e.cratesFromVictoryToday, red: shop(c).wallet.free, state, lastVictory: victory || null }));
  check(label, () => {
    assert.ok(state && state.phase === 'harvest');
    assert.ok((state.cleared || []).includes('plains'));
    assert.equal(got, expected.got);
    if (expected.firstWin !== undefined) assert.equal(victory.firstWin, expected.firstWin);
    if (expected.drops !== undefined) assert.equal(victory.drops, expected.drops);
    assert.equal(state.debug, !!expected.debug);
  });
  await hub(c);
}
async function run(c, label, expected) { await start(c); await finish(c, label, expected); }

// 開始一局，打完第 1 波並取得戰鬥紅鑽，停在下一波
async function firstWaveWithReward(c) {
  await start(c);
  const n = c.count('wave_cleared');
  await control({ op: 'boost', account: K(c) });
  // 收到過波訊息後立刻暫停，確保停在下一波中途
  await control({ op: 'release', account: K(c) });
  await c.wait(() => c.count('wave_cleared') > n, 'first wave', 15000);
  await control({ op: 'hold', account: K(c) });
  await sleep(400);
}

try {
  const A = await make('WinDaily');
  check('新測試帳號只有新手送的 1 箱', () => assert.equal(crateCount(A), 1));

  // 當天第一場：使用除錯指令並完成通關，不消耗每日首勝資格
  await control({ op: 'drop', value: 0 });
  await start(A);
  A.send({ type: 'debug_state' });
  await sleep(200);
  await finish(A, '當天開局即使用除錯指令：通關不送箱，也不消耗首勝資格', { got: 0, debug: true });
  check('除錯局沒有記錄每日首勝', () => assert.equal(earn(K(A)).firstWinDay, ''));

  await run(A, '每日首勝：實際通關送首勝箱 1 個＋掉落箱 1 個', { got: 2, firstWin: 1, drops: 1 });
  const day1 = earn(K(A)).firstWinDay;
  await run(A, '第二次通關：不再送首勝箱，只送掉落箱，當日合計 3 箱', { got: 1, firstWin: 0, drops: 1 });
  await run(A, '第三次通關：已達每日上限 3 箱，不再送箱', { got: 0, firstWin: 0, drops: 0 });
  check('當日勝利箱總數為 3', () => assert.equal(earn(K(A)).cratesFromVictoryToday, 3));

  await control({ op: 'day' });
  await control({ op: 'drop', value: 0.99 });
  await run(A, '跨日後重置：未掉落時仍送新的每日首勝箱 1 個', { got: 1, firstWin: 1, drops: 0 });
  check('跨日首勝日期已更新', () => assert.notEqual(earn(K(A)).firstWinDay, day1));
  await run(A, '跨日後第二次通關且未掉落：不送箱', { got: 0, firstWin: 0, drops: 0 });
  await control({ op: 'drop', value: 0 });
  await run(A, '跨日後第三次通關：掉落箱額度也重置', { got: 1, firstWin: 0, drops: 1 });

  // 中途使用除錯指令
  const B = await make('DebugMid');
  const b0 = shop(B).wallet;
  await control({ op: 'drop', value: 0 });
  await firstWaveWithReward(B);
  const b1 = shop(B);
  console.log('B 第 1 波後', JSON.stringify({ before: b0, after: b1.wallet, ledger: b1.combatRunLedger }));
  check('中途除錯前：第 1 波已發放 25 戰鬥紅鑽', () => assert.equal(b1.wallet.free, b0.free + 25));
  B.send({ type: 'debug_state' });
  await B.wait(() => shop(B).wallet.free === b0.free, 'revoke');
  B.send({ type: 'debug_state' });
  await sleep(300);
  const revB = audit().filter((a) => a.event === 'premium_debug_revoke' && a.account === K(B));
  check('中途使用除錯指令：立即收回 25 戰鬥紅鑽，新手與每日禮物保留', () => {
    assert.equal(shop(B).wallet.free, b0.free);
    assert.equal(acc(K(B)).red_diamonds, b0.free + b0.paid);
    assert.equal(shop(B).earn.combatRemainderSec, 0);
    assert.equal(shop(B).earn.playEarnedToday, 0);
  });
  check('每筆收回都寫入 auditLog，重複除錯指令不會重複收回', () => {
    assert.equal(revB.length, 1);
    assert.equal(revB[0].removed, 25);
    assert.equal(revB[0].granted, 25);
  });
  await finish(B, '中途使用除錯指令後通關：不送任何箱子', { got: 0, debug: true });
  check('中途除錯局結束後紅鑽不變、未消耗首勝資格', () => {
    assert.equal(shop(B).wallet.free, b0.free);
    assert.equal(earn(K(B)).firstWinDay, '');
  });
  await run(B, '除錯局之後的正常局：照常送首勝箱與掉落箱', { got: 2, firstWin: 1, drops: 1 });

  // 已花費部分餘額：收回最多到 0，不動付費紅鑽
  const C = await make('DebugPoor');
  await firstWaveWithReward(C);
  await control({ op: 'wallet', account: K(C), free: 10 });
  C.send({ type: 'debug_red_diamonds', amount: 7 });
  // debug_red_diamonds 本身也是除錯指令：先收回 10（到 0），再設定為 7
  await sleep(600);
  const revC = audit().filter((a) => a.event === 'premium_debug_revoke' && a.account === K(C));
  check('實際對局餘額不足：只收回剩餘 10，並記錄未收回 15', () => {
    assert.equal(revC.length, 1);
    assert.equal(revC[0].removed, 10);
    assert.equal(revC[0].unrecovered, 15);
    assert.equal(revC[0].balance, 0);
    assert.equal(shop(C).wallet.free, 7);
  });
  await finish(C, '餘額不足的除錯局通關：不送箱', { got: 0, debug: true });

  // 一般撤退：已完成波次仍保留
  const D = await make('RetreatD');
  const d0 = shop(D).wallet.free;
  await firstWaveWithReward(D);
  await hub(D);
  check('正常局撤退：已完成波次的戰鬥紅鑽保留', () => assert.equal(shop(D).wallet.free, d0 + 25));

  // 正常通關後才使用除錯指令，不收回已正常結算的獎勵
  await control({ op: 'boost', account: K(D) });
  await run(D, '撤退後的下一場正常通關：照常送箱', { got: 2, firstWin: 1, drops: 1 });

  // 純規則：多波、負數防護、重複收回、跨日
  const now = Date.parse('2026-12-30T12:00:00+08:00');
  const ps = PS.defaultPremiumShop('clean_new', now);
  ps.wallet = { free: 0, paid: 8 };
  ps.earn.combatRemainderSec = 100;
  PS.applyRunCombatSeconds(ps, 'x', 500, 'k1', 'r1', 1, now);
  PS.applyRunCombatSeconds(ps, 'x', 600, 'k2', 'r1', 2, now);
  ps.wallet.free = 30;
  const entries = PS.applyDebugRevoke(ps, 'r1', now);
  check('規則：多波逐筆收回，免費紅鑽最低為 0，付費紅鑽不動', () => {
    assert.deepEqual(entries.map((e) => [e.granted, e.removed, e.unrecovered]), [[25, 25, 0], [25, 5, 20]]);
    assert.deepEqual(ps.wallet, { free: 0, paid: 8 });
    assert.equal(ps.earn.combatRemainderSec, 100);
  });
  check('規則：重複收回不再生效，也不收回其他對局', () => {
    assert.deepEqual(PS.applyDebugRevoke(ps, 'r1', now), []);
    PS.applyRunCombatSeconds(ps, 'x', 600, 'k3', 'r2', 1, now);
    assert.deepEqual(PS.applyDebugRevoke(ps, 'other', now), []);
    const next = now + 86400000;
    PS.rollEarnDay(ps, next);
    ps.earn.playEarnedToday = 50;
    const e = PS.applyDebugRevoke(ps, 'r2', next);
    assert.equal(e[0].removed, 25);
    assert.equal(ps.earn.playEarnedToday, 50);
  });

  console.log('稽核紀錄（premium_*）：');
  for (const a of audit()) if (a.event.startsWith('premium_') || a.event.startsWith('debug_')) console.log('  ' + JSON.stringify(a));
} catch (e) {
  failed++; console.log('ERROR', e && e.stack);
  console.log(log.slice(-5000));
}
for (const c of clients) c.close();
srv.kill('SIGTERM');
console.log('\nSUMMARY passed=' + passed + ' failed=' + failed);
process.exit(failed ? 1 : 0);
