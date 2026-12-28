// 🌱 難度種子作物 3D 體素模型（T-78）
// 對外 API：window.CropModels.buildPit() / buildCrop(seedId, stage) / animateCrop(group, dt, t) / disposeCrop(group)
// 座標系：group 原點在核心島地面頂面中央（y=0 為地面），作物往 +Y 生長。
// 效能：所有幾何體與材質皆為模組內共用快取（userData.shared），重建／移除時不會產生 GPU 洩漏。
import * as THREE from 'three';
// 20261224i 場景升級第 2 批：中央大樹／水晶樹／神木／無盡魔豆樹改用純體素模型（失敗時退回舊版作物造型）
import * as SceneNat from '/voxel-scene-nature.js?v=20261225a';
const VOXEL_TREE_FOR_SEED = { normal: 'plains_oak', nightmare: 'crystal_tree', hell: 'sacred_tree', beanstalk: 'beanstalk', beanstalk_nightmare: 'beanstalk', beanstalk_abyss: 'beanstalk' };

const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cone4: new THREE.ConeGeometry(0.55, 1, 4),
  cyl8: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
  cylOpen: new THREE.CylinderGeometry(1, 1.25, 1, 14, 1, true),
  ring: new THREE.RingGeometry(0.8, 1, 32),
  torus: new THREE.TorusGeometry(1, 0.06, 6, 28),
  sphere: new THREE.SphereGeometry(0.5, 10, 8),
  octa: new THREE.OctahedronGeometry(0.5, 0),
};
const MATS = new Map();
function mat(color, emissive = 0, ei = 0) {
  const key = color + '|' + emissive + '|' + ei;
  let m = MATS.get(key);
  if (!m) { m = new THREE.MeshLambertMaterial({ color, emissive, emissiveIntensity: ei }); m.userData.shared = true; MATS.set(key, m); }
  return m;
}
function glow(color, opacity = 1, additive = true) {
  const key = 'g|' + color + '|' + opacity + '|' + additive;
  let m = MATS.get(key);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1, side: THREE.DoubleSide, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending });
    m.userData.shared = true; MATS.set(key, m);
  }
  return m;
}
function bx(p, w, h, d, color, x, y, z, em = 0, ei = 0, shadow = true) {
  const m = new THREE.Mesh(GEO.box, mat(color, em, ei));
  m.scale.set(w, h, d); m.position.set(x, y, z); m.castShadow = shadow && Math.max(w, h, d) > 0.35;
  p.add(m); return m;
}
function cn(p, r, h, color, x, y, z, em = 0, ei = 0) {
  const m = new THREE.Mesh(GEO.cone4, mat(color, em, ei));
  m.scale.set(r * 1.8, h, r * 1.8); m.position.set(x, y, z); m.castShadow = h > 0.5;
  p.add(m); return m;
}
function sp(p, r, color, x, y, z, em = 0, ei = 0, sy = 1) {
  const m = new THREE.Mesh(GEO.sphere, mat(color, em, ei));
  m.scale.set(r * 2, r * 2 * sy, r * 2); m.position.set(x, y, z); m.castShadow = r > 0.3;
  p.add(m); return m;
}
function oc(p, s, color, x, y, z, em = 0, ei = 0) {
  const m = new THREE.Mesh(GEO.octa, mat(color, em, ei));
  m.scale.set(s, s * 1.5, s); m.position.set(x, y, z); m.castShadow = false;
  p.add(m); return m;
}

