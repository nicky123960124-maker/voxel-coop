// ⭐ Lv.5 雙分支形態專屬 3D 外型
// 每個有 Lv.5 雙分支的防禦塔，分支 A / B 各有一套獨立的高階體素模型。
// 對外 API：window.TowerBranchModels.buildBranchTowerMesh(type, branch) / animateBranchTower(model, dt, elapsed)
import * as THREE from 'three';

const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cone4: new THREE.ConeGeometry(0.5, 1, 4),
  cone6: new THREE.ConeGeometry(0.5, 1, 6),
  cyl8: new THREE.CylinderGeometry(0.5, 0.5, 1, 8),
  octa: new THREE.OctahedronGeometry(0.5, 0),
};
const MATS = new Map();
function mat(color, emissive = 0x000000, ei = 0, opts = null) {
  const key = color + '|' + emissive + '|' + ei + '|' + (opts ? JSON.stringify(opts) : '');
  let m = MATS.get(key);
  if (!m) {
    // 與遊戲原本塔一致使用 Lambert 光照，避免 PBR 材質在場景光源下偏暗
    const p = { color, emissive, emissiveIntensity: ei };
    if (opts) Object.assign(p, opts);
    m = new THREE.MeshLambertMaterial(p);
    m.userData.shared = true; // 共用材質：game.js disposeObject3D 不釋放
    MATS.set(key, m);
  }
  return m;
}
function glow(color, opacity = 0.8) {
  const key = 'glow|' + color + '|' + opacity;
  let m = MATS.get(key);
  if (!m) { m = new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 }); m.userData.shared = true; MATS.set(key, m); }
  return m;
}
function bx(parent, w, h, d, color, x, y, z, emissive = 0, ei = 0, opts = null) {
  const m = new THREE.Mesh(GEO.box, mat(color, emissive, ei, opts));
  m.scale.set(w, h, d); m.position.set(x, y, z);
  const big = (w * h * d) >= 0.14;
  m.castShadow = big; m.receiveShadow = big;
  parent.add(m); return m;
}
function gb(parent, w, h, d, color, x, y, z, opacity = 1) {
  const m = new THREE.Mesh(GEO.box, glow(color, opacity));
  m.scale.set(w, h, d); m.position.set(x, y, z); parent.add(m); return m;
}
function geoMesh(parent, geo, material, x, y, z, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.castShadow = true; parent.add(m); return m;
}
const torusGeoCache = new Map();
function sharedTorusGeo(r, tube, seg) {
  const k = r + '|' + tube + '|' + seg;
  let g = torusGeoCache.get(k);
  if (!g) { g = new THREE.TorusGeometry(r, tube, 6, seg); torusGeoCache.set(k, g); }
  return g;
}
function ring(parent, r, tube, color, x, y, z, opacity = 0.9, seg = 24) {
  const m = new THREE.Mesh(sharedTorusGeo(r, tube, seg), glow(color, opacity));
  m.rotation.x = Math.PI / 2; m.position.set(x, y, z); parent.add(m); return m;
}
const _upY = new THREE.Vector3(0, 1, 0);
const _aimTmp = new THREE.Vector3();
// 讓錐體尖端朝向水平方向 (dx, dz)
function aimCone(mesh, dx, dz) { mesh.rotation.set(0, 0, 0); _aimTmp.set(dx, 0, dz).normalize(); mesh.quaternion.setFromUnitVectors(_upY, _aimTmp); }

function ctx(type, branch) {
  const root = new THREE.Group();
  const head = new THREE.Group();
  root.add(head);
  const model = { type, branch, root, head, muzzles: [], spinParts: [], spikeGroup: null, flagMesh: null, anims: [], badgeY: 3.4 };
  model.addMuzzle = (x, y, z) => { const m = new THREE.Object3D(); m.position.set(x, y, z); head.add(m); model.muzzles.push(m); };
  model.spin = (mesh, speed, axis = 'y') => { model.spinParts.push({ mesh, speed, axis }); };
  model.float = (mesh, amp = 0.08, speed = 2, phase = 0) => { model.anims.push({ kind: 'float', mesh, amp, speed, phase, base: mesh.position.y }); };
  model.pulse = (mesh, amp = 0.12, speed = 4, phase = 0) => { model.anims.push({ kind: 'pulse', mesh, amp, speed, phase, base: mesh.scale.clone() }); };
  model.orbit = (grp, speed) => { model.anims.push({ kind: 'orbit', mesh: grp, speed }); };
  return model;
}

// 共用底座：多層裝甲平台（比原版更厚重，帶分支代表色能量線）
function armoredBase(root, accent, opts = {}) {
  const dark = opts.dark ?? 0x1f2937, mid = opts.mid ?? 0x374151, plate = opts.plate ?? 0x4b5563;
  bx(root, 2.0, 0.22, 2.0, dark, 0, 0.11, 0);
  bx(root, 1.86, 0.3, 1.86, plate, 0, 0.36, 0);
  bx(root, 1.9, 0.06, 1.9, accent, 0, 0.3, 0, accent, 0.9);
  for (const [cx, cz] of [[-0.82, -0.82], [0.82, -0.82], [-0.82, 0.82], [0.82, 0.82]]) {
    const c = bx(root, 0.42, 0.5, 0.42, mid, cx, 0.46, cz); c.rotation.y = Math.PI / 4;
    gb(root, 0.14, 0.14, 0.14, accent, cx, 0.76, cz);
  }
  bx(root, 1.34, 0.62, 1.34, mid, 0, 0.8, 0);
  bx(root, 1.44, 0.1, 1.44, dark, 0, 1.14, 0);
  bx(root, 1.2, 0.06, 1.2, accent, 0, 1.2, 0, accent, 0.7);
}

