// 五大種族純方塊怪物（25 隻）＋ 五大種族生態主題地圖 ＋ 限時關卡任務板共用定義
// 舊怪已封存於 server.js / shared/new-mobs.js，不再出現在正式關卡與怪物圖鑑中。

export const RACE_ORDER = ['demon', 'insect', 'dragon', 'alien', 'sky'];

export const MONSTER_RACES = {
  demon: {
    id: 'demon',
    name: '魔族',
    icon: '🔥',
    color: '#ef4444',
    hex: 0xef4444,
    biomeId: 'lava_rift',
    biomeName: '熔岩裂縫',
    coreKey: 'demon_core',
    coreName: '魔焰魔核',
    bossKind: 'demon_boss',
    bossCosmetic: 'cosmetic_demon_horns',
    weakness: '寒冰控場、狙擊點殺、英雄塔前線攔截',
    lore: '來自乾涸裂縫的熔岩入侵軍團，企圖奪取地球世界樹的生命火種；擅長高壓突襲、殘血狂暴與自爆干擾。',
  },
  insect: {
    id: 'insect',
    name: '蟲族',
    icon: '🪲',
    color: '#22c55e',
    hex: 0x22c55e,
    biomeId: 'spore_jungle',
    biomeName: '孢子叢林',
    coreKey: 'insect_core',
    coreName: '蟲群魔核',
    bossKind: 'insect_boss',
    bossCosmetic: 'cosmetic_insect_crest',
    weakness: '噴火槍、地刺、加農砲範圍清場與沉默',
    lore: '寄生於遠古孢子林的蟲巢大軍，目標是將地球植物全面蟲巢化；以海量蟲群、潛地偷襲與死亡分裂著稱。',
  },
  dragon: {
    id: 'dragon',
    name: '龍族',
    icon: '🐉',
    color: '#f59e0b',
    hex: 0xf59e0b,
    biomeId: 'dragon_altar',
    biomeName: '古龍祭壇',
    coreKey: 'dragon_core',
    coreName: '古龍魔核',
    bossKind: 'dragon_boss',
    bossCosmetic: 'cosmetic_dragon_crest',
    weakness: '狙擊雷射破甲、磁暴雷電、英雄塔抗線',
    lore: '循著世界樹靈氣降臨的古老方塊龍裔，數量精簡但隻隻厚甲高血，祭司更能強化同族推進。',
  },
  alien: {
    id: 'alien',
    name: '外星族',
    icon: '👽',
    color: '#38bdf8',
    hex: 0x38bdf8,
    biomeId: 'gravity_crystal',
    biomeName: '重力晶域',
    coreKey: 'alien_core',
    coreName: '星界魔核',
    bossKind: 'alien_boss',
    bossCosmetic: 'cosmetic_alien_halo',
    weakness: '高射速破盾（護盾打破不恢復）、沉默防折躍',
    lore: '將地球植物判定為最高階生物能源的星際採集陣列；配載一次性科技護盾、短距折躍與塔防干擾脈衝。',
  },
  sky: {
    id: 'sky',
    name: '天空族',
    icon: '☁️',
    color: '#a78bfa',
    hex: 0xa78bfa,
    biomeId: 'cloud_islands',
    biomeName: '高空雲島',
    coreKey: 'sky_core',
    coreName: '雲翼魔核',
    bossKind: 'sky_boss',
    bossCosmetic: 'cosmetic_sky_wings',
    weakness: '天空砲／對空分支壓制高空，地面塔趁俯衝集火',
    lore: '盤踞高空雲海的飛翼軍團，採用高低俯衝戰術：高空巡航時僅對空防禦塔可鎖定，低空俯衝時全員皆可集火！',
  },
};