// ---------- 沃土土坑（木框＋石角＋深色翻土＋四角燈籠）----------
function buildPit() {
  const g = new THREE.Group();
  g.name = 'soilPit';
  const wood = 0x8a5a2b, woodD = 0x6b4220, stone = 0x9ca3af;
  // 深色鬆軟翻土
  bx(g, 3.1, 0.22, 3.1, 0x3b2414, 0, 0.08, 0, 0, 0, false);
  for (let i = -1; i <= 1; i++) {
    bx(g, 2.7, 0.14, 0.42, i === 0 ? 0x4a2e19 : 0x54351d, 0, 0.22, i * 0.85, 0, 0, false);
  }
  // 木框圍邊
  for (const [x, z, w, d] of [[0, -1.75, 3.9, 0.42], [0, 1.75, 3.9, 0.42], [-1.75, 0, 0.42, 3.1], [1.75, 0, 0.42, 3.1]]) {
    bx(g, w, 0.5, d, wood, x, 0.25, z);
    bx(g, w * 0.98, 0.08, d * 0.98, woodD, x, 0.52, z, 0, 0, false);
  }
  // 四角石柱＋小燈籠
  for (const [x, z] of [[-1.75, -1.75], [1.75, -1.75], [-1.75, 1.75], [1.75, 1.75]]) {
    bx(g, 0.62, 0.7, 0.62, stone, x, 0.35, z);
    bx(g, 0.18, 0.55, 0.18, woodD, x, 0.95, z, 0, 0, false);
    bx(g, 0.42, 0.46, 0.42, 0xfde68a, x, 1.42, z, 0xf59e0b, 1.1, false);
    bx(g, 0.52, 0.1, 0.52, woodD, x, 1.7, z, 0, 0, false);
    bx(g, 0.3, 0.12, 0.3, woodD, x, 1.16, z, 0, 0, false);
  }
  // 引導光環
  const ring = new THREE.Mesh(GEO.ring, glow(0x86efac, 0.55));
  ring.rotation.x = -Math.PI / 2; ring.scale.setScalar(2.6); ring.position.y = 0.32;
  ring.userData.guideRing = true;
  g.add(ring);
  const lamp = new THREE.PointLight(0xfcd34d, 3, 9);
  lamp.position.y = 1.8; g.add(lamp);
  g.userData.pit = true;
  return g;
}

function mound(p, s = 1) {
  sp(p, 0.75 * s, 0x5a3a1e, 0, 0.2, 0, 0, 0, 0.42);
}
function leaf(p, x, y, z, ang, len, color = 0x4ade80, tilt = 0.9) {
  const m = bx(p, 0.16, len, 0.42 * len, color, x, y, z, color, 0.15, false);
  m.rotation.y = ang; m.rotation.z = Math.cos(ang) * tilt; m.rotation.x = -Math.sin(ang) * tilt;
  return m;
}
function sparkles(p, n, radius, y0, y1, color, size = 0.16) {
  const grp = new THREE.Group();
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const m = new THREE.Mesh(GEO.octa, glow(color, 0.95));
    m.scale.setScalar(size * (0.8 + (i % 3) * 0.2));
    m.position.set(Math.cos(a) * radius, y0 + ((i * 0.37) % 1) * (y1 - y0), Math.sin(a) * radius);
    m.userData.spark = { a, r: radius, base: m.position.y, sp: 0.5 + (i % 4) * 0.15 };
    grp.add(m);
  }
  grp.userData.sparkles = true;
  p.add(grp);
  return grp;
}
function matureFx(p, topY, color = 0xfde047) {
  const beam = new THREE.Mesh(GEO.cylOpen, glow(color, 0.10));
  beam.scale.set(0.8, 16, 0.8); beam.position.y = topY + 8;
  beam.userData.beam = true;
  p.add(beam);
  const core = new THREE.Mesh(GEO.cylOpen, glow(0xfffbeb, 0.34));
  core.scale.set(0.4, 16, 0.4); core.position.y = topY + 8; core.material = glow(0xfffbeb, 0.18);
  core.visible = false;
  p.add(core);
  const halo = new THREE.Group();
  for (let i = 0; i < 2; i++) {
    const t = new THREE.Mesh(GEO.torus, glow(i ? 0xfbbf24 : 0xfef08a, 0.85));
    t.rotation.x = Math.PI / 2 + (i ? 0.35 : -0.25); t.scale.setScalar(2.2 + i * 0.7); halo.add(t);
  }
  halo.position.y = topY + 0.6; halo.userData.halo = true;
  p.add(halo);
  const dust = new THREE.Group();
  for (let i = 0; i < 18; i++) {
    const a = Math.random() * Math.PI * 2, r = 0.8 + Math.random() * 2.4;
    const m = new THREE.Mesh(GEO.box, glow(i % 3 ? 0xfef08a : 0xffffff, 0.9));
    m.scale.setScalar(0.12 + Math.random() * 0.1);
    m.position.set(Math.cos(a) * r, Math.random() * (topY + 6), Math.sin(a) * r);
    m.userData.dust = { sp: 0.6 + Math.random() * 0.8, top: topY + 6 };
    dust.add(m);
  }
  dust.userData.dustGroup = true;
  p.add(dust);
  const light = new THREE.PointLight(color, 7, 18);
  light.position.y = topY * 0.7; p.add(light);
}

