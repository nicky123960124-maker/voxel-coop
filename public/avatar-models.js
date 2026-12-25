// 立體角色捏外形 + 升級版立體發光造型（局內角色與 3D 櫥窗商店共用）
import * as THREE from 'three';
import { validSkin, normalizeAppearance } from '/shared/world.js';
import { buildOutfitRig, validOutfit } from './player-outfits.js?v=20261225b';

const SKIN_LOOKS = {
  default: null,
  gold_knight:      { body: 0xeab308, arms: 0xca8a04, legs: 0x92400e, trim: 0xfef08a, hideHair: true,  hideHeadwear: true },
  shadow_ninja:     { body: 0x18181f, arms: 0x15151c, legs: 0x101016, trim: 0xf43f5e, hideHair: false, hideHeadwear: true },
  cyber_neon:       { body: 0x2e1065, arms: 0x1e1b4b, legs: 0x17143a, trim: 0x22d3ee, hideHair: false, hideHeadwear: true },
  flame_mage:       { body: 0x7f1d1d, arms: 0x6b1414, legs: 0x450a0a, trim: 0xfb923c, hideHair: true,  hideHeadwear: true },
  frost_lord:       { body: 0x0c4a6e, arms: 0x075985, legs: 0x082f49, trim: 0x67e8f9, hideHair: false, hideHeadwear: true },
  royal_mecha:      { body: 0xe2e8f0, arms: 0xcbd5e1, legs: 0x94a3b8, trim: 0x38bdf8, hideHair: true,  hideHeadwear: true },
  abyss_dragon:     { body: 0x1c1026, arms: 0x271338, legs: 0x140b1c, trim: 0xc084fc, hideHair: true,  hideHeadwear: true },
  celestial_seraph: { body: 0xf8fafc, arms: 0xf1f5f9, legs: 0xe2e8f0, trim: 0xfde047, hideHair: false, hideHeadwear: true },
};

const sharedUnitBox = new THREE.BoxGeometry(1, 1, 1);

function hexInt(hex, fallback = 0x4f81d9) {
  if (typeof hex === 'number') return hex;
  if (typeof hex === 'string' && /^#[0-9a-f]{6}$/i.test(hex)) return parseInt(hex.slice(1), 16);
  return fallback;
}

function vx(w, h, d, color, x, y, z, opts = {}) {
  const mat = new THREE.MeshLambertMaterial({
    color,
    emissive: opts.emissive !== undefined ? opts.emissive : 0x000000,
    emissiveIntensity: opts.ei || 0,
    transparent: opts.opacity !== undefined && opts.opacity < 1,
    opacity: opts.opacity !== undefined ? opts.opacity : 1,
  });
  const m = new THREE.Mesh(sharedUnitBox, mat);
  m.scale.set(w, h, d);
  m.position.set(x, y, z);
  if (opts.rx) m.rotation.x = opts.rx;
  if (opts.ry) m.rotation.y = opts.ry;
  if (opts.rz) m.rotation.z = opts.rz;
  if (opts.castShadow) m.castShadow = true;
  return m;
}

function gvx(w, h, d, color, x, y, z, ei = 1.05, opacity = 1, rot = null) {
  return vx(w, h, d, color, x, y, z, {
    emissive: color,
    ei,
    opacity,
    rx: rot ? rot[0] : 0,
    ry: rot ? rot[1] : 0,
    rz: rot ? rot[2] : 0,
  });
}

function disposeGroup(g) {
  if (!g) return;
  g.traverse((o) => {
    if (o.geometry && o.geometry !== sharedUnitBox && !o.geometry.userData?.shared) {
      o.geometry.dispose?.();
    }
    if (o.material && !o.material.userData?.shared) {
      if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose?.());
      else o.material.dispose?.();
    }
  });
}

