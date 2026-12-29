// 📖 地球植物保衛戰圖鑑：13 座防禦塔 ＋ 五大種族 25 隻純方塊怪物（舊怪已封存不上場）
import * as THREE from 'three';
import { icon } from '/icons.js';
import {
  TOWER_DEFS, LOADOUT_TOWERS, TOWER_CATEGORIES, getTowerCategory, TOWER_BRANCHES, TOWER_BRANCH_LEVEL, TOWER_COMBOS, getCombosForTower,
  TOWER_EXCLUSIVE_TEMPLATES, TOWER_EXCLUSIVE_SET_EFFECTS, TOWER_EXCLUSIVE_SET_VARIANTS, EXCLUSIVE_PAIR_SYNERGIES, GEAR_TEMPLATES, GEAR_TRAIT_DESC, TOWER_UNLOCK_STAGE, STAGE_SHORT_NAMES, TEST_UNLOCK_ALL_TOWERS_AND_BRANCHES,
  TOWER_NO_ANTI_AIR, BOSS_AFFIXES,
  RACE_ORDER, MONSTER_RACES, RACIAL_BIOMES, RACIAL_MOBS, RACIAL_MOB_KEYS,
} from '/shared/world.js';
import { WEAPON_DEFS as CODEX_WEAPON_DEFS, WEAPON_CODEX, WEAPON_CODEX_CORE_NAMES, WEAPON_CODEX_RIGHT_SKILL_NOTE } from '/shared/plant-cores.js';
import { buildRacialMobModel } from '/racial-mobs-3d.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pct = (v) => Math.round((v || 0) * 100) + '%';

function racialMobBadgeSvg(kind) {
  const m = RACIAL_MOBS[kind];
  const race = m ? MONSTER_RACES[m.race] : null;
  const col = (m && m.color) || '#64748b';
  const acc = (m && m.accent) || '#e2e8f0';
  const isBoss = !!(m && m.boss);
  return '<svg viewBox="0 0 64 64" width="38" height="38" aria-hidden="true">'
    + '<rect x="6" y="6" width="52" height="52" rx="10" fill="' + col + '" stroke="' + (isBoss ? '#fbbf24' : acc) + '" stroke-width="' + (isBoss ? '3.5' : '2') + '"/>'
    + '<rect x="16" y="18" width="32" height="24" rx="4" fill="' + acc + '" fill-opacity="0.22"/>'
    + '<rect x="20" y="25" width="7" height="7" rx="1" fill="' + acc + '"/>'
    + '<rect x="37" y="25" width="7" height="7" rx="1" fill="' + acc + '"/>'
    + (isBoss ? '<polygon points="20,16 26,8 32,14 38,8 44,16" fill="#fbbf24"/>' : '')
    + '<text x="32" y="54" text-anchor="middle" font-size="14">' + (race ? race.icon : '👾') + '</text>'
    + '</svg>';
}

// ---------- 介面 ----------
const root = document.createElement('div');
root.id = 'codexPanel';
root.className = 'hidden';
root.innerHTML = '<div class="cxCard" role="dialog" aria-label="圖鑑">'
  + '<div class="cxHead"><div class="cxTitle">📖 地球植物保衛戰圖鑑</div>'
  + '<div class="cxTabs"><button type="button" class="cxTab active" data-cxtab="towers">🏰 防禦塔 (' + LOADOUT_TOWERS.length + ')</button>'
  + '<button type="button" class="cxTab" data-cxtab="mobs">👾 五大種族怪物 (' + RACIAL_MOB_KEYS.length + ')</button>'
  + '<button type="button" class="cxTab" data-cxtab="weapons">🗡️ 武器 (11)</button></div>'
  + '<div class="cxHeadHint">按 <kbd>K</kbd> 或 <kbd>Esc</kbd> 關閉</div>'
  + '<button type="button" class="cxClose" id="codexCloseBtn" title="關閉圖鑑">✕ 關閉</button></div>'
  + '<div class="cxBody"><div class="cxList" id="codexList"></div><div class="cxDetail" id="codexDetail"></div></div></div>';
document.body.appendChild(root);

