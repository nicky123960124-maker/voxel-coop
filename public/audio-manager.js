// 方塊小島 · 錄音音效管理：遊戲事件 → 對照表 → 現有音效引擎的分軌。
// volume 為相對播放音量；主音量、音樂、音效與靜音沿用現有設定。
const VERSION = '20261230q';
export const AUDIO_EVENTS = {
  core_crisis:    { file: '/bgm/bgm_tension.mp3',       volume: 0.90, loop: true,  bus: 'music',   fadeIn: 1200, fadeOut: 1200 },
  hub_sea:        { file: '/sfx/amb_hub_sea.mp3',       volume: 0.24, loop: true,  bus: 'ambient', fadeIn: 1200, fadeOut: 1200 },
  wind:           { file: '/sfx/amb_wind.mp3',          volume: 0.22, loop: true,  bus: 'ambient', fadeIn: 800,  fadeOut: 1500 },
  rain:           { file: '/sfx/amb_rain.mp3',          volume: 0.22, loop: true,  bus: 'ambient', fadeIn: 800,  fadeOut: 1500 },
  bird:           { file: '/sfx/amb_bird_01.mp3',       volume: 0.14, loop: false, bus: 'ambient', jitter: 0.08, gap: 1000, max: 1 },
  thunder:        { file: '/sfx/amb_thunder.mp3',       volume: 0.36, loop: false, bus: 'combat',  gap: 800, max: 2, lowpass: 6000 },
  break_grass:    { file: '/sfx/sfx_break_grass.mp3',   volume: 0.28, loop: false, bus: 'combat',  gap: 60,  max: 3, lowpass: 6500 },
  break_stone:    { file: '/sfx/sfx_break_stone.mp3',   volume: 0.32, loop: false, bus: 'combat',  gap: 60,  max: 3 },
  place_stone:    { file: '/sfx/sfx_place_stone.mp3',   volume: 0.32, loop: false, bus: 'combat',  gap: 65,  max: 3 },
  footstep:       { file: '/sfx/sfx_step_grass_01.mp3', volume: 0.12, loop: false, bus: 'combat',  jitter: 0.05, gap: 100, max: 4, lowpass: 7000 },
  // 跳躍沿用輕踩草地聲，維持獨立的跳躍事件，避免與走路腳步互相限流。
  jump:           { file: '/sfx/sfx_step_grass_01.mp3', volume: 0.12, loop: false, bus: 'combat',  gap: 100, max: 2, lowpass: 7000 },
  land:           { file: '/sfx/sfx_land.mp3',          volume: 0.20, loop: false, bus: 'combat',  gap: 100, max: 2, lowpass: 6500 },
  player_roll:    { file: '/sfx/sfx_roll.mp3',          volume: 0.30, loop: false, bus: 'combat',  gap: 150, max: 2 },
  notify:         { file: '/sfx/ui_notify.mp3',         volume: 0.26, loop: false, bus: 'ui',      gap: 1000, max: 2 },
  sword_attack_01: { file: '/sfx/sword_attack_01.mp3', volume: 0.42, loop: false, bus: 'combat', gap: 30, max: 4 },
  sword_attack_02: { file: '/sfx/sword_attack_02.mp3', volume: 0.42, loop: false, bus: 'combat', gap: 30, max: 4 },
  sword_attack_03: { file: '/sfx/sword_attack_03.mp3', volume: 0.42, loop: false, bus: 'combat', gap: 30, max: 4 },
  sword_hit_01: { file: '/sfx/sword_hit_01.mp3', volume: 0.40, loop: false, bus: 'combat', gap: 30, max: 4 },
  sword_hit_02: { file: '/sfx/sword_hit_02.mp3', volume: 0.40, loop: false, bus: 'combat', gap: 30, max: 4 },
  sword_hit_03: { file: '/sfx/sword_hit_03.mp3', volume: 0.40, loop: false, bus: 'combat', gap: 30, max: 4 },
  sword_skill_cast_01: { file: '/sfx/sword_skill_cast_01.mp3', volume: 0.48, loop: false, bus: 'combat', gap: 30, max: 4 },
  sword_skill_cast_02: { file: '/sfx/sword_skill_cast_02.mp3', volume: 0.48, loop: false, bus: 'combat', gap: 30, max: 4 },
  sword_skill_hit_01: { file: '/sfx/sword_skill_hit_01.mp3', volume: 0.44, loop: false, bus: 'combat', gap: 30, max: 4 },
  sword_skill_hit_02: { file: '/sfx/sword_skill_hit_02.mp3', volume: 0.44, loop: false, bus: 'combat', gap: 30, max: 4 },
  sword_ult_01: { file: '/sfx/sword_ult_01.mp3', volume: 0.55, loop: false, bus: 'combat', gap: 30, max: 4 },
  sword_ult_02: { file: '/sfx/sword_ult_02.mp3', volume: 0.55, loop: false, bus: 'combat', gap: 30, max: 4 },
  stick_attack_01: { file: '/sfx/stick_attack_01.mp3', volume: 0.42, loop: false, bus: 'combat', gap: 30, max: 4 },
  stick_attack_02: { file: '/sfx/stick_attack_02.mp3', volume: 0.42, loop: false, bus: 'combat', gap: 30, max: 4 },
  stick_attack_03: { file: '/sfx/stick_attack_03.mp3', volume: 0.42, loop: false, bus: 'combat', gap: 30, max: 4 },
  stick_hit_01: { file: '/sfx/stick_hit_01.mp3', volume: 0.4, loop: false, bus: 'combat', gap: 30, max: 4 },
  stick_hit_02: { file: '/sfx/stick_hit_02.mp3', volume: 0.4, loop: false, bus: 'combat', gap: 30, max: 4 },
  stick_hit_03: { file: '/sfx/stick_hit_03.mp3', volume: 0.4, loop: false, bus: 'combat', gap: 30, max: 4 },
  stick_skill_cast_01: { file: '/sfx/stick_skill_cast_01.mp3', volume: 0.48, loop: false, bus: 'combat', gap: 30, max: 4 },
  stick_skill_cast_02: { file: '/sfx/stick_skill_cast_02.mp3', volume: 0.48, loop: false, bus: 'combat', gap: 30, max: 4 },
  stick_skill_hit_01: { file: '/sfx/stick_skill_hit_01.mp3', volume: 0.44, loop: false, bus: 'combat', gap: 30, max: 4 },
  stick_skill_hit_02: { file: '/sfx/stick_skill_hit_02.mp3', volume: 0.44, loop: false, bus: 'combat', gap: 30, max: 4 },
  stick_ult_01: { file: '/sfx/stick_ult_01.mp3', volume: 0.55, loop: false, bus: 'combat', gap: 30, max: 4 },
  stick_ult_02: { file: '/sfx/stick_ult_02.mp3', volume: 0.55, loop: false, bus: 'combat', gap: 30, max: 4 },
  cannon_attack_01: { file: '/sfx/cannon_attack_01.mp3', volume: 0.42, loop: false, bus: 'combat', gap: 30, max: 4 },
  cannon_attack_02: { file: '/sfx/cannon_attack_02.mp3', volume: 0.42, loop: false, bus: 'combat', gap: 30, max: 4 },
  cannon_attack_03: { file: '/sfx/cannon_attack_03.mp3', volume: 0.42, loop: false, bus: 'combat', gap: 30, max: 4 },
  cannon_hit_01: { file: '/sfx/cannon_hit_01.mp3', volume: 0.4, loop: false, bus: 'combat', gap: 30, max: 4 },
  cannon_hit_02: { file: '/sfx/cannon_hit_02.mp3', volume: 0.4, loop: false, bus: 'combat', gap: 30, max: 4 },
  cannon_hit_03: { file: '/sfx/cannon_hit_03.mp3', volume: 0.4, loop: false, bus: 'combat', gap: 30, max: 4 },
  cannon_skill_cast_01: { file: '/sfx/cannon_skill_cast_01.mp3', volume: 0.48, loop: false, bus: 'combat', gap: 30, max: 4 },
  cannon_skill_cast_02: { file: '/sfx/cannon_skill_cast_02.mp3', volume: 0.48, loop: false, bus: 'combat', gap: 30, max: 4 },
  cannon_skill_hit_01: { file: '/sfx/cannon_skill_hit_01.mp3', volume: 0.44, loop: false, bus: 'combat', gap: 30, max: 4 },
  cannon_skill_hit_02: { file: '/sfx/cannon_skill_hit_02.mp3', volume: 0.44, loop: false, bus: 'combat', gap: 30, max: 4 },
  cannon_ult_01: { file: '/sfx/cannon_ult_01.mp3', volume: 0.55, loop: false, bus: 'combat', gap: 30, max: 4 },
  cannon_ult_02: { file: '/sfx/cannon_ult_02.mp3', volume: 0.55, loop: false, bus: 'combat', gap: 30, max: 4 },
};

