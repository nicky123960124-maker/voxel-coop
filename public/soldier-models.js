import * as THREE from 'three';

const lamCache = new Map();
function lam(color) {
  let m = lamCache.get(color);
  if (!m) { m = new THREE.MeshLambertMaterial({ color }); lamCache.set(color, m); }
  return m;
}
function glow(color, opacity = 0.9) {
  return new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity });
}
function bx(parent, w, h, d, color, x, y, z, emissive = false) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), emissive ? glow(color, 0.95) : lam(color));
  mesh.position.set(x, y, z);
  mesh.castShadow = !emissive;
  parent.add(mesh);
  return mesh;
}
function ring(parent, r, tube, color, x, y, z, opacity = 0.88) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 6, 22), glow(color, opacity));
  m.rotation.x = Math.PI / 2;
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

export function soldierVisualKey(s) {
  const kind = s.kind || 'barracks';
  if (kind === 'summoner') return 'summoner|' + (s.tier || 'vanguard') + '|' + (s.branch || '');
  const lvTier = (s.level || 1) >= 5 ? 'vet' : 'rec';
  return 'hero|' + (s.branch || lvTier);
}

// ---------------- ⚔️ 士兵塔全形態與全分支專屬 3D 小兵模型 ----------------
export function buildBarracksSoldierModel(s) {
  const g = new THREE.Group();
  const branch = s.branch || null;
  const lv = Number(s.level) || 1;
  let swordArm = new THREE.Group();
  let offArm = null;
  let legL, legR;
  let auraRing = null;

  if (branch === 'a') {
    // 🛡️ 分支 A：鐵壁盾衛（銀藍重裝坦克＋十字軍巨盔＋超大發光鈷藍十字塔盾＋重裝戰鎚＋深藍披風）
    bx(g, 0.56, 0.60, 0.42, 0x1e3a8a, 0, 0.60, 0);          // 重裝胸甲
    bx(g, 0.58, 0.16, 0.44, 0x94a3b8, 0, 0.78, 0);          // 銀鋼胸板
    bx(g, 0.22, 0.24, 0.36, 0x3b82f6, -0.34, 0.80, 0);      // 左寬肩甲
    bx(g, 0.22, 0.24, 0.36, 0x3b82f6, 0.34, 0.80, 0);       // 右寬肩甲
    bx(g, 0.42, 0.52, 0.08, 0x1d4ed8, 0, 0.56, -0.24);      // 深藍披風
    // 十字軍頭盔＋藍光護目槽＋藍白羽飾
    bx(g, 0.42, 0.42, 0.42, 0xcbd5e1, 0, 1.10, 0);
    bx(g, 0.34, 0.08, 0.06, 0x38bdf8, 0, 1.10, 0.21, true); // 發光眼罩
    bx(g, 0.12, 0.24, 0.30, 0x60a5fa, 0, 1.38, -0.02);      // 藍羽飾
    bx(g, 0.08, 0.16, 0.20, 0xe0f2fe, 0, 1.46, -0.04, true);
    legL = bx(g, 0.19, 0.32, 0.22, 0x334155, -0.14, 0.16, 0);
    legR = bx(g, 0.19, 0.32, 0.22, 0x334155, 0.14, 0.16, 0);
    // 左手：超大發光鈷藍十字巨塔盾
    offArm = new THREE.Group(); offArm.position.set(-0.36, 0.60, 0.16);
    bx(offArm, 0.12, 0.78, 0.56, 0x1e40af, 0, 0, 0.06);
    bx(offArm, 0.14, 0.82, 0.08, 0x93c5fd, 0, 0, 0.34);     // 盾前邊
    bx(offArm, 0.14, 0.60, 0.12, 0x38bdf8, -0.02, 0, 0.06, true); // 發光藍十字直條
    bx(offArm, 0.14, 0.12, 0.40, 0x38bdf8, -0.02, 0.08, 0.06, true); // 發光藍十字橫條
    g.add(offArm);
    // 右手：重裝戰鎚
    swordArm.position.set(0.36, 0.66, 0.08);
    bx(swordArm, 0.08, 0.62, 0.08, 0x64748b, 0, 0.22, 0.16);
    bx(swordArm, 0.24, 0.24, 0.34, 0x93c5fd, 0, 0.52, 0.22);
    bx(swordArm, 0.26, 0.10, 0.36, 0x38bdf8, 0, 0.52, 0.22, true);
    swordArm.rotation.x = 0.25;
    g.add(swordArm);
    auraRing = ring(g, 0.52, 0.035, 0x60a5fa, 0, 0.06, 0, 0.55);
  } else if (branch === 'b') {
    // ⚔️ 分支 B：衝鋒精銳（暗紅金邊輕裝戰甲＋雙角赤炎頭盔＋雙手赤金烈焰戰刀＋緋紅披風）
    bx(g, 0.48, 0.54, 0.36, 0x991b1b, 0, 0.56, 0);          // 赤紅戰甲
    bx(g, 0.50, 0.14, 0.38, 0xfbbf24, 0, 0.68, 0);          // 金腰甲／胸紋
    bx(g, 0.18, 0.18, 0.26, 0xef4444, -0.31, 0.78, 0);      // 左尖刺肩甲
    bx(g, 0.18, 0.18, 0.26, 0xef4444, 0.31, 0.78, 0);       // 右尖刺肩甲
    bx(g, 0.08, 0.14, 0.08, 0xfde047, -0.36, 0.90, 0, true);
    bx(g, 0.08, 0.14, 0.08, 0xfde047, 0.36, 0.90, 0, true);
    bx(g, 0.40, 0.50, 0.07, 0xe11d48, 0, 0.54, -0.22);      // 緋紅披風
    // 雙角赤炎頭盔
    bx(g, 0.38, 0.38, 0.38, 0xfde68a, 0, 1.02, 0);
    bx(g, 0.42, 0.22, 0.42, 0x7f1d1d, 0, 1.18, 0);
    bx(g, 0.08, 0.24, 0.08, 0xfbbf24, -0.22, 1.32, 0.04);   // 左角
    bx(g, 0.08, 0.24, 0.08, 0xfbbf24, 0.22, 1.32, 0.04);    // 右角
    bx(g, 0.12, 0.22, 0.34, 0xf97316, 0, 1.36, -0.04, true);// 烈焰羽冠
    legL = bx(g, 0.16, 0.30, 0.18, 0x450a0a, -0.13, 0.15, 0);
    legR = bx(g, 0.16, 0.30, 0.18, 0x450a0a, 0.13, 0.15, 0);
    // 右手：赤金烈焰戰刀
    swordArm.position.set(0.32, 0.62, 0.08);
    const bladeR = bx(swordArm, 0.08, 0.68, 0.14, 0xf43f5e, 0, 0.26, 0.20);
    bladeR.rotation.x = 0.55;
    const edgeR = bx(swordArm, 0.04, 0.66, 0.06, 0xfde047, 0, 0.28, 0.26, true);
    edgeR.rotation.x = 0.55;
    g.add(swordArm);
    // 左手：副手烈焰彎刀（雙刀！）
    offArm = new THREE.Group(); offArm.position.set(-0.32, 0.62, 0.08);
    const bladeL = bx(offArm, 0.08, 0.62, 0.13, 0xf43f5e, 0, 0.24, 0.18);
    bladeL.rotation.x = 0.55;
    const edgeL = bx(offArm, 0.04, 0.60, 0.05, 0xfde047, 0, 0.26, 0.24, true);
    edgeL.rotation.x = 0.55;
    g.add(offArm);
    auraRing = ring(g, 0.50, 0.035, 0xf43f5e, 0, 0.06, 0, 0.55);
  } else if (lv >= 3) {
    // 🗡️ 基礎 Lv3-4 精兵（深藍銀甲＋紅羽盔＋金邊方盾＋亮銀長劍）
    bx(g, 0.48, 0.55, 0.36, 0x1d4ed8, 0, 0.56, 0);
    bx(g, 0.50, 0.14, 0.38, 0xcbd5e1, 0, 0.72, 0);
    bx(g, 0.16, 0.16, 0.24, 0x94a3b8, -0.30, 0.76, 0);
    bx(g, 0.16, 0.16, 0.24, 0x94a3b8, 0.30, 0.76, 0);
    bx(g, 0.38, 0.38, 0.38, 0xfde68a, 0, 1.02, 0);
    bx(g, 0.42, 0.20, 0.42, 0x94a3b8, 0, 1.18, 0);
    bx(g, 0.10, 0.22, 0.28, 0xef4444, 0, 1.34, -0.04);
    legL = bx(g, 0.16, 0.30, 0.18, 0x1e293b, -0.12, 0.15, 0);
    legR = bx(g, 0.16, 0.30, 0.18, 0x1e293b, 0.12, 0.15, 0);
    bx(g, 0.10, 0.48, 0.40, 0xfacc15, -0.31, 0.58, 0.12);
    bx(g, 0.12, 0.34, 0.26, 0x2563eb, -0.32, 0.58, 0.12);
    swordArm.position.set(0.30, 0.62, 0.08);
    const sw = bx(swordArm, 0.08, 0.64, 0.10, 0xf1f5f9, 0, 0.24, 0.18);
    sw.rotation.x = 0.55;
    g.add(swordArm);
  } else {
    // 🗡️ 基礎 Lv1-2 新兵（天藍布甲＋圓鐵盔＋木盾＋鐵短劍）
    bx(g, 0.44, 0.52, 0.32, 0x3b82f6, 0, 0.55, 0);
    bx(g, 0.38, 0.38, 0.38, 0xfde68a, 0, 1.00, 0);
    bx(g, 0.42, 0.16, 0.42, 0x64748b, 0, 1.16, 0);
    legL = bx(g, 0.16, 0.28, 0.18, 0x1e293b, -0.12, 0.14, 0);
    legR = bx(g, 0.16, 0.28, 0.18, 0x1e293b, 0.12, 0.14, 0);
    bx(g, 0.10, 0.38, 0.32, 0xb45309, -0.29, 0.56, 0.12);
    swordArm.position.set(0.28, 0.60, 0.08);
    const sw = bx(swordArm, 0.07, 0.50, 0.08, 0xe2e8f0, 0, 0.20, 0.16);
    sw.rotation.x = 0.55;
    g.add(swordArm);
  }

  return { group: g, swordArm, offArm, legL, legR, auraRing };
}

