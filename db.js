// 玩家帳號資料層：有 DATABASE_URL 時用 Render PostgreSQL，否則自動改用本機 JSON 檔（data/players.json）
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import {
  refundRemovedPlayerTowerTech, makeStarterTowerGear,
  normalizeTowerGearBag, normalizeTowerGearEquipped,
  normalizeClearedStages, normalizeSupplyBuffs, normalizeAppearance,
  normalizeTowerBranchStats, normalizeTowerBranchUnlocked, normalizeTowerBranchLoadout, effectiveTowerBranchUnlocked, TEST_UNLOCK_ALL_TOWERS_AND_BRANCHES,
} from './shared/world.js';
import {
  normalizeCareerStats, normalizeAchievements, normalizeMastery,
  normalizePlayerExp, normalizeClaimedMilestones, normalizeTowerMeta,
  computeUnlockedMedals, normalizePinnedMedals,
} from './shared/progression.js';
import {
  normalizeMaterials, normalizeMagicCores, normalizeCorePity,
  normalizePlantCores, normalizeEquippedPlantCoreId, normalizeTowerPlantCores, normalizeBossCosmetics, migrateLegacyPlantCores, migrateWeaponAscensionAndTemplates,
} from './shared/plant-cores.js';
import {
  migratePremiumRow, normalizePremiumShop, needsPremiumMigration, isFutureSchema, walletTotal, defaultPremiumShop,
} from './premium-shop.js';
import {
  applyFreeMountClaim, applyBoostStartupRecover, sanitizeEquippedCosmetics,
} from './premium-shop-stage3.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const JSON_FILE = process.env.VOXEL_DATA_FILE || path.join(ROOT, 'data', 'players.json');
const BACKUP_FILE = process.env.VOXEL_BACKUP_FILE || (JSON_FILE.endsWith('.json') ? JSON_FILE.slice(0, -5) + '.backup.json' : JSON_FILE + '.backup.json');
const SECRET_FILE = path.join(path.dirname(JSON_FILE), '.session_secret');

let pool = null;
let mode = 'json';
let jsonCache = null;
let writeChain = Promise.resolve();
let backupDirty = false;
let backupTimer = null;

// Layer 3: Reusable per-account async lock (prevents concurrent currency/inventory races)
const accountLocks = new Map();
export function withAccountLock(accountId, fn) {
  const key = String(accountId || '').trim().toLowerCase();
  if (!key) return Promise.resolve().then(fn);
  const prev = accountLocks.get(key) || Promise.resolve();
  const next = prev.catch(() => {}).then(fn);
  accountLocks.set(key, next);
  next.finally(() => { if (accountLocks.get(key) === next) accountLocks.delete(key); });
  return next;
}

export function getDataDir() { return path.dirname(JSON_FILE); }
export function getJsonFilePath() { return JSON_FILE; }
export function getBackupFilePath() { return BACKUP_FILE; }

export function dbMode() { return mode; }

export async function initDb() {
  const url = process.env.DATABASE_URL;
  if (url) {
    try {
      const pg = (await import('pg')).default;
      const ssl = /render\.com/.test(url) ? { rejectUnauthorized: false } : false;
      pool = new pg.Pool({ connectionString: url, ssl, max: 4, idleTimeoutMillis: 30000, connectionTimeoutMillis: 10000 });
      pool.on('error', (e) => console.error('[db] pool error:', e.message));
      await pool.query(`CREATE TABLE IF NOT EXISTS players (
        username TEXT PRIMARY KEY,
        display_name TEXT,
        password_hash TEXT NOT NULL,
        best_wave INTEGER DEFAULT 0,
        best_kills INTEGER DEFAULT 0,
        best_damage BIGINT DEFAULT 0,
        equipped_gun JSONB,
        equipped_blade JSONB,
        inventory JSONB,
        updated_at TIMESTAMPTZ DEFAULT NOW()
      )`);
      // 自動遷移：鑽石 / 科技樹 / 造型 / 防禦塔配裝 / 防禦塔裝備（只新增欄位，不動既有帳號資料）
      await pool.query(`ALTER TABLE players
        ADD COLUMN IF NOT EXISTS diamonds INTEGER NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS tech_tree JSONB NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS owned_skins JSONB NOT NULL DEFAULT '["default"]'::jsonb,
        ADD COLUMN IF NOT EXISTS equipped_skin TEXT NOT NULL DEFAULT 'default',
        ADD COLUMN IF NOT EXISTS tower_loadout JSONB NOT NULL DEFAULT '["mg","ice","cannon"]'::jsonb,
        ADD COLUMN IF NOT EXISTS tower_gear_bag JSONB NOT NULL DEFAULT '[]'::jsonb,
        ADD COLUMN IF NOT EXISTS tower_gear_equipped JSONB NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS cleared_stages JSONB NOT NULL DEFAULT '[]'::jsonb,
        ADD COLUMN IF NOT EXISTS supply_buffs JSONB NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS player_color TEXT NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS owned_mounts JSONB NOT NULL DEFAULT '[]'::jsonb,
        ADD COLUMN IF NOT EXISTS equipped_mount TEXT NOT NULL DEFAULT '',
        ADD COLUMN IF NOT EXISTS mailbox JSONB NOT NULL DEFAULT '[]'::jsonb,
        ADD COLUMN IF NOT EXISTS mail_grants JSONB NOT NULL DEFAULT '[]'::jsonb,
        ADD COLUMN IF NOT EXISTS player_class TEXT NOT NULL DEFAULT 'swordsman',
        ADD COLUMN IF NOT EXISTS appearance JSONB NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS career_stats JSONB NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS achievements JSONB NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS mastery JSONB NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS pinned_medals JSONB NOT NULL DEFAULT '[]'::jsonb,
        ADD COLUMN IF NOT EXISTS player_exp INTEGER NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS claimed_level_milestones JSONB NOT NULL DEFAULT '[]'::jsonb,
        ADD COLUMN IF NOT EXISTS tower_meta JSONB NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS class_progress JSONB NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS red_diamonds INTEGER NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS market_coins INTEGER NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS tower_branch_stats JSONB NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS tower_branch_unlocked JSONB NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS tower_branch_loadout JSONB NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS materials JSONB NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS magic_cores JSONB NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS core_pity INTEGER NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS plant_cores JSONB NOT NULL DEFAULT '[]'::jsonb,
        ADD COLUMN IF NOT EXISTS equipped_plant_core_id TEXT NOT NULL DEFAULT '',
          ADD COLUMN IF NOT EXISTS tower_plant_cores JSONB NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS boss_cosmetics JSONB NOT NULL DEFAULT '{}'::jsonb`);
      // 假貨幣商店：新增 premium_shop JSONB 與帳號建立時間（只新增欄位，不動既有資料）
      await pool.query(`ALTER TABLE players
        ADD COLUMN IF NOT EXISTS premium_shop JSONB NOT NULL DEFAULT '{}'::jsonb,
        ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ`);
      console.log('[db] auto-migration ok (diamonds, tech_tree, owned_skins, equipped_skin, tower_loadout, tower_gear_bag, tower_gear_equipped, cleared_stages, supply_buffs)');
      mode = 'postgres';
      console.log('[db] connected to PostgreSQL');
      return mode;
    } catch (e) {
      console.error('[db] PostgreSQL 連線失敗，改用本機 JSON 檔：', e.message);
      pool = null;
    }
  }
  mode = 'json';
  loadJson();
  // Layer 5: Create/refresh backup on startup if main store has valid data, plus 5-min rolling backup
  try {
    if (fs.existsSync(JSON_FILE)) {
      const raw = fs.readFileSync(JSON_FILE, 'utf8');
      JSON.parse(raw); // verify valid JSON before overwriting backup
      atomicWriteSync(BACKUP_FILE, raw);
    }
  } catch (e) { console.error('[db] startup backup skipped:', e.message); }
  if (!backupTimer) {
    backupTimer = setInterval(() => {
      if (backupDirty) writeBackupNow().catch(() => {});
    }, 5 * 60 * 1000);
    backupTimer.unref?.();
  }
  console.log('[db] using local JSON store');
  return mode;
}