// 🔫 機槍塔 — 🔩 穿甲連射：長管磁軌穿甲砲
function mg_a(m) {
  const A = 0x38bdf8;
  armoredBase(m.root, A, { plate: 0x64748b, mid: 0x475569 });
  const h = m.head; h.position.y = 1.2;
  bx(h, 1.1, 0.6, 1.2, 0x475569, 0, 0.32, -0.05);
  bx(h, 1.2, 0.16, 0.9, 0x475569, 0, 0.68, -0.1);
  for (const s of [-1, 1]) {
    const w = bx(h, 0.16, 0.7, 1.0, 0x64748b, s * 0.64, 0.4, -0.05); w.rotation.z = s * -0.18;
    gb(h, 0.06, 0.4, 0.7, A, s * 0.72, 0.42, 0.0);
  }
  bx(h, 0.3, 0.3, 2.3, 0x334155, 0, 0.42, 1.1);
  bx(h, 0.12, 0.34, 2.1, A, 0, 0.42, 1.1, A, 1.4);
  for (const z of [0.45, 0.95, 1.45, 1.95]) bx(h, 0.46, 0.46, 0.12, 0x64748b, 0, 0.42, z);
  bx(h, 0.4, 0.4, 0.26, 0x1e293b, 0, 0.42, 2.3);
  const tip = gb(h, 0.18, 0.18, 0.08, 0xbae6fd, 0, 0.42, 2.45); m.pulse(tip, 0.25, 7);
  bx(h, 0.5, 0.5, 0.4, 0x64748b, 0, 0.5, -0.75);
  bx(h, 0.22, 0.2, 0.7, 0x334155, 0, 0.86, -0.1);
  gb(h, 0.12, 0.08, 0.06, A, 0, 0.86, 0.27);
  m.addMuzzle(0, 0.42, 2.5);
}
// 🔫 機槍塔 — 🌪️ 彈幕掃射：雙聯裝旋轉格林砲
function mg_b(m) {
  const A = 0xfbbf24;
  armoredBase(m.root, A, { plate: 0x8a847c, mid: 0x78716c });
  const h = m.head; h.position.y = 1.2;
  bx(h, 1.25, 0.62, 1.1, 0x78716c, 0, 0.34, -0.05);
  bx(h, 1.35, 0.14, 0.5, A, 0, 0.7, -0.3, A, 0.5);
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(s * 0.36, 0.42, 0.55); h.add(g);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      bx(g, 0.09, 0.09, 1.5, 0x57534e, Math.cos(a) * 0.13, Math.sin(a) * 0.13, 0.35);
    }
    bx(g, 0.36, 0.36, 0.16, 0x78716c, 0, 0, -0.3);
    bx(g, 0.34, 0.34, 0.12, A, 0, 0, 0.95);
    bx(g, 0.34, 0.34, 0.1, 0x78716c, 0, 0, 0.2);
    m.spin(g, s * 14, 'z');
    bx(h, 0.12, 0.3, 0.5, A, s * 0.62, 0.2, -0.2);
    m.addMuzzle(s * 0.36, 0.42, 1.7);
  }
  bx(h, 0.9, 0.4, 0.5, 0x57534e, 0, 0.45, -0.05);
  bx(h, 0.3, 0.26, 0.3, 0x57534e, 0, 0.82, -0.1);
  gb(h, 0.16, 0.1, 0.06, 0xfde68a, 0, 0.82, 0.07);
}

// ❄️ 寒冰塔 — 🧊 極寒冰封：冰晶王座 + 環繞冰晶
function ice_a(m) {
  const A = 0x38bdf8;
  armoredBase(m.root, A, { dark: 0x0c4a6e, mid: 0x075985, plate: 0x0369a1 });
  const h = m.head; h.position.y = 1.2;
  bx(h, 0.9, 0.3, 0.8, 0x0c4a6e, 0, 0.15, -0.05);
  bx(h, 0.9, 1.7, 0.22, 0x7dd3fc, 0, 1.1, -0.38, 0x0284c7, 0.6, { transparent: true, opacity: 0.92 });
  for (const s of [-1, 1]) {
    const wing = bx(h, 0.26, 1.3, 0.2, 0xbae6fd, s * 0.56, 0.95, -0.34, 0x0ea5e9, 0.5); wing.rotation.z = s * -0.22;
    bx(h, 0.22, 0.5, 0.6, 0x38bdf8, s * 0.5, 0.55, 0.0, 0x0284c7, 0.4);
  }
  const crown = geoMesh(h, GEO.cone4, mat(0xe0f2fe, 0x38bdf8, 1.0), 0, 2.25, -0.38, 0.5, 0.7, 0.5); crown.rotation.y = Math.PI / 4;
  const core = geoMesh(h, GEO.octa, mat(0xe0f2fe, 0x0ea5e9, 1.3), 0, 1.05, 0.05, 0.9, 1.4, 0.9);
  m.float(core, 0.1, 1.8); m.spin(core, 1.2);
  const orb = new THREE.Group(); orb.position.y = 1.1; h.add(orb);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const sh = geoMesh(orb, GEO.cone4, mat(0xbae6fd, 0x38bdf8, 0.9), Math.cos(a) * 0.85, 0, Math.sin(a) * 0.85, 0.26, 0.6, 0.26);
    sh.rotation.z = Math.PI;
  }
  m.orbit(orb, 0.9);
  const halo = ring(h, 0.86, 0.04, 0xe0f2fe, 0, 1.1, 0, 0.7); m.spin(halo, -1.4, 'z');
  m.addMuzzle(0, 1.1, 0.05);
  m.badgeY = 3.9;
}
// ❄️ 寒冰塔 — ❄️ 冰霜新星：放射狀冰晶新星陣
function ice_b(m) {
  const A = 0x818cf8;
  armoredBase(m.root, A, { dark: 0x1e1b4b, mid: 0x312e81, plate: 0x3730a3 });
  const h = m.head; h.position.y = 1.2;
  bx(h, 0.8, 0.35, 0.8, 0x312e81, 0, 0.18, 0);
  const star = new THREE.Group(); star.position.y = 0.95; h.add(star);
  const core = geoMesh(star, GEO.octa, mat(0xeef2ff, 0x818cf8, 1.4), 0, 0, 0, 1.1, 1.1, 1.1);
  m.pulse(core, 0.12, 3.5);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const long = i % 2 === 0;
    const r = long ? 0.62 : 0.5;
    const sp = geoMesh(star, GEO.cone4, mat(long ? 0xc7d2fe : 0xa5b4fc, 0x6366f1, 0.8), Math.cos(a) * r, 0, Math.sin(a) * r, 0.24, long ? 0.8 : 0.5, 0.24);
    aimCone(sp, Math.cos(a), Math.sin(a));
  }
  const up = geoMesh(star, GEO.cone4, mat(0xe0e7ff, 0x818cf8, 1.0), 0, 0.75, 0, 0.4, 0.9, 0.4); up.rotation.y = Math.PI / 4;
  const dn = geoMesh(star, GEO.cone4, mat(0xc7d2fe, 0x6366f1, 0.8), 0, -0.5, 0, 0.3, 0.5, 0.3); dn.rotation.x = Math.PI;
  m.spin(star, 0.7);
  const r1 = ring(h, 0.98, 0.045, 0xc7d2fe, 0, 0.95, 0, 0.8); r1.rotation.x = Math.PI / 2 + 0.5; m.spin(r1, 1.6, 'z');
  const r2 = ring(h, 0.98, 0.045, 0xa5b4fc, 0, 0.95, 0, 0.8); r2.rotation.x = Math.PI / 2 - 0.5; r2.rotation.y = 0.8; m.spin(r2, -1.3, 'z');
  const gr = ring(m.root, 0.98, 0.05, A, 0, 1.25, 0, 0.75); m.spin(gr, 0.5, 'z');
  m.addMuzzle(0, 1.7, 0);
}

