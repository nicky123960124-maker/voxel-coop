// 20261224 T-153 第 3 組：士兵塔／地刺／挖礦塔／召喚塔（初始＋A/B/C/D，共 20 套）重裝軍事體素造型
// - 自包含模組：只依賴傳入的 THREE；共用快取 BoxGeometry（1×1×1）與 MeshLambertMaterial
// - 統一細格體素：1 voxel = VS 世界單位，格座標以格角 0 為中心，y 從 0 往上
// - 4 座塔皆為全向／功能塔：stationary: true（免轉頭）
// 無外部依賴：THREE 由呼叫端傳入

export const UTILITY_TURRET_TYPES = ['barracks', 'spikes', 'miner', 'summoner'];
export const VS = 0.066;
const BASE_Y = 0.09; // 玩家色底座圓盤上方（與 voxel-turrets.js 一致）

// ---------------------------------------------------------------- 調色盤（重裝軍事風）
const P = {
  od: 0x5c6a36, odL: 0x74844a, odD: 0x424d26,
  dk: 0x3a4149, dkL: 0x525b65, dkD: 0x262b31,
  st: 0x6d7680, stL: 0x8b949e, stD: 0x4f5760,
  conc: 0x8f9194, concL: 0xa8aaad, concD: 0x6c6e72,
  br: 0xd9a93e, brL: 0xf2cc62, brD: 0x9c7622,
  hz: 0xe2b321, hzK: 0x1d2024,
  blk: 0x121519, vent: 0x1f252c,
  sand: 0xb59b66, sandL: 0xcdb482, sandD: 0x8d7649,
  wood: 0x7a5532, woodD: 0x52381f, woodL: 0x9a7048,
  white: 0xe8edf1,
  // 士兵塔
  red: 0xd23a2e, redD: 0x8e221b, redL: 0xef6a5c,
  blue: 0x2f5fa8, blueL: 0x5a8bd6, blueD: 0x1f3f73,
  crm: 0xc62839, crmD: 0x7d1622,
  pur: 0x8b4bd6, purL: 0xb98af0, purD: 0x5b2c94,
  org: 0xf07a1e, orgL: 0xffb347, flame: 0xffd24a,
  // 地刺
  bld: 0x9e1b24, bldD: 0x5c0f15, bldL: 0xd9444c,
  pink: 0xf2a3a8,
  grn: 0x3f8f3a, grnL: 0x6fc25f, grnD: 0x255c24,
  tox: 0x8dff4a, toxL: 0xc8ff9a,
  spr: 0x7c4fd6, sprL: 0xa986f0, sprD: 0x4d2d8f,
  gold: 0xf0c23a, goldL: 0xffe48a, goldD: 0xb0851c,
  rust: 0x8a4a2a,
  // 挖礦
  ore: 0x6b5a48, oreL: 0x8a7660,
  cy: 0x35d8ff, cyL: 0xa6f2ff,
  tile: 0x9aa3ad, tileL: 0xc3cad2,
  las: 0xc05cff, lasL: 0xe8b6ff,
  cas: 0x1f6b3a, casL: 0x2f8a4d, casD: 0x144a27,
  // 召喚
  lapis: 0x23408f, lapisL: 0x3a5fb8, lapisD: 0x172a61,
  rune: 0x4cc4ff, runeL: 0xb8ecff,
  holy: 0xffe27a, holyL: 0xfff6cf,
  ivr: 0xe6e0cc, ivrD: 0xbdb59c,
  wind: 0x3fd0e8, windL: 0xa8f2ff,
  arc: 0xb26bff, arcL: 0xdcb8ff,
  gol: 0x6f6a62, golL: 0x8d877d, golD: 0x4c4843,
  runeR: 0xff4a3a, runeRL: 0xff9a8a,
};

// ---------------------------------------------------------------- 體素格
class G {
  constructor() { this.c = new Map(); }
  set(x, y, z, col, glow = false) { if (Array.isArray(col)) { glow = !!col[1]; col = col[0]; } this.c.set(x + ',' + y + ',' + z, { col, glow }); return this; }
  del(x, y, z) { this.c.delete(x + ',' + y + ',' + z); return this; }
  has(x, y, z) { return this.c.has(x + ',' + y + ',' + z); }
  box(x0, y0, z0, x1, y1, z1, col, glow = false) {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++)
      for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++)
        for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) this.set(x, y, z, col, glow);
    return this;
  }
  clear(x0, y0, z0, x1, y1, z1) {
    for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++)
      for (let y = Math.min(y0, y1); y <= Math.max(y0, y1); y++)
        for (let z = Math.min(z0, z1); z <= Math.max(z0, z1); z++) this.del(x, y, z);
    return this;
  }
  // 只畫外殼
  shell(x0, y0, z0, x1, y1, z1, col) {
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++)
      if (x === x0 || x === x1 || y === y0 || y === y1 || z === z0 || z === z1) this.set(x, y, z, col);
    return this;
  }
}
const inOct = (dx, dz, R, cut = 0.42) => Math.max(Math.abs(dx), Math.abs(dz)) <= R && Math.abs(dx) + Math.abs(dz) <= R * (2 - cut);
const cham = (x, z, x0, x1, z0, z1, cut) => Math.min(x - x0, x1 - x) + Math.min(z - z0, z1 - z) < cut;
const hzc = (i, a = P.hz, b = P.hzK) => ((Math.floor(i / 2)) & 1) ? b : a;

// 圓盤（軸 Y）
function discY(g, cx, cz, y0, y1, R, col) {
  for (let y = y0; y <= y1; y++) for (let x = Math.floor(cx - R - 1); x <= Math.ceil(cx + R + 1); x++) for (let z = Math.floor(cz - R - 1); z <= Math.ceil(cz + R + 1); z++) {
    const r = Math.hypot(x + 0.5 - cx, z + 0.5 - cz); if (r > R) continue;
    const c = typeof col === 'function' ? col(x, y, z, r, R) : col; if (c != null) g.set(x, y, z, c);
  }
}
// 圓環（軸 Y）
function ringY(g, cx, cz, y0, y1, R, th, col) { discY(g, cx, cz, y0, y1, R, (x, y, z, r) => r >= R - th ? (typeof col === 'function' ? col(x, y, z, r, R) : col) : null); }
// 八角盤（軸 Y）
function octY(g, cx, cz, y0, y1, R, col, cut = 0.42) {
  for (let y = y0; y <= y1; y++) for (let x = Math.floor(cx - R - 1); x <= Math.ceil(cx + R + 1); x++) for (let z = Math.floor(cz - R - 1); z <= Math.ceil(cz + R + 1); z++) {
    const dx = x + 0.5 - cx, dz = z + 0.5 - cz; if (!inOct(dx, dz, R, cut)) continue;
    const c = typeof col === 'function' ? col(x, y, z, Math.hypot(dx, dz), R) : col; if (c != null) g.set(x, y, z, c);
  }
}
// 切角方盒
function chamBox(g, x0, y0, z0, x1, y1, z1, cut, col) {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    if (cut && cham(x, z, x0, x1, z0, z1, cut)) continue;
    const c = typeof col === 'function' ? col(x, y, z) : col; if (c != null) g.set(x, y, z, c);
  }
}
// 直立圓柱
function cylY(g, cx, cz, y0, y1, R, col) { discY(g, cx, cz, y0, y1, R, col); }
// 軸沿 X 的圓柱
function cylX(g, cy, cz, x0, x1, R, col) {
  for (let x = x0; x <= x1; x++) for (let y = Math.floor(cy - R - 1); y <= Math.ceil(cy + R + 1); y++) for (let z = Math.floor(cz - R - 1); z <= Math.ceil(cz + R + 1); z++) {
    const r = Math.hypot(y + 0.5 - cy, z + 0.5 - cz); if (r > R) continue;
    const c = typeof col === 'function' ? col(x, y, z, r, R) : col; if (c != null) g.set(x, y, z, c);
  }
}
// 軸沿 Z 的圓柱
function cylZ(g, cx, cy, z0, z1, R, col) {
  for (let z = z0; z <= z1; z++) for (let x = Math.floor(cx - R - 1); x <= Math.ceil(cx + R + 1); x++) for (let y = Math.floor(cy - R - 1); y <= Math.ceil(cy + R + 1); y++) {
    const r = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (r > R) continue;
    const c = typeof col === 'function' ? col(x, y, z, r, R) : col; if (c != null) g.set(x, y, z, c);
  }
}
// 直立尖刺（向上收尖）：底部半徑 r0
function spikeUp(g, cx, cz, y0, h, r0, col, tipCol) {
  for (let i = 0; i < h; i++) {
    const R = Math.max(0.5, r0 * (1 - i / h));
    for (let x = Math.floor(cx - R - 1); x <= Math.ceil(cx + R + 1); x++) for (let z = Math.floor(cz - R - 1); z <= Math.ceil(cz + R + 1); z++) {
      const r = Math.hypot(x + 0.5 - cx, z + 0.5 - cz); if (r > R) continue;
      g.set(x, y0 + i, z, (i >= h - 2 && tipCol != null) ? tipCol : (typeof col === 'function' ? col(x, y0 + i, z, r, R, i) : col));
    }
  }
}
// 向下收尖的鑽頭
function drillDown(g, cx, cz, yTop, h, r0, col, tipCol) {
  for (let i = 0; i < h; i++) {
    const R = Math.max(0.5, r0 * (1 - i / h));
    const y = yTop - i;
    for (let x = Math.floor(cx - R - 1); x <= Math.ceil(cx + R + 1); x++) for (let z = Math.floor(cz - R - 1); z <= Math.ceil(cz + R + 1); z++) {
      const r = Math.hypot(x + 0.5 - cx, z + 0.5 - cz); if (r > R) continue;
      // 螺旋溝槽
      const ang = Math.atan2(z + 0.5 - cz, x + 0.5 - cx);
      const groove = Math.sin(ang * 2 + i * 0.9) > 0.55;
      g.set(x, y, z, (i >= h - 2 && tipCol != null) ? tipCol : (groove ? P.stD : (typeof col === 'function' ? col(x, y, z, r) : col)));
    }
  }
}
// 像素圖樣貼在 +z 面（rows 由上到下；legend 字元→顏色）
function pixelFront(g, x0, yTop, z, rows, legend) {
  for (let r = 0; r < rows.length; r++) for (let c = 0; c < rows[r].length; c++) {
    const ch = rows[r][c]; if (ch === '.' || !(ch in legend)) continue;
    g.set(x0 + c, yTop - r, z, legend[ch]);
  }
}
// 像素圖樣平貼在頂面（rows 由 -z 到 +z）
function pixelTop(g, x0, y, z0, rows, legend) {
  for (let r = 0; r < rows.length; r++) for (let c = 0; c < rows[r].length; c++) {
    const ch = rows[r][c]; if (ch === '.' || !(ch in legend)) continue;
    g.set(x0 + c, y, z0 + r, legend[ch]);
  }
}
// 城垛（沿一圈，間隔放）
function crenel(g, x0, z0, x1, z1, y0, y1, col, step = 4, w = 2) {
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    const onEdge = x === x0 || x === x1 || z === z0 || z === z1; if (!onEdge) continue;
    const t = (x === x0 || x === x1) ? z - z0 : x - x0;
    if (Math.floor(t / step) % 2 === 0 && (t % step) < w + 1) g.box(x, y0, z, x, y1, z, col);
  }
}
// 沙包（交錯堆疊）
function sandbags(g, x0, x1, z0, z1, y0, rows = 2) {
  for (let r = 0; r < rows; r++) {
    const y = y0 + r * 2;
    for (let x = x0 + (r % 2); x <= x1; x += 3) for (let z = z0; z <= z1; z++) {
      const c = ((x + z + r) % 3 === 0) ? P.sandL : ((x + r) % 2 ? P.sand : P.sandD);
      g.box(x, y, z, Math.min(x + 2, x1 + 1), y + 1, z, c);
    }
  }
}

