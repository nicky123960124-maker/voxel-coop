// 商店第 2 段：獨立測試資料，驗證購買、兌換、拒絕條件、saveProgress 不覆蓋與重新登入。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let passed = 0, failed = 0;
function check(name, fn) { try { fn(); passed++; console.log('PASS - ' + name); } catch (e) { failed++; console.log('FAIL - ' + name + ' :: ' + (e && e.message)); } }
const freePort = () => new Promise((resolve) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); }); });
const port = await freePort();
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'shop-stage2-'));
const dataFile = path.join(dir, 'players.json');
let log = '';
function start() {
  const srv = spawn(process.execPath, ['server.js'], { cwd: ROOT, env: { ...process.env, DATABASE_URL: '', PORT: String(port), ENABLE_DEBUG_COMMANDS: '1',
    VOXEL_DATA_FILE: dataFile, VOXEL_BACKUP_FILE: path.join(dir, 'players.backup.json'), VOXEL_MARKET_FILE: path.join(dir, 'market.json'),
    VOXEL_AUDIT_LOG: path.join(dir, 'audit.log'), LEADERBOARD_FILE: path.join(dir, 'leaderboard.json') }, stdio: ['ignore', 'pipe', 'pipe'] });
  srv.stdout.on('data', (d) => { log += d; });
  srv.stderr.on('data', (d) => { log += d; });
  return srv;
}
let srv = start();
async function ready() { for (let i = 0; i < 100; i++) { try { if ((await fetch('http://127.0.0.1:' + port + '/')).ok) return; } catch {} await sleep(100); } throw new Error('server not ready ' + log); }
await ready();
const dbAll = () => JSON.parse(fs.readFileSync(dataFile, 'utf8'));
const acc = (k) => dbAll()[k];
const red = (k) => { const w = acc(k).premium_shop.wallet; return (w.free || 0) + (w.paid || 0); };

async function register(u) {
  const r = await fetch('http://127.0.0.1:' + port + '/api/auth/register', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: u, password: 'test1234' }) });
  return (await r.json()).token;
}
class Client {
  async connect(name, token) {
    this.msgs = []; this.name = name;
    this.ws = new WebSocket('ws://127.0.0.1:' + port);
    await new Promise((res, rej) => { this.ws.once('open', res); this.ws.once('error', rej); });
    this.ws.on('message', (d) => { const m = JSON.parse(d.toString()); this.msgs.push(m); if (m.type === 'welcome') this.ready = true; if (m.type === 'state') this.state = m; });
    this.send({ type: 'join', name, ...(token ? { token } : { guest: true }) });
    await this.wait(() => this.ready, 'welcome');
    await sleep(400);
    return this;
  }
  send(o) { this.ws.send(JSON.stringify(o)); }
  async wait(fn, label, ms = 8000) { const end = Date.now() + ms; while (Date.now() < end) { const v = fn(); if (v) return v; await sleep(25); } throw new Error('timeout: ' + label); }
  close() { try { this.ws.close(); } catch {} }
  async req(o) {
    const n = this.msgs.length;
    this.send(o);
    return this.wait(() => this.msgs.slice(n).find((m) => m.type === 'premium_shop_result' || m.type === 'premium_shop_state'), 'shop reply');
  }
}

const token = await register('ShopTwo');
const c = await new Client().connect('ShopTwo', token);
const K = 'shoptwo';
await sleep(300);
// 測試資料：直接給足紅鑽與碎片（只改獨立測試檔，伺服器重啟後讀入）
c.close();
await sleep(300);
srv.kill();
await sleep(400);
{
  const d = dbAll();
  const ps = d[K].premium_shop;
  ps.wallet.free = 20000; ps.shards = 5000;
  d[K].red_diamonds = 20000;
  fs.writeFileSync(dataFile, JSON.stringify(d));
}
srv = start();
await ready();
const c2 = await new Client().connect('ShopTwo', token);
await sleep(500);

