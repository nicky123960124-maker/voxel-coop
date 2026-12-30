// 南瓜武器外觀模板素材：快取貼圖與共用粒子資源。
import * as THREE from 'three';

export const TEMPLATE_ART_BASE = '/ui/templates/';
const VER = '?v=20261230o';
const V = 0.0625;
export const WEAPON_TEMPLATE_FX = {
  "soft_glint": {
    "key": "soft_glint",
    "rarity": "rare",
    "emitRate": 2.0,
    "lifetimeMs": [
      500,
      800
    ],
    "sizeVoxels": [
      0.4,
      0.7
    ],
    "speed": [
      0.05,
      0.15
    ],
    "gravity": 0.0,
    "colors": [
      "#ffffff",
      "#dff2ff",
      "#8fc8f0"
    ],
    "opacity": [
      0.0,
      0.75
    ],
    "blend": "additive-soft",
    "attach": [
      "blade_mid",
      "head"
    ],
    "motion": "原地閃爍：四角星由小變大再縮小，隨機位置重生",
    "direction": [
      0,
      1,
      0
    ],
    "name_zh": "微光閃爍",
    "sheet": "fx_soft_glint.png",
    "frames": 6,
    "frameSize": [
      16,
      16
    ],
    "layout": "horizontal",
    "icon": "fx_icon_soft_glint.png",
    "frameMs": 120
  },
  "dust_motes": {
    "key": "dust_motes",
    "rarity": "rare",
    "emitRate": 3.0,
    "lifetimeMs": [
      1800,
      2600
    ],
    "sizeVoxels": [
      0.3,
      0.5
    ],
    "speed": [
      0.08,
      0.18
    ],
    "gravity": -0.02,
    "colors": [
      "#fff4c8",
      "#f6e7a8",
      "#e8d28a"
    ],
    "opacity": [
      0.25,
      0.65
    ],
    "blend": "normal",
    "attach": [
      "around_weapon"
    ],
    "motion": "緩慢上飄並左右輕微擺動，亮度呼吸",
    "direction": [
      0,
      1,
      0
    ],
    "name_zh": "漂浮微塵",
    "sheet": "fx_dust_motes.png",
    "frames": 6,
    "frameSize": [
      16,
      16
    ],
    "layout": "horizontal",
    "icon": "fx_icon_dust_motes.png",
    "frameMs": 120
  },
  "ember_sparks": {
    "key": "ember_sparks",
    "rarity": "epic",
    "emitRate": 6.0,
    "lifetimeMs": [
      600,
      1000
    ],
    "sizeVoxels": [
      0.3,
      0.55
    ],
    "speed": [
      0.6,
      1.1
    ],
    "gravity": -0.15,
    "colors": [
      "#fff0b0",
      "#ffd27a",
      "#ff9a3c",
      "#c8501e"
    ],
    "opacity": [
      0.35,
      0.85
    ],
    "blend": "additive-soft",
    "attach": [
      "weapon_base",
      "edge"
    ],
    "motion": "從武器底部往上迸出，越往上越小越暗，帶一點左右偏移",
    "direction": [
      0,
      1,
      0
    ],
    "name_zh": "火星迸發",
    "sheet": "fx_ember_sparks.png",
    "frames": 6,
    "frameSize": [
      16,
      16
    ],
    "layout": "horizontal",
    "icon": "fx_icon_ember_sparks.png",
    "frameMs": 120
  },
  "frost_mist": {
    "key": "frost_mist",
    "rarity": "epic",
    "emitRate": 3.5,
    "lifetimeMs": [
      1400,
      2000
    ],
    "sizeVoxels": [
      0.8,
      1.4
    ],
    "speed": [
      0.05,
      0.12
    ],
    "gravity": 0.04,
    "colors": [
      "#e6fbff",
      "#b4ecf6",
      "#7fd0e4"
    ],
    "opacity": [
      0.15,
      0.5
    ],
    "blend": "normal",
    "attach": [
      "blade_mid",
      "around_weapon"
    ],
    "motion": "霧團緩慢下沉並擴散，邊緣用棋盤抖動做柔邊",
    "direction": [
      0,
      -1,
      0
    ],
    "name_zh": "寒霜霧氣",
    "sheet": "fx_frost_mist.png",
    "frames": 6,
    "frameSize": [
      16,
      16
    ],
    "layout": "horizontal",
    "icon": "fx_icon_frost_mist.png",
    "frameMs": 120
  },
  "gold_halo": {
    "key": "gold_halo",
    "rarity": "legendary",
    "emitRate": 0,
    "lifetimeMs": 0,
    "sizeVoxels": [
      2.5,
      2.5
    ],
    "speed": [
      0,
      0
    ],
    "gravity": 0.0,
    "colors": [
      "#ffe89a",
      "#f0c040",
      "#b8862a"
    ],
    "opacity": [
      0.45,
      0.7
    ],
    "blend": "additive-soft",
    "attach": [
      "weapon_center"
    ],
    "motion": "常駐光環繞武器中段緩慢旋轉（每圈約 4 秒），環上一點亮光繞行；emitRate 0 代表常駐不發射",
    "direction": [
      0,
      0,
      0
    ],
    "persistent": true,
    "rotationSecPerTurn": 4.0,
    "name_zh": "金色光環",
    "sheet": "fx_gold_halo.png",
    "frames": 6,
    "frameSize": [
      16,
      16
    ],
    "layout": "horizontal",
    "icon": "fx_icon_gold_halo.png",
    "frameMs": 120
  },
  "lightning_arc": {
    "key": "lightning_arc",
    "rarity": "legendary",
    "emitRate": 5.0,
    "lifetimeMs": [
      90,
      180
    ],
    "sizeVoxels": [
      0.25,
      0.4
    ],
    "speed": [
      0,
      0
    ],
    "gravity": 0.0,
    "colors": [
      "#bfeeff",
      "#7fd4f4",
      "#2f6fa8"
    ],
    "opacity": [
      0.4,
      0.85
    ],
    "blend": "additive-soft",
    "attach": [
      "weapon_base",
      "weapon_tip"
    ],
    "motion": "沿武器長軸螺旋纏繞的短電弧，每 0.2 秒左右換一次形狀，偶爾分叉",
    "direction": [
      0,
      1,
      0
    ],
    "flickerHz": 6,
    "name_zh": "電弧纏繞",
    "sheet": "fx_lightning_arc.png",
    "frames": 6,
    "frameSize": [
      16,
      16
    ],
    "layout": "horizontal",
    "icon": "fx_icon_lightning_arc.png",
    "frameMs": 60
  },
  "void_flame": {
    "key": "void_flame",
    "rarity": "mythic",
    "emitRate": 7.0,
    "lifetimeMs": [
      700,
      1100
    ],
    "sizeVoxels": [
      0.6,
      1.0
    ],
    "speed": [
      0.3,
      0.6
    ],
    "gravity": -0.1,
    "colors": [
      "#f0b8ff",
      "#b060e8",
      "#7a3cc0",
      "#4a1f78",
      "#1a0e2a"
    ],
    "opacity": [
      0.35,
      0.8
    ],
    "blend": "additive-soft",
    "attach": [
      "edge",
      "weapon_tip"
    ],
    "motion": "紫色火焰沿刃口向上舔，焰心是深色虛空，頂端飄出小火舌",
    "direction": [
      0,
      1,
      0
    ],
    "name_zh": "虛空烈焰",
    "sheet": "fx_void_flame.png",
    "frames": 6,
    "frameSize": [
      16,
      16
    ],
    "layout": "horizontal",
    "icon": "fx_icon_void_flame.png",
    "frameMs": 120
  },
  "divine_wings": {
    "key": "divine_wings",
    "rarity": "mythic",
    "emitRate": 0,
    "lifetimeMs": 0,
    "sizeVoxels": [
      3.0,
      3.0
    ],
    "speed": [
      0,
      0
    ],
    "gravity": 0.0,
    "colors": [
      "#ffffff",
      "#fff6cc",
      "#f6dc7a",
      "#d8b04a"
    ],
    "opacity": [
      0.45,
      0.8
    ],
    "blend": "additive-soft",
    "attach": [
      "weapon_center",
      "guard"
    ],
    "motion": "常駐一對小光翼在武器兩側，約每 1.2 秒展開再收合一次（像拍動）",
    "direction": [
      0,
      0,
      0
    ],
    "persistent": true,
    "flapPeriodMs": 1200,
    "name_zh": "聖光羽翼粒子",
    "sheet": "fx_divine_wings.png",
    "frames": 6,
    "frameSize": [
      16,
      16
    ],
    "layout": "horizontal",
    "icon": "fx_icon_divine_wings.png",
    "frameMs": 120
  },
  "galaxy_aura": {
    "key": "galaxy_aura",
    "rarity": "hidden",
    "emitRate": 4.0,
    "lifetimeMs": [
      1200,
      1800
    ],
    "sizeVoxels": [
      0.3,
      0.6
    ],
    "speed": [
      0.1,
      0.2
    ],
    "gravity": 0.0,
    "colors": [
      "#ff5d7a",
      "#ffb347",
      "#f6e05e",
      "#4ade80",
      "#38bdf8",
      "#c084fc",
      "#ffffff"
    ],
    "opacity": [
      0.4,
      0.85
    ],
    "blend": "additive-soft",
    "attach": [
      "around_weapon",
      "weapon_center"
    ],
    "motion": "彩虹小星沿傾斜橢圓軌道繞武器旋轉，中央不時閃一次白色星芒；每顆星顏色隨時間循環",
    "direction": [
      0,
      0,
      0
    ],
    "rainbow": true,
    "orbitSecPerTurn": 3.0,
    "hueCyclePerSecond": 0.15,
    "name_zh": "星海幻光",
    "sheet": "fx_galaxy_aura.png",
    "frames": 6,
    "frameSize": [
      16,
      16
    ],
    "layout": "horizontal",
    "icon": "fx_icon_galaxy_aura.png",
    "frameMs": 120
  }
};

