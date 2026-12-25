// 20261225 玩家角色重做：純方塊精緻奇幻風分件骨架（headSlot / bodySlot / backSlot / weaponSlot）
// 三套內建造型：commander 植核指揮官（預設）／warden 森林守望者／engineer 重裝方塊工兵
// 全部只用 BoxGeometry，與防禦塔的純方塊精緻奇幻風一致。
import * as THREE from 'three';

export const OUTFIT_IDS = ['commander', 'warden', 'engineer'];
export const OUTFIT_NAMES = { commander: '植核指揮官', warden: '森林守望者', engineer: '重裝方塊工兵' };
export const validOutfit = (o) => (OUTFIT_IDS.includes(o) ? o : 'commander');

const UNIT = new THREE.BoxGeometry(1, 1, 1);
UNIT.userData.shared = true;

function vx(w, h, d, color, x, y, z, o = {}) {
  const m = new THREE.Mesh(UNIT, new THREE.MeshLambertMaterial({ color, emissive: o.e !== undefined ? o.e : 0x000000, emissiveIntensity: o.ei || 0 }));
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx;
  if (o.ry) m.rotation.y = o.ry;
  if (o.rz) m.rotation.z = o.rz;
  m.castShadow = true;
  return m;
}
function glow(w, h, d, color, x, y, z, ei = 1.0, o = {}) {
  const m = vx(w, h, d, color, x, y, z, { ...o, e: color, ei });
  m.userData.coreGlow = true;
  m.userData.baseEi = ei;
  return m;
}
// 植核小結晶：菱形擺放的方塊＋內芯
function crystal(parent, color, inner, x, y, z, s = 1) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.add(glow(0.13 * s, 0.13 * s, 0.13 * s, color, 0, 0, 0, 1.15, { rz: Math.PI / 4 }));
  g.add(glow(0.07 * s, 0.2 * s, 0.07 * s, inner, 0, 0, 0, 1.4));
  g.add(glow(0.05 * s, 0.05 * s, 0.16 * s, inner, 0, 0, 0, 1.3));
  parent.add(g);
  return g;
}
function disposeRig(rig) {
  rig.traverse((o) => {
    if (o.isMesh) { if (o.material && !o.material.userData?.shared) o.material.dispose?.(); }
  });
}

const SKIN = 0xf1c9a5;

// ---------------- 共用四肢（掛在原本的手臂／腿 pivot 上，保留走路擺動） ----------------
function buildLimbs(p, C) {
  const P = p.parts;
  const mk = (parent, list) => { const g = new THREE.Group(); for (const m of list) g.add(m); parent.add(g); return g; };
  const arm = (side) => [
    vx(0.22, 0.26, 0.24, C.sleeve, 0, -0.13, 0),
    vx(0.2, 0.22, 0.22, C.arm, 0, -0.36, 0),
    vx(0.24, 0.16, 0.26, C.gauntlet, 0, -0.52, 0),
    vx(0.25, 0.035, 0.27, C.trim, 0, -0.45, 0),
    vx(0.17, 0.12, 0.19, C.glove, 0, -0.64, 0),
  ];
  const leg = () => [
    vx(0.25, 0.34, 0.27, C.pants, 0, -0.17, 0),
    vx(0.26, 0.08, 0.28, C.knee, 0, -0.36, 0.005),
    vx(0.25, 0.22, 0.27, C.boot, 0, -0.5, 0),
    vx(0.27, 0.1, 0.34, C.bootDark, 0, -0.65, 0.03),
    vx(0.2, 0.04, 0.05, C.trim, 0, -0.56, 0.15),
  ];
  return {
    armL: mk(P.armL, arm(-1)), armR: mk(P.armR, arm(1)),
    legL: mk(P.legL, leg()), legR: mk(P.legR, leg()),
  };
}

// ---------------- 頭部 ----------------
function face(h, o = {}) {
  // 眼睛＋眉毛＋嘴，位於 +z 正面
  h.add(vx(0.08, 0.09, 0.03, 0xffffff, -0.11, 0.02, 0.255));
  h.add(vx(0.08, 0.09, 0.03, 0xffffff, 0.11, 0.02, 0.255));
  h.add(vx(0.045, 0.07, 0.02, o.iris || 0x1f2937, -0.1, 0.015, 0.272));
  h.add(vx(0.045, 0.07, 0.02, o.iris || 0x1f2937, 0.12, 0.015, 0.272));
  h.add(vx(0.1, 0.025, 0.02, o.brow || 0x3b2414, -0.11, 0.09, 0.262));
  h.add(vx(0.1, 0.025, 0.02, o.brow || 0x3b2414, 0.11, 0.09, 0.262));
  h.add(vx(0.1, 0.025, 0.02, 0xb45309, 0, -0.13, 0.258));
  h.add(vx(0.06, 0.06, 0.04, SKIN, 0, -0.04, 0.26));
}

