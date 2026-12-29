// 劍的武器演出：同一 castId 只播一次施放、命中合併、粒子與聲音上限、低特效減半
import assert from 'node:assert/strict';
import { startServer, launch, sleep } from '/workspace/perf-voxel/lib.mjs';

const PORT = 3420;
const S = await startServer(PORT);
const browser = await launch(1280, 720);
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errs = [], bad = [];
page.on('pageerror', e => errs.push(String(e)));
page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
page.on('response', r => { if (r.status() === 404) bad.push(r.url()); });
await page.goto('http://127.0.0.1:' + PORT + '/?debug=1');
await page.waitForSelector('#nick');
await page.fill('#nick', 'SwordFeel');
await page.click('#guestBtn');
await sleep(1500);
await page.evaluate(() => window.__voxelTest.send({ type: 'select_stage', stage: 'plains', difficulty: 'normal' }));
await sleep(600);
await page.evaluate(() => window.__voxelTest.send({ type: 'debug_skip_launch' }));
await sleep(1600);
await page.evaluate(() => {
  window.__voxelTest.send({ type: 'debug_grant_weapons', rarity: 'rare' });
  window.__voxelTest.send({ type: 'debug_weapon_state', weaponKey: 'dragon_sword', ascendTier: 5, nightmareCleared: true, equip: true, clearCd: true, matchWeaponExp: 160 });
});
await sleep(500);
const pos = await page.evaluate(() => ({ x: window.__voxelTest.me.pos.x, z: window.__voxelTest.me.pos.z }));
await page.evaluate((pos) => {
  window.__voxelTest.send({ type: 'debug_spawn_mob', kind: 'golem', wave: 3, hp: 5000000, x: pos.x + 2.1, z: pos.z, still: true });
  window.__voxelTest.send({ type: 'debug_spawn_mob', kind: 'golem', wave: 3, hp: 5000000, x: pos.x + 2.4, z: pos.z + 0.8, still: true });
}, pos);
await sleep(400);
await page.evaluate(async () => { const f = window.__weaponFeel(); if (f && f.loading) await f.loading; });

const dup = await page.evaluate(() => {
  const f = window.__weaponFeel();
  const id = window.__voxelTest.me.id;
  const s0 = f.stats();
  const m = { id, weaponKey: 'dragon_sword', source: 'attack', castId: 91001, x: 0, y: 1, z: 0, dir: { x: 1, z: 0 }, range: 4.6, hits: [] };
  f.onCast(m, 'attack');
  f.onCast(m, 'attack');
  const s1 = f.stats();
  f.onHit({ wk: 'dragon_sword', by: id, mobId: 11, source: 'attack', castId: 91001, x: 1, y: 1, z: 0 });
  f.onHit({ wk: 'dragon_sword', by: id, mobId: 12, source: 'attack', castId: 91001, x: 1.4, y: 1, z: 0.3 });
  f.onHit({ wk: 'dragon_sword', by: id, mobId: 11, source: 'attack', castId: 91001, x: 1, y: 1, z: 0 });
  const s2 = f.stats();
  return {
    castSfx: s1.castSfx - s0.castSfx,
    castVfx: s1.castVfx - s0.castVfx,
    dupCast: s1.dupCast - s0.dupCast,
    hitSfx: s2.hitSfx - s1.hitSfx,
    merged: s2.mergedHitSfx - s1.mergedHitSfx,
    hitVfx: s2.hitVfx - s1.hitVfx,
  };
});
assert.equal(dup.castSfx, 1, 'same castId cast sound once');
assert.equal(dup.castVfx, 1, 'same castId cast vfx once');
assert.equal(dup.dupCast, 1, 'duplicate cast ignored');
assert.equal(dup.hitSfx, 1, 'same castId same tick hit sound merged');
assert.equal(dup.merged, 2, 'later hits of same cast merged');
assert.equal(dup.hitVfx, 2, 'hit vfx once per target');
console.log('PASS - same castId plays cast once and merges hits', JSON.stringify(dup));

