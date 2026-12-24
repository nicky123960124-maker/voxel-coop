// 20261224g 場景地標升級 第 1 批（純體素細緻魔幻風）
// 核心水晶聖殿／怪物出生島暗黑祭壇／天空怪物塔 V2／熔岩煉獄塔 V2
// - 100% 純方塊：所有零件都是共用 BoxGeometry(1,1,1) 縮放而成（無球、圓錐、圓柱、圓環、八面體）
// - 靜態零件以「每個頂點上色＋每頂點體素環境光遮蔽」合併成 1～2 個 Mesh（不透明／半透明），材質共用
// - 每座地標自帶 8～16 顆體素粒子（預先配置，每幀只改座標，零 GC）
// - 本檔為獨立模組，尚未接進 game.js／spawner-models.js（等預覽確認後再接線）
import * as THREE from 'three';

// ---------------------------------------------------------------- 共用資源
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
      // 20261224i 效能優化：每個方塊面保持單一四邊形＋四角頂點 AO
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

// 粒子：以 InstancedMesh 批次渲染（20261224i 效能優化）
const _lmPCol = new THREE.Color();
const instGlowMat = () => cachedMat('instGlow', () => new THREE.MeshBasicMaterial({ color: 0xffffff }));
const instSolidMat = () => cachedMat('instSolid', () => new THREE.MeshLambertMaterial({ color: 0xffffff }));
function makeParticles(root, count, fn) {
  const parts = [];
  const glowIdx = [], solidIdx = [];
  for (let i = 0; i < count; i++) {
    const d = fn(i, count);
    const m = new THREE.Object3D();
    m.scale.setScalar(d.size);
    const p = { m, ...d, i, _im: null, _ii: 0 };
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
      im.setColorAt(k, _lmPCol.set(p.color));
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    root.add(im);
    insts.push(im);
  };
  makeBatch(glowIdx, instGlowMat());
  makeBatch(solidIdx, instSolidMat());
  parts._insts = insts;
  return parts;
}
function flushLandmarkParticles(parts) {
  if (!parts || !parts._insts || !parts._insts.length) return;
  for (let i = 0; i < parts.length; i++) {
    const p = parts[i];
    if (!p._im) continue;
    p.m.updateMatrix();
    p._im.setMatrixAt(p._ii, p.m.matrix);
  }
  for (const im of parts._insts) im.instanceMatrix.needsUpdate = true;
}

// ================================================================ 生態配色
export const CORE_BIOME_PALETTES = {
  plains:  { stone: 0x8d8f96, stoneDark: 0x5f6168, stoneLight: 0xb4b6bd, trim: 0xc9a24a, rune: 0x4fc3f7, rune2: 0x81d4fa, crystal: 0x4fc3f7, crystalDeep: 0x1565c0, crystalLight: 0xb3e5fc, lamp: 0x80deea, label: '平原' },
  tundra:  { stone: 0x9fc3dc, stoneDark: 0x5d89a8, stoneLight: 0xdff1fb, trim: 0xbfe6ff, rune: 0x38e1ff, rune2: 0xb3f5ff, crystal: 0x7fe7ff, crystalDeep: 0x0277bd, crystalLight: 0xe1f5fe, lamp: 0xb3f5ff, label: '冰原' },
  hell:    { stone: 0x3a2a2e, stoneDark: 0x241a1d, stoneLight: 0x55393d, trim: 0x8d6e63, rune: 0xff7043, rune2: 0xffab91, crystal: 0xff7043, crystalDeep: 0xb71c1c, crystalLight: 0xffcc80, lamp: 0xff8a50, label: '地獄' },
  sky:     { stone: 0xdbe4f0, stoneDark: 0x94a3b8, stoneLight: 0xf8fafc, trim: 0xf2c14e, rune: 0xf6c945, rune2: 0xffe9a3, crystal: 0x7dd3fc, crystalDeep: 0x0284c7, crystalLight: 0xe0f2fe, lamp: 0xffe082, label: '天空' },
  endless: { stone: 0x3a3566, stoneDark: 0x231f45, stoneLight: 0x554e8c, trim: 0x9b8cf0, rune: 0xb388ff, rune2: 0xd1c4ff, crystal: 0xb388ff, crystalDeep: 0x5e35b1, crystalLight: 0xede7f6, lamp: 0xcfb8ff, label: '無盡' },
};
const ALERT = { rune: 0xff2a3c, rune2: 0xff7a3c, crystal: 0xff3b30, crystalDeep: 0xb00020, crystalLight: 0xffa07a, lamp: 0xff4b2b };

