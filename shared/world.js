// 共用決定性體素世界：可擴建 3×3 地塊 + 邊緣怪物水晶（Node 伺服器與瀏覽器共用）
export const WORLD_SEED = 20261218;
export const TILE_SIZE = 2;       // 每塊地塊 = 3×3 方塊平台
export const FLOOR_Y = 2;         // 地塊頂面高度
export const WATER_Y = 0;
export const FLOOR_COST = 0;
export const START_GOLD = 250;

export const CORE_TILE = { gx: 0, gz: 0 };
export const CRYSTAL_TILE = { gx: 14, gz: 0 };
export const CORE_POS = { x: 0, y: FLOOR_Y, z: 0 };
export const CRYSTAL_POS = { x: CRYSTAL_TILE.gx * TILE_SIZE, y: FLOOR_Y, z: CRYSTAL_TILE.gz * TILE_SIZE };

// 擴建範圍
export const BUILD_BOUNDS = { gxMin: -8, gxMax: 18, gzMin: -10, gzMax: 10 };

export const DIFFICULTIES = {
  easy: { id: 'easy', label: '簡單', mobs: 10, reward: 150, hpScale: 1.0, types: ['slime'] },
  normal: { id: 'normal', label: '普通', mobs: 18, reward: 300, hpScale: 1.35, types: ['slime', 'goblin'] },
  hard: { id: 'hard', label: '困難', mobs: 26, reward: 500, hpScale: 1.8, types: ['slime', 'goblin', 'golem'] },
  endless: { id: 'endless', key: '0', label: '無盡', mobs: 12, reward: 110, hpScale: 1.0, types: ['slime', 'goblin', 'golem'] },
};

export const TOWER_DEFS = {
  mg: { key: 'mg', name: '機槍塔', cost: 100, range: 9, cooldown: 0.3, damage: 6 },
  ice: { key: 'ice', name: '寒冰塔', cost: 140, range: 8, cooldown: 0.9, damage: 4, slow: 0.45, slowTime: 2.5 },
  cannon: { key: 'cannon', name: '加農砲', cost: 190, range: 11, cooldown: 2.0, damage: 26, splash: 2.8 },
};

export const tkey = (gx, gz) => gx + ',' + gz;
export const parseKey = (k) => { const [gx, gz] = k.split(',').map(Number); return { gx, gz }; };

export function tileToWorld(gx, gz) { return { x: gx * TILE_SIZE, z: gz * TILE_SIZE }; }
export function worldToTile(x, z) { return { gx: Math.round(x / TILE_SIZE), gz: Math.round(z / TILE_SIZE) }; }

export function isPlayerIslandTile(gx, gz) { return gx >= -3 && gx <= 3 && gz >= -3 && gz <= 3; }
// 初始 7×7 玩家島（不可拆除）
export function isStarterPlayerTile(gx, gz) { return isPlayerIslandTile(gx, gz); }
export function isMonsterIslandTile(gx, gz) { return gx >= CRYSTAL_TILE.gx - 1 && gx <= CRYSTAL_TILE.gx + 1 && gz >= CRYSTAL_TILE.gz - 1 && gz <= CRYSTAL_TILE.gz + 1; }

// 玩家島 7×7 地塊 + 怪物島 3×3 地塊（中間隔 4 格海 gx 4..7）
export function createInitialTiles() {
  const playerTiles = new Set(), monsterTiles = new Set();
  for (let gx = -3; gx <= 3; gx++) for (let gz = -3; gz <= 3; gz++) playerTiles.add(tkey(gx, gz));
  for (let gx = CRYSTAL_TILE.gx - 1; gx <= CRYSTAL_TILE.gx + 1; gx++) for (let gz = CRYSTAL_TILE.gz - 1; gz <= CRYSTAL_TILE.gz + 1; gz++) monsterTiles.add(tkey(gx, gz));
  return { playerTiles, monsterTiles };
}

export function unionTiles(a, b) { const s = new Set(a); for (const k of b) s.add(k); return s; }

// 該世界座標所在地塊若存在 -> 2，否則水面 0
export function getTileHeight(x, z, tilesSet) {
  const { gx, gz } = worldToTile(x, z);
  return tilesSet && tilesSet.has(tkey(gx, gz)) ? FLOOR_Y : WATER_Y;
}

