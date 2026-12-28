// ==================== 🏆 成就、勳章、職業與防禦塔熟練度等級（前後端共用）====================
import { LOADOUT_TOWERS, CLASS_IDS, CLEARABLE_STAGES } from './world.js';

export const MASTERY_MAX_LEVEL = 20;
export const MAX_PINNED_MEDALS = 3;
export const MASTERY_DMG_PER_LEVEL = 0.015; // 每升 1 級 +1.5% 溫和傷害加成（Lv.20 為 +28.5%）

// 累計 EXP 曲線（Lv.1=0, Lv.2=100, Lv.5=640, Lv.10=2610, Lv.20=11400）
export function masteryExpForLevel(level) {
  const lv = Math.max(1, Math.min(MASTERY_MAX_LEVEL, Math.floor(Number(level) || 1)));
  if (lv <= 1) return 0;
  const n = lv - 1;
  return Math.round(n * 80 + n * n * 27);
}

export function masteryLevelFromExp(exp) {
  const e = Math.max(0, Math.floor(Number(exp) || 0));
  let lv = 1;
  for (let i = 2; i <= MASTERY_MAX_LEVEL; i++) {
    if (e >= masteryExpForLevel(i)) lv = i;
    else break;
  }
  return lv;
}

export function masteryProgressInfo(exp) {
  const e = Math.max(0, Math.floor(Number(exp) || 0));
  const level = masteryLevelFromExp(e);
  const curBase = masteryExpForLevel(level);
  const isMax = level >= MASTERY_MAX_LEVEL;
  const nextBase = isMax ? curBase : masteryExpForLevel(level + 1);
  const inLevel = isMax ? 0 : Math.max(0, e - curBase);
  const need = isMax ? 1 : Math.max(1, nextBase - curBase);
  const pct = isMax ? 1 : Math.max(0, Math.min(1, inLevel / need));
  const frameTier = masteryFrameTier(level);
  const dmgBonus = masteryDamageBonus(level);
  return { exp: e, level, isMax, inLevel, need, pct, frameTier, dmgBonus };
}

export function masteryFrameTier(level) {
  const lv = Math.max(1, Math.floor(Number(level) || 1));
  if (lv >= 20) return 'mythic';
  if (lv >= 10) return 'gold';
  if (lv >= 5) return 'silver';
  return 'none';
}

export const MASTERY_FRAME_META = {
  none:   { id: 'none',   name: '標準外框',     color: '#64748b', glow: 'rgba(100,116,139,0.25)' },
  silver: { id: 'silver', name: '銀輝外框',     color: '#cbd5e1', glow: 'rgba(203,213,225,0.55)' },
  gold:   { id: 'gold',   name: '耀金外框',     color: '#fbbf24', glow: 'rgba(251,191,36,0.65)' },
  mythic: { id: 'mythic', name: '神話紫金外框', color: '#e879f9', glow: 'rgba(232,121,249,0.75)' },
};

export function masteryDamageBonus(level) {
  const lv = Math.max(1, Math.min(MASTERY_MAX_LEVEL, Math.floor(Number(level) || 1)));
  return +((lv - 1) * MASTERY_DMG_PER_LEVEL).toFixed(4);
}

// ==================== 🏅 勳章定義（全數採用 Win10 安全 Emoji）====================
export const MEDAL_RARITIES = {
  rare:      { name: '精良', color: '#38bdf8' },
  epic:      { name: '史詩', color: '#c084fc' },
  legendary: { name: '傳說', color: '#fbbf24' },
  mythic:    { name: '神話', color: '#fb7185' },
};