// ================================================================ 核心水晶聖殿
export function buildCoreSanctuary(biome = 'plains') {
  const P = CORE_BIOME_PALETTES[biome] || CORE_BIOME_PALETTES.plains;
  const root = new THREE.Group();
  root.name = 'coreSanctuary';
  const B = new Builder();
  const S = P.stone, SD = P.stoneDark, SL = P.stoneLight;

  // ---- 多層階梯底座（總寬約 3.3，與原本 3×3 相容）----
  // 第 0 層：地基平台
  B.box(3.3, 0.16, 3.3, 0, 0.08, 0, SD);
  // 地基側面裝飾小磚
  B.four(() => { for (let i = -3; i <= 3; i++) B.box(0.36, 0.1, 0.06, i * 0.42, 0.08, 1.66, i % 2 ? S : SL); });
  // 第 1 層：3×3 深淺交錯石磚
  for (let ix = -1; ix <= 1; ix++) for (let iz = -1; iz <= 1; iz++) {
    const c = (ix === 0 && iz === 0) ? SD : ((ix + iz) & 1 ? S : SL);
    B.box(0.98, 0.34, 0.98, ix, 0.33, iz, c);
  }
  // 第 1 層外緣石框
  B.four(() => { B.box(3.12, 0.1, 0.1, 0, 0.5, 1.5, SD); });
  // 第 2 層：2.3 見方
  B.box(2.34, 0.26, 2.34, 0, 0.8, 0, S);
  B.four(() => { B.box(2.4, 0.07, 0.12, 0, 0.9, 1.16, SL); });
  // 第 2 層四面中央的階梯小踏階
  B.four(() => { B.box(0.9, 0.14, 0.3, 0, 0.57, 1.42, SL); B.box(0.6, 0.12, 0.22, 0, 0.72, 1.26, S); });
  // 鑲嵌發光符文導管：從四角燈柱沿階梯往中央（地面十字＋對角）
  B.four(() => {
    B.box(0.12, 0.05, 0.7, 0, 0.945, 0.78, P.rune, 'glow', 'rune');
    B.box(0.3, 0.05, 0.12, 0, 0.946, 1.02, P.rune2, 'glow', 'rune2');
    B.box(0.12, 0.27, 0.05, 0, 0.8, 1.185, P.rune, 'glow', 'rune');
  });
  // 第 3 層：中央祭台
  B.box(1.5, 0.24, 1.5, 0, 1.05, 0, SL);
  B.box(1.1, 0.2, 1.1, 0, 1.27, 0, SD);
  B.push(0, 0, 0, 0, Math.PI / 4, 0); B.box(1.0, 0.16, 1.0, 0, 1.44, 0, S); B.pop();
  // 祭台頂的符文方環
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 8; B.box(0.14, 0.04, 0.14, Math.cos(a) * 0.56, 1.53, Math.sin(a) * 0.56, i % 2 ? P.rune : P.rune2, 'glow', 'rune'); }

  // ---- 四角鏤空魔導燈柱 ----
  B.four(() => {
    const x = 1.22, z = 1.22;
    B.box(0.62, 0.18, 0.62, x, 0.59, z, SD);
    B.box(0.5, 0.16, 0.5, x, 0.76, z, S);
    // 柱身：四根細柱圍出鏤空燈室
    for (const [dx, dz] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]]) B.box(0.1, 0.86, 0.1, x + dx, 1.27, z + dz, SL);
    B.box(0.2, 0.34, 0.2, x, 1.25, z, P.lamp, 'glow', 'lamp'); // 燈芯
    B.box(0.3, 0.06, 0.3, x, 1.06, z, P.trim);
    B.box(0.3, 0.06, 0.3, x, 1.46, z, P.trim);
    // 柱頭與尖頂
    B.box(0.56, 0.14, 0.56, x, 1.77, z, SD);
    B.box(0.42, 0.14, 0.42, x, 1.91, z, S);
    B.push(x, 2.1, z, 0, Math.PI / 4, 0); B.box(0.26, 0.26, 0.26, 0, 0, 0, P.rune, 'glow', 'rune'); B.pop();
    B.box(0.12, 0.16, 0.12, x, 2.3, z, P.trim);
    // 柱身符文刻線（外側）
    B.box(0.06, 0.3, 0.04, x + 0.2, 0.95, z + 0.2, P.rune2, 'glow', 'rune2', { ry: Math.PI / 4 });
  });
  // 四邊中點矮石欄柱
  B.four(() => { B.box(0.34, 0.3, 0.22, 0, 0.65, 1.42, S); B.box(0.26, 0.08, 0.16, 0, 0.84, 1.42, SL); B.box(0.1, 0.05, 0.1, 0, 0.9, 1.42, P.rune, 'glow', 'rune'); });

  const meshes = makeMeshes(B, root);

  // ---- 中央懸浮水晶 ----
  const cry = new THREE.Group(); cry.position.y = 3.0; root.add(cry);
  const CB = new Builder();
  // 內核（深色發光）
  steppedPrism(CB, 0, 0, 0, 0.3, 1.5, P.crystalDeep, 'glow', 'crystalDeep', { layers: 8 });
  // 外殼：半透明階梯菱形晶殼
  steppedPrism(CB, 0, 0, 0, 0.56, 2.1, P.crystal, 'glass', 'crystal', { layers: 12, tip: 0.42 });
  // 上下雙尖晶
  steppedPrism(CB, 0, 1.32, 0, 0.24, 0.62, P.crystalLight, 'glass', 'crystalLight', { layers: 4, tip: 0.5 });
  steppedPrism(CB, 0, -1.32, 0, 0.24, 0.62, P.crystalLight, 'glass', 'crystalLight', { layers: 4, tip: 0.5 });
  // 中央晶帶（腰環小晶塊）
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; CB.box(0.16, 0.34, 0.16, Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6, P.crystalLight, 'glow', 'crystalLight', { ry: -a }); }
  const cryMeshes = makeMeshes(CB, cry, false);

  // 4 顆環繞浮空小晶簇
  const shards = new THREE.Group(); shards.position.y = 3.0; root.add(shards);
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    const sg = new THREE.Group(); sg.position.set(Math.cos(a) * 1.25, (i % 2 ? 0.35 : -0.3), Math.sin(a) * 1.25); sg.rotation.z = Math.cos(a) * 0.25; sg.rotation.x = -Math.sin(a) * 0.25;
    const SB = new Builder();
    steppedPrism(SB, 0, 0, 0, 0.15, 0.62, P.crystal, 'glass', 'crystal', { layers: 5 });
    SB.box(0.08, 0.3, 0.08, 0, 0, 0, P.crystalLight, 'glow', 'crystalLight');
    steppedPrism(SB, 0.16, -0.12, 0.06, 0.08, 0.32, P.crystalLight, 'glass', 'crystalLight', { layers: 3 });
    makeMeshes(SB, sg, false);
    sg.userData.phase = i * 1.7;
    shards.add(sg);
  }

  // ---- 雙軸傾斜旋轉純方塊符文光環 ----
  const ringA = new THREE.Group(); ringA.position.y = 3.0; root.add(ringA);
  const tiltA = new THREE.Group(); tiltA.rotation.x = 0.42; tiltA.rotation.z = 0.18; ringA.add(tiltA);
  const rA = ringGroup(1.55, 28, 0.13, P.rune2, { runeEvery: 7, runeColor: P.crystalLight, runeScale: 1.7 });
  tiltA.add(rA);
  const ringB = new THREE.Group(); ringB.position.y = 3.0; root.add(ringB);
  const tiltB = new THREE.Group(); tiltB.rotation.x = -0.5; tiltB.rotation.z = -0.35; ringB.add(tiltB);
  const rB = ringGroup(1.9, 32, 0.1, P.rune, { runeEvery: 8, runeColor: P.rune2, runeScale: 1.6 });
  tiltB.add(rB);
  // 記錄光環 tag（便於換色）：直接記錄 mesh 與 kind
  const ringMeshes = [];
  rA.traverse(o => { if (o.isMesh) ringMeshes.push({ mesh: o, base: o.material }); });
  rB.traverse(o => { if (o.isMesh) ringMeshes.push({ mesh: o, base: o.material }); });

  // ---- 上升體素能量光塵 ----
  const parts = makeParticles(root, 14, (i) => ({ a: rnd() * Math.PI * 2, r: 0.55 + rnd() * 0.9, y0: rnd(), spd: 0.18 + rnd() * 0.22, size: 0.07 + rnd() * 0.06, color: i % 3 === 0 ? P.crystalLight : P.rune2, h: 3.2, sway: rnd() * 6 }));

  const light = new THREE.PointLight(P.crystal, 7, 14); light.position.y = 3.0; root.add(light);

  root.userData.lm = {
    type: 'core', biome, meshes, cryMeshes, cry, shards, ringA, ringB, ringMeshes, parts, light,
    alert: false, pulseT: 0,
    crystalMats: [], // 動態亮度材質（每座獨立）
  };
  // 光環與水晶亮度需要逐幀變化：建立本座專用材質（不污染共用快取）
  const own = (mesh, kind) => {
    const src = mesh.material; const m = src.clone(); m.userData.shared = false; mesh.material = m;
    // 把目前頂點顏色存下來：亮度用 material.color 乘
    return m;
  };
  root.userData.lm.cryOwn = [];
  cry.traverse(o => { if (o.isMesh) root.userData.lm.cryOwn.push(own(o)); });
  shards.traverse(o => { if (o.isMesh) root.userData.lm.cryOwn.push(own(o)); });
  for (const r of ringMeshes) r.mesh.material = own(r.mesh);
  if (parts._insts) for (const im of parts._insts) { const m = im.material.clone(); m.userData.shared = false; im.material = m; }
  setCoreBiome(root, biome);
  return root;
}

const CORE_TAGS = {
  rune: 'rune', rune2: 'rune2', lamp: 'lamp', crystal: 'crystal', crystalDeep: 'crystalDeep', crystalLight: 'crystalLight',
  stone: 'stone', stoneDark: 'stoneDark', stoneLight: 'stoneLight', trim: 'trim',
};
function eachCoreMesh(st, fn) {
  for (const m of Object.values(st.meshes)) fn(m);
  st.cry.traverse(o => { if (o.isMesh) fn(o); });
  st.shards.traverse(o => { if (o.isMesh) fn(o); });
}