// ---------------- 🛡️ 召喚塔 3 階進階盟友 3D 模型 ----------------
export function buildSummonerAllyModel(s) {
  const g = new THREE.Group();
  const tier = s.tier || 'vanguard';
  let swordArm = new THREE.Group();
  let offArm = null;
  let legL, legR;
  let auraRing = null;

  if (tier === 'paladin') {
    // 👑 Lv3+ 重裝聖騎士（白金大劍＋金紋巨盾＋聖光肩甲／白金披風＋頭頂聖環）
    bx(g, 0.56, 0.62, 0.42, 0xf8fafc, 0, 0.62, 0);          // 白金胸甲
    bx(g, 0.58, 0.16, 0.44, 0xfacc15, 0, 0.74, 0);          // 金紋胸帶
    bx(g, 0.22, 0.22, 0.34, 0xfde047, -0.35, 0.84, 0);      // 聖光左肩甲
    bx(g, 0.22, 0.22, 0.34, 0xfde047, 0.35, 0.84, 0);       // 聖光右肩甲
    bx(g, 0.44, 0.58, 0.08, 0xfef08a, 0, 0.58, -0.25);      // 聖金披風
    bx(g, 0.40, 0.40, 0.40, 0xe2e8f0, 0, 1.12, 0);          // 白金聖盔
    bx(g, 0.32, 0.08, 0.06, 0xfef08a, 0, 1.12, 0.20, true); // 聖光眼罩
    ring(g, 0.28, 0.03, 0xfde047, 0, 1.44, 0, 0.92);        // 頭頂聖環
    legL = bx(g, 0.19, 0.32, 0.22, 0x94a3b8, -0.14, 0.16, 0);
    legR = bx(g, 0.19, 0.32, 0.22, 0x94a3b8, 0.14, 0.16, 0);
    // 左手：金紋聖光巨盾
    offArm = new THREE.Group(); offArm.position.set(-0.36, 0.62, 0.16);
    bx(offArm, 0.12, 0.76, 0.54, 0xf8fafc, 0, 0, 0.06);
    bx(offArm, 0.14, 0.56, 0.12, 0xfacc15, -0.02, 0, 0.06, true);
    bx(offArm, 0.14, 0.12, 0.38, 0xfacc15, -0.02, 0.08, 0.06, true);
    g.add(offArm);
    // 右手：發光白金大劍
    swordArm.position.set(0.36, 0.66, 0.08);
    const gs = bx(swordArm, 0.10, 0.84, 0.14, 0xfef9c3, 0, 0.32, 0.22, true);
    gs.rotation.x = 0.52;
    bx(swordArm, 0.26, 0.08, 0.08, 0xfacc15, 0, 0.04, 0.08);
    g.add(swordArm);
    auraRing = ring(g, 0.54, 0.04, 0xfde047, 0, 0.06, 0, 0.7);
  } else if (tier === 'blademaster') {
    // ⚔️ Lv2 雙持劍士（青金雙劍＋羽飾盔＋高攻速流線青甲）
    bx(g, 0.46, 0.54, 0.34, 0x0ea5e9, 0, 0.56, 0);          // 青藍輕甲
    bx(g, 0.48, 0.12, 0.36, 0xfacc15, 0, 0.66, 0);          // 金飾腰帶
    bx(g, 0.36, 0.44, 0.06, 0x38bdf8, 0, 0.52, -0.20);      // 青藍飄帶
    bx(g, 0.38, 0.38, 0.38, 0xfde68a, 0, 1.02, 0);
    bx(g, 0.42, 0.20, 0.42, 0x0369a1, 0, 1.18, 0);
    bx(g, 0.10, 0.24, 0.32, 0x38bdf8, 0, 1.36, -0.04, true);// 青金羽飾
    legL = bx(g, 0.16, 0.30, 0.18, 0x0f172a, -0.12, 0.15, 0);
    legR = bx(g, 0.16, 0.30, 0.18, 0x0f172a, 0.12, 0.15, 0);
    // 右劍
    swordArm.position.set(0.30, 0.62, 0.08);
    const sR = bx(swordArm, 0.07, 0.68, 0.10, 0x7dd3fc, 0, 0.26, 0.18, true);
    sR.rotation.x = 0.55;
    g.add(swordArm);
    // 左劍
    offArm = new THREE.Group(); offArm.position.set(-0.30, 0.62, 0.08);
    const sL = bx(offArm, 0.07, 0.68, 0.10, 0xfde047, 0, 0.26, 0.18, true);
    sL.rotation.x = 0.55;
    g.add(offArm);
    auraRing = ring(g, 0.46, 0.03, 0x38bdf8, 0, 0.06, 0, 0.6);
  } else {
    // 🛡️ Lv1 盾衛（藍銀方盾＋短劍＋鐵盔＋召喚徽記）
    bx(g, 0.46, 0.54, 0.34, 0x0284c7, 0, 0.56, 0);
    bx(g, 0.38, 0.38, 0.38, 0xfde68a, 0, 1.02, 0);
    bx(g, 0.42, 0.18, 0.42, 0xcbd5e1, 0, 1.18, 0);
    bx(g, 0.10, 0.16, 0.22, 0x38bdf8, 0, 1.32, -0.02, true);
    legL = bx(g, 0.16, 0.30, 0.18, 0x1e293b, -0.12, 0.15, 0);
    legR = bx(g, 0.16, 0.30, 0.18, 0x1e293b, 0.12, 0.15, 0);
    bx(g, 0.10, 0.48, 0.42, 0xcbd5e1, -0.31, 0.58, 0.12);   // 藍銀方盾
    bx(g, 0.12, 0.32, 0.26, 0x38bdf8, -0.32, 0.58, 0.12, true);
    swordArm.position.set(0.30, 0.62, 0.08);
    const sw = bx(swordArm, 0.07, 0.54, 0.09, 0xe2e8f0, 0, 0.22, 0.16);
    sw.rotation.x = 0.55;
    g.add(swordArm);
    auraRing = ring(g, 0.42, 0.03, 0x38bdf8, 0, 0.06, 0, 0.5);
  }

  return { group: g, swordArm, offArm, legL, legR, auraRing };
}