function headCommander(h) {
  h.add(vx(0.5, 0.5, 0.5, SKIN, 0, 0, 0));
  face(h, { iris: 0x0e7490 });
  // 分層戰術頭盔
  h.add(vx(0.56, 0.2, 0.56, 0x1e3a5f, 0, 0.2, -0.01));
  h.add(vx(0.5, 0.08, 0.5, 0x274a78, 0, 0.33, -0.02));
  h.add(vx(0.36, 0.06, 0.4, 0x2f5a8f, 0, 0.4, -0.03));
  h.add(vx(0.58, 0.05, 0.58, 0xd4a437, 0, 0.11, -0.005));
  h.add(vx(0.08, 0.3, 0.5, 0x1e3a5f, -0.27, 0.0, -0.03));
  h.add(vx(0.08, 0.3, 0.5, 0x1e3a5f, 0.27, 0.0, -0.03));
  h.add(vx(0.5, 0.3, 0.07, 0x1b3354, 0, 0.0, -0.27));
  // 立體護目鏡（發光青色鏡片）
  h.add(vx(0.5, 0.12, 0.06, 0x334155, 0, 0.04, 0.27));
  h.add(glow(0.19, 0.07, 0.03, 0x22d3ee, -0.12, 0.04, 0.305, 1.2));
  h.add(glow(0.19, 0.07, 0.03, 0x22d3ee, 0.12, 0.04, 0.305, 1.2));
  h.add(vx(0.06, 0.08, 0.04, 0xd4a437, 0, 0.04, 0.3));
  // 頭頂植核小晶冠
  h.add(vx(0.07, 0.1, 0.3, 0xd4a437, 0, 0.46, -0.02));
  crystal(h, 0x34d399, 0xa7f3d0, 0, 0.52, 0.08, 0.55);
}

function headWarden(h) {
  h.add(vx(0.5, 0.5, 0.5, SKIN, 0, 0, 0));
  face(h, { iris: 0x166534, brow: 0x4a2f1b });
  // 露在兜帽前的瀏海
  h.add(vx(0.44, 0.08, 0.06, 0x6b4423, 0, 0.17, 0.25));
  h.add(vx(0.08, 0.14, 0.05, 0x6b4423, -0.19, 0.12, 0.25));
  // 層疊兜帽
  h.add(vx(0.6, 0.16, 0.6, 0x2f6b3a, 0, 0.25, -0.03));
  h.add(vx(0.5, 0.1, 0.5, 0x3a7d45, 0, 0.37, -0.06));
  h.add(vx(0.34, 0.08, 0.34, 0x46914f, 0, 0.45, -0.1));
  h.add(vx(0.16, 0.1, 0.16, 0x3a7d45, 0, 0.5, -0.2, { rx: -0.5 }));
  h.add(vx(0.07, 0.42, 0.56, 0x2a5f34, -0.285, 0.0, -0.04));
  h.add(vx(0.07, 0.42, 0.56, 0x2a5f34, 0.285, 0.0, -0.04));
  h.add(vx(0.58, 0.46, 0.07, 0x285a31, 0, 0.0, -0.285));
  // 兜帽前緣＋葉片飾邊
  h.add(vx(0.62, 0.06, 0.08, 0x3f8a4a, 0, 0.19, 0.27));
  for (const [x, rz] of [[-0.22, 0.5], [-0.08, 0.2], [0.08, -0.2], [0.22, -0.5]]) h.add(vx(0.1, 0.05, 0.04, 0x86efac, x, 0.24, 0.29, { rz }));
  crystal(h, 0xa3e635, 0xecfccb, 0, 0.2, 0.31, 0.45);
}

