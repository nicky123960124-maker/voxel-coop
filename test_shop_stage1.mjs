// 商店第 1 段測試：遷移、唯一寫入入口、禮物、登入郵件、戰鬥取得、箱子、防重複
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { tileToWorld } from './shared/world.js';
import * as PS from './premium-shop.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = '/workspace/shop-spec/stage1';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let passed = 0, failed = 0;
function check(name, fn) {
  try { fn(); passed++; console.log('PASS - ' + name); }
  catch (e) { failed++; console.log('FAIL - ' + name + ' :: ' + (e && e.message)); }
}
const readJson = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const freePort = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); }); });

// ======================= A. 遷移（正式存檔複本） =======================
async function migrationTest() {
  console.log('\n=== A. 遷移測試（恩楷電腦正式 players.json 複本） ===');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shop-mig-'));
  const file = path.join(dir, 'players.json');
  const before = readJson(path.join(OUT, 'players.pc-copy.json'));
  // 正式存檔紅鑽全為 0，為了驗證轉入，另外在複本上替 3 個帳號填入紅鑽（只改複本）
  const keys = Object.keys(before);
  before[keys[0]].red_diamonds = 123;
  before[keys[3]].red_diamonds = 4567;
  before[keys[5]].red_diamonds = 89;
  before[keys[1]].premium_shop = {};
  before[keys[2]].future_unknown_field = { keep: true };
  fs.writeFileSync(file, JSON.stringify(before, null, 1));
  const snap = readJson(file);
  process.env.VOXEL_DATA_FILE = file;
  process.env.VOXEL_BACKUP_FILE = path.join(dir, 'players.backup.json');
  const db = await import('./db.js');
  await db.initDb();
  const n = await db.migrateAllPremiumShop();
  const after = readJson(file);
  check('遷移帳號數 = ' + keys.length, () => assert.equal(n, keys.length));
  check('遷移前有 writeBackupNow 備份，且備份等於遷移前內容', () => {
    const bak = readJson(path.join(dir, 'players.backup.json'));
    assert.deepEqual(bak, snap);
  });
  let same = true, totals = true;
  for (const k of keys) {
    const a = { ...snap[k] }, b = { ...after[k] };
    delete a.red_diamonds; delete b.red_diamonds; delete b.premium_shop; delete a.premium_shop;
    if (JSON.stringify(a) !== JSON.stringify(b)) { same = false; console.log('  diff at', k); }
    const ps = after[k].premium_shop;
    const total = ps.wallet.free + ps.wallet.paid;
    if (total !== (Number(snap[k].red_diamonds) || 0) || after[k].red_diamonds !== total) { totals = false; console.log('  red mismatch', k, snap[k].red_diamonds, total); }
    if (ps.cohort !== 'legacy' || ps.schemaVersion !== 1) same = false;
  }
  check('逐帳號比對：所有原有物品與貨幣完全不變（鑽石、市場幣、造型、坐騎、武器等）', () => assert.ok(same));
  check('每帳號 wallet.free+paid = 原本 red_diamonds，鏡像 red_diamonds 相同', () => assert.ok(totals));
  check('未知欄位保留', () => assert.deepEqual(after[keys[2]].future_unknown_field, { keep: true }));
  check('原本為 {} 的 premium_shop 也建立預設值', () => assert.equal(after[keys[1]].premium_shop.schemaVersion, 1));
  console.log('  紅鑽：' + keys.map((k) => k + '=' + (snap[k].red_diamonds || 0) + '→' + after[k].premium_shop.wallet.free).join(', '));
  // 重複載入不遷移第二次：先改錢包，再遷移，錢包不應被 red_diamonds 覆蓋
  await db.updatePremiumShop(keys[0], (ps) => { ps.wallet.free += 50; return { ok: true }; });
  const n2 = await db.migrateAllPremiumShop();
  const again = readJson(file);
  check('重複遷移：遷移數 0', () => assert.equal(n2, 0));
  check('重複載入不會把 red_diamonds 再轉入一次（free 維持 173）', () => assert.equal(again[keys[0]].premium_shop.wallet.free, 173));

  // 未知欄位於已遷移資料中保留
  const raw = readJson(file);
  raw[keys[4]].premium_shop.futureField = 'x';
  raw[keys[6]].premium_shop.schemaVersion = 99;
  raw[keys[6]].premium_shop.wallet = { free: 5, paid: 5 };
  fs.writeFileSync(file, JSON.stringify(raw, null, 1));
  // 重新載入需要新程序；此處直接驗證規則函式
  const fut = { schemaVersion: 99, wallet: { free: 5, paid: 5 } };
  check('schemaVersion 較新時 normalize 不覆蓋', () => assert.deepEqual(PS.normalizePremiumShop({ ...fut }), fut));
  const part = PS.normalizePremiumShop({ schemaVersion: 1, wallet: { free: 3, paid: 0 }, futureField: 'x' });
  check('已遷移資料補缺少欄位並保留未知欄位', () => { assert.equal(part.futureField, 'x'); assert.ok(part.earn && Array.isArray(part.activeBoosts)); });

  // 寫入失敗還原
  const k = keys[7];
  const pre = readJson(file)[k];
  fs.chmodSync(dir, 0o555);
  const r = await db.updatePremiumShop(k, (ps) => { ps.wallet.free += 999; return { ok: true }; });
  fs.chmodSync(dir, 0o755);
  const post = readJson(file)[k];
  const mem = await db.getPremiumShop(k);
  check('寫入失敗回傳 ok:false', () => { assert.equal(r.ok, false); assert.equal(r.writeFailed, true); });
  check('寫入失敗時記憶體還原', () => assert.deepEqual(mem.premiumShop, pre.premium_shop));
  check('寫入失敗時檔案不變', () => assert.deepEqual(post, pre));
  const ok = await db.updatePremiumShop(k, (ps) => { ps.wallet.free += 10; ps.wallet.paid += 4; return { ok: true }; });
  const disk = readJson(file)[k];
  check('寫入成功後鏡像 red_diamonds = free + paid', () => { assert.equal(ok.ok, true); assert.equal(disk.red_diamonds, disk.premium_shop.wallet.free + disk.premium_shop.wallet.paid); assert.equal(disk.premium_shop.wallet.paid, 4); });
  // saveProgress 不覆蓋紅鑽、不寫 premium_shop
  await db.saveProgress(k, { redDiamonds: 1, diamonds: disk.diamonds });
  const disk2 = readJson(file)[k];
  check('saveProgress 帶舊紅鑽值也不覆蓋紅鑽與 premium_shop', () => { assert.equal(disk2.red_diamonds, disk.red_diamonds); assert.deepEqual(disk2.premium_shop, disk.premium_shop); });
  // 未來版本拒絕交易
  const raw2 = readJson(file);
  raw2[k].premium_shop.schemaVersion = 99;
  fs.writeFileSync(file, JSON.stringify(raw2));
  // 記憶體快取仍是舊的，改用規則檢查
  check('schemaVersion 比程式新 → 視為未來版本', () => assert.equal(PS.isFutureSchema({ schemaVersion: 99 }), true));
  // 併發：同一帳號同時 20 筆 +1
  const k2 = keys[8];
  const base = (await db.getPremiumShop(k2)).premiumShop.wallet.free;
  await Promise.all(Array.from({ length: 20 }, () => db.updatePremiumShop(k2, (ps) => { ps.wallet.free += 1; return { ok: true }; })));
  const end = (await db.getPremiumShop(k2)).premiumShop.wallet.free;
  check('同帳號 20 筆併發交易全部生效（帳號鎖序列化）', () => assert.equal(end, base + 20));
}

