// 📖 圖鑑：防禦塔與怪物介紹（含各地區專屬怪物，內容取自 shared/world.js 與 server.js）
import { icon } from '/icons.js';
import {
  TOWER_DEFS, LOADOUT_TOWERS, TOWER_BRANCHES, TOWER_BRANCH_LEVEL, TOWER_COMBOS, getCombosForTower,
  TOWER_EXCLUSIVE_TEMPLATES, TOWER_EXCLUSIVE_SET_EFFECTS, TOWER_EXCLUSIVE_SET_VARIANTS, EXCLUSIVE_PAIR_SYNERGIES, GEAR_TEMPLATES, GEAR_TRAIT_DESC, TOWER_UNLOCK_STAGE, STAGE_SHORT_NAMES, TEST_UNLOCK_ALL_TOWERS_AND_BRANCHES,
  TOWER_NO_ANTI_AIR, BOSS_DEFS, BOSS_AFFIXES, STAGES,
} from '/shared/world.js';
import { NEW_MOB_TYPES, NEW_MOB_CODEX, SPAWNER_TYPES } from '/shared/new-mobs.js';

// 伺服器 server.js MOB_TYPES 的完整數值
const MOBS = [
  { kind: 'slime', name: '史萊姆', group: 'base', region: '全地區', regionColor: '#a78bfa', flying: false, hp: 30, speed: 2.2, gold: 6, coreDmg: 1,
    trait: '最常見的基礎怪物，血量與速度都普通。第 1 波就會出現。' },
  { kind: 'goblin', name: '哥布林', group: 'base', region: '全地區', regionColor: '#4ade80', flying: false, hp: 22, speed: 3.8, gold: 7, coreDmg: 1,
    trait: '血量較低，但移動速度快，容易突破防線。第 2 波起混入隊伍；虛空召喚師也會召喚牠們。' },
  { kind: 'golem', name: '魔像', group: 'base', region: '全地區', regionColor: '#94a3b8', flying: false, hp: 110, speed: 1.3, gold: 18, coreDmg: 3,
    trait: '體型龐大的坦克怪，血量高、移動慢。突破核心時造成 3 點傷害。第 3 波起出現。' },
  { kind: 'sky_drone', name: '天空無人機', group: 'base', region: '☁️ 浮空群島', regionColor: '#38bdf8', flying: true, hp: 42, speed: 3.0, gold: 14, coreDmg: 1,
    trait: '飛行怪，會直接飛向核心，不受地板迷宮影響。出現在浮空群島・空戰關卡。' },
  { kind: 'wyvern', name: '翼龍', group: 'base', region: '☁️ 浮空群島', regionColor: '#e879f9', flying: true, hp: 105, speed: 2.35, gold: 26, coreDmg: 2,
    trait: '較強的飛行怪，血量高，突破核心時造成 2 點傷害。出現在浮空群島・空戰關卡第 3 波之後。' },
  // 地區專屬怪物
  { kind: 'thorn_boar', name: '荊棘野豬', group: 'regional', region: '🌿 平原・峽谷', regionColor: '#84cc16', flying: false, hp: 42, speed: 2.6, gold: 12, coreDmg: 2, armor: 0.12,
    trait: '平原與峽谷常見的帶刺蠻獸，外皮堅硬可減少 12% 傷害，推進速度穩健，適合用減速或標記破防。',
    skills: ['荊棘硬皮：受到傷害減少 12%（處於減速／凍結／標記狀態時減傷減半）。'] },
  { kind: 'wind_sprite', name: '疾風精靈', group: 'regional', region: '🌿 平原・浮空', regionColor: '#2dd4bf', flying: false, hp: 22, speed: 4.1, gold: 11, coreDmg: 1,
    trait: '乘風低空疾行的靈體，是地面怪物中速度最快的單位！血量偏低，容易漏怪，建議配冰塔或機槍塔攔截。',
    skills: ['疾風步：極高移動速度（4.1），低空飄浮但仍屬於地面目標（地刺與士兵塔皆可攔截）。'] },
  { kind: 'frost_wolf', name: '霜牙冰狼', group: 'regional', region: '❄️ 冰原・無盡', regionColor: '#38bdf8', flying: false, hp: 34, speed: 3.3, gold: 13, coreDmg: 1, slowResist: 0.4,
    trait: '極地雪原的成群獵手，速度快且天生具備 40% 減速抗性，冰霜塔對牠的緩速效果會打折。',
    skills: ['抗寒毛皮：減速抗性 40%（被減速時仍保有較高跑速），但依然可以被完全凍結。'] },
  { kind: 'ice_titan', name: '寒冰巨靈', group: 'regional', region: '❄️ 冰原・無盡', regionColor: '#7dd3fc', flying: false, hp: 82, speed: 1.35, gold: 22, coreDmg: 3, shieldPct: 0.3, slowResist: 0.3,
    trait: '冰原重裝巨人，進場即附帶 30% 最大血量的寒冰護盾，並有 30% 減速抗性，需集中火力先擊破護盾。',
    skills: ['永凍護盾：出生自帶 30% 血量護盾，先吸收傷害後才扣血。', '寒體抗性：減速抗性 30%，突破核心造成 3 點傷害。'] },
  { kind: 'magma_imp', name: '熔岩小鬼', group: 'regional', region: '🔥 地獄・無盡', regionColor: '#fb923c', flying: false, hp: 28, speed: 3.6, gold: 12, coreDmg: 1, burnImmune: true,
    trait: '地獄熔岩中誕生的敏捷惡魔，高速衝鋒且完全免疫燃燒持續傷害，用火焰噴射塔難以靠灼燒清場。',
    skills: ['焰體免疫：完全免疫燃燒（Burn）持續傷害；建議改用寒冰、雷電或加農砲克制。'] },
  { kind: 'obsidian_knight', name: '黑曜石騎士', group: 'regional', region: '🔥 地獄・峽谷', regionColor: '#f87171', flying: false, hp: 90, speed: 1.4, gold: 26, coreDmg: 3, armor: 0.2, burnImmune: true,
    trait: '身披黑曜石重甲的煉獄先鋒，血量雄厚、20% 減傷且免疫燃燒！搭配冰塔減速或狙擊／光環標記可削弱其護甲。',
    skills: ['黑曜重甲：常駐 20% 傷害減免（陷入減速／凍結／標記時減傷降至 10%）。', '焰體免疫：完全免疫燃燒傷害，是地獄關卡的高壓前排重裝單位。'] },
  { kind: 'void_wisp', name: '虛空幽魂', group: 'regional', region: '🌌 地獄・浮空・無盡', regionColor: '#c084fc', flying: true, hp: 44, speed: 2.8, gold: 18, coreDmg: 2, shieldPct: 0.25,
    trait: '漂浮在半空的虛空能量體，無視地面迷宮直飛核心，且進場自帶 25% 虛空護盾，是後期最棘手的空中威脅之一。',
    skills: ['飛行：直接飛向核心，地刺與士兵塔無法攻擊。', '虛空護盾：出生自帶 25% 血量護盾，推薦以天空砲、狙擊塔或雷電塔擊落。'] },
];