function headEngineer(h) {
  h.add(vx(0.5, 0.5, 0.5, SKIN, 0, 0, 0));
  face(h, { iris: 0x92400e });
  // 工程頭盔（銅鐵配色＋鉚釘）
  h.add(vx(0.57, 0.2, 0.57, 0xb45309, 0, 0.2, -0.01));
  h.add(vx(0.46, 0.08, 0.48, 0xc2660f, 0, 0.33, -0.01));
  h.add(vx(0.08, 0.1, 0.5, 0xfacc15, 0, 0.4, -0.01));
  h.add(vx(0.6, 0.05, 0.6, 0x57534e, 0, 0.1, -0.005));
  h.add(vx(0.08, 0.26, 0.5, 0x9a4a0a, -0.275, 0.0, -0.03));
  h.add(vx(0.08, 0.26, 0.5, 0x9a4a0a, 0.275, 0.0, -0.03));
  h.add(vx(0.5, 0.28, 0.07, 0x8a4209, 0, 0.0, -0.275));
  for (const x of [-0.2, 0.2]) h.add(vx(0.04, 0.04, 0.03, 0xe7e5e4, x, 0.2, 0.28));
  // 推到額頭上的雙筒護目鏡
  h.add(vx(0.54, 0.05, 0.05, 0x44403c, 0, 0.13, 0.1));
  for (const x of [-0.13, 0.13]) {
    h.add(vx(0.18, 0.15, 0.08, 0x78716c, x, 0.15, 0.28));
    h.add(glow(0.12, 0.09, 0.03, 0x38bdf8, x, 0.15, 0.325, 0.9));
  }
  h.add(vx(0.08, 0.06, 0.06, 0x57534e, 0, 0.15, 0.28));
  // 側邊小天線
  h.add(vx(0.04, 0.2, 0.04, 0xa8a29e, 0.3, 0.36, -0.12));
  h.add(glow(0.06, 0.06, 0.06, 0xf97316, 0.3, 0.48, -0.12, 1.2));
}

// ---------------- 身體 ----------------
function bodyCommander(b) {
  b.add(vx(0.6, 0.7, 0.36, 0x1b3354, 0, 1.05, 0));
  // 階梯式胸甲
  b.add(vx(0.64, 0.22, 0.42, 0x274a78, 0, 1.27, 0));
  b.add(vx(0.6, 0.2, 0.42, 0x1e3a5f, 0, 1.07, 0.005));
  b.add(vx(0.54, 0.16, 0.4, 0x1b3354, 0, 0.9, 0.005));
  b.add(vx(0.5, 0.3, 0.04, 0x2f5a8f, 0, 1.14, 0.215));
  b.add(vx(0.54, 0.035, 0.05, 0xd4a437, 0, 1.3, 0.215));
  // 胸前植核徽章
  crystal(b, 0x34d399, 0xa7f3d0, 0, 1.17, 0.25, 0.8);
  // 高領
  b.add(vx(0.34, 0.1, 0.3, 0x142a46, 0, 1.42, 0));
  b.add(vx(0.36, 0.03, 0.32, 0xd4a437, 0, 1.38, 0));
  // 腰帶＋扣
  b.add(vx(0.62, 0.09, 0.42, 0x3b2a1a, 0, 0.76, 0));
  b.add(vx(0.12, 0.1, 0.04, 0xd4a437, 0, 0.76, 0.215));
  b.add(vx(0.12, 0.16, 0.1, 0x3b2a1a, 0.24, 0.68, 0.17));
  // 階梯肩甲
  for (const s of [-1, 1]) {
    b.add(vx(0.3, 0.12, 0.36, 0x274a78, s * 0.43, 1.4, 0, { rz: s * -0.15 }));
    b.add(vx(0.26, 0.08, 0.32, 0x2f5a8f, s * 0.47, 1.48, 0, { rz: s * -0.15 }));
    b.add(vx(0.32, 0.035, 0.38, 0xd4a437, s * 0.44, 1.345, 0, { rz: s * -0.15 }));
    b.add(glow(0.06, 0.06, 0.06, 0x22d3ee, s * 0.5, 1.53, 0.1, 1.1));
  }
}