// ======================= B. 規則單元測試 =======================
function unitTests() {
  console.log('\n=== B. 取得規則單元測試 ===');
  const t0 = Date.parse('2026-12-30T10:00:00+08:00');
  const mk = () => PS.defaultPremiumShop('legacy', t0);
  let ps = mk();
  let g = PS.applyLoginGifts(ps, 'a', t0);
  check('新手禮物 100 紅鑽＋箱 ×1，每日禮物 50', () => { assert.equal(g.starter, true); assert.equal(g.daily, true); assert.equal(ps.wallet.free, 150); assert.equal(ps.crates[PS.CRATE_ID], 1); });
  g = PS.applyLoginGifts(ps, 'a', t0 + 3600e3);
  check('同一天再登入不重發', () => { assert.equal(g.starter, false); assert.equal(g.daily, false); assert.equal(ps.wallet.free, 150); });
  const nextDay = Date.parse('2026-12-31T00:00:01+08:00');
  const beforeMidnight = Date.parse('2026-12-30T23:59:59+08:00');
  g = PS.applyLoginGifts(ps, 'a', beforeMidnight);
  check('台北 23:59 仍是同一天，不發每日禮物', () => assert.equal(g.daily, false));
  g = PS.applyLoginGifts(ps, 'a', nextDay);
  check('台北 00:00 後重置，每日禮物再發 50，新手禮物不重發', () => { assert.equal(g.daily, true); assert.equal(g.starter, false); assert.equal(ps.wallet.free, 200); });

  ps = mk();
  let c = PS.applyCombatSeconds(ps, 'a', 599, 'k1', t0);
  check('599 秒不發，保留剩餘', () => { assert.equal(c.red, 0); assert.equal(ps.earn.combatRemainderSec, 599); });
  c = PS.applyCombatSeconds(ps, 'a', 1, 'k2', t0);
  check('跨局累積滿 600 秒發 25', () => { assert.equal(c.red, 25); assert.equal(ps.wallet.free, 25); });
  c = PS.applyCombatSeconds(ps, 'a', 1, 'k2', t0);
  check('相同 grantKey 重送不重複入帳', () => { assert.equal(c.duplicate, true); assert.equal(ps.earn.combatRemainderSec, 0); });
  c = PS.applyCombatSeconds(ps, 'a', 1500, 'k3', t0);
  check('1500 秒 = 2 段 50，餘 300 秒', () => { assert.equal(c.red, 50); assert.equal(ps.earn.combatRemainderSec, 300); });
  for (let i = 0; i < 30; i++) PS.applyCombatSeconds(ps, 'a', 600, 'cap' + i, t0);
  check('戰鬥紅鑽每日上限 600', () => { assert.equal(ps.earn.playEarnedToday, 600); assert.equal(ps.wallet.free, 600); });
  PS.applyCombatSeconds(ps, 'a', 600, 'nextday', nextDay);
  check('跨日後戰鬥上限重置，可再取得', () => { assert.equal(ps.earn.playEarnedToday, 25); assert.equal(ps.wallet.free, 625); });

  ps = mk();
  let v = PS.applyVictoryCrates(ps, 'a', { runId: 'r1', rolls: 1, rng: () => 0.99 }, t0);
  check('每日首勝送 1 箱（掉落未中）', () => { assert.equal(v.firstWin, 1); assert.equal(v.drops, 0); assert.equal(ps.crates[PS.CRATE_ID], 1); });
  v = PS.applyVictoryCrates(ps, 'a', { runId: 'r1', rolls: 1, rng: () => 0 }, t0);
  check('同一局重送勝利結算不重複', () => { assert.equal(v.firstWin, 0); assert.equal(ps.crates[PS.CRATE_ID], 1); });
  v = PS.applyVictoryCrates(ps, 'a', { runId: 'r2', rolls: 1, rng: () => 0 }, t0);
  check('第二次勝利掉落箱 +1（首勝已領）', () => { assert.equal(v.firstWin, 0); assert.equal(v.drops, 1); });
  v = PS.applyVictoryCrates(ps, 'a', { runId: 'r3', rolls: 1, rng: () => 0 }, t0);
  check('掉落箱每日上限 2', () => { assert.equal(v.drops, 1); assert.equal(ps.earn.cratesDroppedToday, 2); });
  v = PS.applyVictoryCrates(ps, 'a', { runId: 'r4', rolls: 1, rng: () => 0 }, t0);
  check('首勝＋掉落合計每日上限 3，之後不再給', () => { assert.equal(v.drops, 0); assert.equal(ps.crates[PS.CRATE_ID], 3); });
  v = PS.applyVictoryCrates(ps, 'a', { runId: 'r5', rolls: 1, rng: () => 0 }, nextDay);
  check('跨日後首勝箱重新可領', () => assert.equal(v.firstWin, 1));

  ps = mk();
  let drops = 0;
  for (let i = 0; i < 9; i++) { ps.earn.cratesDroppedToday = 0; ps.earn.cratesFromVictoryToday = 1; PS.applyVictoryCrates(ps, 'a', { runId: 'p' + i, rolls: 1, rng: () => 0.99 }, t0); }
  check('連續 9 次沒掉，保底計數 9', () => assert.equal(ps.earn.crateDropMisses, 9));
  ps.earn.cratesDroppedToday = 0; ps.earn.cratesFromVictoryToday = 1;
  v = PS.applyVictoryCrates(ps, 'a', { runId: 'p10', rolls: 1, rng: () => 0.99 }, t0);
  check('第 10 次合格判定保底必掉', () => { assert.equal(v.drops, 1); assert.equal(ps.earn.crateDropMisses, 0); });

  ps = mk();
  v = PS.applyVictoryCrates(ps, 'a', { runId: 'e1', rolls: 3, rng: () => 0, firstWinDisabled: true }, t0);
  check('無盡 35 波 = 3 次判定，受掉落上限 2，不發首勝箱', () => { assert.equal(v.firstWin, 0); assert.equal(v.drops, 2); });
  ps = mk();
  v = PS.applyVictoryCrates(ps, 'a', { runId: 'n1', rolls: 1, contributed: false, rng: () => 0 }, t0);
  check('沒有貢獻不給箱子', () => assert.equal(ps.crates[PS.CRATE_ID], 0));

  ps = mk();
  ps.wallet.free = 99990;
  g = PS.applyLoginGifts(ps, 'a', t0);
  check('紅鑽總額上限 99,999', () => assert.equal(PS.walletTotal(ps), 99999));
  check('台北日期換算', () => { assert.equal(PS.taipeiDay(Date.parse('2026-12-30T15:59:59Z')), '2026-12-30'); assert.equal(PS.taipeiDay(Date.parse('2026-12-30T16:00:00Z')), '2026-12-31'); });
}

