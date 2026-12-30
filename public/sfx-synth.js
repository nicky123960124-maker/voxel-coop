// =====================================================================
// 方塊小島 · 統一電子音效引擎 sfx-synth.js  (window.VoxelSFX)
// 風格：現代獨立遊戲電子合成風（FM 合成＋清脆叮噹＋紮實低音）
//  - 所有旋律性音效鎖定 D 大調五聲音階（D E F# A B）
//  - 純程式合成，不載入任何外部音檔
//  - 與舊 audio.js 相容：playSfx(name, opts) / playComboSfx(id) / playBossAlarm()
//  - 本檔為獨立模組（傳統 script，掛在 window.VoxelSFX），尚未接入遊戲
// =====================================================================
(function (global) {
  'use strict';

  const VERSION = 'sfx-synth-1.0';
  const STORE_KEY = 'voxel_coop_sfx_mix';
  const DEF_VOL = { master: 100, bgm: 45, sfx: 80, sfxCombat: 100, sfxUi: 100, muted: false };

  // ---------------- 音階 ----------------
  const midiHz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const PENTA = [0, 2, 4, 7, 9]; // D 大調五聲音階
  // 第 i 級五聲音階（i 可為負數），root = 62 (D4)
  function penta(i, root) {
    root = root == null ? 62 : root;
    const oct = Math.floor(i / 5), k = ((i % 5) + 5) % 5;
    return midiHz(root + 12 * oct + PENTA[k]);
  }
  const fin = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------------- 狀態 ----------------
  let ctx = null, offline = false;
  let masterGain = null, comp = null, limiter = null, combatBus = null, uiBus = null, ambientBus = null, preMaster = null;
  let analyser = null;
  let noiseBuf = null, pinkBuf = null;
  let vols = loadVols();
  const listeners = [];
  let clock = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

  const stats = {
    requested: 0, played: 0, throttled: 0, voiceCapped: 0, globalCapped: 0, unknown: 0, errors: 0,
    byName: {}, lastError: null,
  };
  const lastLog = []; // 最近觸發紀錄（試聽面板 / 測試用）
  const lastAt = {};        // 限流：每個限流群組上次播放時間(ms)
  const activeEnds = {};    // 同時發聲上限：群組 -> 結束時間陣列(ctx 秒)
  let globalEnds = [];
  const combo = {};         // 連擊升調：群組 -> { step, last }

  function loadVols() {
    const v = { ...DEF_VOL };
    try {
      const raw = JSON.parse(global.localStorage.getItem(STORE_KEY) || 'null');
      if (raw && typeof raw === 'object') {
        for (const k of ['master', 'bgm', 'sfx', 'sfxCombat', 'sfxUi']) if (isFinite(raw[k])) v[k] = clamp(Math.round(raw[k]), 0, 100);
        if (typeof raw.muted === 'boolean') v.muted = raw.muted;
      }
    } catch (e) {}
    return v;
  }
  function saveVols() { try { global.localStorage.setItem(STORE_KEY, JSON.stringify(vols)); } catch (e) {} }

  // ---------------- 音訊圖 ----------------
  function makeNoise(c) {
    const n = c.sampleRate * 2;
    const b = c.createBuffer(1, n, c.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const p = c.createBuffer(1, n, c.sampleRate);
    const q = p.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + w * 0.0990460; b1 = 0.96300 * b1 + w * 0.2965164; b2 = 0.57000 * b2 + w * 1.0526913;
      q[i] = (b0 + b1 + b2 + w * 0.1848) * 0.22;
    }
    return [b, p];
  }

  function buildGraph(c, isOffline) {
    ctx = c; offline = !!isOffline;
    masterGain = c.createGain();
    preMaster = c.createGain(); preMaster.gain.value = 0.9;
    combatBus = c.createGain();
    uiBus = c.createGain();
    ambientBus = c.createGain();
    ambientBus.connect(preMaster);
    comp = c.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 5;
    comp.attack.value = 0.003; comp.release.value = 0.18;
    limiter = c.createWaveShaper();
    const N = 2048, curve = new Float32Array(N);
    const th = 0.72;
    for (let i = 0; i < N; i++) {
      const x = (i / (N - 1)) * 2 - 1, a = Math.abs(x);
      const y = a <= th ? a : th + (1 - th) * Math.tanh((a - th) / (1 - th));
      curve[i] = Math.sign(x) * y * 0.985;
    }
    limiter.curve = curve; limiter.oversample = '4x';
    combatBus.connect(preMaster); uiBus.connect(preMaster);
    preMaster.connect(comp); comp.connect(limiter); limiter.connect(masterGain);
    masterGain.connect(c.destination);
    try {
      analyser = c.createAnalyser(); analyser.fftSize = 2048; analyser.smoothingTimeConstant = 0.6;
      masterGain.connect(analyser);
    } catch (e) { analyser = null; }
    [noiseBuf, pinkBuf] = makeNoise(c);
    applyVolumes(false);
  }

  function ensure() {
    if (ctx) return true;
    const AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return false;
    try { buildGraph(new AC({ latencyHint: 'interactive' }), false); } catch (e) { try { buildGraph(new AC(), false); } catch (e2) { return false; } }
    return true;
  }

  function applyVolumes(smooth) {
    if (!ctx) return;
    const t = ctx.currentTime, tc = smooth && !offline ? 0.03 : 0;
    const m = vols.muted ? 0 : vols.master / 100;
    const s = vols.sfx / 100;
    masterGain.gain.setTargetAtTime(m, t, tc);
    combatBus.gain.setTargetAtTime(s * vols.sfxCombat / 100, t, tc);
    uiBus.gain.setTargetAtTime(s * vols.sfxUi / 100, t, tc);
    ambientBus.gain.setTargetAtTime(s, t, tc);
  }

  // ---------------- 合成原語 ----------------
  // 每個事件建立一個「聲部」v：v.out 是該聲部的輸出（已套距離衰減與距離低通）
  function makeVoice(bus, dist, pan) {
    const g = ctx.createGain(); g.gain.value = dist.gain;
    let tail = g;
    if (dist.cutoff < 19000) {
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = dist.cutoff; lp.Q.value = 0.5;
      g.connect(lp); tail = lp;
    }
    if (pan && ctx.createStereoPanner) {
      const p = ctx.createStereoPanner(); p.pan.value = clamp(pan, -1, 1); tail.connect(p); tail = p;
    }
    tail.connect(bus === 'ui' ? uiBus : combatBus);
    return g;
  }

  // ADSR 包絡：a 起音, d 衰減, s 延音比例, hold 延音長度, r 釋放
  function envADSR(p, t, peak, a, d, s, hold, r) {
    peak = Math.max(0.0002, fin(peak, 0.1));
    a = Math.max(0.0008, fin(a, 0.004)); d = Math.max(0.001, fin(d, 0.05));
    s = clamp(fin(s, 0), 0, 1); hold = Math.max(0, fin(hold, 0)); r = Math.max(0.005, fin(r, 0.05));
    p.setValueAtTime(0.0001, t);
    p.exponentialRampToValueAtTime(peak, t + a);
    const t1 = t + a + d;
    if (s > 0.001) {
      p.exponentialRampToValueAtTime(Math.max(0.0001, peak * s), t1);
      p.setValueAtTime(Math.max(0.0001, peak * s), t1 + hold);
      p.exponentialRampToValueAtTime(0.0001, t1 + hold + r);
      return t1 + hold + r;
    }
    p.exponentialRampToValueAtTime(0.0001, t1);
    return t1;
  }

  function startStop(node, t, end) { try { node.start(t); node.stop(end + 0.03); } catch (e) {} }

  // FM 合成：載波 + 調變器，調變指數有自己的包絡（打擊瞬間亮、尾音轉純）
  // o: { f, f2(滑音終點), ratio, index, indexEnd, t, dur, vol, a, d, s, hold, r, type, modType, detune, out, filter:{type,freq,freq2,q} }
  function fm(o) {
    const t = o.t, dur = Math.max(0.01, fin(o.dur, 0.2));
    const car = ctx.createOscillator(), mod = ctx.createOscillator();
    const mg = ctx.createGain(), g = ctx.createGain();
    car.type = o.type || 'sine'; mod.type = o.modType || 'sine';
    const f = Math.max(20, fin(o.f, 440));
    car.frequency.setValueAtTime(f, t);
    if (o.f2) car.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + (o.slideDur || dur));
    if (o.detune) car.detune.value = o.detune;
    const ratio = fin(o.ratio, 1);
    mod.frequency.setValueAtTime(f * ratio, t);
    if (o.f2) mod.frequency.exponentialRampToValueAtTime(Math.max(10, o.f2 * ratio), t + (o.slideDur || dur));
    if (o.modDetune) mod.detune.value = o.modDetune;
    const idx = fin(o.index, 1) * f * ratio;
    const idxEnd = fin(o.indexEnd, 0) * f * ratio;
    const idxDur = fin(o.indexDur, dur * 0.6);
    mg.gain.setValueAtTime(idx, t);
    mg.gain.linearRampToValueAtTime(idxEnd, t + idxDur);
    mod.connect(mg); mg.connect(car.frequency);
    let node = car;
    if (o.filter) {
      const bf = ctx.createBiquadFilter();
      bf.type = o.filter.type || 'lowpass';
      bf.frequency.setValueAtTime(Math.max(30, fin(o.filter.freq, 4000)), t);
      if (o.filter.freq2) bf.frequency.exponentialRampToValueAtTime(Math.max(30, o.filter.freq2), t + dur);
      bf.Q.value = fin(o.filter.q, 0.8);
      car.connect(bf); node = bf;
    }
    node.connect(g);
    const end = envADSR(g.gain, t, o.vol, o.a, o.d != null ? o.d : dur, o.s, o.hold, o.r != null ? o.r : 0.04);
    g.connect(o.out);
    startStop(car, t, end); startStop(mod, t, end);
    return end;
  }

  // 簡單振盪器（墊底、滑音）
  function osc(o) {
    const t = o.t, dur = Math.max(0.01, fin(o.dur, 0.2));
    const s = ctx.createOscillator(), g = ctx.createGain();
    s.type = o.type || 'sine';
    s.frequency.setValueAtTime(Math.max(20, fin(o.f, 440)), t);
    if (o.f2) s.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + (o.slideDur || dur));
    if (o.detune) s.detune.value = o.detune;
    let node = s;
    if (o.filter) {
      const bf = ctx.createBiquadFilter(); bf.type = o.filter.type || 'lowpass';
      bf.frequency.setValueAtTime(Math.max(30, fin(o.filter.freq, 4000)), t);
      if (o.filter.freq2) bf.frequency.exponentialRampToValueAtTime(Math.max(30, o.filter.freq2), t + dur);
      bf.Q.value = fin(o.filter.q, 0.8);
      s.connect(bf); node = bf;
    }
    node.connect(g);
    const end = envADSR(g.gain, t, o.vol, o.a, o.d != null ? o.d : dur, o.s, o.hold, o.r != null ? o.r : 0.04);
    g.connect(o.out);
    startStop(s, t, end);
    return end;
  }

  // 清脆叮噹：FM 鐘聲（非諧波比例 1:3.5 / 1:1.41）＋ 高八度泛音，尾音自然衰減
  function chime(o) {
    const t = o.t, f = o.f, dur = fin(o.dur, 0.35), vol = fin(o.vol, 0.2);
    const bright = o.bright == null ? 1 : o.bright;
    fm({ f, ratio: o.ratio || 3.5, index: 0.55 * bright, indexEnd: 0.02, indexDur: dur * 0.35, t, dur, vol, a: 0.002, out: o.out });
    osc({ f: f * 2.0, t: t + 0.002, dur: dur * 0.55, vol: vol * 0.22 * bright, a: 0.002, out: o.out });
    if (bright > 0.6) osc({ f: f * 3.01, t: t + 0.001, dur: dur * 0.25, vol: vol * 0.07 * bright, a: 0.001, out: o.out });
  }

  // 電子撥弦 / pluck（FM 2:1，指數快速衰減）
  function pluck(o) {
    fm({ f: o.f, f2: o.f2, ratio: 2, index: fin(o.index, 1.6), indexEnd: 0.05, indexDur: fin(o.dur, 0.15) * 0.5, t: o.t, dur: fin(o.dur, 0.15), vol: o.vol, a: 0.0015, out: o.out,
      filter: o.filter });
  }

  // 子低音衝擊：正弦從高往低急速下墜
  function sub(o) {
    osc({ f: fin(o.f, 150), f2: fin(o.f2, 38), slideDur: fin(o.slideDur, fin(o.dur, 0.3) * 0.7), t: o.t, dur: fin(o.dur, 0.3), vol: fin(o.vol, 0.5), a: 0.003, out: o.out });
    if (o.body !== false) osc({ f: fin(o.f, 150) * 1.5, f2: fin(o.f2, 38) * 1.5, t: o.t, dur: fin(o.dur, 0.3) * 0.5, vol: fin(o.vol, 0.5) * 0.25, a: 0.002, type: 'triangle', out: o.out });
  }

  // 帶通濾波塑形的電子打擊噪音
  function nz(o) {
    const t = o.t, dur = Math.max(0.008, fin(o.dur, 0.08));
    const s = ctx.createBufferSource(); s.buffer = o.pink ? pinkBuf : noiseBuf;
    s.loop = true;
    const bf = ctx.createBiquadFilter(); bf.type = o.filter || 'bandpass'; s.connect(bf);
    bf.frequency.setValueAtTime(Math.max(30, fin(o.freq, 2500)), t);
    if (o.freq2) bf.frequency.exponentialRampToValueAtTime(Math.max(30, o.freq2), t + dur);
    bf.Q.value = fin(o.q, 1.2);
    let node = bf;
    if (o.filter2) {
      const b2 = ctx.createBiquadFilter(); b2.type = o.filter2; b2.frequency.value = fin(o.freq2b, 300); b2.Q.value = 0.7;
      bf.connect(b2); node = b2;
    }
    const g = ctx.createGain();
    node.connect(g);
    const end = envADSR(g.gain, t, o.vol, o.a != null ? o.a : 0.0015, o.d != null ? o.d : dur, o.s, o.hold, o.r);
    g.connect(o.out);
    try { s.start(t, Math.random() * 1.5); s.stop(end + 0.03); } catch (e) {}
    return end;
  }

  // 琶音：五聲音階級數序列
  function arp(out, t, steps, o) {
    o = o || {};
    const gap = fin(o.gap, 0.06), root = o.root == null ? 62 : o.root, dur = fin(o.dur, 0.3), vol = fin(o.vol, 0.16);
    steps.forEach((s, i) => chime({ f: penta(s, root) * (o.mul || 1), t: t + i * gap, dur, vol: vol * (o.fade ? 1 - i * 0.06 : 1), bright: o.bright, out }));
  }

  // ---------------- 距離衰減 ----------------
  // opts: distance | dist | { pos:{x,y,z}, listener:{x,y,z} } | { x,y,z, listener }
  function distanceOf(o) {
    if (!o) return null;
    if (isFinite(o.distance)) return Math.max(0, o.distance);
    if (isFinite(o.dist)) return Math.max(0, o.dist);
    const L = o.listener;
    const P = o.pos || (isFinite(o.x) ? o : null);
    if (L && P && isFinite(P.x) && isFinite(L.x)) {
      const dx = P.x - L.x, dy = fin(P.y, 0) - fin(L.y, 0), dz = fin(P.z, 0) - fin(L.z, 0);
      return Math.sqrt(dx * dx + dy * dy + dz * dz);
    }
    return null;
  }
  function distModel(d, o) {
    if (d == null) return { gain: 1, cutoff: 20000, d: null };
    const ref = fin(o && o.refDistance, 7), roll = fin(o && o.rolloff, 1.1), maxD = fin(o && o.maxDistance, 60);
    let g = ref / (ref + roll * Math.max(0, d - ref));
    if (d > maxD) g *= Math.max(0, 1 - (d - maxD) / 25);
    g = clamp(g, 0, 1);
    const cutoff = clamp(20000 * Math.pow(Math.max(g, 0.05), 0.55), 900, 20000);
    return { gain: g, cutoff, d };
  }

  // ---------------- 事件定義 ----------------
  // bus: 'combat' | 'ui'；group: 限流群組；gap: 同群組最短間隔 ms；max: 同群組同時發聲上限
  // jitter: 音高隨機範圍（比例）；dur: 估計長度（秒，用於同時發聲計算）
  const EV = {};
  const ALIAS = { click: 'uiClick', bossAlarm: 'bossRoar', combo: 'combo', dismantleTower: 'dismantleTower' };
  // 合成環境音、舊跳躍音與落地音集中停用；跳躍聲只由 audio-manager 播放。
  const DISABLED_SYNTH = new Set([
    'thunder', 'bird', 'rain', 'wind', 'hub_sea', 'weatherShift', 'jump', 'land',
    'amb_bird_01', 'amb_hub_sea', 'amb_rain', 'amb_thunder', 'amb_wind', 'sfx_jump', 'sfx_land',
  ]);
  function isDisabled(name) {
    name = ALIAS[name] || name;
    return DISABLED_SYNTH.has(name) || (typeof name === 'string' && name.indexOf('amb_') === 0) ||
      !!(EV[name] && EV[name].bus === 'ambient');
  }
  function def(name, o) { EV[name] = Object.assign({ bus: 'combat', group: name, gap: 40, max: 3, jitter: 0, dur: 0.3 }, o); }

  const jit = (amt) => 1 + (Math.random() * 2 - 1) * amt;

  // ===== 玩家武器 =====
  def('rifle', { gap: 55, max: 3, jitter: 0.05, dur: 0.16, label: '步槍射擊', cat: '玩家武器', fn(v, t, o, k) {
    const f = 1 * k;
    nz({ t, dur: 0.045, vol: 0.42, freq: 3200 * f, freq2: 900, q: 0.9, out: v });
    fm({ f: 880 * f, f2: 220, ratio: 1.5, index: 1.2, indexEnd: 0.1, t, dur: 0.07, vol: 0.2, a: 0.001, out: v });
    sub({ t, f: 170, f2: 70, dur: 0.11, vol: 0.34, body: false, out: v });
  } });
  def('shotgun', { gap: 90, max: 2, jitter: 0.04, dur: 0.34, label: '霰彈槍', cat: '玩家武器', fn(v, t, o, k) {
    nz({ t, dur: 0.2, vol: 0.55, freq: 1900 * k, freq2: 260, q: 0.7, out: v });
    nz({ t: t + 0.01, dur: 0.05, vol: 0.3, freq: 5200, q: 1.5, out: v });
    sub({ t, f: 150, f2: 42, dur: 0.3, vol: 0.62, out: v });
    fm({ f: 260 * k, f2: 80, ratio: 0.5, index: 2.2, indexEnd: 0.2, t, dur: 0.16, vol: 0.18, out: v, filter: { freq: 1800, freq2: 300 } });
  } });
  def('sniper', { gap: 110, max: 2, jitter: 0.03, dur: 0.45, label: '狙擊槍', cat: '玩家武器', fn(v, t, o, k) {
    nz({ t, dur: 0.07, vol: 0.5, freq: 6000 * k, freq2: 1200, q: 1.1, out: v });
    fm({ f: 1500 * k, f2: 180, ratio: 3.01, index: 1.4, indexEnd: 0.05, t, dur: 0.22, vol: 0.2, out: v });
    sub({ t, f: 190, f2: 40, dur: 0.4, vol: 0.6, out: v });
    chime({ f: penta(9), t: t + 0.03, dur: 0.3, vol: 0.05, out: v });
  } });
  def('reload', { bus: 'ui', gap: 200, max: 1, dur: 0.5, label: '換彈', cat: '玩家武器', fn(v, t) {
    nz({ t, dur: 0.035, vol: 0.3, freq: 2600, q: 3, out: v });
    pluck({ f: penta(2), t: t + 0.005, dur: 0.08, vol: 0.12, out: v });
    nz({ t: t + 0.18, dur: 0.04, vol: 0.32, freq: 1700, q: 3, out: v });
    pluck({ f: penta(1), t: t + 0.185, dur: 0.08, vol: 0.12, out: v });
    nz({ t: t + 0.36, dur: 0.03, vol: 0.3, freq: 3600, q: 4, out: v });
    chime({ f: penta(6), t: t + 0.365, dur: 0.16, vol: 0.12, out: v });
  } });
  def('melee', { gap: 70, max: 3, jitter: 0.06, dur: 0.2, label: '近戰揮擊', cat: '玩家武器', fn(v, t, o, k) {
    nz({ t, dur: 0.16, vol: 0.8, freq: 700 * k, freq2: 4200 * k, q: 1.6, out: v });
    fm({ f: 600 * k, f2: 1800 * k, ratio: 1.41, index: 0.6, indexEnd: 0.1, t, dur: 0.12, vol: 0.06, out: v });
  } });

  // ===== 20261229i 武器專屬打擊音（全部短促 ≤0.22s，無長音；共用 whHit 群組節流避免大量命中爆音）=====
  const WH = { group: 'whHit', gap: 45, max: 3, jitter: 0.05, cat: '武器打擊' };
  def('whStick', { ...WH, dur: 0.12, label: '小木棒命中（咚・木頭敲擊）', fn(v, t, o, k) {
    nz({ t, dur: 0.025, vol: 0.35, freq: 1500 * k, freq2: 600, q: 1.2, out: v });
    osc({ f: 240 * k, f2: 120 * k, t, dur: 0.09, vol: 0.42, a: 0.001, type: 'triangle', out: v });
    fm({ f: 520 * k, f2: 300 * k, ratio: 1.7, index: 0.8, indexEnd: 0.05, t, dur: 0.05, vol: 0.1, out: v });
  } });
  def('whCannon', { ...WH, dur: 0.22, label: '手砲命中（轟・爆裂）', fn(v, t, o, k) {
    nz({ t, dur: 0.18, vol: 0.5, freq: 1800 * k, freq2: 180, q: 0.7, filter: 'lowpass', out: v });
    sub({ t, f: 130 * k, f2: 42, dur: 0.2, vol: 0.5, out: v });
    nz({ t, dur: 0.03, vol: 0.3, freq: 4200, q: 1.0, out: v });
  } });
  def('whBomb', { ...WH, dur: 0.2, label: '燃燒炸彈命中（砰・悶爆）', fn(v, t, o, k) {
    nz({ t, dur: 0.15, vol: 0.42, freq: 1100 * k, freq2: 220, q: 0.8, filter: 'lowpass', out: v });
    sub({ t, f: 170 * k, f2: 60, dur: 0.16, vol: 0.4, out: v });
    nz({ t: t + 0.03, dur: 0.08, vol: 0.12, freq: 3200, freq2: 1800, q: 0.9, out: v });
  } });
  def('whStaff', { ...WH, dur: 0.1, label: '召喚小蟲咬擊（喀・輕咬）', fn(v, t, o, k) {
    nz({ t, dur: 0.018, vol: 0.28, freq: 3600 * k, q: 2.2, out: v });
    nz({ t: t + 0.028, dur: 0.018, vol: 0.22, freq: 3000 * k, q: 2.2, out: v });
    osc({ f: 900 * k, f2: 520 * k, t, dur: 0.05, vol: 0.12, a: 0.001, type: 'square', filter: { type: 'lowpass', freq: 2400 }, out: v });
  } });
  def('whCrossbow', { ...WH, dur: 0.12, label: '毒爆弩命中（噗・弩箭入肉）', fn(v, t, o, k) {
    nz({ t, dur: 0.05, vol: 0.4, freq: 900 * k, freq2: 300, q: 1.0, filter: 'lowpass', out: v });
    osc({ f: 320 * k, f2: 110 * k, t, dur: 0.07, vol: 0.32, a: 0.001, type: 'sine', out: v });
    nz({ t: t + 0.02, dur: 0.06, vol: 0.1, freq: 2600, freq2: 1200, q: 1.4, out: v });
  } });
  def('whSword', { ...WH, dur: 0.2, label: '龍鱗重劍命中（鏘・金屬）', fn(v, t, o, k) {
    const heavy = o && o.heavy ? 1 : 0;
    nz({ t, dur: 0.03, vol: 0.3, freq: 5200, q: 1.2, out: v });
    fm({ f: (heavy ? 1500 : 1850) * k, ratio: 2.76, index: 1.2, indexEnd: 0.05, t, dur: heavy ? 0.19 : 0.14, vol: heavy ? 0.26 : 0.2, out: v });
    fm({ f: (heavy ? 2260 : 2790) * k, ratio: 5.4, index: 0.6, indexEnd: 0.02, t, dur: 0.1, vol: 0.08, out: v });
    if (heavy) sub({ t, f: 140, f2: 60, dur: 0.14, vol: 0.32, body: false, out: v });
  } });
  def('whShield', { ...WH, dur: 0.2, label: '龍鱗盾反擊（噹・盾擊）', fn(v, t, o, k) {
    nz({ t, dur: 0.035, vol: 0.36, freq: 2200 * k, freq2: 700, q: 0.9, out: v });
    fm({ f: 420 * k, ratio: 1.41, index: 1.6, indexEnd: 0.1, t, dur: 0.18, vol: 0.3, out: v });
    sub({ t, f: 120, f2: 55, dur: 0.15, vol: 0.36, body: false, out: v });
  } });
  def('whAmp', { ...WH, dur: 0.16, label: '增幅法器命中（叮・柔和水晶）', fn(v, t, o, k) {
    chime({ f: 1320 * k, t, dur: 0.15, vol: 0.16, bright: 0.7, out: v });
    chime({ f: 1980 * k, t: t + 0.018, dur: 0.11, vol: 0.08, bright: 0.5, out: v });
  } });
  def('whBoomerang', { ...WH, dur: 0.16, label: '光刃迴力標命中（咻—鏘）', fn(v, t, o, k) {
    nz({ t, dur: 0.07, vol: 0.2, freq: 1800 * k, freq2: 5200 * k, q: 2.0, out: v });
    fm({ f: 2100 * k, ratio: 3.1, index: 0.9, indexEnd: 0.04, t: t + 0.035, dur: 0.11, vol: 0.18, out: v });
  } });
  def('whBow', { ...WH, dur: 0.14, label: '疾風長弓命中（篤・箭矢）', fn(v, t, o, k) {
    const heavy = o && o.heavy ? 1 : 0;
    nz({ t, dur: 0.03, vol: 0.32, freq: 2800 * k, freq2: 900, q: 1.1, out: v });
    osc({ f: (heavy ? 380 : 520) * k, f2: (heavy ? 140 : 220) * k, t, dur: heavy ? 0.11 : 0.07, vol: heavy ? 0.36 : 0.26, a: 0.001, type: 'triangle', out: v });
    if (heavy) nz({ t, dur: 0.09, vol: 0.16, freq: 1400, freq2: 400, q: 0.8, out: v });
  } });
  def('whSpear', { ...WH, dur: 0.16, label: '寒霜長槍命中（冰裂突刺）', fn(v, t, o, k) {
    nz({ t, dur: 0.025, vol: 0.26, freq: 1200 * k, freq2: 500, q: 1.0, out: v });
    nz({ t: t + 0.012, dur: 0.05, vol: 0.2, freq: 6400 * k, freq2: 4200, q: 3.0, filter: 'highpass', out: v });
    fm({ f: 3100 * k, f2: 2400 * k, ratio: 2.2, index: 0.7, indexEnd: 0.03, t: t + 0.015, dur: 0.1, vol: 0.1, out: v });
    osc({ f: 260 * k, f2: 150 * k, t, dur: 0.07, vol: 0.2, a: 0.001, type: 'sine', out: v });
  } });

  // ===== 命中 / 死亡 =====
  def('hit', { gap: 55, max: 3, jitter: 0.07, dur: 0.14, label: '命中', cat: '戰鬥回饋', fn(v, t, o, k) {
    nz({ t, dur: 0.04, vol: 0.3, freq: 2400 * k, freq2: 700, q: 1.0, out: v });
    fm({ f: 420 * k, f2: 150, ratio: 1, index: 1.8, indexEnd: 0.1, t, dur: 0.09, vol: 0.26, out: v });
    sub({ t, f: 150, f2: 80, dur: 0.08, vol: 0.2, body: false, out: v });
  } });
  def('headshot', { gap: 75, max: 2, dur: 0.45, combo: 'kill', label: '爆頭 / 暴擊', cat: '戰鬥回饋', fn(v, t, o, k) {
    nz({ t, dur: 0.03, vol: 0.22, freq: 5000, q: 2, out: v });
    chime({ f: penta(8 + k), t, dur: 0.42, vol: 0.24, out: v });
    chime({ f: penta(11 + k), t: t + 0.045, dur: 0.34, vol: 0.14, out: v });
    sub({ t, f: 160, f2: 70, dur: 0.12, vol: 0.25, body: false, out: v });
  } });
  def('mobDeath', { gap: 50, max: 4, jitter: 0.05, dur: 0.3, combo: 'kill', label: '怪物死亡（連殺升調）', cat: '戰鬥回饋', fn(v, t, o, k, cs) {
    nz({ t, dur: 0.12, vol: 0.3, freq: 1800 * k, freq2: 300, q: 0.9, out: v });
    fm({ f: penta(3) * k, f2: penta(1) * k, ratio: 2, index: 1.5, indexEnd: 0.1, t, dur: 0.14, vol: 0.16, out: v });
    sub({ t, f: 140, f2: 55, dur: 0.18, vol: 0.32, body: false, out: v });
    chime({ f: penta(5 + cs), t: t + 0.04, dur: 0.26, vol: 0.12, out: v });
  } });
  def('coin', { bus: 'ui', gap: 45, max: 4, dur: 0.32, combo: 'coin', label: '金幣（連撿升調）', cat: '戰鬥回饋', fn(v, t, o, k, cs) {
    const a = penta(7 + cs), b = penta(9 + cs);
    chime({ f: a, t, dur: 0.1, vol: 0.2, bright: 1.1, out: v });
    chime({ f: b, t: t + 0.055, dur: 0.3, vol: 0.2, bright: 1.1, out: v });
  } });
  def('coinPickup', { bus: 'ui', group: 'coinPickup', gap: 75, max: 2, dur: 0.2, label: '撿取地上金幣', cat: '戰鬥回饋', fn(v, t, o, k) {
    chime({ f: 1568, t, dur: 0.08, vol: 0.17, bright: 1.2, out: v });
    chime({ f: 2093, t: t + 0.045, dur: 0.15, vol: 0.16, bright: 1.2, out: v });
  } });
  def('coinPickupBig', { bus: 'ui', group: 'coinPickup', gap: 75, max: 2, dur: 0.3, label: '撿取大量金幣', cat: '戰鬥回饋', fn(v, t, o, k) {
    chime({ f: 1319, t, dur: 0.1, vol: 0.18, bright: 1.2, out: v });
    chime({ f: 1760, t: t + 0.06, dur: 0.12, vol: 0.17, bright: 1.2, out: v });
    chime({ f: 2349, t: t + 0.12, dur: 0.18, vol: 0.15, bright: 1.2, out: v });
  } });
  def('rewardPop', { bus: 'ui', gap: 55, max: 4, dur: 0.22, label: '結算獎勵彈出', cat: '介面', fn(v, t, o) {
    const idx = Math.max(0, Math.min(10, Number(o && o.index) || 0));
    const f1 = penta(6 + idx);
    const f2 = penta(8 + idx);
    chime({ f: f1, t, dur: 0.08, vol: 0.18, bright: 1.25, out: v });
    chime({ f: f2, t: t + 0.045, dur: 0.16, vol: 0.16, bright: 1.3, out: v });
  } });
  def('hurt', { gap: 120, max: 2, jitter: 0.04, dur: 0.26, label: '玩家受傷', cat: '戰鬥回饋', fn(v, t, o, k) {
    fm({ f: 300 * k, f2: 120, ratio: 0.5, index: 3, indexEnd: 0.4, t, dur: 0.2, vol: 0.26, out: v, filter: { freq: 2200, freq2: 500 } });
    sub({ t, f: 130, f2: 60, dur: 0.2, vol: 0.34, out: v });
    nz({ t, dur: 0.08, vol: 0.18, freq: 900, q: 1, out: v });
  } });
  def('coreHit', { gap: 140, max: 2, dur: 0.7, label: '核心被攻擊警報', cat: '戰鬥回饋', fn(v, t) {
    sub({ t, f: 110, f2: 36, dur: 0.5, vol: 0.62, out: v });
    fm({ f: penta(7, 74), f2: penta(5, 74), ratio: 1.41, index: 1.2, indexEnd: 0.3, t, dur: 0.22, vol: 0.14, out: v });
    fm({ f: penta(5, 74), f2: penta(3, 74), ratio: 1.41, index: 1.2, indexEnd: 0.3, t: t + 0.24, dur: 0.26, vol: 0.14, out: v });
    nz({ t, dur: 0.2, vol: 0.2, freq: 1600, freq2: 200, q: 1, out: v });
  } });
  def('freeze', { gap: 150, max: 2, jitter: 0.03, dur: 0.7, label: '凍結 / 冬天塔寒潮', cat: '戰鬥回饋', fn(v, t, o, k) {
    nz({ t, dur: 0.5, vol: 0.14, freq: 7000, freq2: 2500, q: 0.8, filter: 'highpass', a: 0.05, out: v });
    [10, 12, 11, 13].forEach((s, i) => chime({ f: penta(s) * k, t: t + i * 0.06, dur: 0.4, vol: 0.1, bright: 1.3, ratio: 1.41, out: v }));
    fm({ f: penta(5, 50), t, dur: 0.6, vol: 0.12, a: 0.08, ratio: 2, index: 0.4, indexEnd: 0.1, out: v });
  } });

  // ===== 防禦塔 =====
  const TOWER_FN = {
    mg(v, t, o, k) { // 機槍：短促 FM 電子「噠」＋細小機械 click
      nz({ t, dur: 0.025, vol: 0.26, freq: 4200 * k, freq2: 1500, q: 1.2, out: v });
      fm({ f: 1250 * k, f2: 520, ratio: 2, index: 1.1, indexEnd: 0.05, t, dur: 0.055, vol: 0.2, a: 0.001, out: v });
      sub({ t, f: 190, f2: 95, dur: 0.06, vol: 0.2, body: false, out: v });
    },
    bow(v, t, o, k) { pluck({ f: 520 * k, f2: 300 * k, t, dur: 0.16, vol: 0.24, index: 2.2, out: v }); nz({ t, dur: 0.05, vol: 0.12, freq: 3000, freq2: 1200, q: 1.5, out: v }); },
    ice(v, t, o, k) { // 寒冰：玻璃質 FM 上行閃光
      fm({ f: penta(8) * k, f2: penta(11) * k, ratio: 1.41, index: 1.4, indexEnd: 0.2, t, dur: 0.2, vol: 0.16, a: 0.004, out: v });
      chime({ f: penta(12) * k, t: t + 0.03, dur: 0.22, vol: 0.07, bright: 1.3, ratio: 1.41, out: v });
      nz({ t, dur: 0.12, vol: 0.08, freq: 8000, freq2: 4000, filter: 'highpass', out: v });
    },
    cannon(v, t, o, k) { // 加農砲：厚重子低音＋爆裂噪音
      sub({ t, f: 140 * k, f2: 34, dur: 0.42, vol: 0.7, out: v });
      nz({ t, dur: 0.26, vol: 0.42, freq: 1400, freq2: 120, q: 0.7, filter: 'lowpass', out: v });
      fm({ f: 220 * k, f2: 60, ratio: 0.5, index: 3, indexEnd: 0.3, t, dur: 0.2, vol: 0.2, out: v, filter: { freq: 1500, freq2: 200 } });
    },
    flamethrower(v, t, o, k) { // 噴火：粉紅噪音「呼」＋低頻 FM 咆哮
      nz({ t, dur: 0.26, vol: 0.34, pink: true, freq: 900 * k, freq2: 1800, q: 0.8, a: 0.03, out: v });
      fm({ f: 95 * k, ratio: 0.5, index: 2.5, indexEnd: 1.2, t, dur: 0.24, vol: 0.16, a: 0.02, out: v, filter: { freq: 700 } });
    },
    tesla(v, t, o, k) { // 雷電塔：柔和清脆高壓電弧＋微火花
      fm({ f: 1280 * k, f2: 640 * k, ratio: 5.5, index: 1.8, indexEnd: 0.25, t, dur: 0.16, vol: 0.13, a: 0.003, out: v, filter: { type: 'bandpass', freq: 2900, q: 1.4 } });
      for (let i = 0; i < 3; i++) nz({ t: t + i * 0.034 + Math.random() * 0.008, dur: 0.016, vol: 0.15, freq: 4200 + Math.random() * 2200, q: 3.2, out: v });
      chime({ f: penta(10) * k, t: t + 0.015, dur: 0.12, vol: 0.06, bright: 1.15, out: v });
      osc({ f: 115, f2: 58, t, dur: 0.11, vol: 0.14, out: v });
    },
    sniper(v, t, o, k) { // 狙擊雷射：下掃雷射「啾」＋鎖定叮
      fm({ f: 2600 * k, f2: 380, ratio: 1, index: 0.9, indexEnd: 0.1, t, dur: 0.26, vol: 0.18, a: 0.002, out: v });
      osc({ f: 5200 * k, f2: 760, t, dur: 0.2, vol: 0.05, out: v });
      sub({ t, f: 160, f2: 55, dur: 0.22, vol: 0.3, body: false, out: v });
    },
    sky_cannon(v, t, o) { EV.skyLock.fn(v, t, o, 1); },
    charm(v, t, o, k) { // 迷惑塔：空靈心靈波動雙聲部＋浮游泛音
      fm({ f: penta(6) * k, f2: penta(7) * k, ratio: 1, index: 0.7, indexEnd: 0.2, t, dur: 0.36, vol: 0.12, a: 0.03, out: v, detune: 9 });
      fm({ f: penta(8) * k, f2: penta(9) * k, ratio: 1, index: 0.7, indexEnd: 0.2, t: t + 0.05, dur: 0.36, vol: 0.10, a: 0.03, out: v, detune: -9 });
      chime({ f: penta(11) * k, t: t + 0.10, dur: 0.28, vol: 0.06, bright: 0.9, out: v });
      chime({ f: penta(13) * k, t: t + 0.17, dur: 0.24, vol: 0.04, bright: 0.85, out: v });
    },
    aura(v, t, o, k) { // 光環塔：溫暖水晶共鳴三和弦
      fm({ f: penta(2) * k, ratio: 2, index: 0.4, indexEnd: 0.08, t, dur: 0.48, vol: 0.09, a: 0.06, out: v });
      fm({ f: penta(4) * k, ratio: 2, index: 0.4, indexEnd: 0.08, t: t + 0.05, dur: 0.48, vol: 0.08, a: 0.06, out: v });
      fm({ f: penta(7) * k, ratio: 2, index: 0.35, indexEnd: 0.08, t: t + 0.10, dur: 0.45, vol: 0.07, a: 0.06, out: v });
      chime({ f: penta(11) * k, t: t + 0.14, dur: 0.34, vol: 0.055, bright: 1.05, out: v });
    },
    summoner(v, t, o, k) { // 召喚：傳送門上揚＋亮音
      fm({ f: 220 * k, f2: 880 * k, ratio: 3, index: 1.2, indexEnd: 0.2, t, dur: 0.26, vol: 0.14, a: 0.02, out: v });
      nz({ t, dur: 0.22, vol: 0.1, freq: 1200, freq2: 5000, q: 1.4, a: 0.04, out: v });
      chime({ f: penta(7), t: t + 0.2, dur: 0.26, vol: 0.1, out: v });
    },
    miner(v, t, o, k) { // 挖礦塔：清脆敲礦＋金幣入帳叮噹
      nz({ t, dur: 0.025, vol: 0.2, freq: 3200, q: 3.2, out: v });
      fm({ f: 760 * k, ratio: 1.41, index: 2.1, indexEnd: 0.1, t, dur: 0.14, vol: 0.17, out: v });
      chime({ f: penta(8) * k, t: t + 0.06, dur: 0.16, vol: 0.12, bright: 1.1, out: v });
      chime({ f: penta(10) * k, t: t + 0.115, dur: 0.22, vol: 0.13, bright: 1.15, out: v });
    },
    barracks(v, t, o, k) { // 英雄塔：軍鼓式電子擊
      nz({ t, dur: 0.08, vol: 0.24, freq: 1800, freq2: 500, q: 1, out: v });
      sub({ t, f: 200, f2: 90, dur: 0.14, vol: 0.34, out: v });
      pluck({ f: penta(2) * k, t: t + 0.02, dur: 0.1, vol: 0.1, out: v });
    },
    spikes(v, t, o, k) { // 地刺：短促穿刺
      nz({ t, dur: 0.035, vol: 0.5, freq: 3500 * k, freq2: 1200, q: 2, out: v });
      fm({ f: 900 * k, f2: 260, ratio: 3.5, index: 1.6, indexEnd: 0.1, t, dur: 0.08, vol: 0.18, out: v });
    },
  };
  const TOWER_LABEL = { mg: '機槍塔', bow: '弓箭塔（預設物理）', ice: '寒冰塔', cannon: '加農砲', flamethrower: '噴火槍', tesla: '磁暴雷電塔', sniper: '狙擊雷射塔', sky_cannon: '天空砲（鎖定）', charm: '迷惑塔', aura: '光環輔助塔', summoner: '召喚塔', miner: '挖礦塔', barracks: '英雄塔', spikes: '地刺' };
  function towerCat(tt) { return TOWER_FN[tt] ? tt : 'bow'; }
  def('towerShot', { gap: 0, max: 99, jitter: 0.045, dur: 0.3, label: '防禦塔開火', cat: '防禦塔', fn(v, t, o, k) {
    const c = towerCat(o && o.towerType);
    TOWER_FN[c](v, t, o || {}, k);
  } });
  const TOWER_DUR = { mg: 0.07, bow: 0.18, spikes: 0.1, ice: 0.24, tesla: 0.18, flamethrower: 0.28, cannon: 0.45, sniper: 0.3 };
  // 各塔限流設定（群組 = tower_<cat>）
  const TOWER_LIMIT = { mg: [50, 3], bow: [60, 3], ice: [70, 3], cannon: [90, 2], flamethrower: [110, 2], tesla: [70, 3], sniper: [100, 2], sky_cannon: [120, 2], charm: [120, 2], aura: [250, 1], summoner: [150, 2], miner: [150, 2], barracks: [120, 2], spikes: [80, 3] };

  // ===== 屬性連攜 =====
  const COMBO_FN = {
    frost(v, t) {
      nz({ t, dur: 0.3, vol: 0.26, freq: 6000, freq2: 1800, q: 0.9, out: v });
      [9, 11, 13, 12].forEach((s, i) => chime({ f: penta(s), t: t + i * 0.035, dur: 0.36, vol: 0.13, bright: 1.3, ratio: 1.41, out: v }));
      sub({ t, f: 150, f2: 50, dur: 0.25, vol: 0.36, out: v });
    },
    thunder(v, t) {
      fm({ f: 1800, f2: 300, ratio: 6.7, index: 3, indexEnd: 0.5, t, dur: 0.3, vol: 0.18, out: v, filter: { type: 'bandpass', freq: 3000, freq2: 900, q: 1 } });
      for (let i = 0; i < 5; i++) nz({ t: t + i * 0.04, dur: 0.02, vol: 0.24, freq: 4000 + Math.random() * 4000, q: 3, out: v });
      sub({ t, f: 130, f2: 40, dur: 0.35, vol: 0.5, out: v });
      chime({ f: penta(10), t: t + 0.1, dur: 0.3, vol: 0.08, out: v });
    },
    boom(v, t) {
      sub({ t, f: 150, f2: 32, dur: 0.5, vol: 0.7, out: v });
      nz({ t, dur: 0.32, vol: 0.4, freq: 1600, freq2: 120, filter: 'lowpass', out: v });
      fm({ f: 300, f2: 70, ratio: 0.5, index: 3, indexEnd: 0.3, t, dur: 0.22, vol: 0.18, out: v });
      chime({ f: penta(5), t: t + 0.08, dur: 0.3, vol: 0.08, out: v });
    },
  };
  function comboCat(id) {
    if (id === 'frost_shatter' || id === 'brittle_barrage') return 'frost';
    if (id === 'overload' || id === 'conductive_snipe') return 'thunder';
    return 'boom';
  }
  def('combo', { gap: 110, max: 2, dur: 0.6, label: '屬性連攜', cat: '防禦塔', fn(v, t, o) { COMBO_FN[comboCat(o && o.comboId)](v, t); } });

  // ===== 天空砲 =====
  def('skyLock', { gap: 120, max: 2, dur: 0.3, label: '天空砲鎖定充能', cat: '防禦塔', fn(v, t, o) {
    const br = o && o.branch;
    if (br === 'b') { fm({ f: penta(9), f2: penta(13), ratio: 1, index: 0.6, indexEnd: 0.2, t, dur: 0.16, vol: 0.12, out: v }); chime({ f: penta(14), t: t + 0.08, dur: 0.14, vol: 0.06, out: v }); }
    else if (br === 'a') { [7, 8, 9].forEach((s, i) => pluck({ f: penta(s), t: t + i * 0.045, dur: 0.07, vol: 0.12, out: v })); }
    else { fm({ f: 340, f2: 920, ratio: 2, index: 1.0, indexEnd: 0.2, t, dur: 0.22, vol: 0.14, a: 0.02, out: v }); chime({ f: penta(11), t: t + 0.06, dur: 0.14, vol: 0.06, out: v }); }
  } });
  def('skyImpact', { gap: 110, max: 2, dur: 0.6, label: '天空砲軌道轟炸', cat: '防禦塔', fn(v, t, o) {
    const br = o && o.branch, vs = o && o.sub ? 0.6 : 1;
    if (br === 'b') {
      fm({ f: 2200, f2: 240, ratio: 1, index: 1.2, indexEnd: 0.1, t, dur: 0.34, vol: 0.18 * vs, out: v });
      sub({ t, f: 110, f2: 26, dur: 0.46, vol: 0.62 * vs, out: v });
      nz({ t, dur: 0.32, vol: 0.3 * vs, freq: 2600, freq2: 220, q: 1.2, out: v });
    } else if (br === 'a') {
      const n = o && o.sub ? 2 : 3;
      for (let i = 0; i < n; i++) { const tt = t + i * 0.075; sub({ t: tt, f: 125 - i * 12, f2: 30, dur: 0.3, vol: 0.5 * vs, out: v }); nz({ t: tt, dur: 0.22, vol: 0.26 * vs, freq: 1650, freq2: 110, filter: 'lowpass', out: v }); }
    } else {
      sub({ t, f: 112, f2: 26, dur: 0.46, vol: 0.64 * vs, out: v });
      fm({ f: 420, f2: 65, ratio: 0.5, index: 2.5, indexEnd: 0.3, t, dur: 0.22, vol: 0.16 * vs, out: v });
      nz({ t, dur: 0.34, vol: 0.32 * vs, freq: 1850, freq2: 90, filter: 'lowpass', out: v });
    }
  } });

  // ===== 鎚子 =====
  def('hammerSwing', { gap: 80, max: 2, jitter: 0.05, dur: 0.2, label: '強化鎚揮擊', cat: '升級錘', fn(v, t, o, k) {
    nz({ t, dur: 0.14, vol: 0.75, freq: 800 * k, freq2: 3000, q: 1.4, out: v });
    fm({ f: 300 * k, f2: 140, ratio: 1.41, index: 1.5, indexEnd: 0.1, t: t + 0.03, dur: 0.1, vol: 0.12, out: v });
  } });
  def('hammerUpgrade', { bus: 'ui', gap: 100, max: 2, dur: 0.6, combo: 'upgrade', label: '鎚子升級（升調）', cat: '建造升級', fn(v, t, o, k, cs) {
    const lv = clamp(fin(o && o.level, 2), 1, 10);
    const base = Math.min(4, Math.floor((lv - 1) / 2)) + cs;
    nz({ t, dur: 0.04, vol: 0.3, freq: 3200, q: 3, out: v });
    fm({ f: 900, f2: 500, ratio: 1.41, index: 2.2, indexEnd: 0.1, t, dur: 0.1, vol: 0.16, out: v });
    sub({ t, f: 170, f2: 70, dur: 0.12, vol: 0.3, body: false, out: v });
    [0, 2, 3, 5].forEach((s, i) => chime({ f: penta(base + s), t: t + 0.04 + i * 0.055, dur: 0.3, vol: 0.15, out: v }));
  } });
  def('hammerBranch', { bus: 'ui', gap: 140, max: 1, dur: 0.7, label: '分支進化', cat: '建造升級', fn(v, t) {
    [3, 5, 7].forEach((s, i) => { chime({ f: penta(s), t: t + i * 0.07, dur: 0.36, vol: 0.16, out: v }); chime({ f: penta(s + 5), t: t + i * 0.07 + 0.01, dur: 0.24, vol: 0.05, out: v }); });
    sub({ t, f: 140, f2: 60, dur: 0.2, vol: 0.26, out: v });
  } });
  def('hammerFail', { bus: 'ui', gap: 120, max: 1, dur: 0.3, label: '強化失敗', cat: '建造升級', fn(v, t) { EV.buildReject.fn(v, t); } });
  def('quickUpgrade', { bus: 'ui', gap: 80, max: 2, dur: 0.4, combo: 'upgrade', label: '快速升級（升調）', cat: '建造升級', fn(v, t, o, k, cs) {
    [4, 6, 8].forEach((s, i) => chime({ f: penta(s + cs), t: t + i * 0.05, dur: i === 2 ? 0.28 : 0.12, vol: 0.16, out: v }));
  } });

  // ===== 建造 =====
  def('placeTile', { gap: 55, max: 3, jitter: 0.05, dur: 0.2, label: '放置地板', cat: '建造升級', fn(v, t, o, k) {
    sub({ t, f: 190 * k, f2: 85, dur: 0.12, vol: 0.36, out: v });
    nz({ t, dur: 0.05, vol: 0.22, freq: 1100, q: 1.2, out: v });
    pluck({ f: penta(3) * k, t: t + 0.04, dur: 0.1, vol: 0.1, out: v });
  } });
  def('placeTower', { gap: 90, max: 2, dur: 0.45, label: '蓋防禦塔', cat: '建造升級', fn(v, t) {
    [0, 2, 4].forEach((s, i) => { const tt = t + i * 0.075; nz({ t: tt, dur: 0.03, vol: 0.24, freq: 1400 + i * 600, q: 2.5, out: v }); pluck({ f: penta(s + 1), t: tt, dur: 0.12, vol: 0.16, out: v }); });
    sub({ t, f: 150, f2: 60, dur: 0.18, vol: 0.32, out: v });
    chime({ f: penta(7), t: t + 0.22, dur: 0.26, vol: 0.1, out: v });
  } });
  def('dismantleTower', { gap: 90, max: 2, dur: 0.4, label: '拆防禦塔', cat: '建造升級', fn(v, t) {
    [4, 2, 0].forEach((s, i) => { const tt = t + i * 0.07; nz({ t: tt, dur: 0.03, vol: 0.2, freq: 2200 - i * 500, q: 2.5, out: v }); pluck({ f: penta(s + 1), t: tt, dur: 0.12, vol: 0.15, out: v }); });
    nz({ t: t + 0.2, dur: 0.16, vol: 0.18, freq: 900, freq2: 250, filter: 'lowpass', out: v });
    sub({ t: t + 0.2, f: 130, f2: 50, dur: 0.18, vol: 0.3, out: v });
  } });
  // ===== 4 向分支星盤專屬音效 =====
  def('starInspect', { bus: 'ui', gap: 55, max: 3, dur: 0.16, label: '星盤節點檢視輕觸', cat: 'UI 介面', fn(v, t) {
    pluck({ f: penta(6), f2: penta(7), t, dur: 0.07, vol: 0.13, index: 1.2, out: v });
    chime({ f: penta(10), t: t + 0.015, dur: 0.12, vol: 0.08, bright: 1.0, out: v });
  } });
  def('starUnlock', { bus: 'ui', gap: 110, max: 2, dur: 0.56, label: '星盤升級／解鎖分支', cat: 'UI 介面', fn(v, t) {
    [5, 7, 9, 12].forEach((deg, i) => {
      chime({ f: penta(deg), t: t + i * 0.055, dur: 0.26 + i * 0.04, vol: 0.14 - i * 0.01, bright: 1.1, out: v });
    });
    fm({ f: penta(5), f2: penta(9), ratio: 2, index: 0.5, indexEnd: 0.1, t, dur: 0.26, vol: 0.08, a: 0.015, out: v });
  } });
  def('starReset', { bus: 'ui', gap: 180, max: 1, dur: 0.5, label: '星盤免費重置回流', cat: 'UI 介面', fn(v, t) {
    [10, 7, 5, 2].forEach((deg, i) => {
      chime({ f: penta(deg), t: t + i * 0.055, dur: 0.22, vol: 0.11, bright: 0.95, out: v });
    });
    nz({ t, dur: 0.22, vol: 0.08, freq: 2400, freq2: 650, q: 1.4, a: 0.02, out: v });
  } });
    def('buildReject', { bus: 'ui', gap: 140, max: 1, dur: 0.3, label: '無法建造 / 錯誤', cat: 'UI 介面', fn(v, t) {
    fm({ f: 196, f2: 185, ratio: 0.5, index: 1.6, indexEnd: 0.8, t, dur: 0.09, vol: 0.2, out: v, filter: { freq: 1400 } });
    fm({ f: 147, f2: 138, ratio: 0.5, index: 1.6, indexEnd: 0.8, t: t + 0.1, dur: 0.13, vol: 0.2, out: v, filter: { freq: 1200 } });
  } });

  // ===== 三選一 / 波次 =====
  def('draftOpen', { bus: 'ui', gap: 300, max: 1, dur: 0.8, label: '三選一開卡', cat: '三選一 / 波次', fn(v, t) {
    [0, 2, 4].forEach((s, i) => fm({ f: penta(s), ratio: 1, index: 0.5, indexEnd: 0.1, t: t + i * 0.015, dur: 0.55, vol: 0.07, a: 0.03, out: v }));
    nz({ t, dur: 0.35, vol: 0.06, freq: 1800, freq2: 6500, q: 1.2, a: 0.05, out: v });
    [5, 7, 9].forEach((s, i) => { const tt = t + 0.06 + i * 0.09; nz({ t: tt, dur: 0.045, vol: 0.08, freq: 4000, filter: 'highpass', out: v }); chime({ f: penta(s), t: tt, dur: 0.24, vol: 0.15, out: v }); });
    chime({ f: penta(10), t: t + 0.33, dur: 0.4, vol: 0.05, out: v });
  } });
  def('draftPick', { bus: 'ui', gap: 150, max: 1, dur: 0.8, combo: 'draft', label: '三選一選卡（升調）', cat: '三選一 / 波次', fn(v, t, o, k, cs) {
    const rar = (o && o.rarity) || 'common';
    sub({ t, f: 150, f2: 65, dur: 0.22, vol: 0.34, out: v });
    [2, 4, 7].forEach((s, i) => chime({ f: penta(s + cs), t: t + i * 0.055, dur: 0.3, vol: 0.18, out: v }));
    if (rar !== 'common') [9, 10, 12].forEach((s, i) => chime({ f: penta(s + cs), t: t + 0.17 + i * 0.05, dur: 0.32, vol: 0.07, bright: 1.2, out: v }));
    if (rar === 'legendary' || rar === 'mythic') { [13, 14].forEach((s, i) => chime({ f: penta(s), t: t + 0.3 + i * 0.06, dur: 0.38, vol: 0.05, out: v })); nz({ t: t + 0.16, dur: 0.3, vol: 0.04, freq: 6000, filter: 'highpass', out: v }); }
  } });
  def('seedCountdown', { bus: 'ui', gap: 200, max: 1, dur: 0.2, label: '開戰倒數', cat: '三選一 / 波次', fn(v, t, o) {
    const n = fin(o && o.n, 3);
    chime({ f: n <= 1 ? penta(7) : penta(5), t, dur: 0.18, vol: 0.18, out: v });
  } });
  def('seedGo', { bus: 'ui', gap: 500, max: 1, dur: 0.8, label: '開戰 GO', cat: '三選一 / 波次', fn(v, t) {
    [0, 2, 4, 5].forEach((s, i) => chime({ f: penta(s), t: t + i * 0.06, dur: 0.3, vol: 0.16, out: v }));
    sub({ t: t + 0.18, f: 130, f2: 55, dur: 0.3, vol: 0.36, out: v });
    chime({ f: penta(10), t: t + 0.24, dur: 0.4, vol: 0.06, out: v });
  } });
  def('earlyWave', { bus: 'ui', gap: 200, max: 1, dur: 0.6, label: '提前開波', cat: '三選一 / 波次', fn(v, t) {
    fm({ f: 220, f2: 880, ratio: 2, index: 1.2, indexEnd: 0.2, t, dur: 0.26, vol: 0.1, out: v });
    [2, 4, 6].forEach((s, i) => pluck({ f: penta(s), t: t + i * 0.06, dur: 0.1, vol: 0.12, out: v }));
    chime({ f: penta(9), t: t + 0.2, dur: 0.34, vol: 0.15, out: v });
  } });
  def('eventAlert', { bus: 'ui', gap: 180, max: 1, dur: 0.6, label: '隨機事件警報', cat: '三選一 / 波次', fn(v, t) {
    [7, 5, 7].forEach((s, i) => fm({ f: penta(s), ratio: 1, index: 1.4, indexEnd: 0.3, t: t + i * 0.13, dur: 0.12, vol: 0.16, out: v }));
    sub({ t, f: 120, f2: 60, dur: 0.3, vol: 0.26, out: v });
  } });
  def('weatherShift', { bus: 'ui', gap: 200, max: 1, dur: 0.9, label: '天氣變化', cat: '三選一 / 波次', fn(v, t) {
    nz({ t, dur: 0.7, vol: 0.1, pink: true, freq: 800, freq2: 4000, q: 1, a: 0.2, out: v });
    [4, 6, 8, 9].forEach((s, i) => chime({ f: penta(s), t: t + i * 0.1, dur: 0.45, vol: 0.1, out: v }));
  } });

  // ===== Boss / 勝負 =====
  def('bossRoar', { gap: 1500, max: 1, dur: 2.2, label: 'Boss 進場警報', cat: 'Boss / 勝負', fn(v, t) {
    for (let i = 0; i < 3; i++) {
      const tt = t + i * 0.42;
      fm({ f: 440, f2: 880, ratio: 1, index: 1.6, indexEnd: 0.6, t: tt, dur: 0.2, vol: 0.16, a: 0.01, out: v, filter: { freq: 3000 } });
      fm({ f: 880, f2: 440, ratio: 1, index: 1.6, indexEnd: 0.6, t: tt + 0.2, dur: 0.2, vol: 0.14, a: 0.005, out: v, filter: { freq: 3000 } });
      osc({ f: penta(0, 50), t: tt, dur: 0.4, vol: 0.08, type: 'triangle', out: v });
    }
    const ti = t + 1.26;
    sub({ t: ti, f: 120, f2: 28, dur: 0.9, vol: 0.75, out: v });
    fm({ f: 70, f2: 30, ratio: 0.5, index: 3, indexEnd: 1, t: ti, dur: 0.7, vol: 0.2, out: v, filter: { freq: 600 } });
    nz({ t: ti, dur: 0.5, vol: 0.26, freq: 900, freq2: 80, filter: 'lowpass', out: v });
  } });
  // 20261224d Boss 擊殺：乾脆的短電子擊破音（短促低頻 sine 下滑 0.15s＋短脆高音確認點），總長約 0.21s，無長尾音、不接勝利尾音
  def('bossKill', { gap: 800, max: 1, dur: 0.3, label: 'Boss 擊殺', cat: 'Boss / 勝負', fn(v, t) {
    osc({ f: 190, f2: 60, t, dur: 0.15, vol: 0.16, a: 0.003, type: 'sine', out: v });
    osc({ f: 95, f2: 50, t, dur: 0.10, vol: 0.05, a: 0.003, type: 'triangle', out: v });
    osc({ f: 1568, t: t + 0.11, dur: 0.09, vol: 0.07, a: 0.003, type: 'sine', out: v });
    osc({ f: 2093, t: t + 0.12, dur: 0.08, vol: 0.025, a: 0.003, type: 'triangle', out: v });
  } });
  // 20261224d 短促俐落的輕電子四連音：純 sine＋輕量 triangle，每顆短切，最後一顆不拉長，約 0.34 秒收尾，音量輕柔
  def('victory', { bus: 'ui', gap: 1000, max: 1, dur: 0.4, label: '勝利提示', cat: 'Boss / 勝負', fn(v, t) {
    const seq = [[4, 0], [5, 0.08], [7, 0.16], [9, 0.24]];
    for (const [si, d] of seq) {
      osc({ f: penta(si), t: t + d, dur: 0.10, vol: 0.07, a: 0.004, type: 'sine', out: v });
      osc({ f: penta(si), t: t + d, dur: 0.07, vol: 0.02, a: 0.004, type: 'triangle', out: v });
    }
  } });

  // ===== 掉落 / 物品 =====
  def('lootDrop', { gap: 90, max: 3, dur: 0.5, label: '掉寶落地', cat: '掉落 / 物品', fn(v, t) {
    [9, 11, 12].forEach((s, i) => chime({ f: penta(s), t: t + i * 0.07, dur: 0.26, vol: 0.12, out: v }));
  } });
  def('lootPickup', { bus: 'ui', gap: 70, max: 3, dur: 0.6, combo: 'loot', label: '撿取掉寶（升調）', cat: '掉落 / 物品', fn(v, t, o, k, cs) {
    const lv = clamp(fin(o && o.level, 1), 1, 5);
    const seq = [0, 2, 3, 5, 7].slice(0, Math.min(5, lv + 1));
    seq.forEach((s, i) => chime({ f: penta(s + cs + (lv >= 4 ? 2 : 0)), t: t + i * 0.055, dur: 0.24 + lv * 0.04, vol: 0.16, out: v }));
    if (lv >= 4) chime({ f: penta(12 + cs), t: t + 0.26, dur: 0.5, vol: 0.07, out: v });
  } });
  def('lootCharge', { bus: 'ui', gap: 150, max: 1, dur: 0.9, label: '開箱蓄力', cat: '掉落 / 物品', fn(v, t) {
    fm({ f: 180, f2: 1200, ratio: 2, index: 1.4, indexEnd: 0.3, t, dur: 0.7, vol: 0.12, a: 0.1, out: v });
    nz({ t, dur: 0.7, vol: 0.08, freq: 1500, freq2: 6000, q: 1.4, a: 0.3, out: v });
  } });
  def('lootBurst', { bus: 'ui', gap: 150, max: 1, dur: 1.2, label: '開箱爆發', cat: '掉落 / 物品', fn(v, t, o) { EV.airdropOpen.fn(v, t, o); } });
  def('airdropOpen', { gap: 140, max: 2, dur: 1.2, label: '空投 / 寶箱開啟', cat: '掉落 / 物品', fn(v, t, o) {
    const r = (o && o.rarity) || 'rare';
    sub({ t, f: 140, f2: 45, dur: 0.35, vol: 0.5, out: v });
    nz({ t, dur: 0.3, vol: 0.24, freq: 2400, freq2: 400, q: 1, out: v });
    const seq = r === 'mythic' || r === 'legendary' ? [2, 4, 5, 7, 9, 10, 12] : [2, 4, 5, 7, 9];
    seq.forEach((s, i) => chime({ f: penta(s), t: t + 0.08 + i * 0.06, dur: 0.4, vol: 0.13, out: v }));
  } });
  def('socketCore', { bus: 'ui', gap: 100, max: 2, dur: 0.8, label: '鑲嵌核心 / 確認', cat: '掉落 / 物品', fn(v, t) {
    [0, 2, 3, 5, 7].forEach((s, i) => { chime({ f: penta(s), t: t + i * 0.065, dur: 0.26, vol: 0.13, out: v }); });
    sub({ t, f: 140, f2: 70, dur: 0.14, vol: 0.2, body: false, out: v });
  } });
  def('oreBreak', { gap: 85, max: 3, jitter: 0.06, dur: 0.3, label: '礦石碎裂', cat: '掉落 / 物品', fn(v, t, o, k) {
    nz({ t, dur: 0.07, vol: 0.32, freq: 2600 * k, freq2: 700, q: 1.2, out: v });
    fm({ f: 620 * k, f2: 300, ratio: 1.41, index: 2.6, indexEnd: 0.1, t, dur: 0.18, vol: 0.18, out: v });
    chime({ f: penta(9) * k, t: t + 0.05, dur: 0.2, vol: 0.06, out: v });
  } });
  def('minerExtract', { gap: 120, max: 2, dur: 0.4, label: '挖礦塔產出', cat: '掉落 / 物品', fn(v, t, o) {
    EV.oreBreak.fn(v, t, o, 1);
    if (o && o.boosted) chime({ f: penta(10), t: t + 0.1, dur: 0.26, vol: 0.1, out: v });
    if (o && o.floor) chime({ f: penta(12), t: t + 0.16, dur: 0.26, vol: 0.08, out: v });
  } });

  // ===== 農場 =====
  def('plantSeed', { gap: 90, max: 2, jitter: 0.04, dur: 0.3, label: '播種', cat: '農場', fn(v, t, o, k) {
    nz({ t, dur: 0.08, vol: 0.16, pink: true, freq: 900, q: 1, out: v });
    pluck({ f: penta(3) * k, f2: penta(5) * k, t: t + 0.03, dur: 0.18, vol: 0.16, out: v });
  } });
  def('cropGrow', { gap: 100, max: 2, dur: 1.0, label: '作物成長', cat: '農場', fn(v, t, o) {
    const st = clamp(fin(o && o.stage, 2), 1, 4);
    [0, 2, 3, 5].forEach((s, i) => chime({ f: penta(s + st - 1), t: t + i * 0.075, dur: 0.3, vol: 0.12, out: v }));
    nz({ t: t + 0.02, dur: 0.25, vol: 0.05, freq: 1800, freq2: 3600, q: 1.5, a: 0.05, out: v });
    if (st >= 4) [5, 7, 8, 10, 12].forEach((s, i) => chime({ f: penta(s), t: t + 0.36 + i * 0.085, dur: 0.32, vol: 0.1, out: v }));
  } });
  def('harvestBurst', { bus: 'ui', gap: 120, max: 1, dur: 2.0, label: '豐收', cat: '農場', fn(v, t) {
    [10, 12, 11, 13, 12, 14, 13, 15].forEach((s, i) => chime({ f: penta(s), t: t + i * 0.055, dur: 0.28, vol: 0.1, out: v }));
    const t0 = t + 0.5;
    [[0, 2, 4], [1, 3, 5], [2, 4, 6], [5, 7, 9]].forEach((ch, k) => {
      ch.forEach((s) => fm({ f: penta(s), ratio: 1, index: 0.9, indexEnd: 0.2, t: t0 + k * 0.22, dur: k === 3 ? 1.0 : 0.24, vol: 0.07, a: 0.008, out: v }));
      osc({ f: penta(ch[0] - 5), t: t0 + k * 0.22, dur: k === 3 ? 1.0 : 0.24, vol: 0.08, type: 'triangle', out: v });
    });
  } });
  def('quotaGain', { bus: 'ui', gap: 90, max: 2, dur: 0.3, combo: 'loot', label: '地板配額增加', cat: '農場', fn(v, t, o, k, cs) {
    chime({ f: penta(6 + cs), t, dur: 0.12, vol: 0.14, out: v });
    chime({ f: penta(8 + cs), t: t + 0.06, dur: 0.22, vol: 0.14, out: v });
  } });

  // ===== 召喚 / 進化 =====
  def('allySummon', { gap: 150, max: 2, dur: 0.6, label: '召喚友軍', cat: '召喚 / 進化', fn(v, t, o) {
    const tier = (o && o.tier) || 'vanguard';
    fm({ f: 200, f2: 800, ratio: 3, index: 1.2, indexEnd: 0.2, t, dur: 0.26, vol: 0.13, a: 0.02, out: v });
    const seq = tier === 'champion' || tier === 'elite' ? [3, 5, 7, 8] : [3, 5, 7];
    seq.forEach((s, i) => chime({ f: penta(s), t: t + 0.18 + i * 0.06, dur: 0.3, vol: 0.12, out: v }));
  } });
  def('soldierEvolve', { bus: 'ui', gap: 150, max: 1, dur: 0.9, label: '士兵進化', cat: '召喚 / 進化', fn(v, t) {
    fm({ f: 160, f2: 640, ratio: 2, index: 1.4, indexEnd: 0.3, t, dur: 0.35, vol: 0.12, a: 0.04, out: v });
    [2, 4, 5, 7, 9].forEach((s, i) => chime({ f: penta(s), t: t + 0.25 + i * 0.06, dur: 0.36, vol: 0.12, out: v }));
    sub({ t: t + 0.25, f: 130, f2: 55, dur: 0.3, vol: 0.3, out: v });
  } });

  // ===== 場景演出 =====
  def('islandRise', { gap: 300, max: 1, dur: 2.0, label: '島嶼升起', cat: '場景演出', fn(v, t) {
    nz({ t, dur: 1.2, vol: 0.22, pink: true, freq: 300, freq2: 900, filter: 'lowpass', a: 0.3, out: v });
    sub({ t, f: 50, f2: 80, dur: 1.2, vol: 0.4, a: 0.3, body: false, out: v });
    [0, 2, 4, 5, 7].forEach((s, i) => chime({ f: penta(s), t: t + 0.9 + i * 0.08, dur: 0.5, vol: 0.1, out: v }));
  } });
  def('stageRiseWater', { gap: 120, max: 2, dur: 1.0, label: '舞台升起・破水', cat: '場景演出', fn(v, t, o) {
    const it = clamp(fin(o && o.intensity, 1), 0.2, 1.5);
    nz({ t, dur: 0.7, vol: 0.3 * it, pink: true, freq: 3000, freq2: 600, q: 0.7, a: 0.02, out: v });
    nz({ t: t + 0.05, dur: 0.3, vol: 0.12 * it, freq: 5000, freq2: 2000, q: 1.2, out: v });
    sub({ t, f: 100, f2: 40, dur: 0.4, vol: 0.3 * it, out: v });
  } });
  def('stageRiseRumble', { gap: 180, max: 2, dur: 1.4, label: '舞台升起・隆隆聲', cat: '場景演出', fn(v, t, o) {
    const it = clamp(fin(o && o.intensity, 1), 0.2, 1.5);
    nz({ t, dur: 1.2, vol: 0.3 * it, pink: true, freq: 160, filter: 'lowpass', a: 0.25, out: v });
    osc({ f: 42, f2: 58, t, dur: 1.2, vol: 0.45 * it, a: 0.25, out: v });
  } });
  def('stageCrystalBeam', { gap: 200, max: 2, dur: 1.2, label: '水晶光束', cat: '場景演出', fn(v, t) {
    fm({ f: 300, f2: 2400, ratio: 1, index: 0.8, indexEnd: 0.2, t, dur: 0.6, vol: 0.12, a: 0.1, out: v });
    [7, 9, 10, 12].forEach((s, i) => chime({ f: penta(s), t: t + 0.3 + i * 0.07, dur: 0.5, vol: 0.08, bright: 1.2, out: v }));
  } });
  def('pathReveal', { bus: 'ui', gap: 300, max: 1, dur: 0.9, label: '路線顯示', cat: '場景演出', fn(v, t) {
    [5, 6, 7, 8, 9].forEach((s, i) => pluck({ f: penta(s), t: t + i * 0.07, dur: 0.2, vol: 0.12, out: v }));
    nz({ t, dur: 0.5, vol: 0.04, freq: 3000, freq2: 7000, filter: 'highpass', a: 0.1, out: v });
  } });
  def('skySpireAwake', { gap: 600, max: 1, dur: 1.6, label: '天空尖塔甦醒', cat: '場景演出', fn(v, t) {
    fm({ f: 220, f2: 1760, ratio: 2, index: 1.0, indexEnd: 0.2, t, dur: 0.8, vol: 0.12, a: 0.15, out: v });
    [5, 7, 9, 10, 12].forEach((s, i) => chime({ f: penta(s), t: t + 0.5 + i * 0.08, dur: 0.6, vol: 0.1, bright: 1.2, out: v }));
    sub({ t: t + 0.5, f: 110, f2: 40, dur: 0.6, vol: 0.4, out: v });
  } });
  def('magmaSpireAwake', { gap: 600, max: 1, dur: 1.6, label: '岩漿尖塔甦醒', cat: '場景演出', fn(v, t) {
    sub({ t, f: 90, f2: 30, dur: 1.0, vol: 0.65, a: 0.05, out: v });
    fm({ f: 80, f2: 240, ratio: 0.5, index: 3, indexEnd: 1, t, dur: 0.9, vol: 0.2, a: 0.1, out: v, filter: { freq: 900, freq2: 300 } });
    nz({ t, dur: 0.9, vol: 0.24, pink: true, freq: 500, freq2: 150, filter: 'lowpass', a: 0.1, out: v });
    [0, 1, 3].forEach((s, i) => fm({ f: penta(s, 50), ratio: 1.41, index: 1.4, indexEnd: 0.3, t: t + 0.4 + i * 0.12, dur: 0.5, vol: 0.1, out: v }));
  } });
  def('magmaSplit', { gap: 70, max: 3, jitter: 0.06, dur: 0.5, label: '分裂 / 爆炸', cat: '場景演出', fn(v, t, o, k) {
    sub({ t, f: 150 * k, f2: 36, dur: 0.4, vol: 0.6, out: v });
    nz({ t, dur: 0.3, vol: 0.36, freq: 1500, freq2: 120, filter: 'lowpass', out: v });
    fm({ f: 280 * k, f2: 70, ratio: 0.5, index: 3, indexEnd: 0.4, t, dur: 0.2, vol: 0.16, out: v });
  } });

  // ===== 升級 / 成就 =====
  def('levelUp', { bus: 'ui', gap: 200, max: 1, dur: 1.2, label: '升級', cat: '升級 / 成就', fn(v, t, o) {
    sub({ t, f: 140, f2: 60, dur: 0.25, vol: 0.34, out: v });
    [0, 2, 4, 5, 7].forEach((s, i) => chime({ f: penta(s), t: t + i * 0.07, dur: 0.4, vol: 0.16, out: v }));
    if (o && o.milestone) [9, 10, 12].forEach((s, i) => chime({ f: penta(s), t: t + 0.4 + i * 0.07, dur: 0.5, vol: 0.1, bright: 1.2, out: v }));
    [0, 2, 4].forEach((s) => fm({ f: penta(s - 5), ratio: 1, index: 0.5, indexEnd: 0.1, t: t + 0.35, dur: 0.7, vol: 0.05, a: 0.05, out: v }));
  } });
  def('masteryLevelUp', { bus: 'ui', gap: 150, max: 1, dur: 1.0, label: '熟練度升級', cat: '升級 / 成就', fn(v, t, o) {
    const lv = clamp(fin(o && o.level, 2), 1, 10);
    const b = Math.min(3, Math.floor(lv / 3));
    [2, 4, 5, 7].forEach((s, i) => chime({ f: penta(s + b), t: t + i * 0.065, dur: 0.36, vol: 0.15, out: v }));
    pluck({ f: penta(b - 5), t, dur: 0.2, vol: 0.12, out: v });
  } });
  def('achieveUnlock', { bus: 'ui', gap: 180, max: 1, dur: 1.2, label: '成就解鎖', cat: '升級 / 成就', fn(v, t) {
    [5, 7, 9].forEach((s, i) => chime({ f: penta(s), t: t + i * 0.08, dur: 0.4, vol: 0.15, out: v }));
    [7, 9, 10, 12].forEach((s) => chime({ f: penta(s), t: t + 0.28, dur: 0.8, vol: 0.07, bright: 1.2, out: v }));
  } });
  def('medalEquip', { bus: 'ui', gap: 60, max: 2, dur: 0.4, label: '配戴勳章', cat: '升級 / 成就', fn(v, t) {
    nz({ t, dur: 0.025, vol: 0.2, freq: 3500, q: 3, out: v });
    chime({ f: penta(7), t: t + 0.01, dur: 0.2, vol: 0.14, out: v });
    chime({ f: penta(9), t: t + 0.07, dur: 0.28, vol: 0.14, out: v });
  } });

  // ===== UI =====
  def('uiClick', { bus: 'ui', gap: 30, max: 3, dur: 0.1, label: 'UI 點擊', cat: 'UI 介面', fn(v, t, o) {
    const p = clamp(fin(o && o.pitch, 1), 0.5, 2);
    pluck({ f: penta(7) * p, f2: penta(8) * p, t, dur: 0.06, vol: 0.3, index: 1.0, out: v });
    osc({ f: penta(10) * p, t: t + 0.008, dur: 0.04, vol: 0.08, out: v });
  } });
  // 20261228a 設定滑桿試聽：一聲輕柔短「叮」
  def('sfxPreview', { bus: 'ui', gap: 120, max: 1, dur: 0.22, label: '遊戲音效試聽', cat: 'UI 介面', fn(v, t) {
    osc({ f: 1318, t, dur: 0.16, vol: 0.10, a: 0.004, type: 'sine', out: v });
    osc({ f: 1976, t: t + 0.01, dur: 0.10, vol: 0.035, a: 0.004, type: 'sine', out: v });
  } });
  // 20261228a 護盾破裂：清脆碎裂聲（短促高頻噪音＋玻璃般的下行音）
  def('shieldBreak', { gap: 90, max: 2, dur: 0.26, label: '護盾破裂', cat: '戰鬥回饋', fn(v, t, o, k) {
    nz({ t, dur: 0.09, vol: 0.26, freq: 6200, freq2: 2600, q: 1.6, out: v });
    osc({ f: 2800, f2: 1500, t, dur: 0.12, vol: 0.10, a: 0.002, type: 'triangle', out: v });
    osc({ f: 3700, f2: 2100, t: t + 0.03, dur: 0.10, vol: 0.06, a: 0.002, type: 'sine', out: v });
  } });
  def('preview', { bus: 'ui', gap: 100, max: 1, dur: 0.8, label: '音量預覽', cat: 'UI 介面', fn(v, t) {
    [5, 7, 8, 10].forEach((s, i) => chime({ f: penta(s), t: t + i * 0.085, dur: 0.34, vol: 0.16, out: v }));
  } });
  def('pingMarker', { bus: 'ui', gap: 120, max: 2, dur: 0.4, label: '戰術標記', cat: 'UI 介面', fn(v, t) {
    chime({ f: penta(8), t, dur: 0.1, vol: 0.2, out: v });
    chime({ f: penta(10), t: t + 0.085, dur: 0.26, vol: 0.2, out: v });
  } });
  def('customApply', { bus: 'ui', gap: 80, max: 1, dur: 0.6, label: '套用外觀', cat: 'UI 介面', fn(v, t) {
    [5, 7, 8, 10].forEach((s, i) => chime({ f: penta(s), t: t + i * 0.055, dur: 0.26, vol: 0.15, out: v }));
  } });
  def('skinEquip', { bus: 'ui', gap: 60, max: 2, dur: 0.6, label: '裝備造型', cat: 'UI 介面', fn(v, t) {
    fm({ f: 240, f2: 580, ratio: 2, index: 1.0, indexEnd: 0.2, t, dur: 0.18, vol: 0.14, out: v });
    nz({ t, dur: 0.14, vol: 0.08, freq: 1600, freq2: 3200, q: 1.6, out: v });
    [7, 9, 12].forEach((s, i) => chime({ f: penta(s), t: t + 0.07 + i * 0.06, dur: 0.28, vol: 0.14, out: v }));
  } });
  def('gachaTick', { bus: 'ui', gap: 22, max: 3, dur: 0.06, label: '輪盤轉動', cat: 'UI 介面', fn(v, t, o) {
    const prog = clamp(fin(o && o.progress, 0), 0, 1);
    const s = 6 + Math.round(prog * 4);
    pluck({ f: penta(s), f2: penta(s) * 0.7, t, dur: 0.04, vol: 0.3, index: 1.2, out: v });
    nz({ t, dur: 0.012, vol: 0.1, freq: 5000, q: 3, out: v });
  } });
  // 20261229g 魔核開獎區（中央鑑定祭壇）演出音效：全部短促，無長音／持續音
  def('gachaCharge', { bus: 'ui', gap: 200, max: 1, dur: 0.5, label: '魔核蓄力', cat: 'UI 介面', fn(v, t, o) {
    [2, 4, 6, 8].forEach((s, i) => pluck({ f: penta(s), t: t + i * 0.11, dur: 0.08, vol: 0.22 + i * 0.03, index: 1.4, out: v }));
  } });
  def('gachaBurst', { bus: 'ui', gap: 120, max: 2, dur: 0.8, label: '魔核破殼爆開', cat: 'UI 介面', fn(v, t, o) {
    const r = (o && o.rarity) || 'rare';
    nz({ t, dur: 0.09, vol: 0.34, freq: 2600, freq2: 500, q: 0.8, out: v });
    sub({ t, f: 160, f2: 60, dur: 0.16, vol: 0.36, out: v });
    if (r === 'mythic' || r === 'legendary') {
      const seq = r === 'mythic' ? [0, 2, 4, 7, 9] : [0, 2, 4, 7];
      seq.forEach((s, i) => chime({ f: penta(s + 2), t: t + 0.03 + i * 0.055, dur: 0.34, vol: 0.15, out: v }));
    } else if (r === 'epic') {
      chime({ f: penta(5), t: t + 0.03, dur: 0.26, vol: 0.16, out: v });
      chime({ f: penta(8), t: t + 0.1, dur: 0.28, vol: 0.16, out: v });
    } else {
      chime({ f: penta(7), t: t + 0.03, dur: 0.22, vol: 0.16, out: v });
    }
  } });
  def('gachaCrack', { bus: 'ui', gap: 80, max: 2, dur: 0.2, label: '紫卡裂紋碎裂', cat: 'UI 介面', fn(v, t, o) {
    nz({ t, dur: 0.035, vol: 0.42, freq: 4200, freq2: 1400, q: 2.2, out: v });
    pluck({ f: 320, f2: 140, t: t + 0.005, dur: 0.07, vol: 0.3, index: 2.2, out: v });
    nz({ t: t + 0.06, dur: 0.03, vol: 0.26, freq: 3600, freq2: 1200, q: 2.2, out: v });
  } });
  def('gachaBreak', { bus: 'ui', gap: 120, max: 2, dur: 0.9, label: '破格翻金／緋紅爆發', cat: 'UI 介面', fn(v, t, o) {
    const r = (o && o.rarity) || 'legendary';
    nz({ t, dur: 0.12, vol: 0.36, freq: 3000, freq2: 400, q: 0.7, out: v });
    sub({ t, f: 140, f2: 50, dur: 0.2, vol: 0.42, out: v });
    const seq = r === 'mythic' ? [0, 3, 5, 7, 10, 12] : [0, 2, 4, 7, 9];
    seq.forEach((s, i) => chime({ f: penta(s + (r === 'mythic' ? 1 : 2)), t: t + 0.02 + i * 0.05, dur: 0.36, vol: 0.16, bright: 1.2, out: v }));
  } });
  def('gachaFlip', { bus: 'ui', gap: 50, max: 3, dur: 0.25, label: '翻開秘紋卡', cat: 'UI 介面', fn(v, t, o) {
    const r = (o && o.rarity) || 'rare';
    pluck({ f: penta(4), f2: penta(2), t, dur: 0.05, vol: 0.26, index: 1.3, out: v });
    chime({ f: penta(r === 'epic' ? 8 : 6), t: t + 0.04, dur: r === 'epic' ? 0.26 : 0.18, vol: 0.13, out: v });
  } });
  def('gachaWin', { bus: 'ui', gap: 300, max: 1, dur: 1.4, label: '輪盤中獎', cat: 'UI 介面', fn(v, t, o) {
    const r = (o && o.rarity) || 'uncommon';
    if (r === 'mythic' || r === 'legendary') {
      sub({ t, f: 120, f2: 45, dur: 0.4, vol: 0.5, out: v });
      nz({ t, dur: 0.28, vol: 0.12, freq: 2200, freq2: 4800, q: 1.1, out: v });
      const seq = r === 'mythic' ? [0, 2, 4, 5, 7, 9, 10, 12] : [0, 2, 4, 5, 7, 9];
      seq.forEach((s, i) => chime({ f: penta(s), t: t + 0.04 + i * 0.065, dur: 0.46, vol: 0.14, out: v }));
    } else if (r === 'epic') {
      [2, 4, 5, 7, 9].forEach((s, i) => chime({ f: penta(s), t: t + i * 0.06, dur: 0.36, vol: 0.15, out: v }));
    } else {
      [2, 5, 7].forEach((s, i) => chime({ f: penta(s), t: t + i * 0.065, dur: 0.28, vol: 0.15, out: v }));
    }
  } });

  // ---------------- 連擊升調 ----------------
  const COMBO_CFG = {
    coin: { window: 650, max: 10 },
    kill: { window: 900, max: 8 },
    upgrade: { window: 2500, max: 5 },
    loot: { window: 1200, max: 5 },
    draft: { window: 6000, max: 3 },
  };
  function comboStep(group) {
    const cfg = COMBO_CFG[group]; if (!cfg) return 0;
    const now = clock();
    const c = combo[group] || (combo[group] = { step: -1, last: -1e9 });
    const dt = now - c.last;
    c.step = dt >= 0 && dt <= cfg.window ? Math.min(cfg.max, c.step + 1) : 0;
    c.last = now;
    return c.step;
  }

  // ---------------- 播放核心 ----------------
  const GLOBAL_MAX = 28;
  // 一次性音效分類上限：武器 12 + 塔 8 + 介面 4 + 環境 4 = 28，與 GLOBAL_MAX 相同。
  // 循環音（危機音樂、海浪、風、雨）不計入這 28 聲。
  const VOICE_CAT_MAX = { weapon: 12, tower: 8, ui: 4, env: 4 };
  const voiceCatEnds = { weapon: [], tower: [], ui: [], env: [] };
  function voiceCategoryOf(name, ev) {
    if (name === 'towerShot' || name === 'combo') return 'tower';
    const cat = (ev && ev.cat) || '';
    if (cat === '防禦塔') return 'tower';
    if (cat === '玩家武器' || cat === '武器打擊' || cat === '戰鬥回饋') return 'weapon';
    if ((ev && ev.bus) === 'ui' || cat.indexOf('UI') >= 0 || cat === '介面') return 'ui';
    return 'env';
  }
  function pruneEnds(arr, now) { let n = 0; for (const e of arr) if (e > now) arr[n++] = e; arr.length = n; return arr; }
  const voiceBudget = {
    total: GLOBAL_MAX,
    caps: VOICE_CAT_MAX,
    categoryOfSample(name, bus) {
      if (name === 'notify') return 'ui';
      if (bus === 'ui') return 'ui';
      if (bus === 'ambient') return 'env';
      if (name === 'thunder' || name === 'bird' || name === 'footstep' || name === 'jump' || name === 'land' || name === 'player_roll' || name.indexOf('break_') === 0 || name.indexOf('place_') === 0) return 'env';
      return 'weapon';
    },
    tryAcquire(cat, durMs) {
      const now = clock();
      cat = VOICE_CAT_MAX[cat] ? cat : 'env';
      let live = 0;
      for (const k of Object.keys(voiceCatEnds)) live += pruneEnds(voiceCatEnds[k], now).length;
      if (live >= GLOBAL_MAX) return false;
      const ends = pruneEnds(voiceCatEnds[cat], now);
      if (ends.length >= VOICE_CAT_MAX[cat]) return false;
      ends.push(now + Math.max(30, durMs || 300));
      return true;
    },
    snapshot() {
      const now = clock();
      const out = {};
      let live = 0;
      for (const k of Object.keys(voiceCatEnds)) { out[k] = pruneEnds(voiceCatEnds[k], now).length; live += out[k]; }
      out.total = live;
      return out;
    },
  };
  globalThis.__voxelVoiceBudget = voiceBudget;

  function resolveGroup(name, o) {
    if (name === 'towerShot') return 'tower_' + towerCat(o && o.towerType);
    if (name === 'combo') return 'combo_' + comboCat(o && o.comboId);
    return EV[name].group;
  }
  function limitsFor(name, group) {
    if (name === 'towerShot') { const l = TOWER_LIMIT[group.slice(6)] || [60, 3]; return { gap: l[0], max: l[1] }; }
    if (name === 'combo') return { gap: 110, max: 2 };
    return { gap: EV[name].gap, max: EV[name].max };
  }

  function prune(arr, now) { let n = 0; for (const e of arr) if (e > now) arr[n++] = e; arr.length = n; return arr; }

  function trigger(rawName, opts, extra) {
    opts = opts || {};
    stats.requested++;
    let name = ALIAS[rawName] || rawName;
    // 已停用的音效視為已處理，不再產生聲音或觸發備援。
    if (isDisabled(name) || opts.bus === 'ambient') return true;
    if (rawName === 'combo' && !opts.comboId && extra) opts = Object.assign({}, opts, { comboId: extra });
    const ev = EV[name];
    if (!ev) { stats.unknown++; return false; }
    if (!ctx && !ensure()) return false;
    if (!offline && ctx.state !== 'running') { try { ctx.resume().catch(() => {}); } catch (e) {} }
    if (vols.muted || vols.master <= 0) return true;

    const group = resolveGroup(name, opts);
    const lim = limitsFor(name, group);
    const nowMs = clock();
    if (lim.gap > 0 && nowMs - (lastAt[group] == null ? -1e9 : lastAt[group]) < lim.gap) { stats.throttled++; return false; }
    const now = ctx.currentTime;
    // 同時發聲上限以「牆上時鐘」計算（離線渲染時 ctx.currentTime 不會前進，用音訊時間會誤判）
    const ends = prune(activeEnds[group] || (activeEnds[group] = []), nowMs);
    if (ends.length >= lim.max) { stats.voiceCapped++; return false; }
    prune(globalEnds, nowMs);
    if (globalEnds.length >= GLOBAL_MAX) { stats.globalCapped++; return false; }
    const voiceCat = voiceCategoryOf(name, ev);
    const catEnds = pruneEnds(voiceCatEnds[voiceCat], nowMs);
    // 錄音音效也寫入同一份分類帳，合計不超過 28。
    let sharedLive = 0;
    for (const k of Object.keys(voiceCatEnds)) sharedLive += voiceCatEnds[k].length;
    if (catEnds.length >= VOICE_CAT_MAX[voiceCat] || sharedLive >= GLOBAL_MAX) { stats.voiceCapped++; return false; }
    lastAt[group] = nowMs;

    const t = now + (offline ? 0 : 0.006);
    const dist = distModel(distanceOf(opts), opts);
    const k = (ev.jitter ? jit(ev.jitter) : 1) * clamp(fin(opts.pitchMul, 1), 0.5, 2);
    const cs = ev.combo ? comboStep(ev.combo) : 0;
    let ok = true;
    try {
      const v = makeVoice(opts.bus || ev.bus, dist, opts.pan);
      if (isFinite(opts.gain) && opts.gain !== 1) v.gain.value *= clamp(opts.gain, 0, 4);
      ev.fn(v, t, opts, k, cs);
    } catch (e) { ok = false; stats.errors++; stats.lastError = String(e && e.stack || e); }
    const voiceMs = (name === 'towerShot' ? (TOWER_DUR[group.slice(6)] || ev.dur) : ev.dur) * 1000;
    const endMs = nowMs + voiceMs;
    ends.push(endMs); globalEnds.push(endMs);
    catEnds.push(endMs);
    if (ok) { stats.played++; stats.byName[rawName] = (stats.byName[rawName] || 0) + 1; }
    const rec = { name: rawName, resolved: name, group, t: Math.round(nowMs), comboStep: ev.combo ? cs : null, comboGroup: ev.combo || null, dist: dist.d, distGain: Math.round(dist.gain * 1000) / 1000, pitchMul: Math.round(k * 10000) / 10000, ok };
    if (ev.combo) rec.comboFreq = Math.round(penta(ev.combo === 'coin' ? 7 + cs : ev.combo === 'kill' ? 5 + cs : cs) * 100) / 100;
    lastLog.push(rec); if (lastLog.length > 400) lastLog.shift();
    for (const fn of listeners) { try { fn(rec); } catch (e) {} }
    return ok;
  }

  // ---------------- 對外 API ----------------
  const api = {
    version: VERSION,
    unlock() { if (!ensure()) return false; if (!offline && ctx.state !== 'running') { try { ctx.resume().catch(() => {}); } catch (e) {} } return true; },
    playSfx(name, opts) { return trigger(name, opts); },
    play(name, opts) { return trigger(name, opts); },
    playComboSfx(comboId, opts) { return trigger('combo', Object.assign({}, opts || {}, { comboId: comboId || 'frost_shatter' })); },
    playBossAlarm() { return trigger('bossRoar', {}); },
    setVolumes(v) {
      v = v || {};
      for (const k of ['master', 'bgm', 'sfx', 'sfxCombat', 'sfxUi']) if (v[k] !== undefined && isFinite(v[k])) vols[k] = clamp(Math.round(Number(v[k])), 0, 100);
      if (v.muted !== undefined) vols.muted = !!v.muted;
      applyVolumes(true); saveVols();
      return { ...vols };
    },
    getVolumes() { return { ...vols }; },
    resetVolumes() { vols = { ...DEF_VOL }; applyVolumes(true); saveVols(); return { ...vols }; },
    isReady() { return !!ctx && (offline || ctx.state === 'running'); },
    state() { return ctx ? ctx.state : 'none'; },
    context() { return ctx; },
    // 錄音音效沿用同一個 AudioContext、音效分軌與音量設定
    getSampleGraph() { return ctx ? { ctx, combat: combatBus, ui: uiBus, ambient: ambientBus } : null; },
    analyser() { if (!ctx) ensure(); return analyser; },
    events() { return Object.keys(EV); },
    catalog() {
      const list = [];
      for (const n of Object.keys(EV)) {
        if (n === 'towerShot') { for (const c of Object.keys(TOWER_FN)) list.push({ name: 'towerShot', opts: { towerType: c }, label: TOWER_LABEL[c] || c, cat: '防禦塔', bus: 'combat' }); continue; }
        if (n === 'combo') { for (const [id, lab] of [['frost_shatter', '連攜・冰霜碎裂'], ['overload', '連攜・雷電超載'], ['scorch_impale', '連攜・爆裂']]) list.push({ name: 'combo', opts: { comboId: id }, label: lab, cat: '防禦塔', bus: 'combat' }); continue; }
        list.push({ name: n, opts: {}, label: EV[n].label || n, cat: EV[n].cat || '其他', bus: EV[n].bus });
      }
      list.push({ name: 'draftPick', opts: { rarity: 'legendary' }, label: '三選一選卡（傳說）', cat: '三選一 / 波次', bus: 'ui' });
      list.push({ name: 'click', opts: {}, label: '引流閘門切換（click→UI 點擊）', cat: 'UI 介面', bus: 'ui' });
      return list;
    },
    stats() { return JSON.parse(JSON.stringify(stats)); },
    log() { return lastLog.slice(); },
    resetStats() { for (const k of ['requested', 'played', 'throttled', 'voiceCapped', 'globalCapped', 'unknown', 'errors']) stats[k] = 0; stats.byName = {}; stats.lastError = null; lastLog.length = 0; for (const k in lastAt) delete lastAt[k]; for (const k in activeEnds) delete activeEnds[k]; globalEnds = []; for (const k in combo) delete combo[k]; },
    comboState() { return JSON.parse(JSON.stringify(combo)); },
    onPlay(fn) { if (typeof fn === 'function') listeners.push(fn); },
    distanceGain(d) { return distModel(d, {}).gain; },
    // 測試用：把引擎接到指定的 context（例如 OfflineAudioContext）
    _useContext(c, isOffline) { buildGraph(c, isOffline !== false); return true; },
    _setClock(fn) { clock = fn; },
    scale: { name: 'D major pentatonic', root: 'D4', degree: (i) => penta(i) },
  };

  // ---------------- 試聽面板 ----------------
  let panel = null;
  function el(tag, css, text) { const e = document.createElement(tag); if (css) e.style.cssText = css; if (text != null) e.textContent = text; return e; }

  function openTester(opt) {
    opt = opt || {};
    if (typeof document === 'undefined') return null;
    if (panel) { panel.style.display = 'flex'; startScope(); return panel; }
    api.unlock();
    const wrap = el('div', 'position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;background:rgba(4,8,20,.62);backdrop-filter:blur(3px);font-family:"Noto Sans TC","PingFang TC","Microsoft JhengHei",system-ui,sans-serif;color:#e6f1ff;');
    wrap.id = 'voxelSfxTester';
    const box = el('div', 'width:min(1180px,96vw);height:min(660px,94vh);display:flex;flex-direction:column;background:linear-gradient(160deg,#0f1b33,#0a1224 60%,#0d1730);border:1px solid #2b4a7a;border-radius:16px;box-shadow:0 20px 60px rgba(0,0,0,.6),inset 0 1px 0 rgba(255,255,255,.06);overflow:hidden;');
    // 標題列
    const head = el('div', 'display:flex;align-items:center;gap:14px;padding:12px 18px;border-bottom:1px solid #223a63;background:rgba(20,40,75,.55);');
    head.appendChild(el('div', 'font-size:20px;font-weight:800;letter-spacing:.5px;color:#9fe7ff;', '🔊 音效試聽'));
    head.appendChild(el('div', 'font-size:12px;color:#8fb3d9;', '現代獨立遊戲電子合成風 · FM 合成＋清脆叮噹＋紮實低音 · D 大調五聲音階'));
    const spacer = el('div', 'flex:1'); head.appendChild(spacer);
    const playAll = el('button', 'cursor:pointer;border:1px solid #38bdf8;background:linear-gradient(180deg,#0ea5e9,#0369a1);color:#fff;font-weight:700;border-radius:9px;padding:7px 14px;font-size:13px;', '▶ 依序播放全部');
    const stopAll = el('button', 'cursor:pointer;border:1px solid #475f86;background:#16243f;color:#cfe3ff;border-radius:9px;padding:7px 12px;font-size:13px;', '■ 停止');
    const close = el('button', 'cursor:pointer;border:1px solid #475f86;background:#16243f;color:#cfe3ff;border-radius:9px;padding:7px 12px;font-size:13px;', '✕ 關閉');
    head.appendChild(playAll); head.appendChild(stopAll); head.appendChild(close);
    box.appendChild(head);

    const body = el('div', 'flex:1;display:flex;min-height:0;');
    // 左：音量分軌＋示波器＋最近觸發
    const left = el('div', 'width:330px;flex:none;display:flex;flex-direction:column;gap:12px;padding:14px;border-right:1px solid #223a63;overflow:auto;');
    left.appendChild(el('div', 'font-size:13px;font-weight:700;color:#9fe7ff;', '音量分軌'));
    const sliders = {};
    const rows = [['master', '主音量'], ['bgm', '背景音樂'], ['sfx', '全部音效'], ['sfxCombat', '戰鬥音效'], ['sfxUi', 'UI 音效']];
    for (const [k, lab] of rows) {
      const r = el('label', 'display:grid;grid-template-columns:70px 1fr 42px;align-items:center;gap:8px;font-size:13px;color:#cfe3ff;');
      r.appendChild(el('span', '', lab));
      const inp = el('input', 'width:100%;accent-color:#38bdf8;'); inp.type = 'range'; inp.min = 0; inp.max = 100; inp.step = 1; inp.value = vols[k];
      const val = el('b', 'text-align:right;font-variant-numeric:tabular-nums;color:#9fe7ff;', vols[k] + '%');
      inp.addEventListener('input', () => { api.setVolumes({ [k]: Number(inp.value) }); val.textContent = inp.value + '%'; if (k !== 'bgm') api.playSfx(k === 'sfxUi' ? 'uiClick' : 'preview'); });
      r.appendChild(inp); r.appendChild(val); left.appendChild(r); sliders[k] = [inp, val];
    }
    const muteRow = el('label', 'display:flex;align-items:center;gap:8px;font-size:13px;color:#cfe3ff;cursor:pointer;');
    const mute = el('input'); mute.type = 'checkbox'; mute.checked = vols.muted;
    mute.addEventListener('change', () => api.setVolumes({ muted: mute.checked }));
    muteRow.appendChild(mute); muteRow.appendChild(el('span', '', '全部靜音')); left.appendChild(muteRow);
    left.appendChild(el('div', 'font-size:11px;color:#6f8fb5;', '設定會自動存到 localStorage（' + STORE_KEY + '）'));

    left.appendChild(el('div', 'font-size:13px;font-weight:700;color:#9fe7ff;margin-top:4px;', '輸出波形'));
    const canvas = el('canvas', 'width:100%;height:110px;background:#060d1c;border:1px solid #223a63;border-radius:10px;');
    canvas.width = 600; canvas.height = 220; left.appendChild(canvas);
    const peakTxt = el('div', 'font-size:12px;color:#8fb3d9;font-variant-numeric:tabular-nums;', '峰值 0.00');
    left.appendChild(peakTxt);

    left.appendChild(el('div', 'font-size:13px;font-weight:700;color:#9fe7ff;margin-top:2px;', '最近觸發'));
    const logBox = el('div', 'flex:1;min-height:90px;overflow:auto;background:#060d1c;border:1px solid #223a63;border-radius:10px;padding:6px 8px;font-size:12px;line-height:1.6;color:#bcd6f5;font-variant-numeric:tabular-nums;');
    left.appendChild(logBox);
    body.appendChild(left);

    // 右：分類按鈕
    const right = el('div', 'flex:1;overflow:auto;padding:12px 16px;');
    const cats = {};
    for (const item of api.catalog()) (cats[item.cat] = cats[item.cat] || []).push(item);
    const btns = [];
    for (const c of Object.keys(cats)) {
      const h = el('div', 'font-size:13px;font-weight:700;color:#9fe7ff;margin:6px 0 6px;', c + '（' + cats[c].length + '）');
      right.appendChild(h);
      const grid = el('div', 'display:grid;grid-template-columns:repeat(auto-fill,minmax(168px,1fr));gap:7px;margin-bottom:8px;');
      for (const item of cats[c]) {
        const b = el('button', 'cursor:pointer;text-align:left;border:1px solid ' + (item.bus === 'ui' ? '#3b5b8c' : '#2f6f8f') + ';background:' + (item.bus === 'ui' ? '#142444' : '#0f2a3d') + ';color:#e6f1ff;border-radius:9px;padding:7px 9px;font-size:12.5px;line-height:1.25;transition:transform .06s,background .12s;');
        b.appendChild(el('div', 'font-weight:600;', item.label));
        const sub = item.name + (item.opts.towerType ? ' · ' + item.opts.towerType : item.opts.comboId ? ' · ' + item.opts.comboId : item.opts.rarity ? ' · ' + item.opts.rarity : '');
        b.appendChild(el('div', 'font-size:10.5px;color:#7fa3cc;margin-top:2px;', sub + (item.bus === 'ui' ? ' · UI' : ' · 戰鬥')));
        b.addEventListener('click', () => { api.unlock(); api.playSfx(item.name, item.opts); b.style.transform = 'scale(.96)'; setTimeout(() => { b.style.transform = ''; }, 90); });
        b._item = item;
        grid.appendChild(b); btns.push(b);
      }
      right.appendChild(grid);
    }
    body.appendChild(right);
    box.appendChild(body);
    wrap.appendChild(box);
    (opt.container || document.body).appendChild(wrap);
    panel = wrap;

    api.onPlay((rec) => {
      const line = el('div', '', (rec.ok ? '♪ ' : '· ') + rec.name + (rec.comboStep != null ? '  升調 +' + rec.comboStep : '') + (rec.dist != null ? '  距離 ' + rec.dist.toFixed(1) + ' → ' + Math.round(rec.distGain * 100) + '%' : '') + (rec.ok ? '' : '（限流）'));
      logBox.insertBefore(line, logBox.firstChild);
      while (logBox.childNodes.length > 40) logBox.removeChild(logBox.lastChild);
    });

    let seqTimer = null;
    playAll.addEventListener('click', () => {
      api.unlock();
      let i = 0; clearInterval(seqTimer);
      const step = () => {
        if (i >= btns.length) { clearInterval(seqTimer); seqTimer = null; return; }
        const b = btns[i++]; api.playSfx(b._item.name, b._item.opts);
        b.style.outline = '2px solid #fde047'; setTimeout(() => { b.style.outline = ''; }, 500);
        b.scrollIntoView({ block: 'nearest' });
      };
      step(); seqTimer = setInterval(step, 850);
    });
    stopAll.addEventListener('click', () => { clearInterval(seqTimer); seqTimer = null; });
    close.addEventListener('click', () => api.closeTester());
    wrap.addEventListener('click', (e) => { if (e.target === wrap) api.closeTester(); });

    panel._canvas = canvas; panel._peak = peakTxt; panel._sliders = sliders;
    startScope();
    return panel;
  }

  let scopeRaf = 0, peakHold = 0;
  function startScope() {
    if (scopeRaf || !panel) return;
    const canvas = panel._canvas, g = canvas.getContext('2d');
    const draw = () => {
      scopeRaf = 0;
      if (!panel || panel.style.display === 'none') return;
      const W = canvas.width, H = canvas.height;
      g.fillStyle = '#060d1c'; g.fillRect(0, 0, W, H);
      g.strokeStyle = '#1b3157'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(0, H / 2); g.lineTo(W, H / 2); g.stroke();
      const an = analyser;
      if (an) {
        const buf = new Float32Array(an.fftSize);
        an.getFloatTimeDomainData(buf);
        let pk = 0; for (let i = 0; i < buf.length; i++) pk = Math.max(pk, Math.abs(buf[i]));
        peakHold = Math.max(pk, peakHold * 0.96);
        g.strokeStyle = '#38e1ff'; g.lineWidth = 2; g.beginPath();
        for (let i = 0; i < buf.length; i++) { const x = (i / (buf.length - 1)) * W, y = H / 2 - buf[i] * H * 0.46; if (i) g.lineTo(x, y); else g.moveTo(x, y); }
        g.stroke();
        panel._peak.textContent = '峰值 ' + peakHold.toFixed(2) + (peakHold > 0.99 ? '（接近上限）' : '');
      }
      scopeRaf = requestAnimationFrame(draw);
    };
    scopeRaf = requestAnimationFrame(draw);
  }

  api.openTester = openTester;
  api.closeTester = function () { if (panel) panel.style.display = 'none'; };
  api.toggleTester = function () { if (panel && panel.style.display !== 'none') api.closeTester(); else openTester(); };

  global.VoxelSFX = api;
})(typeof window !== 'undefined' ? window : globalThis);
