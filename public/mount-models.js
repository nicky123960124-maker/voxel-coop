// 🐎 坐騎 3D 體素模型（T-77 重製）：既有 4 隻全面重製外型 ＋ 新增 3 隻主題坐騎
// 對外 API：window.MountModels.buildMount(mountId) / animateMount(mount, dt, moving) / MOUNT_IDS
// 座標系：坐騎前方為 +Z；騎手（玩家）腳底在 avatar 座標 y=0，坐騎 group 掛在 y=-0.35，
// 因此鞍座頂面約在坐騎座標 y≈0.33，讓騎手自然站／坐在鞍上而不穿模。
import * as THREE from 'three';

const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cone4: new THREE.ConeGeometry(0.5, 1, 4),
  cone6: new THREE.ConeGeometry(0.5, 1, 6),
  cyl8: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
  octa: new THREE.OctahedronGeometry(0.5, 0),
  torus: new THREE.TorusGeometry(0.5, 0.06, 6, 24),
  sphere: new THREE.SphereGeometry(0.5, 10, 8),
};
const MATS = new Map();
function mat(color, emissive = 0, ei = 0) {
  const key = color + '|' + emissive + '|' + ei;
  let m = MATS.get(key);
  if (!m) {
    m = new THREE.MeshLambertMaterial({ color, emissive, emissiveIntensity: ei });
    m.userData.shared = true;
    MATS.set(key, m);
  }
  return m;
}
function glowMat(color, opacity = 1) {
  const key = 'g|' + color + '|' + opacity;
  let m = MATS.get(key);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, side: THREE.DoubleSide });
    m.userData.shared = true;
    MATS.set(key, m);
  }
  return m;
}
// 一般光照方塊
function bx(p, w, h, d, color, x, y, z, em = 0, ei = 0) {
  const m = new THREE.Mesh(GEO.box, mat(color, em, ei));
  m.scale.set(w, h, d); m.position.set(x, y, z); m.castShadow = true;
  p.add(m); return m;
}
// 自發光方塊（能量、火焰、光芒）
function gb(p, w, h, d, color, x, y, z, opacity = 1) {
  const m = new THREE.Mesh(GEO.box, glowMat(color, opacity));
  m.scale.set(w, h, d); m.position.set(x, y, z);
  p.add(m); return m;
}
function shape(p, geo, color, x, y, z, sx, sy, sz, em = 0, ei = 0, isGlow = false, opacity = 1) {
  const m = new THREE.Mesh(geo, isGlow ? glowMat(color, opacity) : mat(color, em, ei));
  m.scale.set(sx, sy, sz); m.position.set(x, y, z);
  if (!isGlow) m.castShadow = true;
  p.add(m); return m;
}
// 尖刺／角：預設朝 +Y
function spike(p, color, x, y, z, r, h, opts = {}) {
  const m = shape(p, opts.six ? GEO.cone6 : GEO.cone4, color, x, y, z, r * 2, h, r * 2, opts.em || 0, opts.ei || 0, !!opts.glow, opts.opacity ?? 1);
  if (opts.rx) m.rotation.x = opts.rx;
  if (opts.ry) m.rotation.y = opts.ry;
  if (opts.rz) m.rotation.z = opts.rz;
  return m;
}
function grp(p, x = 0, y = 0, z = 0) { const g = new THREE.Group(); g.position.set(x, y, z); p.add(g); return g; }
function ring(p, color, x, y, z, radius, tube = 0.06, opacity = 0.85, rx = Math.PI / 2) {
  const m = new THREE.Mesh(GEO.torus, glowMat(color, opacity));
  m.scale.setScalar(radius * 2);
  m.rotation.x = rx; m.position.set(x, y, z);
  p.add(m); return m;
}

// 鞍座：皮革座墊＋金色鞍橋＋兩側垂下的鞍墊，頂面在 y≈0.33
function saddle(g, o = {}) {
  const leather = o.leather ?? 0x7c3f12, trim = o.trim ?? 0xf2c230, pad = o.pad ?? 0xb45309;
  const top = o.top ?? 0.33;
  bx(g, 0.62, 0.08, 0.66, pad, 0, top - 0.04, o.z ?? -0.05);
  bx(g, 0.5, 0.05, 0.5, leather, 0, top - 0.0 + 0.0, o.z ?? -0.05);
  bx(g, 0.12, 0.14, 0.1, trim, 0, top + 0.05, (o.z ?? -0.05) + 0.3);   // 前鞍橋
  bx(g, 0.5, 0.14, 0.08, trim, 0, top + 0.05, (o.z ?? -0.05) - 0.32);   // 後鞍橋
  for (const s of [-1, 1]) {
    bx(g, 0.05, 0.3, 0.44, leather, s * 0.4, top - 0.2, o.z ?? -0.05);   // 側鞍墊
    bx(g, 0.06, 0.05, 0.05, trim, s * 0.43, top - 0.38, (o.z ?? -0.05)); // 馬鐙
  }
}

// ---------- 共用：分層羽翼（side=-1 左、+1 右），回傳翼尖 pivot ----------
function featherWing(parent, side, colors, opts = {}) {
  const [c1, c2, c3] = colors;
  const root = grp(parent, side * 0.34, opts.y ?? 0.16, opts.z ?? 0.05);
  root.rotation.z = side * 0.18; root.rotation.y = side * -0.12;
  const span = opts.span ?? 1;
  // 翼臂
  bx(root, 0.7 * span, 0.12, 0.22, c1, side * 0.35 * span, 0.02, 0.2);
  // 三層羽毛
  bx(root, 0.95 * span, 0.07, 0.78, c1, side * 0.5 * span, -0.02, -0.08);
  for (let i = 0; i < 4; i++) { const f = bx(root, 0.2, 0.05, 0.34, i % 2 ? c2 : c1, side * (0.18 + i * 0.22) * span, -0.03, -0.6); f.rotation.y = side * 0.12; }
  bx(root, 0.95 * span, 0.05, 0.1, c3, side * 0.5 * span, 0.03, 0.3);   // 前緣亮羽
  const mid = grp(root, side * 0.95 * span, 0, 0);
  bx(mid, 0.75 * span, 0.06, 0.66, c2, side * 0.37 * span, 0, -0.12);
  for (let i = 0; i < 4; i++) {
    const f = bx(mid, 0.5 * span, 0.05, 0.13, i % 2 ? c3 : c2, side * (0.55 * span + i * 0.07), -0.01, -0.38 - i * 0.1);
    f.rotation.y = side * (0.25 + i * 0.08);
  }
  const tip = grp(mid, side * 0.72 * span, 0, -0.05);
  for (let i = 0; i < 3; i++) {
    const f = bx(tip, 0.62 * span, 0.045, 0.11, i === 1 ? c3 : c2, side * 0.3 * span, 0, 0.08 - i * 0.16);
    f.rotation.y = side * (-0.15 + i * 0.2);
  }
  return { root, mid, tip };
}

