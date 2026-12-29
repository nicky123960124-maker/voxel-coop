// Comprehensive test for v20261229s: right-click skills (11), 5-tier ascension, in-match Lv.1~5, weapon templates, migration, multiplayer sync
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { WebSocket } from 'ws';
import {
  WEAPON_KEYS, WEAPON_ASCEND_COSTS, WEAPON_ASCEND_RATES, WEAPON_ASCEND_DATA,
  WEAPON_TEMPLATE_RARITIES, WEAPON_TEMPLATE_ROLL_COSTS,
  createStarterWeapon, createWeaponCore,
  weaponAscendInfo, ascendWeaponCore,
  rollTemplateRarity, rollWeaponTemplate, toggleWeaponTemplateLock, weaponTemplateRollCost,
  inMatchWeaponLevelFromExp, getInMatchWeaponMods,
  migrateWeaponAscensionAndTemplates,
} from './shared/plant-cores.js';

let passed = 0;
function ok(name, fn) { fn(); passed++; console.log('PASS -', name); }

// ============ PART 1: Pure Unit Tests ============

ok('ascension costs & base rates & failure half-cost & pity +10% & reset on success', () => {
  let w = createWeaponCore('sky_bow', 'mythic');
  let mats = { lord_essence: 100 };
  // Tier 0 -> 1: 100% cost 2
  let r = ascendWeaponCore(w, mats, () => 0.99);
  assert.equal(r.ok, true);
  assert.equal(r.success, true);
  assert.equal(r.newTier, 1);
  assert.equal(r.cost.lord_essence, 2);
  assert.equal(r.materials.lord_essence, 98);
  w = r.weapon; mats = r.materials;

  // Tier 1 -> 2: base 85%, cost 4, failCost 2. Roll 0.90 => fail!
  r = ascendWeaponCore(w, mats, () => 0.90);
  assert.equal(r.ok, true);
  assert.equal(r.success, false);
  assert.equal(r.newTier, 1); // no tier drop!
  assert.equal(r.newPity, 1);
  assert.equal(r.cost.lord_essence, 2); // half of 4
  assert.equal(r.materials.lord_essence, 96);
  w = r.weapon; mats = r.materials;

  // Next info should show effectiveRate = 0.85 + 0.10 = 0.95
  const info = weaponAscendInfo(w);
  assert.equal(info.effectiveRate, 0.95);
  assert.equal(info.pity, 1);

  // Roll 0.90 now succeeds thanks to pity! And pity resets to 0
  r = ascendWeaponCore(w, mats, () => 0.90);
  assert.equal(r.success, true);
  assert.equal(r.newTier, 2);
  assert.equal(r.newPity, 0);
  w = r.weapon; mats = r.materials;

  // Advance to Tier 4
  w = ascendWeaponCore(w, mats, () => 0.1).weapon; mats.lord_essence -= 6;
  w = ascendWeaponCore(w, mats, () => 0.1).weapon; mats.lord_essence -= 9;
  assert.equal(w.ascendTier, 4);

  // Tier 5 gate: blocked without nightmareCleared
  const blocked = ascendWeaponCore(w, mats, () => 0.01);
  assert.equal(blocked.ok, false);
  assert.match(blocked.error, /噩夢/);

  // With nightmareCleared = true, Tier 5 succeeds and sets awakened = true
  w.nightmareCleared = true;
  const t5 = ascendWeaponCore(w, mats, () => 0.01);
  assert.equal(t5.ok, true);
  assert.equal(t5.success, true);
  assert.equal(t5.newTier, 5);
  assert.equal(t5.weapon.awakened, true);
});

ok('template Monte Carlo probability distribution (20,000 rolls)', () => {
  const N = 20000;
  const counts = { rare: 0, epic: 0, legendary: 0, mythic: 0, hidden: 0 };
  for (let i = 0; i < N; i++) counts[rollTemplateRarity()]++;
  assert.ok(Math.abs(counts.rare / N - 0.55) < 0.02, 'rare ' + counts.rare / N);
  assert.ok(Math.abs(counts.epic / N - 0.28) < 0.02, 'epic ' + counts.epic / N);
  assert.ok(Math.abs(counts.legendary / N - 0.125) < 0.015, 'legendary ' + counts.legendary / N);
  assert.ok(Math.abs(counts.mythic / N - 0.04) < 0.01, 'mythic ' + counts.mythic / N);
  assert.ok(counts.hidden / N >= 0.002 && counts.hidden / N <= 0.01, 'hidden ' + counts.hidden / N);
});