// 💣 加農砲 — ⚡ 連發砲：三聯裝速射砲
function cannon_a(m) {
  const A = 0xfbbf24;
  armoredBase(m.root, A, { plate: 0x8a847c, mid: 0x78716c });
  const h = m.head; h.position.y = 1.2;
  bx(h, 1.3, 0.6, 1.1, 0x78716c, 0, 0.32, -0.1);
  bx(h, 1.4, 0.2, 0.4, A, 0, 0.66, -0.4);
  for (const s of [-1, 1]) bx(h, 0.18, 0.7, 0.9, 0x57534e, s * 0.7, 0.42, -0.05);
  for (const [x, y] of [[-0.36, 0.36], [0.36, 0.36], [0, 0.78]]) {
    bx(h, 0.28, 0.28, 1.6, 0x78350f, x, y, 0.75);
    bx(h, 0.36, 0.36, 0.16, 0x57534e, x, y, 1.55);
    bx(h, 0.32, 0.32, 0.1, A, x, y, 0.4);
    m.addMuzzle(x, y, 1.66);
  }
  const drum = geoMesh(h, GEO.cyl8, mat(0x57534e), 0, 0.55, -0.62, 0.8, 0.5, 0.8); drum.rotation.x = Math.PI / 2;
  m.spin(drum, 2.5, 'z');
  gb(h, 0.2, 0.1, 0.1, A, 0, 1.0, -0.2);
}
// 💣 加農砲 — 💣 重型砲：超大口徑攻城重砲
function cannon_b(m) {
  const A = 0xf97316;
  armoredBase(m.root, A, { dark: 0x57534e, plate: 0x78716c, mid: 0x57534e });
  const h = m.head; h.position.y = 1.2;
  bx(h, 1.4, 0.7, 1.3, 0x57534e, 0, 0.36, -0.1);
  for (const s of [-1, 1]) {
    bx(h, 0.22, 0.95, 1.2, 0x78716c, s * 0.74, 0.55, -0.05);
    bx(h, 0.26, 0.26, 0.26, A, s * 0.74, 1.1, -0.5, A, 0.6);
    const leg = bx(h, 0.2, 0.2, 1.0, 0x8a847c, s * 0.5, 0.1, -0.7); leg.rotation.x = 0.3;
  }
  const barrel = new THREE.Group(); barrel.position.set(0, 0.7, 0.1); barrel.rotation.x = -0.25; h.add(barrel);
  bx(barrel, 0.86, 0.86, 1.9, 0x7c2d12, 0, 0, 0.8);
  bx(barrel, 0.96, 0.96, 0.2, 0x57534e, 0, 0, 1.75);
  bx(barrel, 0.92, 0.92, 0.16, A, 0, 0, 0.5);
  bx(barrel, 0.92, 0.92, 0.16, A, 0, 0, 1.1);
  gb(barrel, 0.5, 0.5, 0.05, 0x57534e, 0, 0, 1.86);
  bx(h, 1.0, 0.3, 0.3, 0x8a847c, 0, 0.7, 0.1);
  bx(h, 0.6, 0.4, 0.5, 0x57534e, 0, 1.2, -0.55);
  const lamp = gb(h, 0.2, 0.14, 0.08, 0xfdba74, 0, 1.22, -0.28); m.pulse(lamp, 0.2, 3);
  const mz = new THREE.Object3D(); mz.position.set(0, 0, 1.95); barrel.add(mz); m.muzzles.push(mz);
}

// 🛡️ 士兵塔共用堡壘
function barracksBase(root, accent, wall, wallDark) {
  bx(root, 2.0, 0.3, 2.0, 0x374151, 0, 0.15, 0);
  bx(root, 2.02, 0.06, 2.02, accent, 0, 0.32, 0, accent, 0.8);
  bx(root, 1.7, 1.4, 1.7, wall, 0, 1.0, 0);
  bx(root, 1.74, 0.12, 1.74, wallDark, 0, 1.0, 0);
  bx(root, 0.56, 0.86, 0.1, 0x1c1208, 0, 0.75, 0.86);
}
// 🛡️ 士兵塔 — 🛡️ 鐵壁盾衛：重裝要塞 + 大盾徽記
function barracks_a(m) {
  const A = 0x60a5fa;
  barracksBase(m.root, A, 0x94a3b8, 0x64748b);
  for (const [cx, cz] of [[-0.72, -0.72], [0.72, -0.72], [-0.72, 0.72], [0.72, 0.72]]) {
    bx(m.root, 0.5, 1.9, 0.5, 0x64748b, cx, 1.1, cz);
    const top = geoMesh(m.root, GEO.cone4, mat(0x1d4ed8), cx, 2.3, cz, 0.7, 0.5, 0.7); top.rotation.y = Math.PI / 4;
  }
  for (const [cx, cz] of [[0, -0.8], [-0.8, 0], [0.8, 0]]) bx(m.root, 0.36, 0.34, 0.36, 0xcbd5e1, cx, 1.86, cz);
  bx(m.root, 0.66, 0.72, 0.08, 0x1d4ed8, 0, 1.35, 0.87);
  bx(m.root, 0.5, 0.12, 0.1, 0xe2e8f0, 0, 1.42, 0.9);
  bx(m.root, 0.12, 0.46, 0.1, 0xe2e8f0, 0, 1.34, 0.9);
  bx(m.root, 0.36, 0.2, 0.08, 0x1d4ed8, 0, 0.9, 0.87);
  bx(m.root, 0.1, 1.3, 0.1, 0xe5e7eb, 0, 2.3, 0);
  const flag = bx(m.root, 0.9, 0.5, 0.06, 0x2563eb, 0.48, 2.7, 0, 0x1e3a8a, 0.3);
  bx(m.root, 0.3, 0.3, 0.08, 0xe2e8f0, 0.42, 2.7, 0);
  m.flagMesh = flag;
  m.head.position.y = 1.6;
  m.badgeY = 3.6;
}
// 🛡️ 士兵塔 — ⚔️ 衝鋒精銳：尖刺戰堡 + 交叉巨劍
function barracks_b(m) {
  const A = 0xf43f5e;
  barracksBase(m.root, A, 0x7f1d1d, 0x450a0a);
  for (const [cx, cz] of [[-0.74, -0.74], [0.74, -0.74], [-0.74, 0.74], [0.74, 0.74]]) {
    bx(m.root, 0.42, 1.5, 0.42, 0x450a0a, cx, 1.0, cz);
    const sp = geoMesh(m.root, GEO.cone4, mat(0xe5e7eb), cx, 2.1, cz, 0.44, 0.8, 0.44); sp.rotation.y = Math.PI / 4;
    gb(m.root, 0.12, 0.12, 0.12, A, cx, 1.7, cz);
  }
  for (const [cx, cz] of [[0, -0.82], [-0.82, 0], [0.82, 0]]) {
    const s = geoMesh(m.root, GEO.cone4, mat(0xd1d5db), cx, 1.95, cz, 0.3, 0.5, 0.3); s.rotation.y = Math.PI / 4;
  }
  for (const s of [-1, 1]) {
    const sw = bx(m.root, 0.1, 0.9, 0.06, 0xf1f5f9, 0, 1.4, 0.87); sw.rotation.z = s * 0.7;
    const gd = bx(m.root, 0.3, 0.07, 0.07, 0xfbbf24, s * 0.2, 1.12, 0.88); gd.rotation.z = s * 0.7;
  }
  bx(m.root, 0.1, 1.5, 0.1, 0xe5e7eb, 0, 2.4, 0);
  const flag = bx(m.root, 1.0, 0.42, 0.06, 0xe11d48, 0.52, 2.9, 0, 0x881337, 0.3);
  bx(m.root, 0.22, 0.22, 0.08, 0xfbbf24, 0.4, 2.9, 0);
  m.flagMesh = flag;
  m.head.position.y = 1.6;
  m.badgeY = 3.8;
}

