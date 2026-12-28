// 防禦塔專屬科技樹 UI：360° 中心放射星盤（內圈基礎吃生命樹露、嵌植核長出專屬外圈吃精煉微塵、★3 終極大節點吃領主精魄）
import {
  TOWER_TECH_TREES, computeTowerPersonalTechBonus, sanitizeTowerTechNodes,
  towerTechTierInvested, describeTowerPersonalTech, towerTechSummaryTitle,
  TOWER_TECH_TIER2_REQ, TOWER_TECH_TIER3_REQ, TOWER_TECH_ULTIMATE_STAR_REQ,
  towerTechNodeMaterialCost, checkTowerTechMaterialUpgrade,
} from '/shared/tower-tech-trees.js';
import { TOWER_DEFS } from '/shared/world.js';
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

// 計算該塔每個科技節點的素材制狀態（支援未嵌核隱藏外圈、★3 解鎖終極大節點、植核工匠折扣）
export function towerTechNodeStates(tk, rawNodes, opts = {}) {
  const tr = TOWER_TECH_TREES[tk];
  if (!tr) return {};
  const nodes = sanitizeTowerTechNodes(tk, rawNodes);
  const materials = opts.materials || {};
  const socketedCore = opts.socketedCore || null;
  const smithDiscount = Number(opts.smithDiscount) || 0;
  const t1Inv = towerTechTierInvested(tk, nodes, 1);
  const t2Inv = towerTechTierInvested(tk, nodes, 2);
  const out = {};
  const all = [...tr.t1, tr.t2.a, tr.t2.b, tr.t3];
  for (const n of all) {
    const rank = nodes[n.id] || 0;
    const nextRank = Math.min(n.maxRank, rank + 1);
    const cost = towerTechNodeMaterialCost(n, nextRank, smithDiscount);
    const have = Math.max(0, Math.floor(Number(materials[cost.key]) || 0));
    let state = 'ready';
    let note = '';
    if (rank >= n.maxRank) {
      state = 'max';
      note = '已達滿級';
    } else if (n.tier === 2) {
      if (!socketedCore) { state = 'dormant'; note = '🌱 嵌入此塔植核後長出專屬外圈分枝'; }
      else if (t1Inv < TOWER_TECH_TIER2_REQ) { state = 'locked'; note = `🔒 需內圈基礎分枝投入 ${TOWER_TECH_TIER2_REQ} 級（目前 ${t1Inv}）`; }
      else if (have < cost.amount) { state = 'poor'; note = `${MAT_META[cost.key].icon} ${MAT_META[cost.key].name}不足（需 ${cost.amount}，現有 ${have}）`; }
    } else if (n.tier === 3) {
      const stars = socketedCore ? Math.max(1, Math.round(Number(socketedCore.stars) || 1)) : 0;
      if (!socketedCore) { state = 'dormant'; note = '🌱 嵌入此塔植核並升至 ★3 解鎖'; }
      else if (stars < TOWER_TECH_ULTIMATE_STAR_REQ) { state = 'locked'; note = `⭐ 需嵌入植核達 ★${TOWER_TECH_ULTIMATE_STAR_REQ}（目前 ★${stars}）`; }
      else if (t2Inv < TOWER_TECH_TIER3_REQ) { state = 'locked'; note = `🔒 需植核專屬外圈投入 ${TOWER_TECH_TIER3_REQ} 級（目前 ${t2Inv}）`; }
      else if (have < cost.amount) { state = 'poor'; note = `${MAT_META[cost.key].icon} ${MAT_META[cost.key].name}不足（需 ${cost.amount}，現有 ${have}）`; }
    } else if (have < cost.amount) {
      state = 'poor';
      note = `${MAT_META[cost.key].icon} ${MAT_META[cost.key].name}不足（需 ${cost.amount}，現有 ${have}）`;
    }
    out[n.id] = { node: n, rank, state, note, cost, have };
  }
  return out;
}

function formatNodeRankEffect(node, rank) {
  if (!node || !node.per || rank <= 0) return '尚未投入';
  const b = computeTowerPersonalTechBonus('mg', {});
  for (const [k, v] of Object.entries(node.per)) b[k] = (b[k] || 0) + v * rank;
  b.active = true;
  const list = describeTowerPersonalTech(b);
  return list.length ? list.join('、') : node.desc;
}

