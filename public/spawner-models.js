// ☁️🔥 天空怪物塔／熔岩煉獄塔 3D 外觀 ＋ 20 種新怪物 3D 積木造型
import * as THREE from 'three';
// 20261224i 場景升級第 1 批：天空／熔岩怪物塔改用純體素 V2（載入失敗時自動退回舊版造型）
import * as SceneLM from '/voxel-scene-landmarks.js?v=20261225a';

const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const matCache = new Map();
function lam(c) { let m = matCache.get('l' + c); if (!m) { m = new THREE.MeshLambertMaterial({ color: c }); m.userData.shared = true; matCache.set('l' + c, m); } return m; }
function em(c, ei = 0.9) { const k = 'e' + c + '_' + ei; let m = matCache.get(k); if (!m) { m = new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: ei }); m.userData.shared = true; matCache.set(k, m); } return m; }
function bx(w, h, d, mat, x, y, z) { const m = new THREE.Mesh(boxGeo, mat); m.scale.set(w, h, d); m.position.set(x, y, z); return m; }
// 積木零件預設自動掛到目前建模中的怪物群組（呼叫端若再指定父節點，會自動改掛過去）
let autoParent = null;
const v = (w, h, d, c, x, y, z) => { const m = bx(w, h, d, lam(c), x, y, z); if (autoParent) autoParent.add(m); return m; };
const e = (w, h, d, c, x, y, z, ei) => { const m = bx(w, h, d, em(c, ei), x, y, z); if (autoParent) autoParent.add(m); return m; };

function cloudPuff(scale = 1, c = 0xf8fafc) {
  const g = new THREE.Group();
  g.add(v(1.1 * scale, 0.5 * scale, 0.8 * scale, c, 0, 0, 0));
  g.add(v(0.6 * scale, 0.45 * scale, 0.6 * scale, c, -0.25 * scale, 0.32 * scale, 0));
  g.add(v(0.5 * scale, 0.35 * scale, 0.5 * scale, 0xe0f2fe, 0.3 * scale, 0.25 * scale, 0.05 * scale));
  return g;
}
function wingPair(parent, color, y, spread, len, thick = 0.1, depth = 0.5, glow = false) {
  const mat = glow ? em(color, 0.8) : lam(color);
  const wingL = new THREE.Group(); wingL.position.set(-spread, y, 0);
  wingL.add(bx(len, thick, depth, mat, -len / 2, 0, 0));
  wingL.add(bx(len * 0.6, thick * 0.8, depth * 0.6, mat, -len * 0.75, -0.12, -0.12));
  const wingR = new THREE.Group(); wingR.position.set(spread, y, 0);
  wingR.add(bx(len, thick, depth, mat, len / 2, 0, 0));
  wingR.add(bx(len * 0.6, thick * 0.8, depth * 0.6, mat, len * 0.75, -0.12, -0.12));
  parent.add(wingL, wingR);
  parent.userData.wingL = wingL; parent.userData.wingR = wingR;
  return [wingL, wingR];
}

