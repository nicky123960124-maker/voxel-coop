import * as THREE from 'three';

function buildCoinGeometry() {
  const bars = [
    [0.68, 0.18, 0.16, 0, 0, 0, 0xfbbf24],
    [0.54, 0.16, 0.16, 0, 0.17, 0, 0xfbbf24],
    [0.54, 0.16, 0.16, 0, -0.17, 0, 0xf59e0b],
    [0.32, 0.12, 0.16, 0, 0.31, 0, 0xfde047],
    [0.32, 0.12, 0.16, 0, -0.31, 0, 0xf59e0b],
    [0.12, 0.36, 0.22, 0, 0, 0, 0xfff3b0],
    [0.32, 0.10, 0.22, 0, 0, 0, 0xfff3b0],
  ];
  const pos = [], nor = [], col = [];
  for (const [w, h, d, x, y, z, c] of bars) {
    const box = new THREE.BoxGeometry(w, h, d);
    box.translate(x, y, z);
    const g = box.index ? box.toNonIndexed() : box;
    const p = g.attributes.position, n = g.attributes.normal;
    const color = new THREE.Color(c);
    for (let i = 0; i < p.count; i++) {
      pos.push(p.getX(i), p.getY(i), p.getZ(i));
      nor.push(n.getX(i), n.getY(i), n.getZ(i));
      col.push(color.r, color.g, color.b);
    }
    if (g !== box) g.dispose();
    box.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  out.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  out.computeBoundingSphere();
  return out;
}

export function createCoinView(env) {
  const geo = buildCoinGeometry();
  const sparkGeo = new THREE.BoxGeometry(0.12, 0.12, 0.12);
  const ringGeo = new THREE.RingGeometry(0.65, 0.82, 8);
  ringGeo.rotateX(-Math.PI / 2);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0x6b4300, emissiveIntensity: 0.65 });
  const bright = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xd18b00, emissiveIntensity: 1.05 });
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xffe680 });
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffd54a, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false });
  for (const g of [geo, sparkGeo, ringGeo]) g.userData.shared = true;
  for (const m of [mat, bright, sparkMat, ringMat]) m.userData.shared = true;

  const root = new THREE.Group();
  root.name = 'coinDrops';
  env.scene.add(root);
  const pool = [], active = new Map();
  const MAX_POOL = 180;
  let clock = 0, lastSound = -1, hudAnim = null;
  let pickedCount = 0, lastUpdate = 0;

  const layer = document.createElement('div');
  layer.id = 'coinFloatLayer';
  layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:12;overflow:hidden;';
  document.body.appendChild(layer);
  const labels = [];
  for (let i = 0; i < 12; i++) {
    const el = document.createElement('div');
    el.className = 'coinFloat';
    el.style.display = 'none';
    layer.appendChild(el);
    labels.push({ el, life: 0, x: 0, y: 0, z: 0 });
  }
  const sparks = [];
  for (let i = 0; i < 36; i++) {
    const m = new THREE.Mesh(sparkGeo, sparkMat);
    m.visible = false; m.frustumCulled = false;
    root.add(m);
    sparks.push({ m, life: 0, vx: 0, vy: 0, vz: 0 });
  }

  function make() {
    const group = new THREE.Group(), spin = new THREE.Group();
    group.add(spin);
    const main = new THREE.Mesh(geo, mat);
    const left = new THREE.Mesh(geo, mat), right = new THREE.Mesh(geo, mat);
    left.position.set(-0.48, -0.12, 0.05); left.scale.setScalar(0.72); left.rotation.y = 0.5;
    right.position.set(0.48, -0.12, -0.05); right.scale.setScalar(0.72); right.rotation.y = -0.5;
    spin.add(main, left, right);
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.y = 0.04;
    group.add(ring);
    group.visible = false;
    root.add(group);
    const v = { group, spin, main, left, right, ring, id: 0, mode: 'free', x: 0, y: 0, z: 0, tx: 0, ty: 0, tz: 0, age: 0, leftTime: 0, value: 0, tier: 0, target: 0, fly: 0, amount: 0, auto: false, fx: 0, fy: 0, fz: 0, dropHeight: 0 };
    pool.push(v);
    return v;
  }

  function acquire() {
    let v = pool.find((q) => q.mode === 'free');
    if (!v && pool.length < MAX_POOL) v = make();
    if (!v) {
      v = pool.find((q) => q.mode === 'collect');
      if (v) release(v);
    }
    return v || null;
  }
  function release(v) {
    if (active.get(v.id) === v) active.delete(v.id);
    v.mode = 'free'; v.group.visible = false; v.id = 0;
  }
  function clear() {
    for (const v of pool) release(v);
    active.clear();
    for (const s of sparks) { s.life = 0; s.m.visible = false; }
    for (const l of labels) { l.life = 0; l.el.style.display = 'none'; }
  }

  function style(v) {
    const big = v.tier === 2;
    const medium = big || v.tier === 1 || v.value >= 12;
    v.left.visible = v.right.visible = medium;
    const m = big ? bright : mat;
    v.main.material = v.left.material = v.right.material = m;
    v.spin.scale.setScalar(big ? 1.75 : medium ? 1.2 : 0.95);
    v.ring.visible = medium;
    v.ring.scale.setScalar(big ? 1.8 : 1.1);
  }

  function sync(list) {
    if (!Array.isArray(list)) return;
    const seen = new Set();
    for (const a of list) {
      const [id, x, y, z, value, tier, left, target, fromY] = a;
      seen.add(id);
      let v = active.get(id);
      if (!v) {
        v = acquire();
        if (!v) continue;
        v.id = id; v.mode = 'ground'; v.age = 0; v.fly = 0;
        v.x = x; v.y = y; v.z = z;
        v.dropHeight = Math.max(0, (fromY || y) - y);
        active.set(id, v);
        if (value > 0) burst(x, y + 0.5, z, tier === 2 ? 8 : 2);
      }
      if (v.mode !== 'ground') continue;
      if (v.value !== value || v.tier !== tier || v.age === 0) {
        v.value = value; v.tier = tier; style(v);
      }
      v.tx = x; v.ty = y; v.tz = z; v.leftTime = left; v.target = target;
    }
    for (const [id, v] of [...active]) {
      if (!seen.has(id) && v.mode === 'ground') release(v);
    }
  }

  function burst(x, y, z, count) {
    const level = env.vfx();
    if (level === 'off') return;
    if (level === 'reduced') count = Math.floor(count / 3);
    for (const s of sparks) {
      if (count <= 0) break;
      if (s.life > 0) continue;
      count--;
      s.life = 0.45 + Math.random() * 0.2;
      s.m.position.set(x, y, z);
      s.vx = (Math.random() - 0.5) * 2.4;
      s.vy = 1.5 + Math.random() * 2;
      s.vz = (Math.random() - 0.5) * 2.4;
      s.m.visible = true;
    }
  }

  function label(text, x, y, z) {
    let l = labels.find((q) => q.life <= 0);
    if (!l) l = labels.reduce((a, b) => a.life < b.life ? a : b);
    l.life = 1.15; l.x = x; l.y = y; l.z = z;
    l.el.textContent = text;
    l.el.style.display = 'block';
  }

  function picked(m) {
    const me = env.me();
    let mine = 0, autoMine = 0, big = false;
    const manual = [];
    for (const p of m.picks || []) {
      let v = active.get(p.id);
      if (v && v.mode !== 'ground') v = null;
      if (!v) {
        v = acquire();
        if (v) {
          v.id = p.id; v.x = p.x; v.y = p.y; v.z = p.z; v.age = 1;
          v.tier = p.tier || 0; v.value = p.amount; style(v);
        }
      }
      if (v) {
        if (active.get(v.id) === v) active.delete(v.id);
        v.id = 0; v.mode = 'collect'; v.fly = 0; v.target = p.by;
        v.fx = v.x; v.fy = v.y; v.fz = v.z; v.auto = !!p.auto;
      }
      if (p.by === me.id) {
        mine += p.amount;
        if (p.auto) autoMine += p.amount;
        else manual.push(p);
        if ((p.tier || 0) >= 1 || p.amount >= 15) big = true;
        pickedCount++;
      }
    }
    if (m.gold && Object.prototype.hasOwnProperty.call(m.gold, me.id)) env.setGold(m.gold[me.id]);
    if (mine > 0) {
      const manualSum = manual.reduce((s, p) => s + p.amount, 0);
      if (manualSum > 0) {
        const p = manual[manual.length - 1];
        label('+' + manualSum + 'G', p.x, p.y + 1.25, p.z);
      }
      if (autoMine > 0) label('+' + autoMine + 'G 回收', me.pos.x, me.pos.y + 2.2, me.pos.z);
      const now = performance.now();
      if (now - lastSound >= 75) {
        lastSound = now;
        env.sound(big ? 'coinPickupBig' : 'coinPickup');
      }
      const el = document.getElementById('goldText');
      if (el && typeof el.animate === 'function') {
        if (hudAnim) hudAnim.cancel();
        hudAnim = el.animate([
          { transform: 'scale(1)', color: '#ffe066' },
          { transform: 'scale(1.28)', color: '#fff7c2', offset: 0.35 },
          { transform: 'scale(1)' }
        ], { duration: 280, easing: 'ease-out' });
      }
      burst(me.pos.x, me.pos.y + 1, me.pos.z, big ? 8 : 3);
    }
  }

  function message(m) {
    if (m.type === 'welcome') { clear(); sync(m.coins || []); return false; }
    if (m.type === 'hub_returned' || m.type === 'game_restart') { clear(); sync(m.coins || []); return false; }
    if (m.type === 'coins_picked') { picked(m); return true; }
    if (Array.isArray(m.coins)) {
      if (m.phase === 'hub' || m.phase === 'launching') clear();
      else sync(m.coins);
    }
    return false;
  }

  const proj = new THREE.Vector3();
  function update(dt) {
    const now = performance.now();
    dt = lastUpdate ? Math.min(2, Math.max(0, (now - lastUpdate) / 1000)) : Math.max(0, dt || 0);
    lastUpdate = now;
    clock += dt;
    const hidden = env.hidden();
    root.visible = !hidden;
    for (const v of pool) {
      if (v.mode === 'free') continue;
      v.age += dt;
      let height = 0.62 * v.spin.scale.x;
      if (v.mode === 'ground') {
        v.leftTime -= dt;
        const k = 1 - Math.exp(-dt * 18);
        v.x += (v.tx - v.x) * k; v.y += (v.ty - v.y) * k; v.z += (v.tz - v.z) * k;
        if (v.age < 0.4) {
          const t = v.age / 0.4;
          height += v.dropHeight * (1 - t) * (1 - t) + Math.sin(t * Math.PI) * 0.65;
        } else height += Math.sin(clock * 3 + v.id) * 0.07;
        const blink = v.leftTime <= 5 && Math.floor(clock * 8) % 2 === 0;
        v.spin.visible = !blink;
        v.ring.visible = !blink && (v.tier > 0 || v.value >= 12);
      } else {
        v.fly += dt / (v.auto ? 0.65 : 0.22);
        const target = env.playerPos(v.target);
        if (!target || v.fly >= 1) { release(v); continue; }
        const t = v.fly * v.fly;
        v.x = v.fx + (target.x - v.fx) * t;
        v.z = v.fz + (target.z - v.fz) * t;
        v.y = v.fy + (target.y - v.fy) * t;
        height += Math.sin(v.fly * Math.PI) * (v.auto ? 2.2 : 0.35) + t * 0.5;
        v.spin.visible = true;
        v.ring.visible = false;
      }
      v.group.position.set(v.x, v.y, v.z);
      v.spin.position.y = height;
      v.spin.rotation.y = clock * (v.mode === 'collect' ? 12 : 3) + v.tx;
      v.group.visible = true;
    }
    const off = env.vfx() === 'off';
    for (const s of sparks) {
      if (s.life <= 0) continue;
      s.life -= dt;
      if (s.life <= 0 || off) { s.life = 0; s.m.visible = false; continue; }
      s.vy -= 7 * dt;
      s.m.position.x += s.vx * dt; s.m.position.y += s.vy * dt; s.m.position.z += s.vz * dt;
      s.m.scale.setScalar(Math.min(1, s.life * 3));
    }
    for (const l of labels) {
      if (l.life <= 0) continue;
      l.life -= dt;
      if (l.life <= 0 || hidden) { l.life = 0; l.el.style.display = 'none'; continue; }
      proj.set(l.x, l.y + (1.15 - l.life) * 1.1, l.z).project(env.camera);
      if (proj.z > 1 || proj.z < -1 || Math.abs(proj.x) > 1.1 || Math.abs(proj.y) > 1.1) { l.el.style.display = 'none'; continue; }
      l.el.style.display = 'block';
      l.el.style.transform = 'translate(' + ((proj.x * 0.5 + 0.5) * window.innerWidth).toFixed(1) + 'px,' + ((-proj.y * 0.5 + 0.5) * window.innerHeight).toFixed(1) + 'px) translate(-50%,-50%)';
      l.el.style.opacity = String(Math.min(1, l.life * 3));
    }
  }

  function debug() {
    return {
      pool: pool.length, pickedCount,
      coins: [...active.values()].map((v) => ({ id: v.id, value: v.value, tier: v.tier, x: v.x, y: v.y, z: v.z, visible: !hiddenSafe() && v.group.visible, left: v.leftTime })),
      collecting: pool.filter((v) => v.mode === 'collect').length,
      sparks: sparks.filter((s) => s.life > 0).length,
      labels: labels.filter((l) => l.life > 0).map((l) => ({ text: l.el.textContent, font: getComputedStyle(l.el).fontFamily })),
      materials: new Set(pool.flatMap((v) => [v.main.material, v.left.material, v.right.material, v.ring.material]).map((m) => m.uuid)).size,
    };
  }
  function hiddenSafe() { return env.hidden(); }
  return { sync, message, update, clear, debug };
}