// ☁️🔥 天空怪物塔／熔岩煉獄塔新怪物（20 種＋熔岩史萊姆分裂出的小型熔岩渣）
const NEW_MOBS = NEW_MOB_CODEX.map((c) => {
  const t = NEW_MOB_TYPES[c.kind];
  const sp = SPAWNER_TYPES[t.faction];
  return { kind: c.kind, name: t.name, group: t.faction, region: sp.icon + ' ' + sp.name, regionColor: sp.color, flying: false,
    hover: t.faction === 'sky', boss: !!t.boss, hp: t.boss ? 'Boss 級' : t.hp, speed: t.speed, gold: t.boss ? 'Boss 級' : t.gold, coreDmg: t.coreDmg,
    armor: t.armor || 0, shieldPct: t.shieldPct || 0, burnImmune: !!t.burnImmune, trait: c.trait, skills: c.skills };
});
MOBS.push(...NEW_MOBS);

const BOSSES = {
  boss_lava: { hp: '—', skills: [
    '熔岩震地：約每 7 秒發動一次，對半徑 7 格內的玩家造成 18 點傷害並擊退。',
    '同時讓半徑 8 格內的防禦塔癱瘓 3 秒（光環輔助塔「守護力場」可減半）。',
  ] },
  boss_frost: { skills: [
    '寒霜光環：半徑 8.5 格內的防禦塔冷卻變慢 45%，範圍內玩家移動速度 -25%。',
    '半血護盾：血量降到 50% 時，獲得最大血量 30% 的護盾（每隻只觸發一次）。',
  ] },
  boss_void: { skills: [
    '虛空裂隙：約每 6.5 秒召喚 3 隻哥布林，召喚出的哥布林移動速度 +25%。',
  ] },
};

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pct = (v) => Math.round(v * 100) + '%';