export function setCoreBiome(root, biome = 'plains') {
  const st = root && root.userData.lm; if (!st || st.type !== 'core') return;
  const NP = CORE_BIOME_PALETTES[biome] || CORE_BIOME_PALETTES.plains;
  const OP = CORE_BIOME_PALETTES[st.biome] || CORE_BIOME_PALETTES.plains;
  for (const key of Object.keys(CORE_TAGS)) {
    eachCoreMesh(st, m => recolorTag(m, key, OP[key], NP[key]));
  }
  st.biome = biome;
  applyCoreAlertColors(root);
}
function applyCoreAlertColors(root) {
  const st = root.userData.lm;
  const P = CORE_BIOME_PALETTES[st.biome] || CORE_BIOME_PALETTES.plains;
  const want = st.alert;
  if (st.coloredAlert === want && st.coloredBiome === st.biome) return;
  // 光環：以材質顏色乘上頂點色
  for (const r of st.ringMeshes) r.mesh.material.color.set(want ? ALERT.rune : 0xffffff);
  if (st.parts && st.parts._insts) for (const im of st.parts._insts) im.material.color.set(want ? ALERT.rune2 : 0xffffff);
  st.coloredAlert = want; st.coloredBiome = st.biome;
  // 內核／晶殼：以 tag 重新上色（從生態色 → 警戒色 或反向）
  const pairs = [['crystal', P.crystal, ALERT.crystal], ['crystalDeep', P.crystalDeep, ALERT.crystalDeep], ['crystalLight', P.crystalLight, ALERT.crystalLight], ['rune', P.rune, ALERT.rune], ['rune2', P.rune2, ALERT.rune2], ['lamp', P.lamp, ALERT.lamp]];
  for (const [tag, normal, alert] of pairs) {
    const from = st.appliedAlert ? alert : normal, to = want ? alert : normal;
    eachCoreMesh(st, m => recolorTag(m, tag, from, to));
  }
  st.appliedAlert = want;
  st.light.color.set(want ? ALERT.crystal : P.crystal);
}

export function animateCoreSanctuary(root, dt, elapsed, hpRatio = 1) {
  const st = root && root.userData.lm; if (!st || st.type !== 'core') return;
  const alert = hpRatio < 0.35;
  if (alert !== st.alert) { st.alert = alert; applyCoreAlertColors(root); }
  const speed = alert ? 2.4 : 1;
  st.ringA.rotation.y += dt * 0.55 * speed;
  st.ringB.rotation.y -= dt * 0.38 * speed;
  st.cry.rotation.y += dt * 0.45 * (alert ? 1.8 : 1);
  st.cry.position.y = 3.0 + Math.sin(elapsed * 1.3) * 0.12;
  st.shards.rotation.y -= dt * 0.7 * speed;
  st.shards.position.y = 3.0 + Math.sin(elapsed * 1.3 + 1) * 0.1;
  for (const s of st.shards.children) s.position.y += 0; // 位置固定，靠群組浮動
  for (const s of st.shards.children) s.rotation.y += dt * 1.2;
  // 脈衝
  const pf = alert ? 9 : 2.2;
  const pulse = 0.5 + 0.5 * Math.sin(elapsed * pf);
  const bright = alert ? 0.75 + 0.9 * pulse : 0.92 + 0.12 * pulse;
  for (const m of st.cryOwn) m.color.setScalar(bright);
  for (const r of st.ringMeshes) r.mesh.material.color.setScalar(alert ? 0.8 + 0.9 * pulse : 1).multiply(new THREE.Color(alert ? ALERT.rune : 0xffffff)).multiplyScalar(1);
  st.light.intensity = (alert ? 6 + 7 * pulse : 6 + 1.5 * pulse);
  // 光塵
  for (const p of st.parts) {
    p.y0 = (p.y0 + dt * p.spd * (alert ? 1.6 : 1)) % 1;
    const ang = p.a + elapsed * 0.5 + Math.sin(elapsed * 0.8 + p.sway) * 0.2;
    const rr = p.r * (1 - p.y0 * 0.35);
    p.m.position.set(Math.cos(ang) * rr, 1.6 + p.y0 * p.h, Math.sin(ang) * rr);
    p.m.rotation.y = ang * 2; p.m.rotation.x = elapsed + p.i;
    const s = p.size * Math.sin(Math.PI * Math.min(1, p.y0 * 1.15)) * 1.2 + 0.001;
    p.m.scale.setScalar(s);
  }
  flushLandmarkParticles(st.parts);
}

// ================================================================ 怪物出生島暗黑祭壇
const OBS = 0x1d1822, OBS2 = 0x2c2433, OBS3 = 0x3d3346, OBSL = 0x4c4058;

