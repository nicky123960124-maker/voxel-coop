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
  m.userData.glowPart = true;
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
    if (o.isMesh) {
      if (o.material && !o.material.userData?.shared) o.material.dispose?.();
      if (o.geometry && o.geometry !== UNIT && !o.geometry.userData?.shared) o.geometry.dispose?.();
    }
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

// ---------------- 右手武器槽（造型專屬副武器，掛在右手外側，不擋目前武器） ----------------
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


// ---------------- 20261226 新增 9 款純方塊造型（探險家＋8 款商店造型） ----------------
// 發光零件改用不透明 MeshBasicMaterial（不參與半透明排序），並標記 glowPart 供合併與脈動使用。
function gl(w, h, d, color, x, y, z, o = {}) {
  const m = new THREE.Mesh(UNIT, new THREE.MeshBasicMaterial({ color }));
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  if (o.rx) m.rotation.x = o.rx;
  if (o.ry) m.rotation.y = o.ry;
  if (o.rz) m.rotation.z = o.rz;
  m.castShadow = false;
  m.userData.glowPart = true;
  m.userData.baseEi = 1;
  return m;
}
const _tintC = new THREE.Color();
function tint(hex, f) {
  _tintC.setHex(hex);
  if (f >= 1) _tintC.lerp(_WHITE, Math.min(1, f - 1)); else _tintC.multiplyScalar(f);
  return _tintC.getHex();
}
const _WHITE = new THREE.Color(0xffffff);
function hexOf(v, fb) {
  if (typeof v === 'number') return v;
  if (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) return parseInt(v.slice(1), 16);
  return fb;
}
// 通用分段披風（往背後 -Z 外移，擺動永遠往外）
function capeChain(bk, cols, trim, n, hs, w0, zOff, y0 = 0) {
  const segs = [];
  let parent = bk;
  for (let i = 0; i < n; i++) {
    const s = new THREE.Group();
    s.position.set(0, i === 0 ? y0 : -hs[i - 1], 0);
    const w = w0 + i * 0.05;
    s.add(vx(w, hs[i], 0.05, cols[i], 0, -hs[i] / 2, zOff));
    if (trim !== undefined) {
      s.add(vx(0.05, hs[i], 0.06, trim, -w / 2 + 0.02, -hs[i] / 2, zOff));
      s.add(vx(0.05, hs[i], 0.06, trim, w / 2 - 0.02, -hs[i] / 2, zOff));
      if (i === n - 1) s.add(vx(w, 0.05, 0.06, trim, 0, -hs[i] + 0.02, zOff));
    }
    parent.add(s); parent = s; segs.push(s);
  }
  bk.userData.capeSegs = segs;
  return segs;
}
function markAnim(g, kind, extra = {}) { g.userData.anim = kind; Object.assign(g.userData, extra); g.userData.articulated = true; return g; }

// ===== 探險家（原皮，顏色跟隨捏外形） =====
function headDefault(h, tone) {
  h.add(vx(0.5, 0.5, 0.5, tone, 0, 0, 0));
  h.add(vx(0.06, 0.12, 0.1, tint(tone, 0.9), -0.275, -0.03, 0));
  h.add(vx(0.06, 0.12, 0.1, tint(tone, 0.9), 0.275, -0.03, 0));
  h.add(vx(0.3, 0.1, 0.26, tint(tone, 0.92), 0, -0.27, 0));
}
function bodyDefault(b, shirt) {
  const dk = tint(shirt, 0.78), lt = tint(shirt, 1.14);
  b.add(vx(0.6, 0.7, 0.36, shirt, 0, 1.05, 0));
  // 分層短外套
  b.add(vx(0.64, 0.24, 0.4, lt, 0, 1.26, 0));
  b.add(vx(0.62, 0.2, 0.4, shirt, 0, 1.05, 0.004));
  b.add(vx(0.58, 0.16, 0.39, dk, 0, 0.88, 0.004));
  // 翻領＋前襟
  b.add(vx(0.2, 0.1, 0.05, 0xf5e6c8, -0.12, 1.34, 0.2, { rz: -0.35 }));
  b.add(vx(0.2, 0.1, 0.05, 0xf5e6c8, 0.12, 1.34, 0.2, { rz: 0.35 }));
  b.add(vx(0.05, 0.42, 0.03, dk, 0, 1.1, 0.2));
  for (const y of [1.2, 1.06, 0.92]) b.add(vx(0.045, 0.045, 0.03, 0xd4a437, 0.06, y, 0.205));
  // 領巾
  b.add(vx(0.36, 0.08, 0.32, 0xb91c1c, 0, 1.41, 0));
  b.add(vx(0.1, 0.14, 0.04, 0x991b1b, 0.06, 1.31, 0.2, { rz: 0.2 }));
  // 腰帶＋銅扣＋小袋
  b.add(vx(0.64, 0.09, 0.42, 0x5a3a1e, 0, 0.76, 0));
  b.add(vx(0.12, 0.1, 0.04, 0xd4a437, 0, 0.76, 0.215));
  b.add(vx(0.06, 0.05, 0.02, 0x5a3a1e, 0, 0.76, 0.24));
  b.add(vx(0.13, 0.15, 0.1, 0x6b4423, -0.25, 0.68, 0.17));
  b.add(vx(0.1, 0.12, 0.08, 0x78350f, 0.26, 0.69, 0.18));
  // 皮革肩帶（斜背）
  b.add(vx(0.07, 0.6, 0.03, 0x6b4423, 0, 1.1, 0.215, { rz: -0.55 }));
  // 肩墊
  for (const s of [-1, 1]) {
    b.add(vx(0.26, 0.1, 0.32, 0x6b4423, s * 0.42, 1.39, 0, { rz: s * -0.15 }));
    b.add(vx(0.27, 0.03, 0.33, 0xd4a437, s * 0.42, 1.335, 0, { rz: s * -0.15 }));
  }
}
function backDefault(bk) {
  // 探險背包＋捲起的睡墊
  const pk = new THREE.Group();
  pk.position.set(0, -0.16, -0.16);
  pk.add(vx(0.44, 0.5, 0.22, 0x6b4423, 0, 0, 0));
  pk.add(vx(0.48, 0.12, 0.26, 0x5a3a1e, 0, 0.2, 0));
  pk.add(vx(0.3, 0.22, 0.06, 0x78350f, 0, -0.08, -0.13));
  pk.add(vx(0.05, 0.1, 0.03, 0xd4a437, -0.08, 0.02, -0.165));
  pk.add(vx(0.05, 0.1, 0.03, 0xd4a437, 0.08, 0.02, -0.165));
  pk.add(vx(0.5, 0.13, 0.13, 0x3f6b3a, 0, 0.31, -0.02));
  pk.add(vx(0.04, 0.14, 0.14, 0x5a3a1e, -0.14, 0.31, -0.02));
  pk.add(vx(0.04, 0.14, 0.14, 0x5a3a1e, 0.14, 0.31, -0.02));
  for (const s of [-1, 1]) pk.add(vx(0.05, 0.46, 0.03, 0x3b2a1a, s * 0.15, 0, -0.12));
  bk.add(pk);
  bk.userData.pack = pk;
  pk.userData.baseY = -0.16;
}
function weaponDefault(w) {
  w.add(vx(0.05, 0.05, 0.1, 0x5a3a1e, 0, 0, -0.08));
  w.add(vx(0.1, 0.12, 0.1, 0x8a5a2b, 0, 0, 0.02));
  w.add(vx(0.08, 0.03, 0.08, 0xd4a437, 0, 0, 0.09));
  gl(0.06, 0.06, 0.06, 0xfde68a, 0, 0, 0.14);
}