// 360° 中心放射星盤幾何（中心核心位於正中央 (300, 220) = (50%, 50%)，三條 120° 放射臂向外生長）
const RADIAL_POS = {
  center: { x: 300, y: 220 },
  // 內圈 3 座基礎節點（半徑 102：正上 -90°、左下 150°、右下 30°）
  t1_0: { x: 300, y: 118 },
  t1_1: { x: 212, y: 271 },
  t1_2: { x: 388, y: 271 },
  // 外圈植核專屬節點（半徑 186：左下 150°、右下 30°）與最外圍終極大節點（正上 -90°）
  t2_a: { x: 124, y: 322 },
  t2_b: { x: 476, y: 322 },
  t3:   { x: 300, y: 38  },
};

export function renderTowerTechTreeHtml(opts) {
  const {
    towerId,
    towerName,
    techNodes,
    materials = {},
    socketedCore = null,
    ownedCoresForTower = [],
    isAceTower = false,
    smithDiscount = 0,
    selectedNodeId = null,
    socketPickerOpen = false,
    justSocketed = false,
    compact = false,
  } = opts;

  const tr = TOWER_TECH_TREES[towerId];
  if (!tr) return '<div class="ttEmpty">此防禦塔尚無專屬科技樹</div>';

  const nodes = sanitizeTowerTechNodes(towerId, techNodes);
  const states = towerTechNodeStates(towerId, nodes, { materials, socketedCore, smithDiscount });
  const theme = towerThemeColor(towerId);
  const hasCore = !!socketedCore;
  const coreRar = hasCore ? (PLANT_CORE_RARITIES[socketedCore.rarity] || PLANT_CORE_RARITIES.rare) : null;
  const coreStars = hasCore ? Math.max(1, Math.round(Number(socketedCore.stars) || 1)) : 0;

  const innerList = tr.t1.slice(0, 3);
  const allVisibleIds = [...innerList.map((n) => n.id), ...(hasCore ? [tr.t2.a.id, tr.t2.b.id, tr.t3.id] : [])];
  const selId = allVisibleIds.includes(selectedNodeId) ? selectedNodeId : (innerList[0]?.id || tr.t3.id);
  const selSt = states[selId];
  const totalBonus = computeTowerPersonalTechBonus(towerId, nodes);
  const summary = describeTowerPersonalTech(totalBonus);
  const titleTag = towerTechSummaryTitle(totalBonus);

  const growCls = justSocketed ? ' ttGrowAnim' : '';

  // 繪製從中心核心向外放射的枝幹連線
  const innerPos = [RADIAL_POS.t1_0, RADIAL_POS.t1_1, RADIAL_POS.t1_2];
  const mkLine = (p1, p2, active, cls = '') => {
    const len = Math.round(Math.hypot(p2.x - p1.x, p2.y - p1.y));
    return `<line x1="${p1.x}" y1="${p1.y}" x2="${p2.x}" y2="${p2.y}" class="ttEdge ${active ? 'active' : ''} ${cls}" style="--elen:${len}"/>`;
  };

  let svgEdges = '';
  // 內圈三條基礎輻射線（永遠顯示）
  innerList.forEach((n, idx) => {
    const st = states[n.id];
    svgEdges += mkLine(RADIAL_POS.center, innerPos[idx], st && st.rank > 0, 'ttEdgeInner');
  });
  // 外圈植核專屬放射分枝（嵌核後才長出！）
  if (hasCore) {
    svgEdges += mkLine(RADIAL_POS.t1_1, RADIAL_POS.t2_a, (states[tr.t2.a.id]?.rank || 0) > 0, 'ttEdgeOuter' + growCls);
    svgEdges += mkLine(RADIAL_POS.t1_2, RADIAL_POS.t2_b, (states[tr.t2.b.id]?.rank || 0) > 0, 'ttEdgeOuter' + growCls);
    svgEdges += mkLine(RADIAL_POS.t1_0, RADIAL_POS.t3, (states[tr.t3.id]?.rank || 0) > 0, 'ttEdgeUlt' + growCls);
  }

  // 節點按鈕（嚴格遵守：點擊節點僅選取檢視，不直接花費素材升級）
  const nodeHtml = (n, pos, extraCls = '') => {
    const st = states[n.id];
    const isSel = n.id === selId;
    const invested = st.rank > 0;
    const matInfo = MAT_META[st.cost.key] || MAT_META.tree_dew;
    const cls = ['ttRadNode', 'st-' + st.state, invested ? 'invested' : '', isSel ? 'selected' : '', n.tier === 3 ? 'isKeystone' : '', extraCls].filter(Boolean).join(' ');
    return `<button type="button" class="${cls}" data-tt-sel="${n.id}" style="left:${(pos.x / 600 * 100).toFixed(2)}%;top:${(pos.y / 440 * 100).toFixed(2)}%" title="${esc(n.name)}（點一下檢視詳情）">
      <span class="ttNodeRing"></span>
      <span class="ttNodeIco">${n.icon}</span>
      <span class="ttNodeRank">${st.rank}/${n.maxRank}</span>
      <span class="ttNodeName">${esc(n.name)}</span>
      ${st.state !== 'max' ? `<span class="ttNodeCost" style="color:${matInfo.color}">${matInfo.icon}${st.cost.amount}</span>` : '<span class="ttNodeCost isMax">MAX</span>'}
    </button>`;
  };

  let nodesMarkup = '';
  innerList.forEach((n, idx) => { nodesMarkup += nodeHtml(n, innerPos[idx], 'ttNodeInner'); });
  if (hasCore) {
    nodesMarkup += nodeHtml(tr.t2.a, RADIAL_POS.t2_a, 'ttNodeOuter' + growCls);
    nodesMarkup += nodeHtml(tr.t2.b, RADIAL_POS.t2_b, 'ttNodeOuter' + growCls);
    nodesMarkup += nodeHtml(tr.t3, RADIAL_POS.t3, 'ttNodeUlt' + growCls);
  }

  // 中央金色植核插槽（未嵌核時為明顯凹槽虛線空插槽，點擊可快速嵌入；已嵌核顯示星數與柔光）
  const centerHtml = hasCore
    ? `<button type="button" class="ttCenterSocket filled ${justSocketed ? 'ttSocketBloom' : ''}" data-tactt="toggle-socket" style="--corec:${coreRar.color}" title="點擊更換或卸下此塔植核">
        <span class="ttSocketAura"></span>
        <span class="ttSocketTower">${renderTowerIconSvg(towerId, { cls: 'ttHubIco' })}</span>
        <span class="ttSocketStars">${starStr(coreStars)}</span>
        <span class="ttSocketLabel">${esc(socketedCore.name)}</span>
        ${isAceTower ? '<span class="ttSocketAce">👑 王牌</span>' : ''}
      </button>`
    : `<button type="button" class="ttCenterSocket empty" data-tactt="toggle-socket" title="點擊嵌入此塔植核，長出專屬外圈分枝">
        <span class="ttEmptyRing"></span>
        <span class="ttEmptySlotIco">🌱</span>
        <span class="ttEmptyLabel">空核心插槽</span>
        <span class="ttEmptyHint">${ownedCoresForTower.length ? `點擊嵌入（持有 ${ownedCoresForTower.length} 顆）` : '尚未嵌入植核'}</span>
      </button>`;

  // 點擊中央插槽後展開的輕量快速嵌入選擇器
  let pickerHtml = '';
  if (socketPickerOpen) {
    const coreOpts = ownedCoresForTower.map((c) => {
      const cr = PLANT_CORE_RARITIES[c.rarity] || PLANT_CORE_RARITIES.rare;
      const cur = hasCore && socketedCore.id === c.id;
      return `<button type="button" class="ttPickItem ${cur ? 'current' : ''}" data-tactt="do-socket" data-core-id="${esc(c.id)}" style="--rc:${cr.color}">
        <b>🌱 ${esc(c.name)}</b>
        <span>${esc(cr.name)} · ★${c.stars || 1} · 倍率 ×${c.basePower}</span>
        <em>${cur ? '已嵌入' : '點此嵌入'}</em>
      </button>`;
    }).join('');
    pickerHtml = `
      <div class="ttSocketPicker">
        <div class="ttPickHead">
          <span>🌱 選擇要嵌入「${esc(towerName)}」星盤中央的植核（天賦進度跟塔走，換核不掉點）</span>
          <button type="button" class="ttPickClose" data-tactt="toggle-socket">✕</button>
        </div>
        ${ownedCoresForTower.length
          ? `<div class="ttPickGrid">${coreOpts}</div>`
          : `<div class="ttPickEmpty">目前背包裡還沒有「${esc(towerName)}」的植核。<button type="button" class="ttGoForgeBtn" data-tactt="go-forge">🔮 前往鐵匠鋪開魔核</button></div>`}
        ${hasCore ? '<div class="ttPickFoot"><button type="button" class="ttUnsocketBtn" data-tactt="do-socket" data-core-id="">卸下目前植核</button></div>' : ''}
      </div>
    `;
  }

  // 右側檢視面板（點擊節點只檢視，按明確按鈕才花費素材升級）
  let inspectorHtml = '';
  if (selSt) {
    const n = selSt.node;
    const matInfo = MAT_META[selSt.cost.key] || MAT_META.tree_dew;
    const tierBadge = n.tier === 1 ? '內圈基礎分枝' : n.tier === 2 ? '植核專屬外圈' : '終極大節點（需 ★3 植核）';
    const curEff = formatNodeRankEffect(n, selSt.rank);
    const nextEff = selSt.rank < n.maxRank ? formatNodeRankEffect(n, selSt.rank + 1) : '';
    const chk = checkTowerTechMaterialUpgrade(towerId, nodes, n.id, { materials, socketedCore, smithDiscount });
    const canUp = chk.ok;
    const btnLabel = selSt.state === 'max'
      ? '✨ 已達滿級'
      : `⬆ 學習 / 升級（${matInfo.icon} ${selSt.cost.amount}｜持有 ${selSt.have}）`;

    inspectorHtml = `
      <div class="ttInspect" data-tt-inspect="${n.id}">
        <div class="ttInsTop">
          <div class="ttInsIco">${n.icon}</div>
          <div class="ttInsTitle">
            <div class="ttInsName">${esc(n.name)} <span class="ttInsRank">Lv.${selSt.rank} / ${n.maxRank}</span></div>
            <div class="ttInsTier">${tierBadge}</div>
          </div>
        </div>
        <div class="ttInsDesc">${esc(n.desc)}</div>
        <div class="ttInsStats">
          <div><label>目前生效</label><b>${esc(curEff)}</b></div>
          ${nextEff ? `<div><label>下一級效果</label><b class="next">${esc(nextEff)}</b></div>` : ''}
          ${selSt.state !== 'max' ? `<div><label>升級消耗</label><b style="color:${matInfo.color}">${matInfo.icon} ${matInfo.name} ×${selSt.cost.amount}（持有 ${selSt.have}）</b></div>` : ''}
        </div>
        ${selSt.note && selSt.state !== 'max' ? `<div class="ttInsNote">${esc(selSt.note)}</div>` : ''}
        <button type="button" class="ttUpBtn ${canUp ? 'can' : ''}" data-tt-up="${n.id}" ${canUp ? '' : 'disabled'}>${btnLabel}</button>
        <div class="ttSummaryBox">
          <div class="ttSummaryHead">✨ ${esc(towerName)} 累計科技加成${titleTag ? ' · <b>' + esc(titleTag) + '</b>' : ''}</div>
          ${summary.length ? `<div class="ttSummaryTags">${summary.map((s) => `<span>${esc(s)}</span>`).join('')}</div>` : '<div class="ttSummaryEmpty">尚未投入核心素材，從中央內圈開始向四周發展</div>'}
        </div>
      </div>
    `;
  }

  return `
    <div class="ttWrap ttRadialLayout ${compact ? 'compact' : ''}" style="--tt-theme:${theme}">
      <div class="ttCanvasStage">
        <svg class="ttRadialSvg" viewBox="0 0 600 440" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
          <circle cx="300" cy="220" r="102" class="ttOrbitRing inner"/>
          <circle cx="300" cy="220" r="186" class="ttOrbitRing outer ${hasCore ? 'active' : 'dormant'}"/>
          ${svgEdges}
        </svg>
        <div class="ttRadialNodes">
          ${centerHtml}
          ${nodesMarkup}
        </div>
        ${pickerHtml}
      </div>
      ${inspectorHtml}
    </div>
  `;
}
