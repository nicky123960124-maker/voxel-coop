// 20261223af 方案 A：移除正面青色雙眼與側面綠彈藥箱 → 正面傾斜裝甲散熱柵欄＋左右雙側旋轉彈鼓與進彈槽
// 20261223ad 大頭矮壯版（矮壯石鐵基座＋厚黃銅轉盤＋大顆厚實砲頭＋加粗加長雙管）
// 20261223ac 加高底座（石磚基座＋石鐵塔柱＋斜角肋條＋黃銅轉盤）
// 20261223ab Cube World / MagicaVoxel 風格「精細體素」建構器＋精細體素機槍塔
// - 統一細格體素座標（1 voxel = VOXEL 世界單位）
// - 面剔除（Face Culling）：只輸出沒有被相鄰體素擋住的面
// - 每頂點體素環境光遮蔽（Per-Vertex Voxel AO）：內凹角依相鄰體素加深 0～33% 陰影
// - 每格微幅色差＋各朝向亮度層次（頂亮、底暗、側面中間）
// - 幾何與材質全部共用快取：多座塔共用同一份，賣塔時不會被 disposeObject3D 誤刪
// - 機槍塔分成 3 個獨立部位：固定底座 base（不轉）、旋轉砲塔 head、後座力雙管 barrels
import * as THREE from 'three';
import { WEAPON_TURRET_TYPES, buildWeaponTurret } from '/voxel-turrets-weapons.js?v=20261224b';
import { ENERGY_TURRET_TYPES, buildEnergyTurret } from '/voxel-turrets-energy.js?v=20261224b';
import { UTILITY_TURRET_TYPES, buildUtilityTurret } from '/voxel-turrets-utility.js?v=20261224b';

export const VOXEL = 0.07;

// ---------------------------------------------------------------- 體素格
export class VoxelGrid {
  constructor() { this.cells = new Map(); }
  static key(x, y, z) { return x + ',' + y + ',' + z; }
  set(x, y, z, color, glow = false) { this.cells.set(VoxelGrid.key(x, y, z), { c: color, g: glow }); return this; }
  del(x, y, z) { this.cells.delete(VoxelGrid.key(x, y, z)); return this; }
  has(x, y, z) { return this.cells.has(VoxelGrid.key(x, y, z)); }
  get size() { return this.cells.size; }
  // 填實心方塊（含端點）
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
  // 空心外框（只畫表面殼）
  shell(x0, y0, z0, x1, y1, z1, color) {
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
      if (x === x0 || x === x1 || y === y0 || y === y1 || z === z0 || z === z1) this.set(x, y, z, color);
    }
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

// 6 個面：n 法線、u/v 兩個切線軸（u × v = n，保證正面朝外）
const FACES = [
  { n: [1, 0, 0], u: [0, 1, 0], v: [0, 0, 1] },
  { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { n: [0, 1, 0], u: [0, 0, 1], v: [1, 0, 0] },
  { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0] },
  { n: [0, 0, -1], u: [0, 1, 0], v: [1, 0, 0] },
];
const FACE_SHADE = [0.86, 0.8, 1.0, 0.58, 0.92, 0.76]; // +x -x +y -y +z -z
const AO_LEVEL = [0.67, 0.79, 0.9, 1.0]; // AO 0（最凹）～3（全開），最深 -33%

function vertexAO(s1, s2, c) { if (s1 && s2) return 0; return 3 - (s1 + s2 + c); }

// 把體素格轉成 BufferGeometry（固體＋發光分開）
// opts: { voxel, origin:[x,y,z] 格座標原點（對應世界 0,0,0 的格角位置）, jitter }
export function buildVoxelGeometry(grid, opts = {}) {
  const vs = opts.voxel || VOXEL;
  const org = opts.origin || [0, 0, 0];
  const jitter = opts.jitter ?? 0.045;
  const solid = { pos: [], nrm: [], col: [], idx: [] };
  const glow = { pos: [], nrm: [], col: [], idx: [] };
  const occ = (x, y, z) => grid.has(x, y, z);
  const tmp = new THREE.Color();
  let faceCount = 0, voxelCount = grid.size;
  for (const [k, cell] of grid.cells) {
    const [x, y, z] = k.split(',').map(Number);
    for (let f = 0; f < 6; f++) {
      const F = FACES[f];
      const nx = x + F.n[0], ny = y + F.n[1], nz = z + F.n[2];
      if (occ(nx, ny, nz)) continue; // 面剔除
      const out = cell.g ? glow : solid;
      const base = out.pos.length / 3;
      // 面中心（格角座標）
      const cx = x + (F.n[0] > 0 ? 1 : F.n[0] < 0 ? 0 : 0.5);
      const cy = y + (F.n[1] > 0 ? 1 : F.n[1] < 0 ? 0 : 0.5);
      const cz = z + (F.n[2] > 0 ? 1 : F.n[2] < 0 ? 0 : 0.5);
      const jit = 1 + (hash3(x, y, z) - 0.5) * 2 * jitter;
      tmp.setHex(cell.c);
      const aos = [];
      const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      for (const [su, sv] of corners) {
        const px = cx + F.u[0] * su * 0.5 + F.v[0] * sv * 0.5;
        const py = cy + F.u[1] * su * 0.5 + F.v[1] * sv * 0.5;
        const pz = cz + F.u[2] * su * 0.5 + F.v[2] * sv * 0.5;
        out.pos.push((px - org[0]) * vs, (py - org[1]) * vs, (pz - org[2]) * vs);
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
      // 依 AO 選擇切割對角線，避免 AO 漸層出現方向性瑕疵
      if (aos[0] + aos[2] > aos[1] + aos[3]) out.idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
      else out.idx.push(base + 1, base + 2, base + 3, base + 1, base + 3, base);
      faceCount++;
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
  return { solid: solid.idx.length ? mk(solid) : null, glow: glow.idx.length ? mk(glow) : null, voxels: voxelCount, faces: faceCount, tris: (solid.idx.length + glow.idx.length) / 3 };
}

let solidMat = null, glowMat = null;
export function voxelSolidMaterial() {
  if (!solidMat) { solidMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.12, flatShading: true }); solidMat.userData.shared = true; }
  return solidMat;
}
export function voxelGlowMaterial() {
  if (!glowMat) { glowMat = new THREE.MeshBasicMaterial({ vertexColors: true }); glowMat.userData.shared = true; }
  return glowMat;
}
export function gridToGroup(grid, opts = {}) {
  const r = buildVoxelGeometry(grid, opts);
  const g = new THREE.Group();
  if (r.solid) { const m = new THREE.Mesh(r.solid, voxelSolidMaterial()); m.castShadow = true; m.receiveShadow = true; g.add(m); }
  if (r.glow) { const m = new THREE.Mesh(r.glow, voxelGlowMaterial()); g.add(m); }
  g.userData.stats = { voxels: r.voxels, faces: r.faces, tris: r.tris };
  return g;
}

// ---------------------------------------------------------------- 精細體素機槍塔
const C = {
  stone: 0xb4bac2, stoneL: 0xcdd2d8, stoneD: 0x8d949d,
  iron: 0x4a5563, ironD: 0x333c48, ironL: 0x667382,
  steel: 0x5f84ad, steelL: 0x7ea3c9, steelD: 0x46688c,
  brass: 0xe8b53c, brassL: 0xf8d36a, brassD: 0xb8862a,
  olive: 0x7b8a3e, oliveD: 0x5d6a2d, oliveL: 0x93a24e,
  bullet: 0xf2c23a, bulletTip: 0xd9482b,
  cyan: 0x3fe3ff, cyanL: 0xa8f6ff, ember: 0xff6a2a,
  black: 0x15181d, vent: 0x232a33,
};

// 20261223ad 大頭矮壯版：矮壯石鐵基座＋厚黃銅轉盤（約 37%），大顆厚實砲頭＋加粗加長雙管（約 63%），總高度不變
// 格座標 x,z ∈ [-15,14]，中心在格角 0；y 從 0 往上。全部 1:1:1 細格立方體素，不做任何拉伸
const MG_HEAD_CELL = 15; // 砲頭旋轉座圈底部所在的絕對格（底座 y0..14 共 15 層）
const chamfer = (x, z, x0, x1, z0, z1, cut) => {
  const dx = Math.min(x - x0, x1 - x), dz = Math.min(z - z0, z1 - z);
  return dx + dz < cut;
};
function buildMgBase() {
  const g = new VoxelGrid();
  // 底層深鐵板 30×30（y0）
  for (let x = -15; x <= 14; x++) for (let z = -15; z <= 14; z++) if (!chamfer(x, z, -15, 14, -15, 14, 2)) g.set(x, 0, z, C.ironD);
  // 寬石磚基座 28×28（y1..4），交錯明暗磚縫＋深色磚縫
  for (let y = 1; y <= 4; y++) for (let x = -14; x <= 13; x++) for (let z = -14; z <= 13; z++) {
    if (chamfer(x, z, -14, 13, -14, 13, 1)) continue;
    const edge = x === -14 || x === 13 || z === -14 || z === 13;
    const course = y === 2 && ((x + 14) % 6 === 0 || (z + 14) % 6 === 0);
    const brick = ((Math.floor((x + 14) / 3) + Math.floor((z + 14) / 3) + y) & 1) ? C.stone : C.stoneL;
    g.set(x, y, z, edge || course ? C.stoneD : brick);
  }
  // 深鐵腰線
  for (let x = -14; x <= 13; x++) for (const z of [-14, 13]) if (Math.abs(x + 0.5) < 12) g.set(x, 3, z, C.iron);
  for (let z = -14; z <= 13; z++) for (const x of [-14, 13]) if (Math.abs(z + 0.5) < 12) g.set(x, 3, z, C.iron);
  // 四角加固鐵腳（3×3，y0..6，頂端黃銅鉚釘）
  for (const [cx, cz] of [[-15, -15], [12, -15], [-15, 12], [12, 12]]) {
    for (let x = cx; x <= cx + 2; x++) for (let z = cz; z <= cz + 2; z++) {
      if ((x === cx || x === cx + 2) && (z === cz || z === cz + 2) && (Math.abs(x + 0.5) > 15.5 || Math.abs(z + 0.5) > 15.5)) continue;
      g.box(x, 0, z, x, 6, z, C.iron);
      g.set(x, 6, z, C.ironL);
    }
    g.set(cx + 1, 7, cz + 1, C.brass);
  }
  // 矮壯石鐵鼓座 22×22（y5..8），切角
  for (let y = 5; y <= 8; y++) for (let x = -11; x <= 10; x++) for (let z = -11; z <= 10; z++) {
    if (chamfer(x, z, -11, 10, -11, 10, 2)) continue;
    const corner = chamfer(x, z, -11, 10, -11, 10, 4);
    let col = corner ? C.stoneD : (((Math.floor((x + 14) / 3) + y) & 1) ? C.stone : C.stoneL);
    if (y === 5 || y === 8) col = corner ? C.stoneD : C.stoneD; // 上下石縫
    g.set(x, y, z, col);
  }
  // 鐵箍 y9（24×24 外凸），四面中央嵌黃銅鉚釘
  for (let x = -12; x <= 11; x++) for (let z = -12; z <= 11; z++) {
    if (chamfer(x, z, -12, 11, -12, 11, 2)) continue;
    const rim = x === -12 || x === 11 || z === -12 || z === 11 || chamfer(x, z, -12, 11, -12, 11, 3);
    g.set(x, 9, z, rim ? C.iron : C.ironL);
  }
  for (const [x, z] of [[-2, -12], [-1, -12], [0, -12], [1, -12], [-2, 11], [-1, 11], [0, 11], [1, 11],
    [-12, -2], [-12, -1], [-12, 0], [-12, 1], [11, -2], [11, -1], [11, 0], [11, 1]]) g.set(x, 9, z, C.brass);
  // 四向短斜角支撐肋條（從基座頂往鼓座逐層收束）
  for (let i = 0; i < 3; i++) {
    const y0 = 5 + i, out = 13 - i;
    for (let w = -3; w <= 2; w++) for (let d = out - 1; d <= out; d++) {
      const col = i === 2 ? C.ironL : (i & 1 ? C.stoneD : C.stone);
      g.box(w, y0, d, w, y0, d, col);
      g.box(w, y0, -d - 1, w, y0, -d - 1, col);
      g.box(d, y0, w, d, y0, w, col);
      g.box(-d - 1, y0, w, -d - 1, y0, w, col);
    }
  }
  // 外擴平台 y10..11：鐵板 26×26 ＋ 石磚 24×24
  for (let x = -13; x <= 12; x++) for (let z = -13; z <= 12; z++) if (!chamfer(x, z, -13, 12, -13, 12, 2)) g.set(x, 10, z, C.iron);
  for (let x = -12; x <= 11; x++) for (let z = -12; z <= 11; z++) {
    if (chamfer(x, z, -12, 11, -12, 11, 2)) continue;
    const edge = x === -12 || x === 11 || z === -12 || z === 11;
    g.set(x, 11, z, edge ? C.stoneD : (((Math.floor((x + 14) / 3) + Math.floor((z + 14) / 3)) & 1) ? C.stone : C.stoneL));
  }
  // 厚黃銅轉盤 y12..14（三層，外圈黃銅、內圈鐵）
  for (let y = 12; y <= 14; y++) for (let x = -11; x <= 10; x++) for (let z = -11; z <= 10; z++) {
    const r = Math.hypot(x + 0.5, z + 0.5);
    if (r > 11.2) continue;
    let col = r > 9.0 ? (y === 13 ? C.brassL : C.brass) : (y === 14 ? C.ironL : C.iron);
    if (r > 9.0 && y === 12) col = C.brassD;
    g.set(x, y, z, col);
  }
  // 轉盤外圈黃銅鉚釘
  for (const [x, z] of [[-1, -11], [0, -11], [-1, 10], [0, 10], [-11, -1], [-11, 0], [10, -1], [10, 0]]) g.set(x, 14, z, C.brassL);
  return g;
}

// 砲塔本體：以轉軸中心為格角 0；區域座標 y=0 為旋轉座圈底（絕對 y=MG_HEAD_CELL）
function buildMgHead() {
  const g = new VoxelGrid();
  // 旋轉座圈（兩層）
  for (let x = -10; x <= 9; x++) for (let z = -10; z <= 9; z++) if (Math.hypot(x + 0.5, z + 0.5) <= 10.0) g.set(x, 0, z, C.ironD);
  for (let x = -9; x <= 8; x++) for (let z = -9; z <= 8; z++) if (Math.hypot(x + 0.5, z + 0.5) <= 9.0) g.set(x, 1, z, C.iron);
  // 大顆厚實砲頭裝甲箱：22 寬 × 20 深（z -10..9），y2..19，切角 2
  const X0 = -11, X1 = 10, Z0 = -10, Z1 = 9;
  for (let y = 2; y <= 19; y++) for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) {
    if (chamfer(x, z, X0, X1, Z0, Z1, 2)) continue;
    let col = C.steel;
    if (y === 2) col = C.steelD;
    if (y === 19) col = C.steelL;
    if (y === 10 && (x <= X0 + 1 || x >= X1 - 1 || z <= Z0 + 1 || z >= Z1 - 1)) col = C.steelD; // 裝甲分縫
    if (chamfer(x, z, X0, X1, Z0, Z1, 3) && y > 2 && y < 19) col = y === 10 ? C.steelD : C.steelD; // 切角邊深色
    g.set(x, y, z, col);
  }
  // 前方裝甲護盾（z=10..11），中間留加粗雙管出口
  for (let dz = 10; dz <= 11; dz++) for (let y = 3; y <= 18; y++) for (let x = -9; x <= 8; x++) {
    let col = dz === 11 ? C.steel : C.steelD;
    if (y === 18) col = C.steelL;
    if (x === -9 || x === 8) col = C.steelD;
    g.set(x, y, dz, col);
  }
  for (const bx of [-8, 2]) for (let dz = 10; dz <= 11; dz++) g.clear(bx, 6, dz, bx + 5, 11, dz);
  // 護盾黃銅下緣
  for (let x = -8; x <= 7; x++) g.set(x, 3, 11, C.brassD);
  // 20261223af 方案 A：移除正面青色雙眼，改為傾斜裝甲散熱柵欄（斜條紋百葉＋深灰金屬暗槽＋黃銅框與鉚釘）
  {
    const GX0 = -8, GX1 = 7;
    // 內層深灰金屬暗槽（護盾表面 z=11 改為暗槽底色），外框一圈鐵框
    for (let y = 12; y <= 18; y++) for (let x = GX0 - 1; x <= GX1 + 1; x++) {
      const frame = y === 12 || y === 18 || x === GX0 - 1 || x === GX1 + 1;
      g.set(x, y, 11, frame ? C.iron : C.vent);
    }
    // 黃銅鉚釘：外框四角
    for (const [x, y] of [[GX0 - 1, 12], [GX1 + 1, 12], [GX0 - 1, 18], [GX1 + 1, 18]]) g.set(x, y, 11, C.brassL);
    // 立體斜向百葉：凸出到 z=12，每條斜葉寬 2 格、間距 4 格（斜度 = 每往上一層往右移一格）
    for (let y = 13; y <= 17; y++) for (let x = GX0; x <= GX1; x++) {
      const k = (((x - y) % 4) + 4) % 4;
      if (k < 2) g.set(x, y, 12, k === 0 ? C.ironL : C.iron); // 斜葉上緣亮、下緣暗 → 立體百葉感
      else if (k === 2 && y % 2 === 1) g.set(x, y, 11, C.ember); // 暗槽深處微暖紅散熱微光
    }
    // 柵欄上緣外凸遮簷（裝甲眉簷）
    for (let x = GX0 - 1; x <= GX1 + 1; x++) g.set(x, 18, 12, C.ironD);
  }
  // 黃銅頂緣飾條一圈
  for (let x = X0; x <= X1; x++) for (let z = Z0; z <= Z1; z++) {
    if (chamfer(x, z, X0, X1, Z0, Z1, 2)) continue;
    const rim = x <= X0 + 1 || x >= X1 - 1 || z <= Z0 + 1 || z >= Z1 - 1;
    if (rim && !chamfer(x, z, X0, X1, Z0, Z1, 3)) g.set(x, 19, z, C.brass);
  }
  for (let x = -9; x <= 8; x++) { g.set(x, 19, 10, C.brass); g.set(x, 19, 11, C.brass); }
  // 黃銅鉚釘（頂部四角）
  for (const [x, z] of [[-9, -8], [8, -8], [-9, 7], [8, 7]]) g.set(x, 20, z, C.brassL);
  // 頂部艙蓋
  g.box(-4, 20, -6, 3, 20, 0, C.steelD);
  g.box(-3, 21, -5, 2, 21, -1, C.steel);
  g.box(-1, 22, -4, 0, 22, -2, C.ironL);
  // 頂部加大青色光學水晶核心（發光）4×4，外圈黃銅座
  for (let x = -4; x <= 3; x++) for (let z = 2; z <= 8; z++) {
    const inner = x >= -3 && x <= 2 && z >= 3 && z <= 7;
    g.set(x, 20, z, inner ? C.ironD : C.brassD);
  }
  for (let y = 21; y <= 22; y++) for (let x = -3; x <= 2; x++) for (let z = 3; z <= 7; z++) {
    if ((x === -3 || x === 2) && (z === 3 || z === 7)) continue;
    g.set(x, y, z, C.cyan, true);
  }
  g.box(-2, 23, 4, 1, 25, 6, C.cyanL, true); // 頂端水晶加高 2 格，總高維持 41 格（turretTop≈4.80）
  g.set(-2, 22, 7, C.cyanL, true); g.set(-1, 22, 7, C.cyanL, true);
  // 20261223af 移除側面青色能量核心（由雙側旋轉彈鼓的安裝座取代）
  // 後方散熱排氣口
  for (let y = 4; y <= 17; y++) for (let x = -6; x <= 5; x++) g.set(x, y, Z0, (y % 3 === 0) ? C.ironD : C.vent);
  g.box(-7, 4, Z0 - 1, 6, 4, Z0 - 1, C.ironD);
  g.box(-7, 17, Z0 - 1, 6, 17, Z0 - 1, C.ironD);
  for (let y = 5; y <= 16; y++) { g.set(-7, y, Z0 - 1, C.iron); g.set(6, y, Z0 - 1, C.iron); }
  // 20261223af 方案 A：移除側面綠色彈藥箱與子彈鍊，改為左右對稱的大型體素圓柱旋轉彈鼓
  // 彈鼓軸心沿 x，圓面朝側面；深灰／鐵灰鼓殼＋黃銅中心軸＋外圈銅金子彈帶＋上方進彈槽連入砲頭
  for (const side of [-1, 1]) {
    const xa = side < 0 ? -19 : 12, xb = side < 0 ? -14 : 17; // 鼓身 6 格厚
    const xo = side < 0 ? xa : xb;       // 外側圓面
    const xi = side < 0 ? xb : xa;       // 內側
    const cy = 10.5, cz = -0.5, R = 7.0;
    const rr = (y, z) => Math.hypot(y + 0.5 - cy, z + 0.5 - cz);
    for (let x = xa; x <= xb; x++) for (let y = 3; y <= 18; y++) for (let z = -8; z <= 7; z++) {
      const r = rr(y, z);
      if (r > R) continue;
      const outer = x === xo, inner = x === xi;
      const ang = Math.atan2(y + 0.5 - cy, z + 0.5 - cz);
      let col;
      if (r > R - 1.1) col = (x === xa || x === xb) ? C.ironD : C.iron;     // 鼓殼外緣
      else if (outer || inner) {
        if (r < 1.7) col = C.brassL;                                         // 黃銅中心軸
        else if (r < 2.6) col = C.brassD;                                    // 軸座
        else if (r > 4.3 && r < 5.6) col = ((Math.floor(((ang + Math.PI) / (Math.PI * 2)) * 16) & 1) ? C.bullet : C.brassD); // 外圈銅金子彈帶
        else { const sp = Math.floor(((ang + Math.PI) / (Math.PI * 2)) * 8) & 1; col = sp ? C.ironL : C.iron; } // 放射狀鼓面分格
      } else col = ((x + y) & 1) ? C.iron : C.ironD;                          // 鼓身側面
      g.set(x, y, z, col);
    }
    // 黃銅中心軸往外凸出 1 格
    const xax = side < 0 ? xa - 1 : xb + 1;
    for (let y = 9; y <= 11; y++) for (let z = -2; z <= 1; z++) if (rr(y, z) < 1.6) g.set(xax, y, z, C.brass);
    // 安裝座：彈鼓內側與砲頭側面之間的鐵灰支架
    const xm0 = side < 0 ? -13 : 11, xm1 = side < 0 ? -12 : 12;
    for (let x = xm0; x <= xm1; x++) for (let y = 7; y <= 14; y++) for (let z = -4; z <= 3; z++) {
      if ((y === 7 || y === 14) && (z === -4 || z === 3)) continue;
      g.set(x, y, z, (y === 7 || y === 14) ? C.ironD : C.iron);
    }
    for (let x = xm0; x <= xm1; x++) { g.set(x, 10, -4, C.brassD); g.set(x, 11, -4, C.brassD); g.set(x, 10, 3, C.brassD); g.set(x, 11, 3, C.brassD); }
    // 進彈槽：從彈鼓前上方沿鼓身外側往前伸出，再往內彎入砲頭側面（前側進彈口），槽內露出銅金子彈
    const xt0 = side < 0 ? -19 : 12, xt1 = side < 0 ? -13 : 18; // 與鼓身外側齊平、內側接到支架
    for (let x = xt0; x <= xt1; x++) {
      for (let z = 4; z <= 7; z++) {
        for (let y = 12; y <= 15; y++) {
          const wall = z === 4 || z === 7, floor = y === 12, lip = y === 15;
          if (wall && lip) g.set(x, y, z, C.ironD);          // 槽口上緣
          else if (wall) g.set(x, y, z, y === 12 ? C.ironD : C.ironL); // 兩側槽壁
          else if (floor) g.set(x, y, z, C.ironD);
          else if (y === 13) g.set(x, y, z, (x & 1) ? C.bullet : C.brassD); // 子彈帶：銅金彈殼＋黃銅鍊節
          else g.set(x, y, z, (x & 1) ? C.bulletTip : C.brassD);            // 子彈紅色彈尖
        }
      }
    }
    // 進彈槽外端面：露出一排銅金子彈（側面看也清楚）
    const xoe = side < 0 ? xt0 : xt1;
    for (let z = 5; z <= 6; z++) { g.set(xoe, 13, z, C.bullet); g.set(xoe, 14, z, C.bulletTip); }
    // 進彈口：砲頭側面的黃銅入彈框
    const xin0 = side < 0 ? -12 : 11, xin1 = side < 0 ? -11 : 12;
    for (let x = xin0; x <= xin1; x++) for (let z = 3; z <= 8; z++) { g.set(x, 11, z, C.brassD); g.set(x, 16, z, C.brassD); }
    for (let x = xin0; x <= xin1; x++) for (let y = 12; y <= 15; y++) { g.set(x, y, 3, C.brass); g.set(x, y, 8, C.brass); }
  }
  return g;
}

// 雙管：區域座標；加粗（每根 6 寬）加長，砲管中心 y≈8.5，從護盾前 z=12 延伸
function buildMgBarrels() {
  const g = new VoxelGrid();
  for (const bx of [-8, 2]) { // 每根 6 寬：bx..bx+5，中心 bx+2.5
    // 根部加粗護套
    for (let y = 5; y <= 12; y++) for (let x = bx - 1; x <= bx + 6; x++) {
      if ((y === 5 || y === 12) && (x === bx - 1 || x === bx + 6)) continue;
      g.box(x, y, 11, x, y, 13, C.ironD);
    }
    // 砲管主體 4 寬（bx+1..bx+4），階梯狀散熱環
    for (let z = 14; z <= 26; z++) {
      const ring = (z === 15 || z === 19 || z === 23);
      for (let y = 6; y <= 11; y++) for (let x = bx; x <= bx + 5; x++) {
        if ((y === 6 || y === 11) && (x === bx || x === bx + 5)) continue; // 八角形切角
        g.set(x, y, z, ring ? C.ironL : C.iron);
      }
      if (ring) {
        g.box(bx + 2, 12, z, bx + 3, 12, z, C.ironD); g.box(bx + 2, 5, z, bx + 3, 5, z, C.ironD);
        g.box(bx - 1, 8, z, bx - 1, 9, z, C.ironD); g.box(bx + 6, 8, z, bx + 6, 9, z, C.ironD);
      }
    }
    // 黃銅槍口制退器（兩段）
    for (let z = 27; z <= 29; z++) for (let y = 5; y <= 12; y++) for (let x = bx - 1; x <= bx + 6; x++) {
      if ((y === 5 || y === 12) && (x === bx - 1 || x === bx + 6)) continue;
      g.set(x, y, z, z === 27 ? C.brassL : (z === 29 ? C.brassD : C.brass));
    }
    // 制退器側面排氣孔
    for (const x of [bx - 1, bx + 6]) for (const z of [28]) { g.set(x, 8, z, C.black); g.set(x, 9, z, C.black); }
    // 黑色空心槍口：正面中心挖深
    for (let y = 8; y <= 9; y++) for (let x = bx + 2; x <= bx + 3; x++) { g.del(x, y, 29); g.del(x, y, 28); g.del(x, y, 27); g.del(x, y, 26); }
    for (let y = 8; y <= 9; y++) for (let x = bx + 2; x <= bx + 3; x++) g.set(x, y, 25, C.black);
  }
  // 雙管制退器之間的連接塊
  g.box(-2, 7, 27, 1, 10, 28, C.ironD);
  return g;
}


// 通用：以 (cx, cy) 為圓心、軸沿 z 的圓柱（砲管），z0..z1
function cylZ(g, cx, cy, z0, z1, R, colFn) {
  const r0 = Math.ceil(cx - R - 1), r1 = Math.floor(cx + R + 1), y0 = Math.ceil(cy - R - 1), y1 = Math.floor(cy + R + 1);
  for (let z = z0; z <= z1; z++) for (let x = r0; x <= r1; x++) for (let y = y0; y <= y1; y++) {
    const r = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
    if (r > R) continue;
    const c = colFn(x, y, z, r, R);
    if (c == null) continue;
    if (Array.isArray(c)) g.set(x, y, z, c[0], !!c[1]); else g.set(x, y, z, c);
  }
}

// ---------------------------------------------------------------- 20261224 v2 機槍塔 Lv.5 分支「徹底重設計」（重裝軍事風）
// 恩楷回饋：上一版分支只換配件、同一顆方頭 → A/B/C/D 各自獨立的底座、頭型、武裝架構與輪廓
// A 加特林：低矮寬體外露重型火神砲座｜B 抑制槍：高聳修長戰術電子壓制砲台
// C 戰鬥機：重裝航母甲板＋雙尾翼戰機＋側邊雷達塔台｜D 金幣槍：厚重裝甲金庫碉堡＋雙肩掛砲
const CM = {
  od: 0x5c6a36, odL: 0x74844a, odD: 0x424d26,          // 軍綠
  dk: 0x3a4149, dkL: 0x525b65, dkD: 0x262b31,          // 深鐵
  st: 0x6d7680, stL: 0x8b949e, stD: 0x4f5760,          // 鋼灰
  conc: 0x8f9194, concL: 0xa8aaad, concD: 0x6c6e72,    // 鋼筋混凝土
  br: 0xd9a93e, brL: 0xf2cc62, brD: 0x9c7622,          // 黃銅
  tip: 0xc9462c,                                       // 彈尖紅
  hz: 0xe2b321, hzK: 0x1d2024,                         // 黃黑警示
  blk: 0x121519, vent: 0x1f252c,
  // A
  // B 戰術青藍
  cy: 0x35d8ff, cyL: 0xa6f2ff, bl: 0x2c6f9c, blD: 0x1f4f72,
  // C
  deck: 0x454c56, deckL: 0x59616c, white: 0xeef2f5, jet: 0x7b858f, jetL: 0x9aa4ad, jetD: 0x565f69, canopy: 0xf0a32c, canopyL: 0xffcf70,
  red: 0xe03a2f, green: 0x3ddc6a,
  // D
  gd: 0xe0b23c, gdL: 0xf6d878, gdD: 0xa37d1e, vault: 0x4b535c, vaultL: 0x666f79, vaultD: 0x333a42,
};

// ---- 小工具 ----
const hzc = (i) => (((Math.floor(i / 2)) & 1) ? CM.hzK : CM.hz);
function discY(g, cx, cz, y0, y1, R, colFn) {
  for (let y = y0; y <= y1; y++) for (let x = Math.floor(cx - R - 1); x <= Math.ceil(cx + R + 1); x++) for (let z = Math.floor(cz - R - 1); z <= Math.ceil(cz + R + 1); z++) {
    const r = Math.hypot(x + 0.5 - cx, z + 0.5 - cz);
    if (r > R) continue;
    const c = typeof colFn === 'function' ? colFn(x, y, z, r, R) : colFn;
    if (c != null) g.set(x, y, z, c);
  }
}
// 軸沿 x 的圓柱（彈鼓／馬達）
function cylX(g, cy, cz, x0, x1, R, colFn) {
  for (let x = x0; x <= x1; x++) for (let y = Math.floor(cy - R - 1); y <= Math.ceil(cy + R + 1); y++) for (let z = Math.floor(cz - R - 1); z <= Math.ceil(cz + R + 1); z++) {
    const r = Math.hypot(y + 0.5 - cy, z + 0.5 - cz);
    if (r > R) continue;
    const c = typeof colFn === 'function' ? colFn(x, y, z, r, R) : colFn;
    if (c != null) g.set(x, y, z, c);
  }
}
// 在 +z 正面（面向 +z 的表面）畫圓：以 (cx, cy) 為圓心
function discFront(g, cx, cy, z, R, colFn, rMin = 0) {
  for (let x = Math.floor(cx - R - 1); x <= Math.ceil(cx + R + 1); x++) for (let y = Math.floor(cy - R - 1); y <= Math.ceil(cy + R + 1); y++) {
    const r = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
    if (r > R || r < rMin) continue;
    const c = typeof colFn === 'function' ? colFn(x, y, r, R) : colFn;
    if (c != null) g.set(x, y, z, c);
  }
}
// 切角矩形填色（每層）
function chamBox(g, x0, y0, z0, x1, y1, z1, cut, colFn) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    if (cut && chamfer(x, z, x0, x1, z0, z1, cut)) continue;
    const c = typeof colFn === 'function' ? colFn(x, y, z) : colFn;
    if (c != null) g.set(x, y, z, c);
  }
}

