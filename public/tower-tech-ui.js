// 防禦塔專屬科技樹 UI：360° 中心放射星盤（內圈基礎吃生命樹露、嵌植核長出專屬外圈吃精煉微塵、★3 終極大節點吃領主精魄）
import {
  TOWER_TECH_TREES, TOWER_TECH_MAX_BRANCHES, allTowerTechNodes,
  computeTowerPersonalTechBonus, sanitizeTowerTechNodes,
  getUnlockedFeatureBranches, getTowerInGameBranchChoices,
  describeTowerPersonalTech, towerTechSummaryTitle,
  towerTechNodeMaterialCost, checkTowerTechMaterialUpgrade,
} from '/shared/tower-tech-trees.js';
import { TOWER_DEFS, TOWER_BRANCHES } from '/shared/world.js';
import { PLANT_CORE_RARITIES, PLANT_CORE_MAX_STARS } from '/shared/plant-cores.js';

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// ---------- 主題色 ----------
export const TOWER_THEME_COLORS = {
  mg: '#f59e0b', ice: '#38bdf8', cannon: '#f97316', barracks: '#60a5fa', spikes: '#cbd5e1',
  sniper: '#22d3ee', aura: '#facc15', tesla: '#a78bfa', sky_cannon: '#fb7185', flamethrower: '#ef4444',
  charm: '#f472b6', miner: '#eab308', summoner: '#34d399',
};
export function towerThemeColor(tk) { return TOWER_THEME_COLORS[tk] || '#94a3b8'; }