// ======================= C. 伺服器整合測試 =======================
async function startServer(dir, port) {
  const srv = spawn(process.execPath, ['server.js'], {
    cwd: ROOT,
    env: { ...process.env, DATABASE_URL: '', PORT: String(port), ENABLE_DEBUG_COMMANDS: '1',
      VOXEL_DATA_FILE: path.join(dir, 'players.json'), VOXEL_BACKUP_FILE: path.join(dir, 'players.backup.json'),
      VOXEL_MARKET_FILE: path.join(dir, 'market.json'), VOXEL_AUDIT_LOG: path.join(dir, 'audit.log'),
      LEADERBOARD_FILE: path.join(dir, 'leaderboard.json') },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let log = '';
  srv.stdout.on('data', (d) => log += d);
  srv.stderr.on('data', (d) => log += d);
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch('http://127.0.0.1:' + port + '/')).ok) break; } catch {}
    await sleep(100);
  }
  return { srv, log: () => log, stop: () => new Promise((r) => { srv.once('exit', r); srv.kill('SIGTERM'); }) };
}
async function auth(port, mode, username, password = 'test1234') {
  const res = await fetch('http://127.0.0.1:' + port + '/api/auth/' + mode, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username, password }) });
  return res.json();
}
class Client {
  constructor(port) { this.port = port; this.msgs = []; }
  async connect(name, token) {
    this.ws = new WebSocket('ws://127.0.0.1:' + this.port);
    await new Promise((res, rej) => { this.ws.once('open', res); this.ws.once('error', rej); });
    this.ws.on('message', (d) => { const m = JSON.parse(d.toString()); this.msgs.push(m); if (m.type === 'welcome') { this.ready = true; this.room = m.room; } if (m.type === 'state') this.state = m; });
    this.ws.send(JSON.stringify({ type: 'join', name, ...(token ? { token } : { guest: true }) }));
    await this.wait(() => this.ready, 'welcome');
    await sleep(300);
    return this;
  }
  send(o) { this.ws.send(JSON.stringify(o)); }
  async wait(fn, label, ms = 8000) { const end = Date.now() + ms; while (Date.now() < end) { const v = fn(); if (v) return v; await sleep(25); } throw new Error('timeout: ' + label); }
  notices() { return this.msgs.filter((m) => m.type === 'premium_notice').map((m) => m.text); }
  lastRed() { const m = [...this.msgs].reverse().find((q) => q.redDiamonds !== undefined); return m ? m.redDiamonds : undefined; }
  close() { try { this.ws.close(); } catch {} }
}
const acct = (dir, key) => readJson(path.join(dir, 'players.json'))[key];

