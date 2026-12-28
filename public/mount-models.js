// 🐎 坐騎 3D 體素模型（T-77 重製）：既有 4 隻全面重製外型 ＋ 新增 3 隻主題坐騎
// 對外 API：window.MountModels.buildMount(mountId) / animateMount(mount, dt, moving, motion?) / MOUNT_IDS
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
  // 20261228a 移除身下火焰光環（外圈特效）
}

// ======================================================================
// 🌌 虛空星界龍（純方塊精緻奇幻版）：黑曜靛藍鱗甲、紫晶裝甲、星金鑲邊、
//    S 型四節裝甲頸、兇猛龍頭＋後掠多段龍角＋浮空星冠、胸前虛空星核、
//    三關節星座巨翼、五節蛇尾＋雙弦月尾刃、純方塊雙星盤環與環繞星屑
//    （全部只用 BoxGeometry：bx / gb / 旋轉方塊）
// ======================================================================
// ---------- 效能優化：同一剛性部位內的靜態方塊合併成頂點著色網格 ----------
// 只合併「同一個父節點底下、不會被 animateMount 直接改動、本身沒有子物件」的方塊網格，
// 所以每個會動的關節（翼根／中段／翼尖、尾節、腿、頸、頭、身體、旋轉環、脈動星核）都維持原本的階層與動作。
// 顏色改存進頂點色，材質參數（光照／自發光／透明度／雙面／深度寫入）完全沿用原本的材質，外觀不變。
function collectAnimatedObjects(a) {
  const set = new Set();
  const add = (o) => { if (o && o.isObject3D) set.add(o); };
  add(a.body); add(a.head); add(a.tailRoot);
  for (const n of a.neck || []) add(n);
  for (const w of a.wings || []) { add(w.root); add(w.mid); add(w.tip); }
  for (const list of [a.tails, a.legs, a.flames, a.spins]) for (const e of list || []) add(e && e.obj ? e.obj : e);
  return set;
}

const src0Transparent = (mesh) => !!(mesh.material && mesh.material.transparent);
const MERGED_MATS = new Map();
function mergedMaterialFor(src) {
  const key = [
    src.type, src.transparent ? 1 : 0, src.opacity.toFixed(3), src.depthWrite ? 1 : 0, src.depthTest ? 1 : 0,
    src.side, src.blending, src.alphaTest, src.fog ? 1 : 0,
    src.emissive ? src.emissive.getHexString() : '', src.emissiveIntensity ?? '',
  ].join('|');
  let m = MERGED_MATS.get(key);
  if (!m) {
    m = src.clone();
    m.color.setRGB(1, 1, 1);
    m.vertexColors = true;
    m.userData.shared = true;
    MERGED_MATS.set(key, m);
  }
  return m;
}

// 找出「同方向、共平面且面積重疊」的不透明方塊（合併後會改變誰蓋在誰上面）
const FACE_DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
function findCoplanarOverlapMeshes(meshes) {
  const keep = new Set();
  const faces = [];
  const n = new THREE.Vector3(), c = new THREE.Vector3();
  for (const o of meshes) {
    if (!o.material || Array.isArray(o.material) || o.material.transparent || o.geometry !== GEO.box) continue;
    for (const d of FACE_DIRS) {
      n.set(d[0], d[1], d[2]).transformDirection(o.matrixWorld).normalize();
      c.set(d[0] * 0.5, d[1] * 0.5, d[2] * 0.5).applyMatrix4(o.matrixWorld);
      const ax = d[0] !== 0 ? [1, 2] : d[1] !== 0 ? [0, 2] : [0, 1];
      const corners = [];
      for (const s1 of [-0.5, 0.5]) for (const s2 of [-0.5, 0.5]) {
        const p = new THREE.Vector3();
        p.setComponent(d[0] !== 0 ? 0 : d[1] !== 0 ? 1 : 2, d[0] !== 0 ? d[0] * 0.5 : d[1] !== 0 ? d[1] * 0.5 : d[2] * 0.5);
        p.setComponent(ax[0], s1); p.setComponent(ax[1], s2);
        corners.push(p.applyMatrix4(o.matrixWorld));
      }
      faces.push({ o, n: n.clone(), c: c.clone(), box: new THREE.Box3().setFromPoints(corners) });
    }
  }
  for (let i = 0; i < faces.length; i++) {
    for (let j = i + 1; j < faces.length; j++) {
      const A = faces[i], B = faces[j];
      if (A.o === B.o) continue;
      if (A.n.dot(B.n) < 0.9999) continue; // 只看朝同一方向的面；背對背相貼的面會被背面剔除
      if (Math.abs(_coplanarTmp.subVectors(B.c, A.c).dot(A.n)) > 3e-3) continue;
      _coplanarBox.copy(A.box).expandByScalar(-2e-3);
      if (!_coplanarBox.intersectsBox(B.box)) continue;
      keep.add(A.o); keep.add(B.o);
    }
  }
  return keep;
}
const _coplanarTmp = new THREE.Vector3();
const _coplanarBox = new THREE.Box3();

function mergeStaticVoxelsInTree(rootGroup, animatedSet) {
  rootGroup.updateMatrixWorld(true);
  // 每個網格歸屬到「最近的會動祖先」（沒有的話就是坐騎根節點）：中間不會動的子群組
  // （下顎、副角、鰭、翼拇指爪、小腿、腳掌、尾刃弦月等）相對祖先是固定的，可以一起合併進去。
  const bucketsByOwner = new Map();
  const meshes = [];
  rootGroup.traverse((o) => { if (o.isMesh) meshes.push(o); });
  // 同方向、同一平面且互相重疊的不透明面，原本靠物件繪製順序決定誰在上面（例如金色肘甲與黑色翼臂）。
  // 合併後這個順序會改變而出現閃爍斑點，所以這些互相重疊的方塊保留原本的獨立網格。
  const coplanarKeep = findCoplanarOverlapMeshes(meshes);
  for (const c of meshes) {
    if (animatedSet.has(c) || c.children.length) continue;
    if (c.geometry !== GEO.box || Array.isArray(c.material) || !c.visible) continue;
    // 半透明方塊不合併：原本每個半透明物件各自依距離排序混色，合併後三角形順序固定，
    // 翼膜星座符文、星盤環接縫的混色會跟原本不同，所以保留原本的半透明物件以維持外觀完全一致。
    if (c.material.transparent) continue;
    if (coplanarKeep.has(c)) continue;
    let owner = c.parent, hidden = !c.visible;
    while (owner && !animatedSet.has(owner) && owner !== rootGroup) { if (!owner.visible) hidden = true; owner = owner.parent; }
    if (!owner || hidden) continue;
    const mt = c.material;
    // 同一類材質（同種類、同透明度、同混合／深度／面設定、同自發光）就能共用一張頂點著色材質，顏色由頂點色提供
    const key = [
      mt.type, mt.transparent ? 1 : 0, mt.opacity.toFixed(3), mt.depthWrite ? 1 : 0, mt.depthTest ? 1 : 0,
      mt.side, mt.blending, mt.alphaTest, mt.fog ? 1 : 0,
      mt.emissive ? mt.emissive.getHexString() : '', mt.emissiveIntensity ?? '',
      c.renderOrder, c.castShadow ? 1 : 0, c.receiveShadow ? 1 : 0,
    ].join('|');
    if (!bucketsByOwner.has(owner)) bucketsByOwner.set(owner, new Map());
    const buckets = bucketsByOwner.get(owner);
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(c);
  }
  const nm = new THREE.Matrix3();
  const v = new THREE.Vector3();
  const rel = new THREE.Matrix4();
  const invOwner = new THREE.Matrix4();
  for (const [owner, buckets] of bucketsByOwner) {
    invOwner.copy(owner.matrixWorld).invert();
    for (const list of buckets.values()) {
      if (list.length < 2) continue;
      // 不透明物件原本依材質 id 排序繪製：同一平面重疊的面由材質 id 較大者蓋在上面。
      // 合併後三角形依寫入順序決定誰在上面，所以依原本材質 id（同材質再依物件 id）排序，維持原本的遮蓋關係。
      if (!src0Transparent(list[0])) {
        list.sort((x, y) => (x.material.id - y.material.id) || (x.id - y.id));
      }
      const pos = [], nor = [], col = [], idx = [];
      let vOffset = 0;
      for (const mesh of list) {
        rel.multiplyMatrices(invOwner, mesh.matrixWorld);
        nm.getNormalMatrix(rel);
        const g = mesh.geometry;
        const p = g.attributes.position, n = g.attributes.normal;
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(rel);
          pos.push(v.x, v.y, v.z);
          v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize();
          nor.push(v.x, v.y, v.z);
          const mc = mesh.material.color;
          col.push(mc.r, mc.g, mc.b);
        }
        const gi = g.index;
        if (gi) for (let i = 0; i < gi.count; i++) idx.push(gi.getX(i) + vOffset);
        else for (let i = 0; i < p.count; i++) idx.push(i + vOffset);
        vOffset += p.count;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      geo.setIndex(vOffset > 65535 ? new THREE.Uint32BufferAttribute(idx, 1) : new THREE.Uint16BufferAttribute(idx, 1));
      geo.computeBoundingSphere();
      geo.computeBoundingBox();
      const src = list[0];
      const merged = new THREE.Mesh(geo, mergedMaterialFor(src.material));
      merged.castShadow = src.castShadow;
      merged.receiveShadow = src.receiveShadow;
      merged.renderOrder = src.renderOrder;
      merged.userData.mergedVoxels = list.length;
      for (const mesh of list) mesh.parent.remove(mesh);
      owner.add(merged);
    }
  }
}

