import * as THREE from 'three';

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp01(t), 3);
const easeInOutCubic = (t) => {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const easeOutBackSoft = (t) => {
  const x = clamp01(t);
  const c1 = 0.85;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

const THEME_CONFIG = {
  storm: {
    beamCore: 0xe0f2fe,
    beamOuter: 0x38bdf8,
    ringColor: 0x7dd3fc,
    splashColor: 0xbae6fd,
    accentColor: 0xfde047,
  },
  graveyard: {
    beamCore: 0xf5d0fe,
    beamOuter: 0xa855f7,
    ringColor: 0xc084fc,
    splashColor: 0xd8b4fe,
    accentColor: 0xfde68a,
  },
  hell: {
    beamCore: 0xfef08a,
    beamOuter: 0xf97316,
    ringColor: 0xfb923c,
    splashColor: 0xffedd5,
    accentColor: 0xef4444,
  },
  tundra: {
    beamCore: 0xe0f2fe,
    beamOuter: 0x38bdf8,
    ringColor: 0xbae6fd,
    splashColor: 0xe0f2fe,
    accentColor: 0x7dd3fc,
  },
  ruins: {
    beamCore: 0xcffafe,
    beamOuter: 0x22d3ee,
    ringColor: 0x34d399,
    splashColor: 0xa5f3fc,
    accentColor: 0xf472b6,
  },
  default: {
    beamCore: 0xffcdd2,
    beamOuter: 0xff1744,
    ringColor: 0x7dd3fc,
    splashColor: 0xe0f2fe,
    accentColor: 0x38bdf8,
  },
};

function disposeTempObj(obj) {
  if (!obj) return;
  obj.traverse((o) => {
    if (o.geometry) o.geometry.dispose();
    if (o.material) {
      if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
      else o.material.dispose();
    }
  });
}

function createLightningBoltMesh(x, z, topY, botY, color = 0x7dd3fc) {
  const pts = [];
  const segs = 7;
  for (let i = 0; i <= segs; i++) {
    const f = i / segs;
    const jitter = i === 0 || i === segs ? 0 : 0.75;
    pts.push(new THREE.Vector3(
      x + (Math.random() - 0.5) * jitter * 2,
      topY + (botY - topY) * f,
      z + (Math.random() - 0.5) * jitter * 2,
    ));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const geo = new THREE.TubeGeometry(curve, 14, 0.14, 5, false);
  const mat = new THREE.MeshBasicMaterial({
    color,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  return new THREE.Mesh(geo, mat);
}

export function createStageIntro(deps) {
  const {
    scene,
    audio,
    burst,
    addCameraShake,
    tileToWorld,
    getCorePos,
    getBaseGroups,
    getWaveGroups,
    getMonsterCrystalViews,
    getMapState,
    getDesiredCamera,
    onComplete,
  } = deps;

  const DURATION = 3.05;
  let active = false;
  let elapsed = 0;
  let stageId = '';
  let stageBiome = '';
  let stageLabel = '';
  let tracked = []; // { obj, origY, startY, delay, dur, easedBack, splashed, wx, wz }
  let fxGroup = null;
  let crystalBeams = []; // { inner, outer, halo, shockRing, pos }
  let baseRipples = []; // { mesh, startT, dur, maxScale }
  let themeFx = []; // { type, mesh, startT, dur, baseY, extra }
  let playedWater = false;
  let playedRumble = false;
  let playedRumble2 = false;
  let playedCrystal = false;
  let themeTriggered = false;
  let splashAccum = 0;
  let sfxLog = [];

  const camStartPos = new THREE.Vector3();
  const camStartLook = new THREE.Vector3();
  const camMidPos = new THREE.Vector3();
  const camMidLook = new THREE.Vector3();
  const tmpPos = new THREE.Vector3();
  const tmpLook = new THREE.Vector3();

  function getHudEl() { return document.getElementById('stageIntroHud'); }
  function getTitleEl() { return document.getElementById('stageIntroTitle'); }

  function showHud(visible) {
    document.body.classList.toggle('stageIntroActive', !!visible);
    const el = getHudEl();
    if (!el) return;
    el.classList.toggle('hidden', !visible);
    if (visible) {
      const tEl = getTitleEl();
      if (tEl) tEl.textContent = stageLabel || '島嶼升起中…';
    }
  }

  function clearFx() {
    if (fxGroup) {
      scene.remove(fxGroup);
      disposeTempObj(fxGroup);
      fxGroup = null;
    }
    crystalBeams = [];
    baseRipples = [];
    themeFx = [];
  }

  function restoreAllPositions() {
    for (const item of tracked) {
      if (item.obj && item.obj.position) {
        item.obj.position.y = item.origY;
      }
    }
    const base = getBaseGroups ? getBaseGroups() : [];
    for (const g of base) {
      if (g && g.position) g.position.y = 0;
    }
    const views = getMonsterCrystalViews ? getMonsterCrystalViews() : null;
    if (views) {
      for (const v of views.values()) {
        if (v && v.root && v.root.position) v.root.position.y = 0;
      }
    }
  }

  function buildThemeFx(cfg, corePos, crystalPos) {
    const ms = getMapState ? getMapState() : {};
    const key = stageId || stageBiome || 'default';

    if (key === 'storm') {
      const rods = Array.isArray(ms.stormRods) ? ms.stormRods : [];
      for (let i = 0; i < rods.length; i++) {
        const p = tileToWorld(rods[i].gx, rods[i].gz);
        const bolt = createLightningBoltMesh(p.x, p.z, 24, 1.5, 0x7dd3fc);
        bolt.visible = false;
        fxGroup.add(bolt);
        const flashRing = new THREE.Mesh(
          new THREE.RingGeometry(0.6, 2.2, 28),
          new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
        );
        flashRing.rotation.x = -Math.PI / 2;
        flashRing.position.set(p.x, 1.25, p.z);
        fxGroup.add(flashRing);
        themeFx.push({ type: 'storm_bolt', mesh: bolt, ring: flashRing, x: p.x, z: p.z, startT: 2.02 + i * 0.14, dur: 0.55, bursted: false });
      }
    } else if (key === 'graveyard') {
      // 紫霧擴散環＋提燈光暈點亮
      const mist = new THREE.Mesh(
        new THREE.CircleGeometry(18, 40),
        new THREE.MeshBasicMaterial({ color: 0x7e22ce, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }),
      );
      mist.rotation.x = -Math.PI / 2;
      mist.position.set((corePos.x + crystalPos.x) * 0.5, 0.35, (corePos.z + crystalPos.z) * 0.5);
      mist.scale.setScalar(0.2);
      fxGroup.add(mist);
      themeFx.push({ type: 'graveyard_mist', mesh: mist, startT: 1.55, dur: 1.4 });

      const lanterns = Array.isArray(ms.lanterns) ? ms.lanterns : [];
      for (let i = 0; i < lanterns.length; i++) {
        const p = tileToWorld(lanterns[i].gx, lanterns[i].gz);
        const halo = new THREE.Mesh(
          new THREE.SphereGeometry(1.1, 14, 12),
          new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
        );
        halo.position.set(p.x, 4.9, p.z);
        fxGroup.add(halo);
        themeFx.push({ type: 'graveyard_lantern', mesh: halo, x: p.x, z: p.z, startT: 1.85 + i * 0.16, dur: 1.0, bursted: false });
      }
    } else if (key === 'ruins') {
      for (const [idx, gz] of [-2, 2].entries()) {
        const p = tileToWorld(12, gz);
        const col = idx === 0 ? 0x22d3ee : 0xf472b6;
        const rune = new THREE.Mesh(
          new THREE.RingGeometry(1.2, 2.3, 32),
          new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
        );
        rune.rotation.x = -Math.PI / 2;
        rune.position.set(p.x, 1.3, p.z);
        fxGroup.add(rune);
        themeFx.push({ type: 'ruins_rune', mesh: rune, x: p.x, z: p.z, color: col, startT: 1.9 + idx * 0.15, dur: 1.05, bursted: false });
      }
    } else if (key === 'hell') {
      const lavaRing = new THREE.Mesh(
        new THREE.RingGeometry(2.5, 4.8, 36),
        new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
      );
      lavaRing.rotation.x = -Math.PI / 2;
      lavaRing.position.set(crystalPos.x, 0.3, crystalPos.z);
      fxGroup.add(lavaRing);
      themeFx.push({ type: 'hell_ember', mesh: lavaRing, x: crystalPos.x, z: crystalPos.z, startT: 1.6, dur: 1.35, lastBurst: 0 });
    } else if (key === 'tundra') {
      const frostRing = new THREE.Mesh(
        new THREE.RingGeometry(2.4, 5.2, 36),
        new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
      );
      frostRing.rotation.x = -Math.PI / 2;
      frostRing.position.set(crystalPos.x, 0.35, crystalPos.z);
      fxGroup.add(frostRing);
      themeFx.push({ type: 'tundra_frost', mesh: frostRing, x: crystalPos.x, z: crystalPos.z, startT: 1.6, dur: 1.35, lastBurst: 0 });
    } else {
      const haloRing = new THREE.Mesh(
        new THREE.RingGeometry(2.2, 4.4, 36),
        new THREE.MeshBasicMaterial({ color: cfg.ringColor, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false }),
      );
      haloRing.rotation.x = -Math.PI / 2;
      haloRing.position.set(crystalPos.x, 0.32, crystalPos.z);
      fxGroup.add(haloRing);
      themeFx.push({ type: 'water_halo', mesh: haloRing, x: crystalPos.x, z: crystalPos.z, startT: 1.8, dur: 1.15, bursted: false });
    }
  }

  function start(opts = {}) {
    // 若上一次還在播，先完整歸位清理
    if (active) {
      restoreAllPositions();
      clearFx();
    }
    stageId = opts.stageId || '';
    stageBiome = opts.biome || stageId || 'plains';
    stageLabel = ((opts.icon ? opts.icon + ' ' : '') + (opts.stageName || '關卡') + ' · 島嶼升起中…').trim();
    const cfg = THEME_CONFIG[stageId] || THEME_CONFIG[stageBiome] || THEME_CONFIG.default;
    const corePos = getCorePos ? getCorePos() : { x: 0, y: 1, z: 0 };

    tracked = [];
    sfxLog = [];
    playedWater = false;
    playedRumble = false;
    playedRumble2 = false;
    playedCrystal = false;
    themeTriggered = false;
    splashAccum = 0;

    // 階段 1：主島底盤（tileInstGroup, foamGroup, coreRoot）
    const baseGroups = getBaseGroups ? getBaseGroups() : [];
    for (const g of baseGroups) {
      if (!g || !g.position) continue;
      const origY = g.position.y;
      const startY = origY - 6.8;
      g.position.y = startY;
      tracked.push({
        obj: g,
        origY,
        startY,
        delay: 0.0,
        dur: 1.02,
        easedBack: false,
        splashed: false,
        wx: corePos.x,
        wz: corePos.z,
      });
    }

    // 階段 2：山壁、高地、支柱、裝飾與地圖機關依距離波浪式升起
    const waveGroups = getWaveGroups ? getWaveGroups() : [];
    const waveItems = [];
    let minD = Infinity;
    let maxD = 0;
    for (const grp of waveGroups) {
      if (!grp || !grp.children) continue;
      for (const ch of grp.children) {
        if (!ch || !ch.position) continue;
        const wx = ch.position.x || 0;
        const wz = ch.position.z || 0;
        const d = Math.hypot(wx - corePos.x, wz - corePos.z);
        if (d < minD) minD = d;
        if (d > maxD) maxD = d;
        waveItems.push({ ch, d, wx, wz });
      }
    }
    const span = Math.max(1, maxD - minD);
    for (const it of waveItems) {
      const norm = clamp01((it.d - minD) / span);
      const origY = it.ch.position.y;
      const startY = origY - 8.6;
      it.ch.position.y = startY;
      tracked.push({
        obj: it.ch,
        origY,
        startY,
        delay: 0.65 + norm * 0.82,
        dur: 0.66,
        easedBack: true,
        splashed: false,
        wx: it.wx,
        wz: it.wz,
      });
    }

    // 階段 3：怪物水晶＋垂直光柱破水
    fxGroup = new THREE.Group();
    scene.add(fxGroup);
    crystalBeams = [];
    let primaryCrystalPos = { x: 24, y: 1, z: 0 };
    const views = getMonsterCrystalViews ? getMonsterCrystalViews() : null;
    if (views && views.size > 0) {
      let idx = 0;
      for (const v of views.values()) {
        if (!v || !v.root) continue;
        if (idx === 0 && v.pos) primaryCrystalPos = v.pos;
        const origY = v.root.position.y;
        const startY = origY - 11.5;
        v.root.position.y = startY;
        tracked.push({
          obj: v.root,
          origY,
          startY,
          delay: 1.75 + Math.min(0.18, idx * 0.08),
          dur: 1.02,
          easedBack: false,
          splashed: false,
          wx: v.pos ? v.pos.x : 24,
          wz: v.pos ? v.pos.z : 0,
        });

        const mx = v.pos ? v.pos.x : 24;
        const mz = v.pos ? v.pos.z : 0;
        const innerMat = new THREE.MeshBasicMaterial({
          color: cfg.beamCore,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const inner = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.35, 34, 16, 1, true), innerMat);
        inner.position.set(mx, 16.5, mz);
        fxGroup.add(inner);

        const outerMat = new THREE.MeshBasicMaterial({
          color: cfg.beamOuter,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        const outer = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 3.1, 34, 18, 1, true), outerMat);
        outer.position.set(mx, 16.5, mz);
        fxGroup.add(outer);

        const shockMat = new THREE.MeshBasicMaterial({
          color: cfg.ringColor,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        const shockRing = new THREE.Mesh(new THREE.RingGeometry(1.4, 2.7, 36), shockMat);
        shockRing.rotation.x = -Math.PI / 2;
        shockRing.position.set(mx, 0.25, mz);
        fxGroup.add(shockRing);

        crystalBeams.push({ inner, outer, shockRing, pos: { x: mx, z: mz } });
        idx++;
      }
    }

    // 階段 1 主島水面擴散波紋
    baseRipples = [];
    for (let i = 0; i < 3; i++) {
      const rm = new THREE.Mesh(
        new THREE.RingGeometry(3.2, 4.6, 40),
        new THREE.MeshBasicMaterial({
          color: cfg.splashColor,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      rm.rotation.x = -Math.PI / 2;
      rm.position.set(corePos.x, 0.16, corePos.z);
      fxGroup.add(rm);
      baseRipples.push({ mesh: rm, startT: 0.04 + i * 0.26, dur: 1.05, maxScale: 3.4 + i * 0.5 });
    }

    // 地圖主題專屬出場特效
    buildThemeFx(cfg, corePos, primaryCrystalPos);

    // 運鏡關鍵點：起始俯瞰主島與遠端怪物水晶方向 -> 中段微拉高見證光柱破水 -> 尾段平滑拉回玩家標準視角
    const dirX = primaryCrystalPos.x - corePos.x;
    const dirZ = primaryCrystalPos.z - corePos.z;
    const dLen = Math.hypot(dirX, dirZ) || 1;
    const nx = dirX / dLen;
    const nz = dirZ / dLen;
    const perpX = -nz;
    const perpZ = nx;

    camStartPos.set(
      corePos.x - nx * 11 + perpX * 16,
      13.5,
      corePos.z - nz * 11 + perpZ * 16,
    );
    camStartLook.set(
      corePos.x + nx * (dLen * 0.45),
      2.4,
      corePos.z + nz * (dLen * 0.45),
    );
    camMidPos.set(
      corePos.x - nx * 12 + perpX * 22,
      16.5,
      corePos.z - nz * 12 + perpZ * 22,
    );
    camMidLook.set(
      corePos.x + nx * (dLen * 0.68),
      4.2,
      corePos.z + nz * (dLen * 0.68),
    );

    elapsed = 0;
    active = true;
    showHud(true);

    // 立即觸發破水水花與低頻隆隆聲
    triggerSfx('stageRiseWater', { intensity: 1 });
    playedWater = true;
    triggerSfx('stageRiseRumble', { intensity: 1 });
    playedRumble = true;
    if (burst) {
      burst(corePos.x + 4, 0.35, corePos.z + 3, cfg.splashColor, 10, 5.2);
      burst(corePos.x - 4, 0.35, corePos.z - 3, cfg.splashColor, 10, 5.2);
    }
  }

  function triggerSfx(name, opts) {
    sfxLog.push({ name, t: Math.round(elapsed * 1000) / 1000 });
    if (audio && typeof audio.playSfx === 'function') {
      audio.playSfx(name, opts);
    }
  }

  function finish(triggerCallback = true) {
    if (!active) return;
    active = false;
    restoreAllPositions();
    clearFx();
    showHud(false);
    if (triggerCallback && typeof onComplete === 'function') {
      onComplete();
    }
  }

  function skip() {
    if (!active) return false;
    finish(true);
    return true;
  }

  function abort() {
    if (!active) return;
    finish(false);
  }

  function update(dt) {
    if (!active) return;
    elapsed += Math.min(0.05, Math.max(0, dt || 0.016));
    const t = elapsed;
    const cfg = THEME_CONFIG[stageId] || THEME_CONFIG[stageBiome] || THEME_CONFIG.default;

    // 階段 2 次要隆隆聲
    if (!playedRumble2 && t >= 0.72) {
      playedRumble2 = true;
      triggerSfx('stageRiseRumble', { intensity: 0.75 });
      triggerSfx('stageRiseWater', { intensity: 0.7 });
    }

    // 階段 3 怪物水晶破水光柱衝擊音＋微幅震動
    if (!playedCrystal && t >= 1.82) {
      playedCrystal = true;
      triggerSfx('stageCrystalBeam', { intensity: 1 });
      if (crystalBeams.length > 0) {
        const p = crystalBeams[0].pos;
        if (addCameraShake) addCameraShake(0.14, p.x, p.z);
        if (burst) {
          burst(p.x, 0.5, p.z, cfg.splashColor, 14, 7.2);
          burst(p.x, 2.2, p.z, cfg.beamOuter, 12, 6.4);
        }
      }
    }

    // 更新所有上升物件（階段 1 / 2 / 3）
    splashAccum += dt;
    let waveSplashesThisFrame = 0;
    for (const item of tracked) {
      if (!item.obj || !item.obj.position) continue;
      const p = clamp01((t - item.delay) / item.dur);
      const eased = item.easedBack ? easeOutBackSoft(p) : easeOutCubic(p);
      item.obj.position.y = item.startY + (item.origY - item.startY) * eased;
      if (!item.splashed && p >= 0.25 && waveSplashesThisFrame < 3 && burst) {
        item.splashed = true;
        waveSplashesThisFrame++;
        burst(item.wx, 0.35, item.wz, cfg.splashColor, 5, 3.8);
      }
    }

    // 主島水面波紋
    for (const r of baseRipples) {
      const p = (t - r.startT) / r.dur;
      if (p < 0 || p > 1) {
        r.mesh.visible = false;
      } else {
        r.mesh.visible = true;
        const sc = 0.6 + easeOutCubic(p) * r.maxScale;
        r.mesh.scale.setScalar(sc);
        r.mesh.material.opacity = (1 - p) * 0.52;
      }
    }

    // 怪物水晶垂直光柱與水花衝擊波
    const beamP = (t - 1.72) / 1.25;
    for (const cb of crystalBeams) {
      if (beamP < 0 || beamP > 1) {
        cb.inner.visible = false;
        cb.outer.visible = false;
        cb.shockRing.visible = false;
      } else {
        cb.inner.visible = true;
        cb.outer.visible = true;
        cb.shockRing.visible = true;
        const env = beamP < 0.25 ? (beamP / 0.25) : Math.max(0, 1 - (beamP - 0.25) / 0.75);
        cb.inner.material.opacity = env * 0.85;
        cb.outer.material.opacity = env * 0.42;
        const wScale = 0.7 + Math.sin(beamP * Math.PI) * 0.55;
        cb.inner.scale.set(wScale, 1, wScale);
        cb.outer.scale.set(wScale * 1.15, 1, wScale * 1.15);
        cb.outer.rotation.y += dt * 2.4;

        const rScale = 0.5 + easeOutCubic(beamP) * 4.2;
        cb.shockRing.scale.setScalar(rScale);
        cb.shockRing.material.opacity = (1 - beamP) * 0.72;
      }
    }

    // 地圖主題專屬出場特效
    for (const fx of themeFx) {
      const p = (t - fx.startT) / fx.dur;
      if (fx.type === 'storm_bolt') {
        if (p >= 0 && p <= 1) {
          fx.mesh.visible = true;
          const flicker = p < 0.55 ? (0.65 + Math.random() * 0.35) : (1 - (p - 0.55) / 0.45);
          fx.mesh.material.opacity = Math.max(0, flicker);
          fx.ring.visible = true;
          fx.ring.scale.setScalar(0.6 + easeOutCubic(p) * 2.2);
          fx.ring.material.opacity = (1 - p) * 0.85;
          if (!fx.bursted && burst) {
            fx.bursted = true;
            burst(fx.x, 5.8, fx.z, 0xfde047, 10, 5.5);
            burst(fx.x, 1.5, fx.z, 0x38bdf8, 8, 4.5);
          }
        } else {
          fx.mesh.visible = false;
          fx.ring.visible = false;
        }
      } else if (fx.type === 'graveyard_mist') {
        if (p >= 0 && p <= 1) {
          fx.mesh.visible = true;
          fx.mesh.scale.setScalar(0.25 + easeOutCubic(p) * 1.4);
          fx.mesh.material.opacity = Math.sin(p * Math.PI) * 0.34;
        } else {
          fx.mesh.visible = false;
        }
      } else if (fx.type === 'graveyard_lantern') {
        if (p >= 0 && p <= 1) {
          fx.mesh.visible = true;
          const s = 0.5 + Math.sin(p * Math.PI) * 1.4;
          fx.mesh.scale.setScalar(s);
          fx.mesh.material.opacity = Math.sin(p * Math.PI) * 0.55;
          if (!fx.bursted && burst) {
            fx.bursted = true;
            burst(fx.x, 4.8, fx.z, 0xfde68a, 8, 3.8);
          }
        } else {
          fx.mesh.visible = false;
        }
      } else if (fx.type === 'ruins_rune') {
        if (p >= 0 && p <= 1) {
          fx.mesh.visible = true;
          fx.mesh.position.y = 1.3 + easeOutCubic(p) * 2.6;
          fx.mesh.scale.setScalar(0.8 + p * 0.9);
          fx.mesh.material.opacity = Math.sin(p * Math.PI) * 0.8;
          if (!fx.bursted && burst) {
            fx.bursted = true;
            burst(fx.x, 2.2, fx.z, fx.color, 9, 4.5);
          }
        } else {
          fx.mesh.visible = false;
        }
      } else if (fx.type === 'hell_ember') {
        if (p >= 0 && p <= 1) {
          fx.mesh.visible = true;
          fx.mesh.scale.setScalar(0.6 + easeOutCubic(p) * 2.4);
          fx.mesh.material.opacity = (1 - p) * 0.65;
          if (t - fx.lastBurst > 0.22 && burst) {
            fx.lastBurst = t;
            burst(fx.x + (Math.random() - 0.5) * 10, 0.8, fx.z + (Math.random() - 0.5) * 10, 0xf97316, 8, 5.8);
          }
        } else {
          fx.mesh.visible = false;
        }
      } else if (fx.type === 'tundra_frost') {
        if (p >= 0 && p <= 1) {
          fx.mesh.visible = true;
          fx.mesh.scale.setScalar(0.6 + easeOutCubic(p) * 2.6);
          fx.mesh.material.opacity = (1 - p) * 0.6;
          if (t - fx.lastBurst > 0.22 && burst) {
            fx.lastBurst = t;
            burst(fx.x + (Math.random() - 0.5) * 10, 1.0, fx.z + (Math.random() - 0.5) * 10, 0xbae6fd, 8, 4.5);
          }
        } else {
          fx.mesh.visible = false;
        }
      } else if (fx.type === 'water_halo') {
        if (p >= 0 && p <= 1) {
          fx.mesh.visible = true;
          fx.mesh.scale.setScalar(0.6 + easeOutCubic(p) * 2.5);
          fx.mesh.material.opacity = (1 - p) * 0.6;
          if (!fx.bursted && burst) {
            fx.bursted = true;
            burst(fx.x, 1.0, fx.z, cfg.splashColor, 10, 5.0);
          }
        } else {
          fx.mesh.visible = false;
        }
      }
    }

    if (t >= DURATION) {
      finish(true);
    }
  }

  function applyCamera(camera) {
    if (!active || !camera) return false;
    const t = elapsed;
    const desired = getDesiredCamera ? getDesiredCamera() : null;
    if (t < 1.95) {
      const k = easeInOutCubic(t / 1.95);
      tmpPos.lerpVectors(camStartPos, camMidPos, k);
      tmpLook.lerpVectors(camStartLook, camMidLook, k);
    } else if (desired) {
      const k = easeInOutCubic((t - 1.95) / (DURATION - 1.95));
      tmpPos.lerpVectors(camMidPos, desired.pos, k);
      tmpLook.lerpVectors(camMidLook, desired.look, k);
    } else {
      tmpPos.copy(camMidPos);
      tmpLook.copy(camMidLook);
    }
    camera.position.copy(tmpPos);
    camera.lookAt(tmpLook);
    return true;
  }

  function getState() {
    let maxOffsetY = 0;
    for (const item of tracked) {
      if (item.obj && item.obj.position) {
        const diff = Math.abs(item.obj.position.y - item.origY);
        if (diff > maxOffsetY) maxOffsetY = diff;
      }
    }
    return {
      active,
      t: Math.round(elapsed * 1000) / 1000,
      duration: DURATION,
      stageId,
      stageBiome,
      trackedCount: tracked.length,
      maxOffsetY: Math.round(maxOffsetY * 10000) / 10000,
      sfxLog: [...sfxLog],
      hasCrystalBeams: crystalBeams.length > 0,
      themeFxCount: themeFx.length,
    };
  }

  return {
    start,
    update,
    applyCamera,
    skip,
    abort,
    isActive: () => active,
    getState,
  };
}