// 🌵 地刺 — ❤️ 倒鉤流血：血紅倒鉤尖刺陣
function spikes_a(m) {
  const A = 0xef4444;
  bx(m.root, 1.96, 0.12, 1.96, 0x3f0d0d, 0, 0.06, 0);
  bx(m.root, 1.8, 0.06, 1.8, 0x7f1d1d, 0, 0.14, 0);
  for (const [cx, cz] of [[-0.88, -0.88], [0.88, -0.88], [-0.88, 0.88], [0.88, 0.88]]) gb(m.root, 0.18, 0.06, 0.18, A, cx, 0.16, cz);
  const sg = new THREE.Group(); m.head.add(sg); m.spikeGroup = sg;
  const steel = mat(0xfca5a5, 0x991b1b, 0.35);
  for (let sx = -0.55; sx <= 0.56; sx += 0.55) for (let sz = -0.55; sz <= 0.56; sz += 0.55) {
    const big = sx === 0 && sz === 0;
    const sp = geoMesh(sg, GEO.cone4, steel, sx, big ? 0.5 : 0.36, sz, big ? 0.34 : 0.26, big ? 0.95 : 0.66, big ? 0.34 : 0.26);
    sp.rotation.y = Math.PI / 4;
    for (const s of [-1, 1]) {
      const barb = bx(sg, 0.16, 0.06, 0.06, 0xfecaca, sx + s * 0.1, big ? 0.55 : 0.4, sz, 0x7f1d1d, 0.3);
      barb.rotation.z = s * 0.6;
    }
  }
  m.badgeY = 1.6;
}
// 🌵 地刺 — 🌵 彈射毒刺：毒綠刺發射巢
function spikes_b(m) {
  const A = 0x4ade80;
  bx(m.root, 1.96, 0.12, 1.96, 0x14532d, 0, 0.06, 0);
  bx(m.root, 1.8, 0.08, 1.8, 0x166534, 0, 0.15, 0);
  const rim = ring(m.root, 0.9, 0.04, A, 0, 0.2, 0, 0.8); m.spin(rim, 0.8, 'z');
  const sg = new THREE.Group(); m.head.add(sg); m.spikeGroup = sg;
  const pod = geoMesh(sg, GEO.octa, mat(0x86efac, 0x22c55e, 0.9), 0, 0.42, 0, 0.8, 0.8, 0.8);
  m.pulse(pod, 0.1, 3);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const tube = new THREE.Group(); tube.position.set(Math.cos(a) * 0.45, 0.2, Math.sin(a) * 0.45); tube.rotation.y = -a + Math.PI / 2; sg.add(tube);
    const t = bx(tube, 0.22, 0.22, 0.5, 0x365314, 0, 0.12, 0.1); t.rotation.x = -0.7;
    const sp = geoMesh(tube, GEO.cone4, mat(0xbbf7d0, 0x4ade80, 0.6), 0, 0.34, 0.3, 0.18, 0.5, 0.18); sp.rotation.x = 0.87;
  }
  m.badgeY = 1.6;
}