// ---------------------------------------------------------------- 幾何／材質快取
let BOX = null; const MATS = new Map();
function boxGeo(THREE) { if (!BOX) { BOX = new THREE.BoxGeometry(1, 1, 1); BOX.userData.shared = true; } return BOX; }
function mat(THREE, col, glow) {
  const k = (glow ? 'g' : 's') + col;
  if (!MATS.has(k)) {
    const m = glow ? new THREE.MeshLambertMaterial({ color: col, emissive: col, emissiveIntensity: 0.85 }) : new THREE.MeshLambertMaterial({ color: col });
    m.userData.shared = true; MATS.set(k, m);
  }
  return MATS.get(k);
}
// 以 InstancedMesh 輸出（固體一組＋每種發光色一組），大量方塊仍保持低 draw call
function gridToGroup(THREE, g, origin = [0, 0, 0]) {
  const grp = new THREE.Group();
  const solid = [], glow = new Map();
  for (const [k, v] of g.c) { const p = k.split(',').map(Number); if (v.glow) { if (!glow.has(v.col)) glow.set(v.col, []); glow.get(v.col).push(p); } else solid.push([p, v.col]); }
  const M = new THREE.Matrix4(), C = new THREE.Color();
  const mk = (list, material, colored) => {
    if (!list.length) return;
    const im = new THREE.InstancedMesh(boxGeo(THREE), material, list.length);
    list.forEach((it, i) => {
      const p = colored ? it[0] : it;
      M.makeScale(VS, VS, VS); M.setPosition((p[0] + 0.5 - origin[0]) * VS, (p[1] + 0.5 - origin[1]) * VS, (p[2] + 0.5 - origin[2]) * VS);
      im.setMatrixAt(i, M);
      if (colored) im.setColorAt(i, C.setHex(it[1]));
    });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.castShadow = !material.emissive || material.emissive.getHex() === 0; im.receiveShadow = true;
    im.userData.voxelInstances = true;
    grp.add(im);
  };
  if (solid.length) {
    let vm = MATS.get('vc'); if (!vm) { vm = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: false }); vm.userData.shared = true; MATS.set('vc', vm); }
    mk(solid, vm, true);
  }
  for (const [col, list] of glow) mk(list, mat(THREE, col, true), false);
  grp.userData.voxels = g.c.size;
  return grp;
}

// ================================================================ 🛡️ 士兵塔 barracks
// 原概念：體素小堡壘（石座＋土色牆＋大門＋四角城垛＋旗桿紅旗金徽）→ 士兵從營房出擊駐守
// 分支：A 鐵壁盾衛（反傷主坦）／B 精銳劍陣（四兵橫掃）／C 投矛獵兵（遠程對空）／D 狂戰死士（烈焰自爆）

function flag(g, x, y0, z, h, fw, fh, col, emblem) {
  g.box(x, y0, z, x, y0 + h, z, P.stL);
  g.set(x, y0 + h + 1, z, P.brL);
  for (let i = 1; i <= fw; i++) for (let j = 0; j < fh; j++) g.set(x + i, y0 + h - j, z, (i === fw && j === fh - 1) ? col : col);
  if (emblem != null) { const ex = x + Math.ceil(fw / 2), ey = y0 + h - Math.floor(fh / 2); g.set(ex, ey, z + 1, emblem); g.set(ex, ey, z - 1, emblem); g.set(ex, ey - 1, z + 1, emblem); g.set(ex, ey - 1, z - 1, emblem); }
}
function archDoor(g, cx, z, y0, w, h, frame, door, bars) {
  const x0 = cx - Math.floor(w / 2), x1 = x0 + w - 1;
  for (let x = x0 - 1; x <= x1 + 1; x++) for (let y = y0; y <= y0 + h + 1; y++) {
    const inside = x >= x0 && x <= x1 && y <= y0 + h - 1;
    const arch = y >= y0 + h && x >= x0 + 1 && x <= x1 - 1 && y === y0 + h;
    if (inside || arch) g.set(x, y, z, (bars && (x - x0) % 2 === 1 && y < y0 + h) ? bars : door);
    else if (y <= y0 + h + 1) g.set(x, y, z, frame);
  }
}
function slit(g, x, y0, z, h = 3) { g.box(x, y0, z, x, y0 + h - 1, z, P.blk); }
const SHIELD = ['WWWWWWW', 'WBBBBBW', 'WBBWBBW', 'WBWWWBW', 'WBBWBBW', '.WBBBW.', '..WBW..', '...W...'];
const CROSSED = ['W.....W', 'SW...WS', '.SW.WS.', '..SWS..', '...S...', '..SWS..', '.WS.SW.', 'GS...SG'];
const SPEAR_EMBLEM = ['...W...', '..WWW..', '...S...', '.P.S.P.', 'PP.S.PP', '.P.S.P.', '...S...', '...S...'];
const SKULL = ['.WWWWW.', 'WWWWWWW', 'WKWWWKW', 'WWWKWWW', '.WWWWW.', '.W.W.W.'];

// ---- 初始：方形裝甲營房＋大門＋沙包＋城垛＋紅旗
function barracksInit() {
  const g = new G();
  chamBox(g, -15, 0, -15, 14, 2, 14, 3, (x, y) => y === 2 ? P.dkL : P.dk);
  chamBox(g, -13, 3, -13, 12, 3, 12, 2, P.concD);
  chamBox(g, -10, 4, -10, 9, 21, 9, 2, (x, y, z) => {
    if (y === 12) return P.odD;
    if (x === -10 || x === 9 || z === -10 || z === 9) return (y % 6 === 0) ? P.odD : P.od;
    return P.odD;
  });
  for (const [cx, cz] of [[-11, -11], [8, -11], [-11, 8], [8, 8]]) {
    g.box(cx, 4, cz, cx + 2, 22, cz + 2, cx < 0 ? P.stD : P.st);
    g.box(cx, 12, cz, cx + 2, 12, cz + 2, P.dk);
  }
  archDoor(g, 0, 9, 4, 6, 10, P.stL, P.woodD, P.wood);
  g.box(-4, 4, 10, 3, 4, 11, P.conc);
  g.box(-1, 17, 10, 0, 19, 10, P.white); g.box(-2, 18, 10, 1, 18, 10, P.white);
  for (const z of [-5, 3]) { slit(g, 9, 15, z); slit(g, -10, 15, z); }
  slit(g, -5, 15, -10); slit(g, 4, 15, -10);
  chamBox(g, -12, 22, -12, 11, 23, 11, 3, (x, y) => y === 23 ? P.st : P.stD);
  crenel(g, -12, -12, 11, 11, 24, 26, P.stL, 4);
  flag(g, 0, 24, -1, 15, 9, 6, P.red, P.gold);
  sandbags(g, -12, -6, 12, 14, 4, 2);
  sandbags(g, 5, 12, 12, 14, 4, 2);
  return { base: g, top: 41 };
}