// ---------------- ⛏️ 挖礦塔 3D 模型 ----------------
export function buildMinerTowerParts(g, head, branch = null) {
  const accent = branch === 'b' ? 0x38bdf8 : 0xfbbf24;
  // 黃黑工業警示底座
  bx(g, 1.85, 0.30, 1.85, 0x1f2937, 0, 0.15, 0);
  bx(g, 1.65, 0.26, 1.65, 0xf59e0b, 0, 0.42, 0);
  // 黑黃警示條紋
  bx(g, 1.68, 0.12, 0.22, 0x111827, 0, 0.42, 0.76);
  bx(g, 1.68, 0.12, 0.22, 0x111827, 0, 0.42, -0.76);
  // 四角礦井鋼骨支架
  for (const sx of [-0.62, 0.62]) {
    for (const sz of [-0.62, 0.62]) {
      bx(g, 0.18, 1.85, 0.18, 0x475569, sx, 1.45, sz);
    }
  }
  // 頂部橫樑與護罩
  bx(g, 1.45, 0.18, 1.45, 0x334155, 0, 2.38, 0);
  bx(g, 1.10, 0.22, 1.10, 0xf59e0b, 0, 2.58, 0);
  if (branch === 'b') {
    // 建材精煉雙側能量罐
    bx(g, 0.32, 0.90, 0.32, 0x38bdf8, -0.82, 1.25, 0, true);
    bx(g, 0.32, 0.90, 0.32, 0x38bdf8, 0.82, 1.25, 0, true);
  }
  // 旋轉鑽頭（放在 head 裡，每幀旋轉）
  const drill = new THREE.Group();
  drill.position.set(0, 1.25, 0);
  bx(drill, 0.56, 0.40, 0.56, 0x94a3b8, 0, 0.45, 0);
  bx(drill, 0.44, 0.42, 0.44, 0xcbd5e1, 0, 0.05, 0);
  bx(drill, 0.30, 0.40, 0.30, 0xe2e8f0, 0, -0.34, 0);
  bx(drill, 0.16, 0.30, 0.16, accent, 0, -0.66, 0, true);
  head.add(drill);
  // 頂部發光金色能量礦燈
  const lamp = bx(head, 0.54, 0.54, 0.54, accent, 0, 2.95, 0, true);
  const halo = ring(head, 0.62, 0.05, accent, 0, 2.95, 0, 0.85);
  return { drill, lamp, halo };
}

