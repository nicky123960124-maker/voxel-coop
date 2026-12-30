// 僅供 test_shop_stage1b 使用的暫時預載；正式伺服器不會載入此檔
import fs from 'node:fs';
import module from 'node:module';
import { pathToFileURL, fileURLToPath } from 'node:url';
const root = process.cwd();
const ctl = globalThis.__shopTest = { days: 0, drop: 0, hold: new Set(), boost: new Set() };
process.on('message', (m) => {
  if (!m || !m.op) return;
  (async () => {
    if (m.op === 'day') ctl.days += m.days || 1;
    if (m.op === 'drop') ctl.drop = m.value;
    if (m.op === 'hold') ctl.hold.add(m.account);
    if (m.op === 'release') ctl.hold.delete(m.account);
    if (m.op === 'boost') ctl.boost.add(m.account);
    let result = null;
    if (m.op === 'wallet') {
      const db = await import(pathToFileURL(root + '/db.js').href);
      const r = await db.updatePremiumShop(m.account, (ps) => { ps.wallet.free = m.free; return { ok: true }; });
      result = { ok: r.ok };
    }
    if (m.op === 'state') result = ctl.inspect ? ctl.inspect(m.account) : null;
    process.send({ id: m.id, result });
  })().catch((e) => process.send({ id: m.id, error: String(e && e.stack || e) }));
});
function replace(s, a, b) {
  if (!s.includes(a)) throw new Error('test preload: missing ' + a);
  return s.replace(a, () => b);
}
module.registerHooks({
  load(url, context, nextLoad) {
    const r = nextLoad(url, context);
    const file = url.startsWith('file:') ? fileURLToPath(url) : '';
    const names = ['/server.js', '/premium-shop.js', '/shared/world.js', '/premium-shop-server.js'];
    if (!names.some((n) => file === root + n)) return r;
    let s = String(r.source ?? fs.readFileSync(file, 'utf8'));
    if (file === root + '/shared/world.js') {
      s = replace(s, "name: '平原・翡翠浮島', short: '平原', waves: 10", "name: '平原・翡翠浮島', short: '平原', waves: 2");
    } else if (file === root + '/premium-shop.js') {
      // 只改商店規則使用的日期，方便測試跨日
      s = s.replaceAll('Date.now()', '(Date.now() + globalThis.__shopTest.days * 86400000)');
    } else if (file === root + '/premium-shop-server.js') {
      s = replace(s, 'applyVictoryCrates(ps, key, opts)', 'applyVictoryCrates(ps, key, { ...opts, rng: () => globalThis.__shopTest.drop })');
    } else {
      s = replace(s, 'function endlessQueue(w) {', "function endlessQueue(w) {\n  if (game.stage === 'plains') return ['slime'];");
      s = replace(s, 'const sdt = dt * (game.gameSpeed === 2 ? 2 : 1);', 'const sdt = dt * (game.gameSpeed === 2 ? 2 : 1);\n  globalThis.__shopTest.accelerate();');
      const inject = function () {
        function shopTestAccelerate() {
          const c = globalThis.__shopTest;
          if (game.phase !== 'combat' || game.crystalState !== 'active') return;
          const p = [...players.values()][0];
          if (!p) return;
          const st = game.premiumEarn;
          const t = st && st.players.get(p.accountKey);
          if (!t || !(t.sec > 0.15)) return;
          if (game.nextWaveIn > 0.2) game.nextWaveIn = 0.2;
          if (c.hold.has(p.accountKey)) return;
          if (c.boost.has(p.accountKey)) { t.sec += 601; c.boost.delete(p.accountKey); }
          for (const m of [...mobs]) {
            if (m._dead) continue;
            m.shield = 0;
            damageMob(p.id, m, 100000000, false, 0, null, true);
          }
        }
      }.toString();
      const body = inject.slice(inject.indexOf('{') + 1, inject.lastIndexOf('}'));
      const inspect = `
globalThis.__shopTest.accelerate = shopTestAccelerate;
globalThis.__shopTest.inspect = (account) => {
  for (const room of rooms.values()) for (const p of room.state.players.values()) {
    if (p.accountKey === account) {
      const g = room.state.game;
      return { phase: g.phase, wave: g.endlessWave, debug: !!(g.runDebugUsed || room.debugUsed || (g.premiumEarn && g.premiumEarn.debug)), cleared: p.clearedStages, redDiamonds: p.redDiamonds };
    }
  }
  return null;
};
`;
      s = replace(s, 'function runRoomTick() {', body + inspect + 'function runRoomTick() {');
    }
    return { ...r, source: s, shortCircuit: true };
  }
});
