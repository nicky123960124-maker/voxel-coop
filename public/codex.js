// 📖 圖鑑：防禦塔與怪物介紹（內容全部取自 shared/world.js 與伺服器怪物資料）
import { icon } from '/icons.js';
import {
  TOWER_DEFS, LOADOUT_TOWERS, TOWER_BRANCHES, TOWER_BRANCH_LEVEL, TOWER_COMBOS, getCombosForTower,
  TOWER_EXCLUSIVE_TEMPLATES, TOWER_EXCLUSIVE_SET_EFFECTS, GEAR_TEMPLATES, TOWER_UNLOCK_STAGE, STAGE_SHORT_NAMES,
  TOWER_NO_ANTI_AIR, BOSS_DEFS, BOSS_AFFIXES, STAGES,
} from '/shared/world.js';

// 伺服器 server.js MOB_TYPES 的數值（名稱依遊戲內稱呼與外觀命名）
const MOBS = [
  { kind: 'slime', name: '史萊姆', flying: false, hp: 30, speed: 2.2, gold: 6, coreDmg: 1,
    trait: '最常見的基礎怪物，血量與速度都普通。第 1 波就會出現。' },
  { kind: 'goblin', name: '哥布林', flying: false, hp: 22, speed: 3.8, gold: 7, coreDmg: 1,
    trait: '血量較低，但移動速度快，容易突破防線。第 2 波起混入隊伍；虛空召喚師也會召喚牠們。' },
  { kind: 'golem', name: '魔像', flying: false, hp: 110, speed: 1.3, gold: 18, coreDmg: 3,
    trait: '體型龐大的坦克怪，血量高、移動慢。突破核心時造成 3 點傷害。第 3 波起出現。' },
  { kind: 'sky_drone', name: '天空無人機', flying: true, hp: 42, speed: 3.0, gold: 14, coreDmg: 1,
    trait: '飛行怪，會直接飛向核心，不受地板迷宮影響。出現在浮空群島・空戰關卡。' },
  { kind: 'wyvern', name: '翼龍', flying: true, hp: 105, speed: 2.35, gold: 26, coreDmg: 2,
    trait: '較強的飛行怪，血量高，突破核心時造成 2 點傷害。出現在浮空群島・空戰關卡第 3 波之後。' },
];

const BOSSES = {
  boss_lava: { hp: '—', skills: [
    '熔岩震地：約每 7 秒發動一次，對半徑 7 格內的玩家造成 18 點傷害並擊退。',
    '同時讓半徑 8 格內的防禦塔癱瘓 3 秒（光環輔助塔「守護力場」可減半）。',
  ] },
  boss_frost: { skills: [
    '寒霜光環：半徑 8.5 格內的防禦塔冷卻變慢 45%，範圍內玩家移動速度 -25%。',
    '半血護盾：血量降到 50% 時，獲得最大血量 30% 的護盾（每隻只觸發一次）。',
  ] },
  boss_void: { skills: [
    '虛空裂隙：約每 6.5 秒召喚 3 隻哥布林，召喚出的哥布林移動速度 +25%。',
  ] },
};

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pct = (v) => Math.round(v * 100) + '%';

