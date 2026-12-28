// ==================== 🌳 13 座防禦塔專屬「3 層特色分枝科技樹」（前後端共用）====================
// 使用第一波累積的該塔專屬科技點（場外等級 Lv.L → L-1 點）。
// 第 1 層：2 個基礎強化節點，各 0～3 級，每級 1 點
// 第 2 層：流派二選一（branchA / branchB 互斥），各 0～3 級，每級 1 點；需第 1 層累計投入 ≥ 2 點
// 第 3 層：1 個終極專精，0～1 級，耗 2 點；需該塔場外等級 ≥ Lv.10 且第 2 層已投入 ≥ 2 點
import { LOADOUT_TOWERS } from './world.js';
import { TOWER_TECH_POINT_CAP } from './progression.js';
export { TOWER_TECH_POINT_CAP };

export const TOWER_TECH_TIER2_REQ = 2;   // 第 1 層累計投入點數
export const TOWER_TECH_TIER3_REQ = 2;   // 第 2 層累計投入點數
export const TOWER_TECH_TIER3_META_LV = 10;

// 效果欄位說明（per = 每級加成）：
// dmg 傷害%、rate 攻速%、range 射程%、crit 暴擊率(絕對)、critDmg 暴擊傷害(絕對倍率)、splash 濺射半徑%、
// boss 對 Boss 增傷、elite 對菁英/Boss 增傷、air 對空軍增傷、slowVuln 對緩速/凍結目標增傷、slowTime 緩速時間%、
// burn 灼燒傷害%、cone 噴火扇形角度%、charmDur 魅惑時間%、charmDrain 魅惑流失加速、charmVuln 魅惑結束後易傷、
// chain 額外連鎖目標、chainDmg 連鎖傷害比例、soldierHp / soldierDmg 士兵或盟友%、spawnRate 出兵/召喚速度%、allySpeed 盟友移速%、
// mineGold 產金%、oreRadius 金礦偵測 +格、floorChance 地板建材掉率(絕對)、
// auraRate 光環攻速加成%、auraCrit 光環暴擊加成%、auraRadius 光環半徑%、auraDmg 光環內友軍塔傷害%
const N = (id, tier, icon, name, maxRank, cost, per, desc, extra = {}) => ({ id, tier, icon, name, maxRank, cost, per, desc, ...extra });

