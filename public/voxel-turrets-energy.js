// ⚡💜✨ 第 2 組：磁暴雷電塔（tesla）／迷惑塔（charm）／光環輔助塔（aura）重裝軍事體素造型
// 三座皆為「360° 能量發射／輔助」塔：保留原本概念（特斯拉線圈＋放電球、浮空粉紫心靈稜晶、浮空金黃增幅水晶），
// 不做任何砲管；全部免轉頭（stationary: true），核心／光環以 idleSpin 柔和自轉與微浮動。
// 模組自包含：只依賴呼叫端傳入的 THREE；體素格合併成單一幾何（固體＋發光），材質為共用快取 MeshLambertMaterial。
// 對外介面：
//   export const ENERGY_TURRET_TYPES = ['tesla', 'charm', 'aura'];
//   export function buildEnergyTurret(THREE, type, branch)
//     → { group, head, pitchPivot, muzzles, recoilParts: [], idleSpin, badgeY, stationary: true }

export const ENERGY_TURRET_TYPES = ['tesla', 'charm', 'aura'];

const VS = 0.066;       // 1 體素 = 0.066 世界單位（與已核准的精細體素塔一致）
const BASE_Y = 0.09;    // 玩家色底座圓盤上方

// ---------------------------------------------------------------- 體素格
class Grid {
  constructor() { this.cells = new Map(); }
  set(x, y, z, color, glow = false) {
    if (Array.isArray(color)) { glow = !!color[1]; color = color[0]; }
    this.cells.set(x + ',' + y + ',' + z, { c: color, g: glow });
    return this;
  }
  del(x, y, z) { this.cells.delete(x + ',' + y + ',' + z); return this; }
  has(x, y, z) { return this.cells.has(x + ',' + y + ',' + z); }
  box(x0, y0, z0, x1, y1, z1, color, glow = false) {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++)
      for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++)
        for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) this.set(x, y, z, color, glow);
    return this;
  }
  clear(x0, y0, z0, x1, y1, z1) {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++)
      for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++)
        for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) this.del(x, y, z);
    return this;
  }
  get size() { return this.cells.size; }
  bounds() {
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (const k of this.cells.keys()) { const p = k.split(',').map(Number); for (let i = 0; i < 3; i++) { mn[i] = Math.min(mn[i], p[i]); mx[i] = Math.max(mx[i], p[i]); } }
    return { min: mn, max: mx };
  }
  merge(o) { for (const [k, c] of o.cells) this.cells.set(k, c); return this; }
}

