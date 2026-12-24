// 20261224g 場景升級 第 2 批（純體素細緻魔幻風）
// 全生態山地／海面岩柱＋純體素大樹／中央魔豆樹／神木／水晶樹＋動態環境粒子
// - 100% 純方塊：所有零件都是共用 BoxGeometry(1,1,1) 縮放而成（無球、圓錐、圓柱、圓環、八面體）
// - 靜態零件以「每頂點上色＋每頂點體素環境光遮蔽（AO）」合併成 1～2 個 Mesh，風格與第 1 批 voxel-scene-landmarks.js 完全一致
// - 每個地景自帶預先配置的體素粒子（每幀只改座標，零 GC）
// - 本檔為獨立模組，尚未接進 game.js／crop-models.js（等預覽確認後再接線）
import * as THREE from 'three';

const UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
UNIT_BOX.userData.shared = true;
const matCache = new Map();
function cachedMat(key, make) { let m = matCache.get(key); if (!m) { m = make(); m.userData.shared = true; matCache.set(key, m); } return m; }
const solidVC = () => cachedMat('solidVC', () => new THREE.MeshLambertMaterial({ vertexColors: true }));
const glowVC = () => cachedMat('glowVC', () => new THREE.MeshBasicMaterial({ vertexColors: true }));
const glassVC = () => cachedMat('glassVC', () => new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x000000, emissiveIntensity: 0 }));
const solidVCPlain = () => cachedMat('solidVCplain', () => new THREE.MeshLambertMaterial({ vertexColors: true }));
const solidColor = (c) => cachedMat('sc' + c, () => new THREE.MeshLambertMaterial({ color: c }));
const glowColor = (c) => cachedMat('gc' + c, () => new THREE.MeshBasicMaterial({ color: c }));
function glowColorT(c, o) { return cachedMat('gt' + c + '_' + o, () => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false })); }

export function getSharedUnitBox() { return UNIT_BOX; }

let seedState = 12345;
function rnd() { seedState = (seedState * 1664525 + 1013904223) >>> 0; return seedState / 4294967296; }
function hash3(x, y, z) {
  let h = (Math.round(x * 16) * 374761393 + Math.round(y * 16) * 668265263 + Math.round(z * 16) * 2147483647) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
}

// ---------------------------------------------------------------- 體素佔用格（AO 用）
class Occupancy {
  constructor() { this.s = new Set(); }
  static k(x, y, z) { return Math.round(x * 8) + ',' + Math.round(y * 8) + ',' + Math.round(z * 8); }
  addBox(cx, cy, cz, sx, sy, sz) {
    const x0 = Math.round((cx - sx / 2) * 8), x1 = Math.round((cx + sx / 2) * 8);
    const y0 = Math.round((cy - sy / 2) * 8), y1 = Math.round((cy + sy / 2) * 8);
    const z0 = Math.round((cz - sz / 2) * 8), z1 = Math.round((cz + sz / 2) * 8);
    for (let x = x0; x < x1; x++) for (let y = y0; y < y1; y++) for (let z = z0; z < z1; z++) this.s.add(x + ',' + y + ',' + z);
  }
  // 以「子格」為單位查詢：座標為子格中心
  filled(x, y, z) { return this.s.has(x + ',' + y + ',' + z); }
}

const FACES = [
  { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0], shade: 0.86 },
  { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0], shade: 0.78 },
  { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1], shade: 1.0 },
  { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1], shade: 0.55 },
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0], shade: 0.92 },
  { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0], shade: 0.72 },
];

// ---------------------------------------------------------------- 建模器
const _c = new THREE.Color();
class Builder {
  constructor(occ) {
    this.occ = occ || new Occupancy();
    this.parts = { solid: [], glow: [], glass: [] };
    this.boxes = []; // {c,s,rot,kind,tag,col}
    this.stack = [new THREE.Matrix4()];
    this.tags = new Map(); // tag -> [{kind,start,count}]
  }
  get m() { return this.stack[this.stack.length - 1]; }
  push(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    const t = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(1, 1, 1));
    this.stack.push(this.m.clone().multiply(t)); return this;
  }
  pop() { this.stack.pop(); return this; }
  // 以「方塊」加入：sx,sy,sz 尺寸，x,y,z 中心
  box(sx, sy, sz, x, y, z, color, kind = 'solid', tag = null, opts = {}) {
    const local = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(opts.rx || 0, opts.ry || 0, opts.rz || 0)), new THREE.Vector3(sx, sy, sz));
    const world = this.m.clone().multiply(local);
    const b = { m: world, s: [sx, sy, sz], c: color, kind, tag, noAO: !!opts.noAO, jitter: opts.jitter ?? 0.05 };
    this.boxes.push(b);
    if (!opts.noOcc && kind !== 'glass') {
      // 只登記無旋轉（或 90 度倍數）的方塊到佔用格
      const e = new THREE.Euler().setFromRotationMatrix(world);
      const axis = [e.x, e.y, e.z].every(a => Math.abs(a / (Math.PI / 2) - Math.round(a / (Math.PI / 2))) < 1e-3);
      if (axis) {
        const p = new THREE.Vector3().setFromMatrixPosition(world);
        const bb = new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(), new THREE.Vector3(1, 1, 1)).applyMatrix4(world);
        this.occ.addBox(p.x, p.y, p.z, bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z);
      }
    }
    return this;
  }
  // 重複四方旋轉（四面對稱）
  four(fn) { for (let i = 0; i < 4; i++) { this.push(0, 0, 0, 0, i * Math.PI / 2, 0); fn(i, this); this.pop(); } return this; }
}

function buildGeometry(builder, kind, range = null) {
  const pos = [], nor = [], col = [], idx = [];
  const ranges = []; // tag ranges
  let vi = 0;
  const list = builder.boxes;
  const occ = builder.occ;
  const v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3();
  for (let bi = 0; bi < list.length; bi++) {
    const b = list[bi];
    if (b.kind !== kind) continue;
    nm.getNormalMatrix(b.m);
    _c.set(b.c);
    const base = [_c.r, _c.g, _c.b];
    const start = vi;
    for (const f of FACES) {
      // 面：4 頂點
      const fv = [];
      for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        v.set(f.n[0] * 0.5 + f.u[0] * su * 0.5 + f.v[0] * sv * 0.5, f.n[1] * 0.5 + f.u[1] * su * 0.5 + f.v[1] * sv * 0.5, f.n[2] * 0.5 + f.u[2] * su * 0.5 + f.v[2] * sv * 0.5).applyMatrix4(b.m);
        fv.push(v.clone());
      }
      n.set(f.n[0], f.n[1], f.n[2]).applyMatrix3(nm).normalize();
      // 將面切成子格（每子格 ≤ 0.125 世界單位）做 AO 與色差
      const lu = Math.hypot(f.u[0] * b.s[0], f.u[1] * b.s[1], f.u[2] * b.s[2]);
      const lv = Math.hypot(f.v[0] * b.s[0], f.v[1] * b.s[1], f.v[2] * b.s[2]);
      // 20261224i 效能優化：每個方塊面保持單一四邊形＋四角頂點 AO（避免 0.125 微格切分造成百萬三角形）
      const nu = 1, nv = 1;
      // 面中心（世界）與法線外側取樣點
      const center = new THREE.Vector3().setFromMatrixPosition(b.m);
      const halfN = 0.5 * Math.abs(f.n[0] * b.s[0]) + 0.5 * Math.abs(f.n[1] * b.s[1]) + 0.5 * Math.abs(f.n[2] * b.s[2]);
      for (let iu = 0; iu < nu; iu++) for (let iv = 0; iv < nv; iv++) {
        const a0 = iu / nu, a1 = (iu + 1) / nu, b0 = iv / nv, b1 = (iv + 1) / nv;
        const lerp = (p, q) => fv[0].clone().lerp(fv[1], p).lerp(fv[3].clone().lerp(fv[2], p), q);
        const q = [lerp(a0, b0), lerp(a1, b0), lerp(a1, b1), lerp(a0, b1)];
        const mid = q[0].clone().add(q[1]).add(q[2]).add(q[3]).multiplyScalar(0.25);
        let ao = 1;
        if (!b.noAO && kind !== 'glow') {
          // 外側一格的鄰居
          const o = mid.clone().addScaledVector(n, 0.0625);
          const tu = new THREE.Vector3().subVectors(q[1], q[0]).normalize();
          const tv = new THREE.Vector3().subVectors(q[3], q[0]).normalize();
          const su = (q[0].distanceTo(q[1])) * 0.5 + 0.0625, sv = (q[0].distanceTo(q[3])) * 0.5 + 0.0625;
          const occAt = (du, dv, dn) => {
            const p = o.clone().addScaledVector(tu, du).addScaledVector(tv, dv).addScaledVector(n, dn);
            return occ.filled(Math.floor(p.x * 8), Math.floor(p.y * 8), Math.floor(p.z * 8));
          };
          const sides = [occAt(-su, 0, 0), occAt(su, 0, 0), occAt(0, -sv, 0), occAt(0, sv, 0)];
          const corners = [occAt(-su, -sv, 0), occAt(su, -sv, 0), occAt(su, sv, 0), occAt(-su, sv, 0)];
          const vtxAO = (s1, s2, c) => (s1 && s2 ? 0 : 3 - (s1 + s2 + c)) / 3;
          const aos = [vtxAO(sides[0], sides[2], corners[0]), vtxAO(sides[1], sides[2], corners[1]), vtxAO(sides[1], sides[3], corners[2]), vtxAO(sides[0], sides[3], corners[3])];
          q._ao = aos;
        }
        const jit = 1 + (hash3(mid.x, mid.y, mid.z) - 0.5) * 2 * b.jitter;
        const shade = kind === 'glow' ? 1 : f.shade;
        for (let k = 0; k < 4; k++) {
          pos.push(q[k].x, q[k].y, q[k].z);
          nor.push(n.x, n.y, n.z);
          const a = q._ao ? 0.62 + 0.38 * q._ao[k] : 1;
          col.push(base[0] * shade * jit * a, base[1] * shade * jit * a, base[2] * shade * jit * a);
        }
        idx.push(vi, vi + 1, vi + 2, vi, vi + 2, vi + 3);
        vi += 4;
      }
    }
    if (b.tag) ranges.push({ tag: b.tag, start, count: vi - start, color: b.c });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.userData.ranges = ranges;
  return g;
}

function makeMeshes(builder, parent, shadow = true) {
  const out = {};
  for (const kind of ['solid', 'glow', 'glass']) {
    if (!builder.boxes.some(b => b.kind === kind)) continue;
    const g = buildGeometry(builder, kind);
    const mesh = new THREE.Mesh(g, kind === 'solid' ? solidVC() : kind === 'glow' ? glowVC() : glassVC());
    if (kind === 'solid') { mesh.castShadow = shadow; mesh.receiveShadow = true; }
    if (kind === 'glass') mesh.renderOrder = 2;
    parent.add(mesh); out[kind] = mesh;
  }
  return out;
}

// 重新上色某 tag（依生態／血量狀態切換配色）
const _col = new THREE.Color();
function recolorTag(mesh, tag, fromColor, toColor) {
  if (!mesh) return;
  const ranges = mesh.geometry.userData.ranges;
  const attr = mesh.geometry.getAttribute('color');
  _col.set(fromColor); const fr = [_col.r, _col.g, _col.b];
  _col.set(toColor); const to = [_col.r, _col.g, _col.b];
  for (const r of ranges) {
    if (r.tag !== tag) continue;
    // 以原頂點色相對於原基準色的比例還原陰影係數
    _col.set(r.color); const or = [_col.r, _col.g, _col.b];
    for (let i = r.start; i < r.start + r.count; i++) {
      for (let k = 0; k < 3; k++) {
        const cur = attr.array[i * 3 + k];
        const ratio = or[k] > 1e-5 ? cur / or[k] : 1;
        attr.array[i * 3 + k] = to[k] * ratio;
      }
    }
    r.color = toColor;
  }
  attr.needsUpdate = true;
}

