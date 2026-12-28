// 共用模組：四大塔分類、四大核心材料、五大種族魔核鑑定（含 10 抽保底）、13 座塔改寫機制植核（含 3 塔連動詞條、洗鍊、繼承）、Boss 3D 塔飾品
// Node 伺服器與瀏覽器共用（純 ESM，無 Node 專用相依）

export const TOWER_CATEGORIES = {
  offense: { key: 'offense', name: '主攻', icon: '⚔️', color: '#f87171', desc: '主力輸出與範圍清場' },
  defense: { key: 'defense', name: '防禦', icon: '🛡️', color: '#60a5fa', desc: '前線攔截、召喚扛傷與路徑陷阱' },
  support: { key: 'support', name: '輔助', icon: '✨', color: '#a78bfa', desc: '減速控場、卡位牽制與全隊增益' },
  economy: { key: 'economy', name: '經濟', icon: '💰', color: '#fbbf24', desc: '局內產金與資源營運' },
};

export const TOWER_CATEGORY_ORDER = ['offense', 'defense', 'support', 'economy'];

export const TOWER_CATEGORY_MAP = {
  mg: 'offense',
  cannon: 'offense',
  sniper: 'offense',
  tesla: 'offense',
  sky_cannon: 'offense',
  flamethrower: 'offense',
  barracks: 'defense',
  summoner: 'defense',
  spikes: 'defense',
  ice: 'support',
  charm: 'support',
  aura: 'support',
  miner: 'economy',
};

export function getTowerCategory(towerType) {
  return TOWER_CATEGORY_MAP[towerType] || 'offense';
}

export const ALL_TOWER_TYPES = Object.keys(TOWER_CATEGORY_MAP);

export const TOWER_SHORT_NAMES = {
  mg: '機槍塔',
  cannon: '加農砲',
  sniper: '狙擊雷射塔',
  tesla: '磁暴雷電塔',
  sky_cannon: '天空砲',
  flamethrower: '噴火槍',
  barracks: '英雄塔',
  summoner: '召喚塔',
  spikes: '地刺',
  ice: '寒冰塔',
  charm: '迷惑塔',
  aura: '光環輔助塔',
  miner: '挖礦塔',
};

// ---------------- 四大核心材料 ----------------
export const CORE_MATERIALS = {
  tree_dew: {
    key: 'tree_dew',
    name: '生命樹露',
    icon: '💧',
    rarity: 'uncommon',
    color: '#34d399',
    desc: '點選防禦塔科技樹「內圈基礎分枝」（未嵌植核即可點選）。',
  },
  refine_dust: {
    key: 'refine_dust',
    name: '精煉微塵',
    icon: '✨',
    rarity: 'rare',
    color: '#38bdf8',
    desc: '點選「植核專屬外圈分枝」與重洗植核副詞條。',
  },
  lord_essence: {
    key: 'lord_essence',
    name: '領主精魄',
    icon: '👑',
    rarity: 'epic',
    color: '#c084fc',
    desc: '點選防禦塔科技樹最外圍「終極大節點」（需嵌入 ★3 以上植核）。',
  },
  lock_seal: {
    key: 'lock_seal',
    name: '鎖定印記',
    icon: '🔒',
    rarity: 'legendary',
    color: '#fbbf24',
    desc: '重洗植核副詞條時鎖定 1 條心儀詞條不被洗掉。',
  },
};

export const CORE_MATERIAL_KEYS = Object.keys(CORE_MATERIALS);

export function normalizeMaterials(raw) {
  const out = {};
  for (const k of CORE_MATERIAL_KEYS) {
    out[k] = Math.max(0, Math.min(99999, Math.round(Number(raw && raw[k]) || 0)));
  }
  return out;
}

// ---------------- Boss 專屬 3D 塔飾品（純外觀、0 戰力） ----------------
export const BOSS_COSMETICS = {
  cosmetic_demon_horns: {
    key: 'cosmetic_demon_horns',
    name: '魔焰雙角冠',
    icon: '🔥',
    race: 'demon',
    rarity: 'epic',
    color: '#fb7185',
    desc: '紅黑純方塊雙角戰利品，可配戴於任意防禦塔頂部（純外觀無戰力）。',
  },
  cosmetic_insect_crest: {
    key: 'cosmetic_insect_crest',
    name: '蟲群甲殼羽冠',
    icon: '🪲',
    race: 'insect',
    rarity: 'epic',
    color: '#4ade80',
    desc: '翠綠純方塊甲殼羽冠，可配戴於任意防禦塔頂部（純外觀無戰力）。',
  },
  cosmetic_dragon_crest: {
    key: 'cosmetic_dragon_crest',
    name: '古龍金鱗王冠',
    icon: '🐉',
    race: 'dragon',
    rarity: 'legendary',
    color: '#fbbf24',
    desc: '金紫純方塊古龍王冠，可配戴於任意防禦塔頂部（純外觀無戰力）。',
  },
  cosmetic_alien_halo: {
    key: 'cosmetic_alien_halo',
    name: '星界幾何浮標',
    icon: '👽',
    race: 'alien',
    rarity: 'legendary',
    color: '#22d3ee',
    desc: '青紫純方塊浮動晶體，可配戴於任意防禦塔頂部（純外觀無戰力）。',
  },
  cosmetic_sky_wings: {
    key: 'cosmetic_sky_wings',
    name: '雲翼白金聖羽',
    icon: '☁️',
    race: 'sky',
    rarity: 'epic',
    color: '#e2e8f0',
    desc: '白金純方塊聖羽小雙翼，可配戴於任意防禦塔頂部（純外觀無戰力）。',
  },
};

