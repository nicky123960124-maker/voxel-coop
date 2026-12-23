// 20261224 T-151 第 1 組：狙擊雷射塔 sniper／噴火槍 flamethrower／天空砲 sky_cannon
// 初始＋A/B/C/D 共 15 套「重裝軍事體素風」造型（自包含模組，只依賴傳入的 THREE）
// - 保留原本概念：狙擊＝修長精密雷射狙擊砲＋光學瞄具；噴火＝紅色燃料罐＋寬口噴火嘴；天空砲＝朝天防空發射管＋雷達盤
// - 同塔 5 型態底座／高度／寬度／頭型／武裝架構各自獨立，外型直接呼應分支技能
// - 回傳結構與 public/voxel-turrets.js 的 createVoxelTurretInstance 相容
// 座標：細格體素 1 voxel = VS 世界單位；格 (x,y,z) 佔 [x,x+1]×[y,y+1]×[z,z+1]；前方＝+z

export const WEAPON_TURRET_TYPES = ['sniper', 'flamethrower', 'sky_cannon'];
export const WEAPON_VOXEL = 0.066;
const VS = WEAPON_VOXEL;
const BASE_Y = 0.09; // 玩家色底座圓盤上方（與 voxel-turrets.js 相同）

// ---------------------------------------------------------------- 體素格
class VoxelGrid {
  constructor() { this.cells = new Map(); }
  static key(x, y, z) { return x + ',' + y + ',' + z; }
  set(x, y, z, color, glow = false) { if (color == null) return this; if (Array.isArray(color)) this.cells.set(VoxelGrid.key(x, y, z), { c: color[0], g: !!color[1] }); else this.cells.set(VoxelGrid.key(x, y, z), { c: color, g: glow }); return this; }
  del(x, y, z) { this.cells.delete(VoxelGrid.key(x, y, z)); return this; }
  has(x, y, z) { return this.cells.has(VoxelGrid.key(x, y, z)); }
  get size() { return this.cells.size; }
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
  bounds() {
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (const k of this.cells.keys()) { const p = k.split(',').map(Number); for (let i = 0; i < 3; i++) { mn[i] = Math.min(mn[i], p[i]); mx[i] = Math.max(mx[i], p[i]); } }
    return { min: mn, max: mx };
  }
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

function buildVoxelGeometry(THREE, grid, vs) {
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
      const jit = 1 + (hash3(x, y, z) - 0.5) * 0.09;
      tmp.setHex(cell.c);
      const aos = [];
      for (const [su, sv] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
        const px = cx + F.u[0] * su * 0.5 + F.v[0] * sv * 0.5;
        const py = cy + F.u[1] * su * 0.5 + F.v[1] * sv * 0.5;
        const pz = cz + F.u[2] * su * 0.5 + F.v[2] * sv * 0.5;
        out.pos.push(px * vs, py * vs, pz * vs);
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
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nrm, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
    g.setIndex(b.idx);
    g.computeBoundingBox(); g.computeBoundingSphere();
    g.userData.shared = true;
    return g;
  };
  return { solid: solid.idx.length ? mk(solid) : null, glow: glow.idx.length ? mk(glow) : null };
}

// 材質快取：每個 THREE 實例一份共用材質
const matCache = new WeakMap();
function mats(THREE) {
  let m = matCache.get(THREE);
  if (!m) {
    const solid = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.12, flatShading: true }); solid.userData.shared = true;
    const glow = new THREE.MeshBasicMaterial({ vertexColors: true }); glow.userData.shared = true;
    m = { solid, glow }; matCache.set(THREE, m);
  }
  return m;
}
function gridToGroup(THREE, grid) {
  const r = buildVoxelGeometry(THREE, grid, VS);
  const M = mats(THREE);
  const g = new THREE.Group();
  if (r.solid) { const m = new THREE.Mesh(r.solid, M.solid); m.castShadow = true; m.receiveShadow = true; g.add(m); }
  if (r.glow) { const m = new THREE.Mesh(r.glow, M.glow); g.add(m); }
  return g;
}

// ---------------------------------------------------------------- 造型工具
const P = {
  // 軍事通用
  od: 0x5c6a36, odL: 0x74844a, odD: 0x424d26,
  fg: 0x2f4a38, fgL: 0x3f6149, fgD: 0x213527,            // 狙擊森林綠
  dk: 0x3a4149, dkL: 0x525b65, dkD: 0x262b31,
  st: 0x6d7680, stL: 0x8b949e, stD: 0x4f5760,
  conc: 0x8f9194, concL: 0xa8aaad, concD: 0x6c6e72,
  stone: 0xb4bac2, stoneL: 0xcdd2d8, stoneD: 0x8d949d,
  br: 0xd9a93e, brL: 0xf2cc62, brD: 0x9c7622,
  hz: 0xe2b321, hzK: 0x1d2024,
  blk: 0x121519, vent: 0x1f252c,
  gun: 0x2b3138, gunL: 0x454d57,
  red: 0xe03a2f, redL: 0xff6a5a, redD: 0x8e1f18,
  cy: 0x35d8ff, cyL: 0xa6f2ff, bl: 0x2c6f9c, blD: 0x1f4f72,
  white: 0xeef2f5,
  // 狙擊
  lensR: 0xff3b30, scope: 0x0f172a,
  pur: 0xa855f7, purL: 0xd8b4fe, purD: 0x6b21a8,
  mag: 0xf43f5e,
  // 噴火
  tank: 0xd32f2f, tankL: 0xef5350, tankD: 0x8e1b1b,
  org: 0xf97316, orgL: 0xfb923c, flame: 0xfbbf24, flameW: 0xfef08a,
  soot: 0x292524, sootL: 0x44403c,
  lava: 0xff5a1f, lavaD: 0xb91c1c,
  blue: 0x3b82f6, blueL: 0x93c5fd, blueW: 0xe0f2fe, blueD: 0x1d4ed8,
  oil: 0x3b3326, oilL: 0x5a4d36, drum: 0xb45309, drumD: 0x7c3a06,
  // 天空砲
  sky: 0x0284c7, skyL: 0x38bdf8, skyD: 0x075985,
  navy: 0x1e3a8a, navyL: 0x2563eb, navyD: 0x172554,
  acid: 0xa3e635, acidL: 0xd9f99d, acidD: 0x4d7c0f, acidP: 0x7e22ce,
  crate: 0x8a6a3c, crateL: 0xa98450, crateD: 0x5e4726,
};
const hzc = (i) => (((Math.floor(i / 2)) & 1) ? P.hzK : P.hz);
const pick = (c, ...a) => (typeof c === 'function' ? c(...a) : c);
const chamfer = (x, z, x0, x1, z0, z1, cut) => {
  const dx = Math.min(x - x0, x1 - x), dz = Math.min(z - z0, z1 - z);
  return dx + dz < cut;
};
function chamBox(g, x0, y0, z0, x1, y1, z1, cut, colFn) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    if (cut && chamfer(x, z, x0, x1, z0, z1, cut)) continue;
    const c = pick(colFn, x, y, z);
    if (c != null) g.set(x, y, z, c);
  }
}
function discY(g, cx, cz, y0, y1, R, colFn) {
  for (let y = y0; y <= y1; y++) for (let x = Math.floor(cx - R - 1); x <= Math.ceil(cx + R + 1); x++) for (let z = Math.floor(cz - R - 1); z <= Math.ceil(cz + R + 1); z++) {
    const r = Math.hypot(x + 0.5 - cx, z + 0.5 - cz);
    if (r > R) continue;
    const c = pick(colFn, x, y, z, r, R);
    if (c != null) g.set(x, y, z, c);
  }
}
function cylY(g, cx, cz, y0, y1, R, colFn) { discY(g, cx, cz, y0, y1, R, colFn); }
function cylZ(g, cx, cy, z0, z1, R, colFn) {
  for (let z = z0; z <= z1; z++) for (let x = Math.floor(cx - R - 1); x <= Math.ceil(cx + R + 1); x++) for (let y = Math.floor(cy - R - 1); y <= Math.ceil(cy + R + 1); y++) {
    const r = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
    if (r > R) continue;
    const c = pick(colFn, x, y, z, r, R);
    if (c != null) g.set(x, y, z, c);
  }
}
function cylX(g, cy, cz, x0, x1, R, colFn) {
  for (let x = x0; x <= x1; x++) for (let y = Math.floor(cy - R - 1); y <= Math.ceil(cy + R + 1); y++) for (let z = Math.floor(cz - R - 1); z <= Math.ceil(cz + R + 1); z++) {
    const r = Math.hypot(y + 0.5 - cy, z + 0.5 - cz);
    if (r > R) continue;
    const c = pick(colFn, x, y, z, r, R);
    if (c != null) g.set(x, y, z, c);
  }
}
// 八角形水平切面柱（軸 y）
function octY(g, cx, cz, y0, y1, R, colFn, cut = 0.42) {
  for (let y = y0; y <= y1; y++) for (let x = Math.floor(cx - R - 1); x <= Math.ceil(cx + R + 1); x++) for (let z = Math.floor(cz - R - 1); z <= Math.ceil(cz + R + 1); z++) {
    const dx = Math.abs(x + 0.5 - cx), dz = Math.abs(z + 0.5 - cz);
    if (Math.max(dx, dz) > R || dx + dz > R * (2 - cut)) continue;
    const c = pick(colFn, x, y, z, Math.max(dx, dz), R);
    if (c != null) g.set(x, y, z, c);
  }
}
// 方管砲身（軸 z）：外半寬 hw、切角
function sqTubeZ(g, cx, cy, z0, z1, hw, hh, cut, colFn) {
  for (let z = z0; z <= z1; z++) for (let x = Math.floor(cx - hw - 1); x <= Math.ceil(cx + hw + 1); x++) for (let y = Math.floor(cy - hh - 1); y <= Math.ceil(cy + hh + 1); y++) {
    const dx = Math.abs(x + 0.5 - cx), dy = Math.abs(y + 0.5 - cy);
    if (dx > hw || dy > hh) continue;
    if (cut && dx > hw - cut && dy > hh - cut) continue;
    const c = pick(colFn, x, y, z, dx, dy);
    if (c != null) g.set(x, y, z, c);
  }
}
// 砲口內膛（+z 正面塗黑）
function boreFront(g, cx, cy, z, hw, hh, col = P.blk) {
  for (let x = Math.floor(cx - hw - 1); x <= Math.ceil(cx + hw + 1); x++) for (let y = Math.floor(cy - hh - 1); y <= Math.ceil(cy + hh + 1); y++) {
    if (Math.abs(x + 0.5 - cx) > hw || Math.abs(y + 0.5 - cy) > hh) continue;
    g.set(x, y, z, col);
  }
}
// 斜管：從 (x, y0, z0) 起，沿 +z 每 step 格上升 1 格（或下降），截面為方管
function slopeTube(g, cx, y0, z0, len, slope, hw, hh, colFn, cut = 0) {
  for (let i = 0; i < len; i++) {
    const z = z0 + i, cy = y0 + slope * i;
    for (let x = Math.floor(cx - hw - 1); x <= Math.ceil(cx + hw + 1); x++) for (let y = Math.floor(cy - hh - 1); y <= Math.ceil(cy + hh + 2); y++) {
      const dx = Math.abs(x + 0.5 - cx), dy = Math.abs(y + 0.5 - cy);
      if (dx > hw || dy > hh + 0.5 * Math.abs(slope)) continue;
      if (cut && dx > hw - cut && dy > hh - cut) continue;
      const c = pick(colFn, x, y, z, dx, dy, i);
      if (c != null) g.set(x, y, z, c);
    }
  }
}
// 三角／菱形柱（軸 y）：|dx|/a + |dz|/b <= 1
function diamondY(g, cx, cz, y0, y1, a, b, colFn) {
  for (let y = y0; y <= y1; y++) for (let x = Math.floor(cx - a - 1); x <= Math.ceil(cx + a + 1); x++) for (let z = Math.floor(cz - b - 1); z <= Math.ceil(cz + b + 1); z++) {
    const dx = Math.abs(x + 0.5 - cx), dz = Math.abs(z + 0.5 - cz);
    if (dx / a + dz / b > 1) continue;
    const c = pick(colFn, x, y, z, dx, dz);
    if (c != null) g.set(x, y, z, c);
  }
}

