// 純 Web Audio 程式合成音效 / 背景音樂（不需任何外部音檔）
const DEF = { master: 75, bgm: 45, sfx: 80, muted: false };
let ctx = null, masterGain = null, bgmGain = null, sfxGain = null, noiseBuf = null;
let vols = { ...DEF };
let mode = 'peace', playing = false, timer = null, nextTime = 0, step = 0;
let bgmEl = null, wantBgm = false;
// ---------- Boss 戰鬥音樂：與平時 BGM 平滑交叉淡入淡出 ----------
// 20261228q 8 首生態 BGM（public/bgm/，-16.4 LUFS 統一響度、無縫循環）；bgm_custom.mp3 保留不刪、不再預設播放
const BGM_BOSS_SRC = '/bgm/bgm_boss.mp3?v=20261228q';
const BOSS_BGM_SRC = { boss: BGM_BOSS_SRC };
const BIOME_BGM_SRC = {
  hub: '/bgm/bgm_hub.mp3?v=20261228q',
  lava_rift: '/bgm/bgm_lava_rift.mp3?v=20261228q',
  spore_jungle: '/bgm/bgm_spore_jungle.mp3?v=20261228q',
  dragon_altar: '/bgm/bgm_dragon_altar.mp3?v=20261228q',
  gravity_crystal: '/bgm/bgm_gravity_crystal.mp3?v=20261228q',
  cloud_islands: '/bgm/bgm_cloud_islands.mp3?v=20261228q',
  endless: '/bgm/bgm_endless.mp3?v=20261228q',
  // 舊關卡生態沿用最接近的種族島曲目
  plains: '/bgm/bgm_spore_jungle.mp3?v=20261228q',
  ruins: '/bgm/bgm_spore_jungle.mp3?v=20261228q',
  hell: '/bgm/bgm_lava_rift.mp3?v=20261228q',
  tundra: '/bgm/bgm_cloud_islands.mp3?v=20261228q',
  sky: '/bgm/bgm_cloud_islands.mp3?v=20261228q',
  sky_islands: '/bgm/bgm_cloud_islands.mp3?v=20261228q',
  canyon: '/bgm/bgm_dragon_altar.mp3?v=20261228q',
  storm: '/bgm/bgm_gravity_crystal.mp3?v=20261228q',
  graveyard: '/bgm/bgm_endless.mp3?v=20261228q',
  boss_rush: '/bgm/bgm_endless.mp3?v=20261228q',
};
const BGM_CROSSFADE_MS = 1200;
let sceneBiome = 'hub'; // 伺服器同步的生態（選關倒數時會先預覽關卡生態）
let scenePhase = 'hub'; // hub / launching 視為尚未進入戰鬥地圖 → 主城曲
const hubPhase = (ph) => !ph || ph === 'hub' || ph === 'launching';
const biomeEls = {};
let biomeWanted = 'hub';
const bossEls = {};
let bossWanted = null; // 'boss' = 播放 Boss 戰曲（null = 平時音樂）
let bossKind = null; // 最近一次的 Boss 種類（除錯用）
const fades = new Map(); // el -> { target, timer }
const bgmLevel = () => (vols.muted ? 0 : Math.max(0, Math.min(1, (vols.master / 100) * (vols.bgm / 100))));
const fadeList = new Set();
let fadeRaf = 0;
function fadeTick() {
  fadeRaf = 0;
  const now = performance.now();
  for (const f of [...fadeList]) {
    const k = Math.min(1, (now - f.t0) / f.ms);
    try { f.el.volume = Math.max(0, Math.min(1, f.from + (f.target - f.from) * k)); } catch {}
    if (k >= 1) {
      fadeList.delete(f); fades.delete(f.el);
      if (f.pauseAtEnd && f.target <= 0.001) { try { f.el.pause(); } catch {} }
    }
  }
  if (fadeList.size) fadeRaf = requestAnimationFrame(fadeTick);
}
function fadeTo(el, target, ms, pauseAtEnd) {
  if (!el) return;
  const prev = fades.get(el);
  if (prev) fadeList.delete(prev);
  const f = { el, from: el.volume, target, t0: performance.now(), ms: Math.max(1, ms), pauseAtEnd };
  fades.set(el, f); fadeList.add(f);
  if (!fadeRaf) fadeRaf = requestAnimationFrame(fadeTick);
  // 保險：若分頁在背景 rAF 暫停，時間到直接套用目標音量
  setTimeout(() => { if (fadeList.has(f)) { fadeList.delete(f); fades.delete(el); try { el.volume = target; } catch {} if (pauseAtEnd && target <= 0.001) { try { el.pause(); } catch {} } } }, ms + 250);
}
function ensureBossEl(kind) {
  if (bossEls[kind]) return bossEls[kind];
  const el = new Audio(BOSS_BGM_SRC[kind]);
  el.loop = true; el.preload = 'auto'; el.volume = 0;
  bossEls[kind] = el;
  return el;
}
function ensureBiomeEl(b) {
  const url = BIOME_BGM_SRC[b] || BIOME_BGM_SRC.hub;
  if (biomeEls[url]) return biomeEls[url];
  const el = new Audio(url);
  el.loop = true; el.preload = 'auto'; el.volume = 0;
  biomeEls[url] = el;
  return el;
}
function currentNormalEl() { return ensureBiomeEl(biomeWanted); }
function applyBiomeBgm(b, fadeMs = BGM_CROSSFADE_MS) {
  biomeWanted = BIOME_BGM_SRC[b] ? b : 'hub';
  const targetEl = currentNormalEl();
  bgmEl = targetEl;
  const lvl = bgmLevel();
  for (const el of Object.values(biomeEls)) {
    if (el !== targetEl) fadeTo(el, 0, fadeMs, true);
  }
  if (!bossWanted && wantBgm) {
    if (targetEl.paused) targetEl.play().catch(() => {});
    fadeTo(targetEl, lvl, fadeMs, false);
  }
}
function applyBossBgm(kind, fadeMs = BGM_CROSSFADE_MS) {
  const lvl = bgmLevel();
  // 20261228q 不可呼叫 ensureBgm()：它會 syncBgmVol() 把平時曲瞬間歸零，導致 Boss 進出時沒有交叉淡出
  const normal = currentNormalEl(); bgmEl = normal;
  if (kind && BOSS_BGM_SRC[kind]) {
    const el = ensureBossEl(kind);
    for (const k of Object.keys(bossEls)) if (k !== kind) fadeTo(bossEls[k], 0, fadeMs, true);
    for (const bEl of Object.values(biomeEls)) fadeTo(bEl, 0, fadeMs, true);
    if (wantBgm) {
      if (el.paused) { try { el.currentTime = 0; } catch {} el.play().catch(() => {}); }
      fadeTo(el, lvl, fadeMs, false);
    }
  } else {
    for (const k of Object.keys(bossEls)) fadeTo(bossEls[k], 0, fadeMs + 400, true);
    if (wantBgm) {
      if (normal.paused) normal.play().catch(() => {});
      fadeTo(normal, lvl, fadeMs + 400, false);
    }
  }
}
function syncBgmVol() {
  const lvl = bgmLevel();
  const activeNormal = currentNormalEl();
  const set = (el, active) => { if (!el) return; const f = fades.get(el); if (f) { f.target = active ? lvl : 0; return; } el.volume = active ? lvl : 0; };
  for (const el of Object.values(biomeEls)) set(el, !bossWanted && el === activeNormal);
  for (const k of Object.keys(bossEls)) set(bossEls[k], bossWanted === k);
}
function ensureBgm() { bgmEl = currentNormalEl(); syncBgmVol(); return bgmEl; }
// Boss 進場警報：3 聲急促升降的復古警報 + 低頻重擊
function bossAlarm() {
  if (!ensure()) return false;
  if (ctx.state !== 'running') ctx.resume().catch(() => {});
  const t0 = ctx.currentTime + 0.01;
  for (let i = 0; i < 3; i++) {
    const t = t0 + i * 0.42;
    tone({ type: 'sawtooth', freq: 520, t, dur: 0.2, vol: 0.22, slideTo: 980, attack: 0.01 });
    tone({ type: 'square', freq: 980, t: t + 0.2, dur: 0.2, vol: 0.16, slideTo: 560, attack: 0.005 });
    tone({ type: 'square', freq: 261, t, dur: 0.4, vol: 0.06, detune: -12 });
  }
  const ti = t0 + 1.26;
  tone({ type: 'sine', freq: 110, t: ti, dur: 0.9, vol: 0.6, slideTo: 32 });
  tone({ type: 'sawtooth', freq: 70, t: ti, dur: 0.7, vol: 0.18, slideTo: 30 });
  noise({ t: ti, dur: 0.5, vol: 0.25, freq: 900, slideTo: 80 });
  return true;
}
let activeVoices = 0;
const lastPlay = {};

function applyVolumes(smooth = true) {
  syncBgmVol();
  if (!ctx) return;
  const t = ctx.currentTime, tc = smooth ? 0.05 : 0;
  const m = vols.muted ? 0 : vols.master / 100;
  masterGain.gain.setTargetAtTime(m, t, tc);
  bgmGain.gain.setTargetAtTime(vols.bgm / 100, t, tc);
  sfxGain.gain.setTargetAtTime(vols.sfx / 100, t, tc);
}

function ensure() {
  if (ctx) return true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  masterGain = ctx.createGain();
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -10; comp.ratio.value = 6;
  masterGain.connect(comp); comp.connect(ctx.destination);
  bgmGain = ctx.createGain(); bgmGain.connect(masterGain);
  sfxGain = ctx.createGain(); sfxGain.connect(masterGain);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  applyVolumes(false);
  try { preloadSamples(); } catch {}
  return true;
}

const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

// 單一音符：type 波形, freq 起頻, t 開始, dur 長度, vol 音量, dest 輸出, slideTo 滑音終頻
function tone(o) {
  if (!ctx) return;
  const { type = 'square', freq = 440, t = ctx.currentTime, dur = 0.15, vol = 0.2, dest = sfxGain, slideTo = null, attack = 0.005, detune = 0 } = o;
  if (dest === sfxGain && activeVoices >= 18) return;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
  osc.detune.value = detune;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g); g.connect(dest);
  osc.start(t); osc.stop(t + dur + 0.02);
  if (dest === sfxGain) { activeVoices++; osc.onended = () => { activeVoices = Math.max(0, activeVoices - 1); }; }
}