// ================================================================ A 加特林：低矮寬體・外露重型火神砲座
const A_BASE_TOP = 9;   // 底座佔 y0..8
function buildMgABaseV2() {
  const g = new VoxelGrid();
  // 超寬裝甲底盤 38×32（低趴）
  chamBox(g, -19, 0, -16, 18, 0, 15, 3, CM.dkD);
  chamBox(g, -18, 1, -15, 17, 3, 14, 2, (x, y, z) => {
    const edge = x <= -17 || x >= 16 || z <= -14 || z >= 13;
    if (edge && y === 2) return hzc(x + z);             // 側裙黃黑警示條
    return edge ? CM.dk : ((y === 1) ? CM.odD : CM.od);
  });
  // 上階裝甲板（收窄）＋鉚釘
  chamBox(g, -15, 4, -12, 14, 5, 11, 2, (x, y, z) => {
    const edge = x <= -14 || x >= 13 || z <= -11 || z >= 10;
    if (y === 5) return edge ? CM.dkL : CM.odL;
    return edge ? CM.odD : CM.od;
  });
  for (const [x, z] of [[-14, -11], [13, -11], [-14, 10], [13, 10], [-14, 0], [13, 0], [0, 10], [0, -11]]) g.set(x, 5, z, CM.br);
  // 兩側外掛彈藥箱（寬肩）
  for (const s of [-1, 1]) {
    const xa = s < 0 ? -21 : 16, xb = s < 0 ? -16 : 21;
    chamBox(g, xa, 1, -9, xb, 6, 4, 0, (x, y, z) => {
      if (y === 6) return CM.odL;
      if (y === 4) return CM.odD;
      if ((z === -9 || z === 4) && (x === xa || x === xb)) return CM.dk;
      return CM.od;
    });
    const xo = s < 0 ? xa : xb;
    for (let z = -7; z <= 2; z++) if (z % 3 !== 0) g.set(xo, 5, z, CM.brD); // 外側提把扣
    g.box(xa + 1, 7, -4, xb - 1, 7, -2, CM.dk);   // 箱頂提把
  }
  // 正面斜裝甲板（擋彈）＋白色識別編號
  for (let y = 4; y <= 7; y++) for (let x = -10; x <= 9; x++) {
    const z = 12 + Math.floor((7 - y) / 2);
    g.set(x, y, z, y === 7 ? CM.stL : CM.st);
    if (y < 7) g.set(x, y, z + 1, y === 4 ? CM.dkD : CM.stD);
  }
  // 重型旋轉座圈
  discY(g, 0, 0, 6, 7, 11.5, (x, y, z, r) => r > 10.3 ? CM.dkD : (y === 7 ? CM.dkL : CM.dk));
  discY(g, 0, 0, 8, 8, 10.0, (x, y, z, r) => r > 8.8 ? CM.brD : CM.dk);
  return g;
}
const A_CY = 9.5; // 砲管中心高（區域座標）
function buildMgAHeadV2() {
  const g = new VoxelGrid();
  // 旋轉座
  discY(g, 0, 0, 0, 1, 9.5, (x, y, z, r) => r > 8.3 ? CM.dkD : CM.dk);
  // 中央砲架機匣（低矮）
  chamBox(g, -8, 2, -8, 7, 8, 9, 1, (x, y, z) => y === 8 ? CM.odL : (y === 2 ? CM.odD : CM.od));
  // 開放式防彈護盾砲架：左右兩片外傾裝甲盾（盾頂外側較高）
  for (const s of [-1, 1]) {
    const xa = s < 0 ? -15 : 12, xb = s < 0 ? -12 : 15;
    for (let z = -7; z <= 12; z++) {
      const top = z >= 9 ? 13 : 16;            // 前段盾面降低，露出砲管
      for (let x = xa; x <= xb; x++) for (let y = 2; y <= top; y++) {
        const outer = x === (s < 0 ? xa : xb);
        let col = CM.st;
        if (y === top) col = CM.stL;
        if (y === 2) col = CM.dkD;
        if (z === 12 || z === -7) col = CM.stD;
        if (outer && y >= 5 && y <= 6) col = hzc(z);
        g.set(x, y, z, col);
      }
      // 盾頂外傾折邊
      g.set(s < 0 ? xa - 1 : xb + 1, top, z, CM.stD);
    }
    // 盾面鉚釘
    const xo = s < 0 ? xa : xb;
    for (const z of [-5, 0, 5, 10]) { g.set(xo, 4, z, CM.brD); g.set(xo, 11, z, CM.brD); }
    // 盾與機匣之間的支架
    for (let x = s < 0 ? -11 : 8; x <= (s < 0 ? -9 : 11); x++) g.box(x, 3, -2, x, 7, 3, CM.dk);
  }
  // 砲架耳軸（兩側圓軸）
  for (const s of [-1, 1]) cylX(g, A_CY, 1, s < 0 ? -12 : 8, s < 0 ? -8 : 12, 3.2, (x, y, z, r) => r < 1.4 ? CM.br : CM.dk);
  // 後方傾斜超大容積戰術彈藥箱（往後上揚的斜頂）
  for (let z = -21; z <= -8; z++) {
    const top = 10 + Math.floor((-8 - z) / 3);   // 越往後越高
    for (let x = -11; x <= 10; x++) for (let y = 2; y <= top; y++) {
      let col = CM.od;
      if (y === top) col = CM.odL;
      if (x === -11 || x === 10) col = y === top ? CM.odL : CM.odD;
      if (z === -21) col = CM.odD;
      if (y === 6) col = x === -11 || x === 10 || z === -21 ? CM.dkD : CM.odD; // 箱身分縫
      g.set(x, y, z, col);
    }
    // 斜頂兩側黃色識別條
    g.set(-11, top, z, CM.hz); g.set(10, top, z, CM.hz);
  }
  // 彈箱背面：鉸鏈＋扣鎖＋提把
  for (const x of [-8, 7]) g.box(x, 8, -22, x + 1, 9, -22, CM.dk);
  g.box(-1, 5, -22, 0, 7, -22, CM.brD);
  g.box(-3, 15, -19, 2, 15, -18, CM.dk); g.box(-3, 14, -19, -3, 14, -18, CM.dk); g.box(2, 14, -19, 2, 14, -18, CM.dk);
  // 彈箱正面出彈口（朝機匣）
  g.box(-4, 7, -8, 9, 10, -7, CM.dk);
  // 左側重型電動馬達（驅動火神砲旋轉）＋散熱排風口
  cylX(g, 6.5, -3, -20, -15, 4.2, (x, y, z, r) => {
    if (x === -20 || x === -15) return r > 3 ? CM.dkD : CM.dkL;
    return (Math.round(z + 3) % 2 === 0) ? CM.dk : CM.dkD;   // 馬達散熱鰭
  });
  cylX(g, 6.5, -3, -21, -21, 1.6, CM.brD);
  g.box(-19, 10, -5, -16, 11, -1, CM.dkD);          // 馬達頂接線盒
  g.set(-18, 12, -3, CM.red, true);                  // 電源指示燈
  // 馬達下方排風口格柵
  for (let z = -7; z <= 1; z++) for (let y = 1; y <= 2; y++) g.set(-16, y, z, (z & 1) ? CM.vent : CM.dkL);
  // 立體黃銅子彈鏈：從彈箱右側出彈口 → 往右外繞 → 往前 → 進入機身右側進彈口
  const belt = [];
  for (let x = 9; x <= 16; x++) belt.push([x, 9, -8]);
  for (let z = -7; z <= 3; z++) belt.push([16, 9 - Math.round((z + 7) * 0.15), z]);
  for (let x = 15; x >= 8; x--) belt.push([x, 7, 4]);
  belt.forEach(([x, y, z], i) => {
    // 每一節：黃銅彈殼 2 格高＋紅色彈尖，節與節之間深色鏈節
    const link = i & 1;
    g.set(x, y, z, link ? CM.brD : CM.br);
    g.set(x, y + 1, z, link ? CM.br : CM.brL);
    g.set(x, y + 2, z, link ? CM.dkD : CM.tip);
    g.set(x, y - 1, z, CM.dkD);
  });
  // 右側進彈口護罩
  g.box(7, 5, 2, 9, 9, 6, CM.dk);
  g.box(8, 6, 3, 10, 8, 5, CM.dkD);
  return g;
}
function buildMgABarrelsV2() {
  const g = new VoxelGrid();
  const cx = -0.5, cy = A_CY;
  // 旋轉槍管座（後鼓）
  cylZ(g, cx, cy, 8, 12, 7.4, (x, y, z, r) => (z === 8 || z === 12) ? CM.dkD : (r > 6.2 ? CM.dkL : CM.dk));
  // 砲管根部驅動齒輪
  cylZ(g, cx, cy, 9, 11, 8.0, (x, y, z, r) => r > 7.2 ? (((Math.floor(Math.atan2(y + 0.5 - cy, x + 0.5 - cx) * 6 / Math.PI) & 1)) ? CM.dkL : null) : null);
  // 六根超長外露槍管
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const bx = cx + Math.cos(a) * 4.0, by = cy + Math.sin(a) * 4.0;
    cylZ(g, bx, by, 12, 40, 1.7, (x, y, z, r) => z >= 39 ? CM.blk : ((z % 6 === 0) ? CM.stL : CM.st));
  }
  cylZ(g, cx, cy, 12, 36, 1.5, () => CM.dkD); // 中心軸
  // 多道散熱箍環
  for (const z of [18, 25, 32]) cylZ(g, cx, cy, z, z + 1, 6.3, (x, y, z, r) => r > 5.3 ? (z % 2 ? CM.dkD : CM.dk) : null);
  // 前束環＋黃銅槍口環
  cylZ(g, cx, cy, 37, 38, 6.3, (x, y, z, r) => r > 5.2 ? CM.brD : null);
  return g;
}