// ===== 黃金騎士 =====
function headGold(h) {
  h.add(vx(0.5, 0.5, 0.5, SKIN, 0, 0, 0));
  h.add(vx(0.56, 0.22, 0.56, 0xeab308, 0, 0.2, -0.01));
  h.add(vx(0.46, 0.08, 0.48, 0xfacc15, 0, 0.34, -0.02));
  h.add(vx(0.58, 0.05, 0.58, 0xfef08a, 0, 0.1, -0.005));
  h.add(vx(0.08, 0.32, 0.52, 0xca8a04, -0.27, -0.01, -0.03));
  h.add(vx(0.08, 0.32, 0.52, 0xca8a04, 0.27, -0.01, -0.03));
  h.add(vx(0.52, 0.34, 0.07, 0xca8a04, 0, -0.01, -0.275));
  // 面甲：只留一道觀察縫，眼睛從縫中露出
  h.add(vx(0.5, 0.2, 0.05, 0xfacc15, 0, -0.13, 0.265));
  h.add(vx(0.5, 0.08, 0.05, 0xeab308, 0, 0.1, 0.265));
  h.add(vx(0.46, 0.06, 0.02, 0x1c1917, 0, 0.02, 0.262));
  h.add(vx(0.05, 0.06, 0.025, 0xf8fafc, -0.1, 0.02, 0.276));
  h.add(vx(0.05, 0.06, 0.025, 0xf8fafc, 0.1, 0.02, 0.276));
  h.add(vx(0.06, 0.3, 0.06, 0xfef08a, 0, -0.06, 0.29));
  // 紅色羽冠
  h.add(vx(0.07, 0.12, 0.44, 0xb91c1c, 0, 0.42, -0.02));
  h.add(vx(0.06, 0.14, 0.3, 0xdc2626, 0, 0.52, -0.06));
  h.add(vx(0.05, 0.1, 0.16, 0xef4444, 0, 0.58, -0.14, { rx: -0.4 }));
}
function bodyGold(b) {
  b.add(vx(0.6, 0.7, 0.36, 0xca8a04, 0, 1.05, 0));
  b.add(vx(0.66, 0.24, 0.44, 0xfacc15, 0, 1.26, 0));
  b.add(vx(0.62, 0.2, 0.43, 0xeab308, 0, 1.05, 0.004));
  b.add(vx(0.56, 0.14, 0.41, 0xca8a04, 0, 0.89, 0.004));
  b.add(vx(0.5, 0.04, 0.03, 0xfef08a, 0, 1.31, 0.225));
  // 胸前紅寶石徽章
  b.add(vx(0.2, 0.2, 0.04, 0xfef08a, 0, 1.14, 0.225, { rz: Math.PI / 4 }));
  gl(0.12, 0.12, 0.04, 0xef4444, 0, 1.14, 0.25, { rz: Math.PI / 4 });
  // 高領
  b.add(vx(0.36, 0.1, 0.32, 0xa16207, 0, 1.42, 0));
  // 腰帶＋裙甲
  b.add(vx(0.64, 0.09, 0.42, 0x7c2d12, 0, 0.76, 0));
  b.add(vx(0.12, 0.1, 0.04, 0xfef08a, 0, 0.76, 0.215));
  b.add(vx(0.6, 0.14, 0.4, 0xeab308, 0, 0.65, 0));
  b.add(vx(0.62, 0.03, 0.41, 0xfef08a, 0, 0.58, 0));
  // 三層重裝肩甲
  for (const s of [-1, 1]) {
    b.add(vx(0.32, 0.12, 0.38, 0xfacc15, s * 0.44, 1.4, 0, { rz: s * -0.16 }));
    b.add(vx(0.28, 0.08, 0.34, 0xfde047, s * 0.48, 1.49, 0, { rz: s * -0.16 }));
    b.add(vx(0.22, 0.06, 0.28, 0xfef08a, s * 0.51, 1.56, 0, { rz: s * -0.16 }));
    b.add(vx(0.34, 0.03, 0.4, 0xfef9c3, s * 0.44, 1.335, 0, { rz: s * -0.16 }));
  }
}
function backGold(bk) {
  capeChain(bk, [0xb91c1c, 0xa3161a, 0x991b1b], 0xfacc15, 3, [0.34, 0.34, 0.32], 0.56, -0.035);
  bk.add(vx(0.66, 0.08, 0.1, 0xca8a04, 0, 0.02, 0.1));
  bk.add(vx(0.1, 0.1, 0.05, 0xfef08a, -0.27, 0.0, 0.15));
  bk.add(vx(0.1, 0.1, 0.05, 0xfef08a, 0.27, 0.0, 0.15));
}
function weaponGold(w) {
  w.add(vx(0.06, 0.06, 0.16, 0x7c2d12, 0, 0, -0.06));
  w.add(vx(0.2, 0.05, 0.05, 0xfacc15, 0, 0, 0.04));
  w.add(vx(0.05, 0.05, 0.36, 0xfef9c3, 0, 0, 0.24));
  w.add(vx(0.07, 0.07, 0.07, 0xef4444, 0, 0, -0.16, { rz: Math.PI / 4 }));
}

// ===== 暗影忍者 =====
function headNinja(h) {
  h.add(vx(0.5, 0.5, 0.5, SKIN, 0, 0, 0));
  // 兜帽
  h.add(vx(0.58, 0.18, 0.58, 0x18181f, 0, 0.23, -0.02));
  h.add(vx(0.46, 0.08, 0.46, 0x23232d, 0, 0.35, -0.05));
  h.add(vx(0.12, 0.1, 0.12, 0x18181f, 0, 0.42, -0.14, { rx: -0.5 }));
  h.add(vx(0.07, 0.44, 0.56, 0x15151c, -0.28, -0.01, -0.03));
  h.add(vx(0.07, 0.44, 0.56, 0x15151c, 0.28, -0.01, -0.03));
  h.add(vx(0.56, 0.46, 0.07, 0x131319, 0, -0.01, -0.285));
  // 紅色額帶＋金屬額牌
  h.add(vx(0.6, 0.08, 0.6, 0xbe123c, 0, 0.15, -0.01));
  h.add(vx(0.18, 0.06, 0.03, 0xcbd5e1, 0, 0.15, 0.295));
  // 額帶飄帶（往後）
  h.add(vx(0.08, 0.07, 0.3, 0xe11d48, -0.06, 0.12, -0.42, { rx: -0.25 }));
  h.add(vx(0.07, 0.06, 0.24, 0xbe123c, 0.06, 0.06, -0.4, { rx: -0.4 }));
  // 發光紅眼
  gl(0.1, 0.045, 0.025, 0xff1744, -0.11, 0.03, 0.262, { rz: -0.15 });
  gl(0.1, 0.045, 0.025, 0xff1744, 0.11, 0.03, 0.262, { rz: 0.15 });
  // 面罩
  h.add(vx(0.52, 0.2, 0.05, 0x1f1f28, 0, -0.14, 0.265));
  h.add(vx(0.52, 0.025, 0.055, 0x3f3f4d, 0, -0.07, 0.266));
}
function bodyNinja(b) {
  b.add(vx(0.58, 0.7, 0.34, 0x18181f, 0, 1.05, 0));
  // 纏繞式護甲
  b.add(vx(0.6, 0.1, 0.38, 0x27272f, 0, 1.28, 0, { rz: 0.08 }));
  b.add(vx(0.6, 0.1, 0.38, 0x202028, 0, 1.14, 0, { rz: -0.08 }));
  b.add(vx(0.6, 0.1, 0.38, 0x27272f, 0, 1.0, 0, { rz: 0.08 }));
  b.add(vx(0.3, 0.3, 0.04, 0x2d2d38, 0, 1.14, 0.19, { rz: Math.PI / 4 }));
  gl(0.08, 0.08, 0.03, 0xf43f5e, 0, 1.14, 0.215, { rz: Math.PI / 4 });
  // 紅焰圍巾
  b.add(vx(0.64, 0.13, 0.42, 0x9f1239, 0, 1.38, 0));
  b.add(vx(0.66, 0.04, 0.43, 0xe11d48, 0, 1.33, 0));
  // 腰帶
  b.add(vx(0.6, 0.09, 0.4, 0x7f1d1d, 0, 0.76, 0));
  b.add(vx(0.1, 0.08, 0.04, 0xcbd5e1, 0, 0.76, 0.205));
  b.add(vx(0.56, 0.14, 0.38, 0x15151c, 0, 0.65, 0));
  // 輕肩甲
  for (const s of [-1, 1]) {
    b.add(vx(0.26, 0.1, 0.3, 0x27272f, s * 0.41, 1.4, 0, { rz: s * -0.2 }));
    b.add(vx(0.27, 0.025, 0.31, 0xbe123c, s * 0.41, 1.345, 0, { rz: s * -0.2 }));
  }
}
function backNinja(bk) {
  // 背後交叉雙太刀
  for (const s of [-1, 1]) {
    const k = new THREE.Group();
    k.rotation.z = s * 0.56;
    k.position.set(s * 0.02, -0.18, -0.1 - (s > 0 ? 0.05 : 0));
    k.add(vx(0.07, 0.8, 0.05, 0x1e293b, 0, 0, 0));
    k.add(vx(0.035, 0.66, 0.055, 0xcbd5e1, 0.012, -0.05, 0));
    gl(0.018, 0.6, 0.058, 0xf43f5e, -0.02, -0.06, 0);
    k.add(vx(0.18, 0.04, 0.08, 0xd4a437, 0, 0.4, 0));
    k.add(vx(0.06, 0.24, 0.06, 0x7f1d1d, 0, 0.54, 0));
    k.add(vx(0.07, 0.04, 0.07, 0xd4a437, 0, 0.67, 0));
    bk.add(k);
  }
  // 圍巾尾端往後飄
  const segs = [];
  let parent = bk;
  for (let i = 0; i < 2; i++) {
    const s = new THREE.Group();
    s.position.set(0.12, i === 0 ? -0.02 : -0.24, -0.02);
    s.add(vx(0.16, 0.24, 0.04, i ? 0xbe123c : 0x9f1239, 0, -0.12, -0.2));
    parent.add(s); parent = s; segs.push(s);
  }
  bk.userData.capeSegs = segs;
  bk.userData.capeShort = true;
}
function weaponNinja(w) {
  w.add(vx(0.05, 0.05, 0.14, 0x7f1d1d, 0, 0, -0.04));
  w.add(vx(0.12, 0.03, 0.04, 0xd4a437, 0, 0, 0.04));
  w.add(vx(0.04, 0.03, 0.3, 0xcbd5e1, 0, 0, 0.2));
}

