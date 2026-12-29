// 三把武器演出（劍、小木棒、手砲）：castId 去重、命中合併、手砲普攻／右鍵砲彈靠 source 分開、粒子與聲音上限、低特效減半、關特效
import assert from 'node:assert/strict';
import { startServer, launch, sleep } from '/workspace/perf-voxel/lib.mjs';

const PORT = 3421;
const WEAPONS = ['dragon_sword', 'wooden_stick', 'demon_cannon'];
const S = await startServer(PORT);
const browser = await launch(1280, 720);
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errs = [], bad = [];
page.on('pageerror', e => errs.push(String(e)));
page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
page.on('response', r => { if (r.status() === 404) bad.push(r.url()); });
await page.goto('http://127.0.0.1:' + PORT + '/?debug=1');
await page.waitForSelector('#nick');
await page.fill('#nick', 'WeaponFeel');
await page.click('#guestBtn');
await sleep(1500);
await page.evaluate(() => window.__voxelTest.send({ type: 'select_stage', stage: 'plains', difficulty: 'normal' }));
await sleep(600);
await page.evaluate(() => window.__voxelTest.send({ type: 'debug_skip_launch' }));
await sleep(1600);
await page.evaluate(() => { window.__voxelTest.closeLobby(); try { window.__voxelTest.stageIntro.skip(); } catch {} });
await sleep(800);
await page.evaluate(() => {
  window.__voxelTest.send({ type: 'debug_grant_weapons', rarity: 'rare' });
  window.__voxelTest.send({ type: 'debug_weapon_state', weaponKey: 'dragon_sword', ascendTier: 5, nightmareCleared: true, equip: true, clearCd: true, matchWeaponExp: 160 });
});
await sleep(500);
const pos = await page.evaluate(() => ({ x: window.__voxelTest.me.pos.x, z: window.__voxelTest.me.pos.z }));
await page.evaluate((pos) => {
  window.__voxelTest.send({ type: 'debug_spawn_mob', kind: 'golem', wave: 3, hp: 5000000, x: pos.x + 2.1, z: pos.z, still: true });
  window.__voxelTest.send({ type: 'debug_spawn_mob', kind: 'golem', wave: 3, hp: 5000000, x: pos.x + 2.4, z: pos.z + 0.8, still: true });
  window.__voxelTest.send({ type: 'debug_spawn_mob', kind: 'golem', wave: 3, hp: 5000000, x: pos.x + 5.5, z: pos.z, still: true });
}, pos);
await sleep(400);
await page.evaluate(async () => { const f = window.__weaponFeel(); if (f && f.loading) await f.loading; });

const handled = await page.evaluate(() => ['dragon_sword', 'wooden_stick', 'demon_cannon', 'demon_bomb', 'sky_bow'].map(k => [k, window.__weaponFeel().handles(k)]));
assert.deepEqual(handled, [['dragon_sword', true], ['wooden_stick', true], ['demon_cannon', true], ['demon_bomb', false], ['sky_bow', false]]);
console.log('PASS - handles only the three template weapons', JSON.stringify(handled));

let seq = 700000;
for (const wk of WEAPONS) {
  const dup = await page.evaluate(({ wk, c1 }) => {
    const f = window.__weaponFeel();
    const id = window.__voxelTest.me.id;
    const s0 = f.stats();
    const m = { id, weaponKey: wk, source: 'attack', castId: c1, x: 0, y: 1, z: 0, dir: { x: 1, z: 0 }, range: 4.6, hits: [] };
    f.onCast(m, 'attack');
    f.onCast(m, 'attack');
    const s1 = f.stats();
    f.onHit({ wk, by: id, mobId: 11, source: 'attack', castId: c1, x: 1, y: 1, z: 0 });
    f.onHit({ wk, by: id, mobId: 12, source: 'attack', castId: c1, x: 1.4, y: 1, z: 0.3 });
    f.onHit({ wk, by: id, mobId: 11, source: 'attack', castId: c1, x: 1, y: 1, z: 0 });
    const s2 = f.stats();
    return {
      castSfx: s1.castSfx - s0.castSfx, castVfx: s1.castVfx - s0.castVfx, dupCast: s1.dupCast - s0.dupCast,
      hitSfx: s2.hitSfx - s1.hitSfx, merged: s2.mergedHitSfx - s1.mergedHitSfx, hitVfx: s2.hitVfx - s1.hitVfx,
    };
  }, { wk, c1: ++seq });
  assert.equal(dup.castSfx, 1, wk + ' same castId cast sound once');
  assert.equal(dup.castVfx, 1, wk + ' same castId cast vfx once');
  assert.equal(dup.dupCast, 1, wk + ' duplicate cast ignored');
  assert.equal(dup.hitSfx, 1, wk + ' same castId same tick hit sound merged');
  assert.equal(dup.merged, 2, wk + ' later hits merged');
  if (wk === 'demon_cannon') assert.equal(dup.hitVfx, 0, 'cannon per-mob hits do not spawn explosions');
  else assert.equal(dup.hitVfx, 2, wk + ' hit vfx once per target');
  console.log('PASS -', wk, 'castId dedup and hit merge', JSON.stringify(dup));
}

