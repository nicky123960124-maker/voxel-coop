// 武器分解：數值、保護、重複判定、市場價格、伺服器驗證與防重複送出
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { WebSocket } from 'ws';
import * as P from './shared/plant-cores.js';

let passed = 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function ok(name, fn) { fn(); passed++; console.log('PASS -', name); }
function pass(name) { passed++; console.log('PASS -', name); }
function w(id, key = 'dragon_sword', rarity = 'rare', extra = {}) {
  return { ...P.createWeaponCore(key, rarity), id, ...extra };
}
const tpl = (pattern, color, effect) => {
  const t = {};
  for (const [slot, key] of Object.entries({ pattern, color, effect })) {
    const e = P.findTemplateEntry(slot, key);
    t[slot] = { key, rarity: e.rarity };
  }
  return t;
};

ok('rarity rewards increase and remain below weapon market minimums', () => {
  const order = ['rare', 'epic', 'legendary', 'mythic'];
  const mins = [50, 120, 300, 700];
  let prev = null;
  order.forEach((r, i) => {
    const v = P.dismantleWeaponValue(w('a', 'sky_bow', r));
    assert.deepEqual([v.tree_dew, v.refine_dust, v.lord_essence], [P.WEAPON_DISMANTLE_REWARDS[r].tree_dew, P.WEAPON_DISMANTLE_REWARDS[r].refine_dust, P.WEAPON_DISMANTLE_REWARDS[r].lord_essence]);
    if (prev) {
      assert.ok(v.tree_dew > prev.tree_dew);
      assert.ok(v.refine_dust > prev.refine_dust);
    }
    assert.ok(v.tree_dew * 5 + v.refine_dust * 15 + v.lord_essence * 40 < mins[i]);
    prev = v;
  });
  assert.deepEqual(order.map((r) => P.dismantleWeaponValue(w('a', 'sky_bow', r)).lord_essence), [0, 0, 1, 2]);
});

ok('ascension refunds half of actual spending, including failed attempts, rounded down', () => {
  let c = w('asc', 'sky_bow', 'rare');
  let mats = P.normalizeMaterials({ lord_essence: 100 });
  const step = (rng) => {
    const r = P.ascendWeaponCore(c, mats, () => rng);
    assert.equal(r.ok, true);
    c = P.normalizePlantCore(JSON.parse(JSON.stringify(c = r.weapon)));
    mats = r.materials;
  };
  step(0); // 2
  assert.equal(P.dismantleWeaponValue(c).essenceRefund, 1);
  step(.99); // fail 2
  assert.equal(P.dismantleWeaponValue(c).essenceRefund, 2);
  step(.99); // fail 2 => total 6
  step(0); // 4 => total 10
  step(.99); // fail 3 => total 13
  assert.equal(c.ascendEssenceSpent, 13);
  assert.equal(100 - mats.lord_essence, 13);
  assert.equal(P.dismantleWeaponValue(c).essenceRefund, 6);
  const legacy = w('legacy', 'sky_bow', 'legendary', { ascendTier: 3, ascendPity: 1 });
  assert.equal(P.weaponAscendEssenceSpent(legacy), 16);
  assert.equal(P.dismantleWeaponValue(legacy).lord_essence, 9);
  const tier0 = w('t0', 'sky_bow', 'rare', { ascendPity: 0 });
  assert.equal(P.dismantleWeaponValue(tier0).essenceRefund, 0);
});

ok('mythic and hidden cosmetic bonuses never exceed template spending', () => {
  const c = w('cosmetic', 'sky_bow', 'rare', { template: tpl('abyss_crack', 'rainbow_prism', 'galaxy_aura'), templateDustSpent: 3 });
  assert.equal(P.dismantleWeaponValue(c).templateBonus, 2);
  c.templateDustSpent = 13;
  assert.equal(P.dismantleWeaponValue(c).templateBonus, 5);
  c.template = tpl('abyss_crack', 'ocean_blue', 'soft_glint');
  assert.equal(P.dismantleWeaponValue(c).templateBonus, 1);
  const legacy = w('legacytpl', 'sky_bow', 'rare', { template: tpl('starry_sky', 'ocean_blue', 'soft_glint') });
  assert.equal(P.dismantleWeaponValue(legacy).templateBonus, 2);
  const forged = w('forged', 'sky_bow', 'rare', { template: { pattern: { key: 'stripe_wood', rarity: 'hidden' } } });
  assert.equal(P.dismantleWeaponValue(forged).templateBonus, 0);
  const rolled = P.rollWeaponTemplate(w('roll'), { refine_dust: 30 }, 'all');
  assert.equal(rolled.weapon.templateDustSpent, 3);
});

