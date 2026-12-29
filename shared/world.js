// 共用決定性體素世界：可擴建 3×3 地塊 + 邊緣怪物水晶（Node 伺服器與瀏覽器共用）
import { TOWER_CATEGORIES, TOWER_CATEGORY_ORDER, TOWER_CATEGORY_MAP, getTowerCategory } from './plant-cores.js';
export { TOWER_CATEGORIES, TOWER_CATEGORY_ORDER, TOWER_CATEGORY_MAP, getTowerCategory };
import {
  RACE_ORDER, MONSTER_RACES, RACIAL_BIOMES, RACIAL_BIOME_IDS, RACIAL_MOBS, RACIAL_MOB_KEYS, RACIAL_BOSS_KEYS, RACE_REGULAR_MOBS,
  isRacialMobKind, isRacialBossKind, getRacialMob, getRaceDef, getBiomeDef, getRaceForBiome,
  pickRacialMobForWave, buildRacialWaveQueue, MISSION_ROTATION_MS, MISSION_AFFIXES, MISSION_AFFIX_IDS, generateMissionBoard,
  generateIslandLayout, ISLAND_ARCHETYPES, ISLAND_ARCHETYPE_IDS,
} from './racial-mobs.js';
export {
  RACE_ORDER, MONSTER_RACES, RACIAL_BIOMES, RACIAL_BIOME_IDS, RACIAL_MOBS, RACIAL_MOB_KEYS, RACIAL_BOSS_KEYS, RACE_REGULAR_MOBS,
  isRacialMobKind, isRacialBossKind, getRacialMob, getRaceDef, getBiomeDef, getRaceForBiome,
  pickRacialMobForWave, buildRacialWaveQueue, MISSION_ROTATION_MS, MISSION_AFFIXES, MISSION_AFFIX_IDS, generateMissionBoard,
  generateIslandLayout, ISLAND_ARCHETYPES, ISLAND_ARCHETYPE_IDS,
};
export const WORLD_SEED = 20261218;
export const TILE_SIZE = 2;       // 每塊地塊 = 3×3 方塊平台
export const FLOOR_Y = 2;         // 地塊頂面高度
export const WATER_Y = 0;
export const HIGHLAND_BONUS_Y = 1.4;       // 高地平台額外高度
export const HIGHLAND_RANGE_BONUS = 0.25;  // 高地架塔射程 +25%
export const FLYING_MOB_Y = FLOOR_Y + 3.2; // 飛行怪物巡航高度
export const SKY_CANNON_ANTI_AIR_MULT = 1.35; // 天空砲對飛行怪 +35% 傷害
export const MOUNT_AIR_COMBAT_MULT = 1.30;    // 騎乘飛行坐騎空戰對飛行怪 +30% 傷害
export const FLOOR_COST = 0;
export const FLOOR_START_QUOTA = 1;      // 開局免費地板建材配額
export const FLOOR_WAVE_BONUS = 0;        // 每波不自動補充地板，地板建材改由每波三選一卡片選擇獲得
export const FLOOR_ORE_BONUS = 4;         // 擊破隨機金礦石額外掉落地板建材
export const FLOOR_AIRDROP_BONUS = 5;     // 開啟空投補給箱額外附贈地板建材
export const FLOOR_MAX_QUOTA = 120;       // 地板建材上限
export const BASE_TOWERS_PER_PLAYER = 5;  // 開局每名玩家基礎防禦塔上限（1人=5座、2人=10座，可再靠三選一卡片擴編）
export const MAX_TOWERS = 5;              // 單人開局預設上限（相容舊引用，實際全隊上限由伺服器依人數與擴編計算）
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

// 🎲 每局開局怪物水晶隨機位置：MONSTER_ISLANDS 內容會被伺服器／客戶端同步改寫（物件本身不變，CRYSTAL_TILE/CRYSTAL_POS 會跟著變）
export const MONSTER_ISLAND_DEFAULTS = MONSTER_ISLANDS.map((m) => ({ id: m.id, dir: m.dir, label: m.label, gx: m.tile.gx, gz: m.tile.gz }));
export const CRYSTAL_SAFE_DIST = 12; // 怪物水晶與主堡核心的最小距離（格，歐氏距離）
export function monsterIslandDirLabel(gx, gz) {
  const ns = gz < 0 ? '北' : gz > 0 ? '南' : '';
  const ew = gx > 0 ? '東' : gx < 0 ? '西' : '';
  const d = (Math.abs(gx) >= Math.abs(gz) * 2 ? ew : Math.abs(gz) >= Math.abs(gx) * 2 ? ns : ns + ew) || '東';
  return { dir: d, label: d + '方' };
}
export function setMonsterIslandPositions(list) {
  if (!Array.isArray(list)) return false;
  let changed = false;
  for (const it of list) {
    if (!it || !Number.isInteger(it.id) || !MONSTER_ISLANDS[it.id]) continue;
    const gx = Number.isInteger(it.gx) ? it.gx : Math.round(Number(it.x) / TILE_SIZE);
    const gz = Number.isInteger(it.gz) ? it.gz : Math.round(Number(it.z) / TILE_SIZE);
    if (!Number.isInteger(gx) || !Number.isInteger(gz)) continue;
    const isl = MONSTER_ISLANDS[it.id];
    if (isl.tile.gx !== gx || isl.tile.gz !== gz) changed = true;
    isl.tile.gx = gx; isl.tile.gz = gz;
    isl.pos.x = gx * TILE_SIZE; isl.pos.z = gz * TILE_SIZE;
    const dl = monsterIslandDirLabel(gx, gz);
    isl.dir = dl.dir; isl.label = dl.label;
  }
  return changed;
}
export function resetMonsterIslandPositions() {
  return setMonsterIslandPositions(MONSTER_ISLAND_DEFAULTS);
}

// 擴建範圍（四方向對稱，涵蓋東西南北 4 座怪物島）
export const BUILD_BOUNDS = { gxMin: -18, gxMax: 18, gzMin: -18, gzMax: 18 };

export const DIFFICULTIES = {
  easy: { id: 'easy', label: '簡單', mobs: 10, reward: 150, hpScale: 1.0, types: ['slime'] },
  normal: { id: 'normal', label: '普通', mobs: 18, reward: 300, hpScale: 1.35, types: ['slime', 'goblin'] },
  hard: { id: 'hard', label: '困難', mobs: 26, reward: 500, hpScale: 1.8, types: ['slime', 'goblin', 'golem'] },
  endless: { id: 'endless', key: '0', label: '無盡', mobs: 12, reward: 110, hpScale: 1.0, types: ['slime', 'goblin', 'golem'] },
};

export const TOWER_DEFS = {
  mg: { key: 'mg', name: '機槍塔', category: 'offense', icon: 'turret', cost: 100, range: 9, cooldown: 0.3, damage: 6, desc: '高速單體連射，穩定壓制小怪' },
  ice: { key: 'ice', name: '寒冰塔', category: 'support', icon: 'frost', cost: 140, range: 8, cooldown: 0.9, damage: 5.5, slow: 0.45, slowTime: 2.5, desc: '冰霜光束減速敵人，爭取輸出時間；被寒冰減速或凍結的敵人受到所有傷害 +25%' },
  cannon: { key: 'cannon', name: '加農砲', category: 'offense', icon: 'cannon', cost: 190, range: 11, cooldown: 2.0, damage: 32, splash: 2.8, desc: '遠程重砲範圍爆炸，清怪群利器' },
  barracks: { key: 'barracks', name: '英雄塔', category: 'defense', icon: 'barracks', cost: 150, range: 8.5, cooldown: 8.0, damage: 12, soldierHp: 70, soldierAtkCd: 0.85, soldierCount: 1, desc: '召喚 1 位強力英雄駐守集結點：可自由插旗移動集結點（射程 8.5 格內），英雄會主動迎擊集結點周圍的地面怪並同時攔截最多 3 隻；每 6 秒施放「英勇重斬」（2.6 格 1.8× 範圍傷害＋短暫減速）；陣亡後於集結點重生' },
  spikes: { key: 'spikes', name: '地刺', category: 'defense', icon: 'spikes', cost: 90, range: 1.65, cooldown: 0.9, damage: 11, walkable: true, desc: '可放於怪物路徑上不擋路，持續刺傷經過敵人' },
  sniper: { key: 'sniper', name: '狙擊雷射塔', category: 'offense', icon: 'sniperTower', cost: 240, range: 15, cooldown: 2.2, damage: 70, critChance: 0.3, critDmg: 0.5, bossBonus: 0.25, desc: '超長射程高傷穿透雷射，優先瞄準最高血量的敵人，天生 30% 暴擊，對 Boss 額外 +25% 傷害（通關平原解鎖）' },
  aura: { key: 'aura', name: '光環輔助塔', category: 'support', icon: 'auraTower', cost: 220, range: 5.5, cooldown: 1.0, damage: 0, support: true, auraRate: 0.22, auraCrit: 0.10, auraCritDmg: 0.25, desc: '不直接攻擊，為半徑內友方防禦塔提升攻速、暴擊率與暴擊傷害（多座疊加遞減；通關冰原解鎖）' },
  tesla: { key: 'tesla', name: '磁暴雷電塔', category: 'offense', icon: 'teslaTower', cost: 260, range: 7.5, cooldown: 1.1, damage: 19.5, chainJumps: 3, chainRatio: 0.72, paralyze: 0.6, desc: '高壓電弧天生彈跳連鎖 3 名敵人並麻痺減速 0.6 秒（通關地獄解鎖）' },
  sky_cannon: { key: 'sky_cannon', name: '天空砲', category: 'offense', icon: 'skyCannonTower', cost: 260, range: 999, globalRange: true, cooldown: 2.4, damage: 42, splash: 3.4, desc: '全地圖高空軌道砲擊，砲彈自天際垂直轟落造成大範圍高傷爆炸（對飛行怪 +35% 傷害；砲彈依距離有 0.35～2 秒飛行時間）' },
  flamethrower: { key: 'flamethrower', name: '噴火槍', category: 'offense', icon: 'flameTower', cost: 170, range: 6.8, cooldown: 0.28, damage: 7, burnDmg: 3, burnDur: 3.0, coneAngle: 0.52, desc: '近距扇形連續噴射烈焰，灼燒範圍內所有敵人並附加持續燃燒傷害' },
  charm: { key: 'charm', name: '迷惑塔', category: 'support', icon: 'charmTower', cost: 190, range: 9.5, cooldown: 2.8, damage: 8, charmDur: 4.5, desc: '發射心靈光束魅惑普通敵人，被魅惑的敵人會轉身沿路徑往前迎向來襲的怪，撞上後停下當肉盾，擋住後面的怪並迫使牠們停下來攻擊它（最多擋 3 隻普通怪，不擋 Boss）；對 Boss 改為 3 倍精神傷害與減速；魅惑結束後 6 秒內免疫魅惑' },
  miner: { key: 'miner', name: '挖礦塔', category: 'economy', icon: 'minerTower', cost: 160, range: 6.0, cooldown: 0, damage: 0, support: true, waveSettle: true, mineGold: 45, oreBoostMult: 2.0, oreRadius: 6.0, oreFloorChance: 0.50, desc: '每波戰鬥結束時固定結算發放局內金幣；射程內鎖定發光金礦石時產金 ×2 並高機率附贈地板建材' },
  summoner: { key: 'summoner', name: '召喚塔', category: 'defense', icon: 'summonerTower', cost: 180, range: 8.0, cooldown: 6.0, damage: 14, soldierHp: 90, soldierAtkCd: 0.85, soldierCount: 3, desc: '戰鬥波次中定時召喚盟友沿最短路徑逆向往怪物塔推進迎敵（每塔上限 3 隻）；盟友有存在時間限制（約 26 秒，巨像 36 秒），時間到會消失，波次結束也會退場，形成源源不絕的出兵節奏；怪物對盟友的反擊傷害會隨波次增強；隨等級進階：Lv1 盾衛 → Lv2 雙持劍士 → Lv3+ 重裝聖騎士' },
};
export const LOADOUT_TOWERS = ['mg', 'ice', 'cannon', 'barracks', 'spikes', 'sniper', 'aura', 'tesla', 'sky_cannon', 'flamethrower', 'charm', 'miner', 'summoner'];
export const LOADOUT_SIZE = 3; // 11 選 3：一次帶 3 座防禦塔上陣
export const DEFAULT_LOADOUT = ['mg', 'ice', 'cannon'];
// 通關解鎖的新防禦塔（未列出的原本 5 座預設解鎖）
export const TOWER_UNLOCK_STAGE = { sniper: 'plains', aura: 'tundra', tesla: 'hell' };
export const STAGE_SHORT_NAMES = { plains: '平原', tundra: '冰原', hell: '地獄' };
// 🧪 測試期間全解鎖開關（20261224f）：true = 所有玩家（含新帳號與訪客）皆視為
// 13 座防禦塔本體全部解鎖、且每座塔的 A/B/C/D 4 個升級分支全部解鎖（戰前 4 選 2 配裝流程維持不變）。
// 只影響「可否選擇／配裝驗證／下發給前端顯示」的判斷，不會改寫玩家存檔中真實的 clearedStages 與 towerBranchUnlocked。
// 之後正式上線時把這裡改成 false，即恢復原本的關卡通關／里程碑解鎖規則。
export const TEST_UNLOCK_ALL_TOWERS_AND_BRANCHES = true;