function buildHair(head, style, hairCol) {
  if (style === 'bald') return;
  const g = new THREE.Group();
  if (style === 'short') {
    g.add(vx(0.54, 0.16, 0.54, hairCol, 0, 0.21, 0));
    g.add(vx(0.54, 0.12, 0.12, hairCol, 0, 0.13, -0.22));
    g.add(vx(0.14, 0.08, 0.05, hairCol, -0.14, 0.14, 0.26));
    g.add(vx(0.12, 0.06, 0.05, hairCol, 0.13, 0.15, 0.26));
  } else if (style === 'spiky') {
    g.add(vx(0.54, 0.14, 0.54, hairCol, 0, 0.20, 0));
    g.add(vx(0.14, 0.20, 0.16, hairCol, -0.16, 0.34, 0.06, { rz: 0.28 }));
    g.add(vx(0.15, 0.24, 0.16, hairCol, 0, 0.36, 0.02, { rx: 0.15 }));
    g.add(vx(0.14, 0.20, 0.16, hairCol, 0.16, 0.34, 0.06, { rz: -0.28 }));
    g.add(vx(0.14, 0.18, 0.16, hairCol, -0.10, 0.32, -0.16, { rx: -0.3 }));
    g.add(vx(0.14, 0.18, 0.16, hairCol, 0.10, 0.32, -0.16, { rx: -0.3 }));
    g.add(vx(0.10, 0.10, 0.06, hairCol, -0.15, 0.13, 0.265));
    g.add(vx(0.10, 0.10, 0.06, hairCol, 0.15, 0.13, 0.265));
  } else if (style === 'long') {
    g.add(vx(0.55, 0.16, 0.55, hairCol, 0, 0.21, 0));
    g.add(vx(0.55, 0.54, 0.12, hairCol, 0, -0.09, -0.24));
    g.add(vx(0.10, 0.42, 0.14, hairCol, -0.26, -0.03, 0.08));
    g.add(vx(0.10, 0.42, 0.14, hairCol, 0.26, -0.03, 0.08));
    g.add(vx(0.46, 0.09, 0.05, hairCol, 0, 0.16, 0.265));
  } else if (style === 'twintail') {
    g.add(vx(0.55, 0.16, 0.55, hairCol, 0, 0.21, 0));
    g.add(vx(0.46, 0.08, 0.05, hairCol, 0, 0.15, 0.265));
    // 髮圈＋左右馬尾
    g.add(vx(0.08, 0.08, 0.10, 0xf43f5e, -0.30, 0.14, -0.06));
    g.add(vx(0.08, 0.08, 0.10, 0xf43f5e, 0.30, 0.14, -0.06));
    g.add(vx(0.13, 0.44, 0.14, hairCol, -0.36, -0.06, -0.08, { rz: -0.14 }));
    g.add(vx(0.13, 0.44, 0.14, hairCol, 0.36, -0.06, -0.08, { rz: 0.14 }));
  } else if (style === 'bob') {
    g.add(vx(0.56, 0.16, 0.56, hairCol, 0, 0.21, 0));
    g.add(vx(0.56, 0.32, 0.12, hairCol, 0, 0.01, -0.24));
    g.add(vx(0.09, 0.30, 0.38, hairCol, -0.27, 0.02, -0.04));
    g.add(vx(0.09, 0.30, 0.38, hairCol, 0.27, 0.02, -0.04));
    g.add(vx(0.48, 0.10, 0.05, hairCol, 0, 0.16, 0.265));
  } else if (style === 'mohawk') {
    g.add(vx(0.14, 0.22, 0.56, hairCol, 0, 0.35, 0));
    g.add(vx(0.12, 0.16, 0.16, hairCol, 0, 0.16, -0.24));
    g.add(gvx(0.06, 0.06, 0.58, 0x38bdf8, 0, 0.46, 0, 0.7));
  }
  head.add(g);
  return g;
}

function buildFace(head, faceId, skinId) {
  const g = new THREE.Group();
  const z = 0.268;
  const eyeCol = skinId === 'shadow_ninja' ? 0xff1744 : (skinId === 'cyber_neon' ? 0x22d3ee : 0x1e293b);
  const eyeGlow = skinId === 'shadow_ninja' || skinId === 'cyber_neon';

  if (faceId === 'cool') {
    // 酷炫墨鏡
    g.add(vx(0.52, 0.04, 0.04, 0x111827, 0, 0.04, z));
    g.add(gvx(0.18, 0.11, 0.05, 0x0f172a, -0.13, 0.03, z + 0.01, 0.25));
    g.add(gvx(0.18, 0.11, 0.05, 0x0f172a, 0.13, 0.03, z + 0.01, 0.25));
    g.add(gvx(0.06, 0.03, 0.02, 0x38bdf8, -0.16, 0.05, z + 0.036, 1.0));
    g.add(gvx(0.06, 0.03, 0.02, 0x38bdf8, 0.10, 0.05, z + 0.036, 1.0));
    g.add(vx(0.12, 0.03, 0.03, 0x7c2d12, 0.02, -0.11, z));
  } else if (faceId === 'happy') {
    g.add(vx(0.10, 0.035, 0.035, eyeCol, -0.11, 0.04, z, { rz: 0.25 }));
    g.add(vx(0.10, 0.035, 0.035, eyeCol, 0.11, 0.04, z, { rz: -0.25 }));
    g.add(vx(0.08, 0.04, 0.025, 0xfda4af, -0.17, -0.04, z));
    g.add(vx(0.08, 0.04, 0.025, 0xfda4af, 0.17, -0.04, z));
    g.add(vx(0.14, 0.05, 0.03, 0xbe123c, 0, -0.11, z));
  } else if (faceId === 'fierce') {
    const mkEye = (x) => eyeGlow ? gvx(0.09, 0.07, 0.04, eyeCol, x, 0.02, z, 1.2) : vx(0.09, 0.07, 0.04, eyeCol, x, 0.02, z);
    g.add(mkEye(-0.11), mkEye(0.11));
    g.add(vx(0.12, 0.035, 0.04, 0x1e293b, -0.11, 0.09, z + 0.008, { rz: -0.28 }));
    g.add(vx(0.12, 0.035, 0.04, 0x1e293b, 0.11, 0.09, z + 0.008, { rz: 0.28 }));
    g.add(vx(0.14, 0.035, 0.03, 0x7c2d12, 0, -0.11, z));
  } else if (faceId === 'cat') {
    g.add(vx(0.09, 0.09, 0.04, eyeCol, -0.11, 0.03, z));
    g.add(vx(0.09, 0.09, 0.04, eyeCol, 0.11, 0.03, z));
    g.add(vx(0.03, 0.03, 0.02, 0xffffff, -0.13, 0.05, z + 0.02));
    g.add(vx(0.03, 0.03, 0.02, 0xffffff, 0.09, 0.05, z + 0.02));
    g.add(vx(0.05, 0.035, 0.03, 0xf472b6, 0, -0.04, z));
    g.add(vx(0.06, 0.025, 0.03, 0x7c2d12, -0.04, -0.09, z, { rz: 0.28 }));
    g.add(vx(0.06, 0.025, 0.03, 0x7c2d12, 0.04, -0.09, z, { rz: -0.28 }));
  } else if (faceId === 'star') {
    g.add(gvx(0.09, 0.09, 0.04, 0xfacc15, -0.11, 0.03, z, 1.1, 1, [0, 0, Math.PI / 4]));
    g.add(gvx(0.09, 0.09, 0.04, 0xfacc15, 0.11, 0.03, z, 1.1, 1, [0, 0, Math.PI / 4]));
    g.add(vx(0.12, 0.035, 0.03, 0xbe123c, 0, -0.11, z));
  } else {
    // classic
    const mkEye = (x) => eyeGlow ? gvx(0.08, 0.085, 0.04, eyeCol, x, 0.03, z, 1.2) : vx(0.08, 0.085, 0.04, eyeCol, x, 0.03, z);
    g.add(mkEye(-0.11), mkEye(0.11));
    if (!eyeGlow) {
      g.add(vx(0.025, 0.025, 0.02, 0xffffff, -0.125, 0.05, z + 0.02));
      g.add(vx(0.025, 0.025, 0.02, 0xffffff, 0.095, 0.05, z + 0.02));
    }
    g.add(vx(0.11, 0.03, 0.03, 0x9a3412, 0, -0.10, z));
  }
  head.add(g);
  return g;
}

