// ==================== 👤 3D 個人資料版面 + 成就／勳章／熟練度等級 UI ====================
import * as THREE from 'three';
import {
  SKINS, CLASS_DEFS, CLASS_IDS, TOWER_DEFS, LOADOUT_TOWERS, STAGES, STAGE_IDS,
  GEAR_RARITIES, GEAR_TEMPLATES, computeGearStats, normalizeAppearance, validSkin,
} from '/shared/world.js';
import {
  MASTERY_MAX_LEVEL, MAX_PINNED_MEDALS, MASTERY_FRAME_META,
  MEDALS, MEDAL_IDS, MEDAL_RARITIES, ACHIEVEMENTS,
  masteryProgressInfo, maxMasteryLevelOf, masteryFrameTier,
  normalizeCareerStats, normalizeMastery, normalizeAchievements,
  playerLevelInfo, towerMetaInfo, normalizeTowerMeta, PLAYER_MAX_LEVEL, TOWER_META_MAX_LEVEL,
  computeUnlockedMedals, normalizePinnedMedals, buildEvalContext,
} from '/shared/progression.js';
import {
  TOWER_TECH_TREES, computeTowerPersonalTechBonus, checkTowerTechUpgrade, sanitizeTowerTechNodes, towerTechSpentCost,
  towerTechTierInvested, describeTowerPersonalTech, towerTechSummaryTitle, TOWER_TECH_TIER2_REQ, TOWER_TECH_TIER3_REQ, TOWER_TECH_TIER3_META_LV,
} from '/shared/tower-tech-trees.js';
import { createShowcaseAvatar, applyAvatarLook, animateAvatarEffects } from '/avatar-models.js';
import { icon } from '/icons.js';
import audio from '/audio.js';

const $ = (id) => document.getElementById(id);

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// 供傷害榜／結算榜使用的代表勳章 HTML
export function formatPinnedMedalsHtml(pinnedIds) {
  const list = Array.isArray(pinnedIds) ? pinnedIds.slice(0, MAX_PINNED_MEDALS) : [];
  if (!list.length) return '';
  return '<span class="pmInline">' + list.map((id) => {
    const m = MEDALS[id];
    if (!m) return '';
    const rar = MEDAL_RARITIES[m.rarity] || MEDAL_RARITIES.rare;
    return '<span class="pmChip" title="' + esc(m.name + '：' + m.desc) + '" style="border-color:' + rar.color + '">' + m.icon + '</span>';
  }).join('') + '</span>';
}

export function formatPinnedMedalsText(pinnedIds) {
  const list = Array.isArray(pinnedIds) ? pinnedIds.slice(0, MAX_PINNED_MEDALS) : [];
  return list.map((id) => (MEDALS[id] ? MEDALS[id].icon : '')).filter(Boolean).join('');
}

// =========================================================================
// 1. 3D 個人資料角色旋轉展示台（復用 avatar-models.js）
// =========================================================================
class ProfileTurntable {
  constructor() {
    this.canvas = null;
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.stageRoot = null;
    this.avatar = null;
    this.ringMesh = null;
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
    this.frameTier = 'none';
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
      this.renderer.toneMappingExposure = 1.18;
    } catch (e) {
      console.warn('[profile-ui] WebGL init failed:', e);
      return;
    }
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(34, 1, 0.1, 40);
    this.camera.position.set(0, 1.82, 4.75);
    this.camera.lookAt(0, 1.12, 0);