// ================================================================ B 抑制槍：高聳修長・戰術電子壓制狙擊砲台
const B_BASE_TOP = 24;  // 底座 y0..23
function buildMgBBaseV2() {
  const g = new VoxelGrid();
  // 四腳穩定支架：前後左右四向伸出的厚實斜撐腳（沿軸向，側面平整）＋方形腳掌＋地錨螺栓
  for (const [sx, sz] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
    for (let i = 0; i <= 12; i++) {
      const t = i / 12;
      const out = Math.round(4 + 12 * t);             // 離中心距離
      const yc = 13 - 10 * t;                          // 由柱身中段斜下
      const yTop = Math.round(yc + 1), yBot = Math.max(2, Math.round(yc - 1.5));
      for (let w = -2; w <= 1; w++) {
        const x = sx ? sx * out - (sx < 0 ? 1 : 0) : w;
        const z = sz ? sz * out - (sz < 0 ? 1 : 0) : w;
        for (let y = yBot; y <= yTop; y++) {
          const side = sx ? (w === -2 || w === 1) : (w === -2 || w === 1);
          g.set(x, y, z, y === yTop ? CM.st : (t > 0.85 ? CM.dk : (side ? CM.dkD : CM.stD)));
        }
      }
    }
    const fx = sx * 16, fz = sz * 16;
    const x0 = sx < 0 ? fx - 3 : sx > 0 ? fx - 2 : -3, x1 = sx < 0 ? fx + 1 : sx > 0 ? fx + 2 : 2;
    const z0 = sz < 0 ? fz - 3 : sz > 0 ? fz - 2 : -3, z1 = sz < 0 ? fz + 1 : sz > 0 ? fz + 2 : 2;
    chamBox(g, x0, 0, z0, x1, 1, z1, 1, (x, y, z) => y === 0 ? CM.dkD : CM.dk);
    g.set(sx < 0 ? x0 : sx > 0 ? x1 : 2, 2, sz < 0 ? z0 : sz > 0 ? z1 : 2, CM.brD); // 地錨螺栓
  }
  // 中央八角形精密哨塔柱
  chamBox(g, -7, 0, -7, 6, 2, 5, 2, (x, y, z) => y === 0 ? CM.dkD : CM.dk);
  chamBox(g, -5, 3, -5, 4, 19, 3, 2, (x, y, z) => {
    const edge = x <= -4 || x >= 3 || z <= -4 || z >= 2;
    if (y === 7 || y === 14) return CM.dk;                 // 分段箍
    if (y === 8) return CM.bl;                             // 戰術青藍識別環
    return edge ? CM.stD : ((x + y) % 5 === 0 ? CM.stD : CM.st);
  });
  // 柱身正面檢修面板＋指示燈
  for (let y = 9; y <= 13; y++) for (let x = -2; x <= 1; x++) g.set(x, y, 3, CM.dkD);
  g.set(-1, 12, 3, CM.cy, true); g.set(0, 12, 3, CM.cy, true);
  // 柱頂外擴平台
  chamBox(g, -8, 20, -8, 7, 21, 6, 3, (x, y, z) => y === 21 ? CM.stL : CM.dk);
  chamBox(g, -7, 22, -7, 6, 22, 5, 2, CM.dkD);
  discY(g, 0, -0.5, 23, 23, 6.5, (x, y, z, r) => r > 5.5 ? CM.brD : CM.dk);
  return g;
}
const B_CY = 8.5;
function buildMgBHeadV2() {
  const g = new VoxelGrid();
  discY(g, 0, -0.5, 0, 0, 6.0, CM.dkD);
  // 細長窄身斜角隱形裝甲砲塔：下寬上窄、前後斜削（多面體）
  for (let y = 1; y <= 15; y++) {
    const hw = y <= 3 ? 6 : y <= 10 ? 6 - Math.floor((y - 3) / 3) : 3;    // 半寬 6→3
    const zf = y <= 9 ? 9 - Math.floor(Math.max(0, y - 4) / 2) : 6;       // 正面斜削
    const zb = y <= 9 ? -11 + Math.floor(Math.max(0, y - 4) / 2) : -8;    // 背面斜削
    for (let x = -hw; x <= hw - 1; x++) for (let z = zb; z <= zf; z++) {
      const ax = Math.abs(x + 0.5);
      if (ax > hw - 1.2 && (z === zb || z === zf)) continue;            // 角切
      let col = CM.st;
      if (ax > hw - 1.2) col = CM.stD;            // 斜面稜線
      if (z === zf) col = CM.stL;
      if (z === zb) col = CM.stD;
      if (y === 1) col = CM.dkD;
      if (y === 6 && z !== zf) col = CM.dk;       // 裝甲分縫
      g.set(x, y, z, col);
    }
  }
  // 頂蓋
  chamBox(g, -3, 16, -7, 2, 16, 5, 1, CM.stL);
  // 側面戰術青藍識別條＋散熱縫
  for (let z = -7; z <= 4; z++) { g.set(-6, 4, z, CM.bl); g.set(5, 4, z, CM.bl); }
  for (let z = -6; z <= 0; z += 2) { g.set(-5, 9, z, CM.vent); g.set(4, 9, z, CM.vent); }
  // 正面瞄準感測窗（青藍發光窄縫）
  for (let x = -2; x <= 1; x++) g.set(x, 12, 7, CM.cy, true);
  // 兩側展開式大型戰術干擾翼／電磁脈衝陣列板
  for (const s of [-1, 1]) {
    const xa = s < 0 ? -19 : 6, xb = s < 0 ? -7 : 18;
    // 連接臂
    for (let x = s < 0 ? -8 : 5; x <= (s < 0 ? -6 : 7); x++) g.box(x, 7, -3, x, 9, 1, CM.dk);
    for (let x = xa; x <= xb; x++) for (let y = 3; y <= 14; y++) for (let z = -3; z <= -2; z++) {
      const outer = x === xa || x === xb, tb = y === 3 || y === 14;
      if ((outer && tb)) continue;                                  // 翼角切角
      let col = CM.dk;
      if (outer || tb) col = CM.stD;
      // 陣列板表面：電磁脈衝格點（側面朝 ±x? 板面朝 ±z）
      if (!outer && !tb && z === -2 && ((x + y) % 3 === 0) && y > 4 && y < 13) col = ((x * 7 + y * 3) % 5 === 0) ? CM.cyL : CM.cy;
      if (!outer && !tb && z === -2 && col === CM.dk) col = CM.dkL;
      g.set(x, y, z, typeof col === 'string' ? col : col);
    }
    // 發光格點改為 glow：重新標記
    for (let x = xa + 1; x <= xb - 1; x++) for (let y = 5; y <= 12; y++) {
      const c = g.cells.get(VoxelGrid.key(x, y, -2));
      if (c && (c.c === CM.cy || c.c === CM.cyL)) c.g = true;
    }
    // 翼頂小型天線
    const xo = s < 0 ? xa + 1 : xb - 1;
    g.box(xo, 15, -3, xo, 18, -3, CM.dkL);
    g.set(xo, 19, -3, CM.cy, true);
  }
  // 頂部高挑雙叉雷達／訊號壓制天線
  g.box(-2, 17, -4, 1, 18, -1, CM.dk);                // 天線座
  for (const x of [-3, 2]) {
    g.box(x, 18, -3, x, 31, -2, CM.stL);
    g.set(x, 32, -3, CM.cy, true); g.set(x, 32, -2, CM.cy, true);
  }
  for (const y of [22, 26, 30]) for (let x = -3; x <= 2; x++) g.box(x, y, -3, x, y, -2, y === 26 ? CM.bl : CM.dkL); // 橫樑
  g.box(-1, 19, -3, 0, 27, -2, CM.dkD);               // 中央饋線柱
  g.box(-1, 28, -3, 0, 28, -2, CM.cyL, true);
  return g;
}
function buildMgBBarrelsV2() {
  const g = new VoxelGrid();
  const cx = -0.5, cy = B_CY;
  // 根部護套
  cylZ(g, cx, cy, 6, 10, 4.4, (x, y, z, r) => r > 3.4 ? CM.dkD : CM.dk);
  // 內砲管
  cylZ(g, cx, cy, 10, 16, 2.4, (x, y, z) => (z % 3 === 0) ? CM.stL : CM.st);
  // 極長重型消音壓制砲管（八角形斷面）
  for (let z = 16; z <= 46; z++) for (let x = -5; x <= 4; x++) for (let y = 3; y <= 13; y++) {
    const dx = Math.abs(x + 0.5 - cx), dy = Math.abs(y + 0.5 - cy);
    if (dx > 4.5 || dy > 4.5 || dx + dy > 6.6) continue;
    let col = CM.dk;
    if (dx + dy > 5.4) col = CM.dkL;                   // 斜角面亮
    if (z === 16 || z === 46) col = CM.dkD;
    if (z % 6 === 0 && z < 44) col = CM.dkD;           // 分段環
    // 冷卻發光槽：左右兩側縱向凹槽
    if (dx > 3.6 && dy < 1.2 && z > 18 && z < 42 && z % 6 !== 0) col = (z % 3 === 0) ? CM.cyL : CM.cy;
    g.set(x, y, z, col, col === CM.cy || col === CM.cyL);
  }
  // 前段制退口（兩側排氣口）
  for (let z = 43; z <= 47; z++) for (let y = 5; y <= 11; y++) for (const x of [-6, 5]) g.set(x, y, z, (z === 44 || z === 46) ? CM.blk : CM.stD);
  for (let z = 47; z <= 47; z++) for (let x = -4; x <= 3; x++) for (let y = 4; y <= 12; y++) {
    const dx = Math.abs(x + 0.5 - cx), dy = Math.abs(y + 0.5 - cy);
    if (dx > 4.5 || dy > 4.5 || dx + dy > 6.6) continue;
    g.set(x, y, z, CM.stD);
  }
  // 黑色槍口
  for (let z = 45; z <= 47; z++) for (let x = -2; x <= 1; x++) for (let y = 7; y <= 10; y++) g.del(x, y, z);
  for (let x = -2; x <= 1; x++) for (let y = 7; y <= 10; y++) g.set(x, y, 44, CM.blk);
  return g;
}

// ================================================================ C 戰鬥機：重裝軍事航母甲板＋雙尾翼戰機＋側邊雷達塔台
function buildMgCBaseV2() {
  const g = new VoxelGrid();
  // 厚實鋼筋混凝土裝甲碉堡底座
  chamBox(g, -18, 0, -16, 17, 0, 15, 2, CM.dkD);
  chamBox(g, -17, 1, -15, 16, 8, 14, 2, (x, y, z) => {
    const edge = x <= -16 || x >= 15 || z <= -14 || z >= 13;
    const seam = (y === 4) || (y < 4 ? ((x + 17) % 7 === 0) : ((x + 20) % 7 === 0)) || ((z + 15) % 7 === 0 && y !== 4);
    if (y === 8) return CM.concD;
    if (edge && seam) return CM.concD;
    return seam ? CM.concD : (((x * 3 + z + y) % 7 === 0) ? CM.concL : CM.conc);
  });
  // 碉堡射擊孔（正面與側面）
  for (let x = -9; x <= 8; x += 6) for (let y = 4; y <= 5; y++) { g.box(x, y, 14, x + 2, y, 14, CM.blk); }
  for (let z = -8; z <= 7; z += 6) for (let y = 4; y <= 5; y++) { g.box(-17, y, z, -17, y, z + 2, CM.blk); g.box(16, y, z, 16, y, z + 2, CM.blk); }
  // 外凸裝甲腰線＋鉚釘
  chamBox(g, -18, 3, -16, 17, 3, 15, 2, (x, y, z) => {
    if (chamfer(x, z, -18, 17, -16, 15, 2)) return null;
    return ((x + z) % 4 === 0) ? CM.brD : CM.dk;
  });
  // 碉堡頂外擴甲板支撐
  return g;
}
const C_DECK_Y = 9;
function buildMgCPadV2() {
  const g = new VoxelGrid();
  const Y = C_DECK_Y;
  // 寬大航母飛行甲板（外懸，比碉堡更寬）
  chamBox(g, -22, Y, -18, 21, Y + 1, 18, 3, (x, y, z) => {
    if (y === Y) return CM.dkD;                         // 甲板底緣
    const ex = x <= -21 || x >= 20 || z <= -17 || z >= 17;
    if (ex) return hzc(x + z);                           // 黃黑警示邊線
    return ((x + z) % 9 === 0) ? CM.deckL : CM.deck;
  });
  const T = Y + 2; // 甲板表面上方一層（標線）
  // 跑道彈射軌道：兩條平行白線沿 z ＋ 中央虛線
  for (let z = -16; z <= 16; z++) { g.set(-6, Y + 1, z, CM.white); g.set(6, Y + 1, z, CM.white); if ((z & 3) < 2) g.set(0, Y + 1, z, CM.white); }
  // 清晰 H 標線（停機點，置於甲板前段）
  void T;
  for (let z = 0; z <= 7; z++) { for (const x of [-4, -3, 3, 4]) g.set(x, Y + 1, z, CM.white); }
  for (let x = -2; x <= 2; x++) for (const z of [3, 4]) g.set(x, Y + 1, z, CM.white);
  // 甲板尾端攔截索（橫向鋼索）
  for (const z of [-12, -15]) for (let x = -18; x <= 17; x++) if (Math.abs(x) > 6 || z === -15) g.set(x, Y + 1, z, CM.stD);
  // 甲板邊燈
  for (let z = -14; z <= 14; z += 4) { g.set(-20, Y + 2, z, CM.hz, true); g.set(19, Y + 2, z, CM.hz, true); }
  for (const x of [-12, 12]) { g.set(x, Y + 2, 16, CM.green, true); g.set(x, Y + 2, -17, CM.red, true); }
  // 側邊軍事指揮塔台（右側，不對稱）
  const X0 = 14, X1 = 21, Z0 = -16, Z1 = -8;
  chamBox(g, X0, Y + 2, Z0, X1, Y + 12, Z1, 1, (x, y, z) => {
    const edge = x === X0 || x === X1 || z === Z0 || z === Z1;
    if ((y === Y + 7 || y === Y + 8) && edge) return CM.cy;  // 塔台玻璃窗帶（不發光，反光藍）
    if (y === Y + 12) return CM.stL;
    return edge ? CM.st : CM.stD;
  });
  // 塔台頂外挑屋簷
  chamBox(g, X0 - 1, Y + 13, Z0 - 1, X1 + 1, Y + 13, Z1 + 1, 1, CM.dk);
  // 塔台門＋舷梯
  g.box(X0, Y + 2, -13, X0, Y + 5, -12, CM.dkD);
  // 通訊天線
  g.box(X1 - 1, Y + 14, Z0 + 1, X1 - 1, Y + 24, Z0 + 1, CM.stL);
  g.set(X1 - 1, Y + 25, Z0 + 1, CM.red, true);
  g.box(X1 - 3, Y + 21, Z0 + 1, X1 + 1, Y + 21, Z0 + 1, CM.dkL);
  // 左側甲板彈藥推車／飛彈架（小道具增加細節）
  chamBox(g, -20, Y + 2, -15, -16, Y + 3, -10, 0, (x, y, z) => y === Y + 3 ? CM.odL : CM.od);
  for (let z = -14; z <= -11; z++) g.set(-18, Y + 4, z, CM.stL);
  return g;
}
function buildMgCRadarV2() {
  // 旋轉雷達盤：以自身原點為旋轉中心，盤面朝 +z 略上仰
  const g = new VoxelGrid();
  g.box(-1, 0, -1, 0, 2, 0, CM.dk);          // 轉軸
  for (let x = -6; x <= 5; x++) for (let y = 2; y <= 9; y++) {
    const r = Math.hypot(x + 0.5, y - 5.5);
    if (r > 5.6) continue;
    const rim = r > 4.5;
    g.set(x, y, 0, rim ? CM.stL : ((x === -1 || y === 5 || Math.abs(r - 2.8) < 0.6) ? CM.stD : CM.st));
    if (r < 1.2) g.set(x, y, 1, CM.dkL);
  }
  g.set(-1, 5, 2, CM.cy, true); g.set(0, 5, 2, CM.cy, true); // 饋源
  return g;
}
function buildMgCJetV2() {
  const g = new VoxelGrid();
  const Y = C_DECK_Y + 4; // 機身底部
  const deckTop = C_DECK_Y + 2;
  // 起落架
  for (const [x, z] of [[-1, 8], [-7, -2], [6, -2]]) { g.box(x, deckTop, z, x, Y - 1, z, CM.stL); g.box(x, deckTop, z - 1, x, deckTop, z + 1, CM.blk); }
  // 機身（軍灰，前尖後收）
  for (let z = -12; z <= 12; z++) {
    const hw = z >= 10 ? 1 : z >= 7 ? 2 : z <= -11 ? 1 : 2;
    for (let x = -hw; x <= hw - 1 + (hw === 1 ? 1 : 0); x++) for (let y = Y; y <= Y + 3; y++) {
      if (y === Y + 3 && (z >= 9 || z <= -11)) continue;
      if (y === Y && hw === 2 && (x === -2 || x === 1) && z >= 8) continue;
      let col = y === Y + 3 ? CM.jetL : y === Y ? CM.jetD : CM.jet;
      if (z <= -10) col = CM.jetD;
      g.set(x, y, z, col);
    }
  }
  // 機身邊條（翼前緣延伸）
  for (let z = 1; z <= 8; z++) { g.set(-3, Y + 1, z, CM.jetD); g.set(2, Y + 1, z, CM.jetD); }
  g.box(-1, Y + 1, 13, 0, Y + 2, 14, CM.jetL);   // 機鼻
  g.set(-1, Y + 1, 15, CM.dkD); g.set(0, Y + 1, 15, CM.dkD); // 空速管
  // 橘黃駕駛艙罩
  g.box(-1, Y + 4, 3, 0, Y + 4, 7, CM.canopy);
  g.box(-1, Y + 5, 4, 0, Y + 5, 6, CM.canopyL);
  g.set(-1, Y + 4, 7, CM.canopyL); g.set(0, Y + 4, 7, CM.canopyL);
  // 後掠主翼
  for (let x = -15; x <= 14; x++) {
    const ax = Math.abs(x + 0.5);
    if (ax < 2) continue;
    const lead = 2 - Math.floor((ax - 2) * 0.55);      // 前緣後掠
    const trail = -4 - Math.floor((ax - 2) * 0.12);
    for (let z = trail; z <= lead; z++) {
      const tip = ax > 13.5;
      g.set(x, Y + 1, z, tip ? CM.hz : (z === lead ? CM.jetL : CM.jetD));
    }
  }
  // 翼下掛飛彈（左右各一）
  for (const mx of [-10, 9]) {
    g.box(mx, Y, -3, mx, Y, 0, CM.dk);                      // 掛架
    for (let z = -6; z <= 3; z++) for (let x = mx - 1; x <= mx; x++) for (let y = Y - 2; y <= Y - 1; y++) {
      g.set(x, y, z, z >= 3 ? CM.tip : (z <= -5 ? CM.dkD : CM.white));
    }
    for (const [x, y] of [[mx - 2, Y - 2], [mx + 1, Y - 1]]) { g.set(x, y, -6, CM.stL); g.set(x, y, -5, CM.stL); } // 尾翼
  }
  // 水平尾翼
  for (let x = -8; x <= 7; x++) for (let z = -13; z <= -10; z++) {
    if (Math.abs(x + 0.5) > 2 && z === -10 && Math.abs(x + 0.5) > 5) continue;
    g.set(x, Y + 2, z, CM.jetD);
  }
  // 雙尾翼（外傾雙垂直尾翼）
  for (const s of [-1, 1]) {
    for (let y = Y + 3; y <= Y + 9; y++) {
      const off = Math.floor((y - Y - 3) / 3);
      const x = s < 0 ? -4 - off : 3 + off;
      for (let z = -13; z <= -9 + Math.floor((Y + 9 - y) / 2); z++) {
        g.set(x, y, z, y >= Y + 8 ? CM.hz : (x === (s < 0 ? -4 - off : 3 + off) ? CM.jet : CM.jet));
        if (s < 0) g.set(x + 1, y, z, CM.jetD); else g.set(x - 1, y, z, CM.jetD);
      }
    }
  }
  // 雙引擎噴口
  for (const x of [-2, 1]) { g.box(x, Y + 1, -14, x, Y + 2, -13, CM.dkD); g.set(x, Y + 1, -14, CM.blk); }
  g.set(-1, Y + 1, -13, CM.dk); g.set(0, Y + 1, -13, CM.dk);
  return g;
}