export const TOWER_TECH_TREES = {
  mg: {
    t1: [
      N('mg_t1a', 1, '🎯', '精準膛線', 3, 1, { dmg: 0.06 }, '傷害 +6% / 級'),
      N('mg_t1b', 1, '⚙️', '潤滑機件', 3, 1, { rate: 0.05 }, '攻速 +5% / 級'),
      N('mg_t1c', 1, '🎯', '穩定準星', 3, 1, { range: 0.05, crit: 0.02 }, '射程 +5%、暴擊率 +2% / 級'),
    ],
    t2: {
      a: N('mg_t2a', 2, '🔥', '過熱連射', 3, 1, { rate: 0.10, crit: 0.05 }, '攻速 +10%、暴擊率 +5% / 級', { branch: 'a' }),
      b: N('mg_t2b', 2, '🛡️', '穿甲破盾', 3, 1, { dmg: 0.08, elite: 0.10 }, '傷害 +8%、對菁英/Boss 增傷 +10% / 級', { branch: 'b' }),
    },
    t3: N('mg_t3', 3, '🌪️', '終極・彈幕風暴', 1, 2, { rate: 0.25, crit: 0.10, mgStorm: 1 }, '攻速 +25%、暴擊率 +10%，每第 5 發追加一輪 60% 傷害的彈幕'),
  },
  ice: {
    t1: [
      N('ice_t1a', 1, '❄️', '寒霜結晶', 3, 1, { dmg: 0.06 }, '傷害 +6% / 級'),
      N('ice_t1b', 1, '🧊', '持久冰凍', 3, 1, { slowTime: 0.10 }, '緩速持續時間 +10% / 級'),
      N('ice_t1c', 1, '🔭', '寒域延伸', 3, 1, { range: 0.05, rate: 0.04 }, '射程 +5%、攻速 +4% / 級'),
    ],
    t2: {
      a: N('ice_t2a', 2, '🥶', '深寒增傷', 3, 1, { slowTime: 0.12, slowVuln: 0.08 }, '緩速時間 +12%、對緩速/凍結目標增傷 +8% / 級', { branch: 'a' }),
      b: N('ice_t2b', 2, '🌨️', '冰霜擴散', 3, 1, { splash: 0.15, range: 0.08 }, '冰霜擴散範圍 +15%、射程 +8% / 級', { branch: 'b' }),
    },
    t3: N('ice_t3', 3, '🏔️', '終極・永凍領域', 1, 2, { slowTime: 0.30, slowVuln: 0.25, freezeChance: 0.15 }, '緩速時間 +30%、對緩速/凍結目標全隊外該塔增傷 +25%、凍結機率 +15%'),
  },
  cannon: {
    t1: [
      N('cannon_t1a', 1, '💣', '高爆裝藥', 3, 1, { dmg: 0.06 }, '傷害 +6% / 級'),
      N('cannon_t1b', 1, '🔭', '長管砲身', 3, 1, { range: 0.05 }, '射程 +5% / 級'),
      N('cannon_t1c', 1, '💥', '擴散裝藥', 3, 1, { splash: 0.06, rate: 0.03 }, '爆炸半徑 +6%、攻速 +3% / 級'),
    ],
    t2: {
      a: N('cannon_t2a', 2, '💥', '重砲濺射', 3, 1, { splash: 0.12, splashDmg: 0.06 }, '爆炸半徑 +12%、範圍傷害 +6% / 級', { branch: 'a' }),
      b: N('cannon_t2b', 2, '🎯', '破甲重彈', 3, 1, { dmg: 0.10, critDmg: 0.15 }, '單體傷害 +10%、暴擊傷害 +15% / 級', { branch: 'b' }),
    },
    t3: N('cannon_t3', 3, '☄️', '終極・隕石轟擊', 1, 2, { dmg: 0.20, splash: 0.25, splashDmg: 0.10 }, '傷害 +20%、爆炸半徑 +25%、範圍傷害 +10%'),
  },
  sniper: {
    t1: [
      N('sniper_t1a', 1, '🎯', '穿甲彈頭', 3, 1, { dmg: 0.06 }, '傷害 +6% / 級'),
      N('sniper_t1b', 1, '🔍', '狙擊鏡校準', 3, 1, { range: 0.04 }, '射程 +4% / 級'),
      N('sniper_t1c', 1, '🎯', '弱點鎖定', 3, 1, { crit: 0.04, critDmg: 0.06 }, '暴擊率 +4%、暴擊傷害 +6% / 級'),
    ],
    t2: {
      a: N('sniper_t2a', 2, '💀', '致命狙殺', 3, 1, { crit: 0.07, critDmg: 0.20 }, '暴擊率 +7%、暴擊傷害 +20% / 級', { branch: 'a' }),
      b: N('sniper_t2b', 2, '⚡', '速射裝填', 3, 1, { rate: 0.10, boss: 0.10 }, '攻速 +10%、對 Boss 增傷 +10% / 級', { branch: 'b' }),
    },
    t3: N('sniper_t3', 3, '👁️', '終極・死神凝視', 1, 2, { crit: 0.15, critDmg: 0.50, boss: 0.20 }, '暴擊率 +15%、暴擊傷害 +50%、對 Boss 增傷 +20%'),
  },
  tesla: {
    t1: [
      N('tesla_t1a', 1, '⚡', '高壓線圈', 3, 1, { dmg: 0.06 }, '傷害 +6% / 級'),
      N('tesla_t1b', 1, '🔋', '快速蓄電', 3, 1, { rate: 0.05 }, '攻速 +5% / 級'),
      N('tesla_t1c', 1, '🔗', '電弧擴散', 3, 1, { range: 0.05, crit: 0.02 }, '射程 +5%、暴擊率 +2% / 級'),
    ],
    t2: {
      a: N('tesla_t2a', 2, '🌩️', '連鎖過載', 3, 1, { chain: 1, chainDmg: 0.06 }, '額外連鎖 +1 名敵人、連鎖傷害 +6% / 級', { branch: 'a' }),
      b: N('tesla_t2b', 2, '🔌', '高壓感電', 3, 1, { rate: 0.08, crit: 0.05 }, '攻速 +8%、暴擊率 +5% / 級', { branch: 'b' }),
    },
    t3: N('tesla_t3', 3, '⛈️', '終極・雷神之怒', 1, 2, { chain: 2, dmg: 0.15, chainDmg: 0.15 }, '額外連鎖 +2 名敵人、傷害 +15%、連鎖傷害 +15%'),
  },
  flamethrower: {
    t1: [
      N('flame_t1a', 1, '🔥', '高溫燃料', 3, 1, { dmg: 0.06, burn: 0.06 }, '傷害與灼燒 +6% / 級'),
      N('flame_t1b', 1, '🧯', '加壓油泵', 3, 1, { rate: 0.05 }, '攻速 +5% / 級'),
      N('flame_t1c', 1, '💨', '高壓噴嘴', 3, 1, { range: 0.05, dot: 0.06 }, '射程 +5%、燃燒傷害 +6% / 級'),
    ],
    t2: {
      a: N('flame_t2a', 2, '🌋', '烈焰灼燒', 3, 1, { dmg: 0.06, burn: 0.15, cone: 0.08 }, '傷害 +6%、灼燒 +15%、噴射範圍 +8% / 級', { branch: 'a' }),
      b: N('flame_t2b', 2, '💨', '高壓噴射', 3, 1, { rate: 0.10, range: 0.08 }, '攻速 +10%、射程 +8% / 級', { branch: 'b' }),
    },
    t3: N('flame_t3', 3, '☀️', '終極・煉獄烈焰', 1, 2, { burn: 0.60, cone: 0.25, dmg: 0.10 }, '灼燒傷害 +60%、噴射範圍 +25%、傷害 +10%'),
  },
  charm: {
    t1: [
      N('charm_t1a', 1, '💜', '心靈增幅', 3, 1, { dmg: 0.06 }, '精神傷害 +6% / 級'),
      N('charm_t1b', 1, '🌀', '魅惑延續', 3, 1, { charmDur: 0.08 }, '魅惑時間 +8% / 級'),
      N('charm_t1c', 1, '🔭', '催眠波段', 3, 1, { range: 0.05, rate: 0.04 }, '射程 +5%、攻速 +4% / 級'),
    ],
    t2: {
      a: N('charm_t2a', 2, '☠️', '劇毒侵蝕', 3, 1, { charmDrain: 0.25, charmVuln: 0.06 }, '被魅惑敵人每秒流失加速 +25%、魅惑結束後易傷 +6% / 級', { branch: 'a' }),
      b: N('charm_t2b', 2, '🌫️', '毒霧蔓延', 3, 1, { range: 0.08, charmDur: 0.10, splash: 0.10 }, '射程 +8%、魅惑時間 +10%、毒霧擴散 +10% / 級', { branch: 'b' }),
    },
    t3: N('charm_t3', 3, '👑', '終極・萬魔臣服', 1, 2, { charmDur: 0.40, charmVuln: 0.20, dmg: 0.15 }, '魅惑時間 +40%、魅惑結束後易傷 +20%、精神傷害 +15%'),
  },
  aura: {
    t1: [
      N('aura_t1a', 1, '✨', '共鳴水晶', 3, 1, { auraRate: 0.08, auraCrit: 0.08 }, '光環攻速與暴擊加成 +8% / 級'),
      N('aura_t1b', 1, '📡', '擴音法陣', 3, 1, { auraRadius: 0.06 }, '光環半徑 +6% / 級'),
      N('aura_t1c', 1, '🎯', '共鳴暴擊', 3, 1, { auraCrit: 0.03 }, '光環額外暴擊 +3% / 級'),
    ],
    t2: {
      a: N('aura_t2a', 2, '⚔️', '戰意光環', 3, 1, { auraDmg: 0.05, auraCrit: 0.10 }, '友軍塔傷害 +5%、光環暴擊加成 +10% / 級', { branch: 'a' }),
      b: N('aura_t2b', 2, '🌬️', '疾風光環', 3, 1, { auraRate: 0.12, auraRadius: 0.08 }, '光環攻速加成 +12%、光環半徑 +8% / 級', { branch: 'b' }),
    },
    t3: N('aura_t3', 3, '🌟', '終極・神聖領域', 1, 2, { auraRate: 0.25, auraCrit: 0.25, auraRadius: 0.20, auraDmg: 0.10 }, '光環攻速與暴擊加成 +25%、光環半徑 +20%、友軍塔傷害 +10%'),
  },
  spikes: {
    t1: [
      N('spikes_t1a', 1, '🗡️', '鋒利尖刺', 3, 1, { dmg: 0.06 }, '傷害 +6% / 級'),
      N('spikes_t1b', 1, '🔩', '彈簧機關', 3, 1, { rate: 0.05 }, '觸發速度 +5% / 級'),
      N('spikes_t1c', 1, '💥', '致命倒鉤', 3, 1, { crit: 0.04, dmg: 0.03 }, '暴擊率 +4%、傷害 +3% / 級'),
    ],
    t2: {
      a: N('spikes_t2a', 2, '🩸', '倒鉤穿刺', 3, 1, { dmg: 0.08, crit: 0.06, critDmg: 0.10 }, '傷害 +8%、暴擊率 +6%、暴擊傷害 +10% / 級', { branch: 'a' }),
      b: N('spikes_t2b', 2, '🕸️', '密佈陷阱', 3, 1, { rate: 0.10, range: 0.08 }, '冷卻縮短（觸發速度 +10%）、範圍 +8% / 級', { branch: 'b' }),
    },
    t3: N('spikes_t3', 3, '⚰️', '終極・絞肉地帶', 1, 2, { dmg: 0.25, rate: 0.20, spikeBleed: 1 }, '傷害 +25%、觸發速度 +20%，刺中的敵人流血 3 秒（每秒 20% 地刺傷害）'),
  },
  barracks: {
    t1: [
      N('barracks_t1a', 1, '❤️', '精良護甲', 3, 1, { soldierHp: 0.07 }, '士兵血量 +7% / 級'),
      N('barracks_t1b', 1, '⚔️', '鋒利長劍', 3, 1, { soldierDmg: 0.06 }, '士兵攻擊 +6% / 級'),
      N('barracks_t1c', 1, '📯', '軍號鼓舞', 3, 1, { spawnRate: 0.06 }, '補兵速度 +6% / 級'),
    ],
    t2: {
      a: N('barracks_t2a', 2, '🛡️', '精銳軍團', 3, 1, { soldierHp: 0.10, soldierDmg: 0.08 }, '士兵血量 +10%、攻擊 +8% / 級', { branch: 'a' }),
      b: N('barracks_t2b', 2, '📯', '快速徵召', 3, 1, { spawnRate: 0.12, soldierDmg: 0.04 }, '出兵冷卻縮短（補兵速度 +12%）、士兵攻擊 +4% / 級', { branch: 'b' }),
    },
    t3: N('barracks_t3', 3, '🏰', '終極・皇家禁衛', 1, 2, { soldierHp: 0.30, soldierDmg: 0.25, spawnRate: 0.25 }, '士兵血量 +30%、攻擊 +25%、補兵速度 +25%'),
  },
  sky_cannon: {
    t1: [
      N('sky_t1a', 1, '🛰️', '軌道裝藥', 3, 1, { dmg: 0.06 }, '傷害 +6% / 級'),
      N('sky_t1b', 1, '⏱️', '自動裝填', 3, 1, { rate: 0.05 }, '攻速 +5% / 級'),
      N('sky_t1c', 1, '🔭', '高空雷達', 3, 1, { range: 0.06, air: 0.05 }, '射程 +6%、對空傷害 +5% / 級'),
    ],
    t2: {
      a: N('sky_t2a', 2, '🦅', '防空獵手', 3, 1, { air: 0.15, splash: 0.05 }, '對空軍傷害 +15%、爆炸半徑 +5% / 級', { branch: 'a' }),
      b: N('sky_t2b', 2, '🔁', '連射防空', 3, 1, { rate: 0.10, crit: 0.05 }, '攻速 +10%、暴擊率 +5% / 級', { branch: 'b' }),
    },
    t3: N('sky_t3', 3, '🌠', '終極・天罰審判', 1, 2, { air: 0.40, dmg: 0.15, splash: 0.15 }, '對空軍傷害 +40%、傷害 +15%、爆炸半徑 +15%'),
  },
  miner: {
    t1: [
      N('miner_t1a', 1, '💰', '富礦勘探', 3, 1, { mineGold: 0.10 }, '每波結算產金 +10% / 級'),
      N('miner_t1b', 1, '⛏️', '強化鑽頭', 3, 1, { mineGold: 0.08 }, '每波結算產金 +8% / 級'),
      N('miner_t1c', 1, '🧱', '礦脈副產', 3, 1, { floorChance: 0.05 }, '建材額外掉率 +5% / 級'),
    ],
    t2: {
      a: N('miner_t2a', 2, '💎', '礦脈共鳴', 3, 1, { mineGold: 0.15, oreRadius: 0.5 }, '每波結算產金 +15%、金礦偵測 +0.5 格 / 級', { branch: 'a' }),
      b: N('miner_t2b', 2, '🚜', '高效鑽探', 3, 1, { mineGold: 0.12, floorChance: 0.10 }, '每波結算產金 +12%、金礦額外掉地板機率 +10% / 級', { branch: 'b' }),
    },
    t3: N('miner_t3', 3, '🏆', '終極・黃金礦脈', 1, 2, { mineGold: 0.40, oreRadius: 1.5, floorChance: 0.20 }, '每波結算產金 +40%、金礦偵測 +1.5 格、地板建材掉率 +20%'),
  },
  summoner: {
    t1: [
      N('summoner_t1a', 1, '🛡️', '聖盾鍛造', 3, 1, { soldierHp: 0.07 }, '盟友血量 +7% / 級'),
      N('summoner_t1b', 1, '🗡️', '聖劍祝福', 3, 1, { soldierDmg: 0.06 }, '盟友攻擊 +6% / 級'),
      N('summoner_t1c', 1, '⚡', '疾速召喚', 3, 1, { spawnRate: 0.06 }, '召喚速度 +6% / 級'),
    ],
    t2: {
      a: N('summoner_t2a', 2, '👑', '聖騎精銳', 3, 1, { soldierHp: 0.10, soldierDmg: 0.08 }, '盟友血量 +10%、攻擊 +8% / 級', { branch: 'a' }),
      b: N('summoner_t2b', 2, '🏃', '迅捷召喚', 3, 1, { spawnRate: 0.12, allySpeed: 0.08 }, '召喚冷卻大幅縮短（召喚速度 +12%）、盟友移速 +8% / 級', { branch: 'b' }),
    },
    t3: N('summoner_t3', 3, '⚜️', '終極・天界聖軍', 1, 2, { soldierHp: 0.30, soldierDmg: 0.25, spawnRate: 0.20 }, '盟友血量 +30%、攻擊 +25%、召喚速度 +20%'),
  },
};

