// 共用決定性隨機島嶼地形生成器（Node 伺服器 3D 實戰 ＆ 前端 2.5D 縮圖 100% 共用）

export const ISLAND_ARCHETYPES = {
  crescent_atoll: {
    id: 'crescent_atoll',
    name: '月牙海灣島',
    short: '月牙灣',
    icon: '🌙',
    preferredBiomes: ['lava_rift', 'cloud_islands'],
  },
  twin_isles: {
    id: 'twin_isles',
    name: '雙子群島',
    short: '雙子島',
    icon: '🏝️',
    preferredBiomes: ['spore_jungle', 'dragon_altar'],
  },
  archipelago: {
    id: 'archipelago',
    name: '星羅群島',
    short: '星羅群島',
    icon: '🗺️',
    preferredBiomes: ['cloud_islands', 'gravity_crystal'],
  },
  winding_fjord: {
    id: 'winding_fjord',
    name: '曲折峽灣',
    short: '曲折峽灣',
    icon: '🌊',
    preferredBiomes: ['lava_rift', 'spore_jungle', 'dragon_altar'],
  },
  cross_atoll: {
    id: 'cross_atoll',
    name: '十字要塞島',
    short: '十字要塞',
    icon: '🧭',
    preferredBiomes: ['gravity_crystal', 'dragon_altar'],
  },
};

export const ISLAND_ARCHETYPE_IDS = Object.keys(ISLAND_ARCHETYPES);

export const BIOME_LANDMARK_KINDS = {
  lava_rift: ['volcano_vent', 'basalt_spire', 'magma_rock'],
  spore_jungle: ['giant_mushroom', 'moss_tree', 'spore_bulb'],
  dragon_altar: ['dragon_pillar', 'ruin_arch', 'gold_brazier'],
  gravity_crystal: ['crystal_spire', 'obelisk', 'float_prism'],
  cloud_islands: ['cloud_pine', 'wind_arch', 'sky_lantern'],
};

const COMPASS_ANCHORS = [
  { gx: 14, gz: 0, dir: '東' },
  { gx: 12, gz: -7, dir: '東北' },
  { gx: 12, gz: 7, dir: '東南' },
  { gx: 0, gz: -14, dir: '北' },
  { gx: -12, gz: -7, dir: '西北' },
  { gx: -14, gz: 0, dir: '西' },
  { gx: -12, gz: 7, dir: '西南' },
  { gx: 0, gz: 14, dir: '南' },
];

const tkey = (gx, gz) => gx + ',' + gz;
const parseKey = (k) => {
  const i = k.indexOf(',');
  return [Number(k.slice(0, i)), Number(k.slice(i + 1))];
};

