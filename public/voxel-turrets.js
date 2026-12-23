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

// 20261223ac 加高底座：格座標 x,z ∈ [-13,12]，中心在格角 0；y 從 0 往上
// 層次：底部寬石基（y0..3）→ 中段收束的石鐵塔柱（y4..11）＋四向階梯斜角支撐肋條 → 上層外擴平台（y28..29）→ 黃銅轉盤環（y30）
// 全部是 1:1:1 細格立方體素堆疊，不做任何 Y 軸拉伸
const MG_LIFT = 24; // 砲頭／雙管／砲口整體上移的體素格數
function buildMgBase() {
  const g = new VoxelGrid();
  // 底層深鐵板 26×26
  g.box(-13, 0, -13, 12, 0, 12, C.ironD);
  // 寬石磚基座 24×24，三層，交錯明暗磚縫
  for (let y = 1; y <= 3; y++) for (let x = -12; x <= 11; x++) for (let z = -12; z <= 11; z++) {
    const edge = x === -12 || x === 11 || z === -12 || z === 11;
    const course = y === 2 && ((x + 12) % 6 === 0 || (z + 12) % 6 === 0);
    const brick = ((Math.floor((x + 12) / 3) + Math.floor((z + 12) / 3) + y) & 1) ? C.stone : C.stoneL;
    g.set(x, y, z, edge || course ? C.stoneD : brick);
  }
  // 深鐵邊框
  for (let x = -13; x <= 12; x++) for (const z of [-13, 12]) g.set(x, 2, z, C.iron);
  for (let z = -13; z <= 12; z++) for (const x of [-13, 12]) g.set(x, 2, z, C.iron);
  // 四角加固鐵腳（3×3，高到 y=4，頂端黃銅鉚釘）
  for (const [cx, cz] of [[-13, -13], [10, -13], [-13, 10], [10, 10]]) {
    g.box(cx, 0, cz, cx + 2, 4, cz + 2, C.iron);
    g.box(cx, 4, cz, cx + 2, 4, cz + 2, C.ironL);
    g.set(cx + 1, 5, cz + 1, C.brass);
  }
  // 中段石鐵塔柱：下段 14×14（y4..6）、鐵箍（y7）、上段 12×12（y8..11），四角切角
  const pillar = (y0, y1, r, band) => {
    for (let y = y0; y <= y1; y++) for (let x = -r; x <= r - 1; x++) for (let z = -r; z <= r - 1; z++) {
      const cxr = x <= -r + 1 || x >= r - 2, czr = z <= -r + 1 || z >= r - 2;
      if (cxr && czr && (x === -r || x === r - 1) && (z === -r || z === r - 1)) continue;
      const cornerCol = cxr && czr;
      let col = cornerCol ? C.stoneD : (((Math.floor((x + 12) / 3) + y) & 1) ? C.stone : C.stoneL);
      if (y === band) col = cornerCol ? C.ironD : C.stoneD;
      g.set(x, y, z, col);
    }
  };
  pillar(4, 6, 7, 5);
  // 鐵箍 y=7（四面中央嵌黃銅鉚釘）
  for (let x = -7; x <= 6; x++) for (let z = -7; z <= 6; z++) {
    const cxr = x <= -6 || x >= 5, czr = z <= -6 || z >= 5;
    if (cxr && czr && (x === -7 || x === 6) && (z === -7 || z === 6)) continue;
    g.set(x, 7, z, (x === -7 || x === 6 || z === -7 || z === 6) ? C.iron : C.ironL);
  }
  for (const [x, z] of [[-1, -7], [0, -7], [-1, 6], [0, 6], [-7, -1], [-7, 0], [6, -1], [6, 0]]) g.set(x, 7, z, C.brass);
  pillar(8, 27, 6, 10);
  // 中上段再加一道鐵箍（y18），讓高塔柱有節奏層次
  for (let x = -6; x <= 5; x++) for (let z = -6; z <= 5; z++) {
    const cxr = x <= -5 || x >= 4, czr = z <= -5 || z >= 4;
    if (cxr && czr && (x === -6 || x === 5) && (z === -6 || z === 5)) continue;
    g.set(x, 18, z, (x === -6 || x === 5 || z === -6 || z === 5) ? C.iron : C.ironL);
  }
  for (const [x, z] of [[-1, -6], [0, -6], [-1, 5], [0, 5], [-6, -1], [-6, 0], [5, -1], [5, 0]]) g.set(x, 18, z, C.brass);
  // 上段石縫
  for (let x = -6; x <= 5; x++) for (let z = -6; z <= 5; z++) {
    if (g.has(x, 23, z) && (x === -6 || x === 5 || z === -6 || z === 5)) g.set(x, 23, z, C.stoneD);
  }
  // 四向階梯斜角支撐肋條（從基座往塔柱逐層收束）
  for (let i = 0; i < 4; i++) {
    const y0 = 4 + i, out = 11 - i * 2;
    for (let w = -2; w <= 1; w++) for (let d = out - 1; d <= out; d++) {
      const col = i === 3 ? C.ironL : (i & 1 ? C.stoneD : C.stone);
      g.box(w, y0, d, w, y0, d, col);
      g.box(w, y0, -d - 1, w, y0, -d - 1, col);
      g.box(d, y0, w, d, y0, w, col);
      g.box(-d - 1, y0, w, -d - 1, y0, w, col);
    }
  }
  // 上層外擴平台：鐵板 y28（16×16）＋石磚 y29（14×14）
  g.box(-8, 28, -8, 7, 28, 7, C.iron);
  for (const [cx, cz] of [[-8, -8], [7, -8], [-8, 7], [7, 7]]) g.clear(cx, 28, cz, cx, 28, cz);
  for (let x = -7; x <= 6; x++) for (let z = -7; z <= 6; z++) {
    const edge = x === -7 || x === 6 || z === -7 || z === 6;
    g.set(x, 29, z, edge ? C.stoneD : (((Math.floor((x + 12) / 3) + Math.floor((z + 12) / 3)) & 1) ? C.stone : C.stoneL));
  }
  // 上層黃銅轉盤環
  for (let x = -6; x <= 5; x++) for (let z = -6; z <= 5; z++) {
    const r = Math.hypot(x + 0.5, z + 0.5);
    if (r <= 6.2) g.set(x, 30, z, r > 4.6 ? C.brass : C.ironL);
  }
  return g;
}