// ---------------------------------------------------------------- 體素造型工具
// 階梯菱形稜柱：沿 Y 軸，半徑由下往上先放大再縮小（八角形剖面 = 方塊 + 旋轉 45° 方塊）
function shade(color, f) { const c = new THREE.Color(color); c.multiplyScalar(f); return c.getHex(); }
// 階梯菱形稜柱：沿 Y 軸，半徑由下往上先放大再縮小
// 剖面 = 4 片軸向面板 ＋ 4 片對角斜面板（斜面板略暗 → 每個面有清楚的體素刻面層次）
// opts.hollow：外殼只保留表層框，內核可以透出來
function steppedPrism(B, x, y, z, rMax, h, color, kind = 'solid', tag = null, opts = {}) {
  const layers = opts.layers || Math.max(4, Math.round(h / 0.16));
  const lh = h / layers;
  const tipFrac = opts.tip ?? 0.35;
  const diag = opts.color2 ?? shade(color, 0.8);
  for (let i = 0; i < layers; i++) {
    const t = (i + 0.5) / layers;
    let r;
    if (t < tipFrac) r = rMax * (0.22 + 0.78 * (t / tipFrac));
    else if (t > 1 - tipFrac) r = rMax * (0.22 + 0.78 * ((1 - t) / tipFrac));
    else r = rMax;
    if (opts.profile) r = rMax * opts.profile(t);
    const yy = y - h / 2 + (i + 0.5) * lh;
    const rot = opts.rot || 0;
    const band = (opts.bands && i % 3 === 1) ? 1.12 : 1;
    const noAO = kind !== 'solid';
    if (!opts.hollow) {
      B.box(r * 2, lh * 1.02, r * 2, x, yy, z, color, kind, tag, { ry: rot, noAO });
      if (opts.oct !== false) B.box(r * 2, lh * 1.02, r * 2, x, yy, z, diag, kind, opts.tag2 ?? tag, { ry: rot + Math.PI / 4, noAO });
    } else {
      const th = Math.min(r * 0.9, opts.thick ?? 0.12);
      for (let k = 0; k < 4; k++) {
        const a = rot + k * Math.PI / 2;
        B.box(r * 1.0, lh * 1.02, th, x + Math.sin(a) * (r - th / 2), yy, z + Math.cos(a) * (r - th / 2), color, kind, tag, { ry: a, noAO });
        const a2 = a + Math.PI / 4;
        const rr = r * 0.93;
        B.box(r * 0.86, lh * 1.02, th, x + Math.sin(a2) * (rr - th / 2), yy, z + Math.cos(a2) * (rr - th / 2), diag, kind, opts.tag2 ?? tag, { ry: a2, noAO });
      }
    }
  }
}
// 純方塊體素環：由小方塊沿圓周排列（可加符文大塊）
function voxelRing(B, radius, count, size, color, kind = 'glow', tag = null, opts = {}) {
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2 + (opts.phase || 0);
    const rune = opts.runeEvery && i % opts.runeEvery === 0;
    const s = rune ? size * (opts.runeScale || 1.6) : size;
    const c = rune && opts.runeColor != null ? opts.runeColor : color;
    const yy = opts.wave ? Math.sin(a * opts.wave) * (opts.waveAmp || 0.1) : 0;
    B.box(s, rune ? s * 0.8 : s * 0.7, s * (opts.thin || 0.8), Math.cos(a) * radius, yy, Math.sin(a) * radius, c, rune && opts.runeKind ? opts.runeKind : kind, tag, { ry: -a + Math.PI / 2, noAO: true });
  }
}
function ringGroup(radius, count, size, color, opts = {}) {
  const B = new Builder();
  voxelRing(B, radius, count, size, color, opts.kind || 'glow', null, opts);
  const g = new THREE.Group();
  makeMeshes(B, g, false);
  return g;
}

// 粒子：預先配置
function makeParticles(root, count, fn) {
  const parts = [];
  for (let i = 0; i < count; i++) {
    const d = fn(i, count);
    const m = new THREE.Mesh(UNIT_BOX, d.glow === false ? solidColor(d.color) : glowColor(d.color));
    m.scale.setScalar(d.size);
    root.add(m);
    parts.push({ m, ...d, i });
  }
  return parts;
}

// ================================================================ 生態配色

// ================================================================ 第 2 批工具
function mulberry(seed) { let a = (seed >>> 0) || 1; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pick = (R, arr) => arr[Math.floor(R() * arr.length) % arr.length];

// 階梯式圓丘／岩層：以方塊格點堆出圓潤但全方塊的輪廓（每層頂面鋪 cap 色）
// o: {cx, cz, y, r, h, sx, sz, rock:[..], cap, capEdge, cell, R, capAll, jitter, topShrink}
function moundLayer(B, o) {
  const cell = o.cell || 0.5;
  const R = o.R || Math.random;
  const sx = o.sx || 1, sz = o.sz || 1;
  const n = Math.ceil(o.r / cell) + 1;
  const rocks = o.rock;
  for (let ix = -n; ix <= n; ix++) for (let iz = -n; iz <= n; iz++) {
    const x = ix * cell, z = iz * cell;
    const d = Math.hypot(x / sx, z / sz) / o.r;
    const wob = (hash3(x + o.cx * 3.1 + (o.seed || 0), o.y, z + o.cz * 2.7) - 0.5) * (o.jitter ?? 0.22);
    if (d + wob > 1) continue;
    const c = pick(R, rocks);
    B.box(cell * 1.01, o.h, cell * 1.01, o.cx + x, o.y + o.h / 2, o.cz + z, c);
    if (o.cap != null) {
      const edge = d + wob > (o.capEdge ?? 0.72);
      const cc = edge && o.capEdgeColor != null ? o.capEdgeColor : (Array.isArray(o.cap) ? pick(R, o.cap) : o.cap);
      if (o.capChance == null || R() < o.capChance || !edge) B.box(cell * 1.01, o.capH || 0.12, cell * 1.01, o.cx + x, o.y + o.h + (o.capH || 0.12) / 2 - 0.005, o.cz + z, cc);
    }
  }
}

// 小方塊堆疊的階梯稜晶（沿自身 +Y），可傾斜
function crystalShard(B, x, y, z, r, h, cols, opts = {}) {
  B.push(x, y, z, opts.rx || 0, opts.ry || 0, opts.rz || 0);
  const layers = opts.layers || Math.max(3, Math.round(h / 0.22));
  const lh = h / layers;
  const kind = opts.kind || 'glow';
  for (let i = 0; i < layers; i++) {
    const t = (i + 0.5) / layers;
    let rr = t < 0.3 ? r * (0.55 + 0.45 * t / 0.3) : r * (1 - 0.85 * (t - 0.3) / 0.7);
    rr = Math.max(rr, r * 0.18);
    const c = t > 0.78 && cols[2] != null ? cols[2] : (i % 2 ? cols[1] ?? cols[0] : cols[0]);
    B.box(rr * 2, lh * 1.03, rr * 2, 0, (i + 0.5) * lh, 0, c, kind, opts.tag || null, { ry: (opts.spin || 0) + (i % 2) * (opts.twist || 0), noAO: kind !== 'solid' });
  }
  B.pop();
}

// 體素松樹／雪松（純方塊層疊）
function voxelPine(B, x, y, z, s, cols, snow = null) {
  const [trunk, d1, d2, d3] = cols;
  B.box(0.16 * s, 0.5 * s, 0.16 * s, x, y + 0.25 * s, z, trunk);
  const tiers = [[1.0, 0.34], [0.78, 0.32], [0.56, 0.3], [0.32, 0.34]];
  let yy = y + 0.3 * s;
  tiers.forEach(([w, h], i) => {
    B.box(w * s, h * s, w * s, x, yy + h * s / 2, z, i % 2 ? d2 : d1);
    B.box(w * s * 0.7, h * s * 0.5, w * s * 1.04, x, yy + h * s * 0.55, z, d3);
    if (snow) { B.box(w * s * 0.8, 0.07 * s, w * s * 0.8, x, yy + h * s + 0.02 * s, z, snow); }
    yy += h * s * 0.78;
  });
  if (snow) B.box(0.14 * s, 0.14 * s, 0.14 * s, x, yy + 0.05 * s, z, snow);
}

function flowerCluster(B, x, y, z, s, petal, core, R) {
  for (let i = 0; i < 3; i++) {
    const a = R() * 6.28, rr = i * 0.13 * s;
    const fx = x + Math.cos(a) * rr, fz = z + Math.sin(a) * rr;
    const hh = (0.18 + R() * 0.12) * s;
    B.box(0.04 * s, hh, 0.04 * s, fx, y + hh / 2, fz, 0x3f8f3a);
    const p = pick(R, petal);
    B.box(0.16 * s, 0.06 * s, 0.06 * s, fx, y + hh + 0.03 * s, fz, p);
    B.box(0.06 * s, 0.06 * s, 0.16 * s, fx, y + hh + 0.03 * s, fz, p);
    B.box(0.06 * s, 0.05 * s, 0.06 * s, fx, y + hh + 0.05 * s, fz, core);
  }
}

// 粒子：以單一 InstancedMesh 批次渲染（20261224i 效能優化：每座地景粒子 14~22 draw calls -> 1~2 draw calls）
const _pCol = new THREE.Color();
const instGlowMat = () => cachedMat('instGlow', () => new THREE.MeshBasicMaterial({ color: 0xffffff }));
const instSolidMat = () => cachedMat('instSolid', () => new THREE.MeshLambertMaterial({ color: 0xffffff }));
function natureParticles(parent, count, fn) {
  const parts = [];
  const glowIdx = [], solidIdx = [];
  for (let i = 0; i < count; i++) {
    const d = fn(i, count);
    const m = new THREE.Object3D();
    m.scale.setScalar(d.size);
    const p = { m, ph: i / count, ...d, i, _im: null, _ii: 0 };
    parts.push(p);
    if (d.glow === false) solidIdx.push(p); else glowIdx.push(p);
  }
  const insts = [];
  const makeBatch = (arr, mat) => {
    if (!arr.length) return;
    const im = new THREE.InstancedMesh(UNIT_BOX, mat, arr.length);
    im.castShadow = false; im.receiveShadow = false; im.frustumCulled = false;
    for (let k = 0; k < arr.length; k++) {
      const p = arr[k];
      p._im = im; p._ii = k;
      p.m.updateMatrix();
      im.setMatrixAt(k, p.m.matrix);
      im.setColorAt(k, _pCol.set(p.color));
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    parent.add(im);
    insts.push(im);
  };
  makeBatch(glowIdx, instGlowMat());
  makeBatch(solidIdx, instSolidMat());
  parts._insts = insts;
  return parts;
}
function flushNatureParticles(parts) {
  if (!parts || !parts._insts || !parts._insts.length) return;
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (!p._im) continue;
    p.m.updateMatrix();
    p._im.setMatrixAt(p._ii, p.m.matrix);
  }
  for (const im of parts._insts) im.instanceMatrix.needsUpdate = true;
}

function finishRoot(root, B, st, scale = 1, castShadow = true) {
  const body = new THREE.Group();
  makeMeshes(B, body, castShadow);
  root.add(body);
  st.body = body;
  root.userData.nat = st;
  if (scale !== 1) root.scale.setScalar(scale);
  return root;
}

export const NATURE_BIOME_PALETTES = {
  plains:  { label: '平原', rock: [0x7d8088, 0x8b8e96, 0x6f727a, 0x979aa2], rockDark: 0x55585f, cap: [0x5fae45, 0x6cbf4c, 0x559f3e], capEdge: 0x86cf5a, water: 0x4fc3f7, waterLight: 0xb3e5fc, rune: 0x4fc3f7 },
  tundra:  { label: '冰原', rock: [0x6f8fa8, 0x7e9db5, 0x62829c, 0x8aa8bf], rockDark: 0x4b6a84, cap: [0xeef6fb, 0xf8fcff, 0xe2eef7], capEdge: 0xd3e6f2, ice: 0x7fe7ff, iceDeep: 0x2aa8e0, iceLight: 0xe1f8ff, rune: 0x38e1ff },
  hell:    { label: '地獄', rock: [0x2a2228, 0x342a30, 0x221b20, 0x3d323a], rockDark: 0x181317, lava: 0xff6a1a, lavaHot: 0xffc24d, lavaDeep: 0xd8340c, rune: 0xff7043 },
  sky:     { label: '天空', rock: [0xb9c3d1, 0xc6cfdb, 0xaab5c5, 0xd2d9e3], rockDark: 0x8c98aa, grass: [0x7ccf6a, 0x8ada74, 0x6fc25e], jade: 0xf3efe2, jadeDark: 0xcfc7b2, gold: 0xe9bf55, cloud: 0xf6f8fc, cloudShade: 0xdbe3ef, rune: 0xf6c945 },
  endless: { label: '無盡', rock: [0x2f2a52, 0x383164, 0x28234a, 0x413a70], rockDark: 0x1c1836, crystal: 0xb388ff, crystalDeep: 0x6a3fd1, crystalLight: 0xede7f6, gold: 0xffd36b, rune: 0xb388ff },
};
function normBiome(b) { if (b === 'sky_islands') return 'sky'; return NATURE_BIOME_PALETTES[b] ? b : 'plains'; }

// ================================================================ 山地地標（5 生態）
function mountainPlains(B, root, st, R, v) {
  const P = NATURE_BIOME_PALETTES.plains;
  const rocks = P.rock;
  // 海面岩基（露出水面的礁岩裙）
  moundLayer(B, { cx: 0, cz: 0, y: 0, r: 3.9, h: 0.45, sx: 1.08, rock: [0x5d6068, 0x55585f, 0x676a72], cell: 0.55, R, jitter: 0.3 });
  moundLayer(B, { cx: 0, cz: 0, y: 0.45, r: 3.45, h: 0.55, sx: 1.05, rock: rocks, cap: [0x6aa84a, 0x5f9e42], capEdge: 0.55, capH: 0.1, cell: 0.5, R });
  // 主山體：多階峭壁
  const tiers = [
    { y: 1.0, r: 2.95, h: 0.85, cx: -0.1 },
    { y: 1.85, r: 2.45, h: 0.8, cx: -0.25 },
    { y: 2.65, r: 2.0, h: 0.8, cx: -0.35 },
    { y: 3.45, r: 1.55, h: 0.75, cx: -0.45 },
    { y: 4.2, r: 1.1, h: 0.7, cx: -0.5 },
    { y: 4.9, r: 0.62, h: 0.55, cx: -0.5 },
  ];
  tiers.forEach((t, i) => moundLayer(B, { cx: t.cx, cz: -0.2 - i * 0.05, y: t.y, r: t.r, h: t.h, rock: rocks, cap: P.cap, capEdgeColor: P.capEdge, capEdge: 0.7, capH: 0.14, cell: 0.46, R, seed: i }));
  // 右側副峰
  moundLayer(B, { cx: 1.9, cz: -0.9, y: 1.0, r: 1.35, h: 1.1, rock: rocks, cap: P.cap, capH: 0.12, cell: 0.45, R });
  moundLayer(B, { cx: 2.0, cz: -1.0, y: 2.1, r: 0.95, h: 0.9, rock: rocks, cap: P.cap, capH: 0.12, cell: 0.42, R });
  moundLayer(B, { cx: 2.05, cz: -1.05, y: 3.0, r: 0.55, h: 0.6, rock: rocks, cap: P.cap, capH: 0.12, cell: 0.4, R });
  // 斷層石階（正面左側往上的階梯岩）
  for (let i = 0; i < 6; i++) {
    B.box(0.62, 0.26, 0.5, -2.55 + i * 0.34, 1.05 + i * 0.42, 1.75 - i * 0.22, i % 2 ? 0x8f929a : 0x7d8088, 'solid', null, { ry: 0.25 });
    if (i % 2 === 0) B.box(0.5, 0.06, 0.4, -2.55 + i * 0.34, 1.2 + i * 0.42, 1.75 - i * 0.22, 0x6cbf4c, 'solid', null, { ry: 0.25 });
  }
  // 峭壁垂掛青苔條
  for (let i = 0; i < 9; i++) {
    const x = -2.3 + i * 0.55;
    if (Math.abs(x - 0.45) < 0.5) continue;
    const len = 0.3 + R() * 0.6;
    B.box(0.22, len, 0.08, x, 2.55 - len / 2, 1.62 - Math.abs(x) * 0.12, i % 3 ? 0x4f9a3c : 0x6cbf4c);
  }
  // 發光天藍體素小瀑布：從第 4 階前緣落下，分段錯位的水塊＋白色水花
  const fx = 0.45;
  const top = 4.2, bot = 1.02;
  const segs = 13;
  for (let i = 0; i < segs; i++) {
    const t = i / (segs - 1);
    const y = top - t * (top - bot);
    const z = 1.22 + t * 0.95;
    const w = 0.5 + t * 0.18;
    B.box(w, 0.3, 0.16, fx + Math.sin(i * 1.7) * 0.04, y, z, i % 3 === 0 ? P.waterLight : P.water, 'glow', 'water');
    if (i % 2 === 0) B.box(0.12, 0.26, 0.14, fx + w / 2 + 0.05, y - 0.05, z, P.waterLight, 'glow', 'water');
    if (i % 3 === 1) B.box(0.1, 0.22, 0.14, fx - w / 2 - 0.05, y + 0.04, z, 0x81d4fa, 'glow', 'water');
  }
  // 瀑布源頭水潭邊
  B.box(0.9, 0.12, 0.5, fx, top + 0.1, 1.05, P.water, 'glow', 'water');
  // 底部水潭＋潭邊石
  moundLayer(B, { cx: fx, cz: 2.55, y: 1.0, r: 0.95, h: 0.08, sx: 1.25, rock: [P.water], cell: 0.32, R, jitter: 0.1 });
  for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; B.box(0.34, 0.22, 0.3, fx + Math.cos(a) * 1.25, 1.08, 2.55 + Math.sin(a) * 0.9, pick(R, rocks)); }
  // 頂部體素小松樹與小花簇
  voxelPine(B, -0.55, 5.55, -0.45, 0.95, [0x6d4c33, 0x2f7d32, 0x3c9140, 0x4aa34a]);
  voxelPine(B, 2.05, 3.6, -1.05, 0.6, [0x6d4c33, 0x2f7d32, 0x3c9140, 0x4aa34a]);
  flowerCluster(B, 0.05, 5.56, -0.2, 1.0, [0xfff176, 0xf48fb1, 0xffffff], 0xffb300, R);
  flowerCluster(B, -1.5, 3.6, 0.9, 0.9, [0xf48fb1, 0xffffff], 0xffeb3b, R);
  flowerCluster(B, 1.7, 1.02 + 0.1, 1.9, 0.9, [0xfff176, 0xffffff], 0xffb300, R);
  // 瀑布流動的亮水塊（動態）
  const flow = new THREE.Group(); root.add(flow);
  st.flow = [];
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(UNIT_BOX, glowColor(i % 2 ? 0xe1f5fe : 0xb3e5fc));
    m.scale.set(0.16, 0.22, 0.06); flow.add(m); st.flow.push({ m, ph: i / 6, off: (i % 3 - 1) * 0.16 });
  }
  st.flowPath = { fx, top, bot };
  st.parts = natureParticles(root, 14, (i) => ({ color: i % 3 ? 0xdff6ff : 0xffffff, size: 0.08 + (i % 3) * 0.03, glow: true, a: R() * 6.28, r: 0.5 + R() * 0.7, spd: 0.25 + R() * 0.3 }));
  st.mistAt = { x: fx, y: 1.15, z: 2.6 };
  st.light = null; // 20261224i 移除多餘 PointLight 避免全場 Shader 重編譯
}

