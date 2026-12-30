// 隔離伺服器 + headless 瀏覽器：驗證跳躍、落地、環境音停用，以及其他音效仍正常。
import assert from 'node:assert/strict';
import { startServer, launch, sleep } from '/workspace/perf-voxel/lib.mjs';

const PORT = 3446;
const failures = [];
function check(name, fn) {
  try { fn(); console.log('PASS -', name); }
  catch (e) { failures.push(name); console.log('FAIL -', name, e.stack || e.message); }
}
const AMBIENT = ['hub_sea','wind','rain','bird','thunder','weatherShift',
  'amb_bird_01','amb_hub_sea','amb_rain','amb_thunder','amb_wind'];
const S = await startServer(PORT);
let browser;
try {
  browser = await launch(960, 540);
  const page = await browser.newPage({ viewport: { width: 960, height: 540 } });
  const errs = [], requests = [];
  page.on('pageerror', e => errs.push(String(e)));
  page.on('request', r => { if (r.url().includes('/sfx/')) requests.push(new URL(r.url()).pathname); });

  await page.addInitScript(() => {
    const log = window.__audioLog = { sources: [], synth: [], calls: [], lightning: 0 };
    const arrays = new WeakMap();
    let owner = null;
    window.__audioOwner = (kind, name, fn) => {
      const prev = owner; owner = { kind, name };
      try { return fn(); } finally { owner = prev; }
    };
    const fetch0 = window.fetch;
    window.fetch = async function (...args) {
      const res = await fetch0.apply(this, args);
      const url = typeof args[0] === 'string' ? args[0] : args[0] instanceof URL ? args[0].href : args[0].url;
      if (/[.](mp3|ogg|wav)([?]|$)/.test(url)) {
        const ab0 = res.arrayBuffer.bind(res);
        res.arrayBuffer = async () => {
          const ab = await ab0();
          arrays.set(ab, new URL(url, location.href).pathname);
          return ab;
        };
      }
      return res;
    };
    const decode0 = BaseAudioContext.prototype.decodeAudioData;
    BaseAudioContext.prototype.decodeAudioData = function (ab, ok, fail) {
      const file = arrays.get(ab) || null;
      const p = decode0.call(this, ab, buf => { buf.__file = file; if (ok) ok(buf); }, fail);
      if (p && p.then) p.then(buf => { buf.__file = file; }, () => {});
      return p;
    };
    // 記錄所有實際開始播放的 WebAudio 聲源，包含錄音與兩套合成引擎。
    for (const [Ctor, type] of [[AudioBufferSourceNode, 'buffer'], [OscillatorNode, 'oscillator']]) {
      const start0 = Ctor.prototype.start;
      Ctor.prototype.start = function (...args) {
        const result = start0.apply(this, args);
        log.sources.push({ type, file: this.buffer?.__file || null, loop: !!this.loop,
          kind: owner?.kind || 'other', name: owner?.name || null, time: Math.round(performance.now()) });
        return result;
      };
    }
  });

  await page.route(url => url.pathname === '/game.js', async route => {
    const res = await route.fetch();
    let body = await res.text();
    assert.ok(body.includes('    updateLocal(dt);'));
    body = body.replace('    updateLocal(dt);', '    if (!window.__audioManual) updateLocal(dt);');
    body = body.replace('function spawnWeatherLightningFx(x, y, z) {',
      'function spawnWeatherLightningFx(x, y, z) { window.__audioLog.lightning++;');
    const hook = [ 
      '(() => {',
      'const log = window.__audioLog;',
      'const play = audioManager.play;',
      'audioManager.play = function(name, opts) { log.calls.push({kind:"sample",name}); return window.__audioOwner("sample",name,()=>play.call(this,name,opts)); };',
      'for (const method of ["setLoop","updateScene"]) { const orig=audioManager[method]; audioManager[method]=function(...args){return window.__audioOwner("sample",method==="setLoop"?args[0]:"scene",()=>orig.apply(this,args));}; }',
      'VoxelSFX.onPlay(rec => log.synth.push({name:rec.name,resolved:rec.resolved}));',
      'for (const method of ["playSfx","play","playComboSfx","playBossAlarm"]) { const orig=VoxelSFX[method]; VoxelSFX[method]=function(name,...args){return window.__audioOwner("synth",method==="playComboSfx"?"combo":method==="playBossAlarm"?"bossRoar":name,()=>orig.call(this,name,...args));}; }',
      'const api = {',
      'send, handle, am:audioManager, audio,',
      'state:()=>({phase:hub.phase,me:me.id,ground:me.onGround,y:me.pos.y,air:movementAudio.air,weather:mapState.activeWeather?.id||null,hub:hubActive()}),',
      'close(){try{closeLobbyToGame();}catch{}try{stageIntro.skip();}catch{}renderer.setPixelRatio(0.25);},',
      'scene(){forceSceneAudioUpdate();},',
      'prep(){window.__audioManual=true;for(const k of Object.keys(keys))keys[k]=false;me.pos.y=groundHeight(me.pos.x,me.pos.z);me.vy=0;me.onGround=true;Object.assign(movementAudio,{air:false,jumped:false,time:0,step:0});},',
      'jump(){this.prep();const s=log.sources.length;keys.Space=true;updateLocal(1/60);keys.Space=false;const takeoff=log.sources.slice(s);const airborne=!me.onGround;for(let i=0;i<180&&!me.onGround;i++)updateLocal(1/60);return {takeoff,airborne,landed:me.onGround&&!movementAudio.air};},',
      'fall(){this.prep();me.pos.y+=3;me.onGround=false;for(let i=0;i<180&&!me.onGround;i++)updateLocal(1/60);return me.onGround;},',
      'walk(){this.prep();keys.KeyW=true;for(let i=0;i<6;i++)updateMovementAudio(0.4,0.1,me.pos.y);keys.KeyW=false;},',
      'resume(){window.__audioManual=false;}',
      '};',
      'window.__at=api;',
      '})();'
    ].join(String.fromCharCode(10));
    await route.fulfill({ response:res, body:body + String.fromCharCode(10) + hook });
  });

  await page.goto('http://127.0.0.1:' + PORT + '/?debug=1');
  await page.waitForSelector('#nick'); await page.fill('#nick','AudioL'); await page.click('#guestBtn');
  await page.waitForFunction(() => window.__at && __at.state().me);
  await page.evaluate(async () => {
    __at.close(); __at.audio.start(); await __at.am.preloadAll(); await __at.audio.preloadSamples();
    __at.scene();
  });
  await sleep(1200);
  console.log('hub initial', JSON.stringify(await page.evaluate(() => ({state:__at.state(),loops:__at.am.info().loops}))));
  // 主城實際遊玩，超過鳥叫最長的 15 秒觸發間隔。
  await sleep(15500);
  await page.evaluate(() => __at.scene());

  for (let i=1;i<=2;i++) {
    await sleep(250);
    const r = await page.evaluate(() => {
      const a=window.__audioLog;
      const s=a.sources.length, c=a.calls.length;
      const result=__at.jump();
      return { ...result, all:a.sources.slice(s), calls:a.calls.slice(c),
        history:__at.am.info().history.filter(h=>h.name==='jump').slice(-1) };
    });
    console.log('jump #'+i,JSON.stringify(r));
    check('跳躍 #'+i+'：起跳只播 1 個 sfx_step_grass_01（0.12），落地 0 個',()=>{
      assert.equal(r.airborne,true); assert.equal(r.landed,true);
      assert.equal(r.takeoff.length,1);
      assert.equal(r.takeoff[0].file,'/sfx/sfx_step_grass_01.mp3');
      assert.equal(r.all.length,1);
      assert.deepEqual(r.calls.map(c=>c.name),['jump','land']);
      assert.equal(r.history[0].volume,0.12);
    });
  }
  const fall=await page.evaluate(()=>{
    const s=__audioLog.sources.length,c=__audioLog.calls.length;
    const landed=__at.fall();
    return {landed,sounds:__audioLog.sources.slice(s),calls:__audioLog.calls.slice(c)};
  });
  console.log('fall',JSON.stringify(fall));
  check('高處落下：落地 0 個聲音',()=>{
    assert.equal(fall.landed,true);
    assert.ok(fall.calls.some(c=>c.name==='land'));
    assert.equal(fall.sounds.length,0);
  });
  const walk=await page.evaluate(()=>{
    const s=__audioLog.sources.length; __at.walk();
    const sounds=__audioLog.sources.slice(s); __at.resume(); return sounds;
  });
  console.log('walk',JSON.stringify(walk));
  check('一般走路腳步聲保留',()=>assert.ok(walk.some(s=>s.name==='footstep' && s.file==='/sfx/sfx_step_grass_01.mp3')));

  await page.evaluate(()=>__at.send({type:'select_stage',stage:'plains',difficulty:'normal'}));
  await sleep(700);
  await page.evaluate(()=>__at.send({type:'debug_skip_launch'}));
  await page.waitForFunction(()=>__at.state().phase==='combat',null,{timeout:30000});
  await sleep(1800);
  await page.evaluate(()=>{
    __at.close(); __at.resume();
    __at.send({type:'debug_set_wave',wave:3,clearMobs:true});
  });
  await sleep(500);

  await page.evaluate(()=>{
    const p=__at.state();
    __at.send({type:'debug_trigger_event',kind:'weather_surge',weather:'thunderstorm'});
  });
  await page.waitForFunction(()=>__at.state().weather==='thunderstorm');
  await page.evaluate(()=>{
    __at.close();
    const pos=window.__voxelTest?.me?.pos;
    if(pos) __at.send({type:'debug_spawn_mob',kind:'slime',wave:3,hp:5000000,x:pos.x+5,z:pos.z,still:true});
    __at.scene();
  });
  await sleep(6000);
  console.log('weather thunderstorm',JSON.stringify(await page.evaluate(()=>({
    state:__at.state(),loops:__at.am.info().loops,lightning:__audioLog.lightning
  }))));

  // 覆蓋所有會產生環境音的場景，並直接呼叫各播放入口。
  const direct=await page.evaluate(async ambient=>{
    const scenes=[
      {joined:true,inHub:true,nearCoast:true,combat:false},
      {joined:true,inHub:false,combat:true,biome:'cloud_islands',cloud:true,weather:'tailwind'},
      {joined:true,inHub:false,combat:true,biome:'spore_jungle',weather:null},
      {joined:true,inHub:false,combat:true,weather:'blood_moon'},
      {joined:true,inHub:false,combat:true,weather:'thunderstorm',boss:true},
    ];
    const now=performance.now.bind(performance);
    let offset=0;
    performance.now=()=>now()+offset;
    try {
      for(const s of scenes) {
        if(s.weather) __at.handle({type:'random_event',kind:'weather_surge',weather:s.weather,title:'test',desc:'',durationSec:10});
        for(let i=0;i<4;i++){offset+=16000; __at.audio.updateRecordedAudioScene(s);}
      }
    } finally { performance.now=now; }

    const start=__audioLog.sources.length, synthStart=__audioLog.synth.length;
    for(const n of [...ambient,'jump','land','sfx_jump','sfx_land']) {
      VoxelSFX.playSfx(n); VoxelSFX.play(n);
    }
    for(const n of [...ambient,'land']) {__at.am.play(n); __at.am.setLoop(n,true); __at.audio.playSfx(n);}
    const saved=window.VoxelSFX;
    try {
      window.VoxelSFX=undefined;
      for(const n of [...ambient,'land']) __at.audio.playSfx(n);
    } finally {window.VoxelSFX=saved;}

    // 天氣雷電不能退回播放天空砲聲音。
    const lightningBefore=__audioLog.lightning;
    __at.handle({type:'weather_lightning',x:0,y:1,z:0});
    const added=__audioLog.sources.slice(start);
    const synth=__audioLog.synth.slice(synthStart);
    const lightning=__audioLog.lightning-lightningBefore;
    await new Promise(r=>setTimeout(r,500));
    return {added,synth,lightning};
  },AMBIENT);
  console.log('direct disabled calls',JSON.stringify(direct));
  check('各場景及音效播放入口的停用聲音皆無聲，打雷畫面保留',()=>{
    assert.deepEqual(direct.added,[]);
    assert.equal(direct.synth.length,0);
    assert.equal(direct.lightning,1);
  });

  await sleep(1200);
  const others={};
  for(const [label,kind,name] of [
    ['weapon','sample','sword_attack_01'],
    ['weapon-synth','synth','rifle'],
    ['tower','synth','towerShot'],
    ['sky-tower','synth','skyImpact'],
    ['tower-thunder-combo','combo','overload'],
    ['ui','synth','uiClick'],
    ['ui-sample','sample','notify'],
    ['roll','sample','player_roll'],
  ]) {
    others[label]=await page.evaluate(({kind,name})=>{
      const s=__audioLog.sources.length;
      if(kind==='sample') __at.am.play(name);
      else if(kind==='combo') VoxelSFX.playComboSfx(name);
      else __at.audio.playSfx(name);
      return __audioLog.sources.slice(s);
    },{kind,name});
    await sleep(650);
  }
  console.log('other sounds',JSON.stringify(others));
  check('武器、塔、雷電連攜、UI、翻滾音效照常播放',()=>{
    for(const [k,v] of Object.entries(others)) assert.ok(v.length>0,k+' did not play');
  });

  const music=await page.evaluate(async()=>{
    const routes=[];
    for(const b of ['hub','lava_rift','spore_jungle','dragon_altar','gravity_crystal','cloud_islands','endless']) {
      __at.audio.setSceneBgm(b,b==='hub'?'hub':'combat');
      routes.push(__at.audio.bgmRouteInfo().target);
    }
    __at.audio.setBossBgm('boss');
    routes.push(Object.keys(__at.audio.bgmRouteInfo().tracks).find(k=>k.includes('bgm_boss')));
    __at.audio.setBossBgm(null);
    // 場景更新會持續控制危機音樂，因此用危機場景檢查並等待非同步載入。
    const crisisScene={joined:true,inHub:false,combat:true,coreRatio:0.1};
    __at.audio.updateRecordedAudioScene(crisisScene);
    for(let i=0;i<30 && !__at.am.isMusicActive();i++) await new Promise(r=>setTimeout(r,100));
    const crisis=__at.am.isMusicActive();
    const crisisStarts=__audioLog.sources.filter(s=>s.kind==='sample'&&s.name==='scene').length;
    __at.audio.updateRecordedAudioScene({joined:true,inHub:true,combat:false});
    return {routes,crisis,crisisStarts};
  });
  console.log('music',JSON.stringify(music));
  check('一般場景、Boss 與危機 BGM 照常',()=>{
    assert.equal(new Set(music.routes).size,8);
    assert.ok(music.routes.every(Boolean));
    assert.equal(music.crisis,true);
  });

  const final=await page.evaluate(ambient=>{
    const l=__audioLog;
    return {
      ambientSamples:l.sources.filter(s=>/[/]amb_/.test(s.file||'') || (s.kind==='sample'&&ambient.includes(s.name))),
      ambientSynth:l.synth.filter(s=>ambient.includes(s.name)||ambient.includes(s.resolved)),
      oldMovement:l.sources.filter(s=>/sfx_(jump|land)[.]mp3/.test(s.file||'') || (s.kind==='synth'&&['jump','land'].includes(s.name)) || (s.kind==='sample'&&s.name==='land')),
      loops:Object.keys(__at.am.info().loops),
      lightning:l.lightning,
      attemptedAmbient:l.calls.filter(c=>ambient.includes(c.name)).length,
      sourceCount:l.sources.length
    };
  },AMBIENT);
  final.disabledSoundRequests=requests.filter(p=>/[/](amb_|sfx_jump|sfx_land)/.test(p));
  console.log('ambient summary',JSON.stringify(final));
  check('全程環境音、舊跳躍音與落地音播放次數為 0',()=>{
    assert.ok(final.attemptedAmbient>0);
    assert.equal(final.ambientSamples.length,0);
    assert.equal(final.ambientSynth.length,0);
    assert.equal(final.oldMovement.length,0);
    assert.ok(final.loops.every(n=>n==='core_crisis'));
    assert.deepEqual(final.disabledSoundRequests,[]);
    assert.ok(final.lightning>=2,'server thunderstorm and visual check');
  });
  check('瀏覽器沒有頁面錯誤',()=>assert.deepEqual(errs,[]));
} finally {
  if(browser) await browser.close();
  S.srv.kill();
}
assert.deepEqual(failures,[]);
console.log('ALL AMBIENT JUMP AUDIO TESTS PASS');
