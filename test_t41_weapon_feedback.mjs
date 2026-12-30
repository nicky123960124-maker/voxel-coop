// T4.1：實際伺服器施放 → 瀏覽器接收，驗證命中標記、聲音、停頓、技能名稱與手砲 Q。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { startServer, launch, sleep } from '/workspace/perf-voxel/lib.mjs';

const PORT = 3441;
const S = await startServer(PORT);
const browser = await launch(960, 540);
const report = { cases: {}, q: null };
try {
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errs = [];
  page.on('pageerror', e => errs.push(String(e)));
  page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  page.on('response', r => { if (r.status() === 404) errs.push('404 ' + r.url()); });
  await page.addInitScript(() => {
    window.__ev = []; window.__zones = [];
    const O = WebSocket;
    window.WebSocket = class extends O {
      constructor(...a) {
        super(...a);
        this.addEventListener('message', ev => {
          try {
            const m = JSON.parse(ev.data);
            if (['hit','tick_fx','weapon_impact','weapon_skill_fx','weapon_fx','weapon_skill_err'].includes(m.type)) { m.clientTime=performance.now(); window.__ev.push(m); }
            if (Array.isArray(m.weaponFireZones)) window.__zones.push(...m.weaponFireZones);
          } catch {}
        });
      }
    };
  });
  await page.route((url) => url.pathname === '/game.js', async route => {
    const res = await route.fetch();
    const hook = [
      'window.__t41 = (() => {',
      'const L = window.__t41log = { legacy: [], recorded: [], stops: [], labels: [], shells: [], trace: false };',
      'const oldPlay = audio.playSfx;',
      'audio.playSfx = function(name) { L.legacy.push(name); return oldPlay.apply(this, arguments); };',
      'const amPlay = audioManager.play;',
      'audioManager.play = function(name) { L.recorded.push(name); return amPlay.apply(this, arguments); };',
      'const starts = new WeakMap();',
      'new MutationObserver(ms => { for (const m of ms) {',
      'for (const n of m.addedNodes) if (n.classList && n.classList.contains("skillNameLabel")) { const x = {text:n.textContent,start:performance.now(),life:null}; starts.set(n,x); L.labels.push(x); }',
      'for (const n of m.removedNodes) if (starts.has(n)) { const x=starts.get(n); x.life=Math.round(performance.now()-x.start); }',
      '}}).observe(document.body,{childList:true});',
      'const render = renderer.render.bind(renderer);',
      'renderer.render = function(s,c) { const result=render(s,c);',
      'if (s===scene && L.trace) { const sh=scene.getObjectByName("wpvfx_shells");',
      'if(sh && sh.visible) { const mat=new THREE.Matrix4(); for(let i=0;i<sh.count;i++){sh.getMatrixAt(i,mat); const p=new THREE.Vector3().setFromMatrixPosition(mat); const q=p.clone().project(c); L.shells.push({p:p.toArray(),ndc:q.toArray(),opacity:sh.geometry.getAttribute("iOpacity")?.getX(i)});}}}',
      'return result; };',
      'return {L,send,handleHit,floor:FLOOR_Y,heightAt,',
      'state:()=>({phase:hub.phase,me:me.id,pos:[me.pos.x,me.pos.y,me.pos.z]}),',
      'arm(){L.legacy=[];L.recorded=[];L.stops=[];L.labels=[];L.shells=[];window.__ev=[];window.__zones=[];hitstopLeft=0;},',
      'zones:()=>[...weaponFireZoneViews.values()].map(g=>({name:g.name,x:g.position.x,z:g.position.z,radius:g.children[0]?g.children[0].scale.x:null})),',
      'close(){try{closeLobbyToGame();}catch{}try{stageIntro.skip();}catch{}},',
      'small(){renderer.setPixelRatio(0.35);}};',
      '})();'
    ].join(String.fromCharCode(10));
    let body = await res.text();
    // 記錄每次命中實際觸發的停頓。
    for (const arg of ['m', 'old']) body = body.replaceAll('applyWeaponHitImpact(' + arg + ');', '(applyWeaponHitImpact(' + arg + '), window.__t41log && window.__t41log.stops.push(hitstopLeft));');
    await route.fulfill({ response: res, body: body + String.fromCharCode(10) + hook });
  });

  await page.goto('http://127.0.0.1:' + PORT + '/?debug=1');
  await page.waitForSelector('#nick'); await page.fill('#nick','T41'); await page.click('#guestBtn');
  await page.waitForFunction(() => window.__t41 && __t41.state().me);
  await page.evaluate(() => __t41.send({type:'select_stage',stage:'plains',difficulty:'normal'}));
  await sleep(700);
  await page.evaluate(() => __t41.send({type:'debug_skip_launch'}));
  await page.waitForFunction(() => __t41.state().phase === 'combat', null, {timeout:30000});
  await sleep(1800);
  await page.evaluate(() => {
    __t41.close(); __t41.small(); __voxelTest.setVfx('full');
    __t41.send({type:'debug_set_wave',wave:3,clearMobs:true});
    __t41.send({type:'debug_grant_weapons',rarity:'rare'});
  });
  await sleep(800);
  await page.waitForFunction(() => !!window.__weaponFeel && !!__weaponFeel());
  await page.evaluate(() => __weaponFeel().loading);

  async function cast(wk, move, wait) {
    await page.evaluate((wk) => {
      const t=__t41,p=t.state().pos;
      t.send({type:'debug_clear_trash'});
      t.send({type:'debug_weapon_state',weaponKey:wk,ascendTier:5,nightmareCleared:true,equip:true,clearCd:true});
      const dist=wk==='demon_cannon'?6:2.5;
      for(let i=0;i<3;i++) t.send({type:'debug_spawn_mob',kind:'slime',wave:3,hp:5000000,x:p[0]+dist-1,z:p[2]+(i-1)*0.7,still:true});
      __voxelTest.setCam(-Math.PI/2,0.85,15);
    },wk);
    await sleep(1200);
    await page.evaluate((move) => {
      const t=__t41,p=t.state().pos;
      t.arm(); t.L.trace=move==='ultimate';
      t.send({type:move==='right'?'weapon_right_skill':'weapon_ultimate',dir:{x:1,y:0,z:0},aim:{x:p[0]+6,y:p[1],z:p[2]}});
    },move);
    let zones=[];
    if(wk==='demon_cannon' && move==='ultimate'){
      await sleep(1600);
      zones=await page.evaluate(()=>__t41.zones());
      if(process.env.T41_OUT) await page.screenshot({path:process.env.T41_OUT+'/cannon_q_lava.png'});
      await sleep(wait-1600);
    } else await sleep(wait);
    return await page.evaluate((zones)=>{
      const t=__t41;t.L.trace=false;
      return {ev:window.__ev.slice(),zones:window.__zones.slice(),clientZones:zones,remainingZones:t.zones(),
        legacy:t.L.legacy.slice(),recorded:t.L.recorded.slice(),stops:t.L.stops.slice(),labels:t.L.labels.slice(),shells:t.L.shells.slice()};
    },zones);
  }

  const hitsOf=r=>r.ev.flatMap(m=>m.type==='hit'?[{...m,via:'hit'}]:m.type==='tick_fx'?(m.hits||[]).map(h=>({...h,via:'tick_fx'})):[]);
  const failures=[];
  function check(name,fn){
    try{fn();console.log('PASS -',name);}
    catch(e){failures.push(name);console.log('FAIL -',name,e.message);}
  }

  for(const [wk,move] of [['demon_cannon','ultimate'],['wooden_stick','right'],['wooden_stick','ultimate'],['dragon_sword','right'],['dragon_sword','ultimate'],['demon_cannon','right']]){
    const key=wk+'_'+move;
    const wait=wk==='demon_cannon'?(move==='ultimate'?7000:4500):1800;
    const r=await cast(wk,move,wait);
    const skill=r.ev.find(m=>m.type==='weapon_skill_fx'&&m.kind===move&&m.weaponKey===wk);
    const hs=hitsOf(r).filter(h=>skill&&h.by===skill.id);
    const direct=hs.filter(h=>h.fx!=='burn'&&h.fx!=='weapon_bomb_fire');
    const dots=hs.filter(h=>h.fx==='burn'||h.fx==='weapon_bomb_fire');
    const weaponSfx=r.recorded.filter(n=>/^(sword|stick|cannon)_/.test(n));
    const v={direct:direct.length,dot:dots.length,via:[...new Set(hs.map(h=>h.via))],maxStop:Math.max(0,...r.stops),
      legacy:r.legacy,recorded:weaponSfx,labels:r.labels.map(l=>({text:l.text,life:l.life}))};
    report.cases[key]=v;
    console.log(key,JSON.stringify(v));
    check(key+' 命中訊息帶 wk、停止舊命中音、恢復停頓',()=>{
      assert.ok(skill,'skill event');
      assert.ok(direct.length>0,'direct hits');
      for(const h of direct){
        assert.equal(h.wk,wk,JSON.stringify(h));
        assert.equal(h.source,move);
        assert.equal(h.castId,skill.castId);
      }
      for(const h of skill.hits||[]) assert.equal(h.wk,wk,'weapon_skill_fx hit');
      for(const im of r.ev.filter(m=>m.type==='weapon_impact')){
        assert.equal(im.wk,wk,'weapon_impact');
        for(const h of im.hits||[]) assert.equal(h.wk,wk,'weapon_impact nested hit');
      }
      assert.deepEqual(r.legacy.filter(n=>['hit','headshot','whBomb'].includes(n)),[]);
      assert.ok(v.maxStop>=0.029 && v.maxStop<=0.07,'hitstop '+v.maxStop);
    });
    if(wk==='demon_cannon'){
      check(key+' 火海與燃燒不播命中音',()=>{
        if(move==='ultimate'){
          assert.ok(dots.some(h=>h.fx==='weapon_bomb_fire'),'fire ticks');
          assert.ok(dots.some(h=>h.fx==='burn'),'burn ticks');
        }
        for(const h of dots) assert.equal(h.wk,'demon_cannon',JSON.stringify(h));
        assert.deepEqual(r.legacy.filter(n=>['hit','headshot','whBomb','whCannon'].includes(n)),[]);
      });
      check(key+' 技能名稱 0.9 秒',()=>{
        assert.equal(v.labels.length,1);
        assert.ok(v.labels[0].life>=850 && v.labels[0].life<=1050,JSON.stringify(v.labels));
      });
    }
    if(key==='demon_cannon_right'){
      check(key+' cannon_skill_hit',()=>{
        const impacts=r.ev.filter(m=>m.type==='weapon_impact'&&m.source==='right'&&m.hits.length);
        assert.ok(impacts.length>0,'right impacts hit monsters');
        // 同一次右鍵在 80ms 內的命中音合併成一聲。
        let expected=0, last=-Infinity;
        for(const im of impacts){
          if(im.clientTime-last>80){expected++;last=im.clientTime;}
        }
        const actual=weaponSfx.filter(n=>/^cannon_skill_hit_/.test(n)).length;
        assert.equal(actual,expected);
      });
    } else {
      check(key+' 新命中音只播一次',()=>assert.equal(weaponSfx.filter(n=>/_skill_hit_/.test(n)).length,1));
    }
    if(key==='demon_cannon_ultimate'){
      const server=r.zones.filter(z=>z.cannonLava);
      const cfg=JSON.parse(fs.readFileSync(new URL('./public/weapon-polish/cannon_ult.json',import.meta.url),'utf8'));
      const layer=cfg.layers.find(l=>l.projectileBody);
      const spread=Math.min(skill.radius||6.5,6.5)*0.35;
      const len=Math.hypot(skill.dir.x,skill.dir.z)||1;
      const dx=skill.dir.x/len,dz=skill.dir.z/len;
      const targets=[];
      for(let i=0;i<5;i++){
        const side=i===0?0:(i%2===1?-1:1)*(i<=2?1:0.65);
        const forward=i===0?0:(i<=2?0.25:0.95);
        targets.push([skill.tx+(dz*side+dx*forward)*spread,skill.tz+(-dx*side+dz*forward)*spread]);
      }
      const visible=targets.map(()=>0);
      const floor=await page.evaluate(()=>__t41.floor);
      for(const s of r.shells){
        if(Math.abs(s.ndc[0])>1||Math.abs(s.ndc[1])>1||s.ndc[2]<-1||s.ndc[2]>1||!(s.opacity>0))continue;
        // 依高度還原落點，確認五顆火砲各自出現在畫面內。
        const k=(floor+layer.fallFrom-s.p[1])/(layer.fallFrom-0.3);
        const lx=s.p[0]-1.2*(1-k),lz=s.p[2]+0.8*(1-k);
        let best=-1,bd=Infinity;
        targets.forEach(([x,z],i)=>{const d=Math.hypot(lx-x,lz-z);if(d<bd){bd=d;best=i;}});
        if(best>=0&&bd<0.35)visible[best]++;
      }
      report.q={serverRadii:[...new Set(server.map(z=>z.r))],zoneCount:new Set(server.map(z=>z.id)).size,clientZones:r.clientZones,visibleFramesPerShell:visible,shellSamples:r.shells.length,fallMs:layer.fallMs};
      console.log('Q',JSON.stringify(report.q));
      check('單次手砲 Q 熔岩半徑 6.5',()=>{
        assert.equal(report.q.zoneCount,1);
        assert.deepEqual(report.q.serverRadii,[6.5]);
        assert.equal(r.clientZones.length,1);
        assert.equal(r.clientZones[0].radius,6.5);
        assert.equal(r.remainingZones.length,0);
      });
      check('手砲 Q 五顆火砲在畫面內',()=>assert.ok(visible.every(n=>n>0),JSON.stringify(visible)));
    }
  }

  const controls=await page.evaluate(()=>{
    const t=__t41,p=t.state().pos;
    const base={mobId:-999,by:-999,dmg:1,crit:false,x:p[0],y:p[1],z:p[2]};
    t.arm();
    t.handleHit({...base,fx:null});
    t.handleHit({...base,crit:true,fx:null});
    t.handleHit({...base,fx:'burn'});
    t.handleHit({...base,fx:'weapon_bomb_fire',wk:'demon_bomb',wt:0});
    const other=t.L.legacy.slice();
    t.arm();
    t.handleHit({...base,fx:'burn',wk:'demon_cannon',wt:0});
    t.handleHit({...base,fx:'weapon_bomb_fire',wk:'demon_cannon',wt:0,source:'ultimate',castId:99999});
    t.handleHit({...base,fx:'weapon_sword_r',wk:'dragon_sword',wt:1,source:'right',castId:99998});
    return {other,silent:t.L.legacy.slice(),recorded:t.L.recorded.filter(n=>/^(sword|stick|cannon)_/.test(n))};
  });
  report.controls=controls;
  check('其他武器與一般命中保留原音效',()=>{
    assert.deepEqual(controls.other,['hit','headshot','hit','whBomb']);
    assert.deepEqual(controls.silent,[]);
    assert.deepEqual(controls.recorded,[]);
  });
  check('其他武器技能名稱不受手砲計時器影響',()=>{
    for(const k of ['wooden_stick_right','wooden_stick_ultimate','dragon_sword_right','dragon_sword_ultimate']){
      const l=report.cases[k].labels;
      assert.equal(l.length,1,k);
      assert.ok(l[0].life>=850,k+' '+JSON.stringify(l));
    }
  });
  assert.deepEqual(errs,[]);
  assert.deepEqual(failures,[]);
  console.log('ALL T41 WEAPON FEEDBACK TESTS PASS');
} finally {
  if(process.env.T41_OUT) fs.writeFileSync(process.env.T41_OUT+'/test_t41.json',JSON.stringify(report,null,2));
  await browser.close();
  S.srv.kill();
}