const buffers = new Map(), loading = new Map(), failed = new Map();
const loops = new Map(), lastAt = new Map(), voices = new Set();
const history = [];
let host = null, musicOut = null, musicCtx = null;
let crisis = false, nextBirdAt = 0, lastScene = null;
let enabled = true;
const logsEnabled = true;

// 集中停用環境音與落地聲；BGM、武器、塔及 UI 不受影響。
const DISABLED_AUDIO = new Set([
  'hub_sea', 'wind', 'rain', 'bird', 'thunder', 'weatherShift', 'land',
  'amb_bird_01', 'amb_hub_sea', 'amb_rain', 'amb_thunder', 'amb_wind', 'sfx_land',
]);
export function isDisabledAudio(name) {
  const cfg = AUDIO_EVENTS[name];
  return DISABLED_AUDIO.has(name) ||
    !!(cfg && (cfg.bus === 'ambient' || cfg.file.startsWith('/sfx/amb_')));
}

function record(name, action, extra = {}) {
  if (!logsEnabled) return;
  const cfg = AUDIO_EVENTS[name];
  history.push({ name, file: cfg && cfg.file, action, time: Math.round(performance.now()), ...extra });
  if (history.length > 200) history.shift();
}
function graph() {
  const engine = globalThis.VoxelSFX;
  return engine && engine.getSampleGraph ? engine.getSampleGraph() : null;
}
function volumes() { return host ? host.getVolumes() : { master: 75, bgm: 45, sfx: 80, muted: false }; }
function isMuted(bus) {
  const v = volumes();
  return !!v.muted || v.master <= 0 || (bus === 'music' ? v.bgm <= 0 : v.sfx <= 0);
}
function destination(g, bus) {
  if (bus !== 'music') return g[bus];
  if (!musicOut || musicCtx !== g.ctx) {
    musicCtx = g.ctx;
    musicOut = g.ctx.createGain();
    musicOut.connect(g.ctx.destination);
    audioManager.syncVolumes();
  }
  return musicOut;
}