// ---------- 各作物 ----------
function sprout(p, tint = 0x4ade80) {
  mound(p, 1);
  bx(p, 0.14, 0.7, 0.14, 0x65a30d, 0, 0.6, 0, 0, 0, false);
  leaf(p, 0.22, 0.85, 0, 0, 0.55, tint);
  leaf(p, -0.22, 0.8, 0, Math.PI, 0.5, tint);
  sp(p, 0.12, 0xbef264, 0, 1.0, 0, 0x84cc16, 0.4);
}

function wheat(p, stage) {
  if (stage === 1) return sprout(p, 0xa3e635);
  const stalks = stage === 2 ? 5 : stage === 3 ? 9 : 16;
  const h = stage === 2 ? 2.2 : stage === 3 ? 3.4 : 5.2;
  for (let i = 0; i < stalks; i++) {
    const a = (i / stalks) * Math.PI * 2 + (i % 2) * 0.3;
    const r = i === 0 ? 0 : 0.35 + (i % 3) * 0.32;
    const hh = h * (i === 0 ? 1 : 0.78 + ((i * 7) % 5) * 0.04);
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const lean = i === 0 ? 0 : 0.12;
    const st = bx(p, 0.13, hh, 0.13, 0xca8a04, x, hh / 2 + 0.2, z, 0, 0, false);
    st.rotation.z = -Math.cos(a) * lean; st.rotation.x = Math.sin(a) * lean;
    if (stage >= 2) {
      leaf(p, x + 0.2, hh * 0.45, z, a, 0.7, stage >= 4 ? 0xfacc15 : 0x84cc16, 0.7);
    }
    // 麥穗
    const headC = stage >= 4 ? 0xfde047 : stage === 3 ? 0xfacc15 : 0xa3e635;
    const em = stage >= 3 ? 0.45 : 0.1;
    for (let k = 0; k < (stage >= 3 ? 4 : 2); k++) {
      bx(p, 0.26, 0.3, 0.26, headC, x - Math.cos(a) * lean * hh * 0.9, hh + 0.25 + k * 0.28, z + Math.sin(a) * lean * hh * 0.9, 0xf59e0b, em, false);
    }
    cn(p, 0.12, 0.4, headC, x, hh + 0.3 + (stage >= 3 ? 4 : 2) * 0.28, z, 0xf59e0b, em);
    if (stage >= 3 && i % 2 === 0) bx(p, 0.04, 0.5, 0.04, 0xfef3c7, x + 0.1, hh + 1.2, z, 0, 0, false);
  }
  if (stage >= 3) sparkles(p, stage >= 4 ? 12 : 6, 1.9, 1.5, h + 1, 0xfef08a);
  if (stage >= 4) {
    // 金色緞帶束起的巨型麥束
    const band = new THREE.Mesh(GEO.torus, mat(0xdc2626, 0x991b1b, 0.3));
    band.rotation.x = Math.PI / 2; band.scale.setScalar(1.25); band.position.y = 1.6; p.add(band);
    matureFx(p, h + 1.5, 0xfde047);
  }
}

