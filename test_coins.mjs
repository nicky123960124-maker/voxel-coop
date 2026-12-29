// 地上金幣整合測試：自動啟動隔離伺服器，不使用正式存檔
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { rollCoinDrop, coinDifficultyMult, COIN_RULES } from './coin-drops.js';
import { FLOOR_Y, RACIAL_MOBS, worldToTile } from './shared/world.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let passed = 0;
function check(name, fn) { fn(); passed++; console.log('PASS - ' + name); }
const sum = (coins) => coins.reduce((s, c) => s + c[4], 0);

// 單元：各種掉落與倍率
check('normal/elite/boss/golden/minion values', () => {
  const vals = new Set();
  for (let i = 0; i < 100; i++) vals.add(rollCoinDrop({ kind: 'slime' }, {}, 1, 1, () => i / 100).value);
  assert.deepEqual([...vals].sort(), [2, 3, 4]);
  assert.equal(rollCoinDrop({ kind: 'slime', elite: true }).value, 15);
  assert.equal(rollCoinDrop({ kind: 'demon_bomber' }, RACIAL_MOBS.demon_bomber).value, 15);
  assert.equal(rollCoinDrop({ kind: 'boss', boss: true, elite: true }).value, 120);
  assert.equal(rollCoinDrop({ kind: 'golden_slime', isGoldenRunner: true }).value, 60);
  assert.equal(rollCoinDrop({ kind: 'insect_larva', fromSplit: true }).value, 1);
  assert.equal(rollCoinDrop({ kind: 'boss', boss: true }, {}, 11).value, 156);
  assert.equal(rollCoinDrop({ kind: 'boss', boss: true }, {}, 100).value, 240);
  assert.equal(coinDifficultyMult(1), 1);
  assert.equal(coinDifficultyMult(1.6), 1.3);
  assert.equal(coinDifficultyMult(3.6), 2);
});