export function isTowerUnlocked(type, clearedStages) {
  if (!LOADOUT_TOWERS.includes(type)) return false;
  if (TEST_UNLOCK_ALL_TOWERS_AND_BRANCHES) return true;
  const need = TOWER_UNLOCK_STAGE[type];
  if (!need) return true;
  return Array.isArray(clearedStages) && clearedStages.includes(need);
}
export function towerUnlockText(type) {
  const need = TOWER_UNLOCK_STAGE[type];
  return need ? '🔒 通關' + (STAGE_SHORT_NAMES[need] || need) + '解鎖' : '';
}
export function unlockedTowers(clearedStages) {
  return LOADOUT_TOWERS.filter((k) => isTowerUnlocked(k, clearedStages));
}
// clearedStages 省略時視為全部解鎖（相容不涉及解鎖判斷的舊呼叫）
export function normalizeLoadout(list, clearedStages) {
  const ok = (k) => typeof k === 'string' && LOADOUT_TOWERS.includes(k) && (clearedStages === undefined ? true : isTowerUnlocked(k, clearedStages));
  const out = [];
  if (Array.isArray(list)) {
    for (const k of list) {
      if (ok(k) && !out.includes(k)) {
        out.push(k);
        if (out.length === LOADOUT_SIZE) break;
      }
    }
  }
  for (const k of DEFAULT_LOADOUT) {
    if (out.length >= LOADOUT_SIZE) break;
    if (!out.includes(k)) out.push(k);
  }
  for (const k of LOADOUT_TOWERS) {
    if (out.length >= LOADOUT_SIZE) break;
    if (ok(k) && !out.includes(k)) out.push(k);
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

// 擴建（方案 C 地板全自由）：在範圍內的空海面即可鋪設，不需要緊鄰玩家島／已擴建地塊。
// 已有玩家地板、怪物島本體（含尚未解鎖的怪物島 3×3）不可鋪；峽谷岩壁／柱子／高地由呼叫端另外檢查。
export function canPlaceTile(gx, gz, playerTilesSet, monsterTilesSet) {
  if (!Number.isInteger(gx) || !Number.isInteger(gz)) return false;
  const b = BUILD_BOUNDS;
  if (gx < b.gxMin || gx > b.gxMax || gz < b.gzMin || gz > b.gzMax) return false;
  const k = tkey(gx, gz);
  if (playerTilesSet.has(k)) return false;
  if (monsterTilesSet && monsterTilesSet.has(k)) return false;
  if (isMonsterIslandTile(gx, gz)) return false; // 尚未解鎖的怪物島位置保留
  return true;
}

// 方案 C：從主島核心 (0,0) 以 4 鄰居 BFS，找出所有「已連通主島」的玩家地板
export function connectedMainIslandTiles(playerTilesSet) {
  const out = new Set();
  if (!playerTilesSet) return out;
  const start = tkey(0, 0);
  if (!playerTilesSet.has(start)) return out;
  out.add(start);
  const q = [start];
  let head = 0;
  while (head < q.length) {
    const cur = q[head++];
    const [gx, gz] = cur.split(',').map(Number);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nk = tkey(gx + dx, gz + dz);
      if (playerTilesSet.has(nk) && !out.has(nk)) { out.add(nk); q.push(nk); }
    }
  }
  return out;
}
export function isConnectedToMainIsland(gx, gz, playerTilesSet) {
  return connectedMainIslandTiles(playerTilesSet).has(tkey(gx, gz));
}
// 自動補地板情境：該空格若鋪上地板，是否會連通主島（＝正交鄰居中有已連通主島的玩家地板）
export function wouldConnectToMainIsland(gx, gz, playerTilesSet) {
  const conn = connectedMainIslandTiles(playerTilesSet);
  return conn.has(tkey(gx + 1, gz)) || conn.has(tkey(gx - 1, gz)) || conn.has(tkey(gx, gz + 1)) || conn.has(tkey(gx, gz - 1));
}
export const NOT_LINKED_MAIN_ISLAND_MSG = '此地板尚未連通主島，請先接回主島再蓋防禦塔';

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

// ---------- 防禦塔 4 階質變升級（Lv.1 建造 → Lv.2 精良強化 → Lv.3 分支覺醒 → Lv.4 終極滿階）----------
export const TOWER_MAX_LEVEL = 4;
export const HAMMER_NAME = '強化鎚';
export const TOWER_TIER_NAMES = { 1: '建造', 2: '精良強化', 3: '分支覺醒', 4: '終極滿階' };
// 累計升級金幣：240 + 360 + 480 = 1080G（精準對齊舊版 Lv.1→Lv.10 共 9×120G = 1080G）
export const TOWER_UPGRADE_COSTS = { 1: 240, 2: 360, 3: 480 };
export function getTowerUpgradeGoldCost(level, discount = 0) {
  const lv = Math.max(1, Math.min(TOWER_MAX_LEVEL, Math.floor(Number(level) || 1)));
  if (lv >= TOWER_MAX_LEVEL) return 0;
  const base = TOWER_UPGRADE_COSTS[lv] || 240;
  return Math.max(40, Math.round(base * (1 - Math.min(0.45, Math.max(0, Number(discount) || 0)))));
}
export function towerEquivLegacyLevel(level) {
  const lv = Math.max(1, Math.min(TOWER_MAX_LEVEL, Math.floor(Number(level) || 1)));
  return [1, 4, 7, 10][lv - 1] || 1;
}
// 4 階質變倍率：Lv.1=原版, Lv.2=對齊舊Lv.4, Lv.3=對齊舊Lv.6~7, Lv.4=對齊舊Lv.10 滿階強度
const TOWER_TIER_MULT = [
  { dmg: 1.00, rate: 1.00, range: 1.00 },
  { dmg: 1.84, rate: 1.24, range: 1.18 },
  { dmg: 2.54, rate: 1.44, range: 1.33 },
  { dmg: 3.52, rate: 1.72, range: 1.54 },
];
export function towerLevelMult(level) {
  const lv = Math.max(1, Math.min(TOWER_MAX_LEVEL, Math.floor(Number(level) || 1)));
  const m = TOWER_TIER_MULT[lv - 1] || TOWER_TIER_MULT[0];
  return { dmg: m.dmg, rate: m.rate, range: m.range };
}


// ---------- 防禦塔裝備系統（跨局永久養成，每種塔最多裝備 3 件，強化 +0～+10）----------
export const TOWER_GEAR_MAX_BAG = 150;
export const TOWER_GEAR_SLOTS = 3;
export const TOWER_GEAR_MAX_LEVEL = 10;

export const GEAR_RARITIES = {
  uncommon:  { id: 'uncommon',  rank: 1, name: '精良', color: '#4ade80', hex: 0x4ade80, mult: 1.0,  dismantleBase: 8,   upgradeBase: 10 },
  rare:      { id: 'rare',      rank: 2, name: '稀有', color: '#38bdf8', hex: 0x38bdf8, mult: 1.35, dismantleBase: 16,  upgradeBase: 18 },
  epic:      { id: 'epic',      rank: 3, name: '史詩', color: '#c084fc', hex: 0xc084fc, mult: 1.8,  dismantleBase: 30,  upgradeBase: 30 },
  legendary: { id: 'legendary', rank: 4, name: '傳說', color: '#facc15', hex: 0xfacc15, mult: 2.35, dismantleBase: 55,  upgradeBase: 48 },
  mythic:    { id: 'mythic',    rank: 5, name: '神話', color: '#ff5252', hex: 0xff5252, mult: 3.1,  dismantleBase: 100, upgradeBase: 75 },
};
export const GEAR_RARITY_IDS = ['uncommon', 'rare', 'epic', 'legendary', 'mythic'];

export const GEAR_TRAIT_DESC = {
  mg_burst: '對同一目標每第 4 發追加一次連射（額外 50% 傷害）',
  mg_pierce: '子彈貫穿目標，命中其後方 4 格內最近的敵人（50% 傷害）',
  mg_relay: '擊殺目標後立刻接力射擊射程內下一名敵人（55% 傷害）',
  ice_deep: '被此塔凍結的敵人受到所有傷害 +15%',
  ice_spread: '命中被減速的敵人時，寒氣擴散使 3 格內其他敵人減速 1.5 秒',
  ice_shard: '命中凍結中的敵人時，冰屑飛向 4 格內另一名敵人造成 60% 傷害並減速',
  cannon_knock: '爆炸將普通敵人沿路徑往後震退 0.35 格',
  cannon_burn: '爆炸範圍內敵人被點燃，2.5 秒內每秒受到砲彈 12% 的燃燒傷害',
  cannon_double: '每第 3 發追加一次副爆炸（45% 傷害）',
  bar_guard: '士兵受到的傷害 -20%',
  bar_cleave: '士兵攻擊時順劈 2.2 格內另一名敵人（50% 傷害）',
  bar_rally: '士兵陣亡後重生時間 -30%',
  spike_bleed: '被刺中的敵人流血 3 秒（每秒地刺 20% 傷害）',
  spike_bounce: '刺中的敵人被彈開，傷害彈跳到 3 格內另一名敵人（50%）',
  spike_snare: '被刺中的敵人額外減速 1.2 秒',
  sniper_mark: '命中的敵人被標記 4 秒，受到所有防禦塔傷害 +12%',
  sniper_pierce: '雷射穿透目標，命中目標後方直線 6 格內的敵人（40% 傷害）',
  sniper_disrupt: '命中使目標麻痺減速 0.8 秒',
  aura_haste: '光環內的塔每次擊殺，該塔下一次攻擊冷卻立即縮短 30%',
  aura_mark: '光環內的塔命中的敵人被標記 3 秒，受到防禦塔傷害 +8%',
  aura_pulse: '每 6 秒釋放能量脈衝，使光環範圍內敵人減速 1.5 秒',
  tesla_extra: '天生電弧連鎖額外 +1 名敵人',
  tesla_overload: '連鎖最後一名敵人被超載麻痺 1.5 秒',
  tesla_static: '命中的敵人附加靜電 3 秒，期間受到磁暴雷電塔傷害 +20%',
  sky_fast: '砲彈飛行時間 -35%',
  sky_bomblet: '落點周圍額外散落 2 枚小炸彈（各 35% 傷害，小範圍）',
  sky_heavy: '爆炸將範圍內敵人減速 1.2 秒',
  flame_wide: '火焰扇形角度 +30%',
  flame_spread: '燃燒中的敵人死亡時，火焰蔓延到 2.5 格內最近的敵人',
  flame_ignite: '對燃燒中的敵人傷害 +20%',
  charm_long: '魅惑時間 +1.2 秒',
  charm_rage: '被魅惑的隊友攻擊速度 +35%',
  charm_drain: '被魅惑的隊友每次攻擊回復自身 2% 最大生命',
  // --- 新增 22 件專屬裝備玩法特效（每塔 5 件，5 選 3）---
  mg_pin: '連續命中同一目標 3 發後將其壓制減速 1.2 秒',
  mg_mark: '每第 3 發射出曳光彈，標記目標 3 秒使其受到所有塔傷害 +10%',
  ice_chill_zone: '命中時在目標腳下留下 2 秒寒霜地帶，經過敵人減速',
  ice_execute: '對減速或凍結中的殘血目標（<40% HP）追加 45% 冰矛斬殺傷害',
  cannon_shrapnel: '爆炸向外飛散 3 枚破片，擊中 4.5 格內敵人造成 35% 傷害',
  cannon_pull: '砲彈落地將半徑 3 格內普通敵人往爆心拉近 0.4 格聚怪',
  bar_lifesteal: '士兵每次近戰攻擊回復自身 10% 最大生命',
  bar_shockwave: '士兵每第 4 次攻擊震擊周圍 2.5 格敵人並減速 1.2 秒',
  spike_corrode: '被刺中的敵人護甲腐蝕 3.5 秒，受到所有塔傷害 +14%',
  spike_shock: '同時刺中 2 名以上敵人時釋放電弧，額外造成 40% 範圍傷害',
  sniper_bounce: '雷射擊殺目標後折射到 7 格內血量最高的敵人（70% 傷害）',
  sniper_charge: '超過 2.5 秒未開火後，下一發雷射傷害 +55% 並必暴擊',
  aura_crit_share: '光環內的塔暴擊時，周圍友軍塔傷害暫時 +10%（持續 2.5 秒）',
  aura_range_boost: '為光環內所有友軍塔額外提供 +15% 射程增益',
  tesla_fork: '連鎖閃電有 35% 機率在主目標處分裂成兩條支鏈各彈跳 2 人',
  tesla_nova: '身上帶靜電的敵人死亡時引發雷暴新星（半徑 2.6 格、75% 傷害）',
  sky_flare: '落彈區域亮起 4 秒照明區（半徑 3.5 格），區內敵人受到所有塔傷害 +12%',
  sky_emp: '爆炸對飛行怪額外造成 1.4 秒麻痺減速',
  flame_oil_pool: '噴火在路徑留下 3 秒燃燒焦油，踩上敵人持續灼燒並減速',
  flame_ash_burst: '敵人被點燃滿 2 秒後觸發餘燼爆燃（造成 65% 傷害）',
  charm_split: '魅惑成功時有 30% 機率同時魅惑 3 格內另一名普通敵人',
  charm_detonate: '被魅惑敵人結束或陣亡時引爆心靈衝擊（半徑 2.8 格、110% 傷害）',
};
export const GEAR_TEMPLATES = {
  // === 11 座防禦塔專屬裝備（各 3 件，彼此不可通用；每件帶玩法特效，湊齊三件套觸發質變）===
  // 1. 機槍塔（三件套 A：連續攻擊同一目標射速越打越快，最高 2.2×，換目標重置）
  mg_rotary: { id: 'mg_rotary', trait: 'mg_burst', towerType: 'mg', name: '旋轉槍管', icon: '🔫', desc: '【機槍塔專屬】高速連發槍管，攻速 +14%、暴擊率 +6%（湊齊三件套：連擊同一目標射速越打越快）；玩法：對同一目標每第 4 發追加一次連射（額外 50% 傷害）', ratePct: 0.14, critChance: 0.06 },
  mg_ap_rounds: { id: 'mg_ap_rounds', trait: 'mg_pierce', towerType: 'mg', name: '穿甲彈匣', icon: '🔩', desc: '【機槍塔專屬】破甲彈頭，傷害 +12%、對殘血／Boss 處決 +18%（湊齊三件套：連擊加速壓制高血目標）；玩法：子彈貫穿目標，命中其後方 4 格內最近的敵人（50% 傷害）', dmgPct: 0.12, execBonus: 0.18 },
  mg_twin_feed: { id: 'mg_twin_feed', trait: 'mg_relay', towerType: 'mg', name: '雙聯供彈', icon: '💠', desc: '【機槍塔專屬】雙鏈供彈，22% 機率額外射出分裂彈（68%傷）並提升傷害 +8%；玩法：擊殺目標後立刻接力射擊射程內下一名敵人（55% 傷害）', dmgPct: 0.08, splitChance: 0.22, splitDmgRatio: 0.68 },
  // 2. 寒冰塔（三件套 A：被凍結的敵人死亡時冰晶碎裂，對周圍敵人造成傷害並減速）
  ice_cryo_lens: { id: 'ice_cryo_lens', trait: 'ice_deep', towerType: 'ice', name: '極寒稜鏡', icon: '❄️', desc: '【寒冰塔專屬】極寒聚焦，22% 機率直接凍結目標 1.5 秒、射程 +8%（配合三件套觸發死後碎裂）；玩法：被此塔凍結的敵人受到所有傷害 +15%', rangePct: 0.08, freezeChance: 0.22, freezeDur: 1.5 },
  ice_blizzard: { id: 'ice_blizzard', trait: 'ice_spread', towerType: 'ice', name: '暴雪核心', icon: '🌨️', desc: '【寒冰塔專屬】寒冰光束附帶寒氣濺射（半徑 +0.9 格）並擴散減速、傷害 +10%；玩法：命中被減速的敵人時，寒氣擴散使 3 格內其他敵人減速 1.5 秒', dmgPct: 0.10, splashBonus: 0.90 },
  ice_shatter: { id: 'ice_shatter', trait: 'ice_shard', towerType: 'ice', name: '碎冰透鏡', icon: '🧊', desc: '【寒冰塔專屬】擊碎冰封目標，暴擊率 +14%、暴擊傷害 +35%；玩法：命中凍結中的敵人時，冰屑飛向 4 格內另一名敵人造成 60% 傷害並減速', critChance: 0.14, critDmg: 0.35 },
  // 3. 加農砲（三件套 B：砲彈命中後彈向附近另一名敵人，再爆炸一次）
  cannon_howitzer: { id: 'cannon_howitzer', trait: 'cannon_knock', towerType: 'cannon', name: '重型榴彈管', icon: '💥', desc: '【加農砲專屬】加大爆炸半徑 +0.75 格、傷害 +16%（配合三件套放大二次彈跳爆破）；玩法：爆炸將普通敵人沿路徑往後震退 0.35 格', dmgPct: 0.16, splashBonus: 0.75 },
  cannon_thermite: { id: 'cannon_thermite', trait: 'cannon_burn', towerType: 'cannon', name: '鋁熱彈頭', icon: '🔥', desc: '【加農砲專屬】高溫破甲，傷害 +10%、對殘血／Boss 處決 +22%；玩法：爆炸範圍內敵人被點燃，2.5 秒內每秒受到砲彈 12% 的燃燒傷害', dmgPct: 0.10, execBonus: 0.22 },
  cannon_autoloader: { id: 'cannon_autoloader', trait: 'cannon_double', towerType: 'cannon', name: '自動裝彈機', icon: '⚙️', desc: '【加農砲專屬】攻速 +14%、20% 機率散射額外彈片分裂彈（65%傷）；玩法：每第 3 發追加一次副爆炸（45% 傷害）', ratePct: 0.14, splitChance: 0.20, splitDmgRatio: 0.65 },
  // 4. 英雄塔（三件套 A：士兵正面攔截地面怪物，讓怪物停下來攻擊士兵）
  barracks_shield: { id: 'barracks_shield', trait: 'bar_guard', towerType: 'barracks', name: '聖盾徽章', icon: '🛡️', desc: '【英雄塔專屬】士兵血量 +38%、受到近戰攻擊反彈 35% 傷害（湊齊三件套：士兵可擋住怪物對打）；玩法：士兵受到的傷害 -20%', soldierHpPct: 0.38, thornsPct: 0.35 },
  barracks_warhorn: { id: 'barracks_warhorn', trait: 'bar_cleave', towerType: 'barracks', name: '衝鋒號角', icon: '📯', desc: '【英雄塔專屬】士兵攻速 +16%、18% 機率順劈連鎖鄰近敵人；玩法：士兵攻擊時順劈 2.2 格內另一名敵人（50% 傷害）', ratePct: 0.16, chainChance: 0.18, chainTargets: 2, chainDmgRatio: 0.55 },
  barracks_banner: { id: 'barracks_banner', trait: 'bar_rally', towerType: 'barracks', name: '皇家戰旗', icon: '🚩', desc: '【英雄塔專屬】士兵血量 +24%、反傷 15%、擊殺額外 +4G；玩法：士兵陣亡後重生時間 -30%', soldierHpPct: 0.24, thornsPct: 0.15, killGold: 4 },
  // 5. 地刺（三件套 A：踩到地刺的敵人被定身，後方敵人全擠在地刺上）
  spikes_barbs: { id: 'spikes_barbs', trait: 'spike_bleed', towerType: 'spikes', name: '倒鉤毒刺', icon: '🗡️', desc: '【地刺專屬】16% 機率短暫勾住凍結敵人 1.1 秒、暴擊率 +10%（湊齊三件套：必觸發定身聚怪）；玩法：被刺中的敵人流血 3 秒（每秒地刺 20% 傷害）', critChance: 0.10, freezeChance: 0.16, freezeDur: 1.1 },
  spikes_spring: { id: 'spikes_spring', trait: 'spike_bounce', towerType: 'spikes', name: '彈簧機構', icon: '🌀', desc: '【地刺專屬】觸發頻率 +16%、範圍 +10%、20% 機率額外二次連刺；玩法：刺中的敵人被彈開，傷害彈跳到 3 格內另一名敵人（50%）', ratePct: 0.16, rangePct: 0.10, splitChance: 0.20, splitDmgRatio: 0.70 },
  spikes_greed: { id: 'spikes_greed', trait: 'spike_snare', towerType: 'spikes', name: '掠奪陷阱', icon: '💰', desc: '【地刺專屬】地刺擊殺敵人額外 +5G、對殘血敵人處決 +16%；玩法：被刺中的敵人額外減速 1.2 秒', killGold: 5, execBonus: 0.16 },
  // 6. 狙擊雷射塔（三件套 B：雷射持續照射同一目標時傷害逐步提高，最高 3.0×）
  sniper_scope: { id: 'sniper_scope', trait: 'sniper_mark', towerType: 'sniper', name: '高倍光學鏡', icon: '🎯', desc: '【狙擊雷射塔專屬】遠距鎖定高血量單位，射程 +12%、暴擊率 +12%（湊齊三件套：持續照射越照越痛）；玩法：命中的敵人被標記 4 秒，受到所有防禦塔傷害 +12%', rangePct: 0.12, critChance: 0.12 },
  sniper_prism: { id: 'sniper_prism', trait: 'sniper_pierce', towerType: 'sniper', name: '聚能水晶', icon: '💎', desc: '【狙擊雷射塔專屬】暴擊傷害 +45%、對殘血／Boss 處決 +24%；玩法：雷射穿透目標，命中目標後方直線 6 格內的敵人（40% 傷害）', critDmg: 0.45, execBonus: 0.24 },
  sniper_rail: { id: 'sniper_rail', trait: 'sniper_disrupt', towerType: 'sniper', name: '磁軌加速環', icon: '⚡', desc: '【狙擊雷射塔專屬】攻速 +12%、20% 機率高能貫穿分裂至第二目標；玩法：命中使目標麻痺減速 0.8 秒', ratePct: 0.12, splitChance: 0.20, splitDmgRatio: 0.65 },
  // 7. 光環輔助塔（三件套 A：光環內砲台攻擊時，有機會讓附近友軍砲台跟著追擊一次）
  aura_amplifier: { id: 'aura_amplifier', trait: 'aura_haste', towerType: 'aura', name: '共鳴增幅器', icon: '✨', desc: '【光環輔助塔專屬】強化光環攻速增益 +16%、覆蓋半徑 +12%（湊齊三件套：觸發友軍砲台協同追擊）；玩法：光環內的塔每次擊殺，該塔下一次攻擊冷卻立即縮短 30%', ratePct: 0.16, rangePct: 0.12 },
  aura_beacon: { id: 'aura_beacon', trait: 'aura_mark', towerType: 'aura', name: '戰術信標', icon: '🌟', desc: '【光環輔助塔專屬】強化光環暴擊率 +12%、暴擊傷害 +35%；玩法：光環內的塔命中的敵人被標記 3 秒，受到防禦塔傷害 +8%', critChance: 0.12, critDmg: 0.35 },
  aura_capacitor: { id: 'aura_capacitor', trait: 'aura_pulse', towerType: 'aura', name: '能量聚能核', icon: '🔋', desc: '【光環輔助塔專屬】覆蓋半徑 +14%、攻速增益 +10%，讓更多砲台納入協同射擊網；玩法：每 6 秒釋放能量脈衝，使光環範圍內敵人減速 1.5 秒', rangePct: 0.14, ratePct: 0.10 },
  // 8. 磁暴雷電塔（三件套 A：連鎖閃電最後擊中的敵人留下靜電場，持續電擊周圍敵人）
  tesla_arc: { id: 'tesla_arc', trait: 'tesla_extra', towerType: 'tesla', name: '高壓電弧線圈', icon: '⚡', desc: '【磁暴雷電塔專屬】24% 機率額外觸發二次連鎖彈跳（+2 目標）、攻速 +10%（配合三件套在終點留電場）；玩法：天生電弧連鎖額外 +1 名敵人', ratePct: 0.10, chainChance: 0.24, chainTargets: 2, chainDmgRatio: 0.60 },
  tesla_overvolt: { id: 'tesla_overvolt', trait: 'tesla_overload', towerType: 'tesla', name: '超壓變壓器', icon: '🌩️', desc: '【磁暴雷電塔專屬】高壓放電附帶暴擊傷害 +35%、範圍感電濺射 +0.5 格；玩法：連鎖最後一名敵人被超載麻痺 1.5 秒', critDmg: 0.35, splashBonus: 0.50 },
  tesla_static: { id: 'tesla_static', trait: 'tesla_static', towerType: 'tesla', name: '靜電凝滯場', icon: '❄️', desc: '【磁暴雷電塔專屬】放電射程 +10%、18% 機率靜電凍結敵人 1.3 秒；玩法：命中的敵人附加靜電 3 秒，期間受到磁暴雷電塔傷害 +20%', rangePct: 0.10, freezeChance: 0.18, freezeDur: 1.3 },
  // 9. 天空砲（三件套 B：強化全圖防空，對飛行怪傷害由 +35% 提升至 +80%；未湊套裝也能攻擊飛行怪；全圖射程基礎永久保留）
  sky_orbital: { id: 'sky_orbital', trait: 'sky_fast', towerType: 'sky_cannon', name: '軌道校準儀', icon: '🛰️', desc: '【天空砲專屬】衛星校準：每次開火 28% 機率呼叫軌道衛星，對全圖最高血量敵人降下二次轟炸（75%傷）＋暴擊率 +10%；玩法：砲彈飛行時間 -35%', orbitalStrikeChance: 0.28, critChance: 0.10 },
  sky_cluster: { id: 'sky_cluster', trait: 'sky_bomblet', towerType: 'sky_cannon', name: '集束天降彈', icon: '☄️', desc: '【天空砲專屬】擴大轟炸半徑 +0.85 格，20% 機率散落分裂子彈（65%傷）；玩法：落點周圍額外散落 2 枚小炸彈（各 35% 傷害，小範圍）', splashBonus: 0.85, splitChance: 0.20, splitDmgRatio: 0.65 },
  sky_payload: { id: 'sky_payload', trait: 'sky_heavy', towerType: 'sky_cannon', name: '高爆彈藥艙', icon: '💣', desc: '【天空砲專屬】重型天降彈頭，傷害 +16%、對殘血／Boss 處決 +24%；玩法：爆炸將範圍內敵人減速 1.2 秒', dmgPct: 0.16, execBonus: 0.24 },
  // 10. 噴火槍（三件套 B：火焰將敵人沿路徑往後擊退並減速，強力拖慢推進）
  flame_nozzle: { id: 'flame_nozzle', trait: 'flame_wide', towerType: 'flamethrower', name: '廣角噴嘴', icon: '🔥', desc: '【噴火槍專屬】加長噴射射程 +14%、餘焰範圍濺射 +0.6 格（湊齊三件套：烈焰擊退並減速敵人）；玩法：火焰扇形角度 +30%', rangePct: 0.14, splashBonus: 0.60 },
  flame_napalm: { id: 'flame_napalm', trait: 'flame_spread', towerType: 'flamethrower', name: '凝固汽油罐', icon: '🛢️', desc: '【噴火槍專屬】黏性烈焰，對殘血／Boss 處決 +20%、15% 機率黏滯凍結 0.9 秒；玩法：燃燒中的敵人死亡時，火焰蔓延到 2.5 格內最近的敵人', execBonus: 0.20, freezeChance: 0.15, freezeDur: 0.9 },
  flame_turbo: { id: 'flame_turbo', trait: 'flame_ignite', towerType: 'flamethrower', name: '渦輪增壓泵', icon: '💨', desc: '【噴火槍專屬】噴火頻率 +18%、18% 機率噴出額外火星分裂彈；玩法：對燃燒中的敵人傷害 +20%', ratePct: 0.18, splitChance: 0.18, splitDmgRatio: 0.60 },
  // 11. 迷惑塔（三件套 B：被迷惑的敵人會擋住其他怪物，讓其他怪物停下來攻擊它）
  charm_crown: { id: 'charm_crown', trait: 'charm_long', towerType: 'charm', name: '支配王冠', icon: '👑', desc: '【迷惑塔專屬】延長魅惑時間並擴大射程 +12%、對 Boss 處決 +18%（魅惑路障已改為基礎內建）；玩法：魅惑時間 +1.2 秒', rangePct: 0.12, execBonus: 0.18 },
  charm_hypno: { id: 'charm_hypno', trait: 'charm_rage', towerType: 'charm', name: '催眠水晶', icon: '🌀', desc: '【迷惑塔專屬】施法頻率 +18%、16% 機率精神凍結目標 1.3 秒；玩法：被魅惑的隊友攻擊速度 +35%', ratePct: 0.18, freezeChance: 0.16, freezeDur: 1.3 },
  charm_siphon: { id: 'charm_siphon', trait: 'charm_drain', towerType: 'charm', name: '心靈虹吸鏡', icon: '💜', desc: '【迷惑塔專屬】擊殺額外 +5G、20% 機率觸發心靈連鎖跳彈（2 目標）；玩法：被魅惑的隊友每次攻擊回復自身 2% 最大生命', killGold: 5, chainChance: 0.20, chainTargets: 2, chainDmgRatio: 0.55 },
  // === 每塔第 4、5 件專屬裝備（每塔共 5 件，5 選 3 配裝＋兩件配合共鳴）===
  mg_suppressor: { id: 'mg_suppressor', trait: 'mg_pin', towerType: 'mg', name: '壓制消音管', icon: '🔇', desc: '【機槍塔專屬】玩法：連續命中同一目標 3 發後將其壓制減速 1.2 秒（攻速 +6%）', ratePct: 0.06 },
  mg_tracer: { id: 'mg_tracer', trait: 'mg_mark', towerType: 'mg', name: '曳光標記彈', icon: '🔆', desc: '【機槍塔專屬】玩法：每第 3 發射出曳光彈，標記目標 3 秒使其受到所有塔傷害 +10%（射程 +8%）', rangePct: 0.08 },
  ice_permafrost: { id: 'ice_permafrost', trait: 'ice_chill_zone', towerType: 'ice', name: '永凍晶核', icon: '💎', desc: '【寒冰塔專屬】玩法：命中時在目標腳下留下 2 秒寒霜地帶，經過敵人減速（射程 +6%）', rangePct: 0.06 },
  ice_icicle: { id: 'ice_icicle', trait: 'ice_execute', towerType: 'ice', name: '霜矛凝結器', icon: '🗡️', desc: '【寒冰塔專屬】玩法：對減速或凍結中的殘血目標（<40% HP）追加 45% 冰矛斬殺傷害（傷害 +8%）', dmgPct: 0.08 },
  cannon_shrapnel: { id: 'cannon_shrapnel', trait: 'cannon_shrapnel', towerType: 'cannon', name: '破片霰彈艙', icon: '🧨', desc: '【加農砲專屬】玩法：爆炸向外飛散 3 枚破片，擊中 4.5 格內敵人造成 35% 傷害（爆炸半徑 +0.3 格）', splashBonus: 0.30 },
  cannon_gravity: { id: 'cannon_gravity', trait: 'cannon_pull', towerType: 'cannon', name: '引力震盪彈', icon: '🌀', desc: '【加農砲專屬】玩法：砲彈落地將半徑 3 格內普通敵人往爆心拉近 0.4 格聚怪（傷害 +6%）', dmgPct: 0.06 },
  barracks_vanguard: { id: 'barracks_vanguard', trait: 'bar_lifesteal', towerType: 'barracks', name: '吸血聖劍', icon: '⚔️', desc: '【英雄塔專屬】玩法：士兵每次近戰攻擊回復自身 10% 最大生命（傷害 +10%）', dmgPct: 0.10 },
  barracks_fortress: { id: 'barracks_fortress', trait: 'bar_shockwave', towerType: 'barracks', name: '震地戰靴', icon: '🥾', desc: '【英雄塔專屬】玩法：士兵每第 4 次攻擊震擊周圍 2.5 格敵人並減速 1.2 秒（士兵血量 +18%）', soldierHpPct: 0.18 },
  spikes_venom: { id: 'spikes_venom', trait: 'spike_corrode', towerType: 'spikes', name: '腐蝕毒液槽', icon: '🧪', desc: '【地刺專屬】玩法：被刺中的敵人護甲腐蝕 3.5 秒，受到所有塔傷害 +14%（傷害 +6%）', dmgPct: 0.06 },
  spikes_tesla_pad: { id: 'spikes_tesla_pad', trait: 'spike_shock', towerType: 'spikes', name: '高壓感應板', icon: '⚡', desc: '【地刺專屬】玩法：同時刺中 2 名以上敵人時釋放電弧，額外造成 40% 範圍傷害（觸發頻率 +8%）', ratePct: 0.08 },
  sniper_ricochet: { id: 'sniper_ricochet', trait: 'sniper_bounce', towerType: 'sniper', name: '折射鏡片', icon: '💎', desc: '【狙擊雷射塔專屬】玩法：雷射擊殺目標後折射到 7 格內血量最高的敵人（70% 傷害）（射程 +6%）', rangePct: 0.06 },
  sniper_capacitor: { id: 'sniper_capacitor', trait: 'sniper_charge', towerType: 'sniper', name: '蓄能電容', icon: '🔋', desc: '【狙擊雷射塔專屬】玩法：超過 2.5 秒未開火後，下一發雷射傷害 +55% 並必暴擊（暴傷 +20%）', critDmg: 0.20 },
  aura_echo: { id: 'aura_echo', trait: 'aura_crit_share', towerType: 'aura', name: '暴擊共鳴核', icon: '💫', desc: '【光環輔助塔專屬】玩法：光環內的塔暴擊時，周圍友軍塔傷害暫時 +10%（覆蓋半徑 +8%）', rangePct: 0.08 },
  aura_prism: { id: 'aura_prism', trait: 'aura_range_boost', towerType: 'aura', name: '遠距折射陣', icon: '📡', desc: '【光環輔助塔專屬】玩法：為光環內所有友軍塔額外提供 +15% 射程增益（攻速增益 +6%）', ratePct: 0.06 },
  tesla_conductor: { id: 'tesla_conductor', trait: 'tesla_fork', towerType: 'tesla', name: '分叉避雷針', icon: '🔱', desc: '【磁暴雷電塔專屬】玩法：連鎖閃電有 35% 機率在主目標處分裂成兩條支鏈各彈跳 2 人（攻速 +8%）', ratePct: 0.08 },
  tesla_grounding: { id: 'tesla_grounding', trait: 'tesla_nova', towerType: 'tesla', name: '接地爆裂核', icon: '💥', desc: '【磁暴雷電塔專屬】玩法：身上帶靜電的敵人死亡時引發雷暴新星（半徑 2.6 格、75% 傷害）（傷害 +8%）', dmgPct: 0.08 },
  sky_flare: { id: 'sky_flare', trait: 'sky_flare', towerType: 'sky_cannon', name: '信號照明彈', icon: '🔦', desc: '【天空砲專屬】玩法：落彈區域亮起 4 秒照明區（半徑 3.5 格），區內敵人受到所有塔傷害 +12%（射速 +6%）', ratePct: 0.06 },
  sky_emp: { id: 'sky_emp', trait: 'sky_emp', towerType: 'sky_cannon', name: '高空電磁彈', icon: '📡', desc: '【天空砲專屬】玩法：爆炸對飛行怪額外造成 1.4 秒麻痺減速（傷害 +8%）', dmgPct: 0.08 },
  flame_oil: { id: 'flame_oil', trait: 'flame_oil_pool', towerType: 'flamethrower', name: '焦油噴灑器', icon: '🛢️', desc: '【噴火槍專屬】玩法：噴火在路徑留下 3 秒燃燒焦油，踩上敵人持續灼燒並減速（射程 +6%）', rangePct: 0.06 },
  flame_ash: { id: 'flame_ash', trait: 'flame_ash_burst', towerType: 'flamethrower', name: '餘燼爆燃罐', icon: '🎇', desc: '【噴火槍專屬】玩法：敵人被點燃滿 2 秒後觸發餘燼爆燃（造成 65% 傷害）（傷害 +8%）', dmgPct: 0.08 },
  charm_mirror: { id: 'charm_mirror', trait: 'charm_split', towerType: 'charm', name: '幻象折鏡', icon: '🔮', desc: '【迷惑塔專屬】玩法：魅惑成功時有 30% 機率同時魅惑 3 格內另一名普通敵人（射程 +8%）', rangePct: 0.08 },
  charm_curse: { id: 'charm_curse', trait: 'charm_detonate', towerType: 'charm', name: '心碎咒印', icon: '💔', desc: '【迷惑塔專屬】玩法：被魅惑敵人結束或陣亡時引爆心靈衝擊（半徑 2.8 格、110% 傷害）（攻速 +8%）', ratePct: 0.08 },
    // === 12. 挖礦塔 ＆ 13. 召喚塔 專屬裝備（每塔 5 件，與其他塔相同的 5 選 3 配裝規則）===
  miner_diamond_bit: { id: 'miner_diamond_bit', trait: 'miner_rich', towerType: 'miner', name: '金剛石鑽頭', icon: '💎', desc: '【挖礦塔專屬】每次採礦產金 +20%', dmgPct: 0.20 },
  miner_turbo_motor: { id: 'miner_turbo_motor', trait: 'miner_fast', towerType: 'miner', name: '渦輪馬達', icon: '⚙️', desc: '【挖礦塔專屬】採礦速度 +18%（採礦冷卻縮短）', ratePct: 0.18 },
  miner_ore_sifter: { id: 'miner_ore_sifter', trait: 'miner_sift', towerType: 'miner', name: '金砂篩選網', icon: '🧺', desc: '【挖礦塔專屬】金礦鄰近時掉落地板建材機率 +25%，每次採礦產金 +8%', dmgPct: 0.08, floorChanceBonus: 0.25 },
  miner_deep_scanner: { id: 'miner_deep_scanner', trait: 'miner_scan', towerType: 'miner', name: '深層探礦儀', icon: '📡', desc: '【挖礦塔專屬】金礦偵測範圍 +1 格（採礦光束可連到更遠的金礦石），產金 +6%', dmgPct: 0.06, oreRadiusBonus: 1 },
  miner_vault_cart: { id: 'miner_vault_cart', trait: 'miner_vault', towerType: 'miner', name: '金庫礦車', icon: '🛒', desc: '【挖礦塔專屬】每次採礦產金 +14%，採礦速度 +6%', dmgPct: 0.14, ratePct: 0.06 },
  summoner_war_horn: { id: 'summoner_war_horn', trait: 'summon_might', towerType: 'summoner', name: '戰意號角', icon: '📯', desc: '【召喚塔專屬】盟友攻擊力 +20%', dmgPct: 0.20 },
  summoner_holy_plate: { id: 'summoner_holy_plate', trait: 'summon_guard', towerType: 'summoner', name: '聖光鎧甲片', icon: '🛡️', desc: '【召喚塔專屬】盟友血量 +30%', soldierHpPct: 0.30 },
  summoner_portal_core: { id: 'summoner_portal_core', trait: 'summon_fast', towerType: 'summoner', name: '傳送門核心', icon: '🌀', desc: '【召喚塔專屬】召喚速度 +18%（召喚冷卻縮短）', ratePct: 0.18 },
  summoner_rally_banner: { id: 'summoner_rally_banner', trait: 'summon_rally', towerType: 'summoner', name: '集結戰旗', icon: '🚩', desc: '【召喚塔專屬】盟友血量 +15%、攻擊力 +10%', soldierHpPct: 0.15, dmgPct: 0.10 },
  summoner_swift_boots: { id: 'summoner_swift_boots', trait: 'summon_swift', towerType: 'summoner', name: '疾行戰靴', icon: '👢', desc: '【召喚塔專屬】盟友攻擊力 +12%、召喚速度 +8%', dmgPct: 0.12, ratePct: 0.08 },
  // === 舊版通用裝備（絕版保留，確保既有玩家已持有/已裝備資料 0 遺失）===
  split_prism: {
    id: 'split_prism', legacy: true, name: '分裂稜鏡(舊)', icon: '💠',
    desc: '【舊版保留】攻擊有機率額外射出 1 發分裂彈，並提升基礎傷害',
    dmgPct: 0.10, splitChance: 0.18, splitDmgRatio: 0.65,
  },
  chain_coil: {
    id: 'chain_coil', legacy: true, name: '連鎖線圈(舊)', icon: '⚡',
    desc: '【舊版保留】命中時有機率觸發連鎖閃電彈跳至附近 2 名敵人，並提升攻速',
    ratePct: 0.08, chainChance: 0.20, chainTargets: 2, chainDmgRatio: 0.55,
  },
  frost_core: {
    id: 'frost_core', legacy: true, name: '極寒核心(舊)', icon: '❄️',
    desc: '【舊版保留】命中時有機率短暫凍結普通怪（Boss 強力減速），並提升射程',
    rangePct: 0.08, freezeChance: 0.14, freezeDur: 1.3,
  },
  greed_gear: {
    id: 'greed_gear', legacy: true, name: '貪婪齒輪(舊)', icon: '💰',
    desc: '【舊版保留】此防禦塔擊殺敵人時額外獲得金幣，並提升傷害',
    dmgPct: 0.08, killGold: 4,
  },
  exec_chip: {
    id: 'exec_chip', legacy: true, name: '處決晶片(舊)', icon: '🎯',
    desc: '【舊版保留】對生命低於 35% 的敵人與 Boss 造成額外巨額傷害，並提升暴擊率',
    critChance: 0.08, execBonus: 0.22,
  },
  legion_banner: {
    id: 'legion_banner', legacy: true, name: '軍團戰旗(舊)', icon: '🚩',
    desc: '【舊版保留】士兵血量大幅提升並附帶近戰反傷（裝於其他塔則轉為高額傷害＋攻速）',
    soldierHpPct: 0.35, thornsPct: 0.30, otherDmgPct: 0.12, otherRatePct: 0.08,
  },
  overclock_cap: {
    id: 'overclock_cap', legacy: true, name: '超頻電容(舊)', icon: '🔋',
    desc: '【舊版保留】大幅提升攻擊速度、暴擊率與暴擊傷害',
    ratePct: 0.15, critChance: 0.10, critDmg: 0.30,
  },
  heavy_barrel: {
    id: 'heavy_barrel', legacy: true, name: '重砲砲管(舊)', icon: '💥',
    desc: '【舊版保留】大幅提升傷害、射程與爆炸濺射半徑',
    dmgPct: 0.18, rangePct: 0.12, splashBonus: 0.55,
  },
};
export const GEAR_TEMPLATE_IDS = Object.keys(GEAR_TEMPLATES);
export const EXCLUSIVE_GEAR_IDS = GEAR_TEMPLATE_IDS.filter((id) => GEAR_TEMPLATES[id] && typeof GEAR_TEMPLATES[id] === 'object' && !GEAR_TEMPLATES[id].legacy);

// 11 座塔湊齊專屬三件套後的玩法質變效果（非純數值加成）
export const TOWER_EXCLUSIVE_TEMPLATES = Object.fromEntries(LOADOUT_TOWERS.map((tk) => [tk, EXCLUSIVE_GEAR_IDS.filter((id) => GEAR_TEMPLATES[id].towerType === tk)]));
export const TOWER_EXCLUSIVE_SET_EFFECTS = {
  mg:           { icon: '🔫', title: '過熱連射', desc: '連續攻擊同一目標時射速越打越快（每發 +12%，最高 2.2×），換目標後重新累積' },
  ice:          { icon: '❄️', title: '冰晶碎裂', desc: '被凍結的敵人死亡時碎裂，對半徑 3.4 格內敵人造成 140% 傷害並減速 2.5 秒' },
  cannon:       { icon: '💣', title: '跳彈連爆', desc: '砲彈命中後彈向附近另一名敵人（5.5 格內），再引發一次 80% 威力爆炸' },
  barracks:     { icon: '🛡️', title: '盾牆攔截', desc: '士兵可正面擋住地面怪物，迫使怪物停下來與士兵近戰對打' },
  spikes:       { icon: '🗡️', title: '鐵棘定身', desc: '踩到地刺的敵人會被定身（普通怪 1.5 秒／Boss 0.65 秒），讓後方敵人擠成一團' },
  sniper:       { icon: '🎯', title: '聚焦升溫', desc: '雷射持續照射同一目標時傷害逐步提高（每發 +25%，最高 3.0×），換目標後重置' },
  aura:         { icon: '✨', title: '協同齊射', desc: '光環範圍內的砲台攻擊時，28% 機率觸發附近友軍砲台立即跟著追擊一次（75% 傷害）' },
  tesla:        { icon: '⚡', title: '殘留靜電場', desc: '連鎖閃電最後擊中的敵人腳下生成電場（3.5 秒、半徑 3.4 格），持續電擊周圍敵人' },
  sky_cannon:   { icon: '🛰️', title: '全圖防空強化', desc: '對飛行怪物的傷害由 +35% 提升至 +80%（天空砲未湊三件套也能攻擊飛行怪；保留全圖射程）' },
  flamethrower: { icon: '🔥', title: '烈焰擊退', desc: '火焰將敵人沿路徑往後推（普通怪 0.4 格／Boss 0.1 格，同一敵人每 1.2 秒最多被推一次）並減速 1.4 秒，拖慢前進' },
  charm:        { icon: '💜', title: '魅惑路障', desc: '被迷惑的敵人會擋住其他靠近的怪物，迫使其他怪物停下來攻擊它（最多擋住 3 隻普通怪，不擋 Boss）' },
  miner:        { icon: '⛏️', title: '富礦脈動', desc: '金礦鄰近時產金倍率由 ×2 提升至 ×2.5，且每次有金礦加成的採礦必定掉落 1 塊地板建材' },
  summoner:     { icon: '🛡️', title: '聖軍降臨', desc: '盟友陣亡時原地爆發聖光（半徑 2.8 格、盟友攻擊力 150% 傷害），並讓同塔其他盟友回復 20% 血量' },
};

// 依實際裝備的 3 件不同專屬裝備組合決定三件套變化：
// - classic（原版 3 件 [0,1,2]）：保留原本經典質變效果
// - varA（含第 4 件專屬 [3]、不含 [4]）：以第 4 件為核心的流派變化
// - varB（含第 5 件專屬 [4]、不含 [3]）：以第 5 件為核心的流派變化
// - hybrid（同時含 [3] 與 [4]＋任 1 件原版）：雙新裝備融合質變
export const TOWER_EXCLUSIVE_SET_VARIANTS = {
  mg: {
    classic: { ...TOWER_EXCLUSIVE_SET_EFFECTS.mg, variant: 'classic', tag: '原版 3 件' },
    varA:    { icon: '🔫', variant: 'varA', tag: '含壓制消音管', title: '鎮壓風暴', desc: '連續攻擊同一目標第 3 發起，對目標周圍 2.5 格造成壓制震盪（35% 傷害並減速 1.2 秒）' },
    varB:    { icon: '🎯', variant: 'varB', tag: '含曳光標記彈', title: '曳光齊射', desc: '每第 4 發追加 1 發追蹤曳光彈，自動鎖定附近被標記或血量最低的敵人（85% 傷害並延長標記 2 秒）' },
    hybrid:  { icon: '🔥', variant: 'hybrid', tag: '壓制＋曳光融合', title: '全彈壓制', desc: '攻擊已被標記或壓制減速的目標時，射速暫時提升 45% 並附帶 20% 周圍震盪傷害' },
  },
  ice: {
    classic: { ...TOWER_EXCLUSIVE_SET_EFFECTS.ice, variant: 'classic', tag: '原版 3 件' },
    varA:    { icon: '🧊', variant: 'varA', tag: '含永凍晶核', title: '永凍冰原', desc: '寒霜地帶延長至 3.5 秒、半徑擴大至 3.2 格，範圍內敵人每 0.8 秒受到 25% 寒冰傷害' },
    varB:    { icon: '❄️', variant: 'varB', tag: '含霜矛凝結器', title: '極寒處刑', desc: '對減速或凍結敵人每第 3 發改射穿刺冰矛，造成 165% 傷害並延長凍結 0.8 秒' },
    hybrid:  { icon: '💎', variant: 'hybrid', tag: '永凍＋霜矛融合', title: '冰河裂隙', desc: '觸發霜矛斬殺或擊殺受寒敵人時，在原地引爆 3.0 格寒霜波（110% 傷害並凍結周圍敵人 1.0 秒）' },
  },
  cannon: {
    classic: { ...TOWER_EXCLUSIVE_SET_EFFECTS.cannon, variant: 'classic', tag: '原版 3 件' },
    varA:    { icon: '💥', variant: 'varA', tag: '含破片霰彈艙', title: '破片風暴', desc: '爆炸改為向外飛散 5 枚高爆破片（每枚 45% 傷害，範圍擴大至 5.5 格）' },
    varB:    { icon: '🌀', variant: 'varB', tag: '含引力震盪彈', title: '重力奇點', desc: '砲彈落地將 4.0 格內普通敵人強烈聚向爆心並減速 1.8 秒，隨即對聚怪核心追加 55% 內爆傷害' },
    hybrid:  { icon: '💣', variant: 'hybrid', tag: '破片＋引力融合', title: '聚能轟擊', desc: '每次聚怪每拉進 1 名敵人，本次爆炸與破片傷害額外 +12%（最高 +60%）' },
  },
  barracks: {
    classic: { ...TOWER_EXCLUSIVE_SET_EFFECTS.barracks, variant: 'classic', tag: '原版 3 件' },
    varA:    { icon: '❤️', variant: 'varA', tag: '含吸血聖劍', title: '血戰狂潮', desc: '士兵吸血提高至 18% 最大生命，血量低於 60% 時攻速 +40%、傷害 +25%' },
    varB:    { icon: '👢', variant: 'varB', tag: '含震地戰靴', title: '震地鐵壁', desc: '保留正面擋怪能力，且士兵每第 3 次攻擊釋放 3.2 格震地波（80% 傷害並減速 1.8 秒）' },
    hybrid:  { icon: '⚔️', variant: 'hybrid', tag: '聖劍＋戰靴融合', title: '不屈先鋒', desc: '保留正面擋怪能力，每次震地波依命中敵人數回復士兵生命（每命中 1 人回 8% 最大生命）' },
  },
  spikes: {
    classic: { ...TOWER_EXCLUSIVE_SET_EFFECTS.spikes, variant: 'classic', tag: '原版 3 件' },
    varA:    { icon: '🧪', variant: 'varA', tag: '含腐蝕毒液槽', title: '劇毒酸沼', desc: '踩到地刺的敵人護甲腐蝕增傷提高至 +24%，且 4 秒內每秒持續流失 35% 地刺傷害' },
    varB:    { icon: '⚡', variant: 'varB', tag: '含高壓感應板', title: '磁暴地網', desc: '踩中地刺時即使僅 1 名敵人也釋放電弧，連鎖 3.5 格內 2 名敵人（60% 傷害並減速 1.2 秒）' },
    hybrid:  { icon: '☣️', variant: 'hybrid', tag: '毒液＋感應板融合', title: '感電酸蝕', desc: '已受腐蝕的敵人觸發地刺電弧時，電弧傷害提高至 110% 並額外定身 0.9 秒' },
  },
  sniper: {
    classic: { ...TOWER_EXCLUSIVE_SET_EFFECTS.sniper, variant: 'classic', tag: '原版 3 件' },
    varA:    { icon: '💎', variant: 'varA', tag: '含折射鏡片', title: '連環折射', desc: '每次命中都有 60% 機率折射至 7 格內高血量敵人（65% 傷害；擊殺時必觸發 85% 傷害）' },
    varB:    { icon: '🔋', variant: 'varB', tag: '含蓄能電容', title: '過載狙擊', desc: '蓄能等待時間縮短至 1.8 秒，蓄能發射傷害提高至 +85% 且必定暴擊' },
    hybrid:  { icon: '🎯', variant: 'hybrid', tag: '折射＋蓄能融合', title: '蓄能分光', desc: '蓄能必暴擊命中時，同時向周圍 2 名敵人折射 70% 暴擊雷射' },
  },
  aura: {
    classic: { ...TOWER_EXCLUSIVE_SET_EFFECTS.aura, variant: 'classic', tag: '原版 3 件' },
    varA:    { icon: '💫', variant: 'varA', tag: '含暴擊共鳴核', title: '暴擊共振', desc: '光環內砲台暴擊時，周圍友軍傷害增幅提高至 +18%（持續 3 秒）並縮短其冷卻 15%' },
    varB:    { icon: '🔭', variant: 'varB', tag: '含遠距折射陣', title: '廣域折射場', desc: '光環自身覆蓋半徑 +20%，並為友軍提供 +25% 射程增益' },
    hybrid:  { icon: '✨', variant: 'hybrid', tag: '共鳴核＋折射陣融合', title: '全域超頻陣', desc: '兼具 18% 機率協同齊射與友軍 +20% 射程，暴擊共鳴期間友軍攻速額外 +12%' },
  },
  tesla: {
    classic: { ...TOWER_EXCLUSIVE_SET_EFFECTS.tesla, variant: 'classic', tag: '原版 3 件' },
    varA:    { icon: '🔱', variant: 'varA', tag: '含分叉避雷針', title: '雷網分裂', desc: '連鎖分叉機率提升至 65%，兩條支鏈各額外多彈跳 1 名敵人（各 3 人）' },
    varB:    { icon: '💥', variant: 'varB', tag: '含接地爆裂核', title: '超載新星', desc: '帶靜電敵人死亡或靜電持續結束時，引爆 3.2 格雷暴新星（95% 傷害並減速 1.2 秒）' },
    hybrid:  { icon: '⚡', variant: 'hybrid', tag: '避雷針＋爆裂核融合', title: '連鎖雷爆', desc: '每次觸發支鏈分叉時，主目標周圍立即爆發 2.4 格靜電衝擊（55% 傷害並附加靜電）' },
  },
  sky_cannon: {
    classic: { ...TOWER_EXCLUSIVE_SET_EFFECTS.sky_cannon, variant: 'classic', tag: '原版 3 件' },
    varA:    { icon: '🔦', variant: 'varA', tag: '含信號照明彈', title: '軌道標定', desc: '照明區擴大至半徑 4.5 格、持續 5 秒，區內敵人受到全塔傷害 +20%（對飛行怪 +55%；保留全圖射程）' },
    varB:    { icon: '📡', variant: 'varB', tag: '含高空電磁彈', title: '高空脈衝鎖定', desc: '對飛行怪傷害 +60% 並強麻痺 2.2 秒，落點 3.5 格內地面怪同步減速 1.5 秒（保留全圖射程）' },
    hybrid:  { icon: '🛰️', variant: 'hybrid', tag: '照明彈＋電磁彈融合', title: '天基壓制網', desc: '照明區內敵人被擊中時附帶電磁共振（+15% 傷害並減速 1.2 秒，對飛行怪 +65%；保留全圖射程）' },
  },
  flamethrower: {
    classic: { ...TOWER_EXCLUSIVE_SET_EFFECTS.flamethrower, variant: 'classic', tag: '原版 3 件' },
    varA:    { icon: '🛢️', variant: 'varA', tag: '含焦油噴灑器', title: '煉獄油海', desc: '燃燒焦油延長至 4.5 秒，踩在焦油上的敵人受到火焰與燃燒傷害 +30%' },
    varB:    { icon: '🌋', variant: 'varB', tag: '含餘燼爆燃罐', title: '連鎖爆燃', desc: '餘燼爆燃提前至點燃滿 1.4 秒觸發（85% 傷害），並向 2.8 格內擴散點燃' },
    hybrid:  { icon: '🔥', variant: 'hybrid', tag: '焦油＋餘燼融合', title: '焦油引爆', desc: '焦油上的敵人觸發餘燼爆燃時引發 3.0 格大火爆（100% 傷害並震退 0.3 格）' },
  },
  charm: {
    classic: { ...TOWER_EXCLUSIVE_SET_EFFECTS.charm, variant: 'classic', tag: '原版 3 件' },
    varA:    { icon: '🔮', variant: 'varA', tag: '含幻象折鏡', title: '群體叛亂', desc: '雙重魅惑機率提升至 60%，且被魅惑敵人周圍 2.8 格怪物減速 1.5 秒' },
    varB:    { icon: '💔', variant: 'varB', tag: '含心碎咒印', title: '心碎連鎖', desc: '魅惑結束爆發擴大至 3.2 格（120% 傷害），魅惑期間目標受到所有塔傷害 +18%' },
    hybrid:  { icon: '💜', variant: 'hybrid', tag: '折鏡＋咒印融合', title: '鏡像詛咒', desc: '保留被魅惑敵人擋怪能力（最多擋住 3 隻普通怪，不擋 Boss），且其攻擊周圍敵人時附加 15% 易傷咒印（2.5 秒）' },
  },
  miner: {
    classic: { ...TOWER_EXCLUSIVE_SET_EFFECTS.miner, variant: 'classic', tag: '原版 3 件' },
    varA:    { icon: '📡', variant: 'varA', tag: '含深層探礦儀', title: '深層富礦', desc: '金礦偵測範圍再 +1.5 格，金礦鄰近時產金倍率提升至 ×2.4' },
    varB:    { icon: '🛒', variant: 'varB', tag: '含金庫礦車', title: '金庫滿載', desc: '每次採礦額外 +4G；金礦鄰近掉落建材時有 35% 機率多掉 1 塊' },
    hybrid:  { icon: '⛏️', variant: 'hybrid', tag: '探礦＋礦車融合', title: '礦脈共鳴', desc: '金礦鄰近時產金倍率提升至 ×2.5，且每 3 次採礦額外掉落 1 塊地板建材' },
  },
  summoner: {
    classic: { ...TOWER_EXCLUSIVE_SET_EFFECTS.summoner, variant: 'classic', tag: '原版 3 件' },
    varA:    { icon: '🚩', variant: 'varA', tag: '含集結戰旗', title: '聖旗軍團', desc: '盟友血量 +20%，盟友每 3 秒為周圍 3 格內其他盟友回復 4% 血量' },
    varB:    { icon: '👢', variant: 'varB', tag: '含疾行戰靴', title: '疾風衝鋒', desc: '盟友推進速度 +30%，迎擊敵人時首擊傷害 +40%' },
    hybrid:  { icon: '🛡️', variant: 'hybrid', tag: '戰旗＋戰靴融合', title: '聖軍遠征', desc: '保留盟友陣亡聖光爆發，盟友血量 +12%、推進速度 +18%' },
  },
};

export function resolveExclusiveSetVariant(towerType, equippedTemplateIds) {
  const exList = towerType && TOWER_EXCLUSIVE_GEARS[towerType];
  if (!exList || exList.length < 3) return null;
  const idSet = new Set(Array.isArray(equippedTemplateIds) ? equippedTemplateIds : []);
  const equippedEx = exList.filter((id) => idSet.has(id));
  if (equippedEx.length < 3) return null;
  const has3 = exList[3] ? idSet.has(exList[3]) : false;
  const has4 = exList[4] ? idSet.has(exList[4]) : false;
  const variantKey = (has3 && has4) ? 'hybrid' : has3 ? 'varA' : has4 ? 'varB' : 'classic';
  const vMap = TOWER_EXCLUSIVE_SET_VARIANTS[towerType];
  if (vMap && vMap[variantKey]) return vMap[variantKey];
  const base = TOWER_EXCLUSIVE_SET_EFFECTS[towerType];
  return base ? { ...base, variant: 'classic', tag: '原版 3 件' } : null;
}
export const TOWER_EXCLUSIVE_GEARS = Object.fromEntries(
  LOADOUT_TOWERS.map((tk) => [tk, EXCLUSIVE_GEAR_IDS.filter((id) => GEAR_TEMPLATES[id].towerType === tk)])
);
export function isGearAllowedOnTower(gearOrTplId, towerType) {
  const tplId = typeof gearOrTplId === 'string' ? gearOrTplId : (gearOrTplId && gearOrTplId.templateId);
  const tpl = GEAR_TEMPLATES[tplId];
  if (!tpl) return false;
  return !tpl.towerType || tpl.towerType === towerType;
}

export function gearLevelMult(level) {
  const lv = Math.max(0, Math.min(TOWER_GEAR_MAX_LEVEL, Math.floor(Number(level) || 0)));
  return 1 + 0.15 * lv;
}
export function gearUpgradeCost(gear) {
  const r = GEAR_RARITIES[gear && gear.rarity] || GEAR_RARITIES.uncommon;
  const lv = Math.max(0, Math.min(TOWER_GEAR_MAX_LEVEL, Math.floor(Number(gear && gear.level) || 0)));
  return Math.round(r.upgradeBase * (1 + lv * 0.65));
}
export function gearDismantleValue(gear) {
  const r = GEAR_RARITIES[gear && gear.rarity] || GEAR_RARITIES.uncommon;
  const lv = Math.max(0, Math.min(TOWER_GEAR_MAX_LEVEL, Math.floor(Number(gear && gear.level) || 0)));
  return Math.round(r.dismantleBase * (1 + lv * 0.35));
}
export function makeTowerGear(templateId, rarityId = 'uncommon', level = 0, id = null) {
  const tpl = GEAR_TEMPLATES[templateId] || GEAR_TEMPLATES[EXCLUSIVE_GEAR_IDS[Math.floor(Math.random() * EXCLUSIVE_GEAR_IDS.length)]];
  const r = GEAR_RARITIES[rarityId] || GEAR_RARITIES.uncommon;
  const lv = Math.max(0, Math.min(TOWER_GEAR_MAX_LEVEL, Math.floor(Number(level) || 0)));
  return {
    id: id || ('tg_' + (lootSeq++) + '_' + Math.floor(Math.random() * 1e7).toString(36)),
    kind: 'tower_gear',
    templateId: tpl.id,
    name: r.name + '·' + tpl.name,
    rarity: r.id,
    level: lv,
  };
}
export function makeStarterTowerGear() {
  return makeTowerGear('mg_rotary', 'uncommon', 0);
}
export function rollTowerGear(wave = 1, isBoss = false, preferredTowers = null) {
  const w = Math.max(1, Math.floor(Number(wave) || 1));
  // 隨波次與 Boss 提升高品質機率
  let weights;
  if (isBoss) {
    if (w >= 30) weights = [0, 12, 34, 34, 20];
    else if (w >= 20) weights = [0, 22, 40, 28, 10];
    else weights = [5, 35, 38, 18, 4];
  } else {
    if (w >= 25) weights = [18, 30, 28, 18, 6];
    else if (w >= 15) weights = [30, 34, 24, 10, 2];
    else if (w >= 6) weights = [48, 32, 15, 4.5, 0.5];
    else weights = [68, 24, 7, 1, 0];
  }
  const total = weights.reduce((a, b) => a + b, 0);
  let x = Math.random() * total;
  let rarityId = 'uncommon';
  for (let i = 0; i < GEAR_RARITY_IDS.length; i++) {
    x -= weights[i];
    if (x < 0) { rarityId = GEAR_RARITY_IDS[i]; break; }
  }
  return makeTowerGear(randomTemplate(preferredTowers), rarityId, 0);
}
export function normalizeTowerGearItem(g) {
  if (!g || typeof g !== 'object') return null;
  const tpl = GEAR_TEMPLATES[g.templateId];
  const r = GEAR_RARITIES[g.rarity];
  if (!tpl || !r) return null;
  const id = typeof g.id === 'string' && g.id.trim() ? g.id.trim().slice(0, 48) : ('tg_' + (lootSeq++) + '_' + Math.floor(Math.random() * 1e7).toString(36));
  const lv = Math.max(0, Math.min(TOWER_GEAR_MAX_LEVEL, Math.floor(Number(g.level) || 0)));
  const out = { id, kind: 'tower_gear', templateId: tpl.id, name: r.name + '·' + tpl.name, rarity: r.id, level: lv };
  if (g.locked === true) out.locked = true; // 🔒 裝備鎖定狀態隨帳號保存
  return out;
}
export function normalizeTowerGearBag(bag) {
  const out = [];
  const seen = new Set();
  if (!Array.isArray(bag)) return out;
  for (const raw of bag) {
    const g = normalizeTowerGearItem(raw);
    if (!g || seen.has(g.id)) continue;
    seen.add(g.id);
    out.push(g);
    if (out.length >= TOWER_GEAR_MAX_BAG) break;
  }
  return out;
}
export function normalizeTowerGearEquipped(eq, bag) {
  const bagMap = new Map((bag || []).map((g) => [g.id, g]));
  const used = new Set();
  const out = {};
  const src = eq && typeof eq === 'object' ? eq : {};
  for (const tk of LOADOUT_TOWERS) {
    const arr = [];
    if (Array.isArray(src[tk])) {
      for (const id of src[tk]) {
        const g = typeof id === 'string' ? bagMap.get(id) : null;
        if (g && !used.has(id) && isGearAllowedOnTower(g, tk)) {
          used.add(id);
          arr.push(id);
          if (arr.length >= TOWER_GEAR_SLOTS) break;
        }
      }
    }
    out[tk] = arr;
  }
  return out;
}
export function findGearEquippedTower(equipped, gearId) {
  if (!equipped || !gearId) return null;
  for (const tk of LOADOUT_TOWERS) {
    if (Array.isArray(equipped[tk]) && equipped[tk].includes(gearId)) return tk;
  }
  return null;
}
export function getEquippedGearsForTower(bag, equipped, towerType) {
  const ids = equipped && Array.isArray(equipped[towerType]) ? equipped[towerType] : [];
  if (!ids.length || !Array.isArray(bag)) return [];
  const map = new Map(bag.map((g) => [g.id, g]));
  return ids.map((id) => map.get(id)).filter(Boolean).slice(0, TOWER_GEAR_SLOTS);
}

// 計算單件防禦塔裝備的實際數值與說明標籤
export function computeGearStats(gear, towerType = null) {
  const tpl = GEAR_TEMPLATES[gear && gear.templateId];
  const r = GEAR_RARITIES[gear && gear.rarity] || GEAR_RARITIES.uncommon;
  if (!tpl) return { tags: [] };
  const s = r.mult * gearLevelMult(gear.level || 0);
  const st = {
    dmgPct: 0, ratePct: 0, rangePct: 0, critChance: 0, critDmg: 0, splashBonus: 0,
    splitChance: 0, splitDmgRatio: 0,
    chainChance: 0, chainTargets: 0, chainDmgRatio: 0,
    freezeChance: 0, freezeDur: 0,
    killGold: 0, execBonus: 0,
    soldierHpPct: 0, thornsPct: 0,
    tags: [],
  };
  if (tpl.dmgPct) { st.dmgPct = +(tpl.dmgPct * s).toFixed(3); st.tags.push('傷害 +' + Math.round(st.dmgPct * 100) + '%'); }
  if (tpl.ratePct) { st.ratePct = +(tpl.ratePct * s).toFixed(3); st.tags.push('攻速 +' + Math.round(st.ratePct * 100) + '%'); }
  if (tpl.rangePct) { st.rangePct = +(tpl.rangePct * Math.min(2.2, 0.7 + 0.3 * s)).toFixed(3); st.tags.push('射程 +' + Math.round(st.rangePct * 100) + '%'); }
  if (tpl.critChance) { st.critChance = Math.min(0.45, +(tpl.critChance * (0.75 + 0.25 * s)).toFixed(3)); st.tags.push('暴擊率 +' + Math.round(st.critChance * 100) + '%'); }
  if (tpl.critDmg) { st.critDmg = +(tpl.critDmg * (0.75 + 0.25 * s)).toFixed(3); st.tags.push('暴擊傷害 +' + Math.round(st.critDmg * 100) + '%'); }
  if (tpl.splashBonus) { st.splashBonus = +(tpl.splashBonus * (0.75 + 0.25 * s)).toFixed(2); st.tags.push('濺射範圍 +' + st.splashBonus.toFixed(1)); }
  if (tpl.splitChance) {
    st.splitChance = Math.min(0.65, +(tpl.splitChance * (0.75 + 0.25 * s)).toFixed(3));
    st.splitDmgRatio = Math.min(1.0, +(tpl.splitDmgRatio + 0.04 * (r.rank - 1) + 0.015 * (gear.level || 0)).toFixed(2));
    st.tags.push('分裂彈 ' + Math.round(st.splitChance * 100) + '%（' + Math.round(st.splitDmgRatio * 100) + '%傷）');
  }
  if (tpl.chainChance) {
    st.chainChance = Math.min(0.65, +(tpl.chainChance * (0.75 + 0.25 * s)).toFixed(3));
    st.chainTargets = tpl.chainTargets + (r.rank >= 4 ? 1 : 0);
    st.chainDmgRatio = Math.min(0.95, +(tpl.chainDmgRatio + 0.04 * (r.rank - 1) + 0.015 * (gear.level || 0)).toFixed(2));
    st.tags.push('連鎖閃電 ' + Math.round(st.chainChance * 100) + '%（' + st.chainTargets + '目標）');
  }
  if (tpl.freezeChance) {
    st.freezeChance = Math.min(0.50, +(tpl.freezeChance * (0.75 + 0.25 * s)).toFixed(3));
    st.freezeDur = +(tpl.freezeDur + 0.12 * (r.rank - 1) + 0.04 * (gear.level || 0)).toFixed(2);
    st.tags.push('凍結 ' + Math.round(st.freezeChance * 100) + '%（' + st.freezeDur.toFixed(1) + '秒）');
  }
  if (tpl.killGold) {
    st.killGold = Math.max(1, Math.round(tpl.killGold * s));
    st.tags.push('擊殺 +' + st.killGold + 'G');
  }
  if (tpl.orbitalStrikeChance) { st.orbitalStrikeChance = Math.min(0.65, +(tpl.orbitalStrikeChance * (0.75 + 0.25 * s)).toFixed(3)); st.tags.push('🛰️ 衛星二次落彈 ' + Math.round(st.orbitalStrikeChance * 100) + '%'); }
  if (tpl.execBonus) {
    st.execBonus = +(tpl.execBonus * (0.75 + 0.25 * s)).toFixed(3);
    st.tags.push('殘血/Boss 增傷 +' + Math.round(st.execBonus * 100) + '%');
  }
  if (tpl.soldierHpPct) {
    const hpPct = +(tpl.soldierHpPct * s).toFixed(3);
    const thPct = +(tpl.thornsPct * (0.75 + 0.25 * s)).toFixed(3);
    const oDmg = +(tpl.otherDmgPct * s).toFixed(3);
    const oRate = +(tpl.otherRatePct * s).toFixed(3);
    if (towerType === 'summoner' && tpl.towerType === 'summoner') {
      st.soldierHpPct = hpPct;
      st.tags.push('盟友血量 +' + Math.round(hpPct * 100) + '%');
    } else if (towerType === 'barracks') {
      st.soldierHpPct = hpPct; st.thornsPct = thPct;
      st.tags.push('士兵血量 +' + Math.round(hpPct * 100) + '%', '近戰反傷 ' + Math.round(thPct * 100) + '%');
    } else if (towerType && towerType !== 'barracks') {
      st.dmgPct += oDmg; st.ratePct += oRate;
      st.tags.push('傷害 +' + Math.round(oDmg * 100) + '%', '攻速 +' + Math.round(oRate * 100) + '%');
    } else {
      st.soldierHpPct = hpPct; st.thornsPct = thPct;
      st.tags.push('士兵血 +' + Math.round(hpPct * 100) + '% / 反傷 ' + Math.round(thPct * 100) + '%（他塔 傷+' + Math.round(oDmg * 100) + '% 速+' + Math.round(oRate * 100) + '%）');
    }
  }
  return st;
}

// 計算防禦塔在指定等級＋裝備下的完整實戰數值（伺服器戰鬥與前端介面共用，確保 100% 一致）
export function computeTowerCombatStats(towerType, level = 1, equippedGears = [], techBonus = null, onHighland = false, branch = null, personalTech = null) {
  const def = TOWER_DEFS[towerType] || TOWER_DEFS.mg;
  const lv = Math.max(1, Math.min(TOWER_MAX_LEVEL, Math.floor(Number(level) || 1)));
  const lm = towerLevelMult(lv);
  let dmgPct = 0, ratePct = 0, rangePct = 0, critChance = 0, critDmg = 0, splashBonus = 0;
  let splitChance = 0, splitDmgRatio = 0;
  let chainChance = 0, chainTargets = 0, chainDmgRatio = 0;
  let freezeChance = 0, freezeDur = 0;
  let killGold = 0, execBonus = 0;
  let soldierHpPct = 0, thornsPct = 0, orbitalStrikeChance = 0;

  const syn = computeGearSynergies(equippedGears, towerType);
  const traits = [];
  for (const g of equippedGears || []) {
    const gt = g && GEAR_TEMPLATES[g.templateId];
    if (gt && gt.trait && gt.towerType === towerType && !traits.includes(gt.trait)) traits.push(gt.trait);
    const st = computeGearStats(g, towerType);
    const sm = syn.sameMult > 1 && g && g.templateId === syn.sameTpl ? syn.sameMult : 1;
    if (sm !== 1) for (const k of GEAR_BASE_KEYS) if (st[k]) st[k] = st[k] * sm;
    dmgPct += st.dmgPct || 0;
    ratePct += st.ratePct || 0;
    rangePct += st.rangePct || 0;
    critChance += st.critChance || 0;
    critDmg += st.critDmg || 0;
    splashBonus += st.splashBonus || 0;
    if (st.splitChance) { splitChance += st.splitChance; splitDmgRatio = Math.max(splitDmgRatio, st.splitDmgRatio || 0); }
    if (st.chainChance) { chainChance += st.chainChance; chainTargets = Math.max(chainTargets, st.chainTargets || 0); chainDmgRatio = Math.max(chainDmgRatio, st.chainDmgRatio || 0); }
    if (st.freezeChance) { freezeChance += st.freezeChance; freezeDur = Math.max(freezeDur, st.freezeDur || 0); }
    killGold += st.killGold || 0;
    execBonus += st.execBonus || 0;
    soldierHpPct += st.soldierHpPct || 0;
    thornsPct += st.thornsPct || 0;
    orbitalStrikeChance += st.orbitalStrikeChance || 0;
  }

  const synIds = syn.ids;
  if (synIds.includes('bounty_hunter')) dmgPct += 0.18;
  if (synIds.includes('iron_legion')) {
    if (towerType === 'barracks') soldierHpPct += 0.35;
    else if (towerType !== 'aura') dmgPct += 0.22;
  }
  if (synIds.includes('heavy_overclock')) ratePct += 0.20;
  const exclusiveSet = synIds.includes('exclusive_set');
  const exclusiveSetVariant = syn.exclusiveSetVariant || null;
  const exclusiveSetKey = exclusiveSetVariant ? exclusiveSetVariant.variant : null;
  orbitalStrikeChance = Math.min(0.75, +orbitalStrikeChance.toFixed(3));
  if (exclusiveSet && towerType === 'ice') freezeChance += 0.18;
  const innateCrit = def.critChance || 0;
  critChance = Math.min(0.85, +(critChance + innateCrit).toFixed(3));
  let critMult = +(1.5 + critDmg + (def.critDmg || 0)).toFixed(2);
  splitChance = Math.min(0.85, +splitChance.toFixed(3));
  chainChance = Math.min(0.85, +chainChance.toFixed(3));
  freezeChance = Math.min(0.70, +freezeChance.toFixed(3));

  // 防禦塔工學科技加成（建造者的 精密砲台 / 快速裝填 / 鷹眼測距）
  const tb = techBonus && typeof techBonus === 'object' ? techBonus : null;
  const techDmg = tb ? Math.max(0, Number(tb.dmgPct) || 0) : 0;
  const techRate = tb ? Math.max(0, Number(tb.ratePct) || 0) : 0;
  const techRange = tb ? Math.max(0, Number(tb.rangePct) || 0) : 0;
  const activeBranch = (lv >= TOWER_BRANCH_LEVEL && (branch === 'a' || branch === 'b' || branch === 'c' || branch === 'd')) ? branch : null;
  const branchDef = getTowerBranchDef(towerType, activeBranch);
  let damage = Math.max(1, Math.round(def.damage * lm.dmg * (1 + dmgPct) * (1 + techDmg)));
  let totalRate = lm.rate * (1 + ratePct) * (1 + techRate);
  let cooldown = Math.max(0.08, +(def.cooldown / totalRate).toFixed(3));
  let baseRange = towerType === 'spikes'
    ? def.range * (1 + 0.03 * (lv - 1))
    : def.range * lm.range;
  const highlandMult = onHighland ? (1 + HIGHLAND_RANGE_BONUS) : 1;
  const globalRange = !!def.globalRange;
  let range = globalRange ? 999 : +((baseRange * (1 + rangePct) + (towerType === 'spikes' ? splashBonus * 0.45 : 0) + (synIds.includes('heavy_overclock') ? 1.5 : 0)) * (1 + techRange) * highlandMult).toFixed(2);
  let splash = +((def.splash || 0) + ((towerType === 'cannon' || towerType === 'sky_cannon') ? splashBonus : splashBonus > 0 ? splashBonus * 0.85 : 0)).toFixed(2);
  let burnDmg = towerType === 'flamethrower' ? Math.max(1, Math.round((def.burnDmg || 3) * lm.dmg * (1 + dmgPct) * (1 + techDmg))) : 0;
  let burnDur = towerType === 'flamethrower' ? +(def.burnDur || 3.0) : 0;
  let charmDur = towerType === 'charm' ? +((def.charmDur || 4.5) * (1 + rangePct * 0.5)).toFixed(2) : 0;
  let coneAngle = def.coneAngle || 0;
  let slowTime = def.slowTime || 0;

  const allyTier = towerType === 'summoner' ? (lv >= 3 ? 'paladin' : lv === 2 ? 'blademaster' : 'vanguard') : null;
  const tierHpMult = allyTier === 'paladin' ? 1.45 : allyTier === 'blademaster' ? 1.15 : 1.0;
  const tierDmgMult = allyTier === 'paladin' ? 1.50 : allyTier === 'blademaster' ? 1.30 : 1.0;
  const tierAtkCdMult = allyTier === 'blademaster' ? 0.78 : allyTier === 'paladin' ? 0.92 : 1.0;
  let soldierCount = towerType === 'barracks' ? 1 : towerType === 'summoner' ? (def.soldierCount || 3) : 0;
  // 🦸 英雄塔：單一英雄整合舊版 2～4 名士兵的戰力（血量約舊單兵 2.9 倍、攻擊約 3.5 倍）
  let soldierHp = (towerType === 'barracks' || towerType === 'summoner') ? Math.max(10, Math.round((def.soldierHp || 70) * lm.dmg * tierHpMult * (1 + soldierHpPct) * (towerType === 'barracks' ? 2.9 : 1))) : 0;
  let soldierDmg = towerType === 'barracks' ? Math.max(1, Math.round(damage * 3.5)) : towerType === 'summoner' ? Math.max(1, Math.round(damage * tierDmgMult)) : 0;
  let soldierAtkCd = (towerType === 'barracks' || towerType === 'summoner') ? Math.max(0.24, +(((def.soldierAtkCd || 0.85) * tierAtkCdMult) / Math.min(2.6, totalRate)).toFixed(3)) : 0;
  let mineGold = towerType === 'miner' ? Math.max(4, Math.round((def.mineGold || 14) * lm.dmg * (1 + dmgPct) * (1 + techDmg))) : 0;
  let oreRadius = towerType === 'miner' ? +(def.oreRadius || 6.0) : 0;
  let oreFloorChance = towerType === 'miner' ? +(def.oreFloorChance || 0.45) : 0;
  let oreFloorAmount = towerType === 'miner' ? 1 : 0;
  // ⛏️ 挖礦塔專屬裝：深層探礦儀擴大金礦偵測範圍、金砂篩選網提高地板建材掉落率；召喚塔專屬兩件配合效果旗標
  let minerOreBoostMult = 2;
  let minerFlatGold = 0;
  let minerFloorExtraChance = 0;
  let summonerDmgTakenMult = 1;
  let summonerFreshBonus = 0;
  let summonerSpeedMult = 1;
  let summonerAllyDmgMult = 1;
  if (towerType === 'miner') {
    for (const g of equippedGears || []) {
      const gt = g && GEAR_TEMPLATES[g.templateId];
      if (!gt || gt.towerType !== 'miner') continue;
      if (gt.oreRadiusBonus) oreRadius += gt.oreRadiusBonus * TILE_SIZE;
      if (gt.floorChanceBonus) oreFloorChance = Math.min(0.95, oreFloorChance + gt.floorChanceBonus);
    }
    if (synIds.includes('pair_miner_deep')) oreRadius += 0.5 * TILE_SIZE;
    if (exclusiveSet) {
      if (exclusiveSetKey === 'classic' || exclusiveSetKey === 'hybrid') minerOreBoostMult = 2.5;
      else if (exclusiveSetKey === 'varA') { minerOreBoostMult = 2.4; oreRadius += 1.5 * TILE_SIZE; }
      else if (exclusiveSetKey === 'varB') minerFlatGold = 4;
    }
    if (synIds.includes('pair_miner_vault')) minerFlatGold += 3;
  }
  if (towerType === 'summoner') {
    if (synIds.includes('pair_summoner_guard')) summonerDmgTakenMult = 0.88;
    if (synIds.includes('pair_summoner_rally')) summonerFreshBonus = 0.25;
    if (synIds.includes('pair_summoner_swift')) { summonerSpeedMult = 1.15; summonerAllyDmgMult *= 1.08; }
    if (exclusiveSet) {
      if (exclusiveSetKey === 'varA') soldierHp = Math.round(soldierHp * 1.20);
      else if (exclusiveSetKey === 'hybrid') { soldierHp = Math.round(soldierHp * 1.12); summonerSpeedMult *= 1.18; }
      else if (exclusiveSetKey === 'varB') summonerSpeedMult *= 1.30;
    }
  }

  // 套用 Lv.3 分支覺醒數值調整（A 為原版基礎強化補位，B/C/D 為星盤解鎖之特色分支）
  if (activeBranch) {
    if (activeBranch === 'a') {
      if (towerType === 'barracks' || towerType === 'summoner') {
        soldierHp = Math.round(soldierHp * 1.12);
        soldierDmg = Math.round(soldierDmg * 1.12);
      } else if (towerType === 'miner') {
        mineGold = Math.round(mineGold * 1.15);
      } else if (towerType !== 'aura') {
        damage = Math.max(1, Math.round(damage * 1.12));
        cooldown = Math.max(0.08, +(cooldown / 1.08).toFixed(3));
      }
    } else if (towerType === 'mg' && activeBranch === 'c') {
      // 戰鬥機：轉為停機坪，派遣 1 架全場巡航戰鬥機
      range = +(range * 1.45).toFixed(2);
    } else if (towerType === 'ice' && activeBranch === 'b') {
      // 群冰塔：範圍緩速
      splash = Math.max(splash, 3.6);
    } else if (towerType === 'ice' && activeBranch === 'c') {
      // 破綻塔：取消減速與凍結，改為施加破綻（+45% 易傷、+18% 被暴擊）
      slowTime = 0;
      freezeChance = 0;
      freezeDur = 0;
    } else if (towerType === 'cannon' && activeBranch === 'b') {
      // 定時塔：黏著炸藥 2.5 秒或死亡立刻引爆
      splash = +(Math.max(2.6, splash) * 1.25).toFixed(2);
    } else if (towerType === 'cannon' && activeBranch === 'c') {
      // 散射炮：單發傷害較低，同時轟炸射程內最多 16 名敵人
      damage = Math.max(1, Math.round(damage * 0.62));
      splash = +Math.max(1.4, splash * 0.72).toFixed(2);
    } else if (towerType === 'cannon' && activeBranch === 'd') {
      // 推推炮：重砲沿路徑擊退目標與後方敵人
      damage = Math.max(1, Math.round(damage * 1.22));
      cooldown = +(cooldown * 1.12).toFixed(3);
    } else if (towerType === 'barracks' && activeBranch === 'b') {
      // 狂風劍聖：高攻速高暴擊
      soldierAtkCd = Math.max(0.20, +(soldierAtkCd * 0.72).toFixed(3));
      critChance = Math.min(0.95, critChance + 0.18);
    } else if (towerType === 'barracks' && activeBranch === 'c') {
      // 貫空龍騎：遠程破甲投矛（可對空）
      soldierDmg = Math.round(soldierDmg * 1.12);
    } else if (towerType === 'barracks' && activeBranch === 'd') {
      // 炎魔狂戰：重生時間減半、低血狂暴、陣亡自爆
      soldierHp = Math.round(soldierHp * 0.82);
      soldierDmg = Math.round(soldierDmg * 1.22);
      soldierAtkCd = Math.max(0.22, +(soldierAtkCd * 0.85).toFixed(3));
    } else if (towerType === 'spikes' && activeBranch === 'b') {
      cooldown = Math.max(0.25, +(cooldown * 0.75).toFixed(3));
    } else if (towerType === 'sniper' && activeBranch === 'b') {
      critChance = Math.min(0.95, +(critChance + 0.20).toFixed(3));
    } else if (towerType === 'sniper' && activeBranch === 'c') {
      // 棱鏡灼燒：持續雷射升溫
      cooldown = 0.68;
      damage = Math.max(1, Math.round(damage * 0.42));
    } else if (towerType === 'aura' && activeBranch === 'c') {
      range = +(range + 0.8).toFixed(2);
    } else if (towerType === 'tesla' && activeBranch === 'b') {
      damage = Math.max(1, Math.round(damage * 1.25));
    } else if (towerType === 'tesla' && activeBranch === 'c') {
      // 蓄能雷柱：每 3.8 秒降下必暴擊重擊雷柱
      cooldown = 3.8;
      damage = Math.max(1, Math.round(damage * 6.4));
      critChance = 1.0;
    } else if (towerType === 'tesla' && activeBranch === 'd') {
      range = +(range + 1.0).toFixed(2);
      cooldown = +(cooldown * 1.15).toFixed(3);
    } else if (towerType === 'flamethrower' && activeBranch === 'b') {
      range = +(range + 1.8).toFixed(2);
      coneAngle = +(coneAngle * 1.25).toFixed(3);
    } else if (towerType === 'flamethrower' && activeBranch === 'c') {
      // 藍焰熔爐：窄束遠距、高溫融甲、對護盾雙倍
      range = +(range + 2.6).toFixed(2);
      coneAngle = +Math.max(0.32, coneAngle * 0.55).toFixed(3);
      damage = Math.max(1, Math.round(damage * 1.28));
    } else if (towerType === 'flamethrower' && activeBranch === 'd') {
      burnDur = +(burnDur + 1.0).toFixed(2);
    } else if (towerType === 'miner' && activeBranch === 'b') {
      oreFloorChance = 0.80;
      oreFloorAmount = 2;
    } else if (towerType === 'miner' && activeBranch === 'c') {
      mineGold = Math.max(4, Math.round(mineGold * 0.72));
      range = Math.max(range, 7.2);
    } else if (towerType === 'summoner' && activeBranch === 'b') {
      cooldown = Math.max(2.0, +(cooldown * 0.70).toFixed(3));
      soldierDmg = Math.round(soldierDmg * 1.18);
      soldierAtkCd = Math.max(0.20, +(soldierAtkCd * 0.88).toFixed(3));
    } else if (towerType === 'summoner' && activeBranch === 'c') {
      soldierHp = Math.round(soldierHp * 0.82);
      soldierDmg = Math.round(soldierDmg * 1.18);
    } else if (towerType === 'summoner' && activeBranch === 'd') {
      soldierCount = 1;
      soldierHp = Math.round(soldierHp * 2.5);
      soldierDmg = Math.round(soldierDmg * 2.15);
      soldierAtkCd = Math.max(0.55, +(soldierAtkCd * 1.35).toFixed(3));
      summonerSpeedMult = +(summonerSpeedMult * 0.88).toFixed(3);
    }
  }
  // 🌟 4 向分支星盤加成（A 線常駐基礎數值 ＋ 已選 B/C/D 分支專屬強化）
  const pt = personalTech && typeof personalTech === 'object' && personalTech.active ? personalTech : null;
  const ptSplashDmg = pt ? (pt.splashDmg || 0) : 0;
  const brPt = (pt && activeBranch && pt.br && pt.br[activeBranch]) ? pt.br[activeBranch] : null;
  if (pt) {
    if (pt.dmg) damage = Math.max(1, Math.round(damage * (1 + pt.dmg)));
    if (pt.rate) cooldown = Math.max(towerType === 'miner' || towerType === 'summoner' ? 1.2 : 0.06, +(cooldown / (1 + pt.rate)).toFixed(3));
    if (pt.range && !globalRange) range = +(range * (1 + pt.range)).toFixed(2);
    if (pt.crit) critChance = Math.min(0.95, +(critChance + pt.crit).toFixed(3));
    if (pt.splash && splash > 0) splash = +(splash * (1 + pt.splash)).toFixed(2);
    if (pt.slowTime && slowTime) slowTime = +(slowTime * (1 + pt.slowTime)).toFixed(2);
    if (pt.burnDurAdd && burnDur) burnDur = +(burnDur + pt.burnDurAdd).toFixed(2);
    if (pt.charmDur && charmDur) charmDur = +(charmDur * (1 + pt.charmDur)).toFixed(2);
    if (towerType === 'barracks' || towerType === 'summoner') {
      if (pt.soldierHp) soldierHp = Math.max(10, Math.round(soldierHp * (1 + pt.soldierHp)));
      if (pt.soldierDmg) soldierDmg = Math.max(1, Math.round(soldierDmg * (1 + pt.soldierDmg)));
      else if (pt.dmg) soldierDmg = Math.max(1, Math.round(soldierDmg * (1 + pt.dmg)));
    }
    if (towerType === 'barracks' && pt.heroRespawnRed) {
      cooldown = Math.max(2.0, +(cooldown * (1 - pt.heroRespawnRed)).toFixed(3));
    }
    if (towerType === 'miner') {
      if (pt.minerFlatGold) minerFlatGold += pt.minerFlatGold;
      if (pt.oreRadius) oreRadius = +(oreRadius + pt.oreRadius * TILE_SIZE).toFixed(2);
      if (pt.floorChance) oreFloorChance = Math.min(0.95, +(oreFloorChance + pt.floorChance).toFixed(3));
    }
    // 分支專屬數值（僅於局內實際選中該分支時生效）
    if (brPt) {
      if (towerType === 'cannon' && activeBranch === 'c' && brPt.cannonScatterBonus) {
        damage = Math.max(1, Math.round(damage * ((0.62 + brPt.cannonScatterBonus) / 0.62)));
      }
      if (towerType === 'tesla' && activeBranch === 'c' && brPt.teslaPillarCdRed) {
        cooldown = Math.max(2.0, +(cooldown - brPt.teslaPillarCdRed).toFixed(2));
      }
      if (towerType === 'summoner' && activeBranch === 'b' && brPt.sumRushCdRed) {
        cooldown = Math.max(1.8, +(cooldown * (1 - brPt.sumRushCdRed)).toFixed(3));
      }
      if (towerType === 'ice' && activeBranch === 'b' && brPt.iceAoeRadAdd) {
        splash = +(splash + brPt.iceAoeRadAdd).toFixed(2);
      }
    }
  }
  if (towerType === 'barracks') thornsPct = Math.min(0.45, thornsPct);
  if (towerType === 'miner') cooldown = 0;
  const aps = cooldown > 0 ? +(1 / cooldown).toFixed(2) : 0;

  const effects = [];
  if (splitChance > 0) effects.push('💠 分裂彈 ' + Math.round(splitChance * 100) + '%（' + Math.round(splitDmgRatio * 100) + '%傷）');
  if (chainChance > 0) effects.push('⚡ 連鎖閃電 ' + Math.round(chainChance * 100) + '%（彈跳 ' + chainTargets + ' 目標）');
  if (freezeChance > 0) effects.push('❄️ 凍結 ' + Math.round(freezeChance * 100) + '%（' + freezeDur.toFixed(1) + '秒）');
  if (killGold > 0) effects.push('💰 擊殺額外 +' + killGold + 'G');
  if (execBonus > 0) effects.push('🎯 殘血 / Boss 處決 +' + Math.round(execBonus * 100) + '% 傷害');
  if (thornsPct > 0 && towerType === 'barracks') effects.push('🚩 英雄反傷 ' + Math.round(thornsPct * 100) + '%');
  if (splash > 0 && towerType !== 'cannon' && towerType !== 'spikes' && towerType !== 'barracks') effects.push('💥 附帶範圍濺射（半徑 ' + splash.toFixed(1) + '）');
  if (def.bossBonus) effects.push('🎯 對 Boss 額外 +' + Math.round(def.bossBonus * 100) + '% 傷害');
  if (innateCrit) effects.push('💥 天生暴擊 ' + Math.round(innateCrit * 100) + '%');
  if (def.chainJumps) effects.push('⚡ 天生電弧連鎖 ' + def.chainJumps + ' 名敵人＋麻痺 ' + def.paralyze + ' 秒');
  if (orbitalStrikeChance > 0) effects.push('🛰️ 衛星二次落彈 ' + Math.round(orbitalStrikeChance * 100) + '%（轟炸全圖最高血量目標）');
  const baseEffects = [];
  const gearEffects = [];
  if (towerType === 'sky_cannon') {
    const skyAntiAirText = exclusiveSetKey === 'classic' ? '+80%' : exclusiveSetKey === 'hybrid' ? '+65%' : exclusiveSetKey === 'varB' ? '+60%' : exclusiveSetKey === 'varA' ? '+55%' : '+35%';
    baseEffects.push('🛰️ 全地圖射程・可攻擊飛行怪（對飛行怪 ' + skyAntiAirText + ' 傷害・濺射 ' + splash.toFixed(1) + '）');
  }
  if (towerType === 'flamethrower') baseEffects.push('🔥 扇形烈焰＋持續灼燒 ' + burnDmg + '/秒（' + burnDur.toFixed(1) + '秒）');
  if (towerType === 'charm') baseEffects.push('💜 魅惑普通敵人 ' + charmDur.toFixed(1) + ' 秒，使其轉身沿路徑往前迎敵並化為路障肉盾，擋住後面最多 3 隻普通怪（不擋 Boss）；對 Boss 3 倍傷害＋減速；結束後 6 秒免疫魅惑');
  if (onHighland) baseEffects.push('🏔️ 高地加成：射程 +20%');
  if (branchDef) baseEffects.push(branchDef.icon + ' 升級分支【' + branchDef.name + '】：' + branchDef.desc);
  if (exclusiveSet && exclusiveSetVariant) gearEffects.push('👑 三件套【' + exclusiveSetVariant.title + '】：' + exclusiveSetVariant.desc);
  for (const tr of traits) if (GEAR_TRAIT_DESC[tr]) gearEffects.push('✨ ' + GEAR_TRAIT_DESC[tr]);
  // 保留原本 effects 相容性，同時讓面板可區分基礎戰鬥標籤與裝備效果
  const combatEffects = [...effects.filter((e) => !e.startsWith('✨ ') && !e.startsWith('👑 ')), ...baseEffects];
  effects.push(...baseEffects, ...gearEffects);
  if (synIds.includes('storm_chain')) { chainTargets += 2; if (chainChance <= 0) { chainChance = 1; chainDmgRatio = 0.5; } }
  if (synIds.includes('pair_cannon_vortex')) splash = +(splash + 0.4).toFixed(2);

  return {
    towerType, level: lv, branch: activeBranch, branchDef, damage, cooldown, aps, range, globalRange, splash, exclusiveSet, exclusiveSetVariant, exclusiveSetKey, orbitalStrikeChance, traits, combatEffects, gearEffects,
    techBonus: (techDmg || techRate || techRange) ? { dmgPct: +techDmg.toFixed(3), ratePct: +techRate.toFixed(3), rangePct: +techRange.toFixed(3) } : null,
    critChance, critMult,
    splitChance, splitDmgRatio,
    chainChance, chainTargets, chainDmgRatio,
    freezeChance, freezeDur,
    killGold, execBonus,
    soldierCount, soldierHp, soldierDmg, soldierAtkCd, allyTier, mineGold, oreRadius, oreFloorChance, oreFloorAmount, thornsPct, minerOreBoostMult, minerFlatGold, minerFloorExtraChance, summonerDmgTakenMult, summonerFreshBonus, summonerSpeedMult, summonerAllyDmgMult,
    slow: def.slow || 0, slowTime,
    burnDmg, burnDur, charmDur, coneAngle,
    effects,
    synergies: synIds, synergyList: syn.active, synergyHints: syn.hints,
    bossBonus: def.bossBonus || 0,
    chainJumps: def.chainJumps || 0, chainRatio: def.chainRatio || 0, paralyze: def.paralyze || 0,
    shatterCrit: synIds.includes('shatter_exec'),
    splitCanChain: synIds.includes('storm_chain'),
    bountyGold: synIds.includes('bounty_hunter') ? 40 : 0,
    critShock: synIds.includes('heavy_overclock'),
    legionCleave: synIds.includes('iron_legion') && towerType === 'barracks',
    gearRatePct: +ratePct.toFixed(3), gearCritChance: +critChance.toFixed(3), gearCritDmg: +critDmg.toFixed(3),
    personalTech: pt, ptSplashDmg,
  };
}

export function makeLootItem(kind, level, weaponType) {
  const id = newItemId();
  if (kind === 'hammer') return { id, kind: 'hammer', level: 1, name: HAMMER_NAME };
  if (kind === 'tower_gear') return makeTowerGear(weaponType, typeof level === 'string' ? level : 'uncommon', 0, id);
  const r = RARITIES[level] || RARITIES[1];
  const def = WEAPON_DEFS[weaponType] || WEAPON_DEFS.rifle;
  return {
    id, kind: 'weapon', weaponType: def.type, slot: def.slot, level: r.level,
    name: r.name + def.name + ' Lv' + r.level, damage: Math.round(def.baseDamage * r.dmgMult),
    fireCd: def.fireCd, maxAmmo: def.maxAmmo || 0,
  };
}
// 舊存檔相容：已移除的屬性石（tower_core / attribute）安全忽略回傳 null
export function normalizeItem(it) {
  if (!it || typeof it !== 'object') return null;
  if (it.kind === 'tower_core' || it.kind === 'attribute') return null;
  return it;
}
function rollLevel(wts) {
  const total = wts.reduce((a, b) => a + b, 0);
  let x = Math.random() * total, level = 1;
  for (let i = 0; i < wts.length; i++) { x -= wts[i]; if (x < 0) { level = i + 1; break; } }
  return level;
}
export const HAMMER_DROP_SHARE = 0.25;
export function rollLootDrop(difficulty, guaranteedHigh = false) {
  const wts = guaranteedHigh ? LEVEL_WEIGHTS.high : (LEVEL_WEIGHTS[difficulty] || LEVEL_WEIGHTS.easy);
  const x = Math.random();
  if (!guaranteedHigh && x < HAMMER_DROP_SHARE) return makeLootItem('hammer', 1);
  const level = rollLevel(wts);
  const guns = ['rifle', 'shotgun', 'sniper', 'blade'];
  return makeLootItem('weapon', Math.min(4, level), guns[Math.floor(Math.random() * guns.length)]);
}

// ---------- 賣出價格 ----------
export const SELL_PRICES = { 1: 25, 2: 50, 3: 90, 4: 150, 5: 240 };
export const HAMMER_SELL_PRICE = 40;
export function sellPrice(it) {
  if (!it) return 0;
  if (it.kind === 'hammer') return HAMMER_SELL_PRICE;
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
  // 五大種族領主 Boss（正式實裝）
  demon_boss:  { kind: 'demon_boss',  race: 'demon',  name: '魔族領主・燼心君主', icon: '🔥', color: '#ef4444', hex: 0xef4444, skill: '焦土衝擊', skillTag: '灼燒砲塔・半血狂暴' },
  insect_boss: { kind: 'insect_boss', race: 'insect', name: '蟲族領主・孢母女皇', icon: '🐛', color: '#22c55e', hex: 0x22c55e, skill: '寄生孵化', skillTag: '灑出工蟲・潛地突襲' },
  dragon_boss: { kind: 'dragon_boss', race: 'dragon', name: '龍族領主・古鱗霸龍', icon: '🐉', color: '#f59e0b', hex: 0xf59e0b, skill: '龍威咆哮', skillTag: '黑金重甲・震懾砲塔' },
  alien_boss:  { kind: 'alien_boss',  race: 'alien',  name: '外星領主・收割矩陣零號', icon: '👽', color: '#38bdf8', hex: 0x38bdf8, skill: '超載折躍', skillTag: '一次厚盾・干擾折躍' },
  sky_boss:    { kind: 'sky_boss',    race: 'sky',    name: '天空領主・嵐翼聖隼', icon: '☁️', color: '#a78bfa', hex: 0xa78bfa, skill: '風暴俯衝', skillTag: '高低循環・低空破綻' },
  // 舊版 Boss（封存備用，不出現在正式關卡與圖鑑）
  boss_lava: { kind: 'boss_lava', name: '熔岩巨像', icon: '🔥', color: '#ff5722', hex: 0xff5722, skill: '熔岩震地', skillTag: '震地癱瘓砲台', archived: true },
  boss_frost: { kind: 'boss_frost', name: '極寒領主', icon: '❄️', color: '#40c4ff', hex: 0x40c4ff, skill: '寒霜光環', skillTag: '減速砲台・半血護盾', archived: true },
  boss_void: { kind: 'boss_void', name: '虛空召喚師', icon: '🟣', color: '#c084fc', hex: 0xa855f7, skill: '虛空裂隙', skillTag: '召喚哥布林', archived: true },
};
export const BOSS_KINDS = ['demon_boss', 'insect_boss', 'dragon_boss', 'alien_boss', 'sky_boss', 'boss_lava', 'boss_frost', 'boss_void'];
export const isBossKind = (k) => BOSS_KINDS.includes(k) || isRacialBossKind(k);
export function bossForWave(w) {
  if (!w || w % 10 !== 0) return null;
  const cycleIdx = Math.floor(w / 10 - 1) % RACIAL_BOSS_KEYS.length;
  const tier = Math.floor((w - 1) / 30) + 1;
  return { kind: RACIAL_BOSS_KEYS[cycleIdx], cycleIdx, tier };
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
  // ⚔️ 角色戰鬥
  atk: { tier: 1, id: 'atk', group: 'player', branch: 'combat', name: '火力強化', icon: '⚔️', max: 10, base: 15, step: 15, per: 0.06, desc: '職業技能傷害 +6% / 級' },
  hp: { tier: 1, id: 'hp', group: 'player', branch: 'combat', name: '體魄強化', icon: '❤️', max: 10, base: 15, step: 15, per: 15, desc: '最大生命 +15 / 級' },
  spd: { tier: 1, id: 'spd', group: 'player', branch: 'combat', name: '迅捷步伐', icon: '👟', max: 5, base: 20, step: 20, per: 0.04, desc: '移動速度 +4% / 級' },
  p_crit: { tier: 2, id: 'p_crit', group: 'player', branch: 'combat', name: '致命一擊', icon: '💥', max: 5, base: 25, step: 25, per: 0.04, desc: '職業技能暴擊率 +4% / 級（暴擊傷害 ×1.6）' },
  p_leech: { tier: 2, id: 'p_leech', group: 'player', branch: 'combat', name: '嗜血回復', icon: '❤️', max: 5, base: 20, step: 20, per: 2, desc: '角色親自擊殺怪物回復 +2 HP / 級' },
  k_wargod: { tier: 3, id: 'k_wargod', group: 'player', branch: 'combat', keystone: true, reqBranchPts: 15, name: '終極天賦・戰神降臨', icon: '🏆', max: 1, base: 80, step: 0, per: 1, desc: '職業技能命中敵人時，周圍 7 格內所有友方防禦塔獲得 3 秒「戰神鼓舞」攻速 +15%' },
  // 🏰 防禦塔工學
  t_dmg: { tier: 1, id: 't_dmg', group: 'tower', branch: 'tower', name: '精密砲台', icon: '🔧', max: 10, base: 15, step: 15, per: 0.04, desc: '所有防禦塔基礎傷害 +4% / 級' },
  t_spd: { tier: 1, id: 't_spd', group: 'tower', branch: 'tower', name: '快速裝填', icon: '⚡', max: 10, base: 15, step: 15, per: 0.03, desc: '所有防禦塔攻擊速度 +3% / 級' },
  t_rng: { tier: 2, id: 't_rng', group: 'tower', branch: 'tower', name: '鷹眼測距', icon: '🔭', max: 5, base: 20, step: 20, per: 0.03, desc: '所有防禦塔射程 +3% / 級' },
  t_core: { tier: 2, id: 't_core', group: 'tower', branch: 'tower', name: '核心加固', icon: '💎', max: 5, base: 20, step: 20, per: 3, desc: '基地水晶最大血量 +3 / 級（多人取房內最高等級）' },
  k_artisan: { tier: 3, id: 'k_artisan', group: 'tower', branch: 'tower', keystone: true, reqBranchPts: 15, name: '終極天賦・工匠大師', icon: '🏆', max: 1, base: 80, step: 0, per: 1, desc: '每場戰鬥開局免費多帶 1 把強化鎚' },
  // 💰 經濟與刷寶
  gold: { tier: 1, id: 'gold', group: 'player', branch: 'econ', name: '初始資金', icon: '💰', max: 5, base: 20, step: 20, per: 40, desc: '開局金幣 +40G / 級' },
  luck: { tier: 1, id: 'luck', group: 'player', branch: 'econ', name: '幸運尋寶', icon: '🍀', max: 5, base: 25, step: 25, per: 0.10, desc: '掉落與強化鎚機率 +10% / 級' },
  e_bounty: { tier: 2, id: 'e_bounty', group: 'econ', branch: 'econ', name: '波末賞金', icon: '💰', max: 5, base: 20, step: 20, per: 0.08, desc: '撿取地上金幣與每波結束「三選一」卡片的金幣 +8% / 級' },
  e_refund: { tier: 2, id: 'e_refund', group: 'econ', branch: 'econ', name: '精準拆解', icon: '♻️', max: 5, base: 25, step: 25, per: 0.05, desc: '拆塔退費比例 +5% / 級（70% → 最高 95%）' },
  e_appraise: { tier: 2, id: 'e_appraise', group: 'econ', branch: 'econ', name: '鑑定大師', icon: '🔮', max: 5, base: 25, step: 25, per: 0.05, desc: '種族魔核掉落率與史詩以上植核鑑定機率 +5% / 級' },
  e_smith: { tier: 2, id: 'e_smith', group: 'econ', branch: 'econ', name: '植核工匠', icon: '🌱', max: 5, base: 25, step: 25, per: 0.04, desc: '防禦塔科技樹與植核重洗材料消耗 -4% / 級' },
  k_hunter: { tier: 3, id: 'k_hunter', group: 'econ', branch: 'econ', keystone: true, reqBranchPts: 10, name: '終極天賦・寶藏獵人', icon: '🏆', max: 1, base: 80, step: 0, per: 1, desc: '豐收結算時 35% 機率額外獲得 1 顆種族魔核與核心素材包' },
  // 🗺️ 地形勘探（多人房自動取全隊最高等級）
  terrain_overclock: { tier: 1, id: 'terrain_overclock', group: 'terrain', branch: 'terrain', name: '金色超頻格', icon: '⚡', max: 3, base: 20, step: 20, per: 1, desc: '開局生成 1 / 2 / 3 格金色超頻格，蓋在上面的防禦塔攻速 +20% / +35% / +50%（多人取全隊最高）' },
  terrain_gold_ore:  { tier: 1, id: 'terrain_gold_ore',  group: 'terrain', branch: 'terrain', name: '發光金礦石', icon: '💎', max: 3, base: 20, step: 20, per: 1, desc: '開局生成 1 / 2 / 3 座金礦石，鄰近挖礦塔產金 ×1.6 / ×2.0 / ×2.5，擊破獲更多金幣與建材（多人取全隊最高）' },
  terrain_highland:  { tier: 1, id: 'terrain_highland',  group: 'terrain', branch: 'terrain', name: '天然高地',   icon: '⛰️', max: 3, base: 20, step: 20, per: 1, desc: '開局生成 1 / 2 / 3 格隨機高地，高地防禦塔射程 +25% / +30% / +35% 且傷害 +6% / +12% / +18%（多人取全隊最高）' },
  terrain_curse:     { tier: 1, id: 'terrain_curse',     group: 'terrain', branch: 'terrain', name: '詛咒地格',   icon: '🟣', max: 3, base: 20, step: 20, per: 1, desc: '開局生成 1 / 2 / 3 格詛咒沼澤，經過怪物緩速並易傷 +15% / +25% / +35%（多人取全隊最高）' },
  terrain_power:     { tier: 1, id: 'terrain_power',     group: 'terrain', branch: 'terrain', name: '聚能增幅格', icon: '🔥', max: 3, base: 20, step: 20, per: 1, desc: '開局生成 1 / 2 / 3 格聚能增幅格，蓋在上面的防禦塔傷害 +18% / +30% / +42%（多人取全隊最高）' },
  terrain_heal:      { tier: 1, id: 'terrain_heal',      group: 'terrain', branch: 'terrain', name: '翠綠治癒泉', icon: '💚', max: 3, base: 20, step: 20, per: 1, desc: '開局生成 1 / 2 / 3 格翠綠治癒泉，玩家站上去每秒回復 6% / 10% / 15% 最大生命（多人取全隊最高）' },
};
export const TECH_BRANCHES = {
  combat: { id: 'combat', name: '角色戰鬥', icon: '⚔️' },
  tower: { id: 'tower', name: '防禦塔工學', icon: '🏰' },
  econ: { id: 'econ', name: '經濟與刷寶', icon: '💰' },
  terrain: { id: 'terrain', name: '地形勘探', icon: '🗺️' },
};
export const TECH_BRANCH_IDS = ['combat', 'tower', 'econ', 'terrain'];
export const TERRAIN_TECH_IDS = [
  'terrain_overclock', 'terrain_gold_ore', 'terrain_highland',
  'terrain_curse', 'terrain_power', 'terrain_heal',
];
export const TERRAIN_TECH_TABLE = {
  terrain_overclock: { count: [0, 1, 2, 3], haste: [0, 0.20, 0.35, 0.50] },
  terrain_gold_ore:  { count: [0, 1, 2, 3], oreBoostMult: [1.0, 1.6, 2.0, 2.5], goldBonusMult: [1.0, 1.0, 1.3, 1.65], floorBonus: [0, 2, 3, 4] },
  terrain_highland:  { count: [0, 1, 2, 3], rangeBonus: [HIGHLAND_RANGE_BONUS, 0.25, 0.30, 0.35], dmgBonus: [0, 0.06, 0.12, 0.18] },
  terrain_curse:     { count: [0, 1, 2, 3], slow: [0, 0.30, 0.30, 0.35], vuln: [0, 0.15, 0.25, 0.35] },
  terrain_power:     { count: [0, 1, 2, 3], dmgBonus: [0, 0.18, 0.30, 0.42] },
  terrain_heal:      { count: [0, 1, 2, 3], healPctPerSec: [0, 0.06, 0.10, 0.15] },
};
export function terrainTechValues(id, lv) {
  const t = TERRAIN_TECH_TABLE[id];
  const k = Math.max(0, Math.min(3, Math.floor(Number(lv) || 0)));
  if (!t) return null;
  const out = { level: k };
  for (const [key, arr] of Object.entries(t)) out[key] = arr[k];
  return out;
}
export const PLAYER_TECH_IDS = ['atk', 'hp', 'spd', 'gold', 'luck'];
export const TECH_IDS = Object.keys(TECH_NODES);
export function techLevel(tree, id) {
  const n = TECH_NODES[id]; if (!n) return 0;
  const v = tree && typeof tree === 'object' ? Number(tree[id]) : 0;
  return Math.max(0, Math.min(n.max, Math.floor(v) || 0));
}
export function techCost(id, lv) { const n = TECH_NODES[id]; return n ? n.base + lv * n.step : Infinity; }
// 已移除的「玩家塔」科技節點（原公式 base/step/max 保留，用來精準計算退還鑽石）
export const REMOVED_PTOWER_TECH = {
  pt_dmg: { max: 10, base: 15, step: 15 },
  pt_spd: { max: 8, base: 15, step: 15 },
  pt_rng: { max: 5, base: 20, step: 20 },
  pt_spl: { max: 5, base: 25, step: 25 },
};
// 若科技樹含舊玩家塔節點：依原公式 cost(lv)=base+lv*step 加總已花費鑽石並移除這些 key。
// 回傳 { changed, refund, tree }；沒有舊節點時 changed=false。
export function refundRemovedPlayerTowerTech(tree) {
  const src = tree && typeof tree === 'object' ? tree : {};
  const out = { ...src };
  let refund = 0, changed = false;
  for (const [id, n] of Object.entries(REMOVED_PTOWER_TECH)) {
    if (!(id in out)) continue;
    const lv = Math.max(0, Math.min(n.max, Math.floor(Number(out[id])) || 0));
    for (let k = 0; k < lv; k++) refund += n.base + k * n.step;
    delete out[id];
    changed = true;
  }
  return { changed, refund, tree: out };
}
export function techBonuses(tree) {
  const L = (id) => techLevel(tree, id);
  return {
    dmgMult: 1 + TECH_NODES.atk.per * L('atk'),
    maxHp: 100 + TECH_NODES.hp.per * L('hp'),
    speedMult: 1 + TECH_NODES.spd.per * L('spd'),
    startGold: START_GOLD + TECH_NODES.gold.per * L('gold'),
    luckMult: 1 + TECH_NODES.luck.per * L('luck'),
  };
}

// ---------- 3 大分支科技樹輔助 ----------
export const PLAYER_CRIT_MULT = 1.6;
export const WARGOD_RADIUS_TILES = 7;
export const WARGOD_DURATION = 3;
export const WARGOD_RATE = 0.15;
export const HUNTER_EXTRA_CHANCE = 0.35;
export const BASE_REFUND_RATE = 0.7;
// 本分支普通節點（不含終極天賦）已點的總等級
export function getBranchPoints(tree, branch) {
  let sum = 0;
  for (const n of Object.values(TECH_NODES)) if (n.branch === branch && !n.keystone) sum += techLevel(tree, n.id);
  return sum;
}
export function branchKeystone(branch) {
  return Object.values(TECH_NODES).find((n) => n.branch === branch && n.keystone) || null;
}
// 購買前置檢查：終極天賦需本分支點數達標。回傳 null 表示可購買，否則為拒絕原因
export function techRequirementError(tree, id) {
  const n = TECH_NODES[id];
  if (!n || !n.keystone) return null;
  const pts = getBranchPoints(tree, n.branch);
  if (pts >= n.reqBranchPts) return null;
  const b = TECH_BRANCHES[n.branch];
  return '需要「' + b.name + '」分支點滿 ' + n.reqBranchPts + ' 級才能解鎖（目前 ' + pts + '/' + n.reqBranchPts + '）';
}
// ---------- 全域科技樹綁定玩家等級（20261223d）：不再消耗鑽石，每升 1 級 +2 點，每升 1 級節點消耗 1 點 ----------
export const GLOBAL_TECH_POINTS_PER_LEVEL = 2;
export const GLOBAL_TECH_MAX_LEVEL = 50;
export const GLOBAL_TECH_POINT_CAP = 60; // 方案 A：有限天賦點上限（含地形勘探總節點 116 級，上限 60 點促使流派取捨且不溢位）
export function globalTechTotalPointsForLevel(level) {
  const lv = Math.max(1, Math.min(GLOBAL_TECH_MAX_LEVEL, Math.floor(Number(level) || 1)));
  return Math.min(GLOBAL_TECH_POINT_CAP, Math.max(0, (lv - 1) * GLOBAL_TECH_POINTS_PER_LEVEL));
}
export const GLOBAL_TECH_MAX_POINTS = GLOBAL_TECH_POINT_CAP; // 50
export function globalTechSpentPoints(tree) {
  let sum = 0;
  for (const id of Object.keys(TECH_NODES)) sum += techLevel(tree, id);
  return sum;
}
export function globalTechAvailablePoints(tree, playerLevel) {
  return Math.max(0, globalTechTotalPointsForLevel(playerLevel) - globalTechSpentPoints(tree));
}
export const GLOBAL_TECH_TIER_REQ_LV = { 1: 1, 2: 10, 3: 25 };
export const GLOBAL_TECH_TIER2_BRANCH_PTS = 6;
export const GLOBAL_TECH_TIER_NAMES = { 1: '基礎', 2: '中階', 3: '終極' };
export function globalTechTier(id) { const n = TECH_NODES[id]; return n ? (n.tier || (n.keystone ? 3 : 1)) : 0; }
// 本分支第 1 層（基礎）節點已投入點數
export function getBranchTier1Points(tree, branch) {
  let sum = 0;
  for (const n of Object.values(TECH_NODES)) if (n.branch === branch && globalTechTier(n.id) === 1) sum += techLevel(tree, n.id);
  return sum;
}
// 前後端共用：檢查某節點能否升級 1 級。回傳 { ok, error, lock, ... }
export function checkGlobalTechUpgrade(tree, nodeId, playerLevel) {
  const id = String(nodeId || '');
  const n = TECH_NODES[id];
  if (!n) return { ok: false, lock: 'unknown', error: '未知的科技項目' };
  const lv = techLevel(tree, id);
  const tier = globalTechTier(id);
  const reqLv = GLOBAL_TECH_TIER_REQ_LV[tier] || 1;
  const plv = Math.max(1, Math.floor(Number(playerLevel) || 1));
  const total = globalTechTotalPointsForLevel(plv);
  const spent = globalTechSpentPoints(tree);
  const avail = Math.max(0, total - spent);
  const b = TECH_BRANCHES[n.branch];
  const info = { nodeId: id, level: lv, tier, reqLv, playerLevel: plv, total, spent, avail, cap: GLOBAL_TECH_POINT_CAP };
  if (lv >= n.max) return { ...info, ok: false, lock: 'maxed', error: n.name + (n.keystone ? ' 已經啟用了' : ' 已經滿級了') };
  if (plv < reqLv) return { ...info, ok: false, lock: 'level', error: '需角色 Lv.' + reqLv + ' 才能解鎖' + GLOBAL_TECH_TIER_NAMES[tier] + '節點（目前 Lv.' + plv + '）' };
  if (tier === 2) {
    const t1 = getBranchTier1Points(tree, n.branch);
    if (t1 < GLOBAL_TECH_TIER2_BRANCH_PTS) return { ...info, ok: false, lock: 'branch', error: '需先在「' + b.name + '」基礎節點投入 ' + GLOBAL_TECH_TIER2_BRANCH_PTS + ' 點（目前 ' + t1 + '/' + GLOBAL_TECH_TIER2_BRANCH_PTS + '）' };
  }
  if (tier === 3) {
    const pts = getBranchPoints(tree, n.branch);
    if (pts < n.reqBranchPts) return { ...info, ok: false, lock: 'branch', error: '需要「' + b.name + '」分支點滿 ' + n.reqBranchPts + ' 級才能解鎖（目前 ' + pts + '/' + n.reqBranchPts + '）' };
  }
  if (spent >= GLOBAL_TECH_POINT_CAP) return { ...info, ok: false, lock: 'cap', error: '已達玩家天賦點上限（' + spent + '/' + GLOBAL_TECH_POINT_CAP + '），可點「↺ 重置天賦」重新配點' };
  if (avail < 1) return { ...info, ok: false, lock: 'points', error: '天賦點不足（角色每升 1 級可獲得 ' + GLOBAL_TECH_POINTS_PER_LEVEL + ' 點，上限 ' + GLOBAL_TECH_POINT_CAP + ' 點）' };
  return { ...info, ok: true, lock: null, error: null };
}
// 舊版鑽石花費總額（遷移退鑽用）：含殘留的舊玩家塔節點
export function legacyTechDiamondSpent(tree) {
  const src = tree && typeof tree === 'object' ? tree : {};
  let sum = techRefundTotal(src);
  for (const [id, n] of Object.entries(REMOVED_PTOWER_TECH)) {
    if (!(id in src)) continue;
    const lv = Math.max(0, Math.min(n.max, Math.floor(Number(src[id])) || 0));
    for (let k = 0; k < lv; k++) sum += n.base + k * n.step;
  }
  return Math.max(0, Math.round(sum));
}

// 統一計算目前所有生效科技加成（前後端共用）
export function computeTechBonuses(tree) {
  const L = (id) => techLevel(tree, id);
  const base = techBonuses(tree);
  const branchPts = {};
  for (const b of TECH_BRANCH_IDS) branchPts[b] = getBranchPoints(tree, b);
  return {
    ...base,
    critChance: +(TECH_NODES.p_crit.per * L('p_crit')).toFixed(3),
    leechHp: TECH_NODES.p_leech.per * L('p_leech'),
    warGod: L('k_wargod') > 0,
    towerDmgPct: +(TECH_NODES.t_dmg.per * L('t_dmg')).toFixed(3),
    towerRatePct: +(TECH_NODES.t_spd.per * L('t_spd')).toFixed(3),
    towerRangePct: +(TECH_NODES.t_rng.per * L('t_rng')).toFixed(3),
    coreHpBonus: TECH_NODES.t_core.per * L('t_core'),
    artisan: L('k_artisan') > 0,
    bountyPct: +(TECH_NODES.e_bounty.per * L('e_bounty')).toFixed(3),
    refundRate: +Math.min(0.95, BASE_REFUND_RATE + TECH_NODES.e_refund.per * L('e_refund')).toFixed(3),
    appraiseChance: +(TECH_NODES.e_appraise.per * L('e_appraise')).toFixed(3),
    smithDiscount: +(TECH_NODES.e_smith.per * L('e_smith')).toFixed(3),
    hunter: L('k_hunter') > 0,
    terrain: {
      overclock: L('terrain_overclock'),
      goldOre: L('terrain_gold_ore'),
      highland: L('terrain_highland'),
      curse: L('terrain_curse'),
      power: L('terrain_power'),
      heal: L('terrain_heal'),
    },
    branchPts,
    keystones: Object.values(TECH_NODES).filter((n) => n.keystone && L(n.id) > 0).map((n) => n.id),
  };
}
// 防禦塔工學加成（建塔時綁定在塔上）
export function towerTechBonusOf(tree) {
  const b = computeTechBonuses(tree);
  return { dmgPct: b.towerDmgPct, ratePct: b.towerRatePct, rangePct: b.towerRangePct };
}
// 鐵匠熟客折扣後價格（前後端共用，向下取整、最低 1💎）
export function smithCost(baseCost, tree) {
  const c = Math.max(0, Math.round(Number(baseCost) || 0));
  const d = computeTechBonuses(tree).smithDiscount;
  if (!(d > 0)) return c;
  return Math.max(1, Math.floor(c * (1 - d) + 1e-9));
}
// 拆塔退費
export function towerRefundGold(base, tree) {
  return Math.round(Math.max(0, Number(base) || 0) * computeTechBonuses(tree).refundRate);
}
// 鑑定大師：依機率把裝備品質往上升一階（最高神話）
export function appraiseGear(gear, chance, rnd = Math.random) {
  if (!gear || gear.kind !== 'tower_gear' || !(chance > 0)) return { gear, upgraded: false };
  if (rnd() >= chance) return { gear, upgraded: false };
  const nx = nextGearRarity(gear.rarity);
  if (!nx) return { gear, upgraded: false };
  return { gear: makeTowerGear(gear.templateId, nx, gear.level || 0, gear.id), upgraded: true };
}

// ---------- 造型商店 ----------
export const SKINS = {
  default:          { id: 'default',          name: '探險家',       cost: 0,   rarity: 'common',    desc: '自由套用捏外形（髮型／表情／配色／頭飾完全呈現）' },
  engineer:         { id: 'engineer',         name: '重裝方塊工兵', cost: 20,  rarity: 'common',    desc: '銅鐵工程頭盔＋推到額頭的護目鏡＋重裝肩甲＋雙電池動力背包' },
  warden:           { id: 'warden',           name: '森林守望者',   cost: 25,  rarity: 'rare',      desc: '層疊綠兜帽＋樹皮胸甲＋植物結晶背包＋往外飄的葉邊短斗篷' },
  commander:        { id: 'commander',        name: '植核指揮官',   cost: 30,  rarity: 'rare',      desc: '戰術頭盔＋發光護目鏡＋胸前植核徽章＋金邊藍色披風' },
  gold_knight:      { id: 'gold_knight',      name: '黃金騎士',     cost: 35,  rarity: 'rare',      desc: '立體金冠頭盔＋重裝肩甲＋緋紅披風＋金光邊條' },
  shadow_ninja:     { id: 'shadow_ninja',     name: '暗影忍者',     cost: 45,  rarity: 'rare',      desc: '紅焰面罩圍巾＋背後雙太刀＋發光紅眼＋暗影微粒' },
  cyber_neon:       { id: 'cyber_neon',       name: '霓虹賽博',     cost: 60,  rarity: 'epic',      desc: '全息護目鏡＋雙色霓虹肩甲＋胸口核心＋電能噴翼' },
  flame_mage:       { id: 'flame_mage',       name: '火焰法師',     cost: 75,  rarity: 'epic',      desc: '尖頂魔導帽＋烈焰符文胸甲＋火紋披風＋上升火星' },
  frost_lord:       { id: 'frost_lord',       name: '冰霜領主',     cost: 90,  rarity: 'legendary', desc: '漂浮寒冰王冠＋水晶肩刺＋寒冰星環＋霜晶粒子' },
  royal_mecha:      { id: 'royal_mecha',      name: '皇家機甲',     cost: 120, rarity: 'legendary', desc: '白金機甲面罩＋重裝肩炮＋雙噴射光翼＋反應爐核心' },
  abyss_dragon:     { id: 'abyss_dragon',     name: '深淵魔龍',     cost: 160, rarity: 'mythic',    desc: '黑紫雙龍角盔＋展開惡魔龍翼＋紫焰裂紋胸甲＋龍息粒子' },
  celestial_seraph: { id: 'celestial_seraph', name: '聖光天使',     cost: 180, rarity: 'mythic',    desc: '懸浮聖金光環＋多層發光能量翼＋聖金肩甲披風＋光羽粒子' },
};

// ---------- 輕量角色捏外形（免費、多人即時同步、相容舊存檔）----------
export const APPEARANCE_HAIR_STYLES = [
  { id: 'short',    name: '經典短髮' },
  { id: 'spiky',    name: '熱血刺髮' },
  { id: 'long',     name: '飄逸長髮' },
  { id: 'twintail', name: '雙馬尾' },
  { id: 'bob',      name: '波波頭' },
  { id: 'mohawk',   name: '龐克雞冠' },
  { id: 'bald',     name: '俐落光頭' },
];
export const APPEARANCE_FACES = [
  { id: 'classic', name: '經典' },
  { id: 'happy',   name: '開心笑' },
  { id: 'cool',    name: '酷炫墨鏡' },
  { id: 'fierce',  name: '熱血戰意' },
  { id: 'cat',     name: '貓咪臉' },
  { id: 'star',    name: '閃亮星眼' },
];
export const APPEARANCE_HEADWEAR = [
  { id: 'none',       name: '無頭飾' },
  { id: 'cap',        name: '棒球帽' },
  { id: 'glasses',    name: '方框眼鏡' },
  { id: 'crown',      name: '迷你皇冠' },
  { id: 'headphones', name: '電競耳機' },
  { id: 'cat_ears',   name: '貓耳髮箍' },
  { id: 'halo',       name: '天使光環' },
];
export const APPEARANCE_SKIN_TONES = ['#f1c9a5', '#ffe0c4', '#e0ac69', '#c68642', '#8d5524', '#f9d5e5', '#bae6fd', '#d8b4fe'];
export const APPEARANCE_HAIR_COLORS = ['#4a2f1b', '#18181b', '#facc15', '#dc2626', '#2563eb', '#e2e8f0', '#f472b6', '#10b981', '#8b5cf6', '#f97316'];
export const APPEARANCE_SHIRT_COLORS = ['#4f81d9', '#dc2626', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#f8fafc', '#1e293b', '#84cc16'];
export const APPEARANCE_PANTS_COLORS = ['#34495e', '#1e293b', '#3b82f6', '#7c2d12', '#14532d', '#4c1d95', '#64748b', '#9f1239'];
export const DEFAULT_APPEARANCE = {
  hairStyle: 'short',
  hairColor: '#4a2f1b',
  face: 'classic',
  skinTone: '#f1c9a5',
  shirtColor: '#4f81d9',
  pantsColor: '#34495e',
  headwear: 'none',
};
const HAIR_STYLE_SET = new Set(APPEARANCE_HAIR_STYLES.map((x) => x.id));
const FACE_SET = new Set(APPEARANCE_FACES.map((x) => x.id));
const HEADWEAR_SET = new Set(APPEARANCE_HEADWEAR.map((x) => x.id));
const HEX_RE = /^#[0-9a-f]{6}$/i;
function cleanHex(v, allowed, fallback) {
  if (typeof v !== 'string') return fallback;
  const s = v.trim().toLowerCase();
  if (allowed.includes(s)) return s;
  if (HEX_RE.test(s)) return s;
  return fallback;
}
export function normalizeAppearance(a) {
  const o = a && typeof a === 'object' ? a : {};
  return {
    hairStyle: HAIR_STYLE_SET.has(o.hairStyle) ? o.hairStyle : DEFAULT_APPEARANCE.hairStyle,
    hairColor: cleanHex(o.hairColor, APPEARANCE_HAIR_COLORS, DEFAULT_APPEARANCE.hairColor),
    face: FACE_SET.has(o.face) ? o.face : DEFAULT_APPEARANCE.face,
    skinTone: cleanHex(o.skinTone, APPEARANCE_SKIN_TONES, DEFAULT_APPEARANCE.skinTone),
    shirtColor: cleanHex(o.shirtColor, APPEARANCE_SHIRT_COLORS, DEFAULT_APPEARANCE.shirtColor),
    pantsColor: cleanHex(o.pantsColor, APPEARANCE_PANTS_COLORS, DEFAULT_APPEARANCE.pantsColor),
    headwear: HEADWEAR_SET.has(o.headwear) ? o.headwear : DEFAULT_APPEARANCE.headwear,
  };
}
export const SKIN_IDS = Object.keys(SKINS);
export const validSkin = (id) => (typeof id === 'string' && SKINS[id] ? id : 'default');
export function normalizeOwnedSkins(list) {
  const out = ['default'];
  if (Array.isArray(list)) for (const s of list) if (typeof s === 'string' && SKINS[s] && !out.includes(s)) out.push(s);
  return out;
}

// ---------- 主城安全島 + 主題關卡 ----------
export const HUB_STATIONS = [
  { id: 'blacksmith', label: '🔨 鐵匠鋪', x: -5.0, z: -1.4 },
  { id: 'shop', label: '🛒 商店', x: 5.0, z: -1.4 },
  { id: 'tactics', label: '📘 戰術台', x: 0, z: 5.0 },
  { id: 'market', label: '⚖️ 玩家市場', x: 0, z: -5.0 },
  { id: 'core', label: '💎 核心・選擇關卡', x: 0, z: 0 },
];

export const TARGET_PRIORITY_PERKS = {
  first:  { label: '最前面', perk: '優先鎖定剩餘路徑最接近主堡核心的敵人；命中已走過路徑 >50% 的敵人時施加 0.9 秒攔截緩速（同目標每 3 秒觸發一次）' },
  strong: { label: '血最多', perk: '優先集火射程內目前血量最高的敵人；命中 Boss、重裝或高血量（>60% HP）目標時附加 3 秒破甲，護甲減半且全隊對其暴擊率 +12%' },
  air:    { label: '空軍優先', perk: '優先鎖定懸浮／飛行／天空系怪物（對空射程 +15%，命中飛行怪氣流減速並彈跳另一名飛行怪）；射程內沒有空軍時自動改打最前面' },
  boss:   { label: 'Boss優先', perk: '優先鎖定 Boss、菁英怪與黃金逃跑史萊姆；射程內沒有這類目標時自動改打最前面' },
};
export const LAUNCH_COUNTDOWN = 5;
export const RESULT_AUTO_RETURN = 8;
export const STAGES = {
  plains: {
    id: 'plains', icon: '🌿', name: '平原・翡翠浮島', short: '平原', waves: 10, requires: null, biome: 'plains',
    hpMult: 1.0, dmgMult: 1.0, speedMult: 1.0, bossHpMult: 0.9, armorBonus: 0, eliteChance: 0,
    clearDiamonds: 45, expMult: 1.0, clearGearMin: 2, twoSidesAtWave: 0,
    recommend: '👤 建議 1 人 · 精良裝',
    featuredTowers: ['mg', 'barracks', 'spikes', 'miner'],
    dropText: '精良～稀有（Boss 有機率史詩）', bossName: '草原石魔領主', bossKind: 'boss_void',
    normalWeights: [62, 32, 6, 0, 0], bossWeights: [8, 52, 34, 6, 0],
  },
  tundra: {
    id: 'tundra', icon: '❄️', name: '冰原・極寒冰島', short: '冰原', waves: 15, requires: 'plains', biome: 'tundra',
    hpMult: 1.65, dmgMult: 1.25, speedMult: 1.14, bossHpMult: 1.45, armorBonus: 0.08, eliteChance: 0.08,
    clearDiamonds: 110, expMult: 1.35, clearGearMin: 3, twoSidesAtWave: 0,
    recommend: '👤 建議 1～2 人 · 稀有～史詩裝',
    featuredTowers: ['ice', 'aura'],
    dropText: '稀有～史詩（Boss 有機率傳說）', bossName: '極寒巨像', bossKind: 'boss_frost',
    normalWeights: [18, 46, 30, 6, 0], bossWeights: [0, 24, 48, 24, 4],
  },
  hell: {
    id: 'hell', icon: '🔥', name: '地獄・熔岩煉獄', short: '地獄', waves: 20, requires: 'tundra', biome: 'hell',
    hpMult: 3.2, dmgMult: 1.7, speedMult: 1.08, bossHpMult: 3.0, armorBonus: 0.18, eliteChance: 0.20,
    clearDiamonds: 260, expMult: 2.2, clearGearMin: 4, twoSidesAtWave: 10,
    recommend: '👥 建議 3 人組隊 · 傳說／神話頂配',
    featuredTowers: ['cannon', 'flamethrower'],
    dropText: '史詩～神話（Boss 高機率神話）', bossName: '煉獄魔王', bossKind: 'boss_lava',
    normalWeights: [0, 14, 44, 34, 8], bossWeights: [0, 0, 24, 44, 32],
  },
  sky_islands: {
    id: 'sky_islands', icon: '☁️', name: '浮空群島・空戰', short: '空戰', waves: 12, requires: null, biome: 'sky',
    hpMult: 1.45, dmgMult: 1.15, speedMult: 1.06, bossHpMult: 1.25, armorBonus: 0.05, eliteChance: 0.06,
    clearDiamonds: 100, expMult: 1.25, clearGearMin: 3, twoSidesAtWave: 0,
    recommend: '👤 建議 1～2 人 · 稀有裝',
    hasFlyingMobs: true,
    featuredTowers: ['sky_cannon', 'charm'],
    dropText: '稀有～史詩（飛行怪無視迷宮・坐騎空戰 +30%・天空砲 +35%）', bossName: '蒼穹暴風領主', bossKind: 'boss_void',
    normalWeights: [15, 45, 32, 8, 0], bossWeights: [0, 18, 46, 28, 8],
  },
  boss_rush: {
    id: 'boss_rush', icon: '👹', name: 'Boss 連戰模式', short: 'Boss連戰', waves: 6, requires: null, biome: 'boss_rush',
    hpMult: 2.1, dmgMult: 1.4, speedMult: 1.06, bossHpMult: 2.15, armorBonus: 0.12, eliteChance: 0.15,
    startGoldBonus: 450, bossRush: true, bossRushDiamonds: 35,
    clearDiamonds: 200, expMult: 1.8, clearGearMin: 3, twoSidesAtWave: 0,
    recommend: '👥 建議 2～3 人 · 史詩～傳說裝',
    featuredTowers: [...LOADOUT_TOWERS], featuredAll: true,
    dropText: '史詩～神話（6 波詞條 Boss 連戰・開局 +450G・每隻王 +35💎）', bossName: '雙重煉獄領主', bossKind: 'boss_lava',
    normalWeights: [0, 8, 42, 38, 12], bossWeights: [0, 0, 26, 46, 28],
  },
  canyon: {
    id: 'canyon', icon: '🏔️', name: '高地峽谷・迷宮', short: '峽谷', waves: 15, requires: null, biome: 'canyon',
    hpMult: 1.85, dmgMult: 1.3, speedMult: 1.08, bossHpMult: 1.65, armorBonus: 0.10, eliteChance: 0.10,
    clearDiamonds: 130, expMult: 1.45, clearGearMin: 3, twoSidesAtWave: 0,
    recommend: '👥 建議 2 人 · 史詩裝',
    canyonMap: true,
    featuredTowers: ['cannon', 'sniper', 'barracks'],
    dropText: '稀有～史詩（S 形峽谷迷宮・高地架塔射程 +20%）', bossName: '峽谷巨岩領主', bossKind: 'boss_lava',
    normalWeights: [14, 42, 34, 10, 0], bossWeights: [0, 18, 46, 28, 8],
  },
  ruins: {
    id: 'ruins', icon: '🗿', name: '雙路古代遺跡', short: '遺跡', waves: 14, requires: null, biome: 'ruins',
    hpMult: 2.0, dmgMult: 1.35, speedMult: 1.08, bossHpMult: 1.8, armorBonus: 0.10, eliteChance: 0.12,
    clearDiamonds: 140, expMult: 1.55, clearGearMin: 3, twoSidesAtWave: 0,
    recommend: '👥 建議 2 人 · 史詩裝',
    ruinsMap: true, featuredTowers: ['sniper', 'tesla'],
    dropText: '稀有～史詩（左右雙路線・花 60G 切換引流閘門把怪導進火力網）', bossName: '遺跡石衛統領', bossKind: 'boss_void',
    normalWeights: [12, 42, 34, 12, 0], bossWeights: [0, 16, 44, 30, 10],
  },
  storm: {
    id: 'storm', icon: '⚡', name: '雷暴磁能城', short: '雷暴', waves: 15, requires: null, biome: 'storm',
    hpMult: 2.25, dmgMult: 1.4, speedMult: 1.10, bossHpMult: 2.0, armorBonus: 0.12, eliteChance: 0.14,
    clearDiamonds: 160, expMult: 1.65, clearGearMin: 3, twoSidesAtWave: 0,
    recommend: '👥 建議 2～3 人 · 史詩～傳說裝',
    stormMap: true, featuredTowers: ['tesla', 'aura', 'mg'],
    dropText: '史詩～傳說（偶數波雷暴超頻：避雷柱 4 格內塔攻速 +35%・高速突襲怪）', bossName: '雷暴磁能巨靈', bossKind: 'boss_frost',
    normalWeights: [10, 38, 36, 14, 2], bossWeights: [0, 12, 42, 34, 12],
  },
  graveyard: {
    id: 'graveyard', icon: '🌙', name: '暗影墓園', short: '墓園', waves: 14, requires: null, biome: 'graveyard',
    hpMult: 2.45, dmgMult: 1.45, speedMult: 1.06, bossHpMult: 2.2, armorBonus: 0.14, eliteChance: 0.16,
    clearDiamonds: 175, expMult: 1.75, clearGearMin: 3, twoSidesAtWave: 0,
    recommend: '👥 建議 2～3 人 · 史詩～傳說裝',
    graveyardMap: true, featuredTowers: ['charm', 'sniper', 'spikes', 'summoner'],
    dropText: '史詩～傳說（夜晚濃霧・提燈光圈內怪物受到傷害 +25%）', bossName: '墓園亡靈主教', bossKind: 'boss_void',
    normalWeights: [8, 36, 38, 16, 2], bossWeights: [0, 10, 42, 34, 14],
  },
  // 五大種族生態主題地圖（正式限時任務板關卡）
  lava_rift: {
    id: 'lava_rift', raceId: 'demon', icon: '🔥', name: '熔岩裂縫・魔族領地', short: '熔岩裂縫', waves: 30, requires: null, biome: 'lava_rift',
    hpMult: 1.20, dmgMult: 1.12, speedMult: 1.03, bossHpMult: 1.35, armorBonus: 0.03, eliteChance: 0.08,
    clearDiamonds: 270, expMult: 1.80, clearGearMin: 2, twoSidesAtWave: 0,
    recommend: '🔥 魔族生態圖 · 產出魔焰魔核',
    featuredTowers: ['ice', 'sniper', 'barracks', 'tesla'],
    dropText: '魔焰魔核・生命樹露・燼心魔角 3D 塔飾品', bossName: '魔族領主・燼心君主', bossKind: 'demon_boss',
    normalWeights: [25, 42, 25, 8, 0], bossWeights: [0, 22, 46, 26, 6],
  },
  spore_jungle: {
    id: 'spore_jungle', raceId: 'insect', icon: '🐛', name: '孢子叢林・蟲族巢域', short: '孢子叢林', waves: 30, requires: null, biome: 'spore_jungle',
    hpMult: 1.15, dmgMult: 1.08, speedMult: 1.05, bossHpMult: 1.30, armorBonus: 0.02, eliteChance: 0.09,
    clearDiamonds: 270, expMult: 1.80, clearGearMin: 2, twoSidesAtWave: 0,
    recommend: '🐛 蟲族生態圖 · 產出蟲群魔核',
    featuredTowers: ['flamethrower', 'spikes', 'cannon', 'charm'],
    dropText: '蟲群魔核・生命樹露・孢母甲冠 3D 塔飾品', bossName: '蟲族領主・孢母女皇', bossKind: 'insect_boss',
    normalWeights: [25, 42, 25, 8, 0], bossWeights: [0, 22, 46, 26, 6],
  },
  dragon_altar: {
    id: 'dragon_altar', raceId: 'dragon', icon: '🐉', name: '古龍祭壇・龍族聖域', short: '古龍祭壇', waves: 30, requires: null, biome: 'dragon_altar',
    hpMult: 1.35, dmgMult: 1.18, speedMult: 1.0, bossHpMult: 1.50, armorBonus: 0.06, eliteChance: 0.10,
    clearDiamonds: 320, expMult: 1.95, clearGearMin: 2, twoSidesAtWave: 0,
    recommend: '🐉 龍族生態圖 · 產出古龍魔核',
    featuredTowers: ['sniper', 'tesla', 'barracks', 'aura'],
    dropText: '古龍魔核・精煉微塵・古龍戰徽 3D 塔飾品', bossName: '龍族領主・古鱗霸龍', bossKind: 'dragon_boss',
    normalWeights: [18, 40, 30, 10, 2], bossWeights: [0, 16, 46, 30, 8],
  },
  gravity_crystal: {
    id: 'gravity_crystal', raceId: 'alien', icon: '👽', name: '重力晶域・星界前哨', short: '重力晶域', waves: 30, requires: null, biome: 'gravity_crystal',
    hpMult: 1.25, dmgMult: 1.15, speedMult: 1.04, bossHpMult: 1.40, armorBonus: 0.04, eliteChance: 0.10,
    clearDiamonds: 310, expMult: 1.90, clearGearMin: 2, twoSidesAtWave: 0,
    recommend: '👽 外星族生態圖 · 產出星界魔核',
    featuredTowers: ['mg', 'tesla', 'charm', 'sniper'],
    dropText: '星界魔核・精煉微塵・星界光環 3D 塔飾品', bossName: '外星領主・收割矩陣零號', bossKind: 'alien_boss',
    normalWeights: [18, 40, 30, 10, 2], bossWeights: [0, 16, 46, 30, 8],
  },
  cloud_islands: {
    id: 'cloud_islands', raceId: 'sky', icon: '☁️', name: '高空雲島・天空聖域', short: '高空雲島', waves: 30, requires: null, biome: 'cloud_islands',
    hpMult: 1.22, dmgMult: 1.12, speedMult: 1.04, bossHpMult: 1.38, armorBonus: 0.03, eliteChance: 0.09,
    hasFlyingMobs: true,
    clearDiamonds: 300, expMult: 1.85, twoSidesAtWave: 0,
    recommend: '☁️ 天空族生態圖 · 高低俯衝空戰 · 產出雲翼魔核',
    featuredTowers: ['sky_cannon', 'sniper', 'tesla', 'aura'],
    dropText: '雲翼魔核・領主精魄・嵐翼羽冠 3D 塔飾品', bossName: '天空領主・嵐翼聖隼', bossKind: 'sky_boss',
    normalWeights: [20, 40, 28, 10, 2], bossWeights: [0, 18, 46, 28, 8],
  },
  endless: {
    id: 'endless', icon: '🌌', name: '無盡模式', short: '無盡', waves: 0, requires: null, biome: 'endless',
    hpMult: 1.0, dmgMult: 1.0, speedMult: 1.0, bossHpMult: 1.0, armorBonus: 0, eliteChance: 0.05,
    clearDiamonds: 0, expMult: 1.0, clearGearMin: 0, twoSidesAtWave: 0,
    recommend: '👤👥 1～3 人 · 五大種族輪替無限成長',
    featuredTowers: [...LOADOUT_TOWERS], featuredAll: true,
    dropText: '五大種族魔核與核心材料隨波數提升', bossName: '五大種族領主輪替', bossKind: '',
    normalWeights: null, bossWeights: null,
  },
};
export const STAGE_IDS = ['lava_rift', 'spore_jungle', 'dragon_altar', 'gravity_crystal', 'cloud_islands', 'endless'];
export const CLEARABLE_STAGES = ['lava_rift', 'spore_jungle', 'dragon_altar', 'gravity_crystal', 'cloud_islands', 'plains', 'tundra', 'hell', 'sky_islands', 'boss_rush', 'canyon', 'ruins', 'storm', 'graveyard'];

export const BOSS_AFFIXES = {
  swift:   { id: 'swift',   icon: '⚡', name: '疾風', desc: '移速 +25%', speedMult: 1.25 },
  armored: { id: 'armored', icon: '🛡️', name: '鋼鐵', desc: '血量 +30%', hpMult: 1.30 },
  regen:   { id: 'regen',   icon: '💚', name: '再生', desc: '每秒回血 1.5%', regenPct: 0.015 },
  frenzy:  { id: 'frenzy',  icon: '🔥', name: '狂暴', desc: '低於 40% 血量時移速 +35%', frenzySpeed: 1.35 },
};
export const BOSS_AFFIX_IDS = Object.keys(BOSS_AFFIXES);

// 高地峽谷固定地形：S 形天然迷宮路徑＋高地平台（架塔射程 +20%）＋不可建造峽谷岩壁
export function createCanyonLayout() {
  const pathTiles = [];
  const pushLine = (x1, z1, x2, z2) => {
    let x = x1, z = z1;
    pathTiles.push([x, z]);
    while (x !== x2 || z !== z2) {
      if (x !== x2) x += Math.sign(x2 - x);
      else if (z !== z2) z += Math.sign(z2 - z);
      pathTiles.push([x, z]);
    }
  };
  // S 形峽谷通道：東方怪物島 (12,0) → 北折 (12,-4) → 西折 (8,-4) → 南折 (8,4) → 西折 (4,4) → 接回玩家島 (4,0)
  pushLine(12, 0, 12, -4);
  pushLine(12, -4, 8, -4);
  pushLine(8, -4, 8, 4);
  pushLine(8, 4, 4, 4);
  pushLine(4, 4, 4, 0);

  // 高地平台（可架塔，射程 +20%，俯瞰 S 形轉折點）
  const highlandCoords = [
    [10, -2], [10, -1], [10, 0],
    [6, 0], [6, 1], [6, 2],
    [9, 2], [10, 2],
    [6, -3], [7, -3],
    [11, -5], [9, -5],
  ];
  // 天然峽谷障礙岩壁（不可行走、不可建塔、隔出天然彎道）
  const wallCoords = [
    [11, -1], [11, 0], [11, 1],
    [9, -3], [9, -2], [9, -1], [9, 0],
    [7, 0], [7, 1], [7, 2], [7, 3],
    [5, 1], [5, 2], [5, 3],
    [5, -2], [5, -1],
  ];

  const mazeSet = new Set(pathTiles.map(([x, z]) => tkey(x, z)));
  const highlandSet = new Set(highlandCoords.map(([x, z]) => tkey(x, z)));
  const wallSet = new Set(wallCoords.map(([x, z]) => tkey(x, z)));
  // 確保通道不被岩壁覆蓋
  for (const k of mazeSet) { wallSet.delete(k); highlandSet.delete(k); }
  for (const k of highlandSet) wallSet.delete(k);
  return { mazeTiles: mazeSet, highlandTiles: highlandSet, canyonWalls: wallSet };
}
export function normalizeClearedStages(list) {
  if (!Array.isArray(list)) return [];
  return CLEARABLE_STAGES.filter((s) => list.includes(s));
}
export function stageUnlocked(stageId, cleared) {
  const st = STAGES[stageId];
  if (!st) return false;
  if (!st.requires) return true;
  return normalizeClearedStages(cleared).includes(st.requires);
}
export function nextStageOf(stageId) {
  return stageId === 'plains' ? 'tundra' : stageId === 'tundra' ? 'hell' : null;
}
export const SUPPLY_DEFS = {
  hammer: { id: 'hammer', name: '開局強化鎚 ×1', icon: '🔨', cost: 25, max: 2, desc: '下一場出征開局多帶 1 把強化鎚（最多買 2 次）' },
  gold: { id: 'gold', name: '戰前軍費包 +150G', icon: '🎒', cost: 20, max: 1, desc: '下一場出征開局額外 +150G（最多買 1 次）' },
};
export function normalizeSupplyBuffs(s) {
  const o = s && typeof s === 'object' ? s : {};
  const clamp = (v, max) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
  return { hammer: clamp(o.hammer, SUPPLY_DEFS.hammer.max), gold: clamp(o.gold, SUPPLY_DEFS.gold.max) };
}
export const CHEST_DEFS = {
  fine: { id: 'fine', name: '精良補給箱', icon: '📦', cost: 40, desc: '保底精良，高機率稀有／史詩', weights: [35, 45, 20, 0, 0] },
  epic: { id: 'epic', name: '史詩秘寶箱', icon: '🎁', cost: 120, desc: '保底史詩，有機率開出傳說／神話！', weights: [0, 0, 68, 26, 6] },
};
export const GEAR_REFORGE_COST = { uncommon: 5, rare: 10, epic: 18, legendary: 30, mythic: 50 };
export function gearReforgeCost(gear) {
  return GEAR_REFORGE_COST[gear && gear.rarity] || GEAR_REFORGE_COST.uncommon;
}
export function pickRarityByWeights(weights) {
  const total = weights.reduce((a, b) => a + b, 0);
  let x = Math.random() * total;
  for (let i = 0; i < GEAR_RARITY_IDS.length; i++) {
    x -= weights[i];
    if (x < 0) return GEAR_RARITY_IDS[i];
  }
  return 'uncommon';
}
// 🎯 關卡定向掉落：約 67% 機率從該關卡主打防禦塔的專屬裝備中抽取，其餘維持原本（配裝偏好／全池）隨機
export const FEATURED_DROP_CHANCE = 0.67;
export function featuredTowersOf(stageId) {
  const st = STAGES[stageId];
  return st && Array.isArray(st.featuredTowers) ? st.featuredTowers : null;
}
export function featuredDropText(stageId) {
  const st = STAGES[stageId];
  if (!st || !Array.isArray(st.featuredTowers) || !st.featuredTowers.length) return '';
  if (st.featuredAll) return stageId === 'endless' ? '全塔均衡＋爬豆莖高階' : '全塔均衡（高階隨機）';
  return st.featuredTowers.map((tk) => (TOWER_DEFS[tk] ? TOWER_DEFS[tk].name : tk)).join('／') + '專屬裝';
}
const pickFromTowerPool = (towers) => {
  const pool = [];
  for (const tk of towers || []) { const list = TOWER_EXCLUSIVE_TEMPLATES[tk]; if (list) pool.push(...list); }
  return pool.length ? pool[Math.floor(Math.random() * pool.length)] : null;
};
export const randomTemplate = (preferredTowers = null, stageId = null) => {
  const feat = stageId ? featuredTowersOf(stageId) : null;
  if (feat && feat.length && Math.random() < FEATURED_DROP_CHANCE) {
    const t = pickFromTowerPool(feat);
    if (t) return t;
  }
  if (Array.isArray(preferredTowers) && preferredTowers.length && Math.random() < 0.70) {
    const pool = [];
    for (const tk of preferredTowers) {
      const list = TOWER_EXCLUSIVE_TEMPLATES[tk];
      if (list) pool.push(...list);
    }
    if (pool.length) return pool[Math.floor(Math.random() * pool.length)];
  }
  return EXCLUSIVE_GEAR_IDS[Math.floor(Math.random() * EXCLUSIVE_GEAR_IDS.length)];
};
export function rollChestGear(chestId, preferredTowers = null) {
  const c = CHEST_DEFS[chestId] || CHEST_DEFS.fine;
  return makeTowerGear(randomTemplate(preferredTowers), pickRarityByWeights(c.weights), 0);
}
// 🎰 十連抽：單價 ×10 打 9 折；保底＝至少 1 件「比該寶箱最低稀有度高一階以上」
export const CHEST_TEN_COUNT = 10;
export const CHEST_TEN_DISCOUNT = 0.9;
export function chestTenCost(chestId) {
  const c = CHEST_DEFS[chestId];
  return c ? Math.round(c.cost * CHEST_TEN_COUNT * CHEST_TEN_DISCOUNT) : 0;
}
// 精良補給箱（最低精良）→ 至少 1 件史詩以上；史詩秘寶箱（最低史詩）→ 至少 1 件傳說以上
export const CHEST_TEN_PITY = { fine: 'epic', epic: 'legendary' };
export function chestTenPityRarity(chestId) {
  const c = CHEST_DEFS[chestId] || CHEST_DEFS.fine;
  if (CHEST_TEN_PITY[c.id]) return CHEST_TEN_PITY[c.id];
  const floor = c.weights.findIndex((w) => w > 0);
  return GEAR_RARITY_IDS[Math.min(GEAR_RARITY_IDS.length - 1, Math.max(0, floor) + 1)];
}
// 伺服器權威十連抽：10 抽照原機率；若無任何一件達到保底階級，第 10 抽改從保底階級以上的權重池抽取，最後洗牌
export function rollChestTen(chestId, preferredTowers = null, rng = Math.random) {
  const c = CHEST_DEFS[chestId] || CHEST_DEFS.fine;
  const pity = chestTenPityRarity(c.id);
  const pityIdx = GEAR_RARITY_IDS.indexOf(pity);
  const rankOf = (g) => GEAR_RARITY_IDS.indexOf(g.rarity);
  const items = [];
  for (let i = 0; i < CHEST_TEN_COUNT; i++) items.push(makeTowerGear(randomTemplate(preferredTowers), pickRarityByWeights(c.weights), 0));
  let pityForced = false;
  if (!items.some((g) => rankOf(g) >= pityIdx)) {
    const w = c.weights.map((x, i) => (i >= pityIdx ? x : 0));
    if (!w.some((x) => x > 0)) w[pityIdx] = 1;
    items[CHEST_TEN_COUNT - 1] = makeTowerGear(randomTemplate(preferredTowers), pickRarityByWeights(w), 0);
    pityForced = true;
  }
  for (let i = items.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [items[i], items[j]] = [items[j], items[i]]; }
  let mark = 0;
  items.forEach((g, i) => { if (rankOf(g) > rankOf(items[mark])) mark = i; });
  return { items, pityForced, markIndex: mark, pityRarity: pity };
}
export function rollStageGear(stageId, wave = 1, isBoss = false, preferredTowers = null) {
  const st = STAGES[stageId];
  if (!st || !st.normalWeights) return rollTowerGear(wave, isBoss, preferredTowers);
  return makeTowerGear(randomTemplate(preferredTowers, stageId), pickRarityByWeights(isBoss ? st.bossWeights : st.normalWeights), 0);
}
function makeStageClearGear(stageId, preferredTowers = null) {
  const st = STAGES[stageId];
  if (!st || !st.clearGearMin) return null;
  const w = st.bossWeights;
  let rarityId = pickRarityByWeights(w);
  if (GEAR_RARITY_IDS.indexOf(rarityId) < st.clearGearMin - 1) rarityId = GEAR_RARITY_IDS[st.clearGearMin - 1];
  return makeTowerGear(randomTemplate(preferredTowers, stageId), rarityId, 0);
}

// ---------- 防禦塔裝備共鳴系統（6 組）----------
// 11 座塔專屬兩件套配合效果（每塔 3 組，搭配 5 選 3 配裝可自由構築 1～2 組兩件共鳴＋任意 3 件不同專屬裝備觸發三件套質變）
export const EXCLUSIVE_PAIR_SYNERGIES = {
  mg: [
    { id: 'pair_mg_shred', items: ['mg_rotary', 'mg_ap_rounds'], icon: '🔥', name: '狂風破甲', desc: '連射追加彈必具貫穿效果，且對 Boss 傷害 +15%' },
    { id: 'pair_mg_sweep', items: ['mg_twin_feed', 'mg_suppressor'], icon: '🌪️', name: '壓制掃蕩', desc: '擊殺接力射擊命中時同時壓制減速目標 1.5 秒' },
    { id: 'pair_mg_lock', items: ['mg_rotary', 'mg_tracer'], icon: '🎯', name: '曳光鎖定', desc: '射擊被標記目標時，連射觸發門檻由每 4 發降為每 3 發' },
  ],
  ice: [
    { id: 'pair_ice_glacier', items: ['ice_cryo_lens', 'ice_shatter'], icon: '🧊', name: '冰封粉碎', desc: '冰屑飛彈命中時有 30% 機率直接凍結副目標 1 秒' },
    { id: 'pair_ice_whiteout', items: ['ice_blizzard', 'ice_permafrost'], icon: '🌨️', name: '暴雪永凍', desc: '寒氣擴散半徑增至 4.2 格，範圍內敵人易傷 +12%' },
    { id: 'pair_ice_reaper', items: ['ice_cryo_lens', 'ice_icicle'], icon: '❄️', name: '極寒處決', desc: '凍結中目標的冰矛斬殺門檻提高至 55% HP' },
  ],
  cannon: [
    { id: 'pair_cannon_inferno', items: ['cannon_howitzer', 'cannon_thermite'], icon: '🔥', name: '震盪烈焰', desc: '被震退的敵人燃燒傷害加倍並延長 1.5 秒' },
    { id: 'pair_cannon_cluster', items: ['cannon_autoloader', 'cannon_shrapnel'], icon: '💥', name: '連環破片', desc: '第 3 發副爆炸額外再散射 2 枚破片' },
    { id: 'pair_cannon_vortex', items: ['cannon_howitzer', 'cannon_gravity'], icon: '🌀', name: '聚怪轟炸', desc: '引力聚怪後對爆心目標傷害 +20%，爆炸半徑 +0.4 格' },
  ],
  barracks: [
    { id: 'pair_bar_phalanx', items: ['barracks_shield', 'barracks_banner'], icon: '🛡️', name: '不朽方陣', desc: '士兵重生時獲得 3 秒減傷 50% 護盾' },
    { id: 'pair_bar_berserk', items: ['barracks_warhorn', 'barracks_vanguard'], icon: '⚔️', name: '嗜血順劈', desc: '順劈命中的副目標也會觸發吸血回復' },
    { id: 'pair_bar_quake', items: ['barracks_shield', 'barracks_fortress'], icon: '💥', name: '鐵壁震盪', desc: '震地範圍擴大至 3.4 格，受震敵人對士兵傷害 -25%' },
  ],
  spikes: [
    { id: 'pair_spike_hemorrhage', items: ['spikes_barbs', 'spikes_greed'], icon: '❤️', name: '血債陷阱', desc: '流血中的敵人被減速時，流血傷害提升 60%' },
    { id: 'pair_spike_acid', items: ['spikes_barbs', 'spikes_venom'], icon: '🧪', name: '劇毒倒鉤', desc: '腐蝕與流血並存的敵人死亡時，向 2.5 格內擴散流血' },
    { id: 'pair_spike_overcharge', items: ['spikes_spring', 'spikes_tesla_pad'], icon: '⚡', name: '彈跳電網', desc: '傷害彈跳命中副目標時額外觸發一次感應電弧' },
  ],
  sniper: [
    { id: 'pair_sniper_hunter', items: ['sniper_scope', 'sniper_prism'], icon: '🎯', name: '貫穿標記', desc: '穿透命中的後方敵人也會一併被標記易傷' },
    { id: 'pair_sniper_domino', items: ['sniper_prism', 'sniper_ricochet'], icon: '💎', name: '骨牌折射', desc: '折射雷射對殘血敵人造成 +35% 處決傷害' },
    { id: 'pair_sniper_overdrive', items: ['sniper_scope', 'sniper_capacitor'], icon: '⚡', name: '蓄能鎖定', desc: '蓄能首發命中目標時易傷標記時間加倍至 8 秒' },
  ],
  aura: [
    { id: 'pair_aura_frenzy', items: ['aura_amplifier', 'aura_beacon'], icon: '✨', name: '狂熱信標', desc: '光環內塔擊殺被標記目標時，冷卻縮短提升至 50%' },
    { id: 'pair_aura_storm', items: ['aura_capacitor', 'aura_echo'], icon: '🌊', name: '脈衝共鳴', desc: '能量脈衝釋放時，光環內友軍下一次攻擊必暴擊' },
    { id: 'pair_aura_command', items: ['aura_amplifier', 'aura_prism'], icon: '📡', name: '全場指揮', desc: '光環覆蓋半徑再 +15%，且協同追擊機率 +8%' },
  ],
  tesla: [
    { id: 'pair_tesla_chainstorm', items: ['tesla_arc', 'tesla_overvolt'], icon: '⚡', name: '過載風暴', desc: '連鎖額外 +1 目標，且最後 2 名敵人都被超載麻痺' },
    { id: 'pair_tesla_detonate', items: ['tesla_static', 'tesla_grounding'], icon: '💥', name: '靜電引爆', desc: '雷暴新星會重新為周圍敵人附加靜電，形成連鎖引爆' },
    { id: 'pair_tesla_matrix', items: ['tesla_arc', 'tesla_conductor'], icon: '🔱', name: '雷電矩陣', desc: '分叉支鏈命中時傷害 +20% 並減速 0.8 秒' },
  ],
  sky_cannon: [
    { id: 'pair_sky_barrage', items: ['sky_orbital', 'sky_cluster'], icon: '☄️', name: '軌道齊射', desc: '軌道二次轟炸也會在落點散落 2 枚小炸彈' },
    { id: 'pair_sky_target', items: ['sky_payload', 'sky_flare'], icon: '🔦', name: '精準轟炸', desc: '落彈命中照明區內敵人時傷害 +22%' },
    { id: 'pair_sky_aegis', items: ['sky_orbital', 'sky_emp'], icon: '🛰️', name: '空域封鎖', desc: '對飛行怪傷害再 +25%，麻痺減速時間加倍' },
  ],
  flamethrower: [
    { id: 'pair_flame_wildfire', items: ['flame_nozzle', 'flame_napalm'], icon: '🔥', name: '燎原之火', desc: '死後火焰蔓延範圍增至 3.8 格並蔓延給 2 名敵人' },
    { id: 'pair_flame_meltdown', items: ['flame_turbo', 'flame_ash'], icon: '🎇', name: '爆燃過載', desc: '餘燼爆燃傷害提升至 100% 並刷新燃燒時間' },
    { id: 'pair_flame_quagmire', items: ['flame_nozzle', 'flame_oil'], icon: '🛢️', name: '烈焰泥沼', desc: '焦油區域半徑 +0.8 格，區內敵人受到噴火傷害 +18%' },
  ],
  charm: [
    { id: 'pair_charm_legion', items: ['charm_crown', 'charm_hypno'], icon: '👑', name: '狂亂支配', desc: '被魅惑隊友攻擊力 +30%，魅惑時間再 +0.8 秒' },
    { id: 'pair_charm_vamp', items: ['charm_siphon', 'charm_curse'], icon: '💜', name: '噬魂咒印', desc: '心靈衝擊命中敵人時為附近魅惑隊友回復 8% 最大生命' },
    { id: 'pair_charm_horde', items: ['charm_crown', 'charm_mirror'], icon: '🔮', name: '幻象叛變', desc: '雙重魅惑觸發機率提升至 48%' },
  ],
  miner: [
    { id: 'pair_miner_deep', items: ['miner_diamond_bit', 'miner_deep_scanner'], icon: '💎', name: '深鑽富礦', desc: '金礦偵測範圍再 +0.5 格，且金礦鄰近時產金額外 +10%' },
    { id: 'pair_miner_sieve', items: ['miner_turbo_motor', 'miner_ore_sifter'], icon: '🧺', name: '高速篩選', desc: '金礦鄰近掉落地板建材的保底由每 2 次縮短為每次都判定兩次' },
    { id: 'pair_miner_vault', items: ['miner_diamond_bit', 'miner_vault_cart'], icon: '🛒', name: '滿載金庫', desc: '每次採礦額外 +3G' },
  ],
  summoner: [
    { id: 'pair_summoner_guard', items: ['summoner_war_horn', 'summoner_holy_plate'], icon: '🛡️', name: '聖盾戰意', desc: '盟友受到的傷害 -12%' },
    { id: 'pair_summoner_rally', items: ['summoner_portal_core', 'summoner_rally_banner'], icon: '🚩', name: '快速集結', desc: '盟友剛被召喚的 4 秒內攻擊力 +25%' },
    { id: 'pair_summoner_swift', items: ['summoner_war_horn', 'summoner_swift_boots'], icon: '👢', name: '疾風戰意', desc: '盟友推進速度 +15%，攻擊力 +8%' },
  ],
};

export const GEAR_SYNERGIES = {
  exclusive_set: { id: 'exclusive_set', icon: '👑', name: '專屬三件套', need: [], desc: '集齊此防禦塔全部 3 件不同專屬裝備，解鎖該塔專屬玩法質變效果！' },
  shatter_exec: { id: 'shatter_exec', icon: '❄️', name: '碎冰處決', need: ['frost_core', 'exec_chip'], desc: '對被凍結或減速的目標必定暴擊，且暴擊傷害額外 +35%' },
  storm_chain: { id: 'storm_chain', icon: '⚡', name: '風暴連鎖', need: ['split_prism', 'chain_coil'], desc: '連鎖閃電彈跳次數 +2，且分裂彈命中也能觸發連鎖閃電' },
  bounty_hunter: { id: 'bounty_hunter', icon: '💰', name: '賞金獵人', need: ['greed_gear', 'exec_chip'], desc: '擊殺 Boss 額外 +40G，且該塔總傷害 +18%' },
  heavy_overclock: { id: 'heavy_overclock', icon: '🔥', name: '重裝超頻', need: ['heavy_barrel', 'overclock_cap'], desc: '攻速 +20%、射程 +1.5 格，暴擊時對周圍小範圍造成爆震濺射' },
  iron_legion: { id: 'iron_legion', icon: '🛡️', name: '鋼鐵軍團', need: ['legion_banner'], needAny: ['heavy_barrel', 'frost_core'], desc: '英雄塔：士兵血量 +35% 且攻擊附帶順劈與減速；其他塔：總傷害 +22%；光環塔：光環增益 +10%' },
  same_origin: { id: 'same_origin', icon: '🌟', name: '同源共鳴', need: [], desc: '2 件相同模板：裝備基礎數值 ×1.15；3 件相同模板：×1.35' },
};
export const GEAR_SYNERGY_IDS = Object.keys(GEAR_SYNERGIES);
const GEAR_BASE_KEYS = ['dmgPct', 'ratePct', 'rangePct', 'critChance', 'critDmg', 'splashBonus', 'splitChance', 'chainChance', 'freezeChance', 'killGold', 'execBonus', 'soldierHpPct', 'thornsPct'];
const tplName = (id) => (GEAR_TEMPLATES[id] ? GEAR_TEMPLATES[id].icon + GEAR_TEMPLATES[id].name : id);

// 依單座塔裝上的裝備計算已觸發共鳴與「差 1 件」提示
export function computeGearSynergies(gearItems, towerType = null) {
  const items = (gearItems || []).filter((g) => g && GEAR_TEMPLATES[g.templateId]).slice(0, TOWER_GEAR_SLOTS);
  const counts = {};
  for (const g of items) counts[g.templateId] = (counts[g.templateId] || 0) + 1;
  const has = (id) => !!counts[id];
  const active = [], hints = [];
  const add = (id, extra = {}) => { const d = GEAR_SYNERGIES[id]; active.push({ id, icon: d.icon, name: d.name, desc: d.desc, ...extra }); };
  const exSet = towerType && TOWER_EXCLUSIVE_GEARS[towerType];
  const equippedEx = exSet ? exSet.filter((id) => has(id)) : [];
  const exclusiveSetVariant = (exSet && exSet.length >= 3 && equippedEx.length >= 3)
    ? resolveExclusiveSetVariant(towerType, equippedEx)
    : null;
  if (exclusiveSetVariant) {
    add('exclusive_set', {
      name: '專屬三件套・' + exclusiveSetVariant.title + '（' + exclusiveSetVariant.tag + '）',
      desc: exclusiveSetVariant.desc,
      variant: exclusiveSetVariant.variant,
      variantTag: exclusiveSetVariant.tag,
    });
  }
  const exPairs = (towerType && EXCLUSIVE_PAIR_SYNERGIES[towerType]) || [];
  for (const pr of exPairs) {
    if (has(pr.items[0]) && has(pr.items[1])) {
      active.push({ id: pr.id, pair: true, icon: pr.icon, name: '兩件配合・' + pr.name, desc: pr.desc, items: pr.items });
    }
  }
  if (has('frost_core') && has('exec_chip')) add('shatter_exec');
  if (has('split_prism') && has('chain_coil')) add('storm_chain');
  if (has('greed_gear') && has('exec_chip')) add('bounty_hunter');
  if (has('heavy_barrel') && has('overclock_cap')) add('heavy_overclock');
  if (has('legion_banner') && (has('heavy_barrel') || has('frost_core'))) add('iron_legion');
  let sameCount = 0, sameTpl = null;
  for (const [tpl, n] of Object.entries(counts)) if (n > sameCount) { sameCount = n; sameTpl = tpl; }
  const sameMult = sameCount >= 3 ? 1.35 : sameCount === 2 ? 1.15 : 1;
  if (sameMult > 1) add('same_origin', { count: sameCount, mult: sameMult, templateId: sameTpl, desc: sameCount + ' 件「' + GEAR_TEMPLATES[sameTpl].name + '」：裝備基礎數值 ×' + sameMult.toFixed(2) });

  if (items.length < TOWER_GEAR_SLOTS) {
    const act = new Set(active.map((a) => a.id));
    const pairs = [
      ['shatter_exec', ['frost_core'], ['exec_chip']],
      ['storm_chain', ['split_prism'], ['chain_coil']],
      ['bounty_hunter', ['greed_gear'], ['exec_chip']],
      ['heavy_overclock', ['heavy_barrel'], ['overclock_cap']],
    ];
    for (const [id, a, b] of pairs) {
      if (act.has(id)) continue;
      if (has(a[0]) !== has(b[0])) hints.push({ id, text: GEAR_SYNERGIES[id].icon + ' ' + GEAR_SYNERGIES[id].name + '：再裝 ' + tplName(has(a[0]) ? b[0] : a[0]) + ' 即可觸發' });
    }
    if (!act.has('iron_legion')) {
      if (has('legion_banner')) hints.push({ id: 'iron_legion', text: '🛡️ 鋼鐵軍團：再裝 ' + tplName('heavy_barrel') + ' 或 ' + tplName('frost_core') + ' 即可觸發' });
      else if (has('heavy_barrel') || has('frost_core')) hints.push({ id: 'iron_legion', text: '🛡️ 鋼鐵軍團：再裝 ' + tplName('legion_banner') + ' 即可觸發' });
    }
    if (sameCount === 1 && items.length >= 1 && items.length === new Set(items.map((g) => g.templateId)).size && items.length < 3) {
      // 沒有重複模板時不提示（避免雜訊）
    } else if (sameCount === 1) {
      // noop
    }
    for (const pr of exPairs) {
      if (act.has(pr.id)) continue;
      if (has(pr.items[0]) !== has(pr.items[1])) {
        const need = has(pr.items[0]) ? pr.items[1] : pr.items[0];
        hints.push({ id: pr.id, text: pr.icon + ' 兩件配合・' + pr.name + '：再裝 ' + tplName(need) + ' 即可觸發' });
      }
    }
    if (exSet && exSet.length >= 3 && equippedEx.length === 2) {
      hints.push({ id: 'exclusive_set', text: '👑 專屬三件套：再裝 1 件不同的本塔專屬裝備即觸發（依所選第 3 件觸發不同三件套變化）' });
    }
    if (sameCount === 2) hints.push({ id: 'same_origin', text: '🌟 同源共鳴：再裝 1 件「' + GEAR_TEMPLATES[sameTpl].name + '」可提升至 ×1.35' });
  }
  return { active, hints, ids: active.map((a) => a.id), sameCount, sameTpl, sameMult, towerType, exclusiveSetVariant };
}

// ---------- 光環輔助塔 ----------
export const AURA_STACK_RATIO = 0.25; // 第 2 座起的光環塔只疊加 25%
export const AURA_EXTRA_CAP = 0.5;  // 額外疊加總和不超過主光環的 50%
export function computeAuraStats(level = 1, gears = [], techBonus = null, branch = null, personalTech = null) {
  const lv = Math.max(1, Math.min(TOWER_MAX_LEVEL, Math.floor(Number(level) || 1)));
  const st = computeTowerCombatStats('aura', lv, gears, techBonus, false, branch, personalTech);
  const grow = [1.00, 1.12, 1.24, 1.36][lv - 1] || 1;
  const legion = st.synergies.includes('iron_legion') ? 1.10 : 1;
  const ocMult = st.branch === 'a' ? 1.15 : (st.branch === 'c' ? 0.50 : 1);
  const def = TOWER_DEFS.aura;
  const hasRangeBoost = Array.isArray(st.traits) && st.traits.includes('aura_range_boost');
  const hasCmdPair = Array.isArray(st.synergies) && st.synergies.includes('pair_aura_command');
  const setKey = st.exclusiveSetKey || null;
  const radiusMult = (hasCmdPair ? 1.15 : 1) * (setKey === 'varB' ? 1.20 : 1);
  const rangePct = setKey === 'varB' ? 0.25 : setKey === 'hybrid' ? 0.20 : (hasRangeBoost ? 0.15 : 0);
  const baseAssist = setKey === 'classic' ? 0.28 : setKey === 'hybrid' ? 0.18 : 0;
  const apt = st.personalTech || null;
  return {
    radius: +(st.range * radiusMult * (apt && apt.auraRadius ? 1 + apt.auraRadius : 1)).toFixed(2),
    rate: +(def.auraRate * grow * (1 + 0.5 * (st.gearRatePct || 0)) * legion * ocMult * (apt && apt.auraRate ? 1 + apt.auraRate : 1)).toFixed(3),
    crit: +Math.min(0.5, def.auraCrit * grow * (1 + 0.5 * (st.gearCritChance || 0)) * legion * ocMult * (apt && apt.auraCrit ? 1 + apt.auraCrit : 1)).toFixed(3),
    critDmg: +(def.auraCritDmg * grow * (1 + 0.5 * (st.gearCritDmg || 0)) * legion * ocMult * (apt && apt.auraCrit ? 1 + apt.auraCrit : 1)).toFixed(3),
    dmgPct: apt && apt.auraDmg ? +apt.auraDmg.toFixed(3) : 0,
    rangePct,
    assistChance: baseAssist + (hasCmdPair ? 0.08 : 0),
    setKey,
    ward: st.branch === 'b',
    greedKillGold: st.branch === 'c' ? Math.max(2, Math.round(2 + towerEquivLegacyLevel(lv) * 0.6)) + ((apt && apt.br && apt.br.c && apt.br.c.auraGreedBonus) || 0) : 0,
    upgradeDiscount: st.branch === 'c' ? 0.08 : 0,
    syncLink: st.branch === 'd',
    branch: st.branch || null,
    level: lv,
  };
}
// towers: [{ id, type, x, z, level, gears, branch }]
export function computeAuraBuffs(towers) {
  const list = Array.isArray(towers) ? towers : [];
  const auras = [];
  for (const t of list) if (t && t.type === 'aura') auras.push({ t, a: computeAuraStats(t.level || 1, t.gears || [], t.techBonus || null, t.branch || null, t.personalTech || null) });
  const out = new Map();
  if (!auras.length) return out;
  for (const t of list) {
    if (!t || t.type === 'aura') continue;
    const cover = [];
    for (const au of auras) {
      if (au.t.id === t.id) continue;
      if (Math.hypot((au.t.x || 0) - (t.x || 0), (au.t.z || 0) - (t.z || 0)) <= au.a.radius + 0.01) cover.push(au);
    }
    if (!cover.length) continue;
    const score = (au) => au.a.rate + au.a.crit + au.a.critDmg * 0.5;
    cover.sort((p, q) => score(q) - score(p));
    const main = cover[0];
    let rate = main.a.rate, crit = main.a.crit, critDmg = main.a.critDmg;
    let er = 0, ec = 0, ed = 0, assistChance = main.a.assistChance || 0;
    for (let i = 1; i < cover.length; i++) { er += cover[i].a.rate * AURA_STACK_RATIO; ec += cover[i].a.crit * AURA_STACK_RATIO; ed += cover[i].a.critDmg * AURA_STACK_RATIO; assistChance += (cover[i].a.assistChance || 0); }
    rate = Math.min(0.40, rate + Math.min(er, main.a.rate * AURA_EXTRA_CAP));
    crit += Math.min(ec, main.a.crit * AURA_EXTRA_CAP);
    critDmg += Math.min(ed, main.a.critDmg * AURA_EXTRA_CAP);
    assistChance = +Math.min(0.65, assistChance).toFixed(3);
    const ward = cover.some((au) => au.a.ward);
    const rangePct = cover.some((au) => (au.a.rangePct || 0) > 0) ? 0.15 : 0;
    const greedKillGold = cover.reduce((mx, au) => Math.max(mx, au.a.greedKillGold || 0), 0);
    const upgradeDiscount = Math.min(0.15, cover.reduce((mx, au) => Math.max(mx, au.a.upgradeDiscount || 0), 0));
    out.set(t.id, { rate: +rate.toFixed(3), crit: +crit.toFixed(3), critDmg: +critDmg.toFixed(3), rangePct, assistChance, ward, greedKillGold, upgradeDiscount, auraIds: cover.map((au) => au.t.id), count: cover.length, mainId: main.t.id, dmgPct: +cover.reduce((s, au) => s + (au.a.dmgPct || 0), 0).toFixed(3) });
  }
  return out;
}
export function applyAuraToStats(st, buff) {
  if (!st || !buff) return st;
  const out = { ...st, aura: buff };
  out.critChance = Math.min(0.95, +(st.critChance + buff.crit).toFixed(3));
  out.critMult = +(st.critMult + buff.critDmg).toFixed(2);
  out.assistChance = buff.assistChance || 0;
  if (buff.rangePct > 0 && !out.globalRange) out.range = +(out.range * (1 + buff.rangePct)).toFixed(2);
  if (st.towerType === 'barracks') {
    out.soldierAtkCd = Math.max(0.2, +(st.soldierAtkCd / (1 + buff.rate)).toFixed(3));
  } else {
    out.cooldown = Math.max(0.06, +(st.cooldown / (1 + buff.rate)).toFixed(3));
    out.aps = +(1 / out.cooldown).toFixed(2);
  }
  return out;
}

// ---------- 鐵匠鋪 3 合 1 合成升階 ----------
export const FUSION_COUNT = 3;
export const FUSION_KEEP_TEMPLATE_CHANCE = 0.75;
export function nextGearRarity(rarity) {
  const i = GEAR_RARITY_IDS.indexOf(rarity);
  return i >= 0 && i < GEAR_RARITY_IDS.length - 1 ? GEAR_RARITY_IDS[i + 1] : null;
}
// 估算把裝備強化到目前等級所花的鑽石
export function gearUpgradeSpent(gear) {
  const lv = Math.max(0, Math.min(TOWER_GEAR_MAX_LEVEL, Math.floor(Number(gear && gear.level) || 0)));
  let sum = 0;
  for (let k = 0; k < lv; k++) sum += gearUpgradeCost({ rarity: gear.rarity, level: k });
  return sum;
}
export function checkFusion(bag, equipped, gearIds) {
  if (!Array.isArray(gearIds) || gearIds.length !== FUSION_COUNT) return { ok: false, error: '請放入剛好 ' + FUSION_COUNT + ' 件裝備進行合成' };
  if (new Set(gearIds).size !== FUSION_COUNT || gearIds.some((id) => typeof id !== 'string')) return { ok: false, error: '合成需要 3 件不同的裝備' };
  const items = [];
  for (const id of gearIds) {
    const g = (bag || []).find((x) => x.id === id);
    if (!g) return { ok: false, error: '找不到要合成的裝備（可能已被分解）' };
    const tk = findGearEquippedTower(equipped, id);
    if (tk) return { ok: false, error: '「' + g.name + '」正裝在「' + (TOWER_DEFS[tk]?.name || tk) + '」上，請先卸下再合成' };
    items.push(g);
  }
  const rarity = items[0].rarity;
  if (!items.every((g) => g.rarity === rarity)) return { ok: false, error: '3 件裝備的品質必須完全相同' };
  const next = nextGearRarity(rarity);
  if (!next) return { ok: false, error: '神話裝備已是最高品質，無法再合成升階' };
  return { ok: true, items, rarity, next };
}
export function fuseGearItems(items, next, rnd = Math.random) {
  const counts = {};
  const towerCounts = {};
  for (const g of items) {
    const tDef = GEAR_TEMPLATES[g.templateId];
    if (tDef && !tDef.legacy) {
      counts[g.templateId] = (counts[g.templateId] || 0) + 1;
      if (tDef.towerType) towerCounts[tDef.towerType] = (towerCounts[tDef.towerType] || 0) + 1;
    }
  }
  let major = null;
  for (const [tpl, n] of Object.entries(counts)) if (n >= 2) major = tpl;
  let majorTower = null;
  for (const [tk, n] of Object.entries(towerCounts)) if (n >= 2) majorTower = tk;
  let tpl;
  if (major && rnd() < FUSION_KEEP_TEMPLATE_CHANCE) tpl = major;
  else if (majorTower && TOWER_EXCLUSIVE_GEARS[majorTower]?.length && rnd() < FUSION_KEEP_TEMPLATE_CHANCE) {
    const pool = TOWER_EXCLUSIVE_GEARS[majorTower];
    tpl = pool[Math.floor(rnd() * pool.length)];
  } else {
    tpl = EXCLUSIVE_GEAR_IDS[Math.floor(rnd() * EXCLUSIVE_GEAR_IDS.length)];
  }
  return makeTowerGear(tpl, next, 0);
}

// 🏆 戰神鼓舞：攻速 +15%（套用在光環之後）
export function applyWarGodToStats(st) {
  if (!st) return st;
  const out = { ...st, warGod: true };
  if (st.towerType === 'barracks') out.soldierAtkCd = Math.max(0.18, +(st.soldierAtkCd / (1 + WARGOD_RATE)).toFixed(3));
  else if (st.towerType !== 'aura') {
    out.cooldown = Math.max(0.05, +(st.cooldown / (1 + WARGOD_RATE)).toFixed(3));
    out.aps = +(1 / out.cooldown).toFixed(2);
  }
  return out;
}

// ---------- 玩家專屬顏色（自選，塔底座顯示建造者顏色） ----------
export const PLAYER_COLOR_PALETTE = [
  { id: 'red', name: '紅', hex: '#ef4444' }, { id: 'blue', name: '藍', hex: '#3b82f6' },
  { id: 'green', name: '綠', hex: '#22c55e' }, { id: 'yellow', name: '黃', hex: '#facc15' },
  { id: 'purple', name: '紫', hex: '#a855f7' }, { id: 'cyan', name: '青', hex: '#06b6d4' },
  { id: 'orange', name: '橘', hex: '#f97316' }, { id: 'pink', name: '粉', hex: '#ec4899' },
  { id: 'lime', name: '萊姆', hex: '#a3e635' }, { id: 'white', name: '白', hex: '#f1f5f9' },
];
export function validPlayerColor(c) {
  if (typeof c !== 'string') return '';
  const v = c.trim().toLowerCase();
  return PLAYER_COLOR_PALETTE.some((p) => p.hex === v) ? v : '';
}
// 未選色時依名稱給穩定預設色
export function defaultPlayerColor(key) {
  const s = String(key || '');
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return PLAYER_COLOR_PALETTE[h % PLAYER_COLOR_PALETTE.length].hex;
}
export const resolvePlayerColor = (c, key) => validPlayerColor(c) || defaultPlayerColor(key);

// ---------- 坐騎 ----------
export const MOUNTS = {
  sky_bird:     { id: 'sky_bird',     name: '蒼穹飛鳥',   icon: '🦅', cost: 300,  speedMult: 1.45, flyHeight: 4.0, desc: '基礎飛行坐騎，按 Z 騎乘升空拉高視野（飛速 ×1.45）' },
  frost_dragon: { id: 'frost_dragon', name: '冰霜幼龍',   icon: '🐉', cost: 600,  speedMult: 1.65, flyHeight: 4.4, desc: '冰晶雙翼高速巡場，按 Z 召喚飛行（飛速 ×1.65）' },
  mech_jet:     { id: 'mech_jet',     name: '噴射飛行器', icon: '🚀', cost: 900,  speedMult: 1.85, flyHeight: 4.8, desc: '雙引擎體素噴射背包，高速靈活機動（飛速 ×1.85）' },
  phoenix:      { id: 'phoenix',      name: '烈焰鳳凰',   icon: '🔥', cost: 1500, speedMult: 2.05, flyHeight: 5.4, desc: '金紅神鳥高空俯瞰全島，頂級飛速（飛速 ×2.05）' },
  storm_wolf:   { id: 'storm_wolf',   name: '雷霆機甲戰狼', icon: '🐺', cost: 1800, speedMult: 2.15, flyHeight: 5.6, desc: '鋼鐵裝甲機械狼，電光鬃毛與背部推進器奔馳天際（飛速 ×2.15）' },
  star_bike:    { id: 'star_bike',    name: '浮空星艦摩托', icon: '🛸', cost: 2200, speedMult: 2.25, flyHeight: 5.8, desc: '反重力懸浮機車，離子尾流極速穿梭（飛速 ×2.25）' },
  void_dragon:  { id: 'void_dragon',  name: '虛空星界龍',  icon: '🌌', cost: 2800, speedMult: 2.35, flyHeight: 6.0, desc: '深紫色星辰巨龍，環繞星環與星屑，傳說級極速（飛速 ×2.35）' },
};
export const normalizeOwnedMounts = (list) => (Array.isArray(list) ? [...new Set(list.filter((id) => typeof id === 'string' && MOUNTS[id]))] : []);
export const validEquippedMount = (id, owned) => (typeof id === 'string' && MOUNTS[id] && (owned || []).includes(id) ? id : '');

// ---------- 科技樹重置退款：加總所有已花費鑽石 ----------
export function techRefundTotal(tree) {
  let sum = 0;
  for (const id of Object.keys(TECH_NODES)) {
    const lv = techLevel(tree, id);
    for (let i = 0; i < lv; i++) sum += techCost(id, i);
  }
  return Math.max(0, Math.round(sum));
}

// ---------- 每波怪物數量上限 ----------
export const MAX_WAVE_MOBS = 45;

// ---------- 防禦塔 4 階分支覺醒（Lv.3 解鎖，13 座塔 4 向星盤分支） ----------
export const TOWER_BRANCH_LEVEL = 3;
export const TARGET_PRIORITIES = [
  { id: 'first',  label: '最前面', icon: '🏃', desc: '優先鎖定剩餘路徑最接近主堡核心的敵人' },
  { id: 'strong', label: '血最多', icon: '💪', desc: '優先集火射程內目前血量最高的敵人' },
  { id: 'air',    label: '空軍優先', icon: '🕊️', desc: '優先鎖定懸浮／飛行／天空系怪物，沒有空軍時改打最前面' },
  { id: 'boss',   label: 'Boss優先', icon: '👹', desc: '優先鎖定 Boss、菁英與黃金逃跑史萊姆，沒有時改打最前面' },
];
// 舊存檔／舊客戶端值相容：default→first、strongest→strong、flying→air
export function normalizeTargetPriority(v) {
  if (v === 'strong' || v === 'strongest') return 'strong';
  if (v === 'air' || v === 'flying') return 'air';
  if (v === 'boss') return 'boss';
  return 'first';
}
export const TOWER_NO_ANTI_AIR = new Set(['spikes', 'barracks', 'aura', 'miner', 'summoner']);
export function isValidTargetPriority(v) {
  return ['first', 'strong', 'air', 'boss', 'default', 'strongest', 'flying'].includes(v);
}

export const TOWER_BRANCH_IDS = ['a', 'b', 'c', 'd'];
export const TOWER_BRANCH_SLOT_COLORS = { a: '#fbbf24', b: '#38bdf8', c: '#a855f7', d: '#ef4444' };
export const TOWER_BRANCH_SLOT_LABELS = { a: 'A 分支', b: 'B 分支', c: 'C 分支', d: 'D 分支' };

export const TOWER_BRANCHES = {
  mg: {
    a: { id: 'a', name: '原版強化', shortName: '基礎', icon: '🎯', color: '#fbbf24', slotColor: '#fbbf24', tag: 'A線常駐', desc: '維持原版機槍塔高速連射型態，獲得基礎強化（傷害 +12%、攻速 +8%）；可於星盤解鎖 B/C/D 特色分支替換' },
    b: { id: 'b', name: '抑制槍', shortName: '抑制', icon: '📡', color: '#38bdf8', slotColor: '#38bdf8', tag: '定身沉默', desc: '對同一目標連續射擊滿 6 發後，於目標周圍釋放壓制脈衝，造成範圍「定身」並「沉默（怪物技能失效）」（Boss 沉默＋短暫強減速）' },
    c: { id: 'c', name: '戰鬥機', shortName: '戰機', icon: '✈️', color: '#a855f7', slotColor: '#a855f7', tag: '停機坪空襲', desc: '防禦塔外觀轉為停機坪，派出 1 架戰鬥機於場上追蹤怪物移動並邊飛邊攻擊，目標死亡自動轉向下一隻或返航' },
    d: { id: 'd', name: '金幣槍', shortName: '金幣', icon: '💰', color: '#ef4444', slotColor: '#ef4444', tag: '賞金標記', desc: '命中的敵人掛上「金幣標記」，該敵人死亡時（不限金幣槍尾刀）額外掉落金幣；AI 優先瞄準尚未被標記的目標' },
  },
  ice: {
    a: { id: 'a', name: '原版強化', shortName: '基礎', icon: '❄️', color: '#fbbf24', slotColor: '#fbbf24', tag: 'A線常駐', desc: '維持原版寒冰光束減速型態，獲得基礎強化（傷害 +12%、攻速 +8%）；可於星盤解鎖 B/C/D 特色分支替換' },
    b: { id: 'b', name: '群冰塔', shortName: '群冰', icon: '❄️', color: '#38bdf8', slotColor: '#38bdf8', tag: '範圍緩速', desc: '在射程範圍內穩定對所有命中半徑 3.6 格敵人施加範圍緩速控場，全面拖慢怪群推進' },
    c: { id: 'c', name: '破綻塔', shortName: '破綻', icon: '🎯', color: '#a855f7', slotColor: '#a855f7', tag: '易傷暴擊', desc: '取消原本的減速與疊加緩速效果，改為給命中的敵人掛上「破綻」狀態（受到所有傷害 +45%，明顯高於寒冰緩速的 +25%；被暴擊率 +18%）' },
    d: { id: 'd', name: '冬天塔', shortName: '冬天', icon: '🌨️', color: '#ef4444', slotColor: '#ef4444', tag: '全圖寒潮', desc: '每隔 8 秒觸發一次全地圖寒潮，為場上所有存活怪物統一上一層減速，並搭配全圖飄雪視覺提示' },
  },
  cannon: {
    a: { id: 'a', name: '原版強化', shortName: '基礎', icon: '💣', color: '#fbbf24', slotColor: '#fbbf24', tag: 'A線常駐', desc: '維持原版加農砲範圍砲擊型態，獲得基礎強化（傷害 +12%、攻速 +8%）；可於星盤解鎖 B/C/D 特色分支替換' },
    b: { id: 'b', name: '定時塔', shortName: '定時', icon: '💣', color: '#38bdf8', slotColor: '#38bdf8', tag: '黏著引爆', desc: '將定時炸藥直接黏在敵人身上倒數 2.5 秒後大範圍引爆；若敵人在引爆前提前死亡，炸藥立即在原地引爆（單怪最多 2 顆）' },
    c: { id: 'c', name: '散射炮', shortName: '散射', icon: '🎆', color: '#a855f7', slotColor: '#a855f7', tag: '全體齊射', desc: '單發傷害較低（62%），但開火時射程內每一個敵人（含飛行怪）皆同時受到砲彈轟炸（單次上限 16 名目標；同一隻怪每次齊射最多承受 2 發砲彈的爆炸，避免過度疊加）' },
    d: { id: 'd', name: '推推炮', shortName: '推推', icon: '🌊', color: '#ef4444', slotColor: '#ef4444', tag: '路徑擊退', desc: '射出重砲，單發傷害 +22%、冷卻 +12%，命中後將該目標與後方路徑上最多 4 名敵人沿路徑向後推回一段距離（Boss 免疫位移，同一隻怪 3 秒內不會再次被推）' },
  },
  barracks: {
    a: { id: 'a', name: '原版強化', shortName: '基礎', icon: '🛡️', color: '#fbbf24', slotColor: '#fbbf24', tag: 'A線常駐', desc: '維持原版單體英雄駐守型態，獲得基礎強化（英雄生命 +12%、攻擊 +12%）；可於星盤解鎖 B/C/D 特色分支替換' },
    b: { id: 'b', name: '狂風劍聖', shortName: '劍聖', icon: '⚔️', color: '#38bdf8', slotColor: '#38bdf8', tag: '高速暴擊', desc: '英雄攻速 +28%、暴擊率 +18%，每第 3 刀發動 1.6× 範圍橫掃斬擊；每 4.5 秒施放「旋風斬」：對周圍 3.0 格所有敵人造成 2.4× 爆發群傷' },
    c: { id: 'c', name: '貫空龍騎', shortName: '龍騎', icon: '🔱', color: '#a855f7', slotColor: '#a855f7', tag: '投矛對空', desc: '英雄可攻擊地面與飛行怪：以 5.8 格射程投擲破甲長矛；每 5.5 秒施放「雷霆貫穿槍」：對目標與周圍 3.2 格敵人（含飛行怪）造成 2.2× 雷霆傷害並破甲 4 秒' },
    d: { id: 'd', name: '炎魔狂戰', shortName: '狂戰', icon: '🔥', color: '#ef4444', slotColor: '#ef4444', tag: '烈焰自爆', desc: '英雄傷害 +22%、攻速 +15%、血量 -18%、重生時間減半，血量越低攻速與傷害越高（最高 +45%）；每 5 秒施放「烈焰重劈」（2.1× 範圍灼燒），陣亡時原地引爆烈焰震波：2.8 格內敵人受到英雄傷害 2.8 倍的範圍傷害並暈眩 0.9 秒（Boss 改為短暫強減速）' },
  },
  spikes: {
    a: { id: 'a', name: '原版強化', shortName: '基礎', icon: '🗡️', color: '#fbbf24', slotColor: '#fbbf24', tag: 'A線常駐', desc: '維持原版路徑地刺型態，獲得基礎強化（傷害 +12%、觸發速度 +8%）；可於星盤解鎖 B/C/D 特色分支替換' },
    b: { id: 'b', name: '彈射飛針', shortName: '飛針', icon: '🌵', color: '#38bdf8', slotColor: '#38bdf8', tag: '飛針對空', desc: '觸發冷卻縮短 25%，刺出時向 3.5 格內彈射 2 根對空飛刺（65% 傷害）' },
    c: { id: 'c', name: '彈簧跳板', shortName: '跳板', icon: '🌀', color: '#a855f7', slotColor: '#a855f7', tag: '彈飛回推', desc: '維持原本刺擊傷害與冷卻，踩中後將最多 3 隻怪沿路徑彈回 2.2 格（Boss 只退 0.7 格）並短暈 0.7 秒（同一隻怪 5 秒內不會再次被彈飛）' },
    d: { id: 'd', name: '貪婪捕獸夾', shortName: '捕獸夾', icon: '🪤', color: '#ef4444', slotColor: '#ef4444', tag: '定身賞金', desc: '維持原本刺擊傷害與冷卻；捕獸夾每 3.5 秒重裝一次，夾住首名踏入的敵人定身 1.8 秒（強緩速）並掛上賞金標記，該敵人死亡時額外掉落金幣（不限尾刀）' },
  },
  sniper: {
    a: { id: 'a', name: '原版強化', shortName: '基礎', icon: '🎯', color: '#fbbf24', slotColor: '#fbbf24', tag: 'A線常駐', desc: '維持原版高傷狙擊雷射型態，獲得基礎強化（傷害 +12%、攻速 +8%）；可於星盤解鎖 B/C/D 特色分支替換' },
    b: { id: 'b', name: '獵王狙擊', shortName: '獵王', icon: '🎯', color: '#38bdf8', slotColor: '#38bdf8', tag: '斬殺連發', desc: '暴擊率 +20%、對 Boss 與血量低於 40% 敵人傷害 +45%，擊殺目標立即返還 50% 冷卻' },
    c: { id: 'c', name: '棱鏡灼燒', shortName: '棱鏡', icon: '🔺', color: '#a855f7', slotColor: '#a855f7', tag: '升溫雷射', desc: '持續照射單一目標升溫光束，每 0.68 秒發射一次（每發為原傷害 42%），每發傷害遞增最高達 2.1×，切換目標時重置' },
    d: { id: 'd', name: '衛星定位塔', shortName: '定位', icon: '🛰️', color: '#ef4444', slotColor: '#ef4444', tag: '軌道補刀', desc: '為目標掛上 4 秒雷射鎖定（全隊對其傷害 +28%），每累積 7 次友塔命中即召喚免費軌道雷射補刀（1.8 倍傷害）' },
  },
  aura: {
    a: { id: 'a', name: '原版強化', shortName: '基礎', icon: '✨', color: '#fbbf24', slotColor: '#fbbf24', tag: 'A線常駐', desc: '維持原版輔助光環型態，光環增益再 +15%（受單塔 +40% 攻速上限保護）；可於星盤解鎖 B/C/D 特色分支替換' },
    b: { id: 'b', name: '守護力場', shortName: '守護', icon: '🛡️', color: '#38bdf8', slotColor: '#38bdf8', tag: '震退淨化', desc: '每 4.5 秒釋放衝擊波震退並減速範圍敵人 2.0 秒，且範圍內友塔抗減速、減半暈眩' },
    c: { id: 'c', name: '財富圖騰', shortName: '財富', icon: '🏺', color: '#a855f7', slotColor: '#a855f7', tag: '賞金折扣', desc: '攻速增幅減半，改賦予範圍內友塔「擊殺額外掉金幣」與局內升級 8% 金幣折扣（上限 15%）' },
    d: { id: 'd', name: '同步稜鏡', shortName: '同步', icon: '💎', color: '#ef4444', slotColor: '#ef4444', tag: '暴擊連動', desc: '與最近 2 座輸出塔建立雷射連線，任一塔觸發暴擊時另一塔立刻免費追擊一次（0.6 秒內置冷卻）' },
  },
  tesla: {
    a: { id: 'a', name: '原版強化', shortName: '基礎', icon: '⚡', color: '#fbbf24', slotColor: '#fbbf24', tag: 'A線常駐', desc: '維持原版磁暴電弧連鎖型態，獲得基礎強化（傷害 +12%、攻速 +8%）；可於星盤解鎖 B/C/D 特色分支替換' },
    b: { id: 'b', name: '磁暴電場', shortName: '電場', icon: '🌀', color: '#38bdf8', slotColor: '#38bdf8', tag: '持續電域', desc: '主目標傷害 +25%，每次放電在目標腳下留存 2.5 秒高壓電場持續電擊周圍敵人（每跳 18% 傷害，同一隻怪同時最多受到 2 個電場的電擊）' },
    c: { id: 'c', name: '蓄能雷柱', shortName: '雷柱', icon: '🌩️', color: '#a855f7', slotColor: '#a855f7', tag: '必暴重擊', desc: '每 3.8 秒蓄滿降下巨型雷柱重創目標（原傷害 6.4 倍、必暴擊＋定身 1.0 秒＋周圍敵人感電），並保留電弧連鎖' },
    d: { id: 'd', name: '電磁脈衝塔', shortName: 'EMP', icon: '📡', color: '#ef4444', slotColor: '#ef4444', tag: '破盾沉默', desc: '釋放環形 EMP 震波震碎敵人護盾、對飛行怪施加強力減速並短暫沉默 2.0 秒' },
  },
  sky_cannon: {
    a: { id: 'a', name: '原版強化', shortName: '基礎', icon: '🛰️', color: '#fbbf24', slotColor: '#fbbf24', tag: 'A線常駐', desc: '維持原版全圖軌道砲擊型態，獲得基礎強化（傷害 +12%、攻速 +8%）；可於星盤解鎖 B/C/D 特色分支替換' },
    b: { id: 'b', name: '軌道精準', shortName: '軌道', icon: '🛰️', color: '#38bdf8', slotColor: '#38bdf8', tag: '極速破甲', desc: '砲彈飛行時間縮短 45%，對飛行怪與 Boss 傷害 +40% 並附帶 3 秒破甲（+20% 易傷）' },
    c: { id: 'c', name: '生化酸雨彈', shortName: '酸雨', icon: '🧪', color: '#a855f7', slotColor: '#a855f7', tag: '腐蝕酸池', desc: '砲彈落地形成 5 秒腐蝕酸池，持續對範圍敵人扣血（每跳為砲彈傷害的 8%）並施加破甲易傷；同一隻怪同時最多受到 2 個酸池的腐蝕' },
    d: { id: 'd', name: '補給軌道砲', shortName: '空投艙', icon: '📦', color: '#ef4444', slotColor: '#ef4444', tag: '迷你機槍', desc: '落地爆炸後就地展開 7 秒「迷你自動機槍艙」掃射附近敵人（每 0.45 秒 38% 傷害；每座天空砲同時上限 1 座）' },
  },
  flamethrower: {
    a: { id: 'a', name: '原版強化', shortName: '基礎', icon: '🔥', color: '#fbbf24', slotColor: '#fbbf24', tag: 'A線常駐', desc: '維持原版扇形烈焰噴射型態，獲得基礎強化（傷害 +12%、攻速 +8%）；可於星盤解鎖 B/C/D 特色分支替換' },
    b: { id: 'b', name: '煉獄焦土', shortName: '焦土', icon: '🌋', color: '#38bdf8', slotColor: '#38bdf8', tag: '火海持續', desc: '擴大射程 +1.8 格與扇形 25%，每第 4 次噴射在目標腳下點燃持續 3.0 秒的焦土火海' },
    c: { id: 'c', name: '藍焰熔爐', shortName: '藍焰', icon: '🔵', color: '#a855f7', slotColor: '#a855f7', tag: '高溫融甲', desc: '窄束遠距藍白高溫噴流，持續融甲（+22% 易傷）並對護盾造成雙倍傷害' },
    d: { id: 'd', name: '引爆火油槍', shortName: '火油', icon: '🛢️', color: '#ef4444', slotColor: '#ef4444', tag: '疊層引爆', desc: '前 3 次噴射塗抹火油施加緩速與油層，第 4 次噴射引爆範圍內所有沾油敵人，依油層造成範圍爆炸（1 層 0.8 倍、2 層 1.05 倍、3 層 1.3 倍傷害）' },
  },
  charm: {
    a: { id: 'a', name: '原版強化', shortName: '基礎', icon: '💜', color: '#fbbf24', slotColor: '#fbbf24', tag: 'A線常駐', desc: '維持原版心靈魅惑路障型態，獲得基礎強化（精神傷害 +12%、攻速 +8%）；可於星盤解鎖 B/C/D 特色分支替換' },
    b: { id: 'b', name: '心靈震盪', shortName: '震盪', icon: '🔮', color: '#38bdf8', slotColor: '#38bdf8', tag: '群體易傷', desc: '命中釋放半徑 3.5 格心靈衝擊波，範圍敵人減速 2.0 秒並附加 3.5 秒全傷害易傷 +20%' },
    c: { id: 'c', name: '恐懼尖塔', shortName: '恐懼', icon: '👻', color: '#a855f7', slotColor: '#a855f7', tag: '逆行恐懼', desc: '取消魅惑互打，命中傷害 +60%，並施加「恐懼」使普通敵人沿路徑往回狂奔 1.8 秒（結束後 6 秒免疫恐懼）；Boss 不會逃跑，改為恐懼期間強減速' },
    d: { id: 'd', name: '傀儡複製體', shortName: '幻影', icon: '🎭', color: '#ef4444', slotColor: '#ef4444', tag: '亡魂召喚', desc: '對目標掛上 5 秒魂印，敵人期間死亡時原地誕生 1 隻紫色幻影替我方作戰 6 秒（每塔上限 3 隻）' },
  },
  miner: {
    a: { id: 'a', name: '原版強化', shortName: '基礎', icon: '⛏️', color: '#fbbf24', slotColor: '#fbbf24', tag: 'A線常駐', desc: '維持原版波末採礦結算型態，獲得基礎強化（產金 +15%）；可於星盤解鎖 B/C/D 特色分支替換' },
    b: { id: 'b', name: '建材精煉', shortName: '建材', icon: '🧱', color: '#38bdf8', slotColor: '#38bdf8', tag: '穩定地板', desc: '金礦旁 80% 機率產出 +2 塊地板，無金礦時也有 25% 機率產出 +1 塊地板' },
    c: { id: 'c', name: '賞金雷射鑽', shortName: '雷射鑽', icon: '💎', color: '#a855f7', slotColor: '#a855f7', tag: '採礦兼輸出', desc: '被動產金略降，改在戰鬥中主動發射雷射切割敵人並依傷害噴出額外金幣' },
    d: { id: 'd', name: '淘金賭場', shortName: '賭場', icon: '🎰', color: '#ef4444', slotColor: '#ef4444', tag: '波末大獎', desc: '每波結束進行幸運開礦，有機率觸發 2.5× 暴富金幣大獎、額外地板建材或裝備碎片' },
  },
  summoner: {
    a: { id: 'a', name: '原版強化', shortName: '基礎', icon: '⚜️', color: '#fbbf24', slotColor: '#fbbf24', tag: 'A線常駐', desc: '維持原版逆向推進盟友型態，獲得基礎強化（盟友生命 +12%、攻擊 +12%）；可於星盤解鎖 B/C/D 特色分支替換' },
    b: { id: 'b', name: '狂風先鋒', shortName: '先鋒', icon: '⚔️', color: '#38bdf8', slotColor: '#38bdf8', tag: '快攻人海', desc: '召喚冷卻縮短 30%、盟友傷害 +18% 且攻速 +12%，高速人海壓境' },
    c: { id: 'c', name: '秘法弓法團', shortName: '弓法', icon: '🏹', color: '#a855f7', slotColor: '#a855f7', tag: '遠程對空', desc: '召喚遠程秘法弓手／法師盟友，拉開安全距離齊射且可攻擊空中飛行怪' },
    d: { id: 'd', name: '方塊巨像', shortName: '巨像', icon: '🗿', color: '#ef4444', slotColor: '#ef4444', tag: '巨型重擊', desc: '上限改為 1 隻，召喚 2 倍體型高血量符文方塊巨像，每次攻擊造成大範圍震地重擊' },
  },
};

export const TOWER_BRANCH_MILESTONES = {
  mg: {
    c: { stat: 'kills', target: 150, altStat: 'builds', altTarget: 10, label: '機槍塔累計擊殺 150 隻敵人（或建造 10 次）' },
    d: { stat: 'branchPicks', target: 12, altStat: 'kills', altTarget: 400, label: '機槍塔累計選擇分支 12 次（或擊殺 400 隻敵人）' },
  },
  ice: {
    c: { stat: 'slows', target: 200, label: '寒冰塔累計減速／凍結 200 次' },
    d: { stat: 'hits', target: 450, label: '寒冰塔累計參與擊殺／命中 450 次' },
  },
  cannon: {
    c: { stat: 'damage', target: 40000, altStat: 'builds', altTarget: 10, label: '加農砲累計造成 40,000 傷害（或建造 10 次）' },
    d: { stat: 'kills', target: 400, label: '加農砲累計擊殺 400 名敵人' },
  },
  barracks: {
    c: { stat: 'damage', target: 25000, altStat: 'builds', altTarget: 10, label: '英雄塔累計承傷／攻擊 25,000（或建造 10 次）' },
    d: { stat: 'kills', target: 250, label: '英雄塔累計重生／擊殺 250 次' },
  },
  spikes: {
    c: { stat: 'hits', target: 350, label: '地刺累計刺傷 350 次' },
    d: { stat: 'kills', target: 250, label: '地刺累計參與擊殺 250 次' },
  },
  sniper: {
    c: { stat: 'crits', target: 120, label: '狙擊雷射塔累計暴擊 120 次' },
    d: { stat: 'eliteKills', target: 30, label: '狙擊雷射塔累計擊殺精英或 Boss 30 隻' },
  },
  aura: {
    c: { stat: 'waves', target: 25, label: '光環輔助塔累計覆蓋 25 波' },
    d: { stat: 'auraKills', target: 600, label: '光環內友塔累計擊殺 600 名敵人' },
  },
  tesla: {
    c: { stat: 'chains', target: 600, label: '磁暴雷電塔累計電弧彈跳 600 次' },
    d: { stat: 'kills', target: 350, label: '磁暴雷電塔累計擊殺 350 名敵人' },
  },
  sky_cannon: {
    c: { stat: 'hits', target: 300, label: '天空砲累計命中 300 次' },
    d: { stat: 'airBossKills', target: 80, label: '天空砲累計擊殺飛行怪或 Boss 80 隻' },
  },
  flamethrower: {
    c: { stat: 'burns', target: 350, label: '噴火槍累計點燃 350 次' },
    d: { stat: 'burnDamage', target: 35000, label: '噴火槍累計燃燒傷害 35,000' },
  },
  charm: {
    c: { stat: 'charms', target: 120, label: '迷惑塔累計魅惑 120 次' },
    d: { stat: 'kills', target: 300, label: '迷惑塔累計干擾／擊殺 300 次' },
  },
  miner: {
    c: { stat: 'gold', target: 5000, label: '挖礦塔累計產出 5,000G' },
    d: { stat: 'floors', target: 40, altStat: 'gold', altTarget: 15000, label: '挖礦塔累計產出 40 地板（或 15,000G）' },
  },
  summoner: {
    c: { stat: 'summons', target: 100, label: '召喚塔累計召喚 100 隻盟友' },
    d: { stat: 'kills', target: 250, label: '召喚盟友累計擊殺 250 名敵人' },
  },
};

export const TOWER_BRANCH_STAT_KEYS = [
  'builds', 'branchPicks', 'kills', 'damage', 'hits', 'slows', 'crits',
  'eliteKills', 'waves', 'auraKills', 'chains', 'airBossKills', 'burns',
  'burnDamage', 'charms', 'gold', 'floors', 'summons',
];

export function getTowerBranchDef(towerType, branch) {
  if (!branch || !TOWER_BRANCH_IDS.includes(branch)) return null;
  const b = TOWER_BRANCHES[towerType];
  return b ? b[branch] || null : null;
}

export function normalizeTowerBranchStats(raw) {
  const out = {};
  const src = raw && typeof raw === 'object' ? raw : {};
  for (const tk of LOADOUT_TOWERS) {
    const s = src[tk] && typeof src[tk] === 'object' ? src[tk] : {};
    const entry = {};
    for (const k of TOWER_BRANCH_STAT_KEYS) {
      const v = Math.max(0, Math.floor(Number(s[k]) || 0));
      if (v > 0) entry[k] = v;
    }
    out[tk] = entry;
  }
  return out;
}

export function getTowerBranchMilestoneProgress(towerType, branch, stats) {
  if (branch === 'a' || branch === 'b') {
    return { met: true, current: 1, target: 1, pct: 100, label: '預設免費解鎖' };
  }
  const ms = TOWER_BRANCH_MILESTONES[towerType] && TOWER_BRANCH_MILESTONES[towerType][branch];
  if (!ms) return { met: true, current: 1, target: 1, pct: 100, label: '' };
  const s = (stats && stats[towerType]) || {};
  const cur1 = Math.max(0, Math.floor(Number(s[ms.stat]) || 0));
  const tgt1 = Math.max(1, ms.target);
  const pct1 = Math.min(100, Math.round((cur1 / tgt1) * 100));
  const met1 = cur1 >= tgt1;
  if (ms.altStat && ms.altTarget) {
    const cur2 = Math.max(0, Math.floor(Number(s[ms.altStat]) || 0));
    const tgt2 = Math.max(1, ms.altTarget);
    const pct2 = Math.min(100, Math.round((cur2 / tgt2) * 100));
    const met2 = cur2 >= tgt2;
    const useAlt = !met1 && (met2 || pct2 > pct1);
    return {
      met: met1 || met2,
      current: useAlt ? cur2 : cur1,
      target: useAlt ? tgt2 : tgt1,
      pct: Math.max(pct1, pct2),
      primaryCurrent: cur1, primaryTarget: tgt1,
      altCurrent: cur2, altTarget: tgt2,
      label: ms.label,
    };
  }
  return { met: met1, current: cur1, target: tgt1, pct: pct1, label: ms.label };
}

export function normalizeTowerBranchUnlocked(raw, stats = null) {
  const out = {};
  const src = raw && typeof raw === 'object' ? raw : {};
  const st = stats ? normalizeTowerBranchStats(stats) : null;
  for (const tk of LOADOUT_TOWERS) {
    const set = new Set(['a', 'b']);
    if (Array.isArray(src[tk])) {
      for (const b of src[tk]) if (TOWER_BRANCH_IDS.includes(b)) set.add(b);
    }
    if (st) {
      for (const b of ['c', 'd']) {
        if (getTowerBranchMilestoneProgress(tk, b, st).met) set.add(b);
      }
    }
    out[tk] = TOWER_BRANCH_IDS.filter((b) => set.has(b));
  }
  return out;
}

// 🧪 「可否選用」用的分支解鎖表：測試全解鎖開啟時每座塔 A/B/C/D 皆視為已解鎖；
// 關閉時等同真實的 normalizeTowerBranchUnlocked。存檔一律使用真實的 normalizeTowerBranchUnlocked，請勿用這個寫檔。
export function effectiveTowerBranchUnlocked(raw, stats = null) {
  if (TEST_UNLOCK_ALL_TOWERS_AND_BRANCHES) {
    const out = {};
    for (const tk of LOADOUT_TOWERS) out[tk] = [...TOWER_BRANCH_IDS];
    return out;
  }
  return normalizeTowerBranchUnlocked(raw, stats);
}

export function normalizeTowerBranchLoadout(raw, unlocked = null) {
  const out = {};
  const src = raw && typeof raw === 'object' ? raw : {};
  const unl = normalizeTowerBranchUnlocked(unlocked);
  for (const tk of LOADOUT_TOWERS) {
    const avail = unl[tk] || ['a', 'b'];
    const picked = [];
    if (Array.isArray(src[tk])) {
      for (const b of src[tk]) {
        if (avail.includes(b) && !picked.includes(b) && picked.length < 2) picked.push(b);
      }
    }
    for (const fallback of avail) {
      if (picked.length >= 2) break;
      if (!picked.includes(fallback)) picked.push(fallback);
    }
    out[tk] = picked;
  }
  return out;
}

// ---------- 防禦塔組合效果（兩座塔配合觸發額外聯動） ----------
export const TOWER_COMBOS = [
  {
    id: 'frost_shatter',
    name: '碎冰爆裂',
    icon: '❄️💣',
    color: '#38bdf8',
    towers: ['ice', 'cannon', 'sky_cannon'],
    desc: '寒冰緩速／凍結／破綻中的敵人被加農砲／天空砲擊中時碎裂：追加 +45%（凍結 +70%）傷害並向 3.0 格濺射碎冰（冷卻 1.5s）',
  },
  {
    id: 'overload',
    name: '超載引爆',
    icon: '🔥⚡',
    color: '#fb923c',
    towers: ['flamethrower', 'tesla'],
    desc: '燃燒中的敵人被磁暴雷電塔擊中時引爆：造成 3.3 格雷火爆炸（雷電傷害 115%）並麻痺 1.0 秒（冷卻 2.0s）',
  },
  {
    id: 'scorch_impale',
    name: '熱浪穿刺',
    icon: '🔥⚙️',
    color: '#f87171',
    towers: ['flamethrower', 'spikes'],
    desc: '被噴火槍擊退的敵人 2.5 秒內撞上地刺：額外 +140% 穿刺傷害並定身 0.9 秒（僅燃燒經過為 +55%，冷卻 1.5s）',
  },
  {
    id: 'conductive_snipe',
    name: '導電狙殺',
    icon: '⚡🎯',
    color: '#22d3ee',
    towers: ['tesla', 'sniper'],
    desc: '感電麻痺中的敵人被狙擊雷射塔命中：傷害 +35% 並向周圍 3 名敵人彈射導電雷弧（40% 傷害，冷卻 2.0s）',
  },
  {
    id: 'brittle_barrage',
    name: '脆冰連射',
    icon: '❄️🔫',
    color: '#7dd3fc',
    towers: ['ice', 'mg'],
    desc: '寒冰緩速／凍結／破綻中的敵人被機槍塔連擊第 5 發時擊碎冰層：額外造成 2.1× 穿甲爆擊並附帶小範圍冰屑（冷卻 1.8s）',
  },
  {
    id: 'chaos_ambush',
    name: '混亂夾擊',
    icon: '💜🛡️',
    color: '#f472b6',
    towers: ['charm', 'barracks', 'spikes'],
    desc: '受迷惑／恐懼／魂印影響或與叛徒交戰的敵人被士兵／地刺命中：傷害 +45% 並為附近士兵回復 14% 血量（冷卻 2.0s）',
  },
  {
    id: 'overclock_vein',
    name: '超頻礦脈',
    icon: '⛏️✨',
    color: '#fbbf24',
    towers: ['miner', 'aura'],
    desc: '挖礦塔位於光環輔助塔範圍內時，採礦冷卻進一步縮短並提升產金效率，搭配金礦石可快速累積經濟與地板建材',
  },
  {
    id: 'twin_legion',
    name: '雙線軍團',
    icon: '🛡️⚔️',
    color: '#60a5fa',
    towers: ['summoner', 'barracks'],
    desc: '召喚塔盟友前線主動逆推攔截、英雄塔重裝駐守後防要道，形成前後雙層近戰防線',
  },
  {
    id: 'aura_resonance',
    name: '光環共鳴',
    icon: '✨🔗',
    color: '#fde047',
    towers: ['aura'],
    auraBoost: true,
    desc: '光環範圍內的防禦塔觸發任一組合效果時，該組合效果的傷害 +40%（士兵回血也 +40%：14% → 19.6%），名稱會加上「✨光環強化」',
  },
];

// ✨🔗 光環共鳴：光環範圍內的塔觸發組合效果時，組合傷害的加成倍率
export const AURA_COMBO_BONUS = 0.40;

export function getCombosForTower(towerType) {
  return TOWER_COMBOS.filter((c) => c.towers.includes(towerType));
}

// ---------- 實體戰術障礙柱子系統（1×1 與 2×2 混合，全海域隨機分布） ----------
// 可越過柱子視線的防禦塔（高拋／迫擊砲／全圖空襲／範圍法術／光環／駐守與地面陷阱）
// 其餘直線射擊塔（mg, ice, sniper, flamethrower, charm）會被柱子擋住視線
export const TOWER_IGNORES_PILLAR_LOS = new Set(['cannon', 'sky_cannon', 'tesla', 'aura', 'barracks', 'spikes', 'miner', 'summoner']);

export function pillarBounds(p) {
  const size = p && p.size === 2 ? 2 : 1;
  const half = TILE_SIZE * 0.5;
  const minX = p.gx * TILE_SIZE - half;
  const maxX = (p.gx + size - 1) * TILE_SIZE + half;
  const minZ = p.gz * TILE_SIZE - half;
  const maxZ = (p.gz + size - 1) * TILE_SIZE + half;
  const height = (p && typeof p.height === 'number' && p.height > 0) ? p.height : (size === 2 ? 3.6 : 2.8);
  return {
    minX, maxX, minZ, maxZ,
    cx: (minX + maxX) * 0.5,
    cz: (minZ + maxZ) * 0.5,
    width: size * TILE_SIZE,
    height,
    topY: FLOOR_Y + height,
  };
}

export function pillarTileSet(pillars) {
  const s = new Set();
  if (!Array.isArray(pillars)) return s;
  for (const p of pillars) {
    const sz = p && p.size === 2 ? 2 : 1;
    for (let dx = 0; dx < sz; dx++) {
      for (let dz = 0; dz < sz; dz++) {
        s.add(tkey(p.gx + dx, p.gz + dz));
      }
    }
  }
  return s;
}

export function isTileOccupiedByPillar(gx, gz, pillarsOrSet) {
  if (!pillarsOrSet) return false;
  const k = tkey(gx, gz);
  if (pillarsOrSet instanceof Set) return pillarsOrSet.has(k);
  if (Array.isArray(pillarsOrSet)) {
    for (const p of pillarsOrSet) {
      const sz = p && p.size === 2 ? 2 : 1;
      if (gx >= p.gx && gx < p.gx + sz && gz >= p.gz && gz < p.gz + sz) return true;
    }
  }
  return false;
}

// 2D 線段 (x1,z1)->(x2,z2) 與 AABB [minX,maxX]×[minZ,maxZ] 相交檢測（Slab Method）
export function segmentIntersectsAABB2D(x1, z1, x2, z2, minX, maxX, minZ, maxZ) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  let tmin = 0;
  let tmax = 1;
  if (Math.abs(dx) < 1e-8) {
    if (x1 < minX || x1 > maxX) return false;
  } else {
    let tx1 = (minX - x1) / dx;
    let tx2 = (maxX - x1) / dx;
    if (tx1 > tx2) { const tmp = tx1; tx1 = tx2; tx2 = tmp; }
    tmin = Math.max(tmin, tx1);
    tmax = Math.min(tmax, tx2);
    if (tmin > tmax) return false;
  }
  if (Math.abs(dz) < 1e-8) {
    if (z1 < minZ || z1 > maxZ) return false;
  } else {
    let tz1 = (minZ - z1) / dz;
    let tz2 = (maxZ - z1) / dz;
    if (tz1 > tz2) { const tmp = tz1; tz1 = tz2; tz2 = tmp; }
    tmin = Math.max(tmin, tz1);
    tmax = Math.min(tmax, tz2);
    if (tmin > tmax) return false;
  }
  return tmax >= 0 && tmin <= 1;
}

export function isBlockedByPillar(x1, z1, x2, z2, pillars, pad = 0.05) {
  if (!Array.isArray(pillars) || !pillars.length) return false;
  for (const p of pillars) {
    const b = pillarBounds(p);
    if (segmentIntersectsAABB2D(x1, z1, x2, z2, b.minX - pad, b.maxX + pad, b.minZ - pad, b.maxZ + pad)) {
      return true;
    }
  }
  return false;
}

// 3D 射線 (origin + t*dir, 0 <= t <= maxT) 檢測是否撞到任何柱子，回傳最近交點 t 或 null
export function rayHitPillar(origin, dir, maxT, pillars) {
  if (!Array.isArray(pillars) || !pillars.length) return null;
  let bestT = null;
  for (const p of pillars) {
    const b = pillarBounds(p);
    const minY = -2, maxY = b.topY;
    let tmin = 0, tmax = maxT;
    const axes = [
      [origin.x, dir.x, b.minX, b.maxX],
      [origin.y, dir.y, minY, maxY],
      [origin.z, dir.z, b.minZ, b.maxZ],
    ];
    let hit = true;
    for (const [o, d, mn, mx] of axes) {
      if (Math.abs(d) < 1e-8) {
        if (o < mn || o > mx) { hit = false; break; }
      } else {
        let t1 = (mn - o) / d;
        let t2 = (mx - o) / d;
        if (t1 > t2) { const tmp = t1; t1 = t2; t2 = tmp; }
        tmin = Math.max(tmin, t1);
        tmax = Math.min(tmax, t2);
        if (tmin > tmax) { hit = false; break; }
      }
    }
    if (hit && tmin >= 0 && tmin <= maxT && (bestT === null || tmin < bestT)) {
      bestT = tmin;
    }
  }
  return bestT;
}

// 玩家／飛行物圓形對柱子 AABB 的推開碰撞（回傳推開後座標與是否碰撞）
export function resolvePillarCollision(x, z, radius, pillars, y = FLOOR_Y) {
  if (!Array.isArray(pillars) || !pillars.length) return { x, z, hit: false };
  let px = x, pz = z, hit = false;
  for (let pass = 0; pass < 2; pass++) {
    for (const p of pillars) {
      const b = pillarBounds(p);
      if (y >= b.topY + 0.1) continue;
      const cx = Math.max(b.minX, Math.min(px, b.maxX));
      const cz = Math.max(b.minZ, Math.min(pz, b.maxZ));
      const dx = px - cx;
      const dz = pz - cz;
      const distSq = dx * dx + dz * dz;
      if (distSq < radius * radius) {
        hit = true;
        if (distSq > 1e-8) {
          const dist = Math.sqrt(distSq);
          const push = radius - dist;
          px += (dx / dist) * push;
          pz += (dz / dist) * push;
        } else {
          // 圓心剛好在 AABB 內部：往最近的邊推開
          const dLeft = Math.abs(px - b.minX);
          const dRight = Math.abs(b.maxX - px);
          const dTop = Math.abs(pz - b.minZ);
          const dBottom = Math.abs(b.maxZ - pz);
          const m = Math.min(dLeft, dRight, dTop, dBottom);
          if (m === dLeft) px = b.minX - radius;
          else if (m === dRight) px = b.maxX + radius;
          else if (m === dTop) pz = b.minZ - radius;
          else pz = b.maxZ + radius;
        }
      }
    }
  }
  return { x: px, z: pz, hit };
}

// ---------- 三職業武器系統（劍士／盾兵／工程師）＋敲擊升級錘 ----------
export const CLASS_IDS = ['swordsman', 'shieldbearer', 'engineer'];
export const DEFAULT_CLASS = 'swordsman';
export const CLASS_MAX_LEVEL = 5;
export const CLASS_DEFS = {
  swordsman: { id: 'swordsman', name: '劍士', icon: '🗡️', weapon: '能量巨劍', color: '#f87171', skill: '斬殺揮砍',
    desc: '左鍵揮砍前方近中距離敵人，造成高額百分比最大血量傷害（Boss／菁英折減）。' },
  shieldbearer: { id: 'shieldbearer', name: '盾兵', icon: '🛡️', weapon: '能量巨盾', color: '#fbbf24', skill: '震盪盾擊',
    desc: '左鍵釋放堅壁力場，暫時定身周圍怪物（Boss 時間減半）。' },
  engineer: { id: 'engineer', name: '工程師', icon: '🔧', weapon: '超頻脈衝扳手', color: '#22d3ee', skill: '超頻脈衝',
    desc: '左鍵釋放超頻脈衝，加速周圍防禦塔攻速（同塔重複施放只刷新時間）。' },
};
export const validClass = (c) => (CLASS_IDS.includes(c) ? c : DEFAULT_CLASS);
// 職業技能各等級數值（Lv.1 → Lv.5，關卡內用金幣升級）
export function classSkillStats(cls, level) {
  const lv = Math.max(1, Math.min(CLASS_MAX_LEVEL, Math.round(Number(level) || 1)));
  const k = lv - 1;
  if (cls === 'shieldbearer') return { level: lv, cd: +(7 - 0.3 * k).toFixed(2), radius: +(5.5 + 0.4 * k).toFixed(2), root: +(2.5 + 0.4 * k).toFixed(2), rootBoss: +(1.25 + 0.2 * k).toFixed(2) };
  if (cls === 'engineer') return { level: lv, cd: +(8 - 0.3 * k).toFixed(2), radius: +(6.5 + 0.4 * k).toFixed(2), haste: +(0.5 + 0.1 * k).toFixed(2), duration: +(5 + 0.6 * k).toFixed(2) };
  return { level: lv, cd: +(2.0 - 0.08 * k).toFixed(2), range: +(4.8 + 0.35 * k).toFixed(2), pct: +(0.18 + 0.02 * k).toFixed(3), pctBoss: +(0.035 + 0.004 * k).toFixed(3) };
}
// 升級到下一級所需金幣（Lv1→2 … Lv4→5）
export const CLASS_UPGRADE_COSTS = [150, 250, 400, 600];
export function classUpgradeCost(level) {
  const lv = Math.max(1, Math.round(Number(level) || 1));
  return lv >= CLASS_MAX_LEVEL ? 0 : CLASS_UPGRADE_COSTS[lv - 1];
}

// ==================== ⚙️ 當局武器科技樹（每場從頭用金幣點，回主城／新開一場歸零）====================
// 每個職業 3 條：主技能強化（Lv.1→5）＋科技分支 A、B（Lv.0→3）
export const CLASS_TECH_MAX = 3;
export const CLASS_TECH_COSTS = { a: [140, 240, 380], b: [150, 260, 400] };
export const CLASS_TECH_DEFS = {
  swordsman: {
    main: { id: 'main', icon: '⚔️', name: '斬殺強化' },
    a: { id: 'a', icon: '🌊', name: '劍氣延展', desc: '揮砍距離與扇形角度變大，更容易掃到遠處與兩側的敵人',
      range: [0, 0.7, 1.4, 2.1], halfAngle: [0, 10, 20, 30] },
    b: { id: 'b', icon: '❤️', name: '嗜血連斬', desc: '揮砍命中敵人時回復自身血量，並短時間提升移動速度',
      heal: [0, 4, 8, 12], speed: [0, 0.15, 0.25, 0.35], speedDur: 2.5 },
  },
  shieldbearer: {
    main: { id: 'main', icon: '🛡️', name: '震盪強化' },
    a: { id: 'a', icon: '💥', name: '巨盾震波', desc: '衝擊波半徑變大，被定身的怪物在定身期間承受更多傷害（破甲易傷）',
      radius: [0, 1.0, 2.0, 3.0], vuln: [0, 0.12, 0.24, 0.36] },
    b: { id: 'b', icon: '🏰', name: '鋼鐵壁壘', desc: '施放盾擊時替自己與範圍內隊友回復血量，並獲得減傷護盾',
      heal: [0, 8, 16, 24], reduce: [0, 0.20, 0.35, 0.50], shieldDur: 3 },
  },
  engineer: {
    main: { id: 'main', icon: '🔧', name: '超頻強化' },
    a: { id: 'a', icon: '⚡', name: '廣域矩陣', desc: '超頻半徑變大，被超頻的防禦塔額外提升攻擊力',
      radius: [0, 1.2, 2.4, 3.6], towerDmg: [0, 0.10, 0.20, 0.30] },
    b: { id: 'b', icon: '⚙️', name: '精密維修', desc: '每次超頻依命中的防禦塔數量回收金幣（單次最多計 5 座），並提升自身移動速度',
      goldPerTower: [0, 5, 10, 15], maxTowers: 5, speed: [0, 0.15, 0.25, 0.35], speedDur: 3 },
  },
};
const techLv = (v) => Math.max(0, Math.min(CLASS_TECH_MAX, Math.round(Number(v) || 0)));
export function normalizeClassTech(t) { const s = t || {}; return { a: techLv(s.a), b: techLv(s.b) }; }
// 分支從 currentLv 升到下一級所需金幣（滿級回傳 0）
export function classTechCost(branchId, currentLv) {
  const costs = CLASS_TECH_COSTS[branchId === 'b' ? 'b' : 'a'];
  const lv = techLv(currentLv);
  return lv >= CLASS_TECH_MAX ? 0 : costs[lv];
}
// 依職業與當局科技等級回傳目前生效的加成數值（前後端共用）
export function classTechBonus(cls, techObj) {
  const c = validClass(cls);
  const t = normalizeClassTech(techObj);
  const d = CLASS_TECH_DEFS[c];
  const a = d.a, b = d.b;
  if (c === 'swordsman') return { cls: c, a: t.a, b: t.b, rangeAdd: a.range[t.a], halfAngleAdd: a.halfAngle[t.a], heal: b.heal[t.b], speedBonus: b.speed[t.b], speedDur: b.speedDur };
  if (c === 'shieldbearer') return { cls: c, a: t.a, b: t.b, radiusAdd: a.radius[t.a], vuln: a.vuln[t.a], heal: b.heal[t.b], reduce: b.reduce[t.b], shieldDur: b.shieldDur };
  return { cls: c, a: t.a, b: t.b, radiusAdd: a.radius[t.a], towerDmg: a.towerDmg[t.a], goldPerTower: b.goldPerTower[t.b], maxTowers: b.maxTowers, speedBonus: b.speed[t.b], speedDur: b.speedDur };
}

// ==================== 🌱 難度種子與豐收作物（T-78）====================
// 大廳只選地圖；進入關卡後到中央沃土土坑按 [E] 種下難度種子，作物隨波次長大，過關後親手收成。
export const SEED_DEFS = {
  normal:    { id: 'normal', icon: '🌾', name: '陽光金麥種子', crop: '金黃閃耀巨型金麥叢', diff: '普通', stars: 1, hpMult: 1.0, dmgMult: 1.0, speedMult: 1.0, armorBonus: 0, eliteBonus: 0, rewardMult: 1.0, expMult: 1.0, gearCount: [1, 1], rarityShift: 0, color: '#facc15', recommend: '👤 建議 1 人 · 精良裝', desc: '溫暖陽光孕育的金麥，1 人穿著精良裝即可穩健守護' },
  hard:      { id: 'hard', icon: '🎃', name: '琥珀金瓜種子', crop: '發光巨型黃金南瓜王', diff: '困難', stars: 2, hpMult: 1.75, dmgMult: 1.25, speedMult: 1.05, armorBonus: 0.08, eliteBonus: 0.08, rewardMult: 1.6, expMult: 1.4, gearCount: [2, 2], rarityShift: 0, color: '#fb923c', recommend: '👥 建議 1～2 人 · 稀有～史詩裝', desc: '怪物血量與護甲明顯增強，收成的黃金南瓜更豐碩' },
  nightmare: { id: 'nightmare', icon: '🍇', name: '星光晶樹種子', crop: '璀璨紫水晶魔果寶樹', diff: '噩夢', stars: 3, hpMult: 3.1, dmgMult: 1.55, speedMult: 1.10, armorBonus: 0.15, eliteBonus: 0.16, rewardMult: 2.4, expMult: 2.0, gearCount: [2, 3], rarityShift: 1, minRarity: 3, color: '#c084fc', recommend: '👥 建議 2～3 人 · 史詩～傳說裝', desc: '菁英成群、自帶護甲減傷，建議組隊挑戰並保底史詩起跳' },
  hell:      { id: 'hell', icon: '🌸', name: '黃金聖樹種子', crop: '虹光黃金世界樹', diff: '地獄', stars: 4, hpMult: 5.5, dmgMult: 2.0, speedMult: 1.15, armorBonus: 0.22, eliteBonus: 0.24, rewardMult: 3.6, expMult: 3.0, gearCount: [3, 4], rarityShift: 2, minRarity: 4, color: '#f472b6', recommend: '👥 建議 3 人組隊 · 傳說／神話頂配', desc: '終極試煉！怪物超高血量與重甲，3 人頂配協力通關必出傳說／高機率神話' },
  beanstalk:           { id: 'beanstalk',           icon: '🌱', name: '普通無盡種子', crop: '星空通天魔豆樹', diff: '普通無盡', endlessDiff: 'normal',    stars: 1, hpMult: 1.0, dmgMult: 1.0, speedMult: 1.0, armorBonus: 0, eliteBonus: 0, rewardMult: 1.0, expMult: 1.0, gearCount: [1, 2], rarityShift: 0, color: '#34d399', recommend: '👤👥 1～3 人 · 無詞綴基準挑戰', desc: '標準無盡難度（無額外詞綴），每撐過 5 波長大一階並開花收成一次' },
  beanstalk_nightmare: { id: 'beanstalk_nightmare', icon: '👹', name: '噩夢無盡種子', crop: '熾焰通天魔豆樹', diff: '噩夢無盡', endlessDiff: 'nightmare', stars: 2, hpMult: 1.0, dmgMult: 1.0, speedMult: 1.0, armorBonus: 0, eliteBonus: 0, rewardMult: 1.5, expMult: 1.35, gearCount: [2, 2], rarityShift: 1, color: '#f97316', recommend: '👥 建議 1～3 人 · 每 5 波 1 詞綴', desc: '每 5 波隨機啟用 1 個戰鬥詞綴，魔核與核心素材掉落 ×1.5，計入噩夢無盡榜' },
  beanstalk_abyss:     { id: 'beanstalk_abyss',     icon: '🕳️', name: '深淵無盡種子', crop: '虛空通天魔豆樹', diff: '深淵無盡', endlessDiff: 'abyss',     stars: 3, hpMult: 1.0, dmgMult: 1.0, speedMult: 1.0, armorBonus: 0, eliteBonus: 0, rewardMult: 2.2, expMult: 1.75, gearCount: [2, 3], rarityShift: 2, color: '#c084fc', recommend: '👥 建議組隊頂配 · 每 5 波 2 詞綴', desc: '每 5 波隨機啟用 2 個不重複詞綴，魔核與核心素材掉落 ×2.2，計入深淵無盡榜' },
};
export const SEED_IDS_STAGE = ['normal', 'hard', 'nightmare', 'hell'];
export const SEED_IDS_ENDLESS = ['beanstalk', 'beanstalk_nightmare', 'beanstalk_abyss'];
export const BEAN_MILESTONE = 5;
export function seedGearCount(seedId) {
  const s = SEED_DEFS[seedId] || SEED_DEFS.normal;
  const [a, b] = s.gearCount;
  return a + Math.floor(Math.random() * (b - a + 1));
}
// 豐收裝備：沿用關卡掉落權重（大樹掉落使用 Boss 級權重），再依難度種子提升稀有度
export function rollHarvestGear(stageId, seedId, preferredTowers = null, wave = 0) {
  const s = SEED_DEFS[seedId] || SEED_DEFS.normal;
  let weights;
  const st = STAGES[stageId];
  if (String(seedId || '').startsWith('beanstalk') || !st || !st.bossWeights) {
    const w = Math.max(1, wave || 1);
    weights = w >= 30 ? [0, 12, 34, 34, 20] : w >= 20 ? [0, 22, 40, 28, 10] : w >= 10 ? [4, 36, 40, 18, 2] : [18, 46, 28, 8, 0];
  } else weights = st.bossWeights.slice();
  let idx = GEAR_RARITY_IDS.indexOf(pickRarityByWeights(weights));
  idx = Math.min(GEAR_RARITY_IDS.length - 1, idx + (s.rarityShift || 0));
  if (s.minRarity) idx = Math.max(idx, s.minRarity - 1);
  return makeTowerGear(randomTemplate(preferredTowers, stageId), GEAR_RARITY_IDS[idx], 0);
}
export function harvestDiamondsFor(stageId, seedId) {
  const st = STAGES[stageId];
  const s = SEED_DEFS[seedId] || SEED_DEFS.normal;
  return Math.round(((st && st.clearDiamonds) || 0) * (s.rewardMult || 1));
}
export function beanMilestoneDiamonds(milestone) {
  return Math.min(120, 20 + Math.floor(Math.max(BEAN_MILESTONE, milestone) / BEAN_MILESTONE) * 5);
}

export const DIFFICULTY_DROP_MULT = {
  normal: 1,
  hard: 1.5,
  nightmare: 2,
  hell: 3,
  beanstalk: 1,
  beanstalk_nightmare: 1.5,
  beanstalk_abyss: 2.2,
};

export const STAGE_CORE_KEY = {
  lava_rift: 'demon_core',
  spore_jungle: 'insect_core',
  dragon_altar: 'dragon_core',
  gravity_crystal: 'alien_core',
  cloud_islands: 'sky_core',
};

export function validStageDifficulty(stageId, diffId) {
  const isEnd = stageId === 'endless';
  const list = isEnd ? SEED_IDS_ENDLESS : SEED_IDS_STAGE;
  const id = String(diffId || '');
  return list.includes(id) ? id : (isEnd ? 'beanstalk' : 'normal');
}

export function stageDropPreview(stageId, seedId, missionMult = 1) {
  const sid = validStageDifficulty(stageId, seedId);
  const dMult = DIFFICULTY_DROP_MULT[sid] || 1;
  const sd = SEED_DEFS[sid] || SEED_DEFS.normal;
  if (stageId === 'endless') {
    return {
      seedId: sid,
      diamonds: Math.round(beanMilestoneDiamonds(BEAN_MILESTONE) * (sd.rewardMult || 1)),
      coreKey: 'alien_core',
      cores: Math.max(1, Math.round(1 * dMult)),
      tree_dew: Math.max(1, Math.round(4 * dMult)),
      refine_dust: Math.max(1, Math.round(3 * dMult)),
      lord_essence: Math.max(1, Math.round(1 * dMult)),
      endlessPerMilestone: true,
    };
  }
  const stageIdx = Math.max(1, (Object.keys(STAGES).indexOf(stageId) + 1) || 1);
  const isRacial = !!STAGE_CORE_KEY[stageId];
  const gMult = Math.max(1, Number(missionMult) || 1) * (isRacial ? 2 : 1);
  const totalMult = gMult * dMult;
  return {
    seedId: sid,
    diamonds: harvestDiamondsFor(stageId, sid),
    coreKey: STAGE_CORE_KEY[stageId] || 'demon_core',
    cores: Math.max(1, Math.round((stageIdx >= 3 ? 2 : 1) * totalMult)),
    tree_dew: Math.max(1, Math.round((3 + Math.min(3, stageIdx)) * totalMult)),
    refine_dust: Math.max(1, Math.round((2 + Math.min(2, Math.floor(stageIdx / 2))) * totalMult)),
    lord_essence: (stageIdx >= 2 || dMult > 1 || isRacial) ? Math.max(1, Math.round(1 * totalMult)) : 0,
    endlessPerMilestone: false,
  };
}

// ==================== 🗺️ 新機制地圖：佈局資料（伺服器與客戶端共用）====================
const lineTiles = (x1, z1, x2, z2, out) => {
  let x = x1, z = z1;
  out.push([x, z]);
  while (x !== x2 || z !== z2) {
    if (x !== x2) x += Math.sign(x2 - x); else z += Math.sign(z2 - z);
    out.push([x, z]);
  }
};
// 🗿 雙路古代遺跡：左路（北, gz<0）與右路（南, gz>0）兩條對稱路線；兩路之間與外圍是不可建造的遺跡岩壁，
// 玩家無法自行鋪路繞過引流閘門。閘門石位於各路靠近怪物島的入口。
export const RUINS_GATE_COST = 60;
export const RUINS_GATE_COOLDOWN_MS = 8000;
export function createRuinsLayout() {
  const left = [], right = [];
  lineTiles(12, 0, 12, -5, left); lineTiles(12, -5, 4, -5, left); lineTiles(4, -5, 4, 0, left);
  lineTiles(12, 0, 12, 5, right); lineTiles(12, 5, 4, 5, right); lineTiles(4, 5, 4, 0, right);
  const pathTiles = new Set([...left, ...right].map(([x, z]) => tkey(x, z)));
  // 路線兩側的可建塔平台
  const pads = [];
  for (let gx = 5; gx <= 11; gx++) pads.push([gx, -6], [gx, -4], [gx, 6], [gx, 4]);
  for (const gz of [-3, -2, -1, 1, 2, 3]) pads.push([3 + 1, gz]); // (4, gz) 玩家島東側
  const padTiles = new Set(pads.map(([x, z]) => tkey(x, z)));
  for (const k of pathTiles) padTiles.delete(k);
  const walls = new Set();
  for (let gx = 4; gx <= 12; gx++) for (let gz = -7; gz <= 7; gz++) {
    const k = tkey(gx, gz);
    if (!pathTiles.has(k) && !padTiles.has(k)) walls.add(k);
  }
  // 外圍再封一圈，避免從玩家島北側／南側繞出去鋪路
  for (let gx = 3; gx <= 13; gx++) { walls.add(tkey(gx, -8)); walls.add(tkey(gx, 8)); }
  for (let gz = -8; gz <= 8; gz++) { if (Math.abs(gz) >= 2) { walls.add(tkey(3, gz)); } }
  for (const k of pathTiles) walls.delete(k);
  for (const k of padTiles) walls.delete(k);
  for (let gx = -3; gx <= 3; gx++) for (let gz = -3; gz <= 3; gz++) walls.delete(tkey(gx, gz));
  for (const k of monsterTilesForCount(1)) walls.delete(k);
  return {
    pathTiles, padTiles, wallTiles: walls,
    leftGate: [tkey(12, -2)], rightGate: [tkey(12, 2)],
    leftGatePos: { gx: 12, gz: -2 }, rightGatePos: { gx: 12, gz: 2 },
    pillars: [[8, -4], [8, 4]],
  };
}
// ⚡ 雷暴磁能城：預鋪直線通道，兩側平台上矗立 3 座磁能避雷柱
export const STORM_ROD_RADIUS = 4;      // 避雷柱影響半徑（格）
export const STORM_ROD_HASTE = 0.35;    // 雷暴期間範圍內塔攻速 +35%
export function createStormLayout() {
  const path = [];
  lineTiles(4, 0, 12, 0, path);
  const rods = [[6, -2], [10, 2], [8, 3]];
  return { pathTiles: new Set(path.map(([x, z]) => tkey(x, z))), rods: rods.map(([gx, gz]) => ({ gx, gz })) };
}
export const isStormWave = (w) => w >= 2 && w % 2 === 0;
// 🌙 暗影墓園：預鋪直線通道，沿路設置 3 座驅魔提燈
export const LANTERN_RADIUS = 3.2;     // 提燈光圈半徑（格）
export const LANTERN_VULN = 0.25;      // 光圈內怪物受到傷害 +25%
export function createGraveyardLayout() {
  const path = [];
  lineTiles(4, 0, 12, 0, path);
  const lanterns = [[6, -2], [9, 2], [11, -2]];
  return { pathTiles: new Set(path.map(([x, z]) => tkey(x, z))), lanterns: lanterns.map(([gx, gz]) => ({ gx, gz })) };
}

// ==================== 🎲 每局隨機特殊地形格 ＋ 戰鬥突發隨機事件 ====================
export const OVERCLOCK_TILE_HASTE = 0.30;   // ⚡ 金色超頻格：上方建塔攻速 +30%
export const CURSE_TILE_SLOW = 0.30;        // 🔮 詛咒沼澤：怪物移速 -30%
export const CURSE_TILE_VULN = 0.20;        // 🔮 詛咒沼澤：怪物受到傷害 +20%
export const GOLD_ORE_MAX_HP = 3;           // 💎 可擊破金礦石血量（3 次技能或 [E] 敲碎）
export const RANDOM_TERRAIN_DEFS = {
  overclock: { id: 'overclock', icon: '⚡', name: '金色超頻格', desc: '蓋在上面的防禦塔攻速 +30%' },
  highland:  { id: 'highland',  icon: '⛰️', name: '天然高地',   desc: '蓋在上面的防禦塔射程 +25%' },
  curse:     { id: 'curse',     icon: '🔮', name: '詛咒沼澤',   desc: '怪物經過時緩速 -30% 且受傷 +20%' },
  gold_ore:  { id: 'gold_ore',  icon: '💎', name: '發光金礦石', desc: '使用技能或按 [E] 擊破噴出大量金幣與機率鑽石' },
};
export const RANDOM_WEATHER_DEFS = {
  tailwind:     { id: 'tailwind',     icon: '💨', name: '順風疾行', desc: '全隊跑速＋全場防禦塔攻速 +20%', duration: 22, hasteBonus: 0.20, moveBonus: 0.20 },
  thunderstorm: { id: 'thunderstorm', icon: '⚡', name: '突發雷雨', desc: '天降落雷隨機劈擊場上怪物造成範圍傷害', duration: 22, strikeInterval: 2.2 },
  blood_moon:   { id: 'blood_moon',   icon: '🔴', name: '紅月狂暴', desc: '怪物移速 +15%，但期間擊殺金幣 ×2！', duration: 20, speedMult: 1.15, bountyMult: 2.0 },
};
export const RANDOM_WEATHER_IDS = Object.keys(RANDOM_WEATHER_DEFS);
export const RANDOM_EVENT_DEFS = {
  golden_runner: { id: 'golden_runner', icon: '💰', name: '黃金史萊姆逃跑', desc: '限時追殺閃亮黃金史萊姆，擊殺爆出豐厚金幣與鑽石！' },
  airdrop:       { id: 'airdrop',       icon: '📦', name: '天降空投補給箱', desc: '靠近光柱按 [E] 或攻擊開啟，獲得全隊強化／免費升塔／金幣補給！' },
  weather_surge: { id: 'weather_surge', icon: '🌩️', name: '突發天氣變化',   desc: '場上天氣驟變，把握特殊加成與高回報！' },
};
export const RANDOM_EVENT_IDS = Object.keys(RANDOM_EVENT_DEFS);


// ==================== 👥 多人血量低倍率縮放 ＋ 難度綜合數值（T-123）====================
// 壓低多人血量膨脹：1人 1.00×、2人 1.35×、3人 1.70×、4人 2.00×，讓 3 人組隊成為攻克高難度的真實優勢
export function coopHpScale(playerCount = 1) {
  const n = Math.max(1, Math.floor(Number(playerCount) || 1));
  if (n === 1) return 1.0;
  if (n === 2) return 1.35;
  if (n === 3) return 1.70;
  if (n === 4) return 2.00;
  return +(2.00 + (n - 4) * 0.25).toFixed(2);
}

export function effectiveDifficultyProfile(stageId, seedId, playerCount = 1) {
  const st = STAGES[stageId] || STAGES.plains;
  const sd = SEED_DEFS[seedId] || SEED_DEFS.normal;
  const coopHp = coopHpScale(playerCount);
  const hpMult = +((st.hpMult || 1) * (sd.hpMult || 1) * coopHp).toFixed(3);
  const bossHpMult = +((st.bossHpMult || 1) * (sd.hpMult || 1) * coopHp).toFixed(3);
  const dmgMult = +((st.dmgMult || 1) * (sd.dmgMult || 1)).toFixed(3);
  const speedMult = +((st.speedMult || 1) * (sd.speedMult || 1)).toFixed(3);
  const armorBonus = +Math.min(0.35, (st.armorBonus || 0) + (sd.armorBonus || 0)).toFixed(3);
  const eliteChance = +Math.min(0.50, (st.eliteChance || 0) + (sd.eliteBonus || 0)).toFixed(3);
  const rewardMult = +(sd.rewardMult || 1).toFixed(3);
  const expMult = +((st.expMult || 1) * (sd.expMult || 1)).toFixed(3);
  return { hpMult, bossHpMult, dmgMult, speedMult, armorBonus, eliteChance, rewardMult, expMult, coopHp };
}

// ==================== 🃏 每波結束 Roguelike 三選一（T-122）====================
export const WAVE_DRAFT_DURATION_SEC = 15;
export const WAVE_DRAFT_RARITIES = {
  common:    { id: 'common',    label: '普通', color: '#60a5fa', bg: 'rgba(59,130,246,0.16)', border: '#60a5fa' },
  rare:      { id: 'rare',      label: '稀有', color: '#c084fc', bg: 'rgba(168,85,247,0.20)', border: '#c084fc' },
  legendary: { id: 'legendary', label: '傳說', color: '#fbbf24', bg: 'rgba(245,158,11,0.24)', border: '#fbbf24' },
};

export const WAVE_DRAFT_CARDS = [
  // 💰 經濟類（受全域科技「波末賞金」與「黃金超載」加成）
  { id: 'gold_common',    rarity: 'common',    cat: 'econ',    icon: '💰', name: '補給資金',   baseGold: 130, perWave: 0, weight: 14, desc: (v) => '立即獲得 +' + v.gold + 'G 局內金幣' },
  { id: 'gold_rare',      rarity: 'rare',      cat: 'econ',    icon: '💼', name: '商隊財寶',   baseGold: 220, perWave: 0, weight: 12, desc: (v) => '立即獲得 +' + v.gold + 'G 局內金幣' },
  { id: 'gold_legendary', rarity: 'legendary', cat: 'econ',    icon: '👑', name: '黃金寶庫',   baseGold: 360, perWave: 0, weight: 12, desc: (v) => '立即獲得 +' + v.gold + 'G 鉅額金幣' },
  // 🧱 地板建材類
  { id: 'floor_common',    rarity: 'common',    cat: 'floor',   icon: '🧱', name: '基礎建材',   floor: 4,  weight: 22, desc: () => '全隊地板建材 +4 塊，輕鬆擴建迷宮' },
  { id: 'floor_rare',      rarity: 'rare',      cat: 'floor',   icon: '🧱', name: '工程補給',   floor: 7,  weight: 16, desc: () => '全隊地板建材 +7 塊，加速拉長怪物路線' },
  { id: 'floor_legendary', rarity: 'legendary', cat: 'floor',   icon: '🏗️', name: '巨型浮島擴建', floor: 12, weight: 13, desc: () => '全隊地板建材 +12 塊，大幅拓展戰場版圖' },
  // 🗼 塔位上限類
  { id: 'cap_common',    rarity: 'common',    cat: 'cap',     icon: '🗼', name: '哨塔擴編',   towerCap: 1, weight: 10, desc: () => '本局個人防禦塔上限 +1 座' },
  { id: 'cap_rare',      rarity: 'rare',      cat: 'cap',     icon: '🏰', name: '堡壘擴編',   towerCap: 2, weight: 9,  desc: () => '本局個人防禦塔上限 +2 座' },
  { id: 'cap_legendary', rarity: 'legendary', cat: 'cap',     icon: '🏯', name: '鋼鐵要塞',   towerCap: 3, weight: 9,  desc: () => '本局個人防禦塔上限 +3 座' },
  // ⚔️ 全塔強化類
  { id: 'dmg_common',    rarity: 'common',    cat: 'tower',   icon: '⚔️', name: '火力增幅',   dmgPct: 0.10, weight: 12, desc: () => '本局你的所有防禦塔傷害 +10%' },
  { id: 'dmg_rare',      rarity: 'rare',      cat: 'tower',   icon: '🔥', name: '重裝火網',   dmgPct: 0.20, weight: 10, desc: () => '本局你的所有防禦塔傷害 +20%' },
  { id: 'rate_common',   rarity: 'common',    cat: 'tower',   icon: '⚡', name: '快速填裝',   ratePct: 0.10, weight: 12, desc: () => '本局你的所有防禦塔攻速 +10%' },
  { id: 'range_common',  rarity: 'common',    cat: 'tower',   icon: '🔭', name: '精密光學',   rangePct: 0.10, weight: 10, desc: () => '本局你的所有防禦塔射程 +10%' },
  { id: 'crit_rare',     rarity: 'rare',      cat: 'tower',   icon: '💥', name: '致命校準',   critChance: 0.08, critDmg: 0.25, weight: 10, desc: () => '本局你的所有防禦塔暴擊率 +8%、暴擊傷害 +25%' },
  // ⬆️ 升塔與核心類
  { id: 'upgrade_rare',      rarity: 'rare',      cat: 'upgrade', icon: '⬆️', name: '戰地技師',   freeUpgrades: 1, fallbackGold: 160, weight: 10, desc: () => '隨機免費升級 1 座你場上的防禦塔（無可升改發 +160G）' },
  { id: 'upgrade_legendary', rarity: 'legendary', cat: 'upgrade', icon: '🌟', name: '宗師改造',   freeUpgrades: 2, fallbackGold: 160, weight: 11, desc: () => '隨機免費升級 2 座你場上的防禦塔（不足每座改發 +160G）' },
  { id: 'core_repair',       rarity: 'common',    cat: 'core',    icon: '💖', name: '核心修補',   coreHp: 5, weight: 8, desc: () => '基地核心最大生命 +5 並立即回復 +5 生命' },
  // ✨ 特殊策略效果類
  { id: 'gold_overdrive', rarity: 'rare',      cat: 'special', icon: '✨', name: '黃金超載',   overdrivePct: 0.50, weight: 9,  desc: () => '下一波結算時，你的挖礦塔產金與三選一金錢卡額外 +50%' },
  // 20261225a 依需求移除「寒霜領域」卡片（後端仍保留 frostDomainSlow 安全相容）
  { id: 'armor_pierce',   rarity: 'legendary', cat: 'special', icon: '🗡️', name: '破甲彈藥',   armorPierce: 0.50, weight: 11, desc: () => '本局你的防禦塔與技能無視敵人 50% 護甲（高難度利器）' },
  { id: 'build_discount', rarity: 'rare',      cat: 'special', icon: '🏷️', name: '工程折扣',   discountPct: 0.12, weight: 9,  desc: () => '本局你建造與升級防禦塔費用 -12%（可疊加至 -36%）' },
];
export const WAVE_DRAFT_CARD_MAP = Object.fromEntries(WAVE_DRAFT_CARDS.map((c) => [c.id, c]));

// 🎲 隨機金幣區間（v20261223n）：每張三選一卡片都附帶隨機金幣，讓玩家在「強效果 vs 多拿錢」之間權衡
// 純金幣卡：基準的 100%~145%（最高區間）
// 其他卡（地板／塔位／強化／升級／核心／特殊）：按稀有度縮放基準的 35%~95%；其中 18% 機率觸發「幸運高金」85%~120%
export const DRAFT_GOLD_PURE_RANGE = [1.00, 1.45];
export const DRAFT_GOLD_OTHER_RANGE = [0.35, 0.95];
export const DRAFT_GOLD_LUCKY_RANGE = [0.85, 1.20];
export const DRAFT_GOLD_LUCKY_CHANCE = 0.18;
export const DRAFT_GOLD_RARITY_MULT = { common: 0.85, rare: 1.0, legendary: 1.2 };

export function draftGoldBase(wave = 1) {
  const w = Math.max(1, Math.floor(Number(wave) || 1));
  void w;
  return 130; // 20261225a 固定基準（= 普通純金幣卡「補給資金」），不再隨波數增加
}

export function isPureGoldDraftCard(card) {
  return !!(card && card.cat === 'econ' && card.baseGold);
}

// 骰出隨機倍率；回傳 { mult, lucky }
export function rollDraftGoldMult(card, rng = Math.random) {
  const r = typeof rng === 'function' ? rng : Math.random;
  const lerp = (a, b) => a + (b - a) * Math.min(0.999999, Math.max(0, r()));
  if (isPureGoldDraftCard(card)) return { mult: lerp(DRAFT_GOLD_PURE_RANGE[0], DRAFT_GOLD_PURE_RANGE[1]), lucky: false };
  if (r() < DRAFT_GOLD_LUCKY_CHANCE) return { mult: lerp(DRAFT_GOLD_LUCKY_RANGE[0], DRAFT_GOLD_LUCKY_RANGE[1]), lucky: true };
  return { mult: lerp(DRAFT_GOLD_OTHER_RANGE[0], DRAFT_GOLD_OTHER_RANGE[1]), lucky: false };
}

export function computeDraftGoldAmount(card, wave = 1, bountyPct = 0, overdrivePct = 0, mult = null) {
  if (!card) return 0;
  const w = Math.max(1, Math.floor(Number(wave) || 1));
  const pure = isPureGoldDraftCard(card);
  let raw;
  if (pure) raw = card.baseGold + w * (card.perWave || 0);
  else raw = draftGoldBase(w) * (DRAFT_GOLD_RARITY_MULT[card.rarity] || 1);
  const m = (mult === null || mult === undefined || !Number.isFinite(Number(mult))) ? 1 : Number(mult);
  raw *= m;
  return Math.max(1, Math.round(raw * (1 + Math.max(0, Number(bountyPct) || 0)) * (1 + Math.max(0, Number(overdrivePct) || 0))));
}

export function materializeDraftCard(card, wave = 1, bountyPct = 0, overdrivePct = 0, rng = null) {
  const pure = isPureGoldDraftCard(card);
  let mult = 1, lucky = false;
  if (typeof rng === 'function') { const rr = rollDraftGoldMult(card, rng); mult = rr.mult; lucky = rr.lucky; }
  const gold = computeDraftGoldAmount(card, wave, bountyPct, overdrivePct, mult);
  const rMeta = WAVE_DRAFT_RARITIES[card.rarity] || WAVE_DRAFT_RARITIES.common;
  const bonusTags = [];
  if (gold > 0 && bountyPct > 0) bonusTags.push('波末賞金 +' + Math.round(bountyPct * 100) + '%');
  if (gold > 0 && overdrivePct > 0) bonusTags.push('黃金超載 +' + Math.round(overdrivePct * 100) + '%');
  return {
    id: card.id,
    rarity: card.rarity,
    rarityLabel: rMeta.label,
    color: rMeta.color,
    cat: card.cat,
    icon: card.icon,
    name: card.name,
    gold,
    pureGold: pure,
    luckyGold: lucky,
    desc: typeof card.desc === 'function' ? card.desc({ gold }) : String(card.desc || ''),
    bonusNote: bonusTags.join(' · '),
  };
}

export function rollWaveDraftChoices(wave = 1, isBossWave = false, opts = {}) {
  const rng = typeof opts.rng === 'function' ? opts.rng : Math.random;
  const bountyPct = Number(opts.bountyPct) || 0;
  const overdrivePct = Number(opts.overdrivePct) || 0;
  const lowFloor = opts.floorQuota !== undefined && opts.floorQuota <= 6;

  const w = Math.max(1, Math.floor(Number(wave) || 1));
  const legW = Math.min(20, 8 + Math.floor(w / 5) * 2);
  const rareW = Math.min(40, 30 + Math.floor(w / 4) * 2);
  const comW = Math.max(40, 100 - legW - rareW);

  const pickRarity = () => {
    const r = rng() * (comW + rareW + legW);
    if (r < legW) return 'legendary';
    if (r < legW + rareW) return 'rare';
    return 'common';
  };

  const pickFromRarity = (rarity, usedIds) => {
    const pool = WAVE_DRAFT_CARDS.filter((c) => c.rarity === rarity && !usedIds.has(c.id));
    if (!pool.length) return null;
    let total = 0;
    const weights = pool.map((c) => {
      let wt = c.weight || 10;
      if (lowFloor && c.cat === 'floor') wt *= 1.8;
      total += wt;
      return wt;
    });
    let r = rng() * total;
    for (let i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r <= 0) return pool[i];
    }
    return pool[pool.length - 1];
  };

  const chosen = [];
  const used = new Set();
  if (isBossWave) {
    const leg = pickFromRarity('legendary', used);
    if (leg) { chosen.push(leg); used.add(leg.id); }
  }
  while (chosen.length < 3) {
    const rar = pickRarity();
    const card = pickFromRarity(rar, used) || pickFromRarity('rare', used) || pickFromRarity('common', used) || pickFromRarity('legendary', used);
    if (!card) break;
    chosen.push(card);
    used.add(card.id);
  }
  for (let i = chosen.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [chosen[i], chosen[j]] = [chosen[j], chosen[i]];
  }
  return chosen.map((c) => materializeDraftCard(c, w, bountyPct, overdrivePct, rng));
}

