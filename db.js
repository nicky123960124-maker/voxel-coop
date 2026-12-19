// 玩家帳號資料層：有 DATABASE_URL 時用 Render PostgreSQL，否則自動改用本機 JSON 檔（data/players.json）
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const JSON_FILE = process.env.VOXEL_DATA_FILE || path.join(ROOT, 'data', 'players.json');
const SECRET_FILE = path.join(ROOT, 'data', '.session_secret');

let pool = null;
let mode = 'json';
let jsonCache = null;
let writeChain = Promise.resolve();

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
  console.log('[db] using local JSON store');
  return mode;
}

function loadJson() {
  if (jsonCache) return jsonCache;
  try { jsonCache = JSON.parse(fs.readFileSync(JSON_FILE, 'utf8')) || {}; } catch { jsonCache = {}; }
  return jsonCache;
}
function saveJson() {
  const data = JSON.stringify(jsonCache, null, 1);
  writeChain = writeChain.then(async () => {
    fs.mkdirSync(path.dirname(JSON_FILE), { recursive: true });
    const tmp = JSON_FILE + '.tmp';
    await fs.promises.writeFile(tmp, data);
    await fs.promises.rename(tmp, JSON_FILE);
  }).catch((e) => console.error('[db] json save failed:', e.message));
  return writeChain;
}

function rowToProfile(r) {
  if (!r) return null;
  return {
    username: r.display_name || r.username,
    key: r.username,
    bestWave: Number(r.best_wave) || 0,
    bestKills: Number(r.best_kills) || 0,
    bestDamage: Number(r.best_damage) || 0,
    equippedGun: r.equipped_gun || null,
    equippedBlade: r.equipped_blade || null,
    inventory: Array.isArray(r.inventory) ? r.inventory : [],
  };
}

export const accountKey = (name) => String(name || '').trim().toLowerCase();

export async function getAccount(key) {
  if (mode === 'postgres') {
    const { rows } = await pool.query('SELECT * FROM players WHERE username = $1', [key]);
    return rows[0] ? { ...rowToProfile(rows[0]), passwordHash: rows[0].password_hash } : null;
  }
  const r = loadJson()[key];
  return r ? { ...rowToProfile(r), passwordHash: r.password_hash } : null;
}

export async function createAccount(key, displayName, passwordHash) {
  if (mode === 'postgres') {
    const res = await pool.query(
      'INSERT INTO players (username, display_name, password_hash) VALUES ($1, $2, $3) ON CONFLICT (username) DO NOTHING RETURNING *',
      [key, displayName, passwordHash]);
    return res.rows[0] ? rowToProfile(res.rows[0]) : null; // null = 已被註冊
  }
  const db = loadJson();
  if (db[key]) return null;
  db[key] = { username: key, display_name: displayName, password_hash: passwordHash, best_wave: 0, best_kills: 0, best_damage: 0, equipped_gun: null, equipped_blade: null, inventory: [] };
  await saveJson();
  return rowToProfile(db[key]);
}

// 儲存進度：裝備/背包直接覆寫；最佳紀錄只增不減
export async function saveProgress(key, { bestWave = 0, bestKills = 0, bestDamage = 0, equippedGun = null, equippedBlade = null, inventory = [] }) {
  if (mode === 'postgres') {
    await pool.query(
      `UPDATE players SET
        best_wave = GREATEST(best_wave, $2), best_kills = GREATEST(best_kills, $3), best_damage = GREATEST(best_damage, $4),
        equipped_gun = $5, equipped_blade = $6, inventory = $7, updated_at = NOW()
       WHERE username = $1`,
      [key, bestWave | 0, bestKills | 0, Math.round(bestDamage), equippedGun ? JSON.stringify(equippedGun) : null, equippedBlade ? JSON.stringify(equippedBlade) : null, JSON.stringify(inventory || [])]);
    return;
  }
  const db = loadJson();
  const r = db[key];
  if (!r) return;
  r.best_wave = Math.max(Number(r.best_wave) || 0, bestWave | 0);
  r.best_kills = Math.max(Number(r.best_kills) || 0, bestKills | 0);
  r.best_damage = Math.max(Number(r.best_damage) || 0, Math.round(bestDamage));
  r.equipped_gun = equippedGun; r.equipped_blade = equippedBlade; r.inventory = inventory || [];
  await saveJson();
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