async function getState(cl) {
  const n = cl.msgs.length;
  cl.send({ type: 'premium_shop_get' });
  const m = await cl.wait(() => cl.msgs.slice(n).find((x) => x.type === 'premium_shop_state'), 'get');
  return m;
}
let st = (await getState(c2)).state;
check('商店狀態含目錄版本與 nextSeq', () => { assert.equal(st.catalogVersion, 1); assert.ok(st.nextSeq >= 1); });
const got = await getState(c2);
check('機率資料由伺服器提供且含法定提示', () => {
  assert.equal(got.probability.legalNotice.opportunityText, '此為機會中獎商品，消費者購買或參與活動不代表即可獲得特定商品');
  assert.equal(got.probability.crates[0].items.length, 12);
  assert.equal(got.catalog.products.length, 22);
});

let seq = st.nextSeq;
async function buy(itemId, extra = {}, action = 'buy') {
  const m = await c2.req({ type: 'premium_shop_buy', action, itemId, seq, catalogVersion: 1, ...extra });
  await sleep(1100); // 避開每秒 5 次限制
  if (m.state && m.state.nextSeq) seq = m.state.nextSeq;
  return m;
}

const products = [
  ['boost_reward_30', 50, 'red'], ['boost_drop_30', 50, 'red'], ['bundle_boost_both', 90, 'red'],
  ['crate_cosmetic_s1', 100, 'red'], ['crate_cosmetic_s1_x10', 900, 'red'],
  ['skin:cyber_neon', 300, 'red'], ['skin:frost_lord', 600, 'red'], ['skin:abyss_dragon', 1000, 'red'],
  ['mount:phoenix', 600, 'red'], ['mount:storm_wolf', 600, 'red'],
];
for (const [id, price] of products) {
  const before = red(K);
  const cratesBefore = acc(K).premium_shop.crates.crate_cosmetic_s1 || 0;
  const boostBefore = { ...acc(K).premium_shop.boostItems };
  const m = await buy(id, id.endsWith('_x10') ? { qty: 10 } : { qty: 1 });
  check('購買 ' + id + ' 成功並扣 ' + price, () => {
    assert.equal(m.result.ok, true, JSON.stringify(m.result));
    assert.equal(red(K), before - price);
  });
  if (id === 'crate_cosmetic_s1') check('單箱加入 crates', () => assert.equal(acc(K).premium_shop.crates.crate_cosmetic_s1, cratesBefore + 1));
  if (id === 'crate_cosmetic_s1_x10') check('十連加入 10 箱且未開箱', () => assert.equal(acc(K).premium_shop.crates.crate_cosmetic_s1, cratesBefore + 10));
  if (id === 'boost_reward_30') check('獎勵加倍進背包', () => assert.equal(acc(K).premium_shop.boostItems.reward, (boostBefore.reward || 0) + 1));
  if (id === 'boost_drop_30') check('掉落增加進背包', () => assert.equal(acc(K).premium_shop.boostItems.drop, (boostBefore.drop || 0) + 1));
  if (id === 'bundle_boost_both') check('雙加成組合兩種各 +1', () => {
    assert.equal(acc(K).premium_shop.boostItems.reward, (boostBefore.reward || 0) + 1);
    assert.equal(acc(K).premium_shop.boostItems.drop, (boostBefore.drop || 0) + 1);
  });
}
check('直售造型寫入 legacyGrants 與 owned_skins', () => {
  const a = acc(K);
  for (const id of ['cyber_neon', 'frost_lord', 'abyss_dragon']) {
    assert.ok(a.premium_shop.legacyGrants.skins.includes(id), id);
    assert.ok(a.owned_skins.includes(id), 'owned ' + id);
  }
});
check('直售坐騎寫入 legacyGrants 與 owned_mounts', () => {
  const a = acc(K);
  for (const id of ['phoenix', 'storm_wolf']) {
    assert.ok(a.premium_shop.legacyGrants.mounts.includes(id), id);
    assert.ok(a.owned_mounts.includes(id), 'owned ' + id);
  }
});

