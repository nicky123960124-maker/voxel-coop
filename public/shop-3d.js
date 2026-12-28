// 3D 櫥窗展示台 + CS 開箱感橫向輪盤轉蛋 + 高稀有裝備神秘預告與破光爆開特寫
import * as THREE from 'three';
import {
  SKINS, MOUNTS, CHEST_DEFS, GEAR_RARITIES, GEAR_RARITY_IDS, GEAR_TEMPLATES, TOWER_DEFS,
  EXCLUSIVE_GEAR_IDS, makeTowerGear, normalizeAppearance, validSkin,
} from '/shared/world.js';
import { createShowcaseAvatar, applyAvatarLook, animateAvatarEffects } from '/avatar-models.js';
import { animateOutfit } from '/player-outfits.js';
import audio from '/audio.js';

const $ = (id) => document.getElementById(id);

const AVATAR_CAM = { pos: [0, 1.85, 4.9], look: [0, 1.15, 0] };
const AVATAR_YAW = 0.35;
const MOUNT_YAW = 0.62; // 坐騎展示：四分之三正面偏斜角

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// =========================================================================
// 1. 3D 櫥窗互動展示台（Turntable Showcase）
// =========================================================================
class ShopTurntable {
  constructor() {
    this.canvas = null;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.stageRoot = null;
    this.avatar = null;
    this.mount = null;
    this.mountId = '';
    this.ringMesh = null;
    this.outerRing = null;
    this.running = false;
    this.rafId = 0;
    this.lastTs = 0;
    this.elapsed = 0;
    this.yaw = 0.35;
    this.dragging = false;
    this.lastX = 0;
    this.autoSpin = true;
    this.skinId = 'default';
    this.appearance = normalizeAppearance({});
  }