// ===== 霓虹賽博 =====
function headCyber(h) {
  h.add(vx(0.5, 0.5, 0.5, 0xd6b08c, 0, 0, 0));
  // 流線深色頭盔
  h.add(vx(0.56, 0.2, 0.56, 0x1e1b4b, 0, 0.21, -0.01));
  h.add(vx(0.44, 0.08, 0.46, 0x2e1065, 0, 0.34, -0.03));
  h.add(vx(0.06, 0.04, 0.5, 0x22d3ee, 0, 0.385, -0.03));
  h.add(vx(0.07, 0.34, 0.52, 0x17143a, -0.275, 0.0, -0.03));
  h.add(vx(0.07, 0.34, 0.52, 0x17143a, 0.275, 0.0, -0.03));
  h.add(vx(0.52, 0.36, 0.07, 0x17143a, 0, 0.0, -0.275));
  gl(0.03, 0.2, 0.03, 0xf472b6, -0.315, 0.0, 0.1);
  gl(0.03, 0.2, 0.03, 0x22d3ee, 0.315, 0.0, 0.1);
  // 全息雙色護目鏡
  h.add(vx(0.54, 0.13, 0.06, 0x0f0f1a, 0, 0.03, 0.27));
  gl(0.23, 0.07, 0.03, 0x22d3ee, -0.13, 0.03, 0.305);
  gl(0.23, 0.07, 0.03, 0xf472b6, 0.13, 0.03, 0.305);
  // 下顎面罩
  h.add(vx(0.4, 0.12, 0.05, 0x1e1b4b, 0, -0.17, 0.265));
  gl(0.16, 0.025, 0.02, 0x22d3ee, 0, -0.17, 0.295);
  // 天線
  h.add(vx(0.035, 0.22, 0.035, 0x64748b, 0.2, 0.46, -0.1));
  gl(0.06, 0.06, 0.06, 0xf472b6, 0.2, 0.59, -0.1);
}
function bodyCyber(b) {
  b.add(vx(0.58, 0.7, 0.34, 0x17143a, 0, 1.05, 0));
  b.add(vx(0.62, 0.24, 0.4, 0x2e1065, 0, 1.26, 0));
  b.add(vx(0.58, 0.2, 0.39, 0x1e1b4b, 0, 1.05, 0.004));
  b.add(vx(0.52, 0.14, 0.37, 0x17143a, 0, 0.89, 0.004));
  // 霓虹線條
  gl(0.04, 0.36, 0.025, 0x22d3ee, -0.2, 1.1, 0.205, { rz: -0.3 });
  gl(0.04, 0.36, 0.025, 0xf472b6, 0.2, 1.1, 0.205, { rz: 0.3 });
  // 胸口反應爐
  b.add(vx(0.2, 0.2, 0.04, 0x0f0f1a, 0, 1.17, 0.205, { rz: Math.PI / 4 }));
  gl(0.12, 0.12, 0.04, 0x22d3ee, 0, 1.17, 0.23, { rz: Math.PI / 4 });
  gl(0.05, 0.05, 0.03, 0xf0abfc, 0, 1.17, 0.255, { rz: Math.PI / 4 });
  // 腰帶
  b.add(vx(0.6, 0.08, 0.4, 0x0f0f1a, 0, 0.76, 0));
  gl(0.6, 0.025, 0.41, 0xf472b6, 0, 0.76, 0);
  // 雙色霓虹肩甲
  for (const s of [-1, 1]) {
    b.add(vx(0.28, 0.12, 0.34, 0x1e1b4b, s * 0.42, 1.4, 0, { rz: s * -0.15 }));
    b.add(vx(0.24, 0.07, 0.3, 0x2e1065, s * 0.46, 1.48, 0, { rz: s * -0.15 }));
    gl(0.3, 0.03, 0.36, s < 0 ? 0x22d3ee : 0xf472b6, s * 0.43, 1.335, 0, { rz: s * -0.15 });
  }
}
function backCyber(bk) {
  // 小型雙噴射推進器
  const pk = new THREE.Group();
  pk.position.set(0, -0.2, -0.14);
  pk.add(vx(0.3, 0.4, 0.16, 0x17143a, 0, 0, 0));
  gl(0.12, 0.12, 0.03, 0xf472b6, 0, 0.06, -0.09, { rz: Math.PI / 4 });
  for (const s of [-1, 1]) {
    pk.add(vx(0.15, 0.46, 0.15, 0x1e1b4b, s * 0.24, 0, -0.02));
    pk.add(vx(0.17, 0.05, 0.17, 0x2e1065, s * 0.24, 0.24, -0.02));
    pk.add(vx(0.18, 0.06, 0.18, 0x0f0f1a, s * 0.24, -0.25, -0.02));
    gl(0.08, 0.26, 0.025, s < 0 ? 0x22d3ee : 0xf472b6, s * 0.24, 0.02, -0.1);
    gl(0.1, 0.1, 0.03, s < 0 ? 0x67e8f9 : 0xf9a8d4, s * 0.24, -0.31, -0.02);
  }
  bk.add(pk);
  bk.userData.pack = pk;
  pk.userData.baseY = -0.2;
}
function weaponCyber(w) {
  w.add(vx(0.06, 0.06, 0.3, 0x1e1b4b, 0, 0, 0.05));
  gl(0.065, 0.03, 0.2, 0x22d3ee, 0, 0.02, 0.08);
  gl(0.05, 0.05, 0.05, 0xf472b6, 0, 0, 0.22);
}

// ===== 火焰法師 =====
function headFlame(h) {
  h.add(vx(0.5, 0.5, 0.5, SKIN, 0, 0, 0));
  face(h, { iris: 0xb45309, brow: 0x6b1414 });
  // 兩側垂髮
  h.add(vx(0.07, 0.26, 0.2, 0x6b1414, -0.26, -0.02, 0.1));
  h.add(vx(0.07, 0.26, 0.2, 0x6b1414, 0.26, -0.02, 0.1));
  // 尖頂巫師帽＋寬帽簷＋金帶
  h.add(vx(0.74, 0.06, 0.74, 0x450a0a, 0, 0.25, 0));
  h.add(vx(0.76, 0.025, 0.76, 0xfb923c, 0, 0.215, 0));
  h.add(vx(0.48, 0.2, 0.48, 0x7f1d1d, 0, 0.37, -0.01));
  h.add(vx(0.5, 0.07, 0.5, 0xfacc15, 0, 0.3, -0.005));
  gl(0.08, 0.08, 0.03, 0xf97316, 0, 0.3, 0.255, { rz: Math.PI / 4 });
  h.add(vx(0.34, 0.2, 0.34, 0x6b1414, 0, 0.56, -0.06, { rx: -0.12 }));
  h.add(vx(0.22, 0.18, 0.22, 0x5a1010, 0, 0.72, -0.14, { rx: -0.3 }));
  h.add(vx(0.12, 0.16, 0.12, 0x450a0a, 0, 0.84, -0.24, { rx: -0.6 }));
  gl(0.07, 0.07, 0.07, 0xfb923c, 0, 0.9, -0.31);
}
function bodyFlame(b) {
  b.add(vx(0.6, 0.7, 0.36, 0x6b1414, 0, 1.05, 0));
  b.add(vx(0.64, 0.22, 0.42, 0x7f1d1d, 0, 1.27, 0));
  b.add(vx(0.6, 0.22, 0.41, 0x7a1616, 0, 1.06, 0.004));
  // 烈焰符文
  gl(0.16, 0.16, 0.035, 0xf97316, 0, 1.16, 0.215, { rz: Math.PI / 4 });
  gl(0.07, 0.07, 0.03, 0xfde047, 0, 1.16, 0.235, { rz: Math.PI / 4 });
  gl(0.035, 0.12, 0.025, 0xfb923c, -0.18, 1.02, 0.21);
  gl(0.035, 0.12, 0.025, 0xfb923c, 0.18, 1.02, 0.21);
  // 高領
  b.add(vx(0.36, 0.1, 0.32, 0x450a0a, 0, 1.42, 0));
  b.add(vx(0.38, 0.03, 0.34, 0xfacc15, 0, 1.37, 0));
  // 腰帶
  b.add(vx(0.62, 0.09, 0.42, 0x3b2a1a, 0, 0.76, 0));
  b.add(vx(0.11, 0.1, 0.04, 0xfacc15, 0, 0.76, 0.215));
  // 法袍下擺
  b.add(vx(0.66, 0.26, 0.44, 0x7f1d1d, 0, 0.6, 0));
  b.add(vx(0.68, 0.05, 0.46, 0xfb923c, 0, 0.48, 0));
  // 火焰肩甲
  for (const s of [-1, 1]) {
    b.add(vx(0.28, 0.12, 0.34, 0x7f1d1d, s * 0.43, 1.4, 0, { rz: s * -0.18 }));
    b.add(vx(0.14, 0.16, 0.14, 0xf97316, s * 0.47, 1.52, 0, { rz: s * -0.3 }));
    gl(0.08, 0.12, 0.08, 0xfde047, s * 0.49, 1.62, 0, { rz: s * -0.3 });
  }
}
function backFlame(bk) {
  capeChain(bk, [0x991b1b, 0x7f1d1d, 0x6b1414], 0xfb923c, 3, [0.34, 0.34, 0.32], 0.56, -0.035);
  bk.add(vx(0.66, 0.08, 0.1, 0x450a0a, 0, 0.02, 0.1));
}
function weaponFlame(w) {
  w.add(vx(0.05, 0.05, 0.7, 0x5a3a1e, 0, 0, 0.1));
  w.add(vx(0.08, 0.08, 0.06, 0xfacc15, 0, 0, 0.44));
  gl(0.12, 0.14, 0.12, 0xf97316, 0, 0, 0.54, { rz: Math.PI / 4 });
  gl(0.06, 0.08, 0.06, 0xfde047, 0, 0, 0.55, { rz: Math.PI / 4 });
}