export async function migrateAllLegacyPlantCores(onMigrated) {
  const reports = [];
  if (mode === 'json') {
    const dbObj = loadJson();
    let anyChanged = false;
    for (const [accKey, row] of Object.entries(dbObj)) {
      if (!row || typeof row !== 'object') continue;
      const res = migrateLegacyPlantCores(row);
      const res2 = migrateWeaponAscensionAndTemplates(row);
      if (res.changed || res2.changed) {
        anyChanged = true;
        if (res.convertedCount > 0 || res2.migratedWeapons > 0) {
          const rep = { account: accKey, convertedCount: res.convertedCount, migratedWeapons: res2.migratedWeapons, refund: res.refund, ascendRefund: res2.refund };
          reports.push(rep);
          if (typeof onMigrated === 'function') {
            try { onMigrated(rep); } catch {}
          }
        }
      }
    }
    if (anyChanged) await saveJson();
    return reports;
  }
  if (pool) {
    const { rows } = await pool.query('SELECT username, plant_cores, equipped_plant_core_id, tower_plant_cores, materials FROM players');
    for (const r of rows) {
      const tmp = {
        plantCores: parseJsonField(r.plant_cores, []),
        equippedPlantCoreId: r.equipped_plant_core_id || '',
        towerPlantCores: parseJsonField(r.tower_plant_cores, {}),
        materials: parseJsonField(r.materials, {}),
      };
      const res = migrateLegacyPlantCores(tmp);
      const res2 = migrateWeaponAscensionAndTemplates(tmp);
      if (res.changed || res2.changed) {
        await pool.query(
          'UPDATE players SET plant_cores = $2::jsonb, equipped_plant_core_id = $3, tower_plant_cores = $4::jsonb, materials = $5::jsonb WHERE username = $1',
          [r.username, JSON.stringify(tmp.plantCores), tmp.equippedPlantCoreId, JSON.stringify({}), JSON.stringify(tmp.materials)]
        );
        if (res.convertedCount > 0 || res2.migratedWeapons > 0) {
          const rep = { account: r.username, convertedCount: res.convertedCount, migratedWeapons: res2.migratedWeapons, refund: res.refund, ascendRefund: res2.refund };
          reports.push(rep);
          if (typeof onMigrated === 'function') {
            try { onMigrated(rep); } catch {}
          }
        }
      }
    }
  }
  return reports;
}

function atomicWriteSync(target, data) {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const tmp = target + '.tmp';
  fs.writeFileSync(tmp, data, 'utf8');
  fs.renameSync(tmp, target);
}

async function atomicWriteAsync(target, data) {
  fs.mkdirSync(path.dirname(target), { recursive: true });
  const tmp = target + '.tmp';
  await fs.promises.writeFile(tmp, data, 'utf8');
  await fs.promises.rename(tmp, target);
}

function loadJson() {
  if (jsonCache) return jsonCache;
  try {
    const parsed = JSON.parse(fs.readFileSync(JSON_FILE, 'utf8'));
    if (parsed && typeof parsed === 'object') { jsonCache = parsed; return jsonCache; }
  } catch (e) {
    if (fs.existsSync(JSON_FILE)) {
      console.error('[db] primary JSON corrupted or unreadable, trying backup:', e.message);
      try {
        const bak = JSON.parse(fs.readFileSync(BACKUP_FILE, 'utf8'));
        if (bak && typeof bak === 'object') {
          jsonCache = bak;
          console.log('[db] recovered player store from backup:', BACKUP_FILE);
          return jsonCache;
        }
      } catch (e2) { console.error('[db] backup recovery failed:', e2.message); }
    }
  }
  jsonCache = {};
  return jsonCache;
}

export async function writeBackupNow() {
  if (mode !== 'json') return false;
  await writeChain;
  const data = JSON.stringify(loadJson(), null, 1);
  await atomicWriteAsync(BACKUP_FILE, data);
  backupDirty = false;
  return true;
}

function saveJson() {
  const data = JSON.stringify(jsonCache, null, 1);
  backupDirty = true;
  writeChain = writeChain.then(async () => {
    await atomicWriteAsync(JSON_FILE, data);
  }).catch((e) => console.error('[db] json save failed:', e.message));
  return writeChain;
}

function parseJsonField(v, d) {
  if (v === null || v === undefined) return d;
  if (typeof v === 'string') { try { return JSON.parse(v); } catch { return d; } }
  return v;
}

// 舊玩家塔科技退鑽：若 tech_tree 含已移除的 pt_* 節點，計算退款並清掉 key（回傳是否有變更）
function applyPtRefund(meta) {
  const rr = refundRemovedPlayerTowerTech(meta.techTree);
  if (!rr.changed) return null;
  meta.techTree = rr.tree;
  meta.diamonds = Math.max(0, Math.round(meta.diamonds || 0)) + rr.refund;
  return rr.refund;
}


// 商店第 2 段：實際擁有 = 原有 owned 清單 ∪ premium_shop.legacyGrants（規格 8.1）
function unionLegacyGrants(list, r, field) {
  const out = Array.isArray(list) ? [...list] : [];
  const ps = parseJsonField(r && r.premium_shop, null);
  const grants = ps && typeof ps === 'object' && ps.legacyGrants && Array.isArray(ps.legacyGrants[field]) ? ps.legacyGrants[field] : [];
  for (const id of grants) if (typeof id === 'string' && !out.includes(id)) out.push(id);
  return out;
}

