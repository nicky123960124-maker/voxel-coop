// 20261224e 能量／水晶／光環塔 體素攻擊與運作特效 v2（第 2 組：ice 寒冰、tesla 磁暴、charm 迷惑、aura 光環，共 20 套）
// - v2 全面厚實立體化：對齊機槍／加農／狙擊標竿（白熱內芯＋厚實外層結構＋立體節點方環＋多層命中雕塑）
// - 絕無單色細線、絕無扁平貼地煎餅、絕無迷你玩具彈體
// - 共用單一單位方塊幾何＋材質快取、物件池、同屏上限（160/240）＋超載自動降載、零洩漏
// - 純視覺，不影響伺服器判定

export const ENERGY_VFX_TYPES = ['ice', 'tesla', 'charm', 'aura'];
export const MAX_ACTIVE_PROJ = 160;
export const MAX_ACTIVE_FX = 240;
export const LOD_PROJ_THRESHOLD = 80;

export const ENERGY_VFX_VARIANT_INFO = {
  ice: {
    '': { name: '初始｜寒冰塔', feat: '巨型多層切面青白雙尖冰晶戰梭＋旋轉碎冰環｜核心冰霜星芒｜命中爆裂 18+ 冰晶碎塊＋雙層立體階梯霜環' },
    a: { name: 'A｜單冰塔', feat: '超粗壯多段極冰長槍（四片立體菱形護翼＋尾端雙層聚能方框）｜命中升起巨型尖刺冰山晶簇牢籠' },
    b: { name: 'B｜群冰塔', feat: '9 支立體雙色冰錐彈幕扇＋三道層疊立體冰藍稜角方環｜命中炸開厚重霜結晶與飛濺冰塊' },
    c: { name: 'C｜破綻塔', feat: '暗紫紅多面水晶巨錐（白熱紫心＋黑紫晶稜＋螺旋暗紫尾霧）｜命中巨型立體紫紅破綻菱形十字星芒' },
    d: { name: 'D｜冬天塔', feat: '巨型多層旋轉極地暴雪冰核球＋立體極寒光錐｜漫天立體雪花十字＋地面厚實極地冰稜雙環' },
  },
  tesla: {
    '': { name: '初始｜磁暴雷電塔', feat: '粗壯雙層高壓電弧束（熾白內芯＋厚青外電弧＋雙股纏繞副弧）｜核心巨型電球｜目標 14+ 炸裂電芒' },
    a: { name: 'A｜高壓連鎖', feat: '粗厚金白雙層主電弧（帶節點方框電環）狠劈首目標爆金閃｜分叉兩股粗青白鋸齒電弧同時彈跳後方雙怪' },
    b: { name: 'B｜磁暴電場', feat: '巨型旋轉三軸紫電等離子球｜目標腳下展開立體高壓紫色電網牢籠＋五道雙層白紫閃電柱' },
    c: { name: 'C｜蓄能雷柱', feat: '塔頂多重金青聚能環｜目標上空暗藍積雨雷雲轟下超粗金白螺旋天雷巨柱＋底部焦黑碎石與金電衝擊環' },
    d: { name: 'D｜電磁脈衝塔', feat: '三層遞增巨型立體方框 EMP 裝甲衝擊牆（青／白／紅）｜沿波面飛散紅青干擾雜訊塊＋當機火花' },
  },
  charm: {
    '': { name: '初始｜迷惑塔', feat: '粗厚粉白＋亮紫雙股立體螺旋心靈緞帶（內含旋轉小愛心）｜命中爆出立體大號愛心雕塑＋環繞小愛心光環' },
    a: { name: 'A｜狂亂支配', feat: '粗厚暗紅＋亮橘雙層鋸齒支配能量束（套暗紅尖刺方環）｜頭頂立體發光豎瞳魔眼＋雙惡魔角＋濃烈紅黑煙' },
    b: { name: 'B｜心靈震盪', feat: '四層遞增巨型紫白立體稜角震盪波牆（帶發光白邊）＋飛散旋轉紫水晶碎塊｜命中震碎爆散' },
    c: { name: 'C｜恐懼尖塔', feat: '大號精緻立體幽綠發光骷髏頭（黑眼窩＋燃燒火冠）拖翠綠黑紫鬼火煙柱｜命中升起幽綠恐懼鬼火柱' },
    d: { name: 'D｜傀儡複製體', feat: '粗壯紫金雙層光鏈＋上方金色木偶十字操縱架垂發光提線｜四周爆出 3 張立體傀儡面具＋複雜紫金符文陣' },
  },
  aura: {
    '': { name: '初始｜光環輔助塔', feat: '三層高度錯落立體金色戰術光環（帶角柱）｜空中飛向友塔金色「＋」與箭頭群｜友塔立體金色增幅框' },
    a: { name: 'A｜超頻增幅', feat: '雙層立體厚齒輪橘金超頻環＋雙股螺旋能量流｜友塔轟出粗壯白金過載光柱（繞三層齒輪環）＋四大加速箭頭' },
    b: { name: 'B｜守護力場', feat: '塔與友塔共展厚實立體藍綠八角護盾穹頂（雙層骨架＋裝甲片＋連線）｜友塔周圍環繞 4 面立體大盾牌' },
    c: { name: 'C｜財富圖騰', feat: '立體雙層金紅財富光柱｜高拋線噴泉灑落大量立體金幣、金條與紅寶石｜友塔腳下金幣光環＋旋轉大金星' },
    d: { name: 'D｜同步稜鏡', feat: '紅稜鏡爆出熾紅閃光＋兩道超粗白芯鮮紅同步雷射（帶菱形節點方環）連向雙友塔｜雙層紅色同步光框' },
  },
};

let THREE_REF = null;
let UNIT_BOX = null;
const MATS = new Map();

function ensureCore(THREE) {
  if (!UNIT_BOX) {
    THREE_REF = THREE;
    UNIT_BOX = new THREE.BoxGeometry(1, 1, 1);
  }
}

function mat(color, glow) {
  const key = (glow ? 'g' : 'l') + color;
  let m = MATS.get(key);
  if (!m) {
    m = glow
      ? new THREE_REF.MeshBasicMaterial({ color })
      : new THREE_REF.MeshLambertMaterial({ color });
    MATS.set(key, m);
  }
  return m;
}

export function energyVfxCacheStats() {
  return { geometries: UNIT_BOX ? 1 : 0, materials: MATS.size };
}