// ---- A 鐵壁盾衛：寬厚要塞＋四座圓形角堡＋正面大盾徽
function barracksA() {
  const g = new G();
  octY(g, 0, 0, 0, 2, 18.5, (x, y, z, r, R) => r > R - 1.6 ? P.dkD : (y === 2 ? P.dkL : P.dk));
  chamBox(g, -11, 3, -11, 10, 20, 10, 3, (x, y) => (y === 11 || y === 12) ? P.blueD : (y % 4 === 0 ? P.stD : P.st));
  for (const [cx, cz] of [[-11.5, -11.5], [11.5, -11.5], [-11.5, 11.5], [11.5, 11.5]]) {
    cylY(g, cx, cz, 3, 26, 5.2, (x, y, z, r, R) => r > R - 1.2 ? (y % 5 === 0 ? P.dk : P.stD) : P.st);
    cylY(g, cx, cz, 27, 28, 6.0, (x, y, z, r, R) => r > R - 1.2 ? P.dkL : P.stL);
    for (let a = 0; a < 8; a++) { const an = a / 8 * Math.PI * 2; const x = Math.round(cx + Math.cos(an) * 5 - 0.5), z = Math.round(cz + Math.sin(an) * 5 - 0.5); if (a % 2 === 0) g.box(x, 29, z, x, 30, z, P.stL); }
    const sx = Math.round(cx + (cx < 0 ? -4.5 : 4)), sz = Math.round(cz + (cz < 0 ? -4.5 : 4));
    g.box(sx, 18, sz, sx, 20, sz, P.blk);
  }
  pixelFront(g, -4, 18, 10, SHIELD, { W: P.white, B: P.blue });
  g.box(-5, 11, 10, -5, 19, 10, P.stL); g.box(4, 11, 10, 4, 19, 10, P.stL);
  archDoor(g, 0, 10, 3, 6, 8, P.dkL, P.dkD, P.stD);
  chamBox(g, -12, 21, -12, 11, 22, 11, 3, P.stD);
  crenel(g, -12, -12, 11, 11, 23, 24, P.st, 4);
  flag(g, 0, 22, -1, 14, 9, 6, P.blue, P.white);
  for (const x of [-10, 6]) {
    g.box(x, 3, 14, x + 4, 3, 15, P.woodD);
    for (let i = 0; i < 5; i++) { g.set(x + i, 4 + i, 14, P.wood); g.set(x + 4 - i, 4 + i, 15, P.woodL); if (i === 4) { g.set(x + i, 9, 14, P.stL); g.set(x + 4 - i, 9, 15, P.stL); } }
  }
  return { base: g, top: 38 };
}

// ---- B 精銳劍陣：長條營舍＋雙坡屋頂＋三扇門＋武器架＋交叉雙劍徽＋深紅旗
function barracksB() {
  const g = new G();
  chamBox(g, -17, 0, -12, 16, 2, 11, 3, (x, y) => y === 2 ? P.dkL : P.dk);
  g.box(-15, 3, -9, 14, 15, 8, (x, y, z) => {
    if (y === 3) return P.dkD;
    if (z === 8 || z === -9 || x === -15 || x === 14) return (y % 4 === 0) ? P.odD : P.od;
    return P.odD;
  });
  for (let i = 0; i < 6; i++) {
    const za = -10 + i, zb = 9 - i;
    g.box(-16, 16 + i, za, 15, 16 + i, za + 1, i === 5 ? P.dkL : P.dk);
    g.box(-16, 16 + i, zb - 1, 15, 16 + i, zb, i === 5 ? P.dkL : P.dkD);
  }
  for (let i = 0; i < 5; i++) { g.box(-15, 16 + i, -8 + i, -15, 16 + i, 7 - i, P.odD); g.box(14, 16 + i, -8 + i, 14, 16 + i, 7 - i, P.odD); }
  for (const cx of [-10, 0, 10]) archDoor(g, cx, 8, 3, 4, 7, P.stD, P.woodD, null);
  pixelFront(g, -4, 15, 8, CROSSED, { W: P.white, S: P.stL, G: P.br });
  for (const x of [-17, 16]) {
    g.box(x, 3, -6, x, 3, 5, P.woodD);
    for (const z of [-5, -2, 1, 4]) { g.box(x, 4, z, x, 10, z, P.stL); g.box(x, 6, z - 1, x, 6, z + 1, P.br); g.set(x, 11, z, P.white); }
    g.box(x, 7, -6, x, 7, 5, P.wood);
  }
  flag(g, -1, 22, -1, 12, 10, 5, P.crm, P.brL);
  return { base: g, top: 35 };
}

// ---- C 投矛獵兵：高聳木造瞭望塔＋外挑投矛平台＋長矛束＋紫旗
function barracksC() {
  const g = new G();
  chamBox(g, -12, 0, -12, 11, 2, 11, 3, (x, y) => y === 2 ? P.dkL : P.dk);
  for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) for (let i = 0; i < 6; i++) {
    const x = sx < 0 ? -(11 - i) : (9 - i), z = sz < 0 ? -(11 - i) : (9 - i);
    g.box(x, 3 + i, z, x + 1, 3 + i, z + 1, P.dkD);
  }
  chamBox(g, -7, 3, -7, 6, 27, 6, 2, (x, y, z) => {
    if (y === 12 || y === 21) return P.woodD;
    if (x === -7 || x === 6 || z === -7 || z === 6) return ((Math.floor(y / 3) + Math.floor((x + z + 20) / 3)) & 1) ? P.wood : P.woodL;
    return P.woodD;
  });
  for (const [cx, cz] of [[-8, -8], [6, -8], [-8, 6], [6, 6]]) g.box(cx, 3, cz, cx + 1, 28, cz + 1, P.stD);
  archDoor(g, 0, 6, 3, 4, 8, P.stD, P.woodD, null);
  g.box(-1, 15, 6, 0, 17, 6, P.blk); g.box(-1, 15, -7, 0, 17, -7, P.blk);
  // 梯子（背面）
  for (let y = 3; y <= 27; y++) { if (y % 3 === 0) g.box(-2, y, -8, 1, y, -8, P.woodL); }
  g.box(-2, 3, -8, -2, 27, -8, P.wood); g.box(1, 3, -8, 1, 27, -8, P.wood);
  pixelFront(g, -4, 26, 6, SPEAR_EMBLEM, { W: P.white, S: P.woodL, P: P.purL });
  chamBox(g, -11, 28, -11, 10, 29, 10, 3, (x, y) => y === 29 ? P.st : P.dk);
  for (let x = -11; x <= 10; x += 3) { g.box(x, 30, 10, x, 32, 10, P.wood); g.box(x, 30, -11, x, 32, -11, P.wood); }
  for (let z = -8; z <= 7; z += 3) { g.box(10, 30, z, 10, 32, z, P.wood); g.box(-11, 30, z, -11, 32, z, P.wood); }
  g.box(-11, 33, -11, 10, 33, -11, P.woodL); g.box(-11, 33, 10, 10, 33, 10, P.woodL); g.box(10, 33, -11, 10, 33, 10, P.woodL); g.box(-11, 33, -11, -11, 33, 10, P.woodL);
  // 長矛架：木桶＋一束斜插長矛
  cylY(g, -6.5, -6.5, 30, 33, 2.6, (x, y, z, r, R) => r > R - 1 ? P.woodD : P.wood);
  for (const [ox, oz] of [[-8, -7], [-7, -6], [-6, -7], [-7, -8]]) for (let i = 0; i < 11; i++) g.set(ox, 32 + i, oz - Math.floor(i / 4), P.woodL);
  for (const [ox, oz] of [[-8, -7], [-7, -6], [-6, -7], [-7, -8]]) { g.set(ox, 43, oz - 2, P.stL); g.set(ox, 44, oz - 2, P.white); }
  // 哨兵小棚
  for (const [cx, cz] of [[4, -8], [8, -8], [4, -4], [8, -4]]) g.box(cx, 30, cz, cx, 35, cz, P.wood);
  for (let i = 0; i < 3; i++) g.box(3 + i, 36 + i, -9 + i, 9 - i, 36 + i, -3 - i, i === 2 ? P.dkL : P.dk);
  flag(g, 6, 36, -6, 9, 7, 4, P.pur, P.white);
  return { base: g, top: 46 };
}

// ---- D 狂戰死士：低矮暗紅八角碉堡＋骷髏徽＋四角火焰盆＋油桶＋黑旗
function barracksD() {
  const g = new G();
  octY(g, 0, 0, 0, 2, 18, (x, y, z, r, R) => r > R - 2 ? hzc(x + z) : (y === 2 ? P.dkL : P.dk));
  octY(g, 0, 0, 3, 6, 16.2, (x, y, z, r, R) => r > 14.0 ? (y === 6 ? P.dkL : P.dk) : null);
  octY(g, 0, 0, 3, 14, 14.5, (x, y, z, r, R) => {
    if (r > R - 1.3) return (y === 8) ? P.dkD : (((x * 7 + z * 3 + y) % 11 === 0) ? P.redD : P.red);
    return P.redD;
  });
  // 正面削平以便貼門與徽記：在 +z 面
  archDoor(g, 0, 14, 3, 6, 8, P.dkL, P.dkD, P.stD);
  pixelFront(g, -4, 13, 14, SKULL, { W: P.white, K: P.blk });
  octY(g, 0, 0, 15, 16, 15.2, (x, y, z, r, R) => r > R - 1.4 ? P.dkD : P.dk);
  const fires = [];
  for (const [cx, cz] of [[-10.5, -10.5], [10.5, -10.5], [-10.5, 10.5], [10.5, 10.5]]) {
    cylY(g, cx, cz, 17, 19, 3.0, (x, y, z, r, R) => r > R - 1.1 ? P.dkD : P.blk);
    fires.push([cx, cz]);
  }
  for (const cx of [-5, 0, 5]) cylY(g, cx, -12.5, 17, 22, 2.3, (x, y, z, r) => (y === 19 || y === 20) ? P.hzK : P.redD);
  flag(g, 0, 17, -1, 13, 9, 6, P.blk, P.red);
  return { base: g, top: 31, fires };
}
function addFlames(g, fires, y0) {
  for (const [cx, cz] of fires) {
    for (let i = 0; i < 5; i++) {
      const R = 2.0 - i * 0.35;
      for (let x = Math.floor(cx - 3); x <= Math.ceil(cx + 3); x++) for (let z = Math.floor(cz - 3); z <= Math.ceil(cz + 3); z++) {
        const r = Math.hypot(x + 0.5 - cx + (i > 2 ? 0.5 : 0), z + 0.5 - cz); if (r > R) continue;
        g.set(x, y0 + i, z, i < 2 ? P.org : (i < 4 ? P.orgL : P.flame), true);
      }
    }
  }
}

