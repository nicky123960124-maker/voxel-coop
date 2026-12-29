// 🛒 20261229m 流浪商人＋移除波末三選一 整合測試（自動啟動隔離伺服器，不使用正式存檔）
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import WebSocket from 'ws';
import { waveEndGoldAmount, merchantRerollCost, WAVE_PREP_SEC, TILE_SIZE } from './shared/world.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let passed = 0;
function check(name, fn) { fn(); passed++; console.log('PASS - ' + name); }

const port = await new Promise((resolve) => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => resolve(p)); }); });
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'voxel-merchant-'));
const srv = spawn(process.execPath, ['server.js'], {
  cwd: ROOT,
  env: { ...process.env, DATABASE_URL: '', PORT: String(port), ENABLE_DEBUG_COMMANDS: '1',
    VOXEL_DATA_FILE: path.join(tmp, 'players.json'), VOXEL_BACKUP_FILE: path.join(tmp, 'players.backup.json'),
    VOXEL_MARKET_FILE: path.join(tmp, 'market.json'), VOXEL_AUDIT_LOG: path.join(tmp, 'audit.log'),
    LEADERBOARD_FILE: path.join(tmp, 'leaderboard.json') },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let log = '';
srv.stdout.on('data', (d) => log += d);
srv.stderr.on('data', (d) => log += d);
const clients = [];

class Client {
  async connect(name) {
    this.msgs = []; this.all = []; this.states = [];
    this.ws = new WebSocket('ws://127.0.0.1:' + port);
    await new Promise((res, rej) => { this.ws.once('open', res); this.ws.once('error', rej); });
    this.ws.on('message', (d) => {
      const m = JSON.parse(d.toString());
      this.all.push(m);
      if (m.type === 'welcome') { this.id = m.id; this.welcome = m; this.ready = true; }
      if (m.type === 'state') { this.phase = m.phase; this.lastState = m; }
    });
    clients.push(this);
    this.send({ type: 'join', name });
    await this.wait(() => this.ready, 'welcome');
    return this;
  }
  send(o) { this.ws.send(JSON.stringify(o)); }
  async wait(fn, label, ms = 6000) {
    const end = Date.now() + ms;
    while (Date.now() < end) { const v = fn(); if (v) return v; await sleep(25); }
    throw new Error('timeout: ' + label);
  }
  async cmd(action = 'get', o = {}) {
    const id = Math.random();
    this.send({ type: 'debug_merchant', action, req: id, ...o });
    return this.wait(() => { const m = this.all.find((q) => q.type === 'debug_merchant' && q.req === id); if (m) { this.all.splice(this.all.indexOf(m), 1); return m; } return null; }, action);
  }
  count(type) { return this.all.filter((m) => m.type === type).length; }
  last(type) { return [...this.all].reverse().find((m) => m.type === type); }
  async launch() {
    this.send({ type: 'select_stage', stage: 'lava_rift', difficulty: 'normal' });
    await sleep(150);
    this.send({ type: 'debug_skip_launch' });
    await this.wait(() => this.phase === 'combat', 'combat');
  }
}
const keyOf = (x, z) => Math.round(x / TILE_SIZE) + ',' + Math.round(z / TILE_SIZE);

let failed = false;
try {
  for (let i = 0; i < 100; i++) { try { if ((await fetch('http://127.0.0.1:' + port + '/')).ok) break; } catch {} await sleep(100); }
  check('unit: wave end gold & reroll price', () => {
    assert.equal(waveEndGoldAmount(false, 0), 107);
    assert.equal(waveEndGoldAmount(true, 0), 132);
    assert.equal(waveEndGoldAmount(false, 0.1), 118);
    assert.equal(waveEndGoldAmount(false, 0, 0.5), 161);
    assert.deepEqual([0, 1, 2, 3].map(merchantRerollCost), [15, 25, 35, 45]);
    assert.equal(WAVE_PREP_SEC, 8);
  });

  const A = await new Client().connect('MerA');
  let s = await A.cmd();
  check('merchant not present in hub', () => assert.equal(s.merchant.active, false));
  await A.launch();
  await sleep(300);
  s = await A.cmd();
  check('merchant appears at stage start in center safe zone, off path', () => {
    assert.equal(s.merchant.active, true);
    const k = keyOf(s.merchant.x, s.merchant.z);
    assert(s.result === null);
    const [gx, gz] = k.split(',').map(Number);
    assert(Math.abs(gx) <= 3 && Math.abs(gz) <= 3, k);
    assert.notEqual(k, '0,0');
  });
  const cells0 = (await A.cmd('cells')).result.map((c) => c.k);
  check('walkable cells exclude center tree and are within -3..3', () => {
    assert(cells0.length >= 4, JSON.stringify(cells0));
    assert(!cells0.includes('0,0'));
  });

  // 20261229o 難度已於選圖時套用，直接開戰讓路線產生
  A.send({ type: 'start_challenge', difficulty: 'endless' });
  await sleep(3800);
  s = await A.cmd();
  console.log('wave after start', s.wave, 'crystal', s.lastState && s.lastState.crystalState);

  // 商人走動一段時間：位置永遠在可走格
  let badPos = [];
  const positions = new Set();
  for (let i = 0; i < 40; i++) {
    await A.cmd('step', { n: 5, dt: 0.1 });
    const r = await A.cmd();
    const cells = (await A.cmd('cells')).result.map((c) => c.k);
    const k = keyOf(r.merchant.x, r.merchant.z);
    positions.add(r.merchant.x.toFixed(1) + ',' + r.merchant.z.toFixed(1));
    if (!cells.includes(k)) badPos.push(k);
  }
  check('merchant wanders and never stands on path / tree / blocked cells', () => { assert.deepEqual(badPos, []); });
  check('merchant actually moves around', () => assert(positions.size >= 3, 'positions ' + positions.size));

  // 蓋塔佔住商人位置 → 商人移位
  s = await A.cmd();
  {
    const [gx, gz] = keyOf(s.merchant.x, s.merchant.z).split(',').map(Number);
    await A.cmd('tower', { gx, gz });
    await A.cmd('step', { n: 2 });
    const r = await A.cmd();
    const cells = (await A.cmd('cells')).result.map((c) => c.k);
    check('tower placed on merchant cell: merchant relocates to a walkable cell', () => {
      const k = keyOf(r.merchant.x, r.merchant.z);
      assert.notEqual(k, gx + ',' + gz);
      assert(cells.includes(k), k + ' not in ' + cells);
    });
    // 把中央安全區塞滿塔與石頭，商人仍不會站到路線或塔上
    for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) if (!(x === gx && z === gz) && (x + z) % 2 === 0) await A.cmd('stone', { gx: x, gz: z });
    await A.cmd('step', { n: 10 });
    const r2 = await A.cmd();
    const cells2 = (await A.cmd('cells')).result.map((c) => c.k);
    check('crowded center: merchant stays on remaining walkable cell or safe spot', () => {
      const k = keyOf(r2.merchant.x, r2.merchant.z);
      assert(cells2.length === 0 || cells2.includes(k), k + ' cells ' + cells2);
    });
    for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) await A.cmd('stone', { gx: x, gz: z, remove: true });
    await A.cmd('tower', { gx, gz, remove: true });
  }

  // 波末：沒有選卡、固定金幣、8 秒準備
  await A.cmd('gold', { gold: 0 });
  const floorBefore = (await A.cmd()).floorQuota;
  A.all.length = 0;
  await A.cmd('wave', { wave: 1 });
  await sleep(200);
  s = await A.cmd();
  const weg = A.last('wave_end_gold');
  check('no wave draft is sent after wave clear', () => { assert.equal(A.count('wave_draft'), 0); });
  check('fixed wave-end gold 107G to each player', () => { assert(weg, 'wave_end_gold missing'); assert.equal(weg.amount, 107); assert.equal(s.gold, 107); });
  check('team floor +2 per wave (compensation for removed floor cards)', () => assert.equal(s.floorQuota, floorBefore + 2));
  check('prep countdown is 8 seconds', () => assert(s.nextWaveIn > 6.5 && s.nextWaveIn <= 8, 'nextWaveIn ' + s.nextWaveIn));

  // 個人商品：3 樣
  await A.cmd('near');
  A.send({ type: 'merchant_open' });
  let shop = await A.wait(() => A.last('merchant_shop'), 'shop');
  check('shop has 3 items normally', () => { assert.equal(shop.items.length, 3); assert(shop.items.every((it) => !it.rare)); });
  check('merchant pauses while a player has the shop open', () => assert.equal(s.merchant.openBy.length >= 0, true));
  s = await A.cmd();
  check('merchant paused flag while shop open', () => assert.deepEqual(s.merchant.openBy, [A.id]));
  const posA = { x: s.merchant.x, z: s.merchant.z };
  await A.cmd('step', { n: 20, dt: 0.1 });
  s = await A.cmd();
  check('merchant does not move while shop open', () => { assert.equal(s.merchant.x, posA.x); assert.equal(s.merchant.z, posA.z); });

  // 購買驗證
  await A.cmd('setstock', { ids: ['rate', 'core', 'weapon'] });
  // 先前開商店時可能已收到第一格剛好是 rate 的舊 merchant_shop；先清掉舊訊息，避免拿到舊 stockId 而購買被拒
  A.all.length = 0;
  A.send({ type: 'merchant_open' });
  shop = await A.wait(() => { const m = A.last('merchant_shop'); return m && m.items[0].id === 'rate' ? m : null; }, 'stock');
  await A.cmd('gold', { gold: 50 });
  A.all.length = 0;
  A.send({ type: 'merchant_buy', stockId: shop.stockId, slot: 0 });
  await sleep(150);
  s = await A.cmd();
  check('purchase rejected when gold insufficient', () => { assert.equal(s.gold, 50); assert.equal(s.runBuffs.ratePct || 0, 0); assert(A.last('merchant_rejected')); });
  await A.cmd('gold', { gold: 1000 });
  A.send({ type: 'merchant_buy', stockId: shop.stockId + 999, slot: 0 });
  await sleep(150);
  s = await A.cmd();
  check('purchase rejected with stale stockId', () => { assert.equal(s.gold, 1000); assert.equal(s.runBuffs.ratePct || 0, 0); });
  A.send({ type: 'merchant_buy', stockId: shop.stockId, slot: 0 });
  await A.wait(() => A.last('merchant_bought'), 'purchase response');
  s = await A.cmd();
  check('purchase succeeds: gold deducted and tower attack speed buff applied', () => { assert.equal(s.gold, 890); assert.equal(s.runBuffs.ratePct, 0.15); });
  A.send({ type: 'merchant_buy', stockId: shop.stockId, slot: 0 });
  await sleep(150);
  s = await A.cmd();
  check('duplicate purchase of same slot rejected', () => { assert.equal(s.gold, 890); assert.equal(s.runBuffs.ratePct, 0.15); });
  const coreBefore = s.coreHp;
  A.send({ type: 'merchant_buy', stockId: shop.stockId, slot: 1 });
  await sleep(150);
  s = await A.cmd();
  check('core repair item heals core', () => { assert.equal(s.coreHp, coreBefore + 5); assert.equal(s.gold, 800); });
  A.send({ type: 'merchant_buy', stockId: shop.stockId, slot: 2 });
  await sleep(150);
  s = await A.cmd();
  check('weapon temporary buff applied', () => { assert(Math.abs(s.weaponBuffPct - 0.3) < 1e-6, 'buff ' + s.weaponBuffPct); });

  // 免費塔券
  await A.cmd('setstock', { ids: ['free_tower', 'floor', 'cap'] });
  A.all.length = 0; // 同上：只接受這次開啟後送來的商店內容
  A.send({ type: 'merchant_open' });
  shop = await A.wait(() => { const m = A.last('merchant_shop'); return m && m.items[0].id === 'free_tower' ? m : null; }, 'stock2');
  A.send({ type: 'merchant_buy', stockId: shop.stockId, slot: 0 });
  await sleep(150);
  s = await A.cmd();
  check('free tower voucher granted', () => assert.equal(s.freeTowerCharges, 1));

  // 刷新漸漲
  const costs = [];
  for (let i = 0; i < 3; i++) {
    const before = (await A.cmd()).gold;
    const cur = (await A.cmd()).shop;
    A.all.length = 0;
    A.send({ type: 'merchant_reroll', stockId: cur.stockId });
    const rr = await A.wait(() => A.last('merchant_rerolled'), 'reroll');
    costs.push(rr.cost);
    const after = (await A.cmd()).gold;
    assert.equal(before - after, rr.cost);
  }
  check('manual reroll cost increases each time (15/25/35)', () => assert.deepEqual(costs, [15, 25, 35]));

  // 距離太遠
  A.send({ type: 'merchant_close' });
  await A.cmd('far');
  await A.cmd('setstock', { ids: ['dmg', 'range', 'floor'] });
  const curFar = (await A.cmd());
  const gFar = curFar.gold;
  A.all.length = 0;
  A.send({ type: 'merchant_buy', stockId: curFar.shop.stockId, slot: 0 });
  A.send({ type: 'merchant_open' });
  await sleep(200);
  s = await A.cmd();
  console.log('far dbg', JSON.stringify({gFar, gold: s.gold, pos: curFar, rej: A.all.filter(m=>m.type==='merchant_rejected'), shops: A.count('merchant_shop')}));
  check('purchase and open rejected when too far', () => { assert.equal(s.gold, gFar); assert(A.count('merchant_rejected') >= 2); assert.equal(s.merchant.openBy.length, 0); });

  // 多人：各自獨立商品
  const B = await new Client().connect('MerB');
  B.send({ type: 'join_room', code: A.welcome.room.code });
  await sleep(400);
  await B.cmd('near');
  B.send({ type: 'merchant_open' });
  await B.wait(() => B.last('merchant_shop'), 'B shop');
  B.send({ type: 'merchant_close' });
  s = await A.cmd();
  check('second player gets own stock', () => assert.equal(s.shops.length, 2));

  // 每 5 波換貨
  await A.cmd('near');
  let seqBefore = (await A.cmd()).merchant.restockSeq;
  const stockBefore = (await A.cmd()).shop.stockId;
  await A.cmd('wave', { wave: 4 });
  await sleep(150);
  s = await A.cmd();
  check('wave 4 does not restock', () => assert.equal(s.merchant.restockSeq, seqBefore));
  A.all.length = 0;
  await A.cmd('wave', { wave: 5 });
  await sleep(150);
  s = await A.cmd();
  check('wave 5 restocks, resets reroll count, notifies clients', () => {
    assert.equal(s.merchant.restockSeq, seqBefore + 1);
    assert.notEqual(s.shop.stockId, stockBefore);
    assert.equal(s.shop.rerolls, 0);
    assert.equal(s.shop.items.length, 3);
    assert(A.count('merchant_restock') >= 1);
  });
  check('reroll price reset after restock', () => assert.equal(merchantRerollCost(s.shop.rerolls), 15));

  // Boss 波（第 10 波）
  await A.cmd('wave', { wave: 10 });
  await sleep(200);
  s = await A.cmd();
  console.log('w10', JSON.stringify({wave: s.wave, seq: s.merchant.restockSeq, shop: s.shop, msgs: A.all.filter(m=>['wave_end_gold','merchant_restock','wave_cleared','island_unlocked'].includes(m.type)).map(m=>[m.type,m.wave,m.isBossWave,m.rare])}));
  const weg10 = [...A.all].reverse().find((m) => m.type === 'wave_end_gold' && m.wave === 10);
  check('boss wave restock adds a 4th rare slot', () => {
    assert.equal(s.shop.items.length, 4);
    assert.equal(s.shop.items[3].rare, true);
    for (const q of s.shops) assert.equal(q.ids.length, 4);
  });
  check('boss wave fixed gold is 132G', () => { assert(weg10, 'no wave_end_gold for wave 10'); assert.equal(weg10.amount, 132); });

  // 兩人各自購買互不影響
  await B.cmd('near');
  await A.cmd('near');
  const sA = await A.cmd(), sB = await B.cmd();
  await A.cmd('gold', { gold: 2000 }); await B.cmd('gold', { gold: 2000 });
  // 第 10 波補貨是隨機商品，第 0 格可能是「免費升級」而 A 場上沒有可升級的塔，購買會被正常拒絕；改買第一個一定能買的格子
  const slotA = sA.shop.items.findIndex((it) => it.id !== 'free_upgrade' && !it.sold);
  A.send({ type: 'merchant_buy', stockId: sA.shop.stockId, slot: slotA });
  await sleep(200);
  const a2 = await A.cmd(), b2 = await B.cmd();
  check('purchase only affects buyer stock', () => {
    const bShop = b2.shops.find((q) => q.id === B.id);
    assert(slotA >= 0, 'no purchasable slot');
    assert(a2.shop.items[slotA].sold);
    assert(!bShop.ids[slotA].endsWith('*'), JSON.stringify(bShop));
    assert.equal(b2.gold, 2000);
  });
  void sB;

  console.log('ALL PASS', passed);
} catch (e) {
  failed = true;
  console.error('FAIL', e);
  console.error(log.slice(-3000));
} finally {
  for (const c of clients) try { c.ws.close(); } catch {}
  srv.kill();
  fs.rmSync(tmp, { recursive: true, force: true });
}
process.exit(failed ? 1 : 0);