// ================================================================ D 金幣槍：厚重裝甲金庫碉堡砲塔＋雙肩掛砲
const D_BASE_TOP = 12;
function buildMgDBaseV2() {
  const g = new VoxelGrid();
  // 厚重金庫鋼磚基座（八角）
  chamBox(g, -19, 0, -17, 18, 0, 16, 5, CM.dkD);
  chamBox(g, -18, 1, -16, 17, 8, 15, 5, (x, y, z) => {
    const edge = chamfer(x, z, -18, 17, -16, 15, 6) || x <= -18 || x >= 17 || z <= -16 || z >= 15;
    const seamH = y === 4 || y === 5;
    const seamV = (y < 4 ? ((x + 18) % 6 === 0) : ((x + 21) % 6 === 0)) || ((z + 16) % 6 === 0);
    if (seamH || (seamV && !edge)) return CM.vaultD;
    if (y === 8) return edge ? CM.vaultD : CM.vaultL;
    return edge ? CM.vaultD : (((x + z + y) & 1) ? CM.vault : CM.stD);
  });
  // 黃銅加固腰箍
  chamBox(g, -19, 5, -17, 18, 5, 16, 5, (x, y, z) => chamfer(x, z, -19, 18, -17, 16, 5) ? null : ((x + z) % 5 === 0 ? CM.gdL : CM.gdD));
  // 四角重型鉚接護角
  for (const [cx, cz] of [[-19, -17], [15, -17], [-19, 13], [15, 13]]) {
    chamBox(g, cx, 0, cz, cx + 3, 9, cz + 3, 1, (x, y, z) => y === 9 ? CM.brL : CM.dk);
  }
  // 上階金庫座
  chamBox(g, -14, 9, -12, 13, 10, 11, 4, (x, y, z) => y === 10 ? CM.vaultL : CM.vault);
  discY(g, 0, 0, 11, 11, 12.0, (x, y, z, r) => r > 10.8 ? CM.gdD : CM.dk);
  return g;
}
const D_CY = 15.5; // 肩砲中心高
function buildMgDHeadV2() {
  const g = new VoxelGrid();
  discY(g, 0, 0, 0, 1, 11.5, (x, y, z, r) => r > 10.3 ? CM.dkD : CM.dk);
  // 超厚實八角／梯形重裝金庫裝甲堡壘頭：下寬上窄梯形
  for (let y = 2; y <= 20; y++) {
    const inX = y >= 17 ? Math.floor((y - 16) / 2) : 0;     // 頂部梯形收窄
    const x0 = -14 + inX, x1 = 13 - inX, z0 = -12 + inX, z1 = 11 - Math.floor(inX / 2);
    for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
      if (chamfer(x, z, x0, x1, z0, z1, 5)) continue;        // 八角切角
      let col = CM.vault;
      if (chamfer(x, z, x0, x1, z0, z1, 6)) col = CM.vaultD;
      if (y === 2) col = CM.dkD;
      if (y === 20) col = CM.vaultL;
      if (y === 11) col = CM.vaultD;                         // 橫向裝甲縫
      if (z === z1 && !chamfer(x, z, x0, x1, z0, z1, 6)) col = y === 11 ? CM.vaultD : CM.vaultL; // 正面較亮
      g.set(x, y, z, col);
    }
  }
  // 正面厚重銀行金庫轉盤門（圓形門＋外圈螺栓＋轉盤把手）
  const DX = -0.5, DY = 10.5, FZ = 12;
  discFront(g, DX, DY, FZ, 8.2, (x, y, r) => r > 7.2 ? CM.gdD : (r > 6.4 ? CM.gd : CM.vaultL));
  discFront(g, DX, DY, FZ, 6.4, (x, y, r) => ((Math.floor((Math.atan2(y + 0.5 - DY, x + 0.5 - DX) + Math.PI) / (Math.PI / 6)) & 1) ? CM.vaultL : CM.vault));
  // 外圈螺栓
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    g.set(Math.round(DX + Math.cos(a) * 7.6 - 0.5), Math.round(DY + Math.sin(a) * 7.6 - 0.5), FZ, CM.gdL);
  }
  // 轉盤把手：中央轂＋十字輻條＋外環
  discFront(g, DX, DY, FZ + 1, 4.6, (x, y, r) => r > 3.6 ? CM.gd : null);
  for (let d = -4; d <= 4; d++) { g.set(Math.round(DX - 0.5) + (d > 0 ? 1 : 0) + (d < 0 ? d + 0 : 0), Math.round(DY - 0.5), FZ + 1, CM.gdL); }
  for (let x = -5; x <= 4; x++) g.set(x, 10, FZ + 1, CM.gdL);
  for (let y = 6; y <= 15; y++) { g.set(-1, y, FZ + 1, CM.gdL); g.set(0, y, FZ + 1, CM.gdL); }
  discFront(g, DX, DY, FZ + 1, 1.8, CM.brL);
  discFront(g, DX, DY, FZ + 2, 1.2, CM.gdD);
  // 門鉸鏈（右側）
  for (const y of [6, 14]) g.box(7, y, FZ, 9, y + 1, FZ + 1, CM.dk);
  // 左右對稱高架式裝甲肩部砲座
  for (const s of [-1, 1]) {
    const xa = s < 0 ? -21 : 14, xb = s < 0 ? -14 : 21;
    chamBox(g, xa, 11, -6, xb, 20, 7, 1, (x, y, z) => {
      const outer = x === xa || x === xb;
      if (y === 20) return CM.vaultL;
      if (y === 11) return CM.dkD;
      if (y === 12 && outer) return hzc(z);
      return outer ? CM.vaultD : CM.vault;
    });
    // 肩部黃銅飾條
    for (let z = -5; z <= 6; z++) g.set(s < 0 ? xa : xb, 18, z, CM.gdD);
    // 砲座耳軸
    cylX(g, D_CY, 1, s < 0 ? xa - 1 : xb + 1, s < 0 ? xa - 1 : xb + 1, 2.6, (x, y, z, r) => r < 1.3 ? CM.gdL : CM.dk);
    // 肩頂小型彈鼓
    cylX(g, 21.5, -1, s < 0 ? xa + 1 : xb - 3, s < 0 ? xa + 3 : xb - 1, 2.6, (x, y, z, r) => r > 1.8 ? CM.gdD : CM.dk);
  }
  // 頂部打開的裝甲戰利品貨櫃
  chamBox(g, -9, 21, -9, 8, 25, 4, 1, (x, y, z) => {
    const wall = x <= -8 || x >= 7 || z <= -8 || z >= 3;
    if (!wall && y > 22) return null;            // 內部挖空
    if (y === 25 && wall) return CM.gdD;
    return wall ? CM.vault : CM.vaultD;
  });
  // 掀開的貨櫃蓋（往後上方斜立）
  for (let i = 0; i <= 6; i++) for (let x = -9; x <= 8; x++) {
    g.set(x, 26 + i, -9 - Math.floor(i / 2), CM.vaultL);
    if (x === -9 || x === 8) g.set(x, 26 + i, -9 - Math.floor(i / 2), CM.gdD);
  }
  // 金條堆（交錯堆疊）＋金幣
  for (let layer = 0; layer < 3; layer++) {
    const y = 23 + layer * 2;
    for (let x = -7 + layer; x <= 6 - layer; x++) for (let z = -7; z <= 2; z++) {
      const inBar = layer % 2 === 0 ? (Math.floor((z + 7) / 3) < 3) : true;
      if (!inBar) continue;
      const stripe = layer % 2 === 0 ? ((z + 7) % 3 === 2) : ((x + 7) % 4 === 3);
      if (stripe) continue;
      g.set(x, y, z, CM.gdD); g.set(x, y + 1, z, (x + z) % 3 === 0 ? CM.gdL : CM.gd);
    }
  }
  // 溢出的金幣（貨櫃前緣垂下）
  for (const [x, y] of [[-5, 25], [-4, 25], [-4, 24], [3, 25], [4, 25]]) g.set(x, y, 4, CM.gdL);
  discFront(g, -6.5, 23.5, 4, 1.8, (x, y, r) => r > 1 ? CM.gdD : CM.gdL);
  discFront(g, 5.5, 23.5, 4, 1.8, (x, y, r) => r > 1 ? CM.gdD : CM.gdL);
  // 正面醒目的紅色雷射賞金標記瞄準器（門上方）
  g.box(-3, 17, 11, 2, 19, 13, CM.dk);
  g.box(-2, 18, 14, 1, 18, 15, CM.dkD);
  g.set(-1, 18, 16, CM.red, true); g.set(0, 18, 16, CM.red, true);
  g.set(-1, 18, 15, CM.red, true); g.set(0, 18, 15, CM.red, true);
  return g;
}
function buildMgDBarrelsV2() {
  const g = new VoxelGrid();
  const cy = D_CY;
  for (const s of [-1, 1]) {
    const cx = s < 0 ? -17.5 : 16.5;
    // 雙聯裝：每個肩砲座上下兩根鍍金砲管
    for (const oy of [-2.3, 2.3]) {
      const by = cy + oy;
      cylZ(g, cx, by, 4, 8, 2.6, (x, y, z, r) => r > 1.8 ? CM.dkD : CM.dk);           // 根部
      cylZ(g, cx, by, 8, 24, 2.1, (x, y, z, r) => (z % 5 === 0) ? CM.gdL : CM.gd);     // 鍍金砲管
      cylZ(g, cx, by, 24, 27, 2.8, (x, y, z, r) => z === 27 ? CM.red : CM.gdD);        // 制退器
      cylZ(g, cx, by, 26, 27, 1.1, () => CM.blk);
    }
    // 雙聯裝連接箍
    for (const z of [11, 20]) for (let y = Math.floor(cy - 3); y <= Math.ceil(cy + 3); y++) for (let x = Math.floor(cx - 3); x <= Math.ceil(cx + 3); x++) {
      const dx = Math.abs(x + 0.5 - cx);
      if (dx > 2.8) continue;
      if (Math.abs(y + 0.5 - cy) < 1.2 && dx < 1.2) continue;
      const near = Math.abs(Math.abs(y + 0.5 - cy) - 2.3) < 2.2;
      if (near && dx > 2.0) g.set(x, y, z, CM.gdD);
      else if (!near) g.set(x, y, z, CM.dk);
    }
  }
  return g;
}

// ---------------------------------------------------------------- 20261224 機槍塔題材風格對照（純方塊體素）：未來科技／電子街機／西部牛仔／重裝軍事（基準＝已核准初始造型）
function cloneGrid(src) { const g = new VoxelGrid(); for (const [k, c] of src.cells) g.cells.set(k, { c: c.c, g: c.g }); return g; }
function remapGrid(g, map) {
  for (const cell of g.cells.values()) {
    const m = map[cell.c];
    if (m === undefined) continue;
    if (Array.isArray(m)) { cell.c = m[0]; cell.g = !!m[1]; } else { cell.c = m; cell.g = false; }
  }
  return g;
}
const STYLE_MAPS = {
  // 未來科技：純白＋鈦灰裝甲、青藍發光能量導軌
  scifi: {
    [C.stone]: 0xe6ebf0, [C.stoneL]: 0xf8fafc, [C.stoneD]: 0xb9c3ce,
    [C.iron]: 0x6b7785, [C.ironD]: 0x3c4652, [C.ironL]: 0x9aa7b5,
    [C.steel]: 0xdde4ea, [C.steelL]: 0xf4f7fa, [C.steelD]: 0xa9b6c3,
    [C.brass]: 0x38bdf8, [C.brassL]: 0x7dd3fc, [C.brassD]: 0x0284c7,
    [C.bullet]: 0x22d3ee, [C.bulletTip]: 0xa5f3fc, [C.olive]: 0x94a3b8,
    [C.cyan]: [0x22d3ee, true], [C.cyanL]: [0xa5f3fc, true], [C.ember]: [0x38bdf8, true],
    [C.vent]: 0x1f2937, [C.black]: 0x0b1220,
  },
  // 電子街機：深藍紫黑機殼、電光青／洋紅／亮黃 LED
  arcade: {
    [C.stone]: 0x2a2350, [C.stoneL]: 0x362c66, [C.stoneD]: 0x1b1736,
    [C.iron]: 0x231f45, [C.ironD]: 0x120f26, [C.ironL]: 0x3b3470,
    [C.steel]: 0x2f2a5c, [C.steelL]: 0x443c82, [C.steelD]: 0x1e1a3d,
    [C.brass]: [0xff3fd1, true], [C.brassL]: [0xff8ae6, true], [C.brassD]: 0xa3218a,
    [C.bullet]: [0xffe23f, true], [C.bulletTip]: [0xff3fd1, true],
    [C.cyan]: [0x22f0ff, true], [C.cyanL]: [0xa6fbff, true], [C.ember]: [0xffe23f, true],
    [C.vent]: 0x0b0918, [C.black]: 0x05040c,
  },
  // 西部牛仔：深色原木支架、皮革棕基座、黃銅＋黑鐵
  cowboy: {
    [C.stone]: 0x8a5a32, [C.stoneL]: 0xa06c3e, [C.stoneD]: 0x5e3b1f,
    [C.iron]: 0x3a3028, [C.ironD]: 0x221c17, [C.ironL]: 0x564a3e,
    [C.steel]: 0x7a4a2a, [C.steelL]: 0x94603a, [C.steelD]: 0x55311a,
    [C.brass]: 0xd4a23a, [C.brassL]: 0xf0c75a, [C.brassD]: 0x9a7220,
    [C.bullet]: 0xd4a23a, [C.bulletTip]: 0xb87333,
    [C.cyan]: 0xf0c75a, [C.cyanL]: 0xffe08a, [C.ember]: 0xd4a23a,
    [C.vent]: 0x2a201a, [C.black]: 0x120e0b,
  },
};
const CW = { wood: 0x6b4423, woodL: 0x8a5a32, woodD: 0x452a15, star: 0xf6cf4e, starD: 0xb8902a, leather: 0x5a3520 };
// 20261224 保留供未來「防禦塔造型（Skin）系統」使用的題材風格預設：目前預設不啟用（enabled: false），不影響現行遊戲外觀
export const TOWER_SKIN_PRESETS = {
  military: { id: 'military', name: '重裝軍事風', enabled: true, isDefault: true, palette: null, note: '現行預設風格' },
  scifi: { id: 'scifi', name: '未來科技風', enabled: false, isDefault: false, palette: STYLE_MAPS.scifi, desc: '白＋鈦灰裝甲、青藍發光能量導軌' },
  arcade: { id: 'arcade', name: '電子街機風', enabled: false, isDefault: false, palette: STYLE_MAPS.arcade, desc: '深紫黑機殼、洋紅＋青藍像素 LED 波形燈條' },
  cowboy: { id: 'cowboy', name: '西部牛仔風', enabled: false, isDefault: false, palette: STYLE_MAPS.cowboy, extra: CW, desc: '原木皮革底座、寬帽簷＋金色警長星徽＋左輪彈倉' },
};