export function towerTechNodesOf(towerType) {
  const tr = TOWER_TECH_TREES[towerType];
  if (!tr) return [];
  return [tr.t1[0], tr.t1[1], tr.t2.a, tr.t2.b, tr.t3];
}
export function findTowerTechNode(towerType, nodeId) {
  return towerTechNodesOf(towerType).find((n) => n.id === nodeId) || null;
}
const rankOf = (nodes, id) => Math.max(0, Math.floor(Number(nodes && nodes[id]) || 0));

// 該塔已花費的科技點（第 3 層每級 2 點）
export function towerTechSpentCost(towerType, techNodes) {
  let s = 0;
  for (const n of towerTechNodesOf(towerType)) s += Math.min(n.maxRank, rankOf(techNodes, n.id)) * n.cost;
  return s;
}

// 清理：只保留合法節點、限制上限、修正互斥（同時有 A/B 時保留 A）
export function sanitizeTowerTechNodes(towerType, techNodes) {
  const tr = TOWER_TECH_TREES[towerType];
  const out = {};
  if (!tr || !techNodes || typeof techNodes !== 'object') return out;
  for (const n of towerTechNodesOf(towerType)) {
    const r = Math.min(n.maxRank, rankOf(techNodes, n.id));
    if (r > 0) out[n.id] = r;
  }
  if (out[tr.t2.a.id] && out[tr.t2.b.id]) delete out[tr.t2.b.id];
  return out;
}

