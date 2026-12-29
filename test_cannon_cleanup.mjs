// 手砲清理回歸測試：到期回收、目標環淡出、5 顆火砲、全域粒子上限、舊碎片與火海。
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { pathToFileURL } from 'node:url';
import { createWeaponPolishVfx, MAX_WEAPON_PARTICLES } from './public/weapon-polish-vfx.js';
import { createCannonLava } from './public/cannon-lava.js';

const candidates = [
  process.env.THREE_MODULE,
  new URL('./public/vendor/three/build/three.module.js', import.meta.url).pathname,
  '/workspace/perf-voxel/three.module.js',
].filter(Boolean);
const threePath = candidates.find(p => fs.existsSync(p));
if (!threePath) throw new Error('找不到 three.js，請設定 THREE_MODULE');
const THREE = await import(pathToFileURL(threePath).href);

const defs = {};
for (const w of ['sword', 'stick', 'cannon']) for (const k of ['attack', 'hit', 'skill', 'ult']) {
  const n = w + '_' + k;
  defs[n] = JSON.parse(fs.readFileSync(new URL('./public/weapon-polish/' + n + '.json', import.meta.url), 'utf8'));
}
const scene = new THREE.Scene();
const fx = createWeaponPolishVfx(THREE, scene, { defs, floorY: 1 });
const meshes = Object.values(fx.meshes);
const matrix = new THREE.Matrix4();
const zeroMatrix = () => { const m = new THREE.Matrix4().makeScale(0, 0, 0); return m.elements; };
function renderedParticles() { return fx.meshes.particlesN.count + fx.meshes.particlesA.count; }
function checkBounds() {
  const st = fx.getStats();
  assert.ok(st.alive <= 120, 'alive ' + st.alive);
  assert.equal(renderedParticles(), st.alive, '繪製粒子數與存活數一致');
  assert.ok(renderedParticles() <= 120);
}
function assertEmpty() {
  for (const m of meshes) {
    assert.equal(m.count, 0, m.name + ' count');
    for (let i = 0; i < m.instanceMatrix.count; i++) {
      m.getMatrixAt(i, matrix);
      const e = matrix.elements;
      const scale = Math.hypot(e[0], e[1], e[2]) + Math.hypot(e[4], e[5], e[6]) + Math.hypot(e[8], e[9], e[10]);
      // 從未使用的初始實例也不會繪製，因為 count=0。
      if (!initial.get(m)?.[i]) assert.deepEqual(Array.from(e), Array.from(zeroMatrix()), m.name + ' recycled slot ' + i);
    }
  }
}
const initial = new Map();
const base = { id: 1, weaponKey: 'demon_cannon', x: 0, y: 1, z: 0, dir: { x: 1, z: 0 }, tx: 6, tz: 0, radius: 6.5 };
const step = (n, dt = 1 / 60, each = () => {}) => { for (let i = 0; i < n; i++) { fx.update(dt); checkBounds(); each(i); } };

assert.equal(MAX_WEAPON_PARTICLES, 120);
assert.equal(fx.meshes.particlesN.instanceMatrix.count, 120);
assert.equal(fx.meshes.particlesA.instanceMatrix.count, 120);
for (const m of meshes) initial.set(m, Array(m.instanceMatrix.count).fill(true));
// 記錄曾寫入的實例，之後要求回收的位置都是零縮放。
function markUsed() {
  for (const m of meshes) for (let i = 0; i < m.count; i++) initial.get(m)[i] = false;
}