// ---------- 怪物外觀：與遊戲內 3D 模型一致配色的方塊 SVG ----------
function mobSvg(kind) {
  const r = (x, y, w, h, c) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + c + '" stroke="#141a26" stroke-width="1.5"/>';
  let b = '';
  if (kind === 'slime') {
    b = r(18, 40, 64, 42, '#d946ef') + r(30, 22, 40, 20, '#e879f9') + r(36, 48, 28, 22, '#f5d0fe') + r(34, 52, 8, 11, '#111') + r(58, 52, 8, 11, '#111');
  } else if (kind === 'goblin') {
    b = r(30, 44, 40, 34, '#8b5a2b') + r(33, 20, 34, 26, '#6aa84f') + r(34, 6, 7, 16, '#6aa84f') + r(59, 6, 7, 16, '#6aa84f')
      + r(40, 28, 6, 6, '#ff3333') + r(54, 28, 6, 6, '#ff3333') + r(22, 48, 9, 22, '#6aa84f') + r(69, 48, 9, 22, '#6aa84f')
      + r(34, 78, 13, 16, '#4a3520') + r(53, 78, 13, 16, '#4a3520') + '<rect x="70" y="50" width="24" height="5" fill="#cbd5e1" stroke="#141a26" stroke-width="1.2" transform="rotate(-30 70 50)"/>';
  } else if (kind === 'golem') {
    b = r(28, 36, 44, 38, '#7d7f85') + r(35, 14, 30, 22, '#8d8f96') + r(41, 21, 5, 5, '#ff7043') + r(54, 21, 5, 5, '#ff7043')
      + r(13, 38, 14, 34, '#6b6d73') + r(73, 38, 14, 34, '#6b6d73') + r(32, 74, 15, 20, '#5f6167') + r(53, 74, 15, 20, '#5f6167')
      + r(44, 48, 12, 12, '#4fc3f7');
  } else if (kind === 'sky_drone') {
    b = '<polygon points="4,40 36,48 36,60 4,56" fill="#bae6fd" stroke="#141a26" stroke-width="1.5"/><polygon points="96,40 64,48 64,60 96,56" fill="#bae6fd" stroke="#141a26" stroke-width="1.5"/>'
      + r(34, 38, 32, 24, '#0ea5e9') + r(44, 44, 12, 10, '#fef08a');
  } else if (kind === 'wyvern') {
    b = '<polygon points="2,30 40,44 40,62 2,58" fill="#e879f9" stroke="#141a26" stroke-width="1.5"/><polygon points="98,30 60,44 60,62 98,58" fill="#e879f9" stroke="#141a26" stroke-width="1.5"/>'
      + r(36, 40, 30, 26, '#9333ea') + r(58, 26, 24, 20, '#c026d3') + r(40, 66, 12, 22, '#6b21a8')
      + r(64, 31, 5, 5, '#facc15') + r(74, 31, 5, 5, '#facc15');
  } else if (kind === 'thorn_boar') {
    b = r(16, 44, 68, 32, '#7c4a26') + r(22, 34, 52, 14, '#4d7c0f') + '<polygon points="28,34 34,18 40,34" fill="#84cc16" stroke="#141a26" stroke-width="1.2"/><polygon points="48,34 54,16 60,34" fill="#84cc16" stroke="#141a26" stroke-width="1.2"/>'
      + r(66, 50, 22, 20, '#9a5b2e') + r(76, 58, 12, 10, '#f59e0b') + '<polygon points="82,66 94,54 88,70" fill="#fef3c7" stroke="#141a26" stroke-width="1.2"/>'
      + r(70, 52, 5, 5, '#ef4444') + r(22, 76, 12, 14, '#451a03') + r(64, 76, 12, 14, '#451a03');
  } else if (kind === 'wind_sprite') {
    b = '<polygon points="50,12 68,48 50,76 32,48" fill="#2dd4bf" stroke="#141a26" stroke-width="1.5"/>'
      + '<polygon points="8,36 34,44 30,58 12,56" fill="#99f6e4" stroke="#141a26" stroke-width="1.3"/><polygon points="92,36 66,44 70,58 88,56" fill="#99f6e4" stroke="#141a26" stroke-width="1.3"/>'
      + r(42, 38, 6, 6, '#ecfeff') + r(52, 38, 6, 6, '#ecfeff') + '<ellipse cx="50" cy="82" rx="22" ry="5" fill="none" stroke="#5eead4" stroke-width="3"/>';
  } else if (kind === 'frost_wolf') {
    b = r(18, 46, 58, 24, '#7dd3fc') + r(20, 42, 30, 12, '#e0f2fe') + r(62, 30, 24, 22, '#bae6fd')
      + '<polygon points="64,30 68,16 74,30" fill="#38bdf8" stroke="#141a26" stroke-width="1.2"/><polygon points="76,30 82,16 86,30" fill="#38bdf8" stroke="#141a26" stroke-width="1.2"/>'
      + r(74, 38, 5, 5, '#0284c7') + r(82, 42, 10, 8, '#e0f2fe') + r(22, 70, 10, 18, '#0ea5e9') + r(58, 70, 10, 18, '#0ea5e9')
      + '<polygon points="18,48 6,34 14,56" fill="#e0f2fe" stroke="#141a26" stroke-width="1.2"/>';
  } else if (kind === 'ice_titan') {
    b = r(24, 30, 52, 44, '#38bdf8') + r(32, 12, 36, 20, '#bae6fd') + '<polygon points="36,12 42,2 48,12" fill="#e0f2fe" stroke="#141a26" stroke-width="1.2"/><polygon points="52,12 58,2 64,12" fill="#e0f2fe" stroke="#141a26" stroke-width="1.2"/>'
      + r(39, 19, 6, 6, '#ffffff') + r(55, 19, 6, 6, '#ffffff') + r(10, 34, 14, 36, '#0284c7') + r(76, 34, 14, 36, '#0284c7')
      + r(30, 74, 16, 18, '#0369a1') + r(54, 74, 16, 18, '#0369a1') + '<polygon points="50,40 60,52 50,64 40,52" fill="#e0f2fe" stroke="#0284c7" stroke-width="1.5"/>';
  } else if (kind === 'magma_imp') {
    b = r(30, 44, 40, 32, '#dc2626') + r(34, 22, 32, 24, '#ef4444')
      + '<polygon points="34,22 26,6 42,20" fill="#fb923c" stroke="#141a26" stroke-width="1.2"/><polygon points="66,22 74,6 58,20" fill="#fb923c" stroke="#141a26" stroke-width="1.2"/>'
      + r(40, 30, 6, 6, '#fef08a') + r(54, 30, 6, 6, '#fef08a') + r(44, 52, 12, 12, '#fb923c')
      + r(20, 48, 10, 20, '#b91c1c') + r(70, 48, 10, 20, '#b91c1c') + r(34, 76, 12, 16, '#7f1d1d') + r(54, 76, 12, 16, '#7f1d1d');
  } else if (kind === 'obsidian_knight') {
    b = r(26, 32, 48, 42, '#1e1b4b') + r(34, 12, 32, 22, '#312e81') + r(38, 20, 24, 6, '#f97316')
      + '<polygon points="34,14 26,2 40,12" fill="#6366f1" stroke="#141a26" stroke-width="1.2"/><polygon points="66,14 74,2 60,12" fill="#6366f1" stroke="#141a26" stroke-width="1.2"/>'
      + r(10, 36, 16, 34, '#334155') + r(74, 34, 14, 34, '#1e1b4b') + r(80, 12, 8, 56, '#f97316')
      + r(32, 74, 14, 18, '#0f172a') + r(54, 74, 14, 18, '#0f172a') + r(46, 44, 8, 18, '#fb923c');
  } else if (kind === 'void_wisp') {
    b = '<polygon points="50,12 74,38 66,76 34,76 26,38" fill="#581c87" stroke="#141a26" stroke-width="1.5"/>'
      + '<polygon points="50,24 64,42 50,60 36,42" fill="#a855f7" stroke="#e9d5ff" stroke-width="1.5"/>'
      + r(42, 38, 5, 6, '#ffffff') + r(53, 38, 5, 6, '#ffffff')
      + '<circle cx="18" cy="48" r="7" fill="#c084fc" stroke="#141a26" stroke-width="1.2"/><circle cx="82" cy="48" r="7" fill="#c084fc" stroke="#141a26" stroke-width="1.2"/>';
  } else if (kind === 'boss_lava') {
    b = r(24, 30, 52, 46, '#3b1f1a') + r(30, 10, 40, 22, '#4a2620') + r(36, 17, 9, 6, '#ffeb3b') + r(55, 17, 9, 6, '#ffeb3b')
      + r(8, 34, 15, 40, '#4a2620') + r(77, 34, 15, 40, '#4a2620') + r(30, 76, 16, 18, '#3b1f1a') + r(54, 76, 16, 18, '#3b1f1a')
      + '<polygon points="42,40 58,40 54,66 46,66" fill="#ff5722" stroke="#141a26" stroke-width="1.2"/>' + r(26, 56, 12, 4, '#ff7043') + r(62, 56, 12, 4, '#ff7043');
  } else if (kind === 'boss_frost') {
    b = r(24, 32, 52, 44, '#4f7fa8') + r(30, 12, 40, 22, '#7fb3d5') + r(36, 19, 9, 6, '#e0f7ff') + r(55, 19, 9, 6, '#e0f7ff')
      + r(8, 36, 15, 38, '#5b8db5') + r(77, 36, 15, 38, '#5b8db5') + r(30, 76, 16, 18, '#4f7fa8') + r(54, 76, 16, 18, '#4f7fa8')
      + '<polygon points="50,42 60,54 50,66 40,54" fill="#b3ecff" stroke="#141a26" stroke-width="1.2"/>'
      + '<polygon points="28,12 34,0 40,12" fill="#e0f7ff" stroke="#141a26" stroke-width="1.2"/><polygon points="60,12 66,0 72,12" fill="#e0f7ff" stroke="#141a26" stroke-width="1.2"/>';
  } else if (kind === 'boss_void') {
    b = '<polygon points="50,6 78,30 70,80 30,80 22,30" fill="#3b1d5c" stroke="#141a26" stroke-width="1.5"/>'
      + '<polygon points="50,18 66,34 50,50 34,34" fill="#1a0b2e" stroke="#a855f7" stroke-width="1.5"/>'
      + r(42, 30, 6, 6, '#e9d5ff') + r(52, 30, 6, 6, '#e9d5ff')
      + '<circle cx="14" cy="46" r="6" fill="#c084fc" stroke="#141a26" stroke-width="1.2"/><circle cx="86" cy="46" r="6" fill="#c084fc" stroke="#141a26" stroke-width="1.2"/>'
      + '<circle cx="50" cy="92" r="5" fill="#a855f7" stroke="#141a26" stroke-width="1.2"/>';
  }
  if (!b && NEW_MOB_TYPES[kind]) b = newMobSvg(kind, r);
  return '<svg viewBox="0 0 100 100" class="cxSvg" aria-hidden="true">' + b + '</svg>';
}
function newMobSvg(kind, r) {
  const t = NEW_MOB_TYPES[kind];
  if (t.faction === 'sky') {
    const big = t.boss || kind === 'sky_cloudwhale' || kind === 'sky_stormbird';
    const wing = kind === 'sky_cloudwhale' ? '#dbeafe' : kind === 'sky_stormbird' ? '#64748b' : kind === 'sky_seraph' || kind === 'sky_valkyrie' || t.boss ? '#fef3c7' : '#f8fafc';
    const body = kind === 'sky_stormbird' ? '#475569' : kind === 'sky_cloudwhale' ? '#93c5fd' : kind === 'sky_wisp' ? '#e0f2fe' : '#7dd3fc';
    let b = '<polygon points="2,34 34,46 34,62 2,58" fill="' + wing + '" stroke="#141a26" stroke-width="1.4"/><polygon points="98,34 66,46 66,62 98,58" fill="' + wing + '" stroke="#141a26" stroke-width="1.4"/>';
    if (t.boss) b += '<polygon points="6,62 34,64 34,76 8,80" fill="#e0f2fe" stroke="#141a26" stroke-width="1.2"/><polygon points="94,62 66,64 66,76 92,80" fill="#e0f2fe" stroke="#141a26" stroke-width="1.2"/>';
    b += r(big ? 26 : 32, big ? 30 : 36, big ? 48 : 36, big ? 46 : 38, body);
    b += r(40, 42, 6, 6, '#0c4a6e') + r(54, 42, 6, 6, '#0c4a6e');
    b += '<ellipse cx="50" cy="88" rx="26" ry="5" fill="none" stroke="#bae6fd" stroke-width="3"/>';
    if (kind === 'sky_aegis') b += '<circle cx="50" cy="54" r="40" fill="none" stroke="#7dd3fc" stroke-width="2.5" stroke-dasharray="5 4"/>';
    if (kind === 'sky_stormbird') b += '<polygon points="70,18 60,36 68,36 60,52 78,30 69,30 76,18" fill="#fde047" stroke="#141a26" stroke-width="1"/>';
    if (kind === 'sky_seraph' || t.boss) b += '<ellipse cx="50" cy="20" rx="18" ry="5" fill="none" stroke="#facc15" stroke-width="3"/>';
    if (t.boss) b += r(36, 8, 28, 8, '#facc15') + r(40, 2, 5, 8, '#facc15') + r(55, 2, 5, 8, '#facc15');
    if (kind === 'sky_cloudwhale') b += r(40, 14, 8, 16, '#e0f2fe') + r(54, 16, 7, 14, '#e0f2fe');
    return b;
  }
  const body = kind === 'magma_golem' || kind === 'magma_warden' || kind === 'magma_pyro' ? '#292524' : kind === 'magma_slime' || kind === 'magma_bit' ? '#7f1d1d' : '#1c1917';
  let b = '';
  if (kind === 'magma_slime' || kind === 'magma_bit') {
    const o = kind === 'magma_bit' ? 12 : 0;
    b = r(16 + o, 40 + o, 68 - o * 2, 44 - o, '#7f1d1d') + r(30 + o / 2, 50 + o / 2, 40 - o, 22 - o / 2, '#f97316') + r(34 + o / 2, 54 + o / 2, 6, 8, '#fef08a') + r(58 - o / 2, 54 + o / 2, 6, 8, '#fef08a');
    if (kind === 'magma_slime') b += r(6, 78, 16, 12, '#991b1b') + r(80, 78, 16, 12, '#991b1b');
    return b;
  }
  if (kind === 'magma_hound' || kind === 'magma_drake' || kind === 'magma_juggernaut') {
    b = r(14, 42, 62, 28, kind === 'magma_drake' ? '#7f1d1d' : '#292524') + r(66, 30, 26, 24, '#1c1917') + r(74, 38, 5, 5, '#fde047') + r(84, 38, 5, 5, '#fde047')
      + r(20, 70, 10, 18, '#0c0a09') + r(58, 70, 10, 18, '#0c0a09') + r(22, 48, 44, 5, '#ef4444');
    if (kind === 'magma_drake') b += '<polygon points="20,42 40,10 58,42" fill="#ef4444" stroke="#141a26" stroke-width="1.3"/><polygon points="14,52 2,40 8,62" fill="#fb923c" stroke="#141a26" stroke-width="1.2"/>';
    if (kind === 'magma_juggernaut') b += '<polygon points="66,30 60,12 76,28" fill="#44403c" stroke="#141a26" stroke-width="1.2"/>' + r(34, 50, 16, 14, '#f97316');
    if (kind === 'magma_hound') b += '<polygon points="68,30 70,16 78,30" fill="#f97316" stroke="#141a26" stroke-width="1.2"/>';
    return b;
  }
  b = r(28, 36, 44, 40, body) + r(34, 14, 32, 22, '#1c1917') + r(40, 22, 6, 6, '#fde047') + r(54, 22, 6, 6, '#fde047')
    + r(14, 40, 12, 30, '#292524') + r(74, 40, 12, 30, '#292524') + r(32, 76, 14, 16, '#0c0a09') + r(54, 76, 14, 16, '#0c0a09')
    + r(46, 44, 8, 22, '#f97316');
  if (kind === 'magma_spark') b += '<polygon points="42,14 50,0 58,14" fill="#fb923c" stroke="#141a26" stroke-width="1.2"/>';
  if (kind === 'magma_bomber') b = '<circle cx="50" cy="58" r="26" fill="#292524" stroke="#141a26" stroke-width="1.5"/>' + r(40, 54, 6, 6, '#fde047') + r(56, 54, 6, 6, '#fde047') + '<circle cx="66" cy="24" r="13" fill="#ef4444" stroke="#141a26" stroke-width="1.4"/>' + r(63, 4, 6, 10, '#fbbf24');
  if (kind === 'magma_pyro') b += r(80, 14, 5, 60, '#292524') + '<circle cx="82" cy="14" r="9" fill="#f97316" stroke="#fde047" stroke-width="2"/>' + r(30, 8, 40, 8, '#1c1917');
  if (kind === 'magma_golem') b += r(30, 40, 40, 4, '#ef4444') + r(42, 50, 16, 16, '#f97316');
  if (t.boss) b += '<polygon points="34,16 22,-2 42,12" fill="#44403c" stroke="#141a26" stroke-width="1.2"/><polygon points="66,16 78,-2 58,12" fill="#44403c" stroke="#141a26" stroke-width="1.2"/>'
    + '<ellipse cx="50" cy="60" rx="46" ry="12" fill="none" stroke="#ff5722" stroke-width="3"/><ellipse cx="50" cy="44" rx="40" ry="9" fill="none" stroke="#fbbf24" stroke-width="2.5"/>';
  return b;

}

