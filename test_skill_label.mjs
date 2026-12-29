// 技能名稱提示：連放多次只留一個，淡出後歸零；所有武器共用同一條路徑
import assert from 'node:assert/strict';
import { startServer, launch, sleep } from '/workspace/perf-voxel/lib.mjs';
import { WEAPON_KEYS } from './shared/plant-cores.js';

const PORT = 3431;
const S = await startServer(PORT);
const browser = await launch(960, 540);
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errs = [];
  page.on('pageerror', e => errs.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('response', r => { if (r.status() === 404) errs.push('404 ' + r.url()); });
  await page.addInitScript(() => { window.__skillEvents = []; const O = WebSocket; window.WebSocket = class extends O { constructor(...a) { super(...a); this.addEventListener('message', ev => { try { const m = JSON.parse(ev.data); if (m.type === 'weapon_skill_fx') window.__skillEvents.push(m); } catch {} }); } }; });
  await page.route(/\/game\.js(\?|$)/, async route => {
    const res = await route.fetch();
    await route.fulfill({ response: res, body: (await res.text()) + '\n;window.__label={skill:handleWeaponSkillFx,stop:()=>{hitstopLeft=0.07},state:()=>({dom:[...document.querySelectorAll(".skillNameLabel")].map(e=>({text:e.textContent,op:Number(getComputedStyle(e).opacity),font:parseFloat(getComputedStyle(e).fontSize),pe:getComputedStyle(e).pointerEvents})),sprites:floaters.filter(f=>!f.dmg&&f.crit).length,sceneSprites:scene.children.filter(o=>o.isSprite&&o.material&&o.material.userData&&o.material.userData.sharedMap&&!damageSprite(o)).length,elapsed})};function damageSprite(o){const f=floaters.find(q=>q.sp===o);return !!(f&&f.dmg);}\n' });
  });
  await page.goto('http://127.0.0.1:' + PORT + '/?debug=1');
  await page.waitForSelector('#nick'); await page.fill('#nick', 'SkillLabel'); await page.click('#guestBtn');
  await sleep(1500);
  await page.evaluate(() => __voxelTest.send({ type: 'select_stage', stage: 'plains', difficulty: 'normal' }));
  await sleep(700);
  await page.evaluate(() => __voxelTest.send({ type: 'debug_skip_launch' }));
  await sleep(2500);
  await page.evaluate(() => { __voxelTest.closeLobby(); try { __voxelTest.stageIntro.skip(); } catch {} });
  await sleep(1000);

  let seq = 100000;
  for (const wk of WEAPON_KEYS) {
    const observed = await page.evaluate((wk) => {
      const t = __voxelTest, p = t.me.pos, counts = [];
      for (let i = 0; i < 10; i++) {
        window.__labelSeq = (window.__labelSeq || 200000) + 1;
        __label.skill({ id: t.me.id, weaponKey: wk, kind: i % 2 ? 'ultimate' : 'right', skillName: wk + '-' + i, x: p.x, y: p.y, z: p.z, tx: p.x + 4, tz: p.z, castId: window.__labelSeq });
        counts.push(__label.state().dom.length);
      }
      __label.stop();
      return { counts, state: __label.state() };
    }, wk);
    assert.ok(observed.counts.every(n => n === 1), wk + ' at most one label: ' + observed.counts);
    assert.equal(observed.state.dom[0].text, wk + '-9', wk + ' newest label replaces old');
    assert.ok(observed.state.dom[0].font <= 14, 'small label');
    assert.equal(observed.state.dom[0].pe, 'none');
    assert.equal(observed.state.sceneSprites, 0, wk + ' no 3D skill name sprites');
    await sleep(650);
    const mid = await page.evaluate(() => { __label.stop(); return __label.state(); });
    for (const d of mid.dom) assert.ok(d.op < 1, wk + ' fading, opacity ' + d.op);
    await sleep(550);
    const end = await page.evaluate(() => __label.state());
    assert.equal(end.dom.length, 0, wk + ' labels return to zero');
    assert.equal(end.sceneSprites, 0, wk + ' no leftover sprites');
    console.log('PASS -', wk, '10 casts -> max 1 -> fade -> 0');
  }

  // 實際伺服器施放：劍右鍵與 Q
  for (const kind of ['right', 'ultimate', 'right', 'ultimate']) {
    await page.evaluate((kind) => {
      __voxelTest.send({ type: 'debug_grant_weapons', rarity: 'rare' });
      __voxelTest.send({ type: 'debug_weapon_state', weaponKey: 'dragon_sword', ascendTier: 5, nightmareCleared: true, equip: true, clearCd: true });
      __voxelTest.send({ type: kind === 'right' ? 'weapon_right_skill' : 'weapon_ultimate', dir: { x: 1, y: 0, z: 0 }, aim: { x: 6, y: 0, z: 4 } });
    }, kind);
    await sleep(200);
    const st = await page.evaluate(() => __label.state());
    assert.ok(st.dom.length <= 1, 'real cast at most one');
    console.log('real', kind, JSON.stringify(st.dom));
  }
  const events = await page.evaluate(() => window.__skillEvents.length);
  assert.ok(events >= 2, 'received real skill events: ' + events);
  await sleep(2500);
  const final = await page.evaluate(() => __label.state());
  assert.equal(final.dom.length, 0, 'final labels return to zero');
  assert.deepEqual(errs, []);
  console.log('ALL SKILL LABEL TESTS PASS');
} finally {
  await browser.close();
  S.srv.kill();
}