// ================================================================ 共用底座零件
// 石磚基座（切角方）
function stonePad(g, half, y0, y1, cut, edge = P.stoneD) {
  chamBox(g, -half, y0, -half, half - 1, y1, half - 1, cut, (x, y, z) => {
    const e = x <= -half + 1 || x >= half - 2 || z <= -half + 1 || z >= half - 2;
    const brick = ((Math.floor((x + half) / 3) + Math.floor((z + half) / 3) + y) & 1) ? P.stone : P.stoneL;
    return e ? edge : brick;
  });
}
function cornerPosts(g, half, y0, y1, col = P.dk, cap = P.br, w = 3) {
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const xa = sx < 0 ? -half : half - w, za = sz < 0 ? -half : half - w;
    g.box(xa, y0, za, xa + w - 1, y1, za + w - 1, col);
    g.box(xa, y1, za, xa + w - 1, y1, za + w - 1, P.dkL);
    g.set(xa + (w >> 1), y1 + 1, za + (w >> 1), cap);
  }
}
function ring8(g, half, y, col) { // 裝甲底座轉盤
  chamBox(g, -half, y, -half, half - 1, y, half - 1, 2, col);
}
function turretRing(g, R, col = P.dk, top = P.dkL) {
  discY(g, 0, 0, 0, 1, R, (x, y, z, r) => r > R - 1.2 ? P.dkD : (y === 1 ? top : col));
}

// ================================================================ 🎯 狙擊雷射塔
// ---------------------------------------------------------------- 初始：重裝狙擊砲台（森林綠裝甲座＋長管雷射狙擊砲＋頂部光學瞄準鏡＋紅鏡片）
function sniperBase() {
  const g = new VoxelGrid();
  chamBox(g, -16, 0, -16, 15, 0, 15, 3, P.dkD);
  stonePad(g, 15, 1, 3, 2);
  cornerPosts(g, 16, 0, 5, P.dk, P.fg);
  // 森林綠裝甲塔身
  chamBox(g, -11, 4, -11, 10, 10, 10, 3, (x, y, z) => {
    const e = x <= -10 || x >= 9 || z <= -10 || z >= 9;
    if (y === 7) return P.fgD;
    return e ? P.fgD : (((x + z) & 3) === 0 ? P.fgL : P.fg);
  });
  // 正面觀察縫
  g.box(-4, 8, 10, 3, 9, 10, P.blk);
  chamBox(g, -12, 11, -12, 11, 11, 11, 3, P.dk);
  discY(g, 0, 0, 12, 13, 9.5, (x, y, z, r) => r > 8.3 ? P.stD : (y === 13 ? P.dkL : P.dk));
  return g;
}
const SN_CY = 7;
function sniperHead() {
  const g = new VoxelGrid();
  turretRing(g, 8.2);
  // 修長砲塔本體（前後長）
  chamBox(g, -6, 2, -11, 5, 11, 7, 1, (x, y, z) => y === 11 ? P.fgL : (y === 2 ? P.fgD : P.fg));
  // 側裝甲板＋鉚釘
  for (const s of [-1, 1]) {
    const x = s < 0 ? -7 : 6;
    g.box(x, 4, -9, x, 9, 5, P.fgD);
    for (const z of [-8, -3, 2]) g.set(x, 8, z, P.stL);
  }
  // 後方槍托配重（紅）
  g.box(-4, 4, -14, 3, 9, -12, P.redD);
  g.box(-3, 5, -15, 2, 8, -15, P.red);
  // 頂部光學瞄準鏡（長筒＋前端藍鏡片）
  sqTubeZ(g, 0, 14, -8, 5, 2.6, 2.4, 1, (x, y, z) => (z === -8 || z === 5) ? P.scope : P.gun);
  g.box(-1, 11, -4, 0, 12, -2, P.gunL); // 鏡架
  boreFront(g, 0, 14, 5, 1.6, 1.4, P.cy);
  // 鏡筒調節旋鈕
  g.box(2, 13, -3, 3, 15, -2, P.gunL);
  return g;
}
function sniperBarrels() {
  const g = new VoxelGrid();
  const cy = SN_CY;
  sqTubeZ(g, 0, cy, 7, 11, 3.4, 3.2, 1, () => P.fgD);
  cylZ(g, 0, cy, 12, 34, 2.1, (x, y, z, r) => (y + 0.5 > cy + 1 && r < 1.6) ? P.gunL : P.gun);
  // 砲箍
  for (const z of [18, 26]) cylZ(g, 0, cy, z, z + 1, 2.6, () => P.stD);
  // 砲口制退器＋紅色雷射鏡片
  sqTubeZ(g, 0, cy, 35, 38, 3.2, 3.0, 1, (x, y, z) => z === 35 ? P.blk : P.gun);
  for (const y of [Math.floor(cy - 3), Math.ceil(cy + 2)]) { g.clear(-1, y, 36, 0, y, 37); }
  boreFront(g, 0, cy, 38, 1.6, 1.4, [P.lensR, true]);
  return g;
}

// ---------------------------------------------------------------- A 貫穿死光：超長電磁軌道砲（雙軌＋聚焦線圈環）＋低趴寬體軌道砲車
function sniperABase() {
  const g = new VoxelGrid();
  // 寬體履帶式砲車底盤
  chamBox(g, -22, 0, -17, 21, 0, 16, 3, P.dkD);
  for (const s of [-1, 1]) {
    const xa = s < 0 ? -22 : 16, xb = s < 0 ? -17 : 21;
    chamBox(g, xa, 1, -16, xb, 5, 15, 1, (x, y, z) => ((z + 16) % 3 === 0) ? P.blk : P.dk);
    for (const z of [-13, -6, 1, 8]) cylX(g, 3, z + 0.5, xa, xb, 2.2, (x) => (x === xa || x === xb) ? P.stD : P.dkL);
  }
  chamBox(g, -16, 1, -15, 15, 5, 14, 2, (x, y, z) => y === 5 ? P.blD : (((x + z) & 3) === 0 ? P.st : P.stD));
  // 側面電容組（青色能量條）
  for (const s of [-1, 1]) {
    const x = s < 0 ? -16 : 15;
    for (const z of [-10, -3, 4, 10]) g.box(x, 2, z, x, 4, z + 1, [P.cy, true]);
  }
  chamBox(g, -13, 6, -12, 12, 7, 11, 2, P.dk);
  discY(g, 0, 0, 8, 9, 10, (x, y, z, r) => r > 8.8 ? P.cy : (y === 9 ? P.dkL : P.dk));
  return g;
}
const SA_CY = 8;
function sniperAHead() {
  const g = new VoxelGrid();
  turretRing(g, 9, P.dk, P.bl);
  // 長形砲架：後段能量艙
  chamBox(g, -8, 2, -16, 7, 12, 4, 2, (x, y, z) => y === 12 ? P.blD : (y <= 3 ? P.dkD : P.dk));
  // 兩側電容鰭
  for (const s of [-1, 1]) {
    const xa = s < 0 ? -11 : 8, xb = s < 0 ? -9 : 10;
    chamBox(g, xa, 3, -15, xb, 10, 0, 0, P.blD);
    g.box(s < 0 ? xa : xb, 5, -13, s < 0 ? xa : xb, 8, -2, [P.cy, true]);
  }
  // 頂部散熱片
  for (let z = -14; z <= -2; z += 3) g.box(-5, 13, z, 4, 14, z + 1, P.stD);
  // 後端電纜接頭
  g.box(-3, 4, -19, 2, 9, -17, P.dkD);
  g.box(-2, 5, -20, 1, 8, -20, [P.cyL, true]);
  return g;
}
function sniperABarrels() {
  const g = new VoxelGrid();
  const cy = SA_CY;
  // 中央聚焦砲芯
  cylZ(g, 0, cy, 2, 50, 1.6, (x, y, z) => [P.cy, true]);
  // 上下雙電磁軌道
  for (const s of [-1, 1]) {
    sqTubeZ(g, 0, cy + s * 4.2, 3, 52, 2.4, 1.2, 0, (x, y, z) => (Math.abs(y + 0.5 - (cy + s * 4.2)) < 0.6 && Math.abs(x + 0.5) < 1.2) ? [P.cyL, true] : P.stD);
  }
  // 聚焦線圈環 ×5
  for (const z of [6, 15, 24, 33, 42]) {
    for (let x = -5; x <= 4; x++) for (let y = Math.floor(cy - 7); y <= Math.ceil(cy + 7); y++) {
      const dx = Math.abs(x + 0.5), dy = Math.abs(y + 0.5 - cy);
      if (dx > 5 || dy > 7) continue;
      if (dx > 3.5 && dy > 5.5) continue;
      if (dx < 3 && dy < 5.2 && !(dy > 3 && dy < 3.6)) continue;
      for (let zz = z; zz <= z + 1; zz++) g.set(x, y, zz, (dx > 4 || dy > 6) ? P.blD : P.bl);
    }
    g.box(-5, Math.floor(cy) - 1, z, -5, Math.ceil(cy), z + 1, [P.cyL, true]);
    g.box(4, Math.floor(cy) - 1, z, 4, Math.ceil(cy), z + 1, [P.cyL, true]);
  }
  // 砲口聚焦器
  sqTubeZ(g, 0, cy, 52, 54, 3.4, 6.2, 1.5, (x, y, z) => z === 54 ? P.blD : P.bl);
  boreFront(g, 0, cy, 54, 1.6, 1.4, [P.cyL, true]);
  return g;
}