export function towerTechTierInvested(towerType, techNodes, tier) {
  const tr = TOWER_TECH_TREES[towerType];
  if (!tr) return 0;
  if (tier === 1) return rankOf(techNodes, tr.t1[0].id) * tr.t1[0].cost + rankOf(techNodes, tr.t1[1].id) * tr.t1[1].cost;
  if (tier === 2) return rankOf(techNodes, tr.t2.a.id) * tr.t2.a.cost + rankOf(techNodes, tr.t2.b.id) * tr.t2.b.cost;
  return 0;
}

// 伺服器權威驗證：回傳 { ok, reason, node, nextRank }
export function checkTowerTechUpgrade(towerType, techNodes, nodeId, metaLevel, availablePoints) {
  const tr = TOWER_TECH_TREES[towerType];
  if (!tr || !LOADOUT_TOWERS.includes(towerType)) return { ok: false, reason: '未知的防禦塔' };
  const node = findTowerTechNode(towerType, nodeId);
  if (!node) return { ok: false, reason: '未知的科技節點' };
  const cur = rankOf(techNodes, nodeId);
  if (cur >= node.maxRank) return { ok: false, reason: '「' + node.name + '」已達最高等級' };
  if (node.tier === 2) {
    if (towerTechTierInvested(towerType, techNodes, 1) < TOWER_TECH_TIER2_REQ) return { ok: false, reason: '需先在第 1 層累計投入 ' + TOWER_TECH_TIER2_REQ + ' 點' };
    const other = node.branch === 'a' ? tr.t2.b : tr.t2.a;
    if (rankOf(techNodes, other.id) > 0) return { ok: false, reason: '流派二選一：「' + other.name + '」已選擇，另一邊已鎖定（洗點後可改選）' };
  }
  if (node.tier === 3) {
    if ((Number(metaLevel) || 1) < TOWER_TECH_TIER3_META_LV) return { ok: false, reason: '終極專精需場外 Lv.' + TOWER_TECH_TIER3_META_LV + ' 解鎖' };
    if (towerTechTierInvested(towerType, techNodes, 2) < TOWER_TECH_TIER3_REQ) return { ok: false, reason: '需先在第 2 層流派投入 ' + TOWER_TECH_TIER3_REQ + ' 點' };
  }
  const spent = towerTechSpentCost(towerType, techNodes);
  if (spent + node.cost > TOWER_TECH_POINT_CAP) return { ok: false, reason: '已達該塔天賦點上限（' + spent + '/' + TOWER_TECH_POINT_CAP + '），可點「↺ 重置天賦」重新配點' };
  if ((Number(availablePoints) || 0) < node.cost) return { ok: false, reason: '天賦點不足（需要 ' + node.cost + ' 點）' };
  return { ok: true, node, nextRank: cur + 1 };
}