function pumpkin(p, stage) {
  if (stage === 1) return sprout(p, 0x86efac);
  if (stage === 2) {
    mound(p, 1.1);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const v = bx(p, 1.6, 0.12, 0.18, 0x4d7c0f, Math.cos(a) * 0.9, 0.3, Math.sin(a) * 0.9, 0, 0, false); v.rotation.y = -a;
      const lf = bx(p, 0.8, 0.1, 0.8, 0x65a30d, Math.cos(a) * 1.5, 0.42, Math.sin(a) * 1.5, 0x3f6212, 0.1, false); lf.rotation.y = a;
    }
    sp(p, 0.45, 0x84cc16, 0, 0.6, 0, 0x4d7c0f, 0.2, 0.8);
    return;
  }
  // 藤蔓
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 + 0.4;
    const v = bx(p, 1.9, 0.12, 0.16, 0x3f6212, Math.cos(a) * 1.1, 0.3, Math.sin(a) * 1.1, 0, 0, false); v.rotation.y = -a;
    bx(p, 0.7, 0.08, 0.7, 0x65a30d, Math.cos(a) * 1.9, 0.36, Math.sin(a) * 1.9, 0, 0, false);
  }
  const R = stage >= 4 ? 1.9 : 1.25;
  const body = stage >= 4 ? 0xfbbf24 : 0xd97706;
  const em = stage >= 4 ? 0.55 : 0.15;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    sp(p, R * 0.62, body, Math.cos(a) * R * 0.55, R * 0.78 + 0.2, Math.sin(a) * R * 0.55, 0xf59e0b, em, 0.85);
  }
  sp(p, R * 0.8, body, 0, R * 0.78 + 0.2, 0, 0xf59e0b, em, 0.85);
  bx(p, 0.35, 0.8, 0.35, 0x4d7c0f, 0.1, R * 1.55 + 0.3, 0, 0, 0, false);
  if (stage >= 4) {
    // 王冠＋藤蔓花＋發光
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      cn(p, 0.16, 0.6, 0xfef08a, Math.cos(a) * 0.55, R * 1.75 + 0.75, Math.sin(a) * 0.55, 0xfacc15, 0.8);
    }
    const cr = new THREE.Mesh(GEO.cyl8, mat(0xfacc15, 0xf59e0b, 0.6)); cr.scale.set(1.3, 0.3, 1.3); cr.position.y = R * 1.75 + 0.5; p.add(cr);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.2;
      for (let k = 0; k < 4; k++) {
        const aa = a + k * 1.57;
        bx(p, 0.26, 0.08, 0.26, k % 2 ? 0xfda4af : 0xfb7185, Math.cos(a) * 2.3 + Math.cos(aa) * 0.18, 0.42, Math.sin(a) * 2.3 + Math.sin(aa) * 0.18, 0xfb7185, 0.4, false);
      }
      oc(p, 0.22, 0x7dd3fc, Math.cos(a + 0.5) * (R + 0.3), R * 1.1, Math.sin(a + 0.5) * (R + 0.3), 0x38bdf8, 0.9);
    }
    sparkles(p, 12, 2.8, 0.8, R * 2 + 1, 0xfde68a);
    matureFx(p, R * 2 + 1, 0xfcd34d);
  } else {
    sparkles(p, 5, 1.8, 0.6, 2.4, 0xfde68a, 0.12);
  }
}

function treeBase(p, stage, trunkC, trunkE = 0) {
  const h = stage === 2 ? 2.4 : stage === 3 ? 3.8 : 5.4;
  bx(p, 0.9, h, 0.9, trunkC, 0, h / 2 + 0.15, 0, trunkE, trunkE ? 0.25 : 0);
  bx(p, 1.5, 0.4, 1.5, trunkC, 0, 0.3, 0);
  for (const [x, z, ry] of [[1.1, 0, 0], [-1.1, 0, 0], [0, 1.1, 1], [0, -1.1, 1]]) {
    const r = bx(p, 1.1, 0.3, 0.4, trunkC, x * 0.6, 0.25, z * 0.6); r.rotation.y = ry ? Math.PI / 2 : 0;
  }
  return h;
}
function branches(p, h, c, len = 2.2) {
  const out = [];
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const b = bx(p, len, 0.32, 0.32, c, Math.cos(a) * len * 0.5, h * 0.72, Math.sin(a) * len * 0.5);
    b.rotation.y = -a; b.rotation.z = Math.cos(a) * 0.45; b.rotation.x = -Math.sin(a) * 0.45;
    out.push([Math.cos(a) * len, h * 0.72 + len * 0.42, Math.sin(a) * len]);
  }
  return out;
}
function canopy(p, y, r, color, em, ei) {
  sp(p, r, color, 0, y, 0, em, ei, 0.8);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.5;
    sp(p, r * 0.62, color, Math.cos(a) * r * 0.75, y - r * 0.25, Math.sin(a) * r * 0.75, em, ei, 0.8);
  }
}