const port = await new Promise((resolve) => {
  const s = net.createServer();
  s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); });
});
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'voxel-coins-'));
const srv = spawn(process.execPath, ['server.js'], {
  cwd: ROOT,
  env: { ...process.env, DATABASE_URL: '', PORT: String(port), ENABLE_DEBUG_COMMANDS: '1',
    VOXEL_DATA_FILE: path.join(tmp, 'players.json'), VOXEL_BACKUP_FILE: path.join(tmp, 'players.backup.json'),
    VOXEL_MARKET_FILE: path.join(tmp, 'market.json'), VOXEL_AUDIT_LOG: path.join(tmp, 'audit.log'),
    LEADERBOARD_FILE: path.join(tmp, 'leaderboard.json') },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let log = '';
srv.stdout.on('data', (d) => log += d);
srv.stderr.on('data', (d) => log += d);
const clients = [];
let req = 0;

class Client {
  async connect(name) {
    this.msgs = []; this.events = []; this.coins = [];
    this.ws = new WebSocket('ws://127.0.0.1:' + port);
    await new Promise((res, rej) => { this.ws.once('open', res); this.ws.once('error', rej); });
    this.ws.on('message', (d) => {
      const m = JSON.parse(d.toString());
      if (m.type === 'welcome') { this.id = m.id; this.welcome = m; this.ready = true; }
      if (Array.isArray(m.coins)) this.coins = m.coins;
      if (m.type === 'coins_picked') this.events.push(...m.picks);
      if (m.type === 'debug_coins' || m.type === 'welcome' || m.type === 'stage_rejected' || m.type === 'wave_cleared') this.msgs.push(m);
      if (m.type === 'state') this.phase = m.phase;
    });
    clients.push(this);
    this.send({ type: 'join', name });
    await this.wait(() => this.ready, 'welcome');
    return this;
  }
  send(o) { this.ws.send(JSON.stringify(o)); }
  async wait(fn, label, ms = 6000) {
    const end = Date.now() + ms;
    while (Date.now() < end) { const v = fn(); if (v) return v; await sleep(25); }
    throw new Error('timeout: ' + label);
  }
  async cmd(action = 'get', o = {}) {
    const id = ++req;
    this.send({ type: 'debug_coins', action, req: id, terrainCheck: true, ...o });
    const m = await this.wait(() => this.msgs.find((q) => q.type === 'debug_coins' && q.req === id), action);
    this.msgs.splice(this.msgs.indexOf(m), 1);
    return m;
  }
  async launch() {
    this.send({ type: 'select_stage', stage: 'plains' });
    await sleep(150);
    this.send({ type: 'debug_skip_launch' });
    await this.wait(() => this.phase === 'combat', 'combat');
  }
}
const gold = (s, id) => s.players.find((p) => p.id === id).gold;

let failed = false;
try {
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch('http://127.0.0.1:' + port + '/')).ok) break; } catch {}
    await sleep(100);
  }
  const A = await new Client().connect('CoinA');
  await A.cmd('kill', { kind: 'slime', x: 4, z: 4 });
  let s = await A.cmd();
  check('hub kills do not create coins', () => assert.equal(s.coins.length, 0));
  await A.launch();
  await A.cmd('teleport', { x: -6, z: 0 });
  await A.cmd('clear');

  // 找出主島上可用的位置
  const tiles = [];
  for (const [gx, gz] of [[2,2],[-2,2],[2,-2],[-2,-2],[3,0],[0,3],[0,-3],[1,3],[-3,3],[3,-3],[-3,-3]]) {
    await A.cmd('clear');
    const r = await A.cmd('kill', { kind: 'slime', x: gx * 2, z: gz * 2 });
    if (r.coins.length === 1 && r.coins[0][1] === gx * 2 && r.coins[0][3] === gz * 2 && Math.hypot(gx * 2 + 6, gz * 2) > 3.5) tiles.push([gx * 2, gz * 2]);
  }
  assert(tiles.length >= 4, 'enough main island positions: ' + JSON.stringify(tiles));
  const [P1, P2] = [tiles.find((p) => p[0] === 4 && p[1] === 4) || tiles[0], tiles.find((p) => p[0] === 4 && p[1] === -4) || tiles[2]];
  console.log('test positions', JSON.stringify({ P1, P2, tiles }));

  await A.cmd('clear');
  s = await A.cmd('kill', { kind: 'slime', x: P1[0], z: P1[1], repeat: true });
  const firstValue = s.coins[0]?.[4];
  check('player kill drops one coin at death position', () => {
    assert.equal(s.coins.length, 1);
    assert(firstValue >= 2 && firstValue <= 4);
    assert.deepEqual(s.coins[0].slice(1, 4), [P1[0], FLOOR_Y, P1[1]]);
  });
  s = await A.cmd('kill', { kind: 'slime', x: P1[0] + .4, z: P1[1], killer: 'tower' });
  check('tower kill drops and nearby coins merge', () => {
    assert.equal(s.coins.length, 1);
    assert(sum(s.coins) - firstValue >= 2 && sum(s.coins) - firstValue <= 4);
  });

  const merged = sum(s.coins);
  const before = gold(s, A.id);
  // 距離 4 以上不會吸附
  await A.cmd('teleport', { x: P1[0] + 0, z: P1[1] > 0 ? -2 : 2 });
  await sleep(450);
  s = await A.cmd();
  check('distant coins remain on ground', () => { assert.equal(s.coins.length, 1); assert.equal(gold(s, A.id), before); });

  await A.cmd('teleport', { x: P1[0], z: P1[1] - Math.sign(P1[1] || 1) * 2.6 });
  await sleep(100);
  s = await A.cmd();
  const magnet = s.coins[0];
  await sleep(400);
  let s2 = await A.cmd();
  check('magnet attracts and collects within 3 units', () => {
    assert(magnet ? magnet[7] === A.id : gold(s, A.id) === before + merged);
    assert.equal(s2.coins.length, 0);
    assert.equal(gold(s2, A.id), before + merged);
  });

  await A.cmd('teleport', { x: -6, z: 0 });
  await A.cmd('clear');
  for (const o of [
    { kind: 'slime', elite: true }, { kind: 'boss', wave: 1 }, { kind: 'golden_slime' },
    { kind: "slime", summoned: true }, { kind: "slime", elite: true, wave: 11 },
  ]) {
    await A.cmd('clear');
    s = await A.cmd('kill', { ...o, x: P1[0], z: P1[1] });
    const expected = o.wave === 11 ? 20 : o.kind === 'boss' ? (o.wave === 11 ? 156 : 120) : o.kind === 'golden_slime' ? 60 : o.summoned ? 1 : 15;
    check('drop value ' + JSON.stringify(o) + ' = ' + expected, () => assert.equal(sum(s.coins), expected));
  }
  await A.cmd('clear');
  s = await A.cmd('kill', { kind: 'sky_swift', x: P1[0], z: P1[1], flying: true });
  const fly = s;
  await A.cmd('clear');
  const flySea = await A.cmd('kill', { kind: 'sky_swift', x: 60, z: 60, flying: true });
  check('flying monster coins land on reachable ground', () => {
    assert.equal(fly.result.flying, true);
    assert.equal(fly.coins[0][2], FLOOR_Y);
    assert(fly.coins[0][8] > FLOOR_Y);
    assert.equal(flySea.coins.length, 1);
    assert.equal(flySea.valid[0], true);
    assert.equal(flySea.coins[0][2], FLOOR_Y);
    assert(Math.hypot(flySea.coins[0][1] - 60, flySea.coins[0][3] - 60) > 50);
  });

  for (const kind of ['wall', 'stone', 'pillar']) {
    const [gx, gz] = [P2[0] / 2, P2[1] / 2];
    await A.cmd('clear');
    await A.cmd('terrain', { kind, gx, gz });
    s = await A.cmd('kill', { kind: 'slime', x: P2[0], z: P2[1] });
    check('coin inside ' + kind + ' moves to nearest walkable point', () => {
      assert.equal(s.coins.length, 1);
      assert.equal(s.valid[0], true);
      const q = worldToTile(s.coins[0][1], s.coins[0][3]);
      assert(!(q.gx === gx && q.gz === gz));
      assert(Math.hypot(s.coins[0][1] - P2[0], s.coins[0][3] - P2[1]) <= 2.6);
    });
    await A.cmd('clear');
    await A.cmd('terrain', { kind, gx, gz, remove: true });
    await A.cmd('kill', { kind: 'slime', x: P2[0], z: P2[1] });
    await A.cmd('terrain', { kind, gx, gz });
    await sleep(700);
    s = await A.cmd();
    check('existing coin relocates when new ' + kind + ' appears', () => {
      assert.equal(s.coins.length, 1); assert.equal(s.valid[0], true);
    });
    await A.cmd('terrain', { kind, gx, gz, remove: true });
  }
  await A.cmd('clear');
  s = await A.cmd('kill', { kind: 'slime', x: 0, z: 0 });
  check('coin on core moves away from core', () => { assert.equal(s.valid[0], true); assert.notDeepEqual([s.coins[0][1], s.coins[0][3]], [0, 0]); });

  // 科技加成
  await A.cmd('clear');
  await A.cmd('tech', { level: 5 });
  s = await A.cmd('kill', { kind: 'slime', elite: true, x: P1[0], z: P1[1] });
  const gTech = gold(s, A.id);
  await A.cmd('teleport', { x: P1[0], z: P1[1] });
  await sleep(550);
  s = await A.cmd();
  check('direct pickup applies collector bounty tech (+40%)', () => assert.equal(gold(s, A.id), gTech + Math.round(15 * 1.4)));
  await A.cmd('tech', { level: 0 });

  // 多人競爭
  await A.cmd('teleport', { x: -6, z: 0 });
  const B = await new Client().connect('CoinB');
  B.send({ type: 'join_room', code: A.welcome.room.code }); await sleep(250);
  await B.cmd('teleport', { x: -6, z: 2 });
  await A.cmd('clear');
  s = await A.cmd('kill', { kind: 'slime', elite: true, x: P1[0], z: P1[1] });
  const contested = s.coins[0][0];
  await sleep(100);
  check('other clients receive coin snapshot', () => assert(B.coins.some((c) => c[0] === contested)));
  const ga = gold(s, A.id), gb = gold(s, B.id);
  A.send({ type: 'coin_pickup', id: contested });
  A.send({ type: 'debug_coins', action: 'teleport', x: P1[0], z: P1[1], req: -1 });
  B.send({ type: 'debug_coins', action: 'teleport', x: P1[0], z: P1[1], req: -2 });
  await sleep(650);
  s = await A.cmd();
  const race = s;
  const dup = await A.cmd('collect', { id: contested });
  const dupB = await B.cmd('collect', { id: contested });
  await sleep(100);
  s = await A.cmd();
  check('two players competing: exactly one receives coin', () => {
    const da = gold(race, A.id) - ga, db = gold(race, B.id) - gb;
    assert.equal(da + db, 15);
    assert(da === 0 || db === 0);
    assert.equal(A.events.filter((e) => e.id === contested).length, 1);
    assert.equal(dup.result.amount, 0); assert.equal(dupB.result.amount, 0);
    assert.equal(gold(s, A.id) + gold(s, B.id), gold(race, A.id) + gold(race, B.id));
  });

  // 另一房間隔離
  const C = await new Client().connect('CoinC');
  C.send({ type: 'create_room', name: 'coin-room-2' });
  await sleep(300);
  await C.cmd('teleport', { x: -6, z: 0 });
  await A.cmd('teleport', { x: -6, z: 0 });
  await B.cmd('teleport', { x: -6, z: 2 });
  await A.cmd('clear');
  await A.cmd('kill', { kind: 'slime', x: P1[0], z: P1[1] });
  const other = await C.cmd();
  check('coins are isolated between rooms', () => assert.equal(other.coins.length, 0));

  // 上限
  await A.cmd('clear');
  await A.cmd('fill');
  s = await A.cmd('kill', { kind: 'slime', x: P1[0], z: P1[1] });
  check('120 pile limit preserves value by merging', () => {
    assert.equal(s.coins.length, COIN_RULES.maxPiles);
    assert(sum(s.coins) >= 122 && sum(s.coins) <= 124);
  });

  // 過期
  await A.cmd('clear');
  await A.cmd('kill', { kind: 'slime', x: P1[0], z: P1[1] });
  s = await A.cmd('age', { left: 0.25 });
  const gExp = gold(s, A.id) + gold(s, B.id);
  await sleep(500);
  s = await A.cmd();
  check('expired coins disappear without awarding gold', () => {
    assert.equal(s.coins.length, 0);
    assert.equal(gold(s, A.id) + gold(s, B.id), gExp);
  });

  // 波次結束回收
  await A.cmd('clear');
  await A.cmd('teleport', { x: -6, z: 0 });
  await B.cmd('teleport', { x: 0, z: -6 });
  await A.cmd('kill', { kind: 'boss', wave: 1, x: 6, z: 6 });
  await A.cmd('kill', { kind: 'boss', wave: 2, x: -6, z: 6 });
  s = await A.cmd();
  const remain = s.coins.map((c) => ({ x: c[1], z: c[3], v: c[4] }));
  const groups = new Map();
  for (const c of remain) {
    const ps = s.players.filter((p) => p.id === A.id || p.id === B.id);
    ps.sort((p, q) => Math.hypot(p.x - c.x, p.z - c.z) - Math.hypot(q.x - c.x, q.z - c.z));
    groups.set(ps[0].id, (groups.get(ps[0].id) || 0) + c.v);
  }
  const beforeWave = s;
  A.msgs = A.msgs.filter((m) => m.type !== 'wave_cleared');
  s = await A.cmd('wave', { wave: 1 });
  const afterWave = s;
  await A.wait(() => A.msgs.find((m) => m.type === 'wave_cleared'), 'wave cleared');
  const wc = A.msgs.find((m) => m.type === 'wave_cleared');
  check('wave end gives 50% to nearest player, plus 20261229m fixed wave-end gold (boss wave 132G each)', () => {
    assert.equal(afterWave.coins.length, 0);
    for (const id of [A.id, B.id]) {
      assert.equal(gold(afterWave, id) - gold(beforeWave, id), Math.round((groups.get(id) || 0) * .5) + 132);
    }
    assert.equal(wc.reward, 0);
  });
  const again = await A.cmd('settle');
  check('repeated wave settlement does not duplicate gold', () => {
    for (const id of [A.id, B.id]) assert.equal(gold(again, id), gold(afterWave, id));
  });

  // 單人最終勝利回收
  B.ws.close(); C.ws.close();
  await sleep(250);
  await A.cmd('clear');
  s = await A.cmd('kill', { kind: 'boss', wave: 1, x: 6, z: 6 });
  const gWin = gold(s, A.id);
  const winValue = sum(s.coins);
  A.send({ type: 'debug_victory' });
  await sleep(250);
  s = await A.cmd();
  check('final victory recovers remaining coins once', () => {
    assert.equal(s.coins.length, 0);
    assert.equal(gold(s, A.id), gWin + Math.round(winValue * .5));
  });

  A.send({ type: 'debug_hub' });
  await sleep(250);
  s = await A.cmd();
  check('returning to hub clears coins', () => { assert.equal(s.phase, 'hub'); assert.equal(s.coins.length, 0); });

  // 估算前幾波收入
  await A.launch();
  const queue = (await A.cmd('queue', { waves: 10 })).result;
  const estimate = queue.map(({ wave, queue: q }) => {
    let avg = 0;
    for (const kind of q) {
      const k = typeof kind === 'string' ? kind : (kind.kind || kind.type);
      const def = RACIAL_MOBS[k] || {};
      let unit = 0;
      for (let i = 0; i < 3; i++) {
        // 以未取整平均值估算
        const d = rollCoinDrop({ kind: k }, def, 1, 1, () => (i + .5) / 3);
        unit += d.value / 3;
      }
      avg += unit;
    }
    const legacy = q.length && !RACIAL_MOBS[typeof q[0] === 'string' ? q[0] : q[0].kind];
    return { wave, mobs: q.length, estimate: +(avg * Math.min(2, 1 + (wave - 1) * .03)).toFixed(1), sample: q.slice(0, 6), legacy: !!legacy };
  });
  console.log('ESTIMATE ' + JSON.stringify(estimate));

  // 實際在伺服器上生成並擊殺第一到第五波，統計掉落
  const actual = [];
  for (const row of queue.slice(0, 5)) {
    await A.cmd('clear');
    await A.cmd('teleport', { x: -6, z: 0 });
    let total = 0;
    for (let i = 0; i < row.queue.length; i++) {
      const item = row.queue[i];
      const kind = typeof item === 'string' ? item : (item.kind || item.type);
      const r = await A.cmd('kill', { kind, wave: row.wave, x: i % 2 ? 4 : 4, z: 4 });
      // 分裂怪可能留下子怪；以地面金幣讀取後清除會丟失累積，因此每隻讀取總和
      total += sum(r.coins);
      await A.cmd('clear');
    }
    actual.push({ wave: row.wave, mobs: row.queue.length, total });
  }
  console.log('ACTUAL ' + JSON.stringify(actual));
  check('no server exceptions', () => assert(!/ReferenceError|TypeError|SyntaxError|Unhandled/.test(log), log.slice(-2000)));
  console.log('ALL PASS (' + passed + ')');
} catch (e) {
  failed = true;
  console.error(e);
  console.error(log.slice(-4000));
} finally {
  for (const c of clients) { try { c.ws.close(); } catch {} }
  srv.kill('SIGTERM');
  await sleep(300);
  fs.rmSync(tmp, { recursive: true, force: true });
}
process.exit(failed ? 1 : 0);
