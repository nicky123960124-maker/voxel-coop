// T4.2：隔離伺服器實際施放 → 瀏覽器記錄發射音、命中音與每次命中停頓。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { startServer, launch, sleep } from '/workspace/perf-voxel/lib.mjs';

const PORT = 3443;
const failures = [];
function check(name, fn) {
  try { fn(); console.log('PASS -', name); }
  catch (e) { failures.push(name); console.log('FAIL -', name, e.stack || e.message); }
}

// 取出伺服器原有合併函式，驗證同 tick 混合同一隻怪的直接命中與持續傷害。
function serverMerge(hits) {
  const src = fs.readFileSync(new URL('./server.js', import.meta.url), 'utf8').replaceAll(String.fromCharCode(13), '');
  const a = src.indexOf('const DOT_HIT_FX =');
  const b = src.indexOf('function emitTowerShot(');
  assert.ok(a >= 0 && b > a);
  const ctx = { inTick: true, tickHits: new Map(), broadcast() {} };
  vm.createContext(ctx);
  vm.runInContext(src.slice(a, b), ctx);
  for (const h of hits) ctx.emitHit({ mobId: 1, dmg: 1, hp: 100, ...h });
  return [...ctx.tickHits.values()].map(h => ({ ...h }));
}

const S = await startServer(PORT);
let browser;
const report = {};
try {
  browser = await launch(960, 540);
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errs = [];
  page.on('pageerror', e => errs.push(String(e)));
  await page.route(url => url.pathname === '/game.js', async route => {
    const res = await route.fetch();
    let body = await res.text();
    body = body.replace('function handleHit(m) {', 'function handleHitOriginalT42(m) {');
    const assign = 'if (stop > 0 && !isDotOnlyHit(m)) hitstopLeft = Math.max(hitstopLeft, Math.min(0.07, stop));';
    const crit = 'if (!isDotOnlyHit(m)) triggerHitstop(0.03);';
    assert.ok(body.includes(assign));
    assert.ok(body.includes(crit));
    body = body.replace(assign, 'if (stop > 0 && !isDotOnlyHit(m)) { hitstopLeft = Math.max(hitstopLeft, Math.min(0.07, stop)); if (window.__t42) window.__t42.triggered = true; }');
    body = body.replace(crit, 'if (!isDotOnlyHit(m)) { triggerHitstop(0.03); if (window.__t42) window.__t42.triggered = true; }');
    const hook = [
      'window.__t42 = { hits: [], sounds: [], impacts: [], triggered: false };',
      'function handleHit(m) { const t=window.__t42; t.triggered=false; handleHitOriginalT42(m);',
      't.hits.push({time:performance.now(),fx:m.fx,dot:m.dot,wk:m.wk,by:m.by,dmg:m.dmg,triggered:t.triggered}); }',
      '(() => { const am=audioManager, play=am.play; am.play=function(name,opts){',
      'const before=am.info().history; const r=play.call(this,name,opts); const h=am.info().history;',
      'window.__t42.sounds.push({name,gain:opts&&opts.gain,time:performance.now()}); return r; };',
      'const f=()=>window.__weaponFeel && window.__weaponFeel();',
      'window.__t42api={send,handleHit,audio:am,',
      'state:()=>({phase:hub.phase,me:me.id,pos:[me.pos.x,me.pos.y,me.pos.z]}),',
      'stop:()=>hitstopLeft,resetStop:()=>{hitstopLeft=0;},',
      'clear:()=>{window.__t42.hits=[];window.__t42.sounds=[];},',
      'close(){try{closeLobbyToGame();}catch{}try{stageIntro.skip();}catch{}},',
      'small(){renderer.setPixelRatio(0.35);}};',
      '})();'
    ].join(String.fromCharCode(10));
    await route.fulfill({ response: res, body: body + String.fromCharCode(10) + hook });
  });

  await page.goto('http://127.0.0.1:' + PORT + '/?debug=1');
  await page.waitForSelector('#nick'); await page.fill('#nick', 'T42'); await page.click('#guestBtn');
  await page.waitForFunction(() => window.__t42api && __t42api.state().me);
  await page.evaluate(async () => {
    await __t42api.audio.preloadAll();
    __t42api.send({ type:'select_stage', stage:'plains', difficulty:'normal' });
  });
  await sleep(700);
  await page.evaluate(() => __t42api.send({ type:'debug_skip_launch' }));
  await page.waitForFunction(() => __t42api.state().phase === 'combat', null, { timeout:30000 });
  await sleep(1800);
  await page.evaluate(() => { __t42api.close(); __t42api.small(); __voxelTest.setVfx('full'); });
  await page.waitForFunction(() => !!window.__weaponFeel && !!__weaponFeel());
  await page.evaluate(() => __weaponFeel().loading);

  async function cast(move, wait) {
    await page.evaluate(() => {
      const t=__t42api, p=t.state().pos;
      t.send({type:'debug_set_wave',wave:3,clearMobs:true});
      t.send({type:'debug_grant_weapons',rarity:'rare'});
      t.send({type:'debug_weapon_state',weaponKey:'demon_cannon',ascendTier:5,nightmareCleared:true,equip:true,clearCd:true});
      for(let i=0;i<3;i++) t.send({type:'debug_spawn_mob',kind:'slime',wave:3,hp:5000000,x:p[0]+5,z:p[2]+(i-1)*0.7,still:true});
    });
    await sleep(1000);
    await page.evaluate(move => {
      const t=__t42api,p=t.state().pos; t.clear();
      window.__historyStart=t.audio.info().history.length;
      t.send({type:move==='right'?'weapon_right_skill':'weapon_ultimate',dir:{x:1,y:0,z:0},aim:{x:p[0]+6,y:p[1],z:p[2]}});
    },move);
    await sleep(wait);
    return await page.evaluate(() => ({
      me:__t42api.state().me, hits:__t42.hits.slice(), sounds:__t42.sounds.slice(),
      history:__t42api.audio.info().history.filter(h=>/^cannon_/.test(h.name))
    }));
  }

  for (const [move,wait] of [['right',4500],['ultimate',7000]]) {
    const r=await cast(move,wait);
    report[move]={hits:r.hits,sounds:r.sounds.filter(s=>/^cannon_/.test(s.name))};
    console.log(move,JSON.stringify({
      sounds:report[move].sounds,
      hits:r.hits.map(h=>[h.fx,h.dot,h.triggered])
    }));
    if(move==='right') check('實際右鍵：第 1、2、3 發都有發射音，後兩發降低 3dB',()=>{
      const firing=r.sounds.filter(s=>/^cannon_(skill_cast|attack)_/.test(s.name));
      assert.equal(firing.length,3,JSON.stringify(firing));
      assert.match(firing[0].name,/^cannon_skill_cast_/);
      for(let i=1;i<3;i++){
        assert.match(firing[i].name,/^cannon_attack_/);
        assert.ok(Math.abs(20*Math.log10(firing[i].gain)+3)<0.001);
        assert.ok(firing[i].time-firing[i-1].time>=130);
        const actual=r.history.filter(h=>h.name===firing[i].name && h.time===Math.round(firing[i].time) && h.action==='play');
        assert.ok(actual.length>0,'audio actually played '+JSON.stringify({firing:firing[i],history:r.history}));
        assert.ok(Math.abs(actual[0].volume-0.42*Math.pow(10,-3/20))<1e-8);
      }
    });
    check('實際 '+move+'：火海與燃燒不停頓，直接命中仍停頓',()=>{
      const dots=r.hits.filter(h=>h.by===r.me && (h.dot===true || ['burn','weapon_bomb_fire'].includes(h.fx) && h.dot!==false));
      const direct=r.hits.filter(h=>h.by===r.me && h.dot!==true && !(['burn','weapon_bomb_fire'].includes(h.fx)&&h.dot!==false));
      assert.ok(dots.some(h=>h.fx==='weapon_bomb_fire'),'fire ticks');
      assert.ok(dots.some(h=>h.fx==='burn'),'burn ticks');
      for(const h of dots) assert.equal(h.triggered,false,JSON.stringify(h));
      assert.ok(direct.some(h=>h.triggered),'direct hitstop');
      console.log(move,'DoT',dots.length,'DoT stops',dots.filter(h=>h.triggered).length,'direct stops',direct.filter(h=>h.triggered).length);
    });
  }
  await page.evaluate(()=>{__t42api.send({type:'debug_clear_trash'});});
  await sleep(1200);

  const controlled=await page.evaluate(async()=>{
    const mod=await import('/weapon-feel.js?v=20261230l');
    const sounds=[];
    const id=__t42api.state().me;
    const f=mod.createWeaponFeel({
      THREE:__voxelTest.THREE || {},scene:{},audioManager:{play(name,opts){sounds.push({name,gain:opts?.gain,time:performance.now()});}},
      getLevel:()=> 'off',getLocalId:()=>id
    });
    try{await f.loading;}catch{}
    const out={};
    const take=()=>sounds.splice(0);
    const start=performance.now();
    const m={id,weaponKey:'demon_cannon',source:'right',castId:810001,shots:3,x:0,y:1,z:0,dir:{x:1,z:0},range:12,hits:[]};
    f.onCast(m,'right'); f.onCast(m,'right');
    await new Promise(r=>setTimeout(r,650));
    out.firing=take().map(s=>({...s,time:s.time-start}));
    f.onCast({...m,castId:810002},'attack');
    f.onCast({...m,castId:810003},'ultimate');
    f.onCast({...m,weaponKey:'dragon_sword',castId:810004},'right');
    await new Promise(r=>setTimeout(r,450));
    out.otherCasts=take().map(s=>s.name);

    const original=performance.now;
    let clock=100000;
    performance.now=()=>clock;
    try{
      let n=0;
      const impact=(t,castId=820001,hits=true)=>{
        clock=100000+t;n++;
        return f.onImpact({kind:'cannon',ownerId:id,source:'right',castId,x:n,z:0,radius:3,hits:hits?[{id:1,x:n,z:0},{id:2,x:n,z:0}]:[]});
      };
      impact(0,820000,false); impact(1);
      impact(4,820001); impact(81); // 第 3 發與首個命中音相距 80ms
      out.close=take().map(s=>s.name);
      impact(82); out.after=take().map(s=>s.name);
      impact(83,820002); out.otherCast=take().map(s=>s.name);
      impact(500,820003); impact(640,820003); impact(780,820003);
      out.spaced=take().map(s=>s.name);
      out.stats=f.stats();
    }finally{performance.now=original;}
    f.clear();
    return out;
  });
  report.controlled=controlled;
  console.log('controlled',JSON.stringify(controlled));
  check('重複施放事件不重複播音；三發間隔 140ms',()=>{
    assert.equal(controlled.firing.length,3);
    assert.match(controlled.firing[0].name,/^cannon_skill_cast_/);
    for(let i=1;i<3;i++){
      assert.match(controlled.firing[i].name,/^cannon_attack_/);
      assert.ok(Math.abs(20*Math.log10(controlled.firing[i].gain)+3)<1e-8);
      assert.ok(controlled.firing[i].time-controlled.firing[i-1].time>=130);
    }
    assert.equal(controlled.otherCasts.length,3);
  });
  check('右鍵命中音 80ms 內合併，超過 80ms 分開播放',()=>{
    assert.equal(controlled.close.length,1);
    assert.equal(controlled.after.length,1);
    assert.equal(controlled.otherCast.length,1);
    assert.equal(controlled.spaced.length,3);
    for(const n of [...controlled.close,...controlled.after,...controlled.spaced]) assert.match(n,/^cannon_skill_hit_/);
    assert.equal(controlled.stats.mergedHitSfx,2);
  });

  const merged=[
    serverMerge([{fx:'burn',dot:true,wk:'demon_cannon',wt:0},{fx:'weapon_cannon_r',wk:'demon_cannon',wt:1}]),
    serverMerge([{fx:'weapon_cannon_r',wk:'demon_cannon',wt:1},{fx:'burn',dot:true,wk:'demon_cannon',wt:0}]),
    serverMerge([{fx:'burn',dot:true,wk:'demon_cannon',wt:0},{fx:'weapon_bomb_fire',dot:true,wk:'demon_cannon',wt:0}])
  ].map(a=>a[0]);
  const dots=await page.evaluate(merged=>{
    const t=__t42api,p=t.state().pos,id=t.state().me;
    const base={mobId:-999,by:id,dmg:1,crit:false,x:p[0],y:p[1],z:p[2]};
    const run=(h,preserve=false)=>{
      t.resetStop();
      if(preserve)t.handleHit({...base,fx:'weapon_cannon_r',wk:'demon_cannon',wt:1});
      t.clear();t.handleHit({...base,...h});
      return {stop:t.stop(),triggered:t.triggered||__t42.hits.some(x=>x.triggered)};
    };
    const cases=[];
    for(const fx of ['weapon_bomb_fire','burn','bleed','acid','poison']){
      for(const wk of [undefined,'demon_cannon','demon_bomb','wooden_stick','dragon_sword']){
        for(const crit of [false,true]){
          for(const dot of [undefined,true]){
            cases.push({fx,wk,crit,dot,...run({fx,wk,wt:0,crit,dot})});
          }
        }
      }
      cases.push({fx,shield:true,...run({fx:'shield',dot:true,wk:'demon_cannon',wt:0})});
    }
    const direct=[
      run({fx:'weapon_cannon',wk:'demon_cannon',wt:0}),
      run({fx:'weapon_cannon_r',wk:'demon_cannon',wt:1}),
      run({fx:null,crit:true})
    ];
    const mixed=merged.map(h=>run({...h,mobId:-999,by:id,x:p[0],y:p[1],z:p[2]}));
    const preserved=run({fx:'burn',dot:true,wk:'demon_cannon',wt:0},true);
    return {cases,direct,mixed,preserved};
  },merged);
  report.dots=dots;
  check('各武器持續傷害、暴擊持續傷害及護盾吸收均不停頓',()=>{
    for(const c of dots.cases){assert.equal(c.stop,0,JSON.stringify(c));assert.equal(c.triggered,false,JSON.stringify(c));}
    console.log('DoT cases',dots.cases.length,'max stop',Math.max(...dots.cases.map(c=>c.stop)));
  });
  check('直接命中與混合命中保留停頓，持續傷害不清除已有停頓',()=>{
    assert.deepEqual(dots.direct.map(d=>d.stop),[0.012,0.03,0.03]);
    assert.deepEqual(dots.mixed.map(d=>d.stop),[0.03,0.03,0]);
    assert.equal(dots.preserved.stop,0.03);
    console.log('controls',JSON.stringify({direct:dots.direct,mixed:dots.mixed,preserved:dots.preserved}));
  });
  check('瀏覽器沒有頁面錯誤',()=>assert.deepEqual(errs,[]));
} finally {
  if(process.env.T42_OUT) fs.writeFileSync(process.env.T42_OUT+'/test_t42.json',JSON.stringify(report,null,2));
  if(browser) await browser.close();
  S.srv.kill();
}
assert.deepEqual(failures,[]);
console.log('ALL T42 WEAPON FEEDBACK TESTS PASS');