function mountainTundra(B, root, st, R, v) {
  const P = NATURE_BIOME_PALETTES.tundra;
  const rocks = P.rock;
  moundLayer(B, { cx: 0, cz: 0, y: 0, r: 3.9, h: 0.4, sx: 1.1, rock: [0x9fc3dc, 0xb6d4e8, 0x8fb6d0], cap: P.cap, capH: 0.1, cell: 0.55, R, jitter: 0.3 });
  // 階梯式雪覆冰峰：主峰
  const tiers = [
    { y: 0.4, r: 3.2, h: 0.8, cx: -0.2, cz: 0 },
    { y: 1.2, r: 2.65, h: 0.8, cx: -0.3, cz: -0.1 },
    { y: 2.0, r: 2.15, h: 0.85, cx: -0.35, cz: -0.15 },
    { y: 2.85, r: 1.65, h: 0.85, cx: -0.4, cz: -0.2 },
    { y: 3.7, r: 1.2, h: 0.85, cx: -0.45, cz: -0.2 },
    { y: 4.55, r: 0.78, h: 0.8, cx: -0.45, cz: -0.2 },
    { y: 5.35, r: 0.4, h: 0.6, cx: -0.45, cz: -0.2 },
  ];
  tiers.forEach((t, i) => {
    moundLayer(B, { cx: t.cx, cz: t.cz, y: t.y, r: t.r, h: t.h, rock: rocks, cap: P.cap, capEdgeColor: 0xd6e8f4, capEdge: 0.62, capH: 0.18, cell: 0.45, R, seed: i * 2 });
    // 露出的藍冰岩帶
    if (i % 2 === 1) B.box(0.5, 0.3, 0.12, t.cx - t.r * 0.55, t.y + t.h * 0.5, t.cz + t.r * 0.8, P.iceDeep, 'glow');
  });
  // 側峰
  moundLayer(B, { cx: 2.0, cz: -0.6, y: 0.4, r: 1.45, h: 1.2, rock: rocks, cap: P.cap, capH: 0.18, cell: 0.45, R });
  moundLayer(B, { cx: 2.1, cz: -0.7, y: 1.6, r: 1.0, h: 1.1, rock: rocks, cap: P.cap, capH: 0.18, cell: 0.42, R });
  moundLayer(B, { cx: 2.15, cz: -0.75, y: 2.7, r: 0.55, h: 0.9, rock: rocks, cap: P.cap, capH: 0.16, cell: 0.4, R });
  // 冰柱垂掛（屋簷冰凌）
  for (let i = 0; i < 6; i++) { const x = -2.2 + i * 0.7; B.box(0.14, 0.3 + (i % 3) * 0.14, 0.14, x, 2.0 - 0.2 - (i % 3) * 0.07, 1.75 - Math.abs(x + 0.3) * 0.18, P.iceLight, 'glow'); }
  // 半透明亮藍體素冰晶簇
  const iceCols = [P.ice, P.iceDeep, P.iceLight];
  crystalShard(B, 1.35, 2.0, 1.25, 0.3, 1.5, iceCols, { rz: -0.18, kind: 'glow' });
  crystalShard(B, 1.85, 2.0, 0.95, 0.22, 1.0, iceCols, { rz: -0.42, rx: -0.1, kind: 'glow' });
  crystalShard(B, 0.95, 2.0, 1.55, 0.2, 0.8, iceCols, { rz: 0.2, rx: 0.25, kind: 'glow' });
  crystalShard(B, -2.0, 1.2, 1.3, 0.26, 1.25, iceCols, { rz: 0.22, kind: 'glow' });
  crystalShard(B, -2.45, 1.2, 0.8, 0.18, 0.8, iceCols, { rz: 0.45, kind: 'glow' });
  crystalShard(B, -1.0, 3.7, 0.75, 0.2, 0.95, iceCols, { rx: 0.2, kind: 'glow' });
  crystalShard(B, 0.1, 4.55, 0.45, 0.17, 0.8, iceCols, { rz: -0.2, kind: 'glow' });
  // 雪松
  voxelPine(B, -2.2, 1.38, -0.9, 1.0, [0x5d4037, 0x1f5a3a, 0x2a6e46, 0x357f52], 0xf4fbff);
  voxelPine(B, 2.2, 1.78, 0.7, 0.8, [0x5d4037, 0x1f5a3a, 0x2a6e46, 0x357f52], 0xf4fbff);
  voxelPine(B, 0.9, 1.38, 2.1, 0.65, [0x5d4037, 0x1f5a3a, 0x2a6e46, 0x357f52], 0xf4fbff);
  st.light = null; // 20261224i 移除多餘 PointLight 避免全場 Shader 重編譯
  st.parts = natureParticles(root, 26, (i) => ({ color: i % 4 ? 0xffffff : 0xdff4ff, size: 0.07 + (i % 3) * 0.025, glow: true, a: R() * 6.28, r: 1.0 + R() * 2.8, spd: 0.08 + R() * 0.08, sw: R() * 6.28 }));
}