async function integration() {
  console.log('\n=== C. 伺服器整合測試（隔離資料） ===');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shop-int-'));
  // 預先放一個「舊帳號」：商店上線前建立（沒有 premium_shop）
  const legacyHash = null;
  let port = await freePort();
  let S = await startServer(dir, port);

  // 舊帳號：用舊格式直接寫入
  await S.stop();
  const dbFile = path.join(dir, 'players.json');
  const data = fs.existsSync(dbFile) ? readJson(dbFile) : {};
  // 建立舊帳號：先註冊再移除 premium_shop 模擬舊存檔
  S = await startServer(dir, port);
  const reg = await auth(port, 'register', 'LegacyOne');
  check('註冊新帳號成功', () => assert.equal(reg.ok, true));
  await S.stop();
  const d0 = readJson(dbFile);
  const newAcc = d0.legacyone;
  check('新帳號 createAccount 寫入 cohort=clean_new 與建立時間', () => { assert.equal(newAcc.premium_shop.cohort, 'clean_new'); assert.ok(newAcc.created_at); });
  const hash = newAcc.password_hash;
  d0.legacyold = { ...JSON.parse(JSON.stringify(newAcc)), username: 'legacyold', display_name: 'LegacyOld', diamonds: 777, red_diamonds: 40 };
  delete d0.legacyold.premium_shop; delete d0.legacyold.created_at; delete d0.legacyold.mail_grants; d0.legacyold.mailbox = [];
  fs.writeFileSync(dbFile, JSON.stringify(d0, null, 1));
  S = await startServer(dir, port);
  const lo = acct(dir, 'legacyold');
  check('伺服器啟動時舊帳號遷移：cohort=legacy，wallet.free=40', () => { assert.equal(lo.premium_shop.cohort, 'legacy'); assert.equal(lo.premium_shop.wallet.free, 40); assert.equal(lo.red_diamonds, 40); });

  // 登入郵件
  const lg = await auth(port, 'login', 'LegacyOld');
  const nw = await auth(port, 'login', 'LegacyOne');
  await sleep(200);
  const mailIds = (a) => (a.mailbox || []).map((m) => m.id);
  check('舊帳號仍收到 10 萬鑽石登入郵件（兩封）', () => { const ids = mailIds(acct(dir, 'legacyold')); assert.ok(ids.includes('welcome_50k_diamonds_20261221')); assert.ok(ids.includes('bonus_50k_diamonds_20261221_2')); });
  check('新帳號收不到 10 萬鑽石登入郵件', () => { const ids = mailIds(acct(dir, 'legacyone')); assert.ok(!ids.includes('welcome_50k_diamonds_20261221') && !ids.includes('bonus_50k_diamonds_20261221_2')); });
  const reg2 = await auth(port, 'register', 'FreshTwo');
  check('註冊當下新帳號也沒有登入郵件', () => { assert.equal(reg2.ok, true); assert.equal((acct(dir, 'freshtwo').mailbox || []).length, 0); });

  // 登入禮物
  const tokOld = lg.token;
  let A = await new Client(port).connect('LegacyOld', tokOld);
  await sleep(400);
  let a = acct(dir, 'legacyold');
  check('舊帳號登入領新手禮物＋每日禮物：40+100+50=190', () => assert.equal(a.premium_shop.wallet.free, 190));
  check('新手禮物造型箱 ×1', () => assert.equal(a.premium_shop.crates[PS.CRATE_ID], 1));
  check('客戶端收到禮物提示與紅鑽總額', () => { assert.ok(A.notices().some((t) => t.includes('新手禮物'))); assert.equal(A.lastRed(), 190); });
  console.log('  提示：' + JSON.stringify(A.notices()));

  // 連點／重送：同一帳號同時再開連線（接管），以及重送 join
  const B = await new Client(port).connect('LegacyOld', tokOld);
  A.send({ type: 'join', name: 'LegacyOld', token: tokOld });
  await sleep(600);
  a = acct(dir, 'legacyold');
  check('重複登入／重送 join 不會重複發禮物', () => { assert.equal(a.premium_shop.wallet.free, 190); assert.equal(a.premium_shop.crates[PS.CRATE_ID], 1); });
  B.close(); A.close();
  await sleep(300);

  // 訪客
  const Gst = await new Client(port).connect('GuestX');
  await sleep(300);
  check('訪客不會收到禮物提示', () => assert.equal(Gst.notices().length, 0));
  Gst.close();

  // 伺服器重啟後再登入不重發
  await S.stop();
  S = await startServer(dir, port);
  A = await new Client(port).connect('LegacyOld', tokOld);
  await sleep(400);
  a = acct(dir, 'legacyold');
  check('伺服器重啟後再登入不重複發禮物', () => { assert.equal(a.premium_shop.wallet.free, 190); assert.equal(a.premium_shop.crates[PS.CRATE_ID], 1); });
  check('重啟後登入時 HUD 紅鑽為新總額 190', () => assert.equal(A.lastRed(), 190));

  // 除錯設定紅鑽走專用交易
  A.send({ type: 'debug_red_diamonds', amount: 321 });
  await sleep(400);
  a = acct(dir, 'legacyold');
  check('debug_red_diamonds 改寫錢包並同步鏡像', () => { assert.equal(a.premium_shop.wallet.free, 321); assert.equal(a.red_diamonds, 321); });
  A.close();
  await S.stop();
  fs.writeFileSync(path.join(OUT, 'integration-dir.txt'), dir);
  return { dir };
}

await migrationTest();
unitTests();
await integration();
console.log('\nSUMMARY passed=' + passed + ' failed=' + failed);
process.exit(failed ? 1 : 0);