// ---------- 小插畫 ----------
const O = '#0b1220';
const S = 'stroke="' + O + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
function base(c1 = '#64748b', c2 = '#334155') {
  return '<path d="M14 50 L18 42 H46 L50 50 Z" fill="' + c1 + '" ' + S + '/><rect x="11" y="50" width="42" height="7" rx="2.5" fill="' + c2 + '" ' + S + '/>';
}
const ART = {
  // 機槍塔：沙色碉堡＋雙槍管＋彈藥箱
  mg: () => base('#a8a29e', '#57534e')
    + '<rect x="6" y="44" width="10" height="7" rx="1.5" fill="#65a30d" ' + S + '/>'
    + '<path d="M21 42 V30 Q21 22 32 22 Q43 22 43 30 V42 Z" fill="#d6b26a" ' + S + '/>'
    + '<path d="M24 31 Q32 26 40 31" fill="none" stroke="#a16207" stroke-width="2"/>'
    + '<rect x="27" y="30" width="10" height="5" rx="2" fill="#1e293b" ' + S + '/>'
    + '<rect x="36" y="29" width="22" height="3.5" rx="1.5" fill="#475569" ' + S + '/>'
    + '<rect x="36" y="34" width="18" height="3" rx="1.5" fill="#64748b" ' + S + '/>'
    + '<path d="M59 26 L62 30.5 L59 35 L57 30.5 Z" fill="#fde047" stroke="#f97316" stroke-width="1.2"/>',
  // 寒冰塔：冰晶尖塔
  ice: () => base('#7dd3fc', '#1e3a8a')
    + '<path d="M22 42 L24 24 L32 8 L40 24 L42 42 Z" fill="#38bdf8" ' + S + '/>'
    + '<path d="M32 8 L32 42 L24 24 Z" fill="#bae6fd" opacity=".9"/>'
    + '<path d="M32 8 L40 24 L32 42" fill="none" stroke="#0b1220" stroke-width="1.2" opacity=".5"/>'
    + '<path d="M14 42 L16 32 L20 42 Z M46 42 L49 30 L52 42 Z" fill="#e0f2fe" ' + S + '/>'
    + '<path d="M32 20 v10 M28 23 l8 4 M36 23 l-8 4" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/>',
  // 加農砲：木輪＋粗砲管
  cannon: () => '<circle cx="26" cy="46" r="10" fill="#92400e" ' + S + '/><circle cx="26" cy="46" r="4" fill="#fbbf24" ' + S + '/>'
    + '<path d="M14 44 L20 30 H40 L46 42 Z" fill="#78350f" ' + S + '/>'
    + '<path d="M22 34 L46 14 L56 24 L30 42 Z" fill="#475569" ' + S + '/>'
    + '<path d="M44 12 L58 22 L54 27 L40 17 Z" fill="#1e293b" ' + S + '/>'
    + '<path d="M27 31 L45 17" stroke="#94a3b8" stroke-width="2.5" stroke-linecap="round"/>'
    + '<circle cx="57" cy="12" r="4.5" fill="#1f2937" ' + S + '/>'
    + '<path d="M58 5 l2 -3 M62 9 l3 -1" stroke="#fb923c" stroke-width="2" stroke-linecap="round"/>',
  // 士兵塔：石砌兵營＋旗幟＋盾
  barracks: () => base('#94a3b8', '#475569')
    + '<rect x="17" y="22" width="30" height="20" fill="#cbd5e1" ' + S + '/>'
    + '<path d="M17 22 v-5 h5 v3 h5 v-3 h5 v3 h5 v-3 h5 v3 h5 v-5" fill="#cbd5e1" ' + S + '/>'
    + '<path d="M27 42 V34 Q32 28 37 34 V42 Z" fill="#78350f" ' + S + '/>'
    + '<path d="M32 17 V5" stroke="#0b1220" stroke-width="2"/>'
    + '<path d="M33 5 L46 9 L33 13 Z" fill="#ef4444" ' + S + '/>'
    + '<path d="M6 36 L14 38 V44 Q10 49 6 46 Z" fill="#3b82f6" ' + S + ' transform="translate(0 -2)"/>'
    + '<path d="M8 39 v6" stroke="#fde68a" stroke-width="1.5"/>',
  // 地刺：鐵板＋尖刺
  spikes: () => '<path d="M6 52 L10 44 H54 L58 52 Z" fill="#475569" ' + S + '/><rect x="4" y="52" width="56" height="6" rx="2" fill="#1e293b" ' + S + '/>'
    + '<path d="M11 45 L16 20 L21 45 Z" fill="#e2e8f0" ' + S + '/>'
    + '<path d="M22 45 L28 10 L34 45 Z" fill="#f8fafc" ' + S + '/>'
    + '<path d="M35 45 L41 16 L47 45 Z" fill="#e2e8f0" ' + S + '/>'
    + '<path d="M46 45 L51 26 L55 45 Z" fill="#cbd5e1" ' + S + '/>'
    + '<path d="M28 10 L28 45 L25 45 Z" fill="#94a3b8"/>'
    + '<path d="M16 20 l1 6 M41 16 l1 6" stroke="#ef4444" stroke-width="2" stroke-linecap="round"/>',
  // 狙擊雷射塔：高塔＋長槍管＋瞄準鏡＋雷射
  sniper: () => base('#64748b', '#1e293b')
    + '<path d="M24 42 L27 26 H37 L40 42 Z" fill="#334155" ' + S + '/>'
    + '<rect x="22" y="16" width="20" height="11" rx="3" fill="#0e7490" ' + S + '/>'
    + '<rect x="26" y="10" width="12" height="6" rx="2" fill="#22d3ee" ' + S + '/>'
    + '<rect x="40" y="19" width="20" height="4" rx="1.5" fill="#475569" ' + S + '/>'
    + '<path d="M60 21 H64" stroke="#f43f5e" stroke-width="2"/><path d="M42 21 H60" stroke="#fb7185" stroke-width="1" opacity=".0"/>'
    + '<circle cx="32" cy="21.5" r="2.5" fill="#67e8f9"/>'
    + '<circle cx="54" cy="12" r="5" fill="none" stroke="#f43f5e" stroke-width="1.6"/><path d="M54 5 v3 M54 16 v3 M47 12 h3 M58 12 h3" stroke="#f43f5e" stroke-width="1.6"/>',
  // 光環輔助塔：水晶柱＋光環
  aura: () => base('#fde68a', '#a16207')
    + '<ellipse cx="32" cy="30" rx="24" ry="7" fill="none" stroke="#facc15" stroke-width="3" opacity=".9"/>'
    + '<path d="M26 42 L28 24 L32 12 L36 24 L38 42 Z" fill="#fef08a" ' + S + '/>'
    + '<path d="M32 12 L32 42 L28 24 Z" fill="#fff" opacity=".7"/>'
    + '<circle cx="32" cy="27" r="3.5" fill="#f59e0b" stroke="#fff" stroke-width="1.2"/>'
    + '<path d="M10 14 l1.5 3 3 1.5 -3 1.5 -1.5 3 -1.5 -3 -3 -1.5 3 -1.5 Z M54 10 l1.2 2.4 2.4 1.2 -2.4 1.2 -1.2 2.4 -1.2 -2.4 -2.4 -1.2 2.4 -1.2 Z" fill="#fef9c3"/>',
  // 磁暴雷電塔：線圈塔＋閃電
  tesla: () => base('#6d28d9', '#312e81')
    + '<rect x="28" y="20" width="8" height="22" fill="#7c3aed" ' + S + '/>'
    + '<ellipse cx="32" cy="36" rx="11" ry="3.5" fill="#c4b5fd" ' + S + '/>'
    + '<ellipse cx="32" cy="29" rx="11" ry="3.5" fill="#c4b5fd" ' + S + '/>'
    + '<circle cx="32" cy="16" r="8" fill="#a78bfa" ' + S + '/><circle cx="29" cy="13" r="2.5" fill="#ede9fe"/>'
    + '<path d="M14 8 L9 18 H14 L10 27" fill="none" stroke="#fde047" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>'
    + '<path d="M50 6 L45 16 H50 L46 25" fill="none" stroke="#fde047" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>'
    + '<path d="M24 16 L18 19 M40 16 L46 19" stroke="#fde047" stroke-width="1.5"/>',
  // 天空砲：朝天迫擊砲＋飛行砲彈
  sky_cannon: () => base('#9f1239', '#4c0519')
    + '<path d="M18 44 L40 40 L44 46 L20 50 Z" fill="#475569" ' + S + '/>'
    + '<path d="M24 44 L34 16 L46 20 L36 46 Z" fill="#64748b" ' + S + '/>'
    + '<path d="M32 12 L48 17 L46 23 L30 18 Z" fill="#1e293b" ' + S + '/>'
    + '<path d="M28 40 L36 20" stroke="#94a3b8" stroke-width="2" stroke-linecap="round"/>'
    + '<circle cx="50" cy="8" r="4.5" fill="#1f2937" ' + S + '/>'
    + '<path d="M12 30 Q8 22 16 20 Q18 14 25 17" fill="none" stroke="#fda4af" stroke-width="2" stroke-dasharray="3 3" stroke-linecap="round"/>',
  // 噴火槍：燃料桶＋噴嘴＋火焰
  flamethrower: () => base('#7f1d1d', '#450a0a')
    + '<rect x="10" y="28" width="12" height="15" rx="3" fill="#dc2626" ' + S + '/>'
    + '<path d="M13 32 h6" stroke="#fecaca" stroke-width="2"/>'
    + '<path d="M22 40 L26 28 H36 L38 40 Z" fill="#57534e" ' + S + '/>'
    + '<path d="M36 30 L48 26 L50 34 L38 36 Z" fill="#78716c" ' + S + '/>'
    + '<path d="M50 22 Q60 18 62 28 Q58 27 57 31 Q62 36 54 40 Q50 36 52 32 Q48 30 50 22 Z" fill="#f97316" stroke="#7c2d12" stroke-width="1.5" stroke-linejoin="round"/>'
    + '<path d="M53 27 Q57 26 58 31 Q55 34 53 31 Z" fill="#fde047"/>',
  // 迷惑塔：粉紫水晶＋魅惑漩渦
  charm: () => base('#be185d', '#500724')
    + '<path d="M25 42 L27 28 L32 20 L37 28 L39 42 Z" fill="#f9a8d4" ' + S + '/>'
    + '<path d="M32 20 V42" stroke="#be185d" stroke-width="1.2"/>'
    + '<path d="M32 4 C36 10 40 11 40 15 C40 19 36 21 32 21 C28 21 24 19 24 15 C24 11 28 10 32 4 Z" fill="#ec4899" ' + S + '/>'
    + '<circle cx="32" cy="14" r="3" fill="#fdf2f8"/><circle cx="32" cy="14" r="1.4" fill="#831843"/>'
    + '<path d="M12 26 Q8 18 15 14 M52 26 Q56 18 49 14" fill="none" stroke="#f9a8d4" stroke-width="2.2" stroke-linecap="round"/>'
    + '<path d="M10 36 c-2 -3 2 -5 3 -2 c1 -3 5 -1 3 2 l-3 3 Z M51 36 c-2 -3 2 -5 3 -2 c1 -3 5 -1 3 2 l-3 3 Z" fill="#fb7185" stroke="#831843" stroke-width="1"/>',
  // 挖礦塔：鑽頭＋金礦
  miner: () => base('#a16207', '#422006')
    + '<path d="M20 42 V26 H40 V42 Z" fill="#ca8a04" ' + S + '/>'
    + '<rect x="24" y="30" width="12" height="7" rx="1.5" fill="#fef3c7" ' + S + '/>'
    + '<path d="M40 28 L52 22 L52 36 L40 34 Z" fill="#78716c" ' + S + '/>'
    + '<path d="M52 22 L60 29 L52 36 Z" fill="#d6d3d1" ' + S + '/>'
    + '<path d="M55 26 L57 29 L55 32" fill="none" stroke="#57534e" stroke-width="1.4"/>'
    + '<path d="M6 42 L10 34 L17 36 L18 42 Z" fill="#facc15" ' + S + '/>'
    + '<path d="M44 10 L52 6 L56 12 L48 15 Z" fill="#94a3b8" ' + S + '/><path d="M50 12 L44 22" stroke="#92400e" stroke-width="3" stroke-linecap="round"/>',
  // 召喚塔：魔法陣＋召喚盟友
  summoner: () => '<ellipse cx="32" cy="51" rx="26" ry="7" fill="#064e3b" ' + S + '/><ellipse cx="32" cy="51" rx="19" ry="4.5" fill="none" stroke="#6ee7b7" stroke-width="1.6"/>'
    + '<path d="M22 47 V30 Q22 18 32 18 Q42 18 42 30 V47 Z" fill="#10b981" ' + S + '/>'
    + '<path d="M25 30 Q32 24 39 30 V40 H25 Z" fill="#022c22" ' + S + '/>'
    + '<circle cx="32" cy="34" r="3.5" fill="#a7f3d0"/>'
    + '<path d="M20 18 L24 6 L30 13 L32 4 L34 13 L40 6 L44 18 Z" fill="#fbbf24" ' + S + '/>'
    + '<path d="M8 40 l1.2 2.5 2.5 1.2 -2.5 1.2 -1.2 2.5 -1.2 -2.5 -2.5 -1.2 2.5 -1.2 Z M55 38 l1.2 2.5 2.5 1.2 -2.5 1.2 -1.2 2.5 -1.2 -2.5 -2.5 -1.2 2.5 -1.2 Z" fill="#6ee7b7"/>',
};

