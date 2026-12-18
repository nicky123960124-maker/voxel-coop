// 體素動作塔防 · 擴建地板 + 怪物水晶挑戰 · 權威伺服器（Node http + ws）
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import {
  WORLD_SEED, FLOOR_Y, FLOOR_COST, START_GOLD, CORE_POS, CRYSTAL_POS, DIFFICULTIES, TOWER_DEFS, getTowerCost,
  tkey, TILE_SIZE, worldToTile, createInitialTiles, isStarterPlayerTile, canRemoveTile, unionTiles, getTileHeight, canPlaceTile, findPath, canBuildTower,
  RARITIES, WEAPON_DEFS, LOOT_DROP_CHANCE, PICKUP_RADIUS, SOCKET_RANGE, rollLootDrop, makeLootItem,
} from './shared/world.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const SEED = Number(process.env.WORLD_SEED) || WORLD_SEED;
const TICK_MS = 66; // ~15Hz：降低頻寬與抖動
const MAX_CORE_HP = 20;
const SPAWN_INTERVAL = Number(process.env.SPAWN_INTERVAL) || 1.1;

const ROUTES = {
  '/': ['public/index.html', 'text/html; charset=utf-8'],
  '/index.html': ['public/index.html', 'text/html; charset=utf-8'],
  '/style.css': ['public/style.css', 'text/css; charset=utf-8'],
  '/game.js': ['public/game.js', 'text/javascript; charset=utf-8'],
  '/audio.js': ['public/audio.js', 'application/javascript; charset=utf-8'],
  '/bgm_custom.mp3': ['public/bgm_custom.mp3', 'audio/mpeg'],
  '/shared/world.js': ['shared/world.js', 'text/javascript; charset=utf-8'],
};

const players = new Map();
let mobs = [];
let towers = [];
let nextId = 1, nextMobId = 1, nextTowerId = 1, nextDropId = 1;
let lootDrops = [];
const DROP_CHANCE = process.env.LOOT_DROP_CHANCE !== undefined ? Number(process.env.LOOT_DROP_CHANCE) : LOOT_DROP_CHANCE;
const DEBUG = process.env.VOXEL_DEBUG === '1';

const game = {
  playerTiles: new Set(), monsterTiles: new Set(),
  currentPath: null, poly: null,
  crystalState: 'dormant', difficulty: null, gameover: false,
  spawnQueue: [], spawnTimer: 0, totalMobs: 0,
  coreHp: MAX_CORE_HP,
  endlessWave: 0, nextWaveAt: 0,
};
function initWorld() {
  const t = createInitialTiles();
  game.playerTiles = t.playerTiles; game.monsterTiles = t.monsterTiles;
  game.currentPath = null; game.poly = null;
  game.crystalState = 'dormant'; game.difficulty = null; game.gameover = false;
  game.spawnQueue = []; game.totalMobs = 0; game.coreHp = MAX_CORE_HP;
  mobs = []; towers = []; lootDrops = [];
  game.endlessWave = 0; game.nextWaveAt = 0;
}
initWorld();