function buildVoidDragon(mountRoot, a) {
  // V2：整體放大 1.3 倍，並下移／前移讓鞍座頂面與位置維持原樣（騎手不陷入也不浮空）
  const g = grp(mountRoot);
  const OB0 = 0x140c2e, OB1 = 0x1f1147, OB2 = 0x31146b;
  const AM1 = 0x4c1d95, AM2 = 0x6d28d9, AM3 = 0x8b5cf6;
  const GOLD = 0xfbbf24, GOLDL = 0xfde68a;
  const MAG = 0xe879f9, CYAN = 0x22d3ee, WHITE = 0xf8fafc, DEEP = 0x0a0618;
  // 沿局部軸堆疊的階梯方塊串（用來雕龍角、爪、尾刃）
  const chain = (p, steps) => steps.map((s) => {
    const m = s.glow ? gb(p, s.w, s.h, s.d, s.c, s.x, s.y, s.z, s.op ?? 1) : bx(p, s.w, s.h, s.d, s.c, s.x, s.y, s.z, s.em || 0, s.ei || 0);
    if (s.rx) m.rotation.x = s.rx;
    if (s.ry) m.rotation.y = s.ry;
    if (s.rz) m.rotation.z = s.rz;
    return m;
  });

  // ---------------- 軀幹：寬胸 → 精壯腰身 ----------------
  // V3：胸腔加深加高（頂面不動，往下延伸），腰臀逐段收窄
  bx(g, 0.82, 0.72, 0.64, OB1, 0, -0.09, 0.26);          // 胸腔（頂 0.27）
  bx(g, 0.70, 0.20, 0.50, OB2, 0, -0.50, 0.24);          // 胸骨龍骨
  bx(g, 0.50, 0.10, 0.40, AM1, 0, -0.62, 0.22);          // 龍骨底
  bx(g, 0.72, 0.62, 0.52, OB1, 0, -0.08, -0.24);         // 腰腹（頂 0.23）
  bx(g, 0.62, 0.52, 0.34, OB2, 0, -0.06, -0.62);         // 臀部
  // 肩峰：翼根與頸部交會處隆起的裝甲肩丘
  bx(g, 0.62, 0.20, 0.40, OB2, 0, 0.34, 0.40);
  bx(g, 0.46, 0.14, 0.30, AM1, 0, 0.48, 0.42);
  bx(g, 0.30, 0.08, 0.22, AM2, 0, 0.57, 0.42);
  bx(g, 0.34, 0.03, 0.24, GOLD, 0, 0.62, 0.42);
  bx(g, 0.66, 0.10, 0.56, OB2, 0, 0.28, 0.28);           // 背部裝甲（胸）
  bx(g, 0.58, 0.08, 0.30, OB2, 0, 0.25, -0.62);          // 背部裝甲（臀）
  // 紫晶腹甲分節
  for (let i = 0; i < 5; i++) {
    const w = 0.56 - i * 0.035;
    const yy = i < 3 ? -0.66 : -0.40;
    bx(g, w, 0.07, 0.17, i % 2 ? AM1 : AM2, 0, yy, 0.46 - i * 0.2);
    bx(g, w * 0.55, 0.025, 0.05, GOLD, 0, yy - 0.04, 0.46 - i * 0.2);
  }
  // 側腹層疊肋鱗
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
    const pl = bx(g, 0.05, 0.44 - i * 0.04, 0.16, i % 2 ? OB2 : AM1, s * (0.415 - i * 0.012), -0.08, 0.40 - i * 0.24);
    pl.rotation.x = -0.25;
    gb(g, 0.025, 0.05, 0.05, i % 2 ? MAG : CYAN, s * (0.435 - i * 0.012), 0.06, 0.40 - i * 0.24);   // 星脈符文
  }
  // 胸前虛空星核（嵌在胸骨，脈動）
  bx(g, 0.36, 0.40, 0.06, GOLD, 0, -0.08, 0.585);                 // 金框
  bx(g, 0.30, 0.34, 0.07, OB0, 0, -0.08, 0.595);
  const coreFrame = gb(g, 0.24, 0.24, 0.06, MAG, 0, -0.08, 0.61, 0.9); coreFrame.rotation.z = Math.PI / 4;
  const core = gb(g, 0.16, 0.16, 0.08, CYAN, 0, -0.08, 0.625); core.rotation.z = Math.PI / 4;
  const coreIn = gb(g, 0.08, 0.08, 0.09, WHITE, 0, -0.08, 0.635); coreIn.rotation.z = Math.PI / 4;
  a.flames.push({ obj: core, base: 1, pulse: true });
  a.flames.push({ obj: coreIn, base: 1, pulse: true });
  for (const s of [-1, 1]) {   // 星核兩側金色胸甲飾條
    const t = bx(g, 0.06, 0.42, 0.05, GOLD, s * 0.25, -0.08, 0.585); t.rotation.z = s * 0.35;
  }
  // 肩甲（翼根）：階梯式金邊紫晶肩鎧
  for (const s of [-1, 1]) {
    bx(g, 0.22, 0.16, 0.40, AM1, s * 0.42, 0.22, 0.16);
    bx(g, 0.18, 0.10, 0.32, AM2, s * 0.47, 0.33, 0.14);
    bx(g, 0.20, 0.035, 0.36, GOLD, s * 0.47, 0.385, 0.14);
    const sp = bx(g, 0.08, 0.08, 0.08, GOLDL, s * 0.56, 0.30, 0.30); sp.rotation.set(0.6, 0.6, 0);
  }

  // ---------------- S 型四節裝甲頸（由胸前向上、微後收、再向前探出） ----------------
  const neckSegs = [
    { y: 0.42, z: 0.56, w: 0.50, h: 0.42, d: 0.40 },
    { y: 0.84, z: 0.52, w: 0.45, h: 0.42, d: 0.38 },
    { y: 1.24, z: 0.60, w: 0.41, h: 0.40, d: 0.38 },
    { y: 1.52, z: 0.82, w: 0.37, h: 0.36, d: 0.40 },
  ];
  neckSegs.forEach((sg, i) => {
    const n = grp(g, 0, sg.y, sg.z);
    (a.neck ||= []).push(n);
    bx(n, sg.w, sg.h, sg.d, i % 2 ? OB2 : OB1, 0, 0, 0);
    // 喉部星脈（前側）
    bx(n, sg.w * 0.72, sg.h * 0.7, 0.05, AM1, 0, -0.02, sg.d / 2 + 0.005);
    gb(n, sg.w * 0.30, sg.h * 0.55, 0.035, i % 2 ? CYAN : MAG, 0, -0.02, sg.d / 2 + 0.035);
    // 背部重疊黑曜甲板（後上側）
    const dp = bx(n, sg.w * 0.80, 0.08, sg.d * 0.9, OB0, 0, sg.h * 0.32, -sg.d / 2 - 0.02); dp.rotation.x = 0.35;
    bx(n, sg.w * 0.5, 0.025, 0.05, GOLD, 0, sg.h * 0.36, -sg.d / 2 - 0.07);
    // 階梯背鰭晶
    const fh = 0.18 - i * 0.02;
    bx(n, 0.06, fh * 0.6, 0.13, AM2, 0, sg.h * 0.42, -sg.d / 2 - 0.08);
    gb(n, 0.045, fh * 0.6, 0.08, i % 2 ? MAG : CYAN, 0, sg.h * 0.42 + fh * 0.55, -sg.d / 2 - 0.12);
    // 頸側鱗
    for (const s of [-1, 1]) bx(n, 0.04, sg.h * 0.6, sg.d * 0.6, AM1, s * (sg.w / 2 + 0.01), 0, 0);
  });

  // ---------------- 龍頭 ----------------
  const head = grp(g, 0, 1.56, 1.08);
  a.head = head;
  head.rotation.x = 0.06;
  bx(head, 0.54, 0.58, 0.50, AM1, 0, 0.06, 0.02);                 // 顱骨
  bx(head, 0.42, 0.09, 0.42, OB0, 0, 0.33, -0.02);                // 頭頂甲板
  bx(head, 0.12, 0.035, 0.30, GOLD, 0, 0.385, -0.02);              // 頭頂金線
  // V3：頭頂脊線改為嵌入顱骨的階梯甲片（深紫＋金邊），不再像貼上去的平板
  bx(head, 0.22, 0.06, 0.14, OB2, 0, 0.40, 0.08);
  bx(head, 0.16, 0.06, 0.12, OB2, 0, 0.40, -0.16);
  bx(head, 0.08, 0.03, 0.30, GOLD, 0, 0.44, -0.03);
  for (const s of [-1, 1]) {
    bx(head, 0.06, 0.05, 0.30, AM2, s * 0.14, 0.385, -0.03);
    const bw = bx(head, 0.17, 0.09, 0.28, OB2, s * 0.17, 0.27, 0.18); bw.rotation.z = s * -0.2;   // 厚眉脊
    bx(head, 0.15, 0.03, 0.24, GOLD, s * 0.17, 0.325, 0.18);
    bx(head, 0.19, 0.05, 0.19, AM2, s * 0.18, 0.40, -0.18);        // 角根甲片
  }
  bx(head, 0.08, 0.05, 0.34, AM2, 0, 0.15, 0.42);                  // 鼻樑脊
  // 上顎口鼻：階梯收窄
  bx(head, 0.42, 0.34, 0.26, AM1, 0, -0.05, 0.34);
  bx(head, 0.33, 0.28, 0.18, AM1, 0, -0.06, 0.52);
  bx(head, 0.26, 0.23, 0.10, AM2, 0, -0.07, 0.64);
  bx(head, 0.26, 0.05, 0.30, OB0, 0, 0.11, 0.40);                 // 鼻樑脊
  for (const s of [-1, 1]) {
    bx(head, 0.05, 0.04, 0.05, DEEP, s * 0.07, -0.005, 0.685);    // 鼻孔
    bx(head, 0.04, 0.05, 0.10, AM3, s * 0.15, 0.03, 0.62);        // 鼻翼脊
  }
  // 口腔輝光
  gb(head, 0.22, 0.03, 0.40, CYAN, 0, -0.19, 0.46, 0.85);
  // 下顎（微張、帶尖牙）
  const jaw = grp(head, 0, -0.21, 0.16);
  jaw.rotation.x = 0.20;
  bx(jaw, 0.34, 0.13, 0.34, OB1, 0, -0.04, 0.16);
  bx(jaw, 0.27, 0.11, 0.22, AM1, 0, -0.04, 0.42);
  bx(jaw, 0.21, 0.10, 0.10, AM2, 0, -0.04, 0.50);
  bx(jaw, 0.23, 0.025, 0.40, GOLD, 0, -0.11, 0.30);              // 下顎金邊
  for (const s of [-1, 1]) {
    // 上顎尖牙
    bx(head, 0.05, 0.12, 0.05, WHITE, s * 0.13, -0.25, 0.60);
    bx(head, 0.04, 0.09, 0.04, WHITE, s * 0.15, -0.22, 0.52);
    bx(head, 0.035, 0.07, 0.035, WHITE, s * 0.155, -0.215, 0.40);
    // 下顎尖牙
    bx(jaw, 0.04, 0.08, 0.04, WHITE, s * 0.11, 0.05, 0.56);
    bx(jaw, 0.03, 0.06, 0.03, WHITE, s * 0.13, 0.04, 0.42);
    // 下巴鬚刺
    const b1 = bx(jaw, 0.05, 0.12, 0.05, AM3, s * 0.06, -0.12, 0.50); b1.rotation.x = 0.5;
    const b2 = bx(jaw, 0.04, 0.09, 0.04, MAG, s * 0.06, -0.20, 0.46, MAG, 0.5);
  }
  bx(jaw, 0.04, 0.10, 0.04, GOLDL, 0, -0.13, 0.58).rotation.x = 0.4;

  for (const s of [-1, 1]) {
    // 眉脊（階梯、往前壓低 → 兇狠）
    const br1 = bx(head, 0.16, 0.08, 0.26, OB0, s * 0.17, 0.24, 0.16); br1.rotation.z = s * -0.18;
    const br2 = bx(head, 0.12, 0.06, 0.14, OB0, s * 0.19, 0.20, 0.33); br2.rotation.x = 0.35;
    // 眼窩＋銳利細長發光眼
    bx(head, 0.07, 0.18, 0.28, DEEP, s * 0.25, 0.09, 0.16);
    const eye = gb(head, 0.08, 0.12, 0.22, CYAN, s * 0.30, 0.09, 0.17); eye.rotation.x = -0.18;
    gb(head, 0.035, 0.06, 0.07, WHITE, s * 0.345, 0.11, 0.23);
    bx(head, 0.09, 0.06, 0.30, OB0, s * 0.30, 0.24, 0.16);   // 壓低的眉骨
    gb(head, 0.03, 0.03, 0.10, MAG, s * 0.29, 0.005, 0.16, 0.85);
    gb(head, 0.02, 0.02, 0.18, MAG, s * 0.245, 0.025, 0.20, 0.8);   // 眼下星紋
    // 正面可見的銳利眼神（顱骨前臉兩側）
    // 口鼻根部兩側的發光眼神（露在鼻樑外側）
    gb(head, 0.05, 0.07, 0.12, CYAN, s * 0.205, 0.09, 0.40);
    gb(head, 0.03, 0.035, 0.04, WHITE, s * 0.23, 0.105, 0.43);
    // 臉頰裝甲
    bx(head, 0.05, 0.18, 0.22, AM1, s * 0.235, -0.04, 0.02);
    // 後掠多段龍角（5 節，先上揚再往後掃，黑曜 → 紫 → 洋紅尖端）
    chain(head, [
      { w: 0.18, h: 0.18, d: 0.18, c: OB0, x: s * 0.18, y: 0.38, z: -0.18, rx: -0.5 },
      { w: 0.16, h: 0.16, d: 0.20, c: OB1, x: s * 0.24, y: 0.56, z: -0.30, rx: -0.85 },
      { w: 0.13, h: 0.13, d: 0.22, c: AM1, x: s * 0.30, y: 0.68, z: -0.48, rx: -1.3 },
      { w: 0.10, h: 0.10, d: 0.22, c: AM3, x: s * 0.35, y: 0.70, z: -0.68, rx: -1.7 },
      { w: 0.075, h: 0.075, d: 0.22, c: MAG, x: s * 0.38, y: 0.64, z: -0.88, rx: -2.0, em: MAG, ei: 1.0 },
    ]);
    bx(head, 0.17, 0.045, 0.17, GOLD, s * 0.25, 0.57, -0.31);
    const hr = bx(head, 0.16, 0.05, 0.16, GOLD, s * 0.16, 0.35, -0.19); hr.rotation.x = -0.6;   // 角根金環
    // 副角（較短、外側）
    const horn2 = grp(head, s * 0.22, 0.10, -0.20);
    horn2.rotation.z = s * -0.75;
    chain(horn2, [
      { w: 0.08, h: 0.08, d: 0.14, c: OB1, x: 0, y: 0.0, z: -0.06, rx: -1.3 },
      { w: 0.06, h: 0.06, d: 0.14, c: AM2, x: 0, y: 0.02, z: -0.18, rx: -1.6 },
      { w: 0.04, h: 0.04, d: 0.12, c: CYAN, x: 0, y: 0.01, z: -0.29, rx: -1.9, em: CYAN, ei: 0.8 },
    ]);
    // 臉頰／下顎鰭（後掠階梯鰭片）
    const fin = grp(head, s * 0.24, -0.06, -0.06);
    fin.rotation.y = s * 0.35;
    chain(fin, [
      { w: 0.04, h: 0.16, d: 0.16, c: AM1, x: s * 0.02, y: 0.0, z: -0.06 },
      { w: 0.035, h: 0.12, d: 0.14, c: AM2, x: s * 0.04, y: -0.02, z: -0.19 },
      { w: 0.03, h: 0.08, d: 0.12, c: MAG, x: s * 0.05, y: -0.04, z: -0.30, em: MAG, ei: 0.6 },
    ]);
  }
  // 浮空星冠（巢狀旋轉發光方塊）
  const crown = grp(head, 0, 0.60, 0.02);
  const cw1 = gb(crown, 0.16, 0.16, 0.16, GOLD, 0, 0, 0, 0.95); cw1.rotation.set(0.7, 0.78, 0);
  const cw2 = gb(crown, 0.10, 0.10, 0.10, CYAN, 0, 0, 0); cw2.rotation.set(0.3, 0.4, 0.5);
  gb(crown, 0.05, 0.05, 0.05, WHITE, 0, 0, 0);
  for (let i = 0; i < 4; i++) {
    const an = i * Math.PI / 2 + Math.PI / 4;
    const k = gb(crown, 0.045, 0.07, 0.045, i % 2 ? MAG : GOLDL, Math.cos(an) * 0.17, 0, Math.sin(an) * 0.17);
    k.rotation.y = -an;
  }
  a.spins.push({ obj: crown, speed: 1.2 });

  // ---------------- 四條肌肉感趾行龍腿 ----------------
  for (const s of [-1, 1]) for (const zz of [0.36, -0.52]) {
    const front = zz > 0;
    const leg = grp(g, s * (front ? 0.40 : 0.36), -0.30, zz);
    // 大腿裝甲
    bx(leg, 0.26, 0.50, 0.32, OB2, 0, -0.21, front ? 0.0 : -0.02);
    bx(leg, 0.28, 0.14, 0.34, AM1, s * 0.02, -0.06, front ? 0.0 : -0.02);
    bx(leg, 0.29, 0.035, 0.30, GOLD, s * 0.02, 0.02, front ? 0.0 : -0.02);
    bx(leg, 0.22, 0.10, 0.26, AM2, 0, -0.36, front ? 0.0 : -0.02);
    // 小腿（趾行：前腳往前、後腳膝往後折）
    const shin = grp(leg, 0, -0.46, 0);
    shin.rotation.x = front ? -0.35 : 0.55;
    bx(shin, 0.18, 0.48, 0.20, OB1, 0, -0.23, 0);
    bx(shin, 0.20, 0.06, 0.22, AM2, 0, -0.06, 0);
    // 金色腳踝環
    bx(shin, 0.21, 0.05, 0.23, GOLD, 0, -0.45, 0);
    // 腳掌
    const foot = grp(shin, 0, -0.49, 0.02);
    foot.rotation.x = front ? 0.35 : -0.55;
    bx(foot, 0.22, 0.09, 0.26, OB2, 0, -0.03, 0.04);
    bx(foot, 0.18, 0.03, 0.10, AM1, 0, 0.025, -0.04);
    for (let k = -1; k <= 1; k++) {
      const c1 = bx(foot, 0.055, 0.05, 0.10, AM3, k * 0.07, -0.045, 0.19); c1.rotation.x = 0.35;
      const c2 = gb(foot, 0.04, 0.04, 0.09, k === 0 ? CYAN : MAG, k * 0.07, -0.075, 0.27); c2.rotation.x = 0.75;
    }
    // 後爪
    bx(foot, 0.045, 0.04, 0.08, AM3, 0, -0.05, -0.11).rotation.x = -0.5;
    a.legs.push({ obj: leg, phase: (s > 0 ? 0 : Math.PI) + (front ? 0 : Math.PI), amp: 0.35 });
  }

  // ---------------- 五節蛇形長尾＋雙弦月尾刃 ----------------
  // V3：尾巴先微微下沉、再向上揚起，形成自然的 S 弧線
  const tailSpec = [
    { w: 0.42, h: 0.38, d: 0.36, rx: -0.38 },
    { w: 0.36, h: 0.32, d: 0.36, rx: -0.30 },
    { w: 0.30, h: 0.27, d: 0.36, rx: 0.12 },
    { w: 0.25, h: 0.23, d: 0.34, rx: 0.42 },
    { w: 0.20, h: 0.19, d: 0.32, rx: 0.48 },
  ];
  let tp = grp(g, 0, -0.02, -0.74);
  a.tailRoot = tp;
  tailSpec.forEach((ts, i) => {
    const t = i === 0 ? tp : grp(tp, 0, 0, -tailSpec[i - 1].d + 0.04);
    t.rotation.x = ts.rx;
    tp = t;
    bx(t, ts.w, ts.h, ts.d, i % 2 ? OB2 : OB1, 0, 0, -ts.d / 2 + 0.02);
    bx(t, ts.w * 0.7, 0.05, ts.d * 0.8, AM1, 0, -ts.h / 2 - 0.005, -ts.d / 2 + 0.02);   // 尾腹甲
    // 階梯背鰭晶
    const fh = 0.17 - i * 0.02;
    bx(t, 0.055, fh * 0.6, 0.12, AM2, 0, ts.h / 2 + fh * 0.25, -ts.d / 2 + 0.02);
    gb(t, 0.04, fh * 0.6, 0.07, i % 2 ? CYAN : MAG, 0, ts.h / 2 + fh * 0.8, -ts.d / 2 - 0.01);
    if (i > 0 && i < 4) for (const s of [-1, 1]) gb(t, 0.02, 0.04, 0.06, i % 2 ? MAG : CYAN, s * (ts.w / 2 + 0.005), 0.02, -ts.d / 2);
    a.tails.push({ obj: t, axis: 'y', amp: 0.10 + i * 0.05, speed: 0.7, offset: i * 0.7 });
  });
  // 尾刃：雙弦月（黑曜＋金邊），中央脈動星晶
  const blade = grp(tp, 0, 0, -tailSpec[4].d + 0.04);
  bx(blade, 0.20, 0.20, 0.18, GOLD, 0, 0, -0.04);
  for (const v of [-1, 1]) {
    const cres = grp(blade, 0, 0, -0.06);
    chain(cres, [
      { w: 0.12, h: 0.18, d: 0.32, c: OB0, x: 0, y: v * 0.14, z: -0.10, rx: v * -0.7 },
      { w: 0.11, h: 0.16, d: 0.32, c: OB2, x: 0, y: v * 0.36, z: -0.24, rx: v * -1.2 },
      { w: 0.09, h: 0.14, d: 0.30, c: AM2, x: 0, y: v * 0.50, z: -0.44, rx: v * -1.75 },
      { w: 0.07, h: 0.11, d: 0.26, c: GOLD, x: 0, y: v * 0.50, z: -0.66, rx: v * -2.3, em: GOLD, ei: 0.4 },
      { w: 0.05, h: 0.08, d: 0.18, c: MAG, x: 0, y: v * 0.42, z: -0.84, rx: v * -2.7, em: MAG, ei: 0.9 },
    ]);
  }
  // 中央向後的刃脊
  chain(blade, [
    { w: 0.07, h: 0.09, d: 0.30, c: OB1, x: 0, y: 0, z: -0.20 },
    { w: 0.05, h: 0.06, d: 0.22, c: GOLDL, x: 0, y: 0, z: -0.44 },
  ]);
  const tstar1 = gb(blade, 0.34, 0.34, 0.34, MAG, 0, 0, -0.14, 0.9); tstar1.rotation.set(0.7, 0.78, 0);
  const tstar2 = gb(blade, 0.16, 0.16, 0.16, CYAN, 0, 0, -0.14); tstar2.rotation.set(0.2, 0.3, 0.6);
  gb(blade, 0.08, 0.08, 0.08, WHITE, 0, 0, -0.14);
  a.flames.push({ obj: tstar1, base: 1, pulse: true });
  a.tails.push({ obj: blade, axis: 'y', amp: 0.3, speed: 0.7, offset: 3.6 });

  // ---------------- 三關節星座巨翼 ----------------
  for (const sd of [-1, 1]) {
    const root = grp(g, sd * 0.40, 0.26, 0.14);
    root.rotation.z = sd * 0.55;
    root.rotation.y = sd * -0.10;
    root.rotation.x = -0.22;   // 翼面微向前傾，正面看得到翼膜厚度
    root.scale.setScalar(1.3); // V4：翼展與翼弦放大 1.3 倍
    // 根段翼臂（粗壯階梯黑曜）
    bx(root, 0.80, 0.18, 0.20, OB0, sd * 0.39, 0.02, 0.30);
    bx(root, 0.70, 0.07, 0.10, OB0, sd * 0.38, 0.11, 0.30);
    bx(root, 0.16, 0.18, 0.20, GOLD, sd * 0.76, 0.02, 0.30);          // 肘部金護甲
    // 翼拇指爪
    const thumb = grp(root, sd * 0.74, 0.06, 0.36);
    thumb.rotation.y = sd * -0.5;
    chain(thumb, [
      { w: 0.07, h: 0.07, d: 0.14, c: OB0, x: 0, y: 0, z: 0.06, rx: -0.3 },
      { w: 0.05, h: 0.05, d: 0.12, c: AM2, x: 0, y: 0.04, z: 0.17, rx: -0.7 },
      { w: 0.035, h: 0.035, d: 0.10, c: GOLDL, x: 0, y: 0.09, z: 0.25, rx: -1.1 },
    ]);
    // 內翼膜（多層半透明深紫）＋前臂內側膜
    gb(root, 0.80, 0.06, 1.10, 0x7c3aed, sd * 0.40, -0.03, -0.26, 0.92);
    gb(root, 0.70, 0.02, 0.50, 0x7c3aed, sd * 0.40, -0.012, -0.10, 0.55);
    gb(root, 0.66, 0.025, 0.22, 0x581c87, sd * 0.36, -0.02, 0.46, 0.7);
    // 指骨
    for (let i = 0; i < 2; i++) {
      const f = bx(root, 0.86, 0.04, 0.045, OB2, sd * 0.40, -0.005, 0.02 - i * 0.34);
      f.rotation.y = sd * (-0.12 - i * 0.12);
    }
    // 扇貝狀洋紅後緣
    for (let i = 0; i < 4; i++) {
      const sc = gb(root, 0.17, 0.03, 0.12, MAG, sd * (0.10 + i * 0.20), -0.03, -0.64 - (i % 2) * 0.04, 0.9);
      sc.rotation.y = sd * (i - 1.5) * 0.08;
    }
    for (let i = 0; i < 3; i++) gb(root, 0.05, 0.04, 0.05, i % 2 ? CYAN : WHITE, sd * (0.18 + i * 0.24), 0.0, -0.30 - (i % 2) * 0.16);

    const mid = grp(root, sd * 0.78, 0, 0.0);
    mid.rotation.z = sd * 0.10;
    bx(mid, 0.76, 0.15, 0.17, OB0, sd * 0.37, 0.02, 0.28);
    bx(mid, 0.66, 0.06, 0.08, OB0, sd * 0.36, 0.10, 0.28);
    bx(mid, 0.13, 0.15, 0.17, GOLD, sd * 0.72, 0.02, 0.27);           // 腕部金護甲
    gb(mid, 0.78, 0.06, 1.26, 0x7c3aed, sd * 0.38, -0.03, -0.36, 0.92);
    gb(mid, 0.66, 0.02, 0.56, 0x7c3aed, sd * 0.38, -0.012, -0.16, 0.55);
    for (let i = 0; i < 3; i++) {
      const f = bx(mid, 0.92, 0.04, 0.045, OB2, sd * 0.42, -0.005, 0.10 - i * 0.30);
      f.rotation.y = sd * (-0.05 - i * 0.2);
    }
    for (let i = 0; i < 4; i++) {
      const sc = gb(mid, 0.16, 0.03, 0.13, MAG, sd * (0.09 + i * 0.19), -0.03, -0.80 - (i % 2) * 0.05, 0.9);
      sc.rotation.y = sd * (i - 1.5) * 0.1;
    }
    // 星座星點
    const cons = [[0.14, -0.18], [0.30, -0.40], [0.46, -0.22], [0.58, -0.50], [0.36, -0.62]];
    cons.forEach(([cx0, cz0], i) => {
      gb(mid, i % 2 ? 0.06 : 0.045, 0.04, i % 2 ? 0.06 : 0.045, i % 2 ? WHITE : CYAN, sd * cx0, 0.0, cz0);
    });
    // 星座連線（細小發光點）
    [[0.22, -0.29], [0.38, -0.31], [0.52, -0.36]].forEach(([cx0, cz0]) => gb(mid, 0.025, 0.035, 0.025, CYAN, sd * cx0, 0.0, cz0, 0.8));

    const tip = grp(mid, sd * 0.74, 0, 0.0);
    tip.rotation.z = sd * 0.08;
    bx(tip, 0.62, 0.09, 0.11, OB2, sd * 0.31, 0.01, 0.24);
    gb(tip, 0.68, 0.055, 1.00, 0x8b5cf6, sd * 0.32, -0.025, -0.28, 0.9);
    for (let i = 0; i < 2; i++) {
      const f = bx(tip, 0.70, 0.035, 0.04, OB2, sd * 0.32, -0.005, 0.06 - i * 0.28);
      f.rotation.y = sd * (-0.1 - i * 0.22);
    }
    for (let i = 0; i < 3; i++) gb(tip, 0.17, 0.03, 0.12, MAG, sd * (0.10 + i * 0.19), -0.025, -0.60 - (i % 2) * 0.04, 0.9);
    gb(tip, 0.05, 0.04, 0.05, WHITE, sd * 0.26, 0.0, -0.22);
    gb(tip, 0.04, 0.04, 0.04, CYAN, sd * 0.44, 0.0, -0.36);
    // 翼尖刃
    chain(tip, [
      { w: 0.18, h: 0.06, d: 0.07, c: OB0, x: sd * 0.68, y: 0.01, z: 0.22 },
      { w: 0.16, h: 0.045, d: 0.05, c: AM2, x: sd * 0.83, y: 0.01, z: 0.20 },
      { w: 0.12, h: 0.035, d: 0.035, c: MAG, x: sd * 0.95, y: 0.01, z: 0.18, em: MAG, ei: 0.9 },
    ]);
    a.wings.push({ root, mid, tip, side: sd, amp: 0.30 });
  }

  // ---------------- 皇家星界鞍座 ----------------
  bx(g, 0.72, 0.05, 0.74, OB0, 0, 0.27, -0.08);
  saddle(g, { leather: 0x2e1065, trim: GOLD, pad: 0x4c1d95, z: -0.08 });
  for (const s of [-1, 1]) {   // 鞍側星金飾片＋發光寶石
    bx(g, 0.02, 0.18, 0.30, GOLD, s * 0.43, 0.13, -0.08);
    const gem = gb(g, 0.05, 0.05, 0.05, CYAN, s * 0.445, 0.13, -0.08); gem.rotation.x = Math.PI / 4;
  }
  // 鞍座前後背鰭（不擋騎手）
  bx(g, 0.06, 0.12, 0.12, AM2, 0, 0.34, 0.40);
  gb(g, 0.045, 0.08, 0.07, MAG, 0, 0.43, 0.38);
  bx(g, 0.06, 0.14, 0.12, AM2, 0, 0.30, -0.56);
  gb(g, 0.045, 0.09, 0.07, CYAN, 0, 0.40, -0.58);

  // ---------------- 純方塊雙星盤環（反向旋轉）與環繞星屑 ----------------
  // V2：緊密連續的細方塊弧段星盤環——星金＋深紫洋紅，少量星白節點
  const mkAstrolabe = (radius, tilt, segs, nodeEvery, cz, thick) => {
    const holder = grp(g, 0, 0.42, cz);
    holder.rotation.x = tilt[0]; holder.rotation.z = tilt[1];
    const spin = grp(holder, 0, 0, 0);
    const segLen = (2 * Math.PI * radius / segs) * 1.08;
    for (let i = 0; i < segs; i++) {
      const an = (i / segs) * Math.PI * 2;
      const node = i % nodeEvery === 0;
      const gold = Math.floor(i / nodeEvery) % 2 === 0;
      if (node) {
        const c = gold ? GOLD : WHITE;
        const mk = gb(spin, thick * 2.4, thick * 2.4, thick * 2.4, c, Math.cos(an) * radius, 0, Math.sin(an) * radius);
        mk.rotation.set(Math.PI / 4, -an, Math.PI / 4);
      } else {
        const c = (i % 2) ? 0x9333ea : MAG;
        const seg = gb(spin, segLen, thick, thick * 1.3, c, Math.cos(an) * radius, 0, Math.sin(an) * radius, 0.95);
        seg.rotation.y = -(an + Math.PI / 2);
      }
    }
    // 內圈細金環
    const inner = radius - thick * 2.2;
    const inLen = (2 * Math.PI * inner / segs) * 1.08;
    for (let i = 0; i < segs; i++) {
      const an = ((i + 0.5) / segs) * Math.PI * 2;
      const seg = gb(spin, inLen, thick * 0.6, thick * 0.7, i % 6 === 0 ? GOLDL : GOLD, Math.cos(an) * inner, 0, Math.sin(an) * inner, 0.9);
      seg.rotation.y = -(an + Math.PI / 2);
    }
    return spin;
  };
  // 20261228a 移除環繞龍身的雙星盤外圈
  // 環繞星屑
  const orbit = grp(g, 0, 0.25, -0.05);
  for (let i = 0; i < 10; i++) {
    const an = i * Math.PI / 5;
    const r = 1.25 + (i % 3) * 0.22;
    const sh = gb(orbit, 0.045 + (i % 2) * 0.02, 0.045 + (i % 2) * 0.02, 0.045 + (i % 2) * 0.02, i % 3 === 0 ? WHITE : i % 3 === 1 ? GOLDL : MAG, Math.cos(an) * r, Math.sin(an * 2) * 0.45 - 0.05, Math.sin(an) * r);
    sh.rotation.set(an, an * 0.7, 0.6);
  }
  a.spins.push({ obj: orbit, speed: -0.9 });
  a.bob = true;
  a.body = g;
  a.flightRig = true;
  const S = 1.3;
  g.scale.setScalar(S);
  g.position.set(0, 0.33 * (1 - S), -0.08 * (1 - S));
  // 效能優化：合併各剛性部位內的靜態方塊（外觀與動作不變）
  mergeStaticVoxelsInTree(mountRoot, collectAnimatedObjects(a));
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
  // 20261228a 移除車底反重力光環（外圈特效）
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
  // 虛空星界龍：半透明翼膜／符文／星盤環在海面上空時，會被同為半透明的海面（renderOrder 0）
  // 依物件中心距離排序而蓋在後面，看起來變淡藍。把龍身上的半透明網格排到海面之後繪製，
  // 仍保留 depthTest，讓龍骨、騎手等實體物件正常遮擋。
  if (id === 'void_dragon') {
    group.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      if (mats.some((m) => m.transparent)) o.renderOrder = 5;
    });
  }
  return { group, mountId: id, phase: Math.random() * 6, anim: a, wingL: null, wingR: null, flames: [] };
}