// ---------- 介面 ----------
const root = document.createElement('div');
root.id = 'codexPanel';
root.className = 'hidden';
root.innerHTML = '<div class="cxCard" role="dialog" aria-label="圖鑑">'
  + '<div class="cxHead"><div class="cxTitle">📖 冒險圖鑑</div>'
  + '<div class="cxTabs"><button type="button" class="cxTab active" data-cxtab="towers">🏰 防禦塔</button><button type="button" class="cxTab" data-cxtab="mobs">👾 怪物 (' + (MOBS.length + Object.keys(BOSS_DEFS).length) + ')</button></div>'
  + '<div class="cxHeadHint">按 <kbd>K</kbd> 或 <kbd>Esc</kbd> 關閉</div>'
  + '<button type="button" class="cxClose" id="codexCloseBtn" title="關閉圖鑑">✕ 關閉</button></div>'
  + '<div class="cxBody"><div class="cxList" id="codexList"></div><div class="cxDetail" id="codexDetail"></div></div></div>';
document.body.appendChild(root);

const btn = document.createElement('button');
btn.id = 'codexBtn';
btn.type = 'button';
btn.className = 'hidden';
btn.title = '圖鑑：防禦塔與怪物介紹 [K]';
btn.innerHTML = '📖<span>圖鑑</span><kbd>K</kbd>';
document.body.appendChild(btn);

