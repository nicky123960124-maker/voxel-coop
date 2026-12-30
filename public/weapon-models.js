// 純方塊體素玩家武器 3D 模型建構器（11 把武器，依南瓜 weapons-design.md 規格配色與輪廓）
import * as THREE from 'three';
import { findTemplateEntry } from '/shared/plant-cores.js';
import { getPatternTexture, attachWeaponTemplateFx, getWeaponTemplateVfx } from '/weapon-template-art.js';
export { getPatternTexture, disposeWeaponModel, setWeaponTemplateVfx, weaponTemplateParticleStats } from '/weapon-template-art.js';

const _white = new THREE.Color(0xffffff);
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

import { applySkinToModel, skinActiveFor, getWeaponSkin } from './weapon-skin-runtime.js';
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

  const bodyParts = [];
  g.traverse((o) => { if (o.isMesh) bodyParts.push(o); });
  g.userData.weaponBodyParts = bodyParts;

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
  const starry = !!patEntry && patEntry.key === 'starry_sky';
  const patTex = patEntry ? getPatternTexture(patEntry, colEntry && !starry ? 'tint' : 'color') : null;

  if (patTex || colEntry || matchLv >= 5 || awakened) {
    const tintStr = colEntry ? (colEntry.tintStrength || 0.4) : 0;
    const matsToAnimate = [];
    const bodySet = new Set(bodyParts);
    const palette = {};
    if (colEntry) {
      for (const k of ['primary', 'secondary', 'accent', 'emissive']) palette[k] = new THREE.Color(colEntry[k] || colEntry.css || '#38bdf8');
    }
    // 依各部件體積找出主要材質，讓武器主體使用主色
    const lumOf = (m) => {
      const c = m.color.getHSL({ h: 0, s: 0, l: 0 }, THREE.SRGBColorSpace);
      return c.l;
    };
    const ranks = bodyParts.map((o) => {
      const pr = o.geometry.parameters || {};
      return { o, l: lumOf(o.material), vol: (pr.width || 1) * (pr.height || 1) * (pr.depth || 1) };
    });
    const sorted = ranks.slice().sort((x, y) => x.l - y.l);
    const totalVol = sorted.reduce((n, x) => n + x.vol, 0) || 1;
    let accVol = 0, median = 0.5;
    for (const x of sorted) { accVol += x.vol; if (accVol >= totalVol / 2) { median = x.l; break; } }
    const roleOf = new Map();
    for (const x of ranks) {
      const m = x.o.material;
      let role = 'primary';
      if (m.emissive && m.emissive.getHex() !== 0 && m.emissiveIntensity > 0) role = 'emissive';
      else if (median - x.l > 0.2) role = 'secondary';
      else if (x.l - median > 0.16) role = 'accent';
      roleOf.set(x.o, role);
    }
    // 沒有自然點綴部位的武器，選較小的亮色部件當鑲邊
    if (colEntry && !Array.from(roleOf.values()).includes('accent')) {
      const candidates = ranks.filter((x) => roleOf.get(x.o) === 'primary').sort((x, y) => y.l - x.l);
      const n = Math.max(1, Math.floor(candidates.length / 5));
      for (const x of candidates.slice(0, n)) if (candidates.length > 2) roleOf.set(x.o, 'accent');
    }
    const glowTex = patEntry && patEntry.rarity === 'mythic' ? getPatternTexture(patEntry, 'glow') : null;

    g.traverse((obj) => {
      if (!obj.isMesh || !obj.material) return;
      const mat = obj.material;
      const role = bodySet.has(obj) ? (roleOf.get(obj) || 'primary') : 'accent';
      if (patTex) {
        mat.map = patTex;
        mat.needsUpdate = true;
      }
      if (starry && mat.color) {
        // 星空紋路保留原彩色，不染色
        mat.color.set(0xffffff);
      } else if (colEntry && mat.color) {
        const target = role === 'emissive' ? palette.accent : palette[role];
        // 主體直接呈現調色盤；極少數顏色強度仍依資料略作保留
        const strength = Math.min(1, 0.55 + tintStr * 0.8);
        mat.color.lerp(target, strength);
      } else if (patTex && mat.color && bodySet.has(obj)) {
        // 只有紋路時保留紋路本身的色調
        mat.color.lerp(new THREE.Color(0xffffff), role === 'secondary' ? 0.55 : 0.85);
      }
      mat.userData.templateRole = role;
      if (colEntry && !starry) {
        if (role === 'emissive') {
          mat.emissive.copy(palette.emissive);
          mat.emissiveIntensity = 0.4;
        } else if (glowTex && bodySet.has(obj)) {
          mat.emissive.copy(palette.emissive);
          mat.emissiveMap = glowTex;
          mat.emissiveIntensity = 0.4;
          mat.needsUpdate = true;
        }
      } else if (glowTex && bodySet.has(obj) && role !== 'emissive') {
        mat.emissive = new THREE.Color(patEntry.accent);
        mat.emissiveMap = glowTex;
        mat.emissiveIntensity = 0.35;
        mat.needsUpdate = true;
      }
      if (colEntry && colEntry.rainbow && !starry) {
        matsToAnimate.push({ mat, role });
      }
      if (matchLv >= 5) {
        if (!mat.emissive || mat.emissiveIntensity < 0.35) {
          mat.emissive = new THREE.Color(colEntry ? (colEntry.emissive || 0xfacc15) : 0xfacc15);
          mat.emissiveIntensity = Math.max(mat.emissiveIntensity || 0, 0.45);
        }
      } else if (awakened && mat.emissiveIntensity < 0.2 && !starry) {
        mat.emissive = new THREE.Color(colEntry ? colEntry.emissive : 0xffe58a);
        mat.emissiveIntensity = colEntry && colEntry.key === 'void_obsidian' ? 0.08 : 0.22;
      }
    });

    if (starry) {
      animParts.push((t) => {
        if (getWeaponTemplateVfx() !== 'off') {
          patTex.offset.x = (t * 0.02) % 1;
          patTex.offset.y = (t * 0.01) % 1;
        }
      });
    }
    if (matsToAnimate.length) {
      const grad = (colEntry.gradient || []).map((c) => new THREE.Color(c));
      const tmpC = new THREE.Color();
      const tmpE = new THREE.Color();
      const speed = colEntry.huePerSecond || 0.12;
      animParts.push((t) => {
        const phase = ((t * speed) % 1 + 1) % 1;
        for (let i = 0; i < matsToAnimate.length; i++) {
          const { mat, role } = matsToAnimate[i];
          const f = (phase + (i % 6) / 6) % 1;
          if (grad.length) {
            const q = f * grad.length;
            const k = Math.floor(q) % grad.length;
            tmpC.copy(grad[k]).lerp(grad[(k + 1) % grad.length], q - Math.floor(q));
          } else tmpC.setHSL(f, 0.75, 0.62);
          mat.color.copy(tmpC);
          if (role === 'accent') mat.color.lerp(_white, 0.2);
          tmpE.copy(tmpC);
          mat.emissive.copy(tmpE);
          mat.emissiveIntensity = 0.25;
        }
      });
    }
  }

  // 模板特效粒子：共用平面 geometry 與各特效材質，一個武器一次繪製
  if (fxEntry) {
    const updateFx = attachWeaponTemplateFx(g, fxEntry, isVert, fxEntry.count);
    if (updateFx) animParts.push(updateFx);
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
  // 造型箱武器造型（優先於既有外觀模板，不改寫模板資料；無素材時回退預設外觀）
  const skin = opts.weaponSkin
    ? getWeaponSkin(opts.weaponSkin, weaponKey)
    : (opts.skin ? (typeof opts.skin === 'string' ? getWeaponSkin(opts.skin, weaponKey) : opts.skin) : skinActiveFor(weaponKey));
  if (skin) applySkinToModel(g, weaponKey, skin);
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
