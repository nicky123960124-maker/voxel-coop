// 20261224c 共用輕量化「重裝軍事體素」攻擊特效引擎（第 1 批：mg 機槍塔 5 套）
// - 只依賴呼叫端傳入的 THREE；共用單位方塊幾何＋材質快取（絕不每發 new Geometry / new Material）
// - 物件池＋同屏上限（彈體 160／特效 240，超過淘汰最舊）；活躍彈體 > 80 自動減少碎塊
// - 淡出一律用「縮放收合」而非透明度，材質可 100% 共用
// - 純方塊體素風格：彈體、火光、煙霧、碎塊、方框波都由單位方塊組成

const MG_VFX_TYPES = ['mg']; // 本體（機槍塔）支援型別；對外統一清單見檔尾 VFX_SUPPORTED_TYPES
export const MAX_ACTIVE_PROJ = 160;
export const MAX_ACTIVE_FX = 240;
export const LOD_PROJ_THRESHOLD = 80;

// 預覽圖標註用（型態名稱＋彈體特色）
export const VFX_VARIANT_INFO = {
  mg: {
    '': { name: '初始｜機槍塔', feat: '尖頭金屬曳光彈＋細長曳光尾｜十字砲口火光＋側拋黃銅彈殼' },
    a: { name: 'A｜加特林', feat: '錯位多發極速火線彈雨束｜圓錐熱焰砲口噴火＋斜向跳彈火花' },
    b: { name: 'B｜抑制槍', feat: '青藍電磁抑制脈衝箭＋立體方框干擾波環｜命中展開電磁封鎖格' },
    c: { name: 'C｜戰鬥機', feat: '紅白彈頭＋尾翼雙發微型飛彈＋交錯煙尾柱｜橘紅爆破火球＋衝擊方環' },
    d: { name: 'D｜金幣槍', feat: '旋轉立體方塊金幣＋金磚彈體｜金色星芒砲口＋滿地彈跳金幣' },
  },
};

let THREE_REF = null;
let UNIT_BOX = null;
const MATS = new Map();

function ensureCore(THREE) {
  if (!UNIT_BOX) { THREE_REF = THREE; UNIT_BOX = new THREE.BoxGeometry(1, 1, 1); }
}
function mat(color, glow) {
  const key = (glow ? 'g' : 'l') + color;
  let m = MATS.get(key);
  if (!m) {
    m = glow ? new THREE_REF.MeshBasicMaterial({ color }) : new THREE_REF.MeshLambertMaterial({ color });
    MATS.set(key, m);
  }
  return m;
}

export function voxelVfxCacheStats() { return { geometries: UNIT_BOX ? 1 : 0, materials: MATS.size }; }