// 只用解碼後的樣本決定循環區間，排除編解碼器可能留下的首尾靜音。
function prepareLoop(ctx, buf) {
  const chans = Array.from({ length: buf.numberOfChannels }, (_, c) => buf.getChannelData(c));
  const audible = (i) => chans.some((d) => Math.abs(d[i]) > 0.0001);
  let start = 0, end = buf.length;
  while (start < end && !audible(start)) start++;
  while (end > start && !audible(end - 1)) end--;
  if (start >= end) { start = 0; end = buf.length; }
  if (start < ctx.sampleRate * 0.005) start = 0;
  if (buf.length - end < ctx.sampleRate * 0.005) end = buf.length;

  let out = buf;
  if (start !== 0 || end !== buf.length) {
    out = ctx.createBuffer(buf.numberOfChannels, end - start, buf.sampleRate);
    chans.forEach((d, c) => out.getChannelData(c).set(d.subarray(start, end)));
  }
  // 接縫若超出一般波形變化，將差值分散到尾端短片段，不加靜音。
  const n = Math.min(Math.floor(out.sampleRate * 0.015), Math.floor(out.length / 4));
  for (let c = 0; c < out.numberOfChannels; c++) {
    const d = out.getChannelData(c), len = d.length;
    const jump = Math.abs(d[0] - d[len - 1]);
    let sum = 0, count = 0;
    for (let i = Math.max(1, len - n); i < len; i++) { sum += Math.abs(d[i] - d[i - 1]); count++; }
    if (n > 0 && jump > Math.max(0.03, 4 * sum / Math.max(1, count))) {
      const target = d[0] - (d[1] - d[0]);
      const delta = target - d[len - 1];
      for (let i = 0; i < n; i++) d[len - n + i] += delta * ((i + 1) / n);
    }
  }
  return out;
}

