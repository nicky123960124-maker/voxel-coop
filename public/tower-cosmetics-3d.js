// 純方塊 3D 王牌塔標誌 + 五大種族 Boss 專屬 3D 塔飾品（零刺眼強光、低面數、材質快取）
import * as THREE from 'three';

const matCache = new Map();
function voxelMat(hex, emissiveHex = 0x000000, emissiveIntensity = 0) {
  const key = `${hex}_${emissiveHex}_${emissiveIntensity}`;
  if (matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshLambertMaterial({
    color: hex,
    emissive: emissiveHex,
    emissiveIntensity,
  });
  matCache.set(key, m);
  return m;
}

const boxGeoCache = new Map();
function boxGeo(w, h, d) {
  const k = `${w}_${h}_${d}`;
  if (!boxGeoCache.has(k)) boxGeoCache.set(k, new THREE.BoxGeometry(w, h, d));
  return boxGeoCache.get(k);
}

function addBox(parent, w, h, d, x, y, z, color, emissive = 0x000000, emInt = 0) {
  const mesh = new THREE.Mesh(boxGeo(w, h, d), voxelMat(color, emissive, emInt));
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

// 👑 王牌塔 3D 標誌：柔和翠金方塊王冠晶體 + 地面柔和翠金環（不刺眼、多人房一眼辨識）
export function buildAceEmblem3D(rarity = 'epic') {
  const g = new THREE.Group();
  g.name = 'ace_emblem_3d';
  const gemColor = rarity === 'mythic' ? 0xfb7185 : rarity === 'legendary' ? 0xfbbf24 : rarity === 'epic' ? 0x34d399 : 0x38bdf8;

  // 浮空方塊王冠底座（翠金配色）
  const crown = new THREE.Group();
  crown.name = 'ace_crown_float';
  crown.position.y = 3.65;
  addBox(crown, 0.56, 0.14, 0.56, 0, 0, 0, 0xd97706);
  // 四角方塊冠尖
  addBox(crown, 0.14, 0.24, 0.14, -0.21, 0.16, -0.21, 0xfbbf24);
  addBox(crown, 0.14, 0.24, 0.14,  0.21, 0.16, -0.21, 0xfbbf24);
  addBox(crown, 0.14, 0.24, 0.14, -0.21, 0.16,  0.21, 0xfbbf24);
  addBox(crown, 0.14, 0.24, 0.14,  0.21, 0.16,  0.21, 0xfbbf24);
  // 中央柔和翡翠晶體方塊
  const gem = addBox(crown, 0.24, 0.28, 0.24, 0, 0.24, 0, gemColor, gemColor, 0.18);
  gem.rotation.y = Math.PI / 4;
  g.add(crown);

  // 柔和地面翠金光環（低透明度、不刺眼）
  const ringGeo = new THREE.RingGeometry(0.92, 1.08, 24);
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.30,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.06;
  g.add(ring);

  g.userData.crown = crown;
  return g;
}

// 5 款純方塊 Boss 專屬 3D 塔飾品（0 透明刺眼發光、可套用於任意防禦塔頂部）
export function buildBossCosmetic3D(cosmeticKey) {
  const g = new THREE.Group();
  g.name = 'boss_cosmetic_3d';
  g.userData.cosmeticKey = cosmeticKey;

  if (cosmeticKey === 'cosmetic_demon_horns') {
    // 🔥 魔焰雙角冠：紅黑純方塊雙角
    addBox(g, 0.62, 0.12, 0.62, 0, 0, 0, 0x1f2937);
    // 左角
    addBox(g, 0.16, 0.22, 0.16, -0.32, 0.14, 0, 0x991b1b);
    addBox(g, 0.14, 0.24, 0.14, -0.44, 0.34, 0, 0xdc2626);
    addBox(g, 0.10, 0.20, 0.10, -0.40, 0.54, 0, 0xf97316);
    // 右角
    addBox(g, 0.16, 0.22, 0.16,  0.32, 0.14, 0, 0x991b1b);
    addBox(g, 0.14, 0.24, 0.14,  0.44, 0.34, 0, 0xdc2626);
    addBox(g, 0.10, 0.20, 0.10,  0.40, 0.54, 0, 0xf97316);
    // 中央魔焰寶石
    addBox(g, 0.18, 0.18, 0.18, 0, 0.14, 0.24, 0xfb7185);
  } else if (cosmeticKey === 'cosmetic_insect_crest') {
    // 🪲 蟲群甲殼羽冠：翠綠純方塊甲殼
    addBox(g, 0.64, 0.14, 0.58, 0, 0, 0, 0x14532d);
    addBox(g, 0.50, 0.16, 0.44, 0, 0.14, -0.04, 0x16a34a);
    addBox(g, 0.34, 0.14, 0.30, 0, 0.28, -0.08, 0x4ade80);
    // 觸角
    addBox(g, 0.08, 0.28, 0.08, -0.18, 0.28, 0.22, 0x86efac);
    addBox(g, 0.08, 0.28, 0.08,  0.18, 0.28, 0.22, 0x86efac);
  } else if (cosmeticKey === 'cosmetic_dragon_crest') {
    // 🐉 古龍金鱗王冠：金紫純方塊龍冠
    addBox(g, 0.68, 0.14, 0.68, 0, 0, 0, 0x581c87);
    addBox(g, 0.58, 0.14, 0.58, 0, 0.13, 0, 0xd97706);
    // 三重金鱗棘
    addBox(g, 0.14, 0.36, 0.14, 0, 0.34, 0, 0xfbbf24);
    addBox(g, 0.12, 0.26, 0.12, -0.24, 0.28, 0, 0xf59e0b);
    addBox(g, 0.12, 0.26, 0.12,  0.24, 0.28, 0, 0xf59e0b);
    addBox(g, 0.16, 0.16, 0.16, 0, 0.22, 0.28, 0xc084fc);
  } else if (cosmeticKey === 'cosmetic_alien_halo') {
    // 👽 星界幾何浮標：青紫純方塊浮動晶體
    addBox(g, 0.26, 0.26, 0.26, 0, 0.28, 0, 0x06b6d4);
    addBox(g, 0.14, 0.14, 0.14, -0.38, 0.26, 0, 0x818cf8);
    addBox(g, 0.14, 0.14, 0.14,  0.38, 0.26, 0, 0x818cf8);
    addBox(g, 0.14, 0.14, 0.14, 0, 0.26, -0.38, 0x22d3ee);
    addBox(g, 0.14, 0.14, 0.14, 0, 0.26,  0.38, 0x22d3ee);
  } else if (cosmeticKey === 'cosmetic_sky_wings') {
    // ☁️ 雲翼白金聖羽：白金純方塊小雙翼
    addBox(g, 0.30, 0.14, 0.30, 0, 0.04, 0, 0xfbbf24);
    // 左翼
    addBox(g, 0.28, 0.16, 0.12, -0.30, 0.14, -0.06, 0xf8fafc);
    addBox(g, 0.26, 0.14, 0.10, -0.52, 0.28, -0.10, 0xe2e8f0);
    addBox(g, 0.18, 0.12, 0.08, -0.66, 0.40, -0.12, 0xfef08a);
    // 右翼
    addBox(g, 0.28, 0.16, 0.12,  0.30, 0.14, -0.06, 0xf8fafc);
    addBox(g, 0.26, 0.14, 0.10,  0.52, 0.28, -0.10, 0xe2e8f0);
    addBox(g, 0.18, 0.12, 0.08,  0.66, 0.40, -0.12, 0xfef08a);
  } else {
    return null;
  }

  return g;
}
