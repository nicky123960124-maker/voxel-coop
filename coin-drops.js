// 方塊小島：打怪掉落地上金幣（伺服器權威）
import { FLOOR_Y, TILE_SIZE, tkey, worldToTile, TOWER_DEFS, CORE_POS, MONSTER_ISLANDS } from './shared/world.js';

export const COIN_RULES = {
  normalMin: 2, normalMax: 4, heavy: 5, elite: 15, boss: 120, golden: 60, minion: 1,
  waveGrowth: 0.03, maxWaveMult: 2,
  pickupRadius: 1.2, magnetRadius: 3.0, mergeRadius: 1.5, maxPiles: 120,
  lifetime: 25, blinkTime: 5, waveRecoverRatio: 0.5, dropDelay: 0.3,
};

export function coinDifficultyMult(rewardMult = 1) {
  const r = Number(rewardMult);
  if (!Number.isFinite(r) || r <= 1) return 1;
  // 種子的 rewardMult 主要用於局外收成（最高 3.6），局內金幣只套用一半加成，上限 2 倍
  return Math.min(2, 1 + (r - 1) * 0.5);
}

export function rollCoinDrop(m, def = {}, wave = 1, difficultyMult = 1, rng = Math.random) {
  let base, tier = 0;
  if (m.boss || def?.boss) { base = COIN_RULES.boss; tier = 2; }
  else if (m.isGoldenRunner || m.kind === 'golden_slime') { base = COIN_RULES.golden; tier = 2; }
  else if (m.fromSplit || m.summoned || def?.summoned) { base = COIN_RULES.minion; }
  else if (m.elite || def?.elite || ['golem', 'ice_titan', 'obsidian_knight'].includes(m.kind)) { base = COIN_RULES.elite; tier = 1; }
  else if (def?.role === '重裝' || ['magma_golem'].includes(m.kind)) { base = COIN_RULES.heavy; }
  else {
    base = COIN_RULES.normalMin + Math.min(COIN_RULES.normalMax - COIN_RULES.normalMin,
      Math.floor(rng() * (COIN_RULES.normalMax - COIN_RULES.normalMin + 1)));
  }
  const w = Math.max(1, Number(wave) || 1);
  const wm = Math.min(COIN_RULES.maxWaveMult, 1 + (w - 1) * COIN_RULES.waveGrowth);
  return { value: Math.max(1, Math.round(base * wm * difficultyMult)), tier };
}

let nextCoinId = 1;
const r2 = (v) => Math.round(v * 100) / 100;