// 五大種族生態主題地圖（兼作限時任務板與關卡設定）
export const RACIAL_BIOMES = {
  lava_rift: {
    id: 'lava_rift',
    raceId: 'demon',
    icon: '🔥',
    name: '熔岩裂縫・魔族領地',
    short: '熔岩裂縫',
    biome: 'lava_rift',
    waves: 10,
    requires: null,
    coreKey: 'demon_core',
    bossKind: 'demon_boss',
    bossName: '魔族領主・燼心君主',
    desc: '暗玄武岩地板與柔和暗紅熔岩裂隙，魔族大軍在此搶奪生命火種。',
    dropText: '魔焰魔核・生命樹露・燼心魔角 3D 塔飾品',
    previewColors: { bg: '#1e1316', land: '#362328', path: '#7c2d12', tree: '#34d399', accent: '#ef4444' },
  },
  spore_jungle: {
    id: 'spore_jungle',
    raceId: 'insect',
    icon: '🪲',
    name: '孢子叢林・蟲族巢域',
    short: '孢子叢林',
    biome: 'spore_jungle',
    waves: 10,
    requires: null,
    coreKey: 'insect_core',
    bossKind: 'insect_boss',
    bossName: '蟲族領主・孢母女皇',
    desc: '深苔蘚方塊叢林與巨型柔和微光蘑菇，海量孢子蟲群四面湧出。',
    dropText: '蟲群魔核・生命樹露・孢母甲冠 3D 塔飾品',
    previewColors: { bg: '#0f1f19', land: '#1f3a2c', path: '#4d7c0f', tree: '#34d399', accent: '#22c55e' },
  },
  dragon_altar: {
    id: 'dragon_altar',
    raceId: 'dragon',
    icon: '🐉',
    name: '古龍祭壇・龍族聖域',
    short: '古龍祭壇',
    biome: 'dragon_altar',
    waves: 10,
    requires: null,
    coreKey: 'dragon_core',
    bossKind: 'dragon_boss',
    bossName: '龍族領主・古鱗霸龍',
    desc: '古金焦土石磚與純方塊龍骨拱柱，厚甲龍裔步步逼近世界樹。',
    dropText: '古龍魔核・精煉微塵・古龍戰徽 3D 塔飾品',
    previewColors: { bg: '#1f1810', land: '#3b2d1b', path: '#92400e', tree: '#34d399', accent: '#f59e0b' },
  },
  gravity_crystal: {
    id: 'gravity_crystal',
    raceId: 'alien',
    icon: '👽',
    name: '重力晶域・星界前哨',
    short: '重力晶域',
    biome: 'gravity_crystal',
    waves: 10,
    requires: null,
    coreKey: 'alien_core',
    bossKind: 'alien_boss',
    bossName: '外星領主・收割矩陣零號',
    desc: '深靛青幾何石板與緩慢漂浮的純方塊晶體方碑，星界科技護盾軍團來襲。',
    dropText: '星界魔核・精煉微塵・星界光環 3D 塔飾品',
    previewColors: { bg: '#0f172a', land: '#1e293b', path: '#0369a1', tree: '#34d399', accent: '#38bdf8' },
  },
  cloud_islands: {
    id: 'cloud_islands',
    raceId: 'sky',
    icon: '☁️',
    name: '高空雲島・天空聖域',
    short: '高空雲島',
    biome: 'cloud_islands',
    waves: 10,
    requires: null,
    coreKey: 'sky_core',
    bossKind: 'sky_boss',
    bossName: '天空領主・嵐翼聖隼',
    desc: '白金石磚浮島與柔和純方塊雲海，天空族以高低俯衝循環突襲世界樹。',
    dropText: '雲翼魔核・領主精魄・嵐翼羽冠 3D 塔飾品',
    previewColors: { bg: '#1e293b', land: '#475569', path: '#7c3aed', tree: '#34d399', accent: '#a78bfa' },
  },
};

export const RACIAL_BIOME_IDS = Object.keys(RACIAL_BIOMES);