  mountCanvas(canvas) {
    if (!canvas) return;
    if (this.canvas === canvas && this.renderer) {
      this.resize();
      this.start();
      return;
    }
    this.dispose();
    this.canvas = canvas;
    try {
      this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.15;
    } catch (e) {
      console.warn('[shop-3d] WebGL init failed:', e);
      return;
    }
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(36, 1, 0.1, 40);
    this.camera.position.set(0, 1.85, 4.9);
    this.camera.lookAt(0, 1.15, 0);

    // 三點棚拍光
    this.scene.add(new THREE.AmbientLight(0xdbeafe, 0.95));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.25);
    keyLight.position.set(3.5, 5.5, 4.5);
    this.scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.85);
    rimLight.position.set(-4.0, 3.2, -3.5);
    this.scene.add(rimLight);
    const warmLight = new THREE.PointLight(0xfbbf24, 0.65, 9);
    warmLight.position.set(2.2, 1.2, 2.5);
    this.scene.add(warmLight);

    // 魔導轉盤底座
    this.stageRoot = new THREE.Group();
    this.scene.add(this.stageRoot);
    this.pedestalGroup = new THREE.Group();
    this.stageRoot.add(this.pedestalGroup);

    const pedMat = new THREE.MeshLambertMaterial({ color: 0x1e293b });
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.38, 1.56, 0.22, 32), pedMat);
    ped.position.y = -0.11;
    this.pedestalGroup.add(ped);

    const topPlate = new THREE.Mesh(
      new THREE.CylinderGeometry(1.24, 1.28, 0.04, 32),
      new THREE.MeshLambertMaterial({ color: 0x0f172a, emissive: 0x1e3a8a, emissiveIntensity: 0.45 })
    );
    topPlate.position.y = 0.01;
    this.pedestalGroup.add(topPlate);

    this.ringMesh = new THREE.Mesh(
      new THREE.TorusGeometry(1.28, 0.032, 10, 48),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.9 })
    );
    this.ringMesh.rotation.x = Math.PI / 2;
    this.ringMesh.position.y = 0.035;
    this.pedestalGroup.add(this.ringMesh);

    this.outerRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.52, 0.018, 8, 48),
      new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.55 })
    );
    this.outerRing.rotation.x = Math.PI / 2;
    this.outerRing.position.y = 0.08;
    this.pedestalGroup.add(this.outerRing);

    // 展示用角色
    this.avatar = createShowcaseAvatar(this.skinId, this.appearance);
    this.stageRoot.add(this.avatar.group);

    // 拖曳旋轉互動
    const onDown = (clientX) => { this.dragging = true; this.autoSpin = false; this.lastX = clientX; };
    const onMove = (clientX) => {
      if (!this.dragging) return;
      const dx = clientX - this.lastX;
      this.lastX = clientX;
      this.yaw += dx * 0.012;
    };
    const onUp = () => { this.dragging = false; };

    this._onPointerDown = (e) => { onDown(e.clientX); canvas.setPointerCapture?.(e.pointerId); };
    this._onPointerMove = (e) => onMove(e.clientX);
    this._onPointerUp = () => onUp();
    canvas.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);

    this.resize();
    this.setPreview({ skinId: this.skinId, appearance: this.appearance, mountId: this.mountId });
    this.start();
  }

  setPreview({ skinId, appearance, mountId } = {}) {
    if (skinId !== undefined) this.skinId = validSkin(skinId);
    if (appearance !== undefined) this.appearance = normalizeAppearance(appearance);
    if (this.avatar) applyAvatarLook(this.avatar, this.skinId, this.appearance);
    const hadMountBefore = !!this.mount;

    // 依造型稀有度變化底座光環色
    const sk = SKINS[this.skinId];
    const rarCol = {
      common: 0x38bdf8,
      rare: 0x60a5fa,
      epic: 0xc084fc,
      legendary: 0xfacc15,
      mythic: 0xf43f5e,
    }[sk?.rarity || 'common'] || 0x38bdf8;
    if (this.ringMesh) this.ringMesh.material.color.setHex(rarCol);

    if (mountId !== undefined) {
      const want = mountId || '';
      const hadMount = !!this.mount;
      // 需要重建：坐騎換了，或先前模型尚未建立成功（例如模組尚未就緒）
      if (want !== this.mountId || (want && !this.mount) || (!want && this.mount)) {
        this.mountId = want;
        this.clearMount();
        if (this.mountId && this.avatar) {
          const MM = window.MountModels;
          if (MM && typeof MM.buildMount === 'function') {
            try {
              const m = MM.buildMount(this.mountId);
              // buildMount 預設 visible=false（遊戲內只在騎乘時顯示）；展示台必須強制顯示
              m.group.visible = true;
              m.group.scale.setScalar(1);
              m.group.position.set(0, -0.35, 0);
              // 與遊戲內一致：坐騎掛在角色群組底下（y=-0.35），animateMount 每幀也會把 y 寫回 -0.35
              this.avatar.group.add(m.group);
              this.mount = m;
            } catch (e) { console.warn('[shop-3d] mount preview error:', e); }
          }
        }
      }
    }
    // 進入坐騎試騎時切到四分之三正面偏斜角；離開坐騎時回到原本角色展示角度
    if (!!this.mount !== hadMountBefore) this.yaw = this.mount ? MOUNT_YAW : AVATAR_YAW;
    this.layoutPreview();
  }

  clearMount() {
    if (this.mount) {
      if (this.mount.group.parent) this.mount.group.parent.remove(this.mount.group);
      this.mount = null;
    }
    // 保險：清掉角色底下任何殘留的坐騎模型
    if (this.avatar) {
      for (const c of [...this.avatar.group.children]) if (c.userData && c.userData.mountModel) this.avatar.group.remove(c);
    }
  }

  // 依是否展示坐騎調整角色高度、底座大小與鏡頭距離，確保坐騎＋角色完整入鏡
  layoutPreview() {
    if (!this.avatar || !this.stageRoot) return;
    const hasMount = !!this.mount;
    if (this.pedestalGroup) this.pedestalGroup.scale.setScalar(hasMount ? 1.32 : 1);
    if (!hasMount) {
      this.avatar.group.position.set(0, 0.04, 0);
      this.applyCamera(AVATAR_CAM);
      return;
    }
    // 先把角色放在暫定高度，量測坐騎最低點，再把整體抬到展示台上方
    this.avatar.group.position.set(0, 0, 0);
    const savedRot = this.stageRoot.rotation.y;
    this.stageRoot.rotation.y = 0;
    this.stageRoot.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(this.avatar.group);
    const lift = 0.14 - box.min.y;
    this.avatar.group.position.y = lift;
    this.stageRoot.updateMatrixWorld(true);
    box.setFromObject(this.avatar.group);
    this.stageRoot.rotation.y = savedRot;
    this.stageRoot.updateMatrixWorld(true);
    // 旋轉不變的水平半徑（繞 Y 軸旋轉時任何角度都不會被裁切）
    const rx = Math.max(Math.abs(box.min.x), Math.abs(box.max.x));
    const rz = Math.max(Math.abs(box.min.z), Math.abs(box.max.z));
    const radius = Math.hypot(rx, rz);
    const top = box.max.y;
    const bottom = Math.min(box.min.y, -0.22);
    const cy = (top + bottom) / 2;
    const halfH = (top - bottom) / 2;
    const aspect = this.camera ? this.camera.aspect || 1 : 1;
    const vHalf = THREE.MathUtils.degToRad(36 / 2);
    const hHalf = Math.atan(Math.tan(vHalf) * aspect);
    const distV = (halfH * 1.14) / Math.tan(vHalf);
    const distH = (radius * 1.1) / Math.tan(hHalf);
    const dist = Math.max(distV, distH, 5.2) + radius * 0.15;
    this.applyCamera({ pos: [0, cy + dist * 0.16, dist], look: [0, cy, 0] });
  }

  applyCamera(c) {
    if (!this.camera) return;
    this.camTarget = c;
    this.camera.position.set(c.pos[0], c.pos[1], c.pos[2]);
    this.camera.lookAt(c.look[0], c.look[1], c.look[2]);
  }

  resetView() {
    this.yaw = this.mount ? MOUNT_YAW : AVATAR_YAW;
    this.autoSpin = true;
    this.layoutPreview();
  }

  resize() {
    if (!this.canvas || !this.renderer || !this.camera) return;
    const rect = this.canvas.parentElement?.getBoundingClientRect();
    const w = Math.max(220, Math.floor(rect?.width || this.canvas.clientWidth || 320));
    const h = Math.max(240, Math.floor(rect?.height || this.canvas.clientHeight || 360));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    if (this.mount) this.layoutPreview();
  }

  start() {
    if (this.running || !this.renderer) return;
    this.running = true;
    this.lastTs = performance.now();
    const loop = (now) => {
      if (!this.running) return;
      this.rafId = requestAnimationFrame(loop);
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
      this.lastTs = now;
      this.elapsed += dt;
      if (this.autoSpin && !this.dragging) this.yaw += dt * 0.45;
      if (this.stageRoot) this.stageRoot.rotation.y = this.yaw;
      if (this.outerRing) this.outerRing.position.y = 0.08 + Math.sin(this.elapsed * 2.2) * 0.03;
      if (this.avatar) {
        animateAvatarEffects(this.avatar, dt, this.elapsed);
        animateOutfit(this.avatar, false, dt, this.elapsed);
        // 微呼吸與手臂輕擺
        const breathe = Math.sin(this.elapsed * 2.6) * 0.035;
        this.avatar.parts.armL.rotation.z = 0.06 + breathe;
        this.avatar.parts.armR.rotation.z = -0.06 - breathe;
      }
      if (this.mount && window.MountModels?.animateMount) {
        window.MountModels.animateMount(this.mount, dt, true);
      }
      if (this.avatar && window.MountModels?.applyRiderPose) window.MountModels.applyRiderPose(this.avatar, this.mount ? this.mountId : null, this.elapsed);
      this.renderer.render(this.scene, this.camera);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  stop() {
    this.running = false;
    if (this.rafId) { cancelAnimationFrame(this.rafId); this.rafId = 0; }
  }

  dispose() {
    this.stop();
    if (this.canvas && this._onPointerDown) this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    if (this._onPointerMove) window.removeEventListener('pointermove', this._onPointerMove);
    if (this._onPointerUp) window.removeEventListener('pointerup', this._onPointerUp);
    if (this.renderer) { try { this.renderer.dispose(); } catch {} }
    this.clearMount();
    this.renderer = null; this.scene = null; this.camera = null; this.canvas = null;
    this.stageRoot = null; this.avatar = null; this.pedestalGroup = null; this.ringMesh = null; this.outerRing = null;
    this.mountId = '';
  }
}

export const shopTurntable = new ShopTurntable();

// =========================================================================
// 2. CS 開箱感橫向輪盤轉蛋演出（#gachaModal）
// =========================================================================
let gachaRaf = 0;
let gachaState = null;

function pickWeightedRarity(weights) {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < GEAR_RARITY_IDS.length; i++) {
    r -= weights[i] || 0;
    if (r < 0) return GEAR_RARITY_IDS[i];
  }
  return 'rare';
}