// ---------- 怪物外觀：用與遊戲相同配色的方塊 SVG ----------
function mobSvg(kind) {
  const r = (x, y, w, h, c) => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + c + '" stroke="#141a26" stroke-width="1.5"/>';
  let b = '';
  if (kind === 'slime') {
    b = r(18, 40, 64, 42, '#d946ef') + r(30, 22, 40, 20, '#e879f9') + r(34, 52, 8, 11, '#111') + r(58, 52, 8, 11, '#111');
  } else if (kind === 'goblin') {
    b = r(30, 44, 40, 34, '#8b5a2b') + r(33, 20, 34, 26, '#6aa84f') + r(34, 6, 7, 16, '#6aa84f') + r(59, 6, 7, 16, '#6aa84f')
      + r(40, 28, 6, 6, '#ff3333') + r(54, 28, 6, 6, '#ff3333') + r(22, 48, 9, 22, '#6aa84f') + r(69, 48, 9, 22, '#6aa84f')
      + r(34, 78, 13, 16, '#4a3520') + r(53, 78, 13, 16, '#4a3520') + '<rect x="70" y="50" width="24" height="5" fill="#9e9e9e" stroke="#141a26" stroke-width="1.2" transform="rotate(-30 70 50)"/>';
  } else if (kind === 'golem') {
    b = r(28, 36, 44, 38, '#7d7f85') + r(35, 14, 30, 22, '#8d8f96') + r(41, 21, 5, 5, '#ff7043') + r(54, 21, 5, 5, '#ff7043')
      + r(13, 38, 14, 34, '#6b6d73') + r(73, 38, 14, 34, '#6b6d73') + r(32, 74, 15, 20, '#5f6167') + r(53, 74, 15, 20, '#5f6167')
      + r(44, 48, 12, 12, '#4fc3f7');
  } else if (kind === 'sky_drone') {
    b = '<polygon points="4,40 36,48 36,60 4,56" fill="#bae6fd" stroke="#141a26" stroke-width="1.5"/><polygon points="96,40 64,48 64,60 96,56" fill="#bae6fd" stroke="#141a26" stroke-width="1.5"/>'
      + r(34, 38, 32, 24, '#0ea5e9') + r(44, 44, 12, 10, '#fef08a');
  } else if (kind === 'wyvern') {
    b = '<polygon points="2,30 40,44 40,62 2,58" fill="#e879f9" stroke="#141a26" stroke-width="1.5"/><polygon points="98,30 60,44 60,62 98,58" fill="#e879f9" stroke="#141a26" stroke-width="1.5"/>'
      + r(36, 40, 30, 26, '#9333ea') + r(58, 26, 24, 20, '#c026d3') + r(40, 66, 12, 22, '#6b21a8')
      + r(64, 31, 5, 5, '#facc15') + r(74, 31, 5, 5, '#facc15');
  } else if (kind === 'boss_lava') {
    b = r(24, 30, 52, 46, '#3b1f1a') + r(30, 10, 40, 22, '#4a2620') + r(36, 17, 9, 6, '#ffeb3b') + r(55, 17, 9, 6, '#ffeb3b')
      + r(8, 34, 15, 40, '#4a2620') + r(77, 34, 15, 40, '#4a2620') + r(30, 76, 16, 18, '#3b1f1a') + r(54, 76, 16, 18, '#3b1f1a')
      + '<polygon points="42,40 58,40 54,66 46,66" fill="#ff5722" stroke="#141a26" stroke-width="1.2"/>' + r(26, 56, 12, 4, '#ff7043') + r(62, 56, 12, 4, '#ff7043');
  } else if (kind === 'boss_frost') {
    b = r(24, 32, 52, 44, '#4f7fa8') + r(30, 12, 40, 22, '#7fb3d5') + r(36, 19, 9, 6, '#e0f7ff') + r(55, 19, 9, 6, '#e0f7ff')
      + r(8, 36, 15, 38, '#5b8db5') + r(77, 36, 15, 38, '#5b8db5') + r(30, 76, 16, 18, '#4f7fa8') + r(54, 76, 16, 18, '#4f7fa8')
      + '<polygon points="50,42 60,54 50,66 40,54" fill="#b3ecff" stroke="#141a26" stroke-width="1.2"/>'
      + '<polygon points="28,12 34,0 40,12" fill="#e0f7ff" stroke="#141a26" stroke-width="1.2"/><polygon points="60,12 66,0 72,12" fill="#e0f7ff" stroke="#141a26" stroke-width="1.2"/>';
  } else if (kind === 'boss_void') {
    b = '<polygon points="50,6 78,30 70,80 30,80 22,30" fill="#3b1d5c" stroke="#141a26" stroke-width="1.5"/>'
      + '<polygon points="50,18 66,34 50,50 34,34" fill="#1a0b2e" stroke="#a855f7" stroke-width="1.5"/>'
      + r(42, 30, 6, 6, '#e9d5ff') + r(52, 30, 6, 6, '#e9d5ff')
      + '<circle cx="14" cy="46" r="6" fill="#c084fc" stroke="#141a26" stroke-width="1.2"/><circle cx="86" cy="46" r="6" fill="#c084fc" stroke="#141a26" stroke-width="1.2"/>'
      + '<circle cx="50" cy="92" r="5" fill="#a855f7" stroke="#141a26" stroke-width="1.2"/>';
  }
  return '<svg viewBox="0 0 100 100" class="cxSvg" aria-hidden="true">' + b + '</svg>';
}

// ---------- 介面 ----------
const root = document.createElement('div');
root.id = 'codexPanel';
root.className = 'hidden';
root.innerHTML = '<div class="cxCard" role="dialog" aria-label="圖鑑">'
  + '<div class="cxHead"><div class="cxTitle">📖 圖鑑</div>'
  + '<div class="cxTabs"><button type="button" class="cxTab active" data-cxtab="towers">🏰 防禦塔</button><button type="button" class="cxTab" data-cxtab="mobs">👾 怪物</button></div>'
  + '<div class="cxHeadHint">按 <kbd>K</kbd> 或 <kbd>Esc</kbd> 關閉</div>'
  + '<button type="button" class="cxClose" id="codexCloseBtn" title="關閉圖鑑">✕ 關閉</button></div>'
  + '<div class="cxBody"><div class="cxList" id="codexList"></div><div class="cxDetail" id="codexDetail"></div></div></div>';