// ---------------------------------------------------------------- B 獵王狙擊：雙管獵殺狙擊砲＋巨型瞄準鏡＋偽裝網迷彩碉堡
function sniperBBase() {
  const g = new VoxelGrid();
  octY(g, 0, 0, 0, 0, 18, P.dkD);
  octY(g, 0, 0, 1, 4, 17, (x, y, z) => {
    const n = hash3(Math.floor(x / 3), y, Math.floor(z / 3));
    return n < 0.33 ? P.odD : n < 0.66 ? P.od : P.fg;
  });
  // 沙包堆（前方兩側）
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    const x = s * (10 + i * 0) ;
    g.box(s < 0 ? -17 : 13, 5, 6 + i * 0 - 0, s < 0 ? -13 : 16, 6, 12, (i & 1) ? 0xa8936a : 0xbfa87c);
  }
  octY(g, 0, 0, 5, 9, 13, (x, y, z, d, R) => {
    if (d > R - 1.2) return P.odD;
    const n = hash3(Math.floor(x / 2), Math.floor(y / 2), Math.floor(z / 2));
    return n < 0.3 ? P.odL : n < 0.65 ? P.od : P.fg;
  });
  g.box(-4, 6, 12, 3, 7, 12, P.blk); // 射擊口
  octY(g, 0, 0, 10, 10, 14, P.dk);
  discY(g, 0, 0, 11, 12, 9, (x, y, z, r) => r > 7.8 ? P.mag : (y === 12 ? P.dkL : P.dk));
  return g;
}
const SB_CY = 7;
function sniperBHead() {
  const g = new VoxelGrid();
  turretRing(g, 8);
  // 寬扁雙管機匣
  chamBox(g, -8, 2, -10, 7, 10, 6, 2, (x, y, z) => y === 10 ? P.odL : (y <= 3 ? P.odD : P.od));
  for (const s of [-1, 1]) {
    const x = s < 0 ? -9 : 8;
    g.box(x, 4, -8, x, 8, 4, P.odD);
    g.set(x, 7, -6, P.mag); g.set(x, 7, 2, P.mag);
  }
  // 後方雙槍托
  for (const s of [-1, 1]) g.box(s < 0 ? -7 : 3, 3, -14, s < 0 ? -4 : 6, 8, -11, P.crateD);
  // 巨型瞄準鏡：粗筒＋大紅物鏡
  cylZ(g, 0, 14, -8, 7, 4.2, (x, y, z, r) => (z === -8 || z === 7) ? P.blk : (r > 3.4 ? P.gun : P.gunL));
  cylZ(g, 0, 14, 7, 8, 4.6, (x, y, z, r) => r > 3.2 ? P.blk : [P.mag, true]);
  cylZ(g, 0, 14, -9, -9, 3.4, (x, y, z, r) => r > 2.4 ? P.blk : P.cy);
  g.box(-3, 10, -3, 2, 11, 0, P.gunL);
  // 倍率旋鈕
  cylY(g, 0, -2, 18, 19, 1.8, P.gunL);
  return g;
}
function sniperBBarrels() {
  const g = new VoxelGrid();
  const cy = SB_CY;
  for (const s of [-1, 1]) {
    const cx = s * 3.5;
    sqTubeZ(g, cx, cy, 6, 9, 2.6, 2.6, 1, () => P.odD);
    cylZ(g, cx, cy, 10, 32, 1.9, (x, y, z, r) => (y + 0.5 > cy + 0.8) ? P.gunL : P.gun);
    sqTubeZ(g, cx, cy, 33, 36, 2.6, 2.4, 1, (x, y, z) => z === 33 ? P.mag : P.gun);
    boreFront(g, cx, cy, 36, 1.2, 1.1, [P.lensR, true]);
  }
  // 雙管連接橋
  g.box(-2, Math.floor(cy) - 1, 14, 1, Math.ceil(cy), 16, P.stD);
  g.box(-2, Math.floor(cy) - 1, 26, 1, Math.ceil(cy), 28, P.stD);
  return g;
}

// ---------------------------------------------------------------- C 棱鏡灼燒：三角楔形折射砲塔＋紫色三稜鏡聚焦頭＋升溫散熱鰭
function sniperCBase() {
  const g = new VoxelGrid();
  // 三角楔形基座：前尖後寬
  for (let y = 0; y <= 9; y++) {
    const hw = y <= 2 ? 17 : y <= 6 ? 15 : 12;
    const zf = y <= 2 ? 17 : y <= 6 ? 14 : 10, zb = y <= 2 ? -16 : y <= 6 ? -15 : -12;
    for (let z = zb; z <= zf; z++) {
      const t = (z - zb) / (zf - zb);
      const w = hw * (1 - 0.78 * t);
      for (let x = Math.floor(-w); x <= Math.ceil(w) - 1; x++) {
        let c;
        if (y === 0) c = P.dkD;
        else if (y <= 2) c = ((x + z) & 1) ? P.stone : P.stoneL;
        else if (y === 6) c = P.purD;
        else c = (Math.abs(x) > w - 1.2) ? P.dkD : P.dk;
        g.set(x, y, z, c);
      }
    }
  }
  // 兩側紫色能量導槽
  for (const s of [-1, 1]) for (let z = -12; z <= 2; z++) g.set(s * (14 - Math.floor((z + 12) * 0.4)) * 1, 5, z, [P.pur, true]);
  discY(g, 0, -2, 10, 11, 8.5, (x, y, z, r) => r > 7.3 ? P.pur : (y === 11 ? P.dkL : P.dk));
  return g;
}
const SC_CY = 7.5;
function sniperCHead() {
  const g = new VoxelGrid();
  turretRing(g, 7.6, P.dk, P.purD);
  // 楔形機匣
  for (let y = 2; y <= 11; y++) for (let z = -12; z <= 6; z++) {
    const t = (z + 12) / 18;
    const w = 8 - 3.5 * t - (y >= 10 ? 1.5 : 0);
    for (let x = Math.floor(-w); x <= Math.ceil(w) - 1; x++) g.set(x, y, z, y === 11 ? P.stL : (Math.abs(x) > w - 1 ? P.dkD : P.st));
  }
  // 背面升溫散熱鰭（直立）
  for (const x of [-6, -3, 0, 3]) g.box(x, 6, -16, x + 1, 13, -12, (x & 1) ? P.purD : P.dkD);
  for (const x of [-6, -3, 0, 3]) g.box(x, 13, -16, x + 1, 13, -13, [P.pur, true]);
  // 頂部紫色能量槽
  g.box(-1, 12, -10, 0, 12, 3, [P.purL, true]);
  return g;
}
function sniperCBarrels() {
  const g = new VoxelGrid();
  const cy = SC_CY;
  sqTubeZ(g, 0, cy, 4, 15, 3.0, 3.0, 1, (x, y, z) => (z % 6 === 0) ? P.purD : P.gun);
  // 三角柱三稜鏡：三角截面沿 z 延伸，前端收成尖端；深紫外框＋發光紫芯
  const z0 = 16, z1 = 32;
  for (let z = z0; z <= z1; z++) {
    const k = z - z0;
    const a = k <= 10 ? 6.2 : Math.max(1.2, 6.2 - (k - 10) * 0.95); // 外接尺寸
    for (let x = Math.floor(-a - 1); x <= Math.ceil(a + 1); x++) for (let y = Math.floor(cy - a - 2); y <= Math.ceil(cy + a + 2); y++) {
      const dx = Math.abs(x + 0.5), yy = y + 0.5 - cy;
      // 正三角形：頂點朝上，上頂點 +0.95a，底邊 -0.6a
      if (yy > a * 0.95 || yy < -a * 0.6) continue;
      const halfW = a * 0.9 * (a * 0.95 - yy) / (a * 1.55);
      if (dx > halfW + 0.3) continue;
      const innerHalf = Math.max(0, halfW - 1.3);
      const edge = dx > innerHalf || yy > a * 0.95 - 1.4 || yy < -a * 0.6 + 1.2 || k <= 1 || (k >= 11 && a < 3);
      let c = edge ? P.purD : [P.purL, true];
      if (!edge && (k === 5 || k === 6)) c = [0xf3e8ff, true];
      if (edge && (x + 0.5) < -halfW + 1.2 && yy > -a * 0.2) c = P.pur; // 左側面亮一階
      g.set(x, y, z, c);
    }
  }
  // 稜鏡金屬三角夾框（後端）
  for (const z of [16, 17]) for (let x = -8; x <= 7; x++) for (let y = Math.floor(cy - 6); y <= Math.ceil(cy + 8); y++) {
    const dx = Math.abs(x + 0.5), yy = y + 0.5 - cy;
    const a = 7.4;
    if (yy > a * 0.95 || yy < -a * 0.6) continue;
    const halfW = a * 0.9 * (a * 0.95 - yy) / (a * 1.55);
    if (dx > halfW + 0.3) continue;
    const inner = yy < a * 0.95 - 1.5 && yy > -a * 0.6 + 1.3 && dx < halfW - 1.4;
    if (!inner) g.set(x, y, z, P.stD);
  }
  return g;
}

