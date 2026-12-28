// 防禦塔專屬科技樹 UI：360° 中心放射星盤（內圈基礎吃生命樹露、嵌植核長出專屬外圈吃精煉微塵、★3 終極大節點吃領主精魄）
import {
  TOWER_TECH_TREES, TOWER_TECH_MAX_BRANCHES, allTowerTechNodes,
  computeTowerPersonalTechBonus, sanitizeTowerTechNodes,
  getUnlockedFeatureBranches, getTowerInGameBranchChoices,
  describeTowerPersonalTech, towerTechSummaryTitle,
  towerTechNodeMaterialCost, checkTowerTechMaterialUpgrade,
} from '/shared/tower-tech-trees.js';
import { TOWER_DEFS, TOWER_BRANCHES } from '/shared/world.js';
import { PLANT_CORE_RARITIES, PLANT_CORE_MAX_STARS, PLANT_CORE_DEFS, plantCoreAceMechanicMult } from '/shared/plant-cores.js';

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
  a: { key: 'a', label: 'A・常駐基礎', short: 'A', color: '#34d399', dir: 'top-left' },
  b: { key: 'b', label: 'B 特色分支', short: 'B', color: '#fbbf24', dir: 'top-right' },
  c: { key: 'c', label: 'C 特色分支', short: 'C', color: '#e879f9', dir: 'bottom-right' },
  d: { key: 'd', label: 'D 特色分支', short: 'D', color: '#38bdf8', dir: 'bottom-left' },
};

const STEP_LABELS = {
  1: '第 1 格 · 基礎 / 解鎖',
  2: '第 2 格 · 專屬強化',
  3: '第 3 格 · 終極質變',
};
const STEP_SHAPE_CLASS = { 1: 'shape-rune', 2: 'shape-hex', 3: 'shape-orb' };

function formatNodeRankEffect(tk, node, rank) {
  if (!node || rank <= 0) return '尚未學習';
  if (node.line !== 'a' && node.step === 1) {
    const br = (TOWER_BRANCHES[tk] || {})[node.line];
    return br ? '解鎖「' + br.name + '」分支' : '解鎖此特色分支';
  }
  if (!node.per || !Object.keys(node.per).length) return node.desc;
  const fakeNodes = { [node.id]: rank };
  if (node.line !== 'a') {
    const tr = TOWER_TECH_TREES[tk];
    const ln = node.line === 'a' ? tr.a : tr[node.line]?.nodes;
    if (ln && ln[0]) fakeNodes[ln[0].id] = 1;
  }
  const b = computeTowerPersonalTechBonus(tk, fakeNodes);
  const list = describeTowerPersonalTech(b, node.line);
  return list.length ? list.join('、') : node.desc;
}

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

// 🌌 方案 B 極致大星盤座標系統（虛擬畫布 800 × 500，中心 (400, 250)，四周留白確保 100% 零切邊）
export const STAR_WORLD_W = 860;
export const STAR_WORLD_H = 520;
const FOUR_WAY_POS = {
  center: { x: 430, y: 260 },
  a: [{ x: 318, y: 188 }, { x: 212, y: 146 }, { x: 104, y: 96 }],
  b: [{ x: 542, y: 188 }, { x: 648, y: 146 }, { x: 756, y: 96 }],
  c: [{ x: 542, y: 332 }, { x: 648, y: 374 }, { x: 756, y: 424 }],
  d: [{ x: 318, y: 332 }, { x: 212, y: 374 }, { x: 104, y: 424 }],
};