function styleBase(style) {
  const g = cloneGrid(buildMgBase());
  if (style === 'cowboy') {
    // 原木支架：四角鐵腳改深色原木柱（保留柱頂）
    remapGrid(g, STYLE_MAPS.cowboy);
    for (const [k, cell] of g.cells) {
      const [x, y, z] = k.split(',').map(Number);
      if (y >= 1 && y <= 8 && (x <= -11 || x >= 10 || z <= -11 || z >= 10) && y <= 6 && (Math.abs(x + 0.5) > 11.5 || Math.abs(z + 0.5) > 11.5)) {
        cell.c = (y % 2 === 0) ? CW.wood : CW.woodL;
      }
    }
    return g;
  }
  return remapGrid(g, STYLE_MAPS[style]);
}
function styleHead(style) {
  const g = cloneGrid(buildMgHead());
  if (style === 'scifi') {
    remapGrid(g, STYLE_MAPS.scifi);
    // 兩側能量導軌：彈鼓外圈改青藍發光環
    for (const [k, cell] of g.cells) {
      const [x, y] = k.split(',').map(Number);
      if (Math.abs(x + 0.5) > 17 && cell.c === 0x6b7785) { cell.c = 0x22d3ee; cell.g = true; }
    }
    // 反應爐核心：頂部水晶加大發光
    for (let y = 23; y <= 27; y++) for (let x = -3; x <= 2; x++) for (let z = 3; z <= 7; z++) {
      if ((x === -3 || x === 2) && (z === 3 || z === 7) && y < 26) continue;
      if (y >= 26 && (x < -2 || x > 1 || z < 4 || z > 6)) continue;
      g.set(x, y, z, y >= 26 ? 0xd6fbff : 0x22d3ee, true);
    }
    return g;
  }
  if (style === 'arcade') {
    remapGrid(g, STYLE_MAPS.arcade);
    // 正面數位波形面板：散熱柵欄區域改成 LED 波形（青色柱狀波形＋洋紅峰值）
    const heights = [2, 4, 3, 5, 2, 4, 6, 3, 5, 2, 4, 3, 5, 2, 3, 4];
    for (let y = 12; y <= 19; y++) for (let x = -10; x <= 9; x++) { g.del(x, y, 12); }
    for (let x = -9; x <= 8; x++) g.set(x, 18, 11, 0x120f26);
    for (let x = -8; x <= 7; x++) for (let y = 13; y <= 17; y++) g.set(x, y, 11, 0x0b0918);
    for (let i = 0; i < 16; i++) {
      const x = -8 + i, h = heights[i];
      for (let j = 0; j < h && j < 5; j++) g.set(x, 13 + j, 11, j === h - 1 ? 0xff3fd1 : 0x22f0ff, true);
    }
    // 頂部數位波形 LED 面板（俯視角可見）：深色面板＋青色柱狀波形＋洋紅峰值＋兩側亮黃 LED 點
    g.clear(-8, 22, -8, 7, 24, -1);
    g.box(-8, 20, -8, 7, 22, -1, 0x0b0918);
    for (let i = 0; i < 16; i++) {
      const x = -8 + i, h = heights[i];
      for (let j = 0; j < Math.min(h, 6); j++) g.set(x, 23, -8 + j, j === Math.min(h, 6) - 1 ? 0xff3fd1 : 0x22f0ff, true);
    }
    for (const x of [-10, 9]) for (let z = -8; z <= 0; z += 2) g.set(x, 20, z, 0xffe23f, true);
    // 側面 LED 格點燈條（彈鼓外側面上一圈亮黃／洋紅點）
    for (const [k, cell] of g.cells) {
      const [x, y, z] = k.split(',').map(Number);
      if (Math.abs(x + 0.5) > 18.5 && (y + z) % 3 === 0 && !cell.g) { cell.c = ((y + z) % 6 === 0) ? 0xffe23f : 0xff3fd1; cell.g = true; }
    }
    // 頂部像素愛心／街機燈
    g.box(-2, 26, 4, 1, 27, 6, 0xff3fd1, true);
    return g;
  }
  if (style === 'cowboy') {
    remapGrid(g, STYLE_MAPS.cowboy);
    // 寬帽簷式防盾：砲頭頂部向外延伸一圈寬帽簷（前緣更寬）
    for (let x = -14; x <= 13; x++) for (let z = -13; z <= 13; z++) {
      const ax = Math.abs(x + 0.5), az = Math.abs(z + 0.5);
      if (ax > 14 || az > 13.5) continue;
      if (ax > 12.5 && az > 12) continue;
      const brim = ax > 10.5 || az > 9.5;
      if (!brim && g.has(x, 20, z)) continue;
      g.set(x, 20, z, brim ? CW.leather : 0x6b4423);
    }
    // 帽簷上翹邊
    for (let x = -14; x <= 13; x++) { g.set(x, 21, 13, CW.woodD); g.set(x, 21, -13, CW.woodD); }
    // 帽頂
    for (let y = 21; y <= 24; y++) for (let x = -6; x <= 5; x++) for (let z = -6; z <= 5; z++) {
      const ax = Math.abs(x + 0.5), az = Math.abs(z + 0.5);
      if (ax > 5.5 || az > 5.5 || (ax > 4.5 && az > 4.5)) continue;
      g.set(x, y, z, y === 21 ? CW.woodD : 0x6b4423);
    }
    g.box(-6, 22, -6, 5, 22, 5, CW.leather); // 帽帶
    for (let y = 21; y <= 24; y++) for (let x = -6; x <= 5; x++) for (let z = -6; z <= 5; z++) {
      const ax = Math.abs(x + 0.5), az = Math.abs(z + 0.5);
      if ((ax > 5.5 || az > 5.5 || (ax > 4.5 && az > 4.5))) continue;
      if (y === 22) g.set(x, y, z, CW.leather);
    }
    // 警長金星徽（正面護盾中央，柵欄下方）
    const star = [[0, 2], [-1, 1], [0, 1], [1, 1], [-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [-1, -1], [1, -1], [-2, -2], [2, -2]];
    // 星徽改放在前方寬帽簷頂面（平躺的金色星星），從俯視角一眼可見
const starBig = ['..#..', '.###.', '#####', '.###.', '#.#.#'];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) if (starBig[r][c] === '#') { g.set(-12 + c, 21, 12 - r, 0xfff1a8); g.set(-12 + c, 22, 12 - r, (r === 2 && c === 2) ? 0xfff1a8 : CW.star); }
    // 左輪：正面可見的右側彈鼓外圈彈巢已在側面；另在砲頭兩側前方加黃銅彈巢環
    // 左輪轉輪彈倉：兩側彈鼓外側面畫出 6 個彈巢孔
    for (const xo of [-20, 18]) for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const yy = Math.round(10.5 + Math.sin(a) * 3.6 - 0.5), zz = Math.round(-0.5 + Math.cos(a) * 3.6 - 0.5);
      g.set(xo, yy, zz, 0x0c0a08); g.set(xo, yy + 1, zz, 0x0c0a08); g.set(xo, yy, zz + 1, 0x0c0a08); g.set(xo, yy + 1, zz + 1, 0x0c0a08);
    }
    return g;
  }
  return g;
}
function styleBarrels(style) {
  const g = cloneGrid(buildMgBarrels());
  if (style === 'scifi') {
    remapGrid(g, STYLE_MAPS.scifi);
    // 電磁雙軌：兩根砲管上下加青藍發光導軌
    for (const bx of [-8, 2]) for (let z = 14; z <= 29; z++) {
      g.set(bx + 2, 12, z, z % 4 === 0 ? 0xd6fbff : 0x22d3ee, true);
      g.set(bx + 3, 12, z, z % 4 === 0 ? 0xd6fbff : 0x22d3ee, true);
    }
    return g;
  }
  if (style === 'arcade') {
    remapGrid(g, STYLE_MAPS.arcade);
    for (const bx of [-8, 2]) for (let z = 14; z <= 26; z++) if (z % 2 === 0) { g.set(bx, 9, z, 0x22f0ff, true); g.set(bx + 5, 9, z, 0xff3fd1, true); }
    return g;
  }
  if (style === 'cowboy') return remapGrid(g, STYLE_MAPS.cowboy);
  return g;
}

const cache = new Map();
export const MG_VOXEL = 0.066;
const MG_BASE_Y = 0.09; // 玩家色底座圓盤上方
export const VOXEL_AIM_TYPES = new Set(['mg', 'cannon', 'sniper', 'flamethrower', 'sky_cannon']); // 寒冰塔 v2 回歸冰晶 360° 發射，免轉頭

function mgBranchKey(branch) { return ['a', 'b', 'c', 'd'].includes(branch) ? branch : ''; }

const MG_STYLES = { scifi: 1, arcade: 1, cowboy: 1 };
function mgParts(branch = null) {
  const style = MG_STYLES[branch] ? branch : null;
  const b = style ? '' : mgBranchKey(branch);
  const key = 'mg:' + b + (style ? ':' + style : '');
  if (cache.has(key)) return cache.get(key);
  const vs = MG_VOXEL;
  const mk = (grid) => gridToGroup(grid, { voxel: vs, origin: [0, 0, 0] });
  let parts;
  if (b === 'c') {
    // C 戰鬥機：碉堡＋航母甲板＋塔台固定不轉；雷達盤旋轉；停放戰機為可動畫部位
    const base = mk(buildMgCBaseV2());
    const pad = mk(buildMgCPadV2());
    const jet = mk(buildMgCJetV2());
    const radar = mk(buildMgCRadarV2());
    radar.name = 'voxelTurretRadar';
    radar.position.set(17.5 * vs, (C_DECK_Y + 14) * vs, -12 * vs);
    pad.add(radar);
    parts = { branch: b, base, pad, jet, radar, headY: C_DECK_Y * vs, stationary: true, pitchCell: 0,
      muzzles: [new THREE.Vector3(0, (C_DECK_Y + 5) * vs, 15 * vs)] };
  } else if (b === 'a' || b === 'b' || b === 'd') {
    const baseTop = b === 'a' ? A_BASE_TOP : b === 'b' ? B_BASE_TOP : D_BASE_TOP;
    const base = mk(b === 'a' ? buildMgABaseV2() : b === 'b' ? buildMgBBaseV2() : buildMgDBaseV2());
    const head = mk(b === 'a' ? buildMgAHeadV2() : b === 'b' ? buildMgBHeadV2() : buildMgDHeadV2());
    const barrels = mk(b === 'a' ? buildMgABarrelsV2() : b === 'b' ? buildMgBBarrelsV2() : buildMgDBarrelsV2());
    const headY = baseTop * vs;
    head.position.y = headY; barrels.position.y = headY;
    const pitchCell = b === 'a' ? A_CY : b === 'b' ? B_CY : D_CY;
    const mz = b === 'a' ? { xs: [-4.5, -0.5, 3.5], z: 41, y: A_CY }
      : b === 'b' ? { xs: [-0.5], z: 48, y: B_CY }
      : { xs: [-17.5, -17.5, 16.5, 16.5], ys: [D_CY - 2.3, D_CY + 2.3, D_CY - 2.3, D_CY + 2.3], z: 28, y: D_CY };
    const muzzles = mz.xs.map((x, i) => new THREE.Vector3(x * vs, headY + (mz.ys ? mz.ys[i] : mz.y) * vs, mz.z * vs));
    parts = { branch: b, base, head, barrels, headY, pitchCell, muzzles };
  } else {
    // 初始（已核准造型）＋未來風格預設：完全不動
    const base = mk(style ? styleBase(style) : buildMgBase());
    const head = mk(style ? styleHead(style) : buildMgHead());
    const barrels = mk(style ? styleBarrels(style) : buildMgBarrels());
    const headY = MG_HEAD_CELL * vs;
    head.position.y = headY; barrels.position.y = headY;
    const muzzles = [-5.5, 4.5].map((x) => new THREE.Vector3(x * vs, headY + 8.5 * vs, 30 * vs));
    parts = { branch: b, base, head, barrels, headY, pitchCell: 8.5, muzzles };
  }
  cache.set(key, parts);
  return parts;
}


// ================================================================ 20261224 寒冰塔 v2：重裝裝甲底座＋「冰晶核心發射」（完全沒有砲管／砲口）
// 恩楷回饋：原本的寒冰塔是用冰晶發射，不要變成砲 → 全部回到冰晶／結晶體發射，360° 免轉頭
// 初始：方形重裝鋼甲底座＋四角液態氮冷卻夾座＋中央切面冰晶主柱＋兩根矮副冰晶＋懸浮方塊霜環
// A 單冰塔（疊層凍結／單體鎖定）v3：低矮六角聚能座＋懸浮單一根巨型菱形雙尖冰晶＋尖端周圍 4 顆懸浮鎖定微晶
// B 群冰塔（範圍緩速）：超寬圓形冷卻槽底盤＋粗矮多面大冰晶核心＋八方放射斜伸副冰晶＋雙層交錯霜環
// C 破綻塔（易傷標記）：前傾不對稱暗鋼觀測基座＋三片紅／暗鋼光學鎖定框＋懸浮紫晶紅核破綻稜晶
// D 冬天塔（全圖寒潮）：八角重裝反應爐＋四具冷卻排氣散熱翼＋多層階梯巨型冰山方尖碑＋高懸雙層霜環＋迸裂冰刺
const IC = {
  st: 0x6f7984, stL: 0x8d97a1, stD: 0x525b65,
  nv: 0x2b4466, nvL: 0x3c5c86, nvD: 0x1d3049,
  dk: 0x353c45, dkL: 0x4a535d, dkD: 0x22272d,
  tank: 0xc9d3da, tankL: 0xe6edf1, tankD: 0x9aa7b1,
  frost: 0xe4f5fb, frostB: 0xbfe6f4,
  ice: 0x4fdcff, iceL: 0xb4f3ff, iceD: 0x1f9fd0, iceDeep: 0x2a7fb8,
  hz: 0xe2b321, hzK: 0x1d2024,
  fh: 0x7fd4f2, fhK: 0xeaf8fd,
  blk: 0x121519, vent: 0x1f252c,
  br: 0xd9a93e, brD: 0x9c7622,
  red: 0xff3b30, redD: 0xa31f1a,
  pur: 0xb46bff, purL: 0xe0c2ff, purD: 0x6d34b8,
  wht: 0xdfe5ea,
  // C 暗鋼
  as: 0x3b4048, asL: 0x565d67, asD: 0x272b31,
};
const fhI = (i) => (((Math.floor(i / 2)) & 1) ? IC.fhK : IC.fh);
const hzI2 = (i) => (((Math.floor(i / 2)) & 1) ? IC.hzK : IC.hz);
// 軸沿 y 的直立圓柱
function cylYI(g, cx, cz, y0, y1, R, colFn) {
  for (let y = y0; y <= y1; y++) for (let x = Math.floor(cx - R - 1); x <= Math.ceil(cx + R + 1); x++) for (let z = Math.floor(cz - R - 1); z <= Math.ceil(cz + R + 1); z++) {
    const r = Math.hypot(x + 0.5 - cx, z + 0.5 - cz);
    if (r > R) continue;
    const c = typeof colFn === 'function' ? colFn(x, y, z, r, R) : colFn;
    if (c == null) continue;
    if (Array.isArray(c)) g.set(x, y, z, c[0], !!c[1]); else g.set(x, y, z, c);
  }
}
const put = (g, x, y, z, c) => { if (Array.isArray(c)) g.set(x, y, z, c[0], !!c[1]); else g.set(x, y, z, c); };
// 切角方形（八角形）判定
const inOct = (dx, dz, R, cut = 0.3) => Math.max(Math.abs(dx), Math.abs(dz)) <= R && Math.abs(dx) + Math.abs(dz) <= R * (2 - cut);

// ---- 直立冰晶柱：八角形切面，底部 rBot → 肩部 rTop（到 yTop-taper），再收尖到 yTop
// opt: { rBot, rTop, taper, pal:{b,l,d,tip}, core(發光內芯), bands:[y...] 深色環帶 }
function iceCrystal(g, cx, cz, y0, yTop, o) {
  const { rBot, rTop, taper = 4 } = o;
  const P = o.pal || { b: IC.ice, l: IC.iceL, d: IC.iceD, tip: IC.frost };
  const shoulder = yTop - taper;
  for (let y = y0; y <= yTop; y++) {
    let R;
    if (y <= shoulder) R = rBot + (rTop - rBot) * ((y - y0) / Math.max(1, shoulder - y0));
    else R = rTop * (1 - (y - shoulder) / (taper + 1));
    if (y === yTop) R = Math.min(R, 0.75);
    for (let x = Math.floor(cx - R - 1); x <= Math.ceil(cx + R + 1); x++) for (let z = Math.floor(cz - R - 1); z <= Math.ceil(cz + R + 1); z++) {
      const dx = x + 0.5 - cx, dz = z + 0.5 - cz;
      if (!inOct(dx, dz, R + 0.01, 0.42)) continue;
      const edge = !inOct(dx, dz, R - 1.0, 0.42);
      let c = P.b, glow = false;
      // 切面明暗：面向左前（-x / +z）亮，右後暗
      if (dx < -R * 0.35 || (dz > R * 0.45 && dx < R * 0.3)) c = P.l;
      else if (dx > R * 0.4 || dz < -R * 0.5) c = P.d;
      if (o.bands && o.bands.includes(y)) c = P.d;
      if (o.core && Math.abs(dx) <= 0.5 && Math.abs(dz) <= 0.5 && R > 1.2) { c = P.l; glow = true; }
      if (y > shoulder + Math.floor(taper * 0.45)) { c = P.tip; glow = true; }
      g.set(x, y, z, c, glow);
    }
  }
}
// ---- 任意方向冰晶尖刺（從 (x0,y0,z0) 沿 dir 長 len，起始半徑 r0 收尖）
function iceSpike(g, x0, y0, z0, dir, len, r0, P = { b: IC.ice, l: IC.iceL, d: IC.iceD, tip: IC.frost }) {
  const L = Math.hypot(dir[0], dir[1], dir[2]); const d = dir.map((v) => v / L);
  // 與 d 垂直的兩個軸
  const up = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  let u = [d[1] * up[2] - d[2] * up[1], d[2] * up[0] - d[0] * up[2], d[0] * up[1] - d[1] * up[0]];
  const ul = Math.hypot(...u); u = u.map((v) => v / ul);
  const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
  const steps = Math.ceil(len * 2);
  for (let s = 0; s <= steps; s++) {
    const t = s / steps, R = Math.max(0.5, r0 * (1 - t) + 0.45 * t);
    const c0 = [x0 + d[0] * len * t, y0 + d[1] * len * t, z0 + d[2] * len * t];
    const ext = R + 1.2;
    for (let x = Math.floor(c0[0] - ext); x <= Math.ceil(c0[0] + ext); x++) for (let y = Math.floor(c0[1] - ext); y <= Math.ceil(c0[1] + ext); y++) for (let z = Math.floor(c0[2] - ext); z <= Math.ceil(c0[2] + ext); z++) {
      const px = x + 0.5 - c0[0], py = y + 0.5 - c0[1], pz = z + 0.5 - c0[2];
      const along = px * d[0] + py * d[1] + pz * d[2];
      if (Math.abs(along) > 0.75) continue;
      const a = px * u[0] + py * u[1] + pz * u[2], b = px * v[0] + py * v[1] + pz * v[2];
      if (Math.abs(a) + Math.abs(b) > R + 0.35) continue;
      let c = P.b;
      if (a < -R * 0.3 || b > R * 0.3) c = P.l; else if (a > R * 0.35) c = P.d;
      const tip = t > 0.78;
      g.set(x, y, z, tip ? P.tip : c, tip);
    }
  }
}
// ---- 水平懸浮方塊霜環（半徑 R、厚 th、高 h 層），可做分段缺口
function frostRingV(g, cx, cz, y, R, th, h, col = IC.frostB, seg = 0) {
  for (let yy = y; yy < y + h; yy++) for (let x = Math.floor(cx - R - 1); x <= Math.ceil(cx + R + 1); x++) for (let z = Math.floor(cz - R - 1); z <= Math.ceil(cz + R + 1); z++) {
    const dx = x + 0.5 - cx, dz = z + 0.5 - cz, r = Math.hypot(dx, dz);
    if (r > R || r < R - th) continue;
    if (seg) { const a = Math.atan2(dz, dx); if (Math.floor(((a + Math.PI) / (Math.PI * 2)) * seg * 2) % 2 === 1) continue; }
    const c = typeof col === 'function' ? col(x, yy, z, r) : col;
    g.set(x, yy, z, c, true);
  }
}
// ---- 方形裝甲底板
function armorPlate(g, half, y0, y1, cut, colFn) { chamBox(g, -half, y0, -half, half - 1, y1, half - 1, cut, colFn); }

// ---------------------------------------------------------------- 初始：重裝冰晶發射塔
function buildIceV2Base() {
  const g = new VoxelGrid();
  armorPlate(g, 16, 0, 0, 3, IC.dkD);
  // 方形深藍鋼甲基座 28×28
  chamBox(g, -14, 1, -14, 13, 5, 13, 3, (x, y, z) => {
    const edge = x <= -13 || x >= 12 || z <= -13 || z >= 12;
    if (y === 3 && edge) return fhI(x + z);
    if (y === 1) return IC.nvD;
    if (y === 5) return edge ? IC.nvD : IC.nvL;
    return edge ? IC.nvD : IC.nv;
  });
  // 鋼灰上層裝甲板
  chamBox(g, -11, 6, -11, 10, 8, 10, 2, (x, y, z) => y === 8 ? ((Math.abs(x + 0.5) > 9 || Math.abs(z + 0.5) > 9) ? IC.stD : IC.st) : IC.stD);
  // 四角液態氮冷卻夾座：直立鋼瓶＋冰藍環帶＋深色頂蓋＋朝中央的金屬夾爪
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const cx = sx * 10.5, cz = sz * 10.5;
    cylYI(g, cx, cz, 5, 5, 3.4, IC.dkD);
    cylYI(g, cx, cz, 6, 15, 2.6, (x, y, z, r) => (y === 9 || y === 13) ? [IC.ice, true] : (r > 2.0 ? IC.tankD : (x + 0.5 < cx ? IC.tankL : IC.tank)));
    cylYI(g, cx, cz, 16, 17, 2.0, (x, y) => y === 17 ? IC.dkL : IC.dk);
    // 夾爪：從鋼瓶內側伸向中央
    for (let i = 3; i <= 6; i++) { const px = Math.round(cx - sx * i), pz = Math.round(cz - sz * i); g.set(px, 9, pz, IC.stL); g.set(px, 10, pz, IC.st); }
  }
  // 中央晶體插座：八角鋼圈＋發光冰藍內圈
  cylYI(g, 0, 0, 9, 10, 6.2, (x, y, z, r) => r > 5.0 ? (y === 10 ? IC.stL : IC.stD) : (y === 10 ? [IC.iceD, true] : IC.dk));
  return g;
}
function buildIceV2Crystal() {
  const g = new VoxelGrid();
  iceCrystal(g, 0, 0, 10, 36, { rBot: 3.6, rTop: 3.0, taper: 8, core: true, bands: [19, 27] });
  // 兩根矮副冰晶（左右）
  iceCrystal(g, -7.0, 1.5, 10, 24, { rBot: 2.3, rTop: 1.9, taper: 6 });
  iceCrystal(g, 7.0, -1.5, 10, 21, { rBot: 2.1, rTop: 1.7, taper: 5 });
  return g;
}
function buildIceV2Ring() {
  const g = new VoxelGrid();
  frostRingV(g, 0, 0, 23, 9.6, 1.5, 2, (x, y, z, r) => r > 8.9 ? IC.frost : IC.frostB, 0);
  return g;
}