export function buildMonsterAltar() {
  const root = new THREE.Group(); root.name = 'monsterAltar';
  const B = new Builder();
  // 地基（3×3 相容）
  B.box(3.4, 0.18, 3.4, 0, 0.09, 0, OBS);
  B.four(() => { for (let i = -3; i <= 3; i++) B.box(0.34, 0.12, 0.08, i * 0.44, 0.09, 1.71, i % 2 ? OBS2 : OBS3); });
  // 第 1 層 3×3 黑曜石磚（深淺交錯）
  for (let ix = -1; ix <= 1; ix++) for (let iz = -1; iz <= 1; iz++) {
    B.box(0.98, 0.36, 0.98, ix, 0.36, iz, (ix + iz) & 1 ? OBS2 : OBS3);
  }
  // 第 2 層城塞：2.4 見方＋四面垛口
  B.box(2.4, 0.34, 2.4, 0, 0.71, 0, OBS2);
  B.four(() => {
    for (const x of [-0.95, -0.32, 0.32, 0.95]) B.box(0.34, 0.26, 0.16, x, 1.0, 1.12, OBS3);
    B.box(2.44, 0.06, 0.06, 0, 0.86, 1.21, 0x6a1b2a);
  });
  // 第 3 層
  B.box(1.7, 0.26, 1.7, 0, 1.01, 0, OBS3);
  B.push(0, 0, 0, 0, Math.PI / 4, 0); B.box(1.25, 0.18, 1.25, 0, 1.23, 0, OBS2); B.pop();
  // 中央深淵魔法陣：方塊鑲嵌（同心方環＋符文點）
  const top = 1.325;
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; B.box(0.13, 0.04, 0.13, Math.cos(a) * 0.62, top, Math.sin(a) * 0.62, i % 2 ? 0xd50000 : 0xff1744, 'glow'); }
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + Math.PI / 8; B.box(0.1, 0.04, 0.22, Math.cos(a) * 0.4, top, Math.sin(a) * 0.4, 0xff5252, 'glow', null, { ry: -a }); }
  B.push(0, top, 0, 0, Math.PI / 4, 0); B.box(0.34, 0.05, 0.34, 0, 0, 0, 0xff1744, 'glow'); B.pop();
  B.box(0.16, 0.06, 0.16, 0, top, 0, 0xff8a80, 'glow');
  // 魔法陣外圈暗紅裂紋延伸到第 2 層
  B.four(() => { B.box(0.08, 0.04, 0.5, 0.0, 0.885, 0.86, 0xb71c1c, 'glow'); B.box(0.22, 0.04, 0.08, 0.12, 0.885, 1.0, 0xd50000, 'glow'); });

  // ---- 四角高聳黑曜石符文尖柱 ----
  B.four(() => {
    const x = 1.25, z = 1.25;
    B.box(0.66, 0.22, 0.66, x, 0.64, z, OBS);
    B.box(0.54, 0.2, 0.54, x, 0.85, z, OBS2);
    B.box(0.42, 1.5, 0.42, x, 1.7, z, OBS3);
    // 暗紅裂紋方塊
    B.box(0.08, 0.5, 0.04, x + 0.1, 1.55, z + 0.215, 0xd50000, 'glow');
    B.box(0.16, 0.07, 0.04, x - 0.02, 1.82, z + 0.215, 0xff1744, 'glow');
    B.box(0.04, 0.42, 0.08, x + 0.215, 2.0, z - 0.08, 0xb71c1c, 'glow');
    B.box(0.44, 0.1, 0.44, x, 1.25, z, OBSL); // 箍環
    B.box(0.44, 0.1, 0.44, x, 2.2, z, OBSL);
    // 柱頭＋火盆
    B.box(0.6, 0.16, 0.6, x, 2.53, z, OBS);
    B.box(0.5, 0.12, 0.5, x, 2.67, z, OBS2);
    B.box(0.56, 0.1, 0.1, x, 2.78, z + 0.24, OBS3); B.box(0.56, 0.1, 0.1, x, 2.78, z - 0.24, OBS3);
    B.box(0.1, 0.1, 0.4, x + 0.24, 2.78, z, OBS3); B.box(0.1, 0.1, 0.4, x - 0.24, 2.78, z, OBS3);
    B.box(0.34, 0.08, 0.34, x, 2.75, z, 0xff3d00, 'glow', 'brazier');
    // 火焰（階梯火舌）
    B.box(0.26, 0.22, 0.26, x, 2.9, z, 0xff5722, 'glow', 'brazier');
    B.box(0.16, 0.24, 0.16, x + 0.03, 3.1, z - 0.02, 0xff8f00, 'glow', 'brazier');
    B.box(0.08, 0.2, 0.08, x - 0.02, 3.3, z + 0.02, 0xffe082, 'glow', 'brazier');
    // 尖刺
    for (const [dx, dz] of [[-0.26, -0.26], [0.26, -0.26], [-0.26, 0.26], [0.26, 0.26]]) { B.box(0.1, 0.3, 0.1, x + dx, 2.95, z + dz, OBSL); B.box(0.06, 0.14, 0.06, x + dx, 3.16, z + dz, OBS3); }
  });
  const meshes = makeMeshes(B, root);

  // ---- 懸浮裂紋緋紅晶核 ----
  const cry = new THREE.Group(); cry.position.y = 3.25; root.add(cry);
  const CB = new Builder();
  steppedPrism(CB, 0, 0, 0, 0.34, 1.7, 0xff1744, 'glow', null, { layers: 9 });
  steppedPrism(CB, 0, 0, 0, 0.6, 2.3, 0xe0233f, 'glass', null, { layers: 12, tip: 0.42, color2: 0xa3152c });
  steppedPrism(CB, 0, 1.42, 0, 0.24, 0.6, 0xff5252, 'glass', null, { layers: 4 });
  steppedPrism(CB, 0, -1.42, 0, 0.24, 0.6, 0xff5252, 'glass', null, { layers: 4 });
  // 裂紋：表面暗紅／亮紅細條
  CB.box(0.07, 0.7, 0.05, 0.2, 0.15, 0.6, 0x4a0010);
  CB.box(0.2, 0.07, 0.05, 0.1, 0.45, 0.61, 0xff8a80, 'glow');
  CB.box(0.05, 0.6, 0.07, -0.6, -0.2, -0.15, 0x4a0010);
  CB.box(0.05, 0.07, 0.22, -0.61, 0.1, -0.02, 0xff5252, 'glow');
  // 暗曜外爪包覆
  for (let i = 0; i < 4; i++) {
    const a = i * Math.PI / 2 + Math.PI / 4;
    CB.push(0, 0, 0, 0, -a, 0);
    CB.box(0.2, 0.9, 0.22, 0.72, -0.55, 0, OBS2, 'solid', null, { rz: -0.28 });
    CB.box(0.16, 0.6, 0.18, 0.58, 0.2, 0, OBS3, 'solid', null, { rz: 0.35 });
    CB.box(0.12, 0.3, 0.14, 0.4, 0.62, 0, OBSL, 'solid', null, { rz: 0.7 });
    CB.box(0.06, 0.4, 0.06, 0.8, -0.5, 0.1, 0xd50000, 'glow', null, { rz: -0.28 });
    CB.pop();
  }
  makeMeshes(CB, cry, false);
  const cryOwn = [];
  cry.traverse(o => { if (o.isMesh) { const m = o.material.clone(); m.userData.shared = false; o.material = m; cryOwn.push(m); } });

  // ---- 雙傾斜旋轉純體素暗紅封鎖符文環 ----
  const mk = (radius, count, size, tilt, col, runeCol) => {
    const a = new THREE.Group(); a.position.y = 3.25; root.add(a);
    const t = new THREE.Group(); t.rotation.x = tilt[0]; t.rotation.z = tilt[1]; a.add(t);
    t.add(ringGroup(radius, count, size, col, { runeEvery: 6, runeColor: runeCol, runeScale: 1.8 }));
    return a;
  };
  const ringA = mk(1.55, 30, 0.13, [0.5, 0.2], 0xd50000, 0xff8a80);
  const ringB = mk(1.95, 36, 0.1, [-0.55, -0.3], 0xb71c1c, 0xff5252);

  // ---- 上升暗紅火星與黑曜微粒 ----
  const parts = makeParticles(root, 16, (i) => ({ a: rnd() * Math.PI * 2, r: 0.6 + rnd() * 1.1, y0: rnd(), spd: 0.2 + rnd() * 0.3, size: i % 3 === 0 ? 0.1 + rnd() * 0.05 : 0.06 + rnd() * 0.05, color: i % 3 === 0 ? 0x3a3040 : (i % 3 === 1 ? 0xff3d00 : 0xd50000), glow: i % 3 !== 0, h: 3.6, sway: rnd() * 6 }));

  // ---- 出怪瞬間的體素暗紅脈衝波環 ----
  const pulse = new THREE.Group(); pulse.position.y = 0.62; root.add(pulse);
  const PB = ringGroup(1, 40, 0.16, 0xff1744, { runeEvery: 5, runeColor: 0xff8a80, runeScale: 1.5 });
  pulse.add(PB);
  const pulseMats = [];
  PB.traverse(o => { if (o.isMesh) { const m = o.material.clone(); m.transparent = true; m.depthWrite = false; m.userData.shared = false; o.material = m; pulseMats.push(m); } });
  pulse.visible = false;

  const light = new THREE.PointLight(0xff1744, 9, 16); light.position.y = 3.3; root.add(light);
  root.userData.lm = { type: 'altar', meshes, cry, cryOwn, ringA, ringB, parts, pulse, pulseMats, pulseT: -1, light };
  return root;
}

export function triggerMonsterAltarPulse(root) {
  const st = root && root.userData.lm; if (!st || st.type !== 'altar') return;
  st.pulseT = 0;
}

export function animateMonsterAltar(root, dt, elapsed) {
  const st = root && root.userData.lm; if (!st || st.type !== 'altar') return;
  const burst = st.pulseT >= 0 ? Math.max(0, 1 - st.pulseT / 0.9) : 0;
  st.ringA.rotation.y += dt * (0.6 + burst * 2.5);
  st.ringB.rotation.y -= dt * (0.42 + burst * 2.0);
  st.cry.rotation.y += dt * 0.5;
  st.cry.position.y = 3.25 + Math.sin(elapsed * 1.5) * 0.12 + burst * 0.25;
  const pulse = 0.5 + 0.5 * Math.sin(elapsed * 3.2);
  for (const m of st.cryOwn) m.color.setScalar(0.85 + 0.2 * pulse + burst * 0.8);
  st.light.intensity = 8 + 2 * pulse + burst * 10;
  for (const p of st.parts) {
    p.y0 = (p.y0 + dt * p.spd * (1 + burst * 1.5)) % 1;
    const ang = p.a + elapsed * 0.55 + Math.sin(elapsed * 0.9 + p.sway) * 0.25;
    const rr = p.r + p.y0 * 0.4;
    p.m.position.set(Math.cos(ang) * rr, 1.0 + p.y0 * p.h, Math.sin(ang) * rr);
    p.m.rotation.x = elapsed * 1.3 + p.i; p.m.rotation.y = ang;
    p.m.scale.setScalar(p.size * (1 - p.y0 * 0.7) + 0.001);
  }
  if (st.pulseT >= 0) {
    st.pulseT += dt;
    const t = st.pulseT / 1.0;
    if (t >= 1) { st.pulseT = -1; st.pulse.visible = false; }
    else {
      st.pulse.visible = true;
      const r = 0.8 + t * 3.0;
      st.pulse.scale.set(r, 1 - t * 0.5, r);
      st.pulse.rotation.y = t * 0.8;
      st.pulse.position.y = 0.62 + t * 0.5;
      for (const m of st.pulseMats) m.opacity = 1 - t * t;
    }
  }
  flushLandmarkParticles(st.parts);
}