const btn = document.createElement('button');
btn.id = 'codexBtn';
btn.type = 'button';
btn.className = 'hidden';
btn.title = '圖鑑：防禦塔與五大種族怪物 [K]';
btn.innerHTML = '📖<span>圖鑑</span><kbd>K</kbd>';
document.body.appendChild(btn);

let tab = 'towers';
let selTower = LOADOUT_TOWERS[0];
let selMob = 'demon_imp';
let selWeapon = 'wooden_stick';
const WEAPON_ORDER = Object.keys(WEAPON_CODEX).sort((a, b) => WEAPON_CODEX[a].order - WEAPON_CODEX[b].order);
function ownedWeaponKeys() {
  // 以伺服器同步到本機的武器背包（meta.plantCores）判斷是否拿過；小木棒人人都有
  const set = new Set(['wooden_stick']);
  try {
    const list = typeof window.__voxelOwnedWeapons === 'function' ? window.__voxelOwnedWeapons() : [];
    for (const k of list || []) if (CODEX_WEAPON_DEFS[k]) set.add(k);
  } catch (_) {}
  return set;
}
function weaponIconHtml(k, owned, size) {
  return '<img class="cxWIco' + (owned ? '' : ' locked') + '" src="/ui/weapons/' + k + '.png" width="' + size + '" height="' + size + '" alt="" draggable="false">';
}
function weaponListHtml() {
  const owned = ownedWeaponKeys();
  let out = '<div class="cxGroup">🗡️ 玩家武器（已擁有 ' + WEAPON_ORDER.filter((k) => owned.has(k)).length + ' / ' + WEAPON_ORDER.length + '）</div>';
  for (const k of WEAPON_ORDER) {
    const d = CODEX_WEAPON_DEFS[k], c = WEAPON_CODEX[k];
    const has = owned.has(k);
    out += '<button type="button" class="cxItem' + (k === selWeapon ? ' sel' : '') + (has ? '' : ' cxWLocked') + '" data-cxweapon="' + k + '">'
      + '<span class="cxItemIco">' + weaponIconHtml(k, has, 36) + '</span>'
      + '<span class="cxItemTxt"><b>' + (has ? esc(d.name) : '？？？') + '</b><small>' + esc(c.raceLabel) + ' · ' + esc(c.attack) + (has ? '' : ' · 🔒') + '</small></span></button>';
  }
  return out;
}
function weaponDetailHtml(k) {
  const d = CODEX_WEAPON_DEFS[k] || CODEX_WEAPON_DEFS.wooden_stick;
  const c = WEAPON_CODEX[k] || WEAPON_CODEX.wooden_stick;
  const has = ownedWeaponKeys().has(k);
  const core = WEAPON_CODEX_CORE_NAMES[d.race] || '';
  const obtain = d.starter ? '新手起始武器，每位玩家都擁有。' : ('魔核開獎可獲得' + (core ? '（' + core + '）' : ''));
  return '<div class="cxDHead cxWHead">'
    + '<div class="cxWBig' + (has ? '' : ' locked') + '" style="--wc:' + (d.color || '#94a3b8') + '">' + weaponIconHtml(k, has, 112) + '</div>'
    + '<div class="cxDTitle"><div class="cxDName">' + (has ? esc(d.name) : '？？？') + (has ? '' : ' <span class="cxWLockTag">🔒 尚未獲得</span>') + '</div>'
    + '<div class="cxDSub"><span class="cxBadge">' + (d.starter ? '🌱 ' : '') + esc(c.raceLabel) + '</span><span class="cxBadge">' + esc(c.attack) + '</span>'
    + '<span class="cxBadge ' + (has ? 'cxWOwned' : 'cxWMissing') + '">' + (has ? '✔ 已擁有' : '未擁有') + '</span></div></div></div>'
    + '<section class="cxBlock"><h3 class="cxSec">🎯 定位</h3><p class="cxDesc">' + esc(c.role) + '</p></section>'
    + '<section class="cxBlock"><h3 class="cxSec">🖱️ 右鍵專屬技能：' + esc(c.rightSkillName || '') + (c.rightSkillCd ? '（冷卻 ' + c.rightSkillCd + 's）' : '') + ' <span class="cxWSkillNote">🔒 ' + esc(WEAPON_CODEX_RIGHT_SKILL_NOTE) + '</span></h3><p class="cxDesc">' + esc(c.rightSkill) + '</p>' + (c.ultimateName ? '<p class="cxMuted">👑 五階覺醒大招 [Q]：<b>' + esc(c.ultimateName) + '</b>（冷卻 ' + (c.ultimateCd || 30) + 's）— ' + esc(c.ultimateDesc || '') + '</p>' : '') + (c.chargeNote ? '<p class="cxMuted">⚡ 左鍵蓄力：' + esc(c.chargeNote) + '</p>' : '') + '</section>'
    + '<section class="cxBlock"><h3 class="cxSec">📊 基本數值</h3><p class="cxMuted">攻擊間隔 <b>' + d.cd.toFixed(2) + ' 秒</b> ｜ 範圍／射程 <b>' + d.range + ' 格</b> ｜ 基礎傷害 <b>' + d.baseDmg + '</b>' + (d.chargeable ? ' ｜ ⚡ 可蓄力' : '') + '</p></section>'
    + '<section class="cxBlock"><h3 class="cxSec">🎁 取得方式</h3><p class="cxDesc">' + esc(obtain) + '</p>'
    + (has ? '' : '<p class="cxMuted">獲得後會顯示武器圖示與名稱。</p>') + '</section>';
}

