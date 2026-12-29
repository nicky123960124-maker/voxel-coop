
// 20261229k 怪物卡路修正測試：路障石頭 + 防禦塔不能把怪物路線完全封死；若路線仍被封死，怪物要能穿過繼續前進；被擊退後會繼續走。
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
let passed = 0;
const check = (name, cond, extra = '') => { assert.ok(cond, name + ' ' + extra); passed++; console.log('PASS - ' + name); };
const port = await new Promise((resolve) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); }); });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'voxel-pathblock-'));
const srv = spawn(process.execPath, ['server.js'], { cwd: ROOT, env: { ...process.env, DATABASE_URL: '', PORT: String(port), ENABLE_DEBUG_COMMANDS: '1',
  VOXEL_DATA_FILE: path.join(tmp, 'players.json'), VOXEL_BACKUP_FILE: path.join(tmp, 'players.backup.json'), VOXEL_MARKET_FILE: path.join(tmp, 'market.json'),
  VOXEL_AUDIT_LOG: path.join(tmp, 'audit.log'), LEADERBOARD_FILE: path.join(tmp, 'leaderboard.json') }, stdio: ['ignore', 'pipe', 'pipe'] });
let log = ''; srv.stdout.on('data', (d) => log += d); srv.stderr.on('data', (d) => log += d);

for (let i = 0; i < 80; i++) { try { if ((await fetch('http://127.0.0.1:' + port + '/')).ok) break; } catch {} await sleep(100); }
const ws = new WebSocket('ws://127.0.0.1:' + port);
await new Promise((r) => ws.once('open', r));
let last = null, map = null; const notes = []; let stones = [];
ws.on('message', (d) => { const m = JSON.parse(d.toString()); if (m.type === 'state') last = m; if (m.type === 'debug_map') map = m; if (m.type !== 'state') notes.push(m); if (Array.isArray(m.mazeStones)) stones = m.mazeStones; });
const send = (o) => ws.send(JSON.stringify(o));
const getMap = async () => { map = null; send({ type: 'debug_map' }); for (let i = 0; i < 60 && !map; i++) await sleep(50); return map; };
const rejects = (type) => notes.filter((m) => m.type === type).map((m) => m.reason);

async function mobTravel(ms = 4000) {
  const start = new Map();
  for (const m of last.mobs || []) start.set(m.id, { x: m.x, z: m.z });
  await sleep(ms);
  let best = 0;
  for (const m of last.mobs || []) { const s = start.get(m.id); if (s) best = Math.max(best, Math.hypot(m.x - s.x, m.z - s.z)); }
  return best;
}