function bodyWarden(b) {
  b.add(vx(0.6, 0.7, 0.36, 0x3f6b3a, 0, 1.05, 0));
  // 樹皮胸甲分層
  b.add(vx(0.62, 0.26, 0.42, 0x6b4423, 0, 1.24, 0));
  b.add(vx(0.56, 0.2, 0.42, 0x5a3a1e, 0, 1.02, 0.005));
  b.add(vx(0.1, 0.42, 0.04, 0x7c5230, -0.16, 1.12, 0.215));
  b.add(vx(0.1, 0.42, 0.04, 0x7c5230, 0.16, 1.12, 0.215));
  // 斜背皮帶
  b.add(vx(0.08, 0.62, 0.03, 0x3b2a1a, 0, 1.12, 0.24, { rz: 0.6 }));
  crystal(b, 0xa3e635, 0xecfccb, 0.02, 1.1, 0.27, 0.7);
  // 葉片披肩
  b.add(vx(0.7, 0.1, 0.46, 0x2f6b3a, 0, 1.38, -0.01));
  for (const [x, rz] of [[-0.26, 0.4], [-0.1, 0.15], [0.1, -0.15], [0.26, -0.4]]) b.add(vx(0.12, 0.06, 0.1, 0x86efac, x, 1.33, 0.22, { rz }));
  // 腰帶＋葉扣
  b.add(vx(0.62, 0.09, 0.42, 0x3b2a1a, 0, 0.76, 0));
  b.add(vx(0.12, 0.08, 0.04, 0x86efac, 0, 0.76, 0.215, { rz: 0.78 }));
  // 木質肩甲＋葉片
  for (const s of [-1, 1]) {
    b.add(vx(0.28, 0.14, 0.34, 0x6b4423, s * 0.43, 1.4, 0, { rz: s * -0.18 }));
    b.add(vx(0.2, 0.06, 0.26, 0x4d9a52, s * 0.47, 1.49, 0, { rz: s * -0.18 }));
    b.add(vx(0.08, 0.05, 0.12, 0x86efac, s * 0.52, 1.52, 0.08, { rz: s * -0.6 }));
  }
  // 下擺短裙
  b.add(vx(0.62, 0.16, 0.4, 0x2f6b3a, 0, 0.66, 0));
}

function bodyEngineer(b) {
  b.add(vx(0.62, 0.7, 0.4, 0x57534e, 0, 1.05, 0));
  // 厚重分層胸甲
  b.add(vx(0.68, 0.24, 0.46, 0xb45309, 0, 1.26, 0));
  b.add(vx(0.64, 0.2, 0.46, 0x78716c, 0, 1.05, 0.005));
  b.add(vx(0.58, 0.14, 0.44, 0x6b6560, 0, 0.89, 0.005));
  b.add(vx(0.06, 0.4, 0.04, 0xfacc15, -0.2, 1.12, 0.235, { rz: -0.35 }));
  b.add(vx(0.06, 0.4, 0.04, 0xfacc15, 0.2, 1.12, 0.235, { rz: 0.35 }));
  // 胸前動力核心
  b.add(vx(0.22, 0.22, 0.05, 0x44403c, 0, 1.16, 0.235, { rz: Math.PI / 4 }));
  crystal(b, 0x38bdf8, 0xe0f2fe, 0, 1.16, 0.27, 0.75);
  for (const x of [-0.28, 0.28]) { b.add(vx(0.05, 0.05, 0.03, 0xe7e5e4, x, 1.33, 0.235)); b.add(vx(0.05, 0.05, 0.03, 0xe7e5e4, x, 0.95, 0.235)); }
  // 工具腰帶＋口袋
  b.add(vx(0.68, 0.11, 0.46, 0x3b2a1a, 0, 0.76, 0));
  b.add(vx(0.14, 0.12, 0.05, 0xa8a29e, 0, 0.76, 0.235));
  b.add(vx(0.14, 0.18, 0.12, 0x78350f, -0.26, 0.67, 0.2));
  b.add(vx(0.14, 0.18, 0.12, 0x78350f, 0.26, 0.67, 0.2));
  // 重裝肩甲（雙層＋排氣管）
  for (const s of [-1, 1]) {
    b.add(vx(0.34, 0.16, 0.4, 0x78716c, s * 0.45, 1.4, 0, { rz: s * -0.12 }));
    b.add(vx(0.3, 0.1, 0.36, 0xb45309, s * 0.48, 1.51, 0, { rz: s * -0.12 }));
    b.add(vx(0.36, 0.035, 0.42, 0xfacc15, s * 0.45, 1.315, 0, { rz: s * -0.12 }));
    b.add(vx(0.07, 0.16, 0.07, 0x44403c, s * 0.5, 1.62, -0.1));
  }
}

// ---------------- 背部 ----------------
function capeCommander(bk) {
  // 分段披風：每段是前一段的子節點，擺動時像布一樣連鎖
  const segs = [];
  let parent = bk;
  const cols = [0x1d4ed8, 0x1e40af, 0x1e3a8a];
  const hs = [0.34, 0.34, 0.32];
  for (let i = 0; i < 3; i++) {
    const s = new THREE.Group();
    s.position.set(0, i === 0 ? 0 : -hs[i - 1], 0);
    const w = 0.56 + i * 0.05;
    // 披風布面往背後（-Z）外移 0.035，靜止時內側也不貼進背部
    s.add(vx(w, hs[i], 0.05, cols[i], 0, -hs[i] / 2, -0.035));
    s.add(vx(0.05, hs[i], 0.06, 0xd4a437, -w / 2 + 0.02, -hs[i] / 2, -0.035));
    s.add(vx(0.05, hs[i], 0.06, 0xd4a437, w / 2 - 0.02, -hs[i] / 2, -0.035));
    if (i === 2) s.add(vx(w, 0.05, 0.06, 0xd4a437, 0, -hs[i] + 0.02, -0.035));
    parent.add(s); parent = s; segs.push(s);
  }
  bk.userData.capeSegs = segs;
  // 肩部披風扣＋小植核
  bk.add(vx(0.66, 0.08, 0.1, 0x1e3a5f, 0, 0.02, 0.1));
  crystal(bk, 0x34d399, 0xa7f3d0, 0, -0.06, -0.05, 0.6);
}

