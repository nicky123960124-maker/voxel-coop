// 前端模組：鐵匠鋪（雙分頁：植核升星 ｜ 魔核開獎區）
// 20261229g：整個鐵匠鋪換裝深藍灰石板像素框；魔核開獎區重做為「中央鑑定祭壇＋假紫破格翻金＋5 連翻牌」
import audio from '/audio.js';
import { createBlacksmithPreview } from '/blacksmith-weapon-preview.js';
import { createDismantleUI } from '/blacksmith-dismantle.js';

const BS_PEDESTAL_SVG = "<svg class=\"bsPedestalSvg\" viewBox=\"0 0 440 180\" width=\"440\" height=\"180\"> <defs> <linearGradient id=\"bsPed-side\" x1=\"0\" x2=\"1\"> <stop offset=\"0\" stop-color=\"#171e2d\"/><stop offset=\".22\" stop-color=\"#303b51\"/><stop offset=\".5\" stop-color=\"#3b465c\"/><stop offset=\".78\" stop-color=\"#293347\"/><stop offset=\"1\" stop-color=\"#141a28\"/> </linearGradient> <radialGradient id=\"bsPed-top\"> <stop offset=\"0\" stop-color=\"#54452f\"/><stop offset=\".5\" stop-color=\"#343743\"/><stop offset=\"1\" stop-color=\"#252e40\"/> </radialGradient> <linearGradient id=\"bsPed-beam\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#f0c040\" stop-opacity=\"0\"/><stop offset=\"1\" stop-color=\"#f0c040\" stop-opacity=\".22\"/></linearGradient> </defs> <ellipse cx=\"220\" cy=\"157\" rx=\"192\" ry=\"19\" fill=\"#050810\" opacity=\".65\"/> <path d=\"M35 115 L35 137 Q35 164 220 166 Q405 164 405 137 L405 115Z\" fill=\"url(#bsPed-side)\" stroke=\"#090d15\" stroke-width=\"3\"/> <ellipse cx=\"220\" cy=\"115\" rx=\"185\" ry=\"32\" fill=\"#394354\" stroke=\"#090d15\" stroke-width=\"3\"/> <ellipse cx=\"220\" cy=\"114\" rx=\"177\" ry=\"27\" fill=\"none\" stroke=\"#596176\" stroke-width=\"2\"/> <path d=\"M55 78 L55 121 Q55 145 220 148 Q385 145 385 121 L385 78Z\" fill=\"url(#bsPed-side)\" stroke=\"#090d15\" stroke-width=\"3\"/> <g stroke=\"#171e2c\" stroke-width=\"3\"> <path d=\"M92 104V132M145 116V143M295 116V143M348 104V132\"/> <path d=\"M65 143V154M120 153V161M320 153V161M375 143V154\"/> </g> <ellipse cx=\"220\" cy=\"68\" rx=\"166\" ry=\"47\" fill=\"#0b101a\"/> <ellipse cx=\"220\" cy=\"64\" rx=\"165\" ry=\"46\" fill=\"#9b7940\" stroke=\"#0d111a\" stroke-width=\"3\"/> <ellipse cx=\"220\" cy=\"61\" rx=\"157\" ry=\"41\" fill=\"url(#bsPed-top)\" stroke=\"#e0bd69\" stroke-width=\"2\"/> <ellipse cx=\"220\" cy=\"61\" rx=\"145\" ry=\"36\" fill=\"none\" stroke=\"#8f7546\" stroke-width=\"1.5\"/> <ellipse cx=\"220\" cy=\"61\" rx=\"116\" ry=\"24\" fill=\"none\" stroke=\"#c8a55c\" stroke-width=\"1.5\"/> <ellipse cx=\"220\" cy=\"61\" rx=\"80\" ry=\"16\" fill=\"#1b2230\" stroke=\"#7f6c48\" stroke-width=\"1.5\"/> <path d=\"M140 61 L220 46 L300 61 L220 76Z\" fill=\"none\" stroke=\"#d8b96e\" opacity=\".7\" stroke-width=\"1.5\"/> <ellipse cx=\"220\" cy=\"61\" rx=\"34\" ry=\"7\" fill=\"#f0c040\" opacity=\".24\"/> <polyline points=\"0.0,-2.1 0.0,2.1 2.2,0.0 0.0,-2.1\" transform=\"translate(352.0,61.0)\" fill=\"none\" stroke=\"#f4d17b\" stroke-width=\"1.8\" opacity=\"0.65\"/><polyline points=\"-2.2,-1.6 2.2,-1.6 0.0,0.0 2.2,1.6 -2.2,1.6\" transform=\"translate(342.0,72.9)\" fill=\"none\" stroke=\"#f4d17b\" stroke-width=\"1.8\" opacity=\"0.95\"/><polyline points=\"-2.2,-2.1 1.4,0.0 -2.2,2.1\" transform=\"translate(313.3,82.9)\" fill=\"none\" stroke=\"#f4d17b\" stroke-width=\"1.8\" opacity=\"0.95\"/><polyline points=\"-1.4,-2.1 1.4,-2.1 1.4,2.1 -1.4,2.1 -1.4,-2.1\" transform=\"translate(270.5,89.6)\" fill=\"none\" stroke=\"#f4d17b\" stroke-width=\"1.8\" opacity=\"0.95\"/><polyline points=\"-2.2,0.0 2.2,0.0 0.0,-2.1 0.0,2.1\" transform=\"translate(220.0,92.0)\" fill=\"none\" stroke=\"#f4d17b\" stroke-width=\"1.8\" opacity=\"0.95\"/><polyline points=\"0.0,-2.1 0.0,2.1 2.2,0.0 0.0,-2.1\" transform=\"translate(169.5,89.6)\" fill=\"none\" stroke=\"#f4d17b\" stroke-width=\"1.8\" opacity=\"0.95\"/><polyline points=\"-2.2,-1.6 2.2,-1.6 0.0,0.0 2.2,1.6 -2.2,1.6\" transform=\"translate(126.7,82.9)\" fill=\"none\" stroke=\"#f4d17b\" stroke-width=\"1.8\" opacity=\"0.95\"/><polyline points=\"-2.2,-2.1 1.4,0.0 -2.2,2.1\" transform=\"translate(98.0,72.9)\" fill=\"none\" stroke=\"#f4d17b\" stroke-width=\"1.8\" opacity=\"0.95\"/><polyline points=\"-1.4,-2.1 1.4,-2.1 1.4,2.1 -1.4,2.1 -1.4,-2.1\" transform=\"translate(88.0,61.0)\" fill=\"none\" stroke=\"#f4d17b\" stroke-width=\"1.8\" opacity=\"0.95\"/><polyline points=\"-2.2,0.0 2.2,0.0 0.0,-2.1 0.0,2.1\" transform=\"translate(98.0,49.1)\" fill=\"none\" stroke=\"#f4d17b\" stroke-width=\"1.8\" opacity=\"0.65\"/><polyline points=\"0.0,-2.1 0.0,2.1 2.2,0.0 0.0,-2.1\" transform=\"translate(126.7,39.1)\" fill=\"none\" stroke=\"#f4d17b\" stroke-width=\"1.8\" opacity=\"0.65\"/><polyline points=\"-2.2,-1.6 2.2,-1.6 0.0,0.0 2.2,1.6 -2.2,1.6\" transform=\"translate(169.5,32.4)\" fill=\"none\" stroke=\"#f4d17b\" stroke-width=\"1.8\" opacity=\"0.65\"/><polyline points=\"-2.2,-2.1 1.4,0.0 -2.2,2.1\" transform=\"translate(220.0,30.0)\" fill=\"none\" stroke=\"#f4d17b\" stroke-width=\"1.8\" opacity=\"0.65\"/><polyline points=\"-1.4,-2.1 1.4,-2.1 1.4,2.1 -1.4,2.1 -1.4,-2.1\" transform=\"translate(270.5,32.4)\" fill=\"none\" stroke=\"#f4d17b\" stroke-width=\"1.8\" opacity=\"0.65\"/><polyline points=\"-2.2,0.0 2.2,0.0 0.0,-2.1 0.0,2.1\" transform=\"translate(313.3,39.1)\" fill=\"none\" stroke=\"#f4d17b\" stroke-width=\"1.8\" opacity=\"0.65\"/><polyline points=\"0.0,-2.1 0.0,2.1 2.2,0.0 0.0,-2.1\" transform=\"translate(342.0,49.1)\" fill=\"none\" stroke=\"#f4d17b\" stroke-width=\"1.8\" opacity=\"0.65\"/> <path d=\"M211 124h18v5h-4v9h-10v-9h-4z\" fill=\"#d7b361\" stroke=\"#0d111a\" stroke-width=\"2\"/> <path d=\"M58 139h324\" fill=\"none\" stroke=\"#161d2b\" stroke-width=\"0\"/> </svg>";
import {
  CORE_MATERIALS,
  MAGIC_CORES, MAGIC_CORE_KEYS, MAGIC_CORE_PITY_MAX,
  BOSS_COSMETICS,
  PLANT_CORE_RARITIES, WEAPON_RARITIES,
  WEAPON_DEFS, WEAPON_KEYS, WEAPON_MAX_LEVEL, WEAPON_MAX_VFX_TIER,
  WEAPON_AWAKEN_COST, WEAPON_TRANSMOG_COST, STARTER_WEAPON_KEY,
  WEAPON_EXP_TABLE, weaponNextLevelExp, weaponUpgradeCost, weaponEnhanceCost,
  getWeaponEffectiveStats,
  WEAPON_MAX_ASCEND_TIER, WEAPON_ASCEND_DATA, weaponAscendInfo,
  WEAPON_TEMPLATE_SLOTS, WEAPON_TEMPLATE_SLOT_NAMES, WEAPON_TEMPLATE_RARITIES, WEAPON_TEMPLATE_RARITY_ORDER,
  WEAPON_TEMPLATE_LOCK_SEAL_COST, findTemplateEntry, weaponTemplateRollCost, normalizeWeaponTemplateLocks,
} from '/shared/plant-cores.js';