// ======================================================================
// 🦅 蒼穹飛鳥：皇家天藍巨鷹——白色頭羽、金色喙、層層羽翼、扇形尾羽、皮革鞍
// ======================================================================
function buildSkyBird(g, a) {
  const BLUE = 0x1d6fd1, LBLUE = 0x3b9bf0, SKY = 0x9fd8ff, WHITE = 0xf8fafc, GOLD = 0xf5b921;
  // 身體：胸腹分層
  bx(g, 0.66, 0.46, 1.1, BLUE, 0, 0, 0);
  bx(g, 0.56, 0.3, 0.8, WHITE, 0, -0.14, 0.08);          // 白色腹部
  bx(g, 0.7, 0.12, 0.5, LBLUE, 0, 0.2, 0.25);            // 背部羽
  for (const s of [-1, 1]) bx(g, 0.06, 0.26, 0.7, LBLUE, s * 0.34, 0.02, -0.05);
  // 頸與頭
  bx(g, 0.42, 0.42, 0.36, WHITE, 0, 0.3, 0.55);
  bx(g, 0.46, 0.42, 0.46, WHITE, 0, 0.5, 0.74);
  for (let i = 0; i < 3; i++) { const c = bx(g, 0.1, 0.08, 0.26, SKY, 0, 0.74, 0.66 - i * 0.04); c.rotation.x = -0.5 - i * 0.2; } // 頭冠羽
  // 金色勾喙
  bx(g, 0.18, 0.14, 0.26, GOLD, 0, 0.46, 1.04);
  const hook = spike(g, GOLD, 0, 0.38, 1.16, 0.08, 0.18, { rx: Math.PI });
  // 銳利眼神
  for (const s of [-1, 1]) {
    bx(g, 0.05, 0.09, 0.1, 0x0f172a, s * 0.235, 0.54, 0.86);
    gb(g, 0.03, 0.03, 0.03, 0xfde047, s * 0.26, 0.56, 0.89);
    bx(g, 0.06, 0.05, 0.2, 0x1e3a8a, s * 0.22, 0.64, 0.86);  // 眉羽
  }
  // 收起的金色利爪
  for (const s of [-1, 1]) {
    bx(g, 0.12, 0.22, 0.14, GOLD, s * 0.2, -0.3, 0.12);
    for (let k = -1; k <= 1; k++) bx(g, 0.04, 0.05, 0.2, 0xfde68a, s * 0.2 + k * 0.045, -0.42, 0.22);
  }
  // 扇形尾羽（可擺動）
  const tail = grp(g, 0, 0.04, -0.55);
  for (let i = -2; i <= 2; i++) {
    const f = bx(tail, 0.16, 0.05, 0.8 - Math.abs(i) * 0.1, Math.abs(i) === 2 ? SKY : i === 0 ? WHITE : LBLUE, i * 0.15, 0, -0.4 + Math.abs(i) * 0.05);
    f.rotation.y = -i * 0.16;
  }
  a.tails.push({ obj: tail, axis: 'y', amp: 0.12, speed: 0.5 });
  // 層層羽翼
  for (const s of [-1, 1]) {
    const w = featherWing(g, s, [LBLUE, SKY, WHITE], { span: 1.05, y: 0.14 });
    a.wings.push({ ...w, side: s, amp: 0.55 });
  }
  // 鞍座＋藍金鞍毯
  bx(g, 0.74, 0.05, 0.8, 0x1e40af, 0, 0.25, -0.05);
  saddle(g, { leather: 0x6b3410, trim: GOLD, pad: 0x2563eb });
  // 身邊環繞的微風光點
  const orbit = grp(g, 0, 0.1, 0);
  for (let i = 0; i < 3; i++) { const an = i * Math.PI * 2 / 3; gb(orbit, 0.07, 0.07, 0.07, 0xbae6fd, Math.cos(an) * 0.95, Math.sin(an * 2) * 0.1, Math.sin(an) * 0.95, 0.8); }
  a.spins.push({ obj: orbit, speed: 1.2 });
}