function mountainHell(B, root, st, R, v) {
  const P = NATURE_BIOME_PALETTES.hell;
  const rocks = P.rock;
  moundLayer(B, { cx: 0, cz: 0, y: 0, r: 4.0, h: 0.4, sx: 1.1, rock: [0x1e181c, 0x261e23, 0x1a1518], cell: 0.55, R, jitter: 0.3 });
  // 底部裂縫岩漿
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28 + 0.3; const rr = 3.0 + (i % 3) * 0.25; B.box(0.5 + (i % 2) * 0.3, 0.06, 0.14, Math.cos(a) * rr, 0.41, Math.sin(a) * rr * 0.92, i % 3 ? P.lava : P.lavaHot, 'glow', 'lava', { ry: -a + Math.PI / 2 }); }
  const tiers = [
    { y: 0.4, r: 3.25, h: 0.8 },
    { y: 1.2, r: 2.8, h: 0.8 },
    { y: 2.0, r: 2.35, h: 0.8 },
    { y: 2.8, r: 1.95, h: 0.75 },
    { y: 3.55, r: 1.65, h: 0.7 },
  ];
  tiers.forEach((t, i) => moundLayer(B, { cx: 0, cz: -0.1, y: t.y, r: t.r, h: t.h, rock: rocks, cell: 0.45, R, seed: i * 3 }));
  // 鋸齒火山口邊緣
  const rimY = 4.25;
  for (let i = 0; i < 14; i++) {
    const a = i / 14 * 6.28;
    const hgt = 0.35 + ((i * 7) % 4) * 0.22;
    B.box(0.5, hgt, 0.5, Math.cos(a) * 1.45, rimY + hgt / 2 - 0.05, -0.1 + Math.sin(a) * 1.45, pick(R, rocks), 'solid', null, { ry: -a });
    if (i % 3 === 0) B.box(0.3, hgt * 0.6, 0.3, Math.cos(a) * 1.75, rimY + hgt * 0.3, -0.1 + Math.sin(a) * 1.75, 0x3d323a, 'solid', null, { ry: -a });
  }
  // 火山口岩漿湖
  moundLayer(B, { cx: 0, cz: -0.1, y: rimY - 0.12, r: 1.2, h: 0.1, rock: [P.lava], cell: 0.3, R, jitter: 0.1 });
  B.box(0.5, 0.12, 0.5, 0.1, rimY + 0.02, -0.1, P.lavaHot, 'glow', 'lava');
  // 階梯流動熔岩槽：正面由火山口往下，左右交錯的階梯
  const path = [[0.0, 4.2, 1.35], [0.15, 3.75, 1.75], [-0.1, 3.3, 2.05], [0.2, 2.85, 2.35], [0.45, 2.4, 2.6], [0.25, 1.95, 2.85], [-0.05, 1.5, 3.05], [-0.3, 1.05, 3.25], [-0.35, 0.5, 3.55]];
  path.forEach(([x, y, z], i) => {
    B.box(0.62, 0.12, 0.5, x, y, z, i % 2 ? P.lava : P.lavaHot, 'glow', 'lava');
    // 槽壁黑曜石
    B.box(0.16, 0.26, 0.52, x - 0.38, y + 0.02, z, 0x1a1518);
    B.box(0.16, 0.26, 0.52, x + 0.38, y + 0.02, z, 0x1a1518);
    if (i < path.length - 1) { const n = path[i + 1]; B.box(0.5, Math.max(0.12, y - n[1]), 0.12, (x + n[0]) / 2, (y + n[1]) / 2 - 0.02, n[2] - 0.2, P.lavaDeep, 'glow', 'lava'); }
  });
  // 岩漿池
  moundLayer(B, { cx: -0.35, cz: 3.75, y: 0.4, r: 0.7, h: 0.06, sx: 1.3, rock: [P.lava], cell: 0.28, R, jitter: 0.1 });
  // 側面岩漿裂紋
  for (let i = 0; i < 5; i++) B.box(0.1, 0.34, 0.08, -2.0 + i * 0.12, 2.9 - i * 0.36, 1.55 - i * 0.1 + 0.7 - Math.abs(-2.0 + i * 0.12) * 0.0, i % 2 ? P.lava : P.lavaDeep, 'glow', 'lava', { rz: 0.3 });
  for (let i = 0; i < 4; i++) B.box(0.09, 0.36, 0.08, 1.9 - i * 0.1, 2.2 - i * 0.38, 1.75 - i * 0.12, P.lava, 'glow', 'lava', { rz: -0.25 });
  // 黑曜石尖刺
  crystalShard(B, -2.7, 0.4, -1.2, 0.28, 1.6, [0x2c2433, 0x3d3346, 0x4c4058], { kind: 'solid', rz: 0.2 });
  crystalShard(B, 2.8, 0.4, -0.8, 0.26, 1.3, [0x2c2433, 0x3d3346, 0x4c4058], { kind: 'solid', rz: -0.25 });
  st.light = null; // 20261224i 移除多餘 PointLight 避免全場 Shader 重編譯
  st.lavaGlow = [];
  root.userData._lavaPending = true;
  // 上升橘紅火星＋灰黑火山煙
  st.parts = natureParticles(root, 22, (i) => { const smoke = i % 3 === 0; return { color: smoke ? (i % 2 ? 0x3a3438 : 0x4a4248) : (i % 2 ? 0xff8a3c : 0xffc24d), size: smoke ? 0.26 + (i % 3) * 0.06 : 0.08 + (i % 3) * 0.025, glow: !smoke, smoke, a: R() * 6.28, r: 0.3 + R() * 0.6, spd: smoke ? 0.12 + R() * 0.06 : 0.28 + R() * 0.2 }; });
  st.smokeBase = 4.4;
}

function mountainSky(B, root, st, R, v) {
  const P = NATURE_BIOME_PALETTES.sky;
  // 浮空岩山：下半倒錐岩根
  const under = [
    { y: 0.0, r: 0.45, h: 0.55 },
    { y: 0.55, r: 0.85, h: 0.55 },
    { y: 1.1, r: 1.3, h: 0.55 },
    { y: 1.65, r: 1.8, h: 0.55 },
    { y: 2.2, r: 2.3, h: 0.5 },
  ];
  under.forEach((t, i) => moundLayer(B, { cx: 0, cz: 0, y: t.y, r: t.r, h: t.h, rock: i < 2 ? [0x9aa6b8, 0xa6b1c2] : P.rock, cell: 0.42, R, seed: i }));
  // 頂部草原平台
  moundLayer(B, { cx: 0, cz: 0, y: 2.7, r: 2.75, h: 0.55, sx: 1.08, rock: P.rock, cap: P.grass, capEdgeColor: 0x9be07f, capEdge: 0.78, capH: 0.16, cell: 0.45, R });
  const topY = 3.41;
  // 後方小山丘
  moundLayer(B, { cx: -1.2, cz: -1.1, y: topY, r: 1.0, h: 0.5, rock: P.rock, cap: P.grass, capH: 0.14, cell: 0.4, R });
  moundLayer(B, { cx: -1.25, cz: -1.15, y: topY + 0.5, r: 0.6, h: 0.4, rock: P.rock, cap: P.grass, capH: 0.12, cell: 0.38, R });
  // 底部純方塊雲帶
  const clouds = new THREE.Group(); root.add(clouds); st.clouds = clouds;
  const CB = new Builder();
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * 6.28;
    const rr = 2.0 + (i % 3) * 0.35;
    const s = 0.7 + ((i * 5) % 4) * 0.14;
    CB.box(s * 1.3, s * 0.55, s, Math.cos(a) * rr * 1.1, 1.35 + Math.sin(i * 2.1) * 0.25, Math.sin(a) * rr, i % 3 ? P.cloud : P.cloudShade, 'solid', null, { ry: -a });
    if (i % 2 === 0) CB.box(s * 0.8, s * 0.45, s * 0.7, Math.cos(a + 0.2) * rr * 1.1, 1.75 + Math.sin(i * 2.1) * 0.25, Math.sin(a + 0.2) * rr, P.cloud, 'solid', null, { ry: -a });
  }
  for (let i = 0; i < 5; i++) CB.box(0.7, 0.4, 0.6, (i - 2) * 0.55, 0.55 + (i % 2) * 0.15, 0.3 + (i % 3) * 0.2, i % 2 ? P.cloud : P.cloudShade);
  makeMeshes(CB, clouds, false);
  // 白玉神殿：階梯台基＋金邊古柱遺跡
  B.box(2.3, 0.18, 1.9, 0.35, topY + 0.09, 0.25, P.jadeDark);
  B.box(2.0, 0.16, 1.6, 0.35, topY + 0.26, 0.25, P.jade);
  B.box(2.04, 0.04, 1.64, 0.35, topY + 0.35, 0.25, P.gold);
  const colH = 1.7;
  const cols = [[-0.45, -0.35, 1], [1.15, -0.35, 1], [-0.45, 0.85, 0.55], [1.15, 0.85, 1]];
  cols.forEach(([x, z, f], i) => {
    const h = colH * f;
    B.box(0.42, 0.12, 0.42, x, topY + 0.4, z, P.jadeDark);
    B.box(0.3, h, 0.3, x, topY + 0.46 + h / 2, z, P.jade);
    B.box(0.08, h * 0.9, 0.02, x - 0.07, topY + 0.46 + h / 2, z + 0.155, P.jadeDark);
    B.box(0.08, h * 0.9, 0.02, x + 0.07, topY + 0.46 + h / 2, z + 0.155, P.jadeDark);
    if (f === 1) { B.box(0.44, 0.12, 0.44, x, topY + 0.5 + h, z, P.jadeDark); B.box(0.46, 0.04, 0.46, x, topY + 0.44 + h, z, P.gold); }
    else { B.box(0.26, 0.18, 0.26, x + 0.35, topY + 0.43, z + 0.2, P.jade, 'solid', null, { ry: 0.5 }); } // 斷柱倒地
  });
  // 橫樑（殘缺）
  B.box(1.95, 0.2, 0.36, 0.35, topY + 0.46 + colH + 0.16, -0.35, P.jade);
  B.box(1.99, 0.05, 0.4, 0.35, topY + 0.46 + colH + 0.28, -0.35, P.gold);
  B.box(0.36, 0.2, 1.0, 1.15, topY + 0.46 + colH + 0.16, 0.2, P.jade);
  // 三角山牆（階梯方塊）
  for (let i = 0; i < 4; i++) { const w = 1.7 - i * 0.42; B.box(w, 0.18, 0.3, 0.35, topY + 0.46 + colH + 0.4 + i * 0.18, -0.35, i % 2 ? P.jadeDark : P.jade); }
  B.box(0.2, 0.2, 0.2, 0.35, topY + 0.46 + colH + 1.15, -0.35, P.gold, 'glow');
  // 神殿中央懸浮金晶
  st.crystalAt = [0.35, topY + 1.25, 0.2];
  // 小樹與花
  voxelPine(B, -1.25, topY + 0.9 + 0.12, -1.15, 0.6, [0x8d6e63, 0x4caf50, 0x66bb6a, 0x81c784]);
  flowerCluster(B, 1.8, topY, 1.0, 0.8, [0xfff59d, 0xffffff], 0xffca28, R);
  st.light = null; // 20261224i 移除多餘 PointLight 避免全場 Shader 重編譯
  st.parts = natureParticles(root, 18, (i) => ({ color: i % 3 ? 0xfff1c4 : 0xffffff, size: 0.06 + (i % 3) * 0.025, glow: true, a: R() * 6.28, r: 1.2 + R() * 2.0, spd: 0.1 + R() * 0.1 }));
}

