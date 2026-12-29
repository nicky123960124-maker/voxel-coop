// 純方塊體素玩家武器 3D 模型建構器（11 把武器，依南瓜 weapons-design.md 規格配色與輪廓）
import * as THREE from 'three';
import { findTemplateEntry } from '/shared/plant-cores.js';

const _patternTexCache = new Map();
function getPatternTexture(patternEntry) {
  if (!patternEntry || typeof document === 'undefined') return null;
  const key = patternEntry.key;
  if (_patternTexCache.has(key)) return _patternTexCache.get(key);
  const c = document.createElement('canvas');
  c.width = 16; c.height = 16;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 16, 16);
  ctx.fillStyle = patternEntry.accent || '#fbbf24';
  const st = patternEntry.style || 'stripe';
  if (st === 'stripe') {
    for (let i = -16; i < 32; i += 4) { ctx.fillRect(i, 0, 2, 16); }
  } else if (st === 'grid') {
    for (let i = 0; i < 16; i += 4) { ctx.fillRect(i, 0, 1, 16); ctx.fillRect(0, i, 16, 1); }
  } else if (st === 'rune') {
    ctx.fillRect(2, 2, 12, 2); ctx.fillRect(7, 2, 2, 12); ctx.fillRect(3, 12, 10, 2);
  } else if (st === 'scale') {
    for (let y = 0; y < 16; y += 4) for (let x = (y % 8 ? 2 : 0); x < 16; x += 4) ctx.fillRect(x, y, 2, 2);
  } else if (st === 'filigree' || st === 'crest') {
    ctx.fillRect(0, 0, 16, 2); ctx.fillRect(0, 14, 16, 2); ctx.fillRect(6, 5, 4, 6); ctx.fillRect(4, 7, 8, 2);
  } else if (st === 'vein' || st === 'crack') {
    ctx.fillRect(2, 1, 2, 5); ctx.fillRect(4, 5, 3, 2); ctx.fillRect(7, 6, 2, 6); ctx.fillRect(9, 10, 4, 2);
  } else if (st === 'starry') {
    ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#7dd3fc'; ctx.fillRect(2, 3, 2, 2); ctx.fillRect(11, 2, 1, 1); ctx.fillRect(7, 9, 2, 2);
    ctx.fillStyle = '#fde047'; ctx.fillRect(13, 11, 2, 2); ctx.fillRect(4, 13, 1, 1);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  _patternTexCache.set(key, tex);
  return tex;
}


const V = 0.0625; // 1 體素 = 0.0625 遊戲單位

const RARITY_ACCENT = {
  common:    null,
  rare:      { main: 0x4f8fe0, glow: 0x8fc0ff, motes: 0 },
  epic:      { main: 0x9a5ce0, glow: 0xc49cff, motes: 1 },
  legendary: { main: 0xf0c040, glow: 0xffe58a, motes: 2 },
  mythic:    { main: 0xd8324a, glow: 0xff7a6a, alt: 0xf6cf4e, motes: 3 },
};

function makeMat(hex, emissiveHex = 0x000000, emissiveIntensity = 0, opacity = 1) {
  const opts = { color: hex, roughness: 0.72, metalness: 0.12 };
  if (emissiveIntensity > 0) {
    opts.emissive = new THREE.Color(emissiveHex || hex);
    opts.emissiveIntensity = emissiveIntensity;
  }
  if (opacity < 1) {
    opts.transparent = true;
    opts.opacity = opacity;
  }
  return new THREE.MeshStandardMaterial(opts);
}

function addBox(parent, sx, sy, sz, x, y, z, color, em = 0, emI = 0, op = 1) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(sx * V, sy * V, sz * V), makeMat(color, em, emI, op));
  m.position.set(x * V, y * V, z * V);
  parent.add(m);
  return m;
}