// ---------------------------------------------------------------- D 衛星定位塔：高聳通訊塔身＋旋轉衛星碟＋紅色雷射標定砲
function sniperDBase() {
  const g = new VoxelGrid();
  octY(g, 0, 0, 0, 0, 16, P.dkD);
  octY(g, 0, 0, 1, 3, 15, (x, y, z) => ((Math.floor(x / 3) + Math.floor(z / 3)) & 1) ? P.conc : P.concL);
  // 高塔身（分段）
  octY(g, 0, 0, 4, 20, 9, (x, y, z, d, R) => {
    if (y === 9 || y === 15) return P.redD;
    if (d > R - 1.2) return P.stD;
    return ((Math.floor(x / 2) + Math.floor(z / 2)) & 1) ? P.st : P.stL;
  });
  // 塔身側面爬梯
  for (let y = 4; y <= 19; y++) { g.set(0, y, 9, P.dkL); if (y % 2 === 0) { g.set(-1, y, 9, P.stL); g.set(1, y, 9, P.stL); } }
  // 四支斜撐
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (let i = 0; i < 8; i++) {
    const r = 14 - i * 0.7;
    g.box(Math.round(sx * r) - 1, 3 + i, Math.round(sz * r) - 1, Math.round(sx * r), 4 + i, Math.round(sz * r), P.dk);
  }
  // 觀測平台
  octY(g, 0, 0, 21, 22, 11.5, (x, y, z, d, R) => d > R - 1.2 ? hzc(x + z) : P.dk);
  discY(g, 0, 0, 23, 24, 8.5, (x, y, z, r) => r > 7.3 ? P.red : (y === 24 ? P.dkL : P.dk));
  return g;
}
const SD_CY = 7;
function sniperDHead() {
  const g = new VoxelGrid();
  turretRing(g, 7.6, P.dk, P.redD);
  // 標定儀機匣
  chamBox(g, -6, 2, -8, 5, 10, 6, 1, (x, y, z) => y === 10 ? P.stL : P.st);
  for (const s of [-1, 1]) g.box(s < 0 ? -7 : 6, 4, -6, s < 0 ? -7 : 6, 8, 4, P.dk);
  // 衛星通訊桅杆＋碟型天線（朝上後方）
  g.box(-1, 10, -6, 0, 20, -5, P.stD);
  for (let x = -7; x <= 6; x++) for (let y = 15; y <= 28; y++) {
    const dx = x + 0.5, dy = y - 21.5;
    const r = Math.hypot(dx, dy);
    if (r > 7) continue;
    for (let z = -9; z <= -8; z++) g.set(x, y, z + (r < 4 ? -1 : 0), r > 6 ? P.dk : (z === -9 ? P.white : P.stoneL));
  }
  g.box(-1, 21, -12, 0, 22, -10, P.red); // 饋源
  g.box(-1, 21, -13, 0, 22, -13, [P.redL, true]);
  // 頂端紅色信標
  g.box(-1, 21, -5, 0, 22, -4, [P.red, true]);
  return g;
}
function sniperDBarrels() {
  const g = new VoxelGrid();
  const cy = SD_CY;
  sqTubeZ(g, 0, cy, 5, 9, 3.2, 3.0, 1, () => P.dk);
  sqTubeZ(g, 0, cy, 10, 28, 2.2, 2.2, 0.8, (x, y, z) => (y + 0.5 > cy + 1) ? P.stL : P.st);
  for (const z of [14, 20, 26]) sqTubeZ(g, 0, cy, z, z, 2.8, 2.8, 1, () => P.red);
  sqTubeZ(g, 0, cy, 29, 31, 3.0, 3.0, 1, () => P.dkD);
  boreFront(g, 0, cy, 31, 1.5, 1.5, [P.redL, true]);
  // 下方雷射測距儀
  sqTubeZ(g, 0, cy - 4, 8, 18, 1.4, 1.2, 0, () => P.dk);
  boreFront(g, 0, cy - 4, 18, 0.8, 0.7, [P.red, true]);
  return g;
}

// ================================================================ 🔥 噴火槍
// 直立燃料罐（軸 y）
function fuelTankY(g, cx, cz, y0, y1, R, col, colL, colD, band = null) {
  cylY(g, cx, cz, y0, y1, R, (x, y, z, r) => {
    if (y === y0 || y === y1) return colD;
    if (band != null && (y === band || y === band + 1)) return P.hz;
    const dx = x + 0.5 - cx, dz = z + 0.5 - cz;
    if (dx + dz < -R * 0.55) return colL;
    if (dx + dz > R * 0.75) return colD;
    return col;
  });
}
// 臥式燃料罐（軸 x）
function fuelTankX(g, cy, cz, x0, x1, R, col, colL, colD) {
  cylX(g, cy, cz, x0, x1, R, (x, y, z, r) => {
    if (x === x0 || x === x1) return colD;
    if (y + 0.5 > cy + R * 0.45) return colL;
    if (y + 0.5 < cy - R * 0.55) return colD;
    return col;
  });
}

// ---------------------------------------------------------------- 初始：裝甲噴火座＋背後雙紅色燃料罐＋寬口噴火嘴＋耐熱護盾
function flameBase() {
  const g = new VoxelGrid();
  chamBox(g, -16, 0, -16, 15, 0, 15, 3, P.dkD);
  stonePad(g, 15, 1, 3, 2);
  cornerPosts(g, 16, 0, 5, P.dk, P.org);
  chamBox(g, -11, 4, -11, 10, 9, 10, 2, (x, y, z) => {
    const e = x <= -10 || x >= 9 || z <= -10 || z >= 9;
    if (y === 6) return P.sootL;
    return e ? P.dkD : (((x + y) & 3) === 0 ? P.st : P.stD);
  });
  chamBox(g, -12, 10, -12, 11, 10, 11, 2, P.dk);
  discY(g, 0, 0, 11, 12, 9, (x, y, z, r) => r > 7.8 ? P.brD : (y === 12 ? P.dkL : P.dk));
  return g;
}
const FL_CY = 6.5;
function flameHead() {
  const g = new VoxelGrid();
  turretRing(g, 8);
  // 機體
  chamBox(g, -7, 2, -7, 6, 9, 6, 1, (x, y, z) => y === 9 ? P.sootL : P.soot);
  // 背後雙紅色燃料罐
  for (const s of [-1, 1]) {
    fuelTankY(g, s * 5.5, -9.5, 2, 15, 4.2, P.tank, P.tankL, P.tankD, 8);
    g.box(s * 5.5 - 1, 16, -10, s * 5.5, 17, -9, P.br); // 閥門
  }
  // 連接燃料管
  for (const s of [-1, 1]) g.box(s < 0 ? -6 : 4, 4, -7, s < 0 ? -4 : 5, 5, -6, P.brD);
  g.box(-6, 10, -6, 5, 11, -3, P.dkL);
  return g;
}
function flameBarrels() {
  const g = new VoxelGrid();
  const cy = FL_CY;
  sqTubeZ(g, 0, cy, 5, 19, 3.4, 3.0, 1, (x, y, z) => (y + 0.5 > cy + 1.6) ? P.sootL : P.soot);
  // 耐熱護盾（噴嘴後方兩側斜板）
  for (const s of [-1, 1]) {
    const xa = s < 0 ? -8 : 5, xb = s < 0 ? -6 : 7;
    g.box(xa, Math.floor(cy) - 4, 12, xb, Math.ceil(cy) + 4, 14, P.stD);
    g.box(xa, Math.ceil(cy) + 4, 12, xb, Math.ceil(cy) + 4, 14, P.org);
  }
  // 寬口噴火嘴（外擴喇叭口）
  for (let z = 20; z <= 24; z++) {
    const k = z - 20, hw = 4.2 + k * 0.6, hh = 3.4 + k * 0.35;
    sqTubeZ(g, 0, cy, z, z, hw, hh, 1, (x, y, zz, dx, dy) => (dx > hw - 1.1 || dy > hh - 1.1) ? (z === 24 ? P.orgL : P.org) : P.soot);
  }
  boreFront(g, 0, cy, 24, 3.8, 2.6, [P.flame, true]);
  // 點火器（噴嘴上方小火苗）
  g.box(-1, Math.ceil(cy) + 4, 19, 0, Math.ceil(cy) + 5, 21, P.dkL);
  g.box(-1, Math.ceil(cy) + 6, 20, 0, Math.ceil(cy) + 7, 21, [P.flameW, true]);
  return g;
}

// ---------------------------------------------------------------- A 爆燃推力：雙渦輪噴射引擎＋後燃進氣口（熱浪擊退）
function flameABase() {
  const g = new VoxelGrid();
  chamBox(g, -21, 0, -17, 20, 0, 16, 3, P.dkD);
  chamBox(g, -20, 1, -16, 19, 4, 15, 2, (x, y, z) => {
    const e = x <= -19 || x >= 18 || z <= -15 || z >= 14;
    if (e && y === 3) return hzc(x + z);
    return e ? P.dk : (((x + z) & 3) === 0 ? P.stD : P.st);
  });
  // 四角推力支架（外伸）
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    g.box(sx < 0 ? -23 : 20, 0, sz < 0 ? -18 : 15, sx < 0 ? -20 : 22, 2, sz < 0 ? -15 : 17, P.dkL);
  }
  chamBox(g, -15, 5, -12, 14, 6, 11, 2, P.dkD);
  discY(g, 0, 0, 7, 8, 11, (x, y, z, r) => r > 9.8 ? P.org : (y === 8 ? P.dkL : P.dk));
  return g;
}
const FA_CY = 8;
function flameAHead() {
  const g = new VoxelGrid();
  turretRing(g, 9.5);
  // 中央燃料艙
  chamBox(g, -4, 2, -12, 3, 12, 2, 1, (x, y, z) => y === 12 ? P.tankL : P.tank);
  g.box(-3, 13, -10, 2, 14, -6, P.tankD);
  g.box(-1, 15, -9, 0, 16, -8, P.br);
  // 後端燃料管匯流
  g.box(-9, 4, -13, 8, 6, -11, P.brD);
  return g;
}
function flameABarrels() {
  const g = new VoxelGrid();
  const cy = FA_CY;
  for (const s of [-1, 1]) {
    const cx = s * 7.5;
    // 引擎本體
    cylZ(g, cx, cy, -8, 16, 5.2, (x, y, z, r) => {
      if (r > 4.3) return (z % 7 === 0) ? P.dkD : P.stD;
      if (y + 0.5 > cy + 2.5) return P.stL;
      return P.st;
    });
    // 後燃進氣口（後方）
    cylZ(g, cx, cy, -11, -9, 5.8, (x, y, z, r) => r > 4.6 ? P.dkD : P.blk);
    cylZ(g, cx, cy, -11, -11, 3.2, () => P.sootL);
    // 引擎橘色識別環
    cylZ(g, cx, cy, 2, 3, 5.5, () => P.org);
    // 噴嘴（收束再外擴）
    cylZ(g, cx, cy, 17, 20, 4.6, (x, y, z, r) => r > 3.6 ? P.dkD : P.soot);
    cylZ(g, cx, cy, 21, 23, 5.4, (x, y, z, r) => r > 4.3 ? P.orgL : P.soot);
    cylZ(g, cx, cy, 23, 23, 4.0, () => [P.flame, true]);
    // 渦輪葉片（進氣口內）
    for (let a = 0; a < 4; a++) { }
  }
  // 引擎間連接架
  g.box(-4, Math.floor(cy) - 1, -4, 3, Math.ceil(cy) + 1, 4, P.dk);
  g.box(-4, Math.ceil(cy) + 2, -2, 3, Math.ceil(cy) + 2, 2, P.org);
  return g;
}