function packWarden(bk) {
  const segs = [];
  // 短斗篷（葉邊）也會隨跑動擺動
  let parent = bk;
  for (let i = 0; i < 2; i++) {
    const s = new THREE.Group();
    // 第一段往下移到葉片披肩下緣（y≈1.33）以下，頂端才不會插進往後突出的披肩
    s.position.set(0, i === 0 ? -0.05 : -0.26, 0.0);
    // 原本 +0.06 讓短斗篷整片埋在背部裡；改放到背包外側（-0.36），往外飄時也不會插進背包
    s.add(vx(0.6 + i * 0.04, 0.26, 0.05, i ? 0x2a5f34 : 0x2f6b3a, 0, -0.13, -0.36));
    if (i === 1) for (const x of [-0.22, -0.07, 0.08, 0.23]) s.add(vx(0.1, 0.06, 0.04, 0x86efac, x, -0.28, -0.36));
    parent.add(s); parent = s; segs.push(s);
  }
  bk.userData.capeSegs = segs;
  // 植物結晶背包
  const pk = new THREE.Group();
  pk.position.set(0, -0.2, -0.2);
  pk.add(vx(0.42, 0.46, 0.22, 0x6b4423, 0, 0, 0));
  pk.add(vx(0.46, 0.1, 0.26, 0x5a3a1e, 0, 0.2, 0));
  pk.add(vx(0.44, 0.05, 0.24, 0x3b2a1a, 0, -0.04, 0));
  pk.add(vx(0.06, 0.12, 0.03, 0xd4a437, -0.12, -0.02, -0.12));
  pk.add(vx(0.06, 0.12, 0.03, 0xd4a437, 0.12, -0.02, -0.12));
  crystal(pk, 0xa3e635, 0xecfccb, 0, 0.3, -0.02, 0.9);
  crystal(pk, 0x4ade80, 0xdcfce7, -0.14, 0.26, -0.06, 0.6);
  crystal(pk, 0x4ade80, 0xdcfce7, 0.15, 0.27, -0.05, 0.65);
  pk.add(vx(0.05, 0.16, 0.05, 0x3f8a4a, 0.2, 0.12, -0.1, { rz: -0.4 }));
  bk.add(pk);
  bk.userData.pack = pk;
}

function packEngineer(bk) {
  const pk = new THREE.Group();
  pk.position.set(0, -0.12, -0.15); // 往後移 0.03，背包前緣不再陷進背部
  pk.add(vx(0.5, 0.56, 0.24, 0x57534e, 0, 0, 0));
  pk.add(vx(0.54, 0.08, 0.28, 0x44403c, 0, 0.26, 0));
  pk.add(vx(0.54, 0.08, 0.28, 0x44403c, 0, -0.26, 0));
  // 雙動力電池
  for (const s of [-1, 1]) {
    pk.add(vx(0.16, 0.5, 0.16, 0xb45309, s * 0.3, 0, -0.02));
    pk.add(vx(0.18, 0.06, 0.18, 0x44403c, s * 0.3, 0.26, -0.02));
    pk.add(vx(0.18, 0.06, 0.18, 0x44403c, s * 0.3, -0.26, -0.02));
    pk.add(glow(0.08, 0.3, 0.03, 0x38bdf8, s * 0.3, 0, -0.11, 1.2));
    pk.add(vx(0.06, 0.14, 0.06, 0x78716c, s * 0.18, 0.36, 0));
  }
  // 中央植核反應爐
  pk.add(vx(0.26, 0.26, 0.05, 0x292524, 0, 0.02, -0.13, { rz: Math.PI / 4 }));
  crystal(pk, 0x22d3ee, 0x34d399, 0, 0.02, -0.17, 1.0);
  for (const y of [-0.18, 0.2]) pk.add(vx(0.3, 0.03, 0.03, 0xfacc15, 0, y, -0.13));
  bk.add(pk);
  bk.userData.pack = pk;
}