// ================================================================ 🌵 地刺 spikes
// 原概念：平貼地板的鐵板＋3×3 彈出尖刺（怪物從上面走過，spikeGroup 上下彈出）→ 一律維持低矮地面陷阱
// 分支：A 倒鉤血刺（疊層流血）／B 彈射飛針（飛針對空）／C 彈簧跳板（彈飛回推）／D 貪婪捕獸夾（定身賞金）
function spikePlate(g, R, edge, face, faceFn) {
  octY(g, 0, 0, 0, 0, R + 0.8, edge);
  octY(g, 0, 0, 1, 2, R, faceFn || face);
}
function rivets(g, pts, y, col) { for (const [x, z] of pts) g.set(x, y, z, col); }

// ---- 初始：裝甲地板＋3×3 鋼刺
function spikesInit() {
  const b = new G(), s = new G();
  spikePlate(b, 15, P.dkD, null, (x, y, z, r, R) => r > R - 1.5 ? P.dk : ((Math.floor((x + 20) / 5) + Math.floor((z + 20) / 5)) & 1 ? P.stD : P.st));
  // 黃黑警示邊
  octY(b, 0, 0, 2, 2, 15, (x, y, z, r, R) => (r > R - 1.5 && r <= R - 0.0) ? hzc(x + z + (Math.abs(x) > Math.abs(z) ? 0 : 0)) : null);
  rivets(b, [[-12, -12], [12, -12], [-12, 12], [12, 12]], 2, P.stL);
  for (const sx of [-8, 0, 8]) for (const sz of [-8, 0, 8]) {
    ringY(b, sx + 0.5, sz + 0.5, 2, 2, 3.2, 1.0, P.dkD); // 刺孔
    spikeUp(s, sx + 0.5, sz + 0.5, 1, 8, 2.3, (x, y, z, r) => r < 0.8 ? P.white : P.stL, P.white);
  }
  return { base: b, spikes: s, top: 9 };
}
// ---- A 倒鉤血刺：暗紅地板＋血槽＋帶倒鉤的血紅長刺（中央巨刺）
function spikesA() {
  const b = new G(), s = new G();
  spikePlate(b, 15.5, P.bldD, null, (x, y, z, r, R) => r > R - 1.5 ? P.dkD : (((x + z) % 7 === 0) ? P.bldD : P.dk));
  // 血槽十字
  for (let i = -13; i <= 13; i++) { b.set(i, 2, -4, P.bld); b.set(i, 2, 4, P.bld); b.set(-4, 2, i, P.bld); b.set(4, 2, i, P.bld); }
  const mk = (cx, cz, h, r0, barb) => {
    ringY(b, cx, cz, 2, 2, r0 + 1.4, 1.0, P.bldD);
    spikeUp(s, cx, cz, 1, h, r0, (x, y, z, r) => r < 0.8 ? P.bldL : P.bld, P.pink);
    if (barb) for (const yy of [Math.floor(h * 0.45), Math.floor(h * 0.7)]) {
      const rr = r0 * (1 - yy / h) + 0.6;
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { s.set(Math.round(cx + dx * rr - 0.5), yy + 1, Math.round(cz + dz * rr - 0.5), P.pink); s.set(Math.round(cx + dx * (rr + 1) - 0.5), yy, Math.round(cz + dz * (rr + 1) - 0.5), P.bldL); }
    }
  };
  mk(0.5, 0.5, 13, 3.4, true);
  for (const [sx, sz] of [[-8, -8], [8, -8], [-8, 8], [8, 8]]) mk(sx + 0.5, sz + 0.5, 9, 2.4, true);
  for (const [sx, sz] of [[0, -9], [0, 9], [-9, 0], [9, 0]]) mk(sx + 0.5, sz + 0.5, 7, 2.0, false);
  return { base: b, spikes: s, top: 14 };
}
// ---- B 彈射飛針：圓形發射盤＋中央毒囊＋八具斜向外上的飛針發射管
function spikesB() {
  const b = new G(), s = new G();
  discY(b, 0, 0, 0, 0, 17, P.dkD);
  discY(b, 0, 0, 1, 2, 16, (x, y, z, r, R) => r > R - 1.6 ? P.grnD : (r > R - 2.6 ? hzc(Math.round(Math.atan2(z, x) * 6)) : P.dk));
  ringY(b, 0, 0, 2, 2, 12.5, 1.0, P.grnD);
  // 中央毒囊（裝甲箍＋發光毒液頂）
  discY(s, 0, 0, 2, 3, 5.0, (x, y, z, r, R) => r > R - 1.2 ? P.stD : P.grnD);
  discY(s, 0, 0, 4, 5, 3.8, (x, y, z, r, R) => r > R - 1.0 ? P.grn : [P.tox, true]);
  discY(s, 0, 0, 6, 6, 2.4, [P.toxL, true]);
  s.box(-1, 7, -1, 0, 7, 0, [P.toxL, true]);
  // 六具斜向外上的方形發射管（深灰鋼管）＋管口毒針
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2 + Math.PI / 6, dx = Math.cos(a), dz = Math.sin(a);
    const px = -dz, pz = dx;
    for (let k = 0; k < 7; k++) {
      const rr = 5.2 + k * 1.25, yy = 2 + Math.round(k * 0.55);
      const cx = dx * rr, cz = dz * rr;
      for (let u = -1.5; u <= 1.5; u += 1) for (let v = -1.5; v <= 1.5; v += 1) {
        const x = Math.round(cx + px * u - 0.5), z = Math.round(cz + pz * u - 0.5);
        const edge = Math.abs(u) > 1 || Math.abs(v) > 1;
        const yy2 = yy + Math.round(v + 1.5);
        if (k === 6 && Math.abs(u) <= 0.5 && Math.abs(v) <= 0.5) { s.set(x, yy2, z, P.blk); continue; }
        s.set(x, yy2, z, k === 6 ? P.stL : (edge ? P.dkL : P.stD));
      }
    }
    // 毒針：從管口斜向外上伸出
    for (let k = 0; k < 4; k++) {
      const rr = 13.2 + k * 0.9, yy = 7 + Math.round(k * 0.6);
      const x = Math.round(dx * rr - 0.5), z = Math.round(dz * rr - 0.5);
      s.set(x, yy, z, k >= 2 ? P.toxL : P.tox);
      if (k < 3) { s.set(Math.round(dx * rr + px - 0.5), yy, Math.round(dz * rr + pz - 0.5), P.tox); }
    }
  }
  return { base: b, spikes: s, top: 10 };
}
// ---- C 彈簧跳板：方形彈簧座＋四角粗彈簧＋紫色跳板
function spikesC() {
  const b = new G(), s = new G();
  chamBox(b, -16, 0, -16, 15, 0, 15, 3, P.dkD);
  chamBox(b, -15, 1, -15, 14, 2, 14, 3, (x, y, z) => (x <= -14 || x >= 13 || z <= -14 || z >= 13) ? hzc(x + z) : P.dkD);
  // 四角外露粗彈簧（螺旋）＋中央液壓柱
  for (const [cx, cz] of [[-11.5, -11.5], [11.5, -11.5], [-11.5, 11.5], [11.5, 11.5]]) {
    cylY(b, cx, cz, 3, 3, 3.6, P.dkL);
    for (let y = 3; y <= 9; y++) for (let a = 0; a < 14; a++) {
      const an = a / 14 * Math.PI * 2 + y * 1.1; const x = Math.round(cx + Math.cos(an) * 2.7 - 0.5), z = Math.round(cz + Math.sin(an) * 2.7 - 0.5);
      s.set(x, y, z, (y % 2) ? P.stL : P.st); s.set(x + (Math.cos(an) > 0 ? -1 : 1), y, z, (y % 2) ? P.stL : P.st);
    }
  }
  cylY(s, 0, 0, 3, 5, 3.0, P.dkL); cylY(s, 0, 0, 6, 9, 1.8, P.stL);
  // 跳板（比底座小，露出四角彈簧）
  chamBox(s, -10, 10, -10, 9, 11, 9, 2, (x, y, z) => {
    const edge = x <= -9 || x >= 8 || z <= -9 || z >= 8;
    if (y === 11) return edge ? P.hz && ((x + z) % 4 < 2) ? P.hz : P.hzK : (((x + 20) % 6 < 3) !== ((z + 20) % 6 < 3) ? P.spr : P.sprL);
    return P.sprD;
  });
  const AR = ['.....W.....', '....WWW....', '...WWWWW...', '..WWWWWWW..', '.WWWWWWWWW.', '.....W.....', '.....W.....', '.....W.....'];
  for (let r = 0; r < AR.length; r++) for (let c = 0; c < AR[r].length; c++) if (AR[r][c] === 'W') s.set(-6 + c, 11, -4 + r, P.white);
  return { base: b, spikes: s, top: 12 };
}
// ---- D 貪婪捕獸夾：圓盤＋左右鋸齒夾顎＋金幣
function spikesD() {
  const b = new G(), s = new G();
  chamBox(b, -16, 0, -16, 15, 0, 15, 3, P.dkD);
  chamBox(b, -15, 1, -15, 14, 2, 14, 3, (x, y, z) => (x <= -14 || x >= 13 || z <= -14 || z >= 13) ? P.rust : P.dk);
  // 中央觸發踏板＋金幣浮雕
  chamBox(b, -4, 3, -5, 3, 3, 4, 1, P.st);
  b.box(-2, 3, -2, 1, 3, 1, P.gold); b.set(-1, 3, -1, P.goldL);
  // 中央鉸鏈軸（沿 Z）
  cylZ(b, 0, 3.5, -11, 10, 1.5, P.stD);
  // 左右兩片長方形鋸齒夾顎：由中央鉸鏈向兩側外上方陡斜張開（約 65°）
  for (const side of [-1, 1]) {
    for (let k = 0; k <= 9; k++) {
      const x = Math.round(side * (2.5 + k * 0.55) - 0.5);
      const y = 4 + k;
      const half = 10 - (k >= 7 ? 1 : 0);
      for (let z = -half; z <= half - 1; z++) {
        const rim = z === -half || z === half - 1;
        s.set(x, y, z, rim ? P.stD : ((k === 4 || k === 5) ? P.stD : P.st));
        s.set(x + side, y, z, (k === 4 || k === 5) ? P.dkL : P.stD);
      }
      if (k === 9) for (let z = -half; z <= half - 1; z += 2) { s.set(x, y + 1, z, P.white); s.set(x, y + 2, z, P.white); s.set(x + side, y + 1, z, P.stL); }
    }
  }
  // 兩端鉸鏈彈簧
  for (const sz of [-1, 1]) for (let y = 3; y <= 6; y++) for (let a = 0; a < 8; a++) { const an = a / 8 * Math.PI * 2 + y * 0.8; s.set(Math.round(Math.cos(an) * 1.8 - 0.5), y, Math.round(sz * 12 + Math.sin(an) * 1.8 - 0.5), P.stL); }
  // 金幣堆
  for (const [cx, cz, h] of [[-12, 12, 2], [11, -12, 3], [12, 11, 1]]) for (let i = 0; i < h; i++) discY(b, cx, cz, 3 + i, 3 + i, 2.4, (x, y, z, r, R) => r > R - 0.9 ? P.goldD : P.gold);
  return { base: b, spikes: s, top: 14 };
}