function hash3(x, y, z) {
  let h = (x * 374761393 + y * 668265263 + z * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}
const FACES = [
  { n: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1] },
  { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { n: [0, 1, 0], u: [0, 0, 1], v: [1, 0, 0] },
  { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
  { n: [0, 0, -1], u: [0, 1, 0], v: [1, 0, 0] },
];
const FACE_SHADE = [0.86, 0.8, 1.0, 0.58, 0.92, 0.76];
const AO_LEVEL = [0.67, 0.79, 0.9, 1.0];
function vertexAO(s1, s2, c) { if (s1 && s2) return 0; return 3 - (s1 + s2 + c); }

// 每個 THREE 實例各自一份快取
const caches = new WeakMap();
function cacheOf(THREE) {
  let c = caches.get(THREE);
  if (!c) {
    c = {
      solid: new THREE.MeshLambertMaterial({ vertexColors: true }),
      glow: new THREE.MeshBasicMaterial({ vertexColors: true }),
      box: new THREE.BoxGeometry(1, 1, 1),
      parts: new Map(),
    };
    c.solid.userData.shared = true; c.glow.userData.shared = true; c.box.userData.shared = true;
    caches.set(THREE, c);
  }
  return c;
}

function buildGeometry(THREE, grid, org) {
  const solid = { pos: [], nrm: [], col: [], idx: [] };
  const glow = { pos: [], nrm: [], col: [], idx: [] };
  const occ = (x, y, z) => grid.has(x, y, z);
  const tmp = new THREE.Color();
  for (const [k, cell] of grid.cells) {
    const [x, y, z] = k.split(',').map(Number);
    for (let f = 0; f < 6; f++) {
      const F = FACES[f];
      const nx = x + F.n[0], ny = y + F.n[1], nz = z + F.n[2];
      if (occ(nx, ny, nz)) continue;
      const out = cell.g ? glow : solid;
      const base = out.pos.length / 3;
      const cx = x + (F.n[0] > 0 ? 1 : F.n[0] < 0 ? 0 : 0.5);
      const cy = y + (F.n[1] > 0 ? 1 : F.n[1] < 0 ? 0 : 0.5);
      const cz = z + (F.n[2] > 0 ? 1 : F.n[2] < 0 ? 0 : 0.5);
      const jit = 1 + (hash3(x, y, z) - 0.5) * 2 * 0.045;
      tmp.setHex(cell.c);
      const aos = [];
      for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        out.pos.push((cx + F.u[0] * su * 0.5 + F.v[0] * sv * 0.5 - org[0]) * VS,
                     (cy + F.u[1] * su * 0.5 + F.v[1] * sv * 0.5 - org[1]) * VS,
                     (cz + F.u[2] * su * 0.5 + F.v[2] * sv * 0.5 - org[2]) * VS);
        out.nrm.push(F.n[0], F.n[1], F.n[2]);
        let ao = 3;
        if (!cell.g) {
          const s1 = occ(nx + F.u[0] * su, ny + F.u[1] * su, nz + F.u[2] * su) ? 1 : 0;
          const s2 = occ(nx + F.v[0] * sv, ny + F.v[1] * sv, nz + F.v[2] * sv) ? 1 : 0;
          const cc = occ(nx + F.u[0] * su + F.v[0] * sv, ny + F.u[1] * su + F.v[1] * sv, nz + F.u[2] * su + F.v[2] * sv) ? 1 : 0;
          ao = vertexAO(s1, s2, cc);
        }
        aos.push(ao);
        const sh = (cell.g ? 1 : FACE_SHADE[f] * AO_LEVEL[ao]) * jit;
        out.col.push(tmp.r * sh, tmp.g * sh, tmp.b * sh);
      }
      if (aos[0] + aos[2] > aos[1] + aos[3]) out.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      else out.idx.push(base + 1, base + 2, base + 3, base + 1, base + 3, base);
    }
  }
  const mk = (b) => {
    if (!b.idx.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nrm, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
    g.setIndex(b.idx);
    g.computeBoundingBox(); g.computeBoundingSphere();
    g.userData.shared = true;
    return g;
  };
  return { solid: mk(solid), glow: mk(glow) };
}

function gridToGroup(THREE, grid, org = [0, 0, 0]) {
  const cc = cacheOf(THREE);
  const r = buildGeometry(THREE, grid, org);
  const g = new THREE.Group();
  if (r.solid) { const m = new THREE.Mesh(r.solid, cc.solid); m.castShadow = true; m.receiveShadow = true; g.add(m); }
  if (r.glow) { const m = new THREE.Mesh(r.glow, cc.glow); g.add(m); }
  return g;
}

// ---------------------------------------------------------------- 造型工具
const P = {
  // 軍用鋼鐵
  dk: 0x343a42, dkL: 0x4b535d, dkD: 0x22272d,
  st: 0x6b747e, stL: 0x8a939d, stD: 0x4e565f,
  od: 0x4f5b33, odL: 0x66744a, odD: 0x394222,          // 軍綠
  ol: 0x5a6140,                                       
  blk: 0x14171b, vent: 0x1e242b,
  br: 0xd2a23c, brL: 0xf0c860, brD: 0x96711f,          // 黃銅
  cu: 0xb5652c, cuL: 0xd9844a, cuD: 0x7e4219,          // 銅線圈
  hz: 0xe2b321, hzK: 0x1d2024,                         // 黃黑警示
  cer: 0xd9c7a3, cerD: 0xb39e78, cerL: 0xeee2c8,       // 陶瓷絕緣子
  sil: 0xb9c2ca, silL: 0xe2e8ec, silD: 0x8b959e,       // 鋁／銀
  wht: 0xe6ebef,
  red: 0xd63a2f, redD: 0x8f221b,
  // 電弧青
  cy: 0x3fdcff, cyL: 0xb8f6ff, cyD: 0x1596c4, cyW: 0xf2feff,
  // 磁暴紫
  vi: 0x9b6bff, viL: 0xcdb6ff, viD: 0x5b34b8,
  // 迷惑粉紫
  pk: 0xf472b6, pkL: 0xfbcfe8, pkD: 0xbe3d86,
  fu: 0xd946ef, fuL: 0xf0abfc, fuD: 0x86198f,
  pp: 0x6b21a8, ppL: 0x8b3fd1, ppD: 0x3b0f63,          // 紫水晶基座
  // 光環金
  gd: 0xf5c542, gdL: 0xffe38a, gdD: 0xb98a1c,
  am: 0xf59e0b,
  lav: 0x6d5f8f, lavL: 0x887aa9, lavD: 0x4b4166,       // 原本光環塔紫灰座
  // 守護藍綠
  em: 0x34d399, emL: 0xa7f3d0, emD: 0x0f8f66,
  sb: 0x38bdf8,
};
const hzc = (i) => (((Math.floor(i / 2)) & 1) ? P.hzK : P.hz);
const stripe = (a, b, w = 2) => (i) => (((Math.floor(i / w)) & 1) ? b : a);

const inOct = (dx, dz, R, cut = 0.3) => Math.max(Math.abs(dx), Math.abs(dz)) <= R && Math.abs(dx) + Math.abs(dz) <= R * (2 - cut);

// 軸沿 y 的直立柱：shape 'disc' 圓柱、'oct' 八角柱、'sq' 方柱
function column(g, cx, cz, y0, y1, R, colFn, shape = 'disc', cut = 0.3) {
  for (let y = y0; y <= y1; y++) for (let x = Math.floor(cx - R - 1); x <= Math.ceil(cx + R + 1); x++) for (let z = Math.floor(cz - R - 1); z <= Math.ceil(cz + R + 1); z++) {
    const dx = x + 0.5 - cx, dz = z + 0.5 - cz, r = Math.hypot(dx, dz);
    let ok;
    if (shape === 'disc') ok = r <= R;
    else if (shape === 'oct') ok = inOct(dx, dz, R, cut);
    else ok = Math.max(Math.abs(dx), Math.abs(dz)) <= R;
    if (!ok) continue;
    const c = typeof colFn === 'function' ? colFn(x, y, z, r, R, dx, dz) : colFn;
    if (c == null) continue;
    g.set(x, y, z, c);
  }
}
// 水平環（半徑 R、厚 th、高 h 層）
function ringH(g, cx, cz, y, R, th, h, col, seg = 0) {
  for (let yy = y; yy < y + h; yy++) for (let x = Math.floor(cx - R - 1); x <= Math.ceil(cx + R + 1); x++) for (let z = Math.floor(cz - R - 1); z <= Math.ceil(cz + R + 1); z++) {
    const dx = x + 0.5 - cx, dz = z + 0.5 - cz, r = Math.hypot(dx, dz);
    if (r > R || r < R - th) continue;
    if (seg) { const a = Math.atan2(dz, dx); if (Math.floor(((a + Math.PI) / (Math.PI * 2)) * seg * 2) % 2 === 1) continue; }
    const c = typeof col === 'function' ? col(x, yy, z, r, dx, dz) : col;
    if (c != null) g.set(x, yy, z, c);
  }
}
// 直立環（法線沿 axis 'x' 或 'z'）
function ringV(g, cx, cy, cz, R, th, h, col, axis = 'z', seg = 0) {
  for (let x = Math.floor(cx - R - 2); x <= Math.ceil(cx + R + 2); x++) for (let y = Math.floor(cy - R - 2); y <= Math.ceil(cy + R + 2); y++) for (let z = Math.floor(cz - R - 2); z <= Math.ceil(cz + R + 2); z++) {
    const a = axis === 'z' ? x + 0.5 - cx : z + 0.5 - cz;
    const b = y + 0.5 - cy;
    const d = axis === 'z' ? z + 0.5 - cz : x + 0.5 - cx;
    if (Math.abs(d) > h / 2) continue;
    const r = Math.hypot(a, b);
    if (r > R || r < R - th) continue;
    if (seg) { const an = Math.atan2(b, a); if (Math.floor(((an + Math.PI) / (Math.PI * 2)) * seg * 2) % 2 === 1) continue; }
    const c = typeof col === 'function' ? col(x, y, z, r) : col;
    if (c != null) g.set(x, y, z, c);
  }
}
// 切角方塊
function chamBox(g, x0, y0, z0, x1, y1, z1, cut, colFn) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    const ex = Math.min(x - x0, x1 - x), ez = Math.min(z - z0, z1 - z);
    if (cut && ex + ez < cut) continue;
    const c = typeof colFn === 'function' ? colFn(x, y, z) : colFn;
    if (c != null) g.set(x, y, z, c);
  }
}
// 方塊放電球／能量方塊（原本 tesla 是發光方塊）：切角立方體，中心 (cx,cy,cz)，半寬 R
function cubeOrb(g, cx, cy, cz, R, pal, o = {}) {
  const x0 = Math.round(cx - R), x1 = Math.round(cx + R) - 1, y0 = Math.round(cy - R), y1 = Math.round(cy + R) - 1, z0 = Math.round(cz - R), z1 = Math.round(cz + R) - 1;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, dz = z + 0.5 - cz;
    const ax = Math.abs(dx), ay = Math.abs(dy), az = Math.abs(dz);
    if (ax + ay + az > R * (o.corner ?? 2.25)) continue; // 切角
    let c = pal.b, glow = true;
    if (dx < -R * 0.3 || dz > R * 0.35) c = pal.l;
    else if (dx > R * 0.35 || dz < -R * 0.35) c = pal.d;
    // 稜邊亮線
    const onEdge = (ax > R - 1.01 ? 1 : 0) + (ay > R - 1.01 ? 1 : 0) + (az > R - 1.01 ? 1 : 0);
    if (onEdge >= 2 && pal.edge) c = pal.edge;
    if (o.core !== false && ax <= 1.0 && az <= 1.0 && ay <= R * 0.6) c = pal.core || pal.l;
    g.set(x, y, z, c, glow);
  }
}
// 方塊球（體素球）
function ball(g, cx, cy, cz, R, pal, o = {}) {
  for (let y = Math.floor(cy - R - 1); y <= Math.ceil(cy + R + 1); y++) for (let x = Math.floor(cx - R - 1); x <= Math.ceil(cx + R + 1); x++) for (let z = Math.floor(cz - R - 1); z <= Math.ceil(cz + R + 1); z++) {
    const dx = x + 0.5 - cx, dy = y + 0.5 - cy, dz = z + 0.5 - cz;
    const r = Math.sqrt(dx * dx + dy * dy * (o.sy || 1) + dz * dz);
    if (r > R) continue;
    if (o.shell && r < R - o.shell) continue;
    let c = pal.b;
    if (dx < -R * 0.3 || (dz > R * 0.3 && dx < R * 0.2)) c = pal.l;
    else if (dx > R * 0.35 || dz < -R * 0.4) c = pal.d;
    if (o.core && r < R * 0.45) c = pal.core || pal.l;
    g.set(x, y, z, c, o.glow !== false);
  }
}
// 八角雙尖稜晶（上下尖的菱形晶體）：yB 底尖、yE 赤道、yT 頂尖
function prism(g, cx, cz, yB, yE, yT, rMax, pal, o = {}) {
  for (let y = yB; y <= yT; y++) {
    let R;
    if (y <= yE) R = rMax * (y - yB + 1) / (yE - yB + 1);
    else R = rMax * (yT - y + 1) / (yT - yE + 1);
    if (y === yB || y === yT) R = Math.min(R, 0.8);
    for (let x = Math.floor(cx - R - 1); x <= Math.ceil(cx + R + 1); x++) for (let z = Math.floor(cz - R - 1); z <= Math.ceil(cz + R + 1); z++) {
      const dx = x + 0.5 - cx, dz = z + 0.5 - cz;
      if (!inOct(dx, dz, R + 0.01, o.cut ?? 0.42)) continue;
      let c = pal.b, glow = o.glow !== false;
      if (dx < -R * 0.35 || (dz > R * 0.45 && dx < R * 0.3)) c = pal.l;
      else if (dx > R * 0.4 || dz < -R * 0.5) c = pal.d;
      if (o.core !== false && Math.abs(dx) <= 0.5 && Math.abs(dz) <= 0.5 && R >= 2.0) c = pal.core || 0xffffff;
      if ((y === yE || y === yE + 1) && !inOct(dx, dz, R - 1.0, o.cut ?? 0.42) && pal.edge) c = pal.edge;
      if (y >= yT - 2 || y <= yB + 1) c = pal.tip || pal.l;
      if (o.bands && o.bands.includes(y)) c = pal.d;
      g.set(x, y, z, c, glow);
    }
  }
}
// 直立尖晶柱：底 rBot → 肩 rTop，再收尖
function shard(g, cx, cz, y0, yTop, rBot, rTop, taper, pal) {
  const shoulder = yTop - taper;
  for (let y = y0; y <= yTop; y++) {
    let R = y <= shoulder ? rBot + (rTop - rBot) * ((y - y0) / Math.max(1, shoulder - y0)) : rTop * (1 - (y - shoulder) / (taper + 1));
    if (y === yTop) R = Math.min(R, 0.75);
    for (let x = Math.floor(cx - R - 1); x <= Math.ceil(cx + R + 1); x++) for (let z = Math.floor(cz - R - 1); z <= Math.ceil(cz + R + 1); z++) {
      const dx = x + 0.5 - cx, dz = z + 0.5 - cz;
      if (!inOct(dx, dz, R + 0.01, 0.42)) continue;
      let c = pal.b;
      if (dx < -R * 0.35 || (dz > R * 0.45 && dx < R * 0.3)) c = pal.l;
      else if (dx > R * 0.4 || dz < -R * 0.5) c = pal.d;
      if (Math.abs(dx) <= 0.5 && Math.abs(dz) <= 0.5 && R > 1.5) c = pal.core || pal.l;
      if (y > shoulder + Math.floor(taper * 0.4)) c = pal.tip || pal.l;
      g.set(x, y, z, c, true);
    }
  }
}
// 直線（粗細 th）：從 a 到 b
function line(g, a, b, th, col, glow = false) {
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const L = Math.hypot(...d);
  const steps = Math.ceil(L * 2.2);
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    const p = [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t];
    for (let x = Math.floor(p[0] - th); x <= Math.ceil(p[0] + th); x++) for (let y = Math.floor(p[1] - th); y <= Math.ceil(p[1] + th); y++) for (let z = Math.floor(p[2] - th); z <= Math.ceil(p[2] + th); z++) {
      if (Math.hypot(x + 0.5 - p[0], y + 0.5 - p[1], z + 0.5 - p[2]) <= th) { const c = typeof col === 'function' ? col(s, t) : col; if (c != null) g.set(x, y, z, c, glow); }
    }
  }
}
// 鉚釘
function rivets(g, pts, col) { for (const [x, y, z] of pts) g.set(x, y, z, col); }