export function buildVoxelWeaponModel(weaponKey, rarity = 'common', opts = {}) {
  const g = new THREE.Group();
  const awakened = !!opts.awakened;
  const vfxTier = Number(opts.vfxTier) || 0;
  const rar = RARITY_ACCENT[rarity] || null;
  const trimCol = rar ? rar.main : null;
  const glowCol = rar ? rar.glow : 0xffe58a;
  const animParts = [];

  if (weaponKey === 'wooden_stick') {
    const wrapCol = trimCol || 0x7a6850;
    addBox(g, 2, 2, 1, 0, 0, -2, 0x6a3e1a);
    addBox(g, 2, 2, 4, 0, 0, 0.5, wrapCol);
    addBox(g, 2.1, 2.1, 0.6, 0, 0, -0.3, 0x5e4e3c);
    addBox(g, 2.1, 2.1, 0.6, 0, 0, 1.3, 0x5e4e3c);
    addBox(g, 2, 2, 5, 0, 0, 5, 0xb87a3a);
    addBox(g, 3, 3, 4, 0, 0, 9.5, 0xb87a3a);
    addBox(g, 3, 0.6, 4, 0, 1.3, 9.5, 0xdca25c);
    addBox(g, 2, 2, 1, 0, 0, 12, 0x8e5826);
    addBox(g, 1, 1, 1, 1.4, 0.3, 9.5, (rarity === 'legendary' || rarity === 'mythic') ? 0xf0c040 : 0x3a200c);
    if (rar && rarity !== 'rare') {
      addBox(g, 3.3, 3.3, 0.9, 0, 0, 8.2, rarity === 'mythic' ? 0xf6cf4e : trimCol, glowCol, 0.35);
    }
  } else if (weaponKey === 'demon_cannon') {
    const h = addBox(g, 2, 5, 2, 0, -3, -0.5, 0x4a3228);
    h.rotation.x = -0.25;
    addBox(g, 4, 4, 2, 0, 0, -0.5, 0x2c2a38);
    addBox(g, 4, 4, 7, 0, 0, 4, 0x403c4e);
    addBox(g, 4, 0.7, 7, 0, 1.8, 4, 0x5a5468);
    // 熔岩裂紋
    addBox(g, 0.6, 1, 1.5, 2.0, 0.3, 3, 0xf25a14, 0xf25a14, 0.55);
    addBox(g, 0.6, 1, 1.5, -2.0, -0.2, 5, 0xf25a14, 0xf25a14, 0.55);
    // 喇叭砲口＋熔岩光
    addBox(g, 6, 6, 2, 0, 0, 8.5, trimCol && rarity !== 'rare' ? trimCol : 0x5a5468);
    addBox(g, 4, 4, 1, 0, 0, 9.3, 0xff9a24, 0xff9a24, 0.7);
    addBox(g, 2, 2, 0.8, 0, 0, 9.6, 0xffd85a, 0xffd85a, 0.8);
    if (trimCol) addBox(g, 4.4, 4.4, 0.9, 0, 0, 0.2, trimCol, glowCol, 0.35);
  } else if (weaponKey === 'demon_bomb') {
    addBox(g, 6, 6, 6, 0, 1, 2, 0x403c4e);
    addBox(g, 4, 1, 4, 0, 4.3, 2, 0x5a5468);
    addBox(g, 4, 1, 4, 0, -2.3, 2, 0x2c2a38);
    addBox(g, 1, 4, 4, 3.2, 1, 2, 0x2c2a38);
    addBox(g, 1, 4, 4, -3.2, 1, 2, 0x403c4e);
    // 熔岩裂縫
    addBox(g, 1, 1, 1, 1.5, 2.2, 5.1, 0xf25a14, 0xf25a14, 0.55);
    addBox(g, 1, 1, 1, 0.4, 1.2, 5.1, 0xf25a14, 0xf25a14, 0.55);
    addBox(g, 1, 1, 1, -0.7, 0.2, 5.1, 0xf25a14, 0xf25a14, 0.55);
    // 頸部＋引信＋火花
    addBox(g, 2, 1.2, 2, 0, 5.1, 2, trimCol || 0xc8cfdb);
    addBox(g, 1, 2.2, 1, 0.5, 6.5, 2.5, 0xad6e32);
    const spark = addBox(g, 1.3, 1.3, 1.3, 1.0, 7.8, 3.0, 0xffd85a, 0xff9a24, 0.85);
    animParts.push((t) => { spark.scale.setScalar(0.85 + Math.sin(t * 14) * 0.2); });
  } else if (weaponKey === 'insect_staff') {
    addBox(g, 2, 1, 2, 0, -6, 0, 0x243610);
    addBox(g, 2, 12, 2, 0, 0.5, 0, 0x5a7a2a);
    addBox(g, 2.3, 1.2, 2.3, 0, -2, 0, 0xa8c860);
    addBox(g, 2.3, 1.2, 2.3, 0, 2, 0, trimCol || 0xa8c860);
    // 卵晶＋青綠亮心＋兩側蟲翅
    const egg = addBox(g, 3.6, 4.4, 3.6, 0, 8.8, 0, 0xa8e84a, 0xa8e84a, 0.55);
    addBox(g, 2.2, 2.2, 3.9, 0, 8.8, 0, 0x3fc0a0, 0x3fc0a0, 0.75);
    const lw = addBox(g, 3.4, 1.6, 0.7, -3.4, 9.2, 0, 0x74c02c, 0xa8e84a, 0.3, 0.85);
    const rw = addBox(g, 3.4, 1.6, 0.7, 3.4, 9.2, 0, 0x74c02c, 0xa8e84a, 0.3, 0.85);
    lw.rotation.z = 0.35; rw.rotation.z = -0.35;
    animParts.push((t) => {
      egg.position.y = (8.8 + Math.sin(t * 3.5) * 0.35) * V;
      lw.rotation.z = 0.35 + Math.sin(t * 10) * 0.14;
      rw.rotation.z = -0.35 - Math.sin(t * 10) * 0.14;
    });
  } else if (weaponKey === 'insect_crossbow') {
    // 弩托＋水平弩弓＋發光毒箭
    addBox(g, 2.2, 2.2, 11, 0, 0, 4, 0x5a4224);
    addBox(g, 2, 3.5, 2, 0, -2.5, -0.5, 0x3e2d18);
    addBox(g, 13, 1.4, 2, 0, 0.6, 7.5, 0x4a8a1e);
    addBox(g, 2, 1.4, 2.8, -6.5, 0.6, 6.4, trimCol || 0x2f5a12);
    addBox(g, 2, 1.4, 2.8, 6.5, 0.6, 6.4, trimCol || 0x2f5a12);
    // 弓弦＋毒箭
    addBox(g, 12, 0.4, 0.4, 0, 0.8, 5.2, 0xd8e8c8);
    addBox(g, 0.9, 0.9, 9, 0, 1.4, 6.2, 0xb8ff3a, 0xb8ff3a, 0.65);
    addBox(g, 1.8, 1.2, 2, 0, 1.4, 11.2, 0x4ade80, 0xb8ff3a, 0.75);
  } else if (weaponKey === 'dragon_sword') {
    // 龍鱗重劍：厚重金棕劍身＋琥珀寶石護手
    addBox(g, 2, 2, 2, 0, 0, -4.5, 0x8a5a16);
    addBox(g, 1.8, 1.8, 5, 0, 0, -1, 0x5e3a0e);
    addBox(g, 7.5, 2.2, 2, 0, 0, 2.2, trimCol || 0xd8a42a);
    addBox(g, 2, 2, 2.4, 0, 0, 2.2, 0xffc040, 0xffc040, 0.7);
    addBox(g, 4.2, 1.3, 13, 0, 0, 9.8, 0xd8a42a);
    addBox(g, 2.0, 1.5, 11, 0, 0, 9.6, 0x8a5a16);
    addBox(g, 3.0, 1.1, 3, 0, 0, 17.5, 0xf8dc6a);
    addBox(g, 1.6, 1.0, 2, 0, 0, 19.6, 0xffe88a, 0xffc040, 0.45);
  } else if (weaponKey === 'dragon_shield') {
    // 古龍盾面＋龍眼豎瞳
    addBox(g, 12, 4, 1.2, 0, 4, 2, 0xd8a42a);
    addBox(g, 10, 4, 1.2, 0, 0, 2, 0xd8a42a);
    addBox(g, 6, 3, 1.2, 0, -3.5, 2, 0xb8801e);
    addBox(g, 2, 2, 1.2, 0, -6, 2, 0x8a5a16);
    addBox(g, 12, 1.2, 2, 0, 6.2, 2, trimCol || 0xf8dc6a);
    addBox(g, 1.2, 8, 2, -5.8, 2, 2, 0xf2cc52);
    addBox(g, 1.2, 8, 2, 5.8, 2, 2, 0xf2cc52);
    // 龍眼
    addBox(g, 4, 4, 1.0, 0, 1.2, 2.8, 0xffc040, 0xffc040, 0.65);
    addBox(g, 1.1, 2.6, 1.2, 0, 1.2, 3.0, 0x2a0e04);
    addBox(g, 2, 4, 2, 0, 1, 0.6, 0x5e3a0e);
  } else if (weaponKey === 'alien_amplifier') {
    // 嚴格依南瓜設計：紫色短握桿＋V 形青色雙叉托座＋懸浮青紫菱形晶核＋左右分離浮空晶片（無封閉外環）
    addBox(g, 2, 1, 2, 0, -4.5, 0, 0x6432b8);
    addBox(g, 3, 1, 3, 0, -3.5, 0, rarity === 'rare' ? 0x4f8fe0 : 0x4fe0f4);
    addBox(g, 2, 3, 2, 0, -1.5, 0, 0x8a52e0);
    addBox(g, 2.2, 1, 2.2, 0, 0.5, 0, trimCol || 0x4fe0f4, glowCol, 0.35);
    addBox(g, 2, 3, 2, 0, 2.5, 0, 0x8a52e0);
    addBox(g, 4, 1, 3, 0, 4.5, 0, 0x4fe0f4);
    // V 形雙叉托座
    addBox(g, 1, 2, 2, -1.5, 6, 0, 0x4fe0f4);
    addBox(g, 1, 2, 2, -2.5, 8, 0, 0xa8f8ff);
    addBox(g, 1, 2, 2, -3.5, 10, 0, trimCol || 0xa8f8ff, glowCol, trimCol ? 0.35 : 0);
    addBox(g, 1, 2, 2, 1.5, 6, 0, 0x1aa8c8);
    addBox(g, 1, 2, 2, 2.5, 8, 0, 0x4fe0f4);
    addBox(g, 1, 2, 2, 3.5, 10, 0, trimCol || 0x4fe0f4, glowCol, trimCol ? 0.35 : 0);
    // 懸浮菱形晶核（左青右紫）
    const coreG = new THREE.Group();
    coreG.position.set(0, 11.5 * V, 0);
    addBox(coreG, 1, 1, 1, 0, -4, 0, 0x6432b8, 0x6432b8, 0.4);
    addBox(coreG, 1.5, 2, 2, -0.75, -2.5, 0, 0x1aa8c8, 0x1aa8c8, 0.45);
    addBox(coreG, 1.5, 2, 2, 0.75, -2.5, 0, 0x8a52e0, 0x8a52e0, 0.45);
    addBox(coreG, 2, 3, 3, -1.5, 0, 0, 0x4fe0f4, 0x4fe0f4, 0.55);
    addBox(coreG, 1, 3, 3, 0, 0, 0, 0xb484f6, 0xb484f6, 0.55);
    addBox(coreG, 2, 3, 3, 1.5, 0, 0, 0x8a52e0, 0x8a52e0, 0.55);
    addBox(coreG, 1.5, 2, 2, -0.75, 2.5, 0, 0xa8f8ff, 0xa8f8ff, 0.55);
    addBox(coreG, 1.5, 2, 2, 0.75, 2.5, 0, 0xb484f6, 0xb484f6, 0.55);
    addBox(coreG, 1, 1, 1, 0, 4, 0, 0xa8f8ff, 0xa8f8ff, 0.55);
    addBox(coreG, 1.1, 1.1, 0.8, 0, 0, 1.7, 0xe0c8ff, 0xe0c8ff, 0.75);
    g.add(coreG);
    // 左右分離浮空晶片（繞晶核緩慢繞行）
    const orbitG = new THREE.Group();
    orbitG.position.set(0, 13 * V, 0);
    const lShard = new THREE.Group();
    lShard.position.set(-6.5 * V, 0, 0); lShard.rotation.z = 0.42;
    addBox(lShard, 1, 2, 1, 0, -2, 0, 0x6432b8, 0x6432b8, 0.4);
    addBox(lShard, 2, 2, 1, 0, 0, 0, 0x8a52e0, 0x8a52e0, 0.45);
    addBox(lShard, 1, 2, 1, 0, 2, 0, 0xb484f6, 0xb484f6, 0.5);
    orbitG.add(lShard);
    const rShard = new THREE.Group();
    rShard.position.set(6.5 * V, 0, 0); rShard.rotation.z = -0.42;
    addBox(rShard, 1, 2, 1, 0, -2, 0, 0x1aa8c8, 0x1aa8c8, 0.4);
    addBox(rShard, 2, 2, 1, 0, 0, 0, 0x4fe0f4, 0x4fe0f4, 0.45);
    addBox(rShard, 1, 2, 1, 0, 2, 0, 0xa8f8ff, 0xa8f8ff, 0.5);
    orbitG.add(rShard);
    if (rarity === 'legendary' || rarity === 'mythic') {
      const bShard = new THREE.Group();
      bShard.position.set(0, 0, -6.5 * V);
      addBox(bShard, 1.4, 3.2, 1, 0, 0, 0, rarity === 'mythic' ? 0xd8324a : 0xf0c040, 0xf6cf4e, 0.55);
      orbitG.add(bShard);
    }
    g.add(orbitG);
    animParts.push((t) => {
      coreG.rotation.y = t * 1.05;
      coreG.position.y = (11.5 + Math.sin(t * 2.4) * 0.5) * V;
      orbitG.rotation.y = t * 0.78;
      lShard.position.y = Math.sin(t * 2.6) * 0.5 * V;
      rShard.position.y = -Math.sin(t * 2.6) * 0.5 * V;
    });
  } else if (weaponKey === 'alien_boomerang') {
    addBox(g, 3, 1.8, 3, 0, 0, 0, trimCol || 0x6432b8);
    const la = new THREE.Group();
    la.rotation.y = -0.68;
    addBox(la, 2, 1, 8, 0, 0, 4.5, 0x8a52e0);
    addBox(la, 0.8, 1.1, 8, -1.2, 0, 4.5, 0x4fe0f4, 0x4fe0f4, 0.65);
    addBox(la, 2, 1, 1.2, 0, 0, 8.8, 0xa8f8ff, 0xa8f8ff, 0.6);
    g.add(la);
    const ra = new THREE.Group();
    ra.rotation.y = 0.68;
    addBox(ra, 2, 1, 8, 0, 0, 4.5, 0x8a52e0);
    addBox(ra, 0.8, 1.1, 8, 1.2, 0, 4.5, 0x4fe0f4, 0x4fe0f4, 0.65);
    addBox(ra, 2, 1, 1.2, 0, 0, 8.8, 0xa8f8ff, 0xa8f8ff, 0.6);
    g.add(ra);
  } else if (weaponKey === 'sky_bow') {
    addBox(g, 2, 4, 2, 0, 0, 1.5, rarity === 'mythic' ? 0xd8324a : 0xe8b83a);
    const ub = addBox(g, 1.2, 8, 2, 0, 5.5, 0.8, 0xd8e2ee); ub.rotation.x = -0.22;
    const lb = addBox(g, 1.2, 8, 2, 0, -5.5, 0.8, 0xd8e2ee); lb.rotation.x = 0.22;
    addBox(g, 1.2, 3, 1.4, 0, 10, -0.4, trimCol || 0xf4f8fc, glowCol, trimCol ? 0.35 : 0);
    addBox(g, 1.2, 3, 1.4, 0, -10, -0.4, trimCol || 0xf4f8fc, glowCol, trimCol ? 0.35 : 0);
    addBox(g, 1.4, 2.2, 1.2, 0, 5.5, 2.0, 0x5aa0dc);
    addBox(g, 1.4, 2.2, 1.2, 0, -5.5, 2.0, 0x5aa0dc);
    // 弓弦＋箭
    addBox(g, 0.4, 19.5, 0.4, 0, 0, -0.8, 0xd8e2ee);
    addBox(g, 0.8, 0.8, 11, 0, 0, 4.5, 0xf4f8fc);
    addBox(g, 1.8, 1.2, 2.2, 0, 0, 10.5, 0xb8e0fa, 0xb8e0fa, 0.65);
  } else if (weaponKey === 'sky_spear') {
    addBox(g, 2, 2, 1, 0, 0, -5, 0xa8b4c8);
    addBox(g, 1.2, 1.2, 19, 0, 0, 4.5, 0xd8e2ee);
    addBox(g, 2.4, 2.4, 1.2, 0, 0, 14.5, trimCol || 0xe8b83a, glowCol, trimCol ? 0.4 : 0);
    addBox(g, 1, 3, 1, 0, -2.4, 14.5, 0x5aa0dc);
    addBox(g, 3, 2.2, 2.2, 0, 0, 16.2, 0x8cc8f0, 0x8cc8f0, 0.35);
    addBox(g, 2.2, 1.8, 3.2, 0, 0, 18.8, 0xb8e0fa, 0xb8e0fa, 0.55);
    addBox(g, 1.2, 1.2, 2.2, 0, 0, 21.4, 0xe0f4ff, 0xe0f4ff, 0.7);
  }

  // 稀有度／覺醒繞行小光點（柔和體素小方塊）
  const moteCount = Math.min(4, (rar ? rar.motes : 0) + (awakened ? 1 : 0) + (vfxTier >= 3 ? 1 : 0));
  if (moteCount > 0) {
    const moteGrp = new THREE.Group();
    const isVert = weaponKey === 'insect_staff' || weaponKey === 'alien_amplifier' || weaponKey === 'sky_bow' || weaponKey === 'dragon_shield';
    if (!isVert) moteGrp.position.set(0, 0, 7 * V);
    else moteGrp.position.set(0, 5 * V, 0);
    const motes = [];
    for (let i = 0; i < moteCount; i++) {
      const col = (rarity === 'mythic' && i % 2 === 1) ? 0xf6cf4e : (awakened && i === 0 ? 0xffe58a : glowCol);
      const m = new THREE.Mesh(new THREE.BoxGeometry(0.8 * V, 0.8 * V, 0.8 * V), makeMat(col, col, 0.7, 0.65));
      moteGrp.add(m);
      motes.push({ m, phase: (Math.PI * 2 * i) / moteCount });
    }
    g.add(moteGrp);
    animParts.push((t) => {
      for (const item of motes) {
        const a = t * 2.1 + item.phase;
        if (isVert) {
          item.m.position.set(Math.cos(a) * 5.2 * V, Math.sin(a * 1.3) * 1.5 * V, Math.sin(a) * 5.2 * V);
        } else {
          item.m.position.set(Math.cos(a) * 3.5 * V, Math.sin(a) * 3.5 * V, Math.sin(a * 0.7) * 2.2 * V);
        }
      }
    });
  }


  // 🎨 20261229s 武器外觀模板（純外觀：紋路／顏色／特效）＋ 當局 Lv.5 爆發發光拖尾
  const tpl = opts.template || null;
  const matchLv = Number(opts.matchLv) || 1;
  const isVert = weaponKey === 'insect_staff' || weaponKey === 'alien_amplifier' || weaponKey === 'sky_bow' || weaponKey === 'dragon_shield';
  const patEntry = tpl && tpl.pattern ? findTemplateEntry('pattern', tpl.pattern.key) : null;
  const colEntry = tpl && tpl.color ? findTemplateEntry('color', tpl.color.key) : null;
  const fxEntry  = tpl && tpl.effect ? findTemplateEntry('effect', tpl.effect.key) : null;
  const patTex = patEntry ? getPatternTexture(patEntry) : null;

  if (patTex || colEntry || matchLv >= 5 || awakened) {
    const tintColor = colEntry ? new THREE.Color(colEntry.hex || 0x38bdf8) : null;
    const tintStr = colEntry ? (colEntry.tintStrength || 0.4) : 0;
    const matsToAnimate = [];
    g.traverse((obj) => {
      if (!obj.isMesh || !obj.material) return;
      const mat = obj.material;
      if (patTex) {
        mat.map = patTex;
        mat.needsUpdate = true;
      }
      if (tintColor && mat.color) {
        mat.color.lerp(tintColor, tintStr);
      }
      if (colEntry && colEntry.rainbow) {
        matsToAnimate.push(mat);
      }
      if (matchLv >= 5) {
        if (!mat.emissive || mat.emissiveIntensity < 0.35) {
          mat.emissive = new THREE.Color(colEntry ? (colEntry.hex || 0xfacc15) : 0xfacc15);
          mat.emissiveIntensity = Math.max(mat.emissiveIntensity || 0, 0.45);
        }
      } else if (awakened && mat.emissiveIntensity < 0.2) {
        mat.emissive = new THREE.Color(0xffe58a);
        mat.emissiveIntensity = 0.22;
      }
    });
    if (matsToAnimate.length) {
      const tmpC = new THREE.Color();
      animParts.push((t) => {
        tmpC.setHSL((t * 0.35) % 1, 0.85, 0.62);
        for (const m of matsToAnimate) {
          m.emissive = tmpC.clone();
          m.emissiveIntensity = 0.42;
        }
      });
    }
  }

  // 模板特效粒子（體素方塊環繞／上升）
  if (fxEntry) {
    const fxGrp = new THREE.Group();
    if (!isVert) fxGrp.position.set(0, 0, 7 * V);
    else fxGrp.position.set(0, 5 * V, 0);
    const fxCount = Math.min(10, fxEntry.count || 4);
    const fxBits = [];
    for (let i = 0; i < fxCount; i++) {
      const col = fxEntry.color || 0x7dd3fc;
      const sz = (fxEntry.rarity === 'hidden' || fxEntry.rarity === 'mythic' ? 1.0 : 0.78) * V;
      const bm = new THREE.Mesh(new THREE.BoxGeometry(sz, sz, sz), makeMat(col, col, 0.85, 0.82));
      fxGrp.add(bm);
      fxBits.push({ m: bm, phase: (Math.PI * 2 * i) / fxCount, i });
    }
    g.add(fxGrp);
    const tmpC = new THREE.Color();
    animParts.push((t) => {
      for (const b of fxBits) {
        const a = t * (fxEntry.rarity === 'hidden' ? 3.2 : 2.4) + b.phase;
        const r = (fxEntry.kind === 'halo' || fxEntry.kind === 'galaxy' ? 5.8 : 4.2) * V;
        if (isVert) b.m.position.set(Math.cos(a) * r, Math.sin(a * 1.4) * 3.0 * V, Math.sin(a) * r);
        else b.m.position.set(Math.cos(a) * r, Math.sin(a) * r, Math.sin(a * 0.9) * 3.4 * V);
        if (fxEntry.rainbow) {
          tmpC.setHSL(((t * 0.45) + b.i / fxCount) % 1, 0.9, 0.65);
          b.m.material.color.copy(tmpC);
          b.m.material.emissive.copy(tmpC);
        }
      }
    });
  }

  // 當局 Lv.5 爆發光環＋拖尾方塊
  if (matchLv >= 5) {
    const burstGrp = new THREE.Group();
    if (!isVert) burstGrp.position.set(0, 0, 8 * V);
    else burstGrp.position.set(0, 6 * V, 0);
    const trails = [];
    for (let i = 0; i < 6; i++) {
      const sz = (1.15 - i * 0.12) * V;
      const tm = new THREE.Mesh(new THREE.BoxGeometry(sz, sz, sz), makeMat(0xfde047, 0xfacc15, 0.95, 0.78 - i * 0.08));
      burstGrp.add(tm);
      trails.push({ m: tm, i });
    }
    g.add(burstGrp);
    animParts.push((t) => {
      for (const tr of trails) {
        const a = t * 4.5 - tr.i * 0.55;
        const r = (4.8 + Math.sin(t * 6 + tr.i) * 0.7) * V;
        if (isVert) tr.m.position.set(Math.cos(a) * r, (tr.i - 2.5) * 1.2 * V, Math.sin(a) * r);
        else tr.m.position.set(Math.cos(a) * r, Math.sin(a) * r, -tr.i * 1.5 * V);
      }
    });
  }

  g.userData.weaponKey = weaponKey;

  g.userData.rarity = rarity;
  g.userData.awakened = awakened;
  g.userData.animate = (t) => { for (const fn of animParts) fn(t); };
  return g;
}