// ===== 冰霜領主 =====
function headFrost(h) {
  h.add(vx(0.5, 0.5, 0.5, 0xe8d3c3, 0, 0, 0));
  face(h, { iris: 0x0284c7, brow: 0xdbeafe });
  // 白色長髮
  h.add(vx(0.54, 0.12, 0.54, 0xe0f2fe, 0, 0.23, -0.01));
  h.add(vx(0.54, 0.5, 0.1, 0xdbeafe, 0, -0.06, -0.25));
  h.add(vx(0.08, 0.36, 0.16, 0xe0f2fe, -0.27, -0.02, 0.02));
  h.add(vx(0.08, 0.36, 0.16, 0xe0f2fe, 0.27, -0.02, 0.02));
  // 冰晶頭冠（固定在額前）
  h.add(vx(0.54, 0.06, 0.08, 0x7dd3fc, 0, 0.17, 0.25));
  gl(0.07, 0.12, 0.05, 0x67e8f9, 0, 0.24, 0.27);
  // 漂浮寒冰王冠
  const crown = new THREE.Group();
  crown.position.set(0, 0.5, 0);
  crown.add(gl(0.44, 0.05, 0.44, 0xbae6fd, 0, 0, 0));
  for (const [x, z, hh] of [[-0.18, -0.18, 0.2], [0.18, -0.18, 0.2], [-0.18, 0.18, 0.2], [0.18, 0.18, 0.2], [0, -0.2, 0.3], [0, 0.2, 0.3]]) {
    crown.add(gl(0.07, hh, 0.07, 0x67e8f9, x, hh / 2 + 0.02, z));
  }
  markAnim(crown, 'floatSpin', { baseY: 0.5 });
  h.add(crown);
}
function bodyFrost(b) {
  b.add(vx(0.6, 0.7, 0.36, 0x075985, 0, 1.05, 0));
  b.add(vx(0.64, 0.24, 0.42, 0x0c4a6e, 0, 1.26, 0));
  b.add(vx(0.6, 0.2, 0.42, 0x0369a1, 0, 1.05, 0.004));
  b.add(vx(0.54, 0.14, 0.4, 0x075985, 0, 0.89, 0.004));
  // 冰晶胸甲
  b.add(vx(0.4, 0.34, 0.04, 0xbae6fd, 0, 1.13, 0.215));
  gl(0.14, 0.22, 0.035, 0x38bdf8, 0, 1.13, 0.24);
  gl(0.05, 0.1, 0.03, 0xe0f2fe, 0, 1.17, 0.26);
  // 毛皮領
  b.add(vx(0.66, 0.12, 0.44, 0xe0f2fe, 0, 1.4, 0));
  b.add(vx(0.4, 0.1, 0.1, 0xf0f9ff, 0, 1.36, 0.2));
  // 腰帶
  b.add(vx(0.62, 0.09, 0.42, 0x082f49, 0, 0.76, 0));
  gl(0.11, 0.1, 0.04, 0x67e8f9, 0, 0.76, 0.215, { rz: Math.PI / 4 });
  b.add(vx(0.62, 0.2, 0.42, 0x0c4a6e, 0, 0.62, 0));
  b.add(vx(0.64, 0.04, 0.44, 0xbae6fd, 0, 0.52, 0));
  // 水晶肩刺
  for (const s of [-1, 1]) {
    b.add(vx(0.3, 0.13, 0.36, 0x0c4a6e, s * 0.44, 1.4, 0, { rz: s * -0.16 }));
    b.add(vx(0.3, 0.03, 0.37, 0xbae6fd, s * 0.44, 1.33, 0, { rz: s * -0.16 }));
    gl(0.1, 0.3, 0.1, 0x67e8f9, s * 0.48, 1.58, 0, { rz: s * -0.35 });
    gl(0.07, 0.2, 0.07, 0xa5f3fc, s * 0.56, 1.5, 0.08, { rz: s * -0.7 });
    gl(0.07, 0.18, 0.07, 0xa5f3fc, s * 0.5, 1.52, -0.12, { rz: s * -0.2, rx: -0.4 });
  }
}
function backFrost(bk) {
  // 背後懸浮寒冰符文環（方塊組成）
  const ring = new THREE.Group();
  ring.position.set(0, -0.16, -0.2);
  const R = 0.4;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const x = Math.cos(a) * R, y = Math.sin(a) * R;
    if (i % 2 === 0) ring.add(gl(0.16, 0.06, 0.05, 0xa5f3fc, x, y, 0, { rz: a + Math.PI / 2 }));
    else ring.add(gl(0.09, 0.09, 0.06, 0x38bdf8, x, y, 0, { rz: a }));
  }
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    ring.add(gl(0.05, 0.12, 0.05, 0xe0f2fe, Math.cos(a) * (R + 0.1), Math.sin(a) * (R + 0.1), 0, { rz: -a }));
  }
  markAnim(ring, 'spinZ');
  bk.add(ring);
  // 短冰晶披肩
  bk.add(vx(0.6, 0.1, 0.12, 0x0c4a6e, 0, 0.0, -0.02));
}
function weaponFrost(w) {
  w.add(vx(0.05, 0.05, 0.6, 0x075985, 0, 0, 0.05));
  w.add(vx(0.1, 0.1, 0.05, 0xbae6fd, 0, 0, 0.36));
  gl(0.08, 0.2, 0.08, 0x67e8f9, 0, 0, 0.48);
  gl(0.05, 0.08, 0.05, 0xe0f2fe, 0, 0, 0.61);
}