// 🎯 狙擊雷射塔 — 🔦 貫穿死光：超長聚焦死光砲
function sniper_a(m) {
  const A = 0x38bdf8;
  armoredBase(m.root, A, { dark: 0x82f49, mid: 0xc4a6e, plate: 0x164e63 });
  const h = m.head; h.position.y = 1.2;
  bx(h, 1.0, 0.55, 1.3, 0xc4a6e, 0, 0.3, -0.2);
  bx(h, 1.1, 0.12, 0.6, A, 0, 0.62, -0.5, A, 0.6);
  bx(h, 0.34, 0.34, 2.6, 0x334155, 0, 0.42, 0.9);
  gb(h, 0.1, 0.1, 2.5, A, 0, 0.62, 0.9);
  gb(h, 0.1, 0.1, 2.5, A, 0.2, 0.42, 0.9);
  gb(h, 0.1, 0.1, 2.5, A, -0.2, 0.42, 0.9);
  for (const z of [0.3, 0.9, 1.5, 2.05]) {
    bx(h, 0.56, 0.56, 0.1, 0x155e75, 0, 0.42, z);
    gb(h, 0.6, 0.06, 0.06, 0xbae6fd, 0, 0.7, z);
  }
  const lens = geoMesh(h, GEO.octa, mat(0xe0f2fe, A, 1.6), 0, 0.42, 2.3, 0.5, 0.5, 0.7);
  m.spin(lens, 3, 'z'); m.pulse(lens, 0.15, 6);
  for (const s of [-1, 1]) {
    bx(h, 0.24, 0.4, 0.9, 0x164e63, s * 0.56, 0.36, -0.2);
    gb(h, 0.1, 0.26, 0.7, A, s * 0.7, 0.38, -0.2);
  }
  bx(h, 0.3, 0.26, 0.9, 0x82f49, 0, 0.86, -0.35);
  gb(h, 0.2, 0.1, 0.06, A, 0, 0.86, 0.12);
  m.addMuzzle(0, 0.42, 2.45);
}
// 🎯 狙擊雷射塔 — 🎯 弱點獵手：雙管獵殺狙擊砲 + 巨型瞄準鏡
function sniper_b(m) {
  const A = 0xf43f5e;
  armoredBase(m.root, A, { dark: 0x57534e, mid: 0x57534e, plate: 0x78716c });
  const h = m.head; h.position.y = 1.2;
  bx(h, 1.1, 0.55, 1.2, 0x7f1d1d, 0, 0.3, -0.15);
  for (const s of [-1, 1]) {
    bx(h, 0.2, 0.2, 2.2, 0x374151, s * 0.2, 0.4, 0.95);
    bx(h, 0.28, 0.28, 0.18, 0x57534e, s * 0.2, 0.4, 2.05);
    gb(h, 0.14, 0.14, 0.05, A, s * 0.2, 0.4, 2.16);
    const w = bx(h, 0.12, 0.5, 1.1, 0x881337, s * 0.62, 0.42, -0.1); w.rotation.z = s * -0.3;
    m.addMuzzle(s * 0.2, 0.4, 2.22);
  }
  bx(h, 0.5, 0.36, 1.0, 0x57534e, 0, 0.86, -0.05);
  const scope = geoMesh(h, GEO.cyl8, mat(0xb0b0f), 0, 0.86, 0.48, 0.46, 0.12, 0.46); scope.rotation.x = Math.PI / 2;
  const sl = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.04, 12), glow(A)); sl.rotation.x = Math.PI / 2; sl.position.set(0, 0.86, 0.55); h.add(sl);
  bx(h, 0.06, 0.6, 0.06, 0x9ca3af, 0.3, 1.2, -0.45);
  const ant = gb(h, 0.12, 0.12, 0.12, A, 0.3, 1.52, -0.45); m.pulse(ant, 0.3, 5);
  const xr = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.03, 5, 16), glow(A, 0.85)); xr.position.set(0, 0.4, 1.6); h.add(xr);
  m.spin(xr, 2.2, 'z');
}

// ✨ 光環輔助塔 — 🔆 超頻增幅：金色超頻反應爐 + 多層能量環
function aura_a(m) {
  const A = 0xfbbf24;
  armoredBase(m.root, A, { dark: 0x422006, mid: 0x713f12, plate: 0x854d0e });
  const h = m.head; h.position.y = 1.2;
  bx(h, 0.9, 0.3, 0.9, 0x713f12, 0, 0.15, 0);
  for (const [cx, cz] of [[-0.6, -0.6], [0.6, -0.6], [-0.6, 0.6], [0.6, 0.6]]) {
    bx(h, 0.18, 1.3, 0.18, 0xa16207, cx, 0.8, cz);
    gb(h, 0.22, 0.14, 0.22, 0xfde68a, cx, 1.5, cz);
  }
  const core = geoMesh(h, GEO.octa, mat(0xfef9c3, 0xf59e0b, 1.5), 0, 1.05, 0, 1.2, 1.8, 1.2);
  m.spin(core, 1.6); m.float(core, 0.08, 2.4);
  const r1 = ring(h, 0.95, 0.05, 0xfde047, 0, 1.05, 0, 0.85); m.spin(r1, 2.4, 'z');
  const r2 = ring(h, 0.8, 0.04, 0xfef08a, 0, 1.05, 0, 0.85); r2.rotation.x = 0; m.spin(r2, -2.0, 'y');
  const r3 = ring(m.root, 1.0, 0.06, A, 0, 1.26, 0, 0.8); m.spin(r3, -1.0, 'z');
  const top = geoMesh(h, GEO.cone4, mat(0xfde047, 0xf59e0b, 1.0), 0, 2.05, 0, 0.36, 0.5, 0.36); top.rotation.y = Math.PI / 4;
  m.addMuzzle(0, 1.05, 0);
}
// ✨ 光環輔助塔 — 🛡️ 守護力場：翡翠守護神殿 + 護盾穹頂
function aura_b(m) {
  const A = 0x34d399;
  armoredBase(m.root, A, { dark: 0x064e3b, mid: 0x065f46, plate: 0x047857 });
  const h = m.head; h.position.y = 1.2;
  bx(h, 1.0, 0.25, 1.0, 0x065f46, 0, 0.12, 0);
  for (const [cx, cz] of [[-0.55, -0.55], [0.55, -0.55], [-0.55, 0.55], [0.55, 0.55]]) {
    bx(h, 0.2, 1.2, 0.2, 0xd1fae5, cx, 0.85, cz);
    bx(h, 0.28, 0.1, 0.28, A, cx, 1.48, cz, A, 0.6);
  }
  bx(h, 1.5, 0.16, 1.5, 0xa7f3d0, 0, 1.6, 0);
  const roof = geoMesh(h, GEO.cone4, mat(0x10b981, 0x047857, 0.4), 0, 1.95, 0, 1.9, 0.6, 1.9); roof.rotation.y = Math.PI / 4;
  gb(h, 0.16, 0.16, 0.16, 0xd1fae5, 0, 2.32, 0);
  const gem = geoMesh(h, GEO.octa, mat(0xecfdf5, 0x10b981, 1.3), 0, 0.9, 0, 0.8, 1.1, 0.8);
  m.spin(gem, 1.0); m.float(gem, 0.07, 1.8);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.05, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: A, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }));
  dome.position.y = 0.25; h.add(dome);
  const dr = ring(h, 1.05, 0.04, 0xa7f3d0, 0, 0.27, 0, 0.85); m.spin(dr, 0.8, 'z');
  const orb = new THREE.Group(); orb.position.y = 0.7; h.add(orb);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; const rn = bx(orb, 0.14, 0.26, 0.06, 0xecfdf5, Math.cos(a) * 0.95, 0, Math.sin(a) * 0.95, A, 0.8); rn.rotation.y = -a; }
  m.orbit(orb, -0.9);
  m.addMuzzle(0, 0.9, 0);
}