let tab = 'towers';
let selTower = LOADOUT_TOWERS[0];
let selMob = 'slime';
let mobFilter = 'all';
let isOpen = false;

const towerName = (k) => (TOWER_DEFS[k] ? TOWER_DEFS[k].name : k);

function towerListHtml() {
  return LOADOUT_TOWERS.map((k) => {
    const d = TOWER_DEFS[k];
    return '<button type="button" class="cxItem' + (k === selTower ? ' sel' : '') + '" data-cxtower="' + k + '">'
      + '<span class="cxItemIco">' + icon(d.icon) + '</span><span class="cxItemTxt"><b>' + esc(d.name) + '</b><small>' + d.cost + 'G'
      + (TOWER_UNLOCK_STAGE[k] && !TEST_UNLOCK_ALL_TOWERS_AND_BRANCHES ? ' · 🔒' : '') + '</small></span></button>';
  }).join('');
}
function mobListHtml() {
  const mkBtn = (m) => '<button type="button" class="cxItem' + (m.kind === selMob ? ' sel' : '') + '" data-cxmob="' + m.kind + '">'
    + '<span class="cxItemIco">' + mobSvg(m.kind) + '</span><span class="cxItemTxt"><b>' + esc(m.name) + '</b><small>' + esc(m.region) + (m.flying ? ' · 🕊️' : '') + '</small></span></button>';
  const base = MOBS.filter((m) => m.group === 'base').map(mkBtn).join('');
  const regional = MOBS.filter((m) => m.group === 'regional').map(mkBtn).join('');
  const boss = Object.values(BOSS_DEFS).map((b) => '<button type="button" class="cxItem boss' + (b.kind === selMob ? ' sel' : '') + '" data-cxmob="' + b.kind + '">'
    + '<span class="cxItemIco">' + mobSvg(b.kind) + '</span><span class="cxItemTxt"><b>' + esc(b.name) + '</b><small>👹 Boss</small></span></button>').join('');
  const sky = MOBS.filter((m) => m.group === 'sky').map(mkBtn).join('');
  const magma = MOBS.filter((m) => m.group === 'magma').map(mkBtn).join('');
  const filters = [['all', '全部'], ['void', '🔮 原版水晶'], ['sky', '☁️ 天空怪物塔'], ['magma', '🔥 熔岩煉獄塔']].map(([k, lab]) =>
    '<button type="button" class="cxMobFilter' + (mobFilter === k ? ' active' : '') + '" data-cxmf="' + k + '">' + lab + '</button>').join('');
  let out = '<div class="cxMobFilters" id="codexMobFilters"><span class="cxMobFilterLab">來源怪物塔：</span>' + filters + '</div>';
  if (mobFilter === 'all' || mobFilter === 'void') out += '<div class="cxGroup">🔮 原版怪物水晶・基礎怪物</div>' + base + '<div class="cxGroup">🌍 地區專屬怪物</div>' + regional + '<div class="cxGroup">Boss（每 10 波）</div>' + boss;
  if (mobFilter === 'all' || mobFilter === 'sky') out += '<div class="cxGroup cxGroupSky">☁️ 天空怪物塔（10 種新怪物）</div>' + sky;
  if (mobFilter === 'all' || mobFilter === 'magma') out += '<div class="cxGroup cxGroupMagma">🔥 熔岩煉獄塔（10 種新怪物＋分裂熔岩渣）</div>' + magma;
  return out;

}