ok('template roll costs, lock_seal deduction, locked slot preserved, single-slot roll rejected', () => {
  let w = createStarterWeapon();
  let mats = { refine_dust: 50, lock_seal: 5 };
  // Roll all (0 locked) -> cost 3
  let r = rollWeaponTemplate(w, mats, 'all');
  assert.equal(r.ok, true);
  assert.equal(r.cost.refine_dust, 3);
  assert.ok(r.weapon.template.pattern && r.weapon.template.color && r.weapon.template.effect);
  w = r.weapon; mats = r.materials;

  // Lock pattern -> costs 1 lock_seal
  const origPat = w.template.pattern.key;
  let lk = toggleWeaponTemplateLock(w, 'pattern', mats);
  assert.equal(lk.ok, true);
  assert.equal(lk.locked, true);
  assert.equal(lk.cost.lock_seal, 1);
  w = lk.weapon; mats = lk.materials;
  assert.equal(weaponTemplateRollCost('all', w.templateLocks), 5);

  // Reroll all -> pattern stays identical, cost 5
  r = rollWeaponTemplate(w, mats, 'all');
  assert.equal(r.ok, true);
  assert.equal(r.cost.refine_dust, 5);
  assert.equal(r.weapon.template.pattern.key, origPat);
  w = r.weapon; mats = r.materials;

  // Lock color -> 2 locked, cost 8; trying to lock 3rd fails
  lk = toggleWeaponTemplateLock(w, 'color', mats);
  w = lk.weapon; mats = lk.materials;
  assert.equal(weaponTemplateRollCost('all', w.templateLocks), 8);
  const lk3 = toggleWeaponTemplateLock(w, 'effect', mats);
  assert.equal(lk3.ok, false);

  // 舊的單格刷新一律拒絕，且不扣微塵
  const before = JSON.stringify({ w, mats });
  for (const mode of ['pattern', 'color', 'effect', 'single']) {
    assert.equal(weaponTemplateRollCost(mode, w.templateLocks), 0);
    const single = rollWeaponTemplate(w, mats, mode);
    assert.equal(single.ok, false);
    assert.match(single.error, /單格/);
  }
  assert.equal(JSON.stringify({ w, mats }), before);

  // Unlock pattern -> free
  const unlk = toggleWeaponTemplateLock(w, 'pattern', mats);
  assert.equal(unlk.ok, true);
  assert.equal(unlk.locked, false);
  assert.equal(unlk.cost.lock_seal, 0);
});

ok('idempotent migration of legacy awakened, vfxTier, and transmogKey', () => {
  const profile = {
    materials: { tree_dew: 10, refine_dust: 5, lord_essence: 2, lock_seal: 1 },
    plantCores: [
      { id: 'wp_1', kind: 'weapon', weaponKey: 'dragon_sword', rarity: 'mythic', level: 5, exp: 500, vfxTier: 3, awakened: true, transmogKey: 'sky_bow' },
    ],
  };
  const m1 = migrateWeaponAscensionAndTemplates(profile);
  assert.equal(m1.changed, true);
  assert.equal(m1.migratedWeapons, 1);
  assert.equal(m1.refund.lord_essence, 1); // 3 spent -> Tier 1 (2) + 1 refund
  assert.equal(m1.refund.refine_dust, 19); // 3+6+10
  assert.equal(m1.refund.lock_seal, 1);
  const sw = profile.plantCores.find((c) => c.weaponKey === 'dragon_sword');
  assert.ok(sw, 'dragon_sword kept');
  assert.equal(sw.ascendTier, 1);
  assert.equal(sw.awakened, false);
  assert.equal(sw.vfxTier, 0);
  assert.equal(sw.transmogKey, 'sky_bow'); // preserved!
  assert.equal(profile.materials.lord_essence, 3);
  assert.equal(profile.materials.refine_dust, 24);
  assert.equal(profile.materials.lock_seal, 2);

  // Second run must be a no-op!
  const m2 = migrateWeaponAscensionAndTemplates(profile);
  assert.equal(m2.changed, false);
  assert.equal(m2.migratedWeapons, 0);
  assert.equal(profile.materials.refine_dust, 24);
});