let mobFilter = 'all';
let isOpen = false;

// 3D 純方塊怪物預覽器（單一輕量 WebGLRenderer 重複利用，不漏記憶體）
let previewRenderer = null;
let previewScene = null;
let previewCamera = null;
let previewGroup = null;
let previewRaf = 0;

function stopMob3dPreview() {
  if (previewRaf) { cancelAnimationFrame(previewRaf); previewRaf = 0; }
}

function mountMob3dPreview(kind) {
  stopMob3dPreview();
  const canvas = root.querySelector('#codexMob3dCanvas');
  if (!canvas) return;
  try {
    if (!previewRenderer) {
      previewRenderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      previewRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      previewScene = new THREE.Scene();
      previewCamera = new THREE.PerspectiveCamera(38, canvas.width / canvas.height, 0.1, 50);
      previewScene.add(new THREE.AmbientLight(0xdbeafe, 0.9));
      const dir = new THREE.DirectionalLight(0xfffbeb, 1.35);
      dir.position.set(4, 7, 5);
      previewScene.add(dir);
      const rim = new THREE.DirectionalLight(0x93c5fd, 0.5);
      rim.position.set(-4, 3, -4);
      previewScene.add(rim);
      previewGroup = new THREE.Group();
      previewScene.add(previewGroup);
    } else if (previewRenderer.domElement !== canvas) {
      // 重建以綁定新的 canvas DOM
      previewRenderer.dispose();
      previewRenderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
      previewRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    }
    previewRenderer.setSize(canvas.width, canvas.height, false);
    while (previewGroup.children.length) previewGroup.remove(previewGroup.children[0]);
    const res = buildRacialMobModel(THREE, kind, previewGroup);
    const isBoss = !!(RACIAL_MOBS[kind] && RACIAL_MOBS[kind].boss);
    const h = (res && res.height) || 2.0;
    previewGroup.position.set(0, -h * 0.45, 0);
    previewCamera.position.set(0, h * 0.35 + 0.6, isBoss ? 6.6 : 4.2);
    previewCamera.lookAt(0, 0, 0);
    let ang = 0.45;
    const step = () => {
      if (!isOpen || tab !== 'mobs') { previewRaf = 0; return; }
      ang += 0.015;
      previewGroup.rotation.y = ang;
      if (res && res.wingL && res.wingR) {
        const fl = Math.sin(ang * 4.5) * 0.32;
        res.wingL.rotation.z = fl;
        res.wingR.rotation.z = -fl;
      }
      previewRenderer.render(previewScene, previewCamera);
      previewRaf = requestAnimationFrame(step);
    };
    step();
  } catch (_) {
    // 無 WebGL 環境時靜默退回 2D 徽章
  }
}

const towerName = (k) => (TOWER_DEFS[k] ? TOWER_DEFS[k].name : k);