try {
  for (let i = 0; i < 80; i++) { try { if ((await fetch('http://127.0.0.1:' + port + '/')).ok) break; } catch {} await sleep(100); }
  send({ type: 'join', name: 'PathBlock' }); await sleep(800);
  send({ type: 'select_stage', stage: 'plains' }); await sleep(4500);
  send({ type: 'debug_skip_launch' }); await sleep(600);
  send({ type: 'debug_coins', action: 'teleport', x: 0, z: 1 }); await sleep(200);
  send({ type: 'plant_seed', seed: 'normal' }); await sleep(4500);
  send({ type: 'start_challenge', difficulty: 'normal' }); await sleep(1200);
  send({ type: 'debug_gold', amount: 999999 });
  send({ type: 'debug_set_floor_quota', amount: 80 });
  await getMap();
  check('normal run started', last.crystalState === 'active' && !!map.path);

  // 正常前進
  send({ type: 'noop' }); await sleep(300);
  console.log('mobs', (last.mobs||[]).length, JSON.stringify((last.mobs||[]).slice(0,3)), last.phase, last.wave); const moved0 = await mobTravel(3500); console.log('after', (last.mobs||[]).length, JSON.stringify((last.mobs||[]).slice(0,3)));
  check('monsters advance along path in a normal run', moved0 > 2, 'moved=' + moved0.toFixed(2));

  const pathTiles = map.path.map((p) => [Math.round(p.x / 2), Math.round(p.z / 2)]);
  const corridor = pathTiles.filter(([gx, gz]) => !(Math.abs(gx) <= 3 && Math.abs(gz) <= 3));
  const idx = Math.min(4, corridor.length - 2);
  const [cx, cz] = corridor[idx];
  const prev = pathTiles[pathTiles.findIndex(([a, b]) => a === cx && b === cz) - 1];
  const next = pathTiles[pathTiles.findIndex(([a, b]) => a === cx && b === cz) + 1];
  const horiz = prev[1] === cz && next[1] === cz;
  const side = horiz ? [[0, 1], [0, 2]] : [[1, 0], [2, 0]];
  const detour = [
    [prev[0] + side[0][0], prev[1] + side[0][1]], [prev[0] + side[1][0], prev[1] + side[1][1]],
    [cx + side[1][0], cz + side[1][1]],
    [next[0] + side[1][0], next[1] + side[1][1]], [next[0] + side[0][0], next[1] + side[0][1]],
  ];
  for (const [gx, gz] of detour) { send({ type: 'place_tile', gx, gz }); await sleep(200); }
  await getMap();
  send({ type: 'noop' }); await sleep(300);
  for (let k = 0; k < 20 && !stones.includes(cx + ',' + cz); k++) { send({ type: 'place_tile', gx: cx, gz: cz }); await sleep(250); }
  await getMap();
  check('maze stone on choke reroutes via detour', stones.includes(cx + ',' + cz) && !!map.path, JSON.stringify(stones));

  const tx = cx + side[1][0], tz = cz + side[1][1];
  notes.length = 0;
  send({ type: 'place_tower', towerType: 'mg', x: tx * 2, z: tz * 2 }); await sleep(400);
  await getMap();
  check('tower on the only remaining detour is rejected', rejects('tower_rejected').some((r) => /封死/.test(r || '')), JSON.stringify(rejects('tower_rejected')));
  check('path still exists after rejected tower', !!map.path && map.towers.length === 0);

  // 保險：用除錯指令強制把繞路也堵上（模擬舊狀態），路線被封死
  send({ type: 'debug_coins', action: 'terrain', kind: 'stone', gx: tx, gz: tz }); await sleep(200);
  // 觸發重新計算路線：拆掉再放回一塊無關地板不合適，改放一塊新地板
  const extra = [next[0] + side[1][0] + (horiz ? 0 : 1), next[1] + side[1][1] + (horiz ? 1 : 0)];
  send({ type: 'place_tile', gx: extra[0], gz: extra[1] }); await sleep(400);
  await getMap();
  check('forced double block removes path', !map.path, JSON.stringify(map.path));
  send({ type: 'noop' }); await sleep(200);
  const movedBlocked = await mobTravel(5000);
  check('when path is fully blocked, monsters still move (pass through blockers)', movedBlocked > 2, 'moved=' + movedBlocked.toFixed(2));

  // 解除封死，測擊退後繼續走
  send({ type: 'debug_coins', action: 'terrain', kind: 'stone', gx: tx, gz: tz, remove: true }); await sleep(100);
  send({ type: 'remove_tile', gx: cx, gz: cz }); await sleep(500);
  await getMap();
  check('path restored after removing stones', !!map.path);
  send({ type: 'noop' }); await sleep(200);
  await sleep(2500);
  const before = (last.mobs || []).map((m) => ({ id: m.id, d: Math.hypot(m.x, m.z) }));
  send({ type: 'debug_grant_weapons', rarity: 'rare', equipKey: 'demon_cannon' }); await sleep(200);
  for (let k = 0; k < 3; k++) { send({ type: 'weapon_attack', dir: { x: 1, y: 0, z: 0 }, charge: 0 }); await sleep(200); }
  await sleep(300);
  const mid = new Map((last.mobs || []).map((m) => [m.id, Math.hypot(m.x, m.z)]));
  await sleep(3000);
  let progressed = 0, tracked = 0;
  for (const m of last.mobs || []) if (mid.has(m.id)) { tracked++; if (Math.hypot(m.x, m.z) < mid.get(m.id) - 0.8) progressed++; }
  check('monsters keep walking after being hit / knocked back', tracked > 0 && progressed > 0, 'tracked=' + tracked + ' progressed=' + progressed + ' before=' + before.length);
  check('no server exception', !/Error|Exception/.test(log), log.slice(-300));
  console.log('ALL PASS', passed);
} catch (e) {
  console.error('FAIL', e && e.message, log.slice(-500));
  process.exitCode = 1;
} finally { srv.kill(); process.exit(process.exitCode || 0); }