function mulberry32(seedVal) {
  let t = (seedVal >>> 0) || 0x6d2b79f5;
  return () => {
    t = (t + 0x6d2b79f5) | 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function hash2d(gx, gz, seed) {
  let h = (Math.imul(gx, 374761393) + Math.imul(gz, 668265263) + Math.imul(seed >>> 0, 1442695041)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function dirLabelOf(gx, gz) {
  const ns = gz < 0 ? '北' : gz > 0 ? '南' : '';
  const ew = gx > 0 ? '東' : gx < 0 ? '西' : '';
  const d = (Math.abs(gx) >= Math.abs(gz) * 2 ? ew : Math.abs(gz) >= Math.abs(gx) * 2 ? ns : ns + ew) || '東';
  return d;
}

function inGrid(gx, gz, rad = 15) {
  return gx >= -rad && gx <= rad && gz >= -rad && gz <= rad;
}

function isNearAnySpawn(gx, gz, spawns, pad = 1) {
  for (const sp of spawns) {
    if (Math.abs(gx - sp.gx) <= pad && Math.abs(gz - sp.gz) <= pad) return true;
  }
  return false;
}

function paintBlob(set, cx, cz, rx, rz, seed, spawns, rad = 15, irregularity = 0.28) {
  const minX = Math.max(-rad, Math.floor(cx - rx - 1));
  const maxX = Math.min(rad, Math.ceil(cx + rx + 1));
  const minZ = Math.max(-rad, Math.floor(cz - rz - 1));
  const maxZ = Math.min(rad, Math.ceil(cz + rz + 1));
  for (let gx = minX; gx <= maxX; gx++) {
    for (let gz = minZ; gz <= maxZ; gz++) {
      if (isNearAnySpawn(gx, gz, spawns, 1)) continue;
      const nx = (gx - cx) / Math.max(0.8, rx);
      const nz = (gz - cz) / Math.max(0.8, rz);
      const d = Math.hypot(nx, nz);
      const jitter = (hash2d(gx, gz, seed) - 0.5) * 2 * irregularity;
      if (d + jitter <= 1.0) {
        set.add(tkey(gx, gz));
      }
    }
  }
}

function carveOrthogonalSegment(x0, z0, x1, z1, xFirst, out) {
  let cx = x0;
  let cz = z0;
  const push = (gx, gz) => {
    if (!out.length || out[out.length - 1].gx !== gx || out[out.length - 1].gz !== gz) {
      out.push({ gx, gz });
    }
  };
  push(cx, cz);
  const stepX = () => {
    while (cx !== x1) {
      cx += cx < x1 ? 1 : -1;
      push(cx, cz);
    }
  };
  const stepZ = () => {
    while (cz !== z1) {
      cz += cz < z1 ? 1 : -1;
      push(cx, cz);
    }
  };
  if (xFirst) { stepX(); stepZ(); } else { stepZ(); stepX(); }
}

function bfsPath(start, goal, walkableSet) {
  const startK = tkey(start.gx, start.gz);
  const goalK = tkey(goal.gx, goal.gz);
  if (!walkableSet.has(startK) || !walkableSet.has(goalK)) return null;
  const prev = new Map([[startK, null]]);
  const q = [start.gx, start.gz];
  let head = 0;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  while (head < q.length) {
    const x = q[head++];
    const z = q[head++];
    const k = tkey(x, z);
    if (k === goalK) {
      const path = [];
      let cur = k;
      while (cur) {
        const [px, pz] = parseKey(cur);
        path.push({ gx: px, gz: pz });
        cur = prev.get(cur);
      }
      path.reverse();
      return path;
    }
    for (const [dx, dz] of dirs) {
      const nx = x + dx;
      const nz = z + dz;
      const nk = tkey(nx, nz);
      if (prev.has(nk) || !walkableSet.has(nk)) continue;
      prev.set(nk, k);
      q.push(nx, nz);
    }
  }
  return null;
}

/**
 * 依決定性種子生成隨機有機海島地形、1～3 座怪物出怪島、彎曲／分岔路徑與生態地標
 * @param {number} seed
 * @param {string} biomeId
 * @param {{ isGolden?: boolean, forceArchetype?: string, forceRouteCount?: number }} [opts]
 */
export function generateIslandLayout(seed, biomeId = 'lava_rift', opts = {}) {
  const rng = mulberry32(seed);
  const gridRadius = 15;

  // 1. 決定島嶼原型（依生態自然加權，或由任務板指定確保多樣性）
  let archId = opts.forceArchetype && ISLAND_ARCHETYPES[opts.forceArchetype] ? opts.forceArchetype : null;
  if (!archId) {
    const preferred = ISLAND_ARCHETYPE_IDS.filter((id) => ISLAND_ARCHETYPES[id].preferredBiomes.includes(biomeId));
    const pool = preferred.length && rng() < 0.65 ? preferred : ISLAND_ARCHETYPE_IDS;
    archId = pool[Math.floor(rng() * pool.length)];
  }
  const arch = ISLAND_ARCHETYPES[archId];

  // 2. 決定 1～3 條出怪路線
  let routeCount = Number.isInteger(opts.forceRouteCount) ? Math.max(1, Math.min(3, opts.forceRouteCount)) : 0;
  if (!routeCount) {
    if (opts.isGolden) routeCount = rng() < 0.55 ? 3 : 2;
    else {
      const r = rng();
      routeCount = r < 0.28 ? 1 : r < 0.72 ? 2 : 3;
    }
  }
  if (archId === 'cross_atoll' && routeCount < 2) routeCount = 2;

  // 3. 挑選出怪島座標（距離核心 12.2～14.5 格，且彼此相距 >= 9.5 格不重疊）
  const shuffled = [...COMPASS_ANCHORS].sort(() => rng() - 0.5);
  const spawnTowers = [];
  for (const cand of shuffled) {
    if (spawnTowers.length >= routeCount) break;
    const jx = cand.gx === 0 ? Math.round((rng() - 0.5) * 4) : cand.gx + Math.round((rng() - 0.5) * 2);
    const jz = cand.gz === 0 ? Math.round((rng() - 0.5) * 4) : cand.gz + Math.round((rng() - 0.5) * 2);
    const gx = Math.max(-14, Math.min(14, jx));
    const gz = Math.max(-14, Math.min(14, jz));
    if (Math.hypot(gx, gz) < 12.2) continue;
    if (spawnTowers.some((s) => Math.hypot(s.gx - gx, s.gz - gz) < 9.5)) continue;
    const dir = dirLabelOf(gx, gz);
    spawnTowers.push({ id: spawnTowers.length, gx, gz, dir, label: dir + '方', element: biomeId });
  }
  // 保底補齊
  for (const cand of COMPASS_ANCHORS) {
    if (spawnTowers.length >= routeCount) break;
    if (spawnTowers.some((s) => Math.hypot(s.gx - cand.gx, s.gz - cand.gz) < 8.5)) continue;
    const dir = dirLabelOf(cand.gx, cand.gz);
    spawnTowers.push({ id: spawnTowers.length, gx: cand.gx, gz: cand.gz, dir, label: dir + '方', element: biomeId });
  }

  // 4. 雕塑有機主島與附屬群島地塊（必保留 -3..3 中央世界樹安全地塊）
  const landSet = new Set();
  for (let gx = -3; gx <= 3; gx++) {
    for (let gz = -3; gz <= 3; gz++) landSet.add(tkey(gx, gz));
  }

  // 主島有機海岸外擴（不規則微凸）
  paintBlob(landSet, (rng() - 0.5) * 1.2, (rng() - 0.5) * 1.2, 4.4, 4.2, seed + 17, spawnTowers, gridRadius, 0.34);

  const primary = spawnTowers[0];
  const baseAngle = Math.atan2(primary.gz, primary.gx);

  if (archId === 'crescent_atoll') {
    // 月牙雙翼：繞著核心左右彎弧展開
    for (const sign of [-1, 1]) {
      const a1 = baseAngle + sign * 1.15;
      const a2 = baseAngle + sign * 1.85;
      paintBlob(landSet, Math.round(Math.cos(a1) * 5.8), Math.round(Math.sin(a1) * 5.8), 2.9, 2.6, seed + 101 * (sign + 2), spawnTowers, gridRadius, 0.32);
      paintBlob(landSet, Math.round(Math.cos(a2) * 7.2), Math.round(Math.sin(a2) * 7.2), 2.4, 2.2, seed + 211 * (sign + 2), spawnTowers, gridRadius, 0.32);
    }
  } else if (archId === 'twin_isles') {
    // 雙子島：在主軸側邊建一座豐饒副島＋寬木橋連接
    const sideSign = rng() < 0.5 ? 1 : -1;
    const perpAngle = baseAngle + sideSign * (Math.PI / 2);
    const ix = Math.round(Math.cos(perpAngle) * 7.5);
    const iz = Math.round(Math.sin(perpAngle) * 7.5);
    paintBlob(landSet, ix, iz, 3.4, 3.1, seed + 307, spawnTowers, gridRadius, 0.30);
    // 連接主島與副島的 2 格寬自然陸橋
    const bridge = [];
    carveOrthogonalSegment(0, 0, ix, iz, rng() < 0.5, bridge);
    for (const pt of bridge) {
      for (const [dx, dz] of [[0, 0], [1, 0], [0, 1]]) {
        const bx = pt.gx + dx, bz = pt.gz + dz;
        if (inGrid(bx, bz, gridRadius) && !isNearAnySpawn(bx, bz, spawnTowers, 1)) landSet.add(tkey(bx, bz));
      }
    }
    // 另一側點綴小礁島
    const oppX = Math.round(Math.cos(perpAngle + Math.PI) * 6.5);
    const oppZ = Math.round(Math.sin(perpAngle + Math.PI) * 6.5);
    paintBlob(landSet, oppX, oppZ, 2.2, 2.0, seed + 409, spawnTowers, gridRadius, 0.30);
  } else if (archId === 'archipelago') {
    // 星羅群島：在各路線中段與外側散布 4 座跳板小島
    for (let i = 0; i < 4; i++) {
      const ang = baseAngle + (i * Math.PI) / 2 + (rng() - 0.5) * 0.45;
      const dist = 6.2 + rng() * 2.8;
      paintBlob(landSet, Math.round(Math.cos(ang) * dist), Math.round(Math.sin(ang) * dist), 2.5, 2.3, seed + 503 + i * 37, spawnTowers, gridRadius, 0.35);
    }
  } else if (archId === 'winding_fjord') {
    // 曲折峽灣：沿主出怪方向左右交錯生成兩個彎角岬角，形成 S 型火力交叉點
    for (const sp of spawnTowers) {
      const mx = Math.round(sp.gx * 0.52);
      const mz = Math.round(sp.gz * 0.52);
      const px = -Math.sign(sp.gz || 1) * 3;
      const pz = Math.sign(sp.gx || 1) * 3;
      paintBlob(landSet, mx + px, mz + pz, 2.8, 2.6, seed + 613 + sp.id * 53, spawnTowers, gridRadius, 0.28);
      paintBlob(landSet, Math.round(sp.gx * 0.38) - px, Math.round(sp.gz * 0.38) - pz, 2.3, 2.1, seed + 719 + sp.id * 53, spawnTowers, gridRadius, 0.28);
    }
  } else if (archId === 'cross_atoll') {
    // 十字要塞：向各怪物島方向伸出有機堡壘翼台
    for (const sp of spawnTowers) {
      const hx = Math.round(sp.gx * 0.48);
      const hz = Math.round(sp.gz * 0.48);
      paintBlob(landSet, hx, hz, 2.8, 2.8, seed + 821 + sp.id * 71, spawnTowers, gridRadius, 0.26);
    }
    const extraAng = baseAngle + Math.PI / 2;
    paintBlob(landSet, Math.round(Math.cos(extraAng) * 5.8), Math.round(Math.sin(extraAng) * 5.8), 2.4, 2.4, seed + 911, spawnTowers, gridRadius, 0.28);
  }

  // 5. 為每座怪物島鋪設彎曲／折線／S 型行軍路徑＋彎角戰術蓋塔台
  const pathSet = new Set();
  for (let i = 0; i < spawnTowers.length; i++) {
    const sp = spawnTowers[i];
    const seg = [];
    // 計算中繼彎曲節點（讓路徑自然轉折，而非死板直線）
    const mx = Math.round(sp.gx * 0.55);
    const mz = Math.round(sp.gz * 0.55);
    const perpX = Math.abs(sp.gx) >= Math.abs(sp.gz) ? 0 : (rng() < 0.5 ? 1 : -1) * (2 + Math.floor(rng() * 3));
    const perpZ = Math.abs(sp.gx) >= Math.abs(sp.gz) ? (rng() < 0.5 ? 1 : -1) * (2 + Math.floor(rng() * 3)) : 0;
    const wx = Math.max(-12, Math.min(12, mx + perpX));
    const wz = Math.max(-12, Math.min(12, mz + perpZ));

    const xFirst1 = rng() < 0.5;
    carveOrthogonalSegment(sp.gx, sp.gz, wx, wz, xFirst1, seg);
    if (archId === 'winding_fjord') {
      // S 型雙折轉角
      const wx2 = Math.max(-10, Math.min(10, Math.round(sp.gx * 0.32) - Math.round(perpX * 0.8)));
      const wz2 = Math.max(-10, Math.min(10, Math.round(sp.gz * 0.32) - Math.round(perpZ * 0.8)));
      carveOrthogonalSegment(wx, wz, wx2, wz2, !xFirst1, seg);
      carveOrthogonalSegment(wx2, wz2, 0, 0, xFirst1, seg);
    } else {
      carveOrthogonalSegment(wx, wz, 0, 0, !xFirst1, seg);
    }

    for (const pt of seg) {
      if (!inGrid(pt.gx, pt.gz, gridRadius)) continue;
      if (isNearAnySpawn(pt.gx, pt.gz, spawnTowers, 1)) continue;
      const k = tkey(pt.gx, pt.gz);
      landSet.add(k);
      if (Math.abs(pt.gx) > 3 || Math.abs(pt.gz) > 3) {
        pathSet.add(k);
      }
    }

    // 在轉折處側翼加一小塊可建塔平台（增加擺塔戰術感）
    paintBlob(landSet, wx, wz, 1.8, 1.8, seed + 1200 + i * 97, spawnTowers, gridRadius, 0.25);
  }

  // 6. 建立完整可通行集合（landSet ∪ 所有怪物島 3×3）並以 BFS 100% 驗證每條出怪路連通到 (0,0)
  const monsterSet = new Set();
  for (const sp of spawnTowers) {
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        monsterSet.add(tkey(sp.gx + dx, sp.gz + dz));
      }
    }
  }
  const walkable = new Set([...landSet, ...monsterSet]);
  const routes = [];
  for (const sp of spawnTowers) {
    let found = bfsPath({ gx: sp.gx, gz: sp.gz }, { gx: 0, gz: 0 }, walkable);
    if (!found) {
      // 保險：強制補一條連通橋並重算 BFS
      const fb = [];
      carveOrthogonalSegment(sp.gx, sp.gz, 0, 0, true, fb);
      for (const pt of fb) {
        const k = tkey(pt.gx, pt.gz);
        if (!monsterSet.has(k)) {
          landSet.add(k);
          if (Math.abs(pt.gx) > 3 || Math.abs(pt.gz) > 3) pathSet.add(k);
        }
        walkable.add(k);
      }
      found = bfsPath({ gx: sp.gx, gz: sp.gz }, { gx: 0, gz: 0 }, walkable) || [];
    }
    routes.push({ spawnId: sp.id, tiles: found });
  }

  // 7. 挑選生態地標位置（非路徑、非中央 7×7、非出怪島的外圍有機陸地）
  const kinds = BIOME_LANDMARK_KINDS[biomeId] || BIOME_LANDMARK_KINDS.lava_rift;
  const landmarkCandidates = [];
  for (const k of landSet) {
    if (pathSet.has(k)) continue;
    const [gx, gz] = parseKey(k);
    if (Math.abs(gx) <= 3 && Math.abs(gz) <= 3) continue;
    if (isNearAnySpawn(gx, gz, spawnTowers, 2)) continue;
    // 優先選靠海邊的格（至少有一側是海）
    const coastal = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => !landSet.has(tkey(gx + dx, gz + dz)));
    landmarkCandidates.push({ gx, gz, coastal, score: hash2d(gx, gz, seed + 4444) + (coastal ? 0.5 : 0) });
  }
  landmarkCandidates.sort((a, b) => b.score - a.score);
  const landmarks = [];
  const targetLandmarks = 10;
  for (const c of landmarkCandidates) {
    if (landmarks.length >= targetLandmarks) break;
    if (landmarks.some((l) => Math.hypot(l.gx - c.gx, l.gz - c.gz) < 2.6)) continue;
    landmarks.push({
      gx: c.gx,
      gz: c.gz,
      kind: kinds[landmarks.length % kinds.length],
      variant: Math.floor(hash2d(c.gx, c.gz, seed + 7777) * 3),
    });
  }

  // 整理緊湊陣列輸出
  const landTiles = [...landSet].map((k) => parseKey(k));
  const pathTiles = [...pathSet].map((k) => {
    const [gx, gz] = parseKey(k);
    return { gx, gz };
  });

  return {
    seed,
    biomeId,
    archetype: arch.id,
    archetypeName: arch.name,
    archetypeShort: arch.short,
    archetypeIcon: arch.icon,
    routeCount: spawnTowers.length,
    gridW: gridRadius * 2 + 1,
    gridH: gridRadius * 2 + 1,
    gridRadius,
    treePos: { gx: 0, gz: 0 },
    spawnTowers,
    landTiles,
    pathTiles,
    routes,
    landmarks,
    waveCount: 10,
  };
}