// 25 隻五大種族純方塊怪物（每族 4 隻常規/菁英 ＋ 1 隻種族領主 Boss）
export const RACIAL_MOBS = {
  // ===== 🔥 魔族 (demon) =====
  demon_imp: {
    kind: 'demon_imp', race: 'demon', role: '前鋒', name: '焦炎小鬼',
    hp: 55, speed: 2.35, armor: 0, gold: 0, coreDmg: 1, burnImmune: true,
    color: '#dc2626', accent: '#f97316',
    skill: '免疫燃燒',
    desc: '成群衝鋒的方塊熔岩小鬼，速度明快且不受火焰灼傷。',
  },
  demon_rusher: {
    kind: 'demon_rusher', race: 'demon', role: '突襲', name: '燼影突襲者',
    hp: 46, speed: 2.95, armor: 0, gold: 0, coreDmg: 1, burnImmune: true,
    color: '#991b1b', accent: '#fb923c',
    skill: '殘血狂暴（低於 40% 血量移速 +45%）',
    desc: '輕裝高機動突襲兵，受傷瀕危時燃起黑焰全力衝刺。',
  },
  demon_brute: {
    kind: 'demon_brute', race: 'demon', role: '重裝', name: '熔岩重鎧魔',
    hp: 165, speed: 1.45, armor: 0.22, gold: 0, coreDmg: 2, burnImmune: true, slowResist: 0.25,
    color: '#451a1a', accent: '#ea580c',
    skill: '熔岩重甲（22% 減傷・免疫燃燒）',
    desc: '身披厚重玄武岩方塊重鎧的前線坦克，需要高破甲或集中火力擊倒。',
  },
  demon_bomber: {
    kind: 'demon_bomber', race: 'demon', role: '菁英', name: '自爆炎魔',
    hp: 95, speed: 2.15, armor: 0.06, gold: 0, coreDmg: 2, elite: true, burnImmune: true,
    color: '#b91c1c', accent: '#facc15',
    skill: '烈焰自爆（陣亡時灼燒 3.5 格內防禦塔減速 2.2 秒，沉默可封鎖）',
    desc: '體內塞滿不穩定炎核的爆破菁英，死亡瞬間會炸出熱浪干擾附近砲塔。',
  },
  demon_boss: {
    kind: 'demon_boss', race: 'demon', role: '領主 Boss', name: '魔族領主・燼心君主',
    hp: 3600, speed: 1.05, armor: 0.14, gold: 0, coreDmg: 5, boss: true, burnImmune: true,
    color: '#7f1d1d', accent: '#f97316',
    skill: '焦土衝擊（週期灼燒附近塔降攻速）＋ 半血燼心狂暴（移速 +35%）',
    desc: '魔族遠征軍統帥，每一步都在地面留下灼熱餘燼，擊敗掉落魔焰魔核與燼心魔角 3D 塔飾品。',
  },

  // ===== 🪲 蟲族 (insect) =====
  insect_larva: {
    kind: 'insect_larva', race: 'insect', role: '前鋒', name: '孢子工蟲',
    hp: 44, speed: 2.55, armor: 0, gold: 0, coreDmg: 1,
    color: '#16a34a', accent: '#bef264',
    skill: '蟲群湧進',
    desc: '數量龐大、行動敏捷的方塊工蟲，考驗範圍傷害塔的清線能力。',
  },
  insect_burrower: {
    kind: 'insect_burrower', race: 'insect', role: '突襲', name: '潛地甲蟲',
    hp: 72, speed: 2.10, armor: 0.05, gold: 0, coreDmg: 1,
    color: '#15803d', accent: '#a3e635',
    skill: '短距潛地（每 6.5 秒鑽地加速 1.8 秒並躲避鎖定，沉默可封鎖）',
    desc: '能短暫潛入地底高速突進的甲蟲，鑽出地面後需立刻集火清除。',
  },
  insect_carapace: {
    kind: 'insect_carapace', race: 'insect', role: '重裝', name: '巨殼甲蟲',
    hp: 170, speed: 1.40, armor: 0.30, gold: 0, coreDmg: 2, slowResist: 0.2,
    color: '#14532d', accent: '#4ade80',
    skill: '堅硬甲殼（30% 物理減傷）',
    desc: '背負厚實方塊幾丁質重殼的蟲族盾衛，替身後海量工蟲開路。',
  },
  insect_splitter: {
    kind: 'insect_splitter', race: 'insect', role: '菁英', name: '分裂母蟲',
    hp: 115, speed: 1.75, armor: 0.08, gold: 0, coreDmg: 2, elite: true,
    color: '#4d7c0f', accent: '#d9f99d',
    skill: '死亡分裂（陣亡時分裂出 2 隻快速孢子工蟲，沉默可封鎖）',
    desc: '腹囊滿載蟲卵的母體，若未以沉默或範圍火網收尾將瞬間擴大蟲潮。',
  },
  insect_boss: {
    kind: 'insect_boss', race: 'insect', role: '領主 Boss', name: '蟲族領主・孢母女皇',
    hp: 3550, speed: 1.02, armor: 0.15, gold: 0, coreDmg: 5, boss: true,
    color: '#166534', accent: '#a3e635',
    skill: '寄生孵化（週期灑出 3 隻快速孢子工蟲）＋ 短距潛地突襲',
    desc: '統御孢子叢林的蟲巢女皇，擊敗掉落蟲群魔核與孢母甲冠 3D 塔飾品。',
  },

  // ===== 🐉 龍族 (dragon) =====
  dragon_whelp: {
    kind: 'dragon_whelp', race: 'dragon', role: '前鋒', name: '幼鱗龍',
    hp: 88, speed: 2.05, armor: 0.10, gold: 0, coreDmg: 1,
    color: '#b45309', accent: '#fbbf24',
    skill: '堅韌龍鱗（10% 減傷）',
    desc: '體格紮實的方塊幼龍，基礎血量與護甲皆高於他族前鋒。',
  },
  dragon_drake: {
    kind: 'dragon_drake', race: 'dragon', role: '突襲', name: '疾爪亞龍',
    hp: 95, speed: 2.65, armor: 0.12, gold: 0, coreDmg: 1,
    color: '#92400e', accent: '#fcd34d',
    skill: '迅捷側襲（高移速＋12% 龍鱗減傷）',
    desc: '以雙爪疾奔逼近防線的敏捷亞龍，常趁重裝坦住砲火時搶先突破。',
  },
  dragon_warden: {
    kind: 'dragon_warden', race: 'dragon', role: '重裝', name: '古鱗守衛',
    hp: 235, speed: 1.25, armor: 0.34, gold: 0, coreDmg: 3, slowResist: 0.35,
    color: '#78350f', accent: '#f59e0b',
    skill: '古龍重鱗（34% 高減傷・35% 抗減速）',
    desc: '龍族最強地面巨盾，厚實黑金龍鱗迫使防線搭配狙擊破甲與控場。',
  },
  dragon_shaman: {
    kind: 'dragon_shaman', race: 'dragon', role: '菁英', name: '龍息祭司',
    hp: 125, speed: 1.85, armor: 0.14, gold: 0, coreDmg: 2, elite: true,
    color: '#a16207', accent: '#fde047',
    skill: '古龍戰吼（每 5.5 秒賦予鄰近龍族移速 +25%、減傷強化，沉默可封鎖）',
    desc: '吟唱遠古龍語的方塊祭司，必須優先點殺或沉默避免整隊龍軍暴走。',
  },
  dragon_boss: {
    kind: 'dragon_boss', race: 'dragon', role: '領主 Boss', name: '龍族領主・古鱗霸龍',
    hp: 4100, speed: 1.00, armor: 0.24, gold: 0, coreDmg: 5, boss: true, slowResist: 0.3,
    color: '#451a03', accent: '#fbbf24',
    skill: '龍威咆哮（週期震懾附近防禦塔 1.8 秒）＋ 黑金厚甲（24% 減傷）',
    desc: '身披黑曜金鱗的遠古方塊霸龍，擊敗掉落古龍魔核與古龍戰徽 3D 塔飾品。',
  },

  // ===== 👽 外星族 (alien) =====
  alien_scout: {
    kind: 'alien_scout', race: 'alien', role: '前鋒', name: '星界偵察兵',
    hp: 58, speed: 2.45, armor: 0, shieldPct: 0.35, gold: 0, coreDmg: 1,
    color: '#0284c7', accent: '#7dd3fc',
    skill: '一次性科技護盾（35% 護盾，打破後永不恢復）',
    desc: '配備輕型能量盾的星際偵察機兵，打破護盾後本體相當脆弱。',
  },
  alien_blinker: {
    kind: 'alien_blinker', race: 'alien', role: '突襲', name: '折躍行者',
    hp: 68, speed: 2.15, armor: 0, shieldPct: 0.25, gold: 0, coreDmg: 1,
    color: '#0369a1', accent: '#38bdf8',
    skill: '短距折躍（每 5.5 秒沿路向前瞬移一小段，沉默可封鎖）',
    desc: '搭載微距空間折躍儀的突襲體，能越過部分地刺與窄口火力網。',
  },
  alien_bastion: {
    kind: 'alien_bastion', race: 'alien', role: '重裝', name: '重盾矩陣機',
    hp: 165, speed: 1.40, armor: 0.15, shieldPct: 0.65, gold: 0, coreDmg: 2,
    color: '#1e3a8a', accent: '#60a5fa',
    skill: '厚重一次性護盾（65% 超厚護盾，打破後永不恢復）',
    desc: '以高強度晶體護盾扛下第一波齊射的星際重裝單位。',
  },
  alien_jammer: {
    kind: 'alien_jammer', race: 'alien', role: '菁英', name: '干擾核心體',
    hp: 105, speed: 1.90, armor: 0.08, shieldPct: 0.35, gold: 0, coreDmg: 2, elite: true,
    color: '#1d4ed8', accent: '#22d3ee',
    skill: '訊號干擾（每 4.5 秒降低 3.5 格內最近防禦塔 35% 攻速 2.8 秒）',
    desc: '持續釋放干擾脈衝的星界核心體，會拖慢前線主力塔輸出節奏。',
  },
  alien_boss: {
    kind: 'alien_boss', race: 'alien', role: '領主 Boss', name: '外星領主・收割矩陣零號',
    hp: 3650, speed: 1.05, armor: 0.12, shieldPct: 0.50, gold: 0, coreDmg: 5, boss: true,
    color: '#0f172a', accent: '#38bdf8',
    skill: '超載護盾（50% 一次性護盾不回盾）＋ 群體折躍脈衝（推進鄰近外星兵並干擾主力塔）',
    desc: '星際採集陣列主腦，擊敗掉落星界魔核與星界光環 3D 塔飾品。',
  },

  // ===== ☁️ 天空族 (sky) — 高低俯衝飛行循環 =====
  sky_swift: {
    kind: 'sky_swift', race: 'sky', role: '前鋒', name: '雲翼疾隼',
    hp: 56, speed: 2.60, armor: 0, gold: 0, coreDmg: 1,
    flying: true, swoopCycle: true, highDur: 4.0, lowDur: 3.2, highY: 5.0, lowY: 2.6,
    color: '#7c3aed', accent: '#e0e7ff',
    skill: '高低俯衝循環（高空僅對空塔可打，低空俯衝時地面塔全可集火）',
    desc: '高速盤旋於雲端的方塊飛隼，每隔數秒俯衝逼近地面發動突擊。',
  },
  sky_glider: {
    kind: 'sky_glider', race: 'sky', role: '突襲', name: '氣流滑翔者',
    hp: 76, speed: 2.20, armor: 0.05, gold: 0, coreDmg: 1,
    flying: true, swoopCycle: true, highDur: 3.4, lowDur: 3.8, highY: 4.9, lowY: 2.55,
    color: '#6d28d9', accent: '#c4b5fd',
    skill: '長時低空俯衝（低空俯衝時移速 +18%，露出對地破綻）',
    desc: '善用上升氣流滑翔的天空偵察單位，俯衝期間高速掠過防線。',
  },
  sky_aegis_wing: {
    kind: 'sky_aegis_wing', race: 'sky', role: '重裝', name: '白金翼衛',
    hp: 145, speed: 1.65, armor: 0.16, shieldPct: 0.45, gold: 0, coreDmg: 2,
    flying: true, swoopCycle: true, highDur: 4.2, lowDur: 3.5, highY: 5.1, lowY: 2.65,
    color: '#4c1d95', accent: '#f5d0fe',
    skill: '空戰一次性護盾（45% 不回盾）＋ 高低俯衝循環',
    desc: '身穿白金羽甲的空中重衛，能替雲翼機群擋下天空砲火力。',
  },
  sky_tempest: {
    kind: 'sky_tempest', race: 'sky', role: '菁英', name: '風暴召靈',
    hp: 105, speed: 2.00, armor: 0.08, gold: 0, coreDmg: 2, elite: true,
    flying: true, swoopCycle: true, highDur: 4.4, lowDur: 3.2, highY: 5.2, lowY: 2.65,
    color: '#5b21b6', accent: '#38bdf8',
    skill: '順風加速（每 5 秒提升鄰近天空族俯衝移速 +30%，沉默可封鎖）',
    desc: '駕馭高空亂流的方塊風靈，帶動整片天空機群同步加速衝刺。',
  },
  sky_boss: {
    kind: 'sky_boss', race: 'sky', role: '領主 Boss', name: '天空領主・嵐翼聖隼',
    hp: 3600, speed: 1.15, armor: 0.10, gold: 0, coreDmg: 5, boss: true,
    flying: true, swoopCycle: true, highDur: 4.5, lowDur: 4.5, highY: 5.4, lowY: 2.75, lowVulnerableMult: 1.25,
    color: '#312e81', accent: '#f59e0b',
    skill: '高空風暴盤旋（僅對空塔可打）⇄ 低空俯衝突襲（全員可打且承傷 +25%）',
    desc: '雲海之巔的方塊巨隼，把握牠低空俯衝的空檔傾瀉全隊火力即可重創；擊敗掉落雲翼魔核與嵐翼羽冠 3D 塔飾品。',
  },
};