// 🌳 統一輔助：把該塔點出的第 1～3 層加成彙總

export const TOWER_TECH_ULTIMATE_STAR_REQ = 3;

export function towerTechNodeMaterialCost(node, nextRank = 1, smithDiscount = 0) {
  if (!node) return { key: 'tree_dew', amount: 2 };
  const disc = Math.max(0, Math.min(0.5, Number(smithDiscount) || 0));
  const r = Math.max(1, Math.floor(Number(nextRank) || 1));
  if (node.tier === 1) {
    return { key: 'tree_dew', amount: Math.max(1, Math.round((r + 1) * (1 - disc))) };
  }
  if (node.tier === 2) {
    return { key: 'refine_dust', amount: Math.max(1, Math.round((r + 1) * (1 - disc))) };
  }
  return { key: 'lord_essence', amount: Math.max(1, Math.round(3 * (1 - disc))) };
}

export function towerTechRefundMaterials(towerType, techNodes, spentMaterials = null) {
  const out = { tree_dew: 0, refine_dust: 0, lord_essence: 0 };
  const hasLogged = spentMaterials && typeof spentMaterials === 'object'
    && ((Number(spentMaterials.tree_dew) || 0) + (Number(spentMaterials.refine_dust) || 0) + (Number(spentMaterials.lord_essence) || 0)) > 0;
  if (hasLogged) {
    out.tree_dew = Math.max(0, Math.floor(Number(spentMaterials.tree_dew) || 0));
    out.refine_dust = Math.max(0, Math.floor(Number(spentMaterials.refine_dust) || 0));
    out.lord_essence = Math.max(0, Math.floor(Number(spentMaterials.lord_essence) || 0));
    return out;
  }
  const clean = sanitizeTowerTechNodes(towerType, techNodes);
  for (const n of towerTechNodesOf(towerType)) {
    const rk = clean[n.id] || 0;
    for (let r = 1; r <= rk; r++) {
      const c = towerTechNodeMaterialCost(n, r, 0);
      out[c.key] = (out[c.key] || 0) + c.amount;
    }
  }
  return out;
}