// ===== 皇家機甲 =====
function headMecha(h) {
  h.add(vx(0.54, 0.5, 0.54, 0xf8fafc, 0, 0, 0));
  h.add(vx(0.58, 0.18, 0.58, 0xf1f5f9, 0, 0.22, -0.01));
  h.add(vx(0.4, 0.07, 0.42, 0xe2e8f0, 0, 0.34, -0.02));
  h.add(vx(0.08, 0.04, 0.46, 0xfacc15, 0, 0.38, -0.02));
  h.add(vx(0.6, 0.04, 0.6, 0xfacc15, 0, 0.12, -0.005));
  h.add(vx(0.08, 0.32, 0.5, 0xe2e8f0, -0.28, -0.01, -0.03));
  h.add(vx(0.08, 0.32, 0.5, 0xe2e8f0, 0.28, -0.01, -0.03));
  h.add(vx(0.52, 0.34, 0.07, 0xe2e8f0, 0, -0.01, -0.28));
  // 發光面罩
  h.add(vx(0.46, 0.14, 0.05, 0x0f172a, 0, 0.03, 0.275));
  gl(0.38, 0.06, 0.025, 0x38bdf8, 0, 0.03, 0.305);
  // 下顎格柵
  h.add(vx(0.3, 0.12, 0.05, 0xcbd5e1, 0, -0.16, 0.27));
  for (const x of [-0.08, 0, 0.08]) h.add(vx(0.025, 0.08, 0.02, 0x64748b, x, -0.16, 0.3));
  // V 字金天線
  h.add(vx(0.05, 0.26, 0.05, 0xfacc15, -0.13, 0.46, 0.12, { rz: 0.45 }));
  h.add(vx(0.05, 0.26, 0.05, 0xfacc15, 0.13, 0.46, 0.12, { rz: -0.45 }));
}
function bodyMecha(b) {
  b.add(vx(0.64, 0.7, 0.4, 0xcbd5e1, 0, 1.05, 0));
  b.add(vx(0.68, 0.24, 0.46, 0xf8fafc, 0, 1.26, 0));
  b.add(vx(0.64, 0.2, 0.45, 0xf1f5f9, 0, 1.05, 0.004));
  b.add(vx(0.58, 0.14, 0.43, 0xe2e8f0, 0, 0.89, 0.004));
  b.add(vx(0.52, 0.035, 0.03, 0xfacc15, 0, 1.32, 0.235));
  // 胸口電弧核心
  b.add(vx(0.24, 0.24, 0.04, 0xfacc15, 0, 1.14, 0.23, { rz: Math.PI / 4 }));
  gl(0.15, 0.15, 0.04, 0x38bdf8, 0, 1.14, 0.255, { rz: Math.PI / 4 });
  gl(0.06, 0.06, 0.03, 0xe0f2fe, 0, 1.14, 0.28, { rz: Math.PI / 4 });
  // 腰帶
  b.add(vx(0.66, 0.1, 0.46, 0x64748b, 0, 0.76, 0));
  b.add(vx(0.14, 0.1, 0.04, 0xfacc15, 0, 0.76, 0.235));
  b.add(vx(0.6, 0.12, 0.42, 0xe2e8f0, 0, 0.65, 0));
  // 重裝肩甲＋肩炮
  for (const s of [-1, 1]) {
    b.add(vx(0.36, 0.18, 0.4, 0xf1f5f9, s * 0.46, 1.42, 0, { rz: s * -0.1 }));
    b.add(vx(0.38, 0.035, 0.42, 0xfacc15, s * 0.46, 1.325, 0, { rz: s * -0.1 }));
    b.add(vx(0.14, 0.14, 0.46, 0x94a3b8, s * 0.48, 1.58, -0.02));
    b.add(vx(0.16, 0.16, 0.06, 0xfacc15, s * 0.48, 1.58, 0.22));
    gl(0.08, 0.08, 0.03, 0x38bdf8, s * 0.48, 1.58, 0.26);
  }
}
function backMecha(bk) {
  // 背部推進背包＋雙斜角噴射翼
  const pk = new THREE.Group();
  pk.position.set(0, -0.18, -0.14);
  pk.add(vx(0.4, 0.46, 0.2, 0xe2e8f0, 0, 0, 0));
  pk.add(vx(0.42, 0.06, 0.22, 0xfacc15, 0, 0.2, 0));
  gl(0.14, 0.14, 0.03, 0x38bdf8, 0, 0.0, -0.11, { rz: Math.PI / 4 });
  bk.add(pk);
  for (const s of [-1, 1]) {
    const wg = new THREE.Group();
    wg.position.set(s * 0.2, -0.1, -0.22);
    wg.rotation.z = s * -0.55;
    wg.add(vx(0.1, 0.56, 0.08, 0xf8fafc, s * 0.1, 0.2, 0));
    wg.add(vx(0.08, 0.4, 0.07, 0xe2e8f0, s * 0.22, 0.14, -0.01));
    gl(0.035, 0.44, 0.085, 0x38bdf8, s * 0.15, 0.2, 0);
    gl(0.08, 0.08, 0.06, 0x7dd3fc, s * 0.1, -0.1, 0);
    markAnim(wg, 'wingSway', { side: s, baseRz: s * -0.55 });
    bk.add(wg);
  }
}
function weaponMecha(w) {
  w.add(vx(0.1, 0.1, 0.3, 0x94a3b8, 0, 0, 0.05));
  w.add(vx(0.12, 0.12, 0.05, 0xfacc15, 0, 0, 0.2));
  gl(0.06, 0.06, 0.04, 0x38bdf8, 0, 0, 0.23);
}

// ===== 深淵魔龍 =====
function headDragon(h) {
  h.add(vx(0.5, 0.5, 0.5, 0xc9a58c, 0, 0, 0));
  // 黑紫龍盔
  h.add(vx(0.56, 0.2, 0.56, 0x1e102b, 0, 0.21, -0.01));
  h.add(vx(0.44, 0.08, 0.46, 0x2a1640, 0, 0.34, -0.02));
  h.add(vx(0.08, 0.34, 0.52, 0x1a0d26, -0.275, -0.01, -0.03));
  h.add(vx(0.08, 0.34, 0.52, 0x1a0d26, 0.275, -0.01, -0.03));
  h.add(vx(0.52, 0.36, 0.07, 0x1a0d26, 0, -0.01, -0.28));
  // 額前龍鱗冠
  h.add(vx(0.3, 0.08, 0.06, 0x3b0764, 0, 0.13, 0.27));
  h.add(vx(0.08, 0.12, 0.06, 0x3b0764, 0, 0.2, 0.27, { rz: Math.PI / 4 }));
  // 發光紫眼
  gl(0.1, 0.05, 0.025, 0xd946ef, -0.11, 0.03, 0.262, { rz: -0.2 });
  gl(0.1, 0.05, 0.025, 0xd946ef, 0.11, 0.03, 0.262, { rz: 0.2 });
  // 龍顎面甲＋牙
  h.add(vx(0.46, 0.16, 0.06, 0x271338, 0, -0.15, 0.265));
  h.add(vx(0.04, 0.07, 0.03, 0xf5f5f4, -0.12, -0.1, 0.3));
  h.add(vx(0.04, 0.07, 0.03, 0xf5f5f4, 0.12, -0.1, 0.3));
  // 雙曲龍角
  for (const s of [-1, 1]) {
    h.add(vx(0.1, 0.26, 0.1, 0x3b0764, s * 0.24, 0.42, -0.02, { rz: s * -0.4 }));
    h.add(vx(0.08, 0.22, 0.08, 0x581c87, s * 0.34, 0.6, -0.08, { rz: s * -0.2, rx: -0.35 }));
    gl(0.06, 0.12, 0.06, 0xc084fc, s * 0.38, 0.74, -0.14, { rx: -0.5 });
  }
}
function bodyDragon(b) {
  b.add(vx(0.62, 0.7, 0.38, 0x1c1026, 0, 1.05, 0));
  b.add(vx(0.66, 0.24, 0.44, 0x271338, 0, 1.26, 0));
  b.add(vx(0.62, 0.2, 0.43, 0x22102f, 0, 1.05, 0.004));
  b.add(vx(0.56, 0.14, 0.41, 0x1c1026, 0, 0.89, 0.004));
  // 裂紋紫焰胸甲
  b.add(vx(0.42, 0.36, 0.04, 0x2e1065, 0, 1.12, 0.22));
  gl(0.035, 0.3, 0.03, 0xf43f5e, -0.04, 1.12, 0.245, { rz: 0.35 });
  gl(0.035, 0.2, 0.03, 0xe879f9, 0.08, 1.08, 0.245, { rz: -0.5 });
  gl(0.12, 0.12, 0.035, 0xc084fc, 0, 1.16, 0.25, { rz: Math.PI / 4 });
  // 腰帶
  b.add(vx(0.64, 0.09, 0.44, 0x140b1c, 0, 0.76, 0));
  gl(0.1, 0.1, 0.04, 0xa855f7, 0, 0.76, 0.225, { rz: Math.PI / 4 });
  b.add(vx(0.6, 0.16, 0.42, 0x271338, 0, 0.64, 0));
  // 骨刺肩甲
  for (const s of [-1, 1]) {
    b.add(vx(0.34, 0.16, 0.38, 0x271338, s * 0.45, 1.41, 0, { rz: s * -0.2 }));
    b.add(vx(0.3, 0.035, 0.39, 0x581c87, s * 0.45, 1.325, 0, { rz: s * -0.2 }));
    b.add(vx(0.08, 0.24, 0.08, 0x3b0764, s * 0.52, 1.58, 0, { rz: s * -0.45 }));
    gl(0.06, 0.1, 0.06, 0xc084fc, s * 0.57, 1.72, 0, { rz: s * -0.45 });
  }
}
function dragonWing(bk, s) {
  const root = new THREE.Group();
  root.position.set(s * 0.16, -0.04, -0.16);
  root.rotation.y = s * 0.45;
  root.add(vx(0.5, 0.07, 0.07, 0x1e102b, s * 0.25, 0.16, 0, { rz: s * 0.5 }));
  root.add(vx(0.06, 0.12, 0.06, 0xc084fc, s * 0.48, 0.32, 0, { rz: s * 0.5 }));
  // 內側翼膜（不透明深紫，避免半透明排序）
  root.add(vx(0.42, 0.34, 0.03, 0x581c87, s * 0.26, -0.04, -0.02, { rz: s * 0.1 }));
  root.add(vx(0.3, 0.05, 0.035, 0x7e22ce, s * 0.26, -0.2, -0.02, { rz: s * 0.1 }));
  markAnim(root, 'flap', { side: s, baseRy: s * 0.45, amp: 0.22 });
  const tip = new THREE.Group();
  tip.position.set(s * 0.48, 0.3, 0);
  tip.add(vx(0.46, 0.06, 0.06, 0x1e102b, s * 0.2, -0.08, 0, { rz: s * -0.4 }));
  tip.add(vx(0.36, 0.36, 0.03, 0x6b21a8, s * 0.2, -0.26, -0.02, { rz: s * -0.15 }));
  tip.add(vx(0.26, 0.05, 0.035, 0x9333ea, s * 0.2, -0.43, -0.02, { rz: s * -0.15 }));
  gl(0.05, 0.05, 0.05, 0xf43f5e, s * 0.44, -0.2, 0);
  markAnim(tip, 'flapTip', { side: s, amp: 0.28 });
  root.add(tip);
  bk.add(root);
}
function backDragon(bk) {
  dragonWing(bk, -1);
  dragonWing(bk, 1);
  bk.add(vx(0.3, 0.12, 0.12, 0x1e102b, 0, -0.02, -0.08));
}
function weaponDragon(w) {
  w.add(vx(0.06, 0.06, 0.4, 0x1e102b, 0, 0, 0.05));
  w.add(vx(0.1, 0.04, 0.06, 0x581c87, 0, 0, 0.26));
  gl(0.05, 0.05, 0.24, 0xc084fc, 0, 0, 0.4);
}