function towerDetailHtml(k) {
  const d = TOWER_DEFS[k];
  const br = TOWER_BRANCHES[k];
  const combos = getCombosForTower(k);
  const gears = (TOWER_EXCLUSIVE_TEMPLATES[k] || []).map((id) => GEAR_TEMPLATES[id]);
  const set = TOWER_EXCLUSIVE_SET_EFFECTS[k];
  const pairs = EXCLUSIVE_PAIR_SYNERGIES[k] || [];
  const noAir = TOWER_NO_ANTI_AIR.has(k);
  const stats = [];
  stats.push(['建造費用', d.cost + 'G']);
  if (d.support) stats.push(['類型', '輔助']);
  else stats.push(['基礎傷害', String(d.damage)]);
  stats.push(['射程', d.globalRange ? '全地圖' : d.range + ' 格']);
  stats.push(['攻擊間隔', d.cooldown + ' 秒']);
  if (d.splash) stats.push(['爆炸半徑', d.splash + ' 格']);
  if (d.slow) stats.push(['減速', pct(d.slow) + '・' + d.slowTime + '秒']);
  if (d.critChance) stats.push(['天生暴擊', pct(d.critChance)]);
  if (d.bossBonus) stats.push(['對 Boss', '+' + pct(d.bossBonus)]);
  if (d.chainJumps) stats.push(['連鎖', d.chainJumps + ' 名']);
  if (k === 'miner') {
    stats.push(['每波結算', (d.mineGold || 45) + 'G / 波']);
    stats.push(['金礦加成', '射程內鎖定金礦每波 ×2']);
  } else if (k === 'summoner') {
    stats.push(['盟友上限', (d.soldierCount || 3) + ' 名（逆向推進）']);
    stats.push(['等級進階', 'Lv1 盾衛 → Lv2 劍士 → Lv3 聖騎士']);
  } else if (d.soldierCount) stats.push(['士兵', d.soldierCount + ' 名']);
  if (d.burnDur) stats.push(['燃燒', d.burnDmg + '/秒・' + d.burnDur + '秒']);
  if (d.charmDur) stats.push(['魅惑', d.charmDur + ' 秒']);
  if (d.auraRate) stats.push(['光環', '攻速+' + pct(d.auraRate) + ' 暴擊+' + pct(d.auraCrit)]);
  stats.push(['對空攻擊', noAir ? ((k === 'aura' || k === 'miner') ? '— 不攻擊' : '🚫 無法對空') : '✅ 可以']);
  const unlock = TOWER_UNLOCK_STAGE[k] && !TEST_UNLOCK_ALL_TOWERS_AND_BRANCHES ? '<span class="cxBadge lock">🔒 通關' + esc(STAGE_SHORT_NAMES[TOWER_UNLOCK_STAGE[k]] || '') + '解鎖</span>' : (TOWER_UNLOCK_STAGE[k] ? '<span class="cxBadge">🧪 測試中全解鎖</span>' : '<span class="cxBadge">預設解鎖</span>');

  const setVars = TOWER_EXCLUSIVE_SET_VARIANTS[k];
  const setVarHtml = setVars
    ? '<section class="cxBlock"><h3 class="cxSec">👑 專屬三件套變化（依所選 3 件組合決定效果）</h3>'
      + '<p class="cxSetRule">同塔裝滿 3 件不同專屬裝備即可觸發三件套：裝齊<b>原版 3 件</b>保留經典效果；改搭<b>第 4 件</b>、<b>第 5 件</b>或<b>同時裝備第 4＋5 件</b>，會各自觸發不同的專屬三件套變化。</p>'
      + '<div class="cxCombos">'
      + ['classic', 'varA', 'varB', 'hybrid'].map((vk) => {
          const sv = setVars[vk];
          if (!sv) return '';
          return '<div class="cxCombo cxSetVar" style="--cc:' + (vk === 'classic' ? '#facc15' : vk === 'hybrid' ? '#c084fc' : '#38bdf8') + '"><div class="cxComboHead"><b>' + sv.icon + ' ' + esc(sv.title) + '</b><span>' + esc(sv.tag) + '</span></div><p>' + esc(sv.desc) + '</p></div>';
        }).join('')
      + '</div></section>'
    : '';

  return '<div class="cxDHead"><div class="cxDIco">' + icon(d.icon) + '</div><div class="cxDTitle"><h2>' + esc(d.name) + '</h2>'
    + '<div class="cxBadges">' + unlock + '<span class="cxBadge gold">💰 ' + d.cost + 'G</span>' + (d.support ? '<span class="cxBadge">輔助塔</span>' : '') + '</div></div></div>'
    + '<p class="cxDesc">' + esc(d.desc) + '</p>'
    + '<div class="cxStats">' + stats.map(([a, b]) => '<div class="cxStat"><span>' + esc(a) + '</span><b>' + esc(b) + '</b></div>').join('') + '</div>'
    + (br ? '<section class="cxBlock"><h3 class="cxSec">⭐ Lv' + TOWER_BRANCH_LEVEL + ' 升級分支（二選一，選定後永久保留）</h3><div class="cxBranches">'
      + ['a', 'b', 'c', 'd'].map((x) => { const v = br[x]; return '<div class="cxBranch" style="--bc:' + v.color + '"><div class="cxBrHead"><b>' + v.icon + ' ' + esc(v.name) + '</b><span>' + esc(v.tag) + '</span></div><p>' + esc(v.desc) + '</p></div>'; }).join('')
      + '</div></section>' : '')
    + '<section class="cxBlock"><h3 class="cxSec">🔗 相關組合效果</h3>'
    + (combos.length ? '<div class="cxCombos">' + combos.map((c) => '<div class="cxCombo" style="--cc:' + c.color + '"><div class="cxComboHead"><b>' + c.icon + ' ' + esc(c.name) + '</b><span>'
      + (c.auraBoost ? '光環輔助塔' : '搭配：' + c.towers.filter((t) => t !== k).map(towerName).map(esc).join('、')) + '</span></div><p>' + esc(c.desc) + '</p></div>').join('') + '</div>'
      : '<p class="cxMuted">目前沒有相關組合效果。</p>')
    + '</section>'
    + setVarHtml
    + (gears.length ? '<section class="cxBlock"><h3 class="cxSec">⚙️ 專屬裝備（5 選 3 配裝）</h3>'
    + '<div class="cxGears">' + gears.map((g, idx) => {
        const trait = g.trait && GEAR_TRAIT_DESC[g.trait] ? GEAR_TRAIT_DESC[g.trait] : '';
        const badge = idx < 3 ? '<span class="cxGearTag orig">原版</span>' : '<span class="cxGearTag ext">擴充</span>';
        return '<div class="cxGear"><div class="cxGearHead"><b>' + g.icon + ' ' + esc(g.name) + '</b>' + badge + '</div>'
          + (trait ? '<p class="cxGearTrait">✨ ' + esc(trait) + '</p>' : '')
          + '<p class="cxGearDesc">' + esc(g.desc) + '</p></div>';
      }).join('') + '</div></section>' : '')
    + (pairs.length ? '<section class="cxBlock"><h3 class="cxSec">🔗 兩件專屬配合（指定 2 件同時裝備即觸發）</h3><div class="cxCombos">'
      + pairs.map((pr) => '<div class="cxCombo" style="--cc:#38bdf8"><div class="cxComboHead"><b>' + pr.icon + ' ' + esc(pr.name) + '</b><span>'
        + esc((GEAR_TEMPLATES[pr.items[0]]?.name || pr.items[0]) + ' ＋ ' + (GEAR_TEMPLATES[pr.items[1]]?.name || pr.items[1])) + '</span></div><p>' + esc(pr.desc) + '</p></div>').join('') + '</div></section>' : '');
}