// ---------------------------------------------------------------- A 單冰塔 v3：低矮六角聚能座＋空中懸浮「單一根」巨型菱形雙尖冰晶（單體鎖定）
// 20261224 恩楷回饋：舊 A 四根大鋼爪把冰晶包成牢籠、沒有「單冰」的感覺 → 拿掉全部鋼爪，主角只剩一根巨大鋒利的懸浮單冰晶
const inHexA = (dx, dz, R) => Math.abs(dx) <= R * 0.866 && Math.abs(dz) + Math.abs(dx) * 0.5774 <= R;
function hexPlateA(g, y0, y1, R, colFn) {
  for (let y = y0; y <= y1; y++) for (let x = Math.floor(-R - 2); x <= Math.ceil(R + 2); x++) for (let z = Math.floor(-R - 2); z <= Math.ceil(R + 2); z++) {
    const dx = x + 0.5, dz = z + 0.5;
    if (!inHexA(dx, dz, R)) continue;
    const edge = !inHexA(dx, dz, R - 1.3);
    const c = colFn(x, y, z, dx, dz, edge);
    if (c == null) continue;
    put(g, x, y, z, c);
  }
}
function buildIceAV2Base() {
  const g = new VoxelGrid();
  // 最底層深鋼陰影裙
  hexPlateA(g, 0, 0, 13.2, () => IC.dkD);
  // 下階重裝六角裝甲（深鋼灰）＋側面冷藍能量線
  hexPlateA(g, 1, 3, 12.4, (x, y, z, dx, dz, edge) => {
    if (edge) return y === 2 ? [IC.iceD, false] : IC.stD;
    return y === 3 ? IC.st : IC.stD;
  });
  // 上階六角聚焦座（略亮鋼灰），頂面外圈冷藍邊線，中央內凹冰藍聚焦槽
  hexPlateA(g, 4, 6, 9.6, (x, y, z, dx, dz, edge) => {
    const r = Math.hypot(dx, dz);
    if (y === 6) {
      if (edge) return [IC.ice, false];
      if (r < 4.6) return r > 3.2 ? IC.dk : [IC.iceD, true];
      return IC.st;
    }
    return edge ? IC.stD : IC.st;
  });
  // 六個角上的短冷卻散熱鰭（低矮、不搶戲）
  for (let k = 0; k < 6; k++) {
    const a = Math.PI / 6 + k * Math.PI / 3;
    const cx = Math.cos(a) * 10.2, cz = Math.sin(a) * 10.2;
    for (let y = 4; y <= 7; y++) for (let x = -13; x <= 13; x++) for (let z = -13; z <= 13; z++) {
      const ddx = x + 0.5 - cx, ddz = z + 0.5 - cz;
      if (Math.hypot(ddx, ddz) > 1.6) continue;
      put(g, x, y, z, y === 7 ? IC.stL : IC.dkL);
    }
  }
  // 中央極短金屬卡榫（托住懸浮冰晶的位置感）
  cylYI(g, 0, 0, 6, 8, 2.6, (x, y, z, r) => y === 8 ? (r > 1.6 ? IC.stL : [IC.iceL, true]) : (r > 1.8 ? IC.dkL : IC.stD));
  return g;
}
// 菱形雙尖巨冰晶：下尖 yB → 最寬 yE → 上尖 yT，八角形切面、階梯狀收放
function diamondShardA(g, yB, yE, yT, rMax) {
  const P = { b: 0x55d8fb, l: 0xc4f6ff, d: 0x1e8fc4 };
  for (let y = yB; y <= yT; y++) {
    let R = y <= yE ? rMax * (y - yB + 1) / (yE - yB + 1) : rMax * (yT - y + 1) / (yT - yE + 1);
    R = Math.max(0.7, Math.round(R * 2) / 2); // 階梯切面
    if (y === yB || y === yT) R = 0.7;
    for (let x = Math.floor(-R - 1); x <= Math.ceil(R + 1); x++) for (let z = Math.floor(-R - 1); z <= Math.ceil(R + 1); z++) {
      const dx = x + 0.5, dz = z + 0.5;
      if (!inOct(dx, dz, R + 0.01, 0.42)) continue;
      let c = P.b;
      if (dx < -R * 0.35 || (dz > R * 0.45 && dx < R * 0.3)) c = P.l;
      else if (dx > R * 0.4 || dz < -R * 0.5) c = P.d;
      let glow = false;
      // 內部亮白青核心：沿中軸的發光芯，從外側切面透出
      if (Math.abs(dx) <= 0.5 && Math.abs(dz) <= 0.5 && R >= 2.0) { c = 0xe8fbff; glow = true; }
      // 赤道最寬處一圈亮白切面稜線
      if ((y === yE || y === yE + 1) && !inOct(dx, dz, R - 1.0, 0.42)) { c = 0xe4f8ff; }
      // 上下尖端發光
      if (y >= yT - 5 || y <= yB + 2) { c = y >= yT - 2 || y === yB ? 0xffffff : IC.frost; glow = true; }
      g.set(x, y, z, c, glow);
    }
  }
}
function buildIceAV2Crystal() {
  const g = new VoxelGrid();
  const yB = 13, yE = 33, yT = 61;
  diamondShardA(g, yB, yE, yT, 7.0);
  // 尖端周圍：4 顆極小懸浮冰藍鎖定微晶（單體鎖定），與本體保持間隙
  const yM = 50;
  for (const [sx, sz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const cx = sx * 6.5, cz = sz * 6.5;
    for (let y = yM - 1; y <= yM + 1; y++) {
      const k = 1 - Math.abs(y - yM);
      for (let x = -13; x <= 13; x++) for (let z = -13; z <= 13; z++) {
        const ddx = x + 0.5 - cx, ddz = z + 0.5 - cz;
        if (Math.abs(ddx) + Math.abs(ddz) > k + 0.6) continue;
        g.set(x, y, z, y === yM + 1 ? 0xffffff : 0xd8f6ff, true);
      }
    }
  }
  return g;
}

// ---------------------------------------------------------------- B 群冰塔：低矮寬盤多晶放射寒霧陣列
function buildIceBV2Base() {
  const g = new VoxelGrid();
  discY(g, 0, 0, 0, 0, 20.5, IC.dkD);
  discY(g, 0, 0, 1, 3, 19.5, (x, y, z, r) => r > 18.2 ? (y === 2 ? fhI(x + z) : IC.nvD) : (y === 1 ? IC.nvD : IC.nv));
  // 冷卻槽：凹陷環槽＋冰藍冷卻液
  discY(g, 0, 0, 4, 5, 18.0, (x, y, z, r) => {
    if (r > 16.8) return y === 5 ? IC.stL : IC.st;
    if (r > 12.5) return y === 5 ? [IC.iceD, true] : IC.dk;
    return y === 5 ? IC.st : IC.stD;
  });
  // 外圈 8 個固定螺栓座
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + Math.PI / 8; const cx = Math.cos(a) * 18.3, cz = Math.sin(a) * 18.3; cylYI(g, cx, cz, 4, 6, 1.5, (x, y) => y === 6 ? IC.dkL : IC.dk); }
  // 中央核心插座
  cylYI(g, 0, 0, 6, 6, 8.0, (x, y, z, r) => r > 6.8 ? IC.stL : IC.dk);
  return g;
}
function buildIceBV2Crystal() {
  const g = new VoxelGrid();
  // 粗矮多面體大冰晶核心
  iceCrystal(g, 0, 0, 6, 26, { rBot: 5.2, rTop: 4.0, taper: 9, core: true, bands: [13], pal: { b: 0x3cc8f5, l: 0x8fe6ff, d: 0x1c86bd, tip: 0xd6f6ff } });
  // 八方放射斜伸副冰晶
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2, long = i % 2 === 0;
    const dx = Math.cos(a), dz = Math.sin(a);
    iceSpike(g, dx * 5.2, 10.0, dz * 5.2, [dx, 0.5, dz], long ? 12.5 : 9.0, long ? 2.5 : 2.0, { b: 0x35bdf0, l: 0x8fe6ff, d: 0x1878b0, tip: 0xe4f9ff });
  }
  // 四根較短的下傾冰晶，填補層次
  return g;
}
function buildIceBV2Ring() {
  const g = new VoxelGrid();
  frostRingV(g, 0, 0, 9, 17.2, 1.3, 1, 0xb4ecff, 0);
  frostRingV(g, 0, 0, 21, 12.4, 1.2, 1, 0xd8f6ff, 10);
  return g;
}

// ---------------------------------------------------------------- C 破綻塔：暗鋼鎖定儀＋尖銳紫紅破綻稜晶
const PUR = { b: IC.pur, l: IC.purL, d: IC.purD, tip: 0xf3e8ff };
function buildIceCV2Base() {
  const g = new VoxelGrid();
  // 前傾／不對稱：後寬前窄的暗鋼觀測基座
  chamBox(g, -14, 0, -15, 13, 0, 12, 3, IC.dkD);
  chamBox(g, -13, 1, -14, 12, 4, 11, 3, (x, y, z) => {
    const edge = x <= -12 || x >= 11 || z <= -13 || z >= 10;
    if (y === 1) return IC.asD;
    if (y === 3 && edge) return hzI2(x + z);
    return edge ? IC.asD : IC.as;
  });
  // 後方高起的觀測艙（不對稱）
  chamBox(g, -10, 5, -13, 6, 12, -5, 2, (x, y, z) => y === 12 ? IC.asL : ((x === -10 || x === 6) ? IC.asD : IC.as));
  for (let x = -8; x <= 4; x++) g.set(x, 9, -4, (x % 3 === 0) ? [IC.red, true] : IC.blk); // 觀測窗紅燈
  // 側邊斜撐
  for (let k = 0; k < 6; k++) { g.set(9 + Math.floor(k / 3), 5 + k, -9 + k, IC.asL); g.set(-12, 5 + k, -9 + k, IC.asL); }
  // 前低平台
  chamBox(g, -9, 5, -4, 8, 6, 10, 2, (x, y, z) => y === 6 ? IC.asL : IC.asD);
  // 中央稜晶懸浮座：暗鋼八角座＋紅光圈
  cylYI(g, 0, 2, 7, 8, 5.4, (x, y, z, r) => r > 4.2 ? IC.asL : (y === 8 ? [IC.redD, true] : IC.dk));
  // 三片立體光學鎖定框（標記稜鏡支架）：左、右、後，向內傾斜框住稜晶
  const frames = [
    { cx: -9.5, cz: 2, ax: 'x' }, { cx: 9.5, cz: 2, ax: 'x' }, { cx: 0, cz: -7.5, ax: 'z' },
  ];
  for (const f of frames) {
    for (let y = 8; y <= 24; y++) {
      const lean = Math.max(0, y - 15) * 0.45; // 上段向內傾
      for (let w = -3; w <= 3; w++) {
        const border = Math.abs(w) === 3 || y === 8 || y === 24 || y === 23;
        if (!border && !(y >= 15 && y <= 16)) { if (y > 9) continue; }
        let x, z;
        if (f.ax === 'x') { x = Math.round(f.cx + Math.sign(-f.cx) * lean); z = Math.round(f.cz + w); }
        else { x = Math.round(f.cx + w); z = Math.round(f.cz + lean); }
        const red = (Math.abs(w) === 3 && y >= 12 && y <= 20) || y === 23;
        g.set(x, y, z, red ? IC.red : (y >= 23 ? IC.asL : IC.as));
        if (red) g.cells.get(VoxelGrid.key(x, y, z)).g = true;
      }
    }
  }
  return g;
}
function buildIceCV2Crystal() {
  const g = new VoxelGrid();
  // 懸浮不規則尖銳紫晶（上下雙尖）＋紅核
  const cy0 = 13, cy1 = 27, mid = 19;
  for (let y = cy0; y <= cy1; y++) {
    const R = y <= mid ? 1.2 + (y - cy0) * 0.62 : 4.9 - (y - mid) * 0.58;
    for (let x = -6; x <= 6; x++) for (let z = -4; z <= 8; z++) {
      const dx = x + 0.5, dz = z + 0.5 - 2;
      // 不規則：右側多長一角
      const rr = Math.abs(dx) * (dx > 0 ? 0.85 : 1.1) + Math.abs(dz) * (dz > 0 ? 1.0 : 0.8);
      if (rr > R) continue;
      let c = IC.pur;
      if (dx < -R * 0.3) c = IC.purL; else if (dx > R * 0.35) c = IC.purD;
      const core = Math.abs(dx) < 1.2 && Math.abs(dz) < 1.2 && y >= mid - 2 && y <= mid + 2;
      if (core) c = IC.red;
      const tip = y >= cy1 - 1 || y <= cy0;
      g.set(x, y, z, tip ? 0xf3e8ff : c, core || tip || c === IC.purL);
    }
  }
  // 不規則側刺
  iceSpike(g, 3.5, 18.5, 2, [1, 0.35, 0.2], 5, 1.6, PUR);
  iceSpike(g, -3.0, 20, 3.5, [-0.8, -0.3, 0.6], 4.5, 1.4, PUR);
  iceSpike(g, 0.5, 17.5, -1.5, [0.1, -0.2, -1], 4, 1.3, PUR);
  return g;
}

// ---------------------------------------------------------------- D 冬天塔：八角重裝反應爐＋極寒冰山巨晶塔
function buildIceDV2Base() {
  const g = new VoxelGrid();
  cylYI(g, 0, 0, 0, 0, 19.5, IC.dkD);
  cylYI(g, 0, 0, 1, 6, 18.5, (x, y, z, r) => {
    const dx = x + 0.5, dz = z + 0.5;
    if (!inOct(dx, dz, 18.5, 0.58)) return null;
    const edge = !inOct(dx, dz, 16.8, 0.58);
    if (y === 1) return IC.nvD;
    if (y === 4 && edge) return fhI(Math.round(Math.atan2(dz, dx) * 6));
    if (y === 6) return edge ? IC.stL : IC.st;
    return edge ? IC.nvD : IC.nv;
  });
  // 反應爐中段：八角鋼殼＋冰藍能量窗
  cylYI(g, 0, 0, 7, 11, 14.0, (x, y, z, r) => {
    const dx = x + 0.5, dz = z + 0.5;
    if (!inOct(dx, dz, 14.0, 0.58)) return null;
    const edge = !inOct(dx, dz, 12.6, 0.58);
    if (y === 11) return IC.stL;
    if (edge && (y === 8 || y === 9) && Math.abs(Math.abs(dx) - Math.abs(dz)) < 2.2) return [IC.ice, true];
    return edge ? IC.stD : IC.st;
  });
  // 四具大型冷卻排氣散熱翼（前後左右）
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    for (let k = 12; k <= 19; k++) {
      const top = 9 + Math.round((19 - k) * 1.1);
      for (let y = 2; y <= top; y++) for (let w = -3; w <= 3; w++) {
        const x = dx ? dx * k : w, z = dz ? dz * k : w;
        const fin = (w % 2 === 0);
        g.set(x, y, z, y === top ? IC.stL : (fin ? IC.st : IC.vent));
      }
    }
    // 排氣口冰藍光
    const x = dx * 19, z = dz * 19;
    for (let w = -2; w <= 2; w++) g.set(dx ? x : w, 4, dz ? z : w, [IC.iceD, true]);
  }
  // 巨晶插座
  cylYI(g, 0, 0, 12, 13, 9.0, (x, y, z, r) => r > 7.6 ? IC.stL : (y === 13 ? [IC.iceD, true] : IC.dk));
  return g;
}
function buildIceDV2Crystal() {
  const g = new VoxelGrid();
  // 多層階梯狀巨型冰山方尖碑：三層，每層底部外擴成階梯
  iceCrystal(g, 0, 0, 13, 34, { rBot: 7.2, rTop: 5.6, taper: 3, core: true });
  iceCrystal(g, 0, 0, 32, 48, { rBot: 5.4, rTop: 4.0, taper: 3, core: true, bands: [40] });
  iceCrystal(g, 0, 0, 46, 64, { rBot: 3.8, rTop: 2.8, taper: 9, core: true });
  // 向外迸裂的冰晶尖刺
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6, dx = Math.cos(a), dz = Math.sin(a);
    iceSpike(g, dx * 5.5, 15, dz * 5.5, [dx, 0.9, dz], i % 2 ? 9 : 12, 2.2);
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a);
    iceSpike(g, dx * 4.0, 33.5, dz * 4.0, [dx, 1.0, dz], 8, 1.8);
  }
  return g;
}
function buildIceDV2Ring() {
  const g = new VoxelGrid();
  frostRingV(g, 0, 0, 50, 10.5, 1.4, 2, (x, y, z, r) => r > 9.8 ? IC.frost : IC.frostB, 0);
  frostRingV(g, 0, 0, 56, 7.6, 1.2, 1, IC.frost, 6);
  return g;
}

function iceParts(branch = null) {
  const b = mgBranchKey(branch);
  const key = 'ice2:' + b;
  if (cache.has(key)) return cache.get(key);
  const vs = MG_VOXEL;
  const mk = (grid) => gridToGroup(grid, { voxel: vs, origin: [0, 0, 0] });
  const B = {
    '': { base: buildIceV2Base, crystal: buildIceV2Crystal, ring: buildIceV2Ring, mz: [0, 37.2, 0], spin: 0.55, ringSpin: -1.2, bob: 0.05 },
    a:  { base: buildIceAV2Base, crystal: buildIceAV2Crystal, ring: null, mz: [0, 62.2, 0], spin: 0.6, ringSpin: 0, bob: 0.06 },
    b:  { base: buildIceBV2Base, crystal: buildIceBV2Crystal, ring: buildIceBV2Ring, mz: [0, 26.4, 0], spin: 0.45, ringSpin: 0.9, bob: 0.04 },
    c:  { base: buildIceCV2Base, crystal: buildIceCV2Crystal, ring: null, mz: [0, 24.5, 2], spin: 0.8, ringSpin: 0, bob: 0.07 },
    d:  { base: buildIceDV2Base, crystal: buildIceDV2Crystal, ring: buildIceDV2Ring, mz: [0, 65.2, 0], spin: 0.35, ringSpin: -0.8, bob: 0.05 },
  }[b];
  // 砲口座標以「格角」計：x/z 直接乘 vs（已置中於 0），y 乘 vs
  const parts = {
    branch: b, crystalIdle: true,
    base: mk(B.base()), crystal: mk(B.crystal()), ring: B.ring ? mk(B.ring()) : null,
    muzzle: new THREE.Vector3(B.mz[0] * vs, B.mz[1] * vs, B.mz[2] * vs),
    spin: B.spin, ringSpin: B.ringSpin, bob: B.bob,
    badgeY: { '': 2.95, a: 4.55, b: 2.35, c: 2.4, d: 4.8 }[b],
  };
  cache.set(key, parts);
  return parts;
}