// ======================================================================
// 🐉 冰霜幼龍：冰藍鱗甲巨龍——分節長頸、彎角、背脊冰晶、骨指冰膜翼、冰刃尾
// ======================================================================
function buildFrostDragon(g, a) {
  const DARK = 0x075985, BODY = 0x0284c7, MID = 0x0ea5e9, LIGHT = 0x7dd3fc, ICE = 0xe0f2fe, GLOW = 0x67e8f9;
  // 身體與腹部鱗片
  bx(g, 0.74, 0.52, 1.3, BODY, 0, 0, -0.05);
  bx(g, 0.6, 0.14, 1.1, LIGHT, 0, -0.24, -0.05);
  for (let i = 0; i < 4; i++) bx(g, 0.62, 0.03, 0.06, ICE, 0, -0.31, 0.35 - i * 0.26);
  // 背脊冰晶
  for (let i = 0; i < 5; i++) spike(g, ICE, 0, 0.34, 0.45 - i * 0.25, 0.07, 0.26 - i * 0.02, { glow: true, opacity: 0.9 });
  // 分節頸部往上前方延伸
  const neck = grp(g, 0, 0.18, 0.55);
  neck.rotation.x = -0.55;
  bx(neck, 0.46, 0.44, 0.5, BODY, 0, 0.2, 0.12);
  bx(neck, 0.4, 0.4, 0.42, MID, 0, 0.56, 0.16);
  spike(neck, ICE, 0, 0.42, -0.12, 0.06, 0.22, { rx: -0.6 });
  spike(neck, ICE, 0, 0.78, -0.06, 0.05, 0.2, { rx: -0.6 });
  // 龍頭
  const head = grp(neck, 0, 0.86, 0.26);
  head.rotation.x = 0.55;
  bx(head, 0.5, 0.4, 0.56, MID, 0, 0, 0.1);
  bx(head, 0.36, 0.24, 0.42, LIGHT, 0, -0.08, 0.52);        // 口鼻
  bx(head, 0.32, 0.06, 0.36, ICE, 0, -0.2, 0.5);            // 下顎
  for (const s of [-1, 1]) {
    bx(head, 0.05, 0.05, 0.05, 0x0c4a6e, s * 0.1, -0.02, 0.72);    // 鼻孔
    gb(head, 0.09, 0.08, 0.05, GLOW, s * 0.25, 0.08, 0.3);          // 發光龍眼
    bx(head, 0.1, 0.08, 0.22, DARK, s * 0.24, 0.18, 0.28);         // 眉骨
    // 向後彎的冰角
    const h1 = spike(head, ICE, s * 0.18, 0.32, -0.2, 0.09, 0.78, { rx: -0.9 });
    h1.rotation.z = s * -0.25;
    spike(head, LIGHT, s * 0.26, 0.08, -0.22, 0.05, 0.3, { rx: -1.3 });
    // 臉頰冰刺
    spike(head, ICE, s * 0.28, -0.06, 0.0, 0.04, 0.2, { rz: s * Math.PI / 2 });
  }
  // 四隻帶爪的龍腳
  for (const s of [-1, 1]) for (const zz of [0.38, -0.48]) {
    const leg = grp(g, s * 0.36, -0.2, zz);
    bx(leg, 0.18, 0.34, 0.22, DARK, 0, -0.14, 0);
    bx(leg, 0.22, 0.08, 0.3, MID, 0, -0.32, 0.05);
    for (let k = -1; k <= 1; k++) spike(leg, ICE, k * 0.07, -0.34, 0.22, 0.025, 0.12, { rx: Math.PI / 2 });
    a.legs.push({ obj: leg, phase: (s > 0 ? 0 : Math.PI) + (zz > 0 ? 0 : Math.PI), amp: 0.35 });
  }
  // 分節尾巴＋冰刃尾尖（左右擺動）
  const tail = grp(g, 0, 0.02, -0.68);
  bx(tail, 0.34, 0.3, 0.55, BODY, 0, 0, -0.26);
  const tail2 = grp(tail, 0, 0.02, -0.52);
  bx(tail2, 0.24, 0.22, 0.5, MID, 0, 0, -0.24);
  spike(tail, ICE, 0, 0.2, -0.3, 0.05, 0.18);
  const blade = shape(tail2, GEO.octa, ICE, 0, 0.02, -0.62, 0.22, 0.1, 0.5, 0, 0, true, 0.95);
  a.tails.push({ obj: tail, axis: 'y', amp: 0.25, speed: 0.7 });
  a.tails.push({ obj: tail2, axis: 'y', amp: 0.35, speed: 0.7, offset: 0.8 });
  // 骨指冰膜翼（上揚蝙蝠翼）
  for (const sd of [-1, 1]) {
    const w = batWing(g, sd, DARK, LIGHT, ICE, { span: 1.0, opacity: 0.8 });
    a.wings.push({ ...w, side: sd, amp: 0.32 });
  }
  // 冰晶鞍座
  bx(g, 0.7, 0.05, 0.72, DARK, 0, 0.25, -0.08);
  saddle(g, { leather: 0x0c4a6e, trim: 0xbae6fd, pad: 0x0369a1, z: -0.08 });
  for (const s of [-1, 1]) spike(g, GLOW, s * 0.36, 0.42, -0.42, 0.05, 0.22, { glow: true, rz: s * -0.3 });
  // 環繞飄浮的冰晶
  const orbit = grp(g, 0, 0.2, -0.1);
  for (let i = 0; i < 4; i++) { const an = i * Math.PI / 2; shape(orbit, GEO.octa, GLOW, Math.cos(an) * 1.05, (i % 2) * 0.3 - 0.1, Math.sin(an) * 1.05, 0.12, 0.26, 0.12, 0, 0, true, 0.9); }
  a.spins.push({ obj: orbit, speed: -0.9 });
}

// ======================================================================
// 🚀 噴射飛行器：流線戰鬥機——尖鼻、駕駛艙罩、後掠翼、雙渦輪噴射引擎、尾焰
// ======================================================================
function buildMechJet(g, a) {
  const DARK = 0x1f2937, HULL = 0x64748b, LIGHT = 0xcbd5e1, BLUE = 0x0ea5e9, CYAN = 0x22d3ee, ORANGE = 0xf97316, RED = 0xdc2626;
  // 機身
  bx(g, 0.72, 0.34, 1.5, HULL, 0, 0.02, -0.05);
  bx(g, 0.56, 0.16, 1.3, LIGHT, 0, 0.24, -0.1);
  bx(g, 0.5, 0.1, 1.4, DARK, 0, -0.18, -0.05);
  // 尖鼻
  const nose = spike(g, RED, 0, 0.04, 1.0, 0.3, 0.7, { rx: Math.PI / 2, six: true });
  bx(g, 0.3, 0.2, 0.3, HULL, 0, 0.04, 0.72);
  // 駕駛艙罩（發光青色）
  bx(g, 0.42, 0.12, 0.5, 0x082f49, 0, 0.3, 0.42);
  gb(g, 0.36, 0.08, 0.42, CYAN, 0, 0.33, 0.42, 0.6);
  // 機身塗裝線與編號燈
  for (const sd of [-1, 1]) { gb(g, 0.03, 0.05, 1.0, CYAN, sd * 0.365, 0.06, -0.05); bx(g, 0.04, 0.12, 0.3, RED, sd * 0.37, -0.04, 0.3); }
  bx(g, 0.2, 0.04, 0.2, 0xfacc15, 0, 0.33, -0.02);
  // 座椅（騎手站在座艙後方平台上，平台頂 ≈0.33）
  bx(g, 0.66, 0.06, 0.7, DARK, 0, 0.3, -0.25);
  bx(g, 0.56, 0.04, 0.6, 0x334155, 0, 0.33 - 0.0, -0.25);
  bx(g, 0.5, 0.36, 0.08, DARK, 0, 0.5, -0.62);             // 椅背
  bx(g, 0.3, 0.12, 0.06, RED, 0, 0.58, -0.66);
  for (const s of [-1, 1]) bx(g, 0.06, 0.1, 0.6, LIGHT, s * 0.36, 0.37, -0.25); // 側護欄
  // 後掠主翼＋翼尖小翼＋武器掛架
  for (const s of [-1, 1]) {
    const wing = bx(g, 1.25, 0.07, 0.62, HULL, s * 0.92, 0.0, -0.2);
    wing.rotation.y = s * 0.35;
    const edge = bx(g, 1.2, 0.04, 0.08, RED, s * 0.92, 0.02, 0.1);
    edge.rotation.y = s * 0.35;
    bx(g, 0.06, 0.26, 0.4, BLUE, s * 1.52, 0.1, -0.42);      // 翼尖小翼
    gb(g, 0.07, 0.07, 0.07, s < 0 ? 0xef4444 : 0x22c55e, s * 1.52, 0.26, -0.42); // 航行燈
    bx(g, 0.12, 0.12, 0.6, DARK, s * 0.8, -0.1, -0.2);       // 飛彈掛架
    spike(g, LIGHT, s * 0.8, -0.1, 0.18, 0.05, 0.2, { rx: Math.PI / 2 });
    // 雙渦輪引擎
    const eng = grp(g, s * 0.5, 0.06, -0.55);
    shape(eng, GEO.cyl8, DARK, 0, 0, 0, 0.42, 0.95, 0.42).rotation.x = Math.PI / 2;
    shape(eng, GEO.cyl8, LIGHT, 0, 0, 0.42, 0.46, 0.1, 0.46).rotation.x = Math.PI / 2;
    gb(eng, 0.3, 0.06, 0.7, CYAN, 0, 0.2, 0, 0.9);           // 引擎能量條
    shape(eng, GEO.cyl8, 0x0f172a, 0, 0, -0.5, 0.36, 0.08, 0.36).rotation.x = Math.PI / 2;
    gb(eng, 0.26, 0.26, 0.05, 0xfb923c, 0, 0, -0.54);
    // 尾焰：外焰橘、內焰藍白
    const outer = spike(eng, ORANGE, 0, 0, -0.95, 0.17, 0.85, { rx: -Math.PI / 2, glow: true, opacity: 0.85, six: true });
    const inner = spike(eng, 0xbfdbfe, 0, 0, -0.8, 0.09, 0.5, { rx: -Math.PI / 2, glow: true, six: true });
    a.flames.push({ obj: outer, base: 0.85 }, { obj: inner, base: 0.5 });
    // 雙垂直尾翼
    const fin = bx(g, 0.06, 0.5, 0.42, RED, s * 0.3, 0.5, -0.78);
    fin.rotation.z = s * -0.2;
    bx(g, 0.07, 0.2, 0.12, LIGHT, s * 0.36, 0.66, -0.86);
  }
  // 機腹能量光
  gb(g, 0.2, 0.03, 0.9, CYAN, 0, -0.24, 0, 0.8);
}