// ================================================================ 天空怪物塔 V2
const JADE = 0xf3efe2, JADE2 = 0xe2dccb, JADE3 = 0xcfc7b2, GOLD = 0xe9bf55, GOLD2 = 0xffe08a, GOLDD = 0xb8902f;

export function buildSkySpireV2(baseY = 0) {
  const root = new THREE.Group(); root.name = 'skySpireV2';
  const B = new Builder();
  const Y = baseY;
  // ---- 底部多層階梯純體素白金雲海基座 ----
  const cloudCols = [0xffffff, 0xf1f5fb, 0xe3ebf6, 0xd3deee];
  // 以方塊堆出蓬鬆雲朵：多團、每團由中央大方塊＋周圍小方塊組成，層層外擴
  const puff = (cx, cy, cz, s, shade = 0) => {
    B.box(1.0 * s, 0.55 * s, 0.9 * s, cx, cy, cz, cloudCols[shade]);
    B.box(0.6 * s, 0.45 * s, 0.6 * s, cx - 0.3 * s, cy + 0.3 * s, cz + 0.05 * s, cloudCols[Math.max(0, shade - 1)]);
    B.box(0.5 * s, 0.38 * s, 0.5 * s, cx + 0.34 * s, cy + 0.24 * s, cz - 0.08 * s, cloudCols[shade]);
    B.box(0.34 * s, 0.3 * s, 0.34 * s, cx + 0.05 * s, cy + 0.48 * s, cz + 0.2 * s, cloudCols[0]);
    B.box(0.4 * s, 0.22 * s, 0.7 * s, cx - 0.05 * s, cy - 0.3 * s, cz, cloudCols[Math.min(3, shade + 1)]);
  };
  // 第 1 層（最大、最底）
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; puff(Math.cos(a) * 1.75, Y + 0.45, Math.sin(a) * 1.75, 1.05 + (i % 3) * 0.08, 2); }
  B.box(3.0, 0.5, 3.0, 0, Y + 0.35, 0, cloudCols[3]);
  // 第 2 層
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 + 0.3; puff(Math.cos(a) * 1.25, Y + 0.95, Math.sin(a) * 1.25, 0.95, 1); }
  B.box(2.3, 0.45, 2.3, 0, Y + 0.9, 0, cloudCols[2]);
  // 第 3 層
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; puff(Math.cos(a) * 0.8, Y + 1.38, Math.sin(a) * 0.8, 0.8, 0); }
  // 雲底垂墜小雲塊
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.5; B.box(0.5, 0.3, 0.5, Math.cos(a) * 1.5, Y + 0.05, Math.sin(a) * 1.5, cloudCols[3]); }
  // 雲座上的白玉平台＋金邊
  B.box(2.2, 0.22, 2.2, 0, Y + 1.7, 0, JADE2);
  B.four(() => { B.box(2.26, 0.08, 0.08, 0, Y + 1.8, 1.1, GOLD); });
  B.box(1.8, 0.2, 1.8, 0, Y + 1.91, 0, JADE);

  // ---- 白玉神殿浮空尖塔 ----
  const T0 = Y + 2.0;
  // 殿身基座
  B.box(1.5, 0.3, 1.5, 0, T0 + 0.15, 0, JADE2);
  // 四面立柱（四角金座白玉柱）
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const x = sx * 0.62, z = sz * 0.62;
    B.box(0.3, 0.14, 0.3, x, T0 + 0.37, z, GOLD);
    B.box(0.22, 1.9, 0.22, x, T0 + 1.38, z, JADE);
    B.box(0.26, 0.08, 0.26, x, T0 + 0.75, z, JADE3);
    B.box(0.26, 0.08, 0.26, x, T0 + 2.0, z, JADE3);
    B.box(0.32, 0.14, 0.32, x, T0 + 2.4, z, GOLD);
  }
  // 內殿牆
  B.box(0.95, 2.1, 0.95, 0, T0 + 1.35, 0, JADE2);
  // 四面窗龕＋發光青藍窗
  B.four(() => {
    B.box(0.42, 1.2, 0.06, 0, T0 + 1.35, 0.49, JADE3);
    B.box(0.26, 0.95, 0.06, 0, T0 + 1.3, 0.51, 0x38bdf8, 'glow', 'win');
    B.box(0.1, 0.5, 0.07, 0, T0 + 1.45, 0.52, 0xbae6fd, 'glow', 'win');
    B.box(0.5, 0.1, 0.1, 0, T0 + 2.0, 0.52, GOLD);
  });
  // 金邊飛簷（下層屋簷，四面上翹角）
  const eave = (y, w, gold) => {
    B.box(w, 0.12, w, 0, y, 0, JADE);
    B.box(w + 0.08, 0.06, w + 0.08, 0, y + 0.09, 0, gold);
    B.four(() => {
      B.box(w + 0.1, 0.08, 0.14, 0, y - 0.08, w / 2, JADE2);
      // 翹角
      B.box(0.22, 0.12, 0.22, w / 2 - 0.02, y + 0.08, w / 2 - 0.02, gold);
      B.box(0.14, 0.14, 0.14, w / 2 + 0.08, y + 0.2, w / 2 + 0.08, GOLD2);
    });
  };
  eave(T0 + 2.55, 1.9, GOLD);
  // 上層殿
  B.box(1.15, 0.2, 1.15, 0, T0 + 2.72, 0, JADE2);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.box(0.16, 0.9, 0.16, sx * 0.45, T0 + 3.25, sz * 0.45, JADE);
  B.box(0.7, 0.9, 0.7, 0, T0 + 3.25, 0, JADE2);
  B.four(() => { B.box(0.22, 0.55, 0.05, 0, T0 + 3.25, 0.37, 0x38bdf8, 'glow', 'win'); });
  eave(T0 + 3.78, 1.5, GOLD);
  // 塔頂收束＋金頂
  B.box(0.8, 0.3, 0.8, 0, T0 + 4.0, 0, JADE);
  B.push(0, T0 + 4.3, 0, 0, Math.PI / 4, 0); B.box(0.5, 0.3, 0.5, 0, 0, 0, GOLD); B.pop();
  B.box(0.3, 0.26, 0.3, 0, T0 + 4.56, 0, GOLD2);
  B.box(0.14, 0.3, 0.14, 0, T0 + 4.82, 0, GOLD);

  // 兩側立體羽翼：從上層殿兩側向外上方展開，5 根階梯羽毛（白羽＋金羽根＋淡藍羽尖）
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const ang = s * (0.35 + i * 0.2);
      const len = 1.25 - i * 0.12;
      const bx0 = s * 0.5, by0 = T0 + 3.05 + i * 0.12;
      const cx = bx0 + s * Math.cos(0.35 + i * 0.2) * len / 2, cy = by0 + Math.sin(0.35 + i * 0.2) * len / 2;
      const zz = -0.42 - i * 0.05;
      B.box(len, 0.16, 0.1, cx, cy, zz, 0xffffff, 'solid', null, { rz: ang });
      B.box(len * 0.55, 0.08, 0.12, bx0 + s * Math.cos(0.35 + i * 0.2) * len * 0.28, by0 + Math.sin(0.35 + i * 0.2) * len * 0.28 - 0.1, zz, GOLD, 'solid', null, { rz: ang });
      B.box(0.2, 0.12, 0.12, bx0 + s * Math.cos(0.35 + i * 0.2) * len, by0 + Math.sin(0.35 + i * 0.2) * len, zz, 0xbae6fd, 'solid', null, { rz: ang });
    }
    B.box(0.26, 0.26, 0.2, s * 0.52, T0 + 3.1, -0.42, GOLD2);
  }
  const meshes = makeMeshes(B, root);

  // ---- 頂端懸浮金色天穹稜晶 ----
  const cryY = T0 + 5.75;
  const cry = new THREE.Group(); cry.position.y = cryY; root.add(cry);
  const CB = new Builder();
  steppedPrism(CB, 0, 0, 0, 0.26, 1.0, 0xfff3c4, 'glow', null, { layers: 6 });
  steppedPrism(CB, 0, 0, 0, 0.46, 1.45, 0xf2c14e, 'glass', null, { layers: 9, tip: 0.42, color2: 0xc08f24 });
  steppedPrism(CB, 0, 0.92, 0, 0.18, 0.42, 0xf6cf63, 'glass', null, { layers: 3 });
  steppedPrism(CB, 0, -0.92, 0, 0.18, 0.42, 0xf6cf63, 'glass', null, { layers: 3 });
  makeMeshes(CB, cry, false);
  const cryOwn = [];
  cry.traverse(o => { if (o.isMesh) { const m = o.material.clone(); m.userData.shared = false; o.material = m; cryOwn.push(m); } });

  // ---- 旋轉體素光翼符文環（兩圈：金＋天藍）----
  const mkRing = (radius, count, size, y, tilt, col, runeCol, wings) => {
    const a = new THREE.Group(); a.position.y = y; root.add(a);
    const t = new THREE.Group(); t.rotation.x = tilt[0]; t.rotation.z = tilt[1]; a.add(t);
    const RB = new Builder();
    voxelRing(RB, radius, count, size, col, 'glow', null, { runeEvery: 6, runeColor: runeCol, runeScale: 1.5 });
    if (wings) {
      for (let k = 0; k < 4; k++) {
        const ang = k * Math.PI / 2 + Math.PI / 4;
        RB.push(Math.cos(ang) * radius, 0, Math.sin(ang) * radius, 0, -ang + Math.PI / 2, 0);
        for (let i = 0; i < 3; i++) RB.box(0.34 - i * 0.06, 0.07, 0.12, (i - 1) * 0.0 + 0, 0.1 + i * 0.1, 0.2 + i * 0.1, i === 1 ? GOLD2 : 0xffffff, 'glow');
        RB.box(0.18, 0.18, 0.18, 0, 0, 0, GOLD2, 'glow');
        RB.pop();
      }
    }
    makeMeshes(RB, t, false);
    const mats = [];
    t.traverse(o => { if (o.isMesh) { const m = o.material.clone(); m.userData.shared = false; o.material = m; mats.push(m); } });
    return { a, mats };
  };
  const ringA = mkRing(1.75, 32, 0.11, T0 + 3.3, [0.25, 0.1], GOLD2, 0xffffff, true);
  const ringB = mkRing(2.15, 36, 0.09, T0 + 1.9, [-0.18, -0.12], 0x7dd3fc, GOLD2, false);

  // ---- 上升金白光羽微粒 ----
  const parts = makeParticles(root, 14, (i) => ({ a: rnd() * Math.PI * 2, r: 0.9 + rnd() * 1.3, y0: rnd(), spd: 0.14 + rnd() * 0.18, size: 0.07 + rnd() * 0.05, feather: i % 2 === 0, color: i % 2 === 0 ? 0xffffff : (i % 4 === 1 ? GOLD2 : 0xbae6fd), h: 6.2, sway: rnd() * 6 }));
  for (const p of parts) if (p.feather) p.m.scale.set(p.size * 0.6, p.size * 2.4, p.size * 0.35);

  const light = new THREE.PointLight(0xbfe6ff, 8, 18); light.position.y = T0 + 3.5; root.add(light);
  root.userData.lm = { type: 'sky', baseY, meshes, cry, cryOwn, ringA, ringB, parts, light, activeMix: 0 };
  return root;
}