ok('duplicate detection uses weapon type, not rarity or transmog', () => {
  const list = [
    P.createStarterWeapon(),
    w('a', 'dragon_sword', 'rare'),
    w('b', 'dragon_sword', 'mythic'),
    w('c', 'sky_bow', 'rare', { transmogKey: 'dragon_sword' }),
    w('d', 'demon_bomb', 'rare'),
  ];
  assert.deepEqual([...P.duplicateWeaponKeys(list)], ['dragon_sword']);
  assert.equal(P.duplicateWeaponKeys(list.filter((c) => c.id !== 'b')).size, 0);
});

ok('quick selection keeps best duplicate by tier, rarity, level and skips protected weapons', () => {
  const starter = P.createStarterWeapon();
  const list = [
    starter,
    w('tier', 'dragon_sword', 'rare', { ascendTier: 2 }),
    w('myth', 'dragon_sword', 'mythic', { ascendTier: 1, level: 10 }),
    w('swordEq', 'dragon_sword', 'epic'),
    w('fav', 'dragon_sword', 'rare', { favorite: true }),
    w('bowLowR', 'sky_bow', 'epic', { ascendTier: 1, level: 10 }),
    w('bowHighR', 'sky_bow', 'legendary', { ascendTier: 1, level: 1 }),
    w('cannon1', 'demon_cannon', 'epic', { level: 2 }),
    w('cannon2', 'demon_cannon', 'epic', { level: 5 }),
    w('single', 'insect_staff', 'rare'),
  ];
  const sel = P.selectDismantleWeapons(list, 'swordEq', 'duplicates');
  assert.deepEqual(sel, ['myth', 'bowLowR', 'cannon1']);
  assert.deepEqual(P.selectDismantleWeapons(list, 'swordEq', 'rare'), ['tier', 'single']);
  list[4].favorite = false;
  assert.ok(P.selectDismantleWeapons(list, 'swordEq', 'rare').includes('fav'));
});

ok('pure dismantle rejects invalid, protected, unconfirmed and capped requests atomically', () => {
  const starter = P.createStarterWeapon();
  const make = (eq = 'eq') => ({
    plantCores: [starter, w('eq', 'sky_bow'), w('fav', 'sky_bow', 'rare', { favorite: true }), w('leg', 'sky_bow', 'legendary'), w('good')],
    equippedPlantCoreId: eq, materials: P.normalizeMaterials({}),
  });
  for (const ids of [undefined, null, 'good', [], [1], ['missing'], ['good', 'good'], ['good', 'eq'], ['good', 'fav'], [starter.id], ['leg']]) {
    const m = make(); const before = JSON.stringify(m);
    assert.equal(P.applyWeaponDismantle(m, ids).ok, false, JSON.stringify(ids));
    assert.equal(JSON.stringify(m), before);
  }
  const capped = make();
  capped.materials.tree_dew = 99999;
  const before = JSON.stringify(capped);
  assert.equal(P.applyWeaponDismantle(capped, ['good']).ok, false);
  assert.equal(JSON.stringify(capped), before);
  const m = make();
  const r = P.applyWeaponDismantle(m, ['good', 'leg'], true);
  assert.equal(r.ok, true);
  assert.deepEqual(r.rewards, { tree_dew: 9, refine_dust: 5, lord_essence: 1 });
  assert.equal(P.applyWeaponDismantle(m, ['good', 'leg'], true).ok, false);
});

const ROOT = process.cwd();
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'voxel-dismantle-'));
const port = 3500 + Math.floor(Math.random() * 150);
let srv = null, srvErr = '';
const sockets = [];