// ---------------------------------------------------------------- 共用重裝底座零件
// 方形切角裝甲底盤：y0..y1，半寬 half
function pad(g, half, y0, y1, cols, cut = 3) {
  chamBox(g, -half, y0, -half, half - 1, y1, half - 1, cut, (x, y, z) => {
    if (y === y0) return cols.d;
    if (y === y1) return cols.t ?? cols.b;
    const edge = x === -half || x === half - 1 || z === -half || z === half - 1 || (Math.min(x + half, half - 1 - x) + Math.min(z + half, half - 1 - z) <= cut);
    return edge ? cols.b : (cols.side ?? cols.b);
  });
}
// 四角裝甲角柱
function cornerPosts(g, off, y0, y1, w, col, cap) {
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x0 = sx < 0 ? -off - w + 1 : off, x1 = x0 + w - 1;
    const z0 = sz < 0 ? -off - w + 1 : off, z1 = z0 + w - 1;
    g.box(x0, y0, z0, x1, y1, z1, col);
    if (cap != null) g.box(x0, y1 + 1, z0, x1, y1 + 1, z1, cap);
  }
}

// ================================================================ ⚡ 磁暴雷電塔 tesla
// 原概念：方塊特斯拉線圈（棕色柱＋三層由下往上漸窄的銀灰線圈盤）＋頂端旋轉青色放電方塊與電弧環。
const CY = { b: P.cy, l: P.cyL, d: P.cyD, edge: P.cyW, core: P.cyW };
const VI = { b: P.vi, l: P.viL, d: P.viD, edge: 0xf3eeff, core: 0xffffff };

// 銅線圈柱＋層疊線圈盤
function teslaCoil(g, cx, cz, y0, y1, rCol, discs, opt = {}) {
  column(g, cx, cz, y0, y1, rCol, (x, y, z, r, R, dx, dz) => (dx < -R * 0.3 ? P.cuL : dx > R * 0.35 ? P.cuD : P.cu), opt.shape || 'sq');
  for (const d of discs) {
    column(g, cx, cz, d.y, d.y + (d.h ?? 1), d.r, (x, y, z, r, R) => (r > R - 1.2 ? (d.edge ?? P.silL) : (y === d.y ? P.silD : P.sil)));
    if (d.glow) ringH(g, cx, cz, d.y + (d.h ?? 1) + 1, d.r - 1.2, 1.0, 1, d.glow);
  }
}

// ---- 初始：重裝絕緣底座＋經典方塊特斯拉線圈＋頂端放電方塊
function teslaBase() {
  const g = new Grid();
  pad(g, 15, 0, 2, { d: P.dkD, b: P.dk, t: P.dkL }, 3);
  // 黃黑警示邊條（正面與側面）
  for (let x = -11; x <= 10; x++) { g.set(x, 1, 14, hzc(x)); g.set(14, 1, x, hzc(x)); }
  pad(g, 12, 3, 6, { d: P.dk, b: P.od, t: P.odL, side: P.od }, 2);
  // 四角絕緣支柱腳
  cornerPosts(g, 8, 7, 8, 4, P.dkL, P.cer);
  // 陶瓷絕緣座
  column(g, 0, 0, 7, 8, 8.2, (x, y, z, r, R) => (r > R - 1.3 ? P.cerD : P.cer), 'oct');
  column(g, 0, 0, 9, 9, 6.6, P.cerL, 'oct');
  // 線圈
  teslaCoil(g, 0, 0, 10, 27, 3.0, [
    { y: 12, h: 1, r: 8.0 }, { y: 17, h: 1, r: 7.0 }, { y: 22, h: 1, r: 6.0 },
  ]);
  column(g, 0, 0, 28, 29, 3.6, P.dkL, 'oct');
  // 正面儀表箱
  g.box(-3, 3, 12, 2, 5, 12, P.dkD);
  g.set(-2, 4, 12, [P.cy, true]); g.set(0, 4, 12, [P.gd, true]);
  return g;
}
function teslaCore() {
  const g = new Grid();
  cubeOrb(g, 0, 34.5, 0, 4.0, CY);
  return g;
}
function teslaRing() {
  const g = new Grid();
  ringH(g, 0, 0, 34, 6.6, 1.1, 1, [P.cyL, true], 8);
  return g;
}

// ---- A 高壓連鎖：主線圈＋三叉副線圈（彈跳目標 +3、廣域彈跳）→ 寬三角陣列
function teslaABase() {
  const g = new Grid();
  // 三角切角寬底盤
  column(g, 0, 0, 0, 2, 18.5, (x, y, z, r, R) => (y === 0 ? P.dkD : r > R - 1.5 ? hzc(x + z) : (y === 2 ? P.dkL : P.dk)), 'oct', 0.25);
  column(g, 0, 0, 3, 4, 15.5, (x, y, z, r) => (y === 4 ? P.odL : P.od), 'oct');
  const sats = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    sats.push([Math.cos(a) * 11.5, Math.sin(a) * 11.5]);
  }
  // 三座副線圈
  for (const [sx, sz] of sats) {
    column(g, sx, sz, 5, 6, 4.2, (x, y, z, r, R) => (r > R - 1.2 ? P.cerD : P.cer), 'oct');
    teslaCoil(g, sx, sz, 7, 17, 1.8, [{ y: 10, r: 3.6 }, { y: 14, r: 3.2 }]);
  }
  // 中央主線圈座
  column(g, 0, 0, 5, 7, 7.0, (x, y, z, r, R) => (r > R - 1.3 ? P.cerD : P.cer), 'oct');
  teslaCoil(g, 0, 0, 8, 30, 3.0, [{ y: 11, r: 6.6 }, { y: 16, r: 5.8 }, { y: 21, r: 5.0 }, { y: 26, r: 4.2 }]);
  column(g, 0, 0, 31, 32, 3.4, P.dkL, 'oct');
  // 副線圈到主線圈的導電匯流排（從副柱頂斜接到主柱）
  for (const [sx, sz] of sats) line(g, [sx * 0.86, 18, sz * 0.86], [Math.sign(sx) * 3 + sx * 0.05, 25, sz * 0.3], 0.9, P.brD);
  g.userData = { sats };
  return g;
}
function teslaACore() {
  const g = new Grid();
  cubeOrb(g, 0, 37.5, 0, 4.2, CY);
  return g;
}
function teslaASats() {
  const g = new Grid();
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    cubeOrb(g, Math.cos(a) * 11.5, 20.5, Math.sin(a) * 11.5, 2.6, CY);
  }
  return g;
}
function teslaARing() {
  const g = new Grid();
  ringH(g, 0, 0, 37, 6.8, 1.1, 1, [P.cyL, true], 6);
  return g;
}