function esc(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function escAttr(str) {
  return String(str == null ? '' : str).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}

function corePxImgHtml(weaponKey, rarity, size = 36, awakened = false) {
  const rDef = WEAPON_RARITIES[rarity] || PLANT_CORE_RARITIES[rarity] || WEAPON_RARITIES.rare;
  const rk = rDef.key || 'rare';
  const wk = WEAPON_DEFS[weaponKey] ? weaponKey : STARTER_WEAPON_KEY;
  return '<span class="corePxWrap rar-' + esc(rk) + (awakened ? ' is-awakened' : '') + '" style="--rc:' + rDef.color + ';--csz:' + size + 'px"><img class="corePxIcon" style="image-rendering:pixelated" src="/ui/weapons/' + esc(wk) + '.png" alt="" /></span>';
}

function starIcons() { return ''; }

const pxIco = (src, cls = '') => '<img class="pcPxIco ' + cls + '" src="' + src + '" alt="" />';
const matIco = (k, cls = '') => pxIco('/ui/items/' + esc(k) + '.png', cls);

const SKIP_KEY = 'voxelGachaSkipAnim';
const RAR_RANK = { rare: 1, epic: 2, legendary: 3, mythic: 4 };
const RAR_COLOR = { rare: '#38bdf8', epic: '#c084fc', legendary: '#fbbf24', mythic: '#fb7185' };
const RACE_GLOW = {
  demon:  { a: 'rgba(190, 32, 48, 0.42)',  b: 'rgba(255, 96, 64, 0.20)',  p: ['#ff6b5a', '#c0263a', '#ffb199'] },
  insect: { a: 'rgba(34, 170, 90, 0.40)',  b: 'rgba(120, 230, 140, 0.18)', p: ['#5ee38a', '#22a35a', '#c6f7d4'] },
  dragon: { a: 'rgba(214, 150, 40, 0.42)', b: 'rgba(255, 206, 92, 0.20)',  p: ['#f6c453', '#d69a2a', '#fff0b8'] },
  alien:  { a: 'rgba(120, 80, 220, 0.40)', b: 'rgba(56, 200, 230, 0.20)',  p: ['#8b7cf6', '#38c8e6', '#d6ccff'] },
  sky:    { a: 'rgba(96, 170, 230, 0.38)', b: 'rgba(236, 240, 255, 0.20)', p: ['#9fd3ff', '#e8eeff', '#f6d98a'] },
};

function resultRarity(r) {
  if (!r) return 'rare';
  if (r.resultKind === 'plant_core' && r.plantCore) return PLANT_CORE_RARITIES[r.plantCore.rarity] ? r.plantCore.rarity : 'rare';
  if (r.resultKind === 'boss_cosmetic' && r.cosmetic) return RAR_RANK[r.cosmetic.rarity] ? r.cosmetic.rarity : 'epic';
  const mats = r.materials || {};
  if (mats.lock_seal) return 'legendary';
  if (mats.lord_essence) return 'epic';
  return 'rare';
}
function isBreakRarity(rk) { return rk === 'legendary' || rk === 'mythic'; }

export function createPlantCoreUI({ getState, send, openMarket, openTowerTechWithCore, playClick, showToast }) {
  let isOpen = false;
  let activeTab = 'starup'; // 'starup' | 'identify'
  let detailSubTab = 'ascend'; // 'ascend' | 'template'
  let ascendFxState = null; // { success, prevTier, newTier, newPity, ts }
  let ascendPending = false;
  let previewWeapon = null;
  let revealSelected = false;
  let templateFlash = null;
  const weaponPreview = createBlacksmithPreview();
  let towerFilter = 'all';
  let selectedCoreId = '';
  let selectedFodderIds = [];
  let lockTraitIdx = -1;
  let bannerMsg = '';
  let bannerErr = false;

  // ---- 魔核開獎區狀態 ----
  let selectedMagic = '';
  let skipAnim = false;
  try { skipAnim = localStorage.getItem(SKIP_KEY) === '1'; } catch (e) { skipAnim = false; }
  // phase: idle | waiting | charge | burst | fake | crack | single | cards | summary
  let phase = 'idle';
  let draw = null; // { coreKey, count, results, flipped[], busyFlip[], pityAfter }
  let seq = 0;
  const timers = new Set();
  let fx = null; // canvas state

  const modal = document.getElementById('plantCoreModal');
  const bodyEl = document.getElementById('pcBody');
  const matBarEl = document.getElementById('pcMatBar');
  const bannerEl = document.getElementById('pcBanner');
  const closeBtn = document.getElementById('pcCloseBtn');

  function later(fn, ms) {
    const my = seq;
    const id = setTimeout(() => { timers.delete(id); if (my === seq) fn(); }, ms);
    timers.add(id);
    return id;
  }
  function clearTimers() { for (const id of timers) clearTimeout(id); timers.clear(); seq++; }

  function sfx(name, opts) { try { audio.playSfx(name, opts || {}); } catch (e) { /* ignore */ } }

  function setBanner(msg, isError = false) {
    bannerMsg = msg || '';
    bannerErr = !!isError;
    if (!bannerEl) return;
    if (!bannerMsg) { bannerEl.classList.add('hidden'); return; }
    bannerEl.innerHTML = bannerMsg;
    bannerEl.classList.toggle('err', bannerErr);
    bannerEl.classList.remove('hidden');
  }

  const dismantleUI = createDismantleUI({
    bodyEl, modal, getState, send,
    render: () => render(),
    isActive: () => activeTab === 'dismantle',
    isOpen: () => isOpen,
    playClick, sfx, showToast,
  });

  function setTab(tab) {
    const previousTab = activeTab;
    activeTab = (tab === 'identify' || tab === 'dismantle') ? tab : 'starup';
    if (previousTab === 'dismantle' && activeTab !== 'dismantle') dismantleUI.leave();
    if (activeTab === 'dismantle') dismantleUI.enter();
    document.querySelectorAll('#plantCoreModal .pcTab').forEach((b) => {
      b.classList.toggle('active', b.dataset.pctab === activeTab);
    });
    if (modal) modal.dataset.pcActiveTab = activeTab;
    render(true);
  }

  function pickDefaultMagic(st) {
    const mc = st.magicCores || {};
    const owned = MAGIC_CORE_KEYS.find((k) => (Number(mc[k]) || 0) > 0);
    return owned || MAGIC_CORE_KEYS[0];
  }

  let onCloseCb = null;
  function open(initialTab = 'starup', opts = null) {
    onCloseCb = (opts && typeof opts.onClose === 'function') ? opts.onClose : null;
    const st = getState();
    if (st.phase !== 'hub') {
      showToast('鐵匠鋪僅限在主城安全島開啟', 3);
      return;
    }
    isOpen = true;
    resetGacha();
    selectedMagic = pickDefaultMagic(st);
    setBanner('');
    if (modal) modal.classList.remove('hidden');
    if (document.pointerLockElement) document.exitPointerLock();
    setTab(initialTab);
  }

  function resetGacha() {
    clearTimers();
    phase = 'idle';
    draw = null;
    stopFx();
  }

  function close() {
    const wasOpen = isOpen;
    const cb = onCloseCb;
    onCloseCb = null;
    isOpen = false;
    dismantleUI.reset();
    weaponPreview.dispose();
    templateFlash = null;
    resetGacha();
    hideTip();
    if (modal) modal.classList.add('hidden');
    if (wasOpen && typeof cb === 'function') { try { cb(); } catch {} }
  }

  function renderMatBar(st) {
    if (matBarEl && (activeTab === 'starup' || activeTab === 'dismantle')) {
      const mats = st.materials || {};
      const discPct = Math.round((Number(st.smithDiscount) || 0) * 100);
      matBarEl.innerHTML = Object.values(CORE_MATERIALS).map((m) =>
        '<span class="bsCurrency" data-bs-material="' + esc(m.key) + '" tabindex="0" data-tip="' + escAttr('<b>' + esc(m.name) + '</b><div>' + esc(m.desc) + '</div>') + '">'
        + matIco(m.key) + '<span class="bsCurrencyText"><span>' + esc(m.name) + '</span><b>' + (Number(mats[m.key]) || 0) + '</b></span></span>'
      ).join('') + (discPct > 0
        ? '<span class="bsDiscount" tabindex="0" data-tip="' + escAttr('<b>消耗 -' + discPct + '%</b><div>全域科技『植核工匠』生效，減少鐵匠鋪消耗。</div>') + '">' + pxIco('/ui/icons/plant_core.png') + '</span>'
        : '');
      return;
    }
    if (!matBarEl) return;
    const mats = st.materials || {};
    const discPct = Math.round((Number(st.smithDiscount) || 0) * 100);
    matBarEl.innerHTML = Object.values(CORE_MATERIALS).map((m) => {
      const cnt = Number(mats[m.key]) || 0;
      return '<span class="pcMatChip" style="--mc:' + m.color + '" title="' + esc(m.desc) + '">' + matIco(m.key) + ' <span>' + esc(m.name) + '</span> <b>' + cnt + '</b></span>';
    }).join('') + (discPct > 0 ? '<span class="pcMatChip" style="--mc:#34d399" title="全域科技『植核工匠』生效">' + pxIco('/ui/icons/plant_core.png') + ' 消耗 -' + discPct + '%</span>' : '');
  }

  // =====================================================================
  // 魔核開獎區（方案 A：中央鑑定祭壇）
  // =====================================================================
  function magicCount(st, k) { return Number((st.magicCores || {})[k]) || 0; }

  function renderCoreRow(st) {
    return '<div class="gaCoreRow" role="tablist" aria-label="選擇種族魔核">' + MAGIC_CORE_KEYS.map((k) => {
      const def = MAGIC_CORES[k];
      const n = magicCount(st, k);
      const glow = RACE_GLOW[def.race] || RACE_GLOW.sky;
      return '<button type="button" class="gaCorePick ' + (k === selectedMagic ? 'selected ' : '') + (n > 0 ? 'has' : 'empty') + '" data-ga-pick="' + k + '" style="--rc:' + def.color + ';--glow:' + glow.a + '" role="tab" aria-selected="' + (k === selectedMagic) + '" title="' + esc(def.desc) + '">'
        + '<span class="gaCorePickIco"><img src="/ui/items/' + k + '.png" alt="" /><b class="gaCorePickCnt">×' + n + '</b></span>'
        + '<span class="gaCorePickTxt"><span class="gaCorePickName">' + esc(def.name) + '</span><span class="gaCorePickRace">' + esc(def.raceName) + '・' + (n > 0 ? '持有 ' + n + ' 顆' : '尚未持有') + '</span></span>'
        + '</button>';
    }).join('') + '</div>';
  }

  function pityHtml(st) {
    const pity = Math.max(0, Math.min(MAGIC_CORE_PITY_MAX - 1, Number(st.corePity) || 0));
    const appPct = Math.round((Number(st.appraiseChance) || 0) * 100);
    let cells = '';
    for (let i = 0; i < MAGIC_CORE_PITY_MAX; i++) {
      const lit = i < pity;
      const last = i === MAGIC_CORE_PITY_MAX - 1;
      cells += '<span class="gaPityCell ' + (lit ? 'lit ' : '') + (last ? 'last ' : '') + (last && pity >= MAGIC_CORE_PITY_MAX - 1 ? 'next' : '') + '">' + (last ? '<i class="gaPityStar"></i>' : '') + '</span>';
    }
    const nextIsPity = pity >= MAGIC_CORE_PITY_MAX - 1;
    return '<div class="gaPity">'
      + '<div class="gaPityHead"><span class="gaPityTitle">史詩以上保底 <b>' + pity + '</b> / ' + MAGIC_CORE_PITY_MAX + '</span>'
      + '<span class="gaPityNote">' + (nextIsPity ? '下一抽必出史詩以上植核！' : '再開 <b>' + (MAGIC_CORE_PITY_MAX - pity) + '</b> 抽必出史詩以上植核') + '</span>'
      + '<span class="gaAppBadge ' + (appPct > 0 ? 'on' : '') + '">' + (appPct > 0 ? '鑑定大師生效：史詩+機率 +' + appPct + '%' : '鑑定大師未啟用（全域科技可提升史詩+機率）') + '</span></div>'
      + '<div class="gaPityCells" aria-label="保底進度 ' + pity + ' / ' + MAGIC_CORE_PITY_MAX + '">' + cells + '</div>'
      + '</div>';
  }

  function actionsHtml(st) {
    const k = selectedMagic;
    const def = MAGIC_CORES[k];
    const n = magicCount(st, k);
    const busy = phase !== 'idle';
    const one = n >= 1 && !busy;
    const five = n >= 5 && !busy;
    const oneLbl = n >= 1 ? '開獎 1 顆' : '開獎 1 顆（需要 1 顆）';
    const fiveLbl = n >= 5 ? '連開 5 顆' : '連開 5 顆（需要 5 顆・持有 ' + n + '）';
    return '<div class="gaActions">'
      + '<button type="button" class="pcBtnPri gaDrawBtn" data-ga-draw="1" ' + (one ? '' : 'disabled') + '>' + matlessCoreIco(k) + oneLbl + '</button>'
      + '<button type="button" class="pcBtnSec gaDrawBtn gaDraw5" data-ga-draw="5" ' + (five ? '' : 'disabled') + '>' + fiveLbl + '</button>'
      + '<label class="gaSkip ' + (skipAnim ? 'on' : '') + '" title="開啟後點開獎直接顯示最終結果，零等待"><input type="checkbox" id="gaSkipChk" ' + (skipAnim ? 'checked' : '') + ' /><span class="gaSkipBox"></span><span>跳過動畫</span></label>'
      + (n <= 0 ? '<button type="button" class="pcBtnMarket gaMarketBtn" data-ga-market="' + k + '">' + pxIco('/ui/icons/market.png') + '去玩家市場找這顆</button>' : '')
      + '<span class="gaActHint">' + (busy ? '鑑定中…' : (n <= 0 ? '目前沒有' + esc(def.name) + '，可到玩家市場收購或刷' + esc(def.raceName) + '生態關卡取得' : '持有 ' + esc(def.name) + ' ×' + n)) + '</span>'
      + '</div>';
  }
  function matlessCoreIco(k) { return '<img class="pcPxIco" src="/ui/items/' + esc(k) + '.png" alt="" />'; }

  // ---- 結果資料整理 ----
  function resultInfo(r) {
    const rk = resultRarity(r);
    const rDef = PLANT_CORE_RARITIES[rk] || PLANT_CORE_RARITIES.rare;
    if (r.resultKind === 'plant_core' && r.plantCore) {
      const c = r.plantCore;
      const wDef = WEAPON_DEFS[c.weaponKey] || WEAPON_DEFS[STARTER_WEAPON_KEY];
      const dupLine = r.duplicate
        ? ('重複轉經驗 +' + (r.expGain || 80) + ' EXP' + (r.levelAfter > r.levelBefore ? ('（升級 Lv.' + r.levelBefore + ' → Lv.' + r.levelAfter + '！）') : '') + (r.rarityUpgraded ? '・稀有度晉升！' : ''))
        : (wDef.categoryName + '武器・' + wDef.summary);
      return {
        rk, color: rDef.color, rarName: rDef.name, kind: r.duplicate ? '重複武器→經驗' : '玩家武器',
        img: corePxImgHtml(c.weaponKey, c.rarity, 84, c.awakened),
        smallImg: corePxImgHtml(c.weaponKey, c.rarity, 44, c.awakened),
        name: wDef.name, stars: 0,
        sub: dupLine,
        traits: r.duplicate ? [] : [wDef.skillDesc],
        coreId: c.id, weaponKey: c.weaponKey,
        pity: !!r.pityTriggered,
      };
    }
    if (r.resultKind === 'boss_cosmetic' && r.cosmetic) {
      const cs = r.cosmetic;
      const img = '<span class="gaItemFrame" style="--rc:' + cs.color + '"><img src="/ui/items/' + esc(cs.key) + '.png" alt="" /></span>';
      return {
        rk, color: cs.color || rDef.color, rarName: (PLANT_CORE_RARITIES[cs.rarity] || {}).name || '史詩', kind: 'Boss 塔飾品',
        img, smallImg: '<span class="gaItemFrame sm" style="--rc:' + cs.color + '"><img src="/ui/items/' + esc(cs.key) + '.png" alt="" /></span>',
        name: cs.name, sub: '可於「商店 → 塔飾品」自由穿戴（純外觀 0 戰力）' + (r.duplicateBonusEssence ? '・重複轉贈 +1 領主精魄' : ''),
        traits: [], pity: false,
      };
    }
    const parts = Object.entries(r.materials || {}).map(([mk, mv]) => ({ mk, mv, md: CORE_MATERIALS[mk] })).filter((x) => x.md);
    const first = parts[0];
    const img = '<span class="gaMatPack">' + parts.map((x) => '<span class="gaMatOne">' + matIco(x.mk, 'big') + '<b>×' + x.mv + '</b></span>').join('') + '</span>';
    return {
      rk, color: RAR_COLOR[rk], rarName: rk === 'legendary' ? '傳說' : rk === 'epic' ? '史詩' : '稀有', kind: '核心材料包',
      img, smallImg: first ? '<span class="gaItemFrame sm" style="--rc:' + RAR_COLOR[rk] + '"><img src="/ui/items/' + esc(first.mk) + '.png" alt="" /></span>' : '',
      name: parts.map((x) => x.md.name + ' ×' + x.mv).join('、') || '核心材料',
      sub: '可用於防禦塔星盤科技樹與植核詞條洗鍊', traits: [], pity: false,
    };
  }

  function singleResultHtml(r, st) {
    const info = resultInfo(r);
    const k = draw ? draw.coreKey : selectedMagic;
    const n = magicCount(st, k);
    return '<div class="gaResultSingle rar-' + info.rk + '" style="--rc:' + info.color + '">'
      + '<div class="gaResRays"></div>'
      + '<div class="gaResCard">'
      + '<div class="gaResBadges"><span class="gaResRar">' + esc(info.rarName) + '</span><span class="gaResKind">' + esc(info.kind) + '</span>' + (info.pity ? '<span class="gaResPity">保底觸發</span>' : '') + '</div>'
      + '<div class="gaResImg">' + info.img + '</div>'
      + '<div class="gaResName">' + esc(info.name) + (info.stars ? ' <small>' + starIcons(info.stars) + '</small>' : '') + '</div>'
      + '<div class="gaResSub">' + esc(info.sub) + '</div>'
      + (info.traits.length ? '<div class="gaResTraits">' + info.traits.map((t) => '<span>' + esc(t) + '</span>').join('') + '</div>' : '')
      + '<div class="gaResBtns">'
      + (info.coreId ? '<button type="button" class="pcBtnSec" data-pc-equip="' + esc(info.coreId) + '">立即裝備</button><button type="button" class="pcBtnSec" data-pc-goto-weapon="' + esc(info.coreId) + '">前往養成</button>' : '')
      + '<button type="button" class="pcBtnPri" data-ga-again="1" ' + (n >= 1 ? '' : 'disabled') + '>' + (n >= 1 ? '再抽 1 顆' : '再抽 1 顆（不足）') + '</button>'
      + '<button type="button" class="pcBtnSec" data-ga-back="1">收下</button>'
      + '</div></div></div>';
  }

  function fakeCardHtml(r) {
    return '<div class="gaResultSingle rar-epic gaFake" style="--rc:' + RAR_COLOR.epic + '"><div class="gaResRays"></div><div class="gaResCard gaFakeCard">'
      + '<div class="gaResBadges"><span class="gaResRar">史詩</span><span class="gaResKind">鑑定中…</span></div>'
      + '<div class="gaResImg gaFakeImg"><span class="gaUnknown"><img src="/ui/items/' + esc(draw ? draw.coreKey : selectedMagic) + '.png" alt="" /></span></div>'
      + '<div class="gaResName">神秘植核反應</div><div class="gaCrackLines"></div></div></div>';
  }

  function flipCardHtml(r, i, revealed) {
    const info = resultInfo(r);
    const rk = info.rk;
    const disguise = isBreakRarity(rk);
    const edge = revealed ? rk : (disguise ? 'epic' : rk);
    return '<button type="button" class="gaFlip ' + (revealed ? 'revealed ' : '') + (revealed && disguise ? 'broke ' : '') + '" data-ga-flip="' + i + '" data-edge="' + edge + '" data-real="' + rk + '" style="--rc:' + (revealed ? info.color : RAR_COLOR[edge]) + '" aria-label="第 ' + (i + 1) + ' 張' + (revealed ? '：' + esc(info.name) : '（點擊翻開）') + '">'
      + '<span class="gaFlipInner">'
      + '<span class="gaFlipBack"><span class="gaBackRune"><img src="/ui/items/' + esc(draw ? draw.coreKey : selectedMagic) + '.png" alt="" /></span><span class="gaBackHint">點擊翻開</span></span>'
      + '<span class="gaFlipFront"><span class="gaFlipBadges"><b>' + esc(info.rarName) + '</b><i>' + esc(info.kind) + '</i>' + (info.pity ? '<em>保底</em>' : '') + '</span>'
      + '<span class="gaFlipImg">' + info.smallImg + '</span>'
      + '<span class="gaFlipName">' + esc(info.name) + (info.stars ? ' <small>★' + info.stars + '</small>' : '') + '</span>'
      + '<span class="gaFlipSub">' + esc(info.sub) + '</span>'
      + (info.traits.length ? '<span class="gaFlipTraits">' + info.traits.slice(0, 3).map((t) => '<span>' + esc(t) + '</span>').join('') + '</span>' : '')
      + '</span></span><span class="gaCrackLines"></span></button>';
  }

  function cardsHtml(st, summary) {
    const results = draw ? draw.results : [];
    const k = draw ? draw.coreKey : selectedMagic;
    const n = magicCount(st, k);
    const allOpen = results.every((_, i) => draw.flipped[i]);
    const best = bestRarity(results);
    const cards = results.map((r, i) => flipCardHtml(r, i, summary || draw.flipped[i])).join('');
    let foot;
    if (summary || allOpen) {
      const counts = {};
      results.forEach((r) => { const rk = resultRarity(r); counts[rk] = (counts[rk] || 0) + 1; });
      const sumTxt = ['mythic', 'legendary', 'epic', 'rare'].filter((rk) => counts[rk]).map((rk) => '<span style="color:' + RAR_COLOR[rk] + '">' + PLANT_CORE_RARITIES[rk].name + ' ×' + counts[rk] + '</span>').join('');
      foot = '<div class="gaCardsFoot"><span class="gaCardsSum">本次最高：<b style="color:' + RAR_COLOR[best] + '">' + PLANT_CORE_RARITIES[best].name + '</b>　' + sumTxt + '</span>'
        + '<button type="button" class="pcBtnPri" data-ga-again="5" ' + (n >= 5 ? '' : 'disabled') + '>' + (n >= 5 ? '再連開 5 顆' : '再連開 5 顆（需要 5 顆・持有 ' + n + '）') + '</button>'
        + '<button type="button" class="pcBtnSec" data-ga-back="1">收下返回祭壇</button></div>';
    } else {
      const left = results.filter((_, i) => !draw.flipped[i]).length;
      foot = '<div class="gaCardsFoot"><span class="gaCardsSum">逐張點擊翻牌，或一鍵全翻（剩 ' + left + ' 張）</span>'
        + '<button type="button" class="pcBtnPri" data-ga-flipall="1">一鍵全翻</button></div>';
    }
    return '<div class="gaCardsWrap ' + (summary ? 'summary' : '') + '"><div class="gaCardsTitle">' + (summary ? '連開 ' + results.length + ' 顆結果' : '點擊秘紋卡翻開鑑定結果') + '</div><div class="gaCards">' + cards + '</div>' + foot + '</div>';
  }

  function bestRarity(results) {
    let best = 'rare';
    for (const r of results || []) { const rk = resultRarity(r); if ((RAR_RANK[rk] || 0) > (RAR_RANK[best] || 0)) best = rk; }
    return best;
  }

  function overlayHtml(st) {
    if (!draw) return '';
    if (phase === 'fake' || phase === 'crack') return fakeCardHtml(draw.results[0]);
    if (phase === 'single') return singleResultHtml(draw.results[0], st);
    if (phase === 'cards') return cardsHtml(st, false);
    if (phase === 'summary') return draw.results.length > 1 ? cardsHtml(st, true) : singleResultHtml(draw.results[0], st);
    return '';
  }

  // ---- 右側獎池牆 ----
  function pct(x) { return (Math.round(x * 1000) / 10).toFixed(1).replace(/\.0$/, '') + '%'; }
  function poolHtml(st) {
    const def = MAGIC_CORES[selectedMagic];
    const app = Math.max(0, Math.min(0.45, Number(st.appraiseChance) || 0));
    const pMyth = 0.03 + app * 0.15, pLeg = 0.14 + app * 0.45, pEpic = 0.42 + app;
    const rarLine = '稀有 ' + pct(1 - pEpic) + '・史詩 ' + pct(pEpic - pLeg) + '・傳說 ' + pct(pLeg - pMyth) + '・神話 ' + pct(pMyth) + (app > 0 ? '（已含鑑定大師 +' + Math.round(app * 100) + '%）' : '');
    const weapons = def.weapons || [];
    const each = 0.62 / Math.max(1, weapons.length);
    const cosm = BOSS_COSMETICS[def.cosmetic] || {};
    const mats = [
      ['tree_dew', '生命樹露為主的材料包', 0.30 * 0.45, '生命樹露 ×4~7 ＋ 精煉微塵 ×1~2'],
      ['refine_dust', '精煉微塵為主的材料包', 0.30 * 0.35, '精煉微塵 ×3~5 ＋ 生命樹露 ×2~4'],
      ['lord_essence', '含領主精魄的材料包', 0.30 * 0.14, '領主精魄 ×1~2 ＋ 精煉微塵 ×2'],
      ['lock_seal', '含鎖定印記的材料包', 0.30 * 0.06, '鎖定印記 ×1 ＋ 精煉微塵 ×2'],
    ];
    const pityNote = '第 ' + MAGIC_CORE_PITY_MAX + ' 抽保底必出史詩以上武器；重複武器自動轉為該武器經驗！';
    return '<aside class="gaPool">'
      + '<div class="gaPoolHead"><img class="pcPxIco" src="/ui/items/' + esc(def.key) + '.png" alt="" /><div><b>' + esc(def.name) + '・武器獎池</b><span>' + esc(def.raceName) + '專屬 2 把武器・移到圖示看機率</span></div></div>'
      + '<div class="gaPoolGroup"><div class="gaPoolLabel"><span>可開出武器</span><b>62%</b></div><div class="gaPoolGrid">'
      + weapons.map((wk) => {
        const wd = WEAPON_DEFS[wk] || {};
        const tip = '<b>' + esc(wd.name || wk) + '（' + esc(wd.categoryName || '武器') + '）</b><span>' + esc(wd.summary || '') + '</span><span>出現機率 ' + pct(each) + '（武器總計 62% ÷ ' + weapons.length + ' 把）</span><span>稀有度：' + rarLine + '</span><span class="tipPity">' + pityNote + '</span>';
        return '<div class="gaPoolItem" tabindex="0" data-tip="' + escAttr(tip) + '">' + corePxImgHtml(wk, 'rare', 46) + '<span class="gaPoolName">' + esc(wd.name || wk) + '</span><span class="gaPoolPct">' + pct(each) + '</span></div>';
      }).join('')
      + '</div></div>'
      + '<div class="gaPoolGroup"><div class="gaPoolLabel"><span>專屬 Boss 塔飾品</span><b>8%</b></div><div class="gaPoolGrid">'
      + '<div class="gaPoolItem wide" tabindex="0" data-tip="' + escAttr('<b>' + esc(cosm.name || '') + '</b><span>' + esc(def.raceName) + ' Boss 專屬 3D 塔飾品（純外觀）</span><span>出現機率 8%</span><span>重複獲得時轉贈 +1 領主精魄</span>') + '"><span class="gaItemFrame" style="--rc:' + (cosm.color || '#fbbf24') + '"><img src="/ui/items/' + esc(def.cosmetic) + '.png" alt="" /></span><span class="gaPoolTxt"><span class="gaPoolName">' + esc(cosm.name || '') + '</span><span class="gaPoolPct" style="color:' + (cosm.color || '#fbbf24') + '">' + esc((PLANT_CORE_RARITIES[cosm.rarity] || {}).name || '') + '・8%</span></span></div>'
      + '</div></div>'
      + '<div class="gaPoolGroup"><div class="gaPoolLabel"><span>核心材料</span><b>30%</b></div><div class="gaPoolGrid mats">'
      + mats.map(([mk, label, p, pack]) => '<div class="gaPoolItem" tabindex="0" data-tip="' + escAttr('<b>' + esc(label) + '</b><span>內容：' + esc(pack) + '</span><span>出現機率 ' + pct(p) + '（材料包總計 30%）</span><span>' + esc((CORE_MATERIALS[mk] || {}).desc || '') + '</span>') + '">' + matIco(mk, 'pool') + '<span class="gaPoolName">' + esc(CORE_MATERIALS[mk].name) + '</span><span class="gaPoolPct">' + pct(p) + '</span></div>').join('')
      + '</div></div>'
      + '<div class="gaPoolFoot">100% 必出玩家武器、Boss 塔飾品或武器養成材料；重複武器自動轉經驗升級。</div>'
      + '</aside>';
  }

  function stageHtml(st) {
    const def = MAGIC_CORES[selectedMagic];
    const glow = RACE_GLOW[def.race] || RACE_GLOW.sky;
    const n = magicCount(st, selectedMagic);
    const overlay = overlayHtml(st);
    const busyCls = (phase === 'charge') ? ' charging' : (phase === 'burst' || phase === 'fake' || phase === 'crack') ? ' bursting' : '';
    return '<section class="gaStageCol">'
      + '<div class="gaStage race-' + esc(def.race) + busyCls + (overlay ? ' hasOverlay' : '') + '" id="gaStage" style="--ga:' + glow.a + ';--gb:' + glow.b + ';--rc:' + def.color + '" data-phase="' + phase + '">'
      + '<canvas class="gaFx" id="gaFx"></canvas>'
      + '<div class="gaAltar" id="gaAltar"><div class="gaRing"><i></i><i></i><i></i><i></i></div><div class="gaRingInner"></div>'
      + '<img class="gaCoreImg" id="gaCoreImg" src="/ui/items/' + esc(def.key) + '.png" alt="" />'
      + '<div class="gaBeam" id="gaBeam"></div></div>'
      + '<div class="gaStageLabel"><b>' + esc(def.name) + '</b><span>' + esc(def.raceName) + '・持有 ×' + n + '</span></div>'
      + '<div class="gaOverlay" id="gaOverlay">' + overlay + '</div>'
      + '</div>'
      + pityHtml(st)
      + actionsHtml(st)
      + '</section>';
  }

  function renderIdentifyTab(st) {
    if (!MAGIC_CORES[selectedMagic]) selectedMagic = pickDefaultMagic(st);
    return '<div class="gaRoot" data-phase="' + phase + '">' + renderCoreRow(st)
      + '<div class="gaMain">' + stageHtml(st) + poolHtml(st) + '</div></div>';
  }

  // ---- Canvas 粒子 ----
  function stopFx() {
    if (fx && fx.raf) cancelAnimationFrame(fx.raf);
    fx = null;
  }
  function startFx() {
    stopFx();
    const cv = document.getElementById('gaFx');
    const stage = document.getElementById('gaStage');
    if (!cv || !stage) return;
    const def = MAGIC_CORES[selectedMagic] || MAGIC_CORES.demon_core;
    const glow = RACE_GLOW[def.race] || RACE_GLOW.sky;
    fx = { cv, stage, ctx: cv.getContext('2d'), parts: [], mode: 'idle', t0: performance.now(), last: performance.now(), raf: 0, glow, beam: null, w: 0, h: 0, spawnAcc: 0 };
    const resize = () => {
      if (!fx) return;
      const r = stage.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      fx.w = Math.max(1, Math.round(r.width)); fx.h = Math.max(1, Math.round(r.height));
      cv.width = Math.round(fx.w * dpr); cv.height = Math.round(fx.h * dpr);
      fx.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    fx.resize = resize;
    const loop = (now) => {
      if (!fx || !fx.cv.isConnected) { if (fx) fx.raf = 0; return; }
      const dt = Math.min(0.05, (now - fx.last) / 1000); fx.last = now;
      stepFx(dt, now);
      fx.raf = requestAnimationFrame(loop);
    };
    fx.raf = requestAnimationFrame(loop);
  }
  function altarCenter() {
    if (!fx) return { x: 0, y: 0 };
    const img = document.getElementById('gaCoreImg');
    if (img) {
      const a = img.getBoundingClientRect(), s = fx.stage.getBoundingClientRect();
      return { x: a.left - s.left + a.width / 2, y: a.top - s.top + a.height / 2 };
    }
    return { x: fx.w / 2, y: fx.h / 2 };
  }
  function stepFx(dt, now) {
    const c = fx.ctx, W = fx.w, H = fx.h;
    c.clearRect(0, 0, W, H);
    const ctr = altarCenter();
    if (fx.mode === 'idle' || fx.mode === 'result') {
      fx.spawnAcc += dt;
      while (fx.spawnAcc > 0.11) {
        fx.spawnAcc -= 0.11;
        const ang = Math.random() * Math.PI * 2, rad = 40 + Math.random() * 90;
        fx.parts.push({ x: ctr.x + Math.cos(ang) * rad, y: ctr.y + 50 + Math.random() * 40, vx: (Math.random() - 0.5) * 8, vy: -12 - Math.random() * 18, life: 2.2 + Math.random() * 1.4, age: 0, s: Math.random() < 0.3 ? 4 : 3, col: fx.glow.p[Math.floor(Math.random() * 3)], kind: 'rise' });
      }
    } else if (fx.mode === 'charge') {
      fx.spawnAcc += dt;
      while (fx.spawnAcc > 0.018) {
        fx.spawnAcc -= 0.018;
        const ang = Math.random() * Math.PI * 2, rad = 110 + Math.random() * 90;
        const x = ctr.x + Math.cos(ang) * rad, y = ctr.y + Math.sin(ang) * rad * 0.8;
        const sp = 260 + Math.random() * 160;
        fx.parts.push({ x, y, vx: -Math.cos(ang) * sp, vy: -Math.sin(ang) * sp * 0.8, life: rad / sp, age: 0, s: Math.random() < 0.4 ? 4 : 3, col: fx.glow.p[Math.floor(Math.random() * 3)], kind: 'suck' });
      }
    }
    for (let i = fx.parts.length - 1; i >= 0; i--) {
      const p = fx.parts[i];
      p.age += dt;
      if (p.age >= p.life) { fx.parts.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.kind === 'spark') p.vy += 260 * dt;
      const a = Math.max(0, 1 - p.age / p.life);
      c.globalAlpha = p.kind === 'rise' ? a * 0.75 : a;
      c.fillStyle = p.col;
      const s = p.s;
      c.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), s, s);
    }
    if (fx.beam) {
      const b = fx.beam;
      const age = (now - b.t0) / 1000;
      if (age > b.dur) fx.beam = null;
      else {
        const prog = age / b.dur;
        const a = prog < 0.15 ? prog / 0.15 : 1 - (prog - 0.15) / 0.85;
        const bw = b.w * (0.6 + 0.4 * Math.min(1, prog * 4));
        const top = 0, bot = ctr.y + 70;
        const g = c.createLinearGradient(0, top, 0, bot);
        g.addColorStop(0, 'rgba(255,255,255,0)');
        g.addColorStop(0.35, b.col);
        g.addColorStop(1, b.col);
        c.globalAlpha = Math.max(0, a) * 0.55;
        c.fillStyle = g;
        // 像素階梯光柱
        const steps = 14;
        for (let s = 0; s < steps; s++) {
          const y0 = top + (bot - top) * (s / steps), y1 = top + (bot - top) * ((s + 1) / steps);
          const ww = bw * (0.55 + 0.45 * (s / steps));
          c.fillRect(Math.round(ctr.x - ww / 2), Math.round(y0), Math.round(ww), Math.ceil(y1 - y0) + 1);
        }
        c.globalAlpha = Math.max(0, a) * 0.85;
        c.fillStyle = '#ffffff';
        c.fillRect(Math.round(ctr.x - bw * 0.12), Math.round(top + (bot - top) * 0.3), Math.max(2, Math.round(bw * 0.24)), Math.round((bot - top) * 0.7));
      }
    }
    c.globalAlpha = 1;
  }
  function fxBurst(rk, big = false) {
    if (!fx) return;
    const ctr = altarCenter();
    const cols = rk === 'mythic' ? ['#fb7185', '#ff3b6b', '#ffd1dc', '#ffffff']
      : rk === 'legendary' ? ['#fbbf24', '#f59e0b', '#fff3b0', '#ffffff']
      : rk === 'epic' ? ['#c084fc', '#a855f7', '#e9d5ff', '#ffffff']
      : ['#38bdf8', '#7dd3fc', '#e0f2fe', '#ffffff'];
    const n = big ? 70 : 46;
    for (let i = 0; i < n; i++) {
      const ang = Math.random() * Math.PI * 2, sp = 120 + Math.random() * (big ? 420 : 320);
      fx.parts.push({ x: ctr.x, y: ctr.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 60, life: 0.6 + Math.random() * 0.6, age: 0, s: 3 + Math.floor(Math.random() * 4), col: cols[Math.floor(Math.random() * cols.length)], kind: 'spark' });
    }
    const beamW = rk === 'mythic' ? 120 : rk === 'legendary' ? 104 : rk === 'epic' ? 84 : 64;
    fx.beam = { t0: performance.now(), dur: big ? 1.3 : 1.0, w: beamW, col: cols[0] };
    fx.mode = 'result';
  }

  // ---- 開獎流程 ----
  function requestDraw(count) {
    const st = getState();
    const k = selectedMagic;
    const n = magicCount(st, k);
    if (phase !== 'idle' && phase !== 'single' && phase !== 'summary' && phase !== 'cards') return;
    if (n < count) { setBanner(esc(MAGIC_CORES[k].name) + '不足（需要 ' + count + ' 顆，持有 ' + n + ' 顆）', true); return; }
    clearTimers();
    phase = 'waiting';
    draw = { coreKey: k, count, results: [], flipped: [], pityAfter: 0 };
    send({ type: 'magic_core_identify', coreKey: k, count });
    later(() => { if (phase === 'waiting') { phase = 'idle'; draw = null; render(true); } }, 8000);
    refreshStage(st);
  }

  function refreshStage(st) {
    // 只更新祭壇區與操作列、上方魔核列，避免重建 canvas 以外的閃爍；簡單起見整頁重繪並重啟粒子
    if (!isOpen || activeTab !== 'identify' || !bodyEl) return;
    hideTip();
    bodyEl.innerHTML = renderIdentifyTab(st || getState());
    startFx();
    if (fx && (phase === 'single' || phase === 'summary' || phase === 'cards')) fx.mode = 'result';
  }

  function shake(cls) {
    const stg = document.getElementById('gaStage');
    if (!stg) return;
    stg.classList.remove('shake', 'shakeBig');
    void stg.offsetWidth;
    stg.classList.add(cls || 'shake');
  }

  function playSequence() {
    const results = draw.results;
    const multi = results.length > 1;
    const best = bestRarity(results);
    phase = 'charge';
    refreshStage();
    if (fx) fx.mode = 'charge';
    sfx('gachaCharge');
    later(() => {
      const r0 = results[0];
      const fakeSingle = !multi && isBreakRarity(resultRarity(r0));
      phase = 'burst';
      refreshStage();
      shake(best === 'legendary' || best === 'mythic' ? 'shakeBig' : 'shake');
      fxBurst(fakeSingle ? 'epic' : best);
      sfx('gachaBurst', { rarity: fakeSingle ? 'epic' : best });
      later(() => {
        if (multi) {
          phase = 'cards';
          draw.flipped = results.map(() => false);
          refreshStage();
          return;
        }
        if (fakeSingle) {
          phase = 'fake';
          refreshStage();
          later(() => {
            phase = 'crack';
            const card = bodyEl.querySelector('.gaFakeCard');
            if (card) card.classList.add('cracking');
            sfx('gachaCrack');
            later(() => {
              phase = 'single';
              refreshStage();
              const rc = bodyEl.querySelector('.gaResultSingle');
              if (rc) rc.classList.add('breakIn');
              shake('shakeBig');
              fxBurst(resultRarity(r0), true);
              sfx('gachaBreak', { rarity: resultRarity(r0) });
            }, 380);
          }, 350 + 250);
        } else {
          phase = 'single';
          refreshStage();
        }
      }, 650);
    }, 450);
  }

  function onIdentifyResult(msg) {
    const results = Array.isArray(msg.results) ? msg.results : [];
    if (!results.length) return;
    clearTimers();
    const k = msg.coreKey && MAGIC_CORES[msg.coreKey] ? msg.coreKey : selectedMagic;
    selectedMagic = k;
    draw = { coreKey: k, count: results.length, results, flipped: results.map(() => false), pityAfter: Number(msg.corePity) || 0 };
    setBanner('');
    if (!isOpen) { phase = 'summary'; draw.flipped = results.map(() => true); return; }
    if (activeTab !== 'identify') activeTab = 'identify';
    document.querySelectorAll('#plantCoreModal .pcTab').forEach((b) => b.classList.toggle('active', b.dataset.pctab === 'identify'));
    if (skipAnim) {
      phase = 'summary';
      draw.flipped = results.map(() => true);
      refreshStage();
      const best = bestRarity(results);
      sfx('gachaBurst', { rarity: best });
      if (isBreakRarity(best)) later(() => sfx('gachaBreak', { rarity: best }), 220);
      return;
    }
    playSequence();
  }

  function flipOne(i, silent) {
    if (!draw || phase !== 'cards' || draw.flipped[i]) return;
    const r = draw.results[i];
    const rk = resultRarity(r);
    const el = bodyEl.querySelector('[data-ga-flip="' + i + '"]');
    if (isBreakRarity(rk)) {
      if (draw.busyFlip && draw.busyFlip[i]) return;
      draw.busyFlip = draw.busyFlip || [];
      draw.busyFlip[i] = true;
      if (el) { el.classList.add('revealed', 'fakeEpic'); el.style.setProperty('--rc', RAR_COLOR.epic); el.dataset.edge = 'epic'; }
      sfx('gachaFlip');
      later(() => {
        if (el) el.classList.add('cracking');
        sfx('gachaCrack');
        later(() => {
          draw.flipped[i] = true;
          if (draw.busyFlip) draw.busyFlip[i] = false;
          const cur = bodyEl.querySelector('[data-ga-flip="' + i + '"]');
          if (cur) {
            const tmp = document.createElement('div');
            tmp.innerHTML = flipCardHtml(r, i, true);
            const fresh = tmp.firstElementChild;
            fresh.classList.add('breakIn');
            cur.replaceWith(fresh);
          }
          shake('shakeBig');
          fxBurst(rk, true);
          sfx('gachaBreak', { rarity: rk });
          if (draw.flipped.every(Boolean)) refreshStage();
        }, 380);
      }, 420);
      return;
    }
    draw.flipped[i] = true;
    if (!silent) sfx('gachaFlip', { rarity: rk });
    if (el) {
      const tmp = document.createElement('div');
      tmp.innerHTML = flipCardHtml(r, i, true);
      el.replaceWith(tmp.firstElementChild);
    }
    if (rk === 'epic') fxBurst('epic');
    if (draw.flipped.every(Boolean)) later(() => refreshStage(), 350);
  }

  function flipAll() {
    if (!draw || phase !== 'cards') return;
    let order = 0;
    draw.results.forEach((_, i) => {
      if (draw.flipped[i]) return;
      const d = order * 260;
      order++;
      later(() => flipOne(i), d);
    });
  }

  function backToAltar() {
    clearTimers();
    phase = 'idle';
    draw = null;
    setBanner('');
    render(true);
  }

  // ---- Tooltip ----
  let tipEl = null;
  function hideTip() { if (tipEl) tipEl.classList.add('hidden'); }
  function showTip(target) {
    const html = target.getAttribute('data-tip');
    if (!html || !modal) return;
    if (!tipEl || !tipEl.isConnected) {
      tipEl = document.createElement('div');
      tipEl.className = 'gaTip hidden';
      modal.appendChild(tipEl);
    }
    tipEl.innerHTML = html;
    tipEl.classList.remove('hidden');
    const card = modal.querySelector('.pcModalCard').getBoundingClientRect();
    const t = target.getBoundingClientRect();
    const tw = tipEl.offsetWidth, th = tipEl.offsetHeight;
    // 優先顯示在圖示正下方（或上方），避免蓋住獎池其他圖示與上方魔核列
    let left = t.left - card.left + t.width / 2 - tw / 2;
    left = Math.max(6, Math.min(card.width - tw - 6, left));
    let top = t.bottom - card.top + 8;
    if (top + th > card.height - 6) top = t.top - card.top - th - 8;
    top = Math.max(6, top);
    tipEl.style.left = Math.round(left) + 'px';
    tipEl.style.top = Math.round(top) + 'px';
  }

  // =====================================================================
  // 植核升星分頁
  // =====================================================================
  function renderStarUpTab(st) {
    const cores = Array.isArray(st.plantCores) ? st.plantCores : [];
    const mats = st.materials || {};
    const eqId = st.equippedPlantCoreId || '';
    const RACES = [
      ['all', '全部'],
      ['starter', '初始'],
      ['demon', '魔族'],
      ['insect', '蟲族'],
      ['dragon', '龍族'],
      ['alien', '星界'],
      ['sky', '雲翼'],
    ];

    const filtered = cores.filter((c) => {
      const wd = WEAPON_DEFS[c.weaponKey];
      if (!wd) return false;
      return towerFilter === 'all' || wd.race === towerFilter;
    });
    filtered.sort((a, b) => {
      const aEq = a.id === eqId ? 1 : 0;
      const bEq = b.id === eqId ? 1 : 0;
      if (bEq !== aEq) return bEq - aEq;
      const ra = (WEAPON_RARITIES[a.rarity] || WEAPON_RARITIES.common).rank;
      const rb = (WEAPON_RARITIES[b.rarity] || WEAPON_RARITIES.common).rank;
      if (rb !== ra) return rb - ra;
      return (b.level || 1) - (a.level || 1);
    });

    if (!filtered.some((c) => c.id === selectedCoreId)) {
      selectedCoreId = filtered[0]?.id || cores[0]?.id || '';
    }
    const sel = cores.find((c) => c.id === selectedCoreId) || filtered[0] || cores[0] || null;

    const bsImg = (src, cls = '') => '<img class="' + cls + '" src="' + src + '" alt="" draggable="false" />';
    const bsArt = (file) => '/ui/templates/' + file + '.png?v=20261230q';
    const bsStars = (n) => '<span class="bsStars" aria-label="' + n + ' 階">' + [1, 2, 3, 4, 5].map((i) => '<i' + (i <= n ? ' class="on"' : '') + '>★</i>').join('') + '</span>';
    const bsLock = (closed) => '<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"><path d="' + (closed ? 'M5 7V4.5a3 3 0 0 1 6 0V7' : 'M5 7V4.5a3 3 0 0 1 5.8-1') + '"/><rect x="3" y="7" width="10" height="7" fill="currentColor" stroke="none"/></svg>';
    const bsStyle = (c) => '--c:' + c + ';--soft:' + c + '26';
    const BS_NUM = ['零', '一', '二', '三', '四', '五'];
    const filterIcons = {
      all: '/ui/icons/backpack.png',
      starter: '/ui/weapons/wooden_stick.png',
      demon: '/ui/items/demon_core.png',
      insect: '/ui/items/insect_core.png',
      dragon: '/ui/items/dragon_core.png',
      alien: '/ui/items/alien_core.png',
      sky: '/ui/items/sky_core.png',
    };
    const newFilterHtml = '<div class="bsFilters">' + RACES.map(([rk, label]) =>
      '<button type="button" class="bsBtn ' + (towerFilter === rk ? 'bsGold active' : 'bsSlate') + ' bsFilter" data-pc-filter="' + rk + '" title="' + esc(label) + '" aria-label="' + esc(label) + '" aria-pressed="' + (towerFilter === rk) + '">'
      + bsImg(filterIcons[rk]) + '<span>' + esc(rk === 'all' || rk === 'starter' ? label : ({ demon: '魔', insect: '蟲', dragon: '龍', alien: '星', sky: '雲' })[rk]) + '</span></button>').join('') + '</div>';

    const newListHtml = filtered.length ? filtered.map((c) => {
      const wd = WEAPON_DEFS[c.weaponKey] || WEAPON_DEFS[STARTER_WEAPON_KEY];
      const rDef = WEAPON_RARITIES[c.rarity] || WEAPON_RARITIES.common;
      const isEq = c.id === eqId;
      const appKey = (c.transmogKey && WEAPON_DEFS[c.transmogKey]) ? c.transmogKey : c.weaponKey;
      const tier = weaponAscendInfo(c).tier;
      return '<div class="bsCard' + (sel && sel.id === c.id ? ' selected' : '') + (isEq ? ' equipped' : '') + '" data-pc-sel="' + esc(c.id) + '" role="button" tabindex="0" style="' + bsStyle(rDef.color) + '">'
        + '<span class="bsCardIcon">' + bsImg('/ui/weapons/' + esc(appKey) + '.png') + '</span>'
        + '<div class="bsCardInfo"><div class="bsCardName">' + esc(wd.name) + '</div>'
        + '<div class="bsCardMeta"><span class="bsRareText">' + esc(rDef.name) + '</span><span>・' + esc(wd.categoryName) + '</span></div>'
        + '<div class="bsCardBottom">' + bsStars(tier) + '<b class="bsLv">Lv.' + (c.level || 1) + '</b></div>'
        + (isEq ? '<div class="bsEqMini">裝備中</div>' : '')
        + '</div></div>';
    }).join('') : '<div class="pcEmptyList">此分類尚無武器，前往「魔核開獎區」鑑定種族魔核即可獲得！</div>';

    let centerHtml = '<div class="pcEmptyDetail">請從左側選擇一把武器進行裝備或養成。</div>';
    let rightHtml = '';
    previewWeapon = null;
    if (sel) {
      const wd = WEAPON_DEFS[sel.weaponKey] || WEAPON_DEFS[STARTER_WEAPON_KEY];
      const rDef = WEAPON_RARITIES[sel.rarity] || WEAPON_RARITIES.common;
      const eff = getWeaponEffectiveStats(sel);
      const isEq = sel.id === eqId;
      const lv = sel.level || 1;
      const isMaxLv = lv >= WEAPON_MAX_LEVEL;
      const curBaseExp = WEAPON_EXP_TABLE[lv] || 0;
      const nextExp = weaponNextLevelExp(lv);
      const expPct = isMaxLv ? 100 : Math.max(0, Math.min(100, Math.round(((sel.exp || curBaseExp) - curBaseExp) / Math.max(1, nextExp - curBaseExp) * 100)));
      const upCost = weaponUpgradeCost(lv);
      const canUp = !isMaxLv && (mats.tree_dew || 0) >= upCost;
      const asc = weaponAscendInfo(sel);
      const canAsc = !asc.isMax && asc.gateOk && (mats.lord_essence || 0) >= asc.cost && !ascendPending;
      const locks = normalizeWeaponTemplateLocks(sel.templateLocks);
      const tpl = sel.template || {};
      const rollAllCost = weaponTemplateRollCost('all', locks);
      const canRollAll = rollAllCost > 0 && (mats.refine_dust || 0) >= rollAllCost;
      const lockedCount = WEAPON_TEMPLATE_SLOTS.filter((s) => locks[s]).length;
      const ad = WEAPON_ASCEND_DATA[sel.weaponKey] || WEAPON_ASCEND_DATA[STARTER_WEAPON_KEY];
      previewWeapon = { ...sel, appearanceKey: eff.appearanceKey || sel.weaponKey, awakened: !!eff.awakened };

      const tierLabels = ['右鍵技能', '機制強化', '被動', '右鍵強化', '覺醒大招'];
      const tierIcons = [
        '/ui/weapons/' + esc(eff.appearanceKey || sel.weaponKey) + '.png',
        '/ui/icons/skill_up.png', '/ui/icons/stat_atk.png', '/ui/icons/btn_upgrade.png', '/ui/icons/trophy.png',
      ];
      const tiersHtml = asc.tierDescs.map((td, i) => {
        const done = asc.tier >= td.tier;
        const next = !asc.isMax && td.tier === asc.nextTier;
        return '<div class="bsTier ' + (done ? 'done' : next ? 'next' : 'future') + '" title="' + esc(td.title + '：' + td.name + '。' + td.desc) + '">'
          + '<span class="bsNode">' + td.tier + '</span><div class="bsTierBody">'
          + '<span class="bsTierIcon">' + bsImg(tierIcons[i]) + '</span>'
          + '<div class="bsTierInfo"><div class="bsTierTitle"><small>' + BS_NUM[td.tier] + '階</small><b>' + tierLabels[i] + '</b><span>' + esc(td.name) + '</span></div>'
          + '<p>' + esc(td.desc) + '</p></div>'
          + (done ? '<em class="bsTierDone">✓</em>' : next ? '<em class="bsNextTag">下一階</em>' : '<span class="bsTierLock">' + bsLock(true) + '</span>')
          + '</div></div>';
      }).join('');

      const ascendHtml = '<div class="bsPane bsAscend" role="tabpanel">'
        + '<div class="bsSectionHead"><div><i class="bsDiamond"></i>武器進階</div><div class="bsHeadRight">目前 ' + asc.tier + ' / ' + WEAPON_MAX_ASCEND_TIER + ' 階</div></div>'
        + '<div class="bsTiers">' + tiersHtml + '</div>'
        + (asc.isMax
          ? '<div class="bsAdvBox bsAdvMax"><div class="bsAdvTop"><b>已完成五階覺醒</b></div><div>終極大招 [Q]【' + esc(ad.t5.name) + '】與覺醒發光外觀皆已解鎖。</div></div>'
          : '<div class="bsAdvBox">'
            + '<div class="bsAdvTop"><span>下一階</span><b>' + (asc.tier === 0 ? '0' : BS_NUM[asc.tier]) + '階</b><em>→</em><b>' + BS_NUM[asc.nextTier] + '階</b><span class="bsUnlock">解鎖' + tierLabels[asc.nextTier - 1] + '</span></div>'
            + '<div class="bsAdvStats">'
            + '<div><span>成功率</span><b class="bsGreenText">' + Math.round(asc.effectiveRate * 100) + '%</b></div>'
            + '<div title="失敗不降階，扣除 ' + asc.failCost + ' 個領主精魄。目前保底 +' + Math.round(asc.pityBonus * 100) + '%"><span>失敗保底</span><b class="bsGreenText">+10%</b>' + (asc.pity > 0 ? '<small>目前 +' + Math.round(asc.pityBonus * 100) + '%</small>' : '') + '</div>'
            + '<div><span>消耗精魄</span><b class="bsAdvCost">' + bsImg('/ui/items/lord_essence.png') + '×' + asc.cost + '</b></div>'
            + '</div>'
            + ((asc.needsNightmare || !asc.isMax && asc.tier < 4)
              ? (asc.needsNightmare
                ? '<div class="bsGate ' + (asc.nightmareCleared ? 'ok' : 'no') + '">' + (asc.nightmareCleared ? '✓ 已通關噩夢，可進階五階' : '五階需先用此武器通關「噩夢」以上難度') + '</div>'
                : '')
              : '')
            + '<button type="button" class="bsBtn bsGold bsPrimary wpAscBtn" data-wp-ascend="' + esc(sel.id) + '" ' + (canAsc ? '' : 'disabled') + '><b>'
            + (ascendPending ? '進階判定中…' : '進階至' + BS_NUM[asc.nextTier] + '階')
            + '</b><span class="bsCost">' + bsImg('/ui/items/lord_essence.png') + '×' + asc.cost + '</span></button>'
            + '</div>')
        + '</div>';

      const tplCards = WEAPON_TEMPLATE_SLOTS.map((slot) => {
        const entry = tpl[slot] ? findTemplateEntry(slot, tpl[slot].key) : null;
        const rInfo = entry ? WEAPON_TEMPLATE_RARITIES[entry.rarity] : null;
        const locked = !!locks[slot];
        const canLock = locked || (!!entry && lockedCount < 2 && (mats.lock_seal || 0) >= WEAPON_TEMPLATE_LOCK_SEAL_COST);
        const lockTip = locked ? '已鎖定，點擊免費解鎖' : !entry ? '尚未刷取，無法鎖定' : lockedCount >= 2 ? '最多只能鎖定 2 欄' : (mats.lock_seal || 0) < WEAPON_TEMPLATE_LOCK_SEAL_COST ? '鎖定印記不足' : '鎖定此欄（消耗 1 顆鎖定印記）';
        let icon = '', sample = '';
        if (entry && slot === 'pattern') {
          icon = bsImg(bsArt('pattern_icon_' + entry.key));
          sample = '<div class="bsSample bsPatternSample" style="background-image:url(' + bsArt(entry.key) + ')"></div>';
        } else if (entry && slot === 'color') {
          icon = bsImg(bsArt('palette_icon_' + entry.key));
          sample = '<div class="bsSample bsColorSample" style="background:' + esc(entry.rainbow ? entry.css : 'linear-gradient(90deg,' + [entry.secondary, entry.primary, entry.accent, entry.emissive].map((c, i) => c + ' ' + (i * 25) + '% ' + ((i + 1) * 25) + '%').join(',') + ')') + '">'
            + bsImg(bsArt('palette_swatch_' + entry.key), 'bsSwatch') + '</div>';
        } else if (entry && slot === 'effect') {
          const fc = '#' + Number(entry.color || 0x7dd3fc).toString(16).padStart(6, '0');
          icon = bsImg(bsArt('fx_icon_' + entry.key));
          sample = '<div class="bsSample bsFxSample" style="--fx:' + fc + '"><i class="bsFxSprite" style="background-image:url(' + bsArt('fx_' + entry.key) + ')"></i></div>';
        }
        const flash = templateFlash && templateFlash.weaponId === sel.id && (Date.now() - templateFlash.ts < 1800) && templateFlash.slots.includes(slot);
        const delay = flash ? -(Date.now() - templateFlash.ts) : 0;
        return '<div class="bsTplCard' + (locked ? ' locked' : '') + (flash ? ' bsFlash' : '') + (!entry ? ' empty' : '') + '" data-bs-slot="' + slot + '" style="' + bsStyle(rInfo ? rInfo.color : '#475569') + (flash ? ';--flash-delay:' + delay + 'ms' : '') + '">'
          + '<span class="bsTplIcon">' + icon + '</span>'
          + '<div class="bsTplInfo"><span class="bsTplLabel">' + esc(WEAPON_TEMPLATE_SLOT_NAMES[slot]) + '</span>'
          + '<b class="bsTplName">' + esc(entry ? entry.name : '原版外觀') + '</b>'
          + (rInfo ? '<span class="bsTag">' + esc(rInfo.name) + '</span>' : '<span class="bsTag neutral">未刷取</span>') + '</div>'
          + sample
          + '<button type="button" class="bsBtn ' + (locked ? 'bsGold' : 'bsSlate') + ' bsLock" data-wp-tpl-lock="' + esc(sel.id) + '" data-wp-slot="' + slot + '" title="' + lockTip + '" aria-label="' + esc(WEAPON_TEMPLATE_SLOT_NAMES[slot] + '：' + lockTip) + '" aria-pressed="' + locked + '" ' + (canLock ? '' : 'disabled') + '>' + bsLock(locked) + '</button>'
          + (flash ? '<span class="bsBurst" aria-hidden="true">' + Array.from({ length: 8 }, (_, i) => '<i style="--a:' + (i * 45) + 'deg"></i>').join('') + '</span>' : '')
          + '</div>';
      }).join('');

      const helpTip = '<b>外觀模板</b><div>紋路、顏色、特效皆為純外觀，不增加任何數值。刷出後會即時顯示在 3D 手持武器上，其他玩家也看得到。</div><div>最多鎖定 2 欄，每次鎖定消耗 1 顆鎖定印記；解鎖免費。</div>'
        + '<div>五階覺醒需先用該武器通關「噩夢」以上難度。</div>';
      const templateHtml = '<div class="bsPane bsTemplatesPane" role="tabpanel">'
        + '<div class="bsSectionHead"><div><i class="bsDiamond"></i>目前外觀</div><div class="bsHeadRight"><span>3 個欄位</span><button type="button" class="bsHelp" data-tip="' + escAttr(helpTip) + '" aria-label="外觀模板說明">?</button></div></div>'
        + '<div class="bsTemplates">' + tplCards + '</div>'
        + '<div class="bsProb"><div class="bsProbHead"><span>刷新機率</span><span class="bsLockCost">' + bsImg('/ui/items/lock_seal.png') + '鎖定消耗 ×' + WEAPON_TEMPLATE_LOCK_SEAL_COST + '</span></div>'
        + '<div class="bsProbBar">' + WEAPON_TEMPLATE_RARITY_ORDER.map((rk) => {
            const r = WEAPON_TEMPLATE_RARITIES[rk];
            return '<i title="' + esc(r.name + ' ' + +(r.prob * 100).toFixed(1) + '%') + '" style="flex:' + (r.prob * 100) + ' 1 0;background:' + r.color + '"></i>';
          }).join('') + '</div>'
        + '<div class="bsLegend">' + WEAPON_TEMPLATE_RARITY_ORDER.map((rk) => {
            const r = WEAPON_TEMPLATE_RARITIES[rk];
            return '<span style="--c:' + r.color + '"><i></i>' + esc(r.name) + ' <b>' + +(r.prob * 100).toFixed(1) + '%</b></span>';
          }).join('') + '</div></div>'
        + '<button type="button" class="bsBtn bsGreen bsPrimary wpTplRollAll" data-wp-tpl-roll="' + esc(sel.id) + '" data-wp-mode="all" ' + (canRollAll ? '' : 'disabled') + '><span class="bsRefresh">↻</span><b>全部刷新</b><span class="bsCost">' + bsImg('/ui/items/refine_dust.png') + '×' + rollAllCost + '</span></button>'
        + '<div class="bsCaption">' + (lockedCount ? '已鎖定 ' + lockedCount + ' 欄，不會改變' : '已鎖定 0 欄，三欄皆會重新刷新') + '</div>'
        + '</div>';

      const fxActive = ascendFxState && (Date.now() - ascendFxState.ts < 2200);
      const reducedVfx = typeof document !== 'undefined' && document.body && (document.body.classList.contains('vfx-low') || document.body.classList.contains('vfx-off'));
      const fxHtml = fxActive
        ? '<div class="wpAscFx bsAscFx ' + (ascendFxState.success ? 'ok' : 'fail') + (reducedVfx ? ' reduced' : '') + '" role="status" style="--fx-delay:-' + (Date.now() - ascendFxState.ts) + 'ms">'
          + (ascendFxState.success ? '<div class="wpFxBeam"></div><div class="wpFxRing"></div>' : '<div class="wpFxSparks">' + Array.from({ length: 8 }, (_, i) => '<i style="--a:' + (i * 45) + 'deg"></i>').join('') + '</div>')
          + '<img class="bsAscBadge" src="' + bsArt(ascendFxState.success ? 'badge_advance_success_64' : 'badge_advance_fail_64') + '" alt="' + (ascendFxState.success ? '進階成功' : '進階失敗') + '" />'
          + '<div class="wpFxBanner">' + (ascendFxState.success
            ? '<b>進階成功！</b><span>晉升至 ' + ascendFxState.newTier + ' 階' + (ascendFxState.newTier >= WEAPON_MAX_ASCEND_TIER ? '・五階覺醒達成！' : '') + '</span>'
            : '<b>進階失敗</b><span>不降階・僅消耗一半精魄・下次保底 +' + (ascendFxState.newPity * 10) + '%</span>') + '</div>'
          + '</div>'
        : '';

      const canSwitch = filtered.length > 1;
      centerHtml = '<div class="bsStage">'
        + '<div class="bsStageGrid"></div><div class="bsGlow"></div><div class="bsHalo"></div>'
        + (isEq ? '<span class="bsEquipped">✓ 目前裝備中</span>' : '<button type="button" class="bsBtn bsGreen bsEquip" data-pc-equip="' + esc(sel.id) + '">裝備此武器</button>')
        + (wd.tradeable
          ? '<button type="button" class="bsBtn bsSlate bsMarket" data-pc-market="' + esc(sel.weaponKey) + '" title="去玩家市場找這把武器" aria-label="去玩家市場找這把武器">' + bsImg('/ui/icons/market.png') + '</button>'
          : '<button type="button" class="bsBtn bsSlate bsMarket" data-pc-market-browse="1" title="去玩家市場（小木棒不可交易）" aria-label="去玩家市場">' + bsImg('/ui/icons/market.png') + '</button>')
        + '<div class="bsPedestal" aria-hidden="true">' + BS_PEDESTAL_SVG + '</div>'
        + '<div class="bsPreview" title="拖曳旋轉武器"></div>'
        + '<button type="button" class="bsBtn bsSlate bsArrow bsPrev" data-bs-nav="-1" title="上一把武器" aria-label="上一把武器" ' + (canSwitch ? '' : 'disabled') + '>‹</button>'
        + '<button type="button" class="bsBtn bsSlate bsArrow bsNext" data-bs-nav="1" title="下一把武器" aria-label="下一把武器" ' + (canSwitch ? '' : 'disabled') + '>›</button>'
        + '<span class="bsDrag">↔ 拖曳旋轉</span>'
        + '</div>'
        + '<div class="bsDetails">'
        + '<div class="bsNameRow"><h2>' + esc(wd.name) + '</h2><span class="bsTag">' + esc(rDef.name) + '</span><span class="bsTag neutral">' + esc(wd.categoryName) + '</span></div>'
        + '<div class="bsRank"><div>' + asc.tier + '階 ' + bsStars(asc.tier) + '</div>'
        + (sel.transmogKey && WEAPON_DEFS[sel.transmogKey]
          ? '<span class="bsTransmog">舊幻化：' + esc(WEAPON_DEFS[sel.transmogKey].name) + ' <button type="button" data-wp-transmog-clear="' + esc(sel.id) + '">還原</button></span>'
          : '<span class="bsRace">' + esc(wd.raceName || '') + (wd.race === 'starter' ? '武器' : '武器') + '</span>')
        + '</div>'
        + '<div class="bsExpHead"><b>Lv.' + lv + ' <small>/ ' + WEAPON_MAX_LEVEL + '</small></b><span>' + (isMaxLv ? '已達最高等級' : (sel.exp || 0) + ' / ' + nextExp + ' EXP') + '</span>'
        + (!isMaxLv ? '<button type="button" class="bsBtn bsSlate bsUpgrade" data-wp-upgrade="' + esc(sel.id) + '" ' + (canUp ? '' : 'disabled') + ' title="使用生命樹露升級武器，提升招式流暢度與效果">升級 ' + bsImg('/ui/items/tree_dew.png') + '×' + upCost + '</button>' : '')
        + '</div><div class="bsExp"><i style="width:' + expPct + '%"></i></div>'
        + '<div class="bsStats">'
        + '<div class="bsStat"><span>' + bsImg('/ui/icons/stat_cd.png') + '冷卻</span><b class="bsGreenText">' + eff.cd + '<small>s</small></b></div>'
        + '<div class="bsStat"><span>' + bsImg('/ui/icons/stat_rng.png') + '射程</span><b>' + eff.range + '</b></div>'
        + '<div class="bsStat"><span>' + bsImg('/ui/icons/stat_atk.png') + '倍率</span><b class="bsGreenText">×' + eff.skillMult + '</b></div>'
        + '<div class="bsStat" data-tip="' + escAttr('<b>當局 Lv.4・' + esc(ad.lv4.name) + '</b><div>' + esc(ad.lv4.desc) + '</div>') + '" tabindex="0"><span>' + bsImg('/ui/icons/stat_star.png') + '當局</span><b>Lv.4</b></div>'
        + '</div></div>';

      rightHtml = '<div class="bsSubTabs wpSubTabs" role="tablist">'
        + '<button type="button" role="tab" aria-selected="' + (detailSubTab === 'ascend') + '" class="bsBtn bsSubTab wpSubTab' + (detailSubTab === 'ascend' ? ' active bsGold' : ' bsSlate') + '" data-wp-subtab="ascend">' + bsImg('/ui/icons/hammer.png') + '進階</button>'
        + '<button type="button" role="tab" aria-selected="' + (detailSubTab === 'template') + '" class="bsBtn bsSubTab wpSubTab' + (detailSubTab === 'template' ? ' active bsGold' : ' bsSlate') + '" data-wp-subtab="template">' + bsImg('/ui/items/refine_dust.png') + '外觀模板</button>'
        + '</div>' + (detailSubTab === 'template' ? templateHtml : ascendHtml) + fxHtml;
    }
    return '<div class="bsLayout">'
      + '<section class="bsPanel bsLeft"><div class="bsPanelTitle"><h2><i class="bsDiamond"></i>我的武器</h2><span>' + (towerFilter === 'all' ? cores.length : filtered.length) + ' 把</span></div>'
      + newFilterHtml + '<div class="bsList">' + newListHtml + '</div></section>'
      + '<section class="bsPanel bsCenter" style="' + bsStyle(sel ? (WEAPON_RARITIES[sel.rarity] || WEAPON_RARITIES.common).color : '#94a3b8') + '">' + centerHtml + '</section>'
      + '<section class="bsPanel bsRight">' + rightHtml + '</section>'
      + '</div>';
  }

  function render(force = false) {
    if (!isOpen || !bodyEl) return;
    const st = getState();
    renderMatBar(st);
    if (activeTab === 'identify') {
      weaponPreview.dispose();
      // 演出進行中若收到背景資料同步，不重建畫面以免打斷動畫
      if (!force && phase !== 'idle' && bodyEl.querySelector('.gaRoot')) {
        updateLiveBits(st);
        return;
      }
      hideTip();
      bodyEl.innerHTML = renderIdentifyTab(st);
      startFx();
      if (fx && phase !== 'idle') fx.mode = 'result';
    } else if (activeTab === 'dismantle') {
      stopFx();
      weaponPreview.dispose();
      const oldGrid = bodyEl.querySelector('.wdGrid');
      const scroll = oldGrid ? oldGrid.scrollTop : 0;
      const focused = bodyEl.contains(document.activeElement) ? document.activeElement : null;
      const focusKey = focused && focused.dataset.wdCard !== undefined ? ['data-wd-card', focused.dataset.wdCard]
        : focused && focused.dataset.wdFav !== undefined ? ['data-wd-fav', focused.dataset.wdFav] : null;
      hideTip();
      bodyEl.innerHTML = dismantleUI.html();
      const grid = bodyEl.querySelector('.wdGrid');
      if (grid) grid.scrollTop = scroll;
      if (focusKey) {
        const el = [...bodyEl.querySelectorAll('[' + focusKey[0] + ']')].find((x) => x.getAttribute(focusKey[0]) === focusKey[1]);
        if (el && !el.disabled) el.focus({ preventScroll: true });
      }
    } else {
      stopFx();
      const oldList = bodyEl.querySelector('.bsList');
      const scroll = oldList ? oldList.scrollTop : 0;
      hideTip();
      bodyEl.innerHTML = renderStarUpTab(st);
      const newList = bodyEl.querySelector('.bsList');
      if (newList) {
        newList.scrollTop = scroll;
        const chosen = newList.querySelector('.bsCard.selected');
        if (chosen && revealSelected) {
          const a = chosen.getBoundingClientRect(), b = newList.getBoundingClientRect();
          if (a.top < b.top) newList.scrollTop -= b.top - a.top;
          else if (a.bottom > b.bottom) newList.scrollTop += a.bottom - b.bottom;
          revealSelected = false;
        }
      }
      const host = bodyEl.querySelector('.bsPreview');
      if (host && previewWeapon) weaponPreview.mount(host, previewWeapon);
      else weaponPreview.dispose();
    }
  }

  function updateLiveBits(st) {
    bodyEl.querySelectorAll('[data-ga-pick]').forEach((b) => {
      const n = magicCount(st, b.dataset.gaPick);
      const c = b.querySelector('.gaCorePickCnt');
      if (c) c.textContent = '×' + n;
      b.classList.toggle('has', n > 0);
      b.classList.toggle('empty', n <= 0);
    });
  }

  function onError(reason) {
    if (phase === 'waiting') { clearTimers(); phase = 'idle'; draw = null; }
    setBanner(esc(reason || '操作失敗'), true);
    if (isOpen) render(true);
  }

  function onMutationSuccess(msg) {
    selectedFodderIds = [];
    ascendPending = false;
    setBanner(esc(msg), false);
    if (isOpen) render();
  }

  function onAscendResult(res) {
    ascendPending = false;
    if (!res) return;
    ascendFxState = {
      success: !!res.success,
      prevTier: res.prevTier || 0,
      newTier: res.newTier || 0,
      newPity: res.newPity || 0,
      ts: Date.now(),
    };
    sfx(res.success ? 'levelup' : 'error');
    setBanner(
      res.success
        ? ('✨ 進階成功！武器晉升至 ' + res.newTier + ' 階！')
        : ('💥 進階失敗（不降階，扣除 ' + (res.cost?.lord_essence || 0) + ' 精魄，下次保底 +' + ((res.newPity || 0) * 10) + '%）'),
      !res.success
    );
    if (isOpen) render(true);
    later(() => {
      if (ascendFxState && Date.now() - ascendFxState.ts >= 2100) {
        ascendFxState = null;
        if (isOpen) render();
      }
    }, 2200);
  }

  if (closeBtn) closeBtn.addEventListener('click', () => { playClick?.(); close(); });
  if (matBarEl) {
    matBarEl.addEventListener('mouseover', (e) => {
      const it = e.target.closest('[data-tip]');
      if (it && (activeTab === 'starup' || activeTab === 'dismantle')) showTip(it);
    });
    matBarEl.addEventListener('mouseout', (e) => {
      const it = e.target.closest('[data-tip]');
      if (it && !it.contains(e.relatedTarget)) hideTip();
    });
    matBarEl.addEventListener('focusin', (e) => {
      const it = e.target.closest('[data-tip]');
      if (it && (activeTab === 'starup' || activeTab === 'dismantle')) showTip(it);
    });
    matBarEl.addEventListener('focusout', () => hideTip());
  }
  if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
  document.querySelectorAll('#plantCoreModal .pcTab').forEach((b) => {
    b.addEventListener('click', () => { playClick?.(); setBanner(''); if (b.dataset.pctab !== 'identify') resetGacha(); setTab(b.dataset.pctab); });
  });

  if (bodyEl) {
    bodyEl.addEventListener('change', (e) => {
      if (e.target && e.target.id === 'gaSkipChk') {
        skipAnim = !!e.target.checked;
        try { localStorage.setItem(SKIP_KEY, skipAnim ? '1' : '0'); } catch (err) { /* ignore */ }
        playClick?.();
        const lab = e.target.closest('.gaSkip');
        if (lab) lab.classList.toggle('on', skipAnim);
      }
    });
    bodyEl.addEventListener('mouseover', (e) => {
      const it = e.target.closest('[data-tip]');
      if (it) showTip(it);
    });
    bodyEl.addEventListener('mouseout', (e) => {
      const it = e.target.closest('[data-tip]');
      if (it && !it.contains(e.relatedTarget)) hideTip();
    });
    bodyEl.addEventListener('focusin', (e) => { const it = e.target.closest('[data-tip]'); if (it) showTip(it); });
    bodyEl.addEventListener('focusout', () => hideTip());

    bodyEl.addEventListener('click', (e) => {
      const ga = e.target.closest('[data-ga-pick],[data-ga-draw],[data-ga-market],[data-ga-flip],[data-ga-flipall],[data-ga-again],[data-ga-back]');
      if (ga) {
        if (ga.dataset.gaPick) {
          if (phase === 'waiting' || phase === 'charge' || phase === 'burst' || phase === 'fake' || phase === 'crack') return;
          playClick?.();
          selectedMagic = ga.dataset.gaPick;
          phase = 'idle'; draw = null;
          setBanner('');
          render(true);
          return;
        }
        if (ga.dataset.gaDraw) { playClick?.(); requestDraw(Number(ga.dataset.gaDraw) || 1); return; }
        if (ga.dataset.gaAgain) {
          playClick?.();
          const cnt = Number(ga.dataset.gaAgain) || 1;
          if (draw && draw.coreKey) selectedMagic = draw.coreKey;
          phase = 'idle';
          requestDraw(cnt);
          return;
        }
        if (ga.dataset.gaBack) { playClick?.(); backToAltar(); return; }
        if (ga.dataset.gaFlip !== undefined) { flipOne(Number(ga.dataset.gaFlip)); return; }
        if (ga.dataset.gaFlipall) { playClick?.(); flipAll(); return; }
        if (ga.dataset.gaMarket) {
          playClick?.();
          const k = ga.dataset.gaMarket;
          const def = MAGIC_CORES[k];
          close();
          if (typeof openMarket === 'function' && def) openMarket('browse', { kind: 'magic_core', cat: 'magic_core', search: def.name });
          return;
        }
      }
      const btn = e.target.closest('button, [data-pc-sel]');
      if (!btn) return;
      if (btn.dataset.pcGotab) {
        playClick?.();
        setTab(btn.dataset.pcGotab);
        return;
      }
      if (btn.dataset.pcFilter) {
        playClick?.();
        towerFilter = btn.dataset.pcFilter;
        selectedFodderIds = [];
        render();
        return;
      }
      if (btn.dataset.pcEquip) {
        playClick?.();
        send({ type: 'plant_core_equip', coreId: btn.dataset.pcEquip });
        return;
      }
      if (btn.dataset.pcGotoWeapon) {
        playClick?.();
        selectedCoreId = btn.dataset.pcGotoWeapon;
        resetGacha();
        setTab('starup');
        return;
      }
      if (btn.dataset.wpUpgrade) {
        playClick?.();
        send({ type: 'weapon_upgrade', coreId: btn.dataset.wpUpgrade });
        return;
      }
      if (btn.dataset.wpEnhance) {
        playClick?.();
        send({ type: 'weapon_enhance', coreId: btn.dataset.wpEnhance });
        return;
      }
      if (btn.dataset.wpSubtab) {
        playClick?.();
        detailSubTab = btn.dataset.wpSubtab === 'template' ? 'template' : 'ascend';
        render();
        return;
      }
      if (btn.dataset.wpAscend) {
        if (ascendPending) return;
        playClick?.();
        ascendPending = true;
        render();
        send({ type: 'weapon_ascend', coreId: btn.dataset.wpAscend });
        return;
      }
      if (btn.dataset.wpTplRoll) {
        playClick?.();
        send({ type: 'weapon_template_roll', coreId: btn.dataset.wpTplRoll, mode: 'all' });
        return;
      }
      if (btn.dataset.bsNav) {
        const items = Array.from(bodyEl.querySelectorAll('.bsList [data-pc-sel]'));
        if (!items.length) return;
        playClick?.();
        const i = items.findIndex((el) => el.dataset.pcSel === selectedCoreId);
        const dir = Number(btn.dataset.bsNav) < 0 ? -1 : 1;
        selectedCoreId = items[(i + dir + items.length) % items.length].dataset.pcSel;
        selectedFodderIds = [];
        revealSelected = true;
        render();
        return;
      }
      if (btn.dataset.pcMarketBrowse) {
        playClick?.();
        close();
        if (typeof openMarket === 'function') openMarket('browse', { kind: 'plant_core', cat: 'plant_core', search: '' });
        return;
      }
      if (btn.classList.contains('bsHelp')) {
        showTip(btn);
        return;
      }
      if (btn.dataset.wpTplLock) {
        playClick?.();
        send({ type: 'weapon_template_lock', coreId: btn.dataset.wpTplLock, slot: btn.dataset.wpSlot });
        return;
      }
      if (btn.dataset.wpTransmogClear) {
        playClick?.();
        send({ type: 'weapon_transmog', coreId: btn.dataset.wpTransmogClear, targetWeaponKey: '' });
        return;
      }
      if (btn.dataset.wpAwaken) {
        playClick?.();
        send({ type: 'weapon_awaken', coreId: btn.dataset.wpAwaken });
        return;
      }
      if (btn.dataset.wpTransmog) {
        playClick?.();
        const selEl = bodyEl.querySelector('#wpTransmogSel');
        const targetWeaponKey = selEl ? selEl.value : '';
        send({ type: 'weapon_transmog', coreId: btn.dataset.wpTransmog, targetWeaponKey });
        return;
      }
      if (btn.dataset.pcMarket) {
        playClick?.();
        const wk = btn.dataset.pcMarket;
        const wd = WEAPON_DEFS[wk];
        close();
        if (typeof openMarket === 'function') {
          openMarket('browse', { kind: 'plant_core', cat: 'plant_core', search: wd ? wd.name : '' });
        }
        return;
      }
      if (btn.dataset.pcSel) {
        playClick?.();
        selectedCoreId = btn.dataset.pcSel;
        selectedFodderIds = [];
        lockTraitIdx = -1;
        render();
      }
    });
  }

  function onTemplateRoll(msg) {
    const rolled = (msg && Array.isArray(msg.rolledSlots)) ? msg.rolledSlots : [];
    const high = rolled.filter((x) => x && (x.rarity === 'mythic' || x.rarity === 'hidden'));
    if (high.length && msg.core) {
      const flash = { weaponId: msg.core.id, slots: high.map((x) => x.slot), ts: Date.now() };
      templateFlash = flash;
      setTimeout(() => {
        if (templateFlash !== flash) return;
        templateFlash = null;
        if (bodyEl) bodyEl.querySelectorAll('.bsTplCard.bsFlash').forEach((el) => {
          el.classList.remove('bsFlash');
          el.querySelector('.bsBurst')?.remove();
        });
      }, 1800);
    } else templateFlash = null;
    onMutationSuccess(high.length ? '✨ 刷出稀有外觀：' + high.map((x) => WEAPON_TEMPLATE_RARITIES[x.rarity].name).join('、') + '！' : '🎨 外觀模板刷取完成！');
  }

  window.addEventListener('pagehide', () => weaponPreview.dispose());
  if (bodyEl) bodyEl.addEventListener('keydown', (e) => {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.bsCard[data-pc-sel]')) {
      e.preventDefault();
      e.target.click();
    }
  });
  // 其他流程直接隱藏視窗時也釋放預覽
  if (modal && typeof MutationObserver !== 'undefined') {
    new MutationObserver(() => {
      if (modal.classList.contains('hidden')) weaponPreview.dispose();
    }).observe(modal, { attributes: true, attributeFilter: ['class'] });
  }

  return {
    open,
    close,
    render,
    onDismantleMessage: (m) => dismantleUI.onMessage(m),
    onTemplateRoll,
    debugPreview: () => weaponPreview.debug(),
    isOpen: () => isOpen,
    onIdentifyResult,
    onError,
    onMutationSuccess,
    onAscendResult,
  };
}
