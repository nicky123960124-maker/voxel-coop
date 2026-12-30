import { skinForCast, skinLayer } from './weapon-skin-runtime.js';
// 《方塊小島》三把樣板武器特效：JSON 驅動的參考播放器（葡萄，2026-12-30）
// - 只依賴呼叫端傳入的 THREE（遊戲使用 three@0.170.0）與 12 組 JSON。
// - 粒子：2 個預先配置的 InstancedMesh（normal／additive-soft），容量 120；輪廓（arc／ring／line）共用 1 個 InstancedMesh，容量 36。
// - 每次施放建立一個 cast 記錄，記錄這次施放累計產生的粒子數，確保「一次完整施放」不超過 JSON 的 maxParticles。
// - 精簡 reduced：粒子減半（真的少產生）；全關 off：不產生裝飾粒子與裝飾輪廓，只保留砲彈本體與必要範圍提示。
// - 不在每幀 new 物件：所有暫存向量、矩陣、顏色都在建立時配置好。

export const VOXEL = 0.0625;
export const MAX_WEAPON_PARTICLES = 120;   // 新武器特效全畫面上限
export const MAX_OUTLINES = 36;            // 輪廓網格（實例）上限
export const MAX_SHELLS = 48;              // 砲彈本體上限
export const MAX_CASTS = 64;
const REDUCED_FACTOR = 0.5;                // 規格：精簡模式粒子減半（任務描述的「約 35%」以規格為準）
const FAR_HALF = 35, FAR_CUT = 50;         // 其他玩家：超過 35 格減半，超過 50 格不播粒子

const PRIORITY = { low: 0, normal: 1, high: 2 };