function mobDetailHtml(kind) {
  const m = MOBS.find((x) => x.kind === kind);
  if (m) {
    const skills = m.skills ? [...m.skills] : [];
    if (m.flying && !skills.some((s) => s.includes('飛行'))) skills.push('飛行：直接飛向核心，不受地板路徑與迷宮影響。');
    if (m.kind === 'goblin') skills.push('沒有特殊技能，靠速度突破防線。');
    if (!skills.length) skills.push('沒有特殊技能。');
    skills.push('抵達核心時對核心造成 ' + m.coreDmg + ' 點傷害。');
    const extraStats = [];
    if (m.armor) extraStats.push(['物理護甲', '減傷 ' + pct(m.armor)]);
    if (m.shieldPct) extraStats.push(['進場護盾', pct(m.shieldPct) + ' 血量']);
    if (m.slowResist) extraStats.push(['減速抗性', pct(m.slowResist)]);
    if (m.burnImmune) extraStats.push(['元素免疫', '🔥 免疫燃燒']);
    return '<div class="cxDHead"><div class="cxDIco mob">' + mobSvg(m.kind) + '</div><div class="cxDTitle"><h2>' + esc(m.name) + '</h2>'
      + '<div class="cxBadges"><span class="cxBadge region" style="--rc:' + (m.regionColor || '#38bdf8') + '">' + esc(m.region) + '</span>'
      + '<span class="cxBadge' + (m.flying ? ' fly' : '') + '">' + (m.flying ? '🕊️ 飛行怪' : m.hover ? '🪽 懸浮空軍' : '🚶 地面怪') + '</span>'
      + (m.group === 'sky' || m.group === 'magma' ? '<span class="cxBadge gold">' + (m.boss ? '👹 專屬 Boss' : '🆕 新怪物') + '</span>' : m.group === 'regional' ? '<span class="cxBadge gold">✨ 地區專屬</span>' : '<span class="cxBadge">基礎怪物</span>') + '</div></div></div>'
      + (m.group === 'sky' || m.group === 'magma' ? '<p class="cxSourceTower">🏰 來源怪物塔：<b>' + esc(m.region) + '</b>' + (m.kind === 'magma_bit' ? '（由熔岩史萊姆分裂）' : '') + '</p>' : '')
      + '<p class="cxDesc">' + esc(m.trait) + '</p>'
      + '<div class="cxStats"><div class="cxStat"><span>基礎血量</span><b>' + m.hp + '</b></div><div class="cxStat"><span>移動速度</span><b>' + m.speed + '</b></div>'
      + '<div class="cxStat"><span>擊殺金幣</span><b>' + m.gold + 'G</b></div><div class="cxStat"><span>核心傷害</span><b>' + m.coreDmg + '</b></div>'
      + '<div class="cxStat"><span>是否飛行</span><b>' + (m.flying ? '是' : '否') + '</b></div>'
      + extraStats.map(([a, b]) => '<div class="cxStat"><span>' + esc(a) + '</span><b>' + esc(b) + '</b></div>').join('') + '</div>'
      + '<p class="cxMuted">血量會隨波數、難度與關卡提高；無盡模式每 5 波輪替地區怪物群，移動速度也會隨波數加快。</p>'
      + '<h3 class="cxSec">✨ 特性與技能</h3><ul class="cxSkills">' + skills.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ul>'
      + (m.flying ? '<p class="cxMuted">🚫 地刺、士兵塔與光環輔助塔無法攻擊飛行怪。</p>' : '');
  }
  const b = BOSS_DEFS[kind];
  if (!b) return '';
  const info = BOSSES[kind] || { skills: [] };
  const stages = Object.values(STAGES).filter((s) => s.bossKind === kind && s.bossName).map((s) => s.short + '：「' + s.bossName + '」');
  return '<div class="cxDHead"><div class="cxDIco mob boss" style="--bc:' + b.color + '">' + mobSvg(b.kind) + '</div><div class="cxDTitle"><h2>' + b.icon + ' ' + esc(b.name) + '</h2>'
    + '<div class="cxBadges"><span class="cxBadge boss">👹 Boss</span><span class="cxBadge">🚶 地面</span><span class="cxBadge">' + esc(b.skill) + '・' + esc(b.skillTag) + '</span></div></div></div>'
    + '<p class="cxDesc">每 10 波出現的元素領主，依序輪替：熔岩巨像 → 極寒領主 → 虛空召喚師。血量隨波數大幅成長。突破核心時對核心造成 5 點傷害。</p>'
    + (stages.length ? '<p class="cxMuted">關卡最終 Boss 外觀相同，名稱為 ' + stages.map(esc).join('、') + '。</p>' : '')
    + '<h3 class="cxSec">✨ Boss 技能</h3><ul class="cxSkills">' + info.skills.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ul>'
    + '<h3 class="cxSec">🏷️ Boss 詞條（Boss 連戰等模式可能附加）</h3><div class="cxAffix">'
    + Object.values(BOSS_AFFIXES).map((a) => '<span class="cxBadge">' + a.icon + ' ' + esc(a.name) + '：' + esc(a.desc) + '</span>').join('') + '</div>';
}