// ---------------------------------------------------------------- B 煉獄焦土：地獄熔爐本體＋雙煙囪＋岩漿爐口＋寬口熔岩噴嘴
function flameBBase() {
  const g = new VoxelGrid();
  chamBox(g, -19, 0, -18, 18, 0, 17, 4, P.blk);
  // 焦黑熔岩磚
  chamBox(g, -18, 1, -17, 17, 6, 16, 3, (x, y, z) => {
    const n = hash3(Math.floor(x / 2), y, Math.floor(z / 2));
    if ((x + z * 2 + y * 3) % 11 === 0) return P.lavaD;
    return n < 0.5 ? 0x3b2a2a : 0x4a3331;
  });
  // 熔岩裂縫發光
  for (let x = -14; x <= 13; x += 1) if ((x * 7) % 5 < 2) g.set(x, 3, 16, [P.lava, true]);
  chamBox(g, -14, 7, -13, 13, 8, 12, 2, P.soot);
  discY(g, 0, 0, 9, 10, 10.5, (x, y, z, r) => r > 9.3 ? P.lavaD : (y === 10 ? P.sootL : P.soot));
  return g;
}
const FB_CY = 9;
function flameBHead() {
  const g = new VoxelGrid();
  turretRing(g, 9, P.soot, P.lavaD);
  // 熔爐方箱
  chamBox(g, -10, 2, -10, 9, 14, 7, 2, (x, y, z) => {
    if (y === 14) return P.sootL;
    const n = hash3(Math.floor(x / 2), Math.floor(y / 2), Math.floor(z / 2));
    return n < 0.5 ? 0x44403c : 0x3a302c;
  });
  // 正面岩漿爐口（鐵柵＋發光岩漿）
  g.box(-6, 4, 7, 5, 10, 7, P.blk);
  for (let x = -5; x <= 4; x++) for (let y = 5; y <= 9; y++) if (x % 3 !== 0) g.set(x, y, 8, ((x + y) & 1) ? [P.lava, true] : [P.flame, true]);
  for (let x = -5; x <= 4; x += 3) g.box(x, 4, 8, x, 10, 8, P.dkD);
  g.box(-7, 3, 8, 6, 3, 8, P.lavaD); g.box(-7, 11, 8, 6, 11, 8, P.lavaD);
  // 雙煙囪
  for (const s of [-1, 1]) {
    const cx = s * 6;
    chamBox(g, cx - 2, 15, -8, cx + 1, 25, -5, 0, (x, y, z) => (y % 4 === 0) ? P.sootL : 0x3a302c);
    chamBox(g, cx - 3, 25, -9, cx + 2, 26, -4, 0, P.dkD);
    g.box(cx - 2, 26, -8, cx + 1, 26, -5, [P.lava, true]);
  }
  // 兩側鉚釘鐵箍
  for (const s of [-1, 1]) g.box(s < 0 ? -11 : 10, 6, -9, s < 0 ? -11 : 10, 7, 6, P.dkD);
  return g;
}
function flameBBarrels() {
  const g = new VoxelGrid();
  const cy = FB_CY;
  sqTubeZ(g, 0, cy, 6, 16, 4.4, 3.8, 1, (x, y, z) => (z % 5 === 0) ? P.dkD : P.soot);
  for (let z = 17; z <= 22; z++) {
    const k = z - 17, hw = 5.2 + k * 0.7, hh = 4.2 + k * 0.4;
    sqTubeZ(g, 0, cy, z, z, hw, hh, 1.2, (x, y, zz, dx, dy) => (dx > hw - 1.2 || dy > hh - 1.2) ? (z === 22 ? P.lavaD : P.sootL) : P.soot);
  }
  boreFront(g, 0, cy, 22, 5.2, 3.6, [P.lava, true]);
  boreFront(g, 0, cy, 22, 2.6, 1.8, [P.flameW, true]);
  return g;
}

// ---------------------------------------------------------------- C 藍焰熔爐：高聳圓柱高壓熔爐＋藍色觀察窗＋細長藍焰噴槍
function flameCBase() {
  const g = new VoxelGrid();
  octY(g, 0, 0, 0, 0, 15, P.dkD);
  octY(g, 0, 0, 1, 3, 14, (x, y, z) => ((Math.floor(x / 3) + Math.floor(z / 3)) & 1) ? P.stone : P.stoneL);
  // 高壓管線環繞
  octY(g, 0, 0, 4, 6, 11, (x, y, z, d, R) => d > R - 1 ? P.blueD : P.stD);
  for (let a = 0; a < 4; a++) { }
  octY(g, 0, 0, 5, 5, 11.6, (x, y, z, d, R) => d > R - 1.2 ? P.brD : null);
  octY(g, 0, 0, 7, 12, 9, (x, y, z, d, R) => d > R - 1 ? P.stD : (((x + z) & 3) === 0 ? P.stL : P.st));
  // 藍色壓力表
  for (const [x, z] of [[0, 9], [9, 0], [-9, 0]]) { g.box(x - (z ? 1 : 0), 9, z - (x ? 1 : 0), x + (z ? 0 : 0), 10, z + (x ? 0 : 0), [P.blueL, true]); }
  octY(g, 0, 0, 13, 13, 9.5, P.dk);
  discY(g, 0, 0, 14, 15, 8, (x, y, z, r) => r > 6.8 ? P.blue : (y === 15 ? P.dkL : P.dk));
  return g;
}
const FC_CY = 8;
function flameCHead() {
  const g = new VoxelGrid();
  turretRing(g, 7.2, P.dk, P.blueD);
  // 高聳圓柱熔爐
  cylY(g, 0, -3, 2, 24, 6.6, (x, y, z, r) => {
    if (y === 2 || y === 24) return P.stD;
    if (y === 8 || y === 20) return P.brD;
    const dx = x + 0.5, dz = z + 0.5 + 3;
    if (dx + dz < -4) return P.stL;
    return P.st;
  });
  // 藍色觀察窗（正面）
  for (let x = -2; x <= 1; x++) for (let y = 11; y <= 17; y++) g.set(x, y, 4, [((x + y) & 1) ? P.blueL : P.blueW, true]);
  g.box(-3, 10, 3, 2, 10, 4, P.dkD); g.box(-3, 18, 3, 2, 18, 4, P.dkD);
  // 爐頂壓力閥＋藍焰排氣
  cylY(g, 0, -3, 25, 26, 4, P.dkD);
  cylY(g, 0, -3, 27, 28, 2, P.br);
  g.box(-1, 29, -4, 0, 30, -3, [P.blueL, true]);
  // 側面冷卻鰭
  for (const s of [-1, 1]) for (let y = 5; y <= 21; y += 4) g.box(s < 0 ? -9 : 7, y, -5, s < 0 ? -7 : 8, y + 1, -1, P.blueD);
  return g;
}
function flameCBarrels() {
  const g = new VoxelGrid();
  const cy = FC_CY;
  sqTubeZ(g, 0, cy, 2, 6, 3.2, 3.0, 1, () => P.blueD);
  cylZ(g, 0, cy, 7, 30, 2.2, (x, y, z, r) => (y + 0.5 > cy + 1) ? P.stL : P.st);
  for (const z of [12, 19, 26]) cylZ(g, 0, cy, z, z + 1, 2.8, () => P.blue);
  // 細長聚焦噴嘴
  cylZ(g, 0, cy, 31, 35, 2.8, (x, y, z, r) => r > 1.9 ? P.blueD : P.dkD);
  cylZ(g, 0, cy, 35, 35, 1.6, () => [P.blueW, true]);
  // 噴嘴兩側點火電極
  for (const s of [-1, 1]) { g.box(s < 0 ? -4 : 3, Math.floor(cy), 30, s < 0 ? -3 : 3, Math.ceil(cy), 34, P.dkL); g.set(s < 0 ? -4 : 3, Math.floor(cy), 35, [P.blueL, true]); }
  return g;
}

// ---------------------------------------------------------------- D 引爆火油槍：側掛油桶＋油管＋火油噴嘴＋紅色引爆指示燈（疊層引爆）
function flameDBase() {
  const g = new VoxelGrid();
  chamBox(g, -18, 0, -17, 17, 0, 16, 3, P.dkD);
  chamBox(g, -17, 1, -16, 16, 4, 15, 2, (x, y, z) => {
    const e = x <= -16 || x >= 15 || z <= -15 || z >= 14;
    if (e && (y === 3)) return hzc(x + z);
    return e ? P.oil : (((x + z) & 3) === 0 ? P.oilL : P.oil);
  });
  // 油漬地面痕跡
  for (let x = -12; x <= 11; x++) for (let z = -12; z <= 11; z++) if (hash3(x, 0, z) < 0.08 && Math.hypot(x, z) > 9) g.set(x, 4, z, P.blk);
  // 後方備用水桶架（低矮臥式油桶）
  fuelTankX(g, 7, -14, -10, 9, 3.2, P.drum, 0xd97706, P.drumD);
  chamBox(g, -12, 5, -13, 11, 6, 12, 2, P.dk);
  discY(g, 0, 0, 7, 8, 9.5, (x, y, z, r) => r > 8.3 ? P.redD : (y === 8 ? P.dkL : P.dk));
  return g;
}
const FD_CY = 7;
function flameDHead() {
  const g = new VoxelGrid();
  turretRing(g, 8.4);
  // 中央泵浦機匣
  chamBox(g, -5, 2, -8, 4, 11, 6, 1, (x, y, z) => y === 11 ? P.stL : P.stD);
  // 左右側掛直立油桶
  for (const s of [-1, 1]) {
    const cx = s * 10;
    cylY(g, cx, -2, 2, 16, 4.4, (x, y, z, r) => {
      if (y === 2 || y === 16) return P.drumD;
      if (y === 6 || y === 12) return P.drumD;
      const dx = x + 0.5 - cx;
      return dx * s < -2 ? 0xd97706 : P.drum;
    });
    // 桶蓋
    g.box(cx - 1, 17, -3, cx, 17, -2, P.brD);
    // 骷髏／危險標記（正面）
    g.box(cx - 1, 8, 2, cx, 10, 2, P.hz);
    // 油管連到機匣
    g.box(s < 0 ? -7 : 4, 4, -3, s < 0 ? -5 : 6, 5, -1, P.blk);
  }
  // 頂部紅色引爆指示燈 ×4（疊層）
  g.box(-4, 12, -3, 3, 13, 1, P.dkD);
  for (let i = 0; i < 4; i++) g.box(-4 + i * 2, 14, -2, -3 + i * 2, 15, -1, [i === 3 ? P.redL : P.red, true]);
  return g;
}
function flameDBarrels() {
  const g = new VoxelGrid();
  const cy = FD_CY;
  sqTubeZ(g, 0, cy, 5, 8, 3.4, 3.2, 1, () => P.dkD);
  cylZ(g, 0, cy, 9, 24, 2.8, (x, y, z, r) => (y + 0.5 > cy + 1.4) ? P.oilL : P.oil);
  // 纏繞油管
  for (const z of [12, 17, 22]) cylZ(g, 0, cy, z, z, 3.3, () => P.blk);
  // 噴嘴：油滴形外擴＋紅色引爆環
  sqTubeZ(g, 0, cy, 25, 28, 4.2, 3.8, 1, (x, y, z) => z === 25 ? P.redD : P.dk);
  sqTubeZ(g, 0, cy, 27, 27, 4.6, 4.2, 1, () => P.red);
  boreFront(g, 0, cy, 28, 2.6, 2.2, [P.org, true]);
  // 下方滴油嘴
  g.box(-1, Math.floor(cy) - 5, 22, 0, Math.floor(cy) - 3, 23, P.blk);
  g.set(0, Math.floor(cy) - 6, 22, P.oilL);
  return g;
}