export const TOWER_ICON_IDS = Object.keys(ART);

export function renderTowerIconSvg(towerId, opts = {}) {
  const tk = ART[towerId] ? towerId : 'mg';
  const c = towerThemeColor(towerId);
  const size = opts.size ? 'width:' + Number(opts.size) + 'px;height:' + Number(opts.size) + 'px;' : '';
  const name = (TOWER_DEFS[towerId] && TOWER_DEFS[towerId].name) || towerId;
  return '<span class="twIcon' + (opts.cls ? ' ' + esc(opts.cls) : '') + '" data-tower-icon="' + esc(towerId) + '" style="' + size + '--tc:' + c + '" title="' + esc(name) + '">'
    + '<svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true">' + ART[tk]() + '</svg></span>';
}

// ---------- 科技樹節點狀態 ----------
const MAT_META = {
  tree_dew: { icon: '💧', name: '生命樹露', color: '#34d399' },
  refine_dust: { icon: '✨', name: '精煉微塵', color: '#38bdf8' },
  lord_essence: { icon: '👑', name: '領主精魄', color: '#c084fc' },
};

function starStr(stars) {
  const s = Math.max(1, Math.min(PLANT_CORE_MAX_STARS, Math.round(Number(stars) || 1)));
  return '★'.repeat(s);
}

// 4 向分支星盤節點狀態計算（A 線常駐基礎＋B/C/D 特色分支最多解鎖 2 條）
export function towerTechNodeStates(tk, rawNodes, opts = {}) {
  const tr = TOWER_TECH_TREES[tk];
  if (!tr) return {};
  const nodes = sanitizeTowerTechNodes(tk, rawNodes);
  const materials = opts.materials || {};
  const smithDiscount = Number(opts.smithDiscount) || 0;
  const unlockedBranches = getUnlockedFeatureBranches(tk, nodes);
  const out = {};
  for (const n of allTowerTechNodes(tk)) {
    const rank = nodes[n.id] || 0;
    const nextRank = Math.min(n.maxRank, rank + 1);
    const cost = towerTechNodeMaterialCost(n, nextRank, smithDiscount);
    const have = Math.max(0, Math.floor(Number(materials[cost.key]) || 0));
    const chk = checkTowerTechMaterialUpgrade(tk, nodes, n.id, { materials, smithDiscount });
    let state = 'ready';
    let note = '';
    if (rank >= n.maxRank) {
      state = 'max';
      note = '已達滿級';
    } else if (!chk.ok) {
      if (chk.code === 'branch_cap') { state = 'caplock'; note = chk.reason; }
      else if (chk.code === 'prereq') { state = 'locked'; note = chk.reason; }
      else if (chk.code === 'material') { state = 'poor'; note = chk.reason; }
      else { state = 'locked'; note = chk.reason || '尚未解鎖'; }
    }
    const lineUnlocked = n.line === 'a' || unlockedBranches.includes(n.line);
    out[n.id] = { node: n, rank, state, note, cost, have, lineUnlocked };
  }
  return out;
}

const LINE_META = {
  a: { key: 'a', label: 'A・常駐基礎', short: 'A', color: '#4cc38a', dir: 'top' },
  b: { key: 'b', label: 'B 特色分支', short: 'B', color: '#e0a94a', dir: 'right' },
  c: { key: 'c', label: 'C 特色分支', short: 'C', color: '#b48ae0', dir: 'bottom' },
  d: { key: 'd', label: 'D 特色分支', short: 'D', color: '#6fb6dc', dir: 'left' },
};

const STEP_LABELS = {
  1: '第 1 格 · 基礎 / 解鎖',
  2: '第 2 格 · 專屬強化',
  3: '第 3 格 · 終極質變',
};
const STEP_SHAPE_LABELS = { 1: '◆ 菱形符文石', 2: '⬡ 六角晶體', 3: '◉ 金框光環' };
const STEP_SHAPE_CLASS = { 1: 'shape-rune', 2: 'shape-hex', 3: 'shape-orb' };

function formatNodeRankEffect(tk, node, rank) {
  if (!node || rank <= 0) return '尚未學習';
  if (node.line !== 'a' && node.step === 1) {
    const br = (TOWER_BRANCHES[tk] || {})[node.line];
    return br ? '已解鎖「' + br.name + '」並自動加入局內 Lv.3 分支選項' : '已解鎖此特色分支';
  }
  if (!node.per || !Object.keys(node.per).length) return node.desc;
  const fakeNodes = { [node.id]: rank };
  if (node.line !== 'a') {
    const tr = TOWER_TECH_TREES[tk];
    const ln = node.line === 'a' ? tr.a : tr[node.line]?.nodes; if (ln && ln[0]) fakeNodes[ln[0].id] = 1;
  }
  const b = computeTowerPersonalTechBonus(tk, fakeNodes);
  const list = describeTowerPersonalTech(b, node.line);
  return list.length ? list.join('、') : node.desc;
}

