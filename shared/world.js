// 共用決定性體素世界：可擴建 3×3 地塊 + 邊緣怪物水晶（Node 伺服器與瀏覽器共用）
export const WORLD_SEED = 20261218;
export const TILE_SIZE = 2;       // 每塊地塊 = 3×3 方塊平台
export const FLOOR_Y = 2;         // 地塊頂面高度
export const WATER_Y = 0;
export const FLOOR_COST = 0;
export const START_GOLD = 250;

export const CORE_TILE = { gx: 0, gz: 0 };
// 最多 4 個方向的怪物島：第 1 座開局就在東方，第 30 / 60 / 90 波依序在北、西、南出現
export const MONSTER_ISLANDS = [
  { id: 0, dir: 'east',  label: '東方', tile: { gx: 14, gz: 0 },  pos: { x: 14 * TILE_SIZE, y: FLOOR_Y, z: 0 },  unlockWave: 0 },
  { id: 1, dir: 'north', label: '北方', tile: { gx: 0, gz: -14 }, pos: { x: 0, y: FLOOR_Y, z: -14 * TILE_SIZE }, unlockWave: 30 },
  { id: 2, dir: 'west',  label: '西方', tile: { gx: -14, gz: 0 }, pos: { x: -14 * TILE_SIZE, y: FLOOR_Y, z: 0 }, unlockWave: 60 },
  { id: 3, dir: 'south', label: '南方', tile: { gx: 0, gz: 14 },  pos: { x: 0, y: FLOOR_Y, z: 14 * TILE_SIZE },  unlockWave: 90 },
];
export const CRYSTAL_TILE = MONSTER_ISLANDS[0].tile;
export const CORE_POS = { x: 0, y: FLOOR_Y, z: 0 };
export const CRYSTAL_POS = MONSTER_ISLANDS[0].pos;

// 擴建範圍（四方向對稱，涵蓋東西南北 4 座怪物島）
export const BUILD_BOUNDS = { gxMin: -18, gxMax: 18, gzMin: -18, gzMax: 18 };

export const DIFFICULTIES = {
  easy: { id: 'easy', label: '簡單', mobs: 10, reward: 150, hpScale: 1.0, types: ['slime'] },
  normal: { id: 'normal', label: '普通', mobs: 18, reward: 300, hpScale: 1.35, types: ['slime', 'goblin'] },
  hard: { id: 'hard', label: '困難', mobs: 26, reward: 500, hpScale: 1.8, types: ['slime', 'goblin', 'golem'] },
  endless: { id: 'endless', key: '0', label: '無盡', mobs: 12, reward: 110, hpScale: 1.0, types: ['slime', 'goblin', 'golem'] },
};

export const TOWER_DEFS = {
  mg: { key: 'mg', name: '機槍塔', icon: 'turret', cost: 100, range: 9, cooldown: 0.3, damage: 6, desc: '高速單體連射，穩定壓制小怪' },
  ice: { key: 'ice', name: '寒冰塔', icon: 'frost', cost: 140, range: 8, cooldown: 0.9, damage: 4, slow: 0.45, slowTime: 2.5, desc: '冰霜光束減速敵人，爭取輸出時間' },
  cannon: { key: 'cannon', name: '加農砲', icon: 'cannon', cost: 190, range: 11, cooldown: 2.0, damage: 26, splash: 2.8, desc: '遠程重砲範圍爆炸，清怪群利器' },
  barracks: { key: 'barracks', name: '士兵塔', icon: 'barracks', cost: 150, range: 6.5, cooldown: 8.0, damage: 12, soldierHp: 70, soldierAtkCd: 0.85, soldierCount: 2, desc: '士兵固定駐守在旁邊一格陸地擋怪，敵人要先打倒士兵才能通過（Lv5 起 3 名）' },
  spikes: { key: 'spikes', name: '地刺', icon: 'spikes', cost: 90, range: 1.65, cooldown: 0.9, damage: 11, walkable: true, desc: '可放於怪物路徑上不擋路，持續刺傷經過敵人' },
  player_tower: { key: 'player_tower', name: '玩家塔', icon: 'player_tower', cost: 0, range: 9.5, cooldown: 0.65, damage: 12, free: true, limitPerPlayer: 1, desc: '免費全能光束塔（限 1 座，自由拆放與遷移，吃科技樹）' },
};
export const LOADOUT_TOWERS = ['mg', 'ice', 'cannon', 'barracks', 'spikes'];
export const DEFAULT_LOADOUT = ['mg', 'ice'];
export const PLAYER_TOWER_TYPE = 'player_tower';
export function normalizeLoadout(list) {
  const out = [];
  if (Array.isArray(list)) {
    for (const k of list) {
      if (typeof k === 'string' && LOADOUT_TOWERS.includes(k) && !out.includes(k)) {
        out.push(k);
        if (out.length === 2) break;
      }
    }
  }
  for (const k of DEFAULT_LOADOUT) {
    if (out.length >= 2) break;
    if (!out.includes(k)) out.push(k);
  }
  for (const k of LOADOUT_TOWERS) {
    if (out.length >= 2) break;
    if (!out.includes(k)) out.push(k);
  }
  return out;
}