export const BOSS_COSMETIC_KEYS = Object.keys(BOSS_COSMETICS);

export function normalizeBossCosmetics(raw) {
  const owned = {};
  const equipped = {};
  if (raw && typeof raw === 'object') {
    const rawOwned = raw.owned && typeof raw.owned === 'object' ? raw.owned : {};
    for (const k of BOSS_COSMETIC_KEYS) {
      const cnt = Math.max(0, Math.min(999, Math.round(Number(rawOwned[k]) || 0)));
      if (cnt > 0) owned[k] = cnt;
    }
    const rawEq = raw.equipped && typeof raw.equipped === 'object' ? raw.equipped : {};
    for (const t of ALL_TOWER_TYPES) {
      const ck = rawEq[t];
      if (typeof ck === 'string' && BOSS_COSMETICS[ck] && owned[ck] > 0) {
        equipped[t] = ck;
      }
    }
  }
  return { owned, equipped };
}

// ---------------- 五大種族魔核 ----------------
export const MAGIC_CORE_PITY_MAX = 10;

export const MAGIC_CORES = {
  demon_core: {
    key: 'demon_core',
    name: '魔焰魔核',
    icon: '🔥',
    race: 'demon',
    raceName: '魔族',
    rarity: 'rare',
    color: '#f97316',
    towers: ['flamethrower', 'cannon', 'charm'],
    cosmetic: 'cosmetic_demon_horns',
    desc: '來自魔族領主與熔岩魔物；可鑑定出噴火槍／加農砲／迷惑塔植核、魔焰雙角冠或核心材料。',
  },
  insect_core: {
    key: 'insect_core',
    name: '蟲群魔核',
    icon: '🪲',
    race: 'insect',
    raceName: '蟲族',
    rarity: 'rare',
    color: '#4ade80',
    towers: ['mg', 'spikes', 'summoner'],
    cosmetic: 'cosmetic_insect_crest',
    desc: '來自蟲群巢穴；可鑑定出機槍塔／地刺／召喚塔植核、蟲群甲殼羽冠或核心材料。',
  },
  dragon_core: {
    key: 'dragon_core',
    name: '古龍魔核',
    icon: '🐉',
    race: 'dragon',
    raceName: '龍族',
    rarity: 'epic',
    color: '#fbbf24',
    towers: ['barracks', 'sniper'],
    cosmetic: 'cosmetic_dragon_crest',
    desc: '來自古龍祭壇強敵；可鑑定出英雄塔／狙擊雷射塔植核、古龍金鱗王冠或核心材料。',
  },
  alien_core: {
    key: 'alien_core',
    name: '星界魔核',
    icon: '👽',
    race: 'alien',
    raceName: '外星族',
    rarity: 'epic',
    color: '#38bdf8',
    towers: ['tesla', 'aura', 'miner'],
    cosmetic: 'cosmetic_alien_halo',
    desc: '來自重力晶域入侵者；可鑑定出磁暴雷電塔／光環輔助塔／挖礦塔植核、星界幾何浮標或核心材料。',
  },
  sky_core: {
    key: 'sky_core',
    name: '雲翼魔核',
    icon: '☁️',
    race: 'sky',
    raceName: '天空族',
    rarity: 'rare',
    color: '#e2e8f0',
    towers: ['sky_cannon', 'ice'],
    cosmetic: 'cosmetic_sky_wings',
    desc: '來自高空雲島翼族；可鑑定出天空砲／寒冰塔植核、雲翼白金聖羽或核心材料。',
  },
};

export const MAGIC_CORE_KEYS = Object.keys(MAGIC_CORES);

export function normalizeMagicCores(raw) {
  const out = {};
  for (const k of MAGIC_CORE_KEYS) {
    out[k] = Math.max(0, Math.min(9999, Math.round(Number(raw && raw[k]) || 0)));
  }
  return out;
}

export function normalizeCorePity(v) {
  return Math.max(0, Math.min(MAGIC_CORE_PITY_MAX - 1, Math.round(Number(v) || 0)));
}