export const MEDALS = {
  medal_first_blood: { id: 'medal_first_blood', icon: '⚔️', name: '初戰鋒芒',   rarity: 'rare',      desc: '達成成就「初試啼聲」解鎖', source: 'achievement' },
  medal_slayer_1k:   { id: 'medal_slayer_1k',   icon: '💀', name: '千斬指揮官', rarity: 'epic',      desc: '達成成就「千斬指揮官」解鎖', source: 'achievement' },
  medal_boss_hunter: { id: 'medal_boss_hunter', icon: '👑', name: '狩王之證',   rarity: 'epic',      desc: '達成成就「首領終結者」解鎖', source: 'achievement' },
  medal_architect:   { id: 'medal_architect',   icon: '🏰', name: '鋼鐵建築師', rarity: 'epic',      desc: '達成成就「鋼鐵要塞大師」解鎖', source: 'achievement' },
  medal_endless_25:  { id: 'medal_endless_25',  icon: '🌊', name: '無盡行者',   rarity: 'legendary', desc: '達成成就「無盡傳奇」解鎖', source: 'achievement' },
  medal_clear_first: { id: 'medal_clear_first', icon: '🚩', name: '遠征先驅',   rarity: 'rare',      desc: '達成成就「破曉遠征」解鎖', source: 'achievement' },
  medal_clear_all:   { id: 'medal_clear_all',   icon: '🏆', name: '群島霸主',   rarity: 'mythic',    desc: '達成成就「全圖制霸」解鎖', source: 'achievement' },
  medal_ruins:       { id: 'medal_ruins',       icon: '🗿', name: '遺跡守門者', rarity: 'epic',      desc: '通關「雙路古代遺跡」解鎖', source: 'stage' },
  medal_storm:       { id: 'medal_storm',       icon: '⚡', name: '雷暴馭電者', rarity: 'epic',      desc: '通關「雷暴磁能城」解鎖', source: 'stage' },
  medal_graveyard:   { id: 'medal_graveyard',   icon: '🕯️', name: '提燈守墓人', rarity: 'epic',      desc: '通關「暗影墓園」解鎖', source: 'stage' },
  medal_gacha_king:  { id: 'medal_gacha_king',  icon: '🎁', name: '歐皇開箱王', rarity: 'legendary', desc: '達成成就「歐皇開箱王」解鎖', source: 'achievement' },
  medal_fashion:     { id: 'medal_fashion',     icon: '✨', name: '立體時尚星', rarity: 'rare',      desc: '達成成就「3D 時尚達人」解鎖', source: 'achievement' },
  medal_mutator:     { id: 'medal_mutator',     icon: '🎲', name: '應變大師',   rarity: 'epic',      desc: '達成隱藏成就「隨機應變者」解鎖', source: 'hidden' },
  medal_mythic:      { id: 'medal_mythic',      icon: '🌟', name: '神話眷顧',   rarity: 'mythic',    desc: '達成隱藏成就「神話降臨」解鎖', source: 'hidden' },
  medal_mastery_5:   { id: 'medal_mastery_5',   icon: '🥈', name: '銀輝專精',   rarity: 'rare',      desc: '任一職業或防禦塔熟練度達 Lv.5', source: 'mastery' },
  medal_mastery_10:  { id: 'medal_mastery_10',  icon: '🥇', name: '耀金大師',   rarity: 'legendary', desc: '任一職業或防禦塔熟練度達 Lv.10', source: 'mastery' },
  medal_mastery_20:  { id: 'medal_mastery_20',  icon: '💎', name: '神話宗師',   rarity: 'mythic',    desc: '任一職業或防禦塔熟練度達 Lv.20', source: 'mastery' },
};
export const MEDAL_IDS = Object.keys(MEDALS);