function noise(o) {
  if (!ctx) return;
  const { t = ctx.currentTime, dur = 0.1, vol = 0.3, dest = sfxGain, filter = 'lowpass', freq = 2000, slideTo = null, q = 0.8 } = o;
  if (dest === sfxGain && activeVoices >= 18) return;
  const src = ctx.createBufferSource(); src.buffer = noiseBuf;
  const f = ctx.createBiquadFilter(); f.type = filter; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
  if (slideTo) f.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f); f.connect(g); g.connect(dest);
  src.start(t); src.stop(t + dur + 0.02);
  if (dest === sfxGain) { activeVoices++; src.onended = () => { activeVoices = Math.max(0, activeVoices - 1); }; }
}

// ---------------- 背景音樂 ----------------
// 音階：C 大調五聲音階為主，活潑的體素風
const PEACE = {
  bpm: 115,
  lead: [72, 0, 76, 79, 0, 76, 74, 0, 72, 0, 69, 72, 74, 0, 0, 0,
         76, 0, 79, 81, 0, 79, 76, 0, 74, 76, 74, 72, 69, 0, 0, 0],
  bass: [48, 0, 55, 0, 48, 0, 55, 0, 53, 0, 60, 0, 53, 0, 60, 0,
         45, 0, 52, 0, 45, 0, 52, 0, 43, 0, 50, 0, 43, 0, 50, 0],
  chord: [[60, 64, 67], null, null, null, [60, 64, 67], null, null, null, [60, 65, 69], null, null, null, [60, 65, 69], null, null, null,
          [57, 60, 64], null, null, null, [57, 60, 64], null, null, null, [55, 59, 62], null, null, null, [55, 59, 62], null, null, null],
};
const BATTLE = {
  bpm: 142,
  lead: [69, 69, 72, 69, 76, 0, 74, 72, 69, 69, 72, 74, 76, 77, 76, 74,
         69, 69, 72, 69, 76, 0, 79, 77, 76, 74, 72, 74, 71, 0, 68, 0],
  bass: [45, 45, 57, 45, 45, 45, 57, 45, 41, 41, 53, 41, 43, 43, 55, 43,
         45, 45, 57, 45, 45, 45, 57, 45, 41, 41, 53, 41, 40, 40, 52, 40],
  chord: null,
};

function scheduleStep(s, t, m) {
  const beat = 60 / m.bpm / 2; // 八分音符? 用十六分音符
  const i = s % 32;
  if (m === PEACE) {
    const n = PEACE.lead[i];
    if (n) { // 木琴：正弦 + 高八度泛音
      tone({ type: 'sine', freq: midi(n), t, dur: beat * 1.8, vol: 0.32, dest: bgmGain, attack: 0.003 });
      tone({ type: 'triangle', freq: midi(n) * 4, t, dur: beat * 0.4, vol: 0.06, dest: bgmGain });
    }
    const b = PEACE.bass[i];
    if (b) tone({ type: 'triangle', freq: midi(b), t, dur: beat * 1.6, vol: 0.28, dest: bgmGain });
    const c = PEACE.chord[i];
    if (c) for (const cn of c) tone({ type: 'sine', freq: midi(cn), t, dur: beat * 3.5, vol: 0.05, dest: bgmGain, attack: 0.05 });
    if (i % 4 === 2) noise({ t, dur: 0.04, vol: 0.05, dest: bgmGain, filter: 'highpass', freq: 6000 }); // 輕沙鈴
    if (i % 8 === 0) tone({ type: 'sine', freq: 120, t, dur: 0.12, vol: 0.25, dest: bgmGain, slideTo: 45 });
  } else {
    const n = BATTLE.lead[i];
    if (n) {
      tone({ type: 'square', freq: midi(n), t, dur: beat * 0.9, vol: 0.11, dest: bgmGain });
      tone({ type: 'sawtooth', freq: midi(n), t, dur: beat * 0.9, vol: 0.05, dest: bgmGain, detune: 8 });
    }
    const b = BATTLE.bass[i];
    if (b) tone({ type: 'sawtooth', freq: midi(b), t, dur: beat * 0.8, vol: 0.16, dest: bgmGain });
    if (i % 4 === 0) tone({ type: 'sine', freq: 150, t, dur: 0.16, vol: 0.45, dest: bgmGain, slideTo: 40 }); // 大鼓
    if (i % 8 === 4) noise({ t, dur: 0.12, vol: 0.18, dest: bgmGain, filter: 'bandpass', freq: 1800, q: 0.7 }); // 小鼓
    if (i % 2 === 1) noise({ t, dur: 0.03, vol: 0.06, dest: bgmGain, filter: 'highpass', freq: 7000 });
  }
}

function scheduler() {
  if (!playing || !ctx) return;
  const m = mode === 'battle' ? BATTLE : PEACE;
  const stepDur = 60 / m.bpm / 4;
  if (nextTime < ctx.currentTime) nextTime = ctx.currentTime + 0.05;
  while (nextTime < ctx.currentTime + 0.25) {
    scheduleStep(step, nextTime, m);
    nextTime += stepDur;
    step++;
  }
}