function rowToProfile(r) {
  if (!r) return null;
  const bag = normalizeTowerGearBag(parseJsonField(r.tower_gear_bag, []));
  const eq = normalizeTowerGearEquipped(parseJsonField(r.tower_gear_equipped, {}), bag);
  const rawPC = parseJsonField(r.plant_cores, []);
  const pCores = normalizePlantCores(rawPC);
  const eqPlantCore = normalizeEquippedPlantCoreId(r.equipped_plant_core_id || '', pCores);
  const towerPC = normalizeTowerPlantCores(parseJsonField(r.tower_plant_cores, {}), pCores, eqPlantCore);
  return {
    username: r.display_name || r.username,
    key: r.username,
    bestWave: Number(r.best_wave) || 0,
    bestKills: Number(r.best_kills) || 0,
    bestDamage: Number(r.best_damage) || 0,
    equippedGun: r.equipped_gun || null,
    equippedBlade: r.equipped_blade || null,
    inventory: Array.isArray(r.inventory) ? r.inventory : [],
    diamonds: Math.max(0, Number(r.diamonds) || 0),
    redDiamonds: Math.max(0, Number(r.red_diamonds) || 0),
    marketCoins: Math.max(0, Math.round(Number(r.market_coins) || 0)),
    techTree: parseJsonField(r.tech_tree, {}),
    ownedSkins: unionLegacyGrants(parseJsonField(r.owned_skins, ['default']), r, 'skins'),
    equippedSkin: typeof r.equipped_skin === 'string' && r.equipped_skin ? r.equipped_skin : 'default',
    towerLoadout: parseJsonField(r.tower_loadout, ['mg', 'ice', 'cannon']),
    towerGearBag: bag,
    towerGearEquipped: eq,
    clearedStages: normalizeClearedStages(parseJsonField(r.cleared_stages, [])),
    supplyBuffs: normalizeSupplyBuffs(parseJsonField(r.supply_buffs, {})),
    playerColor: typeof r.player_color === 'string' ? r.player_color : '',
    ownedMounts: unionLegacyGrants(parseJsonField(r.owned_mounts, []), r, 'mounts'),
    equippedMount: typeof r.equipped_mount === 'string' ? r.equipped_mount : '',
    mailbox: Array.isArray(parseJsonField(r.mailbox, [])) ? parseJsonField(r.mailbox, []) : [],
    mailGrants: Array.isArray(parseJsonField(r.mail_grants, [])) ? parseJsonField(r.mail_grants, []) : [],
    appearance: normalizeAppearance(parseJsonField(r.appearance, {})),
    careerStats: normalizeCareerStats(parseJsonField(r.career_stats, {})),
    achievements: normalizeAchievements(parseJsonField(r.achievements, {})),
    mastery: normalizeMastery(parseJsonField(r.mastery, {})),
    unlockedMedals: computeUnlockedMedals(parseJsonField(r.achievements, {}), parseJsonField(r.mastery, {})),
    pinnedMedals: normalizePinnedMedals(parseJsonField(r.pinned_medals, []), computeUnlockedMedals(parseJsonField(r.achievements, {}), parseJsonField(r.mastery, {}))),
    playerExp: normalizePlayerExp(r.player_exp),
    claimedLevelMilestones: normalizeClaimedMilestones(parseJsonField(r.claimed_level_milestones, [])),
    towerMeta: normalizeTowerMeta(parseJsonField(r.tower_meta, {}), normalizeMastery(parseJsonField(r.mastery, {}))),
    towerBranchStats: normalizeTowerBranchStats(parseJsonField(r.tower_branch_stats, {})),
    towerBranchUnlocked: normalizeTowerBranchUnlocked(parseJsonField(r.tower_branch_unlocked, {}), parseJsonField(r.tower_branch_stats, {})),
    towerBranchLoadout: normalizeTowerBranchLoadout(parseJsonField(r.tower_branch_loadout, {}), effectiveTowerBranchUnlocked(parseJsonField(r.tower_branch_unlocked, {}), parseJsonField(r.tower_branch_stats, {}))),
    materials: normalizeMaterials(parseJsonField(r.materials, {})),
    magicCores: normalizeMagicCores(parseJsonField(r.magic_cores, {})),
    corePity: normalizeCorePity(r.core_pity),
    plantCores: pCores,
    equippedPlantCoreId: eqPlantCore,
    towerPlantCores: towerPC,
    bossCosmetics: normalizeBossCosmetics(parseJsonField(r.boss_cosmetics, {})),
    premiumShop: parseJsonField(r.premium_shop, null),
    equippedCosmetics: sanitizeEquippedCosmetics(parseJsonField(r.premium_shop, null)),
  };
}

// 讀取帳號時自動退還舊玩家塔科技鑽石並存檔（只在真的有舊節點時寫入）
async function migratePtRefund(key, prof) {
  if (!prof) return prof;
  if (!refundRemovedPlayerTowerTech(prof.techTree).changed) return prof;
  const r = await updateMeta(key, (meta) => { applyPtRefund(meta); return { ok: true }; });
  if (r && r.profile) return { ...r.profile, passwordHash: prof.passwordHash };
  return prof;
}

export const accountKey = (name) => String(name || '').trim().toLowerCase();

export async function getAccount(key) {
  if (mode === 'postgres') {
    const { rows } = await pool.query('SELECT * FROM players WHERE username = $1', [key]);
    return migratePtRefund(key, rows[0] ? { ...rowToProfile(rows[0]), passwordHash: rows[0].password_hash } : null);
  }
  const r = loadJson()[key];
  return migratePtRefund(key, r ? { ...rowToProfile(r), passwordHash: r.password_hash } : null);
}

export async function createAccount(key, displayName, passwordHash) {
  const starterBag = [makeStarterTowerGear()];
  const starterEq = normalizeTowerGearEquipped({}, starterBag);
  const newPs = defaultPremiumShop('clean_new');
  const starterMounts = ['sky_bird'];
  applyFreeMountClaim(newPs, { owned_mounts: starterMounts });
  if (mode === 'postgres') {
    const res = await pool.query(
      'INSERT INTO players (username, display_name, password_hash, tower_gear_bag, tower_gear_equipped, owned_mounts, premium_shop, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, NOW()) ON CONFLICT (username) DO NOTHING RETURNING *',
      [key, displayName, passwordHash, JSON.stringify(starterBag), JSON.stringify(starterEq), JSON.stringify(starterMounts), JSON.stringify(newPs)]);
    return res.rows[0] ? rowToProfile(res.rows[0]) : null; // null = 已被註冊
  }
  const db = loadJson();
  if (db[key]) return null;
  db[key] = {
    username: key, display_name: displayName, password_hash: passwordHash,
    best_wave: 0, best_kills: 0, best_damage: 0, equipped_gun: null, equipped_blade: null, inventory: [],
    diamonds: 0, red_diamonds: 0, market_coins: 0, tech_tree: {}, owned_skins: ['default'], equipped_skin: 'default',
    tower_loadout: ['mg', 'ice', 'cannon'],
    tower_gear_bag: starterBag, tower_gear_equipped: starterEq,
    cleared_stages: [], supply_buffs: {},
    player_color: '', owned_mounts: starterMounts, equipped_mount: '', appearance: normalizeAppearance({}),
    career_stats: normalizeCareerStats({}), achievements: {}, mastery: normalizeMastery({}), pinned_medals: [],
    created_at: new Date().toISOString(), premium_shop: newPs, // 商店上線後建立的帳號（含免費蒼穹飛鳥）
  };
  await saveJson();
  return rowToProfile(db[key]);
}