// 既有地圖的種族魔核掉落權重（供第 6 批五大種族生態圖無縫銜接）
export const STAGE_MAGIC_CORE_WEIGHTS = {
  plains:      [['insect_core', 55], ['sky_core', 25], ['demon_core', 20]],
  tundra:      [['sky_core', 45], ['dragon_core', 35], ['alien_core', 20]],
  hell:        [['demon_core', 55], ['dragon_core', 30], ['alien_core', 15]],
  sky_islands: [['sky_core', 65], ['alien_core', 20], ['insect_core', 15]],
  canyon:      [['dragon_core', 50], ['demon_core', 30], ['insect_core', 20]],
  ruins:       [['alien_core', 55], ['dragon_core', 25], ['sky_core', 20]],
  boss_rush:   [['demon_core', 20], ['insect_core', 20], ['dragon_core', 20], ['alien_core', 20], ['sky_core', 20]],
  lava_rift:       [['demon_core', 100]],
  spore_jungle:    [['insect_core', 100]],
  dragon_altar:    [['dragon_core', 100]],
  gravity_crystal: [['alien_core', 100]],
  cloud_islands:   [['sky_core', 100]],
  endless:     [['demon_core', 20], ['insect_core', 20], ['dragon_core', 20], ['alien_core', 20], ['sky_core', 20]],
};

export function pickStageMagicCore(stageId, rng = Math.random) {
  const weights = STAGE_MAGIC_CORE_WEIGHTS[stageId] || STAGE_MAGIC_CORE_WEIGHTS.endless;
  let total = 0;
  for (const [, w] of weights) total += w;
  let r = rng() * total;
  for (const [key, w] of weights) {
    r -= w;
    if (r <= 0) return key;
  }
  return weights[0][0];
}

// ---------------- 13 座塔改寫機制植核 ----------------
export const PLANT_CORE_MAX_BAG = 80;
export const PLANT_CORE_MAX_LEVEL = 10;
export const PLANT_CORE_MAX_STARS = 5;
export const PLANT_CORE_STAR_COSTS = { 1: 1, 2: 1, 3: 2, 4: 2 }; // 升星所需「同塔重複植核」數量

export const PLANT_CORE_RARITIES = {
  rare:      { key: 'rare',      name: '稀有', color: '#38bdf8', rank: 1, traits: 1, powerMin: 0.92, powerMax: 1.05 },
  epic:      { key: 'epic',      name: '史詩', color: '#c084fc', rank: 2, traits: 2, powerMin: 1.02, powerMax: 1.16 },
  legendary: { key: 'legendary', name: '傳說', color: '#fbbf24', rank: 3, traits: 2, powerMin: 1.12, powerMax: 1.28 },
  mythic:    { key: 'mythic',    name: '神話', color: '#fb7185', rank: 4, traits: 3, powerMin: 1.24, powerMax: 1.42 },
};

export const PLANT_CORE_RARITY_KEYS = Object.keys(PLANT_CORE_RARITIES);

export const PLANT_CORE_DEFS = {
  mg: {
    towerType: 'mg',
    race: 'insect',
    name: '過熱轉輪核',
    icon: '⚙️',
    mechanicKey: 'mg_overheat',
    summary: '持續開火累積熱能提升攻速（最高 +45%），滿熱觸發短暫穿甲連射（+25% 傷害）。',
  },
  cannon: {
    towerType: 'cannon',
    race: 'demon',
    name: '引力奇點核',
    icon: '🌀',
    mechanicKey: 'cannon_singularity',
    summary: '砲彈落地將半徑 2.6 格內普通怪微拉聚攏至爆心再造成爆炸傷害。',
  },
  sniper: {
    towerType: 'sniper',
    race: 'dragon',
    name: '處決折射核',
    icon: '🎯',
    mechanicKey: 'sniper_execute_refract',
    summary: '對低血量（<30%）目標傷害 +45%，並將擊殺溢出傷害折射至最近敵人。',
  },
  tesla: {
    towerType: 'tesla',
    race: 'alien',
    name: '電網共振核',
    icon: '⚡',
    mechanicKey: 'tesla_grid_resonance',
    summary: '連鎖閃電額外跳躍 +2 目標，並使命中目標感電易傷 +15%（持續 3 秒）。',
  },
  sky_cannon: {
    towerType: 'sky_cannon',
    race: 'sky',
    name: '軌道信標核',
    icon: '🛰️',
    mechanicKey: 'sky_orbital_beacon',
    summary: '每 3 發召喚一次高空軌道標記打擊，對落點小範圍造成 1.45× 額外爆發。',
  },
  flamethrower: {
    towerType: 'flamethrower',
    race: 'demon',
    name: '煉獄焦土核',
    icon: '🔥',
    mechanicKey: 'flame_scorched_earth',
    summary: '噴火在地面留下持續 3 秒的焦土火帶，持續灼燒經過的敵人。',
  },
  barracks: {
    towerType: 'barracks',
    race: 'dragon',
    name: '不朽戰神核',
    icon: '🛡️',
    mechanicKey: 'hero_undying_roar',
    summary: '英雄生命 +35% 與護甲減傷 20%；瀕死觸發不朽怒吼（回血 35%＋範圍震暈，每波限 1 次）。',
  },
  summoner: {
    towerType: 'summoner',
    race: 'insect',
    name: '軍團統帥核',
    icon: '⚔️',
    mechanicKey: 'summoner_legion',
    summary: '召喚上限 +1，且召出友軍獲得 +25% 攻速與 +40% 存續時間延長。',
  },
  spikes: {
    towerType: 'spikes',
    race: 'insect',
    name: '連鎖雷區核',
    icon: '💥',
    mechanicKey: 'spikes_chain_mine',
    summary: '敵人踩踏地刺時觸發連鎖震盪波及相鄰 2.4 格敵人並附加破甲易傷 +15%。',
  },
  ice: {
    towerType: 'ice',
    race: 'sky',
    name: '極寒碎冰核',
    icon: '❄️',
    mechanicKey: 'ice_shatter',
    summary: '對已緩速敵人疊加寒霜印記，滿 3 層觸發碎冰範圍爆發（嚴守緩速下限）。',
  },
  charm: {
    towerType: 'charm',
    race: 'demon',
    name: '傀儡教主核',
    icon: '💜',
    mechanicKey: 'charm_puppet_shield',
    summary: '被魅惑路障獲得 40% 減傷護盾（扛更久），路障結束時對周圍施加短暫緩速（維持卡位防禦定位）。',
  },
  aura: {
    towerType: 'aura',
    race: 'alien',
    name: '超頻中樞核',
    icon: '💠',
    mechanicKey: 'aura_overclock_hub',
    summary: '光環範圍內同時存在 2 座以上不同類別塔時，額外賦予全體 +12% 攻速與 +10% 傷害。',
  },
  miner: {
    towerType: 'miner',
    race: 'alien',
    name: '黃金大亨核',
    icon: '💰',
    mechanicKey: 'miner_tycoon',
    summary: '每波產出額外 +30% 金幣分紅，開採時有機率額外掉出微量市場幣或金幣爆發。',
  },
};