// ================================================================ ⛏️ 挖礦塔 miner
// 原概念：黃黑工業警示底座＋四角鋼骨礦井支架＋頂部橫樑＋中央旋轉鑽頭＋頂部發光礦燈與光環
// 分支：A 深層鑽探（高產金幣）／B 建材精煉（穩定地板）／C 賞金雷射鑽（採礦兼輸出）／D 淘金賭場（波末大獎）
function hazardBand(g, x0, z0, x1, z1, y, cut = 0) {
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) {
    if (cut && cham(x, z, x0, x1, z0, z1, cut)) continue;
    if (x === x0 || x === x1 || z === z0 || z === z1) g.set(x, y, z, hzc((x === x0 || x === x1) ? z : x));
  }
}
// 晶簇（金礦／寶石）
function nugget(g, cx, cz, y0, h, r, col, colL) {
  for (let i = 0; i < h; i++) { const R = Math.max(0.6, r * (1 - i / (h + 1))); discY(g, cx, cz, y0 + i, y0 + i, R, (x, y, z) => ((x + z + i) & 1) ? colL : col); }
}

// ---- 初始：黃黑警示底座＋四柱礦井架＋懸吊旋轉鑽頭＋頂部礦燈
function minerInit() {
  const b = new G(), d = new G();
  chamBox(b, -14, 0, -14, 13, 1, 13, 3, P.dkD);
  chamBox(b, -13, 2, -13, 12, 4, 12, 2, (x, y) => y === 4 ? P.hz : P.hz);
  hazardBand(b, -13, -13, 12, 12, 3, 2);
  // 中央井口
  cylY(b, 0, 0, 4, 4, 6, (x, y, z, r, R) => r > R - 1.3 ? P.dkL : P.blk);
  // 四柱支架
  for (const [cx, cz] of [[-10, -10], [8, -10], [-10, 8], [8, 8]]) {
    b.box(cx, 5, cz, cx + 1, 30, cz + 1, P.stD);
    for (let y = 9; y <= 27; y += 6) b.box(cx, y, cz, cx + 1, y, cz + 1, P.stL);
  }
  // 交叉斜撐（側面 X 形）
  for (let i = 0; i < 9; i++) { b.set(-10, 10 + i, -8 + i * 2, P.st); b.set(-10, 26 - i, -8 + i * 2, P.st); b.set(9, 10 + i, -8 + i * 2, P.st); b.set(9, 26 - i, -8 + i * 2, P.st); }
  // 頂部橫樑＋黃色護罩
  chamBox(b, -11, 31, -11, 10, 32, 10, 2, P.dk);
  chamBox(b, -8, 33, -8, 7, 35, 7, 2, (x, y) => y === 35 ? P.hz : P.brD);
  b.box(-1, 28, -1, 0, 30, 0, P.stL); // 吊索
  // 礦燈＋支架
  b.box(-3, 36, -3, 2, 36, 2, P.dkD);
  b.box(-2, 37, -2, 1, 39, 1, [P.gold, true]);
  b.box(-3, 40, -3, 2, 40, 2, P.dkL);
  // 旋轉鑽頭（向下）
  cylY(d, 0, 0, 22, 27, 4.2, (x, y, z, r) => y === 27 ? P.stD : ((x + z) & 1 ? P.st : P.stL));
  drillDown(d, 0, 0, 21, 15, 3.8, P.stL, P.gold);
  d.box(-1, 28, -1, 0, 29, 0, P.stD);
  // 側邊礦石輸送槽
  for (let i = 0; i < 6; i++) b.box(12, 3 + i, -3 + i, 14, 4 + i, 2 + i, P.dkL);
  nugget(b, 13, 4, 9, 2, 1.6, P.gold, P.goldL);
  return { base: b, spin: d, spinAxis: 'y', lamp: [0, 38], top: 41 };
}

// ---- A 深層鑽探：高聳桁架井架＋粗大長鑽＋金礦堆＋金色礦燈
function minerA() {
  const b = new G(), d = new G();
  octY(b, 0, 0, 0, 2, 16.5, (x, y, z, r, R) => r > R - 1.6 ? P.dkD : (y === 2 ? P.dkL : P.dk));
  octY(b, 0, 0, 3, 4, 13.5, (x, y, z, r, R) => r > R - 1.4 ? hzc(x + z) : P.stD);
  cylY(b, 0, 0, 4, 4, 7, (x, y, z, r, R) => r > R - 1.4 ? P.dkL : P.blk);
  // 高桁架：四根向內收的主柱
  for (let y = 5; y <= 46; y++) {
    const w = 11 - Math.floor((y - 5) * 0.11);
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const x = sx < 0 ? -w : w - 2, z = sz < 0 ? -w : w - 2; b.box(x, y, z, x + 1, y, z + 1, (y % 6 === 0) ? P.stL : P.hz); }
    if (y % 6 === 0) { b.box(-w, y, -w, w - 1, y, -w + 1, P.dkL); b.box(-w, y, w - 2, w - 1, y, w - 1, P.dkL); b.box(-w, y, -w, -w + 1, y, w - 1, P.dkL); b.box(w - 2, y, -w, w - 1, y, w - 1, P.dkL); }
    if (y % 6 >= 1 && y % 6 <= 5 && y < 44) { const k = (y % 6) - 1; const o1 = -w + 1 + Math.round(k * (2 * w - 3) / 4), o2 = w - 2 - Math.round(k * (2 * w - 3) / 4); b.set(o1, y, w - 1, P.st); b.set(o2, y, -w, P.st); b.set(w - 1, y, o1, P.st); b.set(-w, y, o2, P.st); }
  }
  // 頂部天車
  chamBox(b, -6, 47, -6, 5, 49, 5, 1, P.dk);
  b.box(-3, 50, -3, 2, 50, 2, P.dkD);
  b.box(-2, 51, -2, 1, 53, 1, [P.goldL, true]);
  b.box(-3, 54, -3, 2, 54, 2, P.hz);
  // 粗大鑽桿＋鑽頭
  cylY(d, 0, 0, 26, 46, 3.2, (x, y, z) => (y % 5 === 0) ? P.stD : P.st);
  cylY(d, 0, 0, 20, 25, 5.2, (x, y, z, r, R) => r > R - 1.2 ? P.stD : ((y % 2) ? P.st : P.stL));
  drillDown(d, 0, 0, 19, 15, 5.0, P.stL, P.goldL);
  // 金礦堆
  for (const [cx, cz] of [[-12, 10], [12, 9], [11, -11]]) { nugget(b, cx, cz, 3, 4, 2.8, P.gold, P.goldL); nugget(b, cx + 3, cz - 1, 3, 2, 1.8, P.goldD, P.gold); }
  return { base: b, spin: d, spinAxis: 'y', lamp: [0, 52], top: 55 };
}