export function animateSkySpireV2(root, dt, elapsed, active = false) {
  const st = root && root.userData.lm; if (!st || st.type !== 'sky') return;
  st.activeMix += ((active ? 1 : 0) - st.activeMix) * Math.min(1, dt * 3);
  const k = st.activeMix;
  st.ringA.a.rotation.y += dt * (0.5 + 0.9 * k);
  st.ringB.a.rotation.y -= dt * (0.35 + 0.7 * k);
  st.cry.rotation.y += dt * (0.6 + 0.8 * k);
  st.cry.position.y = (st.baseY + 2.0 + 5.75) + Math.sin(elapsed * 1.4) * 0.14;
  const pulse = 0.5 + 0.5 * Math.sin(elapsed * (2.2 + 3 * k));
  for (const m of st.cryOwn) m.color.setScalar(0.9 + 0.15 * pulse + 0.35 * k);
  for (const m of st.ringA.mats) m.color.setScalar(0.85 + 0.15 * pulse + 0.6 * k);
  for (const m of st.ringB.mats) m.color.setScalar(0.85 + 0.15 * pulse + 0.5 * k);
  const rs = 1 + 0.12 * k * (0.8 + 0.2 * pulse);
  st.ringA.a.scale.setScalar(rs); st.ringB.a.scale.setScalar(rs);
  st.light.intensity = 7 + 2 * pulse + 6 * k;
  for (const p of st.parts) {
    p.y0 = (p.y0 + dt * p.spd * (1 + 0.9 * k)) % 1;
    const ang = p.a + elapsed * 0.45;
    const rr = p.r + Math.sin(elapsed * 1.2 + p.sway) * 0.15;
    p.m.position.set(Math.cos(ang) * rr, st.baseY + 0.8 + p.y0 * p.h, Math.sin(ang) * rr);
    p.m.rotation.z = Math.sin(elapsed * 2 + p.sway) * 0.6 + (p.feather ? 0.3 : 0);
    p.m.rotation.y = ang;
    const fade = Math.sin(Math.PI * Math.min(1, p.y0 * 1.1));
    if (p.feather) p.m.scale.set(p.size * 0.6 * fade + 0.001, p.size * 2.4 * fade + 0.001, p.size * 0.35 * fade + 0.001);
    else p.m.scale.setScalar(p.size * fade + 0.001);
  }
  flushLandmarkParticles(st.parts);
}

// ================================================================ 熔岩煉獄塔 V2
const MOB = 0x241d27, MOB2 = 0x342a38, MOB3 = 0x453848, MOB4 = 0x5b4a5e, IRON = 0x4a434c, IRON2 = 0x6a616c;