document.body.appendChild(root);

const btn = document.createElement('button');
btn.id = 'codexBtn';
btn.type = 'button';
btn.className = 'hidden';
btn.title = '圖鑑：防禦塔與怪物介紹 [K]';
btn.innerHTML = '📖<span>圖鑑</span><kbd>K</kbd>';
document.body.appendChild(btn);

let tab = 'towers';
let selTower = LOADOUT_TOWERS[0];
let selMob = 'slime';
let isOpen = false;

const towerName = (k) => (TOWER_DEFS[k] ? TOWER_DEFS[k].name : k);

function towerListHtml() {
  return LOADOUT_TOWERS.map((k) => {
    const d = TOWER_DEFS[k];
    return '<button type="button" class="cxItem' + (k === selTower ? ' sel' : '') + '" data-cxtower="' + k + '">'
      + '<span class="cxItemIco">' + icon(d.icon) + '</span><span class="cxItemTxt"><b>' + esc(d.name) + '</b><small>' + d.cost + 'G'
      + (TOWER_UNLOCK_STAGE[k] ? ' · 🔒' : '') + '</small></span></button>';
  }).join('');
}
function mobListHtml() {
  const normal = MOBS.map((m) => '<button type="button" class="cxItem' + (m.kind === selMob ? ' sel' : '') + '" data-cxmob="' + m.kind + '">'
    + '<span class="cxItemIco">' + mobSvg(m.kind) + '</span><span class="cxItemTxt"><b>' + esc(m.name) + '</b><small>' + (m.flying ? '🪽 飛行' : '地面') + '</small></span></button>').join('');
  const boss = Object.values(BOSS_DEFS).map((b) => '<button type="button" class="cxItem boss' + (b.kind === selMob ? ' sel' : '') + '" data-cxmob="' + b.kind + '">'
    + '<span class="cxItemIco">' + mobSvg(b.kind) + '</span><span class="cxItemTxt"><b>' + esc(b.name) + '</b><small>👹 Boss</small></span></button>').join('');
  return '<div class="cxGroup">一般怪物</div>' + normal + '<div class="cxGroup">Boss（每 10 波）</div>' + boss;
}

