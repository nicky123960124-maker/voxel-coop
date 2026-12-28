// 前端模組：鐵匠鋪（雙分頁：植核升星 ｜ 魔核開獎區）
// 20261229g：整個鐵匠鋪換裝深藍灰石板像素框；魔核開獎區重做為「中央鑑定祭壇＋假紫破格翻金＋5 連翻牌」
import audio from '/audio.js';
import {
  TOWER_CATEGORIES, TOWER_SHORT_NAMES, ALL_TOWER_TYPES,
  CORE_MATERIALS,
  MAGIC_CORES, MAGIC_CORE_KEYS, MAGIC_CORE_PITY_MAX,
  BOSS_COSMETICS,
  PLANT_CORE_DEFS, PLANT_CORE_RARITIES, PLANT_CORE_MAX_STARS,
  plantCoreStarCost, plantCoreEffectivePower, evaluatePlantCoreBonuses,
  normalizeTowerPlantCores,
} from '/shared/plant-cores.js';

function esc(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function escAttr(str) {
  return String(str == null ? '' : str).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}

function corePxImgHtml(towerType, rarity, size = 36) {
  const rDef = PLANT_CORE_RARITIES[rarity] || PLANT_CORE_RARITIES.rare;
  const rk = rDef.key || 'rare';
  const tk = PLANT_CORE_DEFS[towerType] ? towerType : 'mg';
  return '<span class="corePxWrap rar-' + esc(rk) + '" style="--rc:' + rDef.color + ';--csz:' + size + 'px"><img class="corePxIcon" src="/ui/cores/' + esc(tk) + '.png" alt="" /></span>';
}

function starIcons(stars) {
  const s = Math.max(1, Math.min(PLANT_CORE_MAX_STARS, Math.round(Number(stars) || 1)));
  return '★'.repeat(s) + '☆'.repeat(PLANT_CORE_MAX_STARS - s);
}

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

  function setTab(tab) {
    activeTab = (tab === 'identify') ? 'identify' : 'starup';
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

  function open(initialTab = 'starup') {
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
    isOpen = false;
    resetGacha();
    hideTip();
    if (modal) modal.classList.add('hidden');
  }

  function renderMatBar(st) {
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
      return {
        rk, color: rDef.color, rarName: rDef.name, kind: '植核',
        img: corePxImgHtml(c.towerType, c.rarity, 84),
        smallImg: corePxImgHtml(c.towerType, c.rarity, 44),
        name: c.name, stars: c.stars || 1,
        sub: (TOWER_SHORT_NAMES[c.towerType] || c.towerType) + '・基礎倍率 ×' + c.basePower,
        traits: (c.traits || []).map((t) => t.desc),
        coreId: c.id, towerType: c.towerType,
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
      + (info.coreId ? '<button type="button" class="pcBtnSec" data-pc-jump-socket="' + esc(info.coreId) + '" data-pc-jump-tower="' + esc(info.towerType) + '">' + pxIco('/ui/icons/plant_core.png') + '嵌入該塔星盤</button>' : '')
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
    const towers = def.towers || [];
    const each = 0.62 / Math.max(1, towers.length);
    const cosm = BOSS_COSMETICS[def.cosmetic] || {};
    const mats = [
      ['tree_dew', '生命樹露為主的材料包', 0.30 * 0.42, '生命樹露 ×2~4 ＋ 精煉微塵 ×1'],
      ['refine_dust', '精煉微塵為主的材料包', 0.30 * 0.34, '精煉微塵 ×2~3 ＋ 生命樹露 ×1'],
      ['lord_essence', '含領主精魄的材料包', 0.30 * 0.16, '領主精魄 ×1 ＋ 生命樹露 ×2'],
      ['lock_seal', '含鎖定印記的材料包', 0.30 * 0.08, '鎖定印記 ×1 ＋ 精煉微塵 ×1'],
    ];
    const pityNote = '第 ' + MAGIC_CORE_PITY_MAX + ' 抽保底時必出此池史詩以上植核';
    return '<aside class="gaPool">'
      + '<div class="gaPoolHead"><img class="pcPxIco" src="/ui/items/' + esc(def.key) + '.png" alt="" /><div><b>' + esc(def.name) + '・獎池</b><span>' + esc(def.raceName) + '生態專屬・滑鼠移到圖示看機率</span></div></div>'
      + '<div class="gaPoolGroup"><div class="gaPoolLabel"><span>可開出植核</span><b>62%</b></div><div class="gaPoolGrid">'
      + towers.map((t) => {
        const td = PLANT_CORE_DEFS[t] || {};
        const tip = '<b>' + esc(td.name || t) + '</b><span>' + esc(TOWER_SHORT_NAMES[t] || t) + '專屬植核・' + esc(def.name) + '獎池</span><span>出現機率 ' + pct(each) + '（植核總計 62% ÷ ' + towers.length + ' 座塔）</span><span>稀有度：' + rarLine + '</span><span class="tipPity">' + pityNote + '</span>';
        return '<div class="gaPoolItem" tabindex="0" data-tip="' + escAttr(tip) + '">' + corePxImgHtml(t, 'rare', 46) + '<span class="gaPoolName">' + esc(TOWER_SHORT_NAMES[t] || t) + '</span><span class="gaPoolPct">' + pct(each) + '</span></div>';
      }).join('')
      + '</div></div>'
      + '<div class="gaPoolGroup"><div class="gaPoolLabel"><span>專屬 Boss 塔飾品</span><b>8%</b></div><div class="gaPoolGrid">'
      + '<div class="gaPoolItem wide" tabindex="0" data-tip="' + escAttr('<b>' + esc(cosm.name || '') + '</b><span>' + esc(def.raceName) + ' Boss 專屬 3D 塔飾品（純外觀）</span><span>出現機率 8%</span><span>重複獲得時轉贈 +1 領主精魄</span>') + '"><span class="gaItemFrame" style="--rc:' + (cosm.color || '#fbbf24') + '"><img src="/ui/items/' + esc(def.cosmetic) + '.png" alt="" /></span><span class="gaPoolTxt"><span class="gaPoolName">' + esc(cosm.name || '') + '</span><span class="gaPoolPct" style="color:' + (cosm.color || '#fbbf24') + '">' + esc((PLANT_CORE_RARITIES[cosm.rarity] || {}).name || '') + '・8%</span></span></div>'
      + '</div></div>'
      + '<div class="gaPoolGroup"><div class="gaPoolLabel"><span>核心材料</span><b>30%</b></div><div class="gaPoolGrid mats">'
      + mats.map(([mk, label, p, pack]) => '<div class="gaPoolItem" tabindex="0" data-tip="' + escAttr('<b>' + esc(label) + '</b><span>內容：' + esc(pack) + '</span><span>出現機率 ' + pct(p) + '（材料包總計 30%）</span><span>' + esc((CORE_MATERIALS[mk] || {}).desc || '') + '</span>') + '">' + matIco(mk, 'pool') + '<span class="gaPoolName">' + esc(CORE_MATERIALS[mk].name) + '</span><span class="gaPoolPct">' + pct(p) + '</span></div>').join('')
      + '</div></div>'
      + '<div class="gaPoolFoot">100% 必出植核、Boss 塔飾品或核心材料，絕無垃圾產出。</div>'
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
    const eqId = st.equippedPlantCoreId || '';
    const tpc = normalizeTowerPlantCores(st.towerPlantCores, cores, eqId);
    const socketedIds = new Set(Object.values(tpc));
    const loadout = Array.isArray(st.towerLoadout) ? st.towerLoadout : [];
    const mats = st.materials || {};
    const disc = Math.max(0, Math.min(0.5, Number(st.smithDiscount) || 0));
    const dustCost = Math.max(1, Math.round(2 * (1 - disc)));

    const towerCounts = {};
    for (const c of cores) towerCounts[c.towerType] = (towerCounts[c.towerType] || 0) + 1;
    const ownedTowers = ALL_TOWER_TYPES.filter((t) => (towerCounts[t] || 0) > 0);
    if (towerFilter !== 'all' && !(towerCounts[towerFilter] > 0)) towerFilter = 'all';

    const filterPills = '<div class="pcFilterRow">'
      + '<button type="button" class="pcFilterPill ' + (towerFilter === 'all' ? 'active' : '') + '" data-pc-filter="all">全部 (' + cores.length + ')</button>'
      + ownedTowers.map((tk) => '<button type="button" class="pcFilterPill ' + (towerFilter === tk ? 'active' : '') + '" data-pc-filter="' + tk + '"><img class="pcPxIco sm" src="/ui/cores/' + esc(tk) + '.png" alt="" />' + esc(TOWER_SHORT_NAMES[tk] || tk) + ' (' + towerCounts[tk] + ')</button>').join('')
      + '</div>';

    const visibleCores = towerFilter === 'all' ? cores : cores.filter((c) => c.towerType === towerFilter);
    if (!visibleCores.length) {
      return '<div class="pcEmpty">' + pxIco('/ui/icons/plant_core.png', 'big') + '<br>尚未擁有任何防禦塔植核！<br>'
        + '請切到「<b>魔核開獎區</b>」開啟刷關取得的種族魔核，或前往「<b>玩家市場</b>」向其他玩家收購同名植核。'
        + '<div style="margin-top:12px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap">'
        + '<button type="button" class="pcBtnPri" data-pc-gotab="identify">' + pxIco('/ui/icons/core.png') + '前往魔核開獎區</button>'
        + '<button type="button" class="pcBtnSec" data-pc-market="all">' + pxIco('/ui/icons/market.png') + '逛逛玩家市場</button>'
        + '</div></div>';
    }

    if (!visibleCores.some((c) => c.id === selectedCoreId)) {
      const preferred = visibleCores.find((c) => c.id === eqId) || visibleCores.find((c) => socketedIds.has(c.id)) || visibleCores[0];
      selectedCoreId = preferred ? preferred.id : '';
      selectedFodderIds = [];
      lockTraitIdx = -1;
    }

    const sel = visibleCores.find((c) => c.id === selectedCoreId) || visibleCores[0];
    const selStars = Math.max(1, Math.min(PLANT_CORE_MAX_STARS, Math.round(Number(sel.stars) || 1)));
    const needDups = plantCoreStarCost(selStars);

    const eligibleFodders = cores.filter((c) => c.id !== sel.id && c.towerType === sel.towerType && c.id !== eqId && !socketedIds.has(c.id));
    selectedFodderIds = selectedFodderIds.filter((fid) => eligibleFodders.some((f) => f.id === fid));
    if (needDups > 0 && selectedFodderIds.length === 0 && eligibleFodders.length >= needDups) {
      const sorted = [...eligibleFodders].sort((a, b) => ((a.stars || 1) - (b.stars || 1)) || ((RAR_RANK[a.rarity] || 1) - (RAR_RANK[b.rarity] || 1)));
      selectedFodderIds = sorted.slice(0, needDups).map((f) => f.id);
    }

    const listHtml = visibleCores.map((c) => {
      const rDef = PLANT_CORE_RARITIES[c.rarity] || PLANT_CORE_RARITIES.rare;
      const isAce = c.id === eqId;
      const isSock = socketedIds.has(c.id);
      const isSel = c.id === sel.id;
      const tName = TOWER_SHORT_NAMES[c.towerType] || c.towerType;
      return '<div class="pcBagCard ' + (isSel ? 'selected' : '') + ' ' + (isAce ? 'equipped' : '') + '" data-pc-sel="' + esc(c.id) + '" style="--rc:' + rDef.color + '">'
        + '<div class="pcBagTop"><span class="pcBagRar" style="color:' + rDef.color + '">' + esc(rDef.name) + '</span><span class="pcBagStars">' + starIcons(c.stars || 1) + '</span></div>'
        + '<div class="pcBagBodyRow">' + corePxImgHtml(c.towerType, c.rarity, 36)
        + '<div class="pcBagInfoCol"><div class="pcBagName">' + esc(c.name) + '</div><div class="pcBagSub">' + esc(tName) + ' · 倍率 ×' + plantCoreEffectivePower(c) + '</div></div></div>'
        + '<div class="pcBagTags">'
        + (isAce ? '<span class="pcEqTag">' + pxIco('/ui/items/lord_essence.png', 'xs') + '出戰王牌</span>' : '')
        + (isSock ? '<span class="pcSockTag">' + pxIco('/ui/icons/plant_core.png', 'xs') + '已嵌星盤</span>' : '')
        + '</div></div>';
    }).join('');

    const rDef = PLANT_CORE_RARITIES[sel.rarity] || PLANT_CORE_RARITIES.rare;
    const tDef = PLANT_CORE_DEFS[sel.towerType] || {};
    const tName = TOWER_SHORT_NAMES[sel.towerType] || sel.towerType;
    const isAce = sel.id === eqId;
    const isSock = tpc[sel.towerType] === sel.id;
    const evalB = evaluatePlantCoreBonuses(sel, loadout);

    const fodderPickerHtml = selStars >= PLANT_CORE_MAX_STARS
      ? '<div class="pcStarMaxNote">' + pxIco('/ui/icons/stat_star.png') + '已達最高 ★5 滿星！王牌改寫機制強度 +35% 且 3D 王牌冠散發柔光。</div>'
      : '<div class="pcStarReqRow"><span>升星至 <b>★' + (selStars + 1) + '</b> 需消耗 <b>' + needDups + '</b> 顆未嵌入的「' + esc(tName) + '」重複植核（可選：' + eligibleFodders.length + ' 顆）</span></div>'
        + (eligibleFodders.length
          ? '<div class="pcFodderList">' + eligibleFodders.map((f) => {
            const fRar = PLANT_CORE_RARITIES[f.rarity] || PLANT_CORE_RARITIES.rare;
            const picked = selectedFodderIds.includes(f.id);
            return '<button type="button" class="pcFodderChip ' + (picked ? 'picked' : '') + '" data-pc-fodder="' + esc(f.id) + '" style="--rc:' + fRar.color + '"><span class="pcChk">' + (picked ? '✓' : '') + '</span>' + corePxImgHtml(f.towerType, f.rarity, 22) + esc(fRar.name) + ' ★' + (f.stars || 1) + ' (×' + f.basePower + ')</button>';
          }).join('') + '</div>'
          : '<div class="pcFodderEmpty">目前沒有多餘的未嵌入「' + esc(tName) + '」重複植核，可開魔核或至玩家市場收購。</div>')
        + '<div class="pcStarActions">'
        + '<button type="button" class="pcBtnPri" data-pc-starup="' + esc(sel.id) + '" ' + (selectedFodderIds.length !== needDups ? 'disabled' : '') + '>' + pxIco('/ui/icons/stat_star.png') + '消耗 ' + needDups + ' 顆同名植核升至 ★' + (selStars + 1) + '</button>'
        + '<button type="button" class="pcBtnMarket" data-pc-market="' + esc(sel.towerType) + '">' + pxIco('/ui/icons/market.png') + '去玩家市場找同名植核</button>'
        + '</div>';

    const traitsHtml = (sel.traits || []).map((tr, idx) => {
      const active = evalB.activeTraitIds.includes(tr.id);
      const locked = lockTraitIdx === idx;
      return '<div class="pcTraitRow ' + (active ? 'active' : 'inactive') + '">'
        + '<span><i class="pcTraitDot ' + (active ? 'on' : '') + '"></i>' + esc(tr.desc) + '</span>'
        + '<button type="button" class="pcLockBtn ' + (locked ? 'locked' : '') + '" data-pc-lock="' + idx + '" title="洗鍊時消耗 1 個鎖定印記保留此詞條">' + matIco('lock_seal', 'xs') + (locked ? '已鎖定' : '鎖定') + '</button>'
        + '</div>';
    }).join('');

    const canReroll = (mats.refine_dust || 0) >= dustCost && (lockTraitIdx < 0 || (mats.lock_seal || 0) >= 1);

    return filterPills
      + '<div class="pcManageSplit">'
      + '<div class="pcBagGrid">' + listHtml + '</div>'
      + '<div class="pcDetailPanel" style="--rc:' + rDef.color + '">'
      + '<div class="pcDetHead"><div class="pcDetHeadLeft">' + corePxImgHtml(sel.towerType, sel.rarity, 48)
      + '<div><div class="pcDetName">' + esc(sel.name) + ' <span class="pcDetStars">' + starIcons(selStars) + '</span></div>'
      + '<div class="pcDetSub">' + esc(tName) + ' · <span style="color:' + rDef.color + '">' + esc(rDef.name) + '</span> · 綜合倍率 <b>×' + plantCoreEffectivePower(sel) + '</b></div></div></div>'
      + '<div class="pcDetBtns">'
      + '<button type="button" class="pcBtnSec" data-pc-jump-socket="' + esc(sel.id) + '" data-pc-jump-tower="' + esc(sel.towerType) + '">' + pxIco('/ui/icons/plant_core.png') + (isSock ? '查看該塔星盤' : '嵌入該塔星盤') + '</button>'
      + '<button type="button" class="pcBtnPri" data-pc-ace="' + esc(sel.id) + '" ' + (isAce ? 'disabled' : '') + '>' + pxIco('/ui/items/lord_essence.png') + (isAce ? '目前出戰王牌' : '指定為本場王牌塔') + '</button>'
      + '</div></div>'
      + '<div class="pcDetMech"><div class="pcMechTitle">' + pxIco('/ui/icons/core.png') + esc(tDef.mechanicTitle || '改寫機制') + (selStars >= 5 ? ' <span class="pcStar5Tag">★5 王牌機制倍率 +35%</span>' : '') + '</div>'
      + '<div class="pcMechDesc">' + esc(tDef.summary || tDef.mechanicDesc || '裝配於對應防禦塔後啟動此植核的專屬戰鬥改寫機制。') + '</div></div>'
      + '<div class="pcStarBox"><div class="pcSecLabel">' + pxIco('/ui/icons/stat_star.png') + '植核升星（純吃同塔重複植核）</div>'
      + '<div class="pcMilestones"><span class="pcMs ' + (selStars >= 1 ? 'done' : '') + '">★1 嵌核長出外圈專屬分枝</span><span class="pcMs ' + (selStars >= 3 ? 'done' : '') + '">★3 解鎖最外圍終極大節點</span><span class="pcMs ' + (selStars >= 5 ? 'done' : '') + '">★5 王牌機制倍率 +35%</span></div>'
      + fodderPickerHtml + '</div>'
      + '<div class="pcDetSection"><div class="pcSecLabel">' + matIco('refine_dust') + '副詞條重洗（依你目前 3 塔配裝即時判定 3 塔連動）</div>'
      + traitsHtml
      + '<div class="pcRerollRow"><button type="button" class="pcBtnSec" data-pc-reroll="' + esc(sel.id) + '" ' + (canReroll ? '' : 'disabled') + '>'
      + matIco('refine_dust') + '重洗副詞條（' + matIco('refine_dust', 'xs') + '×' + dustCost + (lockTraitIdx >= 0 ? ' ＋ ' + matIco('lock_seal', 'xs') + '×1' : '') + '）</button>'
      + '<button type="button" class="pcBtnSec" data-pc-market="' + esc(sel.towerType) + '">' + pxIco('/ui/icons/market.png') + '市場找同名植核</button>'
      + '</div></div></div></div>';
  }

  function render(force = false) {
    if (!isOpen || !bodyEl) return;
    const st = getState();
    renderMatBar(st);
    if (activeTab === 'identify') {
      // 演出進行中若收到背景資料同步，不重建畫面以免打斷動畫
      if (!force && phase !== 'idle' && bodyEl.querySelector('.gaRoot')) {
        updateLiveBits(st);
        return;
      }
      hideTip();
      bodyEl.innerHTML = renderIdentifyTab(st);
      startFx();
      if (fx && phase !== 'idle') fx.mode = 'result';
    } else {
      stopFx();
      bodyEl.innerHTML = renderStarUpTab(st);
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
    setBanner(esc(msg), false);
    if (isOpen) render();
  }

  if (closeBtn) closeBtn.addEventListener('click', () => { playClick?.(); close(); });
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
      if (btn.dataset.pcJumpSocket && btn.dataset.pcJumpTower) {
        playClick?.();
        const cid = btn.dataset.pcJumpSocket;
        const tw = btn.dataset.pcJumpTower;
        close();
        if (typeof openTowerTechWithCore === 'function') openTowerTechWithCore(tw, cid);
        return;
      }
      if (btn.dataset.pcMarket) {
        playClick?.();
        const tw = btn.dataset.pcMarket;
        close();
        if (typeof openMarket === 'function') {
          openMarket('browse', tw === 'all' ? { kind: 'plant_core' } : { kind: 'plant_core', tower: tw });
        }
        return;
      }
      if (btn.dataset.pcFodder) {
        playClick?.();
        const fid = btn.dataset.pcFodder;
        const st = getState();
        const sel = (st.plantCores || []).find((c) => c.id === selectedCoreId);
        const need = sel ? plantCoreStarCost(sel.stars || 1) : 1;
        if (selectedFodderIds.includes(fid)) {
          selectedFodderIds = selectedFodderIds.filter((x) => x !== fid);
        } else {
          if (selectedFodderIds.length >= need) selectedFodderIds = selectedFodderIds.slice(1);
          selectedFodderIds.push(fid);
        }
        render();
        return;
      }
      if (btn.dataset.pcStarup) {
        playClick?.();
        send({ type: 'plant_core_star_up', coreId: btn.dataset.pcStarup, fodderIds: [...selectedFodderIds] });
        return;
      }
      if (btn.dataset.pcAce) {
        playClick?.();
        send({ type: 'plant_core_set_ace', coreId: btn.dataset.pcAce });
        return;
      }
      if (btn.dataset.pcLock !== undefined) {
        playClick?.();
        const idx = Number(btn.dataset.pcLock);
        lockTraitIdx = (lockTraitIdx === idx) ? -1 : idx;
        render();
        return;
      }
      if (btn.dataset.pcReroll) {
        playClick?.();
        send({ type: 'plant_core_reroll', coreId: btn.dataset.pcReroll, lockTraitIndex: lockTraitIdx });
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

  return {
    open,
    close,
    render,
    isOpen: () => isOpen,
    onIdentifyResult,
    onError,
    onMutationSuccess,
  };
}