function towerListHtml() {
  return LOADOUT_TOWERS.map((k) => {
    const d = TOWER_DEFS[k];
    return '<button type="button" class="cxItem' + (k === selTower ? ' sel' : '') + '" data-cxtower="' + k + '">'
      + '<span class="cxItemIco">' + icon(d.icon) + '</span><span class="cxItemTxt"><b>' + esc(d.name) + '</b><small>' + (TOWER_CATEGORIES[getTowerCategory(k)]?.icon || '') + (TOWER_CATEGORIES[getTowerCategory(k)]?.name || '') + ' · ' + d.cost + 'G'
      + (TOWER_UNLOCK_STAGE[k] && !TEST_UNLOCK_ALL_TOWERS_AND_BRANCHES ? ' · 🔒' : '') + '</small></span></button>';
  }).join('');
}

function mobListHtml() {
  const filters = [['all', '🌍 全部 (25)'], ...RACE_ORDER.map((rid) => [rid, MONSTER_RACES[rid].icon + ' ' + MONSTER_RACES[rid].name])].map(([k, lab]) =>
    '<button type="button" class="cxMobFilter' + (mobFilter === k ? ' active' : '') + '" data-cxmf="' + k + '">' + lab + '</button>').join('');
  let out = '<div class="cxMobFilters" id="codexMobFilters"><span class="cxMobFilterLab">入侵種族：</span>' + filters + '</div>';
  const showRaces = mobFilter === 'all' ? RACE_ORDER : [mobFilter];
  for (const rid of showRaces) {
    const race = MONSTER_RACES[rid];
    if (!race) continue;
    const mobs = RACIAL_MOB_KEYS.map((k) => RACIAL_MOBS[k]).filter((m) => m.race === rid);
    out += '<div class="cxGroup" style="border-left:3px solid ' + race.color + ';padding-left:8px;">'
      + race.icon + ' ' + esc(race.name) + '・' + esc(race.biomeName) + '（' + mobs.length + ' 隻）</div>';
    for (const m of mobs) {
      out += '<button type="button" class="cxItem' + (m.boss ? ' boss' : '') + (m.kind === selMob ? ' sel' : '') + '" data-cxmob="' + m.kind + '">'
        + '<span class="cxItemIco">' + racialMobBadgeSvg(m.kind) + '</span>'
        + '<span class="cxItemTxt"><b>' + esc(m.name) + '</b><small>' + esc(m.role) + (m.flying ? ' · ☁️ 俯衝飛行' : '') + (m.shieldPct ? ' · 🛡️ 一次盾' : '') + '</small></span></button>';
    }
  }
  return out;
}