// ======================================================================
// 🔥 烈焰鳳凰：金紅神鳥——三重鳳冠、燃燒羽翼、飄逸長尾羽、火焰光環
// ======================================================================
function buildPhoenix(g, a) {
  const RED = 0xb91c1c, ORANGE = 0xf97316, GOLD = 0xfacc15, YELLOW = 0xfef08a, DEEP = 0x7f1d1d;
  bx(g, 0.7, 0.5, 1.2, RED, 0, 0, 0);
  bx(g, 0.56, 0.26, 0.9, ORANGE, 0, -0.16, 0.06);
  for (let i = 0; i < 3; i++) bx(g, 0.5 - i * 0.08, 0.05, 0.16, GOLD, 0, -0.1 + i * 0.1, 0.5 - i * 0.02); // 胸前金羽
  // 頸與頭
  bx(g, 0.44, 0.46, 0.36, ORANGE, 0, 0.32, 0.56);
  bx(g, 0.46, 0.42, 0.46, ORANGE, 0, 0.56, 0.74);
  bx(g, 0.18, 0.12, 0.3, GOLD, 0, 0.5, 1.06);
  spike(g, GOLD, 0, 0.42, 1.2, 0.07, 0.16, { rx: Math.PI });
  for (const s of [-1, 1]) { gb(g, 0.07, 0.08, 0.05, 0xfff7ed, s * 0.235, 0.6, 0.86); bx(g, 0.06, 0.04, 0.18, DEEP, s * 0.22, 0.7, 0.84); }
  // 三重鳳冠（火焰擺動）
  const crest = grp(g, 0, 0.76, 0.66);
  for (let i = -1; i <= 1; i++) {
    const c = spike(crest, i === 0 ? YELLOW : GOLD, i * 0.12, 0.26, -0.04 * Math.abs(i), 0.07, 0.58 - Math.abs(i) * 0.12, { rx: -0.45, glow: true });
    spike(crest, ORANGE, i * 0.12, 0.36, -0.14 * Math.abs(i) - 0.05, 0.035, 0.2, { rx: -0.7, glow: true, opacity: 0.9 });
  }
  a.flames.push({ obj: crest, base: 1, sway: true });
  // 金色利爪
  for (const s of [-1, 1]) {
    bx(g, 0.12, 0.22, 0.14, GOLD, s * 0.2, -0.32, 0.1);
    for (let k = -1; k <= 1; k++) bx(g, 0.04, 0.05, 0.2, YELLOW, s * 0.2 + k * 0.045, -0.44, 0.2);
  }
  // 飄逸長尾羽：五道，末端火焰
  const tail = grp(g, 0, 0.06, -0.58);
  for (let i = -2; i <= 2; i++) {
    const len = 1.5 - Math.abs(i) * 0.22;
    const seg = grp(tail, i * 0.13, 0, 0);
    seg.rotation.y = -i * 0.14; seg.rotation.x = 0.12 + Math.abs(i) * 0.04;
    bx(seg, 0.1, 0.05, len, i === 0 ? GOLD : Math.abs(i) === 1 ? ORANGE : RED, 0, 0, -len / 2);
    const fl = shape(seg, GEO.octa, Math.abs(i) === 2 ? ORANGE : YELLOW, 0, 0, -len - 0.08, 0.18, 0.18, 0.34, 0, 0, true);
    a.flames.push({ obj: fl, base: 1, pulse: true });
    a.tails.push({ obj: seg, axis: 'x', amp: 0.08, speed: 0.9, offset: i * 0.7 });
  }
  a.tails.push({ obj: tail, axis: 'y', amp: 0.1, speed: 0.6 });
  // 燃燒羽翼：三層，翼緣火焰
  for (const s of [-1, 1]) {
    const w = featherWing(g, s, [ORANGE, GOLD, YELLOW], { span: 1.2, y: 0.16 });
    for (let i = 0; i < 3; i++) {
      const fl = spike(w.mid, i === 1 ? YELLOW : ORANGE, s * (0.25 + i * 0.22), 0.12, -0.42, 0.06, 0.3 + (i % 2) * 0.1, { rx: -0.3, glow: true, opacity: 0.9 });
      a.flames.push({ obj: fl, base: 1, pulse: true });
    }
    a.wings.push({ ...w, side: s, amp: 0.5 });
  }
  // 華麗金鞍
  bx(g, 0.76, 0.05, 0.8, DEEP, 0, 0.25, -0.05);
  saddle(g, { leather: 0x92400e, trim: GOLD, pad: RED });
  gb(g, 0.12, 0.12, 0.04, YELLOW, 0, 0.37, 0.26);
  // 身下火焰光環
  const halo = ring(g, ORANGE, 0, -0.42, 0, 0.85, 0.05, 0.7);
  a.spins.push({ obj: halo, speed: 0.8, axis: 'z' });
}