// ======================================================================
// 🐉 虛空星界龍：方向飛行動作＋有機甩翼（V5）
// motion = { fwd: -1..1（前/後）, strafe: -1..1（右/左）, speed: 0..1 }
// ======================================================================
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const damp = (cur, tgt, rate, dt) => cur + (tgt - cur) * (1 - Math.exp(-rate * dt));
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const UP_FRAC = 0.6; // 上拍佔一個週期的 60%（慢），下拍 40%（快而有力）

// 不對稱拍翅曲線：回傳 { s: -1(最低)..1(最高), up: 是否上拍, k: 0..1 該段進度 }
function strokeCurve(u) {
  u = u - Math.floor(u);
  if (u < UP_FRAC) {
    const k = u / UP_FRAC;
    return { s: -Math.cos(Math.PI * k), up: true, k };
  }
  const k = (u - UP_FRAC) / (1 - UP_FRAC);
  const kk = Math.pow(k, 0.8);
  return { s: Math.cos(Math.PI * kk), up: false, k };
}

function initFlight(m) {
  const a = m.anim;
  const fs = {
    t: Math.random() * 10, u: Math.random(),
    fwd: 0, strafe: 0, speed: 0,
    wHover: 1, wFwd: 0, wBack: 0, wStrafe: 0,
    pitch: 0, roll: 0, yaw: 0,
    mode: 'flap', flapsLeft: 2 + Math.floor(Math.random() * 2), glideT: 0, glideDur: 1, glideBlend: 0,
    fwdTime: 0, flaps: 0, glides: 0, downPulse: 0, prevDown: false,
    base: null,
  };
  const snap = (o) => o ? { rx: o.rotation.x, ry: o.rotation.y, rz: o.rotation.z, px: o.position.x, py: o.position.y, pz: o.position.z } : null;
  fs.base = {
    body: snap(a.body),
    neck: (a.neck || []).map(snap),
    head: snap(a.head),
    tail: snap(a.tailRoot),
    legs: a.legs.map((l) => snap(l.obj)),
    wings: a.wings.map((w) => ({ root: snap(w.root), mid: snap(w.mid), tip: snap(w.tip) })),
  };
  m.flightState = fs;
  return fs;
}