function makeFakeStripItem(weights, forceRarity = null) {
  const rar = forceRarity || pickWeightedRarity(weights);
  const tpl = EXCLUSIVE_GEAR_IDS[Math.floor(Math.random() * EXCLUSIVE_GEAR_IDS.length)];
  return makeTowerGear(tpl, rar, 0);
}

function gearCardHtml(g, extraCls = '') {
  const r = GEAR_RARITIES[g.rarity] || GEAR_RARITIES.uncommon;
  const tpl = GEAR_TEMPLATES[g.templateId] || {};
  const tdef = tpl.towerType && TOWER_DEFS[tpl.towerType] ? TOWER_DEFS[tpl.towerType] : null;
  return '<div class="gachaItem ' + esc(g.rarity || 'uncommon') + ' ' + extraCls + '" style="--rc:' + r.color + '">'
    + '<div class="giTag">' + esc(r.name) + '</div>'
    + '<div class="giIco">' + esc(tpl.icon || '⚙️') + '</div>'
    + '<div class="giName">' + esc(g.name || tpl.name || '防禦塔裝備') + '</div>'
    + '<div class="giTower">' + (tdef ? esc(tdef.name) + '專屬' : '通用裝備') + '</div>'
    + '</div>';
}

function finishGachaSpin() {
  if (!gachaState || gachaState.finished) return;
  gachaState.finished = true;
  cancelAnimationFrame(gachaRaf);
  const { trackEl, targetX, gear, autoDismantled, onDone } = gachaState;
  if (trackEl) trackEl.style.transform = 'translate3d(' + (-targetX) + 'px,0,0)';
  const winCard = trackEl?.children[gachaState.winIndex];
  if (winCard) winCard.classList.add('gachaWinner');

  const r = GEAR_RARITIES[gear.rarity] || GEAR_RARITIES.uncommon;
  const tpl = GEAR_TEMPLATES[gear.templateId] || {};
  const tdef = tpl.towerType && TOWER_DEFS[tpl.towerType] ? TOWER_DEFS[tpl.towerType] : null;
  audio.playSfx('gachaWin', { rarity: gear.rarity });

  const resEl = $('gachaResult');
  const skipBtn = $('gachaSkipBtn');
  const closeBtn = $('gachaCloseBtn');
  const spotBtn = $('gachaSpotBtn');
  if (skipBtn) skipBtn.classList.add('hidden');
  if (closeBtn) closeBtn.classList.remove('hidden');
  const isHigh = gear.rarity === 'epic' || gear.rarity === 'legendary' || gear.rarity === 'mythic';
  if (spotBtn) spotBtn.classList.toggle('hidden', !isHigh);

  const statList = (gear.stats || []).map((st) => '<span class="grStat">' + esc(st.label || st.key) + ' ' + esc(st.text || st.value) + '</span>').join('');
  if (resEl) {
    resEl.className = 'gachaResult ' + esc(gear.rarity || 'uncommon');
    resEl.innerHTML = '<div class="grGlow"></div>'
      + '<div class="grHead"><span class="grRarity" style="color:' + r.color + '">【' + esc(r.name) + '】</span>'
      + '<b class="grName">' + esc(tpl.icon || '⚙️') + ' ' + esc(gear.name || tpl.name) + '</b>'
      + (tdef ? '<span class="grTower">' + esc(tdef.name) + '專屬</span>' : '')
      + '</div>'
      + (statList ? '<div class="grStats">' + statList + '</div>' : '')
      + (autoDismantled ? '<div class="grNote">背包已滿，已自動分解折抵 +' + autoDismantled + ' 💎</div>' : '<div class="grNote">已收入防禦塔裝備背包！</div>');
    resEl.classList.remove('hidden');
  }
  if (typeof onDone === 'function') onDone();
}

