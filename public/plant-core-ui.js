// 前端模組：🔨 鐵匠鋪（雙分頁：⭐ 植核升星 ｜ 🔮 魔核開獎區）
import {
  TOWER_CATEGORIES, TOWER_SHORT_NAMES, ALL_TOWER_TYPES,
  CORE_MATERIALS,
  MAGIC_CORES, MAGIC_CORE_KEYS, MAGIC_CORE_PITY_MAX,
  PLANT_CORE_DEFS, PLANT_CORE_RARITIES, PLANT_CORE_MAX_STARS,
  plantCoreStarCost, plantCoreEffectivePower, evaluatePlantCoreBonuses,
  normalizeTowerPlantCores,
} from '/shared/plant-cores.js';

function esc(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function corePxImgHtml(towerType, rarity, size = 36) {
  const rDef = PLANT_CORE_RARITIES[rarity] || PLANT_CORE_RARITIES.rare;
  const rk = rDef.key || 'rare';
  const tk = PLANT_CORE_DEFS[towerType] ? towerType : 'mg';
  return `<span class="corePxWrap rar-${esc(rk)}" style="--rc:${rDef.color};--csz:${size}px"><img class="corePxIcon" src="/ui/cores/${esc(tk)}.png" alt="" /></span>`;
}

function starIcons(stars) {
  const s = Math.max(1, Math.min(PLANT_CORE_MAX_STARS, Math.round(Number(stars) || 1)));
  return '★'.repeat(s) + '☆'.repeat(PLANT_CORE_MAX_STARS - s);
}

export function createPlantCoreUI({ getState, send, openMarket, openTowerTechWithCore, playClick, showToast }) {
  let isOpen = false;
  let activeTab = 'starup'; // 'starup' | 'identify'
  let towerFilter = 'all';
  let selectedCoreId = '';
  let selectedFodderIds = [];
  let lockTraitIdx = -1;
  let lastIdentifyResults = null;
  let bannerMsg = '';
  let bannerErr = false;

  const modal = document.getElementById('plantCoreModal');
  const bodyEl = document.getElementById('pcBody');
  const matBarEl = document.getElementById('pcMatBar');
  const bannerEl = document.getElementById('pcBanner');
  const closeBtn = document.getElementById('pcCloseBtn');

  function setBanner(msg, isError = false) {
    bannerMsg = msg || '';
    bannerErr = !!isError;
    if (!bannerEl) return;
    if (!bannerMsg) { bannerEl.classList.add('hidden'); return; }
    bannerEl.textContent = bannerMsg;
    bannerEl.classList.toggle('err', bannerErr);
    bannerEl.classList.remove('hidden');
  }

  function setTab(tab) {
    activeTab = (tab === 'identify') ? 'identify' : 'starup';
    document.querySelectorAll('#plantCoreModal .pcTab').forEach((b) => {
      b.classList.toggle('active', b.dataset.pctab === activeTab);
    });
    render();
  }

  function open(initialTab = 'starup') {
    const st = getState();
    if (st.phase !== 'hub') {
      showToast('⚠️ 鐵匠鋪僅限在主城安全島開啟', 3);
      return;
    }
    isOpen = true;
    setBanner('');
    if (modal) modal.classList.remove('hidden');
    if (document.pointerLockElement) document.exitPointerLock();
    setTab(initialTab);
  }

  function close() {
    isOpen = false;
    if (modal) modal.classList.add('hidden');
  }

  function renderMatBar(st) {
    if (!matBarEl) return;
    const mats = st.materials || {};
    const discPct = Math.round((Number(st.smithDiscount) || 0) * 100);
    matBarEl.innerHTML = Object.values(CORE_MATERIALS).map((m) => {
      const cnt = Number(mats[m.key]) || 0;
      return `<span class="pcMatChip" style="--mc:${m.color}" title="${esc(m.desc)}">${m.icon} <span>${esc(m.name)}</span> <b>${cnt}</b></span>`;
    }).join('') + (discPct > 0 ? `<span class="pcMatChip" style="--mc:#34d399" title="全域科技『植核工匠』生效">🌱 消耗 -${discPct}%</span>` : '');
  }

  function renderIdentifyTab(st) {
    const mc = st.magicCores || {};
    const pity = Number(st.corePity) || 0;
    const pityPct = Math.min(100, Math.round((pity / MAGIC_CORE_PITY_MAX) * 100));
    const appPct = Math.round((Number(st.appraiseChance) || 0) * 100);

    const cardsHtml = MAGIC_CORE_KEYS.map((k) => {
      const def = MAGIC_CORES[k];
      const count = Number(mc[k]) || 0;
      const poolNames = def.towers.map((t) => TOWER_SHORT_NAMES[t] || t).join('・');
      return `
        <div class="pcCoreCard" style="--rc:${def.color}">
          <div class="pcCoreHead">
            <span class="pcCoreIcon">${def.icon}</span>
            <div>
              <div class="pcCoreName">${esc(def.name)}</div>
              <div class="pcCoreRace">${esc(def.raceName)}生態專屬掉落</div>
            </div>
            <div class="pcCoreCount">×${count}</div>
          </div>
          <div class="pcCoreDesc">${esc(def.desc)}</div>
          <div class="pcCorePool">🎯 可開出植核塔池：<b>${esc(poolNames)}</b></div>
          <div class="pcCoreBtns">
            <button type="button" class="pcBtnPri" data-pc-id="${k}" data-pc-cnt="1" ${count < 1 ? 'disabled' : ''}>🔮 開獎 1 顆</button>
            <button type="button" class="pcBtnSec" data-pc-id="${k}" data-pc-cnt="5" ${count < 5 ? 'disabled' : ''}>✨ 連開 5 顆</button>
          </div>
        </div>
      `;
    }).join('');

    let resultHtml = '';
    if (lastIdentifyResults && Array.isArray(lastIdentifyResults.results) && lastIdentifyResults.results.length) {
      const items = lastIdentifyResults.results.map((r) => {
        if (r.resultKind === 'plant_core' && r.plantCore) {
          const c = r.plantCore;
          const rDef = PLANT_CORE_RARITIES[c.rarity] || PLANT_CORE_RARITIES.rare;
          const tName = TOWER_SHORT_NAMES[c.towerType] || c.towerType;
          return `
            <div class="pcResItem" style="--rc:${rDef.color}">
              <div class="pcResBadge" style="background:${rDef.color}22;color:${rDef.color}">${r.pityTriggered ? '✨ 保底 ' : ''}${esc(rDef.name)}植核</div>
              <div class="pcResHeadRow">${corePxImgHtml(c.towerType, c.rarity, 36)}<div class="pcResName">${esc(c.name)} <small>★${c.stars || 1}</small></div></div>
              <div class="pcResSub">${esc(tName)} · 基礎倍率 ×${c.basePower}</div>
              <div class="pcResTraits">${(c.traits || []).map((t) => `<span>• ${esc(t.desc)}</span>`).join('')}</div>
              <button type="button" class="pcBtnPri pcQuickSocketBtn" data-pc-jump-socket="${esc(c.id)}" data-pc-jump-tower="${esc(c.towerType)}">🌱 立刻嵌入該塔星盤</button>
            </div>
          `;
        }
        if (r.resultKind === 'boss_cosmetic' && r.cosmetic) {
          return `
            <div class="pcResItem" style="--rc:${r.cosmetic.color}">
              <div class="pcResBadge" style="background:${r.cosmetic.color}22;color:${r.cosmetic.color}">👑 Boss 3D 塔飾品</div>
              <div class="pcResName">${r.cosmetic.icon} ${esc(r.cosmetic.name)}</div>
              <div class="pcResSub">可於「商店 → 塔飾品」自由穿戴（純外觀 0 戰力）${r.duplicateBonusEssence ? ' · 重複轉贈 +1 👑領主精魄' : ''}</div>
            </div>
          `;
        }
        const mParts = Object.entries(r.materials || {}).map(([mk, mv]) => {
          const md = CORE_MATERIALS[mk];
          return md ? `${md.icon} ${md.name} ×${mv}` : `${mk} ×${mv}`;
        }).join('　');
        return `
          <div class="pcResItem" style="--rc:#38bdf8">
            <div class="pcResBadge" style="background:#38bdf822;color:#38bdf8">🎒 核心材料包</div>
            <div class="pcResName">${mParts || '核心材料'}</div>
            <div class="pcResSub">可用於防禦塔星盤科技樹與植核詞條洗鍊</div>
          </div>
        `;
      }).join('');
      resultHtml = `<div class="pcResBox"><div class="pcResTitle">🎉 最新魔核開獎結果</div><div class="pcResGrid">${items}</div></div>`;
    }

    return `
      <div class="pcPityBar">
        <div class="pcPityHead">
          <span>🛡️ 史詩以上植核保底進度：<b>${pity} / ${MAGIC_CORE_PITY_MAX}</b>（第 ${MAGIC_CORE_PITY_MAX} 抽必得史詩以上植核）</span>
          <span class="pcPityHint">${appPct > 0 ? `🔮 鑑定大師生效：史詩+機率 +${appPct}%` : '100% 必出植核、Boss 塔飾品或核心材料'}</span>
        </div>
        <div class="pcPityTrack"><div class="pcPityFill" style="width:${pityPct}%"></div></div>
      </div>
      ${resultHtml}
      <div class="pcCoreGrid">${cardsHtml}</div>
    `;
  }

  function renderStarUpTab(st) {
    const cores = Array.isArray(st.plantCores) ? st.plantCores : [];
    const eqId = st.equippedPlantCoreId || '';
    const tpc = normalizeTowerPlantCores(st.towerPlantCores, cores, eqId);
    const socketedIds = new Set(Object.values(tpc));
    const loadout = Array.isArray(st.towerLoadout) ? st.towerLoadout : [];
    const mats = st.materials || {};
    const disc = Math.max(0, Math.min(0.5, Number(st.smithDiscount) || 0));
    const dustCost = Math.max(1, Math.round(2 * (1 - disc)));

    // Count cores per tower for filter pills
    const towerCounts = {};
    for (const c of cores) towerCounts[c.towerType] = (towerCounts[c.towerType] || 0) + 1;
    const ownedTowers = ALL_TOWER_TYPES.filter((t) => (towerCounts[t] || 0) > 0);
    if (towerFilter !== 'all' && !(towerCounts[towerFilter] > 0)) towerFilter = 'all';

    const filterPills = `
      <div class="pcFilterRow">
        <button type="button" class="pcFilterPill ${towerFilter === 'all' ? 'active' : ''}" data-pc-filter="all">全部 (${cores.length})</button>
        ${ownedTowers.map((tk) => `<button type="button" class="pcFilterPill ${towerFilter === tk ? 'active' : ''}" data-pc-filter="${tk}">${esc(TOWER_SHORT_NAMES[tk] || tk)} (${towerCounts[tk]})</button>`).join('')}
      </div>
    `;

    const visibleCores = towerFilter === 'all' ? cores : cores.filter((c) => c.towerType === towerFilter);
    if (!visibleCores.length) {
      return `
        <div class="pcEmpty">
          尚未擁有任何防禦塔植核！<br>
          請切到「<b>🔮 魔核開獎區</b>」開啟刷關取得的種族魔核，或前往「<b>⚖️ 玩家市場</b>」向其他玩家收購同名植核。
          <div style="margin-top:12px;display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
            <button type="button" class="pcBtnPri" data-pc-gotab="identify">🔮 前往魔核開獎區</button>
            <button type="button" class="pcBtnSec" data-pc-market="all">⚖️ 逛逛玩家市場</button>
          </div>
        </div>
      `;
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

    // Eligible duplicate same-tower fodder cores (not self, not socketed, not active Ace)
    const eligibleFodders = cores.filter((c) => c.id !== sel.id && c.towerType === sel.towerType && c.id !== eqId && !socketedIds.has(c.id));
    selectedFodderIds = selectedFodderIds.filter((fid) => eligibleFodders.some((f) => f.id === fid));
    // Auto-select lowest-rarity/lowest-star duplicates up to needDups if none selected yet
    if (needDups > 0 && selectedFodderIds.length === 0 && eligibleFodders.length >= needDups) {
      const rarRank = { rare: 1, epic: 2, legendary: 3, mythic: 4 };
      const sorted = [...eligibleFodders].sort((a, b) => ((a.stars || 1) - (b.stars || 1)) || ((rarRank[a.rarity] || 1) - (rarRank[b.rarity] || 1)));
      selectedFodderIds = sorted.slice(0, needDups).map((f) => f.id);
    }

    const listHtml = visibleCores.map((c) => {
      const rDef = PLANT_CORE_RARITIES[c.rarity] || PLANT_CORE_RARITIES.rare;
      const isAce = c.id === eqId;
      const isSock = socketedIds.has(c.id);
      const isSel = c.id === sel.id;
      const tName = TOWER_SHORT_NAMES[c.towerType] || c.towerType;
      return `
        <div class="pcBagCard ${isSel ? 'selected' : ''} ${isAce ? 'equipped' : ''}" data-pc-sel="${esc(c.id)}" style="--rc:${rDef.color}">
          <div class="pcBagTop">
            <span class="pcBagRar" style="color:${rDef.color}">${esc(rDef.name)}</span>
            <span class="pcBagStars">${starIcons(c.stars || 1)}</span>
          </div>
          <div class="pcBagBodyRow">
            ${corePxImgHtml(c.towerType, c.rarity, 36)}
            <div class="pcBagInfoCol">
              <div class="pcBagName">${esc(c.name)}</div>
              <div class="pcBagSub">${esc(tName)} · 倍率 ×${plantCoreEffectivePower(c)}</div>
            </div>
          </div>
          <div class="pcBagTags">
            ${isAce ? '<span class="pcEqTag">👑 出戰王牌</span>' : ''}
            ${isSock ? '<span class="pcSockTag">🌿 已嵌星盤</span>' : ''}
          </div>
        </div>
      `;
    }).join('');

    const rDef = PLANT_CORE_RARITIES[sel.rarity] || PLANT_CORE_RARITIES.rare;
    const tDef = PLANT_CORE_DEFS[sel.towerType] || {};
    const tName = TOWER_SHORT_NAMES[sel.towerType] || sel.towerType;
    const isAce = sel.id === eqId;
    const isSock = tpc[sel.towerType] === sel.id;
    const evalB = evaluatePlantCoreBonuses(sel, loadout);

    const fodderPickerHtml = selStars >= PLANT_CORE_MAX_STARS
      ? '<div class="pcStarMaxNote">🌟 已達最高 ★5 滿星！王牌改寫機制強度 +35% 且 3D 王牌冠散發柔光。</div>'
      : `
        <div class="pcStarReqRow">
          <span>升星至 <b>★${selStars + 1}</b> 需消耗 <b>${needDups}</b> 顆未嵌入的「${esc(tName)}」重複植核（可選：${eligibleFodders.length} 顆）</span>
        </div>
        ${eligibleFodders.length ? `
          <div class="pcFodderList">
            ${eligibleFodders.map((f) => {
              const fRar = PLANT_CORE_RARITIES[f.rarity] || PLANT_CORE_RARITIES.rare;
              const picked = selectedFodderIds.includes(f.id);
              return `<button type="button" class="pcFodderChip ${picked ? 'picked' : ''}" data-pc-fodder="${esc(f.id)}" style="--rc:${fRar.color}">${picked ? '☑' : '☐'} ${esc(fRar.name)} ★${f.stars || 1} (×${f.basePower})</button>`;
            }).join('')}
          </div>
        ` : `<div class="pcFodderEmpty">目前沒有多餘的未嵌入「${esc(tName)}」重複植核，可開魔核或至玩家市場收購。</div>`}
        <div class="pcStarActions">
          <button type="button" class="pcBtnPri" data-pc-starup="${esc(sel.id)}" ${selectedFodderIds.length !== needDups ? 'disabled' : ''}>⭐ 消耗 ${needDups} 顆同名植核升至 ★${selStars + 1}</button>
          <button type="button" class="pcBtnMarket" data-pc-market="${esc(sel.towerType)}">🛒 去玩家市場找同名植核</button>
        </div>
      `;

    const traitsHtml = (sel.traits || []).map((tr, idx) => {
      const active = evalB.activeTraitIds.includes(tr.id);
      const locked = lockTraitIdx === idx;
      return `
        <div class="pcTraitRow ${active ? 'active' : 'inactive'}">
          <span>${active ? '✅' : '⚪'} ${esc(tr.desc)}</span>
          <button type="button" class="pcLockBtn ${locked ? 'locked' : ''}" data-pc-lock="${idx}" title="洗鍊時消耗 1 個鎖定印記保留此詞條">${locked ? '🔒 已鎖定' : '🔓 鎖定'}</button>
        </div>
      `;
    }).join('');

    const canReroll = (mats.refine_dust || 0) >= dustCost && (lockTraitIdx < 0 || (mats.lock_seal || 0) >= 1);

    return `
      ${filterPills}
      <div class="pcManageSplit">
        <div class="pcBagGrid">${listHtml}</div>
        <div class="pcDetailPanel" style="--rc:${rDef.color}">
          <div class="pcDetHead">
            <div class="pcDetHeadLeft">
              ${corePxImgHtml(sel.towerType, sel.rarity, 48)}
              <div>
                <div class="pcDetName">${esc(sel.name)} <span class="pcDetStars">${starIcons(selStars)}</span></div>
                <div class="pcDetSub">${esc(tName)} · <span style="color:${rDef.color}">${esc(rDef.name)}</span> · 綜合倍率 <b>×${plantCoreEffectivePower(sel)}</b></div>
              </div>
            </div>
            <div class="pcDetBtns">
              <button type="button" class="pcBtnSec" data-pc-jump-socket="${esc(sel.id)}" data-pc-jump-tower="${esc(sel.towerType)}">${isSock ? '🌿 查看該塔星盤' : '🌱 嵌入該塔星盤'}</button>
              <button type="button" class="pcBtnPri" data-pc-ace="${esc(sel.id)}" ${isAce ? 'disabled' : ''}>${isAce ? '👑 目前出戰王牌' : '👑 指定為本場王牌塔'}</button>
            </div>
          </div>

          <div class="pcDetMech">
            <div class="pcMechTitle">⚡ ${esc(tDef.mechanicTitle || '改寫機制')}${selStars >= 5 ? ' <span class="pcStar5Tag">★5 王牌機制倍率 +35%</span>' : ''}</div>
            <div class="pcMechDesc">${esc(tDef.summary || tDef.mechanicDesc || '裝配於對應防禦塔後啟動此植核的專屬戰鬥改寫機制。')}</div>
          </div>

          <div class="pcStarBox">
            <div class="pcSecLabel">⭐ 植核升星（純吃同塔重複植核）</div>
            <div class="pcMilestones">
              <span class="pcMs ${selStars >= 1 ? 'done' : ''}">★1 嵌核長出外圈專屬分枝</span>
              <span class="pcMs ${selStars >= 3 ? 'done' : ''}">★3 解鎖最外圍終極大節點</span>
              <span class="pcMs ${selStars >= 5 ? 'done' : ''}">★5 王牌機制倍率 +35%</span>
            </div>
            ${fodderPickerHtml}
          </div>

          <div class="pcDetSection">
            <div class="pcSecLabel">✨ 副詞條重洗（依你目前 3 塔配裝即時判定 3 塔連動）</div>
            ${traitsHtml}
            <div class="pcRerollRow">
              <button type="button" class="pcBtnSec" data-pc-reroll="${esc(sel.id)}" ${canReroll ? '' : 'disabled'}>
                ✨ 重洗副詞條（✨×${dustCost}${lockTraitIdx >= 0 ? ' ＋ 🔒×1' : ''}）
              </button>
              <button type="button" class="pcBtnSec" data-pc-market="${esc(sel.towerType)}">🛒 市場找同名植核</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function render() {
    if (!isOpen || !bodyEl) return;
    const st = getState();
    renderMatBar(st);
    if (activeTab === 'identify') bodyEl.innerHTML = renderIdentifyTab(st);
    else bodyEl.innerHTML = renderStarUpTab(st);
  }

  function onIdentifyResult(msg) {
    lastIdentifyResults = msg;
    const n = (msg.results || []).length;
    setBanner(`🔮 開獎完成！共開啟 ${n} 顆魔核，目前保底進度 ${msg.corePity || 0}/${MAGIC_CORE_PITY_MAX}`, false);
    if (isOpen) render();
  }

  function onError(reason) {
    setBanner('⚠️ ' + (reason || '操作失敗'), true);
    if (isOpen) render();
  }

  function onMutationSuccess(msg) {
    selectedFodderIds = [];
    setBanner('✅ ' + msg, false);
    if (isOpen) render();
  }

  if (closeBtn) closeBtn.addEventListener('click', () => { playClick?.(); close(); });
  if (modal) modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
  document.querySelectorAll('#plantCoreModal .pcTab').forEach((b) => {
    b.addEventListener('click', () => { playClick?.(); setBanner(''); setTab(b.dataset.pctab); });
  });

  if (bodyEl) {
    bodyEl.addEventListener('click', (e) => {
      const btn = e.target.closest('button, [data-pc-sel]');
      if (!btn) return;
      if (btn.dataset.pcId) {
        playClick?.();
        send({ type: 'magic_core_identify', coreKey: btn.dataset.pcId, count: Number(btn.dataset.pcCnt) || 1 });
        return;
      }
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