export function checkTowerTechMaterialUpgrade(towerType, techNodes, nodeId, opts = {}) {
  const node = findTowerTechNode(towerType, nodeId);
  if (!node) return { ok: false, reason: '未知的科技節點' };
  const nodes = sanitizeTowerTechNodes(towerType, techNodes);
  const cur = nodes[nodeId] || 0;
  if (cur >= node.maxRank) return { ok: false, reason: '此節點已達滿級' };
  const socketedCore = opts.socketedCore || null;
  const materials = opts.materials || {};
  const smithDiscount = Number(opts.smithDiscount) || 0;
  const t1Inv = towerTechTierInvested(towerType, nodes, 1);
  const t2Inv = towerTechTierInvested(towerType, nodes, 2);

  if (node.tier === 2) {
    if (!socketedCore) return { ok: false, reason: '請先於星盤中央嵌入此塔植核以長出專屬外圈分枝' };
    if (t1Inv < TOWER_TECH_TIER2_REQ) return { ok: false, reason: `需先在內圈基礎分枝投入至少 ${TOWER_TECH_TIER2_REQ} 級` };
  }
  if (node.tier === 3) {
    if (!socketedCore) return { ok: false, reason: '請先於星盤中央嵌入此塔植核' };
    const stars = Math.max(1, Math.round(Number(socketedCore.stars) || 1));
    if (stars < TOWER_TECH_ULTIMATE_STAR_REQ) {
      return { ok: false, reason: `需將此塔嵌入的植核升至 ★${TOWER_TECH_ULTIMATE_STAR_REQ} 才可解鎖終極大節點（目前 ★${stars}）` };
    }
    if (t2Inv < TOWER_TECH_TIER3_REQ) return { ok: false, reason: `需先在植核專屬外圈分枝投入至少 ${TOWER_TECH_TIER3_REQ} 級` };
  }

  const nextRank = cur + 1;
  const cost = towerTechNodeMaterialCost(node, nextRank, smithDiscount);
  const have = Math.max(0, Math.floor(Number(materials[cost.key]) || 0));
  if (have < cost.amount) {
    const label = cost.key === 'tree_dew' ? '💧 生命樹露' : cost.key === 'refine_dust' ? '✨ 精煉微塵' : '👑 領主精魄';
    return { ok: false, reason: `${label}不足（需要 ${cost.amount}，目前 ${have}）`, cost };
  }
  return { ok: true, node, nextRank, cost };
}