// ================================================================ 🛰️ 天空砲
// 斜仰發射管：沿 +z 每格上升 slope，方管截面；回傳末端中心
// 斜仰發射管：砲管軸在 yz 平面、每往 +z 1 格上升 slope 格；截面垂直於砲管軸（不會被垂直切成厚斜板）
// 回傳每段 { z, cy }（軸心），另附軸向 u、法向 n
function elevFrame(slope) { const L = Math.hypot(1, slope); return { uy: slope / L, uz: 1 / L, ny: 1 / L, nz: -slope / L, L }; }
function elevTube(g, cx, y0, z0, len, slope, hw, hh, colFn, cut = 1) {
  const F = elevFrame(slope), segs = [];
  const steps = Math.ceil(len * F.L);
  for (let k = 0; k < steps; k++) {
    const t = (k + 0.5) / F.L; // 沿 z 的距離
    const i = Math.min(len - 1, Math.floor(t));
    const ay = y0 + slope * t, az = z0 + t;
    const R = Math.ceil(Math.max(hw, hh) * 1.6 + 2);
    for (let x = Math.floor(cx - hw - 1); x <= Math.ceil(cx + hw + 1); x++)
      for (let y = Math.floor(ay - R); y <= Math.ceil(ay + R); y++)
        for (let z = Math.floor(az - R); z <= Math.ceil(az + R); z++) {
          const dy = y + 0.5 - ay, dz = z + 0.5 - az;
          const along = dy * F.uy + dz * F.uz;
          if (Math.abs(along) > 0.56) continue;
          const dx = Math.abs(x + 0.5 - cx), dn = Math.abs(dy * F.ny + dz * F.nz);
          if (dx > hw || dn > hh) continue;
          if (cut && dx > hw - cut && dn > hh - cut) continue;
          const c = pick(colFn, x, y, z, dx, i, len, dn);
          if (c != null) g.set(x, y, z, c);
        }
    segs.push({ t, ay, az, i });
  }
  segs.F = F; segs.hw = hw; segs.hh = hh; segs.cx = cx;
  return segs;
}
// 砲口：在最後一段往軸向前端的面上，把內圈塗成 inner（可發光）
function elevMouth(g, segs, inner, shrink = 1.2) {
  const F = segs.F, last = segs[segs.length - 1];
  const endA = 0.5 / F.L;
  for (const [k, cell] of [...g.cells]) {
    const [x, y, z] = k.split(',').map(Number);
    const dy = y + 0.5 - last.ay, dz = z + 0.5 - last.az;
    const along = dy * F.uy + dz * F.uz;
    if (along < -0.2 || along > endA + 0.6) continue;
    const dx = Math.abs(x + 0.5 - segs.cx), dn = Math.abs(dy * F.ny + dz * F.nz);
    if (dx > segs.hw - shrink || dn > segs.hh - shrink) continue;
    // 只塗軸向前端外露面
    g.set(x, y, z, inner);
  }
}
// 砲口環：最後 ringLen 段外擴 rim
function elevRim(g, cx, y0, z0, len, slope, hw, hh, ringLen, rim, colFn) {
  const F = elevFrame(slope);
  const tStart = len - ringLen;
  const steps = Math.ceil(ringLen * F.L) + 1;
  for (let k = 0; k <= steps; k++) {
    const t = tStart + (k + 0.5) / F.L;
    if (t > len + 0.3) break;
    const ay = y0 + slope * t, az = z0 + t;
    const R = Math.ceil((Math.max(hw, hh) + rim) * 1.6 + 2);
    for (let x = Math.floor(cx - hw - rim - 1); x <= Math.ceil(cx + hw + rim + 1); x++)
      for (let y = Math.floor(ay - R); y <= Math.ceil(ay + R); y++)
        for (let z = Math.floor(az - R); z <= Math.ceil(az + R); z++) {
          const dy = y + 0.5 - ay, dz = z + 0.5 - az;
          const along = dy * F.uy + dz * F.uz;
          if (Math.abs(along) > 0.56) continue;
          const dx = Math.abs(x + 0.5 - cx), dn = Math.abs(dy * F.ny + dz * F.nz);
          if (dx > hw + rim || dn > hh + rim) continue;
          if (dx > hw + rim - 1 && dn > hh + rim - 1) continue;
          const c = pick(colFn, x, y, z, dx, dn, k, steps);
          if (c != null) g.set(x, y, z, c);
        }
  }
}

// ---------------------------------------------------------------- 初始：重裝防空砲座＋朝天藍色發射管＋黃色砲口環＋側邊雷達盤
function skyBase() {
  const g = new VoxelGrid();
  chamBox(g, -16, 0, -16, 15, 0, 15, 3, P.dkD);
  stonePad(g, 15, 1, 3, 2);
  cornerPosts(g, 16, 0, 5, P.dk, P.skyL);
  chamBox(g, -12, 4, -12, 11, 10, 11, 3, (x, y, z) => {
    const e = x <= -11 || x >= 10 || z <= -11 || z >= 10;
    if (y === 7) return P.dkD;
    return e ? P.stD : (((x + z) & 3) === 0 ? P.stL : P.st);
  });
  chamBox(g, -13, 11, -13, 12, 11, 12, 3, P.dk);
  discY(g, 0, 0, 12, 13, 9.5, (x, y, z, r) => r > 8.3 ? P.skyD : (y === 13 ? P.dkL : P.dk));
  return g;
}
const SK_SLOPE = 0.75;
function skyHead() {
  const g = new VoxelGrid();
  turretRing(g, 8.4);
  // 砲架兩頰
  for (const s of [-1, 1]) {
    const xa = s < 0 ? -9 : 6, xb = s < 0 ? -7 : 8;
    chamBox(g, xa, 2, -8, xb, 10, 5, 0, (x, y, z) => y >= 9 ? P.stL : P.st);
    const xo = s < 0 ? xa - 1 : xb + 1;
    for (let y = 4; y <= 10; y++) for (let z = -3; z <= 3; z++) if (Math.hypot(y - 7, z) <= 2.6) g.set(xo, y, z, P.br);
  }
  // 砲尾
  chamBox(g, -6, 2, -9, 5, 8, -2, 1, P.dk);
  // 側邊雷達盤（左後，斜仰）
  g.box(-12, 2, -8, -10, 6, -6, P.dkL);
  for (let x = -15; x <= -8; x++) for (let y = 6; y <= 14; y++) {
    const r = Math.hypot(x + 11.5, (y - 10) * 1.0);
    if (r > 4.4) continue;
    for (let z = -8; z <= -7; z++) g.set(x, y + Math.round((z + 8) * 0), z, r > 3.5 ? P.dk : P.skyL);
  }
  g.box(-12, 10, -6, -11, 11, -5, P.white);
  return g;
}
function skyBarrels() {
  const g = new VoxelGrid();
  const y0 = 7, z0 = -2, len = 24;
  const segs = elevTube(g, 0, y0, z0, len, SK_SLOPE, 4.5, 4.2, (x, y, z, dx, i) => (i % 8 === 7) ? P.skyD : (dx < 1.5 ? P.skyL : P.sky), 1.5);
  // 黃色砲口環（垂直於砲管軸）
  elevRim(g, 0, y0, z0, len, SK_SLOPE, 4.5, 4.2, 3, 1.3, (x, y, z, dx, dn, k, steps) => k >= steps - 1 ? P.brL : P.br);
  elevMouth(g, segs, P.blk, 1.4);
  return g;
}