function createMgVfxSystem(THREE, scene) {
  ensureCore(THREE);
  const root = new THREE.Group(); root.name = 'voxelVfxRoot';
  scene.add(root);

  const meshPool = [];
  const groupPool = [];
  const projectiles = []; // 飛行中的彈體（oldest first）
  const effects = [];     // 火光／命中／碎塊／彈殼／尾跡
  const stats = { spawnedProj: 0, spawnedFx: 0, evictedProj: 0, evictedFx: 0, createdMeshes: 0, createdGroups: 0, lodHits: 0 };

  const _v = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3(), _f = new THREE.Vector3();
  const UP = new THREE.Vector3(0, 1, 0), ALT_UP = new THREE.Vector3(1, 0, 0);

  function acquireMesh(color, glow) {
    let m = meshPool.pop();
    if (!m) { m = new THREE.Mesh(UNIT_BOX, mat(color, glow)); m.castShadow = false; m.receiveShadow = false; stats.createdMeshes++; }
    m.material = mat(color, glow);
    m.visible = true;
    m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1);
    return m;
  }
  function releaseGroupMeshes(g) {
    for (let i = g.children.length - 1; i >= 0; i--) {
      const c = g.children[i];
      g.remove(c);
      if (c.isMesh) meshPool.push(c);
      else if (c.isGroup) { releaseGroupMeshes(c); groupPool.push(c); }
    }
  }
  function acquireGroup() {
    let g = groupPool.pop();
    if (!g) { g = new THREE.Group(); stats.createdGroups++; }
    g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.set(1, 1, 1); g.quaternion.identity();
    g.visible = true;
    return g;
  }
  // 在 group 裡放一個方塊
  function bx(g, color, sx, sy, sz, x = 0, y = 0, z = 0, glow = false, rz = 0, rx = 0, ry = 0) {
    const m = acquireMesh(color, glow);
    m.scale.set(sx, sy, sz); m.position.set(x, y, z);
    if (rz || rx || ry) m.rotation.set(rx, ry, rz);
    g.add(m);
    return m;
  }
  // 垂直於 +Z 的立體方框（4 條邊）
  function frameZ(g, color, size, thick, z = 0, glow = true) {
    const h = size / 2;
    bx(g, color, size + thick, thick, thick, 0, h, z, glow);
    bx(g, color, size + thick, thick, thick, 0, -h, z, glow);
    bx(g, color, thick, size + thick, thick, h, 0, z, glow);
    bx(g, color, thick, size + thick, thick, -h, 0, z, glow);
  }
  // 平貼地面（XZ）的方框
  function frameGround(g, color, size, thick, hgt = 0.08, glow = true) {
    const h = size / 2;
    bx(g, color, size + thick, hgt, thick, 0, 0, h, glow);
    bx(g, color, size + thick, hgt, thick, 0, 0, -h, glow);
    bx(g, color, thick, hgt, size + thick, h, 0, 0, glow);
    bx(g, color, thick, hgt, size + thick, -h, 0, 0, glow);
  }

  // ---------- 物件管理 ----------
  function killFx(i) {
    const e = effects[i];
    root.remove(e.g);
    releaseGroupMeshes(e.g);
    groupPool.push(e.g);
    effects.splice(i, 1);
  }
  function killProj(i) {
    const p = projectiles[i];
    root.remove(p.g);
    releaseGroupMeshes(p.g);
    groupPool.push(p.g);
    projectiles.splice(i, 1);
  }
  function addFx(e) {
    while (effects.length >= MAX_ACTIVE_FX) { killFx(0); stats.evictedFx++; }
    root.add(e.g);
    effects.push(e);
    stats.spawnedFx++;
    return e;
  }
  function addProj(p) {
    while (projectiles.length >= MAX_ACTIVE_PROJ) { killProj(0); stats.evictedProj++; }
    root.add(p.g);
    projectiles.push(p);
    stats.spawnedProj++;
    return p;
  }
  const lod = () => { const l = projectiles.length > LOD_PROJ_THRESHOLD; if (l) stats.lodHits++; return l; };
  const rnd = (a, b) => a + Math.random() * (b - a);

  // 讓 group 的 +Z 朝向 dir，並回傳 right/up 供側向偏移
  function orientZ(g, dir) {
    _f.copy(dir).normalize();
    const upRef = Math.abs(_f.y) > 0.95 ? ALT_UP : UP;
    _r.crossVectors(upRef, _f).normalize();
    _u.crossVectors(_f, _r).normalize();
    _m.makeBasis(_r, _u, _f);
    g.quaternion.setFromRotationMatrix(_m);
  }
  const _m = new THREE.Matrix4();


  // ================= 20261224e 世界空間動態尾跡粒子發射器 =================
  // 粒子直接加入世界 FX 池（不綁在子彈上），受總量上限與高彈幕自動降頻保護
  const TRAIL_STYLES = {
    smoke:  { colors: [0x4b5563, 0x374151, 0x6b7280, 0x1f2937], size: 0.30, life: 0.62, back: 0.35, vy: 0.55, grow: 1.55, spark: [0xfb923c, 0xf97316], sparkChance: 0.16 },
    smokeW: { colors: [0xe2e8f0, 0xcbd5e1, 0xf1f5f9, 0x94a3b8], size: 0.24, life: 0.55, back: 0.3, vy: 0.45, grow: 1.5, spark: [0xfb923c], sparkChance: 0.08 },
    tracer: { colors: [0xfde047, 0xfbbf24, 0xfb923c], size: 0.075, life: 0.16, back: 0.1, vy: 0.05, grow: 1.0, glow: true, stretch: 2.6 },
    flameMg:{ colors: [0xfef08a, 0xfb923c, 0xf97316], size: 0.08, life: 0.18, back: 0.1, vy: 0.1, grow: 1.05, glow: true, stretch: 2.2 },
    gold:   { colors: [0xfde047, 0xfacc15, 0xfef9c3], size: 0.08, life: 0.2, back: 0.1, vy: 0.08, grow: 1.05, glow: true },
    sniper: { colors: [0xffffff, 0xfef3c7, 0xfde047, 0xfca5a5], size: 0.07, life: 0.26, back: 0.05, vy: 0.12, grow: 1.1, glow: true },
    fire:   { colors: [0xfb923c, 0xf97316, 0xef4444, 0x292524], size: 0.17, life: 0.42, back: 0.2, vy: 0.7, grow: 1.35, glow: true },
    oil:    { colors: [0x6b4423, 0x4a2f17, 0x57391a], size: 0.13, life: 0.4, back: 0.15, vy: -0.9, grow: 1.1 },
    acid:   { colors: [0x84cc16, 0xa3e635, 0x7c3aed], size: 0.16, life: 0.45, back: 0.2, vy: -0.5, grow: 1.25, glow: true },
    ice:    { colors: [0xffffff, 0xe0f2fe, 0xbae6fd, 0x7dd3fc], size: 0.13, life: 0.5, back: 0.15, vy: -0.45, grow: 1.25, glow: true },
    iceDark:{ colors: [0xc026d3, 0x581c87, 0xf0abfc, 0xe0f2fe], size: 0.13, life: 0.5, back: 0.15, vy: -0.3, grow: 1.25, glow: true },
    charm:  { colors: [0xf9a8d4, 0xf472b6, 0xe879f9, 0xf5d0fe], size: 0.12, life: 0.55, back: 0.1, vy: 0.35, grow: 1.2, glow: true },
    ghost:  { colors: [0x34d399, 0x10b981, 0x3b0764, 0x6ee7b7], size: 0.15, life: 0.5, back: 0.1, vy: 0.45, grow: 1.3, glow: true },
    tesla:  { colors: [0xe879f9, 0xc084fc, 0xffffff, 0x9333ea], size: 0.11, life: 0.3, back: 0.1, vy: 0.1, grow: 1.1, glow: true },
  };
  let trailBudgetFrame = 0;
  function trailLoadFactor() {
    // 高彈幕自動降頻：彈體或特效越多，尾跡發射間隔越大
    const lp = projectiles.length, lf = effects.length;
    let f = 1;
    if (lp > LOD_PROJ_THRESHOLD) f *= 1.8;
    if (lp > LOD_PROJ_THRESHOLD * 1.6) f *= 1.6;
    if (lf > MAX_ACTIVE_FX * 0.6) f *= 1.6;
    if (lf > MAX_ACTIVE_FX * 0.85) f *= 2.2;
    return f;
  }
  function spawnTrailParticle(x, y, z, style, dir, vs) {
    if (effects.length >= MAX_ACTIVE_FX - 4) return; // 接近上限時不再生成尾跡，保留命中特效空間
    const st = TRAIL_STYLES[style] || TRAIL_STYLES.smoke;
    const spark = st.spark && Math.random() < st.sparkChance;
    const cols = spark ? st.spark : st.colors;
    const c = cols[Math.floor(Math.random() * cols.length)];
    const g = acquireGroup();
    const s = st.size * (spark ? 0.45 : 1) * rnd(0.8, 1.2);
    bx(g, c, s, s, s, 0, 0, 0, !!st.glow || spark);
    g.position.set(x + rnd(-0.06, 0.06), y + rnd(-0.05, 0.05), z + rnd(-0.06, 0.06));
    g.rotation.set(rnd(0, 3), rnd(0, 3), rnd(0, 3));
    if (st.stretch && dir) orientZ(g, dir);
    const back = st.back;
    addFx({ g, t: 0, life: st.life * rnd(0.85, 1.15), kind: 'trail', vs: vs || 1, grow: spark ? 1.1 : st.grow, stretch: st.stretch || 0,
      vx: (dir ? -dir.x * back : 0) + rnd(-0.15, 0.15), vy: (spark ? 0.9 : st.vy) + rnd(-0.12, 0.12), vz: (dir ? -dir.z * back : 0) + rnd(-0.15, 0.15),
      rx: rnd(-3, 3), ry: rnd(-3, 3), rz: rnd(-2, 2) });
  }
  // 每幀呼叫：子彈移動超過固定距離就在「子彈尾部的世界座標」留下粒子
  function emitTrailFor(p, style, step, tailOff, vs, extra) {
    if (!style) return;
    const pos = p.g.position;
    if (!p._trailLast) { p._trailLast = pos.clone(); p._trailAcc = step * 0.5; return; }
    const dx = pos.x - p._trailLast.x, dy = pos.y - p._trailLast.y, dz = pos.z - p._trailLast.z;
    const moved = Math.hypot(dx, dy, dz);
    p._trailLast.copy(pos);
    if (!(moved > 0)) return;
    p._trailAcc += moved;
    const st2 = step * trailLoadFactor() * (extra || 1);
    let guard = 0;
    const dir = p.dir || null;
    while (p._trailAcc >= st2 && guard++ < 4) {
      p._trailAcc -= st2;
      const back = tailOff || 0.3;
      spawnTrailParticle(pos.x - (dir ? dir.x * back : 0), pos.y - (dir ? dir.y * back : 0) - (p.trailDown || 0), pos.z - (dir ? dir.z * back : 0), style, dir, vs);
    }
    if (guard >= 4) p._trailAcc = 0;
  }

  // ---------- 通用特效 ----------
  // 碎塊爆散：每個碎塊是一個小方塊 fx
  function debris(pos, colors, n, power, size, life, opts = {}) {
    if (lod()) n = Math.max(2, Math.ceil(n * 0.45));
    const grav = opts.gravity ?? 9;
    for (let i = 0; i < n; i++) {
      const g = acquireGroup();
      const c = colors[i % colors.length];
      const s = size * rnd(0.7, 1.25);
      bx(g, c, s, s * (opts.flat ? 0.35 : 1), s, 0, 0, 0, !!opts.glow);
      g.position.copy(pos);
      const a = Math.random() * Math.PI * 2, up = rnd(0.25, 1.0);
      const sp = power * rnd(0.55, 1.1);
      addFx({ g, t: 0, life: life * rnd(0.75, 1.15), kind: 'debris', frozen: !!opts.frozen,
        vx: Math.cos(a) * sp * (opts.dirX ?? 1) + (opts.biasX || 0), vy: up * sp * (opts.upMul ?? 1) + (opts.biasY || 0), vz: Math.sin(a) * sp * (opts.dirZ ?? 1) + (opts.biasZ || 0),
        grav, floor: opts.floor, bounce: opts.bounce || 0, rx: rnd(-9, 9), ry: rnd(-9, 9), s0: 1, spin: opts.spin });
    }
  }
  // 擴散方框（地面）
  function groundFrame(pos, color, from, to, life, thick = 0.1, delay = 0, frozen = false) {
    const g = acquireGroup(); frameGround(g, color, 1, thick / Math.max(0.2, from), 0.08, true);
    g.position.set(pos.x, pos.y, pos.z); g.scale.set(from, 1, from);
    addFx({ g, t: -delay, life, kind: 'gframe', from, to, frozen });
  }
  // 垂直面向（任意朝向）擴散方框
  function pulseFrame(pos, dir, color, from, to, life, thick = 0.08, frozen = false) {
    const g = acquireGroup(); frameZ(g, color, 1, thick / Math.max(0.2, from), 0, true);
    g.position.copy(pos); orientZ(g, dir); g.scale.set(from, from, 1);
    addFx({ g, t: 0, life, kind: 'pframe', from, to, frozen });
  }

  // ================= 機槍塔 5 套 =================
  const MG = {
    // ---- 初始：標準重裝曳光彈 ----
    '': {
      scale: 1.35, speed: 46, minT: 0.07, maxT: 0.2, trail: 'tracer', trailStep: 0.42, tailOff: 0.35,
      build(g) {
        bx(g, 0x6b7280, 0.17, 0.17, 0.34, 0, 0, -0.05);            // 金屬彈身
        bx(g, 0xd1a44a, 0.19, 0.19, 0.05, 0, 0, -0.2);             // 黃銅彈底
        bx(g, 0xfde047, 0.13, 0.13, 0.14, 0, 0, 0.18, true);       // 尖頭（第一階）
        bx(g, 0xfef9c3, 0.08, 0.08, 0.1, 0, 0, 0.29, true);        // 尖頭（第二階）
        bx(g, 0xfbbf24, 0.08, 0.08, 0.14, 0, 0, -0.27, true);      // 尾端曳光核心（長尾改為世界空間動態曳光殘影）
      },
      muzzle(from, dir, right, frozen) {
        const g = acquireGroup(); g.position.copy(from); orientZ(g, dir);
        bx(g, 0xfff7cc, 0.1, 0.62, 0.1, 0, 0, 0.12, true);          // 十字縱
        bx(g, 0xfbbf24, 0.62, 0.1, 0.1, 0, 0, 0.12, true);          // 十字橫
        bx(g, 0xf97316, 0.26, 0.26, 0.26, 0, 0, 0.1, true, Math.PI / 4); // 斜十字
        bx(g, 0xfef08a, 0.12, 0.12, 0.3, 0, 0, 0.3, true);
        addFx({ g, t: 0, life: 0.09, kind: 'flash', frozen, s0: 1, grow: 0.4 });
        // 側邊彈出黃銅彈殼
        const c = acquireGroup(); c.position.copy(from).addScaledVector(right, -0.12).addScaledVector(dir, -0.25);
        bx(c, 0xf0b93a, 0.11, 0.11, 0.26, 0, 0, 0);
        bx(c, 0xfde68a, 0.115, 0.115, 0.05, 0, 0, -0.12);
        addFx({ g: c, t: 0, life: 0.55, kind: 'debris', frozen, vx: -right.x * 3.0 - dir.x * 0.8, vy: 3.0, vz: -right.z * 3.0 - dir.z * 0.8, grav: 11, rx: 14, ry: 9, floor: from.y - 1.6, bounce: 0.35 });
      },
      impact(to, dir, frozen) {
        debris(to, [0xfde047, 0xfb923c, 0xfff7cc, 0xffffff], 9, 3.2, 0.2, 0.32, { glow: true, gravity: 3, frozen });
        const g = acquireGroup(); g.position.copy(to);
        bx(g, 0xfff7cc, 0.34, 0.34, 0.34, 0, 0, 0, true, Math.PI / 4);
        bx(g, 0xfbbf24, 0.7, 0.09, 0.09, 0, 0, 0, true, 0.6);
        bx(g, 0xfbbf24, 0.09, 0.7, 0.09, 0, 0, 0, true, 0.6);
        addFx({ g, t: 0, life: 0.1, kind: 'flash', frozen, grow: 0.6 });
      },
    },
    // ---- A 加特林：錯位多發極速火線彈雨束 ----
    a: {
      scale: 1.3, speed: 60, minT: 0.06, maxT: 0.17, trail: 'flameMg', trailStep: 0.7, tailOff: 1.6,
      build(g) {
        const lanes = [[0, 0, 0], [0.2, 0.12, -0.45], [-0.2, -0.1, -0.85], [0.05, -0.2, -1.25], [-0.08, 0.2, -0.3]];
        lanes.forEach(([x, y, z], i) => {
          bx(g, 0xfff1c2, 0.09, 0.09, 0.22, x, y, z + 0.1, true);          // 熾白彈頭
          bx(g, i % 2 ? 0xf97316 : 0xef4444, 0.06, 0.06, 0.7, x, y, z - 0.35, true); // 燃燒火線
          bx(g, 0x7f1d1d, 0.04, 0.04, 0.3, x, y, z - 0.85, true);
        });
      },
      muzzle(from, dir, right, frozen) {
        const g = acquireGroup(); g.position.copy(from); orientZ(g, dir);
        // 圓錐熱焰：由小到大逐段放大
        bx(g, 0xfffbeb, 0.14, 0.14, 0.18, 0, 0, 0.08, true);
        bx(g, 0xfde047, 0.26, 0.26, 0.18, 0, 0, 0.26, true, Math.PI / 4);
        bx(g, 0xfb923c, 0.4, 0.4, 0.18, 0, 0, 0.44, true);
        bx(g, 0xef4444, 0.54, 0.54, 0.14, 0, 0, 0.6, true, Math.PI / 4);
        bx(g, 0xf97316, 0.1, 0.5, 0.1, 0.3, 0.22, 0.5, true, 0.6);
        bx(g, 0xf97316, 0.1, 0.5, 0.1, -0.3, -0.22, 0.5, true, 0.6);
        addFx({ g, t: 0, life: 0.1, kind: 'flash', frozen, grow: 0.5 });
      },
      impact(to, dir, frozen) {
        // 密集跳彈斜射火花：沿入射方向反彈偏上
        debris(to, [0xfef08a, 0xfb923c, 0xf97316, 0xffffff], 12, 4.6, 0.075, 0.32, { glow: true, gravity: 7, biasX: -dir.x * 2.2, biasZ: -dir.z * 2.2, biasY: 1.4, frozen });
        const g = acquireGroup(); g.position.copy(to); orientZ(g, dir);
        bx(g, 0xfffbeb, 0.34, 0.34, 0.12, 0, 0, 0, true, Math.PI / 4);
        addFx({ g, t: 0, life: 0.1, kind: 'flash', frozen, grow: 0.8 });
      },
    },
    // ---- B 抑制槍：青藍電磁抑制脈衝箭＋立體方框干擾波環 ----
    b: {
      scale: 1.05, speed: 34, minT: 0.1, maxT: 0.26, trail: 'tesla', trailStep: 0.5, tailOff: 1.3,
      build(g) {
        bx(g, 0x0e7490, 0.1, 0.1, 0.7, 0, 0, -0.25);                 // 箭桿
        bx(g, 0x67e8f9, 0.26, 0.26, 0.26, 0, 0, 0.22, true, Math.PI / 4, 0, Math.PI / 4); // 菱形箭頭
        bx(g, 0xecfeff, 0.14, 0.14, 0.14, 0, 0, 0.26, true, Math.PI / 4, 0, Math.PI / 4);
        bx(g, 0x22d3ee, 0.34, 0.05, 0.22, 0, 0, -0.5, true);         // 尾翼（水平）
        bx(g, 0x22d3ee, 0.05, 0.34, 0.22, 0, 0, -0.5, true);         // 尾翼（垂直）
        frameZ(g, 0x22d3ee, 0.5, 0.06, -0.35);
        frameZ(g, 0x38bdf8, 0.68, 0.06, -0.8);
        frameZ(g, 0x0ea5e9, 0.84, 0.06, -1.2);
      },
      muzzle(from, dir, right, frozen) {
        const g = acquireGroup(); g.position.copy(from); orientZ(g, dir);
        bx(g, 0xecfeff, 0.34, 0.34, 0.34, 0, 0, 0.1, true, Math.PI / 4, 0, Math.PI / 4);
        frameZ(g, 0x67e8f9, 0.8, 0.09, 0.2);
        frameZ(g, 0x38bdf8, 1.2, 0.08, 0.42);
        frameZ(g, 0x0ea5e9, 1.55, 0.07, 0.64);
        addFx({ g, t: 0, life: 0.14, kind: 'flash', frozen, grow: 0.6 });
      },
      impact(to, dir, frozen) {
        // 立體電磁封鎖格：三個互相垂直的方框組成立方格籠
        const g = acquireGroup(); g.position.copy(to); orientZ(g, dir);
        frameZ(g, 0x67e8f9, 1.0, 0.07, 0);
        const sub1 = acquireGroup(); sub1.rotation.y = Math.PI / 2; frameZ(sub1, 0x38bdf8, 1.0, 0.07, 0); g.add(sub1);
        const sub2 = acquireGroup(); sub2.rotation.x = Math.PI / 2; frameZ(sub2, 0x22d3ee, 1.0, 0.07, 0); g.add(sub2);
        bx(g, 0xecfeff, 0.18, 0.18, 0.18, 0, 0, 0, true, Math.PI / 4, 0, Math.PI / 4);
        addFx({ g, t: 0, life: 0.42, kind: 'cage', frozen });
        pulseFrame(to, dir, 0x7dd3fc, 0.5, 1.9, 0.34, 0.07, frozen);
        debris(to, [0x67e8f9, 0xa5f3fc], 5, 2.4, 0.08, 0.3, { glow: true, gravity: 1.5, frozen });
      },
    },
    // ---- C 戰鬥機：雙發微型體素飛彈 ----
    c: {
      scale: 1.2, speed: 24, minT: 0.16, maxT: 0.42, trail: 'smokeW', trailStep: 0.45, tailOff: 0.6,
      build(g) {
        for (const s of [-1, 1]) {
          const x = s * 0.24;
          bx(g, 0xf1f5f9, 0.16, 0.16, 0.62, x, 0, -0.05);            // 白色彈身
          bx(g, 0xdc2626, 0.17, 0.17, 0.1, x, 0, 0.12);              // 紅色環帶
          bx(g, 0xef4444, 0.12, 0.12, 0.14, x, 0, 0.33, true);       // 紅彈頭
          bx(g, 0xfca5a5, 0.07, 0.07, 0.08, x, 0, 0.43, true);
          bx(g, 0x334155, 0.46, 0.04, 0.16, x, 0, -0.3);             // 水平尾翼
          bx(g, 0x334155, 0.04, 0.46, 0.16, x, 0, -0.3);             // 垂直尾翼
          bx(g, 0xfb923c, 0.1, 0.1, 0.16, x, 0, -0.42, true);        // 尾焰
        }
      },
      muzzle(from, dir, right, frozen) {
        const g = acquireGroup(); g.position.copy(from); orientZ(g, dir);
        for (const s of [-1, 1]) {
          bx(g, 0xfef3c7, 0.14, 0.14, 0.22, s * 0.22, 0, 0.12, true);
          bx(g, 0xfb923c, 0.22, 0.22, 0.12, s * 0.22, 0, 0.02, true, Math.PI / 4);
        }
        bx(g, 0xcbd5e1, 0.3, 0.3, 0.3, 0, -0.1, -0.2);
        addFx({ g, t: 0, life: 0.14, kind: 'flash', frozen, grow: 0.5 });
      },
      impact(to, dir, frozen) {
        // 橘紅爆破火球：多顆方塊堆成團
        const g = acquireGroup(); g.position.copy(to);
        bx(g, 0xfef08a, 0.7, 0.7, 0.7, 0, 0, 0, true);
        bx(g, 0xfb923c, 0.42, 0.42, 0.42, 0.32, 0.12, 0.1, true, 0.5);
        bx(g, 0xf97316, 0.4, 0.4, 0.4, -0.3, 0.18, -0.12, true, 0.7);
        bx(g, 0xef4444, 0.36, 0.36, 0.36, 0.05, 0.38, 0.2, true, 0.3);
        bx(g, 0xdc2626, 0.34, 0.34, 0.34, -0.12, -0.1, 0.34, true, 0.9);
        bx(g, 0x475569, 0.3, 0.3, 0.3, 0.2, 0.5, -0.2);
        bx(g, 0x334155, 0.26, 0.26, 0.26, -0.36, 0.46, 0.16);
        addFx({ g, t: 0, life: 0.4, kind: 'fireball', frozen });
        groundFrame({ x: to.x, y: to.y - 0.55, z: to.z }, 0xfb923c, 0.6, 2.8, 0.36, 0.2, 0, frozen);
        pulseFrame(to, dir, 0xfdba74, 0.5, 1.8, 0.32, 0.12, frozen);
        debris(to, [0xfdba74, 0xf97316, 0x1f2937], 8, 4.2, 0.12, 0.45, { glow: false, frozen });
      },
      trailDrop: true,
    },
    // ---- D 金幣槍：旋轉立體方塊金幣＋金磚 ----
    d: {
      scale: 1.3, speed: 36, minT: 0.09, maxT: 0.24, trail: 'gold', trailStep: 0.5, tailOff: 0.9,
      build(g) {
        const coin = acquireGroup(); coin.name = 'spin';
        bx(coin, 0xf59e0b, 0.56, 0.56, 0.1, 0, 0, 0);                 // 金幣外圈
        bx(coin, 0xfde047, 0.4, 0.4, 0.12, 0, 0, 0, true);            // 金幣內面
        bx(coin, 0xb45309, 0.12, 0.12, 0.14, 0, 0, 0);                // 方孔
        bx(coin, 0xfbbf24, 0.62, 0.14, 0.1, 0, 0, 0);
        bx(coin, 0xfbbf24, 0.14, 0.62, 0.1, 0, 0, 0);
        coin.rotation.y = Math.PI / 2; // 幣面朝側，旋轉時看得見
        g.add(coin);
        bx(g, 0xfacc15, 0.2, 0.14, 0.4, 0, 0, -0.62, true);           // 金磚彈體
        bx(g, 0xca8a04, 0.22, 0.05, 0.42, 0, 0.08, -0.62);
        bx(g, 0xfef9c3, 0.08, 0.08, 0.08, 0.26, 0.22, -0.2, true, Math.PI / 4); // 閃光小星
        bx(g, 0xfef9c3, 0.07, 0.07, 0.07, -0.28, -0.18, -0.35, true, Math.PI / 4);
      },
      spin: 16,
      muzzle(from, dir, right, frozen) {
        const g = acquireGroup(); g.position.copy(from); orientZ(g, dir);
        bx(g, 0xfffbeb, 0.16, 0.16, 0.16, 0, 0, 0.1, true);
        for (let i = 0; i < 8; i++) {                                  // 金色星芒：8 道放射長條
          const a = (i / 8) * Math.PI * 2;
          const len = i % 2 ? 0.34 : 0.56;
          const m = bx(g, i % 2 ? 0xfde047 : 0xfbbf24, 0.08, len, 0.08, 0, 0, 0.12, true);
          m.position.set(Math.cos(a) * len * 0.5, Math.sin(a) * len * 0.5, 0.12);
          m.rotation.z = a - Math.PI / 2;
        }
        addFx({ g, t: 0, life: 0.13, kind: 'flash', frozen, grow: 0.5 });
      },
      impact(to, dir, frozen) {
        // 滿地彈跳金幣
        let n = lod() ? 5 : 11;
        for (let i = 0; i < n; i++) {
          const g = acquireGroup();
          const s = rnd(0.2, 0.32);
          bx(g, 0xf59e0b, s, s, 0.06, 0, 0, 0);
          bx(g, 0xfde047, s * 0.66, s * 0.66, 0.075, 0, 0, 0, true);
          g.position.copy(to);
          const a = Math.random() * Math.PI * 2, sp = rnd(1.6, 3.6);
          addFx({ g, t: 0, life: rnd(0.7, 1.0), kind: 'debris', frozen, vx: Math.cos(a) * sp, vy: rnd(2.6, 4.4), vz: Math.sin(a) * sp, grav: 11, floor: to.y - 0.75, bounce: 0.5, rx: rnd(6, 14), ry: rnd(-4, 4) });
        }
        debris(to, [0xfef9c3, 0xfde047], 5, 3.0, 0.08, 0.35, { glow: true, gravity: 4, frozen });
        const g = acquireGroup(); g.position.copy(to);
        bx(g, 0xfffbeb, 0.12, 0.7, 0.12, 0, 0, 0, true);
        bx(g, 0xfde047, 0.7, 0.12, 0.12, 0, 0, 0, true);
        bx(g, 0xfbbf24, 0.46, 0.46, 0.1, 0, 0, 0, true, Math.PI / 4);
        addFx({ g, t: 0, life: 0.16, kind: 'flash', frozen, grow: 0.5 });
      },
    },
  };

  // 凍結（展示）時：把碎塊往外擺到半途位置
  function settleFrozenDebris() {
    for (const e of effects) {
      if (!e.frozen || e.kind !== 'debris' || e._settled) continue;
      e._settled = true;
      const k = e.life * 0.5;
      e.g.position.x += e.vx * k; e.g.position.z += e.vz * k;
      e.g.position.y += e.vy * k - 0.5 * e.grav * k * k;
      if (e.floor !== undefined && e.g.position.y < e.floor) e.g.position.y = e.floor + 0.05;
      e.g.rotation.set(e.rx * k, e.ry * k, 0);
    }
  }

  function spawnTowerAttack(opts = {}) {
    const type = opts.type;
    if (!MG_VFX_TYPES.includes(type)) return false;
    const table = type === 'mg' ? MG : null;
    const br = opts.branch && table[opts.branch] ? opts.branch : '';
    const def = table && table[br];
    if (!def || !opts.from || !opts.to) return false;
    const frozen = !!opts.showcase;
    const from = new THREE.Vector3(opts.from.x, opts.from.y, opts.from.z);
    const to = new THREE.Vector3(opts.to.x, opts.to.y, opts.to.z);
    const dir = to.clone().sub(from);
    const dist = dir.length();
    if (dist < 1e-4) dir.set(0, 0, 1); else dir.divideScalar(dist);
    const right = new THREE.Vector3().crossVectors(UP, dir);
    if (right.lengthSq() < 1e-6) right.set(1, 0, 0); else right.normalize();

    const fxStart = effects.length;
    def.muzzle(from, dir, right, frozen);
    const vs = def.scale || 1;
    for (let i = fxStart; i < effects.length; i++) { effects[i].vs = vs; effects[i].g.scale.multiplyScalar(vs); }

    // 20261224e 伺服器指定飛行時間（毫秒）時直接採用，確保彈體抵達與伺服器扣血同一時刻
    const fly = Number.isFinite(opts.flightMs) && opts.flightMs > 0 ? Math.max(0.03, opts.flightMs / 1000) : Math.min(def.maxT, Math.max(def.minT, dist / def.speed));
    const mkProj = (delay, side) => {
      const g = acquireGroup();
      def.build(g);
      orientZ(g, dir);
      g.scale.setScalar(def.scale || 1);
      const p = { g, t: -delay, life: fly, from: from.clone(), to: to.clone(), dir: dir.clone(), def, side: side || 0, right: right.clone(), frozen, spin: def.spin || 0, impact: def.impact };
      if (frozen) {
        const k = opts.showcaseK ?? 0.5;
        p.g.position.lerpVectors(from, to, k);
        if (side) p.g.position.addScaledVector(right, side);
      } else p.g.position.copy(from);
      if (side && !frozen) p.g.position.addScaledVector(right, side);
      addProj(p);
      return p;
    };
    mkProj(0, 0);
    if (frozen || opts.showcaseImpact) {
      const fxStart2 = effects.length;
      def.impact(to, dir, frozen);
      for (let i = fxStart2; i < effects.length; i++) effects[i].vs = vs;
      if (frozen) settleFrozenDebris();
      for (let i = fxStart2; i < effects.length; i++) effects[i].g.scale.multiplyScalar(vs);
    }
    return true;
  }

  function updateFxItem(e, dt) {
    // 20261224d 防縮放暴衝：debris／lock／scorch 等在前段生命週期不會重設 scale，
    // 若每幀再乘 vs 會累乘爆炸（巨大方塊）。每幀先還原成「未乘 vs 的基準縮放」，再讓動畫與 vs 重新套用。
    if (!e.baseScale) {
      const vs0 = (e.vs && e.vs !== 1) ? e.vs : 1;
      e.baseScale = e.g.scale.clone().divideScalar(vs0);
    }
    e.g.scale.copy(e.baseScale);
    e.t += dt;
    if (e.t < 0) { e.g.visible = false; return false; }
    e.g.visible = true;
    const k = Math.min(1, e.t / e.life);
    switch (e.kind) {
      case 'debris': {
        e.vy -= e.grav * dt;
        e.g.position.x += e.vx * dt; e.g.position.y += e.vy * dt; e.g.position.z += e.vz * dt;
        if (e.floor !== undefined && e.g.position.y < e.floor && e.vy < 0) {
          e.g.position.y = e.floor;
          e.vy = -e.vy * (e.bounce || 0);
          e.vx *= 0.7; e.vz *= 0.7;
        }
        e.g.rotation.x += e.rx * dt; e.g.rotation.y += e.ry * dt;
        if (k > 0.7) e.g.scale.setScalar(Math.max(0.01, 1 - (k - 0.7) / 0.3));
        break;
      }
      case 'flash': {
        const s = 1 + (e.grow || 0) * k;
        e.g.scale.setScalar(Math.max(0.01, s * (1 - k * k)));
        break;
      }
      case 'gframe': {
        const r = e.from + (e.to - e.from) * k;
        e.g.scale.set(r, 1, r);
        if (k > 0.6) { const s = Math.max(0.01, 1 - (k - 0.6) / 0.4); e.g.scale.y = s; }
        break;
      }
      case 'pframe': {
        const r = e.from + (e.to - e.from) * k;
        e.g.scale.set(r, r, Math.max(0.01, 1 - k * 0.8));
        break;
      }
      case 'cage': {
        const s = k < 0.25 ? 0.3 + (k / 0.25) * 0.9 : 1.2 - (k - 0.25) * 0.25;
        e.g.scale.setScalar(Math.max(0.01, k > 0.75 ? s * (1 - (k - 0.75) / 0.25) : s));
        e.g.rotation.y += dt * 2.2;
        break;
      }
      case 'trail': {
        // 20261224e 世界空間動態尾跡：微微後退＋上浮／飄落、緩慢旋轉、先膨脹再平滑縮小至 0
        e.g.position.x += e.vx * dt; e.g.position.y += e.vy * dt; e.g.position.z += e.vz * dt;
        e.vx *= Math.max(0, 1 - 2.2 * dt); e.vz *= Math.max(0, 1 - 2.2 * dt);
        e.g.rotation.x += e.rx * dt; e.g.rotation.y += e.ry * dt; e.g.rotation.z += e.rz * dt;
        const gr = e.grow || 1.35;
        let sc;
        if (k < 0.3) sc = 0.6 + (k / 0.3) * (gr - 0.6);
        else sc = gr * (1 - (k - 0.3) / 0.7);
        sc = Math.max(0.01, sc);
        if (e.stretch) e.g.scale.set(sc, sc, sc * e.stretch); else e.g.scale.setScalar(sc);
        break;
      }
      case 'fireball': {
        const s = k < 0.3 ? 0.4 + (k / 0.3) * 0.9 : 1.3;
        e.g.scale.setScalar(Math.max(0.01, k > 0.6 ? s * (1 - (k - 0.6) / 0.4) : s));
        e.g.rotation.y += dt * 3;
        break;
      }
    }
    if (e.vs && e.vs !== 1) e.g.scale.multiplyScalar(e.vs);
    return k >= 1;
  }

  function update(dt) {
    if (!(dt > 0)) dt = 0.016;
    dt = Math.min(dt, 0.1);
    for (let i = projectiles.length - 1; i >= 0; i--) {
      const p = projectiles[i];
      if (p.frozen) continue;
      p.t += dt;
      if (p.t < 0) { p.g.visible = false; continue; }
      p.g.visible = true;
      const k = Math.min(1, p.t / p.life);
      p.g.position.lerpVectors(p.from, p.to, k);
      if (p.side) p.g.position.addScaledVector(p.right, p.side * (1 - k));
      if (p.spin) { const s = p.g.getObjectByName('spin'); if (s) s.rotation.z += dt * p.spin; }
      if (p.def && p.def.trail && k < 1) emitTrailFor(p, p.def.trail, p.def.trailStep || 0.5, p.def.tailOff, p.def.scale || 1, p.def.trail === 'tracer' || p.def.trail === 'flameMg' ? 1.3 : 1);
      if (k >= 1) {
        const fs0 = effects.length;
        p.impact(p.to, p.dir, false);
        const pvs = p.def.scale || 1;
        for (let j = fs0; j < effects.length; j++) { effects[j].vs = pvs; effects[j].g.scale.multiplyScalar(pvs); }
        killProj(i);
      }
    }
    for (let i = effects.length - 1; i >= 0; i--) {
      const e = effects[i];
      if (e.frozen) continue;
      if (updateFxItem(e, dt)) killFx(i);
    }
  }

  function clear() {
    while (projectiles.length) killProj(projectiles.length - 1);
    while (effects.length) killFx(effects.length - 1);
  }
  function dispose() { clear(); scene.remove(root); }
  function statsOut() {
    let liveMeshes = 0;
    root.traverse((o) => { if (o.isMesh) liveMeshes++; });
    return {
      projectiles: projectiles.length, effects: effects.length, liveMeshes,
      pooledMeshes: meshPool.length, pooledGroups: groupPool.length,
      createdMeshes: stats.createdMeshes, createdGroups: stats.createdGroups,
      spawnedProj: stats.spawnedProj, spawnedFx: stats.spawnedFx,
      evictedProj: stats.evictedProj, evictedFx: stats.evictedFx, lodHits: stats.lodHits,
      lod: projectiles.length > LOD_PROJ_THRESHOLD,
      cache: voxelVfxCacheStats(), rootChildren: root.children.length,
    };
  }
  return { spawnTowerAttack, update, clear, dispose, stats: statsOut, root };
}