const r2 = (v) => Math.round(v * 100) / 100;
const num = (v, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
function vec(v) { return v && typeof v === 'object' ? { x: num(v.x), y: num(v.y), z: num(v.z) } : null; }
function norm(v) { const l = Math.hypot(v.x, v.y, v.z) || 1; return { x: v.x / l, y: v.y / l, z: v.z / l }; }
const allTiles = () => unionTiles(game.playerTiles, game.monsterTiles);
const towerTileSet = () => { const s = new Set(); for (const t of towers) { const { gx, gz } = worldToTile(t.x, t.z); s.add(tkey(gx, gz)); } return s; };
const pathWith = (ptiles, blocked) => findPath(ptiles, game.monsterTiles, blocked);
const isEndless = () => game.difficulty === 'endless';

function publicMob(m) {
  return { id: m.id, kind: m.kind, x: r2(m.x), y: r2(m.y), z: r2(m.z), yaw: r2(m.yaw), hp: m.hp, maxHp: m.maxHp, alive: true, slowed: m.slowUntil > Date.now(), progress: r2(m.progress) };
}
function publicPlayer(p) {
  return { id: p.id, name: p.name, x: r2(p.x), y: r2(p.y), z: r2(p.z), yaw: r2(p.yaw), weapon: p.weapon, hp: p.hp, kills: p.kills, gold: p.gold,
    gunType: p.equippedGun.weaponType, gunLevel: p.equippedGun.level, bladeLevel: p.equippedBlade.level };
}
function publicTower(t) { return { id: t.id, type: t.type, x: t.x, y: t.y, z: t.z, ownerId: t.ownerId, yaw: r2(t.yaw), level: t.level || 1, damage: r2(towerDamage(t)), paidCost: t.paidCost }; }
function publicDrop(d) { return { id: d.id, x: r2(d.x), y: r2(d.y), z: r2(d.z), item: d.item }; }
function towerDamage(t) { return TOWER_DEFS[t.type].damage * (RARITIES[t.level || 1] || RARITIES[1]).dmgMult; }
function invPayload(p) { return { type: 'inventory_update', inventory: p.inventory, equippedGun: p.equippedGun, equippedBlade: p.equippedBlade, preferredCoreId: p.preferredCoreId || null }; }
function gameInfo() {
  return {
    playerTiles: [...game.playerTiles], monsterTiles: [...game.monsterTiles],
    crystalState: game.crystalState, difficulty: game.difficulty, gameover: game.gameover,
    remainingMobs: game.spawnQueue.length + mobs.length, totalMobs: game.totalMobs,
    coreHp: game.coreHp, maxCoreHp: MAX_CORE_HP, towers: towers.map(publicTower),
    path: game.currentPath, lootDrops: lootDrops.map(publicDrop),
    endlessWave: game.endlessWave, nextWaveIn: nextWaveIn(),
  };
}

// 每 50ms 的 state 廣播只帶輕量純量欄位；playerTiles/monsterTiles/towers/lootDrops/path 改由事件訊息（tile_placed、tower_placed…）與完整 gameInfo 同步
function lightGameInfo() {
  return {
    crystalState: game.crystalState, difficulty: game.difficulty, gameover: game.gameover,
    remainingMobs: game.spawnQueue.length + mobs.length, totalMobs: game.totalMobs,
    coreHp: game.coreHp, maxCoreHp: MAX_CORE_HP,
    endlessWave: game.endlessWave, nextWaveIn: nextWaveIn(),
  };
}
function nextWaveIn() { return game.nextWaveAt ? Math.max(0, Math.ceil((game.nextWaveAt - Date.now()) / 1000)) : 0; }

function send(ws, obj) { if (ws.readyState === 1) ws.send(JSON.stringify(obj)); }
function broadcast(obj) { const s = JSON.stringify(obj); for (const p of players.values()) if (p.ws.readyState === 1) p.ws.send(s); }
function broadcastExcept(id, obj) { const s = JSON.stringify(obj); for (const p of players.values()) if (p.id !== id && p.ws.readyState === 1) p.ws.send(s); }

// ---------- 路徑 ----------
function setPath(pth) {
  game.currentPath = pth;
  if (!pth) { game.poly = null; return; }
  const segs = []; let acc = 0;
  for (let i = 0; i < pth.length - 1; i++) {
    const a = pth[i], b = pth[i + 1];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    segs.push({ a, b, len, acc }); acc += len;
  }
  game.poly = { segs, total: acc };
}
function pointAtProgress(p) {
  const P = game.poly;
  if (!P) return { x: CRYSTAL_POS.x, z: CRYSTAL_POS.z, dx: -1, dz: 0 };
  p = Math.max(0, Math.min(P.total, p));
  for (const s of P.segs) {
    if (p <= s.acc + s.len) {
      const t = s.len ? (p - s.acc) / s.len : 0;
      return { x: s.a.x + (s.b.x - s.a.x) * t, z: s.a.z + (s.b.z - s.a.z) * t, dx: (s.b.x - s.a.x) / (s.len || 1), dz: (s.b.z - s.a.z) / (s.len || 1) };
    }
  }
  return { x: CORE_POS.x, z: CORE_POS.z, dx: -1, dz: 0 };
}
function remapMobsToPath() {
  if (!game.poly) return;
  for (const m of mobs) {
    let best = Infinity, bp = 0;
    for (let p = 0; p <= game.poly.total; p += 0.25) {
      const q = pointAtProgress(p);
      const d = Math.hypot(q.x - m.x, q.z - m.z);
      if (d < best) { best = d; bp = p; }
    }
    m.progress = bp;
  }
}
function recomputePath() {
  const old = game.currentPath;
  setPath(pathWith(game.playerTiles, towerTileSet()));
  // 挑戰中若路線改變（新增捷徑），把怪物映射到新路線最近點
  if (game.crystalState === 'active' && game.currentPath && old && game.currentPath !== old) {
    for (const m of mobs) {
      let best = Infinity, bp = 0;
      for (let p = 0; p <= game.poly.total; p += 0.25) {
        const q = pointAtProgress(p);
        const d = Math.hypot(q.x - m.x, q.z - m.z);
        if (d < best) { best = d; bp = p; }
      }
      m.progress = bp;
    }
  }
}
function placeMob(m) {
  const pt = pointAtProgress(m.progress);
  m.x = pt.x + -pt.dz * m.lane;
  m.z = pt.z + pt.dx * m.lane;
  m.yaw = Math.atan2(pt.dx, pt.dz);
  m.y = FLOOR_Y;
}

// ---------- 怪物水晶挑戰 ----------
const MOB_TYPES = {
  slime: { hp: 30, speed: 2.2, gold: 6, coreDmg: 1 },
  goblin: { hp: 22, speed: 3.8, gold: 7, coreDmg: 1 },
  golem: { hp: 110, speed: 1.3, gold: 18, coreDmg: 3 },
};
function buildQueue(diff) {
  const list = [];
  for (let i = 0; i < diff.mobs; i++) {
    const t = diff.types;
    let kind = t[0];
    if (t.length === 2) kind = i % 3 === 2 ? t[1] : t[0];
    if (t.length === 3) kind = i % 6 === 5 ? 'golem' : i % 3 === 2 ? 'goblin' : 'slime';
    list.push(kind);
  }
  return list;
}
function spawnMob(kind) {
  const t = MOB_TYPES[kind];
  const diff = DIFFICULTIES[game.difficulty] || DIFFICULTIES.easy;
  const w = game.endlessWave || 1;
  const hpScale = isEndless() ? 1.45 + (w - 1) * 0.38 : diff.hpScale;
  const hp = Math.round(t.hp * hpScale);
  const spd = isEndless() ? t.speed * Math.min(1.7, 1 + (w - 1) * 0.07) : t.speed;
  const lane = ((nextMobId % 3) - 1) * 0.55;
  const m = { id: nextMobId++, kind, progress: 0, lane, x: CRYSTAL_POS.x, y: FLOOR_Y, z: CRYSTAL_POS.z, yaw: -Math.PI / 2, hp, maxHp: hp, slowUntil: 0, gold: t.gold, coreDmg: t.coreDmg, speed: spd, hitCd: 0 };
  placeMob(m);
  mobs.push(m);
  broadcast({ type: 'mob_spawn', mob: publicMob(m) });
}

function endlessQueue(w) {
  const n = 10 + w * 5; // 第 1 波 15 隻，每波 +5
  const list = [];
  for (let i = 0; i < n; i++) {
    if (w === 1) list.push('slime');
    else if (w === 2) list.push(i % 3 === 2 ? 'goblin' : 'slime'); // 第 2 波起混入哥布林
    else if (i % 6 === 5) list.push('golem'); // 第 3 波起出魔像
    else if (i % 3 === 2) list.push('goblin');
    else list.push('slime');
  }
  if (w % 3 === 0) for (let i = 0; i < 2 + Math.floor(w / 3); i++) list.push('golem'); // 每 3 波加菁英魔像
  return list;
}
// 生怪間隔：第 1 波 0.8 秒（原 1.1 秒），每波再縮 0.05 秒，最短 0.4 秒
function endlessSpawnInterval(w) { return Math.max(0.4, 0.8 - ((w || 1) - 1) * 0.05); }
function startEndlessWave(w) {
  game.endlessWave = w;
  game.nextWaveAt = 0;
  game.spawnQueue = endlessQueue(w);
  game.totalMobs = game.spawnQueue.length;
  game.spawnTimer = 0.3;
}
// 開戰中呼叫下一波：把下一波的怪物「追加」到現有佇列尾端，不清空還沒打完的怪物
let lastNextWaveAt = 0;
const NEXT_WAVE_BONUS = 20;
function callNextWave(p) {
  const reject = (reason) => send(p.ws, { type: 'next_wave_rejected', reason });
  if (!(isEndless() && game.crystalState === 'active' && !game.gameover)) return reject('無盡模式開戰中才能呼叫下一波');
  const now = Date.now();
  if (now - lastNextWaveAt < 800) return;
  lastNextWaveAt = now;
  const w = game.endlessWave + 1;
  const wasCounting = !!game.nextWaveAt;
  game.endlessWave = w;
  game.nextWaveAt = 0;
  const add = endlessQueue(w);
  game.spawnQueue.push(...add);
  game.totalMobs += add.length;
  if (wasCounting || game.spawnQueue.length === add.length) game.spawnTimer = Math.min(game.spawnTimer, 0.3);
  for (const q of players.values()) q.gold += NEXT_WAVE_BONUS;
  broadcast({ type: 'next_wave_called', wave: w, added: add.length, bonus: NEXT_WAVE_BONUS, by: p.id, byName: p.name, ...gameInfo() });
}
function endlessWaveCleared() {
  const w = game.endlessWave;
  const reward = 80 + w * 30;
  for (const p of players.values()) p.gold += reward;
  const lvl = w % 3 === 0 ? (Math.random() < 0.5 ? 3 : 4) : (Math.random() < 0.5 ? 2 : 3);
  const item = Math.random() < 0.45 ? makeLootItem('tower_core', lvl) : makeLootItem('weapon', lvl, ['rifle', 'shotgun', 'sniper', 'blade'][Math.floor(Math.random() * 4)]);
  const drop = publicDrop(spawnLoot(item, 3.2, 2.4));
  game.nextWaveAt = Date.now() + 5000;
  broadcast({ type: 'wave_cleared', wave: w, reward, drop, nextWaveIn: 5, ...gameInfo() });
}

function removeTile(p, msg) {
  const gx = msg.gx, gz = msg.gz;
  const reject = (reason) => send(p.ws, { type: 'tile_remove_rejected', reason });
  if (game.gameover) return reject('遊戲已結束');
  if (!Number.isInteger(gx) || !Number.isInteger(gz)) return reject('這裡不能拆除');
  const key = tkey(gx, gz);
  if (!game.playerTiles.has(key)) return reject('這裡沒有可拆的地板');
  if (game.monsterTiles.has(key)) return reject('怪物島的地板不能拆除');
  if (isStarterPlayerTile(gx, gz)) return reject('初始島的地板不能拆除');
  const tt = towerTileSet();
  if (tt.has(key)) return reject('上面有砲台，不能拆除');
  const nextTiles = new Set(game.playerTiles); nextTiles.delete(key);
  const nextPath = pathWith(nextTiles, tt);
  if (game.crystalState === 'active' && !nextPath) return reject('戰鬥中不能把怪物路線拆斷');
  game.playerTiles.delete(key);
  setPath(nextPath);
  if (game.crystalState === 'active') remapMobsToPath();
  if (!nextPath && (game.crystalState === 'ready' || game.crystalState === 'shattered')) game.crystalState = 'dormant';
  broadcast({ type: 'tile_removed', gx, gz, by: p.id, playerTiles: [...game.playerTiles], ...lightGameInfo(), path: game.currentPath });
}

function placeTile(p, msg) {
  const gx = msg.gx, gz = msg.gz;
  const reject = (reason) => send(p.ws, { type: 'tile_rejected', reason, gold: p.gold });
  if (game.gameover) return reject('遊戲已結束');
  if (!canPlaceTile(gx, gz, game.playerTiles, game.monsterTiles)) return reject('這裡不能擴建（要接在自己的島或已擴建的地板旁）');
  if (p.gold < FLOOR_COST) return reject('金幣不足');
  p.gold -= FLOOR_COST;
  game.playerTiles.add(tkey(gx, gz));
  broadcast({ type: 'tile_placed', gx, gz, by: p.id, gold: p.gold, playerTiles: [...game.playerTiles] });
  recomputePath();
  if (game.currentPath && game.crystalState === 'dormant') {
    game.crystalState = 'ready';
    broadcast({ type: 'crystal_ready', ...gameInfo() });
  }
}
function startChallenge(p, msg) {
  const diff = DIFFICULTIES[msg.difficulty || 'endless'] || DIFFICULTIES.endless; // 只留無盡模式：未指定難度時預設 endless
  const reject = (reason) => send(p.ws, { type: 'challenge_rejected', reason });
  if (!diff) return reject('未知的難度');
  if (game.gameover || game.coreHp <= 0) return reject('遊戲已結束');
  if (!(game.crystalState === 'ready' || game.crystalState === 'shattered')) return reject('怪物水晶尚未連通或挑戰進行中');
  if (!game.currentPath) return reject('尚未連通怪物水晶');
  game.difficulty = diff.id;
  if (diff.id === 'endless') { startEndlessWave(1); }
  else { game.endlessWave = 0; game.nextWaveAt = 0; game.spawnQueue = buildQueue(diff); game.totalMobs = game.spawnQueue.length; }
  game.spawnTimer = 0.3;
  game.crystalState = 'active';
  mobs = [];
  broadcast({ type: 'challenge_started', difficulty: diff.id, label: diff.label, by: p.id, ...gameInfo() });
}
function resetCrystal(p) {
  if (game.crystalState !== 'shattered' || game.gameover) return;
  game.crystalState = game.currentPath ? 'ready' : 'dormant';
  broadcast({ type: 'crystal_reset', ...gameInfo() });
}
let lastRestartAt = 0;
function fullReset() {
  initWorld();
  for (const p of players.values()) { p.gold = START_GOLD; p.kills = 0; p.hp = 100; p.inventory = []; p.preferredCoreId = null; p.equippedGun = makeLootItem('weapon', 1, 'rifle'); p.equippedBlade = makeLootItem('weapon', 1, 'blade'); send(p.ws, invPayload(p)); }
  broadcast({ type: 'game_restart', ...gameInfo() });
}

// ---------- combat ----------
const mobCenter = (m) => ({ x: m.x, y: m.y + (m.kind === 'golem' ? 1.1 : 0.7), z: m.z });
const mobRadius = (m) => (m.kind === 'golem' ? 1.2 : 0.95);
function raySphere(o, d, c, r) {
  const ox = o.x - c.x, oy = o.y - c.y, oz = o.z - c.z;
  const b = ox * d.x + oy * d.y + oz * d.z;
  const cc = ox * ox + oy * oy + oz * oz - r * r;
  const disc = b * b - cc;
  if (disc < 0) return null;
  const t = -b - Math.sqrt(disc);
  return t >= 0 ? t : (cc < 0 ? 0 : null);
}
// 怪物水晶本體（挑戰中可被攻擊）
const crystalCenter = () => ({ x: CRYSTAL_POS.x, y: CRYSTAL_POS.y + 3.2, z: CRYSTAL_POS.z });

function damageMob(by, m, dmg, crit, kb = 0) {
  if (!mobs.includes(m)) return;
  m.hp = Math.max(0, m.hp - dmg);
  if (kb > 0) { m.progress = Math.max(0, m.progress - kb); placeMob(m); }
  broadcast({ type: 'hit', mobId: m.id, by, dmg, crit, hp: m.hp, x: r2(m.x), y: r2(m.y + 1.2), z: r2(m.z) });
  if (m.hp <= 0) killMob(m, by);
}
// ---------- 掉落物 ----------
function spawnLoot(item, x, z) {
  const d = { id: nextDropId++, x, y: FLOOR_Y, z, item };
  lootDrops.push(d);
  broadcast({ type: 'loot_spawned', drop: publicDrop(d) });
  return d;
}
function pickupTick() {
  if (!lootDrops.length) return;
  for (const d of [...lootDrops]) {
    let best = null, bd = PICKUP_RADIUS;
    for (const p of players.values()) {
      if (p.hp <= 0) continue;
      const dist = Math.hypot(p.x - d.x, p.z - d.z);
      if (dist <= bd && Math.abs(p.y - d.y) < 3) { bd = dist; best = p; }
    }
    if (!best) continue;
    lootDrops.splice(lootDrops.indexOf(d), 1);
    best.inventory.push(d.item);
    send(best.ws, invPayload(best));
    broadcast({ type: 'loot_picked', dropId: d.id, by: best.id, item: d.item });
  }
}
function equipWeapon(p, msg) {
  const idx = p.inventory.findIndex((it) => it.id === msg.itemId && it.kind === 'weapon');
  if (idx < 0) return send(p.ws, { type: 'equip_rejected', reason: '背包裡沒有這把武器' });
  const it = p.inventory.splice(idx, 1)[0];
  if (it.slot === 'melee') { p.inventory.push(p.equippedBlade); p.equippedBlade = it; }
  else { p.inventory.push(p.equippedGun); p.equippedGun = it; }
  send(p.ws, invPayload(p));
  broadcast({ type: 'player_equip', id: p.id, gunType: p.equippedGun.weaponType, gunLevel: p.equippedGun.level, bladeLevel: p.equippedBlade.level, item: it });
}
function socketTowerCore(p, msg) {
  const t = towers.find((tw) => tw.id === msg.towerId);
  const reject = (reason) => send(p.ws, { type: 'socket_rejected', reason });
  if (!t) return reject('找不到這座砲台');
  if (Math.hypot(p.x - t.x, p.z - t.z) > SOCKET_RANGE) return reject('離砲台太遠（要在 6 格內）');
  let idx = -1;
  if (msg.itemId) idx = p.inventory.findIndex((it) => it.id === msg.itemId && it.kind === 'tower_core');
  else {
    if (p.preferredCoreId) idx = p.inventory.findIndex((it) => it.id === p.preferredCoreId && it.kind === 'tower_core');
    if (idx < 0) {
      let bestLv = 0;
      p.inventory.forEach((it, i) => { if (it.kind === 'tower_core' && it.level > bestLv) { bestLv = it.level; idx = i; } });
    }
  }
  if (idx < 0) return reject('背包裡沒有砲台核心');
  const core = p.inventory.splice(idx, 1)[0];
  if (p.preferredCoreId === core.id) p.preferredCoreId = null;
  const old = t.coreItem || null;
  if (old) p.inventory.push(old);
  t.coreItem = core; t.level = core.level;
  send(p.ws, invPayload(p));
  broadcast({ type: 'tower_updated', tower: publicTower(t), by: p.id, returnedCore: old });
}

function killMob(m, by) {
  const i = mobs.indexOf(m);
  if (i < 0) return;
  mobs.splice(i, 1);
  const killer = typeof by === 'number' ? players.get(by) : null;
  if (killer) killer.kills++;
  for (const p of players.values()) p.gold += m.gold;
  broadcast({ type: 'mob_died', mobId: m.id, by, kills: killer ? killer.kills : 0, gold: m.gold, x: r2(m.x), y: r2(m.y + 0.6), z: r2(m.z), kind: m.kind });
  if (Math.random() < DROP_CHANCE) spawnLoot(rollLootDrop(game.difficulty || 'easy'), m.x, m.z);
}
function handleShot(p, origin, dir) {
  const gun = p.equippedGun, def = WEAPON_DEFS[gun.weaponType] || WEAPON_DEFS.rifle;
  const mult = (RARITIES[gun.level] || RARITIES[1]).dmgMult;
  const pellets = def.pellets || 1;
  for (let i = 0; i < pellets; i++) {
    let d = dir;
    if (pellets > 1 || def.spread > 0.01) {
      d = norm({ x: dir.x + (Math.random() - 0.5) * 2 * def.spread, y: dir.y + (Math.random() - 0.5) * 2 * def.spread, z: dir.z + (Math.random() - 0.5) * 2 * def.spread });
    }
    firePellet(p, origin, d, gun, def, mult, pellets > 1);
  }
}
function firePellet(p, origin, dir, gun, def, mult, pellet) {
  let best = null, bestT = 60;
  for (const m of mobs) {
    const t = raySphere(origin, dir, mobCenter(m), mobRadius(m));
    if (t !== null && t < bestT) { bestT = t; best = m; }
  }
  const end = best
    ? { x: origin.x + dir.x * bestT, y: origin.y + dir.y * bestT, z: origin.z + dir.z * bestT }
    : { x: origin.x + dir.x * 60, y: origin.y + dir.y * 60, z: origin.z + dir.z * 60 };
  broadcast({ type: 'shot', id: p.id, origin, end: { x: r2(end.x), y: r2(end.y), z: r2(end.z) }, hitMob: best ? best.id : null, gunType: gun.weaponType, gunLevel: gun.level, pellet: !!pellet });
  if (!best) return;
  const headY = best.kind === 'slime' ? 0.95 : best.kind === 'golem' ? 1.7 : 1.05;
  const crit = end.y > best.y + headY;
  const base = def.baseDamage * mult;
  damageMob(p.id, best, Math.round(crit ? base * def.headMult : base), crit, gun.weaponType === 'sniper' ? 0.8 : 0.3);
}
function handleMelee(p, origin, dir) {
  const blade = p.equippedBlade, bdef = WEAPON_DEFS.blade;
  const bdmg = Math.round(bdef.baseDamage * (RARITIES[blade.level] || RARITIES[1]).dmgMult);
  broadcast({ type: 'melee', id: p.id, origin, dir, bladeLevel: blade.level });
  const flat = norm({ x: dir.x, y: 0, z: dir.z });
  for (const m of [...mobs]) {
    const dx = m.x - p.x, dz = m.z - p.z;
    const dist = Math.hypot(dx, dz);
    if (dist > bdef.range + mobRadius(m) * 0.5) continue;
    if (Math.abs(m.y - p.y) > 3) continue;
    const dot = dist < 0.01 ? 1 : (dx * flat.x + dz * flat.z) / dist;
    if (dot < Math.cos((110 * Math.PI) / 180 / 2)) continue;
    damageMob(p.id, m, bdmg, false, 0);
  }
}

function removeTower(p, msg) {
  const reject = (reason) => send(p.ws, { type: 'tower_remove_rejected', reason });
  if (game.gameover) return reject('遊戲已結束');
  const idx = towers.findIndex((tw) => tw.id === msg.towerId);
  if (idx < 0) return reject('找不到這座砲台（可能已經被拆了）');
  const t = towers[idx];
  const countOfType = towers.filter((tw) => tw.type === t.type).length;
  const base = t.paidCost || getTowerCost(t.type, Array.from({ length: Math.max(0, countOfType - 1) }, () => ({ type: t.type })));
  const refund = Math.round(base * 0.7);
  towers.splice(idx, 1);
  p.gold += refund;
  let returnedCore = null;
  if (t.coreItem) { returnedCore = t.coreItem; p.inventory.push(returnedCore); send(p.ws, invPayload(p)); }
  recomputePath();
  broadcast({ type: 'tower_removed', towerId: t.id, tower: publicTower(t), by: p.id, name: p.name, refund, returnedCore, towers: towers.map(publicTower), path: game.currentPath });
}

// ---------- towers ----------
function placeTower(p, msg) {
  const x = msg.x, z = msg.z, type = msg.towerType;
  const def = TOWER_DEFS[type];
  const reject = (reason) => send(p.ws, { type: 'tower_rejected', reason, gold: p.gold });
  if (!def) return reject('未知的砲台');
  if (game.gameover) return reject('遊戲已結束');
  const cost = getTowerCost(type, towers);
  if (p.gold < cost) return reject('金幣不足（需要 ' + cost + 'G）');
  if (!canBuildTower(x, z, game.playerTiles, towers)) return reject('這裡不能建造');
  const { gx: tgx, gz: tgz } = worldToTile(x, z);
  const tKey = tkey(tgx, tgz);
  const cur = towerTileSet();
  if (cur.has(tKey)) return reject('這塊地板已經有砲台了');
  if (tKey === '0,0' || tKey === '9,0') return reject('這裡不能建造');
  const hadPath = !!pathWith(game.playerTiles, cur) || game.crystalState === 'active';
  if (hadPath) {
    const next = new Set(cur); next.add(tKey);
    if (!pathWith(game.playerTiles, next)) return reject('不能完全封死怪物路線，至少要留一條路');
  }
  p.gold -= cost;
  const t = { id: nextTowerId++, type, x, y: FLOOR_Y, z, ownerId: p.id, yaw: 0, cd: 0.3, level: 1, coreItem: null, paidCost: cost };
  towers.push(t);
  broadcast({ type: 'tower_placed', tower: publicTower(t), by: p.id, gold: p.gold });
  recomputePath();
  broadcast({ type: 'path_updated', path: game.currentPath, towers: towers.map(publicTower) });
}
function towerTick(dt, now) {
  for (const t of towers) {
    const def = TOWER_DEFS[t.type];
    let target = null;
    for (const m of mobs) {
      if (Math.hypot(m.x - t.x, m.z - t.z) > def.range) continue;
      if (!target || m.progress > target.progress) target = m;
    }
    if (target) t.yaw = Math.atan2(target.x - t.x, target.z - t.z);
    t.cd -= dt;
    if (!target || t.cd > 0) continue;
    const rar = RARITIES[t.level || 1] || RARITIES[1];
    t.cd = def.cooldown / rar.rateMult;
    const dmg = Math.round(def.damage * rar.dmgMult);
    const from = { x: t.x, y: r2(t.y + (t.type === 'ice' ? 2.4 : 1.8)), z: t.z };
    const to = { x: r2(target.x), y: r2(target.y + 0.7), z: r2(target.z) };
    broadcast({ type: 'tower_shot', towerId: t.id, towerType: t.type, from, to, targetId: target.id, splash: def.splash || 0 });
    const by = 'tower:' + t.id;
    if (t.type === 'cannon') {
      for (const m of [...mobs]) if (Math.hypot(m.x - target.x, m.z - target.z) <= def.splash) damageMob(by, m, dmg, false);
    } else if (t.type === 'ice') {
      target.slowUntil = now + def.slowTime * 1000;
      damageMob(by, target, dmg, false);
    } else {
      damageMob(by, target, dmg, false);
    }
  }
}

// ---------- http / ws ----------
const server = http.createServer((req, res) => {
  const url = (req.url || '/').split('?')[0];
  if (url === '/api/status') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ playerCount: players.size, mobCount: mobs.length, seed: SEED, crystalState: game.crystalState, difficulty: game.difficulty, coreHp: game.coreHp, towerCount: towers.length, tileCount: game.playerTiles.size }));
    return;
  }
  if (url === '/favicon.ico') { res.writeHead(204); res.end(); return; }
  const route = ROUTES[url];
  if (!route) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Not found'); return; }
  fs.readFile(path.join(ROOT, route[0]), (err, data) => {
    if (err) { res.writeHead(500); res.end('Read error'); return; }
    res.writeHead(200, { 'Content-Type': route[1], 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});

const SPAWNS = [[-2, 4], [-2, -4], [-4, 2], [-4, -2], [0, 4]];
const wss = new WebSocketServer({ server });
wss.on('connection', (ws) => {
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });
  let me = null;
  ws.on('message', (raw) => {
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch { return; }
    if (!msg || typeof msg !== 'object') return;
    if (msg.type === 'ping') { send(ws, { type: 'pong', t: msg.t }); return; }

    if (msg.type === 'join') {
      if (me) return;
      const name = String(msg.name || '玩家').replace(/[<>&"']/g, '').trim().slice(0, 12) || '玩家';
      const id = nextId++;
      const s = SPAWNS[(id - 1) % SPAWNS.length];
      me = { id, name, ws, x: s[0], z: s[1], y: FLOOR_Y, yaw: -Math.PI / 2, weapon: 'rifle', hp: 100, kills: 0, gold: START_GOLD, lastShot: 0, lastMelee: 0,
        inventory: [], equippedGun: makeLootItem('weapon', 1, 'rifle'), equippedBlade: makeLootItem('weapon', 1, 'blade'), preferredCoreId: null };
      players.set(id, me);
      send(ws, { type: 'welcome', id, seed: SEED, players: [...players.values()].map(publicPlayer), mobs: mobs.map(publicMob), ...gameInfo(), inventory: me.inventory, equippedGun: me.equippedGun, equippedBlade: me.equippedBlade });
      broadcastExcept(id, { type: 'player_join', player: publicPlayer(me) });
      return;
    }
    if (!me) return;

    if (msg.type === 'move') {
      me.x = num(msg.x, me.x); me.y = num(msg.y, me.y); me.z = num(msg.z, me.z);
      me.yaw = num(msg.yaw, me.yaw);
      if (msg.weapon === 'blade') me.weapon = 'blade';
      else if (['rifle', 'shotgun', 'sniper', 'gun'].includes(msg.weapon)) me.weapon = me.equippedGun.weaponType;
      return;
    }
    if (msg.type === 'respawn') { me.hp = 100; return; }
    if (msg.type === 'restart') { const t = Date.now(); if (t - lastRestartAt >= 1000) { lastRestartAt = t; fullReset(); } return; }
    if (msg.type === 'reset_crystal') { resetCrystal(me); return; }
    if (msg.type === 'place_tower') { placeTower(me, msg); return; }
    if (msg.type === 'equip_weapon') { equipWeapon(me, msg); return; }
    if (msg.type === 'socket_tower_core') { socketTowerCore(me, msg); return; }
    if (msg.type === 'prefer_core') { me.preferredCoreId = typeof msg.itemId === 'string' ? msg.itemId : null; send(me.ws, invPayload(me)); return; }
    if (DEBUG && msg.type === 'debug_spawn_loot') {
      const lvl = [1, 2, 3, 4].includes(msg.level) ? msg.level : 1;
      const kind = msg.kind === 'weapon' ? 'weapon' : 'tower_core';
      spawnLoot(makeLootItem(kind, lvl, WEAPON_DEFS[msg.weaponType] ? msg.weaponType : 'rifle'), num(msg.x), num(msg.z));
      return;
    }
    if (DEBUG && msg.type === 'debug_give') {
      const lvl = [1, 2, 3, 4].includes(msg.level) ? msg.level : 1;
      me.inventory.push(makeLootItem(msg.kind === 'weapon' ? 'weapon' : 'tower_core', lvl, WEAPON_DEFS[msg.weaponType] ? msg.weaponType : 'rifle'));
      send(me.ws, invPayload(me));
      return;
    }
    if (DEBUG && msg.type === 'debug_kill_all') { game.spawnQueue = []; for (const m of [...mobs]) killMob(m, me.id); return; }
    if (msg.type === 'remove_tile') { removeTile(me, msg); return; }
    if (msg.type === 'remove_tower') { removeTower(me, msg); return; }
    if (msg.type === 'place_tile') { placeTile(me, msg); return; }
    if (msg.type === 'start_challenge') { startChallenge(me, msg); return; }
    if (msg.type === 'next_wave') { callNextWave(me); return; }

    if (msg.type === 'shoot' || msg.type === 'melee') {
      const origin = vec(msg.origin), dir0 = vec(msg.dir);
      if (!origin || !dir0 || me.hp <= 0) return;
      const dir = norm(dir0);
      const now = Date.now();
      if (msg.type === 'shoot') {
        const gcd = (WEAPON_DEFS[me.equippedGun.weaponType] || WEAPON_DEFS.rifle).fireCd * 1000;
        if (now - me.lastShot < Math.max(80, gcd * 0.7)) return;
        me.lastShot = now;
        handleShot(me, origin, dir);
      } else {
        if (now - me.lastMelee < 250) return;
        me.lastMelee = now;
        handleMelee(me, origin, dir);
      }
    }
  });
  ws.on('close', () => {
    if (!me) return;
    players.delete(me.id);
    broadcast({ type: 'player_leave', id: me.id });
  });
  ws.on('error', () => {});
});

// ---------- simulation ----------
let lastTick = Date.now();
setInterval(() => {
  const now = Date.now();
  const dt = Math.min(0.2, (now - lastTick) / 1000);
  lastTick = now;

  if (game.crystalState === 'active' && game.spawnQueue.length) {
    game.spawnTimer -= dt;
    if (game.spawnTimer <= 0) { spawnMob(game.spawnQueue.shift()); game.spawnTimer = isEndless() ? endlessSpawnInterval(game.endlessWave) : SPAWN_INTERVAL; }
  }

  const alivePlayers = [...players.values()].filter((p) => p.hp > 0);
  for (const m of [...mobs]) {
    const slow = m.slowUntil > now ? 0.45 : 1;
    m.progress += m.speed * slow * dt;
    placeMob(m);
    if (game.poly && m.progress >= game.poly.total - 0.6) {
      mobs.splice(mobs.indexOf(m), 1);
      game.coreHp = Math.max(0, game.coreHp - m.coreDmg);
      broadcast({ type: 'core_damaged', coreHp: game.coreHp, mobId: m.id, dmg: m.coreDmg });
      if (game.coreHp <= 0 && !game.gameover) {
        game.gameover = true;
        mobs = []; game.spawnQueue = [];
        broadcast({ type: 'game_over', ...gameInfo() });
      }
      continue;
    }
    for (const p of alivePlayers) {
      if (Math.hypot(p.x - m.x, p.z - m.z) < 1.35 && Math.abs(p.y - m.y) < 2.5 && now >= m.hitCd) {
        m.hitCd = now + 1000;
        p.hp = Math.max(0, p.hp - (m.kind === 'golem' ? 14 : m.kind === 'goblin' ? 8 : 6));
        send(p.ws, { type: 'player_hit', hp: p.hp, by: m.id, dead: p.hp <= 0 });
      }
    }
  }

  if (!game.gameover) towerTick(dt, now);
  pickupTick();

  if (game.crystalState === 'active' && isEndless() && game.nextWaveAt && now >= game.nextWaveAt && !game.gameover) {
    startEndlessWave(game.endlessWave + 1);
    broadcast({ type: 'wave_started', wave: game.endlessWave, ...gameInfo() });
  }
  if (game.crystalState === 'active' && isEndless() && !game.nextWaveAt && game.spawnQueue.length === 0 && mobs.length === 0 && game.coreHp > 0 && !game.gameover) {
    endlessWaveCleared();
  }

  if (game.crystalState === 'active' && !isEndless() && game.spawnQueue.length === 0 && mobs.length === 0 && game.coreHp > 0) {
    game.crystalState = 'shattered';
    const diff = DIFFICULTIES[game.difficulty] || DIFFICULTIES.easy;
    for (const p of players.values()) p.gold += diff.reward;
    const bonus = [];
    [[CRYSTAL_POS.x - 1.5, -1.6], [CRYSTAL_POS.x - 2.4, 1.6], [CRYSTAL_POS.x - 0.8, 0.2]].forEach(([x, z]) => bonus.push(publicDrop(spawnLoot(rollLootDrop(diff.id, true), x, z))));
    broadcast({ type: 'crystal_shattered', difficulty: diff.id, label: diff.label, reward: diff.reward, bonusDrops: bonus, ...gameInfo() });
  }

  broadcast({ type: 'state', players: [...players.values()].map(publicPlayer), mobs: mobs.map(publicMob), ...lightGameInfo(), t: now });
}, TICK_MS);

// 每 15 秒 WebSocket 協議層 ping，讓通道/代理不會因閒置切斷連線；連續沒回應才斷線
setInterval(() => {
  for (const c of wss.clients) {
    if (c.isAlive === false) { try { c.terminate(); } catch {} continue; }
    c.isAlive = false;
    try { c.ping(); } catch {}
  }
}, 15000);
server.listen(PORT, () => console.log('voxel-coop crystal TD server listening on http://localhost:' + PORT));