// 砲塔本體：以轉軸中心為格角 0；y 從轉盤頂（絕對 y=7）起算，這裡用區域座標 y=0 起
function buildMgHead() {
  const g = new VoxelGrid();
  // 旋轉座圈
  for (let x = -5; x <= 4; x++) for (let z = -5; z <= 4; z++) if (Math.hypot(x + 0.5, z + 0.5) <= 5.2) g.set(x, 0, z, C.ironD);
  // 砲塔殼 12 寬 × 7 高 × 12 深（z -6..5）
  for (let y = 1; y <= 7; y++) for (let x = -6; x <= 5; x++) for (let z = -6; z <= 5; z++) {
    const cxr = x <= -5 || x >= 4, czr = z <= -5 || z >= 4;
    if (cxr && czr && (x === -6 || x === 5) && (z === -6 || z === 5)) continue; // 切角
    let col = C.steel;
    if (y === 1) col = C.steelD;
    if (y === 7) col = C.steelL;
    if (y === 4 && (x === -6 || x === 5 || z === -6 || z === 5)) col = C.steelD; // 裝甲分縫
    g.set(x, y, z, col);
  }
  // 前方裝甲護盾（z=6），中間留雙管出口
  for (let y = 1; y <= 6; y++) for (let x = -5; x <= 4; x++) g.set(x, y, 6, y === 6 ? C.steelL : C.steel);
  g.clear(-4, 3, 6, -2, 5, 6); g.clear(1, 3, 6, 3, 5, 6);
  // 黃銅飾條：砲塔頂緣一圈
  for (let x = -5; x <= 4; x++) for (const z of [-6, 5]) if (!(Math.abs(x) > 4)) g.set(x, 7, z, C.brass);
  for (let z = -5; z <= 4; z++) for (const x of [-6, 5]) g.set(x, 7, z, C.brass);
  // 黃銅鉚釘（四角）
  for (const [x, z] of [[-5, -5], [4, -5], [-5, 4], [4, 4]]) g.set(x, 8, z, C.brassL);
  // 頂部艙蓋
  g.box(-2, 8, -3, 1, 8, 0, C.steelD);
  g.box(-1, 9, -2, 0, 9, -1, C.ironL);
  // 頂部青色光學瞄具（發光）
  g.box(-1, 8, 2, 0, 8, 3, C.ironD);
  g.box(-1, 9, 2, 0, 9, 3, C.cyan, true);
  g.set(-1, 9, 4, C.cyanL, true); g.set(0, 9, 4, C.cyanL, true);
  // 側面青色能量核心（左右各一，發光）＋黃銅框
  for (const sx of [-6, 5]) {
    const fx = sx === -6 ? -6 : 5;
    for (let y = 3; y <= 5; y++) for (let z = -2; z <= 1; z++) g.set(fx, y, z, C.steelD);
    g.set(fx, 4, -1, C.cyan, true); g.set(fx, 4, 0, C.cyan, true);
    g.set(fx, 3, -1, C.brassD); g.set(fx, 3, 0, C.brassD); g.set(fx, 5, -1, C.brassD); g.set(fx, 5, 0, C.brassD);
  }
  // 後方散熱排氣口
  for (let y = 2; y <= 6; y++) for (let x = -3; x <= 2; x++) g.set(x, y, -6, (y & 1) ? C.vent : C.ironD);
  g.box(-4, 2, -7, 3, 2, -7, C.ironD);
  for (let x = -3; x <= 2; x += 1) g.set(x, 3, -7, C.iron);
  g.box(-4, 6, -7, 3, 6, -7, C.ironD);
  // 左側彈藥箱（橄欖綠）x -10..-7
  for (let y = 1; y <= 5; y++) for (let x = -10; x <= -7; x++) for (let z = -4; z <= 2; z++) {
    let col = (y === 3) ? C.oliveD : ((x + z) & 1 ? C.olive : C.oliveL);
    if (y === 5) col = C.oliveL;
    g.set(x, y, z, col);
  }
  g.box(-10, 5, -4, -7, 5, -4, C.oliveD);
  g.set(-9, 6, -1, C.ironL); g.set(-8, 6, -1, C.ironL); // 提把
  // 彈藥箱黃銅扣
  g.set(-10, 3, -1, C.brass); g.set(-10, 3, 0, C.brass);
  // 金黃子彈帶：從彈藥箱頂端一格一格排進機匣左側
  for (let i = 0; i <= 3; i++) {
    const x = -7 + i;
    g.set(x, 6, -1, C.bullet); g.set(x, 6, 0, C.bullet);
    g.set(x, 6, -2, C.bulletTip); // 彈頭
  }
  for (let z = -1; z <= 0; z++) { g.set(-6, 5, z, C.bullet); }
  return g;
}