// ======================================================================
// 🌌 虛空星界龍（新）：深紫星辰巨龍——星河流光、虛空能量翼、漂浮星環與星屑
// ======================================================================
function buildVoidDragon(g, a) {
  const DARK = 0x1e1b4b, BODY = 0x3b0764, MID = 0x6d28d9, LIGHT = 0xa78bfa, PINK = 0xf0abfc, CYAN = 0x22d3ee;
  bx(g, 0.76, 0.54, 1.35, BODY, 0, 0, -0.05);
  bx(g, 0.62, 0.14, 1.15, MID, 0, -0.25, -0.05);
  // 星河流光紋路
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) gb(g, 0.03, 0.06, 0.14, i % 2 ? PINK : CYAN, s * 0.385, 0.04 + (i % 2) * 0.1, 0.4 - i * 0.28);
  // 背部虛空晶刺
  for (let i = 0; i < 5; i++) spike(g, i % 2 ? PINK : LIGHT, 0, 0.36, 0.45 - i * 0.25, 0.07, 0.3 - i * 0.02, { glow: true, opacity: 0.95 });
  // 頸部
  const neck = grp(g, 0, 0.18, 0.56);
  neck.rotation.x = -0.55;
  bx(neck, 0.46, 0.46, 0.5, BODY, 0, 0.2, 0.12);
  bx(neck, 0.4, 0.42, 0.42, MID, 0, 0.58, 0.16);
  gb(neck, 0.08, 0.5, 0.04, PINK, 0, 0.4, 0.38);
  const head = grp(neck, 0, 0.9, 0.26);
  head.rotation.x = 0.55;
  bx(head, 0.52, 0.42, 0.58, MID, 0, 0, 0.1);
  bx(head, 0.36, 0.24, 0.44, LIGHT, 0, -0.08, 0.54);
  bx(head, 0.32, 0.06, 0.38, DARK, 0, -0.2, 0.5);
  for (const s of [-1, 1]) {
    gb(head, 0.1, 0.08, 0.05, CYAN, s * 0.26, 0.08, 0.3);
    bx(head, 0.1, 0.08, 0.24, DARK, s * 0.25, 0.19, 0.28);
    // 新月形向後大角
    const h1 = spike(head, DARK, s * 0.2, 0.3, -0.2, 0.08, 0.62, { rx: -0.8 });
    h1.rotation.z = s * -0.35;
    spike(head, PINK, s * 0.3, 0.56, -0.5, 0.04, 0.22, { rx: -1.2, glow: true });
    spike(head, LIGHT, s * 0.28, -0.04, -0.02, 0.045, 0.24, { rz: s * Math.PI / 2, glow: true });
  }
  // 額頭星辰寶石
  shape(head, GEO.octa, CYAN, 0, 0.24, 0.2, 0.14, 0.2, 0.14, 0, 0, true);
  // 龍腳
  for (const s of [-1, 1]) for (const zz of [0.38, -0.48]) {
    const leg = grp(g, s * 0.37, -0.2, zz);
    bx(leg, 0.18, 0.34, 0.22, DARK, 0, -0.14, 0);
    bx(leg, 0.22, 0.08, 0.3, MID, 0, -0.32, 0.05);
    for (let k = -1; k <= 1; k++) spike(leg, LIGHT, k * 0.07, -0.34, 0.22, 0.025, 0.12, { rx: Math.PI / 2, glow: true });
    a.legs.push({ obj: leg, phase: (s > 0 ? 0 : Math.PI) + (zz > 0 ? 0 : Math.PI), amp: 0.35 });
  }
  // 尾巴＋星形尾端
  const tail = grp(g, 0, 0.02, -0.7);
  bx(tail, 0.34, 0.3, 0.55, BODY, 0, 0, -0.26);
  const tail2 = grp(tail, 0, 0.02, -0.52);
  bx(tail2, 0.24, 0.22, 0.5, MID, 0, 0, -0.24);
  const star = shape(tail2, GEO.octa, PINK, 0, 0.02, -0.66, 0.3, 0.3, 0.5, 0, 0, true);
  a.flames.push({ obj: star, base: 1, pulse: true });
  a.tails.push({ obj: tail, axis: 'y', amp: 0.25, speed: 0.7 });
  a.tails.push({ obj: tail2, axis: 'y', amp: 0.35, speed: 0.7, offset: 0.8 });
  // 虛空能量翼（上揚蝙蝠翼＋星點）
  for (const sd of [-1, 1]) {
    const w = batWing(g, sd, DARK, 0x7c3aed, PINK, { span: 1.08, opacity: 0.8, glowEdge: true, stars: [CYAN, 0xfdf4ff] });
    a.wings.push({ ...w, side: sd, amp: 0.32 });
  }
  // 星界鞍座
  bx(g, 0.72, 0.05, 0.74, DARK, 0, 0.26, -0.08);
  saddle(g, { leather: 0x2e1065, trim: 0xe879f9, pad: 0x4c1d95, z: -0.08 });
  // 漂浮星環（斜向）與環繞星屑
  const halo = ring(g, PINK, 0, 0.05, -0.1, 1.25, 0.04, 0.75, Math.PI / 2 + 0.35);
  a.spins.push({ obj: halo, speed: 0.6, axis: 'z' });
  const orbit = grp(g, 0, 0.3, 0);
  for (let i = 0; i < 6; i++) { const an = i * Math.PI / 3; shape(orbit, GEO.octa, i % 2 ? CYAN : 0xfdf4ff, Math.cos(an) * 1.35, Math.sin(an * 3) * 0.25, Math.sin(an) * 1.35, 0.1, 0.1, 0.1, 0, 0, true); }
  a.spins.push({ obj: orbit, speed: -1.1 });
}

