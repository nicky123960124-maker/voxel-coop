// 手砲 Q 火海：單一地面網格繪製熔岩與火舌；建立與移除由伺服器火海同步控制。
export function createCannonLava(THREE, f) {
  const radius = f.r || 2.5;
  const group = new THREE.Group();
  group.name = 'cannon_lava';
  const material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uFade: { value: 1 },
      uSeed: { value: (Number(f.id) || 0) * 1.73 },
    },
    vertexShader: `
      varying vec2 vPos;
      void main() {
        vPos = position.xy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform float uTime; uniform float uFade; uniform float uSeed;
      varying vec2 vPos;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
                   mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        vec2 p = vPos;
        float r = length(p);
        vec2 q = p * 4.2 + uSeed;
        float n = noise(q + vec2(uTime * 0.35, -uTime * 0.22)) * 0.65
                + noise(q * 2.3 - vec2(uTime * 0.45, uTime * 0.3)) * 0.35;
        float edge = 0.91 + (noise(p * 7.0 + uSeed) - 0.5) * 0.16;
        if (r > edge) discard;
        float crack = 1.0 - smoothstep(0.025, 0.12, abs(noise(q * 1.25 + 3.7) - 0.5));
        float heat = clamp(n * 0.85 + crack * 0.55 - r * 0.12, 0.0, 1.0);
        vec3 col = mix(vec3(0.38, 0.035, 0.008), vec3(0.91, 0.20, 0.015), smoothstep(0.25, 0.55, heat));
        col = mix(col, vec3(1.0, 0.65, 0.10), smoothstep(0.58, 0.88, heat));
        float alpha = (0.72 + 0.20 * heat) * (1.0 - smoothstep(edge - 0.16, edge, r));
        gl_FragColor = vec4(col, alpha * uFade);
        // 上方顏色已是螢幕使用的 sRGB 色值。
      }`,
  });
  const geometry = new THREE.CircleGeometry(1, 48);
  const ground = new THREE.Mesh(geometry, material);
  ground.rotation.x = -Math.PI / 2;
  ground.scale.setScalar(radius);
  group.add(ground);

  // 火舌合併到同一個 InstancedMesh，不占用武器粒子池，也只增加一次繪製。
  const count = 18;
  const flameGeo = new THREE.ConeGeometry(0.5, 1, 5);
  flameGeo.translate(0, 0.5, 0);
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.82, depthWrite: false });
  const flames = new THREE.InstancedMesh(flameGeo, flameMat, count);
  flames.frustumCulled = false;
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const palette = [0xff6a16, 0xffa326, 0xffd36a, 0xe84816];
  for (let i = 0; i < count; i++) {
    color.setHex(palette[i % palette.length]);
    flames.setColorAt(i, color);
  }
  group.add(flames);

  let remaining = Number.isFinite(f.left) ? f.left : 5.5;
  let syncedAt = performance.now();
  const seed = (Number(f.id) || 0) * 1.73;
  function animate() {
    const now = performance.now();
    const t = now / 1000;
    const left = remaining - (now - syncedAt) / 1000;
    // 最後 0.6 秒淡出；實際移除仍以伺服器快照為準。
    const fade = Math.max(0, Math.min(1, left / 0.6));
    material.uniforms.uTime.value = t;
    material.uniforms.uFade.value = fade;
    flameMat.opacity = 0.82 * fade;
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996 + seed;
      const rr = radius * 0.82 * Math.sqrt((i + 0.5) / count);
      const flicker = 0.72 + 0.18 * Math.sin(t * 9.0 + i * 1.7) + 0.10 * Math.sin(t * 14.0 + i * 0.6);
      const h = (0.45 + (i % 4) * 0.16) * flicker * fade;
      const w = (0.32 + (i % 3) * 0.10) * fade;
      dummy.position.set(Math.cos(a) * rr, 0.01, Math.sin(a) * rr);
      dummy.rotation.set(0, i + t, Math.sin(t * 5 + i) * 0.12);
      dummy.scale.set(w, Math.max(0.001, h), w);
      dummy.updateMatrix();
      flames.setMatrixAt(i, dummy.matrix);
    }
    flames.instanceMatrix.needsUpdate = true;
  }
  // 每幀更新矩陣時同步動畫，確保更新後的實例能在同一幀繪製。
  let lastFrame = -Infinity;
  const updateMatrix = group.updateMatrixWorld.bind(group);
  group.updateMatrixWorld = (force) => {
    const now = performance.now();
    if (now - lastFrame >= 16) { lastFrame = now; animate(); }
    updateMatrix(force);
  };
  animate();
  group.userData.syncLava = (left) => {
    if (Number.isFinite(left)) { remaining = left; syncedAt = performance.now(); }
  };
  return group;
}