function buildHeadwear(head, hw) {
  if (!hw || hw === 'none') return null;
  const g = new THREE.Group();
  if (hw === 'cap') {
    g.add(vx(0.58, 0.14, 0.58, 0x2563eb, 0, 0.30, 0));
    g.add(vx(0.56, 0.05, 0.28, 0x1d4ed8, 0, 0.24, 0.34));
    g.add(gvx(0.12, 0.06, 0.04, 0xfacc15, 0, 0.30, 0.30, 0.7));
  } else if (hw === 'glasses') {
    const z = 0.292;
    g.add(vx(0.17, 0.03, 0.03, 0x1e293b, -0.12, 0.09, z));
    g.add(vx(0.17, 0.03, 0.03, 0x1e293b, -0.12, -0.03, z));
    g.add(vx(0.03, 0.12, 0.03, 0x1e293b, -0.20, 0.03, z));
    g.add(vx(0.03, 0.12, 0.03, 0x1e293b, -0.04, 0.03, z));
    g.add(vx(0.17, 0.03, 0.03, 0x1e293b, 0.12, 0.09, z));
    g.add(vx(0.17, 0.03, 0.03, 0x1e293b, 0.12, -0.03, z));
    g.add(vx(0.03, 0.12, 0.03, 0x1e293b, 0.20, 0.03, z));
    g.add(vx(0.03, 0.12, 0.03, 0x1e293b, 0.04, 0.03, z));
    g.add(vx(0.08, 0.03, 0.03, 0x1e293b, 0, 0.04, z));
    g.add(vx(0.13, 0.09, 0.015, 0xbae6fd, -0.12, 0.03, z - 0.005, { opacity: 0.35 }));
    g.add(vx(0.13, 0.09, 0.015, 0xbae6fd, 0.12, 0.03, z - 0.005, { opacity: 0.35 }));
  } else if (hw === 'crown') {
    g.add(vx(0.42, 0.08, 0.42, 0xfacc15, 0, 0.35, 0));
    g.add(vx(0.09, 0.14, 0.09, 0xfde047, -0.16, 0.44, 0.16));
    g.add(vx(0.11, 0.19, 0.09, 0xfde047, 0, 0.47, 0.16));
    g.add(vx(0.09, 0.14, 0.09, 0xfde047, 0.16, 0.44, 0.16));
    g.add(gvx(0.07, 0.07, 0.05, 0xef4444, 0, 0.36, 0.22, 1.0));
  } else if (hw === 'headphones') {
    g.add(vx(0.60, 0.06, 0.10, 0x1e293b, 0, 0.33, 0));
    g.add(vx(0.08, 0.26, 0.10, 0x1e293b, -0.30, 0.18, 0));
    g.add(vx(0.08, 0.26, 0.10, 0x1e293b, 0.30, 0.18, 0));
    g.add(vx(0.10, 0.20, 0.18, 0x0f172a, -0.31, 0.03, 0));
    g.add(vx(0.10, 0.20, 0.18, 0x0f172a, 0.31, 0.03, 0));
    g.add(gvx(0.03, 0.12, 0.12, 0x38bdf8, -0.36, 0.03, 0, 1.2));
    g.add(gvx(0.03, 0.12, 0.12, 0x38bdf8, 0.36, 0.03, 0, 1.2));
  } else if (hw === 'cat_ears') {
    g.add(vx(0.54, 0.05, 0.08, 0x1e293b, 0, 0.30, 0.04));
    g.add(vx(0.14, 0.18, 0.08, 0x1e293b, -0.17, 0.39, 0.04, { rz: 0.18 }));
    g.add(vx(0.14, 0.18, 0.08, 0x1e293b, 0.17, 0.39, 0.04, { rz: -0.18 }));
    g.add(vx(0.07, 0.10, 0.04, 0xf472b6, -0.17, 0.38, 0.08, { rz: 0.18 }));
    g.add(vx(0.07, 0.10, 0.04, 0xf472b6, 0.17, 0.38, 0.08, { rz: -0.18 }));
  } else if (hw === 'halo') {
    const wrap = new THREE.Group();
    wrap.position.set(0, 0.44, 0);
    wrap.userData = { floatBaseY: 0.44, animKind: 'floatSpin' };
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.26, 0.035, 8, 20),
      new THREE.MeshLambertMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 1.25 })
    );
    ring.rotation.x = Math.PI / 2;
    wrap.add(ring);
    g.add(wrap);
  }
  head.add(g);
  return g;
}