export const tkey = (gx, gz) => gx + ',' + gz;
export const parseKey = (k) => { const [gx, gz] = k.split(',').map(Number); return { gx, gz }; };

export function tileToWorld(gx, gz) { return { x: gx * TILE_SIZE, z: gz * TILE_SIZE }; }
export function worldToTile(x, z) { return { gx: Math.round(x / TILE_SIZE), gz: Math.round(z / TILE_SIZE) }; }

export function isPlayerIslandTile(gx, gz) { return gx >= -3 && gx <= 3 && gz >= -3 && gz <= 3; }
// 初始 7×7 玩家島（不可拆除）
export function isStarterPlayerTile(gx, gz) { return isPlayerIslandTile(gx, gz); }
export function islandTilesOf(island) {
  const out = [];
  for (let gx = island.tile.gx - 1; gx <= island.tile.gx + 1; gx++) {
    for (let gz = island.tile.gz - 1; gz <= island.tile.gz + 1; gz++) out.push(tkey(gx, gz));
  }
  return out;
}
export function monsterTilesForCount(count = 1) {
  const n = Math.max(1, Math.min(MONSTER_ISLANDS.length, count || 1));
  const s = new Set();
  for (let i = 0; i < n; i++) for (const k of islandTilesOf(MONSTER_ISLANDS[i])) s.add(k);
  return s;
}
export function isAnyMonsterCrystalTile(gx, gz, count = MONSTER_ISLANDS.length) {
  const n = Math.max(1, Math.min(MONSTER_ISLANDS.length, count || 1));
  for (let i = 0; i < n; i++) {
    if (gx === MONSTER_ISLANDS[i].tile.gx && gz === MONSTER_ISLANDS[i].tile.gz) return true;
  }
  return false;
}
export function isMonsterIslandTile(gx, gz, count = MONSTER_ISLANDS.length) {
  const n = Math.max(1, Math.min(MONSTER_ISLANDS.length, count || 1));
  for (let i = 0; i < n; i++) {
    const t = MONSTER_ISLANDS[i].tile;
    if (gx >= t.gx - 1 && gx <= t.gx + 1 && gz >= t.gz - 1 && gz <= t.gz + 1) return true;
  }
  return false;
}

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
// 只含會阻擋尋路的砲台（排除地刺等 walkable 陷阱）
export function blockingTowerTilesOf(towers) {
  const s = new Set();
  for (const t of towers || []) {
    if (TOWER_DEFS[t.type] && TOWER_DEFS[t.type].walkable) continue;
    const { gx, gz } = worldToTile(t.x, t.z);
    s.add(tkey(gx, gz));
  }
  return s;
}

