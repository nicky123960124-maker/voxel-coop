// 共用模組：四大塔分類、四大核心材料、五大種族魔核鑑定（含 10 抽保底）、11 把玩家武器植核（重複轉經驗、4 種素材養成）、Boss 3D 塔飾品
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
    desc: '用於武器植核升級（提升招式流暢度與效果）與防禦塔基礎科技。',
  },
  refine_dust: {
    key: 'refine_dust',
    name: '精煉微塵',
    icon: '✨',
    rarity: 'rare',
    color: '#38bdf8',
    desc: '用於刷取武器外觀模板（紋路／顏色／特效，純外觀不加戰力）與防禦塔進階科技。',
  },
  lord_essence: {
    key: 'lord_essence',
    name: '領主精魄',
    icon: '👑',
    rarity: 'epic',
    color: '#c084fc',
    desc: '用於武器五階進階（解鎖右鍵技能、專屬機制、被動、強化右鍵與五階覺醒大招）與防禦塔終極科技。',
  },
  lock_seal: {
    key: 'lock_seal',
    name: '鎖定印記',
    icon: '🔒',
    rarity: 'legendary',
    color: '#fbbf24',
    desc: '用於鎖定武器外觀模板的指定欄位（每個欄位鎖定一次性消耗 1 顆，重刷時保留該欄）。',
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
    icon: '🐛',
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

// ---------------- 11 把玩家武器植核 ----------------
export const PLANT_CORE_MAX_BAG = 80;
export const PLANT_CORE_MAX_LEVEL = 10;
export const PLANT_CORE_MAX_STARS = 5; // 保留常數相容舊匯入
export const WEAPON_MAX_LEVEL = 10;
export const WEAPON_MAX_VFX_TIER = 3;
export const WEAPON_AWAKEN_COST = 3;   // 領主精魄 ×3
export const WEAPON_TRANSMOG_COST = 1; // 鎖定印記 ×1

// ---------------- 武器五階進階（領主精魄） ----------------
export const WEAPON_MAX_ASCEND_TIER = 5;
export const WEAPON_ASCEND_COSTS = [2, 4, 6, 9, 12]; // 0->1, 1->2, 2->3, 3->4, 4->5
export const WEAPON_ASCEND_RATES = [1.0, 0.85, 0.65, 0.45, 0.30];
export const WEAPON_ASCEND_PITY_STEP = 0.10;

// ---------------- 當局武器自動升級（Lv.1~Lv.5，每局歸零） ----------------
export const INMATCH_WEAPON_MAX_LV = 5;
export const INMATCH_WEAPON_EXP_TABLE = [0, 0, 60, 160, 320, 540]; // 累計經驗達標：一般局約第 10~11 波達 Lv.5
export const INMATCH_WEAPON_EXP_GAIN = { normal: 10, elite: 28, boss: 90, towerRatio: 0.35 };
export const INMATCH_WEAPON_BONUSES = {
  1: { dmgMult: 1.00, cdMult: 1.00, rightCdMult: 1.00, lv4Proc: false, lv5Burst: false, label: '初始狀態' },
  2: { dmgMult: 1.18, cdMult: 1.00, rightCdMult: 1.00, lv4Proc: false, lv5Burst: false, label: '攻擊力 +18%' },
  3: { dmgMult: 1.18, cdMult: 0.85, rightCdMult: 0.80, lv4Proc: false, lv5Burst: false, label: '攻速 +15%・右鍵冷卻 -20%' },
  4: { dmgMult: 1.24, cdMult: 0.85, rightCdMult: 0.80, lv4Proc: true,  lv5Burst: false, label: '每 5 下左鍵觸發專屬附加效果' },
  5: { dmgMult: 1.32, cdMult: 0.82, rightCdMult: 0.78, lv4Proc: true,  lv5Burst: true,  label: '爆發發光拖尾・右鍵可連放 2 次' },
};

// ---------------- 武器外觀模板（精煉微塵刷取・鎖定印記鎖欄・純外觀無數值） ----------------
// 集中管理：南瓜提供最終像素規格與配色時，直接替換 WEAPON_TEMPLATE_POOL 即可。
export const WEAPON_TEMPLATE_SLOTS = ['pattern', 'color', 'effect'];
export const WEAPON_TEMPLATE_SLOT_NAMES = { pattern: '紋路', color: '顏色', effect: '特效' };
export const WEAPON_TEMPLATE_RARITIES = {
  rare:      { key: 'rare',      name: '稀有', prob: 0.550, color: '#4f8fe0', rank: 1 },
  epic:      { key: 'epic',      name: '史詩', prob: 0.280, color: '#9a5ce0', rank: 2 },
  legendary: { key: 'legendary', name: '傳說', prob: 0.125, color: '#f0c040', rank: 3 },
  mythic:    { key: 'mythic',    name: '神話', prob: 0.040, color: '#ef4444', rank: 4 },
  hidden:    { key: 'hidden',    name: '隱藏', prob: 0.005, color: '#38bdf8', rank: 5 },
};
export const WEAPON_TEMPLATE_RARITY_ORDER = ['rare', 'epic', 'legendary', 'mythic', 'hidden'];
export const WEAPON_TEMPLATE_ROLL_COSTS = { all0: 3, all1: 5, all2: 8 };
export const WEAPON_TEMPLATE_LOCK_SEAL_COST = 1; // 鎖定該欄一次性消耗 1 顆鎖定印記（解鎖免費）

export const WEAPON_TEMPLATE_POOL = {
  pattern: {
    rare: [
      { key: 'stripe_wood', name: '斜木紋', style: 'stripe', accent: '#c9975b' },
      { key: 'grid_iron',   name: '方格鐵紋', style: 'grid', accent: '#94a3b8' },
    ],
    epic: [
      { key: 'rune_line',  name: '符文刻線', style: 'rune', accent: '#c084fc' },
      { key: 'scale_mesh', name: '鱗片網紋', style: 'scale', accent: '#34d399' },
    ],
    legendary: [
      { key: 'gold_filigree', name: '金絲雕紋', style: 'filigree', accent: '#fbbf24' },
      { key: 'dragon_vein',   name: '龍脈裂紋', style: 'vein', accent: '#fb923c' },
    ],
    mythic: [
      { key: 'abyss_crack', name: '深淵裂隙', style: 'crack', accent: '#f43f5e' },
      { key: 'solar_crest', name: '烈陽聖紋', style: 'crest', accent: '#fde047' },
    ],
    hidden: [
      { key: 'starry_sky', name: '星空紋路', style: 'starry', accent: '#7dd3fc', animated: true },
    ],
  },
  color: {
    rare: [
      { key: 'ocean_blue', name: '海藍', hex: 0x2f6fd6, css: '#2f6fd6', primary: '#2f6fd6', secondary: '#1b3f86', accent: '#8fd0ff', emissive: '#4aa3ff', tintStrength: 0.35 },
      { key: 'forest_jade', name: '翠綠', hex: 0x2fae62, css: '#2fae62', primary: '#2fae62', secondary: '#176b3e', accent: '#a6f0b8', emissive: '#4fe08a', tintStrength: 0.35 },
      { key: 'amber_gold', name: '琥珀', hex: 0xe8951c, css: '#e8951c', primary: '#e8951c', secondary: '#9a5410', accent: '#ffe08a', emissive: '#ffb83a', tintStrength: 0.35 },
    ],
    epic: [
      { key: 'royal_purple', name: '皇紫', hex: 0x8f4fd6, css: '#8f4fd6', primary: '#8f4fd6', secondary: '#52277f', accent: '#e0b8ff', emissive: '#b46cff', tintStrength: 0.42 },
      { key: 'crimson_rose', name: '緋紅', hex: 0xd8324f, css: '#d8324f', primary: '#d8324f', secondary: '#7e1630', accent: '#ff9fb0', emissive: '#ff4f6e', tintStrength: 0.42 },
    ],
    legendary: [
      { key: 'sun_gold', name: '鎏金', hex: 0xe8b62a, css: '#e8b62a', primary: '#e8b62a', secondary: '#9a6a12', accent: '#fff1a8', emissive: '#ffd84a', tintStrength: 0.48 },
      { key: 'frost_cyan', name: '極光青', hex: 0x22c3d6, css: '#22c3d6', primary: '#22c3d6', secondary: '#146e8c', accent: '#b8fff0', emissive: '#5ff0e0', tintStrength: 0.48, gradient: ["#22c3d6", "#5ff0e0", "#7fe0a8", "#b08cff"] },
    ],
    mythic: [
      { key: 'void_obsidian', name: '虛空黑金', hex: 0x23202e, css: '#23202e', primary: '#23202e', secondary: '#100e18', accent: '#f0c040', emissive: '#b070ff', tintStrength: 0.55 },
      { key: 'phoenix_flame', name: '鳳凰熾紅', hex: 0xe8481e, css: '#e8481e', primary: '#e8481e', secondary: '#8e1c14', accent: '#ffd24a', emissive: '#ff8a2a', tintStrength: 0.55 },
    ],
    hidden: [
      { key: 'rainbow_prism', name: '彩虹漸變', hex: 0xf4f0ff, css: 'linear-gradient(90deg,#ff5d7a,#ffb347,#f6e05e,#4ade80,#38bdf8,#c084fc)', primary: '#f4f0ff', secondary: '#b8b0e0', accent: '#ffffff', emissive: '#ffffff', tintStrength: 0.55, gradient: ["#ff5d7a", "#ffb347", "#f6e05e", "#4ade80", "#38bdf8", "#c084fc"], rainbow: true, huePerSecond: 0.12 },
    ],
  },
  effect: {
    rare: [
      { key: 'soft_glint', name: '微光閃爍', kind: 'glint', color: 0xe0f2fe, count: 2 },
      { key: 'dust_motes', name: '漂浮微塵', kind: 'motes', color: 0xfef08a, count: 3 },
    ],
    epic: [
      { key: 'ember_sparks', name: '火星迸發', kind: 'ember', color: 0xf97316, count: 4 },
      { key: 'frost_mist',   name: '寒霜霧氣', kind: 'frost', color: 0x67e8f9, count: 4 },
    ],
    legendary: [
      { key: 'gold_halo',     name: '金色光環', kind: 'halo', color: 0xfbbf24, count: 5 },
      { key: 'lightning_arc', name: '電弧纏繞', kind: 'arc',  color: 0x38bdf8, count: 5 },
    ],
    mythic: [
      { key: 'void_flame',   name: '虛空烈焰',     kind: 'void_flame', color: 0xc084fc, count: 7 },
      { key: 'divine_wings', name: '聖光羽翼粒子', kind: 'wings',      color: 0xfde047, count: 7 },
    ],
    hidden: [
      { key: 'galaxy_aura', name: '星海幻光', kind: 'galaxy', color: 0x7dd3fc, count: 10, rainbow: true },
    ],
  },
};

export function findTemplateEntry(slot, key) {
  if (!slot || !key || !WEAPON_TEMPLATE_POOL[slot]) return null;
  for (const rk of WEAPON_TEMPLATE_RARITY_ORDER) {
    const list = WEAPON_TEMPLATE_POOL[slot][rk] || [];
    const hit = list.find((e) => e.key === key);
    if (hit) return { ...hit, slot, rarity: rk };
  }
  return null;
}

// ---------------- 11 把武器五階進階、右鍵技能、終極大招、當局 Lv.4 設定 ----------------
export const WEAPON_ASCEND_DATA = {
  wooden_stick: {
    rightSkill: { name: '大力一棒', cd: 6.0, dmgMult: 2.1, range: 5.2, kb: 2.6, flinch: 0.6, desc: '大力揮擊前方怪物，造成 2.1 倍傷害並強力擊退與僵直（對 Boss 大幅減弱）。' },
    t2: { name: '堅木震盪', desc: '普攻僵直時間 +0.15 秒，揮擊扇形角度擴大 25%。' },
    t3: { name: '熟能生巧', desc: '普攻每命中 1 隻怪，4 秒內攻速 +6%（最高疊 5 層，+30%）。' },
    t4: { name: '震地重棒', desc: '右鍵「大力一棒」範圍 +45%，落地追加 1.0 倍震地衝擊波並暈眩小怪 0.8 秒。' },
    t5: { name: '巨木連打', cd: 28, dmgMult: 2.2, hits: 3, radius: 6.8, desc: '連續 3 次大範圍圓形震地猛擊，擊退周圍所有怪物。' },
    lv4: { name: '木靈衝擊波', desc: '每 5 下左鍵揮出一道 6 格穿透木靈衝擊波（1.1 倍傷害）。' },
  },
  demon_cannon: {
    rightSkill: { name: '三連焰砲', cd: 9.0, dmgMult: 1.15, shots: 3, interval: 0.14, desc: '朝準心連續發射 3 顆火焰砲彈，每顆落地範圍爆炸並灼燒。' },
    t2: { name: '熔核裝藥', desc: '普攻砲彈爆炸半徑 +25%，灼燒時間延長至 3.5 秒。' },
    t3: { name: '餘燼引爆', desc: '命中已灼燒中的怪物時，傷害額外 +22%。' },
    t4: { name: '巨型熔岩彈', desc: '右鍵第 3 顆砲彈升級為巨型熔岩彈（範圍 +40%、1.8 倍傷、留下 3 秒熔岩地面）。' },
    t5: { name: '煉獄砲擊', cd: 32, dmgMult: 2.0, shots: 5, radius: 6.5, desc: '朝準心目標區呼叫 5 顆隕石火砲轟炸並留下熔岩火海。' },
    lv4: { name: '火花副彈', desc: '每 5 下左鍵額外附射 1 顆小型火花爆彈（0.85 倍範圍傷害）。' },
  },
  demon_bomb: {
    rightSkill: { name: '三連散爆彈', cd: 10.0, dmgMult: 1.05, count: 3, spread: 0.28, desc: '朝準心方向一次拋出 3 顆扇形散開的燃燒彈，落地爆炸並留下火焰區。' },
    t2: { name: '黏稠火油', desc: '火焰區持續時間 +1.5 秒，火海內怪物移速降低 15%。' },
    t3: { name: '烈焰蔓延', desc: '火焰區傷害 +20%，並額外附加灼燒效果。' },
    t4: { name: '分裂子母彈', desc: '右鍵每顆燃燒彈落地時再分裂 1 顆子彈二次引爆（0.75 倍傷害）。' },
    t5: { name: '焦土火海', cd: 32, dmgMult: 3.0, radius: 7.0, fireDur: 6.0, desc: '投出巨型核焰彈，瞬間爆裂並形成半徑 7 格持續 6 秒的超級火海。' },
    lv4: { name: '延遲火雷', desc: '每 5 下左鍵在落點留下 1 顆延遲地雷（1 秒後再爆 0.9 倍傷害）。' },
  },
  insect_staff: {
    rightSkill: { name: '蟲群大軍', cd: 12.0, dmgMult: 1.0, count: 4, dur: 8.0, desc: '在準心處一次召喚 4 隻突擊工蟲（可暫時突破上限）追咬敵人。' },
    t2: { name: '繁衍本能', desc: '召喚蟲上限 +2，召喚蟲移動與攻擊速度 +20%。' },
    t3: { name: '毒囊爆裂', desc: '召喚蟲到期或消失時自爆，對周圍怪物造成 0.9 倍毒傷並施加中毒。' },
    t4: { name: '毒甲重蟲', desc: '右鍵增至召喚 6 隻蟲，其中 2 隻為巨型毒甲蟲（雙倍傷害）。' },
    t5: { name: '母巢降臨', cd: 34, dmgMult: 1.5, count: 8, dur: 10.0, desc: '召喚 8 隻狂暴毒蟲，並使場上所有己方召喚蟲進入 6 秒雙倍狂暴。' },
    lv4: { name: '自爆毒蛾', desc: '每 5 下左鍵額外派出 1 隻自爆毒蛾直飛準心引爆（1.0 倍毒傷）。' },
  },
  insect_crossbow: {
    rightSkill: { name: '五連毒扇', cd: 7.5, dmgMult: 0.95, count: 5, spread: 0.52, desc: '朝準心扇形一次射出 5 支毒箭，命中必定施加中毒。' },
    t2: { name: '貫甲毒鏃', desc: '普攻毒箭可額外穿透 1 隻怪物，毒爆範圍 +20%。' },
    t3: { name: '劇毒催化', desc: '命中已中毒的怪物時，額外觸發 25% 毒爆附加傷害。' },
    t4: { name: '七連毒霧', desc: '右鍵升級為 7 支穿透毒箭，命中時在目標周圍引爆毒霧。' },
    t5: { name: '萬毒箭幕', cd: 30, dmgMult: 1.1, waves: 3, count: 5, desc: '連續 3 波扇形齊射（共 15 支穿透毒箭），橫掃前方敵群。' },
    lv4: { name: '雙發連弩', desc: '每 5 下左鍵同時連射 2 支毒箭。' },
  },
  dragon_sword: {
    rightSkill: { name: '龍鱗旋風斬', cd: 8.5, dmgMult: 2.0, radius: 5.4, kb: 1.4, desc: '360° 龍鱗旋風斬擊周圍一圈怪物，造成 2.0 倍傷害並輕微擊退。' },
    t2: { name: '龍息蓄勢', desc: '左鍵蓄力速度 +25%，蓄力斬擊範圍 +25%。' },
    t3: { name: '龍血戰意', desc: '每次近戰命中疊 1 層龍威（每層傷害 +5%，最高 6 層，持續 5 秒）。' },
    t4: { name: '雙旋龍焰斬', desc: '右鍵連轉 2 圈，結尾向四面放出 4 道穿透龍焰劍氣（1.2 倍傷害）。' },
    t5: { name: '古龍斷空斬', cd: 30, dmgMult: 3.8, length: 16, width: 4.8, desc: '向前斬出寬 5 格長 16 格的巨型金焰劍氣，橫掃一整排敵人。' },
    lv4: { name: '金色劍氣', desc: '每 5 下左鍵向前揮出一道 9 格穿透金色劍氣（1.1 倍傷害）。' },
  },
  dragon_shield: {
    rightSkill: { name: '舉盾衝鋒', cd: 9.5, dmgMult: 2.1, dashDist: 8.0, width: 2.8, kb: 2.8, desc: '朝準心方向舉盾衝鋒 8 格，撞飛沿途怪物並獲得 2 秒 80% 減傷。' },
    t2: { name: '龍盾壁壘', desc: '普攻盾擊範圍 +25%，減傷護盾持續時間延長 1 秒。' },
    t3: { name: '龍鱗反震', desc: '盾擊或衝鋒命中時，反震出 0.8 倍火焰傷害並回復 5 點生命。' },
    t4: { name: '震地衝鋒', desc: '右鍵衝鋒增至 11 格，終點重踏震地（半徑 5.5 格、1.6 倍傷＋震飛）。' },
    t5: { name: '金龍壁壘', cd: 32, dmgMult: 3.2, radius: 8.0, desc: '展開半徑 8 格的金色龍盾震爆，撞飛周圍敵人並獲得 5 秒 85% 金身減傷。' },
    lv4: { name: '反震火環', desc: '每 5 下左鍵額外釋放一圈龍鱗反震火環（0.95 倍範圍傷害）。' },
  },
  alien_amplifier: {
    rightSkill: { name: '超頻光環', cd: 13.0, dmgMult: 1.2, radius: 10.0, dur: 6.0, speedBonus: 0.45, dmgBonus: 0.25, desc: '展開半徑 10 格超頻場，6 秒內附近防禦塔攻速 +45%、傷害 +25%。' },
    t2: { name: '星界擴頻', desc: '普攻增幅光環範圍 +25%，對塔增益時間 +2 秒。' },
    t3: { name: '星能連鎖', desc: '普攻電擊命中怪物時，額外連鎖彈跳 2 隻鄰近怪物（0.65 倍傷害）。' },
    t4: { name: '雷霆超頻場', desc: '右鍵升級為塔攻速 +65%、傷害 +35%，並立即對場內怪降下星界閃電（1.4 倍傷）。' },
    t5: { name: '星界超載', cd: 35, dmgMult: 2.5, radius: 18.0, dur: 8.0, speedBonus: 0.75, dmgBonus: 0.40, desc: '半徑 18 格防禦塔進入 8 秒超載（攻速 +75%），並對至多 12 隻敵人降下星辰雷擊。' },
    lv4: { name: '星界光束', desc: '每 5 下左鍵召喚 1 道星界光束轟擊最近敵人（1.2 倍傷害）。' },
  },
  alien_boomerang: {
    rightSkill: { name: '巨刃迴旋', cd: 8.5, dmgMult: 1.05, orbits: 3, radius: 4.2, desc: '朝準心丟出大型星界光刃，在目標點盤旋 3 圈連續切割周圍怪物。' },
    t2: { name: '星軌延長', desc: '普攻迴力標射程 +25%，回程傷害提升 30%。' },
    t3: { name: '雙刃回響', desc: '同一發迴力標去程與回程都命中同一隻怪時，追加 0.8 倍星能爆傷。' },
    t4: { name: '漩渦光輪', desc: '右鍵增至盤旋 5 圈、範圍 +40%，附帶輕微聚怪拉扯效果。' },
    t5: { name: '星輪風暴', cd: 30, dmgMult: 1.25, blades: 4, orbits: 4, radius: 7.0, desc: '向四周同時射出 4 把巨型星界光刃環繞盤旋，連續切割大範圍敵人。' },
    lv4: { name: '雙子光刃', desc: '每 5 下左鍵同時擲出 2 把交錯小光刃（各 0.75 倍傷害）。' },
  },
  sky_bow: {
    rightSkill: { name: '貫穿巨箭', cd: 9.0, dmgMult: 2.4, range: 26, pierce: 10, width: 1.8, desc: '射出寬幅疾風巨箭，貫穿準心方向一整排（最多 10 隻）怪物。' },
    t2: { name: '疾風破甲', desc: '普攻箭矢額外穿透 +2 隻怪物，滿蓄力傷害再 +15%。' },
    t3: { name: '疾風連矢', desc: '連續命中同一隻怪物時，每層傷害 +10%（最高疊 5 層，+50%）。' },
    t4: { name: '爆裂風箭', desc: '右鍵巨箭每次穿透命中怪物都引發半徑 2.8 格風壓爆炸（0.8 倍範圍傷）。' },
    t5: { name: '天穹箭雨', cd: 32, dmgMult: 1.35, waves: 4, radius: 7.2, desc: '在準心目標區降下 4 波疾風箭雨，大範圍轟炸並緩速敵人。' },
    lv4: { name: '側翼雙箭', desc: '每 5 下左鍵額外齊射 2 支側翼風箭（各 0.75 倍傷害）。' },
  },
  sky_spear: {
    rightSkill: { name: '寒霜突進', cd: 9.5, dmgMult: 2.2, dashDist: 9.0, width: 2.4, freezeDur: 2.2, desc: '朝準心方向突進 9 格，貫穿並冰凍沿途怪物（對 Boss 改為短暫緩速）。' },
    t2: { name: '極長槍鋒', desc: '普攻突刺距離 +25%，寒霜緩速效果再強化 10%。' },
    t3: { name: '碎冰穿刺', desc: '命中處於緩速或冰凍中的怪物時，傷害提高 28%。' },
    t4: { name: '冰晶新星', desc: '右鍵突進終點爆發半徑 5 格冰晶新星（1.5 倍範圍傷害＋凍結周圍小怪）。' },
    t5: { name: '極光冰封陣', cd: 32, dmgMult: 3.2, radius: 7.5, freezeDur: 3.0, desc: '向前投出極光長槍形成半徑 7.5 格極寒結界，爆發重傷並凍結小怪 3 秒。' },
    lv4: { name: '穿透冰錐', desc: '每 5 下左鍵槍尖射出一道 8 格穿透冰錐（1.15 倍傷害＋緩速）。' },
  },
};

export const STARTER_WEAPON_KEY = 'wooden_stick';
export const STARTER_WEAPON_ID = 'wp_starter_wooden_stick';

export const PLANT_CORE_RARITIES = {
  rare:      { key: 'rare',      name: '稀有', color: '#38bdf8', rank: 1, skillMult: 1.00, vfxLevel: 1 },
  epic:      { key: 'epic',      name: '史詩', color: '#c084fc', rank: 2, skillMult: 1.12, vfxLevel: 2 },
  legendary: { key: 'legendary', name: '傳說', color: '#fbbf24', rank: 3, skillMult: 1.25, vfxLevel: 3 },
  mythic:    { key: 'mythic',    name: '神話', color: '#fb7185', rank: 4, skillMult: 1.40, vfxLevel: 4 },
};

export const WEAPON_RARITIES = {
  common: { key: 'common', name: '初始', color: '#94a3b8', rank: 0, skillMult: 1.00, vfxLevel: 0 },
  ...PLANT_CORE_RARITIES,
};

export const PLANT_CORE_RARITY_KEYS = Object.keys(PLANT_CORE_RARITIES);

export const WEAPON_DEFS = {
  wooden_stick: {
    key: 'wooden_stick',
    name: '小木棒',
    race: 'starter',
    raceName: '初始',
    magicCore: '',
    category: 'melee',
    categoryName: '近戰',
    tradeable: false,
    starter: true,
    icon: '🪵',
    color: '#c29b61',
    palette: { primary: 0x9a6b3e, secondary: 0x6f4826, accent: 0xd6b07c, glow: 0xfde68a },
    cd: 0.407,
    range: 3.8,
    baseDmg: 22,
    chargeable: false,
    summary: '新手初始武器，輕擊命中可讓普通怪物短暫頓一下（硬直 0.3 秒）。',
    skillDesc: '前方 120° 輕擊揮棒，命中使普通怪短暫頓一下（遵守 22%／Boss 30% 最低移速）。',
    mythicDesc: '初始基礎武器，人人皆有、不可交易。',
    awakenName: '大地重敲',
    awakenDesc: '每第 3 擊釋放震地重敲，擴大範圍並讓周圍怪物一併頓一下。',
  },
  demon_cannon: {
    key: 'demon_cannon',
    name: '魔焰手砲',
    race: 'demon',
    raceName: '魔族',
    magicCore: 'demon_core',
    category: 'cannon',
    categoryName: '手砲',
    tradeable: true,
    starter: false,
    icon: '🔫',
    color: '#f97316',
    palette: { primary: 0x3b1f2b, secondary: 0xea580c, accent: 0xfbbf24, glow: 0xff6b35 },
    cd: 0.661,
    range: 14.5,
    baseDmg: 56,
    aoeRadius: 2.8,
    chargeable: false,
    summary: '噴射高熱魔焰砲彈，命中產生小範圍火焰爆炸並附帶灼燒。',
    skillDesc: '發射魔焰砲彈，落地或命中時炸開 2.8 格範圍火焰傷害＋2 秒灼燒。',
    mythicDesc: '神話特效：砲彈爆炸範圍擴大 25% 並濺射熔岩火花。',
    awakenName: '煉獄連轟',
    awakenDesc: '每第 3 發砲彈化為雙重爆裂熔岩彈，附帶二次衝擊波。',
  },
  demon_bomb: {
    key: 'demon_bomb',
    name: '魔焰炸彈',
    race: 'demon',
    raceName: '魔族',
    magicCore: 'demon_core',
    category: 'throw',
    categoryName: '投擲',
    tradeable: true,
    starter: false,
    icon: '💣',
    color: '#fb7185',
    palette: { primary: 0x2c1a24, secondary: 0xdc2626, accent: 0xf97316, glow: 0xfda4af },
    cd: 0.898,
    range: 13.0,
    baseDmg: 48,
    aoeRadius: 3.1,
    fireDur: 3.2,
    chargeable: false,
    summary: '拋物線投擲燃燒炸彈，炸裂後在地面留下短暫燃燒火區。',
    skillDesc: '拋出魔焰炸彈，命中造成 3.1 格爆炸並留下 3.2 秒地面火焰持續灼傷。',
    mythicDesc: '神話特效：火區持續更久並伴隨高溫焰柱。',
    awakenName: '焦土子母彈',
    awakenDesc: '落地時額外分裂 2 顆小型餘燼彈，擴大地面燃燒範圍。',
  },
  insect_staff: {
    key: 'insect_staff',
    name: '蟲群法杖',
    race: 'insect',
    raceName: '蟲族',
    magicCore: 'insect_core',
    category: 'summon',
    categoryName: '召喚',
    tradeable: true,
    starter: false,
    icon: '🪄',
    color: '#4ade80',
    palette: { primary: 0x3b4d2b, secondary: 0x22c55e, accent: 0xa3e635, glow: 0x86efac },
    cd: 1.115,
    range: 10.0,
    baseDmg: 26,
    summonCount: 2,
    summonMax: 3,
    summonDur: 13.0,
    chargeable: false,
    summary: '召喚 2～3 隻忠誠小蟲主動追擊並啃咬附近怪物。',
    skillDesc: '每次揮杖喚出 2 隻毒牙小蟲（場上上限 3 隻，存在 13 秒），自動追怪攻擊。',
    mythicDesc: '神話特效：小蟲帶翠綠毒霧光環，單次最多維持 4 隻並附毒。',
    awakenName: '母巢狂潮',
    awakenDesc: '每次召喚額外喚出一隻強化巨蟲，攻速更快且啃咬範圍更大。',
  },
  insect_crossbow: {
    key: 'insect_crossbow',
    name: '毒爆連弩',
    race: 'insect',
    raceName: '蟲族',
    magicCore: 'insect_core',
    category: 'crossbow',
    categoryName: '連弩',
    tradeable: true,
    starter: false,
    icon: '🏹',
    color: '#84cc16',
    palette: { primary: 0x2f3e26, secondary: 0x65a30d, accent: 0xbef264, glow: 0x4ade80 },
    cd: 0.252,
    range: 15.0,
    baseDmg: 30,
    aoeRadius: 1.85,
    chargeable: false,
    summary: '高射速連發手弩，弩箭命中引發小型毒爆並持續中毒。',
    skillDesc: '0.25 秒極速連發毒箭，命中產生 1.85 格毒爆＋3 秒毒素持續傷害。',
    mythicDesc: '神話特效：毒爆範圍更大並綻放螢光孢子碎粒。',
    awakenName: '三連毒矢雨',
    awakenDesc: '每第 4 發自動改射 3 支扇形毒爆連弩箭，瞬間覆蓋整群敵人。',
  },
  dragon_sword: {
    key: 'dragon_sword',
    name: '龍鱗重劍',
    race: 'dragon',
    raceName: '龍族',
    magicCore: 'dragon_core',
    category: 'melee',
    categoryName: '重劍',
    tradeable: true,
    starter: false,
    icon: '⚔️',
    color: '#fbbf24',
    palette: { primary: 0x4a2c40, secondary: 0xd97706, accent: 0xfef08a, glow: 0xf59e0b },
    cd: 0.708,
    range: 4.6,
    baseDmg: 66,
    chargeable: true,
    summary: '厚重古龍巨劍，長按蓄力可斬出超大範圍龍焰弧斬。',
    skillDesc: '輕點快速大弧斬；長按蓄力釋放 6.4 格 210° 龍鱗重斬（+65% 傷害）。',
    mythicDesc: '神話特效：蓄力斬帶金紫龍息殘影與更寬劍氣。',
    awakenName: '古龍裂空波',
    awakenDesc: '蓄力斬額外向前劈出一道 11 格穿透龍氣斬波。',
  },
  dragon_shield: {
    key: 'dragon_shield',
    name: '龍鱗巨盾',
    race: 'dragon',
    raceName: '龍族',
    magicCore: 'dragon_core',
    category: 'shield',
    categoryName: '巨盾',
    tradeable: true,
    starter: false,
    icon: '🛡️',
    color: '#f59e0b',
    palette: { primary: 0x5c3a21, secondary: 0xb45309, accent: 0xfde68a, glow: 0xfbbf24 },
    cd: 1.078,
    range: 4.6,
    baseDmg: 42,
    blockDur: 1.8,
    blockReduce: 0.70,
    chargeable: false,
    summary: '舉起龍鱗盾大幅擋傷，並爆發反擊震波擊退周圍怪物。',
    skillDesc: '舉盾 1.8 秒減傷 70%，同時震退 4.6 格內普通怪並附加短暫緩速。',
    mythicDesc: '神話特效：金鱗護盾光罩更穩固，反擊震波範圍加大並微幅回血。',
    awakenName: '不朽龍壁反震',
    awakenDesc: '反擊震波升級為雙重金環衝擊，附加 2 秒破甲易傷（+15%）。',
  },
  alien_amplifier: {
    key: 'alien_amplifier',
    name: '星界增幅器',
    race: 'alien',
    raceName: '外星族',
    magicCore: 'alien_core',
    category: 'support',
    categoryName: '增幅',
    tradeable: true,
    starter: false,
    icon: '💠',
    color: '#38bdf8',
    palette: { primary: 0x1e293b, secondary: 0x0284c7, accent: 0x67e8f9, glow: 0x22d3ee },
    cd: 0.938,
    range: 7.2,
    baseDmg: 24,
    buffDur: 6.0,
    buffHaste: 0.24,
    buffDmg: 0.16,
    chargeable: false,
    summary: '展開星界共鳴光圈，替玩家周圍的防禦塔大幅提升攻速與傷害。',
    skillDesc: '以自身為中心展開 7.2 格青色光圈，範圍內防禦塔攻速 +24%、傷害 +16%（持續 6 秒）。',
    mythicDesc: '神話特效：星界光圈半徑再擴大 1.6 格並附帶雷射脈衝掃描。',
    awakenName: '超頻星陣',
    awakenDesc: '啟動時同時釋放星界脈衝電弧打擊範圍內敵人，並額外延長塔增益 2 秒。',
  },
  alien_boomerang: {
    key: 'alien_boomerang',
    name: '光刃迴力標',
    race: 'alien',
    raceName: '外星族',
    magicCore: 'alien_core',
    category: 'boomerang',
    categoryName: '迴力標',
    tradeable: true,
    starter: false,
    icon: '🪃',
    color: '#22d3ee',
    palette: { primary: 0x1e1b4b, secondary: 0x06b6d4, accent: 0xa5f3fc, glow: 0x38bdf8 },
    cd: 0.682,
    range: 12.5,
    baseDmg: 44,
    chargeable: false,
    summary: '擲出高速旋轉光刃飛出再飛回，去程與回程皆會切割路徑上的怪物。',
    skillDesc: '向前擲出 12.5 格旋轉光刃，去程與回程各造成一次穿透切割傷害。',
    mythicDesc: '神話特效：光刃尺寸加大、軌跡拖出霓虹星塵並在折返點短暫盤旋。',
    awakenName: '雙星折返刃',
    awakenDesc: '折返頂點爆發星界十字斬，對周圍 3 格敵人造成額外切割。',
  },
  sky_bow: {
    key: 'sky_bow',
    name: '疾風長弓',
    race: 'sky',
    raceName: '天空族',
    magicCore: 'sky_core',
    category: 'bow',
    categoryName: '長弓',
    tradeable: true,
    starter: false,
    icon: '🏹',
    color: '#e2e8f0',
    palette: { primary: 0x475569, secondary: 0x94a3b8, accent: 0xf8fafc, glow: 0x7dd3fc },
    cd: 0.563,
    range: 18.5,
    baseDmg: 58,
    chargeable: true,
    summary: '長按蓄力拉弓，射出高速疾風穿甲箭貫穿一整排怪物。',
    skillDesc: '輕點射出 2 穿透風箭；長按蓄力射出 18.5 格全直線貫穿疾風長箭（+75% 傷害）。',
    mythicDesc: '神話特效：蓄力穿甲箭挾帶螺旋氣流與羽毛粒子，穿透傷害不衰減。',
    awakenName: '天穹裂風箭',
    awakenDesc: '蓄力射擊沿途留下疾風氣流震波，對兩側敵人一併造成風刃傷害。',
  },
  sky_spear: {
    key: 'sky_spear',
    name: '寒霜長槍',
    race: 'sky',
    raceName: '天空族',
    magicCore: 'sky_core',
    category: 'spear',
    categoryName: '長槍',
    tradeable: true,
    starter: false,
    icon: '🔱',
    color: '#7dd3fc',
    palette: { primary: 0x334155, secondary: 0x38bdf8, accent: 0xe0f2fe, glow: 0xbae6fd },
    cd: 0.493,
    range: 5.8,
    baseDmg: 52,
    slowDur: 2.5,
    chargeable: false,
    summary: '長距離直線突刺，貫穿前方怪物並附加寒霜緩速。',
    skillDesc: '前方 5.8 格直線寒霜突刺，貫穿路徑怪物並施加 2.5 秒緩速（嚴守最低移速下限）。',
    mythicDesc: '神話特效：槍尖迸發冰晶衝擊，突刺更遠且命中留下霜雪微粒。',
    awakenName: '極光三連刺',
    awakenDesc: '突刺末端爆發冰錐扇形飛濺，額外緩速並傷害前方敵群。',
  },
};

export const WEAPON_KEYS = Object.keys(WEAPON_DEFS);

// 經驗門檻（到達 Lv.L 所需累計經驗）
export const WEAPON_EXP_TABLE = [0, 0, 80, 180, 320, 500, 720, 980, 1280, 1620, 2000];
export const WEAPON_DUPLICATE_EXP = { common: 40, rare: 80, epic: 150, legendary: 260, mythic: 420 };
export const WEAPON_UPGRADE_DEW_COSTS = [0, 2, 3, 4, 5, 6, 8, 10, 12, 15]; // Lv.1->2 用 [1]=2 ... Lv.9->10 用 [9]=15
export const WEAPON_ENHANCE_DUST_COSTS = [3, 6, 10]; // vfxTier 0->1, 1->2, 2->3

// ---------------- 五大種族魔核（每種族對應 2 把武器） ----------------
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
    weapons: ['demon_cannon', 'demon_bomb'],
    towers: [],
    cosmetic: 'cosmetic_demon_horns',
    desc: '來自魔族領主與熔岩魔物；可鑑定出「魔焰手砲／魔焰炸彈」武器植核、魔焰雙角冠或核心材料。',
  },
  insect_core: {
    key: 'insect_core',
    name: '蟲群魔核',
    icon: '🐛',
    race: 'insect',
    raceName: '蟲族',
    rarity: 'rare',
    color: '#4ade80',
    weapons: ['insect_staff', 'insect_crossbow'],
    towers: [],
    cosmetic: 'cosmetic_insect_crest',
    desc: '來自蟲群巢穴；可鑑定出「蟲群法杖／毒爆連弩」武器植核、蟲群甲殼羽冠或核心材料。',
  },
  dragon_core: {
    key: 'dragon_core',
    name: '古龍魔核',
    icon: '🐉',
    race: 'dragon',
    raceName: '龍族',
    rarity: 'epic',
    color: '#fbbf24',
    weapons: ['dragon_sword', 'dragon_shield'],
    towers: [],
    cosmetic: 'cosmetic_dragon_crest',
    desc: '來自古龍祭壇強敵；可鑑定出「龍鱗重劍／龍鱗巨盾」武器植核、古龍金鱗王冠或核心材料。',
  },
  alien_core: {
    key: 'alien_core',
    name: '星界魔核',
    icon: '👽',
    race: 'alien',
    raceName: '外星族',
    rarity: 'epic',
    color: '#38bdf8',
    weapons: ['alien_amplifier', 'alien_boomerang'],
    towers: [],
    cosmetic: 'cosmetic_alien_halo',
    desc: '來自重力晶域入侵者；可鑑定出「星界增幅器／光刃迴力標」武器植核、星界幾何浮標或核心材料。',
  },
  sky_core: {
    key: 'sky_core',
    name: '雲翼魔核',
    icon: '☁️',
    race: 'sky',
    raceName: '天空族',
    rarity: 'rare',
    color: '#e2e8f0',
    weapons: ['sky_bow', 'sky_spear'],
    towers: [],
    cosmetic: 'cosmetic_sky_wings',
    desc: '來自高空雲島翼族；可鑑定出「疾風長弓／寒霜長槍」武器植核、雲翼白金聖羽或核心材料。',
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

export const STAGE_MAGIC_CORE_WEIGHTS = {
  plains:          [['insect_core', 55], ['sky_core', 25], ['demon_core', 20]],
  tundra:          [['sky_core', 45], ['dragon_core', 35], ['alien_core', 20]],
  hell:            [['demon_core', 55], ['dragon_core', 30], ['alien_core', 15]],
  sky_islands:     [['sky_core', 65], ['alien_core', 20], ['insect_core', 15]],
  canyon:          [['dragon_core', 50], ['demon_core', 30], ['insect_core', 20]],
  ruins:           [['alien_core', 55], ['dragon_core', 25], ['sky_core', 20]],
  boss_rush:       [['demon_core', 20], ['insect_core', 20], ['dragon_core', 20], ['alien_core', 20], ['sky_core', 20]],
  lava_rift:       [['demon_core', 100]],
  spore_jungle:    [['insect_core', 100]],
  dragon_altar:    [['dragon_core', 100]],
  gravity_crystal: [['alien_core', 100]],
  cloud_islands:   [['sky_core', 100]],
  endless:         [['demon_core', 20], ['insect_core', 20], ['dragon_core', 20], ['alien_core', 20], ['sky_core', 20]],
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

// ---------------- 武器實例建立與正規化 ----------------
function genWeaponId(rng = Math.random) {
  return 'wp_' + Date.now().toString(36) + '_' + Math.floor(rng() * 1e9).toString(36);
}

export function createStarterWeapon() {
  const def = WEAPON_DEFS[STARTER_WEAPON_KEY];
  return {
    id: STARTER_WEAPON_ID,
    kind: 'weapon',
    weaponKey: STARTER_WEAPON_KEY,
    race: def.race,
    name: def.name,
    rarity: 'common',
    level: 1,
    exp: 0,
    vfxTier: 0,
    awakened: false,
    ascendTier: 0,
    ascendPity: 0,
    nightmareCleared: false,
    template: null,
    templateLocks: { pattern: false, color: false, effect: false },
    ascendMigrated: true,
    transmogKey: '',
    createdAt: Date.now(),
  };
}

export function createWeaponCore(weaponKey, rarity = 'rare', rng = Math.random) {
  const def = WEAPON_DEFS[weaponKey] || WEAPON_DEFS[STARTER_WEAPON_KEY];
  if (def.starter) return createStarterWeapon();
  const rar = PLANT_CORE_RARITIES[rarity] ? rarity : 'rare';
  return {
    id: genWeaponId(rng),
    kind: 'weapon',
    weaponKey: def.key,
    race: def.race,
    name: def.name,
    rarity: rar,
    level: 1,
    exp: 0,
    vfxTier: 0,
    awakened: false,
    ascendTier: 0,
    ascendPity: 0,
    nightmareCleared: false,
    template: null,
    templateLocks: { pattern: false, color: false, effect: false },
    ascendMigrated: true,
    transmogKey: '',
    createdAt: Date.now(),
  };
}

export function isLegacyTowerCore(raw) {
  if (!raw || typeof raw !== 'object') return false;
  if (raw.kind === 'weapon' && typeof raw.weaponKey === 'string' && WEAPON_DEFS[raw.weaponKey]) return false;
  if (typeof raw.weaponKey === 'string' && WEAPON_DEFS[raw.weaponKey]) return false;
  return typeof raw.towerType === 'string' && raw.towerType.length > 0;
}

export function legacyCoreRefundMaterials(raw) {
  const rar = (raw && raw.rarity) || 'rare';
  const baseMap = {
    rare:      { tree_dew: 4,  refine_dust: 2,  lord_essence: 0, lock_seal: 0 },
    epic:      { tree_dew: 8,  refine_dust: 4,  lord_essence: 1, lock_seal: 0 },
    legendary: { tree_dew: 14, refine_dust: 8,  lord_essence: 2, lock_seal: 1 },
    mythic:    { tree_dew: 22, refine_dust: 14, lord_essence: 4, lock_seal: 2 },
  };
  const base = baseMap[rar] || baseMap.rare;
  const lv = Math.max(1, Math.min(10, Math.round(Number(raw && raw.level) || 1)));
  const stars = Math.max(1, Math.min(5, Math.round(Number(raw && raw.stars) || 1)));
  return {
    tree_dew: base.tree_dew + (lv - 1) * 2 + (stars - 1) * 3,
    refine_dust: base.refine_dust + (lv - 1) * 1 + (stars - 1) * 2,
    lord_essence: base.lord_essence + (stars >= 3 ? 1 : 0) + (stars >= 5 ? 1 : 0),
    lock_seal: base.lock_seal,
  };
}

export function normalizePlantCore(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const wk = typeof raw.weaponKey === 'string' && WEAPON_DEFS[raw.weaponKey] ? raw.weaponKey : null;
  if (!wk) return null; // 舊塔植核會由遷移函式處理，正規化時不保留
  const def = WEAPON_DEFS[wk];
  const isStarter = !!def.starter;
  const rar = isStarter ? 'common' : (PLANT_CORE_RARITIES[raw.rarity] ? raw.rarity : 'rare');
  const level = Math.max(1, Math.min(WEAPON_MAX_LEVEL, Math.round(Number(raw.level) || 1)));
  const minExp = WEAPON_EXP_TABLE[level] || 0;
  const exp = Math.max(minExp, Math.min(99999, Math.round(Number(raw.exp) || minExp)));
  const vfxTier = Math.max(0, Math.min(WEAPON_MAX_VFX_TIER, Math.round(Number(raw.vfxTier) || 0)));
  const transmogKey = (typeof raw.transmogKey === 'string' && WEAPON_DEFS[raw.transmogKey] && raw.transmogKey !== wk) ? raw.transmogKey : '';
  const ascendTier = Math.max(0, Math.min(WEAPON_MAX_ASCEND_TIER, Math.round(Number(raw.ascendTier) || 0)));
  const ascendPity = Math.max(0, Math.min(10, Math.round(Number(raw.ascendPity) || 0)));
  const ascendMigrated = !!raw.ascendMigrated;
  const awakened = ascendMigrated ? (ascendTier >= WEAPON_MAX_ASCEND_TIER) : (!!raw.awakened || ascendTier >= WEAPON_MAX_ASCEND_TIER);
  const template = normalizeWeaponTemplate(raw.template);
  const templateLocks = normalizeWeaponTemplateLocks(raw.templateLocks);
  return {
    id: isStarter ? STARTER_WEAPON_ID : ((typeof raw.id === 'string' && raw.id.trim()) ? raw.id.trim().slice(0, 48) : genWeaponId()),
    kind: 'weapon',
    weaponKey: wk,
    race: def.race,
    name: def.name,
    rarity: rar,
    level,
    exp,
    vfxTier,
    awakened,
    ascendTier,
    ascendPity,
    nightmareCleared: !!raw.nightmareCleared,
    template,
    templateLocks,
    ascendMigrated,
    transmogKey,
    createdAt: Number(raw.createdAt) || Date.now(),
    ...(raw.favorite === true ? { favorite: true } : {}),
    ...(Number.isFinite(raw.ascendEssenceSpent) && raw.ascendEssenceSpent >= 0 ? { ascendEssenceSpent: Math.min(1000000, Math.floor(raw.ascendEssenceSpent)) } : {}),
    ...(Number.isFinite(raw.templateDustSpent) && raw.templateDustSpent >= 0 ? { templateDustSpent: Math.min(1000000, Math.floor(raw.templateDustSpent)) } : {}),
  };
}

export function ensureStarterWeapon(cores) {
  const arr = Array.isArray(cores) ? [...cores] : [];
  const hasStarter = arr.some((c) => c && c.weaponKey === STARTER_WEAPON_KEY);
  if (!hasStarter) arr.unshift(createStarterWeapon());
  return arr;
}

export function normalizePlantCores(arr) {
  if (!Array.isArray(arr)) return [createStarterWeapon()];
  const out = [];
  const seenIds = new Set();
  for (const item of arr) {
    const n = normalizePlantCore(item);
    if (!n || seenIds.has(n.id)) continue;
    seenIds.add(n.id);
    out.push(n);
    if (out.length >= PLANT_CORE_MAX_BAG) break;
  }
  return ensureStarterWeapon(out);
}

export function normalizeEquippedPlantCoreId(id, plantCores) {
  const list = Array.isArray(plantCores) ? plantCores : [];
  const s = typeof id === 'string' ? id.trim() : '';
  if (s && list.some((c) => c && c.id === s)) return s;
  const starter = list.find((c) => c && c.weaponKey === STARTER_WEAPON_KEY);
  return starter ? starter.id : (list[0] ? list[0].id : STARTER_WEAPON_ID);
}

// 塔身已不再嵌入植核，一律正規化為空物件
export function normalizeTowerPlantCores() {
  return {};
}

// 冪等遷移：把既有玩家的舊塔植核換算成材料退還，並確保拿到小木棒
export function migrateLegacyPlantCores(profile) {
  if (!profile || typeof profile !== 'object') return { changed: false, convertedCount: 0, refund: normalizeMaterials({}) };
  const rawList = Array.isArray(profile.plantCores) ? profile.plantCores : (Array.isArray(profile.plant_cores) ? profile.plant_cores : []);
  const refund = normalizeMaterials({});
  let convertedCount = 0;
  const kept = [];

  for (const item of rawList) {
    if (isLegacyTowerCore(item)) {
      const r = legacyCoreRefundMaterials(item);
      for (const mk of CORE_MATERIAL_KEYS) refund[mk] += r[mk] || 0;
      convertedCount++;
    } else {
      const nw = normalizePlantCore(item);
      if (nw) kept.push(nw);
    }
  }

  const hadTowerSocket = profile.towerPlantCores && typeof profile.towerPlantCores === 'object' && Object.keys(profile.towerPlantCores).length > 0;
  const hadTowerSocketSnake = profile.tower_plant_cores && typeof profile.tower_plant_cores === 'object' && Object.keys(profile.tower_plant_cores).length > 0;
  const hadStarterBefore = kept.some((c) => c.weaponKey === STARTER_WEAPON_KEY);
  const nextCores = normalizePlantCores(kept);
  const prevEq = profile.equippedPlantCoreId || profile.equipped_plant_core_id || '';
  const nextEq = normalizeEquippedPlantCoreId(prevEq, nextCores);

  let changed = convertedCount > 0 || !hadStarterBefore || prevEq !== nextEq || hadTowerSocket || hadTowerSocketSnake;

  if (convertedCount > 0) {
    const mats = normalizeMaterials(profile.materials);
    for (const mk of CORE_MATERIAL_KEYS) mats[mk] = Math.min(99999, mats[mk] + refund[mk]);
    profile.materials = mats;
  }

  if (changed) {
    if ('plant_cores' in profile) {
      profile.plant_cores = nextCores;
      profile.equipped_plant_core_id = nextEq;
      profile.tower_plant_cores = {};
    } else {
      profile.plantCores = nextCores;
      profile.equippedPlantCoreId = nextEq;
      profile.towerPlantCores = {};
    }
  }
  return { changed, convertedCount, refund };
}

// ---------------- 經驗與成長 ----------------
export function weaponLevelFromExp(exp) {
  const e = Math.max(0, Math.floor(Number(exp) || 0));
  let lv = 1;
  for (let i = 2; i <= WEAPON_MAX_LEVEL; i++) {
    if (e >= WEAPON_EXP_TABLE[i]) lv = i;
    else break;
  }
  return lv;
}

export function weaponNextLevelExp(level) {
  const lv = Math.max(1, Math.min(WEAPON_MAX_LEVEL, Math.round(Number(level) || 1)));
  if (lv >= WEAPON_MAX_LEVEL) return WEAPON_EXP_TABLE[WEAPON_MAX_LEVEL];
  return WEAPON_EXP_TABLE[lv + 1];
}

export function addWeaponExp(weapon, expGain) {
  const w = normalizePlantCore(weapon);
  if (!w) return { ok: false, error: '無效的武器' };
  const gain = Math.max(0, Math.round(Number(expGain) || 0));
  const levelBefore = w.level;
  const nextExp = Math.min(99999, (w.exp || 0) + gain);
  const nextLevel = Math.max(w.level, weaponLevelFromExp(nextExp));
  return {
    ok: true,
    weapon: { ...w, exp: nextExp, level: nextLevel },
    expGain: gain,
    levelBefore,
    levelAfter: nextLevel,
    leveledUp: nextLevel > levelBefore,
  };
}

export function applyWeaponDrawToBag(cores, newWeapon) {
  const list = normalizePlantCores(cores);
  const nw = normalizePlantCore(newWeapon);
  if (!nw) return { cores: list, duplicate: false, targetWeapon: null };
  const idx = list.findIndex((c) => c.weaponKey === nw.weaponKey);
  if (idx < 0) {
    const next = [...list, nw];
    return { cores: next, duplicate: false, targetWeapon: nw, expGain: 0, levelBefore: 1, levelAfter: 1, rarityUpgraded: false };
  }
  const existing = list[idx];
  const expGain = WEAPON_DUPLICATE_EXP[nw.rarity] || 80;
  const expRes = addWeaponExp(existing, expGain);
  const oldRank = (WEAPON_RARITIES[existing.rarity] || WEAPON_RARITIES.common).rank;
  const newRank = (WEAPON_RARITIES[nw.rarity] || WEAPON_RARITIES.rare).rank;
  const rarityUpgraded = newRank > oldRank;
  const merged = {
    ...expRes.weapon,
    rarity: rarityUpgraded ? nw.rarity : existing.rarity,
  };
  const next = list.slice();
  next[idx] = merged;
  return {
    cores: next,
    duplicate: true,
    targetWeapon: merged,
    expGain,
    levelBefore: expRes.levelBefore,
    levelAfter: expRes.levelAfter,
    rarityUpgraded,
  };
}

// 1. 生命樹露：武器升級
export function weaponUpgradeCost(level) {
  const lv = Math.max(1, Math.min(WEAPON_MAX_LEVEL, Math.round(Number(level) || 1)));
  if (lv >= WEAPON_MAX_LEVEL) return 0;
  return WEAPON_UPGRADE_DEW_COSTS[lv] || 15;
}

export function upgradeWeaponCore(weapon, materials) {
  const w = normalizePlantCore(weapon);
  if (!w) return { ok: false, error: '找不到武器' };
  if (w.level >= WEAPON_MAX_LEVEL) return { ok: false, error: '此武器已達最高等級 Lv.' + WEAPON_MAX_LEVEL };
  const mats = normalizeMaterials(materials);
  const cost = weaponUpgradeCost(w.level);
  if ((mats.tree_dew || 0) < cost) return { ok: false, error: '生命樹露不足（需要 ' + cost + '）' };
  mats.tree_dew -= cost;
  const nextLevel = w.level + 1;
  const nextExp = Math.max(w.exp || 0, WEAPON_EXP_TABLE[nextLevel] || 0);
  return {
    ok: true,
    weapon: { ...w, level: nextLevel, exp: nextExp },
    materials: mats,
    cost: { tree_dew: cost },
  };
}

// 2. 精煉微塵：特效強化
export function weaponEnhanceCost(vfxTier) {
  const t = Math.max(0, Math.min(WEAPON_MAX_VFX_TIER, Math.round(Number(vfxTier) || 0)));
  if (t >= WEAPON_MAX_VFX_TIER) return 0;
  return WEAPON_ENHANCE_DUST_COSTS[t] || 10;
}

export function enhanceWeaponVfx(weapon, materials) {
  const w = normalizePlantCore(weapon);
  if (!w) return { ok: false, error: '找不到武器' };
  if (w.vfxTier >= WEAPON_MAX_VFX_TIER) return { ok: false, error: '特效強化已達最高階 +' + WEAPON_MAX_VFX_TIER };
  const mats = normalizeMaterials(materials);
  const cost = weaponEnhanceCost(w.vfxTier);
  if ((mats.refine_dust || 0) < cost) return { ok: false, error: '精煉微塵不足（需要 ' + cost + '）' };
  mats.refine_dust -= cost;
  return {
    ok: true,
    weapon: { ...w, vfxTier: w.vfxTier + 1 },
    materials: mats,
    cost: { refine_dust: cost },
  };
}

// 3. 領主精魄：武器覺醒
export function awakenWeaponCore(weapon, materials) {
  const w = normalizePlantCore(weapon);
  if (!w) return { ok: false, error: '找不到武器' };
  if (w.awakened) return { ok: false, error: '此武器已經完成覺醒' };
  const mats = normalizeMaterials(materials);
  const cost = WEAPON_AWAKEN_COST;
  if ((mats.lord_essence || 0) < cost) return { ok: false, error: '領主精魄不足（需要 ' + cost + '）' };
  mats.lord_essence -= cost;
  return {
    ok: true,
    weapon: { ...w, awakened: true },
    materials: mats,
    cost: { lord_essence: cost },
  };
}

// 4. 鎖定印記：幻化（將另一把已擁有武器的外觀套到此武器；傳空字串免費還原）
export function transmogWeaponCore(weapon, targetWeaponKey, ownedCores, materials) {
  const w = normalizePlantCore(weapon);
  if (!w) return { ok: false, error: '找不到武器' };
  const tk = String(targetWeaponKey || '').trim();
  const mats = normalizeMaterials(materials);
  if (!tk || tk === w.weaponKey) {
    return { ok: true, weapon: { ...w, transmogKey: '' }, materials: mats, cost: { lock_seal: 0 } };
  }
  if (!WEAPON_DEFS[tk]) return { ok: false, error: '無效的幻化目標外觀' };
  const owned = Array.isArray(ownedCores) ? ownedCores : [];
  if (!owned.some((c) => c && c.weaponKey === tk)) return { ok: false, error: '尚未擁有該武器外觀，無法幻化' };
  if (w.transmogKey === tk) return { ok: false, error: '目前已經套用此外觀' };
  const cost = WEAPON_TRANSMOG_COST;
  if ((mats.lock_seal || 0) < cost) return { ok: false, error: '鎖定印記不足（需要 ' + cost + '）' };
  mats.lock_seal -= cost;
  return {
    ok: true,
    weapon: { ...w, transmogKey: tk },
    materials: mats,
    cost: { lock_seal: cost },
  };
}


// ---------------- 外觀模板正規化與刷取 ----------------
export function normalizeWeaponTemplate(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const out = {};
  let any = false;
  for (const slot of WEAPON_TEMPLATE_SLOTS) {
    const entry = raw[slot];
    if (entry && typeof entry === 'object' && typeof entry.key === 'string') {
      const found = findTemplateEntry(slot, entry.key);
      if (found) {
        out[slot] = { key: found.key, rarity: found.rarity };
        any = true;
      } else {
        out[slot] = null;
      }
    } else {
      out[slot] = null;
    }
  }
  return any ? out : null;
}

export function normalizeWeaponTemplateLocks(raw) {
  const r = (raw && typeof raw === 'object') ? raw : {};
  return {
    pattern: !!r.pattern,
    color: !!r.color,
    effect: !!r.effect,
  };
}

export function rollTemplateRarity(rng = Math.random) {
  const r = rng();
  let acc = 0;
  for (const rk of WEAPON_TEMPLATE_RARITY_ORDER) {
    acc += WEAPON_TEMPLATE_RARITIES[rk].prob;
    if (r < acc) return rk;
  }
  return 'rare';
}

export function rollTemplateSlot(slot, rng = Math.random) {
  const rk = rollTemplateRarity(rng);
  const pool = (WEAPON_TEMPLATE_POOL[slot] && WEAPON_TEMPLATE_POOL[slot][rk]) || [];
  if (!pool.length) return { key: '', rarity: rk };
  const picked = pool[Math.floor(rng() * pool.length) % pool.length];
  return { key: picked.key, rarity: rk };
}

export function weaponTemplateRollCost(mode = 'all', locks = null) {
  const lk = normalizeWeaponTemplateLocks(locks);
  if (mode !== 'all') return 0;
  const lockedCount = WEAPON_TEMPLATE_SLOTS.filter((s) => lk[s]).length;
  if (lockedCount >= 3) return 0;
  if (lockedCount === 2) return WEAPON_TEMPLATE_ROLL_COSTS.all2;
  if (lockedCount === 1) return WEAPON_TEMPLATE_ROLL_COSTS.all1;
  return WEAPON_TEMPLATE_ROLL_COSTS.all0;
}

export function toggleWeaponTemplateLock(weapon, slot, materials) {
  const w = normalizePlantCore(weapon);
  if (!w) return { ok: false, error: '找不到武器' };
  if (!WEAPON_TEMPLATE_SLOTS.includes(slot)) return { ok: false, error: '無效的模板欄位' };
  const mats = normalizeMaterials(materials);
  const locks = normalizeWeaponTemplateLocks(w.templateLocks);
  if (locks[slot]) {
    locks[slot] = false;
    return { ok: true, locked: false, slot, weapon: { ...w, templateLocks: locks }, materials: mats, cost: { lock_seal: 0 } };
  }
  if (!w.template || !w.template[slot]) return { ok: false, error: '此欄位尚未刷出模板，無法鎖定' };
  const lockedCount = WEAPON_TEMPLATE_SLOTS.filter((s) => locks[s]).length;
  if (lockedCount >= 2) return { ok: false, error: '最多只能同時鎖定 2 個欄位（至少保留 1 欄可重刷）' };
  const cost = WEAPON_TEMPLATE_LOCK_SEAL_COST;
  if ((mats.lock_seal || 0) < cost) return { ok: false, error: '鎖定印記不足（需要 ' + cost + '）' };
  mats.lock_seal -= cost;
  locks[slot] = true;
  return { ok: true, locked: true, slot, weapon: { ...w, templateLocks: locks }, materials: mats, cost: { lock_seal: cost } };
}

export function rollWeaponTemplate(weapon, materials, mode = 'all', rng = Math.random) {
  const w = normalizePlantCore(weapon);
  if (!w) return { ok: false, error: '找不到武器' };
  if (mode !== 'all') return { ok: false, error: '已移除單格刷新，請使用全部刷新' };
  const locks = normalizeWeaponTemplateLocks(w.templateLocks);
  const targetSlots = WEAPON_TEMPLATE_SLOTS.filter((s) => !locks[s]);
  if (!targetSlots.length) return { ok: false, error: '所有欄位皆已鎖定，無法重刷' };
  const cost = weaponTemplateRollCost(mode, locks);
  const mats = normalizeMaterials(materials);
  if ((mats.refine_dust || 0) < cost) return { ok: false, error: '精煉微塵不足（需要 ' + cost + '）' };
  mats.refine_dust -= cost;
  const nextTpl = {
    pattern: (w.template && w.template.pattern) || null,
    color: (w.template && w.template.color) || null,
    effect: (w.template && w.template.effect) || null,
  };
  const rolledSlots = [];
  for (const s of targetSlots) {
    nextTpl[s] = rollTemplateSlot(s, rng);
    rolledSlots.push({ slot: s, ...nextTpl[s] });
  }
  return {
    ok: true,
    mode,
    rolledSlots,
    weapon: { ...w, template: nextTpl, templateLocks: locks, templateDustSpent: weaponTemplateDustSpent(w) + cost },
    materials: mats,
    cost: { refine_dust: cost },
  };
}

// ---------------- 領主精魄：武器五階進階（成功率＋失敗扣半不降階＋保底＋五階噩夢門檻） ----------------
export function weaponAscendInfo(weapon) {
  const w = normalizePlantCore(weapon) || createStarterWeapon();
  const tier = w.ascendTier || 0;
  const isMax = tier >= WEAPON_MAX_ASCEND_TIER;
  const nextTier = isMax ? WEAPON_MAX_ASCEND_TIER : tier + 1;
  const cost = isMax ? 0 : (WEAPON_ASCEND_COSTS[tier] || 12);
  const failCost = isMax ? 0 : Math.max(1, Math.floor(cost / 2));
  const baseRate = isMax ? 0 : (WEAPON_ASCEND_RATES[tier] || 0.30);
  const pity = isMax ? 0 : (w.ascendPity || 0);
  const pityBonus = isMax ? 0 : +(pity * WEAPON_ASCEND_PITY_STEP).toFixed(2);
  const effectiveRate = isMax ? 0 : Math.min(1, +(baseRate + pityBonus).toFixed(2));
  const needsNightmare = !isMax && nextTier === WEAPON_MAX_ASCEND_TIER;
  const nightmareCleared = !!w.nightmareCleared;
  const ad = WEAPON_ASCEND_DATA[w.weaponKey] || WEAPON_ASCEND_DATA[STARTER_WEAPON_KEY];
  const tierDescs = [
    { tier: 1, title: '一階・解鎖右鍵技能', name: ad.rightSkill.name, desc: ad.rightSkill.desc + '（冷卻 ' + ad.rightSkill.cd + 's）' },
    { tier: 2, title: '二階・專屬機制強化', name: ad.t2.name, desc: ad.t2.desc },
    { tier: 3, title: '三階・解鎖被動技能', name: ad.t3.name, desc: ad.t3.desc },
    { tier: 4, title: '四階・右鍵技能強化', name: ad.t4.name, desc: ad.t4.desc },
    { tier: 5, title: '五階・覺醒外觀＋終極大招 [Q]', name: ad.t5.name, desc: ad.t5.desc + '（冷卻 ' + ad.t5.cd + 's）' },
  ];
  return {
    tier,
    nextTier,
    isMax,
    cost,
    failCost,
    baseRate,
    pity,
    pityBonus,
    effectiveRate,
    needsNightmare,
    nightmareCleared,
    gateOk: !needsNightmare || nightmareCleared,
    nextDesc: isMax ? null : tierDescs[tier],
    tierDescs,
  };
}

export function ascendWeaponCore(weapon, materials, rng = Math.random) {
  const w = normalizePlantCore(weapon);
  if (!w) return { ok: false, error: '找不到武器' };
  const info = weaponAscendInfo(w);
  if (info.isMax) return { ok: false, error: '此武器已達五階覺醒最高階' };
  if (!info.gateOk) return { ok: false, error: '五階覺醒需先裝備此武器通關「噩夢」以上難度' };
  const mats = normalizeMaterials(materials);
  if ((mats.lord_essence || 0) < info.cost) {
    return { ok: false, error: '領主精魄不足（需要 ' + info.cost + '）' };
  }
  const roll = rng();
  const success = roll < info.effectiveRate;
  if (success) {
    mats.lord_essence -= info.cost;
    const newTier = w.ascendTier + 1;
    const updated = {
      ...w,
      ascendTier: newTier,
      ascendPity: 0,
      awakened: newTier >= WEAPON_MAX_ASCEND_TIER,
      ascendMigrated: true,
      ascendEssenceSpent: weaponAscendEssenceSpent(w) + info.cost,
    };
    return {
      ok: true,
      success: true,
      prevTier: w.ascendTier,
      newTier,
      prevPity: w.ascendPity,
      newPity: 0,
      roll: +roll.toFixed(4),
      effectiveRate: info.effectiveRate,
      weapon: updated,
      materials: mats,
      cost: { lord_essence: info.cost },
    };
  }
  mats.lord_essence -= info.failCost;
  const newPity = Math.min(10, (w.ascendPity || 0) + 1);
  const updated = {
    ...w,
    ascendPity: newPity,
    ascendMigrated: true,
    ascendEssenceSpent: weaponAscendEssenceSpent(w) + info.failCost,
  };
  return {
    ok: true,
    success: false,
    prevTier: w.ascendTier,
    newTier: w.ascendTier,
    prevPity: w.ascendPity,
    newPity,
    roll: +roll.toFixed(4),
    effectiveRate: info.effectiveRate,
    weapon: updated,
    materials: mats,
    cost: { lord_essence: info.failCost },
  };
}

// ---------------- 當局武器等級（Lv.1~Lv.5）工具 ----------------
export function inMatchWeaponLevelFromExp(exp) {
  const e = Math.max(0, Number(exp) || 0);
  let lv = 1;
  for (let i = 2; i <= INMATCH_WEAPON_MAX_LV; i++) {
    if (e >= INMATCH_WEAPON_EXP_TABLE[i]) lv = i;
  }
  return lv;
}

export function inMatchWeaponNextExp(lv) {
  const l = Math.max(1, Math.min(INMATCH_WEAPON_MAX_LV, Math.round(Number(lv) || 1)));
  if (l >= INMATCH_WEAPON_MAX_LV) return INMATCH_WEAPON_EXP_TABLE[INMATCH_WEAPON_MAX_LV];
  return INMATCH_WEAPON_EXP_TABLE[l + 1] || 540;
}

export function getInMatchWeaponMods(lv) {
  const l = Math.max(1, Math.min(INMATCH_WEAPON_MAX_LV, Math.round(Number(lv) || 1)));
  return INMATCH_WEAPON_BONUSES[l] || INMATCH_WEAPON_BONUSES[1];
}

// ---------------- v20261229s 武器進階與模板冪等遷移 ----------------
// 1. 舊 awakened（曾花 3 領主精魄）→ 換算為 ascendTier=1（值 2 精魄）並退回 1 領主精魄；若原本已有 ascendTier 則取較大值
// 2. 舊 vfxTier（曾花 3 / 9 / 19 精煉微塵）→ 全額退還精煉微塵，vfxTier 歸 0，讓玩家直接拿去刷外觀模板
// 3. 舊 transmogKey（曾花 1 鎖定印記）→ 保留原幻化外觀不破壞，同時退回 1 鎖定印記
export function migrateWeaponAscensionAndTemplates(profile) {
  if (!profile || typeof profile !== 'object') return { changed: false, migratedWeapons: 0, refund: { refine_dust: 0, lord_essence: 0, lock_seal: 0 } };
  const useSnake = 'plant_cores' in profile && !Array.isArray(profile.plantCores);
  const rawList = Array.isArray(profile.plantCores) ? profile.plantCores : (Array.isArray(profile.plant_cores) ? profile.plant_cores : []);
  const cores = normalizePlantCores(rawList);
  const mats = normalizeMaterials(profile.materials);
  const refund = { refine_dust: 0, lord_essence: 0, lock_seal: 0 };
  let changed = false;
  let migratedWeapons = 0;

  const dustSpentFor = (vt) => {
    let s = 0;
    for (let i = 0; i < Math.min(vt, WEAPON_ENHANCE_DUST_COSTS.length); i++) s += WEAPON_ENHANCE_DUST_COSTS[i];
    return s;
  };

  for (let i = 0; i < cores.length; i++) {
    const c = cores[i];
    if (!c || c.ascendMigrated) continue;
    changed = true;
    migratedWeapons++;
    let nextTier = c.ascendTier || 0;
    if (c.awakened && nextTier < 1) {
      // 舊覺醒花費 3 精魄 → 換算 1 階（2 精魄）＋退回 1 精魄
      nextTier = 1;
      mats.lord_essence += 1;
      refund.lord_essence += 1;
    }
    if ((c.vfxTier || 0) > 0) {
      const d = dustSpentFor(c.vfxTier);
      mats.refine_dust += d;
      refund.refine_dust += d;
    }
    if (c.transmogKey) {
      mats.lock_seal += WEAPON_TRANSMOG_COST;
      refund.lock_seal += WEAPON_TRANSMOG_COST;
    }
    cores[i] = {
      ...c,
      ascendTier: nextTier,
      awakened: nextTier >= WEAPON_MAX_ASCEND_TIER,
      vfxTier: 0,
      ascendMigrated: true,
    };
  }

  if (changed) {
    if (useSnake) profile.plant_cores = cores;
    else profile.plantCores = cores;
    profile.materials = mats;
  }
  return { changed, migratedWeapons, refund };
}

// 武器戰鬥有效參數（成長以流暢度、招式範圍、特效與覺醒技為主，不與科技樹重複堆純數值）
export function getWeaponEffectiveStats(weapon) {
  const w = normalizePlantCore(weapon) || createStarterWeapon();
  const def = WEAPON_DEFS[w.weaponKey] || WEAPON_DEFS[STARTER_WEAPON_KEY];
  const rDef = WEAPON_RARITIES[w.rarity] || WEAPON_RARITIES.common;
  const lv = w.level || 1;
  const vfxTier = w.vfxTier || 0;
  const isMythic = w.rarity === 'mythic';
  const isLegendaryPlus = rDef.rank >= 3;
  // 等級主要縮短冷卻（每級 -2.5%，最高 -22.5%）與小幅強化招式倍率（每級 +3%）
  const cdMult = Math.max(0.74, 1 - (lv - 1) * 0.025);
  const skillMult = +(rDef.skillMult * (1 + (lv - 1) * 0.03)).toFixed(3);
  const areaMult = +(1 + vfxTier * 0.10 + (isMythic ? 0.18 : (isLegendaryPlus ? 0.08 : 0))).toFixed(3);
  return {
    weaponKey: def.key,
    appearanceKey: w.transmogKey && WEAPON_DEFS[w.transmogKey] ? w.transmogKey : def.key,
    rarity: w.rarity,
    rarityRank: rDef.rank,
    level: lv,
    vfxTier,
    ascendTier: w.ascendTier || 0,
    vfxLevel: (rDef.vfxLevel || 0) + Math.min(3, w.ascendTier || 0) + (w.awakened ? 1 : 0),
    awakened: !!w.awakened || (w.ascendTier || 0) >= WEAPON_MAX_ASCEND_TIER,
    template: w.template || null,
    isMythic,
    isLegendaryPlus,
    cd: +(def.cd * cdMult).toFixed(3),
    range: +(def.range * (1 + vfxTier * 0.05 + (isMythic ? 0.08 : 0))).toFixed(2),
    baseDmg: Math.round(def.baseDmg * skillMult),
    skillMult,
    areaMult,
  };
}

// ---------------- 魔核鑑定（開出武器植核 / Boss 飾品 / 材料） ----------------
function rollRarity(isPity, rng = Math.random, appraiseChance = 0) {
  const boost = Math.max(0, Math.min(0.20, Number(appraiseChance) || 0));
  const r = rng();
  if (isPity) {
    if (r < 0.12 + boost * 0.35) return 'mythic';
    if (r < 0.42 + boost * 0.70) return 'legendary';
    return 'epic';
  }
  if (r < 0.04 + boost * 0.25) return 'mythic';
  if (r < 0.16 + boost * 0.60) return 'legendary';
  if (r < 0.46 + boost * 0.90) return 'epic';
  return 'rare';
}

export function identifyMagicCore({ coreKey, corePity = 0, rng = Math.random, appraiseChance = 0 }) {
  const def = MAGIC_CORES[coreKey];
  if (!def) return { ok: false, error: '無效的魔核類型' };

  const curPity = normalizeCorePity(corePity);
  const willPity = curPity + 1 >= MAGIC_CORE_PITY_MAX;
  const roll = rng();

  // 10 抽保底：必定開出史詩以上武器植核
  if (willPity || roll < 0.62) {
    const pool = def.weapons && def.weapons.length ? def.weapons : ['demon_cannon'];
    const weaponKey = pool[Math.floor(rng() * pool.length) % pool.length];
    const rarity = rollRarity(willPity, rng, appraiseChance);
    const weapon = createWeaponCore(weaponKey, rarity, rng);
    const hitHigh = rarity === 'epic' || rarity === 'legendary' || rarity === 'mythic';
    return {
      ok: true,
      resultKind: 'plant_core',
      pityTriggered: willPity,
      nextPity: hitHigh ? 0 : Math.min(MAGIC_CORE_PITY_MAX - 1, curPity + 1),
      plantCore: weapon,
      weapon,
    };
  }

  // 8% Boss 3D 塔飾品（純外觀）
  if (roll < 0.70 && BOSS_COSMETICS[def.cosmetic]) {
    return {
      ok: true,
      resultKind: 'boss_cosmetic',
      pityTriggered: false,
      nextPity: Math.min(MAGIC_CORE_PITY_MAX - 1, curPity + 1),
      cosmeticKey: def.cosmetic,
      cosmetic: BOSS_COSMETICS[def.cosmetic],
    };
  }

  // 30% 核心材料包
  const mats = {};
  const mRoll = rng();
  if (mRoll < 0.45) {
    mats.tree_dew = 4 + Math.floor(rng() * 4);
    mats.refine_dust = 1 + Math.floor(rng() * 2);
  } else if (mRoll < 0.80) {
    mats.refine_dust = 3 + Math.floor(rng() * 3);
    mats.tree_dew = 2 + Math.floor(rng() * 3);
  } else if (mRoll < 0.94) {
    mats.lord_essence = 1 + (rng() < 0.35 ? 1 : 0);
    mats.refine_dust = 2;
  } else {
    mats.lock_seal = 1;
    mats.refine_dust = 2;
  }
  return {
    ok: true,
    resultKind: 'materials',
    pityTriggered: false,
    nextPity: Math.min(MAGIC_CORE_PITY_MAX - 1, curPity + 1),
    materials: mats,
  };
}

// ---------------- 相容舊匯出（防禦塔不再套用植核效果） ----------------
export const PLANT_CORE_DEFS = {};
export function plantCoreAceMechanicMult() { return 1; }
export function plantCoreEffectivePower() { return 1; }
export function evaluatePlantCoreBonuses() {
  return { mult: 1, atkMult: 1, speedMult: 1, rangeMult: 1, critAdd: 0, goldMult: 1, activeSynergies: [] };
}
export function createPlantCore(weaponKey, rarity = 'rare', rng = Math.random) {
  return createWeaponCore(weaponKey, rarity, rng);
}
export function upgradePlantCore(weapon, materials) {
  return upgradeWeaponCore(weapon, materials);
}

// 📖 20261229r 圖鑑「武器」分頁文字（集中管理，之後要改文字只要改這裡）
// rightSkill：右鍵專屬技能（已定案，尚未實作；武器進階一階解鎖）
export const WEAPON_CODEX_RIGHT_SKILL_NOTE = '武器進階一階解鎖';
export const WEAPON_CODEX = {
  wooden_stick: { order: 1, raceLabel: '新手', attack: '近戰', role: '新手起始武器，輕敲讓普通怪物頓一下，安全又好上手。', rightSkill: '大力一棒，擊退怪物' },
  demon_cannon: { order: 2, raceLabel: '魔焰', attack: '遠程・手砲', role: '射出魔焰砲彈，命中後小範圍爆炸並灼燒，適合清一小群怪。', rightSkill: '連發 3 顆火焰砲彈' },
  demon_bomb: { order: 3, raceLabel: '魔焰', attack: '投擲', role: '朝準心落點拋出燃燒炸彈，落地爆炸並留下持續燃燒的火焰區。', rightSkill: '一次丟出 3 顆散開的燃燒彈' },
  insect_staff: { order: 4, raceLabel: '蟲群', attack: '召喚', role: '朝準心方向放出召喚光彈，喚出小蟲自動追咬附近的怪物。', rightSkill: '一次召喚一群蟲大軍' },
  insect_crossbow: { order: 5, raceLabel: '蟲群', attack: '遠程・連弩', role: '高射速連發毒弩箭，命中引發小範圍毒爆並使怪物中毒。', rightSkill: '扇形一次射出 5 支毒箭' },
  dragon_sword: { order: 6, raceLabel: '古龍', attack: '近戰・重劍', role: '厚重的大範圍斬擊，適合站在怪群前正面迎擊。', rightSkill: '龍鱗旋風斬，攻擊周圍一圈', chargeNote: '左鍵長按蓄力（約 0.65 秒蓄滿），放開釋放 6.4 格、210° 的龍鱗重斬，傷害最高 +80%。' },
  dragon_shield: { order: 7, raceLabel: '古龍', attack: '防禦・盾擊', role: '舉盾減傷 70%，同時震退並緩速周圍的怪物。', rightSkill: '舉盾衝鋒，撞飛前方的怪' },
  alien_amplifier: { order: 8, raceLabel: '星界', attack: '輔助・增幅', role: '展開光圈，讓附近的防禦塔攻速與傷害提升，並電擊周圍敵人。', rightSkill: '短時間讓附近的塔攻速大增' },
  alien_boomerang: { order: 9, raceLabel: '星界', attack: '遠程・迴力標', role: '朝準心方向擲出光刃，去程與回程各切割一次路徑上的怪物。', rightSkill: '丟出大型光刃，在空中多繞幾圈' },
  sky_bow: { order: 10, raceLabel: '雲翼', attack: '遠程・弓箭', role: '遠距離射箭，蓄力後可貫穿一整排怪物。', rightSkill: '蓄力射出貫穿一整排的巨箭', chargeNote: '左鍵輕點射出穿透 2 隻的風箭；長按蓄力（約 0.65 秒蓄滿）射出更遠的貫穿長箭，傷害最高 +95%。' },
  sky_spear: { order: 11, raceLabel: '雲翼', attack: '近戰・長槍', role: '長距離直線突刺，貫穿前方怪物並附加寒霜緩速。', rightSkill: '往前突進，凍住沿途所有怪' },
};
export const WEAPON_CODEX_CORE_NAMES = { demon: '魔焰魔核', insect: '蟲群魔核', dragon: '古龍魔核', alien: '星界魔核', sky: '雲翼魔核' };

// ⚔️ 20261229r 武器攻擊集中設定：每把武器一份（冷卻、傷害、投射物）。
// 冷卻與基礎傷害以 WEAPON_DEFS 為準（這裡同步引用），投射物參數由伺服器與客戶端共用，之後新增右鍵技能時在同一份設定加 rightSkill 欄位即可。
export const WEAPON_ATTACK_CONFIG = {
  wooden_stick:     { projectile: null },
  demon_cannon:     { projectile: { kind: 'cannon', speed: 30, aim: true, delayHit: true } },
  demon_bomb:       { projectile: { kind: 'bomb', arc: true, aim: true, delayHit: true, flightBase: 0.26, flightPerUnit: 0.048, flightMin: 0.32, flightMax: 0.95, arcBase: 1.6, arcPerUnit: 0.22 } },
  insect_staff:     { projectile: { kind: 'summon', speed: 0, aim: true, visualFlight: 0.22 } },
  insect_crossbow:  { projectile: { kind: 'bolt', speed: 42, aim: true, delayHit: true } },
  dragon_sword:     { projectile: null },
  dragon_shield:    { projectile: null },
  alien_amplifier:  { projectile: null },
  alien_boomerang:  { projectile: { kind: 'boomerang', speed: 23, aim: true, delayHit: true } },
  sky_bow:          { projectile: { kind: 'arrow', speed: 52, aim: true, delayHit: true } },
  sky_spear:        { projectile: null },
};
for (const k of Object.keys(WEAPON_ATTACK_CONFIG)) {
  const d = WEAPON_DEFS[k];
  const ad = WEAPON_ASCEND_DATA[k];
  Object.assign(WEAPON_ATTACK_CONFIG[k], {
    key: k, cd: d.cd, baseDmg: d.baseDmg, range: d.range, chargeable: !!d.chargeable,
    rightSkill: ad ? ad.rightSkill : null,
    ultimate: ad ? ad.t5 : null,
  });
  if (WEAPON_CODEX[k] && ad) {
    WEAPON_CODEX[k].rightSkillCd = ad.rightSkill.cd;
    WEAPON_CODEX[k].rightSkillName = ad.rightSkill.name;
    WEAPON_CODEX[k].ultimateName = ad.t5.name;
    WEAPON_CODEX[k].ultimateDesc = ad.t5.desc;
    WEAPON_CODEX[k].ultimateCd = ad.t5.cd;
  }
}
export function weaponProjectileSpeed(key, fallback = 30) {
  const p = WEAPON_ATTACK_CONFIG[key] && WEAPON_ATTACK_CONFIG[key].projectile;
  return p && p.speed ? p.speed : fallback;
}

// ---------------- 武器分解（伺服器與前端共用同一份計算） ----------------
export const WEAPON_DISMANTLE_REWARDS = {
  rare:      { tree_dew: 3, refine_dust: 1, lord_essence: 0 },
  epic:      { tree_dew: 4, refine_dust: 2, lord_essence: 0 },
  legendary: { tree_dew: 6, refine_dust: 4, lord_essence: 1 },
  mythic:    { tree_dew: 8, refine_dust: 6, lord_essence: 2 },
};
export const WEAPON_DISMANTLE_TEMPLATE_BONUS = { mythic: 1, hidden: 2 };

export function weaponAscendEssenceSpent(w) {
  if (!w) return 0;
  const tier = Math.max(0, Math.min(WEAPON_MAX_ASCEND_TIER, Math.round(Number(w.ascendTier) || 0)));
  let base = 0;
  for (let i = 0; i < tier; i++) base += WEAPON_ASCEND_COSTS[i];
  if (Number.isFinite(w.ascendEssenceSpent) && w.ascendEssenceSpent >= 0) {
    return Math.max(base, Math.floor(w.ascendEssenceSpent));
  }
  // 舊存檔沒有完整花費紀錄：以已成功階數加上目前保底可推得的失敗次數估算
  const pity = Math.max(0, Math.min(10, Math.round(Number(w.ascendPity) || 0)));
  const failCost = tier < WEAPON_MAX_ASCEND_TIER ? Math.max(1, Math.floor(WEAPON_ASCEND_COSTS[tier] / 2)) : 0;
  return base + pity * failCost;
}

export function weaponTemplateDustSpent(w) {
  if (!w) return 0;
  if (Number.isFinite(w.templateDustSpent) && w.templateDustSpent >= 0) return Math.floor(w.templateDustSpent);
  return w.template ? WEAPON_TEMPLATE_ROLL_COSTS.all0 : 0;
}

export function dismantleWeaponValue(raw) {
  const w = normalizePlantCore(raw);
  const empty = { tree_dew: 0, refine_dust: 0, lord_essence: 0 };
  if (!w || w.weaponKey === STARTER_WEAPON_KEY) return { ...empty, essenceRefund: 0, templateBonus: 0 };
  const base = WEAPON_DISMANTLE_REWARDS[w.rarity] || WEAPON_DISMANTLE_REWARDS.rare;
  const essenceRefund = w.ascendTier > 0 ? Math.floor(weaponAscendEssenceSpent(w) / 2) : 0;
  let templateBonus = 0;
  for (const slot of WEAPON_TEMPLATE_SLOTS) {
    const t = w.template && w.template[slot];
    if (t) templateBonus += WEAPON_DISMANTLE_TEMPLATE_BONUS[t.rarity] || 0;
  }
  templateBonus = Math.min(templateBonus, Math.floor(weaponTemplateDustSpent(w) * 2 / 3));
  return {
    tree_dew: base.tree_dew,
    refine_dust: base.refine_dust + templateBonus,
    lord_essence: base.lord_essence + essenceRefund,
    essenceRefund,
    templateBonus,
  };
}

export function sumDismantleValues(weapons) {
  const out = { tree_dew: 0, refine_dust: 0, lord_essence: 0, essenceRefund: 0, templateBonus: 0 };
  for (const w of weapons || []) {
    const v = dismantleWeaponValue(w);
    for (const k of Object.keys(out)) out[k] += v[k];
  }
  return out;
}

function dismantleEquippedId(cores, equippedId) {
  return normalizeEquippedPlantCoreId(equippedId, cores);
}

export function weaponDismantleProtection(w, cores, equippedId) {
  if (!w) return 'invalid';
  const list = Array.isArray(cores) ? cores : [];
  if (w.id === dismantleEquippedId(list, equippedId)) return 'equipped';
  if (w.favorite === true) return 'favorite';
  if (w.weaponKey === STARTER_WEAPON_KEY || w.id === STARTER_WEAPON_ID) return 'starter';
  return '';
}

function dismantleRank(w) {
  if (w && w.rarity === 'hidden') return 5;
  return (WEAPON_RARITIES[w && w.rarity] || WEAPON_RARITIES.common).rank;
}

export function compareDismantleWeapons(a, b) {
  return ((Number(b.ascendTier) || 0) - (Number(a.ascendTier) || 0))
    || (dismantleRank(b) - dismantleRank(a))
    || ((Number(b.level) || 1) - (Number(a.level) || 1));
}

export function duplicateWeaponKeys(cores) {
  const counts = new Map();
  for (const c of cores || []) if (c) counts.set(c.weaponKey, (counts.get(c.weaponKey) || 0) + 1);
  return new Set([...counts].filter(([, n]) => n > 1).map(([k]) => k));
}

export function dismantleNeedsConfirm(w) {
  return !!w && dismantleRank(w) >= 3;
}

export function selectDismantleWeapons(cores, equippedId, mode) {
  const list = Array.isArray(cores) ? cores.filter(Boolean) : [];
  const selectable = (c) => !weaponDismantleProtection(c, list, equippedId);
  if (mode === 'rare') return list.filter((c) => c.rarity === 'rare' && selectable(c)).map((c) => c.id);
  if (mode !== 'duplicates') return [];
  const groups = new Map();
  for (const c of list) {
    if (!groups.has(c.weaponKey)) groups.set(c.weaponKey, []);
    groups.get(c.weaponKey).push(c);
  }
  const keep = new Set();
  for (const group of groups.values()) {
    let best = group[0];
    for (const c of group.slice(1)) if (compareDismantleWeapons(c, best) < 0) best = c;
    keep.add(best.id);
  }
  return list.filter((c) => !keep.has(c.id) && selectable(c)).map((c) => c.id);
}

export function applyWeaponDismantle(meta, ids, confirmed = false) {
  if (!Array.isArray(ids) || ids.length === 0) return { ok: false, error: '請先選擇要分解的武器' };
  if (ids.length > PLANT_CORE_MAX_BAG + 1) return { ok: false, error: '一次分解的武器數量過多' };
  if (ids.some((id) => typeof id !== 'string' || !id || id.length > 48)) return { ok: false, error: '無效的武器資料' };
  if (new Set(ids).size !== ids.length) return { ok: false, error: '分解清單含有重複的武器' };
  const cores = normalizePlantCores(meta.plantCores);
  const eqId = normalizeEquippedPlantCoreId(meta.equippedPlantCoreId, cores);
  const targets = [];
  for (const id of ids) {
    const c = cores.find((x) => x.id === id);
    if (!c) return { ok: false, error: '找不到選取的武器，可能已經分解或上架' };
    const p = weaponDismantleProtection(c, cores, eqId);
    if (p === 'equipped') return { ok: false, error: '「' + c.name + '」正在裝備中，無法分解' };
    if (p === 'favorite') return { ok: false, error: '「' + c.name + '」已收藏，無法分解' };
    if (p) return { ok: false, error: '初始小木棒無法分解' };
    targets.push(c);
  }
  if (targets.some(dismantleNeedsConfirm) && confirmed !== true) {
    return { ok: false, error: '分解傳說以上的武器需要再次確認', needsConfirm: true };
  }
  const sum = sumDismantleValues(targets);
  const rewards = { tree_dew: sum.tree_dew, refine_dust: sum.refine_dust, lord_essence: sum.lord_essence };
  const mats = normalizeMaterials(meta.materials);
  for (const k of Object.keys(rewards)) {
    if (mats[k] + rewards[k] > 99999) return { ok: false, error: CORE_MATERIALS[k].name + '將超過持有上限 99999，請先使用部分材料' };
    mats[k] += rewards[k];
  }
  const removed = new Set(ids);
  meta.plantCores = cores.filter((c) => !removed.has(c.id));
  meta.materials = mats;
  meta.equippedPlantCoreId = eqId;
  return {
    ok: true, removedIds: [...ids], count: ids.length, rewards, materials: { ...mats },
    essenceRefund: sum.essenceRefund, templateBonus: sum.templateBonus,
    weapons: targets.map((c) => ({ id: c.id, weaponKey: c.weaponKey, rarity: c.rarity, name: c.name })),
  };
}
