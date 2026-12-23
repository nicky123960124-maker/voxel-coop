// 20261223aa 3D 防禦塔 GLB 模型載入模組（目前：機槍塔 B 精緻卡通軍事風；之後其他塔只要在 TOWER_GLB_DEFS 加一筆即可）
// - 非同步預載、範本快取，每座塔 clone() 共用幾何與貼圖
// - TRELLIS 材質修正（無 metalnessMap → metalness 0.05 / roughness 0.7）、補法線、SRGB 貼圖、陰影
// - 尺寸正規化（高度）、底部貼齊、砲口朝向對齊遊戲前方 +Z
// - 載入中／失敗時回傳 null，呼叫端維持原本程式方塊塔
// - GLTFLoader 放在本機 /vendor/three/（three 0.170.0 官方檔），不依賴外部 CDN 的 addons 路徑
import * as THREE from 'three';

export const TOWER_GLB_DEFS = {
  mg: {
    url: '/models/turrets/mg.glb',
    height: 2.05,            // 正規化後模型高度（世界單位）
    baseY: 0.07,             // 模型底部放在塔 group 的 y（玩家色底座圓盤上方，稍微嵌入避免縫隙）
    yawOffset: -Math.PI / 2, // 模型雙管砲口原本朝 +X → 轉 -90° 對齊遊戲前方 +Z
    // 砲口位置（模型原始座標；由網格頂點分析：長管尖端 x≈0.50、短管尖端 x≈0.40）
    muzzles: [[0.505, 0.121, -0.111], [0.41, 0.167, 0.086]],
    recoil: 0.16,            // 後座力往後位移距離
  },
};

const entries = new Map(); // type -> { state: 'loading'|'ready'|'error', template, waiters: [] }
const readyListeners = [];

export function onTowerGlbReady(cb) { readyListeners.push(cb); }
export function isTowerGlbReady(type) { return entries.get(type)?.state === 'ready'; }
export function towerGlbState(type) { return entries.get(type)?.state || 'idle'; }

function fixMaterials(root) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    o.receiveShadow = true;
    if (o.geometry && !o.geometry.attributes.normal) o.geometry.computeVertexNormals();
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    for (const m of mats) {
      if (!m) continue;
      if (m.isMeshStandardMaterial || m.isMeshPhysicalMaterial) {
        if (!m.metalnessMap) m.metalness = 0.05;
        if (!m.roughnessMap) m.roughness = 0.7;
        // 輕微自發光帶貼圖色，讓背光面也保持清楚不黑
        // 模型貼圖本身偏暗（平均亮度約 42/255），遊戲內沒有環境光貼圖，背光面會太黑；
        // 提高底色並加自發光，讓機槍塔在草地上跟對比圖一樣清楚亮麗
        m.color.setRGB(1.4, 1.4, 1.4);
        if (m.map && !m.emissiveMap) { m.emissiveMap = m.map; m.emissive = new THREE.Color(0xffffff); m.emissiveIntensity = 0.38; }
      }
      for (const key of ['map', 'emissiveMap']) if (m[key]) { m[key].colorSpace = THREE.SRGBColorSpace; m[key].anisotropy = 4; m[key].needsUpdate = true; }
      m.userData.shared = true;
      m.userData.sharedMap = true;
      m.needsUpdate = true;
    }
    if (o.geometry) o.geometry.userData.shared = true;
  });
}

async function loadOne(type) {
  const def = TOWER_GLB_DEFS[type];
  const e = { state: 'loading', template: null };
  entries.set(type, e);
  try {
    const { GLTFLoader } = await import('/vendor/three/loaders/GLTFLoader.js');
    const gltf = await new GLTFLoader().loadAsync(def.url);
    const model = gltf.scene;
    fixMaterials(model);
    // 正規化：縮放到指定高度、XZ 置中、底部貼齊
    model.updateMatrixWorld(true);
    let box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const s = def.height / Math.max(1e-6, size.y);
    const norm = new THREE.Group();
    norm.add(model);
    norm.scale.setScalar(s);
    model.updateMatrixWorld(true);
    box = new THREE.Box3().setFromObject(norm);
    const c = box.getCenter(new THREE.Vector3());
    norm.position.set(-c.x, -box.min.y, -c.z);
    const oriented = new THREE.Group(); // 朝向對齊
    oriented.rotation.y = def.yawOffset || 0;
    oriented.add(norm);
    const template = new THREE.Group();
    template.position.y = def.baseY || 0;
    template.add(oriented);
    template.updateMatrixWorld(true);
    // 砲口：原始座標 → template 空間
    const muzzles = (def.muzzles || []).map((p) => template.worldToLocal(norm.localToWorld(new THREE.Vector3(p[0], p[1], p[2]))));
    e.template = template;
    e.muzzles = muzzles;
    e.scale = s;
    e.state = 'ready';
    for (const cb of readyListeners) { try { cb(type); } catch (err) { console.warn('[tower-glb] ready listener error', err); } }
  } catch (err) {
    e.state = 'error';
    console.warn('[tower-glb] 載入失敗，沿用原本方塊塔：', type, err && err.message ? err.message : err);
  }
}

export function preloadTowerGlbModels(types = Object.keys(TOWER_GLB_DEFS)) {
  for (const t of types) if (TOWER_GLB_DEFS[t] && !entries.has(t)) loadOne(t);
}

// 建立一座塔的 3D 模型實例；尚未載入或失敗時回傳 null
// 回傳 { root, recoilNode, muzzles, recoil }
export function createTowerGlbInstance(type) {
  const e = entries.get(type);
  if (!e || e.state !== 'ready') return null;
  const def = TOWER_GLB_DEFS[type];
  const root = new THREE.Group();
  root.name = 'glbTower_' + type;
  const recoilNode = new THREE.Group();
  root.add(recoilNode);
  recoilNode.add(e.template.clone(true));
  const muzzles = e.muzzles.map((p) => { const m = new THREE.Object3D(); m.position.copy(p); recoilNode.add(m); return m; });
  root.userData.glbTower = type;
  return { root, recoilNode, muzzles, recoil: def.recoil || 0.15 };
}