export function openGachaRoulette({ chestId = 'epic', gear, autoDismantled = 0, onDone = null } = {}) {
  const modal = $('gachaModal');
  const track = $('gachaTrack');
  const vp = $('gachaViewport');
  if (!modal || !track || !vp || !gear) return;

  cancelAnimationFrame(gachaRaf);
  const chest = CHEST_DEFS[chestId] || CHEST_DEFS.epic;
  const weights = chest.weights || [0, 0, 68, 26, 6];
  const TOTAL = 52;
  const WIN_INDEX = 41;
  const items = [];
  for (let i = 0; i < TOTAL; i++) {
    if (i === WIN_INDEX) items.push(gear);
    else if (i === WIN_INDEX - 1 || i === WIN_INDEX + 1) {
      // 擦肩而過的刺激感：前後格放高稀有誘餌
      const tease = Math.random() < 0.55 ? (Math.random() < 0.35 ? 'mythic' : 'legendary') : null;
      items.push(makeFakeStripItem(weights, tease));
    } else {
      items.push(makeFakeStripItem(weights));
    }
  }

  track.innerHTML = items.map((it) => gearCardHtml(it)).join('');
  track.style.transform = 'translate3d(0,0,0)';
  $('gachaTitle').textContent = (chest.icon || '🎰') + ' ' + chest.name + ' · 輪盤開箱';
  $('gachaResult').classList.add('hidden');
  $('gachaCloseBtn').classList.add('hidden');
  $('gachaSpotBtn').classList.add('hidden');
  $('gachaSkipBtn').classList.remove('hidden');
  modal.classList.remove('hidden');

  // 精確量測卡片寬度＋間距，確保停在中央指針正中
  const cardW = 136;
  const gap = 10;
  const step = cardW + gap;
  const vpW = vp.clientWidth || 760;
  const jitter = (Math.random() - 0.5) * 42; // 停在卡片中央略微隨機偏移，更有真實輪盤感
  const targetX = WIN_INDEX * step + cardW / 2 - vpW / 2 + jitter;

  const duration = 4300;
  const t0 = performance.now();
  gachaState = { trackEl: track, targetX, winIndex: WIN_INDEX, gear, autoDismantled, onDone, finished: false, lastTickIdx: -1 };

  const frame = (now) => {
    if (!gachaState || gachaState.finished) return;
    const p = Math.min(1, (now - t0) / duration);
    // 四次方平滑減速（快衝 -> 緊張慢滾 -> 輕輕停住）
    const ease = 1 - Math.pow(1 - p, 4);
    const curX = targetX * ease;
    track.style.transform = 'translate3d(' + (-curX) + 'px,0,0)';

    const centerIdx = Math.floor((curX + vpW / 2) / step);
    if (centerIdx !== gachaState.lastTickIdx) {
      gachaState.lastTickIdx = centerIdx;
      audio.playSfx('gachaTick', { progress: p });
    }
    if (p < 1) gachaRaf = requestAnimationFrame(frame);
    else finishGachaSpin();
  };
  gachaRaf = requestAnimationFrame(frame);
}