// ---- B 建材精煉：寬體精煉廠＋破碎滾筒＋輸送帶＋石板堆＋藍色能量罐
function minerB() {
  const b = new G(), d = new G();
  chamBox(b, -17, 0, -13, 16, 2, 12, 3, (x, y) => y === 2 ? P.dkL : P.dk);
  // 廠房
  chamBox(b, -15, 3, -11, 6, 17, 10, 2, (x, y, z) => {
    if (y === 10) return P.blueD;
    if (x === -15 || x === 6 || z === -11 || z === 10) return (y % 5 === 0) ? P.stD : P.st;
    return P.stD;
  });
  // 鋸齒廠房屋頂
  for (let k = 0; k < 3; k++) for (let i = 0; i < 4; i++) {
    const x0 = -15 + k * 7;
    b.box(x0 + i, 18 + i, -11, x0 + i, 18 + i, 10, i === 3 ? P.dkL : P.dk);
    if (i === 3) b.box(x0 + i + 1, 18, -10, x0 + i + 1, 20, 9, [P.cy, true]);
  }
  // 煙囪
  b.box(-13, 18, -9, -11, 27, -7, P.dkL); b.box(-13, 24, -9, -11, 25, -7, P.hz); b.box(-13, 28, -9, -11, 28, -7, P.dkD);
  // 正面出料口＋輸送帶
  b.box(-9, 3, 10, -2, 8, 10, P.blk);
  for (let i = 0; i < 7; i++) { b.box(-9, 3, 11 + i, -2, 3, 11 + i, (i % 2) ? P.dkD : P.vent); }
  b.box(-10, 2, 11, -10, 4, 17, P.stD); b.box(-1, 2, 11, -1, 4, 17, P.stD);
  // 輸送帶上的石板建材
  // 石板堆（右側）
  for (let i = 0; i < 4; i++) b.box(8, 3 + i * 2, -6, 15, 4 + i * 2, 2, (i % 2) ? P.tileL : P.tile);
  for (let i = 0; i < 2; i++) b.box(9, 3 + i * 2, 4, 15, 4 + i * 2, 10, (i % 2) ? P.tile : P.tileL);
  // 藍色能量罐
  for (const cx of [10, 14]) { cylY(b, cx, -9.5, 3, 14, 2.2, (x, y, z, r, R) => r > R - 0.9 ? P.stD : [P.cy, r < 1.2]); cylY(b, cx, -9.5, 15, 15, 2.4, P.dkL); }
  // 破碎滾筒（橫向旋轉，軸沿 X）放前面上方
  return { base: b, spin: d, spinAxis: 'x', top: 29, roller: true };
}
function minerBRoller() {
  const d = new G();
  // 軸沿 X 的雙破碎滾筒（前後並排），中心在原點
  for (const zc of [-2.6, 2.6]) {
    for (let x = -5; x <= 4; x++) for (let y = -3; y <= 3; y++) for (let z = Math.floor(zc - 3); z <= Math.ceil(zc + 3); z++) {
      const r = Math.hypot(y + 0.5, z + 0.5 - zc); if (r > 2.6) continue;
      d.set(x, y, z, (x === -5 || x === 4) ? P.dkL : ((x % 2 === 0) ? P.stL : P.st));
    }
    // 破碎齒
    for (let x = -4; x <= 3; x += 2) for (let a = 0; a < 6; a++) {
      const an = a / 6 * Math.PI * 2 + (x % 4 ? 0.5 : 0);
      d.set(x, Math.round(Math.sin(an) * 3.2 - 0.5), Math.round(zc + Math.cos(an) * 3.2 - 0.5), P.hz);
    }
  }
  // 兩端軸承座
  for (const x of [-7, 5]) d.box(x, -3, -5, x + 1, 1, 5, P.dkL);
  d.box(-7, -4, -6, 6, -4, 5, P.dkD);
  return d;
}

// ---- C 賞金雷射鑽：八角反應基座＋紫色雷射聚焦環＋垂直雷射鑽頭＋瞄準鏡
function minerC() {
  const b = new G(), d = new G();
  octY(b, 0, 0, 0, 2, 16, (x, y, z, r, R) => r > R - 1.6 ? P.dkD : (y === 2 ? P.dkL : P.dk));
  octY(b, 0, 0, 3, 8, 12.5, (x, y, z, r, R) => r > R - 1.4 ? ((y === 5 || y === 6) ? P.purD : P.stD) : P.st);
  // 三支聚焦臂托住雷射環
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2 + Math.PI / 2, cx = Math.cos(a), cz = Math.sin(a);
    for (let k = 0; k < 5; k++) { const x = Math.round(cx * (8 + k) - 0.5), z = Math.round(cz * (8 + k) - 0.5); b.box(x, 9, z, x + 1, 18 - k, z + 1, P.dkL); }
    const x = Math.round(cx * 12 - 0.5), z = Math.round(cz * 12 - 0.5);
    b.box(x, 9, z, x + 1, 20, z + 1, P.stD); b.set(x, 21, z, [P.lasL, true]); b.set(x + 1, 21, z + 1, [P.las, true]);
  }
  // 聚焦環
  ringY(b, 0, 0, 19, 21, 8.5, 2.2, (x, y, z, r, R) => y === 20 && r < R - 0.6 ? [P.las, true] : P.dkL);
  // 雷射鑽頭（旋轉）：紫色水晶鑽＋金屬座
  cylY(d, 0, 0, 24, 30, 4.0, (x, y, z, r, R) => r > R - 1 ? P.dkL : P.st);
  for (let i = 0; i < 14; i++) {
    const R = Math.max(0.6, 3.6 * (1 - i / 14));
    for (let x = Math.floor(-R - 1); x <= Math.ceil(R + 1); x++) for (let z = Math.floor(-R - 1); z <= Math.ceil(R + 1); z++) {
      const r = Math.hypot(x + 0.5, z + 0.5); if (r > R) continue;
      d.set(x, 23 - i, z, i > 11 ? [P.lasL, true] : (((x - z) & 1) ? P.las : P.pur));
    }
  }
  cylY(d, 0, 0, 31, 34, 2.4, P.stD);
  // 頂部能量核心
  octY(b, 0, 0, 9, 10, 6, P.dkD);
  b.box(-2, 35, -2, 1, 38, 1, [P.las, true]);
  b.box(-3, 39, -3, 2, 39, 2, P.dkL);
  // 側邊金幣箱
  b.box(11, 3, -3, 15, 8, 3, P.dkL); b.box(11, 6, -3, 15, 6, 3, P.gold); b.box(15, 5, -1, 15, 7, 1, P.goldL);
  return { base: b, spin: d, spinAxis: 'y', lamp: [0, 37], top: 40 };
}

// ---- D 淘金賭場：賭場綠絨底座＋老虎機機身＋三轉輪＋拉桿＋金幣雨
function minerD() {
  const b = new G(), d = new G();
  octY(b, 0, 0, 0, 1, 16.5, (x, y, z, r, R) => r > R - 1.5 ? P.goldD : P.dk);
  octY(b, 0, 0, 2, 3, 15, (x, y, z, r, R) => r > R - 1.2 ? P.gold : P.cas);
  // 機身
  chamBox(b, -10, 4, -8, 9, 27, 7, 2, (x, y, z) => {
    if (x === -10 || x === 9 || z === -8 || z === 7) return (x === -10 || x === 9) ? P.goldD : P.casL;
    return P.casD;
  });
  // 金色邊框
  for (let y = 4; y <= 27; y++) for (const x of [-10, 9]) { b.box(x, y, 7, x, y, 7, P.gold); b.box(x, y, -8, x, y, -8, P.gold); }
  b.box(-10, 27, -8, 9, 27, 7, P.gold);
  // 頂部招牌「7」燈箱
  chamBox(b, -8, 28, -6, 7, 34, 5, 1, P.redD);
  const SV = ['GGGGG', '....G', '...G.', '..G..', '..G..', '..G..'];
  pixelFront(b, -3, 33, 6, SV, { G: [P.goldL, true] });
  for (let x = -8; x <= 7; x += 3) { b.set(x, 28, 6, [P.goldL, true]); b.set(x, 34, 6, [P.goldL, true]); }
  // 轉輪窗
  b.box(-8, 15, 7, 7, 24, 7, P.gold);
  b.box(-7, 16, 7, 6, 23, 7, P.blk);
  // 下方出幣口＋按鈕面板
  b.box(-6, 6, 7, 5, 10, 8, P.dkD); b.box(-5, 7, 8, 4, 9, 8, P.blk);
  for (const x of [-6, -3, 0, 3]) b.box(x, 12, 7, x + 1, 13, 8, [x === 3 ? P.red : P.goldL, true]);
  // 拉桿（右側）
  b.box(10, 17, -1, 11, 18, 1, P.dkL);
  b.box(11, 18, 0, 14, 19, 0, P.stL);
  b.box(14, 19, -1, 16, 22, 1, P.red); b.box(14, 22, -1, 16, 22, 1, P.redL);
  // 金幣堆
  for (const [cx, cz, h] of [[-13, 9, 3], [12, 10, 2], [-13, -8, 2]]) for (let i = 0; i < h; i++) discY(b, cx, cz, 4 + i, 4 + i, 2.6, (x, y, z, r, R) => r > R - 0.9 ? P.goldD : P.gold);
  // 轉輪（旋轉軸 X）：圓柱上畫符號
  for (let x = -7; x <= 6; x++) for (let y = -4; y <= 3; y++) for (let z = -4; z <= 3; z++) {
    const r = Math.hypot(y + 0.5, z + 0.5); if (r > 3.8) continue;
    const seg = (x + 7) % 5; if (seg === 4) { d.set(x, y, z, P.dkL); continue; }
    d.set(x, y, z, P.white);
  }
  return { base: b, spin: d, spinAxis: 'x', rollerPos: [0, 19.5, 4.2], top: 35 };
}