export const RACIAL_MOB_KEYS = Object.keys(RACIAL_MOBS);
export const RACIAL_BOSS_KEYS = RACIAL_MOB_KEYS.filter((k) => RACIAL_MOBS[k].boss);

export const RACE_REGULAR_MOBS = {
  demon: ['demon_imp', 'demon_rusher', 'demon_brute', 'demon_bomber'],
  insect: ['insect_larva', 'insect_burrower', 'insect_carapace', 'insect_splitter'],
  dragon: ['dragon_whelp', 'dragon_drake', 'dragon_warden', 'dragon_shaman'],
  alien: ['alien_scout', 'alien_blinker', 'alien_bastion', 'alien_jammer'],
  sky: ['sky_swift', 'sky_glider', 'sky_aegis_wing', 'sky_tempest'],
};

export function isRacialMobKind(kind) {
  return Boolean(kind && RACIAL_MOBS[kind]);
}

export function isRacialBossKind(kind) {
  return Boolean(kind && RACIAL_MOBS[kind] && RACIAL_MOBS[kind].boss);
}

export function getRacialMob(kind) {
  return (kind && RACIAL_MOBS[kind]) || null;
}

export function getRaceDef(raceId) {
  return (raceId && MONSTER_RACES[raceId]) || null;
}

export function getBiomeDef(biomeId) {
  return (biomeId && RACIAL_BIOMES[biomeId]) || null;
}