// ---------------- 🛡️ 召喚塔 3D 模型 ----------------
export function buildSummonerTowerParts(g, head, branch = null) {
  const mainCol = branch === 'b' ? 0xf43f5e : branch === 'a' ? 0xfde047 : 0x38bdf8;
  const trimCol = branch === 'b' ? 0xfbbf24 : 0xfacc15;
  // 藍金石造召喚祭壇底座
  bx(g, 1.90, 0.28, 1.90, 0x334155, 0, 0.14, 0);
  bx(g, 1.66, 0.34, 1.66, 0x1e3a8a, 0, 0.44, 0);
  bx(g, 1.72, 0.10, 1.72, trimCol, 0, 0.62, 0);
  // 雙側藍金傳送門石柱
  bx(g, 0.34, 2.05, 0.44, 0x1d4ed8, -0.68, 1.62, 0);
  bx(g, 0.34, 2.05, 0.44, 0x1d4ed8, 0.68, 1.62, 0);
  bx(g, 1.80, 0.28, 0.52, trimCol, 0, 2.72, 0);
  // 雙側軍旗
  bx(g, 0.08, 1.25, 0.08, 0xe2e8f0, -0.82, 2.70, 0.30);
  bx(g, 0.48, 0.32, 0.06, mainCol, -0.58, 3.05, 0.30, true);
  bx(g, 0.08, 1.25, 0.08, 0xe2e8f0, 0.82, 2.70, 0.30);
  bx(g, 0.48, 0.32, 0.06, mainCol, 0.58, 3.05, 0.30, true);
  // 中央發光傳送門核心與旋轉光環
  const portal = new THREE.Mesh(
    new THREE.TorusGeometry(0.56, 0.08, 8, 24),
    glow(mainCol, 0.92)
  );
  portal.position.set(0, 1.68, 0);
  head.add(portal);
  const portalCore = bx(head, 0.72, 1.15, 0.10, mainCol, 0, 1.68, 0, true);
  portalCore.material.transparent = true;
  portalCore.material.opacity = 0.48;
  // 頂部召喚水晶尖塔
  const crystal = bx(head, 0.42, 0.64, 0.42, mainCol, 0, 3.22, 0, true);
  crystal.rotation.y = Math.PI / 4;
  return { portal, portalCore, crystal };
}