// ---- B 磁暴電場：低矮寬體磁暴反應爐＋紫電核心＋三軸磁暴環＋地面電場發射樁（目標腳下留存電場）
function teslaBBase() {
  const g = new Grid();
  column(g, 0, 0, 0, 1, 20.5, (x, y, z, r, R) => (y === 0 ? P.dkD : r > R - 2 ? P.dk : P.dkL), 'disc');
  column(g, 0, 0, 2, 4, 18.5, (x, y, z, r, R) => (r > R - 1.6 ? P.dkL : (y === 4 ? P.stD : P.st)), 'disc');
  // 地面電場發射樁：8 支，樁頂紫色電極
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const sx = Math.round(Math.cos(a) * 16.2), sz = Math.round(Math.sin(a) * 16.2);
    g.box(sx - 1, 5, sz - 1, sx + 1, 8, sz + 1, P.dkL);
    g.box(sx - 1, 9, sz - 1, sx + 1, 9, sz + 1, [P.vi, true]);
  }
  // 地面電場發光環
  ringH(g, 0, 0, 5, 13.6, 1.2, 1, [P.viL, true], 12);
  // 反應爐筒身
  column(g, 0, 0, 5, 12, 10.5, (x, y, z, r, R, dx, dz) => {
    if (r > R - 1.4) return (y === 6 || y === 11) ? P.dkD : P.dk;
    return y === 12 ? P.dkL : P.stD;
  }, 'oct');
  // 爐身散熱柵
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    for (let y = 7; y <= 10; y += 1) { const x = Math.round(Math.cos(a) * 10.2 - 0.5), z = Math.round(Math.sin(a) * 10.2 - 0.5); if (y % 2 === 0) g.set(x, y, z, P.vent); }
  }
  column(g, 0, 0, 13, 13, 8.4, P.dkD, 'oct');
  // 核心托座
  column(g, 0, 0, 14, 15, 5.0, P.silD, 'oct');
  return g;
}
function teslaBCore() {
  const g = new Grid();
  prism(g, 0, 0, 17, 23, 29, 5.2, VI);
  return g;
}
function teslaBRings() {
  const g = new Grid();
  ringH(g, 0, 0, 22, 8.6, 1.2, 1, P.sil);
  ringV(g, 0, 23, 0, 8.6, 1.2, 1.2, P.silL, 'z');
  ringV(g, 0, 23, 0, 8.6, 1.2, 1.2, P.silD, 'x');
  // 環上紫色能量節點
  for (const [x, z] of [[8, 0], [-9, 0], [0, 8], [0, -9]]) g.set(x, 22, z, [P.viL, true]);
  return g;
}

// ---- C 蓄能雷柱：高聳蓄能電容塔（層層電容堆疊＋蓄能指示燈）＋頂端引雷針，蓄滿降下巨型雷柱
function teslaCBase() {
  const g = new Grid();
  pad(g, 14, 0, 2, { d: P.dkD, b: P.dk, t: P.dkL }, 3);
  for (let x = -10; x <= 9; x++) { g.set(x, 1, 13, hzc(x)); g.set(13, 1, x, hzc(x)); }
  // 四支斜撐腳
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    line(g, [sx * 11, 3, sz * 11], [sx * 6, 12, sz * 6], 1.4, P.dkL);
    g.box(sx * 11 - 1, 3, sz * 11 - 1, sx * 11 + 1, 4, sz * 11 + 1, P.dk);
  }
  column(g, 0, 0, 3, 6, 9.0, (x, y, z, r, R) => (r > R - 1.3 ? P.dk : P.stD), 'oct');
  // 電容堆：5 層，每層之間陶瓷絕緣環
  const ys = [7, 15, 23, 31, 39];
  ys.forEach((y, i) => {
    const R = 7.2 - i * 0.45;
    column(g, 0, 0, y, y + 5, R, (x, yy, z, r, RR, dx, dz) => {
      if (r > RR - 1.2) return dx < -RR * 0.3 ? P.silL : P.sil;
      return P.silD;
    }, 'disc');
    column(g, 0, 0, y + 6, y + 7, R - 1.6, (x, yy, z, r, RR) => (r > RR - 1.2 ? P.cerD : P.cer), 'disc');
    // 蓄能指示燈條（正面）
    for (let k = -2; k <= 2; k++) g.set(k, y + 2 + (i % 2), Math.round(R) - 1, [i < 4 ? P.cy : P.cyL, true]);
  });
  column(g, 0, 0, 47, 48, 5.2, (x, y, z, r, R) => (r > R - 1.2 ? P.dkL : P.dk), 'oct');
  // 引雷針
  g.box(-1, 49, -1, 0, 50, 0, P.brD);
  return g;
}
function teslaCCore() {
  const g = new Grid();
  prism(g, 0, 0, 50, 55, 62, 3.6, CY);
  return g;
}
function teslaCRing() {
  const g = new Grid();
  ringH(g, 0, 0, 52, 7.4, 1.1, 1, [P.cyL, true], 10);
  ringH(g, 0, 0, 57, 5.6, 1.0, 1, [P.cyW, true], 8);
  return g;
}

// ---- D 電磁脈衝塔 EMP：寬體脈衝發射台＋中央短柱＋大型水平環形 EMP 發射環＋直立天線陣（環形 EMP 震波）
function teslaDBase() {
  const g = new Grid();
  column(g, 0, 0, 0, 2, 21.0, (x, y, z, r, R) => (y === 0 ? P.dkD : r > R - 1.6 ? hzc(x + z) : (y === 2 ? P.dkL : P.dk)), 'oct', 0.2);
  column(g, 0, 0, 3, 5, 17.5, (x, y, z, r, R) => (r > R - 1.4 ? P.odD : (y === 5 ? P.odL : P.od)), 'oct', 0.2);
  // 四座電容器箱
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x0 = sx < 0 ? -16 : 11, z0 = sz < 0 ? -16 : 11;
    g.box(x0, 6, z0, x0 + 4, 10, z0 + 4, P.dkL);
    g.box(x0 + 1, 11, z0 + 1, x0 + 3, 11, z0 + 3, P.cer);
    g.set(x0 + 2, 12, z0 + 2, [P.red, true]);
  }
  // 中央發射柱
  column(g, 0, 0, 6, 17, 5.5, (x, y, z, r, R) => (r > R - 1.2 ? ((y % 3 === 0) ? P.dkD : P.dkL) : P.stD), 'oct');
  column(g, 0, 0, 18, 19, 6.4, P.dk, 'oct');
  return g;
}
function teslaDCore() {
  const g = new Grid();
  cubeOrb(g, 0, 23.5, 0, 3.6, CY);
  return g;
}
function teslaDRing() {
  const g = new Grid();
  // 大型水平 EMP 發射環（帶支架）
  ringH(g, 0, 0, 13, 15.0, 2.2, 2, (x, y, z, r) => (r > 14.0 ? P.silL : P.sil));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    line(g, [Math.cos(a) * 5.5, 13, Math.sin(a) * 5.5], [Math.cos(a) * 13.5, 13.5, Math.sin(a) * 13.5], 0.9, P.dkL);
  }
  ringH(g, 0, 0, 15, 14.6, 1.2, 1, [P.cyL, true], 16);
  // 環上 8 支直立脈衝天線
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const x = Math.round(Math.cos(a) * 14 - 0.5), z = Math.round(Math.sin(a) * 14 - 0.5);
    g.box(x, 16, z, x, 21, z, P.dkL);
    g.set(x, 22, z, [P.red, true]);
  }
  return g;
}