// 靜態預覽：同時定格「起手火光＋中段飛行彈體＋終點命中爆裂」
export function spawnShowcaseFrame(THREE, scene, type, branch, from, to, opts = {}) {
  const sys = opts.system || createMgVfxSystem(THREE, scene);
  sys.spawnTowerAttack({ type, branch, from, to, showcase: true, showcaseK: opts.k });
  return sys;
}

// ============================================================================
// 20261224c 統一入口：整合 mg（本體）＋ weapons（cannon/sniper/flamethrower/sky_cannon）
//   ＋ energy（ice/tesla/charm/aura，接進遊戲整體 0.7×）＋ utility（barracks/spikes/miner/summoner，預設 0.65×）
// ============================================================================
import { createWeaponVfxSystem, WEAPON_VFX_TYPES } from '/voxel-vfx-weapons.js?v=20261225a';
import { createEnergyVfxSystem, ENERGY_VFX_TYPES } from '/voxel-vfx-energy.js?v=20261225a';
import { createUtilityVfxSystem, UTILITY_VFX_TYPES, UTILITY_VFX_DEFAULT_SCALE } from '/voxel-vfx-utility.js?v=20261225a';

export const ENERGY_VFX_GAME_SCALE = 0.7;   // 恩楷拍板：第 2 組接進遊戲整體 0.7×
export const UTILITY_VFX_GAME_SCALE = UTILITY_VFX_DEFAULT_SCALE; // 第 3 組模組預設 0.65×
export const VFX_SUPPORTED_TYPES = [...MG_VFX_TYPES, ...WEAPON_VFX_TYPES, ...ENERGY_VFX_TYPES, ...UTILITY_VFX_TYPES];