function genPlantCoreId(rng = Math.random) {
  return 'pc_' + Date.now().toString(36) + '_' + Math.floor(rng() * 1e9).toString(36);
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

const STAT_LABELS = {
  dmg: '傷害',
  rate: '攻速',
  range: '射程',
  crit: '暴擊率',
  gold: '波末產金',
};

function formatTraitDesc(t) {
  const pct = Math.round((Number(t.value) || 0) * 100);
  const statLabel = STAT_LABELS[t.stat] || '傷害';
  if (t.kind === 'synergy_tower') {
    const tn = TOWER_SHORT_NAMES[t.targetTower] || t.targetTower;
    return `3塔連動：陣容含「${tn}」時，本王牌${statLabel} +${pct}%`;
  }
  if (t.kind === 'synergy_category') {
    const cat = TOWER_CATEGORIES[t.targetCategory];
    const cn = cat ? cat.name : t.targetCategory;
    return `3塔連動：陣容含${cn}類塔時，本王牌${statLabel} +${pct}%`;
  }
  return `王牌${statLabel} +${pct}%`;
}

const SYNERGY_PARTNERS = {
  mg: ['ice', 'aura', 'miner', 'barracks'],
  cannon: ['ice', 'charm', 'aura', 'spikes'],
  sniper: ['aura', 'ice', 'barracks', 'tesla'],
  tesla: ['ice', 'aura', 'cannon', 'spikes'],
  sky_cannon: ['aura', 'ice', 'miner', 'sniper'],
  flamethrower: ['ice', 'charm', 'spikes', 'barracks'],
  barracks: ['aura', 'ice', 'summoner', 'sniper'],
  summoner: ['aura', 'ice', 'barracks', 'miner'],
  spikes: ['ice', 'charm', 'flamethrower', 'cannon'],
  ice: ['mg', 'cannon', 'sniper', 'tesla'],
  charm: ['cannon', 'flamethrower', 'spikes', 'aura'],
  aura: ['mg', 'sniper', 'tesla', 'barracks'],
  miner: ['mg', 'sky_cannon', 'aura', 'ice'],
};

export function rollSingleTrait(towerType, rarity, rng = Math.random, preferSynergy = false) {
  const rInfo = PLANT_CORE_RARITIES[rarity] || PLANT_CORE_RARITIES.rare;
  const rank = rInfo.rank;
  const isMiner = towerType === 'miner';
  const isAura = towerType === 'aura';

  const rollKind = preferSynergy
    ? (rng() < 0.6 ? 'synergy_tower' : 'synergy_category')
    : (rng() < 0.42 ? 'synergy_tower' : rng() < 0.72 ? 'synergy_category' : 'stat');

  const statPool = isMiner
    ? ['gold', 'range']
    : isAura
      ? ['range', 'rate', 'dmg']
      : ['dmg', 'rate', 'crit', 'range'];
  const stat = statPool[Math.floor(rng() * statPool.length)];

  // Value scales cleanly by rarity & synergy condition
  const baseByStat = {
    dmg:   [0.08, 0.12, 0.16, 0.22],
    rate:  [0.07, 0.10, 0.14, 0.19],
    crit:  [0.05, 0.08, 0.11, 0.15],
    range: [0.06, 0.09, 0.12, 0.16],
    gold:  [0.10, 0.15, 0.20, 0.28],
  };
  let val = (baseByStat[stat] || baseByStat.dmg)[Math.min(3, rank - 1)];
  if (rollKind === 'synergy_tower') val *= 1.25;
  else if (rollKind === 'synergy_category') val *= 1.12;
  val = round2(val * (0.9 + rng() * 0.22));

  const trait = {
    id: 'tr_' + Math.floor(rng() * 1e9).toString(36),
    kind: rollKind,
    stat,
    value: val,
    inherited: false,
  };

  if (rollKind === 'synergy_tower') {
    const partners = SYNERGY_PARTNERS[towerType] || ALL_TOWER_TYPES.filter((t) => t !== towerType);
    trait.targetTower = partners[Math.floor(rng() * partners.length)];
  } else if (rollKind === 'synergy_category') {
    const myCat = getTowerCategory(towerType);
    const otherCats = TOWER_CATEGORY_ORDER.filter((c) => c !== myCat);
    trait.targetCategory = otherCats[Math.floor(rng() * otherCats.length)];
  }
  trait.desc = formatTraitDesc(trait);
  return trait;
}

export function createPlantCore(towerType, rarity = 'rare', rng = Math.random) {
  const tKey = PLANT_CORE_DEFS[towerType] ? towerType : 'mg';
  const rKey = PLANT_CORE_RARITIES[rarity] ? rarity : 'rare';
  const def = PLANT_CORE_DEFS[tKey];
  const rInfo = PLANT_CORE_RARITIES[rKey];
  const basePower = round2(rInfo.powerMin + rng() * (rInfo.powerMax - rInfo.powerMin));
  const traits = [];
  for (let i = 0; i < rInfo.traits; i++) {
    // Guarantee at least 1 3-tower synergy trait on every plant core!
    traits.push(rollSingleTrait(tKey, rKey, rng, i === 0));
  }
  return {
    id: genPlantCoreId(rng),
    towerType: tKey,
    race: def.race,
    name: def.name,
    rarity: rKey,
    level: 1,
    stars: 1,
    basePower,
    traits,
    records: { totalDamage: 0, totalKills: 0, matchesUsed: 0 },
    createdAt: Date.now(),
  };
}

export function normalizePlantCore(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const tKey = typeof raw.towerType === 'string' && PLANT_CORE_DEFS[raw.towerType] ? raw.towerType : null;
  if (!tKey) return null;
  const def = PLANT_CORE_DEFS[tKey];
  const rKey = typeof raw.rarity === 'string' && PLANT_CORE_RARITIES[raw.rarity] ? raw.rarity : 'rare';
  const rInfo = PLANT_CORE_RARITIES[rKey];
  const id = typeof raw.id === 'string' && raw.id.length >= 3 && raw.id.length <= 64 ? raw.id : genPlantCoreId();
  const level = Math.max(1, Math.min(PLANT_CORE_MAX_LEVEL, Math.round(Number(raw.level) || 1)));
  const stars = Math.max(1, Math.min(PLANT_CORE_MAX_STARS, Math.round(Number(raw.stars) || 1)));
  const bp = Number(raw.basePower);
  const basePower = Number.isFinite(bp) && bp > 0.5 && bp < 3 ? round2(bp) : rInfo.powerMin;
  const rawTraits = Array.isArray(raw.traits) ? raw.traits.slice(0, 3) : [];
  const traits = rawTraits.filter((t) => t && typeof t === 'object' && STAT_LABELS[t.stat]).map((t) => {
    const clean = {
      id: typeof t.id === 'string' && t.id ? t.id.slice(0, 32) : 'tr_' + Math.floor(Math.random() * 1e9).toString(36),
      kind: (t.kind === 'synergy_tower' || t.kind === 'synergy_category') ? t.kind : 'stat',
      stat: t.stat,
      value: Math.max(0.01, Math.min(0.6, round2(Number(t.value) || 0.08))),
      inherited: !!t.inherited,
    };
    if (clean.kind === 'synergy_tower' && typeof t.targetTower === 'string' && TOWER_SHORT_NAMES[t.targetTower]) {
      clean.targetTower = t.targetTower;
    } else if (clean.kind === 'synergy_tower') {
      clean.kind = 'stat';
    }
    if (clean.kind === 'synergy_category' && typeof t.targetCategory === 'string' && TOWER_CATEGORIES[t.targetCategory]) {
      clean.targetCategory = t.targetCategory;
    } else if (clean.kind === 'synergy_category') {
      clean.kind = 'stat';
    }
    clean.desc = formatTraitDesc(clean);
    return clean;
  });
  const rec = raw.records && typeof raw.records === 'object' ? raw.records : {};
  return {
    id,
    towerType: tKey,
    race: def.race,
    name: def.name,
    rarity: rKey,
    level,
    stars,
    basePower,
    traits,
    records: {
      totalDamage: Math.max(0, Math.round(Number(rec.totalDamage) || 0)),
      totalKills: Math.max(0, Math.round(Number(rec.totalKills) || 0)),
      matchesUsed: Math.max(0, Math.round(Number(rec.matchesUsed) || 0)),
    },
    createdAt: Number(raw.createdAt) || Date.now(),
  };
}

export function normalizePlantCores(arr) {
  if (!Array.isArray(arr)) return [];
  const seen = new Set();
  const out = [];
  for (const raw of arr) {
    const c = normalizePlantCore(raw);
    if (!c || seen.has(c.id)) continue;
    seen.add(c.id);
    out.push(c);
    if (out.length >= PLANT_CORE_MAX_BAG) break;
  }
  return out;
}

export function normalizeEquippedPlantCoreId(id, plantCores) {
  if (typeof id !== 'string' || !id) return '';
  if (!Array.isArray(plantCores)) return '';
  return plantCores.some((c) => c && c.id === id) ? id : '';
}

export function normalizeTowerPlantCores(raw, plantCores, fallbackEquippedId = '') {
  const out = {};
  const list = Array.isArray(plantCores) ? plantCores : [];
  const byId = new Map(list.filter((c) => c && c.id).map((c) => [c.id, c]));
  if (raw && typeof raw === 'object') {
    for (const [tk, cid] of Object.entries(raw)) {
      if (!PLANT_CORE_DEFS[tk] || typeof cid !== 'string' || !cid) continue;
      const c = byId.get(cid);
      if (c && c.towerType === tk) out[tk] = cid;
    }
  }
  // 相容舊存檔：若尚未有各塔嵌核表但有舊 equippedPlantCoreId，自動同步進該塔插槽
  if (!Object.keys(out).length && typeof fallbackEquippedId === 'string' && fallbackEquippedId) {
    const fc = byId.get(fallbackEquippedId);
    if (fc && PLANT_CORE_DEFS[fc.towerType]) out[fc.towerType] = fc.id;
  }
  return out;
}

export function plantCoreStarCost(stars) {
  const s = Math.max(1, Math.min(PLANT_CORE_MAX_STARS, Math.round(Number(stars) || 1)));
  if (s >= PLANT_CORE_MAX_STARS) return 0;
  return PLANT_CORE_STAR_COSTS[s] || 2;
}

export function plantCoreAceMechanicMult(core) {
  if (!core) return 1;
  const stars = Math.max(1, Math.min(PLANT_CORE_MAX_STARS, Math.round(Number(core.stars) || 1)));
  return stars >= 5 ? 1.35 : 1;
}

export function starUpPlantCore(targetCore, fodderCores) {
  if (!targetCore) return { ok: false, error: '找不到目標植核' };
  const curStars = Math.max(1, Math.min(PLANT_CORE_MAX_STARS, Math.round(Number(targetCore.stars) || 1)));
  if (curStars >= PLANT_CORE_MAX_STARS) return { ok: false, error: '已達最高 ★5 滿星' };
  const need = plantCoreStarCost(curStars);
  const fodders = Array.isArray(fodderCores) ? fodderCores : [];
  if (fodders.length !== need) {
    return { ok: false, error: `升星至 ★${curStars + 1} 需要 ${need} 顆「同防禦塔」重複植核（目前已選 ${fodders.length} 顆）` };
  }
  const seen = new Set([targetCore.id]);
  const consumedIds = [];
  for (const f of fodders) {
    if (!f || !f.id) return { ok: false, error: '無效的升星素材植核' };
    if (seen.has(f.id)) return { ok: false, error: '不可重複選取同一顆植核或選取主植核本身' };
    if (f.towerType !== targetCore.towerType) {
      return { ok: false, error: `升星素材必須為同塔（${TOWER_SHORT_NAMES[targetCore.towerType] || targetCore.towerType}）植核` };
    }
    seen.add(f.id);
    consumedIds.push(f.id);
  }
  const nextStars = curStars + 1;
  const next = { ...targetCore, stars: nextStars };
  return { ok: true, core: next, nextStars, consumedIds, need };
}

export function plantCoreEffectivePower(core) {
  if (!core) return 1;
  const lv = Math.max(1, Math.min(PLANT_CORE_MAX_LEVEL, Number(core.level) || 1));
  const stars = Math.max(1, Math.min(PLANT_CORE_MAX_STARS, Math.round(Number(core.stars) || 1)));
  const bp = Number(core.basePower) || 1;
  return round2(bp * (1 + (lv - 1) * 0.06) * (1 + (stars - 1) * 0.08));
}

// 評估植核在該玩家 3 塔出戰陣容下的實際生效加成
export function evaluatePlantCoreBonuses(core, playerLoadout = []) {
  const out = {
    effectivePower: 1,
    dmgMult: 1,
    rateMult: 1,
    rangeMult: 1,
    critBonus: 0,
    goldMult: 1,
    activeTraitIds: [],
  };
  if (!core) return out;
  const loadout = Array.isArray(playerLoadout) ? playerLoadout : [];
  const loadoutSet = new Set(loadout);
  const loadoutCats = new Set(loadout.map((t) => getTowerCategory(t)));

  const eff = plantCoreEffectivePower(core);
  out.effectivePower = eff;
  // Base power grants a clean scaling boost to primary output
  if (core.towerType === 'miner') {
    out.goldMult *= eff;
  } else if (core.towerType === 'aura') {
    out.rangeMult *= 1 + (eff - 1) * 0.5;
  } else {
    out.dmgMult *= eff;
  }

  for (const t of (core.traits || [])) {
    let active = false;
    if (t.kind === 'stat') active = true;
    else if (t.kind === 'synergy_tower') active = loadoutSet.has(t.targetTower);
    else if (t.kind === 'synergy_category') active = loadoutCats.has(t.targetCategory);
    if (!active) continue;
    out.activeTraitIds.push(t.id);
    if (t.stat === 'dmg') out.dmgMult *= (1 + t.value);
    else if (t.stat === 'rate') out.rateMult *= (1 + t.value);
    else if (t.stat === 'range') out.rangeMult *= (1 + t.value);
    else if (t.stat === 'crit') out.critBonus += t.value;
    else if (t.stat === 'gold') out.goldMult *= (1 + t.value);
  }
  return out;
}

// ---------------- 魔核鑑定（含 10 抽保底史詩+植核、零垃圾產出） ----------------
export function identifyMagicCore({ coreKey, corePity = 0, rng = Math.random, appraiseChance = 0 }) {
  const def = MAGIC_CORES[coreKey];
  if (!def) return { ok: false, error: '無效的魔核類型' };

  const curPity = normalizeCorePity(corePity);
  const hitPity = curPity >= MAGIC_CORE_PITY_MAX - 1;

  // 1) 保底觸發：100% 出該種族對應塔的史詩／傳說／神話植核
  if (hitPity) {
    const towerType = def.towers[Math.floor(rng() * def.towers.length)];
    const rRoll = rng();
    const rarity = rRoll < 0.07 ? 'mythic' : rRoll < 0.35 ? 'legendary' : 'epic';
    const plantCore = createPlantCore(towerType, rarity, rng);
    return {
      ok: true,
      resultKind: 'plant_core',
      pityTriggered: true,
      nextPity: 0,
      plantCore,
    };
  }

  const roll = rng();
  // 2) 62% 機率出該種族對應塔的植核
  if (roll < 0.62) {
    const towerType = def.towers[Math.floor(rng() * def.towers.length)];
    const rRoll = rng();
    const app = Math.max(0, Math.min(0.45, Number(appraiseChance) || 0));
    const rarity = rRoll < (0.03 + app * 0.15) ? 'mythic' : rRoll < (0.14 + app * 0.45) ? 'legendary' : rRoll < (0.42 + app) ? 'epic' : 'rare';
    const plantCore = createPlantCore(towerType, rarity, rng);
    const isHigh = rarity === 'epic' || rarity === 'legendary' || rarity === 'mythic';
    return {
      ok: true,
      resultKind: 'plant_core',
      pityTriggered: false,
      nextPity: isHigh ? 0 : Math.min(MAGIC_CORE_PITY_MAX - 1, curPity + 1),
      plantCore,
    };
  }

  // 3) 8% 機率出該種族 Boss 專屬 3D 塔飾品
  if (roll < 0.70) {
    return {
      ok: true,
      resultKind: 'boss_cosmetic',
      pityTriggered: false,
      nextPity: Math.min(MAGIC_CORE_PITY_MAX - 1, curPity + 1),
      cosmeticKey: def.cosmetic,
      cosmetic: BOSS_COSMETICS[def.cosmetic],
    };
  }

  // 4) 30% 機率出實用核心材料包（絕無垃圾）
  const matRoll = rng();
  const materials = {};
  if (matRoll < 0.42) {
    materials.tree_dew = 2 + Math.floor(rng() * 3); // 2~4
    materials.refine_dust = 1;
  } else if (matRoll < 0.76) {
    materials.refine_dust = 2 + Math.floor(rng() * 2); // 2~3
    materials.tree_dew = 1;
  } else if (matRoll < 0.92) {
    materials.lord_essence = 1;
    materials.tree_dew = 2;
  } else {
    materials.lock_seal = 1;
    materials.refine_dust = 1;
  }
  return {
    ok: true,
    resultKind: 'materials',
    pityTriggered: false,
    nextPity: Math.min(MAGIC_CORE_PITY_MAX - 1, curPity + 1),
    materials,
  };
}

// ---------------- 植核養成：升級 / 洗鍊 / 繼承 ----------------
export function plantCoreUpgradeCost(level) {
  const lv = Math.max(1, Math.min(PLANT_CORE_MAX_LEVEL, Math.round(Number(level) || 1)));
  return { tree_dew: lv * 2 };
}

export function upgradePlantCore(core, materials) {
  if (!core) return { ok: false, error: '找不到植核' };
  if (core.level >= PLANT_CORE_MAX_LEVEL) return { ok: false, error: `植核已達最高等級 Lv.${PLANT_CORE_MAX_LEVEL}` };
  const cost = plantCoreUpgradeCost(core.level);
  const mats = normalizeMaterials(materials);
  if (mats.tree_dew < cost.tree_dew) {
    return { ok: false, error: `生命樹露不足（需要 ${cost.tree_dew} 滴，目前 ${mats.tree_dew} 滴）` };
  }
  mats.tree_dew -= cost.tree_dew;
  const updated = { ...core, level: core.level + 1 };
  return { ok: true, cost, core: updated, materials: mats };
}

export function rerollPlantCore(core, materials, lockTraitIndex = -1, rng = Math.random, smithDiscount = 0) {
  if (!core) return { ok: false, error: '找不到植核' };
  const mats = normalizeMaterials(materials);
  const hasLock = Number.isInteger(lockTraitIndex) && lockTraitIndex >= 0 && lockTraitIndex < (core.traits || []).length;
  const disc = Math.max(0, Math.min(0.5, Number(smithDiscount) || 0));
  const cost = { refine_dust: Math.max(1, Math.round(2 * (1 - disc))), lock_seal: hasLock ? 1 : 0 };
  if (mats.refine_dust < cost.refine_dust) {
    return { ok: false, error: `精煉微塵不足（需要 ${cost.refine_dust}，目前 ${mats.refine_dust}）` };
  }
  if (hasLock && mats.lock_seal < cost.lock_seal) {
    return { ok: false, error: `鎖定印記不足（需要 ${cost.lock_seal}，目前 ${mats.lock_seal}）` };
  }
  mats.refine_dust -= cost.refine_dust;
  mats.lock_seal -= cost.lock_seal;

  const rInfo = PLANT_CORE_RARITIES[core.rarity] || PLANT_CORE_RARITIES.rare;
  const newBasePower = round2(rInfo.powerMin + rng() * (rInfo.powerMax - rInfo.powerMin));
  const targetCount = Math.max(rInfo.traits, (core.traits || []).length);
  const newTraits = [];
  for (let i = 0; i < targetCount; i++) {
    if (hasLock && i === lockTraitIndex) {
      newTraits.push({ ...core.traits[i] });
    } else {
      newTraits.push(rollSingleTrait(core.towerType, core.rarity, rng, i === 0 && !hasLock));
    }
  }
  // 嚴格保留 id、level、records（歷史戰績）！
  const updated = {
    ...core,
    basePower: newBasePower,
    traits: newTraits,
    records: { ...(core.records || { totalDamage: 0, totalKills: 0, matchesUsed: 0 }) },
  };
  return { ok: true, cost, core: updated, materials: mats };
}

export function inheritPlantCore(mainCore, donorCore, materials, opts = {}) {
  if (!mainCore || !donorCore) return { ok: false, error: '請選擇主植核與副植核' };
  if (mainCore.id === donorCore.id) return { ok: false, error: '主植核與副植核不能是同一顆' };
  if (mainCore.towerType !== donorCore.towerType) return { ok: false, error: '只能同防禦塔類型的植核之間進行繼承' };

  const mats = normalizeMaterials(materials);
  const needEssence = donorCore.rarity === 'mythic' ? 3 : 2;
  if (mats.lord_essence < needEssence) {
    return { ok: false, error: `領主精魄不足（需要 ${needEssence}，目前 ${mats.lord_essence}）` };
  }

  const mainR = PLANT_CORE_RARITIES[mainCore.rarity] || PLANT_CORE_RARITIES.rare;
  const donorR = PLANT_CORE_RARITIES[donorCore.rarity] || PLANT_CORE_RARITIES.rare;
  const donorTraitIndex = Number.isInteger(opts.donorTraitIndex) ? opts.donorTraitIndex : -1;
  const replaceTraitIndex = Number.isInteger(opts.replaceTraitIndex) ? opts.replaceTraitIndex : -1;
  const hasTraitTransfer = donorTraitIndex >= 0 && Array.isArray(donorCore.traits) && !!donorCore.traits[donorTraitIndex];

  if (donorR.rank <= mainR.rank && !hasTraitTransfer && donorCore.level <= mainCore.level) {
    return { ok: false, error: '副植核沒有更高的稀有度、等級或可繼承詞條' };
  }

  mats.lord_essence -= needEssence;
  const nextRarity = donorR.rank > mainR.rank ? donorCore.rarity : mainCore.rarity;
  const nextRInfo = PLANT_CORE_RARITIES[nextRarity];
  const nextLevel = Math.max(mainCore.level, donorCore.level);
  const nextBasePower = donorR.rank > mainR.rank
    ? Math.max(mainCore.basePower, donorCore.basePower)
    : Math.max(mainCore.basePower, round2((mainCore.basePower + donorCore.basePower) / 2));

  const nextTraits = (mainCore.traits || []).map((t) => ({ ...t }));
  if (hasTraitTransfer) {
    const incoming = { ...donorCore.traits[donorTraitIndex], inherited: true };
    if (replaceTraitIndex >= 0 && replaceTraitIndex < nextTraits.length) {
      nextTraits[replaceTraitIndex] = incoming;
    } else if (nextTraits.length < nextRInfo.traits) {
      nextTraits.push(incoming);
    } else if (nextTraits.length > 0) {
      nextTraits[nextTraits.length - 1] = incoming;
    } else {
      nextTraits.push(incoming);
    }
  }

  // 嚴格保留主植核的 id 與歷史戰績 records！
  const updatedMain = {
    ...mainCore,
    rarity: nextRarity,
    level: nextLevel,
    basePower: nextBasePower,
    traits: nextTraits,
    records: { ...(mainCore.records || { totalDamage: 0, totalKills: 0, matchesUsed: 0 }) },
  };
  return {
    ok: true,
    cost: { lord_essence: needEssence },
    core: updatedMain,
    consumedDonorId: donorCore.id,
    materials: mats,
  };
}