// ---------------- 音效 ----------------
const SFX = {
  // 🃏 戰術三選一開卡提示音（v20261223u）：柔和魔法墊底和弦＋三張卡依序「翻開」的清脆亮音（對齊 0/90/180ms 交錯彈入）＋微光尾音
  // 20261223x 種下種子開戰倒數：每秒一聲清脆提示音（最後 1 秒較高）
  seedCountdown(t, opts = {}) {
    const n = Number(opts && opts.n) || 3;
    const f = n <= 1 ? 987.77 : 739.99;
    tone({ type: 'sine', freq: f, t, dur: 0.16, vol: 0.11, attack: 0.005 });
    tone({ type: 'triangle', freq: f * 2, t, dur: 0.09, vol: 0.04 });
  },
  // 20261223x 開戰瞬間：上揚號角
  seedGo(t) {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      tone({ type: 'triangle', freq: f, t: t + i * 0.06, dur: 0.28, vol: 0.1 });
    });
    tone({ type: 'sine', freq: 1567.98, t: t + 0.24, dur: 0.4, vol: 0.05 });
  },
  draftOpen(t) {
    // 墊底：上行魔法大和弦（C5 E5 G5），柔和不搶戲
    [523.25, 659.25, 783.99].forEach((f, i) => {
      tone({ type: 'sine', freq: f, t: t + i * 0.015, dur: 0.55, vol: 0.06, attack: 0.03 });
    });
    noise({ t, dur: 0.35, vol: 0.05, filter: 'bandpass', freq: 1800, slideTo: 6500, q: 1.2 });
    // 三張卡依序翻開：每張一聲短促紙牌「唰」＋一個上揚亮音
    [1046.5, 1318.51, 1567.98].forEach((f, i) => {
      const tt = t + 0.06 + i * 0.09;
      noise({ t: tt, dur: 0.05, vol: 0.07, filter: 'highpass', freq: 3200 });
      tone({ type: 'triangle', freq: f, t: tt, dur: 0.2, vol: 0.1 });
      tone({ type: 'sine', freq: f * 2, t: tt + 0.01, dur: 0.14, vol: 0.035 });
    });
    // 尾音：高八度微光
    tone({ type: 'sine', freq: 2093, t: t + 0.33, dur: 0.38, vol: 0.045, slideTo: 2637 });
  },
  // 🃏 選中強化卡確認音（v20261223u）：飽滿的強化套用「叮咚」上行＋低頻能量落點；稀有／傳說再疊加更亮的泛音
  draftPick(t, o) {
    const rar = (o && o.rarity) || 'common';
    const lift = rar === 'legendary' ? 1.0 : rar === 'rare' ? 0.5 : 0;
    tone({ type: 'sine', freq: 150, t, dur: 0.22, vol: 0.22, slideTo: 70 });
    [659.25, 987.77, 1318.51].forEach((f, i) => {
      tone({ type: 'triangle', freq: f, t: t + i * 0.055, dur: 0.26, vol: 0.14 });
      tone({ type: 'sine', freq: f * 2, t: t + i * 0.055, dur: 0.18, vol: 0.04 + lift * 0.02 });
    });
    if (rar !== 'common') {
      [1567.98, 2093, 2637].forEach((f, i) => {
        tone({ type: 'sine', freq: f, t: t + 0.17 + i * 0.05, dur: 0.3, vol: 0.05 + lift * 0.02 });
      });
    }
    if (rar === 'legendary') {
      [3136, 3951].forEach((f, i) => tone({ type: 'sine', freq: f, t: t + 0.3 + i * 0.06, dur: 0.36, vol: 0.035 }));
      noise({ t: t + 0.16, dur: 0.3, vol: 0.04, filter: 'highpass', freq: 6000 });
    }
  },
  rifle(t) { noise({ t, dur: 0.09, vol: 0.35, freq: 3500, slideTo: 400 }); tone({ type: 'square', freq: 900, t, dur: 0.07, vol: 0.12, slideTo: 180 }); },
  shotgun(t) { noise({ t, dur: 0.22, vol: 0.5, freq: 2200, slideTo: 150 }); tone({ type: 'sawtooth', freq: 160, t, dur: 0.18, vol: 0.25, slideTo: 50 }); },
  sniper(t) { noise({ t, dur: 0.3, vol: 0.55, freq: 5000, slideTo: 200 }); tone({ type: 'square', freq: 1400, t, dur: 0.25, vol: 0.16, slideTo: 90 }); tone({ type: 'sine', freq: 2200, t: t + 0.05, dur: 0.35, vol: 0.05, slideTo: 1200 }); },
  reload(t) { noise({ t, dur: 0.05, vol: 0.25, filter: 'bandpass', freq: 2500, q: 3 }); noise({ t: t + 0.18, dur: 0.06, vol: 0.3, filter: 'bandpass', freq: 1600, q: 3 }); tone({ type: 'square', freq: 600, t: t + 0.36, dur: 0.05, vol: 0.1 }); noise({ t: t + 0.36, dur: 0.04, vol: 0.25, filter: 'bandpass', freq: 3200, q: 4 }); },
  melee(t) { noise({ t, dur: 0.16, vol: 0.3, filter: 'bandpass', freq: 900, slideTo: 3500, q: 1.5 }); },
  hit(t) { tone({ type: 'triangle', freq: 320, t, dur: 0.08, vol: 0.3, slideTo: 140 }); noise({ t, dur: 0.06, vol: 0.2, freq: 1800 }); },
  headshot(t) { tone({ type: 'sine', freq: 2400, t, dur: 0.35, vol: 0.22 }); tone({ type: 'sine', freq: 3610, t, dur: 0.25, vol: 0.1 }); tone({ type: 'sine', freq: 5400, t, dur: 0.12, vol: 0.05 }); },
  mobDeath(t) { noise({ t, dur: 0.2, vol: 0.35, freq: 2500, slideTo: 300 }); [0, 0.05, 0.1].forEach((d, i) => tone({ type: 'square', freq: 500 - i * 120, t: t + d, dur: 0.06, vol: 0.12, slideTo: 200 })); },
  placeTile(t) { tone({ type: 'triangle', freq: 180, t, dur: 0.12, vol: 0.35, slideTo: 90 }); noise({ t, dur: 0.08, vol: 0.2, freq: 900 }); tone({ type: 'sine', freq: 520, t: t + 0.06, dur: 0.1, vol: 0.12 }); },
  placeTower(t) { [0, 0.08, 0.16].forEach((d, i) => { tone({ type: 'square', freq: 300 + i * 150, t: t + d, dur: 0.08, vol: 0.14 }); noise({ t: t + d, dur: 0.05, vol: 0.18, filter: 'bandpass', freq: 1200 + i * 600, q: 2 }); }); },
  towerShot(t, o) {
    // 20261223y：各流派各自節流（多座不同流派的塔同時開火不會互相吃掉聲音）
    const cat = towerShotCat(o && o.towerType);
    const nowMs = performance.now();
    if (nowMs - (towerCatLast[cat] || 0) < 70) return;
    towerCatLast[cat] = nowMs;
    if (o.towerType === 'ice') { tone({ type: 'sine', freq: 1800, t, dur: 0.18, vol: 0.1, slideTo: 2600 }); tone({ type: 'triangle', freq: 3200, t: t + 0.03, dur: 0.12, vol: 0.04 }); }
    else if (o.towerType === 'cannon') { tone({ type: 'sine', freq: 130, t, dur: 0.3, vol: 0.4, slideTo: 35 }); noise({ t, dur: 0.28, vol: 0.3, freq: 1200, slideTo: 100 }); }
    else if (o.towerType === 'sky_cannon') { SFX.skyLock(t, o); }
    else { noise({ t, dur: 0.05, vol: 0.16, freq: 3000, slideTo: 600 }); tone({ type: 'square', freq: 1100, t, dur: 0.04, vol: 0.06, slideTo: 400 }); }
  },
  // ⚔️ 劍士：低頻破空揮斬＋金屬高頻劍鳴＋命中斬切爆音（帶微妙音高隨機與等級強化）
  classSword(t, o) {
    const lv = Math.max(1, Math.min(5, o.level || 1));
    const j = 0.94 + Math.random() * 0.12;
    const pwr = 1 + (lv - 1) * 0.07;
    noise({ t, dur: 0.2, vol: Math.min(0.45, 0.28 * pwr), filter: 'bandpass', freq: 520 * j, slideTo: 2200 * j, q: 1.4 });
    tone({ type: 'sawtooth', freq: 165 * j, t, dur: 0.19, vol: Math.min(0.32, 0.2 * pwr), slideTo: 52 * j });
    tone({ type: 'triangle', freq: 1480 * j, t: t + 0.02, dur: 0.22, vol: Math.min(0.22, 0.13 * pwr), slideTo: 2420 * j });
    tone({ type: 'sine', freq: 2960 * j, t: t + 0.03, dur: 0.18 + lv * 0.02, vol: 0.07 * pwr, slideTo: 1850 * j });
    if (o.hits > 0) {
      noise({ t: t + 0.045, dur: 0.13, vol: 0.34, filter: 'highpass', freq: 1500 * j, slideTo: 420 });
      tone({ type: 'square', freq: 240 * j, t: t + 0.045, dur: 0.12, vol: 0.2, slideTo: 64 });
    }
  },
  // 🛡️ 盾兵：厚重低音盾砸地轟鳴＋清脆結晶力場展開共鳴音
  classShield(t, o) {
    const lv = Math.max(1, Math.min(5, o.level || 1));
    const j = 0.96 + Math.random() * 0.08;
    tone({ type: 'sine', freq: 122 * j, t, dur: 0.36, vol: 0.44, slideTo: 32 });
    noise({ t, dur: 0.26, vol: 0.36, filter: 'lowpass', freq: 950, slideTo: 110 });
    const chord = [660, 990, 1320, 1760];
    for (let i = 0; i < chord.length; i++) {
      tone({ type: i % 2 ? 'triangle' : 'sine', freq: chord[i] * j, t: t + 0.035 + i * 0.028, dur: 0.28 + lv * 0.03, vol: 0.11 - i * 0.015, slideTo: chord[i] * j * 1.04 });
    }
  },
  // 🔧 工程師：科技感電弧充能上升音＋清脆機械超頻啟動脈衝聲
  classEngineer(t, o) {
    const lv = Math.max(1, Math.min(5, o.level || 1));
    const j = 0.96 + Math.random() * 0.08;
    tone({ type: 'sawtooth', freq: 260 * j, t, dur: 0.24, vol: 0.15, slideTo: 1240 * j });
    tone({ type: 'sine', freq: 520 * j, t: t + 0.02, dur: 0.22, vol: 0.14, slideTo: 1860 * j });
    noise({ t, dur: 0.2, vol: 0.18, filter: 'bandpass', freq: 2400, slideTo: 5200, q: 2.5 });
    [880, 1320, 1760].forEach((f, i) => {
      tone({ type: 'square', freq: f * j, t: t + 0.14 + i * 0.045, dur: 0.11 + lv * 0.015, vol: 0.1 });
    });
  },
  // 🔨 敲擊升級錘：金屬鐵砧敲擊／升級成功和弦／Lv.5 分支提示音／失敗提示音
  hammerSwing(t) {
    const j = 0.95 + Math.random() * 0.1;
    tone({ type: 'triangle', freq: 1680 * j, t, dur: 0.13, vol: 0.2, slideTo: 1120 * j });
    tone({ type: 'sine', freq: 2680 * j, t, dur: 0.16, vol: 0.1, slideTo: 2100 * j });
    noise({ t, dur: 0.07, vol: 0.22, filter: 'bandpass', freq: 3400 * j, q: 2.8 });
  },
  hammerUpgrade(t, o) {
    const lv = Math.max(1, Math.min(10, o.level || 2));
    const base = 523.25 * Math.pow(2, Math.min(7, lv - 1) / 12);
    tone({ type: 'triangle', freq: 1920, t, dur: 0.12, vol: 0.18, slideTo: 1350 });
    noise({ t, dur: 0.06, vol: 0.18, filter: 'bandpass', freq: 3800, q: 3 });
    [1, 1.25, 1.5, 2].forEach((r, i) => {
      tone({ type: i === 3 ? 'triangle' : 'sine', freq: base * r, t: t + 0.03 + i * 0.055, dur: 0.26, vol: 0.15 });
    });
  },
  hammerBranch(t) {
    [659.25, 987.77, 1318.5].forEach((f, i) => {
      tone({ type: 'triangle', freq: f, t: t + i * 0.07, dur: 0.3, vol: 0.15 });
      tone({ type: 'sine', freq: f * 2, t: t + i * 0.07, dur: 0.22, vol: 0.06 });
    });
  },
  hammerFail(t) {
    tone({ type: 'triangle', freq: 195, t, dur: 0.12, vol: 0.2, slideTo: 135 });
    tone({ type: 'triangle', freq: 155, t: t + 0.11, dur: 0.14, vol: 0.18, slideTo: 105 });
  },
  // 🛰️ 天空砲：充能鎖定 → 軌道貫穿轟炸（支援原版／分支 A 集束／分支 B 精準死光）
  skyLock(t, o) {
    const br = o && o.branch;
    if (br === 'b') {
      tone({ type: 'sine', freq: 1180, t, dur: 0.14, vol: 0.11, slideTo: 2360 });
      tone({ type: 'triangle', freq: 1760, t: t + 0.07, dur: 0.14, vol: 0.1, slideTo: 2640 });
    } else if (br === 'a') {
      [780, 980, 1220].forEach((f, i) => tone({ type: 'square', freq: f, t: t + i * 0.045, dur: 0.07, vol: 0.07 }));
    } else {
      tone({ type: 'sine', freq: 340, t, dur: 0.22, vol: 0.14, slideTo: 920 });
      tone({ type: 'triangle', freq: 1320, t: t + 0.06, dur: 0.14, vol: 0.08, slideTo: 1760 });
    }
  },
  skyImpact(t, o) {
    const br = o && o.branch;
    const sub = !!(o && o.sub);
    const vScale = sub ? 0.6 : 1.0;
    if (br === 'b') {
      tone({ type: 'sawtooth', freq: 1920, t, dur: 0.34, vol: 0.18 * vScale, slideTo: 240 });
      tone({ type: 'sine', freq: 102, t, dur: 0.44, vol: 0.46 * vScale, slideTo: 24 });
      noise({ t, dur: 0.32, vol: 0.32 * vScale, filter: 'bandpass', freq: 2600, slideTo: 220, q: 1.2 });
    } else if (br === 'a') {
      const n = sub ? 2 : 3;
      for (let i = 0; i < n; i++) {
        const dt = i * 0.075;
        tone({ type: 'sine', freq: 125 - i * 12, t: t + dt, dur: 0.3, vol: 0.36 * vScale, slideTo: 30 });
        noise({ t: t + dt, dur: 0.24, vol: 0.28 * vScale, filter: 'lowpass', freq: 1650, slideTo: 110 });
      }
    } else {
      tone({ type: 'sine', freq: 108, t, dur: 0.42, vol: 0.45 * vScale, slideTo: 26 });
      tone({ type: 'sawtooth', freq: 420, t, dur: 0.22, vol: 0.14 * vScale, slideTo: 65 });
      noise({ t, dur: 0.35, vol: 0.34 * vScale, filter: 'lowpass', freq: 1850, slideTo: 90 });
    }
  },
  lootDrop(t) { [1319, 1760, 2093].forEach((f, i) => tone({ type: 'sine', freq: f, t: t + i * 0.07, dur: 0.25, vol: 0.1 })); },
  lootPickup(t, o) {
    const lv = Math.max(1, Math.min(4, o.level || 1));
    const base = 523 * Math.pow(2, (lv - 1) * 2 / 12);
    const seq = [1, 1.25, 1.5, 2].slice(0, lv + 1);
    seq.forEach((r, i) => tone({ type: lv >= 3 ? 'triangle' : 'sine', freq: base * r, t: t + i * 0.06, dur: 0.22 + lv * 0.05, vol: 0.18 }));
    if (lv === 4) tone({ type: 'sine', freq: base * 4, t: t + 0.24, dur: 0.5, vol: 0.08 });
  },
  socketCore(t) { [0, 4, 7, 12, 16].forEach((s, i) => { tone({ type: 'square', freq: midi(60 + s), t: t + i * 0.07, dur: 0.18, vol: 0.1 }); tone({ type: 'sine', freq: midi(72 + s), t: t + i * 0.07, dur: 0.2, vol: 0.08 }); }); },
  plantSeed(t) {
    noise({ t, dur: 0.18, vol: 0.22, filter: 'lowpass', freq: 900, slideTo: 200 });
    tone({ type: 'sine', freq: 180, t, dur: 0.16, vol: 0.25, slideTo: 90 });
    [76, 81, 84, 88].forEach((n, i) => tone({ type: 'triangle', freq: midi(n), t: t + 0.16 + i * 0.07, dur: 0.22, vol: 0.12 }));
    tone({ type: 'sine', freq: 2637, t: t + 0.46, dur: 0.35, vol: 0.06 });
  },
  cropGrow(t, o) {
    const st = Math.max(1, Math.min(4, (o && o.stage) || 2));
    [0, 4, 7, 12].forEach((s, i) => {
      tone({ type: 'triangle', freq: midi(64 + s + st), t: t + i * 0.08, dur: 0.3, vol: 0.14 });
      tone({ type: 'sine', freq: midi(76 + s + st), t: t + i * 0.08 + 0.02, dur: 0.25, vol: 0.06 });
    });
    noise({ t: t + 0.02, dur: 0.25, vol: 0.08, filter: 'bandpass', freq: 1800, slideTo: 3600, q: 1.5 });
    if (st >= 4) [72, 76, 79, 84, 88].forEach((n, i) => tone({ type: 'square', freq: midi(n), t: t + 0.36 + i * 0.09, dur: 0.3, vol: 0.07 }));
  },
  harvestBurst(t) {
    // 叮叮噹噹開獎
    const dings = [88, 91, 93, 96, 93, 100, 96, 103, 100, 105];
    dings.forEach((n, i) => {
      tone({ type: 'sine', freq: midi(n), t: t + i * 0.055, dur: 0.28, vol: 0.11 });
      tone({ type: 'triangle', freq: midi(n + 12), t: t + i * 0.055, dur: 0.12, vol: 0.04 });
    });
    // 大勝利和弦
    const t0 = t + 0.6;
    [[60, 64, 67, 72], [65, 69, 72, 77], [67, 71, 74, 79], [72, 76, 79, 84]].forEach((ch, k) => {
      ch.forEach((n) => { tone({ type: 'square', freq: midi(n), t: t0 + k * 0.22, dur: k === 3 ? 1.1 : 0.24, vol: 0.07 }); tone({ type: 'triangle', freq: midi(n - 12), t: t0 + k * 0.22, dur: k === 3 ? 1.1 : 0.24, vol: 0.09 }); });
    });
    noise({ t, dur: 0.5, vol: 0.12, filter: 'highpass', freq: 4000 });
  },
  // 20261224d 短促俐落的輕電子四連音：純 sine＋輕量 triangle，每顆短切，最後一顆不拉長，約 0.34 秒收尾，音量輕柔
  victory(t) {
    const seq = [[72, 0], [76, 0.08], [79, 0.16], [84, 0.24]]; // C5 E5 G5 C6
    for (const [n, d] of seq) {
      tone({ type: 'sine', freq: midi(n), t: t + d, dur: 0.10, vol: 0.07, attack: 0.004 });
      tone({ type: 'triangle', freq: midi(n), t: t + d, dur: 0.07, vol: 0.02, attack: 0.004 });
    }
  },
  hurt(t) { tone({ type: 'sawtooth', freq: 260, t, dur: 0.18, vol: 0.2, slideTo: 110 }); noise({ t, dur: 0.1, vol: 0.15, freq: 800 }); },
  coreHit(t) { tone({ type: 'sine', freq: 90, t, dur: 0.4, vol: 0.5, slideTo: 40 }); tone({ type: 'triangle', freq: 1400, t, dur: 0.5, vol: 0.1, slideTo: 900 }); noise({ t, dur: 0.2, vol: 0.2, freq: 1500, slideTo: 200 }); },
  preview(t) { [0, 4, 7, 12].forEach((s, i) => tone({ type: 'triangle', freq: midi(72 + s), t: t + i * 0.09, dur: 0.35, vol: 0.22 })); },
  // ---------- 3D 櫥窗商店 / 捏外形 / CS 輪盤轉蛋 / 高稀有破光特寫 專屬音效 ----------
  uiClick(t, o) {
    const pitch = (o && o.pitch) || 1;
    tone({ type: 'triangle', freq: 680 * pitch, t, dur: 0.055, vol: 0.14, slideTo: 920 * pitch });
    tone({ type: 'sine', freq: 1320 * pitch, t: t + 0.01, dur: 0.04, vol: 0.06 });
  },
  customApply(t) {
    [72, 76, 79, 84].forEach((n, i) => {
      tone({ type: 'triangle', freq: midi(n), t: t + i * 0.055, dur: 0.22, vol: 0.15 });
      tone({ type: 'sine', freq: midi(n + 12), t: t + i * 0.055 + 0.01, dur: 0.16, vol: 0.05 });
    });
  },
  skinEquip(t) {
    tone({ type: 'sine', freq: 240, t, dur: 0.18, vol: 0.22, slideTo: 580 });
    noise({ t, dur: 0.14, vol: 0.1, filter: 'bandpass', freq: 1600, slideTo: 3200, q: 1.6 });
    [76, 81, 88].forEach((n, i) => tone({ type: 'triangle', freq: midi(n), t: t + 0.07 + i * 0.06, dur: 0.24, vol: 0.14 }));
  },
  gachaTick(t, o) {
    const prog = Math.max(0, Math.min(1, Number(o && o.progress) || 0));
    const f = 620 + prog * 360;
    tone({ type: 'triangle', freq: f, t, dur: 0.038, vol: 0.17, slideTo: f * 0.65 });
    tone({ type: 'square', freq: f * 2.1, t, dur: 0.016, vol: 0.055 });
    noise({ t, dur: 0.02, vol: 0.07, filter: 'highpass', freq: 2800 });
  },
  gachaWin(t, o) {
    const r = (o && o.rarity) || 'uncommon';
    if (r === 'mythic' || r === 'legendary') {
      tone({ type: 'sine', freq: 110, t, dur: 0.36, vol: 0.35, slideTo: 55 });
      noise({ t, dur: 0.28, vol: 0.16, filter: 'bandpass', freq: 2200, slideTo: 4800, q: 1.1 });
      const seq = r === 'mythic' ? [60, 64, 67, 72, 76, 79, 84, 88] : [60, 64, 67, 72, 76, 79];
      seq.forEach((n, i) => {
        tone({ type: 'triangle', freq: midi(n), t: t + 0.04 + i * 0.065, dur: 0.45, vol: 0.16 });
        tone({ type: 'sine', freq: midi(n + 12), t: t + 0.04 + i * 0.065, dur: 0.35, vol: 0.08 });
      });
    } else if (r === 'epic') {
      [64, 68, 71, 76, 80].forEach((n, i) => {
        tone({ type: 'triangle', freq: midi(n), t: t + i * 0.06, dur: 0.34, vol: 0.16 });
        tone({ type: 'sine', freq: midi(n + 12), t: t + i * 0.06, dur: 0.22, vol: 0.07 });
      });
    } else {
      [67, 72, 76].forEach((n, i) => tone({ type: 'triangle', freq: midi(n), t: t + i * 0.065, dur: 0.24, vol: 0.15 }));
    }
  },
  lootCharge(t, o) {
    const r = (o && o.rarity) || 'epic';
    const top = r === 'mythic' ? 1180 : r === 'legendary' ? 980 : 820;
    tone({ type: 'sine', freq: 140, t, dur: 1.25, vol: 0.2, slideTo: top });
    tone({ type: 'triangle', freq: 210, t: t + 0.08, dur: 1.15, vol: 0.13, slideTo: top * 1.25 });
    // 漸快心跳鼓聲
    [0, 0.32, 0.6, 0.82, 1.0, 1.14].forEach((d, i) => {
      tone({ type: 'sine', freq: 95 + i * 16, t: t + d, dur: 0.11, vol: 0.22 + i * 0.03, slideTo: 42 });
    });
    noise({ t: t + 0.15, dur: 1.05, vol: 0.09, filter: 'bandpass', freq: 600, slideTo: 3600, q: 1.8 });
  },
  lootBurst(t, o) {
    const r = (o && o.rarity) || 'epic';
    // 破光爆開衝擊波
    tone({ type: 'sine', freq: 145, t, dur: 0.55, vol: 0.44, slideTo: 36 });
    noise({ t, dur: 0.45, vol: 0.26, filter: 'bandpass', freq: 1800, slideTo: 5200, q: 0.9 });
    if (r === 'mythic') {
      [[60, 67, 72], [64, 71, 76], [67, 74, 79], [72, 76, 79, 84]].forEach((ch, k) => {
        ch.forEach((n) => {
          tone({ type: 'square', freq: midi(n), t: t + 0.08 + k * 0.15, dur: k === 3 ? 1.15 : 0.24, vol: 0.075 });
          tone({ type: 'triangle', freq: midi(n), t: t + 0.08 + k * 0.15, dur: k === 3 ? 1.15 : 0.24, vol: 0.12 });
        });
      });
      [84, 88, 91, 96, 100].forEach((n, i) => tone({ type: 'sine', freq: midi(n), t: t + 0.18 + i * 0.06, dur: 0.45, vol: 0.09 }));
    } else if (r === 'legendary') {
      [62, 66, 69, 74, 78, 81, 86].forEach((n, i) => {
        tone({ type: 'triangle', freq: midi(n), t: t + 0.06 + i * 0.065, dur: 0.55, vol: 0.15 });
        tone({ type: 'sine', freq: midi(n + 12), t: t + 0.06 + i * 0.065, dur: 0.4, vol: 0.07 });
      });
    } else {
      [60, 63, 67, 72, 75, 79].forEach((n, i) => {
        tone({ type: 'triangle', freq: midi(n), t: t + 0.05 + i * 0.065, dur: 0.42, vol: 0.14 });
        tone({ type: 'sine', freq: midi(n + 12), t: t + 0.05 + i * 0.065, dur: 0.3, vol: 0.06 });
      });
    }
  },
  // 🏆 成就解鎖：金色號角四連和弦＋閃耀鈴音
  achieveUnlock(t) {
    tone({ type: 'sine', freq: 130.8, t, dur: 0.45, vol: 0.28, slideTo: 98 });
    noise({ t, dur: 0.22, vol: 0.11, filter: 'bandpass', freq: 2400, slideTo: 4800, q: 1.4 });
    [[60, 64, 67], [65, 69, 72], [67, 71, 74], [72, 76, 79, 84]].forEach((ch, k) => {
      const dt = 0.03 + k * 0.11;
      const dur = k === 3 ? 0.85 : 0.2;
      ch.forEach((n) => {
        tone({ type: 'triangle', freq: midi(n), t: t + dt, dur, vol: 0.13 });
        tone({ type: 'sawtooth', freq: midi(n), t: t + dt, dur: dur * 0.8, vol: 0.045 });
      });
    });
    [84, 88, 91, 96].forEach((n, i) => {
      tone({ type: 'sine', freq: midi(n), t: t + 0.32 + i * 0.055, dur: 0.38, vol: 0.08 });
    });
  },
  // 🏅 勳章配戴：金屬清脆扣合聲＋明亮泛音
  medalEquip(t) {
    noise({ t, dur: 0.045, vol: 0.14, filter: 'bandpass', freq: 4200, q: 3.2 });
    tone({ type: 'triangle', freq: 1480, t, dur: 0.09, vol: 0.16, slideTo: 1860 });
    tone({ type: 'sine', freq: 2349, t: t + 0.035, dur: 0.24, vol: 0.13 });
    tone({ type: 'sine', freq: 3136, t: t + 0.07, dur: 0.28, vol: 0.08 });
  },
  // 🎉 角色／防禦塔場外等級升級：明亮上行琶音
  levelUp(t, o) {
    const big = !!(o && o.milestone);
    const notes = big ? [67, 72, 76, 79, 84, 88] : [64, 67, 72, 76, 79];
    tone({ type: 'sine', freq: 220, t, dur: 0.3, vol: 0.18, slideTo: 330 });
    notes.forEach((n, i) => {
      tone({ type: 'triangle', freq: midi(n), t: t + i * 0.07, dur: 0.3, vol: 0.16 });
      tone({ type: 'sine', freq: midi(n + 12), t: t + i * 0.07 + 0.01, dur: 0.22, vol: 0.06 });
    });
    if (big) noise({ t: t + 0.3, dur: 0.3, vol: 0.08, filter: 'bandpass', freq: 3000, slideTo: 6000, q: 1.5 });
  },
  // ⭐ 熟練度升級：上行和弦（Lv.5/10/20 里程碑更華麗）
  masteryLevelUp(t, o) {
    const lv = Math.max(2, Number(o && o.level) || 2);
    const milestone = lv >= 20 ? 3 : lv >= 10 ? 2 : lv >= 5 ? 1 : 0;
    const notes = milestone >= 2 ? [62, 66, 69, 74, 78, 81, 86] : [60, 64, 67, 72, 76];
    tone({ type: 'sine', freq: 146.8, t, dur: 0.35, vol: 0.24, slideTo: 110 });
    notes.forEach((n, i) => {
      tone({ type: 'triangle', freq: midi(n), t: t + i * 0.065, dur: 0.34 + milestone * 0.1, vol: 0.15 });
      tone({ type: 'sine', freq: midi(n + 12), t: t + i * 0.065, dur: 0.26, vol: 0.075 });
    });
    if (milestone >= 1) {
      noise({ t: t + 0.18, dur: 0.28, vol: 0.1, filter: 'bandpass', freq: 2800, slideTo: 5200, q: 1.5 });
    }
  },
  // 🌊 關卡進場：破水水花聲（濾波浪花＋水滴清脆泛音）
  stageRiseWater(t, o) {
    const inten = Math.max(0.4, Math.min(1.2, Number(o && o.intensity) || 1));
    noise({ t, dur: 0.62, vol: 0.18 * inten, filter: 'bandpass', freq: 900, slideTo: 2400, q: 1.1 });
    noise({ t: t + 0.12, dur: 0.48, vol: 0.12 * inten, filter: 'highpass', freq: 2200, slideTo: 4200, q: 0.8 });
    [72, 76, 79, 84].forEach((n, i) => {
      tone({ type: 'sine', freq: midi(n), t: t + 0.06 + i * 0.075, dur: 0.16, vol: 0.055 * inten, slideTo: midi(n + 2) });
    });
  },
  // ⛰️ 關卡進場：山壁與主島隆隆浮起低頻聲
  stageRiseRumble(t, o) {
    const inten = Math.max(0.4, Math.min(1.2, Number(o && o.intensity) || 1));
    tone({ type: 'sine', freq: 52, t, dur: 0.88, vol: 0.34 * inten, slideTo: 86 });
    tone({ type: 'triangle', freq: 78, t: t + 0.04, dur: 0.78, vol: 0.18 * inten, slideTo: 118 });
    noise({ t, dur: 0.82, vol: 0.16 * inten, filter: 'lowpass', freq: 340, slideTo: 190, q: 1.2 });
  },
  // 💎 關卡進場：怪物水晶光柱破水衝擊音
  stageCrystalBeam(t, o) {
    const inten = Math.max(0.4, Math.min(1.2, Number(o && o.intensity) || 1));
    tone({ type: 'sine', freq: 110, t, dur: 0.55, vol: 0.4 * inten, slideTo: 44 });
    noise({ t, dur: 0.45, vol: 0.17 * inten, filter: 'bandpass', freq: 1600, slideTo: 4600, q: 1.4 });
    [64, 71, 76, 83, 88].forEach((n, i) => {
      tone({ type: 'triangle', freq: midi(n), t: t + 0.03 + i * 0.05, dur: 0.55, vol: 0.1 * inten });
      tone({ type: 'sine', freq: midi(n + 12), t: t + 0.05 + i * 0.05, dur: 0.42, vol: 0.055 * inten });
    });
  },
  // 🧭 最短路徑光帶鋪出：清脆上行水晶琶音＋輕柔光帶流動聲
  pathReveal(t) {
    noise({ t, dur: 0.55, vol: 0.07, filter: 'bandpass', freq: 1400, slideTo: 5200, q: 1.3 });
    [76, 79, 83, 86, 88, 91].forEach((n, i) => {
      tone({ type: 'sine', freq: midi(n), t: t + i * 0.07, dur: 0.26, vol: 0.16 - i * 0.012 });
      tone({ type: 'triangle', freq: midi(n + 12), t: t + i * 0.07 + 0.01, dur: 0.14, vol: 0.045 });
    });
    tone({ type: 'sine', freq: midi(95), t: t + 0.44, dur: 0.5, vol: 0.12 });
    tone({ type: 'sine', freq: midi(88), t: t + 0.44, dur: 0.5, vol: 0.08 });
  },
  // ☁️ 天空怪物塔甦醒／空軍出擊：清亮風鈴＋上升氣流聲
  // 🌋 T-127：新怪物塔從海面升起：深海隆隆聲＋水花＋上升音＋爆發和弦
  islandRise(t) {
    tone({ type: 'sine', freq: 42, t, dur: 1.5, vol: 0.34, slideTo: 30 });
    noise({ t, dur: 1.3, vol: 0.2, filter: 'lowpass', freq: 420, slideTo: 140, q: 0.8 });
    noise({ t: t + 0.1, dur: 1.0, vol: 0.12, filter: 'bandpass', freq: 600, slideTo: 3200, q: 1.0 });
    tone({ type: 'sawtooth', freq: 90, t: t + 0.15, dur: 1.1, vol: 0.07, slideTo: 420 });
    tone({ type: 'sine', freq: 55, t: t + 1.3, dur: 0.7, vol: 0.34, slideTo: 26 });
    noise({ t: t + 1.3, dur: 0.5, vol: 0.2, filter: 'lowpass', freq: 1800, slideTo: 200, q: 0.9 });
    [64, 67, 71, 76].forEach((n, i) => tone({ type: 'triangle', freq: midi(n), t: t + 1.32 + i * 0.03, dur: 0.8, vol: 0.08 }));
  },
  skySpireAwake(t) {
    noise({ t, dur: 0.9, vol: 0.09, filter: 'bandpass', freq: 900, slideTo: 5200, q: 1.1 });
    [88, 91, 93, 96, 100].forEach((n, i) => {
      tone({ type: 'sine', freq: midi(n), t: t + 0.08 + i * 0.11, dur: 0.7, vol: 0.13 });
      tone({ type: 'triangle', freq: midi(n + 12), t: t + 0.09 + i * 0.11, dur: 0.35, vol: 0.035 });
    });
    tone({ type: 'sine', freq: midi(84), t: t + 0.62, dur: 0.9, vol: 0.09 });
    tone({ type: 'sine', freq: midi(91), t: t + 0.62, dur: 0.9, vol: 0.07 });
  },
  // 🔥 熔岩煉獄塔甦醒：低沉火山轟鳴＋岩漿翻滾
  magmaSpireAwake(t) {
    tone({ type: 'sawtooth', freq: 70, t, dur: 1.2, vol: 0.2, slideTo: 32 });
    tone({ type: 'sine', freq: 48, t, dur: 1.3, vol: 0.32, slideTo: 28 });
    noise({ t, dur: 1.1, vol: 0.2, filter: 'lowpass', freq: 500, slideTo: 120, q: 0.9 });
    [0.25, 0.5, 0.78].forEach((d, i) => {
      noise({ t: t + d, dur: 0.18, vol: 0.12, filter: 'bandpass', freq: 300 + i * 120, slideTo: 900, q: 1.5 });
      tone({ type: 'triangle', freq: 110 - i * 12, t: t + d, dur: 0.22, vol: 0.12, slideTo: 60 });
    });
  },
  // 🌋 熔岩史萊姆分裂／炎爆：黏稠爆裂＋碎石彈跳
  magmaSplit(t) {
    noise({ t, dur: 0.22, vol: 0.24, filter: 'lowpass', freq: 1800, slideTo: 300, q: 0.8 });
    tone({ type: 'square', freq: 220, t, dur: 0.16, vol: 0.12, slideTo: 70 });
    [0.09, 0.16, 0.24].forEach((d, i) => {
      tone({ type: 'triangle', freq: 520 - i * 90, t: t + d, dur: 0.1, vol: 0.1, slideTo: 260 - i * 40 });
      noise({ t: t + d, dur: 0.07, vol: 0.08, filter: 'highpass', freq: 2200, q: 1 });
    });
  },
  // 🚨 突發隨機事件：戲劇性降臨警報雙音＋微光上揚
  eventAlert(t) {
    tone({ type: 'triangle', freq: 587.3, t, dur: 0.14, vol: 0.22, slideTo: 659.3 });
    tone({ type: 'triangle', freq: 880, t: t + 0.14, dur: 0.26, vol: 0.24, slideTo: 987.8 });
    tone({ type: 'sine', freq: 1174.7, t: t + 0.22, dur: 0.32, vol: 0.12 });
    noise({ t: t + 0.08, dur: 0.24, vol: 0.09, filter: 'bandpass', freq: 2400, slideTo: 4800, q: 1.6 });
  },
  // ⛏️ 挖礦塔產金／建材：清脆鑽礦敲擊＋金幣連響（有金礦加成時更亮）
  minerExtract(t, o) {
    const boosted = !!(o && o.boosted);
    const hasFloor = !!(o && o.floor);
    tone({ type: 'triangle', freq: boosted ? 620 : 480, t, dur: 0.08, vol: 0.16, slideTo: boosted ? 920 : 680 });
    const seq = boosted ? [1318, 1760, 2093, 2637] : [1174, 1568, 1976];
    seq.forEach((f, i) => {
      tone({ type: 'sine', freq: f, t: t + 0.03 + i * 0.045, dur: 0.15, vol: 0.11 - i * 0.01 });
    });
    if (hasFloor) {
      tone({ type: 'triangle', freq: 523.25, t: t + 0.16, dur: 0.16, vol: 0.14, slideTo: 783.99 });
      noise({ t: t + 0.16, dur: 0.08, vol: 0.06, filter: 'bandpass', freq: 2400, q: 1.5 });
    }
  },
  // 🛡️ 召喚塔盟友現身：傳送門能量展開＋短促進軍號角
  allySummon(t, o) {
    const tier = (o && o.tier) || 'vanguard';
    const base = tier === 'paladin' ? 67 : tier === 'blademaster' ? 64 : 60;
    noise({ t, dur: 0.2, vol: 0.08, filter: 'bandpass', freq: 1100, slideTo: 3200, q: 1.6 });
    [base, base + 7, base + 12].forEach((n, i) => {
      tone({ type: 'triangle', freq: midi(n), t: t + i * 0.065, dur: 0.22, vol: 0.16 });
      tone({ type: 'sine', freq: midi(n + 12), t: t + i * 0.065 + 0.01, dur: 0.16, vol: 0.06 });
    });
  },
  // ⚔️ 士兵塔選分支／場上小兵即時換裝光環：聖光共鳴升階和弦
  soldierEvolve(t, o) {
    const br = (o && o.branch) || 'a';
    const notes = br === 'b' ? [64, 68, 71, 76, 80] : [60, 64, 67, 72, 79];
    noise({ t, dur: 0.34, vol: 0.1, filter: 'bandpass', freq: 1400, slideTo: 4600, q: 1.3 });
    notes.forEach((n, i) => {
      tone({ type: 'triangle', freq: midi(n), t: t + i * 0.055, dur: 0.34, vol: 0.17 });
      tone({ type: 'sine', freq: midi(n + 12), t: t + i * 0.055 + 0.01, dur: 0.24, vol: 0.07 });
    });
  },
  // 💎 金礦石／黃金怪擊破：晶體碎裂＋清脆爆幣連響
  oreBreak(t) {
    noise({ t, dur: 0.14, vol: 0.18, filter: 'highpass', freq: 1800, slideTo: 4200, q: 1.2 });
    tone({ type: 'triangle', freq: 320, t, dur: 0.12, vol: 0.2, slideTo: 140 });
    [1568, 1976, 2349, 2637, 3136].forEach((f, i) => {
      tone({ type: 'sine', freq: f, t: t + 0.04 + i * 0.048, dur: 0.18, vol: 0.13 - i * 0.012 });
      tone({ type: 'triangle', freq: f * 0.5, t: t + 0.04 + i * 0.048, dur: 0.12, vol: 0.05 });
    });
  },
  // 📦 空投補給箱開啟：艙蓋彈開＋明亮大調和弦
  airdropOpen(t) {
    noise({ t, dur: 0.12, vol: 0.14, filter: 'bandpass', freq: 1200, slideTo: 3200, q: 1.5 });
    tone({ type: 'sine', freq: 220, t, dur: 0.18, vol: 0.22, slideTo: 440 });
    [60, 64, 67, 72, 76, 79].forEach((n, i) => {
      tone({ type: 'triangle', freq: midi(n), t: t + 0.06 + i * 0.045, dur: 0.36, vol: 0.14 });
      tone({ type: 'sine', freq: midi(n + 12), t: t + 0.08 + i * 0.045, dur: 0.24, vol: 0.065 });
    });
  },
  // 🌩️ 突發天氣轉變：氣流呼嘯＋氛圍低鳴（依天氣微調音色）
  weatherShift(t, o) {
    const w = o && o.weather;
    if (w === 'thunderstorm') {
      noise({ t, dur: 0.65, vol: 0.22, filter: 'lowpass', freq: 620, slideTo: 180, q: 1.1 });
      tone({ type: 'sawtooth', freq: 92, t, dur: 0.55, vol: 0.18, slideTo: 48 });
      noise({ t: t + 0.04, dur: 0.18, vol: 0.18, filter: 'bandpass', freq: 3400, slideTo: 1200, q: 2.0 });
    } else if (w === 'blood_moon') {
      tone({ type: 'sawtooth', freq: 110, t, dur: 0.72, vol: 0.16, slideTo: 82.4 });
      tone({ type: 'triangle', freq: 164.8, t: t + 0.08, dur: 0.64, vol: 0.14, slideTo: 155.6 });
      noise({ t, dur: 0.55, vol: 0.12, filter: 'bandpass', freq: 700, slideTo: 360, q: 1.8 });
    } else {
      noise({ t, dur: 0.52, vol: 0.16, filter: 'bandpass', freq: 900, slideTo: 2800, q: 1.2 });
      [67, 71, 74, 79].forEach((n, i) => {
        tone({ type: 'sine', freq: midi(n), t: t + 0.05 + i * 0.055, dur: 0.3, vol: 0.09 });
      });
    }
  },
  quotaGain(t) {
    tone({ type: 'triangle', freq: 523.25, t, dur: 0.09, vol: 0.22 });
    tone({ type: 'sine', freq: 659.25, t: t + 0.055, dur: 0.12, vol: 0.2 });
    tone({ type: 'sine', freq: 783.99, t: t + 0.11, dur: 0.15, vol: 0.16 });
  },
  // 📍 戰術標記：清脆雙音提示（上行五度）
  pingMarker(t) {
    tone({ type: 'sine', freq: 1318.5, t, dur: 0.09, vol: 0.26 });
    tone({ type: 'triangle', freq: 1318.5, t, dur: 0.07, vol: 0.08 });
    tone({ type: 'sine', freq: 1975.5, t: t + 0.085, dur: 0.2, vol: 0.24 });
    tone({ type: 'triangle', freq: 2637, t: t + 0.09, dur: 0.12, vol: 0.06 });
  },
  quickUpgrade(t) {
    tone({ type: 'triangle', freq: 880, t, dur: 0.07, vol: 0.16 });
    tone({ type: 'triangle', freq: 1174.7, t: t + 0.055, dur: 0.07, vol: 0.16 });
    tone({ type: 'sine', freq: 1760, t: t + 0.11, dur: 0.16, vol: 0.18 });
    tone({ type: 'sine', freq: 2637, t: t + 0.12, dur: 0.12, vol: 0.06 });
  },
  earlyWave(t) {
    [0, 5, 9].forEach((smp, i) => tone({ type: 'square', freq: midi(64 + smp), t: t + i * 0.06, dur: 0.1, vol: 0.09 }));
    tone({ type: 'sawtooth', freq: 220, t, dur: 0.28, vol: 0.07, slideTo: 880 });
    tone({ type: 'sine', freq: midi(88), t: t + 0.2, dur: 0.32, vol: 0.14 });
  },
  buildReject(t) {
    tone({ type: 'sawtooth', freq: 170, t, dur: 0.09, vol: 0.18, slideTo: 120 });
    tone({ type: 'sawtooth', freq: 130, t: t + 0.085, dur: 0.11, vol: 0.16, slideTo: 95 });
  },
  // 20261224d Boss 擊殺：乾脆的短電子擊破音（短促低頻 sine 下滑 0.15s＋短脆高音確認點），總長約 0.21s，無長尾音、不接勝利尾音
  bossKill(t) {
    tone({ type: 'sine', freq: 190, t, dur: 0.15, vol: 0.16, slideTo: 60, attack: 0.003 });
    tone({ type: 'triangle', freq: 95, t, dur: 0.10, vol: 0.05, slideTo: 50, attack: 0.003 });
    tone({ type: 'sine', freq: 1568, t: t + 0.11, dur: 0.09, vol: 0.07, attack: 0.003 });
    tone({ type: 'triangle', freq: 2093, t: t + 0.12, dur: 0.08, vol: 0.025, attack: 0.003 });
  },
  // 20261223y 金幣備援
  coin(t) {
    tone({ type: 'sine', freq: 1760, t, dur: 0.08, vol: 0.14 });
    tone({ type: 'sine', freq: 2637, t: t + 0.06, dur: 0.2, vol: 0.12 });
  },
};
// ---------------- 20261223y ElevenLabs 錄音音效（public/sfx/*.mp3）----------------
// 非同步預載並解碼成 AudioBuffer；尚未載完或載入失敗時，自動退回上面的程式合成音，絕不阻塞開局或拋錯。
const SAMPLE_VER = '20261223z';
// file, gain（各音效相對音量）, gap（同類最短間隔 ms）, max（同類同時播放上限）, jitter（是否微幅隨機音高）
const SAMPLES = {
  tower_bow:     { gain: 0.55, gap: 70, max: 3, jitter: true },
  tower_cannon:  { gain: 0.80, gap: 80, max: 3, jitter: true },
  tower_fire:    { gain: 0.55, gap: 90, max: 2, jitter: true },
  tower_ice:     { gain: 0.60, gap: 75, max: 3, jitter: true },
  tower_tesla:   { gain: 0.55, gap: 75, max: 3, jitter: true },
  tower_arcane:  { gain: 0.55, gap: 80, max: 3, jitter: true },
  combo_boom:    { gain: 0.85, gap: 110, max: 2, jitter: true },
  combo_ice:     { gain: 0.80, gap: 110, max: 2, jitter: true },
  combo_thunder: { gain: 0.80, gap: 110, max: 2, jitter: true },
  mob_pop:       { gain: 0.55, gap: 55, max: 3, jitter: true },
  boss_roar:     { gain: 0.95, gap: 1500, max: 1 },
  boss_kill:     { gain: 0.95, gap: 800, max: 1 },
  coin:          { gain: 0.55, gap: 70, max: 3, jitter: true },
  build_tower:   { gain: 0.75, gap: 90, max: 2 },
  draft_open:    { gain: 0.80, gap: 300, max: 1 },
  draft_pick:    { gain: 0.80, gap: 150, max: 1 },
  seed_go:       { gain: 0.85, gap: 500, max: 1 },
  // ---- 20261223z 補齊其餘事件（30 支）----
  gun_rifle:       { gain: 0.55, gap: 45, max: 3, jitter: true },
  gun_shotgun:     { gain: 0.70, gap: 80, max: 3, jitter: true },
  gun_sniper:      { gain: 0.70, gap: 100, max: 2, jitter: true },
  gun_reload:      { gain: 0.55, gap: 200, max: 1 },
  melee_swing:     { gain: 0.60, gap: 70, max: 3, jitter: true },
  headshot_ding:   { gain: 0.60, gap: 75, max: 2, jitter: true },
  skill_sword:     { gain: 0.70, gap: 90, max: 2, jitter: true },
  skill_shield:    { gain: 0.70, gap: 120, max: 2, jitter: true },
  skill_engineer:  { gain: 0.60, gap: 120, max: 2, jitter: true },
  player_hurt:     { gain: 0.70, gap: 120, max: 2, jitter: true },
  core_alarm:      { gain: 0.80, gap: 120, max: 2 },
  place_tile:      { gain: 0.60, gap: 60, max: 3, jitter: true },
  plant_seed:      { gain: 0.65, gap: 90, max: 2, jitter: true },
  harvest_burst:   { gain: 0.75, gap: 90, max: 2 },
  ore_break:       { gain: 0.60, gap: 90, max: 3, jitter: true },
  loot_drop:       { gain: 0.55, gap: 90, max: 3, jitter: true },
  loot_pickup:     { gain: 0.60, gap: 80, max: 3, jitter: true },
  airdrop_open:    { gain: 0.75, gap: 140, max: 2 },
  ui_click:        { gain: 0.45, gap: 30, max: 3, jitter: true },
  ui_error:        { gain: 0.55, gap: 140, max: 1 },
  skin_equip:      { gain: 0.60, gap: 60, max: 2 },
  gacha_tick:      { gain: 0.40, gap: 24, max: 3, jitter: true },
  gacha_win:       { gain: 0.80, gap: 300, max: 1 },
  level_up:        { gain: 0.80, gap: 150, max: 1 },
  victory_fanfare: { gain: 0.85, gap: 1000, max: 1 },
  island_rise:     { gain: 0.80, gap: 300, max: 1 },
  crystal_beam:    { gain: 0.70, gap: 200, max: 2 },
  spire_awake:     { gain: 0.80, gap: 300, max: 1 },
  sky_impact:      { gain: 0.80, gap: 110, max: 2, jitter: true },
  event_alert:     { gain: 0.75, gap: 180, max: 1 },
};
const sampleBuf = {};
const sampleFailed = {};
const sampleLast = {};
const sampleActive = {};
const samplePlays = {}; // 除錯統計：每個音檔實際播放次數
let sampleLoaded = 0, samplePreloadStarted = false;
const towerCatLast = {};
function towerShotCat(tt) {
  if (tt === 'cannon' || tt === 'sky_cannon') return 'tower_cannon';
  if (tt === 'flamethrower') return 'tower_fire';
  if (tt === 'ice') return 'tower_ice';
  if (tt === 'tesla') return 'tower_tesla';
  if (tt === 'sniper' || tt === 'charm' || tt === 'aura' || tt === 'summoner' || tt === 'miner') return 'tower_arcane';
  return 'tower_bow'; // mg 機槍、spikes 地刺、barracks 等物理類
}
function preloadSamples() {
  if (samplePreloadStarted) return;
  samplePreloadStarted = true;
  if (!ensure() || typeof fetch !== 'function') return;
  for (const key of Object.keys(SAMPLES)) {
    try {
      fetch('/sfx/' + key + '.mp3?v=' + SAMPLE_VER, { cache: 'force-cache' })
        .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.arrayBuffer(); })
        .then((ab) => new Promise((res, rej) => {
          const p = ctx.decodeAudioData(ab, res, rej);
          if (p && p.then) p.then(res, rej);
        }))
        .then((buf) => { if (buf && buf.length) { sampleBuf[key] = buf; sampleLoaded++; } else sampleFailed[key] = 'empty'; })
        .catch((e) => { sampleFailed[key] = String(e && e.message || e); });
    } catch (e) { sampleFailed[key] = String(e); }
  }
}
// 回傳 true 表示「這次事件已由錄音音效處理」（包含被節流而刻意不播），false 表示要用合成音備援
function playSample(key, gainMul = 1) {
  const buf = sampleBuf[key];
  const cfg = SAMPLES[key];
  if (!buf || !cfg || !ctx || !sfxGain) return false;
  if (vols.muted || vols.master <= 0 || vols.sfx <= 0) return true; // 靜音時不另外播合成音
  const now = performance.now();
  if (now - (sampleLast[key] || 0) < cfg.gap) return true;
  if ((sampleActive[key] || 0) >= cfg.max) return true;
  sampleLast[key] = now;
  try {
    const src = ctx.createBufferSource();
    src.buffer = buf;
    if (cfg.jitter) src.playbackRate.value = 0.92 + Math.random() * 0.16;
    const g = ctx.createGain();
    g.gain.value = cfg.gain * gainMul;
    src.connect(g); g.connect(sfxGain);
    sampleActive[key] = (sampleActive[key] || 0) + 1;
    src.onended = () => { sampleActive[key] = Math.max(0, (sampleActive[key] || 1) - 1); try { src.disconnect(); g.disconnect(); } catch {} };
    src.start();
    samplePlays[key] = (samplePlays[key] || 0) + 1;
    return true;
  } catch (e) { return false; }
}
function sampleForSfx(name, o) {
  switch (name) {
    case 'towerShot': return towerShotCat(o && o.towerType);
    case 'hit': case 'mobDeath': return 'mob_pop';
    case 'coin': return 'coin';
    case 'placeTower': case 'hammerUpgrade': case 'quickUpgrade': return 'build_tower';
    case 'draftOpen': return 'draft_open';
    case 'draftPick': return 'draft_pick';
    case 'seedGo': return 'seed_go';
    // 20261224d Boss 擊殺不再播放 boss_kill.mp3，改走上方短促的合成擊破音
    // 20261223z 其餘事件
    case 'rifle': return 'gun_rifle';
    case 'shotgun': return 'gun_shotgun';
    case 'sniper': return 'gun_sniper';
    case 'reload': return 'gun_reload';
    case 'melee': case 'hammerSwing': return 'melee_swing';
    case 'headshot': return 'headshot_ding';
    case 'classSword': return 'skill_sword';
    case 'classShield': return 'skill_shield';
    case 'classEngineer': case 'allySummon': case 'soldierEvolve': return 'skill_engineer';
    case 'hurt': return 'player_hurt';
    case 'coreHit': return 'core_alarm';
    case 'placeTile': return 'place_tile';
    case 'plantSeed': case 'cropGrow': return 'plant_seed';
    case 'harvestBurst': case 'quotaGain': return 'harvest_burst';
    case 'oreBreak': case 'minerExtract': return 'ore_break';
    case 'lootDrop': return 'loot_drop';
    case 'lootPickup': case 'socketCore': case 'hammerBranch': return 'loot_pickup';
    case 'airdropOpen': case 'lootBurst': case 'lootCharge': return 'airdrop_open';
    case 'uiClick': case 'preview': case 'pingMarker': return 'ui_click';
    case 'buildReject': case 'hammerFail': return 'ui_error';
    case 'skinEquip': case 'customApply': case 'medalEquip': return 'skin_equip';
    case 'gachaTick': case 'seedCountdown': return 'gacha_tick';
    case 'gachaWin': return 'gacha_win';
    case 'levelUp': case 'masteryLevelUp': case 'achieveUnlock': return 'level_up';
    // 20261224d 勝利音效不再播放吵雜的 victory_fanfare.mp3，改走下方極簡柔和的合成提示音
    case 'islandRise': case 'stageRiseRumble': case 'stageRiseWater': return 'island_rise';
    case 'stageCrystalBeam': case 'pathReveal': case 'weatherShift': return 'crystal_beam';
    case 'skySpireAwake': case 'magmaSpireAwake': case 'magmaSplit': return 'spire_awake';
    case 'skyImpact': case 'skyLock': return 'sky_impact';
    case 'eventAlert': case 'earlyWave': return 'event_alert';
    // 20261223z 寒冰凍結／冬天塔寒潮（game.js 會呼叫 'freeze'，但原本沒有這個合成音，等於靜音）
    case 'freeze': return 'combo_ice';
    default: return null;
  }
}
function comboSample(comboId) {
  if (comboId === 'frost_shatter' || comboId === 'brittle_barrage') return 'combo_ice';
  if (comboId === 'overload' || comboId === 'conductive_snipe') return 'combo_thunder';
  return 'combo_boom';
}