function mountainEndless(B, root, st, R, v) {
  const P = NATURE_BIOME_PALETTES.endless;
  const rocks = P.rock;
  moundLayer(B, { cx: 0, cz: 0, y: 0, r: 3.8, h: 0.4, sx: 1.1, rock: [0x1c1836, 0x231e42, 0x1a1633], cell: 0.55, R, jitter: 0.3 });
  // 虛空符文地環
  for (let i = 0; i < 18; i++) { const a = i / 18 * 6.28; if (i % 3 === 2) continue; B.box(0.22, 0.05, 0.1, Math.cos(a) * 3.25, 0.42, Math.sin(a) * 3.0, i % 2 ? P.crystal : P.gold, 'glow', null, { ry: -a }); }
  const tiers = [
    { y: 0.4, r: 3.0, h: 0.85, cx: 0 },
    { y: 1.25, r: 2.45, h: 0.85, cx: 0.1 },
    { y: 2.1, r: 1.95, h: 0.9, cx: 0.15 },
    { y: 3.0, r: 1.45, h: 0.9, cx: 0.2 },
    { y: 3.9, r: 1.0, h: 0.85, cx: 0.2 },
    { y: 4.75, r: 0.55, h: 0.7, cx: 0.2 },
  ];
  tiers.forEach((t, i) => moundLayer(B, { cx: t.cx, cz: -0.15, y: t.y, r: t.r, h: t.h, rock: rocks, cell: 0.45, R, seed: i * 5 }));
  // 玄武岩柱狀節理（側面豎直方柱）
  for (let i = 0; i < 10; i++) { const a = i / 10 * 6.28 + 0.2; const rr = 2.55; B.box(0.36, 0.9 + (i % 3) * 0.3, 0.36, Math.cos(a) * rr, 0.4 + 0.45 + (i % 3) * 0.15, -0.15 + Math.sin(a) * rr * 0.95, i % 2 ? 0x383164 : 0x28234a); }
  // 斜插發光紫晶柱
  const cc = [P.crystal, P.crystalDeep, P.crystalLight];
  crystalShard(B, 0.2, 5.3, -0.15, 0.42, 2.0, cc, {});
  crystalShard(B, -1.3, 2.1, 1.2, 0.34, 1.9, cc, { rz: 0.45, rx: 0.25 });
  crystalShard(B, 1.55, 2.1, 1.0, 0.3, 1.6, cc, { rz: -0.5, rx: 0.2 });
  crystalShard(B, 1.3, 3.0, -1.0, 0.26, 1.4, cc, { rz: -0.35, rx: -0.35 });
  crystalShard(B, -1.9, 1.25, -0.6, 0.24, 1.2, cc, { rz: 0.55, rx: -0.2 });
  crystalShard(B, -0.6, 3.9, 0.7, 0.2, 1.0, cc, { rx: 0.4 });
  crystalShard(B, 2.3, 0.4, 1.6, 0.22, 1.0, cc, { rz: -0.2 });
  st.light = null; // 20261224i 移除多餘 PointLight 避免全場 Shader 重編譯
  // 環繞浮空碎岩
  st.orbit = [];
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Group();
    const FB = new Builder();
    const s = 0.3 + (i % 3) * 0.1;
    FB.box(s * 1.2, s, s, 0, 0, 0, pick(R, rocks), 'solid', null, { ry: i * 0.5 });
    FB.box(s * 0.7, s * 0.6, s * 0.7, s * 0.4, s * 0.5, 0, 0x413a70, 'solid', null, { ry: i });
    FB.box(s * 0.3, s * 0.5, s * 0.3, -s * 0.2, -s * 0.6, s * 0.1, i % 2 ? P.crystal : P.crystalDeep, 'glow');
    makeMeshes(FB, g, false);
    root.add(g);
    st.orbit.push({ g, a: i / 6 * 6.28, r: 3.0 + (i % 2) * 0.5, y: 2.2 + (i % 3) * 0.9, sp: 0.25 + (i % 3) * 0.05 });
  }
  st.parts = natureParticles(root, 22, (i) => ({ color: i % 4 === 0 ? P.gold : (i % 2 ? 0xd1c4ff : 0xb388ff), size: 0.07 + (i % 3) * 0.025, glow: true, a: R() * 6.28, r: 0.8 + R() * 2.2, spd: 0.12 + R() * 0.12 }));
}

const MOUNTAINS = { plains: mountainPlains, tundra: mountainTundra, hell: mountainHell, sky: mountainSky, endless: mountainEndless };

export function buildBiomeMountain(biome = 'plains', variant = 0, scale = 1) {
  const b = normBiome(biome);
  const root = new THREE.Group();
  root.name = 'biomeMountain_' + b;
  const B = new Builder();
  const R = mulberry(7919 + variant * 131 + b.length * 17);
  const st = { type: 'mountain', biome: b, variant };
  MOUNTAINS[b](B, root, st, R, variant);
  finishRoot(root, B, st, scale, false);
  if (b === 'hell') {
    st.lavaOwn = [];
    st.body.traverse(o => { if (o.isMesh && o.material === glowVC()) st.lavaOwn.push(o); });
  }
  return root;
}

// ================================================================ 海面實心岩柱 V2
// 座標系：y = 0 為海面下的世界原點；地面頂面 FLOOR_Y = 2。柱體填滿 1×1（寬 2）或 2×2（寬 4）佔地格，
// 高度沿用 pillarBounds 預設（1×1：2.8、2×2：3.6，自地面頂面起算），不影響原本的建造／碰撞判定。
export function buildSolidPillarV2(biome = 'plains', variant = 0, opts = {}) {
  const b = normBiome(biome);
  const size = opts.size === 2 ? 2 : 1;
  const w = size * 2;
  const h = opts.height || (size === 2 ? 3.6 : 2.8);
  const FY = 2;
  const root = new THREE.Group();
  root.name = 'solidPillarV2_' + b;
  const B = new Builder();
  const R = mulberry(4242 + variant * 97 + b.length);
  const P = NATURE_BIOME_PALETTES[b];
  const rock = P.rock, dark = P.rockDark;
  // 1. 水下至地面的多層岩基
  B.box(w - 0.08, FY + 1.6, w - 0.08, 0, (FY - 1.6) * 0.5 + 0.05, 0, dark);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; B.box(0.5, 0.5, 0.5, Math.cos(a) * (w * 0.5), FY - 0.35, Math.sin(a) * (w * 0.5), pick(R, rock), 'solid', null, { ry: a }); }
  // 2. 階梯岩基座環（兩層）
  B.box(w - 0.1, 0.3, w - 0.1, 0, FY + 0.15, 0, pick(R, rock));
  B.box(w - 0.3, 0.25, w - 0.3, 0, FY + 0.42, 0, dark);
  for (let k = 0; k < 4; k++) { B.push(0, 0, 0, 0, k * Math.PI / 2, 0); for (let i = -1; i <= 1; i++) B.box(w * 0.26, 0.12, 0.08, i * w * 0.3, FY + 0.2, w * 0.5 - 0.06, pick(R, rock)); B.pop(); }
  // 3. 主柱身：分段岩層，每段略錯位並帶生態外皮
  const shaftW = size === 2 ? w * 0.7 : w * 0.66;
  const shaftTop = FY + h - 0.35;
  const shaftBot = FY + 0.55;
  const segs = 5;
  const sh = (shaftTop - shaftBot) / segs;
  for (let i = 0; i < segs; i++) {
    const y = shaftBot + (i + 0.5) * sh;
    const sw = shaftW * (1 - i * 0.025);
    B.box(sw, sh * 1.01, sw, (i % 2 ? 0.03 : -0.03), y, (i % 3 === 0 ? 0.02 : -0.02), rock[i % rock.length], 'solid', null, { ry: (variant % 2) * 0.0 + (i % 2) * 0.06 });
    // 側面凸出岩塊
    const a = i * 1.9 + variant;
    B.box(sw * 0.3, sh * 0.6, 0.12, Math.cos(a) * sw * 0.3, y, sw * 0.5 + 0.02, pick(R, rock));
  }
  // 生態外皮與雕紋
  const midY = (shaftBot + shaftTop) / 2;
  if (b === 'plains') {
    for (let k = 0; k < 4; k++) { B.push(0, 0, 0, 0, k * Math.PI / 2, 0); B.box(shaftW * 0.5, 0.5 + (k % 2) * 0.3, 0.06, (k % 2 ? 0.1 : -0.1), shaftTop - 0.3 - (0.25 + (k % 2) * 0.15), shaftW / 2 + 0.01, k % 2 ? 0x4f9a3c : 0x6cbf4c); B.pop(); }
  } else if (b === 'tundra') {
    for (let k = 0; k < 4; k++) { B.push(0, 0, 0, 0, k * Math.PI / 2, 0); B.box(0.12, 0.4 + (k % 2) * 0.2, 0.1, shaftW * 0.25, shaftTop - 0.55 - (k % 2) * 0.1, shaftW / 2 + 0.02, P.iceLight, 'glow'); B.pop(); }
  } else if (b === 'hell') {
    for (let k = 0; k < 4; k++) { B.push(0, 0, 0, 0, k * Math.PI / 2, 0); for (let i = 0; i < 3; i++) B.box(0.08, 0.3, 0.05, -0.1 + i * 0.1, shaftBot + 0.4 + i * 0.32, shaftW / 2 + 0.01, i % 2 ? P.lava : P.lavaDeep, 'glow', 'lava', { rz: 0.3 }); B.pop(); }
  } else if (b === 'sky') {
    for (let k = 0; k < 4; k++) { B.push(0, 0, 0, 0, k * Math.PI / 2, 0); B.box(0.06, shaftTop - shaftBot - 0.3, 0.04, -shaftW * 0.18, midY, shaftW / 2 + 0.01, P.jadeDark); B.box(0.06, shaftTop - shaftBot - 0.3, 0.04, shaftW * 0.18, midY, shaftW / 2 + 0.01, P.jadeDark); B.pop(); }
  } else {
    for (let k = 0; k < 4; k++) { B.push(0, 0, 0, 0, k * Math.PI / 2, 0); B.box(0.07, shaftTop - shaftBot - 0.4, 0.05, 0, midY, shaftW / 2 + 0.01, P.crystal, 'glow'); B.pop(); }
  }
  // 4. 2×2 四角扶壁
  if (size === 2) {
    const off = w * 0.4, bh = (shaftTop - shaftBot) * 0.78;
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      B.box(0.5, bh, 0.5, sx * off, shaftBot + bh / 2, sz * off, dark);
      B.box(0.56, 0.12, 0.56, sx * off, shaftBot + bh + 0.06, sz * off, pick(R, rock));
    }
  }
  // 5. 中段微發光符文帶
  const rune = P.rune;
  const bandY = shaftBot + (shaftTop - shaftBot) * 0.55;
  for (let k = 0; k < 4; k++) { B.push(0, 0, 0, 0, k * Math.PI / 2, 0); B.box(shaftW + 0.06, 0.1, 0.04, 0, bandY, shaftW / 2 + 0.03, rune, 'glow', 'rune'); for (let i = -1; i <= 1; i++) B.box(0.1, 0.18, 0.05, i * shaftW * 0.3, bandY + 0.0, shaftW / 2 + 0.035, i === 0 ? rune : shade(rune, 0.8), 'glow', 'rune'); B.pop(); }
  // 6. 柱頂石冠：頸部與柱身同寬並往下插入柱身，確保不會出現懸空縫隙
  const capY = FY + h;
  B.box(shaftW * 0.98, (capY - shaftTop) + 0.3, shaftW * 0.98, 0, (shaftTop + capY) / 2 - 0.1, 0, rock[1]);
  B.box(shaftW + 0.1, 0.12, shaftW + 0.1, 0, shaftTop + 0.12, 0, shade(rock[2], 0.9));
  B.box(shaftW + 0.22, 0.2, shaftW + 0.22, 0, capY - 0.2, 0, shade(rock[0], 0.85));
  B.box(shaftW + 0.36, 0.16, shaftW + 0.36, 0, capY - 0.03, 0, pick(R, rock));
  if (b === 'plains') B.box(shaftW + 0.2, 0.08, shaftW + 0.2, 0, capY + 0.09, 0, 0x6cbf4c);
  if (b === 'tundra') B.box(shaftW + 0.24, 0.1, shaftW + 0.24, 0, capY + 0.1, 0, 0xf4fbff);
  // 7. 柱頂晶石
  const cs = size === 2 ? 0.36 : 0.26;
  const cols = b === 'hell' ? [P.lava, P.lavaDeep, P.lavaHot] : b === 'sky' ? [0x7dd3fc, 0x0284c7, 0xe0f2fe] : b === 'endless' ? [P.crystal, P.crystalDeep, P.crystalLight] : b === 'tundra' ? [P.ice, P.iceDeep, P.iceLight] : [0x4fc3f7, 0x1565c0, 0xb3e5fc];
  crystalShard(B, 0, capY + 0.1, 0, cs, cs * 3.0, cols, { spin: Math.PI / 4 });
  if (size === 2) { crystalShard(B, 0.55, capY + 0.05, 0.4, cs * 0.6, cs * 1.8, cols, { rz: -0.3 }); crystalShard(B, -0.5, capY + 0.05, -0.45, cs * 0.55, cs * 1.6, cols, { rz: 0.3 }); }
  const st = { type: 'pillar', biome: b, variant, size };
  finishRoot(root, B, st, 1);
  // 柱頂石冠外挑會在頸部投下死黑陰影，看起來像柱頂懸空；岩柱本身不接收陰影（仍會投影到地面）
  st.body.traverse(o => { if (o.isMesh) o.receiveShadow = false; });
  st.parts = natureParticles(root, 4, (i) => ({ color: cols[i % 3], size: 0.07, a: i / 4 * 6.28, r: cs * 1.8, spd: 0.25 }));
  st.sparkBase = capY + 0.2;
  return root;
}