export function getRaceForBiome(biomeId) {
  const b = RACIAL_BIOMES[biomeId];
  return b ? b.raceId : null;
}

export function pickRacialMobForWave(raceId, wave, index) {
  const pool = RACE_REGULAR_MOBS[raceId] || RACE_REGULAR_MOBS.demon;
  const [front, rush, tank, elite] = pool;
  if (wave <= 1) return index % 4 === 3 ? rush : front;
  if (wave === 2) return index % 5 === 4 ? tank : index % 3 === 2 ? rush : front;
  if (wave <= 4) return index % 7 === 6 ? elite : index % 5 === 4 ? tank : index % 3 === 2 ? rush : front;
  // 第 5 波起四種編制全數協同進攻
  const mod = index % 10;
  if (mod === 9) return elite;
  if (mod === 7 || mod === 4) return tank;
  if (mod === 2 || mod === 5 || mod === 8) return rush;
  return front;
}

export function buildRacialWaveQueue(raceId, wave, count, affixId = null) {
  const list = [];
  const total = Math.max(6, Math.min(45, count || 12));
  const pool = RACE_REGULAR_MOBS[raceId] || RACE_REGULAR_MOBS.demon;
  const eliteKind = pool[3];
  for (let i = 0; i < total; i++) {
    if (affixId === 'twin_elites' && i % 5 === 4 && wave >= 2) {
      list.push(eliteKind);
    } else {
      list.push(pickRacialMobForWave(raceId, wave, i));
    }
  }
  return list;
}