const imageCache = new Map();
const patternCache = new Map();
const fxMaterialCache = new Map();
const particleSystems = new Set();
export const MAX_WEAPON_PARTICLES = 120;
const MAX_PER_WEAPON = 10;
let particleGeo = null;
let vfxLevel = null;
let lowQuality = false;

export function templateArtUrl(file) { return TEMPLATE_ART_BASE + file + VER; }

export function setWeaponTemplateVfx(level, qualityLow = false) {
  vfxLevel = level;
  lowQuality = !!qualityLow;
  const lv = getWeaponTemplateVfx();
  if (lv === 'off') {
    for (const s of particleSystems) s.clear();
  } else if (lv === 'reduced') {
    for (const s of particleSystems) s.reduce();
  }
}

export function getWeaponTemplateVfx() {
  let lv = vfxLevel;
  if (typeof document !== 'undefined' && document.body) {
    if (document.body.classList.contains('vfx-off')) return 'off';
    if (document.body.classList.contains('vfx-low')) return 'reduced';
  }
  if (lv === 'off') return 'off';
  if (lv === 'low' || lv === 'reduced' || lowQuality) return 'reduced';
  return 'full';
}

function loadImage(file, cb) {
  let rec = imageCache.get(file);
  if (!rec) {
    rec = { img: null, cbs: [] };
    imageCache.set(file, rec);
    const img = new Image();
    img.onload = () => {
      rec.img = img;
      const cbs = rec.cbs; rec.cbs = [];
      for (const f of cbs) f(img);
    };
    img.onerror = () => { rec.cbs = []; };
    img.src = templateArtUrl(file);
  }
  if (rec.img) cb(rec.img);
  else rec.cbs.push(cb);
}