ok('in-match weapon level curve & bonuses', () => {
  assert.equal(inMatchWeaponLevelFromExp(0), 1);
  assert.equal(inMatchWeaponLevelFromExp(60), 2);
  assert.equal(inMatchWeaponLevelFromExp(160), 3);
  assert.equal(inMatchWeaponLevelFromExp(320), 4);
  assert.equal(inMatchWeaponLevelFromExp(540), 5);
  assert.equal(getInMatchWeaponMods(4).lv4Proc, true);
  assert.equal(getInMatchWeaponMods(5).lv5Burst, true);
});

// ============ PART 2: Live Server Integration Tests ============
const ROOT = process.cwd();
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'voxel-ascend-'));
const port = 3310 + Math.floor(Math.random() * 120);
const srv = spawn(process.execPath, ['server.js'], {
  cwd: ROOT,
  env: {
    ...process.env, DATABASE_URL: '', PORT: String(port), ENABLE_DEBUG_COMMANDS: '1',
    VOXEL_DATA_FILE: path.join(tmp, 'players.json'),
    VOXEL_BACKUP_FILE: path.join(tmp, 'players.backup.json'),
    VOXEL_MARKET_FILE: path.join(tmp, 'market.json'),
  },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let srvErr = '';
srv.stderr.on('data', (d) => { srvErr += d.toString(); });
await new Promise((res, rej) => {
  const t = setTimeout(() => rej(new Error('server boot timeout: ' + srvErr)), 12000);
  srv.stdout.on('data', (d) => { if (d.toString().includes('listening') || d.toString().includes(String(port))) { clearTimeout(t); res(); } });
});

function connectPlayer(name, roomCode = '') {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket('ws://127.0.0.1:' + port);
    const inbox = [];
    const waiters = [];
    ws.on('message', (raw) => {
      const m = JSON.parse(raw.toString());
      for (let i = waiters.length - 1; i >= 0; i--) {
        if (waiters[i].pred(m)) { const w = waiters.splice(i, 1)[0]; clearTimeout(w.t); w.res(m); return; }
      }
      inbox.push(m);
    });
    ws.on('open', () => ws.send(JSON.stringify({ type: 'join', name, guest: true, ...(roomCode ? { roomCode } : {}) })));
    ws.on('error', reject);
    const wait = (pred, ms = 4000, label = '') => {
      const idx = inbox.findIndex(pred);
      if (idx >= 0) return Promise.resolve(inbox.splice(idx, 1)[0]);
      return new Promise((res, rej) => {
        const t = setTimeout(() => rej(new Error('wait timeout ' + label + ' last=' + JSON.stringify(inbox.slice(-5)))), ms);
        waiters.push({ pred, res, t });
      });
    };
    wait((m) => m.type === 'welcome').then((welcome) => resolve({ ws, id: welcome.id, welcome, wait, send: (o) => ws.send(JSON.stringify(o)) })).catch(reject);
  });
}