// ---------------- 限時關卡任務板（25 分鐘輪換 ＋ 金色緊急懸賞） ----------------
export const MISSION_ROTATION_MS = 25 * 60 * 1000;

export const MISSION_AFFIXES = {
  swift_assault: {
    id: 'swift_assault',
    name: '疾風突襲',
    icon: '💨',
    desc: '全場怪物移動速度 +15%，考驗即時控場與前線攔截。',
    speedMult: 1.15,
    hpMult: 1.0,
    armorBonus: 0,
  },
  twin_elites: {
    id: 'twin_elites',
    name: '雙重精英',
    icon: '⚡',
    desc: '每波額外增派種族菁英單位，高風險換取雙倍魔核與飾品掉率！',
    speedMult: 1.04,
    hpMult: 1.06,
    armorBonus: 0,
  },
  heavy_plating: {
    id: 'heavy_plating',
    name: '厚重裝甲',
    icon: '🛡️',
    desc: '敵軍護甲 +8%、血量 +12%，推薦搭配狙擊破甲與範圍持續傷害。',
    speedMult: 1.0,
    hpMult: 1.12,
    armorBonus: 0.08,
  },
};

export const MISSION_AFFIX_IDS = Object.keys(MISSION_AFFIXES);

// 決定性偽亂數（讓所有玩家在同一 25 分鐘時段看到完全一致的任務板與俯視圖）
function seededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// 依據決定性種子產生怪物水晶方位與預覽路徑（供伺服器開局與前端俯視預覽共用）
function buildPreviewBlueprint(seed, biomeId, isGolden) {
  const rng = seededRng(seed);
  const gridRadius = 15; // 預覽網格 -15..15
  // 4 個象限候選，確保安全距離 13~14 格
  const candidates = [
    { gx: 14, gz: 0, dir: '東' },
    { gx: 13, gz: -5, dir: '東北' },
    { gx: 13, gz: 5, dir: '東南' },
    { gx: 0, gz: -14, dir: '北' },
    { gx: -14, gz: 0, dir: '西' },
    { gx: 0, gz: 14, dir: '南' },
    { gx: -13, gz: -5, dir: '西北' },
    { gx: -13, gz: 5, dir: '西南' },
  ];
  const primaryIdx = Math.floor(rng() * candidates.length);
  const primary = candidates[primaryIdx];
  const spawnTowers = [
    {
      id: 0,
      gx: primary.gx,
      gz: primary.gz,
      dir: primary.dir,
      element: biomeId,
    },
  ];
  // 計算最短路徑格（L 形或微折線直達核心 0,0）
  const pathTiles = [];
  let cx = primary.gx;
  let cz = primary.gz;
  const xFirst = rng() < 0.5;
  const stepTo = (tx, tz) => {
    while (cx !== tx || cz !== tz) {
      if (cx !== tx) cx += cx < tx ? 1 : -1;
      else if (cz !== tz) cz += cz < tz ? 1 : -1;
      if (Math.abs(cx) <= 2 && Math.abs(cz) <= 2) break;
      pathTiles.push({ gx: cx, gz: cz });
    }
  };
  if (xFirst) {
    stepTo(0, cz);
    stepTo(0, 0);
  } else {
    stepTo(cx, 0);
    stepTo(0, 0);
  }
  return {
    gridW: gridRadius * 2 + 1,
    gridH: gridRadius * 2 + 1,
    gridRadius,
    treePos: { gx: 0, gz: 0 },
    spawnTowers,
    pathTiles,
    waveCount: isGolden ? 10 : 10,
  };
}

