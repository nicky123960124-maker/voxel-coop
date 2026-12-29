// 五大種族 25 隻純方塊怪物 3D 模型（低面數 6~14 盒、零刺眼強光、剪影辨識度高）
// 供 public/game.js 戰場渲染與 public/codex.js 3D 圖鑑預覽共用

let _sharedBoxGeo = null;
const _matCache = new Map();

function getBoxGeo(THREE) {
  if (!_sharedBoxGeo) _sharedBoxGeo = new THREE.BoxGeometry(1, 1, 1);
  return _sharedBoxGeo;
}

function getMat(THREE, color, emissive = 0x000000, emissiveIntensity = 0) {
  const key = `${color}_${emissive}_${emissiveIntensity}`;
  let m = _matCache.get(key);
  if (!m) {
    m = new THREE.MeshLambertMaterial({
      color,
      emissive: emissive || 0x000000,
      emissiveIntensity: emissive ? Math.min(0.35, emissiveIntensity) : 0,
    });
    m.userData.shared = true; _matCache.set(key, m);
  }
  return m;
}

function addBox(THREE, parent, w, h, d, color, x, y, z, em = 0, ei = 0, rx = 0, ry = 0, rz = 0) {
  const mesh = new THREE.Mesh(getBoxGeo(THREE), getMat(THREE, color, em, ei));
  mesh.scale.set(w, h, d);
  mesh.position.set(x, y, z);
  if (rx || ry || rz) mesh.rotation.set(rx, ry, rz);
  parent.add(mesh);
  return mesh;
}

function addShieldShell(THREE, parent, sizeX, sizeY, sizeZ, centerY, color = 0x38bdf8) {
  const geo = new THREE.BoxGeometry(sizeX, sizeY, sizeZ);
  const mat = new THREE.MeshBasicMaterial({
    color,
    wireframe: true,
    transparent: true,
    opacity: 0.42,
  });
  const dome = new THREE.Mesh(geo, mat);
  dome.position.set(0, centerY, 0);
  parent.add(dome);
  return dome;
}