export function buildMagmaSpireV2(baseY = 0) {
  const root = new THREE.Group(); root.name = 'magmaSpireV2';
  const B = new Builder();
  const Y = baseY;
  // ---- 多層階梯黑曜石火山底座（3×3 相容）----
  B.box(3.4, 0.2, 3.4, 0, Y + 0.1, 0, MOB);
  B.four(() => { for (let i = -3; i <= 3; i++) B.box(0.36, 0.12, 0.08, i * 0.44, Y + 0.1, 1.71, i % 2 ? MOB2 : MOB3); });
  for (let ix = -1; ix <= 1; ix++) for (let iz = -1; iz <= 1; iz++) B.box(0.98, 0.4, 0.98, ix, Y + 0.4, iz, (ix + iz) & 1 ? MOB2 : MOB3);
  // 底座岩漿流：十字溝槽
  B.four(() => { B.box(0.2, 0.05, 0.9, 0, Y + 0.61, 1.0, 0xff6d00, 'glow', 'lava'); B.box(0.1, 0.05, 0.3, 0.12, Y + 0.61, 1.45, 0xffab00, 'glow', 'lava'); });
  B.box(2.5, 0.36, 2.5, 0, Y + 0.78, 0, MOB2);
  B.four(() => { B.box(2.54, 0.08, 0.1, 0, Y + 0.95, 1.22, MOB4); });
  B.box(2.0, 0.34, 2.0, 0, Y + 1.13, 0, MOB3);
  // 散落碎岩
  for (const [x, z, s] of [[1.35, -0.6, 0.3], [-1.4, 0.7, 0.26], [0.7, 1.45, 0.24], [-0.6, -1.45, 0.28]]) { B.box(s, s * 0.7, s, x, Y + 0.2 + s * 0.35, z, MOB3, 'solid', null, { ry: x }); }

  // ---- 火山尖塔（逐層收窄，帶階梯）----
  const tiers = [
    { w: 1.7, h: 1.1, y: 1.85, c: MOB3 },
    { w: 1.45, h: 1.0, y: 2.9, c: MOB2 },
    { w: 1.22, h: 1.0, y: 3.9, c: MOB3 },
    { w: 1.02, h: 0.9, y: 4.85, c: MOB2 },
  ];
  for (const t of tiers) {
    B.box(t.w, t.h, t.w, 0, Y + t.y, 0, t.c);
    // 轉角立體凸磚
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) B.box(0.22, t.h * 0.9, 0.22, sx * t.w / 2, Y + t.y, sz * t.w / 2, MOB4);
  }
  // 立體階梯熔岩裂縫與流動發光岩漿脈（沿四面蜿蜒，凸出表面）
  const crackPath = (face, pts, w, col) => {
    B.push(0, 0, 0, 0, face * Math.PI / 2, 0);
    for (let i = 0; i < pts.length; i++) {
      const [x, y, len, horiz] = pts[i];
      if (horiz) B.box(len, w, 0.07, x, Y + y, 0, col, 'glow', 'lava');
      else B.box(w, len, 0.07, x, Y + y, 0, col, 'glow', 'lava');
    }
    B.pop();
  };
  const surf = (tierIdx) => tiers[tierIdx].w / 2 + 0.015;
  for (let f = 0; f < 4; f++) {
    const off = f * 0.13;
    crackPath(f, [
      [0.1 - off, 1.55, 0.5, false], [0.22 - off, 1.85, 0.3, true], [0.34 - off, 2.2, 0.55, false],
      [0.2 - off, 2.52, 0.32, true], [0.06 - off, 2.9, 0.6, false],
    ].map(p => p), 0.11, f % 2 ? 0xff6d00 : 0xff3d00);
  }
  // 把裂縫貼到各層表面：直接在四面放置（用 surf 計算 z）
  for (let f = 0; f < 4; f++) {
    B.push(0, 0, 0, 0, f * Math.PI / 2, 0);
    const z1 = surf(0), z2 = surf(1), z3 = surf(2), z4 = surf(3);
    const dx = (f % 2) * 0.16 - 0.08;
    B.box(0.12, 0.55, 0.06, -0.25 + dx, Y + 1.62, z1, 0xff6d00, 'glow', 'lava');
    B.box(0.32, 0.1, 0.06, -0.1 + dx, Y + 1.92, z1, 0xffab00, 'glow', 'lava');
    B.box(0.12, 0.5, 0.06, 0.08 + dx, Y + 2.18, z1, 0xff3d00, 'glow', 'lava');
    B.box(0.12, 0.6, 0.06, 0.2 - dx, Y + 2.95, z2, 0xff6d00, 'glow', 'lava');
    B.box(0.3, 0.1, 0.06, 0.08 - dx, Y + 3.25, z2, 0xffab00, 'glow', 'lava');
    B.box(0.11, 0.5, 0.06, -0.08 - dx, Y + 3.95, z3, 0xff3d00, 'glow', 'lava');
    B.box(0.26, 0.1, 0.06, 0.04 - dx, Y + 4.2, z3, 0xff6d00, 'glow', 'lava');
    B.box(0.1, 0.55, 0.06, 0.16 + dx, Y + 4.85, z4, 0xffab00, 'glow', 'lava');
    // 岩漿外溢小滴（立體凸出）
    B.box(0.1, 0.18, 0.1, 0.08 + dx, Y + 2.42, z1 + 0.03, 0xff8f00, 'glow', 'lava');
    B.pop();
  }
  // 火山口邊緣
  B.box(1.4, 0.24, 1.4, 0, Y + 5.4, 0, MOB);
  B.four(() => { B.box(0.36, 0.3, 0.3, 0, Y + 5.62, 0.58, MOB3); B.box(0.3, 0.24, 0.3, 0.55, Y + 5.6, 0.55, MOB2); });
  B.box(0.9, 0.1, 0.9, 0, Y + 5.54, 0, 0xff6d00, 'glow', 'lava');
  B.box(0.5, 0.08, 0.5, 0, Y + 5.6, 0, 0xffc400, 'glow', 'lava');

  // ---- 四角煉獄鐵棘角柱 ----
  B.four(() => {
    const x = 1.22, z = 1.22;
    B.box(0.6, 0.22, 0.6, x, Y + 0.7, z, MOB);
    B.box(0.46, 1.3, 0.46, x, Y + 1.45, z, IRON);
    B.box(0.52, 0.12, 0.52, x, Y + 1.2, z, IRON2);
    B.box(0.52, 0.12, 0.52, x, Y + 1.8, z, IRON2);
    B.box(0.08, 0.6, 0.04, x, Y + 1.5, z + 0.24, 0xff3d00, 'glow', 'lava');
    // 角柱往外斜的鐵棘
    B.push(x, Y + 2.1, z, 0, Math.PI / 4, 0);
    B.box(0.5, 0.18, 0.5, 0, 0, 0, MOB3);
    B.box(0.3, 0.5, 0.3, 0, 0.32, 0, IRON);
    B.box(0.2, 0.45, 0.2, 0.05, 0.76, 0, IRON2, 'solid', null, { rz: -0.25 });
    B.box(0.12, 0.4, 0.12, 0.16, 1.14, 0, MOB4, 'solid', null, { rz: -0.45 });
    B.box(0.07, 0.26, 0.07, 0.28, 1.42, 0, 0x6b5f66, 'solid', null, { rz: -0.6 });
    // 向外的側棘
    B.box(0.5, 0.12, 0.12, 0.3, 0.45, 0, IRON2, 'solid', null, { rz: 0.6 });
    B.pop();
  });

  const meshes = makeMeshes(B, root);
  // 岩漿流動：替換 lava tag 頂點顏色亮度 → 用專屬材質調色
  const lavaOwn = [];
  for (const m of Object.values(meshes)) { const mm = m.material.clone(); mm.userData.shared = false; m.material = mm; lavaOwn.push({ mesh: m, mat: mm }); }

  // ---- 頂端懸浮熔岩裂核 ----
  const coreY = Y + 6.55;
  const core = new THREE.Group(); core.position.y = coreY; root.add(core);
  const CB = new Builder();
  steppedPrism(CB, 0, 0, 0, 0.34, 1.0, 0xffc400, 'glow', null, { layers: 6 });
  steppedPrism(CB, 0, 0, 0, 0.62, 1.9, 0xf4511e, 'glass', null, { layers: 12, tip: 0.42, color2: 0xd63a12 });
  // 黑曜裂殼：上下黑曜石殼蓋＋赤道黑曜環帶（留出裂縫透出熔岩）＋環帶上的裂縫發光點
  CB.box(0.46, 0.16, 0.46, 0, 0.6, 0, MOB2);
  CB.box(0.3, 0.14, 0.3, 0, 0.74, 0, MOB3);
  CB.box(0.42, 0.16, 0.42, 0, -0.62, 0, MOB2);
  CB.box(0.26, 0.14, 0.26, 0, -0.76, 0, MOB3);
  for (let i = 0; i < 8; i++) {
    const a2 = i / 8 * Math.PI * 2 + Math.PI / 8;
    if (i % 2 === 0) CB.box(0.3, 0.2, 0.1, Math.cos(a2) * 0.58, 0.02, Math.sin(a2) * 0.58, MOB2, 'solid', null, { ry: -a2 + Math.PI / 2 });
    else CB.box(0.1, 0.12, 0.08, Math.cos(a2) * 0.6, 0.02, Math.sin(a2) * 0.6, 0xffc400, 'glow', null, { ry: -a2 + Math.PI / 2 });
  }
  // 表面裂紋
  CB.box(0.06, 0.34, 0.05, 0.2, 0.3, 0.5, 0xffd54f, 'glow');
  CB.box(0.06, 0.3, 0.05, -0.22, -0.32, 0.48, 0xffab00, 'glow');
  makeMeshes(CB, core, false);
  const coreOwn = [];
  core.traverse(o => { if (o.isMesh) { const m = o.material.clone(); m.userData.shared = false; o.material = m; coreOwn.push(m); } });

  // ---- 旋轉烈焰體素符文環 ----
  const mkRing = (radius, count, size, y, tilt, col, runeCol, flames) => {
    const a = new THREE.Group(); a.position.y = y; root.add(a);
    const t = new THREE.Group(); t.rotation.x = tilt[0]; t.rotation.z = tilt[1]; a.add(t);
    const RB = new Builder();
    voxelRing(RB, radius, count, size, col, 'glow', null, { runeEvery: 6, runeColor: runeCol, runeScale: 1.5 });
    if (flames) for (let i = 0; i < count; i += 6) {
      const ang = i / count * Math.PI * 2;
      RB.box(0.14, 0.34, 0.14, Math.cos(ang) * radius, 0.24, Math.sin(ang) * radius, 0xff8f00, 'glow');
      RB.box(0.08, 0.22, 0.08, Math.cos(ang) * radius, 0.5, Math.sin(ang) * radius, 0xffe082, 'glow');
    }
    makeMeshes(RB, t, false);
    const mats = [];
    t.traverse(o => { if (o.isMesh) { const m = o.material.clone(); m.userData.shared = false; o.material = m; mats.push(m); } });
    return { a, mats };
  };
  const ringA = mkRing(1.7, 30, 0.12, Y + 3.3, [0.22, 0.12], 0xff5722, 0xffc400, true);
  const ringB = mkRing(2.1, 36, 0.1, Y + 4.6, [-0.28, -0.16], 0xd84315, 0xff8f00, false);

  // ---- 上升橘紅火星與灰黑煙塵 ----
  const parts = makeParticles(root, 16, (i) => ({ a: rnd() * Math.PI * 2, r: 0.4 + rnd() * 0.9, y0: rnd(), spd: 0.22 + rnd() * 0.3, size: i % 3 === 0 ? 0.16 + rnd() * 0.1 : 0.06 + rnd() * 0.05, smoke: i % 3 === 0, color: i % 3 === 0 ? (i % 2 ? 0x3a3438 : 0x4a4448) : (i % 3 === 1 ? 0xff6d00 : 0xffc400), glow: i % 3 !== 0, h: 3.4, sway: rnd() * 6 }));

  const light = new THREE.PointLight(0xff5722, 10, 18); light.position.y = Y + 5.5; root.add(light);
  root.userData.lm = { type: 'magma', baseY, meshes, core, coreOwn, ringA, ringB, parts, light, lavaOwn, activeMix: 0, coreY };
  return root;
}

