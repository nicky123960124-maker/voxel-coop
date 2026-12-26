// 20261224c 第 3 組：英雄塔／地刺／挖礦塔／召喚塔（4 座 × 5 型態 = 20 套）專屬體素攻擊與運作特效
// - 風格與效能策略比照已核准的 public/voxel-vfx.js（機槍塔）：
//   共用單一單位方塊幾何＋材質快取、物件池、同屏上限淘汰最舊、活躍數過多自動降載、淡出用縮放收合
// - 本模組為獨立檔案，不動 voxel-vfx.js；之後統一接線時由 voxel-vfx.js 匯入分派
// - 每套結構完全獨立（不換色複製）：
//   barracks：集結波紋＋劍氣弧／盾牆震波／X 雙斬／投擲戰矛／狂暴震地
//   spikes  ：鋼刺破土／倒鉤血刺／六管毒針齊射／彈簧跳板彈飛／捕獸夾咬合
//   miner   ：鑽探火星／金礦脈光柱／精煉建材／紫白雷射鑽／賭場大獎噴泉
//   summoner：方形空間裂隙／聖光翼紋光柱／三門旋風風刃／魔法陣秘法箭／巨像熔岩地裂

export const UTILITY_VFX_TYPES = ['barracks', 'spikes', 'miner', 'summoner'];
export const MAX_ACTIVE_PROJ = 160;
export const MAX_ACTIVE_FX = 240;
export const LOD_FX_THRESHOLD = 110;
export const UTILITY_VFX_DEFAULT_SCALE = 0.65;