export function buildWeaponSummonBugMesh(big = false, rarity = 'rare', awakened = false) {
  const g = new THREE.Group();
  const s = big ? 1.45 : 1.0;
  const bodyCol = big || awakened ? 0x84cc16 : 0x5a7a2a;
  const accentCol = rarity === 'mythic' ? 0xf6cf4e : 0xa8e84a;
  addBox(g, 5 * s, 3 * s, 6 * s, 0, 2.2 * s, 0, bodyCol);
  addBox(g, 3.6 * s, 2.4 * s, 3 * s, 0, 2.4 * s, 4 * s, 0x3a5218);
  addBox(g, 1 * s, 1 * s, 1 * s, -1.2 * s, 3 * s, 5.4 * s, 0xd8ff7a, 0xd8ff7a, 0.7);
  addBox(g, 1 * s, 1 * s, 1 * s, 1.2 * s, 3 * s, 5.4 * s, 0xd8ff7a, 0xd8ff7a, 0.7);
  addBox(g, 4.2 * s, 1.2 * s, 3.5 * s, 0, 4 * s, -0.5 * s, accentCol, accentCol, 0.35);
  return g;
}

export function buildWeaponBoomerangMesh(rarity = 'rare', awakened = false) {
  const g = buildVoxelWeaponModel('alien_boomerang', rarity, { awakened });
  g.scale.setScalar(1.35);
  return g;
}