export function skipGachaRoulette() {
  finishGachaSpin();
}

export function closeGachaRoulette() {
  cancelAnimationFrame(gachaRaf);
  const modal = $('gachaModal');
  if (modal) modal.classList.add('hidden');
  gachaState = null;
}

// =========================================================================
// 3. 高稀有裝備「神秘預告＋破光爆開特寫」（#lootSpotlightModal）
// =========================================================================
const HIGH_RARITY_ORDER = { mythic: 3, legendary: 2, epic: 1 };
const SPOT_RARITY_RANK = { uncommon: 1, rare: 2, epic: 3, legendary: 4, mythic: 5 };
let spotQueue = [];
let spotIdx = 0;
let spotTimer = 0;
let spotOnDone = null;
let spotPhase = 'idle'; // 'charge' | 'reveal'
let spotLastActionAt = 0;
let spotOnSkipAll = null;

export function filterHighRarityGears(gears) {
  if (!Array.isArray(gears)) return [];
  return gears
    .filter((g) => g && HIGH_RARITY_ORDER[g.rarity])
    .sort((a, b) => (HIGH_RARITY_ORDER[b.rarity] || 0) - (HIGH_RARITY_ORDER[a.rarity] || 0));
}

export function isLootSpotlightOpen() {
  const modal = $('lootSpotlightModal');
  return !!modal && !modal.classList.contains('hidden') && spotPhase !== 'idle' && spotQueue.length > 0;
}

