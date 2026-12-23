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
  cyan: 0x3fe3ff, cyanL: 0xa8f6ff,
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
  // 可愛又帥氣的「雙眼」青色瞄準鏡（護盾上半，左右各一 4×3 發光）＋黃銅框
  for (const ex of [-8, 4]) {
    for (let y = 13; y <= 17; y++) for (let x = ex - 1; x <= ex + 4; x++) {
      const inner = x >= ex && x <= ex + 3 && y >= 14 && y <= 16;
      g.set(x, y, 11, inner ? C.cyan : C.brass);
    }
    // 眼睛高光（左上角亮點）讓表情更可愛
    g.set(ex, 16, 11, C.cyanL, true); g.set(ex + 1, 16, 11, C.cyanL, true); g.set(ex, 15, 11, C.cyanL, true);
    for (let y = 14; y <= 16; y++) for (let x = ex; x <= ex + 3; x++) if (!(x <= ex + 1 && y >= 15)) g.set(x, y, 11, C.cyan, true);
    // 眉毛（裝甲斜線）
    g.set(ex - 1, 18, 11, C.steelD); g.set(ex, 18, 11, C.ironD); g.set(ex + 1, 18, 11, C.ironD); g.set(ex + 2, 18, 11, C.ironD); g.set(ex + 3, 18, 11, C.ironD); g.set(ex + 4, 18, 11, C.steelD);
  }
  // 雙眼中間的黃銅鼻樑飾條
  g.box(-2, 14, 11, 1, 16, 11, C.brass);
  g.box(-1, 13, 11, 0, 13, 11, C.brassD); g.box(-1, 17, 11, 0, 17, 11, C.brassD);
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
  // 側面青色能量核心（左右各一，發光）＋黃銅框
  for (const fx of [-11, 10]) {
    for (let y = 5; y <= 9; y++) for (let z = -4; z <= 3; z++) {
      const inner = y >= 6 && y <= 8 && z >= -3 && z <= 2;
      g.set(fx, y, z, inner ? C.cyan : C.brassD);
    }
    for (let z = -2; z <= 1; z++) g.set(fx, 7, z, C.cyanL, true);
  }
  // 後方散熱排氣口
  for (let y = 4; y <= 17; y++) for (let x = -6; x <= 5; x++) g.set(x, y, Z0, (y % 3 === 0) ? C.ironD : C.vent);
  g.box(-7, 4, Z0 - 1, 6, 4, Z0 - 1, C.ironD);
  g.box(-7, 17, Z0 - 1, 6, 17, Z0 - 1, C.ironD);
  for (let y = 5; y <= 16; y++) { g.set(-7, y, Z0 - 1, C.iron); g.set(6, y, Z0 - 1, C.iron); }
  // 左側加大彈藥箱（橄欖綠）x -18..-12
  for (let y = 3; y <= 12; y++) for (let x = -18; x <= -12; x++) for (let z = -7; z <= 5; z++) {
    if ((z === -7 || z === 5) && (x === -18 || x === -12)) continue;
    let col = (y === 7 || y === 8) ? C.oliveD : ((x + z) & 1 ? C.olive : C.oliveL);
    if (y === 12) col = C.oliveL;
    if (y === 3) col = C.oliveD;
    g.set(x, y, z, col);
  }
  // 彈藥箱蓋縫＋黃銅扣＋提把
  for (let z = -6; z <= 4; z++) g.set(-18, 10, z, C.oliveD);
  g.box(-18, 7, -2, -18, 8, 1, C.brass);
  g.box(-16, 13, -1, -14, 13, 0, C.ironL); g.set(-16, 14, -1, C.ironL); g.set(-16, 14, 0, C.ironL); g.set(-14, 14, -1, C.ironL); g.set(-14, 14, 0, C.ironL);
  g.box(-16, 14, -1, -14, 14, 0, C.ironL);
  // 金黃子彈鍊：從彈藥箱頂端兩格寬排進砲頭左側，再垂入機匣
  for (let x = -13; x <= -9; x++) for (let z = -2; z <= 1; z++) {
    g.set(x, 13, z, (z === -2 || z === 1) ? C.bulletTip : C.bullet);
  }
  for (let x = -13; x <= -11; x += 2) for (let z = -1; z <= 0; z++) g.set(x, 14, z, C.brassD); // 鍊節
  for (let y = 11; y <= 12; y++) for (let z = -2; z <= 1; z++) g.set(-11, y, z, (z === -2 || z === 1) ? C.bulletTip : C.bullet);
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

const cache = new Map();
export const MG_VOXEL = 0.066;
const MG_BASE_Y = 0.09; // 玩家色底座圓盤上方

function mgParts() {
  if (cache.has('mg')) return cache.get('mg');
  const vs = MG_VOXEL;
  const base = gridToGroup(buildMgBase(), { voxel: vs, origin: [0, 0, 0] });
  // head/barrels 以「絕對 y」建模後平移：模型 y=0 對應砲塔旋轉中心
  const headGrid = buildMgHead();
  const head = gridToGroup(headGrid, { voxel: vs, origin: [0, 0, 0] });
  const barrelGrid = buildMgBarrels();
  const barrels = gridToGroup(barrelGrid, { voxel: vs, origin: [0, 0, 0] });
  const headY = MG_HEAD_CELL * vs; // 旋轉座圈底（20261223ad 大頭矮壯版）
  head.position.y = headY; barrels.position.y = headY;
  // 砲口：槍口前端 z=19 格角，中心 y=4.5、x=-2.5 / +2.5
  // 20261223ad 砲口對準加粗雙管中心
  const muzzles = [-5.5, 4.5].map((x) => new THREE.Vector3(x * vs, headY + 8.5 * vs, 30 * vs));
  const stats = { base: base.userData.stats, head: head.userData.stats, barrels: barrels.userData.stats };
  const parts = { base, head, barrels, muzzles, stats };
  cache.set('mg', parts);
  return parts;
}

export function hasVoxelTurret(type) { return type === 'mg'; }
export function voxelTurretStats(type) { return type === 'mg' ? mgParts().stats : null; }

// 建立一座精細體素機槍塔：root（含固定底座 base）→ pivot（旋轉砲塔）→ head ＋ barrels（後座力）
export function createVoxelTurretInstance(type) {
  if (type !== 'mg') return null;
  const p = mgParts();
  const root = new THREE.Group(); root.name = 'voxelTurret_mg';
  root.position.y = MG_BASE_Y;
  root.add(p.base.clone(true));
  const pivot = new THREE.Group(); pivot.name = 'voxelTurretHead';
  root.add(pivot);
  pivot.add(p.head.clone(true));
  const barrels = new THREE.Group(); barrels.name = 'voxelTurretBarrels';
  pivot.add(barrels);
  barrels.add(p.barrels.clone(true));
  const muzzles = p.muzzles.map((v) => { const m = new THREE.Object3D(); m.position.copy(v); barrels.add(m); return m; });
  root.userData.voxelTurret = type;
  return { root, base: root, pivot, barrels, muzzles, recoil: 0.13 };
}
