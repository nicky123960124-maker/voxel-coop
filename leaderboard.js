// 第 7 批：🏆 榮譽排行榜（純榮譽紀錄，無每週結算獎勵）
// 只由伺服器端的遊戲結束／通關流程寫入；對外只提供唯讀查詢。
// data/leaderboard.json 以 .tmp → rename 原子寫入，並以序列化寫入鎖避免交錯。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ENDLESS_DIFFICULTY_IDS, normalizeEndlessDifficulty } from './shared/endless-config.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
export const LEADERBOARD_FILE = process.env.LEADERBOARD_FILE || path.join(ROOT, 'data', 'leaderboard.json');
export const LEADERBOARD_TOP_N = 50;
export const LEADERBOARD_VERSION = 1;
export const BIOME_STAGE_KEYS = ['lava_rift', 'spore_jungle', 'dragon_altar', 'gravity_crystal', 'cloud_islands'];
export const STANDARD_STAGE_KEYS = ['plains', 'tundra', 'hell', 'sky_islands', 'boss_rush', 'canyon', 'ruins', 'storm', 'graveyard'];
export const SPEEDRUN_STAGE_KEYS = [...BIOME_STAGE_KEYS, ...STANDARD_STAGE_KEYS];
export const LB_MODES = ['solo', 'coop'];

export function emptyLeaderboard() {
  return { version: LEADERBOARD_VERSION, updatedAt: 0, endless: {}, speedrun: {} };
}

let cache = null;
let writeChain = Promise.resolve();

function sanitizeLoaded(raw) {
  const out = emptyLeaderboard();
  if (!raw || typeof raw !== 'object') return out;
  for (const cat of ['endless', 'speedrun']) {
    const src = raw[cat];
    if (!src || typeof src !== 'object') continue;
    for (const [k, arr] of Object.entries(src)) {
      if (Array.isArray(arr)) out[cat][k] = arr.filter((e) => e && typeof e === 'object' && typeof e.teamKey === 'string');
    }
  }
  out.updatedAt = Number(raw.updatedAt) || 0;
  return out;
}

export function loadLeaderboard(force = false) {
  if (cache && !force) return cache;
  try {
    if (!fs.existsSync(LEADERBOARD_FILE)) {
      cache = emptyLeaderboard();
      atomicWriteSync(cache);
      return cache;
    }
    const txt = fs.readFileSync(LEADERBOARD_FILE, 'utf8');
    cache = sanitizeLoaded(JSON.parse(txt));
  } catch (err) {
    // 壞檔：保留一份損毀備份，改用空結構，避免伺服器無法啟動
    try { fs.copyFileSync(LEADERBOARD_FILE, LEADERBOARD_FILE + '.corrupt-' + Date.now()); } catch {}
    console.warn('[leaderboard] leaderboard.json 讀取失敗，已重建空排行榜：', err && err.message);
    cache = emptyLeaderboard();
    try { atomicWriteSync(cache); } catch {}
  }
  return cache;
}

function atomicWriteSync(data) {
  fs.mkdirSync(path.dirname(LEADERBOARD_FILE), { recursive: true });
  const tmp = LEADERBOARD_FILE + '.' + process.pid + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, LEADERBOARD_FILE);
}

// 序列化寫入鎖：所有寫入排隊，一次只做一次原子寫檔
function enqueueWrite(fn) {
  const run = writeChain.then(() => fn(), () => fn());
  writeChain = run.catch(() => {});
  return run;
}

export function flushLeaderboard() { return writeChain; }

export function boardKey(mode, sub) { return mode + ':' + sub; }

export function compareEndless(a, b) {
  return (b.highestWave - a.highestWave) || (a.clearTimeMs - b.clearTimeMs) || (b.totalDamage - a.totalDamage) || (a.recordedAt - b.recordedAt);
}
export function compareSpeedrun(a, b) {
  return (a.clearTimeMs - b.clearTimeMs) || ((b.baseHpPct || 0) - (a.baseHpPct || 0)) || (b.totalDamage - a.totalDamage) || (a.recordedAt - b.recordedAt);
}

function isBetter(category, cand, prev) {
  if (!prev) return true;
  const c = category === 'endless' ? compareEndless(cand, prev) : compareSpeedrun(cand, prev);
  return c < 0;
}

/**
 * 寫入一筆伺服器驗證過的紀錄。
 * entry: { category:'endless'|'speedrun', mode:'solo'|'coop', difficulty?, stageKey?, teamKey, players:[{key,name,topTowers,aceCore}],
 *          highestWave?, clearTimeMs, totalDamage, baseHpPct?, recordedAt }
 * 回傳 { ok, improved, rank, reason }
 */