// ================================================================ 💜 迷惑塔 charm
// 原概念：紫水晶基座＋浮空旋轉粉紫心靈稜晶＋魅惑光環。
const PK = { b: P.pk, l: P.pkL, d: P.pkD, edge: 0xfff0fa, core: 0xffffff };
const FU = { b: P.fu, l: P.fuL, d: P.fuD, edge: 0xfdf0ff, core: 0xffffff };

// ---- 初始：重裝紫晶基座＋浮空粉紫心靈稜晶＋魅惑環
function charmBase() {
  const g = new Grid();
  pad(g, 14, 0, 2, { d: P.dkD, b: P.dk, t: P.dkL }, 3);
  pad(g, 11, 3, 6, { d: P.ppD, b: P.pp, t: P.ppL, side: P.pp }, 2);
  cornerPosts(g, 7, 7, 10, 3, P.dkL, [P.fu, true]);
  // 紫晶座
  column(g, 0, 0, 7, 9, 6.4, (x, y, z, r, R) => (r > R - 1.2 ? P.ppD : P.pp), 'oct');
  column(g, 0, 0, 10, 10, 4.6, P.dkD, 'oct');
  // 座面心靈符文
  for (const [x, z] of [[-4, 0], [3, 0], [0, -4], [0, 3]]) g.set(x, 9, z, [P.fuL, true]);
  return g;
}
function charmCore() {
  const g = new Grid();
  prism(g, 0, 0, 13, 22, 31, 5.4, PK);
  return g;
}
function charmRing() {
  const g = new Grid();
  ringH(g, 0, 0, 21, 8.6, 1.1, 1, [P.fuL, true], 10);
  return g;
}

// ---- A 狂亂支配：惡魔支配祭壇＋雙角＋懸浮魔眼（魅惑時間 +2 秒、叛軍狂暴）
function charmABase() {
  const g = new Grid();
  pad(g, 16, 0, 2, { d: P.blk, b: 0x3a1326, t: 0x55203a }, 4);
  // 祭壇階梯
  pad(g, 13, 3, 5, { d: 0x3a1326, b: 0x5c1d3a, t: 0x7a2a4e }, 3);
  pad(g, 10, 6, 8, { d: 0x3a1326, b: 0x701a3a, t: 0x8f2f5d }, 2);
  // 正面祭壇階梯
  g.box(-4, 3, 13, 3, 4, 15, 0x55203a);
  g.box(-3, 5, 11, 2, 5, 13, 0x7a2a4e);
  // 雙側惡魔角柱（向外彎再向上）
  for (const s of [-1, 1]) {
    const xa = s < 0 ? -15 : 11;
    g.box(xa, 6, -6, xa + 3, 15, -3, 0x3b1530);
    g.box(xa, 15, -6, xa + 3, 15, -3, 0x55203a);
    line(g, [s * 13, 15, -4.5], [s * 16.8, 21, -4.5], 2.1, 0x2a0f22);
    line(g, [s * 16.8, 21, -4.5], [s * 16.2, 28, -4.5], 1.4, 0x3b1530);
    g.box(s < 0 ? -18 : 15, 28, -6, s < 0 ? -16 : 17, 29, -4, [P.pk, true]);
    g.box(s * 13 - 1, 11, -2, s * 13 + 1, 12, -2, [P.pk, true]);
  }
  // 後側支配尖碑
  g.box(-2, 9, -10, 1, 20, -8, 0x2a0f22);
  g.set(-1, 21, -9, [P.pkL, true]); g.set(0, 21, -9, [P.pkL, true]);
  return g;
}
function charmACore() {
  const g = new Grid();
  // 懸浮魔眼：橫向杏仁形眼眶（粉紫外殼）＋白色眼白＋豎瞳
  const cy = 19, RX = 10.0, RY = 6.2, RZ = 4.2;
  for (let y = 12; y <= 26; y++) for (let x = -12; x <= 11; x++) for (let z = -6; z <= 5; z++) {
    const dx = (x + 0.5) / RX, dy = (y + 0.5 - cy) / RY, dz = (z + 0.5) / RZ;
    const d = dx * dx + dy * dy + dz * dz;
    if (d > 1) continue;
    let c = P.pk, glow = true;
    if (x < -2) c = P.pkL; else if (x > 3) c = P.pkD;
    // 正面眼白區
    if (z >= 1 && Math.abs(x + 0.5) < 6.2 && Math.abs(y + 0.5 - cy) < 3.6 && d > 0.45) c = 0xffe4f3;
    // 豎瞳
    if (z >= 2 && Math.abs(x + 0.5) <= 1.5 && Math.abs(y + 0.5 - cy) <= 3.4) c = 0x3b0520;
    if (z >= 2 && x === -1 && y === 20) c = 0xffffff;
    // 上下眼瞼深色描邊
    if (z >= 0 && Math.abs(y + 0.5 - cy) > 4.4 && Math.abs(x + 0.5) < 7) c = 0x6b1040;
    g.set(x, y, z, c, glow);
  }
  return g;
}
function charmARing() {
  const g = new Grid();
  ringH(g, 0, 0, 17, 11.0, 1.0, 1, [P.pkL, true], 6);
  return g;
}

// ---- B 心靈震盪：三爪托座＋大型心靈水晶球＋多層震盪波環（命中釋放半徑 3.5 格心靈衝擊波）
function charmBBase() {
  const g = new Grid();
  column(g, 0, 0, 0, 2, 17.5, (x, y, z, r, R) => (y === 0 ? P.dkD : r > R - 1.6 ? P.dk : (y === 2 ? P.dkL : P.dk)), 'disc');
  column(g, 0, 0, 3, 5, 14.0, (x, y, z, r, R) => (r > R - 1.3 ? P.ppD : (y === 5 ? P.ppL : P.pp)), 'oct');
  ringH(g, 0, 0, 5, 12.6, 1.0, 1, [P.viL, true], 12);
  // 三爪托座
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
    line(g, [Math.cos(a) * 8.5, 6, Math.sin(a) * 8.5], [Math.cos(a) * 6.0, 15, Math.sin(a) * 6.0], 1.5, P.silD);
    line(g, [Math.cos(a) * 6.0, 15, Math.sin(a) * 6.0], [Math.cos(a) * 6.6, 19, Math.sin(a) * 6.6], 1.2, P.sil);
    g.box(Math.round(Math.cos(a) * 8.5) - 1, 6, Math.round(Math.sin(a) * 8.5) - 1, Math.round(Math.cos(a) * 8.5) + 1, 7, Math.round(Math.sin(a) * 8.5) + 1, P.dkL);
  }
  column(g, 0, 0, 6, 8, 4.0, P.dkL, 'oct');
  return g;
}
function charmBCore() {
  const g = new Grid();
  ball(g, 0, 20, 0, 7.2, { b: 0xb98cff, l: 0xdcc8ff, d: 0x7c4fd6, core: 0xffffff }, { core: true });
  // 球內亮芯
  prism(g, 0, 0, 16, 20, 24, 2.6, { b: 0xffffff, l: 0xffffff, d: 0xf3e8ff, tip: 0xffffff });
  return g;
}
function charmBRings() {
  const g = new Grid();
  ringH(g, 0, 0, 14, 10.5, 1.0, 1, [P.viL, true], 12);
  ringH(g, 0, 0, 20, 12.5, 1.0, 1, [0xe9d5ff, true], 14);
  ringH(g, 0, 0, 26, 10.0, 1.0, 1, [P.vi, true], 10);
  return g;
}