export function generateMissionBoard(nowMs = Date.now()) {
  const slot = Math.floor(nowMs / MISSION_ROTATION_MS);
  const startedAt = slot * MISSION_ROTATION_MS;
  const expiresAt = (slot + 1) * MISSION_ROTATION_MS;
  const rng = seededRng(slot * 2654435761 + 20261228);

  const missions = [];
  // 5 張一般種族懸賞（涵蓋全部 5 個種族生態地圖）
  for (let i = 0; i < RACE_ORDER.length; i++) {
    const raceId = RACE_ORDER[i];
    const race = MONSTER_RACES[raceId];
    const biome = RACIAL_BIOMES[race.biomeId];
    const seed = (slot * 9973 + (i + 1) * 7919) >>> 0;
    const preview = buildPreviewBlueprint(seed, biome.id, false);
    missions.push({
      id: `m_${slot}_${raceId}`,
      slot,
      biomeId: biome.id,
      raceId,
      title: `${biome.icon} ${biome.short}・${race.name}清剿`,
      subtitle: biome.name,
      isGolden: false,
      dropMult: 1,
      affix: null,
      waves: biome.waves,
      coreKey: race.coreKey,
      coreName: race.coreName,
      bossKind: race.bossKind,
      bossName: biome.bossName,
      bossCosmetic: race.bossCosmetic,
      dropPreview: [
        `${race.icon} ${race.coreName} ×1～2`,
        '💧 生命樹露 ＋ ✨ 精煉微塵',
        `👑 ${biome.bossName} 3D 塔飾品（機率）`,
      ],
      mobs: [...RACE_REGULAR_MOBS[raceId], race.bossKind],
      expiresAt,
      preview,
      previewColors: biome.previewColors,
    });
  }

  // 1 張 ✨ 金色緊急懸賞（隨機指定種族生態圖 ＋ 1 個戰鬥詞綴 ＋ 2× 雙倍魔核與飾品掉率）
  const goldenRaceId = RACE_ORDER[Math.floor(rng() * RACE_ORDER.length)];
  const gRace = MONSTER_RACES[goldenRaceId];
  const gBiome = RACIAL_BIOMES[gRace.biomeId];
  const affixId = MISSION_AFFIX_IDS[Math.floor(rng() * MISSION_AFFIX_IDS.length)];
  const affix = MISSION_AFFIXES[affixId];
  const gSeed = (slot * 13337 + 98765) >>> 0;
  const gPreview = buildPreviewBlueprint(gSeed, gBiome.id, true);

  missions.unshift({
    id: `m_${slot}_golden`,
    slot,
    biomeId: gBiome.id,
    raceId: goldenRaceId,
    title: `✨ 緊急懸賞：${gBiome.short}（${gRace.name}）`,
    subtitle: `金色雙倍掉率 ・ 詞綴：${affix.icon} ${affix.name}`,
    isGolden: true,
    dropMult: 2,
    affix,
    waves: gBiome.waves,
    coreKey: gRace.coreKey,
    coreName: gRace.coreName,
    bossKind: gRace.bossKind,
    bossName: gBiome.bossName,
    bossCosmetic: gRace.bossCosmetic,
    dropPreview: [
      `🔥 雙倍掉率：${gRace.icon} ${gRace.coreName} ×2～4`,
      '💧 生命樹露 ＋ ✨ 精煉微塵 ×2',
      `👑 ${gBiome.bossName} 3D 塔飾品（2× 機率！）`,
    ],
    mobs: [...RACE_REGULAR_MOBS[goldenRaceId], gRace.bossKind],
    expiresAt,
    preview: gPreview,
    previewColors: gBiome.previewColors,
  });

  return {
    slot,
    startedAt,
    expiresAt,
    rotationMs: MISSION_ROTATION_MS,
    missions,
  };
}