export function computeTowerPersonalTechBonus(towerType, techNodes) {
  const tr = TOWER_TECH_TREES[towerType];
  const b = { towerType, active: false, spent: 0, branch: null, branchName: null, ultimate: false, ranks: {} };
  if (!tr) return b;
  const nodes = sanitizeTowerTechNodes(towerType, techNodes);
  for (const n of towerTechNodesOf(towerType)) {
    const r = rankOf(nodes, n.id);
    if (r <= 0) continue;
    b.ranks[n.id] = r;
    b.active = true;
    for (const [k, v] of Object.entries(n.per)) b[k] = +(((b[k] || 0) + v * r)).toFixed(4);
  }
  b.spent = towerTechSpentCost(towerType, nodes);
  if (rankOf(nodes, tr.t2.a.id) > 0) { b.branch = 'a'; b.branchName = tr.t2.a.icon + ' ' + tr.t2.a.name; }
  else if (rankOf(nodes, tr.t2.b.id) > 0) { b.branch = 'b'; b.branchName = tr.t2.b.icon + ' ' + tr.t2.b.name; }
  b.ultimate = rankOf(nodes, tr.t3.id) > 0;
  b.ultimateName = b.ultimate ? tr.t3.icon + ' ' + tr.t3.name : null;
  return b;
}