// ---------------- 右手武器槽（造型專屬副武器，掛在右手外側，不擋職業武器） ----------------
function weaponCommander(w) {
  w.add(vx(0.06, 0.06, 0.12, 0xd4a437, 0, 0, -0.1));
  w.add(vx(0.05, 0.05, 0.26, 0x334155, 0, 0, 0.06));
  w.add(vx(0.09, 0.09, 0.04, 0xd4a437, 0, 0, 0.2));
  w.add(glow(0.07, 0.07, 0.07, 0x22d3ee, 0, 0, 0.27, 1.2, { rz: Math.PI / 4 }));
  w.add(glow(0.045, 0.2, 0.045, 0x34d399, 0, 0, 0.38, 1.35));
  w.add(glow(0.03, 0.08, 0.03, 0xa7f3d0, 0, 0, 0.5, 1.5));
}
function weaponWarden(w) {
  w.add(vx(0.05, 0.05, 0.9, 0x6b4423, 0, 0, 0.15));
  for (const z of [-0.1, 0.1, 0.3]) w.add(vx(0.07, 0.07, 0.05, 0x3f8a4a, 0, 0, z, { rz: z * 3 }));
  w.add(vx(0.06, 0.12, 0.04, 0x86efac, 0.05, 0.05, 0.22, { rz: -0.6 }));
  w.add(vx(0.12, 0.05, 0.12, 0x5a3a1e, 0, 0, 0.58));
  crystal(w, 0xa3e635, 0xecfccb, 0, 0, 0.68, 0.9);
  w.add(vx(0.05, 0.14, 0.04, 0x4d9a52, -0.07, 0.06, 0.6, { rz: 0.5 }));
  w.add(vx(0.05, 0.14, 0.04, 0x4d9a52, 0.07, 0.06, 0.6, { rz: -0.5 }));
}
function weaponEngineer(w) {
  w.add(vx(0.06, 0.06, 0.5, 0x78350f, 0, 0, 0.0));
  w.add(vx(0.07, 0.07, 0.12, 0x44403c, 0, 0, -0.2));
  w.add(vx(0.22, 0.16, 0.2, 0x78716c, 0, 0, 0.32));
  w.add(vx(0.24, 0.05, 0.22, 0xb45309, 0, 0.1, 0.32));
  w.add(vx(0.24, 0.05, 0.22, 0xb45309, 0, -0.1, 0.32));
  w.add(glow(0.1, 0.08, 0.04, 0x38bdf8, 0, 0, 0.43, 1.3));
  w.add(vx(0.05, 0.2, 0.05, 0xa8a29e, 0.12, 0, 0.32));
}

const LIMB_COLORS = {
  commander: { sleeve: 0x1e3a5f, arm: 0x274a78, gauntlet: 0x334155, glove: 0x1f2937, trim: 0xd4a437, pants: 0x1f2a44, knee: 0x334155, boot: 0x273449, bootDark: 0x111827 },
  warden: { sleeve: 0x3f6b3a, arm: 0x6b4423, gauntlet: 0x5a3a1e, glove: 0x4a2f1b, trim: 0x86efac, pants: 0x3b4a2a, knee: 0x6b4423, boot: 0x5a3a1e, bootDark: 0x3b2a1a },
  engineer: { sleeve: 0x78716c, arm: 0xb45309, gauntlet: 0x57534e, glove: 0x44403c, trim: 0xfacc15, pants: 0x44403c, knee: 0x78716c, boot: 0x57534e, bootDark: 0x292524 },
};