function configTexture(tex, repeat = true) {
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.wrapS = tex.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.userData.shared = true;
  return tex;
}

function drawPlaceholder(ctx, entry, mode) {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 16, 16);
  if (mode === 'glow') {
    ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, 16, 16); return;
  }
  ctx.fillStyle = mode === 'tint' ? '#b8b8b8' : (entry.accent || '#fbbf24');
  const st = entry.style || 'stripe';
  if (st === 'stripe') {
    for (let i = -16; i < 32; i += 4) ctx.fillRect(i, 0, 2, 16);
    for (let i = -16; i < 32; i += 4) for (let y = 0; y < 16; y++) ctx.fillRect(i + y, y, 2, 1);
  } else if (st === 'grid') {
    for (let i = 0; i < 16; i += 4) { ctx.fillRect(i, 0, 1, 16); ctx.fillRect(0, i, 16, 1); }
  } else if (st === 'starry') {
    ctx.fillStyle = '#1e293b'; ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#7dd3fc'; ctx.fillRect(2, 3, 2, 2); ctx.fillRect(11, 2, 1, 1); ctx.fillRect(7, 9, 2, 2);
    ctx.fillStyle = '#fde047'; ctx.fillRect(13, 11, 2, 2); ctx.fillRect(4, 13, 1, 1);
  } else {
    for (let y = 2; y < 16; y += 6) for (let x = 2; x < 16; x += 6) ctx.fillRect(x, y, 3, 3);
  }
}