// ---------------- 怪物塔外觀 ----------------
export function buildSpawnerModel(kind, baseY = 0) {
  if (kind === 'sky' || kind === 'magma') {
    try {
      const v2 = kind === 'sky' ? SceneLM.buildSkySpireV2(baseY) : SceneLM.buildMagmaSpireV2(baseY);
      if (v2 && v2.userData && v2.userData.lm) { v2.userData.kind = kind; v2.userData.lmV2 = true; return v2; }
    } catch (e) { console.warn('[spawner] 體素怪物塔 V2 建立失敗，改用舊版造型', e); }
  }
  return buildSpawnerModelLegacy(kind, baseY);
}
function buildSpawnerModelLegacy(kind, baseY = 0) {
  const root = new THREE.Group();
  const anim = { rings: [], particles: [], core: null, wings: [] };
  if (kind === 'sky') {
    // 懸浮雲台
    const base = cloudPuff(2.2); base.position.y = baseY + 0.9; root.add(base);
    // 白金／青藍羽翼尖塔
    const tower = new THREE.Group();
    tower.add(v(1.5, 0.6, 1.5, 0xfef3c7, 0, baseY + 1.6, 0));
    tower.add(v(1.15, 2.6, 1.15, 0xdff4ff, 0, baseY + 3.2, 0));
    tower.add(e(0.5, 1.6, 0.08, 0x0ea5e9, 0, baseY + 3.2, 0.6, 0.9));
    tower.add(e(1.22, 0.22, 1.22, 0x38bdf8, 0, baseY + 2.6, 0, 0.8));
    tower.add(e(1.22, 0.22, 1.22, 0xfacc15, 0, baseY + 3.9, 0, 0.8));
    tower.add(v(0.8, 1.3, 0.8, 0xe0f2fe, 0, baseY + 5.1, 0));
    const tip = e(0.45, 0.9, 0.45, 0x7dd3fc, 0, baseY + 6.15, 0, 1.1); tip.rotation.y = Math.PI / 4; tower.add(tip);
    tower.add(e(0.3, 0.3, 0.3, 0xfde047, 0, baseY + 6.8, 0, 1.2));
    // 羽翼（左右三層羽毛）
    for (const s of [-1, 1]) {
      const wg = new THREE.Group(); wg.position.set(s * 0.6, baseY + 4.0, -0.2);
      for (let i = 0; i < 4; i++) {
        const f = bx(1.3 - i * 0.18, 0.16, 0.42, i % 2 ? lam(0xfde047) : lam(0x7dd3fc), s * (0.65 + i * 0.05), -i * 0.34, -i * 0.05);
        f.rotation.z = s * (0.35 + i * 0.08);
        wg.add(f);
        const edge = e(1.1 - i * 0.18, 0.06, 0.44, 0x38bdf8, s * (0.65 + i * 0.05), -i * 0.34 - 0.1, -i * 0.05, 0.7);
        edge.rotation.z = s * (0.35 + i * 0.08); wg.add(edge);
      }
      tower.add(wg); anim.wings.push({ g: wg, s });
    }
    root.add(tower); anim.core = tower;
    // 外圈旋轉白色立體雲環＋金色光環
    const cloudRing = new THREE.Group(); cloudRing.position.y = baseY + 3.0;
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const p = cloudPuff(0.85); p.position.set(Math.cos(a) * 2.9, Math.sin(i * 1.7) * 0.15, Math.sin(a) * 2.9); p.rotation.y = -a;
      cloudRing.add(p);
    }
    root.add(cloudRing); anim.rings.push({ g: cloudRing, spd: 0.35 });
    const gold = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.07, 6, 40), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
    gold.rotation.x = Math.PI / 2; gold.position.y = baseY + 4.6; root.add(gold); anim.rings.push({ g: gold, spd: -0.6 });
    const gold2 = new THREE.Mesh(new THREE.TorusGeometry(1.9, 0.05, 6, 36), new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
    gold2.rotation.x = Math.PI / 2.3; gold2.position.y = baseY + 2.2; root.add(gold2); anim.rings.push({ g: gold2, spd: 0.9 });
    // 向上升騰的氣流光柱
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.3, 7, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
    beam.position.y = baseY + 8.6; root.add(beam); anim.beam = beam;
    // 浮動羽毛／光點粒子
    for (let i = 0; i < 14; i++) {
      const feather = i % 2 === 0;
      const p = feather ? bx(0.12, 0.42, 0.05, lam(0xffffff), 0, 0, 0) : e(0.14, 0.14, 0.14, i % 4 === 1 ? 0xfde047 : 0x7dd3fc, 0, 0, 0, 1.1);
      root.add(p); anim.particles.push({ m: p, a: Math.random() * Math.PI * 2, r: 1.2 + Math.random() * 1.8, y0: Math.random(), spd: 0.35 + Math.random() * 0.4, h: 7 });
    }
    const light = new THREE.PointLight(0x7dd3fc, 12, 24); light.position.y = baseY + 4.5; root.add(light); anim.light = light;
  } else if (kind === 'magma') {
    // 黑曜石火山底座
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) root.add(v(1, 0.9, 1, Math.abs(dx) + Math.abs(dz) === 0 ? 0x1c1917 : 0x292524, dx, baseY + 0.45, dz));
    root.add(v(2.4, 0.7, 2.4, 0x1c1917, 0, baseY + 1.2, 0));
    // 火山尖塔（逐層收窄）
    const tower = new THREE.Group();
    tower.add(v(1.9, 1.4, 1.9, 0x292524, 0, baseY + 2.2, 0));
    tower.add(v(1.5, 1.6, 1.5, 0x1c1917, 0, baseY + 3.7, 0));
    tower.add(v(1.15, 1.4, 1.15, 0x292524, 0, baseY + 5.2, 0));
    tower.add(v(1.6, 0.5, 1.6, 0x0c0a09, 0, baseY + 6.1, 0)); // 火山口邊緣
    // 發光赤紅岩漿裂紋
    const cracks = [[0, 2.3, 0.96, 0.14, 1.1], [0.4, 3.6, 0.76, 0.12, 1.3], [-0.3, 5.1, 0.59, 0.1, 1.0], [0.96, 2.8, 0, 0.9, 0.12], [-0.76, 4.2, 0, 0.8, 0.1]];
    for (const [x, y, z, w, h] of cracks) {
      const c = z ? e(w, h, 0.06, 0xf97316, x, baseY + y, z, 1.2) : e(0.06, h, w, 0xef4444, x, baseY + y, z, 1.2);
      c.rotation.z = 0.25; tower.add(c);
    }
    tower.add(e(0.12, 0.9, 0.06, 0xfbbf24, -0.35, baseY + 2.0, 0.96, 1.1));
    // 頂部脈動熔岩核心
    const core = e(0.95, 0.7, 0.95, 0xff5722, 0, baseY + 6.55, 0, 1.3); tower.add(core); anim.pulse = core;
    const core2 = e(0.5, 0.6, 0.5, 0xfde047, 0, baseY + 7.05, 0, 1.4); tower.add(core2);
    root.add(tower);
    // 外圈旋轉火環
    for (const [r, y, tilt, spd, col] of [[2.7, 2.6, 0.18, 0.9, 0xff5722], [2.2, 4.4, -0.22, -1.2, 0xf97316]]) {
      const ring = new THREE.Group(); ring.position.y = baseY + y; ring.rotation.z = tilt;
      const torus = new THREE.Mesh(new THREE.TorusGeometry(r, 0.09, 6, 36), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.85 }));
      torus.rotation.x = Math.PI / 2; ring.add(torus);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; const f = e(0.26, 0.5 + (i % 3) * 0.15, 0.26, i % 2 ? 0xfbbf24 : 0xef4444, Math.cos(a) * r, 0.25, Math.sin(a) * r, 1.2); ring.add(f); }
      root.add(ring); anim.rings.push({ g: ring, spd });
    }
    // 上升火星粒子
    for (let i = 0; i < 16; i++) {
      const p = e(0.13, 0.13, 0.13, i % 3 === 0 ? 0xfde047 : 0xf97316, 0, 0, 0, 1.3);
      root.add(p); anim.particles.push({ m: p, a: Math.random() * Math.PI * 2, r: 0.6 + Math.random() * 1.6, y0: Math.random(), spd: 0.5 + Math.random() * 0.6, h: 6.5 });
    }
    const light = new THREE.PointLight(0xff5722, 14, 24); light.position.y = baseY + 5; root.add(light); anim.light = light;
  }
  root.userData.anim = anim;
  root.userData.kind = kind;
  return root;
}