// ================================================================ 動態：山地／岩柱
export function animateNatureProp(root, dt, elapsed) {
  const st = root && root.userData.nat; if (!st) return;
  const b = st.biome;
  if (st.type === 'pillar') {
    for (const p of st.parts) {
      p.ph = (p.ph + dt * p.spd) % 1;
      const a = p.a + elapsed * 0.8;
      p.m.position.set(Math.cos(a) * p.r, st.sparkBase + p.ph * 1.0, Math.sin(a) * p.r);
      p.m.rotation.y = a; p.m.scale.setScalar(Math.max(0.001, p.size * (1 - p.ph)));
    }
    return;
  }
  if (st.flow) {
    const F = st.flowPath;
    for (const f of st.flow) {
      f.ph = (f.ph + dt * 0.9) % 1;
      const t = f.ph;
      f.m.position.set(F.fx + f.off, F.top - t * (F.top - F.bot), 1.22 + t * 0.95 + 0.1);
      f.m.scale.set(0.16, 0.22 * (0.6 + 0.4 * Math.sin(t * Math.PI)), 0.06);
    }
  }
  if (st.clouds) { st.clouds.rotation.y = elapsed * 0.08; st.clouds.position.y = Math.sin(elapsed * 0.9) * 0.08; }
  if (st.orbit) for (const o of st.orbit) {
    const a = o.a + elapsed * o.sp;
    o.g.position.set(Math.cos(a) * o.r, o.y + Math.sin(elapsed * 1.1 + o.a) * 0.18, Math.sin(a) * o.r * 0.92);
    o.g.rotation.y = a; o.g.rotation.x = Math.sin(elapsed * 0.7 + o.a) * 0.2;
  }
  if (b === 'hell' && st.lavaOwn) {
    const f = 0.85 + 0.15 * Math.sin(elapsed * 2.6);
    for (const m of st.lavaOwn) m.material.color.setRGB(f, f * 0.95, f * 0.9);
  }
  if (st.light) st.light.intensity = (b === 'hell' ? 9 : b === 'endless' ? 7 : 4) * (0.9 + 0.1 * Math.sin(elapsed * 2.2));
  for (const p of st.parts || []) {
    if (b === 'plains') { // 飄動水霧
      p.ph = (p.ph + dt * p.spd) % 1;
      const a = p.a + elapsed * 0.4;
      const M = st.mistAt;
      p.m.position.set(M.x + Math.cos(a) * p.r * (0.6 + p.ph), M.y + p.ph * 1.1 + Math.sin(elapsed * 1.5 + p.a) * 0.06, M.z + Math.sin(a) * p.r * 0.7);
      const s = Math.sin(p.ph * Math.PI);
      p.m.scale.setScalar(Math.max(0.001, p.size * (0.6 + s)));
      p.m.rotation.y = a;
    } else if (b === 'tundra') { // 飄落雪花
      p.ph = (p.ph + dt * p.spd) % 1;
      const y = 7.0 - p.ph * 7.0;
      p.m.position.set(Math.cos(p.a) * p.r + Math.sin(elapsed * 0.8 + p.sw) * 0.35, y, Math.sin(p.a) * p.r * 0.9 + Math.cos(elapsed * 0.6 + p.sw) * 0.3);
      p.m.rotation.x = elapsed * 0.8 + p.i; p.m.rotation.y = elapsed * 0.5;
      p.m.scale.setScalar(p.size * (p.ph > 0.92 ? (1 - p.ph) / 0.08 : 1));
    } else if (b === 'hell') { // 上升火星與煙
      p.ph = (p.ph + dt * p.spd) % 1;
      const a = p.a + elapsed * (p.smoke ? 0.25 : 0.8);
      const rr = p.r + p.ph * (p.smoke ? 0.9 : 0.5);
      p.m.position.set(Math.cos(a) * rr, st.smokeBase + p.ph * (p.smoke ? 3.0 : 2.4), -0.1 + Math.sin(a) * rr);
      p.m.rotation.x = elapsed * 0.9 + p.i; p.m.rotation.y = a;
      const fade = p.smoke ? (0.5 + 0.9 * p.ph) * (1 - Math.max(0, p.ph - 0.75) * 3.6) : (1 - p.ph * 0.85);
      p.m.scale.setScalar(Math.max(0.001, p.size * fade));
    } else if (b === 'sky') { // 微飄金白光塵
      p.ph = (p.ph + dt * p.spd) % 1;
      const a = p.a + elapsed * 0.3;
      p.m.position.set(Math.cos(a) * p.r, 1.2 + p.ph * 4.2 + Math.sin(elapsed * 1.2 + p.a) * 0.1, Math.sin(a) * p.r);
      p.m.rotation.y = a; p.m.scale.setScalar(Math.max(0.001, p.size * Math.sin(p.ph * Math.PI) * 1.2));
    } else { // endless 上升紫金星塵
      p.ph = (p.ph + dt * p.spd) % 1;
      const a = p.a + elapsed * 0.45;
      const rr = p.r * (1 - p.ph * 0.35);
      p.m.position.set(0.2 + Math.cos(a) * rr, 0.5 + p.ph * 6.6, -0.15 + Math.sin(a) * rr);
      p.m.rotation.x = elapsed + p.i; p.m.rotation.y = a;
      p.m.scale.setScalar(Math.max(0.001, p.size * (1 - p.ph * 0.8)));
    }
  }
  flushNatureParticles(st.parts);
}

// ================================================================ 純體素大樹
// 座標系與 crop-models.js 相同：y = 0 為地面，往 +Y 生長。
// 階段 stage 1～4（4 = 成熟態）；成熟態尺寸對齊原作物：樹類主幹高 5.4、魔豆樹高約 11。
const TREE_STAGE = {
  1: { h: 0.9, s: 0.28 },
  2: { h: 2.4, s: 0.55 },
  3: { h: 3.8, s: 0.78 },
  4: { h: 5.4, s: 1.0 },
};

// 一節沿任意方向的方塊枝幹
function limb(B, x0, y0, z0, x1, y1, z1, thick, color, taper = 0.7) {
  const dx = x1 - x0, dy = y1 - y0, dz = z1 - z0;
  const len = Math.hypot(dx, dy, dz);
  const n = Math.max(1, Math.round(len / (thick * 0.55)));
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const th = thick * (1 - (1 - taper) * t);
    B.box(th, len / n * 1.25, th, x0 + dx * t, y0 + dy * t, z0 + dz * t, color, 'solid', null, { ry: Math.atan2(dx, dz) + Math.PI / 4 * 0 });
  }
}

// 板根：從樹幹底部向外延伸、往下扎的階梯根
function buttressRoots(B, count, reach, h, cols, R, thick = 0.34, phase = 0) {
  for (let i = 0; i < count; i++) {
    const a = phase + i / count * Math.PI * 2 + (R() - 0.5) * 0.3;
    const steps = 5;
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      const rr = 0.35 + t * reach;
      const hh = h * (1 - t) * (1 - t) + 0.12;
      B.box(thick * (1 - t * 0.4), hh, thick * 1.3 * (1 - t * 0.3), Math.cos(a) * rr, hh / 2, Math.sin(a) * rr, cols[k % cols.length], 'solid', null, { ry: -a });
    }
  }
}

// 層疊體素樹冠團：多層方塊圓盤，上窄下寬再收頂，表面點綴亮色葉簇
function leafBlob(B, cx, cy, cz, r, hh, cols, R, opts = {}) {
  const layers = opts.layers || Math.max(3, Math.round(hh / 0.36));
  const lh = hh / layers;
  for (let i = 0; i < layers; i++) {
    const t = (i + 0.5) / layers;
    let rr = r * (opts.profile ? opts.profile(t) : Math.sin(Math.PI * Math.min(1, 0.18 + t * 0.82)) * (1 - t * 0.25) + 0.25);
    rr = Math.max(rr, r * 0.25);
    const cell = Math.max(0.26, rr / 3.2);
    const n = Math.ceil(rr / cell) + 1;
    for (let ix = -n; ix <= n; ix++) for (let iz = -n; iz <= n; iz++) {
      const x = ix * cell, z = iz * cell;
      const d = Math.hypot(x, z) / rr;
      const wob = (hash3(x + cx * 2.3, cy + i * 0.7, z + cz * 1.9) - 0.5) * 0.28;
      if (d + wob > 1) continue;
      const edge = d + wob > 0.62;
      let c;
      if (i === layers - 1 || (edge && i >= layers - 2)) c = cols[2] ?? cols[0];
      else if (i === 0 && edge) c = cols[3] ?? cols[1] ?? cols[0];
      else c = edge ? (R() < 0.5 ? cols[0] : cols[1] ?? cols[0]) : cols[1] ?? cols[0];
      B.box(cell * 1.02, lh * 1.02, cell * 1.02, cx + x, cy - hh / 2 + (i + 0.5) * lh, cz + z, c);
    }
  }
}

function leafSprig(B, x, y, z, a, len, color) { // 立體小葉片
  B.box(len, 0.08, len * 0.55, x + Math.cos(a) * len * 0.5, y, z + Math.sin(a) * len * 0.5, color, 'solid', null, { ry: -a });
}

function hangingVine(B, x, y, z, len, cols, R) {
  const n = Math.max(2, Math.round(len / 0.22));
  for (let i = 0; i < n; i++) {
    const yy = y - (i + 0.5) * (len / n);
    B.box(0.07, len / n * 1.05, 0.07, x + Math.sin(i * 1.3) * 0.03, yy, z, cols[0]);
    if (i % 2 === 1) { const s = i % 4 === 1 ? 1 : -1; B.box(0.2, 0.05, 0.12, x + s * 0.12, yy, z, cols[1], 'solid', null, { ry: s * 0.4 }); }
  }
}