// ===== 聖光天使 =====
function headSeraph(h) {
  h.add(vx(0.5, 0.5, 0.5, SKIN, 0, 0, 0));
  face(h, { iris: 0x2563eb, brow: 0xd4a437 });
  // 金色長髮
  h.add(vx(0.54, 0.12, 0.54, 0xfacc15, 0, 0.23, -0.01));
  h.add(vx(0.54, 0.46, 0.1, 0xeab308, 0, -0.05, -0.25));
  h.add(vx(0.08, 0.34, 0.16, 0xfacc15, -0.27, -0.02, 0.02));
  h.add(vx(0.08, 0.34, 0.16, 0xfacc15, 0.27, -0.02, 0.02));
  // 白金聖騎士盔冠
  h.add(vx(0.56, 0.12, 0.56, 0xf8fafc, 0, 0.27, -0.01));
  h.add(vx(0.58, 0.05, 0.58, 0xfacc15, 0, 0.2, -0.005));
  h.add(vx(0.1, 0.14, 0.05, 0xfde047, 0, 0.38, 0.24));
  h.add(vx(0.07, 0.1, 0.05, 0xfde047, -0.14, 0.36, 0.24));
  h.add(vx(0.07, 0.1, 0.05, 0xfde047, 0.14, 0.36, 0.24));
  gl(0.05, 0.05, 0.03, 0x38bdf8, 0, 0.22, 0.285, { rz: Math.PI / 4 });
  // 兩側小翼飾
  for (const s of [-1, 1]) {
    h.add(vx(0.16, 0.05, 0.05, 0xffffff, s * 0.34, 0.26, -0.02, { rz: s * -0.4 }));
    h.add(vx(0.12, 0.04, 0.05, 0xfef9c3, s * 0.36, 0.2, -0.02, { rz: s * -0.2 }));
  }
  // 懸浮旋轉聖金光環（方塊組成）
  const halo = new THREE.Group();
  halo.position.set(0, 0.58, -0.02);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    halo.add(gl(0.15, 0.045, 0.06, i % 2 ? 0xfde047 : 0xfef08a, Math.cos(a) * 0.27, 0, Math.sin(a) * 0.27, { ry: -a + Math.PI / 2 }));
  }
  markAnim(halo, 'floatSpin', { baseY: 0.58 });
  h.add(halo);
}
function bodySeraph(b) {
  b.add(vx(0.6, 0.7, 0.36, 0xe2e8f0, 0, 1.05, 0));
  b.add(vx(0.64, 0.24, 0.42, 0xf8fafc, 0, 1.26, 0));
  b.add(vx(0.6, 0.2, 0.42, 0xf1f5f9, 0, 1.05, 0.004));
  b.add(vx(0.54, 0.14, 0.4, 0xe2e8f0, 0, 0.89, 0.004));
  b.add(vx(0.5, 0.035, 0.03, 0xfacc15, 0, 1.31, 0.215));
  // 聖光十字徽章
  gl(0.06, 0.26, 0.035, 0xfacc15, 0, 1.14, 0.22);
  gl(0.2, 0.06, 0.035, 0xfacc15, 0, 1.18, 0.22);
  gl(0.05, 0.05, 0.03, 0xffffff, 0, 1.18, 0.24);
  // 高領
  b.add(vx(0.36, 0.1, 0.32, 0xfacc15, 0, 1.42, 0));
  // 腰帶
  b.add(vx(0.62, 0.09, 0.42, 0xfacc15, 0, 0.76, 0));
  gl(0.1, 0.1, 0.04, 0x38bdf8, 0, 0.76, 0.215, { rz: Math.PI / 4 });
  // 白色裙甲＋金邊
  b.add(vx(0.64, 0.22, 0.42, 0xf8fafc, 0, 0.61, 0));
  b.add(vx(0.66, 0.04, 0.44, 0xfacc15, 0, 0.5, 0));
  // 聖金肩甲
  for (const s of [-1, 1]) {
    b.add(vx(0.32, 0.13, 0.36, 0xfde047, s * 0.44, 1.4, 0, { rz: s * -0.16 }));
    b.add(vx(0.26, 0.08, 0.3, 0xfef08a, s * 0.48, 1.49, 0, { rz: s * -0.16 }));
    b.add(vx(0.34, 0.03, 0.38, 0xffffff, s * 0.44, 1.33, 0, { rz: s * -0.16 }));
  }
}
function seraphWing(bk, s) {
  const root = new THREE.Group();
  root.position.set(s * 0.14, -0.02, -0.14);
  root.rotation.y = s * 0.35;
  root.add(vx(0.4, 0.1, 0.06, 0xffffff, s * 0.22, 0.2, 0, { rz: s * 0.42 }));
  root.add(vx(0.34, 0.08, 0.06, 0xfef9c3, s * 0.2, 0.08, -0.005, { rz: s * 0.2 }));
  root.add(vx(0.05, 0.36, 0.065, 0xfacc15, s * 0.4, 0.2, 0, { rz: s * 0.42 }));
  markAnim(root, 'flap', { side: s, baseRy: s * 0.35, amp: 0.16 });
  const tip = new THREE.Group();
  tip.position.set(s * 0.4, 0.28, 0);
  const tiers = [
    { x: 0.2, y: 0.02, w: 0.46, h: 0.1, rz: 0.2, c: 0xffffff },
    { x: 0.22, y: -0.12, w: 0.5, h: 0.09, rz: 0.02, c: 0xfefce8 },
    { x: 0.18, y: -0.25, w: 0.42, h: 0.085, rz: -0.16, c: 0xfef9c3 },
    { x: 0.12, y: -0.37, w: 0.3, h: 0.08, rz: -0.34, c: 0xfef08a },
  ];
  for (const t of tiers) tip.add(vx(t.w, t.h, 0.05, t.c, s * t.x, t.y, -0.01, { rz: s * t.rz }));
  gl(0.1, 0.04, 0.055, 0xfde047, s * 0.42, -0.02, -0.005, { rz: s * 0.2 });
  markAnim(tip, 'flapTip', { side: s, amp: 0.2 });
  root.add(tip);
  bk.add(root);
}
function backSeraph(bk) {
  seraphWing(bk, -1);
  seraphWing(bk, 1);
  // 白色短披風
  capeChain(bk, [0xf8fafc, 0xf1f5f9], 0xfacc15, 2, [0.3, 0.3], 0.5, -0.06, -0.02);
  bk.userData.capeShort = true;
}
function weaponSeraph(w) {
  w.add(vx(0.05, 0.05, 0.2, 0xfacc15, 0, 0, -0.02));
  w.add(vx(0.16, 0.04, 0.04, 0xfde047, 0, 0, 0.1));
  gl(0.05, 0.05, 0.34, 0xfef9c3, 0, 0, 0.28);
  gl(0.07, 0.07, 0.07, 0x7dd3fc, 0, 0, 0.48, { rz: Math.PI / 4 });
}


// ---------------- 效能：同一剛性部位內的靜態方塊合併成頂點著色網格 ----------------
// 每個方塊歸屬到最近的「會動祖先」（手臂／腿／頭／身體／披風各段／背包／翅膀各節／光環…），
// 同一部位內：受光方塊合併成 1 個 MeshLambertMaterial 網格、發光方塊合併成 1 個不透明 MeshBasicMaterial 網格。
// 只有主要部位（身體、頭、四肢、背包、披風第一段、翅膀根）投影，其餘不投影。
const MERGE_LIT_MAT = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true });
const SHADOW_OWNERS = new Set(['armL', 'armR', 'legL', 'legR', 'bodySlot', 'headSlot', 'pack', 'cape0', 'wingRoot']);
const _mRel = new THREE.Matrix4(), _mInv = new THREE.Matrix4(), _mNm = new THREE.Matrix3(), _mV = new THREE.Vector3(), _mC = new THREE.Color();

function isUnitBox(o) {
  return o.isMesh && o.geometry && o.geometry.type === 'BoxGeometry' && !Array.isArray(o.material) && o.material && !o.material.transparent && o.children.length === 0;
}

