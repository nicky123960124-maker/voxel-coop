// 職業清理回歸測試：玩家數值、舊存檔相容、擊殺後不再傳送職業訊息
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import vm from 'node:vm';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import WebSocket from 'ws';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = process.env.VOXEL_TEST_ROOT || HERE;
const RECORD = process.env.RECORD_STATS === '1';
const FIXTURE = path.join(HERE, 'test_player_stats_baseline.json');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const src = fs.readFileSync(path.join(ROOT, 'server.js'), 'utf8');
const world = await import(pathToFileURL(path.join(ROOT, 'shared/world.js')));
const prog = await import(pathToFileURL(path.join(ROOT, 'shared/progression.js')));

function fn(name) {
  const i = src.indexOf('\nfunction ' + name + '(');
  if (i < 0) return '';
  const j = src.indexOf('\n}\n', i);
  return src.slice(i + 1, j + 3);
}
const ctx = { ...world, ...prog };
vm.createContext(ctx);
vm.runInContext(fn('playerClassMasteryLevel') + '\n' + fn('applyTech') + '\nglobalThis.runApplyTech = applyTech;', ctx);

const levels = [1, 2, 3, 5, 10, 20, 35, 50];
const trees = [{}, { atk: 1, hp: 1, spd: 1 }, { atk: 5, hp: 3, spd: 2, gold: 2 }, { atk: 10, hp: 10, spd: 5, gold: 5, luck: 5 }, ...['atk','hp','spd'].map((k) => ({ [k]: world.TECH_NODES[k].max }))];
const legacy = [
  { playerClass: 'swordsman', mastery: { classes: { swordsman: 0, shieldbearer: 0, engineer: 0 }, towers: {} } },
  { playerClass: 'shieldbearer', mastery: { classes: { swordsman: 0, shieldbearer: 11400, engineer: 0 }, towers: {} } },
  { playerClass: 'engineer', mastery: { classes: { swordsman: 640, shieldbearer: 0, engineer: 2610 }, towers: {} } },
  {},
];
const rows = [];
for (const level of levels) for (const tree of trees) for (const old of legacy) {
  const p = { hp: 60, maxHp: 100, playerExp: prog.playerExpForLevel(level), ...structuredClone(old) };
  ctx.runApplyTech(p, tree);
  rows.push({ level, tree: Object.keys(tree).join(','), legacy: old.playerClass || 'none', maxHp: p.maxHp, dmgMult: p.dmgMult, speedMult: p.speedMult, hp: p.hp, startGold: p.startGold, luckMult: p.luckMult });
}
if (RECORD) {
  fs.writeFileSync(FIXTURE, JSON.stringify({ baseCommit: '00104a1', count: rows.length, rows }));
  console.log('recorded', rows.length);
  process.exit(0);
}
const baseline = JSON.parse(fs.readFileSync(FIXTURE, 'utf8'));
assert.deepEqual(rows, baseline.rows);
console.log('PASS - ' + rows.length + ' player stat combinations match ' + baseline.baseCommit + ' (maxHp, dmgMult, speedMult, hp, startGold, luckMult)');
console.log('  initial', JSON.stringify(rows[0]));
console.log('  max', JSON.stringify(rows.find((r) => r.level === 50 && r.tree === 'atk,hp,spd,gold,luck')));

// 舊存檔成就：保留過去已取得的勳章與防禦塔熟練度
assert(prog.computeUnlockedMedals({}, { classes: { swordsman: 11400 }, towers: {} }).includes('medal_mastery_20'));
assert(prog.computeUnlockedMedals({}, { towers: { mg: prog.masteryExpForLevel(5) } }).includes('medal_mastery_5'));
console.log('PASS - previously earned medals and tower mastery remain available');

const port = await new Promise((resolve) => {
  const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); });
});
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'voxel-classclean-'));
const dataFile = path.join(tmp, 'players.json');
let srv, log = '';
const sockets = [];