function oakTree(B, root, st, R, stage) {
  const S = TREE_STAGE[stage];
  const h = S.h, s = S.s;
  const bark = [0x6b4a2b, 0x7a5632, 0x5a3d23], barkD = 0x4a3119;
  if (stage === 1) {
    B.box(0.12, 0.6, 0.12, 0, 0.3, 0, 0x6b8f2a);
    leafSprig(B, 0.04, 0.55, 0, 0, 0.4, 0x66bb6a); leafSprig(B, -0.04, 0.5, 0, Math.PI, 0.36, 0x81c784);
    st.parts = []; return 1.0;
  }
  buttressRoots(B, 6, 1.5 * s + 0.3, 1.3 * s, bark, R, 0.36 * s + 0.08);
  // 粗壯樹幹：分段，帶樹皮紋
  const segs = 6;
  for (let i = 0; i < segs; i++) {
    const t = i / segs;
    const w = (1.15 - t * 0.4) * s + 0.1;
    B.box(w, h / segs * 1.02, w, Math.sin(i * 1.1) * 0.04, (i + 0.5) * h / segs, Math.cos(i * 0.9) * 0.03, bark[i % 3]);
    B.box(0.08, h / segs * 0.7, 0.04, w * 0.3, (i + 0.5) * h / segs, w / 2 + 0.01, barkD);
    B.box(0.04, h / segs * 0.6, 0.08, -w / 2 - 0.01, (i + 0.6) * h / segs, -w * 0.2, barkD);
  }
  // 樹洞＋發光生命核心
  B.box(0.34 * s + 0.05, 0.5 * s + 0.05, 0.06, 0, h * 0.22, (1.15 * s + 0.1) / 2 + 0.005, barkD);
  B.box(0.18 * s + 0.03, 0.28 * s + 0.03, 0.05, 0, h * 0.22, (1.15 * s + 0.1) / 2 + 0.03, 0xa5f3a0, 'glow');
  const greens = [0x3f9a3a, 0x348a33, 0x6cc24a, 0x2c7430];
  const branchY = h * 0.62;
  const tips = [];
  const nb = stage >= 4 ? 6 : stage === 3 ? 5 : 4;
  for (let i = 0; i < nb; i++) {
    const a = i / nb * Math.PI * 2 + 0.4;
    const len = (2.3 + (i % 2) * 0.4) * s;
    const tx = Math.cos(a) * len, tz = Math.sin(a) * len, ty = branchY + len * 0.55;
    limb(B, 0, branchY - 0.2 + (i % 2) * 0.3, 0, tx, ty, tz, 0.34 * s + 0.06, bark[i % 3]);
    limb(B, tx * 0.6, branchY + len * 0.25, tz * 0.6, tx * 1.05 + Math.sin(a) * 0.3, ty + 0.5, tz * 1.05, 0.2 * s + 0.04, bark[(i + 1) % 3]);
    tips.push([tx, ty, tz, a]);
  }
  // 主樹冠＋各枝端樹冠
  leafBlob(B, 0, h + 1.0 * s, 0, 2.2 * s + 0.2, 2.4 * s + 0.2, greens, R, { layers: stage >= 3 ? 7 : 5 });
  tips.forEach(([x, y, z], i) => leafBlob(B, x, y + 0.35 * s, z, (1.15 + (i % 2) * 0.15) * s + 0.1, 1.25 * s + 0.1, i % 2 ? greens : [greens[2], greens[0], 0x86d45a, greens[3]], R, { layers: 4 }));
  if (stage >= 3) leafBlob(B, 0.1, h + 2.25 * s, 0, 1.2 * s, 1.0 * s, [greens[2], greens[0], 0x8fdd62, greens[1]], R, { layers: 3 });
  // 垂藤
  if (stage >= 3) tips.forEach(([x, y, z, a], i) => { if (i % 2 === 0 || stage >= 4) hangingVine(B, x * 1.15, y - 0.1, z * 1.15, (1.0 + (i % 3) * 0.35) * s, [0x3d6b2a, 0x6cc24a], R); });
  // 樹根旁蕨類與蘑菇
  if (stage >= 3) {
    for (let i = 0; i < 5; i++) { const a = i * 1.3 + 0.2; const rr = 1.5 + (i % 2) * 0.3; const x = Math.cos(a) * rr, z = Math.sin(a) * rr; if (i % 2) { B.box(0.08, 0.2, 0.08, x, 0.1, z, 0xe8dcc0); B.box(0.26, 0.12, 0.26, x, 0.25, z, 0xd9534f); B.box(0.08, 0.03, 0.08, x, 0.32, z, 0xffffff); } else { leafSprig(B, x, 0.12, z, a, 0.4, 0x4caf50); leafSprig(B, x, 0.16, z, a + 2, 0.36, 0x66bb6a); } }
  }
  st.top = h + 2.8 * s; st.radius = 3.0 * s + 0.4;
  st.parts = natureParticles(root, stage >= 4 ? 18 : 10, (i) => { const fly = i % 3 === 0; return { color: fly ? (i % 2 ? 0xeaff8a : 0xc8ff6a) : [0x6cc24a, 0x8fdc5a, 0xd4c24a][i % 3], size: fly ? 0.07 : 0.16, glow: fly, fly, a: R() * 6.28, r: (1.0 + R() * 2.2) * s + 0.3, spd: fly ? 0.0 : 0.07 + R() * 0.05, sw: R() * 6.28 }; });
}

function crystalTree(B, root, st, R, stage) {
  const S = TREE_STAGE[stage];
  const h = S.h, s = S.s;
  const trunk = [0x1b2f6b, 0x233a80, 0x16275a];
  const cols = [0x4fc3f7, 0x2a8fd6, 0xdff6ff];
  const deep = [0x2f6fd1, 0x1f4fa8, 0x9fdcff];
  if (stage === 1) { crystalShard(B, 0, 0, 0, 0.16, 0.8, cols, {}); st.parts = []; return 0.8; }
  // 結晶樹根
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28 + 0.3; crystalShard(B, Math.cos(a) * 0.75 * s, 0, Math.sin(a) * 0.75 * s, 0.2 * s + 0.04, 0.7 * s + 0.1, deep, { rz: Math.cos(a) * -0.7, rx: Math.sin(a) * -0.7, kind: 'solid' }); }
  for (let i = 0; i < 5; i++) { const a = i / 5 * 6.28; B.box(0.5 * s, 0.18, 0.5 * s, Math.cos(a) * 0.9 * s, 0.09, Math.sin(a) * 0.9 * s, 0x2b3a66, 'solid', null, { ry: a }); }
  // 深藍結晶樹幹：扭轉堆疊的稜柱
  const segs = 7;
  for (let i = 0; i < segs; i++) {
    const t = i / segs;
    const w = (0.95 - t * 0.35) * s + 0.08;
    B.box(w, h / segs * 1.02, w, 0, (i + 0.5) * h / segs, 0, trunk[i % 3], 'solid', null, { ry: i * 0.2 });
    B.box(w * 0.98, h / segs * 0.5, w * 0.98, 0, (i + 0.5) * h / segs, 0, trunk[(i + 1) % 3], 'solid', null, { ry: i * 0.2 + Math.PI / 4 });
    if (i % 2 === 0) B.box(0.08, h / segs * 0.8, 0.04, 0, (i + 0.5) * h / segs, w / 2 + 0.02, 0x6fd3ff, 'glow', null, { ry: i * 0.2 });
  }
  // 結晶分枝
  const tips = [];
  const nb = stage >= 4 ? 5 : 4;
  const by = h * 0.6;
  for (let i = 0; i < nb; i++) {
    const a = i / nb * 6.28 + 0.6;
    const len = (2.2 + (i % 2) * 0.4) * s;
    const tx = Math.cos(a) * len, tz = Math.sin(a) * len, ty = by + len * 0.5;
    limb(B, 0, by, 0, tx, ty, tz, 0.28 * s + 0.05, trunk[i % 3]);
    tips.push([tx, ty, tz, a]);
  }
  // 層疊天藍／冰白體素晶冠：每團由階梯晶簇組成
  const cluster = (cx, cy, cz, r, tall) => {
    crystalShard(B, cx, cy - tall * 0.35, cz, r * 0.55, tall, cols, { spin: 0.3 });
    const k = stage >= 3 ? 5 : 4;
    for (let j = 0; j < k; j++) {
      const a = j / k * 6.28 + cx;
      crystalShard(B, cx + Math.cos(a) * r * 0.62, cy - tall * 0.45, cz + Math.sin(a) * r * 0.62, r * 0.36, tall * 0.62, j % 2 ? deep : cols, { rz: -Math.cos(a) * 0.5, rx: Math.sin(a) * 0.5, spin: a });
    }
    // 晶簇底座（冰白小方塊環）
    for (let j = 0; j < 6; j++) { const a = j / 6 * 6.28; B.box(r * 0.3, r * 0.22, r * 0.3, cx + Math.cos(a) * r * 0.4, cy - tall * 0.42, cz + Math.sin(a) * r * 0.4, j % 2 ? 0xbfeaff : 0x8fd6f7, 'glow', null, { ry: a }); }
  };
  cluster(0, h + 1.3 * s, 0, 1.9 * s + 0.2, 3.0 * s + 0.3);
  tips.forEach(([x, y, z], i) => {
    cluster(x, y + 0.4 * s, z, 0.95 * s + 0.1, 1.5 * s + 0.2);
    if (stage >= 4) { // 枝端垂掛晶錐
      crystalShard(B, x * 0.95, y - 0.9 * s, z * 0.95, 0.16, 0.7 * s, cols, { rx: Math.PI, kind: 'glow' });
    }
  });
  st.top = h + 3.2 * s; st.radius = 3.0 * s + 0.4;
  // 懸浮小晶簇
  st.floaters = [];
  if (stage >= 3) for (let i = 0; i < (stage >= 4 ? 6 : 3); i++) {
    const g = new THREE.Group(); const FB = new Builder();
    crystalShard(FB, 0, -0.25, 0, 0.13, 0.55, i % 2 ? cols : deep, {});
    makeMeshes(FB, g, false); root.add(g);
    st.floaters.push({ g, a: i / 6 * 6.28, r: 2.6 * s + 0.6, y: h * 0.55 + (i % 3) * 0.8 * s });
  }
  st.parts = natureParticles(root, stage >= 4 ? 18 : 9, (i) => ({ color: i % 3 === 0 ? 0xffffff : (i % 2 ? 0xbfeaff : 0x6fd3ff), size: 0.06 + (i % 3) * 0.025, glow: true, a: R() * 6.28, r: (1.0 + R() * 2.2) * s + 0.2, spd: 0.1 + R() * 0.1 }));
  st.light = null; // 20261224i 移除多餘 PointLight 避免全場 Shader 重編譯
}

function sacredTree(B, root, st, R, stage) {
  const S = TREE_STAGE[stage];
  const h = S.h, s = S.s;
  const bark = [0xa8743a, 0xb9854a, 0x94632f], barkD = 0x6e4620, gold = 0xe9bf55;
  if (stage === 1) { B.box(0.12, 0.6, 0.12, 0, 0.3, 0, 0x9ccc65); leafSprig(B, 0.04, 0.55, 0, 0, 0.4, 0xf6d365); st.parts = []; return 1.0; }
  buttressRoots(B, 7, 1.7 * s + 0.3, 1.5 * s, bark, R, 0.36 * s + 0.08, 0.2);
  const segs = 7;
  for (let i = 0; i < segs; i++) {
    const t = i / segs;
    const w = (1.25 - t * 0.45) * s + 0.1;
    B.box(w, h / segs * 1.02, w, Math.sin(i * 0.8) * 0.05, (i + 0.5) * h / segs, 0, bark[i % 3], 'solid', null, { ry: i * 0.12 });
    // 金色神紋：螺旋上升的發光金線
    const a = i * 0.9;
    B.box(0.1, h / segs * 0.75, 0.04, Math.sin(a) * w * 0.3, (i + 0.5) * h / segs, w / 2 + 0.012, gold, 'glow', null, { rz: 0.35, ry: i * 0.12 });
    B.box(0.04, h / segs * 0.7, 0.1, -w / 2 - 0.012, (i + 0.5) * h / segs, Math.cos(a) * w * 0.25, gold, 'glow', null, { rx: 0.35 });
  }
  // 金色環帶
  B.box(1.2 * s + 0.16, 0.1, 1.2 * s + 0.16, 0, h * 0.3, 0, gold, 'glow');
  const canopyCols = [
    [0xf4b8cc, 0xe89ab6, 0xffd9e6, 0xd9829f], // 粉金
    [0xd9c24e, 0xc9ad3a, 0xf3e08a, 0xa88f2c], // 金
    [0xa9c957, 0x93b446, 0xcde08a, 0x7c9a38], // 金綠
  ];
  const tips = [];
  const nb = stage >= 4 ? 6 : 4;
  const by = h * 0.6;
  for (let i = 0; i < nb; i++) {
    const a = i / nb * 6.28 + 0.25;
    const len = (2.5 + (i % 2) * 0.4) * s;
    const tx = Math.cos(a) * len, tz = Math.sin(a) * len, ty = by + len * 0.5;
    limb(B, 0, by + (i % 2) * 0.3, 0, tx, ty, tz, 0.34 * s + 0.06, bark[i % 3]);
    tips.push([tx, ty, tz, a]);
  }
  leafBlob(B, 0, h + 1.1 * s, 0, 2.4 * s + 0.2, 2.3 * s + 0.2, canopyCols[1], R, { layers: stage >= 3 ? 7 : 5 });
  tips.forEach(([x, y, z], i) => leafBlob(B, x, y + 0.35 * s, z, 1.2 * s + 0.1, 1.2 * s + 0.1, canopyCols[i % 3 === 0 ? 0 : i % 3 === 1 ? 2 : 1], R, { layers: 4 }));
  if (stage >= 3) leafBlob(B, 0, h + 2.35 * s, 0, 1.25 * s, 0.95 * s, canopyCols[0], R, { layers: 3 });
  // 樹冠頂金色冠芽
  if (stage >= 4) crystalShard(B, 0, h + 2.8 * s, 0, 0.26, 0.9, [0xffe08a, gold, 0xfff6d0], {});
  // 垂掛發光神果
  st.fruits = [];
  if (stage >= 3) tips.forEach(([x, y, z], i) => {
    const fx = x * 1.05, fz = z * 1.05, fy = y - 0.25;
    const hang = 0.5 + (i % 3) * 0.2;
    B.box(0.05, hang, 0.05, fx, fy - hang / 2, fz, barkD);
    const c = stage >= 4 ? [0xffd54f, 0xffb6d5, 0xb3e5fc][i % 3] : 0xfbcfe8;
    const g = new THREE.Group(); const FB = new Builder();
    FB.box(0.3, 0.34, 0.3, 0, -0.17, 0, c, 'glow', null, { ry: Math.PI / 4 });
    FB.box(0.2, 0.12, 0.2, 0, -0.38, 0, shade(c, 0.85), 'glow');
    FB.box(0.18, 0.1, 0.18, 0, 0.02, 0, shade(c, 1.1), 'glow', null, { ry: Math.PI / 4 });
    makeMeshes(FB, g, false); g.position.set(fx, fy - hang, fz); root.add(g);
    st.fruits.push({ g, ph: i });
  });
  st.top = h + 3.4 * s; st.radius = 3.3 * s + 0.4;
  st.parts = natureParticles(root, stage >= 4 ? 20 : 10, (i) => { const dust = i % 3 === 0; return { color: dust ? 0xffe58a : [0xffd1e0, 0xf3e08a, 0xcde08a][i % 3], size: dust ? 0.06 : 0.15, glow: dust, dust, a: R() * 6.28, r: (1.0 + R() * 2.4) * s + 0.3, spd: dust ? 0.12 + R() * 0.08 : 0.06 + R() * 0.04, sw: R() * 6.28 }; });
  st.light = null; // 20261224i 移除多餘 PointLight 避免全場 Shader 重編譯
}