function towerDetailHtml(k) {
  const d = TOWER_DEFS[k];
  const br = TOWER_BRANCHES[k];
  const combos = getCombosForTower(k);
  const gears = (TOWER_EXCLUSIVE_TEMPLATES[k] || []).map((id) => GEAR_TEMPLATES[id]);
  const set = TOWER_EXCLUSIVE_SET_EFFECTS[k];
  const pairs = EXCLUSIVE_PAIR_SYNERGIES[k] || [];
  const noAir = TOWER_NO_ANTI_AIR.has(k);
  const stats = [];
  const tCat = TOWER_CATEGORIES[getTowerCategory(k)] || TOWER_CATEGORIES.offense;
  stats.push(['定位分類', tCat.icon + ' ' + tCat.name]);
  stats.push(['建造費用', d.cost + 'G']);
  if (d.support) stats.push(['類型', '輔助']);
  else stats.push(['基礎傷害', String(d.damage)]);
  stats.push(['射程', d.globalRange ? '全地圖' : d.range + ' 格']);
  stats.push(['攻擊間隔', d.cooldown + ' 秒']);
  if (d.splash) stats.push(['爆炸半徑', d.splash + ' 格']);
  if (d.slow) stats.push(['減速', pct(d.slow) + '・' + d.slowTime + '秒']);
  if (d.critChance) stats.push(['天生暴擊', pct(d.critChance)]);
  if (d.bossBonus) stats.push(['對 Boss', '+' + pct(d.bossBonus)]);
  if (d.chainJumps) stats.push(['連鎖', d.chainJumps + ' 名']);
  if (k === 'miner') {
    stats.push(['每波結算', (d.mineGold || 45) + 'G / 波']);
    stats.push(['金礦加成', '射程內鎖定金礦每波 ×2']);
  } else if (k === 'summoner') {
    stats.push(['盟友上限', (d.soldierCount || 3) + ' 名（逆向推進）']);
    stats.push(['盟友存在時間', '約 26 秒（分支 28 秒、巨像 36 秒），時間到或波次結束即退場']);
    stats.push(['等級進階', 'Lv1 盾衛 → Lv2 劍士 → Lv3 聖騎士']);
  } else if (k === 'barracks') { stats.push(['英雄', '1 位（可插旗移動集結點）']); stats.push(['英雄大招', '每 4.5～6.5 秒自動施放']); }
  else if (d.soldierCount) stats.push(['士兵', d.soldierCount + ' 名']);
  if (d.burnDur) stats.push(['燃燒', d.burnDmg + '/秒・' + d.burnDur + '秒']);
  if (d.charmDur) stats.push(['魅惑', d.charmDur + ' 秒']);
  if (d.auraRate) stats.push(['光環', '攻速+' + pct(d.auraRate) + ' 暴擊+' + pct(d.auraCrit)]);
  stats.push(['對空攻擊', noAir ? ((k === 'aura' || k === 'miner') ? '— 不攻擊' : '🚫 無法對空') : '✅ 可以']);
  const unlock = TOWER_UNLOCK_STAGE[k] && !TEST_UNLOCK_ALL_TOWERS_AND_BRANCHES ? '<span class="cxBadge lock">🔒 通關' + esc(STAGE_SHORT_NAMES[TOWER_UNLOCK_STAGE[k]] || '') + '解鎖</span>' : (TOWER_UNLOCK_STAGE[k] ? '<span class="cxBadge">🧪 測試中全解鎖</span>' : '<span class="cxBadge">預設解鎖</span>');

  const setVars = TOWER_EXCLUSIVE_SET_VARIANTS[k];
  const setVarHtml = setVars
    ? '<section class="cxBlock"><h3 class="cxSec">👑 專屬三件套變化（依所選 3 件組合決定效果）</h3>'
      + '<p class="cxSetRule">同塔裝滿 3 件不同專屬裝備即可觸發三件套：裝齊<b>原版 3 件</b>保留經典效果；改搭<b>第 4 件</b>、<b>第 5 件</b>或<b>同時裝備第 4＋5 件</b>，會各自觸發不同的專屬三件套變化。</p>'
      + '<div class="cxCombos">'
      + ['classic', 'varA', 'varB', 'hybrid'].map((vk) => {
          const sv = setVars[vk];
          if (!sv) return '';
          return '<div class="cxCombo cxSetVar" style="--cc:' + (vk === 'classic' ? '#facc15' : vk === 'hybrid' ? '#c084fc' : '#38bdf8') + '"><div class="cxComboHead"><b>' + sv.icon + ' ' + esc(sv.title) + '</b><span>' + esc(sv.tag) + '</span></div><p>' + esc(sv.desc) + '</p></div>';
        }).join('')
      + '</div></section>'
    : '';

  return '<div class="cxDHead"><div class="cxDIco">' + icon(d.icon) + '</div><div class="cxDTitle"><h2>' + esc(d.name) + '</h2>'
    + '<div class="cxBadges">' + unlock + '<span class="cxBadge gold">💰 ' + d.cost + 'G</span>' + (d.support ? '<span class="cxBadge">輔助塔</span>' : '') + '</div></div></div>'
    + '<p class="cxDesc">' + esc(d.desc) + '</p>'
    + '<div class="cxStats">' + stats.map(([a, b]) => '<div class="cxStat"><span>' + esc(a) + '</span><b>' + esc(b) + '</b></div>').join('') + '</div>'
    + (br ? '<section class="cxBlock"><h3 class="cxSec">⭐ Lv' + TOWER_BRANCH_LEVEL + ' 升級分支（二選一，選定後永久保留）</h3><div class="cxBranches">'
      + ['a', 'b', 'c', 'd'].map((x) => { const v = br[x]; return '<div class="cxBranch" style="--bc:' + v.color + '"><div class="cxBrHead"><b>' + v.icon + ' ' + esc(v.name) + '</b><span>' + esc(v.tag) + '</span></div><p>' + esc(v.desc) + '</p></div>'; }).join('')
      + '</div></section>' : '')
    + '<section class="cxBlock"><h3 class="cxSec">🔗 相關組合效果</h3>'
    + (combos.length ? '<div class="cxCombos">' + combos.map((c) => '<div class="cxCombo" style="--cc:' + c.color + '"><div class="cxComboHead"><b>' + c.icon + ' ' + esc(c.name) + '</b><span>'
      + (c.auraBoost ? '光環輔助塔' : '搭配：' + c.towers.filter((t) => t !== k).map(towerName).map(esc).join('、')) + '</span></div><p>' + esc(c.desc) + '</p></div>').join('') + '</div>'
      : '<p class="cxMuted">目前沒有相關組合效果。</p>')
    + '</section>'
    + setVarHtml
    + (gears.length ? '<section class="cxBlock"><h3 class="cxSec">⚙️ 專屬裝備（5 選 3 配裝）</h3>'
    + '<div class="cxGears">' + gears.map((g, idx) => {
        const trait = g.trait && GEAR_TRAIT_DESC[g.trait] ? GEAR_TRAIT_DESC[g.trait] : '';
        const badge = idx < 3 ? '<span class="cxGearTag orig">原版</span>' : '<span class="cxGearTag ext">擴充</span>';
        return '<div class="cxGear"><div class="cxGearHead"><b>' + g.icon + ' ' + esc(g.name) + '</b>' + badge + '</div>'
          + (trait ? '<p class="cxGearTrait">✨ ' + esc(trait) + '</p>' : '')
          + '<p class="cxGearDesc">' + esc(g.desc) + '</p></div>';
      }).join('') + '</div></section>' : '')
    + (pairs.length ? '<section class="cxBlock"><h3 class="cxSec">🔗 兩件專屬配合（指定 2 件同時裝備即觸發）</h3><div class="cxCombos">'
      + pairs.map((pr) => '<div class="cxCombo" style="--cc:#38bdf8"><div class="cxComboHead"><b>' + pr.icon + ' ' + esc(pr.name) + '</b><span>'
        + esc((GEAR_TEMPLATES[pr.items[0]]?.name || pr.items[0]) + ' ＋ ' + (GEAR_TEMPLATES[pr.items[1]]?.name || pr.items[1])) + '</span></div><p>' + esc(pr.desc) + '</p></div>').join('') + '</div></section>' : '');
}