function makeAuraParticles(parent, color, count, radius = 0.72, yMin = 0.55, yMax = 1.95) {
  const arr = [];
  const geo = new THREE.BoxGeometry(0.065, 0.065, 0.065);
  for (let i = 0; i < count; i++) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.85 });
    const m = new THREE.Mesh(geo, mat);
    const angle = (i / count) * Math.PI * 2;
    const baseY = yMin + ((i * 0.618) % 1) * (yMax - yMin);
    m.userData = {
      angle,
      radius: radius + (i % 3) * 0.11,
      baseY,
      speed: 0.75 + (i % 4) * 0.18,
      bobAmp: 0.10 + (i % 3) * 0.04,
      phase: i * 1.37,
    };
    m.position.set(Math.cos(angle) * m.userData.radius, baseY, Math.sin(angle) * m.userData.radius);
    parent.add(m);
    arr.push(m);
  }
  return arr;
}

function buildWing(side, colors, style = 'angel') {
  const root = new THREE.Group();
  root.position.set(side * 0.14, 1.22, -0.22);
  root.userData = { animKind: 'wing', side, baseRy: side * 0.34 };
  root.rotation.y = side * 0.34;
  if (style === 'angel') {
    const tiers = [
      { x: 0.24, y: 0.22, w: 0.42, h: 0.11, rz: 0.38 },
      { x: 0.42, y: 0.12, w: 0.54, h: 0.10, rz: 0.22 },
      { x: 0.38, y: -0.04, w: 0.46, h: 0.09, rz: 0.04 },
      { x: 0.28, y: -0.20, w: 0.34, h: 0.08, rz: -0.14 },
    ];
    for (const t of tiers) {
      root.add(gvx(t.w, t.h, 0.05, colors.main, side * t.x, t.y, -0.04, 0.9, 0.92, [0, 0, side * t.rz]));
      root.add(gvx(t.w * 0.75, 0.035, 0.06, colors.edge, side * (t.x + 0.05), t.y + 0.04, -0.04, 1.35, 0.95, [0, 0, side * t.rz]));
    }
  } else if (style === 'dragon') {
    // 惡魔／龍骨支架＋紫紅發光翼膜
    root.add(vx(0.56, 0.07, 0.07, colors.bone, side * 0.28, 0.22, -0.03, { rz: side * 0.42 }));
    root.add(vx(0.46, 0.06, 0.06, colors.bone, side * 0.54, 0.08, -0.05, { rz: side * -0.45 }));
    root.add(vx(0.44, 0.30, 0.03, colors.mem, side * 0.30, 0.06, -0.06, { opacity: 0.88, rz: side * 0.12 }));
    root.add(vx(0.32, 0.26, 0.03, colors.mem, side * 0.56, -0.02, -0.07, { opacity: 0.85, rz: side * -0.18 }));
    root.add(gvx(0.48, 0.035, 0.05, colors.edge, side * 0.30, 0.18, -0.02, 1.25, 0.95, [0, 0, side * 0.38]));
    root.add(gvx(0.34, 0.035, 0.05, colors.edge, side * 0.52, -0.12, -0.05, 1.15, 0.95, [0, 0, side * -0.22]));
  } else if (style === 'mecha') {
    root.add(vx(0.18, 0.36, 0.14, colors.bone, side * 0.12, 0.02, -0.04));
    root.add(vx(0.48, 0.14, 0.06, colors.main, side * 0.38, 0.16, -0.06, { rz: side * 0.32 }));
    root.add(gvx(0.46, 0.045, 0.07, colors.edge, side * 0.40, 0.20, -0.06, 1.35, 0.96, [0, 0, side * 0.32]));
    root.add(gvx(0.12, 0.22, 0.10, colors.edge, side * 0.12, -0.22, -0.08, 1.4, 0.88, [0.3, 0, 0]));
  }
  return root;
}