function animateVoidFlight(m, dt, moving, motion) {
  const a = m.anim;
  const fs = m.flightState || initFlight(m);
  dt = clamp(dt || 0, 0, 0.1);
  fs.t += dt;
  const t = fs.t;

  // ---- 輸入平滑 ----
  let tf = 0, ts = 0, tsp = 0;
  if (motion && typeof motion === 'object') {
    tf = Number.isFinite(motion.fwd) ? clamp(motion.fwd, -1, 1) : 0;
    ts = Number.isFinite(motion.strafe) ? clamp(motion.strafe, -1, 1) : 0;
    tsp = Number.isFinite(motion.speed) ? clamp(motion.speed, 0, 1) : Math.hypot(tf, ts);
  } else if (moving) {
    // 沒給方向（例如商店展示台）：當作緩慢向前飛，保留拍翅
    tf = 0.6; tsp = 0.6;
  }
  fs.fwd = damp(fs.fwd, tf, 5, dt);
  fs.strafe = damp(fs.strafe, ts, 5, dt);
  fs.speed = damp(fs.speed, tsp, 5, dt);
  const fwd = fs.fwd, strafe = fs.strafe, speed = fs.speed;

  // ---- 四種姿勢權重 ----
  const movingW = smooth((speed - 0.05) / 0.2);
  const dirLen = Math.hypot(fwd, strafe) || 1;
  const fN = fwd / dirLen, sN = strafe / dirLen;
  const tHover = 1 - movingW;
  const tFwd = movingW * Math.max(0, fN);
  const tBack = movingW * Math.max(0, -fN);
  const tStrafe = movingW * Math.abs(sN);
  fs.wHover = damp(fs.wHover, tHover, 3.2, dt);
  fs.wFwd = damp(fs.wFwd, tFwd, 3.2, dt);
  fs.wBack = damp(fs.wBack, tBack, 3.2, dt);
  fs.wStrafe = damp(fs.wStrafe, tStrafe, 3.2, dt);
  const wH = fs.wHover, wF = fs.wFwd, wB = fs.wBack;

  // ---- 有機拍翅節奏 ----
  const rateMod = 1 + 0.11 * Math.sin(t * 1.31 + 0.7) + 0.07 * Math.sin(t * 2.87 + 2.1) + 0.04 * Math.sin(t * 0.53);
  const rate = (1.05 + 0.55 * wF + 0.25 * fs.wStrafe + 0.1 * wB) * rateMod; // 每秒拍翅次數
  const sustainedFwd = wF > 0.55 && speed > 0.35;
  fs.fwdTime = sustainedFwd ? fs.fwdTime + dt : 0;

  if (fs.mode === 'glide') {
    fs.glideT += dt;
    if (fs.glideT >= fs.glideDur || !sustainedFwd) {
      fs.mode = 'flap';
      fs.flapsLeft = 2 + (Math.random() < 0.5 ? 0 : 1);
    }
  }
  const gliding = fs.mode === 'glide';
  fs.glideBlend = damp(fs.glideBlend, gliding ? 1 : 0, gliding ? 4 : 6, dt);
  const flapDrive = 1 - fs.glideBlend;

  if (!gliding) {
    const prevU = fs.u;
    fs.u += dt * rate * (0.55 + 0.45 * flapDrive);
    if (Math.floor(fs.u) > Math.floor(prevU)) {
      fs.flaps++;
      if (sustainedFwd && fs.fwdTime > 1.2) {
        fs.flapsLeft--;
        if (fs.flapsLeft <= 0) {
          fs.mode = 'glide';
          fs.glideT = 0;
          fs.glideDur = 0.7 + Math.random() * 0.5;
          fs.glides++;
        }
      }
    }
  }
  const u = fs.u;
  const rootC = strokeCurve(u);
  const midC = strokeCurve(u - 0.09);
  const tipC = strokeCurve(u - 0.19);

  // 下拍瞬間：身體上衝
  const inDown = !rootC.up;
  if (inDown && !fs.prevDown && flapDrive > 0.5) fs.downPulse = 1;
  fs.prevDown = inDown;
  fs.downPulse = Math.max(0, fs.downPulse - dt * 3.2);
  const impulse = Math.sin(Math.PI * clamp(1 - fs.downPulse, 0, 1)) * fs.downPulse * (0.035 + 0.03 * wF);

  // ---- 身體俯仰 / 側傾 ----
  const breathe = Math.sin(t * 1.6);
  const pitchT = -0.14 * wH + 0.20 * wF - 0.28 * wB + 0.04 * fs.wStrafe * (1 - wF) + breathe * 0.012 * wH;
  const bankDir = Math.sign(strafe) || 0;
  const rollT = -strafe * 0.42 * movingW; // 往右側飛時右側下沉
  fs.pitch = damp(fs.pitch, pitchT, 3.0, dt);
  fs.roll = damp(fs.roll, rollT, 3.0, dt);
  fs.yaw = damp(fs.yaw, strafe * 0.10 * movingW, 3.0, dt);

  const body = a.body, bb = fs.base.body;
  if (body && bb) {
    body.rotation.x = bb.rx + fs.pitch;
    body.rotation.z = bb.rz + fs.roll;
    body.rotation.y = bb.ry + fs.yaw;
  }

  // ---- 頸部與頭 ----
  (a.neck || []).forEach((n, i) => {
    const b = fs.base.neck[i]; if (!b) return;
    const k = (i + 1) / 4;
    n.rotation.x = b.rx + 0.16 * wF * k - 0.12 * wB * k - 0.04 * wH * k + Math.sin(t * 1.6 - i * 0.5) * 0.02 * wH;
    n.rotation.z = b.rz - strafe * 0.10 * k * movingW;
    n.rotation.y = b.ry + strafe * 0.06 * k * movingW;
    n.position.z = b.pz + 0.05 * wF * k - 0.04 * wB * k;
    n.position.y = b.py - 0.07 * wF * k + 0.03 * wB * k + breathe * 0.008 * wH;
  });
  if (a.head && fs.base.head) {
    const b = fs.base.head;
    a.head.rotation.x = b.rx - 0.10 * wF + 0.10 * wB + 0.05 * wH + Math.sin(t * 1.6 - 2) * 0.02 * wH;
    a.head.rotation.y = b.ry + strafe * 0.22 * movingW;
    a.head.rotation.z = b.rz - strafe * 0.12 * movingW;
    a.head.position.z = b.pz + 0.08 * wF - 0.06 * wB;
    a.head.position.y = b.py - 0.12 * wF + 0.05 * wB;
  }

  // ---- 腿 ----
  a.legs.forEach((l, i) => {
    const b = fs.base.legs[i]; if (!b) return;
    const relax = Math.sin(t * 1.3 + l.phase) * 0.04;
    // rotation.x 正值把向下的腿往後掃（-z）
    const pose = 0.12 * wH + relax * wH + 0.85 * wF - 0.38 * wB;
    l.obj.rotation.x = b.rx + pose;
    l.obj.rotation.z = b.rz - fs.roll * 0.35;
  });

  // ---- 尾巴 ----
  // 🐉 20261228u 尾巴抽動修正：舊版 tailPhase = t * freq，頻率隨前進／側飛權重改變時，
  //    相位會被「已累積的時間 t」放大而瞬間跳動（斜飛、停下時特別明顯）。改為逐幀累加 dt * freq，相位永遠連續。
  const tailFreq = 1.1 + 1.6 * wF + 0.6 * fs.wStrafe;
  fs.tailPhase = (fs.tailPhase || 0) + dt * tailFreq;
  if (fs.tailPhase > Math.PI * 2000) fs.tailPhase -= Math.PI * 2000; // 長時間遊玩避免數值過大（2000π 為各尾段頻率比的整週期）
  const tailPhase = fs.tailPhase;
  a.tails.forEach((tl, i) => {
    const baseWave = Math.sin(tailPhase * tl.speed / 0.7 * 0.8 + (tl.offset || 0));
    if (tl.axis === 'y') {
      const ampH = tl.amp * 1.3, ampF = tl.amp * (1.2 + 0.6 * wF);
      let v = baseWave * (ampH * wH + ampF * (1 - wH)) + Math.sin(tailPhase * 0.5 + i) * 0.05 * wH;
      v += -strafe * (0.10 + i * 0.035) * movingW;
      tl.obj.rotation.y = v;
    } else {
      tl.obj.rotation.x = baseWave * tl.amp;
    }
  });
  if (a.tailRoot && fs.base.tail) {
    const b = fs.base.tail;
    a.tailRoot.rotation.x = b.rx + 0.10 * wH + Math.sin(tailPhase * 2) * 0.06 * wH - 0.22 * wF + 0.30 * wB;
    a.tailRoot.rotation.z = Math.cos(tailPhase) * 0.08 * wH - strafe * 0.08 * movingW;
  }

  // ---- 翅膀：三關節甩動 ----
  const ampBase = 0.46 + 0.16 * wF + 0.06 * wB;
  a.wings.forEach((w, i) => {
    const sd = w.side;
    const b = fs.base.wings[i];
    const inner = bankDir !== 0 && Math.sign(sd) === bankDir ? 1 : 0;
    const outer = bankDir !== 0 && Math.sign(sd) === -bankDir ? 1 : 0;
    const bankAmt = Math.abs(strafe) * movingW;
    const amp = ampBase * (1 - 0.28 * inner * bankAmt) * (1 + 0.12 * outer * bankAmt);
    const liftBias = 0.10 * outer * bankAmt - 0.08 * inner * bankAmt + 0.06 * wH;

    const foldMid = midC.up ? Math.sin(Math.PI * midC.k) : 0;
    const foldTip = tipC.up ? Math.sin(Math.PI * tipC.k) : 0;
    const foldRoot = rootC.up ? Math.sin(Math.PI * rootC.k) : 0;
    const extMid = !midC.up ? Math.sin(Math.PI * midC.k) : 0;
    const extTip = !tipC.up ? Math.sin(Math.PI * tipC.k) : 0;

    const tremor = (Math.sin(t * 23 + sd) * 0.012 + Math.sin(t * 37 + sd * 2) * 0.008) * fs.glideBlend;
    const glideHold = 0.22 + Math.sin(t * 1.7) * 0.03;

    const rs = rootC.s * flapDrive + glideHold * fs.glideBlend;
    const ms = midC.s * flapDrive + glideHold * 0.6 * fs.glideBlend;
    const ps = tipC.s * flapDrive + glideHold * 0.3 * fs.glideBlend;

    w.root.rotation.z = b.root.rz + sd * (rs * amp + liftBias);
    w.root.rotation.y = b.root.ry + sd * (-0.30 * wB + 0.06 * foldRoot * flapDrive - 0.05 * wF);
    w.root.rotation.x = b.root.rx + 0.05 * rs * flapDrive;

    if (w.mid) {
      w.mid.rotation.z = b.mid.rz + sd * (ms * amp * 0.55 - foldMid * 0.42 * flapDrive - extMid * 0.06 * flapDrive + liftBias * 0.5);
      w.mid.rotation.y = b.mid.ry + sd * (-foldMid * 0.30 * flapDrive - 0.10 * wB);
      w.mid.rotation.x = b.mid.rx + 0.10 * ms * flapDrive;
    }
    if (w.tip) {
      w.tip.rotation.z = b.tip.rz + sd * (ps * amp * 0.6 - foldTip * 0.55 * flapDrive - extTip * 0.10 * flapDrive) + sd * tremor;
      w.tip.rotation.y = b.tip.ry + sd * (-foldTip * 0.38 * flapDrive + 0.12 * ps * flapDrive);
      w.tip.rotation.x = b.tip.rx + 0.22 * (tipC.up ? -1 : 1) * Math.sin(Math.PI * tipC.k) * flapDrive + tremor * 2;
    }
  });

  // ---- 發光 / 旋轉部件沿用原本邏輯 ----
  m.phase += dt * (moving ? 12 : 5);
  const p = m.phase;
  for (const f of a.flames) {
    if (f.pulse) { const s = 0.85 + Math.sin(p * 1.7 + f.obj.position.x * 3) * 0.25; f.obj.scale.x = s * (f.obj.userData.bx ?? (f.obj.userData.bx = f.obj.scale.x)); }
    else if (f.sway) f.obj.rotation.z = Math.sin(p * 0.8) * 0.12;
    else { const s = 0.8 + Math.sin(p * 2.2) * 0.3 + (moving ? 0.25 : 0); f.obj.scale.y = f.base * s; }
  }
  for (const s of a.spins) { if (s.axis === 'z') s.obj.rotation.z += dt * s.speed; else s.obj.rotation.y += dt * s.speed; }

  const bob = Math.sin(t * 1.6) * 0.03 * (0.6 + 0.4 * wH) + impulse - 0.02 * fs.glideBlend;
  m.group.position.y = -0.35 + bob;
  fs.bob = bob;
  fs.wingRootZ = a.wings[1] ? a.wings[1].root.rotation.z : 0;
  fs.wingMidZ = a.wings[1] && a.wings[1].mid ? a.wings[1].mid.rotation.z : 0;
  fs.wingTipZ = a.wings[1] && a.wings[1].tip ? a.wings[1].tip.rotation.z : 0;
}

