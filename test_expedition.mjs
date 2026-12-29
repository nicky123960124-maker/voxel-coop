import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import {
  SEED_DEFS, SEED_IDS_STAGE, SEED_IDS_ENDLESS,
  effectiveDifficultyProfile, harvestDiamondsFor,
  validStageDifficulty, stageDropPreview, tileToWorld,
} from './shared/world.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let passed = 0;
function check(name, fn) { fn(); passed++; console.log('PASS - ' + name); }

// 1. Unit checks: difficulty validation, profile parity, drop scaling
check('validStageDifficulty validates stage & endless keys', () => {
  assert.equal(validStageDifficulty('lava_rift', 'hard'), 'hard');
  assert.equal(validStageDifficulty('lava_rift', 'hell'), 'hell');
  assert.equal(validStageDifficulty('lava_rift', 'invalid'), 'normal');
  assert.equal(validStageDifficulty('endless', 'beanstalk_abyss'), 'beanstalk_abyss');
  assert.equal(validStageDifficulty('endless', 'hell'), 'beanstalk');
});

check('difficulty profile & diamonds match original SEED_DEFS', () => {
  for (const id of SEED_IDS_STAGE) {
    const p = effectiveDifficultyProfile('lava_rift', id, 1);
    const sd = SEED_DEFS[id];
    assert.ok(p.hpMult >= sd.hpMult, id + ' hpMult');
    assert.equal(harvestDiamondsFor('lava_rift', id), Math.round(270 * sd.rewardMult));
  }
});

check('stageDropPreview scales monotonically from normal -> hard -> nightmare -> hell', () => {
  const n = stageDropPreview('lava_rift', 'normal', 1);
  const h = stageDropPreview('lava_rift', 'hard', 1);
  const nm = stageDropPreview('lava_rift', 'nightmare', 1);
  const hl = stageDropPreview('lava_rift', 'hell', 1);
  assert.equal(n.coreKey, 'demon_core');
  assert.ok(n.diamonds < h.diamonds && h.diamonds < nm.diamonds && nm.diamonds < hl.diamonds);
  assert.ok(n.cores < h.cores && h.cores < nm.cores && nm.cores < hl.cores);
  assert.ok(n.tree_dew < h.tree_dew && h.tree_dew < nm.tree_dew && nm.tree_dew < hl.tree_dew);
});