// ---- C 恐懼尖塔：高聳陰森尖塔＋幽綠鬼火燈＋頂端恐懼幽靈焰（使敵人沿路往回狂奔）
function charmCBase() {
  const g = new Grid();
  const GH = { b: 0x5ee6a8, l: 0xb8ffd9, d: 0x1f9e6a };
  pad(g, 13, 0, 2, { d: P.blk, b: 0x23262e, t: 0x333844 }, 3);
  pad(g, 10, 3, 5, { d: P.blk, b: 0x2c303b, t: 0x3c4150 }, 2);
  // 塔身：向上收窄
  for (let y = 6; y <= 40; y++) {
    const R = 7.2 - (y - 6) * 0.07;
    column(g, 0, 0, y, y, R, (x, yy, z, r, RR, dx, dz) => {
      if (r > RR - 1.2) return ((yy % 5) === 0) ? 0x1b1e25 : (dx < -RR * 0.3 ? 0x454b5a : 0x343945);
      return 0x2c303b;
    }, 'oct');
  }
  // 正面狹長窗縫（幽綠）
  for (let y = 14; y <= 22; y++) { g.set(0, y, 6, [0x5ee6a8, true]); g.set(-1, y, 6, [0x5ee6a8, true]); }
  for (let y = 28; y <= 34; y++) { g.set(0, y, 5, [0x5ee6a8, true]); g.set(-1, y, 5, [0x5ee6a8, true]); }
  // 塔頂外擴城垛
  column(g, 0, 0, 41, 42, 8.2, (x, y, z, r, R) => (r > R - 1.3 ? 0x1b1e25 : 0x3c4150), 'oct');
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const x = Math.round(Math.cos(a) * 7.4 - 0.5), z = Math.round(Math.sin(a) * 7.4 - 0.5);
    g.box(x, 43, z, x + (Math.abs(Math.cos(a)) > 0.5 ? 0 : 1), 45, z + (Math.abs(Math.sin(a)) > 0.5 ? 0 : 1), 0x2c303b);
  }
  // 四角幽綠鬼火燈
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    g.box(sx * 10 - 1, 3, sz * 10 - 1, sx * 10, 8, sz * 10, 0x23262e);
    g.box(sx * 10 - 1, 9, sz * 10 - 1, sx * 10, 10, sz * 10, [0x5ee6a8, true]);
  }
  return g;
}
function charmCCore() {
  const g = new Grid();
  // 幽靈焰：下寬上尖、頂端飄散
  prism(g, 0, 0, 44, 50, 60, 4.6, { b: 0x5ee6a8, l: 0xb8ffd9, d: 0x1f9e6a, tip: 0xeafff4, core: 0xffffff });
  // 恐懼面孔：兩眼一嘴
  g.set(-2, 50, 4, 0x06281a, true); g.set(1, 50, 4, 0x06281a, true);
  g.set(-1, 47, 4, 0x06281a, true); g.set(0, 47, 4, 0x06281a, true);
  return g;
}
function charmCRing() {
  const g = new Grid();
  ringH(g, 0, 0, 47, 7.4, 1.0, 1, [0xb8ffd9, true], 6);
  return g;
}

// ---- D 傀儡複製體：戲偶舞台＋中央魂印稜晶＋兩側懸吊傀儡面具（敵人死亡誕生紫色幻影替我方作戰）
function charmDBase() {
  const g = new Grid();
  pad(g, 18, 0, 2, { d: P.dkD, b: 0x3b2440, t: 0x54335c }, 3);
  pad(g, 15, 3, 4, { d: 0x3b2440, b: 0x6b3f72, t: 0x84528c }, 2);
  // 舞台帷幕柱：左右兩根＋頂樑
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -17 : 14;
    g.box(x0, 5, -3, x0 + 2, 30, 0, 0x4a2350);
    for (let y = 6; y <= 29; y += 3) g.box(x0, y, 1, x0 + 2, y, 1, 0x6b3f72);
    g.box(x0 - 1, 31, -4, x0 + 3, 32, 1, P.brD);
  }
  g.box(-17, 31, -3, 16, 33, 0, 0x5a2a60);
  for (let x = -16; x <= 15; x += 2) g.set(x, 31, 1, [P.gd, true]);
  // 懸吊線
  for (const s of [-1, 1]) g.box(s * 11 - (s < 0 ? 0 : 1), 25, -1, s * 11 - (s < 0 ? 0 : 1), 30, -1, P.silD);
  // 中央魂印座
  column(g, 0, 0, 5, 8, 5.6, (x, y, z, r, R) => (r > R - 1.2 ? P.ppD : P.pp), 'oct');
  return g;
}
function charmDCore() {
  const g = new Grid();
  prism(g, 0, 0, 11, 19, 27, 4.6, FU);
  return g;
}
function charmDPuppets() {
  const g = new Grid();
  // 兩側傀儡面具（半透明幻影紫）
  for (const s of [-1, 1]) {
    const cx = s * 11;
    // 面具外形：上寬下尖的盾形臉
    for (let y = 12; y <= 24; y++) {
      const w = y >= 18 ? 4.2 : 4.2 * (y - 11) / 7;
      for (let x = Math.floor(cx - w); x <= Math.ceil(cx + w); x++) {
        if (Math.abs(x + 0.5 - cx) > w) continue;
        for (let z = -3; z <= 1; z++) {
          const ex = Math.abs(x + 0.5 - cx) > w - 1.1 || y === 24 || y === 12;
          g.set(x, y, z, ex ? 0x7c3aed : (x < cx ? 0xc4a1ff : 0xa472f5), true);
        }
      }
    }
    // 面具眼與笑口（深色，畫在正面 z=2）
    for (const ex of [-2, 2]) { g.set(cx + ex - 1, 20, 2, 0x2e1065, true); g.set(cx + ex, 20, 2, 0x2e1065, true); g.set(cx + ex - 1, 21, 2, 0x2e1065, true); g.set(cx + ex, 21, 2, 0x2e1065, true); }
    for (let x = cx - 2; x <= cx + 1; x++) g.set(x, 16, 2, 0x2e1065, true);
    g.set(cx - 3, 17, 2, 0x2e1065, true); g.set(cx + 2, 17, 2, 0x2e1065, true);
  }
  return g;
}
function charmDRing() {
  const g = new Grid();
  ringH(g, 0, 0, 18, 7.4, 1.0, 1, [P.fuL, true], 8);
  return g;
}

// ================================================================ ✨ 光環輔助塔 aura
// 原概念：紫灰座＋浮空旋轉金黃增幅水晶＋地面旋轉發光輔助環。不直接攻擊，強化範圍內友塔。
const GD = { b: P.gd, l: P.gdL, d: P.gdD, edge: 0xfff8d6, core: 0xffffff };
const EM = { b: P.em, l: P.emL, d: P.emD, edge: 0xecfdf5, core: 0xffffff };

// ---- 初始：重裝指揮信標座＋浮空金黃增幅水晶＋地面輔助環
function auraBase() {
  const g = new Grid();
  pad(g, 15, 0, 2, { d: P.dkD, b: P.dk, t: P.dkL }, 3);
  pad(g, 12, 3, 5, { d: P.lavD, b: P.lav, t: P.lavL, side: P.lav }, 2);
  // 地面輔助環（金色發光，貼近地面）
  ringH(g, 0, 0, 3, 14.4, 1.2, 1, [P.gdL, true], 12);
  cornerPosts(g, 8, 6, 8, 3, P.dkL, P.br);
  column(g, 0, 0, 6, 8, 6.0, (x, y, z, r, R) => (r > R - 1.2 ? P.lavD : P.lav), 'oct');
  column(g, 0, 0, 9, 9, 4.2, P.brD, 'oct');
  // 正面指揮面板
  g.box(-3, 3, 12, 2, 4, 12, P.dkD);
  g.set(-2, 4, 12, [P.gd, true]); g.set(0, 4, 12, [0x3ddc6a, true]);
  return g;
}
function auraCore() {
  const g = new Grid();
  prism(g, 0, 0, 12, 20, 28, 5.2, GD);
  return g;
}
function auraRing() {
  const g = new Grid();
  ringH(g, 0, 0, 19, 8.4, 1.0, 1, [P.gdL, true], 10);
  return g;
}