export function mergeRigVoxels(roots, extraArticulated = []) {
  const art = new Set(extraArticulated.filter(Boolean));
  const buckets = new Map(); // owner -> { lit: [], glow: [] }
  for (const root of roots) {
    if (!root) continue;
    root.updateWorldMatrix(true, true);
    const meshes = [];
    root.traverse((o) => { if (o.isMesh) meshes.push(o); });
    for (const c of meshes) {
      if (!isUnitBox(c) || !c.visible) continue;
      if (c.userData.noMerge) continue;
      let owner = c.parent, hidden = false;
      while (owner && !art.has(owner) && owner !== root) { if (!owner.visible) hidden = true; owner = owner.parent; }
      if (!owner || hidden) continue;
      if (!buckets.has(owner)) buckets.set(owner, { lit: [], glow: [] });
      buckets.get(owner)[c.userData.glowPart ? 'glow' : 'lit'].push(c);
    }
  }
  const stats = { merged: 0 };
  for (const [owner, b] of buckets) {
    _mInv.copy(owner.matrixWorld).invert();
    for (const kind of ['lit', 'glow']) {
      const list = b[kind];
      if (!list.length) continue;
      if (list.length === 1 && kind === 'lit') {
        // 單一方塊不值得合併，但仍統一投影規則
        list[0].castShadow = SHADOW_OWNERS.has(owner.userData.mergeRole);
        continue;
      }
      const pos = [], nor = [], col = [], idx = [];
      let vo = 0;
      for (const mesh of list) {
        _mRel.multiplyMatrices(_mInv, mesh.matrixWorld);
        _mNm.getNormalMatrix(_mRel);
        const g = mesh.geometry;
        const p = g.attributes.position, n = g.attributes.normal, ix = g.index;
        _mC.copy(mesh.material.color);
        for (let i = 0; i < p.count; i++) {
          _mV.fromBufferAttribute(p, i).applyMatrix4(_mRel);
          pos.push(_mV.x, _mV.y, _mV.z);
          _mV.fromBufferAttribute(n, i).applyMatrix3(_mNm).normalize();
          nor.push(_mV.x, _mV.y, _mV.z);
          col.push(_mC.r, _mC.g, _mC.b);
        }
        for (let i = 0; i < ix.count; i++) idx.push(ix.getX(i) + vo);
        vo += p.count;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.setIndex(idx);
      geo.computeBoundingSphere();
      let mat;
      if (kind === 'lit') mat = MERGE_LIT_MAT;
      else { mat = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true }); }
      const merged = new THREE.Mesh(geo, mat);
      merged.userData.outfitPart = true;
      merged.userData.merged = true;
      if (kind === 'glow') { merged.userData.glowMerged = true; merged.castShadow = false; }
      else merged.castShadow = SHADOW_OWNERS.has(owner.userData.mergeRole);
      merged.receiveShadow = false;
      owner.add(merged);
      for (const mesh of list) {
        if (mesh.material && !mesh.material.userData?.shared) mesh.material.dispose?.();
        mesh.parent.remove(mesh);
      }
      stats.merged += list.length;
    }
  }
  return stats;
}


const LIMB_COLORS = {
  commander: { sleeve: 0x1e3a5f, arm: 0x274a78, gauntlet: 0x334155, glove: 0x1f2937, trim: 0xd4a437, pants: 0x1f2a44, knee: 0x334155, boot: 0x273449, bootDark: 0x111827 },
  warden: { sleeve: 0x3f6b3a, arm: 0x6b4423, gauntlet: 0x5a3a1e, glove: 0x4a2f1b, trim: 0x86efac, pants: 0x3b4a2a, knee: 0x6b4423, boot: 0x5a3a1e, bootDark: 0x3b2a1a },
  engineer: { sleeve: 0x78716c, arm: 0xb45309, gauntlet: 0x57534e, glove: 0x44403c, trim: 0xfacc15, pants: 0x44403c, knee: 0x78716c, boot: 0x57534e, bootDark: 0x292524 },
  gold_knight: { sleeve: 0xeab308, arm: 0xfacc15, gauntlet: 0xca8a04, glove: 0x7c2d12, trim: 0xfef08a, pants: 0xa16207, knee: 0xfacc15, boot: 0xca8a04, bootDark: 0x713f12 },
  shadow_ninja: { sleeve: 0x18181f, arm: 0x202028, gauntlet: 0x27272f, glove: 0x15151c, trim: 0xbe123c, pants: 0x15151c, knee: 0x27272f, boot: 0x1f1f28, bootDark: 0x0f0f15 },
  cyber_neon: { sleeve: 0x1e1b4b, arm: 0x2e1065, gauntlet: 0x17143a, glove: 0x0f0f1a, trim: 0x22d3ee, pants: 0x17143a, knee: 0x2e1065, boot: 0x1e1b4b, bootDark: 0x0f0f1a },
  flame_mage: { sleeve: 0x7f1d1d, arm: 0x6b1414, gauntlet: 0x5a1010, glove: 0x450a0a, trim: 0xfb923c, pants: 0x450a0a, knee: 0x7f1d1d, boot: 0x5a1010, bootDark: 0x2a0606 },
  frost_lord: { sleeve: 0x0c4a6e, arm: 0x0369a1, gauntlet: 0x075985, glove: 0x082f49, trim: 0xbae6fd, pants: 0x082f49, knee: 0x0c4a6e, boot: 0x075985, bootDark: 0x082f49 },
  royal_mecha: { sleeve: 0xf1f5f9, arm: 0xe2e8f0, gauntlet: 0xcbd5e1, glove: 0x94a3b8, trim: 0xfacc15, pants: 0xcbd5e1, knee: 0xf1f5f9, boot: 0xe2e8f0, bootDark: 0x64748b },
  abyss_dragon: { sleeve: 0x271338, arm: 0x1e102b, gauntlet: 0x3b0764, glove: 0x140b1c, trim: 0xc084fc, pants: 0x1c1026, knee: 0x3b0764, boot: 0x271338, bootDark: 0x140b1c },
  celestial_seraph: { sleeve: 0xf8fafc, arm: 0xf1f5f9, gauntlet: 0xfde047, glove: 0xfacc15, trim: 0xfacc15, pants: 0xe2e8f0, knee: 0xfde047, boot: 0xf8fafc, bootDark: 0xfacc15 },
};
function limbColorsFor(skin, ap) {
  if (skin !== 'default') return LIMB_COLORS[skin] || LIMB_COLORS.commander;
  const shirt = hexOf(ap && ap.shirtColor, 0x4f81d9);
  const pants = hexOf(ap && ap.pantsColor, 0x34495e);
  return {
    sleeve: shirt, arm: tint(shirt, 0.86), gauntlet: 0x6b4423, glove: tint(SKIN, 0.95), trim: 0xd4a437,
    pants, knee: tint(pants, 1.2), boot: 0x5a3a1e, bootDark: 0x3b2a1a,
  };
}

export const SKIN_RIG_IDS = ['default', 'engineer', 'warden', 'commander', 'gold_knight', 'shadow_ninja', 'cyber_neon', 'flame_mage', 'frost_lord', 'royal_mecha', 'abyss_dragon', 'celestial_seraph'];
export const validSkinRig = (s) => (SKIN_RIG_IDS.includes(s) ? s : 'default');

const HEADS = { commander: headCommander, warden: headWarden, engineer: headEngineer, gold_knight: headGold, shadow_ninja: headNinja, cyber_neon: headCyber, flame_mage: headFlame, frost_lord: headFrost, royal_mecha: headMecha, abyss_dragon: headDragon, celestial_seraph: headSeraph };
const BODIES = { commander: bodyCommander, warden: bodyWarden, engineer: bodyEngineer, gold_knight: bodyGold, shadow_ninja: bodyNinja, cyber_neon: bodyCyber, flame_mage: bodyFlame, frost_lord: bodyFrost, royal_mecha: bodyMecha, abyss_dragon: bodyDragon, celestial_seraph: bodySeraph };
const BACKS = { commander: capeCommander, warden: packWarden, engineer: packEngineer, default: backDefault, gold_knight: backGold, shadow_ninja: backNinja, cyber_neon: backCyber, flame_mage: backFlame, frost_lord: backFrost, royal_mecha: backMecha, abyss_dragon: backDragon, celestial_seraph: backSeraph };
const WEAPONS = { commander: weaponCommander, warden: weaponWarden, engineer: weaponEngineer, default: weaponDefault, gold_knight: weaponGold, shadow_ninja: weaponNinja, cyber_neon: weaponCyber, flame_mage: weaponFlame, frost_lord: weaponFrost, royal_mecha: weaponMecha, abyss_dragon: weaponDragon, celestial_seraph: weaponSeraph };

function appearanceKeyOf(skin, ap) {
  if (skin !== 'default' || !ap) return '';
  return [ap.shirtColor, ap.pantsColor, ap.skinTone].join('|');
}