export function animateMagmaSpireV2(root, dt, elapsed, active = false) {
  const st = root && root.userData.lm; if (!st || st.type !== 'magma') return;
  st.activeMix += ((active ? 1 : 0) - st.activeMix) * Math.min(1, dt * 3);
  const k = st.activeMix;
  st.ringA.a.rotation.y += dt * (0.7 + 1.1 * k);
  st.ringB.a.rotation.y -= dt * (0.5 + 0.9 * k);
  st.core.rotation.y += dt * (0.5 + 0.6 * k);
  st.core.position.y = st.coreY + Math.sin(elapsed * 1.6) * 0.12;
  const freq = 3 + 5 * k;
  const pulse = 0.5 + 0.5 * Math.sin(elapsed * freq);
  const amp = 0.12 + 0.3 * k;
  const s = 1 + (pulse - 0.5) * amp * 2;
  st.core.scale.setScalar(s);
  for (const m of st.coreOwn) m.color.setScalar(0.85 + 0.25 * pulse + 0.35 * k);
  for (const m of st.ringA.mats) m.color.setScalar(0.85 + 0.2 * pulse + 0.4 * k);
  for (const m of st.ringB.mats) m.color.setScalar(0.85 + 0.2 * pulse + 0.4 * k);
  // 岩漿脈流動：整體亮度緩慢流動＋局部閃爍
  const flow = 0.82 + 0.18 * Math.sin(elapsed * 2.4) + 0.25 * k * pulse;
  for (const l of st.lavaOwn) l.mat.color.setRGB(flow, flow * (0.92 + 0.08 * Math.sin(elapsed * 3.1 + 1)), flow * 0.9);
  st.light.intensity = 9 + 3 * pulse + 6 * k;
  for (const p of st.parts) {
    p.y0 = (p.y0 + dt * p.spd * (1 + 0.8 * k)) % 1;
    const ang = p.a + elapsed * (p.smoke ? 0.3 : 0.7);
    const rr = p.r + p.y0 * (p.smoke ? 0.9 : 0.5);
    p.m.position.set(Math.cos(ang) * rr, st.baseY + 5.3 + p.y0 * p.h, Math.sin(ang) * rr);
    p.m.rotation.x = elapsed * 0.8 + p.i; p.m.rotation.y = ang;
    const fade = p.smoke ? (0.5 + 0.9 * p.y0) * (1 - Math.max(0, p.y0 - 0.75) * 3.2) : (1 - p.y0 * 0.8);
    p.m.scale.setScalar(Math.max(0.001, p.size * fade));
  }
  flushLandmarkParticles(st.parts);
}

// 釋放：只釋放本模組自行建立的幾何與非共用材質（共用 BoxGeometry 與材質快取保留）
export function disposeLandmark(root) {
  if (!root) return;
  root.traverse(o => {
    if (!o.isMesh) return;
    if (o.geometry !== UNIT_BOX) o.geometry.dispose();
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) if (m && !m.userData.shared) m.dispose();
  });
  if (root.parent) root.parent.remove(root);
}