const THROTTLE = { pingMarker: 120, quotaGain: 90, buildReject: 140, eventAlert: 180, oreBreak: 90, airdropOpen: 140, weatherShift: 200, pathReveal: 300, skySpireAwake: 600, magmaSpireAwake: 600, magmaSplit: 70, gachaTick: 24, uiClick: 30, achieveUnlock: 180, medalEquip: 60, masteryLevelUp: 150, levelUp: 200, stageRiseWater: 120, stageRiseRumble: 180, stageCrystalBeam: 200,  hit: 60, coin: 70, bossKill: 800, headshot: 75, rifle: 45, shotgun: 80, sniper: 100, melee: 70, mobDeath: 80, coreHit: 120, hurt: 120, lootDrop: 90, lootPickup: 80, classSword: 90, classShield: 120, classEngineer: 120, hammerSwing: 80, hammerUpgrade: 100, hammerBranch: 140, hammerFail: 120, skyLock: 120, skyImpact: 110 };

function refreshSceneBgm() {
  const nb = hubPhase(scenePhase) ? 'hub' : sceneBiome;
  if (nb === biomeWanted && bgmEl === ensureBiomeEl(nb)) return;
  applyBiomeBgm(nb);
}

const audio = {
  unlock() {
    if (!ensure()) return false;
    if (globalThis.VoxelSFX) { try { globalThis.VoxelSFX.unlock(); } catch (e) {} } // 使用者手勢時一併解鎖新音效引擎
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    if (wantBgm) {
      if (bossWanted && bossEls[bossWanted]) { const b = bossEls[bossWanted]; syncBgmVol(); if (b.paused) b.play().catch(() => {}); }
      else { const el = ensureBgm(); syncBgmVol(); if (el.paused) el.play().catch(() => {}); }
    }
    return true;
  },
  start() {
    if (ensure() && ctx.state !== 'running') ctx.resume().catch(() => {});
    wantBgm = true;
    playing = true;
    if (bossWanted) { applyBossBgm(bossWanted, 200); return; }
    const el = ensureBgm();
    syncBgmVol();
    el.play().catch(() => {});
  },
  isPlaying() { return wantBgm; },
  isBgmPlaying() {
    if (!wantBgm) return false;
    if (bossWanted && bossEls[bossWanted]) return !bossEls[bossWanted].paused;
    return !!bgmEl && !bgmEl.paused;
  },
  stop() {
    wantBgm = false;
    playing = false;
    clearInterval(timer); timer = null;
    for (const el of Object.values(biomeEls)) el.pause();
    for (const k of Object.keys(bossEls)) bossEls[k].pause();
  },
  playBossAlarm() { if (globalThis.VoxelSFX) { try { return globalThis.VoxelSFX.playBossAlarm(); } catch (e) { return false; } } try { if (!ctx) ensure(); if (playSample('boss_roar')) return true; return bossAlarm(); } catch (e) { return false; } },
  // 20261223y 除錯／測試用：錄音音效載入狀態
  sampleInfo() { return { total: Object.keys(SAMPLES).length, loadedCount: sampleLoaded, loaded: Object.keys(sampleBuf), failed: { ...sampleFailed }, plays: { ...samplePlays }, state: ctx ? ctx.state : 'none' }; },
  preloadSamples() { try { if (!ctx) ensure(); preloadSamples(); } catch {} },
  setBiomeBgm(b) {
    sceneBiome = BIOME_BGM_SRC[b] ? b : 'hub';
    refreshSceneBgm();
  },
  // 20261228q 場景路由：主城／大廳／出征倒數 → 主城曲；戰鬥地圖 → 依生態；Boss 由 setBossBgm 疊加
  setBgmPhase(ph) {
    scenePhase = ph || 'hub';
    refreshSceneBgm();
  },
  setSceneBgm(b, ph) {
    if (b !== undefined) sceneBiome = BIOME_BGM_SRC[b] ? b : 'hub';
    if (ph !== undefined) scenePhase = ph || 'hub';
    refreshSceneBgm();
  },
  bgmRouteInfo() {
    const target = bossWanted ? BGM_BOSS_SRC : (BIOME_BGM_SRC[biomeWanted] || BIOME_BGM_SRC.hub);
    const tracks = {};
    for (const [url, el] of Object.entries(biomeEls)) tracks[url] = { paused: el.paused, volume: Math.round(el.volume * 1000) / 1000, loop: el.loop };
    for (const [k, el] of Object.entries(bossEls)) tracks[BOSS_BGM_SRC[k]] = { paused: el.paused, volume: Math.round(el.volume * 1000) / 1000, loop: el.loop };
    return { phase: scenePhase, biome: sceneBiome, normal: biomeWanted, boss: bossWanted, bossKind, target, level: bgmLevel(), wantBgm, tracks };
  },
  getBiomeBgm() { return biomeWanted; },
  setBossBgm(kind) {
    // 任何 Boss 種類（含 5 大種族 Boss demon_boss 等）一律切到統一的 Boss 戰曲
    bossKind = kind ? String(kind) : null;
    const nk = kind ? 'boss' : null;
    if (nk === bossWanted) return;
    bossWanted = nk;
    applyBossBgm(nk);
  },
  getBossBgm() { return bossWanted; },
  bossBgmInfo() {
    const o = { wanted: bossWanted, normal: bgmEl ? { paused: bgmEl.paused, volume: bgmEl.volume } : null, tracks: {} };
    for (const k of Object.keys(BOSS_BGM_SRC)) { const el = bossEls[k]; o.tracks[k] = el ? { paused: el.paused, volume: Math.round(el.volume * 1000) / 1000, t: Math.round(el.currentTime * 10) / 10, src: el.currentSrc } : null; }
    return o;
  },
  preloadBossBgm() { for (const k of Object.keys(BOSS_BGM_SRC)) ensureBossEl(k); },
  setMode(m) { if (m !== 'peace' && m !== 'battle') return; if (m !== mode) { mode = m; step = 0; } },
  getMode() { return mode; },
  setVolumes(v = {}) {
    for (const k of ['master', 'bgm', 'sfx']) if (v[k] !== undefined && isFinite(v[k])) vols[k] = Math.max(0, Math.min(100, Number(v[k])));
    if (v.muted !== undefined) vols.muted = !!v.muted;
    applyVolumes(true);
  },
  getVolumes() { return { ...vols }; },
  isReady() { return !!ctx && ctx.state === 'running'; },
  state() { return ctx ? ctx.state : 'none'; },
  playComboSfx(comboId) {
    if (globalThis.VoxelSFX) { try { return globalThis.VoxelSFX.playComboSfx(comboId); } catch (e) { return false; } }
    if (!ctx && !ensure()) return false;
    if (ctx.state !== 'running') { ctx.resume().catch(() => {}); }
    const now = performance.now();
    if (!this._comboLast) this._comboLast = {};
    if (now - (this._comboAnyAt || 0) < 65) return false;
    if (now - (this._comboLast[comboId] || 0) < 150) return false;
    this._comboAnyAt = now;
    this._comboLast[comboId] = now;
    if (playSample(comboSample(comboId))) return true;
    const t0 = ctx.currentTime + 0.005;
    const out = sfxGain || master;
    if (!out) return false;
    const env = (g, peak, dur, atk = 0.008) => {
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(peak, t0 + atk);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    };
    const mkNoise = (dur, freq, q, type = 'bandpass', peak = 0.25) => {
      const len = Math.max(256, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource(); src.buffer = buf;
      const flt = ctx.createBiquadFilter(); flt.type = type; flt.frequency.setValueAtTime(freq, t0); flt.Q.setValueAtTime(q, t0);
      const g = ctx.createGain(); env(g, peak, dur, 0.006);
      src.connect(flt); flt.connect(g); g.connect(out);
      src.start(t0); src.stop(t0 + dur + 0.02);
    };
    if (comboId === 'frost_shatter' || comboId === 'brittle_barrage') {
      mkNoise(0.22, 3400, 1.8, 'highpass', 0.24);
      [1880, 2640, 3520].forEach((f, idx) => {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.type = idx === 0 ? 'triangle' : 'sine';
        o.frequency.setValueAtTime(f, t0 + idx * 0.02);
        o.frequency.exponentialRampToValueAtTime(f * 1.32, t0 + 0.16 + idx * 0.02);
        env(g, 0.14 - idx * 0.025, 0.22, 0.005);
        o.connect(g); g.connect(out);
        o.start(t0 + idx * 0.02); o.stop(t0 + 0.26);
      });
    } else if (comboId === 'overload') {
      const sub = ctx.createOscillator(); const sg = ctx.createGain();
      sub.type = 'sine'; sub.frequency.setValueAtTime(165, t0); sub.frequency.exponentialRampToValueAtTime(36, t0 + 0.32);
      env(sg, 0.38, 0.34, 0.006); sub.connect(sg); sg.connect(out); sub.start(t0); sub.stop(t0 + 0.36);
      const zap = ctx.createOscillator(); const zg = ctx.createGain();
      zap.type = 'sawtooth'; zap.frequency.setValueAtTime(1450, t0); zap.frequency.exponentialRampToValueAtTime(220, t0 + 0.22);
      env(zg, 0.16, 0.24, 0.004); zap.connect(zg); zg.connect(out); zap.start(t0); zap.stop(t0 + 0.26);
      mkNoise(0.26, 950, 0.9, 'bandpass', 0.28);
    } else if (comboId === 'conductive_snipe') {
      const whip = ctx.createOscillator(); const wg = ctx.createGain();
      whip.type = 'sawtooth'; whip.frequency.setValueAtTime(2400, t0); whip.frequency.exponentialRampToValueAtTime(260, t0 + 0.18);
      env(wg, 0.22, 0.2, 0.004); whip.connect(wg); wg.connect(out); whip.start(t0); whip.stop(t0 + 0.22);
      mkNoise(0.16, 2800, 2.2, 'bandpass', 0.2);
    } else if (comboId === 'scorch_impale') {
      mkNoise(0.26, 620, 1.1, 'bandpass', 0.3);
      const imp = ctx.createOscillator(); const ig = ctx.createGain();
      imp.type = 'triangle'; imp.frequency.setValueAtTime(520, t0); imp.frequency.exponentialRampToValueAtTime(110, t0 + 0.18);
      env(ig, 0.24, 0.2, 0.005); imp.connect(ig); ig.connect(out); imp.start(t0); imp.stop(t0 + 0.22);
    } else {
      [523, 659, 784].forEach((f, idx) => {
        const o = ctx.createOscillator(); const g = ctx.createGain();
        o.type = 'triangle'; o.frequency.setValueAtTime(f, t0 + idx * 0.025);
        o.frequency.exponentialRampToValueAtTime(f * 1.12, t0 + 0.24);
        env(g, 0.13, 0.28, 0.012); o.connect(g); g.connect(out);
        o.start(t0 + idx * 0.025); o.stop(t0 + 0.32);
      });
    }
    return true;
  },
  playSfx(name, opts = {}) {
    // 20261224a 音效全面改走統一電子合成引擎 sfx-synth.js（BGM 仍由本檔負責）
    if (globalThis.VoxelSFX) { try { return globalThis.VoxelSFX.playSfx(name, opts); } catch (e) { return false; } }
    if (!SFX[name] && name !== 'freeze') return false;
    if (!ctx && !ensure()) return false;
    if (ctx.state !== 'running') { ctx.resume().catch(() => {}); }
    const now = performance.now();
    if (THROTTLE[name] && now - (lastPlay[name] || 0) < THROTTLE[name]) return false;
    lastPlay[name] = now;
    const sk = sampleForSfx(name, opts);
    if (sk && playSample(sk)) return true;
    if (!SFX[name]) return false; // freeze 沒有合成音備援：音檔未載入時維持原本的靜音
    try { SFX[name](ctx.currentTime + 0.005, opts || {}); } catch (e) { return false; }
    return true;
  },
  // 20261223z 測試用：列出每個 SFX 事件對應的錄音音效檔
  sampleMap() { const m = {}; for (const n of Object.keys(SFX)) m[n] = sampleForSfx(n, {}); m.freeze = sampleForSfx('freeze', {}); return m; },
};
export default audio;
