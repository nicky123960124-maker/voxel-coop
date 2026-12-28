// 🏆 第 7 批：榮譽排行榜前端（唯讀；資料由伺服器驗證寫入）＋ ♾️ 無盡三難度選擇 ＋ 局內詞綴標籤
import {
  ENDLESS_DIFFICULTIES, ENDLESS_DIFFICULTY_IDS, normalizeEndlessDifficulty,
} from '/shared/endless-config.js';

const BIOMES = [
  { key: 'lava_rift', label: '🔥 熔岩裂縫' },
  { key: 'spore_jungle', label: '🐛 孢子叢林' },
  { key: 'dragon_altar', label: '🐉 古龍祭壇' },
  { key: 'gravity_crystal', label: '👽 重力晶域' },
  { key: 'cloud_islands', label: '☁️ 高空雲島' },
];
const STANDARD = [
  { key: 'plains', label: '🌿 平原' }, { key: 'tundra', label: '❄️ 冰原' }, { key: 'hell', label: '🔥 地獄' },
  { key: 'sky_islands', label: '☁️ 浮空群島' }, { key: 'boss_rush', label: '👹 Boss連戰' }, { key: 'canyon', label: '🏔️ 峽谷' },
  { key: 'ruins', label: '🏛️ 遺跡' }, { key: 'storm', label: '⛈️ 風暴' }, { key: 'graveyard', label: '🪦 墓園' },
];
const RARITY_LABEL = { rare: '稀有', epic: '史詩', legendary: '傳說', mythic: '神話' };

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function formatClearTime(ms) {
  const t = Math.max(0, Math.round(Number(ms) || 0));
  const m = Math.floor(t / 60000);
  const s = Math.floor((t % 60000) / 1000);
  const d = Math.floor((t % 1000) / 100);
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0') + '.' + d;
}
export function formatTaipeiTime(ts) {
  const n = Number(ts) || 0;
  if (!n) return '—';
  try {
    const parts = new Intl.DateTimeFormat('zh-TW', { timeZone: 'Asia/Taipei', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date(n));
    const g = (k) => (parts.find((p) => p.type === k) || {}).value || '';
    return g('year') + '/' + g('month') + '/' + g('day') + ' ' + g('hour') + ':' + g('minute');
  } catch { return new Date(n).toISOString().slice(0, 16).replace('T', ' '); }
}
function rankBadge(r) {
  if (r === 1) return '<span class="lbRank lbRank1">🥇</span>';
  if (r === 2) return '<span class="lbRank lbRank2">🥈</span>';
  if (r === 3) return '<span class="lbRank lbRank3">🥉</span>';
  return '<span class="lbRank">#' + r + '</span>';
}
function loadoutHtml(players) {
  return (players || []).map((p) => {
    const towers = (p.topTowers || []).map((t) => '<span class="lbTowerChip" title="本局建造 ' + (t.count || 0) + ' 次">🏰 ' + esc(t.name || t.id) + (t.count ? ' ×' + t.count : '') + '</span>').join('');
    const ace = p.aceCore
      ? '<span class="lbAceChip lbAce_' + esc(p.aceCore.rarity || 'rare') + '" title="王牌植核">👑 ' + esc(p.aceCore.coreName || '王牌植核') + '・' + esc(RARITY_LABEL[p.aceCore.rarity] || p.aceCore.rarity || '') + ' Lv.' + (p.aceCore.level || 1) + '</span>'
      : '<span class="lbAceChip lbAceNone">👑 未裝備王牌植核</span>';
    return '<div class="lbLoadout">' + ((players || []).length > 1 ? '<span class="lbLoadoutWho">' + esc(p.name) + '</span>' : '') + (towers || '<span class="lbTowerChip lbMuted">— 無建塔紀錄</span>') + ace + '</div>';
  }).join('');
}

export function createLeaderboardUI(opts = {}) {
  const getName = opts.getName || (() => '');
  const state = { mode: 'solo', category: 'endless', difficulty: 'normal', stageKey: 'lava_rift', data: null, loading: false, seq: 0 };
  let overlay = null;

  function ensureOverlay() {
    if (overlay) return overlay;
    overlay = document.createElement('div');
    overlay.id = 'lbOverlay';
    overlay.className = 'lbOverlay hidden';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');
    overlay.innerHTML = '<div class="lbModal">'
      + '<div class="lbHead"><div><div class="lbTitle">🏆 榮譽排行榜</div><div class="lbSub">純榮譽紀錄・由伺服器驗證寫入・無週期結算獎勵</div></div><button type="button" class="lbClose" id="lbCloseBtn" title="關閉">✕</button></div>'
      + '<div class="lbTabs lbModeTabs" id="lbModeTabs"><button type="button" data-lbmode="solo">👤 單人榜</button><button type="button" data-lbmode="coop">👥 多人榜</button></div>'
      + '<div class="lbTabs lbCatTabs" id="lbCatTabs"><button type="button" data-lbcat="endless">♾️ 無盡排行</button><button type="button" data-lbcat="speedrun">🗺️ 關卡競速</button></div>'
      + '<div class="lbTabs lbSubTabs" id="lbSubTabs"></div>'
      + '<div class="lbMine" id="lbMine"></div>'
      + '<div class="lbListWrap"><table class="lbTable"><thead id="lbThead"></thead><tbody id="lbBody"></tbody></table><div class="lbEmpty hidden" id="lbEmpty">目前還沒有紀錄，成為第一位上榜的勇者吧！</div></div>'
      + '<div class="lbFoot" id="lbFoot"></div>'
      + '</div>';
    document.body.appendChild(overlay);
    overlay.addEventListener('click', (e) => { if (e.target === overlay) close(); });
    overlay.querySelector('#lbCloseBtn').addEventListener('click', close);
    overlay.querySelector('#lbModeTabs').addEventListener('click', (e) => {
      const b = e.target.closest('[data-lbmode]'); if (!b) return; state.mode = b.dataset.lbmode; refresh();
    });
    overlay.querySelector('#lbCatTabs').addEventListener('click', (e) => {
      const b = e.target.closest('[data-lbcat]'); if (!b) return; state.category = b.dataset.lbcat; refresh();
    });
    overlay.querySelector('#lbSubTabs').addEventListener('click', (e) => {
      const b = e.target.closest('[data-lbsub]'); if (!b) return;
      if (state.category === 'endless') state.difficulty = b.dataset.lbsub; else state.stageKey = b.dataset.lbsub;
      refresh();
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && overlay && !overlay.classList.contains('hidden')) { close(); e.stopPropagation(); } }, true);
    return overlay;
  }

  function renderTabs() {
    for (const b of overlay.querySelectorAll('[data-lbmode]')) b.classList.toggle('active', b.dataset.lbmode === state.mode);
    for (const b of overlay.querySelectorAll('[data-lbcat]')) b.classList.toggle('active', b.dataset.lbcat === state.category);
    const sub = overlay.querySelector('#lbSubTabs');
    if (state.category === 'endless') {
      sub.innerHTML = ENDLESS_DIFFICULTY_IDS.map((id) => { const d = ENDLESS_DIFFICULTIES[id]; return '<button type="button" data-lbsub="' + id + '" class="' + (state.difficulty === id ? 'active' : '') + '">' + d.icon + ' ' + d.label + '</button>'; }).join('');
    } else {
      const mk = (s, std) => '<button type="button" data-lbsub="' + s.key + '" class="' + (std ? 'lbStd ' : '') + (state.stageKey === s.key ? 'active' : '') + '">' + s.label + '</button>';
      sub.innerHTML = BIOMES.map((s) => mk(s, false)).join('') + '<span class="lbSubSep">舊關卡</span>' + STANDARD.map((s) => mk(s, true)).join('');
    }
  }

  function rowHtml(e, mine) {
    const names = (e.players || []).map((p) => esc(p.name)).join('、');
    const main = state.category === 'endless' ? ('第 ' + (e.highestWave || 0) + ' 波') : formatClearTime(e.clearTimeMs);
    const extra = state.category === 'endless' ? formatClearTime(e.clearTimeMs) : ((e.baseHpPct ?? 0) + '%');
    return '<tr class="lbRow' + (mine ? ' lbRowMine' : '') + '" data-rank="' + e.rank + '">'
      + '<td class="lbTdRank">' + rankBadge(e.rank) + '</td>'
      + '<td class="lbTdName">' + names + (mine ? ' <span class="lbMeTag">我</span>' : '') + '</td>'
      + '<td class="lbTdMain">' + main + '</td>'
      + '<td class="lbTdExtra">' + extra + '</td>'
      + '<td class="lbTdDmg">' + Math.round(e.totalDamage || 0).toLocaleString('zh-TW') + '</td>'
      + '<td class="lbTdLoadout">' + loadoutHtml(e.players) + '</td>'
      + '<td class="lbTdTime">' + formatTaipeiTime(e.recordedAt) + '</td>'
      + '</tr>';
  }

  function renderData() {
    const d = state.data;
    const body = overlay.querySelector('#lbBody');
    const empty = overlay.querySelector('#lbEmpty');
    const mineEl = overlay.querySelector('#lbMine');
    overlay.querySelector('#lbThead').innerHTML = '<tr><th>名次</th><th>玩家</th><th>' + (state.category === 'endless' ? '最高波數' : '通關時間') + '</th><th>' + (state.category === 'endless' ? '撐過時間' : '基地血量') + '</th><th>總傷害</th><th>3 塔配裝＋王牌植核</th><th>紀錄時間（台北）</th></tr>';
    if (!d) { body.innerHTML = ''; mineEl.innerHTML = ''; return; }
    const list = Array.isArray(d.entries) ? d.entries : [];
    const myName = String(getName() || '');
    const isMine = (e) => !!d.mine && e.rank === d.mine.rank;
    body.innerHTML = list.map((e) => rowHtml(e, isMine(e) || (!d.mine && myName && (e.players || []).some((p) => p.name === myName)))).join('');
    empty.classList.toggle('hidden', list.length > 0);
    if (d.mine) {
      mineEl.innerHTML = '<div class="lbMineTitle">📌 我的最佳紀錄</div><table class="lbTable lbMineTable"><tbody>' + rowHtml(d.mine, true) + '</tbody></table>';
      mineEl.classList.remove('hidden');
    } else {
      mineEl.innerHTML = '<div class="lbMineNone">📌 你在這個榜上還沒有紀錄</div>';
    }
    overlay.querySelector('#lbFoot').textContent = (state.mode === 'solo' ? '👤 單人榜' : '👥 多人榜') + '・' + (state.category === 'endless' ? '♾️ 無盡排行：最高波數優先，同波數比撐過時間短者，再比總傷害' : '🗺️ 關卡競速：通關時間越短越前面，同時間比基地剩餘血量，再比總傷害') + '・只列出前 50 名';
  }

  async function refresh() {
    ensureOverlay();
    renderTabs();
    const seq = ++state.seq;
    state.loading = true;
    const params = new URLSearchParams({ category: state.category, mode: state.mode });
    if (state.category === 'endless') params.set('difficulty', state.difficulty); else params.set('stageKey', state.stageKey);
    let data = null;
    if (typeof opts.requestWs === 'function') {
      try { data = await opts.requestWs({ category: state.category, mode: state.mode, difficulty: state.difficulty, stageKey: state.stageKey }); } catch { data = null; }
    }
    if (!data) {
      try { const r = await fetch('/api/leaderboard?' + params.toString(), { cache: 'no-store' }); if (r.ok) data = await r.json(); } catch { data = null; }
    }
    if (seq !== state.seq) return;
    state.loading = false;
    state.data = data || { entries: [], mine: null };
    renderData();
  }

  function open() { ensureOverlay(); overlay.classList.remove('hidden'); refresh(); }
  function close() { if (overlay) overlay.classList.add('hidden'); }
  function isOpen() { return !!overlay && !overlay.classList.contains('hidden'); }

  const entryBtn = document.getElementById('lobbyLeaderboardBtn');
  if (entryBtn) entryBtn.addEventListener('click', open);
  return { open, close, isOpen, refresh, state };
}