export function vfxGroupOf(type) {
  if (MG_VFX_TYPES.includes(type)) return 'mg';
  if (WEAPON_VFX_TYPES.includes(type)) return 'weapons';
  if (ENERGY_VFX_TYPES.includes(type)) return 'energy';
  if (UTILITY_VFX_TYPES.includes(type)) return 'utility';
  return null;
}

export function createVoxelVfxSystem(THREE, scene, opts = {}) {
  const base = Number.isFinite(opts.scale) && opts.scale > 0 ? opts.scale : 1;
  const mg = createMgVfxSystem(THREE, scene);
  const weapons = createWeaponVfxSystem(THREE, scene);
  const energy = createEnergyVfxSystem(THREE, scene, opts);
  const utility = createUtilityVfxSystem(THREE, scene);
  const subs = { mg, weapons, energy, utility };
  const scales = { mg: 1, weapons: 1, energy: base * ENERGY_VFX_GAME_SCALE, utility: base * UTILITY_VFX_GAME_SCALE };
  const counters = { mg: 0, weapons: 0, energy: 0, utility: 0, rejected: 0 };

  function spawnTowerAttack(o = {}) {
    const grp = vfxGroupOf(o.type);
    if (!grp) { counters.rejected++; return false; }
    let ok = false;
    try {
      if (grp === 'energy') ok = energy.spawnTowerAttack({ ...o, scale: o.scale ? o.scale * scales.energy : scales.energy });
      else if (grp === 'utility') ok = utility.spawnTowerAttack({ ...o, scale: o.scale ? o.scale * scales.utility : scales.utility });
      else ok = subs[grp].spawnTowerAttack(o);
    } catch (err) {
      counters.errors = (counters.errors || 0) + 1;
      console.error('[voxelVfx] spawn failed', o.type, o.branch, err);
      return false;
    }
    if (ok) counters[grp]++; else counters.rejected++;
    return ok;
  }
  function update(dt) { mg.update(dt); weapons.update(dt); energy.update(dt); utility.update(dt); }
  function clear() { mg.clear(); weapons.clear(); energy.clear(); utility.clear(); }
  function dispose() { mg.dispose(); weapons.dispose(); energy.dispose(); utility.dispose(); }
  function stats() {
    const out = { subsystems: {}, projectiles: 0, effects: 0, liveMeshes: 0, rootChildren: 0, counters: { ...counters }, scales: { ...scales } };
    for (const k of Object.keys(subs)) {
      const s = subs[k].stats();
      out.subsystems[k] = s;
      out.projectiles += s.projectiles || 0; out.effects += s.effects || 0;
      out.liveMeshes += s.liveMeshes || 0; out.rootChildren += s.rootChildren || 0;
    }
    return out;
  }
  const roots = { mg: mg.root, weapons: weapons.root, energy: energy.root, utility: utility.root };
  installVfxLevelHooks(roots);
  function setLevel(level) { setVfxLevel(level); applyVfxLevelVisibility(roots); return vfxLevel; }
  const update0 = update;
  function updateLeveled(dt) { update0(dt); if (vfxLevel !== 'full') applyVfxLevelVisibility(roots); }
  const spawn0 = spawnTowerAttack;
  function spawnLeveled(o = {}) { const ok = spawn0(o); if (ok && vfxLevel !== 'full') applyVfxLevelVisibility(roots); return ok; }
  function levelStats() {
    const out = { level: vfxLevel, fx: 0, proj: 0, fxVisible: 0, decor: 0, decorVisible: 0, unknown: 0 };
    for (const k of Object.keys(roots)) {
      for (const c of roots[k].children) {
        const role = c.userData && c.userData.vfxRole;
        if (role === 'proj') { out.proj++; continue; }
        if (role !== 'fx') out.unknown++;
        out.fx++;
        if (c.visible) out.fxVisible++;
        if (c.userData && c.userData.vfxDecor) { out.decor++; if (c.visible) out.decorVisible++; }
      }
    }
    return out;
  }
  return { spawnTowerAttack: spawnLeveled, update: updateLeveled, clear, dispose, stats, roots, subsystems: subs, scales, setLevel, levelStats };
}