// 第二參數現在是 skinId（12 款統一造型）；舊的 outfit 參數若傳入 commander/warden/engineer 仍相容
export function buildOutfitRig(p, skinId, appearance) {
  const skin = validSkinRig(skinId);
  const P = p.parts;
  const ap = appearance || p.appearance || null;
  if (p.outfitRig) {
    for (const k of Object.keys(p.outfitRig.groups)) { const g = p.outfitRig.groups[k]; if (g && g.parent) { g.parent.remove(g); disposeRig(g); } }
    p.outfitRig = null;
  }
  // 隱藏舊版基礎方塊（身體、頭、四肢第一個子物件）
  if (P.body) P.body.visible = false;
  if (P.headCube) P.headCube.visible = false;
  for (const k of ['armL', 'armR', 'legL', 'legR']) { const c = P[k] && P[k].children.find((o) => o.isMesh && !o.userData.outfitPart); if (c) c.visible = false; }

  const groups = {};
  const limbs = buildLimbs(p, limbColorsFor(skin, ap));
  Object.assign(groups, limbs);
  for (const k of ['armL', 'armR', 'legL', 'legR']) limbs[k].userData.outfitPart = true;

  const headSlot = new THREE.Group(); headSlot.name = 'headSlot';
  if (skin === 'default') headDefault(headSlot, hexOf(ap && ap.skinTone, SKIN));
  else HEADS[skin](headSlot);
  P.head.add(headSlot); groups.headSlot = headSlot;

  const upper = new THREE.Group(); upper.name = 'upperBody';
  const bodySlot = new THREE.Group(); bodySlot.name = 'bodySlot';
  if (skin === 'default') bodyDefault(bodySlot, hexOf(ap && ap.shirtColor, 0x4f81d9));
  else BODIES[skin](bodySlot);
  upper.add(bodySlot);
  p.group.add(upper); groups.upper = upper; groups.bodySlot = bodySlot;

  const backSlot = new THREE.Group(); backSlot.name = 'backSlot';
  backSlot.position.set(0, 1.38, -0.22);
  BACKS[skin](backSlot);
  upper.add(backSlot); groups.backSlot = backSlot;

  const weaponSlot = new THREE.Group(); weaponSlot.name = 'weaponSlot';
  weaponSlot.position.set(0.15, -0.6, 0.0);
  weaponSlot.rotation.x = Math.PI / 2; // 副武器直立握在右手外側（長軸沿手臂）
  WEAPONS[skin](weaponSlot);
  P.armR.add(weaponSlot); groups.weaponSlot = weaponSlot;

  for (const k of Object.keys(groups)) groups[k].traverse((o) => { if (o.isMesh) o.userData.outfitPart = true; });

  // ---- 標記會動的部位，然後合併 ----
  const art = [];
  const role = (o, r) => { if (!o) return; o.userData.articulated = true; o.userData.mergeRole = r; art.push(o); };
  role(limbs.armL, 'armL'); role(limbs.armR, 'armR'); role(limbs.legL, 'legL'); role(limbs.legR, 'legR');
  role(headSlot, 'headSlot'); role(bodySlot, 'bodySlot'); role(weaponSlot, 'weaponSlot');
  role(backSlot, 'backSlot');
  const segs = backSlot.userData.capeSegs;
  if (segs) for (let i = 0; i < segs.length; i++) role(segs[i], i === 0 ? 'cape0' : 'capeN');
  if (backSlot.userData.pack) role(backSlot.userData.pack, 'pack');
  const anims = [];
  backSlot.traverse((o) => { if (o.userData && o.userData.anim) { role(o, o.userData.anim === 'flap' ? 'wingRoot' : 'anim'); anims.push(o); } });
  headSlot.traverse((o) => { if (o.userData && o.userData.anim) { role(o, 'anim'); anims.push(o); } });
  // 探險家的髮型／表情／頭飾（avatar-models 建的 headCustomGroup）也一起合併進頭部
  const extraRoots = [];
  if (skin === 'default' && p.headCustomGroup) {
    p.headCustomGroup.traverse((o) => { if (o.userData && o.userData.animKind) { o.userData.articulated = true; o.userData.mergeRole = 'anim'; art.push(o); } });
    extraRoots.push(p.headCustomGroup);
  }
  mergeRigVoxels([limbs.armL, limbs.armR, limbs.legL, limbs.legR, headSlot, bodySlot, backSlot, weaponSlot, ...extraRoots], art);

  const cores = [];
  for (const k of Object.keys(groups)) groups[k].traverse((o) => { if (o.userData && (o.userData.coreGlow || o.userData.glowMerged)) cores.push(o); });
  p.outfitRig = { outfit: skin, skin, groups, cores, anims, t: Math.random() * 6, pulse: 0, lastSwing: 0, speed: 0, cape: 0, apKey: appearanceKeyOf(skin, ap) };
  p.outfit = skin;
  return p.outfitRig;
}


// 觸發動作發光（蓋塔／技能／攻擊）
export function pulseOutfit(p, amount = 1) {
  if (p && p.outfitRig) p.outfitRig.pulse = Math.max(p.outfitRig.pulse, amount);
}

// 每幀動畫：呼吸、核心脈動、披風／背包擺動、神話翅膀拍動、光環／王冠旋轉（不產生任何暫存物件）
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

  const pulseGlow = r.pulse * 0.5;
  const base = 0.86 + Math.sin(timeSec * 3.0 + r.t) * 0.14 + pulseGlow;
  const k = base > 1.25 ? 1.25 : base;
  for (let i = 0; i < r.cores.length; i++) {
    const m = r.cores[i];
    if (m.userData.glowMerged) m.material.color.setScalar(k);
    else if (m.material.emissiveIntensity !== undefined) m.material.emissiveIntensity = m.userData.baseEi * base + r.pulse * 1.6;
  }

  // 額外動態部位：翅膀拍動、光環／王冠漂浮旋轉、符文環旋轉
  const anims = r.anims;
  for (let i = 0; i < anims.length; i++) {
    const o = anims[i];
    const u = o.userData;
    const kind = u.anim;
    if (kind === 'flap') {
      o.rotation.y = u.baseRy + u.side * Math.sin(timeSec * 2.6 + r.t) * u.amp;
      o.rotation.z = u.side * Math.sin(timeSec * 2.6 + r.t) * u.amp * 0.35;
    } else if (kind === 'flapTip') {
      o.rotation.y = u.side * Math.sin(timeSec * 2.6 + r.t - 0.7) * u.amp;
    } else if (kind === 'floatSpin') {
      o.position.y = u.baseY + Math.sin(timeSec * 2.4 + r.t) * 0.035;
      o.rotation.y += dt * 1.2;
    } else if (kind === 'spinZ') {
      o.rotation.z += dt * 0.9;
    } else if (kind === 'wingSway') {
      o.rotation.z = u.baseRz + u.side * Math.sin(timeSec * 2.2 + r.t) * 0.05;
    }
  }

  // 披風連鎖擺動
  // 角色面向 +Z、背後是 -Z；向下垂的布片 rotation.x 為「正」時下擺往 -Z（身體外側）飄。
  // 每一段的角度都夾在「最小外傾角」以上，擺動只會在外側起伏，永遠不會往內擺回身體。
  const segs = G.backSlot.userData.capeSegs;
  if (segs) {
    const run = r.speed;
    const short = r.outfit === 'warden' || !!G.backSlot.userData.capeShort;
    const tt = timeSec + r.t;
    for (let i = 0; i < segs.length; i++) {
      const s = segs[i];
      const f = moving ? 1 : 0;
      const w1 = Math.sin(tt * (2.3 + f * 5.2) - i * 0.95);
      const w2 = Math.sin(tt * (3.7 + f * 7.9) - i * 1.45 + 1.3);
      const w3 = Math.sin(tt * (1.3 + f * 2.6) - i * 0.55 + 2.1);
      const wave = (w1 * 0.5 + w2 * 0.32 + w3 * 0.18) * 0.5 + 0.5; // 0..1
      let minA, amp;
      if (i === 0) {
        minA = (short ? 0.14 : 0.12) + run * (short ? 0.30 : 0.62);
        amp = 0.05 + run * (short ? 0.10 : 0.14);
      } else {
        minA = 0.06 + run * (short ? 0.10 : 0.16);
        amp = 0.06 + run * 0.12;
      }
      s.rotation.x = minA + amp * wave;
      s.rotation.z = Math.sin(tt * 1.7 + i) * 0.03 * (1 - run * 0.5);
    }
  }
  const pk = G.backSlot.userData.pack;
  if (pk) {
    // 背包晃動同樣只往外（+rotation.x 讓下緣往 -Z），不會往內壓進背部
    pk.rotation.x = r.speed * 0.12 + (moving ? (Math.sin((p.anim || 0) * 2) * 0.5 + 0.5) * 0.05 : (Math.sin(timeSec * 2.2 + r.t) * 0.5 + 0.5) * 0.012);
    const by = pk.userData.baseY !== undefined ? pk.userData.baseY : (r.outfit === 'warden' ? -0.2 : -0.12);
    pk.position.y = by + (moving ? Math.abs(Math.sin(p.anim || 0)) * 0.025 : 0);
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
  else if (p.equippedWeaponInfo && (p.equippedWeaponInfo.appearanceKey || p.equippedWeaponInfo.weaponKey) === 'dragon_shield') kind = 'shield';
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
  if (ws && w > 0 && p.outfitRig && (p.outfitRig.outfit !== 'commander')) ws.rotation.x = Math.PI / 2 - e * 0.3;
  return true;
}