// mode: 'color' 原色、'tint' 重映射亮度的染色遮罩、'glow' 神話亮線
export function getPatternTexture(patternEntry, mode = 'color') {
  if (!patternEntry || typeof document === 'undefined') return null;
  const key = patternEntry.key;
  if (key === 'starry_sky' && mode === 'tint') mode = 'color';
  const cacheKey = key + ':' + mode;
  if (patternCache.has(cacheKey)) return patternCache.get(cacheKey);
  const c = document.createElement('canvas');
  c.width = 16; c.height = 16;
  const ctx = c.getContext('2d');
  drawPlaceholder(ctx, patternEntry, mode);
  const tex = configTexture(new THREE.CanvasTexture(c));
  if (mode === 'glow') tex.colorSpace = THREE.NoColorSpace;
  tex.name = 'weapon-template-' + cacheKey;
  tex.userData.loaded = false;
  patternCache.set(cacheKey, tex);
  const file = mode === 'color' ? key + '.png' : key + '_mask.png';
  loadImage(file, (img) => {
    ctx.clearRect(0, 0, 16, 16);
    ctx.drawImage(img, 0, 0, 16, 16);
    if (mode !== 'color') {
      const data = ctx.getImageData(0, 0, 16, 16);
      const d = data.data;
      for (let i = 0; i < d.length; i += 4) {
        const m = d[i] / 255;
        const v = mode === 'glow' ? (m > 0.85 ? 255 : 0) : Math.round((0.55 + 0.45 * m) * 255);
        d[i] = d[i + 1] = d[i + 2] = v;
        d[i + 3] = 255;
      }
      ctx.putImageData(data, 0, 0);
    }
    tex.userData.loaded = true;
    tex.needsUpdate = true;
  });
  return tex;
}