// 擴建：必須是海面、在範圍內、且與玩家島／已擴建地塊正交相鄰
export function canPlaceTile(gx, gz, playerTilesSet, monsterTilesSet) {
  if (!Number.isInteger(gx) || !Number.isInteger(gz)) return false;
  const b = BUILD_BOUNDS;
  if (gx < b.gxMin || gx > b.gxMax || gz < b.gzMin || gz > b.gzMax) return false;
  const k = tkey(gx, gz);
  if (playerTilesSet.has(k)) return false;
  if (monsterTilesSet && monsterTilesSet.has(k)) return false;
  return playerTilesSet.has(tkey(gx + 1, gz)) || playerTilesSet.has(tkey(gx - 1, gz))
    || playerTilesSet.has(tkey(gx, gz + 1)) || playerTilesSet.has(tkey(gx, gz - 1));
}

// 拆除：必須是玩家擴建的地板（非初始島、非怪物島），且上面沒有砲台
export function canRemoveTile(gx, gz, playerTiles, monsterTiles, towerTiles) {
  if (!Number.isInteger(gx) || !Number.isInteger(gz)) return false;
  const k = tkey(gx, gz);
  if (!playerTiles || !playerTiles.has(k)) return false;
  if (isStarterPlayerTile(gx, gz)) return false;
  if (monsterTiles && monsterTiles.has(k)) return false;
  if (towerTiles && towerTiles.has(k)) return false;
  return true;
}
export function towerTilesOf(towers) {
  const s = new Set();
  for (const t of towers || []) { const { gx, gz } = worldToTile(t.x, t.z); s.add(tkey(gx, gz)); }
  return s;
}

// BFS：從怪物水晶到玩家核心的最短地塊路徑，回傳世界座標中心陣列或 null
export function findPath(allTilesSet, monsterTiles = null, blockedTiles = null) {
  if (monsterTiles) allTilesSet = unionTiles(allTilesSet, monsterTiles);
  const blocked = blockedTiles || null;
  const start = tkey(CRYSTAL_TILE.gx, CRYSTAL_TILE.gz), goal = tkey(CORE_TILE.gx, CORE_TILE.gz);
  if (!allTilesSet.has(start) || !allTilesSet.has(goal)) return null;
  const prev = new Map([[start, null]]);
  const q = [start];
  while (q.length) {
    const cur = q.shift();
    if (cur === goal) break;
    const { gx, gz } = parseKey(cur);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nk = tkey(gx + dx, gz + dz);
      if (allTilesSet.has(nk) && !prev.has(nk) && !(blocked && blocked.has(nk) && nk !== start && nk !== goal)) { prev.set(nk, cur); q.push(nk); }
    }
  }
  if (!prev.has(goal)) return null;
  const out = [];
  for (let k = goal; k !== null; k = prev.get(k)) { const { gx, gz } = parseKey(k); out.push(tileToWorld(gx, gz)); }
  return out.reverse(); // 水晶 -> 核心
}

// 砲台：要在玩家地塊上、不在核心地塊、不與其他砲台重疊
export function canBuildTower(x, z, playerTilesSet, towers = []) {
  if (!Number.isInteger(x) || !Number.isInteger(z)) return false;
  const { gx, gz } = worldToTile(x, z);
  if (!playerTilesSet.has(tkey(gx, gz))) return false;
  if (gx === CORE_TILE.gx && gz === CORE_TILE.gz) return false;
  if (gx === CRYSTAL_TILE.gx && gz === CRYSTAL_TILE.gz) return false;
  for (const t of towers) if (Math.hypot(t.x - x, t.z - z) < TILE_SIZE * 0.9) return false;
  return true;
}

// ---------- 裝飾用花草（純視覺，無碰撞）----------
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const FLOWER_COLORS = [0xe53935, 0xffd600, 0xf48fb1, 0x4fc3f7];
export function getDecorations(seed = WORLD_SEED) {
  const rnd = mulberry32((seed ^ 0x5eed) >>> 0);
  const out = [];
  let guard = 0;
  while (out.length < 150 && guard++ < 8000) {
    const rad = 3.5 * TILE_SIZE - 0.3;
    const x = (rnd() * 2 - 1) * rad, z = (rnd() * 2 - 1) * rad;
    if (Math.hypot(x, z) < 2.2) continue;
    if (out.some((p) => Math.hypot(p.x - x, p.z - z) < 1.25)) continue;
    const flower = rnd() < 0.45;
    out.push({
      x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, y: FLOOR_Y,
      type: flower ? 'flower' : 'tuft',
      color: flower ? FLOWER_COLORS[Math.floor(rnd() * FLOWER_COLORS.length)] : 0x4caf3a,
      rot: rnd() * Math.PI, s: 0.8 + rnd() * 0.5,
    });
  }
  return out;
}