export function animateSpawnerModel(root, dt, elapsed, active) {
  if (root && root.userData.lmV2) {
    const d = Number.isFinite(dt) ? dt : 0, t = Number.isFinite(elapsed) ? elapsed : 0;
    try {
      if (root.userData.lm && root.userData.lm.type === 'sky') SceneLM.animateSkySpireV2(root, d, t, !!active);
      else SceneLM.animateMagmaSpireV2(root, d, t, !!active);
    } catch (e) { /* 動畫錯誤不影響遊戲 */ }
    return;
  }
  const a = root && root.userData.anim; if (!a) return;
  for (const r of a.rings) r.g.rotation.y += dt * r.spd * (active ? 1.8 : 1);
  for (const p of a.particles) {
    p.y0 = (p.y0 + dt * p.spd * 0.35) % 1;
    const ang = p.a + elapsed * 0.6;
    p.m.position.set(Math.cos(ang) * p.r, 1.2 + p.y0 * p.h, Math.sin(ang) * p.r);
    p.m.rotation.z = ang; p.m.rotation.x = elapsed * 1.5;
    p.m.visible = p.y0 < 0.95;
  }
  for (const w of a.wings) w.g.rotation.z = w.s * Math.sin(elapsed * 1.6) * 0.12;
  if (a.core) a.core.position.y = Math.sin(elapsed * 1.4) * 0.18;
  if (a.beam) a.beam.material.opacity = 0.16 + Math.sin(elapsed * 2.2) * 0.07;
  if (a.pulse) { const s = 1 + Math.sin(elapsed * 4) * 0.12; a.pulse.scale.set(0.95 * s, 0.7 * s, 0.95 * s); }
  if (a.light) a.light.intensity = (active ? 15 : 10) + Math.sin(elapsed * 5) * 3;
}

const SKY_MOB_SCALE = 1.3;