// ================================================================ 20261224 加農砲：重裝軍事體素版（保留原本「厚重砲座＋大口徑重砲發射爆炸彈」概念）
// 初始：石鐵砲座＋雙層轉盤＋兩頰砲耳砲架＋鏽橘大口徑方管重砲＋黃銅砲箍＋暗紅砲口＋砲閂配重
// A 超級大砲（巨爆高傷）：低趴超寬砲車底盤＋四角液壓駐鋤＋巨型短粗砲膛＋雙層大口徑砲口制退器＋側掛巨砲彈
// B 定時塔（黏著引爆）：高聳八角彈藥庫塔身＋傾斜裝填式短粗發射筒＋青色定時炸彈彈倉＋頂部定時鐘面板
// C 散射炮（全體齊射）：圓形旋轉砲盤＋六角蜂巢 7 聯裝火箭巢（齊射）＋兩側火箭彈艙
// D 推推炮（路徑擊退）：楔形前裝甲砲座＋超長砲管＋前端方形衝擊推板砲口＋雙側液壓活塞（往後推）
const CC = {
  stone: 0xb4bac2, stoneL: 0xcdd2d8, stoneD: 0x8d949d,
  iron: 0x4a5563, ironD: 0x333c48, ironL: 0x667382,
  br: 0xe0ad3a, brL: 0xf5cf66, brD: 0xa3781f,
  rust: 0xd24a1c, rustL: 0xee6a34, rustD: 0x9c3212, brown: 0x5a3a2c, brownL: 0x74503c,
  od: 0x5c6a36, odL: 0x74844a, odD: 0x424d26,
  dk: 0x3a4149, dkL: 0x525b65, dkD: 0x262b31,
  st: 0x6d7680, stL: 0x8b949e, stD: 0x4f5760,
  hz: 0xe2b321, hzK: 0x1d2024, blk: 0x121519,
  red: 0xd0342a, redL: 0xf0604c, redD: 0x8f201a,
  cy: 0x35d8ff, cyL: 0xa6f2ff, cyD: 0x1d7fb0,
  pur: 0x8b4fd6, purL: 0xb98cf0, purD: 0x5b2f96,
  shell: 0x3f4740, shellTip: 0xc9462c,
};
const hzC = (i) => (((Math.floor(i / 2)) & 1) ? CC.hzK : CC.hz);
// 切角方管砲身：軸沿 z
function sqTubeZ(g, cx, cy, z0, z1, hw, hh, cut, colFn) {
  for (let z = z0; z <= z1; z++) for (let x = Math.floor(cx - hw - 1); x <= Math.ceil(cx + hw + 1); x++) for (let y = Math.floor(cy - hh - 1); y <= Math.ceil(cy + hh + 1); y++) {
    const dx = Math.abs(x + 0.5 - cx), dy = Math.abs(y + 0.5 - cy);
    if (dx > hw || dy > hh) continue;
    if (cut && dx > hw - cut && dy > hh - cut && (dx - (hw - cut)) + (dy - (hh - cut)) > cut) continue;
    const c = colFn(x, y, z, dx, dy);
    if (c == null) continue;
    put(g, x, y, z, c);
  }
}
// 砲口正面（+z 面）的暗色砲膛
function boreFront(g, cx, cy, z, hw, hh) {
  for (let x = Math.floor(cx - hw); x <= Math.ceil(cx + hw); x++) for (let y = Math.floor(cy - hh); y <= Math.ceil(cy + hh); y++) {
    if (Math.abs(x + 0.5 - cx) > hw || Math.abs(y + 0.5 - cy) > hh) continue;
    g.set(x, y, z, CC.blk);
  }
}

// ---------------------------------------------------------------- 初始
const CN_BASE_TOP = 12;
function buildCannonBase() {
  const g = new VoxelGrid();
  // 底層深鐵板 32×32
  chamBox(g, -16, 0, -16, 15, 0, 15, 3, CC.ironD);
  // 石磚基座 30×30（y1..3）
  chamBox(g, -15, 1, -15, 14, 3, 14, 2, (x, y, z) => {
    const edge = x <= -14 || x >= 13 || z <= -14 || z >= 13;
    const brick = ((Math.floor((x + 15) / 3) + Math.floor((z + 15) / 3) + y) & 1) ? CC.stone : CC.stoneL;
    return edge ? CC.stoneD : brick;
  });
  // 四角加固鐵柱（含黃銅鉚釘頂）
  for (const [cx, cz] of [[-16, -16], [13, -16], [-16, 13], [13, 13]]) {
    g.box(cx, 0, cz, cx + 2, 5, cz + 2, CC.iron);
    g.box(cx, 5, cz, cx + 2, 5, cz + 2, CC.ironL);
    g.set(cx + 1, 6, cz + 1, CC.br);
  }
  // 厚實砲座鼓身 24×24（y4..8），鐵箍腰線
  chamBox(g, -12, 4, -12, 11, 8, 11, 2, (x, y, z) => {
    const edge = x <= -11 || x >= 10 || z <= -11 || z >= 10;
    if (y === 6) return edge ? CC.ironD : CC.iron;
    return edge ? CC.stoneD : (((Math.floor((x + 15) / 3) + y) & 1) ? CC.stone : CC.stoneL);
  });
  // 砲座平台 y9 ＋ 下層轉盤
  chamBox(g, -13, 9, -13, 12, 9, 12, 2, CC.iron);
  discY(g, 0, 0, 10, 11, 10.2, (x, y, z, r) => r > 8.8 ? (y === 11 ? CC.brL : CC.br) : (y === 11 ? CC.ironL : CC.iron));
  // 兩側砲彈架（低矮，不影響旋轉砲管）
  for (const s of [-1, 1]) {
    const xa = s < 0 ? -17 : 14, xb = s < 0 ? -14 : 17;
    g.box(xa, 4, -6, xb, 4, 5, CC.ironD);
    for (let z = -5; z <= 4; z += 3) {
      g.box(xa, 5, z, xb, 6, z + 1, CC.rustD);
      g.set(s < 0 ? xb : xa, 5, z + 1, CC.br);
      g.box(xa + (s < 0 ? 0 : 3), 5, z, xa + (s < 0 ? 0 : 3), 6, z + 1, CC.shellTip);
    }
  }
  return g;
}
const CN_CY = 7.5;
function buildCannonHead() {
  const g = new VoxelGrid();
  // 旋轉座圈
  discY(g, 0, 0, 0, 1, 8.6, (x, y, z, r) => r > 7.4 ? CC.ironD : (y === 1 ? CC.ironL : CC.iron));
  // 砲架兩頰（砲耳板）
  for (const s of [-1, 1]) {
    const xa = s < 0 ? -10 : 7, xb = s < 0 ? -8 : 9;
    chamBox(g, xa, 1, -7, xb, 10, 6, 0, (x, y, z) => (y === 10 ? CC.ironL : (z === -7 || z === 6 || x === xa || x === xb) ? CC.iron : CC.ironL));
    // 砲耳軸：黃銅圓盤
    const xo = s < 0 ? xa - 1 : xb + 1;
    for (let y = 3; y <= 11; y++) for (let z = -4; z <= 4; z++) if (Math.hypot(y + 0.5 - CN_CY, z + 0.5) <= 3.2) g.set(xo, y, z, Math.hypot(y + 0.5 - CN_CY, z + 0.5) > 2.2 ? CC.brD : CC.br);
  }
  // 砲尾機匣（棕色）
  chamBox(g, -7, 2, -8, 6, 12, 3, 0, (x, y, z) => y === 12 ? CC.brownL : (y <= 3 ? CC.brown : CC.brown));
  // 後端砲閂＋把手
  g.box(-5, 4, -10, 4, 10, -9, CC.dk);
  g.box(-2, 6, -12, 1, 8, -11, CC.br);
  g.box(-6, 11, -11, -4, 13, -9, CC.ironL); // 瞄準具
  return g;
}
function buildCannonBarrels() {
  const g = new VoxelGrid();
  const cy = CN_CY;
  // 砲膛根部加粗
  sqTubeZ(g, 0, cy, 2, 7, 6.0, 5.5, 2, (x, y, z) => z === 2 ? CC.rustD : CC.rust);
  // 主砲身（鏽橘，向上收細一點的錯覺用砲箍分段）
  sqTubeZ(g, 0, cy, 8, 24, 5.0, 4.6, 1.5, (x, y, z, dx, dy) => (y + 0.5 > cy + 2.5 && dx < 2.5) ? CC.rustL : CC.rust);
  // 黃銅砲箍 ×2
  for (const z of [10, 17]) sqTubeZ(g, 0, cy, z, z + 1, 5.7, 5.3, 1.5, () => CC.br);
  // 暗紅／深鐵大口徑砲口
  sqTubeZ(g, 0, cy, 25, 28, 6.4, 6.0, 2, (x, y, z) => (z === 25) ? CC.dkD : CC.dk);
  boreFront(g, 0, cy, 28, 3.4, 3.2);
  return g;
}

// ---------------------------------------------------------------- A 超級大砲：低趴超寬砲車＋巨型短粗砲膛
const CA_BASE_TOP = 8;
function buildCannonABase() {
  const g = new VoxelGrid();
  // 超寬裝甲底盤 42×36
  chamBox(g, -21, 0, -18, 20, 0, 17, 3, CC.dkD);
  chamBox(g, -20, 1, -17, 19, 3, 16, 2, (x, y, z) => {
    const edge = x <= -19 || x >= 18 || z <= -16 || z >= 15;
    if (edge && y === 2) return hzC(x + z);
    return edge ? CC.dk : (y === 1 ? CC.odD : CC.od);
  });
  // 上階
  chamBox(g, -16, 4, -13, 15, 5, 12, 2, (x, y, z) => {
    const edge = x <= -15 || x >= 14 || z <= -12 || z >= 11;
    return y === 5 ? (edge ? CC.dkL : CC.odL) : (edge ? CC.odD : CC.od);
  });
  for (const [x, z] of [[-15, -12], [14, -12], [-15, 11], [14, 11], [-15, 0], [14, 0]]) g.set(x, 5, z, CC.br);
  // 四角液壓駐鋤（斜伸出去的支撐腳＋駐鋤板，與底盤相連）
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const x = sx * (18 + i), z = sz * (15 + i);
      g.box(x - 1, 1, z - 1, x + 1, 2, z + 1, i % 2 ? CC.st : CC.stL);
    }
    const fx = sx * 21, fz = sz * 18;
    g.box(fx - 2, 0, fz - 2, fx + 2, 1, fz + 2, CC.dk);
    g.box(fx - 2, 2, fz - 2, fx + 2, 2, fz + 2, CC.dkL);
    g.box(fx - 1, 3, fz - 1, fx + 1, 3, fz + 1, CC.hz);
  }
  // 兩側巨砲彈架：大顆砲彈（橫躺）
  for (const s of [-1, 1]) {
    const xa = s < 0 ? -23 : 17, xb = s < 0 ? -17 : 23;
    g.box(xa, 3, -8, xb, 3, 6, CC.dkD);
    for (const z of [-6, -1, 4]) {
      cylX(g, 5.6, z, xa, xb, 2.2, (x) => (x === xa || x === xb) ? CC.shellTip : ((x === (s < 0 ? xb - 1 : xa + 1)) ? CC.br : CC.shell));
    }
  }
  // 重型旋轉座圈
  discY(g, 0, 0, 6, 6, 12.5, (x, y, z, r) => r > 11.2 ? CC.dkD : CC.dk);
  discY(g, 0, 0, 7, 7, 11.0, (x, y, z, r) => r > 9.6 ? CC.brD : CC.dkL);
  return g;
}
const CA_CY = 10.5;
function buildCannonAHead() {
  const g = new VoxelGrid();
  discY(g, 0, 0, 0, 1, 10.5, (x, y, z, r) => r > 9.2 ? CC.dkD : CC.dk);
  // 厚重砲架兩頰（高聳包住砲膛）
  for (const s of [-1, 1]) {
    const xa = s < 0 ? -14 : 10, xb = s < 0 ? -11 : 13;
    chamBox(g, xa, 1, -12, xb, 16, 6, 0, (x, y, z) => y >= 15 ? CC.odL : ((z === -12 || z === 6) ? CC.odD : CC.od));
    g.box(xa, 8, -12, xb, 9, 6, CC.odD);
    const xo = s < 0 ? xa - 1 : xb + 1;
    for (let y = 5; y <= 16; y++) for (let z = -8; z <= 4; z++) { const r = Math.hypot(y + 0.5 - CA_CY, z + 2 + 0.5); if (r <= 4.2) g.set(xo, y, z, r > 3.0 ? CC.brD : CC.br); }
  }
  // 巨型砲尾
  chamBox(g, -10, 2, -14, 9, 18, 2, 2, (x, y, z) => y >= 17 ? CC.dkL : (z === -14 ? CC.dkD : CC.dk));
  // 砲尾警示條
  for (let x = -8; x <= 7; x++) g.set(x, 12, -14, hzC(x));
  // 後座液壓筒（砲尾上方兩側）
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -9 : 6;
    g.box(x0, 18, -12, x0 + 2, 20, -2, CC.st);
    g.box(x0, 18, -13, x0 + 2, 20, -13, CC.br);
  }
  return g;
}
function buildCannonABarrels() {
  const g = new VoxelGrid();
  const cy = CA_CY;
  // 巨型短粗砲膛
  sqTubeZ(g, 0, cy, 0, 6, 9.0, 8.5, 3, (x, y, z) => z === 0 ? CC.dkD : CC.dk);
  sqTubeZ(g, 0, cy, 7, 20, 8.0, 7.5, 2.5, (x, y, z, dx, dy) => (y + 0.5 > cy + 5 && dx < 4) ? CC.stL : (z % 7 === 0 ? CC.dkD : CC.st));
  // 黃銅加固環
  sqTubeZ(g, 0, cy, 12, 13, 8.8, 8.3, 2.5, () => CC.br);
  // 雙層大口徑砲口制退器（外擴＋側排氣孔）
  sqTubeZ(g, 0, cy, 21, 27, 10.5, 10.0, 3, (x, y, z, dx, dy) => {
    if ((z === 23 || z === 25) && dx > 9.0) return null; // 側排氣孔
    if (z === 21 || z === 27) return CC.dkD;
    return CC.dk;
  });
  sqTubeZ(g, 0, cy, 22, 22, 10.6, 10.1, 3, () => CC.brD);
  boreFront(g, 0, cy, 27, 6.0, 5.6);
  return g;
}

// ---------------------------------------------------------------- B 定時塔：高聳八角彈藥庫＋傾斜裝填短粗發射筒＋定時炸彈彈倉
const CB_BASE_TOP = 20;
function octPlate(g, y0, y1, R, colFn) {
  for (let y = y0; y <= y1; y++) for (let x = Math.floor(-R - 1); x <= Math.ceil(R + 1); x++) for (let z = Math.floor(-R - 1); z <= Math.ceil(R + 1); z++) {
    const dx = x + 0.5, dz = z + 0.5;
    if (!inOct(dx, dz, R, 0.42)) continue;
    const c = colFn(x, y, z, Math.hypot(dx, dz), R);
    if (c != null) put(g, x, y, z, c);
  }
}
function buildCannonBBase() {
  const g = new VoxelGrid();
  octPlate(g, 0, 1, 16.5, (x, y, z, r, R) => r > R - 1.6 ? CC.dkD : CC.dk);
  // 八角塔身
  octPlate(g, 2, 15, 12.5, (x, y, z, r, R) => {
    if (r > R - 1.3) return (y === 8 || y === 9) ? hzC(x + z) : CC.stD;
    if (y === 2 || y === 15) return CC.stD;
    return ((Math.floor((x + 20) / 4) + Math.floor(y / 3)) & 1) ? CC.st : CC.stL;
  });
  // 四向彈藥艙門（青色炸彈窗）
  for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    for (let w = -3; w <= 2; w++) for (let y = 5; y <= 12; y++) {
      const x = dx ? dx * 12 : w, z = dz ? dz * 12 : w;
      const frame = w === -3 || w === 2 || y === 5 || y === 12;
      g.set(x, y, z, frame ? CC.dkD : [CC.cy, true]);
    }
  }
  // 頂部平台
  octPlate(g, 16, 17, 14.0, (x, y, z, r, R) => r > R - 1.5 ? CC.dk : (y === 17 ? CC.dkL : CC.dkD));
  discY(g, 0, 0, 18, 19, 9.5, (x, y, z, r) => r > 8.2 ? CC.brD : (y === 19 ? CC.dkL : CC.dk));
  return g;
}
const CB_CY = 9.0;
function buildCannonBHead() {
  const g = new VoxelGrid();
  discY(g, 0, 0, 0, 1, 8.5, (x, y, z, r) => r > 7.3 ? CC.dkD : CC.dk);
  // 發射架兩頰
  for (const s of [-1, 1]) {
    const xa = s < 0 ? -10 : 7, xb = s < 0 ? -8 : 9;
    chamBox(g, xa, 1, -8, xb, 12, 5, 0, (x, y, z) => y === 12 ? CC.stL : CC.st);
  }
  // 機匣
  chamBox(g, -7, 2, -9, 6, 12, 2, 1, (x, y, z) => y === 12 ? CC.dkL : CC.dk);
  // 後方定時炸彈彈倉（青色炸彈，帶計時燈）
  chamBox(g, -8, 3, -16, 7, 11, -9, 1, (x, y, z) => (y === 11) ? CC.dkL : CC.dkD);
  for (const x of [-5, 0, 5]) for (const y of [6]) {
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) if (Math.abs(dx) + Math.abs(dy) < 3) g.set(x + dx, y + dy, -17, CC.dk);
    g.set(x, y, -17, [CC.cy, true]);
  }
  // 頂部定時鐘：抬高的圓形鐘座＋白色鐘面＋青色指針與刻度
  cylYI(g, 0, -2.5, 13, 14, 5.4, (x, y, z, r) => r > 4.4 ? CC.dkD : CC.dk);
  cylYI(g, 0, -2.5, 15, 15, 5.0, (x, y, z, r) => r > 3.9 ? CC.br : (r > 3.2 ? CC.stoneL : CC.stone));
  for (const [x, z] of [[0, -6], [0, 1], [-4, -3], [3, -3]]) g.set(x, 15, z, CC.red);
  g.set(0, 15, -2, CC.blk); g.set(0, 15, -3, [CC.cyL, true]); g.set(0, 15, -4, [CC.cy, true]);
  g.set(1, 15, -2, [CC.cy, true]); g.set(2, 15, -2, [CC.cy, true]);
  g.set(-1, 16, -2, CC.redL);
  return g;
}
function buildCannonBBarrels() {
  const g = new VoxelGrid();
  const cy = CB_CY;
  // 短粗發射筒
  cylZ(g, 0, cy, 1, 16, 6.2, (x, y, z, r) => r > 5.2 ? ((z % 5 === 0) ? CC.dkD : CC.stD) : (y + 0.5 > cy + 3 ? CC.stL : CC.st));
  // 青色計時環
  cylZ(g, 0, cy, 8, 9, 6.6, (x, y, z, r) => r > 5.6 ? [CC.cy, true] : null);
  // 寬口發射口
  cylZ(g, 0, cy, 17, 20, 7.4, (x, y, z, r) => z === 17 ? CC.dkD : (r > 6.2 ? CC.dk : (r > 4.4 ? CC.blk : (z === 20 ? [CC.cyD, true] : null))));
  // 筒內待發的定時炸彈（青色核心）
  cylZ(g, 0, cy, 18, 19, 4.2, (x, y, z, r) => r > 2.0 ? CC.dk : [CC.cy, true]);
  return g;
}