function load(name) {
  if (isDisabledAudio(name)) return Promise.resolve(null);
  if (buffers.has(name)) return Promise.resolve(buffers.get(name));
  if (loading.has(name)) return loading.get(name);
  const cfg = AUDIO_EVENTS[name], g = graph();
  if (!cfg || !g) return Promise.resolve(null);
  const f = failed.get(name);
  if (f && performance.now() - f.time < 10000) return Promise.resolve(null);
  const p = fetch(cfg.file + '?v=' + VERSION)
    .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
    .then((ab) => new Promise((resolve, reject) => {
      const decoded = g.ctx.decodeAudioData(ab, resolve, reject);
      if (decoded && decoded.then) decoded.then(resolve, reject);
    }))
    .then((buf) => {
      const ready = cfg.loop ? prepareLoop(g.ctx, buf) : buf;
      buffers.set(name, ready); failed.delete(name);
      return ready;
    })
    .catch((e) => { failed.set(name, { time: performance.now(), error: String(e && e.message || e) }); return null; })
    .finally(() => loading.delete(name));
  loading.set(name, p);
  return p;
}

function ramp(param, target, ms, ctx) {
  const t = ctx.currentTime;
  const current = param.value;
  param.cancelScheduledValues(t);
  param.setValueAtTime(current, t);
  param.linearRampToValueAtTime(target, t + Math.max(1, ms) / 1000);
}

function stopVoice(v, ms = 80) {
  try {
    ramp(v.gain.gain, 0, ms, v.ctx);
    v.src.stop(v.ctx.currentTime + ms / 1000 + 0.01);
  } catch {}
}

function disposeLoop(name, loop) {
  clearTimeout(loop.timer);
  try { loop.src.stop(); } catch {}
  try { loop.src.disconnect(); loop.gain.disconnect(); } catch {}
  if (loops.get(name) === loop) loops.delete(name);
}

function startLoop(name, buf, target, ms) {
  const cfg = AUDIO_EVENTS[name], g = graph();
  if (!g || !buf || !enabled || isDisabledAudio(name)) return;
  const slot = loops.get(name);
  if (!slot || !slot.pending) return;
  const src = g.ctx.createBufferSource();
  const gain = g.ctx.createGain();
  src.buffer = buf; src.loop = true;
  src.loopStart = 0; src.loopEnd = buf.duration;
  gain.gain.value = 0;
  src.connect(gain); gain.connect(destination(g, cfg.bus));
  const loop = { src, gain, ctx: g.ctx, active: true, pending: false, target, startedAt: performance.now(), timer: 0 };
  loops.set(name, loop);
  src.start(0, 0);
  ramp(gain.gain, target, ms, g.ctx);
  record(name, 'loop-start', { volume: target, loop: true, duration: buf.duration });
  if (cfg.bus === 'music' && host) host.musicChanged();
}

// 每個循環事件只有一個播放實例；淡出途中再次觸發時，直接接續原實例。
function setLoop(name, on, overrideVolume = null, fadeMs = null) {
  const cfg = AUDIO_EVENTS[name];
  if (!cfg || !cfg.loop || (on && isDisabledAudio(name))) return;
  let loop = loops.get(name);
  if (on && enabled) {
    const target = overrideVolume == null ? cfg.volume : overrideVolume;
    const ms = fadeMs == null ? cfg.fadeIn : fadeMs;
    if (!loop) {
      if (!graph()) return;
      const pending = { pending: true, active: true, target };
      loops.set(name, pending);
      // 已載入的音檔立即開始，Boss 結束時可直接切回危機音樂。
      if (buffers.has(name)) { startLoop(name, buffers.get(name), target, ms); return; }
      load(name).then((buf) => {
        if (loops.get(name) !== pending) return;
        if (!buf) { loops.delete(name); return; }
        startLoop(name, buf, pending.target, pending.fadeMs || ms);
      });
      return;
    }
    if (!loop.active || Math.abs(loop.target - target) > 0.001) {
      const duration = fadeMs != null ? fadeMs : (!loop.active ? cfg.fadeIn : Math.min(ms, 800));
      loop.target = target;
      loop.fadeMs = duration;
      clearTimeout(loop.timer);
      if (!loop.active) record(name, 'loop-resume', { volume: target });
      loop.active = true;
      if (!loop.pending) ramp(loop.gain.gain, target, duration, loop.ctx);
      if (cfg.bus === 'music' && host) host.musicChanged();
    }
    return;
  }
  if (!loop || !loop.active) return;
  if (loop.pending) { loops.delete(name); return; }
  const ms = fadeMs == null ? cfg.fadeOut : fadeMs;
  loop.active = false; loop.target = 0;
  ramp(loop.gain.gain, 0, ms, loop.ctx);
  record(name, 'loop-stop', { fadeMs: ms });
  clearTimeout(loop.timer);
  loop.timer = setTimeout(() => { if (!loop.active) disposeLoop(name, loop); }, ms + 40);
  if (cfg.bus === 'music' && host) host.musicChanged();
}

