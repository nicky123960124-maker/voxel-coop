// 商店入口與版面：隔離伺服器 → 大廳與指定房間 → 四種視窗逐一點擊兩個入口 → 檢查面板與分頁。
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { startServer, launch, sleep } from '/workspace/perf-voxel/lib.mjs';
import net from 'node:net';

const port = await new Promise(r => { const s = net.createServer(); s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => r(p)); }); });
const OUT = process.env.SHOP_LAYOUT_OUT || '/workspace/shop-spec/stage3/fix-layout';
const BASELINE = process.env.SHOP_LAYOUT_BASELINE === '1';
fs.mkdirSync(OUT, { recursive: true });
const server = await startServer(port, '/workspace/voxel-coop');
let browser;
const results = [], failures = [];
try {
  browser = await launch(1920, 1080);
  let roomCode = '';
  for (const mode of ['hub', 'room']) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    let joined = '';
    page.on('websocket', ws => ws.on('framereceived', ({ payload }) => {
      try { const m = JSON.parse(String(payload)); if (m.type === 'room_joined' && m.room) joined = m.room.code; } catch {}
    }));
    await page.goto('http://127.0.0.1:' + port + '/' + (mode === 'room' ? '?debug=1&room=' + encodeURIComponent(roomCode) : '?debug=1'));
    await page.click('#tabRegister');
    await page.fill('#nick', mode === 'hub' ? 'LayoutHub' : 'LayoutRoom');
    await page.fill('#pw', 'test1234');
    await page.click('#joinBtn');
    for (let i = 0; i < 100 && !joined; i++) await sleep(100);
    assert.ok(joined, 'joined room');
    if (mode === 'hub') roomCode = joined; else assert.equal(joined, roomCode);
    await sleep(1500);

    for (const [w, h] of [[2560,1345],[2560,1440],[1920,1080],[1366,768]]) {
      await page.setViewportSize({ width: w, height: h });
      await sleep(300);
      for (const entry of ['hud', 'old']) {
        const label = mode + '-' + w + 'x' + h + '-' + entry;
        try {
          if (entry === 'old') {
            await page.evaluate(() => window.__voxelProfile.openStation('shop'));
            await page.locator('#oldShopPremiumEntry').click({ timeout: 5000 });
          } else {
            if (BASELINE && !(await page.locator('#hudPremiumShopBtn').isVisible())) {
              console.log('BASELINE - ' + label + ': 右上角按鈕被隱藏，改用 DOM click 重現版面');
              await page.locator('#hudPremiumShopBtn').dispatchEvent('click');
            } else await page.locator('#hudPremiumShopBtn').click({ timeout: 5000 });
          }
          await sleep(500);
          const d = await page.evaluate(() => {
            const root = document.querySelector('#premiumShopRoot');
            const panel = root && root.querySelector('.window,.frame');
            const box = e => { if (!e) return null; const r = e.getBoundingClientRect(); return { left: +r.left.toFixed(1), top: +r.top.toFixed(1), right: +r.right.toFixed(1), bottom: +r.bottom.toFixed(1), width: +r.width.toFixed(1), height: +r.height.toFixed(1) }; };
            const tabs = root ? [...root.querySelectorAll('[data-tab]')].filter(e => e.closest('nav')) : [];
            return {
              open: !!root && root.classList.contains('open'),
              oldClosed: document.querySelector('#lobby').classList.contains('hidden'),
              panel: box(panel),
              title: root && root.querySelector('h1') ? root.querySelector('h1').textContent.trim() : '',
              tabs: tabs.map(e => ({ text: e.textContent.trim(), color: getComputedStyle(e).color, bg: getComputedStyle(e).backgroundColor, box: box(e) })),
              wallet: box(root && root.querySelector('.wallet,.top .right')),
              close: box(root && root.querySelector('[data-close]')),
              main: box(root && root.querySelector('main')),
              css: [...document.querySelectorAll('link[rel=stylesheet]')].map(l => l.getAttribute('href')).filter(x => x && x.includes('premium-shop-ui')),
            };
          });
          results.push({ label, ...d });
          await page.screenshot({ path: OUT + '/' + label + '.png', timeout: 30000 });
          assert.ok(d.open, '商店未開啟');
          if (entry === 'old') assert.ok(d.oldClosed, '舊商店未關閉');
          assert.equal(d.title, '方塊小島・紅鑽商店');
          const inside = (r, outer, name) => {
            assert.ok(r && r.width > 0 && r.height > 0, name + ' 不存在');
            assert.ok(r.left >= outer.left - 1 && r.top >= outer.top - 1 && r.right <= outer.right + 1 && r.bottom <= outer.bottom + 1, name + ' 超出邊界 ' + JSON.stringify(r));
          };
          inside(d.panel, { left: 0, top: 0, right: w, bottom: h }, '面板');
          assert.ok(Math.abs((d.panel.left + d.panel.right) / 2 - w / 2) <= 2 && Math.abs((d.panel.top + d.panel.bottom) / 2 - h / 2) <= 2, '面板未置中');
          assert.ok(d.tabs.length >= 6);
          for (const t of d.tabs) { assert.ok(t.text && t.bg !== 'rgb(239, 239, 239)', '分頁文字或樣式錯誤'); inside(t.box, d.panel, '分頁 ' + t.text); }
          inside(d.wallet, d.panel, '餘額'); inside(d.close, d.panel, '關閉按鈕'); inside(d.main, d.panel, '內容');
          assert.ok(d.css.length > 0 && d.css.every(x => x === '/premium-shop-ui.css?v=20261230s'), '商店 CSS 版本錯誤');
          const overflow = await page.evaluate(() => {
            const issues = [];
            const root = document.querySelector('#premiumShopRoot');
            const containers = root.querySelectorAll('.window > main > .panel, .window .boost');
            for (const c of containers) {
              const a = c.getBoundingClientRect();
              for (const e of c.querySelectorAll('button, .boost, .rules, .inventory')) {
                const b = e.getBoundingClientRect();
                if (b.left < a.left - 2 || b.top < a.top - 2 || b.right > a.right + 2 || b.bottom > a.bottom + 2) {
                  issues.push(e.textContent.trim().slice(0, 40));
                }
              }
            }
            const confirm = root.querySelector('#psConfirm');
            if (confirm && getComputedStyle(confirm).display !== 'none') issues.push('確認視窗不應預設顯示');
            return [...new Set(issues)];
          });
          assert.deepEqual(overflow, [], '內容重疊或超出面板');
          if (w === 1920 && entry === 'old') {
            // 檢查購買確認視窗能正常顯示與取消，不實際購買。
            await page.locator('#premiumShopRoot [data-buy="crate_cosmetic_s1"]').click();
            await page.locator('#psConfirm.show').waitFor({ state: 'visible' });
            const confirm = await page.locator('#psConfirm .psBox').boundingBox();
            inside({ left: confirm.x, top: confirm.y, right: confirm.x + confirm.width, bottom: confirm.y + confirm.height, width: confirm.width, height: confirm.height }, d.panel, '購買確認視窗');
            await page.locator('#psConfirm [data-cancel]').click();
            for (const t of d.tabs.slice(1)) {
              await page.locator('#premiumShopRoot nav .tab').filter({ hasText: t.text }).click();
              assert.equal(await page.locator('#premiumShopRoot nav .tab.gold').innerText(), t.text);
            }
            await page.locator('#premiumShopRoot nav [data-tab="crate"]').click();
          }
          console.log('PASS - ' + label + ' ' + JSON.stringify(d.panel));
        } catch (e) {
          failures.push(label + ': ' + e.message.split('\n')[0]);
          console.log('FAIL - ' + label + ': ' + e.message.split('\n')[0]);
        } finally {
          const visible = await page.locator('#premiumShopRoot.open [data-close]').first().isVisible().catch(() => false);
          if (visible && !BASELINE) await page.locator('#premiumShopRoot [data-close]').first().click({ timeout: 3000 }).catch(async () => { await page.keyboard.press('Escape'); });
          else if (visible) await page.keyboard.press('Escape');
        }
      }
    }
    if (errors.length) failures.push(mode + ' page errors: ' + errors.join(' | '));
    // 保留第一位玩家，讓指定房間持續存在
    if (mode === 'room') await context.close();
  }
} finally {
  fs.writeFileSync(OUT + (BASELINE ? '/before.json' : '/after.json'), JSON.stringify(results, null, 2));
  if (browser) await browser.close();
  server.srv.kill('SIGTERM');
  fs.rmSync(server.tmp, { recursive: true, force: true });
}
console.log(failures.length ? 'FAILED ' + failures.length + '\n' + failures.join('\n') : 'ALL_SHOP_LAYOUT_TESTS_PASSED ' + results.length);
process.exit(failures.length ? 1 : 0);