// ---------------------------------------------------------------- A 集束轟炸：寬體彈藥車＋3×3 朝天多管火箭集束發射巢
function skyABase() {
  const g = new VoxelGrid();
  chamBox(g, -22, 0, -18, 21, 0, 17, 3, P.dkD);
  for (const s of [-1, 1]) {
    const xa = s < 0 ? -22 : 17, xb = s < 0 ? -18 : 21;
    chamBox(g, xa, 1, -17, xb, 5, 16, 1, (x, y, z) => ((z + 17) % 3 === 0) ? P.blk : P.dk);
  }
  chamBox(g, -17, 1, -16, 16, 5, 15, 2, (x, y, z) => {
    const e = x <= -16 || x >= 15 || z <= -15 || z >= 14;
    if (e && y === 4) return hzc(x + z);
    return e ? P.odD : (((x + z) & 3) === 0 ? P.odL : P.od);
  });
  // 兩側備用火箭彈架
  for (const s of [-1, 1]) {
    const xa = s < 0 ? -17 : 14, xb = s < 0 ? -14 : 17;
    for (let z = -10; z <= 8; z += 4) { g.box(xa, 6, z, xb, 8, z + 1, P.stD); g.set(s < 0 ? xa : xb, 8, z, P.org); }
  }
  chamBox(g, -14, 6, -13, 13, 7, 12, 2, P.dk);
  discY(g, 0, 0, 8, 9, 11, (x, y, z, r) => r > 9.8 ? P.org : (y === 9 ? P.dkL : P.dk));
  return g;
}
function skyAHead() {
  const g = new VoxelGrid();
  turretRing(g, 10);
  // 旋轉台＋液壓舉升臂
  chamBox(g, -11, 2, -11, 10, 4, 9, 2, P.dk);
  for (const s of [-1, 1]) {
    const xa = s < 0 ? -13 : 11, xb = s < 0 ? -12 : 12;
    g.box(xa, 3, -9, xb, 12, -5, P.odD);
    cylX(g, 11, -6.5, xa - 1, xb + 1, 1.8, P.brD);
  }
  // 集束發射巢外殼（朝天傾斜：後低前高）
  const slope = 0.55;
  for (let i = 0; i < 20; i++) {
    const z = -10 + i, yb = Math.round(5 + slope * i), yt = yb + 15;
    for (let x = -11; x <= 10; x++) {
      const dx = Math.abs(x + 0.5);
      for (let y = yb; y <= yt; y++) {
        if ((dx > 9.5) && (y === yb || y === yt)) continue;
        let c = P.od;
        if (x === -11 || x === 10 || y === yb) c = P.odD;
        if (y === yt) c = P.odL;
        g.set(x, y, z, c);
      }
    }
  }
  // 頂面 3×3 發射管口
  const iTop = 19, zTop = 9;
  for (let i = 0; i < 20; i++) {
    const z = -10 + i, yb = Math.round(5 + slope * i), yt = yb + 15;
    // 在頂面附近畫管口：取最後 3 段的頂面
    if (i < 16) continue;
    for (let ix = -1; ix <= 1; ix++) for (let iz = -1; iz <= 1; iz++) {
      const cx = ix * 7, cz = -1 + iz * 6;
      if (Math.abs(z - cz) > 2) continue;
      for (let x = cx - 2; x <= cx + 2; x++) {
        if (Math.abs(x - cx) === 2 && Math.abs(z - cz) === 2) continue;
        const rim = Math.abs(x - cx) === 2 || Math.abs(z - cz) === 2;
        g.set(x, yt, z, rim ? P.org : P.blk);
        if (!rim && i === 17) g.set(x, yt, z, [P.orgL, true]);
      }
    }
  }
  // 3×3 火箭彈頭從發射管口探出（橘紅彈尖），讓人一眼看出是集束火箭巢
  for (let ix = -1; ix <= 1; ix++) for (let iz = -1; iz <= 1; iz++) {
    const cx = ix * 7, cz = -1 + iz * 6;
    // 找該位置頂面高度
    let yt = -1;
    for (let y = 40; y >= 0; y--) if (g.has(cx, y, cz)) { yt = y; break; }
    if (yt < 0) continue;
    for (let h = 1; h <= 4; h++) {
      const rr = h <= 2 ? 1 : (h === 3 ? 1 : 0);
      for (let x = cx - rr; x <= cx + rr; x++) for (let z = cz - rr; z <= cz + rr; z++) {
        if (Math.abs(x - cx) === rr && Math.abs(z - cz) === rr && rr > 0) continue;
        g.set(x, yt + h, z, h >= 3 ? [P.orgL, true] : (h === 2 ? P.org : 0xd6d3d1));
      }
    }
  }
  // 橙色識別帶
  for (let i = 4; i <= 5; i++) {
    const z = -10 + i, yb = Math.round(5 + slope * i), yt = yb + 15;
    for (let x = -11; x <= 10; x++) { g.set(x, yt, z, P.org); g.set(-11, yb + 7, z, P.org); g.set(10, yb + 7, z, P.org); }
  }
  return g;
}

// ---------------------------------------------------------------- B 軌道精準：高聳導引塔身＋垂直軌道電磁砲＋雙側衛星碟
function skyBBase() {
  const g = new VoxelGrid();
  octY(g, 0, 0, 0, 0, 16, P.dkD);
  octY(g, 0, 0, 1, 3, 15, (x, y, z) => ((Math.floor(x / 3) + Math.floor(z / 3)) & 1) ? P.stone : P.stoneL);
  octY(g, 0, 0, 4, 18, 9.5, (x, y, z, d, R) => {
    if (y === 8 || y === 14) return P.navy;
    if (d > R - 1.2) return P.navyD;
    return ((Math.floor(x / 2) + Math.floor(z / 2)) & 1) ? 0xd6dde6 : 0xeef2f5;
  });
  // 藍色導引光條
  for (let y = 5; y <= 17; y++) { g.set(0, y, 10, [P.skyL, true]); g.set(0, y, -10, [P.skyL, true]); }
  // 雙側衛星碟（固定於塔身兩側支架）
  for (const s of [-1, 1]) {
    g.box(s < 0 ? -14 : 9, 10, -2, s < 0 ? -10 : 13, 11, 1, P.stD);
    const cx = s * 14.5;
    for (let z = -6; z <= 5; z++) for (let y = 11; y <= 22; y++) {
      const r = Math.hypot(z + 0.5, y - 16.5);
      if (r > 5.6) continue;
      const xx = Math.round(cx + s * (r < 3 ? 0 : 1));
      g.set(xx, y, z, r > 4.7 ? P.navy : P.white);
    }
    g.set(Math.round(cx - s * 2), 16, 0, [P.skyL, true]);
  }
  octY(g, 0, 0, 19, 20, 11, (x, y, z, d, R) => d > R - 1.2 ? P.navyL : P.dk);
  discY(g, 0, 0, 21, 22, 8, (x, y, z, r) => r > 6.8 ? P.skyL : (y === 22 ? P.dkL : P.dk));
  return g;
}
function skyBHead() {
  const g = new VoxelGrid();
  turretRing(g, 7.2, P.dk, P.navy);
  // 軌道砲旋轉座＋砲耳
  chamBox(g, -6, 2, -6, 5, 6, 5, 1, P.navyD);
  for (const s of [-1, 1]) {
    const x = s < 0 ? -8 : 6;
    g.box(x, 3, -4, x + 1, 12, 3, P.navy);
  }
  return g;
}
function skyBBarrels() {
  const g = new VoxelGrid();
  // 近垂直軌道砲（微仰）：細長白色砲身＋兩側藍色軌道
  const slope = 2.6, y0 = 8, z0 = -3, len = 12;
  const F = elevFrame(slope);
  const segs = elevTube(g, 0, y0, z0, len, slope, 3.2, 3.0, (x, y, z, dx, i) => (i % 4 === 3) ? P.navyL : (dx < 1 ? 0xffffff : 0xd6dde6), 1);
  for (const sd of [-1, 1]) {
    const steps = Math.ceil(len * F.L);
    for (let k = 1; k < steps - 1; k++) {
      const t = (k + 0.5) / F.L;
      const ay = y0 + slope * t, az = z0 + t;
      const x = sd < 0 ? -5 : 4;
      g.set(x, Math.round(ay - 0.5), Math.round(az - 0.5), [P.skyL, true]);
    }
  }
  elevRim(g, 0, y0, z0, len, slope, 3.2, 3.0, 1.2, 1.2, () => P.navy);
  elevMouth(g, segs, [P.cyL, true], 1.2);
  return g;
}

// ---------------------------------------------------------------- C 生化酸雨彈：防化裝甲＋紫色生化罐＋粗短朝天酸液迫擊砲（綠色酸液）
function skyCBase() {
  const g = new VoxelGrid();
  chamBox(g, -18, 0, -17, 17, 0, 16, 3, P.dkD);
  chamBox(g, -17, 1, -16, 16, 4, 15, 2, (x, y, z) => {
    const e = x <= -16 || x >= 15 || z <= -15 || z >= 14;
    if (e && y === 3) return ((Math.floor((x + z) / 2)) & 1) ? P.acidD : P.hzK;
    return e ? P.dk : (((x + z) & 3) === 0 ? 0x5b6350 : 0x4b5342);
  });
  // 酸液滴漏痕跡
  for (let x = -13; x <= 12; x++) if (hash3(x, 1, 3) < 0.3) g.set(x, 2, 15, [P.acid, true]);
  chamBox(g, -13, 5, -12, 12, 7, 11, 2, (x, y, z) => y === 7 ? P.dkL : P.dk);
  // 後方紫色生化儲罐（臥式）×2
  // 改放左右兩側外緣（低矮），避免朝天迫擊砲尾旋轉時撞到
  for (const s of [-1, 1]) {
    cylZ(g, s * 16, 8.2, -9, 5, 3.2, (x, y, z, r) => {
      if (z === -9 || z === 5) return P.acidP;
      if (z === -3 || z === -2) return P.acidD;
      return y > 9 ? 0xc084fc : 0x7e22ce;
    });
    g.box(s * 16 - 1, 11, -3, s * 16, 12, -2, P.stD); // 閥門
  }
  discY(g, 0, 1, 8, 9, 9.5, (x, y, z, r) => r > 8.3 ? P.acidD : (y === 9 ? P.dkL : P.dk));
  return g;
}
const SCC_SLOPE = 0.9;
function skyCHead() {
  const g = new VoxelGrid();
  turretRing(g, 8.6, P.dk, P.acidD);
  // 迫擊砲底座球窩＋支架
  chamBox(g, -8, 2, -9, 7, 5, 4, 1, 0x4b5342);
  for (const s of [-1, 1]) {
    const x = s < 0 ? -10 : 8;
    g.box(x, 2, -6, x + 1, 11, -2, P.dkL);
  }
  // 兩側小型酸液罐（掛在旋轉頭）
  for (const s of [-1, 1]) {
    cylY(g, s * 8.5, -7, 3, 11, 2.8, (x, y, z, r) => (y === 3 || y === 11) ? P.acidP : (y === 7 ? P.acid : 0x9333ea));
  }
  return g;
}
function skyCBarrels() {
  const g = new VoxelGrid();
  const y0 = 7, z0 = -6, len = 20;
  const segs = elevTube(g, 0, y0, z0, len, SCC_SLOPE, 6.0, 5.6, (x, y, z, dx, i) => {
    if (i < 3) return P.dkD;
    if (i % 6 === 5) return P.acidD;
    return dx < 2 ? 0x6b7260 : 0x565d4c;
  }, 1.5);
  // 酸液砲口：綠色外擴環
  elevRim(g, 0, y0, z0, len, SCC_SLOPE, 6.0, 5.6, 2, 1.4, (x, y, z, dx, dn, k, steps) => k >= steps - 1 ? P.acid : P.acidD);
  elevMouth(g, segs, [P.acidL, true], 1.6);
  return g;
}

