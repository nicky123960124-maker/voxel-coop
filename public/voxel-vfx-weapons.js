// 20261224d 第 1 組重火力武裝塔體素攻擊特效（cannon / sniper / flamethrower / sky_cannon × 初始＋A/B/C/D ＝ 20 套）
// - 風格與 public/voxel-vfx.js（機槍塔已核准版）一致：共用單位方塊幾何＋材質快取、物件池、同屏上限＋降載、縮放收合淡出
// - 本模組自帶獨立的池化系統（不依賴 voxel-vfx.js 內部私有函式），之後統一接線時可直接呼叫 createWeaponVfxSystem
// - 每一套的彈體形狀、尾跡、砲口火光、命中結構皆各自獨立（禁止換色複製）
// - 運動型態：
//   proj  飛行彈體（直線／拋物線 arc／翻滾 tumble／齊射 fan）
//   beam  瞬發光束：from→to 之間整條光束短暫存在後收合
//   stream 持續噴流：由砲口往目標逐段長出的火焰／噴流錐
//   sky   天空砲：砲口垂直衝天（發射）→ 目標上空垂直砸落（落彈）→ 落地爆裂

export const WEAPON_VFX_TYPES = ['cannon', 'sniper', 'flamethrower', 'sky_cannon'];
export const WEAPON_MAX_ACTIVE_PROJ = 160;
export const WEAPON_MAX_ACTIVE_FX = 240;
export const WEAPON_LOD_PROJ_THRESHOLD = 80;

export const WEAPON_VFX_VARIANT_INFO = {
  cannon: {
    '': { name: '初始｜加農砲', feat: '拋物線黑鐵橘熱頭重砲彈＋厚灰煙塊尾跡｜橘紅爆裂方球＋碎石' },
    a: { name: 'A｜超級大砲', feat: '巨型熔岩核心攻城砲彈＋雙層烈焰黑煙尾｜超大雙層火球＋寬幅震波方環' },
    b: { name: 'B｜定時塔', feat: '翻滾青環紅燈方形定時炸彈＋滴答光圈｜紅橘引爆十字烈焰' },
    c: { name: 'C｜散射炮', feat: '扇形齊射紫色子母集束彈｜多點連環紫橘小爆裂' },
    d: { name: 'D｜推推炮', feat: '三層遞增鮮紅立體方框衝擊推牆＋前衝氣浪方塊｜推牆撞散衝擊' },
  },
  sniper: {
    '': { name: '初始｜狙擊雷射塔', feat: '細銳亮紅光束｜紅色凝光點砲口＋立體準星十字命中' },
    a: { name: 'A｜貫穿死光', feat: '雙層超粗青白電磁軌道砲柱＋螺旋方塊電弧｜貫穿殘影火花' },
    b: { name: 'B｜獵王狙擊', feat: '金黑長釘穿甲彈＋多道同心音爆方環｜血紅暴擊 X 爆裂' },
    c: { name: 'C｜棱鏡灼燒', feat: '紫色多面菱柱折射光束｜紫金熱焰殘留灼燒方塊' },
    d: { name: 'D｜衛星定位塔', feat: '細紅標定雷射＋鎖定方框｜高空衛星軌道紅白光柱砸落' },
  },
  flamethrower: {
    '': { name: '初始｜噴火槍', feat: '寬扇形翻滾橘黃體素火焰錐｜升騰黑灰餘燼煙粒' },
    a: { name: 'A｜爆燃推力', feat: '雙引擎高壓螺旋渦輪烈焰流｜氣浪推擊白環＋飛散火星' },
    b: { name: 'B｜煉獄焦土', feat: '拋射黏稠暗紅熔岩漿塊｜地面燃燒熔岩焦土方格＋火舌' },
    c: { name: 'C｜藍焰熔爐', feat: '極細超高溫藍白等離子噴流｜青藍熱核爆閃＋藍白結晶火花' },
    d: { name: 'D｜引爆火油槍', feat: '噴灑深褐反光黏稠火油滴塊｜目標身上連環橘紅油爆火球' },
  },
  sky_cannon: {
    '': { name: '初始｜天空砲', feat: '朝天衝出藍白防空重砲彈＋尾煙柱｜防空鎖定方框＋高空垂直砸落爆破' },
    a: { name: 'A｜集束轟炸', feat: '齊射斜衝橘紅小火箭彈幕＋交錯白煙｜地面多點集束連爆' },
    b: { name: 'B｜軌道精準', feat: '近垂直青藍電磁導引光束衝天｜青白軌道雷射巨柱＋雙環震波' },
    c: { name: 'C｜生化酸雨彈', feat: '拋射發光紫綠生化毒液彈｜酸雨毒霧方塊雲＋地面腐蝕毒池' },
    d: { name: 'D｜補給軌道砲', feat: '紅白條紋空投補給艙彈體｜金色補給光芒＋護盾／星光方塊' },
  },
};

let THREE_REF = null;
let UNIT_BOX = null;
const MATS = new Map();
function ensureCore(THREE) { if (!UNIT_BOX) { THREE_REF = THREE; UNIT_BOX = new THREE.BoxGeometry(1, 1, 1); } }
function mat(color, glow) {
  const key = (glow ? 'g' : 'l') + color;
  let m = MATS.get(key);
  if (!m) { m = glow ? new THREE_REF.MeshBasicMaterial({ color }) : new THREE_REF.MeshLambertMaterial({ color }); MATS.set(key, m); }
  return m;
}
export function weaponVfxCacheStats() { return { geometries: UNIT_BOX ? 1 : 0, materials: MATS.size }; }