// ---------- ♾️ 無盡難度選擇（任務板） ----------
export function createEndlessDifficultySelector(opts = {}) {
  const host = document.getElementById('endlessDiffSelector');
  const st = { pick: 'normal', isHost: true, inRoom: false };
  if (!host) return { setPick(v) { st.pick = v || 'normal'; }, setHost(v) { st.isHost = !!v; }, render() {}, getPick: () => st.pick };
  host.innerHTML = '<div class="edsLabel">♾️ 無盡難度</div><div class="edsBtns">' + ENDLESS_DIFFICULTY_IDS.map((id) => {
    const d = ENDLESS_DIFFICULTIES[id];
    return '<button type="button" class="edsBtn eds_' + id + '" data-ediff="' + id + '" title="' + esc(d.desc) + '">'
      + '<span class="edsName">' + d.icon + ' ' + d.label + '</span>'
      + '<span class="edsMeta">詞綴 ' + (d.affixCount ? '每 5 波 ' + d.affixCount + ' 個' : '無') + '・掉落 ×' + d.dropMult.toFixed(1) + '</span>'
      + '<span class="edsMeta">血量 ×' + d.hpMult.toFixed(2) + '・攻擊 ×' + d.dmgMult.toFixed(2) + '</span>'
      + '</button>';
  }).join('') + '</div><div class="edsHint" id="endlessDiffHint"></div>';
  function render() {
    for (const b of host.querySelectorAll('[data-ediff]')) {
      b.classList.toggle('active', b.dataset.ediff === st.pick);
      b.disabled = !st.isHost;
    }
    const hint = host.querySelector('#endlessDiffHint');
    const d = ENDLESS_DIFFICULTIES[st.pick];
    if (hint) hint.textContent = (st.isHost ? '' : '（多人房由房主選擇）') + d.icon + ' ' + d.label + '：' + d.desc;
    const btn = document.getElementById('missionEndlessBtn');
    if (btn) btn.textContent = '🌌 進入無盡模式（' + d.label + '）';
  }
  host.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ediff]');
    if (!b || !st.isHost) return;
    const id = normalizeEndlessDifficulty(b.dataset.ediff);
    st.pick = id;
    render();
    if (typeof opts.onPick === 'function') opts.onPick(id);
  });
  render();
  return {
    setPick(id) { st.pick = normalizeEndlessDifficulty(id); render(); },
    setHost(v) { st.isHost = v !== false; render(); },
    render,
    getPick: () => st.pick,
  };
}

// ---------- 局內詞綴標籤 ----------
export function renderEndlessAffixHud(info) {
  const el = document.getElementById('endlessAffixHud');
  if (!el) return;
  const affixes = info && Array.isArray(info.endlessAffixes) ? info.endlessAffixes : [];
  const diff = info ? normalizeEndlessDifficulty(info.endlessDifficulty) : 'normal';
  const phase = info && info.phase;
  const inEndless = info && info.stage === 'endless' && phase && phase !== 'hub' && phase !== 'launching';
  if (!inEndless || diff === 'normal') { el.classList.add('hidden'); el.innerHTML = ''; return; }
  const d = ENDLESS_DIFFICULTIES[diff];
  let html = '<span class="eahDiff eah_' + diff + '">' + d.icon + ' ' + d.label + '無盡</span>';
  if (!affixes.length) html += '<span class="eahPill eahNone">第 5 波起出現詞綴</span>';
  for (const a of affixes) html += '<span class="eahPill" title="' + esc(a.desc) + '">' + esc(a.icon) + ' ' + esc(a.name) + '</span>';
  if (el.innerHTML !== html) el.innerHTML = html;
  el.classList.remove('hidden');
}