export function createCoinSystem(ctx) {
  const state = () => {
    const g = ctx.game();
    if (!g.coinState) g.coinState = { drops: [], picks: [], dirty: false, lastSync: 0, relocate: 0 };
    return g.coinState;
  };
  const online = () => [...ctx.players().values()].filter((p) => p.ws && p.ws.readyState === 1 && !p._replaced);
  const living = () => online().filter((p) => p.hp > 0);

  function terrain() {
    const g = ctx.game();
    const hard = new Set();
    for (const set of [g.canyonWalls, g.mazeStones, g.pillarTiles, ctx.gates()]) {
      if (set) for (const k of set) hard.add(k);
    }
    const objects = new Set([tkey(0, 0)]);
    MONSTER_ISLANDS.slice(0, Math.max(1, g.unlockedIslands || 1)).forEach((isl) => objects.add(tkey(isl.tile.gx, isl.tile.gz)));
    for (const t of ctx.towers()) {
      if (TOWER_DEFS[t.type] && TOWER_DEFS[t.type].walkable) continue;
      const q = worldToTile(t.x, t.z);
      objects.add(tkey(q.gx, q.gz));
    }
    const all = new Set([...(g.playerTiles || []), ...(g.monsterTiles || [])]);
    const travel = (k) => all.has(k) && !hard.has(k);
    const place = (k) => travel(k) && !objects.has(k) && !(g.highlandTiles && g.highlandTiles.has(k));

    // 從主島核心出發，只允許與主島相連的地面，避免金幣掉在孤島
    const reach = new Set();
    const queue = [];
    const start = (k) => { if (travel(k) && !reach.has(k)) { reach.add(k); queue.push(k); } };
    for (let gx = -3; gx <= 3; gx++) for (let gz = -3; gz <= 3; gz++) {
      if (Math.abs(gx) + Math.abs(gz) === 1) start(tkey(gx, gz));
    }
    for (let i = 0; i < queue.length; i++) {
      const [gx, gz] = queue[i].split(',').map(Number);
      start(tkey(gx + 1, gz)); start(tkey(gx - 1, gz));
      start(tkey(gx, gz + 1)); start(tkey(gx, gz - 1));
    }
    // 保險：若特殊地圖無法從核心連通，從線上玩家所在位置延伸
    if (![...reach].some(place)) {
      for (const p of online()) {
        const q = worldToTile(p.x, p.z);
        start(tkey(q.gx, q.gz));
      }
      for (let i = 0; i < queue.length; i++) {
        const [gx, gz] = queue[i].split(',').map(Number);
        start(tkey(gx + 1, gz)); start(tkey(gx - 1, gz));
        start(tkey(gx, gz + 1)); start(tkey(gx, gz - 1));
      }
    }
    const valid = (x, z) => {
      if (!Number.isFinite(x) || !Number.isFinite(z)) return false;
      const q = worldToTile(x, z), k = tkey(q.gx, q.gz);
      return reach.has(k) && place(k);
    };
    return { reach, place, valid, travel };
  }

  function nearest(x, z, tr = terrain()) {
    if (!Number.isFinite(x)) x = 0;
    if (!Number.isFinite(z)) z = 0;
    if (tr.valid(x, z)) {
      const rx = r2(x), rz = r2(z);
      if (tr.valid(rx, rz)) return { x: rx, y: FLOOR_Y, z: rz };
    }
    let best = null, bd = Infinity;
    const inset = TILE_SIZE / 2 - 0.3;
    for (const k of tr.reach) {
      if (!tr.place(k)) continue;
      const [gx, gz] = k.split(',').map(Number);
      const cx = gx * TILE_SIZE, cz = gz * TILE_SIZE;
      const px = r2(Math.max(cx - inset, Math.min(cx + inset, x)));
      const pz = r2(Math.max(cz - inset, Math.min(cz + inset, z)));
      const d = (px - x) ** 2 + (pz - z) ** 2;
      if (d < bd) { bd = d; best = { x: px, y: FLOOR_Y, z: pz }; }
    }
    return best || { x: CORE_POS.x + TILE_SIZE, y: FLOOR_Y, z: CORE_POS.z };
  }

  function sameGround(ax, az, bx, bz, tr) {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5);
    for (let i = 1; i < n; i++) {
      const q = worldToTile(ax + (bx - ax) * i / n, az + (bz - az) * i / n);
      if (!tr.travel(tkey(q.gx, q.gz))) return false;
    }
    return true;
  }

  function drop(m) {
    const g = ctx.game();
    if (g.phase !== 'combat' || g.gameover) return null;
    const s = state();
    const def = ctx.mobDef(m.kind) || {};
    const rolled = rollCoinDrop(m, def, m.wave || g.endlessWave || 1, coinDifficultyMult(ctx.rewardMult()));
    const bm = typeof ctx.boostMult === 'function' ? Number(ctx.boostMult()) || 1 : 1;
    if (bm > 1) rolled.value = Math.max(1, Math.round(rolled.value * bm));
    const tr = terrain();
    const pos = nearest(m.x, m.z, tr);
    s.dirty = true;

    let target = null, best = Infinity;
    for (const c of s.drops) {
      if (c.target != null) continue;
      // Boss／金幣跑者保留獨立大堆，其他小金幣不併入，方便辨認
      if ((c.tier === 2) !== (rolled.tier === 2)) continue;
      const d = Math.hypot(c.homeX - pos.x, c.homeZ - pos.z);
      if (d <= COIN_RULES.mergeRadius && d < best && sameGround(c.homeX, c.homeZ, pos.x, pos.z, tr)) {
        target = c; best = d;
      }
    }
    if (!target && s.drops.length >= COIN_RULES.maxPiles) {
      let idle = null, id = Infinity, any = null, ad = Infinity;
      for (const c of s.drops) {
        const d = Math.hypot(c.x - pos.x, c.z - pos.z);
        if (c.target == null && d < id) { idle = c; id = d; }
        if (d < ad) { any = c; ad = d; }
      }
      target = idle || any;
    }
    if (target) {
      target.lastValue = rolled.value;
      target.value += rolled.value;
      target.tier = Math.max(target.tier, rolled.tier);
      target.left = COIN_RULES.lifetime;
      return target;
    }
    const c = {
      id: nextCoinId++, x: pos.x, y: FLOOR_Y, z: pos.z, homeX: pos.x, homeZ: pos.z,
      fromY: Number.isFinite(m.y) ? Math.max(FLOOR_Y, m.y) : FLOOR_Y,
      value: rolled.value, lastValue: rolled.value, tier: rolled.tier, age: 0, left: COIN_RULES.lifetime, target: null,
    };
    s.drops.push(c);
    return c;
  }

  function remove(s, c) {
    const i = s.drops.indexOf(c);
    if (i < 0) return false;
    s.drops.splice(i, 1);
    s.dirty = true;
    return true;
  }

  function bonus(p, amount) {
    const bp = Math.max(0, Number(ctx.tech(p)?.bountyPct) || 0);
    return Math.max(0, Math.round(amount * (1 + bp)));
  }

  function collect(id, p) {
    const s = state();
    const c = s.drops.find((q) => q.id === id);
    if (!c || !p || ctx.players().get(p.id) !== p || !(p.hp > 0)) return 0;
    if (!remove(s, c)) return 0;
    const amount = bonus(p, c.value);
    p.gold = (p.gold || 0) + amount;
    s.picks.push({ id: c.id, by: p.id, amount, x: r2(c.x), y: r2(c.y), z: r2(c.z), auto: false, tier: c.tier });
    return amount;
  }

  function nearestPlayer(c, list) {
    let best = null, bd = Infinity;
    for (const p of list) {
      const d = Math.hypot(p.x - c.x, p.z - c.z);
      if (d < bd) { best = p; bd = d; }
    }
    return { p: best, d: bd };
  }

  function tick(dt) {
    const g = ctx.game();
    const s = g.coinState;
    if (!s) return;
    if (g.phase !== 'combat' || g.gameover) {
      if (s.drops.length) { s.drops = []; s.dirty = true; }
      flush();
      return;
    }
    const ps = living();
    s.relocate += dt;
    let tr = null;
    const checkTerrain = s.relocate >= 0.5;
    if (checkTerrain) s.relocate = 0;

    for (const c of [...s.drops]) {
      c.age += dt;
      c.left -= dt;
      if (checkTerrain) {
        tr = tr || terrain();
        if (!tr.valid(c.homeX, c.homeZ)) {
          const p = nearest(c.homeX, c.homeZ, tr);
          c.homeX = p.x; c.homeZ = p.z;
          if (c.target == null) { c.x = p.x; c.z = p.z; }
          s.dirty = true;
        }
      }
      if (c.age < COIN_RULES.dropDelay) continue;

      let target = c.target != null ? ps.find((p) => p.id === c.target) : null;
      if (target && Math.hypot(target.x - c.x, target.z - c.z) > COIN_RULES.magnetRadius + 2) target = null;
      if (!target) {
        tr = tr || terrain();
        let bd = Infinity;
        for (const p of ps) {
          const d = Math.hypot(p.x - c.x, p.z - c.z);
          if (d <= COIN_RULES.magnetRadius && d < bd && (d <= COIN_RULES.pickupRadius || sameGround(c.x, c.z, p.x, p.z, tr))) {
            target = p; bd = d;
          }
        }
      }
      if (target) {
        const d = Math.hypot(target.x - c.x, target.z - c.z);
        const step = (12 + Math.max(0, 3 - d) * 3) * dt;
        if (d <= COIN_RULES.pickupRadius || d <= step) {
          collect(c.id, target);
          continue;
        }
        c.target = target.id;
        c.x += (target.x - c.x) / d * step;
        c.z += (target.z - c.z) / d * step;
        s.dirty = true;
        continue;
      }
      if (c.target != null) {
        c.target = null;
        c.x = c.homeX; c.z = c.homeZ;
        s.dirty = true;
      }
      if (c.left <= 0) remove(s, c);
    }
    flush();
  }

  function settle() {
    const s = ctx.game().coinState;
    if (!s || !s.drops.length) { if (s) flush(); return; }
    const all = online();
    const alive = all.filter((p) => p.hp > 0);
    const list = alive.length ? alive : all;
    if (!list.length) { s.drops = []; s.dirty = true; flush(); return; }

    // 玩家已站在旁邊的金幣，波次同時結束也給全額
    for (const c of [...s.drops]) {
      const n = nearestPlayer(c, alive);
      if (n.p && n.d <= COIN_RULES.pickupRadius) collect(c.id, n.p);
      else if (c.target != null) {
        const p = alive.find((q) => q.id === c.target);
        if (p) collect(c.id, p);
      }
    }

    const groups = new Map();
    for (const c of s.drops) {
      const { p } = nearestPlayer(c, list);
      if (!groups.has(p)) groups.set(p, []);
      groups.get(p).push(c);
    }
    s.drops = [];
    s.dirty = true;
    for (const [p, coins] of groups) {
      const total = coins.reduce((sum, c) => sum + c.value, 0);
      const amount = bonus(p, Math.max(1, Math.round(total * COIN_RULES.waveRecoverRatio)));
      p.gold = (p.gold || 0) + amount;
      // 總額只加成一次；每枚金幣分攤顯示數字，總和一致
      let given = 0;
      coins.forEach((c, i) => {
        const part = i === coins.length - 1 ? amount - given : Math.floor(amount * c.value / total);
        given += part;
        s.picks.push({ id: c.id, by: p.id, amount: part, x: r2(c.x), y: r2(c.y), z: r2(c.z), auto: true, tier: c.tier });
      });
    }
    flush();
  }

  function flush() {
    const s = ctx.game().coinState;
    if (!s || !s.picks.length) return;
    const picks = s.picks;
    s.picks = [];
    const gold = {};
    for (const e of picks) {
      const p = ctx.players().get(e.by);
      if (p) gold[e.by] = p.gold;
    }
    ctx.broadcast({ type: 'coins_picked', picks, gold });
    for (const id of Object.keys(gold)) {
      const p = ctx.players().get(Number(id));
      if (p && p.accountKey) ctx.save(p);
    }
  }

  function snapshot() {
    const s = ctx.game().coinState;
    if (!s) return [];
    return s.drops.map((c) => [c.id, r2(c.x), c.y, r2(c.z), c.value, c.tier, r2(Math.max(0, c.left)), c.target ?? 0, r2(c.fromY)]);
  }

  function sync() {
    const s = ctx.game().coinState;
    if (!s) return undefined;
    const now = Date.now();
    if (!s.dirty && !(s.drops.length && now - s.lastSync > 1000)) return undefined;
    s.dirty = false;
    s.lastSync = now;
    return snapshot();
  }

  function reset() {
    const g = ctx.game();
    const had = !!(g.coinState && g.coinState.drops.length);
    g.coinState = { drops: [], picks: [], dirty: had, lastSync: 0, relocate: 0 };
  }

  return { state, terrain, nearest, drop, collect, tick, settle, flush, snapshot, sync, reset };
}