// ---------------------------------------------------------------- D 補給軌道砲：補給貨櫃平台＋起重吊臂＋朝天補給投放管＋迷你機槍艙
function skyDBase() {
  const g = new VoxelGrid();
  chamBox(g, -19, 0, -18, 18, 0, 17, 3, P.dkD);
  chamBox(g, -18, 1, -17, 17, 4, 16, 2, (x, y, z) => {
    const e = x <= -17 || x >= 16 || z <= -16 || z >= 15;
    if (e && y === 3) return ((Math.floor((x + z) / 2)) & 1) ? P.red : P.white;
    return e ? P.dk : (((x + z) & 3) === 0 ? P.st : P.stD);
  });
  // 後方補給貨櫃（木箱＋紅色十字）
  // 補給木箱改放左右兩側外緣並壓低，避免吊臂／投放管旋轉時撞到
  const crate = (x0, x1, y0, y1, z0, z1) => chamBox(g, x0, y0, z0, x1, y1, z1, 0, (x, y, z) => {
    if (x === x0 || x === x1 || y === y0 || y === y1 || z === z0 || z === z1) return ((x + y + z) % 4 === 0) ? P.crateD : P.crate;
    return P.crateL;
  });
  for (const s of [-1, 1]) {
    const xa = s < 0 ? -21 : 15, xb = s < 0 ? -15 : 21;
    crate(xa, xb, 5, 10, -10, -3);
    crate(xa, xb, 5, 10, -2, 5);
    // 紅色補給十字（外側）
    const xo = s < 0 ? xa : xb;
    for (const zc of [-7, 1]) { g.box(xo, 7, zc, xo, 8, zc, P.red); g.set(xo, 7, zc - 1, P.red); g.set(xo, 8, zc + 1, P.red); g.set(xo, 6, zc, P.red); g.set(xo, 9, zc, P.red); }
  }
  chamBox(g, -12, 5, -10, 11, 7, 12, 2, P.dk);
  discY(g, 0, 1, 8, 9, 9.5, (x, y, z, r) => r > 8.3 ? P.red : (y === 9 ? P.dkL : P.dk));
  return g;
}
const SD2_SLOPE = 0.8;
function skyDHead() {
  const g = new VoxelGrid();
  turretRing(g, 8.6, P.dk, P.redD);
  chamBox(g, -7, 2, -8, 6, 6, 5, 1, P.stD);
  // 起重吊臂（右後方斜伸）
  for (let i = 0; i < 12; i++) {
    const y = 6 + i, z = -7 - Math.round(i * 0.45);
    g.box(7, y, z, 9, y, z + 1, (i % 3 === 0) ? P.hz : P.st);
  }
  g.box(7, 17, -13, 9, 18, -6, P.stD);
  g.box(8, 13, -13, 8, 16, -13, P.dkL);
  g.box(7, 11, -14, 9, 12, -12, P.red); // 吊鉤
  // 左側迷你機槍艙（收納架）
  chamBox(g, -13, 3, -6, -8, 9, 0, 0, (x, y, z) => (y === 9) ? P.stL : P.od);
  g.box(-13, 6, 1, -8, 7, 1, P.dkD);
  g.box(-11, 6, 2, -10, 7, 5, P.gun); // 迷你機槍管
  g.box(-12, 10, -4, -9, 10, -2, P.red);
  return g;
}
function skyDBarrels() {
  const g = new VoxelGrid();
  const y0 = 7, z0 = -4, len = 20;
  const segs = elevTube(g, 0, y0, z0, len, SD2_SLOPE, 5.2, 5.0, (x, y, z, dx, i) => {
    if (i % 7 === 6) return P.redD;
    return dx < 1.5 ? P.stL : P.st;
  }, 1.5);
  // 紅白補給條紋砲口
  elevRim(g, 0, y0, z0, len, SD2_SLOPE, 5.2, 5.0, 3, 1.3, (x, y, z) => ((Math.floor((x + 8) / 2)) & 1) ? P.red : P.white);
  elevMouth(g, segs, P.blk, 1.5);
  return g;
}

// ================================================================ 組裝
const DEFS = {
  sniper: {
    '': { base: sniperBase, head: sniperHead, barrels: sniperBarrels, top: 14, cy: SN_CY, mz: [[0, SN_CY, 39]], badge: 0.5, recoil: 0.16 },
    a: { base: sniperABase, head: sniperAHead, barrels: sniperABarrels, top: 10, cy: SA_CY, mz: [[0, SA_CY, 55]], badge: 0.5, recoil: 0.24 },
    b: { base: sniperBBase, head: sniperBHead, barrels: sniperBBarrels, top: 13, cy: SB_CY, mz: [[-3.5, SB_CY, 37], [3.5, SB_CY, 37]], badge: 0.5, recoil: 0.18 },
    c: { base: sniperCBase, head: sniperCHead, barrels: sniperCBarrels, top: 12, cy: SC_CY, mz: [[0, SC_CY, 32]], badge: 0.5, recoil: 0.08 },
    d: { base: sniperDBase, head: sniperDHead, barrels: sniperDBarrels, top: 25, cy: SD_CY, mz: [[0, SD_CY, 32]], badge: 0.5, recoil: 0.14 },
  },
  flamethrower: {
    '': { base: flameBase, head: flameHead, barrels: flameBarrels, top: 13, cy: FL_CY, mz: [[0, FL_CY, 25]], badge: 0.5, recoil: 0.05 },
    a: { base: flameABase, head: flameAHead, barrels: flameABarrels, top: 9, cy: FA_CY, mz: [[-7.5, FA_CY, 24], [7.5, FA_CY, 24]], badge: 0.5, recoil: 0.06 },
    b: { base: flameBBase, head: flameBHead, barrels: flameBBarrels, top: 11, cy: FB_CY, mz: [[0, FB_CY, 23]], badge: 0.5, recoil: 0.06 },
    c: { base: flameCBase, head: flameCHead, barrels: flameCBarrels, top: 16, cy: FC_CY, mz: [[0, FC_CY, 36]], badge: 0.5, recoil: 0.04 },
    d: { base: flameDBase, head: flameDHead, barrels: flameDBarrels, top: 9, cy: FD_CY, mz: [[0, FD_CY, 29]], badge: 0.5, recoil: 0.05 },
  },
  sky_cannon: {
    '': { base: skyBase, head: skyHead, barrels: skyBarrels, top: 14, cy: 7, mz: [[0, 7 + SK_SLOPE * 23 + 1, 22]], badge: 0.5, recoil: 0.2 },
    a: { base: skyABase, head: skyAHead, barrels: null, top: 10, cy: 12, mz: [[0, 35, 9]], badge: 0.5, recoil: 0.12 },
    b: { base: skyBBase, head: skyBHead, barrels: skyBBarrels, top: 23, cy: 9, mz: [[0, 8 + 2.6 * 11 + 3, 9]], badge: 0.5, recoil: 0.22 },
    c: { base: skyCBase, head: skyCHead, barrels: skyCBarrels, top: 10, cy: 8, mz: [[0, 7 + SCC_SLOPE * 19 + 1, 14]], badge: 0.5, recoil: 0.18 },
    d: { base: skyDBase, head: skyDHead, barrels: skyDBarrels, top: 10, cy: 8, mz: [[0, 7 + SD2_SLOPE * 19 + 1, 16]], badge: 0.5, recoil: 0.18 },
  },
};

const cache = new Map();
function keyOf(branch) { return ['a', 'b', 'c', 'd'].includes(branch) ? branch : ''; }

function parts(THREE, type, branch) {
  const b = keyOf(branch);
  const key = type + ':' + b;
  if (cache.has(key)) return cache.get(key);
  const D = DEFS[type][b];
  const baseGrid = D.base();
  const headGrid = D.head();
  const barrelGrid = D.barrels ? D.barrels() : null;
  const headY = D.top * VS;
  const base = gridToGroup(THREE, baseGrid);
  const head = gridToGroup(THREE, headGrid);
  const barrels = barrelGrid ? gridToGroup(THREE, barrelGrid) : null;
  head.position.y = headY;
  if (barrels) barrels.position.y = headY;
  const muzzles = D.mz.map(([x, y, z]) => new THREE.Vector3(x * VS, headY + y * VS, z * VS));
  // 等級徽章高度：模型頂端之上
  let topCell = baseGrid.bounds().max[1] + 1;
  topCell = Math.max(topCell, D.top + headGrid.bounds().max[1] + 1);
  if (barrelGrid) topCell = Math.max(topCell, D.top + barrelGrid.bounds().max[1] + 1);
  const badgeY = BASE_Y + topCell * VS + D.badge;
  const p = { branch: b, base, head, barrels, headY, pitchCell: D.cy, muzzles, badgeY, recoil: D.recoil, grids: { baseGrid, headGrid, barrelGrid, top: D.top } };
  cache.set(key, p);
  return p;
}

export function buildWeaponTurret(THREE, type, branch = null) {
  if (!DEFS[type]) return null;
  const p = parts(THREE, type, branch);
  const root = new THREE.Group(); root.name = 'voxelTurret_' + type + (p.branch ? '_' + p.branch : '');
  root.position.y = BASE_Y;
  root.add(p.base.clone(true));
  const pivot = new THREE.Group(); pivot.name = 'voxelTurretHead';
  root.add(pivot);
  const pitchPivot = new THREE.Group(); pitchPivot.name = 'voxelTurretPitch';
  pivot.add(pitchPivot);
  pitchPivot.position.y = p.headY + p.pitchCell * VS;
  const inner = new THREE.Group(); inner.position.y = -pitchPivot.position.y;
  pitchPivot.add(inner);
  inner.add(p.head.clone(true));
  const barrels = new THREE.Group(); barrels.name = 'voxelTurretBarrels';
  inner.add(barrels);
  if (p.barrels) barrels.add(p.barrels.clone(true));
  const muzzles = p.muzzles.map((v) => { const m = new THREE.Object3D(); m.position.copy(v); barrels.add(m); return m; });
  root.userData.voxelTurret = type;
  root.userData.voxelBranch = p.branch || null;
  return {
    root, group: root, base: root, pivot, head: pivot, pitchPivot, barrels, recoilParts: [barrels], muzzles, spinParts: [], idleSpin: null,
    branch: p.branch || null, stationary: false, badgeY: p.badgeY, kick: 0, recoil: p.recoil,
  };
}

// 測試用：取得原始體素格（碰撞／尺寸檢查）
export function _weaponTurretGrids(THREE, type, branch = null) { return parts(THREE, type, branch).grids; }
