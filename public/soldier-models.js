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
  const lvTier = (s.level || 1) >= 3 ? 'vet' : 'rec';
  return 'barracks|' + (s.branch || lvTier);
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
