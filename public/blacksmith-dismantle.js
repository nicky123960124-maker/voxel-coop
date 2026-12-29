import {
  CORE_MATERIALS, WEAPON_DEFS, WEAPON_RARITIES, STARTER_WEAPON_KEY,
  dismantleWeaponValue, sumDismantleValues, weaponDismantleProtection,
  duplicateWeaponKeys, dismantleNeedsConfirm, selectDismantleWeapons,
} from '/shared/plant-cores.js';
import { getWeaponTemplateVfx } from '/weapon-template-art.js';

const esc = (v) => String(v == null ? '' : v).replace(/[&<>"']/g, (c) => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const MATS = [
  ['tree_dew', '#77df9e', '#2f925633'],
  ['refine_dust', '#82b5f5', '#4f8fe033'],
  ['lord_essence', '#c9a2f7', '#9a5ce033'],
];
const rarityOf = (c) => WEAPON_RARITIES[c.rarity] || WEAPON_RARITIES.common;
const styleOf = (c) => { const r = rarityOf(c); return '--c:' + r.color + ';--soft:' + r.color + '38'; };
const img = (src, cls = '') => '<img class="' + cls + '" src="' + esc(src) + '" alt="" draggable="false">';
const weaponImg = (c) => {
  const k = c.transmogKey && WEAPON_DEFS[c.transmogKey] ? c.transmogKey : (WEAPON_DEFS[c.weaponKey] ? c.weaponKey : STARTER_WEAPON_KEY);
  return '/ui/weapons/' + k + '.png';
};
const lockSvg = (closed) => '<svg viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6"><path d="' + (closed ? 'M5 7V4.5a3 3 0 0 1 6 0V7' : 'M5 7V4.5a3 3 0 0 1 5.8-1') + '"/><rect x="3" y="7" width="10" height="7" fill="currentColor" stroke="none"/></svg>';

export function createDismantleUI({ bodyEl, modal, getState, send, render, isActive, isOpen, playClick, sfx, showToast }) {
  let selected = new Set();
  let confirm = null;
  let pending = null;
  let favoritePending = '';
  let market = null;
  let result = '';
  let error = '';
  let timer = null;
  let favTimer = null;
  let lastMarketAt = 0;
  const fxLayers = new Set();
  const fxTimers = new Set();

  const coresOf = (st = getState()) => Array.isArray(st.plantCores) ? st.plantCores : [];
  const busy = () => !!pending || !!favoritePending;

  function selectedList(st = getState()) {
    const cores = coresOf(st);
    const valid = new Set(cores.filter((c) => !weaponDismantleProtection(c, cores, st.equippedPlantCoreId)).map((c) => c.id));
    for (const id of [...selected]) if (!valid.has(id)) selected.delete(id);
    return cores.filter((c) => selected.has(c.id));
  }

  function signature(list) {
    return JSON.stringify(list.map((c) => [c.id, c.rarity, dismantleWeaponValue(c)]));
  }

  function refreshMarket() {
    lastMarketAt = Date.now();
    send({ type: 'weapon_dismantle_market' });
  }

  function marketHints(list) {
    if (!market || !market.weapons) return [];
    const out = [];
    for (const c of list) {
      if (!WEAPON_DEFS[c.weaponKey]?.tradeable) continue;
      const m = market.weapons[c.weaponKey + ':' + c.rarity];
      if (!m || !(m.price > 0)) continue;
      const v = dismantleWeaponValue(c);
      const materialValue = MATS.reduce((n, [k]) => n + (v[k] || 0) * (Number(market.materials?.[k]) || 0), 0);
      const net = m.price - Math.ceil(m.price * (Number(market.taxRate) || 0));
      if (net > materialValue) out.push({ c, price: m.price, source: m.source });
    }
    return out.sort((a, b) => b.price - a.price);
  }

  function html() {
    const st = getState();
    const cores = coresOf(st);
    const list = selectedList(st);
    if (confirm && signature(list) !== confirm.signature) confirm = null;
    const dups = duplicateWeaponKeys(cores);
    const protections = new Map(cores.map((c) => [c.id, weaponDismantleProtection(c, cores, st.equippedPlantCoreId)]));
    const protectedCount = [...protections.values()].filter(Boolean).length;
    const sorted = cores.map((c, i) => ({ c, i })).sort((a, b) => {
      const rank = (c) => protections.get(c.id) === 'equipped' ? 0 : protections.get(c.id) === 'favorite' ? 1 : 2;
      return rank(a.c) - rank(b.c) || a.i - b.i;
    }).map((x) => x.c);
    const dis = busy() ? 'disabled' : '';

    const cards = sorted.map((c) => {
      const def = WEAPON_DEFS[c.weaponKey] || WEAPON_DEFS[STARTER_WEAPON_KEY];
      const r = rarityOf(c);
      const p = protections.get(c.id);
      const on = selected.has(c.id);
      const fav = c.favorite === true;
      const state = p === 'equipped' ? '<span class="wdState">裝備中</span>'
        : p === 'starter' ? '<span class="wdState" title="免費初始武器，無法分解">初始保留</span>'
        : fav ? '<span class="wdState wdFavText">收藏</span>' : '';
      return '<div class="wdCard' + (on ? ' selected' : '') + (p === 'equipped' ? ' equipped' : '') + (fav ? ' favorite' : '') + (p ? ' protected' : '') + '"'
        + ' data-wd-card="' + esc(c.id) + '" role="checkbox" tabindex="0" aria-checked="' + on + '" aria-disabled="false" aria-label="' + esc(def.name) + (p ? '（受保護，無法分解）' : '') + '" style="' + styleOf(c) + '">'
        + '<div class="wdTop">' + (dups.has(c.weaponKey) ? '<span class="wdDup">重複</span>' : '') + state
        + '<span class="wdSpacer"></span>'
        + '<button type="button" class="wdFav' + (fav ? ' on' : '') + '" data-wd-fav="' + esc(c.id) + '" aria-pressed="' + fav + '" aria-label="' + (fav ? '取消收藏' : '收藏') + esc(def.name) + '" title="' + (fav ? '取消收藏' : '收藏（收藏後無法分解）') + '" ' + dis + '>' + lockSvg(fav) + '</button>'
        + (!p ? '<span class="wdCheck">' + (on ? '✓' : '') + '</span>' : '')
        + '</div><div class="wdArt">' + img(weaponImg(c)) + '</div>'
        + '<div class="wdName"><span>' + esc(def.name) + '</span><span class="wdLv">Lv.' + (Number(c.level) || 1) + '</span></div>'
        + '<div class="wdMeta"><span class="wdRar">' + esc(r.name) + '</span><span class="bsStars" aria-label="' + (Number(c.ascendTier) || 0) + ' 階">'
        + [1, 2, 3, 4, 5].map((i) => '<i' + (i <= (Number(c.ascendTier) || 0) ? ' class="on"' : '') + '>★</i>').join('') + '</span></div></div>';
    }).join('');

    const sum = sumDismantleValues(list);
    const hints = marketHints(list);
    const marketHtml = hints.length
      ? '<div class="wdMarket" title="' + esc(hints.map((h) => (WEAPON_DEFS[h.c.weaponKey]?.name || h.c.name) + '：市場約 ' + h.price + ' 市場幣（' + (h.source === 'sale' ? '近期成交' : '目前掛單') + '）').join('\n')) + '">'
        + img('/ui/icons/market.png') + '<span>其中 <b>' + esc(WEAPON_DEFS[hints[0].c.weaponKey]?.name || hints[0].c.name) + '</b> 市場約 <b class="wdPrice">' + hints[0].price + ' 市場幣</b>'
        + (hints.length > 1 ? '<small>另有 ' + (hints.length - 1) + ' 把武器在市場上較值錢</small>' : '<small>賣出市場價值高於分解材料，你可以選擇上架出售</small>') + '</span></div>'
      : '';

    let confirmHtml = '';
    if (confirm) {
      const high = list.filter(dismantleNeedsConfirm);
      confirmHtml = '<div class="wdConfirmShade"><div class="wdConfirm" role="alertdialog" aria-modal="true" aria-labelledby="wdConfirmTitle">'
        + '<h3 id="wdConfirmTitle">確定要分解這些武器嗎？</h3>'
        + '<p>其中有 <b>' + high.length + '</b> 把傳說以上的武器。分解後無法復原。</p>'
        + '<div class="wdConfirmList">' + high.map((c) => '<div style="' + styleOf(c) + '">' + img(weaponImg(c)) + '<span>' + esc(WEAPON_DEFS[c.weaponKey]?.name || c.name) + '</span><em>' + esc(rarityOf(c).name) + '</em><span>' + (Number(c.ascendTier) || 0) + ' 階・Lv.' + (Number(c.level) || 1) + '</span></div>').join('') + '</div>'
        + '<div class="wdConfirmSum">共分解 ' + list.length + ' 把，獲得：' + MATS.map(([k]) => CORE_MATERIALS[k].name + ' ×' + sum[k]).join('、') + '</div>'
        + '<div class="wdConfirmActions"><button type="button" class="bsBtn bsSlate" data-wd-action="cancel">取消</button><button type="button" class="bsBtn wdRed" data-wd-action="confirm" ' + dis + '>確認分解 ' + list.length + ' 把</button></div>'
        + '</div></div>';
    }

    return '<div class="wdLayout">'
      + '<section class="bsPanel wdLeft"><div class="bsPanelTitle"><h2><i class="bsDiamond"></i>我的武器</h2><span>共 ' + cores.length + ' 把・點選要分解的武器</span></div>'
      + '<div class="wdToolbar">'
      + '<button type="button" class="bsBtn bsSlate" data-wd-action="rare" title="選取所有可分解的稀有武器" ' + dis + '><i class="wdRareDot"></i>全選稀有</button>'
      + '<button type="button" class="bsBtn bsSlate" data-wd-action="duplicates" title="每種武器保留最好的一把：階數 &gt; 稀有度 &gt; Lv" ' + dis + '>全選重複</button>'
      + '<button type="button" class="bsBtn bsSlate" data-wd-action="clear" ' + dis + '>清除選取</button>'
      + '<div class="wdCount">已選 <b>' + list.length + '</b> 把</div></div>'
      + '<div class="wdGrid">' + cards + '</div>'
      + '<div class="wdFoot"><div class="wdLegend">' + Object.values(WEAPON_RARITIES).filter((r) => r.key !== 'common').map((r) => '<span style="--c:' + r.color + '"><i></i>' + esc(r.name) + '</span>').join('') + '</div>'
      + '<span class="wdProtected">已保護 ' + protectedCount + ' 把</span></div></section>'
      + '<aside class="bsPanel wdRight"><div class="bsPanelTitle wdRightHead"><h2><i class="bsDiamond"></i>分解可獲得</h2>' + img('/ui/icons/hammer.png') + '</div>'
      + '<div class="wdPicked"><div class="wdPickedLabel">待分解<b>' + list.length + ' 把武器</b></div>'
      + list.slice(0, 5).map((c) => '<div class="wdMini" style="' + styleOf(c) + '" title="' + esc(WEAPON_DEFS[c.weaponKey]?.name || c.name) + '">' + img(weaponImg(c)) + '</div>').join('')
      + (list.length > 5 ? '<span class="wdMore">+' + (list.length - 5) + '</span>' : '') + '</div>'
      + '<div class="wdRewards">' + MATS.map(([k, a, g]) => '<div class="wdReward" data-wd-reward="' + k + '" style="--a:' + a + ';--g:' + g + '"><div class="wdRewardIcon">' + img('/ui/items/' + k + '.png') + '</div><div class="wdRewardName">' + esc(CORE_MATERIALS[k].name)
        + (k === 'lord_essence' && sum.essenceRefund > 0 ? '<span class="wdRefund">返還</span>' : '') + (k === 'refine_dust' && sum.templateBonus > 0 ? '<span class="wdRefund">外觀補償</span>' : '')
        + '</div><div class="wdAmount"><small>×</small>' + sum[k] + '</div></div>').join('') + '</div>'
      + '<div class="wdNote">' + (sum.essenceRefund || sum.templateBonus
          ? [sum.essenceRefund ? '進階返還精魄 ' + sum.essenceRefund : '', sum.templateBonus ? '高稀有外觀補償微塵 ' + sum.templateBonus : ''].filter(Boolean).join('・')
          : '已進階武器返還 50% 精魄・神話／隱藏外觀補償微塵') + '</div>'
      + marketHtml
      + '<div class="wdStatus' + (error ? ' err' : '') + '" role="status">' + (error ? esc(error) : result ? esc(result) : '裝備中、收藏與初始武器不會被選取') + '</div>'
      + '<button type="button" class="bsBtn wdRed wdAction" data-wd-action="submit" ' + (!list.length || busy() ? 'disabled' : '') + '>' + img('/ui/icons/hammer.png') + (pending ? '分解中…' : '分解 ' + list.length + ' 把') + '</button>'
      + '<div class="wdCaption"><span>!</span>傳說以上需再次確認・分解後無法復原</div>'
      + '</aside>' + confirmHtml + '</div>';
  }

  function submit(confirmed) {
    if (busy() || !isActive()) return;
    const list = selectedList();
    if (!list.length) return;
    if (!confirmed && list.some(dismantleNeedsConfirm)) {
      confirm = { signature: signature(list) };
      error = '';
      render();
      bodyEl.querySelector('[data-wd-action="cancel"]')?.focus({ preventScroll: true });
      return;
    }
    const origins = {};
    for (const c of list) {
      const card = [...bodyEl.querySelectorAll('[data-wd-card]')].find((el) => el.dataset.wdCard === c.id);
      const art = card && card.querySelector('.wdArt');
      if (!art || !card || !bodyEl.querySelector('.wdGrid')) continue;
      const a = art.getBoundingClientRect(), g = bodyEl.querySelector('.wdGrid').getBoundingClientRect();
      if (a.bottom < g.top || a.top > g.bottom) continue;
      origins[c.id] = { x: a.left + a.width / 2, y: a.top + a.height / 2, color: rarityOf(c).color };
    }
    const fallback = bodyEl.querySelector('.wdLeft')?.getBoundingClientRect();
    const requestId = 'wd_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 12);
    pending = { requestId, ids: list.map((c) => c.id), origins, fallback: fallback ? { x: fallback.left + fallback.width / 2, y: fallback.top + fallback.height / 2 } : { x: innerWidth / 3, y: innerHeight / 2 } };
    confirm = null;
    error = '';
    result = '';
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!pending || pending.requestId !== requestId) return;
      pending = null;
      error = '伺服器尚未回應，請確認背包內容後再試';
      if (isActive()) render();
    }, 10000);
    send({ type: 'weapon_dismantle', requestId, coreIds: [...pending.ids], confirmed: !!confirmed });
    render();
  }

  function toggle(id) {
    if (busy() || confirm) return;
    const st = getState(), cores = coresOf(st);
    const c = cores.find((x) => x.id === id);
    if (!c || weaponDismantleProtection(c, cores, st.equippedPlantCoreId)) return;
    playClick?.();
    if (selected.has(id)) selected.delete(id); else selected.add(id);
    error = ''; result = '';
    render();
    if (Date.now() - lastMarketAt > 3000) refreshMarket();
  }

  bodyEl.addEventListener('click', (e) => {
    if (!isActive()) return;
    const fav = e.target.closest('[data-wd-fav]');
    if (fav) {
      e.stopPropagation();
      if (busy()) return;
      const c = coresOf().find((x) => x.id === fav.dataset.wdFav);
      if (!c) return;
      playClick?.();
      const next = c.favorite !== true;
      if (next) selected.delete(c.id);
      favoritePending = c.id;
      error = '';
      clearTimeout(favTimer);
      favTimer = setTimeout(() => { favoritePending = ''; if (isActive()) render(); }, 10000);
      send({ type: 'weapon_favorite', coreId: c.id, favorite: next });
      render();
      return;
    }
    const action = e.target.closest('[data-wd-action]');
    if (action) {
      if (busy() || action.disabled) return;
      const a = action.dataset.wdAction;
      playClick?.();
      if (a === 'cancel') { confirm = null; render(); return; }
      if (a === 'confirm') {
        if (!confirm) return;
        if (signature(selectedList()) !== confirm.signature) { confirm = null; render(); return; }
        submit(true);
        return;
      }
      if (confirm) return;
      if (a === 'submit') { submit(false); return; }
      const st = getState();
      if (a === 'clear') selected.clear();
      else if (a === 'rare' || a === 'duplicates') selected = new Set(selectDismantleWeapons(coresOf(st), st.equippedPlantCoreId, a));
      error = ''; result = '';
      render();
      if (Date.now() - lastMarketAt > 3000) refreshMarket();
      return;
    }
    const card = e.target.closest('[data-wd-card]');
    if (card) toggle(card.dataset.wdCard);
  });

  bodyEl.addEventListener('keydown', (e) => {
    if (!isActive()) return;
    if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('[data-wd-card]')) {
      e.preventDefault();
      e.stopPropagation();
      toggle(e.target.dataset.wdCard);
    }
  });
  window.addEventListener('keydown', (e) => {
    if (!isActive() || !isOpen()) return;
    if (e.key === 'Escape' && confirm) {
      e.preventDefault(); e.stopImmediatePropagation();
      confirm = null; render();
    } else if (confirm && e.key === 'Tab') {
      const buttons = [...bodyEl.querySelectorAll('.wdConfirm button:not(:disabled)')];
      if (!buttons.length) return;
      const i = buttons.indexOf(document.activeElement);
      e.preventDefault();
      buttons[(i + (e.shiftKey ? buttons.length - 1 : 1)) % buttons.length]?.focus();
    }
  }, true);

  function clearFx() {
    for (const t of fxTimers) clearTimeout(t);
    fxTimers.clear();
    for (const l of fxLayers) l.remove();
    fxLayers.clear();
  }

  function playFx(msg, snap) {
    sfx('gachaCrack');
    const level = getWeaponTemplateVfx();
    const reduced = level !== 'full' || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (level === 'off' || !isActive() || !isOpen()) return;
    clearFx();
    const layer = document.createElement('div');
    layer.className = 'wdFxLayer' + (reduced ? ' reduced' : '');
    layer.dataset.wdFx = reduced ? 'reduced' : 'full';
    layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);
    fxLayers.add(layer);

    const origins = (msg.removedIds || []).map((id) => snap.origins[id]).filter(Boolean);
    if (!origins.length) origins.push({ ...snap.fallback, color: '#e8c77d' });
    const shown = origins.slice(0, reduced ? 3 : 8);
    for (const o of shown) {
      const n = reduced ? 3 : 12;
      for (let i = 0; i < n; i++) {
        const p = document.createElement('i');
        const size = 5 + ((i * 7) % 6);
        p.className = 'wdCube';
        p.style.cssText = 'left:' + o.x + 'px;top:' + o.y + 'px;width:' + size + 'px;height:' + size + 'px;background:' + (i % 4 === 0 ? '#fff1c9' : o.color);
        layer.appendChild(p);
        const angle = (i / n) * Math.PI * 2 + Math.random() * .5;
        const dist = (reduced ? 22 : 38) + Math.random() * (reduced ? 18 : 55);
        p.animate([
          { transform: 'translate(-50%,-50%) rotate(0)', opacity: 1 },
          { transform: 'translate(' + Math.cos(angle) * dist + 'px,' + (Math.sin(angle) * dist + 28) + 'px) rotate(' + (i * 47) + 'deg) scale(.35)', opacity: 0 },
        ], { duration: reduced ? 320 : 620, easing: 'cubic-bezier(.2,.7,.4,1)', fill: 'forwards' });
      }
    }
    MATS.forEach(([k], mi) => {
      if (!(msg.rewards?.[k] > 0)) return;
      const target = modal?.querySelector('[data-bs-material="' + k + '"]');
      if (!target) return;
      const tr = target.getBoundingClientRect();
      const n = reduced ? 1 : Math.min(4, Math.max(2, Math.ceil(msg.rewards[k] / 6)));
      for (let i = 0; i < n; i++) {
        const o = origins[(i + mi) % origins.length];
        const el = document.createElement('img');
        el.className = 'wdFly';
        el.src = '/ui/items/' + k + '.png';
        el.alt = '';
        el.style.left = o.x + 'px';
        el.style.top = o.y + 'px';
        layer.appendChild(el);
        const dx = tr.left + tr.width / 2 - o.x, dy = tr.top + tr.height / 2 - o.y;
        el.animate([
          { transform: 'translate(-50%,-50%) scale(.5)', opacity: 0, offset: 0 },
          { transform: 'translate(' + (dx * .35 - 18 + i * 8) + 'px,' + (dy * .35 - 30) + 'px) scale(1.15)', opacity: 1, offset: .4 },
          { transform: 'translate(calc(' + dx + 'px - 50%),calc(' + dy + 'px - 50%)) scale(.55)', opacity: .9, offset: 1 },
        ], { duration: reduced ? 430 : 720, delay: (reduced ? 80 : 220) + i * 65 + mi * 55, easing: 'ease-in-out', fill: 'both' });
      }
    });
    const t = setTimeout(() => { layer.remove(); fxLayers.delete(layer); fxTimers.delete(t); }, reduced ? 950 : 1700);
    fxTimers.add(t);
  }

  return {
    html,
    enter() { refreshMarket(); },
    leave() { confirm = null; clearFx(); },
    reset() { selected.clear(); confirm = null; error = ''; result = ''; clearFx(); },
    onMessage(m) {
      if (m.type === 'weapon_dismantle_market') {
        market = m;
        if (isActive() && isOpen()) render();
      } else if (m.type === 'weapon_favorite_ok') {
        favoritePending = '';
        clearTimeout(favTimer);
        if (m.favorite) selected.delete(m.coreId);
        if (isActive() && isOpen()) render();
      } else if (m.type === 'weapon_dismantle_ok') {
        const snap = pending && pending.requestId === m.requestId ? pending : null;
        if (pending && !snap) return;
        pending = null;
        clearTimeout(timer);
        for (const id of m.removedIds || []) selected.delete(id);
        confirm = null;
        error = '';
        const text = MATS.filter(([k]) => m.rewards?.[k] > 0).map(([k]) => CORE_MATERIALS[k].name + ' ×' + m.rewards[k]).join('、');
        result = '已分解 ' + m.count + ' 把，獲得 ' + text;
        if (isActive() && isOpen()) render();
        else showToast?.(result, 3);
        playFx(m, snap || { origins: {}, fallback: { x: innerWidth / 3, y: innerHeight / 2 } });
      } else if (m.type === 'weapon_dismantle_error') {
        pending = null; favoritePending = '';
        clearTimeout(timer); clearTimeout(favTimer);
        confirm = null;
        error = m.reason || '操作失敗';
        result = '';
        if (isActive() && isOpen()) render();
        else showToast?.(error, 3);
      }
    },
  };
}