// ---------------- 新怪物造型 ----------------
// 回傳 { shieldDome, hover, scale }
export function buildNewMobModel(m, g) {
  autoParent = g;
  try { return buildNewMobModelInner(m, g); } finally { autoParent = null; }
}
function buildNewMobModelInner(m, g) {
  const k = m.kind;
  let shieldDome = null;
  const dome = (r, color, y) => { const d = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 8), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.28, wireframe: true })); d.position.y = y; d.visible = (m.shield || 0) > 0; g.add(d); return d; };
  switch (k) {
    case 'sky_wisp': {
      const c = cloudPuff(0.8, 0x0e7490); c.position.y = 0.7; g.add(c);
      e(0.3, 0.3, 0.3, 0x7dd3fc, 0, 0.72, 0.28, 1.0);
      e(0.07, 0.09, 0.04, 0x0c4a6e, -0.12, 0.86, 0.4, 0.4); e(0.07, 0.09, 0.04, 0x0c4a6e, 0.12, 0.86, 0.4, 0.4);
      wingPair(g, 0x155e75, 0.85, 0.36, 0.5, 0.06, 0.26);
      for (const sd of [-1, 1]) { const wl = sd < 0 ? g.userData.wingL : g.userData.wingR; if (wl) wl.add(e(0.5, 0.05, 0.06, 0xfde047, sd * 0.25, 0.05, 0.14, 1.2)); }
      e(0.34, 0.34, 0.34, 0xfacc15, 0, 0.72, 0.3, 1.3);
      break; }
    case 'sky_harpy': {
      v(0.5, 0.62, 0.46, 0x1d4ed8, 0, 0.8, 0);
      v(0.46, 0.42, 0.44, 0xfef3c7, 0, 1.32, 0.04);
      e(0.08, 0.08, 0.05, 0xfacc15, -0.12, 1.36, 0.27, 1); e(0.08, 0.08, 0.05, 0xfacc15, 0.12, 1.36, 0.27, 1);
      v(0.12, 0.1, 0.26, 0xf59e0b, 0, 1.26, 0.34);
      v(0.5, 0.14, 0.18, 0xfde68a, 0, 1.56, 0);
      wingPair(g, 0x1e40af, 1.0, 0.26, 1.45, 0.08, 0.5);
      v(0.1, 0.36, 0.1, 0xf59e0b, -0.14, 0.34, 0.05); v(0.1, 0.36, 0.1, 0xf59e0b, 0.14, 0.34, 0.05);
      for (const sd of [-1, 1]) { const wl = sd < 0 ? g.userData.wingL : g.userData.wingR; if (wl) wl.add(e(1.4, 0.05, 0.08, 0xfacc15, sd * 0.72, 0.06, 0.26, 1.1)); }
      e(0.3, 0.3, 0.08, 0xfde047, 0, 0.82, 0.24, 1.1);
      break; }
    case 'sky_aegis': {
      v(0.9, 1.0, 0.7, 0x1e3a8a, 0, 0.95, 0);
      v(1.2, 0.3, 0.76, 0xfacc15, 0, 1.4, 0);
      v(0.62, 0.58, 0.6, 0x1d4ed8, 0, 1.78, 0);
      e(0.44, 0.1, 0.06, 0x38bdf8, 0, 1.8, 0.31, 1);
      v(0.7, 0.1, 0.1, 0xfacc15, 0, 2.14, 0);
      v(0.3, 0.9, 0.34, 0x1e40af, -0.66, 0.95, 0); v(0.3, 0.9, 0.34, 0x1e40af, 0.66, 0.95, 0);
      v(0.12, 1.2, 0.8, 0x0f766e, -0.92, 0.95, 0.15); e(0.14, 0.5, 0.5, 0x38bdf8, -0.99, 0.95, 0.15, 0.8);
      v(0.3, 0.44, 0.36, 0x93c5fd, -0.24, 0.22, 0); v(0.3, 0.44, 0.36, 0x93c5fd, 0.24, 0.22, 0);
      shieldDome = dome(1.35, 0x7dd3fc, 1.0);
      e(0.2, 0.2, 0.08, 0xfde047, 0, 0.95, 0.37, 1.3);
      e(0.94, 0.08, 0.74, 0xfacc15, 0, 0.5, 0, 0.9);
      break; }
    case 'sky_zephyr': {
      v(0.7, 1.05, 0.62, 0x0f766e, 0, 0.75, 0);
      v(0.5, 0.46, 0.48, 0x155e75, 0, 1.5, 0);
      e(0.09, 0.09, 0.05, 0x0369a1, -0.12, 1.52, 0.25, 0.6); e(0.09, 0.09, 0.05, 0x0369a1, 0.12, 1.52, 0.25, 0.6);
      v(0.62, 0.2, 0.6, 0x1e3a8a, 0, 1.8, 0); v(0.36, 0.36, 0.36, 0x1e40af, 0, 2.02, 0);
      v(0.1, 1.5, 0.1, 0xfef3c7, 0.58, 0.95, 0.2);
      const orb = new THREE.Group(); orb.position.set(0.58, 1.85, 0.2);
      orb.add(e(0.34, 0.34, 0.34, 0xa5f3fc, 0, 0, 0, 1.1));
      const swirl = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.04, 5, 18), new THREE.MeshBasicMaterial({ color: 0xffffff })); swirl.rotation.x = Math.PI / 2; orb.add(swirl);
      g.add(orb); g.userData.spin = orb;
      e(0.74, 0.1, 0.66, 0xfacc15, 0, 0.42, 0, 0.9);
      wingPair(g, 0x155e75, 1.05, 0.36, 0.95, 0.07, 0.36);
      for (const sd of [-1, 1]) { const wl = sd < 0 ? g.userData.wingL : g.userData.wingR; if (wl) wl.add(e(0.92, 0.05, 0.07, 0xfde047, sd * 0.47, 0.05, 0.19, 1.2)); }
      break; }
    case 'sky_glider': {
      v(0.56, 0.5, 0.9, 0x1d4ed8, 0, 0.8, 0);
      v(0.42, 0.36, 0.4, 0x7dd3fc, 0, 0.92, 0.6);
      e(0.08, 0.08, 0.05, 0x1e3a8a, -0.11, 0.96, 0.81, 0.5); e(0.08, 0.08, 0.05, 0x1e3a8a, 0.11, 0.96, 0.81, 0.5);
      const gl = v(2.9, 0.08, 0.8, 0x0e7490, 0, 1.12, -0.05); g.add(gl);
      const gl2 = v(1.6, 0.06, 0.3, 0xfde047, 0, 1.16, -0.3); g.add(gl2);
      v(0.08, 0.4, 0.5, 0x38bdf8, 0, 1.25, -0.35);
      e(2.9, 0.05, 0.08, 0xfacc15, 0, 1.17, 0.34, 1.1);
      e(0.2, 0.2, 0.2, 0xfde047, 0, 0.8, 0.47, 1.2);
      break; }
    case 'sky_valkyrie': {
      v(0.78, 0.95, 0.6, 0x1e3a8a, 0, 0.95, 0);
      e(0.3, 0.4, 0.08, 0xfacc15, 0, 1.0, 0.32, 0.9);
      v(0.56, 0.52, 0.54, 0x1d4ed8, 0, 1.7, 0);
      v(0.62, 0.2, 0.6, 0xfacc15, 0, 1.98, 0);
      for (const s of [-1, 1]) { const wf = v(0.1, 0.5, 0.3, 0xfacc15, s * 0.36, 2.12, -0.05); wf.rotation.z = -s * 0.4; g.add(wf); }
      e(0.1, 0.08, 0.05, 0x0ea5e9, -0.13, 1.72, 0.28, 1); e(0.1, 0.08, 0.05, 0x0ea5e9, 0.13, 1.72, 0.28, 1);
      v(0.26, 0.8, 0.3, 0x1e40af, -0.56, 0.98, 0); v(0.26, 0.8, 0.3, 0x1e40af, 0.56, 0.98, 0);
      e(0.08, 0.08, 1.7, 0xfde047, 0.66, 1.1, 0.5, 1.0);
      v(0.26, 0.46, 0.3, 0x93c5fd, -0.2, 0.23, 0); v(0.26, 0.46, 0.3, 0x93c5fd, 0.2, 0.23, 0);
      wingPair(g, 0x155e75, 1.3, 0.4, 1.6, 0.1, 0.55);
      for (const sd of [-1, 1]) { const wl = sd < 0 ? g.userData.wingL : g.userData.wingR; if (wl) wl.add(e(1.55, 0.05, 0.08, 0xfde047, sd * 0.8, 0.07, 0.29, 1.2)); }
      break; }
    case 'sky_stormbird': {
      v(1.1, 0.9, 1.6, 0x475569, 0, 1.1, 0);
      v(0.8, 0.6, 0.7, 0x64748b, 0, 1.7, 0.2);
      v(0.7, 0.62, 0.66, 0x0f766e, 0, 1.95, 0.95);
      v(0.2, 0.16, 0.42, 0xfacc15, 0, 1.86, 1.42);
      e(0.12, 0.1, 0.06, 0xfde047, -0.2, 2.02, 1.28, 1.2); e(0.12, 0.1, 0.06, 0xfde047, 0.2, 2.02, 1.28, 1.2);
      v(0.7, 0.12, 0.8, 0x334155, 0, 1.1, -1.1);
      wingPair(g, 0x1e3a8a, 1.45, 0.55, 2.35, 0.12, 0.9);
      for (const [x, y, z] of [[-0.5, 1.7, -0.3], [0.55, 1.6, 0.2], [0, 1.75, -0.6]]) { const bolt = e(0.1, 0.55, 0.1, 0xfde047, x, y, z, 1.3); bolt.rotation.z = 0.5; g.add(bolt); }
      const aura = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.05, 5, 20), new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.7 }));
      aura.rotation.x = Math.PI / 2; aura.position.y = 0.35; g.add(aura); g.userData.spin = aura;
      for (const sd of [-1, 1]) { const wl = sd < 0 ? g.userData.wingL : g.userData.wingR; if (wl) wl.add(e(2.3, 0.06, 0.1, 0xfacc15, sd * 1.17, 0.08, 0.46, 1.2)); }
      v(1.14, 0.2, 1.64, 0x0f766e, 0, 0.72, 0);
      break; }
    case 'sky_cloudwhale': {
      v(1.7, 1.3, 2.8, 0x1e40af, 0, 1.25, 0);
      v(1.8, 0.5, 2.4, 0x0f766e, 0, 0.6, 0.1);
      v(1.3, 0.9, 0.7, 0x1d4ed8, 0, 1.3, 1.6);
      e(0.16, 0.16, 0.06, 0x1e3a8a, -0.6, 1.45, 1.96, 0.4); e(0.16, 0.16, 0.06, 0x1e3a8a, 0.6, 1.45, 1.96, 0.4);
      v(0.3, 0.9, 0.3, 0xe0f2fe, -0.4, 2.3, -0.4); v(0.26, 0.7, 0.26, 0xe0f2fe, 0.35, 2.2, -0.2);
      const c1 = cloudPuff(0.9); c1.position.set(-0.4, 2.8, -0.4); g.add(c1);
      const c2 = cloudPuff(0.7); c2.position.set(0.35, 2.6, -0.2); g.add(c2);
      v(0.2, 0.12, 1.0, 0x60a5fa, 0, 1.2, -1.8);
      v(1.4, 0.1, 0.5, 0x1e3a8a, 0, 1.25, -2.3);
      wingPair(g, 0x155e75, 0.9, 0.85, 1.55, 0.12, 0.8);
      for (const sd of [-1, 1]) { const wl = sd < 0 ? g.userData.wingL : g.userData.wingR; if (wl) wl.add(e(1.5, 0.06, 0.1, 0xfde047, sd * 0.77, 0.08, 0.41, 1.2)); }
      e(1.74, 0.1, 0.1, 0xfacc15, 0, 1.25, 1.41, 0.9);
      break; }
    case 'sky_seraph': {
      v(0.66, 1.1, 0.56, 0x0f766e, 0, 0.85, 0);
      e(0.7, 0.12, 0.6, 0xfbbf24, 0, 1.1, 0, 0.8);
      v(0.5, 0.48, 0.48, 0x155e75, 0, 1.66, 0);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.05, 6, 20), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
      halo.rotation.x = Math.PI / 2; halo.position.y = 2.08; g.add(halo); g.userData.spin = halo;
      e(0.08, 0.08, 0.05, 0xf59e0b, -0.12, 1.68, 0.25, 1); e(0.08, 0.08, 0.05, 0xf59e0b, 0.12, 1.68, 0.25, 1);
      wingPair(g, 0xfacc15, 1.25, 0.34, 1.3, 0.09, 0.45, true);
      const wingL2 = g.userData.wingL, wingR2 = g.userData.wingR;
      if (wingL2) { const a = v(0.8, 0.08, 0.36, 0x1e3a8a, -0.4, -0.3, -0.1); wingL2.add(a); const b = v(0.8, 0.08, 0.36, 0x1e3a8a, 0.4, -0.3, -0.1); wingR2.add(b); }
      for (const sd of [-1, 1]) { const wl = sd < 0 ? g.userData.wingL : g.userData.wingR; if (wl) wl.add(e(1.26, 0.05, 0.07, 0xfef08a, sd * 0.64, 0.06, 0.24, 1.3)); }
      e(0.26, 0.26, 0.08, 0xfde047, 0, 0.8, 0.3, 1.3);
      break; }
    case 'sky_boss_sovereign': {
      v(1.5, 2.0, 1.1, 0x1e3a8a, 0, 2.0, 0);
      e(0.6, 0.7, 0.12, 0x38bdf8, 0, 2.1, 0.57, 1.0);
      v(2.1, 0.4, 1.2, 0xfacc15, 0, 2.9, 0);
      v(1.0, 0.95, 0.95, 0x1d4ed8, 0, 3.55, 0);
      e(0.16, 0.14, 0.06, 0x0ea5e9, -0.24, 3.6, 0.49, 1.1); e(0.16, 0.14, 0.06, 0x0ea5e9, 0.24, 3.6, 0.49, 1.1);
      for (let i = -2; i <= 2; i++) v(0.18, 0.45 + (2 - Math.abs(i)) * 0.15, 0.18, 0xfacc15, i * 0.22, 4.25, 0);
      v(0.45, 1.6, 0.5, 0x0f766e, -1.05, 2.0, 0); v(0.45, 1.6, 0.5, 0x0f766e, 1.05, 2.0, 0);
      e(0.16, 0.16, 2.2, 0xfde047, 1.2, 2.1, 0.8, 1.0);
      // 多翼：上下兩對
      wingPair(g, 0x155e75, 2.7, 0.75, 3.0, 0.16, 0.9);
      const lowL = new THREE.Group(); lowL.position.set(-0.7, 1.9, -0.2); lowL.add(v(1.9, 0.12, 0.6, 0x1e40af, -0.95, 0, 0)); lowL.rotation.z = -0.35;
      const lowR = new THREE.Group(); lowR.position.set(0.7, 1.9, -0.2); lowR.add(v(1.9, 0.12, 0.6, 0x1e40af, 0.95, 0, 0)); lowR.rotation.z = 0.35;
      g.add(lowL, lowR);
      // 金色光環
      const ring = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.08, 6, 40), new THREE.MeshBasicMaterial({ color: 0xfacc15 }));
      ring.rotation.x = Math.PI / 2; ring.position.y = 3.9; g.add(ring); g.userData.spin = ring;
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.7, 0.06, 6, 36), new THREE.MeshBasicMaterial({ color: 0x7dd3fc }));
      ring2.position.set(0, 2.6, -0.7); g.add(ring2);
      shieldDome = dome(3.0, 0x7dd3fc, 2.4);
      for (const sd of [-1, 1]) { const wl = sd < 0 ? g.userData.wingL : g.userData.wingR; if (wl) wl.add(e(2.95, 0.07, 0.12, 0xfde047, sd * 1.5, 0.1, 0.46, 1.2)); }
      break; }
    // ---------------- 熔岩 ----------------
    case 'magma_spark': {
      v(0.5, 0.46, 0.42, 0x292524, 0, 0.5, 0);
      e(0.26, 0.26, 0.1, 0xf97316, 0, 0.5, 0.2, 1.1);
      v(0.44, 0.4, 0.42, 0x1c1917, 0, 0.94, 0);
      e(0.1, 0.08, 0.05, 0xfde047, -0.11, 0.96, 0.22, 1.2); e(0.1, 0.08, 0.05, 0xfde047, 0.11, 0.96, 0.22, 1.2);
      const fl = e(0.2, 0.42, 0.2, 0xfb923c, 0, 1.34, -0.02, 1.2); g.add(fl);
      e(0.1, 0.22, 0.1, 0xfde047, 0, 1.56, -0.02, 1.3);
      v(0.14, 0.26, 0.16, 0x44403c, -0.13, 0.13, 0); v(0.14, 0.26, 0.16, 0x44403c, 0.13, 0.13, 0);
      break; }
    case 'magma_slime': case 'magma_bit': {
      const s = k === 'magma_bit' ? 0.6 : 1;
      const body = v(1.2 * s, 0.8 * s, 1.2 * s, 0x7f1d1d, 0, 0.4 * s, 0); g.add(body);
      e(0.7 * s, 0.46 * s, 0.7 * s, 0xf97316, 0, 0.42 * s, 0, 1.1);
      v(0.8 * s, 0.3 * s, 0.8 * s, 0x991b1b, 0, 0.92 * s, 0);
      v(0.3 * s, 0.16 * s, 0.3 * s, 0x292524, 0.3 * s, 1.1 * s, 0.2 * s);
      e(0.14 * s, 0.18 * s, 0.06, 0xfef08a, -0.24 * s, 0.5 * s, 0.61 * s, 1.2); e(0.14 * s, 0.18 * s, 0.06, 0xfef08a, 0.24 * s, 0.5 * s, 0.61 * s, 1.2);
      break; }
    case 'magma_bomber': {
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 6), lam(0x292524)); body.position.y = 0.62; g.add(body);
      e(0.4, 0.12, 0.4, 0xf97316, 0, 0.62, 0.36, 1.1);
      e(0.12, 0.1, 0.05, 0xfde047, -0.16, 0.74, 0.5, 1.2); e(0.12, 0.1, 0.05, 0xfde047, 0.16, 0.74, 0.5, 1.2);
      const pack = e(0.5, 0.6, 0.5, 0xef4444, 0, 1.25, -0.3, 1.2); g.add(pack); g.userData.pulse = pack;
      e(0.26, 0.36, 0.26, 0xfbbf24, 0, 1.7, -0.3, 1.3);
      v(0.08, 0.3, 0.08, 0x44403c, 0, 1.95, -0.3);
      v(0.16, 0.26, 0.18, 0x1c1917, -0.22, 0.13, 0); v(0.16, 0.26, 0.18, 0x1c1917, 0.22, 0.13, 0);
      break; }
    case 'magma_hound': {
      v(0.56, 0.46, 1.2, 0x292524, 0, 0.62, 0);
      e(0.58, 0.1, 0.9, 0xef4444, 0, 0.8, -0.05, 1.0);
      v(0.5, 0.44, 0.5, 0x1c1917, 0, 0.86, 0.78);
      v(0.28, 0.2, 0.3, 0x44403c, 0, 0.76, 1.12);
      e(0.1, 0.08, 0.05, 0xfde047, -0.14, 0.94, 1.03, 1.2); e(0.1, 0.08, 0.05, 0xfde047, 0.14, 0.94, 1.03, 1.2);
      e(0.1, 0.3, 0.12, 0xf97316, -0.16, 1.2, 0.7, 1.1); e(0.1, 0.3, 0.12, 0xf97316, 0.16, 1.2, 0.7, 1.1);
      e(0.12, 0.12, 0.6, 0xfb923c, 0, 0.8, -0.86, 1.1);
      for (const [lx, lz] of [[-0.2, 0.42], [0.2, 0.42], [-0.2, -0.42], [0.2, -0.42]]) v(0.16, 0.42, 0.16, 0x1c1917, lx, 0.21, lz);
      break; }
    case 'magma_golem': {
      v(1.4, 1.3, 1.0, 0x1c1917, 0, 1.25, 0);
      e(0.5, 0.5, 0.1, 0xf97316, 0, 1.3, 0.51, 1.2);
      e(0.9, 0.08, 0.06, 0xef4444, 0, 1.7, 0.51, 1.0);
      v(1.6, 0.36, 1.06, 0x292524, 0, 1.85, 0);
      v(0.74, 0.64, 0.7, 0x292524, 0, 2.3, 0);
      e(0.5, 0.1, 0.06, 0xfbbf24, 0, 2.32, 0.36, 1.2);
      v(0.5, 1.2, 0.56, 0x292524, -0.98, 1.2, 0); v(0.5, 1.2, 0.56, 0x292524, 0.98, 1.2, 0);
      e(0.52, 0.1, 0.58, 0xef4444, -0.98, 1.4, 0, 1.0); e(0.52, 0.1, 0.58, 0xef4444, 0.98, 1.4, 0, 1.0);
      v(0.5, 0.66, 0.56, 0x0c0a09, -0.38, 0.33, 0); v(0.5, 0.66, 0.56, 0x0c0a09, 0.38, 0.33, 0);
      break; }
    case 'magma_pyro': {
      v(0.72, 1.1, 0.64, 0x44403c, 0, 0.78, 0);
      v(0.5, 0.46, 0.48, 0x292524, 0, 1.56, 0);
      v(0.7, 0.16, 0.66, 0x1c1917, 0, 1.84, 0); v(0.36, 0.4, 0.36, 0x1c1917, 0, 2.08, 0);
      e(0.1, 0.08, 0.05, 0xfb923c, -0.12, 1.58, 0.25, 1.2); e(0.1, 0.08, 0.05, 0xfb923c, 0.12, 1.58, 0.25, 1.2);
      v(0.1, 1.6, 0.1, 0x292524, 0.58, 0.95, 0.2);
      const orb = new THREE.Group(); orb.position.set(0.58, 1.9, 0.2);
      orb.add(e(0.36, 0.36, 0.36, 0xf97316, 0, 0, 0, 1.3));
      const fr = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.04, 5, 18), new THREE.MeshBasicMaterial({ color: 0xfde047 })); orb.add(fr);
      g.add(orb); g.userData.spin = orb;
      break; }
    case 'magma_drake': {
      v(0.8, 0.7, 1.5, 0x7f1d1d, 0, 0.85, 0);
      e(0.5, 0.12, 1.0, 0xf97316, 0, 0.52, 0.05, 1.0);
      v(0.6, 0.5, 0.5, 0x991b1b, 0, 1.35, 0.7);
      v(0.56, 0.44, 0.6, 0xb91c1c, 0, 1.5, 1.1);
      v(0.34, 0.22, 0.34, 0x7f1d1d, 0, 1.4, 1.5);
      e(0.1, 0.1, 0.05, 0xfde047, -0.18, 1.58, 1.36, 1.2); e(0.1, 0.1, 0.05, 0xfde047, 0.18, 1.58, 1.36, 1.2);
      v(0.1, 0.36, 0.1, 0x292524, -0.2, 1.86, 0.9); v(0.1, 0.36, 0.1, 0x292524, 0.2, 1.86, 0.9);
      v(0.2, 0.2, 1.0, 0x991b1b, 0, 0.8, -1.15); e(0.22, 0.3, 0.4, 0xfb923c, 0, 0.86, -1.75, 1.2);
      wingPair(g, 0xef4444, 1.2, 0.4, 1.3, 0.08, 0.7, true);
      for (const [lx, lz] of [[-0.3, 0.5], [0.3, 0.5], [-0.3, -0.5], [0.3, -0.5]]) v(0.22, 0.5, 0.22, 0x450a0a, lx, 0.25, lz);
      break; }
    case 'magma_juggernaut': {
      v(1.3, 1.1, 1.5, 0x292524, 0, 1.05, 0.1);
      const core = e(0.6, 0.6, 0.12, 0xf97316, 0, 1.05, 0.86, 1.2); g.add(core); g.userData.pulse = core;
      v(0.9, 0.7, 0.6, 0x1c1917, 0, 1.2, 1.05);
      e(0.14, 0.1, 0.06, 0xfde047, -0.22, 1.3, 1.36, 1.2); e(0.14, 0.1, 0.06, 0xfde047, 0.22, 1.3, 1.36, 1.2);
      for (const s of [-1, 1]) { const horn = v(0.16, 0.7, 0.16, 0x44403c, s * 0.42, 1.7, 1.1); horn.rotation.x = 0.7; g.add(horn); }
      v(0.8, 0.4, 0.8, 0x44403c, 0, 1.75, -0.1);
      e(0.3, 0.3, 0.3, 0xef4444, 0, 2.05, -0.1, 1.2);
      for (const [lx, lz] of [[-0.5, 0.55], [0.5, 0.55], [-0.5, -0.5], [0.5, -0.5]]) v(0.36, 0.56, 0.36, 0x1c1917, lx, 0.28, lz);
      break; }
    case 'magma_warden': {
      v(1.2, 1.5, 0.9, 0x1c1917, 0, 1.2, 0);
      e(0.16, 1.1, 0.08, 0xef4444, 0, 1.2, 0.46, 1.1);
      v(1.6, 0.36, 1.0, 0x44403c, 0, 1.9, 0);
      v(0.7, 0.66, 0.7, 0x292524, 0, 2.4, 0);
      e(0.46, 0.1, 0.06, 0xf97316, 0, 2.4, 0.36, 1.2);
      v(0.16, 0.6, 0.16, 0x7f1d1d, -0.3, 2.95, 0); v(0.16, 0.6, 0.16, 0x7f1d1d, 0.3, 2.95, 0);
      v(0.42, 1.2, 0.46, 0x292524, -0.86, 1.15, 0); v(0.42, 1.2, 0.46, 0x292524, 0.86, 1.15, 0);
      e(0.2, 1.5, 0.2, 0xfb923c, 0.95, 1.3, 0.4, 1.1);
      v(0.44, 0.5, 0.5, 0x0c0a09, -0.32, 0.25, 0); v(0.44, 0.5, 0.5, 0x0c0a09, 0.32, 0.25, 0);
      break; }
    case 'magma_boss_overlord': {
      v(2.2, 2.2, 1.6, 0x1c1917, 0, 2.1, 0);
      e(0.8, 0.9, 0.12, 0xff5722, 0, 2.1, 0.82, 1.3);
      e(1.4, 0.1, 0.08, 0xf97316, 0, 2.9, 0.82, 1.1); e(1.4, 0.1, 0.08, 0xf97316, 0, 1.4, 0.82, 1.1);
      v(1.2, 1.0, 1.1, 0x292524, 0, 3.75, 0.05);
      e(0.24, 0.18, 0.08, 0xfde047, -0.3, 3.8, 0.62, 1.3); e(0.24, 0.18, 0.08, 0xfde047, 0.3, 3.8, 0.62, 1.3);
      for (const s of [-1, 1]) {
        const h1 = v(0.3, 1.3, 0.3, 0x44403c, s * 0.7, 4.5, 0); h1.rotation.z = -s * 0.5; g.add(h1);
        const h2 = v(0.22, 0.8, 0.22, 0x7f1d1d, s * 1.15, 5.0, 0); h2.rotation.z = -s * 0.9; g.add(h2);
      }
      v(0.7, 1.8, 0.8, 0x292524, -1.55, 2.1, 0); v(0.7, 1.8, 0.8, 0x292524, 1.55, 2.1, 0);
      v(0.8, 1.0, 0.9, 0x0c0a09, -0.6, 0.5, 0); v(0.8, 1.0, 0.9, 0x0c0a09, 0.6, 0.5, 0);
      for (const [r, y, tilt, col] of [[2.6, 2.4, 0.25, 0xff5722], [2.1, 3.4, -0.3, 0xfbbf24]]) {
        const ring = new THREE.Group(); ring.position.y = y; ring.rotation.z = tilt;
        const t = new THREE.Mesh(new THREE.TorusGeometry(r, 0.08, 6, 36), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.9 }));
        t.rotation.x = Math.PI / 2; ring.add(t);
        for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; ring.add(e(0.22, 0.4, 0.22, 0xf97316, Math.cos(a) * r, 0.2, Math.sin(a) * r, 1.2)); }
        g.add(ring); (g.userData.rings = g.userData.rings || []).push(ring);
      }
      break; }
    default: return null;
  }
  // ☁️ 天空系整體放大 1.3 倍（含翼展），遠看也一眼分明
  if (k.startsWith('sky_')) g.scale.multiplyScalar(SKY_MOB_SCALE);
  return { shieldDome, hover: k.startsWith('sky_') };
}

export function animateNewMob(mv, dt) {
  const g = mv.group, ud = g.userData;
  if (ud.spin) ud.spin.rotation.y += dt * 2.2;
  if (ud.rings) for (let i = 0; i < ud.rings.length; i++) ud.rings[i].rotation.y += dt * (i % 2 ? -1.1 : 0.8);
  if (ud.pulse) { if (!ud.pulseBase) ud.pulseBase = ud.pulse.scale.clone(); const s = 1 + Math.sin(mv.bob * 1.6) * 0.12; ud.pulse.scale.copy(ud.pulseBase).multiplyScalar(s); }
}