function renderSpotlightItem(skipCharge = false) {
  const modal = $('lootSpotlightModal');
  if (!modal) return;
  clearTimeout(spotTimer);
  const g = spotQueue[spotIdx];
  if (!g) { closeLootSpotlight(); return; }

  const r = GEAR_RARITIES[g.rarity] || GEAR_RARITIES.epic;
  const tpl = GEAR_TEMPLATES[g.templateId] || {};
  const tdef = tpl.towerType && TOWER_DEFS[tpl.towerType] ? TOWER_DEFS[tpl.towerType] : null;
  const rarCls = g.rarity;
  const rarTitle = g.rarity === 'mythic' ? '✨ 神話降臨 ✨' : (g.rarity === 'legendary' ? '🌟 傳說裝備覺醒 🌟' : (g.rarity === 'epic' ? '💜 史詩裝備現身 💜' : ((r.name || '稀有') + '裝備入手')));

  modal.dataset.rarity = rarCls;
  modal.dataset.index = String(spotIdx);
  modal.style.setProperty('--spot-color', r.color);
  modal.classList.remove('hidden', 'phase-charge', 'phase-reveal');

  const prog = $('spotProgress');
  if (prog) {
    prog.textContent = '第 ' + (spotIdx + 1) + ' / ' + spotQueue.length + ' 件';
    prog.classList.toggle('hidden', spotQueue.length <= 1);
  }
  $('spotBadge').textContent = rarTitle;
  $('spotChargeText').textContent = g.rarity === 'mythic' ? '⚡ 偵測到極致神話波動…即將破光！' : (g.rarity === 'legendary' ? '🌟 感應到耀眼傳說光輝…' : '✨ 感應到高稀有裝備能量…');

  $('spotIco').textContent = tpl.icon || '⚙️';
  $('spotRarity').textContent = '【' + r.name + '】' + (tdef ? ' · ' + tdef.name + '專屬' : '');
  $('spotName').textContent = g.name || tpl.name || '稀有防禦塔裝備';
  $('spotStats').innerHTML = (g.stats || []).map((st) => '<div class="spotStat">' + esc(st.label || st.key) + '<b>' + esc(st.text || st.value) + '</b></div>').join('') || '<div class="spotStat">強大防禦塔屬性加成</div>';
  const last = spotIdx >= spotQueue.length - 1;
  $('spotNextBtn').textContent = last ? '✨ 收下裝備' : '✨ 下一件（第 ' + (spotIdx + 2) + ' / ' + spotQueue.length + ' 件）';
  const skipAll = $('spotSkipAllBtn');
  if (skipAll) {
    skipAll.classList.toggle('hidden', last);
    skipAll.textContent = '⏩ 全部略過（剩 ' + (spotQueue.length - spotIdx) + ' 件）';
  }
  const hint = modal.querySelector('.spotKeyHint');
  if (hint) hint.innerHTML = last ? '按 <kbd>E</kbd> 收下並關閉' : '按 <kbd>E</kbd> 看下一件';

  // 生成 28 顆破光爆開粒子
  const partsEl = $('spotParticles');
  if (partsEl) {
    partsEl.innerHTML = Array.from({ length: 28 }, (_, i) => {
      const ang = (i / 28) * Math.PI * 2 + (i % 3) * 0.12;
      const dist = 120 + (i % 5) * 42;
      const dx = Math.round(Math.cos(ang) * dist);
      const dy = Math.round(Math.sin(ang) * dist);
      const sz = 5 + (i % 4) * 3;
      return '<i style="--dx:' + dx + 'px;--dy:' + dy + 'px;--sz:' + sz + 'px;--delay:' + ((i % 6) * 0.03).toFixed(2) + 's"></i>';
    }).join('');
  }

  const enterReveal = () => {
    clearTimeout(spotTimer);
    spotPhase = 'reveal';
    modal.classList.remove('phase-charge');
    modal.classList.add('phase-reveal');
    audio.playSfx('lootBurst', { rarity: g.rarity });
  };

  if (skipCharge) {
    enterReveal();
  } else {
    spotPhase = 'charge';
    modal.classList.add('phase-charge');
    audio.playSfx('lootCharge', { rarity: g.rarity });
    spotTimer = setTimeout(enterReveal, 1350);
  }
}