// ---------------------------------------------------------------- C 散射炮：圓形砲盤＋六角蜂巢 7 聯裝火箭巢
const CCC_BASE_TOP = 10;
function buildCannonCBase() {
  const g = new VoxelGrid();
  discY(g, 0, 0, 0, 1, 18.0, (x, y, z, r) => r > 16.4 ? CC.dkD : CC.dk);
  discY(g, 0, 0, 2, 4, 16.5, (x, y, z, r) => {
    if (r > 15.2) return y === 3 ? hzC(Math.round(Math.atan2(z + 0.5, x + 0.5) * 8)) : CC.stD;
    return y === 4 ? CC.stL : (((Math.floor(r / 2)) & 1) ? CC.st : CC.stD);
  });
  discY(g, 0, 0, 5, 6, 13.0, (x, y, z, r) => r > 11.8 ? CC.dk : (y === 6 ? CC.dkL : CC.dkD));
  // 兩側火箭彈艙（直立火箭彈）
  for (const s of [-1, 1]) {
    const cx = s * 17.5;
    g.box(cx - 3, 2, -5, cx + 2, 3, 5, CC.dkD);
    for (const [ox, oz] of [[-1.5, -3], [1.0, -3], [-1.5, 0.5], [1.0, 0.5], [-0.2, 3.5]]) {
      cylYI(g, cx + ox, oz, 4, 9, 1.3, (x, y, z, r) => y >= 8 ? CC.pur : (y === 6 ? CC.br : CC.st));
    }
  }
  discY(g, 0, 0, 7, 9, 10.5, (x, y, z, r) => r > 9.2 ? CC.brD : (y === 9 ? CC.dkL : CC.dk));
  return g;
}
const CC_CY = 9.5;
function buildCannonCHead() {
  const g = new VoxelGrid();
  discY(g, 0, 0, 0, 1, 9.5, (x, y, z, r) => r > 8.3 ? CC.dkD : CC.dk);
  // 旋轉支架
  for (const s of [-1, 1]) {
    const xa = s < 0 ? -12 : 10, xb = s < 0 ? -11 : 11;
    g.box(xa, 1, -4, xb, 9, 3, CC.st);
  }
  // 後端供彈艙
  chamBox(g, -9, 2, -12, 8, 8, -6, 1, (x, y, z) => y === 8 ? CC.dkL : CC.dk);
  return g;
}
function buildCannonCBarrels() {
  const g = new VoxelGrid();
  const cy = CC_CY;
  const R = 12.0;
  // 六角形蜂巢發射巢外殼
  for (let z = -6; z <= 14; z++) for (let x = -14; x <= 13; x++) for (let y = Math.floor(cy - 13); y <= Math.ceil(cy + 13); y++) {
    const dx = x + 0.5, dy = y + 0.5 - cy;
    if (!inHexA(dx, dy, R)) continue;
    if (z === 14 && inHexA(dx, dy, R - 1.4)) continue; // 正面開口，露出 7 根發射管
    let col = z === 14 ? CC.brD : (z === -6 ? CC.dkD : CC.dk);
    if (z !== 14 && z !== -6 && !inHexA(dx, dy, R - 1.2) && (z % 6 === 2)) col = CC.dkL; // 外殼加強肋
    g.set(x, y, z, col);
  }
  // 7 根向前伸出的發射管（清楚看出「齊射」）
  const tubes = [[0, 0]];
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 6; tubes.push([Math.cos(a) * 6.4, Math.sin(a) * 6.4]); }
  for (const [tx, ty] of tubes) {
    cylZ(g, tx, cy + ty, -4, 22, 2.8, (x, y, z, r) => r > 2.0 ? (z >= 21 ? CC.dkD : (z >= 15 ? CC.st : CC.stD)) : (z >= 22 ? CC.blk : CC.stL));
    cylZ(g, tx, cy + ty, 21, 22, 3.2, (x, y, z, r) => r > 2.4 ? CC.dkD : null); // 管口環
    cylZ(g, tx, cy + ty, 20, 20, 2.0, () => CC.pur); // 紫色識別環
  }
  return g;
}

// ---------------------------------------------------------------- D 推推炮：楔形前裝甲＋超長砲管＋方形衝擊推板
const CD_BASE_TOP = 11;
function buildCannonDBase() {
  const g = new VoxelGrid();
  chamBox(g, -15, 0, -17, 14, 0, 16, 2, CC.dkD);
  chamBox(g, -14, 1, -16, 13, 3, 15, 2, (x, y, z) => {
    const edge = x <= -13 || x >= 12 || z <= -15 || z >= 14;
    return edge ? CC.dk : (y === 1 ? CC.odD : CC.od);
  });
  // 前方楔形斜裝甲（衝擊反作用支撐）
  for (let y = 4; y <= 9; y++) for (let x = -12; x <= 11; x++) {
    const zf = 15 - Math.floor((y - 4) * 0.9);
    for (let z = 6; z <= zf; z++) g.set(x, y, z, (z === zf) ? (y % 3 === 0 ? CC.red : CC.st) : CC.stD);
    g.set(x, y, zf, (Math.abs(x + 0.5) < 3) ? CC.redL : (y % 2 ? CC.stL : CC.st));
  }
  // 後方配重塊
  chamBox(g, -11, 4, -17, 10, 7, -11, 1, (x, y, z) => y === 7 ? CC.dkL : CC.dk);
  for (let x = -9; x <= 8; x++) if (((x + 9) >> 1) & 1) g.box(x, 5, -17, x, 6, -17, CC.hz); else g.box(x, 5, -17, x, 6, -17, CC.hzK);
  // 兩側液壓穩定腳
  for (const s of [-1, 1]) {
    const xa = s < 0 ? -18 : 14, xb = s < 0 ? -14 : 18;
    g.box(xa, 1, -4, xb, 3, 6, CC.dk);
    g.box(xa, 4, -3, xb, 4, 5, CC.stL);
    g.box(s < 0 ? xa : xb, 2, -2, s < 0 ? xa : xb, 3, 4, CC.red);
  }
  discY(g, 0, -2, 4, 8, 10.0, (x, y, z, r) => r > 8.8 ? CC.dkD : CC.dk);
  discY(g, 0, -2, 9, 10, 9.0, (x, y, z, r) => r > 7.8 ? CC.brD : (y === 10 ? CC.dkL : CC.dk));
  return g;
}
const CD_CY = 8.0;
function buildCannonDHead() {
  const g = new VoxelGrid();
  discY(g, 0, 0, 0, 1, 8.2, (x, y, z, r) => r > 7.0 ? CC.dkD : CC.dk);
  for (const s of [-1, 1]) {
    const xa = s < 0 ? -10 : 7, xb = s < 0 ? -8 : 9;
    chamBox(g, xa, 1, -8, xb, 11, 5, 0, (x, y, z) => y === 11 ? CC.odL : CC.od);
  }
  chamBox(g, -7, 2, -12, 6, 12, 1, 1, (x, y, z) => y === 12 ? CC.dkL : CC.dk);
  // 砲尾紅色衝擊蓄能罐
  cylX(g, 9, -13, -6, 5, 3.2, (x) => (x === -6 || x === 5) ? CC.dkD : ((x % 4 === 0) ? CC.redL : CC.red));
  return g;
}
function buildCannonDBarrels() {
  const g = new VoxelGrid();
  const cy = CD_CY;
  sqTubeZ(g, 0, cy, 0, 5, 6.0, 5.6, 2, () => CC.dk);
  sqTubeZ(g, 0, cy, 6, 36, 4.6, 4.3, 1.5, (x, y, z, dx, dy) => (y + 0.5 > cy + 2.6 && dx < 2) ? CC.stL : CC.st);
  for (const z of [12, 22, 31]) sqTubeZ(g, 0, cy, z, z + 1, 5.3, 5.0, 1.5, () => CC.red);
  // 兩側液壓活塞（沿砲管）
  for (const s of [-1, 1]) {
    cylZ(g, s * 7.2, cy - 1.5, 2, 26, 1.7, (x, y, z) => z > 20 ? CC.stL : CC.dkL);
    cylZ(g, s * 7.2, cy - 1.5, 26, 30, 1.1, () => CC.br);
  }
  // 前端方形衝擊推板砲口
  sqTubeZ(g, 0, cy, 37, 38, 6.0, 5.6, 1.5, () => CC.dkD);
  for (let x = -10; x <= 9; x++) for (let y = Math.floor(cy - 9); y <= Math.ceil(cy + 9); y++) {
    const dx = Math.abs(x + 0.5), dy = Math.abs(y + 0.5 - cy);
    if (dx > 10 || dy > 9) continue;
    if (dx > 8 && dy > 7) continue;
    const rim = dx > 8.5 || dy > 7.5;
    for (let z = 39; z <= 41; z++) g.set(x, y, z, rim ? (z === 41 ? CC.redL : CC.red) : (z === 41 ? CC.dkL : CC.dk));
  }
  // 推板正面同心衝擊紋
  for (let x = -6; x <= 5; x++) for (let y = Math.floor(cy - 5); y <= Math.ceil(cy + 5); y++) {
    const dx = Math.abs(x + 0.5), dy = Math.abs(y + 0.5 - cy);
    if ((dx > 4.5 || dy > 3.5) && dx < 6.5 && dy < 5.5) g.set(x, y, 41, CC.hz);
  }
  boreFront(g, 0, cy, 41, 2.4, 2.2);
  return g;
}

function cannonParts(branch = null) {
  const b = mgBranchKey(branch);
  const key = 'cannon:' + b;
  if (cache.has(key)) return cache.get(key);
  const vs = MG_VOXEL;
  const mk = (grid) => gridToGroup(grid, { voxel: vs, origin: [0, 0, 0] });
  const D = {
    '':  { base: buildCannonBase,  head: buildCannonHead,  barrels: buildCannonBarrels,  top: CN_BASE_TOP,  cy: CN_CY,  mz: { xs: [0], z: 29 }, badgeY: 3.25, recoil: 0.22, off: null },
    a:   { base: buildCannonABase, head: buildCannonAHead, barrels: buildCannonABarrels, top: CA_BASE_TOP,  cy: CA_CY,  mz: { xs: [0], z: 28 }, badgeY: 3.05, recoil: 0.34, off: null },
    b:   { base: buildCannonBBase, head: buildCannonBHead, barrels: buildCannonBBarrels, top: CB_BASE_TOP,  cy: CB_CY,  mz: { xs: [0], z: 21 }, badgeY: 3.05, recoil: 0.18, off: null },
    c:   { base: buildCannonCBase, head: buildCannonCHead, barrels: buildCannonCBarrels, top: CCC_BASE_TOP, cy: CC_CY,  mz: { xs: [0, -5.54, 5.54, -5.54, 5.54, 0, 0], ys: [CC_CY, CC_CY + 3.2, CC_CY + 3.2, CC_CY - 3.2, CC_CY - 3.2, CC_CY + 6.4, CC_CY - 6.4], z: 23 }, badgeY: 2.75, recoil: 0.12, off: null },
    d:   { base: buildCannonDBase, head: buildCannonDHead, barrels: buildCannonDBarrels, top: CD_BASE_TOP,  cy: CD_CY,  mz: { xs: [0], z: 42 }, badgeY: 2.95, recoil: 0.30, off: [0, -2 * MG_VOXEL] },
  }[b];
  const headY = D.top * vs;
  const base = mk(D.base()), head = mk(D.head()), barrels = mk(D.barrels());
  head.position.y = headY; barrels.position.y = headY;
  const muzzles = D.mz.xs.map((x, i) => new THREE.Vector3(x * vs, headY + (D.mz.ys ? D.mz.ys[i] : D.cy) * vs, D.mz.z * vs));
  const parts = { branch: b, base, head, barrels, headY, pitchCell: D.cy, muzzles, badgeY: D.badgeY, recoil: D.recoil, off: D.off };
  cache.set(key, parts);
  return parts;
}

export function hasVoxelTurret(type, branch = null) { return VOXEL_TURRET_TYPES.includes(type); }
export function voxelTurretStats(type) { return type === 'mg' ? mgParts().stats : null; }

// 建立一座精細體素機槍塔：
// root（含固定底座 base）→ pivot/head（水平旋轉 yaw）→ pitchPivot（俯仰）→ 砲頭 ＋ barrels（後座力）
function createCoreVoxelTurretInstance(type, branch = null) {
  if (type !== 'mg' && type !== 'ice' && type !== 'cannon') return null;
  if (type === 'ice') return createIceCrystalInstance(branch);
  const p = type === 'cannon' ? cannonParts(branch) : mgParts(branch);
  const root = new THREE.Group(); root.name = 'voxelTurret_' + type + (p.branch ? '_' + p.branch : '');
  root.position.y = MG_BASE_Y;
  root.add(p.base.clone(true));
  const pivot = new THREE.Group(); pivot.name = 'voxelTurretHead';
  root.add(pivot);
  const pitchPivot = new THREE.Group(); pitchPivot.name = 'voxelTurretPitch';
  if (p.off) { pivot.position.x = p.off[0]; pivot.position.z = p.off[1]; }
  pivot.add(pitchPivot);
  let barrels = null, recoilParts = [], spinParts = [], muzzles = [];
  if (p.stationary) {
    root.add(p.pad.clone(true));
    const jet = p.jet.clone(true); jet.name = 'voxelTurretJet';
    root.add(jet);
    muzzles = p.muzzles.map((v) => { const m = new THREE.Object3D(); m.position.copy(v); jet.add(m); return m; });
    if (p.radar) { const rd = root.getObjectByName('voxelTurretRadar'); if (rd) spinParts = [{ mesh: rd, speed: 1.4, axis: 'y' }]; }
    barrels = jet;
  } else {
    pitchPivot.position.y = p.headY + (p.pitchCell ?? 8.5) * MG_VOXEL; // 俯仰軸在砲管中心高度（各分支依自身砲管高度）
    const inner = new THREE.Group(); inner.position.y = -pitchPivot.position.y;
    pitchPivot.add(inner);
    inner.add(p.head.clone(true));
    barrels = new THREE.Group(); barrels.name = 'voxelTurretBarrels';
    inner.add(barrels);
    barrels.add(p.barrels.clone(true));
    muzzles = p.muzzles.map((v) => { const m = new THREE.Object3D(); m.position.copy(v); barrels.add(m); return m; });
    recoilParts = [barrels];
  }
  root.userData.voxelTurret = type;
  root.userData.voxelBranch = p.branch || null;
  return {
    root, group: root, base: root, pivot, head: pivot, pitchPivot, barrels, recoilParts, muzzles, spinParts,
    branch: p.branch || null, stationary: !!p.stationary, badgeY: p.badgeY || null, kick: 0, recoil: (type === 'ice' || type === 'cannon') ? p.recoil : (p.branch === 'b' ? 0.17 : p.branch === 'a' ? 0.09 : 0.13),
  };
}


// ❄️ 寒冰塔 v2：固定重裝底座＋待機自轉／微浮動的冰晶核心（＋霜環），360° 免轉頭，發射點在冰晶頂端
function createIceCrystalInstance(branch = null) {
  const p = iceParts(branch);
  const root = new THREE.Group(); root.name = 'voxelTurret_ice' + (p.branch ? '_' + p.branch : '');
  root.position.y = MG_BASE_Y;
  root.add(p.base.clone(true));
  const pivot = new THREE.Group(); pivot.name = 'voxelTurretHead'; // 保留空的 head 節點，寒冰塔不隨 yaw 轉動
  root.add(pivot);
  const crystal = p.crystal.clone(true); crystal.name = 'voxelIceCrystal';
  root.add(crystal);
  const m = new THREE.Object3D(); m.position.copy(p.muzzle); crystal.add(m);
  const spinParts = [{ mesh: crystal, speed: p.spin }];
  const floatParts = [{ mesh: crystal, amp: p.bob, speed: 1.7, baseY: 0, phase: 0 }];
  let ring = null;
  if (p.ring) {
    ring = p.ring.clone(true); ring.name = 'voxelIceRing';
    root.add(ring);
    spinParts.push({ mesh: ring, speed: p.ringSpin });
    floatParts.push({ mesh: ring, amp: p.bob * 0.7, speed: 1.3, baseY: 0, phase: 1.4 });
  }
  root.userData.voxelTurret = 'ice';
  root.userData.voxelBranch = p.branch || null;
  return {
    root, group: root, base: root, pivot, head: pivot, pitchPivot: null, barrels: null, recoilParts: [], muzzles: [m], spinParts, floatParts,
    crystal, ring, crystalIdle: true, branch: p.branch || null, stationary: true, badgeY: p.badgeY, kick: 0, recoil: 0,
  };
}

// ===== 20261224b 全部 13 座重裝軍事體素塔（13 型 × 初始/A/B/C/D = 65 套）統一分派 =====
export const VOXEL_TURRET_TYPES = ['mg', 'ice', 'cannon', 'sniper', 'flamethrower', 'sky_cannon', 'tesla', 'charm', 'aura', 'barracks', 'spikes', 'miner', 'summoner'];

// 統一微動畫清單：相容 spinParts／idleSpin 兩種命名與 {mesh, speed, axis} 結構（同一 mesh 只收一次）
function normalizeSpinList(inst) {
  const out = [], seen = new Set();
  for (const list of [inst.spinParts, inst.idleSpin]) {
    if (!Array.isArray(list)) continue;
    for (const sp of list) {
      const mesh = sp && (sp.isObject3D ? sp : sp.mesh);
      if (!mesh || seen.has(mesh)) continue;
      seen.add(mesh);
      out.push({ mesh, speed: Number.isFinite(sp.speed) ? sp.speed : 1, axis: sp.axis || 'y' });
    }
  }
  return out;
}
function normalizeFloatList(inst) {
  if (!Array.isArray(inst.floatParts)) return [];
  return inst.floatParts.filter((fp) => fp && fp.mesh).map((fp) => ({
    mesh: fp.mesh, amp: Number.isFinite(fp.amp) ? fp.amp : 0.05, speed: Number.isFinite(fp.speed) ? fp.speed : 1.7,
    baseY: Number.isFinite(fp.baseY) ? fp.baseY : fp.mesh.position.y, phase: fp.phase || 0,
  }));
}
function normalizeVoxelInstance(type, inst) {
  if (!inst) return null;
  inst.root = inst.root || inst.group;
  inst.group = inst.group || inst.root;
  inst.pivot = inst.pivot || inst.head;
  inst.head = inst.head || inst.pivot;
  inst.pitchPivot = inst.pitchPivot || null;
  inst.muzzles = Array.isArray(inst.muzzles) ? inst.muzzles.filter(Boolean) : [];
  inst.recoilParts = Array.isArray(inst.recoilParts) ? inst.recoilParts.filter(Boolean) : (inst.barrels ? [inst.barrels] : []);
  inst.spinParts = normalizeSpinList(inst);
  inst.idleSpin = inst.spinParts;
  inst.floatParts = normalizeFloatList(inst);
  inst.spikeGroup = inst.spikeGroup || null;
  inst.stationary = !!inst.stationary || !VOXEL_AIM_TYPES.has(type) || (type === 'mg' && inst.branch === 'c');
  if (!Number.isFinite(inst.badgeY)) {
    inst.root.updateMatrixWorld(true);
    const bb = new THREE.Box3().setFromObject(inst.root);
    const wp = inst.root.getWorldPosition(new THREE.Vector3());
    inst.badgeY = +(bb.max.y - wp.y + inst.root.position.y + 0.45).toFixed(2);
  }
  inst.kick = inst.kick || 0;
  inst.recoil = Number.isFinite(inst.recoil) ? inst.recoil : 0;
  return inst;
}
// 統一入口：建立任一座體素塔（type × branch），回傳統一結構
export function buildVoxelTurret(THREE_, type, branch = null) {
  let inst = null;
  if (type === 'mg' || type === 'ice' || type === 'cannon') inst = createCoreVoxelTurretInstance(type, branch);
  else if (WEAPON_TURRET_TYPES.includes(type)) inst = buildWeaponTurret(THREE, type, branch);
  else if (ENERGY_TURRET_TYPES.includes(type)) inst = buildEnergyTurret(THREE, type, branch);
  else if (UTILITY_TURRET_TYPES.includes(type)) inst = buildUtilityTurret(THREE, type, branch);
  return normalizeVoxelInstance(type, inst);
}

// 既有呼叫端沿用的名稱（game.js）
export function createVoxelTurretInstance(type, branch = null) { return buildVoxelTurret(THREE, type, branch); }