// ==================== 🏆 22 項成就定義 ====================
export const ACHIEVEMENTS = [
  // 戰鬥與生涯（8）
  { id: 'first_blood',    cat: 'combat', icon: '⚔️', name: '初試啼聲',     desc: '累計擊殺 10 隻怪物',                  target: 10,   rewardDia: 10,  medal: 'medal_first_blood', progress: (s) => s.careerStats.totalKills },
  { id: 'slayer_100',     cat: 'combat', icon: '🗡️', name: '島嶼清道夫',   desc: '累計擊殺 100 隻怪物',                 target: 100,  rewardDia: 20,  medal: null,                progress: (s) => s.careerStats.totalKills },
  { id: 'slayer_1000',    cat: 'combat', icon: '💀', name: '千斬指揮官',   desc: '累計擊殺 1,000 隻怪物',               target: 1000, rewardDia: 50,  medal: 'medal_slayer_1k',   progress: (s) => s.careerStats.totalKills },
  { id: 'boss_hunter',    cat: 'combat', icon: '👑', name: '首領終結者',   desc: '累計擊殺 5 隻 Boss',                  target: 5,    rewardDia: 35,  medal: 'medal_boss_hunter', progress: (s) => s.careerStats.bossKills },
  { id: 'builder_25',     cat: 'combat', icon: '🔨', name: '防線建築師',   desc: '累計建造 25 座防禦塔',                target: 25,   rewardDia: 20,  medal: null,                progress: (s) => s.careerStats.towersBuilt },
  { id: 'builder_200',    cat: 'combat', icon: '🏰', name: '鋼鐵要塞大師', desc: '累計建造 200 座防禦塔',               target: 200,  rewardDia: 45,  medal: 'medal_architect',   progress: (s) => s.careerStats.towersBuilt },
  { id: 'endless_10',     cat: 'combat', icon: '🌊', name: '無盡先鋒',     desc: '無盡模式最高波次達到第 10 波',        target: 10,   rewardDia: 30,  medal: null,                progress: (s) => s.bestWave },
  { id: 'endless_25',     cat: 'combat', icon: '🌌', name: '無盡傳奇',     desc: '無盡模式最高波次達到第 25 波',        target: 25,   rewardDia: 80,  medal: 'medal_endless_25',  progress: (s) => s.bestWave },
  // 關卡與專精（6）
  { id: 'clear_first',    cat: 'stage',  icon: '🚩', name: '破曉遠征',     desc: '首次通關任一主題關卡',                target: 1,    rewardDia: 20,  medal: 'medal_clear_first', progress: (s) => s.clearedStages.length },
  { id: 'clear_5',        cat: 'stage',  icon: '🗺️', name: '群島征服者',   desc: '通關 5 張不同主題關卡',               target: 5,    rewardDia: 50,  medal: null,                progress: (s) => s.clearedStages.length },
  { id: 'clear_all',      cat: 'stage',  icon: '🏆', name: '全圖制霸',     desc: '通關全部 9 張主題關卡',               target: CLEARABLE_STAGES.length, rewardDia: 120, medal: 'medal_clear_all', progress: (s) => s.clearedStages.length },
  { id: 'clear_ruins',    cat: 'stage',  icon: '🗿', name: '遺跡閘門師',   desc: '成功通關「雙路古代遺跡」',            target: 1,    rewardDia: 35,  medal: 'medal_ruins',       progress: (s) => s.clearedStages.includes('ruins') ? 1 : 0 },
  { id: 'clear_storm',    cat: 'stage',  icon: '⚡', name: '雷暴馭電者',   desc: '成功通關「雷暴磁能城」',              target: 1,    rewardDia: 35,  medal: 'medal_storm',       progress: (s) => s.clearedStages.includes('storm') ? 1 : 0 },
  { id: 'clear_graveyard',cat: 'stage',  icon: '🕯️', name: '提燈守墓人',   desc: '成功通關「暗影墓園」',                target: 1,    rewardDia: 35,  medal: 'medal_graveyard',   progress: (s) => s.clearedStages.includes('graveyard') ? 1 : 0 },
  // 收藏與轉蛋（4）
  { id: 'gacha_5',        cat: 'collect',icon: '🎰', name: '轉蛋新手',     desc: '累計開啟 5 次寶箱轉蛋',               target: 5,    rewardDia: 20,  medal: null,                progress: (s) => s.careerStats.gachaOpens },
  { id: 'gacha_30',       cat: 'collect',icon: '🎁', name: '歐皇開箱王',   desc: '累計開啟 30 次寶箱轉蛋',              target: 30,   rewardDia: 60,  medal: 'medal_gacha_king',  progress: (s) => s.careerStats.gachaOpens },
  { id: 'skin_collector', cat: 'collect',icon: '✨', name: '3D 時尚達人',  desc: '擁有 3 款以上立體角色造型',           target: 3,    rewardDia: 30,  medal: 'medal_fashion',     progress: (s) => s.ownedSkinsCount },
  { id: 'gear_collector', cat: 'collect',icon: '⚙️', name: '軍械庫收藏家', desc: '累計收集 15 件防禦塔裝備',            target: 15,   rewardDia: 25,  medal: null,                progress: (s) => Math.max(s.careerStats.gearsCollected, s.gearBagCount) },
  // 熟練與隱藏挑戰（4）
  { id: 'mastery_lv5',    cat: 'mastery',icon: '🥈', name: '專精啟蒙',     desc: '任一職業或防禦塔熟練度達到 Lv.5',     target: 5,    rewardDia: 25,  medal: 'medal_mastery_5',   progress: (s) => s.maxMasteryLevel },
  { id: 'mastery_lv10',   cat: 'mastery',icon: '🥇', name: '大師之道',     desc: '任一職業或防禦塔熟練度達到 Lv.10',    target: 10,   rewardDia: 60,  medal: 'medal_mastery_10',  progress: (s) => s.maxMasteryLevel },
  { id: 'mutator_clear',  cat: 'hidden', icon: '🎲', name: '隨機應變者',   desc: '在觸發突發隨機事件或擊破金礦／黃金怪的對局中通關', target: 1, rewardDia: 40, medal: 'medal_mutator', hidden: true, progress: (s) => s.careerStats.mutatorClears },
  { id: 'mythic_pull',    cat: 'hidden', icon: '🌟', name: '神話降臨',     desc: '獲得任一件「神話」稀有度防禦塔裝備',  target: 1,    rewardDia: 60,  medal: 'medal_mythic',      hidden: true, progress: (s) => s.careerStats.mythicFound },
];

