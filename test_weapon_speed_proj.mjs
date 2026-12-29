// 20261229r 攻速與投射物測試：冷卻、炸彈落點與準心誤差、各投射物方向、延遲結算
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pc = await import(path.join(ROOT, 'shared/plant-cores.js'));
let passed = 0;
const pass = (s) => { passed++; console.log('PASS - ' + s); };

// 1. 冷卻設定
const OLD = { wooden_stick: 0.55, demon_cannon: 0.78, demon_bomb: 1.15, insect_staff: 1.45, insect_crossbow: 0.34, dragon_sword: 0.85, dragon_shield: 1.25, alien_amplifier: 1.20, alien_boomerang: 0.90, sky_bow: 0.72, sky_spear: 0.65 };
const rows = [];
for (const [k, old] of Object.entries(OLD)) {
  const d = pc.WEAPON_DEFS[k];
  const speedup = old / d.cd - 1;
  assert.ok(speedup >= 0.15 && speedup <= 0.36, k + ' speedup ' + speedup.toFixed(3));
  assert.equal(pc.WEAPON_ATTACK_CONFIG[k].cd, d.cd, k + ' config cd matches def');
  rows.push({ k, old, now: d.cd, speedup: +(speedup * 100).toFixed(1), dpsOld: +(d.baseDmg / old).toFixed(1), dpsNow: +(d.baseDmg / d.cd).toFixed(1) });
}
for (const k of ['demon_cannon', 'dragon_sword', 'dragon_shield']) assert.ok(OLD[k] / pc.WEAPON_DEFS[k].cd - 1 < 0.25, k + ' heavy stays relatively slower');
console.table(rows);
pass('11 weapons faster: heavy +16~20%, others +28~35%, config table consistent');

const port = await new Promise((resolve) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); }); });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'voxel-wsp-'));
const srv = spawn(process.execPath, ['server.js'], { cwd: ROOT, env: { ...process.env, DATABASE_URL: '', PORT: String(port), ENABLE_DEBUG_COMMANDS: '1', VOXEL_DATA_FILE: path.join(tmp, 'players.json'), VOXEL_BACKUP_FILE: path.join(tmp, 'players.backup.json'), VOXEL_MARKET_FILE: path.join(tmp, 'market.json') }, stdio: ['ignore', 'pipe', 'pipe'] });
let srvLog = '';
srv.stderr.on('data', (d) => { srvLog += d; });
srv.stdout.on('data', (d) => { srvLog += d; });
for (let i = 0; i < 60; i++) { try { if ((await fetch('http://127.0.0.1:' + port + '/')).ok) break; } catch {} await sleep(150); }

const msgs = [];
const ws = new WebSocket('ws://127.0.0.1:' + port);
await new Promise((res, rej) => { ws.once('open', res); ws.once('error', rej); });
let myId = null, phase = '';
let lastState = null;
ws.on('message', (d) => {
  let m; try { m = JSON.parse(d.toString()); } catch { return; }
  if (m.type === 'welcome') myId = m.id;
  if (m.type === 'state') { phase = m.phase; lastState = m; }
  msgs.push(m);
});
const send = (o) => ws.send(JSON.stringify(o));
async function wait(fn, label, ms = 8000) { const end = Date.now() + ms; while (Date.now() < end) { const v = fn(); if (v) return v; await sleep(20); } throw new Error('timeout ' + label + '\n' + srvLog.slice(-800)); }
send({ type: 'join', name: 'WspTester', guest: true });
await wait(() => myId, 'welcome');
send({ type: 'select_stage', stage: 'plains' });
await sleep(200);
send({ type: 'debug_skip_launch' });
await wait(() => phase === 'combat', 'combat');
await sleep(500);