// ⚡ 磁暴雷電塔 — ⚡ 高壓連鎖：主線圈 + 三叉副線圈
function tesla_a(m) {
  const A = 0x22d3ee;
  armoredBase(m.root, A, { dark: 0x083344, mid: 0x155e75, plate: 0x164e63 });
  const h = m.head; h.position.y = 1.2;
  bx(h, 0.5, 1.3, 0.5, 0xb45309, 0, 0.65, 0);
  for (const [yy, ww] of [[0.3, 0.95], [0.65, 0.85], [1.0, 0.75]]) { bx(h, ww, 0.12, ww, 0xcbd5e1, 0, yy, 0); gb(h, ww + 0.04, 0.04, ww + 0.04, A, 0, yy + 0.08, 0); }
  const orb = geoMesh(h, GEO.octa, mat(0xecfeff, 0x06b6d4, 1.5), 0, 1.6, 0, 1.2, 1.2, 1.2);
  m.spin(orb, 2.6); m.pulse(orb, 0.1, 8);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const x = Math.cos(a) * 0.78, z = Math.sin(a) * 0.78;
    bx(h, 0.2, 1.0, 0.2, 0x92400e, x, 0.5, z);
    for (const yy of [0.35, 0.65]) bx(h, 0.36, 0.08, 0.36, 0x94a3b8, x, yy, z);
    const o = gb(h, 0.26, 0.26, 0.26, 0xa5f3fc, x, 1.12, z); m.pulse(o, 0.25, 6, i * 2);
    const arc = gb(h, 0.05, 0.05, 0.8, A, x * 0.5, 1.36, z * 0.5, 0.85); arc.lookAt(new THREE.Vector3(0, 1.6, 0));
  }
  const r = ring(h, 0.62, 0.04, 0xa5f3fc, 0, 1.6, 0, 0.85); r.rotation.x = 0.6; m.spin(r, 3.4, 'z');
  m.addMuzzle(0, 1.6, 0);
}
// ⚡ 磁暴雷電塔 — 🌀 磁暴電場：紫電反應爐 + 三軸磁暴環
function tesla_b(m) {
  const A = 0xa78bfa;
  armoredBase(m.root, A, { dark: 0x2e1065, mid: 0x4c1d95, plate: 0x5b21b6 });
  const h = m.head; h.position.y = 1.2;
  bx(h, 1.1, 0.3, 1.1, 0x4c1d95, 0, 0.15, 0);
  const core = geoMesh(h, GEO.octa, mat(0xede9fe, 0x8b5cf6, 1.6), 0, 1.0, 0, 1.3, 1.3, 1.3);
  m.spin(core, -1.8); m.pulse(core, 0.14, 5);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    bx(h, 0.14, 1.4, 0.14, 0x6d28d9, Math.cos(a) * 0.8, 0.8, Math.sin(a) * 0.8);
  }
  bx(h, 1.8, 0.12, 0.3, 0x7c3aed, 0, 1.55, 0);
  bx(h, 0.3, 0.12, 1.8, 0x7c3aed, 0, 1.55, 0);
  gb(h, 0.24, 0.24, 0.24, 0xddd6fe, 0, 1.72, 0);
  const r1 = ring(h, 0.95, 0.05, 0xc4b5fd, 0, 1.0, 0, 0.9); m.spin(r1, 2.2, 'z');
  const r2 = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.05, 6, 24), glow(A, 0.9)); r2.position.y = 1.0; h.add(r2); m.spin(r2, 1.7, 'y');
  const r3 = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.05, 6, 24), glow(0xddd6fe, 0.8)); r3.position.y = 1.0; r3.rotation.y = Math.PI / 2; h.add(r3); m.spin(r3, -1.9, 'x');
  const gr = ring(m.root, 1.0, 0.05, A, 0, 1.26, 0, 0.7); m.spin(gr, 1.0, 'z');
  m.addMuzzle(0, 1.0, 0);
}

// 🛰️ 天空砲 — ☄️ 集束轟炸：3×3 多管火箭集束發射巢
function sky_a(m) {
  const A = 0xfb923c;
  armoredBase(m.root, A, { dark: 0x431407, mid: 0x7c2d12, plate: 0x8a847c });
  const h = m.head; h.position.y = 1.2;
  bx(h, 1.2, 0.4, 1.2, 0x78716c, 0, 0.2, 0);
  const pod = new THREE.Group(); pod.position.set(0, 0.4, 0); pod.rotation.x = 0.12; h.add(pod);
  bx(pod, 1.3, 1.1, 1.2, 0x8a847c, 0, 0.55, 0);
  bx(pod, 1.36, 0.14, 1.26, A, 0, 1.12, 0, A, 0.6);
  bx(pod, 1.36, 0.12, 1.26, 0x57534e, 0, 0.1, 0);
  for (let ix = -1; ix <= 1; ix++) for (let iz = -1; iz <= 1; iz++) {
    bx(pod, 0.32, 0.1, 0.32, 0x57534e, ix * 0.4, 1.2, iz * 0.36);
    const tip = geoMesh(pod, GEO.cone4, mat(ix === 0 && iz === 0 ? 0xfed7aa : 0xfdba74, A, 0.7), ix * 0.4, 1.32, iz * 0.36, 0.26, 0.26, 0.26);
    tip.rotation.y = Math.PI / 4;
  }
  for (const s of [-1, 1]) bx(h, 0.16, 0.9, 0.5, 0x7c2d12, s * 0.76, 0.6, 0);
  const mz = new THREE.Object3D(); mz.position.set(0, 1.5, 0); pod.add(mz); m.muzzles.push(mz);
  const lamp = gb(h, 0.14, 0.14, 0.14, 0xfed7aa, 0, 1.0, -0.66); m.pulse(lamp, 0.3, 4);
  m.badgeY = 3.6;
}
// 🛰️ 天空砲 — 🛰️ 軌道精準：軌道導引塔 + 雙衛星天線
function sky_b(m) {
  const A = 0x38bdf8;
  armoredBase(m.root, A, { dark: 0x0f172a, mid: 0x1e3a8a, plate: 0x1e40af });
  const h = m.head; h.position.y = 1.2;
  bx(h, 1.1, 0.4, 1.1, 0x1e3a8a, 0, 0.2, 0);
  bx(h, 0.6, 1.7, 0.6, 0xe2e8f0, 0, 1.15, 0);
  for (const yy of [0.6, 1.1, 1.6]) bx(h, 0.72, 0.12, 0.72, 0x1e40af, 0, yy, 0);
  for (const s of [-1, 1]) gb(h, 0.08, 1.6, 0.08, A, s * 0.32, 1.15, 0.32);
  bx(h, 0.8, 0.18, 0.8, 0x0f172a, 0, 2.05, 0);
  const beam = gb(h, 0.36, 0.06, 0.36, 0xbae6fd, 0, 2.16, 0); m.pulse(beam, 0.2, 5);
  for (const s of [-1, 1]) {
    bx(h, 0.1, 0.7, 0.1, 0x94a3b8, s * 0.66, 0.7, -0.2);
    const dish = new THREE.Group(); dish.position.set(s * 0.72, 1.15, -0.2); h.add(dish);
    const d = geoMesh(dish, GEO.cyl8, mat(0xbfdbfe, A, 0.3), 0, 0, 0, 0.8, 0.1, 0.8); d.rotation.x = s * 0.6; d.rotation.z = -s * 0.5;
    gb(dish, 0.08, 0.3, 0.08, A, 0, 0.16, 0);
    m.spin(dish, s * 1.4);
  }
  const orb = ring(h, 0.9, 0.035, A, 0, 1.3, 0, 0.8); orb.rotation.x = Math.PI / 2 + 1.2; m.spin(orb, 1.6, 'z');
  m.addMuzzle(0, 2.2, 0);
  m.badgeY = 3.7;
}