// BFS：從指定怪物水晶到玩家核心的最短地塊路徑，回傳世界座標中心陣列或 null
export function findPathFrom(startTile, allTilesSet, monsterTiles = null, blockedTiles = null) {
  if (monsterTiles) allTilesSet = unionTiles(allTilesSet, monsterTiles);
  const blocked = blockedTiles || null;
  const start = tkey(startTile.gx, startTile.gz), goal = tkey(CORE_TILE.gx, CORE_TILE.gz);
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

export function findPath(allTilesSet, monsterTiles = null, blockedTiles = null) {
  return findPathFrom(CRYSTAL_TILE, allTilesSet, monsterTiles, blockedTiles);
}

// 砲台：要在玩家地塊上、不在核心地塊、不與其他砲台重疊
export function canBuildTower(x, z, playerTilesSet, towers = []) {
  if (!Number.isInteger(x) || !Number.isInteger(z)) return false;
  const { gx, gz } = worldToTile(x, z);
  if (!playerTilesSet.has(tkey(gx, gz))) return false;
  if (gx === CORE_TILE.gx && gz === CORE_TILE.gz) return false;
  if (isAnyMonsterCrystalTile(gx, gz)) return false;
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
  5: { level: 5, name: '神話', color: '#ff7043', hex: 0xff7043, dmgMult: 3.8, rateMult: 1.8 },
};
export const WEAPON_DEFS = {
  rifle: { type: 'rifle', slot: 'gun', name: '突擊步槍', baseDamage: 10, fireCd: 0.14, maxAmmo: 30, pellets: 1, spread: 0.015, headMult: 2.0 },
  shotgun: { type: 'shotgun', slot: 'gun', name: '霰彈槍', baseDamage: 7, fireCd: 0.62, maxAmmo: 8, pellets: 5, spread: 0.09, headMult: 1.6 },
  sniper: { type: 'sniper', slot: 'gun', name: '狙擊槍', baseDamage: 32, fireCd: 0.85, maxAmmo: 5, pellets: 1, spread: 0.002, headMult: 2.5 },
  blade: { type: 'blade', slot: 'melee', name: '體素光劍', baseDamage: 18, fireCd: 0.35, range: 4.2 },
};
export const LOOT_DROP_CHANCE = 0.27; // 普通怪掉落率（原 0.55，調降約一半）
export const PICKUP_RADIUS = 4.5; // 自動拾取半徑（原 2.3）
export const SOCKET_RANGE = 6.5;

// 各難度的等級權重 [Lv1, Lv2, Lv3, Lv4]
const LEVEL_WEIGHTS = {
  easy: [50, 35, 15, 0],
  normal: [10, 45, 35, 10],
  hard: [0, 30, 42, 28],
  high: [0, 0, 55, 45],
};
let lootSeq = 1;
const newItemId = () => 'it' + (lootSeq++) + '_' + Math.floor(Math.random() * 1e6).toString(36);

// ---------- 防禦塔等級（鎚子升級）----------
export const TOWER_MAX_LEVEL = 10;
export const HAMMER_NAME = '強化鎚';
// 每升 1 級：傷害 +28%、射速 +8%、射程 +6%
export function towerLevelMult(level) {
  const l = Math.max(1, Math.min(TOWER_MAX_LEVEL, level || 1)) - 1;
  return { dmg: 1 + 0.28 * l, rate: 1 + 0.08 * l, range: 1 + 0.06 * l };
}

// ---------- 元素屬性核心（原「砲台核心」改成屬性）----------
export const ATTRIBUTES = {
  fire: { id: 'fire', name: '火焰屬性', icon: '🔥', color: '#ff5722', hex: 0xff5722, desc: '點燃敵人，持續燃燒 3 秒' },
  ice: { id: 'ice', name: '寒冰屬性', icon: '❄️', color: '#40c4ff', hex: 0x40c4ff, desc: '冰凍敵人，減速 2.5 秒' },
  lightning: { id: 'lightning', name: '雷電屬性', icon: '⚡', color: '#e040fb', hex: 0xe040fb, desc: '電擊連鎖附近 2 隻敵人' },
  poison: { id: 'poison', name: '劇毒屬性', icon: '☠️', color: '#76ff03', hex: 0x76ff03, desc: '中毒持續扣血，並讓敵人多受 15% 傷害' },
};
export const ATTRIBUTE_IDS = ['fire', 'ice', 'lightning', 'poison'];
// 純屬性：沒有等級，固定效果
export const ATTRIBUTE_TAGS = { fire: '燃燒', ice: '減速', lightning: '連鎖', poison: '劇毒+易傷' };
export function attributePower() { return 1; } // 舊介面保留：純屬性不再有等級倍率
export function attrLabel(it) {
  if (!it) return '';
  const a = ATTRIBUTES[it.element || it.attribute] || ATTRIBUTES.fire;
  return a.icon + ' ' + a.name;
}

export function makeLootItem(kind, level, weaponType, element) {
  const id = newItemId();
  if (kind === 'hammer') return { id, kind: 'hammer', level: 1, name: HAMMER_NAME };
  if (kind === 'attribute' || kind === 'tower_core') {
    const el = ATTRIBUTE_IDS.includes(element) ? element : ATTRIBUTE_IDS[Math.floor(Math.random() * 4)];
    const a = ATTRIBUTES[el];
    return { id, kind: 'attribute', element: el, name: a.icon + ' ' + a.name };
  }
  const r = RARITIES[level] || RARITIES[1];
  const def = WEAPON_DEFS[weaponType] || WEAPON_DEFS.rifle;
  return {
    id, kind: 'weapon', weaponType: def.type, slot: def.slot, level: r.level,
    name: r.name + def.name + ' Lv' + r.level, damage: Math.round(def.baseDamage * r.dmgMult),
    fireCd: def.fireCd, maxAmmo: def.maxAmmo || 0,
  };
}
// 舊存檔相容：tower_core -> attribute；舊的帶 level（Lv1–5）屬性 -> 純屬性（拿掉 level）
export function normalizeItem(it) {
  if (!it || typeof it !== 'object') return null;
  if (it.kind === 'tower_core' || it.kind === 'attribute') {
    let el = it.element || it.attribute;
    if (!ATTRIBUTES[el]) {
      el = ATTRIBUTE_IDS.find((k) => typeof it.name === 'string' && it.name.includes(ATTRIBUTES[k].name)) || 'fire';
    }
    const a = ATTRIBUTES[el];
    return { id: it.id || newItemId(), kind: 'attribute', element: el, name: a.icon + ' ' + a.name };
  }
  return it;
}
function rollLevel(wts) {
  const total = wts.reduce((a, b) => a + b, 0);
  let x = Math.random() * total, level = 1;
  for (let i = 0; i < wts.length; i++) { x -= wts[i]; if (x < 0) { level = i + 1; break; } }
  return level;
}
// 掉落：約 22% 強化鎚、35% 屬性核心、其餘武器
export const HAMMER_DROP_SHARE = 0.22;
export const ATTR_DROP_SHARE = 0.35;
export function rollLootDrop(difficulty, guaranteedHigh = false) {
  const wts = guaranteedHigh ? LEVEL_WEIGHTS.high : (LEVEL_WEIGHTS[difficulty] || LEVEL_WEIGHTS.easy);
  const x = Math.random();
  if (!guaranteedHigh && x < HAMMER_DROP_SHARE) return makeLootItem('hammer', 1);
  let level = rollLevel(wts);
  if (x < HAMMER_DROP_SHARE + ATTR_DROP_SHARE || (guaranteedHigh && Math.random() < 0.45)) {
    if (Math.random() < 0.08) level = Math.min(5, level + 1);
    return makeLootItem('attribute', level);
  }
  const guns = ['rifle', 'shotgun', 'sniper', 'blade'];
  return makeLootItem('weapon', Math.min(4, level), guns[Math.floor(Math.random() * guns.length)]);
}

// ---------- 賣出價格 ----------
export const SELL_PRICES = { 1: 25, 2: 50, 3: 90, 4: 150, 5: 240 };
export const HAMMER_SELL_PRICE = 40;
export const ATTRIBUTE_SELL_PRICE = 60;
export function sellPrice(it) {
  if (!it) return 0;
  if (it.kind === 'hammer') return HAMMER_SELL_PRICE;
  if (it.kind === 'attribute' || it.kind === 'tower_core') return ATTRIBUTE_SELL_PRICE;
  return SELL_PRICES[it.level] || SELL_PRICES[1];
}

// 砲台越蓋越貴：同一類型每多一座 ×1.35，四捨五入到 10 的倍數；最高 800G
export const TOWER_MAX_COST = 800;
export function getTowerCost(type, towers) {
  const def = TOWER_DEFS[type];
  if (!def) return Infinity;
  if (def.free || def.cost === 0) return 0;
  let count = 0;
  if (towers) {
    const list = Array.isArray(towers) ? towers : (typeof towers.values === 'function' ? towers.values() : towers);
    for (const t of list) if (t && t.type === type) count++;
  }
  return Math.min(TOWER_MAX_COST, Math.round((def.cost * Math.pow(1.35, count)) / 10) * 10);
}

// ---------- 每 10 波元素領主 Boss ----------
export const BOSS_DEFS = {
  boss_lava: { kind: 'boss_lava', name: '熔岩巨像', icon: '🔥', color: '#ff5722', hex: 0xff5722, skill: '熔岩震地', skillTag: '震地癱瘓砲台' },
  boss_frost: { kind: 'boss_frost', name: '極寒領主', icon: '❄️', color: '#40c4ff', hex: 0x40c4ff, skill: '寒霜光環', skillTag: '減速砲台・半血護盾' },
  boss_void: { kind: 'boss_void', name: '虛空召喚師', icon: '🟣', color: '#c084fc', hex: 0xa855f7, skill: '虛空裂隙', skillTag: '召喚哥布林' },
};
export const BOSS_KINDS = ['boss_lava', 'boss_frost', 'boss_void'];
export const isBossKind = (k) => BOSS_KINDS.includes(k);
export function bossForWave(w) {
  if (!w || w % 10 !== 0) return null;
  const cycleIdx = Math.floor(w / 10 - 1) % 3;
  const tier = Math.floor((w - 1) / 30) + 1;
  return { kind: BOSS_KINDS[cycleIdx], cycleIdx, tier };
}

// ---------- 鑽石經濟（賣掉武器 → 鑽石；屬性 / 強化鎚仍賣金幣）----------
export const WEAPON_DIAMOND_PRICES = { 1: 5, 2: 12, 3: 25, 4: 45, 5: 80 };
export const isWeaponItem = (it) => !!it && it.kind === 'weapon';
export function sellDiamondPrice(it) {
  if (!isWeaponItem(it)) return 0;
  return WEAPON_DIAMOND_PRICES[it.level] || WEAPON_DIAMOND_PRICES[1];
}

// ---------- 角色科技樹（永久，遊戲外大廳升級）----------
// cost(lv) = base + lv*step，lv 為目前等級
export const TECH_NODES = {
  atk: { id: 'atk', group: 'player', name: '火力強化', icon: '⚔️', max: 10, base: 15, step: 15, per: 0.06, desc: '槍械與近戰傷害 +6% / 級' },
  hp: { id: 'hp', group: 'player', name: '體魄強化', icon: '❤️', max: 10, base: 15, step: 15, per: 15, desc: '最大生命 +15 / 級' },
  spd: { id: 'spd', group: 'player', name: '迅捷步伐', icon: '👟', max: 5, base: 20, step: 20, per: 0.04, desc: '移動速度 +4% / 級' },
  gold: { id: 'gold', group: 'player', name: '初始資金', icon: '🪙', max: 5, base: 20, step: 20, per: 40, desc: '開局金幣 +40G / 級' },
  luck: { id: 'luck', group: 'player', name: '幸運尋寶', icon: '🍀', max: 5, base: 25, step: 25, per: 0.10, desc: '掉落與強化鎚機率 +10% / 級' },
  pt_dmg: { id: 'pt_dmg', group: 'ptower', name: '光束威力', icon: '⚡', max: 10, base: 15, step: 15, per: 0.12, desc: '玩家塔傷害 +12% / 級' },
  pt_spd: { id: 'pt_spd', group: 'ptower', name: '超頻射速', icon: '⏩', max: 8, base: 15, step: 15, per: 0.08, desc: '玩家塔攻速 +8% / 級' },
  pt_rng: { id: 'pt_rng', group: 'ptower', name: '遠距鎖定', icon: '🎯', max: 5, base: 20, step: 20, per: 0.8, desc: '玩家塔射程 +0.8 格 / 級' },
  pt_spl: { id: 'pt_spl', group: 'ptower', name: '能量濺射', icon: '💥', max: 5, base: 25, step: 25, per: 0.15, desc: '玩家塔命中濺射周圍敵人（15%×等級）' },
};
export const PLAYER_TECH_IDS = ['atk', 'hp', 'spd', 'gold', 'luck'];
export const PTOWER_TECH_IDS = ['pt_dmg', 'pt_spd', 'pt_rng', 'pt_spl'];
export const TECH_IDS = [...PLAYER_TECH_IDS, ...PTOWER_TECH_IDS];
export function techLevel(tree, id) {
  const n = TECH_NODES[id]; if (!n) return 0;
  const v = tree && typeof tree === 'object' ? Number(tree[id]) : 0;
  return Math.max(0, Math.min(n.max, Math.floor(v) || 0));
}
export function techCost(id, lv) { const n = TECH_NODES[id]; return n ? n.base + lv * n.step : Infinity; }
export function techBonuses(tree) {
  const L = (id) => techLevel(tree, id);
  return {
    dmgMult: 1 + TECH_NODES.atk.per * L('atk'),
    maxHp: 100 + TECH_NODES.hp.per * L('hp'),
    speedMult: 1 + TECH_NODES.spd.per * L('spd'),
    startGold: START_GOLD + TECH_NODES.gold.per * L('gold'),
    luckMult: 1 + TECH_NODES.luck.per * L('luck'),
    ptDmgMult: 1 + TECH_NODES.pt_dmg.per * L('pt_dmg'),
    ptRateMult: 1 + TECH_NODES.pt_spd.per * L('pt_spd'),
    ptRangeAdd: TECH_NODES.pt_rng.per * L('pt_rng'),
    ptSplashRatio: TECH_NODES.pt_spl.per * L('pt_spl'),
    ptSplashLv: L('pt_spl'),
  };
}
export function playerTowerStats(level, tree) {
  const def = TOWER_DEFS.player_tower;
  const lm = towerLevelMult(level || 1);
  const b = techBonuses(tree);
  return {
    damage: Math.round(def.damage * lm.dmg * b.ptDmgMult),
    cooldown: def.cooldown / (lm.rate * b.ptRateMult),
    range: def.range * lm.range + b.ptRangeAdd,
    splashRatio: b.ptSplashRatio,
    splashRadius: b.ptSplashLv > 0 ? 2.4 + 0.25 * b.ptSplashLv : 0,
  };
}

// ---------- 造型商店 ----------
export const SKINS = {
  default: { id: 'default', name: '探險家', cost: 0, desc: '預設藍色探險服' },
  gold_knight: { id: 'gold_knight', name: '黃金騎士', cost: 35, desc: '金色盔甲＋金色頭盔冠飾' },
  shadow_ninja: { id: 'shadow_ninja', name: '暗影忍者', cost: 45, desc: '黑紅忍者服＋紅色頭帶飄帶＋發光紅眼' },
  cyber_neon: { id: 'cyber_neon', name: '霓虹賽博', cost: 60, desc: '深紫裝甲＋發光青色護目鏡＋霓虹肩甲' },
  flame_mage: { id: 'flame_mage', name: '火焰法師', cost: 75, desc: '暗紅法袍＋尖頂法師帽＋橘紅發光符文' },
  frost_lord: { id: 'frost_lord', name: '冰霜領主', cost: 90, desc: '冰藍水晶甲＋漂浮寒冰王冠' },
  royal_mecha: { id: 'royal_mecha', name: '皇家機甲', cost: 120, desc: '白金機甲＋發光天線＋背部推進器' },
};
export const SKIN_IDS = Object.keys(SKINS);
export const validSkin = (id) => (typeof id === 'string' && SKINS[id] ? id : 'default');
export function normalizeOwnedSkins(list) {
  const out = ['default'];
  if (Array.isArray(list)) for (const s of list) if (typeof s === 'string' && SKINS[s] && !out.includes(s)) out.push(s);
  return out;
}