export const ACHIEVEMENT_MAP = Object.fromEntries(ACHIEVEMENTS.map((a) => [a.id, a]));

// ==================== 正規化與相容舊存檔 ====================
export function normalizeCareerStats(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const num = (v) => Math.max(0, Math.floor(Number(v) || 0));
  return {
    totalKills: num(r.totalKills),
    bossKills: num(r.bossKills),
    towersBuilt: num(r.towersBuilt),
    gachaOpens: num(r.gachaOpens),
    gearsCollected: num(r.gearsCollected),
    mutatorClears: num(r.mutatorClears),
    mythicFound: num(r.mythicFound),
    wavesCleared: num(r.wavesCleared),
    gamesCleared: num(r.gamesCleared),
  };
}

export function normalizeMastery(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const classes = {};
  const rawC = r.classes && typeof r.classes === 'object' ? r.classes : {};
  for (const cid of CLASS_IDS) classes[cid] = Math.max(0, Math.floor(Number(rawC[cid]) || 0));
  const towers = {};
  const rawT = r.towers && typeof r.towers === 'object' ? r.towers : {};
  for (const tk of LOADOUT_TOWERS) towers[tk] = Math.max(0, Math.floor(Number(rawT[tk]) || 0));
  return { classes, towers };
}

export function maxMasteryLevelOf(mastery) {
  const m = normalizeMastery(mastery);
  let mx = 1;
  for (const cid of CLASS_IDS) mx = Math.max(mx, masteryLevelFromExp(m.classes[cid]));
  for (const tk of LOADOUT_TOWERS) mx = Math.max(mx, masteryLevelFromExp(m.towers[tk]));
  return mx;
}