// 儲存進度：裝備/背包/防禦塔裝備覆寫；最佳紀錄只增不減
export async function saveProgress(key, { bestWave = 0, bestKills = 0, bestDamage = 0, equippedGun = null, equippedBlade = null, inventory = [], diamonds = undefined, towerGearBag = undefined, towerGearEquipped = undefined, clearedStages = undefined, supplyBuffs = undefined, careerStats = undefined, achievements = undefined, mastery = undefined, pinnedMedals = undefined, playerExp = undefined, claimedLevelMilestones = undefined, towerMeta = undefined, redDiamonds = undefined, marketCoins = undefined, towerBranchStats = undefined, towerBranchUnlocked = undefined, towerBranchLoadout = undefined, materials = undefined, magicCores = undefined, corePity = undefined, plantCores = undefined, equippedPlantCoreId = undefined, towerPlantCores = undefined, bossCosmetics = undefined }) {
  // 紅鑽已改為 premium_shop 錢包的鏡像：一般進度存檔不再寫入紅鑽，避免舊記憶體值覆蓋商店交易
  const hasRed = false; void redDiamonds;
  const hasMc = marketCoins !== undefined && marketCoins !== null;
  const hasMat = materials !== undefined && materials !== null;
  const hasMcores = magicCores !== undefined && magicCores !== null;
  const hasPity = typeof corePity === 'number' && Number.isFinite(corePity);
  const hasPC = Array.isArray(plantCores);
  const normPC = hasPC ? normalizePlantCores(plantCores) : null;
  const hasEqPC = typeof equippedPlantCoreId === 'string';
  const hasTowerPC = towerPlantCores !== undefined && towerPlantCores !== null;
  const hasBC = bossCosmetics !== undefined && bossCosmetics !== null;
  const hasTbs = towerBranchStats !== undefined && towerBranchStats !== null && typeof towerBranchStats === 'object';
  const hasTbu = towerBranchUnlocked !== undefined && towerBranchUnlocked !== null && typeof towerBranchUnlocked === 'object';
  const hasTbl = towerBranchLoadout !== undefined && towerBranchLoadout !== null && typeof towerBranchLoadout === 'object';
  const normTbs = hasTbs ? normalizeTowerBranchStats(towerBranchStats) : null;
  const normTbu = hasTbu ? normalizeTowerBranchUnlocked(towerBranchUnlocked, normTbs) : (hasTbs ? normalizeTowerBranchUnlocked({}, normTbs) : null);
  const normTbl = hasTbl ? normalizeTowerBranchLoadout(towerBranchLoadout, TEST_UNLOCK_ALL_TOWERS_AND_BRANCHES ? effectiveTowerBranchUnlocked(normTbu) : normTbu) : null;
  const hasDia = diamonds !== undefined && diamonds !== null;
  const hasGear = Array.isArray(towerGearBag);
  const normBag = hasGear ? normalizeTowerGearBag(towerGearBag) : null;
  const normEq = hasGear ? normalizeTowerGearEquipped(towerGearEquipped || {}, normBag) : null;
  const hasCleared = Array.isArray(clearedStages);
  const hasSupply = supplyBuffs !== undefined && supplyBuffs !== null;
  const hasCareer = careerStats !== undefined && careerStats !== null;
  const hasAch = achievements !== undefined && achievements !== null;
  const hasMastery = mastery !== undefined && mastery !== null;
  const hasPinned = Array.isArray(pinnedMedals);
  const hasLv = playerExp !== undefined && playerExp !== null;
  const hasMs = Array.isArray(claimedLevelMilestones);
  const hasTm = towerMeta !== undefined && towerMeta !== null;
  if (mode === 'postgres') {
    await pool.query(
      `UPDATE players SET
        best_wave = GREATEST(best_wave, $2), best_kills = GREATEST(best_kills, $3), best_damage = GREATEST(best_damage, $4),
        equipped_gun = $5, equipped_blade = $6, inventory = $7,
        diamonds = CASE WHEN $8::boolean THEN $9::integer ELSE diamonds END,
        tower_gear_bag = CASE WHEN $10::boolean THEN $11::jsonb ELSE tower_gear_bag END,
        tower_gear_equipped = CASE WHEN $10::boolean THEN $12::jsonb ELSE tower_gear_equipped END,
        cleared_stages = CASE WHEN $13::boolean THEN $14::jsonb ELSE cleared_stages END,
        supply_buffs = CASE WHEN $15::boolean THEN $16::jsonb ELSE supply_buffs END,
        player_class = CASE WHEN $17::boolean THEN $18::text ELSE player_class END,
        career_stats = CASE WHEN $19::boolean THEN $20::jsonb ELSE career_stats END,
        achievements = CASE WHEN $21::boolean THEN $22::jsonb ELSE achievements END,
        mastery = CASE WHEN $23::boolean THEN $24::jsonb ELSE mastery END,
        pinned_medals = CASE WHEN $25::boolean THEN $26::jsonb ELSE pinned_medals END,
        player_exp = CASE WHEN $27::boolean THEN $28::integer ELSE player_exp END,
        claimed_level_milestones = CASE WHEN $29::boolean THEN $30::jsonb ELSE claimed_level_milestones END,
        tower_meta = CASE WHEN $31::boolean THEN $32::jsonb ELSE tower_meta END,
        class_progress = CASE WHEN $33::boolean THEN $34::jsonb ELSE class_progress END,
        red_diamonds = CASE WHEN $35::boolean THEN $36::integer ELSE red_diamonds END,
        tower_branch_stats = CASE WHEN $37::boolean THEN $38::jsonb ELSE tower_branch_stats END,
        tower_branch_unlocked = CASE WHEN $39::boolean THEN $40::jsonb ELSE tower_branch_unlocked END,
        tower_branch_loadout = CASE WHEN $41::boolean THEN $42::jsonb ELSE tower_branch_loadout END,
        market_coins = CASE WHEN $43::boolean THEN $44::integer ELSE market_coins END,
        materials = CASE WHEN $45::boolean THEN $46::jsonb ELSE materials END,
        magic_cores = CASE WHEN $47::boolean THEN $48::jsonb ELSE magic_cores END,
        core_pity = CASE WHEN $49::boolean THEN $50::integer ELSE core_pity END,
        plant_cores = CASE WHEN $51::boolean THEN $52::jsonb ELSE plant_cores END,
        equipped_plant_core_id = CASE WHEN $53::boolean THEN $54::text ELSE equipped_plant_core_id END,
        boss_cosmetics = CASE WHEN $55::boolean THEN $56::jsonb ELSE boss_cosmetics END,
        tower_plant_cores = CASE WHEN $57::boolean THEN $58::jsonb ELSE tower_plant_cores END,
        updated_at = NOW()
       WHERE username = $1`,
      [
        key, bestWave | 0, bestKills | 0, Math.round(bestDamage),
        equippedGun ? JSON.stringify(equippedGun) : null,
        equippedBlade ? JSON.stringify(equippedBlade) : null,
        JSON.stringify(inventory || []),
        hasDia, hasDia ? Math.max(0, Math.round(diamonds)) : 0,
        hasGear, hasGear ? JSON.stringify(normBag) : '[]', hasGear ? JSON.stringify(normEq) : '{}',
        hasCleared, JSON.stringify(hasCleared ? normalizeClearedStages(clearedStages) : []), hasSupply, JSON.stringify(hasSupply ? normalizeSupplyBuffs(supplyBuffs) : {}),
        false, '',
        hasCareer, JSON.stringify(hasCareer ? normalizeCareerStats(careerStats) : {}),
        hasAch, JSON.stringify(hasAch ? normalizeAchievements(achievements) : {}),
        hasMastery, JSON.stringify(hasMastery ? normalizeMastery(mastery) : {}),
        hasPinned, JSON.stringify(hasPinned ? normalizePinnedMedals(pinnedMedals) : []),
        hasLv, hasLv ? normalizePlayerExp(playerExp) : 0,
        hasMs, JSON.stringify(hasMs ? normalizeClaimedMilestones(claimedLevelMilestones) : []),
        hasTm, JSON.stringify(hasTm ? normalizeTowerMeta(towerMeta) : {}),
        false, '{}',
        hasRed, hasRed ? Math.max(0, Math.round(redDiamonds)) : 0,
        hasTbs, JSON.stringify(normTbs || {}),
        hasTbu, JSON.stringify(normTbu || {}),
        hasTbl, JSON.stringify(normTbl || {}),
        hasMc, hasMc ? Math.max(0, Math.round(marketCoins)) : 0,
        hasMat, JSON.stringify(hasMat ? normalizeMaterials(materials) : {}),
        hasMcores, JSON.stringify(hasMcores ? normalizeMagicCores(magicCores) : {}),
        hasPity, hasPity ? normalizeCorePity(corePity) : 0,
        hasPC, JSON.stringify(normPC || []),
        hasEqPC, hasEqPC ? (hasPC ? normalizeEquippedPlantCoreId(equippedPlantCoreId, normPC) : equippedPlantCoreId) : '',
        hasBC, JSON.stringify(hasBC ? normalizeBossCosmetics(bossCosmetics) : {}),
        hasTowerPC, JSON.stringify(hasTowerPC ? normalizeTowerPlantCores(towerPlantCores, hasPC ? normalizePlantCores(plantCores) : []) : {}),
      ]);
    return;
  }
  const db = loadJson();
  const r = db[key];
  if (!r) return;
  r.best_wave = Math.max(Number(r.best_wave) || 0, bestWave | 0);
  r.best_kills = Math.max(Number(r.best_kills) || 0, bestKills | 0);
  r.best_damage = Math.max(Number(r.best_damage) || 0, Math.round(bestDamage));
  r.equipped_gun = equippedGun; r.equipped_blade = equippedBlade; r.inventory = inventory || [];
  if (hasDia) r.diamonds = Math.max(0, Math.round(diamonds));
  if (hasGear) { r.tower_gear_bag = normBag; r.tower_gear_equipped = normEq; }
  if (hasCleared) r.cleared_stages = normalizeClearedStages(clearedStages);
  if (hasSupply) r.supply_buffs = normalizeSupplyBuffs(supplyBuffs);
  if (hasCareer) r.career_stats = normalizeCareerStats(careerStats);
  if (hasAch) r.achievements = normalizeAchievements(achievements);
  if (hasMastery) r.mastery = normalizeMastery(mastery);
  if (hasPinned) r.pinned_medals = normalizePinnedMedals(pinnedMedals, computeUnlockedMedals(r.achievements, r.mastery));
  if (hasLv) r.player_exp = normalizePlayerExp(playerExp);
  if (hasMs) r.claimed_level_milestones = normalizeClaimedMilestones(claimedLevelMilestones);
  if (hasTm) r.tower_meta = normalizeTowerMeta(towerMeta);
  if (hasRed) r.red_diamonds = Math.max(0, Math.round(redDiamonds));
  if (hasMc) r.market_coins = Math.max(0, Math.round(marketCoins));
  if (hasMat) r.materials = normalizeMaterials(materials);
  if (hasMcores) r.magic_cores = normalizeMagicCores(magicCores);
  if (hasPity) r.core_pity = normalizeCorePity(corePity);
  if (hasPC) r.plant_cores = normPC;
  if (hasEqPC) r.equipped_plant_core_id = normalizeEquippedPlantCoreId(equippedPlantCoreId, r.plant_cores || []);
  if (hasTowerPC) r.tower_plant_cores = normalizeTowerPlantCores(towerPlantCores, r.plant_cores || [], r.equipped_plant_core_id || '');
  if (hasBC) r.boss_cosmetics = normalizeBossCosmetics(bossCosmetics);
  if (hasTbs) r.tower_branch_stats = normTbs;
  if (hasTbu) r.tower_branch_unlocked = normalizeTowerBranchUnlocked(towerBranchUnlocked, r.tower_branch_stats);
  if (hasTbl) r.tower_branch_loadout = normalizeTowerBranchLoadout(towerBranchLoadout, TEST_UNLOCK_ALL_TOWERS_AND_BRANCHES ? effectiveTowerBranchUnlocked(r.tower_branch_unlocked) : r.tower_branch_unlocked); // 解鎖表本身仍存真實值
  await saveJson();
}