const pct = (x) => '+' + Math.round(x * 100) + '%';
// 面板用：列出已生效的關鍵加成文字
export function describeTowerPersonalTech(b) {
  if (!b || !b.active) return [];
  const out = [];
  const add = (k, label, f = pct) => { if (b[k]) out.push(label + ' ' + f(b[k])); };
  add('dmg', '傷害'); add('rate', b.towerType === 'miner' ? '採礦速度' : b.towerType === 'spikes' ? '觸發速度' : '攻速');
  add('range', '射程'); add('crit', '暴擊率'); add('critDmg', '暴傷'); add('splash', '範圍');
  add('boss', '對Boss'); add('elite', '對菁英/Boss'); add('air', '對空軍'); add('slowVuln', '對緩速目標'); add('slowTime', '緩速時間');
  add('burn', '灼燒'); add('cone', '噴射範圍'); add('charmDur', '魅惑時間'); add('charmVuln', '魅惑後易傷');
  add('chain', '連鎖', (x) => '+' + x + ' 名'); add('chainDmg', '連鎖傷害');
  add('soldierHp', b.towerType === 'summoner' ? '盟友血量' : '士兵血量'); add('soldierDmg', b.towerType === 'summoner' ? '盟友攻擊' : '士兵攻擊');
  add('spawnRate', b.towerType === 'summoner' ? '召喚速度' : '補兵速度'); add('allySpeed', '盟友移速');
  add('mineGold', '產金'); add('oreRadius', '金礦偵測', (x) => '+' + x + ' 格'); add('floorChance', '建材掉率');
  add('auraRate', '光環攻速'); add('auraCrit', '光環暴擊'); add('auraRadius', '光環半徑'); add('auraDmg', '友軍塔傷害');
  if (b.mgStorm) out.push('每第 5 發追加彈幕');
  if (b.spikeBleed) out.push('刺中流血 3 秒');
  if (b.freezeChance) out.push('凍結機率 +' + Math.round(b.freezeChance * 100) + '%');
  return out;
}

export function towerTechSummaryTitle(b) {
  if (!b || !b.active) return '';
  const parts = [];
  if (b.branchName) parts.push(b.branchName);
  if (b.ultimateName) parts.push(b.ultimateName);
  return parts.length ? parts.join(' ＋ ') : '基礎強化';
}