// ================================================================ 🛡️ 召喚塔 summoner
// 原概念：藍金石造召喚祭壇底座＋雙側藍金石柱＋金色門楣＋雙側軍旗＋中央發光傳送門與旋轉光環＋頂部召喚水晶
// 分支：A 聖光軍團（重裝坦線）／B 狂風先鋒（快攻人海）／C 秘法弓法團（遠程對空）／D 方塊巨像（巨型重擊）
// 傳送門面：在門框內填發光能量（可挖空中央）
function portalFill(g, x0, x1, y0, y1, z, col, colL, shape) {
  const cx = (x0 + x1 + 1) / 2, cy = (y0 + y1 + 1) / 2;
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) {
    if (shape && !shape(x + 0.5 - cx, y + 0.5 - cy)) continue;
    const d = Math.hypot((x + 0.5 - cx) / Math.max(1, (x1 - x0) / 2), (y + 0.5 - cy) / Math.max(1, (y1 - y0) / 2));
    g.set(x, y, z, [d < 0.45 ? colL : col, true]);
  }
}
function runePillar(g, x0, z0, x1, z1, y0, y1, body, rune, step = 5) {
  g.box(x0, y0, z0, x1, y1, z1, body);
  for (let y = y0 + 2; y < y1 - 1; y += step) { g.set(Math.floor((x0 + x1) / 2), y, z1, [rune, true]); if (z1 !== z0) g.set(Math.floor((x0 + x1) / 2), y, z0, [rune, true]); }
}

// ---- 初始：藍金祭壇＋雙石柱門框＋發光傳送門＋雙軍旗＋頂部水晶
function summonerInit() {
  const b = new G(), p = new G();
  chamBox(b, -14, 0, -14, 13, 1, 13, 3, P.dk);
  chamBox(b, -12, 2, -12, 11, 4, 11, 2, (x, y, z) => y === 4 ? P.lapisL : P.lapis);
  chamBox(b, -13, 5, -13, 12, 5, 12, 2, P.gold);
  // 門前階梯
  b.box(-5, 2, 12, 4, 3, 14, P.dkL); b.box(-4, 4, 12, 3, 5, 13, P.lapisD);
  // 石柱
  runePillar(b, -11, -3, -7, 2, 6, 30, P.lapis, P.rune, 5);
  runePillar(b, 6, -3, 10, 2, 6, 30, P.lapis, P.rune, 5);
  for (const x0 of [-12, 6]) { b.box(x0, 6, -4, x0 + 5, 7, 3, P.lapisD); b.box(x0, 28, -4, x0 + 5, 30, 3, P.goldD); }
  // 門楣
  b.box(-12, 31, -4, 11, 33, 3, P.gold); b.box(-12, 32, -4, 11, 32, 3, P.goldL);
  b.box(-3, 31, 4, 2, 33, 4, P.lapisD); b.box(-1, 31, 4, 0, 33, 4, [P.runeL, true]);
  // 傳送門
  portalFill(p, -6, 5, 6, 30, 0, P.rune, P.runeL);
  p.box(-6, 6, -1, 5, 6, 1, P.lapisD);
  // 旗
  flag(b, -10, 34, 0, 10, 7, 4, P.rune, P.goldL);
  flagL(b, 9, 34, 0, 10, 7, 4, P.rune, P.goldL);
  // 頂部水晶
  const c = new G();
  for (let i = 0; i < 8; i++) { const R = i < 4 ? 1 + i * 0.6 : 1 + (7 - i) * 0.7; discY(c, 0, 0, i, i, Math.max(0.6, R), [P.rune, true]); }
  return { base: b, portal: p, crystal: c, crystalY: 35, top: 45 };
}
// 旗往 -x 的版本：flag 只支援 +x，這裡補一個
function flagL(g, x, y0, z, h, fw, fh, col, emblem) {
  g.box(x, y0, z, x, y0 + h, z, P.stL); g.set(x, y0 + h + 1, z, P.brL);
  for (let i = 1; i <= fw; i++) for (let j = 0; j < fh; j++) g.set(x - i, y0 + h - j, z, col);
  if (emblem != null) { const ex = x - Math.ceil(fw / 2), ey = y0 + h - Math.floor(fh / 2); g.box(ex, ey - 1, z - 1, ex, ey, z - 1, emblem); g.box(ex, ey - 1, z + 1, ex, ey, z + 1, emblem); }
}

// ---- A 聖光軍團：白色大理石聖殿門＋金色拱頂＋聖光傳送門＋兩尊盾衛石像
function summonerA() {
  const b = new G(), p = new G();
  chamBox(b, -16, 0, -13, 15, 2, 12, 3, (x, y) => y === 2 ? P.concL : P.concD);
  chamBox(b, -14, 3, -11, 13, 5, 10, 2, (x, y) => y === 5 ? P.ivr : P.ivrD);
  // 雙柱（白大理石＋金柱頭）
  for (const x0 of [-13, 8]) {
    b.box(x0, 6, -3, x0 + 4, 28, 2, (x, y, z) => (x === x0 || x === x0 + 4) ? P.ivrD : P.ivr);
    for (let y = 8; y <= 26; y += 1) if (y % 1 === 0) { b.set(x0 + 2, y, 2, P.ivrD); }
    b.box(x0 - 1, 6, -4, x0 + 5, 7, 3, P.goldD); b.box(x0 - 1, 27, -4, x0 + 5, 29, 3, P.gold);
  }
  // 金色三角楣
  for (let i = 0; i < 7; i++) b.box(-14 + i * 2, 30 + i, -4, 13 - i * 2, 30 + i, 3, i === 6 ? P.goldL : (i % 2 ? P.gold : P.goldD));
  // 聖光門
  portalFill(p, -7, 6, 6, 27, 0, P.holy, P.holyL, (dx, dy) => !(dy > 7 && Math.abs(dx) > 6 - (dy - 7)));
  // 兩尊盾衛石像
  for (const sx of [-1, 1]) {
    const x0 = sx < 0 ? -16 : 12;
    b.box(x0, 3, 8, x0 + 3, 5, 11, P.concD);
    b.box(x0, 6, 9, x0 + 3, 12, 11, P.ivrD); // 身體
    b.box(x0 + 1, 13, 9, x0 + 2, 15, 11, P.ivr); // 頭
    b.box(x0 + 1, 14, 11, x0 + 2, 14, 11, P.gold);
    // 盾
    const xs = sx < 0 ? x0 + 4 : x0 - 1;
    b.box(xs, 6, 11, xs, 12, 12, P.gold); b.box(xs, 8, 12, xs, 10, 12, P.blue);
  }
  // 頂部聖光星
  b.box(-1, 37, -1, 0, 40, 0, [P.holyL, true]); b.box(-2, 38, 0, 1, 39, -1, [P.holy, true]);
  return { base: b, portal: p, top: 41 };
}

// ---- B 狂風先鋒：三連拱門廊（多門同時出兵）＋青色風紋＋後掠翼
function summonerB() {
  const b = new G(), p = new G();
  chamBox(b, -18, 0, -11, 17, 2, 10, 3, (x, y) => y === 2 ? P.dkL : P.dk);
  chamBox(b, -17, 3, -9, 16, 4, 8, 2, P.stD);
  // 四根細柱
  for (const x0 of [-17, -7, 4, 14]) {
    b.box(x0, 5, -3, x0 + 2, 22, 1, (x) => x === x0 ? P.stD : P.st);
    b.box(x0, 5, -3, x0 + 2, 6, 1, P.dkL);
  }
  // 三道傳送門
  for (const [x0, x1] of [[-14, -8], [-4, 3], [7, 13]]) portalFill(p, x0, x1, 5, 21, -1, P.wind, P.windL, (dx, dy) => !(dy > 6 && Math.abs(dx) > (x1 - x0) / 2 - (dy - 6)));
  // 橫樑
  b.box(-18, 23, -4, 17, 25, 2, P.dk); b.box(-18, 24, 2, 17, 24, 2, [P.wind, true]);
  // 後掠翼（兩側斜上）
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) {
    const x = s < 0 ? -18 - i : 17 + i;
    b.box(x, 23 + i, -3, x, 25 + i, 1, i > 6 ? P.windL : P.stL);
    b.box(x, 22 + i, -3, x, 22 + i, 1, P.dkL);
  }
  // 中央尖頂
  for (let i = 0; i < 5; i++) b.box(-3 + i, 26 + i, -3, 2 - i, 26 + i, 1, i === 4 ? [P.windL, true] : P.st);
  // 風紋
  for (const [x, y] of [[-12, 27], [-9, 28], [9, 28], [12, 27]]) b.box(x, y, 2, x + 2, y, 2, [P.windL, true]);
  return { base: b, portal: p, top: 34 };
}

