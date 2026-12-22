// 體素風內嵌 SVG 圖示庫（無外部資源，即時載入）
let uid = 0;
const O = '#141a26';
const hex = (c) => (typeof c === 'number' ? '#' + c.toString(16).padStart(6, '0') : c);
function shade(c, f) {
  const n = parseInt(hex(c).slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  if (f >= 0) { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
  else { r *= 1 + f; g *= 1 + f; b *= 1 + f; }
  return '#' + [r, g, b].map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
}
// 等角方塊：x 往右下、z 往左下、y 往上；單位 = 像素
function cube(x, y, z, w, h, d, c, o = {}) {
  const s = o.s || 4, ox = o.ox ?? 32, oy = o.oy ?? 40;
  const P = (X, Y, Z) => (ox + (X - Z) * 0.866 * s).toFixed(2) + ',' + (oy + (X + Z) * 0.5 * s - Y * s).toFixed(2);
  const sw = o.sw ?? 0.9;
  const st = o.stroke === false ? '' : ' stroke="' + (o.stroke || O) + '" stroke-width="' + sw + '" stroke-linejoin="round"';
  const top = o.top || shade(c, 0.32), left = o.left || shade(c, -0.28), right = o.right || c;
  return '<polygon points="' + [P(x, y + h, z), P(x + w, y + h, z), P(x + w, y + h, z + d), P(x, y + h, z + d)].join(' ') + '" fill="' + top + '"' + st + '/>'
    + '<polygon points="' + [P(x, y, z + d), P(x + w, y, z + d), P(x + w, y + h, z + d), P(x, y + h, z + d)].join(' ') + '" fill="' + left + '"' + st + '/>'
    + '<polygon points="' + [P(x + w, y, z), P(x + w, y, z + d), P(x + w, y + h, z + d), P(x + w, y + h, z)].join(' ') + '" fill="' + right + '"' + st + '/>';
}
const flat = (pts, fill, extra = '') => '<polygon points="' + pts + '" fill="' + fill + '" stroke="' + O + '" stroke-width="1.6" stroke-linejoin="round" ' + extra + '/>';
function badge(kind) {
  if (kind === 'plus') return '<circle cx="49" cy="49" r="11" fill="#22c55e" stroke="#fff" stroke-width="2"/><path d="M49 43.5v11M43.5 49h11" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/>';
  if (kind === 'x') return '<circle cx="49" cy="49" r="11" fill="#ef4444" stroke="#fff" stroke-width="2"/><path d="M44.8 44.8l8.4 8.4M53.2 44.8l-8.4 8.4" stroke="#fff" stroke-width="3.2" stroke-linecap="round"/>';
  if (kind === 'coin') return '<circle cx="49" cy="49" r="11" fill="#fbbf24" stroke="#92400e" stroke-width="2"/><text x="49" y="53.6" text-anchor="middle" font-size="13" font-weight="900" fill="#78350f" font-family="sans-serif">$</text>';
  return '';
}
function glow(c, r = 20, op = 0.35) {
  const id = 'g' + (++uid);
  return '<defs><radialGradient id="' + id + '"><stop offset="0" stop-color="' + c + '" stop-opacity="' + op + '"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></radialGradient></defs>'
    + '<circle cx="32" cy="32" r="' + r * 1.6 + '" fill="url(#' + id + ')"/>';
}

const GUNS = {
  rifle: (c) => cube(-5.2, 0.2, -0.8, 2.4, 2.2, 1.6, '#8a5a34') + cube(-3, 1.2, -0.75, 4.2, 1.8, 1.5, '#3a4354')
    + cube(-1.6, -0.9, -0.55, 1.1, 2.2, 1.1, shade(c, -0.35)) + cube(0.2, -0.4, -0.5, 1.1, 1.7, 1.0, '#2a3140')
    + cube(1.2, 1.6, -0.4, 3.6, 0.8, 0.8, '#1f2533') + cube(-2.2, 3, -0.45, 2.2, 0.6, 0.9, c)
    + cube(4.8, 1.65, -0.3, 0.5, 0.7, 0.6, c),
  shotgun: (c) => cube(-5.4, 0.2, -0.9, 2.6, 2.3, 1.8, '#7a4b25') + cube(-2.9, 1.2, -0.8, 3.2, 1.8, 1.6, '#4a3b33')
    + cube(-1.4, -0.8, -0.5, 1.1, 2.1, 1.0, '#3a2a22') + cube(0.3, 1.5, -0.55, 4.8, 0.9, 1.1, '#2b2f36')
    + cube(1.2, 0.5, -0.5, 2.2, 1.0, 1.0, '#8a5a34') + cube(5.1, 1.45, -0.6, 0.5, 1.0, 1.2, c) + cube(-2.4, 3, -0.4, 1.2, 0.5, 0.8, c),
  sniper: (c) => cube(-5.6, 0.3, -0.75, 2.6, 2.0, 1.5, '#3b4a3a') + cube(-3.1, 1.3, -0.7, 4.4, 1.6, 1.4, '#2f3a33')
    + cube(-1.2, -0.8, -0.5, 1.0, 2.1, 1.0, '#232b26') + cube(1.3, 1.65, -0.32, 4.6, 0.65, 0.64, '#475569')
    + cube(-2.0, 2.9, -0.5, 2.6, 0.9, 1.0, '#334155') + cube(-2.2, 3.05, -0.52, 0.5, 0.6, 1.04, c) + cube(0.1, 3.05, -0.52, 0.5, 0.6, 1.04, c)
    + cube(5.9, 1.55, -0.42, 0.6, 0.85, 0.84, c),
};
function gunFlat(type, c) {
  const acc = c, dark = '#a3adbd', mid = '#cbd5e1', wood = '#a1623a';
  const long = type === 'sniper';
  let s = glow(acc, 18, 0.3);
  // 槍身側視（朝右）
  s += flat('6,34 16,34 16,46 11,46 8,42', type === 'shotgun' ? wood : mid);        // 槍托
  s += flat('16,31 36,31 36,41 16,41', dark);                                        // 機匣
  s += flat('36,' + (long ? 33 : 32) + ' ' + (long ? 60 : 56) + ',' + (long ? 33 : 32) + ' ' + (long ? 60 : 56) + ',' + (long ? 37 : 37) + ' 36,37', '#cbd5e1'); // 槍管
  s += flat((long ? '58' : '54') + ',31 ' + (long ? 61 : 57) + ',31 ' + (long ? 61 : 57) + ',38 ' + (long ? 58 : 54) + ',38', acc); // 槍口
  s += flat('24,41 30,41 29,52 22,52', type === 'shotgun' ? wood : shade(acc, -0.25)); // 彈匣
  s += flat('18,41 23,41 22,48 18,48', '#334155');                                   // 握把
  if (type === 'shotgun') s += flat('36,38 48,38 48,43 36,43', wood);                 // 前護木
  if (long) { s += flat('22,24 34,24 34,30 22,30', '#0f1420'); s += flat('21,25 24,25 24,29 21,29', acc); s += flat('32,25 35,25 35,29 32,29', acc); }
  else s += flat('20,27 30,27 30,31 20,31', acc);                                    // 瞄具
  s += flat('17,32 22,32 22,35 17,35', acc);
  return s;
}

const DRAW = {
  gun: (o) => gunFlat(GUNS[o.variant] ? o.variant : 'rifle', o.color || '#cbd5e1'),
  blade: (o) => {
    const c = o.color || '#7dd3fc';
    return glow(c, 20, 0.45)
      + '<g transform="rotate(45 32 32)">'
      + '<rect x="27.5" y="3" width="9" height="36" rx="1.5" fill="' + shade(c, 0.1) + '" stroke="' + O + '" stroke-width="1.6"/>'
      + '<rect x="30.5" y="5" width="3" height="33" fill="#ffffff" opacity="0.9"/>'
      + '<polygon points="27.5,3 32,0 36.5,3" fill="' + shade(c, 0.35) + '" stroke="' + O + '" stroke-width="1.4" stroke-linejoin="round"/>'
      + '<rect x="20" y="38" width="24" height="5" rx="1" fill="#94a3b8" stroke="' + O + '" stroke-width="1.6"/>'
      + '<rect x="29" y="43" width="6" height="14" rx="1" fill="#6b4a2b" stroke="' + O + '" stroke-width="1.6"/>'
      + '<rect x="27.5" y="56" width="9" height="4" rx="1" fill="' + shade(c, -0.2) + '" stroke="' + O + '" stroke-width="1.4"/>'
      + '</g>';
  },
  turret: () => cube(-3.2, 0, -3.2, 6.4, 1.2, 6.4, '#8d8f96') + cube(-1.6, 1.2, -1.6, 3.2, 2.2, 3.2, '#6f7178')
    + cube(-2.2, 3.4, -2.2, 4.4, 2.4, 4.4, '#37474f') + cube(-1.6, 5.8, -1.4, 3.2, 0.6, 1.8, '#ffb300')
    + cube(-1.5, 4.2, 2.2, 0.9, 0.9, 3.6, '#263238') + cube(0.6, 4.2, 2.2, 0.9, 0.9, 3.6, '#263238')
    + cube(-1.5, 4.2, 5.6, 0.9, 0.9, 0.4, '#0d1117', { stroke: false }) + cube(0.6, 4.2, 5.6, 0.9, 0.9, 0.4, '#0d1117', { stroke: false }),
  frost: () => glow('#40c4ff', 20, 0.35) + cube(-3, 0, -3, 6, 1.2, 6, '#7b8a99') + cube(-1.8, 1.2, -1.8, 3.6, 1.4, 3.6, '#5c6b7a')
    + cube(-1.3, 2.6, -1.3, 2.6, 4.6, 2.6, '#80deea', { top: '#e0fbff', left: '#4dd0e1', right: '#26c6da' })
    + cube(-0.8, 7.2, -0.8, 1.6, 1.8, 1.6, '#b2f5ff', { top: '#ffffff' })
    + cube(2.2, 2.6, -0.6, 1.0, 2.4, 1.2, '#4dd0e1') + cube(-3.2, 2.6, -0.6, 1.0, 2.4, 1.2, '#4dd0e1'),
  cannon: () => cube(-3.2, 0, -3.2, 6.4, 1.2, 6.4, '#6b7280') + cube(-1.8, 1.2, -1.8, 3.6, 1.8, 3.6, '#3f4652')
    + cube(-2.4, 3.0, -2.4, 4.8, 2.4, 4.8, '#4e342e')
    + cube(-1.3, 3.6, 2.2, 2.6, 2.6, 3.8, '#374151', { top: '#6b7280' })
    + cube(-1.5, 3.4, 5.8, 3.0, 3.0, 0.8, '#1f2937') + cube(-0.8, 4.1, 6.6, 1.6, 1.6, 0.2, '#ff8f00', { top: '#ffd54f', stroke: false })
    + cube(-1.0, 5.4, -1.0, 2.0, 0.5, 2.0, '#d84315'),
  barracks: () => cube(-3.4, 0, -3.4, 6.8, 1.2, 6.8, '#8d8f96')
    + cube(-2.6, 1.2, -2.6, 5.2, 3.4, 5.2, '#b48a5a', { top: '#c9a06d', left: '#946f46', right: '#a67d4f' })
    + cube(-1.1, 1.2, 2.55, 2.2, 2.3, 0.35, '#2b1d12')
    + cube(-2.8, 4.6, -2.8, 1.5, 1.1, 1.5, '#9ca3af') + cube(1.3, 4.6, -2.8, 1.5, 1.1, 1.5, '#9ca3af')
    + cube(-2.8, 4.6, 1.3, 1.5, 1.1, 1.5, '#9ca3af') + cube(1.3, 4.6, 1.3, 1.5, 1.1, 1.5, '#9ca3af')
    + cube(-0.25, 4.6, -0.25, 0.5, 3.8, 0.5, '#e5e7eb')
    + cube(0.25, 6.5, -0.2, 2.6, 1.5, 0.4, '#ef4444', { top: '#f87171', left: '#dc2626', right: '#b91c1c' })
    + cube(0.6, 6.8, -0.25, 1.1, 0.7, 0.5, '#facc15', { stroke: false }),
  spikes: () => cube(-3.4, 0, -3.4, 6.8, 0.9, 6.8, '#475569', { top: '#64748b', left: '#334155', right: '#3f4b5e' })
    + cube(-2.5, 0.9, -2.5, 1.1, 2.6, 1.1, '#cbd5e1', { top: '#ffffff' })
    + cube(-0.55, 0.9, -2.5, 1.1, 3.0, 1.1, '#e2e8f0', { top: '#ffffff' })
    + cube(1.4, 0.9, -2.5, 1.1, 2.6, 1.1, '#cbd5e1', { top: '#ffffff' })
    + cube(-2.5, 0.9, -0.55, 1.1, 3.0, 1.1, '#e2e8f0', { top: '#ffffff' })
    + cube(-0.55, 0.9, -0.55, 1.1, 3.5, 1.1, '#f8fafc', { top: '#ffffff' })
    + cube(1.4, 0.9, -0.55, 1.1, 3.0, 1.1, '#e2e8f0', { top: '#ffffff' })
    + cube(-2.5, 0.9, 1.4, 1.1, 2.6, 1.1, '#cbd5e1', { top: '#ffffff' })
    + cube(-0.55, 0.9, 1.4, 1.1, 3.0, 1.1, '#e2e8f0', { top: '#ffffff' })
    + cube(1.4, 0.9, 1.4, 1.1, 2.6, 1.1, '#cbd5e1', { top: '#ffffff' }),

  sniperTower: () => cube(-3.2, 0, -3.2, 6.4, 1.2, 6.4, '#6b7280') + cube(-1.6, 1.2, -1.6, 3.2, 2.0, 3.2, '#3f4652')
    + cube(-1.8, 3.2, -2.4, 3.6, 1.8, 3.4, '#1e3a2f', { top: '#2f5d48' })
    + cube(-0.45, 3.8, 1.0, 0.9, 0.7, 6.2, '#263238', { top: '#475569' })
    + cube(-0.6, 3.65, 7.0, 1.2, 1.0, 0.5, '#ef4444', { top: '#fecaca', stroke: false })
    + cube(-1.4, 5.0, -2.0, 1.3, 0.9, 2.6, '#0f172a') + cube(-1.3, 5.2, 0.6, 1.1, 0.6, 0.3, '#38bdf8', { stroke: false })
    + '<circle cx="52" cy="14" r="5.5" fill="none" stroke="#f87171" stroke-width="1.6"/><path d="M52 6.5v4M52 17.5v4M44.5 14h4M55.5 14h4" stroke="#f87171" stroke-width="1.6" stroke-linecap="round"/>',
  auraTower: () => glow('#fde68a', 22, 0.45) + cube(-3.2, 0, -3.2, 6.4, 1.0, 6.4, '#7c6f9c')
    + '<ellipse cx="32" cy="52" rx="25" ry="8" fill="none" stroke="#fcd34d" stroke-width="2" opacity=".9"/>'
    + cube(-1.3, 1.0, -1.3, 2.6, 3.2, 2.6, '#a78bfa')
    + cube(-1.6, 5.0, -1.6, 3.2, 3.6, 3.2, '#fde68a', { top: '#fffbeb', left: '#fbbf24', right: '#f59e0b' })
    + cube(-0.8, 8.6, -0.8, 1.6, 1.4, 1.6, '#fff7cc', { top: '#ffffff' })
    + cube(-4.2, 4.6, 0.2, 1.0, 1.0, 1.0, '#fef08a', { stroke: false }) + cube(3.4, 6.2, -0.4, 1.0, 1.0, 1.0, '#fef08a', { stroke: false }),
  teslaTower: () => glow('#67e8f9', 20, 0.35) + cube(-3.2, 0, -3.2, 6.4, 1.2, 6.4, '#6b7280')
    + cube(-1.1, 1.2, -1.1, 2.2, 4.6, 2.2, '#b45309', { top: '#d97706' })
    + cube(-2.0, 2.2, -2.0, 4.0, 0.7, 4.0, '#94a3b8') + cube(-2.0, 3.6, -2.0, 4.0, 0.7, 4.0, '#94a3b8') + cube(-1.8, 5.0, -1.8, 3.6, 0.7, 3.6, '#cbd5e1')
    + cube(-1.5, 6.0, -1.5, 3.0, 2.6, 3.0, '#22d3ee', { top: '#ecfeff', left: '#06b6d4', right: '#0891b2' })
    + '<path d="M50 6l-5 8h4l-3 7 7-9h-4l3-6z" fill="#fde047" stroke="#a16207" stroke-width="1" stroke-linejoin="round"/>'
    + '<path d="M10 12l3 4-2 1 4 5" fill="none" stroke="#a5f3fc" stroke-width="1.8" stroke-linecap="round"/>',  tile_add: (o) => cube(-3, 0, -3, 6, 3.2, 6, '#8a5a34', { top: '#6cc04a', left: '#7a4e2c', right: '#8a5a34' })
    + cube(-1.2, 3.2, -1.2, 2.4, 0.25, 2.4, '#86d95e', { stroke: false }) + badge(o.badge === false ? '' : 'plus'),
  skyCannonTower: () => glow('#38bdf8', 18, 0.35) + cube(-3.2, 0, -3.2, 6.4, 1.2, 6.4, '#475569')
    + cube(-2.0, 1.2, -2.0, 4.0, 2.0, 4.0, '#334155', { top: '#64748b' })
    + cube(-1.2, 3.2, -1.2, 2.4, 4.8, 2.4, '#0284c7', { top: '#7dd3fc', left: '#0369a1', right: '#0ea5e9' })
    + cube(-1.5, 7.6, -1.5, 3.0, 0.9, 3.0, '#f59e0b', { top: '#fde68a' }),
  flameTower: () => glow('#fb923c', 20, 0.4) + cube(-3.2, 0, -3.2, 6.4, 1.2, 6.4, '#57534e')
    + cube(-1.8, 1.2, -1.8, 3.6, 2.4, 3.6, '#b91c1c', { top: '#ef4444' })
    + cube(-0.8, 2.4, 1.5, 1.6, 1.2, 4.2, '#44403c', { top: '#78716c' })
    + '<circle cx="48" cy="26" r="7" fill="#f97316" opacity="0.85"/><circle cx="52" cy="23" r="4.5" fill="#fde047" opacity="0.9"/>',
  charmTower: () => glow('#e879f9', 22, 0.45) + cube(-3.2, 0, -3.2, 6.4, 1.2, 6.4, '#6b21a8')
    + cube(-1.5, 1.2, -1.5, 3.0, 3.0, 3.0, '#9333ea', { top: '#c084fc' })
    + cube(-1.3, 4.8, -1.3, 2.6, 2.6, 2.6, '#f472b6', { top: '#fbcfe8', left: '#db2777', right: '#ec4899' }),
  minerTower: () => glow('#fbbf24', 20, 0.4) + cube(-3.2, 0, -3.2, 6.4, 1.3, 6.4, '#1f2937', { top: '#374151' })
    + cube(-2.6, 1.3, -2.6, 5.2, 1.0, 5.2, '#f59e0b', { top: '#fbbf24', left: '#d97706', right: '#b45309' })
    + cube(-2.2, 2.3, -2.2, 1.0, 4.0, 1.0, '#475569') + cube(1.2, 2.3, -2.2, 1.0, 4.0, 1.0, '#475569')
    + cube(-0.9, 1.4, -0.9, 1.8, 3.8, 1.8, '#cbd5e1', { top: '#f8fafc', left: '#64748b', right: '#94a3b8' })
    + cube(-1.5, 6.0, -1.5, 3.0, 1.6, 3.0, '#fde047', { top: '#fef9c3', left: '#facc15', right: '#eab308' }),
  summonerTower: () => glow('#38bdf8', 22, 0.45) + cube(-3.2, 0, -3.2, 6.4, 1.2, 6.4, '#334155', { top: '#475569' })
    + cube(-2.4, 1.2, -2.4, 1.1, 4.6, 1.1, '#1d4ed8', { top: '#60a5fa' }) + cube(1.3, 1.2, -2.4, 1.1, 4.6, 1.1, '#1d4ed8', { top: '#60a5fa' })
    + cube(-1.4, 2.4, -0.6, 2.8, 3.4, 1.2, '#38bdf8', { top: '#bae6fd', stroke: false })
    + cube(-2.6, 5.8, -2.6, 5.2, 1.0, 5.2, '#fbbf24', { top: '#fef08a', left: '#d97706', right: '#f59e0b' })
    + cube(-0.9, 6.8, -0.9, 1.8, 2.0, 1.8, '#e0f2fe', { top: '#ffffff' }),
  tile_remove: () => cube(-3, 0, -3, 6, 3.2, 6, '#7d7f85', { top: '#a3a6ad', left: '#5f6168', right: '#6f727a' })
    + '<path d="M22 27l5 4-3 4 5 3" fill="none" stroke="#1f2937" stroke-width="1.8" stroke-linejoin="round"/>'
    + '<path d="M36 40l-3-4 4-2" fill="none" stroke="#1f2937" stroke-width="1.8" stroke-linejoin="round"/>' + badge('x'),
  tower_dismantle: () => cube(-3, 0, -3, 6, 1.2, 6, '#8d8f96') + cube(-1.6, 1.2, -1.6, 3.2, 2.2, 3.2, '#6f7178')
    + cube(-2.2, 3.4, -2.2, 4.4, 2.2, 4.4, '#4b5563') + cube(-1.4, 4.0, 2.2, 0.9, 0.9, 2.6, '#263238')
    + '<g transform="translate(8 -2) rotate(-40 30 30) scale(0.62) translate(18 16)"><rect x="28" y="8" width="4.5" height="34" rx="2" fill="#cbd5e1" stroke="' + O + '" stroke-width="2"/>'
    + '<path d="M24 6h12v5l-3 3h-6l-3-3z" fill="#e2e8f0" stroke="' + O + '" stroke-width="1.4" stroke-linejoin="round"/></g>' + badge('coin'),
  build: () => cube(-3, 0, -3, 6, 3.4, 6, '#8a5a34', { top: '#6cc04a' })
    + '<g transform="rotate(-35 40 26)"><rect x="38" y="10" width="4" height="26" rx="2" fill="#cbd5e1" stroke="' + O + '" stroke-width="1.3"/>'
    + '<path d="M34.5 8h11v4.5l-3 2.5h-5l-3-2.5z" fill="#e2e8f0" stroke="' + O + '" stroke-width="1.3" stroke-linejoin="round"/></g>',
  hammer: () => {
    const o = { ox: 32, oy: 50 };
    return cube(-0.7, 0, -0.7, 1.4, 7.2, 1.4, '#8a5a34', o)
      + cube(-3.2, 6.4, -1.4, 6.4, 2.8, 2.8, '#f5b700', { ...o, top: '#ffe082', left: '#c98a00', right: '#f5b700' })
      + cube(-3.6, 6.6, -1.5, 0.6, 2.4, 3.0, '#b0bec5', o) + cube(3.0, 6.6, -1.5, 0.6, 2.4, 3.0, '#b0bec5', o)
      + cube(-0.9, 0, -0.9, 1.8, 0.8, 1.8, '#5d3b22', o);
  },
  heart: () => flat('32,56 9,34 9,22 17,13 27,13 32,19 37,13 47,13 55,22 55,34', '#ef4444')
    + '<polygon points="15,22 21,17 26,17 21,23 15,27" fill="#ffb4b4" opacity=".85"/>',
  coin: () => '<ellipse cx="32" cy="34" rx="22" ry="22" fill="#b45309"/><circle cx="32" cy="31" r="22" fill="#fbbf24" stroke="#92400e" stroke-width="2.4"/>'
    + '<circle cx="32" cy="31" r="16" fill="none" stroke="#f59e0b" stroke-width="2.4"/><text x="32" y="39" text-anchor="middle" font-size="24" font-weight="900" fill="#92400e" font-family="sans-serif">$</text>'
    + '<ellipse cx="23" cy="21" rx="5" ry="3" fill="#fff7cc" opacity=".8" transform="rotate(-30 23 21)"/>',
  red_diamond: () => glow('#ff2d55', 24, 0.55)
    + '<polygon points="32,6 54,24 32,59 10,24" fill="#e11d48" stroke="#5b0a1f" stroke-width="2.2" stroke-linejoin="round"/>'
    + '<polygon points="32,6 54,24 32,27 10,24" fill="#fb7185" stroke="#5b0a1f" stroke-width="1.3" stroke-linejoin="round"/>'
    + '<polygon points="10,24 32,27 32,59" fill="#be123c" stroke="#5b0a1f" stroke-width="1.2" stroke-linejoin="round"/>'
    + '<polygon points="54,24 32,27 32,59" fill="#f43f5e" stroke="#5b0a1f" stroke-width="1.2" stroke-linejoin="round"/>'
    + '<polygon points="21,11 27,10 24,20 18,19" fill="#ffe4e6" opacity=".9"/>'
    + '<path d="M44 9l1.6 3.4 3.4 1.6-3.4 1.6-1.6 3.4-1.6-3.4-3.4-1.6 3.4-1.6z" fill="#fff1f2" opacity=".95"/>',
  blue_diamond: () => glow('#38bdf8', 24, 0.45)
    + '<polygon points="32,6 54,24 32,59 10,24" fill="#0ea5e9" stroke="#0c3a5e" stroke-width="2.2" stroke-linejoin="round"/>'
    + '<polygon points="32,6 54,24 32,27 10,24" fill="#7dd3fc" stroke="#0c3a5e" stroke-width="1.3" stroke-linejoin="round"/>'
    + '<polygon points="10,24 32,27 32,59" fill="#0284c7" stroke="#0c3a5e" stroke-width="1.2" stroke-linejoin="round"/>'
    + '<polygon points="54,24 32,27 32,59" fill="#38bdf8" stroke="#0c3a5e" stroke-width="1.2" stroke-linejoin="round"/>'
    + '<polygon points="21,11 27,10 24,20 18,19" fill="#f0f9ff" opacity=".9"/>',
  crystal: () => glow('#38bdf8', 20, 0.4) + cube(-2.2, 1.5, -2.2, 4.4, 6.5, 4.4, '#29b6f6', { top: '#e0f7ff', left: '#0284c7', right: '#38bdf8', oy: 44 })
    + cube(-1.2, 8, -1.2, 2.4, 2.2, 2.4, '#7dd3fc', { top: '#ffffff', oy: 44 }),
  skull: () => flat('14,30 14,20 22,11 42,11 50,20 50,30 45,35 45,44 38,44 38,50 26,50 26,44 19,44 19,35', '#f1f5f9')
    + '<circle cx="24.5" cy="29" r="5" fill="#1e293b"/><circle cx="39.5" cy="29" r="5" fill="#1e293b"/><polygon points="32,35 29,41 35,41" fill="#1e293b"/>',
  players: () => '<circle cx="24" cy="22" r="9" fill="#60a5fa" stroke="' + O + '" stroke-width="2"/><path d="M8 54c0-11 7-17 16-17s16 6 16 17z" fill="#3b82f6" stroke="' + O + '" stroke-width="2" stroke-linejoin="round"/>'
    + '<circle cx="43" cy="25" r="7" fill="#a7f3d0" stroke="' + O + '" stroke-width="2"/><path d="M34 54c1-9 6-14 12-14 7 0 12 5 12 14z" fill="#34d399" stroke="' + O + '" stroke-width="2" stroke-linejoin="round"/>',
  gear: () => {
    let teeth = '';
    for (let i = 0; i < 8; i++) teeth += '<rect x="28" y="3" width="8" height="14" rx="1.5" fill="#cbd5e1" stroke="' + O + '" stroke-width="1.6" transform="rotate(' + i * 45 + ' 32 32)"/>';
    return teeth + '<circle cx="32" cy="32" r="18" fill="#cbd5e1" stroke="' + O + '" stroke-width="2"/><circle cx="32" cy="32" r="7" fill="#1e293b" stroke="' + O + '" stroke-width="1.6"/>';
  },
  speed: (o) => glow(o.fast ? '#fbbf24' : '#94a3b8', 20, 0.3)
    + flat('8,16 30,32 8,48', o.fast ? '#fbbf24' : '#e2e8f0') + flat('32,16 54,32 32,48', o.fast ? '#f59e0b' : '#cbd5e1'),
  backpack: () => '<rect x="22" y="6" width="20" height="12" rx="6" fill="none" stroke="#5b3a1e" stroke-width="4"/>'
    + '<rect x="12" y="14" width="40" height="44" rx="9" fill="#b45309" stroke="' + O + '" stroke-width="2.2"/>'
    + '<rect x="16" y="36" width="32" height="20" rx="5" fill="#d97706" stroke="' + O + '" stroke-width="1.8"/>'
    + '<rect x="28" y="33" width="8" height="8" rx="1.5" fill="#fde68a" stroke="' + O + '" stroke-width="1.4"/>'
    + '<rect x="17" y="18" width="30" height="5" rx="2.5" fill="#f59e0b" opacity=".7"/>',
  trophy: () => '<path d="M16 12h-7c0 10 4 15 11 16M48 12h7c0 10-4 15-11 16" fill="none" stroke="#b45309" stroke-width="3.5"/>'
    + flat('15,8 49,8 47,26 40,34 24,34 17,26', '#fbbf24') + '<rect x="29" y="34" width="6" height="10" fill="#d97706" stroke="' + O + '" stroke-width="1.4"/>'
    + flat('20,44 44,44 47,54 17,54', '#b45309') + '<polygon points="21,11 27,11 25,24 20,22" fill="#fff3c4" opacity=".8"/>',
  wave: () => '<path d="M6 40c6-10 12-10 18 0s12 10 18 0 12-10 18 0" fill="none" stroke="#f87171" stroke-width="6" stroke-linecap="round"/>'
    + '<path d="M6 24c6-10 12-10 18 0s12 10 18 0 12-10 18 0" fill="none" stroke="#fb923c" stroke-width="6" stroke-linecap="round"/>',
  next: () => flat('10,16 32,32 10,48', '#fff7ed') + flat('32,16 54,32 32,48', '#fff7ed'),
};
function attrCrystal(c, inner, edge) {
  return glow(c, 22, 0.45)
    + '<polygon points="32,4 52,22 44,56 20,56 12,22" fill="' + c + '" stroke="' + O + '" stroke-width="2" stroke-linejoin="round"/>'
    + '<polygon points="32,4 52,22 32,30 12,22" fill="' + shade(c, 0.4) + '" stroke="' + O + '" stroke-width="1.4" stroke-linejoin="round"/>'
    + '<polygon points="12,22 32,30 20,56" fill="' + shade(c, -0.22) + '" stroke="' + O + '" stroke-width="1.2" stroke-linejoin="round"/>'
    + '<polygon points="52,22 32,30 44,56" fill="' + shade(c, 0.08) + '" stroke="' + O + '" stroke-width="1.2" stroke-linejoin="round"/>'
    + (edge ? '<polygon points="32,4 52,22 44,56 20,56 12,22" fill="none" stroke="' + edge + '" stroke-width="1.6" stroke-linejoin="round" opacity=".8"/>' : '')
    + inner;
}
DRAW.attr = (o) => (DRAW['attr_' + (o.element || 'fire')] || DRAW.attr_fire)(o);
DRAW.towers = DRAW.turret;

export function icon(name, opts = {}) {
  const fn = DRAW[name] || DRAW.gun;
  const size = opts.size ? ' width="' + opts.size + '" height="' + opts.size + '"' : '';
  return '<svg class="ico ico-' + name + (opts.cls ? ' ' + opts.cls : '') + '" viewBox="0 0 64 64"' + size + ' aria-hidden="true" focusable="false">' + fn(opts) + '</svg>';
}
export function attrIconName(el) { return 'attr_' + (['fire', 'ice', 'lightning', 'poison'].includes(el) ? el : 'fire'); }
export const ICON_NAMES = Object.keys(DRAW);