// ---------- 大廳：鑽石 / 科技樹 / 造型 / 防禦塔配裝與裝備 ----------
export async function updateMeta(key, mutator) {
  if (mode === 'postgres') {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const { rows } = await client.query('SELECT * FROM players WHERE username = $1 FOR UPDATE', [key]);
      if (!rows[0]) { await client.query('ROLLBACK'); return { ok: false, error: '找不到帳號', missing: true }; }
      const prof = rowToProfile(rows[0]);
      const meta = {
        diamonds: prof.diamonds,
        marketCoins: Math.max(0, Math.round(prof.marketCoins || 0)),
        techTree: { ...(prof.techTree || {}) },
        ownedSkins: Array.isArray(prof.ownedSkins) ? [...prof.ownedSkins] : ['default'],
        equippedSkin: prof.equippedSkin,
        towerLoadout: Array.isArray(prof.towerLoadout) ? [...prof.towerLoadout] : ['mg', 'ice', 'cannon'],
        towerGearBag: normalizeTowerGearBag(prof.towerGearBag),
        towerGearEquipped: normalizeTowerGearEquipped(prof.towerGearEquipped, prof.towerGearBag),
        clearedStages: normalizeClearedStages(prof.clearedStages),
        supplyBuffs: normalizeSupplyBuffs(prof.supplyBuffs),
        playerColor: typeof prof.playerColor === 'string' ? prof.playerColor : '',
        ownedMounts: Array.isArray(prof.ownedMounts) ? [...prof.ownedMounts] : [],
        equippedMount: typeof prof.equippedMount === 'string' ? prof.equippedMount : '',
        mailbox: Array.isArray(prof.mailbox) ? prof.mailbox.map((m) => ({ ...m })) : [],
        mailGrants: Array.isArray(prof.mailGrants) ? [...prof.mailGrants] : [],
        appearance: normalizeAppearance(prof.appearance),
        careerStats: normalizeCareerStats(prof.careerStats),
        achievements: normalizeAchievements(prof.achievements),
        mastery: normalizeMastery(prof.mastery),
        pinnedMedals: normalizePinnedMedals(prof.pinnedMedals, prof.unlockedMedals),
        bestWave: prof.bestWave || 0,
        bestKills: prof.bestKills || 0,
        materials: normalizeMaterials(prof.materials),
        magicCores: normalizeMagicCores(prof.magicCores),
        corePity: normalizeCorePity(prof.corePity),
        plantCores: normalizePlantCores(prof.plantCores),
        equippedPlantCoreId: normalizeEquippedPlantCoreId(prof.equippedPlantCoreId, prof.plantCores),
    towerPlantCores: normalizeTowerPlantCores(prof.towerPlantCores, prof.plantCores, prof.equippedPlantCoreId),
        towerPlantCores: normalizeTowerPlantCores(prof.towerPlantCores, prof.plantCores, prof.equippedPlantCoreId),
        bossCosmetics: normalizeBossCosmetics(prof.bossCosmetics),
      };
      const ptRefund = applyPtRefund(meta);
      const r = mutator(meta) || { ok: true };
      if (!r.ok && ptRefund === null) { await client.query('ROLLBACK'); return { ...r, profile: prof }; }
      if (!r.ok) {
        const up0 = await client.query(
          'UPDATE players SET diamonds = $2, tech_tree = $3, updated_at = NOW() WHERE username = $1 RETURNING *',
          [key, meta.diamonds, JSON.stringify(meta.techTree)]);
        await client.query('COMMIT');
        return { ...r, profile: rowToProfile(up0.rows[0]) };
      }
      meta.towerGearBag = normalizeTowerGearBag(meta.towerGearBag);
      meta.towerGearEquipped = normalizeTowerGearEquipped(meta.towerGearEquipped, meta.towerGearBag);
      const normAch = normalizeAchievements(meta.achievements);
      const normMas = normalizeMastery(meta.mastery);
      const normPinned = normalizePinnedMedals(meta.pinnedMedals, computeUnlockedMedals(normAch, normMas));
      const up = await client.query(
        'UPDATE players SET diamonds = $2, tech_tree = $3, owned_skins = $4, equipped_skin = $5, tower_loadout = $6, tower_gear_bag = $7, tower_gear_equipped = $8, cleared_stages = $9, supply_buffs = $10, player_color = $11, owned_mounts = $12, equipped_mount = $13, mailbox = $14, mail_grants = $15, appearance = $16, career_stats = $17, achievements = $18, mastery = $19, pinned_medals = $20, market_coins = $21, materials = $22, magic_cores = $23, core_pity = $24, plant_cores = $25, equipped_plant_core_id = $26, boss_cosmetics = $27, tower_plant_cores = $28, updated_at = NOW() WHERE username = $1 RETURNING *',
        [
          key, Math.max(0, Math.round(meta.diamonds)), JSON.stringify(meta.techTree),
          JSON.stringify(meta.ownedSkins), meta.equippedSkin,
          JSON.stringify(meta.towerLoadout || ['mg', 'ice', 'cannon']),
          JSON.stringify(meta.towerGearBag), JSON.stringify(meta.towerGearEquipped),
          JSON.stringify(normalizeClearedStages(meta.clearedStages)), JSON.stringify(normalizeSupplyBuffs(meta.supplyBuffs)),
          meta.playerColor || '', JSON.stringify(meta.ownedMounts || []), meta.equippedMount || '',
          JSON.stringify(Array.isArray(meta.mailbox) ? meta.mailbox.slice(0, 50) : []),
          JSON.stringify(Array.isArray(meta.mailGrants) ? meta.mailGrants : []),
          JSON.stringify(normalizeAppearance(meta.appearance)),
          JSON.stringify(normalizeCareerStats(meta.careerStats)),
          JSON.stringify(normAch),
          JSON.stringify(normMas),
          JSON.stringify(normPinned),
          Math.max(0, Math.round(meta.marketCoins || 0)),
          JSON.stringify(normalizeMaterials(meta.materials)),
          JSON.stringify(normalizeMagicCores(meta.magicCores)),
          normalizeCorePity(meta.corePity),
          JSON.stringify(normalizePlantCores(meta.plantCores)),
          normalizeEquippedPlantCoreId(meta.equippedPlantCoreId, normalizePlantCores(meta.plantCores)),
          JSON.stringify(normalizeBossCosmetics(meta.bossCosmetics)),
          JSON.stringify(normalizeTowerPlantCores(meta.towerPlantCores, normalizePlantCores(meta.plantCores), meta.equippedPlantCoreId)),
        ]);
      await client.query('COMMIT');
      return { ok: true, profile: rowToProfile(up.rows[0]) };
    } catch (e) {
      try { await client.query('ROLLBACK'); } catch {}
      throw e;
    } finally { client.release(); }
  }
  const db = loadJson();
  const row = db[key];
  if (!row) return { ok: false, error: '找不到帳號', missing: true };
  const prof = rowToProfile(row);
  const meta = {
    diamonds: prof.diamonds,
    marketCoins: Math.max(0, Math.round(prof.marketCoins || 0)),
    techTree: { ...(prof.techTree || {}) },
    ownedSkins: Array.isArray(prof.ownedSkins) ? [...prof.ownedSkins] : ['default'],
    equippedSkin: prof.equippedSkin,
    towerLoadout: Array.isArray(prof.towerLoadout) ? [...prof.towerLoadout] : ['mg', 'ice', 'cannon'],
    towerGearBag: normalizeTowerGearBag(prof.towerGearBag),
    towerGearEquipped: normalizeTowerGearEquipped(prof.towerGearEquipped, prof.towerGearBag),
    clearedStages: normalizeClearedStages(prof.clearedStages),
    supplyBuffs: normalizeSupplyBuffs(prof.supplyBuffs),
    playerColor: typeof prof.playerColor === 'string' ? prof.playerColor : '',
    ownedMounts: Array.isArray(prof.ownedMounts) ? [...prof.ownedMounts] : [],
    equippedMount: typeof prof.equippedMount === 'string' ? prof.equippedMount : '',
    mailbox: Array.isArray(prof.mailbox) ? prof.mailbox.map((m) => ({ ...m })) : [],
    mailGrants: Array.isArray(prof.mailGrants) ? [...prof.mailGrants] : [],
    appearance: normalizeAppearance(prof.appearance),
    careerStats: normalizeCareerStats(prof.careerStats),
    achievements: normalizeAchievements(prof.achievements),
    mastery: normalizeMastery(prof.mastery),
    pinnedMedals: normalizePinnedMedals(prof.pinnedMedals, prof.unlockedMedals),
    bestWave: prof.bestWave || 0,
    bestKills: prof.bestKills || 0,
    materials: normalizeMaterials(prof.materials),
    magicCores: normalizeMagicCores(prof.magicCores),
    corePity: normalizeCorePity(prof.corePity),
    plantCores: normalizePlantCores(prof.plantCores),
    equippedPlantCoreId: normalizeEquippedPlantCoreId(prof.equippedPlantCoreId, prof.plantCores),
    bossCosmetics: normalizeBossCosmetics(prof.bossCosmetics),
  };
  const ptRefund = applyPtRefund(meta);
  const r = mutator(meta) || { ok: true };
  if (!r.ok && ptRefund === null) return { ...r, profile: prof };
  if (!r.ok) {
    row.diamonds = meta.diamonds; row.tech_tree = meta.techTree;
    await saveJson();
    return { ...r, profile: rowToProfile(row) };
  }
  meta.towerGearBag = normalizeTowerGearBag(meta.towerGearBag);
  meta.towerGearEquipped = normalizeTowerGearEquipped(meta.towerGearEquipped, meta.towerGearBag);
  row.diamonds = Math.max(0, Math.round(meta.diamonds));
  row.market_coins = Math.max(0, Math.round(meta.marketCoins || 0));
  row.tech_tree = meta.techTree; row.owned_skins = meta.ownedSkins; row.equipped_skin = meta.equippedSkin;
  row.tower_loadout = meta.towerLoadout || ['mg', 'ice', 'cannon'];
  row.tower_gear_bag = meta.towerGearBag;
  row.tower_gear_equipped = meta.towerGearEquipped;
  row.cleared_stages = normalizeClearedStages(meta.clearedStages);
  row.supply_buffs = normalizeSupplyBuffs(meta.supplyBuffs);
  row.player_color = meta.playerColor || ''; row.owned_mounts = meta.ownedMounts || []; row.equipped_mount = meta.equippedMount || '';
  row.mailbox = Array.isArray(meta.mailbox) ? meta.mailbox.slice(0, 50) : [];
  row.mail_grants = Array.isArray(meta.mailGrants) ? meta.mailGrants : [];
  row.appearance = normalizeAppearance(meta.appearance);
  row.career_stats = normalizeCareerStats(meta.careerStats);
  row.achievements = normalizeAchievements(meta.achievements);
  row.mastery = normalizeMastery(meta.mastery);
  row.pinned_medals = normalizePinnedMedals(meta.pinnedMedals, computeUnlockedMedals(row.achievements, row.mastery));
  row.materials = normalizeMaterials(meta.materials);
  row.magic_cores = normalizeMagicCores(meta.magicCores);
  row.core_pity = normalizeCorePity(meta.corePity);
  row.plant_cores = normalizePlantCores(meta.plantCores);
  row.equipped_plant_core_id = normalizeEquippedPlantCoreId(meta.equippedPlantCoreId, row.plant_cores);
  row.tower_plant_cores = normalizeTowerPlantCores(meta.towerPlantCores, row.plant_cores, row.equipped_plant_core_id);
  row.boss_cosmetics = normalizeBossCosmetics(meta.bossCosmetics);
  await saveJson();
  return { ok: true, profile: rowToProfile(row) };
}