async function start() {
  srv = spawn(process.execPath, ['server.js'], {
    cwd: ROOT,
    env: {
      ...process.env, DATABASE_URL: '', PORT: String(port), ENABLE_DEBUG_COMMANDS: '1', MARKET_LISTING_DELAY_MS: '0',
      VOXEL_DATA_FILE: path.join(tmp, 'players.json'), VOXEL_BACKUP_FILE: path.join(tmp, 'players.backup.json'),
      VOXEL_MARKET_FILE: path.join(tmp, 'market.json'), VOXEL_AUDIT_LOG: path.join(tmp, 'audit.log'),
      LEADERBOARD_FILE: path.join(tmp, 'lb.json'),
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  srv.stdout.resume();
  srv.stderr.on('data', (d) => { srvErr += d.toString(); });
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch('http://127.0.0.1:' + port + '/')).ok) return; } catch {}
    await sleep(100);
  }
  throw new Error('server boot timeout ' + srvErr);
}
async function stop() {
  if (!srv) return;
  const s = srv; srv = null;
  if (s.exitCode !== null) return;
  await new Promise((resolve) => {
    const t = setTimeout(() => { s.kill('SIGKILL'); }, 3000);
    s.once('exit', () => { clearTimeout(t); resolve(); });
    s.kill('SIGTERM');
  });
}

function connect(name, token = '') {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket('ws://127.0.0.1:' + port);
    sockets.push(ws);
    const all = [];
    const c = { ws, all, id: 0, meta: null, send: (o) => ws.send(JSON.stringify(o)) };
    ws.on('message', (raw) => {
      const m = JSON.parse(raw.toString());
      if (m.type === 'meta_update') c.meta = m;
      all.push(m);
    });
    c.mark = () => all.length;
    c.wait = async (pred, from = 0, ms = 5000) => {
      const end = Date.now() + ms;
      while (Date.now() < end) {
        const hit = all.slice(from).find(pred);
        if (hit) return hit;
        await sleep(20);
      }
      throw new Error('wait timeout for ' + name + ': ' + JSON.stringify(all.slice(from).filter((m) => !['state', 'snapshot'].includes(m.type)).slice(-8)));
    };
    ws.on('error', reject);
    ws.on('open', () => ws.send(JSON.stringify({ type: 'join', name, ...(token ? { token } : { guest: true }) })));
    c.wait((m) => m.type === 'welcome').then(async (welcome) => {
      c.id = welcome.id;
      c.room = (await c.wait((m) => m.type === 'room_info' || m.type === 'room_joined')).room;
      await sleep(100);
      resolve(c);
    }).catch(reject);
  });
}
async function auth(mode, username) {
  const r = await fetch('http://127.0.0.1:' + port + '/api/auth/' + mode, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ username, password: 'test-password-123' }),
  });
  const d = await r.json();
  assert.equal(d.ok, true, JSON.stringify(d));
  return d.token;
}
async function joinRoom(c, code) {
  const from = c.mark();
  c.send({ type: 'join_room', code });
  await c.wait((m) => m.type === 'room_joined' && m.room && m.room.code === code, from);
}
let seq = 0;
function req(coreIds, extra = {}) {
  return { type: 'weapon_dismantle', requestId: 'test_request_' + (++seq), coreIds, ...extra };
}
const dismantleReply = (m) => m.type === 'weapon_dismantle_ok' || m.type === 'weapon_dismantle_error' || m.type === 'plant_core_error';
async function request(c, o, pred = dismantleReply) {
  const from = c.mark();
  c.send(o);
  return c.wait(pred, from);
}
const readDb = () => JSON.parse(fs.readFileSync(path.join(tmp, 'players.json'), 'utf8'));