export function animateMount(m, dt, moving, motion) {
  if (!m || !m.group.visible || !m.anim) return;
  if (m.anim.flightRig) { animateVoidFlight(m, dt, moving, motion); return; }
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

// ======================================================================
// 🪑 騎乘坐姿（20261228v）：所有坐騎一律「坐著」——停用走路擺腿／甩手，雙腿往前跨坐並輕微外展，
// 依各坐騎鞍座頂面高度把騎手整體下移，讓臀部與大腿貼在鞍座上；下坐騎時完整還原。
// 鞍座頂面（avatar 座標，坐騎 group 在 y=-0.35）由射線量測：多數 ≈0.01，星艦摩托／噴射機 ≈0.00。
// ======================================================================
export const RIDE_SEATS = {
  sky_bird:     { top: 0.01, z: -0.05, legX: -1.22, spread: 0.20, armX: -0.80 },
  frost_dragon: { top: 0.01, z: -0.08, legX: -1.20, spread: 0.26, armX: -0.80 },
  mech_jet:     { top: 0.00, z: -0.25, legX: -1.26, spread: 0.12, armX: -0.95 },
  phoenix:      { top: 0.01, z: -0.05, legX: -1.22, spread: 0.20, armX: -0.80 },
  storm_wolf:   { top: 0.01, z: -0.10, legX: -1.18, spread: 0.24, armX: -0.82 },
  star_bike:    { top: 0.00, z: -0.20, legX: -1.28, spread: 0.16, armX: -1.02 },
  void_dragon:  { top: 0.01, z: -0.08, legX: -1.20, spread: 0.28, armX: -0.80 },
};
const RIDE_HIP_Y = 0.7;          // 腿部髖關節高度
const RIDE_THIGH_HALF = 0.135;   // 大腿／靴子截面半厚（往前抬起後，底面約在髖下 0.135）
const RIDE_LIMBS = ['legL', 'legR', 'armL', 'armR'];

function rideRootOf(p) {
  let root = p.rideRoot;
  if (!root) {
    root = new THREE.Group();
    root.name = 'rideRoot';
    p.group.add(root);
    p.rideRoot = root;
  }
  // 之後才加到角色群組的東西（換造型的 upperBody、換色名牌等）也一起收進騎手根節點；坐騎模型留在外面
  for (const c of [...p.group.children]) {
    if (c === root) continue;
    if (c.userData && c.userData.mountModel) continue;
    root.add(c);
  }
  return root;
}

// mountId：騎乘中的坐騎 ID；未騎乘傳 null／''。每幀在走路動畫之後呼叫。
export function applyRiderPose(p, mountId, timeSec = 0) {
  if (!p || !p.parts || !p.group) return;
  const P = p.parts;
  if (!mountId) {
    if (!p._ridingPose) return;
    p._ridingPose = false;
    if (p.rideRoot) p.rideRoot.position.set(0, 0, 0);
    for (const k of RIDE_LIMBS) {
      const o = P[k]; if (!o) continue;
      o.rotation.set(0, 0, 0);
      o.position.z = 0;
    }
    if (P.legL) P.legL.position.x = -0.16;
    if (P.legR) P.legR.position.x = 0.16;
    if (P.armR) P.armR.rotation.x = -0.9; // 待機持武器姿勢（下一幀 animatePlayer 會再依武器更新）
    return;
  }
  const seat = RIDE_SEATS[mountId] || RIDE_SEATS.sky_bird;
  const root = rideRootOf(p);
  p._ridingPose = true;
  const sway = Math.sin(timeSec * 2.2) * 0.012; // 極輕微呼吸／隨坐騎起伏
  // 大腿底面貼齊鞍座頂面
  const drop = (RIDE_HIP_Y - RIDE_THIGH_HALF) - seat.top + (seat.sink || 0);
  root.position.set(0, -drop + sway, seat.z || 0);
  const lx = seat.legX ?? -1.22, sp = seat.spread ?? 0.2;
  if (P.legL) { P.legL.rotation.set(lx, 0, -sp); P.legL.position.z = 0; }
  if (P.legR) { P.legR.rotation.set(lx, 0, sp); P.legR.position.z = 0; }
  if ((p.swing || 0) <= 0.001) {
    const ax = seat.armX ?? -0.8;
    if (P.armL) { P.armL.rotation.set(ax + sway * 1.5, 0, 0.10); P.armL.position.z = 0; }
    if (P.armR) { P.armR.rotation.set(ax + sway * 1.5, 0, -0.10); P.armR.position.z = 0; }
  }
}

const api = { buildMount, animateMount, MOUNT_IDS, applyRiderPose, RIDE_SEATS };
if (typeof window !== 'undefined') window.MountModels = api;
export default api;