// ---- C 秘法弓法團：圓形符文祭壇＋高聳尖拱秘法門＋紫色傳送門＋浮游符文石＋弓形側翼
function summonerC() {
  const b = new G(), p = new G(), f = new G();
  discY(b, 0, 0, 0, 1, 16, (x, y, z, r, R) => r > R - 1.5 ? P.dkD : P.dk);
  discY(b, 0, 0, 2, 3, 14.5, (x, y, z, r, R) => r > R - 1.2 ? P.purD : (((Math.round(Math.atan2(z + 0.5, x + 0.5) * 8 / Math.PI) % 2) && r > 9) ? P.pur : P.dkL));
  ringY(b, 0, 0, 3, 3, 11, 1.0, [P.arc, true]);
  // 尖拱門柱：兩柱往上內收成尖拱
  for (let y = 4; y <= 26; y++) { b.box(-9, y, -2, -6, y, 2, (y % 5 === 0) ? P.purD : P.dkL); b.box(5, y, -2, 8, y, 2, (y % 5 === 0) ? P.purD : P.dkL); }
  for (let i = 0; i <= 8; i++) { const w0 = 9 - i; b.box(-w0, 27 + i, -2, -w0 + 3, 27 + i, 2, P.dkL); b.box(w0 - 4, 27 + i, -2, w0 - 1, 27 + i, 2, P.dkL); }
  b.box(-1, 36, -2, 0, 38, 2, [P.arcL, true]);
  // 弓形側翼（兩側彎弓）
  for (const s of [-1, 1]) for (let y = 6; y <= 28; y++) {
    const t = (y - 17) / 11; const x = Math.round(s * (12 + 3 * (1 - t * t)));
    b.box(x, y, -1, x + (s < 0 ? 1 : -1) * 0 + (s > 0 ? 0 : 0), y, 0, P.woodL);
    if (y === 6 || y === 28) b.set(x, y, 0, P.brL);
  }
  for (const s of [-1, 1]) for (let y = 7; y <= 27; y++) { const x = Math.round(s * 12); b.set(x, y, 0, P.white); } // 弓弦
  // 傳送門（尖拱形）
  portalFill(p, -5, 4, 4, 26, 0, P.arc, P.arcL);
  for (let i = 0; i <= 6; i++) portalFill(p, -5 + i, 4 - i, 27 + i, 27 + i, 0, P.arc, P.arcL);
  // 浮游符文石
  for (const [x, y, z] of [[-14, 14, 6], [13, 17, 5], [0, 12, -12]]) { f.box(x, y, z, x + 1, y + 3, z + 1, P.dkL); f.set(x, y + 1, z + (z < 0 ? -1 : 2), [P.arcL, true]); f.set(x + 1, y + 2, z + (z < 0 ? -1 : 2), [P.arc, true]); }
  return { base: b, portal: p, float: f, top: 39 };
}

// ---- D 方塊巨像：巨型方塊巨像半身像，胸口敞開成紅色符文傳送門
function summonerD() {
  const b = new G(), p = new G();
  chamBox(b, -16, 0, -14, 15, 2, 13, 3, (x, y) => y === 2 ? P.golD : P.blk);
  // 雙腿／基座
  b.box(-12, 3, -6, -5, 8, 5, P.golD); b.box(4, 3, -6, 11, 8, 5, P.golD);
  // 身軀
  chamBox(b, -13, 8, -7, 12, 26, 6, 2, (x, y, z) => {
    if (x === -13 || x === 12 || z === -7 || z === 6) return ((x * 3 + y * 5 + z) % 9 === 0) ? P.golD : P.gol;
    return P.golD;
  });
  // 胸口門洞
  b.clear(-5, 10, 6, 4, 23, 6);
  portalFill(p, -5, 4, 10, 23, 5, P.runeR, P.runeRL);
  for (let x = -6; x <= 5; x++) { b.set(x, 9, 6, P.golL); b.set(x, 24, 6, P.golL); }
  for (let y = 10; y <= 23; y++) { b.set(-6, y, 6, P.golL); b.set(5, y, 6, P.golL); }
  // 胸口符文
  b.set(-9, 20, 6, [P.runeR, true]); b.set(8, 20, 6, [P.runeR, true]); b.set(-9, 15, 6, [P.runeR, true]); b.set(8, 15, 6, [P.runeR, true]);
  // 肩膀
  for (const s of [-1, 1]) {
    const x0 = s < 0 ? -18 : 12;
    chamBox(b, x0, 20, -8, x0 + 5, 29, 7, 1, (x, y) => y >= 28 ? P.golL : P.gol);
    b.box(x0 + 1, 29, -3, x0 + 4, 30, 2, [P.runeR, true]);
  }
  // 手臂垂下
  for (const s of [-1, 1]) { const x0 = s < 0 ? -18 : 13; b.box(x0, 9, -4, x0 + 4, 19, 4, P.golD); b.box(x0 - (s < 0 ? 1 : 0), 6, -5, x0 + 5 - (s < 0 ? 0 : 1), 9, 5, P.gol); }
  // 頭
  chamBox(b, -6, 27, -5, 5, 36, 4, 1, (x, y) => y === 36 ? P.golL : P.gol);
  b.box(-4, 32, 4, -2, 33, 4, [P.runeR, true]); b.box(1, 32, 4, 3, 33, 4, [P.runeR, true]);
  b.box(-2, 29, 4, 1, 29, 4, P.golD);
  // 頭冠
  for (const x of [-6, -3, 0, 3]) b.box(x, 37, -1, x + 1, 38 + (x === -3 || x === 0 ? 2 : 0), 1, P.golL);
  return { base: b, portal: p, top: 41 };
}

// ================================================================ 組裝與匯出
const BUILD = {
  barracks: { '': barracksInit, a: barracksA, b: barracksB, c: barracksC, d: barracksD },
  spikes: { '': spikesInit, a: spikesA, b: spikesB, c: spikesC, d: spikesD },
  miner: { '': minerInit, a: minerA, b: minerB, c: minerC, d: minerD },
  summoner: { '': summonerInit, a: summonerA, b: summonerB, c: summonerC, d: summonerD },
};
const cache = new Map();
function topOf(THREE, obj) { const bb = new THREE.Box3().setFromObject(obj); return bb.max.y; }

export function buildUtilityTurret(THREE, type, branch = null) {
  if (!UTILITY_TURRET_TYPES.includes(type)) return null;
  const b = ['a', 'b', 'c', 'd'].includes(branch) ? branch : '';
  const key = type + ':' + b;
  let proto = cache.get(key);
  if (!proto) { proto = BUILD[type][b](); cache.set(key, proto); }

  const root = new THREE.Group(); root.name = 'voxelTurret_' + type + (b ? '_' + b : '');
  root.position.y = (type === 'spikes') ? 0.1 : BASE_Y;
  const model = new THREE.Group(); model.name = 'voxelUtilityModel';
  root.add(model);
  model.add(gridToGroup(THREE, proto.base));
  const idleSpin = [];
  let spikeGroup = null;
  const head = new THREE.Group(); head.name = 'voxelTurretHead'; // 免轉頭：保留節點但不隨 yaw 轉動
  root.add(head);

  if (type === 'spikes') {
    spikeGroup = new THREE.Group(); spikeGroup.name = 'spikeGroup';
    spikeGroup.add(gridToGroup(THREE, proto.spikes));
    head.add(spikeGroup);
  }
  if (type === 'barracks' && proto.fires) {
    const fl = new G(); addFlames(fl, proto.fires, 20);
    const fg = gridToGroup(THREE, fl); fg.name = 'voxelBrazierFlames'; model.add(fg);
  }
  if (type === 'miner' && proto.spin) {
    let sg;
    if (b === 'b') {
      sg = gridToGroup(THREE, minerBRoller()); sg.position.set(-5.5 * VS, 9.5 * VS, 14.5 * VS);
    } else if (b === 'd') {
      sg = gridToGroup(THREE, proto.spin); sg.position.set(0, proto.rollerPos[1] * VS, proto.rollerPos[2] * VS);
    } else {
      sg = gridToGroup(THREE, proto.spin);
    }
    sg.name = 'voxelMinerDrill';
    model.add(sg);
    idleSpin.push({ mesh: sg, speed: b === 'd' ? 2.2 : (b === 'c' ? 3.2 : 4.5), axis: proto.spinAxis || 'y' });
  }
  if (type === 'summoner') {
    if (proto.portal) { const pg = gridToGroup(THREE, proto.portal); pg.name = 'voxelSummonPortal'; model.add(pg); idleSpin.push({ mesh: pg, speed: 0.0, axis: 'y' }); idleSpin.pop(); }
    if (proto.crystal) { const cg = gridToGroup(THREE, proto.crystal); cg.name = 'voxelSummonCrystal'; cg.position.y = proto.crystalY * VS; model.add(cg); idleSpin.push({ mesh: cg, speed: 1.8, axis: 'y' }); }
    if (proto.float) { const fg = gridToGroup(THREE, proto.float); fg.name = 'voxelSummonRunes'; model.add(fg); idleSpin.push({ mesh: fg, speed: 0.5, axis: 'y' }); }
  }
  root.updateMatrixWorld(true);
  const top = topOf(THREE, root) - root.position.y;
  const badgeY = +(top + (type === 'spikes' ? 0.45 : 0.5)).toFixed(2);
  const m = new THREE.Object3D(); m.position.set(0, top * 0.6, 0); root.add(m);
  root.userData.voxelTurret = type; root.userData.voxelBranch = b || null;
  return {
    root, group: root, base: root, pivot: head, head, pitchPivot: null, barrels: null,
    muzzles: [m], recoilParts: [], idleSpin, spinParts: idleSpin,
    badgeY, stationary: true, spikeGroup, branch: b || null, modelTopY: +(top + root.position.y).toFixed(3), kick: 0, recoil: 0,
  };
}