// 由分支 role 文字自動推導 1～2 個流派特色標籤
const ROLE_TAG_RULES = [
  [/經濟|賞金|金幣|淘金|折扣|大獎|建材|採礦/, '💰 經濟打錢'],
  [/召喚|複製|部署|艙|傀儡|亡魂/, '🐾 召喚'],
  [/控場|定身|沉默|擊退|回推|彈飛|恐懼|逆行|緩速|封鎖|黏著/, '🧊 控場定身'],
  [/範圍|群體|全場|齊射|火海|群|電域|寒潮|爆炸|連鎖|殉爆|濺/, '💥 範圍清怪'],
  [/光環|輔助|防護|淨化|守護|團隊|全隊|補給/, '🔆 光環輔助'],
  [/對空/, '🏹 對空'],
  [/斬殺|重擊|暴擊|爆發|引爆|必暴|破甲|融甲|破盾|易傷|升溫|巨像/, '🔥 高爆發'],
  [/游擊|追擊|快攻|高速|極速/, '⚡ 高速追擊'],
];
export function branchRoleTags(role) {
  const s = String(role || '');
  const out = [];
  for (const [re, tag] of ROLE_TAG_RULES) {
    if (re.test(s) && !out.includes(tag)) out.push(tag);
    if (out.length >= 2) break;
  }
  if (!out.length && s) out.push(s.split(/[：:＋+]/)[0].slice(0, 6));
  if (!out.length) out.push('特色分支');
  return out;
}

// 🌌 斜向星座折線星盤幾何（640 × 480，中心 (320, 240)）
// A 左上 / B 右上 / C 右下 / D 左下四象限斜向放射，每條分支 1→2→3 各自帶不同的折角姿態（不再是 90° 直十字）
const FOUR_WAY_POS = {
  center: { x: 320, y: 240 },
  a: [{ x: 238, y: 150 }, { x: 164, y: 128 }, { x: 88,  y: 74 }],
  b: [{ x: 404, y: 148 }, { x: 474, y: 104 }, { x: 548, y: 92 }],
  c: [{ x: 396, y: 326 }, { x: 466, y: 362 }, { x: 548, y: 414 }],
  d: [{ x: 242, y: 330 }, { x: 170, y: 376 }, { x: 92,  y: 414 }],
};

// 裝飾性星網細脈：從主節點岔出的低調支脈＋末端微星點（純裝飾、不可互動、不代表任何節點）
// [起點分支, 起點格(0=中心), 折點或 null, 末端, 末端是否畫小菱形]
const DECOR_VEINS = [
  ['a', 1, null,        { x: 214, y: 214 }, false],
  ['a', 2, { x: 150, y: 96 }, { x: 128, y: 52 }, true],
  ['a', 2, null,        { x: 146, y: 196 }, false],
  ['a', 3, null,        { x: 40,  y: 112 }, false],
  ['a', 3, { x: 70, y: 40 }, { x: 44, y: 22 }, true],
  ['b', 1, null,        { x: 432, y: 214 }, false],
  ['b', 2, { x: 470, y: 84 }, { x: 500, y: 44 }, true],
  ['b', 2, null,        { x: 492, y: 184 }, false],
  ['b', 3, null,        { x: 604, y: 122 }, false],
  ['b', 3, { x: 574, y: 46 }, { x: 604, y: 26 }, true],
  ['c', 1, null,        { x: 436, y: 266 }, false],
  ['c', 2, { x: 500, y: 402 }, { x: 520, y: 446 }, true],
  ['c', 2, null,        { x: 500, y: 300 }, false],
  ['c', 3, null,        { x: 604, y: 380 }, false],
  ['c', 3, { x: 572, y: 446 }, { x: 604, y: 462 }, true],
  ['d', 1, null,        { x: 206, y: 266 }, false],
  ['d', 2, { x: 140, y: 408 }, { x: 118, y: 452 }, true],
  ['d', 2, null,        { x: 140, y: 306 }, false],
  ['d', 3, null,        { x: 36,  y: 384 }, false],
  ['d', 3, { x: 66, y: 452 }, { x: 36, y: 466 }, true],
];
// 背景零散微星點
const DECOR_STARS = [[300, 60], [340, 420], [30, 240], [610, 240], [262, 40], [380, 440], [150, 250], [490, 236], [320, 120], [320, 366], [236, 440], [404, 40], [60, 170], [580, 310], [60, 320], [580, 170]];

function decorConstellationSvg() {
  const anchor = (lk, i) => (i === 0 ? FOUR_WAY_POS.center : FOUR_WAY_POS[lk][i - 1]);
  let out = '';
  for (const [lk, i, mid, end, diamond] of DECOR_VEINS) {
    const a = anchor(lk, i);
    const d = mid
      ? 'M' + a.x + ' ' + a.y + ' L' + mid.x + ' ' + mid.y + ' L' + end.x + ' ' + end.y
      : 'M' + a.x + ' ' + a.y + ' L' + end.x + ' ' + end.y;
    out += '<path d="' + d + '" class="ttDecorVein"/>';
    if (mid) out += '<circle cx="' + mid.x + '" cy="' + mid.y + '" r="2.2" class="ttDecorDot"/>';
    out += diamond
      ? '<path d="M' + end.x + ' ' + (end.y - 5) + ' L' + (end.x + 4) + ' ' + end.y + ' L' + end.x + ' ' + (end.y + 5) + ' L' + (end.x - 4) + ' ' + end.y + ' Z" class="ttDecorDiamond"/>'
      : '<circle cx="' + end.x + '" cy="' + end.y + '" r="3" class="ttDecorDot end"/>';
  }
  for (const [x, y] of DECOR_STARS) out += '<circle cx="' + x + '" cy="' + y + '" r="1.5" class="ttDecorStar"/>';
  return '<g class="ttDecorNet" aria-hidden="true">' + out + '</g>';
}

// ---------- 解鎖脈衝：按下 ⬆ 學習／升級 後，等伺服器確認節點等級真的上升才播放 ----------
let ttPulsePending = null; // { id, rank, at }
let ttPulseActive = null; // { id, until }
if (typeof document !== 'undefined' && !globalThis.__ttForgePulseHook) {
  globalThis.__ttForgePulseHook = true;
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (!t || !t.closest) return;
    const up = t.closest('[data-tt-up], [data-tt="up"]');
    if (!up || up.disabled) return;
    const id = up.dataset.ttUp || up.dataset.node;
    if (!id) return;
    const wrap = up.closest('.ttFourWay');
    const nodeEl = wrap && wrap.querySelector('[data-tt-sel="' + CSS.escape(id) + '"]');
    const rank = nodeEl ? Number(nodeEl.dataset.rank || 0) : 0;
    ttPulsePending = { id, rank, at: Date.now() };
  }, true);
}