// 雙帳號原子交易：Postgres 用交易 + 依帳號鍵字典序 FOR UPDATE 防死鎖；JSON 單次原子寫入
export async function tradeSwap(keyA, keyB, mutator) {
  if (!keyA || !keyB || keyA === keyB) return { ok: false, error: '無法與自己交易' };
  const [firstKey, secondKey] = keyA < keyB ? [keyA, keyB] : [keyB, keyA];
  if (mode === 'postgres') {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const r1 = await client.query('SELECT * FROM players WHERE username = $1 FOR UPDATE', [firstKey]);
      const r2 = await client.query('SELECT * FROM players WHERE username = $1 FOR UPDATE', [secondKey]);
      if (!r1.rows[0] || !r2.rows[0]) {
        await client.query('ROLLBACK');
        return { ok: false, error: '找不到交易對象的帳號資料' };
      }
      const rowA = firstKey === keyA ? r1.rows[0] : r2.rows[0];
      const rowB = firstKey === keyA ? r2.rows[0] : r1.rows[0];
      const toMeta = (row) => {
        const prof = rowToProfile(row);
        const bag = normalizeTowerGearBag(prof.towerGearBag);
        return {
          diamonds: Math.max(0, Math.round(prof.diamonds || 0)),
          towerGearBag: bag,
          towerGearEquipped: normalizeTowerGearEquipped(prof.towerGearEquipped, bag),
        };
      };
      const metaA = toMeta(rowA);
      const metaB = toMeta(rowB);
      const res = mutator(metaA, metaB) || { ok: true };
      if (!res.ok) {
        await client.query('ROLLBACK');
        return res;
      }
      metaA.towerGearBag = normalizeTowerGearBag(metaA.towerGearBag);
      metaA.towerGearEquipped = normalizeTowerGearEquipped(metaA.towerGearEquipped, metaA.towerGearBag);
      metaB.towerGearBag = normalizeTowerGearBag(metaB.towerGearBag);
      metaB.towerGearEquipped = normalizeTowerGearEquipped(metaB.towerGearEquipped, metaB.towerGearBag);
      const upA = await client.query(
        'UPDATE players SET diamonds = $2, tower_gear_bag = $3, tower_gear_equipped = $4, updated_at = NOW() WHERE username = $1 RETURNING *',
        [keyA, Math.max(0, Math.round(metaA.diamonds)), JSON.stringify(metaA.towerGearBag), JSON.stringify(metaA.towerGearEquipped)]
      );
      const upB = await client.query(
        'UPDATE players SET diamonds = $2, tower_gear_bag = $3, tower_gear_equipped = $4, updated_at = NOW() WHERE username = $1 RETURNING *',
        [keyB, Math.max(0, Math.round(metaB.diamonds)), JSON.stringify(metaB.towerGearBag), JSON.stringify(metaB.towerGearEquipped)]
      );
      await client.query('COMMIT');
      return { ok: true, profileA: rowToProfile(upA.rows[0]), profileB: rowToProfile(upB.rows[0]) };
    } catch (e) {
      try { await client.query('ROLLBACK'); } catch {}
      throw e;
    } finally { client.release(); }
  }
  const db = loadJson();
  const rowA = db[keyA], rowB = db[keyB];
  if (!rowA || !rowB) return { ok: false, error: '找不到交易對象的帳號資料' };
  const toMeta = (row) => {
    const prof = rowToProfile(row);
    const bag = normalizeTowerGearBag(prof.towerGearBag);
    return {
      diamonds: Math.max(0, Math.round(prof.diamonds || 0)),
      towerGearBag: bag,
      towerGearEquipped: normalizeTowerGearEquipped(prof.towerGearEquipped, bag),
    };
  };
  const metaA = toMeta(rowA);
  const metaB = toMeta(rowB);
  const res = mutator(metaA, metaB) || { ok: true };
  if (!res.ok) return res;
  metaA.towerGearBag = normalizeTowerGearBag(metaA.towerGearBag);
  metaA.towerGearEquipped = normalizeTowerGearEquipped(metaA.towerGearEquipped, metaA.towerGearBag);
  metaB.towerGearBag = normalizeTowerGearBag(metaB.towerGearBag);
  metaB.towerGearEquipped = normalizeTowerGearEquipped(metaB.towerGearEquipped, metaB.towerGearBag);
  rowA.diamonds = Math.max(0, Math.round(metaA.diamonds));
  rowA.tower_gear_bag = metaA.towerGearBag;
  rowA.tower_gear_equipped = metaA.towerGearEquipped;
  rowB.diamonds = Math.max(0, Math.round(metaB.diamonds));
  rowB.tower_gear_bag = metaB.towerGearBag;
  rowB.tower_gear_equipped = metaB.towerGearEquipped;
  await saveJson();
  return { ok: true, profileA: rowToProfile(rowA), profileB: rowToProfile(rowB) };
}