// ---------- 20261228m 🧱 本島原生地形鎖定 ＋ 路障石頭（迷宮改道） ----------
export const NATIVE_TILE_LOCKED_MSG = '🔒 本島原生地形不可拆除';
export const STONE_BLOCK_MSG = '⚠️ 不能把怪物路線完全堵死！';
export const STONE_ON_MOB_MSG = '⚠️ 怪物正站在這格上，無法放置石頭';
export const STONE_TOWER_MSG = '⚠️ 石頭上無法建造防禦塔';
export const STONE_QUOTA_MSG = '⚠️ 地板配額不足';
// 純函式：檢查在 (gx,gz) 放路障石頭是否合法。ctx:
//  walkable:Set 可行走地塊（玩家地板 ∪ 怪物島）、stones:Set、towerTiles:Set（所有塔）、
//  blocked:Set（目前會擋路的塔／遺跡門／既有石頭）、spawners:[{gx,gz}]、groundMobs:[{gx,gz}]、
//  reserved:Set（世界樹／出怪點）、quota:number
export function mazeStoneCheck(gx, gz, ctx) {
  const k = tkey(gx, gz);
  if (!ctx.walkable || !ctx.walkable.has(k)) return { ok: false, reason: '這裡不能放置路障石頭' };
  if (ctx.reserved && ctx.reserved.has(k)) return { ok: false, reason: '⚠️ 世界樹或出怪點上無法放置石頭' };
  if (ctx.stones && ctx.stones.has(k)) return { ok: false, reason: '⚠️ 這格已經有路障石頭了' };
  if (ctx.towerTiles && ctx.towerTiles.has(k)) return { ok: false, reason: '⚠️ 這格已經有防禦塔，無法放置石頭' };
  if ((ctx.groundMobs || []).some((t) => t.gx === gx && t.gz === gz)) return { ok: false, reason: STONE_ON_MOB_MSG };
  if (!(ctx.quota >= 1)) return { ok: false, reason: STONE_QUOTA_MSG };
  const blocked = new Set(ctx.blocked || []);
  blocked.add(k);
  const reach = (start) => {
    const sk = tkey(start.gx, start.gz), goal = tkey(CORE_TILE.gx, CORE_TILE.gz);
    if (sk === goal) return true;
    if (!ctx.walkable.has(sk)) return true; // 不在可行走格上的怪不列入判斷
    const seen = new Set([sk]); const q = [sk]; let head = 0;
    while (head < q.length) {
      const cur = q[head++];
      const { gx: cx, gz: cz } = parseKey(cur);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nk = tkey(cx + dx, cz + dz);
        if (nk === goal) return true;
        if (!ctx.walkable.has(nk) || seen.has(nk) || blocked.has(nk)) continue;
        seen.add(nk); q.push(nk);
      }
    }
    return false;
  };
  const baseBlocked = new Set(ctx.blocked || []);
  const reachBefore = (start) => {
    const sk = tkey(start.gx, start.gz), goal = tkey(CORE_TILE.gx, CORE_TILE.gz);
    if (sk === goal) return true;
    if (!ctx.walkable.has(sk)) return true;
    const seen = new Set([sk]); const q = [sk]; let head = 0;
    while (head < q.length) {
      const cur = q[head++];
      const { gx: cx, gz: cz } = parseKey(cur);
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nk = tkey(cx + dx, cz + dz);
        if (nk === goal) return true;
        if (!ctx.walkable.has(nk) || seen.has(nk) || baseBlocked.has(nk)) continue;
        seen.add(nk); q.push(nk);
      }
    }
    return false;
  };
  for (const sp of ctx.spawners || []) {
    if (reachBefore(sp) && !reach(sp)) return { ok: false, reason: STONE_BLOCK_MSG };
  }
  for (const mb of ctx.groundMobs || []) {
    if (reachBefore(mb) && !reach(mb)) return { ok: false, reason: STONE_BLOCK_MSG };
  }
  return { ok: true, reason: '' };
}