// 雙管：區域座標，y 以砲管中心排列；砲管從 z=6（護盾前）延伸
function buildMgBarrels() {
  const g = new VoxelGrid();
  for (const bx of [-4, 1]) { // 每根 3 寬：bx..bx+2，中心 bx+1
    // 根部加粗護套
    g.box(bx - 0, 2, 6, bx + 2, 6, 7, C.ironD);
    // 砲管主體
    for (let z = 8; z <= 16; z++) {
      const ring = (z === 9 || z === 12 || z === 15); // 階梯狀散熱環
      for (let y = 3; y <= 5; y++) for (let x = bx; x <= bx + 2; x++) {
        const center = x === bx + 1 && y === 4;
        if (center && z >= 8) { g.set(x, y, z, C.iron); continue; }
        g.set(x, y, z, ring ? C.ironL : C.iron);
      }
      if (ring) { // 散熱環上下左右凸出一格
        g.set(bx + 1, 6, z, C.ironD); g.set(bx + 1, 2, z, C.ironD); g.set(bx - 1, 4, z, C.ironD); g.set(bx + 3, 4, z, C.ironD);
      }
    }
    // 黃銅槍口制退環
    for (let y = 2; y <= 6; y++) for (let x = bx - 1; x <= bx + 3; x++) {
      if ((y === 2 || y === 6) && (x === bx - 1 || x === bx + 3)) continue;
      g.set(x, y, 17, C.brass);
      g.set(x, y, 18, C.brassD);
    }
    // 黑色空心槍口：正面中心挖深
    g.del(bx + 1, 4, 18); g.del(bx + 1, 4, 17); g.del(bx + 1, 4, 16);
    g.set(bx + 1, 4, 15, C.black);
  }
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
  const headY = (7 + MG_LIFT) * vs; // 轉盤頂（20261223ac 加高底座後上移 MG_LIFT 格）
  head.position.y = headY; barrels.position.y = headY;
  // 砲口：槍口前端 z=19 格角，中心 y=4.5、x=-2.5 / +2.5
  const muzzles = [-2.5, 2.5].map((x) => new THREE.Vector3(x * vs, headY + 4.5 * vs, 19 * vs));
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