export function normalizeAchievements(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const out = {};
  for (const a of ACHIEVEMENTS) {
    if (r[a.id]) {
      out[a.id] = typeof r[a.id] === 'number' ? r[a.id] : Date.now();
    }
  }
  return out;
}

// 依據成就與熟練度計算已解鎖的所有勳章
export function computeUnlockedMedals(achievements, mastery) {
  const ach = normalizeAchievements(achievements);
  const set = new Set();
  for (const a of ACHIEVEMENTS) {
    if (ach[a.id] && a.medal && MEDALS[a.medal]) set.add(a.medal);
  }
  const mx = maxMasteryLevelOf(mastery);
  if (mx >= 5) set.add('medal_mastery_5');
  if (mx >= 10) set.add('medal_mastery_10');
  if (mx >= 20) set.add('medal_mastery_20');
  return [...set];
}

export function normalizePinnedMedals(raw, unlockedMedals = null) {
  const arr = Array.isArray(raw) ? raw : [];
  const allow = unlockedMedals ? new Set(unlockedMedals) : null;
  const out = [];
  for (const id of arr) {
    const s = String(id || '');
    if (!MEDALS[s]) continue;
    if (allow && !allow.has(s)) continue;
    if (!out.includes(s)) out.push(s);
    if (out.length >= MAX_PINNED_MEDALS) break;
  }
  return out;
}

export function buildEvalContext(src) {
  const careerStats = normalizeCareerStats(src.careerStats);
  const mastery = normalizeMastery(src.mastery);
  const clearedStages = Array.isArray(src.clearedStages) ? src.clearedStages : [];
  const ownedSkins = Array.isArray(src.ownedSkins) ? src.ownedSkins : ['default'];
  const gearBag = Array.isArray(src.towerGearBag) ? src.towerGearBag : [];
  const hasMythicInBag = gearBag.some((g) => g && g.rarity === 'mythic');
  if (hasMythicInBag && careerStats.mythicFound < 1) careerStats.mythicFound = 1;
  // 若舊存檔 bestKills > totalKills，補齊 careerStats.totalKills
  const bestKills = Math.max(0, Math.floor(Number(src.bestKills) || 0));
  if (bestKills > careerStats.totalKills) careerStats.totalKills = bestKills;
  return {
    careerStats,
    mastery,
    bestWave: Math.max(0, Math.floor(Number(src.bestWave) || 0)),
    clearedStages,
    ownedSkinsCount: ownedSkins.length,
    gearBagCount: gearBag.length,
    maxMasteryLevel: maxMasteryLevelOf(mastery),
  };
}

// 檢查新解鎖成就：回傳 { newlyUnlocked, diamondGain, newMedals, achievements, unlockedMedals }
export function evaluateAchievements(src) {
  const ctx = buildEvalContext(src);
  const achievements = normalizeAchievements(src.achievements);
  const prevMedals = new Set(computeUnlockedMedals(achievements, ctx.mastery));
  const newlyUnlocked = [];
  let diamondGain = 0;
  const now = Date.now();

  for (const a of ACHIEVEMENTS) {
    if (achievements[a.id]) continue;
    const val = Number(a.progress(ctx)) || 0;
    if (val >= a.target) {
      achievements[a.id] = now;
      diamondGain += a.rewardDia || 0;
      newlyUnlocked.push({
        id: a.id,
        icon: a.icon,
        name: a.name,
        desc: a.desc,
        rewardDia: a.rewardDia || 0,
        medal: a.medal || null,
        hidden: !!a.hidden,
      });
    }
  }
  const unlockedMedals = computeUnlockedMedals(achievements, ctx.mastery);
  const newMedals = unlockedMedals.filter((m) => !prevMedals.has(m));
  return { newlyUnlocked, diamondGain, newMedals, achievements, unlockedMedals, careerStats: ctx.careerStats };
}