function mobDetailHtml(kind) {
  const m = RACIAL_MOBS[kind] || RACIAL_MOBS.demon_imp;
  const race = MONSTER_RACES[m.race];
  const biome = RACIAL_BIOMES[race.biomeId];
  const totalKills = (window.__playerCareerKills && Number(window.__playerCareerKills)) || 0;
  const extraStats = [];
  if (m.armor) extraStats.push(['物理護甲', '減傷 ' + pct(m.armor)]);
  if (m.shieldPct) extraStats.push(['一次性護盾', pct(m.shieldPct) + ' 血量（打破永不回盾）']);
  if (m.slowResist) extraStats.push(['減速抗性', pct(m.slowResist)]);
  if (m.burnImmune) extraStats.push(['元素免疫', '🔥 免疫燃燒']);
  if (m.swoopCycle) extraStats.push(['高低俯衝', '高空 ' + m.highDur + 's ⇄ 低空 ' + m.lowDur + 's']);
  return '<div class="cxDHead">'
    + '<div class="cxMob3dWrap"><canvas id="codexMob3dCanvas" width="210" height="155"></canvas><div class="cxMob3dCap">3D 純方塊模型預覽</div></div>'
    + '<div class="cxDTitle"><h2>' + race.icon + ' ' + esc(m.name) + '</h2>'
    + '<div class="cxBadges">'
    + '<span class="cxBadge region" style="--rc:' + race.color + '">' + race.icon + ' ' + esc(race.name) + '・' + esc(race.biomeName) + '</span>'
    + '<span class="cxBadge' + (m.boss ? ' boss' : m.elite ? ' gold' : '') + '">' + esc(m.role) + '</span>'
    + '<span class="cxBadge' + (m.flying ? ' fly' : '') + '">' + (m.flying ? '☁️ 高低俯衝空軍' : '🚶 地面部隊') + '</span>'
    + '</div>'
    + '<p class="cxDesc" style="margin-top:8px;">' + esc(m.desc) + '</p>'
    + '</div></div>'
    + '<div class="cxStats">'
    + '<div class="cxStat"><span>基礎血量</span><b>' + (m.boss ? 'Boss 級 (' + m.hp + '+)' : m.hp) + '</b></div>'
    + '<div class="cxStat"><span>移動速度</span><b>' + m.speed + '</b></div>'
    + '<div class="cxStat"><span>核心傷害</span><b>' + m.coreDmg + '</b></div>'
    + '<div class="cxStat"><span>出沒生態圖</span><b>' + biome.icon + ' ' + esc(biome.short) + '</b></div>'
    + extraStats.map(([a, b]) => '<div class="cxStat"><span>' + esc(a) + '</span><b>' + esc(b) + '</b></div>').join('')
    + '</div>'
    + '<section class="cxBlock"><h3 class="cxSec">✨ 專屬戰鬥特性</h3><ul class="cxSkills"><li>' + esc(m.skill) + '</li>'
    + (m.swoopCycle ? '<li>☁️ 高空巡航時僅「天空砲／狙擊雷射／磁暴雷電／對空分支」可鎖定；俯衝低空時所有地面防禦塔皆可全力集火！</li>' : '')
    + (m.shieldPct ? '<li>🛡️ 所有護盾打破後均不再自動恢復，高射速破盾塔表現極佳。</li>' : '')
    + '</ul></section>'
    + '<section class="cxBlock"><h3 class="cxSec">🌍 種族背景與克制建議</h3>'
    + '<p class="cxDesc">' + esc(race.lore) + '</p>'
    + '<p class="cxMuted">🎯 推薦克制塔：<b>' + esc(race.weakness) + '</b> ｜ 💎 生態圖產出：<b>' + race.icon + ' ' + esc(race.coreName) + '</b>'
    + (totalKills > 0 ? ' ｜ ⚔️ 生涯總擊殺：<b>' + totalKills + '</b>' : '') + '</p></section>'
    + (m.boss ? '<section class="cxBlock"><h3 class="cxSec">👑 領主戰利品與詞條</h3>'
      + '<p class="cxMuted">擊敗必掉對應 <b>' + esc(race.coreName) + '</b> 與 <b>領主精魄</b>，並有機會獲得專屬 3D 塔飾品（金色緊急懸賞掉率 ×2！）。</p>'
      + '<div class="cxAffix">' + Object.values(BOSS_AFFIXES).map((a) => '<span class="cxBadge">' + a.icon + ' ' + esc(a.name) + '：' + esc(a.desc) + '</span>').join('') + '</div></section>' : '');
}

