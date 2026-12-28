/* 20261228x UI 核心三畫面樣板：主城 HUD／戰鬥 HUD／防禦塔檢視面板 精簡化 + 共用懸停 Tooltip */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const body = document.body;

  // ---------- 共用 Tooltip ----------
  const tip = document.createElement('div');
  tip.id = 'uiTip';
  tip.className = 'uiTip hidden';
  tip.setAttribute('role', 'tooltip');
  body.appendChild(tip);
  let tipTarget = null;
  function tipTextOf(el) {
    if (!el) return '';
    if (el.hasAttribute('title')) {
      const t = el.getAttribute('title');
      if (t) el.setAttribute('data-ui-tip', t);
      el.removeAttribute('title');
    }
    return el.getAttribute('data-ui-tip') || '';
  }
  function placeTip(el) {
    const r = el.getBoundingClientRect();
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    let x = r.left + r.width / 2 - tw / 2;
    let y = r.bottom + 8;
    if (y + th > window.innerHeight - 6) y = r.top - th - 8;
    x = Math.max(6, Math.min(window.innerWidth - tw - 6, x));
    y = Math.max(6, y);
    tip.style.left = Math.round(x) + 'px';
    tip.style.top = Math.round(y) + 'px';
  }
  function showTip(el) {
    const txt = tipTextOf(el);
    if (!txt || el.classList.contains('hidden')) { hideTip(); return; }
    tipTarget = el;
    tip.textContent = txt;
    tip.classList.remove('hidden');
    placeTip(el);
  }
  function hideTip() { tipTarget = null; tip.classList.add('hidden'); }
  document.addEventListener('pointerover', (e) => {
    const el = e.target && e.target.closest ? e.target.closest('[data-ui-tip],[title]') : null;
    if (el) showTip(el); else if (tipTarget) hideTip();
  }, true);
  document.addEventListener('pointerout', (e) => {
    if (!tipTarget) return;
    const to = e.relatedTarget;
    if (!to || !tipTarget.contains(to)) hideTip();
  }, true);
  document.addEventListener('pointerdown', hideTip, true);
  window.addEventListener('blur', hideTip);

  // ---------- 階段判斷 ----------
  function phaseFlags() {
    const hud = $('hud');
    const hudOn = hud && !hud.classList.contains('hidden');
    const fq = $('floorQuotaRow');
    const hubLike = !!(fq && fq.classList.contains('hidden'));
    const hb = $('hubClassBtn');
    const inHub = !!(hb && !hb.classList.contains('hidden'));
    body.classList.toggle('uiProtoHub', !!(hudOn && hubLike));
    body.classList.toggle('uiProtoHubIdle', !!(hudOn && inHub));
    body.classList.toggle('uiProtoStage', !!(hudOn && !hubLike));
  }

  // ---------- 文字精簡 ----------
  function setText(el, t) { if (el && el.textContent !== t) el.textContent = t; }
  function setTip(el, t) { if (el && t && el.getAttribute('data-ui-tip') !== t) el.setAttribute('data-ui-tip', t); }

  function compactWave() {
    const badge = $('crystalText');
    if (!badge) return;
    const raw = badge.dataset.uiRaw && badge.textContent === badge.dataset.uiShown ? badge.dataset.uiRaw : badge.textContent;
    let out = raw;
    let m;
    if ((m = raw.match(/第\s*(\d+)\s*波\s*\/\s*(\d+)/))) out = 'W ' + m[1] + '/' + m[2];
    else if ((m = raw.match(/第\s*(\d+)\s*波/))) out = 'W ' + m[1];
    else if (/沉睡中/.test(raw)) out = '💤 未連通';
    else if (/已連通/.test(raw)) out = '✅ 已連通';
    else if (/挑戰中/.test(raw)) out = '⚔️ 挑戰中';
    else if (/挑戰成功/.test(raw)) out = '🏆 成功';
    else if (/主城安全島/.test(raw)) out = '🏝️ 主城';
    if (out !== raw) {
      setTip(badge, raw);
      setText(badge, out);
      badge.dataset.uiRaw = raw;
      badge.dataset.uiShown = out;
    }
    // 剩餘怪物
    const info = $('crystalInfo');
    const rem = $('uiRemain');
    const status = document.querySelector('.top-center .tcStatus');
    if (rem && status && rem.parentElement !== status) status.appendChild(rem);
    const rm = info && info.textContent.match(/剩餘怪物：\s*(\d+)\s*\/\s*(\d+)/);
    if (rem) {
      rem.classList.toggle('hidden', !rm || !body.classList.contains('uiProtoStage'));
      if (rm) { setText($('uiRemainText'), rm[1]); setTip(rem, '剩餘怪物 ' + rm[1] + ' / ' + rm[2]); }
    }
    if (info) {
      const t = info.textContent;
      info.classList.toggle('uiRedundant', !!rm);
      setTip(info, t);
    }
  }

  function compactClass() {
    const src = $('slotGunLv');
    const ico = $('slotGunIco');
    if (src) {
      const nm = src.textContent.replace(/\s*Lv\s*\d+\s*$/, '').trim();
      setText($('uiClassName'), nm || '—');
      const lv = (src.textContent.match(/Lv\s*\d+/) || [''])[0];
      setTip($('uiClassRow'), '職業：' + nm + (lv ? ' · ' + lv : ''));
    }
    const dst = $('uiClassIco');
    if (ico && dst && dst.dataset.sig !== ico.innerHTML) { dst.innerHTML = ico.innerHTML; dst.dataset.sig = ico.innerHTML; }
    // 快捷欄職業槽：只留圖示，名稱收進 Tooltip
    const g = $('slotGun');
    if (g && src) setTip(g, (g.getAttribute('title') || (src.textContent + ' [1]')));
  }

  const RIGHT_LABELS = {
    hudProfileBtn: ['👤', '資料', '個人資料／成就 (P)'],
    hudMailBtn: ['📬', '郵件', '郵件箱'],
    hudPlantCoreBtn: ['💎', '魔核', '魔核鑑定・植核・核心材料・塔飾品（限主城）'],
    hudMarketBtn: ['🏪', '市場', '玩家市場（限主城）'],
    roomHallBtn: ['🚪', '大廳', '房間大廳（建房／配對／加入）'],
    hudCopyRoomLinkBtn: ['📋', '邀請', '複製房間邀請連結'],
    settingsBtn: ['', '', '設定 (Esc)'],
  };
  function compactRight() {
    for (const id of Object.keys(RIGHT_LABELS)) {
      const b = $(id);
      if (!b) continue;
      b.classList.add('uiIcoBtn');
      const [ico, lbl, t] = RIGHT_LABELS[id];
      if (!b.dataset.uiTip && !b.getAttribute('data-ui-tip')) setTip(b, b.getAttribute('title') || t);
      if (b.hasAttribute('title')) { setTip(b, b.getAttribute('title')); b.removeAttribute('title'); }
      if (ico && !b.querySelector('.uiBtnIco')) {
        const badge = b.querySelector('.mailBadge');
        b.textContent = '';
        const i = document.createElement('span'); i.className = 'uiBtnIco'; i.textContent = ico;
        const l = document.createElement('span'); l.className = 'uiBtnLbl'; l.textContent = lbl;
        b.appendChild(i); b.appendChild(l);
        if (badge) b.appendChild(badge);
      }
    }
    const ping = $('pingBadge');
    if (ping) {
      const m = ping.textContent.match(/(\d+)/);
      if (m) { const pill = ping.closest('.pill'); setTip(pill, '連線延遲 ' + m[1] + ' ms'); setText(ping, m[1] + 'ms'); }
    }
    const rc = $('hudRoomCodePill');
    if (rc && !rc.dataset.uiShort) { rc.dataset.uiShort = '1'; setTip(rc, '目前房號'); }
    const dt = $('dmgTitleBar');
    if (dt) { const s = dt.querySelector('span:not(.hudIco)'); if (s) setText(s, '傷害'); }
  }

  function moveTowerPill() {
    const ct = $('towerCountText');
    const pill = ct && ct.closest('.pill');
    const left = document.querySelector('#hud .top-left');
    if (pill && left && pill.parentElement !== left) { pill.classList.add('uiTowerPill'); left.appendChild(pill); }
    if (pill) setTip(pill, pill.getAttribute('title') || '防禦塔數量／上限');
  }

  function hideZeroCurrencies() {
    for (const id of ['redDiamondText', 'marketCoinText']) {
      const b = $(id); if (!b) continue;
      const row = b.closest('.row'); if (!row) continue;
      row.classList.toggle('uiZero', !(parseFloat(String(b.textContent).replace(/[^\d.]/g, '')) > 0));
    }
  }

  function compactHotbar() {
    const bl = $('slotBladeLv'); if (bl) setText(bl, '升級錘');
    const cu = $('slotClassUp'); if (cu) { const b = cu.querySelector('.slotStat b'); if (b) setText(b, '技能'); }
    document.querySelectorAll('#buildBar .slotStat.price').forEach((p) => {
      const t = p.textContent.replace(/[$G]/g, '').trim();
      setText(p, t);
    });
    const rm = document.querySelector('#buildBar [data-build="remove"] .slotStat'); if (rm) setText(rm, '+1');
    const rt = document.querySelector('#buildBar [data-build="removeTower"] .slotStat'); if (rt) setText(rt, '拆塔');
  }

  function comboOpenArrow(t) { return /收合/.test(t) ? '▲' : '▼'; }

  // ---------- 防禦塔面板 ----------
  const STAT_ICO = [
    [/傷害/, '⚔️'], [/攻速|速度/, '⚡'], [/射程|範圍/, '🎯'], [/暴擊傷害|暴傷/, '💥'], [/暴擊/, '✨'],
    [/間隔/, '⏱️'], [/濺射/, '💫'], [/緩速/, '❄️'], [/連鎖/, '🔗'], [/產金|結算/, '🪙'], [/血/, '❤️'],
    [/上限|數量|塔數/, '👥'], [/兵種|英雄/, '🛡️'], [/反傷/, '🌵'], [/偵測/, '📡'], [/加成/, '⛏️'], [/時機/, '⏳'], [/等級/, '⭐'],
  ];
  function icoFor(label) { for (const [re, ic] of STAT_ICO) if (re.test(label)) return ic; return '📊'; }

  function compactInspector() {
    const root = $('towerInspector');
    if (!root || root.classList.contains('hidden')) return;
    const card = root.querySelector('.tiCard');
    if (!card || card.dataset.uiProto === '1') return;
    card.dataset.uiProto = '1';
    card.classList.add('uiTi');

    // 標頭
    const head = card.querySelector('.tiHead');
    const title = card.querySelector('.tiTitle');
    if (title) {
      const small = title.querySelector('small');
      if (small) setTip(title, small.textContent.trim());
    }
    const close = card.querySelector('.tiClose');
    if (head && close && !head.querySelector('.uiTiHelp')) {
      const h = document.createElement('button');
      h.type = 'button'; h.className = 'uiTiHelp'; h.textContent = '?';
      const tier = card.querySelector('.tiTierBadge');
      const lv = card.querySelector('.tiLvBadge');
      const desc = title && title.querySelector('small') ? title.querySelector('small').textContent.trim() : '';
      h.setAttribute('data-ui-tip', [lv ? lv.textContent : '', tier ? tier.textContent : '', desc].filter(Boolean).join(' · '));
      head.insertBefore(h, close);
    }
    // 數值格
    card.querySelectorAll('.tiStat').forEach((st) => {
      const lab = st.querySelector('span');
      const val = st.querySelector('b');
      if (!lab || !val || st.querySelector('.uiStatIco')) return;
      const label = lab.textContent.trim();
      const ic = document.createElement('span');
      ic.className = 'uiStatIco'; ic.textContent = icoFor(label);
      st.insertBefore(ic, lab);
      st.setAttribute('data-ui-tip', label + '：' + val.textContent.trim());
    });
    // 科技／星盤加成行 → 小徽章 + Tooltip
    card.querySelectorAll('.techBonusLine, .tiPersonalTech, .tiRefundNote, .auraBuffLine, .warGodLine').forEach((el) => {
      el.setAttribute('data-ui-tip', el.textContent.trim().replace(/\s+/g, ' '));
      el.classList.add('uiChipLine');
    });
    // 分支
    card.querySelectorAll('.tiBranchCard').forEach((bc) => {
      const d = bc.querySelector('.tiBrBody');
      if (d) bc.setAttribute('data-ui-tip', d.textContent.trim());
    });
    card.querySelectorAll('.tiBranchChosen').forEach((bc) => {
      const d = bc.querySelector('.tiBrDesc');
      if (d) bc.setAttribute('data-ui-tip', d.textContent.trim());
    });
    card.querySelectorAll('.tiBranchPreview').forEach((bp) => {
      if (!bp.dataset.uiShort) { bp.dataset.uiShort = '1'; bp.setAttribute('data-ui-tip', bp.textContent.trim().replace(/\s+/g, ' ')); bp.dataset.uiOrig = bp.innerHTML; }
      if (!bp.querySelector('.uiBrPrevShort')) {
        const icons = (bp.dataset.uiOrig.match(/[\p{Extended_Pictographic}⭐]/gu) || []).filter((x) => x !== '⭐').join(' ');
        bp.innerHTML = '<span class="uiBrPrevShort">⭐ Lv.' + ((bp.dataset.uiOrig.match(/Lv\s*(\d+)/) || [0, 3])[1]) + ' 分支 ' + icons + '</span>';
      }
    });
    card.querySelectorAll('.tiComboToggle').forEach((ct) => {
      const arr = ct.querySelector('.tiComboArrow');
      if (arr) setText(arr, comboOpenArrow(arr.textContent));
      ct.setAttribute('data-ui-tip', '相關防禦塔組合效果');
    });
    // 目標優先：2 字
    const shortTp = { first: '最先', last: '最後', strong: '最強', weak: '最弱', close: '最近', near: '最近', air: '空軍', boss: 'Boss' };
    card.querySelectorAll('.tiTargetBtn').forEach((b) => {
      const raw = b.textContent.trim();
      b.setAttribute('data-ui-tip', (b.getAttribute('title') || raw) + '');
      b.removeAttribute('title');
      const s = shortTp[b.dataset.tp];
      const icon = (raw.match(/^\S+/) || [''])[0];
      if (s) b.textContent = icon + ' ' + s;
    });
    const perk = card.querySelector('.tiPrioPerk');
    const tgt = card.querySelector('.tiTargetSec');
    if (perk && tgt) tgt.setAttribute('data-ui-tip', perk.textContent.trim());
    // 升級按鈕
    card.querySelectorAll('.tiUpgradeBtn, .tiMultiUpBtn, .tiRemoveBtn').forEach((b) => {
      const small = b.querySelector('small');
      const full = b.textContent.trim().replace(/\s+/g, ' ');
      b.setAttribute('data-ui-tip', full);
      if (b.dataset.ti === 'upgrade') {
        const m = full.match(/花\s*(\d+)G/);
        const lv = full.match(/Lv\.(\d+)\s*→\s*Lv\.(\d+)/);
        let label;
        if (/已達終極滿階/.test(full)) label = '★ 已滿階';
        else if (m) label = '⬆ 強化 · 🪙 ' + m[1];
        else label = '⬆ 強化鎚升階';
        b.dataset.uiLabel = label;
        const span = document.createElement('span'); span.className = 'uiBtnMain'; span.textContent = label;
        while (b.firstChild) b.removeChild(b.firstChild);
        b.appendChild(span);
        if (lv) { const s2 = document.createElement('span'); s2.className = 'uiBtnSub'; s2.textContent = 'Lv.' + lv[1] + '→' + lv[2]; b.appendChild(s2); }
        b.classList.add('uiShort');
      } else if (b.dataset.ti === 'upgrade_multi') {
        const m = full.match(/直上\s*(Lv\.\d+[^🔨💰]*)/);
        const span = document.createElement('span'); span.className = 'uiBtnMain';
        span.textContent = '⏫ ' + (m ? m[1].trim() : '直上');
        while (b.firstChild) b.removeChild(b.firstChild);
        b.appendChild(span);
        b.classList.add('uiShort');
      } else if (b.dataset.ti === 'upgrade_locked') {
        const span = document.createElement('span'); span.className = 'uiBtnMain';
        span.textContent = '🔒 先選分支';
        while (b.firstChild) b.removeChild(b.firstChild);
        b.appendChild(span);
        b.classList.add('uiShort');
      } else if (b.dataset.ti === 'remove' || b.dataset.ti === 'remove_denied') {
        const m = full.match(/退還\s*\$?(\d+)G/);
        const span = document.createElement('span'); span.className = 'uiBtnMain';
        span.textContent = b.dataset.ti === 'remove_denied' ? '🔒 不可拆' : ('🗑️ ' + (m ? '+🪙 ' + m[1] : '拆除'));
        while (b.firstChild) b.removeChild(b.firstChild);
        b.appendChild(span);
        b.classList.add('uiShort');
      }
    });
    // 底部：把目標優先搬到底部動作列
    const foot = card.querySelector('.tiFoot');
    if (tgt && foot && !foot.querySelector('.tiTargetSec')) {
      foot.insertBefore(tgt, foot.firstChild);
      foot.classList.add('uiFootRow');
    }
  }


  // ---------- 20261228x 追加精簡：戰鬥左側地形／掉落膠囊、突發事件橫幅、互動提示、主城職業鈕、塔面板分頁 ----------
  function compactSideHud() {
    const sd = $('stageSideHud');
    if (!sd) return;
    sd.querySelectorAll('.mapPill').forEach((p) => {
      const cur = p.textContent.trim().replace(/\s+/g, ' ');
      if (p.dataset.uiShown === cur) return;
      const raw = cur;
      let out = raw;
      if (p.classList.contains('randTerrainPill')) {
        out = (raw.match(/[^\s·]+×\d+/g) || []).join('  ');
      } else if (p.classList.contains('dropPill')) {
        out = '🎯 掉落';
      }
      if (out && out !== raw) { p.textContent = out; p.setAttribute('data-ui-tip', raw); p.dataset.uiShown = out; }
      else p.dataset.uiShown = raw;
    });
  }
  function compactEventBanner() {
    const el = $('randomEventBanner');
    if (!el || el.classList.contains('hidden')) return;
    const desc = el.querySelector('.rebDesc');
    const title = el.querySelector('.rebTitle');
    if (desc && title) {
      const full = title.textContent.trim() + '：' + desc.textContent.trim();
      if (el.getAttribute('data-ui-tip') !== full) el.setAttribute('data-ui-tip', full);
      desc.classList.add('uiHideDesc');
      el.classList.add('uiEventShort');
    }
  }
  const PROMPT_SHORT = [
    [/敲碎發光金礦石（剩餘\s*(\d+)\/(\d+)）/, (m) => '💎 [E] 金礦 ' + m[1] + '/' + m[2]],
    [/開啟空投補給箱/, () => '📦 [E] 空投'],
    [/種下難度種子/, () => '🌱 [E] 種子'],
  ];
  function compactPrompt() {
    const el = $('cropPrompt');
    if (!el || el.classList.contains('hidden')) return;
    const cur = el.textContent.trim();
    if (el.dataset.uiShown === cur) return;
    for (const [re, fn] of PROMPT_SHORT) {
      const m = cur.match(re);
      if (m) { const out = fn(m); el.setAttribute('data-ui-tip', cur); el.textContent = out; el.dataset.uiShown = out; return; }
    }
    el.dataset.uiShown = cur;
  }
  function compactHubClass() {
    const hb = $('hubClassBtn');
    if (!hb) return;
    const cur = hb.textContent.trim();
    if (hb.dataset.uiShown === cur) return;
    const m = cur.match(/^🎭\s*職業：\s*(.+)$/);
    if (m) { hb.setAttribute('data-ui-tip', '目前職業：' + m[1] + '（點擊更換）'); hb.textContent = '🎭 ' + m[1]; hb.dataset.uiShown = hb.textContent.trim(); }
    else hb.dataset.uiShown = cur;
  }
  function compactInspectorTabs() {
    const root = $('towerInspector');
    if (!root || root.classList.contains('hidden')) return;
    root.querySelectorAll('.tiTab').forEach((b) => {
      const cur = b.textContent.trim().replace(/\s+/g, ' ');
      if (b.dataset.uiShown === cur) return;
      let out = cur;
      if (/戰鬥設定/.test(cur)) out = '⚔️ 戰鬥';
      else if (/裝備共鳴/.test(cur)) out = cur.replace('裝備共鳴', '裝備');
      if (out !== cur) { b.setAttribute('data-ui-tip', cur); b.textContent = out; }
      b.dataset.uiShown = b.textContent.trim().replace(/\s+/g, ' ');
    });
    root.querySelectorAll('.tiComboToggle').forEach((ct) => {
      const lab = [...ct.childNodes].find((n) => n.nodeType === 3 && /相關防禦塔組合效果/.test(n.textContent));
      if (lab) lab.textContent = lab.textContent.replace(/🔗?\s*相關防禦塔組合效果/, '🔗 組合');
      ct.querySelectorAll('span').forEach((sp) => { if (/相關防禦塔組合效果/.test(sp.textContent)) sp.textContent = sp.textContent.replace(/🔗?\s*相關防禦塔組合效果/, '🔗 組合'); });
    });
    root.querySelectorAll('.tiMultiUpBtn, button').forEach((b) => {
      const sp = b.querySelector('.uiBtnMain');
      if (sp && /分支覺醒/.test(sp.textContent)) sp.textContent = '⭐ 分支';
    });
  }

  let queued = false;
  function run() {
    queued = false;
    try {
      phaseFlags();
      compactWave();
      compactClass();
      compactRight();
      moveTowerPill();
      hideZeroCurrencies();
      compactHotbar();
      compactInspector();
      compactSideHud();
      compactEventBanner();
      compactPrompt();
      compactHubClass();
      compactInspectorTabs();
    } catch (e) { console.warn('ui-proto', e); }
  }
  function schedule() { if (!queued) { queued = true; requestAnimationFrame(run); } }
  const mo = new MutationObserver(schedule);
  mo.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['class'] });
  schedule();
  setInterval(schedule, 500);
})();