// ==================== ⭐ 玩家角色等級（Lv.1～50）＋ 🗼 防禦塔場外等級（Lv.1～20）====================
// 純戰鬥累積 EXP，不能用鑽石購買。
export const PLAYER_MAX_LEVEL = 50;
export const PLAYER_HP_PER_LEVEL = 4;
export const PLAYER_DMG_PER_LEVEL = 0.015;
export const PLAYER_SPEED_PER_LEVEL = 0.004;
export const PLAYER_EXP_GAIN = { kill: 8, bossKill: 60, wave: 25, endlessWave: 35, clear: 120 };

// 累計 EXP：到達 Lv.L 所需 = 100(L-1) + 10(L-1)(L-2)  → Lv2=100, Lv3=220, Lv5=520, Lv10=1620, Lv20=5320, Lv50=28420
export function playerExpForLevel(level) {
  const lv = Math.max(1, Math.min(PLAYER_MAX_LEVEL, Math.floor(Number(level) || 1)));
  const n = lv - 1;
  return 100 * n + 10 * n * (n - 1);
}
export function playerLevelFromExp(exp) {
  const e = Math.max(0, Math.floor(Number(exp) || 0));
  let lv = 1;
  for (let i = 2; i <= PLAYER_MAX_LEVEL; i++) { if (e >= playerExpForLevel(i)) lv = i; else break; }
  return lv;
}
// 每 5 級里程碑鑽石：Lv.5=15、Lv.10=25 … Lv.50=105
export function playerMilestoneReward(lv) {
  const l = Math.floor(Number(lv) || 0);
  if (l < 5 || l > PLAYER_MAX_LEVEL || l % 5 !== 0) return 0;
  return 15 + (l / 5 - 1) * 10;
}
export function playerLevelInfo(exp) {
  const e = Math.max(0, Math.floor(Number(exp) || 0));
  const level = playerLevelFromExp(e);
  const curBase = playerExpForLevel(level);
  const maxLevel = level >= PLAYER_MAX_LEVEL;
  const nextBase = maxLevel ? curBase : playerExpForLevel(level + 1);
  const curExp = maxLevel ? 0 : Math.max(0, e - curBase);
  const nextExp = maxLevel ? 0 : Math.max(1, nextBase - curBase);
  const pct = maxLevel ? 1 : Math.max(0, Math.min(1, curExp / nextExp));
  let nextMilestone = null;
  for (let l = 5; l <= PLAYER_MAX_LEVEL; l += 5) if (l > level) { nextMilestone = { level: l, diamonds: playerMilestoneReward(l) }; break; }
  return {
    level, exp: e, curExp, nextExp, pct, maxLevel,
    hpBonus: (level - 1) * PLAYER_HP_PER_LEVEL,
    dmgMult: +((level - 1) * PLAYER_DMG_PER_LEVEL).toFixed(4),
    speedBonus: +((level - 1) * PLAYER_SPEED_PER_LEVEL).toFixed(4),
    nextMilestone,
  };
}
export function normalizePlayerExp(v) { return Math.max(0, Math.floor(Number(v) || 0)); }
export function normalizeClaimedMilestones(raw) {
  const arr = Array.isArray(raw) ? raw : [];
  const out = [];
  for (const v of arr) { const n = Math.floor(Number(v) || 0); if (n >= 5 && n <= PLAYER_MAX_LEVEL && n % 5 === 0 && !out.includes(n)) out.push(n); }
  return out.sort((a, b) => a - b);
}