function crystalTree(p, stage) {
  if (stage === 1) return sprout(p, 0xc4b5fd);
  const h = treeBase(p, stage, 0x4c1d95, 0x6d28d9);
  if (stage === 2) {
    canopy(p, h + 0.6, 1.2, 0x7c3aed, 0x6d28d9, 0.35);
    oc(p, 0.35, 0xc4b5fd, 0, h + 1.7, 0, 0xa78bfa, 0.8);
    return;
  }
  const tips = branches(p, h, 0x4c1d95, stage >= 4 ? 2.8 : 2.2);
  canopy(p, h + 0.9, stage >= 4 ? 2.3 : 1.7, 0x8b5cf6, 0x7c3aed, stage >= 4 ? 0.7 : 0.45);
  tips.forEach(([x, y, z], i) => {
    canopy(p, y + 0.3, stage >= 4 ? 1.0 : 0.75, 0xa78bfa, 0x8b5cf6, 0.5);
    if (stage === 3) sp(p, 0.28, 0x6d28d9, x * 0.8, y - 0.5, z * 0.8, 0x4c1d95, 0.3);
    else {
      oc(p, 0.55, 0xe9d5ff, x * 0.85, y - 0.7, z * 0.85, 0xc084fc, 1.0);
      oc(p, 0.35, 0xf5d0fe, x * 0.6, y - 1.2, z * 1.05, 0xe879f9, 0.9);
    }
  });
  if (stage >= 4) {
    oc(p, 0.9, 0xf5d0fe, 0, h + 3.0, 0, 0xd946ef, 1.1);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      oc(p, 0.45, 0xddd6fe, Math.cos(a) * 1.6, h + 0.2, Math.sin(a) * 1.6, 0xa78bfa, 1.0);
    }
    sparkles(p, 14, 3.2, 1.5, h + 3, 0xe9d5ff);
    matureFx(p, h + 3.2, 0xd8b4fe);
  } else {
    oc(p, 0.45, 0xddd6fe, 0, h + 2.5, 0, 0xa78bfa, 0.8);
    sparkles(p, 6, 2.2, 1.2, h + 2, 0xddd6fe, 0.13);
  }
}