function render() {
  root.querySelectorAll('.cxTab').forEach((t) => t.classList.toggle('active', t.dataset.cxtab === tab));
  const list = root.querySelector('#codexList');
  const detail = root.querySelector('#codexDetail');
  list.innerHTML = tab === 'towers' ? towerListHtml() : tab === 'weapons' ? weaponListHtml() : mobListHtml();
  detail.innerHTML = tab === 'towers' ? towerDetailHtml(selTower) : tab === 'weapons' ? weaponDetailHtml(selWeapon) : mobDetailHtml(selMob);
  detail.scrollTop = 0;
  if (tab === 'mobs') mountMob3dPreview(selMob);
  else stopMob3dPreview();
}

function gameEntered() {
  const join = document.getElementById('join');
  return !!join && join.classList.contains('hidden');
}
function refreshBtn() {
  const show = gameEntered();
  btn.classList.toggle('hidden', !show);
  if (!show && isOpen) closeCodex();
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
  stopMob3dPreview();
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
  if (t.dataset.cxweapon) { selWeapon = t.dataset.cxweapon; render(); return; }
  if (t.dataset.cxmob) { selMob = t.dataset.cxmob; render(); return; }
  if (t.dataset.cxmf) {
    mobFilter = t.dataset.cxmf;
    const first = mobFilter === 'all' ? 'demon_imp' : (RACIAL_MOB_KEYS.find((k) => RACIAL_MOBS[k].race === mobFilter) || 'demon_imp');
    selMob = first;
    render();
    root.querySelector('#codexList').scrollTop = 0;
    return;
  }
});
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