export function recordLeaderboardEntry(entry) {
  return enqueueWrite(() => {
    const data = loadLeaderboard();
    if (!entry || (entry.category !== 'endless' && entry.category !== 'speedrun')) return { ok: false, reason: 'bad_category' };
    if (!LB_MODES.includes(entry.mode)) return { ok: false, reason: 'bad_mode' };
    const sub = entry.category === 'endless' ? normalizeEndlessDifficulty(entry.difficulty) : String(entry.stageKey || '');
    if (entry.category === 'speedrun' && !SPEEDRUN_STAGE_KEYS.includes(sub)) return { ok: false, reason: 'bad_stage' };
    const clearTimeMs = Math.round(Number(entry.clearTimeMs) || 0);
    if (!(clearTimeMs >= 3000)) return { ok: false, reason: 'too_short' };
    if (entry.category === 'endless' && !(Math.floor(Number(entry.highestWave) || 0) >= 1)) return { ok: false, reason: 'no_wave' };
    if (!entry.teamKey || !Array.isArray(entry.players) || !entry.players.length) return { ok: false, reason: 'no_players' };
    const boards = data[entry.category];
    const key = boardKey(entry.mode, sub);
    const list = Array.isArray(boards[key]) ? boards[key] : [];
    const clean = {
      teamKey: String(entry.teamKey).slice(0, 200),
      mode: entry.mode,
      players: entry.players.slice(0, 4).map((p) => ({
        key: String(p.key || '').slice(0, 80),
        name: String(p.name || '玩家').slice(0, 16),
        topTowers: Array.isArray(p.topTowers) ? p.topTowers.slice(0, 3).map((t) => ({ id: String(t.id || '').slice(0, 24), name: String(t.name || t.id || '').slice(0, 24), count: Math.max(0, Math.floor(Number(t.count) || 0)) })) : [],
        aceCore: p.aceCore ? { towerId: String(p.aceCore.towerId || '').slice(0, 24), coreId: String(p.aceCore.coreId || '').slice(0, 64), coreName: String(p.aceCore.coreName || '').slice(0, 32), rarity: String(p.aceCore.rarity || '').slice(0, 16), level: Math.max(1, Math.floor(Number(p.aceCore.level) || 1)) } : null,
      })),
      clearTimeMs,
      totalDamage: Math.max(0, Math.round(Number(entry.totalDamage) || 0)),
      recordedAt: Number(entry.recordedAt) || Date.now(),
    };
    if (entry.category === 'endless') { clean.difficulty = sub; clean.highestWave = Math.max(0, Math.floor(Number(entry.highestWave) || 0)); }
    else { clean.stageKey = sub; clean.baseHpPct = Math.max(0, Math.min(100, Math.round(Number(entry.baseHpPct) || 0))); clean.highestWave = Math.max(0, Math.floor(Number(entry.highestWave) || 0)); }
    const idx = list.findIndex((e) => e.teamKey === clean.teamKey);
    let improved = false;
    if (idx < 0) { list.push(clean); improved = true; }
    else if (isBetter(entry.category, clean, list[idx])) { list[idx] = clean; improved = true; }
    list.sort(entry.category === 'endless' ? compareEndless : compareSpeedrun);
    boards[key] = list.slice(0, LEADERBOARD_TOP_N);
    const rank = boards[key].findIndex((e) => e.teamKey === clean.teamKey);
    if (improved) {
      data.updatedAt = Date.now();
      atomicWriteSync(data);
    }
    return { ok: true, improved, rank: rank >= 0 ? rank + 1 : 0, kept: idx < 0 || improved };
  });
}

// 唯讀查詢
export function queryLeaderboard({ category, mode, difficulty, stageKey, playerKey } = {}) {
  const data = loadLeaderboard();
  const cat = category === 'speedrun' ? 'speedrun' : 'endless';
  const md = mode === 'coop' ? 'coop' : 'solo';
  const sub = cat === 'endless' ? normalizeEndlessDifficulty(difficulty) : (SPEEDRUN_STAGE_KEYS.includes(stageKey) ? stageKey : BIOME_STAGE_KEYS[0]);
  const list = (data[cat][boardKey(md, sub)] || []).slice(0, LEADERBOARD_TOP_N);
  const entries = list.map((e, i) => ({ rank: i + 1, ...e, teamKey: undefined, players: (e.players || []).map((p) => ({ ...p, key: undefined })) }));
  let mine = null;
  if (playerKey) {
    const i = list.findIndex((e) => (e.players || []).some((p) => p.key === playerKey) || String(e.teamKey).split('|').includes(playerKey));
    if (i >= 0) mine = { rank: i + 1, ...list[i], teamKey: undefined, players: (list[i].players || []).map((p) => ({ ...p, key: undefined })) };
  }
  return {
    ok: true, category: cat, mode: md, sub, difficulty: cat === 'endless' ? sub : undefined, stageKey: cat === 'speedrun' ? sub : undefined,
    entries, mine, updatedAt: data.updatedAt || 0, honorOnly: true,
    boards: { endlessDifficulties: ENDLESS_DIFFICULTY_IDS, biomeStages: BIOME_STAGE_KEYS, standardStages: STANDARD_STAGE_KEYS },
  };
}