export async function dbHealth() {
  if (mode === 'postgres') { try { await pool.query('SELECT 1'); return { mode, ok: true }; } catch (e) { return { mode, ok: false }; } }
  return { mode, ok: true };
}

// ---------- 密碼雜湊（scrypt + 隨機鹽）----------
export function hashPassword(pw) {
  const salt = crypto.randomBytes(16).toString('hex');
  const h = crypto.scryptSync(String(pw), salt, 64).toString('hex');
  return 'scrypt$' + salt + '$' + h;
}
export function verifyPassword(pw, stored) {
  try {
    const [alg, salt, h] = String(stored).split('$');
    if (alg !== 'scrypt') return false;
    const a = Buffer.from(h, 'hex');
    const b = crypto.scryptSync(String(pw), salt, 64);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch { return false; }
}

// ---------- 登入權杖（HMAC-SHA256）----------
let secret = null;
function getSecret() {
  if (secret) return secret;
  if (process.env.SESSION_SECRET) { secret = process.env.SESSION_SECRET; return secret; }
  if (process.env.DATABASE_URL) { secret = crypto.createHash('sha256').update('voxel-coop-session:' + process.env.DATABASE_URL).digest('hex'); return secret; }
  try { secret = fs.readFileSync(SECRET_FILE, 'utf8').trim(); if (secret) return secret; } catch {}
  secret = crypto.randomBytes(32).toString('hex');
  try { fs.mkdirSync(path.dirname(SECRET_FILE), { recursive: true }); fs.writeFileSync(SECRET_FILE, secret, { mode: 0o600 }); } catch {}
  return secret;
}
const b64u = (buf) => Buffer.from(buf).toString('base64url');
export function signToken(key, ttlMs = 90 * 24 * 3600 * 1000) {
  const payload = b64u(JSON.stringify({ k: key, exp: Date.now() + ttlMs }));
  const sig = crypto.createHmac('sha256', getSecret()).update(payload).digest('base64url');
  return payload + '.' + sig;
}
export function verifyToken(token) {
  try {
    const [payload, sig] = String(token || '').split('.');
    if (!payload || !sig) return null;
    const expect = crypto.createHmac('sha256', getSecret()).update(payload).digest('base64url');
    const a = Buffer.from(sig), b = Buffer.from(expect);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!data.k || !(data.exp > Date.now())) return null;
    return data.k;
  } catch { return null; }
}

export async function listAccountKeys() {
  if (mode === 'postgres') {
    const { rows } = await pool.query('SELECT username FROM players');
    return rows.map((r) => r.username);
  }
  return Object.keys(loadJson());
}

export async function deliverMail(targetKeys, mailItem) {
  const keys = [...new Set((targetKeys || []).map((k) => String(k || '').trim().toLowerCase()).filter(Boolean))];
  const delivered = [];
  for (const key of keys) {
    const r = await updateMeta(key, (meta) => {
      const box = Array.isArray(meta.mailbox) ? meta.mailbox : [];
      box.unshift({ ...mailItem, claimed: false });
      meta.mailbox = box.slice(0, 50);
      return { ok: true };
    });
    if (r && r.ok) delivered.push(key);
  }
  return delivered;
}