const exchanges = ['ws_bamboo_stick', 'ws_ocean_sword', 'ws_amber_cannon', 'fx_dawn_steps', 'skin:flame_mage', 'ws_aurora_stick', 'ws_aurora_sword', 'ws_aurora_cannon', 'skin:royal_mecha', 'mount:star_bike', 'skin:celestial_seraph', 'mount:void_dragon'];
const shardCost = { ws_bamboo_stick: 80, ws_ocean_sword: 80, ws_amber_cannon: 80, fx_dawn_steps: 80, 'skin:flame_mage': 200, ws_aurora_stick: 200, ws_aurora_sword: 200, ws_aurora_cannon: 200, 'skin:royal_mecha': 500, 'mount:star_bike': 500, 'skin:celestial_seraph': 1000, 'mount:void_dragon': 1000 };
for (const id of exchanges) {
  const before = acc(K).premium_shop.shards;
  const m = await buy('exchange:' + id, { qty: 1 }, 'exchange');
  check('碎片兌換 ' + id + ' 扣 ' + shardCost[id], () => {
    assert.equal(m.result.ok, true, JSON.stringify(m.result));
    assert.equal(acc(K).premium_shop.shards, before - shardCost[id]);
  });
}
check('兌換的新外觀進入 cosmetics，既有造型坐騎進入聯集', () => {
  const a = acc(K);
  for (const id of ['ws_bamboo_stick', 'ws_ocean_sword', 'ws_amber_cannon', 'fx_dawn_steps', 'ws_aurora_stick', 'ws_aurora_sword', 'ws_aurora_cannon']) assert.ok(a.premium_shop.cosmetics.includes(id), id);
  assert.ok(a.owned_skins.includes('flame_mage') && a.premium_shop.legacyGrants.skins.includes('flame_mage'));
  assert.ok(a.owned_mounts.includes('star_bike') && a.premium_shop.legacyGrants.mounts.includes('void_dragon'));
});

// 拒絕條件
async function rejectCase(name, payload, code) {
  const beforeRed = red(K), beforeShards = acc(K).premium_shop.shards;
  const snap = JSON.stringify(acc(K).premium_shop);
  await sleep(1100);
  seq = (await getState(c2)).state.nextSeq;
  if (payload.seq !== undefined) payload = { ...payload, seq };
  const m = await c2.req({ type: 'premium_shop_buy', ...payload });
  await sleep(250);
  check(name, () => {
    assert.equal(m.result.ok, false, JSON.stringify(m.result));
    if (code) assert.equal(m.result.code, code, JSON.stringify(m.result));
    assert.equal(red(K), beforeRed);
    assert.equal(acc(K).premium_shop.shards, beforeShards);
  });
  return { m, snap };
}
st = (await getState(c2)).state; seq = st.nextSeq;
await rejectCase('竄改價格被拒', { action: 'buy', itemId: 'crate_cosmetic_s1', qty: 1, seq, catalogVersion: 1, price: 1 }, 'invalid_input');
await rejectCase('負數數量被拒', { action: 'buy', itemId: 'crate_cosmetic_s1', qty: -1, seq, catalogVersion: 1 }, 'invalid_input');
await rejectCase('小數數量被拒', { action: 'buy', itemId: 'crate_cosmetic_s1', qty: 1.5, seq, catalogVersion: 1 }, 'invalid_input');
await rejectCase('未知 ID 被拒', { action: 'buy', itemId: 'no_such_item', qty: 1, seq, catalogVersion: 1 }, 'unknown_item');
await rejectCase('__proto__ 被拒', { action: 'buy', itemId: '__proto__', qty: 1, seq, catalogVersion: 1 }, 'unknown_item');
await rejectCase('目錄版本不符被拒', { action: 'buy', itemId: 'crate_cosmetic_s1', qty: 1, seq, catalogVersion: 99 }, 'catalog_changed');

// 已擁有
await rejectCase('重複購買已擁有造型被拒', { action: 'buy', itemId: 'skin:cyber_neon', qty: 1, seq, catalogVersion: 1 }, 'owned');
st = (await getState(c2)).state; seq = st.nextSeq;

