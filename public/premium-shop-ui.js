// 假貨幣商店（第 2 段）前端：商店畫面、確認視窗、紀錄與機率頁。
// 架構：本檔包住 WebSocket 以共用遊戲連線，不修改 game.js；畫面資料全部來自伺服器 premium_shop_state。
// 資料流：開啟商店 → premium_shop_get → 伺服器回目錄、狀態、機率資料 → 玩家確認購買 → premium_shop_buy（action、itemId、qty、seq、catalogVersion）→ 伺服器回結果並更新畫面。
(function () {
  const V = '?v=20261230q';
  const ASSET = '/ui/shop/';
  let sock = null;
  let state = null;
  let catalog = null;
  let probability = null;
  let tab = 'crate';
  let selected = 'ws_ocean_sword';
  let busy = false;
  let pending = null;

  const NativeWS = window.WebSocket;
  function WrappedWS(url, protocols) {
    const ws = protocols === undefined ? new NativeWS(url) : new NativeWS(url, protocols);
    sock = ws;
    ws.addEventListener('message', (ev) => {
      if (typeof ev.data !== 'string') return;
      let m; try { m = JSON.parse(ev.data); } catch { return; }
      if (!m || typeof m.type !== 'string' || !m.type.startsWith('premium_shop_')) return;
      if (m.state) state = m.state;
      if (m.catalog) catalog = m.catalog;
      if (m.probability) probability = m.probability;
      if (m.type === 'premium_shop_result') {
        busy = false;
        const r = m.result || {};
        toast(r.ok ? ('購買完成：' + (r.name || '')) : (r.error || '交易失敗'));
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
  const send = (o) => { if (sock && sock.readyState === 1) sock.send(JSON.stringify(o)); };

  let root = null;
  function toast(text) {
    const el = root && root.querySelector('.psMsg');
    if (!el) return;
    el.textContent = text;
    el.style.display = 'block';
    clearTimeout(toast.t);
    toast.t = setTimeout(() => { el.style.display = 'none'; }, 2600);
  }

  const LEGAL = () => (probability && probability.legalNotice && probability.legalNotice.opportunityText) || '此為機會中獎商品，消費者購買或參與活動不代表即可獲得特定商品';
  const RED_ICON = '<svg width="38" height="38" viewBox="0 0 40 40"><path d="M10 5h20l8 11-18 20L2 16z" fill="#e44858" stroke="#ff9a9f" stroke-width="2"/><path d="M2 16h36M10 5l5 11 5 20 5-20 5-11" fill="none" stroke="#ffc0bd" stroke-width="1.5"/></svg>';
  const SHARD_ICON = '<svg width="32" height="38" viewBox="0 0 40 40"><path d="M22 3 34 16 25 37 7 25 10 12z" fill="#8d77df" stroke="#cbbdff" stroke-width="2"/><path d="M22 3 18 21 7 25m11-4 7 16m-7-16 16-5" fill="none" stroke="#cbbdff" stroke-width="1.5"/></svg>';
  const CHEST = '<svg width="190" height="190" viewBox="0 0 160 160" shape-rendering="crispEdges"><path d="M80 5l5 13 13 5-13 5-5 13-5-13-13-5 13-5z" fill="#ffe39a"/><path d="M22 55h14v-12h88v12h14v78H22z" fill="#0d111a"/><path d="M30 58h12V51h76v7h12v19H30z" fill="#9b6a42"/><path d="M30 82h100v44H30z" fill="#795033"/><path d="M30 70h100v12H30z" fill="#d7ad58"/><path d="M43 51h12v75H43zm62 0h12v75h-12z" fill="#c49b4c"/><path d="M69 68h22v29H69z" fill="#f3d68e"/><path d="M77 76h6v13h-6z" fill="#3b2b25"/><path d="M30 126h100v7H30z" fill="#30251e"/><path d="M18 27h6v-9h5v9h9v5h-9v9h-5v-9h-9zm112 7h5v-7h5v7h7v5h-7v7h-5v-7h-5z" fill="#f3d68e"/></svg>';

  const RARITY = { rare: ['稀有', '#6aa8f0'], epic: ['史詩', '#bf8af5'], legendary: ['傳說', '#f0c040'], mythic: ['神話', '#ff7180'] };
  const DEMO = new Set(['fx_dawn_steps', 'ws_aurora_stick', 'ws_aurora_sword', 'ws_aurora_cannon']);
  function thumbOf(id) {
    const key = id.replace(':', '_');
    const ext = DEMO.has(id) ? 'svg' : 'png';
    return ASSET + 'thumb_' + key + '.' + ext + V;
  }
  const ROT = new Set(['ws_bamboo_stick', 'ws_ocean_sword']);

  function poolItems() { return (probability && probability.crates && probability.crates[0] && probability.crates[0].items) || []; }
  function product(id) { return ((catalog && catalog.products) || []).find((p) => p.id === id) || null; }
  function owns(itemId) {
    if (!state || !state.owned) return false;
    if (itemId.startsWith('skin:')) return state.owned.skins.includes(itemId.slice(5));
    if (itemId.startsWith('mount:')) return state.owned.mounts.includes(itemId.slice(6));
    return state.owned.cosmetics.includes(itemId);
  }

  function header() {
    const w = (state && state.wallet) || { free: 0, paid: 0, total: 0 };
    const earn = (state && state.earn) || { playEarnedToday: 0 };
    const guest = !state || state.guest;
    return '<header><img src="' + ASSET + 'hammer.png' + V + '" style="width:44px;height:44px"><h1>方塊小島・紅鑽商店</h1><span class="test">測試商店：目前不收取真實金錢</span>'
      + '<div class="wallet"><div class="cur">' + RED_ICON + '<div><div class="lab">紅鑽餘額</div><small>' + (guest ? '訪客無法購買' : '免費 ' + fmt(w.free) + '　付費 ' + fmt(w.paid)) + '</small></div><b style="color:#ff8d96">' + (guest ? '—' : fmt(w.total)) + '</b></div>'
      + '<div class="cur"><div><div class="lab">今日戰鬥取得</div><small>每日台北時間 00:00 重置</small></div><b>' + fmt(earn.playEarnedToday) + ' / 600</b></div>'
      + '<div class="cur">' + SHARD_ICON + '<div><div class="lab">外觀碎片</div></div><b>' + fmt(state && state.shards) + '</b></div></div>'
      + '<button class="btn red close" data-close>×</button></header>';
  }

  const TABS = [['boost', '全隊加成'], ['crate', '星光造型箱'], ['exchange', '碎片兌換'], ['collection', '我的收藏'], ['skins', '立體造型'], ['mounts', '坐騎']];
  function nav() {
    const b = (id, label) => '<button class="btn tab ' + (tab === id ? 'gold' : 'slate') + '" data-tab="' + id + '">' + label + '</button>';
    return '<nav>' + TABS.map(([id, l]) => b(id, l)).join('') + '<div class="navright">' + b('history', '交易與開箱紀錄') + b('prob', '機率與保底') + '</div></nav>';
  }

  function boostPanel() {
    const bi = (state && state.boostItems) || { reward: 0, drop: 0 };
    const card = (color, icon, title, sub, desc, buyLabel, id) => '<div class="boost" style="--c:' + color + '"><div class="bhead"><div class="bicon">' + icon + '</div><div><h3>' + title + '</h3><div class="muted">' + sub + '</div></div></div><p>' + desc + '</p><div class="actions">' + buyLabel + '<button class="btn green disabled" disabled>第 3 段開放</button></div></div>';
    const star = '<svg viewBox="0 0 48 48" fill="none" stroke="#f0c040" stroke-width="3" stroke-linejoin="round" stroke-linecap="square"><path d="M24 5l5.5 12 13 1.5-9.5 9 2.5 13L24 34l-11.5 6.5 2.5-13-9.5-9 13-1.5z"/></svg>';
    const drop = '<svg viewBox="0 0 48 48" fill="none" stroke="#6aa8f0" stroke-width="3" stroke-linejoin="round" stroke-linecap="square"><path d="M24 5s13 15 13 24a13 13 0 0 1-26 0C11 20 24 5 24 5z"/><path d="M18 30c0 4 3 6 6 6"/></svg>';
    const gift = '<svg viewBox="0 0 48 48" fill="none" stroke="#bf8af5" stroke-width="3" stroke-linejoin="round" stroke-linecap="square"><path d="M7 17h34v25H7zM4 10h40v8H4zM24 10v32M24 10C14 10 12 3 17 4c4 0 7 6 7 6zm0 0c10 0 12-7 7-6-4 0-7 6-7 6z"/></svg>';
    return '<section class="panel"><div class="title"><h2><i class="dia"></i>全隊加成</h2><span class="muted">房間內最多 4 人共享</span></div>'
      + card('#f0c040', star, '全隊獎勵加倍', '30 分鐘　｜　持有 ' + (bi.reward || 0) + ' / 20', '玩家經驗、怪物與波末金幣、結算鑽石 ×1.5', '<button class="btn slate" data-buy="boost_reward_30">存入背包　50 紅鑽</button>', 'boost_reward_30')
      + card('#6aa8f0', drop, '全隊掉落增加', '30 分鐘　｜　持有 ' + (bi.drop || 0) + ' / 20', '核心素材與種族魔核的期望掉落數量 ×1.5', '<button class="btn slate" data-buy="boost_drop_30">存入背包　50 紅鑽</button>', 'boost_drop_30')
      + '<div class="boost" style="--c:#bf8af5"><div class="bhead"><div class="bicon">' + gift + '</div><div><h3>全隊雙加成組</h3><div class="muted">兩種加成各 1 個　｜　省 10 紅鑽</div></div></div><p>分別存入背包，可分開啟用，兩種加成可同時生效。</p><div class="actions"><button class="btn gold" data-buy="bundle_boost_both">購買組合　90 紅鑽</button></div></div>'
      + '<div class="rules">只在戰鬥階段倒數，主城暫停；<br>2 倍速時倒數也加快 2 倍。<br>同類加成只延長時間、不疊加倍率，每類最多 120 分鐘。<br>加成不會增加紅鑽或造型箱掉落。啟用功能第 3 段開放。</div></section>';
  }

  function pityHtml() {
    const pity = (state && state.pity) || { sinceEpic: 0, sinceMythic: 0 };
    const e = Math.min(10, pity.sinceEpic || 0), m = Math.min(40, pity.sinceMythic || 0);
    return '<div class="pitybox"><div class="pity" style="--c:#bf8af5"><div class="pline"><b>史詩以上保底</b><b>' + e + ' / 10</b></div><div class="bar"><i style="width:' + (e * 10) + '%"></i></div><small>再抽 ' + (10 - e) + ' 次，必定得到史詩以上</small></div>'
      + '<div class="pity" style="--c:#ff7180"><div class="pline"><b>神話保底</b><b>' + m + ' / 40</b></div><div class="bar"><i style="width:' + (m * 2.5) + '%"></i></div><small>再抽 ' + (40 - m) + ' 次，必定得到神話</small></div></div>';
  }

  function cratePanel() {
    const crates = (state && state.crates) || 0;
    const today = (state && state.earn && state.earn.cratesFromVictoryToday) || 0;
    const pv = (src, name) => '<div class="pv"><img src="' + ASSET + src + V + '"><span><em>稀有</em> ' + name + '</span></div>';
    return '<section class="panel"><div class="title"><h2><i class="dia"></i>星光造型箱</h2><button class="btn slate" style="height:36px;padding:0 16px;font-size:17px" data-tab="prob">查看機率與保底</button></div>'
      + '<div class="hero"><div class="heroinfo" style="align-items:center;flex:0 0 210px">' + CHEST + '</div><div class="heroinfo"><h3>每箱開出 1 件永久外觀</h3><p>共 12 件：武器造型、腳步特效、角色造型與坐騎。<br>全部綁定帳號，永久持有。</p></div></div>'
      + '<div class="buy"><button class="btn green" data-buy="crate_cosmetic_s1">單抽　100 紅鑽</button><button class="btn gold" data-buy="crate_cosmetic_s1_x10">十連抽　900 紅鑽（省 100）</button></div>'
      + '<div class="inventory"><div class="actions"><span>背包未開箱：' + crates + ' / 50</span><button class="btn slate disabled" style="flex:none" disabled>開啟 1 箱（第 3 段開放）</button></div><span class="muted">每日首勝送 1 箱，今日勝利已取得 ' + today + ' / 3 箱</span></div>'
      + pityHtml()
      + '<div class="title" style="margin-top:4px"><h2><i class="dia"></i>造型預覽</h2><span class="muted">所有造型皆可免費預覽，不影響武器數值</span></div>'
      + '<div class="previewrow">' + pv('bamboo_crop.png', '青竹・小木棒') + pv('ocean_crop.png', '海藍・劍') + pv('amber_crop.png', '琥珀・手砲') + '</div>'
      + '<div class="muted" style="margin-top:2px">基礎機率（未觸發保底時）</div><div class="ratebar"><i style="width:60%;background:#6aa8f0"></i><i style="width:28%;background:#bf8af5"></i><i style="width:10%;background:#f0c040"></i><i style="width:2%;background:#ff7180"></i></div><div class="legend"><span style="--c:#6aa8f0">稀有 60%</span><span style="--c:#bf8af5">史詩 28%</span><span style="--c:#f0c040">傳說 10%</span><span style="--c:#ff7180">神話 2%</span></div>'
      + '<div class="legal">' + esc(LEGAL()) + '</div></section>';
  }

  function exchangePanel() {
    const shards = (state && state.shards) || 0;
    const items = poolItems();
    const cells = items.map((it) => {
      const c = (RARITY[it.rarity] || ['', '#6aa8f0'])[1];
      const rot = ROT.has(it.id) ? 'transform:rotate(-32deg) scale(1.18)' : '';
      const owned = owns(it.id);
      return '<div class="item ' + (selected === it.id ? 'selected' : '') + '" style="--c:' + c + '" data-pick="' + esc(it.id) + '"><div class="thumb"><img style="' + rot + '" src="' + thumbOf(it.id) + '" alt="' + esc(it.name) + '">' + (DEMO.has(it.id) ? '<span class="demo">示意</span>' : '') + '</div><div class="caption"><b>' + esc(it.name) + '</b><span>' + (owned ? '已擁有' : fmt(it.exchangeShards) + ' 碎片') + '</span></div></div>';
    }).join('');
    const sel = items.find((it) => it.id === selected) || items[0];
    const cost = sel ? sel.exchangeShards : 0;
    const owned = sel ? owns(sel.id) : false;
    return '<section class="panel"><div class="title"><h2><i class="dia"></i>指定造型兌換</h2><span class="muted">持有碎片 ' + fmt(shards) + '</span></div>'
      + '<div class="muted">重複物品會自動轉成碎片，可兌換指定的 1 件物品。</div><div class="ex">' + cells + '</div>'
      + '<div class="selectedbox"><div><b>已選：' + esc(sel ? sel.name : '') + '</b><br><span class="muted">' + (owned ? '已擁有，無法再次兌換' : '兌換後剩餘 ' + fmt(shards - cost) + ' 碎片') + '</span></div><button class="btn slate disabled" disabled>免費預覽（第 3 段）</button><button class="btn green' + (owned ? ' disabled' : '') + '" data-exchange="' + esc(sel ? sel.id : '') + '"' + (owned ? ' disabled' : '') + '>兌換 ' + fmt(cost) + '</button></div>'
      + '<div class="muted">已擁有的物品無法再次兌換；兌換不影響保底進度。</div></section>';
  }

  function mainCombined() { return '<main>' + boostPanel() + cratePanel() + exchangePanel() + '</main>'; }

  const SKIN_NAMES = { default: '探險家', engineer: '重裝方塊工兵', warden: '森林守望者', commander: '植核指揮官', gold_knight: '黃金騎士', shadow_ninja: '暗影忍者', cyber_neon: '霓虹賽博', flame_mage: '火焰法師', frost_lord: '冰霜領主', royal_mecha: '皇家機甲', abyss_dragon: '深淵魔龍', celestial_seraph: '聖光天使' };
  const MOUNT_NAMES = { sky_bird: '蒼穹飛鳥', frost_dragon: '冰霜幼龍', mech_jet: '噴射飛行器', phoenix: '烈焰鳳凰', storm_wolf: '雷霆機甲戰狼', star_bike: '浮空星艦摩托', void_dragon: '虛空星界龍' };

  function directPanel(kind) {
    const ids = kind === 'skin' ? ['skin:cyber_neon', 'skin:frost_lord', 'skin:abyss_dragon'] : ['mount:phoenix', 'mount:storm_wolf'];
    const cards = ids.map((id) => {
      const p = product(id) || { name: id, price: 0 };
      const owned = owns(id);
      return '<div class="card2"><h3>' + esc(p.name) + '</h3><div class="muted">' + (kind === 'skin' ? '角色造型' : '坐騎') + '　純外觀</div><div style="margin-top:auto">' + (owned ? '<div class="ownedTag">已擁有</div>' : '<button class="btn green" data-buy="' + id + '">購買　' + fmt(p.price) + ' 紅鑽</button>') + '</div></div>';
    }).join('');
    return '<main class="second" style="grid-template-columns:1fr"><section class="panel"><div class="title"><h2><i class="dia"></i>' + (kind === 'skin' ? '立體造型' : '坐騎') + '</h2><span class="muted">紅鑽直售；已擁有的物品顯示「已擁有」</span></div><div class="gridCards">' + cards + '</div><div class="legal">' + esc(LEGAL()) + '</div></section></main>';
  }

  function collectionPanel() {
    const owned = (state && state.owned) || { skins: [], mounts: [], cosmetics: [] };
    const pool = poolItems();
    const nameOf = (id) => (pool.find((it) => it.id === id) || {}).name || id;
    const list = (title, arr, map) => '<div class="card2"><h3>' + title + '</h3>' + (arr.length ? arr.map((id) => '<div>' + esc(map(id)) + '</div>').join('') : '<div class="muted">尚未擁有</div>') + '</div>';
    const bi = (state && state.boostItems) || { reward: 0, drop: 0 };
    return '<main class="second" style="grid-template-columns:1fr"><section class="panel"><div class="title"><h2><i class="dia"></i>我的收藏</h2><span class="muted">裝備與卸下第 3 段開放</span></div><div class="gridCards">'
      + list('角色造型', owned.skins || [], (id) => SKIN_NAMES[id] || id)
      + list('坐騎', owned.mounts || [], (id) => MOUNT_NAMES[id] || id)
      + list('武器造型與腳步特效', owned.cosmetics || [], nameOf)
      + '<div class="card2"><h3>背包</h3><div>全隊獎勵加倍 ×' + (bi.reward || 0) + '</div><div>全隊掉落增加 ×' + (bi.drop || 0) + '</div><div>星光造型箱 ×' + ((state && state.crates) || 0) + '</div><div>外觀碎片 ' + fmt(state && state.shards) + '</div></div>'
      + '</div><div class="legal">' + esc(LEGAL()) + '</div></section></main>';
  }

  function historyPanel() {
    const rows = ((state && state.history) || []).slice().reverse().map((h) => {
      const t = h.at ? new Date(h.at).toLocaleString('zh-TW', { hour12: false, timeZone: 'Asia/Taipei' }) : '';
      const cost = h.currency === 'shards' ? fmt(h.cost) + ' 碎片' : fmt(h.cost) + ' 紅鑽';
      return '<tr><td>' + esc(t) + '</td><td>' + esc(({ exchange: '碎片兌換', buy: '購買', daily_gift: '每日禮物', starter_gift: '新手禮物', combat: '戰鬥取得', victory: '勝利取得', crate: '造型箱' })[h.type] || h.type || '') + '</td><td>' + esc(h.name || h.itemId || (({ daily_gift: '每日禮物', starter_gift: '新手禮物：紅鑽與星光造型箱' })[h.type] || '')) + '</td><td>' + esc(h.cost == null ? '' : cost) + '</td><td>' + esc(h.result === 'ok' ? '成功' : (h.result || '')) + '</td></tr>';
    }).join('');
    return '<main class="second" style="grid-template-columns:1fr"><section class="panel"><div class="title"><h2><i class="dia"></i>交易與開箱紀錄</h2><span class="muted">最近 50 筆</span></div><div style="overflow:auto;flex:1"><table class="hist"><thead><tr><th>時間</th><th>類型</th><th>內容</th><th>花費</th><th>結果</th></tr></thead><tbody>' + (rows || '<tr><td colspan="5">尚無紀錄</td></tr>') + '</tbody></table></div><div class="legal">' + esc(LEGAL()) + '</div></section></main>';
  }

  function probPanel() {
    const crate = (probability && probability.crates && probability.crates[0]) || { items: [], rarities: [] };
    const rows = crate.items.map((it) => {
      const [rn, rc] = RARITY[it.rarity] || [it.rarity, '#fff'];
      return '<tr><td>' + esc(it.name) + '</td><td>' + esc(it.typeName) + '</td><td style="color:' + rc + ';font-weight:700">' + esc(rn) + '</td><td>' + it.basePercent + '%</td><td>' + it.epicPityPercent + '%</td><td>' + it.mythicPityPercent + '%</td><td>' + fmt(it.duplicateShards) + '</td><td>' + fmt(it.exchangeShards) + '</td></tr>';
    }).join('');
    const pity = (state && state.pity) || { sinceEpic: 0, sinceMythic: 0 };
    const e = Math.min(10, pity.sinceEpic || 0), m = Math.min(40, pity.sinceMythic || 0);
    const desc = (crate.pity && crate.pity.description) || [];
    return '<main class="second"><section class="panel"><div class="title"><h2><i class="dia"></i>星光造型箱・機率與保底</h2><span class="muted">購買或開箱前皆可查看</span></div>'
      + '<div style="font-size:20px;font-weight:700;display:flex;gap:28px;padding:4px 0"><span style="color:#6aa8f0">稀有 60%</span><span style="color:#bf8af5">史詩 28%</span><span style="color:#f0c040">傳說 10%</span><span style="color:#ff7180">神話 2%</span><span>合計 100%</span></div>'
      + '<table><thead><tr><th>獎項</th><th>類型</th><th>稀有度</th><th>基礎機率</th><th>第 10 抽保底</th><th>第 40 抽保底</th><th>重複轉碎片</th><th>指定兌換碎片</th></tr></thead><tbody>' + rows + '<tr class="sum"><td>合計 12 件</td><td></td><td></td><td>100%</td><td>100%</td><td>100%</td><td></td><td></td></tr></tbody></table>'
      + '<div class="rules" style="margin-top:auto;font-size:17px"><b style="color:#f3d68e">戰鬥取得箱子</b><br>每日首次勝利送 1 箱。一般關卡勝利有 10% 機率掉落 1 箱；無盡模式每完成 10 波判定 1 次。連續 9 次合格判定未掉落，第 10 次必得。<br>每日掉落最多 2 箱，加上首勝箱合計最多 3 箱；台北時間 00:00 重置。</div>'
      + '<div class="legal" style="margin-top:0;font-size:19px">' + esc(LEGAL()) + '</div></section>'
      + '<section class="panel side"><h2><i class="dia"></i>保底說明</h2>'
      + '<div class="pity" style="--c:#bf8af5"><div class="pline"><b>史詩以上保底</b><b>' + e + ' / 10</b></div><div class="bar"><i style="width:' + (e * 10) + '%"></i></div><small>再抽 ' + (10 - e) + ' 次，必定得到史詩以上</small></div>'
      + '<div class="pity" style="--c:#ff7180"><div class="pline"><b>神話保底</b><b>' + m + ' / 40</b></div><div class="bar"><i style="width:' + (m * 2.5) + '%"></i></div><small>再抽 ' + (40 - m) + ' 次，必定得到神話</small></div>'
      + '<div class="block"><h3>第 10 抽保底</h3>' + esc(desc[1] || '') + '</div>'
      + '<div class="block"><h3>第 40 抽保底</h3>' + esc(desc[2] || '') + ' ' + esc(desc[3] || '') + '</div>'
      + '<div class="block">' + esc(desc[5] || '') + ' ' + esc(desc[6] || '') + '</div>'
      + '<button class="btn gold" style="height:52px;font-size:20px;margin-top:auto" data-tab="crate">返回商店</button></section></main>';
  }

  function body() {
    if (tab === 'prob') return probPanel();
    if (tab === 'history') return historyPanel();
    if (tab === 'collection') return collectionPanel();
    if (tab === 'skins') return directPanel('skin');
    if (tab === 'mounts') return directPanel('mount');
    return mainCombined();
  }

  function render() {
    if (!root) return;
    const stage = root.querySelector('#premiumShopStage');
    stage.innerHTML = '<div class="bg"></div><div class="window">' + header() + nav() + body()
      + '<footer><span>購買與開箱限在主城進行；購買前會再次確認商品、數量與扣款後餘額。</span><span>' + esc(LEGAL()) + '</span></footer></div>'
      + '<div class="psMsg"></div><div class="psConfirm" id="psConfirm"></div>';
    fit();
  }

  function fit() {
    const stage = root.querySelector('#premiumShopStage');
    const s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    stage.style.transform = 'translate(-50%,-50%) scale(' + s + ')';
  }

  function ask(itemId, action) {
    if (!state || state.guest) { toast('訪客不能購買，請先登入帳號'); return; }
    const p = product(action === 'exchange' ? 'exchange:' + itemId : itemId);
    if (!p) { toast('沒有這個商品'); return; }
    pending = { itemId: p.id, action, qty: p.qty, name: p.name, price: p.price, currency: p.currency };
    const box = root.querySelector('#psConfirm');
    const bal = p.currency === 'shards' ? (state.shards || 0) : ((state.wallet && state.wallet.total) || 0);
    const unit = p.currency === 'shards' ? '碎片' : '紅鑽';
    box.innerHTML = '<div class="psBox"><b>確認' + (action === 'exchange' ? '兌換' : '購買') + '</b><div>' + esc(p.name) + '</div><div>價格：' + fmt(p.price) + ' ' + unit + '</div><div>' + unit + '餘額：' + fmt(bal) + '　→　' + fmt(bal - p.price) + '</div><div class="actions"><button class="btn slate" data-cancel>取消</button><button class="btn green" data-confirm>確認</button></div></div>';
    box.classList.add('show');
  }

  function confirmBuy() {
    if (!pending || busy) return;
    busy = true;
    send({ type: 'premium_shop_buy', action: pending.action, itemId: pending.itemId, qty: pending.qty, seq: state.nextSeq, catalogVersion: (catalog && catalog.catalogVersion) || state.catalogVersion });
    pending = null;
    root.querySelector('#psConfirm').classList.remove('show');
  }

  function openShop() {
    root.classList.add('open');
    if (document.pointerLockElement) document.exitPointerLock();
    send({ type: 'premium_shop_get' });
    render();
  }
  function closeShop() { root.classList.remove('open'); }
  window.openPremiumShop = openShop; // 主城商店左側入口也使用同一個開啟流程

  function mount() {
    const link = document.createElement('link');
    link.rel = 'stylesheet'; link.href = '/premium-shop-ui.css' + V;
    document.head.appendChild(link);
    root = document.createElement('div');
    root.id = 'premiumShopRoot';
    root.innerHTML = '<div id="premiumShopStage"></div>';
    document.body.appendChild(root);
    root.addEventListener('click', (ev) => {
      const t = ev.target.closest('button,[data-pick]');
      if (!t) return;
      if (t.hasAttribute('data-close')) return closeShop();
      if (t.dataset.tab) { tab = t.dataset.tab; render(); return; }
      if (t.dataset.pick) { selected = t.dataset.pick; render(); return; }
      if (t.dataset.buy) return ask(t.dataset.buy, 'buy');
      if (t.dataset.exchange) return ask(t.dataset.exchange, 'exchange');
      if (t.hasAttribute('data-cancel')) { pending = null; root.querySelector('#psConfirm').classList.remove('show'); return; }
      if (t.hasAttribute('data-confirm')) return confirmBuy();
    });
    window.addEventListener('resize', fit);
    window.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && root.classList.contains('open')) { ev.stopPropagation(); closeShop(); } }, true);

    const market = document.getElementById('hudMarketBtn');
    if (market && !document.getElementById('hudPremiumShopBtn')) {
      const b = document.createElement('button');
      b.id = 'hudPremiumShopBtn'; b.type = 'button'; b.title = '開啟紅鑽商店';
      b.textContent = '紅鑽商店';
      market.insertAdjacentElement('afterend', b);
      b.addEventListener('click', openShop);
    }
    const card = document.querySelector('#join .loginCard');
    if (card && !document.getElementById('premiumRatingBadge')) {
      const badge = document.createElement('div');
      badge.id = 'premiumRatingBadge';
      badge.title = '普遍級';
      badge.innerHTML = '<img src="' + ASSET + 'rating_general.png' + V + '" width="64" height="64" alt="普遍級">';
      card.appendChild(badge);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