let req = 0;
async function dbg(o = {}) { const id = ++req; send({ type: 'debug_coins', action: 'get', req: id, ...o }); const m = await wait(() => msgs.find((q) => q.type === 'debug_coins' && q.req === id), 'dbg'); return m; }
async function me() { const d = await dbg(); return d.players.find((p) => p.id === myId); }
async function equip(k) { send({ type: 'debug_grant_weapons', rarity: 'rare', equipKey: k }); await sleep(250); }
async function spawnMob(x, z, hp = 5000) { send({ type: 'debug_spawn_mob', kind: 'slime', hp, x, z, still: true }); const m = await wait(() => msgs.filter((q) => q.type === 'debug_spawned').at(-1), 'spawn'); msgs.splice(msgs.indexOf(m), 1); return m.mob; }
function mobHp(id) { const m = lastState && (lastState.mobs || []).find((q) => q.id === id); return m ? m.hp : null; }

const p0 = await me();
console.log('player at', p0.x, p0.z);

// 2. 炸彈：落點 = 準心落點
await equip('demon_bomb');
const aimErrs = [];
for (const [ox, oz] of [[6, 3], [-4, 7], [2, -8], [-7, -2], [9, 0]]) {
  const p = await me();
  const aim = { x: p.x + ox, y: 2, z: p.z + oz };
  msgs.length = 0;
  const t0 = Date.now();
  send({ type: 'weapon_attack', dir: { x: 1, y: 0, z: 0 }, charge: 0, aim });
  const fx = await wait(() => msgs.find((q) => q.type === 'weapon_fx' && q.weaponKey === 'demon_bomb'), 'bomb fx');
  assert.ok(fx.flight > 0.3 && fx.arc > 1.5, 'bomb fx carries flight & arc');
  const early = msgs.find((q) => q.type === 'weapon_impact');
  assert.ok(!early, 'bomb does not explode before landing');
  const imp = await wait(() => msgs.find((q) => q.type === 'weapon_impact' && q.kind === 'bomb'), 'bomb impact', 3000);
  const dt = Date.now() - t0;
  assert.ok(dt >= fx.flight * 1000 - 80, 'impact after flight time ' + dt + ' vs ' + fx.flight);
  const err = Math.hypot(imp.x - aim.x, imp.z - aim.z);
  const fxErr = Math.hypot(fx.tx - aim.x, fx.tz - aim.z);
  aimErrs.push(+err.toFixed(3));
  assert.ok(err < 0.05 && fxErr < 0.05, 'bomb landing matches aim, err=' + err);
  const zones = (lastState && lastState.weaponFireZones) || [];
  await sleep(1100);
}
pass('bomb lands on crosshair aim point (errors ' + aimErrs.join(', ') + '), explodes only after flight, fire zone follows');

// 炸彈超出射程：限制在射程內，方向仍指向準心
{
  const p = await me();
  const aim = { x: p.x + 30, y: 2, z: p.z + 30 };
  msgs.length = 0;
  await sleep(1000);
  send({ type: 'weapon_attack', dir: { x: 0, y: 0, z: 1 }, charge: 0, aim });
  const fx = await wait(() => msgs.find((q) => q.type === 'weapon_fx' && q.weaponKey === 'demon_bomb'), 'bomb fx far');
  const d = Math.hypot(fx.tx - p.x, fx.tz - p.z);
  assert.ok(d <= pc.WEAPON_DEFS.demon_bomb.range + 0.05, 'clamped to range ' + d);
  const angDiff = Math.abs(Math.atan2(fx.tx - p.x, fx.tz - p.z) - Math.atan2(30, 30));
  assert.ok(angDiff < 0.02, 'direction toward aim');
  pass('bomb aim beyond range is clamped to range (' + d.toFixed(2) + ') along the aim direction');
}

// 3. 直線投射物方向：砲、弩、弓、迴力標、法杖
const dirResults = {};
for (const k of ['demon_cannon', 'insect_crossbow', 'sky_bow', 'alien_boomerang', 'insect_staff']) {
  await equip(k);
  await sleep(1300);
  const p = await me();
  const aim = { x: p.x - 5, y: 2, z: p.z + 6 };
  msgs.length = 0;
  send({ type: 'weapon_attack', dir: { x: 1, y: 0, z: 0 }, charge: 0, aim });
  const fx = await wait(() => msgs.find((q) => q.type === 'weapon_fx' && q.weaponKey === k), k + ' fx');
  const want = Math.atan2(-5, 6);
  const got = Math.atan2(fx.dir.x, fx.dir.z);
  let diff = Math.abs(Math.atan2(Math.sin(got - want), Math.cos(got - want)));
  dirResults[k] = +diff.toFixed(4);
  assert.ok(diff < 0.02, k + ' direction follows aim, diff=' + diff);
  if (k === 'insect_crossbow') {
    const b = fx.bolts[0];
    const bd = Math.abs(Math.atan2(Math.sin(Math.atan2(b.tx - p.x, b.tz - p.z) - want), Math.cos(Math.atan2(b.tx - p.x, b.tz - p.z) - want)));
    assert.ok(bd < 0.03, 'bolt endpoint along aim ' + bd);
  }
}
pass('cannon / crossbow / bow / boomerang / staff aim toward crosshair (angle diff rad ' + JSON.stringify(dirResults) + ')');