// ---------------- 🦸 英雄塔：全新純方塊英雄模型（基礎＋A/B/C/D），每個可動部位合併為單一頂點色網格 ----------------
const heroMatCache = { solid: null, glow: null };
function heroSolidMat() {
  if (!heroMatCache.solid) heroMatCache.solid = new THREE.MeshLambertMaterial({ color: 0xffffff, vertexColors: true });
  return heroMatCache.solid;
}
function heroGlowMat() {
  if (!heroMatCache.glow) heroMatCache.glow = new THREE.MeshBasicMaterial({ color: 0xffffff, vertexColors: true });
  return heroMatCache.glow;
}
// parts: [{w,h,d,color,x,y,z,rx,ry,rz,glow}]
function heroMergedMesh(parts, glow) {
  const list = parts.filter((p) => !!p.glow === glow);
  if (!list.length) return null;
  const pos = [], nor = [], col = [];
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Color();
  const nm = new THREE.Matrix3();
  for (const p of list) {
    const geo = new THREE.BoxGeometry(p.w, p.h, p.d);
    e.set(p.rx || 0, p.ry || 0, p.rz || 0);
    q.setFromEuler(e);
    m4.compose(new THREE.Vector3(p.x || 0, p.y || 0, p.z || 0), q, new THREE.Vector3(1, 1, 1));
    nm.getNormalMatrix(m4);
    const gp = geo.attributes.position, gn = geo.attributes.normal;
    const idx = geo.index;
    c.setHex(p.color);
    for (let i = 0; i < idx.count; i++) {
      const vi = idx.getX(i);
      v.fromBufferAttribute(gp, vi).applyMatrix4(m4);
      n.fromBufferAttribute(gn, vi).applyMatrix3(nm).normalize();
      pos.push(v.x, v.y, v.z); nor.push(n.x, n.y, n.z); col.push(c.r, c.g, c.b);
    }
    geo.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const mesh = new THREE.Mesh(g, glow ? heroGlowMat() : heroSolidMat());
  mesh.castShadow = !glow;
  mesh.receiveShadow = false;
  mesh.userData.heroMerged = true;
  return mesh;
}
function heroPart(parts) {
  const grp = new THREE.Group();
  const a = heroMergedMesh(parts, false); if (a) grp.add(a);
  const b = heroMergedMesh(parts, true); if (b) grp.add(b);
  return grp;
}
const B = (w, h, d, color, x, y, z, extra) => ({ w, h, d, color, x, y, z, ...(extra || {}) });

export function buildHeroModel(s) {
  const branch = ['a', 'b', 'c', 'd'].includes(s.branch) ? s.branch : '';
  const lv = Number(s.level) || 1;
  const root = new THREE.Group();
  root.name = 'heroModel_' + (branch || 'base');
  const body = [], head = [], armR = [], armL = [], legLp = [], legRp = [], cape = [];

  // 共用骨架：高大英挺的比例（整體再放大 1.35 倍）
  const skin = 0xf6cfa4;
  const trim = branch === 'a' ? 0xf6c945 : branch === 'b' ? 0x67e8f9 : branch === 'c' ? 0xc4b5fd : branch === 'd' ? 0xfb923c : 0xfacc15;
  const armor = branch === 'a' ? 0xf1f5f9 : branch === 'b' ? 0x0e7490 : branch === 'c' ? 0x4c1d95 : branch === 'd' ? 0x450a0a : 0x1e40af;
  const armorD = branch === 'a' ? 0xcbd5e1 : branch === 'b' ? 0x155e75 : branch === 'c' ? 0x2e1065 : branch === 'd' ? 0x1c0505 : 0x172554;
  const capeCol = branch === 'a' ? 0xf8fafc : branch === 'b' ? 0x06b6d4 : branch === 'c' ? 0x7c3aed : branch === 'd' ? 0xb91c1c : 0xdc2626;
  const capeIn = branch === 'a' ? 0xfde68a : branch === 'b' ? 0xa5f3fc : branch === 'c' ? 0xddd6fe : branch === 'd' ? 0xf97316 : 0xfca5a5;

  // 軀幹
  body.push(B(0.62, 0.62, 0.40, armor, 0, 0.98, 0));
  body.push(B(0.66, 0.12, 0.44, trim, 0, 0.70, 0));            // 腰帶
  body.push(B(0.18, 0.18, 0.06, trim, 0, 1.02, 0.21, { glow: true })); // 胸前徽章
  body.push(B(0.50, 0.26, 0.34, armorD, 0, 0.56, 0));          // 裙甲
  // 肩甲（厚實外擴）
  body.push(B(0.30, 0.24, 0.42, trim, -0.46, 1.24, 0));
  body.push(B(0.30, 0.24, 0.42, trim, 0.46, 1.24, 0));
  body.push(B(0.22, 0.10, 0.34, armorD, -0.48, 1.40, 0));
  body.push(B(0.22, 0.10, 0.34, armorD, 0.48, 1.40, 0));
  if (lv >= 5 || branch) {
    // 升級／分支後加上金色肩刺與背飾，體現成長
    body.push(B(0.10, 0.22, 0.10, trim, -0.52, 1.50, 0));
    body.push(B(0.10, 0.22, 0.10, trim, 0.52, 1.50, 0));
  }
  // 披風：從肩後往外、往下飄（外傾角度，不貼身體）
  cape.push(B(0.70, 0.30, 0.08, capeCol, 0, 1.18, -0.26));
  cape.push(B(0.78, 0.62, 0.07, capeCol, 0, 0.78, -0.40, { rx: 0.32 }));
  cape.push(B(0.86, 0.46, 0.06, capeCol, 0, 0.30, -0.62, { rx: 0.42 }));
  cape.push(B(0.60, 0.50, 0.03, capeIn, 0, 0.74, -0.35, { rx: 0.32 }));
  cape.push(B(0.16, 0.12, 0.12, trim, -0.34, 1.26, -0.24));
  cape.push(B(0.16, 0.12, 0.12, trim, 0.34, 1.26, -0.24));

  // 腿
  legLp.push(B(0.22, 0.46, 0.26, armorD, 0, -0.23, 0));
  legLp.push(B(0.26, 0.14, 0.34, 0x1f2937, 0, -0.44, 0.04));
  legLp.push(B(0.24, 0.12, 0.28, trim, 0, -0.06, 0));
  legRp.push(B(0.22, 0.46, 0.26, armorD, 0, -0.23, 0));
  legRp.push(B(0.26, 0.14, 0.34, 0x1f2937, 0, -0.44, 0.04));
  legRp.push(B(0.24, 0.12, 0.28, trim, 0, -0.06, 0));

  // 手臂
  armR.push(B(0.20, 0.46, 0.22, armor, 0, -0.22, 0));
  armR.push(B(0.22, 0.14, 0.24, skin, 0, -0.48, 0.02));
  armL.push(B(0.20, 0.46, 0.22, armor, 0, -0.22, 0));
  armL.push(B(0.22, 0.14, 0.24, skin, 0, -0.48, 0.02));

  // 頭部與頭盔（各分支完全不同的輪廓）
  head.push(B(0.44, 0.42, 0.42, skin, 0, 0.20, 0));
  if (branch === 'a') {
    // 鐵壁聖騎：白金翼盔＋金色面甲十字
    head.push(B(0.50, 0.30, 0.48, 0xf8fafc, 0, 0.40, -0.01));
    head.push(B(0.52, 0.10, 0.50, 0xf6c945, 0, 0.28, 0));
    head.push(B(0.08, 0.26, 0.04, 0xf6c945, 0, 0.18, 0.22));
    head.push(B(0.30, 0.06, 0.04, 0x0f172a, 0, 0.22, 0.215));
    head.push(B(0.08, 0.34, 0.30, 0xfde68a, -0.30, 0.52, -0.02, { rz: 0.5 }));
    head.push(B(0.08, 0.34, 0.30, 0xfde68a, 0.30, 0.52, -0.02, { rz: -0.5 }));
    head.push(B(0.12, 0.12, 0.12, 0x60a5fa, 0, 0.60, 0.10, { glow: true }));
  } else if (branch === 'b') {
    // 狂風劍聖：青色束髮＋銀色額帶＋飄帶
    head.push(B(0.48, 0.16, 0.46, 0x155e75, 0, 0.40, 0));
    head.push(B(0.50, 0.07, 0.48, 0xe2e8f0, 0, 0.32, 0));
    head.push(B(0.16, 0.26, 0.16, 0x22d3ee, 0, 0.58, -0.06));
    head.push(B(0.10, 0.10, 0.46, 0x67e8f9, 0.06, 0.50, -0.34, { rx: 0.3 }));
    head.push(B(0.08, 0.08, 0.40, 0xa5f3fc, -0.08, 0.44, -0.36, { rx: 0.45 }));
    head.push(B(0.30, 0.05, 0.03, 0x67e8f9, 0, 0.22, 0.215, { glow: true }));
  } else if (branch === 'c') {
    // 貫空龍騎：龍頭盔＋雙龍角＋紫色龍鱗冠
    head.push(B(0.50, 0.30, 0.48, 0x5b21b6, 0, 0.40, -0.01));
    head.push(B(0.30, 0.14, 0.22, 0x7c3aed, 0, 0.24, 0.28));   // 龍吻
    head.push(B(0.10, 0.08, 0.04, 0xfde047, -0.10, 0.26, 0.215, { glow: true }));
    head.push(B(0.10, 0.08, 0.04, 0xfde047, 0.10, 0.26, 0.215, { glow: true }));
    head.push(B(0.09, 0.40, 0.09, 0xe9d5ff, -0.24, 0.66, -0.10, { rz: 0.55, rx: -0.3 }));
    head.push(B(0.09, 0.40, 0.09, 0xe9d5ff, 0.24, 0.66, -0.10, { rz: -0.55, rx: -0.3 }));
    head.push(B(0.10, 0.18, 0.30, 0xc4b5fd, 0, 0.60, -0.08));
  } else if (branch === 'd') {
    // 炎魔狂戰：暗紅彎角盔＋烈焰鬃
    head.push(B(0.50, 0.28, 0.48, 0x1c0505, 0, 0.40, -0.01));
    head.push(B(0.52, 0.08, 0.50, 0x7f1d1d, 0, 0.26, 0));
    head.push(B(0.26, 0.06, 0.03, 0xfb923c, 0, 0.22, 0.215, { glow: true }));
    head.push(B(0.10, 0.22, 0.10, 0xf5f5f4, -0.30, 0.56, 0, { rz: 0.7 }));
    head.push(B(0.10, 0.26, 0.10, 0xf5f5f4, -0.40, 0.74, 0, { rz: 0.2 }));
    head.push(B(0.10, 0.22, 0.10, 0xf5f5f4, 0.30, 0.56, 0, { rz: -0.7 }));
    head.push(B(0.10, 0.26, 0.10, 0xf5f5f4, 0.40, 0.74, 0, { rz: -0.2 }));
    head.push(B(0.14, 0.34, 0.16, 0xf97316, 0, 0.66, -0.04, { glow: true }));
    head.push(B(0.08, 0.20, 0.10, 0xfde047, 0, 0.86, -0.06, { glow: true }));
  } else {
    // 見習英雄：藍銀盔＋金色冠飾＋紅纓
    head.push(B(0.50, 0.24, 0.48, 0x94a3b8, 0, 0.40, -0.01));
    head.push(B(0.52, 0.07, 0.50, 0xfacc15, 0, 0.28, 0));
    head.push(B(0.06, 0.20, 0.06, 0xcbd5e1, 0, 0.22, 0.22));
    head.push(B(0.12, 0.16, 0.12, 0xfacc15, 0, 0.58, 0));
    head.push(B(0.10, 0.30, 0.34, 0xef4444, 0, 0.62, -0.10));
    head.push(B(0.30, 0.05, 0.03, 0x38bdf8, 0, 0.21, 0.215, { glow: true }));
  }

  // 武器
  if (branch === 'a') {
    // 黃金巨盾＋戰鎚
    armL.push(B(0.10, 0.86, 0.66, 0xf6c945, -0.10, -0.30, 0.22));
    armL.push(B(0.06, 0.70, 0.52, 0xfef3c7, -0.16, -0.30, 0.22));
    armL.push(B(0.04, 0.50, 0.10, 0xf59e0b, -0.19, -0.30, 0.22, { glow: true }));
    armL.push(B(0.04, 0.10, 0.40, 0xf59e0b, -0.19, -0.26, 0.22, { glow: true }));
    armR.push(B(0.08, 0.80, 0.08, 0x78350f, 0, -0.30, 0.30, { rx: 1.2 }));
    armR.push(B(0.30, 0.26, 0.40, 0xf6c945, 0, -0.16, 0.66));
    armR.push(B(0.32, 0.08, 0.42, 0xfde68a, 0, -0.16, 0.66, { glow: true }));
  } else if (branch === 'b') {
    // 雙持青銀雙刃
    for (const arm of [armR, armL]) {
      arm.push(B(0.07, 0.16, 0.07, 0x334155, 0, -0.56, 0.06));
      arm.push(B(0.24, 0.05, 0.08, 0xe2e8f0, 0, -0.64, 0.08));
      arm.push(B(0.07, 0.86, 0.14, 0xcbd5e1, 0, -1.06, 0.12, { rx: 0.15 }));
      arm.push(B(0.03, 0.80, 0.05, 0x22d3ee, 0.035, -1.06, 0.18, { rx: 0.15, glow: true }));
    }
  } else if (branch === 'c') {
    // 龍紋長槍
    armR.push(B(0.07, 1.90, 0.07, 0x78350f, 0, -0.50, 0.30, { rx: 1.25 }));
    armR.push(B(0.12, 0.12, 0.16, 0xc4b5fd, 0, -0.50, 0.95));
    armR.push(B(0.10, 0.10, 0.46, 0xe2e8f0, 0, -0.50, 1.24));
    armR.push(B(0.05, 0.05, 0.30, 0xa78bfa, 0, -0.50, 1.30, { glow: true }));
    armL.push(B(0.08, 0.50, 0.40, 0x5b21b6, -0.08, -0.34, 0.16));
    armL.push(B(0.04, 0.30, 0.22, 0xc4b5fd, -0.13, -0.34, 0.16));
  } else if (branch === 'd') {
    // 烈焰巨斧
    armR.push(B(0.08, 1.30, 0.08, 0x292524, 0, -0.55, 0.22, { rx: 0.35 }));
    armR.push(B(0.08, 0.52, 0.62, 0x7f1d1d, 0, -1.02, 0.50));
    armR.push(B(0.05, 0.44, 0.10, 0xfb923c, 0, -1.02, 0.82, { glow: true }));
    armR.push(B(0.10, 0.16, 0.16, 0xf97316, 0, -0.78, 0.36, { glow: true }));
    armR.push(B(0.08, 0.52, 0.62, 0x991b1b, 0, -1.02, 0.02));
    armR.push(B(0.05, 0.44, 0.10, 0xfb923c, 0, -1.02, -0.30, { glow: true }));
    armL.push(B(0.24, 0.20, 0.26, 0x7f1d1d, 0, -0.30, 0));
  } else {
    // 見習英雄：闊劍＋小圓盾
    armR.push(B(0.07, 0.18, 0.07, 0x78350f, 0, -0.56, 0.06));
    armR.push(B(0.26, 0.06, 0.08, 0xfacc15, 0, -0.66, 0.08));
    armR.push(B(0.09, 0.90, 0.16, 0xe2e8f0, 0, -1.12, 0.12, { rx: 0.12 }));
    armR.push(B(0.04, 0.80, 0.05, 0x93c5fd, 0, -1.10, 0.20, { rx: 0.12, glow: true }));
    armL.push(B(0.08, 0.52, 0.46, 0x1d4ed8, -0.10, -0.32, 0.16));
    armL.push(B(0.04, 0.36, 0.30, 0xfacc15, -0.15, -0.32, 0.16));
    armL.push(B(0.03, 0.14, 0.14, 0xfde68a, -0.17, -0.32, 0.16, { glow: true }));
  }

  const bodyG = heroPart(body); root.add(bodyG);
  const capeG = heroPart(cape); capeG.name = 'heroCape'; root.add(capeG);
  const headG = heroPart(head); headG.position.set(0, 1.30, 0); root.add(headG);
  const swordArm = heroPart(armR); swordArm.position.set(0.46, 1.20, 0); root.add(swordArm);
  const offArm = heroPart(armL); offArm.position.set(-0.46, 1.20, 0); root.add(offArm);
  const legL = heroPart(legLp); legL.position.set(-0.16, 0.50, 0); root.add(legL);
  const legR = heroPart(legRp); legR.position.set(0.16, 0.50, 0); root.add(legR);
  root.scale.setScalar(1.35);
  root.userData.heroCape = capeG;
  return { group: root, swordArm, offArm, legL, legR, auraRing: null, cape: capeG };
}