export const TOWER_META_MAX_LEVEL = 20;
export const TOWER_TECH_POINT_CAP = 8; // 方案 A：每座防禦塔天賦點上限 8 點（11 點總槽位，促使流派取捨）
export const TOWER_META_BONUS_PER_LEVEL = 0.015;
export const TOWER_META_EXP_GAIN = { build: 15, kill: 10, bossKill: 60, wave: 20, clear: 80 };
// 累計 EXP：到達 Lv.L 所需 = 120(L-1) + 25(L-1)(L-2) → Lv2=120, Lv3=290, Lv5=780, Lv10=2880, Lv20=10830
export function towerMetaExpForLevel(level) {
  const lv = Math.max(1, Math.min(TOWER_META_MAX_LEVEL, Math.floor(Number(level) || 1)));
  const n = lv - 1;
  return 120 * n + 25 * n * (n - 1);
}
export function towerMetaLevelFromExp(exp) {
  const e = Math.max(0, Math.floor(Number(exp) || 0));
  let lv = 1;
  for (let i = 2; i <= TOWER_META_MAX_LEVEL; i++) { if (e >= towerMetaExpForLevel(i)) lv = i; else break; }
  return lv;
}
export function towerMetaSpentPoints(techNodes) {
  if (!techNodes || typeof techNodes !== 'object') return 0;
  let s = 0;
  for (const v of Object.values(techNodes)) s += Math.max(0, Math.floor(Number(v) || 0));
  return s;
}
export function towerMetaInfo(exp, spentPoints = 0) {
  const e = Math.max(0, Math.floor(Number(exp) || 0));
  const level = towerMetaLevelFromExp(e);
  const curBase = towerMetaExpForLevel(level);
  const maxLevel = level >= TOWER_META_MAX_LEVEL;
  const nextBase = maxLevel ? curBase : towerMetaExpForLevel(level + 1);
  const curExp = maxLevel ? 0 : Math.max(0, e - curBase);
  const nextExp = maxLevel ? 0 : Math.max(1, nextBase - curBase);
  const pct = maxLevel ? 1 : Math.max(0, Math.min(1, curExp / nextExp));
  const totalTechPoints = Math.min(TOWER_TECH_POINT_CAP, Math.max(0, level - 1));
  const spent = Math.max(0, Math.floor(Number(spentPoints) || 0));
  const bonus = +((level - 1) * TOWER_META_BONUS_PER_LEVEL).toFixed(4);
  return {
    level, exp: e, curExp, nextExp, pct, maxLevel,
    totalTechPoints, spentTechPoints: spent, capTechPoints: TOWER_TECH_POINT_CAP,
    availableTechPoints: Math.max(0, totalTechPoints - spent),
    dmgMult: bonus, economyMult: bonus,
  };
}
// 相容舊存檔：還沒有 towerMeta 的塔，直接承接既有 mastery.towers 經驗
export function normalizeTowerMeta(raw, mastery = null) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const mT = mastery && typeof mastery === 'object' && mastery.towers && typeof mastery.towers === 'object' ? mastery.towers : null;
  const out = {};
  for (const tk of LOADOUT_TOWERS) {
    const e = r[tk];
    if (e && typeof e === 'object') {
      const nodes = {};
      if (e.techNodes && typeof e.techNodes === 'object') for (const [k, v] of Object.entries(e.techNodes)) { const n = Math.floor(Number(v) || 0); if (n > 0) nodes[k] = n; }
      const spentMaterials = {};
      if (e.spentMaterials && typeof e.spentMaterials === 'object') {
        for (const mk of ['tree_dew', 'refine_dust', 'lord_essence']) {
          const mv = Math.max(0, Math.floor(Number(e.spentMaterials[mk]) || 0));
          if (mv > 0) spentMaterials[mk] = mv;
        }
      }
      out[tk] = { exp: Math.max(0, Math.floor(Number(e.exp) || 0)), techNodes: nodes, spentMaterials };
    } else if (typeof e === 'number') {
      out[tk] = { exp: Math.max(0, Math.floor(e)), techNodes: {}, spentMaterials: {} };
    } else {
      out[tk] = { exp: mT ? Math.max(0, Math.floor(Number(mT[tk]) || 0)) : 0, techNodes: {}, spentMaterials: {} };
    }
  }
  return out;
}