export function buildOutfitRig(p, outfit) {
  outfit = validOutfit(outfit);
  const P = p.parts;
  if (p.outfitRig) {
    for (const k of Object.keys(p.outfitRig.groups)) { const g = p.outfitRig.groups[k]; if (g && g.parent) { g.parent.remove(g); disposeRig(g); } }
    p.outfitRig = null;
  }
  // 隱藏舊版基礎方塊（身體、頭、四肢第一個子物件）
  if (P.body) P.body.visible = false;
  if (P.headCube) P.headCube.visible = false;
  for (const k of ['armL', 'armR', 'legL', 'legR']) { const c = P[k] && P[k].children.find((o) => o.isMesh && !o.userData.outfitPart); if (c) c.visible = false; }

  const groups = {};
  const limbs = buildLimbs(p, LIMB_COLORS[outfit]);
  Object.assign(groups, limbs);

  const headSlot = new THREE.Group(); headSlot.name = 'headSlot';
  (outfit === 'warden' ? headWarden : outfit === 'engineer' ? headEngineer : headCommander)(headSlot);
  P.head.add(headSlot); groups.headSlot = headSlot;

  const upper = new THREE.Group(); upper.name = 'upperBody';
  const bodySlot = new THREE.Group(); bodySlot.name = 'bodySlot';
  (outfit === 'warden' ? bodyWarden : outfit === 'engineer' ? bodyEngineer : bodyCommander)(bodySlot);
  upper.add(bodySlot);
  p.group.add(upper); groups.upper = upper; groups.bodySlot = bodySlot;

  const backSlot = new THREE.Group(); backSlot.name = 'backSlot';
  backSlot.position.set(0, 1.38, -0.22);
  (outfit === 'warden' ? packWarden : outfit === 'engineer' ? packEngineer : capeCommander)(backSlot);
  upper.add(backSlot); groups.backSlot = backSlot;

  const weaponSlot = new THREE.Group(); weaponSlot.name = 'weaponSlot';
  weaponSlot.position.set(0.15, -0.6, 0.0);
  weaponSlot.rotation.x = Math.PI / 2; // 副武器直立握在右手外側（長軸沿手臂）
  (outfit === 'warden' ? weaponWarden : outfit === 'engineer' ? weaponEngineer : weaponCommander)(weaponSlot);
  P.armR.add(weaponSlot); groups.weaponSlot = weaponSlot;

  const cores = [];
  for (const k of Object.keys(groups)) groups[k].traverse((o) => { if (o.userData && o.userData.coreGlow) cores.push(o); });
  p.outfitRig = { outfit, groups, cores, t: Math.random() * 6, pulse: 0, lastSwing: 0, speed: 0, cape: 0 };
  p.outfit = outfit;
  return p.outfitRig;
}

// 觸發動作發光（蓋塔／技能／攻擊）
export function pulseOutfit(p, amount = 1) {
  if (p && p.outfitRig) p.outfitRig.pulse = Math.max(p.outfitRig.pulse, amount);
}

// 每幀動畫：呼吸、核心脈動、披風／背包擺動
export function animateOutfit(p, moving, dt, timeSec) {
  const r = p && p.outfitRig;
  if (!r) return;
  const G = r.groups;
  r.t += dt;
  // swing 從 0 跳起＝剛攻擊／施放技能
  const sw = p.swing || 0;
  if (sw > r.lastSwing + 0.3) r.pulse = 1;
  r.lastSwing = sw;
  r.pulse = Math.max(0, r.pulse - dt * 2.2);
  const target = moving ? 1 : 0;
  r.speed += (target - r.speed) * Math.min(1, dt * 8);

  const breathe = Math.sin(timeSec * 2.2 + r.t) * (moving ? 0.008 : 0.018);
  G.upper.position.y = breathe;
  G.headSlot.position.y = breathe * 1.3;
  if (p.parts.headCube) p.parts.headCube.position.y = 1.65;

  const pulseGlow = r.pulse * 1.6;
  const base = 0.85 + Math.sin(timeSec * 3.0 + r.t) * 0.2;
  for (const m of r.cores) m.material.emissiveIntensity = m.userData.baseEi * base + pulseGlow;

  // 披風連鎖擺動
  // 角色面向 +Z、背後是 -Z；向下垂的布片 rotation.x 為「正」時下擺往 -Z（身體外側）飄。
  // 舊版整段取負號，導致披風往 +Z 掃進背部與腿。現在每一段的角度都夾在「最小外傾角」以上，
  // 擺動只會在外側起伏，永遠不會往內擺回身體。
  const segs = G.backSlot.userData.capeSegs;
  if (segs) {
    const run = r.speed;
    const warden = r.outfit === 'warden';
    const tt = timeSec + r.t;
    segs.forEach((s, i) => {
      // 多頻疊加的自然風感（0..1），後段相位落後，形成由上往下傳遞的波浪
      const f = moving ? 1 : 0;
      const w1 = Math.sin(tt * (2.3 + f * 5.2) - i * 0.95);
      const w2 = Math.sin(tt * (3.7 + f * 7.9) - i * 1.45 + 1.3);
      const w3 = Math.sin(tt * (1.3 + f * 2.6) - i * 0.55 + 2.1);
      const wave = (w1 * 0.5 + w2 * 0.32 + w3 * 0.18) * 0.5 + 0.5; // 0..1
      let minA, amp;
      if (i === 0) {
        // 第一段決定整件披風離背的角度；跑步時抬到能讓下擺退到往後擺的腿後面
        minA = (warden ? 0.14 : 0.12) + run * (warden ? 0.30 : 0.62);
        amp = 0.05 + run * (warden ? 0.10 : 0.14);
      } else {
        // 後段再往外多折一點，布料下擺外翻
        minA = 0.06 + run * (warden ? 0.10 : 0.16);
        amp = 0.06 + run * 0.12;
      }
      s.rotation.x = minA + amp * wave;
      s.rotation.z = Math.sin(tt * 1.7 + i) * 0.03 * (1 - run * 0.5);
    });
  }
  const pk = G.backSlot.userData.pack;
  if (pk) {
    // 背包晃動同樣只往外（+rotation.x 讓下緣往 -Z），不會往內壓進背部
    pk.rotation.x = r.speed * 0.12 + (moving ? (Math.sin(p.anim * 2) * 0.5 + 0.5) * 0.05 : (Math.sin(timeSec * 2.2 + r.t) * 0.5 + 0.5) * 0.012);
    pk.position.y = (r.outfit === 'warden' ? -0.2 : -0.12) + (moving ? Math.abs(Math.sin(p.anim)) * 0.025 : 0);
  }
}