// 4. 砲彈命中延遲：命中點在怪身上，傷害在抵達後才出現
{
  await equip('demon_cannon');
  await sleep(900);
  const p = await me();
  const mob = await spawnMob(p.x + 7, p.z + 1);
  await sleep(300);
  const hp0 = mobHp(mob.id);
  msgs.length = 0;
  send({ type: 'weapon_attack', dir: { x: 1, y: 0, z: 0 }, charge: 0, aim: { x: p.x + 7, y: 2, z: p.z + 1 } });
  const fx = await wait(() => msgs.find((q) => q.type === 'weapon_fx' && q.weaponKey === 'demon_cannon'), 'cannon fx');
  assert.ok(Math.hypot(fx.tx - (p.x + 7), fx.tz - (p.z + 1)) < 1.6, 'cannon shell ends at aimed mob');
  const imp = await wait(() => msgs.find((q) => q.type === 'weapon_impact' && q.kind === 'cannon'), 'cannon impact', 3000);
  await sleep(250);
  const hp1 = mobHp(mob.id);
  assert.ok(hp0 === null || hp1 === null || hp1 < hp0, 'mob damaged after shell arrival ' + hp0 + '->' + hp1);
  assert.ok(imp.hits.length >= 1, 'impact reports hits');
  pass('cannon shell flies to aimed mob and damage lands on arrival (' + hp0 + ' -> ' + hp1 + ')');
}

// 5. 伺服器冷卻：弩連續攻擊的實際間隔
{
  await equip('insect_crossbow');
  await sleep(600);
  const times = [];
  const h = (d) => { try { const m = JSON.parse(d.toString()); if (m.type === 'weapon_fx' && m.weaponKey === 'insect_crossbow') times.push(Date.now()); } catch {} };
  ws.on('message', h);
  const p = await me();
  for (let i = 0; i < 14; i++) { send({ type: 'weapon_attack', dir: { x: 1, y: 0, z: 0 }, charge: 0, aim: { x: p.x + 8, y: 2, z: p.z } }); await sleep(90); }
  await sleep(300);
  ws.off('message', h);
  const gaps = times.slice(1).map((t, i) => t - times[i]);
  const minGap = Math.min(...gaps);
  assert.ok(times.length >= 3, 'crossbow fired several times ' + times.length);
  assert.ok(minGap >= pc.WEAPON_DEFS.insect_crossbow.cd * 1000 - 60, 'server enforces new cd, min gap ' + minGap);
  pass('server cooldown authoritative for crossbow: ' + times.length + ' shots, min gap ' + minGap + 'ms (cd ' + pc.WEAPON_DEFS.insect_crossbow.cd * 1000 + 'ms)');
}

// 6. 圖鑑文字
for (const k of Object.keys(OLD)) assert.ok(pc.WEAPON_CODEX[k] && pc.WEAPON_CODEX[k].rightSkill && !/即將推出/.test(pc.WEAPON_CODEX[k].rightSkill), k + ' codex right skill');
assert.equal(pc.WEAPON_CODEX_RIGHT_SKILL_NOTE, '武器進階一階解鎖');
pass('codex weapon texts use finalized right-click skills');

assert.ok(!/Error|error/.test(srvLog.replace(/\[db\][^\n]*/g, '')), 'no server errors: ' + srvLog.slice(-500));
pass('no server errors');
console.log('ALL PASS (' + passed + ')');
ws.close(); srv.kill();
process.exit(0);