// ---------- 掉落物：四階稀有度 / 武器 / 抽獎 ----------
export const RARITIES = {
  1: { level: 1, name: '普通', color: '#f8fafc', hex: 0xf8fafc, dmgMult: 1.0, rateMult: 1.0 },
  2: { level: 2, name: '稀有', color: '#38bdf8', hex: 0x38bdf8, dmgMult: 1.45, rateMult: 1.15 },
  3: { level: 3, name: '史詩', color: '#c084fc', hex: 0xc084fc, dmgMult: 2.1, rateMult: 1.35 },
  4: { level: 4, name: '傳說', color: '#facc15', hex: 0xfacc15, dmgMult: 3.0, rateMult: 1.6 },
};
export const WEAPON_DEFS = {
  rifle: { type: 'rifle', slot: 'gun', name: '突擊步槍', baseDamage: 10, fireCd: 0.14, maxAmmo: 30, pellets: 1, spread: 0.015, headMult: 2.0 },
  shotgun: { type: 'shotgun', slot: 'gun', name: '霰彈槍', baseDamage: 7, fireCd: 0.62, maxAmmo: 8, pellets: 5, spread: 0.09, headMult: 1.6 },
  sniper: { type: 'sniper', slot: 'gun', name: '狙擊槍', baseDamage: 32, fireCd: 0.85, maxAmmo: 5, pellets: 1, spread: 0.002, headMult: 2.5 },
  blade: { type: 'blade', slot: 'melee', name: '體素光劍', baseDamage: 18, fireCd: 0.35, range: 4.2 },
};
export const LOOT_DROP_CHANCE = 0.55;
export const PICKUP_RADIUS = 2.3;
export const SOCKET_RANGE = 6.5;

// 各難度的等級權重 [Lv1, Lv2, Lv3, Lv4]
const LEVEL_WEIGHTS = {
  easy: [50, 35, 15, 0],
  normal: [10, 45, 35, 10],
  hard: [0, 30, 42, 28],
  high: [0, 0, 55, 45],
};
let lootSeq = 1;
export function makeLootItem(kind, level, weaponType) {
  const r = RARITIES[level] || RARITIES[1];
  const id = 'it' + (lootSeq++) + '_' + Math.floor(Math.random() * 1e6).toString(36);
  if (kind === 'tower_core') {
    return { id, kind: 'tower_core', level: r.level, name: r.name + '砲台核心 Lv' + r.level, dmgMult: r.dmgMult, rateMult: r.rateMult };
  }
  const def = WEAPON_DEFS[weaponType] || WEAPON_DEFS.rifle;
  return {
    id, kind: 'weapon', weaponType: def.type, slot: def.slot, level: r.level,
    name: r.name + def.name + ' Lv' + r.level, damage: Math.round(def.baseDamage * r.dmgMult),
    fireCd: def.fireCd, maxAmmo: def.maxAmmo || 0,
  };
}
export function rollLootDrop(difficulty, guaranteedHigh = false) {
  const wts = guaranteedHigh ? LEVEL_WEIGHTS.high : (LEVEL_WEIGHTS[difficulty] || LEVEL_WEIGHTS.easy);
  const total = wts.reduce((a, b) => a + b, 0);
  let x = Math.random() * total, level = 1;
  for (let i = 0; i < 4; i++) { x -= wts[i]; if (x < 0) { level = i + 1; break; } }
  if (Math.random() < 0.45) return makeLootItem('tower_core', level);
  const guns = ['rifle', 'shotgun', 'sniper', 'blade'];
  return makeLootItem('weapon', level, guns[Math.floor(Math.random() * guns.length)]);
}

// 砲台越蓋越貴：同一類型每多一座 ×1.35，四捨五入到 10 的倍數
export function getTowerCost(type, towers) {
  const def = TOWER_DEFS[type];
  if (!def) return Infinity;
  let count = 0;
  if (towers) {
    const list = Array.isArray(towers) ? towers : (typeof towers.values === 'function' ? towers.values() : towers);
    for (const t of list) if (t && t.type === type) count++;
  }
  return Math.round((def.cost * Math.pow(1.35, count)) / 10) * 10;
}