function sacredTree(p, stage) {
  if (stage === 1) return sprout(p, 0xfde68a);
  const h = treeBase(p, stage, 0xb45309, 0xf59e0b);
  if (stage === 2) {
    canopy(p, h + 0.6, 1.25, 0xfacc15, 0xf59e0b, 0.35);
    bx(p, 0.3, 0.3, 0.3, 0xfef9c3, 0, h + 1.8, 0, 0xfde047, 0.8, false);
    return;
  }
  const tips = branches(p, h, 0xb45309, stage >= 4 ? 3.0 : 2.3);
  canopy(p, h + 1.0, stage >= 4 ? 2.6 : 1.8, 0xfacc15, 0xd97706, stage >= 4 ? 0.3 : 0.25);
  tips.forEach(([x, y, z]) => {
    canopy(p, y + 0.3, stage >= 4 ? 1.15 : 0.8, 0xfde047, 0xd97706, 0.25);
    if (stage === 3) { // 含苞
      cn(p, 0.22, 0.5, 0xfbcfe8, x * 0.8, y - 0.3, z * 0.8, 0xf472b6, 0.4);
      sp(p, 0.2, 0xf9a8d4, x * 0.8, y - 0.05, z * 0.8, 0xf472b6, 0.5);
    } else {
      // 鑽石果實與金幣果實
      oc(p, 0.5, 0xbae6fd, x * 0.85, y - 0.75, z * 0.85, 0x38bdf8, 1.0);
      const coin = new THREE.Mesh(GEO.cyl8, mat(0xfbbf24, 0xf59e0b, 0.8));
      coin.scale.set(0.62, 0.14, 0.62); coin.rotation.x = Math.PI / 2; coin.position.set(x * 0.55, y - 1.15, z * 1.05); p.add(coin);
      for (let k = 0; k < 4; k++) {
        const aa = k * 1.57;
        bx(p, 0.3, 0.08, 0.3, 0xf9a8d4, x + Math.cos(aa) * 0.2, y + 0.9, z + Math.sin(aa) * 0.2, 0xf472b6, 0.6, false);
      }
    }
  });
  if (stage >= 4) {
    // 虹光環
    const rainbow = [0xf87171, 0xfbbf24, 0x4ade80, 0x38bdf8, 0xc084fc];
    rainbow.forEach((c, i) => {
      const t = new THREE.Mesh(GEO.torus, glow(c, 0.55, false));
      t.scale.setScalar(3.0 + i * 0.18); t.rotation.x = Math.PI / 2 + 0.9; t.rotation.z = 0.4;
      t.position.y = h + 1.2; t.userData.rainbow = i;
      p.add(t);
    });
    oc(p, 0.8, 0xffffff, 0, h + 3.4, 0, 0xfef08a, 1.2);
    sparkles(p, 16, 3.6, 1.5, h + 3.5, 0xfef9c3);
    matureFx(p, h + 3.6, 0xfef08a);
  } else sparkles(p, 6, 2.3, 1.2, h + 2, 0xfef9c3, 0.13);
}

function beanstalk(p, stage) {
  if (stage === 1) {
    sprout(p, 0x6ee7b7);
    sp(p, 0.18, 0x34d399, 0.35, 0.35, 0.2, 0x059669, 0.3);
    return;
  }
  const turns = stage === 2 ? 2.2 : stage === 3 ? 3.4 : 5;
  const h = stage === 2 ? 4.2 : stage === 3 ? 7 : 11;
  const segs = Math.round(turns * 10);
  const R = stage >= 4 ? 1.3 : 0.95;
  for (let s = 0; s < 2; s++) {
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const a = t * turns * Math.PI * 2 + s * Math.PI;
      const rr = R * (1 - t * 0.35);
      const thick = (stage >= 4 ? 0.62 : 0.46) * (1 - t * 0.3);
      bx(p, thick, thick * 1.2, thick, s ? 0x16a34a : 0x22c55e, Math.cos(a) * rr, 0.3 + t * h, Math.sin(a) * rr, 0x15803d, stage >= 3 ? 0.25 : 0.05, false);
      if (i % 5 === 2) {
        const lf = bx(p, 0.9, 0.1, 0.6, 0x4ade80, Math.cos(a) * (rr + 0.55), 0.3 + t * h, Math.sin(a) * (rr + 0.55), 0x22c55e, 0.2, false);
        lf.rotation.y = -a;
      }
      if (stage >= 3 && i % 7 === 4) oc(p, stage >= 4 ? 0.36 : 0.26, 0x6ee7b7, Math.cos(a + 0.6) * (rr + 0.3), 0.3 + t * h, Math.sin(a + 0.6) * (rr + 0.3), 0x34d399, 0.9);
    }
  }
  if (stage >= 4) {
    // 星空樹冠
    canopy(p, h + 1.0, 2.4, 0x10b981, 0x34d399, 0.5);
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      oc(p, 0.5, i % 2 ? 0xfde68a : 0xa7f3d0, Math.cos(a) * 2.2, h + 0.1 - (i % 3) * 0.4, Math.sin(a) * 2.2, 0xfbbf24, 1.0);
    }
    const star = new THREE.Mesh(GEO.octa, glow(0xfef9c3, 0.95)); star.scale.setScalar(1.2); star.position.y = h + 3.2; star.userData.spin = true; p.add(star);
    sparkles(p, 16, 2.8, 1, h + 3, 0xd1fae5);
    matureFx(p, h + 3, 0xa7f3d0);
  } else if (stage === 3) {
    canopy(p, h + 0.6, 1.4, 0x22c55e, 0x16a34a, 0.3);
    sparkles(p, 8, 2.0, 1, h + 1, 0xa7f3d0, 0.13);
  }
}

