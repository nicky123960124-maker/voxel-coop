// 商店第 1 段：戰鬥取得整合測試（真實波次，不用除錯指令推進，避免被標記為除錯局）
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { tileToWorld } from './shared/world.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let passed = 0, failed = 0;
function check(name, fn) { try { fn(); passed++; console.log('PASS - ' + name); } catch (e) { failed++; console.log('FAIL - ' + name + ' :: ' + (e && e.message)); } }
const freePort = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); }); });
const port = await freePort();
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shop-combat-'));
const dataFile = path.join(dir, 'players.json');
const srv = spawn(process.execPath, ['server.js'], { cwd: ROOT, env: { ...process.env, DATABASE_URL: '', PORT: String(port), ENABLE_DEBUG_COMMANDS: '1',
  VOXEL_DATA_FILE: dataFile, VOXEL_BACKUP_FILE: path.join(dir, 'players.backup.json'), VOXEL_MARKET_FILE: path.join(dir, 'market.json'),
  VOXEL_AUDIT_LOG: path.join(dir, 'audit.log'), LEADERBOARD_FILE: path.join(dir, 'leaderboard.json') }, stdio: ['ignore', 'pipe', 'pipe'] });
let log = '';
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
async function waitWaveCleared(c, n, ms = 240000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    if (c.count('wave_cleared') >= n) return true;
    if (c.phase() === 'harvest') return false;
    await sleep(200);
  }
  throw new Error('timeout wave ' + n);
}

try {
  const tA = await register('CombatA');
  const A = await new Client().connect('CombatA', tA);
  const e0 = earn('combata');
  console.log('初始：', JSON.stringify({ free: acc('combata').premium_shop.wallet.free, rem: e0.combatRemainderSec }));

  // 1) 正常局：完成 1 波後撤退前，先看完成波次入帳
  await launch(A);
  buildTowers(A);
  const tStart = Date.now();
  const ok1 = await waitWaveCleared(A, 1);
  const realSec = (Date.now() - tStart) / 1000;
  await sleep(800);
  let e = earn('combata');
  console.log('第 1 波完成？', ok1, '實際經過', realSec.toFixed(1), 's，剩餘秒數', e.combatRemainderSec.toFixed(2), 'phase', A.phase());
  check('完成第 1 波後，剩餘戰鬥秒數增加且不超過實際經過時間', () => { assert.ok(ok1); assert.ok(e.combatRemainderSec > 3); assert.ok(e.combatRemainderSec <= realSec + 6); });
  const remAfterWave1 = e.combatRemainderSec;

  // 2) 2 倍速：另開一局從開局就 2 倍速，完成第 1 波後入帳秒數應接近實際經過時間（約一半的遊戲時間）
  A.send({ type: 'return_hub' });
  await A.wait(() => A.phase() === 'hub', 'hub', 10000);
  await sleep(500);
  const remBefore2x = earn('combata').combatRemainderSec;
  A.send({ type: 'toggle_speed' });
  await launch(A);
  if (A.state.gameSpeed !== 2) { A.send({ type: 'toggle_speed' }); await sleep(300); }
  buildTowers(A);
  const t2 = Date.now();
  const c0 = A.count('wave_cleared');
  const ok2 = await waitWaveCleared(A, c0 + 1);
  const real2 = (Date.now() - t2) / 1000;
  await sleep(800);
  e = earn('combata');
  const inc2 = e.combatRemainderSec - remBefore2x;
  console.log('2 倍速局第 1 波完成？', ok2, '實際', real2.toFixed(1), 's，入帳秒數', inc2.toFixed(2), 'speed', A.state.gameSpeed);
  check('2 倍速下完成波次的入帳秒數接近實際時間（不是 2 倍）', () => { assert.equal(A.state.gameSpeed, 2); assert.ok(ok2); assert.ok(inc2 > 3); assert.ok(inc2 <= real2 + 10); assert.ok(inc2 < real2 * 1.5); });
  A.send({ type: 'toggle_speed' });
  await sleep(300);

  // 3) 未完成波次撤退：不入帳
  const remBeforeRetreat = e.combatRemainderSec;
  await sleep(6000);
  A.send({ type: 'return_hub' });
  await A.wait(() => A.phase() === 'hub', 'hub', 10000);
  await sleep(800);
  e = earn('combata');
  console.log('撤退前剩餘', remBeforeRetreat.toFixed(2), '撤退後', e.combatRemainderSec.toFixed(2));
  check('戰鬥中撤退：未完成波次的秒數不入帳', () => assert.ok(Math.abs(e.combatRemainderSec - remBeforeRetreat) < 0.01));

  // 4) 除錯局：完成波次也不入帳
  await launch(A);
  buildTowers(A);
  A.send({ type: 'debug_state' });
  const remDbg0 = earn('combata').combatRemainderSec;
  const clearedBefore = A.count('wave_cleared');
  const okd = await waitWaveCleared(A, clearedBefore + 1);
  await sleep(800);
  const remDbg1 = earn('combata').combatRemainderSec;
  console.log('除錯局第 1 波完成？', okd, '剩餘', remDbg0.toFixed(2), '→', remDbg1.toFixed(2));
  check('用過除錯指令的對局：完成波次也不累積戰鬥秒數', () => { assert.ok(okd); assert.ok(Math.abs(remDbg1 - remDbg0) < 0.01); });
  A.send({ type: 'return_hub' });
  await A.wait(() => A.phase() === 'hub', 'hub', 10000);
  A.close();
  await sleep(500);

  // 5) 訪客：不建立任何帳號資料
  const before = Object.keys(JSON.parse(fs.readFileSync(dataFile, 'utf8'))).length;
  const Gst = await new Client().connect('GuestCombat');
  await launch(Gst);
  buildTowers(Gst);
  await sleep(5000);
  Gst.send({ type: 'return_hub' });
  await sleep(1500);
  const after = Object.keys(JSON.parse(fs.readFileSync(dataFile, 'utf8'))).length;
  check('訪客遊玩不會新增帳號或商店資料', () => assert.equal(after, before));
  check('訪客沒有收到禮物提示', () => assert.equal(Gst.count('premium_notice'), 0));
  Gst.close();

  const audit = fs.readFileSync(path.join(dir, 'audit.log'), 'utf8').split('\n').filter((l) => l.includes('premium_'));
  console.log('稽核紀錄（premium_*）：'); for (const l of audit) console.log('  ' + l);
  check('auditLog 有記錄戰鬥入帳與丟棄未完成波次', () => { assert.ok(audit.some((l) => l.includes('premium_combat'))); assert.ok(audit.some((l) => l.includes('premium_discard_incomplete_wave'))); });
} catch (e) {
  failed++; console.log('ERROR', e && e.stack);
  console.log(log.slice(-3000));
}
srv.kill('SIGTERM');
console.log('\nSUMMARY passed=' + passed + ' failed=' + failed);
process.exit(failed ? 1 : 0);
