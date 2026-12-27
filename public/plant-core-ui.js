// 💎 魔核與植核整合介面（主城 4 分頁：🔮 魔核鑑定 / 🌱 我的植核 / 🎒 核心材料 / 👑 塔飾品）
import {
  TOWER_CATEGORIES, TOWER_CATEGORY_ORDER, getTowerCategory, TOWER_SHORT_NAMES, ALL_TOWER_TYPES,
  CORE_MATERIALS, CORE_MATERIAL_KEYS,
  MAGIC_CORES, MAGIC_CORE_KEYS, MAGIC_CORE_PITY_MAX,
  BOSS_COSMETICS, BOSS_COSMETIC_KEYS,
  PLANT_CORE_DEFS, PLANT_CORE_RARITIES, PLANT_CORE_MAX_LEVEL,
  plantCoreUpgradeCost, plantCoreEffectivePower, evaluatePlantCoreBonuses,
} from '/shared/plant-cores.js';

function esc(str) {
  return String(str ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function createPlantCoreUI({ getState, send, openMarket, playClick, showToast }) {
  let activeTab = 'identify';
  let catFilter = 'all';
  let selectedCoreId = '';
  let lockTraitIdx = -1;
  let inheritDonorId = '';
  let inheritDonorTraitIdx = 0;
  let inheritReplaceTraitIdx = 0;
  let lastIdentifyResults = null;

  const $ = (id) => document.getElementById(id);

  function open(tab = 'identify') {
    const st = getState();
    if (st.phase && st.phase !== 'hub') {
      showToast('💎 請在主城安全島開啟「魔核與植核」介面', 2.4);
      return;
    }
    activeTab = tab;
    const modal = $('plantCoreModal');
    if (modal) modal.classList.remove('hidden');
    render();
  }

  function close() {
    const modal = $('plantCoreModal');
    if (modal) modal.classList.add('hidden');
  }

  function setTab(tab) {
    activeTab = tab;
    render();
  }

  function onIdentifyResult(msg) {
    lastIdentifyResults = msg;
    render();
  }

  function onMutationSuccess(toastText) {
    if (toastText) showToast(toastText, 2.6);
    render();
  }

  function render() {
    const modal = $('plantCoreModal');
    if (!modal || modal.classList.contains('hidden')) return;
    const st = getState();
    const mats = st.materials || {};
    const mCores = st.magicCores || {};
    const pity = Number(st.corePity) || 0;
    const plantCores = Array.isArray(st.plantCores) ? st.plantCores : [];
    const eqId = st.equippedPlantCoreId || '';
    const bossCos = st.bossCosmetics || { owned: {}, equipped: {} };
    const loadout = Array.isArray(st.towerLoadout) ? st.towerLoadout : [];

    // Tab active state
    modal.querySelectorAll('[data-pc-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.pcTab === activeTab);
    });

    // Header summary strip
    const sumEl = $('pcHeaderSummary');
    if (sumEl) {
      const totalMagic = MAGIC_CORE_KEYS.reduce((a, k) => a + (mCores[k] || 0), 0);
      sumEl.innerHTML = `
        <span>🔮 魔核 <b>${totalMagic}</b></span>
        <span>🌱 植核 <b>${plantCores.length}</b></span>
        <span>💧 樹露 <b>${mats.tree_dew || 0}</b></span>
        <span>✨ 微塵 <b>${mats.refine_dust || 0}</b></span>
        <span>👑 精魄 <b>${mats.lord_essence || 0}</b></span>
        <span>🔒 印記 <b>${mats.lock_seal || 0}</b></span>
      `;
    }

    const body = $('pcBody');
    if (!body) return;

    if (activeTab === 'identify') {
      renderIdentifyTab(body, mCores, pity);
    } else if (activeTab === 'cores') {
      renderCoresTab(body, plantCores, eqId, mats, loadout);
    } else if (activeTab === 'materials') {
      renderMaterialsTab(body, mats);
    } else if (activeTab === 'cosmetics') {
      renderCosmeticsTab(body, bossCos);
    }
  }

  function renderIdentifyTab(body, mCores, pity) {
    const pct = Math.min(100, Math.round((pity / MAGIC_CORE_PITY_MAX) * 100));
    let revealHtml = '';
    if (lastIdentifyResults && Array.isArray(lastIdentifyResults.results) && lastIdentifyResults.results.length) {
      const cards = lastIdentifyResults.results.map((r) => {
        if (r.resultKind === 'plant_core' && r.plantCore) {
          const c = r.plantCore;
          const ri = PLANT_CORE_RARITIES[c.rarity] || PLANT_CORE_RARITIES.rare;
          const tName = TOWER_SHORT_NAMES[c.towerType] || c.towerType;
          return `<div class="pc-reveal-card" style="border-color:${ri.color}">
            <div class="pc-reveal-tag" style="color:${ri.color}">${r.pityTriggered ? '⭐ 保底 ' : ''}${ri.name}植核</div>
            <div class="pc-reveal-title">${esc(PLANT_CORE_DEFS[c.towerType]?.icon || '🌱')} ${esc(c.name)}</div>
            <div class="pc-reveal-sub">適用：${esc(tName)} · 倍率 ×${c.basePower}</div>
          </div>`;
        }
        if (r.resultKind === 'boss_cosmetic' && r.cosmetic) {
          return `<div class="pc-reveal-card" style="border-color:#fbbf24">
            <div class="pc-reveal-tag" style="color:#fbbf24">👑 Boss 3D 塔飾品</div>
            <div class="pc-reveal-title">${esc(r.cosmetic.icon)} ${esc(r.cosmetic.name)}</div>
            <div class="pc-reveal-sub">${r.duplicateBonusEssence ? '重複額外附贈 +1 👑領主精魄（飾品仍可上架市場）' : '純外觀收藏，可裝備於任意防禦塔'}</div>
          </div>`;
        }
        const mList = Object.entries(r.materials || {}).map(([k, v]) => `${CORE_MATERIALS[k]?.icon || ''}${CORE_MATERIALS[k]?.name || k} ×${v}`).join('、');
        return `<div class="pc-reveal-card" style="border-color:#34d399">
          <div class="pc-reveal-tag" style="color:#34d399">🎒 核心材料包</div>
          <div class="pc-reveal-title">${esc(mList)}</div>
          <div class="pc-reveal-sub">升級／洗鍊／繼承實用資源（零垃圾）</div>
        </div>`;
      }).join('');
      revealHtml = `<div class="pc-reveal-box">
        <div class="pc-reveal-head"><span>✨ 鑑定結果（柔和顯示）</span><button class="pc-mini-btn" id="pcClearReveal">關閉</button></div>
        <div class="pc-reveal-grid">${cards}</div>
      </div>`;
    }

    const coreCards = MAGIC_CORE_KEYS.map((k) => {
      const d = MAGIC_CORES[k];
      const owned = mCores[k] || 0;
      const towerBadges = d.towers.map((t) => {
        const cat = TOWER_CATEGORIES[getTowerCategory(t)];
        return `<span class="pc-pill" style="border-color:${cat.color}55;color:${cat.color}">${cat.icon} ${esc(TOWER_SHORT_NAMES[t] || t)}</span>`;
      }).join('');
      const cos = BOSS_COSMETICS[d.cosmetic];
      return `<div class="pc-card" style="border-color:${d.color}55">
        <div class="pc-card-top">
          <div>
            <div class="pc-card-title" style="color:${d.color}">${d.icon} ${esc(d.name)} <span class="pc-race-tag">${esc(d.raceName)}</span></div>
            <div class="pc-card-desc">${esc(d.desc)}</div>
          </div>
          <div class="pc-count-badge">持有 <b>${owned}</b></div>
        </div>
        <div class="pc-pool-row">可出植核：${towerBadges}</div>
        <div class="pc-pool-row">大獎飾品：<span class="pc-pill" style="border-color:#fbbf2466;color:#fbbf24">${cos ? cos.icon + ' ' + esc(cos.name) : ''}</span></div>
        <div class="pc-card-actions">
          <button class="pc-btn primary" data-pc-identify="${k}" data-pc-count="1" ${owned < 1 ? 'disabled' : ''}>🔮 鑑定 ×1</button>
          <button class="pc-btn" data-pc-identify="${k}" data-pc-count="5" ${owned < 5 ? 'disabled' : ''}>🔮 五連鑑定 ×5</button>
        </div>
      </div>`;
    }).join('');

    body.innerHTML = `
      <div class="pc-pity-bar">
        <div class="pc-pity-info">
          <span>🎯 <b>保底進度</b>：每 <b>${MAGIC_CORE_PITY_MAX}</b> 次鑑定必出該種族「史詩～神話」植核</span>
          <span class="pc-pity-num">${pity} / ${MAGIC_CORE_PITY_MAX}</span>
        </div>
        <div class="pc-pity-track"><div class="pc-pity-fill" style="width:${pct}%"></div></div>
      </div>
      ${revealHtml}
      <div class="pc-grid">${coreCards}</div>
    `;

    body.querySelector('#pcClearReveal')?.addEventListener('click', () => { lastIdentifyResults = null; render(); });
    body.querySelectorAll('[data-pc-identify]').forEach((btn) => {
      btn.addEventListener('click', () => {
        playClick();
        send({ type: 'magic_core_identify', coreKey: btn.dataset.pcIdentify, count: Number(btn.dataset.pcCount) || 1 });
      });
    });
  }

  function renderCoresTab(body, plantCores, eqId, mats, loadout) {
    const filterBtns = [
      { key: 'all', label: `全部 (${plantCores.length})` },
      ...TOWER_CATEGORY_ORDER.map((ck) => {
        const c = TOWER_CATEGORIES[ck];
        const cnt = plantCores.filter((pc) => getTowerCategory(pc.towerType) === ck).length;
        return { key: ck, label: `${c.icon} ${c.name} (${cnt})` };
      }),
    ].map((f) => `<button class="pc-filter-btn ${catFilter === f.key ? 'active' : ''}" data-pc-cat="${f.key}">${f.label}</button>`).join('');

    const filtered = catFilter === 'all'
      ? plantCores
      : plantCores.filter((pc) => getTowerCategory(pc.towerType) === catFilter);

    if (selectedCoreId && !plantCores.some((c) => c.id === selectedCoreId)) selectedCoreId = '';
    if (!selectedCoreId && filtered.length) selectedCoreId = eqId && filtered.some((c) => c.id === eqId) ? eqId : filtered[0].id;

    const listHtml = filtered.length ? filtered.map((c) => {
      const ri = PLANT_CORE_RARITIES[c.rarity] || PLANT_CORE_RARITIES.rare;
      const cat = TOWER_CATEGORIES[getTowerCategory(c.towerType)];
      const def = PLANT_CORE_DEFS[c.towerType] || {};
      const isEq = c.id === eqId;
      const isSel = c.id === selectedCoreId;
      return `<div class="pc-core-item ${isSel ? 'selected' : ''} ${isEq ? 'equipped' : ''}" data-pc-select="${esc(c.id)}" style="border-color:${isSel ? ri.color : ri.color + '55'}">
        <div class="pc-core-row">
          <span class="pc-core-name" style="color:${ri.color}">${def.icon || '🌱'} ${esc(c.name)} <small>Lv.${c.level}</small></span>
          ${isEq ? '<span class="pc-ace-badge">👑 已裝備王牌</span>' : ''}
        </div>
        <div class="pc-core-meta">
          <span style="color:${cat.color}">${cat.icon} ${cat.name}</span> · ${esc(TOWER_SHORT_NAMES[c.towerType] || c.towerType)} · <span style="color:${ri.color}">${ri.name}</span> · 戰績 ${(c.records?.totalKills || 0)}殺 / ${(c.records?.totalDamage || 0).toLocaleString()}傷
        </div>
      </div>`;
    }).join('') : '<div class="pc-empty">目前沒有符合分類的植核，請先至「🔮 魔核鑑定」鑑定種族魔核！</div>';

    const sel = plantCores.find((c) => c.id === selectedCoreId) || null;
    let detailHtml = '<div class="pc-empty">請從左側點選一顆植核查看詳情與養成</div>';
    if (sel) {
      const ri = PLANT_CORE_RARITIES[sel.rarity] || PLANT_CORE_RARITIES.rare;
      const def = PLANT_CORE_DEFS[sel.towerType] || {};
      const cat = TOWER_CATEGORIES[getTowerCategory(sel.towerType)];
      const effPower = plantCoreEffectivePower(sel);
      const evalRes = evaluatePlantCoreBonuses(sel, loadout);
      const activeSet = new Set(evalRes.activeTraitIds || []);
      const isEq = sel.id === eqId;
      const upCost = plantCoreUpgradeCost(sel.level);
      const donors = plantCores.filter((d) => d.id !== sel.id && d.towerType === sel.towerType && d.id !== eqId);
      if (inheritDonorId && !donors.some((d) => d.id === inheritDonorId)) inheritDonorId = '';
      if (!inheritDonorId && donors.length) inheritDonorId = donors[0].id;
      const donorObj = donors.find((d) => d.id === inheritDonorId) || null;

      const traitsHtml = (sel.traits || []).map((t, idx) => {
        const isAct = activeSet.has(t.id);
        const isLocked = lockTraitIdx === idx;
        return `<div class="pc-trait-row ${isAct ? 'active' : ''}">
          <div>
            <span class="pc-trait-state">${isAct ? '✅ 連動生效' : '⏸️ 未觸發'}</span>
            <span>${esc(t.desc)}</span>
            ${t.inherited ? '<span class="pc-inh-tag">繼承</span>' : ''}
          </div>
          <button class="pc-mini-btn ${isLocked ? 'locked' : ''}" data-pc-lock="${idx}">${isLocked ? '🔒 已鎖定' : '🔓 鎖定洗鍊'}</button>
        </div>`;
      }).join('');

      let inheritHtml = '<div class="pc-sub-note">尚無其他同塔種的未裝備副植核可供繼承。</div>';
      if (donors.length && donorObj) {
        const donorOpts = donors.map((d) => {
          const dri = PLANT_CORE_RARITIES[d.rarity] || PLANT_CORE_RARITIES.rare;
          return `<option value="${esc(d.id)}" ${d.id === inheritDonorId ? 'selected' : ''}>${dri.name} ${esc(d.name)} Lv.${d.level} (×${d.basePower})</option>`;
        }).join('');
        const donorTraitOpts = (donorObj.traits || []).map((t, i) => `<option value="${i}" ${i === inheritDonorTraitIdx ? 'selected' : ''}>${esc(t.desc)}</option>`).join('');
        const replaceOpts = (sel.traits || []).map((t, i) => `<option value="${i}" ${i === inheritReplaceTraitIdx ? 'selected' : ''}>替換第 ${i + 1} 條：${esc(t.desc)}</option>`).join('');
        const needEss = donorObj.rarity === 'mythic' ? 3 : 2;
        inheritHtml = `
          <div class="pc-inh-row">
            <label>副植核（消耗）</label>
            <select id="pcDonorSelect">${donorOpts}</select>
          </div>
          <div class="pc-inh-row">
            <label>繼承詞條</label>
            <select id="pcDonorTraitSelect">${donorTraitOpts}</select>
          </div>
          <div class="pc-inh-row">
            <label>放入位置</label>
            <select id="pcReplaceTraitSelect">${replaceOpts}</select>
          </div>
          <button class="pc-btn" id="pcDoInherit">👑 執行繼承（消耗 ${needEss} 領主精魄，保留本核戰績）</button>
        `;
      }

      detailHtml = `
        <div class="pc-detail-head" style="border-color:${ri.color}">
          <div>
            <div class="pc-detail-title" style="color:${ri.color}">${def.icon || '🌱'} ${esc(sel.name)} <span>Lv.${sel.level}/${PLANT_CORE_MAX_LEVEL}</span></div>
            <div class="pc-detail-sub">${cat.icon} ${cat.name} · ${esc(TOWER_SHORT_NAMES[sel.towerType] || sel.towerType)} · <b style="color:${ri.color}">${ri.name}</b> · 基礎倍率 ×${sel.basePower} → 實際 <b>×${effPower}</b></div>
          </div>
          <button class="pc-btn ${isEq ? '' : 'primary'}" id="pcEquipBtn">${isEq ? '卸下王牌' : '👑 裝備為本場王牌'}</button>
        </div>
        <div class="pc-mech-box">
          <div class="pc-mech-label">⚡ 核心改寫機制（每場僅 1 座王牌塔生效）</div>
          <div>${esc(def.summary || '')}</div>
        </div>
        <div class="pc-records-bar">
          <span>🏆 歷史戰績（洗鍊與繼承皆永久保留）：</span>
          <span>累計傷害 <b>${(sel.records?.totalDamage || 0).toLocaleString()}</b></span>
          <span>累計擊殺 <b>${(sel.records?.totalKills || 0).toLocaleString()}</b></span>
          <span>出戰場次 <b>${sel.records?.matchesUsed || 0}</b></span>
        </div>
        <div class="pc-section-title">🔗 3 塔連動與詞條（依目前大廳 3 塔陣容即時判定）</div>
        <div class="pc-traits-list">${traitsHtml || '<div class="pc-sub-note">無詞條</div>'}</div>
        <div class="pc-ops-row">
          <button class="pc-btn primary" id="pcUpgradeBtn" ${sel.level >= PLANT_CORE_MAX_LEVEL ? 'disabled' : ''}>💧 升級 Lv.${sel.level}→${Math.min(PLANT_CORE_MAX_LEVEL, sel.level + 1)}（${upCost.tree_dew} 樹露）</button>
          <button class="pc-btn" id="pcRerollBtn">✨ 洗鍊（2 微塵${lockTraitIdx >= 0 ? ' ＋ 1 🔒鎖定印記' : ''}）</button>
        </div>
        <div class="pc-inherit-box">
          <div class="pc-section-title">👑 詞條與稀有度繼承（以本植核為主核，完整保留歷史戰績）</div>
          ${inheritHtml}
        </div>
      `;
    }

    body.innerHTML = `
      <div class="pc-filter-bar">${filterBtns}</div>
      <div class="pc-cores-split">
        <div class="pc-cores-list">${listHtml}</div>
        <div class="pc-cores-detail">${detailHtml}</div>
      </div>
    `;

    body.querySelectorAll('[data-pc-cat]').forEach((b) => {
      b.addEventListener('click', () => { playClick(); catFilter = b.dataset.pcCat; render(); });
    });
    body.querySelectorAll('[data-pc-select]').forEach((el) => {
      el.addEventListener('click', () => { playClick(); selectedCoreId = el.dataset.pcSelect; lockTraitIdx = -1; render(); });
    });
    if (sel) {
      body.querySelector('#pcEquipBtn')?.addEventListener('click', () => {
        playClick();
        send({ type: 'plant_core_equip', coreId: sel.id === eqId ? '' : sel.id });
      });
      body.querySelector('#pcUpgradeBtn')?.addEventListener('click', () => {
        playClick();
        send({ type: 'plant_core_upgrade', coreId: sel.id });
      });
      body.querySelector('#pcRerollBtn')?.addEventListener('click', () => {
        playClick();
        send({ type: 'plant_core_reroll', coreId: sel.id, lockTraitIndex: lockTraitIdx });
      });
      body.querySelectorAll('[data-pc-lock]').forEach((b) => {
        b.addEventListener('click', () => {
          playClick();
          const idx = Number(b.dataset.pcLock);
          lockTraitIdx = lockTraitIdx === idx ? -1 : idx;
          render();
        });
      });
      body.querySelector('#pcDonorSelect')?.addEventListener('change', (e) => {
        inheritDonorId = e.target.value; inheritDonorTraitIdx = 0; render();
      });
      body.querySelector('#pcDonorTraitSelect')?.addEventListener('change', (e) => {
        inheritDonorTraitIdx = Number(e.target.value) || 0;
      });
      body.querySelector('#pcReplaceTraitSelect')?.addEventListener('change', (e) => {
        inheritReplaceTraitIdx = Number(e.target.value) || 0;
      });
      body.querySelector('#pcDoInherit')?.addEventListener('click', () => {
        playClick();
        send({
          type: 'plant_core_inherit',
          mainCoreId: sel.id,
          donorCoreId: inheritDonorId,
          donorTraitIndex: inheritDonorTraitIdx,
          replaceTraitIndex: inheritReplaceTraitIdx,
        });
      });
    }
  }

  function renderMaterialsTab(body, mats) {
    const cards = CORE_MATERIAL_KEYS.map((k) => {
      const m = CORE_MATERIALS[k];
      const cnt = mats[k] || 0;
      return `<div class="pc-card" style="border-color:${m.color}55">
        <div class="pc-card-top">
          <div>
            <div class="pc-card-title" style="color:${m.color}">${m.icon} ${esc(m.name)}</div>
            <div class="pc-card-desc">${esc(m.desc)}</div>
          </div>
          <div class="pc-count-badge">持有 <b>${cnt}</b></div>
        </div>
        <div class="pc-card-actions">
          <button class="pc-btn" data-pc-goto-market="sell">🏪 前往玩家市場出售</button>
          <button class="pc-btn" data-pc-goto-market="browse">🔎 市場搜尋買入</button>
        </div>
      </div>`;
    }).join('');
    body.innerHTML = `<div class="pc-grid">${cards}</div>`;
    body.querySelectorAll('[data-pc-goto-market]').forEach((b) => {
      b.addEventListener('click', () => {
        playClick();
        close();
        openMarket(b.dataset.pcGotoMarket || 'browse');
      });
    });
  }

  function renderCosmeticsTab(body, bossCos) {
    const owned = bossCos.owned || {};
    const equipped = bossCos.equipped || {};
    const ownedKeys = BOSS_COSMETIC_KEYS.filter((k) => (owned[k] || 0) > 0);

    const cosCards = BOSS_COSMETIC_KEYS.map((k) => {
      const d = BOSS_COSMETICS[k];
      const cnt = owned[k] || 0;
      const usedBy = Object.entries(equipped).filter(([, ck]) => ck === k).map(([tt]) => TOWER_SHORT_NAMES[tt] || tt);
      return `<div class="pc-card" style="border-color:${d.color}55;opacity:${cnt > 0 ? 1 : 0.6}">
        <div class="pc-card-top">
          <div>
            <div class="pc-card-title" style="color:${d.color}">${d.icon} ${esc(d.name)}</div>
            <div class="pc-card-desc">${esc(d.desc)}</div>
          </div>
          <div class="pc-count-badge">${cnt > 0 ? `持有 <b>${cnt}</b>` : '未擁有'}</div>
        </div>
        <div class="pc-sub-note">純 3D 外觀戰利品（0 戰力加成）· ${usedBy.length ? '已套用：' + esc(usedBy.join('、')) : '尚未套用至防禦塔'}</div>
      </div>`;
    }).join('');

    const towerRows = ALL_TOWER_TYPES.map((tt) => {
      const cat = TOWER_CATEGORIES[getTowerCategory(tt)];
      const cur = equipped[tt] || '';
      const opts = ['<option value="">（無飾品）</option>', ...ownedKeys.map((ck) => {
        const d = BOSS_COSMETICS[ck];
        return `<option value="${ck}" ${cur === ck ? 'selected' : ''}>${d.icon} ${esc(d.name)}</option>`;
      })].join('');
      return `<div class="pc-cos-row">
        <span><b style="color:${cat.color}">${cat.icon}</b> ${esc(TOWER_SHORT_NAMES[tt] || tt)}</span>
        <select data-pc-cos-tower="${tt}" ${ownedKeys.length === 0 ? 'disabled' : ''}>${opts}</select>
      </div>`;
    }).join('');

    body.innerHTML = `
      <div class="pc-grid">${cosCards}</div>
      <div class="pc-section-title" style="margin-top:14px">🗼 套用飾品至防禦塔（可於戰鬥中即時顯示於塔頂）</div>
      <div class="pc-cos-grid">${towerRows}</div>
    `;

    body.querySelectorAll('[data-pc-cos-tower]').forEach((selEl) => {
      selEl.addEventListener('change', () => {
        playClick();
        send({ type: 'boss_cosmetic_equip', towerType: selEl.dataset.pcCosTower, cosmeticKey: selEl.value });
      });
    });
  }

  // Bind modal chrome once
  const modal = $('plantCoreModal');
  if (modal) {
    $('pcCloseBtn')?.addEventListener('click', () => { playClick(); close(); });
    modal.addEventListener('click', (e) => { if (e.target === modal) close(); });
    modal.querySelectorAll('[data-pc-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { playClick(); setTab(btn.dataset.pcTab); });
    });
  }

  return { open, close, setTab, render, onIdentifyResult, onMutationSuccess };
}