// 手砲：普攻砲彈與右鍵砲彈靠 source 分開；同一發重複的 impact 只爆一次
const imp = await page.evaluate(({ c2, c3 }) => {
  const f = window.__weaponFeel();
  const id = window.__voxelTest.me.id;
  const s0 = f.stats();
  f.onImpact({ kind: 'cannon', ownerId: id, source: 'attack', castId: c2, x: 5, z: 0, radius: 2.8, hits: [] });
  f.onImpact({ kind: 'cannon', ownerId: id, source: 'attack', castId: c2, x: 5, z: 0, radius: 2.8, hits: [] });
  const s1 = f.stats();
  for (let i = 0; i < 3; i++) f.onImpact({ kind: 'cannon', ownerId: id, source: 'right', castId: c3, x: 6 + i * 0.6, z: i * 0.5, radius: 3.2, hits: [] });
  const s2 = f.stats();
  f.onImpact({ kind: 'bomb', ownerId: id, source: 'attack', castId: c3 + 50, x: 1, z: 1 });
  const s3 = f.stats();
  return { attack: s1.hitVfx - s0.hitVfx, right: s2.hitVfx - s1.hitVfx, bomb: s3.hitVfx - s2.hitVfx };
}, { c2: ++seq, c3: ++seq });
assert.equal(imp.attack, 1, 'duplicate cannon impact ignored');
assert.equal(imp.right, 3, 'three right-click shells explode separately');
assert.equal(imp.bomb, 0, 'bomb impacts ignored');
console.log('PASS - cannon impact by source', JSON.stringify(imp));

async function measure(wk, level, kind) {
  await page.evaluate((level) => { window.__voxelTest.setVfx(level); window.__weaponFeel().clear(); }, level);
  await sleep(250);
  const before = await page.evaluate(() => window.__weaponFeel().vfxStats().spawned || 0);
  await page.evaluate(({ wk, kind, c }) => {
    const f = window.__weaponFeel();
    const id = window.__voxelTest.me.id;
    const hits = [{ id: 501, x: 1.2, y: 1, z: 0 }, { id: 502, x: 1.6, y: 1, z: 0.6 }, { id: 503, x: 0.8, y: 1, z: -0.5 }];
    const base = { id, weaponKey: wk, x: 0, y: 1, z: 0, dir: { x: 1, z: 0 }, range: 4.6, radius: 5.4, tx: 8, tz: 0, flight: 0.27, enhanced: true, hits };
    if (kind === 'attack') f.onCast({ ...base, source: 'attack', castId: c }, 'attack');
    else f.onCast({ ...base, source: kind, kind: kind === 'ultimate' ? 'ultimate' : 'right', castId: c }, kind);
    if (wk === 'demon_cannon' && kind === 'attack') f.onImpact({ kind: 'cannon', ownerId: id, source: 'attack', castId: c, x: 8, z: 0, radius: 2.8, hits });
    if (wk === 'demon_cannon' && kind === 'right') for (let i = 0; i < 3; i++) f.onImpact({ kind: 'cannon', ownerId: id, source: 'right', castId: c, x: 8, z: (i - 1) * 0.6, radius: 3.2, hits });
  }, { wk, kind, c: ++seq });
  let peak = 0, draws = 0;
  for (let i = 0; i < 30; i++) {
    const st = await page.evaluate(() => window.__weaponFeel().vfxStats());
    peak = Math.max(peak, st.alive || 0);
    draws = Math.max(draws, st.drawCalls || 0, st.peakDrawCalls || 0);
    await sleep(40);
  }
  await sleep(1500);
  const spawned = await page.evaluate((before) => (window.__weaponFeel().vfxStats().spawned || 0) - before, before);
  return { wk, level, kind, peak, draws, spawned };
}
const caps = { attack: 10, right: 18, ultimate: 30 };
const rows = [];
for (const wk of WEAPONS) for (const level of ['full', 'reduced', 'off']) for (const kind of ['attack', 'right', 'ultimate']) rows.push(await measure(wk, level, kind));
console.log('peaks', JSON.stringify(rows));
for (const r of rows.filter(r => r.level === 'full')) {
  assert.ok(r.spawned <= caps[r.kind], r.wk + ' ' + r.kind + ' spawned ' + r.spawned + ' > ' + caps[r.kind]);
  assert.ok(r.draws <= 12, 'draw calls ' + r.draws);
}
for (const wk of WEAPONS) for (const kind of ['attack', 'right', 'ultimate']) {
  const full = rows.find(r => r.wk === wk && r.level === 'full' && r.kind === kind);
  const red = rows.find(r => r.wk === wk && r.level === 'reduced' && r.kind === kind);
  const off = rows.find(r => r.wk === wk && r.level === 'off' && r.kind === kind);
  assert.ok(red.spawned <= Math.ceil(full.spawned * 0.6) + 1, wk + ' ' + kind + ' reduced not halved: ' + red.spawned + ' vs ' + full.spawned);
  assert.ok(off.spawned < full.spawned, wk + ' ' + kind + ' off should drop particles: ' + off.spawned + ' vs ' + full.spawned);
}
await page.evaluate(() => window.__voxelTest.setVfx('full'));