export function createWeaponPolishVfx(THREE, scene, options = {}) {
  const defs = options.defs || {};                 // { stick_attack: {...json}, ... }
  const floorY = Number.isFinite(options.floorY) ? options.floorY : 1.0;
  const groundY = (x, z) => (options.groundY ? options.groundY(x, z) : floorY);
  let level = ['full', 'reduced', 'off'].includes(options.level) ? options.level : 'full';

  // ---------- 共用資源 ----------
  const cubeGeo = new THREE.BoxGeometry(1, 1, 1);
  const outlineGeo = new THREE.PlaneGeometry(1, 1);
  const makeParticleMat = (additive) => {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    });
  // 讓每顆粒子吃自己的 iOpacity（淡出）
  mat.onBeforeCompile = (sh) => {
    sh.vertexShader = 'attribute float iOpacity;\nvarying float vWpOpacity;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vWpOpacity = iOpacity;');
    sh.fragmentShader = 'varying float vWpOpacity;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.a *= vWpOpacity;');
  };
  mat.customProgramCacheKey = () => 'wpvfx_opacity';
    return mat;
  };
  const matNormal = makeParticleMat(false);
  const matAdd = makeParticleMat(true);
  const outlineMat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: {},
    vertexShader: `
      attribute vec3 iColor; attribute float iOpacity; attribute vec3 iShape;
      varying vec2 vUv; varying vec3 vColor; varying float vOpacity; varying vec3 vShape;
      void main() {
        vUv = uv; vColor = iColor; vOpacity = iOpacity; vShape = iShape;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec2 vUv; varying vec3 vColor; varying float vOpacity; varying vec3 vShape;
      void main() {
        float a = vOpacity;
        if (vShape.x < 1.5) { // 0 = ring, 1 = arc
          vec2 p = vUv - 0.5;
          float r = length(p) * 2.0;
          if (r > 1.0 || r < vShape.y) discard;
          if (vShape.x > 0.5) {
            float ang = atan(p.x, p.y);
            if (abs(ang) > vShape.z * 0.5) discard;
            float edge = 1.0 - abs(ang) / max(0.001, vShape.z * 0.5);
            a *= 0.45 + 0.55 * smoothstep(0.0, 0.35, edge);
          }
          float rim = smoothstep(vShape.y, vShape.y + 0.03, r) * (1.0 - smoothstep(0.97, 1.0, r));
          a *= 0.35 + 0.65 * rim;
        }
        if (a <= 0.003) discard;
        gl_FragColor = vec4(vColor, a);
        #include <colorspace_fragment>
      }`,
  });

  function makeInstanced(geo, mat, cap, extra) {
    const m = new THREE.InstancedMesh(geo, mat, cap);
    m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false;
    m.castShadow = false; m.receiveShadow = false;
    m.count = 0;
    m.renderOrder = 6;
    if (extra) {
      for (const [name, size] of extra) {
        const attr = new THREE.InstancedBufferAttribute(new Float32Array(cap * size), size);
        attr.setUsage(THREE.DynamicDrawUsage);
        m.geometry = m.geometry; // keep
        geo.setAttribute(name, attr);
      }
    }
    scene.add(m);
    return m;
  }
  // 粒子用的 geometry 各自獨立一份，才能掛不同的實例屬性
  const cubeGeoN = cubeGeo.clone(), cubeGeoA = cubeGeo.clone();
  const particlesN = makeInstanced(cubeGeoN, matNormal, MAX_WEAPON_PARTICLES, [['iOpacity', 1]]);
  const particlesA = makeInstanced(cubeGeoA, matAdd, MAX_WEAPON_PARTICLES, [['iOpacity', 1]]);
  const outlines = makeInstanced(outlineGeo, outlineMat, MAX_OUTLINES, [['iColor', 3], ['iOpacity', 1], ['iShape', 3]]);
  // 砲彈與粒子共用材質，缺少透明度屬性時 WebGL 會使用預設值 0，使砲彈完全透明。
  const shells = makeInstanced(cubeGeo.clone(), matNormal, MAX_SHELLS, [['iOpacity', 1]]);
  shells.geometry.getAttribute('iOpacity').array.fill(1);
  shells.geometry.getAttribute('iOpacity').needsUpdate = true;
  particlesN.name = 'wpvfx_particles_normal'; particlesA.name = 'wpvfx_particles_add';
  outlines.name = 'wpvfx_outlines'; shells.name = 'wpvfx_shells';

  // ---------- 粒子池 ----------
  const pool = [];
  for (let i = 0; i < MAX_WEAPON_PARTICLES; i++) {
    pool.push({ alive: false, add: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, rz: 0,
      sx: 0, sy: 0, sz: 0, age: 0, life: 1, grav: 0, drag: 0, bounce: 0, spin: 0, size: 0.1,
      r: 1, g: 1, b: 1, o0: 1, o1: 0, motion: 'shrink', stretch: 1, floor: 0, cast: null, prio: 1, born: 0 });
  }
  const outlinePool = [];
  for (let i = 0; i < MAX_OUTLINES; i++) {
    outlinePool.push({ alive: false, kind: 0, x: 0, y: 0, z: 0, yaw: 0, tilt: 0, radius: 1, inner: 0.9, angle: Math.PI * 2,
      len: 1, width: 0.1, age: 0, life: 0.3, delay: 0, r: 1, g: 1, b: 1, o0: 0.6, o1: 0, e0: 1, e1: 1,
      spin: 0, spinTurns: 0, sweep: 0, travel: null, cast: null, essential: false, follow: null, prio: 1 });
  }
  const shellPool = [];
  for (let i = 0; i < MAX_SHELLS; i++) shellPool.push({ alive: false, sx: 0, sy: 0, sz: 0, tx: 0, ty: 0, tz: 0, t: 0, dur: 0.3, arc: 0, fall: false, size: 0.45, r: 1, g: 0.6, b: 0.14, cast: null, trail: null, trailLeft: 0, trailEvery: 0.1 });
  const casts = [];
  for (let i = 0; i < MAX_CASTS; i++) casts.push({ alive: false, id: 0, def: null, group: '', owner: null, local: false, x: 0, y: 0, z: 0, dx: 0, dz: 1, yaw: 0, tx: 0, tz: 0, radius: 1, range: 1, scale: 1, spawned: 0, peak: 0, alive0: 0, outlines: 0, peakOutlines: 0, age: 0, enhanced: false, charged: false, pending: [], pendingN: 0, hitTargets: 0, hitSpawned: 0, zones: null, done: false, lingerUntil: 0 });
  let nextCastId = 1;
  const stats = { spawned: 0, deniedBudget: 0, deniedCast: 0, deniedLevel: 0, deniedDistance: 0, evicted: 0, peakAlive: 0, peakOutlines: 0, peakShells: 0, peakDrawCalls: 0, casts: 0, rejectedPriority: 0, maxCastSpawned: {}, updateMsMax: 0, updateMsSum: 0, updateFrames: 0 };

  // 暫存物件（不在每幀 new）
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Color();
  const _cam = new THREE.Vector3();

  const rnd = (a, b) => a + Math.random() * (b - a);
  const hex = (h) => parseInt(String(h).replace('#', ''), 16) || 0xffffff;

  function aliveParticles() { let n = 0; for (let i = 0; i < pool.length; i++) if (pool[i].alive) n++; return n; }
  function aliveOutlines() { let n = 0; for (let i = 0; i < outlinePool.length; i++) if (outlinePool[i].alive) n++; return n; }

  function acquireParticle(prio) {
    for (let i = 0; i < pool.length; i++) if (!pool[i].alive) return pool[i];
    // 池滿：只回收優先度較低的粒子；否則放棄這顆
    let best = null;
    for (let i = 0; i < pool.length; i++) {
      const p = pool[i];
      if (p.prio < prio && (!best || p.prio < best.prio || (p.prio === best.prio && p.born < best.born))) best = p;
    }
    if (best) { stats.evicted++; releaseParticle(best); return best; }
    stats.deniedBudget++;
    return null;
  }
  function releaseParticle(p) { if (p.alive && p.cast) p.cast.alive0--; p.alive = false; }

  function acquireOutline(prio) {
    for (let i = 0; i < outlinePool.length; i++) if (!outlinePool[i].alive) return outlinePool[i];
    let best = null;
    for (let i = 0; i < outlinePool.length; i++) { const o = outlinePool[i]; if (!o.essential && o.prio < prio && (!best || o.prio < best.prio)) best = o; }
    if (best) { best.alive = false; if (best.cast) best.cast.outlines--; return best; }
    return null;
  }

  function acquireCast() {
    for (let i = 0; i < casts.length; i++) if (!casts[i].alive) return casts[i];
    // 找最舊的
    let best = casts[0];
    for (const c of casts) if (c.id < best.id) best = c;
    endCast(best);
    return best;
  }
  function endCast(c) {
    for (const p of pool) if (p.alive && p.cast === c) p.cast = null;
    for (const o of outlinePool) if (o.alive && o.cast === c) o.cast = null;
    for (const s of shellPool) if (s.alive && s.cast === c) s.cast = null;
    c.alive = false; c.pendingN = 0;
  }

  // ---------- 預算：決定這次施放的粒子比例 ----------
  function castScale(opts, prio) {
    if (level === 'off') return 0;
    let s = level === 'reduced' ? REDUCED_FACTOR : 1;
    if (!opts.local && opts.viewer) {
      const d = Math.hypot((opts.x || 0) - opts.viewer.x, (opts.z || 0) - opts.viewer.z);
      if (d > FAR_CUT) return 0;
      if (d > FAR_HALF) s *= 0.5;
    }
    return s;
  }
  const scaledCount = (n, s) => (n <= 0 || s <= 0 ? 0 : Math.max(1, Math.round(n * s)));

  function groupOf(key) { return key.replace(/_(attack|hit|skill|ult)$/, ''); }

  function newCast(def, opts, scale) {
    const c = acquireCast();
    c.alive = true; c.id = nextCastId++; c.def = def; c.group = groupOf(def.key);
    c.owner = opts.owner ?? null; c.local = !!opts.local;
    c.x = opts.x || 0; c.y = Number.isFinite(opts.y) ? opts.y : groundY(opts.x || 0, opts.z || 0); c.z = opts.z || 0;
    const dx = opts.dir && Number.isFinite(opts.dir.x) ? opts.dir.x : 0, dz = opts.dir && Number.isFinite(opts.dir.z) ? opts.dir.z : 1;
    const dl = Math.hypot(dx, dz) || 1;
    c.dx = dx / dl; c.dz = dz / dl; c.yaw = Math.atan2(c.dx, c.dz);
    c.tx = Number.isFinite(opts.tx) ? opts.tx : c.x + c.dx * 8; c.tz = Number.isFinite(opts.tz) ? opts.tz : c.z + c.dz * 8;
    c.radius = Number.isFinite(opts.radius) ? opts.radius : 0; c.range = Number.isFinite(opts.range) ? opts.range : 0;
    c.scale = scale; c.spawned = 0; c.peak = 0; c.alive0 = 0; c.outlines = 0; c.peakOutlines = 0; c.age = 0;
    c.enhanced = !!opts.enhanced; c.charged = !!opts.charged; c.pendingN = 0; c.hitTargets = 0; c.hitSpawned = 0;
    c.skin = skinForCast(def.weaponKey, c.owner, c.local);
    c.done = false; c.lingerUntil = 0; c.lv4 = !!opts.lv4Proc; c.budget = def.maxParticles; c.layerUsed = {}; c.hitBudgetAdded = false;
    stats.casts++;
    return c;
  }

  function schedule(c, fn, delayMs) {
    if (c.pendingN >= 24) return;
    let slot = c.pending[c.pendingN];
    if (!slot) slot = c.pending[c.pendingN] = { t: 0, fn: null, a: null };
    slot.t = delayMs / 1000; slot.fn = fn;
    c.pendingN++;
  }

  // ---------- 方向工具 ----------
  function localDir(c, d, out) {
    // 攻擊者本地座標 → 世界：+Z 為攻擊方向
    const lx = d[0] || 0, ly = d[1] || 0, lz = d[2] || 0;
    out.x = lx * c.dz + lz * c.dx;
    out.y = ly;
    out.z = -lx * c.dx + lz * c.dz;
    const l = Math.hypot(out.x, out.y, out.z) || 1;
    out.x /= l; out.y /= l; out.z /= l;
    return out;
  }
  const _d = { x: 0, y: 0, z: 1 };

  function layerRadius(c, layer) {
    if (layer.radiusFrom === 'radius' && c.radius > 0) return c.radius;
    if (layer.radiusFrom === 'range' && c.range > 0) return c.range;
    return layer.radius || 1;
  }

  // ---------- 產生粒子 ----------
  function emitParticle(c, layer, ox, oy, oz, dirOverride) {
    if (c.spawned >= (c.budget ?? c.def.maxParticles)) { stats.deniedCast++; return false; }
    // 每一層的 maxParticles 是該層在「一次完整施放」內的總量（含多目標、多發砲彈）
    if (layer.maxParticles > 0) {
      const used = c.layerUsed[layer.key] || 0;
      if (used >= scaledCount(layer.maxParticles, c.scale)) { stats.deniedCast++; return false; }
    }
    const prio = PRIORITY[layer.priority] ?? 1;
    const p = acquireParticle(c.local ? Math.max(prio, 1) + (c.group && layer.priority === 'high' ? 1 : 0) : prio);
    if (!p) return false;
    p.alive = true; p.cast = c; p.prio = c.local ? prio + 1 : prio; p.born = c.id * 1000 + c.spawned;
    p.add = layer.blend === 'additive-soft';
    const life = layer.lifetimeMs || [200, 300];
    p.life = Math.max(0.03, rnd(life[0], life[1]) / 1000); p.age = 0;
    const sz = layer.sizeVoxels || [1, 1];
    p.size = rnd(sz[0], sz[1]) * VOXEL;
    const sp = layer.speed || [0, 0];
    const speed = rnd(sp[0], sp[1]);
    // 方向
    let bx, by, bz;
    if (dirOverride) { bx = dirOverride.x; by = dirOverride.y; bz = dirOverride.z; }
    else { localDir(c, layer.direction || [0, 0, 1], _d); bx = _d.x; by = _d.y; bz = _d.z; }
    const spread = ((layer.spreadDeg ?? 25) * Math.PI) / 180;
    // 在圓錐內隨機
    const u = Math.random(), v = Math.random();
    const theta = spread * Math.sqrt(u), phi = v * Math.PI * 2;
    // 建立正交基
    let ux = 0, uy = 1, uz = 0;
    if (Math.abs(by) > 0.95) { ux = 1; uy = 0; }
    let t1x = uy * bz - uz * by, t1y = uz * bx - ux * bz, t1z = ux * by - uy * bx;
    let l1 = Math.hypot(t1x, t1y, t1z) || 1; t1x /= l1; t1y /= l1; t1z /= l1;
    const t2x = by * t1z - bz * t1y, t2y = bz * t1x - bx * t1z, t2z = bx * t1y - by * t1x;
    const st = Math.sin(theta), ct = Math.cos(theta);
    const dxr = bx * ct + (t1x * Math.cos(phi) + t2x * Math.sin(phi)) * st;
    const dyr = by * ct + (t1y * Math.cos(phi) + t2y * Math.sin(phi)) * st;
    const dzr = bz * ct + (t1z * Math.cos(phi) + t2z * Math.sin(phi)) * st;
    p.vx = dxr * speed; p.vy = dyr * speed; p.vz = dzr * speed;
    if (layer.tangential) { // 沿切線方向甩出
      const rx = ox - c.x, rz = oz - c.z, rl = Math.hypot(rx, rz) || 1;
      p.vx += (-rz / rl) * speed * 0.8; p.vz += (rx / rl) * speed * 0.8;
    }
    p.x = ox; p.y = oy; p.z = oz;
    p.rx = Math.random() * 3; p.ry = Math.random() * 3; p.rz = Math.random() * 3;
    p.grav = layer.gravity || 0; p.drag = layer.drag ?? 1.5; p.bounce = layer.bounce || 0; p.spin = layer.spin ?? 6;
    p.stretch = layer.stretch || 1;
    const L = c.skin ? skinLayer(layer, c.skin) : layer;
    if (L !== layer && L.stretch) p.stretch = L.stretch;
    const cols = L.colors && L.colors.length ? L.colors : ['#ffffff'];
    _c.setHex(hex(cols[Math.floor(Math.random() * cols.length)]));
    p.r = _c.r; p.g = _c.g; p.b = _c.b;
    const op = layer.opacity || [0.8, 0];
    p.o0 = Math.min(0.85, op[0]); p.o1 = op[1];
    p.motion = layer.motion || 'shrink';
    p.floor = groundY(ox, oz) + p.size * 0.5;
    c.spawned++; c.alive0++;
    c.layerUsed[layer.key] = (c.layerUsed[layer.key] || 0) + 1;
    if (c.alive0 > c.peak) c.peak = c.alive0;
    stats.spawned++;
    const k = c.def.key;
    return true;
  }

  function spawnOutline(c, layer, ox, oy, oz, yaw, delay) {
    if (level === 'off' && !layer.essential) return null;
    const prio = PRIORITY[layer.priority] ?? 1;
    const o = acquireOutline(c.local ? prio + 1 : prio);
    if (!o) return null;
    o.alive = true; o.cast = c; o.essential = !!layer.essential; o.prio = c.local ? prio + 1 : prio;
    o.kind = layer.render === 'ring' ? 0 : layer.render === 'arc' ? 1 : 2;
    o.x = ox; o.y = oy; o.z = oz; o.yaw = yaw; o.tilt = ((layer.tiltDeg || 0) * Math.PI) / 180;
    o.radius = layerRadius(c, layer);
    o.inner = layer.innerRatio ?? 0.9;
    if (layer.render === 'arc' && c.charged && layer.chargedOverride && Number.isFinite(layer.chargedOverride.innerRatio)) o.inner = layer.chargedOverride.innerRatio;
    o.angle = ((layer.angleDeg ?? 360) * Math.PI) / 180;
    o.len = layer.lineLength || 1; o.width = layer.lineWidth || 0.1;
    o.age = 0; o.delay = delay || 0;
    const lm = layer.lifetimeMs || [300, 300];
    o.life = Math.max(0.03, lm[0] / 1000);
    let spinTurns = layer.spinTurns || 0;
    if (c.enhanced && layer.enhancedOverride) {
      if (layer.enhancedOverride.lifeScale) o.life *= layer.enhancedOverride.lifeScale;
      if (layer.enhancedOverride.spinTurns) spinTurns = layer.enhancedOverride.spinTurns;
    }
    o.spinTurns = spinTurns;
    o.sweep = ((layer.sweepDeg || 0) * Math.PI) / 180;
    const L = c.skin ? skinLayer(layer, c.skin) : layer;
    const cols = L.colors && L.colors.length ? L.colors : ['#ffffff'];
    _c.setHex(hex(cols[0])); o.r = _c.r; o.g = _c.g; o.b = _c.b;
    if (L !== layer && Number.isFinite(L.innerRatio)) o.inner = L.innerRatio;
    const op = layer.opacity || [0.6, 0];
    o.o0 = Math.min(0.85, op[0]); o.o1 = op[1];
    const ex = layer.expand || (layer.render === 'ring' ? [0.4, 1] : [1, 1]);
    o.e0 = ex[0]; o.e1 = ex[1];
    o.travel = layer.travelForward || null; o.travelMs = layer.travelMs || 200; o.travelLen = layer.lineLength || 0;
    o.side = layer.sideOffset || 0;
    if (o.side) { o.x += c.dz * o.side; o.z += -c.dx * o.side; }
    if (layer.travel && layer.render === 'line') { o.travelOut = layer.travel; } else o.travelOut = null;
    o.follow = null;
    c.outlines++;
    return o;
  }

  function spawnShell(c, layer, from, to, dur, trail) {
    let s = null;
    for (let i = 0; i < shellPool.length; i++) if (!shellPool[i].alive) { s = shellPool[i]; break; }
    if (!s) return null;
    s.alive = true; s.cast = c;
    s.sx = from.x; s.sy = from.y; s.sz = from.z; s.tx = to.x; s.ty = to.y; s.tz = to.z;
    s.t = 0; s.dur = Math.max(0.05, dur); s.fall = !!from.fall; s.arc = from.arc || 0;
    s.size = ((layer.sizeVoxels && layer.sizeVoxels[0]) || 7) * VOXEL;
    const SL = c.skin ? skinLayer(layer, c.skin) : layer;
    _c.setHex(hex((SL.colors && SL.colors[0]) || '#ff9a24')); s.r = _c.r; s.g = _c.g; s.b = _c.b;
    s.trail = trail || null; s.trailLeft = 0;
    s.trailEvery = trail ? Math.max(0.05, s.dur / Math.max(1, (trail.count || 1) + 0.5)) : 1;
    return s;
  }

  // ---------- 圖層播放 ----------
  function layerAllowed(c, layer) {
    if (layer.when) {
      if (layer.when.enhanced && !c.enhanced) return false;
    }
    if (layer.projectileBody) return true;
    return true;
  }

  function anchorOf(c, layer, out) {
    const gy = groundY(c.x, c.z);
    switch (layer.attach) {
      case 'weapon_tip': out.x = c.x + c.dx * 0.9; out.y = c.y + 1.2; out.z = c.z + c.dz * 0.9; break;
      case 'blade_mid': out.x = c.x + c.dx * 1.3; out.y = c.y + 1.15; out.z = c.z + c.dz * 1.3; break;
      case 'target': case 'ground':
        if (layer.attach === 'target' && (c.def.key.endsWith('_ult') && c.group === 'cannon')) { out.x = c.tx; out.z = c.tz; }
        else if (layer.attach === 'target') { out.x = c.x + c.dx * (c.range || 16); out.z = c.z + c.dz * (c.range || 16); }
        else { out.x = c.x; out.z = c.z; }
        out.y = groundY(out.x, out.z); break;
      case 'caster': default: out.x = c.x; out.y = c.y; out.z = c.z; break;
    }
    if (layer.forwardOffset) { out.x += c.dx * layer.forwardOffset; out.z += c.dz * layer.forwardOffset; }
    return out;
  }
  const _a = { x: 0, y: 0, z: 0 };

  function playCastLayer(c, layer) {
    if (!layerAllowed(c, layer)) return;
    anchorOf(c, layer, _a);
    const gy = groundY(_a.x, _a.z);
    if (layer.render === 'arc' || layer.render === 'ring' || layer.render === 'line') {
      if (layer.render === 'line' && layer.count > 1) {
        for (let i = 0; i < layer.count; i++) {
          const yaw = c.yaw + (i / layer.count) * Math.PI * 2 + Math.PI / 4;
          const o = spawnOutline(c, layer, c.x, gy + (layer.yOffset || 0), c.z, yaw, 0);
          if (o) { o.delay = ((layer.delayStepMs || 0) * i) / 1000; o.age = 0; }
        }
        return;
      }
      const y = layer.render === 'line' && layer.attach === 'ground' ? gy + (layer.yOffset || 0.1) : (layer.attach === 'ground' || layer.render === 'ring' ? gy : c.y) + (layer.yOffset || 0);
      const o = spawnOutline(c, layer, _a.x, y, _a.z, c.yaw, 0);
      if (o && layer.render === 'line' && layer.attach !== 'ground') { o.x = c.x; o.z = c.z; }
      if (o && layer.render === 'line' && layer.attach === 'ground') { o.x = c.x + c.dx * o.len * 0.5; o.z = c.z + c.dz * o.len * 0.5; if (layer.sideOffset) { o.x += c.dz * layer.sideOffset; o.z += -c.dx * layer.sideOffset; } }
      return;
    }
    if (layer.projectileBody) return; // 由 shoot() 處理
    // 粒子
    let n = layer.burst || 0;
    if (layer.repeat && layer.phase !== 'hit') n = n * 1; // 重複由排程處理
    n = scaledCount(n, c.scale);
    if (c.lv4 && layer.phase === 'cast') n = Math.min(n + 3, Math.max(n, scaledCount(layer.maxParticles || n, 1)));
    n = Math.min(n, Math.max(0, (layer.maxParticles || n) - 0));
    for (let i = 0; i < n; i++) {
      let px = _a.x, py = _a.y + (layer.attach === 'ground' ? 0.15 : layer.attach === 'caster' ? 0.9 : 0), pz = _a.z;
      let dirO = null;
      if (layer.shape === 'ring') {
        const rr = layer.ringRadius ?? 1.5;
        const a = (i / Math.max(1, n)) * Math.PI * 2 + Math.random() * 0.6;
        px = c.x + Math.cos(a) * rr; pz = c.z + Math.sin(a) * rr; py = groundY(px, pz) + 0.15;
        dirO = { x: Math.cos(a) * 0.7, y: 0.7, z: Math.sin(a) * 0.7 };
      } else if (layer.shape === 'line') {
        const f = n > 1 ? i / (n - 1) : 0;
        const len = layer.lineLength || 10;
        px = c.x + c.dx * (0.8 + f * len) + (Math.random() - 0.5) * (layer.sideJitter || 0) * 2 * c.dz;
        pz = c.z + c.dz * (0.8 + f * len) - (Math.random() - 0.5) * (layer.sideJitter || 0) * 2 * c.dx;
        py = groundY(px, pz) + 0.3 + Math.random() * 0.8;
      }
      emitParticle(c, layer, px, py, pz, dirO);
    }
  }

  function playHitLayer(c, layer, hits, impact) {
    if (layer.projectileBody) return;
    if (layer.render === 'ring' || layer.render === 'arc') {
      // 同一個 cast 的重複命中環：重用同一個環（避免超過輪廓上限）
      let reuse = null;
      for (const o of outlinePool) if (o.alive && o.cast === c && o.layerRef === layer) { reuse = o; break; }
      const gy = groundY(impact.x, impact.z);
      if (reuse) {
        reuse.x = impact.x; reuse.z = impact.z; reuse.y = gy + (layer.yOffset || 0.12); reuse.age = 0;
        reuse.radius = Number.isFinite(impact.radius) ? impact.radius : layerRadius(c, layer);
        return;
      }
      const o = spawnOutline(c, layer, impact.x, gy + (layer.yOffset || 0.12), impact.z, c.yaw, 0);
      if (o) { o.layerRef = layer; if (Number.isFinite(impact.radius)) o.radius = impact.radius; }
      return;
    }
    if (layer.render !== 'cube' && layer.render !== 'sprite') return;
    const maxT = layer.maxTargets ?? 3;
    const list = hits && hits.length ? hits : [impact];
    const per = scaledCount(layer.burst || 0, c.scale);
    let layerSpawned = 0;
    const layerCap = Math.max(per, scaledCount(layer.maxParticles || per, c.scale));
    let shown = 0;
    for (let t = 0; t < list.length && shown < maxT; t++) {
      const h = list[t];
      shown++;
      for (let i = 0; i < per; i++) {
        if (layerSpawned >= layerCap) break;
        let dirO = null;
        if (layer.directionMode === 'away') {
          const ax = h.x - c.x, az = h.z - c.z, al = Math.hypot(ax, az);
          if (al > 0.05) dirO = { x: ax / al * 0.8, y: 0.55, z: az / al * 0.8 };
        }
        const before = c.spawned;
        emitParticle(c, layer, h.x, (Number.isFinite(h.y) ? h.y : groundY(h.x, h.z)) + 0.8, h.z, dirO);
        if (c.spawned > before) layerSpawned++;
      }
    }
  }

  // ---------- 對外 API ----------
  function defOf(key) { return defs[key] || null; }

  /** 左鍵揮出／發射。m 為伺服器 weapon_fx 事件（或同欄位物件）。回傳 cast id 或 0。 */
  function attack(m, opts = {}) {
    const prefix = prefixOf(m.weaponKey); if (!prefix) return 0;
    const def = defOf(prefix + '_attack'); if (!def) return 0;
    const o = normOpts(m, opts);
    const scale = castScale(o);
    const isCannon = prefix === 'cannon';
    if (scale <= 0 && !(isCannon)) { stats.deniedLevel++; return 0; }
    const c = newCast(def, o, scale);
    c.range = Number.isFinite(m.range) ? m.range : c.range;
    for (const layer of def.layers) {
      if (layer.phase === 'cast' && scale > 0) schedule(c, () => playCastLayer(c, layer), layer.delayMs || 0);
    }
    if (isCannon) {
      const shellLayer = def.layers.find((l) => l.projectileBody);
      const trailLayer = def.layers.find((l) => l.phase === 'travel' && !l.projectileBody);
      const flight = Number.isFinite(m.flight) ? m.flight : 0.4;
      const from = { x: c.x + c.dx * 0.9, y: c.y + 1.2, z: c.z + c.dz * 0.9 };
      const to = { x: Number.isFinite(m.tx) ? m.tx : c.tx, y: groundY(c.tx, c.tz) + 0.4, z: Number.isFinite(m.tz) ? m.tz : c.tz };
      const tn = trailLayer && scale > 0 ? scaledCount(trailLayer.maxParticles || 2, scale) : 0;
      spawnShell(c, shellLayer || {}, from, to, flight, trailLayer && tn > 0 ? { layer: trailLayer, count: tn, cast: c } : null);
    }
    // 左鍵命中：近戰用 weapon_fx.hits；手砲由 impact() 處理
    if (!isCannon && Array.isArray(m.hits) && m.hits.length) hit({ ...m, hits: m.hits }, { ...opts, source: 'attack', castRef: c });
    return c.id;
  }

  /** 命中。kind: 'attack' | 'skill' | 'ult'。hits: [{x,y,z}]，impact: {x,z,radius} */
  function hit(m, opts = {}) {
    const prefix = prefixOf(m.weaponKey || opts.weaponKey); if (!prefix) return 0;
    const source = opts.source || 'attack';
    const key = prefix + (source === 'attack' ? '_hit' : source === 'skill' ? '_skill' : '_ult');
    const def = defOf(key); if (!def) return 0;
    let c = opts.castRef || null;
    if (!c && opts.castId) c = casts.find((q) => q.alive && q.id === opts.castId) || null;
    if (!c && source !== 'attack') c = findRecentCast(prefix, m.ownerId ?? m.id, source === 'skill' ? '_skill' : '_ult');
    const o = normOpts({ ...m, x: m.x ?? c?.x, y: m.y ?? c?.y, z: m.z ?? c?.z }, opts);
    if (!c) {
      const scale = castScale(o);
      if (scale <= 0) { stats.deniedLevel++; return 0; }
      c = newCast(def, o, scale);
      // 命中專用 cast 借用命中組的上限
      c.def = def;
    }
    if (source === 'attack' && !c.hitBudgetAdded && c.def.key.endsWith('_attack')) {
      c.hitBudgetAdded = true;
      c.budget = c.def.maxParticles + (def.maxParticles || 0);
    }
    const hits = Array.isArray(m.hits) ? m.hits : [];
    const impact = { x: Number.isFinite(m.x) && prefix === 'cannon' && source !== 'ult' ? m.x : (hits[0] ? hits[0].x : o.x), z: 0, radius: m.radius };
    if (prefix === 'cannon') { impact.x = Number.isFinite(m.x) ? m.x : c.tx; impact.z = Number.isFinite(m.z) ? m.z : c.tz; }
    else { impact.z = hits[0] ? hits[0].z : o.z; }
    if (c.scale <= 0 && level !== 'off') return c.id;
    const layers = def.layers.filter((l) => l.phase === 'hit');
    if (prefix === 'cannon' && source === 'skill') {
      // 三連砲：每次 impact 算一發
      c.shotIdx = (c.shotIdx || 0);
      const idx = Number.isFinite(opts.shotIndex) ? opts.shotIndex : c.shotIdx;
      c.shotIdx = idx + 1;
      for (const l of layers) playHitLayer(c, l, hits.length ? hits : [{ x: impact.x, y: groundY(impact.x, impact.z), z: impact.z }], impact);
      if (c.enhanced && idx === 2) startLinger(c, def, impact.x, impact.z, Number.isFinite(m.radius) ? m.radius * 0.85 : 3.0, 3.0, true);
      return c.id;
    }
    if (prefix === 'cannon' && source === 'attack') {
      for (const l of layers) playHitLayer(c, l, [{ x: impact.x, y: groundY(impact.x, impact.z), z: impact.z }], impact);
      return c.id;
    }
    if (!hits.length) return c.id;
    for (const l of layers) playHitLayer(c, l, hits, impact);
    return c.id;
  }

  function findRecentCast(prefix, owner, suffix) {
    let best = null;
    for (const q of casts) if (q.alive && q.def && q.owner === owner && q.def.key === prefix + suffix) if (!best || q.id > best.id) best = q;
    return best;
  }

  /** 右鍵或 Q。m 為 weapon_skill_fx 事件。 */
  function skill(m, opts = {}) {
    const prefix = prefixOf(m.weaponKey); if (!prefix) return 0;
    const ult = m.kind === 'ultimate';
    const def = defOf(prefix + (ult ? '_ult' : '_skill')); if (!def) return 0;
    const o = normOpts(m, opts);
    const scale = castScale(o);
    const c = newCast(def, o, scale);
    c.radius = Number.isFinite(m.radius) ? m.radius : 0;
    c.enhanced = !!m.enhanced;
    if (scale <= 0 && level !== 'off') { stats.deniedLevel++; }
    for (const layer of def.layers) {
      if (layer.phase === 'hit' || layer.projectileBody) continue;
      if (layer.phase === 'travel') continue;
      if (layer.phase === 'linger') continue;
      if (layer.when && layer.when.enhanced && !c.enhanced) continue;
      if (scale <= 0 && !(level === 'off' && layer.essential)) continue;
      if (layer.render === 'cube' && scale <= 0) continue;
      const reps = layer.repeat || 1;
      for (let r = 0; r < reps; r++) {
        if (layer.phase === 'cast' || layer.phase === 'linger') {
          if (layer.render === 'cube' || layer.render === 'sprite' || r === 0 || layer.render === 'line') {
            if (r > 0 && layer.render !== 'cube') continue;
            schedule(c, () => playCastLayer(c, layer), (layer.delayMs || 0) + r * (layer.repeatIntervalMs || 0));
          }
        }
      }
    }
    // 手砲右鍵：3 顆砲彈
    if (prefix === 'cannon' && !ult) {
      const shellLayer = def.layers.find((l) => l.projectileBody) || {};
      const trailLayer = def.layers.find((l) => l.phase === 'travel' && !l.projectileBody);
      const shots = m.shots || 3;
      const dist = Math.hypot(c.tx - c.x, c.tz - c.z) || 8;
      for (let i = 0; i < shots; i++) {
        const ang = (i - 1) * 0.08;
        const dx = c.dx * Math.cos(ang) - c.dz * Math.sin(ang), dz = c.dx * Math.sin(ang) + c.dz * Math.cos(ang);
        const flight = 0.06 + i * 0.14 + dist / 34;
        schedule(c, () => {
          const from = { x: c.x + dx * 0.9, y: c.y + 1.2, z: c.z + dz * 0.9 };
          const to = { x: c.x + dx * dist, y: groundY(c.x + dx * dist, c.z + dz * dist) + 0.4, z: c.z + dz * dist };
          const tn = trailLayer && scale > 0 ? scaledCount(trailLayer.burst || 1, scale) : 0;
          // 砲彈飛行時間：從發射到命中
          spawnShell(c, shellLayer, from, to, Math.max(0.05, flight - i * 0.14), trailLayer && tn > 0 ? { layer: trailLayer, count: tn } : null);
        }, i * 140);
      }
    }
    if (prefix === 'cannon' && ult) {
      const shellLayer = def.layers.find((l) => l.projectileBody) || {};
      for (let i = 0; i < 5; i++) {
        schedule(c, () => {
          // 五個落點分散在目標前方與兩側，避免火砲靠近鏡頭而遮住畫面。
          const spread = Math.min(c.radius || 6.5, 6.5) * 0.35;
          const side = i === 0 ? 0 : (i % 2 === 1 ? -1 : 1) * (i <= 2 ? 1 : 0.65);
          const forward = i === 0 ? 0 : (i <= 2 ? 0.25 : 0.95);
          const tx = c.tx + (c.dz * side + c.dx * forward) * spread;
          const tz = c.tz + (-c.dx * side + c.dz * forward) * spread;
          const gy = groundY(tx, tz);
          spawnShell(c, shellLayer, { x: tx + 1.2, y: gy + (shellLayer.fallFrom || 14), z: tz - 0.8, fall: true }, { x: tx, y: gy + 0.3, z: tz }, (shellLayer.fallMs || 260) / 1000, null);
          schedule(c, () => {
            const boom = def.layers.filter((l) => l.phase === 'hit');
            for (const l of boom) playHitLayer(c, l, [{ x: tx, y: gy, z: tz }], { x: tx, z: tz, radius: 2.2 });
          }, shellLayer.fallMs || 260);
        }, i * (shellLayer.repeatIntervalMs || 120));
      }
      const lingerLayers = def.layers.filter((l) => l.phase === 'linger');
      schedule(c, () => { for (const l of lingerLayers) startLingerLayer(c, l, c.tx, c.tz, c.radius || 6.5, 4.9); /* 與伺服器 5.5 秒火海同時結束 */ }, 600);
    }
    // 近戰技能命中
    if (prefix !== 'cannon' && Array.isArray(m.hits) && m.hits.length) {
      hit({ ...m, weaponKey: m.weaponKey }, { ...opts, source: ult ? 'ult' : 'skill', castRef: c });
    }
    if (ult && o.local && level === 'full' && def.shake && options.onShake) {
      options.onShake(Math.min(0.06, def.shake.amplitude || 0.05), Math.min(0.15, (def.shake.durationMs || 140) / 1000));
    }
    return c.id;
  }

  function startLinger(c, def, x, z, r, dur) {
    for (const l of def.layers) if (l.phase === 'linger') startLingerLayer(c, l, x, z, r, dur);
  }
  function startLingerLayer(c, layer, x, z, r, dur) {
    if (layer.render === 'ring') {
      if (level === 'off' && !layer.essential) return;
      const gy = groundY(x, z);
      const o = spawnOutline(c, { ...layer, radiusFrom: null, radius: r }, x, gy + (layer.yOffset || 0.1), z, 0, 0);
      if (o) { o.e0 = 1; o.e1 = 1; o.life = Math.min(dur, (layer.lifetimeMs?.[0] || dur * 1000) / 1000); }
      return;
    }
    if (c.scale <= 0) return;
    const maxTotal = scaledCount(layer.maxParticles || 4, c.scale);
    const conc = Math.max(1, scaledCount(layer.concurrentMax || 4, c.scale));
    c.linger = c.linger || [];
    c.linger.push({ layer, x, z, r: r * (layer.ringRadiusScale || 0.75), left: dur, acc: 0, emitted: 0, maxTotal, conc, aliveN: 0 });
  }

  function prefixOf(wk) {
    if (wk === 'wooden_stick') return 'stick';
    if (wk === 'dragon_sword') return 'sword';
    if (wk === 'demon_cannon') return 'cannon';
    return null;
  }
  function normOpts(m, opts) {
    return {
      x: m.x || 0, y: m.y, z: m.z || 0, dir: m.dir, tx: m.tx, tz: m.tz, radius: m.radius, range: m.range,
      owner: m.id ?? m.ownerId ?? null, local: !!opts.local, viewer: opts.viewer || null,
      enhanced: !!m.enhanced, charged: !!m.charged, lv4Proc: !!m.lv4Proc,
    };
  }

  // ---------- 更新 ----------
  function update(dt, camera) {
    const t0 = (typeof performance !== 'undefined' ? performance.now() : 0);
    if (!(dt > 0)) dt = 0.016;
    dt = Math.min(dt, 0.1);
    // cast 排程
    for (const c of casts) {
      if (!c.alive) continue;
      c.age += dt;
      for (let i = 0; i < c.pendingN; i++) {
        const s = c.pending[i];
        if (!s.fn) continue;
        s.t -= dt;
        if (s.t <= 0) { const fn = s.fn; s.fn = null; fn(); }
      }
      if (c.linger) {
        for (const g of c.linger) {
          if (g.left <= 0) continue;
          g.left -= dt;
          g.acc += dt;
          const interval = 1 / Math.max(0.1, g.layer.emitRate || 2);
          while (g.acc >= interval && g.left > 0) {
            g.acc -= interval;
            if (g.emitted >= g.maxTotal) break;
            // 同時存在上限：計算此 linger 仍活著的粒子
            let live = 0;
            for (const p of pool) if (p.alive && p.linger === g) live++;
            if (live >= g.conc) continue;
            const a = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * g.r;
            const px = g.x + Math.cos(a) * rr, pz = g.z + Math.sin(a) * rr;
            const before = c.spawned;
            // linger 粒子不受 cast 上限以外的限制；但仍計入
            const saveCap = c.def.maxParticles;
            emitParticle(c, g.layer, px, groundY(px, pz) + 0.2, pz, { x: 0, y: 1, z: 0 });
            if (c.spawned > before) { g.emitted++; pool.forEach; const p = lastBorn(c); if (p) p.linger = g; }
          }
        }
      }
      // 結束判斷
      let pending = false;
      for (let i = 0; i < c.pendingN; i++) if (c.pending[i].fn) { pending = true; break; }
      let lingerActive = false;
      if (c.linger) for (const g of c.linger) if (g.left > 0) lingerActive = true;
      let anyAlive = false;
      for (const p of pool) if (p.alive && p.cast === c) { anyAlive = true; break; }
      if (!anyAlive) for (const o of outlinePool) if (o.alive && o.cast === c) { anyAlive = true; break; }
      if (!anyAlive) for (const s of shellPool) if (s.alive && s.cast === c) { anyAlive = true; break; }
      if (!pending && !lingerActive && !anyAlive && c.age > 0.2) {
        const k = c.def.key;
        const rec = stats.maxCastSpawned[k] || (stats.maxCastSpawned[k] = { maxSpawned: 0, maxPeak: 0, maxOutlines: 0, n: 0 });
        rec.maxSpawned = Math.max(rec.maxSpawned, c.spawned); rec.maxPeak = Math.max(rec.maxPeak, c.peak); rec.maxOutlines = Math.max(rec.maxOutlines, c.peakOutlines); rec.n++;
        if (c.linger) c.linger.length = 0;
        endCast(c);
      }
    }
    // 砲彈
    let ns = 0;
    for (const s of shellPool) {
      if (!s.alive) continue;
      s.t += dt;
      if (s.trail && s.trail.count > 0) {
        s.trailLeft -= dt;
        if (s.trailLeft <= 0 && s.trail.emitted === undefined) s.trail.emitted = 0;
        if (s.trailLeft <= 0) {
          s.trailLeft = s.trailEvery;
          if ((s.emitted || 0) < s.trail.count && s.cast) {
            const k = Math.min(1, s.t / s.dur);
            const px = s.sx + (s.tx - s.sx) * k, py = s.sy + (s.ty - s.sy) * k, pz = s.sz + (s.tz - s.sz) * k;
            const before = s.cast.spawned;
            emitParticle(s.cast, s.trail.layer, px, py, pz, { x: 0, y: 1, z: 0 });
            if (s.cast.spawned > before) s.emitted = (s.emitted || 0) + 1;
          }
        }
      }
      if (s.t >= s.dur) { s.alive = false; continue; }
      ns++;
    }
    if (ns > stats.peakShells) stats.peakShells = ns;
    // 粒子
    let alive = 0;
    for (const p of pool) {
      if (!p.alive) continue;
      p.age += dt;
      if (p.age >= p.life) { releaseParticle(p); continue; }
      const dr = Math.max(0, 1 - p.drag * dt);
      p.vx *= dr; p.vz *= dr;
      p.vy -= p.grav * dt;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.y < p.floor) {
        p.y = p.floor;
        if (p.bounce > 0 && p.vy < -0.8) { p.vy = -p.vy * p.bounce; p.vx *= 0.6; p.vz *= 0.6; }
        else { p.vy = 0; p.vx *= 0.5; p.vz *= 0.5; }
      }
      p.rx += p.spin * dt; p.rz += p.spin * 0.7 * dt;
      alive++;
    }
    if (alive > stats.peakAlive) stats.peakAlive = alive;
    // 輪廓
    let no = 0;
    for (const o of outlinePool) {
      if (!o.alive) continue;
      if (o.delay > 0) { o.delay -= dt; continue; }
      o.age += dt;
      if (o.age >= o.life) { o.alive = false; if (o.cast) o.cast.outlines--; continue; }
      no++;
    }
    for (const c of casts) if (c.alive) {
      let cnt = 0;
      for (const o of outlinePool) if (o.alive && o.cast === c && o.delay <= 0) cnt++;
      if (cnt > c.peakOutlines) c.peakOutlines = cnt;
    }
    if (no > stats.peakOutlines) stats.peakOutlines = no;
    writeBuffers();
    const t1 = (typeof performance !== 'undefined' ? performance.now() : 0);
    const ms = t1 - t0;
    stats.updateMsSum += ms; stats.updateFrames++;
    if (ms > stats.updateMsMax) stats.updateMsMax = ms;
  }
  function lastBorn(c) {
    let best = null;
    for (const p of pool) if (p.alive && p.cast === c && (!best || p.born >= best.born) && !p.linger) best = p;
    return best;
  }

  const renderMeshes = [particlesN, particlesA, outlines, shells];
  const previousCounts = [0, 0, 0, 0];
  const _zero = new THREE.Matrix4().makeScale(0, 0, 0);
  function writeBuffers() {
    let nN = 0, nA = 0;
    const opN = cubeGeoN.getAttribute('iOpacity'), opA = cubeGeoA.getAttribute('iOpacity');
    for (const p of pool) {
      if (!p.alive) continue;
      const k = p.age / p.life;
      let sc;
      if (p.motion === 'grow') sc = 0.6 + 0.8 * k;
      else sc = k < 0.25 ? 0.7 + 0.3 * (k / 0.25) : Math.max(0.05, 1 - (k - 0.25) / 0.75);
      const fade = p.motion === 'grow' ? 1 - k : 1;
      _p.set(p.x, p.y, p.z);
      if (p.stretch > 1) {
        _e.set(0, Math.atan2(p.vx, p.vz), 0);
        _q.setFromEuler(_e);
        _s.set(p.size * sc, p.size * sc, p.size * sc * p.stretch);
      } else {
        _e.set(p.rx, p.ry, p.rz);
        _q.setFromEuler(_e);
        _s.set(p.size * sc, p.size * sc, p.size * sc);
      }
      _m.compose(_p, _q, _s);
      const mesh = p.add ? particlesA : particlesN;
      const idx = p.add ? nA++ : nN++;
      mesh.setMatrixAt(idx, _m);
      _c.setRGB(p.r, p.g, p.b);
      mesh.setColorAt(idx, _c);
      (p.add ? opA : opN).setX(idx, (p.o0 + (p.o1 - p.o0) * k) * (p.motion === 'grow' ? fade : 1));
    }
    particlesN.count = nN; particlesA.count = nA;
    particlesN.instanceMatrix.needsUpdate = true; particlesA.instanceMatrix.needsUpdate = true;
    if (particlesN.instanceColor) particlesN.instanceColor.needsUpdate = true;
    if (particlesA.instanceColor) particlesA.instanceColor.needsUpdate = true;
    opN.needsUpdate = true; opA.needsUpdate = true;

    let nO = 0;
    const oc = outlineGeo.getAttribute('iColor'), oo = outlineGeo.getAttribute('iOpacity'), os = outlineGeo.getAttribute('iShape');
    for (const o of outlinePool) {
      if (!o.alive || o.delay > 0) continue;
      const k = Math.min(1, o.age / o.life);
      let cx = o.x, cz = o.z;
      if (o.travel && o.cast) {
        const tk = Math.min(1, o.age / (o.travelMs / 1000));
        const d = o.travel[0] + (o.travel[1] - o.travel[0]) * tk;
        cx = o.cast.x + o.cast.dx * d; cz = o.cast.z + o.cast.dz * d;
      }
      // 平面繞 X 轉 -90° 後，貼圖的 +Y 會指向本地 -Z，所以弧形要再轉 180° 才會朝攻擊方向
      let yaw = o.yaw + (o.kind === 1 ? Math.PI : 0) + o.spinTurns * k * Math.PI * 2;
      if (o.sweep) yaw += -o.sweep * 0.5 + o.sweep * k;
      if (o.kind === 2) {
        // line：平面放平，長度沿 +Z
        let len = o.len;
        if (o.travelOut && o.cast) {
          const tk = Math.min(1, o.age / o.life);
          const d = o.travelOut[0] + (o.travelOut[1] - o.travelOut[0]) * tk;
          cx = o.cast.x + Math.sin(o.yaw) * d; cz = o.cast.z + Math.cos(o.yaw) * d;
        }
        _e.set(-Math.PI / 2, yaw, 0, 'YXZ');
        _q.setFromEuler(_e);
        _s.set(o.width, len, 1);
        if (o.travelOut) { /* 劍氣：中心在 d，沿方向 */ }
        else if (o.side !== undefined && o.cast && !o.travelOut) { /* 已在 spawn 時定位 */ }
      } else {
        const r = o.radius * (o.e0 + (o.e1 - o.e0) * k);
        _e.set(-Math.PI / 2 + o.tilt, yaw, 0, 'YXZ');
        _q.setFromEuler(_e);
        _s.set(r * 2, r * 2, 1);
      }
      _p.set(cx, o.y, cz);
      _m.compose(_p, _q, _s);
      outlines.setMatrixAt(nO, _m);
      oc.setXYZ(nO, o.r, o.g, o.b);
      oo.setX(nO, o.o0 + (o.o1 - o.o0) * k);
      os.setXYZ(nO, o.kind, o.kind === 2 ? 0 : o.inner, o.angle);
      nO++;
    }
    outlines.count = nO;
    outlines.instanceMatrix.needsUpdate = true; oc.needsUpdate = true; oo.needsUpdate = true; os.needsUpdate = true;

    let nS = 0;
    for (const s of shellPool) {
      if (!s.alive) continue;
      const k = Math.min(1, s.t / s.dur);
      _p.set(s.sx + (s.tx - s.sx) * k, s.sy + (s.ty - s.sy) * k + (s.fall ? 0 : Math.sin(k * Math.PI) * 0.3), s.sz + (s.tz - s.sz) * k);
      _e.set(s.fall ? 0 : 0, Math.atan2(s.tx - s.sx, s.tz - s.sz), s.t * 6);
      _q.setFromEuler(_e);
      _s.set(s.size, s.size * (s.fall ? 1.65 : 1), s.size * (s.fall ? 1 : 1.25));
      _m.compose(_p, _q, _s);
      shells.setMatrixAt(nS, _m);
      _c.setRGB(s.r, s.g, s.b); shells.setColorAt(nS, _c);
      nS++;
    }
    shells.count = nS;
    shells.instanceMatrix.needsUpdate = true;
    if (shells.instanceColor) shells.instanceColor.needsUpdate = true;
    // 清除上一幀使用過、這一幀已回收的實例。
    for (let i = 0; i < renderMeshes.length; i++) {
      const mesh = renderMeshes[i];
      for (let j = mesh.count; j < previousCounts[i]; j++) mesh.setMatrixAt(j, _zero);
      previousCounts[i] = mesh.count;
    }
    let dc = 0;
    if (nN) dc++; if (nA) dc++; if (nO) dc++; if (nS) dc++;
    if (dc > stats.peakDrawCalls) stats.peakDrawCalls = dc;
  }

  function setLevel(lv) {
    level = ['full', 'reduced', 'off'].includes(lv) ? lv : 'full';
    if (level === 'off') {
      for (const p of pool) if (p.alive) releaseParticle(p);
      for (const o of outlinePool) if (o.alive && !o.essential) { o.alive = false; if (o.cast) o.cast.outlines--; }
    }
    return level;
  }
  function clear() {
    for (const p of pool) { p.alive = false; p.cast = null; p.linger = null; }
    for (const o of outlinePool) { o.alive = false; o.cast = null; }
    for (const s of shellPool) { s.alive = false; s.cast = null; }
    for (const c of casts) { c.alive = false; c.pendingN = 0; if (c.linger) c.linger.length = 0; }
    writeBuffers();
  }
  function getStats() {
    let alive = 0, add = 0;
    for (const p of pool) if (p.alive) { alive++; if (p.add) add++; }
    return {
      level, alive, outlines: aliveOutlines(), shells: shellPool.filter((s) => s.alive).length,
      activeCasts: casts.filter((c) => c.alive).length,
      drawCalls: (particlesN.count ? 1 : 0) + (particlesA.count ? 1 : 0) + (outlines.count ? 1 : 0) + (shells.count ? 1 : 0),
      geometries: 4, ...stats,
      updateMsAvg: stats.updateFrames ? stats.updateMsSum / stats.updateFrames : 0,
    };
  }
  function dispose() {
    clear();
    for (const m of [particlesN, particlesA, outlines, shells]) { scene.remove(m); m.dispose(); }
    cubeGeo.dispose(); cubeGeoN.dispose(); cubeGeoA.dispose(); outlineGeo.dispose();
    matNormal.dispose(); matAdd.dispose(); outlineMat.dispose();
  }

  return { attack, hit, skill, update, setLevel, getLevel: () => level, clear, getStats, dispose, meshes: { particlesN, particlesA, outlines, shells } };
}