// ================= 20261225e 戰鬥特效強度（完整 full／精簡 reduced／全關 off） =================
// 子系統（mg／weapons／energy／utility）各自把「特效群組」與「彈體群組」加到自己的 root；
// 這裡攔截 root.add，依呼叫來源（addFx／addProj 與尾跡、碎塊等輔助函式）標記角色，
// 再依強度隱藏：reduced 只藏尾跡／碎塊／砲口煙等裝飾粒子；off 藏掉所有裝飾特效，但保留彈體本身。
// 只改 visible，不動生命週期與任何邏輯，所以命中與傷害完全不受影響。
let vfxLevel = 'full';
const VFX_LEVELS = ['full', 'reduced', 'off'];
export function setVfxLevel(level) { vfxLevel = VFX_LEVELS.includes(level) ? level : 'full'; return vfxLevel; }
export function getVfxLevel() { return vfxLevel; }
const DECOR_CALLERS = /\b(spawnTrailParticle|debris|spawnDebris|coinFountain|blob)\b/;
function classifyAdded(obj) {
  let stack = '';
  try { stack = new Error().stack || ''; } catch {}
  const ud = obj.userData || (obj.userData = {});
  if (/\baddProj\b/.test(stack)) { ud.vfxRole = 'proj'; ud.vfxDecor = false; }
  else { ud.vfxRole = 'fx'; ud.vfxDecor = DECOR_CALLERS.test(stack); }
}
function installVfxLevelHooks(roots) {
  for (const k of Object.keys(roots)) {
    const root = roots[k];
    if (!root || root.__vfxLevelHooked) continue;
    root.__vfxLevelHooked = true;
    const origAdd = root.add;
    root.add = function (...objs) {
      for (const o of objs) if (o && o.isObject3D) classifyAdded(o);
      return origAdd.apply(this, objs);
    };
  }
}
function applyVfxLevelVisibility(roots) {
  if (vfxLevel === 'full') {
    // 回到完整：把先前被我們藏起來的特效還原（生命週期內系統自己會再管理 visible）
    for (const k of Object.keys(roots)) for (const c of roots[k].children) {
      if (c.userData && c.userData.vfxHiddenByLevel) { c.userData.vfxHiddenByLevel = false; c.visible = true; }
    }
    return;
  }
  for (const k of Object.keys(roots)) {
    for (const c of roots[k].children) {
      const ud = c.userData || {};
      if (ud.vfxRole === 'proj') continue;
      const hide = vfxLevel === 'off' || !!ud.vfxDecor;
      if (hide) { if (c.visible) { ud.vfxHiddenByLevel = true; c.visible = false; } else if (ud.vfxHiddenByLevel !== true && c.visible === false) { /* 系統本身隱藏（延遲中） */ } }
      else if (ud.vfxHiddenByLevel) { ud.vfxHiddenByLevel = false; c.visible = true; }
    }
  }
}
