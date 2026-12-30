// 武器造型套用器（第 3 段正式整合）：讀取伺服器同步的各玩家裝備資料；?skin= 只在測試模式保留。
// 架構：本機與隊友的已裝備武器造型由 setPlayerWeaponSkin 寫入 byPlayer；模型與特效都透過本檔查詢，無素材的造型回退預設外觀。
import * as THREE from 'three';
import { WEAPON_SKINS, SKIN_BY_WEAPON } from './weapon-skins.js';

const V = 0.0625;
const params = new URLSearchParams(location.search);
const testFlag = params.get('skinTest') === '1' || params.get('test') === '1' || params.get('preview') === '1';
const mode = testFlag ? (params.get('skin') || '') : '';
const state = { mode, testFlag, byPlayer: new Map(), localId: null };

// 依 skinId 取得有實際素材的造型定義（極光等尚無素材的 ID 會回傳 null，自動回退預設外觀）
export function getWeaponSkin(skinId, weaponKey) {
  if (typeof skinId !== 'string' || !skinId) return null;
  const s = Object.hasOwn(WEAPON_SKINS, skinId) ? WEAPON_SKINS[skinId] : null;
  if (!s) return null;
  return !weaponKey || s.weaponKey === weaponKey ? s : null;
}

// 測試模式才允許 ?skin= 覆寫
export function skinActiveFor(weaponKey) {
  const m = state.mode;
  if (!m) return null;
  if (m === 'all') return WEAPON_SKINS[SKIN_BY_WEAPON[weaponKey]] || null;
  return getWeaponSkin(m, weaponKey);
}

// 伺服器同步某位玩家目前手持武器的造型（只含已裝備外觀）
export function setPlayerWeaponSkin(playerId, weaponKey, skinId) {
  if (playerId == null) return;
  const id = String(playerId);
  if (skinId && typeof skinId === 'string') {
    state.byPlayer.set(id, { weaponKey: weaponKey || '', skinId });
  } else {
    state.byPlayer.delete(id);
  }
}

export function setLocalPlayerId(playerId) {
  state.localId = playerId != null ? String(playerId) : null;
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
// 依施放者 ID 讀取該玩家已裝備的造型；測試模式未指定時才退回 ?skin=
export function skinForCast(weaponKey, ownerId, local) {
  const id = ownerId != null ? String(ownerId) : (local ? state.localId : null);
  if (id && state.byPlayer.has(id)) {
    const rec = state.byPlayer.get(id);
    const sid = typeof rec === 'string' ? rec : (rec && rec.skinId);
    return getWeaponSkin(sid, weaponKey);
  }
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
  testFlag,
  skins: WEAPON_SKINS,
  setPlayer: (id, skinId) => setPlayerWeaponSkin(id, '', skinId),
  state,
};

export { WEAPON_SKINS };