export function createEnergyVfxSystem(THREE, scene, opts = {}) {
  ensureCore(THREE);
  const maxProj = opts.maxProj || MAX_ACTIVE_PROJ;
  const maxFx = opts.maxFx || MAX_ACTIVE_FX;
  const root = new THREE.Group();
  root.name = 'voxelEnergyVfxRoot';
  scene.add(root);

  const projectiles = [];
  const effects = [];
  const meshPool = [];
  const groupPool = [];
  const stats = {
    createdMeshes: 0,
    createdGroups: 0,
    spawnedProj: 0,
    spawnedFx: 0,
    evictedProj: 0,
    evictedFx: 0,
    lodHits: 0,
  };

  const UP = new THREE.Vector3(0, 1, 0);
  const Z_AXIS = new THREE.Vector3(0, 0, 1);
  const _vA = new THREE.Vector3();
  const _vB = new THREE.Vector3();
  const _vC = new THREE.Vector3();
  const _qTmp = new THREE.Quaternion();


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
  const rnd = (a, b) => a + Math.random() * (b - a);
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
    box(g, 0, 0, 0, s, s, s, c, !!st.glow || spark);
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

  function acquireGroup() {
    let g = groupPool.pop();
    if (!g) {
      g = new THREE.Group();
      stats.createdGroups++;
    }
    g.position.set(0, 0, 0);
    g.rotation.set(0, 0, 0);
    g.scale.set(1, 1, 1);
    g.visible = true;
    g.name = '';
    return g;
  }

  function acquireMesh(color, glow) {
    let m = meshPool.pop();
    if (!m) {
      m = new THREE.Mesh(UNIT_BOX, mat(color, glow));
      stats.createdMeshes++;
    } else {
      m.material = mat(color, glow);
    }
    m.position.set(0, 0, 0);
    m.rotation.set(0, 0, 0);
    m.scale.set(1, 1, 1);
    m.visible = true;
    m.name = '';
    return m;
  }

  function releaseTree(obj) {
    if (!obj) return;
    for (let i = obj.children.length - 1; i >= 0; i--) {
      const ch = obj.children[i];
      obj.remove(ch);
      if (ch.isMesh) {
        if (meshPool.length < 3200) meshPool.push(ch);
      } else if (ch.isGroup) {
        releaseTree(ch);
        if (groupPool.length < 800) groupPool.push(ch);
      }
    }
  }

  function box(parent, x, y, z, sx, sy, sz, color, glow = false, rx = 0, ry = 0, rz = 0) {
    const m = acquireMesh(color, glow);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    if (rx || ry || rz) m.rotation.set(rx, ry, rz);
    parent.add(m);
    return m;
  }

  function orientZ(obj, dir) {
    _vA.copy(dir);
    if (_vA.lengthSq() < 1e-8) _vA.set(0, 0, 1);
    else _vA.normalize();
    _qTmp.setFromUnitVectors(Z_AXIS, _vA);
    obj.quaternion.copy(_qTmp);
  }

  function segment(parent, p1, p2, thick, color, glow = true) {
    _vB.subVectors(p2, p1);
    const len = _vB.length();
    if (len < 1e-4) return null;
    const m = acquireMesh(color, glow);
    m.position.copy(p1).add(p2).multiplyScalar(0.5);
    m.scale.set(thick, thick, len + thick * 0.45);
    orientZ(m, _vB);
    parent.add(m);
    return m;
  }

  function isLod(frozen) {
    if (frozen) return false;
    if (projectiles.length > LOD_PROJ_THRESHOLD) {
      stats.lodHits++;
      return true;
    }
    return false;
  }

  function addProj(p) {
    if (projectiles.length >= maxProj) {
      killProj(0);
      stats.evictedProj++;
    }
    projectiles.push(p);
    root.add(p.g);
    stats.spawnedProj++;
  }

  function killProj(i) {
    const p = projectiles[i];
    root.remove(p.g);
    releaseTree(p.g);
    if (groupPool.length < 800) groupPool.push(p.g);
    projectiles.splice(i, 1);
  }


  // 20261224g 修正：瞬發類特效（如寒冰 D 冬天塔的冰霜光束、地面冰環、雪花）是把「世界座標」直接寫進
  // 位於原點的特效群組子物件。先前對整個群組乘上 0.7× 縮放、flash 動畫又逐幀縮放群組，
  // 會把所有世界座標往世界原點拉，導致光束從塔底附近射出、方向偏離怪物。
  // 改為：只縮小各子物件本身的尺寸，保持子物件的世界座標位置不變。
  function isWorldSpaceFxGroup(g) {
    if (!g || g.position.lengthSq() > 1e-8) return false;
    for (const c of g.children) if (c.position.lengthSq() > 0.25) return true;
    return false;
  }
  function scaleWorldSpaceFx(g, vs, anim = 1) {
    const k = vs * anim;
    for (const c of g.children) {
      if (!c.userData._wsBase) c.userData._wsBase = c.scale.clone();
      const b = c.userData._wsBase;
      if (c.isMesh && b.z > Math.max(b.x, b.y) * 2.2) c.scale.set(b.x * k, b.y * k, b.z); // 光束／線段：只縮粗細，保留長度與兩端點
      else c.scale.set(b.x * k, b.y * k, b.z * k);
    }
  }
  function addFx(e) {
    if (effects.length >= maxFx) {
      killFx(0);
      stats.evictedFx++;
    }
    e.worldSpace = isWorldSpaceFxGroup(e.g);
    effects.push(e);
    root.add(e.g);
    stats.spawnedFx++;
  }

  function killFx(i) {
    const e = effects[i];
    root.remove(e.g);
    releaseTree(e.g);
    if (groupPool.length < 800) groupPool.push(e.g);
    effects.splice(i, 1);
  }

  // ---- 共用立體體素建構元件（全部 3D 厚實、分層發光） ----

  // 立體方框（垂直於 Z 軸，用於飛行波牆／砲口聚能框／節點框）
  function addSquareFrameZ(parent, r, thick, depth, color, glow = true, zOff = 0, rotZ = 0) {
    const holder = acquireGroup();
    holder.position.z = zOff;
    if (rotZ) holder.rotation.z = rotZ;
    const span = r * 2 + thick;
    box(holder, 0, r, 0, span, thick, depth, color, glow);
    box(holder, 0, -r, 0, span, thick, depth, color, glow);
    box(holder, r, 0, 0, thick, span, depth, color, glow);
    box(holder, -r, 0, 0, thick, span, depth, color, glow);
    parent.add(holder);
    return holder;
  }

  // 水平立體多邊形光環（具真實高度與垂直角柱，絕非扁平貼地煎餅）
  function add3DRingY(parent, cx, cy, cz, radius, sides, barW, barH, color, glow = true, pillarH = 0, pillarColor = color) {
    const g = acquireGroup();
    g.position.set(cx, cy, cz);
    for (let i = 0; i < sides; i++) {
      const a0 = (i / sides) * Math.PI * 2;
      const a1 = ((i + 1) / sides) * Math.PI * 2;
      const x0 = Math.cos(a0) * radius, z0 = Math.sin(a0) * radius;
      const x1 = Math.cos(a1) * radius, z1 = Math.sin(a1) * radius;
      const segLen = Math.hypot(x1 - x0, z1 - z0) + barW * 0.45;
      const ang = Math.atan2(x1 - x0, z1 - z0);
      box(g, (x0 + x1) * 0.5, 0, (z0 + z1) * 0.5, barW, barH, segLen, color, glow, 0, ang, 0);
      if (pillarH > 0) {
        box(g, x0, pillarH * 0.35, z0, barW * 1.35, pillarH, barW * 1.35, pillarColor, glow);
      }
    }
    parent.add(g);
    return g;
  }

  // 3D 核心爆發（水晶星芒／電漿核／符文閃光）
  function spawnCoreBurst(pos, coreColor, outerColor, size, frozen, life = 0.28) {
    const g = acquireGroup();
    g.position.copy(pos);
    box(g, 0, 0, 0, size * 0.55, size * 0.55, size * 0.55, 0xffffff, true, 0.4, 0.5, 0.3);
    box(g, 0, 0, 0, size * 0.85, size * 0.34, size * 0.34, coreColor, true);
    box(g, 0, 0, 0, size * 0.34, size * 0.85, size * 0.34, coreColor, true);
    box(g, 0, 0, 0, size * 0.34, size * 0.34, size * 0.85, coreColor, true);
    box(g, 0, 0, 0, size * 1.15, size * 0.16, size * 0.16, outerColor, true, 0, Math.PI / 4, Math.PI / 4);
    box(g, 0, 0, 0, size * 0.16, size * 1.15, size * 0.16, outerColor, true, Math.PI / 4, 0, Math.PI / 4);
    addFx({ g, kind: 'flash', t: 0, life, grow: 0.45, frozen });
    return g;
  }

  // 3D 飛散碎塊（支援定格展開 settleFrozenDebris）
  function spawnDebris(pos, count, colors, szMin, szMax, spdMin, spdMax, grav, life, frozen, opts2 = {}) {
    const n = isLod(frozen) ? Math.max(3, Math.floor(count * 0.45)) : count;
    const seedBase = opts2.seed || 1.7;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (seedBase * (i + 1) % 0.7);
      const elev = opts2.elev !== undefined ? opts2.elev : (0.25 + ((i * 37) % 10) * 0.08);
      const spd = spdMin + ((i * 53) % 10) * 0.1 * (spdMax - spdMin);
      const sz = szMin + ((i * 29) % 10) * 0.1 * (szMax - szMin);
      const col = colors[i % colors.length];
      const glow = opts2.glow !== undefined ? opts2.glow : (i % 2 === 0);
      const g = acquireGroup();
      g.position.copy(pos);
      if (opts2.yOff) g.position.y += opts2.yOff;
      box(g, 0, 0, 0, sz, sz * (opts2.sy || 1), sz * (opts2.sz || 1), col, glow);
      addFx({
        g,
        kind: 'debris',
        t: 0,
        life,
        vx: Math.cos(a) * spd,
        vy: spd * elev + (opts2.upBias || 0.6),
        vz: Math.sin(a) * spd,
        grav,
        rx: 3 + (i % 5),
        ry: 4 + (i % 4),
        floor: opts2.floor !== undefined ? opts2.floor : 0.08,
        bounce: opts2.bounce || 0.35,
        settleK: opts2.settleK ?? 0.42,
        frozen,
      });
    }
  }

  // 雙層粗鋸齒電弧／能量束（熾白內芯＋厚彩外層＋可選節點方環與纏繞副弧）
  function buildThickBolt(parent, pStart, pEnd, opts2 = {}) {
    const segs = opts2.segs || 8;
    const jitter = opts2.jitter ?? 0.38;
    const innerT = opts2.innerT || 0.15;
    const outerT = opts2.outerT || 0.34;
    const outerColor = opts2.outerColor || 0x22d3ee;
    const innerColor = opts2.innerColor || 0xffffff;
    const phase = opts2.phase || 0;
    const dir = _vC.subVectors(pEnd, pStart);
    const len = dir.length();
    if (len < 0.05) return [];
    const nDir = dir.clone().divideScalar(len);
    const side = new THREE.Vector3().crossVectors(UP, nDir);
    if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
    else side.normalize();
    const ortho = new THREE.Vector3().crossVectors(nDir, side).normalize();

    const pts = [pStart.clone()];
    for (let i = 1; i < segs; i++) {
      const t = i / segs;
      const p = new THREE.Vector3().lerpVectors(pStart, pEnd, t);
      const env = Math.sin(t * Math.PI);
      const sOff = (i % 2 === 0 ? 1 : -1) * jitter * (0.65 + 0.35 * Math.sin(i * 2.1 + phase)) * env;
      const oOff = Math.cos(i * 1.7 + phase) * jitter * 0.55 * env;
      p.addScaledVector(side, sOff);
      p.addScaledVector(ortho, oOff);
      pts.push(p);
    }
    pts.push(pEnd.clone());

    for (let i = 0; i < pts.length - 1; i++) {
      segment(parent, pts[i], pts[i + 1], outerT, outerColor, true);
      // 白熱內芯稍微往鏡頭／上方凸出 0.04 確保清晰可見
      const a = pts[i].clone().addScaledVector(ortho, 0.03);
      const b = pts[i + 1].clone().addScaledVector(ortho, 0.03);
      segment(parent, a, b, innerT, innerColor, true);
      // 節點處立體電塊／方框
      if (opts2.nodeRings && i > 0 && i < pts.length - 1 && i % 2 === 0) {
        const ringG = acquireGroup();
        ringG.position.copy(pts[i]);
        orientZ(ringG, _vA.subVectors(pts[i + 1], pts[i]));
        addSquareFrameZ(ringG, opts2.nodeR || 0.34, 0.075, 0.12, opts2.nodeColor || outerColor, true, 0, Math.PI / 4);
        parent.add(ringG);
      } else if (i > 0 && i < pts.length - 1) {
        const kSz = outerT * 0.95;
        box(parent, pts[i].x, pts[i].y, pts[i].z, kSz, kSz, kSz, innerColor, true, 0.4, 0.4, 0);
      }
    }
    return pts;
  }

  // 3D 立體愛心（多層體素雕塑）
  function buildVoxelHeart(parent, scale, mainColor, rimColor, highlight = 0xffffff) {
    const g = acquireGroup();
    const s = scale;
    // 經典像素愛心輪廓（立體加厚）
    const cells = [
      [-1.5, 1.2], [-0.5, 1.2], [0.5, 1.2], [1.5, 1.2],
      [-2.0, 0.4], [-1.0, 0.4], [0, 0.4], [1.0, 0.4], [2.0, 0.4],
      [-1.5, -0.4], [-0.5, -0.4], [0.5, -0.4], [1.5, -0.4],
      [-0.8, -1.2], [0, -1.2], [0.8, -1.2],
      [0, -2.0],
    ];
    for (const [cx, cy] of cells) {
      const isEdge = Math.abs(cx) >= 1.5 || cy <= -1.2;
      box(g, cx * s, cy * s, 0, s * 1.05, s * 0.92, s * 0.95, isEdge ? rimColor : mainColor, true);
    }
    // 亮白高光塊
    box(g, -1.0 * s, 0.85 * s, s * 0.45, s * 0.7, s * 0.65, s * 0.45, highlight, true);
    parent.add(g);
    return g;
  }

  // 3D 立體向上箭頭
  function buildUpArrow(parent, x, y, z, s, color, rimColor = 0xffffff) {
    const g = acquireGroup();
    g.position.set(x, y, z);
    // 箭桿
    box(g, 0, -0.35 * s, 0, 0.28 * s, 0.85 * s, 0.28 * s, color, true);
    // 箭頭三層梯形
    box(g, 0, 0.12 * s, 0, 0.92 * s, 0.24 * s, 0.34 * s, color, true);
    box(g, 0, 0.36 * s, 0, 0.60 * s, 0.24 * s, 0.32 * s, rimColor, true);
    box(g, 0, 0.58 * s, 0, 0.28 * s, 0.22 * s, 0.28 * s, rimColor, true);
    parent.add(g);
    return g;
  }

  // 3D 立體「＋」字
  function buildPlus(parent, x, y, z, s, color) {
    const g = acquireGroup();
    g.position.set(x, y, z);
    box(g, 0, 0, 0, 0.88 * s, 0.26 * s, 0.26 * s, color, true);
    box(g, 0, 0, 0, 0.26 * s, 0.88 * s, 0.26 * s, color, true);
    box(g, 0, 0, 0, 0.34 * s, 0.34 * s, 0.34 * s, 0xffffff, true);
    parent.add(g);
    return g;
  }

  // =========================================================================
  // 1. 寒冰塔（ice × 5）— 全立體水晶構造、無火藥焰
  // =========================================================================
  const ICE = {
    // 初始：巨型雙尖冰晶戰梭 + 核心冰霜星芒 + 18+ 冰晶碎塊與雙層立體階梯霜環
    '': {
      mode: 'proj', speed: 24, minT: 0.14, maxT: 0.24, spin: 9, trail: 'ice', trailStep: 0.5, tailOff: 0.9,
      cast(ctx) {
        const g = spawnCoreBurst(ctx.from, 0x38bdf8, 0xe0f2fe, 1.05, ctx.frozen, 0.26);
        add3DRingY(g, 0, 0, 0, 0.65, 6, 0.11, 0.14, 0x7dd3fc, true);
      },
      build(g) {
        const spin = acquireGroup();
        spin.name = 'spin';
        // 深藍核心＋亮青主晶體＋白霜前後雙尖＋斜切稜片
        box(spin, 0, 0, 0, 0.48, 0.48, 1.35, 0x0284c7, false, 0, 0, Math.PI / 4);
        box(spin, 0, 0, 0.08, 0.62, 0.62, 0.92, 0x38bdf8, true, 0, 0, Math.PI / 4);
        box(spin, 0, 0, 0.82, 0.36, 0.36, 0.56, 0xbae6fd, true, 0, 0, Math.PI / 4);
        box(spin, 0, 0, 1.18, 0.18, 0.18, 0.36, 0xffffff, true, 0, 0, Math.PI / 4);
        box(spin, 0, 0, -0.78, 0.32, 0.32, 0.52, 0x7dd3fc, true, 0, 0, Math.PI / 4);
        box(spin, 0, 0, -1.10, 0.16, 0.16, 0.30, 0xe0f2fe, true, 0, 0, Math.PI / 4);
        // 4 片立體白霜護稜
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2;
          box(spin, Math.cos(a) * 0.42, Math.sin(a) * 0.42, 0.05, 0.14, 0.28, 0.88, 0xe0f2fe, true, 0, 0, a);
        }
        g.add(spin);
      },
      impact(pos, dir, frozen) {
        spawnCoreBurst(pos, 0x7dd3fc, 0xffffff, 1.35, frozen, 0.34);
        // 雙層立體階梯霜環（厚實多階高度）
        const rg = acquireGroup();
        add3DRingY(rg, pos.x, 0.16, pos.z, 1.15, 8, 0.18, 0.26, 0x38bdf8, true, 0.55, 0xbae6fd);
        add3DRingY(rg, pos.x, 0.42, pos.z, 0.78, 6, 0.14, 0.22, 0xe0f2fe, true, 0.35, 0xffffff);
        addFx({ g: rg, kind: 'flash', t: 0, life: 0.46, grow: 0.22, frozen });
        // 18 塊立體冰晶碎塊爆裂
        spawnDebris(pos, 18, [0xffffff, 0xbae6fd, 0x38bdf8, 0x0284c7], 0.18, 0.36, 2.2, 4.6, 7.5, 0.52, frozen, { sy: 1.35, settleK: 0.36 });
      },
    },

    // A 單冰塔：超粗壯多段極冰長槍（四片菱形護翼＋尾端雙層聚能方框）＋巨型尖刺冰山晶簇牢籠
    a: {
      mode: 'proj', speed: 28, minT: 0.13, maxT: 0.22, spin: 5, trail: 'ice', trailStep: 0.5, tailOff: 0.9,
      cast(ctx) {
        const g = spawnCoreBurst(ctx.from, 0x0ea5e9, 0xffffff, 1.15, ctx.frozen, 0.28);
        const f = acquireGroup();
        orientZ(f, ctx.dir);
        addSquareFrameZ(f, 0.58, 0.10, 0.14, 0x38bdf8, true, 0.25, Math.PI / 4);
        g.add(f);
      },
      build(g) {
        // 超長厚實極冰長槍
        box(g, 0, 0, 0.15, 0.42, 0.42, 1.85, 0x0369a1, false, 0, 0, Math.PI / 4);
        box(g, 0, 0, 0.25, 0.50, 0.50, 1.35, 0x0ea5e9, true, 0, 0, Math.PI / 4);
        // 尖銳白冰槍頭（三段遞縮）
        box(g, 0, 0, 1.05, 0.38, 0.38, 0.58, 0x7dd3fc, true, 0, 0, Math.PI / 4);
        box(g, 0, 0, 1.48, 0.24, 0.24, 0.48, 0xe0f2fe, true, 0, 0, Math.PI / 4);
        box(g, 0, 0, 1.82, 0.14, 0.14, 0.32, 0xffffff, true, 0, 0, Math.PI / 4);
        // 4 片立體菱形護翼
        const spin = acquireGroup();
        spin.name = 'spin';
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2;
          const wg = acquireGroup();
          wg.rotation.z = a;
          box(wg, 0.48, 0, 0.18, 0.42, 0.14, 0.72, 0x38bdf8, true);
          box(wg, 0.62, 0, 0.26, 0.22, 0.12, 0.46, 0xffffff, true);
          spin.add(wg);
        }
        // 尾端雙層冰藍聚能方框
        addSquareFrameZ(spin, 0.52, 0.085, 0.12, 0x38bdf8, true, -0.78, Math.PI / 4);
        addSquareFrameZ(spin, 0.38, 0.07, 0.10, 0xffffff, true, -1.16, 0);
        g.add(spin);
      },
      impact(pos, dir, frozen) {
        // 巨型尖刺冰山晶簇牢籠（10 根粗厚斜刺冰柱包覆目標）
        const cg = acquireGroup();
        cg.position.set(pos.x, 0.05, pos.z);
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          const r = i % 2 === 0 ? 0.92 : 0.66;
          const h = i % 2 === 0 ? 2.15 : 1.55;
          const tilt = i % 2 === 0 ? 0.28 : -0.18;
          const pg = acquireGroup();
          pg.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
          pg.rotation.y = -a;
          pg.rotation.z = tilt;
          box(pg, 0, h * 0.38, 0, 0.36, h * 0.78, 0.36, i % 2 === 0 ? 0x0284c7 : 0x0ea5e9, false);
          box(pg, 0, h * 0.76, 0, 0.26, h * 0.42, 0.26, 0x7dd3fc, true);
          box(pg, 0, h * 1.02, 0, 0.14, 0.36, 0.14, 0xffffff, true);
          cg.add(pg);
        }
        add3DRingY(cg, 0, 0.18, 0, 1.25, 8, 0.20, 0.28, 0x38bdf8, true);
        addFx({ g: cg, kind: 'flash', t: 0, life: 0.56, grow: 0.12, frozen });
        spawnCoreBurst(pos, 0xbae6fd, 0xffffff, 1.3, frozen, 0.3);
        spawnDebris(pos, 16, [0xffffff, 0x7dd3fc, 0x0284c7], 0.18, 0.34, 2.4, 5.0, 8, 0.55, frozen, { sy: 1.6, settleK: 0.38 });
      },
    },

    // B 群冰塔：9 支粗壯雙色立體冰錐彈幕扇＋三道層疊擴散立體冰藍稜角方環
    b: {
      mode: 'proj', speed: 25, minT: 0.15, maxT: 0.24, spin: 0, trail: 'ice', trailStep: 0.6, tailOff: 0.6,
      fan: [
        { side: 0, y: 0.48, dk: 0.16 },
        { side: -0.85, y: 0.78, dk: 0.05 },
        { side: 0.85, y: 0.78, dk: 0.08 },
        { side: -1.25, y: 0.12, dk: -0.06 },
        { side: 1.25, y: 0.12, dk: -0.04 },
        { side: -0.58, y: -0.28, dk: 0.20 },
        { side: 0.58, y: -0.28, dk: 0.18 },
        { side: -1.05, y: 0.45, dk: -0.15 },
        { side: 1.05, y: 0.45, dk: -0.13 },
      ],
      cast(ctx) {
        spawnCoreBurst(ctx.from, 0x38bdf8, 0xffffff, 1.1, ctx.frozen, 0.26);
        // 三道層疊擴散立體冰藍稜角方環（沿射線排開，極具層次感）
        for (let i = 0; i < 3; i++) {
          const g = acquireGroup();
          const t = 0.16 + i * 0.24;
          g.position.lerpVectors(ctx.from, ctx.to, t);
          orientZ(g, ctx.dir);
          const rad = 0.55 + i * 0.42;
          addSquareFrameZ(g, rad, 0.095, 0.15, i === 1 ? 0xffffff : 0x38bdf8, true, 0, Math.PI / 4 + i * 0.22);
          addSquareFrameZ(g, rad * 0.82, 0.06, 0.10, 0xbae6fd, true, 0.06, i * 0.22);
          addFx({ g, kind: 'flash', t: 0, life: 0.38, grow: 0.25, frozen: ctx.frozen });
        }
      },
      build(g) {
        // 粗壯雙色立體冰錐＋尾霧
        box(g, 0, 0, 0, 0.24, 0.24, 0.96, 0x0ea5e9, true, 0, 0, Math.PI / 4);
        box(g, 0, 0, 0.52, 0.18, 0.18, 0.44, 0xffffff, true, 0, 0, Math.PI / 4);
        box(g, 0, 0, -0.45, 0.28, 0.28, 0.28, 0x0284c7, false, 0, 0, Math.PI / 4);
      },
      impact(pos, dir, frozen) {
        const g = acquireGroup();
        add3DRingY(g, pos.x, 0.16, pos.z, 1.32, 8, 0.20, 0.28, 0x38bdf8, true, 0.52, 0x0284c7);
        add3DRingY(g, pos.x, 0.36, pos.z, 0.88, 6, 0.15, 0.24, 0xffffff, true, 0.40, 0x7dd3fc);
        // 地面霜結晶齒列
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 + 0.3;
          box(g, pos.x + Math.cos(a) * 1.05, 0.46, pos.z + Math.sin(a) * 1.05, 0.24, 0.88, 0.24, i % 2 ? 0xbae6fd : 0x38bdf8, true, 0.25, a, 0.22);
        }
        addFx({ g, kind: 'flash', t: 0, life: 0.48, grow: 0.2, frozen });
        spawnDebris(pos, 16, [0xffffff, 0x7dd3fc, 0x38bdf8, 0x0284c7], 0.18, 0.34, 2.2, 4.5, 7.5, 0.5, frozen, { settleK: 0.4 });
      },
    },

    // C 破綻塔：暗紫紅多面水晶巨錐＋巨型立體紫紅破綻菱形結晶十字星芒
    c: {
      mode: 'proj', speed: 24, minT: 0.14, maxT: 0.23, spin: 8, trail: 'iceDark', trailStep: 0.5, tailOff: 0.8,
      cast(ctx) {
        const g = spawnCoreBurst(ctx.from, 0xd946ef, 0x581c87, 1.15, ctx.frozen, 0.28);
        add3DRingY(g, 0, 0, 0, 0.68, 4, 0.12, 0.18, 0xf0abfc, true);
      },
      build(g) {
        const spin = acquireGroup();
        spin.name = 'spin';
        // 白熱紫心＋黑紫裝甲晶稜＋亮粉紫巨尖
        box(spin, 0, 0, 0.05, 0.52, 0.52, 1.15, 0x4c1d95, false, 0, 0, Math.PI / 4);
        box(spin, 0, 0, 0.10, 0.64, 0.64, 0.78, 0xd946ef, true, 0, 0, Math.PI / 4);
        box(spin, 0, 0, 0.78, 0.40, 0.40, 0.62, 0xf0abfc, true, 0, 0, Math.PI / 4);
        box(spin, 0, 0, 1.18, 0.22, 0.22, 0.42, 0xffffff, true, 0, 0, Math.PI / 4);
        // 4 條黑紫裝甲稜脊
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2;
          box(spin, Math.cos(a) * 0.45, Math.sin(a) * 0.45, -0.05, 0.16, 0.26, 0.96, 0x2e1065, false, 0, 0, a);
        }
        g.add(spin);
      },
      impact(pos, dir, frozen) {
        // 巨型立體發光紫紅「破綻菱形結晶十字架／裂紋星芒」
        const g = acquireGroup();
        g.position.set(pos.x, pos.y + 0.55, pos.z);
        // 朝向鏡頭斜對齊以確保完整展示十字裂紋星芒
        g.rotation.y = 0.35;
        // 主十字架（白芯＋鮮粉紫厚外框）
        box(g, 0, 0, 0, 0.28, 2.35, 0.28, 0xd946ef, true);
        box(g, 0, 0, 0.06, 0.14, 2.10, 0.16, 0xffffff, true);
        box(g, 0, 0, 0, 2.15, 0.28, 0.28, 0xd946ef, true);
        box(g, 0, 0, 0.06, 1.90, 0.14, 0.16, 0xffffff, true);
        // 斜交 X 裂紋
        box(g, 0, 0, 0, 0.20, 1.85, 0.20, 0xa21caf, true, 0, 0, Math.PI / 4);
        box(g, 0, 0, 0, 0.20, 1.85, 0.20, 0xa21caf, true, 0, 0, -Math.PI / 4);
        // 外圍立體紫紅菱形結晶框
        addSquareFrameZ(g, 1.05, 0.13, 0.22, 0xf0abfc, true, 0, Math.PI / 4);
        addSquareFrameZ(g, 1.24, 0.10, 0.16, 0x581c87, false, -0.05, Math.PI / 4);
        addFx({ g, kind: 'flash', t: 0, life: 0.54, grow: 0.16, frozen });
        spawnDebris(pos, 16, [0xffffff, 0xf0abfc, 0xd946ef, 0x581c87], 0.18, 0.34, 2.2, 4.8, 7, 0.52, frozen, { settleK: 0.4 });
      },
    },

    // D 冬天塔：巨型極地暴雪冰核球＋立體極寒光錐＋漫天立體雪花十字＋地面厚實極地冰稜雙環
    d: {
      mode: 'instant',
      cast(ctx) {
        const g = spawnCoreBurst(ctx.from, 0x38bdf8, 0xffffff, 1.15, ctx.frozen, 0.35);
        add3DRingY(g, 0, 0.1, 0, 0.85, 8, 0.12, 0.18, 0x7dd3fc, true);
      },
      instant(ctx) {
        const g = acquireGroup();
        const tx = ctx.to.x, tz = ctx.to.z;
        const coreY = 2.42; // 剛好在列頂下方、立體飽滿不壓標籤
        // 塔頂連到暴雪冰核的極寒導引冰脈
        buildThickBolt(g, ctx.from, new THREE.Vector3(tx, coreY, tz), {
          segs: 6, jitter: 0.22, innerT: 0.11, outerT: 0.24, outerColor: 0x38bdf8, innerColor: 0xe0f2fe,
        });
        // 巨型多層旋轉極地暴雪冰核球
        const orb = acquireGroup();
        orb.position.set(tx, coreY, tz);
        box(orb, 0, 0, 0, 1.05, 1.05, 1.05, 0x0369a1, false, 0.4, 0.6, 0.2);
        box(orb, 0, 0, 0, 0.88, 0.88, 0.88, 0x38bdf8, true, -0.5, 0.3, 0.7);
        box(orb, 0, 0, 0, 0.64, 0.64, 0.64, 0xffffff, true, 0.2, -0.4, 0.5);
        add3DRingY(orb, 0, 0, 0, 0.92, 6, 0.11, 0.14, 0xbae6fd, true);
        g.add(orb);
        // 向下轟出的立體極寒光錐（多層遞增體素霜環＋中央寒氣柱）
        box(g, tx, coreY * 0.5, tz, 0.38, coreY, 0.38, 0xffffff, true);
        box(g, tx, coreY * 0.5, tz, 0.68, coreY * 0.95, 0.68, 0x38bdf8, true, 0, Math.PI / 4, 0);
        for (let i = 0; i < 4; i++) {
          const fy = 0.45 + i * 0.55;
          const fr = 1.48 - i * 0.26;
          add3DRingY(g, tx, fy, tz, fr, 8, 0.12, 0.14, i % 2 ? 0xe0f2fe : 0x7dd3fc, true);
        }
        // 地面厚實多層極地冰稜雙環
        add3DRingY(g, tx, 0.18, tz, 1.72, 10, 0.22, 0.32, 0x0284c7, true, 0.68, 0x38bdf8);
        add3DRingY(g, tx, 0.36, tz, 1.18, 8, 0.18, 0.26, 0xbae6fd, true, 0.48, 0xffffff);
        // 漫天 16 顆立體雪花十字體素
        const snowCount = isLod(ctx.frozen) ? 8 : 16;
        for (let i = 0; i < snowCount; i++) {
          const a = (i / snowCount) * Math.PI * 2 + (i % 3) * 0.3;
          const r = 0.55 + ((i * 37) % 10) * 0.15;
          const sy = 0.5 + ((i * 53) % 10) * 0.22;
          const sf = acquireGroup();
          sf.position.set(tx + Math.cos(a) * r, sy, tz + Math.sin(a) * r);
          sf.rotation.set(0.3 * i, 0.6 * i, 0.4 * i);
          box(sf, 0, 0, 0, 0.42, 0.10, 0.10, 0xffffff, true);
          box(sf, 0, 0, 0, 0.10, 0.42, 0.10, 0xffffff, true);
          box(sf, 0, 0, 0, 0.10, 0.10, 0.42, 0xbae6fd, true);
          g.add(sf);
        }
        addFx({ g, kind: 'flash', t: 0, life: 0.6, grow: 0.08, frozen: ctx.frozen });
      },
    },
  };

  // =========================================================================
  // 2. 磁暴雷電塔（tesla × 5）— 高張力多股立體電能
  // =========================================================================
  const TESLA = {
    // 初始：粗壯雙層高壓電弧束（白芯＋厚青外弧＋2 條纏繞副電弧＋核心巨型電球＋目標 14+ 炸裂電芒）
    '': {
      mode: 'instant',
      cast(ctx) {
        const g = spawnCoreBurst(ctx.from, 0x22d3ee, 0xffffff, 1.25, ctx.frozen, 0.3);
        add3DRingY(g, 0, 0, 0, 0.72, 6, 0.10, 0.12, 0x67e8f9, true);
        const tilt = acquireGroup();
        tilt.rotation.set(0.9, 0.4, 0.6);
        add3DRingY(tilt, 0, 0, 0, 0.66, 6, 0.09, 0.10, 0xffffff, true);
        g.add(tilt);
      },
      instant(ctx) {
        const g = acquireGroup();
        // 主雙層粗電弧
        buildThickBolt(g, ctx.from, ctx.to, {
          segs: 9, jitter: 0.42, innerT: 0.16, outerT: 0.36, outerColor: 0x06b6d4, innerColor: 0xffffff, phase: 0.5, nodeRings: true, nodeR: 0.38, nodeColor: 0x67e8f9,
        });
        // 2 條纏繞副電弧
        buildThickBolt(g, ctx.from, ctx.to, {
          segs: 10, jitter: 0.68, innerT: 0.08, outerT: 0.18, outerColor: 0x38bdf8, innerColor: 0xe0f2fe, phase: 2.3,
        });
        buildThickBolt(g, ctx.from, ctx.to, {
          segs: 8, jitter: 0.58, innerT: 0.08, outerT: 0.17, outerColor: 0x67e8f9, innerColor: 0xffffff, phase: 4.1,
        });
        // 目標周身 14 條炸裂電芒＋焦黑火花
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * Math.PI * 2;
          const elev = ((i % 3) - 0.6) * 0.65;
          const len = 0.85 + (i % 3) * 0.32;
          const pEnd = new THREE.Vector3(
            ctx.to.x + Math.cos(a) * len,
            Math.max(0.15, ctx.to.y + elev * len),
            ctx.to.z + Math.sin(a) * len
          );
          segment(g, ctx.to, pEnd, 0.14, i % 2 ? 0x22d3ee : 0x0ea5e9, true);
          segment(g, ctx.to, pEnd, 0.07, 0xffffff, true);
        }
        addFx({ g, kind: 'flash', t: 0, life: 0.34, grow: 0.06, frozen: ctx.frozen });
        spawnCoreBurst(ctx.to, 0x67e8f9, 0xffffff, 1.35, ctx.frozen, 0.3);
        spawnDebris(ctx.to, 14, [0xffffff, 0x67e8f9, 0x06b6d4, 0x1e293b], 0.14, 0.28, 2.5, 5.2, 7, 0.42, ctx.frozen, { settleK: 0.38 });
      },
    },

    // A 高壓連鎖：金白雙層主電弧（帶節點方框電環）狠劈首怪爆金閃 → 分叉兩股粗青白電弧同時彈跳後方 2 隻怪
    a: {
      mode: 'instant',
      cast(ctx) {
        const g = spawnCoreBurst(ctx.from, 0xfacc15, 0xffffff, 1.3, ctx.frozen, 0.32);
        add3DRingY(g, 0, 0, 0, 0.78, 6, 0.12, 0.14, 0xfde047, true);
      },
      instant(ctx) {
        const g = acquireGroup();
        const t1 = ctx.to;
        // 金白雙層粗主電弧＋節點方框電環
        buildThickBolt(g, ctx.from, t1, {
          segs: 8, jitter: 0.38, innerT: 0.18, outerT: 0.38, outerColor: 0xf59e0b, innerColor: 0xffffff, phase: 0.8, nodeRings: true, nodeR: 0.44, nodeColor: 0xfde047,
        });
        buildThickBolt(g, ctx.from, t1, {
          segs: 9, jitter: 0.56, innerT: 0.08, outerT: 0.18, outerColor: 0xfde047, innerColor: 0xffffff, phase: 3.1,
        });
        // 第 1 目標亮金球閃
        spawnCoreBurst(t1, 0xfde047, 0xffffff, 1.45, ctx.frozen, 0.34);

        // 兩個分叉後方目標
        let forks = [];
        if (ctx.targets && ctx.targets.length > 1) {
          for (let i = 1; i < ctx.targets.length; i++) {
            const o = ctx.targets[i];
            forks.push(new THREE.Vector3(o.x, o.y, o.z));
          }
        } else {
          forks = [
            t1.clone().addScaledVector(ctx.dir, 1.65).addScaledVector(ctx.right, -1.05),
            t1.clone().addScaledVector(ctx.dir, 1.75).addScaledVector(ctx.right, 1.05),
          ];
        }
        forks.forEach((ft, idx) => {
          buildThickBolt(g, t1, ft, {
            segs: 6, jitter: 0.34, innerT: 0.13, outerT: 0.28, outerColor: 0x06b6d4, innerColor: 0xffffff, phase: 1.5 + idx * 2.1, nodeRings: true, nodeR: 0.30, nodeColor: 0x67e8f9,
          });
          spawnCoreBurst(ft, 0x22d3ee, 0xffffff, 1.1, ctx.frozen, 0.32);
          spawnDebris(ft, 8, [0xffffff, 0x67e8f9, 0x0ea5e9], 0.14, 0.26, 1.8, 3.8, 6, 0.38, ctx.frozen, { settleK: 0.38 });
        });
        addFx({ g, kind: 'flash', t: 0, life: 0.38, grow: 0.05, frozen: ctx.frozen });
        spawnDebris(t1, 10, [0xffffff, 0xfde047, 0xf59e0b], 0.15, 0.28, 2.0, 4.4, 7, 0.42, ctx.frozen, { settleK: 0.38 });
      },
    },

    // B 磁暴電場：巨型旋轉三軸紫電等離子球＋立體高壓紫色電網牢籠＋五道粗壯雙層白紫閃電柱
    b: {
      mode: 'proj', speed: 20, minT: 0.16, maxT: 0.26, spin: 8, trail: 'tesla', trailStep: 0.5, tailOff: 0.6,
      cast(ctx) {
        const g = spawnCoreBurst(ctx.from, 0xa855f7, 0xf5d0fe, 1.15, ctx.frozen, 0.3);
        add3DRingY(g, 0, 0, 0, 0.70, 6, 0.12, 0.16, 0xc084fc, true);
      },
      build(g) {
        const spin = acquireGroup();
        spin.name = 'spin';
        // 熾白核＋三軸紫電立方環
        box(spin, 0, 0, 0, 0.56, 0.56, 0.56, 0xffffff, true, 0.4, 0.4, 0.4);
        box(spin, 0, 0, 0, 0.76, 0.76, 0.76, 0xa855f7, true, 0.8, 0.2, 0.5);
        addSquareFrameZ(spin, 0.62, 0.10, 0.14, 0xc084fc, true, 0, 0);
        const r2 = addSquareFrameZ(spin, 0.62, 0.10, 0.14, 0xe879f9, true, 0, Math.PI / 4);
        r2.rotation.y = Math.PI / 2;
        const r3 = addSquareFrameZ(spin, 0.62, 0.10, 0.14, 0x9333ea, true, 0, 0);
        r3.rotation.x = Math.PI / 2;
        g.add(spin);
      },
      impact(pos, dir, frozen) {
        const g = acquireGroup();
        const tx = pos.x, tz = pos.z;
        // 立體高壓紫色電網牢籠（雙層高度方框＋4 根四角線圈樁＋格柵）
        add3DRingY(g, tx, 0.20, tz, 1.38, 4, 0.16, 0.24, 0x9333ea, true, 1.45, 0xc084fc);
        add3DRingY(g, tx, 1.25, tz, 1.38, 4, 0.12, 0.16, 0xe879f9, true);
        add3DRingY(g, tx, 0.72, tz, 1.38, 4, 0.09, 0.12, 0xf5d0fe, true);
        // 地面發光紫網交叉條
        for (let k = -1; k <= 1; k++) {
          box(g, tx + k * 0.55, 0.12, tz, 0.10, 0.12, 1.90, 0xa855f7, true);
          box(g, tx, 0.12, tz + k * 0.55, 1.90, 0.12, 0.10, 0xa855f7, true);
        }
        // 5 道粗壯垂直竄起的雙層白紫閃電柱
        const offsets = [[0, 0], [-0.85, -0.55], [0.85, -0.55], [-0.75, 0.65], [0.75, 0.65]];
        offsets.forEach(([ox, oz], idx) => {
          const p0 = new THREE.Vector3(tx + ox, 0.15, tz + oz);
          const p1 = new THREE.Vector3(tx + ox, idx === 0 ? 2.45 : 1.95, tz + oz);
          buildThickBolt(g, p0, p1, {
            segs: 5, jitter: 0.24, innerT: idx === 0 ? 0.15 : 0.10, outerT: idx === 0 ? 0.34 : 0.22,
            outerColor: 0xa855f7, innerColor: 0xffffff, phase: idx * 1.4,
          });
        });
        addFx({ g, kind: 'flash', t: 0, life: 0.54, grow: 0.08, frozen });
        spawnDebris(pos, 14, [0xffffff, 0xe879f9, 0xa855f7], 0.16, 0.28, 2.0, 4.2, 6, 0.48, frozen, { settleK: 0.4 });
      },
    },

    // C 蓄能雷柱：塔頂金青旋轉電環＋目標上空厚重暗藍積雨雷雲＋超粗金白螺旋天雷巨柱＋焦黑碎石與金電衝擊環
    c: {
      mode: 'instant',
      cast(ctx) {
        const g = spawnCoreBurst(ctx.from, 0xfacc15, 0x38bdf8, 1.25, ctx.frozen, 0.38);
        add3DRingY(g, 0, -0.15, 0, 0.92, 8, 0.12, 0.16, 0xfacc15, true);
        add3DRingY(g, 0, 0.22, 0, 0.72, 8, 0.10, 0.14, 0x38bdf8, true);
        add3DRingY(g, 0, 0.55, 0, 0.50, 6, 0.09, 0.12, 0xffffff, true);
      },
      instant(ctx) {
        const g = acquireGroup();
        const tx = ctx.to.x, tz = ctx.to.z;
        const cloudY = 2.52;
        // 目標正上方厚重「暗藍積雨雷雲體素塊」
        const cloudCells = [
          [0, 0, 0, 1.6, 0.55, 1.3, 0x1e293b],
          [-0.75, -0.1, 0.2, 1.1, 0.48, 1.0, 0x334155],
          [0.78, -0.08, -0.15, 1.15, 0.50, 1.05, 0x1e3a5f],
          [0.15, 0.28, 0.1, 1.1, 0.42, 0.95, 0x475569],
          [-0.35, -0.22, 0.35, 0.7, 0.26, 0.65, 0xfacc15],
          [0.42, -0.20, -0.28, 0.65, 0.24, 0.60, 0x38bdf8],
        ];
        for (const [cx, cy, cz, sx, sy, sz, col] of cloudCells) {
          box(g, tx + cx, cloudY + cy, tz + cz, sx, sy, sz, col, col === 0xfacc15 || col === 0x38bdf8);
        }
        // 超粗雙層金白螺旋天雷巨柱
        box(g, tx, cloudY * 0.5, tz, 0.44, cloudY, 0.44, 0xffffff, true);
        box(g, tx, cloudY * 0.5, tz, 0.78, cloudY * 0.96, 0.78, 0xfacc15, true, 0, Math.PI / 4, 0);
        // 3 道螺旋電弧環繞巨柱
        for (let s = 0; s < 3; s++) {
          const pts = [];
          for (let i = 0; i <= 8; i++) {
            const k = i / 8;
            const ang = k * Math.PI * 2.5 + (s * Math.PI * 2) / 3;
            const r = 0.62 + Math.sin(k * Math.PI) * 0.18;
            pts.push(new THREE.Vector3(tx + Math.cos(ang) * r, 0.15 + k * (cloudY - 0.3), tz + Math.sin(ang) * r));
          }
          for (let i = 0; i < pts.length - 1; i++) {
            segment(g, pts[i], pts[i + 1], 0.16, s === 0 ? 0xffffff : 0xfde047, true);
          }
        }
        // 3 道水平衝擊方環
        add3DRingY(g, tx, 0.22, tz, 1.55, 8, 0.22, 0.30, 0xf59e0b, true, 0.55, 0xfde047);
        add3DRingY(g, tx, 0.65, tz, 1.18, 6, 0.14, 0.18, 0xffffff, true);
        add3DRingY(g, tx, 1.45, tz, 0.95, 6, 0.12, 0.15, 0xfde047, true);
        // 底部焦黑碎石塊
        for (let i = 0; i < 10; i++) {
          const a = (i / 10) * Math.PI * 2;
          const r = 1.05 + (i % 3) * 0.28;
          box(g, tx + Math.cos(a) * r, 0.24, tz + Math.sin(a) * r, 0.34, 0.30, 0.34, i % 3 === 0 ? 0xf97316 : 0x1e293b, i % 3 === 0, 0.3 * i, 0.5 * i, 0.2);
        }
        addFx({ g, kind: 'flash', t: 0, life: 0.52, grow: 0.06, frozen: ctx.frozen });
        spawnDebris(ctx.to, 14, [0xffffff, 0xfde047, 0xf59e0b, 0x1e293b], 0.16, 0.32, 2.6, 5.2, 8, 0.5, ctx.frozen, { settleK: 0.38 });
      },
    },

    // D 電磁脈衝塔：絕非扁平紙片！三層遞增巨型立體方框 EMP 裝甲衝擊牆（青／白／紅）＋紅青干擾雜訊塊＋目標當機火花
    d: {
      mode: 'instant',
      cast(ctx) {
        const g = spawnCoreBurst(ctx.from, 0xef4444, 0x22d3ee, 1.3, ctx.frozen, 0.34);
        add3DRingY(g, 0, 0.15, 0, 0.95, 8, 0.14, 0.22, 0xef4444, true);
      },
      instant(ctx) {
        const g = acquireGroup();
        // 三層高度錯落的巨型立體方框 EMP 裝甲衝擊牆（從塔推向目標）
        const walls = [
          { t: 0.24, r: 0.85, col: 0x06b6d4, trim: 0x67e8f9, rot: 0 },
          { t: 0.48, r: 1.18, col: 0xffffff, trim: 0x38bdf8, rot: 0.08 },
          { t: 0.74, r: 1.52, col: 0xef4444, trim: 0xfca5a5, rot: -0.06 },
        ];
        walls.forEach((w) => {
          const wg = acquireGroup();
          wg.position.lerpVectors(ctx.from, ctx.to, w.t);
          wg.position.y = Math.max(w.r * 0.72 + 0.15, wg.position.y);
          orientZ(wg, ctx.dir);
          // 外層厚裝甲主框 + 內層亮邊框 + 四角強化立柱塊
          addSquareFrameZ(wg, w.r, 0.17, 0.24, w.col, true, 0, w.rot);
          addSquareFrameZ(wg, w.r * 0.76, 0.09, 0.16, w.trim, true, 0.08, w.rot);
          for (let c = 0; c < 4; c++) {
            const sx = c < 2 ? 1 : -1;
            const sy = c % 2 === 0 ? 1 : -1;
            box(wg, sx * w.r, sy * w.r, 0.04, 0.30, 0.30, 0.36, w.trim, true);
          }
          g.add(wg);
        });
        // 沿波面飛散的 22 顆紅／青／白電磁干擾雜訊方塊
        const glitchCount = isLod(ctx.frozen) ? 10 : 22;
        for (let i = 0; i < glitchCount; i++) {
          const k = 0.18 + (i / glitchCount) * 0.74;
          const gp = new THREE.Vector3().lerpVectors(ctx.from, ctx.to, k);
          const sOff = (((i * 37) % 11) - 5) * 0.26;
          const yOff = (((i * 53) % 9) - 3.5) * 0.25;
          gp.addScaledVector(ctx.right, sOff);
          gp.y = Math.max(0.25, gp.y + yOff);
          const col = i % 3 === 0 ? 0xef4444 : i % 3 === 1 ? 0x22d3ee : 0xffffff;
          box(g, gp.x, gp.y, gp.z, 0.18 + (i % 3) * 0.10, 0.14 + (i % 2) * 0.12, 0.28, col, true);
        }
        // 目標身上爆出電磁當機火花與錯位故障框
        const tg = acquireGroup();
        tg.position.copy(ctx.to);
        orientZ(tg, ctx.dir);
        addSquareFrameZ(tg, 0.92, 0.12, 0.18, 0xef4444, true, 0.1, 0.25);
        addSquareFrameZ(tg, 0.70, 0.10, 0.15, 0x22d3ee, true, -0.1, -0.2);
        g.add(tg);
        addFx({ g, kind: 'flash', t: 0, life: 0.44, grow: 0.1, frozen: ctx.frozen });
        spawnDebris(ctx.to, 14, [0xef4444, 0x22d3ee, 0xffffff], 0.15, 0.28, 2.2, 4.8, 6, 0.45, ctx.frozen, { settleK: 0.4 });
      },
    },
  };

  // =========================================================================
  // 3. 迷惑塔（charm × 5）— 全立體魔幻／精神重工特效
  // =========================================================================
  const CHARM = {
    // 初始：粗厚粉白＋亮紫雙股立體螺旋心靈緞帶（含旋轉小愛心）＋命中立體大號愛心雕塑＋環繞小愛心光環
    '': {
      mode: 'proj', speed: 20, minT: 0.16, maxT: 0.26, spin: 7, trail: 'charm', trailStep: 0.5, tailOff: 1.0,
      cast(ctx) {
        const g = spawnCoreBurst(ctx.from, 0xf472b6, 0xffffff, 1.15, ctx.frozen, 0.3);
        add3DRingY(g, 0, 0, 0, 0.72, 6, 0.11, 0.14, 0xe879f9, true);
      },
      build(g) {
        const spin = acquireGroup();
        spin.name = 'spin';
        // 雙股粗厚立體螺旋心靈能量緞帶
        for (let strand = 0; strand < 2; strand++) {
          const col = strand === 0 ? 0xf472b6 : 0xc084fc;
          const hi = strand === 0 ? 0xffffff : 0xf5d0fe;
          for (let i = 0; i < 10; i++) {
            const z = 0.95 - i * 0.24;
            const ang = i * 0.78 + strand * Math.PI;
            const r = 0.36;
            const x = Math.cos(ang) * r;
            const y = Math.sin(ang) * r;
            box(spin, x, y, z, 0.26, 0.26, 0.32, col, true, 0.2, 0.3, ang);
            if (i % 2 === 0) box(spin, x * 0.65, y * 0.65, z, 0.14, 0.14, 0.24, hi, true);
          }
        }
        // 前端嵌入立體愛心核心
        const frontHeart = buildVoxelHeart(spin, 0.17, 0xf472b6, 0xdb2777, 0xffffff);
        frontHeart.position.set(0, 0, 1.12);
        g.add(spin);
      },
      impact(pos, dir, frozen) {
        const g = acquireGroup();
        // 目標頭頂爆出立體大號體素愛心雕塑
        const bigHeart = buildVoxelHeart(g, 0.26, 0xf472b6, 0xbe185d, 0xffffff);
        bigHeart.position.set(pos.x, pos.y + 1.18, pos.z);
        bigHeart.rotation.y = 0.38;
        // 4 顆環繞旋轉小愛心
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + 0.4;
          const sh = buildVoxelHeart(g, 0.11, 0xe879f9, 0xa21caf, 0xffffff);
          sh.position.set(pos.x + Math.cos(a) * 1.18, pos.y + 0.65 + (i % 2) * 0.45, pos.z + Math.sin(a) * 1.18);
          sh.rotation.y = 0.38;
        }
        // 雙層立體粉紫光環
        add3DRingY(g, pos.x, 0.22, pos.z, 1.25, 8, 0.16, 0.24, 0xf472b6, true);
        add3DRingY(g, pos.x, 0.68, pos.z, 0.96, 8, 0.12, 0.16, 0xe879f9, true);
        addFx({ g, kind: 'flash', t: 0, life: 0.54, grow: 0.12, frozen });
        spawnDebris(pos, 14, [0xffffff, 0xf472b6, 0xe879f9, 0xc084fc], 0.14, 0.26, 1.8, 3.8, 4.5, 0.5, frozen, { settleK: 0.42 });
      },
    },

    // A 狂亂支配：暗紅＋亮橘雙層鋸齒支配束（套暗紅尖刺方環）＋頭頂立體發光豎瞳魔眼＋雙惡魔角＋濃烈紅黑煙
    a: {
      mode: 'instant',
      cast(ctx) {
        spawnCoreBurst(ctx.from, 0xef4444, 0x450a0a, 1.25, ctx.frozen, 0.32);
      },
      instant(ctx) {
        const g = acquireGroup();
        // 粗厚暗紅＋亮橘雙層鋸齒支配能量束（帶暗紅尖刺方環）
        buildThickBolt(g, ctx.from, ctx.to, {
          segs: 8, jitter: 0.36, innerT: 0.16, outerT: 0.38, outerColor: 0x991b1b, innerColor: 0xf97316, phase: 0.6, nodeRings: true, nodeR: 0.44, nodeColor: 0xef4444,
        });
        buildThickBolt(g, ctx.from, ctx.to, {
          segs: 9, jitter: 0.52, innerT: 0.08, outerT: 0.16, outerColor: 0xef4444, innerColor: 0xfef08a, phase: 2.8,
        });
        // 目標頭頂立體大號「發光豎瞳魔眼＋粗壯立體雙惡魔角」標記
        const mark = acquireGroup();
        mark.position.set(ctx.to.x, ctx.to.y + 1.22, ctx.to.z);
        mark.rotation.y = 0.36;
        // 暗紅眼眶外框
        box(mark, 0, 0, 0, 1.48, 0.78, 0.34, 0x7f1d1d, false);
        box(mark, 0, 0, 0.04, 1.26, 0.62, 0.36, 0xef4444, true);
        // 發光金白眼白
        box(mark, 0, 0, 0.12, 0.96, 0.44, 0.30, 0xfef08a, true);
        // 鮮明豎瞳黑核＋紅光裂縫
        box(mark, 0, 0, 0.22, 0.22, 0.46, 0.26, 0x09090b, false);
        box(mark, 0, 0, 0.28, 0.08, 0.36, 0.22, 0xef4444, true);
        // 兩根粗壯立體彎曲惡魔角
        for (const side of [-1, 1]) {
          box(mark, side * 0.78, 0.36, 0, 0.30, 0.42, 0.30, 0x991b1b, false, 0, 0, -side * 0.35);
          box(mark, side * 1.02, 0.74, 0, 0.24, 0.46, 0.24, 0xdc2626, true, 0, 0, -side * 0.15);
          box(mark, side * 0.96, 1.12, 0, 0.16, 0.36, 0.16, 0xf97316, true, 0, 0, side * 0.22);
        }
        g.add(mark);
        // 濃烈紅黑翻滾體素煙霧
        for (let i = 0; i < 14; i++) {
          const a = (i / 14) * Math.PI * 2;
          const r = 0.65 + (i % 3) * 0.36;
          const y = 0.25 + (i % 4) * 0.36;
          const sz = 0.30 + (i % 3) * 0.12;
          const col = i % 3 === 0 ? 0xef4444 : i % 3 === 1 ? 0x7f1d1d : 0x18181b;
          box(g, ctx.to.x + Math.cos(a) * r, y, ctx.to.z + Math.sin(a) * r, sz, sz, sz, col, i % 3 === 0, 0.4 * i, 0.5 * i, 0.2);
        }
        addFx({ g, kind: 'flash', t: 0, life: 0.48, grow: 0.08, frozen: ctx.frozen });
      },
    },

    // B 心靈震盪：四層遞增巨型紫白雙色立體稜角震盪波牆（帶發光白邊）＋飛散旋轉紫水晶碎塊
    b: {
      mode: 'instant',
      cast(ctx) {
        spawnCoreBurst(ctx.from, 0xa855f7, 0xffffff, 1.25, ctx.frozen, 0.3);
      },
      instant(ctx) {
        const g = acquireGroup();
        const walls = [
          { t: 0.18, r: 0.68, col: 0x7e22ce, trim: 0xffffff },
          { t: 0.38, r: 0.96, col: 0x9333ea, trim: 0xf5d0fe },
          { t: 0.58, r: 1.26, col: 0xa855f7, trim: 0xffffff },
          { t: 0.80, r: 1.56, col: 0xc084fc, trim: 0xffffff },
        ];
        walls.forEach((w, idx) => {
          const wg = acquireGroup();
          wg.position.lerpVectors(ctx.from, ctx.to, w.t);
          wg.position.y = Math.max(w.r * 0.68 + 0.16, wg.position.y);
          orientZ(wg, ctx.dir);
          // 菱形立體波牆（外厚紫框＋內亮白框＋四頂點結晶尖）
          addSquareFrameZ(wg, w.r, 0.15, 0.22, w.col, true, 0, Math.PI / 4);
          addSquareFrameZ(wg, w.r * 0.80, 0.085, 0.14, w.trim, true, 0.07, Math.PI / 4);
          for (let c = 0; c < 4; c++) {
            const a = (c / 4) * Math.PI * 2;
            box(wg, Math.cos(a) * w.r * 1.38, Math.sin(a) * w.r * 1.38, 0.04, 0.26, 0.26, 0.32, w.trim, true, 0, 0, Math.PI / 4);
          }
          g.add(wg);
        });
        // 波間飛散 18 塊旋轉紫水晶碎塊
        const shardN = isLod(ctx.frozen) ? 8 : 18;
        for (let i = 0; i < shardN; i++) {
          const k = 0.20 + (i / shardN) * 0.72;
          const sp = new THREE.Vector3().lerpVectors(ctx.from, ctx.to, k);
          sp.addScaledVector(ctx.right, (((i * 41) % 11) - 5) * 0.24);
          sp.y = Math.max(0.28, sp.y + (((i * 29) % 9) - 4) * 0.24);
          box(g, sp.x, sp.y, sp.z, 0.22, 0.38, 0.22, i % 2 ? 0xe879f9 : 0x7e22ce, true, i * 0.7, i * 0.9, i * 0.5);
        }
        addFx({ g, kind: 'flash', t: 0, life: 0.44, grow: 0.1, frozen: ctx.frozen });
        spawnCoreBurst(ctx.to, 0xe879f9, 0xffffff, 1.4, ctx.frozen, 0.34);
        spawnDebris(ctx.to, 18, [0xffffff, 0xf5d0fe, 0xa855f7, 0x6b21a8], 0.18, 0.34, 2.4, 5.0, 7, 0.5, ctx.frozen, { sy: 1.4, settleK: 0.38 });
      },
    },

    // C 恐懼尖塔：大號精緻立體幽綠發光骷髏頭（黑眼窩＋立體顎骨＋頭頂幽綠火冠）＋翠綠黑紫鬼火煙柱＋命中幽綠鬼火柱
    c: {
      mode: 'proj', speed: 18, minT: 0.18, maxT: 0.28, spin: 0, wave: 0.22, trail: 'ghost', trailStep: 0.5, tailOff: 0.6,
      cast(ctx) {
        spawnCoreBurst(ctx.from, 0x10b981, 0x3b0764, 1.2, ctx.frozen, 0.3);
      },
      build(g) {
        // 大號精緻立體幽綠發光骷髏頭（稍微側轉面向鏡頭與前方，五官超清楚）
        const sk = acquireGroup();
        sk.position.set(0, 0.12, 0.55);
        sk.rotation.y = -Math.PI * 0.38;
        // 頭骨主體（白綠發光）
        box(sk, 0, 0.24, 0, 0.86, 0.74, 0.78, 0xd1fae5, true);
        box(sk, 0, 0.04, 0.06, 0.76, 0.34, 0.72, 0x6ee7b7, true);
        // 立體下顎與牙齒
        box(sk, 0, -0.26, 0.12, 0.58, 0.26, 0.56, 0xa7f3d0, true);
        for (let t = -1; t <= 1; t++) {
          box(sk, t * 0.16, -0.14, 0.42, 0.10, 0.18, 0.10, 0x09090b, false);
        }
        // 深黑眼窩＋幽綠發光瞳孔＋鼻孔
        box(sk, -0.22, 0.18, 0.38, 0.24, 0.24, 0.16, 0x09090b, false);
        box(sk, 0.22, 0.18, 0.38, 0.24, 0.24, 0.16, 0x09090b, false);
        box(sk, -0.22, 0.18, 0.44, 0.10, 0.10, 0.08, 0x34d399, true);
        box(sk, 0.22, 0.18, 0.44, 0.10, 0.10, 0.08, 0x34d399, true);
        box(sk, 0, 0.0, 0.40, 0.12, 0.14, 0.12, 0x09090b, false);
        // 頭頂燃燒幽綠火冠
        box(sk, 0, 0.74, -0.02, 0.48, 0.44, 0.42, 0x10b981, true, 0.1, 0.3, 0);
        box(sk, -0.24, 0.66, -0.05, 0.26, 0.38, 0.26, 0x34d399, true, 0, 0, 0.2);
        box(sk, 0.24, 0.68, -0.05, 0.26, 0.40, 0.26, 0x34d399, true, 0, 0, -0.2);
        box(sk, 0, 1.02, -0.06, 0.24, 0.34, 0.24, 0xffffff, true);
        g.add(sk);
      },
      impact(pos, dir, frozen) {
        // 立體幽綠恐懼鬼火柱＋四散魂煙
        const g = acquireGroup();
        const tx = pos.x, tz = pos.z;
        box(g, tx, 1.15, tz, 0.42, 2.25, 0.42, 0xd1fae5, true);
        box(g, tx, 1.05, tz, 0.86, 1.95, 0.86, 0x10b981, true, 0, Math.PI / 4, 0);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const h = 1.05 + (i % 3) * 0.48;
          box(g, tx + Math.cos(a) * 0.82, h * 0.55, tz + Math.sin(a) * 0.82, 0.34, h, 0.34, i % 2 ? 0x34d399 : 0x3b0764, i % 2 === 1, 0.15, a, 0.15);
        }
        add3DRingY(g, tx, 0.18, tz, 1.32, 8, 0.18, 0.24, 0x10b981, true);
        addFx({ g, kind: 'flash', t: 0, life: 0.54, grow: 0.08, frozen });
        spawnDebris(pos, 14, [0xd1fae5, 0x10b981, 0x3b0764, 0x1e1b4b], 0.18, 0.34, 1.8, 4.0, 3.5, 0.54, frozen, { upBias: 1.4, settleK: 0.42 });
      },
    },

    // D 傀儡複製體：粗壯紫金雙層光鏈＋上方金色木偶十字操縱架垂發光提線＋3 張立體傀儡面具＋地面複雜紫金符文方陣
    d: {
      mode: 'instant',
      cast(ctx) {
        spawnCoreBurst(ctx.from, 0xc084fc, 0xfacc15, 1.2, ctx.frozen, 0.32);
      },
      instant(ctx) {
        const g = acquireGroup();
        const tx = ctx.to.x, tz = ctx.to.z;
        // 粗壯紫金雙層能量光鏈（帶金色菱形鏈節方框）
        buildThickBolt(g, ctx.from, ctx.to, {
          segs: 7, jitter: 0.16, innerT: 0.15, outerT: 0.34, outerColor: 0x9333ea, innerColor: 0xfde047, phase: 0.4, nodeRings: true, nodeR: 0.40, nodeColor: 0xfacc15,
        });
        // 上方大型立體金色木偶十字操縱架（高度 2.65 不壓頂標題）
        const barY = 2.38;
        const bar = acquireGroup();
        bar.position.set(tx, barY, tz);
        bar.rotation.y = 0.35;
        box(bar, 0, 0, 0, 2.05, 0.18, 0.22, 0xf59e0b, true);
        box(bar, 0, 0, 0, 0.22, 0.18, 1.65, 0xfde047, true);
        box(bar, 0, 0.14, 0, 0.38, 0.28, 0.38, 0xffffff, true);
        g.add(bar);
        // 6 道發光金色提線從十字架垂到目標
        const anchors = [
          [-0.9, 0], [0.9, 0], [0, -0.72], [0, 0.72], [-0.48, 0.42], [0.48, -0.42],
        ];
        anchors.forEach(([ax, az]) => {
          const pTop = new THREE.Vector3(tx + ax, barY, tz + az);
          const pBot = new THREE.Vector3(tx + ax * 0.48, ctx.to.y + 0.15, tz + az * 0.48);
          segment(g, pTop, pBot, 0.065, 0xfef08a, true);
        });
        // 目標四周爆出 3 張大號精緻立體傀儡面具
        const maskAngles = [-0.65, 0.45, 2.35];
        maskAngles.forEach((a, idx) => {
          const mg = acquireGroup();
          const r = 1.18;
          mg.position.set(tx + Math.cos(a) * r, 0.92 + (idx % 2) * 0.32, tz + Math.sin(a) * r);
          mg.rotation.y = 0.35;
          // 發光紫金背框
          box(mg, 0, 0, -0.08, 0.78, 0.92, 0.14, idx === 1 ? 0xfacc15 : 0xa855f7, true);
          // 白色立體面具臉
          box(mg, 0, 0, 0.04, 0.64, 0.76, 0.16, 0xf8fafc, true);
          // 深紫雙眼與詭異笑紋
          box(mg, -0.15, 0.14, 0.14, 0.16, 0.14, 0.08, 0x3b0764, false);
          box(mg, 0.15, 0.14, 0.14, 0.16, 0.14, 0.08, 0x3b0764, false);
          box(mg, 0, -0.16, 0.14, 0.36, 0.10, 0.08, 0x581c87, false);
          box(mg, -0.18, -0.10, 0.14, 0.08, 0.10, 0.08, 0x581c87, false);
          box(mg, 0.18, -0.10, 0.14, 0.08, 0.10, 0.08, 0x581c87, false);
          g.add(mg);
        });
        // 地面複雜紫金符文方陣
        add3DRingY(g, tx, 0.16, tz, 1.48, 4, 0.16, 0.22, 0x9333ea, true, 0.45, 0xfacc15);
        const innerRune = add3DRingY(g, tx, 0.22, tz, 1.18, 4, 0.12, 0.16, 0xfde047, true);
        innerRune.rotation.y = Math.PI / 4;
        addFx({ g, kind: 'flash', t: 0, life: 0.56, grow: 0.06, frozen: ctx.frozen });
      },
    },
  };

  // =========================================================================
  // 4. 光環輔助塔（aura × 5）— 立體建築級戰術增幅（右側友塔）
  // =========================================================================
  const AURA = {
    // 初始：三層高度錯落立體金色戰術光環（帶角柱）＋空中飛向友塔金色「＋」與箭頭群＋友塔金色立體增幅框
    '': {
      mode: 'instant',
      cast(ctx) {
        spawnCoreBurst(ctx.from, 0xfacc15, 0xffffff, 1.15, ctx.frozen, 0.34);
      },
      instant(ctx) {
        const g = acquireGroup();
        const fx = ctx.from.x, fz = ctx.from.z;
        const tx = ctx.to.x, tz = ctx.to.z;
        // 塔座升起三層高度錯落立體金色戰術光環（帶 4 根立體角柱，絕非扁平黃餅！）
        add3DRingY(g, fx, 0.22, fz, 1.38, 8, 0.18, 0.26, 0xf59e0b, true, 1.15, 0xfde047);
        add3DRingY(g, fx, 0.78, fz, 1.12, 8, 0.14, 0.18, 0xfde047, true);
        add3DRingY(g, fx, 1.32, fz, 0.85, 6, 0.11, 0.14, 0xffffff, true);
        // 空中飛向友塔的立體金色「＋」字、向上箭頭與流光方塊群
        for (let i = 0; i < 6; i++) {
          const k = 0.22 + (i / 5) * 0.56;
          const p = new THREE.Vector3().lerpVectors(ctx.from, ctx.to, k);
          const arcY = Math.sin(k * Math.PI) * 0.85 + 0.55;
          const sOff = (i % 2 === 0 ? 1 : -1) * 0.32;
          p.addScaledVector(ctx.right, sOff);
          if (i % 2 === 0) buildPlus(g, p.x, arcY, p.z, 0.52, 0xfde047);
          else buildUpArrow(g, p.x, arcY, p.z, 0.48, 0xf59e0b, 0xffffff);
        }
        // 友塔周身繞起金色立體增幅框＋上升光粒
        add3DRingY(g, tx, 0.22, tz, 1.18, 4, 0.16, 0.24, 0xf59e0b, true, 1.55, 0xfde047);
        add3DRingY(g, tx, 1.35, tz, 1.05, 4, 0.12, 0.18, 0xffffff, true);
        buildPlus(g, tx - 0.75, 1.65, tz + 0.45, 0.48, 0xfde047);
        buildPlus(g, tx + 0.78, 1.88, tz - 0.35, 0.44, 0xffffff);
        buildUpArrow(g, tx, 2.05, tz, 0.56, 0xfacc15, 0xffffff);
        addFx({ g, kind: 'flash', t: 0, life: 0.58, grow: 0.06, frozen: ctx.frozen });
      },
    },

    // A 超頻增幅：雙層立體厚齒輪橘金超頻環＋雙股螺旋能量流＋友塔白金過載光柱（繞三層齒輪環）＋4 大立體向上箭頭
    a: {
      mode: 'instant',
      cast(ctx) {
        spawnCoreBurst(ctx.from, 0xf97316, 0xfef08a, 1.25, ctx.frozen, 0.35);
      },
      instant(ctx) {
        const g = acquireGroup();
        const fx = ctx.from.x, fz = ctx.from.z;
        const tx = ctx.to.x, tz = ctx.to.z;
        // 塔座雙層立體厚齒輪橘金超頻環
        for (let layer = 0; layer < 2; layer++) {
          const ly = 0.24 + layer * 0.52;
          const rad = 1.36 - layer * 0.22;
          const col = layer === 0 ? 0xf97316 : 0xfacc15;
          add3DRingY(g, fx, ly, fz, rad, 10, 0.18, 0.24, col, true);
          for (let i = 0; i < 10; i++) {
            const a = (i / 10) * Math.PI * 2 + layer * 0.3;
            box(g, fx + Math.cos(a) * (rad + 0.22), ly, fz + Math.sin(a) * (rad + 0.22), 0.24, 0.26, 0.24, layer ? 0xffffff : 0xfde047, true, 0, -a, 0);
          }
        }
        // 向友塔傳輸的橘金雙股螺旋能量流
        for (let s = 0; s < 2; s++) {
          const pts = [];
          for (let i = 0; i <= 10; i++) {
            const k = i / 10;
            const p = new THREE.Vector3().lerpVectors(ctx.from, ctx.to, k);
            const ang = k * Math.PI * 3 + s * Math.PI;
            const r = 0.34 * Math.sin(k * Math.PI);
            p.addScaledVector(ctx.right, Math.cos(ang) * r);
            p.y += Math.sin(ang) * r + 0.15;
            pts.push(p);
          }
          for (let i = 0; i < pts.length - 1; i++) {
            segment(g, pts[i], pts[i + 1], 0.18, s === 0 ? 0xf97316 : 0xfde047, true);
            segment(g, pts[i], pts[i + 1], 0.08, 0xffffff, true);
          }
        }
        // 友塔處轟出粗壯白金雙層過載光柱（外繞 3 層立體齒輪光環）＋4 支大號立體發光向上箭頭
        box(g, tx, 1.50, tz, 0.46, 2.95, 0.46, 0xffffff, true);
        box(g, tx, 1.48, tz, 0.80, 2.80, 0.80, 0xfacc15, true, 0, Math.PI / 4, 0);
        for (let r = 0; r < 3; r++) {
          const ry = 0.42 + r * 0.68;
          add3DRingY(g, tx, ry, tz, 1.15 - r * 0.14, 8, 0.14, 0.18, r === 1 ? 0xffffff : 0xf97316, true);
        }
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + 0.4;
          buildUpArrow(g, tx + Math.cos(a) * 1.18, 1.25 + (i % 2) * 0.45, tz + Math.sin(a) * 1.18, 0.68, 0xf97316, 0xffffff);
        }
        addFx({ g, kind: 'flash', t: 0, life: 0.58, grow: 0.05, frozen: ctx.frozen });
      },
    },

    // B 守護力場：塔與友塔共展厚實立體藍綠八角體素護盾穹頂（雙層骨架＋裝甲片）＋友塔周圍 4 面大號立體藍白盾牌雕塑
    b: {
      mode: 'instant',
      cast(ctx) {
        spawnCoreBurst(ctx.from, 0x14b8a6, 0xffffff, 1.15, ctx.frozen, 0.34);
      },
      instant(ctx) {
        const g = acquireGroup();
        function buildShieldDome(cx, cz, rad, height) {
          add3DRingY(g, cx, 0.18, cz, rad, 8, 0.16, 0.24, 0x0d9488, true);
          add3DRingY(g, cx, height * 0.52, cz, rad * 0.86, 8, 0.13, 0.16, 0x2dd4bf, true);
          add3DRingY(g, cx, height * 0.88, cz, rad * 0.48, 8, 0.11, 0.14, 0xffffff, true);
          // 8 根拱形雙層骨架肋條
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2;
            const p0 = new THREE.Vector3(cx + Math.cos(a) * rad, 0.18, cz + Math.sin(a) * rad);
            const p1 = new THREE.Vector3(cx + Math.cos(a) * rad * 0.86, height * 0.52, cz + Math.sin(a) * rad * 0.86);
            const p2 = new THREE.Vector3(cx + Math.cos(a) * rad * 0.48, height * 0.88, cz + Math.sin(a) * rad * 0.48);
            const p3 = new THREE.Vector3(cx, height, cz);
            segment(g, p0, p1, 0.12, 0x14b8a6, true);
            segment(g, p1, p2, 0.11, 0x5eead4, true);
            segment(g, p2, p3, 0.10, 0xffffff, true);
          }
          // 發光六角／方形能量裝甲片
          for (let i = 0; i < 8; i++) {
            const a = (i / 8) * Math.PI * 2 + 0.38;
            box(g, cx + Math.cos(a) * rad * 0.92, height * 0.38 + (i % 2) * 0.36, cz + Math.sin(a) * rad * 0.92, 0.38, 0.34, 0.10, i % 2 ? 0x99f6e4 : 0x2dd4bf, true, 0, -a + Math.PI / 2, 0);
          }
        }
        buildShieldDome(ctx.from.x, ctx.from.z, 1.38, 2.05);
        buildShieldDome(ctx.to.x, ctx.to.z, 1.32, 1.95);
        // 連結兩座護盾穹頂的能量護盾橋光束
        buildThickBolt(g, ctx.from, ctx.to, {
          segs: 5, jitter: 0.12, innerT: 0.12, outerT: 0.28, outerColor: 0x14b8a6, innerColor: 0xccfbf1,
        });
        // 友塔周圍環繞 4 面大號立體藍白體素盾牌雕塑
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + 0.45;
          const sg = acquireGroup();
          sg.position.set(ctx.to.x + Math.cos(a) * 1.48, 0.95 + (i % 2) * 0.25, ctx.to.z + Math.sin(a) * 1.48);
          sg.rotation.y = -a + Math.PI / 2;
          // 盾牌深藍邊框＋亮青盾面＋純白十字盾徽
          box(sg, 0, 0.04, 0, 0.68, 0.78, 0.16, 0x0f766e, false);
          box(sg, 0, -0.34, 0, 0.42, 0.24, 0.16, 0x0f766e, false);
          box(sg, 0, 0.04, 0.06, 0.54, 0.62, 0.12, 0x2dd4bf, true);
          box(sg, 0, 0.04, 0.12, 0.16, 0.46, 0.08, 0xffffff, true);
          box(sg, 0, 0.08, 0.12, 0.40, 0.16, 0.08, 0xffffff, true);
          g.add(sg);
        }
        addFx({ g, kind: 'flash', t: 0, life: 0.6, grow: 0.04, frozen: ctx.frozen });
      },
    },

    // C 財富圖騰：立體雙層金紅財富光柱＋高拋線噴泉灑落大量立體金幣、金條與紅寶石＋友塔腳下金幣光環與旋轉大金星
    c: {
      mode: 'instant',
      cast(ctx) {
        spawnCoreBurst(ctx.from, 0xfacc15, 0xef4444, 1.25, ctx.frozen, 0.35);
      },
      instant(ctx) {
        const g = acquireGroup();
        const fx = ctx.from.x, fz = ctx.from.z;
        const tx = ctx.to.x, tz = ctx.to.z;
        // 圖騰柱轟出立體雙層金紅財富光柱
        box(g, fx, 1.35, fz, 0.36, 2.55, 0.36, 0xffffff, true);
        box(g, fx, 1.30, fz, 0.66, 2.40, 0.66, 0xf59e0b, true, 0, Math.PI / 4, 0);
        add3DRingY(g, fx, 0.24, fz, 1.36, 8, 0.20, 0.26, 0xf59e0b, true, 0.6, 0xef4444);
        add3DRingY(g, fx, 0.85, fz, 1.05, 8, 0.14, 0.18, 0xfde047, true);
        // 高拋線噴泉砸向友塔的 18 份立體浮雕金幣、金條與紅寶石
        const itemCount = isLod(ctx.frozen) ? 9 : 18;
        for (let i = 0; i < itemCount; i++) {
          const k = 0.10 + (i / (itemCount - 1)) * 0.84;
          const p = new THREE.Vector3().lerpVectors(ctx.from, ctx.to, k);
          const arcH = Math.sin(k * Math.PI) * (1.12 + (i % 3) * 0.22);
          p.addScaledVector(ctx.right, (((i * 37) % 9) - 4) * 0.18);
          p.y = 0.55 + arcH;
          const item = acquireGroup();
          item.position.copy(p);
          item.rotation.set(i * 0.6, i * 0.9, i * 0.4);
          if (i % 3 === 0) {
            // 立體浮雕方塊金幣（雙色金邊＋中心亮金）
            box(item, 0, 0, 0, 0.40, 0.40, 0.14, 0xd97706, false);
            box(item, 0, 0, 0, 0.26, 0.26, 0.18, 0xfef08a, true);
          } else if (i % 3 === 1) {
            // 厚實金條
            box(item, 0, 0, 0, 0.46, 0.20, 0.24, 0xf59e0b, true);
            box(item, 0, 0.08, 0, 0.34, 0.08, 0.16, 0xffffff, true);
          } else {
            // 發光切面紅寶石
            box(item, 0, 0, 0, 0.32, 0.38, 0.32, 0xef4444, true, 0.4, 0.4, 0.4);
            box(item, 0, 0.05, 0.05, 0.18, 0.22, 0.18, 0xfca5a5, true, 0.4, 0.4, 0.4);
          }
          g.add(item);
        }
        // 友塔腳下閃亮金幣光環與堆疊金幣＋頭頂旋轉大金星
        add3DRingY(g, tx, 0.18, tz, 1.32, 8, 0.18, 0.24, 0xfacc15, true);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          box(g, tx + Math.cos(a) * 1.05, 0.26, tz + Math.sin(a) * 1.05, 0.32, 0.22, 0.32, i % 2 ? 0xfde047 : 0xf59e0b, true, 0, a, 0);
        }
        const star = acquireGroup();
        star.position.set(tx, 2.08, tz);
        box(star, 0, 0, 0, 0.92, 0.24, 0.24, 0xfde047, true);
        box(star, 0, 0, 0, 0.24, 0.92, 0.24, 0xfde047, true);
        box(star, 0, 0, 0, 0.24, 0.24, 0.92, 0xf59e0b, true);
        box(star, 0, 0, 0, 0.46, 0.46, 0.46, 0xffffff, true, 0.6, 0.6, 0.6);
        g.add(star);
        addFx({ g, kind: 'flash', t: 0, life: 0.6, grow: 0.05, frozen: ctx.frozen });
      },
    },

    // D 同步稜鏡：中央紅稜鏡熾紅閃光＋兩道超粗雙層（白熱內芯＋鮮紅外柱＋菱形節點方環）戰術同步雷射連向雙友塔＋雙層紅色同步光框
    d: {
      mode: 'instant',
      cast(ctx) {
        const g = spawnCoreBurst(ctx.from, 0xef4444, 0xffffff, 1.35, ctx.frozen, 0.35);
        add3DRingY(g, 0, 0, 0, 0.85, 4, 0.14, 0.20, 0xf87171, true);
      },
      instant(ctx) {
        const g = acquireGroup();
        let allies = [];
        if (ctx.targets && ctx.targets.length >= 2) {
          allies = ctx.targets.map((o) => new THREE.Vector3(o.x, o.y, o.z));
        } else {
          allies = [
            ctx.to.clone().addScaledVector(ctx.right, -1.05),
            ctx.to.clone().addScaledVector(ctx.right, 1.05),
          ];
        }
        allies.forEach((ap) => {
          // 超粗雙層戰術同步雷射（白熱內芯＋鮮紅外柱＋沿線流動紅色菱形能量節點方環）
          segment(g, ctx.from, ap, 0.36, 0xef4444, true);
          segment(g, ctx.from, ap, 0.16, 0xffffff, true);
          const dVec = _vC.subVectors(ap, ctx.from);
          for (let n = 1; n <= 4; n++) {
            const np = new THREE.Vector3().lerpVectors(ctx.from, ap, n / 5);
            const ng = acquireGroup();
            ng.position.copy(np);
            orientZ(ng, dVec);
            addSquareFrameZ(ng, 0.38, 0.085, 0.14, n % 2 ? 0xffffff : 0xf87171, true, 0, Math.PI / 4);
            g.add(ng);
          }
          // 友塔周圍立體雙層紅色稜鏡同步光框＋向上增幅箭頭
          add3DRingY(g, ap.x, 0.22, ap.z, 1.15, 4, 0.16, 0.24, 0xef4444, true, 1.38, 0xf87171);
          const topRing = add3DRingY(g, ap.x, 1.32, ap.z, 0.96, 4, 0.12, 0.16, 0xffffff, true);
          topRing.rotation.y = Math.PI / 4;
          buildUpArrow(g, ap.x, 1.92, ap.z, 0.56, 0xef4444, 0xffffff);
        });
        addFx({ g, kind: 'flash', t: 0, life: 0.56, grow: 0.05, frozen: ctx.frozen });
      },
    },
  };

  const TABLES = { ice: ICE, tesla: TESLA, charm: CHARM, aura: AURA };

  function settleFrozenDebris() {
    for (const e of effects) {
      if (!e.frozen || e.kind !== 'debris' || e._settled) continue;
      e._settled = true;
      const k = e.life * (e.settleK ?? 0.42);
      const tt = Math.max(0, k + Math.min(0, e.t));
      e.g.position.x += e.vx * tt;
      e.g.position.z += e.vz * tt;
      e.g.position.y += e.vy * tt - 0.5 * e.grav * tt * tt;
      if (e.floor !== undefined && e.g.position.y < e.floor) e.g.position.y = e.floor + 0.02;
      e.g.rotation.set(e.rx * tt, e.ry * tt, 0);
    }
  }

  function spawnTowerAttack(opts2 = {}) {
    const type = opts2.type;
    if (!ENERGY_VFX_TYPES.includes(type)) return false;
    const table = TABLES[type];
    const br = opts2.branch && table[opts2.branch] ? opts2.branch : '';
    const def = table[br];
    if (!def || !opts2.from || !opts2.to) return false;
    const frozen = !!opts2.showcase;
    const from = new THREE.Vector3(opts2.from.x, opts2.from.y, opts2.from.z);
    const to = new THREE.Vector3(opts2.to.x, opts2.to.y, opts2.to.z);
    const dir = to.clone().sub(from);
    const dist = dir.length();
    if (dist < 1e-4) dir.set(0, 0, 1);
    else dir.divideScalar(dist);
    const right = new THREE.Vector3().crossVectors(UP, dir);
    if (right.lengthSq() < 1e-6) right.set(1, 0, 0);
    else right.normalize();
    const vs = (def.scale || 1) * (opts2.scale || 1);
    const ctx = { from, to, dir, right, frozen, targets: opts2.targets, dist };

    const fxStart = effects.length;
    if (def.cast) def.cast(ctx);
    if (vs !== 1) {
      for (let i = fxStart; i < effects.length; i++) {
        effects[i].vs = vs;
        if (effects[i].worldSpace) scaleWorldSpaceFx(effects[i].g, vs); else effects[i].g.scale.multiplyScalar(vs);
      }
    }

    if (def.mode === 'instant') {
      const s0 = effects.length;
      def.instant(ctx);
      if (frozen) settleFrozenDebris();
      if (vs !== 1) {
        for (let i = s0; i < effects.length; i++) {
          effects[i].vs = vs;
          if (effects[i].worldSpace) scaleWorldSpaceFx(effects[i].g, vs); else effects[i].g.scale.multiplyScalar(vs);
        }
      }
      return true;
    }

    const fly = Number.isFinite(opts2.flightMs) && opts2.flightMs > 0 ? Math.max(0.03, opts2.flightMs / 1000) : Math.min(def.maxT, Math.max(def.minT, dist / def.speed));
    const fans = def.fan || [{ side: 0, dk: 0, y: 0 }];
    fans.forEach((f, idx) => {
      const g = acquireGroup();
      def.build(g, idx);
      orientZ(g, dir);
      if (vs !== 1) g.scale.setScalar(vs);
      const tgt = to.clone();
      if (f.side) tgt.addScaledVector(right, f.side * 0.82);
      if (f.y) tgt.y += f.y;
      const p = {
        g, t: 0, life: fly, from: from.clone(), to: tgt, dir: dir.clone(), def,
        right: right.clone(), frozen, spin: def.spin || 0,
        spinName: def.spinName || 'spin', spinAxis: def.spinAxis || 'z',
        arc: def.arc || 0, wave: def.wave || 0, wavePh: idx * 1.3,
        impact: idx === 0 ? def.impact : null, primary: idx === 0,
        vs, // 20261224c 延遲命中沿用本次縮放（含接線時的 0.7×）
      };
      if (frozen) {
        const k = Math.max(0.10, Math.min(0.92, (opts2.showcaseK ?? 0.5) + (f.dk || 0)));
        placeProj(p, k);
      } else {
        p.g.position.copy(from);
      }
      addProj(p);
    });

    if (frozen || opts2.showcaseImpact) {
      const s0 = effects.length;
      def.impact(to, dir, frozen);
      if (frozen) settleFrozenDebris();
      if (vs !== 1) {
        for (let i = s0; i < effects.length; i++) {
          effects[i].vs = vs;
          if (effects[i].worldSpace) scaleWorldSpaceFx(effects[i].g, vs); else effects[i].g.scale.multiplyScalar(vs);
        }
      }
    }
    return true;
  }

  function placeProj(p, k) {
    p.g.position.lerpVectors(p.from, p.to, k);
    if (p.arc) p.g.position.y += Math.sin(k * Math.PI) * p.arc;
    if (p.wave) {
      p.g.position.addScaledVector(p.right, Math.sin(k * Math.PI * 3 + p.wavePh) * p.wave);
      p.g.position.y += Math.cos(k * Math.PI * 2 + p.wavePh) * p.wave * 0.4;
    }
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
        e.g.position.x += e.vx * dt;
        e.g.position.y += e.vy * dt;
        e.g.position.z += e.vz * dt;
        if (e.floor !== undefined && e.g.position.y < e.floor && e.vy < 0) {
          e.g.position.y = e.floor;
          e.vy = -e.vy * (e.bounce || 0);
          e.vx *= 0.7;
          e.vz *= 0.7;
        }
        e.g.rotation.x += e.rx * dt;
        e.g.rotation.y += e.ry * dt;
        if (k > 0.7) e.g.scale.setScalar(Math.max(0.01, 1 - (k - 0.7) / 0.3));
        break;
      }
      case 'flash': {
        const s = 1 + (e.grow || 0) * k;
        if (e.worldSpace) { e._flashAnim = Math.max(0.01, s * (1 - k * k)); break; } // 世界座標特效：不縮放整個群組（否則會被拉向原點）
        e.g.scale.setScalar(Math.max(0.01, s * (1 - k * k)));
        break;
      }
    }
    if (e.worldSpace) {
      e.g.scale.set(1, 1, 1);
      const vsW = (e.vs && e.vs !== 1) ? e.vs : 1;
      const anW = e.kind === 'flash' ? (e._flashAnim ?? 1) : (e.kind === 'debris' && k > 0.7 ? Math.max(0.01, 1 - (k - 0.7) / 0.3) : 1);
      if (vsW !== 1 || e._wsTouched || anW !== 1) { scaleWorldSpaceFx(e.g, vsW, anW); e._wsTouched = true; }
      return k >= 1;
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
      placeProj(p, k);
      if (p.spin) {
        const s = p.g.getObjectByName(p.spinName);
        if (s) s.rotation[p.spinAxis] += dt * p.spin;
      }
      if (p.def && p.def.trail && k < 1) emitTrailFor(p, p.def.trail, (p.def.trailStep || 0.5) * (p.primary === false ? 1.8 : 1), p.def.tailOff, p.vs || 1);
      if (k >= 1) {
        if (p.impact) {
          const fs0 = effects.length;
          p.impact(p.to, p.dir, false);
          const pvs = p.vs ?? (p.def.scale || 1);
          if (pvs !== 1) {
            for (let j = fs0; j < effects.length; j++) {
              effects[j].vs = pvs;
              effects[j].g.scale.multiplyScalar(pvs);
            }
          }
        }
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

  function dispose() {
    clear();
    scene.remove(root);
  }

  function statsOut() {
    let liveMeshes = 0;
    root.traverse((o) => { if (o.isMesh) liveMeshes++; });
    return {
      projectiles: projectiles.length,
      effects: effects.length,
      liveMeshes,
      pooledMeshes: meshPool.length,
      pooledGroups: groupPool.length,
      createdMeshes: stats.createdMeshes,
      createdGroups: stats.createdGroups,
      spawnedProj: stats.spawnedProj,
      spawnedFx: stats.spawnedFx,
      evictedProj: stats.evictedProj,
      evictedFx: stats.evictedFx,
      lodHits: stats.lodHits,
      lod: projectiles.length > LOD_PROJ_THRESHOLD,
      cache: energyVfxCacheStats(),
      rootChildren: root.children.length,
    };
  }

  return { spawnTowerAttack, update, clear, dispose, stats: statsOut, root };
}

// 與 voxel-vfx.js 同名的工廠別名（方便統一接線時擇一使用）
export const createVoxelVfxSystem = createEnergyVfxSystem;

// 靜態預覽：定格「起手 → 中段飛行／光束 → 命中／運作」
export function spawnShowcaseFrame(THREE, scene, type, branch, from, to, opts = {}) {
  const sys = opts.system || createEnergyVfxSystem(THREE, scene, opts);
  sys.spawnTowerAttack({
    type, branch, from, to,
    showcase: true, showcaseK: opts.k,
    targets: opts.targets, scale: opts.scale,
  });
  return sys;
}
