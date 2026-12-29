// 鐵匠鋪武器展示台：只在武器養成頁開啟時持有 WebGL context。
import * as THREE from 'three';
import { buildVoxelWeaponModel, disposeWeaponModel } from '/weapon-models.js';

let created = 0;
let active = 0;

export function createBlacksmithPreview() {
  let state = null;

  function clearModel() {
    if (!state || !state.model) return;
    disposeWeaponModel(state.model);
    state.model = null;
    state.holder.clear();
  }

  function dispose() {
    if (!state) return;
    const s = state;
    state = null;
    cancelAnimationFrame(s.raf);
    if (s.observer) s.observer.disconnect();
    if (s.model) {
      disposeWeaponModel(s.model);
      s.model = null;
    }
    for (const [ev, fn] of s.listeners) s.renderer.domElement.removeEventListener(ev, fn);
    s.scene.clear();
    s.renderer.renderLists.dispose();
    s.renderer.dispose();
    s.renderer.forceContextLoss();
    s.renderer.domElement.remove();
    active--;
  }

  function init() {
    const canvasHost = document.createElement('div');
    canvasHost.className = 'bsCanvas';
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    canvasHost.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(32, 1, 0.01, 50);
    camera.position.set(0, 0.15, 4.2);
    camera.lookAt(0, 0, 0);
    scene.add(new THREE.HemisphereLight(0xf4f6ff, 0x7d7268, 2.2));
    const key = new THREE.DirectionalLight(0xffffff, 2.4);
    key.position.set(2.5, 3.5, 4);
    scene.add(key);
    const rim = new THREE.DirectionalLight(0xc9dcff, 1.6);
    rim.position.set(-3, 1.5, -2);
    scene.add(rim);
    const front = new THREE.DirectionalLight(0xffffff, 0.9);
    front.position.set(-2, 0, 3);
    scene.add(front);
    const spin = new THREE.Group();
    const holder = new THREE.Group();
    spin.add(holder);
    scene.add(spin);
    spin.rotation.y = -Math.PI / 2 + 0.35;

    const s = { canvasHost, renderer, scene, camera, spin, holder, model: null, sig: '', id: '', raf: 0, observer: null, listeners: [], dragging: false, pointer: null, lastX: 0, resumeAt: 0, last: performance.now(), w: 0, h: 0 };
    state = s;
    created++; active++;

    const cv = renderer.domElement;
    const on = (ev, fn) => { cv.addEventListener(ev, fn); s.listeners.push([ev, fn]); };
    on('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      s.dragging = true;
      s.pointer = e.pointerId;
      s.lastX = e.clientX;
      try { cv.setPointerCapture(e.pointerId); } catch {}
      cv.classList.add('dragging');
    });
    on('pointermove', (e) => {
      if (!s.dragging || e.pointerId !== s.pointer) return;
      const dx = e.clientX - s.lastX;
      s.lastX = e.clientX;
      s.spin.rotation.y += dx * 0.012;
      e.stopPropagation();
    });
    const end = (e) => {
      if (!s.dragging) return;
      s.dragging = false;
      s.pointer = null;
      s.resumeAt = performance.now() + 1200;
      cv.classList.remove('dragging');
      try { if (cv.hasPointerCapture(e.pointerId)) cv.releasePointerCapture(e.pointerId); } catch {}
    };
    on('pointerup', end);
    on('pointercancel', end);
    on('lostpointercapture', end);
    on('contextmenu', (e) => e.preventDefault());

    const resize = () => {
      if (state !== s) return;
      const w = Math.max(1, s.canvasHost.clientWidth);
      const h = Math.max(1, s.canvasHost.clientHeight);
      if (w === s.w && h === s.h) return;
      s.w = w; s.h = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      // 窄畫面時拉遠，避免武器橫向被裁切
      camera.position.z = camera.aspect < 1 ? 4.2 / Math.max(0.55, camera.aspect) : 4.2;
      camera.updateProjectionMatrix();
    };
    s.observer = new ResizeObserver(resize);
    s.observer.observe(canvasHost);

    const loop = (now) => {
      if (state !== s) return;
      const modal = document.getElementById('plantCoreModal');
      if (!modal || modal.classList.contains('hidden')) { dispose(); return; }
      const dt = Math.min(0.1, Math.max(0, (now - s.last) / 1000));
      s.last = now;
      if (!s.dragging && now >= s.resumeAt) s.spin.rotation.y += dt * 0.45;
      s.holder.position.y = 0.08 + Math.sin(now * 0.0015) * 0.025;
      if (s.model && s.canvasHost.isConnected) {
        s.model.userData.animate(now * 0.001);
        resize();
        renderer.render(scene, camera);
      }
      s.raf = requestAnimationFrame(loop);
    };
    s.raf = requestAnimationFrame(loop);
    return s;
  }

  function mount(container, weapon) {
    if (!container || !weapon) { dispose(); return; }
    try {
      if (!state) init();
    } catch (err) {
      console.warn('[blacksmith] 3D 預覽無法啟動', err);
      container.textContent = '此裝置無法顯示 3D 預覽';
      return;
    }
    const s = state;
    container.appendChild(s.canvasHost);
    const appKey = weapon.appearanceKey || weapon.weaponKey;
    const tpl = weapon.template || null;
    const sig = JSON.stringify([appKey, weapon.rarity, !!weapon.awakened, Number(weapon.vfxTier) || 0, tpl ? ['pattern','color','effect'].map((k) => tpl[k]?.key || '') : []]);
    if (s.model && s.sig === sig) return;
    const sameWeapon = s.id === weapon.id;
    clearModel();
    const model = buildVoxelWeaponModel(appKey, weapon.rarity || 'common', {
      awakened: !!weapon.awakened,
      vfxTier: Number(weapon.vfxTier) || 0,
      template: tpl,
      matchLv: 1,
    });
    // 以武器本體計算尺寸，排除繞行光點與粒子
    const box = new THREE.Box3();
    model.updateMatrixWorld(true);
    for (const o of (model.userData.weaponBodyParts || model.children)) {
      if (!o.isMesh || !o.geometry || o.userData.isWeaponTemplateFx) continue;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));
    }
    if (box.isEmpty()) box.setFromObject(model);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());
    const orient = new THREE.Group();
    const inner = new THREE.Group();
    model.position.sub(center);
    inner.add(model);
    orient.add(inner);
    const vertical = appKey === 'insect_staff' || appKey === 'alien_amplifier' || appKey === 'sky_bow' || appKey === 'dragon_shield';
    if (!vertical && appKey !== 'demon_bomb' && appKey !== 'alien_boomerang') {
      // 長型武器由 +Z 轉成直立，再稍加傾斜
      orient.rotation.x = -Math.PI / 2;
    }
    const tilt = new THREE.Group();
    tilt.add(orient);
    if (appKey !== 'demon_bomb' && appKey !== 'dragon_shield' && appKey !== 'alien_boomerang') tilt.rotation.z = -0.48;
    if (appKey === 'alien_boomerang') orient.rotation.x = -Math.PI / 2;
    const longest = Math.max(size.x, size.y, size.z, 0.01);
    tilt.scale.setScalar((appKey === 'demon_bomb' ? 1.55 : 1.8) / longest);
    s.holder.add(tilt);
    // holder.clear() 只移除 wrapper；模型本身由 disposeWeaponModel 釋放
    s.model = model;
    s.sig = sig;
    if (!sameWeapon) s.spin.rotation.y = -Math.PI / 2 + 0.35;
    s.id = weapon.id;
    model.userData.animate(performance.now() * 0.001);
  }

  return {
    mount,
    dispose,
    debug: () => ({
      active, created,
      open: !!state,
      angle: state ? state.spin.rotation.y : 0,
      model: state ? state.model : null,
      memory: state ? { ...state.renderer.info.memory } : null,
      connected: state ? state.canvasHost.isConnected : false,
    }),
  };
}