async function start() {
  srv = spawn(process.execPath, ['server.js'], { cwd: ROOT,
    env: { ...process.env, DATABASE_URL: '', PORT: String(port), ENABLE_DEBUG_COMMANDS: '1',
      VOXEL_DATA_FILE: dataFile, VOXEL_BACKUP_FILE: path.join(tmp, 'players.backup.json'),
      VOXEL_MARKET_FILE: path.join(tmp, 'market.json'), VOXEL_AUDIT_LOG: path.join(tmp, 'audit.log'),
      LEADERBOARD_FILE: path.join(tmp, 'leaderboard.json') },
    stdio: ['ignore', 'pipe', 'pipe'] });
  srv.stdout.on('data', (d) => log += d); srv.stderr.on('data', (d) => log += d);
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch('http://127.0.0.1:' + port + '/')).ok) return; } catch {}
    await sleep(100);
  }
  throw new Error('server did not start');
}
async function stop() {
  const child = srv;
  if (!child || child.exitCode !== null || child.signalCode !== null) return;
  const done = new Promise((r) => child.once('exit', r));
  child.kill('SIGTERM');
  const timer = setTimeout(() => child.kill('SIGKILL'), 3000);
  await done;
  clearTimeout(timer);
}
async function wait(fn, label, ms = 6000) {
  const end = Date.now() + ms;
  while (Date.now() < end) { const v = fn(); if (v) return v; await sleep(25); }
  throw new Error('timeout: ' + label);
}
async function connect(join) {
  const c = { msgs: [], id: null };
  c.ws = new WebSocket('ws://127.0.0.1:' + port); sockets.push(c.ws);
  await new Promise((res, rej) => { c.ws.once('open', res); c.ws.once('error', rej); });
  c.ws.on('message', (d) => { const m = JSON.parse(d.toString()); c.msgs.push(m); if (m.type === 'welcome') { c.id = m.id; c.welcome = m; } });
  c.send = (o) => c.ws.send(JSON.stringify(o));
  c.send({ type: 'join', ...join });
  await wait(() => c.welcome, 'welcome');
  c.stats = async (o = {}) => {
    const req = crypto.randomUUID();
    c.send({ type: 'debug_player_stats', req, ...o });
    return await wait(() => c.msgs.find((m) => m.type === 'debug_player_stats' && m.req === req), 'stats');
  };
  return c;
}
const post = async (url, body) => {
  const r = await fetch('http://127.0.0.1:' + port + url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  return r.json();
};

let failed = false;
try {
  await start();
  const reg = await post('/api/auth/register', { username: 'LegacyTester', password: 'testpass123' });
  assert(reg.ok);
  await stop();

  const data = JSON.parse(fs.readFileSync(dataFile, 'utf8'));
  const key = Object.keys(data).find((k) => data[k] && data[k].username === 'legacytester') || Object.keys(data)[0];
  const oldProgress = { shieldbearer: { uses: 4, xp: 260, level: 3, tech: { sh_a1: 1 }, weaponSkins: ['sh_default', 'sh_rose'], equippedWeaponSkin: 'sh_rose' } };
  data[key].player_class = 'shieldbearer';
  data[key].class_progress = structuredClone(oldProgress);
  data[key].mastery = { classes: { swordsman: 95, shieldbearer: 11400, engineer: 12 }, towers: { mg: 100 } };
  data[key].pinned_medals = ['medal_mastery_20'];
  data[key].player_exp = prog.playerExpForLevel(10);
  fs.writeFileSync(dataFile, JSON.stringify(data));

  await start();
  const login = await post('/api/auth/login', { username: 'LegacyTester', password: 'testpass123' });
  assert(login.ok);
  const A = await connect({ name: 'LegacyTester', token: login.token });
  const B = await connect({ name: 'GuestTester' });

  const initial = await A.stats();
  const expected = baseline.rows.find((r) => r.level === 10 && r.tree === '');
  assert.equal(initial.maxHp, expected.maxHp);
  assert.equal(initial.dmgMult, expected.dmgMult);
  assert.equal(initial.speedMult, expected.speedMult);
  const guest = await B.stats();
  assert.deepEqual([guest.maxHp, guest.dmgMult, guest.speedMult], [baseline.rows[0].maxHp, baseline.rows[0].dmgMult, baseline.rows[0].speedMult]);

  let live = 0;
  for (const level of [1, 5, 20, 50]) for (const tree of trees.slice(0, 4)) {
    const s = await B.stats({ playerExp: prog.playerExpForLevel(level), techTree: tree });
    const e = baseline.rows.find((r) => r.level === level && r.tree === Object.keys(tree).join(','));
    assert.deepEqual([s.maxHp, s.dmgMult, s.speedMult, s.startGold, s.luckMult], [e.maxHp, e.dmgMult, e.speedMult, e.startGold, e.luckMult]);
    live++;
  }
  console.log('PASS - live server stats for legacy account, guest and ' + live + ' level/tech combinations');

  assert(A.welcome.unlockedMedals.includes('medal_mastery_20'));
  assert(A.welcome.pinnedMedals.includes('medal_mastery_20'));

  A.send({ type: 'select_stage', stage: 'plains' });
  await sleep(150);
  A.send({ type: 'debug_skip_launch' });
  await wait(() => A.msgs.some((m) => m.type === 'state' && m.phase === 'combat'), 'combat');
  for (let i = 0; i < 20; i++) A.send({ type: 'debug_coins', action: 'kill', req: i, kind: 'slime', x: 4, z: 4 });
  for (const type of ['select_class', 'class_meta_get', 'class_skin_action', 'class_meta_tech', 'upgrade_class_skill', 'upgrade_class_tech'])
    A.send({ type, cls: 'swordsman' });
  A.send({ type: 'debug_progression', towerKey: 'cannon', towerExp: 200 });
  await sleep(1800);

  const all = [...A.msgs, ...B.msgs];
  const bad = all.filter((m) => /^(class_|player_class|select_class|upgrade_class)/.test(m.type || '') || (m.type === 'mastery_levelup' && m.kind === 'class'));
  assert.deepEqual(bad.map((m) => m.type), []);
  assert(A.msgs.some((m) => m.type === 'mastery_levelup' && m.kind === 'tower'), 'tower mastery notification still works');
  const self = A.welcome.players.find((p) => p.id === A.id);
  assert.equal(self.equippedWeapon.weaponKey, 'wooden_stick');
  console.log('PASS - multiplayer kills send no class messages; tower mastery and starter weapon remain');

  A.ws.close(); B.ws.close();
  await sleep(700);
  await stop();
  const saved = JSON.parse(fs.readFileSync(dataFile, 'utf8'))[key];
  assert.equal(saved.player_class, 'shieldbearer');
  assert.deepEqual(saved.class_progress, oldProgress);
  assert.deepEqual(saved.mastery.classes, { swordsman: 95, shieldbearer: 11400, engineer: 12 });
  assert.equal(saved.mastery.towers.cannon, 200);
  assert(saved.player_exp > prog.playerExpForLevel(10), 'player experience saved');
  console.log('PASS - legacy save fields preserved unchanged and new player progress saved');
  assert(!/ReferenceError|TypeError|SyntaxError|message handler error/.test(log), log);
} catch (e) {
  failed = true;
  console.error(e);
  console.error(log.slice(-4000));
} finally {
  for (const s of sockets) { try { s.terminate(); } catch {} }
  await stop();
  fs.rmSync(tmp, { recursive: true, force: true });
}
process.exit(failed ? 1 : 0);
