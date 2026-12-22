// ==================== 🗼 防禦塔彩色向量小插畫 ＋ 🌳 防禦塔專屬科技樹（共用元件） ====================
// 供「⭐ 角色與塔場外等級」與之後的「📘 戰術與科技」共用。
//   renderTowerIconSvg(towerId, { size })  → 彩色 SVG 小插畫（含主題色光暈底框）HTML
//   renderTowerTechTreeHtml(opts)          → 由左到右橫向三層科技樹 HTML
//   towerTechNodeStates(towerId, nodes, metaLevel, avail) → 各節點狀態
import { TOWER_DEFS, LOADOUT_TOWERS } from '/shared/world.js';
import {
  TOWER_TECH_TREES, computeTowerPersonalTechBonus, sanitizeTowerTechNodes, towerTechSpentCost,
  towerTechTierInvested, describeTowerPersonalTech, towerTechSummaryTitle,
  TOWER_TECH_TIER2_REQ, TOWER_TECH_TIER3_REQ, TOWER_TECH_TIER3_META_LV,
} from '/shared/tower-tech-trees.js';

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
export function towerTechNodeStates(tk, rawNodes, metaLevel, avail) {
  const tr = TOWER_TECH_TREES[tk];
  if (!tr) return null;
  const nodes = sanitizeTowerTechNodes(tk, rawNodes);
  const t1Inv = towerTechTierInvested(tk, nodes, 1);
  const t2Inv = towerTechTierInvested(tk, nodes, 2);
  const all = [tr.t1[0], tr.t1[1], tr.t2.a, tr.t2.b, tr.t3];
  const info = {};
  for (const n of all) {
    const r = nodes[n.id] || 0;
    let state = 'ok', note = '';
    if (n.tier === 2) {
      const other = n.branch === 'a' ? tr.t2.b : tr.t2.a;
      if ((nodes[other.id] || 0) > 0) { state = 'locked'; note = '🔒 已鎖定（互斥）'; }
      else if (t1Inv < TOWER_TECH_TIER2_REQ) { state = 'locked'; note = '🔒 需第 1 層投入 ' + TOWER_TECH_TIER2_REQ + ' 點'; }
    }
    if (n.tier === 3) {
      if (metaLevel < TOWER_TECH_TIER3_META_LV) { state = 'locked'; note = '🔒 需場外 Lv.' + TOWER_TECH_TIER3_META_LV + ' 解鎖'; }
      else if (t2Inv < TOWER_TECH_TIER3_REQ) { state = 'locked'; note = '🔒 需第 2 層流派投入 ' + TOWER_TECH_TIER3_REQ + ' 點'; }
    }
    if (state === 'ok' && r >= n.maxRank) { state = 'maxed'; note = '★ 已滿級'; }
    else if (state === 'ok' && avail < n.cost) { state = 'poor'; note = '✨ 科技點不足'; }
    else if (state === 'ok') note = r > 0 ? '可升級 ▲（按下方升級鈕）' : '可學習 ▲（按下方學習鈕）';
    info[n.id] = { n, r, state, note };
  }
  return { tr, nodes, all, info, t1Inv, t2Inv };
}

function ttRingSvg(frac, size) {
  const r = size / 2 - 5, c = 2 * Math.PI * r, cx = size / 2;
  return '<svg class="rtRing" viewBox="0 0 ' + size + ' ' + size + '" aria-hidden="true"><circle cx="' + cx + '" cy="' + cx + '" r="' + r + '" class="rtRingBg"/>'
    + (frac > 0 ? '<circle cx="' + cx + '" cy="' + cx + '" r="' + r + '" class="rtRingFg" stroke-dasharray="' + (c * Math.min(1, frac)).toFixed(2) + ' ' + c.toFixed(2) + '" transform="rotate(-90 ' + cx + ' ' + cx + ')"/>' : '')
    + '</svg>';
}