export function buildRacialMobModel(THREE, kind, root, opts = {}) {
  const g = new THREE.Group();
  let shieldDome = null;
  let wingL = null;
  let wingR = null;
  let height = 2.0;

  switch (kind) {
    // ==================== 🔥 魔族 (demon) ====================
    case 'demon_imp': {
      height = 1.65;
      addBox(THREE, g, 0.72, 0.65, 0.56, 0xb91c1c, 0, 0.68, 0); // 軀幹
      addBox(THREE, g, 0.58, 0.50, 0.54, 0xdc2626, 0, 1.25, 0.04); // 頭
      addBox(THREE, g, 0.12, 0.28, 0.12, 0x292524, -0.20, 1.60, 0.02, 0, 0, 0, 0, 0.2); // 左角
      addBox(THREE, g, 0.12, 0.28, 0.12, 0x292524, 0.20, 1.60, 0.02, 0, 0, 0, 0, -0.2); // 右角
      addBox(THREE, g, 0.11, 0.10, 0.08, 0xfbbf24, -0.14, 1.28, 0.30, 0xf59e0b, 0.32); // 眼
      addBox(THREE, g, 0.11, 0.10, 0.08, 0xfbbf24, 0.14, 1.28, 0.30, 0xf59e0b, 0.32);
      addBox(THREE, g, 0.20, 0.42, 0.20, 0x7f1d1d, -0.22, 0.21, 0); // 腳
      addBox(THREE, g, 0.20, 0.42, 0.20, 0x7f1d1d, 0.22, 0.21, 0);
      addBox(THREE, g, 0.16, 0.45, 0.16, 0x991b1b, -0.46, 0.72, 0.08); // 手
      addBox(THREE, g, 0.16, 0.45, 0.16, 0x991b1b, 0.46, 0.72, 0.08);
      break;
    }
    case 'demon_rusher': {
      height = 1.6;
      addBox(THREE, g, 0.68, 0.50, 0.96, 0x450a0a, 0, 0.65, 0); // 前傾體
      addBox(THREE, g, 0.54, 0.44, 0.54, 0x991b1b, 0, 0.95, 0.48); // 獸首
      addBox(THREE, g, 0.10, 0.28, 0.10, 0xf97316, -0.18, 1.24, 0.42, 0xea580c, 0.28); // 焰角
      addBox(THREE, g, 0.10, 0.28, 0.10, 0xf97316, 0.18, 1.24, 0.42, 0xea580c, 0.28);
      addBox(THREE, g, 0.10, 0.09, 0.08, 0xfde047, -0.13, 0.98, 0.75, 0xf59e0b, 0.32);
      addBox(THREE, g, 0.10, 0.09, 0.08, 0xfde047, 0.13, 0.98, 0.75, 0xf59e0b, 0.32);
      addBox(THREE, g, 0.18, 0.45, 0.18, 0x292524, -0.26, 0.22, 0.30);
      addBox(THREE, g, 0.18, 0.45, 0.18, 0x292524, 0.26, 0.22, 0.30);
      addBox(THREE, g, 0.18, 0.45, 0.18, 0x292524, -0.26, 0.22, -0.32);
      addBox(THREE, g, 0.18, 0.45, 0.18, 0x292524, 0.26, 0.22, -0.32);
      addBox(THREE, g, 0.18, 0.18, 0.42, 0xea580c, 0, 0.85, -0.58, 0xc2410c, 0.25); // 焰尾
      break;
    }
    case 'demon_brute': {
      height = 2.45;
      addBox(THREE, g, 1.28, 1.05, 0.92, 0x292524, 0, 1.15, 0); // 重甲軀幹
      addBox(THREE, g, 0.48, 0.36, 0.96, 0xea580c, 0, 1.18, 0.02, 0xc2410c, 0.28); // 胸口熔核
      addBox(THREE, g, 0.74, 0.62, 0.68, 0x451a1a, 0, 1.92, 0.08); // 頭
      addBox(THREE, g, 0.18, 0.44, 0.18, 0x1c1917, -0.34, 2.30, 0.06, 0, 0, 0, 0, 0.28);
      addBox(THREE, g, 0.18, 0.44, 0.18, 0x1c1917, 0.34, 2.30, 0.06, 0, 0, 0, 0, -0.28);
      addBox(THREE, g, 0.38, 0.95, 0.38, 0x44403c, -0.82, 1.12, 0.06); // 重臂
      addBox(THREE, g, 0.38, 0.95, 0.38, 0x44403c, 0.82, 1.12, 0.06);
      addBox(THREE, g, 0.36, 0.65, 0.36, 0x1c1917, -0.34, 0.33, 0); // 柱腿
      addBox(THREE, g, 0.36, 0.65, 0.36, 0x1c1917, 0.34, 0.33, 0);
      addBox(THREE, g, 0.16, 0.10, 0.08, 0xfbbf24, -0.18, 1.96, 0.42, 0xf59e0b, 0.32);
      addBox(THREE, g, 0.16, 0.10, 0.08, 0xfbbf24, 0.18, 1.96, 0.42, 0xf59e0b, 0.32);
      break;
    }
    case 'demon_bomber': {
      height = 1.95;
      addBox(THREE, g, 0.96, 0.88, 0.92, 0x7f1d1d, 0, 0.96, 0); // 膨脹炎核
      addBox(THREE, g, 0.62, 0.56, 0.96, 0xf97316, 0, 0.98, 0, 0xea580c, 0.30); // 核心裂縫
      addBox(THREE, g, 0.54, 0.44, 0.54, 0x450a0a, 0, 1.62, 0.08); // 頭
      addBox(THREE, g, 0.20, 0.28, 0.20, 0xfacc15, 0, 1.95, 0, 0xeab308, 0.32); // 導火冠
      addBox(THREE, g, 0.24, 0.52, 0.24, 0x292524, -0.28, 0.26, 0);
      addBox(THREE, g, 0.24, 0.52, 0.24, 0x292524, 0.28, 0.26, 0);
      addBox(THREE, g, 0.20, 0.52, 0.20, 0x991b1b, -0.60, 0.95, 0.15);
      addBox(THREE, g, 0.20, 0.52, 0.20, 0x991b1b, 0.60, 0.95, 0.15);
      break;
    }
    case 'demon_boss': {
      height = 3.6;
      addBox(THREE, g, 1.95, 1.65, 1.35, 0x292524, 0, 1.75, 0); // 君主重軀
      addBox(THREE, g, 0.85, 0.72, 1.42, 0xea580c, 0, 1.78, 0, 0xc2410c, 0.32); // 燼心熔爐
      addBox(THREE, g, 1.05, 0.92, 0.96, 0x7f1d1d, 0, 2.95, 0.12); // 頭
      addBox(THREE, g, 0.28, 0.85, 0.28, 0x1c1917, -0.56, 3.55, 0.08, 0, 0, 0, 0, 0.35); // 巨角
      addBox(THREE, g, 0.28, 0.85, 0.28, 0x1c1917, 0.56, 3.55, 0.08, 0, 0, 0, 0, -0.35);
      addBox(THREE, g, 0.24, 0.16, 0.10, 0xfde047, -0.26, 3.02, 0.60, 0xf59e0b, 0.34);
      addBox(THREE, g, 0.24, 0.16, 0.10, 0xfde047, 0.26, 3.02, 0.60, 0xf59e0b, 0.34);
      addBox(THREE, g, 0.62, 0.52, 0.68, 0x991b1b, -1.25, 2.35, 0); // 肩甲
      addBox(THREE, g, 0.62, 0.52, 0.68, 0x991b1b, 1.25, 2.35, 0);
      addBox(THREE, g, 0.48, 1.25, 0.48, 0x451a1a, -1.28, 1.45, 0.12); // 臂
      addBox(THREE, g, 0.48, 1.25, 0.48, 0x451a1a, 1.28, 1.45, 0.12);
      addBox(THREE, g, 0.56, 0.96, 0.56, 0x1c1917, -0.52, 0.48, 0); // 腿
      addBox(THREE, g, 0.56, 0.96, 0.56, 0x1c1917, 0.52, 0.48, 0);
      break;
    }

    // ==================== 🐛 蟲族 (insect) ====================
    case 'insect_larva': {
      height = 1.15;
      addBox(THREE, g, 0.66, 0.42, 0.62, 0x16a34a, 0, 0.38, 0.22); // 前段
      addBox(THREE, g, 0.58, 0.38, 0.56, 0x15803d, 0, 0.34, -0.32); // 尾段
      addBox(THREE, g, 0.46, 0.34, 0.38, 0x14532d, 0, 0.42, 0.66); // 頭
      addBox(THREE, g, 0.09, 0.09, 0.08, 0xbef264, -0.14, 0.48, 0.85, 0x84cc16, 0.30);
      addBox(THREE, g, 0.09, 0.09, 0.08, 0xbef264, 0.14, 0.48, 0.85, 0x84cc16, 0.30);
      addBox(THREE, g, 0.92, 0.14, 0.14, 0x14532d, 0, 0.15, 0.20); // 步足
      addBox(THREE, g, 0.86, 0.14, 0.14, 0x14532d, 0, 0.15, -0.25);
      break;
    }
    case 'insect_burrower': {
      height = 1.35;
      addBox(THREE, g, 0.78, 0.48, 1.05, 0x15803d, 0, 0.46, 0); // 流線殼
      addBox(THREE, g, 0.64, 0.34, 0.44, 0x14532d, 0, 0.50, 0.66); // 鑽頭
      addBox(THREE, g, 0.18, 0.18, 0.44, 0xa3e635, -0.24, 0.38, 0.92, 0x65a30d, 0.25); // 掘爪
      addBox(THREE, g, 0.18, 0.18, 0.44, 0xa3e635, 0.24, 0.38, 0.92, 0x65a30d, 0.25);
      addBox(THREE, g, 0.30, 0.22, 0.68, 0x4ade80, 0, 0.76, -0.05); // 背脊
      addBox(THREE, g, 1.06, 0.16, 0.16, 0x052e16, 0, 0.18, 0.25);
      addBox(THREE, g, 1.06, 0.16, 0.16, 0x052e16, 0, 0.18, -0.28);
      break;
    }
    case 'insect_carapace': {
      height = 2.05;
      addBox(THREE, g, 1.32, 0.88, 1.38, 0x14532d, 0, 0.84, 0); // 巨型圓頂方殼
      addBox(THREE, g, 1.04, 0.36, 1.08, 0x166534, 0, 1.38, -0.04); // 頂甲
      addBox(THREE, g, 0.66, 0.46, 0.48, 0x052e16, 0, 0.62, 0.84); // 頭
      addBox(THREE, g, 0.16, 0.36, 0.16, 0x4ade80, 0, 0.96, 0.98, 0, 0, 0.35, 0, 0); // 獨角
      addBox(THREE, g, 0.24, 0.48, 0.24, 0x052e16, -0.58, 0.24, 0.42);
      addBox(THREE, g, 0.24, 0.48, 0.24, 0x052e16, 0.58, 0.24, 0.42);
      addBox(THREE, g, 0.24, 0.48, 0.24, 0x052e16, -0.58, 0.24, -0.44);
      addBox(THREE, g, 0.24, 0.48, 0.24, 0x052e16, 0.58, 0.24, -0.44);
      break;
    }
    case 'insect_splitter': {
      height = 1.9;
      addBox(THREE, g, 0.90, 0.62, 0.72, 0x3f6212, 0, 0.72, 0.24); // 前胸
      addBox(THREE, g, 1.08, 0.82, 0.96, 0x65a30d, 0, 0.88, -0.54); // 巨型卵囊
      addBox(THREE, g, 0.32, 0.32, 0.32, 0xd9f99d, -0.34, 1.28, -0.48, 0x84cc16, 0.28); // 孢囊
      addBox(THREE, g, 0.32, 0.32, 0.32, 0xd9f99d, 0.34, 1.28, -0.48, 0x84cc16, 0.28);
      addBox(THREE, g, 0.56, 0.46, 0.44, 0x1a2e05, 0, 0.82, 0.74); // 頭
      addBox(THREE, g, 0.12, 0.12, 0.08, 0xfef08a, -0.15, 0.88, 0.96, 0x84cc16, 0.30);
      addBox(THREE, g, 0.12, 0.12, 0.08, 0xfef08a, 0.15, 0.88, 0.96, 0x84cc16, 0.30);
      addBox(THREE, g, 1.24, 0.18, 0.18, 0x1a2e05, 0, 0.22, 0.22);
      addBox(THREE, g, 1.24, 0.18, 0.18, 0x1a2e05, 0, 0.22, -0.35);
      break;
    }
    case 'insect_boss': {
      height = 3.4;
      addBox(THREE, g, 1.75, 1.25, 1.45, 0x166534, 0, 1.35, 0.35); // 前軀
      addBox(THREE, g, 2.05, 1.55, 1.85, 0x4d7c0f, 0, 1.55, -1.15); // 巨型女皇卵腹
      addBox(THREE, g, 0.55, 0.55, 0.55, 0xbef264, -0.62, 2.35, -1.05, 0x84cc16, 0.30);
      addBox(THREE, g, 0.55, 0.55, 0.55, 0xbef264, 0.62, 2.35, -1.05, 0x84cc16, 0.30);
      addBox(THREE, g, 0.65, 0.65, 0.65, 0xd9f99d, 0, 2.50, -1.45, 0x84cc16, 0.30);
      addBox(THREE, g, 1.05, 0.88, 0.92, 0x14532d, 0, 2.05, 1.25); // 女皇頭
      addBox(THREE, g, 0.24, 0.65, 0.20, 0xa3e635, -0.38, 2.68, 1.20, 0, 0, 0, 0, 0.25); // 皇冠觸角
      addBox(THREE, g, 0.24, 0.65, 0.20, 0xa3e635, 0.38, 2.68, 1.20, 0, 0, 0, 0, -0.25);
      addBox(THREE, g, 0.22, 0.16, 0.10, 0xfef08a, -0.28, 2.12, 1.72, 0x84cc16, 0.32);
      addBox(THREE, g, 0.22, 0.16, 0.10, 0xfef08a, 0.28, 2.12, 1.72, 0x84cc16, 0.32);
      addBox(THREE, g, 0.36, 0.95, 0.36, 0x052e16, -0.95, 0.48, 0.65);
      addBox(THREE, g, 0.36, 0.95, 0.36, 0x052e16, 0.95, 0.48, 0.65);
      addBox(THREE, g, 0.36, 0.95, 0.36, 0x052e16, -1.05, 0.48, -0.85);
      addBox(THREE, g, 0.36, 0.95, 0.36, 0x052e16, 1.05, 0.48, -0.85);
      break;
    }

    // ==================== 🐉 龍族 (dragon) ====================
    case 'dragon_whelp': {
      height = 1.75;
      addBox(THREE, g, 0.78, 0.64, 0.92, 0xb45309, 0, 0.72, 0);
      addBox(THREE, g, 0.58, 0.50, 0.64, 0xd97706, 0, 1.22, 0.44);
      addBox(THREE, g, 0.14, 0.24, 0.14, 0xfde047, -0.18, 1.54, 0.36);
      addBox(THREE, g, 0.14, 0.24, 0.14, 0xfde047, 0.18, 1.54, 0.36);
      addBox(THREE, g, 0.22, 0.14, 0.52, 0x92400e, 0, 0.72, -0.66); // 尾
      addBox(THREE, g, 0.42, 0.10, 0.36, 0xf59e0b, -0.52, 1.00, -0.05, 0, 0, 0, 0, 0.35); // 小翼
      addBox(THREE, g, 0.42, 0.10, 0.36, 0xf59e0b, 0.52, 1.00, -0.05, 0, 0, 0, 0, -0.35);
      addBox(THREE, g, 0.22, 0.46, 0.22, 0x78350f, -0.26, 0.23, 0.24);
      addBox(THREE, g, 0.22, 0.46, 0.22, 0x78350f, 0.26, 0.23, 0.24);
      addBox(THREE, g, 0.22, 0.46, 0.22, 0x78350f, -0.26, 0.23, -0.26);
      addBox(THREE, g, 0.22, 0.46, 0.22, 0x78350f, 0.26, 0.23, -0.26);
      break;
    }
    case 'dragon_drake': {
      height = 1.9;
      addBox(THREE, g, 0.72, 0.58, 1.18, 0x92400e, 0, 0.80, 0);
      addBox(THREE, g, 0.52, 0.46, 0.76, 0xb45309, 0, 1.26, 0.68); // 長吻
      addBox(THREE, g, 0.16, 0.22, 0.90, 0xfbbf24, 0, 1.16, -0.02); // 金色背脊
      addBox(THREE, g, 0.20, 0.16, 0.74, 0x78350f, 0, 0.78, -0.88);
      addBox(THREE, g, 0.12, 0.10, 0.08, 0xfef08a, -0.15, 1.32, 1.06, 0xf59e0b, 0.30);
      addBox(THREE, g, 0.12, 0.10, 0.08, 0xfef08a, 0.15, 1.32, 1.06, 0xf59e0b, 0.30);
      addBox(THREE, g, 0.22, 0.56, 0.22, 0x451a03, -0.28, 0.28, 0.36);
      addBox(THREE, g, 0.22, 0.56, 0.22, 0x451a03, 0.28, 0.28, 0.36);
      addBox(THREE, g, 0.22, 0.56, 0.22, 0x451a03, -0.28, 0.28, -0.36);
      addBox(THREE, g, 0.22, 0.56, 0.22, 0x451a03, 0.28, 0.28, -0.36);
      break;
    }
    case 'dragon_warden': {
      height = 2.6;
      addBox(THREE, g, 1.42, 1.15, 1.10, 0x451a03, 0, 1.24, 0);
      addBox(THREE, g, 1.52, 0.42, 0.56, 0xd97706, 0, 1.62, 0.10); // 金鱗肩鎧
      addBox(THREE, g, 0.76, 0.68, 0.78, 0x78350f, 0, 2.08, 0.14);
      addBox(THREE, g, 0.18, 0.44, 0.18, 0xfbbf24, -0.32, 2.50, 0.08, 0, 0, 0, 0, 0.25);
      addBox(THREE, g, 0.18, 0.44, 0.18, 0xfbbf24, 0.32, 2.50, 0.08, 0, 0, 0, 0, -0.25);
      addBox(THREE, g, 0.34, 1.10, 0.44, 0x92400e, -0.90, 1.08, 0.26); // 龍盾臂
      addBox(THREE, g, 0.34, 1.10, 0.44, 0x92400e, 0.90, 1.08, 0.26);
      addBox(THREE, g, 0.40, 0.68, 0.40, 0x292524, -0.38, 0.34, 0);
      addBox(THREE, g, 0.40, 0.68, 0.40, 0x292524, 0.38, 0.34, 0);
      break;
    }
    case 'dragon_shaman': {
      height = 2.25;
      addBox(THREE, g, 0.84, 1.10, 0.74, 0x78350f, 0, 0.96, 0); // 祭袍
      addBox(THREE, g, 0.42, 0.90, 0.78, 0xf59e0b, 0, 0.98, 0); // 金紋飾帶
      addBox(THREE, g, 0.62, 0.56, 0.62, 0x92400e, 0, 1.76, 0.06);
      addBox(THREE, g, 0.52, 0.24, 0.14, 0xfde047, 0, 2.15, 0.06, 0xd97706, 0.28); // 龍語冠
      addBox(THREE, g, 0.14, 1.75, 0.14, 0x451a03, 0.62, 1.05, 0.26); // 權杖
      addBox(THREE, g, 0.32, 0.32, 0.32, 0xfbbf24, 0.62, 2.02, 0.26, 0xf59e0b, 0.34); // 杖頂龍珠
      addBox(THREE, g, 0.26, 0.44, 0.26, 0x451a03, -0.24, 0.22, 0);
      addBox(THREE, g, 0.26, 0.44, 0.26, 0x451a03, 0.24, 0.22, 0);
      break;
    }
    case 'dragon_boss': {
      // 黑金古鱗霸龍（純方塊巨龍剪影）
      height = 3.8;
      addBox(THREE, g, 1.75, 1.35, 2.65, 0x1c1917, 0, 1.55, 0); // 黑曜巨軀
      addBox(THREE, g, 0.48, 0.42, 2.35, 0xd97706, 0, 2.32, -0.08); // 金色龍脊
      addBox(THREE, g, 0.96, 0.85, 1.15, 0x292524, 0, 2.48, 1.58); // 龍首
      addBox(THREE, g, 0.26, 0.72, 0.26, 0xfbbf24, -0.38, 3.12, 1.36, 0, 0, -0.2, 0, 0.28); // 金角
      addBox(THREE, g, 0.26, 0.72, 0.26, 0xfbbf24, 0.38, 3.12, 1.36, 0, 0, -0.2, 0, -0.28);
      addBox(THREE, g, 0.24, 0.16, 0.10, 0xfde047, -0.30, 2.58, 2.18, 0xf59e0b, 0.34);
      addBox(THREE, g, 0.24, 0.16, 0.10, 0xfde047, 0.30, 2.58, 2.18, 0xf59e0b, 0.34);
      addBox(THREE, g, 0.65, 0.52, 1.65, 0x292524, 0, 1.35, -1.95); // 巨尾
      wingL = new THREE.Group(); wingL.position.set(-0.90, 2.10, 0.15);
      addBox(THREE, wingL, 1.85, 0.18, 1.30, 0x451a03, -0.92, 0.22, -0.10, 0, 0, 0, 0, 0.25);
      addBox(THREE, wingL, 1.90, 0.22, 0.22, 0xf59e0b, -0.92, 0.36, 0.48, 0, 0, 0, 0, 0.25);
      g.add(wingL);
      wingR = new THREE.Group(); wingR.position.set(0.90, 2.10, 0.15);
      addBox(THREE, wingR, 1.85, 0.18, 1.30, 0x451a03, 0.92, 0.22, -0.10, 0, 0, 0, 0, -0.25);
      addBox(THREE, wingR, 1.90, 0.22, 0.22, 0xf59e0b, 0.92, 0.36, 0.48, 0, 0, 0, 0, -0.25);
      g.add(wingR);
      addBox(THREE, g, 0.52, 0.92, 0.52, 0x0c0a09, -0.68, 0.46, 0.78);
      addBox(THREE, g, 0.52, 0.92, 0.52, 0x0c0a09, 0.68, 0.46, 0.78);
      addBox(THREE, g, 0.52, 0.92, 0.52, 0x0c0a09, -0.68, 0.46, -0.78);
      addBox(THREE, g, 0.52, 0.92, 0.52, 0x0c0a09, 0.68, 0.46, -0.78);
      break;
    }

    // ==================== 👽 外星族 (alien) ====================
    case 'alien_scout': {
      height = 1.75;
      addBox(THREE, g, 0.68, 0.72, 0.52, 0x1e293b, 0, 0.86, 0);
      addBox(THREE, g, 0.56, 0.52, 0.56, 0x0f172a, 0, 1.48, 0.04);
      addBox(THREE, g, 0.44, 0.16, 0.08, 0x38bdf8, 0, 1.50, 0.34, 0x0284c7, 0.32); // 護目鏡
      addBox(THREE, g, 0.18, 0.52, 0.18, 0x334155, -0.20, 0.26, 0);
      addBox(THREE, g, 0.18, 0.52, 0.18, 0x334155, 0.20, 0.26, 0);
      addBox(THREE, g, 0.16, 0.48, 0.16, 0x0284c7, -0.44, 0.90, 0.08);
      addBox(THREE, g, 0.16, 0.48, 0.16, 0x0284c7, 0.44, 0.90, 0.08);
      shieldDome = addShieldShell(THREE, g, 1.15, 1.85, 1.05, 0.95, 0x38bdf8);
      break;
    }
    case 'alien_blinker': {
      height = 1.9;
      addBox(THREE, g, 0.58, 0.82, 0.58, 0x0f172a, 0, 1.05, 0, 0, 0, 0, Math.PI / 4, 0); // 菱形主體
      addBox(THREE, g, 0.44, 0.44, 0.44, 0x0369a1, 0, 1.66, 0);
      addBox(THREE, g, 0.28, 0.14, 0.08, 0x7dd3fc, 0, 1.68, 0.24, 0x38bdf8, 0.34);
      addBox(THREE, g, 0.20, 0.42, 0.20, 0x38bdf8, -0.48, 1.12, 0, 0x0284c7, 0.25); // 浮游翼
      addBox(THREE, g, 0.20, 0.42, 0.20, 0x38bdf8, 0.48, 1.12, 0, 0x0284c7, 0.25);
      addBox(THREE, g, 0.28, 0.36, 0.28, 0x1e3a8a, 0, 0.40, 0); // 浮空底座
      shieldDome = addShieldShell(THREE, g, 1.25, 1.95, 1.15, 1.05, 0x7dd3fc);
      break;
    }
    case 'alien_bastion': {
      height = 2.45;
      addBox(THREE, g, 1.35, 1.18, 1.08, 0x1e293b, 0, 1.24, 0);
      addBox(THREE, g, 0.72, 0.62, 0.72, 0x0f172a, 0, 2.08, 0.04);
      addBox(THREE, g, 0.56, 0.18, 0.10, 0x60a5fa, 0, 2.10, 0.42, 0x2563eb, 0.32);
      addBox(THREE, g, 0.26, 1.24, 0.88, 0x1d4ed8, -0.84, 1.20, 0.28); // 重盾板
      addBox(THREE, g, 0.26, 1.24, 0.88, 0x1d4ed8, 0.84, 1.20, 0.28);
      addBox(THREE, g, 0.38, 0.66, 0.38, 0x0f172a, -0.36, 0.33, 0);
      addBox(THREE, g, 0.38, 0.66, 0.38, 0x0f172a, 0.36, 0.33, 0);
      shieldDome = addShieldShell(THREE, g, 2.10, 2.55, 1.75, 1.32, 0x60a5fa);
      break;
    }
    case 'alien_jammer': {
      height = 2.15;
      addBox(THREE, g, 0.82, 0.92, 0.82, 0x1e3a8a, 0, 1.12, 0);
      addBox(THREE, g, 0.46, 0.46, 0.46, 0x22d3ee, 0, 1.88, 0, 0x06b6d4, 0.34); // 干擾稜鏡
      addBox(THREE, g, 1.25, 0.16, 0.16, 0x38bdf8, 0, 1.88, 0); // 訊號環
      addBox(THREE, g, 0.16, 0.16, 1.25, 0x38bdf8, 0, 1.88, 0);
      addBox(THREE, g, 0.36, 0.56, 0.36, 0x0f172a, 0, 0.36, 0);
      shieldDome = addShieldShell(THREE, g, 1.55, 2.25, 1.55, 1.15, 0x22d3ee);
      break;
    }
    case 'alien_boss': {
      height = 3.6;
      addBox(THREE, g, 1.70, 1.85, 1.50, 0x0f172a, 0, 1.75, 0); // 矩陣核心塔身
      addBox(THREE, g, 0.82, 0.82, 1.58, 0x0284c7, 0, 1.80, 0, 0x38bdf8, 0.32); // 能源核心
      addBox(THREE, g, 1.05, 0.82, 0.95, 0x1e293b, 0, 3.05, 0); // 主腦頭
      addBox(THREE, g, 0.76, 0.24, 0.12, 0x7dd3fc, 0, 3.08, 0.50, 0x38bdf8, 0.35);
      addBox(THREE, g, 0.38, 1.45, 0.38, 0x1d4ed8, -1.35, 2.05, 0); // 浮游柱
      addBox(THREE, g, 0.38, 1.45, 0.38, 0x1d4ed8, 1.35, 2.05, 0);
      addBox(THREE, g, 0.52, 0.85, 0.52, 0x020617, -0.52, 0.43, 0);
      addBox(THREE, g, 0.52, 0.85, 0.52, 0x020617, 0.52, 0.43, 0);
      shieldDome = addShieldShell(THREE, g, 3.15, 3.65, 2.35, 1.85, 0x38bdf8);
      break;
    }

    // ==================== ☁️ 天空族 (sky) ====================
    case 'sky_swift': {
      height = 1.4;
      addBox(THREE, g, 0.56, 0.42, 0.95, 0x6d28d9, 0, 0.55, 0);
      addBox(THREE, g, 0.42, 0.38, 0.46, 0xe0e7ff, 0, 0.70, 0.62); // 鷹首
      addBox(THREE, g, 0.16, 0.12, 0.24, 0xf59e0b, 0, 0.64, 0.92); // 喙
      wingL = new THREE.Group(); wingL.position.set(-0.30, 0.64, 0.05);
      addBox(THREE, wingL, 0.95, 0.10, 0.48, 0xc4b5fd, -0.48, 0, 0);
      g.add(wingL);
      wingR = new THREE.Group(); wingR.position.set(0.30, 0.64, 0.05);
      addBox(THREE, wingR, 0.95, 0.10, 0.48, 0xc4b5fd, 0.48, 0, 0);
      g.add(wingR);
      addBox(THREE, g, 0.42, 0.08, 0.44, 0x7c3aed, 0, 0.56, -0.66); // 尾翼
      break;
    }
    case 'sky_glider': {
      height = 1.35;
      addBox(THREE, g, 0.68, 0.34, 1.10, 0x5b21b6, 0, 0.52, 0);
      addBox(THREE, g, 0.46, 0.34, 0.44, 0xddd6fe, 0, 0.62, 0.64);
      wingL = new THREE.Group(); wingL.position.set(-0.34, 0.58, 0);
      addBox(THREE, wingL, 1.35, 0.08, 0.68, 0xa78bfa, -0.68, 0, -0.05);
      g.add(wingL);
      wingR = new THREE.Group(); wingR.position.set(0.34, 0.58, 0);
      addBox(THREE, wingR, 1.35, 0.08, 0.68, 0xa78bfa, 0.68, 0, -0.05);
      g.add(wingR);
      addBox(THREE, g, 0.24, 0.14, 0.56, 0x38bdf8, 0, 0.54, -0.78, 0x0284c7, 0.25);
      break;
    }
    case 'sky_aegis_wing': {
      height = 1.95;
      addBox(THREE, g, 1.05, 0.85, 0.96, 0xe2e8f0, 0, 0.86, 0); // 白金甲軀
      addBox(THREE, g, 0.64, 0.58, 0.62, 0x4c1d95, 0, 1.52, 0.12);
      addBox(THREE, g, 0.48, 0.16, 0.10, 0xfbbf24, 0, 1.54, 0.45, 0xd97706, 0.30);
      wingL = new THREE.Group(); wingL.position.set(-0.56, 1.15, -0.10);
      addBox(THREE, wingL, 1.15, 0.14, 0.64, 0xf8fafc, -0.58, 0.10, 0);
      addBox(THREE, wingL, 1.15, 0.16, 0.16, 0xf59e0b, -0.58, 0.12, 0.26);
      g.add(wingL);
      wingR = new THREE.Group(); wingR.position.set(0.56, 1.15, -0.10);
      addBox(THREE, wingR, 1.15, 0.14, 0.64, 0xf8fafc, 0.58, 0.10, 0);
      addBox(THREE, wingR, 1.15, 0.16, 0.16, 0xf59e0b, 0.58, 0.12, 0.26);
      g.add(wingR);
      shieldDome = addShieldShell(THREE, g, 1.85, 1.95, 1.55, 1.05, 0xc4b5fd);
      break;
    }
    case 'sky_tempest': {
      height = 1.95;
      addBox(THREE, g, 0.72, 0.72, 0.72, 0x5b21b6, 0, 1.02, 0, 0, 0, 0, Math.PI / 4, 0);
      addBox(THREE, g, 0.46, 0.46, 0.46, 0x38bdf8, 0, 1.66, 0, 0x0284c7, 0.32);
      wingL = new THREE.Group(); wingL.position.set(-0.48, 1.15, 0);
      addBox(THREE, wingL, 0.85, 0.14, 0.36, 0x7dd3fc, -0.45, 0.12, 0);
      g.add(wingL);
      wingR = new THREE.Group(); wingR.position.set(0.48, 1.15, 0);
      addBox(THREE, wingR, 0.85, 0.14, 0.36, 0x7dd3fc, 0.45, 0.12, 0);
      g.add(wingR);
      addBox(THREE, g, 0.96, 0.14, 0.96, 0xc4b5fd, 0, 0.45, 0); // 風環
      break;
    }
    case 'sky_boss': {
      height = 3.2;
      addBox(THREE, g, 1.55, 1.15, 2.25, 0x312e81, 0, 1.30, 0); // 聖隼主軀
      addBox(THREE, g, 0.92, 0.76, 1.02, 0xf8fafc, 0, 1.85, 1.32); // 聖隼頭
      addBox(THREE, g, 0.32, 0.24, 0.56, 0xf59e0b, 0, 1.72, 1.98); // 金喙
      addBox(THREE, g, 0.62, 0.34, 0.24, 0xfbbf24, 0, 2.38, 1.24, 0xd97706, 0.32); // 冠羽
      wingL = new THREE.Group(); wingL.position.set(-0.82, 1.58, 0.10);
      addBox(THREE, wingL, 2.25, 0.18, 1.25, 0xe0e7ff, -1.12, 0.12, -0.05);
      addBox(THREE, wingL, 2.30, 0.22, 0.24, 0xf59e0b, -1.12, 0.16, 0.48);
      g.add(wingL);
      wingR = new THREE.Group(); wingR.position.set(0.82, 1.58, 0.10);
      addBox(THREE, wingR, 2.25, 0.18, 1.25, 0xe0e7ff, 1.12, 0.12, -0.05);
      addBox(THREE, wingR, 2.30, 0.22, 0.24, 0xf59e0b, 1.12, 0.16, 0.48);
      g.add(wingR);
      addBox(THREE, g, 1.10, 0.16, 1.05, 0x6d28d9, 0, 1.26, -1.55); // 扇形尾翼
      break;
    }

    default: {
      addBox(THREE, g, 0.8, 0.8, 0.8, 0x94a3b8, 0, 0.4, 0);
      break;
    }
  }

  if (opts.scale && opts.scale !== 1) g.scale.setScalar(opts.scale);
  root.add(g);
  return { group: g, shieldDome, wingL, wingR, height };
}