// 🔥 噴火槍 — 💨 爆燃推力：雙渦輪噴射引擎
function flame_a(m) {
  const A = 0xfb923c;
  armoredBase(m.root, A, { plate: 0x8a847c, mid: 0x78716c });
  const h = m.head; h.position.y = 1.2;
  bx(h, 1.2, 0.5, 1.0, 0x78716c, 0, 0.26, -0.1);
  for (const s of [-1, 1]) {
    const eng = new THREE.Group(); eng.position.set(s * 0.4, 0.6, 0.1); h.add(eng);
    const body = geoMesh(eng, GEO.cyl8, mat(0x9a3412), 0, 0, 0.2, 0.66, 1.3, 0.66); body.rotation.x = Math.PI / 2;
    const intake = geoMesh(eng, GEO.cyl8, mat(0x57534e), 0, 0, 0.9, 0.76, 0.2, 0.76); intake.rotation.x = Math.PI / 2;
    const fire = geoMesh(eng, GEO.cyl8, glow(0xfbbf24), 0, 0, 1.0, 0.5, 0.06, 0.5); fire.rotation.x = Math.PI / 2; m.pulse(fire, 0.18, 9, s);
    const fan = new THREE.Group(); fan.position.set(0, 0, -0.48); eng.add(fan);
    for (let i = 0; i < 4; i++) { const bl = bx(fan, 0.5, 0.06, 0.06, 0xd6d3d1, 0, 0, 0); bl.rotation.z = (i / 4) * Math.PI; }
    m.spin(fan, s * 16, 'z');
    bx(eng, 0.7, 0.08, 0.2, A, 0, 0.36, 0.1);
    m.addMuzzle(s * 0.4, 0.6, 1.15);
  }
  bx(h, 0.3, 0.3, 0.8, 0x57534e, 0, 1.02, -0.3);
  gb(h, 0.16, 0.16, 0.16, A, 0, 1.22, -0.3);
}
// 🔥 噴火槍 — 🌋 煉獄焦土：地獄熔爐 + 岩漿噴口
function flame_b(m) {
  const A = 0xef4444;
  armoredBase(m.root, A, { dark: 0x450a0a, mid: 0x57534e, plate: 0x3f1d1d });
  const h = m.head; h.position.y = 1.2;
  bx(h, 1.25, 0.9, 1.1, 0x57534e, 0, 0.45, -0.15);
  bx(h, 0.7, 0.5, 0.06, 0xc0a09, 0, 0.42, 0.41);
  gb(h, 0.56, 0.36, 0.04, 0xf97316, 0, 0.42, 0.45);
  for (const s of [-1, 1]) {
    bx(h, 0.3, 0.9, 0.3, 0x78716c, s * 0.42, 1.3, -0.4);
    const f = gb(h, 0.2, 0.12, 0.2, 0xfb923c, s * 0.42, 1.8, -0.4); m.pulse(f, 0.3, 6, s);
  }
  const noz = bx(h, 0.7, 0.5, 1.1, 0x57534e, 0, 0.95, 0.6); noz.rotation.x = 0.1;
  bx(h, 0.9, 0.64, 0.2, 0x7f1d1d, 0, 0.98, 1.18);
  const fl = geoMesh(h, GEO.cone6, mat(0xfde047, 0xf97316, 1.4), 0, 0.98, 1.45, 0.6, 0.6, 0.6); fl.rotation.x = Math.PI / 2; m.pulse(fl, 0.2, 10);
  for (const s of [-1, 1]) gb(h, 0.06, 0.6, 0.06, A, s * 0.64, 0.45, 0.2);
  for (const s of [-1, 1]) { const horn = geoMesh(h, GEO.cone4, mat(0x450a0a), s * 0.6, 1.1, 0.25, 0.26, 0.6, 0.26); horn.rotation.z = s * -0.5; }
  m.addMuzzle(0, 0.98, 1.6);
}

// 💜 迷惑塔 — 😈 狂亂支配：惡魔支配祭壇 + 魔眼
function charm_a(m) {
  const A = 0xf472b6;
  armoredBase(m.root, A, { dark: 0x2a0a1a, mid: 0x500724, plate: 0x701a3a });
  const h = m.head; h.position.y = 1.2;
  bx(h, 1.0, 0.3, 1.0, 0x500724, 0, 0.15, 0);
  for (const s of [-1, 1]) {
    bx(h, 0.24, 0.9, 0.24, 0x3b0764, s * 0.66, 0.6, -0.2);
    const horn = geoMesh(h, GEO.cone4, mat(0x1f0a2e, A, 0.3), s * 0.72, 1.45, -0.2, 0.34, 1.1, 0.34); horn.rotation.z = s * -0.45;
    gb(h, 0.12, 0.12, 0.12, A, s * 0.66, 1.08, -0.2);
  }
  const eye = new THREE.Group(); eye.position.y = 1.15; h.add(eye);
  geoMesh(eye, GEO.octa, mat(0xfce7f3, 0xf472b6, 0.9), 0, 0, 0, 1.5, 1.0, 0.8);
  gb(eye, 0.4, 0.66, 0.06, 0xf9a8d4, 0, 0, 0.33);
  gb(eye, 0.18, 0.46, 0.1, 0x831843, 0, 0, 0.37);
  m.float(eye, 0.1, 2.0);
  const r1 = ring(h, 0.92, 0.045, 0xf9a8d4, 0, 1.15, 0, 0.85); r1.rotation.x = Math.PI / 2 + 0.9; m.spin(r1, 1.8, 'z');
  const orb = new THREE.Group(); orb.position.y = 1.15; h.add(orb);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; geoMesh(orb, GEO.octa, mat(0xfbcfe8, 0xdb2777, 1.0), Math.cos(a) * 0.85, 0, Math.sin(a) * 0.85, 0.3, 0.4, 0.3); }
  m.orbit(orb, -1.3);
  m.addMuzzle(0, 1.15, 0.3);
}
// 💜 迷惑塔 — 🔮 心靈震盪：心靈水晶球 + 震盪波環
function charm_b(m) {
  const A = 0xc084fc;
  armoredBase(m.root, A, { dark: 0x2e1065, mid: 0x4c1d95, plate: 0x581c87 });
  const h = m.head; h.position.y = 1.2;
  bx(h, 0.9, 0.3, 0.9, 0x4c1d95, 0, 0.15, 0);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    const claw = bx(h, 0.16, 0.8, 0.16, 0xd8b4fe, Math.cos(a) * 0.5, 0.6, Math.sin(a) * 0.5); claw.rotation.z = Math.cos(a) * 0.3; claw.rotation.x = -Math.sin(a) * 0.3;
  }
  const orb = new THREE.Mesh(new THREE.SphereGeometry(0.55, 12, 10), mat(0xf3e8ff, 0xa855f7, 1.1, { transparent: true, opacity: 0.85 }));
  orb.position.y = 1.3; h.add(orb); m.float(orb, 0.08, 1.6); m.pulse(orb, 0.08, 3);
  const inner = geoMesh(h, GEO.octa, mat(0xffffff, 0xc084fc, 1.6), 0, 1.3, 0, 0.5, 0.7, 0.5); m.spin(inner, 2.0);
  m.float(inner, 0.08, 1.6);
  for (let i = 0; i < 3; i++) {
    const r = ring(h, 0.7 + i * 0.14, 0.035, i % 2 ? 0xe9d5ff : A, 0, 1.05 + i * 0.25, 0, 0.8 - i * 0.15);
    m.spin(r, (i % 2 ? -1 : 1) * (1.2 + i * 0.4), 'z');
    m.pulse(r, 0.08, 2.5, i * 1.5);
  }
  m.addMuzzle(0, 1.3, 0);
}