export function applyAvatarLook(p, skinId, appearance) {
  if (!p || !p.parts) return;
  skinId = validSkin(skinId);
  const ap = normalizeAppearance(appearance);
  const apKey = JSON.stringify(ap);
  if (p.skinId === skinId && p.appearanceKey === apKey) { if (p.outfitRig && p.outfitRig.outfit !== validOutfit(p.outfit)) buildOutfitRig(p, validOutfit(p.outfit)); return; }
  p.skinId = skinId;
  p.appearanceKey = apKey;
  p.appearance = ap;

  const parts = p.parts;
  // 清掉舊的造型與自訂群組
  if (p.skinGroup) { p.group.remove(p.skinGroup); disposeGroup(p.skinGroup); p.skinGroup = null; }
  if (p.headCustomGroup) { parts.head.remove(p.headCustomGroup); disposeGroup(p.headCustomGroup); p.headCustomGroup = null; }
  p.auraParticles = [];
  p.animNodes = [];

  // 隱藏原本 makePlayer 的預設 3 個頭部子物件（頭髮＋雙眼），統一由新捏人系統建構
  for (let i = 0; i < Math.min(3, parts.head.children.length); i++) parts.head.children[i].visible = false;
  for (const c of parts.head.children.slice(3)) { parts.head.remove(c); disposeGroup(c); }

  const look = SKIN_LOOKS[skinId];
  // 套用膚色（任何造型皆保留玩家膚色）
  if (parts.headCube && parts.headCube.material) parts.headCube.material.color.setHex(hexInt(ap.skinTone, 0xf1c9a5));
  // 套用身體、手臂、雙腿顏色（探險家用捏人顏色；特殊造型用盔甲配色）
  const shirtHex = look ? look.body : hexInt(ap.shirtColor, 0x4f81d9);
  const armHex = look ? look.arms : hexInt(ap.shirtColor, 0x4f81d9);
  const legHex = look ? look.legs : hexInt(ap.pantsColor, 0x34495e);
  parts.body.material.color.setHex(shirtHex);
  parts.armL.children[0].material.color.setHex(armHex);
  parts.armR.children[0].material.color.setHex(armHex);
  parts.legL.children[0].material.color.setHex(legHex);
  parts.legR.children[0].material.color.setHex(legHex);

  // 頭部自訂群組（五官＋髮型＋頭飾）
  const hc = new THREE.Group();
  p.headCustomGroup = hc;
  parts.head.add(hc);
  buildFace(hc, ap.face, skinId);
  if (!look || !look.hideHair) buildHair(hc, ap.hairStyle, hexInt(ap.hairColor, 0x4a2f1b));
  if (!look || !look.hideHeadwear) {
    const hw = buildHeadwear(hc, ap.headwear);
    if (hw) hw.traverse((o) => { if (o.userData?.animKind) p.animNodes.push(o); });
  }

  // 特殊造型 3D 立體配件＋發光邊條＋環繞粒子
  const g = new THREE.Group();
  p.skinGroup = g;
  p.group.add(g);
  const head = parts.head;

  if (skinId === 'gold_knight') {
    // 頭盔＋立體羽冠
    head.add(vx(0.58, 0.20, 0.58, 0xeab308, 0, 0.26, 0));
    head.add(vx(0.58, 0.26, 0.08, 0xca8a04, 0, 0.04, -0.27));
    head.add(vx(0.08, 0.24, 0.44, 0xef4444, 0, 0.44, -0.02));
    head.add(gvx(0.60, 0.04, 0.60, 0xfef08a, 0, 0.17, 0, 1.1));
    // 雙層重裝肩甲＋發光邊條
    g.add(vx(0.32, 0.18, 0.34, 0xfacc15, -0.44, 1.41, 0, { rz: 0.18 }));
    g.add(vx(0.32, 0.18, 0.34, 0xfacc15, 0.44, 1.41, 0, { rz: -0.18 }));
    g.add(gvx(0.34, 0.04, 0.36, 0xfef08a, -0.44, 1.50, 0, 1.15, 1, [0, 0, 0.18]));
    g.add(gvx(0.34, 0.04, 0.36, 0xfef08a, 0.44, 1.50, 0, 1.15, 1, [0, 0, -0.18]));
    // 胸甲＋紅寶石核心＋緋紅王者披風
    g.add(vx(0.64, 0.42, 0.06, 0xfacc15, 0, 1.16, 0.21));
    g.add(gvx(0.14, 0.14, 0.05, 0xef4444, 0, 1.18, 0.25, 1.25));
    g.add(vx(0.64, 0.10, 0.42, 0x7c2d12, 0, 0.76, 0));
    g.add(vx(0.58, 0.86, 0.05, 0xb91c1c, 0, 0.96, -0.25, { rx: 0.14 }));
    g.add(gvx(0.60, 0.05, 0.06, 0xfde047, 0, 0.56, -0.31, 0.95));
    p.auraParticles = makeAuraParticles(g, 0xfef08a, 8, 0.68, 0.5, 1.9);
  } else if (skinId === 'shadow_ninja') {
    // 忍者額帶＋飄帶＋面罩
    head.add(vx(0.58, 0.10, 0.58, 0xbe123c, 0, 0.14, 0));
    head.add(gvx(0.18, 0.07, 0.05, 0xf43f5e, 0, 0.14, 0.30, 1.15));
    head.add(vx(0.10, 0.10, 0.38, 0xe11d48, -0.05, 0.10, -0.42, { rx: -0.22 }));
    head.add(vx(0.08, 0.10, 0.30, 0xbe123c, 0.07, 0.06, -0.38, { rx: -0.35 }));
    head.add(vx(0.54, 0.16, 0.06, 0x0f0f15, 0, -0.14, 0.285));
    // 紅焰圍巾＋胸甲發光邊條＋背後交叉雙太刀
    g.add(vx(0.66, 0.14, 0.44, 0x9f1239, 0, 1.38, 0));
    g.add(gvx(0.66, 0.04, 0.05, 0xf43f5e, 0, 1.05, 0.21, 1.15));
    g.add(vx(0.26, 0.12, 0.28, 0x1e1e29, -0.43, 1.39, 0));
    g.add(vx(0.26, 0.12, 0.28, 0x1e1e29, 0.43, 1.39, 0));
    g.add(vx(0.07, 0.96, 0.07, 0x334155, -0.02, 1.18, -0.24, { rz: 0.56 }));
    g.add(gvx(0.04, 0.62, 0.04, 0xf43f5e, -0.14, 1.34, -0.26, 1.25, 1, [0, 0, 0.56]));
    g.add(vx(0.07, 0.96, 0.07, 0x334155, 0.02, 1.18, -0.26, { rz: -0.56 }));
    g.add(gvx(0.04, 0.62, 0.04, 0xf43f5e, 0.14, 1.34, -0.28, 1.25, 1, [0, 0, -0.56]));
    p.auraParticles = makeAuraParticles(g, 0xf43f5e, 10, 0.72, 0.45, 1.85);
  } else if (skinId === 'cyber_neon') {
    // 全息發光護目鏡＋天線
    head.add(gvx(0.58, 0.13, 0.08, 0x22d3ee, 0, 0.04, 0.285, 1.35, 0.92));
    head.add(vx(0.58, 0.09, 0.58, 0x1e1b4b, 0, 0.29, 0));
    head.add(gvx(0.06, 0.32, 0.06, 0xf472b6, 0.22, 0.48, -0.08, 1.25));
    // 雙色霓虹肩甲＋胸口核心＋電能噴翼
    g.add(vx(0.32, 0.16, 0.32, 0x1e1b4b, -0.44, 1.42, 0));
    g.add(vx(0.32, 0.16, 0.32, 0x1e1b4b, 0.44, 1.42, 0));
    g.add(gvx(0.34, 0.05, 0.34, 0x22d3ee, -0.44, 1.51, 0, 1.35));
    g.add(gvx(0.34, 0.05, 0.34, 0xf472b6, 0.44, 1.51, 0, 1.35));
    g.add(gvx(0.46, 0.06, 0.05, 0x22d3ee, 0, 1.18, 0.21, 1.25));
    g.add(gvx(0.18, 0.18, 0.06, 0xf472b6, 0, 1.02, 0.21, 1.3));
    g.add(gvx(0.64, 0.05, 0.40, 0x22d3ee, 0, 0.74, 0, 1.0));
    const wL = buildWing(-1, { bone: 0x1e1b4b, main: 0x3b0764, edge: 0x22d3ee }, 'mecha');
    const wR = buildWing(1, { bone: 0x1e1b4b, main: 0x3b0764, edge: 0xf472b6 }, 'mecha');
    g.add(wL, wR); p.animNodes.push(wL, wR);
    p.auraParticles = makeAuraParticles(g, 0x22d3ee, 10, 0.74, 0.5, 1.95);
  } else if (skinId === 'flame_mage') {
    // 尖頂法師帽＋金光帽帶
    head.add(vx(0.70, 0.07, 0.70, 0x450a0a, 0, 0.26, 0));
    head.add(gvx(0.50, 0.05, 0.50, 0xfb923c, 0, 0.32, 0, 1.15));
    head.add(vx(0.44, 0.24, 0.44, 0x7f1d1d, 0, 0.45, -0.02));
    head.add(vx(0.28, 0.24, 0.28, 0x6b1414, 0, 0.67, -0.08));
    head.add(vx(0.14, 0.22, 0.14, 0x450a0a, 0, 0.87, -0.15));
    // 火紋法袍＋肩部火晶＋烈焰披風
    g.add(vx(0.68, 0.46, 0.44, 0x7f1d1d, 0, 0.56, 0));
    g.add(gvx(0.70, 0.05, 0.46, 0xfb923c, 0, 0.35, 0, 1.1));
    g.add(gvx(0.18, 0.18, 0.05, 0xf97316, 0, 1.16, 0.21, 1.35, 1, [0, 0, Math.PI / 4]));
    g.add(gvx(0.16, 0.22, 0.16, 0xfb923c, -0.46, 1.48, 0, 1.25, 1, [0, 0, 0.25]));
    g.add(gvx(0.16, 0.22, 0.16, 0xfb923c, 0.46, 1.48, 0, 1.25, 1, [0, 0, -0.25]));
    g.add(vx(0.56, 0.84, 0.05, 0x991b1b, 0, 0.96, -0.24, { rx: 0.12 }));
    p.auraParticles = makeAuraParticles(g, 0xfb923c, 12, 0.72, 0.45, 2.0);
  } else if (skinId === 'frost_lord') {
    // 漂浮寒冰王冠
    const crown = new THREE.Group();
    crown.position.set(0, 2.12, 0);
    crown.userData = { animKind: 'floatSpin', floatBaseY: 2.12 };
    crown.add(gvx(0.48, 0.06, 0.48, 0xbae6fd, 0, 0, 0, 0.9));
    for (const [x, z, h] of [[-0.20, -0.20, 0.24], [0.20, -0.20, 0.24], [-0.20, 0.20, 0.24], [0.20, 0.20, 0.24], [0, -0.22, 0.34], [0, 0.22, 0.34]]) {
      crown.add(gvx(0.08, h, 0.08, 0x67e8f9, x, h / 2, z, 1.25));
    }
    g.add(crown); p.animNodes.push(crown);
    // 水晶肩刺＋冰晶胸甲＋背後懸浮寒冰星環
    g.add(gvx(0.18, 0.34, 0.18, 0x67e8f9, -0.46, 1.48, 0, 1.15, 0.92, [0, 0, 0.34]));
    g.add(gvx(0.18, 0.34, 0.18, 0x67e8f9, 0.46, 1.48, 0, 1.15, 0.92, [0, 0, -0.34]));
    g.add(gvx(0.42, 0.36, 0.06, 0x38bdf8, 0, 1.12, 0.21, 0.85, 0.9));
    const iceRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.44, 0.035, 8, 24),
      new THREE.MeshLambertMaterial({ color: 0xa5f3fc, emissive: 0x38bdf8, emissiveIntensity: 1.2 })
    );
    iceRing.position.set(0, 1.24, -0.30);
    iceRing.userData = { animKind: 'spinZ' };
    g.add(iceRing); p.animNodes.push(iceRing);
    p.auraParticles = makeAuraParticles(g, 0x67e8f9, 12, 0.78, 0.45, 2.05);
  } else if (skinId === 'royal_mecha') {
    // 機甲頭盔＋V字金天線＋發光藍眼罩
    head.add(vx(0.58, 0.22, 0.58, 0xf8fafc, 0, 0.26, 0));
    head.add(gvx(0.56, 0.11, 0.08, 0x38bdf8, 0, 0.04, 0.285, 1.35));
    head.add(gvx(0.06, 0.28, 0.06, 0xfacc15, -0.14, 0.46, 0.14, 1.15, 1, [0, 0, 0.45]));
    head.add(gvx(0.06, 0.28, 0.06, 0xfacc15, 0.14, 0.46, 0.14, 1.15, 1, [0, 0, -0.45]));
    // 重裝肩甲＋胸口藍光反應爐＋雙噴射光翼
    g.add(vx(0.36, 0.22, 0.36, 0xf1f5f9, -0.46, 1.44, 0));
    g.add(vx(0.36, 0.22, 0.36, 0xf1f5f9, 0.46, 1.44, 0));
    g.add(gvx(0.38, 0.05, 0.38, 0xfacc15, -0.46, 1.56, 0, 1.1));
    g.add(gvx(0.38, 0.05, 0.38, 0xfacc15, 0.46, 1.56, 0, 1.1));
    g.add(vx(0.64, 0.46, 0.07, 0xf8fafc, 0, 1.14, 0.21));
    g.add(gvx(0.20, 0.20, 0.06, 0x38bdf8, 0, 1.16, 0.25, 1.4));
    const wL = buildWing(-1, { bone: 0xcbd5e1, main: 0xf8fafc, edge: 0x38bdf8 }, 'mecha');
    const wR = buildWing(1, { bone: 0xcbd5e1, main: 0xf8fafc, edge: 0x38bdf8 }, 'mecha');
    g.add(wL, wR); p.animNodes.push(wL, wR);
    p.auraParticles = makeAuraParticles(g, 0x38bdf8, 12, 0.78, 0.5, 2.0);
  } else if (skinId === 'abyss_dragon') {
    // 黑紫龍盔＋雙曲龍角＋發光紫紅眼裂
    head.add(vx(0.58, 0.24, 0.58, 0x1e102b, 0, 0.24, 0));
    head.add(gvx(0.56, 0.06, 0.07, 0xe879f9, 0, 0.05, 0.29, 1.4));
    head.add(vx(0.11, 0.34, 0.11, 0x3b0764, -0.24, 0.44, -0.02, { rz: 0.42, rx: -0.22 }));
    head.add(vx(0.11, 0.34, 0.11, 0x3b0764, 0.24, 0.44, -0.02, { rz: -0.42, rx: -0.22 }));
    head.add(gvx(0.07, 0.22, 0.07, 0xf43f5e, -0.34, 0.62, -0.08, 1.35, 1, [-0.15, 0, 0.25]));
    head.add(gvx(0.07, 0.22, 0.07, 0xf43f5e, 0.34, 0.62, -0.08, 1.35, 1, [-0.15, 0, -0.25]));
    // 骨刺肩甲＋裂紋紫焰胸甲＋展開惡魔龍翼
    g.add(vx(0.36, 0.20, 0.36, 0x271338, -0.46, 1.42, 0, { rz: 0.22 }));
    g.add(vx(0.36, 0.20, 0.36, 0x271338, 0.46, 1.42, 0, { rz: -0.22 }));
    g.add(gvx(0.09, 0.26, 0.09, 0xc084fc, -0.54, 1.60, 0, 1.3, 1, [0, 0, 0.45]));
    g.add(gvx(0.09, 0.26, 0.09, 0xc084fc, 0.54, 1.60, 0, 1.3, 1, [0, 0, -0.45]));
    g.add(vx(0.64, 0.48, 0.07, 0x1e102b, 0, 1.12, 0.21));
    g.add(gvx(0.24, 0.24, 0.06, 0xf43f5e, 0, 1.14, 0.25, 1.45, 1, [0, 0, Math.PI / 4]));
    g.add(gvx(0.64, 0.05, 0.40, 0xc084fc, 0, 0.74, 0, 1.25));
    const wL = buildWing(-1, { bone: 0x1e102b, mem: 0x581c87, edge: 0xf43f5e }, 'dragon');
    const wR = buildWing(1, { bone: 0x1e102b, mem: 0x581c87, edge: 0xf43f5e }, 'dragon');
    g.add(wL, wR); p.animNodes.push(wL, wR);
    p.auraParticles = makeAuraParticles(g, 0xe879f9, 14, 0.84, 0.4, 2.15);
  } else if (skinId === 'celestial_seraph') {
    // 聖金懸浮光環＋額冠
    head.add(gvx(0.56, 0.06, 0.56, 0xfacc15, 0, 0.26, 0, 1.15));
    const haloWrap = new THREE.Group();
    haloWrap.position.set(0, 2.16, 0);
    haloWrap.userData = { animKind: 'floatSpin', floatBaseY: 2.16 };
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.04, 10, 26),
      new THREE.MeshLambertMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 1.45 })
    );
    halo.rotation.x = Math.PI / 2;
    haloWrap.add(halo);
    g.add(haloWrap); p.animNodes.push(haloWrap);
    // 聖金肩甲＋白金披風＋多層展開發光能量光翼
    g.add(vx(0.34, 0.18, 0.34, 0xfef08a, -0.45, 1.43, 0, { rz: 0.18 }));
    g.add(vx(0.34, 0.18, 0.34, 0xfef08a, 0.45, 1.43, 0, { rz: -0.18 }));
    g.add(gvx(0.36, 0.05, 0.36, 0xffffff, -0.45, 1.52, 0, 1.2, 1, [0, 0, 0.18]));
    g.add(gvx(0.36, 0.05, 0.36, 0xffffff, 0.45, 1.52, 0, 1.2, 1, [0, 0, -0.18]));
    g.add(gvx(0.18, 0.28, 0.05, 0xfacc15, 0, 1.14, 0.21, 1.35));
    g.add(vx(0.58, 0.88, 0.05, 0xf8fafc, 0, 0.96, -0.24, { rx: 0.12 }));
    g.add(gvx(0.60, 0.05, 0.06, 0xfde047, 0, 0.56, -0.30, 1.3));
    const wL = buildWing(-1, { main: 0xfef9c3, edge: 0xfacc15 }, 'angel');
    const wR = buildWing(1, { main: 0xfef9c3, edge: 0xfacc15 }, 'angel');
    g.add(wL, wR); p.animNodes.push(wL, wR);
    p.auraParticles = makeAuraParticles(g, 0xfef08a, 16, 0.86, 0.45, 2.2);
  }
  buildOutfitRig(p, validOutfit(p.outfit));
}