export function createWeaponVfxSystem(THREE, scene) {
  ensureCore(THREE);
  const root = new THREE.Group(); root.name = 'weaponVfxRoot';
  scene.add(root);

  const meshPool = [], groupPool = [], projectiles = [], effects = [];
  const stats = { spawnedProj: 0, spawnedFx: 0, evictedProj: 0, evictedFx: 0, createdMeshes: 0, createdGroups: 0, lodHits: 0 };
  const UP = new THREE.Vector3(0, 1, 0), ALT_UP = new THREE.Vector3(1, 0, 0);
  const _r = new THREE.Vector3(), _u = new THREE.Vector3(), _f = new THREE.Vector3(), _m = new THREE.Matrix4();
  const rnd = (a, b) => a + Math.random() * (b - a);

  function acquireMesh(color, glow) {
    let m = meshPool.pop();
    if (!m) { m = new THREE.Mesh(UNIT_BOX, mat(color, glow)); m.castShadow = false; m.receiveShadow = false; stats.createdMeshes++; }
    m.material = mat(color, glow); m.visible = true;
    m.position.set(0, 0, 0); m.rotation.set(0, 0, 0); m.scale.set(1, 1, 1);
    return m;
  }
  function releaseGroupMeshes(g) {
    for (let i = g.children.length - 1; i >= 0; i--) {
      const c = g.children[i]; g.remove(c);
      if (c.isMesh) meshPool.push(c);
      else if (c.isGroup) { releaseGroupMeshes(c); groupPool.push(c); }
    }
  }
  function acquireGroup() {
    let g = groupPool.pop();
    if (!g) { g = new THREE.Group(); stats.createdGroups++; }
    g.position.set(0, 0, 0); g.rotation.set(0, 0, 0); g.scale.set(1, 1, 1); g.quaternion.identity(); g.visible = true;
    return g;
  }
  function bx(g, color, sx, sy, sz, x = 0, y = 0, z = 0, glow = false, rz = 0, rx = 0, ry = 0) {
    const m = acquireMesh(color, glow);
    m.scale.set(sx, sy, sz); m.position.set(x, y, z);
    if (rz || rx || ry) m.rotation.set(rx, ry, rz);
    g.add(m); return m;
  }
  function sub(g) { const s = acquireGroup(); g.add(s); return s; }
  // 垂直於 +Z 的方框
  function frameZ(g, color, size, thick, z = 0, glow = true, depth = thick) {
    const h = size / 2;
    bx(g, color, size + thick, thick, depth, 0, h, z, glow);
    bx(g, color, size + thick, thick, depth, 0, -h, z, glow);
    bx(g, color, thick, size + thick, depth, h, 0, z, glow);
    bx(g, color, thick, size + thick, depth, -h, 0, z, glow);
  }
  // 平貼地面的方框
  function frameGround(g, color, size, thick, hgt = 0.08, glow = true) {
    const h = size / 2;
    bx(g, color, size + thick, hgt, thick, 0, 0, h, glow);
    bx(g, color, size + thick, hgt, thick, 0, 0, -h, glow);
    bx(g, color, thick, hgt, size + thick, h, 0, 0, glow);
    bx(g, color, thick, hgt, size + thick, -h, 0, 0, glow);
  }
  // 地面四角 L 型鎖定角標
  function cornersGround(g, color, size, len, thick, hgt = 0.08) {
    const h = size / 2;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      bx(g, color, len, hgt, thick, sx * (h - len / 2), 0, sz * h, true);
      bx(g, color, thick, hgt, len, sx * h, 0, sz * (h - len / 2), true);
    }
  }
  // 沿 +Z 的長條（光束），可分段
  function orientZ(g, dir) {
    _f.copy(dir).normalize();
    const upRef = Math.abs(_f.y) > 0.95 ? ALT_UP : UP;
    _r.crossVectors(upRef, _f).normalize();
    _u.crossVectors(_f, _r).normalize();
    _m.makeBasis(_r, _u, _f);
    g.quaternion.setFromRotationMatrix(_m);
  }

  // ---------- 物件管理 ----------
  function killFx(i) { const e = effects[i]; root.remove(e.g); releaseGroupMeshes(e.g); groupPool.push(e.g); effects.splice(i, 1); }
  function killProj(i) { const p = projectiles[i]; root.remove(p.g); releaseGroupMeshes(p.g); groupPool.push(p.g); projectiles.splice(i, 1); }
  function addFx(e) {
    while (effects.length >= WEAPON_MAX_ACTIVE_FX) { killFx(0); stats.evictedFx++; }
    if (e.delay) e.t = -e.delay;
    root.add(e.g); effects.push(e); stats.spawnedFx++; return e;
  }
  function addProj(p) {
    while (projectiles.length >= WEAPON_MAX_ACTIVE_PROJ) { killProj(0); stats.evictedProj++; }
    root.add(p.g); projectiles.push(p); stats.spawnedProj++; return p;
  }
  const lod = () => { const l = projectiles.length > WEAPON_LOD_PROJ_THRESHOLD; if (l) stats.lodHits++; return l; };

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
    if (lp > WEAPON_LOD_PROJ_THRESHOLD) f *= 1.8;
    if (lp > WEAPON_LOD_PROJ_THRESHOLD * 1.6) f *= 1.6;
    if (lf > WEAPON_MAX_ACTIVE_FX * 0.6) f *= 1.6;
    if (lf > WEAPON_MAX_ACTIVE_FX * 0.85) f *= 2.2;
    return f;
  }
  function spawnTrailParticle(x, y, z, style, dir, vs) {
    if (effects.length >= WEAPON_MAX_ACTIVE_FX - 4) return; // 接近上限時不再生成尾跡，保留命中特效空間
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
  function debris(pos, colors, n, power, size, life, opts = {}) {
    if (lod()) n = Math.max(2, Math.ceil(n * 0.45));
    const grav = opts.gravity ?? 9;
    for (let i = 0; i < n; i++) {
      const g = acquireGroup();
      const s = size * rnd(0.7, 1.25);
      bx(g, colors[i % colors.length], s * (opts.sx ?? 1), s * (opts.flat ? 0.35 : (opts.sy ?? 1)), s * (opts.sz ?? 1), 0, 0, 0, !!opts.glow);
      g.position.copy(pos);
      const a = Math.random() * Math.PI * 2, up = rnd(opts.upMin ?? 0.25, 1.0);
      const sp = power * rnd(0.55, 1.1);
      addFx({ g, t: 0, life: life * rnd(0.75, 1.15), kind: 'debris', frozen: !!opts.frozen, delay: opts.delay || 0,
        vx: Math.cos(a) * sp + (opts.biasX || 0), vy: up * sp * (opts.upMul ?? 1) + (opts.biasY || 0), vz: Math.sin(a) * sp + (opts.biasZ || 0),
        grav, floor: opts.floor, bounce: opts.bounce || 0, rx: rnd(-9, 9), ry: rnd(-9, 9) });
    }
  }
  function groundFrame(pos, color, from, to, life, thick = 0.1, delay = 0, frozen = false) {
    const g = acquireGroup(); frameGround(g, color, 1, thick / Math.max(0.2, from), 0.08, true);
    g.position.set(pos.x, pos.y, pos.z); g.scale.set(from, 1, from);
    addFx({ g, t: 0, life, kind: 'gframe', from, to, frozen, delay });
  }
  function pulseFrame(pos, dir, color, from, to, life, thick = 0.08, frozen = false, delay = 0) {
    const g = acquireGroup(); frameZ(g, color, 1, thick / Math.max(0.2, from), 0, true);
    g.position.copy(pos); orientZ(g, dir); g.scale.set(from, from, 1);
    addFx({ g, t: 0, life, kind: 'pframe', from, to, frozen, delay });
  }
  // 方塊堆成的爆裂團
  function blob(pos, cols, s, life, frozen, opts = {}) {
    const g = acquireGroup(); g.position.copy(pos);
    bx(g, cols[0], s, s, s, 0, 0, 0, true);
    const n = opts.n ?? 6;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (opts.phase || 0);
      const rr = s * rnd(0.45, 0.7), ss = s * rnd(0.45, 0.65);
      bx(g, cols[1 + (i % (cols.length - 1))], ss, ss, ss, Math.cos(a) * rr, Math.sin(a) * rr * 0.8 + s * 0.1, rnd(-0.3, 0.3) * s, true, rnd(0, 1));
    }
    if (opts.smoke) for (let i = 0; i < opts.smoke; i++) { const ss = s * rnd(0.35, 0.5); bx(g, i % 2 ? 0x374151 : 0x1f2937, ss, ss, ss, rnd(-0.6, 0.6) * s, s * rnd(0.5, 0.95), rnd(-0.4, 0.4) * s); }
    addFx({ g, t: 0, life, kind: 'fireball', frozen, delay: opts.delay || 0 });
    return g;
  }

  // =====================================================================
  //  加農砲 cannon
  // =====================================================================
  const CANNON = {
    // 初始：拋物線黑鐵帶橘熱頭重砲彈＋厚灰煙塊尾跡
    '': {
      mode: 'proj', scale: 1.6, speed: 16, minT: 0.22, maxT: 0.5, arc: 1.25, trail: 'smoke', trailStep: 0.55, tailOff: 0.45,
      build(g) {
        bx(g, 0x1f2329, 0.46, 0.46, 0.46, 0, 0, -0.04);               // 黑鐵彈身
        bx(g, 0x374151, 0.34, 0.34, 0.34, 0.1, 0.1, -0.1);            // 金屬高光面
        bx(g, 0x111418, 0.5, 0.5, 0.08, 0, 0, -0.26);                 // 彈底環
        bx(g, 0xf97316, 0.36, 0.36, 0.16, 0, 0, 0.26, true);          // 橘熱彈頭
        bx(g, 0xfde047, 0.22, 0.22, 0.1, 0, 0, 0.38, true);
      },
      muzzle(from, dir, right, up, frozen) {
        const g = acquireGroup(); g.position.copy(from); orientZ(g, dir);
        bx(g, 0xfff7cc, 0.3, 0.3, 0.36, 0, 0, 0.2, true);
        bx(g, 0xfb923c, 0.62, 0.62, 0.22, 0, 0, 0.12, true, Math.PI / 4);
        bx(g, 0xef4444, 0.8, 0.16, 0.12, 0, 0, 0.1, true, 0.35);
        bx(g, 0xef4444, 0.16, 0.8, 0.12, 0, 0, 0.1, true, 0.35);
        bx(g, 0x9ca3af, 0.42, 0.42, 0.42, 0.42, 0.3, -0.05);
        bx(g, 0x6b7280, 0.36, 0.36, 0.36, -0.45, 0.22, -0.1);
        addFx({ g, t: 0, life: 0.16, kind: 'flash', frozen, grow: 0.5 });
      },
      impact(to, dir, frozen, gy) {
        blob(to, [0xfde047, 0xfb923c, 0xf97316, 0xef4444], 0.85, 0.42, frozen, { n: 8, smoke: 3 });
        debris(to, [0x57534e, 0x78716c, 0x44403c, 0xa8a29e], 9, 3.6, 0.2, 0.6, { floor: gy, bounce: 0.3, frozen });
        groundFrame({ x: to.x, y: gy + 0.05, z: to.z }, 0xfb923c, 0.5, 2.2, 0.34, 0.14, 0, frozen);
      },
    },
    // A 超級大砲：巨型熔岩核心攻城砲彈
    a: {
      mode: 'proj', scale: 1.45, speed: 13, minT: 0.3, maxT: 0.62, arc: 1.7, tumble: 0, trail: 'smoke', trailStep: 0.55, tailOff: 0.7,
      build(g) {
        bx(g, 0x292524, 0.78, 0.78, 0.9, 0, 0, -0.05);                 // 巨型黑鐵彈身
        bx(g, 0x44403c, 0.84, 0.2, 0.2, 0, 0, -0.05);                  // 十字加固帶
        bx(g, 0x44403c, 0.2, 0.84, 0.2, 0, 0, -0.05);
        bx(g, 0xdc2626, 0.5, 0.5, 0.5, 0, 0, 0.05, true, Math.PI / 4); // 熔岩核心（露出）
        bx(g, 0xfb923c, 0.3, 0.3, 0.56, 0, 0, 0.05, true);
        bx(g, 0xfef08a, 0.16, 0.16, 0.6, 0, 0, 0.05, true);
        bx(g, 0xea580c, 0.56, 0.56, 0.2, 0, 0, 0.5, true, Math.PI / 4); // 熾熱彈頭
        bx(g, 0xfbbf24, 0.3, 0.3, 0.14, 0, 0, 0.66, true);
        bx(g, 0xf97316, 0.26, 0.26, 0.16, 0, 0, -0.56, true);           // 尾端烈焰核心（煙尾改為世界空間動態煙團）
      },
      muzzle(from, dir, right, up, frozen) {
        const g = acquireGroup(); g.position.copy(from); orientZ(g, dir);
        bx(g, 0xfffbeb, 0.42, 0.42, 0.5, 0, 0, 0.26, true);
        bx(g, 0xfbbf24, 0.8, 0.8, 0.26, 0, 0, 0.14, true, Math.PI / 4);
        bx(g, 0xf97316, 1.1, 1.1, 0.16, 0, 0, 0.06, true);
        for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const m = bx(g, 0xef4444, 0.14, 0.5, 0.12, 0, 0, 0.1, true); m.position.set(Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0.1); m.rotation.z = a - Math.PI / 2; }
        bx(g, 0x292524, 0.5, 0.5, 0.5, 0.6, 0.55, -0.2);
        bx(g, 0x1c1917, 0.44, 0.44, 0.44, -0.62, 0.5, -0.25);
        addFx({ g, t: 0, life: 0.22, kind: 'flash', frozen, grow: 0.6 });
      },
      impact(to, dir, frozen, gy) {
        blob(to, [0xfffbeb, 0xfde047, 0xfb923c], 0.8, 0.55, frozen, { n: 6 });
        const outer = blob({ x: to.x, y: to.y + 0.15, z: to.z }, [0xf97316, 0xef4444, 0xdc2626, 0xb91c1c], 1.25, 0.62, frozen, { n: 9, smoke: 5, phase: 0.4 });
        debris(to, [0x1c1917, 0x292524, 0x44403c, 0x7c2d12], 12, 5.2, 0.28, 0.8, { floor: gy, bounce: 0.25, frozen });
        groundFrame({ x: to.x, y: gy + 0.05, z: to.z }, 0xfb923c, 0.8, 4.2, 0.5, 0.26, 0, frozen);
        groundFrame({ x: to.x, y: gy + 0.05, z: to.z }, 0xfde047, 0.5, 3.0, 0.42, 0.16, 0.06, frozen);
      },
    },
    // B 定時塔：空中翻滾的青環紅燈方形定時炸彈
    b: {
      mode: 'proj', scale: 1.45, speed: 15, minT: 0.26, maxT: 0.55, arc: 1.4, tumble: 7, trail: 'smokeW', trailStep: 0.6, tailOff: 0.5,
      build(g) {
        const body = sub(g); body.name = 'spin';
        bx(body, 0x334155, 0.56, 0.56, 0.56);                         // 方形彈體
        bx(body, 0x475569, 0.6, 0.12, 0.6, 0, 0, 0);
        bx(body, 0x22d3ee, 0.62, 0.1, 0.62, 0, 0.0, 0, true);         // 青色環帶（水平）
        bx(body, 0x22d3ee, 0.1, 0.62, 0.62, 0, 0, 0, true);           // 青色環帶（垂直）
        bx(body, 0xef4444, 0.18, 0.18, 0.18, 0, 0.36, 0, true);       // 頂部紅燈
        bx(body, 0xfca5a5, 0.09, 0.09, 0.09, 0, 0.44, 0, true);
        bx(body, 0x94a3b8, 0.1, 0.14, 0.1, 0.12, 0.33, 0.12);         // 引信座
      },
      spinAxis: 'x',
      muzzle(from, dir, right, up, frozen) {
        const g = acquireGroup(); g.position.copy(from); orientZ(g, dir);
        bx(g, 0xecfeff, 0.24, 0.24, 0.24, 0, 0, 0.12, true);
        frameZ(g, 0x22d3ee, 0.7, 0.07, 0.16);
        frameZ(g, 0xef4444, 1.0, 0.06, 0.3);
        bx(g, 0xef4444, 0.14, 0.14, 0.14, 0, 0.56, 0.3, true);
        addFx({ g, t: 0, life: 0.16, kind: 'flash', frozen, grow: 0.5 });
      },
      impact(to, dir, frozen, gy) {
        // 紅橘引爆十字烈焰：四向長條火焰＋中央方塊
        const g = acquireGroup(); g.position.copy(to);
        bx(g, 0xfff7cc, 0.44, 0.44, 0.44, 0, 0, 0, true);
        bx(g, 0xf97316, 1.9, 0.3, 0.3, 0, 0, 0, true);
        bx(g, 0xf97316, 0.3, 1.9, 0.3, 0, 0, 0, true);
        bx(g, 0xef4444, 1.3, 0.26, 0.26, 0, 0, 0, true, Math.PI / 4);
        bx(g, 0xef4444, 0.26, 1.3, 0.26, 0, 0, 0, true, Math.PI / 4);
        bx(g, 0xfbbf24, 0.36, 0.36, 0.2, 0.95, 0, 0, true, Math.PI / 4);
        bx(g, 0xfbbf24, 0.36, 0.36, 0.2, -0.95, 0, 0, true, Math.PI / 4);
        bx(g, 0xfbbf24, 0.36, 0.36, 0.2, 0, 0.95, 0, true, Math.PI / 4);
        bx(g, 0xfb923c, 0.3, 0.3, 0.3, 0, -0.9, 0, true, Math.PI / 4);
        addFx({ g, t: 0, life: 0.4, kind: 'fireball', frozen });
        debris(to, [0xfbbf24, 0xf97316, 0xef4444, 0x334155], 8, 4.0, 0.16, 0.5, { glow: true, gravity: 5, frozen });
        groundFrame({ x: to.x, y: gy + 0.05, z: to.z }, 0x22d3ee, 0.6, 2.6, 0.36, 0.12, 0, frozen);
      },
    },
    // C 散射炮：扇形齊射紫色子母集束彈
    c: {
      mode: 'proj', scale: 1.35, speed: 17, minT: 0.24, maxT: 0.5, arc: 0.9, trail: 'smoke', trailStep: 0.6, tailOff: 0.5,
      fan: [-2.0, -1.0, 0, 1.0, 2.0], fanDepth: [-0.5, 0.35, -0.2, 0.45, -0.45], fanArc: [0.7, 1.0, 1.25, 1.0, 0.7],
      build(g) {
        bx(g, 0x7e22ce, 0.3, 0.3, 0.42, 0, 0, -0.02);                  // 紫色彈身
        bx(g, 0xa855f7, 0.22, 0.22, 0.16, 0, 0, 0.26, true);           // 亮紫彈頭
        bx(g, 0xe9d5ff, 0.1, 0.1, 0.08, 0, 0, 0.37, true);
        bx(g, 0x581c87, 0.34, 0.06, 0.14, 0, 0, -0.2);                 // 尾翼
        bx(g, 0x581c87, 0.06, 0.34, 0.14, 0, 0, -0.2);
        bx(g, 0xc084fc, 0.12, 0.12, 0.3, 0, 0, -0.42, true);           // 紫色尾焰
      },
      muzzle(from, dir, right, up, frozen) {
        const g = acquireGroup(); g.position.copy(from); orientZ(g, dir);
        bx(g, 0xfaf5ff, 0.26, 0.26, 0.26, 0, 0, 0.14, true);
        for (let i = -2; i <= 2; i++) { const m = bx(g, i % 2 ? 0xc084fc : 0xa855f7, 0.1, 0.1, 0.6, 0, 0, 0.34, true); m.rotation.y = i * 0.32; m.position.x = i * 0.16; }
        bx(g, 0x7e22ce, 0.7, 0.7, 0.1, 0, 0, 0.06, true, Math.PI / 4);
        addFx({ g, t: 0, life: 0.16, kind: 'flash', frozen, grow: 0.5 });
      },
      impact(to, dir, frozen, gy) {
        blob(to, [0xf5d0fe, 0xc084fc, 0xa855f7, 0xfb923c], 0.36, 0.34, frozen, { n: 5 });
        debris(to, [0xc084fc, 0xfb923c, 0xe9d5ff], 5, 2.8, 0.12, 0.4, { glow: true, gravity: 6, frozen });
        groundFrame({ x: to.x, y: gy + 0.05, z: to.z }, 0xc084fc, 0.3, 1.3, 0.3, 0.1, 0, frozen);
      },
    },
    // D 推推炮：三層遞增鮮紅立體方框衝擊推牆
    d: {
      mode: 'proj', scale: 1.35, speed: 18, minT: 0.2, maxT: 0.42, arc: 0, trail: 'smokeW', trailStep: 0.7, tailOff: 0.6,
      build(g) {
        frameZ(g, 0xfecaca, 0.62, 0.09, 0.5, true, 0.12);              // 前層（最大在前？遞增：後小前大）
        frameZ(g, 0xef4444, 1.0, 0.11, 0.0, true, 0.14);
        frameZ(g, 0xb91c1c, 1.4, 0.13, -0.5, true, 0.16);
        // 連結三層的紅色縱樑
        for (const [x, y] of [[0.31, 0.31], [-0.31, 0.31], [0.31, -0.31], [-0.31, -0.31]]) bx(g, 0xdc2626, 0.06, 0.06, 1.0, x * 1.6, y * 1.6, 0.0, true);
        bx(g, 0xfff1f2, 0.2, 0.2, 0.2, 0, 0, 0.56, true, Math.PI / 4);  // 中心推力核心
        // 前衝氣浪方塊
        const air = [[0.5, 0.3, 0.95], [-0.55, -0.2, 1.05], [0.1, -0.5, 1.25], [-0.2, 0.55, 1.15], [0.7, -0.45, 0.85], [-0.75, 0.4, 0.9]];
        air.forEach(([x, y, z], i) => bx(g, i % 2 ? 0xffffff : 0xfecdd3, 0.14, 0.14, 0.3, x, y, z, true));
      },
      muzzle(from, dir, right, up, frozen) {
        const g = acquireGroup(); g.position.copy(from); orientZ(g, dir);
        bx(g, 0xb91c1c, 1.1, 1.1, 0.12, 0, 0, 0.05);                   // 紅推板
        bx(g, 0xef4444, 0.8, 0.8, 0.14, 0, 0, 0.12, true);
        bx(g, 0xfecaca, 0.4, 0.4, 0.16, 0, 0, 0.2, true);
        for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2; bx(g, 0xffffff, 0.16, 0.16, 0.4, Math.cos(a) * 0.7, Math.sin(a) * 0.7, 0.3, true); }
        addFx({ g, t: 0, life: 0.16, kind: 'flash', frozen, grow: 0.4 });
      },
      impact(to, dir, frozen, gy) {
        // 推牆撞上目標：大方框衝擊＋向前飛散的氣浪與推力箭頭
        pulseFrame(to, dir, 0xef4444, 0.8, 2.6, 0.36, 0.16, frozen);
        pulseFrame(to, dir, 0xfecaca, 0.5, 1.8, 0.3, 0.1, frozen, 0.05);
        const g = acquireGroup(); g.position.copy(to); orientZ(g, dir);
        for (let i = -1; i <= 1; i++) {
          bx(g, 0xf87171, 0.5, 0.12, 0.12, i * 0.1, i * 0.42, 0.3 + Math.abs(i) * -0.1, true, 0.7);
          bx(g, 0xf87171, 0.5, 0.12, 0.12, i * 0.1, i * 0.42, 0.3 + Math.abs(i) * -0.1, true, -0.7);
        }
        addFx({ g, t: 0, life: 0.3, kind: 'flash', frozen, grow: 0.8 });
        debris(to, [0xffffff, 0xfecdd3, 0xfca5a5], 9, 3.6, 0.16, 0.42, { glow: true, gravity: 1, biasX: dir.x * 2.6, biasZ: dir.z * 2.6, frozen });
      },
    },
  };

  // =====================================================================
  //  狙擊雷射塔 sniper
  // =====================================================================
  const SNIPER = {
    // 初始：細銳亮紅光束＋立體準星十字命中閃光
    '': {
      mode: 'beam', scale: 1.2, life: 0.16,
      build(g, L) {
        bx(g, 0xfecaca, 0.06, 0.06, L, 0, 0, L / 2, true);             // 白紅芯線
        bx(g, 0xef4444, 0.12, 0.12, L, 0, 0, L / 2, true);             // 亮紅光束
        bx(g, 0xb91c1c, 0.2, 0.025, L * 0.92, 0, 0, L / 2, true);      // 外側細光刃（水平）
        bx(g, 0xb91c1c, 0.025, 0.2, L * 0.92, 0, 0, L / 2, true);      // 外側細光刃（垂直）
      },
      muzzle(from, dir, right, up, frozen) {
        const g = acquireGroup(); g.position.copy(from); orientZ(g, dir);
        bx(g, 0xfff1f2, 0.16, 0.16, 0.16, 0, 0, 0.06, true);           // 紅色凝光點
        bx(g, 0xef4444, 0.3, 0.3, 0.3, 0, 0, 0.02, true, Math.PI / 4, 0, Math.PI / 4);
        bx(g, 0xfca5a5, 0.5, 0.04, 0.04, 0, 0, 0.04, true);
        bx(g, 0xfca5a5, 0.04, 0.5, 0.04, 0, 0, 0.04, true);
        addFx({ g, t: 0, life: 0.14, kind: 'flash', frozen, grow: 0.3 });
      },
      impact(to, dir, frozen, gy) {
        // 立體準星：面向鏡頭方向的十字＋四角刻度＋中心點
        const g = acquireGroup(); g.position.copy(to);
        bx(g, 0xfff1f2, 0.2, 0.2, 0.2, 0, 0, 0, true);
        bx(g, 0xef4444, 1.6, 0.09, 0.09, 0, 0, 0, true);
        bx(g, 0xef4444, 0.09, 1.6, 0.09, 0, 0, 0, true);
        bx(g, 0xfca5a5, 0.09, 0.09, 1.6, 0, 0, 0, true);
        const ring = sub(g); ring.rotation.x = Math.PI / 2; frameZ(ring, 0xf87171, 0.9, 0.06, 0);
        for (const [x, y] of [[0.58, 0.58], [-0.58, 0.58], [0.58, -0.58], [-0.58, -0.58]]) {
          bx(g, 0xfecaca, 0.26, 0.06, 0.06, x, y, 0, true);
          bx(g, 0xfecaca, 0.06, 0.26, 0.06, x, y, 0, true);
        }
        addFx({ g, t: 0, life: 0.3, kind: 'flash', frozen, grow: 0.35 });
        debris(to, [0xfecaca, 0xef4444, 0xffffff], 6, 2.6, 0.09, 0.3, { glow: true, gravity: 2, frozen });
      },
    },
    // A 貫穿死光：雙層超粗青白電磁軌道砲柱＋螺旋方塊電弧
    a: {
      mode: 'beam', scale: 1.2, life: 0.26,
      build(g, L) {
        bx(g, 0xffffff, 0.22, 0.22, L, 0, 0, L / 2, true);             // 白芯
        bx(g, 0xa5f3fc, 0.4, 0.4, L, 0, 0, L / 2, true, Math.PI / 4);  // 內層青白
        bx(g, 0x22d3ee, 0.62, 0.62, L, 0, 0, L / 2, true);             // 外層粗柱
        bx(g, 0x0891b2, 0.74, 0.1, L * 0.98, 0, 0, L / 2, true);
        bx(g, 0x0891b2, 0.1, 0.74, L * 0.98, 0, 0, L / 2, true);
        // 螺旋方塊電弧
        const n = Math.max(6, Math.floor(L / 0.38));
        for (let i = 0; i < n; i++) {
          const z = (i + 0.5) * (L / n), a = i * 0.9, rr = 0.56;
          bx(g, i % 3 === 0 ? 0xecfeff : 0x67e8f9, 0.16, 0.16, 0.2, Math.cos(a) * rr, Math.sin(a) * rr, z, true, a);
          if (i % 2 === 0) bx(g, 0xcffafe, 0.12, 0.12, 0.16, Math.cos(a + Math.PI) * rr, Math.sin(a + Math.PI) * rr, z, true, a);
        }
      },
      muzzle(from, dir, right, up, frozen) {
        const g = acquireGroup(); g.position.copy(from); orientZ(g, dir);
        bx(g, 0xffffff, 0.36, 0.36, 0.36, 0, 0, 0.1, true);
        bx(g, 0x67e8f9, 0.7, 0.7, 0.2, 0, 0, 0.05, true, Math.PI / 4);
        frameZ(g, 0x22d3ee, 1.1, 0.09, 0.12);
        frameZ(g, 0xa5f3fc, 1.5, 0.07, 0.3);
        for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; bx(g, 0xecfeff, 0.12, 0.34, 0.12, Math.cos(a) * 0.8, Math.sin(a) * 0.8, 0.2, true, a); }
        addFx({ g, t: 0, life: 0.2, kind: 'flash', frozen, grow: 0.4 });
      },
      impact(to, dir, frozen, gy) {
        // 貫穿殘影：穿過目標繼續延伸的青白殘柱＋前後噴出火花
        const g = acquireGroup(); g.position.copy(to); orientZ(g, dir);
        bx(g, 0xffffff, 0.26, 0.26, 2.4, 0, 0, 1.0, true);
        bx(g, 0x67e8f9, 0.5, 0.5, 2.0, 0, 0, 0.9, true, Math.PI / 4);
        bx(g, 0xecfeff, 0.9, 0.9, 0.9, 0, 0, 0, true, Math.PI / 4, 0, Math.PI / 4);
        addFx({ g, t: 0, life: 0.3, kind: 'pierce', frozen });
        debris(to, [0xecfeff, 0x67e8f9, 0x22d3ee, 0xffffff], 12, 4.2, 0.12, 0.4, { glow: true, gravity: 2, biasX: dir.x * 3.0, biasZ: dir.z * 3.0, frozen });
        debris(to, [0xa5f3fc, 0xffffff], 5, 2.6, 0.1, 0.34, { glow: true, gravity: 2, biasX: -dir.x * 1.6, biasZ: -dir.z * 1.6, frozen });
        pulseFrame(to, dir, 0xa5f3fc, 0.6, 2.2, 0.32, 0.1, frozen);
      },
    },
    // B 獵王狙擊：高速穿甲金黑長釘彈＋多道同心音爆方環
    b: {
      mode: 'proj', scale: 1.25, speed: 70, minT: 0.06, maxT: 0.16, trail: 'sniper', trailStep: 0.45, tailOff: 0.9,
      build(g) {
        bx(g, 0x111827, 0.16, 0.16, 1.1, 0, 0, -0.2);                  // 黑色長釘身
        bx(g, 0xfacc15, 0.1, 0.1, 1.12, 0.05, 0.05, -0.2, true);       // 金色稜線
        bx(g, 0xfde047, 0.12, 0.12, 0.26, 0, 0, 0.5, true);            // 金色尖頭
        bx(g, 0xfffbeb, 0.06, 0.06, 0.16, 0, 0, 0.7, true);
        bx(g, 0x1f2937, 0.3, 0.06, 0.2, 0, 0, -0.7);                   // 尾翼
        bx(g, 0x1f2937, 0.06, 0.3, 0.2, 0, 0, -0.7);
        bx(g, 0xfbbf24, 0.2, 0.2, 0.06, 0, 0, -0.78);
      },
      muzzle(from, dir, right, up, frozen) {
        const g = acquireGroup(); g.position.copy(from); orientZ(g, dir);
        bx(g, 0xfffbeb, 0.18, 0.18, 0.5, 0, 0, 0.26, true);
        bx(g, 0xfacc15, 0.5, 0.1, 0.1, 0, 0, 0.1, true);
        bx(g, 0xfacc15, 0.1, 0.5, 0.1, 0, 0, 0.1, true);
        frameZ(g, 0xffffff, 0.8, 0.05, 0.2);
        frameZ(g, 0xe2e8f0, 1.15, 0.05, 0.42);
        addFx({ g, t: 0, life: 0.12, kind: 'flash', frozen, grow: 0.5 });
      },
      impact(to, dir, frozen, gy) {
        // 血紅暴擊 X 爆裂
        const g = acquireGroup(); g.position.copy(to);
        bx(g, 0xdc2626, 2.1, 0.26, 0.2, 0, 0, 0, true, Math.PI / 4);
        bx(g, 0xdc2626, 2.1, 0.26, 0.2, 0, 0, 0, true, -Math.PI / 4);
        bx(g, 0xf87171, 1.5, 0.11, 0.24, 0, 0, 0.02, true, Math.PI / 4);
        bx(g, 0xf87171, 1.5, 0.11, 0.24, 0, 0, 0.02, true, -Math.PI / 4);
        bx(g, 0xfff1f2, 0.3, 0.3, 0.3, 0, 0, 0, true, Math.PI / 4);
        for (const [x, y] of [[0.86, 0.86], [-0.86, 0.86], [0.86, -0.86], [-0.86, -0.86]]) bx(g, 0x991b1b, 0.22, 0.22, 0.22, x, y, 0, true);
        addFx({ g, t: 0, life: 0.34, kind: 'flash', frozen, grow: 0.45 });
        pulseFrame(to, new THREE.Vector3(0, 0, 1), 0xffffff, 0.4, 1.9, 0.26, 0.06, frozen);
        debris(to, [0xfacc15, 0x111827, 0xef4444], 7, 3.4, 0.11, 0.36, { gravity: 5, biasX: dir.x * 1.5, biasZ: dir.z * 1.5, frozen });
      },
    },
    // C 棱鏡灼燒：紫色折射稜鏡光束
    c: {
      mode: 'beam', scale: 1.2, life: 0.3,
      build(g, L) {
        bx(g, 0xf5d0fe, 0.1, 0.1, L, 0, 0, L / 2, true);               // 軸心
        const n = Math.max(4, Math.floor(L / 0.75));
        const cols = [0xa855f7, 0xc084fc, 0x7e22ce, 0xd8b4fe];
        for (let i = 0; i < n; i++) {
          const z = (i + 0.5) * (L / n), seg = (L / n) * 0.82;
          const s = sub(g); s.position.z = z; s.rotation.z = (i % 2 ? Math.PI / 4 : 0) + i * 0.2;
          bx(s, cols[i % 4], 0.34, 0.34, seg, 0, 0, 0, true);          // 菱柱折射光段
          bx(s, 0xf0abfc, 0.4, 0.06, seg * 0.9, 0, 0, 0, true);        // 稜面亮邊
          bx(s, 0xf0abfc, 0.06, 0.4, seg * 0.9, 0, 0, 0, true);
          bx(s, 0xfde68a, 0.12, 0.12, 0.08, 0, 0, seg / 2, true, Math.PI / 4); // 折射節點（金）
        }
      },
      muzzle(from, dir, right, up, frozen) {
        const g = acquireGroup(); g.position.copy(from); orientZ(g, dir);
        bx(g, 0xe9d5ff, 0.34, 0.34, 0.5, 0, 0, 0.2, true, 0, 0, Math.PI / 4); // 稜鏡頭
        bx(g, 0xa855f7, 0.5, 0.5, 0.2, 0, 0, 0.02, true, Math.PI / 4);
        for (let i = 0; i < 3; i++) { const m = bx(g, [0xf0abfc, 0xfde68a, 0xc084fc][i], 0.06, 0.06, 0.6, 0, 0, 0.4, true); m.rotation.y = (i - 1) * 0.4; m.rotation.x = (i - 1) * 0.25; }
        addFx({ g, t: 0, life: 0.22, kind: 'flash', frozen, grow: 0.3 });
      },
      impact(to, dir, frozen, gy) {
        // 紫金熱焰殘留灼燒方塊：目標身上附著燃燒的紫色方塊與金色火舌
        const g = acquireGroup(); g.position.copy(to);
        bx(g, 0xf5d0fe, 0.36, 0.36, 0.36, 0, 0, 0, true, Math.PI / 4, 0, Math.PI / 4);
        const pts = [[0.4, 0.2, 0.1], [-0.36, 0.3, -0.1], [0.1, 0.5, 0.2], [-0.15, -0.3, 0.3], [0.35, -0.25, -0.2], [-0.4, -0.05, 0.15]];
        pts.forEach(([x, y, z], i) => {
          bx(g, i % 2 ? 0xa855f7 : 0x7e22ce, 0.24, 0.24, 0.24, x, y, z, true, rnd(0, 1));
          bx(g, i % 2 ? 0xfbbf24 : 0xfde047, 0.12, 0.34, 0.12, x, y + 0.26, z, true);
        });
        addFx({ g, t: 0, life: 0.6, kind: 'burn', frozen });
        debris(to, [0xc084fc, 0xfbbf24, 0xf0abfc], 7, 2.2, 0.12, 0.5, { glow: true, gravity: -1.2, frozen });
      },
    },
    // D 衛星定位塔：細紅標定雷射＋高空衛星軌道光柱
    d: {
      mode: 'beam', scale: 1.2, life: 0.2, orbital: true,
      build(g, L) {
        bx(g, 0xf87171, 0.045, 0.045, L, 0, 0, L / 2, true);           // 細紅標定雷射
        const n = Math.max(3, Math.floor(L / 1.1));
        for (let i = 0; i < n; i++) bx(g, 0xfecaca, 0.1, 0.1, 0.1, 0, 0, (i + 0.5) * (L / n), true); // 標定節點
      },
      muzzle(from, dir, right, up, frozen) {
        const g = acquireGroup(); g.position.copy(from); orientZ(g, dir);
        bx(g, 0xfecaca, 0.14, 0.14, 0.14, 0, 0, 0.05, true);
        frameZ(g, 0xef4444, 0.46, 0.05, 0.08);
        bx(g, 0xef4444, 0.7, 0.03, 0.03, 0, 0, 0.08, true);
        addFx({ g, t: 0, life: 0.18, kind: 'flash', frozen, grow: 0.2 });
      },
      impact(to, dir, frozen, gy) {
        // 鎖定方框（地面）＋目標身上的鎖定角標
        const lg = acquireGroup(); lg.position.set(to.x, gy + 0.05, to.z);
        cornersGround(lg, 0xef4444, 2.0, 0.55, 0.1);
        frameGround(lg, 0xfca5a5, 1.3, 0.05, 0.05, true);
        addFx({ g: lg, t: 0, life: 0.6, kind: 'lock', frozen });
        // 高空衛星軌道紅白光柱：由上往下
        const col = acquireGroup(); col.position.copy(to);
        const H = 4.6;
        bx(col, 0xffffff, 0.26, H, 0.26, 0, H / 2 + 0.2, 0, true);
        bx(col, 0xfecaca, 0.5, H, 0.5, 0, H / 2 + 0.2, 0, true);
        bx(col, 0xef4444, 0.8, H, 0.12, 0, H / 2 + 0.2, 0, true);
        bx(col, 0xef4444, 0.12, H, 0.8, 0, H / 2 + 0.2, 0, true);
        for (let i = 0; i < 4; i++) { const rg = sub(col); rg.position.y = 0.9 + i * 1.15; rg.rotation.x = Math.PI / 2; frameZ(rg, i % 2 ? 0xffffff : 0xfca5a5, 1.2 + i * 0.12, 0.08, 0); }
        bx(col, 0xffffff, 0.9, 0.3, 0.9, 0, H + 0.3, 0, true);        // 衛星端發射口
        bx(col, 0x94a3b8, 1.6, 0.1, 0.5, 0, H + 0.45, 0);
        addFx({ g: col, t: 0, life: 0.55, kind: 'orbital', frozen });
        blob({ x: to.x, y: gy + 0.35, z: to.z }, [0xffffff, 0xfecaca, 0xf87171, 0xef4444], 0.5, 0.45, frozen, { n: 6 });
        groundFrame({ x: to.x, y: gy + 0.05, z: to.z }, 0xfca5a5, 0.6, 3.0, 0.45, 0.14, 0.05, frozen);
        debris(to, [0xffffff, 0xfecaca, 0xef4444], 8, 3.4, 0.13, 0.45, { glow: true, gravity: 4, frozen });
      },
    },
  };

  // =====================================================================
  //  噴火槍 flamethrower
  // =====================================================================
  const FLAME = {
    // 初始：寬扇形翻滾的橘黃體素火焰方塊錐
    '': {
      mode: 'stream', scale: 1.15, life: 0.42, growT: 0.16,
      build(g, L) {
        const steps = 9;
        for (let i = 0; i < steps; i++) {
          const k = (i + 0.5) / steps, z = k * L;
          const w = 0.25 + k * 1.7;                                    // 扇形展開
          const cnt = 1 + Math.floor(k * 4);
          for (let j = 0; j < cnt; j++) {
            const x = cnt === 1 ? 0 : (j / (cnt - 1) - 0.5) * w;
            const y = Math.sin(i * 1.7 + j * 2.3) * 0.18 * k + k * 0.25;
            const s = 0.22 + k * 0.34 + ((i + j) % 3) * 0.04;
            const c = k < 0.3 ? 0xfef08a : k < 0.55 ? 0xfbbf24 : k < 0.8 ? 0xfb923c : (j % 2 ? 0xf97316 : 0xef4444);
            bx(g, c, s, s, s, x, y, z, true, (i + j) * 0.45, i * 0.3);
          }
        }
        // 升騰黑灰餘燼煙粒
        for (let i = 0; i < 5; i++) { const k = 0.45 + i * 0.13; bx(g, i % 2 ? 0x374151 : 0x4b5563, 0.2, 0.2, 0.2, (i % 2 ? 0.3 : -0.35) * k * 2, 0.55 + i * 0.22, k * L, false, i * 0.6); }
      },
      muzzle(from, dir, right, up, frozen) {
        const g = acquireGroup(); g.position.copy(from); orientZ(g, dir);
        bx(g, 0xfffbeb, 0.3, 0.3, 0.3, 0, 0, 0.12, true);
        bx(g, 0xfbbf24, 0.5, 0.5, 0.2, 0, 0, 0.06, true, Math.PI / 4);
        addFx({ g, t: 0, life: 0.14, kind: 'flash', frozen, grow: 0.3 });
      },
      impact(to, dir, frozen, gy) {
        // 火焰錐末端包覆目標：翻滾火團＋往上飄的餘燼
        blob(to, [0xfef08a, 0xfbbf24, 0xfb923c, 0xf97316], 0.6, 0.4, frozen, { n: 7 });
        debris({ x: to.x, y: to.y + 0.2, z: to.z }, [0x4b5563, 0x374151, 0xfb923c, 0xfde047], 8, 1.6, 0.16, 0.6, { glow: false, gravity: -1.5, upMul: 1.4, frozen });
      },
    },
    // A 爆燃推力：雙噴射引擎高壓螺旋渦輪烈焰流
    a: {
      mode: 'stream', scale: 1.15, life: 0.4, growT: 0.14,
      build(g, L) {
        const n = 16;
        for (let i = 0; i < n; i++) {
          const k = (i + 0.5) / n, z = k * L, a = i * 0.95, rr = 0.16 + k * 0.42;
          for (const s of [0, Math.PI]) {
            const c = k < 0.35 ? 0xfff7ed : k < 0.7 ? 0xfdba74 : 0xf97316;
            bx(g, s ? (k < 0.5 ? 0xfed7aa : 0xef4444) : c, 0.22 + k * 0.12, 0.22 + k * 0.12, 0.3, Math.cos(a + s) * rr, Math.sin(a + s) * rr, z, true, a);
          }
        }
        // 中央高壓白熱芯
        bx(g, 0xffffff, 0.12, 0.12, L * 0.9, 0, 0, L * 0.45, true);
        // 雙引擎噴口環
        for (const s of [-1, 1]) { const rg = sub(g); rg.position.set(s * 0.28, 0, 0.1); frameZ(rg, 0xf97316, 0.42, 0.06, 0); }
      },
      muzzle(from, dir, right, up, frozen) {
        const g = acquireGroup(); g.position.copy(from); orientZ(g, dir);
        for (const s of [-1, 1]) {
          bx(g, 0xfffbeb, 0.26, 0.26, 0.3, s * 0.28, 0, 0.16, true);
          bx(g, 0xfb923c, 0.44, 0.44, 0.14, s * 0.28, 0, 0.04, true, Math.PI / 4);
        }
        frameZ(g, 0xffffff, 1.1, 0.06, 0.3);                           // 氣浪推擊白環
        addFx({ g, t: 0, life: 0.16, kind: 'flash', frozen, grow: 0.4 });
      },
      impact(to, dir, frozen, gy) {
        pulseFrame(to, dir, 0xffffff, 0.6, 2.4, 0.32, 0.08, frozen);   // 氣浪推擊白環
        pulseFrame(to, dir, 0xfdba74, 0.4, 1.6, 0.28, 0.08, frozen, 0.05);
        blob(to, [0xfff7ed, 0xfdba74, 0xf97316, 0xef4444], 0.5, 0.36, frozen, { n: 6 });
        debris(to, [0xfde047, 0xfb923c, 0xffffff], 12, 4.0, 0.09, 0.45, { glow: true, gravity: 3, biasX: dir.x * 2.0, biasZ: dir.z * 2.0, frozen });
      },
    },
    // B 煉獄焦土：拋射黏稠暗紅熔岩漿塊
    b: {
      mode: 'proj', scale: 1.7, speed: 13, minT: 0.26, maxT: 0.5, arc: 1.2, tumble: 4, trail: 'fire', trailStep: 0.55, tailOff: 0.5,
      build(g) {
        const body = sub(g); body.name = 'spin';
        bx(body, 0x7f1d1d, 0.5, 0.42, 0.56);                          // 暗紅熔岩外殼
        bx(body, 0x991b1b, 0.36, 0.5, 0.4, 0.08, 0.04, -0.06);
        bx(body, 0xdc2626, 0.3, 0.3, 0.3, -0.1, 0.12, 0.12, true);    // 裂縫透出岩漿
        bx(body, 0xf97316, 0.18, 0.18, 0.18, 0.14, -0.1, 0.18, true);
        bx(body, 0xfbbf24, 0.1, 0.1, 0.1, -0.16, -0.12, -0.14, true);
        bx(body, 0x7f1d1d, 0.2, 0.26, 0.2, 0.02, -0.3, -0.1);         // 下垂黏稠滴
        bx(body, 0x991b1b, 0.12, 0.2, 0.12, 0.04, -0.5, -0.12);
      },
      spinAxis: 'z',
      muzzle(from, dir, right, up, frozen) {
        const g = acquireGroup(); g.position.copy(from); orientZ(g, dir);
        bx(g, 0x991b1b, 0.4, 0.4, 0.3, 0, 0, 0.12, true);
        bx(g, 0xdc2626, 0.26, 0.26, 0.26, 0, 0.1, 0.26, true);
        bx(g, 0xf97316, 0.14, 0.14, 0.14, 0.1, 0.2, 0.34, true);
        for (let i = 0; i < 3; i++) bx(g, 0x7f1d1d, 0.12, 0.2, 0.12, (i - 1) * 0.22, -0.3 - i * 0.05, 0.1);
        addFx({ g, t: 0, life: 0.18, kind: 'flash', frozen, grow: 0.3 });
      },
      impact(to, dir, frozen, gy) {
        // 地面燃燒熔岩焦土方格＋升騰火舌
        const g = acquireGroup(); g.position.set(to.x, gy + 0.04, to.z);
        const cells = [[0, 0], [0.42, 0], [-0.42, 0], [0, 0.42], [0, -0.42], [0.42, 0.42], [-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.84, 0.1], [-0.8, -0.15], [0.1, 0.82], [-0.12, -0.84]];
        cells.forEach(([x, z], i) => {
          bx(g, i % 3 === 0 ? 0x450a0a : 0x3b2f2a, 0.4, 0.08, 0.4, x, 0, z);       // 焦土格
          if (i % 2 === 0) bx(g, i % 4 === 0 ? 0xdc2626 : 0xea580c, 0.26, 0.06, 0.26, x, 0.05, z, true); // 熔岩裂縫
        });
        addFx({ g, t: 0, life: 0.9, kind: 'scorch', frozen });
        const fl = acquireGroup(); fl.position.set(to.x, gy + 0.1, to.z);
        const tongues = [[0, 0, 0.9], [0.4, 0.2, 0.6], [-0.35, -0.2, 0.7], [0.15, -0.4, 0.5], [-0.2, 0.4, 0.55]];
        tongues.forEach(([x, z, h], i) => {
          const hh = h * 0.62;
          bx(fl, i % 2 ? 0xb91c1c : 0xdc2626, 0.2, hh, 0.2, x * 1.6, hh / 2, z * 1.6 - 0.2, true);
          bx(fl, i % 2 ? 0xf97316 : 0xfbbf24, 0.1, hh * 0.6, 0.1, x * 1.6, hh * 0.45, z * 1.6 - 0.2, true);
          bx(fl, 0xfb923c, 0.12, 0.12, 0.12, x * 1.6 + 0.05, hh + 0.12, z * 1.6 - 0.2, true, 0.5);
        });
        addFx({ g: fl, t: 0, life: 0.7, kind: 'flame', frozen });
        debris({ x: to.x, y: gy + 0.2, z: to.z }, [0x7f1d1d, 0xdc2626, 0xf97316], 8, 3.0, 0.18, 0.55, { floor: gy + 0.05, bounce: 0.2, frozen });
      },
    },
    // C 藍焰熔爐：極細超高溫藍白等離子噴流
    c: {
      mode: 'stream', scale: 1.15, life: 0.36, growT: 0.1,
      build(g, L) {
        bx(g, 0xffffff, 0.07, 0.07, L, 0, 0, L / 2, true);             // 白熱芯
        bx(g, 0xbfdbfe, 0.14, 0.14, L, 0, 0, L / 2, true, Math.PI / 4);
        bx(g, 0x3b82f6, 0.22, 0.05, L * 0.96, 0, 0, L / 2, true);      // 藍色外鞘
        bx(g, 0x3b82f6, 0.05, 0.22, L * 0.96, 0, 0, L / 2, true);
        const n = Math.max(4, Math.floor(L / 0.7));
        for (let i = 0; i < n; i++) {                                  // 沿線菱形節點
          const z = (i + 0.5) * (L / n);
          bx(g, i % 2 ? 0x93c5fd : 0xdbeafe, 0.2, 0.2, 0.1, 0, 0, z, true, Math.PI / 4);
        }
      },
      muzzle(from, dir, right, up, frozen) {
        const g = acquireGroup(); g.position.copy(from); orientZ(g, dir);
        bx(g, 0xffffff, 0.2, 0.2, 0.3, 0, 0, 0.12, true);
        bx(g, 0x60a5fa, 0.36, 0.36, 0.12, 0, 0, 0.02, true, Math.PI / 4);
        frameZ(g, 0x93c5fd, 0.56, 0.05, 0.1);
        addFx({ g, t: 0, life: 0.12, kind: 'flash', frozen, grow: 0.3 });
      },
      impact(to, dir, frozen, gy) {
        // 青藍熱核爆閃：中心白核＋十字藍光＋菱形外框
        const g = acquireGroup(); g.position.copy(to); orientZ(g, dir);
        bx(g, 0xffffff, 0.4, 0.4, 0.4, 0, 0, 0, true);
        bx(g, 0x93c5fd, 1.4, 0.1, 0.1, 0, 0, 0, true);
        bx(g, 0x93c5fd, 0.1, 1.4, 0.1, 0, 0, 0, true);
        bx(g, 0x3b82f6, 0.9, 0.9, 0.08, 0, 0, 0, true, Math.PI / 4);
        bx(g, 0xdbeafe, 0.6, 0.6, 0.12, 0, 0, 0, true, Math.PI / 4);
        addFx({ g, t: 0, life: 0.26, kind: 'flash', frozen, grow: 0.5 });
        // 藍白結晶火花：細長晶體
        let n = lod() ? 4 : 9;
        for (let i = 0; i < n; i++) {
          const c = acquireGroup();
          const s = rnd(0.07, 0.11);
          bx(c, i % 2 ? 0xdbeafe : 0x60a5fa, s, s, s * 3.2, 0, 0, 0, true);
          c.position.copy(to);
          const a = Math.random() * Math.PI * 2, sp = rnd(2.2, 4.0);
          c.rotation.set(rnd(0, 3), rnd(0, 3), rnd(0, 3));
          addFx({ g: c, t: 0, life: rnd(0.3, 0.45), kind: 'debris', frozen, vx: Math.cos(a) * sp, vy: rnd(0.6, 2.4), vz: Math.sin(a) * sp, grav: 2, rx: rnd(-6, 6), ry: rnd(-6, 6) });
        }
      },
    },
    // D 引爆火油槍：噴灑深褐帶反光的黏稠火油滴塊
    d: {
      mode: 'proj', scale: 1.6, speed: 14, minT: 0.22, maxT: 0.45, arc: 0.9, trail: 'oil', trailStep: 0.6, tailOff: 0.4,
      fan: [-0.55, 0, 0.55], fanDepth: [0.2, -0.25, 0.3], fanArc: [1.1, 1.5, 0.9],
      build(g) {
        bx(g, 0x6b4423, 0.36, 0.4, 0.36);                               // 深褐油滴
        bx(g, 0x8a5a2e, 0.24, 0.24, 0.24, 0.02, 0.24, 0);                  // 上端收尖
        bx(g, 0x4a2f17, 0.22, 0.16, 0.22, 0, -0.26, 0);
        bx(g, 0xf1d9a0, 0.1, 0.13, 0.1, -0.1, 0.1, 0.17);           // 反光高光
      },
      muzzle(from, dir, right, up, frozen) {
        const g = acquireGroup(); g.position.copy(from); orientZ(g, dir);
        bx(g, 0x3f2a14, 0.34, 0.34, 0.26, 0, 0, 0.12);
        bx(g, 0x57391a, 0.2, 0.2, 0.2, 0.16, 0.12, 0.26);
        bx(g, 0xd6b370, 0.07, 0.07, 0.07, -0.08, 0.1, 0.26);
        bx(g, 0xfb923c, 0.16, 0.16, 0.16, 0, 0.3, 0.05, true);         // 點火小火星
        addFx({ g, t: 0, life: 0.16, kind: 'flash', frozen, grow: 0.3 });
      },
      impact(to, dir, frozen, gy) {
        // 目標身上引爆連環橘紅油爆火球（錯開位置）
        blob({ x: to.x - 0.25, y: to.y - 0.1, z: to.z + 0.1 }, [0xfde047, 0xfb923c, 0xf97316], 0.42, 0.4, frozen, { n: 5, smoke: 2 });
        blob({ x: to.x + 0.3, y: to.y + 0.3, z: to.z - 0.1 }, [0xfed7aa, 0xf97316, 0xef4444], 0.36, 0.42, frozen, { n: 5, smoke: 2, delay: 0.08 });
        blob({ x: to.x + 0.02, y: to.y + 0.62, z: to.z + 0.15 }, [0xfff7cc, 0xfb923c, 0xdc2626], 0.3, 0.44, frozen, { n: 4, smoke: 3, delay: 0.16 });
        // 目標身上殘留的深褐油漬塊
        const og = acquireGroup(); og.position.copy(to);
        bx(og, 0x3f2a14, 0.26, 0.2, 0.1, -0.3, -0.35, 0.35);
        bx(og, 0x2a1b0c, 0.2, 0.26, 0.1, 0.28, -0.3, 0.36);
        bx(og, 0x57391a, 0.16, 0.16, 0.1, 0.0, -0.5, 0.34);
        addFx({ g: og, t: 0, life: 0.7, kind: 'scorch', frozen });
        debris(to, [0x3f2a14, 0x57391a, 0xf97316], 6, 2.8, 0.14, 0.5, { floor: gy + 0.05, bounce: 0.15, frozen });
      },
    },
  };

  // =====================================================================
  //  天空砲 sky_cannon
  // =====================================================================
  const SKY = {
    // 初始：朝天衝出的藍白防空重砲彈＋尾煙柱 → 高空垂直砸落爆破
    '': {
      mode: 'sky', scale: 1.25, launchH: 3.4, dropH: 3.8, launchT: 0.32, dropT: 0.42, trail: 'smokeW', trailStep: 0.5,
      buildLaunch(g) {
        bx(g, 0x1d4ed8, 0.4, 0.7, 0.4, 0, 0, 0);                       // 藍彈身
        bx(g, 0x3b82f6, 0.42, 0.14, 0.42, 0, -0.1, 0);
        bx(g, 0xe0f2fe, 0.28, 0.26, 0.28, 0, 0.46, 0, true);           // 白彈頭
        bx(g, 0xffffff, 0.14, 0.14, 0.14, 0, 0.64, 0, true);
      },
      buildDrop(g) {
        bx(g, 0x1d4ed8, 0.42, 0.72, 0.42, 0, 0, 0);
        bx(g, 0x3b82f6, 0.44, 0.14, 0.44, 0, 0.1, 0);
        bx(g, 0xe0f2fe, 0.3, 0.26, 0.3, 0, -0.47, 0, true);
        bx(g, 0xfde047, 0.16, 0.12, 0.16, 0, -0.64, 0, true);
        bx(g, 0x1e3a8a, 0.6, 0.08, 0.12, 0, 0.36, 0);                  // 尾翼
        bx(g, 0x1e3a8a, 0.12, 0.08, 0.6, 0, 0.36, 0);
      },
      muzzle(from, dir, right, up, frozen) {
        const g = acquireGroup(); g.position.copy(from);
        bx(g, 0xffffff, 0.3, 0.4, 0.3, 0, 0.2, 0, true);
        bx(g, 0x93c5fd, 0.7, 0.2, 0.7, 0, 0.1, 0, true, Math.PI / 4);
        frameGround(g, 0x60a5fa, 1.2, 0.1, 0.08, true);
        bx(g, 0xe2e8f0, 0.34, 0.34, 0.34, 0.45, 0.2, 0.2);
        bx(g, 0xcbd5e1, 0.3, 0.3, 0.3, -0.42, 0.18, -0.22);
        addFx({ g, t: 0, life: 0.2, kind: 'flash', frozen, grow: 0.4 });
      },
      lock(to, gy, frozen, fly) {
        const g = acquireGroup(); g.position.set(to.x, gy + 0.05, to.z);
        cornersGround(g, 0x60a5fa, 2.4, 0.6, 0.1);
        frameGround(g, 0xbfdbfe, 1.2, 0.06, 0.05, true);
        bx(g, 0x93c5fd, 1.4, 0.04, 0.06, 0, 0, 0, true);
        bx(g, 0x93c5fd, 0.06, 0.04, 1.4, 0, 0, 0, true);
        addFx({ g, t: 0, life: fly + 0.3, kind: 'lock', frozen });
      },
      impact(to, dir, frozen, gy) {
        blob({ x: to.x, y: gy + 0.5, z: to.z }, [0xffffff, 0xdbeafe, 0x60a5fa, 0xfb923c, 0xf97316], 0.8, 0.5, frozen, { n: 8, smoke: 3 });
        groundFrame({ x: to.x, y: gy + 0.05, z: to.z }, 0x93c5fd, 0.6, 3.2, 0.42, 0.18, 0, frozen);
        debris({ x: to.x, y: gy + 0.3, z: to.z }, [0xdbeafe, 0x60a5fa, 0xfb923c, 0x475569], 10, 4.2, 0.18, 0.55, { floor: gy + 0.05, bounce: 0.25, frozen });
      },
    },
    // A 集束轟炸：齊射多發斜衝橘紅小火箭彈幕
    a: {
      mode: 'sky', scale: 1.15, launchH: 3.2, dropH: 3.6, launchT: 0.34, dropT: 0.42, cluster: true, trail: 'smokeW', trailStep: 0.55, showcaseRise: 0.12,
      buildLaunch(g) {
        const rs = [[-0.5, 0, -0.2, 0.3], [0.1, 0.1, 0.4, 0.1], [0.55, -0.05, -0.3, -0.25], [-0.15, -0.1, -0.6, 0.2]];
        rs.forEach(([x, y, z, tilt], i) => {
          const r = sub(g); r.position.set(x, y, z); r.rotation.z = tilt; r.rotation.x = -tilt * 0.6;
          bx(r, 0xf1f5f9, 0.18, 0.6, 0.18);                           // 白色火箭身
          bx(r, 0xf97316, 0.19, 0.12, 0.19, 0, 0.1, 0);                // 橘紅環帶
          bx(r, 0xef4444, 0.14, 0.22, 0.14, 0, 0.4, 0, true);          // 紅彈頭
          bx(r, 0x334155, 0.4, 0.06, 0.1, 0, -0.28, 0);                // 尾翼
          bx(r, 0x334155, 0.1, 0.06, 0.4, 0, -0.28, 0);
          bx(r, 0xfbbf24, 0.1, 0.22, 0.1, 0, -0.4, 0, true);           // 尾焰
        });
      },
      buildDrop(g) {
        const rs = [[-0.9, 0.4, 0.3], [0.0, 0.0, -0.2], [0.85, 0.7, 0.35], [0.3, 1.2, -0.7]];
        rs.forEach(([x, y, z], i) => {
          const r = sub(g); r.position.set(x, y, z);
          bx(r, 0xf1f5f9, 0.18, 0.6, 0.18);
          bx(r, 0xf97316, 0.19, 0.12, 0.19, 0, -0.1, 0);
          bx(r, 0xef4444, 0.14, 0.22, 0.14, 0, -0.4, 0, true);
          bx(r, 0x334155, 0.4, 0.06, 0.1, 0, 0.28, 0);
          bx(r, 0x334155, 0.1, 0.06, 0.4, 0, 0.28, 0);
        });
      },
      muzzle(from, dir, right, up, frozen) {
        const g = acquireGroup(); g.position.copy(from);
        for (const [x, z] of [[-0.4, 0.1], [0.1, -0.2], [0.42, 0.2]]) { bx(g, 0xfef3c7, 0.18, 0.3, 0.18, x, 0.2, z, true); bx(g, 0xfb923c, 0.3, 0.12, 0.3, x, 0.05, z, true, Math.PI / 4); }
        bx(g, 0xf8fafc, 0.4, 0.3, 0.4, 0, 0.1, 0.4);
        addFx({ g, t: 0, life: 0.22, kind: 'flash', frozen, grow: 0.4 });
      },
      lock(to, gy, frozen, fly) {
        const g = acquireGroup(); g.position.set(to.x, gy + 0.05, to.z);
        for (const [x, z] of [[-0.9, 0.3], [0, -0.2], [0.85, 0.35]]) { const c = sub(g); c.position.set(x, 0, z); cornersGround(c, 0xfb923c, 1.1, 0.3, 0.08); }
        addFx({ g, t: 0, life: fly + 0.3, kind: 'lock', frozen });
      },
      impact(to, dir, frozen, gy) {
        // 地面多點集束連爆
        const pts = [[-0.9, 0.3, 0], [0, -0.2, 0.07], [0.85, 0.35, 0.14], [0.3, -0.75, 0.2]];
        pts.forEach(([x, z, d], i) => {
          blob({ x: to.x + x, y: gy + 0.4, z: to.z + z }, [0xfef08a, 0xfb923c, 0xf97316, 0xef4444], 0.46, 0.42, frozen, { n: 5, smoke: 2, delay: frozen ? 0 : d });
          groundFrame({ x: to.x + x, y: gy + 0.05, z: to.z + z }, 0xfb923c, 0.3, 1.5, 0.34, 0.1, frozen ? 0 : d, frozen);
        });
        debris({ x: to.x, y: gy + 0.3, z: to.z }, [0xfdba74, 0xf97316, 0x1f2937], 9, 3.8, 0.14, 0.5, { floor: gy + 0.05, frozen });
      },
    },
    // B 軌道精準：近垂直青藍電磁導引光束衝天 → 青白軌道雷射巨柱
    b: {
      mode: 'sky', scale: 1.2, launchH: 3.4, dropH: 4.2, launchT: 0.22, dropT: 0.2, beamDrop: true, trail: 'sniper', trailStep: 0.5, showcaseRise: -0.05,
      buildLaunch(g) {
        bx(g, 0xffffff, 0.16, 3.0, 0.16, 0, -1.1, 0, true);
        bx(g, 0xa5f3fc, 0.32, 3.0, 0.32, 0, -1.1, 0, true, 0, 0, Math.PI / 4);
        bx(g, 0x22d3ee, 0.46, 2.7, 0.46, 0, -1.2, 0, true);
        for (let i = 0; i < 4; i++) { const rg = sub(g); rg.position.y = -0.1 - i * 0.75; rg.rotation.x = Math.PI / 2; rg.rotation.z = i * 0.5; frameZ(rg, i % 2 ? 0xecfeff : 0x67e8f9, 0.8, 0.07, 0); }
      },
      buildDrop(g) { /* 落彈為巨柱，於 impact 呈現；此處放一個下降中的導引光點 */ 
        bx(g, 0xffffff, 0.3, 0.3, 0.3, 0, 0, 0, true);
        bx(g, 0x67e8f9, 0.5, 0.5, 0.5, 0, 0, 0, true, Math.PI / 4);
        bx(g, 0xa5f3fc, 0.12, 2.2, 0.12, 0, 1.3, 0, true);
      },
      muzzle(from, dir, right, up, frozen) {
        const g = acquireGroup(); g.position.copy(from);
        bx(g, 0xffffff, 0.3, 0.3, 0.3, 0, 0.15, 0, true);
        frameGround(g, 0x67e8f9, 1.0, 0.09, 0.08, true);
        frameGround(g, 0xa5f3fc, 1.5, 0.07, 0.08, true);
        addFx({ g, t: 0, life: 0.18, kind: 'flash', frozen, grow: 0.4 });
      },
      lock(to, gy, frozen, fly) {
        const g = acquireGroup(); g.position.set(to.x, gy + 0.05, to.z);
        frameGround(g, 0x22d3ee, 2.0, 0.08, 0.06, true);
        bx(g, 0xa5f3fc, 2.4, 0.04, 0.06, 0, 0, 0, true);
        bx(g, 0xa5f3fc, 0.06, 0.04, 2.4, 0, 0, 0, true);
        addFx({ g, t: 0, life: fly + 0.25, kind: 'lock', frozen });
      },
      impact(to, dir, frozen, gy) {
        const col = acquireGroup(); col.position.set(to.x, gy, to.z);
        const H = 4.6;
        bx(col, 0xffffff, 0.4, H, 0.4, 0, H / 2, 0, true);
        bx(col, 0xcffafe, 0.8, H, 0.8, 0, H / 2, 0, true, 0, 0, Math.PI / 4);
        bx(col, 0x22d3ee, 1.2, H, 1.2, 0, H / 2, 0, true);
        bx(col, 0x0891b2, 1.6, H, 0.2, 0, H / 2, 0, true);
        bx(col, 0x0891b2, 0.2, H, 1.6, 0, H / 2, 0, true);
        addFx({ g: col, t: 0, life: 0.5, kind: 'orbital', frozen });
        blob({ x: to.x, y: gy + 0.4, z: to.z }, [0xffffff, 0xcffafe, 0x67e8f9], 0.6, 0.4, frozen, { n: 6 });
        groundFrame({ x: to.x, y: gy + 0.05, z: to.z }, 0xa5f3fc, 0.6, 3.0, 0.42, 0.16, 0, frozen);
        groundFrame({ x: to.x, y: gy + 0.05, z: to.z }, 0x22d3ee, 0.9, 4.2, 0.5, 0.2, 0.07, frozen);
        debris({ x: to.x, y: gy + 0.3, z: to.z }, [0xecfeff, 0x67e8f9, 0xffffff], 8, 3.6, 0.13, 0.45, { glow: true, gravity: 3, frozen });
      },
    },
    // C 生化酸雨彈：拋射發光紫綠生化毒液彈
    c: {
      mode: 'sky', scale: 1.2, launchH: 3.2, dropH: 3.6, launchT: 0.36, dropT: 0.46, trail: 'acid', trailStep: 0.5,
      buildLaunch(g) {
        bx(g, 0x6d28d9, 0.5, 0.56, 0.5, 0, 0, 0);                      // 紫色彈殼
        bx(g, 0x84cc16, 0.34, 0.34, 0.52, 0, 0, 0, true);              // 發光毒液
        bx(g, 0xa3e635, 0.2, 0.2, 0.54, 0, 0, 0, true);
        bx(g, 0x4c1d95, 0.56, 0.12, 0.56, 0, 0.26, 0);
        bx(g, 0x4c1d95, 0.56, 0.12, 0.56, 0, -0.26, 0);
        bx(g, 0xbef264, 0.12, 0.12, 0.12, 0.3, -0.4, 0.1, true);       // 滴落毒液
      },
      buildDrop(g) {
        bx(g, 0x6d28d9, 0.52, 0.56, 0.52, 0, 0, 0);
        bx(g, 0x84cc16, 0.36, 0.36, 0.54, 0, 0, 0, true);
        bx(g, 0xa3e635, 0.2, 0.2, 0.56, 0, 0, 0, true);
        bx(g, 0x4c1d95, 0.58, 0.12, 0.58, 0, 0.26, 0);
        bx(g, 0x4c1d95, 0.58, 0.12, 0.58, 0, -0.26, 0);
        bx(g, 0xbef264, 0.1, 0.16, 0.1, 0.2, -0.42, 0.2, true);
        bx(g, 0xbef264, 0.08, 0.14, 0.08, -0.22, -0.46, -0.1, true);
      },
      muzzle(from, dir, right, up, frozen) {
        const g = acquireGroup(); g.position.copy(from);
        bx(g, 0xa3e635, 0.34, 0.34, 0.34, 0, 0.2, 0, true);
        bx(g, 0x7c3aed, 0.64, 0.18, 0.64, 0, 0.08, 0, true, Math.PI / 4);
        for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.5; bx(g, 0xbef264, 0.12, 0.12, 0.12, Math.cos(a) * 0.5, 0.3, Math.sin(a) * 0.5, true); }
        addFx({ g, t: 0, life: 0.2, kind: 'flash', frozen, grow: 0.4 });
      },
      lock(to, gy, frozen, fly) {
        const g = acquireGroup(); g.position.set(to.x, gy + 0.05, to.z);
        cornersGround(g, 0xa3e635, 2.4, 0.6, 0.1);
        addFx({ g, t: 0, life: fly + 0.3, kind: 'lock', frozen });
      },
      impact(to, dir, frozen, gy) {
        // 酸雨毒霧方塊雲
        const cl = acquireGroup(); cl.position.set(to.x, to.y + 0.9, to.z);
        const pts = [[0, 0, 0, 0.7], [0.5, -0.1, 0.2, 0.5], [-0.5, 0, -0.1, 0.52], [0.2, 0.2, -0.45, 0.46], [-0.25, 0.15, 0.45, 0.44], [0.75, 0.1, -0.3, 0.34], [-0.7, -0.05, 0.35, 0.36]];
        pts.forEach(([x, y, z, s], i) => bx(cl, i % 3 === 0 ? 0x7c3aed : i % 3 === 1 ? 0x65a30d : 0x84cc16, s, s * 0.8, s, x, y, z, i % 3 !== 0, i * 0.3));
        addFx({ g: cl, t: 0, life: 0.9, kind: 'cloud', frozen });
        // 酸雨滴
        for (let i = 0; i < 7; i++) { const d = acquireGroup(); bx(d, i % 2 ? 0xbef264 : 0xa3e635, 0.08, 0.22, 0.08, 0, 0, 0, true); d.position.set(to.x + rnd(-0.9, 0.9), to.y + rnd(0.5, 1.1), to.z + rnd(-0.9, 0.9)); addFx({ g: d, t: 0, life: 0.5, kind: 'debris', frozen, vx: 0, vy: -0.6, vz: 0, grav: 6, floor: gy + 0.05, rx: 0, ry: 0 }); }
        // 地面腐蝕毒池方格
        const pool = acquireGroup(); pool.position.set(to.x, gy + 0.04, to.z);
        const cells = [[0, 0], [0.42, 0], [-0.42, 0], [0, 0.42], [0, -0.42], [0.42, 0.42], [-0.42, -0.42], [0.42, -0.42], [-0.42, 0.42], [0.84, -0.1], [-0.84, 0.12], [0.05, 0.84], [-0.1, -0.84]];
        cells.forEach(([x, z], i) => bx(pool, i % 3 === 0 ? 0x4d7c0f : i % 3 === 1 ? 0x65a30d : 0x6d28d9, 0.4, 0.06, 0.4, x, 0, z, i % 3 !== 2));
        bx(pool, 0xbef264, 0.16, 0.2, 0.16, 0.3, 0.12, 0.2, true);     // 冒泡
        bx(pool, 0xa3e635, 0.12, 0.16, 0.12, -0.35, 0.1, -0.25, true);
        addFx({ g: pool, t: 0, life: 1.1, kind: 'scorch', frozen });
      },
    },
    // D 補給軌道砲：紅白條紋空投補給艙
    d: {
      mode: 'sky', scale: 1.2, launchH: 3.2, dropH: 3.0, launchT: 0.36, dropT: 0.5, chute: true, trail: 'smokeW', trailStep: 0.55,
      buildLaunch(g) {
        bx(g, 0xf8fafc, 0.56, 0.8, 0.56, 0, 0, 0);                     // 白色艙身
        bx(g, 0xdc2626, 0.58, 0.18, 0.58, 0, 0.2, 0);                  // 紅條紋
        bx(g, 0xdc2626, 0.58, 0.18, 0.58, 0, -0.2, 0);
        bx(g, 0x94a3b8, 0.62, 0.1, 0.62, 0, 0.42, 0);
        bx(g, 0x94a3b8, 0.62, 0.1, 0.62, 0, -0.42, 0);
      },
      buildDrop(g) {
        bx(g, 0xf8fafc, 0.6, 0.84, 0.6, 0, 0, 0);
        bx(g, 0xdc2626, 0.62, 0.18, 0.62, 0, 0.21, 0);
        bx(g, 0xdc2626, 0.62, 0.18, 0.62, 0, -0.21, 0);
        bx(g, 0x94a3b8, 0.66, 0.1, 0.66, 0, 0.44, 0);
        bx(g, 0x94a3b8, 0.66, 0.1, 0.66, 0, -0.44, 0);
        bx(g, 0xfbbf24, 0.2, 0.2, 0.64, 0, 0, 0, true);                // 補給十字標記
        bx(g, 0xfbbf24, 0.64, 0.2, 0.2, 0, 0, 0, true);
        // 降落傘
        bx(g, 0xef4444, 1.3, 0.16, 1.3, 0, 1.7, 0);
        bx(g, 0xf8fafc, 0.44, 0.18, 1.32, 0, 1.71, 0);
        bx(g, 0xef4444, 0.9, 0.14, 0.9, 0, 1.86, 0);
        for (const [x, z] of [[0.55, 0.55], [-0.55, 0.55], [0.55, -0.55], [-0.55, -0.55]]) bx(g, 0xe5e7eb, 0.03, 1.2, 0.03, x * 0.6, 1.05, z * 0.6);
      },
      muzzle(from, dir, right, up, frozen) {
        const g = acquireGroup(); g.position.copy(from);
        bx(g, 0xffffff, 0.3, 0.36, 0.3, 0, 0.2, 0, true);
        bx(g, 0xf87171, 0.66, 0.16, 0.66, 0, 0.08, 0, true, Math.PI / 4);
        bx(g, 0xe2e8f0, 0.3, 0.3, 0.3, 0.42, 0.2, 0.2);
        addFx({ g, t: 0, life: 0.2, kind: 'flash', frozen, grow: 0.4 });
      },
      lock(to, gy, frozen, fly) {
        const g = acquireGroup(); g.position.set(to.x, gy + 0.05, to.z);
        cornersGround(g, 0xfbbf24, 2.2, 0.55, 0.1);
        addFx({ g, t: 0, life: fly + 0.3, kind: 'lock', frozen });
      },
      impact(to, dir, frozen, gy) {
        // 落地補給艙＋金色補給光芒＋護盾／星光方塊
        const pod = acquireGroup(); pod.position.set(to.x, gy + 0.42, to.z);
        bx(pod, 0xf8fafc, 0.7, 0.8, 0.7);
        bx(pod, 0xdc2626, 0.72, 0.16, 0.72, 0, 0.2, 0);
        bx(pod, 0xdc2626, 0.72, 0.16, 0.72, 0, -0.2, 0);
        bx(pod, 0xfbbf24, 0.22, 0.22, 0.74, 0, 0, 0, true);
        bx(pod, 0xfde68a, 0.9, 0.06, 0.9, 0, 0.44, 0, true);           // 艙頂金光
        addFx({ g: pod, t: 0, life: 1.0, kind: 'scorch', frozen });
        const ray = acquireGroup(); ray.position.set(to.x, gy + 0.9, to.z);
        bx(ray, 0xfde047, 0.3, 2.4, 0.3, 0, 1.2, 0, true);
        bx(ray, 0xfef9c3, 0.14, 2.8, 0.14, 0, 1.4, 0, true);
        for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const m = bx(ray, 0xfbbf24, 0.08, 1.0, 0.08, 0, 0.2, 0, true); m.position.set(Math.cos(a) * 0.45, 0.55, Math.sin(a) * 0.45); m.rotation.z = -Math.cos(a) * 0.35; m.rotation.x = Math.sin(a) * 0.35; }
        addFx({ g: ray, t: 0, life: 0.7, kind: 'flash', frozen, grow: 0.25 });
        // 護盾方塊（藍綠小盾）與星光方塊
        for (let i = 0; i < 4; i++) {
          const s = acquireGroup(); const a = i / 4 * Math.PI * 2 + 0.4;
          bx(s, 0x38bdf8, 0.3, 0.34, 0.08, 0, 0, 0, true);
          bx(s, 0xbae6fd, 0.16, 0.18, 0.1, 0, 0.02, 0, true);
          bx(s, 0x38bdf8, 0.18, 0.1, 0.08, 0, -0.2, 0, true);
          s.position.set(to.x + Math.cos(a) * 0.5, gy + 0.8, to.z + Math.sin(a) * 0.5);
          addFx({ g: s, t: 0, life: 0.9, kind: 'debris', frozen, vx: Math.cos(a) * 1.4, vy: rnd(2.0, 2.8), vz: Math.sin(a) * 1.4, grav: 2.2, rx: 0, ry: 2 });
        }
        for (let i = 0; i < 5; i++) {
          const s = acquireGroup(); const a = i / 5 * Math.PI * 2;
          bx(s, 0xfef9c3, 0.12, 0.3, 0.12, 0, 0, 0, true, Math.PI / 4);
          bx(s, 0xfde047, 0.3, 0.12, 0.12, 0, 0, 0, true, Math.PI / 4);
          s.position.set(to.x + Math.cos(a) * 0.4, gy + 0.9, to.z + Math.sin(a) * 0.4);
          addFx({ g: s, t: 0, life: 0.85, kind: 'debris', frozen, vx: Math.cos(a) * 1.8, vy: rnd(2.4, 3.2), vz: Math.sin(a) * 1.8, grav: 2.6, rx: 3, ry: 4 });
        }
        groundFrame({ x: to.x, y: gy + 0.05, z: to.z }, 0xfbbf24, 0.5, 2.6, 0.45, 0.12, 0, frozen);
      },
    },
  };

  const TABLES = { cannon: CANNON, sniper: SNIPER, flamethrower: FLAME, sky_cannon: SKY };

  // ---------- 展示凍結時把碎塊擺到半途 ----------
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

  function resolveDef(type, branch) {
    const table = TABLES[type];
    if (!table) return null;
    const br = branch && table[branch] ? branch : '';
    return { def: table[br], br };
  }

  function spawnWeaponAttack(opts = {}) {
    const r = resolveDef(opts.type, opts.branch);
    if (!r || !r.def || !opts.from || !opts.to) return false;
    const def = r.def;
    const frozen = !!opts.showcase;
    const showcaseK = opts.showcaseK;
    const from = new THREE.Vector3(opts.from.x, opts.from.y, opts.from.z);
    const to = new THREE.Vector3(opts.to.x, opts.to.y, opts.to.z);
    const gy = Number.isFinite(opts.groundY) ? opts.groundY : Math.min(from.y, to.y) - 0.9;
    const dir = to.clone().sub(from);
    const dist = dir.length();
    if (dist < 1e-4) dir.set(0, 0, 1); else dir.divideScalar(dist);
    const right = new THREE.Vector3().crossVectors(UP, dir);
    if (right.lengthSq() < 1e-6) right.set(1, 0, 0); else right.normalize();
    const up = new THREE.Vector3().crossVectors(dir, right).normalize();
    const vs = def.scale || 1;
    const showImpact = frozen || !!opts.showcaseImpact;

    const scaledFx = (start) => { for (let i = start; i < effects.length; i++) { effects[i].vs = vs; effects[i].g.scale.multiplyScalar(vs); } };
    const doImpact = (pos, d) => { const s0 = effects.length; def.impact(pos, d, frozen, gy); if (frozen) settleFrozenDebris(); scaledFx(s0); };

    // 砲口
    { const s0 = effects.length; def.muzzle(from, dir, right, up, frozen); scaledFx(s0); }

    if (def.mode === 'proj') {
      const fly = Number.isFinite(opts.flightMs) && opts.flightMs > 0 ? Math.max(0.03, opts.flightMs / 1000) : Math.min(def.maxT, Math.max(def.minT, dist / def.speed));
      const fan = def.fan || [0];
      fan.forEach((side, i) => {
        const g = acquireGroup(); def.build(g); orientZ(g, dir); g.scale.setScalar(vs);
        const tgt = to.clone();
        if (fan.length > 1) {
          tgt.addScaledVector(right, side);
          const fd = def.fanDepth ? def.fanDepth[i] : 0;
          tgt.addScaledVector(dir, fd);
        }
        const d2 = tgt.clone().sub(from).normalize();
        orientZ(g, d2);
        const arc = def.fanArc ? def.fanArc[i] : (def.arc || 0);
        const p = { g, t: 0, life: fly, from: from.clone(), to: tgt, dir: d2, def, arc, frozen, kind: 'proj', vs,
          impact: (pos, dd, fr) => def.impact(pos, dd, fr, gy) };
        if (frozen) {
          const k = showcaseK ?? 0.5;
          p.g.position.lerpVectors(from, tgt, k); p.g.position.y += arc * 4 * k * (1 - k);
        } else p.g.position.copy(from);
        addProj(p);
        if (showImpact) doImpact(tgt, d2);
      });
      return true;
    }

    if (def.mode === 'beam' || def.mode === 'stream') {
      const g = acquireGroup(); def.build(g, dist); orientZ(g, dir); g.position.copy(from);
      g.scale.set(vs, vs, 1);
      addProj({ g, t: 0, life: def.life, kind: def.mode, frozen, vs, growT: def.growT || 0, def });
      doImpact(to, dir);
      return true;
    }

    if (def.mode === 'sky') {
      const fly = Number.isFinite(opts.fly) ? Math.max(0.35, Math.min(2.0, opts.fly)) : (def.launchT + def.dropT);
      const lt = fly * 0.42, dt2 = fly * 0.58;
      // 發射：由砲口垂直上升
      const lg = acquireGroup(); def.buildLaunch(lg); lg.scale.setScalar(vs);
      const lTop = from.clone(); lTop.y += def.launchH;
      addProj({ g: lg, t: 0, life: lt, kind: 'rise', from: from.clone(), to: lTop, frozen, vs, def, riseHide: 0.0 });
      // 落彈：目標上空垂直砸落
      const dg = acquireGroup(); def.buildDrop(dg); dg.scale.setScalar(vs);
      const dTop = to.clone(); dTop.y += def.dropH;
      const land = to.clone(); land.y = gy + 0.35;
      addProj({ g: dg, t: -lt, life: dt2, kind: 'fall', from: dTop, to: land, frozen, vs, def, impact: (pos) => def.impact(pos, dir, false, gy), showcase: frozen });
      if (def.lock) { const s0 = effects.length; def.lock(to, gy, frozen, fly); scaledFx(s0); }
      if (frozen) {
        const k = showcaseK ?? 0.5;
        lg.position.lerpVectors(from, lTop, def.showcaseRise ?? 0.3);
        dg.position.lerpVectors(dTop, land, k);
        if (def.beamDrop) dg.visible = false;
        doImpact(land, dir);
      } else dg.position.copy(dTop);
      if (!frozen) lg.position.copy(from);
      return true;
    }
    return false;
  }

  const SKY_DOWN = new THREE.Vector3(0, -1, 0), SKY_UP = new THREE.Vector3(0, 1, 0);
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
    if (!e._shown) { e._shown = true; e.g.visible = true; }
    const k = Math.min(1, e.t / e.life);
    switch (e.kind) {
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
      case 'debris': {
        e.vy -= e.grav * dt;
        e.g.position.x += e.vx * dt; e.g.position.y += e.vy * dt; e.g.position.z += e.vz * dt;
        if (e.floor !== undefined && e.g.position.y < e.floor && e.vy < 0) { e.g.position.y = e.floor; e.vy = -e.vy * (e.bounce || 0); e.vx *= 0.7; e.vz *= 0.7; }
        e.g.rotation.x += e.rx * dt; e.g.rotation.y += e.ry * dt;
        if (k > 0.7) e.g.scale.setScalar(Math.max(0.01, 1 - (k - 0.7) / 0.3));
        break;
      }
      case 'flash': { const s = 1 + (e.grow || 0) * k; e.g.scale.setScalar(Math.max(0.01, s * (1 - k * k))); break; }
      case 'gframe': { const r = e.from + (e.to - e.from) * k; e.g.scale.set(r, k > 0.6 ? Math.max(0.01, 1 - (k - 0.6) / 0.4) : 1, r); break; }
      case 'pframe': { const r = e.from + (e.to - e.from) * k; e.g.scale.set(r, r, Math.max(0.01, 1 - k * 0.8)); break; }
      case 'fireball': { const s = k < 0.3 ? 0.4 + (k / 0.3) * 0.9 : 1.3; e.g.scale.setScalar(Math.max(0.01, k > 0.6 ? s * (1 - (k - 0.6) / 0.4) : s)); e.g.rotation.y += dt * 3; break; }
      case 'pierce': { e.g.scale.set(Math.max(0.01, 1 - k), Math.max(0.01, 1 - k), 1 + k * 0.4); break; }
      case 'burn': { const f = 1 + Math.sin(e.t * 30) * 0.08; e.g.scale.setScalar(Math.max(0.01, (k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1) * f)); break; }
      case 'lock': { e.g.rotation.y += dt * 0.8; if (k > 0.75) e.g.scale.setScalar(Math.max(0.01, 1 - (k - 0.75) / 0.25)); break; }
      case 'orbital': { const w = k < 0.15 ? 0.3 + (k / 0.15) * 0.7 : (k > 0.6 ? Math.max(0.01, 1 - (k - 0.6) / 0.4) : 1); e.g.scale.set(w, 1, w); break; }
      case 'scorch': { if (k > 0.75) e.g.scale.set(1, Math.max(0.01, 1 - (k - 0.75) / 0.25), 1); break; }
      case 'flame': { const f = 1 + Math.sin(e.t * 24) * 0.12; const s = k > 0.7 ? 1 - (k - 0.7) / 0.3 : 1; e.g.scale.set(Math.max(0.01, s), Math.max(0.01, s * f), Math.max(0.01, s)); break; }
      case 'cloud': { const s = k < 0.25 ? 0.4 + (k / 0.25) * 0.6 : 1 + (k - 0.25) * 0.25; e.g.scale.setScalar(Math.max(0.01, k > 0.7 ? s * (1 - (k - 0.7) / 0.3) : s)); e.g.position.y += dt * 0.25; break; }
      default: break;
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
      if (p.kind === 'proj') {
        p.g.position.lerpVectors(p.from, p.to, k);
        if (p.arc) p.g.position.y += p.arc * 4 * k * (1 - k);
        if (p.def.tumble) { const s = p.g.getObjectByName('spin'); if (s) { if (p.def.spinAxis === 'z') s.rotation.z += dt * p.def.tumble; else s.rotation.x += dt * p.def.tumble; } }
        if (p.def.trail && k < 1) emitTrailFor(p, p.def.trail, p.def.trailStep || 0.55, p.def.tailOff, p.vs || 1);
        if (k >= 1) {
          const s0 = effects.length; p.impact(p.to, p.dir, false);
          for (let j = s0; j < effects.length; j++) { effects[j].vs = p.vs; effects[j].g.scale.multiplyScalar(p.vs); }
          killProj(i);
        }
      } else if (p.kind === 'beam') {
        const s = k > 0.55 ? Math.max(0.01, 1 - (k - 0.55) / 0.45) : 1;
        p.g.scale.set(p.vs * s, p.vs * s, 1);
        if (k >= 1) killProj(i);
      } else if (p.kind === 'stream') {
        const grow = p.growT > 0 ? Math.min(1, p.t / p.growT) : 1;
        const fade = k > 0.7 ? Math.max(0.01, 1 - (k - 0.7) / 0.3) : 1;
        p.g.scale.set(p.vs * fade, p.vs * fade, Math.max(0.02, grow));
        if (k >= 1) killProj(i);
      } else if (p.kind === 'rise') {
        p.g.position.lerpVectors(p.from, p.to, k);
        if (p.def && p.def.trail && k < 1) { p.dir = SKY_UP; emitTrailFor(p, p.def.trail, p.def.trailStep || 0.5, 0.55, p.vs || 1, p.def.cluster ? 1.6 : 1); }
        const s = k > 0.7 ? Math.max(0.01, 1 - (k - 0.7) / 0.3) : 1;
        p.g.scale.setScalar(p.vs * s);
        if (k >= 1) killProj(i);
      } else if (p.kind === 'fall') {
        p.g.position.lerpVectors(p.from, p.to, k * k * 0.35 + k * 0.65);
        if (p.def && p.def.trail && k < 1 && !p.def.beamDrop) { p.dir = SKY_DOWN; emitTrailFor(p, p.def.trail, p.def.trailStep || 0.5, 0.55, p.vs || 1, p.def.cluster ? 1.6 : 1); }
        else if (p.def && p.def.trail && k < 1) { p.dir = SKY_DOWN; emitTrailFor(p, p.def.trail, (p.def.trailStep || 0.5) * 1.2, 0.4, p.vs || 1); }
        if (k >= 1) {
          const s0 = effects.length; p.impact(p.to);
          for (let j = s0; j < effects.length; j++) { effects[j].vs = p.vs; effects[j].g.scale.multiplyScalar(p.vs); }
          killProj(i);
        }
      }
    }
    for (let i = effects.length - 1; i >= 0; i--) { const e = effects[i]; if (e.frozen) continue; if (updateFxItem(e, dt)) killFx(i); }
  }

  function clear() { while (projectiles.length) killProj(projectiles.length - 1); while (effects.length) killFx(effects.length - 1); }
  function dispose() { clear(); scene.remove(root); }
  function statsOut() {
    let liveMeshes = 0; root.traverse((o) => { if (o.isMesh) liveMeshes++; });
    return { projectiles: projectiles.length, effects: effects.length, liveMeshes, pooledMeshes: meshPool.length, pooledGroups: groupPool.length,
      createdMeshes: stats.createdMeshes, createdGroups: stats.createdGroups, spawnedProj: stats.spawnedProj, spawnedFx: stats.spawnedFx,
      evictedProj: stats.evictedProj, evictedFx: stats.evictedFx, lodHits: stats.lodHits, lod: projectiles.length > WEAPON_LOD_PROJ_THRESHOLD,
      cache: weaponVfxCacheStats(), rootChildren: root.children.length };
  }
  return { spawnTowerAttack: spawnWeaponAttack, spawnWeaponAttack, update, clear, dispose, stats: statsOut, root };
}

// 以 ctx（THREE＋scene，或既有系統）建立／取得本組特效系統
export function registerWeaponVfx(ctx = {}) {
  if (ctx.weaponVfx) return ctx.weaponVfx;
  const sys = createWeaponVfxSystem(ctx.THREE, ctx.scene);
  ctx.weaponVfx = sys;
  return sys;
}
export function spawnWeaponAttack(ctx, opts) { return registerWeaponVfx(ctx).spawnWeaponAttack(opts); }
// 靜態預覽：同時定格「起手火光＋中段飛行彈體＋終點命中爆裂」
export function spawnWeaponShowcase(ctx, type, branch, from, to, opts = {}) {
  const sys = ctx && ctx.spawnWeaponAttack && ctx.root ? ctx : registerWeaponVfx(ctx);
  sys.spawnWeaponAttack({ type, branch, from, to, showcase: true, showcaseK: opts.k, groundY: opts.groundY, fly: opts.fly });
  return sys;
}