// 🔫 機槍塔 — ✈️ 戰鬥機：停機坪（跑道燈＋雷達＋發光 H 停機標記）
function mg_c(m) {
  const A = 0xa855f7;
  armoredBase(m.root, A, { dark: 0x1e1b4b, mid: 0x334155, plate: 0x475569 });
  const h = m.head; h.position.y = 1.18;
  bx(h, 2.0, 0.18, 2.0, 0x334155, 0, 0.09, 0);
  bx(h, 1.84, 0.04, 1.84, 0x1e293b, 0, 0.20, 0);
  gb(h, 0.16, 0.04, 1.0, 0xfde047, -0.34, 0.23, 0);
  gb(h, 0.16, 0.04, 1.0, 0xfde047, 0.34, 0.23, 0);
  gb(h, 0.72, 0.04, 0.16, 0xfde047, 0, 0.23, 0);
  ring(h, 0.78, 0.035, A, 0, 0.24, 0, 0.9);
  for (const [cx, cz] of [[-0.86, -0.86], [0.86, -0.86], [-0.86, 0.86], [0.86, 0.86]]) {
    bx(h, 0.14, 0.24, 0.14, 0x0f172a, cx, 0.22, cz);
    const l = gb(h, 0.12, 0.10, 0.12, A, cx, 0.38, cz);
    m.pulse(l, 0.35, 5, cx + cz);
  }
  bx(h, 0.38, 0.65, 0.38, 0x475569, -0.72, 0.52, -0.72);
  const dish = new THREE.Group(); dish.position.set(-0.72, 0.95, -0.72); h.add(dish);
  bx(dish, 0.42, 0.18, 0.08, 0xe2e8f0, 0, 0, 0, A, 0.5);
  m.spin(dish, 2.2);
  m.addMuzzle(0, 0.8, 0);
  m.badgeY = 3.2;
}

const BUILDERS = {
  mg: { a: mg_a, b: mg_b, c: mg_c },
  ice: { a: ice_a, b: ice_b },
  cannon: { a: cannon_a, b: cannon_b },
  barracks: { a: barracks_a, b: barracks_b },
  spikes: { a: spikes_a, b: spikes_b },
  sniper: { a: sniper_a, b: sniper_b },
  aura: { a: aura_a, b: aura_b },
  tesla: { a: tesla_a, b: tesla_b },
  sky_cannon: { a: sky_a, b: sky_b },
  flamethrower: { a: flame_a, b: flame_b },
  charm: { a: charm_a, b: charm_b },
};

export function hasBranchModel(type, branch) {
  return !!(BUILDERS[type] && (BUILDERS[type][branch] || (['a', 'b', 'c', 'd'].includes(branch) && BUILDERS[type].a)));
}
export function buildBranchTowerMesh(type, branch) {
  if (!hasBranchModel(type, branch)) return null;
  const m = ctx(type, branch);
  const SLOT_HEX = { a: 0xfbbf24, b: 0x38bdf8, c: 0xa855f7, d: 0xef4444 };
  const fn = BUILDERS[type][branch] || (branch === 'c' ? BUILDERS[type].a : BUILDERS[type].b);
  fn(m);
  const slotHex = SLOT_HEX[branch];
  if (slotHex) {
    const brRing = ring(m.root, 1.08, 0.055, slotHex, 0, 0.18, 0, 0.92, 28);
    m.spin(brRing, branch === 'c' || branch === 'd' ? -1.4 : 1.1, 'z');
    if (branch === 'c' || branch === 'd') {
      const crest = geoMesh(m.root, GEO.octa, mat(0xffffff, slotHex, 1.5), 0, (m.badgeY || 3.4) - 0.52, 0, 0.28, 0.42, 0.28);
      m.spin(crest, 2.4); m.float(crest, 0.08, 3.0);
    }
  }
  m.root.userData.branchModel = type + ':' + branch;
  return m;
}
export function animateBranchTower(model, dt, elapsed) {
  if (!model || !model.anims) return;
  for (const a of model.anims) {
    const t = elapsed * a.speed + a.phase;
    if (a.kind === 'float') a.mesh.position.y = a.base + Math.sin(t) * a.amp;
    else if (a.kind === 'pulse') { const s = 1 + Math.sin(t) * a.amp; a.mesh.scale.set(a.base.x * s, a.base.y * s, a.base.z * s); }
    else if (a.kind === 'orbit') a.mesh.rotation.y += dt * a.speed;
  }
}
export function listBranchModels() {
  const out = [];
  for (const type of Object.keys(BUILDERS)) for (const br of ['a', 'b', 'c', 'd']) out.push(type + ':' + br);
  return out;
}

const api = { hasBranchModel, buildBranchTowerMesh, animateBranchTower, listBranchModels };
if (typeof window !== 'undefined') window.TowerBranchModels = api;
export default api;