function beanstalkTree(B, root, st, R, stage) {
  const h = stage === 2 ? 4.2 : stage === 3 ? 7 : 11;
  const turns = stage === 2 ? 2.2 : stage === 3 ? 3.4 : 5;
  const RR = stage >= 4 ? 1.25 : 0.95;
  const greens = [0x2e9e44, 0x38b24e, 0x25903c], dark = 0x1d6f30;
  if (stage === 1) { B.box(0.14, 0.7, 0.14, 0, 0.35, 0, 0x43a047); leafSprig(B, 0.05, 0.6, 0, 0, 0.42, 0x6ee7b7); st.parts = []; return 1.0; }
  // 根部土丘與藤根
  for (let i = 0; i < 8; i++) { const a = i / 8 * 6.28; B.box(0.55, 0.22, 0.45, Math.cos(a) * 1.25, 0.11, Math.sin(a) * 1.25, i % 2 ? 0x5a3a1e : 0x6b4626, 'solid', null, { ry: -a }); }
  buttressRoots(B, 5, 1.2, 0.8, greens, R, 0.3, 0.5);
  // 中央芯柱
  B.box(0.5, h, 0.5, 0, h / 2, 0, dark);
  // 兩股螺旋交錯攀升的粗壯藤幹
  const segs = Math.round(turns * 12);
  const leafSpots = [];
  for (let sN = 0; sN < 2; sN++) {
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const a = t * turns * 6.28 + sN * Math.PI;
      const rr = RR * (1 - t * 0.3);
      const thick = (stage >= 4 ? 0.66 : 0.48) * (1 - t * 0.28);
      const y = 0.25 + t * h;
      const x = Math.cos(a) * rr, z = Math.sin(a) * rr;
      B.box(thick, thick * 1.15, thick, x, y, z, greens[(i + sN) % 3], 'solid', null, { ry: -a });
      if (i % 2 === 0) B.box(thick * 0.5, thick * 0.5, thick * 0.5, x + Math.cos(a) * thick * 0.45, y + thick * 0.3, z + Math.sin(a) * thick * 0.45, 0x4cc95e, 'solid', null, { ry: -a });
      if (sN === 0 && i % 5 === 2 && t < 0.95) leafSpots.push([a, rr, y, sN]);
      if (stage >= 3 && i % 9 === 5) B.box(0.2, 0.2, 0.2, Math.cos(a + 0.5) * (rr + 0.35), y, Math.sin(a + 0.5) * (rr + 0.35), 0x8ff0c0, 'glow', null, { ry: a });
    }
  }
  // 多層立體體素大葉片：葉柄＋葉身（中脈＋兩側葉片階梯）
  leafSpots.forEach(([a, rr, y, sN], i) => {
    const L = (stage >= 4 ? 2.0 : 1.4) * (1 - (y / h) * 0.3);
    // 大葉片：從藤幹往外水平伸出，略向下垂，左右交錯；葉面為階梯菱形方塊拼貼＋亮色中脈
    const aa = a + (i % 2 ? 0.25 : -0.25);
    B.push(Math.cos(aa) * rr, y, Math.sin(aa) * rr, 0, -aa, 0);
    B.push(0, 0, 0, 0, 0, 0.22);
    B.box(0.6, 0.12, 0.14, 0.3, 0.0, 0, greens[2]);
    const bx0 = 0.55;
    const rows = [[0.0, 0.5], [0.2, 0.9], [0.42, 1.0], [0.64, 0.82], [0.84, 0.5], [1.0, 0.2]];
    rows.forEach(([u, wdt], k) => {
      const w = wdt * L * 0.62;
      B.box(L * 0.2, 0.09, w, bx0 + u * L, 0.02, 0, k % 2 ? 0x5ed46c : 0x49c45b);
      if (k === 1 || k === 3) { // 葉緣亮點
        B.box(L * 0.12, 0.1, 0.12, bx0 + u * L, 0.03, w / 2 - 0.04, 0x8fe88a);
        B.box(L * 0.12, 0.1, 0.12, bx0 + u * L, 0.03, -w / 2 + 0.04, 0x8fe88a);
      }
    });
    B.box(L * 1.02, 0.11, 0.09, bx0 + L * 0.5, 0.08, 0, 0xa6f29a);
    B.pop(); B.pop();
  });
  // 頂端金色魔豆花冠
  const topY = h + 0.3;
  if (stage >= 3) {
    const petals = stage >= 4 ? 8 : 6;
    const pr = stage >= 4 ? 1.9 : 1.2;
    leafBlob(B, 0, topY - 0.2, 0, pr * 1.1, 0.6, [0x2e9e44, 0x38b24e, 0x4cc95e, dark], R, { layers: 2 });
    for (let i = 0; i < petals; i++) {
      const a = i / petals * 6.28;
      B.push(0, topY, 0, 0, -a, 0);
      for (let k = 0; k < 4; k++) {
        const u = k / 3;
        const w = (0.75 - Math.abs(u - 0.45) * 0.7) * (stage >= 4 ? 1.2 : 0.85);
        B.box(pr * 0.32, 0.16, w, 0.45 + u * pr * 0.95, 0.1 + Math.sin(u * Math.PI) * 0.18 + u * 0.55, 0, k === 3 ? 0xfff1a8 : (k % 2 ? 0xf6c945 : 0xffd95e), k >= 2 ? 'glow' : 'solid', null, { rz: 0.45 });
      }
      B.pop();
    }
    if (stage >= 4) for (let i = 0; i < petals; i++) { // 內層花瓣
      const a = (i + 0.5) / petals * 6.28;
      B.push(0, topY + 0.2, 0, 0, -a, 0);
      B.box(0.7, 0.14, 0.36, 0.55, 0.35, 0, 0xffe58a, 'glow', null, { rz: 0.9 });
      B.pop();
    }
    // 花心魔豆
    B.box(0.7, 0.45, 0.7, 0, topY + 0.3, 0, 0xffb300, 'glow', null, { ry: Math.PI / 4 });
    crystalShard(B, 0, topY + 0.5, 0, 0.32, 0.9, [0xffe082, 0xffc107, 0xfff8dc], {});
  } else {
    leafBlob(B, 0, topY + 0.3, 0, 1.0, 0.9, [0x2e9e44, 0x38b24e, 0x4cc95e, dark], R, { layers: 3 });
  }
  st.top = topY + 1.6; st.radius = 3.4;
  st.flowerY = topY;
  st.parts = natureParticles(root, stage >= 4 ? 24 : 10, (i) => ({ color: i % 4 === 0 ? 0xfff6c8 : (i % 2 ? 0xffd95e : 0xf6c945), size: 0.07 + (i % 3) * 0.03, glow: true, a: R() * 6.28, r: 1.4 + R() * 1.4, spd: 0.07 + R() * 0.06 }));
  st.light = null; // 20261224i 移除多餘 PointLight 避免全場 Shader 重編譯
}

const TREES = { plains_oak: oakTree, crystal_tree: crystalTree, sacred_tree: sacredTree, beanstalk: beanstalkTree };
export const VOXEL_TREE_KINDS = Object.keys(TREES);

export function buildVoxelTree(kind = 'plains_oak', stage = 4) {
  const k = TREES[kind] ? kind : 'plains_oak';
  const s = Math.max(1, Math.min(4, stage | 0));
  const root = new THREE.Group();
  root.name = 'voxelTree_' + k + '_' + s;
  const B = new Builder();
  const R = mulberry(31337 + s * 17 + k.length * 101);
  const st = { type: 'tree', kind: k, stage: s };
  TREES[k](B, root, st, R, s);
  finishRoot(root, B, st, 1);
  return root;
}

export function animateVoxelTree(root, dt, elapsed) {
  const st = root && root.userData.nat; if (!st || st.type !== 'tree') return;
  const top = st.top || 6, rad = st.radius || 3;
  if (st.body) st.body.rotation.z = Math.sin(elapsed * 0.9) * 0.008;
  if (st.floaters) for (const f of st.floaters) {
    const a = f.a + elapsed * 0.35;
    f.g.position.set(Math.cos(a) * f.r, f.y + Math.sin(elapsed * 1.3 + f.a) * 0.18, Math.sin(a) * f.r);
    f.g.rotation.y = -a + elapsed * 0.6;
  }
  if (st.fruits) for (const f of st.fruits) { f.g.rotation.z = Math.sin(elapsed * 1.4 + f.ph) * 0.12; f.g.rotation.x = Math.cos(elapsed * 1.1 + f.ph) * 0.1; }
  if (st.light) st.light.intensity *= 1; 
  for (const p of st.parts || []) {
    if (st.kind === 'crystal_tree' || st.kind === 'beanstalk') { // 上升星塵／金光微粒（環繞上升）
      p.ph = (p.ph + dt * p.spd) % 1;
      const a = p.a + elapsed * (st.kind === 'beanstalk' ? 0.7 : 0.4) + p.ph * (st.kind === 'beanstalk' ? 4.0 : 1.0);
      const rr = p.r * (st.kind === 'beanstalk' ? 1 - p.ph * 0.25 : 1);
      p.m.position.set(Math.cos(a) * rr, 0.3 + p.ph * top, Math.sin(a) * rr);
      p.m.rotation.y = a; p.m.rotation.x = elapsed + p.i;
      p.m.scale.setScalar(Math.max(0.001, p.size * Math.sin(Math.min(1, p.ph * 1.1) * Math.PI) * 1.3 + 0.001));
    } else if (p.fly || p.dust) { // 螢火光點／金粉：緩慢上升漂浮
      const a = p.a + elapsed * 0.25;
      const y = 0.6 + ((p.ph + elapsed * (p.dust ? p.spd : 0.05)) % 1) * top * 0.85;
      p.m.position.set(Math.cos(a) * p.r + Math.sin(elapsed * 1.3 + p.sw) * 0.25, y + Math.sin(elapsed * 1.7 + p.sw) * 0.15, Math.sin(a) * p.r);
      const tw = 0.5 + 0.5 * Math.sin(elapsed * 4 + p.sw);
      p.m.scale.setScalar(Math.max(0.001, p.size * (p.dust ? 1 : 0.4 + 0.6 * tw)));
    } else { // 飄落葉片／光葉
      p.ph = (p.ph + dt * p.spd) % 1;
      const y = top * 0.95 - p.ph * top * 0.95;
      const a = p.a + p.ph * 1.5;
      p.m.position.set(Math.cos(a) * p.r + Math.sin(elapsed * 1.2 + p.sw) * 0.35, y, Math.sin(a) * p.r + Math.cos(elapsed * 1.0 + p.sw) * 0.3);
      p.m.rotation.x = elapsed * 1.6 + p.i; p.m.rotation.z = elapsed * 1.1 + p.sw; p.m.rotation.y = a;
      p.m.scale.set(p.size * 1.3, p.size * 0.25, p.size * 0.8);
      if (p.ph > 0.9) p.m.scale.multiplyScalar((1 - p.ph) / 0.1);
    }
  }
  flushNatureParticles(st.parts);
}

// 釋放：只釋放本模組自行建立的幾何與非共用材質
export function disposeNature(root) {
  if (!root) return;
  root.traverse(o => {
    if (!o.isMesh) return;
    if (o.geometry !== UNIT_BOX) o.geometry.dispose();
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) if (m && !m.userData.shared) m.dispose();
  });
  if (root.parent) root.parent.remove(root);
}