function towerDetailHtml(k) {
  const d = TOWER_DEFS[k];
  const br = TOWER_BRANCHES[k];
  const combos = getCombosForTower(k);
  const gears = (TOWER_EXCLUSIVE_TEMPLATES[k] || []).map((id) => GEAR_TEMPLATES[id]);
  const set = TOWER_EXCLUSIVE_SET_EFFECTS[k];
  const noAir = TOWER_NO_ANTI_AIR.has(k);
  const stats = [];
  stats.push(['建造費用', d.cost + 'G']);
  if (d.support) stats.push(['類型', '輔助']);
  else stats.push(['基礎傷害', String(d.damage)]);
  stats.push(['射程', d.globalRange ? '全地圖' : d.range + ' 格']);
  stats.push(['攻擊間隔', d.cooldown + ' 秒']);
  if (d.splash) stats.push(['爆炸半徑', d.splash + ' 格']);
  if (d.slow) stats.push(['減速', pct(d.slow) + '，持續 ' + d.slowTime + ' 秒']);
  if (d.critChance) stats.push(['天生暴擊', pct(d.critChance)]);
  if (d.bossBonus) stats.push(['對 Boss', '+' + pct(d.bossBonus) + ' 傷害']);
  if (d.chainJumps) stats.push(['連鎖', d.chainJumps + ' 名敵人']);
  if (d.soldierCount) stats.push(['士兵', d.soldierCount + ' 名']);
  if (d.burnDur) stats.push(['燃燒', '每秒 ' + d.burnDmg + '，持續 ' + d.burnDur + ' 秒']);
  if (d.charmDur) stats.push(['魅惑時間', d.charmDur + ' 秒']);
  if (d.auraRate) stats.push(['光環', '攻速 +' + pct(d.auraRate) + '、暴擊率 +' + pct(d.auraCrit)]);
  stats.push(['對空攻擊', noAir ? (k === 'aura' ? '— 不攻擊' : '🚫 無法攻擊飛行怪') : '✅ 可以']);
  const unlock = TOWER_UNLOCK_STAGE[k] ? '<span class="cxBadge lock">🔒 通關' + esc(STAGE_SHORT_NAMES[TOWER_UNLOCK_STAGE[k]] || '') + '解鎖</span>' : '<span class="cxBadge">預設解鎖</span>';

  return '<div class="cxDHead"><div class="cxDIco">' + icon(d.icon) + '</div><div class="cxDTitle"><h2>' + esc(d.name) + '</h2>'
    + '<div class="cxBadges">' + unlock + '<span class="cxBadge gold">🪙 ' + d.cost + 'G</span>' + (d.support ? '<span class="cxBadge">輔助塔</span>' : '') + '</div></div></div>'
    + '<p class="cxDesc">' + esc(d.desc) + '</p>'
    + '<div class="cxStats">' + stats.map(([a, b]) => '<div class="cxStat"><span>' + esc(a) + '</span><b>' + esc(b) + '</b></div>').join('') + '</div>'
    + (br ? '<h3 class="cxSec">⭐ Lv' + TOWER_BRANCH_LEVEL + ' 升級分支（二選一，選定後永久保留）</h3><div class="cxBranches">'
      + ['a', 'b'].map((x) => { const v = br[x]; return '<div class="cxBranch" style="--bc:' + v.color + '"><div class="cxBrHead"><b>' + v.icon + ' ' + esc(v.name) + '</b><span>' + esc(v.tag) + '</span></div><p>' + esc(v.desc) + '</p></div>'; }).join('')
      + '</div>' : '')
    + '<h3 class="cxSec">🔗 相關組合效果</h3>'
    + (combos.length ? '<div class="cxCombos">' + combos.map((c) => '<div class="cxCombo" style="--cc:' + c.color + '"><div class="cxComboHead"><b>' + c.icon + ' ' + esc(c.name) + '</b><span>'
      + (c.auraBoost ? '光環輔助塔' : '搭配：' + c.towers.filter((t) => t !== k).map(towerName).map(esc).join('、')) + '</span></div><p>' + esc(c.desc) + '</p></div>').join('') + '</div>'
      : '<p class="cxMuted">目前沒有相關組合效果。</p>')
    + '<h3 class="cxSec">⚙️ 專屬裝備' + (set ? '（湊齊三件套：' + set.icon + ' ' + esc(set.title) + '）' : '') + '</h3>'
    + (set ? '<p class="cxSetDesc">' + esc(set.desc) + '</p>' : '')
    + '<div class="cxGears">' + gears.map((g) => '<div class="cxGear"><b>' + g.icon + ' ' + esc(g.name) + '</b><p>' + esc(g.desc) + '</p></div>').join('') + '</div>';
}