// 解鎖脈衝：按下 ⬆ 學習／升級 後，等伺服器確認節點等級真的上升才播放
let ttPulsePending = null;
let ttPulseActive = null;
if (typeof document !== 'undefined' && !globalThis.__ttForgePulseHook) {
  globalThis.__ttForgePulseHook = true;
  document.addEventListener('click', (e) => {
    const t = e.target;
    if (!t || !t.closest) return;
    const up = t.closest('[data-tt-up], [data-tt="up"]');
    if (!up || up.disabled) return;
    const id = up.dataset.ttUp || up.dataset.node;
    if (!id) return;
    const wrap = up.closest('.ttPlanBWrap');
    const nodeEl = wrap && wrap.querySelector('[data-tt-sel="' + CSS.escape(id) + '"]');
    const rank = nodeEl ? Number(nodeEl.dataset.rank || 0) : 0;
    ttPulsePending = { id, rank, at: Date.now() };
  }, true);
}

function starGridRingsSvg() {
  const cx = 430, cy = 260;
  let ticks = '';
  for (let i = 0; i < 48; i++) {
    const ang = (i / 48) * Math.PI * 2;
    const long = i % 4 === 0;
    const r1 = long ? 202 : 210, r2 = 218;
    ticks += '<line x1="' + (cx + Math.cos(ang) * r1).toFixed(1) + '" y1="' + (cy + Math.sin(ang) * r1).toFixed(1)
      + '" x2="' + (cx + Math.cos(ang) * r2).toFixed(1) + '" y2="' + (cy + Math.sin(ang) * r2).toFixed(1) + '"/>';
  }
  return '<g class="ttBgRings" aria-hidden="true">'
    + '<circle cx="430" cy="260" r="108" />'
    + '<circle cx="430" cy="260" r="176" stroke-dasharray="4 6" />'
    + '<circle cx="430" cy="260" r="218" />'
    + '<line x1="36" y1="260" x2="824" y2="260" stroke-dasharray="3 7" />'
    + '<line x1="430" y1="20" x2="430" y2="500" stroke-dasharray="3 7" />'
    + '<g class="ttBgTicks">' + ticks + '</g>'
    + '</g>';
}