// 重送同一個 seq
{
  const before = red(K);
  const use = seq;
  const first = await c2.req({ type: 'premium_shop_buy', action: 'buy', itemId: 'boost_reward_30', qty: 1, seq: use, catalogVersion: 1 });
  await sleep(300);
  const mid = red(K);
  const again = await c2.req({ type: 'premium_shop_buy', action: 'buy', itemId: 'boost_reward_30', qty: 1, seq: use, catalogVersion: 1 });
  await sleep(300);
  check('重送同一個 seq 不重複扣款', () => {
    assert.equal(first.result.ok, true, JSON.stringify(first.result));
    assert.equal(mid, before - 50);
    assert.equal(red(K), mid);
    assert.equal(again.result.replay, true);
  });
  seq = (await getState(c2)).state.nextSeq;
}

// 連點：同一 seq 同時送出多次
{
  await sleep(1100);
  const before = red(K);
  const use = seq;
  const n = c2.msgs.length;
  for (let i = 0; i < 4; i++) c2.send({ type: 'premium_shop_buy', action: 'buy', itemId: 'boost_drop_30', qty: 1, seq: use, catalogVersion: 1 });
  await sleep(800);
  const replies = c2.msgs.slice(n).filter((m) => m.type === 'premium_shop_result');
  check('連點只成功一次', () => {
    assert.equal(red(K), before - 50);
    assert.equal(replies.filter((m) => m.result && m.result.ok && !m.result.replay).length, 1);
  });
  seq = (await getState(c2)).state.nextSeq;
}

// 頻率限制
{
  await sleep(1200);
  const before = red(K);
  const n = c2.msgs.length;
  let s = seq;
  for (let i = 0; i < 7; i++) c2.send({ type: 'premium_shop_buy', action: 'buy', itemId: 'boost_reward_30', qty: 1, seq: s++, catalogVersion: 1 });
  await sleep(900);
  const replies = c2.msgs.slice(n).filter((m) => m.type === 'premium_shop_result');
  check('超過每秒 5 次被拒且不超扣', () => {
    assert.ok(replies.some((m) => m.result && m.result.code === 'rate_limit'), JSON.stringify(replies.map((m) => m.result)));
    const okCount = replies.filter((m) => m.result && m.result.ok && !m.result.replay).length;
    assert.ok(okCount <= 5, 'ok ' + okCount);
    assert.equal(red(K), before - 50 * okCount);
  });
  await sleep(1100);
  seq = (await getState(c2)).state.nextSeq;
}

// 紅鑽不足
{
  c2.close(); await sleep(200); srv.kill(); await sleep(400);
  const d = dbAll(); d[K].premium_shop.wallet.free = 10; d[K].premium_shop.wallet.paid = 0; d[K].red_diamonds = 10;
  fs.writeFileSync(dataFile, JSON.stringify(d));
  srv = start(); await ready();
}
const c3 = await new Client().connect('ShopTwo', token);
await sleep(400);
seq = (await (async () => { const n = c3.msgs.length; c3.send({ type: 'premium_shop_get' }); return c3.wait(() => c3.msgs.slice(n).find((x) => x.type === 'premium_shop_state'), 'get'); })()).state.nextSeq;
{
  const before = red(K);
  const n = c3.msgs.length;
  c3.send({ type: 'premium_shop_buy', action: 'buy', itemId: 'crate_cosmetic_s1', qty: 1, seq, catalogVersion: 1 });
  const m = await c3.wait(() => c3.msgs.slice(n).find((x) => x.type === 'premium_shop_result'), 'poor');
  await sleep(200);
  check('紅鑽不足被拒且餘額不變', () => { assert.equal(m.result.code, 'insufficient'); assert.equal(red(K), before); });
}

// 訪客
{
  const g = await new Client().connect('GuestTwo', null);
  const n = g.msgs.length;
  g.send({ type: 'premium_shop_buy', action: 'buy', itemId: 'crate_cosmetic_s1', qty: 1, seq: 1, catalogVersion: 1 });
  const m = await g.wait(() => g.msgs.slice(n).find((x) => x.type === 'premium_shop_result'), 'guest');
  check('訪客購買被拒', () => assert.equal(m.result.code, 'guest'));
  g.close();
}