    this.scene.add(new THREE.AmbientLight(0xdbeafe, 1.0));
    const keyLight = new THREE.DirectionalLight(0xffffff, 1.28);
    keyLight.position.set(3.2, 5.2, 4.2);
    this.scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.9);
    rimLight.position.set(-4.0, 3.0, -3.5);
    this.scene.add(rimLight);
    const warmLight = new THREE.PointLight(0xfbbf24, 0.7, 9);
    warmLight.position.set(2.0, 1.2, 2.5);
    this.scene.add(warmLight);

    this.stageRoot = new THREE.Group();
    this.scene.add(this.stageRoot);

    const ped = new THREE.Mesh(
      new THREE.CylinderGeometry(1.32, 1.5, 0.22, 32),
      new THREE.MeshLambertMaterial({ color: 0x1e293b })
    );
    ped.position.y = -0.11;
    this.stageRoot.add(ped);

    const topPlate = new THREE.Mesh(
      new THREE.CylinderGeometry(1.18, 1.22, 0.04, 32),
      new THREE.MeshLambertMaterial({ color: 0x0f172a, emissive: 0x1e3a8a, emissiveIntensity: 0.45 })
    );
    topPlate.position.y = 0.01;
    this.stageRoot.add(topPlate);

    this.ringMesh = new THREE.Mesh(
      new THREE.TorusGeometry(1.22, 0.036, 10, 48),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.92 })
    );
    this.ringMesh.rotation.x = Math.PI / 2;
    this.ringMesh.position.y = 0.038;
    this.stageRoot.add(this.ringMesh);

    this.avatar = createShowcaseAvatar(this.skinId, this.appearance);
    this.avatar.group.position.set(0, 0.03, 0);
    this.stageRoot.add(this.avatar.group);

    this._onDown = (e) => {
      this.dragging = true;
      this.autoSpin = false;
      this.lastX = e.clientX ?? (e.touches && e.touches[0] ? e.touches[0].clientX : 0);
    };
    this._onMove = (e) => {
      if (!this.dragging) return;
      const x = e.clientX ?? (e.touches && e.touches[0] ? e.touches[0].clientX : this.lastX);
      const dx = x - this.lastX;
      this.lastX = x;
      this.yaw += dx * 0.012;
    };
    this._onUp = () => { this.dragging = false; };
    canvas.addEventListener('pointerdown', this._onDown);
    window.addEventListener('pointermove', this._onMove);
    window.addEventListener('pointerup', this._onUp);

    this.resize();
    this.applyLook(this.skinId, this.appearance, this.frameTier);
    this.start();
  }

  applyLook(skinId, appearance, frameTier = 'none') {
    this.skinId = validSkin(skinId || 'default');
    this.appearance = normalizeAppearance(appearance || {});
    this.frameTier = frameTier || 'none';
    if (this.avatar) applyAvatarLook(this.avatar, this.skinId, this.appearance);
    if (this.ringMesh) {
      const col = this.frameTier === 'mythic' ? 0xe879f9 : this.frameTier === 'gold' ? 0xfbbf24 : this.frameTier === 'silver' ? 0xcbd5e1 : 0x38bdf8;
      this.ringMesh.material.color.setHex(col);
    }
  }

  resize() {
    if (!this.canvas || !this.renderer || !this.camera) return;
    const rect = this.canvas.getBoundingClientRect();
    const w = Math.max(180, Math.round(rect.width || 280));
    const h = Math.max(200, Math.round(rect.height || 300));
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  start() {
    if (this.running || !this.renderer) return;
    this.running = true;
    this.lastTs = performance.now();
    const tick = (now) => {
      if (!this.running) return;
      this.rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
      this.lastTs = now;
      this.elapsed += dt;
      if (this.autoSpin && !this.dragging) this.yaw += dt * 0.45;
      if (this.stageRoot) this.stageRoot.rotation.y = this.yaw;
      if (this.avatar) {
        this.avatar.group.position.y = 0.03 + Math.sin(this.elapsed * 2.1) * 0.03;
        animateAvatarEffects(this.avatar, dt, this.elapsed);
      }
      this.renderer.render(this.scene, this.camera);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stop() {
    this.running = false;
    if (this.rafId) { cancelAnimationFrame(this.rafId); this.rafId = 0; }
  }

  dispose() {
    this.stop();
    if (this.canvas && this._onDown) {
      this.canvas.removeEventListener('pointerdown', this._onDown);
      window.removeEventListener('pointermove', this._onMove);
      window.removeEventListener('pointerup', this._onUp);
    }
    if (this.renderer) { try { this.renderer.dispose(); } catch {} this.renderer = null; }
    this.canvas = null;
  }
}

const turntable = new ProfileTurntable();

// =========================================================================
// 2. 個人資料面板控制器（總覽 / 熟練度等級 / 成就與勳章牆）
// =========================================================================
let activeProfile = null;
let activeTab = 'overview';
let activeAchCat = 'all';
let onPinMedalsCallback = null;
let onTradeCallback = null;
let onCloseCallback = null;

function gearShortStats(g, towerKey) {
  const gs = computeGearStats(g, towerKey || (GEAR_TEMPLATES[g.templateId]?.onlyTower) || 'mg');
  return (gs.tags || []).slice(0, 2).join(' · ') || '防禦塔裝備';
}

let onTowerTechCallback = null;
let techViewTower = null;
export function initProfileUI({ onPinMedals, onTrade, onClose, onTowerTech } = {}) {
  onPinMedalsCallback = onPinMedals || null;
  onTradeCallback = onTrade || null;
  onCloseCallback = onClose || null;
  onTowerTechCallback = onTowerTech || null;

  const modal = $('playerProfileModal');
  if (!modal) return;
  modal.addEventListener('click', (e) => {
    if (e.target === modal) { if (onCloseCallback) onCloseCallback(); return; }
    const ttEl = e.target.closest('[data-tt]');
    if (ttEl) { handleTechTreeClick(ttEl); return; }
    const tabBtn = e.target.closest('[data-pptab]');
    if (tabBtn) {
      activeTab = tabBtn.dataset.pptab || 'overview';
      techViewTower = null;
      audio.playSfx('uiClick');
      renderActiveProfile();
      return;
    }
    const catBtn = e.target.closest('[data-achcat]');
    if (catBtn) {
      activeAchCat = catBtn.dataset.achcat || 'all';
      audio.playSfx('uiClick');
      renderActiveProfile();
      return;
    }
    const medalCard = e.target.closest('[data-medal-id]');
    if (medalCard && activeProfile && activeProfile.isSelf) {
      const mid = medalCard.dataset.medalId;
      const unlocked = new Set(activeProfile.unlockedMedals || []);
      if (!unlocked.has(mid)) return;
      const cur = Array.isArray(activeProfile.pinnedMedals) ? [...activeProfile.pinnedMedals] : [];
      const idx = cur.indexOf(mid);
      if (idx >= 0) {
        cur.splice(idx, 1);
      } else {
        if (cur.length >= MAX_PINNED_MEDALS) cur.shift();
        cur.push(mid);
      }
      activeProfile.pinnedMedals = cur;
      audio.playSfx('medalEquip');
      renderActiveProfile();
      if (onPinMedalsCallback) onPinMedalsCallback(cur);
      return;
    }
  });

  $('ppCloseBtn')?.addEventListener('click', () => { if (onCloseCallback) onCloseCallback(); });
  $('ppDismissBtn')?.addEventListener('click', () => { if (onCloseCallback) onCloseCallback(); });
  $('ppTradeBtn')?.addEventListener('click', () => {
    if (activeProfile && activeProfile.canTrade && onTradeCallback) onTradeCallback(activeProfile.id);
  });
}

export function setProfileTab(tab) {
  if (tab === 'overview' || tab === 'mastery' || tab === 'achievements' || tab === 'levels') activeTab = tab;
}

export function showProfileModal(profile, initialTab = null) {
  if (!profile) return;
  activeProfile = { ...profile };
  techViewTower = null;
  if (initialTab) setProfileTab(initialTab);
  else if (!activeProfile.isSelf && activeTab === 'achievements') activeTab = 'overview';
  renderActiveProfile();
  $('playerProfileModal')?.classList.remove('hidden');
  if (activeTab === 'overview') {
    const cv = $('pp3dCanvas');
    if (cv) {
      const mxLv = maxMasteryLevelOf(activeProfile.mastery);
      turntable.mountCanvas(cv);
      turntable.applyLook(activeProfile.skin || 'default', activeProfile.appearance, masteryFrameTier(mxLv));
    }
  } else {
    turntable.stop();
  }
}

export function updateOpenProfileData(patch) {
  if (!activeProfile) return;
  activeProfile = { ...activeProfile, ...patch };
  if (!$('playerProfileModal')?.classList.contains('hidden')) {
    renderActiveProfile();
  }
}

export function hideProfileModal() {
  turntable.stop();
  activeProfile = null;
  $('playerProfileModal')?.classList.add('hidden');
}

function renderActiveProfile() {
  const p = activeProfile;
  if (!p) return;

  const career = normalizeCareerStats(p.careerStats);
  const mastery = normalizeMastery(p.mastery);
  const achMap = normalizeAchievements(p.achievements);
  const unlockedMedals = Array.isArray(p.unlockedMedals) ? p.unlockedMedals : computeUnlockedMedals(achMap, mastery);
  const pinnedMedals = normalizePinnedMedals(p.pinnedMedals, unlockedMedals);
  const cleared = Array.isArray(p.clearedStages) ? p.clearedStages : [];
  const mxMasteryLv = maxMasteryLevelOf(mastery);
  const mxFrame = MASTERY_FRAME_META[masteryFrameTier(mxMasteryLv)] || MASTERY_FRAME_META.none;
  const achCount = Object.keys(achMap).length;

  // Header
  if ($('ppColorDot')) $('ppColorDot').style.background = p.color || '#38bdf8';
  if ($('ppName')) $('ppName').textContent = (p.name || '玩家') + (p.isSelf ? '（我的個人資料）' : '');
  const roleEl = $('ppRoleBadge');
  if (roleEl) {
    roleEl.textContent = p.account ? '正式帳號' : '訪客';
    roleEl.className = 'ppRoleBadge' + (p.account ? '' : ' guest');
  }
  const frameBadge = $('ppFrameBadge');
  if (frameBadge) {
    frameBadge.textContent = '⭐ 最高熟練 Lv.' + mxMasteryLv + ' · ' + mxFrame.name;
    frameBadge.style.borderColor = mxFrame.color;
    frameBadge.style.color = mxFrame.color;
  }

  // Tabs active state
  document.querySelectorAll('#playerProfileModal [data-pptab]').forEach((b) => {
    b.classList.toggle('active', b.dataset.pptab === activeTab);
  });

  const bodyEl = $('ppBodyContent');
  if (!bodyEl) return;

  if (activeTab === 'overview') {
    const clsDef = CLASS_DEFS[p.playerClass] || CLASS_DEFS.swordsman;
    const clsProg = masteryProgressInfo(mastery.classes[clsDef.id] || 0);
    const skinDef = SKINS[validSkin(p.skin || 'default')] || SKINS.default;

    // 釘選 3 枚代表勳章槽位
    const pinnedSlotsHtml = [0, 1, 2].map((i) => {
      const mid = pinnedMedals[i];
      const m = mid ? MEDALS[mid] : null;
      if (!m) return '<div class="ppPinSlot empty"><span>＋</span><small>未釘選</small></div>';
      const rar = MEDAL_RARITIES[m.rarity] || MEDAL_RARITIES.rare;
      return '<div class="ppPinSlot filled" style="border-color:' + rar.color + ';box-shadow:0 0 12px ' + rar.color + '44" title="' + esc(m.desc) + '">'
        + '<span class="ppPinIco">' + m.icon + '</span>'
        + '<small style="color:' + rar.color + '">' + esc(m.name) + '</small>'
        + '</div>';
    }).join('');

    // Top 3 防禦塔熟練度摘要
    const topTowers = LOADOUT_TOWERS
      .map((tk) => ({ tk, info: masteryProgressInfo(mastery.towers[tk] || 0) }))
      .sort((a, b) => b.info.exp - a.info.exp)
      .slice(0, 3);
    const topTowersHtml = topTowers.map(({ tk, info }) => {
      const def = TOWER_DEFS[tk] || { name: tk, icon: 'turret' };
      const fm = MASTERY_FRAME_META[info.frameTier] || MASTERY_FRAME_META.none;
      return '<div class="ppMiniMastery tier-' + info.frameTier + '" style="border-color:' + fm.color + '">'
        + '<span class="ppMiniIco">' + icon(def.icon) + '</span>'
        + '<div class="ppMiniInfo"><b>' + esc(def.name) + '</b><span>Lv.' + info.level + ' · 傷害 +' + Math.round(info.dmgBonus * 1000) / 10 + '%</span></div>'
        + '</div>';
    }).join('');

    // 攜帶防禦塔與裝備
    const list = Array.isArray(p.towers) ? p.towers : [];
    const towersGridHtml = list.map((t, idx) => {
      const def = TOWER_DEFS[t.type] || { name: t.type, icon: 'turret' };
      const tLv = t.masteryLv || masteryProgressInfo(mastery.towers[t.type] || 0).level;
      const fm = MASTERY_FRAME_META[masteryFrameTier(tLv)] || MASTERY_FRAME_META.none;
      const gears = Array.isArray(t.gears) ? t.gears : [];
      const gearsHtml = gears.length ? gears.map((g) => {
        const r = GEAR_RARITIES[g.rarity] || GEAR_RARITIES.uncommon;
        const tpl = GEAR_TEMPLATES[g.templateId] || {};
        return '<div class="ppGearRow" style="border-left-color:' + r.color + '">'
          + '<div class="ppGearRowName" style="color:' + r.color + '"><span>' + (tpl.icon || '⚙') + '</span><span>' + esc(g.name) + (g.level ? ' +' + g.level : '') + '</span></div>'
          + '<div class="ppGearRowStat">' + esc(gearShortStats(g, t.type)) + '</div>'
          + '</div>';
      }).join('') : '<div class="ppGearEmpty">尚未裝備塔裝備</div>';
      return '<div class="ppTowerCard" style="border-color:' + fm.color + '66">'
        + '<div class="ppTowerHead">' + icon(def.icon) + '<span>' + esc(def.name) + '</span><span class="ppTowerLvTag" style="color:' + fm.color + '">Lv.' + tLv + '</span></div>'
        + '<div class="ppTowerGears">' + gearsHtml + '</div>'
        + '</div>';
    }).join('');

    bodyEl.innerHTML =
      '<div class="ppOverviewGrid">'
      + '<div class="ppLeftCol">'
        + '<div class="pp3dStage tier-' + masteryFrameTier(mxMasteryLv) + '">'
          + '<canvas id="pp3dCanvas" width="280" height="290"></canvas>'
          + '<div class="pp3dHint">🖱️ 左右拖曳可 360° 旋轉角色</div>'
        + '</div>'
        + '<div class="ppIdentityRow">'
          + '<span class="ppIdPill">' + clsDef.icon + ' ' + esc(clsDef.name) + ' Lv.' + clsProg.level + '</span>'
          + '<span class="ppIdPill">✨ ' + esc(skinDef.name) + '</span>'
        + '</div>'
        + '<div class="ppPinBox">'
          + '<div class="ppPinTitle">🏅 代表勳章（顯示於名牌與結算榜）' + (p.isSelf ? ' <button type="button" class="ppLinkBtn" data-pptab="achievements">更換</button>' : '') + '</div>'
          + '<div class="ppPinSlots">' + pinnedSlotsHtml + '</div>'
        + '</div>'
      + '</div>'
      + '<div class="ppRightCol">'
        + '<div class="ppStatGrid">'
          + '<div class="ppStatTile"><small>⚔️ 生涯總擊殺</small><b>' + career.totalKills.toLocaleString() + '</b></div>'
          + '<div class="ppStatTile"><small>🏆 通關關卡</small><b>' + cleared.length + ' / ' + (STAGE_IDS.length - 1) + '</b></div>'
          + '<div class="ppStatTile"><small>🌊 無盡最高波</small><b>第 ' + (p.bestWave || 0) + ' 波</b></div>'
          + '<div class="ppStatTile"><small>🎖️ 成就／勳章</small><b>' + achCount + '/' + ACHIEVEMENTS.length + ' · ' + unlockedMedals.length + '枚</b></div>'
        + '</div>'
        + '<div class="ppSecTitle">⭐ 主力防禦塔熟練度摘要</div>'
        + '<div class="ppMiniMasteryGrid">' + topTowersHtml + '</div>'
        + '<div class="ppSecTitle">🗼 目前攜帶防禦塔與裝備（3 座）</div>'
        + '<div class="ppTowersGrid">' + towersGridHtml + '</div>'
      + '</div>'
      + '</div>';

    // 掛載 3D 預覽
    const cv = $('pp3dCanvas');
    if (cv) {
      turntable.mountCanvas(cv);
      turntable.applyLook(p.skin || 'default', p.appearance, masteryFrameTier(mxMasteryLv));
    }
  } else if (activeTab === 'mastery') {
    turntable.stop();
    const classCards = CLASS_IDS.map((cid) => {
      const def = CLASS_DEFS[cid];
      const info = masteryProgressInfo(mastery.classes[cid] || 0);
      const fm = MASTERY_FRAME_META[info.frameTier] || MASTERY_FRAME_META.none;
      const pct = Math.round(info.pct * 100);
      return '<div class="ppMasteryCard tier-' + info.frameTier + '" style="border-color:' + fm.color + '">'
        + '<div class="ppMcHead">'
          + '<span class="ppMcIco">' + def.icon + '</span>'
          + '<div class="ppMcTitle"><b>' + esc(def.name) + '</b><small style="color:' + fm.color + '">' + fm.name + '</small></div>'
          + '<span class="ppMcLv" style="color:' + fm.color + '">Lv.' + info.level + '</span>'
        + '</div>'
        + '<div class="ppMcBar"><div class="ppMcFill" style="width:' + pct + '%;background:' + fm.color + '"></div></div>'
        + '<div class="ppMcFoot">'
          + '<span>' + (info.isMax ? 'MAX 滿級' : ('EXP ' + info.inLevel + ' / ' + info.need)) + '</span>'
          + '<b class="ppMcBonus">傷害 +' + Math.round(info.dmgBonus * 1000) / 10 + '%</b>'
        + '</div>'
        + '</div>';
    }).join('');

    const towerCards = LOADOUT_TOWERS.map((tk) => {
      const def = TOWER_DEFS[tk] || { name: tk, icon: 'turret' };
      const info = masteryProgressInfo(mastery.towers[tk] || 0);
      const fm = MASTERY_FRAME_META[info.frameTier] || MASTERY_FRAME_META.none;
      const pct = Math.round(info.pct * 100);
      return '<div class="ppMasteryCard compact tier-' + info.frameTier + '" style="border-color:' + fm.color + '">'
        + '<div class="ppMcHead">'
          + '<span class="ppMcIco">' + icon(def.icon) + '</span>'
          + '<div class="ppMcTitle"><b>' + esc(def.name) + '</b><small style="color:' + fm.color + '">' + fm.name + '</small></div>'
          + '<span class="ppMcLv" style="color:' + fm.color + '">Lv.' + info.level + '</span>'
        + '</div>'
        + '<div class="ppMcBar"><div class="ppMcFill" style="width:' + pct + '%;background:' + fm.color + '"></div></div>'
        + '<div class="ppMcFoot">'
          + '<span>' + (info.isMax ? 'MAX' : (info.inLevel + '/' + info.need)) + '</span>'
          + '<b class="ppMcBonus">+' + Math.round(info.dmgBonus * 1000) / 10 + '%</b>'
        + '</div>'
        + '</div>';
    }).join('');

    bodyEl.innerHTML =
      '<div class="ppMasteryNote">💡 實戰擊殺、建塔輸出與通關皆會累積熟練度 EXP（每級傷害 +1.5%，溫和不破壞平衡）；達 <b>Lv.5 銀輝</b>／<b>Lv.10 耀金</b>／<b>Lv.20 神話紫金</b> 解鎖發光外框與限定勳章！</div>'
      + '<div class="ppSecTitle">🎭 職業熟練度（3 職業）</div>'
      + '<div class="ppMasteryGrid cols3">' + classCards + '</div>'
      + '<div class="ppSecTitle">🗼 防禦塔熟練度（11 座防禦塔）</div>'
      + '<div class="ppMasteryGrid cols4">' + towerCards + '</div>';
  } else if (activeTab !== 'levels') {
    // achievements & medals wall
    turntable.stop();
    const unlockedSet = new Set(unlockedMedals);
    const pinnedSet = new Set(pinnedMedals);
    const evalCtx = buildEvalContext({
      careerStats: career,
      mastery,
      bestWave: p.bestWave || 0,
      bestKills: p.bestKills || 0,
      clearedStages: cleared,
      ownedSkins: new Array(Math.max(1, Number(p.ownedSkinsCount) || 1)).fill('x'),
      towerGearBag: new Array(Math.max(0, Number(p.gearBagCount) || 0)).fill({}),
    });

    const medalsHtml = MEDAL_IDS.map((mid) => {
      const m = MEDALS[mid];
      const isUnl = unlockedSet.has(mid);
      const isPin = pinnedSet.has(mid);
      const rar = MEDAL_RARITIES[m.rarity] || MEDAL_RARITIES.rare;
      return '<div class="ppMedalCard' + (isUnl ? ' unlocked' : ' locked') + (isPin ? ' pinned' : '') + (p.isSelf && isUnl ? ' clickable' : '') + '"'
        + ' data-medal-id="' + mid + '" style="' + (isUnl ? ('border-color:' + rar.color) : '') + '" title="' + esc(m.desc) + '">'
        + (isPin ? '<span class="ppPinBadge">📌 已釘選</span>' : '')
        + '<div class="ppMedalIco">' + m.icon + '</div>'
        + '<div class="ppMedalName" style="color:' + (isUnl ? rar.color : '#64748b') + '">' + esc(m.name) + '</div>'
        + '<div class="ppMedalDesc">' + esc(m.desc) + '</div>'
        + '</div>';
    }).join('');

    const cats = [
      { id: 'all', label: '全部 (' + achCount + '/' + ACHIEVEMENTS.length + ')' },
      { id: 'combat', label: '⚔️ 戰鬥生涯' },
      { id: 'stage', label: '🗺️ 關卡專精' },
      { id: 'collect', label: '🎁 收藏轉蛋' },
      { id: 'mastery', label: '⭐ 熟練與隱藏' },
    ];
    const filtered = ACHIEVEMENTS.filter((a) => {
      if (activeAchCat === 'all') return true;
      if (activeAchCat === 'mastery') return a.cat === 'mastery' || a.cat === 'hidden';
      return a.cat === activeAchCat;
    });

    const achHtml = filtered.map((a) => {
      const done = !!achMap[a.id];
      const curVal = Math.min(a.target, Math.max(0, Number(a.progress(evalCtx)) || 0));
      const pct = done ? 100 : Math.round((curVal / Math.max(1, a.target)) * 100);
      const isHiddenLocked = !!a.hidden && !done;
      const medalObj = a.medal ? MEDALS[a.medal] : null;
      return '<div class="ppAchCard' + (done ? ' done' : '') + '">'
        + '<div class="ppAchIco">' + (isHiddenLocked ? '❓' : a.icon) + '</div>'
        + '<div class="ppAchMain">'
          + '<div class="ppAchTop"><b>' + esc(isHiddenLocked ? '隱藏挑戰成就' : a.name) + '</b>'
            + (done ? '<span class="ppAchDoneTag">✔ 已達成</span>' : '<span class="ppAchProgTxt">' + curVal + ' / ' + a.target + '</span>')
          + '</div>'
          + '<div class="ppAchDesc">' + esc(isHiddenLocked ? '達成特殊隱藏條件後自動揭曉！' : a.desc) + '</div>'
          + '<div class="ppAchBar"><div class="ppAchFill" style="width:' + pct + '%"></div></div>'
          + '<div class="ppAchRew">'
            + (a.rewardDia ? '<span class="ppRewPill dia">💎 +' + a.rewardDia + '</span>' : '')
            + (medalObj ? '<span class="ppRewPill medal">' + medalObj.icon + ' ' + esc(medalObj.name) + '</span>' : '')
          + '</div>'
        + '</div>'
        + '</div>';
    }).join('');

    bodyEl.innerHTML =
      '<div class="ppSecTitle">🏅 勳章收藏牆（已解鎖 ' + unlockedMedals.length + ' / ' + MEDAL_IDS.length + ' · ' + (p.isSelf ? '點擊已解鎖勳章可釘選／取消，最多 3 枚' : '對方已收藏的勳章') + '）</div>'
      + '<div class="ppMedalWall">' + medalsHtml + '</div>'
      + '<div class="ppAchHeadRow">'
        + '<div class="ppSecTitle" style="margin:0">🏆 生涯與隱藏成就（' + achCount + ' / ' + ACHIEVEMENTS.length + '）</div>'
        + '<div class="ppAchCats">' + cats.map((c) => '<button type="button" class="ppCatBtn' + (activeAchCat === c.id ? ' active' : '') + '" data-achcat="' + c.id + '">' + c.label + '</button>').join('') + '</div>'
      + '</div>'
      + '<div class="ppAchList">' + achHtml + '</div>';
  }
  else if (activeTab === 'levels') {
    turntable.stop();
    bodyEl.innerHTML = (techViewTower && p.isSelf) ? renderTowerTechTree(p, techViewTower) : renderLevelsTab(p);
  }

  // Footer trade button
  const tradeBtn = $('ppTradeBtn');
  const hintEl = $('ppTradeHint');
  if (tradeBtn) {
    tradeBtn.classList.toggle('hidden', !!p.isSelf);
    tradeBtn.disabled = !p.canTrade;
  }
  if (hintEl) {
    hintEl.textContent = p.isSelf ? '💡 熟練度與成就進度會自動同步保存' : (p.canTrade ? '' : ('🔒 ' + (p.tradeDisabledReason || '目前無法發起交易')));
  }
}

// ⭐ 角色等級 ＋ 🗼 防禦塔場外等級
function pctTxtShort(x) { return '+' + (Math.round((Number(x) || 0) * 1000) / 10) + '%'; }
function pctTxt(x) { return '+' + (Math.round((Number(x) || 0) * 1000) / 10).toFixed(1) + '%'; }
function renderLevelsTab(p) {
  const pl = p.playerLevel && typeof p.playerLevel === 'object' ? p.playerLevel : playerLevelInfo(p.playerExp || 0);
  const tm = normalizeTowerMeta(null, normalizeMastery(p.mastery));
  const ms = pl.nextMilestone;
  const plHtml = '<div class="mlvCard"><h3>⭐ 角色等級</h3>'
    + '<div class="mlvTop"><span class="mlvBig">Lv.' + pl.level + ' / ' + PLAYER_MAX_LEVEL + '</span>'
    + '<div class="mlvBar"><div style="width:' + Math.round(pl.pct * 100) + '%"></div></div>'
    + '<span class="mlvExpTxt">' + (pl.maxLevel ? 'MAX（累計 ' + pl.exp + ' EXP）' : ('EXP ' + pl.curExp + ' / ' + pl.nextExp)) + '</span></div>'
    + '<div class="mlvStats"><span class="mlvStat">❤️ 最大血量 <b>+' + pl.hpBonus + '</b></span>'
    + '<span class="mlvStat">⚔️ 武器／技能傷害 <b>' + pctTxt(pl.dmgMult) + '</b></span>'
    + '<span class="mlvStat">👟 移動速度 <b>' + pctTxt(pl.speedBonus) + '</b></span></div>'
    + '<div class="mlvNext">' + (ms ? ('🎁 下一個里程碑：Lv.' + ms.level + ' 獎勵 💎 ' + ms.diamonds) : '🏆 已達成最高等級里程碑') + '</div>'
    + '<div class="mlvHint">經驗來源：擊殺怪物 +8、擊殺 Boss +60、完成一波 +25（無盡 +35）、通關 +120。等級只能靠戰鬥累積，不能用鑽石購買。</div></div>';
  const cards = LOADOUT_TOWERS.map((tk) => {
    const def = TOWER_DEFS[tk] || { name: tk, icon: '' };
    const src = p.towerMeta && p.towerMeta[tk];
    const info = src && typeof src.level === 'number' ? src : towerMetaInfo(tm[tk].exp);
    const label = tk === 'miner' ? '產金' : (tk === 'aura' ? '光環' : (tk === 'barracks' || tk === 'summoner' ? '盟友' : '傷害'));
    const tn = src && src.techNodes ? sanitizeTowerTechNodes(tk, src.techNodes) : {};
    const spentN = towerTechSpentCost(tk, tn);
    return '<div class="mlvTower' + (p.isSelf ? ' clickable' : '') + '" data-mlv-tower="' + tk + '"' + (p.isSelf ? ' data-tt="open" data-tower="' + tk + '" title="點擊打開專屬科技樹"' : '') + '><div class="mlvTowerHead"><b>' + esc(def.name) + '</b><span class="mlvTowerLv">場外 Lv.' + info.level + ' / ' + TOWER_META_MAX_LEVEL + '</span></div>'
      + '<div class="mlvBar"><div style="width:' + Math.round(info.pct * 100) + '%"></div></div>'
      + '<div class="mlvTowerFoot"><span>' + (info.maxLevel ? 'MAX' : ('EXP ' + info.curExp + '/' + info.nextExp)) + ' · ' + label + ' ' + pctTxtShort(info.dmgMult) + '</span><span class="mlvTp">✨ 科技點 ' + info.availableTechPoints + ' 點' + (spentN ? '（已用 ' + spentN + '）' : '') + '</span></div>'
      + (p.isSelf ? '<button type="button" class="mlvTreeBtn" data-tt="open" data-tower="' + tk + '">🌳 科技樹</button>' : '') + '</div>';
  }).join('');
  return '<div class="mlvWrap">' + plHtml
    + '<div class="mlvTowerSec"><h3>🗼 防禦塔場外等級（13 座）</h3><div class="mlvGrid">' + cards + '</div>'
    + '<div class="mlvHint">✨ 每升 1 級 +1 點該塔專屬科技點（Lv.20 共 19 點），點擊任一塔卡片或「🌳 科技樹」即可配置該塔專屬 3 層科技樹（免費洗點）。場外經驗來源：蓋塔 +15、該塔擊殺 +10（Boss +60）、攜帶完成波次 +20、通關 +80。</div></div></div>';
}

// ==================== 🌳 防禦塔專屬 3 層科技樹視圖 ====================
function techMetaOf(p, tk) {
  const src = p.towerMeta && p.towerMeta[tk];
  const tm = normalizeTowerMeta(null, normalizeMastery(p.mastery));
  const info = src && typeof src.level === 'number' ? src : towerMetaInfo(tm[tk].exp);
  const nodes = sanitizeTowerTechNodes(tk, src && src.techNodes);
  const spent = towerTechSpentCost(tk, nodes);
  const total = info.totalTechPoints !== undefined ? info.totalTechPoints : Math.max(0, info.level - 1);
  return { info, nodes, spent, avail: Math.max(0, total - spent), level: info.level };
}
function handleTechTreeClick(el) {
  const act = el.dataset.tt;
  const p = activeProfile;
  if (!p || !p.isSelf) return;
  if (act === 'open') { techViewTower = el.dataset.tower; audio.playSfx('uiClick'); renderActiveProfile(); return; }
  if (act === 'back') { techViewTower = null; audio.playSfx('uiClick'); renderActiveProfile(); return; }
  if (act === 'nav') {
    const i = LOADOUT_TOWERS.indexOf(techViewTower);
    const d = Number(el.dataset.dir) || 1;
    techViewTower = LOADOUT_TOWERS[(i + d + LOADOUT_TOWERS.length) % LOADOUT_TOWERS.length];
    audio.playSfx('uiClick'); renderActiveProfile(); return;
  }
  if (act === 'up') {
    if (onTowerTechCallback) onTowerTechCallback('upgrade', techViewTower, el.dataset.node);
    return;
  }
  if (act === 'node') {
    const nid = el.dataset.node;
    techSelNode = nid;
    if (el.classList.contains('locked') || el.classList.contains('maxed') || el.classList.contains('poor')) { audio.playSfx('uiClick'); renderActiveProfile(); return; }
    if (onTowerTechCallback) onTowerTechCallback('upgrade', techViewTower, el.dataset.node);
    return;
  }
  if (act === 'reset') {
    const m = techMetaOf(p, techViewTower);
    if (!m.spent) return;
    if (onTowerTechCallback) onTowerTechCallback('reset', techViewTower);
  }
}
let techSelNode = null;
let techSelTower = null;
function ttRingSvg(frac, size) {
  const r = size / 2 - 5, c = 2 * Math.PI * r, cx = size / 2;
  return '<svg class="rtRing" viewBox="0 0 ' + size + ' ' + size + '" aria-hidden="true"><circle cx="' + cx + '" cy="' + cx + '" r="' + r + '" class="rtRingBg"/>'
    + (frac > 0 ? '<circle cx="' + cx + '" cy="' + cx + '" r="' + r + '" class="rtRingFg" stroke-dasharray="' + (c * Math.min(1, frac)).toFixed(2) + ' ' + c.toFixed(2) + '" transform="rotate(-90 ' + cx + ' ' + cx + ')"/>' : '')
    + '</svg>';
}
function renderTowerTechTree(p, tk) {
  const tr = TOWER_TECH_TREES[tk];
  const def = TOWER_DEFS[tk] || { name: tk };
  if (!tr) return '';
  const m = techMetaOf(p, tk);
  const t1Inv = towerTechTierInvested(tk, m.nodes, 1);
  const t2Inv = towerTechTierInvested(tk, m.nodes, 2);
  const all = [tr.t1[0], tr.t1[1], tr.t2.a, tr.t2.b, tr.t3];
  const info = {};
  for (const n of all) {
    const r = m.nodes[n.id] || 0;
    let state = 'ok', note = '';
    if (n.tier === 2) {
      const other = n.branch === 'a' ? tr.t2.b : tr.t2.a;
      if ((m.nodes[other.id] || 0) > 0) { state = 'locked'; note = '🔒 已鎖定（互斥）'; }
      else if (t1Inv < TOWER_TECH_TIER2_REQ) { state = 'locked'; note = '🔒 需第 1 層投入 ' + TOWER_TECH_TIER2_REQ + ' 點'; }
    }
    if (n.tier === 3) {
      if (m.level < TOWER_TECH_TIER3_META_LV) { state = 'locked'; note = '🔒 需場外 Lv.' + TOWER_TECH_TIER3_META_LV + ' 解鎖'; }
      else if (t2Inv < TOWER_TECH_TIER3_REQ) { state = 'locked'; note = '🔒 需第 2 層流派投入 ' + TOWER_TECH_TIER3_REQ + ' 點'; }
    }
    if (state === 'ok' && r >= n.maxRank) { state = 'maxed'; note = '★ 已滿級'; }
    else if (state === 'ok' && m.avail < n.cost) { state = 'poor'; note = '✨ 科技點不足'; }
    else if (state === 'ok') note = r > 0 ? '點擊升級 ▲' : '點擊學習 ▲';
    info[n.id] = { n, r, state, note };
  }
  if (techSelTower !== tk || !all.some((n) => n.id === techSelNode)) {
    techSelTower = tk;
    techSelNode = (all.find((n) => (m.nodes[n.id] || 0) > 0) || tr.t1[0]).id;
  }
  const pos = { [tr.t1[0].id]: [17, 19], [tr.t1[1].id]: [83, 19], [tr.t2.a.id]: [17, 50], [tr.t2.b.id]: [83, 50], [tr.t3.id]: [50, 80] };
  const nodeHtml = (n, tag) => {
    const { r, state } = info[n.id];
    const chosen = n.tier === 2 && r > 0;
    const size = n.tier === 3 ? 70 : n.tier === 2 ? 60 : 56;
    const shape = n.tier === 2 ? '<span class="rtShape rtDiamond"></span>' : '<span class="rtShape rtCircle"></span>';
    const [x, y] = pos[n.id];
    return '<button type="button" class="rtNode ttRn t' + n.tier + ' ' + (n.tier === 2 ? 'rtBranch' : 'rtMain') + ' ' + state + (r > 0 ? ' lit' : '') + (chosen ? ' chosen' : '') + (techSelNode === n.id ? ' sel' : '') + '" data-tt="node" data-node="' + n.id + '" style="left:' + x + '%;top:' + y + '%" title="' + esc(n.name) + '：' + esc(n.desc) + '">'
      + '<span class="rtBadge" style="width:' + size + 'px;height:' + size + 'px">' + (n.tier === 3 ? '<span class="ttHalo"></span>' : '') + ttRingSvg(r / n.maxRank, size)
      + shape + '<span class="rtIco">' + n.icon + (state === 'locked' ? '<span class="ttLockIco">🔒</span>' : '') + '</span>'
      + (techSelNode === n.id ? '<span class="rtSelRing"></span>' : '') + '</span>'
      + '<span class="rtTag">' + tag + '</span><span class="rtName">' + esc(n.name) + '</span><span class="rtLv' + (r > 0 ? ' on' : '') + '">' + r + '/' + n.maxRank + '</span></button>';
  };
  const lit = (cond, d) => cond
    ? '<path d="' + d + '" class="rtLinkGlow"/><path d="' + d + '" class="rtLinkLit"/>'
    : '<path d="' + d + '" class="rtLinkDim"/>';
  const ra = m.nodes[tr.t2.a.id] || 0, rb = m.nodes[tr.t2.b.id] || 0, r3 = m.nodes[tr.t3.id] || 0;
  const t1a = m.nodes[tr.t1[0].id] || 0, t1b = m.nodes[tr.t1[1].id] || 0;
  const t2Open = t1Inv >= TOWER_TECH_TIER2_REQ;
  const links = lit(t1a > 0 && t2Open, 'M170 262 L170 420')
    + lit(t1b > 0 && t2Open, 'M830 262 L830 420')
    + lit(ra > 0, 'M170 585 C170 660 440 640 462 652')
    + lit(rb > 0, 'M830 585 C830 660 560 640 538 652')
    + (ra === 0 && rb === 0 ? lit(false, 'M170 585 C170 660 440 640 462 652') + lit(false, 'M830 585 C830 660 560 640 538 652') : '');
  const sel = info[techSelNode];
  const sn = sel.n;
  const selTag = sn.tier === 1 ? '第 1 層 · 基礎強化' : sn.tier === 2 ? '第 2 層 · 流派 ' + sn.branch.toUpperCase() : '第 3 層 · 終極專精';
  let upBtn;
  if (sel.state === 'maxed') upBtn = '<button type="button" class="rtUpBtn" disabled>★ 已滿級</button>';
  else if (sel.state === 'locked') upBtn = '<button type="button" class="rtUpBtn" disabled>' + sel.note + '</button>';
  else if (sel.state === 'poor') upBtn = '<button type="button" class="rtUpBtn" disabled>✨ 科技點不足<small>需要 ' + sn.cost + ' 點</small></button>';
  else upBtn = '<button type="button" class="rtUpBtn ttUp" data-tt="up" data-node="' + sn.id + '">⬆ ' + (sel.r > 0 ? '升級' : '學習') + '（' + sn.cost + ' 點）</button>';
  const b = computeTowerPersonalTechBonus(tk, m.nodes);
  const lines = describeTowerPersonalTech(b);
  const idx = LOADOUT_TOWERS.indexOf(tk);
  return '<div class="ttWrap runTree ttRun" data-tt-tower="' + tk + '" style="--cc:#a78bfa">'
    + '<div class="ttHead">'
    + '<button type="button" class="ttBack" data-tt="back">◀ 返回列表</button>'
    + '<button type="button" class="ttNav" data-tt="nav" data-dir="-1" title="上一座">‹</button>'
    + '<div class="ttTitle"><b>🌳 ' + esc(def.name) + ' 專屬科技樹</b><span>（' + (idx + 1) + ' / ' + LOADOUT_TOWERS.length + '）</span></div>'
    + '<button type="button" class="ttNav" data-tt="nav" data-dir="1" title="下一座">›</button>'
    + '<span class="ttLv">🗼 場外 Lv.' + m.level + ' / ' + TOWER_META_MAX_LEVEL + '</span>'
    + '<span class="ttTp">✨ 可用科技點 ' + m.avail + ' 點</span>'
    + '<button type="button" class="ttReset' + (m.spent ? '' : ' off') + '" data-tt="reset">🔄 免費洗點' + (m.spent ? '（返還 ' + m.spent + '）' : '') + '</button>'
    + '</div>'
    + '<div class="rtCanvas ttCanvas">'
    + '<div class="ttTierChip" style="top:17%">第 1 層<br><small>基礎強化 · 投入 ' + t1Inv + '</small></div>'
    + '<div class="ttTierChip" style="top:48%">第 2 層<br><small>流派二選一 · 投入 ' + t2Inv + '</small></div>'
    + '<div class="ttTierChip ttTierChip3" style="top:80%">第 3 層<br><small>終極專精 · 耗 2 點</small></div>'
    + '<svg class="rtLinks" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">' + links + '</svg>'
    + nodeHtml(tr.t1[0], '基礎 A') + nodeHtml(tr.t1[1], '基礎 B')
    + nodeHtml(tr.t2.a, '流派 A') + nodeHtml(tr.t2.b, '流派 B')
    + nodeHtml(tr.t3, '終極')
    + '</div>'
    + '<div class="rtBar ttBar">'
    + '<div class="rtSelInfo"><span class="rtSelBadge">' + sn.icon + '</span><div class="rtSelTxt"><b>' + esc(sn.name) + '</b> <small>' + selTag + ' · ' + sel.r + '/' + sn.maxRank + '</small>'
    + '<div class="rtCur"><span class="rtLbl">效果</span><span class="rtStat">' + esc(sn.desc) + '</span></div>'
    + '<div class="rtNxt"><span class="rtLbl">狀態</span><span class="ttSelNote ' + sel.state + '">' + sel.note + '</span> · ' + (sn.cost > 1 ? '每級 ' + sn.cost + ' 點' : '每級 1 點') + '</div></div></div>'
    + '<div class="rtBarRight">' + upBtn + '</div>'
    + '</div>'
    + '<div class="ttSummary">' + (b.active ? ('📜 目前生效：<b>' + esc(towerTechSummaryTitle(b)) + '</b> · ' + lines.map(esc).join('、')) : '📜 尚未投入科技點：點擊上方節點或下方按鈕開始配置這座塔的流派') + '</div>'
   
    + '</div>';
}

// =========================================================================
// 3. 頂部金色成就解鎖橫幅 & 熟練度升級提示
// =========================================================================
const toastQueue = [];
let toastActive = false;

export function showAchievementBanner(item) {
  if (!item) return;
  toastQueue.push({ kind: 'achievement', item });
  pumpToastQueue();
}

export function showMasteryBanner(info) {
  if (!info) return;
  toastQueue.push({ kind: 'mastery', item: info });
  pumpToastQueue();
}

function pumpToastQueue() {
  if (toastActive || !toastQueue.length) return;
  const host = $('achToastHost');
  if (!host) { toastQueue.length = 0; return; }
  toastActive = true;
  const next = toastQueue.shift();
  const el = document.createElement('div');

  if (next.kind === 'achievement') {
    const a = next.item;
    const medalObj = a.medal && MEDALS[a.medal] ? MEDALS[a.medal] : null;
    el.className = 'achBanner gold';
    el.innerHTML =
      '<div class="achBannerGlow"></div>'
      + '<div class="achBannerIco">' + (a.icon || '🏆') + '</div>'
      + '<div class="achBannerText">'
        + '<div class="achBannerKicker">🏆 成就解鎖！' + (a.hidden ? ' · 隱藏挑戰' : '') + '</div>'
        + '<div class="achBannerTitle">' + esc(a.name || '新成就') + '</div>'
        + '<div class="achBannerSub">' + esc(a.desc || '') + '</div>'
      + '</div>'
      + '<div class="achBannerRew">'
        + (a.rewardDia ? '<span class="achRewDia">💎 +' + a.rewardDia + '</span>' : '')
        + (medalObj ? '<span class="achRewMedal">' + medalObj.icon + ' ' + esc(medalObj.name) + '</span>' : '')
      + '</div>';
    audio.playSfx('achieveUnlock');
  } else {
    const m = next.item;
    const fm = MASTERY_FRAME_META[m.frameTier] || MASTERY_FRAME_META.none;
    el.className = 'achBanner mastery tier-' + (m.frameTier || 'none');
    el.style.borderColor = fm.color;
    el.innerHTML =
      '<div class="achBannerIco">⭐</div>'
      + '<div class="achBannerText">'
        + '<div class="achBannerKicker" style="color:' + fm.color + '">⭐ 熟練度升級！</div>'
        + '<div class="achBannerTitle">' + esc(m.name || '') + ' 提升至 Lv.' + (m.level || 2) + '</div>'
        + '<div class="achBannerSub">永久傷害加成 +' + Math.round((m.dmgBonus || 0) * 1000) / 10 + '%' + (m.unlockedMedal && MEDALS[m.unlockedMedal] ? (' · 解鎖勳章 ' + MEDALS[m.unlockedMedal].icon + MEDALS[m.unlockedMedal].name) : '') + '</div>'
      + '</div>';
    audio.playSfx('masteryLevelUp', { level: m.level || 2 });
  }

  host.innerHTML = '';
  host.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));

  setTimeout(() => {
    el.classList.remove('show');
    setTimeout(() => {
      if (el.parentNode) el.parentNode.removeChild(el);
      toastActive = false;
      pumpToastQueue();
    }, 360);
  }, 4200);
}