try {
  const p1 = await connectPlayer('Tester1');
  const r1 = await p1.wait((m) => m.type === 'room_info' || m.type === 'room_joined', 4000, 'p1 room');
  const p2 = await connectPlayer('Tester2');
  await p2.wait((m) => m.type === 'room_info' || m.type === 'room_joined', 4000, 'p2 room');
  p2.send({ type: 'join_room', code: r1.room.code });
  await p2.wait((m) => m.type === 'room_joined' && m.room && m.room.code === r1.room.code, 4000, 'p2 join_room');

  // Grant all 11 weapons + materials to p1
  p1.send({ type: 'debug_grant_weapons', rarity: 'mythic', materials: { lord_essence: 120, refine_dust: 80, lock_seal: 10 } });
  const meta1 = await p1.wait((m) => m.type === 'meta_update');
  const bow = meta1.plantCores.find((c) => c.weaponKey === 'sky_bow');
  assert.ok(bow, 'sky_bow granted');

  // Test server weapon_ascend (0 -> 1, 100% guaranteed)
  p1.send({ type: 'plant_core_equip', coreId: bow.id });
  await p1.wait((m) => m.type === 'player_weapon_changed' && m.id === p1.id);

  p1.send({ type: 'weapon_ascend', coreId: bow.id });
  const ascRes = await p1.wait((m) => m.type === 'weapon_ascend_result');
  assert.equal(ascRes.success, true);
  assert.equal(ascRes.newTier, 1);
  passed++; console.log('PASS - server weapon_ascend 0->1 succeeds');

  // Test server template roll & multiplayer broadcast to p2!
  const p2Watch = p2.wait((m) => m.type === 'player_weapon_changed' && m.id === p1.id && m.equippedWeapon?.template, 4000, 'p2Watch');
  p1.send({ type: 'weapon_template_roll', coreId: bow.id, mode: 'all' });
  const tplRes = await p1.wait((m) => m.type === 'weapon_template_roll_ok', 4000, 'tplRes');
  assert.equal(tplRes.rolledSlots.length, 3);
  const p2Saw = await p2Watch;
  assert.ok(p2Saw.equippedWeapon.template.pattern && p2Saw.equippedWeapon.template.color && p2Saw.equippedWeapon.template.effect);
  passed++; console.log('PASS - server template roll synced to multiplayer teammate');

  for (const mode of ['pattern', 'color', 'effect']) {
    p1.send({ type: 'weapon_template_roll', coreId: bow.id, mode });
    const rejected = await p1.wait((m) => m.type === 'plant_core_error', 4000, 'reject ' + mode);
    assert.match(rejected.reason, /單格/);
  }
  p1.send({ type: 'debug_weapon_state', weaponKey: bow.weaponKey });
  const unchanged = await p1.wait((m) => m.type === 'debug_weapon_state_ok', 4000, 'unchanged template');
  assert.deepEqual(unchanged.equippedWeapon.template, tplRes.core.template);
  passed++; console.log('PASS - server rejects legacy single-slot template rolls');

  // Test server template lock
  p1.send({ type: 'weapon_template_lock', coreId: bow.id, slot: 'color' });
  const lkRes = await p1.wait((m) => m.type === 'weapon_template_lock_ok');
  assert.equal(lkRes.locked, true);
  passed++; console.log('PASS - server template lock works');

  // Enter combat on nightmare difficulty
  p1.send({ type: 'select_stage', stage: 'plains', difficulty: 'nightmare' });
  await new Promise((r) => setTimeout(r, 200));
  p1.send({ type: 'debug_skip_launch' });
  await p1.wait((m) => m.type === 'state' && m.phase === 'combat', 8000);

  // Test Tier 0 blocked for right-click skill (switch to wooden_stick which is tier 0)
  p1.send({ type: 'debug_weapon_state', weaponKey: 'wooden_stick', ascendTier: 0, equip: true, clearCd: true });
  await p1.wait((m) => m.type === 'debug_weapon_state_ok');
  p1.send({ type: 'weapon_right_skill', dir: { x: 1, y: 0, z: 0 } });
  const err0 = await p1.wait((m) => m.type === 'weapon_skill_err');
  assert.match(err0.reason, /一階/);
  passed++; console.log('PASS - right-click skill blocked at Tier 0');

  // Test ALL 11 weapons right-click skills (Tier 4) + Tier 5 Ultimates + multiplayer broadcast
  for (const wk of WEAPON_KEYS) {
    p1.send({ type: 'debug_weapon_state', weaponKey: wk, ascendTier: 5, equip: true, clearCd: true });
    await p1.wait((m) => m.type === 'debug_weapon_state_ok');
    const p2SkillWatch = p2.wait((m) => m.type === 'weapon_skill_fx' && m.kind === 'right' && m.weaponKey === wk);
    p1.send({ type: 'weapon_right_skill', dir: { x: 1, y: 0, z: 0 } });
    const rfx = await p1.wait((m) => m.type === 'weapon_skill_fx' && m.kind === 'right' && m.weaponKey === wk);
    assert.equal(rfx.enhanced, true);
    await p2SkillWatch;

    // Immediate 2nd cast at Lv.1 must be rejected by cooldown
    p1.send({ type: 'weapon_right_skill', dir: { x: 1, y: 0, z: 0 } });
    const cdMsg = await p1.wait((m) => m.type === 'weapon_skill_cd' && m.kind === 'right');
    assert.ok(cdMsg.leftMs > 1000);

    // Tier 5 Ultimate
    p1.send({ type: 'weapon_ultimate', dir: { x: 1, y: 0, z: 0 } });
    const ufx = await p1.wait((m) => m.type === 'weapon_skill_fx' && m.kind === 'ultimate' && m.weaponKey === wk);
    assert.equal(ufx.kind, 'ultimate');
  }
  passed++; console.log('PASS - all 11 weapons right-click (Tier 4) + cooldown + Tier 5 ultimate + multiplayer sync');

  // Test In-Match Lv.5 double-cast right-click skill!
  p1.send({ type: 'debug_weapon_state', weaponKey: 'sky_bow', ascendTier: 5, equip: true, matchWeaponExp: 540, clearCd: true });
  const lv5Msg = await p1.wait((m) => m.type === 'match_weapon_lv' && m.lv === 5);
  await p1.wait((m) => m.type === 'debug_weapon_state_ok');
  assert.equal(lv5Msg.lv, 5);
  p1.send({ type: 'weapon_right_skill', dir: { x: 1, y: 0, z: 0 } });
  const cast1 = await p1.wait((m) => m.type === 'weapon_skill_fx' && m.kind === 'right' && !m.doubleCast);
  assert.equal(cast1.doubleCast, false);
  p1.send({ type: 'weapon_right_skill', dir: { x: 1, y: 0, z: 0 } });
  const cast2 = await p1.wait((m) => m.type === 'weapon_skill_fx' && m.kind === 'right' && m.doubleCast === true);
  assert.equal(cast2.doubleCast, true);
  // 3rd cast must be on cooldown
  p1.send({ type: 'weapon_right_skill', dir: { x: 1, y: 0, z: 0 } });
  const cd3 = await p1.wait((m) => m.type === 'weapon_skill_cd' && m.kind === 'right' && m.doubleReadyMs === 0);
  assert.ok(cd3.leftMs > 1000);
  passed++; console.log('PASS - In-match Lv.5 double-cast works and caps at 2');

  // Test Nightmare Victory records nightmareCleared on equipped weapon + return to hub resets matchLv to 1
  p1.send({ type: 'debug_victory' });
  const victMeta = await p1.wait((m) => m.type === 'meta_update' && m.plantCores?.some((c) => c.weaponKey === 'sky_bow' && c.nightmareCleared === true));
  assert.ok(victMeta.plantCores.find((c) => c.weaponKey === 'sky_bow').nightmareCleared === true);
  passed++; console.log('PASS - Nightmare victory records nightmareCleared on equipped weapon');

  p1.send({ type: 'debug_hub' });
  await p1.wait((m) => m.type === 'hub_returned', 8000, 'hub_returned');
  p1.send({ type: 'debug_weapon_state', weaponKey: 'sky_bow' });
  const afterHub = await p1.wait((m) => m.type === 'debug_weapon_state_ok');
  assert.equal(afterHub.equippedWeapon.matchLv, 1);
  passed++; console.log('PASS - return to hub resets in-match weapon Lv to 1');

  assert.equal(srvErr.trim(), '', 'No server stderr errors: ' + srvErr);
  passed++; console.log('PASS - zero server errors');

  p1.ws.close(); p2.ws.close();
  console.log('ALL ASCEND & TEMPLATE TESTS PASS (' + passed + ')');
} finally {
  srv.kill('SIGTERM');
  fs.rmSync(tmp, { recursive: true, force: true });
}
