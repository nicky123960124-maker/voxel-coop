// 造型覆寫套用器（預覽版）：模型外觀 + 特效配色／形狀變體。
// 預覽用 ?skin=<skinId> 或 ?skin=all 啟用；整合時改由玩家已裝備的造型決定（見 README）。
import * as THREE from 'three';
import { WEAPON_SKINS, SKIN_BY_WEAPON } from './weapon-skins.js';

const V = 0.0625;
const params = new URLSearchParams(location.search);
const mode = params.get('skin') || '';
const state = { mode, byPlayer: new Map(), localId: null };

export function skinActiveFor(weaponKey) {
  if (!mode) return null;
  if (mode === 'all') return WEAPON_SKINS[SKIN_BY_WEAPON[weaponKey]] || null;
  const s = WEAPON_SKINS[mode];
  return s && s.weaponKey === weaponKey ? s : null;
}

// ---------- 模型 ----------
const partGeo = new THREE.BoxGeometry(1, 1, 1);
const partMats = new Map();
function partMat(p) {
  const key = p.color + '|' + (p.emissive || '') + '|' + (p.emissiveIntensity || 0);
  if (!partMats.has(key)) {
    partMats.set(key, new THREE.MeshStandardMaterial({
      color: parseInt(p.color, 16), roughness: 0.72, metalness: 0.12,
      emissive: p.emissive ? parseInt(p.emissive, 16) : 0x000000, emissiveIntensity: p.emissiveIntensity || 0,
    }));
  }
  return partMats.get(key);
}

export function applySkinToModel(g, weaponKey, skin) {
  if (!g || !skin) return g;
  const map = skin.model.recolor || {};
  const hex = (c) => c.getHexString();
  g.traverse((o) => {
    if (!o.isMesh || !o.material || Array.isArray(o.material) || !o.material.color) return;
    if (o.userData.skinPart) return;
    const to = map[hex(o.material.color)];
    if (to) {
      o.material = o.material.clone();
      o.material.color.setHex(parseInt(to, 16));
      if (o.material.emissive && o.material.emissive.getHex() !== 0) {
        const e = map[hex(o.material.emissive)];
        if (e) o.material.emissive.setHex(parseInt(e, 16));
      }
    }
  });
  for (const p of skin.model.parts || []) {
    const m = new THREE.Mesh(partGeo, partMat(p));
    m.scale.set(p.size[0] * V, p.size[1] * V, p.size[2] * V);
    m.position.set(p.pos[0] * V, p.pos[1] * V, p.pos[2] * V);
    if (p.rot) m.rotation.set(p.rot[0], p.rot[1], p.rot[2]);
    m.castShadow = true;
    m.userData.skinPart = true;
    g.add(m);
  }
  g.userData.weaponSkin = skin.id;
  return g;
}

// ---------- 特效 ----------
// 依施放者決定造型。預覽：本機玩家套用網址指定的造型；其他玩家可由 window.__skinPreview.setPlayer 指定。
export function skinForCast(weaponKey, ownerId, local) {
  if (!mode) return null;
  const id = ownerId != null ? String(ownerId) : null;
  if (id && state.byPlayer.has(id)) {
    const sid = state.byPlayer.get(id);
    const s = sid ? WEAPON_SKINS[sid] : null;
    return s && s.weaponKey === weaponKey ? s : null;
  }
  // 預覽：網址指定的造型套用到所有持有該武器的玩家（含其他玩家）
  return skinActiveFor(weaponKey);
}

const layerCache = new WeakMap();
function recolorList(list, map) {
  return list.map((h) => {
    const k = String(h).replace('#', '').toLowerCase();
    return map[k] ? '#' + map[k] : h;
  });
}
export function skinLayer(layer, skin) {
  if (!skin || !layer) return layer;
  let bySkin = layerCache.get(layer);
  if (!bySkin) { bySkin = new Map(); layerCache.set(layer, bySkin); }
  if (bySkin.has(skin.id)) return bySkin.get(skin.id);
  const out = { ...layer };
  const map = skin.vfx.colors || {};
  if (Array.isArray(layer.colors)) out.colors = recolorList(layer.colors, map);
  const lv = skin.vfx.layers && skin.vfx.layers[layer.key];
  if (lv) Object.assign(out, lv);
  bySkin.set(skin.id, out);
  return out;
}

window.__skinPreview = {
  mode,
  skins: WEAPON_SKINS,
  setPlayer: (id, skinId) => state.byPlayer.set(String(id), skinId),
  state,
};

export { WEAPON_SKINS };