// ======================================================================
// 🐺 雷霆機甲戰狼（新）：鋼鐵装甲機械狼——電光鬃毛、能量爪、背部推進器、奔馳四肢
// ======================================================================
function buildStormWolf(g, a) {
  const STEEL = 0x475569, DARK = 0x1e293b, LIGHT = 0x94a3b8, YEL = 0xfde047, BLUE = 0x38bdf8, WHITE = 0xf8fafc;
  // 軀幹裝甲
  bx(g, 0.7, 0.52, 1.3, STEEL, 0, 0, -0.05);
  bx(g, 0.56, 0.2, 1.0, DARK, 0, -0.22, -0.05);
  for (const s of [-1, 1]) {
    bx(g, 0.08, 0.4, 0.7, LIGHT, s * 0.37, 0.04, 0.1);        // 側裝甲板
    gb(g, 0.03, 0.06, 0.6, BLUE, s * 0.42, 0.06, 0.1);        // 側邊能量線
  }
  bx(g, 0.5, 0.12, 0.5, LIGHT, 0, 0.28, 0.3);                 // 肩甲
  for (const sd of [-1, 1]) {                                  // 肩部重裝甲＋能量核心
    bx(g, 0.22, 0.26, 0.46, STEEL, sd * 0.46, 0.2, 0.36);
    bx(g, 0.24, 0.08, 0.48, LIGHT, sd * 0.47, 0.36, 0.36);
    shape(g, GEO.octa, YEL, sd * 0.58, 0.22, 0.36, 0.1, 0.14, 0.1, 0, 0, true);
    gb(g, 0.72, 0.04, 0.05, BLUE, 0, 0.12, -0.3 + sd * 0.0).visible = sd > 0;  // 背部能量線
  }
  gb(g, 0.06, 0.04, 0.9, BLUE, 0, -0.1, -0.1);
  // 頸部與狼頭
  bx(g, 0.46, 0.44, 0.34, STEEL, 0, 0.26, 0.62);
  const head = grp(g, 0, 0.56, 0.9);
  head.scale.setScalar(1.18);
  bx(head, 0.5, 0.42, 0.5, STEEL, 0, 0, 0);
  bx(head, 0.54, 0.12, 0.36, LIGHT, 0, 0.22, -0.06);          // 頭頂裝甲
  gb(head, 0.08, 0.04, 0.3, BLUE, 0, 0.29, -0.06);
  bx(head, 0.3, 0.24, 0.4, LIGHT, 0, -0.1, 0.4);              // 口鼻
  bx(head, 0.16, 0.1, 0.08, 0x0f172a, 0, -0.04, 0.62);        // 鼻頭
  bx(head, 0.26, 0.06, 0.34, DARK, 0, -0.24, 0.38);           // 下顎
  for (const s of [-1, 1]) {
    bx(head, 0.04, 0.08, 0.04, WHITE, s * 0.09, -0.2, 0.5);   // 獠牙
    gb(head, 0.1, 0.07, 0.05, YEL, s * 0.2, 0.06, 0.25);      // 電光眼
    bx(head, 0.12, 0.06, 0.2, DARK, s * 0.2, 0.16, 0.22);
    // 尖耳
    const ear = spike(head, DARK, s * 0.18, 0.34, -0.08, 0.08, 0.34);
    ear.rotation.z = s * -0.2;
    gb(head, 0.04, 0.16, 0.03, BLUE, s * 0.18, 0.32, -0.03);
  }
  // 電光鬃毛（頸背鋸齒，閃爍）
  for (let i = 0; i < 4; i++) {
    const m = spike(g, i % 2 ? YEL : BLUE, 0, 0.56 - i * 0.03, 0.5 - i * 0.2, 0.07, 0.34 - i * 0.03, { rx: -0.7, glow: true, opacity: 0.95 });
    a.flames.push({ obj: m, base: 1, pulse: true });
  }
  // 機械四肢（奔跑擺動）＋能量爪
  for (const s of [-1, 1]) for (const zz of [0.42, -0.5]) {
    const leg = grp(g, s * 0.3, -0.2, zz);
    bx(leg, 0.2, 0.22, 0.26, LIGHT, 0, -0.06, 0);             // 髖部
    bx(leg, 0.16, 0.34, 0.18, STEEL, 0, -0.3, zz > 0 ? 0.02 : -0.04);
    shape(leg, GEO.cyl8, DARK, 0, -0.2, 0, 0.2, 0.08, 0.2).rotation.z = Math.PI / 2; // 關節
    bx(leg, 0.22, 0.1, 0.32, DARK, 0, -0.5, 0.06);            // 腳掌
    for (let k = -1; k <= 1; k++) gb(leg, 0.04, 0.04, 0.1, YEL, k * 0.07, -0.52, 0.25);
    a.legs.push({ obj: leg, phase: (s > 0 ? 0 : Math.PI) + (zz > 0 ? 0 : Math.PI), amp: 0.55 });
  }
  // 金屬尾巴＋電光尾端
  const tail = grp(g, 0, 0.16, -0.66);
  tail.rotation.x = -0.75;
  bx(tail, 0.18, 0.18, 0.6, STEEL, 0, 0, -0.3);
  const tail2 = grp(tail, 0, 0, -0.58);
  bx(tail2, 0.14, 0.14, 0.5, LIGHT, 0, 0, -0.25);
  const tt = shape(tail2, GEO.octa, YEL, 0, 0, -0.62, 0.26, 0.26, 0.42, 0, 0, true);
  for (const sd of [-1, 1]) { const arc = gb(tail2, 0.04, 0.04, 0.36, BLUE, sd * 0.12, 0.06, -0.4); arc.rotation.y = sd * 0.3; }
  a.flames.push({ obj: tt, base: 1, pulse: true });
  a.tails.push({ obj: tail, axis: 'y', amp: 0.3, speed: 1.1 });
  a.tails.push({ obj: tail2, axis: 'y', amp: 0.3, speed: 1.1, offset: 0.6 });
  // 背部兩側推進器（提供飛行）
  for (const s of [-1, 1]) {
    const th = grp(g, s * 0.5, 0.1, -0.42);
    shape(th, GEO.cyl8, DARK, 0, 0, 0, 0.3, 0.6, 0.3).rotation.x = Math.PI / 2;
    shape(th, GEO.cyl8, LIGHT, 0, 0, 0.28, 0.34, 0.08, 0.34).rotation.x = Math.PI / 2;
    const fl = spike(th, BLUE, 0, 0, -0.6, 0.12, 0.6, { rx: -Math.PI / 2, glow: true, opacity: 0.85, six: true });
    const fi = spike(th, WHITE, 0, 0, -0.5, 0.06, 0.34, { rx: -Math.PI / 2, glow: true, six: true });
    a.flames.push({ obj: fl, base: 0.6 }, { obj: fi, base: 0.34 });
    // 肩部電弧鰭
    const fin = bx(g, 0.05, 0.3, 0.5, DARK, s * 0.44, 0.3, -0.1);
    fin.rotation.z = s * -0.4;
    // 側邊能量翼鰭：往外後方展開，從背後也看得到雷霆輪廓
    const ef = grp(g, s * 0.42, 0.2, -0.2);
    ef.rotation.y = s * 0.55; ef.rotation.z = s * -0.35;
    bx(ef, 0.7, 0.06, 0.2, STEEL, s * 0.35, 0, 0);
    gb(ef, 0.66, 0.04, 0.08, YEL, s * 0.35, 0.04, -0.08);
    spike(ef, BLUE, s * 0.76, 0, 0.0, 0.07, 0.3, { rz: s * -Math.PI / 2, glow: true });
  }
  // 戰術鞍座
  bx(g, 0.7, 0.05, 0.66, DARK, 0, 0.26, -0.1);
  saddle(g, { leather: 0x334155, trim: 0xfacc15, pad: 0x1e293b, z: -0.1 });
  // 環繞電弧
  const orbit = grp(g, 0, 0.15, 0);
  for (let i = 0; i < 3; i++) { const an = i * Math.PI * 2 / 3; const z = gb(orbit, 0.05, 0.22, 0.05, YEL, Math.cos(an) * 1.0, 0, Math.sin(an) * 1.0); z.rotation.z = 0.5; }
  a.spins.push({ obj: orbit, speed: 2.2 });
}

