// 20261228y 方塊小島 Pixel UI v2 核心三畫面樣板控制器
// - 統一像素 Hover Tooltip
// - 主城 / 戰鬥狀態切換（主城隱藏傷害榜與重複職業膠囊）
// - 右上頂條（房號 + Ping）＋固定格距像素圖示鈕（與傷害榜共處垂直 Flex 容器絕不重疊）
// - 底部快捷列三段式排版 + 13 座 3D 塔縮圖 + 零系統 Emoji
(function () {
  const $ = (id) => document.getElementById(id);
  const ico = (name, cls = 'px-ico') => '<img class="' + cls + '" src="/ui/icons/' + name + '.png" alt="" />';
  const stripEm = (s) => String(s || '').replace(/[\p{Extended_Pictographic}\u2600-\u27BF\uFE0F]/gu, '').replace(/\s+/g, ' ').trim();

  // ---------- 1. 像素 Hover Tooltip ----------
  const tip = document.createElement('div');
  tip.className = 'uiTip hidden';
  tip.setAttribute('role', 'tooltip');
  document.body.appendChild(tip);

  let tipTarget = null;
  function showTip(el, x, y) {
    const txt = el.getAttribute('data-ui-tip');
    if (!txt) { hideTip(); return; }
    tipTarget = el;
    tip.textContent = txt;
    tip.classList.remove('hidden');
    moveTip(x, y);
  }
  function moveTip(x, y) {
    if (tip.classList.contains('hidden')) return;
    const pad = 12, w = tip.offsetWidth || 200, h = tip.offsetHeight || 40;
    let lx = x + 14, ly = y + 16;
    if (lx + w + pad > window.innerWidth) lx = Math.max(pad, x - w - 14);
    if (ly + h + pad > window.innerHeight) ly = Math.max(pad, y - h - 14);
    tip.style.left = lx + 'px';
    tip.style.top = ly + 'px';
  }
  function hideTip() { tipTarget = null; tip.classList.add('hidden'); }

  document.addEventListener('pointermove', (e) => {
    const el = e.target && e.target.closest ? e.target.closest('[data-ui-tip]') : null;
    if (el) {
      if (el !== tipTarget) showTip(el, e.clientX, e.clientY);
      else moveTip(e.clientX, e.clientY);
    } else if (tipTarget) hideTip();
  }, { passive: true });
  document.addEventListener('pointerdown', hideTip, { passive: true });
  document.addEventListener('scroll', hideTip, { passive: true, capture: true });

  function promoteTitleToTip(el, fallback) {
    if (!el) return;
    const t = el.getAttribute('title');
    if (t) { el.setAttribute('data-ui-tip', stripEm(t)); el.removeAttribute('title'); }
    else if (fallback && !el.getAttribute('data-ui-tip')) el.setAttribute('data-ui-tip', fallback);
  }

  // ---------- 2. 一次性結構整理：右上頂條 + 像素按鈕列 ----------
  let topRightBuilt = false;
  function setupTopRight() {
    if (topRightBuilt) return;
    const tr = document.querySelector('#hud .panel.top-right');
    if (!tr) return;
    topRightBuilt = true;

    const infoBar = document.createElement('div');
    infoBar.className = 'pxTopInfoBar';

    const btnRow = document.createElement('div');
    btnRow.className = 'pxBtnRow';

    const killsPill = $('killsText')?.closest('.pill');
    const onlinePill = $('onlineText')?.closest('.pill');
    const towerPill = $('towerCountText')?.closest('.pill');
    const pingPill = $('pingBadge')?.closest('.pill');
    const roomCodePill = $('hudRoomCodePill');
    const copyBtn = $('hudCopyRoomLinkBtn');

    if (killsPill) {
      killsPill.classList.add('pxBattleStat');
      promoteTitleToTip(killsPill, '擊殺怪物數');
      const hi = killsPill.querySelector('.hudIco');
      if (hi) hi.innerHTML = ico('skull', 'px-ico px-ico-sm');
      infoBar.appendChild(killsPill);
    }
    if (towerPill) {
      towerPill.classList.add('pxBattleStat');
      promoteTitleToTip(towerPill, '防禦塔數量 / 上限');
      const hi = towerPill.querySelector('.hudIco');
      if (hi) hi.innerHTML = ico('turret', 'px-ico px-ico-sm');
      infoBar.appendChild(towerPill);
    }
    if (onlinePill) {
      promoteTitleToTip(onlinePill, '目前在線人數');
      const hi = onlinePill.querySelector('.hudIco');
      if (hi) hi.innerHTML = ico('players', 'px-ico px-ico-sm');
      infoBar.appendChild(onlinePill);
    }
    if (roomCodePill) {
      promoteTitleToTip(roomCodePill, '目前房間代碼');
      infoBar.appendChild(roomCodePill);
    }
    if (copyBtn) {
      promoteTitleToTip(copyBtn, '複製房間邀請連結');
      copyBtn.innerHTML = ico('copy', 'px-ico px-ico-sm');
      infoBar.appendChild(copyBtn);
    }
    if (pingPill) {
      promoteTitleToTip(pingPill, '伺服器連線延遲');
      infoBar.appendChild(pingPill);
    }

    const btnSpecs = [
      { id: 'roomHallBtn', ico: 'room', lbl: '大廳', tip: '房間大廳（建房 / 配對 / 加入）' },
      { id: 'hudProfileBtn', ico: 'profile', lbl: '資料', tip: '個人資料 / 成就 / 熟練度 (P)' },
      { id: 'hudPlantCoreBtn', ico: 'plant_core', lbl: '植核', tip: '魔核鑑定 / 王牌植核（限主城）' },
      { id: 'hudMarketBtn', ico: 'market', lbl: '市場', tip: '玩家市場（限主城）' },
      { id: 'hudMailBtn', ico: 'mail', lbl: '郵件', tip: '開啟郵件箱' },
      { id: 'settingsBtn', ico: 'gear', lbl: '設定', tip: '系統設定 (Esc)' },
    ];
    for (const sp of btnSpecs) {
      const b = $(sp.id);
      if (!b) continue;
      b.classList.add('pxIcoBtn');
      promoteTitleToTip(b, sp.tip);
      const badge = b.querySelector('.mailBadge');
      b.innerHTML = ico(sp.ico, 'px-ico') + '<span class="pxBtnLbl">' + sp.lbl + '</span>';
      if (badge) b.appendChild(badge);
      btnRow.appendChild(b);
    }

    tr.querySelectorAll('.statPills').forEach((s) => s.classList.add('pxMovedEmpty'));
    tr.prepend(btnRow);
    tr.prepend(infoBar);
  }

  // ---------- 3. 左上狀態欄 + 職業列可點擊 ----------
  let leftSetupDone = false;
  function setupTopLeft() {
    if (leftSetupDone) return;
    const tl = document.querySelector('#hud .panel.top-left');
    if (!tl) return;
    leftSetupDone = true;

    const map = [
      ['[data-ico="heart"]', 'heart'],
      ['[data-ico="coin"]', 'coin'],
      ['[data-ico="red_diamond"]', 'red_diamond'],
      ['[data-ico="tile_add"]', 'tile'],
    ];
    for (const [sel, name] of map) {
      const el = tl.querySelector(sel);
      if (el) el.innerHTML = ico(name, 'px-ico');
    }
    tl.querySelectorAll('[title]').forEach((el) => promoteTitleToTip(el));

    const classRow = $('uiClassRow');
    if (classRow) {
      classRow.setAttribute('data-ui-tip', '目前職業（在主城點擊可切換職業）');
      classRow.addEventListener('click', (e) => {
        if (!document.body.classList.contains('uiProtoHub')) return;
        e.stopPropagation();
        const hb = $('hubClassBtn');
        if (hb) hb.click();
      });
    }

    const cIco = document.querySelector('#hud .top-center [data-ico="crystal"]');
    if (cIco) cIco.innerHTML = ico('core', 'px-ico');
    const tIco = document.querySelector('#hud #dmgBoard [data-ico="trophy"]');
    if (tIco) tIco.innerHTML = ico('trophy', 'px-ico px-ico-sm');
    const dBar = $('dmgTitleBar');
    if (dBar) promoteTitleToTip(dBar, '按 Tab 或點擊切換：玩家總傷 / 我的砲台');
  }

  // ---------- 4. 動態同步 HUD（無系統 Emoji） ----------
  let lastClassText = '';
  let lastSpeedText = '';
  let lastCrystalRaw = '';

  function syncHud() {
    setupTopRight();
    setupTopLeft();

    const hud = $('hud');
    if (!hud || hud.classList.contains('hidden')) return;

    const fq = $('floorQuotaRow');
    const autoN = $('autoNextToggle');
    const crystalTxt = ($('crystalText')?.textContent || '').trim();
    const isStage = (fq && !fq.classList.contains('hidden'))
      || (autoN && !autoN.classList.contains('hidden'))
      || /W\s*\d+|第\s*\d+\s*波|怪物進攻|波次|休整/.test(crystalTxt);
    document.body.classList.toggle('uiProtoHub', !isStage);
    document.body.classList.toggle('uiProtoStage', isStage);

    const rdVal = Number(($('redDiamondText')?.textContent || '0').replace(/[^0-9.-]/g, ''));
    $('redDiaRow')?.classList.toggle('uiZero', !rdVal);
    const mcVal = Number(($('marketCoinText')?.textContent || '0').replace(/[^0-9.-]/g, ''));
    $('marketCoinRow')?.classList.toggle('uiZero', !mcVal);

    const wTxt = stripEm($('weaponText')?.textContent || $('slotGunLv')?.textContent || '劍士');
    const shortClass = wTxt.replace(/\s*Lv\.?\d+.*$/i, '').trim() || '劍士';
    if (shortClass !== lastClassText) {
      lastClassText = shortClass;
      const clsIcoName = /盾/.test(shortClass) ? 'shield_class' : (/工|扳/.test(shortClass) ? 'wrench_class' : 'sword_class');
      const ucIco = $('uiClassIco');
      if (ucIco) ucIco.innerHTML = ico(clsIcoName, 'px-ico');
      const ucName = $('uiClassName');
      if (ucName && ucName.textContent !== shortClass) ucName.textContent = shortClass;
      const gunIco = $('slotGunIco');
      if (gunIco) gunIco.innerHTML = ico(clsIcoName, 'px-ico px-ico-lg');
    }

    const pb = $('pingBadge');
    if (pb && /^Ping\s+/i.test(pb.textContent || '')) {
      pb.textContent = pb.textContent.replace(/^Ping\s+/i, '');
    }

    const ct = $('crystalText');
    if (ct && isStage) {
      const raw = stripEm(ct.textContent || '');
      if (raw && (raw !== lastCrystalRaw || !ct.querySelector('img.px-ico'))) {
        let shortW = raw;
        const m = raw.match(/第\s*(\d+)\s*(?:\/\s*(\d+))?\s*波/) || raw.match(/(?:W\s*)?(\d+)\s*\/\s*(\d+)/i);
        if (m) shortW = 'W ' + m[1] + (m[2] ? '/' + m[2] : '');
        else if (/沉睡|準備|已連通/.test(raw)) shortW = '備戰待命';
        else if (/無盡/.test(raw)) shortW = raw.slice(0, 10);
        lastCrystalRaw = shortW;
        ct.innerHTML = ico('wave', 'px-ico px-ico-sm') + '<span>' + shortW + '</span>';
      }
      const rem = $('uiRemain');
      const tcStatus = document.querySelector('#hud .top-center .tcStatus');
      if (rem && tcStatus && rem.parentElement !== tcStatus) {
        tcStatus.insertBefore(rem, tcStatus.querySelector('.coreRow') || null);
      }
    }

    if (autoN && !autoN.dataset.pxIco) {
      autoN.dataset.pxIco = '1';
      promoteTitleToTip(autoN, '[G] 自動下一波開關');
      const img = document.createElement('img');
      img.className = 'px-ico px-ico-sm';
      img.src = '/ui/icons/auto_next.png';
      img.alt = '';
      autoN.prepend(img);
    }

    const dt = $('dmgTotal');
    if (dt && dt.textContent && dt.textContent.includes('全隊總傷害：')) {
      dt.textContent = dt.textContent.replace('全隊總傷害：', '');
    }

    syncHotbar();
    syncBuildBar();
    syncStageSideHud();
    syncCodexBtn();
    for (const pid of ['seedPrompt', 'hubPrompt', 'towerPrompt']) {
      const pe = $(pid);
      if (pe && !pe.classList.contains('hidden')) {
        const w = document.createTreeWalker(pe, NodeFilter.SHOW_TEXT); let n;
        while ((n = w.nextNode())) { const c = stripEm(n.nodeValue); if (c !== n.nodeValue) n.nodeValue = c; }
      }
    }
  }

  function syncHotbar() {
    const hb = $('hotbar');
    if (!hb) return;
    hb.querySelectorAll('.slot[title]').forEach((s) => promoteTitleToTip(s));

    const bladeIco = $('slotBladeIco');
    if (bladeIco && !bladeIco.querySelector('img')) bladeIco.innerHTML = ico('hammer', 'px-ico px-ico-lg');

    const clsUpIco = document.querySelector('#slotClassUp .slotIco');
    if (clsUpIco && !clsUpIco.querySelector('img')) clsUpIco.innerHTML = ico('skill_up', 'px-ico px-ico-lg');

    const buildIco = document.querySelector('#slotBuild .slotIco');
    if (buildIco && !buildIco.querySelector('img')) buildIco.innerHTML = ico('build', 'px-ico px-ico-lg');

    const invIco = document.querySelector('#slotInv .slotIco');
    if (invIco && !invIco.querySelector('img')) invIco.innerHTML = ico('backpack', 'px-ico px-ico-lg');
    const slotInv = $('slotInv');
    if (slotInv && !slotInv.querySelector('.slotStat')) {
      const st = document.createElement('span');
      st.className = 'slotStat';
      st.innerHTML = '<b>背包</b>';
      slotInv.appendChild(st);
    }

    const gunLv = $('slotGunLv');
    if (gunLv && gunLv.textContent) {
      const clean = stripEm(gunLv.textContent).replace(/\s*Lv\.?\d+.*$/i, '').trim();
      if (clean && gunLv.textContent !== clean) gunLv.textContent = clean;
    }

    const spdTxt = ($('speedText')?.textContent || '1x').trim();
    const spdIco = $('slotSpeedIco');
    if (spdIco && (spdTxt !== lastSpeedText || !spdIco.querySelector('img'))) {
      lastSpeedText = spdTxt;
      const isFast = /2|3|4/.test(spdTxt);
      spdIco.innerHTML = ico(isFast ? 'speed_2x' : 'speed_1x', 'px-ico px-ico-lg');
    }
  }

  function syncBuildBar() {
    const bb = $('buildBar');
    if (!bb || bb.classList.contains('hidden')) return;
    bb.querySelectorAll('.bslot').forEach((btn) => {
      promoteTitleToTip(btn);
      const bKey = btn.dataset.build;
      const slotIco = btn.querySelector('.slotIco');
      if (!slotIco || !bKey) return;
      if (['mg','ice','cannon','barracks','spikes','sniper','aura','tesla','sky_cannon','flamethrower','charm','miner','summoner'].includes(bKey)) {
        const want = '/ui/towers/' + bKey + '.png';
        const curImg = slotIco.querySelector('img.pxTowerThumb');
        if (!curImg || curImg.getAttribute('src') !== want) {
          slotIco.innerHTML = '<img class="pxTowerThumb" src="' + want + '" alt="" />';
        }
      } else if (bKey === 'tile' || bKey === 'floor') {
        if (!slotIco.querySelector('img')) slotIco.innerHTML = ico('tile', 'px-ico');
      } else if (bKey === 'removeTower' || bKey === 'remove') {
        if (!slotIco.querySelector('img')) slotIco.innerHTML = ico('btn_remove', 'px-ico');
      }
    });
  }

  function syncStageSideHud() {
    const sd = $('stageSideHud');
    if (!sd || sd.classList.contains('hidden')) return;
    sd.querySelectorAll('.mapPill').forEach((p) => {
      const raw = p.textContent || '';
      if (p.dataset.pxRaw === raw && p.querySelector('img.px-ico')) return;
      promoteTitleToTip(p, stripEm(raw));

      if (p.id === 'stageDropPill' || p.classList.contains('dropPill')) {
        const txt = stripEm(raw).replace(/^主打掉落[:：]?\s*/, '');
        const shortTxt = txt.length > 10 ? ('掉落：' + txt.split('/').length + '塔專屬') : txt;
        p.innerHTML = ico('drop_target', 'px-ico px-ico-sm') + '<span>' + shortTxt + '</span>';
        p.dataset.pxRaw = p.textContent || '';
        return;
      }
      if (p.id === 'randomTerrainHud' || p.classList.contains('randTerrainPill')) {
        const pairs = [
          { re: /超頻\s*[×x]?\s*(\d+)/, ico: 'stat_spd', tip: '超頻格' },
          { re: /高地\s*[×x]?\s*(\d+)/, ico: 'buff_highland', tip: '高地格' },
          { re: /沼澤\s*[×x]?\s*(\d+)/, ico: 'buff_curse', tip: '沼澤格' },
          { re: /金礦\s*[×x]?\s*(\d+)/, ico: 'buff_ore', tip: '金礦格' },
        ];
        const chips = [];
        for (const pr of pairs) {
          const m = raw.match(pr.re);
          if (m && Number(m[1]) > 0) {
            chips.push('<span class="pxBuffChip" data-ui-tip="' + pr.tip + ' ×' + m[1] + '">' + ico(pr.ico, 'px-ico px-ico-sm') + '<span class="pxMulBadge">×' + m[1] + '</span></span>');
          }
        }
        if (chips.length) {
          p.innerHTML = chips.join('');
          p.dataset.pxRaw = p.textContent || '';
          return;
        }
      }
      const clean = stripEm(raw);
      let icName = 'stat_star';
      if (p.classList.contains('weatherPill')) icName = 'buff_weather';
      else if (p.classList.contains('stormPill')) icName = 'stat_spd';
      else if (p.classList.contains('lanternPill')) icName = 'buff_lantern';
      else if (p.classList.contains('buffPill')) icName = 'drop_target';
      p.innerHTML = ico(icName, 'px-ico px-ico-sm') + '<span>' + clean + '</span>';
      p.dataset.pxRaw = p.textContent || '';
    });
  }

  function syncCodexBtn() {
    const cb = $('codexBtn');
    if (!cb || cb.dataset.pxDone === '1') return;
    cb.dataset.pxDone = '1';
    promoteTitleToTip(cb, '開啟怪物 / 防禦塔圖鑑 (K)');
    cb.innerHTML = ico('codex', 'px-ico px-ico-sm') + '<span>圖鑑</span><kbd>K</kbd>';
  }

  setInterval(syncHud, 200);
  // Instant MutationObserver for #crystalText & #stageSideHud so game.js ticks never flash Emoji
  const obs = new MutationObserver(() => { syncHud(); });
  function attachObs() {
    const ct = $('crystalText');
    if (ct && !ct.dataset.pxObs) { ct.dataset.pxObs = '1'; obs.observe(ct, { childList: true, characterData: true, subtree: true }); }
    const sd = $('stageSideHud');
    if (sd && !sd.dataset.pxObs) { sd.dataset.pxObs = '1'; obs.observe(sd, { childList: true, subtree: true }); }
  }
  setInterval(attachObs, 500);
  attachObs();
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', syncHud);
  else syncHud();
})();