export function animateAvatarEffects(p, dt, timeSec) {
  if (!p) return;
  if (Array.isArray(p.animNodes)) {
    for (const node of p.animNodes) {
      const k = node.userData?.animKind;
      if (k === 'floatSpin') {
        node.position.y = (node.userData.floatBaseY || 2.1) + Math.sin(timeSec * 2.6) * 0.06;
        node.rotation.y += dt * 1.4;
      } else if (k === 'spinZ') {
        node.rotation.z += dt * 1.2;
      } else if (k === 'wing') {
        const s = node.userData.side || 1;
        node.rotation.y = (node.userData.baseRy || s * 0.34) + Math.sin(timeSec * 3.1) * 0.16 * s;
      }
    }
  }
  if (Array.isArray(p.auraParticles)) {
    for (const m of p.auraParticles) {
      const u = m.userData;
      const a = u.angle + timeSec * u.speed;
      m.position.x = Math.cos(a) * u.radius;
      m.position.z = Math.sin(a) * u.radius;
      m.position.y = u.baseY + Math.sin(timeSec * 2.4 + u.phase) * u.bobAmp;
      m.rotation.y += dt * 2.2;
      m.rotation.x += dt * 1.5;
    }
  }
}

// 建立給 3D 櫥窗商店使用的獨立角色骨架
export function createShowcaseAvatar(skinId = 'default', appearance = null) {
  const g = new THREE.Group();
  const parts = {};
  parts.body = vx(0.6, 0.7, 0.36, 0x4f81d9, 0, 1.05, 0);
  parts.head = new THREE.Group();
  parts.head.position.set(0, 1.65, 0);
  parts.headCube = vx(0.5, 0.5, 0.5, 0xf1c9a5, 0, 1.65, 0);
  parts.armL = new THREE.Group(); parts.armL.position.set(-0.4, 1.35, 0);
  parts.armL.add(vx(0.2, 0.66, 0.22, 0x4f81d9, 0, -0.3, 0));
  parts.armR = new THREE.Group(); parts.armR.position.set(0.4, 1.35, 0);
  parts.armR.add(vx(0.2, 0.66, 0.22, 0x4f81d9, 0, -0.3, 0));
  parts.legL = new THREE.Group(); parts.legL.position.set(-0.16, 0.7, 0);
  parts.legL.add(vx(0.24, 0.7, 0.26, 0x34495e, 0, -0.35, 0));
  parts.legR = new THREE.Group(); parts.legR.position.set(0.16, 0.7, 0);
  parts.legR.add(vx(0.24, 0.7, 0.26, 0x34495e, 0, -0.35, 0));
  for (const k of ['body', 'head', 'armL', 'armR', 'legL', 'legR']) g.add(parts[k]);
  g.add(parts.headCube);
  const av = { group: g, parts, skinId: null, appearanceKey: null, auraParticles: [], animNodes: [] };
  applyAvatarLook(av, skinId, appearance);
  return av;
}