function getFxMaterial(def) {
  if (fxMaterialCache.has(def.key)) return fxMaterialCache.get(def.key);
  const c = document.createElement('canvas');
  c.width = 96; c.height = 16;
  const ctx = c.getContext('2d');
  const tex = configTexture(new THREE.CanvasTexture(c), false);
  const additive = def.blend === 'additive-soft';
  // 虛空烈焰的中心是深色，用一般混合才能保留暗色焰心
  const useAdditive = additive && def.key !== 'void_flame';
  const mat = new THREE.ShaderMaterial({
    uniforms: { map: { value: tex }, tintMix: { value: def.rainbow ? 0.55 : 0.35 } },
    vertexShader: [
      'varying vec2 vUv;',
      'varying vec4 vColor;',
      'void main() {',
      '  mat4 d = instanceMatrix;',
      '  vec2 corner = position.xy;',
      '  if (d[2].z < 0.0) corner.x = -corner.x;',
      '  float c = cos(d[2].x);',
      '  float s = sin(d[2].x);',
      '  corner = vec2(c * corner.x - s * corner.y, s * corner.x + c * corner.y);',
      '  vec4 mvPosition = modelViewMatrix * vec4(d[0].xyz, 1.0);',
      '  float sc = length(modelMatrix[0].xyz);',
      '  mvPosition.xy += corner * d[0].w * sc;',
      '  gl_Position = projectionMatrix * mvPosition;',
      '  vUv = vec2((d[2].y + clamp(uv.x, 0.02, 0.98)) / 6.0, uv.y);',
      '  vColor = vec4(d[1].rgb, d[1].a);',
      '}'
    ].join('\n'),
    fragmentShader: [
      'uniform sampler2D map;',
      'uniform float tintMix;',
      'varying vec2 vUv;',
      'varying vec4 vColor;',
      'void main() {',
      '  vec4 t = texture2D(map, vUv);',
      '  if (t.a < 0.02) discard;',
      '  gl_FragColor = vec4(t.rgb * mix(vec3(1.0), vColor.rgb, tintMix), t.a * vColor.a);',
      '  #include <colorspace_fragment>',
      '}'
    ].join('\n'),
    transparent: true,
    depthWrite: false,
    blending: useAdditive ? THREE.AdditiveBlending : THREE.NormalBlending,
    toneMapped: false,
    side: THREE.DoubleSide,
  });
  mat.userData.shared = true;
  mat.userData.loaded = false;
  fxMaterialCache.set(def.key, mat);
  loadImage(def.sheet, (img) => {
    ctx.clearRect(0, 0, 96, 16);
    ctx.drawImage(img, 0, 0);
    tex.needsUpdate = true;
    mat.userData.loaded = true;
  });
  return mat;
}

const colorCache = new Map();
function normalizedColors(def) {
  if (!colorCache.has(def.key)) {
    colorCache.set(def.key, def.colors.map((c) => {
      const h = String(c).trim();
      return new THREE.Color(/^[0-9a-f]{6}$/i.test(h) ? '#' + h : h);
    }));
  }
  return colorCache.get(def.key);
}

const rand = (a, b) => a + Math.random() * (b - a);
const pair = (v) => Array.isArray(v) ? rand(v[0], v[1]) : Number(v) || 0;
const tmpColor = new THREE.Color();
const worldQ = new THREE.Quaternion();
const tmpDir = new THREE.Vector3();

function activeTotal(exclude = null) {
  let n = 0;
  for (const s of particleSystems) if (s !== exclude) n += s.active;
  return n;
}

export function weaponTemplateParticleStats() {
  return {
    systems: particleSystems.size,
    active: activeTotal(),
    geometries: particleGeo ? 1 : 0,
    materials: fxMaterialCache.size,
    patterns: patternCache.size,
    limit: MAX_WEAPON_PARTICLES,
    level: getWeaponTemplateVfx(),
  };
}