// 由左到右橫向三層：左＝第 1 層基礎、中＝第 2 層流派、右＝第 3 層終極
// opts: { towerId, nodes, metaLevel, avail, selected, interactive=true, attr='data-tt', showDetail=true, maxLevel }
export function renderTowerTechTreeHtml(opts) {
  const tk = opts.towerId;
  const tr = TOWER_TECH_TREES[tk];
  if (!tr) return '';
  const avail = Math.max(0, Number(opts.avail) || 0);
  const st = towerTechNodeStates(tk, opts.nodes, Number(opts.metaLevel) || 1, avail);
  const { nodes, all, info, t1Inv, t2Inv } = st;
  const interactive = opts.interactive !== false;
  const attr = opts.attr || 'data-tt';
  let selId = opts.selected;
  if (!all.some((n) => n.id === selId)) selId = (all.find((n) => (nodes[n.id] || 0) > 0) || tr.t1[0]).id;
  // 座標（viewBox 1000×1000）：欄 x、列 y；節點錨點在徽章中心略上方，讓下方文字不互相壓到
  const X = { 1: 170, 2: 500, 3: 830 };
  const YT = 330, YB = 760, YM = 545;
  const pos = { [tr.t1[0].id]: [X[1], YT], [tr.t1[1].id]: [X[1], YB], [tr.t2.a.id]: [X[2], YT], [tr.t2.b.id]: [X[2], YB], [tr.t3.id]: [X[3], YM] };
  const nodeHtml = (n, tag) => {
    const { r, state } = info[n.id];
    const chosen = n.tier === 2 && r > 0;
    const size = n.tier === 3 ? 76 : n.tier === 2 ? 64 : 60;
    const shape = n.tier === 2 ? '<span class="rtShape rtDiamond"></span>' : '<span class="rtShape rtCircle"></span>';
    const [x, y] = pos[n.id];
    return '<button type="button" class="rtNode ttRn t' + n.tier + ' ' + (n.tier === 2 ? 'rtBranch' : 'rtMain') + ' ' + state + (r > 0 ? ' lit' : '') + (chosen ? ' chosen' : '') + (selId === n.id ? ' sel' : '') + '" '
      + (interactive ? attr + '="node" ' : 'disabled ') + 'data-node="' + n.id + '" style="left:' + (x / 10) + '%;top:' + (y / 10) + '%" title="' + esc(n.name) + '：' + esc(n.desc) + '">'
      + '<span class="rtBadge" style="width:' + size + 'px;height:' + size + 'px">' + (n.tier === 3 ? '<span class="ttHalo"></span>' : '') + ttRingSvg(r / n.maxRank, size)
      + shape + '<span class="rtIco">' + n.icon + (state === 'locked' ? '<span class="ttLockIco">🔒</span>' : '') + '</span>'
      + (selId === n.id ? '<span class="rtSelRing"></span>' : '') + '</span>'
      + '<span class="rtTag">' + tag + '</span><span class="rtName">' + esc(n.name) + '</span><span class="rtLv' + (r > 0 ? ' on' : '') + '">' + r + '/' + n.maxRank + '</span></button>';
  };
  const lit = (cond, d) => cond
    ? '<path d="' + d + '" class="rtLinkGlow"/><path d="' + d + '" class="rtLinkLit"/>'
    : '<path d="' + d + '" class="rtLinkDim"/>';
  const ra = nodes[tr.t2.a.id] || 0, rb = nodes[tr.t2.b.id] || 0;
  const t1a = nodes[tr.t1[0].id] || 0, t1b = nodes[tr.t1[1].id] || 0;
  const t2Open = t1Inv >= TOWER_TECH_TIER2_REQ;
  // 連線接在徽章左右邊緣（徽章約 ±40）
  const L = 215, R2 = 455, R2b = 545, L3 = 785;
  const links = lit(t1a > 0 && t2Open, 'M' + L + ' ' + YT + ' H' + R2)
    + lit(t1b > 0 && t2Open, 'M' + L + ' ' + YB + ' H' + R2)
    + lit(ra > 0, 'M' + R2b + ' ' + YT + ' C' + 660 + ' ' + YT + ' ' + 650 + ' ' + YM + ' ' + L3 + ' ' + YM)
    + lit(rb > 0, 'M' + R2b + ' ' + YB + ' C' + 660 + ' ' + YB + ' ' + 650 + ' ' + YM + ' ' + L3 + ' ' + YM);
  const chip = (tier, x, title, sub) => '<div class="ttTierChip ttTierChipH" style="left:' + x + '%"><b>' + title + '</b><small>' + sub + '</small></div>';
  const canvas = '<div class="rtCanvas ttCanvas ttCanvasH" style="--cc:' + towerThemeColor(tk) + '">'
    + chip(1, X[1] / 10, '第 1 層 · 基礎強化', '投入 ' + t1Inv + ' 點')
    + chip(2, X[2] / 10, '第 2 層 · 流派二選一', '投入 ' + t2Inv + ' 點')
    + chip(3, X[3] / 10, '第 3 層 · 終極專精', '耗 2 點')
    + '<div class="ttFlowArrow" style="left:' + ((X[1] + X[2]) / 20) + '%">▶</div>'
    + '<div class="ttFlowArrow" style="left:' + ((X[2] + X[3]) / 20) + '%">▶</div>'
    + '<div class="ttVsChip ttVsChipH" style="left:' + (X[2] / 10) + '%">或</div>'
    + '<svg class="rtLinks" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">' + links + '</svg>'
    + nodeHtml(tr.t1[0], '基礎 A') + nodeHtml(tr.t1[1], '基礎 B')
    + nodeHtml(tr.t2.a, '流派 A') + nodeHtml(tr.t2.b, '流派 B')
    + nodeHtml(tr.t3, '終極')
    + '</div>';
  if (opts.showDetail === false) return canvas;
  const sel = info[selId];
  const sn = sel.n;
  const selTag = sn.tier === 1 ? '第 1 層 · 基礎強化' : sn.tier === 2 ? '第 2 層 · 流派 ' + sn.branch.toUpperCase() : '第 3 層 · 終極專精';
  let upBtn;
  if (!interactive) upBtn = '';
  else if (sel.state === 'maxed') upBtn = '<button type="button" class="rtUpBtn" disabled>★ 已滿級</button>';
  else if (sel.state === 'locked') upBtn = '<button type="button" class="rtUpBtn" disabled>' + sel.note + '</button>';
  else if (sel.state === 'poor') upBtn = '<button type="button" class="rtUpBtn" disabled>✨ 科技點不足<small>需要 ' + sn.cost + ' 點</small></button>';
  else upBtn = '<button type="button" class="rtUpBtn ttUp" ' + attr + '="up" data-node="' + sn.id + '">⬆ ' + (sel.r > 0 ? '升級' : '學習') + '（' + sn.cost + ' 點）</button>';
  const b = computeTowerPersonalTechBonus(tk, nodes);
  const lines = describeTowerPersonalTech(b);
  return canvas
    + '<div class="rtBar ttBar">'
    + '<div class="rtSelInfo"><span class="rtSelBadge">' + sn.icon + '</span><div class="rtSelTxt"><b>' + esc(sn.name) + '</b> <small>' + selTag + ' · ' + sel.r + '/' + sn.maxRank + '</small>'
    + '<div class="rtCur"><span class="rtLbl">效果</span><span class="rtStat">' + esc(sn.desc) + '</span></div>'
    + '<div class="rtNxt"><span class="rtLbl">狀態</span><span class="ttSelNote ' + sel.state + '">' + sel.note + '</span> · ' + (sn.cost > 1 ? '每級 ' + sn.cost + ' 點' : '每級 1 點') + '</div></div></div>'
    + '<div class="rtBarRight">' + upBtn + '</div>'
    + '</div>'
    + '<div class="ttSummary">' + (b.active ? ('📜 目前生效：<b>' + esc(towerTechSummaryTitle(b)) + '</b> · ' + lines.map(esc).join('、')) : '📜 尚未投入科技點：點選節點後按下方按鈕開始配置這座塔的流派') + '</div>';
}

export { LOADOUT_TOWERS, towerTechSpentCost };

if (typeof window !== 'undefined') {
  window.TowerTechUI = { renderTowerIconSvg, renderTowerTechTreeHtml, towerTechNodeStates, towerThemeColor, TOWER_THEME_COLORS, TOWER_ICON_IDS };
  window.renderTowerIconSvg = renderTowerIconSvg;
  window.renderTowerTechTreeHtml = renderTowerTechTreeHtml;
}