// 實際伺服器施放：每把普攻、右鍵、Q，確認新演出接手且 HUD 正確
const live = {};
for (const wk of WEAPONS) {
  await page.evaluate((wk) => window.__voxelTest.send({ type: 'debug_weapon_state', weaponKey: wk, ascendTier: 5, nightmareCleared: true, equip: true, clearCd: true }), wk);
  await sleep(300);
  const s0 = await page.evaluate(() => window.__weaponFeel().stats());
  for (const kind of ['attack', 'attack', 'right', 'ultimate']) {
    await page.evaluate(({ kind }) => {
      const dir = { x: 1, y: 0, z: 0 };
      const aim = { x: window.__voxelTest.me.pos.x + 5, y: 0, z: window.__voxelTest.me.pos.z };
      window.__voxelTest.send({ type: kind === 'attack' ? 'weapon_attack' : kind === 'right' ? 'weapon_right_skill' : 'weapon_ultimate', dir, charge: 0, aim });
    }, { kind });
    await sleep(kind === 'attack' ? 800 : 1400);
  }
  const s1 = await page.evaluate(() => ({ st: window.__weaponFeel().stats(), hud: document.getElementById('swordFeelHud')?.className, hudText: document.getElementById('swordFeelHud')?.innerText, charge: getComputedStyle(document.getElementById('sfCharge')).display, proj: null }));
  live[wk] = { castSfx: s1.st.castSfx - s0.castSfx, hitSfx: s1.st.hitSfx - s0.hitSfx, hitVfx: s1.st.hitVfx - s0.hitVfx, hud: s1.hud, hudText: s1.hudText, chargeDisplay: s1.charge };
  assert.ok(live[wk].castSfx >= 4, wk + ' real casts played new sounds ' + live[wk].castSfx);
  assert.ok(String(s1.hud).includes('on'), wk + ' HUD visible');
  if (wk === 'dragon_sword') assert.notEqual(s1.charge, 'none', 'sword shows charge');
  else assert.equal(s1.charge, 'none', wk + ' hides charge');
}
const st = await page.evaluate(() => window.__weaponFeel().stats());
assert.ok(st.peakWeaponVoices <= 12, 'weapon voices ' + st.peakWeaponVoices);
console.log('live', JSON.stringify(live), JSON.stringify({ peakParticles: st.peakParticles, peakDraws: st.peakDraws, voices: st.peakWeaponVoices }));

// 其他武器照舊：炸彈仍走舊投射物
const other = await page.evaluate(() => window.__weaponFeel().handles('demon_bomb'));
assert.equal(other, false);

assert.equal(errs.length, 0, 'console errors: ' + errs.join(' | '));
assert.equal(bad.length, 0, '404: ' + bad.join(' | '));
console.log('PASS - headless console errors 0, 404 0');
console.log('ALL WEAPON FEEL TESTS PASS');
await browser.close();
S.srv.kill();