function mobDetailHtml(kind) {
  const m = MOBS.find((x) => x.kind === kind);
  if (m) {
    const skills = [];
    if (m.flying) skills.push('飛行：直接飛向核心，不受地板路徑與迷宮影響。');
    if (m.kind === 'goblin') skills.push('沒有特殊技能，靠速度突破防線。');
    if (!skills.length) skills.push('沒有特殊技能。');
    skills.push('抵達核心時對核心造成 ' + m.coreDmg + ' 點傷害。');
    return '<div class="cxDHead"><div class="cxDIco mob">' + mobSvg(m.kind) + '</div><div class="cxDTitle"><h2>' + esc(m.name) + '</h2>'
      + '<div class="cxBadges"><span class="cxBadge' + (m.flying ? ' fly' : '') + '">' + (m.flying ? '🪽 飛行怪' : '🚶 地面怪') + '</span><span class="cxBadge">一般怪物</span></div></div></div>'
      + '<p class="cxDesc">' + esc(m.trait) + '</p>'
      + '<div class="cxStats"><div class="cxStat"><span>基礎血量</span><b>' + m.hp + '</b></div><div class="cxStat"><span>移動速度</span><b>' + m.speed + '</b></div>'
      + '<div class="cxStat"><span>擊殺金幣</span><b>' + m.gold + 'G</b></div><div class="cxStat"><span>對核心傷害</span><b>' + m.coreDmg + '</b></div>'
      + '<div class="cxStat"><span>是否飛行</span><b>' + (m.flying ? '是' : '否') + '</b></div></div>'
      + '<p class="cxMuted">血量會隨波數、難度與關卡提高；無盡模式中移動速度也會隨波數加快。</p>'
      + '<h3 class="cxSec">✨ 特性與技能</h3><ul class="cxSkills">' + skills.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ul>'
      + (m.flying ? '<p class="cxMuted">🚫 地刺、士兵塔與光環輔助塔無法攻擊飛行怪。</p>' : '');
  }
  const b = BOSS_DEFS[kind];
  if (!b) return '';
  const info = BOSSES[kind] || { skills: [] };
  const stages = Object.values(STAGES).filter((s) => s.bossKind === kind && s.bossName).map((s) => s.short + '：「' + s.bossName + '」');
  return '<div class="cxDHead"><div class="cxDIco mob boss" style="--bc:' + b.color + '">' + mobSvg(b.kind) + '</div><div class="cxDTitle"><h2>' + b.icon + ' ' + esc(b.name) + '</h2>'
    + '<div class="cxBadges"><span class="cxBadge boss">👹 Boss</span><span class="cxBadge">🚶 地面</span><span class="cxBadge">' + esc(b.skill) + '・' + esc(b.skillTag) + '</span></div></div></div>'
    + '<p class="cxDesc">每 10 波出現的元素領主，依序輪替：熔岩巨像 → 極寒領主 → 虛空召喚師。血量隨波數大幅成長。突破核心時對核心造成 5 點傷害。</p>'
    + (stages.length ? '<p class="cxMuted">關卡最終 Boss 外觀相同，名稱為 ' + stages.map(esc).join('、') + '。</p>' : '')
    + '<h3 class="cxSec">✨ Boss 技能</h3><ul class="cxSkills">' + info.skills.map((s) => '<li>' + esc(s) + '</li>').join('') + '</ul>'
    + '<h3 class="cxSec">🏷️ Boss 詞條（Boss 連戰等模式可能附加）</h3><div class="cxAffix">'
    + Object.values(BOSS_AFFIXES).map((a) => '<span class="cxBadge">' + a.icon + ' ' + esc(a.name) + '：' + esc(a.desc) + '</span>').join('') + '</div>';
}

function render() {
  root.querySelectorAll('.cxTab').forEach((t) => t.classList.toggle('active', t.dataset.cxtab === tab));
  const list = root.querySelector('#codexList');
  const detail = root.querySelector('#codexDetail');
  list.innerHTML = tab === 'towers' ? towerListHtml() : mobListHtml();
  detail.innerHTML = tab === 'towers' ? towerDetailHtml(selTower) : mobDetailHtml(selMob);
  detail.scrollTop = 0;
}

function gameEntered() {
  const join = document.getElementById('join');
  return !!join && join.classList.contains('hidden');
}
function refreshBtn() {
  const show = gameEntered() && !isOpen;
  btn.classList.toggle('hidden', !show);
}
function openCodex(t) {
  if (t) tab = t;
  isOpen = true;
  if (document.pointerLockElement) document.exitPointerLock();
  render();
  root.classList.remove('hidden');
  refreshBtn();
}
function closeCodex() {
  if (!isOpen) return;
  isOpen = false;
  root.classList.add('hidden');
  refreshBtn();
}
window.__codex = { open: openCodex, close: closeCodex, isOpen: () => isOpen };

btn.addEventListener('click', (e) => { e.stopPropagation(); openCodex(); });
root.addEventListener('click', (e) => {
  if (e.target === root) { closeCodex(); return; }
  const t = e.target.closest('button');
  if (!t) return;
  if (t.id === 'codexCloseBtn') { closeCodex(); return; }
  if (t.dataset.cxtab) { tab = t.dataset.cxtab; render(); return; }
  if (t.dataset.cxtower) { selTower = t.dataset.cxtower; render(); return; }
  if (t.dataset.cxmob) { selMob = t.dataset.cxmob; render(); return; }
});
// 攔截按鍵：圖鑑開啟時遊戲不接收按鍵；K 開關圖鑑
window.addEventListener('keydown', (e) => {
  if (isOpen) {
    if (e.code === 'Escape' || e.code === 'KeyK') { e.preventDefault(); closeCodex(); }
    e.stopImmediatePropagation();
    return;
  }
  if (e.code !== 'KeyK' || e.repeat || !gameEntered()) return;
  const a = document.activeElement;
  if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable)) return;
  if (!document.getElementById('settingsPanel').classList.contains('hidden')) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  openCodex();
}, true);
window.addEventListener('keyup', (e) => { if (isOpen && e.code !== 'Escape') e.stopImmediatePropagation(); }, true);

const obs = new MutationObserver(refreshBtn);
const joinEl = document.getElementById('join');
if (joinEl) obs.observe(joinEl, { attributes: true, attributeFilter: ['class'] });
refreshBtn();