// ======================================================================
// 🛸 浮空星艦摩托（新）：科幻懸浮機車——流線車身、雙把手、側翼、反重力光環、離子尾流
// ======================================================================
function buildStarBike(g, a) {
  const DARK = 0x111827, HULL = 0x0f766e, LIGHT = 0x5eead4, PINK = 0xf472b6, WHITE = 0xf0fdfa, GOLD = 0xfbbf24;
  // 車身
  bx(g, 0.62, 0.3, 1.7, HULL, 0, 0.02, -0.05);
  bx(g, 0.5, 0.12, 1.5, 0x134e4a, 0, -0.16, -0.05);
  // 前整流罩（尖）
  const nose = spike(g, LIGHT, 0, 0.06, 1.05, 0.28, 0.6, { rx: Math.PI / 2, six: true });
  bx(g, 0.46, 0.22, 0.3, HULL, 0, 0.06, 0.78);
  gb(g, 0.3, 0.08, 0.06, WHITE, 0, 0.1, 0.95);                // 頭燈
  // 擋風玻璃
  const ws = gb(g, 0.44, 0.3, 0.04, 0xa5f3fc, 0, 0.36, 0.5, 0.45); ws.rotation.x = -0.5;
  // 雙把手
  bx(g, 0.08, 0.26, 0.08, DARK, 0, 0.3, 0.36);
  bx(g, 0.9, 0.06, 0.06, LIGHT, 0, 0.44, 0.34);
  for (const s of [-1, 1]) { bx(g, 0.16, 0.08, 0.1, DARK, s * 0.46, 0.44, 0.34); gb(g, 0.05, 0.05, 0.05, PINK, s * 0.55, 0.44, 0.34); }
  // 座墊（頂 ≈0.33）
  bx(g, 0.56, 0.1, 0.8, DARK, 0, 0.26, -0.2);
  bx(g, 0.46, 0.04, 0.7, 0x1f2937, 0, 0.32, -0.2);
  gb(g, 0.04, 0.02, 0.66, PINK, 0, 0.345, -0.2);
  bx(g, 0.5, 0.26, 0.12, HULL, 0, 0.42, -0.66);               // 後靠墊
  gb(g, 0.3, 0.06, 0.04, PINK, 0, 0.46, -0.73);
  // 側翼
  for (const s of [-1, 1]) {
    const wing = bx(g, 0.9, 0.06, 0.5, HULL, s * 0.72, 0.02, -0.1);
    wing.rotation.y = s * 0.3; wing.rotation.z = s * 0.12;
    gb(g, 0.86, 0.03, 0.06, PINK, s * 0.72, 0.06, 0.12);
    const tip = grp(g, s * 1.14, 0.06, -0.22);
    shape(tip, GEO.cyl8, DARK, 0, 0, 0, 0.26, 0.6, 0.26).rotation.x = Math.PI / 2;
    gb(tip, 0.16, 0.16, 0.04, LIGHT, 0, 0, -0.31);
    const fl = spike(tip, LIGHT, 0, 0, -0.62, 0.1, 0.6, { rx: -Math.PI / 2, glow: true, opacity: 0.8, six: true });
    a.flames.push({ obj: fl, base: 0.6 });
    // 車頭雙燈與前叉護板
  for (const sd of [-1, 1]) { gb(g, 0.1, 0.08, 0.04, 0xfef9c3, sd * 0.14, 0.12, 0.9); bx(g, 0.08, 0.26, 0.12, DARK, sd * 0.2, -0.08, 0.62); }
  // 車尾整流罩
  bx(g, 0.5, 0.18, 0.4, HULL, 0, 0.2, -0.78);
  // 側裙能量條
    gb(g, 0.03, 0.06, 1.2, LIGHT, s * 0.32, -0.02, -0.05);
    bx(g, 0.1, 0.1, 0.3, GOLD, s * 0.36, -0.1, 0.3);
  }
  // 主引擎
  shape(g, GEO.cyl8, DARK, 0, 0.04, -0.95, 0.5, 0.3, 0.5).rotation.x = Math.PI / 2;
  gb(g, 0.34, 0.34, 0.04, 0xa5f3fc, 0, 0.04, -1.11);
  const main = spike(g, LIGHT, 0, 0.04, -1.5, 0.2, 0.8, { rx: -Math.PI / 2, glow: true, opacity: 0.85, six: true });
  const core = spike(g, WHITE, 0, 0.04, -1.35, 0.1, 0.45, { rx: -Math.PI / 2, glow: true, six: true });
  a.flames.push({ obj: main, base: 0.8 }, { obj: core, base: 0.45 });
  // 尾翼
  bx(g, 0.05, 0.4, 0.36, HULL, 0, 0.4, -0.86);
  gb(g, 0.06, 0.2, 0.06, PINK, 0, 0.5, -0.98);
  // 反重力光環（車底）
  const h1 = ring(g, LIGHT, 0, -0.34, 0.1, 0.62, 0.05, 0.8);
  const h2 = ring(g, PINK, 0, -0.46, 0.1, 0.42, 0.05, 0.7);
  a.spins.push({ obj: h1, speed: 1.4, axis: 'z' });
  a.spins.push({ obj: h2, speed: -1.8, axis: 'z' });
  a.bob = true;
}