// ---- A 超頻增幅：金色超頻反應爐＋四根增幅柱＋多層能量環（半徑 +1.8、加成 +30%）
function auraABase() {
  const g = new Grid();
  column(g, 0, 0, 0, 2, 18.0, (x, y, z, r, R) => (y === 0 ? P.dkD : r > R - 1.6 ? hzc(x + z) : (y === 2 ? P.dkL : P.dk)), 'oct', 0.2);
  column(g, 0, 0, 3, 5, 14.5, (x, y, z, r, R) => (r > R - 1.3 ? 0x5a3f0c : (y === 5 ? 0x8a6420 : 0x713f12)), 'oct');
  // 反應爐筒
  column(g, 0, 0, 6, 13, 8.0, (x, y, z, r, R, dx, dz) => {
    if (r > R - 1.2) return (y % 3 === 0) ? P.brD : P.br;
    return y === 13 ? P.brL : P.gdD;
  }, 'oct');
  // 爐身能量窗
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const x = Math.round(Math.cos(a) * 7.6 - 0.5), z = Math.round(Math.sin(a) * 7.6 - 0.5);
    for (let y = 8; y <= 11; y++) g.set(x, y, z, [P.gdL, true]);
  }
  column(g, 0, 0, 14, 14, 6.0, P.dkD, 'oct');
  // 四根增幅柱（高過核心）
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x0 = sx < 0 ? -15 : 12, z0 = sz < 0 ? -15 : 12;
    g.box(x0, 6, z0, x0 + 2, 28, z0 + 2, P.dkL);
    for (let y = 9; y <= 26; y += 4) g.box(x0, y, z0, x0 + 2, y, z0 + 2, P.br);
    g.box(x0, 29, z0, x0 + 2, 30, z0 + 2, [P.gdL, true]);
  }
  return g;
}
function auraACore() {
  const g = new Grid();
  prism(g, 0, 0, 17, 26, 36, 5.6, GD);
  return g;
}
function auraARings() {
  const g = new Grid();
  ringH(g, 0, 0, 21, 9.6, 1.0, 1, [P.gdL, true], 10);
  ringH(g, 0, 0, 27, 10.6, 1.0, 1, [0xfff3b0, true], 12);
  ringH(g, 0, 0, 33, 8.6, 1.0, 1, [P.gd, true], 8);
  return g;
}

// ---- B 守護力場：藍綠守護神殿＋四柱＋頂蓋＋護盾水晶（每 4.5 秒衝擊波震退減速、友塔抗減速）
function auraBBase() {
  const g = new Grid();
  const SH = { b: 0x2f6f8f, l: 0x4a93b5, d: 0x1f4d66 };
  pad(g, 17, 0, 2, { d: P.dkD, b: P.dk, t: P.dkL }, 3);
  pad(g, 14, 3, 4, { d: SH.d, b: SH.b, t: SH.l }, 2);
  // 四根神殿柱
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x0 = sx < 0 ? -13 : 10, z0 = sz < 0 ? -13 : 10;
    g.box(x0, 5, z0, x0 + 2, 20, z0 + 2, 0xd7e6ee);
    g.box(x0, 5, z0, x0 + 2, 6, z0 + 2, SH.b);
    g.box(x0 - 1, 20, z0 - 1, x0 + 3, 21, z0 + 3, SH.l);
  }
  // 頂蓋＋階梯屋頂
  // 屋頂中央開天窗，讓護盾水晶從神殿中升起可見
  pad(g, 15, 22, 23, { d: SH.d, b: SH.b, t: SH.l }, 3);
  for (let y = 24; y <= 25; y++) for (let x = -11; x <= 10; x++) for (let z = -11; z <= 10; z++) {
    if (Math.max(Math.abs(x + 0.5), Math.abs(z + 0.5)) < 6.5) continue;
    if (Math.min(x + 11, 10 - x) + Math.min(z + 11, 10 - z) < 2) continue;
    g.set(x, y, z, y === 25 ? 0x7fc4e0 : SH.l);
  }
  ringH(g, 0, 0, 25, 7.4, 1.2, 1, [0x9fe3ff, true]);
  // 中央神殿台
  column(g, 0, 0, 5, 7, 6.0, (x, y, z, r, R) => (r > R - 1.2 ? SH.d : SH.b), 'oct');
  // 地面護盾環
  ringH(g, 0, 0, 5, 9.2, 1.0, 1, [0x9fe3ff, true], 12);
  return g;
}
function auraBCore() {
  const g = new Grid();
  prism(g, 0, 0, 10, 27, 40, 5.4, EM);
  return g;
}
function auraBShield() {
  const g = new Grid();
  // 護盾符文片：繞核心的 4 片直立盾牌
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const cx = Math.cos(a) * 8.0, cz = Math.sin(a) * 8.0;
    for (let y = 10; y <= 16; y++) for (let t = -2; t <= 2; t++) {
      if (y === 10 && Math.abs(t) > 1) continue;
      const x = Math.round(cx + Math.cos(a + Math.PI / 2) * t - 0.5), z = Math.round(cz + Math.sin(a + Math.PI / 2) * t - 0.5);
      g.set(x, y, z, (Math.abs(t) === 2 || y === 16) ? 0x9fe3ff : [0x38bdf8, true], !(Math.abs(t) === 2 || y === 16));
    }
  }
  return g;
}

// ---- C 財富圖騰：層疊雕刻圖騰柱＋金幣堆＋紫色賞金符文（友塔擊殺額外掉金幣、升級折扣）
function auraCBase() {
  const g = new Grid();
  const WD = { b: 0x7a5230, l: 0x9a6a40, d: 0x523620 };
  pad(g, 15, 0, 2, { d: P.dkD, b: P.dk, t: P.dkL }, 3);
  pad(g, 11, 3, 4, { d: WD.d, b: WD.b, t: WD.l }, 2);
  // 圖騰柱身：三段雕刻
  const segs = [[5, 13, 6.0], [14, 21, 5.4], [22, 28, 6.0]];
  for (const [y0, y1, R] of segs) {
    chamBox(g, -Math.round(R), y0, -Math.round(R), Math.round(R) - 1, y1, Math.round(R) - 1, 2, (x, y, z) => {
      const edge = x === -Math.round(R) || z === Math.round(R) - 1;
      return edge ? WD.l : ((x + Math.round(R)) % 4 === 0 ? WD.d : WD.b);
    });
  }
  // 圖騰面孔（正面 +z）：眼、鼻、嘴
  for (const s of [-3, 2]) { g.box(s, 25, 6, s + 1, 26, 6, [0xc084fc, true]); }
  g.box(-1, 22, 6, 0, 24, 7, WD.l);
  for (let x = -3; x <= 2; x++) g.set(x, 20, 6, P.wht);
  // 兩側圖騰翼
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -13 : 7;
    g.box(x0, 16, -2, x0 + 5, 18, 1, WD.b);
    g.box(s < 0 ? -13 : 11, 18, -2, s < 0 ? -11 : 12, 23, 1, WD.l);
    g.box(x0, 16, 2, x0 + 5, 16, 2, [0xc084fc, true]);
  }
  // 金幣堆（兩側地面）
  for (const [cx, cz, h] of [[-10, 8, 3], [9, 9, 2], [10, -8, 4]]) {
    for (let y = 5; y < 5 + h; y++) column(g, cx, cz, y, y, 3.0 - (y - 5) * 0.3, (x, yy, z, r, R) => (r > R - 1 ? P.gdD : (yy % 2 ? P.gd : P.gdL)), 'disc');
  }
  // 頂部金幣冠
  column(g, 0, 0, 29, 30, 7.2, (x, y, z, r, R) => (r > R - 1.2 ? P.gdD : P.gd), 'disc');
  return g;
}
function auraCCore() {
  const g = new Grid();
  // 懸浮金幣（直立圓盤）＋中央紫晶
  ringV(g, 0, 37, 0, 5.2, 5.2, 1.6, (x, y, z, r) => (r > 4.2 ? P.gdD : P.gd), 'z');
  ringV(g, 0, 37, 0, 2.6, 2.6, 2.2, [0xc084fc, true], 'z');
  return g;
}
function auraCRing() {
  const g = new Grid();
  ringH(g, 0, 0, 36, 8.0, 1.0, 1, [P.gdL, true], 8);
  return g;
}