// saveProgress 不覆蓋：購買後觸發會存檔的動作，再比對
{
  c3.close(); await sleep(200); srv.kill(); await sleep(400);
  const d = dbAll(); d[K].premium_shop.wallet.free = 5000; d[K].red_diamonds = 5000;
  fs.writeFileSync(dataFile, JSON.stringify(d));
  srv = start(); await ready();
}
const c4 = await new Client().connect('ShopTwo', token);
await sleep(400);
seq = (await (async () => { const n = c4.msgs.length; c4.send({ type: 'premium_shop_get' }); return c4.wait(() => c4.msgs.slice(n).find((x) => x.type === 'premium_shop_state'), 'get'); })()).state.nextSeq;
{
  const n = c4.msgs.length;
  c4.send({ type: 'premium_shop_buy', action: 'buy', itemId: 'skin:frost_lord', qty: 1, seq, catalogVersion: 1 });
  // frost_lord already owned; buy crate instead
}
await sleep(400);
seq = (await (async () => { const n = c4.msgs.length; c4.send({ type: 'premium_shop_get' }); return c4.wait(() => c4.msgs.slice(n).find((x) => x.type === 'premium_shop_state'), 'get'); })()).state.nextSeq;
const crates0 = acc(K).premium_shop.crates.crate_cosmetic_s1;
{
  const n = c4.msgs.length;
  c4.send({ type: 'premium_shop_buy', action: 'buy', itemId: 'crate_cosmetic_s1', qty: 1, seq, catalogVersion: 1 });
  await c4.wait(() => c4.msgs.slice(n).find((x) => x.type === 'premium_shop_result'), 'buy crate');
}
const bought = JSON.parse(JSON.stringify(acc(K)));
c4.send({ type: 'debug_save' });
c4.send({ type: 'return_hub' });
await sleep(1500);
check('購買後存檔不會蓋掉商店資料與直售物品', () => {
  const a = acc(K);
  assert.equal(a.premium_shop.crates.crate_cosmetic_s1, crates0 + 1);
  assert.deepEqual(a.premium_shop.legacyGrants, bought.premium_shop.legacyGrants);
  for (const id of ['cyber_neon', 'frost_lord', 'abyss_dragon', 'flame_mage']) assert.ok(a.owned_skins.includes(id), id);
  for (const id of ['phoenix', 'storm_wolf', 'star_bike', 'void_dragon']) assert.ok(a.owned_mounts.includes(id), id);
});

// 重新登入
c4.close(); await sleep(300); srv.kill(); await sleep(500);
srv = start(); await ready();
const c5 = await new Client().connect('ShopTwo', token);
await sleep(500);
{
  const n = c5.msgs.length;
  c5.send({ type: 'premium_shop_get' });
  const m = await c5.wait(() => c5.msgs.slice(n).find((x) => x.type === 'premium_shop_state'), 'relogin');
  check('重新登入後購買內容仍在', () => {
    assert.ok(m.state.owned.skins.includes('cyber_neon'));
    assert.ok(m.state.owned.mounts.includes('phoenix'));
    assert.ok(m.state.owned.cosmetics.includes('ws_bamboo_stick'));
    assert.equal(m.state.crates, crates0 + 1);
    assert.ok(m.state.history.length > 0);
    assert.ok(m.state.history.length <= 50);
  });
}
const audit = fs.readFileSync(path.join(dir, 'audit.log'), 'utf8');
check('auditLog 有交易紀錄', () => { assert.ok(audit.includes('premium_trade')); });

const page = await (await fetch('http://127.0.0.1:' + port + '/')).text();
check('頁面載入商店 UI', () => assert.ok(page.includes('premium-shop-ui.js')));
for (const f of ['thumb_ws_bamboo_stick.png', 'thumb_fx_dawn_steps.svg', 'rating_general.png', 'hammer.png']) {
  const r = await fetch('http://127.0.0.1:' + port + '/ui/shop/' + f);
  check('靜態資源 ' + f + ' 可讀取', () => assert.equal(r.status, 200));
}

console.log('RESULT passed=' + passed + ' failed=' + failed + ' dir=' + dir);
srv.kill();
process.exit(failed ? 1 : 0);