// 龍翼：上揚的蝙蝠翼——前緣骨架、半透明翼膜、扇形指骨、鋸齒後緣、翼尖
function batWing(parent, side, bone, mem, edge, opts = {}) {
  const span = opts.span ?? 1;
  const root = grp(parent, side * 0.32, opts.y ?? 0.22, opts.z ?? 0.12);
  root.rotation.z = side * 0.42;            // 上揚
  root.rotation.y = side * -0.18;           // 微後掠
  // 前緣骨架（內段）
  bx(root, 1.05 * span, 0.11, 0.13, bone, side * 0.52 * span, 0.02, 0.26);
  spike(root, edge, side * 1.02 * span, 0.05, 0.36, 0.05, 0.26, { rz: side * -2.0, glow: !!opts.glowEdge });
  // 內側翼膜
  gb(root, 1.05 * span, 0.035, 1.05, mem, side * 0.52 * span, -0.03, -0.3, opts.opacity ?? 0.78);
  for (let i = 0; i < 3; i++) {             // 內側後緣鋸齒
    const sc = spike(root, mem, side * (0.2 + i * 0.36) * span, -0.03, -0.9, 0.13, 0.26, { rx: Math.PI / 2, glow: true, opacity: opts.opacity ?? 0.78 });
  }
  const mid = grp(root, side * 1.02 * span, 0, 0.02);
  mid.rotation.z = side * 0.12;
  bx(mid, 0.95 * span, 0.09, 0.11, bone, side * 0.47 * span, 0.02, 0.2);
  gb(mid, 0.98 * span, 0.03, 0.95, mem, side * 0.48 * span, -0.03, -0.3, (opts.opacity ?? 0.78) - 0.06);
  // 扇形指骨
  for (let i = 0; i < 3; i++) {
    const f = bx(mid, 1.0 * span, 0.045, 0.05, bone, side * 0.46 * span, 0.0, 0.1 - i * 0.3);
    f.rotation.y = side * (-0.05 - i * 0.22);
  }
  for (let i = 0; i < 3; i++) spike(mid, edge, side * (0.2 + i * 0.32) * span, -0.03, -0.86, 0.12, 0.24, { rx: Math.PI / 2, glow: true, opacity: (opts.opacity ?? 0.78) - 0.06 });
  if (opts.stars) for (let i = 0; i < 4; i++) gb(mid, 0.06, 0.045, 0.06, i % 2 ? opts.stars[0] : opts.stars[1], side * (0.18 + i * 0.22) * span, 0.0, -0.25 - (i % 2) * 0.2);
  const tip = grp(mid, side * 0.95 * span, 0, 0);
  tip.rotation.z = side * 0.1;
  bx(tip, 0.6 * span, 0.07, 0.09, bone, side * 0.3 * span, 0.01, 0.12);
  gb(tip, 0.62 * span, 0.03, 0.6, edge, side * 0.3 * span, -0.02, -0.2, 0.7);
  spike(tip, edge, side * 0.66 * span, 0.0, 0.1, 0.06, 0.34, { rz: side * -Math.PI / 2, glow: !!opts.glowEdge });
  return { root, mid, tip };
}

const BUILDERS = {
  sky_bird: buildSkyBird,
  frost_dragon: buildFrostDragon,
  mech_jet: buildMechJet,
  phoenix: buildPhoenix,
  void_dragon: buildVoidDragon,
  storm_wolf: buildStormWolf,
  star_bike: buildStarBike,
};
export const MOUNT_IDS = Object.keys(BUILDERS);

export function buildMount(mountId) {
  const id = BUILDERS[mountId] ? mountId : 'sky_bird';
  const group = new THREE.Group();
  const a = { wings: [], tails: [], legs: [], flames: [], spins: [], bob: false };
  BUILDERS[id](group, a);
  group.position.y = -0.35;
  group.visible = false;
  group.userData.mountModel = true;
  return { group, mountId: id, phase: Math.random() * 6, anim: a, wingL: null, wingR: null, flames: [] };
}

export function animateMount(m, dt, moving) {
  if (!m || !m.group.visible || !m.anim) return;
  const a = m.anim;
  m.phase += dt * (moving ? 12 : 5);
  const p = m.phase;
  for (const w of a.wings) {
    const amp = moving ? w.amp : w.amp * 0.45;
    if (w.baseZ === undefined) w.baseZ = w.root.rotation.z;
    w.root.rotation.z = w.baseZ + w.side * Math.sin(p) * amp;
    if (w.mid) w.mid.rotation.z = w.side * Math.sin(p - 0.6) * amp * 0.6;
    if (w.tip) w.tip.rotation.z = w.side * Math.sin(p - 1.2) * amp * 0.5;
  }
  for (const t of a.tails) {
    const v = Math.sin(p * t.speed + (t.offset || 0)) * t.amp;
    if (t.axis === 'y') t.obj.rotation.y = v; else t.obj.rotation.z = v;
  }
  for (const l of a.legs) l.obj.rotation.x = moving ? Math.sin(p * 0.9 + l.phase) * l.amp : Math.sin(p * 0.3 + l.phase) * 0.06;
  for (const f of a.flames) {
    if (f.pulse) { const s = 0.85 + Math.sin(p * 1.7 + f.obj.position.x * 3) * 0.25; f.obj.scale.x = s * (f.obj.userData.bx ?? (f.obj.userData.bx = f.obj.scale.x)); }
    else if (f.sway) f.obj.rotation.z = Math.sin(p * 0.8) * 0.12;
    else { const s = 0.8 + Math.sin(p * 2.2) * 0.3 + (moving ? 0.25 : 0); f.obj.scale.y = f.base * s; }
  }
  for (const s of a.spins) { if (s.axis === 'z') s.obj.rotation.z += dt * s.speed; else s.obj.rotation.y += dt * s.speed; }
  m.group.position.y = -0.35 + Math.sin(p * 0.5) * (a.bob ? 0.06 : 0.035);
}

const api = { buildMount, animateMount, MOUNT_IDS };
if (typeof window !== 'undefined') window.MountModels = api;
export default api;