// ==================== 假貨幣商店：premium_shop 唯一寫入入口 ====================
// 可回報失敗的 JSON 寫入：等寫入鏈輪到自己，失敗時丟出錯誤讓呼叫端還原記憶體
async function saveJsonStrict() {
  const data = JSON.stringify(jsonCache, null, 1);
  backupDirty = true;
  const run = writeChain.then(() => atomicWriteAsync(JSON_FILE, data));
  writeChain = run.catch((e) => console.error('[db] json save failed:', e.message));
  await run;
}

// 啟動時遷移一次：沒有 premium_shop 或為 {} 的帳號建立預設值並轉入既有紅鑽；已遷移的只補缺少欄位
export async function migrateAllPremiumShop() {
  const now = Date.now();
  if (mode === 'postgres') {
    const { rows } = await pool.query('SELECT username, red_diamonds, owned_mounts, premium_shop FROM players');
    let migrated = 0;
    for (const r of rows) {
      const row = {
        red_diamonds: r.red_diamonds,
        owned_mounts: parseJsonField(r.owned_mounts, []),
        premium_shop: parseJsonField(r.premium_shop, null),
      };
      const wasTodo = needsPremiumMigration(row);
      let changed = migratePremiumRow(row, 'legacy', now);
      if (!isFutureSchema(row.premium_shop)) {
        const before = JSON.stringify(row.premium_shop);
        const beforeMounts = JSON.stringify(row.owned_mounts);
        row.premium_shop = normalizePremiumShop(cloneJson(row.premium_shop), now);
        // 規格 4.2：全員免費取得蒼穹飛鳥；規格 5.5：啟動時還原未完成的 reserved／active 加成
        applyFreeMountClaim(row.premium_shop, row);
        applyBoostStartupRecover(row.premium_shop);
        if (JSON.stringify(row.premium_shop) !== before || JSON.stringify(row.owned_mounts) !== beforeMounts) changed = true;
      }
      if (!changed) continue;
      await pool.query('UPDATE players SET premium_shop = $2::jsonb, red_diamonds = $3, owned_mounts = $4::jsonb WHERE username = $1',
        [r.username, JSON.stringify(row.premium_shop), isFutureSchema(row.premium_shop) ? int0db(r.red_diamonds) : walletTotal(row.premium_shop), JSON.stringify(row.owned_mounts)]);
      if (wasTodo) migrated++;
    }
    return migrated;
  }
  const dbObj = loadJson();
  const todo = Object.values(dbObj).filter((row) => row && typeof row === 'object' && needsPremiumMigration(row));
  if (todo.length) await writeBackupNow(); // 遷移前先備份
  let changed = false;
  for (const row of Object.values(dbObj)) {
    if (!row || typeof row !== 'object') continue;
    if (migratePremiumRow(row, 'legacy', now)) changed = true;
    if (isFutureSchema(row.premium_shop)) continue; // 比程式新的資料不碰
    const before = JSON.stringify(row.premium_shop);
    const beforeMounts = JSON.stringify(row.owned_mounts || []);
    row.premium_shop = normalizePremiumShop(row.premium_shop, now);
    applyFreeMountClaim(row.premium_shop, row);
    applyBoostStartupRecover(row.premium_shop);
    const mirror = walletTotal(row.premium_shop);
    if (JSON.stringify(row.premium_shop) !== before || JSON.stringify(row.owned_mounts || []) !== beforeMounts || int0db(row.red_diamonds) !== mirror) {
      row.red_diamonds = mirror;
      changed = true;
    }
  }
  if (changed) await saveJsonStrict();
  return todo.length;
}
function cloneJson(v) { return v === undefined || v === null ? v : JSON.parse(JSON.stringify(v)); }
function int0db(v) { return Math.max(0, Math.round(Number(v) || 0)); }

// 唯一寫入入口：在帳號鎖內修改 premium_shop 複本，寫入成功才生效；失敗還原並回傳 ok:false
// mutator(ps, row) 可回傳 { ok:false } 表示不寫入；row 只在需要同時改其他欄位時使用（同一筆寫入）
export function updatePremiumShop(key, mutator) {
  return withAccountLock(key, async () => {
    if (mode === 'postgres') {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const { rows } = await client.query('SELECT red_diamonds, premium_shop, owned_skins, owned_mounts FROM players WHERE username = $1 FOR UPDATE', [key]);
        if (!rows[0]) { await client.query('ROLLBACK'); return { ok: false, error: '找不到帳號', missing: true }; }
        const row = { red_diamonds: rows[0].red_diamonds, premium_shop: parseJsonField(rows[0].premium_shop, null), owned_skins: parseJsonField(rows[0].owned_skins, ['default']), owned_mounts: parseJsonField(rows[0].owned_mounts, []) };
        migratePremiumRow(row, 'legacy');
        if (isFutureSchema(row.premium_shop)) { await client.query('ROLLBACK'); return { ok: false, error: '商店資料版本較新，暫時無法交易', futureSchema: true }; }
        const ps = normalizePremiumShop(cloneJson(row.premium_shop));
        const r = (await mutator(ps, row)) || { ok: true };
        if (r.ok === false) { await client.query('ROLLBACK'); return { ...r, premiumShop: row.premium_shop, redDiamonds: walletTotal(row.premium_shop) }; }
        const total = walletTotal(ps);
        await client.query('UPDATE players SET premium_shop = $2::jsonb, red_diamonds = $3, owned_skins = $4::jsonb, owned_mounts = $5::jsonb, updated_at = NOW() WHERE username = $1', [key, JSON.stringify(ps), total, JSON.stringify(row.owned_skins), JSON.stringify(row.owned_mounts)]);
        await client.query('COMMIT');
        return { ...r, ok: true, premiumShop: ps, redDiamonds: total };
      } catch (e) {
        try { await client.query('ROLLBACK'); } catch {}
        return { ok: false, error: '寫入失敗', writeFailed: true, detail: e && e.message };
      } finally { client.release(); }
    }
    const dbObj = loadJson();
    const row = dbObj[key];
    if (!row) return { ok: false, error: '找不到帳號', missing: true };
    const backupRow = cloneJson(row); // 失敗時整列還原
    try {
      migratePremiumRow(row, 'legacy');
      if (isFutureSchema(row.premium_shop)) { dbObj[key] = backupRow; return { ok: false, error: '商店資料版本較新，暫時無法交易', futureSchema: true }; }
      const ps = normalizePremiumShop(cloneJson(row.premium_shop));
      const r = (await mutator(ps, row)) || { ok: true };
      if (r.ok === false) { dbObj[key] = backupRow; return { ...r, premiumShop: backupRow.premium_shop, redDiamonds: int0db(backupRow.red_diamonds) }; }
      row.premium_shop = ps;
      row.red_diamonds = walletTotal(ps); // 鏡像 = free + paid
      await saveJsonStrict();
      return { ...r, ok: true, premiumShop: ps, redDiamonds: row.red_diamonds };
    } catch (e) {
      dbObj[key] = backupRow;
      return { ok: false, error: '寫入失敗', writeFailed: true, detail: e && e.message };
    }
  });
}

// 只讀取商店資料（不寫入）
export async function getPremiumShop(key) {
  if (mode === 'postgres') {
    const { rows } = await pool.query('SELECT red_diamonds, premium_shop FROM players WHERE username = $1', [key]);
    if (!rows[0]) return null;
    return { premiumShop: parseJsonField(rows[0].premium_shop, null), redDiamonds: int0db(rows[0].red_diamonds) };
  }
  const row = loadJson()[key];
  return row ? { premiumShop: cloneJson(row.premium_shop) || null, redDiamonds: int0db(row.red_diamonds) } : null;
}