function astrolabeRingsSvg() {
  const cx = 320, cy = 240;
  let outerTicks = '';
  for (let i = 0; i < 72; i++) {
    const ang = (i / 72) * Math.PI * 2;
    const long = i % 6 === 0;
    const r1 = long ? 206 : 212, r2 = 220;
    outerTicks += '<line x1="' + (cx + Math.cos(ang) * r1).toFixed(1) + '" y1="' + (cy + Math.sin(ang) * r1).toFixed(1) + '" x2="' + (cx + Math.cos(ang) * r2).toFixed(1) + '" y2="' + (cy + Math.sin(ang) * r2).toFixed(1) + '"/>';
  }
  let glyphs = '';
  for (let i = 0; i < 12; i++) {
    const ang = (i / 12) * Math.PI * 2 + Math.PI / 12;
    const x = cx + Math.cos(ang) * 176, y = cy + Math.sin(ang) * 176;
    glyphs += '<path d="M' + x.toFixed(1) + ' ' + (y - 5).toFixed(1) + ' L' + (x + 3.4).toFixed(1) + ' ' + y.toFixed(1) + ' L' + x.toFixed(1) + ' ' + (y + 5).toFixed(1) + ' L' + (x - 3.4).toFixed(1) + ' ' + y.toFixed(1) + ' Z"/>';
  }
  let innerTicks = '';
  for (let i = 0; i < 24; i++) {
    const ang = (i / 24) * Math.PI * 2;
    innerTicks += '<line x1="' + (cx + Math.cos(ang) * 118).toFixed(1) + '" y1="' + (cy + Math.sin(ang) * 118).toFixed(1) + '" x2="' + (cx + Math.cos(ang) * 126).toFixed(1) + '" y2="' + (cy + Math.sin(ang) * 126).toFixed(1) + '"/>';
  }
  return '<g class="ttAstroRing ttAstroRingOuter">'
    + '<circle cx="320" cy="240" r="222" class="ttAstroLine"/>'
    + '<circle cx="320" cy="240" r="204" class="ttAstroLine thin"/>'
    + '<g class="ttAstroTicks">' + outerTicks + '</g>'
    + '</g>'
    + '<g class="ttAstroRing ttAstroRingInner">'
    + '<circle cx="320" cy="240" r="184" class="ttAstroLine dashed"/>'
    + '<circle cx="320" cy="240" r="128" class="ttAstroLine thin"/>'
    + '<circle cx="320" cy="240" r="116" class="ttAstroLine"/>'
    + '<g class="ttAstroGlyphs">' + glyphs + '</g>'
    + '<g class="ttAstroTicks">' + innerTicks + '</g>'
    + '</g>';
}

function astrolabeDustHtml() {
  const pts = [[9, 22], [18, 70], [27, 12], [36, 86], [44, 30], [57, 14], [63, 80], [72, 24], [81, 66], [90, 36], [14, 46], [86, 88], [50, 92], [31, 52], [68, 50], [76, 8]];
  return '<div class="ttAstroDust" aria-hidden="true">' + pts.map((p, i) =>
    '<i style="left:' + p[0] + '%;top:' + p[1] + '%;--d:' + (6 + (i % 5) * 1.7).toFixed(1) + 's;--dl:-' + ((i * 0.9) % 7).toFixed(1) + 's"></i>').join('') + '</div>';
}