for (const wk of ['dragon_sword', 'wooden_stick', 'demon_cannon']) {
  const before = fx.getStats().spawned;
  const landing = new Set();
  let maxShells = 0;
  fx.skill({ ...base, weaponKey: wk, kind: 'ultimate' }, { local: true });
  step(1, 1 / 60, markUsed);
  const targetColor = new THREE.Color('#e8743a');
  const outlineColors = () => {
    const a = fx.meshes.outlines.geometry.getAttribute('iColor');
    const op = fx.meshes.outlines.geometry.getAttribute('iOpacity');
    return Array.from({ length: fx.meshes.outlines.count }, (_, i) => ({
      target: Math.abs(a.getX(i) - targetColor.r) < 1e-5 && Math.abs(a.getY(i) - targetColor.g) < 1e-5,
      opacity: op.getX(i),
    }));
  };
  let previousOpacity = Infinity;
  let fadeChecks = 0;
  for (let i = 1; i < 480; i++) {
    fx.update(1 / 60); checkBounds(); markUsed();
    if (wk !== 'demon_cannon') continue;
    const sh = fx.meshes.shells;
    maxShells = Math.max(maxShells, sh.count);
    const attr = sh.geometry.getAttribute('iOpacity');
    assert.ok(attr, '砲彈必須有透明度屬性');
    for (let j = 0; j < sh.count; j++) {
      assert.equal(attr.getX(j), 1);
      sh.getMatrixAt(j, matrix);
      const p = new THREE.Vector3().setFromMatrixPosition(matrix);
      const k = (1 + 4.5 - p.y) / (4.5 - 0.3);
      const lx = p.x - 1.2 * (1 - k), lz = p.z + 0.8 * (1 - k);
      // 浮點誤差可能讓同一落點落在四捨五入邊界兩側，因此以距離合併。
      landing.add([lx, lz]);
    }
    const t = (i + 1) / 60;
    if (t > 0.1 && t < 0.55) {
      const ring = outlineColors().find(o => o.target);
      assert.ok(ring, '目標環開始時應顯示');
      assert.ok(ring.opacity <= previousOpacity + 1e-6, '目標環應逐漸淡出');
      previousOpacity = ring.opacity; fadeChecks++;
    }
    if (t > 0.95 && t < 1.1) {
      assert.equal(fx.meshes.outlines.count, 1, '目標環移除後只剩火海細環');
    }
  }
  const spawned = fx.getStats().spawned - before;
  assert.ok(spawned > 0 && spawned <= 30, wk + ' Q 粒子總數 ' + spawned);
  if (wk === 'demon_cannon') {
    const distinct = [];
    for (const [x, z] of landing) if (!distinct.some(([a, b]) => Math.hypot(a - x, b - z) < 0.1)) distinct.push([x, z]);
    assert.equal(distinct.length, 5, '應產生 5 個不同落點的火砲: ' + distinct.length);
    assert.ok(fadeChecks > 0);
  }
  assertEmpty();
  console.log('PASS -', wk, '單人 Q', JSON.stringify({ spawned, shells: wk === 'demon_cannon' ? 5 : 0, maxShells }));
}

// 超過上限時，高優先度粒子取代低優先度粒子；低優先度則被丟棄。
{
  const layer = (priority) => ({
    key: priority, phase: 'cast', shape: 'point', render: 'cube', attach: 'caster',
    burst: 30, durationMs: 0, lifetimeMs: [1000, 1000], sizeVoxels: [2, 2],
    speed: [0, 0], colors: [priority === 'low' ? '#ff0000' : '#00ff00'],
    opacity: [0.8, 0], priority, maxParticles: 30,
  });
  const custom = {
    sword_ult: { key: 'sword_ult', maxParticles: 30, layers: [layer('low')] },
    stick_ult: { key: 'stick_ult', maxParticles: 30, layers: [layer('high')] },
  };
  const sc = new THREE.Scene();
  const v = createWeaponPolishVfx(THREE, sc, { defs: custom });
  for (let i = 0; i < 4; i++) v.skill({ ...base, weaponKey: 'dragon_sword', kind: 'ultimate' });
  v.update(0.001);
  assert.equal(v.getStats().alive, 120);
  v.skill({ ...base, weaponKey: 'dragon_sword', kind: 'ultimate' });
  v.update(0.001);
  assert.equal(v.getStats().alive, 120);
  assert.equal(v.getStats().deniedBudget, 30);
  v.skill({ ...base, id: 2, weaponKey: 'wooden_stick', kind: 'ultimate' }, { local: true });
  v.update(0.001);
  assert.equal(v.getStats().alive, 120);
  assert.equal(v.getStats().evicted, 30);
  v.clear();
  for (const m of Object.values(v.meshes)) assert.equal(m.count, 0);
  v.dispose();
  console.log('PASS - 120 上限與低優先度淘汰');
}