function buildCrop(seedId, stage) {
  const g = new THREE.Group();
  g.name = 'crop_' + seedId + '_' + stage;
  const s = Math.max(0, Math.min(4, stage | 0));
  if (s === 0) return g;
  const body = new THREE.Group();
  body.userData.body = true;
  g.add(body);
  const vk = VOXEL_TREE_FOR_SEED[seedId] || (seedId === 'hard' ? null : 'plains_oak');
  let usedVoxel = false;
  if (vk) {
    try {
      const tree = SceneNat.buildVoxelTree(vk, s);
      if (tree) { tree.userData.voxelTree = true; body.add(tree); usedVoxel = true; }
    } catch (e) { console.warn('[crop] 體素大樹建立失敗，改用舊版作物造型', e); }
  }
  if (!usedVoxel) {
    if (seedId === 'hard') pumpkin(body, s);
    else if (seedId === 'nightmare') crystalTree(body, s);
    else if (seedId === 'hell') sacredTree(body, s);
    else if (String(seedId || '').startsWith('beanstalk')) beanstalk(body, s);
    else wheat(body, s);
  }
  g.userData.stage = s;
  g.userData.seedId = seedId;
  return g;
}

function animateCrop(g, dt, t) {
  if (!g) return;
  g.traverse((o) => {
    const u = o.userData;
    if (u.guideRing) { const k = 1 + Math.sin(t * 2.2) * 0.06; o.scale.set(2.6 * k, 2.6 * k, 1); o.material.opacity = 0.55; }
    if (u.spark) { o.position.y = u.spark.base + Math.sin(t * 1.6 + u.spark.a * 2) * 0.25; o.rotation.y += dt * 1.5; }
    if (u.halo) { o.rotation.y += dt * 0.9; }
    if (u.rainbow !== undefined) { o.rotation.z += dt * (0.2 + u.rainbow * 0.05); }
    if (u.spin) { o.rotation.y += dt * 1.4; }
    if (u.dust) { o.position.y += dt * u.dust.sp; if (o.position.y > u.dust.top) o.position.y = 0.2; o.rotation.y += dt; }
    if (u.beam) { o.rotation.y += dt * 0.3; }
    if (u.body && g.userData.bounce > 0) { /* handled below */ }
  });
  const body = g.children.find((c) => c.userData.body);
  if (body) {
    const vt = body.children.find((c) => c.userData && c.userData.voxelTree);
    if (vt) { try { SceneNat.animateVoxelTree(vt, Number.isFinite(dt) ? dt : 0, Number.isFinite(t) ? t : 0); } catch (e) { /* ignore */ } }
  }
  if (body) {
    if (g.userData.bounce > 0) {
      g.userData.bounce = Math.max(0, g.userData.bounce - dt);
      const k = g.userData.bounce / 1.2;
      body.scale.set(1 + Math.sin(k * 28) * 0.12 * k, 1 - Math.sin(k * 28) * 0.1 * k + Math.abs(Math.sin(k * 12)) * 0.18 * k, 1 + Math.sin(k * 28) * 0.12 * k);
    } else body.scale.set(1, 1, 1);
    body.rotation.z = Math.sin(t * 1.1) * 0.015;
  }
}

function disposeCrop(g) {
  if (!g) return;
  // 20261224i 體素大樹有自己合併的幾何與專用材質，移除時一併釋放
  const vts = [];
  g.traverse((o) => { if (o.userData && o.userData.voxelTree) vts.push(o); });
  for (const vt of vts) { try { SceneNat.disposeNature(vt); } catch (e) { if (vt.parent) vt.parent.remove(vt); } }
  if (g.parent) g.parent.remove(g);
}

const CropModels = { buildPit, buildCrop, animateCrop, disposeCrop, GEO };
if (typeof window !== 'undefined') window.CropModels = CropModels;
export default CropModels;