try {
  await start();
  let tokenA = await auth('register', 'DismantleA');
  let tokenB = await auth('register', 'DismantleB');
  await stop();

  const db = readDb();
  const A = db.dismantlea, B = db.dismantleb;
  assert.ok(A && B);
  A.plant_cores = [
    P.createStarterWeapon(),
    w('a_eq', 'demon_bomb', 'legendary'),
    w('a_fav', 'dragon_sword', 'mythic'),
    w('a_rare', 'sky_bow', 'rare'),
    w('a_adv', 'dragon_sword', 'legendary', {
      ascendTier: 2, ascendEssenceSpent: 9,
      template: tpl('abyss_crack', 'rainbow_prism', 'soft_glint'), templateDustSpent: 8,
    }),
    w('a_race1', 'insect_staff', 'epic'),
    w('a_race2', 'insect_staff', 'rare'),
    w('a_listed', 'alien_boomerang', 'epic'),
    w('a_cap', 'sky_spear', 'rare'),
  ];
  A.equipped_plant_core_id = 'a_eq';
  A.materials = { tree_dew: 10, refine_dust: 10, lord_essence: 10, lock_seal: 2 };
  A.best_wave = 10;
  B.plant_cores = [P.createStarterWeapon(), w('b_only', 'sky_spear', 'mythic')];
  B.equipped_plant_core_id = P.STARTER_WEAPON_ID;
  B.materials = { tree_dew: 0, refine_dust: 0, lord_essence: 0, lock_seal: 0 };
  fs.writeFileSync(path.join(tmp, 'players.json'), JSON.stringify(db));

  await start();
  let a = await connect('DismantleA', tokenA);
  const b = await connect('DismantleB', tokenB);
  const roomA = a.room.code;
  await joinRoom(b, roomA);
  const outsider = await connect('Outsider');
  await a.wait((m) => m.type === 'meta_update');

  let prices = await request(a, { type: 'weapon_dismantle_market' }, (m) => m.type === 'weapon_dismantle_market');
  assert.deepEqual(prices.weapons, {});
  pass('no market data returns no weapon prices');

  const fav = await request(a, { type: 'weapon_favorite', coreId: 'a_fav', favorite: true }, (m) => ['weapon_favorite_ok', 'weapon_dismantle_error'].includes(m.type));
  assert.equal(fav.type, 'weapon_favorite_ok');
  assert.equal(readDb().dismantlea.plant_cores.find((c) => c.id === 'a_fav').favorite, true);
  const badFav = await request(a, { type: 'weapon_favorite', coreId: 'a_fav', favorite: 'false' }, (m) => ['weapon_favorite_ok', 'weapon_dismantle_error'].includes(m.type));
  assert.equal(badFav.type, 'weapon_dismantle_error');
  pass('favorite is saved on server and invalid favorite request is rejected');

  const baseline = JSON.stringify({ p: readDb().dismantlea.plant_cores, m: readDb().dismantlea.materials });
  const invalid = [
    req([]), req('a_rare'), req(['a_rare', 'a_rare']), req([null]), req(['missing']),
    req(['b_only']), req(['a_eq']), req(['a_fav']), req([P.STARTER_WEAPON_ID]),
    req(['a_rare', 'a_fav']), req(['a_adv']), req(['a_adv'], { confirmed: 'true' }),
    { type: 'weapon_dismantle', coreIds: ['a_rare'] },
  ];
  for (const o of invalid) {
    const r = await request(a, o);
    assert.equal(r.type, 'weapon_dismantle_error', JSON.stringify({ o, r }));
  }
  assert.equal(JSON.stringify({ p: readDb().dismantlea.plant_cores, m: readDb().dismantlea.materials }), baseline);
  pass('server rejects illegal requests without changing inventory or materials');

  let bm = b.mark(), om = outsider.mark(), am = a.mark();
  const first = req(['a_rare', 'a_adv'], { confirmed: true, rewards: { tree_dew: 99999, lord_essence: 99999 }, materials: { refine_dust: 99999 } });
  const good = await request(a, first);
  assert.equal(good.type, 'weapon_dismantle_ok', JSON.stringify(good));
  assert.deepEqual(good.rewards, { tree_dew: 9, refine_dust: 8, lord_essence: 5 });
  const synced = await a.wait((m) => m.type === 'meta_update' && !m.plantCores.some((c) => c.id === 'a_rare'), am);
  assert.deepEqual(
    [synced.materials.tree_dew, synced.materials.refine_dust, synced.materials.lord_essence],
    [19, 18, 15]);
  const peer = await b.wait((m) => m.type === 'player_weapon_dismantled' && m.id === a.id, bm);
  assert.deepEqual(peer.rewards, good.rewards);
  assert.equal(peer.count, 2);
  await sleep(100);
  assert.equal(outsider.all.slice(om).some((m) => m.type === 'player_weapon_dismantled'), false);
  assert.equal(b.all.slice(bm).some((m) => m.type === 'meta_update' && m.plantCores?.some((c) => c.id === 'a_eq')), false);
  assert.deepEqual(readDb().dismantlea.materials, synced.materials);
  pass('server calculates rewards, ignores forged values, persists and notifies only same-room players');

  const replay = await request(a, first);
  assert.equal(replay.type, 'weapon_dismantle_error');
  const replayNew = await request(a, req(['a_rare', 'a_adv'], { confirmed: true }));
  assert.equal(replayNew.type, 'weapon_dismantle_error');
  pass('replayed requests and already dismantled weapons are rejected');

  am = a.mark();
  const race = req(['a_race1', 'a_race2']);
  a.send(race);
  a.send(race);
  a.send(req(['a_race1']));
  await sleep(600);
  const replies = a.all.slice(am).filter(dismantleReply);
  assert.equal(replies.filter((m) => m.type === 'weapon_dismantle_ok').length, 1, JSON.stringify(replies));
  assert.equal(replies.filter((m) => m.type !== 'weapon_dismantle_ok').length, 2, JSON.stringify(replies));
  let saved = readDb().dismantlea;
  assert.deepEqual([saved.materials.tree_dew, saved.materials.refine_dust, saved.materials.lord_essence], [26, 21, 15]);
  pass('concurrent duplicate submissions grant rewards exactly once');

  const listFrom = a.mark();
  a.send({ type: 'market_list_item', itemKind: 'plant_core', itemId: 'a_listed', price: 400 });
  const listed = await a.wait((m) => m.type === 'market_list_ok' || m.type === 'market_error', listFrom);
  assert.equal(listed.type, 'market_list_ok', JSON.stringify(listed));
  const gone = await request(a, req(['a_listed']));
  assert.equal(gone.type, 'weapon_dismantle_error');
  await sleep(50);
  prices = await request(a, { type: 'weapon_dismantle_market' }, (m) => m.type === 'weapon_dismantle_market');
  assert.deepEqual(prices.weapons['alien_boomerang:epic'], { price: 400, source: 'listing' });
  pass('listed weapons cannot be dismantled and listing prices are reported');

  await stop();
  await start();
  a = await connect('DismantleA', tokenA);
  const restored = await a.wait((m) => m.type === 'meta_update');
  assert.equal(restored.plantCores.find((c) => c.id === 'a_fav').favorite, true);
  assert.equal(restored.plantCores.some((c) => c.id === 'a_rare'), false);
  assert.equal(restored.materials.tree_dew, 26);
  const stillProtected = await request(a, req(['a_fav'], { confirmed: true }));
  assert.equal(stillProtected.type, 'weapon_dismantle_error');
  const unfav = await request(a, { type: 'weapon_favorite', coreId: 'a_fav', favorite: false }, (m) => ['weapon_favorite_ok', 'weapon_dismantle_error'].includes(m.type));
  assert.equal(unfav.favorite, false);
  const afterUnfav = await request(a, req(['a_fav'], { confirmed: true }));
  assert.equal(afterUnfav.type, 'weapon_dismantle_ok');
  assert.deepEqual(afterUnfav.rewards, { tree_dew: 8, refine_dust: 6, lord_essence: 2 });
  pass('favorites persist across restart and unlocking allows dismantling');

  const guest = await connect('GuestDismantle');
  guest.send({ type: 'debug_grant_weapons', rarity: 'rare', equipKey: 'sky_bow' });
  const gm = await guest.wait((m) => m.type === 'meta_update' && m.plantCores?.length > 1);
  const gw = gm.plantCores.find((c) => c.weaponKey === 'demon_cannon');
  const gr = await request(guest, req([gw.id]));
  assert.equal(gr.type, 'weapon_dismantle_ok');
  assert.equal(gm && guest.meta.plantCores.some((c) => c.id === gw.id), false);
  pass('guest dismantling works');

  guest.send({ type: 'select_stage', stage: 'plains', difficulty: 'normal' });
  await sleep(200);
  guest.send({ type: 'debug_skip_launch' });
  await guest.wait((m) => m.type === 'state' && m.phase === 'combat', 0, 8000);
  const gw2 = guest.meta.plantCores.find((c) => c.weaponKey === 'demon_bomb');
  const combat = await request(guest, req([gw2.id]));
  assert.equal(combat.type, 'weapon_dismantle_error');
  pass('dismantling outside the hub is rejected');

  assert.equal(srvErr.trim(), '', srvErr);
  console.log('ALL DISMANTLE TESTS PASS (' + passed + ')');
} catch (e) {
  console.error(e);
  if (srvErr) console.error(srvErr);
  process.exitCode = 1;
} finally {
  for (const s of sockets) { try { s.close(); } catch {} }
  await stop();
  fs.rmSync(tmp, { recursive: true, force: true });
}