// ---- D 同步稜鏡：三角同步基座＋中央紅色同步稜鏡＋兩側連結節點（與最近 2 座輸出塔建立雷射連線）
function auraDBase() {
  const g = new Grid();
  // 三角形底盤
  for (let y = 0; y <= 3; y++) for (let x = -18; x <= 17; x++) for (let z = -16; z <= 17; z++) {
    const dx = x + 0.5, dz = z + 0.5;
    // 等邊三角：頂點朝 +z
    if (dz > 15 - Math.abs(dx) * 0.0 && false) continue;
    const front = 13, back = -15;
    if (dz > front || dz < back) continue;
    const halfW = 17 * (dz - back) / (front - back);
    if (Math.abs(dx) > halfW) continue;
    const edge = Math.abs(dx) > halfW - 1.6 || dz > front - 1.6 || dz < back + 1.6;
    g.set(x, y, z, y === 0 ? P.dkD : edge ? P.dkL : (y === 3 ? P.stD : P.dk));
  }
  // 三個頂角同步節點柱：前方兩座（連往友塔）、後方一座
  const nodes = [[-12, 8], [12, 8]];
  for (const [nx, nz] of nodes) {
    column(g, nx, nz, 4, 14, 2.6, (x, y, z, r, R) => (r > R - 1 ? P.dkL : P.st), 'sq');
    column(g, nx, nz, 15, 16, 3.2, P.dk, 'oct');
  }
  column(g, 0, -11, 4, 10, 2.4, (x, y, z, r, R) => (r > R - 1 ? P.dkL : P.st), 'sq');
  // 中央稜鏡座
  column(g, 0, 0, 4, 8, 6.0, (x, y, z, r, R) => (r > R - 1.2 ? P.dk : P.stD), 'oct');
  column(g, 0, 0, 9, 9, 4.4, P.brD, 'oct');
  return g;
}
function auraDCore() {
  const g = new Grid();
  prism(g, 0, 0, 12, 22, 34, 5.4, { b: 0xf25c54, l: 0xffa39c, d: 0xb32a24, edge: 0xffe0dc, core: 0xffffff }, { cut: 0.05 });
  return g;
}
function auraDNodes() {
  const g = new Grid();
  for (const [nx, nz] of [[-12, 8], [12, 8]]) cubeOrb(g, nx, 19, nz, 2.4, { b: 0xf25c54, l: 0xffa39c, d: 0xb32a24, edge: 0xffe0dc, core: 0xffffff });
  cubeOrb(g, 0, 13.5, -11, 2.0, GD);
  return g;
}
function auraDLinks() {
  const g = new Grid();
  // 中央稜鏡到兩側節點的同步雷射連線
  for (const s of [-1, 1]) line(g, [s * 3.5, 22, 2.5], [s * 10.5, 19.5, 7], 0.7, [0xff8a80, true], true);
  return g;
}

// ---------------------------------------------------------------- 組裝
// 每個部件：{ build, spin, bob, bobSpeed, phase }；spin 為每秒弧度（繞 y），bob 為上下浮動幅度
const DEFS = {
  tesla: {
    '': { base: teslaBase, parts: [{ build: teslaCore, spin: 2.2, bob: 0.03 }, { build: teslaRing, spin: -3.0 }], mz: [0, 39.2, 0] },
    a: { base: teslaABase, parts: [{ build: teslaACore, spin: 2.4, bob: 0.03 }, { build: teslaASats, spin: 0, bob: 0.05, bobSpeed: 2.4 }, { build: teslaARing, spin: -3.2 }], mz: [0, 42.4, 0] },
    b: { base: teslaBBase, parts: [{ build: teslaBCore, spin: -1.6, bob: 0.06, bobSpeed: 1.8 }, { build: teslaBRings, spin: 1.2 }], mz: [0, 32.5, 0] },
    c: { base: teslaCBase, parts: [{ build: teslaCCore, spin: 1.8, bob: 0.05, bobSpeed: 2.2 }, { build: teslaCRing, spin: -2.2 }], mz: [0, 63, 0] },
    d: { base: teslaDBase, parts: [{ build: teslaDCore, spin: 2.6, bob: 0.04 }, { build: teslaDRing, spin: 0.9 }], mz: [0, 27.6, 0] },
  },
  charm: {
    '': { base: charmBase, parts: [{ build: charmCore, spin: 1.6, bob: 0.07, bobSpeed: 1.7 }, { build: charmRing, spin: -2.0 }], mz: [0, 32, 0] },
    a: { base: charmABase, parts: [{ build: charmACore, spin: 0, bob: 0.09, bobSpeed: 2.0 }, { build: charmARing, spin: 1.6 }], mz: [0, 26, 0] },
    b: { base: charmBBase, parts: [{ build: charmBCore, spin: 1.2, bob: 0.07, bobSpeed: 1.6 }, { build: charmBRings, spin: -1.0 }], mz: [0, 28, 0] },
    c: { base: charmCBase, parts: [{ build: charmCCore, spin: 0.9, bob: 0.08, bobSpeed: 2.4 }, { build: charmCRing, spin: -1.4 }], mz: [0, 61, 0] },
    d: { base: charmDBase, parts: [{ build: charmDCore, spin: 1.5, bob: 0.06, bobSpeed: 1.8 }, { build: charmDPuppets, spin: 0, bob: 0.07, bobSpeed: 2.2, phase: 1.2 }, { build: charmDRing, spin: -1.8 }], mz: [0, 34.5, 0] },
  },
  aura: {
    '': { base: auraBase, parts: [{ build: auraCore, spin: 0.9, bob: 0.06, bobSpeed: 1.6 }, { build: auraRing, spin: -0.8 }], mz: [0, 29, 0] },
    a: { base: auraABase, parts: [{ build: auraACore, spin: 1.6, bob: 0.07, bobSpeed: 2.2 }, { build: auraARings, spin: -1.4 }], mz: [0, 37, 0] },
    b: { base: auraBBase, parts: [{ build: auraBCore, spin: 1.0, bob: 0.06, bobSpeed: 1.7 }, { build: auraBShield, spin: -0.7 }], mz: [0, 41, 0] },
    c: { base: auraCBase, parts: [{ build: auraCCore, spin: 1.3, bob: 0.06, bobSpeed: 1.9 }, { build: auraCRing, spin: -1.0 }], mz: [0, 42.5, 0] },
    d: { base: auraDBase, parts: [{ build: auraDCore, spin: 1.1, bob: 0.05, bobSpeed: 1.6 }, { build: auraDNodes, spin: 0, bob: 0.04, bobSpeed: 2.6 }, { build: auraDLinks, spin: 0 }], mz: [0, 35, 0] },
  },
};

function branchKey(branch) { return ['a', 'b', 'c', 'd'].includes(branch) ? branch : ''; }

function topOf(grids) {
  let top = -Infinity;
  for (const g of grids) { if (!g || !g.size) continue; top = Math.max(top, g.bounds().max[1] + 1); }
  return top;
}

/**
 * 建立一座能量／支援體素塔。
 * @returns {{ group, root, head, pitchPivot, muzzles, recoilParts: [], idleSpin, spinParts, floatParts, badgeY, stationary: true, branch }}
 */
export function buildEnergyTurret(THREE, type, branch = null) {
  if (!ENERGY_TURRET_TYPES.includes(type)) return null;
  const b = branchKey(branch);
  const D = DEFS[type][b];
  const cc = cacheOf(THREE);
  const key = type + ':' + b;
  let built = cc.parts.get(key);
  if (!built) {
    const base = D.base();
    const parts = D.parts.map((p) => p.build());
    built = { base, parts, top: topOf([base, ...parts]) };
    cc.parts.set(key, built);
  }
  const root = new THREE.Group();
  root.name = 'voxelTurret_' + type + (b ? '_' + b : '');
  root.position.y = BASE_Y;
  root.add(gridToGroup(THREE, built.base));
  const head = new THREE.Group(); head.name = 'voxelTurretHead'; // 免轉頭：head 保留為空節點，不隨 yaw 轉動
  root.add(head);
  const pitchPivot = new THREE.Group(); pitchPivot.name = 'voxelTurretPitch';
  head.add(pitchPivot);
  const idleSpin = [], floatParts = [];
  const anim = new THREE.Group(); anim.name = 'voxelEnergyCore';
  root.add(anim);
  built.parts.forEach((grid, i) => {
    const spec = D.parts[i];
    const pg = new THREE.Group(); pg.name = 'voxelEnergyPart' + i;
    pg.add(gridToGroup(THREE, grid));
    anim.add(pg);
    if (spec.spin) idleSpin.push({ mesh: pg, speed: spec.spin, axis: 'y' });
    if (spec.bob) floatParts.push({ mesh: pg, amp: spec.bob, speed: spec.bobSpeed ?? 1.7, baseY: 0, phase: spec.phase ?? i * 0.8 });
  });
  const m = new THREE.Object3D(); m.name = 'voxelEnergyMuzzle';
  m.position.set(D.mz[0] * VS, D.mz[1] * VS, D.mz[2] * VS);
  anim.add(m);
  const badgeY = +(BASE_Y + built.top * VS + 0.42).toFixed(2);
  root.userData.voxelTurret = type;
  root.userData.voxelBranch = b || null;
  root.userData.energyTopY = BASE_Y + built.top * VS;
  return {
    root, group: root, base: root, pivot: head, head, pitchPivot, barrels: null,
    muzzles: [m], recoilParts: [], idleSpin, spinParts: idleSpin, floatParts,
    badgeY, stationary: true, branch: b || null, kick: 0, recoil: 0,
  };
}