// ==================== 🛒 20261229m 流浪商人（取代波末三選一）====================
// 波末準備倒數（原本 15 秒選卡時間改為 8 秒準備）
export const WAVE_PREP_SEC = 8;
// 每波結束固定金幣：依原三選一卡池（稀有度機率 × 各卡附帶隨機金幣）模擬，玩家隨機挑一張的期望值
// 一般波 ≈107G、Boss 波（保底傳說卡）≈132G；再套用全域科技「波末賞金」bountyPct 與「黃金超載」
export const WAVE_END_GOLD = 107;
export const WAVE_END_GOLD_BOSS = 132;
// 地板建材原本幾乎只靠三選一地板卡（隨機挑約 1.2 塊／波、自動選最高稀有度約 1.5 塊／波）→ 每波結束全隊固定 +2
export const WAVE_END_FLOOR = 2;
export function waveEndGoldAmount(isBossWave = false, bountyPct = 0, overdrivePct = 0) {
  const base = isBossWave ? WAVE_END_GOLD_BOSS : WAVE_END_GOLD;
  return Math.max(1, Math.round(base * (1 + Math.max(0, Number(bountyPct) || 0)) * (1 + Math.max(0, Number(overdrivePct) || 0))));
}

export const MERCHANT_INTERACT_TILES = 3;          // 靠近約 3 格可交易
export const MERCHANT_INTERACT_DIST = MERCHANT_INTERACT_TILES * TILE_SIZE + 0.6;
export const MERCHANT_SPEED = 1.1;                // 世界單位／秒（慢慢走）
export const MERCHANT_RESTOCK_EVERY = 5;          // 每 5 波換貨
export const MERCHANT_REROLL_BASE = 15;           // 手動刷新起始價
export const MERCHANT_REROLL_STEP = 10;           // 每次刷新 +10G
export function merchantRerollCost(rerolls = 0) {
  return MERCHANT_REROLL_BASE + MERCHANT_REROLL_STEP * Math.max(0, Math.floor(Number(rerolls) || 0));
}
// 一般商品池（沿用原三選一效果池 ＋ 新增武器暫時強化、免費塔）
export const MERCHANT_GOODS = [
  { id: 'rate',        icon: '⚡', name: '快速填裝',   price: 110, weight: 12, effect: 'ratePct', v: 0.15, desc: '本局你的所有防禦塔攻速 +15%' },
  { id: 'dmg',         icon: '⚔️', name: '火力增幅',   price: 120, weight: 12, effect: 'dmgPct', v: 0.15, desc: '本局你的所有防禦塔傷害 +15%' },
  { id: 'range',       icon: '🔭', name: '精密光學',   price: 90,  weight: 9,  effect: 'rangePct', v: 0.12, desc: '本局你的所有防禦塔射程 +12%' },
  { id: 'core',        icon: '💖', name: '核心修補',   price: 90,  weight: 9,  effect: 'coreHp', v: 5, desc: '基地核心最大生命 +5 並回復 5' },
  { id: 'weapon',      icon: '🗡️', name: '磨刀石',     price: 80,  weight: 10, effect: 'weaponBuff', v: 0.30, dur: 60, desc: '60 秒內你的武器傷害 +30%' },
  { id: 'free_tower',  icon: '🗼', name: '免費塔券',   price: 130, weight: 8,  effect: 'freeTower', v: 1, desc: '下一座建造的防禦塔免費' },
  { id: 'free_upgrade',icon: '⬆️', name: '戰地技師',   price: 150, weight: 8,  effect: 'freeUpgrades', v: 1, desc: '隨機免費升級 1 座你的防禦塔' },
  { id: 'floor',       icon: '🧱', name: '建材包',     price: 60,  weight: 10, effect: 'floor', v: 5, desc: '全隊地板建材 +5 塊' },
  { id: 'cap',         icon: '🏰', name: '哨塔擴編',   price: 160, weight: 7,  effect: 'towerCap', v: 1, desc: '本局個人防禦塔上限 +1 座' },
  { id: 'discount',    icon: '🏷️', name: '工程折扣',   price: 140, weight: 6,  effect: 'discountPct', v: 0.12, desc: '本局建塔／升塔費用 -12%（最多 -36%）' },
  { id: 'overdrive',   icon: '✨', name: '黃金超載',   price: 70,  weight: 6,  effect: 'overdrivePct', v: 0.50, desc: '下一波結算時挖礦塔產金與波末金幣 +50%' },
];
// Boss 波後多出的稀有格（較貴、較強）
export const MERCHANT_RARE_GOODS = [
  { id: 'r_dmg',       icon: '🔥', name: '重裝火網',   price: 260, weight: 10, rare: true, effect: 'dmgPct', v: 0.30, desc: '本局你的所有防禦塔傷害 +30%' },
  { id: 'r_rate',      icon: '💨', name: '疾風填裝',   price: 240, weight: 10, rare: true, effect: 'ratePct', v: 0.30, desc: '本局你的所有防禦塔攻速 +30%' },
  { id: 'r_crit',      icon: '💥', name: '致命校準',   price: 250, weight: 9,  rare: true, effect: 'crit', v: 0.10, v2: 0.35, desc: '本局你的所有防禦塔暴擊率 +10%、暴擊傷害 +35%' },
  { id: 'r_pierce',    icon: '🗡️', name: '破甲彈藥',   price: 280, weight: 8,  rare: true, effect: 'armorPierce', v: 0.50, desc: '本局你的防禦塔與技能無視敵人 50% 護甲' },
  { id: 'r_upgrade',   icon: '🌟', name: '宗師改造',   price: 300, weight: 8,  rare: true, effect: 'freeUpgrades', v: 2, desc: '隨機免費升級 2 座你的防禦塔' },
  { id: 'r_weapon',    icon: '🔱', name: '戰神磨刀石', price: 180, weight: 8,  rare: true, effect: 'weaponBuff', v: 0.60, dur: 90, desc: '90 秒內你的武器傷害 +60%' },
  { id: 'r_core',      icon: '💗', name: '核心大修',   price: 200, weight: 7,  rare: true, effect: 'coreHp', v: 10, desc: '基地核心最大生命 +10 並回復 10' },
];
export const MERCHANT_GOODS_MAP = Object.fromEntries([...MERCHANT_GOODS, ...MERCHANT_RARE_GOODS].map((g) => [g.id, g]));
function pickWeightedGoods(pool, used, rng) {
  const avail = pool.filter((g) => !used.has(g.effect));
  const list = avail.length ? avail : pool;
  let total = 0;
  for (const g of list) total += g.weight || 1;
  let r = rng() * total;
  for (const g of list) { r -= g.weight || 1; if (r <= 0) return g; }
  return list[list.length - 1];
}
// 產生一份個人商品：3 樣一般商品；withRare 時多 1 格稀有商品
export function rollMerchantStock(withRare = false, rng = Math.random) {
  const used = new Set();
  const out = [];
  for (let i = 0; i < 3; i++) {
    const g = pickWeightedGoods(MERCHANT_GOODS, used, rng);
    used.add(g.effect);
    out.push({ slot: i, id: g.id, rare: false, sold: false });
  }
  if (withRare) {
    const g = pickWeightedGoods(MERCHANT_RARE_GOODS, new Set(), rng);
    out.push({ slot: 3, id: g.id, rare: true, sold: false });
  }
  return out;
}