function attenuation(distance, maxDistance = 60) {
  if (!Number.isFinite(distance)) return 1;
  if (distance >= maxDistance + 25) return 0;
  const engine = globalThis.VoxelSFX;
  return engine && engine.distanceGain ? engine.distanceGain(distance) : Math.min(1, 7 / Math.max(7, distance));
}

export const audioManager = {
  events: AUDIO_EVENTS,
  bind(h) { host = h; },
  unlock() {
    enabled = true;
    this.syncVolumes();
    if (!graph()) return;
    // 短音效先載入；較長的循環音在第一次需要時才載入。
    for (const [name, cfg] of Object.entries(AUDIO_EVENTS)) if (!cfg.loop) load(name);
  },
  syncVolumes() {
    if (!musicOut) return;
    const v = volumes();
    const level = v.muted ? 0 : Math.max(0, Math.min(1, (v.master / 100) * (v.bgm / 100)));
    musicOut.gain.setTargetAtTime(level, musicCtx.currentTime, 0.03);
  },
  // 回傳 true = 此事件已處理（含靜音或限流）；false = 尚未載入，可用原本音效備援。
  play(name, opts = {}) {
    // 回傳 true 表示已處理，避免呼叫端改播合成備援音（例如天氣打雷的 skyImpact）。
    if (isDisabledAudio(name)) return true;
    const cfg = AUDIO_EVENTS[name];
    if (!cfg) return false;
    if (cfg.loop) { setLoop(name, opts.on !== false, opts.volume == null ? null : opts.volume); return true; }
    const g = graph();
    if (!g || !enabled) return false;
    if (isMuted(cfg.bus)) return true;
    const buf = buffers.get(name);
    if (!buf) { load(name); return false; }
    const now = performance.now();
    const key = opts.category ? name + ':' + opts.category : opts.actor != null ? name + ':' + opts.actor : name;
    if (lastAt.has(key) && now - lastAt.get(key) < cfg.gap) return true;

    let gainValue = cfg.volume * (Number.isFinite(opts.gain) ? opts.gain : 1);
    if (opts.remote) {
      if (cfg.bus !== 'ui') gainValue *= attenuation(opts.distance);
    }
    if (gainValue <= 0.001) return true;
    let count = 0;
    for (const v of voices) if (v.name === name) count++;
    if (count >= cfg.max || voices.size >= 16) return true;
    const budget = globalThis.__voxelVoiceBudget;
    if (budget) {
      const cat = budget.categoryOfSample(name, cfg.bus);
      const durMs = buf && buf.duration ? buf.duration * 1000 : 400;
      if (!budget.tryAcquire(cat, durMs)) return true;
    }
    lastAt.set(key, now);
    try {
      const src = g.ctx.createBufferSource();
      const gain = g.ctx.createGain();
      src.buffer = buf;
      src.playbackRate.value = cfg.jitter ? 1 + (Math.random() * 2 - 1) * cfg.jitter : 1;
      gain.gain.value = gainValue;
      let tail = src;
      let filter = null;
      if (cfg.lowpass) {
        filter = g.ctx.createBiquadFilter(); filter.type = 'lowpass';
        filter.frequency.value = cfg.lowpass; filter.Q.value = 0.5;
        src.connect(filter); tail = filter;
      }
      tail.connect(gain); gain.connect(destination(g, cfg.bus));
      const delay = Math.max(0, Math.min(0.3, opts.delay || 0));
      const voice = { name, src, gain, ctx: g.ctx };
      voices.add(voice);
      src.onended = () => {
        voices.delete(voice);
        try { src.disconnect(); if (filter) filter.disconnect(); gain.disconnect(); } catch {}
      };
      src.start(g.ctx.currentTime + delay);
      record(name, 'play', { volume: gainValue, pitch: src.playbackRate.value, delay, actor: opts.actor == null ? null : opts.actor, category: opts.category || null });
      return true;
    } catch (e) { record(name, 'error', { error: String(e) }); return false; }
  },

  setLoop,
  isMusicActive() {
    const l = loops.get('core_crisis');
    return !!(l && l.active && !l.pending);
  },

  // 由遊戲傳入目前場景狀態；集中決定所有循環音，避免場景切換後殘留。
  updateScene(s) {
    if (!graph() || !enabled) return;
    const now = performance.now();
    const inHub = !!s.joined && s.inHub;
    const inCombat = !!s.joined && s.combat;
    const inBattleMap = !!s.joined && !s.inHub;
    const weather = inCombat ? s.weather : null;
    const sceneKey = s.joined ? (inHub ? 'hub' : 'stage') : 'none';
    if (sceneKey !== lastScene) {
      nextBirdAt = now + 6000 + Math.random() * 9000;
      lastScene = sceneKey;
    }
    // 核心生命使用遲滯：低於 30% 進入，回到 40% 以上才離開。
    if (!inCombat) crisis = false;
    else if (Number.isFinite(s.coreRatio)) {
      if (s.coreRatio < 0.3) crisis = true;
      else if (s.coreRatio >= 0.4) crisis = false;
    }
    const wantMusic = inCombat && !s.boss && (crisis || weather === 'blood_moon') && (!host || host.isMusicPlaying());
    setLoop('core_crisis', wantMusic);

    const duck = s.boss && inBattleMap ? Math.pow(10, -4.5 / 20) : 1;
    const updateAmbient = (name, base, fade) => {
      if (base > 0) {
        const loop = loops.get(name);
        const target = Math.round(base * duck * 10000) / 10000;
        if (loop && loop.active && Math.abs(loop.target - target) < 0.0001) return;
        setLoop(name, true, target, fade == null ? null : fade);
      } else setLoop(name, false);
    };
    updateAmbient('hub_sea', inHub ? AUDIO_EVENTS.hub_sea.volume * (s.nearCoast ? 1.2 : 1) : 0);

    let wind = 0;
    if (inHub) wind = 0.10;
    else if (inBattleMap && s.cloud) wind = AUDIO_EVENTS.wind.volume + (weather === 'tailwind' ? 0.03 : 0);
    else if (weather === 'tailwind') wind = AUDIO_EVENTS.wind.volume;
    const prevWeather = this._weather;
    const windLoop = loops.get('wind');
    let windFade = null;
    if (windLoop && windLoop.active && prevWeather === 'tailwind' && weather !== 'tailwind') windFade = 1500;
    else if (weather === 'tailwind' && prevWeather !== 'tailwind') windFade = 800;
    updateAmbient('wind', wind, windFade);
    updateAmbient('rain', weather === 'thunderstorm' ? AUDIO_EVENTS.rain.volume : 0);
    this._weather = weather;

    const birds = (inHub || (inBattleMap && s.biome === 'spore_jungle')) &&
      weather !== 'thunderstorm' && weather !== 'blood_moon' && !s.boss;
    if (!birds) {
      for (const v of voices) if (v.name === 'bird' && !v.stopping) { v.stopping = true; stopVoice(v, 150); }
    } else if (now >= nextBirdAt) {
      this.play('bird');
      nextBirdAt = now + 6000 + Math.random() * 9000;
    }
  },
  resetCrisis() { crisis = false; },
  stop() {
    for (const [name, loop] of [...loops]) {
      if (loop.pending) loops.delete(name);
      else disposeLoop(name, loop);
    }
    for (const v of voices) stopVoice(v, 20);
    crisis = false;
    enabled = false;
  },
  preloadAll() { return Promise.all(Object.keys(AUDIO_EVENTS).map(load)); },
  info() {
    const activeLoops = {};
    for (const [name, l] of loops) activeLoops[name] = {
      pending: !!l.pending, active: l.active, target: l.target,
      gain: l.gain ? l.gain.gain.value : 0, loop: l.src ? l.src.loop : false,
      duration: l.src && l.src.buffer ? l.src.buffer.duration : 0,
    };
    return {
      loaded: [...buffers.keys()], failed: Object.fromEntries([...failed].map(([k, v]) => [k, v.error])),
      loops: activeLoops, voices: voices.size, crisis,
      musicLevel: musicOut ? musicOut.gain.value : 0, history: history.slice(),
    };
  },
};