let peak = 0;
for (let round = 0; round < 6; round++) {
  ['dragon_sword', 'wooden_stick', 'dragon_sword', 'demon_cannon', 'wooden_stick', 'demon_cannon'].forEach((weaponKey, i) => {
    fx.skill({ ...base, id: 10 + i, weaponKey, kind: 'ultimate' }, { local: i === 0 });
  });
  step(20, 1 / 60, () => { peak = Math.max(peak, fx.getStats().alive); markUsed(); });
}
assert.ok(peak >= 100 && peak <= 120, '多人峰值 ' + peak);
assert.ok(fx.getStats().deniedBudget + fx.getStats().evicted > 0, '多人測試應觸發總上限');
step(720, 1 / 60, markUsed);
assertEmpty();
console.log('PASS - 多人連續 Q', JSON.stringify({ peak, cleared: meshes.map(m => m.count) }));
fx.dispose();

// 從遊戲原始碼取出舊粒子池與火海同步，使用假時鐘驗證低影格率。
const game = fs.readFileSync(new URL('./public/game.js', import.meta.url), 'utf8');
function section(start, end) {
  const a = game.indexOf(start), b = game.indexOf(end, a + start.length);
  assert.ok(a >= 0 && b > a, '找不到程式區段 ' + start);
  return game.slice(a, b);
}
let now = 1000;
const realNow = performance.now;
performance.now = () => now;
try {
  const sc = new THREE.Scene();
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const ctx = {
    THREE, scene: sc, boxGeo, FLOOR_Y: 1, sharedGeos: new Set([boxGeo]),
    settings: {}, vfxOff: () => false, vfxReduced: () => false,
    sharedLambert: c => new THREE.MeshLambertMaterial({ color: c }),
    heightAt: () => 1, performance: { now: () => now },
    createCannonLava, Math, Map, Set,
  };
  vm.createContext(ctx);
  const loopStart = game.lastIndexOf('for (let i = 0; i < particles.length; i++)', game.indexOf('// 低影格率或停頓時也依實際時間回收'));
  const legacyUpdate = game.slice(loopStart, game.indexOf('  for (let i = floaters.length - 1; i >= 0; i--) {'));
  const NL = String.fromCharCode(10);
  vm.runInContext([
    section('const PARTICLE_MAX = 80;', 'const FLOATER_MAX = 24;'),
    section('const VOXEL_MAX = 140;', 'const TRACER_MAX = 36;'),
    'const weaponFireZoneViews = new Map();',
    section('function syncWeaponFireZones(list) {', 'function showAmplifierAuraRing('),
    'function updateLegacy(dt) {', legacyUpdate, 'updateVoxelBits(dt); }'
  ].join(NL), ctx);
  vm.runInContext('burst(0,2,0,0xc026d3,8,4); deathShatter(0,1,0,0xc026d3,false,null); voxelBurst(0,1,0,0xc026d3,4);', ctx);
  const legacy = vm.runInContext('[...particles,...voxelBits]', ctx);
  assert.equal(legacy.length, 20);
  now += 100;
  vm.runInContext('updateLegacy(0.01)', ctx);
  assert.ok(legacy.every(p => p.active && p.m.visible));
  now += 1000;
  vm.runInContext('updateLegacy(0.01)', ctx);
  assert.ok(legacy.every(p => !p.active && !p.m.visible && p.m.scale.x === 0), '舊粒子到期後隱藏並回收');
  vm.runInContext('deathShatter(0,1,0,0xc026d3,false,null);', ctx);
  assert.ok(vm.runInContext('voxelBits.filter(b=>b.active&&b.m.visible&&b.m.scale.x>0).length===8', ctx), '回收碎塊可再次使用');

  vm.runInContext('syncWeaponFireZones([{id:1,x:2,z:3,r:6.5,left:5.5,cannonLava:true},{id:2,x:0,z:0,r:3,left:3}]);', ctx);
  const zones = vm.runInContext('weaponFireZoneViews', ctx);
  assert.equal(zones.get(1).name, 'cannon_lava');
  assert.equal(zones.get(1).children.length, 2);
  assert.equal(zones.get(2).children[0].geometry.type, 'RingGeometry', '其他武器保留原本火海');
  const lava = zones.get(1);
  now += 5200;
  lava.updateMatrixWorld(true);
  assert.ok(lava.children[0].material.uniforms.uFade.value < 1, '火海結束前淡出');
  vm.runInContext('syncWeaponFireZones([]);', ctx);
  assert.equal(zones.size, 0);
  assert.equal(lava.parent, null);
  console.log('PASS - 低影格率下舊粒子回收、手砲火海淡出與移除');
} finally {
  performance.now = realNow;
}