async function clearCd() {
  await page.evaluate(() => window.__voxelTest.send({ type: 'debug_weapon_state', weaponKey: 'dragon_sword', ascendTier: 5, nightmareCleared: true, equip: true, clearCd: true }));
}
async function fire(kind) {
  await clearCd();
  await page.evaluate((kind) => {
    const dir = { x: 1, y: 0, z: 0 };
    const aim = { x: 6, y: 0, z: 4 };
    if (kind === 'attack') window.__voxelTest.send({ type: 'weapon_attack', dir, charge: 0, aim });
    if (kind === 'right') window.__voxelTest.send({ type: 'weapon_right_skill', dir, aim });
    if (kind === 'ultimate') window.__voxelTest.send({ type: 'weapon_ultimate', dir, aim });
  }, kind);
}
async function measure(level, kind) {
  await page.evaluate((level) => { window.__voxelTest.setVfx(level); window.__weaponFeel().clear(); }, level);
  await sleep(250);
  const before = await page.evaluate(() => window.__weaponFeel().vfxStats().spawned || 0);
  await page.evaluate((kind) => {
    const f = window.__weaponFeel();
    const id = window.__voxelTest.me.id;
    const hits = [{ id: 501, x: 1.2, y: 1, z: 0 }, { id: 502, x: 1.6, y: 1, z: 0.6 }, { id: 503, x: 0.8, y: 1, z: -0.5 }];
    const base = { id, weaponKey: 'dragon_sword', x: 0, y: 1, z: 0, dir: { x: 1, z: 0 }, range: 4.6, radius: 5.4, tx: 8, tz: 0, enhanced: true, hits };
    if (kind === 'attack') f.onCast({ ...base, source: 'attack', castId: 92000 + Math.floor(Math.random()*100000) }, 'attack');
    else f.onCast({ ...base, source: kind, kind: kind === 'ultimate' ? 'ultimate' : 'right', castId: 93000 + Math.floor(Math.random()*100000) }, kind);
  }, kind);
  let peak = 0, draws = 0;
  for (let i = 0; i < 16; i++) {
    const st = await page.evaluate(() => window.__weaponFeel().vfxStats());
    peak = Math.max(peak, st.alive || 0);
    draws = Math.max(draws, st.drawCalls || 0, st.peakDrawCalls || 0);
    await sleep(40);
  }
  await sleep(1200);
  const spawned = await page.evaluate((before) => (window.__weaponFeel().vfxStats().spawned || 0) - before, before);
  const lvl = await page.evaluate(() => window.__weaponFeel().vfxStats().level);
  return { level, kind, peak, draws, spawned, lvl };
}
const caps = { attack: 10, right: 18, ultimate: 30 };
const rows = [];
for (const level of ['full', 'reduced', 'off']) {
  for (const kind of ['attack', 'right', 'ultimate']) rows.push(await measure(level, kind));
}
console.log('peaks', JSON.stringify(rows));
for (const r of rows.filter(r => r.level === 'full')) {
  assert.ok(r.spawned <= caps[r.kind], r.kind + ' spawned ' + r.spawned + ' > ' + caps[r.kind]);
  assert.ok(r.draws <= 12, 'draw calls ' + r.draws);
}
for (const kind of ['attack', 'right', 'ultimate']) {
  const full = rows.find(r => r.level === 'full' && r.kind === kind);
  const red = rows.find(r => r.level === 'reduced' && r.kind === kind);
  assert.ok(red.spawned <= Math.ceil(full.spawned * 0.6) + 1, kind + ' reduced not halved: ' + red.spawned + ' vs ' + full.spawned);
}
const voices = await page.evaluate(() => window.__weaponFeel().stats().peakWeaponVoices);
assert.ok(voices <= 12, 'weapon voices ' + voices);
console.log('PASS - particle caps, draw calls, reduced halves, weapon voices', voices);

await page.evaluate(() => window.__voxelTest.setVfx('full'));
const geos = [];
for (let i = 1; i <= 20; i++) {
  await fire('attack'); await sleep(750);
  if (i % 3 === 0) { await fire('right'); await sleep(400); }
  if (i % 4 === 0) { await fire('ultimate'); await sleep(400); }
  if ([1, 5, 10, 15, 20].includes(i)) {
    geos.push(await page.evaluate((i) => ({ i, ...window.__swordGeo() }), i));
  }
}
const geoRead = await page.evaluate(() => {
  // renderer is module scoped; read from canvas via debug if exposed
  return window.__swordGeo || null;
});
console.log('geo markers', JSON.stringify(geos), geoRead);

const live = await page.evaluate(() => window.__weaponFeel().stats());
console.log('live', JSON.stringify({ castSfx: live.castSfx, hitSfx: live.hitSfx, hitVfx: live.hitVfx, merged: live.mergedHitSfx, peakParticles: live.peakParticles, peakDraws: live.peakDraws, voices: live.peakWeaponVoices }));
assert.ok(live.hitSfx > 0, 'real hits should play sword hit sounds');
assert.equal(errs.length, 0, 'console errors: ' + errs.join(' | '));
assert.equal(bad.length, 0, '404: ' + bad.join(' | '));
console.log('PASS - headless console errors 0, 404 0');
console.log('ALL SWORD FEEL TESTS PASS');
await browser.close();
S.srv.kill();