export function attachWeaponTemplateFx(g, fxEntry, isVert, poolCount = 5) {
  const def = fxEntry && WEAPON_TEMPLATE_FX[fxEntry.key];
  if (!def || typeof document === 'undefined') return null;
  if (!particleGeo) {
    particleGeo = new THREE.PlaneGeometry(1, 1);
    particleGeo.userData.shared = true;
  }
  const bounds = new THREE.Box3();
  g.updateMatrixWorld(true);
  const bodyInv = new THREE.Matrix4().copy(g.matrixWorld).invert();
  for (const o of (g.userData.weaponBodyParts || g.children)) {
    if (!o.isMesh || !o.geometry) continue;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const local = new THREE.Matrix4().multiplyMatrices(bodyInv, o.matrixWorld);
    bounds.union(o.geometry.boundingBox.clone().applyMatrix4(local));
  }
  if (bounds.isEmpty()) bounds.set(new THREE.Vector3(-V, -V, -V), new THREE.Vector3(V, V, V));
  const center = bounds.getCenter(new THREE.Vector3());
  const size = bounds.getSize(new THREE.Vector3());
  const axis = isVert ? 'y' : 'z';
  const mat = getFxMaterial(def);
  const colors = normalizedColors(def);
  const capacity = def.persistent ? 1 : Math.min(MAX_PER_WEAPON, Math.max(1, Math.ceil(def.emitRate * (def.lifetimeMs[1] / 1000))));
  const mesh = new THREE.InstancedMesh(particleGeo, mat, capacity);
  mesh.name = 'weapon-template-fx';
  mesh.frustumCulled = false;
  mesh.count = 0;
  mesh.renderOrder = 5;
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.userData.isWeaponTemplateFx = true;
  mesh.userData.effect = def.key;
  g.add(mesh);

  const parts = [];
  for (let i = 0; i < capacity; i++) parts.push({ alive: false, age: 0, life: 1, pos: new THREE.Vector3(), vel: new THREE.Vector3(), size: 1, phase: 0, attach: '' });
  const gravity = new THREE.Vector3();
  let acc = 0;
  let last = null;
  let warmed = false;
  let prevLevel = '';

  function point(attach, out) {
    out.copy(center);
    const along = (f) => bounds.min[axis] + size[axis] * f;
    if (attach === 'weapon_base' || attach === 'guard') {
      out[axis] = along(rand(0.05, 0.25));
    } else if (attach === 'weapon_tip' || attach === 'head') {
      out[axis] = along(rand(0.75, 0.98));
    } else if (attach === 'blade_mid') {
      out[axis] = along(rand(0.4, 0.7));
    } else if (attach === 'edge') {
      out[axis] = along(rand(0.2, 0.9));
      const side = Math.random() < 0.5 ? -1 : 1;
      if (isVert) out.x += side * Math.max(V, size.x * 0.45);
      else out.x += side * Math.max(V, size.x * 0.45);
    } else if (attach === 'around_weapon') {
      out[axis] = along(rand(0.1, 0.95));
      const a = Math.random() * Math.PI * 2;
      const r = Math.max(2.2 * V, Math.min(5 * V, Math.max(size.x, isVert ? size.z : size.y) * 0.45));
      out.x += Math.cos(a) * r;
      if (isVert) out.z += Math.sin(a) * r; else out.y += Math.sin(a) * r;
    }
    return out;
  }

  const system = {
    active: 0,
    clear() {
      for (const p of parts) p.alive = false;
      system.active = 0;
      mesh.count = 0;
      mesh.visible = false;
    },
  };
  particleSystems.add(system);

  function upVector(out) {
    g.getWorldQuaternion(worldQ);
    worldQ.invert();
    return out.set(0, 1, 0).applyQuaternion(worldQ);
  }

  function spawn(age = 0) {
    if (activeTotal() >= (getWeaponTemplateVfx() === 'reduced' ? 48 : MAX_WEAPON_PARTICLES)) return false;
    let alive = 0;
    const lv = getWeaponTemplateVfx();
    const cap = lv === 'reduced' ? Math.max(1, Math.ceil(capacity * 0.4)) : capacity;
    for (const p of parts) if (p.alive) alive++;
    if (alive >= cap) return false;
    const p = parts.find((x) => !x.alive);
    if (!p) return false;
    p.alive = true;
    p.age = age;
    p.life = def.persistent ? Infinity : pair(def.lifetimeMs) / 1000;
    p.size = pair(def.sizeVoxels) * V;
    p.phase = Math.random() * Math.PI * 2;
    p.attach = def.attach[Math.floor(Math.random() * def.attach.length)];
    point(p.attach, p.pos);
    const sp = pair(def.speed);
    upVector(tmpDir);
    // JSON 方向以世界 Y 為上；轉成武器的本地座標
    p.vel.copy(tmpDir).multiplyScalar((def.direction ? def.direction[1] : 0) * sp);
    system.active = alive + 1;
    return true;
  }

  function update(t) {
    let dt = last === null ? 0 : Math.max(0, Math.min(0.1, t - last));
    last = t;
    const lv = getWeaponTemplateVfx();
    if (lv === 'off') {
      if (system.active || mesh.visible) system.clear();
      warmed = false;
      prevLevel = lv;
      return;
    }
    if (prevLevel !== lv && prevLevel && lv === 'reduced') {
      const cap = def.persistent ? 1 : Math.max(1, Math.ceil(capacity * 0.4));
      let n = 0;
      for (const p of parts) if (p.alive && ++n > cap) p.alive = false;
    }
    prevLevel = lv;
    let visible = true;
    for (let o = g; o; o = o.parent) if (!o.visible) { visible = false; break; }
    if (!visible) {
      system.clear();
      return;
    }

    upVector(gravity);
    gravity.multiplyScalar(-def.gravity);
    let alive = 0;
    for (const p of parts) {
      if (!p.alive) continue;
      p.age += dt;
      if (p.age >= p.life) { p.alive = false; continue; }
      if (!def.persistent) {
        p.vel.addScaledVector(gravity, dt);
        p.pos.addScaledVector(p.vel, dt);
      }
      alive++;
    }
    system.active = alive;

    if (def.persistent) {
      if (!parts[0].alive) spawn();
    } else {
      if (!warmed) {
        warmed = true;
        // 預先分散一些粒子，讓剛拿起武器就看得到效果
        const initial = Math.min(capacity, Math.max(1, Math.round(def.emitRate * (def.lifetimeMs[0] + def.lifetimeMs[1]) / 2000)));
        const n = lv === 'reduced' ? Math.max(1, Math.ceil(initial * 0.4)) : initial;
        for (let i = 0; i < n; i++) {
          const age = (i / n) * def.lifetimeMs[0] / 1000;
          spawn(age);
        }
      }
      acc += dt * def.emitRate * (lv === 'reduced' ? 0.4 : 1);
      while (acc >= 1) { acc -= 1; spawn(); }
    }

    // 全域上限：其他武器已佔用時，超出的粒子停止顯示
    let allowed = Math.max(0, (lv === 'reduced' ? 48 : MAX_WEAPON_PARTICLES) - activeTotal(system));
    const arr = mesh.instanceMatrix.array;
    let out = 0;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (!p.alive) continue;
      if (out >= allowed) { p.alive = false; continue; }
      const f = def.persistent ? 0.5 : Math.min(1, p.age / p.life);
      let x = p.pos.x, y = p.pos.y, z = p.pos.z;
      let sz = p.size;
      let rot = 0;
      let frame = Math.floor((def.persistent ? t : p.age) * 1000 / def.frameMs) % 6;
      const opMin = def.opacity[0], opMax = def.opacity[1];
      let alpha;
      if (def.persistent) {
        alpha = (opMin + opMax) / 2 + (opMax - opMin) / 2 * Math.sin(t * 2);
      } else {
        const env = f < 0.15 ? f / 0.15 : (f > 0.65 ? Math.max(0, (1 - f) / 0.35) : 1);
        alpha = opMin + (opMax - opMin) * env;
      }
      if (def.key === 'soft_glint') {
        sz *= 0.45 + 0.55 * Math.sin(Math.PI * f);
      } else if (def.key === 'dust_motes') {
        x += Math.sin(t * 2 + p.phase) * 0.45 * V;
        alpha *= 0.85 + 0.15 * Math.sin(t * 3 + p.phase);
      } else if (def.key === 'ember_sparks') {
        x += Math.sin(p.phase + p.age * 5) * p.age * 0.8 * V;
        sz *= 1 - 0.55 * f;
      } else if (def.key === 'frost_mist') {
        sz *= 0.8 + 0.35 * f;
      } else if (def.key === 'void_flame') {
        sz *= 1 - 0.35 * f;
      } else if (def.key === 'gold_halo') {
        rot = (t / def.rotationSecPerTurn) * Math.PI * 2;
        // 光環本身就是完整的環，略放大以環繞武器中段
        sz = Math.max(sz, 5.5 * V);
      } else if (def.key === 'divine_wings') {
        const flap = 0.5 + 0.5 * Math.sin((t / (def.flapPeriodMs / 1000)) * Math.PI * 2);
        frame = Math.min(5, Math.floor(((t * 1000 / def.flapPeriodMs) % 1) * 6));
        sz = Math.max(sz, 7 * V) * (0.86 + 0.14 * flap);
      } else if (def.key === 'lightning_arc') {
        const step = Math.floor(t * 5);
        const a = step * 1.7 + p.phase;
        const along = bounds.min[axis] + size[axis] * (0.15 + 0.7 * ((i * 0.37 + step * 0.23) % 1));
        x = center.x + Math.cos(a) * 1.8 * V;
        if (isVert) { y = along; z = center.z + Math.sin(a) * 1.8 * V; }
        else { z = along; y = center.y + Math.sin(a) * 1.8 * V; }
        frame = Math.floor(t * 1000 / def.frameMs) % 6;
      } else if (def.key === 'galaxy_aura') {
        if (p.attach === 'weapon_center') {
          x = center.x; y = center.y; z = center.z;
        } else {
          const a = (t / def.orbitSecPerTurn) * Math.PI * 2 + p.phase;
          const r = Math.max(3.5 * V, Math.min(6 * V, size.length() * 0.2));
          x = center.x + Math.cos(a) * r;
          if (isVert) { y = center.y + Math.sin(a) * r * 0.45; z = center.z + Math.sin(a) * r * 0.8; }
          else { y = center.y + Math.sin(a) * r * 0.45; z = center.z + Math.sin(a) * r; }
        }
      }

      if (def.rainbow) {
        if (p.attach === 'weapon_center') tmpColor.copy(colors[colors.length - 1]);
        else tmpColor.setHSL((((t * (def.hueCyclePerSecond || 0.12)) + i / Math.max(1, capacity)) % 1 + 1) % 1, 0.75, 0.62);
      } else {
        const q = (def.persistent ? ((t * 0.25) % 1) : f) * (colors.length - 1);
        const k = Math.min(colors.length - 2, Math.floor(q));
        if (colors.length === 1) tmpColor.copy(colors[0]);
        else tmpColor.copy(colors[k]).lerp(colors[k + 1], q - k);
      }
      const o = out * 16;
      arr.fill(0, o, o + 16);
      arr[o] = x; arr[o + 1] = y; arr[o + 2] = z; arr[o + 3] = sz;
      arr[o + 4] = tmpColor.r; arr[o + 5] = tmpColor.g; arr[o + 6] = tmpColor.b;
      arr[o + 7] = lv === 'reduced' ? alpha * 0.85 : alpha;
      arr[o + 8] = rot; arr[o + 9] = frame; arr[o + 10] = 1;
      arr[o + 15] = 1;
      out++;
    }
    system.active = out;
    mesh.count = out;
    mesh.visible = out > 0 && mat.userData.loaded;
    mesh.instanceMatrix.needsUpdate = true;
  }

  system.reduce = () => {
    if (last !== null) update(last);
  };
  mesh.userData.disposeTemplateFx = () => {
    if (!particleSystems.has(system)) return;
    system.clear();
    particleSystems.delete(system);
    mesh.dispose();
  };
  return update;
}

export function disposeWeaponModel(g) {
  if (!g) return;
  const geos = new Set();
  const mats = new Set();
  g.traverse((o) => {
    if (o.userData && typeof o.userData.disposeTemplateFx === 'function') o.userData.disposeTemplateFx();
    if (o.geometry && !o.geometry.userData.shared) geos.add(o.geometry);
    const list = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : []);
    for (const m of list) if (!m.userData.shared) mats.add(m);
  });
  for (const x of geos) x.dispose();
  for (const m of mats) m.dispose();
  if (g.parent) g.parent.remove(g);
}