export function renderTowerTechTreeHtml(opts) {
  const {
    towerId,
    towerName,
    towerCat = { icon: '⚔️', name: '主攻', color: '#f87171' },
    techNodes,
    materials = {},
    socketedCore = null,
    ownedCoresForTower = [],
    isAceTower = false,
    smithDiscount = 0,
    selectedNodeId = null,
    drawerMode = null, // null | 'node' | 'core'
    summaryOpen = false,
    resetArmed = false,
    totalRefundMat = 0,
    refundText = '',
    justSocketed = false,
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
  const selId = (drawerMode === 'node' && allIds.includes(selectedNodeId)) ? selectedNodeId : null;
  const selSt = selId ? states[selId] : null;
  const unlockedBranches = getUnlockedFeatureBranches(towerId, nodes);
  const brDefs = TOWER_BRANCHES[towerId] || {};

  const totalBonus = computeTowerPersonalTechBonus(towerId, nodes);
  const summary = describeTowerPersonalTech(totalBonus);
  const titleTag = towerTechSummaryTitle(totalBonus);

  // 脈衝判定
  let pulseId = null;
  if (ttPulsePending) {
    if (Date.now() - ttPulsePending.at > 4000) ttPulsePending = null;
    else {
      const pst = states[ttPulsePending.id];
      if (pst && pst.rank > ttPulsePending.rank) {
        ttPulseActive = { id: ttPulsePending.id, until: Date.now() + 1500 };
        ttPulsePending = null;
      }
    }
  }
  if (ttPulseActive) {
    if (Date.now() < ttPulseActive.until && states[ttPulseActive.id]) pulseId = ttPulseActive.id;
    else ttPulseActive = null;
  }

  const lineNodes = (lk) => (lk === 'a' ? tr.a : tr[lk]?.nodes) || [];

  // 四向連線：已點亮 2px 亮色實線，未解鎖低對比 #2c364c
  let svgEdges = '';
  let nodesMarkup = '';

  const nodeHtml = (n, pos) => {
    const st = states[n.id];
    const isSel = n.id === selId;
    const invested = st.rank > 0;
    const matInfo = MAT_META[st.cost.key] || MAT_META.tree_dew;
    const lm = LINE_META[n.line];
    const isUlt = n.step === 3;
    const curEff = formatNodeRankEffect(towerId, n, st.rank);
    const nextEff = st.rank < n.maxRank ? formatNodeRankEffect(towerId, n, st.rank + 1) : '';
    const tipEff = st.rank >= n.maxRank ? ('滿級：' + curEff) : (st.rank > 0 ? (curEff + ' → ' + nextEff) : ('下一級：' + nextEff));
    const cls = [
      'ttPlanBNode', 'line-' + n.line, 'step-' + n.step, STEP_SHAPE_CLASS[n.step] || '', 'st-' + st.state,
      invested ? 'invested' : '',
      isSel ? 'selected' : '',
      isUlt ? 'isKeystone' : '',
      st.state === 'ready' ? 'canLearn' : '',
      (!invested && (st.state === 'locked' || st.state === 'caplock')) ? 'fogged' : '',
      pulseId === n.id ? 'ttPulse' : '',
    ].filter(Boolean).join(' ');
    let pips = '';
    for (let i = 0; i < n.maxRank; i++) pips += '<i class="' + (i < st.rank ? 'on' : '') + '"></i>';
    return '<button type="button" class="' + cls + '"'
      + ' data-tt-sel="' + n.id + '" data-tt="node" data-node="' + n.id + '" data-rank="' + st.rank + '" data-step="' + n.step + '"'
      + ' data-tip-name="' + esc(n.name) + '" data-tip-rank="' + st.rank + '/' + n.maxRank + '" data-tip-eff="' + esc(tipEff) + '"'
      + ' style="left:' + pos.x + 'px;top:' + pos.y + 'px;--lc:' + lm.color + '">'
      + '<span class="ttPbRing" aria-hidden="true"></span>'
      + '<span class="ttPbBody">'
      + '<span class="ttPbIco">' + n.icon + '</span>'
      + '<span class="ttPbName">' + esc(n.name) + '</span>'
      + '<span class="ttPbPips">' + pips + '</span>'
      + '</span>'
      + '<span class="ttPbRank">' + st.rank + '/' + n.maxRank + '</span>'
      + (st.state !== 'max'
        ? '<span class="ttPbCost" style="--mc:' + matInfo.color + '">' + matInfo.icon + st.cost.amount + '</span>'
        : '<span class="ttPbCost isMax">MAX</span>')
      + '</button>';
  };

  for (const lk of ['a', 'b', 'c', 'd']) {
    const arr = lineNodes(lk);
    const pts = FOUR_WAY_POS[lk];
    const lm = LINE_META[lk];
    arr.forEach((n, idx) => {
      const prevPt = idx === 0 ? FOUR_WAY_POS.center : pts[idx - 1];
      const curPt = pts[idx];
      const st = states[n.id];
      const prevSt = idx > 0 ? states[arr[idx - 1].id] : null;
      const active = (st?.rank || 0) > 0;
      const readyEdge = !active && (idx === 0 || (prevSt?.rank || 0) > 0) && st?.state === 'ready';
      svgEdges += '<line x1="' + prevPt.x + '" y1="' + prevPt.y + '" x2="' + curPt.x + '" y2="' + curPt.y + '"'
        + ' class="ttPbEdge ' + (active ? 'active' : (readyEdge ? 'ready' : 'locked')) + '"'
        + ' style="--lc:' + lm.color + '" />';
      nodesMarkup += nodeHtml(n, curPt);
    });
  }

  // ---------- 中央植核核心節點（3D 塔縮圖 ＋ 專屬植核像素小插圖，零 🌱 emoji） ----------
  const coreImgUrl = '/ui/cores/' + encodeURIComponent(towerId) + '.png';
  const towerImgUrl = '/ui/towers/' + encodeURIComponent(towerId) + '.png';
  const branchDots = ['b', 'c', 'd'].map((lk) =>
    '<i class="' + (unlockedBranches.includes(lk) ? 'on' : '') + '" style="--lc:' + LINE_META[lk].color + '" title="' + lk.toUpperCase() + '"></i>'
  ).join('');
  const centerHtml = '<button type="button" class="ttPlanBCore ' + (hasCore ? 'filled' : 'empty') + (drawerMode === 'core' ? ' selected' : '') + (justSocketed ? ' ttSocketBloom' : '') + '"'
    + ' data-tactt="open-core-drawer"'
    + ' style="left:' + FOUR_WAY_POS.center.x + 'px;top:' + FOUR_WAY_POS.center.y + 'px;--corec:' + (hasCore ? coreRar.color : '#64748b') + ';--tt-theme:' + theme + '"'
    + ' title="' + (hasCore ? '點擊在右側抽屜更換或卸下植核' : '點擊在右側抽屜嵌入植核') + '">'
    + '<span class="ttCoreOuterRing" aria-hidden="true"></span>'
    + '<span class="ttCoreArtRow">'
    + '<img class="ttCoreTowerImg" src="' + towerImgUrl + '" alt="' + esc(towerName) + '" />'
    + '<img class="ttCorePixelImg' + (hasCore ? '' : ' ghost') + '" src="' + coreImgUrl + '" alt="植核" />'
    + '</span>'
    + (hasCore
      ? '<span class="ttCoreStars">' + '★'.repeat(Math.min(PLANT_CORE_MAX_STARS, coreStars)) + '</span>'
        + '<span class="ttCoreShortName">' + esc(socketedCore.name) + '</span>'
      : '<span class="ttCoreEmptyTag">' + (ownedCoresForTower.length ? '可嵌 ' + ownedCoresForTower.length + ' 顆' : '未嵌植核') + '</span>')
    + '<span class="ttCoreBranchDots" title="已啟動特色分支 ' + unlockedBranches.length + '/' + TOWER_TECH_MAX_BRANCHES + '">' + branchDots + '</span>'
    + '</button>';

  // ---------- 四象限輕量角落徽章 ----------
  const quadBadgesHtml = ['a', 'b', 'c', 'd'].map((lk) => {
    const lm = LINE_META[lk];
    const br = brDefs[lk];
    const treeBr = lk === 'a' ? null : tr[lk];
    const first = lineNodes(lk)[0];
    const isUnl = lk === 'a' || unlockedBranches.includes(lk);
    const name = lk === 'a' ? '常駐基礎' : (br ? br.name : (treeBr?.branchName || lm.label));
    const ranks = lineNodes(lk).reduce((s, n) => s + (states[n.id]?.rank || 0), 0);
    const maxRanks = lineNodes(lk).reduce((s, n) => s + n.maxRank, 0);
    const focused = selSt && selSt.node.line === lk;
    return '<button type="button" class="ttQuadBadge quad-' + lk + (isUnl ? ' on' : '') + (focused ? ' focused' : '') + '"'
      + ' style="--lc:' + lm.color + '"'
      + (first ? ' data-tt-sel="' + first.id + '"' : '')
      + ' title="點擊檢視 ' + lm.short + ' 線第 1 格">'
      + '<b class="ttQuadLetter">' + lm.short + '</b>'
      + '<span class="ttQuadName">' + esc(name) + '</span>'
      + '<em class="ttQuadProg">' + ranks + '/' + maxRanks + '</em>'
      + '</button>';
  }).join('');

  // ---------- 左上浮動塔名標籤 ----------
  const towerBadgeHtml = '<div class="ttStageTowerBadge">'
    + '<img class="ttStageTowerImg" src="' + towerImgUrl + '" alt="" />'
    + '<div class="ttStageTowerInfo">'
    + '<div class="ttStageTowerRow"><b>' + esc(towerName) + '</b>'
    + '<span class="ttStageCatPill" style="--catc:' + towerCat.color + '">' + esc(towerCat.name) + '</span></div>'
    + '<div class="ttStageSubRow">'
    + '<span class="ttStageBrCount">特色分支 ' + unlockedBranches.length + '/' + TOWER_TECH_MAX_BRANCHES + '</span>'
    + (hasCore
      ? '<button type="button" class="ttStageAceBtn' + (isAceTower ? ' active' : '') + '" data-tactt="set-ace"' + (isAceTower ? ' disabled' : '') + '>'
        + (isAceTower ? '👑 王牌塔' : '👑 設為王牌') + '</button>'
      : '')
    + '</div></div></div>';

  // ---------- 右上 3 顆浮動小按鈕（置中／累計加成／重置天賦） ----------
  const controlsHtml = '<div class="ttStageControls">'
    + '<button type="button" class="ttCtrlBtn" data-tactt="recenter" title="重置縮放並置中星盤">◎ 置中</button>'
    + '<button type="button" class="ttCtrlBtn' + (summaryOpen ? ' active' : '') + '" data-tactt="toggle-summary" title="檢視此塔累計星盤加成">📊 累計加成</button>'
    + '<button type="button" class="ttCtrlBtn danger' + (resetArmed ? ' armed' : '') + '" data-tactt="reset"' + (totalRefundMat > 0 ? '' : ' disabled') + ' title="100% 返還已投入素材">'
    + (resetArmed ? '⚠ 確認重置 (' + refundText + ')' : '↺ 重置天賦')
    + '</button>'
    + '</div>';

  // ---------- 累計加成 Popover ----------
  const summaryPopHtml = summaryOpen
    ? '<div class="ttSummaryPopover">'
      + '<div class="ttSumPopHead"><span>✨ ' + esc(towerName) + ' 累計星盤加成' + (titleTag ? ' · <b>' + esc(titleTag) + '</b>' : '') + '</span>'
      + '<button type="button" class="ttSumPopClose" data-tactt="toggle-summary" aria-label="關閉">✕</button></div>'
      + (summary.length
        ? '<div class="ttSumPopTags">' + summary.map((s) => '<span>' + esc(s) + '</span>').join('') + '</div>'
        : '<div class="ttSumPopEmpty">尚未投入素材，點選任一節點即可開始學習。</div>')
      + '<div class="ttSumPopNote">星盤解鎖的 2 條特色分支會自動作為局內 Lv.3 升級分支，隨時可免費重置。</div>'
      + '</div>'
    : '';

  // ---------- 右側滑出浮動抽屜（深藍灰石板底 #1a2232，零米白） ----------
  let drawerInnerHtml = '';
  if (drawerMode === 'node' && selSt) {
    const n = selSt.node;
    const lm = LINE_META[n.line];
    const br = brDefs[n.line];
    const treeBr = n.line === 'a' ? null : tr[n.line];
    const matInfo = MAT_META[selSt.cost.key] || MAT_META.tree_dew;
    const branchShort = n.line === 'a' ? 'A 常駐' : (lm.short + ' ' + (br ? br.name : (treeBr?.branchName || '特色')));
    const curEff = formatNodeRankEffect(towerId, n, selSt.rank);
    const nextEff = selSt.rank < n.maxRank ? formatNodeRankEffect(towerId, n, selSt.rank + 1) : '';
    const chk = checkTowerTechMaterialUpgrade(towerId, nodes, n.id, { materials, smithDiscount });
    const canUp = interactive && chk.ok;
    const isUnlockBtn = n.line !== 'a' && n.step === 1 && selSt.rank === 0;
    const btnLabel = selSt.state === 'max' ? '✨ 已達滿級' : (isUnlockBtn ? '⬆ 學習 / 解鎖分支' : '⬆ 學習 / 升級');
    let dots = '';
    for (let i = 1; i <= n.maxRank; i++) {
      dots += '<i class="' + (i <= selSt.rank ? 'on' : (i === selSt.rank + 1 && selSt.state !== 'locked' && selSt.state !== 'caplock' ? 'next' : '')) + '"></i>';
    }
    const enough = selSt.have >= selSt.cost.amount;

    drawerInnerHtml = '<div class="ttDrawerContent" data-tt-inspect="' + n.id + '" style="--lc:' + lm.color + '">'
      // 1. 圖示＋節點名稱＋1 顆精簡分支標籤＋收起 ×
      + '<div class="ttDrawerHead">'
      + '<div class="ttDrawerIco">' + n.icon + '</div>'
      + '<div class="ttDrawerTitleBox">'
      + '<div class="ttDrawerName">' + esc(n.name) + '</div>'
      + '<span class="ttDrawerBranchTag">' + esc(branchShort) + '</span>'
      + '</div>'
      + '<button type="button" class="ttDrawerClose" data-tactt="close-drawer" title="收起抽屜">✕</button>'
      + '</div>'
      // 2. 進度圓點
      + '<div class="ttDrawerProgRow">'
      + '<span class="ttDrawerDots">' + dots + '</span>'
      + '<b class="ttDrawerProg">' + selSt.rank + '/' + n.maxRank + '</b>'
      + '</div>'
      // 3. 單行清晰數值對比（變強數值亮綠 #4ade80）
      + '<div class="ttDrawerStatBox">'
      + '<div class="ttDrawerStatLabel">效果對比</div>'
      + (selSt.state === 'max'
        ? '<div class="ttDrawerStatLine"><span class="ttStatGreen">' + esc(curEff) + '</span></div>'
        : '<div class="ttDrawerStatLine"><span class="ttStatCur">' + esc(curEff) + '</span><span class="ttStatArrow">→</span><span class="ttStatGreen">' + esc(nextEff) + '</span></div>')
      + (n.desc ? '<div class="ttDrawerDesc">' + esc(n.desc) + '</div>' : '')
      + '</div>'
      // 4. 升級消耗
      + (selSt.state !== 'max'
        ? '<div class="ttDrawerCostBox">'
          + '<span class="ttDrawerCostLbl">升級消耗</span>'
          + '<span class="ttDrawerCostVal' + (enough ? ' ok' : ' lack') + '" style="--mc:' + matInfo.color + '">'
          + matInfo.icon + ' ' + esc(matInfo.name) + ' <b>' + selSt.cost.amount + '</b>'
          + '<small>（持有 ' + selSt.have + '）</small></span>'
          + '</div>'
        : '')
      + (selSt.note && selSt.state !== 'max' ? '<div class="ttDrawerNote ' + (selSt.state === 'caplock' ? 'cap' : '') + '">' + esc(selSt.note) + '</div>' : '')
      // 5. 亮綠立體按鈕
      + (interactive
        ? '<button type="button" class="ttDrawerUpBtn' + (canUp ? ' can' : '') + (selSt.state === 'max' ? ' maxed' : '') + '"'
          + ' data-tt-up="' + n.id + '" data-tt="up" data-node="' + n.id + '"' + (canUp ? '' : ' disabled') + '>'
          + btnLabel + '</button>'
        : '')
      + '</div>';
  } else if (drawerMode === 'core') {
    const tDef = PLANT_CORE_DEFS[towerId] || {};
    const mechSummary = tDef.summary || '裝配後啟動此塔專屬戰鬥改寫機制。';
    const sortedCores = [...ownedCoresForTower].sort((a, b) => {
      const ae = socketedCore && a.id === socketedCore.id ? 1 : 0;
      const be = socketedCore && b.id === socketedCore.id ? 1 : 0;
      if (be !== ae) return be - ae;
      return (b.stars || 1) - (a.stars || 1);
    });
    const listHtml = sortedCores.length
      ? sortedCores.map((c) => {
        const cr = PLANT_CORE_RARITIES[c.rarity] || PLANT_CORE_RARITIES.rare;
        const eq = socketedCore && socketedCore.id === c.id;
        const stN = Math.max(1, Math.round(Number(c.stars) || 1));
        const mult = typeof plantCoreAceMechanicMult === 'function' ? plantCoreAceMechanicMult(c) : 1;
        const multTxt = stN >= 5 ? ('×' + mult.toFixed(2) + ' (+35%)') : ('×' + mult.toFixed(2));
        return '<button type="button" class="ttCoreDrawerCard' + (eq ? ' equipped' : '') + '" data-tactt="do-socket" data-core-id="' + esc(c.id) + '" style="--rc:' + cr.color + '">'
          + '<span class="ttCoreCardFrame"><img class="ttCoreCardImg" src="' + coreImgUrl + '" alt="" /></span>'
          + '<span class="ttCoreCardBody">'
          + '<span class="ttCoreCardTop"><b>' + esc(c.name) + '</b><em class="ttCoreCardStars">★' + stN + '</em></span>'
          + '<span class="ttCoreCardMeta"><i style="color:' + cr.color + '">' + esc(cr.name) + '</i> · 倍率 <b class="ttStatGreen">' + multTxt + '</b></span>'
          + '<span class="ttCoreCardSum">' + esc(c.summary || mechSummary) + '</span>'
          + '</span>'
          + '<span class="ttCoreCardAction">' + (eq ? '已嵌入' : '嵌入') + '</span>'
          + '</button>';
      }).join('')
      : '<div class="ttCoreDrawerEmpty">'
        + '<img class="ttCoreEmptyImg" src="' + coreImgUrl + '" alt="" />'
        + '<p>背包中尚未擁有「' + esc(towerName) + '」專屬植核</p>'
        + '<button type="button" class="ttCoreGoForgeBtn" data-tactt="go-forge">🔨 前往鐵匠鋪鑑定</button>'
        + '</div>';

    drawerInnerHtml = '<div class="ttDrawerContent isCoreMode">'
      + '<div class="ttDrawerHead">'
      + '<div class="ttDrawerIco isCore"><img src="' + coreImgUrl + '" alt="" /></div>'
      + '<div class="ttDrawerTitleBox">'
      + '<div class="ttDrawerName">嵌入／更換植核</div>'
      + '<span class="ttDrawerBranchTag">' + esc(towerName) + ' · 持有 ' + ownedCoresForTower.length + ' 顆</span>'
      + '</div>'
      + '<button type="button" class="ttDrawerClose" data-tactt="close-drawer" title="收起抽屜">✕</button>'
      + '</div>'
      + '<div class="ttCoreDrawerList">' + listHtml + '</div>'
      + '<button type="button" class="ttDrawerUnmountBtn" data-tactt="do-socket" data-core-id=""' + (hasCore ? '' : ' disabled') + '>卸下目前植核</button>'
      + '</div>';
  }

  const drawerHtml = '<aside class="ttFloatDrawer' + (drawerMode ? ' open' : '') + '" aria-hidden="' + (drawerMode ? 'false' : 'true') + '">'
    + drawerInnerHtml
    + '</aside>';

  return '<div class="ttPlanBWrap" style="--tt-theme:' + theme + '" data-tt-pulse="' + (pulseId || '') + '">'
    + '<div class="ttCanvasStage ttPlanBStage" id="ttPlanBStage">'
    + '<div class="ttStarWorld" id="ttStarWorld">'
    + '<svg class="ttStarSvg" viewBox="0 0 ' + STAR_WORLD_W + ' ' + STAR_WORLD_H + '" aria-hidden="true">'
    + starGridRingsSvg()
    + '<g class="ttPbEdges">' + svgEdges + '</g>'
    + '</svg>'
    + '<div class="ttStarNodes">' + centerHtml + nodesMarkup + '</div>'
    + '</div>'
    + towerBadgeHtml
    + controlsHtml
    + summaryPopHtml
    + quadBadgesHtml
    + '<div class="ttHoverTip hidden" id="ttHoverTip" aria-hidden="true"></div>'
    + drawerHtml
    + '</div>'
    + '</div>';
}