// opts: skipCharge, prefiltered（呼叫端已自行篩選稀有度，佇列原樣使用）, onSkipAll(remainingCount)
export function openLootSpotlight(gears, onDone = null, opts = {}) {
  const list = opts.prefiltered ? (Array.isArray(gears) ? gears.filter(Boolean) : []) : filterHighRarityGears(gears);
  if (!list.length) {
    if (typeof onDone === 'function') onDone();
    return false;
  }
  // 若上一個展示還開著，先結束它的回呼，避免新佇列被舊回呼干擾
  if (isLootSpotlightOpen()) {
    const prev = spotOnDone; spotOnDone = null;
    if (typeof prev === 'function') { try { prev(); } catch {} }
  }
  spotQueue = list.slice().sort((a, b) => (SPOT_RARITY_RANK[b.rarity] || 0) - (SPOT_RARITY_RANK[a.rarity] || 0));
  spotIdx = 0;
  spotOnDone = onDone;
  spotOnSkipAll = typeof opts.onSkipAll === 'function' ? opts.onSkipAll : null;
  spotLastActionAt = performance.now();
  renderSpotlightItem(!!opts.skipCharge);
  return true;
}

// 前進到下一件；最後一件則關閉。回傳 'next' | 'closed' | 'ignored'
export function advanceLootSpotlight(fromKey = false) {
  if (!isLootSpotlightOpen()) return 'ignored';
  const now = performance.now();
  if (fromKey && now - spotLastActionAt < 220) return 'ignored'; // 防連點
  spotLastActionAt = now;
  if (spotIdx < spotQueue.length - 1) {
    spotIdx++;
    renderSpotlightItem(false);
    return 'next';
  }
  closeLootSpotlight();
  return 'closed';
}

export function skipAllLootSpotlight() {
  if (!isLootSpotlightOpen()) return 0;
  const remaining = spotQueue.length - spotIdx;
  const cb = spotOnSkipAll;
  closeLootSpotlight();
  if (cb) { try { cb(remaining); } catch {} }
  return remaining;
}

export function closeLootSpotlight() {
  clearTimeout(spotTimer);
  spotPhase = 'idle';
  const modal = $('lootSpotlightModal');
  if (modal) modal.classList.add('hidden', 'phase-charge', 'phase-reveal');
  const cb = spotOnDone;
  spotOnDone = null;
  spotOnSkipAll = null;
  spotQueue = [];
  spotIdx = 0;
  if (typeof cb === 'function') cb();
}

export function initShopOverlays() {
  $('gachaSkipBtn')?.addEventListener('click', () => { audio.playSfx('uiClick'); skipGachaRoulette(); });
  $('gachaCloseBtn')?.addEventListener('click', () => { audio.playSfx('uiClick'); closeGachaRoulette(); });
  $('gachaSpotBtn')?.addEventListener('click', () => {
    const g = gachaState?.gear;
    closeGachaRoulette();
    if (g) openLootSpotlight([g]);
  });
  $('spotSkipBtn')?.addEventListener('click', () => {
    if (spotPhase === 'charge') { spotLastActionAt = performance.now(); renderSpotlightItem(true); }
  });
  $('spotNextBtn')?.addEventListener('click', () => {
    audio.playSfx('uiClick');
    advanceLootSpotlight(false);
  });
  $('spotSkipAllBtn')?.addEventListener('click', () => {
    audio.playSfx('uiClick');
    skipAllLootSpotlight();
  });
  window.addEventListener('resize', () => {
    if (shopTurntable.running) shopTurntable.resize();
  });
}

// 供偵錯／自動化截圖安全呼叫
export const shop3dApi = {
  shopTurntable,
  openGachaRoulette,
  skipGachaRoulette,
  closeGachaRoulette,
  openLootSpotlight,
  closeLootSpotlight,
  advanceLootSpotlight,
  skipAllLootSpotlight,
  isLootSpotlightOpen,
  spotlightState: () => ({ open: isLootSpotlightOpen(), idx: spotIdx, total: spotQueue.length, phase: spotPhase, names: spotQueue.map((g) => g.name || g.templateId), rarities: spotQueue.map((g) => g.rarity) }),
};