export const UTILITY_VFX_VARIANT_INFO = {
  barracks: {
    '': { name: '初始｜英雄塔', feat: '軍營大門金白集結方框波紋＋銀藍體素劍氣斬擊弧＋金屬火花' },
    a: { name: 'A｜鐵壁盾衛', feat: '藍色厚重立體方塊盾牆震波猛擊＋藍白護盾光片＋防禦方環' },
    b: { name: 'B｜精銳劍陣', feat: '猩紅＋亮金交叉 X 形雙劍氣斬擊光弧＋烈焰火花飛濺' },
    c: { name: 'C｜投矛獵兵', feat: '帶羽長柄體素戰矛斜飛貫穿＋紫白破風環＋命中穿刺爆花' },
    d: { name: 'D｜狂戰死士', feat: '暗紅火焰狂暴震地環＋飛濺火星黑煙＋猩紅血氣劈斬波' },
  },
  spikes: {
    '': { name: '初始｜地刺', feat: '銀白鋼刺瞬間破土彈出＋地面金屬刮擦火花與灰塵方塊' },
    a: { name: 'A｜倒鉤血刺', feat: '鮮紅倒鉤尖刺衝出＋噴濺暗紅血珠方塊＋撕裂紅紋環' },
    b: { name: 'B｜彈射飛針', feat: '六管向外四散齊射翠綠毒液飛針＋毒霧綠泡方塊爆開' },
    c: { name: 'C｜彈簧跳板', feat: '跳板猛然彈起＋金色螺旋壓縮氣環＋向上紫色彈飛氣流條' },
    d: { name: 'D｜貪婪捕獸夾', feat: '雙鋸齒夾顎猛合金屬咬合閃光＋飛散金幣方塊與鋸齒火花' },
  },
  miner: {
    '': { name: '初始｜挖礦塔', feat: '鑽頭高速旋轉迸出橘黃鑽探火星＋噴出灰褐礦石與小金塊' },
    a: { name: 'A｜深層鑽探', feat: '井底衝出金黃礦脈光柱＋大量噴飛大塊金礦與地層碎石塵土' },
    b: { name: 'B｜建材精煉', feat: '破碎滾筒青藍精煉火花＋吐出整齊發光石板建材＋白蒸氣' },
    c: { name: 'C｜賞金雷射鑽', feat: '紫色聚焦環射出紫白垂直雷射鑽柱＋炸開紫金懸賞結晶' },
    d: { name: 'D｜淘金賭場', feat: '頂部「7」大獎閃耀金光＋噴泉般爆噴旋轉金幣、寶石與彩帶' },
  },
  summoner: {
    '': { name: '初始｜召喚塔', feat: '藍金傳送門同心方形空間裂隙波紋＋藍金符文方塊光柱' },
    a: { name: 'A｜聖光軍團', feat: '聖殿門降下金白神聖光柱＋天使聖光翼紋＋潔白聖光方塊' },
    b: { name: 'B｜狂風先鋒', feat: '三道傳送門捲出青白體素旋風渦流＋高速前衝風刃條紋' },
    c: { name: 'C｜秘法弓法團', feat: '尖拱門旋轉紫金魔法陣方框＋齊射紫光秘法能量箭與符文碎片' },
    d: { name: 'D｜方塊巨像', feat: '胸口符文門爆出熾紅熔岩地裂衝擊波＋巨型深紅符文石塊＋地震方環' },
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
export function utilityVfxCacheStats() { return { geometries: UNIT_BOX ? 1 : 0, materials: MATS.size }; }

export function createUtilityVfxSystem(THREE, scene) {
  ensureCore(THREE);
  const root = new THREE.Group(); root.name = 'utilityVfxRoot';
  scene.add(root);

  const meshPool = [];
  const groupPool = [];
  const projectiles = []; // 飛行中的彈體（戰矛／毒針／秘法箭）
  const effects = [];     // 其餘所有特效
  const stats = { spawnedProj: 0, spawnedFx: 0, evictedProj: 0, evictedFx: 0, createdMeshes: 0, createdGroups: 0, lodHits: 0 };

  const UP = new THREE.Vector3(0, 1, 0), ALT_UP = new THREE.Vector3(1, 0, 0);
  const _r = new THREE.Vector3(), _u = new THREE.Vector3(), _f = new THREE.Vector3(), _m = new THREE.Matrix4();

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
    g.name = '';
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
  // 平貼地面（XZ）的方框
  function frameGround(g, color, size, thick, hgt = 0.08, glow = true) {
    const h = size / 2;
    bx(g, color, size + thick, hgt, thick, 0, 0, h, glow);
    bx(g, color, size + thick, hgt, thick, 0, 0, -h, glow);
    bx(g, color, thick, hgt, size + thick, h, 0, 0, glow);
    bx(g, color, thick, hgt, size + thick, -h, 0, 0, glow);
  }
  // 垂直於 +Z 的方框（4 條邊）
  function frameZ(g, color, size, thick, z = 0, glow = true, sy = 1) {
    const h = size / 2, hh = h * sy;
    bx(g, color, size + thick, thick, thick, 0, hh, z, glow);
    bx(g, color, size + thick, thick, thick, 0, -hh, z, glow);
    bx(g, color, thick, size * sy + thick, thick, h, 0, z, glow);
    bx(g, color, thick, size * sy + thick, thick, -h, 0, z, glow);
  }
  // 地面菱形框（旋轉 45° 的方框）
  function diamondGround(g, color, size, thick, hgt = 0.08, glow = true) {
    const sub = acquireGroup(); sub.rotation.y = Math.PI / 4; frameGround(sub, color, size, thick, hgt, glow); g.add(sub);
  }
  const rnd = (a, b) => a + Math.random() * (b - a);
  const lod = () => { const l = effects.length > LOD_FX_THRESHOLD; if (l) stats.lodHits++; return l; };

  function orientZ(g, dir) {
    _f.copy(dir).normalize();
    const upRef = Math.abs(_f.y) > 0.95 ? ALT_UP : UP;
    _r.crossVectors(upRef, _f).normalize();
    _u.crossVectors(_f, _r).normalize();
    _m.makeBasis(_r, _u, _f);
    g.quaternion.setFromRotationMatrix(_m);
  }
  // 讓平面（局部 XY）面向 dir 的水平方向（用於豎立的斬擊弧／盾牆）
  function faceHorizontal(g, dir) {
    g.rotation.set(0, Math.atan2(dir.x, dir.z), 0);
  }

  // ---------- 物件管理 ----------
  function killFx(i) {
    const e = effects[i];
    root.remove(e.g); releaseGroupMeshes(e.g); groupPool.push(e.g); effects.splice(i, 1);
  }
  function killProj(i) {
    const p = projectiles[i];
    root.remove(p.g); releaseGroupMeshes(p.g); groupPool.push(p.g); projectiles.splice(i, 1);
  }
  function addFx(e) {
    while (effects.length >= MAX_ACTIVE_FX) { killFx(0); stats.evictedFx++; }
    root.add(e.g); effects.push(e); stats.spawnedFx++;
    return e;
  }
  function addProj(p) {
    while (projectiles.length >= MAX_ACTIVE_PROJ) { killProj(0); stats.evictedProj++; }
    root.add(p.g); projectiles.push(p); stats.spawnedProj++;
    return p;
  }

  // ---------- 通用小工具 ----------
  // 碎塊爆散
  function debris(pos, colors, n, power, size, life, opts = {}) {
    if (lod()) n = Math.max(2, Math.ceil(n * 0.45));
    const grav = opts.gravity ?? 9;
    for (let i = 0; i < n; i++) {
      const g = acquireGroup();
      const c = colors[i % colors.length];
      const s = size * rnd(0.7, 1.25);
      bx(g, c, s * (opts.sx ?? 1), s * (opts.flat ? 0.32 : (opts.sy ?? 1)), s * (opts.sz ?? 1), 0, 0, 0, !!opts.glow);
      g.position.copy(pos);
      if (opts.spread) { g.position.x += rnd(-opts.spread, opts.spread); g.position.z += rnd(-opts.spread, opts.spread); }
      let a = Math.random() * Math.PI * 2;
      if (opts.angle !== undefined) a = opts.angle + rnd(-(opts.arc ?? Math.PI), opts.arc ?? Math.PI);
      const up = rnd(opts.upMin ?? 0.25, opts.upMax ?? 1.0);
      const sp = power * rnd(0.55, 1.1);
      addFx({ g, t: -(opts.delay || 0), life: life * rnd(0.75, 1.15), kind: 'debris', frozen: !!opts.frozen,
        vx: Math.cos(a) * sp, vy: up * sp * (opts.upMul ?? 1) + (opts.biasY || 0), vz: Math.sin(a) * sp,
        grav, floor: opts.floor, bounce: opts.bounce || 0, rx: rnd(-9, 9), ry: rnd(-9, 9) });
    }
  }
  // 擴散地面方框
  function groundFrame(pos, color, from, to, life, opts = {}) {
    const g = acquireGroup();
    if (opts.diamond) diamondGround(g, color, 1, (opts.thick ?? 0.1) / Math.max(0.2, from), opts.hgt ?? 0.08, true);
    else frameGround(g, color, 1, (opts.thick ?? 0.1) / Math.max(0.2, from), opts.hgt ?? 0.08, true);
    g.position.set(pos.x, pos.y, pos.z); g.scale.set(from, 1, from);
    if (opts.ry) g.rotation.y = opts.ry;
    return addFx({ g, t: -(opts.delay || 0), life, kind: 'gframe', from, to, frozen: !!opts.frozen, spin: opts.spin || 0 });
  }
  // 豎直方框（面向 dir）
  function vFrame(pos, dir, color, from, to, life, opts = {}) {
    const g = acquireGroup();
    frameZ(g, color, 1, (opts.thick ?? 0.08) / Math.max(0.2, from), 0, true, opts.sy ?? 1);
    g.position.copy(pos); if (dir) orientZ(g, dir); g.scale.set(from, from, 1);
    if (opts.rz) g.rotation.z += opts.rz;
    return addFx({ g, t: -(opts.delay || 0), life, kind: 'pframe', from, to, frozen: !!opts.frozen, spin: opts.spin || 0 });
  }
  // 閃光
  function flash(pos, build, life, opts = {}) {
    const g = acquireGroup(); g.position.copy(pos); build(g);
    if (opts.dir) orientZ(g, opts.dir);
    return addFx({ g, t: -(opts.delay || 0), life, kind: 'flash', frozen: !!opts.frozen, grow: opts.grow ?? 0.5 });
  }

  // =====================================================================
  //  各套特效定義：build(ctx) 於 ctx.frozen 時直接擺出「定格」畫面
  //  ctx: { from(地面原點), to(目標), dir(水平朝向), right, frozen, gy }
  // =====================================================================
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
  function lerp(a, b, k) { return a.clone().lerp(b, k); }
  function horiz(from, to) {
    const d = V3(to.x - from.x, 0, to.z - from.z); if (d.lengthSq() < 1e-6) d.set(0, 0, 1); return d.normalize();
  }

  // 飛行彈體：戰矛／毒針／秘法箭
  function launch(ctx, build, from, to, opts = {}) {
    const g = acquireGroup(); build(g);
    const dir = to.clone().sub(from); const dist = dir.length(); if (dist < 1e-4) dir.set(0, 0, 1); else dir.divideScalar(dist);
    orientZ(g, dir);
    if (opts.roll) g.rotateZ(opts.roll);
    g.scale.setScalar(opts.scale ?? 1);
    const p = { g, t: -(opts.delay || 0), life: opts.life ?? Math.max(0.08, dist / (opts.speed ?? 22)), from: from.clone(), to: to.clone(),
      dir, arc: opts.arc || 0, frozen: ctx.frozen, spin: opts.spin || 0, impact: opts.impact, ctx, trail: opts.trail, trailEvery: opts.trailEvery ?? 0.03, trailT: 0 };
    if (ctx.frozen) {
      const k = opts.k ?? 0.55;
      p.g.position.lerpVectors(from, to, k); p.g.position.y += Math.sin(k * Math.PI) * p.arc;
      p.g.visible = true;
    } else p.g.position.copy(from);
    addProj(p);
    return p;
  }

  // ---------------- 共用形狀 ----------------
  // 弧形斬擊：在局部 XY 平面上，用一串方塊排出弧線（外緣亮、內緣暗）
  function arcShape(g, R, a0, a1, n, w, color, edge, thick = 0.08) {
    for (let i = 0; i < n; i++) {
      const a = a0 + (a1 - a0) * (i / (n - 1));
      const taper = Math.sin((i / (n - 1)) * Math.PI); // 兩端細中間粗
      const ww = w * (0.5 + 0.5 * taper);
      const step = (R * Math.abs(a1 - a0)) / (n - 1);
      const tl = Math.max(step * 1.6, ww * 1.05); // 沿弧方向長度，確保相鄰段密實相連（兩端不變細斷裂）
      bx(g, color, tl, ww, thick, Math.cos(a) * (R - ww / 2), Math.sin(a) * (R - ww / 2), 0, true, a);
      if (edge) bx(g, edge, tl, ww * 0.32, thick * 1.2, Math.cos(a) * (R - ww * 0.16), Math.sin(a) * (R - ww * 0.16), 0, true, a);
    }
  }

  // =====================================================================
  //  spikes 地刺
  // =====================================================================
  function spikeShape(g, color, mid, edge, h, w, barbs = 0) {
    // 厚實三段收尖＋底座
    bx(g, color, w * 1.25, h * 0.14, w * 1.25, 0, h * 0.07, 0);
    bx(g, color, w, h * 0.36, w, 0, h * 0.3, 0);
    bx(g, mid, w * 0.66, h * 0.32, w * 0.66, 0, h * 0.62, 0);
    bx(g, edge, w * 0.34, h * 0.24, w * 0.34, 0, h * 0.88, 0, true);
    for (let i = 0; i < barbs; i++) {
      const s = i % 2 ? 1 : -1;
      bx(g, mid, w * 0.7, w * 0.26, w * 0.26, s * w * 0.62, h * (0.36 + i * 0.2), 0, false, s * 0.65);
      bx(g, edge, w * 0.22, w * 0.22, w * 0.22, s * w * 0.95, h * (0.36 + i * 0.2) + w * 0.22, 0, true);
    }
  }
  // 立體方塊環（地面）：一圈厚實小方塊，可帶高光頂
  function blockRing(g, color, hi, radius, n, size, hgt, glow = true, twist = 0) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + twist;
      bx(g, color, size, hgt, size, Math.cos(a) * radius, 0, Math.sin(a) * radius, glow, -a);
      if (hi) bx(g, hi, size * 0.5, hgt * 0.5, size * 0.5, Math.cos(a) * radius, hgt * 0.7, Math.sin(a) * radius, true, -a);
    }
  }
  // 厚實多層光柱：白熱內芯＋中層＋外層＋環繞方塊
  function pillar(g, core, mid, outer, h, w, opts = {}) {
    bx(g, core, w * 0.42, h, w * 0.42, 0, h / 2, 0, true);
    bx(g, mid, w * 0.72, h * 0.96, w * 0.72, 0, h * 0.48, 0, true, 0, 0, Math.PI / 4);
    bx(g, outer, w, h * 0.9, w, 0, h * 0.45, 0, true);
    const bands = opts.bands ?? 4;
    for (let i = 0; i < bands; i++) {
      const y = h * (0.12 + i * (0.8 / Math.max(1, bands - 1)));
      bx(g, core, w * 1.25, h * 0.035, w * 1.25, 0, y, 0, true, 0, 0, i * 0.4);
    }
    if (opts.orbit) {
      for (let i = 0; i < opts.orbit; i++) {
        const a = i * 1.1;
        bx(g, i % 2 ? core : mid, w * 0.26, w * 0.26, w * 0.26, Math.cos(a) * w * 0.95, h * (0.08 + (i / opts.orbit) * 0.85), Math.sin(a) * w * 0.95, true, a);
      }
    }
  }
  // 立體爆裂核心：白熱方塊＋外層斜方塊＋放射粗光芒
  function burstCore(g, core, mid, outer, s, rays = 6) {
    bx(g, core, s * 0.55, s * 0.55, s * 0.55, 0, 0, 0, true);
    bx(g, mid, s * 0.85, s * 0.85, s * 0.85, 0, 0, 0, true, Math.PI / 4, Math.PI / 4);
    bx(g, outer, s * 1.1, s * 1.1, s * 1.1, 0, 0, 0, true, 0, Math.PI / 5, Math.PI / 4);
    for (let i = 0; i < rays; i++) {
      const a = (i / rays) * Math.PI * 2;
      bx(g, i % 2 ? core : mid, s * 0.22, s * 0.9, s * 0.22, Math.cos(a) * s * 0.95, Math.sin(a) * s * 0.95, 0, true, a - Math.PI / 2);
    }
  }

  const BARRACKS = {
    // 初始：軍營大門金白集結方框波紋＋銀藍劍氣斬擊弧＋金屬火花
    '': (ctx) => {
      const { from, to, dir, frozen } = ctx;
      const gy = from.y;
      const door = from.clone().addScaledVector(dir, 1.2); door.y = gy + 0.1;
      // 集結波紋：三層厚實立體方塊環（金／白／金）向外擴散
      const rings = [[0xf59e0b, 0xfef3c7, 0.55, 2.3, 0], [0xfffbeb, 0xffffff, 0.4, 1.8, 0.08], [0xfbbf24, 0xfef9c3, 0.3, 1.35, 0.16]];
      rings.forEach(([c, hi, f, t, d], i) => {
        const g = acquireGroup();
        blockRing(g, c, hi, 1.0, 12, 0.34, 0.2, true, i * 0.26);
        g.position.copy(door);
        const k0 = frozen ? 0.78 : 0.25;
        g.scale.set(f + (t - f) * k0, 1, f + (t - f) * k0);
        addFx({ g, t: -d, life: 0.6, kind: 'bring', from: f, to: t, frozen, spin: i % 2 ? -0.6 : 0.6 });
      });
      // 門前升起的金白集結光柱（短）＋上升光塊
      for (let i = 0; i < 7; i++) {
        const g = acquireGroup();
        const s = 0.18;
        bx(g, i % 2 ? 0xfffbeb : 0xfde047, s, s * 1.6, s, 0, 0, 0, true, Math.PI / 4);
        bx(g, 0xffffff, s * 0.45, s * 1.7, s * 0.45, 0, 0, 0, true, Math.PI / 4);
        const a = (i / 7) * Math.PI * 2;
        g.position.set(door.x + Math.cos(a) * 0.9, gy + 0.2, door.z + Math.sin(a) * 0.9);
        addFx({ g, t: 0, life: 0.55, kind: 'rise', vy: 1.8 + i * 0.12, spin: 4, frozen });
        if (frozen) g.position.y += 0.35 + i * 0.1;
      }
      // 銀藍劍氣斬擊弧：厚實三層（外深藍、主銀藍、白熱內芯）
      const mid = lerp(from, to, 0.62); mid.y = gy + 1.0;
      const g = acquireGroup();
      arcShape(g, 1.45, -1.1, 1.35, 22, 0.62, 0x1d4ed8, null, 0.1);
      arcShape(g, 1.36, -1.05, 1.3, 22, 0.42, 0x60a5fa, null, 0.16);
      arcShape(g, 1.3, -0.95, 1.22, 22, 0.18, 0xf0f9ff, null, 0.22);
      g.position.copy(mid); faceHorizontal(g, dir); g.rotateY(1.0); g.rotateZ(-0.35);
      addFx({ g, t: 0, life: 0.34, kind: 'slash', frozen, sweep: 0.9 });
      // 命中：金屬火花立體爆點
      const hit = to.clone(); hit.y = Math.max(to.y, gy + 0.75);
      debris(hit, [0xe0f2fe, 0x93c5fd, 0xffffff, 0xcbd5e1, 0x60a5fa], 14, 3.4, 0.18, 0.36, { glow: true, gravity: 4, frozen });
      flash(hit, (q) => burstCore(q, 0xffffff, 0xdbeafe, 0x60a5fa, 0.42, 6), 0.16, { frozen, grow: 0.5 });
    },

    // A 鐵壁盾衛：藍色厚重立體方塊盾牆震波猛擊＋藍白護盾光片＋防禦方環
    a: (ctx) => {
      const { from, to, dir, frozen } = ctx;
      const gy = from.y;
      const wallPos = lerp(from, to, 0.52); wallPos.y = gy;
      const g = acquireGroup();
      // 盾牆：4 列 × 3 排厚重藍色方塊＋磚縫亮邊＋中央大盾徽
      const C = [0x1d4ed8, 0x2563eb, 0x3b82f6, 0x1e40af];
      for (let ix = 0; ix < 4; ix++) for (let iy = 0; iy < 3; iy++) {
        const x = (ix - 1.5) * 0.5, y = 0.27 + iy * 0.5;
        bx(g, C[(ix + iy) % 4], 0.47, 0.47, 0.42, x, y, 0);
        bx(g, 0x60a5fa, 0.47, 0.06, 0.44, x, y + 0.22, 0.0, true);
      }
      // 城垛
      for (let ix = 0; ix < 4; ix += 1) if (ix % 2 === 0) bx(g, 0x1e3a8a, 0.34, 0.26, 0.4, (ix - 1.5) * 0.5, 1.66, 0);
      // 兩側盾牆支柱
      for (const s of [-1, 1]) { bx(g, 0x1e3a8a, 0.22, 1.7, 0.56, s * 1.08, 0.85, 0); bx(g, 0x93c5fd, 0.24, 0.1, 0.58, s * 1.08, 1.72, 0, true); }
      // 前方大盾徽（白藍十字＋盾形底）
      bx(g, 0xdbeafe, 0.7, 0.8, 0.08, 0, 0.78, 0.24);
      bx(g, 0x2563eb, 0.18, 0.62, 0.1, 0, 0.8, 0.28, true);
      bx(g, 0x2563eb, 0.56, 0.18, 0.1, 0, 0.86, 0.28, true);
      // 盾牆前沿白色衝擊刃
      bx(g, 0xeff6ff, 2.3, 0.1, 0.12, 0, 0.06, 0.3, true);
      g.position.copy(wallPos); faceHorizontal(g, dir);
      addFx({ g, t: 0, life: 0.55, kind: 'wall', frozen, push: dir.clone().multiplyScalar(0.55) });
      if (frozen) g.position.addScaledVector(dir, 0.2);
      // 盾牆前的震波：豎立厚實方形衝擊框（雙層）
      const wp = wallPos.clone().addScaledVector(dir, 0.55); wp.y = gy + 0.85;
      vFrame(wp, dir, 0x60a5fa, 1.0, 2.3, 0.38, { thick: 0.2, frozen });
      vFrame(wp, dir, 0xdbeafe, 0.7, 1.7, 0.34, { thick: 0.1, frozen });
      // 地面防禦方環（厚實方塊環雙層）
      const gp = wallPos.clone(); gp.y = gy + 0.08;
      for (const [c, hi, f, t, d] of [[0x2563eb, 0x93c5fd, 0.7, 2.2, 0], [0xdbeafe, 0xffffff, 0.45, 1.6, 0.08]]) {
        const q = acquireGroup(); blockRing(q, c, hi, 1.0, 12, 0.3, 0.16, true);
        q.position.copy(gp); const k0 = frozen ? 0.8 : 0.25; q.scale.set(f + (t - f) * k0, 1, f + (t - f) * k0);
        addFx({ g: q, t: -d, life: 0.55, kind: 'bring', from: f, to: t, frozen });
      }
      // 藍白護盾光片：厚實盾形薄片四散翻飛
      const hit = to.clone(); hit.y = Math.max(to.y, gy + 0.7);
      const fwd = Math.atan2(dir.z, dir.x);
      for (let i = 0; i < 9; i++) {
        const q = acquireGroup();
        bx(q, i % 2 ? 0x60a5fa : 0xeff6ff, 0.36, 0.42, 0.1, 0, 0, 0, i % 2 === 0);
        bx(q, 0x1d4ed8, 0.4, 0.08, 0.12, 0, 0.2, 0, true);
        bx(q, 0xbfdbfe, 0.12, 0.3, 0.12, 0, -0.02, 0, true);
        q.position.copy(hit);
        const a = fwd + (i / 8 - 0.5) * 2.8 + rnd(-0.15, 0.15), sp = rnd(2.2, 3.6);
        addFx({ g: q, t: 0, life: 0.55, kind: 'debris', frozen, vx: Math.cos(a) * sp, vy: rnd(1.2, 3.2), vz: Math.sin(a) * sp, grav: 5, rx: rnd(-7, 7), ry: rnd(-7, 7) });
      }
      debris(hit, [0xbfdbfe, 0xffffff, 0x3b82f6], 8, 2.6, 0.14, 0.3, { glow: true, gravity: 2, frozen });
    },

    // B 精銳劍陣：猩紅＋亮金交叉 X 形雙劍氣斬擊光弧＋烈焰火花飛濺
    b: (ctx) => {
      const { from, to, dir, frozen } = ctx;
      const gy = from.y;
      const mid = lerp(from, to, 0.66); mid.y = gy + 1.0;
      // 一道斜向厚實劍氣：外層深色＋主色＋白熱內芯＋兩端彎弧刃尖
      const mk = (tilt, dark, color, core, delay) => {
        const g = acquireGroup();
        const L = 2.7;
        bx(g, dark, L, 0.5, 0.1, 0, 0, 0, true);
        bx(g, color, L * 0.98, 0.34, 0.16, 0, 0, 0, true);
        bx(g, core, L * 0.9, 0.13, 0.22, 0, 0, 0, true);
        for (const s of [-1, 1]) {
          bx(g, color, 0.46, 0.3, 0.14, s * (L / 2 + 0.14), s * 0.16, 0, true, s * 0.55);
          bx(g, core, 0.34, 0.12, 0.2, s * (L / 2 + 0.14), s * 0.16, 0, true, s * 0.55);
          bx(g, dark, 0.34, 0.24, 0.12, s * (L / 2 + 0.46), s * 0.42, 0, true, s * 0.95);
        }
        g.position.copy(mid); faceHorizontal(g, dir); g.rotateZ(tilt);
        addFx({ g, t: -delay, life: 0.36, kind: 'slash', frozen, sweep: 0 });
      };
      mk(Math.PI / 4 + 0.12, 0x881337, 0xf43f5e, 0xfff1f2, 0);     // 猩紅
      mk(-Math.PI / 4 - 0.12, 0xb45309, 0xfacc15, 0xfffbeb, 0.04); // 亮金
      // 交叉點立體閃光
      flash(mid, (q) => burstCore(q, 0xfffbeb, 0xfdba74, 0xf97316, 0.46, 8), 0.18, { frozen, grow: 0.8 });
      // 烈焰火花飛濺（厚實火焰塊）
      const hit = to.clone(); hit.y = Math.max(to.y, gy + 0.7);
      debris(hit, [0xf97316, 0xfde047, 0xef4444, 0xfff7cc, 0xfb923c], 16, 3.8, 0.2, 0.42, { glow: true, gravity: 6, frozen });
      const gp = hit.clone(); gp.y = gy + 0.08;
      const q = acquireGroup(); blockRing(q, 0xfb923c, 0xfef3c7, 1.0, 12, 0.3, 0.16, true);
      q.position.copy(gp); const k0 = frozen ? 0.8 : 0.25; q.scale.set(0.5 + 1.8 * k0, 1, 0.5 + 1.8 * k0);
      addFx({ g: q, t: 0, life: 0.42, kind: 'bring', from: 0.5, to: 2.3, frozen });
    },

    // C 投矛獵兵：帶羽長柄體素戰矛斜飛貫穿＋紫白破風環＋命中穿刺爆花
    c: (ctx) => {
      const { from, dir, frozen } = ctx;
      const gy = from.y;
      const start = from.clone().addScaledVector(dir, 0.6); start.y = gy + 1.25;
      const end = ctx.to.clone(); end.y = Math.max(end.y, gy + 0.75);
      flash(start, (q) => burstCore(q, 0xfaf5ff, 0xe9d5ff, 0xa855f7, 0.36, 4), 0.14, { frozen });
      launch(ctx, (g) => {
        bx(g, 0x8b5a2b, 0.12, 0.12, 1.5, 0, 0, -0.25);                  // 長柄
        bx(g, 0xb07a45, 0.05, 0.13, 1.4, 0, 0.0, -0.25);                // 柄高光
        bx(g, 0x6b4423, 0.16, 0.16, 0.1, 0, 0, -0.98);                  // 尾端握把
        bx(g, 0x9ca3af, 0.18, 0.18, 0.14, 0, 0, 0.55);                  // 矛頭座
        bx(g, 0xe5e7eb, 0.32, 0.08, 0.42, 0, 0, 0.8);                   // 葉形矛頭
        bx(g, 0xf8fafc, 0.14, 0.08, 0.24, 0, 0, 1.1, true);             // 矛尖
        bx(g, 0xc084fc, 0.05, 0.22, 0.38, 0, 0, 0.8, true);             // 紫色矛脊
        // 尾羽（十字四片，厚實）
        bx(g, 0xa855f7, 0.05, 0.28, 0.34, 0, 0.14, -0.8);
        bx(g, 0xa855f7, 0.05, 0.28, 0.34, 0, -0.14, -0.8);
        bx(g, 0xe9d5ff, 0.28, 0.05, 0.34, 0.14, 0, -0.8);
        bx(g, 0xe9d5ff, 0.28, 0.05, 0.34, -0.14, 0, -0.8);
      }, start, end, { speed: 20, arc: 0.55, k: 0.55, scale: 1.15,
        trail: (pos, d, fr) => {
          vFrame(pos, d, Math.random() < 0.5 ? 0xc084fc : 0xf5f3ff, 0.4, 0.8, 0.24, { thick: 0.1, frozen: fr });
        },
        impact: (pos, d, fr) => {
          flash(pos, (q) => {
            bx(q, 0xfaf5ff, 0.16, 0.16, 1.2, 0, 0, 0.1, true);
            burstCore(q, 0xffffff, 0xe9d5ff, 0xa855f7, 0.5, 6);
          }, 0.18, { frozen: fr, dir: d, grow: 0.6 });
          debris(pos, [0xe9d5ff, 0xa855f7, 0xf8fafc, 0xc084fc], 12, 3.4, 0.17, 0.34, { glow: true, gravity: 3, frozen: fr });
        } });
      if (frozen) {
        for (let i = 1; i <= 3; i++) {
          const k = 0.55 - i * 0.15;
          const p = lerp(start, end, k); p.y += Math.sin(k * Math.PI) * 0.55;
          const dd = end.clone().sub(start).normalize();
          vFrame(p, dd, i % 2 ? 0xc084fc : 0xf5f3ff, 0.36 + i * 0.1, 0.8, 0.24, { thick: 0.11, frozen: true });
          vFrame(p, dd, 0x7e22ce, 0.3 + i * 0.1, 0.7, 0.24, { thick: 0.06, frozen: true, rz: Math.PI / 4 });
        }
      }
    },

    // D 狂戰死士：暗紅火焰狂暴震地環＋飛濺火星黑煙＋猩紅血氣劈斬波
    d: (ctx) => {
      const { from, to, dir, frozen } = ctx;
      const gy = from.y;
      const c = lerp(from, to, 0.55); c.y = gy + 0.08;
      // 狂暴震地環：厚實暗紅方塊環＋火焰舌（外焰紅、內焰橘、芯黃）
      const ring = acquireGroup();
      const N = 14;
      for (let i = 0; i < N; i++) {
        const a = (i / N) * Math.PI * 2;
        const r = 1.0;
        bx(ring, i % 2 ? 0x991b1b : 0x7f1d1d, 0.4, 0.22, 0.3, Math.cos(a) * r, 0, Math.sin(a) * r, true, -a + (i % 2 ? 0.5 : -0.5));
        if (i % 2 === 0) {
          bx(ring, 0xdc2626, 0.28, 0.42, 0.28, Math.cos(a) * r, 0.28, Math.sin(a) * r, true, 0, 0, 0.3);
          bx(ring, 0xf97316, 0.18, 0.34, 0.18, Math.cos(a) * r, 0.6, Math.sin(a) * r, true, 0, 0, 0.2);
          bx(ring, 0xfde047, 0.09, 0.2, 0.09, Math.cos(a) * r, 0.84, Math.sin(a) * r, true);
        } else {
          bx(ring, 0xef4444, 0.18, 0.24, 0.18, Math.cos(a) * r, 0.2, Math.sin(a) * r, true);
        }
      }
      ring.position.copy(c);
      addFx({ g: ring, t: 0, life: 0.6, kind: 'bring', from: 0.35, to: 1.4, frozen, spin: 1.2 });
      ring.scale.set(0.35, 1, 0.35);
      if (frozen) ring.scale.set(1.05, 1, 1.05);
      const q2 = acquireGroup(); blockRing(q2, 0xf97316, 0xfde047, 1.0, 10, 0.26, 0.12, true, 0.3);
      q2.position.copy(c); q2.scale.set(frozen ? 1.5 : 0.3, 1, frozen ? 1.5 : 0.3);
      addFx({ g: q2, t: -0.05, life: 0.5, kind: 'bring', from: 0.3, to: 1.9, frozen });
      // 黑煙＋火星（厚實）
      const hit = to.clone(); hit.y = Math.max(to.y, gy + 0.6);
      debris(c.clone().setY(gy + 0.3), [0x1f1f23, 0x2d2a2e, 0x3f3f46], 9, 1.5, 0.36, 0.75, { gravity: -1.2, upMin: 0.8, upMax: 1.4, frozen });
      debris(c.clone().setY(gy + 0.2), [0xf97316, 0xfbbf24, 0xef4444, 0xfde047], 14, 3.2, 0.16, 0.48, { glow: true, gravity: 5, upMul: 1.4, frozen });
      // 猩紅血氣劈斬波：厚實三層豎劈弧
      const g = acquireGroup();
      arcShape(g, 1.55, -0.35, 1.85, 24, 0.7, 0x7f1d1d, null, 0.1);
      arcShape(g, 1.45, -0.3, 1.8, 24, 0.46, 0xbe123c, null, 0.16);
      arcShape(g, 1.38, -0.2, 1.7, 24, 0.18, 0xfda4af, null, 0.22);
      const mid = lerp(from, to, 0.7); mid.y = gy + 1.1;
      g.position.copy(mid); faceHorizontal(g, dir); g.rotateY(1.0); g.rotateZ(0.2);
      addFx({ g, t: 0, life: 0.38, kind: 'slash', frozen, sweep: -0.6, drop: 0.5 });
      void hit;
    },
  };

  const SPIKES = {
    // 初始：銀白鋼刺瞬間破土彈出＋地面金屬刮擦火花與灰塵方塊
    '': (ctx) => {
      const { from, frozen } = ctx;
      const gy = from.y;
      const spots = [[0, 0, 1.15], [0.5, 0.32, 0.85], [-0.46, 0.38, 0.8], [0.34, -0.5, 0.82], [-0.46, -0.36, 0.78], [0.05, 0.55, 0.7]];
      spots.forEach(([x, z, s], i) => {
        const g = acquireGroup();
        spikeShape(g, 0x6b7280, 0xd1d5db, 0xffffff, 1.15 * s, 0.34 * s);
        g.position.set(from.x + x, gy + 0.05, from.z + z);
        addFx({ g, t: -i * 0.015, life: 0.6, kind: 'pop', frozen });
      });
      // 破土：翻起的地面碎塊環
      const cr = acquireGroup();
      blockRing(cr, 0x4b5563, 0x9ca3af, 0.95, 8, 0.3, 0.16, false, 0.3);
      cr.position.set(from.x, gy + 0.06, from.z);
      addFx({ g: cr, t: 0, life: 0.55, kind: 'flash', frozen, grow: 0.3 });
      // 金屬刮擦火花：厚實短條
      for (let i = 0; i < 12; i++) {
        const g = acquireGroup();
        bx(g, i % 3 === 0 ? 0xffffff : (i % 2 ? 0xfef9c3 : 0xfde047), 0.3, 0.1, 0.1, 0, 0, 0, true);
        const a = Math.random() * Math.PI * 2; g.rotation.y = -a;
        g.position.set(from.x, gy + 0.16, from.z);
        const sp = rnd(2.6, 4.4);
        addFx({ g, t: 0, life: 0.3, kind: 'debris', frozen, vx: Math.cos(a) * sp, vy: rnd(0.5, 1.8), vz: Math.sin(a) * sp, grav: 6, rx: 0, ry: 0 });
      }
      // 灰塵方塊（厚實）
      debris(V3(from.x, gy + 0.15, from.z), [0xa8a29e, 0x78716c, 0xd6d3d1], 12, 2.0, 0.26, 0.55, { gravity: 3, frozen, spread: 0.5 });
    },

    // A 倒鉤血刺：鮮紅倒鉤尖刺衝出＋噴濺暗紅血珠方塊＋撕裂紅紋環
    a: (ctx) => {
      const { from, to, frozen } = ctx;
      const gy = from.y;
      const spots = [[0, 0, 1.35], [0.48, 0.38, 1.0], [-0.5, 0.32, 1.02], [0.4, -0.46, 0.96], [-0.42, -0.44, 1.0]];
      spots.forEach(([x, z, s], i) => {
        const g = acquireGroup();
        spikeShape(g, 0x7f1d1d, 0xdc2626, 0xfecaca, 1.15 * s, 0.32 * s, 2);
        g.position.set(from.x + x, gy + 0.05, from.z + z);
        g.rotation.y = i * 0.7;
        addFx({ g, t: -i * 0.012, life: 0.65, kind: 'pop', frozen });
      });
      // 血珠方塊：厚實暗紅血塊往上噴再落下
      const top = V3(from.x, gy + 1.0, from.z);
      debris(top, [0x7f1d1d, 0x991b1b, 0xb91c1c, 0xdc2626], 18, 2.8, 0.22, 0.65, { gravity: 9, upMul: 1.6, frozen, floor: gy + 0.1, bounce: 0.2 });
      // 撕裂紅紋環：厚實歪斜紅色塊組成
      const tr = acquireGroup();
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        bx(tr, i % 3 ? 0xef4444 : 0xfca5a5, 0.56, 0.14, 0.18, Math.cos(a) * 1.0, 0, Math.sin(a) * 1.0, true, -a + 1.1);
        bx(tr, 0x7f1d1d, 0.3, 0.1, 0.26, Math.cos(a) * 1.25, -0.02, Math.sin(a) * 1.25, false, -a);
      }
      tr.position.set(from.x, gy + 0.06, from.z);
      addFx({ g: tr, t: 0, life: 0.55, kind: 'bring', from: 0.4, to: 1.35, frozen, spin: -0.8 });
      tr.scale.set(0.4, 1, 0.4); if (frozen) tr.scale.set(1.08, 1, 1.08);
      const hp = to.clone(); hp.y = Math.max(to.y - 0.2, gy + 0.5);
      debris(hp, [0x991b1b, 0xdc2626, 0x7f1d1d], 7, 1.3, 0.18, 0.55, { gravity: 8, upMin: -0.2, upMax: 0.4, frozen });
    },

    // B 彈射飛針：六管向外四散齊射翠綠毒液飛針＋毒霧綠泡方塊爆開
    b: (ctx) => {
      const { from, to, frozen } = ctx;
      const gy = from.y;
      const center = V3(from.x, gy + 0.45, from.z);
      const aim = horiz(from, to);
      const baseA = Math.atan2(aim.x, aim.z);
      const far = Math.hypot(to.x - from.x, to.z - from.z) > 1.6;
      for (let i = 0; i < 6; i++) {
        const a = far ? baseA + (i - 2.5) * 0.42 : (i / 6) * Math.PI * 2 + 0.25;
        const d = V3(Math.sin(a), 0, Math.cos(a));
        const s = center.clone().addScaledVector(d, 0.75);
        let e;
        if (far && i >= 1 && i <= 4) e = to.clone();
        else { e = center.clone().addScaledVector(d, 3.0); e.y = gy + 1.3 + (i % 2) * 0.5; }
        launch(ctx, (g) => {
          bx(g, 0x15803d, 0.14, 0.14, 0.5, 0, 0, -0.05);             // 針身
          bx(g, 0x4ade80, 0.09, 0.09, 0.52, 0, 0, -0.05, true);      // 毒液芯
          bx(g, 0xbbf7d0, 0.08, 0.08, 0.26, 0, 0, 0.32, true);       // 針尖毒液
          bx(g, 0x22c55e, 0.2, 0.2, 0.14, 0, 0, -0.34, true);        // 尾端毒囊
          bx(g, 0x86efac, 0.06, 0.06, 0.5, 0, 0, -0.64, true);       // 毒液尾跡
        }, s, e, { speed: 14, k: 0.55, delay: (i % 3) * 0.02, arc: 0.15, scale: 1.2,
          impact: (pos, dd, fr) => {
            flash(pos, (q) => burstCore(q, 0xf0fdf4, 0xbbf7d0, 0x22c55e, 0.36, 6), 0.16, { frozen: fr, grow: 1.0 });
            for (let j = 0; j < 7; j++) {
              const bq = acquireGroup();
              const sz = rnd(0.18, 0.32);
              bx(bq, j % 2 ? 0x22c55e : 0x4ade80, sz, sz, sz, 0, 0, 0, true);
              bx(bq, 0xdcfce7, sz * 0.4, sz * 0.4, sz * 0.4, sz * 0.3, sz * 0.3, sz * 0.3, true);
              bq.position.copy(pos);
              const aa = Math.random() * Math.PI * 2, sp = rnd(0.6, 1.8);
              addFx({ g: bq, t: 0, life: rnd(0.45, 0.7), kind: 'bubble', frozen: fr, vx: Math.cos(aa) * sp, vy: rnd(0.6, 1.6), vz: Math.sin(aa) * sp });
            }
            debris(pos, [0x16a34a, 0x14532d], 4, 1.3, 0.26, 0.5, { gravity: -0.4, frozen: fr });
          } });
        flash(s, (q) => burstCore(q, 0xdcfce7, 0x86efac, 0x16a34a, 0.26, 4), 0.12, { frozen });
      }
      debris(center, [0x15803d, 0x22c55e, 0x166534], 7, 1.1, 0.3, 0.6, { gravity: -0.5, frozen });
    },

    // C 彈簧跳板：跳板猛然彈起＋金色螺旋壓縮氣環＋向上紫色彈飛氣流條
    c: (ctx) => {
      const { from, to, frozen } = ctx;
      const gy = from.y;
      const pad = acquireGroup();
      bx(pad, 0x6d28d9, 1.5, 0.18, 1.5, 0, 0, 0);
      bx(pad, 0x8b5cf6, 1.3, 0.06, 1.3, 0, 0.11, 0);
      bx(pad, 0xa78bfa, 1.2, 0.04, 1.2, 0, 0.15, 0, true);
      // 向上大箭頭（厚實）
      bx(pad, 0xf5f3ff, 0.24, 0.06, 0.8, 0, 0.19, 0.0, true);
      bx(pad, 0xf5f3ff, 0.22, 0.06, 0.5, -0.2, 0.19, 0.32, true, 0.8);
      bx(pad, 0xf5f3ff, 0.22, 0.06, 0.5, 0.2, 0.19, 0.32, true, -0.8);
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        for (let k = 0; k < 4; k++) bx(pad, k % 2 ? 0xfacc15 : 0xfde047, 0.28, 0.08, 0.28, sx * 0.6, -0.12 - k * 0.1, sz * 0.6, true, k * 0.6);
      }
      pad.position.set(from.x, gy + 0.36, from.z);
      addFx({ g: pad, t: 0, life: 0.6, kind: 'spring', frozen });
      // 金色螺旋壓縮氣環：厚實方塊環層層上升旋轉
      for (let i = 0; i < 4; i++) {
        const g = acquireGroup();
        blockRing(g, i % 2 ? 0xfde047 : 0xf59e0b, 0xfffbeb, 0.75 - i * 0.08, 8, 0.24, 0.14, true, i * 0.4);
        g.position.set(from.x, gy + 0.1 + i * 0.05, from.z);
        addFx({ g, t: -i * 0.04, life: 0.55, kind: 'spiral', frozen, vy: 2.2, spin: 6 - i });
        if (frozen) { g.position.y += 0.25 + i * 0.24; g.rotation.y += i * 0.5; }
      }
      // 向上紫色彈飛氣流條：厚實立體光柱條（外紫、內白）
      for (let i = 0; i < 8; i++) {
        const g = acquireGroup();
        const h = rnd(0.8, 1.4);
        bx(g, i % 2 ? 0x9333ea : 0xa855f7, 0.2, h, 0.2, 0, 0, 0, true);
        bx(g, 0xf3e8ff, 0.09, h * 0.8, 0.22, 0, h * 0.05, 0, true);
        bx(g, 0xe9d5ff, 0.26, 0.12, 0.26, 0, h * 0.55, 0, true, Math.PI / 4);
        const a = (i / 8) * Math.PI * 2 + 0.4, r = 0.5 + (i % 3) * 0.22;
        g.position.set(from.x + Math.cos(a) * r, gy + 0.35, from.z + Math.sin(a) * r);
        addFx({ g, t: -i * 0.02, life: 0.55, kind: 'rise', vy: 5.5 + rnd(0, 1.5), spin: 0, frozen });
        if (frozen) g.position.y += 0.6 + (i % 3) * 0.45;
      }
      const tp = to.clone(); tp.y = Math.max(to.y, gy + 0.4);
      flash(tp, (q) => burstCore(q, 0xffffff, 0xe9d5ff, 0xa855f7, 0.4, 4), 0.18, { frozen, grow: 0.8 });
    },

    // D 貪婪捕獸夾：雙鋸齒夾顎猛合金屬咬合閃光＋飛散金幣方塊與鋸齒火花
    d: (ctx) => {
      const { from, to, frozen } = ctx;
      const gy = from.y;
      const mkJaw = (side) => {
        const g = acquireGroup();
        bx(g, 0x4b5563, 1.9, 0.22, 0.24, 0, 0, 0);
        bx(g, 0x6b7280, 0.24, 0.22, 0.6, -0.88, 0, side * -0.24);
        bx(g, 0x6b7280, 0.24, 0.22, 0.6, 0.88, 0, side * -0.24);
        for (let i = -3; i <= 3; i++) {
          bx(g, 0xd1d5db, 0.18, 0.36, 0.16, i * 0.25, 0.24, side * -0.05);
          bx(g, 0xf9fafb, 0.09, 0.14, 0.1, i * 0.25, 0.46, side * -0.05, true);
        }
        g.position.set(from.x, gy + 0.32, from.z + side * (frozen ? 0.16 : 0.85));
        addFx({ g, t: 0, life: 0.65, kind: 'jaw', frozen, side, z0: from.z + side * 0.85, z1: from.z + side * 0.16 });
        return g;
      };
      mkJaw(1); mkJaw(-1);
      // 咬合閃光：厚實金黃立體星爆
      const bp = V3(from.x, gy + 0.75, from.z);
      flash(bp, (q) => {
        burstCore(q, 0xffffff, 0xfef9c3, 0xfacc15, 0.36, 8);
        bx(q, 0xfef9c3, 1.5, 0.12, 0.12, 0, 0, 0, true);
        bx(q, 0xfde047, 1.1, 0.12, 0.12, 0, 0, 0, true, Math.PI / 4);
        bx(q, 0xfde047, 1.1, 0.12, 0.12, 0, 0, 0, true, -Math.PI / 4);
      }, 0.22, { frozen, grow: 0.5 });
      // 飛散金幣方塊（厚實立體金幣）
      coinFountain(bp, 12, 3.0, 0.8, { frozen, floor: gy + 0.1, upMul: 0.9 });
      debris(bp, [0xfffbeb, 0xfbbf24, 0xffffff], 10, 4.0, 0.12, 0.32, { glow: true, gravity: 5, frozen });
      const mp = to.clone(); mp.y = Math.max(to.y, gy + 0.5) + 1.1;
      vFrame(mp, V3(0.6, 0, 0.8), 0xfacc15, 0.36, 0.66, 0.6, { thick: 0.12, frozen, rz: Math.PI / 4 });
    },
  };

  function coin(g, s = 1) {
    bx(g, 0xb45309, 0.4 * s, 0.4 * s, 0.1 * s, 0, 0, 0);
    bx(g, 0xfacc15, 0.34 * s, 0.34 * s, 0.12 * s, 0, 0, 0);
    bx(g, 0xfde047, 0.22 * s, 0.22 * s, 0.14 * s, 0, 0, 0, true);
    bx(g, 0xfef9c3, 0.08 * s, 0.08 * s, 0.16 * s, 0, 0, 0, true);
  }
  function coinFountain(pos, n, power, life, opts = {}) {
    if (lod()) n = Math.max(2, Math.ceil(n * 0.45));
    for (let i = 0; i < n; i++) {
      const g = acquireGroup(); coin(g, rnd(0.85, 1.3));
      g.position.copy(pos);
      let a = Math.random() * Math.PI * 2;
      if (opts.angle !== undefined) a = opts.angle + rnd(-(opts.arc ?? Math.PI), opts.arc ?? Math.PI);
      const sp = power * rnd(0.5, 1.1);
      addFx({ g, t: -(opts.delay || 0), life: life * rnd(0.8, 1.15), kind: 'debris', frozen: !!opts.frozen,
        vx: Math.cos(a) * sp, vy: rnd(power * 0.9, power * 1.6) * (opts.upMul ?? 1), vz: Math.sin(a) * sp,
        grav: 11, floor: opts.floor, bounce: 0.35, rx: rnd(6, 14), ry: rnd(-4, 4) });
    }
  }
  const MINER = {
    // 初始：鑽頭高速旋轉迸出橘黃鑽探火星＋噴出灰褐礦石與小金塊
    '': (ctx) => {
      const { from, dir, frozen } = ctx;
      const gy = from.y;
      const drill = V3(from.x, gy + 0.4, from.z);
      for (let i = 0; i < 16; i++) {
        const g = acquireGroup();
        bx(g, i % 3 === 0 ? 0xfff7cc : (i % 2 ? 0xfb923c : 0xfbbf24), 0.28, 0.1, 0.1, 0, 0, 0, true);
        const a = (i / 16) * Math.PI * 2;
        g.rotation.y = -a; g.rotation.z = 0.35;
        g.position.set(drill.x + Math.cos(a) * 0.35, drill.y, drill.z + Math.sin(a) * 0.35);
        const sp = rnd(2.2, 3.6);
        addFx({ g, t: -(i % 3) * 0.03, life: 0.38, kind: 'debris', frozen, vx: Math.cos(a) * sp, vy: rnd(1.0, 2.6), vz: Math.sin(a) * sp, grav: 7, rx: 0, ry: 0 });
      }
      flash(drill, (q) => burstCore(q, 0xfffbeb, 0xfde68a, 0xf59e0b, 0.4, 6), 0.2, { frozen, grow: 0.6 });
      const q = acquireGroup(); blockRing(q, 0xf59e0b, 0xfef3c7, 1.0, 10, 0.26, 0.12, true);
      q.position.set(from.x, gy + 0.06, from.z); q.scale.set(frozen ? 1.0 : 0.4, 1, frozen ? 1.0 : 0.4);
      addFx({ g: q, t: 0, life: 0.45, kind: 'bring', from: 0.4, to: 1.35, frozen });
      const out = drill.clone().addScaledVector(dir, 0.6); out.y = gy + 0.5;
      debris(out, [0x78716c, 0x57534e, 0xa8a29e, 0x92400e], 12, 2.8, 0.3, 0.75, { gravity: 10, upMul: 1.3, frozen, angle: Math.atan2(dir.z, dir.x), arc: 1.0, floor: gy + 0.12, bounce: 0.25 });
      coinFountain(out, 6, 2.3, 0.8, { frozen, angle: Math.atan2(dir.z, dir.x), arc: 0.9, floor: gy + 0.1 });
    },

    // A 深層鑽探：井底衝出金黃礦脈光柱＋大量噴飛大塊金礦與地層碎石塵土
    a: (ctx) => {
      const { from, frozen } = ctx;
      const gy = from.y;
      const col = acquireGroup();
      pillar(col, 0xfffbeb, 0xfacc15, 0xf59e0b, 3.0, 0.72, { bands: 5, orbit: 8 });
      col.position.copy(from).addScaledVector(ctx.dir, 1.7).addScaledVector(ctx.right, 1.5); col.position.y = gy;
      addFx({ g: col, t: 0, life: 0.75, kind: 'column', frozen });
      for (const [c, hi, f, t, d] of [[0xfde047, 0xfffbeb, 0.5, 2.3, 0], [0xf59e0b, 0xfde047, 0.3, 1.7, 0.06]]) {
        const q = acquireGroup(); blockRing(q, c, hi, 1.0, 12, 0.32, 0.16, true);
        q.position.set(from.x, gy + 0.08, from.z); const k0 = frozen ? 0.8 : 0.25; q.scale.set(f + (t - f) * k0, 1, f + (t - f) * k0);
        addFx({ g: q, t: -d, life: 0.6, kind: 'bring', from: f, to: t, frozen });
      }
      const src = V3(from.x, gy + 0.6, from.z);
      for (let i = 0; i < 10; i++) {
        const g = acquireGroup();
        const s = rnd(0.38, 0.56);
        bx(g, 0x78716c, s, s * 0.85, s, 0, 0, 0);
        bx(g, 0xa8a29e, s * 1.02, s * 0.25, s * 0.6, 0, s * 0.2, 0);
        bx(g, 0xfacc15, s * 0.55, s * 0.5, s * 1.04, s * 0.15, s * 0.1, 0, true);
        bx(g, 0xfde047, s * 0.3, s * 0.9, s * 0.4, -s * 0.25, 0, s * 0.2, true);
        g.position.copy(src);
        const a = Math.random() * Math.PI * 2, sp = rnd(1.8, 3.4);
        addFx({ g, t: 0, life: 0.9, kind: 'debris', frozen, vx: Math.cos(a) * sp, vy: rnd(4.0, 6.4), vz: Math.sin(a) * sp, grav: 11, floor: gy + 0.22, bounce: 0.25, rx: rnd(-6, 6), ry: rnd(-6, 6) });
      }
      debris(src, [0x57534e, 0x44403c, 0xa8a29e], 14, 3.2, 0.26, 0.75, { gravity: 10, upMul: 1.5, frozen, floor: gy + 0.12 });
      debris(V3(from.x, gy + 0.3, from.z), [0xd6d3d1, 0xa8a29e], 8, 1.7, 0.38, 0.75, { gravity: -0.6, frozen, spread: 0.7 });
    },

    // B 建材精煉：破碎滾筒青藍精煉火花＋吐出整齊發光石板建材＋白蒸氣
    b: (ctx) => {
      const { from, dir, frozen } = ctx;
      const gy = from.y;
      const roll = from.clone().addScaledVector(dir, 1.0); roll.y = gy + 0.75;
      debris(roll, [0x22d3ee, 0x67e8f9, 0xa5f3fc, 0xffffff, 0x06b6d4], 18, 2.6, 0.14, 0.38, { glow: true, gravity: 5, frozen });
      flash(roll, (q) => { burstCore(q, 0xffffff, 0xcffafe, 0x22d3ee, 0.36, 6); }, 0.18, { frozen, grow: 0.4 });
      const side = new THREE.Vector3().crossVectors(UP, dir).normalize();
      for (let i = 0; i < 4; i++) {
        const g = acquireGroup();
        bx(g, 0x64748b, 0.74, 0.2, 0.74, 0, 0, 0);
        bx(g, 0x94a3b8, 0.76, 0.06, 0.76, 0, 0.1, 0);
        bx(g, 0x38bdf8, 0.58, 0.06, 0.58, 0, 0.15, 0, true);
        bx(g, 0xe0f2fe, 0.24, 0.07, 0.24, 0, 0.17, 0, true);
        // 磚縫
        bx(g, 0x475569, 0.04, 0.21, 0.76, 0, 0, 0);
        const p = roll.clone().addScaledVector(dir, 0.5); p.y = gy + 0.25;
        g.position.copy(p); g.rotation.y = Math.atan2(dir.x, dir.z) + (i % 2 ? 0.08 : -0.06);
        addFx({ g, t: -i * 0.06, life: 0.95, kind: 'slide', frozen, vel: dir.clone().multiplyScalar(2.2) });
        if (frozen) { g.position.addScaledVector(dir, 0.35 + i * 0.78); g.position.addScaledVector(side, (i % 2 ? 0.12 : -0.1)); }
      }
      for (let i = 0; i < 8; i++) {
        const g = acquireGroup();
        const s = rnd(0.28, 0.44);
        bx(g, i % 2 ? 0xf8fafc : 0xe2e8f0, s, s, s, 0, 0, 0);
        bx(g, 0xffffff, s * 0.5, s * 0.5, s * 0.5, s * 0.3, s * 0.3, 0);
        g.position.set(roll.x + rnd(-0.4, 0.4), roll.y + 0.3, roll.z + rnd(-0.3, 0.3));
        addFx({ g, t: -i * 0.05, life: 0.85, kind: 'rise', vy: 1.1, spin: 1.5, drift: rnd(-0.3, 0.3), frozen });
        if (frozen) { g.position.y += 0.3 + i * 0.2; g.scale.setScalar(1 + i * 0.1); }
      }
    },

    // C 賞金雷射鑽：紫色聚焦環射出紫白垂直雷射鑽柱＋炸開紫金懸賞結晶
    c: (ctx) => {
      const { from, to, frozen } = ctx;
      const gy = from.y;
      const cx = from.x, cz = from.z;
      for (let i = 0; i < 3; i++) {
        const g = acquireGroup();
        blockRing(g, i === 1 ? 0xe9d5ff : 0xa855f7, 0xfaf5ff, 1.25 - i * 0.28, 10, 0.26, 0.16, true, i * 0.3);
        g.position.set(cx + ctx.dir.x * 1.2, gy + 1.9 - i * 0.45, cz + ctx.dir.z * 1.2);
        addFx({ g, t: -i * 0.04, life: 0.5, kind: 'spin', frozen, spin: (i % 2 ? -1 : 1) * 4 });
      }
      const beam = acquireGroup();
      // 由上往下的鑽柱：局部 y 向下
      bx(beam, 0xfaf5ff, 0.26, 3.0, 0.26, 0, -1.5, 0, true);
      bx(beam, 0xc084fc, 0.46, 3.0, 0.46, 0, -1.5, 0, true, 0, 0, Math.PI / 4);
      bx(beam, 0x7e22ce, 0.66, 2.9, 0.66, 0, -1.45, 0, true);
      for (let i = 0; i < 9; i++) {
        const a = i * 0.9;
        bx(beam, 0xf0abfc, 0.18, 0.18, 0.18, Math.cos(a) * 0.5, -0.2 - i * 0.32, Math.sin(a) * 0.5, true, a);
      }
      beam.position.set(cx + ctx.dir.x * 1.2, gy + 2.4, cz + ctx.dir.z * 1.2);
      addFx({ g: beam, t: 0, life: 0.55, kind: 'beam', frozen, spin: 7 });
      const gp = V3(cx, gy + 0.15, cz);
      for (let i = 0; i < 12; i++) {
        const g = acquireGroup();
        const s = rnd(0.18, 0.3);
        const gold = i % 3 === 0;
        bx(g, gold ? 0xfacc15 : 0xa855f7, s * 0.7, s * 1.9, s * 0.7, 0, 0, 0, true);
        bx(g, gold ? 0xfef9c3 : 0xe9d5ff, s * 0.34, s * 0.7, s * 0.34, 0, s * 0.95, 0, true);
        g.position.copy(gp);
        const a = Math.random() * Math.PI * 2, sp = rnd(2.0, 3.8);
        addFx({ g, t: 0, life: 0.65, kind: 'debris', frozen, vx: Math.cos(a) * sp, vy: rnd(2.5, 4.8), vz: Math.sin(a) * sp, grav: 10, floor: gy + 0.12, bounce: 0.2, rx: rnd(-8, 8), ry: rnd(-8, 8) });
      }
      flash(gp, (q) => burstCore(q, 0xffffff, 0xf0abfc, 0x9333ea, 0.5, 6), 0.2, { frozen, grow: 0.6 });
      const q = acquireGroup(); blockRing(q, 0xc084fc, 0xf5d0fe, 1.0, 12, 0.28, 0.14, true);
      q.position.set(cx, gy + 0.06, cz); q.scale.set(frozen ? 1.4 : 0.4, 1, frozen ? 1.4 : 0.4);
      addFx({ g: q, t: 0, life: 0.5, kind: 'bring', from: 0.4, to: 1.8, frozen });
      if (ctx.hasTarget) {
        const s = V3(cx, gy + 1.5, cz), e = to.clone();
        const d = e.clone().sub(s); const L = d.length(); d.normalize();
        const cut = acquireGroup();
        bx(cut, 0xfaf5ff, 0.16, 0.16, L, 0, 0, L / 2, true);
        bx(cut, 0xc084fc, 0.32, 0.32, L, 0, 0, L / 2, true, 0, 0, Math.PI / 4);
        bx(cut, 0x7e22ce, 0.46, 0.46, L * 0.98, 0, 0, L / 2, true);
        cut.position.copy(s); orientZ(cut, d);
        addFx({ g: cut, t: 0, life: 0.32, kind: 'flash', frozen, grow: 0.1 });
        debris(e, [0xfacc15, 0xfde047, 0xc084fc, 0xe9d5ff], 10, 2.8, 0.2, 0.55, { glow: true, gravity: 8, frozen });
        flash(e, (qq) => burstCore(qq, 0xffffff, 0xf5d0fe, 0xa855f7, 0.46, 6), 0.16, { frozen });
      }
    },

    // D 淘金賭場：頂部「7」大獎閃耀金光＋噴泉般爆噴旋轉金幣、寶石與彩帶
    d: (ctx) => {
      const { from, frozen } = ctx;
      const gy = from.y;
      const topY = ctx.topY ?? (gy + 2.5);
      const tp = V3(from.x + 1.7, topY + 0.55, from.z + 0.9);
      const seven = acquireGroup();
      // 厚實立體「7」：外框深紅＋金色＋白熱高光
      const seg = (c, sx, sy, x, y, z, glow) => bx(seven, c, sx, sy, 0.16, x, y, z, glow);
      seg(0x991b1b, 0.86, 0.26, 0, 0.36, -0.04);
      for (let i = 0; i < 4; i++) seg(0x991b1b, 0.26, 0.26, 0.26 - i * 0.14, 0.18 - i * 0.19, -0.04);
      seg(0xfde047, 0.74, 0.18, 0, 0.36, 0.04, true);
      for (let i = 0; i < 4; i++) seg(0xfacc15, 0.18, 0.2, 0.26 - i * 0.14, 0.18 - i * 0.19, 0.04, true);
      bx(seven, 0xfffbeb, 0.6, 0.06, 0.18, 0, 0.38, 0.05, true);
      seven.position.copy(tp);
      seven.lookAt(tp.clone().add(V3(0.35, 0.1, 1.0)));
      seven.scale.setScalar(1.3);
      addFx({ g: seven, t: 0, life: 0.95, kind: 'jackpot', frozen });
      const rays = acquireGroup();
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        bx(rays, i % 2 ? 0xfef08a : 0xfbbf24, 0.12, 0.5, 0.08, Math.cos(a) * 1.0, Math.sin(a) * 1.0, -0.08, true, a - Math.PI / 2);
        bx(rays, 0xfffbeb, 0.06, 0.24, 0.09, Math.cos(a) * 1.0, Math.sin(a) * 1.0, -0.07, true, a - Math.PI / 2);
      }
      rays.position.copy(tp);
      rays.quaternion.copy(seven.quaternion);
      addFx({ g: rays, t: 0, life: 0.95, kind: 'rays', frozen, spin: 1.5 });
      const src = V3(from.x, topY - 0.1, from.z + 0.2);
      coinFountain(src, 20, 3.2, 1.15, { frozen, floor: gy + 0.1, upMul: 1.2 });
      for (let i = 0; i < 10; i++) {
        const g = acquireGroup();
        const red = i % 2 === 0;
        bx(g, red ? 0xdc2626 : 0x2563eb, 0.26, 0.26, 0.26, 0, 0, 0, true, Math.PI / 4, Math.PI / 4);
        bx(g, red ? 0xfca5a5 : 0x93c5fd, 0.13, 0.13, 0.28, 0, 0, 0, true, Math.PI / 4, Math.PI / 4);
        bx(g, 0xffffff, 0.07, 0.07, 0.3, 0.04, 0.04, 0, true, Math.PI / 4, Math.PI / 4);
        g.position.copy(src);
        const a = Math.random() * Math.PI * 2, sp = rnd(1.6, 3.2);
        addFx({ g, t: 0, life: 1.05, kind: 'debris', frozen, vx: Math.cos(a) * sp, vy: rnd(3.6, 5.6), vz: Math.sin(a) * sp, grav: 10, floor: gy + 0.12, bounce: 0.3, rx: rnd(-8, 8), ry: rnd(-8, 8) });
      }
      const CC = [0xf472b6, 0x34d399, 0x60a5fa, 0xfbbf24, 0xa78bfa];
      for (let i = 0; i < 14; i++) {
        const g = acquireGroup();
        bx(g, CC[i % CC.length], 0.14, 0.44, 0.05, 0, 0, 0, true);
        g.position.copy(src);
        const a = Math.random() * Math.PI * 2, sp = rnd(1.2, 3.0);
        addFx({ g, t: 0, life: 1.35, kind: 'debris', frozen, vx: Math.cos(a) * sp, vy: rnd(3.0, 5.2), vz: Math.sin(a) * sp, grav: 4.5, rx: rnd(-12, 12), ry: rnd(-12, 12) });
      }
    },
  };

  function runeCube(g, color, edge, s) {
    bx(g, color, s, s, s, 0, 0, 0, true);
    bx(g, edge, s * 0.45, s * 1.06, s * 0.2, 0, 0, 0, true);
    bx(g, edge, s * 0.2, s * 1.06, s * 0.45, 0, 0, 0, true);
  }
  const SUMMONER = {
    // 初始：藍金傳送門同心方形空間裂隙波紋＋藍金符文方塊光柱
    '': (ctx) => {
      const { from, dir, frozen } = ctx;
      const gy = from.y;
      const pc = from.clone().addScaledVector(dir, 1.0); pc.y = gy + 1.6;
      const cols = [[0x2563eb, 0x38bdf8], [0xd97706, 0xfacc15], [0x0284c7, 0x7dd3fc], [0xeab308, 0xfde047]];
      for (let i = 0; i < 4; i++) {
        const g = acquireGroup();
        const [c, hi] = cols[i];
        // 厚實方框：粗邊＋四角立體方塊
        frameZ(g, c, 1, 0.16, 0, true);
        frameZ(g, hi, 1, 0.07, 0.03, true);
        for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) bx(g, hi, 0.2, 0.2, 0.2, x * 0.5, y * 0.5, 0, true, Math.PI / 4);
        g.position.copy(pc); orientZ(g, dir);
        const f = 0.5 + i * 0.25, t = 1.7 + i * 0.6;
        const k0 = frozen ? 0.75 : 0.2;
        const r = f + (t - f) * k0; g.scale.set(r, r, 1);
        if (i % 2) g.rotateZ(Math.PI / 4);
        addFx({ g, t: -i * 0.05, life: 0.65, kind: 'pframe', from: f, to: t, frozen, spin: i % 2 ? -0.8 : 0.8 });
      }
      const sp = from.clone().addScaledVector(dir, 1.6);
      const col = acquireGroup();
      pillar(col, 0xffffff, 0x7dd3fc, 0x2563eb, 3.0, 0.9, { bands: 4, orbit: 0 });
      col.position.set(sp.x, gy, sp.z);
      addFx({ g: col, t: 0, life: 0.75, kind: 'column', frozen });
      for (const [c, hi, f, t, d] of [[0x38bdf8, 0xe0f2fe, 0.4, 1.6, 0], [0xfacc15, 0xfef9c3, 0.3, 1.2, 0.08]]) {
        const q = acquireGroup(); blockRing(q, c, hi, 1.0, 10, 0.28, 0.14, true);
        q.position.set(sp.x, gy + 0.06, sp.z); const k0 = frozen ? 0.8 : 0.25; q.scale.set(f + (t - f) * k0, 1, f + (t - f) * k0);
        addFx({ g: q, t: -d, life: 0.65, kind: 'bring', from: f, to: t, frozen });
      }
      for (let i = 0; i < 9; i++) {
        const g = acquireGroup();
        runeCube(g, i % 2 ? 0x0ea5e9 : 0xeab308, i % 2 ? 0xe0f2fe : 0xfef9c3, 0.28);
        const a = i * 0.8;
        g.position.set(sp.x + Math.cos(a) * 0.7, gy + 0.2 + i * 0.1, sp.z + Math.sin(a) * 0.7);
        addFx({ g, t: 0, life: 0.85, kind: 'orbit', frozen, cx: sp.x, cz: sp.z, a0: a, r: 0.7, w: 5, vy: 2.6 });
        if (frozen) { const aa = a + 1.2; g.position.set(sp.x + Math.cos(aa) * 0.7, gy + 0.3 + i * 0.32, sp.z + Math.sin(aa) * 0.7); }
      }
    },

    // A 聖光軍團：聖殿門降下金白神聖光柱＋天使聖光翼紋＋潔白聖光方塊
    a: (ctx) => {
      const { from, dir, frozen } = ctx;
      const gy = from.y;
      const sp = from.clone().addScaledVector(dir, 1.55);
      const col = acquireGroup();
      pillar(col, 0xffffff, 0xfef3c7, 0xfde68a, 3.2, 0.8, { bands: 5, orbit: 6 });
      bx(col, 0xfde68a, 1.15, 0.2, 1.15, 0, 3.2, 0, true, 0, 0, Math.PI / 4);
      bx(col, 0xfffbeb, 0.65, 0.16, 0.65, 0, 3.38, 0, true);
      col.position.set(sp.x, gy, sp.z);
      addFx({ g: col, t: 0, life: 0.85, kind: 'descend', frozen });
      // 天使聖光翼紋：左右各 5 根厚實羽毛（白／金層次）
      const wing = acquireGroup();
      const right = new THREE.Vector3().crossVectors(UP, dir).normalize();
      for (const s of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
          const len = 1.05 - i * 0.1;
          const x = s * (0.75 + i * 0.32);
          bx(wing, 0xfcd34d, 0.28, len, 0.12, x, 1.9 + i * 0.24 + len / 2 - 0.3, -0.02, true, s * -0.35);
          bx(wing, i % 2 ? 0xffffff : 0xfffbeb, 0.18, len * 0.9, 0.16, x, 1.9 + i * 0.24 + len / 2 - 0.3, 0.02, true, s * -0.35);
        }
        bx(wing, 0xffffff, 0.36, 0.36, 0.16, s * 0.6, 1.7, 0, true, Math.PI / 4);
      }
      wing.position.set(sp.x, gy, sp.z); faceHorizontal(wing, right);
      addFx({ g: wing, t: 0, life: 0.85, kind: 'wings', frozen });
      for (const [c, hi, f, t, d] of [[0xfacc15, 0xfef9c3, 0.5, 1.9, 0], [0xffffff, 0xfffbeb, 0.3, 1.4, 0.06]]) {
        const q = acquireGroup(); blockRing(q, c, hi, 1.0, 12, 0.28, 0.14, true, d * 3);
        q.position.set(sp.x, gy + 0.06, sp.z); const k0 = frozen ? 0.8 : 0.25; q.scale.set(f + (t - f) * k0, 1, f + (t - f) * k0);
        addFx({ g: q, t: -d, life: 0.75, kind: 'bring', from: f, to: t, frozen });
      }
      for (let i = 0; i < 11; i++) {
        const g = acquireGroup();
        const s = rnd(0.14, 0.24);
        bx(g, i % 2 ? 0xffffff : 0xfef9c3, s, s, s, 0, 0, 0, true, Math.PI / 4);
        const a = Math.random() * Math.PI * 2, r = rnd(0.3, 1.2);
        g.position.set(sp.x + Math.cos(a) * r, gy + rnd(2.2, 4.0), sp.z + Math.sin(a) * r);
        addFx({ g, t: -i * 0.03, life: 1.0, kind: 'rise', vy: -0.9, spin: 2, frozen });
      }
    },

    // B 狂風先鋒：三道傳送門捲出青白體素旋風渦流＋高速前衝風刃條紋
    b: (ctx) => {
      const { from, dir, frozen } = ctx;
      const gy = from.y;
      const right = new THREE.Vector3().crossVectors(UP, dir).normalize();
      const lat = new THREE.Vector3(0.93, 0, -0.37); // 沿畫面水平方向排開三道旋風
      for (let p = -1; p <= 1; p++) {
        const c = from.clone().addScaledVector(lat, p * 2.3).addScaledVector(dir, 1.9).addScaledVector(right, 0.4);
        // 螺旋漏斗：6 層清楚分開的水平風環，半徑由下往上逐層放大，每環是連續的切線長條圍成的閉合環，層層錯開角度呈螺旋
        const L = 6;
        for (let i = 0; i < L; i++) {
          const g = acquireGroup();
          const rr = 0.26 + i * 0.17;
          const n = 8 + i;
          const seg = (2 * Math.PI * rr) / n * 1.25;
          const col = i % 2 ? 0x22d3ee : 0x0e7490;
          for (let k = 0; k < n; k++) {
            const a = (k / n) * Math.PI * 2;
            bx(g, k % 3 === 0 ? 0xecfeff : col, seg, 0.16, 0.2, Math.cos(a) * rr, 0, Math.sin(a) * rr, true, 0, 0, a + Math.PI / 2);
          }
          g.rotation.y = i * 0.45 + p * 0.4;
          g.position.set(c.x, gy + 0.12 + i * 0.4, c.z);
          addFx({ g, t: -i * 0.03, life: 0.75, kind: 'spin', frozen, spin: 7 - i * 0.4 });
        }
        const core = acquireGroup();
        bx(core, 0xffffff, 0.12, 0.3, 0.12, 0, 0.15, 0, true);
        core.position.set(c.x, gy + 0.04, c.z);
        addFx({ g: core, t: 0, life: 0.7, kind: 'flash', frozen, grow: 0.1 });
        for (let i = 0; i < 2; i++) {
          const g = acquireGroup();
          const len = 1.0 + i * 0.35;
          bx(g, 0x0891b2, 0.14, 0.14, len, 0, 0, 0, true);
          bx(g, i % 2 ? 0xcffafe : 0x67e8f9, 0.08, 0.08, len * 1.02, 0, 0, 0, true);
          bx(g, 0xffffff, 0.04, 0.04, len * 0.6, 0, 0, len * 0.3, true);
          const s = c.clone().addScaledVector(dir, 0.9); s.y = gy + 0.45 + i * 0.75;
          g.position.copy(s); orientZ(g, dir);
          addFx({ g, t: -(i * 0.05 + (p + 1) * 0.03), life: 0.42, kind: 'dash', frozen, vel: dir.clone().multiplyScalar(9) });
          if (frozen) g.position.addScaledVector(dir, 1.1 + i * 0.8 + (p + 1) * 0.15);
        }
      }
    },

    // C 秘法弓法團：尖拱門旋轉紫金魔法陣方框＋齊射紫光秘法能量箭與符文碎片
    c: (ctx) => {
      const { from, dir, frozen } = ctx;
      const gy = from.y;
      const pc = from.clone().addScaledVector(dir, 1.05).addScaledVector(ctx.right, 0.55); pc.y = gy + 1.6;
      const outer = acquireGroup();
      frameZ(outer, 0x7e22ce, 1.9, 0.2, 0, true);
      frameZ(outer, 0xc084fc, 1.9, 0.09, 0.04, true);
      for (const [x, y] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        bx(outer, 0xe9d5ff, 0.3, 0.3, 0.16, x * 0.95, y * 0.95, 0, true, Math.PI / 4);
        bx(outer, 0xa855f7, 0.16, 0.16, 0.2, x * 0.95, y * 0.95, 0.04, true);
      }
      outer.position.copy(pc); orientZ(outer, dir);
      addFx({ g: outer, t: 0, life: 0.85, kind: 'spin', frozen, spin: 1.2, axis: 'z' });
      const inner = acquireGroup();
      frameZ(inner, 0xd97706, 1.15, 0.16, 0.02, true);
      frameZ(inner, 0xfde047, 1.15, 0.07, 0.05, true);
      runeCube(inner, 0xa855f7, 0xf5f3ff, 0.36);
      inner.position.copy(pc); orientZ(inner, dir); inner.rotateZ(Math.PI / 4);
      addFx({ g: inner, t: 0, life: 0.85, kind: 'spin', frozen, spin: -2.2, axis: 'z' });
      const right = new THREE.Vector3().crossVectors(UP, dir).normalize();
      const tgt = ctx.hasTarget ? ctx.to.clone() : from.clone().addScaledVector(dir, 5.0).setY(gy + 0.8);
      for (let i = -1; i <= 1; i++) {
        const s = pc.clone().addScaledVector(right, i * 0.35).addScaledVector(dir, 0.3);
        const e = tgt.clone().addScaledVector(right, i * 0.45);
        launch(ctx, (g) => {
          bx(g, 0x7e22ce, 0.18, 0.18, 0.6, 0, 0, 0.05, true);
          bx(g, 0xc084fc, 0.12, 0.12, 0.66, 0, 0, 0.08, true);
          bx(g, 0xf5f3ff, 0.06, 0.06, 0.7, 0, 0, 0.1, true);
          bx(g, 0xe9d5ff, 0.24, 0.08, 0.28, 0, 0, 0.46, true);        // 箭頭
          bx(g, 0xa855f7, 0.08, 0.3, 0.24, 0, 0.12, -0.26, true);     // 能量尾羽
          bx(g, 0xa855f7, 0.08, 0.3, 0.24, 0, -0.12, -0.26, true);
          bx(g, 0xd8b4fe, 0.06, 0.06, 0.7, 0, 0, -0.62, true);
        }, s, e, { speed: 18, k: 0.5 + i * 0.08, delay: (i + 1) * 0.03, scale: 1.15,
          impact: (pos, d, fr) => {
            flash(pos, (q) => burstCore(q, 0xffffff, 0xe9d5ff, 0xa855f7, 0.42, 6), 0.18, { frozen: fr });
            for (let j = 0; j < 5; j++) {
              const r = acquireGroup(); runeCube(r, 0x7e22ce, 0xe9d5ff, 0.2);
              r.position.copy(pos);
              const a = Math.random() * Math.PI * 2, sp = rnd(1.5, 3.0);
              addFx({ g: r, t: 0, life: 0.55, kind: 'debris', frozen: fr, vx: Math.cos(a) * sp, vy: rnd(1.0, 2.8), vz: Math.sin(a) * sp, grav: 6, rx: rnd(-8, 8), ry: rnd(-8, 8) });
            }
          } });
      }
    },

    // D 方塊巨像：胸口符文門爆出熾紅熔岩地裂衝擊波＋巨型深紅符文石塊＋地震方環
    d: (ctx) => {
      const { from, dir, frozen } = ctx;
      const gy = from.y;
      const chest = from.clone().addScaledVector(dir, 0.3); chest.y = gy + 1.45;
      flash(chest, (q) => burstCore(q, 0xfff1f2, 0xfecaca, 0xef4444, 0.6, 8), 0.22, { frozen, dir, grow: 0.8 });
      const c = from.clone().addScaledVector(dir, 1.9);
      const cracks = acquireGroup();
      const baseA = Math.atan2(dir.x, dir.z);
      for (let k = -2; k <= 2; k++) {
        const a = baseA + k * 0.42;
        let px = 0, pz = 0;
        for (let s = 0; s < 5; s++) {
          const L = 0.48;
          const wob = (s % 2 ? 1 : -1) * 0.25;
          const aa = a + wob;
          const nx = px + Math.sin(aa) * L, nz = pz + Math.cos(aa) * L;
          const mx = (px + nx) / 2, mz = (pz + nz) / 2;
          bx(cracks, 0x450a0a, 0.42 - s * 0.04, 0.14, L * 1.1, mx, 0, mz, false, -aa);
          bx(cracks, s < 3 ? 0xf97316 : 0xef4444, 0.18, 0.18, L * 0.95, mx, 0.04, mz, true, -aa);
          bx(cracks, 0xfde047, 0.07, 0.2, L * 0.6, mx, 0.05, mz, true, -aa);
          // 裂縫旁翹起的地塊
          if (s % 2 === 0) bx(cracks, 0x7f1d1d, 0.26, 0.2, 0.26, mx + Math.cos(aa) * 0.3, 0.08, mz - Math.sin(aa) * 0.3, false, -aa, 0.3);
          px = nx; pz = nz;
        }
      }
      cracks.position.set(from.x + dir.x * 0.9, gy + 0.06, from.z + dir.z * 0.9);
      addFx({ g: cracks, t: 0, life: 0.85, kind: 'crack', frozen });
      for (const [c2, hi, f, t, d, ry] of [[0xb91c1c, 0xfca5a5, 0.6, 2.2, 0, 0], [0x7f1d1d, 0xef4444, 0.4, 2.6, 0.08, 0.2], [0xfb923c, 0xfde047, 0.3, 1.6, 0.04, 0.78]]) {
        const q = acquireGroup(); blockRing(q, c2, hi, 1.0, 12, 0.36, 0.2, true);
        q.position.set(c.x, gy + 0.08, c.z); q.rotation.y = ry; const k0 = frozen ? 0.8 : 0.2; q.scale.set(f + (t - f) * k0, 1, f + (t - f) * k0);
        addFx({ g: q, t: -d, life: 0.7, kind: 'bring', from: f, to: t, frozen });
      }
      for (let i = 0; i < 8; i++) {
        const g = acquireGroup();
        const s = rnd(0.42, 0.64);
        bx(g, 0x7f1d1d, s, s * 0.9, s, 0, 0, 0);
        bx(g, 0x991b1b, s * 1.02, s * 0.3, s * 0.5, 0, s * 0.2, 0);
        bx(g, 0xef4444, s * 0.18, s * 0.6, s * 1.04, 0, 0, 0, true);
        bx(g, 0xfca5a5, s * 0.5, s * 0.14, s * 1.05, 0, s * 0.05, 0, true);
        const a = baseA + rnd(-1.3, 1.3), r = rnd(0.6, 1.6);
        g.position.set(c.x + Math.sin(a) * r * 0.4, gy + 0.2, c.z + Math.cos(a) * r * 0.4);
        const sp = rnd(1.2, 2.6);
        addFx({ g, t: -i * 0.02, life: 0.95, kind: 'debris', frozen, vx: Math.sin(a) * sp, vy: rnd(3.5, 5.8), vz: Math.cos(a) * sp, grav: 12, floor: gy + s * 0.45, bounce: 0.15, rx: rnd(-4, 4), ry: rnd(-4, 4) });
      }
      debris(V3(c.x, gy + 0.3, c.z), [0xf97316, 0xfb923c, 0xfde047], 14, 3.2, 0.16, 0.5, { glow: true, gravity: 6, upMul: 1.5, frozen });
    },
  };

  const TABLES = { barracks: BARRACKS, spikes: SPIKES, miner: MINER, summoner: SUMMONER };

  // 定格時把碎塊往前推一小段，讓畫面呈現「爆散中」
  function settleFrozen(startIdx, projStart) {
    for (let i = startIdx; i < effects.length; i++) {
      const e = effects[i];
      if (!e.frozen) continue;
      if (e.kind === 'debris' || e.kind === 'bubble') {
        const tt = rnd(0.16, 0.34);
        e.g.position.x += e.vx * tt; e.g.position.z += e.vz * tt;
        e.g.position.y += e.vy * tt - 0.5 * (e.kind === 'bubble' ? 0 : e.grav) * tt * tt;
        if (e.floor !== undefined && e.g.position.y < e.floor) e.g.position.y = e.floor;
        e.g.rotation.x += e.rx * tt; e.g.rotation.y += e.ry * tt;
      }
    }
    void projStart;
  }

  // ---------- 主要入口 ----------
  // opts: { type, branch, from, to?, groundY?, topY?, showcase?, scale? }
  //  from：建築位置（可用建築原點或地面點；groundY 未給時取 from.y，但若 from 明顯在空中則以 0 為地面，建議傳 groundY）
  function spawnTowerAttack(opts = {}) {
    const type = opts.type;
    if (!UTILITY_VFX_TYPES.includes(type)) return false;
    const table = TABLES[type];
    const br = opts.branch && table[opts.branch] ? opts.branch : '';
    const fn = table[br];
    if (!fn || !opts.from) return false;
    const frozen = !!opts.showcase;
    const gy = opts.groundY ?? (opts.from.y ?? 0);
    const from = V3(opts.from.x, gy, opts.from.z);
    const hasTarget = !!opts.to;
    let to;
    if (hasTarget) to = V3(opts.to.x, opts.to.y ?? gy + 0.7, opts.to.z);
    else {
      const fd = opts.dir ? V3(opts.dir.x, 0, opts.dir.z).normalize() : V3(0, 0, 1);
      const dist = type === 'spikes' ? 0 : 3.4;
      to = from.clone().addScaledVector(fd, dist); to.y = gy + 0.7;
    }
    let dir = horiz(from, to);
    if (opts.dir && (!hasTarget || Math.hypot(to.x - from.x, to.z - from.z) < 0.3)) dir = V3(opts.dir.x, 0, opts.dir.z).normalize();
    const right = new THREE.Vector3().crossVectors(UP, dir).normalize();
    const fxStart = effects.length, pjStart = projectiles.length;
    fn({ from, to, dir, right, frozen, gy, hasTarget, topY: opts.topY, type, branch: br });
    if (frozen) settleFrozen(fxStart, pjStart);
    // 預設整體縮放 0.65×：與第一批武器特效（加農砲等）比例齊平，不蓋住建築本體；opts.scale 可覆寫
    const vs = opts.scale ?? UTILITY_VFX_DEFAULT_SCALE;
    if (vs !== 1) {
      for (let i = fxStart; i < effects.length; i++) { effects[i].vs = vs; effects[i].g.scale.multiplyScalar(vs); }
      for (let i = pjStart; i < projectiles.length; i++) { projectiles[i].vs = vs; projectiles[i].g.scale.multiplyScalar(vs); }
    }
    return true;
  }

  // ---------- 更新 ----------
  const gy0 = (e) => (e.y0 ??= e.g.position.y);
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
    const fade = (start) => (k > start ? Math.max(0.01, 1 - (k - start) / (1 - start)) : 1);
    switch (e.kind) {
      case 'debris': {
        e.vy -= e.grav * dt;
        e.g.position.x += e.vx * dt; e.g.position.y += e.vy * dt; e.g.position.z += e.vz * dt;
        if (e.floor !== undefined && e.g.position.y < e.floor && e.vy < 0) {
          e.g.position.y = e.floor; e.vy = -e.vy * (e.bounce || 0); e.vx *= 0.7; e.vz *= 0.7;
        }
        e.g.rotation.x += e.rx * dt; e.g.rotation.y += e.ry * dt;
        if (k > 0.7) e.g.scale.setScalar(Math.max(0.01, 1 - (k - 0.7) / 0.3));
        break;
      }
      case 'bubble': {
        e.g.position.x += e.vx * dt; e.g.position.y += e.vy * dt; e.g.position.z += e.vz * dt;
        e.vy *= 0.96;
        const s = (0.6 + 0.4 * Math.min(1, k * 3)) * fade(0.7);
        e.g.scale.setScalar(Math.max(0.01, s));
        break;
      }
      case 'flash': {
        const s = 1 + (e.grow || 0) * k;
        e.g.scale.setScalar(Math.max(0.01, s * (1 - k * k)));
        break;
      }
      case 'gframe': {
        const r = e.from + (e.to - e.from) * (1 - (1 - k) * (1 - k));
        e.g.scale.set(r, fade(0.6), r);
        if (e.spin) e.g.rotation.y += dt * e.spin;
        break;
      }
      case 'pframe': {
        const r = e.from + (e.to - e.from) * (1 - (1 - k) * (1 - k));
        e.g.scale.set(r, r, Math.max(0.01, 1 - k * 0.8));
        if (e.spin) e.g.rotation.z += dt * e.spin;
        break;
      }
      case 'slash': {
        const s = k < 0.2 ? 0.5 + (k / 0.2) * 0.5 : 1;
        e.g.scale.setScalar(Math.max(0.01, s * fade(0.55)));
        if (e.sweep) e.g.rotateZ(dt * e.sweep);
        if (e.drop) e.g.position.y -= dt * e.drop;
        break;
      }
      case 'wall': {
        const s = (e.base || 1) * (k < 0.15 ? 0.4 + (k / 0.15) * 0.6 : 1);
        e.g.scale.set(s, s * fade(0.65), s);
        if (e.push && k < 0.6) e.g.position.addScaledVector(e.push, dt * 1.6);
        break;
      }
      case 'rise': {
        e.g.position.y += e.vy * dt;
        if (e.drift) e.g.position.x += e.drift * dt;
        if (e.spin) e.g.rotation.y += dt * e.spin;
        e.g.scale.setScalar(fade(0.6));
        break;
      }
      case 'pop': {
        // 破土彈出：快速升起，停留，再縮回地下
        const up = k < 0.18 ? Math.sin((k / 0.18) * Math.PI / 2) : (k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3);
        e.g.scale.set(1, Math.max(0.01, up), 1);
        break;
      }
      case 'spring': {
        const y = k < 0.25 ? Math.sin((k / 0.25) * Math.PI / 2) * 0.55 : 0.55 * Math.max(0, Math.cos(((k - 0.25) / 0.75) * Math.PI * 1.5)) * (1 - k);
        e.baseY ??= e.g.position.y;
        e.g.position.y = e.baseY + y;
        e.g.scale.setScalar(fade(0.8));
        break;
      }
      case 'spiral': {
        e.g.position.y += e.vy * dt;
        e.g.rotation.y += dt * e.spin;
        e.g.scale.setScalar(fade(0.6));
        break;
      }
      case 'jaw': {
        // 夾顎由兩側往中間猛合
        const kk = k < 0.2 ? 1 - (k / 0.2) : 0;
        e.g.position.z = e.z1 + (e.z0 - e.z1) * kk;
        if (k >= 0.2 && k < 0.32) e.g.position.y = gy0(e) + Math.sin((k - 0.2) / 0.12 * Math.PI) * 0.08;
        e.g.scale.setScalar(fade(0.75));
        break;
      }
      case 'column': {
        const s = k < 0.2 ? 0.1 + (k / 0.2) * 0.9 : 1;
        e.g.scale.set(fade(0.6) * (k < 0.2 ? 0.6 + k * 2 : 1), Math.max(0.01, s), fade(0.6) * (k < 0.2 ? 0.6 + k * 2 : 1));
        break;
      }
      case 'descend': {
        const s = k < 0.25 ? 0.05 + (k / 0.25) * 0.95 : 1;
        e.g.scale.set(1, Math.max(0.01, s), 1);
        if (k > 0.65) { const f = fade(0.65); e.g.scale.x = f; e.g.scale.z = f; }
        break;
      }
      case 'wings': {
        const s = k < 0.3 ? 0.2 + (k / 0.3) * 0.8 : 1;
        e.g.scale.set(Math.max(0.01, s), Math.max(0.01, s * 0.9 + 0.1), 1);
        e.g.scale.multiplyScalar(fade(0.65));
        break;
      }
      case 'beam': {
        const s = k < 0.12 ? k / 0.12 : 1;
        e.g.scale.set(fade(0.65), Math.max(0.01, s), fade(0.65));
        e.g.rotation.y += dt * (e.spin || 0);
        break;
      }
      case 'spin': {
        if (e.axis === 'z') e.g.rotation.z += dt * e.spin; else e.g.rotation.y += dt * e.spin;
        const s = k < 0.15 ? 0.3 + (k / 0.15) * 0.7 : 1;
        e.g.scale.setScalar(Math.max(0.01, s * fade(0.65)));
        break;
      }
      case 'slide': {
        e.g.position.addScaledVector(e.vel, dt * (1 - k * 0.6));
        e.g.scale.setScalar(fade(0.7));
        break;
      }
      case 'dash': {
        e.g.position.addScaledVector(e.vel, dt);
        e.g.scale.set(1, 1, 1 + k * 0.6);
        e.g.scale.multiplyScalar(fade(0.6));
        break;
      }
      case 'jackpot': {
        const s = k < 0.2 ? 0.2 + (k / 0.2) * 1.0 : 1.2 + Math.sin(e.t * 18) * 0.08;
        e.g.scale.setScalar(Math.max(0.01, s * fade(0.7)));
        break;
      }
      case 'rays': {
        e.g.rotation.z += dt * e.spin;
        const s = k < 0.2 ? 0.3 + (k / 0.2) * 0.7 : 1;
        e.g.scale.setScalar(Math.max(0.01, s * fade(0.7)));
        break;
      }
      case 'orbit': {
        e.a = (e.a ?? e.a0) + dt * e.w;
        e.g.position.x = e.cx + Math.cos(e.a) * e.r;
        e.g.position.z = e.cz + Math.sin(e.a) * e.r;
        e.g.position.y += e.vy * dt;
        e.g.rotation.y += dt * 4;
        e.g.scale.setScalar(fade(0.7));
        break;
      }
      case 'bring': {
        const r = e.from + (e.to - e.from) * (1 - (1 - k) * (1 - k));
        e.g.scale.set(r, Math.max(0.01, fade(0.65)), r);
        if (e.spin) e.g.rotation.y += dt * e.spin;
        break;
      }
      case 'crack': {
        const s = k < 0.25 ? 0.1 + (k / 0.25) * 0.9 : 1;
        e.g.scale.set(Math.max(0.01, s), 1, Math.max(0.01, s));
        if (k > 0.7) e.g.scale.y = fade(0.7);
        break;
      }
      default: {
        e.g.scale.setScalar(fade(0.6));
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
      p.g.position.y += Math.sin(k * Math.PI) * p.arc;
      if (p.spin) p.g.rotateZ(dt * p.spin);
      const pvs = p.vs || 1;
      const scaleNew = (s0) => { if (pvs !== 1) for (let j = s0; j < effects.length; j++) { effects[j].vs = pvs; effects[j].g.scale.multiplyScalar(pvs); } };
      if (p.trail) {
        p.trailT += dt;
        if (p.trailT >= p.trailEvery * 2) { p.trailT = 0; const s0 = effects.length; p.trail(p.g.position.clone(), p.dir, false); scaleNew(s0); }
      }
      if (k >= 1) {
        if (p.impact) { const s0 = effects.length; p.impact(p.to, p.dir, false); scaleNew(s0); }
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
      cache: utilityVfxCacheStats(), rootChildren: root.children.length,
    };
  }
  return { spawnTowerAttack, spawnUtilityEffect: spawnTowerAttack, update, clear, dispose, stats: statsOut, root };
}
export const createVoxelVfxSystem = createUtilityVfxSystem;

// 靜態預覽：定格「觸發／運作瞬間＋飛行彈體＋命中爆裂」
export function spawnShowcaseFrame(THREE, scene, type, branch, from, to, opts = {}) {
  const sys = opts.system || createUtilityVfxSystem(THREE, scene);
  sys.spawnTowerAttack({ type, branch, from, to, showcase: true, groundY: opts.groundY, topY: opts.topY, dir: opts.dir, scale: opts.scale });
  return sys;
}
export const spawnUtilityShowcaseFrame = spawnShowcaseFrame;