function render() {
  root.querySelectorAll('.cxTab').forEach((t) => t.classList.toggle('active', t.dataset.cxtab === tab));
  const list = root.querySelector('#codexList');
  const detail = root.querySelector('#codexDetail');
  list.innerHTML = tab === 'towers' ? towerListHtml() : mobListHtml();
  detail.innerHTML = tab === 'towers' ? towerDetailHtml(selTower) : mobDetailHtml(selMob);
  detail.scrollTop = 0;
}

function gameEntered() {
  const join = document.getElementById('join');
  return !!join && join.classList.contains('hidden');
}
function refreshBtn() {
  const show = gameEntered() && !isOpen;
  btn.classList.toggle('hidden', !show);
}
function openCodex(t) {
  if (t) tab = t;
  isOpen = true;
  if (document.pointerLockElement) document.exitPointerLock();
  render();
  root.classList.remove('hidden');
  refreshBtn();
}
function closeCodex() {
  if (!isOpen) return;
  isOpen = false;
  root.classList.add('hidden');
  refreshBtn();
}
window.__codex = { open: openCodex, close: closeCodex, isOpen: () => isOpen };

btn.addEventListener('click', (e) => { e.stopPropagation(); openCodex(); });
root.addEventListener('click', (e) => {
  if (e.target === root) { closeCodex(); return; }
  const t = e.target.closest('button');
  if (!t) return;
  if (t.id === 'codexCloseBtn') { closeCodex(); return; }
  if (t.dataset.cxtab) { tab = t.dataset.cxtab; render(); return; }
  if (t.dataset.cxtower) { selTower = t.dataset.cxtower; render(); return; }
  if (t.dataset.cxmob) { selMob = t.dataset.cxmob; render(); return; }
  if (t.dataset.cxmf) { mobFilter = t.dataset.cxmf; const first = mobFilter === 'sky' ? 'sky_wisp' : mobFilter === 'magma' ? 'magma_spark' : 'slime'; selMob = first; render(); root.querySelector('#codexList').scrollTop = 0; return; }
});
window.addEventListener('keydown', (e) => {
  if (isOpen) {
    if (e.code === 'Escape' || e.code === 'KeyK') { e.preventDefault(); closeCodex(); }
    e.stopImmediatePropagation();
    return;
  }
  if (e.code !== 'KeyK' || e.repeat || !gameEntered()) return;
  const a = document.activeElement;
  if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable)) return;
  if (!document.getElementById('settingsPanel').classList.contains('hidden')) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  openCodex();
}, true);
window.addEventListener('keyup', (e) => { if (isOpen && e.code !== 'Escape') e.stopImmediatePropagation(); }, true);

const obs = new MutationObserver(refreshBtn);
const joinEl = document.getElementById('join');
if (joinEl) obs.observe(joinEl, { attributes: true, attributeFilter: ['class'] });
refreshBtn();