export function renderTowerTechTreeHtml(opts) {
  const {
    towerId,
    towerName,
    techNodes,
    materials = {},
    socketedCore = null,
    ownedCoresForTower = [],
    smithDiscount = 0,
    selectedNodeId = null,
    socketPickerOpen = false,
    justSocketed = false,
    compact = false,
    interactive = true,
  } = opts;

  const tr = TOWER_TECH_TREES[towerId];
  if (!tr) return '<div class="ttEmpty">此防禦塔尚無 4 向星盤</div>';

  const nodes = sanitizeTowerTechNodes(towerId, techNodes);
  const states = towerTechNodeStates(towerId, nodes, { materials, smithDiscount });
  const theme = towerThemeColor(towerId);
  const hasCore = !!socketedCore;
  const coreRar = hasCore ? (PLANT_CORE_RARITIES[socketedCore.rarity] || PLANT_CORE_RARITIES.rare) : null;
  const coreStars = hasCore ? Math.max(1, Math.round(Number(socketedCore.stars) || 1)) : 0;

  const allNodes = allTowerTechNodes(towerId);
  const allIds = allNodes.map((n) => n.id);
  const selId = allIds.includes(selectedNodeId) ? selectedNodeId : (tr.a[0]?.id || allIds[0]);
  const selSt = states[selId];
  const unlockedBranches = getUnlockedFeatureBranches(towerId, nodes);
  const inGameChoices = getTowerInGameBranchChoices(towerId, nodes);
  const brDefs = TOWER_BRANCHES[towerId] || {};

  const totalBonus = computeTowerPersonalTechBonus(towerId, nodes);
  const summary = describeTowerPersonalTech(totalBonus);
  const titleTag = towerTechSummaryTitle(totalBonus);

  // 脈衝判定：只有等級真的上升才播放
  let pulseId = null;
  if (ttPulsePending) {
    if (Date.now() - ttPulsePending.at > 4000) ttPulsePending = null;
    else {
      const pst = states[ttPulsePending.id];
      if (pst && pst.rank > ttPulsePending.rank) { ttPulseActive = { id: ttPulsePending.id, until: Date.now() + 1500 }; ttPulsePending = null; }
    }
  }
  // 伺服器更新常會連續重繪兩次，脈衝在 1.5 秒內的重繪都保留
  if (ttPulseActive) {
    if (Date.now() < ttPulseActive.until && states[ttPulseActive.id]) pulseId = ttPulseActive.id;
    else ttPulseActive = null;
  }

  const lineNodes = (lk) => (lk === 'a' ? tr.a : tr[lk]?.nodes) || [];

  // ---------- 四向流光能量導管（古銅雙軌＋已學習色帶＋流動光點） ----------
  const conduit = (p1, p2, active, lit, lk, idx, fog) => {
    const dx = p2.x - p1.x, dy = p2.y - p1.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = (-dy / len) * 3.4, ny = (dx / len) * 3.4;
    const rail = (s) => '<line x1="' + (p1.x + nx * s).toFixed(1) + '" y1="' + (p1.y + ny * s).toFixed(1) + '" x2="' + (p2.x + nx * s).toFixed(1) + '" y2="' + (p2.y + ny * s).toFixed(1) + '" class="ttConduitRail"/>';
    const core = '<line x1="' + p1.x + '" y1="' + p1.y + '" x2="' + p2.x + '" y2="' + p2.y + '" class="ttConduitCore ' + (active ? 'active' : (lit ? 'lit' : '')) + '"/>';
    const flow = active
      ? '<line x1="' + p1.x + '" y1="' + p1.y + '" x2="' + p2.x + '" y2="' + p2.y + '" class="ttConduitFlow" style="animation-delay:-' + (idx * 0.45).toFixed(2) + 's"/>'
      : '';
    return '<g class="ttConduit line-' + lk + ' ' + (active ? 'active' : '') + (fog ? ' fog' : '') + '" style="--lc:' + LINE_META[lk].color + '">' + rail(1) + rail(-1) + core + flow + '</g>';
  };

  let svgEdges = '';
  let nodesMarkup = '';
  let zoneGlow = '';

  const nodeHtml = (n, pos) => {
    const st = states[n.id];
    const isSel = n.id === selId;
    const invested = st.rank > 0;
    const matInfo = MAT_META[st.cost.key] || MAT_META.tree_dew;
    const lm = LINE_META[n.line];
    const isUlt = n.step === 3;
    const isUnlock = n.line !== 'a' && n.step === 1;
    const cls = [
      'ttRadNode', 'is4w', 'forge', 'line-' + n.line, 'step-' + n.step, STEP_SHAPE_CLASS[n.step] || '', 'st-' + st.state,
      invested ? 'invested' : '',
      isSel ? 'selected' : '',
      isUlt ? 'isKeystone' : '',
      isUnlock ? 'isUnlockNode' : '',
      st.state === 'ready' ? 'canLearn' : '',
      (!invested && (st.state === 'locked' || st.state === 'caplock')) ? 'fogged' : '',
      (!invested && n.step === 3 && st.state !== 'ready') ? 'fogFar' : '',
      pulseId === n.id ? 'ttPulse' : '',
    ].filter(Boolean).join(' ');
    let pips = '';
    for (let i = 0; i < n.maxRank; i++) pips += '<i class="' + (i < st.rank ? 'on' : '') + '"></i>';
    return '<button type="button" class="' + cls + '" data-tt-sel="' + n.id + '" data-tt="node" data-node="' + n.id + '" data-rank="' + st.rank + '" data-step="' + n.step + '" style="left:' + (pos.x / 640 * 100).toFixed(2) + '%;top:' + (pos.y / 480 * 100).toFixed(2) + '%;--lc:' + lm.color + '" title="' + esc(n.name) + '（點一下檢視詳情，不會直接升級）">'
      + (isUlt && st.rank >= n.maxRank ? '<span class="ttUltHalo" aria-hidden="true"></span><span class="ttUltCrown" aria-hidden="true">✦</span>' : '')
      + '<span class="ttSelRing" aria-hidden="true"></span>'
      + '<span class="ttNodeShape" aria-hidden="true"></span>'
      + '<span class="ttNodeBody">'
      + '<span class="ttNodeIco">' + n.icon + '</span>'
      + '<span class="ttNodeName">' + esc(n.name) + '</span>'
      + '<span class="ttNodePips" aria-label="' + st.rank + '/' + n.maxRank + '">' + pips + '</span>'
      + '</span>'
      + '<span class="ttNodeRank">' + st.rank + '/' + n.maxRank + '</span>'
      + (st.state !== 'max' ? '<span class="ttNodeCost" style="--mc:' + matInfo.color + '">' + matInfo.icon + st.cost.amount + '</span>' : '<span class="ttNodeCost isMax">MAX</span>')
      + (pulseId === n.id ? '<span class="ttPulseWave" aria-hidden="true"></span><span class="ttPulseWave w2" aria-hidden="true"></span>' : '')
      + '</button>';
  };

  for (const lk of ['a', 'b', 'c', 'd']) {
    const arr = lineNodes(lk);
    const pts = FOUR_WAY_POS[lk];
    const lineOn = lk === 'a' ? arr.some((n) => (states[n.id]?.rank || 0) > 0) : unlockedBranches.includes(lk);
    // 區域柔光沿著該分支斜向星座的中段
    const mid = pts[1];
    zoneGlow += '<ellipse cx="' + mid.x + '" cy="' + mid.y + '" rx="120" ry="78" class="ttZoneGlow ' + (lineOn ? 'on' : '') + '" style="--lc:' + LINE_META[lk].color + '"/>';
    arr.forEach((n, idx) => {
      const prevPt = idx === 0 ? FOUR_WAY_POS.center : pts[idx - 1];
      const st = states[n.id];
      const active = !!(st && st.rank > 0);
      const lit = lk === 'a' || unlockedBranches.includes(lk);
      // 迷霧：這段導管通往的節點尚未學習、且目前也還不能學（前置未完成／名額滿）→ 外段暗霧
      const fog = !active && !!st && (st.state === 'locked' || st.state === 'caplock');
      svgEdges += conduit(prevPt, pts[idx], active, lit, lk, idx, fog);
      nodesMarkup += nodeHtml(n, pts[idx]);
    });
  }
  svgEdges = decorConstellationSvg() + svgEdges;

  // ---------- 四角流派角卡（點擊只聚焦該分支第 1 格） ----------
  // 斜向四象限展開後，四張流派標籤卡改貼在上下左右四條軸線的留白處（上 A／右 B／下 C／左 D）
  const branchCard = (lk) => {
    const lm = LINE_META[lk];
    const br = brDefs[lk];
    const treeBr = lk === 'a' ? null : tr[lk];
    const first = lineNodes(lk)[0];
    const isUnl = lk === 'a' || unlockedBranches.includes(lk);
    const isCapBlocked = lk !== 'a' && !isUnl && unlockedBranches.length >= TOWER_TECH_MAX_BRANCHES;
    const name = lk === 'a' ? '常駐基礎' : (br ? br.name : (treeBr?.branchName || lm.label));
    const tags = lk === 'a' ? ['🛡️ 常駐強化', '♾️ 不佔名額'] : branchRoleTags(treeBr?.role || br?.role || '');
    const status = lk === 'a' ? '常駐生效' : (isUnl ? '已啟動' : (isCapBlocked ? '名額已滿' : '可解鎖'));
    const stCls = lk === 'a' ? 'perm' : (isUnl ? 'on' : (isCapBlocked ? 'cap' : 'avail'));
    const focused = selSt && selSt.node.line === lk;
    const ranks = lineNodes(lk).reduce((s, n) => s + (states[n.id]?.rank || 0), 0);
    const maxRanks = lineNodes(lk).reduce((s, n) => s + n.maxRank, 0);
    return '<button type="button" class="ttAxisBadge ttCornerCard ttEdge-' + lk + ' line-' + lk + ' ' + stCls + (focused ? ' focused' : '') + '" style="--lc:' + lm.color + '"'
      + (first ? ' data-tt-sel="' + first.id + '" data-tt="node" data-node="' + first.id + '"' : '')
      + ' title="點擊聚焦 ' + esc(lm.short) + ' 線第 1 格（只選取檢視，不會直接升級）">'
      + '<span class="ttCornerHead"><b class="ttCornerLetter">' + lm.short + '</b><b class="ttCornerName">' + esc(name) + '</b><em class="ttCornerProg">' + ranks + '/' + maxRanks + '</em></span>'
      + '<span class="ttCornerTags">' + tags.map((t) => '<i>' + esc(t) + '</i>').join('') + '</span>'
      + '<span class="ttCornerState"><i class="ttStateLamp"></i>' + status + '</span>'
      + '</button>';
  };
  const axisBadgesHtml = ['a', 'b', 'c', 'd'].map(branchCard).join('');

  // ---------- 中央植核核心槽：多層鍛造魔導核心圓環 ----------
  const branchDots = ['b', 'c', 'd'].map((lk) => '<i class="' + (unlockedBranches.includes(lk) ? 'on' : '') + '" style="--lc:' + LINE_META[lk].color + '" title="' + lk.toUpperCase() + '"></i>').join('');
  const coreInner = (hasCore
    ? '<span class="ttCoreStars">' + '★'.repeat(Math.min(PLANT_CORE_MAX_STARS, coreStars)) + '</span>'
    : '')
    + '<span class="ttCoreEmblem">' + renderTowerIconSvg(towerId, { cls: 'ttCoreTowerIco' }) + '</span>'
    + (hasCore
      ? '<span class="ttCoreName">' + esc(socketedCore.name) + '</span>'
      : '<span class="ttEmptyLabel">🌱 植核槽</span><span class="ttEmptyHint">' + (ownedCoresForTower.length ? '可嵌 ' + ownedCoresForTower.length : '空槽') + '</span>');
  const centerHtml = '<button type="button" class="ttCenterSocket is4w forge ' + (hasCore ? 'filled' : 'empty') + (justSocketed ? ' ttSocketBloom' : '') + (pulseId ? ' ttCorePulse' : '') + '" data-tactt="toggle-socket" style="--corec:' + (hasCore ? coreRar.color : theme) + ';--tt-theme:' + theme + '" title="' + (hasCore ? '點擊更換或卸下此塔植核' : '點擊嵌入此塔植核（選配）') + '">'
    + '<span class="ttCoreRingOuter" aria-hidden="true"></span>'
    + '<span class="ttCoreRingMid" aria-hidden="true"></span>'
    + '<span class="ttCoreHalo" aria-hidden="true"></span>'
    + coreInner
    + '<span class="ttCoreBranchBadge" title="B/C/D 特色分支已啟動 ' + unlockedBranches.length + ' / ' + TOWER_TECH_MAX_BRANCHES + '"><span class="ttCoreBranchDots">' + branchDots + '</span>已啟動 ' + unlockedBranches.length + '/' + TOWER_TECH_MAX_BRANCHES + '</span>'
    + (pulseId ? '<span class="ttPulseWave core" aria-hidden="true"></span><span class="ttPulseWave core w2" aria-hidden="true"></span>' : '')
    + '</button>';

  // 局內 Lv.3 分支提示：放在頂部正中央（A 線第 3 格上方空間不足時由 CSS 隱藏）
  const statusPillsHtml = '<div class="ttStageStatusPill ' + (unlockedBranches.length >= TOWER_TECH_MAX_BRANCHES ? 'full' : '') + '">'
    + '<span>局內 Lv.3：' + (inGameChoices.length ? inGameChoices.map((k) => '<b style="color:' + (LINE_META[k]?.color || '#e6b85c') + '">' + k.toUpperCase() + ' ' + esc((brDefs[k] && brDefs[k].name) || (k === 'a' ? '原版強化' : '')) + '</b>').join(' ＋ ') : '—') + '</span>'
    + '</div>';

  let pickerHtml = '';
  if (socketPickerOpen) {
    const coreOpts = ownedCoresForTower.map((c) => {
      const cr = PLANT_CORE_RARITIES[c.rarity] || PLANT_CORE_RARITIES.rare;
      const cur = hasCore && socketedCore.id === c.id;
      return '<button type="button" class="ttPickItem ' + (cur ? 'current' : '') + '" data-tactt="do-socket" data-core-id="' + esc(c.id) + '" style="--rc:' + cr.color + '">'
        + '<b>🌱 ' + esc(c.name) + '</b>'
        + '<span>' + esc(cr.name) + ' · ★' + (c.stars || 1) + ' · 倍率 ×' + c.basePower + '</span>'
        + '<em>' + (cur ? '已嵌入' : '點此嵌入') + '</em>'
        + '</button>';
    }).join('');
    pickerHtml = '<div class="ttSocketPicker">'
      + '<div class="ttPickHead">'
      + '<span>🌱 選擇要嵌入「' + esc(towerName) + '」星盤中央的植核（4 向星盤進度跟塔走，換核不掉點）</span>'
      + '<button type="button" class="ttPickClose" data-tactt="toggle-socket">✕</button>'
      + '</div>'
      + (ownedCoresForTower.length
        ? '<div class="ttPickGrid">' + coreOpts + '</div>'
        : '<div class="ttPickEmpty">目前背包裡還沒有「' + esc(towerName) + '」的植核。<button type="button" class="ttGoForgeBtn" data-tactt="go-forge">🔮 前往鐵匠鋪開魔核</button></div>')
      + (hasCore ? '<div class="ttPickFoot"><button type="button" class="ttUnsocketBtn" data-tactt="do-socket" data-core-id="">卸下目前植核</button></div>' : '')
      + '</div>';
  }

  // ---------- 右側：羊皮紙符文鍛造卡（鐵律：點擊節點僅檢視，按 ⬆ 學習/升級 按鈕才真正升級） ----------
  let inspectorHtml = '';
  if (selSt) {
    const n = selSt.node;
    const lm = LINE_META[n.line];
    const br = brDefs[n.line];
    const treeBr = n.line === 'a' ? null : tr[n.line];
    const matInfo = MAT_META[selSt.cost.key] || MAT_META.tree_dew;
    const branchName = n.line === 'a' ? '常駐基礎' : (br ? br.name : (treeBr?.branchName || '特色分支'));
    const tags = n.line === 'a' ? ['🛡️ 常駐強化', '♾️ 不佔名額'] : branchRoleTags(treeBr?.role || br?.role || '');
    const roleText = n.line === 'a' ? '永久生效・不佔分支額度' : (treeBr?.role || '');
    const curEff = formatNodeRankEffect(towerId, n, selSt.rank);
    const nextEff = selSt.rank < n.maxRank ? formatNodeRankEffect(towerId, n, selSt.rank + 1) : '';
    const chk = checkTowerTechMaterialUpgrade(towerId, nodes, n.id, { materials, smithDiscount });
    const canUp = interactive && chk.ok;
    const isUnlockBtn = n.line !== 'a' && n.step === 1 && selSt.rank === 0;
    const btnLabel = selSt.state === 'max' ? '✨ 已達滿級' : (isUnlockBtn ? '⬆ 學習 / 解鎖分支' : '⬆ 學習 / 升級');
    let dots = '';
    for (let i = 1; i <= n.maxRank; i++) dots += '<i class="' + (i <= selSt.rank ? 'on' : (i === selSt.rank + 1 && selSt.state !== 'locked' && selSt.state !== 'caplock' ? 'next' : '')) + '"></i>';
    const enough = selSt.have >= selSt.cost.amount;
    const stateText = { max: '已達滿級', ready: '可學習', poor: '素材不足', locked: '尚未解鎖', caplock: '分支名額已滿' }[selSt.state] || '';
    const stepShort = ((STEP_LABELS[n.step] || '').split('·')[1] || '').trim();

    inspectorHtml = '<div class="ttInspect ttRuneCard" data-tt-inspect="' + n.id + '" style="--lc:' + lm.color + '">'
      + '<div class="ttRuneHead">'
      + '<div class="ttRuneIco ' + (STEP_SHAPE_CLASS[n.step] || '') + '"><span class="ttNodeShape" aria-hidden="true"></span><span class="ttRuneIcoGlyph">' + n.icon + '</span></div>'
      + '<div class="ttRuneTitle">'
      + '<div class="ttInsName">' + esc(n.name) + '</div>'
      + '<div class="ttRuneBadges">'
      + '<span class="ttRuneLineBadge">' + lm.short + '・' + esc(branchName) + '</span>'
      + '<span class="ttRuneStepBadge">' + esc(STEP_SHAPE_LABELS[n.step] || '') + (stepShort ? ' · ' + esc(stepShort) : '') + '</span>'
      + '</div>'
      + '<div class="ttRuneTags">' + tags.map((t) => '<i>' + esc(t) + '</i>').join('') + (roleText ? '<em>' + esc(roleText) + '</em>' : '') + '</div>'
      + '</div>'
      + '</div>'
      + '<div class="ttRuneProgress">'
      + '<span class="ttRuneProgLabel">階級進度</span>'
      + '<span class="ttRuneDots">' + dots + '</span>'
      + '<span class="ttRuneProgTrack"><i style="width:' + Math.round((selSt.rank / Math.max(1, n.maxRank)) * 100) + '%"></i></span>'
      + '<b class="ttInsRank">Lv.' + selSt.rank + ' / ' + n.maxRank + '</b>'
      + '<span class="ttRuneState st-' + selSt.state + '">' + esc(stateText) + '</span>'
      + '</div>'
      + '<div class="ttInsDesc">' + esc(n.desc) + '</div>'
      + '<div class="ttRuneCompare ' + (nextEff ? '' : 'single') + '">'
      + '<div class="ttRuneEff cur"><label>目前效果</label><b>' + esc(curEff) + '</b></div>'
      + (nextEff ? '<div class="ttRuneArrow" aria-hidden="true">➜</div><div class="ttRuneEff next"><label>下一級效果</label><b>' + esc(nextEff) + '</b></div>' : '')
      + '</div>'
      + (selSt.state !== 'max'
        ? '<div class="ttRuneCostRow"><span class="ttRuneCostLabel">升級消耗</span><span class="ttMatCapsule ' + (enough ? 'ok' : 'lack') + '" style="--mc:' + matInfo.color + '">' + matInfo.icon + ' ' + esc(matInfo.name) + ' ×' + selSt.cost.amount + '<em>持有 ' + selSt.have + '</em></span></div>'
        : '')
      + (selSt.note && selSt.state !== 'max' ? '<div class="ttInsNote ' + (selSt.state === 'caplock' ? 'cap' : '') + '">' + esc(selSt.note) + '</div>' : '')
      + (interactive ? '<button type="button" class="ttUpBtn ' + (canUp ? 'can' : '') + (selSt.state === 'max' ? ' maxed' : '') + '" data-tt-up="' + n.id + '" data-tt="up" data-node="' + n.id + '" ' + (canUp ? '' : 'disabled') + '>' + btnLabel + '</button>' : '')
      + '<div class="ttUnifiedNote">⭐ 於星盤解鎖的 2 條特色分支即為局內 Lv.3 升級分支（未滿 2 條自動以 A 線原版強化補位，100% 免費重置）。</div>'
      + '<div class="ttSummaryBox">'
      + '<div class="ttSummaryHead">✨ ' + esc(towerName) + ' 累計星盤加成' + (titleTag ? ' · <b>' + esc(titleTag) + '</b>' : '') + '</div>'
      + (summary.length ? '<div class="ttSummaryTags">' + summary.map((s) => '<span>' + esc(s) + '</span>').join('') + '</div>' : '<div class="ttSummaryEmpty">尚未投入核心素材，點選四向任一節點檢視並升級</div>')
      + '</div>'
      + '</div>';
  }

  return '<div class="ttWrap ttRadialLayout ttFourWay ttForge ' + (compact ? 'compact' : '') + '" style="--tt-theme:' + theme + '" data-tt-pulse="' + (pulseId || '') + '">'
    + '<div class="ttCanvasStage ttFourWayStage ttForgeStage">'
    + '<div class="ttAstroTexture" aria-hidden="true"></div>'
    + astrolabeDustHtml()
    + '<svg class="ttAstroRingsSvg" viewBox="0 0 640 480" preserveAspectRatio="xMidYMid meet" aria-hidden="true">' + astrolabeRingsSvg() + '</svg>'
    + '<svg class="ttRadialSvg" viewBox="0 0 640 480" preserveAspectRatio="none" aria-hidden="true">'
    + '<g class="ttZoneGlows">' + zoneGlow + '</g>'
    + svgEdges
    + '</svg>'
    + axisBadgesHtml
    + '<div class="ttRadialNodes">'
    + centerHtml
    + nodesMarkup
    + '</div>'
    + statusPillsHtml
    + pickerHtml
    + '</div>'
    + inspectorHtml
    + '</div>';
}