// 2. Integration tests against live server
const port = await new Promise((resolve) => {
  const s = net.createServer();
  s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); });
});
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'voxel-exp-'));
const srv = spawn(process.execPath, ['server.js'], {
  cwd: ROOT,
  env: {
    ...process.env, DATABASE_URL: '', PORT: String(port), ENABLE_DEBUG_COMMANDS: '1',
    VOXEL_DATA_FILE: path.join(tmp, 'players.json'),
    VOXEL_BACKUP_FILE: path.join(tmp, 'players.backup.json'),
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let srvErr = '';
srv.stderr.on('data', (d) => { srvErr += d.toString(); });
for (let i = 0; i < 40; i++) {
  try { const r = await fetch('http://127.0.0.1:' + port + '/api/health'); if (r.ok) break; } catch {}
  await sleep(150);
}

// Check static serving of difficulty badges & map thumbnails (0 404s)
for (const u of [
  '/ui/difficulty/normal_48.png', '/ui/difficulty/hard_48.png',
  '/ui/difficulty/nightmare_48.png', '/ui/difficulty/hell_48.png',
  '/ui/maps/lava_rift.webp', '/ui/maps/spore_jungle.webp',
  '/ui/maps/dragon_altar.webp', '/ui/maps/gravity_crystal.webp',
  '/ui/maps/cloud_islands.webp', '/ui/maps/endless.webp',
]) {
  const r = await fetch('http://127.0.0.1:' + port + u);
  assert.equal(r.status, 200, 'static 200 for ' + u);
}
passed++; console.log('PASS - static routes serve difficulty badges & map thumbnails (200)');

const mapStyles = await (await fetch('http://127.0.0.1:' + port + '/ui-pixel.css')).text();
check('archipelago selection serves right-side drawer, difficulty, drops and launch styles', () => {
  assert.match(mapStyles, /#missionDetailPanel\.archipelago-drawer\.px-panel\s*\{[^}]*position:\s*absolute;[^}]*right:\s*4px;/);
  assert.match(mapStyles, /#missionBoardWrap\.drawer-open \.archipelagoIslands,\s*#missionBoardWrap\.drawer-open \.archipelagoRoutes\s*\{[^}]*right:/);
  assert.match(mapStyles, /#missionDetailPanel \.archDrawerScroll\s*\{[^}]*overflow-y:\s*auto;/);
  for (const selector of ['.expDiffRow', '.expDiffBtn', '.archShot', '.archDrops', '#expLaunchBtn', '#harvestModal']) {
    assert.ok(mapStyles.includes(selector), 'missing expedition style: ' + selector);
  }
  assert.match(mapStyles, /\.lobbyPane\[data-pane="stages"\], \.lobbyPane\[data-pane="stages"\] \* \{ font-family: 'Noto Sans TC'/);
});

class Client {
  constructor(name) { this.name = name; this.msgs = []; this.id = null; this.roomCode = null; }
  async connect() {
    this.ws = new WebSocket('ws://127.0.0.1:' + port);
    await new Promise((res, rej) => { this.ws.once('open', res); this.ws.once('error', rej); });
    this.ws.on('message', (d) => {
      const m = JSON.parse(d.toString());
      if (m.type === 'joined' || m.type === 'welcome') { if (m.id) this.id = m.id; }
      if (m.type === 'room_joined' && m.room) this.roomCode = m.room.code;
      if (m.type === 'room_info' && m.room) this.roomCode = m.room.code;
      this.msgs.push(m);
    });
    this.send({ type: 'join', name: this.name, guest: true });
    await this.waitFor((m) => m.type === 'room_info' || m.type === 'room_joined', 4000);
  }
  send(o) { this.ws.send(JSON.stringify(o)); }
  clear() { this.msgs.length = 0; }
  async waitFor(pred, timeout = 9000) {
    const end = Date.now() + timeout;
    while (Date.now() < end) {
      const idx = this.msgs.findIndex(pred);
      if (idx >= 0) return this.msgs[idx];
      await sleep(40);
    }
    throw new Error(this.name + ' waitFor timeout; got: ' + this.msgs.map((m) => m.type).slice(-12).join(','));
  }
  close() { try { this.ws.close(); } catch {} }
}

const A = new Client('HostA');
const B = new Client('GuestB');
await A.connect();
await B.connect();

// Join B into A's room
B.clear();
B.send({ type: 'join_room', code: A.roomCode });
await B.waitFor((m) => m.type === 'room_joined' && m.room && m.room.code === A.roomCode, 4000);
passed++; console.log('PASS - multiplayer room joined');

// Non-host B cannot select_stage_preview or select_stage
B.clear();
B.send({ type: 'select_stage_preview', stage: 'dragon_altar', difficulty: 'hell' });
const rejPreview = await B.waitFor((m) => m.type === 'stage_rejected', 3000);
assert.ok(rejPreview.reason.includes('房主'));

B.clear();
B.send({ type: 'select_stage', stage: 'dragon_altar', difficulty: 'hell' });
const rejLaunch = await B.waitFor((m) => m.type === 'stage_rejected', 3000);
assert.ok(rejLaunch.reason.includes('房主'));
passed++; console.log('PASS - non-host rejected from select_stage_preview & select_stage');

// Host A selects preview -> B receives live sync
A.clear(); B.clear();
A.send({ type: 'select_stage_preview', stage: 'lava_rift', difficulty: 'nightmare' });
const syncPrev = await B.waitFor((m) => m.type === 'stage_preview_selected', 3000);
assert.equal(syncPrev.stageId, 'lava_rift');
assert.equal(syncPrev.difficulty, 'nightmare');
passed++; console.log('PASS - host stage_preview_selected syncs to non-host');

// Host A launches with difficulty=nightmare -> both get 5s launch_countdown and enter combat together
A.clear(); B.clear();
A.send({ type: 'select_stage', stage: 'lava_rift', difficulty: 'nightmare' });
const lcA = await A.waitFor((m) => m.type === 'launch_countdown', 3000);
const lcB = await B.waitFor((m) => m.type === 'launch_countdown', 3000);
assert.equal(lcA.launchStage, 'lava_rift');
assert.equal(lcA.launchDifficulty, 'nightmare');
assert.equal(lcB.launchDifficulty, 'nightmare');
assert.equal(lcA.launchLeft, 5);

// Non-host cannot cancel launch
B.clear();
B.send({ type: 'cancel_launch' });
await B.waitFor((m) => m.type === 'stage_rejected', 3000);
passed++; console.log('PASS - both get 5s launch_countdown with difficulty & non-host cannot cancel');

// Wait for combat to start together
const stA = await A.waitFor((m) => m.type === 'stage_started', 7500);
const stB = await B.waitFor((m) => m.type === 'stage_started', 7500);
assert.equal(stA.stage, 'lava_rift');
assert.equal(stA.crop.seedId, 'nightmare');
assert.equal(stB.crop.seedId, 'nightmare');
passed++; console.log('PASS - combat starts directly with chosen difficulty (no seed planting)');

// Seed planting is disabled & crop_interact does not open seed_menu
A.clear();
A.send({ type: 'plant_seed', seed: 'hell' });
const seedRej = await A.waitFor((m) => m.type === 'seed_rejected', 3000);
assert.ok(seedRej.reason.includes('選地圖'));
A.send({ type: 'crop_interact' });
await sleep(250);
assert.equal(A.msgs.some((m) => m.type === 'seed_menu'), false, 'no seed_menu in combat');
passed++; console.log('PASS - plant_seed rejected and crop_interact never sends seed_menu');

// Merchant E interaction works cleanly in combat
A.clear();
A.send({ type: 'debug_merchant', action: 'near' });
await sleep(150);
A.send({ type: 'merchant_open' });
const mShop = await A.waitFor((m) => m.type === 'merchant_shop', 3000);
assert.equal(mShop.items.length, 3);
A.send({ type: 'merchant_close' });
passed++; console.log('PASS - merchant interaction works cleanly without seed conflict');

// Auto-start wave 1 happens without planting any seed (wait for challenge_started)
const chA = await A.waitFor((m) => m.type === 'challenge_started', 5000);
assert.equal(chA.crystalState, 'active');
passed++; console.log('PASS - wave 1 auto-starts after 3s without seed planting');

// Build a tower so players have contribution, then trigger debug_victory -> verify nightmare rewards!
for (const [gx, gz] of [[2,2],[-2,2],[2,-2],[-2,-2],[1,2],[-1,-2]]) {
  const w = tileToWorld(gx, gz);
  A.send({ type: 'place_tower', towerType: 'mg', x: w.x, z: w.z });
  B.send({ type: 'place_tower', towerType: 'mg', x: w.x, z: w.z });
}
await sleep(250);
A.clear(); B.clear();
A.send({ type: 'debug_victory' });
const harvA = await A.waitFor((m) => m.type === 'harvest_result', 4000);
const harvB = await B.waitFor((m) => m.type === 'harvest_result', 4000);
assert.equal(harvA.diamonds, harvestDiamondsFor('lava_rift', 'nightmare'));
assert.ok((harvA.coreDrops.demon_core || 0) >= stageDropPreview('lava_rift', 'nightmare', 1).cores);
assert.ok((harvA.matDrops.tree_dew || 0) >= stageDropPreview('lava_rift', 'nightmare', 1).tree_dew);
assert.equal(harvB.diamonds, harvestDiamondsFor('lava_rift', 'nightmare'));
passed++; console.log('PASS - victory rewards match nightmare difficulty & stageDropPreview');

// Non-host B cannot trigger open_next_map
B.clear();
B.send({ type: 'open_next_map' });
const rejNext = await B.waitFor((m) => m.type === 'stage_rejected', 3000);
assert.ok(rejNext.reason.includes('房主'));
passed++; console.log('PASS - non-host rejected from open_next_map');

// Non-host B presses leave_to_hub -> moves to own solo hub room without affecting host A!
const origRoomCode = A.roomCode;
A.clear(); B.clear();
B.send({ type: 'leave_to_hub' });
const leftB = await B.waitFor((m) => m.type === 'room_joined' && m.room && m.room.code !== origRoomCode, 4000);
assert.notEqual(leftB.room.code, origRoomCode);
await sleep(300);
assert.equal(A.msgs.some((m) => m.type === 'hub_returned'), false, 'host A must stay in settlement unaffected');
passed++; console.log('PASS - non-host leave_to_hub exits cleanly without affecting host');

// Host A clicks open_next_map -> receives hub_returned + open_map_select with lastPlayedStage='lava_rift'
A.clear();
A.send({ type: 'open_next_map' });
const oms = await A.waitFor((m) => m.type === 'open_map_select', 4000);
assert.equal(oms.lastPlayedStage, 'lava_rift');
passed++; console.log('PASS - host open_next_map returns to hub & broadcasts open_map_select with lastPlayedStage');

// Host A can immediately launch next map (spore_jungle, hell)
A.clear();
A.send({ type: 'select_stage', stage: 'spore_jungle', difficulty: 'hell' });
const lc2 = await A.waitFor((m) => m.type === 'launch_countdown', 3000);
assert.equal(lc2.launchStage, 'spore_jungle');
assert.equal(lc2.launchDifficulty, 'hell');
const st2 = await A.waitFor((m) => m.type === 'stage_started', 7500);
assert.equal(st2.stage, 'spore_jungle');
assert.equal(st2.stageDifficulty, 'hell');
assert.equal(st2.crop.seedId, 'hell');
// Verify actual runtime mob HP scales with hell difficulty (5.5x normal).
// Use the same non-elite monster in both runs so random wave spawns cannot skew the comparison.
await A.waitFor((m) => m.type === 'challenge_started', 5000);
async function spawnedTestHp() {
  A.send({ type: 'debug_spawn_mob', kind: 'golden_slime', wave: 1, x: 0, z: 0, still: true });
  const res = await A.waitFor((m) => m.type === 'debug_spawned', 3000);
  assert.ok(res.mob, 'debug monster spawned');
  assert.equal(res.mob.kind, 'golden_slime');
  return res.mob.maxHp;
}
A.clear();
const hellHp = await spawnedTestHp();
A.send({ type: 'return_hub' });
await A.waitFor((m) => m.type === 'hub_returned', 3000);
A.clear();
A.send({ type: 'select_stage', stage: 'spore_jungle', difficulty: 'normal' });
await A.waitFor((m) => m.type === 'stage_started', 7500);
await A.waitFor((m) => m.type === 'challenge_started', 5000);
A.clear();
const normHp = await spawnedTestHp();
assert.ok(hellHp > 0 && normHp > 0 && hellHp / normHp >= 4.0, 'hell mob HP (' + hellHp + ') must scale strongly vs normal (' + normHp + ')');
passed++; console.log('PASS - runtime mob HP scales with chosen difficulty (hell=' + hellHp + ' vs normal=' + normHp + ')');

A.close(); B.close(); srv.kill();
fs.rmSync(tmp, { recursive: true, force: true });
assert.equal(srvErr.trim(), '', 'no server stderr: ' + srvErr);
console.log('ALL EXPEDITION TESTS PASS (' + passed + ')');
