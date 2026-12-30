// 假貨幣商店（第 2–3 段）前端：商店畫面、全隊加成啟用、星光造型箱開箱動畫、收藏與武器造型裝備、HUD 加成顯示。
// 架構：本檔包住 WebSocket 共用遊戲連線，所有餘額、保底、加成倒數與裝備狀態都以伺服器回傳為準。
// 資料流：開啟商店 → premium_shop_get → 購買／開箱／啟用加成／裝備造型皆送至伺服器交易 → 收到結果後更新畫面與開箱動畫。
(function () {
  const V = '?v=20261230s';
  const ASSET = '/ui/shop/';
  let sock = null;
  let state = null;
  let catalog = null;
  let probability = null;
  let roomBoosts = null;
  let roomCode = '';
  let tab = 'crate';
  let selected = 'ws_ocean_sword';
  let busy = false;
  let pending = null;
  let crateAnim = null;

  const NativeWS = window.WebSocket;
  function WrappedWS(url, protocols) {
    const ws = protocols === undefined ? new NativeWS(url) : new NativeWS(url, protocols);
    sock = ws;
    ws.addEventListener('message', (ev) => {
      if (typeof ev.data !== 'string') return;
      let m; try { m = JSON.parse(ev.data); } catch { return; }
      if (!m || typeof m.type !== 'string') return;
      if (m.type === 'room_joined' && m.room && m.room.code) roomCode = m.room.code;
      if (m.type === 'init' && m.room && m.room.code) roomCode = m.room.code;
      if (m.type === 'team_boost_update') {
        if (m.roomCode) roomCode = m.roomCode;
        if (m.boosts) roomBoosts = m.boosts;
        renderHudBoostBar();
        if (root && root.classList.contains('open')) render();
        return;
      }
      if (!m.type.startsWith('premium_shop_')) return;
      if (m.state) {
        state = m.state;
        if (state.roomBoosts) roomBoosts = state.roomBoosts;
        if (state.roomCode) roomCode = state.roomCode;
        renderHudBoostBar();
      }
      if (m.catalog) catalog = m.catalog;
      if (m.probability) probability = m.probability;
      if (m.type === 'premium_shop_result') {
        busy = false;
        const r = m.result || {};
        toast(r.ok ? ('購買完成：' + (r.name || '')) : (r.error || '交易失敗'));
      } else if (m.type === 'premium_shop_crate_result') {
        busy = false;
        const r = m.result || {};
        if (r.ok && Array.isArray(r.draws)) startCrateAnim(r);
        else toast(r.error || '開箱失敗');
      } else if (m.type === 'premium_shop_equip_result') {
        busy = false;
        const r = m.result || {};
        if (r.ok) {
          const note = r.action === 'unequip_cosmetic' ? '已卸下造型' : ('已裝備：' + (r.name || '') + (r.hasAsset === false ? '（素材製作中，暫用預設外觀）' : ''));
          toast(note);
        } else toast(r.error || '裝備失敗');
      } else if (m.type === 'premium_shop_boost_result') {
        busy = false;
        const r = m.result || {};
        if (r.boosts) { roomBoosts = r.boosts; renderHudBoostBar(); }
        if (r.ok) {
          toast('全隊加成已啟用！');
        } else if (r.code === 'version_mismatch' && pending && pending.kind === 'boost') {
          // 規格 5.4：另一位玩家剛啟用同類加成，彈出延長確認
          askBoost(pending.boostType, pending.source, true, r.ownerName || '隊友');
          return;
        } else {
          toast(r.error || '啟用失敗');
        }
      }
      if (root && root.classList.contains('open')) render();
    });
    return ws;
  }
  WrappedWS.prototype = NativeWS.prototype;
  WrappedWS.CONNECTING = NativeWS.CONNECTING; WrappedWS.OPEN = NativeWS.OPEN; WrappedWS.CLOSING = NativeWS.CLOSING; WrappedWS.CLOSED = NativeWS.CLOSED;
  window.WebSocket = WrappedWS;

  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => Number(n || 0).toLocaleString('en-US');
  const fmtMs = (ms) => {
    const s = Math.max(0, Math.ceil((Number(ms) || 0) / 1000));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return m + ':' + String(r).padStart(2, '0');
  };
  const send = (o) => { if (sock && sock.readyState === 1) sock.send(JSON.stringify(o)); };

  let root = null;
  let hudBar = null;

  function toast(text) {
    const el = root && root.querySelector('.psMsg');
    if (!el) return;
    el.textContent = text;
    el.style.display = 'block';
    clearTimeout(toast.t);
    toast.t = setTimeout(() => { el.style.display = 'none'; }, 2800);
  }

  function renderHudBoostBar() {
    if (!hudBar) return;
    const rb = roomBoosts;
    const rActive = rb && rb.reward && rb.reward.remainingMs > 0;
    const dActive = rb && rb.drop && rb.drop.remainingMs > 0;
    if (!rActive && !dActive) { hudBar.style.display = 'none'; return; }
    const parts = [];
    if (rActive) parts.push('<span class="psHudChip reward">⭐ 獎勵 ×1.5　' + fmtMs(rb.reward.remainingMs) + '</span>');
    if (dActive) parts.push('<span class="psHudChip drop">💧 掉落 ×1.5　' + fmtMs(rb.drop.remainingMs) + '</span>');
    if (rb.paused) parts.push('<span class="psHudPaused">主城暫停</span>');
    hudBar.innerHTML = parts.join('');
    hudBar.style.display = 'flex';
  }

  const LEGAL = () => (probability && probability.legalNotice && probability.legalNotice.opportunityText) || '此為機會中獎商品，消費者購買或參與活動不代表即可獲得特定商品';
  const RED_ICON = '<svg width="38" height="38" viewBox="0 0 40 40"><path d="M10 5h20l8 11-18 20L2 16z" fill="#e44858" stroke="#ff9a9f" stroke-width="2"/><path d="M2 16h36M10 5l5 11 5 20 5-20 5-11" fill="none" stroke="#ffc0bd" stroke-width="1.5"/></svg>';
  const SHARD_ICON = '<svg width="32" height="38" viewBox="0 0 40 40"><path d="M22 3 34 16 25 37 7 25 10 12z" fill="#8d77df" stroke="#cbbdff" stroke-width="2"/><path d="M22 3 18 21 7 25m11-4 7 16m-7-16 16-5" fill="none" stroke="#cbbdff" stroke-width="1.5"/></svg>';
  const CHEST = '<svg width="190" height="190" viewBox="0 0 160 160" shape-rendering="crispEdges"><path d="M80 5l5 13 13 5-13 5-5 13-5-13-13-5 13-5z" fill="#ffe39a"/><path d="M22 55h14v-12h88v12h14v78H22z" fill="#0d111a"/><path d="M30 58h12V51h76v7h12v19H30z" fill="#9b6a42"/><path d="M30 82h100v44H30z" fill="#795033"/><path d="M30 70h100v12H30z" fill="#d7ad58"/><path d="M43 51h12v75H43zm62 0h12v75h-12z" fill="#c49b4c"/><path d="M69 68h22v29H69z" fill="#f3d68e"/><path d="M77 76h6v13h-6z" fill="#3b2b25"/><path d="M30 126h100v7H30z" fill="#30251e"/><path d="M18 27h6v-9h5v9h9v5h-9v9h-5v-9h-9zm112 7h5v-7h5v7h7v5h-7v7h-5v-7h-5z" fill="#f3d68e"/></svg>';

  const RARITY = { rare: ['稀有', '#6aa8f0'], epic: ['史詩', '#bf8af5'], legendary: ['傳說', '#f0c040'], mythic: ['神話', '#ff7180'] };
  const THUMB = {
    ws_bamboo_stick: ['thumb_ws_bamboo_stick.png', 0], ws_ocean_sword: ['thumb_ws_ocean_sword.png', 0],
    ws_amber_cannon: ['thumb_ws_amber_cannon.png', 0], fx_dawn_steps: ['thumb_fx_dawn_steps.svg', 1],
    'skin:flame_mage': ['thumb_skin_flame_mage.png', 0], ws_aurora_stick: ['thumb_ws_aurora_stick.svg', 1],
    ws_aurora_sword: ['thumb_ws_aurora_sword.svg', 1], ws_aurora_cannon: ['thumb_ws_aurora_cannon.svg', 1],
    'skin:royal_mecha': ['thumb_skin_royal_mecha.png', 0], 'mount:star_bike': ['thumb_mount_star_bike.png', 0],
    'skin:celestial_seraph': ['thumb_skin_celestial_seraph.png', 0], 'mount:void_dragon': ['thumb_mount_void_dragon.png', 0],
  };
  const WEAPON_NAMES = { wooden_stick: '小木棒', dragon_sword: '劍', demon_cannon: '手砲' };

  function pool() { return probability && probability.crates && probability.crates[0]; }
  function isOwned(id) {
    if (!state || !state.owned) return false;
    if (id.startsWith('skin:')) return state.owned.skins.includes(id.slice(5));
    if (id.startsWith('mount:')) return state.owned.mounts.includes(id.slice(6));
    return state.owned.cosmetics.includes(id);
  }
  function allPoolOwned() {
    const pl = pool();
    return !!(pl && Array.isArray(pl.items) && pl.items.length > 0 && pl.items.every((it) => isOwned(it.id)));
  }

  function tabsHtml() {
    const list = [['crate', '星光造型箱'], ['skins', '角色造型'], ['mounts', '坐騎'], ['collection', '我的收藏'], ['prob', '機率與保底'], ['history', '紀錄']];
    return '<nav>' + list.map(([id, label]) => '<button class="btn tab ' + (tab === id ? 'gold' : 'slate') + '" data-tab="' + id + '">' + label + '</button>').join('') + '</nav>';
  }

  function headerHtml() {
    const w = (state && state.wallet) || { free: 0, paid: 0, total: 0 };
    const earn = (state && state.earn) || { playEarnedToday: 0 };
    const guest = !state || state.guest;
    return '<header><img src="' + ASSET + 'hammer.png' + V + '" style="width:44px;height:44px"><h1>方塊小島・紅鑽商店</h1><span class="test">測試商店：目前不收取真實金錢</span>'
      + '<div class="wallet"><div class="cur">' + RED_ICON + '<div><div class="lab">紅鑽餘額</div><small>' + (guest ? '訪客無法購買' : '免費 ' + fmt(w.free) + '　付費 ' + fmt(w.paid)) + '</small></div><b style="color:#ff8d96">' + (guest ? '—' : fmt(w.total)) + '</b></div>'
      + '<div class="cur"><div><div class="lab">今日戰鬥取得</div><small>每日台北時間 00:00 重置</small></div><b>' + fmt(earn.playEarnedToday) + ' / 600</b></div>'
      + '<div class="cur">' + SHARD_ICON + '<div><div class="lab">外觀碎片</div></div><b>' + fmt(state && state.shards) + '</b></div></div>'
      + '<button class="btn red close" data-close>×</button></header>' + tabsHtml();
  }

  function boostPanel() {
    const bi = (state && state.boostItems) || { reward: 0, drop: 0 };
    const saved = (state && state.savedBoostMs) || { reward: 0, drop: 0 };
    const rb = roomBoosts || (state && state.roomBoosts) || {};
    const statusLine = (t) => {
      const info = rb[t];
      if (!info || !(info.remainingMs > 0)) return '<span class="muted">目前未啟用</span>';
      return '<span style="color:#86efac;font-weight:700">生效中 ' + fmtMs(info.remainingMs) + (rb.paused ? '（主城暫停）' : '') + (info.ownerName ? '・' + esc(info.ownerName) : '') + '</span>';
    };
    const card = (color, icon, title, type, buyId, desc) => {
      const have = bi[type] || 0;
      const sv = saved[type] || 0;
      return '<div class="boost" style="--c:' + color + '"><div class="bhead"><div class="bicon">' + icon + '</div><div><h3>' + title + '</h3>'
        + '<div class="muted">30 分鐘｜背包 ' + have + ' / 20｜' + statusLine(type) + '</div></div></div>'
        + '<p>' + desc + '</p><div class="actions">'
        + '<button class="btn slate" data-buy="' + buyId + '">存入背包　50 紅鑽</button>'
        + '<button class="btn green' + (have > 0 ? '' : ' disabled') + '" data-boost-bag="' + type + '"' + (have > 0 ? '' : ' disabled') + '>啟用背包（' + have + '）</button>'
        + '</div><div class="actions" style="margin-top:6px">'
        + '<button class="btn gold" data-boost-buy="' + type + '">購買並啟用　50 紅鑽</button>'
        + (sv > 0 ? '<button class="btn green" data-boost-saved="' + type + '">啟用剩餘 ' + fmtMs(sv) + '</button>' : '')
        + '</div></div>';
    };
    const star = '<svg viewBox="0 0 48 48" fill="none" stroke="#f0c040" stroke-width="3" stroke-linejoin="round" stroke-linecap="square"><path d="M24 5l5.5 12 13 1.5-9.5 9 2.5 13L24 34l-11.5 6.5 2.5-13-9.5-9 13-1.5z"/></svg>';
    const drop = '<svg viewBox="0 0 48 48" fill="none" stroke="#6aa8f0" stroke-width="3" stroke-linejoin="round" stroke-linecap="square"><path d="M24 5s13 15 13 24a13 13 0 0 1-26 0C11 20 24 5 24 5z"/><path d="M18 30c0 4 3 6 6 6"/></svg>';
    const gift = '<svg viewBox="0 0 48 48" fill="none" stroke="#bf8af5" stroke-width="3" stroke-linejoin="round" stroke-linecap="square"><rect x="8" y="18" width="32" height="24"/><path d="M6 12h36v6H6zM24 12v30M18 12c-5 0-6-6 0-6 4 0 6 6 6 6s2-6 6-6c6 0 5 6 0 6"/></svg>';
    return '<section class="panel"><div class="title"><h2><i class="dia"></i>全隊共享加成</h2><span class="muted">最多 4 人共享</span></div>'
      + card('#f0c040', star, '全隊獎勵加倍', 'reward', 'boost_reward_30', '玩家經驗、打怪與波末金幣、收成鑽石 ×1.5')
      + card('#6aa8f0', drop, '全隊掉落增加', 'drop', 'boost_drop_30', '核心素材與種族魔核的期望掉落數量 ×1.5')
      + '<div class="boost" style="--c:#bf8af5"><div class="bhead"><div class="bicon">' + gift + '</div><div><h3>全隊雙加成組</h3><div class="muted">兩種加成各 1 個　｜　省 10 紅鑽</div></div></div>'
      + '<p>分別存入背包，或直接一次同時啟用兩種全隊加成。</p><div class="actions">'
      + '<button class="btn slate" data-buy="bundle_boost_both">存入背包　90 紅鑽</button>'
      + '<button class="btn gold" data-boost-buy="both">購買並啟用　90 紅鑽</button>'
      + '</div></div>'
      + '<div class="rules">只在戰鬥階段倒數，主城暫停；2 倍速時倒數加快 2 倍。<br>同類加成只延長時間、不疊加倍率，每類最多 120 分鐘。<br>加成不會增加紅鑽或造型箱掉落；最後一人離開房間或伺服器重啟時，剩餘時間退回原啟用者。</div></section>';
  }

  function pityHtml() {
    const pity = (state && state.pity) || { sinceEpic: 0, sinceMythic: 0 };
    const e = Math.min(10, pity.sinceEpic || 0), m = Math.min(40, pity.sinceMythic || 0);
    return '<div class="pitybox"><div class="pity" style="--c:#bf8af5"><div class="pline"><b>史詩以上保底</b><b>' + e + ' / 10</b></div><div class="bar"><i style="width:' + (e * 10) + '%"></i></div><small>再抽 ' + (10 - e) + ' 次，必定得到史詩以上</small></div>'
      + '<div class="pity" style="--c:#ff7180"><div class="pline"><b>神話保底</b><b>' + m + ' / 40</b></div><div class="bar"><i style="width:' + (m * 2.5) + '%"></i></div><small>再抽 ' + (40 - m) + ' 次，必定得到神話</small></div></div>';
  }

  function cratePanel() {
    const crates = state ? state.crates : 0;
    const today = state && state.earn ? state.earn.cratesFromVictoryToday : 0;
    const can1 = crates >= 1 && (!state || state.inHub !== false);
    const can10 = crates >= 10 && (!state || state.inHub !== false);
    return '<section class="panel"><div class="title"><h2><i class="dia"></i>星光造型箱</h2><button class="btn slate" style="height:36px;padding:0 16px;font-size:17px" data-tab="prob">機率與保底</button></div>'
      + '<div class="hero"><div class="heroinfo" style="align-items:center;flex:0 0 210px">' + CHEST + '</div><div class="heroinfo"><h3>每箱開出 1 件永久外觀</h3><p>共 12 件：武器造型、腳步特效、角色造型與坐騎。<br>全部綁定帳號，永久持有。</p></div></div>'
      + '<div class="buy"><button class="btn green" data-buy="crate_cosmetic_s1">買 1 箱　100 紅鑽</button><button class="btn gold" data-buy="crate_cosmetic_s1_x10">買 10 箱　900 紅鑽（省 100）</button></div>'
      + '<div class="inventory"><div class="actions"><span>背包未開箱：<b>' + crates + '</b> / 50</span>'
      + '<button class="btn green' + (can1 ? '' : ' disabled') + '" style="flex:none" data-open-crate="1"' + (can1 ? '' : ' disabled') + '>開啟 1 箱</button>'
      + '<button class="btn gold' + (can10 ? '' : ' disabled') + '" style="flex:none" data-open-crate="10"' + (can10 ? '' : ' disabled') + '>十連開</button>'
      + '</div><span class="muted">每日首勝送 1 箱，今日勝利已取得 ' + today + ' / 3 箱（開箱限主城進行）</span></div>'
      + pityHtml()
      + '<div class="legal">' + esc(LEGAL()) + '</div></section>';
  }

  function exchangePanel() {
    const pl = pool();
    const items = (pl && pl.items) || [];
    const shards = state ? state.shards : 0;
    const sel = items.find((i) => i.id === selected) || items[0];
    const cells = items.map((it) => {
      const col = (RARITY[it.rarity] || ['', '#6aa8f0'])[1];
      const [img, demo] = THUMB[it.id] || ['', 0];
      const owned = isOwned(it.id);
      return '<div class="item' + (sel && sel.id === it.id ? ' selected' : '') + '" style="--c:' + col + '" data-pick="' + esc(it.id) + '">'
        + '<div class="thumb">' + (img ? '<img src="' + ASSET + img + V + '" alt="">' : '') + (demo ? '<span class="demo">示意</span>' : '') + '</div>'
        + '<div class="caption"><b>' + esc(it.name) + '</b><span>' + (owned ? '已擁有' : fmt(it.exchangeShards) + ' 碎') + '</span></div></div>';
    }).join('');
    const owned = sel && isOwned(sel.id);
    const cost = sel ? sel.exchangeShards : 0;
    return '<section class="panel"><div class="title"><h2><i class="dia"></i>指定造型兌換</h2><span class="muted">持有碎片 ' + fmt(shards) + '</span></div>'
      + '<div class="muted">重複物品會自動轉成碎片，可兌換指定的 1 件物品。</div><div class="ex">' + cells + '</div>'
      + '<div class="selectedbox"><div><b>已選：' + esc(sel ? sel.name : '') + '</b><br><span class="muted">' + (owned ? '已擁有，無法再次兌換' : '兌換後剩餘 ' + fmt(shards - cost) + ' 碎片') + '</span></div>'
      + '<button class="btn green' + (owned ? ' disabled' : '') + '" data-exchange="' + esc(sel ? sel.id : '') + '"' + (owned ? ' disabled' : '') + '>兌換 ' + fmt(cost) + '</button></div>'
      + '<div class="muted">已擁有的物品無法再次兌換；兌換不影響保底進度。</div></section>';
  }

  const SKIN_NAMES = { default: '經典指揮官', cyber_neon: '霓虹賽博', frost_lord: '冰霜領主', abyss_dragon: '深淵魔龍', flame_mage: '火焰法師', royal_mecha: '皇家機甲', celestial_seraph: '聖光天使' };
  const MOUNT_NAMES = { sky_bird: '蒼穹飛鳥', frost_dragon: '冰霜幼龍', mech_jet: '噴射飛行器', phoenix: '烈焰鳳凰', storm_wolf: '雷霆機甲戰狼', star_bike: '浮空星艦摩托', void_dragon: '虛空星界龍' };

  function directPanel(kind, title) {
    const prods = ((catalog && catalog.products) || []).filter((p) => p.kind === kind);
    const cards = prods.map((p) => {
      const owned = isOwned((kind === 'skin' ? 'skin:' : 'mount:') + p.ref);
      const note = kind === 'mount' ? '所有坐騎移動速度統一 ×1.45、高度 4.0' : '永久外觀，不影響戰鬥數值';
      return '<div class="card2"><h3>' + esc(p.name) + '</h3><div class="muted">' + note + '</div>'
        + '<div class="actions"><button class="btn ' + (owned ? 'slate disabled' : 'green') + '" data-buy="' + esc(p.id) + '"' + (owned ? ' disabled' : '') + '>'
        + (owned ? '已擁有' : ('購買　' + fmt(p.price) + ' 紅鑽')) + '</button></div></div>';
    }).join('');
    return '<main class="second" style="grid-template-columns:1fr"><section class="panel"><div class="title"><h2><i class="dia"></i>' + title + '</h2><span class="muted">所有外觀皆不影響戰力</span></div>'
      + '<div class="gridCards">' + cards + '</div></section></main>';
  }

  function collectionPanel() {
    const owned = (state && state.owned) || { skins: [], mounts: [], cosmetics: [] };
    const eq = (state && state.equipped) || { weapons: {}, footsteps: '' };
    const metaMap = (state && state.cosmeticMeta) || {};
    const bi = (state && state.boostItems) || { reward: 0, drop: 0 };
    const saved = (state && state.savedBoostMs) || { reward: 0, drop: 0 };

    const cosRows = (owned.cosmetics || []).map((id) => {
      const m = metaMap[id] || { id, name: id, type: 'weapon_skin', weaponKey: '', hasAsset: true };
      const isEq = m.type === 'footsteps' ? eq.footsteps === id : (m.weaponKey && eq.weapons && eq.weapons[m.weaponKey] === id);
      const slot = m.type === 'footsteps' ? 'footsteps' : m.weaponKey;
      const tag = m.hasAsset === false ? ' <span class="psWipTag">素材製作中</span>' : '';
      const sub = m.type === 'weapon_skin' ? ('適用武器：' + (WEAPON_NAMES[m.weaponKey] || m.weaponKey)) : '角色腳步特效';
      const btn = isEq
        ? '<button class="btn slate" style="flex:none;padding:6px 12px" data-unequip-slot="' + esc(slot) + '">卸下</button>'
        : '<button class="btn green" style="flex:none;padding:6px 12px" data-equip-cos="' + esc(id) + '" data-equip-wk="' + esc(m.weaponKey || '') + '">裝備</button>';
      return '<div class="psColRow"><div><b>' + esc(m.name) + '</b>' + tag + '<div class="muted" style="font-size:12px">' + esc(sub) + '</div></div>' + btn + '</div>';
    }).join('');

    const list = (title, arr, map) => '<div class="card2"><h3>' + title + '</h3>' + (arr.length ? arr.map((id) => '<div>' + esc(map(id)) + '</div>').join('') : '<div class="muted">尚未擁有</div>') + '</div>';
    return '<main class="second" style="grid-template-columns:1fr"><section class="panel"><div class="title"><h2><i class="dia"></i>我的收藏</h2><span class="muted">新武器造型可於此直接裝備或卸下，其他玩家也看得到</span></div><div class="gridCards">'
      + '<div class="card2" style="grid-column:span 2"><h3>新武器造型與特效</h3>' + (cosRows || '<div class="muted">尚未擁有，可透過星光造型箱或碎片兌換取得</div>') + '</div>'
      + list('角色造型', owned.skins || [], (id) => SKIN_NAMES[id] || id)
      + list('坐騎（速度統一 ×1.45）', owned.mounts || [], (id) => MOUNT_NAMES[id] || id)
      + '<div class="card2"><h3>背包道具</h3><div>全隊獎勵加倍：' + (bi.reward || 0) + ' / 20' + (saved.reward ? '（退回剩餘 ' + fmtMs(saved.reward) + '）' : '') + '</div>'
      + '<div>全隊掉落增加：' + (bi.drop || 0) + ' / 20' + (saved.drop ? '（退回剩餘 ' + fmtMs(saved.drop) + '）' : '') + '</div>'
      + '<div>星光造型箱：' + (state ? state.crates : 0) + ' / 50</div></div></div></section></main>';
  }

  function probPanel() {
    const pl = pool();
    const rars = (pl && pl.rarities) || [];
    const items = (pl && pl.items) || [];
    const p = (state && state.pity) || { sinceEpic: 0, sinceMythic: 0 };
    const rRows = rars.map((r) => '<tr><td style="color:' + (RARITY[r.id] || ['', '#fff'])[1] + '">' + esc(r.name) + '</td><td>' + r.basePercent + '%</td><td>' + r.epicPityPercent + '%</td><td>' + r.mythicPityPercent + '%</td><td>' + r.duplicateShards + '</td><td>' + fmt(r.exchangeShards) + '</td></tr>').join('');
    const iRows = items.map((it) => '<tr><td>' + esc(it.name) + '</td><td>' + esc(it.typeName) + '</td><td style="color:' + (RARITY[it.rarity] || ['', '#fff'])[1] + '">' + (RARITY[it.rarity] || [it.rarity])[0] + '</td><td>' + it.basePercent + '%</td><td>' + it.duplicateShards + '</td><td>' + fmt(it.exchangeShards) + '</td></tr>').join('');
    return '<main class="second"><section class="panel"><div class="title"><h2><i class="dia"></i>機率與保底說明</h2><span class="muted">內容池版本 v' + (pl ? pl.poolVersion : 1) + '</span></div>'
      + '<table><thead><tr><th>稀有度</th><th>基礎機率</th><th>第 10 抽保底</th><th>第 40 抽保底</th><th>重複碎片</th><th>兌換碎片</th></tr></thead><tbody>' + rRows + '</tbody></table>'
      + '<div class="muted">目前保底進度：史詩以上 ' + (p.sinceEpic || 0) + ' / 10（再 ' + Math.max(0, 10 - (p.sinceEpic || 0)) + ' 抽必得）　｜　神話 ' + (p.sinceMythic || 0) + ' / 40（再 ' + Math.max(0, 40 - (p.sinceMythic || 0)) + ' 抽必得）</div>'
      + '<div class="rules">戰鬥掉落：每日首次勝利送 1 箱；一般關卡勝利或無盡每 10 波有 10% 機率掉 1 箱，連續 10 次未掉必得 1 箱；掉落每天最多 2 箱，連同每日首勝每天最多 3 箱。掉落加成不影響造型箱掉落率。</div>'
      + '<div class="legal">' + esc(LEGAL()) + '</div></section>'
      + '<section class="panel"><div class="title"><h2><i class="dia"></i>完整內容（共 12 件）</h2><span class="muted">全部綁定帳號</span></div>'
      + '<table><thead><tr><th>物品</th><th>類型</th><th>稀有度</th><th>單件機率</th><th>重複碎片</th><th>兌換</th></tr></thead><tbody>' + iRows + '</tbody></table></section></main>';
  }

  function historyPanel() {
    const list = ((state && state.history) || []).slice().reverse();
    const rows = list.map((h) => {
      const t = h.at ? h.at.slice(0, 19).replace('T', ' ') : '';
      const amt = h.type === 'open_crate' ? ('開 ' + (h.count || 1) + ' 箱' + (h.shardsGained ? '／+' + h.shardsGained + ' 碎片' : ''))
        : h.type === 'boost_refund' ? ('退回 ' + (h.refundedMs ? fmtMs(h.refundedMs) : h.refundedKind))
        : (h.currency === 'shards' ? ('-' + fmt(h.cost) + ' 碎片') : (h.cost ? ('-' + fmt(h.cost) + ' 紅鑽') : (h.red ? ('+' + fmt(h.red) + ' 紅鑽') : (h.crates ? ('+' + h.crates + ' 箱') : '—'))));
      return '<tr><td>' + esc(t) + '</td><td>' + esc(h.type || '') + '</td><td>' + esc(h.name || h.boostType || h.reason || h.itemId || '') + '</td><td>' + esc(amt) + '</td><td>' + esc(h.result || 'ok') + '</td></tr>';
    }).join('');
    return '<main class="second" style="grid-template-columns:1fr"><section class="panel"><div class="title"><h2><i class="dia"></i>交易與取得紀錄</h2><span class="muted">最近 ' + list.length + ' 筆</span></div>'
      + (rows ? '<table><thead><tr><th>時間</th><th>類型</th><th>項目</th><th>變動</th><th>狀態</th></tr></thead><tbody>' + rows + '</tbody></table>' : '<div class="muted">目前還沒有紀錄</div>')
      + '</section></main>';
  }

  function bodyHtml() {
    if (tab === 'crate') return '<main class="main">' + boostPanel() + cratePanel() + exchangePanel() + '</main>';
    if (tab === 'skins') return directPanel('skin', '角色造型直購');
    if (tab === 'mounts') return directPanel('mount', '坐騎直購');
    if (tab === 'collection') return collectionPanel();
    if (tab === 'prob') return probPanel();
    return historyPanel();
  }

  function renderCrateAnimHtml() {
    if (!crateAnim) return '';
    const r = crateAnim.result;
    const shown = crateAnim.revealed;
    const cards = (r.draws || []).map((d, idx) => {
      const col = (RARITY[d.rarity] || ['', '#6aa8f0'])[1];
      const rarName = (RARITY[d.rarity] || [d.rarity])[0];
      const vis = idx < shown;
      const badge = d.duplicate ? ('重複 → +' + d.shards + ' 碎片') : '新獲得！';
      const wip = d.hasAsset === false ? '（素材製作中）' : '';
      return '<div class="psDrawCard' + (vis ? ' show' : '') + '" style="--c:' + col + '">'
        + '<div class="psDrawRar" style="color:' + col + '">' + esc(rarName) + (d.pityTriggered ? '・保底' : '') + '</div>'
        + '<div class="psDrawName">' + esc(d.name) + esc(wip) + '</div>'
        + '<div class="psDrawSub">' + esc(badge) + '</div></div>';
    }).join('');
    const done = shown >= (r.draws || []).length;
    return '<div id="psCrateOverlay" class="show"><div class="psCrateBox">'
      + '<h3>星光造型箱開箱結果（×' + (r.count || 1) + '）</h3>'
      + '<div class="psDrawGrid">' + cards + '</div>'
      + (r.shardsGained ? '<div class="muted" style="margin-top:8px">本次重複物品共轉換 +' + fmt(r.shardsGained) + ' 造型碎片</div>' : '')
      + '<div class="actions" style="margin-top:14px">'
      + (done ? '<button class="btn green" data-crate-close>確認收下</button>' : '<button class="btn slate" data-crate-skip>跳過動畫</button>')
      + '</div></div></div>';
  }

  function startCrateAnim(result) {
    stopCrateAnim();
    const total = (result.draws || []).length;
    const totalMs = total > 1 ? 4000 : 2500;
    const stepMs = Math.max(200, Math.floor(totalMs / Math.max(1, total)));
    crateAnim = { result, revealed: 0, timer: null };
    render();
    crateAnim.timer = setInterval(() => {
      if (!crateAnim) return;
      crateAnim.revealed++;
      if (crateAnim.revealed >= total) {
        clearInterval(crateAnim.timer);
        crateAnim.timer = null;
      }
      render();
    }, stepMs);
  }

  function stopCrateAnim() {
    if (crateAnim && crateAnim.timer) clearInterval(crateAnim.timer);
    crateAnim = null;
  }

  function render() {
    const stage = root && root.querySelector('#premiumShopStage');
    if (!stage) return;
    // 使用第二段確認過的樣板結構，保留第三段的交易與開箱功能。
    stage.innerHTML = '<div class="bg"></div><div class="window">' + headerHtml() + bodyHtml()
      + '<footer><span>購買與開箱限在主城進行；購買前會再次確認商品、數量與扣款後餘額。</span><span>' + esc(LEGAL()) + '</span></footer></div>'
      + '<div class="psMsg"></div><div class="psConfirm" id="psConfirm"><div class="psBox"><h3 id="psCTitle"></h3><div id="psCBody"></div>'
      + '<div class="actions"><button class="btn slate" data-cancel>取消</button><button class="btn green" data-confirm>確認</button></div></div></div>'
      + renderCrateAnimHtml();
    fit();
  }

  function fit() {
    const stage = root && root.querySelector('#premiumShopStage');
    if (!stage) return;
    const s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    // CSS 將舞台左上角放在畫面中央，translate 再把舞台移回中央。
    stage.style.transform = 'translate(-50%,-50%) scale(' + s + ')';
  }

  function showConfirm(title, bodyHtmlStr) {
    root.querySelector('#psCTitle').textContent = title;
    root.querySelector('#psCBody').innerHTML = bodyHtmlStr;
    root.querySelector('#psConfirm').classList.add('show');
  }

  function askBuy(itemId, action) {
    if (busy || !state || !catalog) return;
    if (state.guest) return toast('訪客不能購買，請先登入帳號');
    const id = action === 'exchange' ? ('exchange:' + itemId) : itemId;
    const p = (catalog.products || []).find((x) => x.id === id);
    if (!p) return;
    pending = { kind: 'trade', action, itemId: p.id, qty: p.qty };
    const unit = p.currency === 'shards' ? '造型碎片' : '紅鑽';
    const warn = p.kind === 'crate' && allPoolOwned() ? '<br><b style="color:#f59e0b">提醒：你已集滿本箱全部 12 件物品，開箱獲得的物品都會轉為碎片。</b>' : '';
    showConfirm('確認' + (action === 'exchange' ? '兌換' : '購買'),
      '項目：<b>' + esc(p.name) + '</b><br>花費：<b>' + fmt(p.price) + ' ' + unit + '</b>' + warn + '<br><span class="muted">' + esc(LEGAL()) + '</span>');
  }

  function askOpenCrate(count) {
    if (busy || !state) return;
    if (state.guest) return toast('訪客不能開啟造型箱，請先登入帳號');
    if (state.inHub === false) return toast('造型箱限在主城開啟');
    if ((state.crates || 0) < count) return toast('星光造型箱數量不足');
    pending = { kind: 'open_crate', count };
    const warn = allPoolOwned() ? '<br><b style="color:#f59e0b">提醒：你已集滿全部 12 件物品，開出的物品將全數轉為造型碎片。</b>' : '';
    showConfirm('確認開啟星光造型箱',
      '將消耗 <b>' + count + '</b> 個星光造型箱（剩餘 ' + Math.max(0, (state.crates || 0) - count) + ' 個）。' + warn + '<br><span class="muted">' + esc(LEGAL()) + '</span>');
  }

  function askBoost(boostType, source, forceExtend = false, conflictOwner = '') {
    if (busy || !state) return;
    if (state.guest) return toast('訪客不能啟用全隊加成，請先登入帳號');
    const rb = roomBoosts || (state && state.roomBoosts) || {};
    const pCount = rb.playerCount || 1;
    const types = boostType === 'both' ? ['reward', 'drop'] : [boostType];
    const activeConflict = types.find((t) => rb[t] && rb[t].remainingMs > 0);
    const isExtend = forceExtend || !!activeConflict;
    const expectedVersions = {};
    for (const t of types) expectedVersions[t] = (rb[t] && rb[t].version) || 0;
    const ownerLabel = conflictOwner || (activeConflict && rb[activeConflict] && rb[activeConflict].ownerName) || '隊友';

    pending = {
      kind: 'boost',
      boostType,
      source,
      extend: isExtend,
      expectedVersion: types.length === 1 ? expectedVersions[types[0]] : undefined,
      expectedVersions,
    };
    const label = boostType === 'both' ? '全隊雙加成（獎勵＋掉落）' : (boostType === 'reward' ? '全隊獎勵加倍' : '全隊掉落增加');
    const costLine = source === 'buy' ? ('花費：<b>' + (boostType === 'both' ? 90 : 50) + ' 紅鑽</b>並立即啟用')
      : (source === 'saved' ? '使用先前退回的剩餘時間（免費）' : '消耗背包道具 1 個（+30 分鐘）');
    const extLine = isExtend ? ('<br><b style="color:#fde047">' + esc(ownerLabel) + ' 已啟用同類加成，是否確認延長 30 分鐘？（上限 120 分鐘）</b>') : '';
    showConfirm(isExtend ? '確認延長全隊加成' : '確認啟用全隊加成',
      '項目：<b>' + esc(label) + '</b><br>' + costLine + '<br>目前房內人數：<b>' + pCount + ' 人</b>（全隊共享，僅於戰鬥階段倒數）' + extLine);
  }

  function confirmAction() {
    if (!pending || !state || busy) return;
    busy = true;
    root.querySelector('#psConfirm').classList.remove('show');
    if (pending.kind === 'trade') {
      send({ type: 'premium_shop_buy', action: pending.action, itemId: pending.itemId, qty: pending.qty, seq: state.nextSeq, catalogVersion: state.catalogVersion });
    } else if (pending.kind === 'open_crate') {
      send({ type: 'premium_shop_open_crate', count: pending.count, seq: state.nextSeq, poolVersion: state.poolVersion || 1 });
    } else if (pending.kind === 'boost') {
      send({
        type: 'premium_shop_boost_activate',
        boostType: pending.boostType,
        source: pending.source,
        roomCode: roomCode || (state && state.roomCode) || '',
        seq: state.nextSeq,
        catalogVersion: state.catalogVersion,
        extend: !!pending.extend,
        expectedVersion: pending.expectedVersion,
        expectedVersions: pending.expectedVersions,
      });
    }
    if (pending.kind !== 'boost') pending = null;
  }

  function openShop(initialTab) {
    if (typeof initialTab === 'string') tab = initialTab;
    root.classList.add('open');
    if (document.pointerLockElement) document.exitPointerLock();
    render();
    send({ type: 'premium_shop_get' });
  }
  function closeShop() {
    stopCrateAnim();
    root.classList.remove('open');
  }
  window.__openPremiumShop = openShop;
  window.openPremiumShop = () => openShop(); // 主城商店左側入口與右上角共用開啟流程

  function mount() {
    const link = document.createElement('link');
    link.rel = 'stylesheet'; link.href = '/premium-shop-ui.css' + V;
    document.head.appendChild(link);
    root = document.createElement('div');
    root.id = 'premiumShopRoot';
    root.innerHTML = '<div id="premiumShopStage"></div>';
    document.body.appendChild(root);

    hudBar = document.createElement('div');
    hudBar.id = 'psHudBoostBar';
    document.body.appendChild(hudBar);

    root.addEventListener('click', (ev) => {
      const t = ev.target.closest('button,[data-pick]');
      if (!t) return;
      if (t.hasAttribute('data-close')) return closeShop();
      if (t.hasAttribute('data-crate-skip')) {
        if (crateAnim) {
          if (crateAnim.timer) { clearInterval(crateAnim.timer); crateAnim.timer = null; }
          crateAnim.revealed = (crateAnim.result.draws || []).length;
          render();
        }
        return;
      }
      if (t.hasAttribute('data-crate-close')) { stopCrateAnim(); render(); return; }
      if (t.dataset.tab) { tab = t.dataset.tab; render(); return; }
      if (t.dataset.pick) { selected = t.dataset.pick; render(); return; }
      if (t.dataset.buy) return askBuy(t.dataset.buy, 'buy');
      if (t.dataset.exchange) return askBuy(t.dataset.exchange, 'exchange');
      if (t.dataset.openCrate) return askOpenCrate(Number(t.dataset.openCrate));
      if (t.dataset.boostBag) return askBoost(t.dataset.boostBag, 'bag');
      if (t.dataset.boostBuy) return askBoost(t.dataset.boostBuy, 'buy');
      if (t.dataset.boostSaved) return askBoost(t.dataset.boostSaved, 'saved');
      if (t.dataset.equipCos) {
        if (busy) return;
        busy = true;
        send({ type: 'premium_shop_equip', action: 'equip_cosmetic', skinId: t.dataset.equipCos, weaponKey: t.dataset.equipWk || undefined });
        return;
      }
      if (t.dataset.unequipSlot) {
        if (busy) return;
        busy = true;
        send({ type: 'premium_shop_equip', action: 'unequip_cosmetic', slot: t.dataset.unequipSlot });
        return;
      }
      if (t.hasAttribute('data-cancel')) { pending = null; root.querySelector('#psConfirm').classList.remove('show'); return; }
      if (t.hasAttribute('data-confirm')) return confirmAction();
    });
    window.addEventListener('resize', fit);
    window.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && root.classList.contains('open')) { ev.stopPropagation(); closeShop(); } }, true);

    const market = document.getElementById('hudMarketBtn');
    if (market && !document.getElementById('hudPremiumShopBtn')) {
      const b = document.createElement('button');
      b.id = 'hudPremiumShopBtn'; b.type = 'button'; b.title = '開啟紅鑽商店';
      b.textContent = '紅鑽商店';
      market.insertAdjacentElement('afterend', b);
      b.addEventListener('click', () => openShop());
    }
    const card = document.querySelector('#join .loginCard');
    if (card && !document.getElementById('premiumRatingBadge')) {
      const badge = document.createElement('div');
      badge.id = 'premiumRatingBadge';
      badge.title = '普遍級';
      badge.innerHTML = '<img src="' + ASSET + 'rating_general.png' + V + '" width="64" height="64" alt="普遍級">';
      card.appendChild(badge);
    }

    // 鐵匠鋪入口：在鐵匠裝備頁加上武器造型快捷按鈕，點了直接開「我的收藏」
    const obs = new MutationObserver(() => {
      const bsHeader = document.querySelector('#shopModal .shopHeader, #blacksmithModal .modalHead, .pcForgeHead');
      if (bsHeader && !bsHeader.querySelector('.psBlacksmithSkinBtn')) {
        const sb = document.createElement('button');
        sb.type = 'button';
        sb.className = 'psBlacksmithSkinBtn';
        sb.textContent = '🎨 武器造型（我的收藏）';
        sb.addEventListener('click', () => openShop('collection'));
        bsHeader.appendChild(sb);
      }
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