// ---------------- 各武器不同的使用動作 ----------------
// 回傳 true 表示已套用（呼叫端不再用舊動作）
export function applyWeaponActionAnim(p, moving, s) {
  const P = p.parts;
  const w = Math.max(0, Math.min(1, p.swing || 0)); // 1 → 0
  const prog = 1 - w; // 0 → 1
  const e = Math.sin(w * Math.PI); // 0→1→0
  const upper = p.outfitRig ? p.outfitRig.groups.upper : null;
  const ws = p.outfitRig ? p.outfitRig.groups.weaponSlot : null;
  P.armR.rotation.y = 0; P.armR.rotation.z = 0; P.armR.position.z = 0;
  P.armL.rotation.y = 0; P.armL.rotation.z = 0;
  if (upper) { upper.rotation.y = 0; upper.rotation.x = 0; }
  if (ws) { ws.rotation.x = Math.PI / 2; ws.userData.act = e; }
  let kind;
  if (p.weapon === 'hammer') kind = 'hammer';
  else if (p.playerClass === 'shieldbearer') kind = 'shield';
  else if (p.playerClass === 'engineer') kind = 'wrench';
  else kind = 'sword';
  p.actionAnimKind = kind;

  if (kind === 'hammer' || kind === 'wrench') {
    // 重型：先高舉過頭蓄力，再往下重砸
    const raise = prog < 0.4 ? prog / 0.4 : 1 - (prog - 0.4) / 0.6;
    const slam = prog < 0.4 ? 0 : Math.sin(((prog - 0.4) / 0.6) * Math.PI * 0.5);
    const heavy = kind === 'hammer' ? 1 : 0.8;
    P.armR.rotation.x = -0.9 - raise * 1.9 * heavy + slam * 2.3 * heavy * (w > 0 ? 1 : 0);
    if (w <= 0) P.armR.rotation.x = -0.9;
    P.armL.rotation.x = -s * 0.8 - e * 0.6;
    if (upper && w > 0) { upper.rotation.x = -raise * 0.12 + slam * 0.22; }
  } else if (kind === 'shield') {
    // 盾擊：舉盾護胸，向前穩步推出
    const bash = e;
    P.armL.rotation.x = -0.45 - s * 0.45 - bash * 0.2; P.armL.rotation.z = 0.08;
    P.armR.rotation.x = -1.35 - bash * 0.25;
    P.armR.rotation.y = -0.18 + bash * 0.12;
    P.armR.position.z = bash * 0.22;
    P.armL.position.z = bash * 0.3;
    if (upper && w > 0) upper.rotation.y = -bash * 0.15;
  } else {
    // 劍：斜向揮砍＋身體扭轉
    const slash = e;
    P.armL.rotation.x = -s * 0.8;
    P.armR.rotation.x = -0.9 - slash * 0.7;
    P.armR.rotation.y = w > 0 ? (0.5 - prog) * 2.2 * slash + (prog < 0.5 ? 0.6 : -0.6) * slash : 0;
    P.armR.rotation.z = w > 0 ? -slash * 0.9 : 0;
    if (upper && w > 0) upper.rotation.y = (0.5 - prog) * 0.7 * slash;
  }
  if (kind !== 'shield') P.armL.position.z = 0;
  // 造型副武器在動作時微微前傾發光
  if (ws && w > 0 && (p.outfitRig.outfit !== 'commander')) ws.rotation.x = Math.PI / 2 - e * 0.3;
  return true;
}
