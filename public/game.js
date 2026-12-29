let tileTipReady = false; // 🔎 特殊格子小卡：模組初始化完成後才啟用（避免 tick 先跑到尚未初始化的變數）
import * as THREE from 'three';
import { buildRacialMobModel } from '/racial-mobs-3d.js';
import { createLeaderboardUI, createEndlessDifficultySelector, renderEndlessAffixHud } from '/leaderboard-ui.js';
// 📍 Ping 狀態提前宣告：模組載入期間若已開始遊戲迴圈也不會踩到 TDZ
const pingMarkers = new Map();
let pingLocalCdUntil = 0;
let pingLastSent = null;
let pingSfxOk = false;
import {
  WORLD_SEED, TILE_SIZE, FLOOR_Y, BASE_TOWERS_PER_PLAYER, MAX_TOWERS, FLOOR_COST, FLOOR_START_QUOTA, FLOOR_MAX_QUOTA, HIGHLAND_BONUS_Y, HIGHLAND_RANGE_BONUS, CORE_POS, CRYSTAL_POS, CORE_TILE, CRYSTAL_TILE, MONSTER_ISLANDS, setMonsterIslandPositions,
  DIFFICULTIES, TOWER_DEFS, getTowerCost, tkey, tileToWorld, worldToTile, createInitialTiles, unionTiles,
  getTileHeight, canPlaceTile, canBuildTower, isPlayerIslandTile, isMonsterIslandTile, isAnyMonsterCrystalTile, getDecorations,
  findPath, findPathFrom, canRemoveTile, isStarterPlayerTile, towerTilesOf, blockingTowerTilesOf,
  mazeStoneCheck, NATIVE_TILE_LOCKED_MSG, STONE_TOWER_MSG,
  RARITIES, WEAPON_DEFS, sellPrice, TOWER_MAX_LEVEL, TOWER_TIER_NAMES, getTowerUpgradeGoldCost, BOSS_DEFS, isBossKind,
  sellDiamondPrice, towerLevelMult, TECH_NODES, TECH_IDS, PLAYER_TECH_IDS, techLevel, techCost, techBonuses, SKINS, SKIN_IDS, validSkin,
  APPEARANCE_HAIR_STYLES, APPEARANCE_FACES, APPEARANCE_HEADWEAR, APPEARANCE_SKIN_TONES, APPEARANCE_HAIR_COLORS, APPEARANCE_SHIRT_COLORS, APPEARANCE_PANTS_COLORS, DEFAULT_APPEARANCE, normalizeAppearance,
  LOADOUT_TOWERS, LOADOUT_SIZE, DEFAULT_LOADOUT, normalizeLoadout,
  TOWER_UNLOCK_STAGE, isTowerUnlocked, towerUnlockText, computeGearSynergies, computeAuraStats, applyAuraToStats, nextGearRarity, checkFusion,
  TOWER_GEAR_MAX_BAG, TOWER_GEAR_SLOTS, TOWER_GEAR_MAX_LEVEL, GEAR_RARITIES, GEAR_TEMPLATES, GEAR_TRAIT_DESC, TOWER_EXCLUSIVE_TEMPLATES, TOWER_EXCLUSIVE_SET_VARIANTS, EXCLUSIVE_PAIR_SYNERGIES, TARGET_PRIORITY_PERKS, isGearAllowedOnTower,
  gearUpgradeCost, gearDismantleValue, normalizeTowerGearBag, normalizeTowerGearEquipped,
  findGearEquippedTower, getEquippedGearsForTower, computeGearStats, computeTowerCombatStats,
  computeTechBonuses, getBranchPoints, techRequirementError,
  checkGlobalTechUpgrade, globalTechTotalPointsForLevel, globalTechSpentPoints, globalTechAvailablePoints, globalTechTier, getBranchTier1Points, GLOBAL_TECH_POINT_CAP, GLOBAL_TECH_MAX_POINTS, GLOBAL_TECH_TIER_REQ_LV, GLOBAL_TECH_TIER_NAMES, GLOBAL_TECH_TIER2_BRANCH_PTS, TECH_BRANCHES, TECH_BRANCH_IDS, smithCost, towerRefundGold, towerTechBonusOf, applyWarGodToStats,
  PLAYER_COLOR_PALETTE, validPlayerColor, resolvePlayerColor, MOUNTS, normalizeOwnedMounts, techRefundTotal, STAGES, STAGE_IDS, HUB_STATIONS, featuredDropText, RANDOM_WEATHER_DEFS, OVERCLOCK_TILE_HASTE, CURSE_TILE_VULN, CURSE_TILE_SLOW, RUINS_GATE_COST, RUINS_GATE_COOLDOWN_MS, STORM_ROD_RADIUS, STORM_ROD_HASTE, LANTERN_RADIUS, LANTERN_VULN, CHEST_DEFS, SUPPLY_DEFS, chestTenCost, chestTenPityRarity, gearReforgeCost, normalizeClearedStages, normalizeSupplyBuffs, stageUnlocked,
  TERRAIN_TECH_IDS, TERRAIN_TECH_TABLE, terrainTechValues,
  TOWER_BRANCH_LEVEL, TOWER_BRANCH_IDS, TOWER_BRANCH_SLOT_COLORS, TOWER_BRANCH_SLOT_LABELS, TOWER_BRANCH_MILESTONES, TARGET_PRIORITIES, normalizeTargetPriority, TOWER_NO_ANTI_AIR, TOWER_BRANCHES, getTowerBranchDef, normalizeTowerBranchStats, normalizeTowerBranchUnlocked, normalizeTowerBranchLoadout, effectiveTowerBranchUnlocked, TEST_UNLOCK_ALL_TOWERS_AND_BRANCHES, getTowerBranchMilestoneProgress, TOWER_COMBOS, getCombosForTower,
  FLYING_MOB_Y, pillarBounds, pillarTileSet, isTileOccupiedByPillar, rayHitPillar, resolvePillarCollision,
  CLASS_IDS, DEFAULT_CLASS, CLASS_MAX_LEVEL, CLASS_DEFS, validClass, classSkillStats, classUpgradeCost, SOCKET_RANGE,
  CLASS_TECH_MAX, CLASS_TECH_DEFS, normalizeClassTech, classTechCost, classTechBonus,
  TOWER_CATEGORIES, TOWER_CATEGORY_ORDER, getTowerCategory,
  MONSTER_RACES, RACIAL_BIOMES, RACIAL_MOBS, isRacialMobKind, generateMissionBoard,
  SEED_DEFS, SEED_IDS_STAGE, SEED_IDS_ENDLESS, DIFFICULTY_DROP_MULT, STAGE_CORE_KEY, validStageDifficulty, stageDropPreview,
} from '/shared/world.js';
import { buildAceEmblem3D, buildBossCosmetic3D } from '/tower-cosmetics-3d.js';
import { createPlantCoreUI } from '/plant-core-ui.js';
import {
  CORE_MATERIALS, MAGIC_CORES, BOSS_COSMETICS, BOSS_COSMETIC_KEYS,
  PLANT_CORE_DEFS, PLANT_CORE_RARITIES, TOWER_SHORT_NAMES, normalizeTowerPlantCores, plantCoreEffectivePower,
} from '/shared/plant-cores.js';
import { CLASS_WEAPON_SKINS, CLASS_WEAPON_SKIN_MAP, defaultWeaponSkinId, weaponSkinDef, milestoneMet, CLASS_META_TECH_TREES, classMetaTechNodes, classMetaTechSpent, checkClassMetaTechUpgrade, computeClassMetaBonus, normalizeClassProgress, classMetaEntryInfo, CLASS_META_MAX_LEVEL } from '/shared/class-meta.js';
import audio from '/audio.js';
import { createCoinView } from '/coin-drops-view.js';
import { icon } from '/icons.js';
import { applyAvatarLook, animateAvatarEffects } from '/avatar-models.js';
import { animateOutfit, applyWeaponActionAnim, pulseOutfit } from '/player-outfits.js';
import { shopTurntable, openGachaRoulette, openLootSpotlight, initShopOverlays, shop3dApi, isLootSpotlightOpen, advanceLootSpotlight } from '/shop-3d.js';
import { towerMetaInfo, normalizeTowerMeta, TOWER_META_MAX_LEVEL, TOWER_TECH_POINT_CAP } from '/shared/progression.js';
import { TOWER_TECH_TREES as _TTT, describeTowerPersonalTech, towerTechSummaryTitle, sanitizeTowerTechNodes, towerTechSpentCost, towerTechRefundMaterials , getUnlockedFeatureBranches, getTowerInGameBranchChoices } from '/shared/tower-tech-trees.js';
import { renderTowerIconSvg, renderTowerTechTreeHtml, towerThemeColor } from '/tower-tech-ui.js';
import { initProfileUI, showProfileModal, hideProfileModal, updateOpenProfileData, setProfileTab, showAchievementBanner, showMasteryBanner, formatPinnedMedalsHtml, formatPinnedMedalsText } from '/profile-ui.js';
import { createStageIntro } from '/stage-intro.js';
import { buildSpawnerModel, animateSpawnerModel, buildNewMobModel, animateNewMob } from '/spawner-models.js';
// 20261224i 場景升級第 1、2 批：核心水晶聖殿／怪物島暗影祭壇／生態山地／海面岩柱
import * as SceneLM from '/voxel-scene-landmarks.js?v=20261225a';
import * as SceneNat from '/voxel-scene-nature.js?v=20261225a';
const sceneBiomeKey = (b) => (b === 'sky_islands' ? 'sky' : (b === 'plains' || b === 'tundra' || b === 'hell' || b === 'sky' || b === 'endless') ? b : (b === 'boss_rush' ? 'endless' : 'plains'));
const sceneDt = (dt) => (Number.isFinite(dt) ? Math.min(Math.max(dt, 0), 0.1) : 0);
function releaseLandmark(root) { if (!root) return; try { SceneLM.disposeLandmark(root); } catch (e) { if (root.parent) root.parent.remove(root); } }
function releaseNature(root) { if (!root) return; try { SceneNat.disposeNature(root); } catch (e) { if (root.parent) root.parent.remove(root); } }
import { soldierVisualKey, buildBarracksSoldierModel, buildHeroModel, buildSummonerAllyModel, buildMinerTowerParts, buildSummonerTowerParts } from '/soldier-models.js';
import { SPAWNER_TYPES, NEW_MOB_TYPES } from '/shared/new-mobs.js';
import { hasVoxelTurret, createVoxelTurretInstance, VOXEL_AIM_TYPES } from '/voxel-turrets.js';
import { createVoxelVfxSystem, VFX_SUPPORTED_TYPES, setVfxLevel as setVoxelVfxLevel } from '/voxel-vfx.js';
import { buildVoxelWeaponModel, buildWeaponSummonBugMesh, buildWeaponBoomerangMesh } from '/weapon-models.js';
import { WEAPON_DEFS as PLANT_WEAPON_DEFS, WEAPON_RARITIES, STARTER_WEAPON_KEY, getWeaponEffectiveStats } from '/shared/plant-cores.js';
let stageIntro = null;

// ---------------- DOM ----------------
const $ = (id) => document.getElementById(id);
const canvas = $('game');
for (const el of document.querySelectorAll('[data-ico]')) el.innerHTML = icon(el.dataset.ico);
// 快捷列圖示由 updateHotbar 依職業／升級錘設定
const joinEl = $('join'), hudEl = $('hud');
const params = new URLSearchParams(location.search);

// ---------------- renderer / scene ----------------
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const voxelVfx = createVoxelVfxSystem(THREE, scene); // 20261224c 體素攻擊特效引擎
window.__voxelVfx = voxelVfx;
window.__voxelTest = {
  send: (o) => send(o),
  openForge: (tab = 'starup') => plantCoreUI && plantCoreUI.open(tab),
  closeForge: () => plantCoreUI && plantCoreUI.close(),
  me: () => me,
  hitFeel: () => ({ hitstopLeft, camShake, sparksActive: hitSparks.filter((p) => p.active).length, sparkPool: hitSparks.length, bitsActive: voxelBits.filter((b) => b.active).length, bitPool: voxelBits.length, flashing: [...mobViews.values()].filter((mv) => mv.hitFlash > 0).length, flashSlots: [...mobViews.values()].map((mv) => (mv._flashSlots ? mv._flashSlots.length : 0)) }),
  meta: () => meta,
  attack: (charge = 0) => useWeaponAttackClient(charge),
};
scene.background = new THREE.Color(0xd8f1fb);
scene.fog = new THREE.Fog(0xd3ecf7, 95, 250);
const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.1, 400);

const hemiLight = new THREE.HemisphereLight(0xcfe6ff, 0x6f9a4e, 0.95);
scene.add(hemiLight);
const sun = new THREE.DirectionalLight(0xffe3b0, 2.35);
sun.position.set(46, 52, 30); // 20261223ac 降低仰角，拉出斜向立體陰影
sun.castShadow = true;
const SHADOW_SIZE = 1024;
sun.shadow.mapSize.set(SHADOW_SIZE, SHADOW_SIZE);
Object.assign(sun.shadow.camera, { left: -60, right: 60, top: 60, bottom: -60, near: 1, far: 200 });
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.03;
sun.shadow.radius = 1.5;
scene.add(sun);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// ---------------- world (地塊) ----------------
let seed = WORLD_SEED;
const boxGeo = new THREE.BoxGeometry(1, 1, 1);
const lambert = (c) => new THREE.MeshLambertMaterial({ color: c });
const COL = { grass: 0x6cc04a, dirt: 0x8a5a34, stone: 0x9a9a9a, sand: 0xe6d28c, rock: 0x7d7f85, trunk: 0x7a4b25, leaf: 0x3f9a3a };

// 共用幾何體與快取材質（零洩漏）
const sharedGeos = new Set([boxGeo]);
const VFX_GEO = {
  ring: new THREE.RingGeometry(0.82, 1.0, 28),
  ringThin: new THREE.RingGeometry(0.91, 1.0, 28),
  ringWide: new THREE.RingGeometry(0.55, 1.0, 24),
  slashArc: new THREE.RingGeometry(0.42, 1.0, 24, 1, -Math.PI * 0.42, Math.PI * 0.84),
  slashInner: new THREE.RingGeometry(0.72, 0.99, 24, 1, -Math.PI * 0.38, Math.PI * 0.76),
  sphere: new THREE.SphereGeometry(1, 10, 8),
  torus: new THREE.TorusGeometry(1, 0.085, 6, 20),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 12, 1, true),
  cylSolid: new THREE.CylinderGeometry(0.45, 0.95, 1, 8),
  octa: new THREE.OctahedronGeometry(0.24, 0),
  plane: new THREE.PlaneGeometry(1, 1),
};
for (const g of Object.values(VFX_GEO)) sharedGeos.add(g);
const sharedGlowCache = new Map();
function sharedGlow(color, opacity = 0.85) {
  const k = color + '|' + opacity;
  let m = sharedGlowCache.get(k);
  if (!m) {
    m = new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide });
    m.userData.shared = true;
    sharedGlowCache.set(k, m);
  }
  return m;
}
const sharedLambertCache = new Map();
function sharedLambert(c) {
  let m = sharedLambertCache.get(c);
  if (!m) { m = new THREE.MeshLambertMaterial({ color: c }); m.userData.shared = true; sharedLambertCache.set(c, m); }
  return m;
}
const sharedBasicCache = new Map();
function sharedBasic(c) {
  let m = sharedBasicCache.get(c);
  if (!m) { m = new THREE.MeshBasicMaterial({ color: c }); m.userData.shared = true; sharedBasicCache.set(c, m); }
  return m;
}
function disposeObject3D(root) {
  if (!root) return;
  root.traverse((o) => {
    if (o.geometry && !sharedGeos.has(o.geometry) && !o.geometry.userData?.shared) o.geometry.dispose();
    const mats = Array.isArray(o.material) ? o.material : (o.material ? [o.material] : []);
    for (const mat of mats) {
      if (!mat || mat.userData?.shared) continue;
      if (mat.map && !mat.userData?.sharedMap) mat.map.dispose();
      mat.dispose();
    }
  });
}

let playerTiles = new Set(), monsterTiles = new Set();
let _allTilesCache = new Set(), _allTilesDirty = true;
let _foamDirty = true, _pathDirty = true, _tileBatchDirty = true;
function markTilesDirty() { _allTilesDirty = true; _foamDirty = true; _pathDirty = true; _tileBatchDirty = true; }
const H_TILE = TILE_SIZE / 2;
const trimGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
sharedGeos.add(trimGeo);
const tileTrimMats = {};
const tileMeshes = new Map(); // "gx,gz" -> { gx, gz, kind }
const tileInstGroup = new THREE.Group();
scene.add(tileInstGroup);

function allTiles() {
  if (_allTilesDirty) { _allTilesCache = unionTiles(playerTiles, monsterTiles); _allTilesDirty = false; }
  return _allTilesCache;
}
let highlandTiles = new Set();
let canyonWalls = new Set();
let canyonGroup = null;
function rebuildCanyonMeshes() {
  if (canyonGroup) { scene.remove(canyonGroup); canyonGroup = null; }
  if (!highlandTiles.size && !canyonWalls.size) return;
  canyonGroup = new THREE.Group();
  const hlGeo = new THREE.BoxGeometry(TILE_SIZE - 0.04, HIGHLAND_BONUS_Y, TILE_SIZE - 0.04);
  const hlMat = lambert(0xd97706);
  const hlTopGeo = new THREE.BoxGeometry(TILE_SIZE + 0.02, 0.14, TILE_SIZE + 0.02);
  const hlTopMat = new THREE.MeshLambertMaterial({ color: 0xfde68a, emissive: 0x92400e, emissiveIntensity: 0.25 });
  for (const k of highlandTiles) {
    const [gx, gz] = k.split(',').map(Number);
    const p = tileToWorld(gx, gz);
    const b = new THREE.Mesh(hlGeo, hlMat); b.position.set(p.x, FLOOR_Y + HIGHLAND_BONUS_Y / 2, p.z); b.castShadow = true; b.receiveShadow = true; canyonGroup.add(b);
    const top = new THREE.Mesh(hlTopGeo, hlTopMat); top.position.set(p.x, FLOOR_Y + HIGHLAND_BONUS_Y + 0.02, p.z); top.receiveShadow = true; canyonGroup.add(top);
  }
  const isRuins = currentBiome === 'ruins';
  const wallH = isRuins ? 1.5 : 4.4;
  const wGeo = new THREE.BoxGeometry(TILE_SIZE - 0.04, wallH, TILE_SIZE - 0.04);
  const wMat = lambert(isRuins ? 0x6b7280 : 0x78716c);
  const wCapGeo = new THREE.BoxGeometry(TILE_SIZE * 0.85, isRuins ? 0.22 : 0.8, TILE_SIZE * 0.85);
  const wCapMat = lambert(isRuins ? 0x4d7c0f : 0xa8a29e);
  for (const k of canyonWalls) {
    const [gx, gz] = k.split(',').map(Number);
    const p = tileToWorld(gx, gz);
    const b = new THREE.Mesh(wGeo, wMat); b.position.set(p.x, FLOOR_Y + wallH / 2, p.z); b.castShadow = true; b.receiveShadow = true; canyonGroup.add(b);
    const cap = new THREE.Mesh(wCapGeo, wCapMat); cap.position.set(p.x, FLOOR_Y + wallH + (isRuins ? 0.11 : 0.3), p.z); cap.castShadow = true; canyonGroup.add(cap);
  }
  scene.add(canyonGroup);
}
function heightAt(x, z) {
  const { gx, gz } = worldToTile(x, z);
  const k = tkey(gx, gz);
  if (canyonWalls.has(k)) return FLOOR_Y + 4.6;
  if (highlandTiles.has(k)) return FLOOR_Y + HIGHLAND_BONUS_Y;
  return (playerTiles.has(k) || monsterTiles.has(k)) ? FLOOR_Y : 0;
}

// ---------- 視覺升級：漸層天空穹頂 ----------
const skyDome = (() => {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      topColor: { value: new THREE.Color(0x2f86e6) },
      midColor: { value: new THREE.Color(0x86c8f5) },
      horizonColor: { value: new THREE.Color(0xdff3f8) },
      sunDir: { value: new THREE.Vector3(46, 52, 30).normalize() },
      starAmt: { value: 0.0 },
      auroraAmt: { value: 0.0 },
    },
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 topColor; uniform vec3 midColor; uniform vec3 horizonColor; uniform vec3 sunDir; uniform float starAmt; uniform float auroraAmt; varying vec3 vDir;
      float hash3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
      void main(){
        vec3 d = normalize(vDir);
        float h = clamp(d.y, -0.2, 1.0);
        vec3 col = mix(horizonColor, midColor, smoothstep(0.0, 0.24, h));
        col = mix(col, topColor, smoothstep(0.16, 0.78, h));
        if (d.y < 0.0) col = mix(horizonColor, midColor, clamp(-d.y * 2.5, 0.0, 1.0));
        float sd = max(dot(d, sunDir), 0.0);
        col += vec3(1.0, 0.95, 0.82) * (pow(sd, 260.0) * 1.15 + pow(sd, 16.0) * 0.22 + pow(sd, 4.0) * 0.06);
        if (starAmt > 0.01 && d.y > 0.08) {
          vec3 cell = floor(d * 110.0);
          float s = step(0.992, hash3(cell)) * smoothstep(0.08, 0.45, d.y);
          col += vec3(0.85, 0.92, 1.0) * s * starAmt;
        }
        if (auroraAmt > 0.01 && d.y > 0.05 && d.y < 0.65) {
          float wave = sin(d.x * 7.0 + d.z * 5.0) * 0.5 + 0.5;
          float band = smoothstep(0.05, 0.28, d.y) * (1.0 - smoothstep(0.32, 0.65, d.y));
          col += mix(vec3(0.15, 0.95, 0.72), vec3(0.45, 0.55, 1.0), wave) * band * wave * auroraAmt * 0.32;
        }
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(380, 32, 18), mat);
  m.frustumCulled = false; m.renderOrder = -10;
  scene.add(m);
  return m;
})();

// ---------- 視覺升級：飄動體素白雲（共用 geometry / material） ----------
const clouds = [];
const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xdfeeff, emissiveIntensity: 0.35, transparent: true, opacity: 0.92 });
function buildClouds() {
  const N = 12;
  for (let i = 0; i < N; i++) {
    const g = new THREE.Group();
    const blocks = 4 + (i % 4);
    for (let b = 0; b < blocks; b++) {
      const w = 4 + ((i * 3 + b * 5) % 5), h = 1.6 + ((i + b) % 3) * 0.6, d = 3 + ((i * 7 + b) % 4);
      const m = new THREE.Mesh(boxGeo, cloudMat);
      m.scale.set(w, h, d);
      m.position.set((b - blocks / 2) * 3.2 + ((b * 7) % 3) * 0.6, ((b % 2) ? 0.7 : 0) + (b === Math.floor(blocks / 2) ? 1.1 : 0), ((b * 5) % 3 - 1) * 1.8);
      g.add(m);
    }
    const sc = 0.8 + (i % 3) * 0.25;
    g.scale.setScalar(sc);
    g.position.set(-170 + (i * 29) % 340, 46 + (i % 5) * 6, -150 + (i * 53) % 300);
    g.userData.speed = 1.1 + (i % 4) * 0.35;
    scene.add(g);
    clouds.push(g);
  }
}
buildClouds();

// ---------- 視覺升級：海面波紋貼圖 + 小島邊緣浪花 ----------
let seaTex = null, seaMesh = null;
const foamGroup = new THREE.Group();
scene.add(foamGroup);
const foamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.36, depthWrite: false, depthTest: true });
const foamGlowMat = new THREE.MeshBasicMaterial({ color: 0xd8f6ff, transparent: true, opacity: 0.22, depthWrite: false, blending: THREE.AdditiveBlending });
const foamGeo = new THREE.PlaneGeometry(1, 1);
function makeSeaTexture() {
  // 20261223ac 清透松石藍像素波紋：32×32 像素、灰階為主（由 biome 的 sea 顏色著色），NearestFilter 保持銳利
  const N = 32;
  const c = document.createElement('canvas'); c.width = N; c.height = N;
  const g = c.getContext('2d');
  const put = (x, y, v) => { g.fillStyle = gray(v); g.fillRect(((x % N) + N) % N, ((y % N) + N) % N, 1, 1); };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const r = pxHash(x, y, 23);
    put(x, y, 236 + (r - 0.5) * 8);
  }
  // 像素化波浪短線：亮色波峰＋下方一排暗色波谷
  const waves = [[2, 3, 5], [12, 6, 4], [22, 2, 6], [6, 12, 6], [18, 14, 5], [27, 11, 4], [1, 20, 4], [10, 22, 6], [21, 24, 5], [28, 19, 3], [15, 29, 5], [4, 28, 3], [25, 30, 4]];
  for (const [x, y, len] of waves) {
    for (let i = 0; i < len; i++) {
      const yy = y + ((i === 0 || i === len - 1) ? 1 : 0);
      put(x + i, yy, 255);
      if (i > 0 && i < len - 1) put(x + i, yy + 1, 206);
    }
  }
  // 零星亮點
  for (const [x, y] of [[8, 8], [30, 7], [16, 18], [3, 15], [24, 17], [12, 26]]) put(x, y, 250);
  const tex = finishPixelTex(c);
  tex.repeat.set(Math.round(600 / (N * 0.22)), Math.round(600 / (N * 0.22))); // 每像素約 0.22 世界單位
  return tex;
}
function buildSea() {
  if (seaMesh) return;
  seaTex = makeSeaTexture();
  seaMesh = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), new THREE.MeshLambertMaterial({ map: seaTex, transparent: true, opacity: 0.9 }));
  seaMesh.rotation.x = -Math.PI / 2;
  seaMesh.position.y = 1.0;
  scene.add(seaMesh);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), lambert(0x1f5f9e));
  seaFloorMesh = floor;
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.5;
  scene.add(floor);
}
let foamSig = '';
function rebuildFoam() {
  if (!_foamDirty) return;
  _foamDirty = false;
  const all = allTiles();
  const sig = tileMeshes.size + '|' + all.size;
  if (sig === foamSig) return;
  foamSig = sig;
  for (const c of [...foamGroup.children]) { foamGroup.remove(c); if (c.dispose) c.dispose(); }
  const segs = [];
  const H = TILE_SIZE / 2;
  for (const k of all) {
    const [gx, gz] = k.split(',').map(Number);
    const c = tileToWorld(gx, gz);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (all.has(tkey(gx + dx, gz + dz))) continue;
      segs.push({ x: c.x + dx * (H + 0.28), z: c.z + dz * (H + 0.28), horiz: dz !== 0 });
    }
  }
  if (!segs.length) return;
  const mk = (mat, width, y) => {
    const im = new THREE.InstancedMesh(foamGeo, mat, segs.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
    const p = new THREE.Vector3(), sc = new THREE.Vector3();
    segs.forEach((sg, i) => {
      p.set(sg.x, y, sg.z);
      if (sg.horiz) sc.set(TILE_SIZE + 0.5, width, 1); else sc.set(width, TILE_SIZE + 0.5, 1);
      m4.compose(p, q, sc); im.setMatrixAt(i, m4);
    });
    im.frustumCulled = false;
    foamGroup.add(im);
    return im;
  };
  mk(foamGlowMat, 1.25, 1.03);
  mk(foamMat, 0.5, 1.05);
}

// 20261223ac 視覺升級：銳利像素方塊貼圖（NearestFilter）＋方塊側面草皮垂邊＋像素石磚怪道＋清透像素水面
// 貼圖全部以灰階／白色為主、由材質顏色與 instanceColor 著色，切換 biome 時顏色自然跟著變。
function pixelCanvas(n = 16) { const c = document.createElement('canvas'); c.width = n; c.height = n; return [c, c.getContext('2d')]; }
function pxHash(x, y, s = 0) { let h = (x * 374761393 + y * 668265263 + s * 1442695041) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967295; }
function gray(v) { v = Math.max(0, Math.min(255, Math.round(v))); return 'rgb(' + v + ',' + v + ',' + v + ')'; }
function finishPixelTex(c, repeat = 1) {
  const t = new THREE.CanvasTexture(c);
  t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestFilter; t.generateMipmaps = false;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// 草地頂面：16×16 柔和像素草紋（明暗綠點、邊緣微格線）
function makeGrassTopTexture() {
  const [c, g] = pixelCanvas(16);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const r = pxHash(x, y, 1);
    let v = 232 + (r - 0.5) * 26;
    if (r > 0.86) v += 12; else if (r < 0.12) v -= 14;
    if (x === 0 || y === 0) v -= 9; // 微格線邊框
    g.fillStyle = gray(v); g.fillRect(x, y, 1, 1);
  }
  // 幾撮小草葉（2 像素高的亮／暗短線）
  for (const [x, y, dv] of [[3, 4, 14], [11, 2, -16], [7, 9, 13], [13, 12, -14], [2, 12, 12], [9, 14, -12], [5, 7, -10]]) {
    g.fillStyle = gray(232 + dv); g.fillRect(x, y, 1, 2);
  }
  return finishPixelTex(c);
}
// 沙土／擴建地頂面：柔和顆粒
function makeSandTopTexture() {
  const [c, g] = pixelCanvas(16);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const r = pxHash(x, y, 7);
    let v = 236 + (r - 0.5) * 18;
    if (x === 0 || y === 0) v -= 7;
    g.fillStyle = gray(v); g.fillRect(x, y, 1, 1);
  }
  return finishPixelTex(c);
}
// 石磚怪道頂面：交錯石磚＋磚縫陰影＋微色差
function makeStoneBrickTexture() {
  const [c, g] = pixelCanvas(16);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const row = Math.floor(y / 4);
    const xx = (x + (row & 1 ? 4 : 0)) % 8;
    const yy = y % 4;
    const brickId = Math.floor(((x + (row & 1 ? 4 : 0)) % 16) / 8) + row * 2;
    let v = 226 + (pxHash(brickId, row, 3) - 0.5) * 26 + (pxHash(x, y, 5) - 0.5) * 12;
    if (yy === 0 || xx === 0) v = 150;             // 磚縫
    else if (yy === 1 || xx === 1) v += 14;         // 左上受光邊
    else if (yy === 3 || xx === 7) v -= 16;         // 右下陰影邊
    g.fillStyle = gray(v); g.fillRect(x, y, 1, 1);
  }
  return finishPixelTex(c);
}
// 方塊側面：R = 泥土明暗、G = 草皮垂邊遮罩（頂端鋸齒狀垂下的草）
function makeSideTexture() {
  const [c, g] = pixelCanvas(16);
  const fringe = [4, 3, 5, 3, 6, 4, 3, 5, 4, 6, 3, 4, 5, 3, 4, 5];
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const r = pxHash(x, y, 11);
    let dirt = 214 + (r - 0.5) * 34;
    // 小碎石
    const stone = pxHash(Math.floor(x / 2), Math.floor(y / 2), 13) > 0.86 && y > 6;
    if (stone) dirt = pxHash(x, y, 17) > 0.5 ? 244 : 176;
    if (y === 15) dirt -= 18; // 底部略暗
    const isGrass = y < fringe[x];
    let gr = 236 + (pxHash(x, y, 19) - 0.5) * 22;
    if (y === fringe[x] - 1) gr -= 22; // 草皮下緣陰影
    const R = Math.round(Math.max(0, Math.min(255, dirt)));
    const G = isGrass ? Math.round(Math.max(0, Math.min(255, gr))) : 0;
    g.fillStyle = 'rgb(' + R + ',' + G + ',0)'; g.fillRect(x, y, 1, 1);
  }
  return finishPixelTex(c);
}
// 側面材質：泥土用 instanceColor 著色；草皮垂邊用該 biome 的草地頂色著色
const sideGrassUniform = { value: new THREE.Color(0x6cc04a) };
function applySideFringeShader(mat) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uGrassCol = sideGrassUniform;
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vPxTopFace;\nvarying float vPxBottomFace;\nuniform vec3 uGrassCol;')
      .replace('#include <map_fragment>', `#ifdef USE_MAP
        vec4 pxSide = texture2D(map, vMapUv);
        float pxFringe = step(0.02, pxSide.g) * (1.0 - step(0.5, vPxTopFace)) * (1.0 - step(0.5, vPxBottomFace));
        diffuseColor.rgb *= mix(vec3(pxSide.r), uGrassCol * pxSide.g, pxFringe);
      #endif`);
  };
  mat.customProgramCacheKey = () => 'pxSideFringe';
  return mat;
}
// 頂部材質：只在朝上的面貼像素紋理，側面維持原本顏色
function applyTopOnlyShader(mat) {
  mat.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vPxTopFace;')
      .replace('#include <map_fragment>', `#ifdef USE_MAP
        vec4 pxTop = texture2D(map, vMapUv);
        diffuseColor.rgb *= mix(vec3(1.0), pxTop.rgb, step(0.5, vPxTopFace));
      #endif`);
  };
  return mat;
}
function addFaceVaryings(mat, key) {
  const prev = mat.onBeforeCompile;
  mat.onBeforeCompile = (shader, renderer) => {
    prev.call(mat, shader, renderer);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vPxTopFace;\nvarying float vPxBottomFace;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPxTopFace = step(0.5, normal.y);\nvPxBottomFace = step(0.5, -normal.y);');
  };
  mat.customProgramCacheKey = () => key;
  return mat;
}
// 20261223ac 頂層方塊的側面才是水面上看得見的島嶼斷層：側面貼「草皮垂邊＋泥土碎石」
const sideDirtUniform = { value: new THREE.Color(0x8a5a34) };
const topSideUniforms = [];
function applyTopAndSideShader(mat, opt) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uSideMap = { value: opt.sideMap };
    shader.uniforms.uGrassCol = sideGrassUniform;
    shader.uniforms.uDirtCol = opt.dirtUniform || sideDirtUniform;
    topSideUniforms.push({ shader, dirtFromInstance: !!opt.dirtFromInstance });
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vPxTopFace;\nvarying float vPxBottomFace;\nuniform sampler2D uSideMap;\nuniform vec3 uGrassCol;\nuniform vec3 uDirtCol;')
      .replace('#include <color_fragment>', `#include <color_fragment>
#ifdef USE_MAP
        if (vPxTopFace > 0.5) {
          diffuseColor.rgb *= texture2D(map, vMapUv).rgb;
        } else if (vPxBottomFace < 0.5) {
          vec4 pxSide = texture2D(uSideMap, vMapUv);
          ${opt.brickSide ? 'diffuseColor.rgb *= vec3(pxSide.r);' : opt.fringe ? `float pxFringe = step(0.02, pxSide.g);
          diffuseColor.rgb = mix(uDirtCol * pxSide.r, uGrassCol * pxSide.g, pxFringe);` : 'diffuseColor.rgb = uDirtCol * pxSide.r;'}
        }
      #endif`);
  };
  return mat;
}
const pxGrassTex = makeGrassTopTexture();
const pxSandTex = makeSandTopTexture();
const pxBrickTex = makeStoneBrickTexture();
const pxSideTex = makeSideTexture();

// InstancedMesh 批次地塊渲染：全場所有地板合併為 3 個 draw call（原本每塊 13 個 Mesh）
const tileTopMatInst = addFaceVaryings(applyTopAndSideShader(new THREE.MeshLambertMaterial({ map: pxGrassTex }), { sideMap: pxSideTex, fringe: true }), 'pxTopGrassSide'); tileTopMatInst.userData.shared = true;
const tileSideMatInst = addFaceVaryings(applySideFringeShader(new THREE.MeshLambertMaterial({ map: pxSideTex })), 'pxSideFringe'); tileSideMatInst.userData.shared = true;
const tilePathTopMatInst = addFaceVaryings(applyTopAndSideShader(new THREE.MeshLambertMaterial({ map: pxBrickTex }), { sideMap: pxBrickTex, brickSide: true }), 'pxTopBrickSide'); tilePathTopMatInst.userData.shared = true;
const tilePathSideMatInst = new THREE.MeshLambertMaterial({ map: pxBrickTex }); tilePathSideMatInst.userData.shared = true;
const tileExpTopMatInst = addFaceVaryings(applyTopAndSideShader(new THREE.MeshLambertMaterial({ map: pxSandTex }), { sideMap: pxSideTex, dirtFromInstance: true }), 'pxTopExpSide'); tileExpTopMatInst.userData.shared = true;
const tilePlainMatInst = new THREE.MeshLambertMaterial(); tilePlainMatInst.userData.shared = true;
const tileDirtSideMatInst = new THREE.MeshLambertMaterial({ map: pxSideTex }); tileDirtSideMatInst.userData.shared = true;
tileDirtSideMatInst.onBeforeCompile = (shader) => { shader.fragmentShader = shader.fragmentShader.replace('#include <map_fragment>', '#ifdef USE_MAP\n diffuseColor.rgb *= vec3(texture2D(map, vMapUv).r);\n#endif'); };
tileDirtSideMatInst.customProgramCacheKey = () => 'pxDirtR';
const tileTrimMatInst = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.38, depthWrite: false }); tileTrimMatInst.userData.shared = true;

function rebuildTileInstanced() {
  if (!_tileBatchDirty) return;
  _tileBatchDirty = false;
  for (const c of [...tileInstGroup.children]) { tileInstGroup.remove(c); if (c.dispose) c.dispose(); }
  const visibleTiles = [];
  for (const [k, t] of tileMeshes.entries()) if (!freePathHidden.has(k) && !islandRiseHidden.has(k)) visibleTiles.push(t);
  const count = visibleTiles.length;
  if (!count) return;
  const offs = TILE_SIZE === 2 ? [-0.5, 0.5] : [-1, 0, 1];
  const subN = offs.length * offs.length;
  // 20261223ac 依地塊種類分批：草地／擴建地／石磚怪道各自使用對應像素貼圖
  const mkInst = (geo, mat, n) => { const im = new THREE.InstancedMesh(geo, mat, Math.max(1, n)); im.count = 0; im.receiveShadow = true; im.castShadow = false; im.frustumCulled = false; return im; };
  const tops = { grass: mkInst(boxGeo, tileTopMatInst, count * subN), exp: mkInst(boxGeo, tileExpTopMatInst, count * subN), path: mkInst(boxGeo, tilePathTopMatInst, count * subN), plain: mkInst(boxGeo, tilePlainMatInst, count * subN) };
  const sides = { grass: mkInst(boxGeo, tileSideMatInst, count * subN), dirt: mkInst(boxGeo, tileDirtSideMatInst, count * subN), path: mkInst(boxGeo, tilePathSideMatInst, count * subN) };
  const trimInst = new THREE.InstancedMesh(trimGeo, tileTrimMatInst, count * 4);
  trimInst.receiveShadow = false; trimInst.castShadow = false;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1), col = new THREE.Color();
  let ti = 0;
  const BD = biomeDef();
  sideGrassUniform.value.setHex(BD.islandTop[0]);
  sideDirtUniform.value.setHex(BD.islandSide);
  const put = (im, x, y, z, c) => { p.set(x, y, z); m4.compose(p, q, s); const i = im.count++; im.setMatrixAt(i, m4); im.setColorAt(i, c); };
  for (const t of visibleTiles) {
    const c = tileToWorld(t.gx, t.gz);
    const topKey = t.kind === 'monster' ? 'plain' : t.kind === 'freepath' ? 'path' : t.kind === 'expansion' ? 'exp' : 'grass';
    const sideKey = t.kind === 'island' ? 'grass' : t.kind === 'freepath' ? 'path' : 'dirt';
    for (let ix = 0; ix < offs.length; ix++) for (let iz = 0; iz < offs.length; iz++) {
      const x = c.x + offs[ix], z = c.z + offs[iz];
      if (t.kind === 'monster') col.setHex((ix + iz) % 2 === 0 ? 0x3a3340 : 0x2a2430);
      else if (t.kind === 'freepath') col.setHex((ix + iz) % 2 === 0 ? 0xb4bcc6 : 0xa3adba);
      else if (t.kind === 'expansion') col.setHex((ix + iz) % 2 === 0 ? BD.expTop[0] : BD.expTop[1]);
      else col.setHex(BD.islandTop[0]).offsetHSL(0, 0, ((Math.round(x * 2) * 7 + Math.round(z * 2) * 13) % 5) * 0.012 - 0.024);
      s.set(1, 1, 1);
      put(tops[topKey], x, FLOOR_Y - 0.5, z, col);
      col.setHex(t.kind === 'monster' ? 0x1d1822 : t.kind === 'freepath' ? 0x7b8594 : t.kind === 'expansion' ? BD.expSide : BD.islandSide);
      put(sides[sideKey], x, FLOOR_Y - 1.5, z, col);
    }
    col.setHex(t.kind === 'monster' ? 0x120e16 : t.kind === 'freepath' ? 0x475569 : t.kind === 'expansion' ? BD.expSide : BD.trim);
    for (const [ox, oz, w, d] of [[0, H_TILE, TILE_SIZE, 0.07], [0, -H_TILE, TILE_SIZE, 0.07], [H_TILE, 0, 0.07, TILE_SIZE], [-H_TILE, 0, 0.07, TILE_SIZE]]) {
      p.set(c.x + ox, FLOOR_Y + 0.004, c.z + oz); s.set(w, 1, d); m4.compose(p, q, s);
      trimInst.setMatrixAt(ti, m4); trimInst.setColorAt(ti, col);
      ti++;
    }
  }
  for (const im of [...Object.values(tops), ...Object.values(sides), trimInst]) {
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
    if (im.count > 0) tileInstGroup.add(im); else im.dispose();
  }
}

function makeTileMesh(gx, gz, kind) {
  const rec = { gx, gz, kind };
  tileMeshes.set(tkey(gx, gz), rec);
  markTilesDirty();
  return rec;
}

let freePathTiles = new Set();
let freePathOrder = [];
let freePathHidden = new Set();
let islandRiseHidden = new Set();


let activeIslandLayout = null;
const islandLayoutPropGroup = new THREE.Group();
scene.add(islandLayoutPropGroup);
function clearIslandLayoutProps() {
  while (islandLayoutPropGroup.children.length) {
    const ch = islandLayoutPropGroup.children.pop();
    islandLayoutPropGroup.remove(ch);
    disposeObject3D(ch);
  }
}
function buildIslandLayoutProps(layout) {
  clearIslandLayoutProps();
  if (!layout || !Array.isArray(layout.landmarks) || !layout.landmarks.length) return;
  const addB = (parent, w, h, d, hex, x, y, z, em = 0) => {
    const mat = em ? new THREE.MeshLambertMaterial({ color: hex, emissive: em, emissiveIntensity: 0.45 }) : lambert(hex);
    const m = new THREE.Mesh(boxGeo, mat);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    m.castShadow = true; m.receiveShadow = true;
    parent.add(m);
  };
  for (const lm of layout.landmarks) {
    if (!lm || !Number.isInteger(lm.gx) || !Number.isInteger(lm.gz)) continue;
    const c = tileToWorld(lm.gx, lm.gz);
    const g = new THREE.Group();
    // 偏移到地塊角落，既展現海島地景又不擋玩家走位與視覺
    const ox = ((lm.variant || 0) % 2 === 0 ? 0.52 : -0.52);
    const oz = ((lm.variant || 0) < 2 ? 0.52 : -0.52);
    g.position.set(c.x + ox, FLOOR_Y, c.z + oz);
    const k = lm.kind || 'magma_rock';
    if (k === 'volcano_vent' || k === 'basalt_spire' || k === 'magma_rock') {
      addB(g, 0.72, 0.55, 0.72, 0x2b1d20, 0, 0.28, 0);
      addB(g, 0.48, 0.65, 0.48, 0x3f292e, 0, 0.72, 0);
      if (k === 'volcano_vent') addB(g, 0.30, 0.16, 0.30, 0xf97316, 0, 1.08, 0, 0xea580c);
      else if (k === 'basalt_spire') addB(g, 0.28, 0.9, 0.28, 0x573b42, 0.1, 1.3, 0);
    } else if (k === 'giant_mushroom' || k === 'moss_tree' || k === 'spore_bulb') {
      addB(g, 0.24, 0.78, 0.24, 0xd6d3d1, 0, 0.39, 0);
      addB(g, 0.88, 0.30, 0.88, k === 'moss_tree' ? 0x16a34a : 0x22c55e, 0, 0.86, 0, 0x14532d);
      addB(g, 0.54, 0.20, 0.54, 0x86efac, 0, 1.08, 0, 0x22c55e);
    } else if (k === 'dragon_pillar' || k === 'ruin_arch' || k === 'gold_brazier') {
      addB(g, 0.68, 0.28, 0.68, 0x57452e, 0, 0.14, 0);
      addB(g, 0.44, 1.15, 0.44, 0x786142, 0, 0.82, 0);
      addB(g, 0.56, 0.22, 0.56, 0xf59e0b, 0, 1.48, 0, 0xb45309);
    } else if (k === 'crystal_spire' || k === 'obelisk' || k === 'float_prism') {
      addB(g, 0.52, 0.28, 0.52, 0x1e293b, 0, 0.14, 0);
      addB(g, 0.34, 1.10, 0.34, 0x38bdf8, 0, 0.86, 0, 0x0284c7);
      addB(g, 0.20, 0.36, 0.20, 0xe0f2fe, 0, 1.54, 0, 0x38bdf8);
    } else {
      addB(g, 0.22, 0.72, 0.22, 0x92400e, 0, 0.36, 0);
      addB(g, 0.86, 0.34, 0.86, 0xe0f2fe, 0, 0.88, 0);
      addB(g, 0.58, 0.32, 0.58, 0xf8fafc, 0, 1.18, 0);
    }
    islandLayoutPropGroup.add(g);
  }
}

function buildInitialTiles() {
  for (const k of playerTiles) { const [gx, gz] = k.split(',').map(Number); if (!tileMeshes.has(k)) makeTileMesh(gx, gz, freePathTiles.has(k) ? 'freepath' : 'island'); }
  for (const k of monsterTiles) { const [gx, gz] = k.split(',').map(Number); if (!tileMeshes.has(k)) makeTileMesh(gx, gz, 'monster'); }
  rebuildTileInstanced();
}
function addExpansionTile(gx, gz, animate = true) {
  const k = tkey(gx, gz);
  playerTiles.add(k);
  const kind = freePathTiles.has(k) ? 'freepath' : 'expansion';
  if (tileMeshes.has(k)) { const rec = tileMeshes.get(k); if (rec && rec.kind !== kind) rec.kind = kind; markTilesDirty(); return; }
  makeTileMesh(gx, gz, kind);
  const c = tileToWorld(gx, gz);
  if (animate) burst(c.x, FLOOR_Y + 0.3, c.z, kind === 'freepath' ? 0xcbd5e1 : 0xd2a866, 8, 3.5);
}
function clearExpansionTiles() {
  const init = createInitialTiles();
  for (const k of [...tileMeshes.keys()]) {
    if (!init.playerTiles.has(k) && !init.monsterTiles.has(k)) tileMeshes.delete(k);
  }
  playerTiles = init.playerTiles; monsterTiles = init.monsterTiles;
  markTilesDirty();
}
function addVoxels(list, material) {
  const mesh = new THREE.InstancedMesh(boxGeo, material, list.length);
  const m = new THREE.Matrix4(), s = new THREE.Vector3(), q = new THREE.Quaternion(), p = new THREE.Vector3();
  list.forEach((b, i) => {
    p.set(b.x, b.y, b.z); s.set(b.s ?? 1, b.s ?? 1, b.s ?? 1);
    m.compose(p, q, s); mesh.setMatrixAt(i, m);
  });
  mesh.castShadow = true; mesh.receiveShadow = true;
  scene.add(mesh);
}

function buildDecor() {
  const trunks = [], leaves = [], rocks = [];
  for (const t of getTrees(seed)) {
    for (let i = 0; i < t.trunk; i++) trunks.push({ x: t.x, y: t.y + i + 0.5, z: t.z });
    const top = t.y + t.trunk;
    for (let dx = -2; dx <= 2; dx++) for (let dz = -2; dz <= 2; dz++) for (let dy = 0; dy < 3; dy++) {
      if (Math.abs(dx) + Math.abs(dz) + dy > 3) continue;
      leaves.push({ x: t.x + dx, y: top + dy + 0.5, z: t.z + dz });
    }
    leaves.push({ x: t.x, y: top + 3.5, z: t.z });
  }
  for (const r of getRocks(seed)) {
    for (let i = 0; i < r.size; i++) rocks.push({ x: r.x + (i === 2 ? 0.6 : 0), y: r.y + 0.35 + (i === 1 ? 0.5 : 0), z: r.z, s: 0.9 - i * 0.15 });
    if (r.size > 1) rocks.push({ x: r.x + 0.7, y: r.y + 0.3, z: r.z + 0.3, s: 0.6 });
  }
  addVoxels(trunks, lambert(COL.trunk));
  addVoxels(leaves, lambert(COL.leaf));
  addVoxels(rocks, lambert(0x8d8f96));
}

// ---------- 地區主題地面裝飾（InstancedMesh，純視覺無碰撞，隨地區切換重建）----------
const decorGroup = new THREE.Group();
scene.add(decorGroup);
const biomeLandmarkGroup = new THREE.Group();
scene.add(biomeLandmarkGroup);

function clearGroupMeshes(grp) {
  for (const c of [...grp.children]) {
    grp.remove(c);
    if (c.material && !c.material.userData?.shared) {
      if (Array.isArray(c.material)) c.material.forEach((mm) => mm.dispose && mm.dispose());
      else if (c.material.dispose) c.material.dispose();
    }
    if (c.geometry && c.geometry !== boxGeo && c.geometry.dispose) c.geometry.dispose();
  }
}

function buildFlowers(biome = currentBiome) {
  clearGroupMeshes(decorGroup);
  const deco = getDecorations(seed);
  const normalParts = [], glowParts = [];
  for (const d of deco) {
    const s = d.s;
    if (biome === 'hell') {
      // 🔥 地獄：焦黑玄武岩、炙熱餘燼、熔岩裂縫（完全不放綠草與花朵）
      if (d.type === 'tuft') {
        normalParts.push({ x: d.x, y: d.y + 0.14 * s, z: d.z, sx: 0.34 * s, sy: 0.28 * s, sz: 0.30 * s, c: 0x261f23 });
        normalParts.push({ x: d.x + 0.16, y: d.y + 0.09 * s, z: d.z - 0.12, sx: 0.22 * s, sy: 0.18 * s, sz: 0.22 * s, c: 0x3b292c });
        glowParts.push({ x: d.x - 0.08, y: d.y + 0.06, z: d.z + 0.1, sx: 0.12 * s, sy: 0.06, sz: 0.12 * s, c: 0xff5722 });
      } else {
        // 熔岩裂縫＋焦岩邊框＋餘燼
        normalParts.push({ x: d.x, y: d.y + 0.04, z: d.z, sx: 0.52 * s, sy: 0.08, sz: 0.28 * s, c: 0x1c1417 });
        glowParts.push({ x: d.x, y: d.y + 0.065, z: d.z, sx: 0.38 * s, sy: 0.05, sz: 0.12 * s, c: 0xff6d00 });
        glowParts.push({ x: d.x + 0.05, y: d.y + 0.14 * s, z: d.z, sx: 0.10 * s, sy: 0.18 * s, sz: 0.10 * s, c: 0xffab00 });
      }
    } else if (biome === 'tundra') {
      // ❄️ 冰原：雪堆、覆霜枯枝、冰晶簇（完全不放綠草與彩色花朵）
      if (d.type === 'tuft') {
        normalParts.push({ x: d.x, y: d.y + 0.09 * s, z: d.z, sx: 0.44 * s, sy: 0.18 * s, sz: 0.40 * s, c: 0xe6f3fc });
        normalParts.push({ x: d.x + 0.14, y: d.y + 0.06 * s, z: d.z + 0.1, sx: 0.26 * s, sy: 0.12 * s, sz: 0.26 * s, c: 0xcbe4f6 });
        normalParts.push({ x: d.x - 0.06, y: d.y + 0.20 * s, z: d.z, sx: 0.07, sy: 0.26 * s, sz: 0.07, c: 0x8fb8d6 });
      } else {
        // 冰晶簇
        glowParts.push({ x: d.x, y: d.y + 0.28 * s, z: d.z, sx: 0.16 * s, sy: 0.56 * s, sz: 0.16 * s, c: 0x7dd3fc });
        glowParts.push({ x: d.x + 0.14, y: d.y + 0.18 * s, z: d.z + 0.08, sx: 0.12 * s, sy: 0.36 * s, sz: 0.12 * s, c: 0x38bdf8 });
        normalParts.push({ x: d.x - 0.11, y: d.y + 0.13 * s, z: d.z - 0.07, sx: 0.13 * s, sy: 0.26 * s, sz: 0.13 * s, c: 0xe0f2fe });
      }
    } else if (biome === 'sky_islands') {
      if (d.type === 'tuft') {
        normalParts.push({ x: d.x, y: d.y + 0.08 * s, z: d.z, sx: 0.38 * s, sy: 0.14 * s, sz: 0.38 * s, c: 0xe0f2fe });
        normalParts.push({ x: d.x, y: d.y + 0.18 * s, z: d.z, sx: 0.10, sy: 0.24 * s, sz: 0.10, c: 0x67e8f9 });
      } else {
        glowParts.push({ x: d.x, y: d.y + 0.24 * s, z: d.z, sx: 0.18 * s, sy: 0.44 * s, sz: 0.18 * s, c: 0xfde047 });
        normalParts.push({ x: d.x, y: d.y + 0.06, z: d.z, sx: 0.32 * s, sy: 0.12, sz: 0.32 * s, c: 0xf8fafc });
      }
    } else if (biome === 'boss_rush' || biome === 'endless') {
      if (d.type === 'tuft') {
        normalParts.push({ x: d.x, y: d.y + 0.12 * s, z: d.z, sx: 0.30 * s, sy: 0.24 * s, sz: 0.30 * s, c: 0x2e1f47 });
      } else {
        glowParts.push({ x: d.x, y: d.y + 0.26 * s, z: d.z, sx: 0.15 * s, sy: 0.50 * s, sz: 0.15 * s, c: biome === 'boss_rush' ? 0xf43f5e : 0xa855f7 });
      }
    } else {
      // 🌿 平原 / 主城：翠綠草叢與繽紛花朵
      if (d.type === 'tuft') {
        for (let i = 0; i < 3; i++) {
          const a = d.rot + i * 2.1;
          normalParts.push({ x: d.x + Math.cos(a) * 0.12, y: d.y + 0.16 * s, z: d.z + Math.sin(a) * 0.12, sx: 0.08, sy: 0.32 * s, sz: 0.08, c: i === 1 ? 0x5cc24a : 0x4aa838 });
        }
      } else {
        normalParts.push({ x: d.x, y: d.y + 0.18 * s, z: d.z, sx: 0.06, sy: 0.36 * s, sz: 0.06, c: 0x3f9a3a });
        normalParts.push({ x: d.x, y: d.y + 0.4 * s, z: d.z, sx: 0.26 * s, sy: 0.14, sz: 0.26 * s, c: d.color });
        normalParts.push({ x: d.x, y: d.y + 0.44 * s, z: d.z, sx: 0.1, sy: 0.08, sz: 0.1, c: 0xfff59d });
      }
    }
  }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
  const emitInst = (list, emissiveHex) => {
    if (!list.length) return;
    const mat = emissiveHex
      ? new THREE.MeshLambertMaterial({ emissive: emissiveHex, emissiveIntensity: 0.45 })
      : new THREE.MeshLambertMaterial();
    const mesh = new THREE.InstancedMesh(boxGeo, mat, list.length);
    list.forEach((b, i) => {
      pos.set(b.x, b.y, b.z); sc.set(b.sx, b.sy, b.sz);
      m.compose(pos, q, sc); mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, col.setHex(b.c));
    });
    mesh.receiveShadow = true;
    decorGroup.add(mesh);
  };
  emitInst(normalParts, 0);
  emitInst(glowParts, biome === 'hell' ? 0xb71c1c : biome === 'tundra' ? 0x0284c7 : 0x6d28d9);
}

// ---------- 實體戰術障礙柱子（由伺服器權威生成，1×1 與 2×2 混合，不隱藏、實體阻擋）----------
const solidPillarGroup = new THREE.Group();
scene.add(solidPillarGroup);
let solidPillars = [];
let pillarTileSetLocal = new Set();
let currentLandmarkSeed = 0;

function mulberry32(seedVal) {
  let t = (seedVal >>> 0) || 0x6d2b79f5;
  return () => {
    t = (t + 0x6d2b79f5) | 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function pillarPaletteForBiome(biome) {
  if (biome === 'hell') return { base: 0x1c1417, shaft: 0x2b1b21, trim: 0x451a1f, glow: 0xff5722, emissive: 0xd84315 };
  if (biome === 'tundra') return { base: 0x3b5b75, shaft: 0x7ab4d8, trim: 0xdbeafe, glow: 0x38bdf8, emissive: 0x0284c7 };
  if (biome === 'plains') return { base: 0x4b5563, shaft: 0x64748b, trim: 0x4d7c0f, glow: 0x4ade80, emissive: 0x15803d };
  if (biome === 'sky' || biome === 'sky_islands') return { base: 0x94a3b8, shaft: 0xe2e8f0, trim: 0xf59e0b, glow: 0x38bdf8, emissive: 0x0284c7 };
  if (biome === 'boss_rush') return { base: 0x1e131a, shaft: 0x38192a, trim: 0x7f1d1d, glow: 0xf43f5e, emissive: 0xbe123c };
  if (biome === 'canyon') return { base: 0x5c2d16, shaft: 0x92400e, trim: 0xd97706, glow: 0xfbbf24, emissive: 0xb45309 };
  if (biome === 'lava_rift') return { base: 0x1c1417, shaft: 0x2c1b20, trim: 0x7f1d1d, glow: 0xdc2626, emissive: 0x991b1b };
  if (biome === 'spore_jungle') return { base: 0x143326, shaft: 0x1f4d36, trim: 0x3f6212, glow: 0x4ade80, emissive: 0x166534 };
  if (biome === 'dragon_altar') return { base: 0x291d12, shaft: 0x452d17, trim: 0xb45309, glow: 0xf59e0b, emissive: 0x92400e };
  if (biome === 'gravity_crystal') return { base: 0x0f172a, shaft: 0x1e293b, trim: 0x0369a1, glow: 0x38bdf8, emissive: 0x0284c7 };
  if (biome === 'cloud_islands') return { base: 0x94a3b8, shaft: 0xe2e8f0, trim: 0xd97706, glow: 0xa78bfa, emissive: 0x6d28d9 };
  // endless / default
  return { base: 0x1e1b4b, shaft: 0x312e81, trim: 0x4f46e5, glow: 0xc084fc, emissive: 0x7c3aed };
}

function buildSolidPillars(pillars = solidPillars, biome = currentBiome) {
  // 20261224i 舊版 clearGroupMeshes 只釋放直接子節點，岩柱群組內的幾何會殘留 → 改為整棵釋放
  for (const c of [...solidPillarGroup.children]) { solidPillarGroup.remove(c); if (c.userData && c.userData.pillarV2) releaseNature(c); else disposeObject3D(c); }
  if (!Array.isArray(pillars) || !pillars.length || biome === 'hub') return;
  // 20261224i 海面實心岩柱改用純體素 V2（第 2 批）；任何一根建立失敗就整批退回舊版外觀
  try {
    const v2 = [];
    let vi = 0;
    for (const p of pillars) {
      const b = pillarBounds(p);
      const g = SceneNat.buildSolidPillarV2(sceneBiomeKey(biome), vi++, { size: p.size === 2 ? 2 : 1, height: b.height });
      if (!g) throw new Error('pillar v2 empty');
      g.position.set(b.cx, 0, b.cz);
      g.userData.pillarV2 = true;
      v2.push(g);
    }
    for (const g of v2) solidPillarGroup.add(g);
    return;
  } catch (e) {
    console.warn('[scene] 體素岩柱 V2 建立失敗，改用舊版岩柱', e);
    for (const c of [...solidPillarGroup.children]) { solidPillarGroup.remove(c); releaseNature(c); }
  }
  const pal = pillarPaletteForBiome(biome);
  const baseMat = new THREE.MeshLambertMaterial({ color: pal.base });
  const shaftMat = new THREE.MeshLambertMaterial({ color: pal.shaft });
  const trimMat = new THREE.MeshLambertMaterial({ color: pal.trim });
  const glowMat = new THREE.MeshLambertMaterial({ color: pal.glow, emissive: pal.emissive, emissiveIntensity: 0.75 });

  const addPart = (parent, w, h, d, mat, x, y, z, ry = 0) => {
    const m = new THREE.Mesh(boxGeo, mat);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    if (ry) m.rotation.y = ry;
    m.castShadow = true; m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  for (const p of pillars) {
    const b = pillarBounds(p);
    const w = b.width;
    const h = b.height;
    const grp = new THREE.Group();
    grp.position.set(b.cx, 0, b.cz);

    // 1. 水下至地面基座（完整填滿 1×1 或 2×2 佔地格，清楚標示禁止建造範圍）
    addPart(grp, w - 0.08, FLOOR_Y + 1.8, w - 0.08, baseMat, 0, (FLOOR_Y - 1.8) * 0.5 + 0.1, 0);
    // 2. 地面階梯底座環
    addPart(grp, w - 0.12, 0.55, w - 0.12, trimMat, 0, FLOOR_Y + 0.28, 0);
    // 3. 高大主柱體（高於飛行怪高度 FLYING_MOB_Y，視覺上明顯遮擋塔視線與飛行路線）
    const shaftW = p.size === 2 ? w * 0.84 : w * 0.78;
    const shaftH = Math.max(1.2, h - 0.85);
    addPart(grp, shaftW, shaftH, shaftW, shaftMat, 0, FLOOR_Y + 0.55 + shaftH * 0.5, 0);
    // 4. 2×2 石柱加裝四角強化扶壁，讓 2×2 與 1×1 結構差異一目了然
    if (p.size === 2) {
      const off = w * 0.42;
      const buttressH = Math.max(0.9, shaftH * 0.78);
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        addPart(grp, 0.52, buttressH, 0.52, baseMat, sx * off, FLOOR_Y + 0.55 + buttressH * 0.5, sz * off);
      }
    }
    // 5. 柱身中段能量光環帶
    const bandY = FLOOR_Y + 0.55 + shaftH * 0.55;
    addPart(grp, shaftW + 0.14, 0.34, shaftW + 0.14, glowMat, 0, bandY, 0);
    // 6. 柱頂石冠與低矮發光晶石
    const capY = FLOOR_Y + h;
    addPart(grp, w * 0.92, 0.42, w * 0.92, trimMat, 0, capY - 0.16, 0);
    const crySize = p.size === 2 ? 0.65 : 0.45;
    addPart(grp, crySize, crySize * 1.15, crySize, glowMat, 0, capY + crySize * 0.65, 0, Math.PI / 4);

    solidPillarGroup.add(grp);
  }
}

function syncSolidPillars(pillars) {
  solidPillars = Array.isArray(pillars) ? pillars : [];
  pillarTileSetLocal = pillarTileSet(solidPillars);
  _pathDirty = true;
  buildSolidPillars(solidPillars, currentBiome);
}

// ---------- 地區專屬場景布置與水晶底座風格（純遠景／核心底座裝飾，完全位於可建造區外圍）----------
const voxelMountainProps = []; // 20261224i 外圍純體素山地（每幀驅動粒子）
function buildBiomeLandmarks(biome = currentBiome, lSeed = (typeof hub !== 'undefined' && hub.landmarkSeed) || 0) {
  for (const c of [...biomeLandmarkGroup.children]) { biomeLandmarkGroup.remove(c); if (c.userData && c.userData.mountainV2) releaseNature(c); else disposeObject3D(c); }
  voxelMountainProps.length = 0;
  const effectiveSeed = (lSeed >>> 0) || ((Math.random() * 0xffffffff) >>> 0) || 1;
  currentLandmarkSeed = (lSeed >>> 0);
  // 同步調整核心水晶底座配色（不同地區底座材質不同）
  const isSky = biome === 'sky' || biome === 'sky_islands';
  if (corePedestalBlocks.length) {
    const stoneCol = biome === 'hell' ? 0x2d1f24 : biome === 'tundra' ? 0x8bb6d4 : isSky ? 0xdbeafe : biome === 'endless' ? 0x312e59 : 0x8d8f96;
    const centerCol = biome === 'hell' ? 0xb91c1c : biome === 'tundra' ? 0x38bdf8 : isSky ? 0xf59e0b : biome === 'endless' ? 0x7c3aed : 0x5c6bc0;
    for (const blk of corePedestalBlocks) {
      blk.mesh.material.color.setHex(blk.center ? centerCol : stoneCol);
    }
  }
  // 主城安全島固定用平原配色，不沿用上一關的生態色
  if (coreSanctuary) { try { SceneLM.setCoreBiome(coreSanctuary, biome === 'hub' ? 'plains' : sceneBiomeKey(biome)); } catch (e) { /* ignore */ } }
  if (biome === 'hub') { biomeLandmarkGroup.visible = false; return; }
  biomeLandmarkGroup.visible = true;

  const addBox = (w, h, d, color, x, y, z, emissive = 0, ry = 0) => {
    const mat = emissive
      ? new THREE.MeshLambertMaterial({ color, emissive, emissiveIntensity: 0.65 })
      : new THREE.MeshLambertMaterial({ color });
    const mesh = new THREE.Mesh(boxGeo, mat);
    mesh.scale.set(w, h, d);
    mesh.position.set(x, y, z);
    if (ry) mesh.rotation.y = ry;
    mesh.castShadow = true; mesh.receiveShadow = true;
    biomeLandmarkGroup.add(mesh);
    return mesh;
  };
  const rng = mulberry32(effectiveSeed ^ 0x9e3779b9);

  // 遠景地標一律放在可建造區（±36）外圍的遠海環帶（半徑 46..58），不與實體戰術柱子混淆
  const pickHorizonSpots = (count) => {
    const pts = [];
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.45;
      const rad = 46 + rng() * 12;
      pts.push({ x: Math.cos(ang) * rad, z: Math.sin(ang) * rad });
    }
    return pts;
  };

  // 五大種族生態主題純方塊地景裝飾（位於遠景海面與外圍，不阻擋路徑與架塔，色調柔和不刺眼）
  if (RACIAL_BIOMES[biome]) {
    const rSpots = pickHorizonSpots(8);
    for (let idx = 0; idx < rSpots.length; idx++) {
      const { x, z } = rSpots[idx];
      const h = 4.2 + (idx % 3) * 1.8;
      if (biome === 'lava_rift') {
        addBox(3.4, 1.8, 3.4, 0x24181c, x, FLOOR_Y - 1.1, z);
        addBox(1.8, h, 1.8, 0x1c1417, x, FLOOR_Y + h / 2 - 0.3, z);
        addBox(2.0, 0.45, 2.0, 0x991b1b, x, FLOOR_Y + h * 0.45, z, 0x7f1d1d);
      } else if (biome === 'spore_jungle') {
        addBox(3.8, 1.6, 3.8, 0x1b3828, x, FLOOR_Y - 1.0, z);
        addBox(0.95, h * 0.72, 0.95, 0xd6d3d1, x, FLOOR_Y + h * 0.36 - 0.3, z);
        addBox(3.2, 1.05, 3.2, idx % 2 ? 0x15803d : 0x3f6212, x, FLOOR_Y + h * 0.72, z, 0x166534);
        addBox(1.8, 0.65, 1.8, 0x4ade80, x, FLOOR_Y + h * 0.72 + 0.75, z, 0x22c55e);
      } else if (biome === 'dragon_altar') {
        addBox(4.0, 1.6, 4.0, 0x3b2c1a, x, FLOOR_Y - 1.0, z);
        addBox(1.1, h, 1.1, 0x452d17, x - 1.3, FLOOR_Y + h / 2 - 0.3, z);
        addBox(1.1, h, 1.1, 0x452d17, x + 1.3, FLOOR_Y + h / 2 - 0.3, z);
        addBox(3.9, 0.95, 1.25, 0xb45309, x, FLOOR_Y + h - 0.1, z, 0x92400e);
      } else if (biome === 'gravity_crystal') {
        addBox(3.2, 1.2, 3.2, 0x1e293b, x, FLOOR_Y - 1.1, z);
        addBox(1.35, h * 0.85, 1.35, 0x0369a1, x, FLOOR_Y + h * 0.65 + (idx % 2) * 1.1, z, 0x0284c7);
        addBox(0.75, 0.75, 0.75, 0x7dd3fc, x, FLOOR_Y + h * 1.15 + (idx % 2) * 1.1, z, 0x0284c7);
      } else if (biome === 'cloud_islands') {
        addBox(4.8, 1.2, 3.6, 0xe2e8f0, x, FLOOR_Y + 0.2 + (idx % 3) * 0.9, z);
        addBox(3.2, 0.9, 2.4, 0xf8fafc, x + 0.6, FLOOR_Y + 1.0 + (idx % 3) * 0.9, z);
        addBox(1.1, h * 0.75, 1.1, 0xcbd5e1, x - 0.5, FLOOR_Y + h * 0.45 + 0.6, z);
        addBox(1.4, 0.4, 1.4, 0xd97706, x - 0.5, FLOOR_Y + h * 0.82 + 0.6, z);
      }
    }
  }
  // 20261224i 外圍遠景改為各生態純體素山地地標（第 2 批），放在原本遠海環帶；失敗時保留舊版遠景方塊
  let voxelMountainsOk = false;
  try {
    const mb = sceneBiomeKey(biome);
    const spots = pickHorizonSpots(biome === 'plains' ? 6 : 7);
    const built = [];
    spots.forEach((sp, i) => {
      const m = SceneNat.buildBiomeMountain(mb, i % 3, 0.95 + rng() * 0.45);
      if (!m) throw new Error('mountain empty');
      m.position.set(sp.x, 0.6, sp.z);
      m.rotation.y = rng() * Math.PI * 2;
      m.userData.mountainV2 = true;
      built.push(m);
    });
    for (const m of built) { biomeLandmarkGroup.add(m); voxelMountainProps.push(m); }
    voxelMountainsOk = built.length > 0;
  } catch (e) {
    console.warn('[scene] 體素山地建立失敗，改用舊版遠景', e);
    for (const m of voxelMountainProps) { biomeLandmarkGroup.remove(m); releaseNature(m); }
    voxelMountainProps.length = 0;
    voxelMountainsOk = false;
  }

  if (biome === 'tundra') {
    if (!coreSanctuary) {
      for (const [ox, oz] of [[-1.35, -1.35], [1.35, -1.35], [-1.35, 1.35], [1.35, 1.35]]) {
        addBox(0.38, 2.3, 0.38, 0x7dd3fc, CORE_POS.x + ox, CORE_POS.y + 1.15, CORE_POS.z + oz, 0x0284c7, Math.PI / 4);
      }
    }
    if (!monsterCrystalViews.get(0) || !monsterCrystalViews.get(0).altar) {
      for (const [ox, oz] of [[-2.1, -1.8], [-2.1, 1.8], [2.1, -1.8], [2.1, 1.8]]) {
        addBox(0.65, 3.2, 0.65, 0x93c5fd, CRYSTAL_POS.x + ox, CRYSTAL_POS.y + 1.6, CRYSTAL_POS.z + oz, 0x0369a1);
        addBox(0.4, 1.4, 0.4, 0xe0f2fe, CRYSTAL_POS.x + ox, CRYSTAL_POS.y + 3.8, CRYSTAL_POS.z + oz, 0x38bdf8);
      }
    }
    if (!voxelMountainsOk) {
      for (const { x, z } of pickHorizonSpots(8)) {
        const w = 5.0 + rng() * 2.2, h = 5.0 + rng() * 3.5;
        addBox(w, 1.8, w * 0.9, 0xdbeafe, x, FLOOR_Y - 1.3, z);
        addBox(w * 0.55, h, w * 0.55, 0xbae6fd, x, FLOOR_Y - 0.5 + h / 2, z, 0x0284c7, 0.35);
      }
    }
  } else if (biome === 'hell') {
    if (!coreSanctuary) {
      for (const [ox, oz] of [[-1.35, -1.35], [1.35, -1.35], [-1.35, 1.35], [1.35, 1.35]]) {
        addBox(0.5, 1.9, 0.5, 0x1c1417, CORE_POS.x + ox, CORE_POS.y + 0.95, CORE_POS.z + oz);
        addBox(0.36, 0.45, 0.36, 0xff5722, CORE_POS.x + ox, CORE_POS.y + 2.1, CORE_POS.z + oz, 0xd84315);
      }
    }
    if (!monsterCrystalViews.get(0) || !monsterCrystalViews.get(0).altar) {
      const L = Math.hypot(CRYSTAL_POS.x, CRYSTAL_POS.z) || 1;
      const ux = CRYSTAL_POS.x / L, uz = CRYSTAL_POS.z / L, px = -uz, pz = ux;
      const gx0 = CRYSTAL_POS.x + ux * 2.6, gz0 = CRYSTAL_POS.z + uz * 2.6;
      const ry = Math.atan2(ux, uz) - Math.PI / 2; // 門框橫樑原本沿 Z 軸
      addBox(0.95, 6.0, 0.95, 0x1f1418, gx0 + px * -2.3, CRYSTAL_POS.y + 3.0, gz0 + pz * -2.3);
      addBox(0.95, 6.0, 0.95, 0x1f1418, gx0 + px * 2.3, CRYSTAL_POS.y + 3.0, gz0 + pz * 2.3);
      addBox(0.9, 0.9, 5.8, 0x2a181e, gx0, CRYSTAL_POS.y + 6.2, gz0, 0, ry);
      addBox(0.5, 0.5, 4.6, 0xff6d00, CRYSTAL_POS.x + ux * 2.5, CRYSTAL_POS.y + 6.2, CRYSTAL_POS.z + uz * 2.5, 0xe65100, ry);
    }
    if (!voxelMountainsOk) {
      for (const { x, z } of pickHorizonSpots(8)) {
        const w = 4.6 + rng() * 1.8, h = 6.5 + rng() * 3.5;
        addBox(w, 1.8, w, 0x1c1417, x, FLOOR_Y - 1.2, z);
        addBox(w * 0.52, h, w * 0.52, 0x291c20, x, FLOOR_Y - 0.5 + h / 2, z);
        addBox(w * 0.24, h * 0.28, w * 0.24, 0xff5722, x, FLOOR_Y - 0.5 + h + h * 0.1, z, 0xff3d00);
      }
    }
  } else if (biome === 'plains') {
    if (!coreSanctuary) {
      for (const [ox, oz] of [[-1.35, -1.35], [1.35, -1.35], [-1.35, 1.35], [1.35, 1.35]]) {
        addBox(0.28, 1.7, 0.28, 0x7c5434, CORE_POS.x + ox, CORE_POS.y + 0.85, CORE_POS.z + oz);
        addBox(0.42, 0.42, 0.42, 0xfef08a, CORE_POS.x + ox, CORE_POS.y + 1.85, CORE_POS.z + oz, 0xf59e0b);
      }
    }
    if (!voxelMountainsOk) {
      for (const { x, z } of pickHorizonSpots(6)) {
        addBox(4.4, 0.9, 4.4, 0x5cb85c, x, FLOOR_Y - 0.8, z);
        addBox(4.0, 1.1, 4.0, 0x8b6b4a, x, FLOOR_Y - 1.7, z);
        addBox(0.7, 3.0, 0.7, 0x6d4c33, x, FLOOR_Y + 1.1, z);
        addBox(2.8, 2.0, 2.8, 0x3f9a3a, x, FLOOR_Y + 3.0, z);
      }
    }
  }
}

// ---------- 核心水晶 & 多方向怪物水晶（最多 4 座）----------
let coreCrystal = null, coreRing = null, corePedestal = null;
let coreRoot = null; // 🔁 中央核心整組（重連重蓋前先移除並釋放）
let coreSanctuary = null; // 20261224i 純體素核心水晶聖殿
let coreShown = true; // 戰鬥關卡種植作物時隱藏核心
const corePedestalBlocks = [];
let monsterCrystal = null, monsterCrystalGroup = null, monsterLight = null, monsterRing = null;
const monsterCrystalViews = new Map(); // islandId -> { root, crystalGroup, ring, light, beacon, label, pos, id, connected }
let shatterTimer = 0;
function makeMonsterIslandLandmark(isl) {
  const M = isl.pos;
  const mg = new THREE.Group();
  // 20261224i 原版怪物水晶改為純體素暗影祭壇（第 1 批）；建立失敗時退回舊版黑曜底座＋緋紅水晶
  let altar = null;
  try { altar = SceneLM.buildMonsterAltar(); } catch (e) { console.warn('[scene] 暗影祭壇建立失敗，改用舊版怪物水晶', e); altar = null; }
  if (altar) altar.position.y = M.y;
  const obs = lambert(0x2a2430), obs2 = lambert(0x3d3346);
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    const b = new THREE.Mesh(boxGeo, Math.abs(dx) + Math.abs(dz) === 0 ? lambert(0x6a1b2a) : (Math.abs(dx) + Math.abs(dz) === 2 ? obs2 : obs));
    b.position.set(dx, M.y + 0.5, dz); b.castShadow = true; mg.add(b);
  }
  for (const [dx, dz] of [[-1.6, 0], [1.6, 0], [0, -1.6], [0, 1.6]]) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.6, 0.5), obs2); b.position.set(dx, M.y + 1.6, dz); b.castShadow = true; mg.add(b);
  }
  const cg = new THREE.Group();
  const crim = new THREE.MeshLambertMaterial({ color: 0xff1744, emissive: 0xb71c1c, emissiveIntensity: 0.9 });
  const crim2 = new THREE.MeshLambertMaterial({ color: 0xff5252, emissive: 0xd50000, emissiveIntensity: 0.9 });
  cg.add(new THREE.Mesh(new THREE.BoxGeometry(1.3, 2.4, 1.3), crim));
  const mt1 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.8, 0.8), crim2); mt1.position.y = 1.5; cg.add(mt1);
  const mt2 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.7, 0.8), crim2); mt2.position.y = -1.45; cg.add(mt2);
  const s1 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.1, 0.45), crim2); s1.position.set(0.95, -0.5, 0.3); s1.rotation.z = -0.35; cg.add(s1);
  const s2 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.0, 0.45), crim2); s2.position.set(-0.9, -0.55, -0.35); s2.rotation.z = 0.35; cg.add(s2);
  cg.rotation.y = Math.PI / 4;
  cg.position.y = M.y + 4.2;
  mg.add(cg);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.1, 6, 28), new THREE.MeshBasicMaterial({ color: 0xff8a80 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = M.y + 4.2;
  mg.add(ring);
  const light = new THREE.PointLight(0xff1744, 10, 22);
  light.position.y = M.y + 4.2;
  mg.add(light);
  // 新怪物島未連接時的沖天警示光柱（讓玩家從本島任何角度一眼看出方向）
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff5252, transparent: true, opacity: 0.38, depthWrite: false, depthTest: false });
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.15, 28, 12, 1, true), beaconMat);
  beacon.position.y = M.y + 15;
  beacon.visible = isl.id > 0;
  mg.add(beacon);
  // 方向提示膠囊標籤
  const label = makeCapsuleLabel(isl.label + '怪物島', isl.id > 0 ? '#ffd54f' : '#ff8a80');
  label.position.y = M.y + 7.4;
  label.scale.set(3.8, 1.15, 1);
  label.visible = isl.id > 0;
  mg.add(label);
  const legacyParts = [];
  if (altar) {
    for (const ch of mg.children) if (ch !== beacon && ch !== label) { ch.visible = false; legacyParts.push(ch); }
    mg.add(altar);
  }
  mg.position.set(M.x, 0, M.z);
  scene.add(mg);
  const view = { id: isl.id, root: mg, labelText: isl.label + '怪物島', crystalGroup: cg, ring, light, beacon, label, pos: M, connected: isl.id === 0, spawnerKind: 'void', themeModel: null, altar, legacyParts };
  monsterCrystalViews.set(isl.id, view);
  applySpawnerKindToView(view, spawnerKindForIsland(isl.id));
  if (isl.id === 0) {
    monsterCrystalGroup = cg;
    monsterCrystal = cg;
    monsterRing = ring;
    monsterLight = light;
  }
  return view;
}
let crystalLayoutSig = '';
// ☁️🔥 本局各怪物島的怪物塔類型
let spawnerKindsCur = ['void', 'void', 'void', 'void'];
let spawnerAwakeSfxPlayed = '';
const spawnerKindForIsland = (id) => spawnerKindsCur[id] || 'void';
function applySpawnerKindToView(view, kind) {
  kind = SPAWNER_TYPES[kind] ? kind : 'void';
  if (view.spawnerKind === kind && (kind === 'void' || view.themeModel)) return;
  view.spawnerKind = kind;
  if (view.themeModel) { releaseLandmark(view.themeModel); if (view.themeModel.parent) view.root.remove(view.themeModel); disposeObject3D(view.themeModel); view.themeModel = null; }
  const themed = kind !== 'void';
  for (const ch of view.root.children) {
    if (ch === view.beacon || ch === view.label || ch === view.themeModel || ch === view.altar) continue;
    if (ch.isMesh) ch.visible = !themed && !view.altar; // 原版黑曜底座與角柱
  }
  view.crystalGroup.visible = !themed && !view.altar && gs.crystalState !== 'shattered';
  view.ring.visible = !themed && !view.altar && gs.crystalState !== 'shattered';
  view.light.visible = !themed && !view.altar;
  if (view.altar) view.altar.visible = !themed && gs.crystalState !== 'shattered';
  if (themed) {
    view.themeModel = buildSpawnerModel(kind, view.pos.y || 0);
    view.root.add(view.themeModel);
    burst(view.pos.x, (view.pos.y || 0) + 4, view.pos.z, kind === 'sky' ? 0x7dd3fc : 0xff5722, 26, 7);
  }
}
function applySpawnerKinds(kinds) {
  if (!Array.isArray(kinds) || !kinds.length) return;
  const sig = kinds.join(',');
  if (sig === spawnerKindsCur.join(',')) { for (const v of monsterCrystalViews.values()) applySpawnerKindToView(v, spawnerKindForIsland(v.id)); updateSpawnerHud(); return; }
  spawnerKindsCur = kinds.slice();
  for (const v of monsterCrystalViews.values()) applySpawnerKindToView(v, spawnerKindForIsland(v.id));
  updateSpawnerHud();
}
function activeSpawnerKindsClient() {
  const n = Math.max(1, gs.unlockedIslands || 1);
  const out = [];
  for (let i = 0; i < n; i++) if (!out.includes(spawnerKindForIsland(i))) out.push(spawnerKindForIsland(i));
  return out;
}
function spawnerHudText() {
  if (hubActive()) return '';
  const ks = activeSpawnerKindsClient();
  if (ks.length === 1 && ks[0] === 'void') return '';
  return ' · ' + ks.map((k) => SPAWNER_TYPES[k].icon + ' ' + SPAWNER_TYPES[k].name).join('＋') + (ks.length > 1 ? ' 混戰' : '');
}
function updateSpawnerHud() {
  let el = document.getElementById('spawnerHud');
  if (!el) {
    el = document.createElement('div');
    el.id = 'spawnerHud';
    el.style.cssText = 'position:fixed;top:92px;left:50%;transform:translateX(-50%);z-index:6;pointer-events:none;display:flex;gap:8px;font-weight:800;font-size:15px;letter-spacing:.5px;';
    document.body.appendChild(el);
  }
  const show = !hubActive() && gameEnteredNow();
  const ks = activeSpawnerKindsClient();
  const html = ks.map((k) => { const d = SPAWNER_TYPES[k]; return '<span style="padding:4px 12px;border-radius:999px;background:rgba(10,14,26,.72);border:2px solid ' + d.color + ';color:' + d.color + ';text-shadow:0 1px 2px #000;white-space:nowrap">' + d.icon + ' ' + d.name + '</span>'; }).join('')
    + (ks.length > 1 ? '<span style="padding:4px 10px;border-radius:999px;background:rgba(120,20,20,.75);border:2px solid #fca5a5;color:#fee2e2;white-space:nowrap">⚔️ 雙塔混戰</span>' : '');
  if (el.dataset.html !== html) { el.innerHTML = html; el.dataset.html = html; }
  el.style.display = 'none'; // 怪物塔類型已直接顯示在上方關卡徽章，避免與突發事件／地形膠囊重疊
}
function gameEnteredNow() { const j = document.getElementById('join'); return !!j && j.classList.contains('hidden'); }
function playSpawnerAwakeSfx() {
  const ks = activeSpawnerKindsClient();
  if (ks.includes('sky')) audio.playSfx('skySpireAwake');
  if (ks.includes('magma')) setTimeout(() => audio.playSfx('magmaSpireAwake'), ks.includes('sky') ? 450 : 0);
}
function applyMonsterIslandLayout(islandsList) {
  // 🎲 同步伺服器本局隨機生成的怪物水晶位置
  if (!Array.isArray(islandsList) || !islandsList.length) return;
  const changed = setMonsterIslandPositions(islandsList);
  const sig = MONSTER_ISLANDS.map((m) => m.tile.gx + ',' + m.tile.gz).join(';');
  if (sig === crystalLayoutSig) return;
  crystalLayoutSig = sig;
  for (const isl of MONSTER_ISLANDS) {
    const v = monsterCrystalViews.get(isl.id);
    if (!v) continue;
    v.root.position.x = isl.pos.x;
    v.root.position.z = isl.pos.z;
    v.pos = isl.pos;
    const txt = isl.label + '怪物島';
    if (v.label && v.labelText !== txt) {
      const vis = v.label.visible;
      v.root.remove(v.label); disposeSprite(v.label);
      v.label = makeCapsuleLabel(txt, isl.id > 0 ? '#ffd54f' : '#ff8a80');
      v.label.position.y = isl.pos.y + 7.4; v.label.scale.set(3.8, 1.15, 1); v.label.visible = vis;
      v.root.add(v.label); v.labelText = txt;
    }
  }
  if (changed) {
    rebuildBlockCells();
    _pathDirty = true;
    if (typeof buildBiomeLandmarks === 'function' && currentBiome && currentBiome !== 'hub') buildBiomeLandmarks(currentBiome);
  }
}
function syncMonsterIslands(count, islandsList) {
  applyMonsterIslandLayout(islandsList);
  const n = Math.max(1, Math.min(MONSTER_ISLANDS.length, count || (islandsList ? islandsList.length : 1) || 1));
  const statusMap = new Map();
  if (Array.isArray(islandsList)) for (const it of islandsList) statusMap.set(it.id, !!it.connected);
  for (let i = 0; i < n; i++) {
    const isl = MONSTER_ISLANDS[i];
    let v = monsterCrystalViews.get(isl.id);
    if (!v) {
      v = makeMonsterIslandLandmark(isl);
      burst(isl.pos.x, isl.pos.y + 4, isl.pos.z, 0xff1744, 30, 8);
    }
    const conn = statusMap.has(isl.id) ? statusMap.get(isl.id) : v.connected;
    v.connected = conn;
    if (v.beacon) v.beacon.visible = !conn && (isl.id > 0 || gs.awaitingIslandLink);
    if (v.label) v.label.visible = n > 1;
  }
  for (const [id, v] of [...monsterCrystalViews.entries()]) {
    if (id >= n) {
      scene.remove(v.root);
      if (v.label) disposeSprite(v.label);
      releaseMonsterViewModels(v);
      monsterCrystalViews.delete(id);
    }
  }
  rebuildBlockCells();
  updateSpawnerLaneVisuals();
}
// ---------- 20261228n 分批開啟怪物塔：3D 狀態標籤、金色預告光環、HUD 預警 ----------
const SPAWNER_LANE_TEXT = { active: '⚔️ 出怪中', warning: '⚠️ 下波開啟' };
function spawnerScheduleText(routes) {
  const rc = Math.max(1, Math.min(3, routes || 1));
  if (rc >= 3) return '分批開啟：W1 / W8 / W16';
  if (rc === 2) return '分批開啟：W1 / W10';
  return '分批開啟：W1';
}
function routeDropBadge(routes, golden) {
  const rc = Math.max(1, Math.min(3, routes || 1));
  const mult = rc >= 3 ? 1.30 : rc === 2 ? 1.15 : 1;
  if (mult <= 1) return '<span class="archBadge">掉落加成 ×1.00</span>';
  const stacked = golden ? '（金色合計 ×' + (mult * 2).toFixed(2) + '）' : '';
  return '<span class="archBadge gold">掉落加成 ×' + mult.toFixed(2) + stacked + '</span>';
}
function spawnerLaneLabelText(it) {
  if (!it || !it.laneState) return '';
  if (it.laneState === 'dormant') return '🔒 第 ' + it.activateWave + ' 波開啟';
  return SPAWNER_LANE_TEXT[it.laneState] || '';
}
function tintViewMaterials(v, dim) {
  if (!v || !v.root) return;
  v.root.traverse((obj) => {
    if (!obj.isMesh || !obj.material || obj.userData.laneFx) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    if (!obj.userData.laneOrigMats) obj.userData.laneOrigMats = mats.map((m) => m);
    if (!dim) {
      obj.material = Array.isArray(obj.material) ? obj.userData.laneOrigMats.slice() : obj.userData.laneOrigMats[0];
      return;
    }
    const tinted = obj.userData.laneOrigMats.map((m) => {
      if (m.userData && m.userData.laneDimClone) return m.userData.laneDimClone;
      const c = m.clone();
      if (c.color) c.color.multiplyScalar(0.38);
      if (c.emissive) c.emissive.multiplyScalar(0.18);
      if ('emissiveIntensity' in c) c.emissiveIntensity = (c.emissiveIntensity || 0) * 0.25;
      c.userData = { ...(c.userData || {}), laneDimClone: c };
      m.userData = m.userData || {};
      m.userData.laneDimClone = c;
      return c;
    });
    obj.material = Array.isArray(obj.material) ? tinted : tinted[0];
  });
}
function ensureLaneFx(v) {
  if (v.laneRing) return;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.7, 0.09, 8, 36),
    new THREE.MeshBasicMaterial({ color: 0xf6d27a, transparent: true, opacity: 0.55, depthWrite: false })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = (v.pos && v.pos.y ? v.pos.y : 0) + 0.35;
  ring.userData.laneFx = true;
  ring.visible = false;
  v.root.add(ring);
  v.laneRing = ring;
}
function setLaneLabel(v, text, color) {
  if (!text) {
    if (v.laneLabel) v.laneLabel.visible = false;
    return;
  }
  if (!v.laneLabel || v.laneLabelText !== text) {
    if (v.laneLabel) { v.root.remove(v.laneLabel); disposeSprite(v.laneLabel); }
    v.laneLabel = makeCapsuleLabel(text, color);
    v.laneLabel.userData.laneFx = true;
    v.laneLabel.position.y = ((v.pos && v.pos.y) || 0) + 9.1;
    v.laneLabel.scale.set(4.2, 1.2, 1);
    v.root.add(v.laneLabel);
    v.laneLabelText = text;
  }
  v.laneLabel.visible = true;
}
function updateSpawnerLaneVisuals() {
  const inCombat = !hubActive() && gs.phase !== 'hub';
  const list = Array.isArray(gs.islands) ? gs.islands : [];
  const byId = new Map(list.map((it) => [it.id, it]));
  for (const v of monsterCrystalViews.values()) {
    const it = byId.get(v.id);
    const state = inCombat && it && it.laneState ? it.laneState : null;
    v.laneState = state;
    ensureLaneFx(v);
    if (!state) {
      setLaneLabel(v, '', '#fff');
      if (v.laneRing) v.laneRing.visible = false;
      tintViewMaterials(v, false);
      continue;
    }
    const color = state === 'warning' ? '#f6d27a' : state === 'dormant' ? '#94a3b8' : '#86efac';
    setLaneLabel(v, spawnerLaneLabelText(it), color);
    if (v.laneRing) v.laneRing.visible = state === 'warning';
    tintViewMaterials(v, state === 'dormant');
  }
  updateSpawnerWarningBanner();
}
function updateSpawnerWarningBanner() {
  let el = document.getElementById('spawnerWarnBanner');
  if (!el) {
    el = document.createElement('div');
    el.id = 'spawnerWarnBanner';
    el.className = 'spawnerWarnBanner hidden';
    el.setAttribute('role', 'status');
    document.body.appendChild(el);
  }
  const warn = gs.spawnerWarning;
  const show = !hubActive() && warn && warn.text && gameEnteredNow();
  if (!show) { el.classList.add('hidden'); el.textContent = ''; return; }
  const text = '⚠️ 第 ' + warn.activateWave + ' 波將開啟【第 ' + (warn.islandId + 1) + ' 座怪物塔】，請提前佈防！';
  if (el.textContent !== text) el.textContent = text;
  el.classList.remove('hidden');
}
function animateSpawnerLaneFx(elapsed) {
  const t = Number.isFinite(elapsed) ? elapsed : 0;
  for (const v of monsterCrystalViews.values()) {
    if (!v.laneRing || !v.laneRing.visible) continue;
    const pulse = 0.42 + 0.22 * (0.5 + 0.5 * Math.sin(t * 2.4));
    v.laneRing.material.opacity = pulse;
    const sc = 1 + 0.06 * Math.sin(t * 2.4);
    v.laneRing.scale.set(sc, sc, sc);
  }
}
// 20261224i 每幀驅動場景升級模型（核心聖殿、岩柱、山地）；dt／elapsed 非有限值時跳過，避免 NaN
function updateVoxelSceneModels(dt, elapsed) {
  const d = sceneDt(dt);
  const t = Number.isFinite(elapsed) ? elapsed : 0;
  if (coreSanctuary && coreSanctuary.visible) {
    const maxHp = gs.maxCoreHp > 0 ? gs.maxCoreHp : 20;
    const ratio = Number.isFinite(gs.coreHp) ? gs.coreHp / maxHp : 1;
    try { SceneLM.animateCoreSanctuary(coreSanctuary, d, t, ratio); } catch (e) { /* ignore */ }
  }
  for (const g of solidPillarGroup.children) if (g.userData && g.userData.pillarV2) { try { SceneNat.animateNatureProp(g, d, t); } catch (e) { /* ignore */ } }
  if (biomeLandmarkGroup.visible) for (const m of voxelMountainProps) { try { SceneNat.animateNatureProp(m, d, t); } catch (e) { /* ignore */ } }
}
// 20261224i 出怪脈衝：找出離出怪點最近的怪物島
function pulseMonsterAltarForSpawn(mob) {
  if (!mob || !Number.isFinite(mob.x) || !Number.isFinite(mob.z)) return;
  let best = null, bd = Infinity;
  for (const v of monsterCrystalViews.values()) {
    const px = v.root.position.x, pz = v.root.position.z;
    const dd = (px - mob.x) ** 2 + (pz - mob.z) ** 2;
    if (dd < bd) { bd = dd; best = v; }
  }
  if (!best || bd > 12 * 12) return;
  try {
    if (best.themeModel && best.themeModel.userData && best.themeModel.userData.lmV2) best.themeModel.userData.lm.activeMix = Math.max(best.themeModel.userData.lm.activeMix || 0, 1);
    else if (best.altar) SceneLM.triggerMonsterAltarPulse(best.altar);
  } catch (e) { /* ignore */ }
}
function buildLandmarks() {
  // 🔁 重連收到 welcome 會再次呼叫：先移除舊的中央核心（底座、水晶、光環、點光源）並釋放資源，避免疊加破圖與變卡
  if (coreRoot) { scene.remove(coreRoot); if (coreSanctuary) { releaseLandmark(coreSanctuary); coreSanctuary = null; } disposeObject3D(coreRoot); coreRoot = null; }
  coreCrystal = null; coreRing = null; corePedestal = null; corePedestalBlocks.length = 0;
  const C = CORE_POS;
  const core = new THREE.Group();
  // 20261224i 核心水晶改為純體素水晶聖殿（第 1 批，含生態配色與低血量紅警）；失敗時退回舊版
  let sanct = null;
  try { sanct = SceneLM.buildCoreSanctuary(sceneBiomeKey(currentBiome)); } catch (e) { console.warn('[scene] 核心水晶聖殿建立失敗，改用舊版核心', e); sanct = null; }
  if (sanct && !(sanct.userData && sanct.userData.lm)) sanct = null;
  if (sanct) {
    sanct.position.y = C.y;
    core.add(sanct);
    coreSanctuary = sanct;
    // 保留舊版節點參照（隱藏的空群組），讓原本的動畫／縮放／顯示切換程式不必改寫
    coreCrystal = new THREE.Group(); coreCrystal.visible = false; core.add(coreCrystal);
    coreRing = new THREE.Group(); coreRing.visible = false; core.add(coreRing);
    corePedestal = new THREE.Group(); corePedestal.visible = false; core.add(corePedestal);
    core.position.set(C.x, 0, C.z);
    coreRoot = core;
    scene.add(core);
    if (!monsterCrystalViews.has(0)) makeMonsterIslandLandmark(MONSTER_ISLANDS[0]);
    return;
  }
  corePedestal = new THREE.Group();
  corePedestal.position.y = C.y;
  corePedestalBlocks.length = 0;
  for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
    const isCenter = Math.abs(dx) + Math.abs(dz) === 0;
    const mat = new THREE.MeshLambertMaterial({ color: isCenter ? 0x5c6bc0 : 0x8d8f96 });
    const b = new THREE.Mesh(boxGeo, mat);
    b.position.set(dx, 0.5, dz); b.castShadow = true; corePedestal.add(b);
    corePedestalBlocks.push({ mesh: b, center: isCenter });
  }
  for (const [dx, dz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    const mat = new THREE.MeshLambertMaterial({ color: 0x8d8f96 });
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.8, 0.5), mat);
    b.position.set(dx, 1.4, dz); corePedestal.add(b);
    corePedestalBlocks.push({ mesh: b, center: false });
  }
  core.add(corePedestal);
  coreCrystal = new THREE.Group();
  const blue = new THREE.MeshLambertMaterial({ color: 0x4fc3f7, emissive: 0x1565c0, emissiveIntensity: 0.8 });
  coreCrystal.add(new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.6, 0.9), blue));
  const tip1 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 0.55), blue); tip1.position.y = 1.0; coreCrystal.add(tip1);
  const tip2 = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.5, 0.55), blue); tip2.position.y = -1.0; coreCrystal.add(tip2);
  coreCrystal.rotation.y = Math.PI / 4;
  coreCrystal.position.y = C.y + 3.0;
  core.add(coreCrystal);
  coreRing = new THREE.Mesh(new THREE.TorusGeometry(1.5, 0.08, 6, 24), new THREE.MeshBasicMaterial({ color: 0x81d4fa }));
  coreRing.rotation.x = Math.PI / 2; coreRing.position.y = C.y + 3.0;
  core.add(coreRing);
  const cl = new THREE.PointLight(0x4fc3f7, 8, 16);
  cl.position.y = C.y + 3;
  core.add(cl);
  core.position.set(C.x, 0, C.z);
  coreRoot = core;
  scene.add(core);

  // 緋紅怪物水晶（開局先建第 1 座東方怪物島，之後隨波次動態增建其餘方向）
  if (!monsterCrystalViews.has(0)) makeMonsterIslandLandmark(MONSTER_ISLANDS[0]);
}
// 20261224i 釋放怪物島上的體素祭壇／怪物塔 V2 資源
function releaseMonsterViewModels(v) {
  if (!v) return;
  if (v.altar) { releaseLandmark(v.altar); v.altar = null; }
  if (v.themeModel) { releaseLandmark(v.themeModel); v.themeModel = null; }
}
function setMonsterCrystalVisible(v) {
  for (const view of monsterCrystalViews.values()) {
    if (view.themeModel) { view.themeModel.visible = v; view.crystalGroup.visible = false; view.ring.visible = false; if (view.altar) view.altar.visible = false; continue; }
    if (view.altar) { view.altar.visible = v; view.crystalGroup.visible = false; view.ring.visible = false; continue; }
    view.crystalGroup.visible = v;
    view.ring.visible = v;
    view.light.intensity = v ? 10 : 1;
  }
}
function shatterMonsterCrystal() {
  const M = CRYSTAL_POS;
  setMonsterCrystalVisible(false);
  for (let i = 0; i < 4; i++) {
    burst(M.x + (Math.random() - 0.5) * 2, M.y + 3 + Math.random() * 2.5, M.z + (Math.random() - 0.5) * 2, i % 2 ? 0xd500f9 : 0xff1744, 30, 11);
  }
  burst(M.x, M.y + 4, M.z, 0xff8a80, 30, 8);
}

// 碰撞：地塊頂面 + 砲台/水晶佔格
let blockCells = new Set();
function groundHeight(x, z) {
  const h = heightAt(x, z);
  return h <= 0 ? 0.2 : h;
}
function blocked(x, z, feetY) {
  const cx = Math.round(x), cz = Math.round(z);
  if (!blockCells.has(cx + ',' + cz)) return false;
  // 🌳 20261229m 中央大樹縮小為 60%，核心格（世界樹）的碰撞範圍也跟著縮小，讓出中央走動空間
  const half = (cx === 0 && cz === 0 && blockCells.has('0,0') && cropRoot && cropRoot.visible) ? 0.85 * CENTER_TREE_SCALE : 0.85;
  return Math.abs(x - cx) < half && Math.abs(z - cz) < half && feetY < heightAt(cx, cz) + 2.5;
}
// ---------------- characters ----------------
// ---------- 視覺升級：小巧半透明圓角膠囊頭頂標籤 ----------
function makeCapsuleLabel(text, color = '#ffffff') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 80;
  const g = c.getContext('2d');
  let fs = 34;
  g.font = 'bold ' + fs + 'px "Microsoft JhengHei", sans-serif';
  let tw = g.measureText(text).width;
  while (tw > 196 && fs > 18) { fs -= 2; g.font = 'bold ' + fs + 'px "Microsoft JhengHei", sans-serif'; tw = g.measureText(text).width; }
  const h = 58, w = Math.min(246, Math.max(84, tw + 40));
  const x = (256 - w) / 2, y = (80 - h) / 2, r = h / 2;
  g.beginPath();
  g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2);
  g.lineTo(x + r, y + h); g.arc(x + r, y + r, r, Math.PI / 2, Math.PI * 1.5);
  g.closePath();
  g.fillStyle = 'rgba(10, 16, 30, 0.58)'; g.fill();
  g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,0.62)'; g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,0.55)'; g.strokeText(text, 128, 41);
  g.fillStyle = color; g.fillText(text, 128, 41);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  sp.renderOrder = 20;
  sp.userData.capsule = true;
  return sp;
}
function disposeSprite(sp) {
  if (!sp) return;
  if (sp.material) { if (sp.material.map) sp.material.map.dispose(); sp.material.dispose(); }
}
function makeLabel(text, color = '#ffffff') {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.font = 'bold 34px "Microsoft JhengHei", sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,0.8)'; g.strokeText(text, 128, 32);
  g.fillStyle = color; g.fillText(text, 128, 32);
  const tex = new THREE.CanvasTexture(c);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
  sp.scale.set(2.4, 0.6, 1);
  return sp;
}

function voxel(w, h, d, color, x, y, z) {
  const m = new THREE.Mesh(boxGeo, lambert(color));
  m.scale.set(w, h, d);
  m.position.set(x, y, z); m.castShadow = true;
  return m;
}

function makeWeapon(kind, level = 1) {
  const g = new THREE.Group();
  const accent = level >= 2 ? RARITIES[level].hex : null;
  const glow = (w, h, d, x, y, z, col = accent) => {
    const c = col || 0x38bdf8;
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.78 }));
    m.position.set(x, y, z); g.add(m); return m;
  };
  if (kind === 'shotgun') {
    g.add(voxel(0.22, 0.17, 0.82, 0x4e342e, 0, 0, 0.24));
    g.add(voxel(0.24, 0.06, 0.34, 0x334155, 0, 0.09, 0.16)); // 金屬機匣
    g.add(voxel(0.09, 0.09, 0.82, 0x475569, -0.055, 0.04, 0.96)); // 雙管左
    g.add(voxel(0.09, 0.09, 0.82, 0x475569, 0.055, 0.04, 0.96));  // 雙管右
    g.add(voxel(0.22, 0.05, 0.08, 0xf59e0b, 0, 0.09, 1.32)); // 準星箍
    g.add(voxel(0.24, 0.14, 0.28, 0x7c4a26, 0, -0.1, 0.64)); // 護木泵把
    g.add(voxel(0.18, 0.22, 0.36, 0x5d4037, 0, -0.06, -0.24)); // 槍托
    g.add(voxel(0.19, 0.23, 0.06, 0x1e293b, 0, -0.07, -0.43)); // 托墊
    if (accent) { glow(0.25, 0.04, 0.48, 0, 0.12, 0.28); glow(0.05, 0.05, 0.5, -0.11, 0.04, 0.95); glow(0.05, 0.05, 0.5, 0.11, 0.04, 0.95); }
  } else if (kind === 'sniper') {
    g.add(voxel(0.14, 0.16, 0.94, 0x1e293b, 0, 0, 0.28));
    g.add(voxel(0.08, 0.08, 1.25, 0x0f172a, 0, 0.02, 1.28)); // 長狙擊管
    g.add(voxel(0.13, 0.13, 0.22, 0x475569, 0, 0.02, 1.92)); // 制退器
    g.add(voxel(0.13, 0.13, 0.46, 0x0f172a, 0, 0.17, 0.3));  // 狙擊鏡筒
    glow(0.11, 0.11, 0.05, 0, 0.17, 0.54, accent || 0x38bdf8); // 發光鏡片
    g.add(voxel(0.06, 0.08, 0.06, 0x475569, 0, 0.1, 0.15));
    g.add(voxel(0.06, 0.08, 0.06, 0x475569, 0, 0.1, 0.42));
    g.add(voxel(0.14, 0.24, 0.38, 0x334155, 0, -0.06, -0.24));
    g.add(voxel(0.16, 0.22, 0.07, 0x64748b, 0, -0.1, -0.45));
    g.add(voxel(0.06, 0.16, 0.12, 0x1e293b, 0, -0.14, 0.35)); // 彈匣
    if (accent) { glow(0.09, 0.03, 0.95, 0, 0.08, 1.05); glow(0.16, 0.04, 0.4, 0, 0.02, 0.25); }
  } else if (kind === 'rifle') {
    g.add(voxel(0.16, 0.17, 0.92, 0x334155, 0, 0, 0.28));
    g.add(voxel(0.12, 0.12, 0.38, 0x475569, 0, 0.02, 0.85)); // 護木散熱套
    g.add(voxel(0.08, 0.08, 0.35, 0x1e293b, 0, 0.02, 1.15)); // 槍管
    g.add(voxel(0.16, 0.22, 0.32, 0x78350f, 0, -0.05, -0.22));
    g.add(voxel(0.08, 0.25, 0.11, 0x1e293b, 0, -0.18, 0.22)); // 彈匣
    g.add(voxel(0.12, 0.09, 0.22, 0x0f172a, 0, 0.13, 0.34)); // 全像瞄具
    glow(0.08, 0.05, 0.18, 0, 0.14, 0.35, accent || 0x38bdf8);
    if (accent) { glow(0.18, 0.04, 0.36, 0, -0.02, 0.16); glow(0.04, 0.04, 0.34, 0.08, 0.03, 0.85); }
  } else {
    // 精雕能量大劍：寶石劍首 + 纏柄 + 翼狀黃金護手 + 層次劍刃
    g.add(voxel(0.11, 0.11, 0.11, accent || 0xf59e0b, 0, 0, -0.28)); // 劍首寶石
    g.add(voxel(0.08, 0.08, 0.32, 0x5a3a1a, 0, 0, -0.09)); // 劍柄
    g.add(voxel(0.44, 0.11, 0.12, 0xeab308, 0, 0, 0.1));   // 翼狀護手
    g.add(voxel(0.12, 0.12, 0.14, accent || 0x38bdf8, 0, 0.01, 0.1)); // 護手寶石
    g.add(voxel(0.2, 0.06, 1.02, 0xcbd5e1, 0, 0, 0.65));   // 主劍身
    g.add(voxel(0.1, 0.08, 0.96, 0x94a3b8, 0, 0, 0.64));   // 劍脊
    g.add(voxel(0.11, 0.06, 0.2, 0xf1f5f9, 0, 0, 1.2));    // 劍尖
    if (accent) {
      glow(0.08, 0.03, 0.94, 0, 0.048, 0.65);
      glow(0.08, 0.03, 0.94, 0, -0.048, 0.65);
    }
  }
  return g;
}

// ---------- 三職業專屬武器 ＋ 敲擊升級錘 3D 手持模型 ----------
function glowBox(g, w, h, d, x, y, z, col, inten = 0.85) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: col, emissive: col, emissiveIntensity: inten }));
  m.position.set(x, y, z); g.add(m); return m;
}
function makeClassWeapon(kind, skin = null) {
  const g = new THREE.Group();
  if (kind === 'swordsman') {
    // ⚔️ 能量巨劍：暗鋼劍身＋赤紅能量刃緣＋龍翼黃金護手＋燃燒核心
    g.add(voxel(0.1, 0.1, 0.14, 0xf59e0b, 0, 0, -0.36));
    glowBox(g, 0.07, 0.07, 0.07, 0, 0, -0.45, 0xef4444);
    g.add(voxel(0.075, 0.075, 0.36, 0x3f1d1d, 0, 0, -0.13));
    g.add(voxel(0.09, 0.09, 0.05, 0xfbbf24, 0, 0, -0.22)); g.add(voxel(0.09, 0.09, 0.05, 0xfbbf24, 0, 0, -0.08));
    g.add(voxel(0.5, 0.1, 0.12, 0xf59e0b, 0, 0, 0.1));
    // 龍翼背面與護手背面原本共面（z=0.04）：龍翼往後錯開 0.008
    g.add(voxel(0.12, 0.16, 0.2, 0xb91c1c, -0.28, 0.05, 0.132)); g.add(voxel(0.12, 0.16, 0.2, 0xb91c1c, 0.28, 0.05, 0.132));
    g.add(voxel(0.08, 0.12, 0.26, 0xfbbf24, -0.34, 0.1, 0.2)); g.add(voxel(0.08, 0.12, 0.26, 0xfbbf24, 0.34, 0.1, 0.2));
    // 中央紅色核心與護手前後兩面原本共面：核心前後各加厚 0.008
    glowBox(g, 0.12, 0.12, 0.136, 0, 0, 0.1, 0xff3b30, 0.7);
    g.add(voxel(0.24, 0.065, 1.25, 0x475569, 0, 0, 0.76));
    g.add(voxel(0.11, 0.085, 1.2, 0x1e293b, 0, 0, 0.76));
    glowBox(g, 0.042, 0.075, 1.2, -0.11, 0, 0.76, 0xff4d3d, 0.58);
    glowBox(g, 0.042, 0.075, 1.2, 0.11, 0, 0.76, 0xff4d3d, 0.58);
    glowBox(g, 0.03, 0.09, 1.0, 0, 0, 0.72, 0xffe4c4, 0.68);
    g.add(voxel(0.18, 0.06, 0.2, 0x64748b, 0, 0, 1.46));
    glowBox(g, 0.09, 0.065, 0.14, 0, 0, 1.6, 0xff6b4a, 0.62);
    g.scale.set(0.56, 0.56, 0.56);
  } else if (kind === 'shieldbearer') {
    // 🛡️ 能量巨盾：背面握把(-Z)＋厚重金邊背板＋藍色盾面＋發光青色十字正面(+Z)，每層嚴格錯開 Z 避免破圖
    // 背面握把與支架（z ∈ [-0.055, +0.08]）
    g.add(voxel(0.08, 0.26, 0.07, 0x78350f, 0, 0, -0.02));
    g.add(voxel(0.08, 0.06, 0.10, 0x57260b, 0, 0.11, 0.03));
    g.add(voxel(0.08, 0.06, 0.10, 0x57260b, 0, -0.11, 0.03));
    // 金色外框背板（z ∈ [0.08, 0.16]，Y 區間首尾相接無重疊）
    g.add(voxel(0.84, 0.88, 0.08, 0xf59e0b, 0, 0.08, 0.12));
    g.add(voxel(0.56, 0.22, 0.08, 0xf59e0b, 0, -0.47, 0.12));
    g.add(voxel(0.26, 0.16, 0.08, 0xf59e0b, 0, -0.66, 0.12));
    // 頂部金飾眉條（z ∈ [0.16, 0.22]）
    g.add(voxel(0.64, 0.10, 0.06, 0xfbbf24, 0, 0.50, 0.19));
    // 藍色內盾面（z ∈ [0.16, 0.21]，嚴格位於金背板前方且 Y 不重疊）
    g.add(voxel(0.70, 0.74, 0.05, 0x1d4ed8, 0, 0.07, 0.185));
    g.add(voxel(0.44, 0.18, 0.05, 0x1e3a8a, 0, -0.39, 0.185));
    g.add(voxel(0.18, 0.12, 0.05, 0x1e3a8a, 0, -0.54, 0.185));
    // 正面發光青色十字紋章（z ∈ [0.2105, 0.2455]，左右橫臂避開豎臂避免共面）
    glowBox(g, 0.09, 0.76, 0.035, 0, 0.04, 0.228, 0x67e8f9, 1.0);
    glowBox(g, 0.24, 0.09, 0.035, -0.165, 0.12, 0.228, 0x67e8f9, 1.0);
    glowBox(g, 0.24, 0.09, 0.035, 0.165, 0.12, 0.228, 0x67e8f9, 1.0);
    // 中央高亮能量核心（z ∈ [0.2455, 0.2905]）
    glowBox(g, 0.20, 0.20, 0.045, 0, 0.12, 0.268, 0xe0f2fe, 1.25);
    // 四角金鉚釘（z ∈ [0.21, 0.25]）
    for (const [x, y] of [[-0.29, 0.37], [0.29, 0.37], [-0.29, -0.24], [0.29, -0.24]]) glowBox(g, 0.07, 0.07, 0.04, x, y, 0.23, 0xfde68a, 0.7);
    g.scale.set(0.72, 0.72, 0.72);
  } else if (kind === 'engineer') {
    // 🔧 超頻脈衝扳手：金屬長柄＋能量線圈＋開口鉗頭＋青色脈衝核心
    g.add(voxel(0.12, 0.12, 0.14, 0x0e7490, 0, 0, -0.3));
    g.add(voxel(0.1, 0.1, 0.8, 0x64748b, 0, 0, 0.12));
    for (let i = 0; i < 3; i++) glowBox(g, 0.15, 0.15, 0.06, 0, 0, -0.12 + i * 0.2, 0x22d3ee, 0.28);
    g.add(voxel(0.13, 0.13, 0.16, 0x334155, 0, 0, 0.56));
    g.add(voxel(0.42, 0.14, 0.16, 0x94a3b8, 0, 0, 0.7));
    // 兩側鉗口與鉗頭橫桿上下兩面原本共面：鉗口上下各加厚 0.008
    g.add(voxel(0.1, 0.156, 0.3, 0xcbd5e1, -0.17, 0, 0.9));
    g.add(voxel(0.1, 0.156, 0.3, 0xcbd5e1, 0.17, 0, 0.9));
    g.add(voxel(0.12, 0.15, 0.1, 0x94a3b8, -0.1, 0, 1.02));
    glowBox(g, 0.16, 0.16, 0.16, 0, 0, 0.72, 0x67e8f9, 0.35);
    glowBox(g, 0.05, 0.05, 0.7, 0, 0.075, 0.12, 0xa5f3fc, 0.25);
  } else {
    // 🔨 敲擊升級錘：粗木柄＋纏皮握把＋巨大金鋼錘頭＋升級符文
    g.add(voxel(0.13, 0.13, 0.12, 0xfbbf24, 0, 0, -0.36));
    g.add(voxel(0.085, 0.085, 0.95, 0x8b5a2b, 0, 0, 0.12));
    g.add(voxel(0.1, 0.1, 0.08, 0x3f2a14, 0, 0, -0.18)); g.add(voxel(0.1, 0.1, 0.08, 0x3f2a14, 0, 0, -0.02));
    g.add(voxel(0.62, 0.36, 0.36, 0x94a3b8, 0, 0, 0.66));
    g.add(voxel(0.66, 0.24, 0.24, 0xcbd5e1, 0, 0, 0.66));
    g.add(voxel(0.08, 0.4, 0.4, 0xf59e0b, -0.3, 0, 0.66)); g.add(voxel(0.08, 0.4, 0.4, 0xf59e0b, 0.3, 0, 0.66));
    g.add(voxel(0.16, 0.2, 0.2, 0x64748b, 0, 0, 0.66));
    glowBox(g, 0.2, 0.06, 0.06, 0, 0.19, 0.66, 0x4ade80, 1.1);
    // 綠色十字兩條原本上下共面：直條上下各加厚 0.008
    glowBox(g, 0.06, 0.076, 0.2, 0, 0.19, 0.66, 0x4ade80, 1.1);
    // 尾端發光塊與尾端本體原本前後共面：發光塊前後各加厚 0.008
    glowBox(g, 0.12, 0.12, 0.136, 0, 0, -0.36, 0xfde047, 0.8);
  }
  if (skin && skin !== kind) decorateWeaponSkin(kind, g, skin);
  g.userData.weaponSkin = skin || null;
  return g;
}

// ---------- ⚔️ 職業武器造型：換上造型後改變 3D 手持武器外型（幾何、比例、材質、發光細節） ----------
const WEAPON_SKIN_LOOK = {
  sw_veteran: { map: { 0xf59e0b: 0x94a3b8, 0xfbbf24: 0xcbd5e1, 0xb91c1c: 0x1d4ed8, 0x3f1d1d: 0x1e3a8a, 0xef4444: 0x38bdf8, 0xff3b30: 0x60a5fa, 0xff4d3d: 0x38bdf8, 0xff6b4a: 0x7dd3fc, 0xffe4c4: 0xe0f2fe }, bladeScale: 1.08 },
  sw_emerald: { map: { 0xf59e0b: 0xd4a017, 0xb91c1c: 0x047857, 0x3f1d1d: 0x064e3b, 0xef4444: 0x34d399, 0xff3b30: 0x10b981, 0xff4d3d: 0x34d399, 0xff6b4a: 0x6ee7b7, 0xffe4c4: 0xecfdf5 }, bladeScale: 0.95, wide: 1.25 },
  sw_void: { map: { 0xf59e0b: 0x6d28d9, 0xfbbf24: 0xa78bfa, 0xb91c1c: 0x4c1d95, 0x3f1d1d: 0x1e1b4b, 0x475569: 0x2e1065, 0x1e293b: 0x0f0720, 0xef4444: 0xa855f7, 0xff3b30: 0xc084fc, 0xff4d3d: 0xa855f7, 0xff6b4a: 0xe879f9, 0xffe4c4: 0xf5d0fe }, bladeScale: 1.18 },
  sh_veteran: { map: { 0xf59e0b: 0xb45309, 0xfbbf24: 0xd97706, 0x1d4ed8: 0x78350f, 0x1e3a8a: 0x451a03, 0x67e8f9: 0xfbbf24, 0xe0f2fe: 0xfef3c7, 0xfde68a: 0xfcd34d } },
  sh_rose: { map: { 0xf59e0b: 0xfbcfe8, 0xfbbf24: 0xf9a8d4, 0x1d4ed8: 0xbe185d, 0x1e3a8a: 0x831843, 0x67e8f9: 0xfda4af, 0xe0f2fe: 0xfff1f2, 0xfde68a: 0xfbcfe8 } },
  sh_abyss: { map: { 0xf59e0b: 0x4c1d95, 0xfbbf24: 0x7c3aed, 0x1d4ed8: 0x1e1b4b, 0x1e3a8a: 0x0f0720, 0x67e8f9: 0x22d3ee, 0xe0f2fe: 0xddd6fe, 0xfde68a: 0xa78bfa } },
  en_veteran: { map: { 0x0e7490: 0x92400e, 0x64748b: 0xb45309, 0x334155: 0x78350f, 0x94a3b8: 0xd97706, 0xcbd5e1: 0xfcd34d, 0x22d3ee: 0xfacc15, 0x67e8f9: 0xfde047, 0xa5f3fc: 0xfef9c3 } },
  en_plasma: { map: { 0x0e7490: 0x86198f, 0x64748b: 0x6b21a8, 0x334155: 0x4a044e, 0x94a3b8: 0xa855f7, 0xcbd5e1: 0xe9d5ff, 0x22d3ee: 0xe879f9, 0x67e8f9: 0xf0abfc, 0xa5f3fc: 0xfae8ff } },
  en_star: { map: { 0x0e7490: 0x7c2d12, 0x64748b: 0x9a3412, 0x334155: 0x431407, 0x94a3b8: 0xfb923c, 0xcbd5e1: 0xfed7aa, 0x22d3ee: 0xfb923c, 0x67e8f9: 0xfdba74, 0xa5f3fc: 0xffedd5 } },
};
function recolorWeapon(g, map) {
  g.traverse((o) => {
    if (!o.isMesh || !o.material || !o.material.color) return;
    const hex = o.material.color.getHex();
    if (map[hex] === undefined) return;
    o.material = o.material.clone();
    o.material.color.setHex(map[hex]);
    if (o.material.emissive) o.material.emissive.setHex(map[hex]);
  });
}
function decorateWeaponSkin(kind, g, skin) {
  const look = WEAPON_SKIN_LOOK[skin];
  if (!look) return;
  recolorWeapon(g, look.map);
  if (kind === 'swordsman') {
    if (look.bladeScale) for (const ch of g.children) if (ch.position.z > 0.5) { ch.scale.z *= look.bladeScale; ch.position.z = 0.16 + (ch.position.z - 0.16) * look.bladeScale; }
    if (look.wide) for (const ch of g.children) if (ch.position.z > 0.5) ch.scale.x *= look.wide;
    if (skin === 'sw_veteran') { // 蒼藍：劍格兩側冰藍翼片＋藍色劍柄寶石
      g.add(voxel(0.06, 0.05, 0.34, 0x7dd3fc, -0.2, 0.09, 0.34)); g.add(voxel(0.06, 0.05, 0.34, 0x7dd3fc, 0.2, 0.09, 0.34));
      glowBox(g, 0.06, 0.06, 0.06, 0, 0, -0.52, 0xbae6fd, 1.2);
    } else if (skin === 'sw_emerald') { // 翠玉：寬刃兩側龍牙鋸齒＋綠寶石
      for (let i = 0; i < 4; i++) { g.add(voxel(0.1, 0.05, 0.12, 0x6ee7b7, -0.2, 0, 0.45 + i * 0.26)); g.add(voxel(0.1, 0.05, 0.12, 0x6ee7b7, 0.2, 0, 0.45 + i * 0.26)); }
      glowBox(g, 0.1, 0.1, 0.1, 0, 0, -0.5, 0x34d399, 1.3);
    } else if (skin === 'sw_void') { // 虛空：紫色浮游晶片＋雙層能量環
      glowBox(g, 0.08, 0.08, 0.16, -0.26, 0.12, 1.0, 0xe879f9, 1.4); glowBox(g, 0.08, 0.08, 0.16, 0.26, -0.12, 1.25, 0xe879f9, 1.4);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 6, 18), new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.85 }));
      ring.position.set(0, 0, 0.1); g.add(ring);
      glowBox(g, 0.12, 0.12, 0.12, 0, 0, -0.52, 0xa855f7, 1.5);
    }
  } else if (kind === 'shieldbearer') {
    if (skin === 'sh_veteran') { // 青銅：加厚外緣鉚釘＋中央獅首凸飾
      for (const [x, y] of [[-0.36, 0.08], [0.36, 0.08], [0, 0.46], [0, -0.36]]) glowBox(g, 0.09, 0.09, 0.05, x, y, 0.225, 0xfde68a, 0.5);
      g.add(voxel(0.26, 0.22, 0.06, 0xb45309, 0, 0.12, 0.31));
    } else if (skin === 'sh_rose') { // 薔薇：盾頂花冠＋粉紅花瓣
      for (let i = -2; i <= 2; i++) glowBox(g, 0.09, 0.14, 0.05, i * 0.13, 0.6 - Math.abs(i) * 0.03, 0.2, i % 2 ? 0xfda4af : 0xfb7185, 0.9);
      for (const [x, y] of [[-0.22, -0.1], [0.22, -0.1], [0, 0.32]]) g.add(voxel(0.1, 0.1, 0.04, 0xfbcfe8, x, y, 0.25));
    } else if (skin === 'sh_abyss') { // 深淵：紫色水晶尖刺＋青色符文環
      for (const [x, y, rz] of [[-0.4, 0.42, 0.6], [0.4, 0.42, -0.6], [-0.3, -0.55, 2.6], [0.3, -0.55, -2.6]]) { const c = glowBox(g, 0.1, 0.3, 0.1, x, y, 0.2, 0xa78bfa, 1.3); c.rotation.z = rz; }
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.025, 6, 20), new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.9 }));
      ring.position.set(0, 0.1, 0.31); g.add(ring);
    }
  } else if (kind === 'engineer') {
    if (skin === 'en_veteran') { // 黃銅：齒輪頭＋銅環
      const gear = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.05, 6, 10), new THREE.MeshLambertMaterial({ color: 0xfcd34d }));
      gear.position.set(0, 0, 0.72); gear.rotation.x = Math.PI / 2; g.add(gear);
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; g.add(voxel(0.06, 0.06, 0.08, 0xfcd34d, Math.cos(a) * 0.22, Math.sin(a) * 0.22, 0.72)); }
    } else if (skin === 'en_plasma') { // 電漿：雙螺旋能量環＋等離子球
      for (const z of [0.2, 0.45]) { const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.025, 6, 16), new THREE.MeshBasicMaterial({ color: 0xf0abfc, transparent: true, opacity: 0.4 })); ring.position.set(0, 0, z); g.add(ring); }
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: 0xf5d0fe }));
      orb.position.set(0, 0, 1.12); g.add(orb);
    } else if (skin === 'en_star') { // 星核：橙色星形核心＋側翼散熱片
      glowBox(g, 0.22, 0.06, 0.22, 0, 0, 0.72, 0xffedd5, 0.4); glowBox(g, 0.06, 0.22, 0.22, 0, 0, 0.72, 0xffedd5, 0.4);
      for (const x of [-0.12, 0.12]) g.add(voxel(0.04, 0.16, 0.4, 0xfdba74, x, 0, 0.3));
    }
  }
  g.userData.weaponSkin = skin;
}
function applyAvatarWeaponSkins(av, skins) {
  if (!av || !av.weapons || !skins) return;
  av.weaponSkins = av.weaponSkins || {};
  for (const c of CLASS_IDS) {
    const want = skins[c] || defaultWeaponSkinId(c);
    const cur = av.weaponSkins[c] || defaultWeaponSkinId(c);
    if (want === cur && av.weapons[c]) continue;
    const old = av.weapons[c];
    const nw = makeClassWeapon(c, want);
    if (old) {
      nw.position.copy(old.position); nw.rotation.copy(old.rotation); nw.visible = old.visible;
      if (old.parent) { old.parent.add(nw); old.parent.remove(old); }
    } else av.parts.armR.add(nw);
    av.weapons[c] = nw;
    av.weaponSkins[c] = want;
  }
  av.weapon = av.weapon;
}
const skinFxOf = (cls, skinId) => (weaponSkinDef(validClass(cls), skinId) || {}).fx || { main: 0xffffff, inner: 0xffffff, accent: 0xffffff, spark: 0xffffff };

const SHIRTS = [0xd9534f, 0x4f81d9, 0xd9a44f, 0x9b59b6, 0x3fb5a5, 0xe67e22];
function makePlayer(name, id, isLocal = false) {
  const g = new THREE.Group();
  const shirt = SHIRTS[id % SHIRTS.length];
  const parts = {};
  parts.body = voxel(0.6, 0.7, 0.36, shirt, 0, 1.05, 0);
  // 🎭 頭部方塊本身有 scale(0.5)，子物件會被一起縮小一半而埋進頭裡；改用未縮放的 Group 當頭部容器，方塊頭放在 Group 外面
  parts.head = new THREE.Group(); parts.head.position.set(0, 1.65, 0);
  parts.headCube = voxel(0.5, 0.5, 0.5, 0xf1c9a5, 0, 1.65, 0);
  parts.head.add(voxel(0.52, 0.16, 0.52, 0x4a2f1b, 0, 0.2, 0));
  parts.head.add(voxel(0.08, 0.08, 0.04, 0x222222, -0.11, 0.02, 0.26));
  parts.head.add(voxel(0.08, 0.08, 0.04, 0x222222, 0.11, 0.02, 0.26));
  parts.armL = new THREE.Group(); parts.armL.position.set(-0.4, 1.35, 0);
  parts.armL.add(voxel(0.2, 0.66, 0.22, shirt, 0, -0.3, 0));
  parts.armR = new THREE.Group(); parts.armR.position.set(0.4, 1.35, 0);
  parts.armR.add(voxel(0.2, 0.66, 0.22, shirt, 0, -0.3, 0));
  parts.legL = new THREE.Group(); parts.legL.position.set(-0.16, 0.7, 0);
  parts.legL.add(voxel(0.24, 0.7, 0.26, 0x34495e, 0, -0.35, 0));
  parts.legR = new THREE.Group(); parts.legR.position.set(0.16, 0.7, 0);
  parts.legR.add(voxel(0.24, 0.7, 0.26, 0x34495e, 0, -0.35, 0));
  for (const k of ['body', 'head', 'armL', 'armR', 'legL', 'legR']) g.add(parts[k]);
  g.add(parts.headCube);
  const weapons = {};
  for (const k of [...CLASS_IDS, 'hammer']) {
    weapons[k] = makeClassWeapon(k);
    weapons[k].position.set(0, -0.55, 0.15);
    if (k === 'shieldbearer') { weapons[k].position.set(-0.08, -0.60, -0.14); weapons[k].rotation.set(Math.PI / 2 - 0.18, 0, 0); }
    parts.armR.add(weapons[k]);
  }
  const label = makeCapsuleLabel(name); label.position.y = 2.2; label.scale.set(1.5, 0.47, 1); g.add(label);
  if (isLocal) label.visible = false; // 自己頭上不顯示名字
  scene.add(g);
  return { group: g, parts, weapons, label, name, weapon: 'class', playerClass: DEFAULT_CLASS, gunType: 'rifle', gunLevel: 1, bladeLevel: 1, anim: Math.random() * 6, swing: 0 };
}

// ---------- 造型：在原本角色模型上換色並加上體素配件 ----------
const SKIN_LOOKS = {
  default: null,
  gold_knight: { body: 0xf2c230, arms: 0xd9a520, legs: 0xb8860b, hair: 0xf2c230 },
  shadow_ninja: { body: 0x1f1f2b, arms: 0x1a1a24, legs: 0x14141c, hair: 0x111118 },
  cyber_neon: { body: 0x4c1d95, arms: 0x3b1675, legs: 0x2a1055, hair: 0x2e1065 },
  flame_mage: { body: 0x8b1a1a, arms: 0x7a1616, legs: 0x5c1010, hair: 0x6b1414 },
  frost_lord: { body: 0x9be7ff, arms: 0x7dd3fc, legs: 0x38bdf8, hair: 0xdff7ff },
  royal_mecha: { body: 0xf1f5f9, arms: 0xe2e8f0, legs: 0xcbd5e1, hair: 0xfacc15 },
};
function glowVoxel(w, h, d, color, x, y, z, intensity = 0.9) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color, emissive: color, emissiveIntensity: intensity }));
  m.position.set(x, y, z); return m;
}
// ---------- 🧍 玩家角色造型：20261226 起統一由商店 skinId 決定（舊 outfit 欄位忽略） ----------
function buildPlayerMesh(p, skinId, appearance) {
  applyAvatarLook(p, skinId, appearance !== undefined ? appearance : p.appearance);
}
function _legacyBuildPlayerMeshUnused(p, skinId) {
  skinId = validSkin(skinId);
  if (p.skinId === skinId) return;
  p.skinId = skinId;
  const parts = p.parts;
  if (!p.baseColors) {
    p.baseColors = {
      body: parts.body.material.color.getHex(), arm: parts.armL.children[0].material.color.getHex(),
      leg: parts.legL.children[0].material.color.getHex(), hair: parts.head.children[0].material.color.getHex(),
      eyeL: parts.head.children[1].material, eyeR: parts.head.children[2].material,
    };
  }
  if (p.skinGroup) { p.group.remove(p.skinGroup); p.skinGroup.traverse((o) => { if (o.geometry && o.geometry !== boxGeo) o.geometry.dispose?.(); }); }
  // 🎭 頭飾直接掛在頭部上，換造型時要把上一套造型加的頭飾全部清掉（頭部原本只有頭髮＋雙眼 3 個子物件）
  for (const c of parts.head.children.slice(3)) { parts.head.remove(c); c.traverse?.((o) => { if (o.geometry && o.geometry !== boxGeo) o.geometry.dispose?.(); }); }
  const bc = p.baseColors;
  const look = SKIN_LOOKS[skinId];
  parts.body.material.color.setHex(look ? look.body : bc.body);
  parts.armL.children[0].material.color.setHex(look ? look.arms : bc.arm);
  parts.armR.children[0].material.color.setHex(look ? look.arms : bc.arm);
  parts.legL.children[0].material.color.setHex(look ? look.legs : bc.leg);
  parts.legR.children[0].material.color.setHex(look ? look.legs : bc.leg);
  parts.head.children[0].material.color.setHex(look ? look.hair : bc.hair);
  parts.head.children[0].visible = true;
  parts.head.children[1].material = bc.eyeL; parts.head.children[2].material = bc.eyeR;
  const g = new THREE.Group();
  p.skinGroup = g;
  p.group.add(g);
  const head = parts.head;
  const add = (parent, m) => { parent.add(m); return m; };
  if (skinId === 'gold_knight') {
    add(head, voxel(0.56, 0.16, 0.56, 0xf2c230, 0, 0.38, 0));
    add(head, voxel(0.1, 0.22, 0.1, 0xfde047, -0.18, 0.56, 0));
    add(head, voxel(0.12, 0.32, 0.12, 0xfde047, 0, 0.61, 0));
    add(head, voxel(0.1, 0.22, 0.1, 0xfde047, 0.18, 0.56, 0));
    add(head, voxel(0.56, 0.2, 0.06, 0xd9a520, 0, 0.06, -0.29));
    g.add(voxel(0.26, 0.14, 0.26, 0xfde047, -0.4, 1.42, 0), voxel(0.26, 0.14, 0.26, 0xfde047, 0.4, 1.42, 0));
    g.add(voxel(0.64, 0.1, 0.4, 0x7c2d12, 0, 0.76, 0));
    g.add(glowVoxel(0.12, 0.12, 0.04, 0xef4444, 0, 1.15, 0.2, 0.6));
  } else if (skinId === 'shadow_ninja') {
    add(head, voxel(0.58, 0.1, 0.58, 0xb91c1c, 0, 0.1, 0));
    add(head, voxel(0.1, 0.12, 0.34, 0xdc2626, 0, 0.04, -0.4));
    add(head, voxel(0.08, 0.24, 0.08, 0xdc2626, 0.03, -0.06, -0.5));
    add(head, voxel(0.56, 0.16, 0.06, 0x111118, 0, -0.14, 0.29));
    const eyeMat = new THREE.MeshLambertMaterial({ color: 0xff1744, emissive: 0xff1744, emissiveIntensity: 1.2 });
    head.children[1].material = eyeMat; head.children[2].material = eyeMat;
    g.add(voxel(0.66, 0.12, 0.06, 0xb91c1c, 0, 0.98, 0.2));
    g.add(voxel(0.1, 0.7, 0.42, 0x7f1d1d, -0.0, 1.05, -0.0));
    g.children[g.children.length - 1].visible = false;
  } else if (skinId === 'cyber_neon') {
    add(head, glowVoxel(0.56, 0.12, 0.06, 0x22d3ee, 0, 0.03, 0.29, 1.3));
    add(head, voxel(0.56, 0.08, 0.56, 0x1e1b4b, 0, 0.33, 0));
    add(head, glowVoxel(0.06, 0.3, 0.06, 0xf472b6, 0.2, 0.5, -0.1, 1.1));
    g.add(glowVoxel(0.3, 0.12, 0.3, 0x22d3ee, -0.42, 1.44, 0, 1.0), glowVoxel(0.3, 0.12, 0.3, 0xf472b6, 0.42, 1.44, 0, 1.0));
    g.add(glowVoxel(0.4, 0.06, 0.04, 0x22d3ee, 0, 1.1, 0.2, 1.0));
    g.add(glowVoxel(0.62, 0.05, 0.38, 0xf472b6, 0, 0.74, 0, 0.8));
  } else if (skinId === 'flame_mage') {
    head.children[0].visible = false;
    add(head, voxel(0.62, 0.08, 0.62, 0x5c1010, 0, 0.27, 0));
    add(head, voxel(0.42, 0.26, 0.42, 0x7a1616, 0, 0.43, -0.02));
    add(head, voxel(0.26, 0.26, 0.26, 0x6b1414, 0, 0.66, -0.08));
    add(head, voxel(0.12, 0.22, 0.12, 0x5c1010, 0, 0.86, -0.16));
    add(head, glowVoxel(0.1, 0.1, 0.04, 0xfb923c, 0, 0.42, 0.2, 1.2));
    g.add(voxel(0.72, 0.5, 0.46, 0x7a1616, 0, 0.5, 0));
    g.add(glowVoxel(0.14, 0.14, 0.04, 0xfb923c, 0, 1.18, 0.2, 1.1));
    g.add(glowVoxel(0.08, 0.08, 0.04, 0xf97316, -0.18, 0.98, 0.2, 1.0), glowVoxel(0.08, 0.08, 0.04, 0xf97316, 0.18, 0.98, 0.2, 1.0));
  } else if (skinId === 'frost_lord') {
    const crown = new THREE.Group();
    crown.position.set(0, 2.12, 0);
    crown.add(glowVoxel(0.46, 0.06, 0.46, 0xbae6fd, 0, 0, 0, 0.7));
    for (const [x, z, h] of [[-0.18, -0.18, 0.22], [0.18, -0.18, 0.22], [-0.18, 0.18, 0.22], [0.18, 0.18, 0.22], [0, -0.2, 0.32], [0, 0.2, 0.32]]) crown.add(glowVoxel(0.08, h, 0.08, 0x67e8f9, x, h / 2 + 0.03, z, 1.0));
    crown.userData.float = true;
    g.add(crown); p.crown = crown;
    g.add(voxel(0.3, 0.14, 0.3, 0xe0f2fe, -0.42, 1.44, 0), voxel(0.3, 0.14, 0.3, 0xe0f2fe, 0.42, 1.44, 0));
    g.add(glowVoxel(0.66, 0.08, 0.42, 0x38bdf8, 0, 0.78, 0, 0.5));
    add(head, voxel(0.56, 0.1, 0.08, 0xe0f2fe, 0, 0.22, 0.29));
  } else if (skinId === 'royal_mecha') {
    add(head, voxel(0.56, 0.12, 0.56, 0xfacc15, 0, 0.35, 0));
    add(head, glowVoxel(0.06, 0.26, 0.06, 0x38bdf8, 0, 0.53, 0, 1.2));
    add(head, glowVoxel(0.1, 0.1, 0.1, 0xfde047, 0, 0.7, 0, 1.0));
    add(head, glowVoxel(0.56, 0.08, 0.06, 0x38bdf8, 0, 0.02, 0.29, 1.2));
    g.add(voxel(0.3, 0.16, 0.32, 0xfacc15, -0.43, 1.44, 0), voxel(0.3, 0.16, 0.32, 0xfacc15, 0.43, 1.44, 0));
    g.add(voxel(0.44, 0.56, 0.22, 0xe2e8f0, 0, 1.08, -0.3));
    g.add(glowVoxel(0.12, 0.3, 0.06, 0x38bdf8, -0.12, 0.98, -0.43, 1.1), glowVoxel(0.12, 0.3, 0.06, 0x38bdf8, 0.12, 0.98, -0.43, 1.1));
    g.add(glowVoxel(0.3, 0.2, 0.04, 0xfacc15, 0, 1.12, 0.2, 0.5));
  }
  if (skinId !== 'frost_lord') p.crown = null;
}

function setAvatarEquippedWeapon(p, wInfo) {
  if (!p || !p.parts) return;
  const wk = (wInfo && (wInfo.appearanceKey || wInfo.weaponKey)) || STARTER_WEAPON_KEY;
  const rar = (wInfo && wInfo.rarity) || 'common';
  const awk = !!(wInfo && wInfo.awakened);
  const vfxT = Number(wInfo && wInfo.vfxTier) || 0;
  const sig = wk + '|' + rar + '|' + (awk ? 1 : 0) + '|' + vfxT;
  if (p._wpSig === sig && p.voxelWeaponMesh) {
    setWeaponVisible(p, p.weapon);
    return;
  }
  p._wpSig = sig;
  if (p.voxelWeaponMesh && p.voxelWeaponMesh.parent) {
    p.voxelWeaponMesh.parent.remove(p.voxelWeaponMesh);
  }
  const mesh = buildVoxelWeaponModel(wk, rar, { awakened: awk, vfxTier: vfxT });
  const isLeftHand = wk === 'dragon_shield' || wk === 'sky_bow';
  const hostArm = isLeftHand ? p.parts.armL : p.parts.armR;
  if (wk === 'dragon_shield') {
    mesh.position.set(0.05, -0.52, 0.14);
    mesh.rotation.set(0, 0, 0);
  } else if (wk === 'sky_bow') {
    mesh.position.set(0, -0.52, 0.22);
    mesh.rotation.set(Math.PI / 2, 0, 0);
  } else if (wk === 'alien_amplifier' || wk === 'insect_staff') {
    mesh.position.set(0, -0.54, 0.16);
    mesh.rotation.set(Math.PI / 2 - 0.22, 0, 0);
  } else {
    mesh.position.set(0, -0.55, 0.18);
    mesh.rotation.set(0, 0, 0);
  }
  hostArm.add(mesh);
  p.voxelWeaponMesh = mesh;
  p.equippedWeaponInfo = wInfo || { weaponKey: wk, appearanceKey: wk, rarity: rar, awakened: awk, vfxTier: vfxT };
  setWeaponVisible(p, p.weapon);
}

function setWeaponVisible(p, w) {
  if (!p || !p.weapons) return;
  const held = w === 'hammer' || w === 'blade' ? 'hammer' : 'class';
  p.weapon = held;
  for (const k of CLASS_IDS) if (p.weapons[k]) p.weapons[k].visible = false;
  if (!p.voxelWeaponMesh) {
    setAvatarEquippedWeapon(p, p.equippedWeaponInfo || { weaponKey: STARTER_WEAPON_KEY, appearanceKey: STARTER_WEAPON_KEY, rarity: 'common' });
    return;
  }
  if (p.voxelWeaponMesh) p.voxelWeaponMesh.visible = held === 'class';
  if (p.weapons.hammer) p.weapons.hammer.visible = held === 'hammer';
}
function setAvatarClass(p, cls) {
  if (!p) return;
  p.playerClass = validClass(cls);
  setWeaponVisible(p, p.weapon);
}
// 舊版相容：舊的武器裝備訊息不再改變外觀（舊槍械／光劍已移除）
function refreshWeaponModels(p) { if (p) setWeaponVisible(p, p.weapon); }

function animatePlayer(p, moving, dt) {
  animateAvatarEffects(p, dt, performance.now() * 0.001);
  animateOutfit(p, moving, dt, performance.now() * 0.001);
  p.anim += dt * (moving ? 11 : 2);
  const s = moving ? Math.sin(p.anim) * 0.7 : 0;
  p.parts.legL.rotation.x = s; p.parts.legR.rotation.x = -s;
  // 右手平舉往前瞄準；各武器有不同的使用動作（劍斜砍／錘與扳手高舉重砸／盾向前推擊）
  if (p.voxelWeaponMesh && p.voxelWeaponMesh.userData && typeof p.voxelWeaponMesh.userData.animate === 'function') {
    p.voxelWeaponMesh.userData.animate(performance.now() * 0.001);
  }
  p.parts.armR.rotation.x = -Math.PI / 2;
  p.swing = Math.max(0, p.swing - dt * 3.5);
  applyWeaponActionAnim(p, moving, s);
}

// 怪物頭頂血條：加寬加厚、深色底＋亮色外框、永遠畫在最上層（不受模型／地形遮擋），滿血時也清楚可見
const HPBAR_W = 1.5, HPBAR_H = 0.26;          // 深色底框尺寸
const HPBAR_FILL_W = 1.38, HPBAR_FILL_H = 0.16; // 血量填充尺寸
const hpBarFrameGeo = new THREE.PlaneGeometry(HPBAR_W + 0.12, HPBAR_H + 0.12);
const hpBarBgGeo = new THREE.PlaneGeometry(HPBAR_W, HPBAR_H);
const hpBarFgGeo = new THREE.PlaneGeometry(HPBAR_FILL_W, HPBAR_FILL_H);
const hpBarShGeo = new THREE.PlaneGeometry(HPBAR_FILL_W, 0.06);
const hpBarFrameMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, depthTest: false, transparent: true, depthWrite: false, fog: false, toneMapped: false }); hpBarFrameMat.userData.shared = true;
const hpBarBgMat = new THREE.MeshBasicMaterial({ color: 0x05070d, depthTest: false, transparent: true, depthWrite: false, fog: false, toneMapped: false }); hpBarBgMat.userData.shared = true;
sharedGeos.add(hpBarFrameGeo); sharedGeos.add(hpBarBgGeo); sharedGeos.add(hpBarFgGeo); sharedGeos.add(hpBarShGeo);
const hpBarMat = (color) => new THREE.MeshBasicMaterial({ color, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
function makeHpBar() {
  const g = new THREE.Group();
  const frame = new THREE.Mesh(hpBarFrameGeo, hpBarFrameMat);
  const bg = new THREE.Mesh(hpBarBgGeo, hpBarBgMat);
  const fg = new THREE.Mesh(hpBarFgGeo, hpBarMat(0x4ade80));
  const sh = new THREE.Mesh(hpBarShGeo, hpBarMat(0x7dd3fc));
  frame.renderOrder = 990; bg.renderOrder = 991; fg.renderOrder = 992; sh.renderOrder = 993;
  bg.position.z = 0.001; fg.position.z = 0.002; sh.position.z = 0.003;
  sh.position.y = HPBAR_H / 2 + 0.075;
  sh.visible = false;
  g.add(frame, bg, fg, sh);
  const attrMat = new THREE.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
  attrMat.userData.sharedMap = true;
  const attrSp = new THREE.Sprite(attrMat);
  attrSp.position.set(0, HPBAR_H / 2 + 0.34, 0.004);
  attrSp.renderOrder = 995;
  attrSp.visible = false;
  g.add(attrSp);
  g.userData.fg = fg;
  g.userData.sh = sh;
  g.userData.attrSp = attrSp;
  g.userData.attrSig = '';
  return g;
}

// ---------- 怪物頭頂純向量屬性附著徽章（Canvas 快取，免冷門 emoji 方框） ----------
const MOB_ATTR_SPECS = [
  { key: 'frozen',   label: '凍', bg: '#0284c7', border: '#e0f2fe', text: '#ffffff' },
  { key: 'ice',      label: '冰', bg: '#0369a1', border: '#7dd3fc', text: '#e0f2fe' },
  { key: 'burn',     label: '燃', bg: '#c2410c', border: '#fdba74', text: '#fff7ed' },
  { key: 'shock',    label: '電', bg: '#0e7490', border: '#67e8f9', text: '#ecfeff' },
  { key: 'weak',     label: '破', bg: '#b91c1c', border: '#fde047', text: '#fef9c3' },
  { key: 'charm',    label: '惑', bg: '#a21caf', border: '#f5d0fe', text: '#fdf4ff' },
  { key: 'corrode',  label: '蝕', bg: '#3f6212', border: '#bef264', text: '#ecfccb' },
];
const mobAttrTexCache = new Map();
function getMobAttrTex(sig, items) {
  let entry = mobAttrTexCache.get(sig);
  if (entry) return entry;
  const pillW = 54, pillH = 38, gap = 8, pad = 6;
  const w = pad * 2 + items.length * pillW + Math.max(0, items.length - 1) * gap;
  const h = pillH + pad * 2;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 24px "Segoe UI", "Microsoft JhengHei", sans-serif';
  items.forEach((it, idx) => {
    const x = pad + idx * (pillW + gap);
    const y = pad;
    const r = 10;
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + pillW - r, y); ctx.quadraticCurveTo(x + pillW, y, x + pillW, y + r);
    ctx.lineTo(x + pillW, y + pillH - r); ctx.quadraticCurveTo(x + pillW, y + pillH, x + pillW - r, y + pillH);
    ctx.lineTo(x + r, y + pillH); ctx.quadraticCurveTo(x, y + pillH, x, y + pillH - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
    ctx.fillStyle = it.bg;
    ctx.fill();
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = it.border;
    ctx.stroke();
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.fillText(it.label, x + pillW / 2 + 1, y + pillH / 2 + 2);
    ctx.fillStyle = it.text;
    ctx.fillText(it.label, x + pillW / 2, y + pillH / 2 + 1);
  });
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  entry = { tex, aspect: w / h, count: items.length };
  if (mobAttrTexCache.size >= 64) {
    const firstKey = mobAttrTexCache.keys().next().value;
    const old = mobAttrTexCache.get(firstKey);
    mobAttrTexCache.delete(firstKey);
    if (old && old.tex) old.tex.dispose();
  }
  mobAttrTexCache.set(sig, entry);
  return entry;
}
function updateMobAttrBadges(mv) {
  const sp = mv.bar && mv.bar.userData && mv.bar.userData.attrSp;
  if (!sp) return;
  const active = [];
  if (mv.frozen) active.push(MOB_ATTR_SPECS[0]);
  else if (mv.slowed) active.push(MOB_ATTR_SPECS[1]);
  if (mv.burn) active.push(MOB_ATTR_SPECS[2]);
  if (mv.shocked) active.push(MOB_ATTR_SPECS[3]);
  if (mv.weakpoint) active.push(MOB_ATTR_SPECS[4]);
  if (mv.charmed || mv.feared || mv.psychic) active.push(MOB_ATTR_SPECS[5]);
  if (mv.corroded || mv.poison) active.push(MOB_ATTR_SPECS[6]);
  const sig = active.map((a) => a.key).join('|');
  if (sig === mv.bar.userData.attrSig) return;
  mv.bar.userData.attrSig = sig;
  if (!active.length) { sp.visible = false; return; }
  const entry = getMobAttrTex(sig, active);
  sp.material.map = entry.tex;
  sp.material.needsUpdate = true;
  const h = 0.42;
  sp.scale.set(h * entry.aspect, h, 1);
  sp.position.y = HPBAR_H / 2 + (mv.shield > 0 ? 0.42 : 0.32);
  sp.visible = true;
}

// ---------- 怪物 3D 屬性狀態模型特效（冰晶殼／電弧環／破綻靶環／魅惑光環） ----------
const mobFreezeShellGeo = new THREE.OctahedronGeometry(0.95, 0);
const mobShockRingGeo = new THREE.TorusGeometry(0.72, 0.045, 6, 18);
const mobWeakRingGeo = new THREE.RingGeometry(0.65, 0.88, 24);
const mobCharmRingGeo = new THREE.TorusGeometry(0.62, 0.04, 6, 18);
sharedGeos.add(mobFreezeShellGeo, mobShockRingGeo, mobWeakRingGeo, mobCharmRingGeo);
const mobFreezeShellMat = new THREE.MeshLambertMaterial({ color: 0x7dd3fc, emissive: 0x0284c7, transparent: true, opacity: 0.42, depthWrite: false });
const mobShockRingMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.9, depthWrite: false });
const mobWeakRingMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.88, side: THREE.DoubleSide, depthWrite: false });
const mobCharmRingMat = new THREE.MeshBasicMaterial({ color: 0xf472b6, transparent: true, opacity: 0.85, depthWrite: false });
mobFreezeShellMat.userData.shared = true; mobShockRingMat.userData.shared = true;
mobWeakRingMat.userData.shared = true; mobCharmRingMat.userData.shared = true;

function ensureMobStatusFx(mv) {
  if (mv.statusFx) return mv.statusFx;
  const sc = mv.boss ? 1.85 : 1.0;
  const root = new THREE.Group();
  const iceShell = new THREE.Mesh(mobFreezeShellGeo, mobFreezeShellMat);
  iceShell.position.y = 0.95 * sc; iceShell.scale.set(sc, sc * 1.15, sc); iceShell.visible = false;
  const shockRing = new THREE.Mesh(mobShockRingGeo, mobShockRingMat);
  shockRing.rotation.x = Math.PI / 2; shockRing.position.y = 0.95 * sc; shockRing.scale.setScalar(sc); shockRing.visible = false;
  const weakRing = new THREE.Mesh(mobWeakRingGeo, mobWeakRingMat);
  weakRing.rotation.x = -Math.PI / 2; weakRing.position.y = 0.08; weakRing.scale.setScalar(sc); weakRing.visible = false;
  const charmRing = new THREE.Mesh(mobCharmRingGeo, mobCharmRingMat);
  charmRing.rotation.x = Math.PI / 2; charmRing.position.y = 1.65 * sc; charmRing.scale.setScalar(sc); charmRing.visible = false;
  root.add(iceShell, shockRing, weakRing, charmRing);
  mv.group.add(root);
  mv.statusFx = { root, iceShell, shockRing, weakRing, charmRing, burnAcc: 0, corrodeAcc: 0, shockAcc: 0 };
  return mv.statusFx;
}
// 更新血條：ratio 血量比例；color 填充色；shieldRatio 護盾比例（>0 時在血條上方顯示藍色護盾條）
const _hpBarParentQ = new THREE.Quaternion();
function updateHpBar(bar, ratio, color, shieldRatio = 0) {
  const fg = bar.userData.fg, sh = bar.userData.sh;
  const r = Math.max(0, Math.min(1, ratio));
  fg.scale.x = Math.max(0.0001, r); fg.position.x = -(1 - r) * HPBAR_FILL_W / 2;
  fg.material.color.setHex(color);
  if (sh) {
    const sr = Math.max(0, Math.min(1, shieldRatio || 0));
    sh.visible = sr > 0;
    sh.scale.x = Math.max(0.0001, sr); sh.position.x = -(1 - sr) * HPBAR_FILL_W / 2;
  }
}

// ---------- 每 10 波元素領主 Boss：模型 / 特效 / 頂部血條 ----------
const BOSS_FX_MAX = 64;
const bossFx = [];
// 20261224j 天空砲特效卡住不消失修正：舊特效（天空砲落彈 kind:'orbital' 等）的更新回呼裡會再呼叫 addFx
// （A 集束彈落地爆點、shockRing…）。當 bossFx 已達上限 64 時，addFx 會 shift() 掉最舊的一筆，使陣列索引整體前移，
// updateBossFx 接著用原本的索引 splice(i) 就會把「另一個」特效從清單移除，卻沒把它從 scene 拿掉 → 永遠殘留在場上
// （金色集束彈懸在半空、青藍軌道光柱停在半透明、金色光束＋底部光球不消失）。
// 修正：更新期間不淘汰（延後到整輪更新結束），且結束時以物件本身而非索引從清單移除。
let bossFxUpdating = false;
function removeBossFxMesh(f) { scene.remove(f.mesh); disposeObject3D(f.mesh); }
function trimBossFx() {
  while (bossFx.length > BOSS_FX_MAX) removeBossFxMesh(bossFx.shift());
}
function addFx(mesh, life, update, keep = false) {
  if (!bossFxUpdating && bossFx.length >= BOSS_FX_MAX) removeBossFxMesh(bossFx.shift());
  scene.add(mesh);
  // keep = Boss 技能範圍圈等重要提示：特效全關時仍保留
  if (!keep && vfxOff()) mesh.visible = false;
  bossFx.push({ mesh, life, max: life, t: 0, update, keep });
}
function glowMat(color, opacity = 0.8) { return new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide }); }
function shockRing(x, y, z, color, from, to, life, vertical = false, keep = false) {
  const m = new THREE.Mesh(VFX_GEO.ring, glowMat(color, 0.9));
  if (!vertical) m.rotation.x = -Math.PI / 2;
  m.position.set(x, y + 0.08, z);
  addFx(m, life, (f, k) => { const r = from + (to - from) * k; f.mesh.scale.set(r, r, 1); f.mesh.material.opacity = 0.9 * (1 - k); }, keep);
}
function updateBossFx(dt) {
  bossFxUpdating = true;
  try {
    // 20261224j 只走訪本幀開始時已存在的項目；回呼中新增的特效下一幀才開始更新
    const snapshot = bossFx.slice();
    for (let i = snapshot.length - 1; i >= 0; i--) {
      const f = snapshot[i];
      if (f.dead) continue;
      f.t += dt;
      // 20261224j 生命週期非有限值時直接結束，避免 NaN 讓特效永遠不消失
      const k = Number.isFinite(f.max) && f.max > 0 ? Math.min(1, f.t / f.max) : 1;
      let failed = false;
      try { f.update(f, k); } catch (err) { console.error('[bossFx] update failed', err); failed = true; }
      if (!f.keep && settings.vfxLevel === 'off' && f.mesh.visible) f.mesh.visible = false;
      if (k >= 1 || failed) {
        f.dead = true;
        removeBossFxMesh(f);
        const idx = bossFx.indexOf(f);
        if (idx >= 0) bossFx.splice(idx, 1);
      }
    }
  } finally {
    bossFxUpdating = false;
  }
  trimBossFx();
}
function makeBossModel(m, g) {
  const extra = { orbit: null, aura: null, dome: null, flames: [] };
  if (m.kind === 'boss_lava') {
    const obs = 0x2b2426, obs2 = 0x3b3134, magma = 0xff6d00;
    g.add(voxel(1.1, 0.9, 1.1, obs, -0.75, 0.45, 0));
    g.add(voxel(1.1, 0.9, 1.1, obs, 0.75, 0.45, 0));
    g.add(voxel(2.6, 1.9, 1.8, obs2, 0, 1.85, 0));
    const core = voxel(0.9, 0.9, 0.12, magma, 0, 1.9, 0.92); core.material = new THREE.MeshLambertMaterial({ color: magma, emissive: 0xff3d00, emissiveIntensity: 1.2 }); g.add(core);
    g.add(voxel(2.2, 0.25, 0.3, magma, 0, 1.15, 0.9));
    g.add(voxel(1.3, 1.1, 1.3, obs, 0, 3.35, 0.1));
    g.add(voxel(0.25, 0.22, 0.08, 0xffea00, -0.32, 3.45, 0.77));
    g.add(voxel(0.25, 0.22, 0.08, 0xffea00, 0.32, 3.45, 0.77));
    g.add(voxel(0.9, 1.9, 0.9, obs, -1.8, 1.9, 0));
    g.add(voxel(0.9, 1.9, 0.9, obs, 1.8, 1.9, 0));
    g.add(voxel(1.1, 1.0, 1.1, obs2, -1.85, 0.7, 0.1));
    g.add(voxel(1.1, 1.0, 1.1, obs2, 1.85, 0.7, 0.1));
    g.add(voxel(0.6, 0.7, 0.6, magma, -0.7, 2.95, -0.3));
    g.add(voxel(0.6, 0.7, 0.6, magma, 0.7, 2.95, -0.3));
    const aura = new THREE.Mesh(new THREE.RingGeometry(2.0, 2.7, 40), glowMat(0xff6d00, 0.55));
    aura.rotation.x = -Math.PI / 2; aura.position.y = 0.06; g.add(aura); extra.aura = aura;
    const ember = new THREE.PointLight(0xff6d00, 2.2, 12); ember.position.y = 2.2; g.add(ember);
  } else if (m.kind === 'boss_frost') {
    const ice = 0x9fe3ff, ice2 = 0x5cc8f5, deep = 0x1e6fa8;
    g.add(voxel(1.0, 1.0, 1.0, deep, -0.7, 0.5, 0));
    g.add(voxel(1.0, 1.0, 1.0, deep, 0.7, 0.5, 0));
    g.add(voxel(2.3, 2.1, 1.6, ice2, 0, 2.0, 0));
    g.add(voxel(1.2, 1.1, 1.2, ice, 0, 3.6, 0));
    g.add(voxel(0.22, 0.2, 0.08, 0xffffff, -0.3, 3.7, 0.62));
    g.add(voxel(0.22, 0.2, 0.08, 0xffffff, 0.3, 3.7, 0.62));
    g.add(voxel(0.7, 1.9, 0.7, ice2, -1.55, 2.0, 0));
    g.add(voxel(0.7, 1.9, 0.7, ice2, 1.55, 2.0, 0));
    for (const sx of [-1, 1]) { const sp = voxel(0.5, 1.5, 0.5, ice, sx * 1.0, 3.5, -0.2); sp.rotation.z = -sx * 0.45; g.add(sp); }
    // 漂浮冰霜王冠
    const crown = new THREE.Group(); crown.position.y = 4.75;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.75, 0.28), new THREE.MeshLambertMaterial({ color: 0xd8f6ff, emissive: 0x40c4ff, emissiveIntensity: 0.9 }));
      c.position.set(Math.cos(a) * 0.85, 0, Math.sin(a) * 0.85); crown.add(c);
    }
    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.06, 6, 32), glowMat(0x80e5ff, 0.9)); halo.rotation.x = Math.PI / 2; crown.add(halo);
    g.add(crown); extra.orbit = crown;
    const aura = new THREE.Mesh(new THREE.RingGeometry(FROST_AURA_VIS - 0.35, FROST_AURA_VIS, 64), glowMat(0x40c4ff, 0.45));
    aura.rotation.x = -Math.PI / 2; aura.position.y = 0.05; g.add(aura); extra.aura = aura;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(3.3, 24, 16), new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.26, blending: THREE.AdditiveBlending, depthWrite: false }));
    dome.position.y = 2.2; dome.visible = false; g.add(dome); extra.dome = dome;
    const domeWire = new THREE.Mesh(new THREE.SphereGeometry(3.34, 14, 9), new THREE.MeshBasicMaterial({ color: 0xa5f3fc, transparent: true, opacity: 0.22, wireframe: true, depthWrite: false }));
    dome.add(domeWire);
  } else {
    const robe = 0x3b1d63, robe2 = 0x5b2a91, dark = 0x1d1033;
    g.add(voxel(2.0, 2.6, 1.5, robe, 0, 1.9, 0));
    g.add(voxel(2.3, 0.5, 1.8, dark, 0, 0.75, 0));
    g.add(voxel(1.1, 1.0, 1.1, robe2, 0, 3.7, 0));
    g.add(voxel(1.3, 0.35, 1.3, dark, 0, 4.3, 0));
    g.add(voxel(0.24, 0.2, 0.08, 0xe9d5ff, -0.28, 3.75, 0.57));
    g.add(voxel(0.24, 0.2, 0.08, 0xe9d5ff, 0.28, 3.75, 0.57));
    g.add(voxel(0.6, 1.6, 0.6, robe2, -1.35, 2.3, 0.1));
    g.add(voxel(0.6, 1.6, 0.6, robe2, 1.35, 2.3, 0.1));
    const staff = voxel(0.16, 3.6, 0.16, 0x2a1a40, 1.75, 2.2, 0.5); g.add(staff);
    const orb = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 0.5), new THREE.MeshLambertMaterial({ color: 0xc084fc, emissive: 0xa855f7, emissiveIntensity: 1.4 }));
    orb.position.set(1.75, 4.2, 0.5); orb.rotation.y = Math.PI / 4; g.add(orb);
    const orbit = new THREE.Group(); orbit.position.y = 2.6;
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.45), new THREE.MeshLambertMaterial({ color: 0x7e22ce, emissive: 0xa855f7, emissiveIntensity: 0.8 }));
      c.position.set(Math.cos(a) * 2.2, (i % 2) * 0.6 - 0.3, Math.sin(a) * 2.2); c.rotation.set(a, a, 0); orbit.add(c);
    }
    g.add(orbit); extra.orbit = orbit;
    const aura = new THREE.Mesh(new THREE.RingGeometry(1.8, 2.4, 40), glowMat(0xa855f7, 0.55));
    aura.rotation.x = -Math.PI / 2; aura.position.y = 0.06; g.add(aura); extra.aura = aura;
  }
  g.scale.setScalar(1.0);
  return extra;
}
const FROST_AURA_VIS = 8.5;

// 頂部 Boss 血條
const bossHud = document.createElement('div');
bossHud.id = 'bossHud'; bossHud.className = 'hidden';
document.body.appendChild(bossHud);
const bossBanner = document.createElement('div');
bossBanner.id = 'bossBanner'; bossBanner.className = 'hidden';
document.body.appendChild(bossBanner);
let bossBannerTimer = 0;
// ---------- Boss 進場 WARNING 電影感警告條（約 2.4 秒，自動淡出、不擋點擊） ----------
const bossWarn = document.createElement('div');
bossWarn.id = 'bossWarn'; bossWarn.className = 'hidden';
bossWarn.innerHTML = '<div class="bwStripe"></div><div class="bwBody"><div class="bwTitle">⚠️ WARNING</div><div class="bwName"></div><div class="bwSub"></div></div><div class="bwStripe"></div>';
document.body.appendChild(bossWarn);
let bossWarnTimer = 0;
function showBossWarning(d, wave) {
  bossWarn.style.setProperty('--wc', d.color || '#ff5722');
  bossWarn.querySelector('.bwName').textContent = (d.icon ? d.icon + ' ' : '') + d.name + ' 來襲！' + (wave ? '（第 ' + wave + ' 波）' : '');
  bossWarn.querySelector('.bwSub').textContent = d.skill + '・' + d.skillTag;
  bossWarn.classList.remove('hidden');
  bossWarn.classList.remove('play'); void bossWarn.offsetWidth; bossWarn.classList.add('play');
  clearTimeout(bossWarnTimer);
  bossWarnTimer = setTimeout(() => bossWarn.classList.add('hidden'), 2400);
}
const coreVignette = document.createElement('div');
coreVignette.id = 'coreVignette';
document.body.appendChild(coreVignette);
let coreVignetteTimer = 0;
function flashCoreVignette() {
  coreVignette.classList.remove('on'); void coreVignette.offsetWidth; coreVignette.classList.add('on');
  clearTimeout(coreVignetteTimer);
  coreVignetteTimer = setTimeout(() => coreVignette.classList.remove('on'), 480);
}
function showBossBanner(html, color, ms = 3800) {
  bossBanner.innerHTML = html;
  bossBanner.style.setProperty('--bc', color || '#ff5722');
  bossBanner.classList.remove('hidden');
  bossBanner.classList.remove('pop'); void bossBanner.offsetWidth; bossBanner.classList.add('pop');
  clearTimeout(bossBannerTimer);
  bossBannerTimer = setTimeout(() => bossBanner.classList.add('hidden'), ms);
}
const bossState = new Map(); // id -> latest mob data
let _lastBossHudSig = '';
function updateBossHud() {
  const list = [...bossState.values()].filter((b) => mobViews.has(b.id) || b.alive !== false);
  if (!list.length || !me.id) { if (_lastBossHudSig !== '') { _lastBossHudSig = ''; bossHud.classList.add('hidden'); } return; }
  const bSig = list.map((b) => b.id + ':' + Math.round(b.hp) + ':' + Math.round(b.shield || 0)).join('|');
  if (bSig === _lastBossHudSig) return;
  _lastBossHudSig = bSig;
  list.sort((a, b) => (a.wave || 0) - (b.wave || 0));
  bossHud.innerHTML = list.map((b, i) => {
    const d = bossUiDef(b.kind);
    const ratio = Math.max(0, Math.min(1, b.hp / b.maxHp));
    const sh = b.shieldMax > 0 && b.shield > 0;
    return '<div class="bossRow' + (i ? ' mini' : '') + '" style="--bc:' + d.color + '">'
      + '<div class="bossName"><span class="bossBadge">BOSS</span><span>' + d.icon + ' BOSS・' + d.name + (b.tier > 1 ? ' <small>輪迴 ' + b.tier + '</small>' : '') + '</span><span class="bossWave">第 ' + (b.wave || '?') + ' 波</span><span class="bossSkill">' + d.skillTag + '</span></div>'
      + '<div class="bossBar"><div class="bossFill" style="width:' + (ratio * 100).toFixed(1) + '%"></div><b>' + Math.max(0, Math.round(b.hp)).toLocaleString() + ' / ' + Math.round(b.maxHp).toLocaleString() + '</b></div>'
      + (sh ? '<div class="bossShield"><div class="bossShieldFill" style="width:' + (Math.min(1, b.shield / b.shieldMax) * 100).toFixed(1) + '%"></div><b>❄ 極寒護盾 ' + Math.round(b.shield).toLocaleString() + ' / ' + Math.round(b.shieldMax).toLocaleString() + '</b></div>' : '')
      + '</div>';
  }).join('');
  bossHud.classList.remove('hidden');
}

// 砲台麻痺 / 寒霜狀態指示
const towerFxState = new Map();
function applyTowerFx(list) {
  towerFxState.clear();
  for (const [id, st, fr] of list || []) towerFxState.set(id, { stun: !!st, frost: !!fr });
  for (const [id, tv] of towerViews) {
    const fx = towerFxState.get(id) || { stun: false, frost: false };
    if (fx.stun && !tv.stunFx) {
      const s = new THREE.Group();
      for (let i = 0; i < 3; i++) {
        const sp = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xfff176 : 0xffab40 }));
        const a = (i / 3) * Math.PI * 2; sp.position.set(Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55); sp.rotation.set(a, a, 0); s.add(sp);
      }
      s.position.y = 3.9; tv.group.add(s); tv.stunFx = s;
    } else if (!fx.stun && tv.stunFx) { tv.group.remove(tv.stunFx); disposeObject3D(tv.stunFx); tv.stunFx = null; }
    if (fx.frost && !tv.frostFx) {
      const r = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.1, 6, 28), glowMat(0x40c4ff, 0.85));
      r.rotation.x = Math.PI / 2; r.position.y = 0.12; tv.group.add(r); tv.frostFx = r;
    } else if (!fx.frost && tv.frostFx) { tv.group.remove(tv.frostFx); disposeObject3D(tv.frostFx); tv.frostFx = null; }
    tv.stunned = fx.stun; tv.frosted = fx.frost;
  }
}

const NEW_BOSS_UI = { sky_boss_sovereign: { kind: 'sky_boss_sovereign', name: '蒼穹翼皇', icon: '☁️', color: '#7dd3fc', hex: 0x7dd3fc, skill: '翼皇護盾', skillTag: '護盾・召喚雲靈' }, magma_boss_overlord: { kind: 'magma_boss_overlord', name: '煉獄熔岩霸主', icon: '🔥', color: '#fb923c', hex: 0xff5722, skill: '岩漿召喚', skillTag: '召喚火星小鬼・熔核加速' } };
const bossUiDef = (k) => BOSS_DEFS[k] || NEW_BOSS_UI[k] || BOSS_DEFS.boss_lava;
const isNewBossKindClient = (k) => k === 'sky_boss_sovereign' || k === 'magma_boss_overlord';
function makeNewBossModel(m, g) {
  const extra = { orbit: null, aura: null, dome: null, flames: [] };
  const res = buildNewMobModel(m, g) || {};
  extra.dome = res.shieldDome || null;
  const nt = NEW_MOB_TYPES[m.kind];
  if (nt && nt.faction === 'sky') { const body = new THREE.Group(); while (g.children.length) body.add(g.children[0]); body.position.y = nt.hover || 0.6; g.add(body); extra.body = body; extra.wingL = body.userData.wingL; extra.wingR = body.userData.wingR; }
  return extra;
}
function makeMob(m) {
  const g = new THREE.Group();
  const emBox = (w, h, d, c, x, y, z, ei = 0.85) => {
    const mesh = new THREE.Mesh(boxGeo, new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: ei }));
    mesh.scale.set(w, h, d); mesh.position.set(x, y, z); g.add(mesh); return mesh;
  };
  let shieldDome = null;
  if (isRacialMobKind(m.kind)) {
    const body = new THREE.Group();
    const res = buildRacialMobModel(THREE, m.kind, body) || {};
    shieldDome = res.shieldDome || null;
    if (shieldDome) shieldDome.visible = (m.shield || 0) > 0;
    g.add(body);
    let shadowDisc = null;
    const rDef = RACIAL_MOBS[m.kind];
    if (rDef && rDef.flying) {
      shadowDisc = new THREE.Mesh(
        new THREE.CircleGeometry(m.boss ? 1.15 : 0.62, 16),
        new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.28, depthWrite: false })
      );
      shadowDisc.rotation.x = -Math.PI / 2;
      shadowDisc.position.y = FLOOR_Y + 0.05 - (m.y || FLOOR_Y);
      g.add(shadowDisc);
    }
    const bar = makeHpBar();
    bar.position.y = (res.height || 2.0) + (m.boss ? 0.85 : 0.45);
    bar.scale.set(m.boss ? 1.65 : 1.05, m.boss ? 1.35 : 1.05, 1);
    g.add(bar);
    const emissiveMats = [];
    g.traverse((o) => { if (o.isMesh && o.material && o.material.emissive) emissiveMats.push(o.material); });
    scene.add(g);
    return {
      group: g, body, hoverY: 0, bar, shieldDome, shadowDisc,
      kind: m.kind, racialMob: true, race: rDef ? rDef.race : null, boss: !!m.boss,
      wingL: res.wingL || null, wingR: res.wingR || null,
      emissiveMats, lastTint: 0, shield: m.shield || 0, shieldMax: m.shieldMax || 0,
      altitudeState: m.altitudeState || null, burrowed: !!m.burrowed,
      target: new THREE.Vector3(m.x, m.y, m.z), flash: 0, alive: m.alive !== false, bob: Math.random() * 6, slowed: false,
    };
  }
  if (NEW_MOB_TYPES[m.kind] && !m.boss) {
    const res = buildNewMobModel(m, g) || {};
    shieldDome = res.shieldDome || null;
    const nt = NEW_MOB_TYPES[m.kind];
    const hoverY = nt.faction === 'sky' ? (nt.hover || 0.6) : 0;
    const body = new THREE.Group();
    while (g.children.length) body.add(g.children[0]);
    body.position.y = hoverY;
    g.add(body);
    if (nt.faction === 'sky') {
      const sh = new THREE.Mesh(new THREE.CircleGeometry(0.55, 16), new THREE.MeshBasicMaterial({ color: 0x0c4a6e, transparent: true, opacity: 0.22, depthWrite: false }));
      sh.rotation.x = -Math.PI / 2; sh.position.y = 0.04; sh.scale.set(1.2, 0.8, 1); g.add(sh);
    }
    const big = ['sky_cloudwhale', 'sky_stormbird', 'magma_golem', 'magma_warden', 'magma_juggernaut'].includes(m.kind);
    const bar = makeHpBar(); bar.position.y = (big ? 3.2 : m.kind === 'magma_bit' ? 1.5 : 2.45) + hoverY; bar.scale.set(1.08, 1.08, 1); g.add(bar);
    const emissiveMats = [];
    g.traverse((o) => { if (o.isMesh && o.material && o.material.emissive) emissiveMats.push(o.material); });
    scene.add(g);
    return { group: g, body, hoverY, bar, shieldDome, kind: m.kind, newMob: true, faction: nt.faction, wingL: body.userData.wingL || g.userData.wingL || null, wingR: body.userData.wingR || g.userData.wingR || null, emissiveMats, lastTint: 0, shield: m.shield || 0, shieldMax: m.shieldMax || 0, target: new THREE.Vector3(m.x, m.y, m.z), flash: 0, alive: m.alive !== false, bob: Math.random() * 6, slowed: false };
  }
  if (m.boss) {
    const extra = isNewBossKindClient(m.kind) ? makeNewBossModel(m, g) : makeBossModel(m, g);
    const bar = makeHpBar(); bar.position.y = 5.9; bar.scale.set(2.3, 1.5, 1); g.add(bar);
    const emissiveMats = [];
    g.traverse((o) => { if (o.isMesh && o.material && o.material.emissive) emissiveMats.push(o.material); });
    scene.add(g);
    return { group: g, bar, kind: m.kind, boss: true, extra, emissiveMats, lastTint: 0, shield: m.shield || 0, shieldMax: m.shieldMax || 0, target: new THREE.Vector3(m.x, m.y, m.z), flash: 0, alive: m.alive !== false, bob: Math.random() * 6, slowed: false };
  }
  if (m.kind === 'golden_slime') {
    const body = voxel(1.24, 0.88, 1.24, 0xfacc15, 0, 0.44, 0);
    body.material.emissive = new THREE.Color(0xca8a04); body.material.emissiveIntensity = 0.55;
    g.add(body);
    emBox(0.62, 0.48, 0.62, 0xfef08a, 0, 0.46, 0, 1.1);
    const cap = voxel(0.84, 0.38, 0.84, 0xfde047, 0, 1.02, 0);
    cap.material.emissive = new THREE.Color(0xeab308); cap.material.emissiveIntensity = 0.45;
    g.add(cap);
    // 金色小皇冠
    emBox(0.56, 0.16, 0.56, 0xfef9c3, 0, 1.32, 0, 1.1);
    emBox(0.14, 0.24, 0.14, 0xfde047, -0.2, 1.48, 0, 1.0);
    emBox(0.14, 0.30, 0.14, 0xfef08a, 0, 1.52, 0, 1.2);
    emBox(0.14, 0.24, 0.14, 0xfde047, 0.2, 1.48, 0, 1.0);
    g.add(voxel(0.15, 0.18, 0.06, 0x111111, -0.24, 0.56, 0.63));
    g.add(voxel(0.15, 0.18, 0.06, 0x111111, 0.24, 0.56, 0.63));
  } else if (m.kind === 'slime') {
    const body = voxel(1.14, 0.82, 1.14, 0xd946ef, 0, 0.42, 0);
    body.material.transparent = true; body.material.opacity = 0.78;
    g.add(body);
    emBox(0.54, 0.42, 0.54, 0xf0abfc, 0, 0.42, 0, 0.55); // 發光內核
    const cap = voxel(0.76, 0.34, 0.76, 0xe879f9, 0, 0.96, 0);
    cap.material.transparent = true; cap.material.opacity = 0.85;
    g.add(cap);
    g.add(voxel(0.18, 0.14, 0.18, 0xfdf4ff, 0.24, 0.82, 0.24)); // 光澤泡
    g.add(voxel(0.14, 0.18, 0.06, 0x111111, -0.22, 0.52, 0.57));
    g.add(voxel(0.14, 0.18, 0.06, 0x111111, 0.22, 0.52, 0.57));
  } else if (m.kind === 'golem') {
    g.add(voxel(1.26, 1.12, 0.94, 0x71717a, 0, 1.16, 0));
    g.add(voxel(1.36, 0.32, 0.98, 0x52525b, 0, 1.62, 0)); // 石肩甲
    g.add(voxel(0.55, 0.16, 0.45, 0x4d7c0f, -0.45, 1.8, 0.1)); // 苔蘚
    g.add(voxel(0.74, 0.62, 0.72, 0x8d8f96, 0, 2.04, 0));
    emBox(0.14, 0.12, 0.06, 0xff7043, -0.17, 2.08, 0.37, 0.95);
    emBox(0.14, 0.12, 0.06, 0xff7043, 0.17, 2.08, 0.37, 0.95);
    g.add(voxel(0.44, 1.06, 0.48, 0x6b6d73, -0.86, 1.1, 0));
    g.add(voxel(0.44, 1.06, 0.48, 0x6b6d73, 0.86, 1.1, 0));
    g.add(voxel(0.44, 0.62, 0.52, 0x52525b, -0.34, 0.31, 0));
    g.add(voxel(0.44, 0.62, 0.52, 0x52525b, 0.34, 0.31, 0));
    emBox(0.34, 0.34, 0.12, 0x38bdf8, 0, 1.18, 0.48, 0.95); // 符文胸核
  } else if (m.kind === 'wyvern') {
    g.add(voxel(0.98, 0.68, 1.4, 0x7e22ce, 0, 0.65, 0));
    g.add(voxel(0.22, 0.26, 1.1, 0xd946ef, 0, 1.06, -0.05)); // 背脊棘刺
    g.add(voxel(0.66, 0.54, 0.72, 0xa21caf, 0, 0.94, 0.8));
    g.add(voxel(0.14, 0.34, 0.14, 0xfef08a, -0.24, 1.32, 0.62)); // 龍角
    g.add(voxel(0.14, 0.34, 0.14, 0xfef08a, 0.24, 1.32, 0.62));
    emBox(0.15, 0.14, 0.08, 0xfacc15, -0.19, 1.02, 1.16, 1.0);
    emBox(0.15, 0.14, 0.08, 0xfacc15, 0.19, 1.02, 1.16, 1.0);
    g.add(voxel(0.32, 0.24, 1.0, 0x581c87, 0, 0.55, -1.0));
    const wingL = new THREE.Group(); wingL.position.set(-0.5, 0.82, 0.05);
    wingL.add(voxel(1.55, 0.1, 0.86, 0xe879f9, -0.78, 0, 0));
    wingL.add(voxel(1.5, 0.16, 0.14, 0x6b21a8, -0.75, 0.04, 0.38));
    const wingR = new THREE.Group(); wingR.position.set(0.5, 0.82, 0.05);
    wingR.add(voxel(1.55, 0.1, 0.86, 0xe879f9, 0.78, 0, 0));
    wingR.add(voxel(1.5, 0.16, 0.14, 0x6b21a8, 0.75, 0.04, 0.38));
    g.add(wingL, wingR);
    g.userData.wingL = wingL; g.userData.wingR = wingR;
  } else if (m.kind === 'thorn_boar') {
    // 🌿 荊棘野豬：厚實棕體 + 翠綠荊棘背甲 + 象牙獠牙
    g.add(voxel(0.96, 0.68, 1.32, 0x7c4a26, 0, 0.62, 0));
    g.add(voxel(0.76, 0.22, 1.05, 0x4d7c0f, 0, 1.02, -0.05)); // 荊棘背甲
    for (const sz of [-0.36, 0.0, 0.34]) {
      g.add(voxel(0.14, 0.34, 0.14, 0x84cc16, -0.18, 1.2, sz));
      g.add(voxel(0.14, 0.34, 0.14, 0x84cc16, 0.18, 1.2, sz));
    }
    g.add(voxel(0.72, 0.56, 0.52, 0x9a5b2e, 0, 0.72, 0.78)); // 頭
    g.add(voxel(0.42, 0.28, 0.22, 0xd97706, 0, 0.6, 1.08));  // 鼻
    g.add(voxel(0.11, 0.28, 0.11, 0xfef3c7, -0.26, 0.66, 1.12)); // 左獠牙
    g.add(voxel(0.11, 0.28, 0.11, 0xfef3c7, 0.26, 0.66, 1.12));  // 右獠牙
    emBox(0.11, 0.11, 0.06, 0xef4444, -0.22, 0.84, 1.04, 0.9);
    emBox(0.11, 0.11, 0.06, 0xef4444, 0.22, 0.84, 1.04, 0.9);
    for (const [lx, lz] of [[-0.32, 0.42], [0.32, 0.42], [-0.32, -0.42], [0.32, -0.42]]) g.add(voxel(0.22, 0.36, 0.22, 0x451a03, lx, 0.18, lz));
  } else if (m.kind === 'wind_sprite') {
    // 🍃 疾風精靈：青翠發光菱核 + 雙風翼 + 底環
    emBox(0.56, 0.78, 0.56, 0x2dd4bf, 0, 1.05, 0, 0.75);
    g.add(voxel(0.36, 0.36, 0.36, 0x99f6e4, 0, 1.56, 0));
    emBox(0.1, 0.12, 0.06, 0xffffff, -0.1, 1.16, 0.3, 1.0);
    emBox(0.1, 0.12, 0.06, 0xffffff, 0.1, 1.16, 0.3, 1.0);
    const wingL = new THREE.Group(); wingL.position.set(-0.32, 1.18, 0);
    wingL.add(voxel(0.75, 0.1, 0.34, 0x99f6e4, -0.38, 0, 0));
    const wingR = new THREE.Group(); wingR.position.set(0.32, 1.18, 0);
    wingR.add(voxel(0.75, 0.1, 0.34, 0x99f6e4, 0.38, 0, 0));
    g.add(wingL, wingR);
    g.userData.wingL = wingL; g.userData.wingR = wingR;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.05, 6, 16), new THREE.MeshBasicMaterial({ color: 0x5eead4, transparent: true, opacity: 0.75 }));
    ring.rotation.x = Math.PI / 2; ring.position.y = 0.48; g.add(ring);
  } else if (m.kind === 'frost_wolf') {
    // ❄️ 霜牙冰狼：敏捷冰藍狼身 + 霜白鬃毛 + 尖耳
    g.add(voxel(0.64, 0.54, 1.28, 0x7dd3fc, 0, 0.68, 0));
    g.add(voxel(0.76, 0.42, 0.46, 0xe0f2fe, 0, 0.86, 0.35)); // 霜白鬃毛
    g.add(voxel(0.52, 0.46, 0.56, 0xbae6fd, 0, 1.06, 0.76)); // 狼頭
    g.add(voxel(0.28, 0.22, 0.3, 0xe0f2fe, 0, 0.96, 1.12));  // 狼吻
    g.add(voxel(0.14, 0.28, 0.12, 0x38bdf8, -0.18, 1.4, 0.68)); // 尖耳
    g.add(voxel(0.14, 0.28, 0.12, 0x38bdf8, 0.18, 1.4, 0.68));
    emBox(0.1, 0.1, 0.05, 0x0284c7, -0.15, 1.12, 1.05, 1.0);
    emBox(0.1, 0.1, 0.05, 0x0284c7, 0.15, 1.12, 1.05, 1.0);
    g.add(voxel(0.22, 0.24, 0.62, 0xe0f2fe, 0, 0.86, -0.82)); // 狼尾
    for (const [lx, lz] of [[-0.22, 0.45], [0.22, 0.45], [-0.22, -0.45], [0.22, -0.45]]) g.add(voxel(0.16, 0.46, 0.16, 0x0ea5e9, lx, 0.23, lz));
  } else if (m.kind === 'ice_titan') {
    // 🧊 寒冰巨靈：冰晶重裝巨人 + 永凍護盾罩
    g.add(voxel(1.32, 1.18, 0.98, 0x0284c7, 0, 1.2, 0));
    g.add(voxel(1.42, 0.34, 1.02, 0x7dd3fc, 0, 1.72, 0));
    g.add(voxel(0.76, 0.66, 0.72, 0xbae6fd, 0, 2.12, 0));
    g.add(voxel(0.16, 0.4, 0.16, 0xe0f2fe, -0.24, 2.58, 0)); // 冰晶冠
    g.add(voxel(0.16, 0.48, 0.16, 0xe0f2fe, 0, 2.62, 0));
    g.add(voxel(0.16, 0.4, 0.16, 0xe0f2fe, 0.24, 2.58, 0));
    emBox(0.15, 0.12, 0.06, 0xffffff, -0.18, 2.16, 0.38, 1.0);
    emBox(0.15, 0.12, 0.06, 0xffffff, 0.18, 2.16, 0.38, 1.0);
    emBox(0.42, 0.42, 0.14, 0xe0f2fe, 0, 1.22, 0.5, 1.0); // 冰核
    g.add(voxel(0.46, 1.1, 0.5, 0x38bdf8, -0.9, 1.16, 0));
    g.add(voxel(0.46, 1.1, 0.5, 0x38bdf8, 0.9, 1.16, 0));
    g.add(voxel(0.46, 0.64, 0.52, 0x0369a1, -0.36, 0.32, 0));
    g.add(voxel(0.46, 0.64, 0.52, 0x0369a1, 0.36, 0.32, 0));
    shieldDome = new THREE.Mesh(new THREE.SphereGeometry(1.55, 14, 10), new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.26, wireframe: true }));
    shieldDome.position.y = 1.3; shieldDome.visible = (m.shield || 0) > 0; g.add(shieldDome);
  } else if (m.kind === 'magma_imp') {
    // 🔥 熔岩小鬼：赤紅小惡魔 + 雙角 + 發光熔岩胸紋
    g.add(voxel(0.62, 0.62, 0.44, 0xdc2626, 0, 0.78, 0));
    emBox(0.28, 0.32, 0.12, 0xfb923c, 0, 0.8, 0.22, 0.95);
    g.add(voxel(0.54, 0.48, 0.52, 0xef4444, 0, 1.32, 0));
    g.add(voxel(0.12, 0.34, 0.12, 0xfb923c, -0.22, 1.66, 0.04)); // 魔角
    g.add(voxel(0.12, 0.34, 0.12, 0xfb923c, 0.22, 1.66, 0.04));
    emBox(0.12, 0.1, 0.05, 0xfef08a, -0.14, 1.34, 0.27, 1.0);
    emBox(0.12, 0.1, 0.05, 0xfef08a, 0.14, 1.34, 0.27, 1.0);
    g.add(voxel(0.18, 0.44, 0.2, 0xb91c1c, -0.42, 0.82, 0));
    g.add(voxel(0.18, 0.44, 0.2, 0xb91c1c, 0.42, 0.82, 0));
    g.add(voxel(0.22, 0.38, 0.24, 0x7f1d1d, -0.16, 0.2, 0));
    g.add(voxel(0.22, 0.38, 0.24, 0x7f1d1d, 0.16, 0.2, 0));
    emBox(0.14, 0.14, 0.45, 0xf97316, 0, 0.62, -0.36, 0.9); // 火焰尾
  } else if (m.kind === 'obsidian_knight') {
    // 🛡️ 黑曜石騎士：深紫黑曜重甲 + 熔岩面甲 + 巨盾 + 烈焰大劍
    g.add(voxel(1.16, 1.1, 0.86, 0x1e1b4b, 0, 1.18, 0));
    g.add(voxel(1.36, 0.32, 0.92, 0x312e81, 0, 1.64, 0)); // 肩甲
    emBox(0.22, 0.52, 0.1, 0xf97316, 0, 1.2, 0.44, 0.95); // 胸前熔岩縫
    g.add(voxel(0.68, 0.64, 0.68, 0x1e1b4b, 0, 2.06, 0)); // 頭盔
    emBox(0.46, 0.12, 0.08, 0xf97316, 0, 2.06, 0.35, 1.0); // 烈焰面甲縫
    g.add(voxel(0.14, 0.42, 0.14, 0x6366f1, -0.28, 2.48, 0)); // 頭盔雙角
    g.add(voxel(0.14, 0.42, 0.14, 0x6366f1, 0.28, 2.48, 0));
    g.add(voxel(0.38, 0.96, 0.42, 0x312e81, -0.78, 1.14, 0));
    g.add(voxel(0.16, 1.18, 0.78, 0x334155, -1.04, 1.1, 0.18)); // 黑曜巨盾
    g.add(voxel(0.38, 0.96, 0.42, 0x312e81, 0.78, 1.14, 0));
    emBox(0.14, 0.16, 1.55, 0xf97316, 0.84, 1.16, 0.85, 0.95); // 烈焰大劍
    g.add(voxel(0.42, 0.62, 0.48, 0x0f172a, -0.3, 0.31, 0));
    g.add(voxel(0.42, 0.62, 0.48, 0x0f172a, 0.3, 0.31, 0));
  } else if (m.kind === 'void_wisp') {
    // 🌌 虛空幽魂：浮空暗紫能量核 + 雙翼 + 虛空護盾罩
    g.add(voxel(0.76, 0.96, 0.76, 0x581c87, 0, 0.68, 0));
    emBox(0.46, 0.56, 0.46, 0xa855f7, 0, 0.72, 0.18, 0.95);
    emBox(0.12, 0.14, 0.06, 0xffffff, -0.14, 0.84, 0.42, 1.0);
    emBox(0.12, 0.14, 0.06, 0xffffff, 0.14, 0.84, 0.42, 1.0);
    const wingL = new THREE.Group(); wingL.position.set(-0.42, 0.8, 0);
    wingL.add(voxel(0.88, 0.12, 0.44, 0xc084fc, -0.44, 0, 0));
    const wingR = new THREE.Group(); wingR.position.set(0.42, 0.8, 0);
    wingR.add(voxel(0.88, 0.12, 0.44, 0xc084fc, 0.44, 0, 0));
    g.add(wingL, wingR);
    g.userData.wingL = wingL; g.userData.wingR = wingR;
    shieldDome = new THREE.Mesh(new THREE.SphereGeometry(1.12, 12, 8), new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.28, wireframe: true }));
    shieldDome.position.y = 0.72; shieldDome.visible = (m.shield || 0) > 0; g.add(shieldDome);
  } else {
    // 哥布林：強化皮甲腰帶、耳飾與鋼鐵匕首
    g.add(voxel(0.64, 0.62, 0.42, 0x8b5a2b, 0, 0.76, 0));
    g.add(voxel(0.66, 0.1, 0.44, 0x3f2305, 0, 0.56, 0)); // 腰帶
    g.add(voxel(0.16, 0.12, 0.08, 0xfacc15, 0, 0.56, 0.24)); // 扣環
    g.add(voxel(0.52, 0.46, 0.5, 0x6aa84f, 0, 1.3, 0));
    g.add(voxel(0.12, 0.32, 0.12, 0x6aa84f, -0.28, 1.56, 0));
    g.add(voxel(0.12, 0.32, 0.12, 0x6aa84f, 0.28, 1.56, 0));
    emBox(0.1, 0.1, 0.05, 0xff3333, -0.12, 1.32, 0.26, 0.9);
    emBox(0.1, 0.1, 0.05, 0xff3333, 0.12, 1.32, 0.26, 0.9);
    g.add(voxel(0.2, 0.42, 0.22, 0x6aa84f, -0.42, 0.8, 0));
    g.add(voxel(0.2, 0.42, 0.22, 0x6aa84f, 0.42, 0.8, 0));
    g.add(voxel(0.22, 0.36, 0.24, 0x4a3520, -0.16, 0.18, 0));
    g.add(voxel(0.22, 0.36, 0.24, 0x4a3520, 0.16, 0.18, 0));
    g.add(voxel(0.08, 0.1, 0.72, 0xcbd5e1, 0.46, 0.76, 0.34));
  }
  const barY = (m.kind === 'slime' || m.kind === 'golden_slime') ? 1.95 : (m.kind === 'golem' || m.kind === 'ice_titan' || m.kind === 'obsidian_knight') ? 3.0 : 2.25;
  const bar = makeHpBar(); bar.position.y = barY; bar.scale.set(1.08, 1.08, 1); g.add(bar);
  const emissiveMats = [];
  g.traverse((o) => { if (o.isMesh && o.material && o.material.emissive) emissiveMats.push(o.material); });
  scene.add(g);
  return { group: g, bar, shieldDome, kind: m.kind, flying: !!m.flying, wingL: g.userData.wingL || null, wingR: g.userData.wingR || null, emissiveMats, lastTint: 0, shield: m.shield || 0, shieldMax: m.shieldMax || 0, target: new THREE.Vector3(m.x, m.y, m.z), flash: 0, alive: m.alive !== false, bob: Math.random() * 6, slowed: false };
}

// ---------------- towers ----------------
const towerViews = new Map();
const _towerMuzzleVec = new THREE.Vector3();
function getTowerMuzzlePos(tv, targetPos) {
  if (!tv || !tv.muzzles || !tv.muzzles.length) return null;
  // 20261224 方案 1：不再於開火瞬間把砲頭瞬移轉向目標，改由伺服器同步的 yaw/pitch 平滑轉頭
  tv.group.updateMatrixWorld(true);
  const idx = (tv.muzzleIdx || 0) % tv.muzzles.length;
  tv.muzzleIdx = (idx + 1) % tv.muzzles.length;
  tv.muzzles[idx].getWorldPosition(_towerMuzzleVec);
  return { x: _towerMuzzleVec.x, y: _towerMuzzleVec.y, z: _towerMuzzleVec.z };
}
// 新防禦塔共用幾何與材質（所有同型塔共用，避免額外 draw 資源與 WebGL 洩漏）
const TOWER_FX_GEO = {
  lens: new THREE.BoxGeometry(0.2, 0.2, 0.06),
  auraCrystal: new THREE.OctahedronGeometry(0.62, 0),
  auraRing: new THREE.TorusGeometry(1.55, 0.07, 6, 28),
  teslaOrb: new THREE.BoxGeometry(0.62, 0.62, 0.62),
  teslaArc: new THREE.TorusGeometry(0.55, 0.05, 5, 16),
};
const TOWER_FX_MAT = {
  sniperLens: new THREE.MeshBasicMaterial({ color: 0xff5252 }),
  auraCrystal: new THREE.MeshLambertMaterial({ color: 0xfde68a, emissive: 0xf59e0b, emissiveIntensity: 0.75 }),
  auraRing: new THREE.MeshBasicMaterial({ color: 0xfcd34d, transparent: true, opacity: 0.75 }),
  teslaOrb: new THREE.MeshLambertMaterial({ color: 0x67e8f9, emissive: 0x06b6d4, emissiveIntensity: 0.9 }),
  teslaArc: new THREE.MeshBasicMaterial({ color: 0xa5f3fc, transparent: true, opacity: 0.85 }),
};
function makeTower(t) {
  const g = new THREE.Group();
  const head = new THREE.Group();
  let spikeGroup = null, flagMesh = null;
  const muzzles = [];
  const spinParts = [];
  const addMuzzle = (x, y, z) => { const m = new THREE.Object3D(); m.position.set(x, y, z); head.add(m); muzzles.push(m); };

  if (t.type === 'spikes') {
    // 地刺：平貼地板的鐵板 + 3×3 彈出尖刺
    const plate = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.12, 1.9), lambert(0x475569));
    plate.position.y = 0.06; plate.receiveShadow = true; g.add(plate);
    const border = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.06, 1.96), lambert(0x334155));
    border.position.y = 0.03; g.add(border);
    spikeGroup = new THREE.Group();
    const spMat = new THREE.MeshLambertMaterial({ color: 0xe2e8f0, emissive: 0x334155, emissiveIntensity: 0.25 });
    for (let sx = -0.55; sx <= 0.56; sx += 0.55) {
      for (let sz = -0.55; sz <= 0.56; sz += 0.55) {
        const sp = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.55, 4), spMat);
        sp.position.set(sx, 0.26, sz);
        sp.rotation.y = Math.PI / 4;
        spikeGroup.add(sp);
      }
    }
    head.add(spikeGroup);
    g.add(head);
  } else if (t.type === 'miner') {
    const mp = buildMinerTowerParts(g, head, t.branch || null);
    spinParts.push({ mesh: mp.drill, speed: 4.5, axis: 'y' });
    spinParts.push({ mesh: mp.halo, speed: 2.2, axis: 'z' });
    g.add(head);
    g.userData.minerParts = mp;
  } else if (t.type === 'summoner') {
    const sp = buildSummonerTowerParts(g, head, t.branch || null);
    spinParts.push({ mesh: sp.portal, speed: 2.0, axis: 'z' });
    spinParts.push({ mesh: sp.crystal, speed: 1.8, axis: 'y' });
    g.add(head);
    g.userData.summonerParts = sp;
  } else if (t.type === 'barracks') {
    // 英雄塔：體素小堡壘 + 城垛 + 旗幟
    const base = lambert(0x8d8f96);
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.35, 1.95), base); b.position.y = 0.18; b.castShadow = true; g.add(b);
    const wall = new THREE.Mesh(new THREE.BoxGeometry(1.55, 1.25, 1.55), lambert(0xb48a5a)); wall.position.y = 0.96; wall.castShadow = true; g.add(wall);
    const door = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.78, 0.12), lambert(0x2b1d12)); door.position.set(0, 0.72, 0.78); g.add(door);
    for (const [cx, cz] of [[-0.62, -0.62], [0.62, -0.62], [-0.62, 0.62], [0.62, 0.62]]) {
      const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.42), lambert(0x9ca3af));
      merlon.position.set(cx, 1.78, cz); merlon.castShadow = true; g.add(merlon);
    }
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.4, 0.1), lambert(0xe5e7eb)); pole.position.set(0, 2.28, 0); g.add(pole);
    flagMesh = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.45, 0.08), new THREE.MeshLambertMaterial({ color: 0xef4444, emissive: 0x7f1d1d, emissiveIntensity: 0.25 }));
    flagMesh.position.set(0.45, 2.68, 0); g.add(flagMesh);
    const emblem = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 0.1), lambert(0xfacc15)); emblem.position.set(0.42, 2.68, 0); g.add(emblem);
    head.position.y = 1.6;
    g.add(head);
  } else {
    const base = lambert(0x8d8f96), base2 = lambert(0x6f7178);
    for (let dx = -0.5; dx <= 0.5; dx += 1) for (let dz = -0.5; dz <= 0.5; dz += 1) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.5, 0.95), base); b.position.set(dx * 0.0 + dx, 0.25, dz); b.castShadow = true; g.add(b);
    }
    const ped = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.9, 1.2), base2); ped.position.y = 0.95; ped.castShadow = true; g.add(ped);
    head.position.y = 1.4;
    if (t.type === 'mg') {
      head.add(voxel(0.9, 0.55, 0.9, 0x37474f, 0, 0.3, 0));
      head.add(voxel(0.16, 0.16, 1.3, 0x263238, -0.2, 0.35, 0.8));
      head.add(voxel(0.16, 0.16, 1.3, 0x263238, 0.2, 0.35, 0.8));
      head.add(voxel(0.72, 0.14, 0.34, 0xffb300, 0, 0.62, -0.2));
      head.add(voxel(1.06, 0.42, 0.1, 0x475569, 0, 0.46, 0.46)); // 防彈護盾
      head.add(voxel(0.24, 0.24, 0.18, 0xf59e0b, -0.2, 0.35, 1.42));
      head.add(voxel(0.24, 0.24, 0.18, 0xf59e0b, 0.2, 0.35, 1.42));
      addMuzzle(-0.2, 0.35, 1.48);
      addMuzzle(0.2, 0.35, 1.48);
    } else if (t.type === 'ice') {
      head.position.y = 1.4;
      const ice = new THREE.MeshLambertMaterial({ color: 0x80deea, emissive: 0x00acc1, emissiveIntensity: 0.5 });
      const sp1 = new THREE.Mesh(new THREE.BoxGeometry(0.6, 1.5, 0.6), ice); sp1.position.y = 0.75; sp1.rotation.y = Math.PI / 4; head.add(sp1);
      const sp2 = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.5, 0.35), ice); sp2.position.y = 1.7; sp2.rotation.y = Math.PI / 4; head.add(sp2);
      head.add(voxel(0.25, 0.6, 0.25, 0x4dd0e1, 0.5, 0.4, 0));
      head.add(voxel(0.25, 0.6, 0.25, 0x4dd0e1, -0.5, 0.4, 0));
      const frostHalo = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.055, 6, 16), new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.8 }));
      frostHalo.rotation.x = Math.PI / 2; frostHalo.position.y = 1.05; head.add(frostHalo);
      spinParts.push({ mesh: frostHalo, speed: 1.5, axis: 'z' });
      spinParts.push({ mesh: sp1, speed: 0.6 });
      addMuzzle(0, 1.98, 0);
    } else if (t.type === 'sniper') {
      // 🎯 狙擊雷射塔：長管狙擊砲台＋發光能量鏡片
      head.add(voxel(0.95, 0.5, 1.0, 0x1e3a2f, 0, 0.25, -0.1));
      head.add(voxel(0.22, 0.22, 2.4, 0x263238, 0, 0.5, 1.0));
      head.add(voxel(0.34, 0.34, 0.22, 0x111827, 0, 0.5, 2.15));
      const lens = new THREE.Mesh(TOWER_FX_GEO.lens, TOWER_FX_MAT.sniperLens); lens.position.set(0, 0.5, 2.28); head.add(lens);
      head.add(voxel(0.26, 0.22, 0.8, 0x0f172a, 0, 0.86, -0.15));
      head.add(voxel(0.28, 0.12, 0.06, 0x38bdf8, 0, 0.86, 0.27));
      head.add(voxel(0.5, 0.1, 0.5, 0xef4444, 0, 0.54, -0.3));
      addMuzzle(0, 0.5, 2.32);
    } else if (t.type === 'aura') {
      // ✨ 光環輔助塔：浮空水晶能量塔＋地面旋轉發光輔助環
      head.add(voxel(0.8, 0.3, 0.8, 0x6d5f8f, 0, 0.15, 0));
      const cry = new THREE.Mesh(TOWER_FX_GEO.auraCrystal, TOWER_FX_MAT.auraCrystal); cry.position.y = 1.05; cry.rotation.y = Math.PI / 4; head.add(cry);
      const auraRing = new THREE.Mesh(TOWER_FX_GEO.auraRing, TOWER_FX_MAT.auraRing);
      auraRing.rotation.x = Math.PI / 2; auraRing.position.y = 0.08; g.add(auraRing);
      spinParts.push({ mesh: cry, speed: 0.9 });
      spinParts.push({ mesh: auraRing, speed: -0.6, axis: 'z' });
      addMuzzle(0, 1.05, 0);
    } else if (t.type === 'tesla') {
      // ⚡ 磁暴雷電塔：方塊特斯拉線圈＋頂端旋轉電弧球
      head.add(voxel(0.42, 1.5, 0.42, 0xb45309, 0, 0.75, 0));
      for (const [yy, ww] of [[0.35, 1.0], [0.75, 0.9], [1.15, 0.8]]) head.add(voxel(ww, 0.14, ww, 0x94a3b8, 0, yy, 0));
      const orb = new THREE.Mesh(TOWER_FX_GEO.teslaOrb, TOWER_FX_MAT.teslaOrb); orb.position.y = 1.85; head.add(orb);
      const arc = new THREE.Mesh(TOWER_FX_GEO.teslaArc, TOWER_FX_MAT.teslaArc); arc.position.y = 1.85; arc.rotation.x = Math.PI / 2; head.add(arc);
      spinParts.push({ mesh: orb, speed: 2.2 });
      spinParts.push({ mesh: arc, speed: 3.0, axis: 'z' });
      addMuzzle(0, 1.85, 0);
    } else if (t.type === 'sky_cannon') {
      // 🛰️ 天空砲：重型裝甲基座＋朝天發射管＋旋轉雷達盤
      head.add(voxel(1.05, 0.55, 1.05, 0x334155, 0, 0.28, 0));
      const tube = voxel(0.55, 1.55, 0.55, 0x0284c7, 0, 1.15, 0.08); tube.rotation.x = 0.22; head.add(tube);
      const lip = voxel(0.72, 0.22, 0.72, 0xf59e0b, 0, 1.88, 0.24); lip.rotation.x = 0.22; head.add(lip);
      const dish = voxel(0.65, 0.12, 0.45, 0x38bdf8, -0.55, 0.95, -0.35); head.add(dish);
      spinParts.push({ mesh: dish, speed: 1.8 });
      addMuzzle(0, 2.05, 0.26);
    } else if (t.type === 'flamethrower') {
      // 🔥 噴火槍：紅色燃料罐＋寬口火焰噴嘴＋引火橘光
      head.add(voxel(0.95, 0.6, 0.95, 0x57534e, 0, 0.3, 0));
      head.add(voxel(0.45, 0.75, 0.55, 0xdc2626, -0.36, 0.48, -0.25));
      head.add(voxel(0.45, 0.75, 0.55, 0xdc2626, 0.36, 0.48, -0.25));
      head.add(voxel(0.42, 0.34, 1.35, 0x292524, 0, 0.42, 0.78));
      head.add(voxel(0.58, 0.44, 0.24, 0xf97316, 0, 0.42, 1.48));
      addMuzzle(0, 0.42, 1.62);
    } else if (t.type === 'charm') {
      // 💜 迷惑塔：紫水晶基座＋浮空旋轉粉紫心靈稜晶＋魅惑光環
      head.add(voxel(0.85, 0.35, 0.85, 0x6b21a8, 0, 0.18, 0));
      const prism = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), new THREE.MeshLambertMaterial({ color: 0xf472b6, emissive: 0xd946ef, emissiveIntensity: 0.75 }));
      prism.position.y = 1.25; head.add(prism);
      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.06, 6, 20), new THREE.MeshBasicMaterial({ color: 0xf0abfc, transparent: true, opacity: 0.85 }));
      halo.position.y = 1.25; halo.rotation.x = Math.PI / 2; head.add(halo);
      spinParts.push({ mesh: prism, speed: 1.6 });
      spinParts.push({ mesh: halo, speed: -2.0, axis: 'z' });
      addMuzzle(0, 1.25, 0);
    } else {
      head.add(voxel(1.0, 0.6, 1.0, 0x4e342e, 0, 0.3, 0));
      const barrel = voxel(0.55, 0.55, 1.6, 0xd84315, 0, 0.55, 0.6); barrel.rotation.x = -0.35; head.add(barrel);
      head.add(voxel(0.68, 0.68, 0.22, 0x292524, 0, 0.82, 1.35));
      head.add(voxel(0.64, 0.64, 0.14, 0xf59e0b, 0, 0.68, 0.86)); // 銅製砲箍
      head.add(voxel(1.16, 0.32, 0.32, 0x57534e, 0, 0.26, 0.15)); // 砲架軸
      addMuzzle(0, 0.86, 1.48);
    }
    g.add(head);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.12, 2.12), lambert(0x334155)); trim.position.y = 0.5; g.add(trim);
    const trim2 = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.1, 1.36), lambert(0xcbd5e1)); trim2.position.y = 1.42; g.add(trim2);
    // 四角石柱加固細節
    for (const [cx, cz] of [[-0.92, -0.92], [0.92, -0.92], [-0.92, 0.92], [0.92, 0.92]]) {
      const pil = new THREE.Mesh(boxGeo, lambert(0x475569)); pil.scale.set(0.24, 0.66, 0.24); pil.position.set(cx, 0.33, cz); g.add(pil);
    }
  }

  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.25, 0.09, 6, 24), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 }));
  ring.rotation.x = Math.PI / 2; ring.position.y = t.type === 'spikes' ? 0.14 : 0.56; ring.visible = false; g.add(ring);
  const coreGem = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.34, 0.34), new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0x000000 }));
  coreGem.position.y = t.type === 'spikes' ? 0.22 : 1.05; coreGem.rotation.y = Math.PI / 4;
  if (t.type === 'spikes') coreGem.visible = false;
  g.add(coreGem);
  const badge = makeCapsuleLabel('Lv1', RARITIES[1].color); badge.position.y = t.type === 'spikes' ? 1.35 : 3.1; badge.scale.set(1.5, 0.47, 1); g.add(badge);
  g.position.set(t.x, t.y, t.z);
  head.rotation.y = t.yaw || 0;
  scene.add(g);
  if (!(TOWER_DEFS[t.type] && TOWER_DEFS[t.type].walkable)) blockCells.add(t.x + ',' + t.z);
  // 玩家顏色：塔底座（底板 / 基座環）顯示建造者顏色
  const ownerBase = new THREE.Mesh(new THREE.CylinderGeometry(t.type === 'spikes' ? 1.15 : 1.28, t.type === 'spikes' ? 1.2 : 1.34, 0.1, 20), new THREE.MeshLambertMaterial({ color: 0x8d8f96, emissive: 0x000000 }));
  ownerBase.position.y = 0.05; ownerBase.receiveShadow = true; g.add(ownerBase);
  const ownerRing = new THREE.Mesh(new THREE.TorusGeometry(t.type === 'spikes' ? 1.12 : 1.25, 0.07, 6, 28), new THREE.MeshBasicMaterial({ color: 0x8d8f96 }));
  ownerRing.rotation.x = Math.PI / 2; ownerRing.position.y = 0.11; g.add(ownerRing);
  // ⭐ Lv.5 分支外型：記住原版外觀零件，選分支後隱藏原版、改掛分支專屬模型
  const origParts = g.children.filter((c) => c !== ring && c !== coreGem && c !== badge && c !== ownerBase && c !== ownerRing);
  const tv = { origParts, origHead: head, origSpinParts: spinParts, origSpikeGroup: spikeGroup, origFlagMesh: flagMesh, origMuzzles: muzzles, branchModel: null, branchModelKey: null, id: t.id, group: g, head, ownerBase, ownerRing, ownerColor: '', type: t.type, ownerId: t.ownerId, ownerName: t.ownerName || '玩家', paidCost: t.paidCost || 0, gears: Array.isArray(t.gears) ? t.gears : [], yaw: t.yaw || 0, level: 0, ring, coreGem, badge, spinParts, spikeGroup, spikePop: 0, flagMesh, muzzles, muzzleIdx: 0 };
  applyTowerLook(tv, t);
  applyGlbTowerModel(tv);
  return tv;
}
// ⭐ 20261223ab 精細體素機槍塔（Cube World / MagicaVoxel 風格，取代 AI GLB 模型）：未選 Lv.5 分支時套用
// root 含固定底座（不轉），tv.head 指向旋轉砲塔 pivot，barrels 為後座力雙管，砲口掛在雙管上
function applyGlbTowerModel(tv) {
  if (!tv || !tv.origParts) return;
  const vKey = hasVoxelTurret(tv.type, tv.branch || null) ? tv.type + ':' + (tv.branch || '') : null;
  const want = !!vKey && !tv.branchModel;
  if (tv.glbModel && (!want || tv.glbModelKey !== vKey)) {
    tv.group.remove(tv.glbModel.root);
    tv.glbModel = null; tv.glbModelKey = null; // 幾何／材質為共用快取，不在這裡釋放
  }
  if (want && !tv.glbModel) {
    const inst = createVoxelTurretInstance(tv.type, tv.branch || null);
    if (inst) {
      tv.group.add(inst.root);
      tv.glbModel = inst; tv.glbModelKey = vKey;
      inst.pivot.rotation.y = tv.origHead.rotation.y;
      if (inst.pitchPivot) inst.pitchPivot.rotation.x = -(tv.pitch || 0);
    }
  }
  if (tv.glbModel) {
    for (const c of tv.origParts) c.visible = false;
    tv.coreGem.visible = false;
    tv.head = tv.glbModel.pivot;
    tv.muzzles = tv.glbModel.muzzles;
    tv.pitchPivot = tv.glbModel.pitchPivot || null;
    tv.spinParts = tv.glbModel.spinParts || [];
    tv.spikeGroup = tv.type === 'spikes' ? (tv.glbModel.spikeGroup || tv.origSpikeGroup) : tv.spikeGroup;
  } else if (!tv.branchModel) {
    for (const c of tv.origParts) c.visible = true;
    tv.head = tv.origHead;
    tv.muzzles = tv.origMuzzles;
    tv.pitchPivot = null;
    tv.spinParts = tv.origSpinParts;
    if (tv.type === 'spikes' && !tv.spikeGroup) tv.spikeGroup = tv.origSpikeGroup;
    tv.coreGem.visible = tv.type !== 'spikes';
  }
  tv.muzzleIdx = 0;
}
function triggerGlbRecoil(tv) {
  if (tv && tv.glbModel && tv.head === tv.glbModel.pivot) tv.glbModel.kick = 1;
}

// ⭐ Lv.5 分支專屬外型：依 tv.branch 切換／還原模型（模型相同時不重建）
function applyBranchTowerModel(tv) {
  const TBM = window.TowerBranchModels;
  const key = (TBM && TBM.hasBranchModel(tv.type, tv.branch) && !hasVoxelTurret(tv.type, tv.branch)) ? tv.branch : null;
  if (tv.branchModelKey === key) return;
  if (tv.branchModel) { tv.group.remove(tv.branchModel.root); disposeObject3D(tv.branchModel.root); tv.branchModel = null; }
  tv.branchModelKey = key;
  const built = key ? TBM.buildBranchTowerMesh(tv.type, key) : null;
  for (const c of tv.origParts || []) c.visible = !built;
  if (built) {
    tv.group.add(built.root);
    tv.branchModel = built;
    tv.head = built.head;
    tv.muzzles = built.muzzles;
    tv.spinParts = built.spinParts;
    tv.spikeGroup = built.spikeGroup;
    tv.flagMesh = built.flagMesh;
    tv.coreGem.visible = false;
  } else {
    tv.head = tv.origHead;
    tv.muzzles = tv.origMuzzles;
    tv.spinParts = tv.origSpinParts;
    tv.spikeGroup = tv.origSpikeGroup;
    tv.flagMesh = tv.origFlagMesh;
    tv.coreGem.visible = tv.type !== 'spikes';
  }
  tv.muzzleIdx = 0;
  tv.head.rotation.y = tv.head.rotation.y || 0;
  if (tv.badge) tv.badge.position.y = built ? (built.badgeY || 3.4) : (tv.type === 'spikes' ? 1.35 : 3.1);
}
function topGearRarityOf(gears) {
  let best = null;
  for (const g of gears || []) {
    const r = GEAR_RARITIES[g.rarity];
    if (r && (!best || r.rank > best.rank)) best = r;
  }
  return best;
}
function towerBadgeText(tv) {
  const n = (tv.gears || []).length;
  const bDef = getTowerBranchDef(tv.type, tv.branch);
  const brTxt = bDef ? '·' + bDef.shortName : (tv.level >= TOWER_BRANCH_LEVEL ? ' ★分支' : '');
  return 'Lv' + tv.level + brTxt + (n > 0 ? ' ⚙' + n : '');
}
function setTowerBadge(tv) {
  const topR = topGearRarityOf(tv.gears);
  const bDef = getTowerBranchDef(tv.type, tv.branch);
  tv.group.remove(tv.badge);
  disposeSprite(tv.badge);
  const col = bDef ? bDef.color : (tv.level >= TOWER_BRANCH_LEVEL && !tv.branch ? '#fde047' : (topR ? topR.color : (tv.level >= 2 ? '#ffe082' : '#f8fafc')));
  const txt = towerBadgeText(tv);
  tv.badge = makeCapsuleLabel(txt, col);
  tv.badge.position.y = tv.branchModel ? (tv.branchModel.badgeY || 3.4) : (tv.type === 'spikes' ? 1.35 : 3.1);
  const bw = txt.length > 7 ? 2.15 : ((tv.gears || []).length || bDef || tv.level >= TOWER_BRANCH_LEVEL ? 1.85 : 1.45);
  tv.badge.scale.set(bw, 0.45, 1);
  tv.badge.userData.baseScale = { x: bw, y: 0.45 };
  tv.group.add(tv.badge);
}
// ---------- ⭐ 塔頂狀態徽章（Lv5 待選分支 ★分支／滿級 MAX）＋ 🎯 非預設鎖定目標迷你徽章 ----------
const PRIO_BADGE = { strong: ['💪血多', '#fb923c'], air: ['🕊️對空', '#38bdf8'], boss: ['👹Boss', '#f43f5e'] };
function makeStatusBadge(text, fg, bg, border) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 80;
  const g = c.getContext('2d');
  g.font = 'bold 36px "Microsoft JhengHei", "Segoe UI Emoji", sans-serif';
  const tw = g.measureText(text).width;
  const h = 62, w = Math.min(248, Math.max(96, tw + 44));
  const x = (256 - w) / 2, y = (80 - h) / 2, r = 18;
  g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h);
  g.fillStyle = bg; g.fill();
  g.lineWidth = 5; g.strokeStyle = border; g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,0.85)'; g.strokeText(text, 128, 41);
  g.fillStyle = fg; g.fillText(text, 128, 41);
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthTest: false, transparent: true }));
  sp.renderOrder = 40;
  return sp;
}
function updateTowerStatusBadges(tv) {
  const lv = tv.level || 1;
  const brPair = TOWER_BRANCHES[tv.type];
  const wantsBranch = lv >= TOWER_BRANCH_LEVEL && lv < TOWER_MAX_LEVEL && !tv.branch && !!(brPair && brPair.a && brPair.b);
  const want = lv >= TOWER_MAX_LEVEL ? 'max' : (wantsBranch ? 'branch' : '');
  if ((tv.statusKind || '') !== want) {
    if (tv.statusBadge) { tv.group.remove(tv.statusBadge); disposeSprite(tv.statusBadge); tv.statusBadge = null; }
    tv.statusKind = want;
    if (want === 'branch') tv.statusBadge = makeStatusBadge('★ 分支', '#fff7c2', 'rgba(120, 72, 0, 0.92)', '#fde047');
    else if (want === 'max') tv.statusBadge = makeStatusBadge('MAX', '#3b2600', 'rgba(253, 224, 71, 0.96)', '#fff7c2');
    if (tv.statusBadge) { tv.statusBadge.scale.set(want === 'max' ? 1.25 : 1.55, 0.48, 1); tv.group.add(tv.statusBadge); }
  }
  if (tv.statusBadge) {
    const by = tv.badge ? tv.badge.position.y : 3.1;
    tv.statusBadge.position.set(0, by + 0.62, 0);
  }
  let prio = normalizeTargetPriority(tv.targetPriority);
  if (tv.type === 'aura' || tv.type === 'miner') prio = 'first';
  if (prio === 'air' && TOWER_NO_ANTI_AIR.has(tv.type)) prio = 'first';
  const pk = PRIO_BADGE[prio] ? prio : '';
  if ((tv.prioKind || '') !== pk) {
    if (tv.prioBadge) { tv.group.remove(tv.prioBadge); disposeSprite(tv.prioBadge); tv.prioBadge = null; }
    tv.prioKind = pk;
    if (pk) { tv.prioBadge = makeStatusBadge(PRIO_BADGE[pk][0], '#ffffff', 'rgba(8, 12, 24, 0.9)', PRIO_BADGE[pk][1]); tv.prioBadge.scale.set(1.35, 0.42, 1); tv.group.add(tv.prioBadge); }
  }
  if (tv.prioBadge) {
    const by = tv.badge ? tv.badge.position.y : 3.1;
    tv.prioBadge.position.set(1.25, by - 0.05, 0);
  }
}
function animateTowerStatusBadges() {
  const t = performance.now() / 1000;
  const pulse = 0.5 + 0.5 * Math.sin(t * 5.2);
  for (const tv of towerViews.values()) {
    if (tv.statusBadge && tv.statusKind === 'branch') {
      tv.statusBadge.material.opacity = 0.55 + 0.45 * pulse;
      const k = 1 + 0.1 * pulse;
      tv.statusBadge.scale.set(1.55 * k, 0.48 * k, 1);
    }
  }
  for (const jv of jetViews.values()) {
    jv.group.position.lerp(jv.target, 0.22);
    jv.group.position.y = jv.target.y + Math.sin(t * 4.5) * 0.22;
    jv.group.rotation.y = jv.yaw;
    jv.group.rotation.z = Math.sin(t * 3.0) * 0.14;
  }
  for (const pv of podViews.values()) {
    if (pv.turret) pv.turret.rotation.y += 0.06;
  }
  animateOreBeam();
}
function applyTowerOwnerColor(tv, c) {
  const hex = validPlayerColor(c);
  if (!tv.ownerBase || tv.ownerColor === hex) return;
  tv.ownerColor = hex;
  const col = hex ? new THREE.Color(hex) : new THREE.Color(0x8d8f96);
  tv.ownerBase.material.color.copy(col);
  tv.ownerBase.material.emissive.copy(col).multiplyScalar(hex ? 0.35 : 0);
  tv.ownerRing.material.color.copy(col);
}
function applyTowerLook(tv, t) {
  applyTowerOwnerColor(tv, t.ownerColor);
  const level = t.level || 1;
  if (t.ownerName) tv.ownerName = t.ownerName;
  if (t.paidCost !== undefined) tv.paidCost = t.paidCost;
  const gears = Array.isArray(t.gears) ? t.gears : (tv.gears || []);
  const branch = t.branch || null;
  const targetPriority = normalizeTargetPriority(t.targetPriority);
  tv.targetPriority = targetPriority;
  tv.onHighland = !!t.onHighland;
  tv.onPowerTile = !!t.onPowerTile;
  tv.onOverclockTile = !!t.onOverclockTile;
  updateTowerStatusBadges(tv);
  const topR = topGearRarityOf(gears);
  const bDef = getTowerBranchDef(tv.type, branch);
  const sig = level + '|' + (branch || '') + '|' + gears.map((x) => x.id + ':' + (x.level || 0)).join(',');
  if (tv.lookSig === sig) return;
  const prevLevel = tv.level;
  const prevBranch = tv.branch;
  tv.lookSig = sig;
  tv.level = level;
  tv.branch = branch;
  if (Array.isArray(t.branchChoices) && t.branchChoices.length >= 1) tv.branchChoices = [...t.branchChoices]; // 20261229k 只帶 1 條分支時也要記下來，否則面板會誤列未解鎖分支
  tv.gears = gears;
  setTowerBadge(tv);
  const bHex = bDef ? parseInt(bDef.color.slice(1), 16) : null;
  tv.ring.visible = level >= 2 || !!topR || !!bDef;
  tv.ring.material.color.setHex(bHex || (topR ? topR.hex : (level >= TOWER_BRANCH_LEVEL ? 0xffab40 : 0xffe082)));
  applyBranchTowerModel(tv);
  applyGlbTowerModel(tv);
  if (tv.badge) tv.badge.position.y = tv.branchModel ? (tv.branchModel.badgeY || 3.4) : ((tv.glbModel && tv.glbModel.badgeY) || (tv.type === 'spikes' ? 1.35 : 3.1));
  updateTowerStatusBadges(tv);
  if (!prevBranch && branch) burst(tv.group.position.x, tv.group.position.y + 1.8, tv.group.position.z, bHex || 0x38bdf8, 26, 5.5);
  tv.coreGem.material.color.setHex(topR ? topR.hex : (level >= 2 ? 0xffe082 : 0xffffff));
  tv.coreGem.material.emissive.setHex(topR ? topR.hex : (level >= 2 ? 0xffc107 : 0x333333));
  tv.coreGem.material.emissiveIntensity = topR ? 0.9 : (level >= 2 ? 0.6 : 0.1);
  applyTowerTierVisual(tv, level, bHex);
  const sc = 1 + Math.min(3, level - 1) * 0.055;
  tv.group.scale.set(sc, sc, sc);
  if (prevLevel && level > prevLevel) burst(tv.group.position.x, tv.group.position.y + 1.5, tv.group.position.z, 0xffc107, 22, 5);
}
// ⭐ 4 階質變 3D 體素外觀：Lv.2+ 強化木石金鑲底座，Lv.4 終極滿階柔和發光體素王冠
function applyTowerTierVisual(tv, level, accentHex) {
  if (!tv || !tv.group) return;
  const isSpike = tv.type === 'spikes';
  // Lv.2+ 加厚體素石材底座＋四角琥珀金鉚釘
  if (level >= 2) {
    if (!tv.tierBaseGroup) {
      const bg = new THREE.Group();
      const bh = isSpike ? 0.07 : 0.16;
      const bw = isSpike ? 1.56 : 1.72;
      const stoneMat = new THREE.MeshLambertMaterial({ color: 0x4b433a });
      const trimMat = new THREE.MeshLambertMaterial({ color: 0xd4a34a, emissive: 0x6b4a10, emissiveIntensity: 0.25 });
      const plinth = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bw), stoneMat);
      plinth.position.y = bh / 2;
      bg.add(plinth);
      const studGeo = new THREE.BoxGeometry(0.18, bh + 0.04, 0.18);
      const off = bw * 0.46;
      for (const sx of [-off, off]) for (const sz of [-off, off]) {
        const st = new THREE.Mesh(studGeo, trimMat);
        st.position.set(sx, (bh + 0.04) / 2, sz);
        bg.add(st);
      }
      tv.group.add(bg);
      tv.tierBaseGroup = bg;
    }
    tv.tierBaseGroup.visible = true;
  } else if (tv.tierBaseGroup) {
    tv.tierBaseGroup.visible = false;
  }
  // Lv.4 終極滿階：塔頂柔和不刺眼的體素王冠（4 顆環繞微光方塊＋中央暖金核心）
  if (level >= TOWER_MAX_LEVEL) {
    if (!tv.tierCrownGroup) {
      const cg = new THREE.Group();
      const col = accentHex || 0xf5c85c;
      const glowMat = new THREE.MeshLambertMaterial({ color: col, emissive: col, emissiveIntensity: 0.55, transparent: true, opacity: 0.9 });
      const coreMat = new THREE.MeshLambertMaterial({ color: 0xfff5d6, emissive: col, emissiveIntensity: 0.45, transparent: true, opacity: 0.92 });
      const center = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), coreMat);
      center.rotation.set(Math.PI / 4, Math.PI / 4, 0);
      cg.add(center);
      const pipGeo = new THREE.BoxGeometry(0.13, 0.13, 0.13);
      for (let i = 0; i < 4; i++) {
        const ang = (i * Math.PI) / 2;
        const pip = new THREE.Mesh(pipGeo, glowMat);
        pip.position.set(Math.cos(ang) * 0.46, 0, Math.sin(ang) * 0.46);
        cg.add(pip);
      }
      tv.group.add(cg);
      tv.tierCrownGroup = cg;
    }
    const baseY = tv.branchModel ? ((tv.branchModel.badgeY || 3.4) - 0.55) : ((tv.glbModel && tv.glbModel.badgeY ? tv.glbModel.badgeY - 0.55 : (isSpike ? 0.92 : 2.55)));
    tv.tierCrownGroup.position.y = baseY;
    tv.tierCrownGroup.userData.baseY = baseY;
    tv.tierCrownGroup.visible = true;
  } else if (tv.tierCrownGroup) {
    tv.tierCrownGroup.visible = false;
  }
}
function rebuildBlockCells() {
  blockCells = new Set(['0,0']);
  const n = Math.max(1, gs.unlockedIslands || 1);
  for (let i = 0; i < n && i < MONSTER_ISLANDS.length; i++) {
    blockCells.add(MONSTER_ISLANDS[i].pos.x + ',' + MONSTER_ISLANDS[i].pos.z);
  }
  for (const tv of towerViews.values()) {
    if (TOWER_DEFS[tv.type] && TOWER_DEFS[tv.type].walkable) continue;
    blockCells.add(Math.round(tv.group.position.x) + ',' + Math.round(tv.group.position.z));
  }
}
// ⛏️ 挖礦塔採礦光束／金礦鎖定圈是直接加在 scene 上的獨立物件（不屬於塔的 group），
// 清塔時若只移除塔 group 會殘留，因此統一由這裡移除並釋放資源（含沒有對應塔的孤兒光束）
function disposeMinerBeam(tv) {
  if (!tv || !tv.minerBeam) return;
  scene.remove(tv.minerBeam.group);
  disposeObject3D(tv.minerBeam.group);
  tv.minerBeam = null;
}
function clearAllMinerBeams() {
  for (const tv of towerViews.values()) disposeMinerBeam(tv);
  for (const o of [...scene.children]) {
    if (o.userData && o.userData.minerBeam) { scene.remove(o); disposeObject3D(o); }
  }
  hideBuildBonusPreview();
}
function countMinerBeams() {
  let n = 0;
  for (const o of scene.children) if (o.userData && o.userData.minerBeam) n++;
  return n;
}
const minerLockAllowed = () => hub.phase === 'combat' && !gs.over;

const CORE_RARITY_HEX = { rare: 0x60a5fa, epic: 0xc084fc, legendary: 0xfacc15, mythic: 0xfb7185 };
const activeCoreSocketBursts = [];

function buildTowerCore3D(towerType, rarity, stars) {
  const hex = CORE_RARITY_HEX[rarity] || CORE_RARITY_HEX.rare;
  const g = new THREE.Group();
  g.name = 'tower_core_fx_3d';
  const topY = towerType === 'spikes' ? 0.55 : towerType === 'aura' ? 2.05 : 2.35;
  const baseY = topY + 0.45;

  // 塔頂懸浮核心晶體（0.18 格柔和微發光八面體方塊晶體）
  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.14, 0),
    new THREE.MeshLambertMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.45 })
  );
  crystal.position.set(0, baseY, 0);
  crystal.scale.set(0.95, 1.25, 0.95);
  g.add(crystal);

  // ★5 滿星附加一圈極細柔和金環
  if (stars >= 5) {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.022, 6, 16),
      new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.48, depthWrite: false })
    );
    halo.rotation.x = Math.PI / 2;
    halo.position.set(0, baseY, 0);
    g.add(halo);
    g.userData.halo = halo;
  }

  // 底座稀有度像素細框（低透明度 0.32，不刺眼）
  const frameMat = new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.32, depthWrite: false });
  const half = 0.72, barLen = 1.52, barThick = 0.075, barH = 0.04;
  const barXGeo = new THREE.BoxGeometry(barLen, barH, barThick);
  const barZGeo = new THREE.BoxGeometry(barThick, barH, barLen);
  const bN = new THREE.Mesh(barXGeo, frameMat); bN.position.set(0, 0.05, -half);
  const bS = new THREE.Mesh(barXGeo, frameMat); bS.position.set(0, 0.05,  half);
  const bW = new THREE.Mesh(barZGeo, frameMat); bW.position.set(-half, 0.05, 0);
  const bE = new THREE.Mesh(barZGeo, frameMat); bE.position.set( half, 0.05, 0);
  g.add(bN, bS, bW, bE);

  g.userData.crystal = crystal;
  g.userData.baseY = baseY;
  return g;
}

function disposeTowerCore3D(tv) {
  if (!tv || !tv.coreFx) return;
  if (tv.coreFx.parent) tv.coreFx.parent.remove(tv.coreFx);
  disposeObject3D(tv.coreFx);
  tv.coreFx = null;
}

function spawnCoreSocketBurst(towerId, rarity) {
  const tv = towerViews.get(Number(towerId));
  if (!tv || !tv.group) return;
  const hex = CORE_RARITY_HEX[rarity] || CORE_RARITY_HEX.rare;
  const topY = tv.type === 'spikes' ? 0.55 : tv.type === 'aura' ? 2.05 : 2.35;
  const targetY = tv.group.position.y + topY + 0.45;
  const cx = tv.group.position.x, cz = tv.group.position.z;
  const geo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
  const mat = new THREE.MeshBasicMaterial({ color: hex, transparent: true, opacity: 0.9, depthWrite: false });
  const grp = new THREE.Group();
  const dots = [];
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
    const rad = 0.78 + Math.random() * 0.25;
    const sy = targetY - 0.55 + Math.random() * 0.9;
    const m = new THREE.Mesh(geo, mat);
    m.position.set(cx + Math.cos(ang) * rad, sy, cz + Math.sin(ang) * rad);
    grp.add(m);
    dots.push({ mesh: m, sx: m.position.x, sy, sz: m.position.z });
  }
  scene.add(grp);
  activeCoreSocketBursts.push({ grp, geo, mat, dots, tx: cx, ty: targetY, tz: cz, age: 0, dur: 0.35 });
}

function updateCoreSocketBursts(dt) {
  for (let i = activeCoreSocketBursts.length - 1; i >= 0; i--) {
    const b = activeCoreSocketBursts[i];
    b.age += dt;
    const t = Math.min(1, b.age / b.dur);
    const ease = 1 - Math.pow(1 - t, 3);
    for (const d of b.dots) {
      d.mesh.position.set(
        d.sx + (b.tx - d.sx) * ease,
        d.sy + (b.ty - d.sy) * ease,
        d.sz + (b.tz - d.sz) * ease
      );
      d.mesh.scale.setScalar(Math.max(0.2, 1 - t * 0.75));
    }
    b.mat.opacity = Math.max(0, (1 - t) * 0.9);
    if (t >= 1) {
      scene.remove(b.grp);
      b.geo.dispose();
      b.mat.dispose();
      activeCoreSocketBursts.splice(i, 1);
    }
  }
}

function syncTowers(list) {
  if (!list) return;
  const seen = new Set();
  for (const t of list) {
    seen.add(t.id);
    let tv = towerViews.get(t.id);
    if (!tv) { tv = makeTower(t); tv.type = t.type; towerViews.set(t.id, tv); burst(t.x, t.y + 0.5, t.z, 0xd7ccc8, 10, 3); }
    else { tv.group.position.set(t.x, t.y, t.z); tv.ownerId = t.ownerId; }
    tv.yaw = t.yaw;
    tv.aura = t.aura || null;
    tv.auraStats = t.auraStats || null;
    tv.techBonus = t.techBonus || null;
    tv.warGod = !!t.warGod;
    tv.overclock = !!t.overclock;
    tv.mineTarget = t.mineTarget || null;
    tv.rallyPos = t.rallyPos || null;
    tv.rallyRange = t.rallyRange || 8.5;
    tv.mineBoosted = !!t.mineBoosted;
    tv.metaLv = Math.max(1, Math.floor(Number(t.metaLv) || 1));
    tv.personalTech = t.personalTech || null;
    if (tv.overclock && !tv.ocRing) {
      const grp = new THREE.Group();
      const outer = new THREE.Mesh(VFX_GEO.torus, sharedGlow(0x22d3ee, 0.9));
      outer.rotation.x = Math.PI / 2; outer.scale.setScalar(1.12); outer.position.y = 0.32;
      const inner = new THREE.Mesh(VFX_GEO.torus, sharedGlow(0x60a5fa, 0.78));
      inner.rotation.x = Math.PI / 2; inner.scale.setScalar(0.84); inner.position.y = 1.15;
      const beams = [];
      for (let bi = 0; bi < 3; bi++) {
        const ang = (bi / 3) * Math.PI * 2;
        const bar = new THREE.Mesh(boxGeo, sharedGlow(bi === 0 ? 0xa5f3fc : 0x38bdf8, 0.85));
        bar.scale.set(0.08, 0.95, 0.08);
        bar.position.set(Math.cos(ang) * 0.98, 0.9 + bi * 0.35, Math.sin(ang) * 0.98);
        grp.add(bar);
        beams.push(bar);
      }
      grp.add(outer, inner);
      grp.userData = { outer, inner, beams };
      tv.ocRing = grp;
      tv.group.add(grp);
    }
    if (tv.ocRing) tv.ocRing.visible = tv.overclock;
    tv.isAce = !!t.isAce;
    tv.aceCore = t.aceCore || null;
    tv.aceCoreId = t.aceCoreId || (t.aceCore ? t.aceCore.id : '');
    tv.aceCoreName = t.aceCoreName || (t.aceCore ? t.aceCore.name : '');
    tv.aceCoreRarity = t.aceCoreRarity || (t.aceCore ? t.aceCore.rarity : 'rare');
    const nextAceStars = t.isAce ? Math.max(1, Math.round(Number(t.aceCoreStars || (t.aceCore && t.aceCore.stars)) || 1)) : 0;
    const nextCoreFxKey = tv.isAce ? (tv.aceCoreId + '|' + tv.aceCoreRarity + '|' + nextAceStars) : '';
    if (tv.aceEmblem) {
      tv.group.remove(tv.aceEmblem);
      disposeObject3D(tv.aceEmblem);
      tv.aceEmblem = null;
    }
    if (tv.coreFxKey !== nextCoreFxKey) {
      disposeTowerCore3D(tv);
      tv.coreFxKey = nextCoreFxKey;
      tv.aceCoreStars = nextAceStars;
      if (tv.isAce) {
        tv.coreFx = buildTowerCore3D(tv.type, tv.aceCoreRarity, nextAceStars);
        tv.group.add(tv.coreFx);
      }
    }
    const nextCos = t.cosmetic || '';
    if (tv.cosmeticKey !== nextCos) {
      if (tv.cosmeticMesh) { tv.group.remove(tv.cosmeticMesh); tv.cosmeticMesh = null; }
      tv.cosmeticKey = nextCos;
      if (nextCos) {
        const cm = buildBossCosmetic3D(nextCos);
        if (cm) {
          cm.position.y = tv.type === 'spikes' ? 0.55 : 2.75;
          tv.cosmeticMesh = cm;
          tv.group.add(cm);
        }
      }
    }
    applyTowerLook(tv, t);
  }
  for (const [id, tv] of towerViews) if (!seen.has(id)) { disposeMinerBeam(tv); disposeTowerCore3D(tv); scene.remove(tv.group); disposeSprite(tv.badge); disposeSprite(tv.statusBadge); disposeSprite(tv.prioBadge); disposeObject3D(tv.group); towerViews.delete(id); if (inspectTowerId === id) closeTowerInspector(); }
  _pathDirty = true;
  rebuildBlockCells();
  $('towerCountText').textContent = towerViews.size;
  updateTowerCap();
  updateBuildBar();
  if (inspectTowerId) renderTowerInspector();
}


// ---------- 🚩 英雄塔集結點旗幟與插旗模式 ----------
const rallyFlagViews = new Map();
let rallyPlaceTowerId = null;
let rallyRing = null;
let rallyGhost = null;
function makeRallyFlagMesh() {
  const g = new THREE.Group();
  const stone = new THREE.MeshLambertMaterial({ color: 0x64748b });
  const gold = new THREE.MeshLambertMaterial({ color: 0xf6c945 });
  const poleM = new THREE.MeshLambertMaterial({ color: 0xe2e8f0 });
  const cloth = new THREE.MeshLambertMaterial({ color: 0x2563eb });
  const cloth2 = new THREE.MeshLambertMaterial({ color: 0xfacc15 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.14, 0.62), stone); base.position.y = 0.07; base.castShadow = true;
  const base2 = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.12, 0.40), gold); base2.position.y = 0.20;
  const pole = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.9, 0.08), poleM); pole.position.y = 1.2; pole.castShadow = true;
  const tip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), gold); tip.position.y = 2.22;
  const flag = new THREE.Group(); flag.position.set(0.04, 1.95, 0);
  const f1 = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.46, 0.05), cloth); f1.position.set(0.43, -0.23, 0);
  const f2 = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.16, 0.06), cloth2); f2.position.set(0.36, -0.23, 0);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.05), cloth); tail.position.set(0.92, -0.34, 0);
  flag.add(f1, f2, tail);
  g.add(base, base2, pole, tip, flag);
  g.userData.flag = flag;
  scene.add(g);
  return g;
}
function syncRallyFlags() {
  const seen = new Set();
  for (const tv of towerViews.values()) {
    if (tv.type !== 'barracks' || !tv.rallyPos) continue;
    seen.add(tv.id);
    let f = rallyFlagViews.get(tv.id);
    if (!f) { f = makeRallyFlagMesh(); rallyFlagViews.set(tv.id, f); }
    f.position.set(tv.rallyPos.x, FLOOR_Y, tv.rallyPos.z);
    const fl = f.userData.flag;
    if (fl) fl.rotation.y = Math.sin(performance.now() * 0.003 + tv.id) * 0.25;
  }
  for (const [id, f] of rallyFlagViews) if (!seen.has(id)) { scene.remove(f); disposeObject3D(f); rallyFlagViews.delete(id); }
}
function rallyGroundPoint(e) {
  const r = canvas.getBoundingClientRect();
  const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  raycaster.setFromCamera(ndc, camera);
  const o = raycaster.ray.origin, d = raycaster.ray.direction;
  if (d.y >= -0.001) return null;
  const t = (FLOOR_Y - o.y) / d.y;
  if (t <= 0 || t > 200) return null;
  return { x: o.x + d.x * t, z: o.z + d.z * t };
}
function beginRallyPlacement(towerId) {
  const tv = towerViews.get(towerId);
  if (!tv || tv.type !== 'barracks') return;
  closeTowerInspector();
  rallyPlaceTowerId = towerId;
  if (!rallyRing) {
    rallyRing = new THREE.Mesh(new THREE.RingGeometry(0.96, 1.0, 64), new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide }));
    rallyRing.rotation.x = -Math.PI / 2;
    scene.add(rallyRing);
  }
  const rr = tv.rallyRange || 8.5;
  rallyRing.scale.set(rr, rr, 1);
  rallyRing.position.set(tv.group.position.x, FLOOR_Y + 0.06, tv.group.position.z);
  rallyRing.visible = true;
  if (!rallyGhost) {
    rallyGhost = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.5), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    scene.add(rallyGhost);
  }
  rallyGhost.visible = false;
  showToast('🚩 點擊範圍內地板設定英雄集結點（右鍵或 Esc 取消）', 3);
}
function cancelRallyPlacement(quiet) {
  if (!rallyPlaceTowerId) return;
  rallyPlaceTowerId = null;
  if (rallyRing) rallyRing.visible = false;
  if (rallyGhost) rallyGhost.visible = false;
  if (!quiet) showToast('已取消移動集結點', 1);
}
canvas.addEventListener('mousemove', (e) => {
  if (!rallyPlaceTowerId || !rallyGhost) return;
  const pt = rallyGroundPoint(e);
  const tv = towerViews.get(rallyPlaceTowerId);
  if (!pt || !tv) { rallyGhost.visible = false; return; }
  rallyGhost.position.set(pt.x, FLOOR_Y + 0.08, pt.z);
  const ok = Math.hypot(pt.x - tv.group.position.x, pt.z - tv.group.position.z) <= (tv.rallyRange || 8.5) + 0.01;
  rallyGhost.material.color.setHex(ok ? 0x38bdf8 : 0xef4444);
  rallyGhost.visible = true;
});
canvas.addEventListener('mousedown', (e) => {
  if (!rallyPlaceTowerId) return;
  e.stopPropagation();
  e.preventDefault();
  if (e.button === 2) { cancelRallyPlacement(); return; }
  if (e.button !== 0) return;
  const tv = towerViews.get(rallyPlaceTowerId);
  const pt = rallyGroundPoint(e);
  if (!tv || !pt) return;
  if (Math.hypot(pt.x - tv.group.position.x, pt.z - tv.group.position.z) > (tv.rallyRange || 8.5) + 0.01) { showToast('超出英雄塔集結範圍，請點金色圈內的地板', 2); return; }
  send({ type: 'set_rally', towerId: rallyPlaceTowerId, x: +pt.x.toFixed(2), z: +pt.z.toFixed(2) });
  cancelRallyPlacement(true);
}, true);

// ---------------- barracks soldiers & summoner allies ----------------
const soldierViews = new Map();
const soldierEvolveRings = [];
function spawnSoldierEvolveRing(x, y, z, colorHex = 0xfde047) {
  if (vfxOff()) return;
  const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.95, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.08, 8, 24), mat);
  ring.rotation.x = Math.PI / 2;
  ring.position.set(x, y + 0.15, z);
  scene.add(ring);
  soldierEvolveRings.push({ mesh: ring, life: 0.65, maxLife: 0.65 });
  burst(x, y + 0.85, z, colorHex, 10, 3.6);
}
function updateSoldierEvolveRings(dt) {
  for (let i = soldierEvolveRings.length - 1; i >= 0; i--) {
    const r = soldierEvolveRings[i];
    r.life -= dt;
    if (r.life <= 0) {
      scene.remove(r.mesh); r.mesh.geometry.dispose(); r.mesh.material.dispose();
      soldierEvolveRings.splice(i, 1);
      continue;
    }
    const p = 1 - r.life / r.maxLife;
    r.mesh.scale.setScalar(1 + p * 2.1);
    r.mesh.position.y += dt * 2.0;
    r.mesh.material.opacity = (1 - p) * 0.95;
  }
}
function makeSoldier(s) {
  const built = s.kind === 'summoner' ? buildSummonerAllyModel(s) : buildHeroModel(s);
  const g = built.group;
  // 血條
  const bar = new THREE.Group(); bar.position.y = s.kind === 'summoner' ? ((s.tier === 'paladin' || s.branch === 'a') ? 1.72 : 1.58) : 2.75;
  const bg = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.11), new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide }));
  const fill = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.07), new THREE.MeshBasicMaterial({ color: s.kind === 'summoner' ? 0xfacc15 : 0x38bdf8, side: THREE.DoubleSide }));
  fill.position.z = 0.005;
  bar.add(bg, fill);
  let lifeFill = null;
  if (s.kind === 'summoner' && !s.phantom && s.maxLife) {
    // ⏳ 召喚盟友存在時間條（血條下方細條）
    const lbg = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.06), new THREE.MeshBasicMaterial({ color: 0x0f172a, side: THREE.DoubleSide }));
    lbg.position.y = -0.09;
    lifeFill = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.035), new THREE.MeshBasicMaterial({ color: 0xa78bfa, side: THREE.DoubleSide }));
    lifeFill.position.set(0, -0.09, 0.005);
    bar.add(lbg, lifeFill);
  }
  g.add(bar);
  if (s.golem) g.scale.setScalar(2.0);
  if (s.phantom) g.traverse((o) => { if (o.isMesh && o.material) { o.material = o.material.clone(); o.material.color?.setHex(0xc084fc); o.material.transparent = true; o.material.opacity = 0.78; } });
  g.position.set(s.x, s.y, s.z);
  g.rotation.y = s.yaw || 0;
  scene.add(g);
  return {
    id: s.id, kind: s.kind || 'barracks', tier: s.tier || null, branch: s.branch || null, level: s.level || 1, towerId: s.towerId,
    visualKey: soldierVisualKey(s),
    group: g, target: new THREE.Vector3(s.x, s.y, s.z), yaw: s.yaw || 0,
    bar, fill, lifeFill, cape: built.cape || null, swordArm: built.swordArm, offArm: built.offArm, legL: built.legL, legR: built.legR, auraRing: built.auraRing,
    swing: 0, bob: Math.random() * 6,
  };
}

// ---------- ✈️ 機槍塔 C 戰鬥機 & 📦 天空砲 D 迷你空投機槍艙 3D 實體 ----------
const jetViews = new Map();
const podViews = new Map();
function makeFighterJetMesh() {
  const g = new THREE.Group();
  const bodyM = new THREE.MeshLambertMaterial({ color: 0xe2e8f0, emissive: 0x3b0764, emissiveIntensity: 0.35 });
  const wingM = new THREE.MeshLambertMaterial({ color: 0xa855f7, emissive: 0x6b21a8, emissiveIntensity: 0.45 });
  const glowM = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const fuselage = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 1.45), bodyM);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.55, 4), wingM);
  nose.rotation.x = Math.PI / 2; nose.position.z = 0.98;
  const wing = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.08, 0.55), wingM);
  wing.position.set(0, 0, -0.05);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.07, 0.32), bodyM);
  tail.position.set(0, 0.14, -0.62);
  const fin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.42, 0.38), wingM);
  fin.position.set(0, 0.28, -0.58);
  const burner = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.3), glowM);
  burner.position.set(0, 0, -0.82);
  g.add(fuselage, nose, wing, tail, fin, burner);
  scene.add(g);
  return { group: g, target: new THREE.Vector3(), yaw: 0 };
}
function syncJets(list) {
  const seen = new Set();
  for (const j of (list || [])) {
    seen.add(j.tid);
    let jv = jetViews.get(j.tid);
    if (!jv) { jv = makeFighterJetMesh(); jv.group.position.set(j.x, j.y, j.z); jetViews.set(j.tid, jv); }
    jv.target.set(j.x, j.y, j.z);
    jv.yaw = j.yaw || 0;
  }
  for (const [id, jv] of jetViews) if (!seen.has(id)) { scene.remove(jv.group); disposeObject3D(jv.group); jetViews.delete(id); }
}
function makeDropPodMesh() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.56, 0.55, 6), new THREE.MeshLambertMaterial({ color: 0x334155 }));
  base.position.y = 0.28;
  const turret = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.55), new THREE.MeshLambertMaterial({ color: 0xef4444, emissive: 0x7f1d1d, emissiveIntensity: 0.45 }));
  turret.position.y = 0.7;
  const barrel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.65), new THREE.MeshLambertMaterial({ color: 0xe2e8f0 }));
  barrel.position.set(0, 0.72, 0.45);
  const beacon = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.18), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
  beacon.position.y = 0.98;
  g.add(base, turret, barrel, beacon);
  scene.add(g);
  return { group: g, turret };
}
const weaponSummonViews = new Map();
const weaponBoomerangViews = new Map();
const weaponFireZoneViews = new Map();
const ampAuraRings = new Map();

function syncWeaponSummons(list) {
  const arr = Array.isArray(list) ? list : [];
  const seen = new Set();
  for (const s of arr) {
    seen.add(s.id);
    let m = weaponSummonViews.get(s.id);
    if (!m) {
      m = buildWeaponSummonBugMesh(!!s.big, s.rarity || 'rare', !!s.awakened);
      scene.add(m);
      weaponSummonViews.set(s.id, m);
    }
    m.position.set(s.x, (s.y ?? FLOOR_Y) + Math.abs(Math.sin(performance.now() * 0.012 + s.id)) * 0.14, s.z);
    m.rotation.y = s.yaw || 0;
  }
  for (const [id, m] of [...weaponSummonViews]) {
    if (!seen.has(id)) { scene.remove(m); weaponSummonViews.delete(id); }
  }
}

function syncWeaponBoomerangs(list) {
  const arr = Array.isArray(list) ? list : [];
  const seen = new Set();
  for (const b of arr) {
    seen.add(b.id);
    let m = weaponBoomerangViews.get(b.id);
    if (!m) {
      m = buildWeaponBoomerangMesh(b.rarity || 'rare', !!b.awakened);
      scene.add(m);
      weaponBoomerangViews.set(b.id, m);
    }
    m.position.set(b.x, b.y ?? (FLOOR_Y + 1.1), b.z);
    m.rotation.y = b.spin || (performance.now() * 0.018);
  }
  for (const [id, m] of [...weaponBoomerangViews]) {
    if (!seen.has(id)) { scene.remove(m); weaponBoomerangViews.delete(id); }
  }
}

function syncWeaponFireZones(list) {
  const arr = Array.isArray(list) ? list : [];
  const seen = new Set();
  for (const f of arr) {
    seen.add(f.id);
    let g = weaponFireZoneViews.get(f.id);
    if (!g) {
      g = new THREE.Group();
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(Math.max(0.2, (f.r || 2.5) * 0.65), f.r || 2.5, 16),
        new THREE.MeshBasicMaterial({ color: 0xf2843a, transparent: true, opacity: 0.42, side: THREE.DoubleSide })
      );
      ring.rotation.x = -Math.PI / 2;
      g.add(ring);
      for (let i = 0; i < 5; i++) {
        const a = (Math.PI * 2 * i) / 5;
        const rad = (f.r || 2.5) * 0.48;
        const fl = new THREE.Mesh(
          new THREE.BoxGeometry(0.32, 0.35, 0.32),
          new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0xe8622a : 0xffb347, transparent: true, opacity: 0.55 })
        );
        fl.position.set(Math.cos(a) * rad, 0.18, Math.sin(a) * rad);
        g.add(fl);
      }
      g.position.set(f.x, FLOOR_Y + 0.08, f.z);
      scene.add(g);
      weaponFireZoneViews.set(f.id, g);
    }
    const pulse = 0.85 + Math.sin(performance.now() * 0.015 + f.id) * 0.18;
    g.scale.set(1, pulse, 1);
  }
  for (const [id, g] of [...weaponFireZoneViews]) {
    if (!seen.has(id)) { scene.remove(g); weaponFireZoneViews.delete(id); }
  }
}

function showAmplifierAuraRing(playerId, x, z, radius, durSec) {
  let entry = ampAuraRings.get(playerId);
  if (entry) { scene.remove(entry.mesh); entry.mesh.geometry.dispose(); entry.mesh.material.dispose(); }
  const mesh = new THREE.Mesh(
    new THREE.RingGeometry(Math.max(0.4, radius - 0.35), radius, 24),
    new THREE.MeshBasicMaterial({ color: 0x8fd8f0, transparent: true, opacity: 0.36, side: THREE.DoubleSide })
  );
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, FLOOR_Y + 0.12, z);
  scene.add(mesh);
  ampAuraRings.set(playerId, { mesh, until: performance.now() + (durSec || 6) * 1000 });
}

function syncDropPods(list) {
  const seen = new Set();
  for (const d of (list || [])) {
    seen.add(d.id);
    let pv = podViews.get(d.id);
    if (!pv) { pv = makeDropPodMesh(); pv.group.position.set(d.x, d.y, d.z); podViews.set(d.id, pv); }
    pv.group.position.set(d.x, d.y, d.z);
  }
  for (const [id, pv] of podViews) if (!seen.has(id)) { scene.remove(pv.group); disposeObject3D(pv.group); podViews.delete(id); }
}
function clearBranchEntities() {
  for (const [, jv] of jetViews) { scene.remove(jv.group); disposeObject3D(jv.group); }
  jetViews.clear();
  for (const [, pv] of podViews) { scene.remove(pv.group); disposeObject3D(pv.group); }
  podViews.clear();
}

function syncSoldiers(list) {
  if (!list) return;
  const seen = new Set();
  for (const s of list) {
    seen.add(s.id);
    const nextKey = soldierVisualKey(s);
    let sv = soldierViews.get(s.id);
    if (!sv) {
      sv = makeSoldier(s);
      soldierViews.set(s.id, sv);
    } else if (sv.visualKey !== nextKey) {
      // ⭐ 英雄塔升級／選分支瞬間原地換裝煥新＋播放升級光環！
      const prevPos = sv.group.position.clone();
      const prevYaw = sv.group.rotation.y;
      scene.remove(sv.group);
      disposeObject3D(sv.group);
      sv = makeSoldier({ ...s, x: prevPos.x, y: prevPos.y, z: prevPos.z, yaw: prevYaw });
      soldierViews.set(s.id, sv);
      const ringCol = s.branch === 'b' ? 0xf43f5e : s.branch === 'a' ? 0x60a5fa : 0xfde047;
      spawnSoldierEvolveRing(prevPos.x, prevPos.y, prevPos.z, ringCol);
    }
    sv.target.set(s.x, s.y, s.z);
    sv.yaw = s.yaw || 0;
    if (s.towerId !== undefined) sv.towerId = s.towerId;
    const ratio = Math.max(0, Math.min(1, s.maxHp > 0 ? s.hp / s.maxHp : 1));
    sv.fill.scale.x = Math.max(0.001, ratio);
    sv.fill.position.x = -(1 - ratio) * 0.37;
    const baseCol = s.kind === 'summoner' ? (s.tier === 'paladin' ? 0xfde047 : 0x38bdf8) : (s.branch === 'b' ? 0xfb7185 : s.branch === 'a' ? 0x60a5fa : 0x38bdf8);
    sv.fill.material.color.setHex(ratio > 0.5 ? baseCol : ratio > 0.25 ? 0xfacc15 : 0xef4444);
    sv.hpNow = s.hp; sv.hpMax = s.maxHp; sv.skillCdNow = s.skillCd;
    if (sv.lifeFill && s.maxLife) {
      const lr = Math.max(0, Math.min(1, (s.lifeLeft ?? s.maxLife) / s.maxLife));
      sv.lifeFill.scale.x = Math.max(0.001, lr);
      sv.lifeFill.position.x = -(1 - lr) * 0.37;
    }
  }
  for (const [id, sv] of soldierViews) if (!seen.has(id)) { scene.remove(sv.group); disposeObject3D(sv.group); soldierViews.delete(id); }
}

// ---------------- effects ----------------
// ---------- 零洩漏物件池 + 硬上限：爆炸粒子 / 體素碎塊 / 彈道光束 / 傷害跳字 ----------
const PARTICLE_MAX = 80;
const particles = [];
let particleCursor = 0;
const partGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
sharedGeos.add(partGeo);

function burst(x, y, z, color, n = 10, power = 4) {
  if (vfxOff()) return;
  let count = Math.min(n, 16);
  if (settings.quality === 'low') count = Math.max(1, Math.ceil(count / 2));
  if (vfxReduced()) count = Math.max(1, Math.round(count * 0.35));
  const mat = sharedLambert(color);
  for (let i = 0; i < count; i++) {
    let p = null;
    for (let j = 0; j < particles.length; j++) if (!particles[j].active) { p = particles[j]; break; }
    if (!p) {
      if (particles.length >= PARTICLE_MAX) {
        p = particles[(particleCursor = (particleCursor + 1) % particles.length)];
      } else {
        const m = new THREE.Mesh(partGeo, mat);
        m.castShadow = false; m.receiveShadow = false;
        scene.add(m);
        p = { m, v: new THREE.Vector3(), life: 0, active: false };
        particles.push(p);
      }
    }
    p.m.material = mat;
    p.m.position.set(x, y, z);
    p.m.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    p.m.scale.setScalar(1);
    p.m.visible = true;
    p.active = true;
    p.v.set((Math.random() - 0.5) * power, Math.random() * power * 0.9 + 1.5, (Math.random() - 0.5) * power);
    p.life = 0.65 + Math.random() * 0.35;
  }
}

const FLOATER_MAX = 24;
const MAX_FLOATERS_PER_FRAME = 6;
let floatersThisFrame = 0;
const floaters = [];
const floatTexCache = new Map(); // "text|color" -> CanvasTexture (LRU cap 96)
function getFloatTex(text, color) {
  const key = text + '|' + color;
  let tex = floatTexCache.get(key);
  if (tex) {
    floatTexCache.delete(key);
    floatTexCache.set(key, tex);
    return tex;
  }
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  g.font = 'bold 34px "Microsoft JhengHei", sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 6; g.strokeStyle = 'rgba(0,0,0,0.8)'; g.strokeText(text, 128, 32);
  g.fillStyle = color; g.fillText(text, 128, 32);
  tex = new THREE.CanvasTexture(c);
  if (floatTexCache.size >= 96) {
    const oldestKey = floatTexCache.keys().next().value;
    const oldestTex = floatTexCache.get(oldestKey);
    floatTexCache.delete(oldestKey);
    if (oldestTex) oldestTex.dispose();
  }
  floatTexCache.set(key, tex);
  return tex;
}
function floatText(text, x, y, z, color, crit = false, dmg = false) {
  if (dmg && settings.showDamage === false) return;
  if (!crit && floatersThisFrame >= MAX_FLOATERS_PER_FRAME) return;
  floatersThisFrame++;
  const tex = getFloatTex(text, color);
  const mat = new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true });
  mat.userData.sharedMap = true;
  const sp = new THREE.Sprite(mat);
  if (crit) sp.scale.set(2.5, 0.62, 1); else sp.scale.set(1.3, 0.33, 1);
  sp.position.set(x, y, z);
  scene.add(sp);
  if (floaters.length >= FLOATER_MAX) {
    const old = floaters.shift();
    scene.remove(old.sp);
    old.sp.material.dispose();
  }
  floaters.push({ sp, life: crit ? 1.0 : 0.72, maxLife: crit ? 1.0 : 0.72, crit, vx: crit ? (Math.random() - 0.5) * 1.6 : 0, dmg });
}

// ---------- 組合效果名稱：畫面層 DOM 標籤，固定排在畫面右側（右上狀態面板下方），避開左側藍色水晶、中央怪物水晶與角色，並彼此錯開 ----------
const comboLayer = document.createElement('div');
comboLayer.id = 'comboFloatLayer';
document.body.appendChild(comboLayer);
const comboLabels = [];
function showComboLabel(text, x, y, z, color, dmg = 0, auraBoosted = false) {
  const cleanName = String(text || '屬性連攜!').replace(/\s*✨光環強化/g, '').trim();
  const key = cleanName;
  for (let i = comboLabels.length - 1; i >= 0; i--) {
    if (comboLabels[i].key === key) { comboLabels[i].el.remove(); comboLabels.splice(i, 1); }
  }
  if (comboLabels.length >= 5) { comboLabels.shift().el.remove(); }
  const el = document.createElement('div');
  el.className = 'comboFloat' + (auraBoosted ? ' aura' : '');
  el.style.color = color || '#fde047';
  el.style.borderColor = color || '#fde047';
  const nameSpan = document.createElement('span');
  nameSpan.textContent = cleanName;
  el.appendChild(nameSpan);
  if (dmg > 0) {
    const dmgSpan = document.createElement('span');
    dmgSpan.className = 'cfDmg';
    dmgSpan.textContent = '+' + Math.round(dmg) + '!';
    el.appendChild(dmgSpan);
  }
  if (auraBoosted) {
    const aSpan = document.createElement('span');
    aSpan.className = 'cfAura';
    aSpan.textContent = '★光環強化';
    el.appendChild(aSpan);
  }
  comboLayer.appendChild(el);
  comboLabels.push({ el, key, text: cleanName, x, y, z, life: 2.1, maxLife: 2.1 });
}

// ---------- ⚡ 大型 3D 屬性連攜反應特效 ----------
const comboOrbGeo = new THREE.SphereGeometry(0.65, 14, 12);
sharedGeos.add(comboOrbGeo);
function spawnComboRing(x, z, colorHex, maxScale, dur = 0.52, yOff = 0.16) {
  if (vfxOff()) return;
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.35, 0.72, 28),
    new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.92, side: THREE.DoubleSide, depthWrite: false })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(x, FLOOR_Y + yOff, z);
  scene.add(ring);
  spawnerFxRings.push({ mesh: ring, t: 0, dur, max: maxScale });
}
function spawnComboFlashSphere(x, y, z, colorHex, maxScale = 2.6, dur = 0.34) {
  if (vfxOff()) return;
  const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.85, depthWrite: false });
  const orb = new THREE.Mesh(comboOrbGeo, mat);
  orb.position.set(x, y, z);
  scene.add(orb);
  addFx(orb, dur, (f, k) => {
    f.mesh.scale.setScalar(0.5 + k * maxScale);
    f.mesh.material.opacity = 0.85 * (1 - k);
  });
}
function spawnComboReactionVfx(comboId, x, y, z, colorStr) {
  const cHex = colorStr ? parseInt(String(colorStr).replace('#', ''), 16) : 0x38bdf8;
  const col = Number.isFinite(cHex) ? cHex : 0x38bdf8;
  const by = Math.max(FLOOR_Y + 0.6, y || FLOOR_Y + 1.0);
  if (comboId === 'frost_shatter' || comboId === 'brittle_barrage') {
    spawnComboRing(x, z, 0x38bdf8, comboId === 'frost_shatter' ? 4.4 : 3.2, 0.55, 0.16);
    spawnComboRing(x, z, 0xe0f2fe, comboId === 'frost_shatter' ? 2.9 : 2.1, 0.42, 0.24);
    spawnComboFlashSphere(x, by, z, 0xbae6fd, 2.5, 0.32);
    burst(x, by, z, 0x38bdf8, 18, 6.2);
    burst(x, by + 0.3, z, 0xe0f2fe, 10, 4.8);
    voxelBurst(x, by, z, 0x7dd3fc, 8);
  } else if (comboId === 'overload') {
    spawnComboRing(x, z, 0xfb923c, 5.0, 0.58, 0.16);
    spawnComboRing(x, z, 0xc084fc, 3.6, 0.46, 0.26);
    spawnComboFlashSphere(x, by, z, 0xfdba74, 3.2, 0.38);
    burst(x, by, z, 0xf97316, 20, 7.2);
    burst(x, by + 0.4, z, 0xc084fc, 14, 5.8);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + Math.random() * 0.4;
      const dist = 2.6 + Math.random() * 1.4;
      const mid = { x: x + Math.cos(a) * dist * 0.5, y: by + 0.9 + Math.random() * 0.6, z: z + Math.sin(a) * dist * 0.5 };
      const end = { x: x + Math.cos(a) * dist, y: FLOOR_Y + 0.35, z: z + Math.sin(a) * dist };
      tracer({ x, y: by, z }, mid, 0xfde047, 0.11, 0.24);
      tracer(mid, end, 0xc084fc, 0.08, 0.24);
    }
  } else if (comboId === 'scorch_impale') {
    spawnComboRing(x, z, 0xf87171, 3.8, 0.50, 0.15);
    spawnComboRing(x, z, 0xfbbf24, 2.4, 0.38, 0.22);
    spawnComboFlashSphere(x, by, z, 0xf97316, 2.4, 0.30);
    burst(x, by, z, 0xef4444, 16, 6.0);
    burst(x, by + 0.5, z, 0xfde047, 10, 5.2);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      tracer({ x: x - Math.cos(a) * 1.8, y: by, z: z - Math.sin(a) * 1.8 }, { x: x + Math.cos(a) * 1.8, y: by + 0.4, z: z + Math.sin(a) * 1.8 }, 0xfb923c, 0.12, 0.24);
    }
  } else if (comboId === 'conductive_snipe') {
    spawnComboRing(x, z, 0x22d3ee, 4.0, 0.48, 0.18);
    spawnComboFlashSphere(x, by, z, 0xecfeff, 2.8, 0.28);
    burst(x, by, z, 0x22d3ee, 16, 6.5);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + Math.random() * 0.5;
      const d = 2.4 + Math.random() * 1.5;
      tracer({ x, y: by, z }, { x: x + Math.cos(a) * d, y: by + (Math.random() - 0.3) * 1.2, z: z + Math.sin(a) * d }, 0x67e8f9, 0.10, 0.22);
    }
  } else if (comboId === 'chaos_ambush') {
    spawnComboRing(x, z, 0xf472b6, 4.0, 0.55, 0.16);
    spawnComboRing(x, z, 0x4ade80, 3.0, 0.48, 0.24);
    spawnComboFlashSphere(x, by, z, 0xf0abfc, 2.3, 0.34);
    burst(x, by, z, 0xf472b6, 14, 5.2);
    burst(x, by + 0.4, z, 0x4ade80, 10, 4.4);
  } else {
    spawnComboRing(x, z, col, 3.6, 0.5, 0.16);
    spawnComboFlashSphere(x, by, z, col, 2.2, 0.3);
    burst(x, by, z, col, 14, 5.0);
  }
}

// ---------- 🔗 蓋塔預覽／點塔檢視專用：3D 屬性配合發光弧線（戰鬥時完全隱藏） ----------
const comboLinkGroup = new THREE.Group();
comboLinkGroup.visible = false;
scene.add(comboLinkGroup);
let comboLinkSig = '';
let comboLinkActiveCount = 0;
const comboLinkPulses = [];
const comboLinkLabelTexCache = new Map();
function getComboLinkLabelTex(name, color) {
  const key = name + '|' + color;
  let entry = comboLinkLabelTexCache.get(key);
  if (entry) return entry;
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const ctx = c.getContext('2d');
  const pad = 6;
  ctx.fillStyle = 'rgba(8, 13, 28, 0.88)';
  ctx.strokeStyle = color || '#38bdf8';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.roundRect(pad, pad, c.width - pad * 2, c.height - pad * 2, 24);
  ctx.fill();
  ctx.stroke();
  ctx.font = '900 28px "Segoe UI", "Microsoft JhengHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(name, c.width / 2, c.height / 2 + 1);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  entry = { tex };
  comboLinkLabelTexCache.set(key, entry);
  return entry;
}
function clearComboLinks() {
  if (!comboLinkGroup.visible && comboLinkActiveCount === 0 && comboLinkGroup.children.length === 0) return;
  while (comboLinkGroup.children.length) {
    const ch = comboLinkGroup.children[comboLinkGroup.children.length - 1];
    comboLinkGroup.remove(ch);
    if (ch.geometry && !sharedGeos.has(ch.geometry)) ch.geometry.dispose();
    if (ch.material && !ch.material.userData?.shared) {
      if (ch.material.map && !ch.material.userData?.sharedMap) ch.material.map.dispose();
      ch.material.dispose();
    }
  }
  comboLinkPulses.length = 0;
  comboLinkGroup.visible = false;
  comboLinkSig = '';
  comboLinkActiveCount = 0;
}
const comboPulseGeo = new THREE.SphereGeometry(0.18, 8, 8);
sharedGeos.add(comboPulseGeo);
function updateComboLinks(dt) {
  let src = null;
  if (buildMode && ghost.visible && ghostCell && !['floor', 'remove', 'removeTower'].includes(buildType) && TOWER_DEFS[buildType]) {
    src = { id: '__ghost__', type: buildType, x: ghost.position.x, y: FLOOR_Y + 1.85, z: ghost.position.z };
  } else if (inspectTowerId && towerViews.has(inspectTowerId)) {
    const tv = towerViews.get(inspectTowerId);
    src = { id: tv.id, type: tv.type, x: tv.group.position.x, y: tv.group.position.y + 1.85, z: tv.group.position.z };
  }
  if (!src) {
    clearComboLinks();
    return;
  }
  const srcCombos = getCombosForTower(src.type);
  const pairs = [];
  for (const tv of towerViews.values()) {
    if (tv.id === src.id) continue;
    let matched = null;
    for (const c of srcCombos) {
      if (c.auraBoost) continue;
      if (c.towers.includes(tv.type) && tv.type !== src.type) { matched = c; break; }
    }
    if (!matched && (src.type === 'aura' || tv.type === 'aura') && src.type !== tv.type) {
      const auraRange = towerRangeOf('aura', 1) + 2.5;
      if (Math.hypot(tv.group.position.x - src.x, tv.group.position.z - src.z) <= auraRange) {
        matched = TOWER_COMBOS.find((c) => c.auraBoost) || null;
      }
    }
    if (matched) pairs.push({ tv, combo: matched });
  }
  if (!pairs.length) {
    clearComboLinks();
    return;
  }
  const sig = src.id + ':' + src.type + '@' + src.x.toFixed(1) + ',' + src.z.toFixed(1) + '|' + pairs.map((p) => p.tv.id + ':' + p.combo.id).join(',');
  if (sig !== comboLinkSig) {
    clearComboLinks();
    comboLinkSig = sig;
    comboLinkGroup.visible = true;
    comboLinkActiveCount = pairs.length;
    for (const { tv, combo } of pairs) {
      const p0 = new THREE.Vector3(src.x, src.y, src.z);
      const p2 = new THREE.Vector3(tv.group.position.x, tv.group.position.y + 1.85, tv.group.position.z);
      const dist = p0.distanceTo(p2);
      const p1 = p0.clone().lerp(p2, 0.5);
      p1.y += Math.min(4.2, Math.max(1.4, dist * 0.28));
      const curve = new THREE.QuadraticBezierCurve3(p0, p1, p2);
      const cHex = parseInt(String(combo.color || '#38bdf8').replace('#', ''), 16) || 0x38bdf8;
      const tubeGeo = new THREE.TubeGeometry(curve, 24, 0.08, 6, false);
      const tubeMat = new THREE.MeshBasicMaterial({ color: cHex, transparent: true, opacity: 0.88, depthWrite: false });
      const tube = new THREE.Mesh(tubeGeo, tubeMat);
      tube.renderOrder = 25;
      comboLinkGroup.add(tube);

      const pulseMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, depthWrite: false });
      const pulse = new THREE.Mesh(comboPulseGeo, pulseMat);
      pulse.renderOrder = 26;
      comboLinkGroup.add(pulse);
      comboLinkPulses.push({ mesh: pulse, curve, t: Math.random() });

      const texEntry = getComboLinkLabelTex(combo.name, combo.color || '#38bdf8');
      const spMat = new THREE.SpriteMaterial({ map: texEntry.tex, transparent: true, depthTest: false, depthWrite: false, fog: false, toneMapped: false });
      spMat.userData.sharedMap = true;
      const sp = new THREE.Sprite(spMat);
      const midPt = curve.getPoint(0.5);
      sp.position.set(midPt.x, midPt.y + 0.55, midPt.z);
      sp.scale.set(2.3, 0.58, 1);
      sp.renderOrder = 980;
      comboLinkGroup.add(sp);
    }
  }
  for (const p of comboLinkPulses) {
    p.t = (p.t + dt * 0.85) % 1;
    p.mesh.position.copy(p.curve.getPoint(p.t));
  }
}

// ---------- 📊 左側精簡「已啟動屬性連攜」HUD ----------
function fmtComboDmg(n) {
  n = Math.round(Number(n) || 0);
  if (n >= 1000000) return (n / 1000000).toFixed(1) + 'M';
  if (n >= 1000) return (n / 1000).toFixed(1) + 'K';
  return String(n);
}
let _lastComboHudSig = '';
function updateComboHud() {
  const el = $('comboHud');
  if (!el) return;
  if (hubActive() || !me.id) { el.classList.add('hidden'); return; }
  const presentTypes = new Set();
  for (const tv of towerViews.values()) presentTypes.add(tv.type);
  const active = [];
  for (const c of TOWER_COMBOS) {
    if (c.auraBoost) continue;
    const hitCount = c.towers.filter((tp) => presentTypes.has(tp)).length;
    if (hitCount >= 2) active.push(c);
  }
  if (presentTypes.has('aura') && active.length > 0) {
    const auraC = TOWER_COMBOS.find((c) => c.auraBoost);
    if (auraC) active.push(auraC);
  }
  if (!active.length) {
    if (!el.classList.contains('hidden')) el.classList.add('hidden');
    _lastComboHudSig = '';
    return;
  }
  const stats = gs.comboStats || {};
  const sig = active.map((c) => {
    const st = stats[c.id];
    return c.id + ':' + (st ? st.count + ':' + st.totalDmg : '0');
  }).join('|');
  el.classList.remove('hidden');
  // 動態對齊在 .top-left、#stageSideHud 與 #starterGuide 下方，絕不重疊
  const tl = document.querySelector('.top-left');
  const ss = $('stageSideHud');
  const sg = $('starterGuide');
  let topY = 198;
  if (tl) { const r = tl.getBoundingClientRect(); if (r.height > 0) topY = Math.max(topY, Math.round(r.bottom + 8)); }
  if (ss && !ss.classList.contains('hidden') && !ss.classList.contains('hudHidden')) {
    const r = ss.getBoundingClientRect();
    if (r.height > 0) topY = Math.max(topY, Math.round(r.bottom + 8));
  }
  if (sg && !sg.classList.contains('hidden') && sg.style.display !== 'none' && getComputedStyle(sg).opacity !== '0') {
    const r = sg.getBoundingClientRect();
    if (r.height > 0 && r.bottom < window.innerHeight - 130) topY = Math.max(topY, Math.round(r.bottom + 8));
  }
  el.style.top = topY + 'px';
  if (sig === _lastComboHudSig) return;
  _lastComboHudSig = sig;
  let html = '<div class="chTitle">⚡ 已啟動連攜 <span>' + active.length + ' 組</span></div>';
  for (const c of active) {
    const st = stats[c.id] || { count: 0, totalDmg: 0 };
    const statHtml = c.auraBoost
      ? '<span class="chCnt">+40%</span>'
      : '<span class="chCnt">×' + st.count + '</span>' + (st.totalDmg > 0 ? '<span class="chDmg">' + fmtComboDmg(st.totalDmg) + '</span>' : '');
    html += '<div class="chRow" style="--cc:' + (c.color || '#38bdf8') + '" title="' + esc(c.name + '：' + c.desc) + '">'
      + '<span class="chName">' + esc(c.name) + '</span>'
      + '<span class="chStats">' + statHtml + '</span>'
      + '</div>';
  }
  el.innerHTML = html;
}
let _comboBoundsAt = 0, _comboTopY = 120, _comboBottomY = 600;
function updateComboLabels(dt) {
  if (!comboLabels.length) return;
  const now = performance.now();
  const W = window.innerWidth, H = window.innerHeight;
  if (now - _comboBoundsAt > 150) {
    _comboBoundsAt = now;
    const rs = document.getElementById('rightTopStack');
    const rsRect = rs && rs.getClientRects().length ? rs.getBoundingClientRect() : null;
    _comboTopY = Math.max(120, rsRect ? rsRect.bottom + 14 : 120);
    let bl = H - 110;
    const msg = document.getElementById('msg');
    if (msg && msg.textContent.trim() && msg.offsetParent !== null) { const mr = msg.getBoundingClientRect(); if (mr.height > 0) bl = Math.min(bl, mr.top - 8); }
    const help = document.getElementById('helpBtn');
    if (help && help.offsetParent !== null) { const hr = help.getBoundingClientRect(); if (hr.height > 0) bl = Math.min(bl, hr.top - 8); }
    _comboBottomY = bl;
  }
  let y = _comboTopY;
  const rightX = W - 16;
  const bottomLimit = _comboBottomY;
  for (let i = comboLabels.length - 1; i >= 0; i--) {
    const c = comboLabels[i];
    c.life -= dt;
    if (c.life <= 0) { c.el.remove(); comboLabels.splice(i, 1); continue; }
  }
  for (const c of comboLabels) {
    if (!c.hh) { c.hh = (c.el.offsetHeight || 28) / 2; c.hw = (c.el.offsetWidth || 120) / 2; }
    if (y + c.hh * 2 > bottomLimit) { c.el.style.display = 'none'; continue; }
    c.el.style.display = '';
    c.el.style.left = (rightX - c.hw) + 'px';
    c.el.style.top = (y + c.hh) + 'px';
    c.el.style.opacity = String(Math.max(0, Math.min(1, c.life / (c.maxLife * 0.35))));
    y += c.hh * 2 + 6;
  }
}

// ---------- 視覺升級：擊殺爆小方塊粒子（物件池 + 上限） ----------
const VOXEL_MAX = 140; // 20261229i 擊殺碎裂加量，仍用物件池與硬上限
const voxelBits = [];
const voxelBitGeo = new THREE.BoxGeometry(0.24, 0.24, 0.24);
sharedGeos.add(voxelBitGeo);
function voxelBurst(x, y, z, color, n = 8) {
  if (vfxOff()) return;
  let count = Math.min(n, 10);
  if (vfxReduced()) count = Math.max(1, Math.round(count * 0.35));
  const mat = sharedLambert(color);
  for (let i = 0; i < count; i++) {
    let b = null;
    for (let j = 0; j < voxelBits.length; j++) if (!voxelBits[j].active) { b = voxelBits[j]; break; }
    if (!b) {
      if (voxelBits.length >= VOXEL_MAX) { b = voxelBits[(voxelBitCursor = (voxelBitCursor + 1) % voxelBits.length)]; }
      else {
        const m = new THREE.Mesh(voxelBitGeo, mat);
        m.castShadow = false; m.receiveShadow = false;
        b = { m, v: new THREE.Vector3(), active: false, life: 0, bounced: 0 };
        voxelBits.push(b); scene.add(m);
      }
    }
    b.m.material = mat;
    b.m.visible = true; b.active = true;
    b.m.position.set(x + (Math.random() - 0.5) * 0.4, y + Math.random() * 0.4, z + (Math.random() - 0.5) * 0.4);
    b.m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    b.m.scale.setScalar(0.8 + Math.random() * 0.5);
    b.baseScale = b.m.scale.x;
    const a = Math.random() * Math.PI * 2, sp = 2 + Math.random() * 2.6;
    b.v.set(Math.cos(a) * sp, 3.2 + Math.random() * 2.6, Math.sin(a) * sp);
    b.life = 0.55; b.bounced = 0;
  }
}
let voxelBitCursor = 0;
const BIG_MOB_KINDS = new Set(['sky_cloudwhale', 'sky_stormbird', 'magma_golem', 'magma_warden', 'magma_juggernaut', 'golem']);
function deathShatter(x, y, z, color, isBoss, mv) {
  if (vfxOff()) return;
  const big = !!(mv && BIG_MOB_KINDS.has(mv.kind));
  let n = isBoss ? 22 : big ? 12 : 8;
  if (settings.quality === 'low') n = Math.max(3, Math.ceil(n * 0.6));
  if (vfxReduced()) n = Math.max(2, Math.round(n * 0.4));
  const mat = sharedLambert(color);
  for (let i = 0; i < n; i++) {
    let b = null;
    for (let j = 0; j < voxelBits.length; j++) if (!voxelBits[j].active) { b = voxelBits[j]; break; }
    if (!b) {
      if (voxelBits.length >= VOXEL_MAX) { b = voxelBits[(voxelBitCursor = (voxelBitCursor + 1) % voxelBits.length)]; }
      else { const m = new THREE.Mesh(voxelBitGeo, mat); m.castShadow = false; m.receiveShadow = false; b = { m, v: new THREE.Vector3(), active: false, life: 0, bounced: 0 }; voxelBits.push(b); scene.add(m); }
    }
    b.m.material = mat;
    b.m.visible = true; b.active = true;
    const spread = isBoss ? 1.4 : 0.6;
    b.m.position.set(x + (Math.random() - 0.5) * spread, y + Math.random() * (isBoss ? 1.6 : 0.6), z + (Math.random() - 0.5) * spread);
    b.m.rotation.set(Math.random() * 3, Math.random() * 3, Math.random() * 3);
    b.m.scale.setScalar((isBoss ? 1.0 : 0.75) + Math.random() * 0.6);
    b.baseScale = b.m.scale.x;
    const a = Math.random() * Math.PI * 2, sp = (isBoss ? 3.0 : 2.2) + Math.random() * 2.8;
    b.v.set(Math.cos(a) * sp, 3.4 + Math.random() * 3.0, Math.sin(a) * sp);
    b.life = 0.85; b.bounced = 0;
  }
}
function updateVoxelBits(dt) {
  for (const b of voxelBits) {
    if (!b.active) continue;
    b.life -= dt;
    if (b.life <= 0) { b.active = false; b.m.visible = false; continue; }
    b.v.y -= 16 * dt;
    b.m.position.addScaledVector(b.v, dt);
    b.m.rotation.x += dt * 7; b.m.rotation.z += dt * 5;
    const gy = Math.max(heightAt(b.m.position.x, b.m.position.z), 1.0) + 0.12;
    if (b.m.position.y < gy) {
      b.m.position.y = gy;
      if (b.v.y < -1.2 && b.bounced < 1) { b.v.y = -b.v.y * 0.38; b.v.x *= 0.6; b.v.z *= 0.6; b.bounced++; }
      else { b.v.set(0, 0, 0); }
    }
    b.m.scale.setScalar(b.baseScale * Math.min(1, b.life / 0.35));
  }
}

const TRACER_MAX = 36;
const tracers = [];
let tracerCursor = 0;
const _trStart = new THREE.Vector3(), _trEnd = new THREE.Vector3();
function tracer(a, b, color = 0xfff2a0, thick = 0.06, life = 0.07) {
  if (vfxOff()) return;
  _trStart.set(a.x, a.y, a.z);
  _trEnd.set(b.x, b.y, b.z);
  const len = Math.max(0.05, _trStart.distanceTo(_trEnd));
  const mat = sharedBasic(color);
  let t = null;
  for (let j = 0; j < tracers.length; j++) if (!tracers[j].active) { t = tracers[j]; break; }
  if (!t) {
    if (tracers.length >= TRACER_MAX) {
      t = tracers[(tracerCursor = (tracerCursor + 1) % tracers.length)];
    } else {
      const m = new THREE.Mesh(boxGeo, mat);
      m.castShadow = false; m.receiveShadow = false;
      scene.add(m);
      t = { m, life: 0, active: false };
      tracers.push(t);
    }
  }
  t.m.material = mat;
  t.m.scale.set(thick, thick, len);
  t.m.position.copy(_trStart).lerp(_trEnd, 0.5);
  t.m.lookAt(_trEnd);
  t.m.visible = true;
  t.active = true;
  t.life = life;
}


// ---------- 🦅 飛鳥坐騎（按 Z 騎乘升空） ----------
const MOUNT_FLY_HEIGHT = 4.0;
const MOUNT_SPEED_MULT = 1.45;
let mounted = false;
let myTrialFlight = 0;
function currentMountDef() { return MOUNTS[meta.equippedMount] || MOUNTS.sky_bird; }
// 🐎 坐騎模型改由 public/mount-models.js 模組建構（window.MountModels）；模組尚未載入時退回簡易方塊
function makeBirdMount(mountId = 'sky_bird') {
  const MM = window.MountModels;
  if (MM && MM.buildMount) return MM.buildMount(mountId);
  const g = new THREE.Group();
  g.add(voxel(0.7, 0.45, 1.1, 0x38bdf8, 0, 0, 0));
  g.position.y = -0.35; g.visible = false;
  return { group: g, mountId, phase: 0 };
}
function ensureMountMesh(av, mountId) {
  const id = MOUNTS[mountId] ? mountId : 'sky_bird';
  if (av.bird && av.bird.mountId === id) return av.bird;
  if (av.bird) { av.group.remove(av.bird.group); disposeObject3D(av.bird.group); }
  av.bird = makeBirdMount(id);
  av.group.add(av.bird.group);
  return av.bird;
}
// 🪑 騎乘坐姿：本機玩家、遠端隊友共用（坐騎模型模組提供）
function applyRiderPoseFor(av, mountId) {
  const MM = window.MountModels;
  if (MM && MM.applyRiderPose) MM.applyRiderPose(av, mountId, performance.now() * 0.001);
}
function animateBird(bird, dt, flying, motion) {
  if (!bird || !bird.group.visible) return;
  const MM = window.MountModels;
  if (MM && MM.animateMount && bird.anim) MM.animateMount(bird, dt, flying, motion);
}
// 🐉 把水平位移換算成坐騎自身朝向座標：fwd 前(+)/後(-)、strafe 右(+)/左(-)、speed 0..1
// 本機與遠端玩家都用「這一幀實際移動的距離」推算，撞牆停住時會自然回到懸停姿勢。
const MOUNT_MOTION_REF_SPEED = 7.5;
function mountMotionFromDelta(bird, dt, dx, dz, yaw) {
  if (!bird) return undefined;
  const mm = bird._motion || (bird._motion = { fwd: 0, strafe: 0, speed: 0 });
  if (!(dt > 0)) return mm;
  let vx = dx / dt, vz = dz / dt;
  if (!Number.isFinite(vx) || !Number.isFinite(vz) || Math.hypot(vx, vz) > 60) { vx = 0; vz = 0; } // 傳送／重生的瞬間跳動忽略
  const fx = Math.sin(yaw), fz = Math.cos(yaw);       // 角色本地 +z ＝ 面向方向
  const rx = -Math.cos(yaw), rz = Math.sin(yaw);      // 面向方向的右手邊
  const sp = Math.hypot(vx, vz);
  const ref = Math.max(MOUNT_MOTION_REF_SPEED, sp);
  const tF = (vx * fx + vz * fz) / ref, tS = (vx * rx + vz * rz) / ref, tP = Math.min(1, sp / MOUNT_MOTION_REF_SPEED);
  const k = Math.min(1, dt * 10);
  mm.fwd += (tF - mm.fwd) * k; mm.strafe += (tS - mm.strafe) * k; mm.speed += (tP - mm.speed) * k;
  return mm;
}
function trialFlightLeft() { const v = myTrialFlight; return typeof v === 'number' ? v : 0; }
function hasMount() { return (normalizeOwnedMounts(meta.ownedMounts).length > 0 && !!meta.equippedMount) || trialFlightLeft() > 0; }
function currentMountDefSafe() { return (meta.equippedMount && currentMountDef()) || { id: 'sky_bird', icon: '🦅', name: '試飛坐騎' }; }
function toggleMount() {
  if (!hasMount()) { showToast('🦅 需先至主城商店購買飛行坐騎（300💎 起）', 2); return; }
  const mt = currentMountDefSafe();
  const trial = !(normalizeOwnedMounts(meta.ownedMounts).length > 0 && !!meta.equippedMount);
  mounted = !mounted;
  if (mounted) { me.vy = 0; me.onGround = false; }
  if (avatar) { const b = ensureMountMesh(avatar, mt.id); b.group.visible = mounted; }
  showToast(mounted ? mt.icon + ' 騎上' + mt.name + (trial ? '（浮空群島試飛，剩餘 ' + trialFlightLeft() + ' 秒）' : '') + '！再按 Z 降落' : mt.icon + ' ' + mt.name + '降落', 3);
  lastMoveSig = '';
}
// ---------------- local player state ----------------
const me = {
  id: 0, name: '', pos: new THREE.Vector3(0, 4, 0), vy: 0, yaw: 0, onGround: false,
  hp: 100, kills: 0, gold: 250, weapon: 'class', playerClass: DEFAULT_CLASS, classLevels: { swordsman: 1, shieldbearer: 1, engineer: 1 }, classTech: { a: 0, b: 0 }, techSpeedBonus: 0, techSpeedEnd: 0, classLocked: false, classCdEnd: {}, ammo: 30, reloading: 0,
  dead: 0, lastShot: 0,
  spawn: new THREE.Vector3(0, 4, 0),
  gunType: 'rifle', gunLevel: 1, bladeLevel: 1,
};
const inv = { items: [], gun: null, blade: null };
const gs = { coreHp: 20, maxCoreHp: 20, floorQuota: FLOOR_START_QUOTA, floorQuotaMax: FLOOR_MAX_QUOTA, crystalState: 'dormant', difficulty: null, remainingMobs: 0, totalMobs: 0, over: false, endlessWave: 0, nextWaveIn: 0, unlockedIslands: 1, awaitingIslandLink: false, nextWaveBlockedByIsland: false, allIslandsConnected: false, islands: [] };
let avatar = null;
const remotes = new Map();
const mobViews = new Map();

let camYaw = 0, camPitch = 0.28;


// ---------- 視覺升級：怪物行進路線地面預覽線 ----------
let mobPath = undefined; // 保留相容（第 1 座島）
let mobPaths = []; // 所有已連通怪物島之路徑清單
let pathRevealState = 'idle'; // idle | waiting（進場動畫播放中，隱藏免費石板路）| revealing | shown
let pathRevealT = 0;
let pathRevealSfxOk = null;
let pathRevealCount = 0;
const PATH_REVEAL_DUR = 0.85; // 免費石板路逐格鋪出時間（秒）

let mobPathIds = []; // 與 mobPaths 對應的怪物島 id（決定專屬顏色）
let mobPathSig = '';
function setMobPaths(pathsList, ids) {
  const list = [], idl = [];
  (pathsList || []).forEach((p, i) => {
    if (!p || p.length < 2) return;
    list.push(p.map((q) => ({ x: q.x, z: q.z })));
    idl.push(ids && ids[i] !== undefined ? Number(ids[i]) : i);
  });
  mobPaths = list; mobPathIds = idl;
  mobPath = mobPaths.length ? mobPaths[0] : null;
  const sig = JSON.stringify([idl, list]);
  if (sig !== mobPathSig) { mobPathSig = sig; rebuildIslandPathLines(); }
}
function setIslandPathsFromMsg(m) {
  // 🧭 優先用 previewPaths（含尚未連通的新怪物島建議最短路線），沒有才退回 paths
  const src = (m.previewPaths && typeof m.previewPaths === 'object' && Object.keys(m.previewPaths).length) ? m.previewPaths
    : ((m.paths && typeof m.paths === 'object') ? m.paths : null);
  if (!src) return false;
  const ids = Object.keys(src).map(Number).filter((k) => Number.isInteger(k)).sort((a, b) => a - b);
  setMobPaths(ids.map((k) => src[k]), ids);
  return true;
}
function setMobPath(pth) {
  setMobPaths(pth && pth.length >= 2 ? [pth] : []);
}
let localPathSig = '';
function syncLocalPath() {
  if (!_pathDirty || !playerTiles.size) return;
  _pathDirty = false;
  const tl = towerList();
  const n = Math.max(1, gs.unlockedIslands || 1);
  const sig = n + '|' + MONSTER_ISLANDS.map((m) => m.tile.gx + ',' + m.tile.gz).join('/') + '|' + pillarTileSetLocal.size + '|' + monsterTiles.size + '|' + [...playerTiles].sort().join(';') + '#' + tl.filter((t) => !(TOWER_DEFS[t.type] && TOWER_DEFS[t.type].walkable)).map((t) => t.x + ',' + t.z).sort().join(';');
  if (sig === localPathSig) return;
  localPathSig = sig;
  const blocked = blockingTowerTilesOf(tl);
  const all = [], ids = [];
  for (let i = 0; i < n && i < MONSTER_ISLANDS.length; i++) {
    const real = findPathFrom(MONSTER_ISLANDS[i].tile, playerTiles, monsterTiles, blocked);
    const p = real && real.length >= 2 ? real : suggestIslandPathLocal(MONSTER_ISLANDS[i], blocked);
    if (p && p.length >= 2) { all.push(p); ids.push(MONSTER_ISLANDS[i].id); }
  }
  setMobPaths(all, ids);
}
// ---------- T-127：每座已解鎖怪物塔的專屬亮色最短路徑 ----------
const ISLAND_PATH_COLORS = [
  { line: 0xffc233, glow: 0xfff6cc, arrow: 0xffe082, name: '金黃', css: '#ffd54f' },
  { line: 0xff2bd6, glow: 0xffd6f7, arrow: 0xff7ae8, name: '紫紅', css: '#ff5ce1' },
  { line: 0xff8a1c, glow: 0xffe0b2, arrow: 0xffb74d, name: '琥珀', css: '#ffb74d' },
  { line: 0x1de9b6, glow: 0xd6fff5, arrow: 0x64ffda, name: '青綠', css: '#64ffda' },
];
const islandPathColor = (id) => ISLAND_PATH_COLORS[((id % ISLAND_PATH_COLORS.length) + ISLAND_PATH_COLORS.length) % ISLAND_PATH_COLORS.length];
const islandPathGroup = new THREE.Group();
islandPathGroup.visible = false;
scene.add(islandPathGroup);
const islandPathLineMats = ISLAND_PATH_COLORS.map((c) => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.DoubleSide,
  uniforms: { uTime: { value: 0 }, uOpacity: { value: 0.9 }, uColor: { value: new THREE.Color(c.line) }, uGlow: { value: new THREE.Color(c.glow) } },
  vertexShader: 'attribute float aDist; varying float vDist; varying vec2 vUv; void main(){ vDist = aDist; vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: `uniform float uTime; uniform float uOpacity; uniform vec3 uColor; uniform vec3 uGlow; varying float vDist; varying vec2 vUv;
    void main(){
      float f = fract(vDist * 0.55 - uTime * 0.85);
      float dash = smoothstep(0.0, 0.1, f) * (1.0 - smoothstep(0.5, 0.62, f));
      float across = abs(vUv.y - 0.5) * 2.0;
      float core = 1.0 - smoothstep(0.45, 0.85, across);
      float glow = (1.0 - smoothstep(0.1, 1.0, across)) * 0.55;
      float a = (0.42 * core + dash * core * 0.58 + glow * (0.4 + 0.6 * dash)) * uOpacity;
      if (a < 0.01) discard;
      gl_FragColor = vec4(mix(uColor, uGlow, dash * core * 0.6), min(1.0, a));
    }`,
}));
const islandPathArrowGeo = (() => {
  const g = new THREE.BufferGeometry();
  const v = new Float32Array([0.62, 0, 0, -0.3, 0, 0.5, -0.06, 0, 0, -0.3, 0, -0.5, -0.06, 0, 0, 0.62, 0, 0]);
  g.setAttribute('position', new THREE.BufferAttribute(v, 3));
  return g;
})();
const islandPathArrowMats = ISLAND_PATH_COLORS.map((c) => new THREE.MeshBasicMaterial({ color: c.arrow, transparent: true, opacity: 0.95, depthWrite: false, depthTest: false, side: THREE.DoubleSide }));
const islandPathDotGeo = new THREE.SphereGeometry(0.26, 8, 6);
const islandPathDots = [];
let islandPathOpacity = 0;
let islandPathLineCount = 0;
function islandPathGroundY(x, z) {
  const { gx, gz } = worldToTile(x, z);
  const k = tkey(gx, gz);
  return (playerTiles.has(k) || monsterTiles.has(k) || isStarterPlayerTile(gx, gz)) ? FLOOR_Y : 0.35;
}
function islandTilesOfLocal(isl) {
  const out = [];
  for (let gx = isl.tile.gx - 1; gx <= isl.tile.gx + 1; gx++) for (let gz = isl.tile.gz - 1; gz <= isl.tile.gz + 1; gz++) out.push(tkey(gx, gz));
  return out;
}
function suggestIslandPathLocal(isl, blocked) {
  const b = { gxMin: -18, gxMax: 18, gzMin: -18, gzMax: 18 };
  const start = tkey(isl.tile.gx, isl.tile.gz), goal = tkey(CORE_TILE.gx, CORE_TILE.gz);
  const otherMonster = new Set();
  for (const o of MONSTER_ISLANDS) {
    if (o.id === isl.id) continue;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) otherMonster.add(tkey(o.tile.gx + dx, o.tile.gz + dz));
  }
  const passable = (gx, gz, k) => {
    if (gx < b.gxMin || gx > b.gxMax || gz < b.gzMin || gz > b.gzMax) return false;
    if (canyonWalls.has(k) || pillarTileSetLocal.has(k) || otherMonster.has(k)) return false;
    if (blocked && blocked.has(k)) return false;
    if (highlandTiles.has(k) && !playerTiles.has(k)) return false;
    return true;
  };
  const prev = new Map([[start, null]]);
  const q = [start];
  let head = 0;
  while (head < q.length) {
    const cur = q[head++];
    if (cur === goal) break;
    const [gx, gz] = cur.split(',').map(Number);
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = gx + dx, nz = gz + dz, nk = tkey(nx, nz);
      if (prev.has(nk)) continue;
      if (nk !== goal && !passable(nx, nz, nk)) continue;
      prev.set(nk, cur);
      q.push(nk);
    }
  }
  if (!prev.has(goal)) return null;
  const out = [];
  for (let k = goal; k !== null; k = prev.get(k)) { const [gx, gz] = k.split(',').map(Number); out.push({ x: gx * TILE_SIZE, z: gz * TILE_SIZE }); }
  return out.reverse();
}
function rebuildIslandPathLines() {
  for (const c of [...islandPathGroup.children]) { islandPathGroup.remove(c); if (c.geometry && c.geometry !== islandPathArrowGeo && c.geometry !== islandPathDotGeo) c.geometry.dispose(); }
  islandPathDots.length = 0;
  islandPathLineCount = 0;
  if (!mobPaths.length) { islandPathGroup.visible = false; return; }
  const W = 0.62;
  mobPaths.forEach((pts, pi) => {
    const id = mobPathIds[pi] !== undefined ? mobPathIds[pi] : pi;
    const ci = ((id % 4) + 4) % 4;
    const yOff = 0.05 + pi * 0.035;
    const pos = [], uv = [], dist = [], idx = [];
    let acc = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz) || 1;
      const nx = -dz / len * W / 2, nz = dx / len * W / 2;
      const ya = islandPathGroundY(a.x, a.z) + yOff, yb = islandPathGroundY(b.x, b.z) + yOff;
      const base = pos.length / 3;
      pos.push(a.x + nx, ya, a.z + nz, a.x - nx, ya, a.z - nz, b.x + nx, yb, b.z + nz, b.x - nx, yb, b.z - nz);
      uv.push(0, 0, 0, 1, 1, 0, 1, 1);
      dist.push(acc, acc, acc + len, acc + len);
      idx.push(base, base + 1, base + 2, base + 2, base + 1, base + 3);
      acc += len;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    geo.setAttribute('aDist', new THREE.Float32BufferAttribute(dist, 1));
    geo.setIndex(idx);
    const line = new THREE.Mesh(geo, islandPathLineMats[ci]);
    line.renderOrder = 6 + pi; line.frustumCulled = false;
    islandPathGroup.add(line);
    islandPathLineCount++;
    let next = 1.6, run = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i], b = pts[i + 1];
      const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz) || 1;
      while (next <= run + len) {
        const t = (next - run) / len;
        const x = a.x + dx * t, z = a.z + dz * t;
        const ar = new THREE.Mesh(islandPathArrowGeo, islandPathArrowMats[ci]);
        ar.position.set(x, islandPathGroundY(x, z) + yOff + 0.012, z);
        ar.rotation.y = Math.atan2(-dz, dx);
        ar.renderOrder = 8 + pi;
        islandPathGroup.add(ar);
        next += 3;
      }
      run += len;
    }
    const cum = [0];
    for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
    const total = cum[cum.length - 1];
    const dotN = Math.max(2, Math.min(6, Math.round(total / 7)));
    for (let d = 0; d < dotN; d++) {
      const dot = new THREE.Mesh(islandPathDotGeo, islandPathArrowMats[ci]);
      dot.renderOrder = 9 + pi;
      islandPathGroup.add(dot);
      islandPathDots.push({ mesh: dot, pts, cum, total, off: d / dotN, yOff });
    }
  });
}
function updateIslandPathLines(dt, t) {
  const introOn = !!(stageIntro && stageIntro.isActive());
  let target = 0;
  if (mobPaths.length && me.id && !hubActive() && !introOn && !gs.over) {
    target = (buildMode || gs.awaitingIslandLink) ? 1.0 : (gs.crystalState === 'active' ? 0.72 : 0.92);
  }
  islandPathOpacity += (target - islandPathOpacity) * Math.min(1, dt * 6);
  for (const m of islandPathLineMats) { m.uniforms.uTime.value = t; m.uniforms.uOpacity.value = islandPathOpacity; }
  for (const m of islandPathArrowMats) m.opacity = Math.min(1, islandPathOpacity * 1.05);
  // 🔮 20261228u 沿路徑奔跑的發光圓球只在開戰前的備戰預覽顯示；開戰（水晶啟動）後、結算／結束時一律隱藏
  const pathDotsPreview = gs.crystalState !== 'active' && !gs.over && hub.phase !== 'harvest' && hub.phase !== 'victory' && hub.phase !== 'gameover';
  for (const d of islandPathDots) {
    if (d.mesh.visible !== pathDotsPreview) d.mesh.visible = pathDotsPreview;
    if (!pathDotsPreview) continue;
    const f = ((t * 0.16 + d.off) % 1) * d.total;
    let i = 1;
    while (i < d.cum.length - 1 && d.cum[i] < f) i++;
    const a = d.pts[i - 1], b = d.pts[i];
    const seg = (d.cum[i] - d.cum[i - 1]) || 1, k = Math.max(0, Math.min(1, (f - d.cum[i - 1]) / seg));
    const x = a.x + (b.x - a.x) * k, z = a.z + (b.z - a.z) * k;
    d.mesh.position.set(x, islandPathGroundY(x, z) + d.yOff + 0.3 + Math.sin(t * 5 + d.off * 6) * 0.06, z);
    const edge = Math.min(f, d.total - f);
    d.mesh.scale.setScalar(Math.max(0.05, Math.min(1, edge / 1.5)) * (1 + 0.15 * Math.sin(t * 7 + d.off * 9)));
  }
  islandPathGroup.visible = mobPaths.length > 0 && islandPathOpacity > 0.02;
}

// ---------- T-127：第 2 座（及後續）怪物塔「海面升起＋光柱爆發＋震波」生成動畫 ----------
const islandSpawnAnims = [];
const islandSpawnSeen = new Set([0]);
let islandSpawnBaselining = true; // 進場／重連／開局的第一次同步只記錄，不播動畫
let islandSpawnAnimCount = 0;
const ISLAND_SPAWN_DUR = 1.9;
const easeOutBack = (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const easeOutCubic = (x) => 1 - Math.pow(1 - x, 3);
let islandSpawnBannerTimer = 0;
function showIslandSpawnBanner(id) {
  const isl = MONSTER_ISLANDS[id] || MONSTER_ISLANDS[1];
  const c = islandPathColor(id);
  let el = document.getElementById('islandSpawnBanner');
  if (!el) { el = document.createElement('div'); el.id = 'islandSpawnBanner'; el.className = 'hidden'; document.body.appendChild(el); }
  el.style.setProperty('--isc', c.css);
  el.innerHTML = '<div class="isbTitle">⚠️ 第 ' + (id + 1) + ' 座怪物塔已從海面升起！</div><div class="isbSub">新出怪路線已標記（<span style="color:' + c.css + '">' + c.name + '路徑</span>）· 出現在' + isl.label + '，請鋪地板連上它</div>';
  el.classList.remove('hidden', 'fadeOut');
  void el.offsetWidth;
  el.classList.add('show');
  clearTimeout(islandSpawnBannerTimer);
  islandSpawnBannerTimer = setTimeout(() => { el.classList.add('fadeOut'); islandSpawnBannerTimer = setTimeout(() => { el.classList.add('hidden'); el.classList.remove('show', 'fadeOut'); }, 600); }, 4500);
}
function hideIslandSpawnBanner() {
  clearTimeout(islandSpawnBannerTimer);
  const el = document.getElementById('islandSpawnBanner');
  if (el) { el.classList.add('hidden'); el.classList.remove('show', 'fadeOut'); }
}
const islandSpawnDeferred = [];
function waveDraftModalOpen() { const el = document.getElementById('waveDraftModal'); return !!el && !el.classList.contains('hidden'); }
function flushDeferredIslandSpawns() {
  if (!islandSpawnDeferred.length || waveDraftModalOpen()) return;
  if (hubActive()) { islandSpawnDeferred.length = 0; return; }
  for (const id of islandSpawnDeferred.splice(0)) startIslandSpawnAnim(id);
}
function startIslandSpawnAnim(id) {
  // 波末三選一彈窗蓋住畫面時先排隊，等玩家選完卡（或超時自動選）關閉彈窗後再播放升起動畫與警訊
  if (waveDraftModalOpen()) { if (!islandSpawnDeferred.includes(id)) islandSpawnDeferred.push(id); return; }
  const isl = MONSTER_ISLANDS[id];
  const view = monsterCrystalViews.get(id);
  if (!isl || !view || id <= 0) return;
  if (islandSpawnAnims.some((a) => a.id === id)) return;
  const c = islandPathColor(id);
  const M = isl.pos;
  const fx = new THREE.Group();
  fx.position.set(M.x, 0, M.z);
  const proxy = new THREE.Group();
  const topMat = new THREE.MeshLambertMaterial({ color: 0x3a3340 });
  const topMat2 = new THREE.MeshLambertMaterial({ color: 0x2a2430 });
  const sideMat = new THREE.MeshLambertMaterial({ color: 0x1d1822 });
  for (const k of islandTilesOfLocal(isl)) {
    const [gx, gz] = k.split(',').map(Number);
    const w = tileToWorld(gx, gz);
    const top = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE, 1, TILE_SIZE), ((gx + gz) % 2 === 0) ? topMat : topMat2);
    top.position.set(w.x - M.x, FLOOR_Y - 0.5, w.z - M.z); top.castShadow = true;
    const side = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE, 2.2, TILE_SIZE), sideMat);
    side.position.set(w.x - M.x, FLOOR_Y - 2.1, w.z - M.z);
    proxy.add(top, side);
  }
  fx.add(proxy);
  const beamMat = new THREE.MeshBasicMaterial({ color: c.line, transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 2.2, 46, 20, 1, true), beamMat);
  beam.position.y = 23;
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.7, 46, 12, 1, true), coreMat);
  core.position.y = 23;
  fx.add(beam, core);
  const beamLight = new THREE.PointLight(c.line, 0, 30);
  beamLight.position.y = 5;
  fx.add(beamLight);
  const rings = [];
  for (let i = 0; i < 3; i++) {
    const rm = new THREE.MeshBasicMaterial({ color: i === 1 ? 0xffffff : c.line, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.86, 1.0, 48), rm);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.12 + i * 0.02;
    fx.add(ring);
    rings.push(ring);
  }
  const parts = [];
  const pGeo = new THREE.BoxGeometry(0.28, 0.28, 0.28);
  for (let i = 0; i < 34; i++) {
    const pm = new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? 0xffffff : (i % 3 === 1 ? c.line : c.arrow), transparent: true, opacity: 0.95, depthWrite: false });
    const p = new THREE.Mesh(pGeo, pm);
    const ang = Math.random() * Math.PI * 2, rad = 1.2 + Math.random() * 3.2;
    p.position.set(Math.cos(ang) * rad, -1 + Math.random() * 1.5, Math.sin(ang) * rad);
    p.userData = { vy: 4 + Math.random() * 6, spin: (Math.random() - 0.5) * 8, delay: Math.random() * 0.5 };
    fx.add(p);
    parts.push(p);
  }
  scene.add(fx);
  const hidden = islandTilesOfLocal(isl).filter((k) => tileMeshes.has(k));
  for (const k of hidden) islandRiseHidden.add(k);
  if (hidden.length) { markTilesDirty(); rebuildTileInstanced(); }
  const riseDepth = 11;
  view.root.position.y = -riseDepth;
  proxy.position.y = -riseDepth;
  islandSpawnAnims.push({ id, t: 0, fx, proxy, beam, core, beamMat, coreMat, beamLight, rings, parts, view, hidden, riseDepth, burstDone: false });
  islandSpawnAnimCount++;
  audio.playSfx('islandRise');
  showIslandSpawnBanner(id);
}
function finishIslandSpawnAnim(a) {
  scene.remove(a.fx);
  disposeObject3D(a.fx);
  for (const k of a.hidden) islandRiseHidden.delete(k);
  if (a.view && a.view.root) a.view.root.position.y = 0;
  markTilesDirty(); rebuildTileInstanced();
}
function clearIslandSpawnAnims() {
  for (const a of islandSpawnAnims) finishIslandSpawnAnim(a);
  islandSpawnAnims.length = 0;
  if (islandRiseHidden.size) { islandRiseHidden.clear(); markTilesDirty(); }
  islandSpawnSeen.clear(); islandSpawnSeen.add(0);
  islandSpawnDeferred.length = 0;
  hideIslandSpawnBanner();
}
function updateIslandSpawnAnims(dt) {
  if (!islandSpawnAnims.length) return;
  if (hubActive()) { clearIslandSpawnAnims(); return; }
  for (let i = islandSpawnAnims.length - 1; i >= 0; i--) {
    const a = islandSpawnAnims[i];
    a.t += dt;
    const t = a.t, D = ISLAND_SPAWN_DUR;
    const riseK = Math.min(1, t / (D * 0.72));
    const y = -a.riseDepth * (1 - easeOutBack(riseK));
    if (a.view && a.view.root && monsterCrystalViews.get(a.id) === a.view) a.view.root.position.y = y;
    a.proxy.position.y = y;
    const bIn = Math.max(0, Math.min(1, (t - 0.15) / 0.3));
    const bOut = t > D * 0.75 ? Math.max(0, 1 - (t - D * 0.75) / (D * 0.55)) : 1;
    const flick = 0.85 + 0.15 * Math.sin(t * 28);
    a.beamMat.opacity = 0.42 * bIn * bOut * flick;
    a.coreMat.opacity = 0.55 * bIn * bOut;
    a.beam.scale.set(0.6 + 0.4 * easeOutCubic(bIn), 1, 0.6 + 0.4 * easeOutCubic(bIn));
    a.beam.rotation.y += dt * 1.6;
    a.beamLight.intensity = 40 * bIn * bOut;
    if (!a.burstDone && t >= D * 0.72) {
      a.burstDone = true;
      const c = islandPathColor(a.id);
      const P = a.fx.position;
      burst(P.x, FLOOR_Y + 3, P.z, c.line, 30, 9);
      burst(P.x, FLOOR_Y + 4.5, P.z, 0xffffff, 16, 6);
    }
    a.rings.forEach((r, ri) => {
      const rt = t - 0.1 - ri * 0.28;
      if (rt <= 0) { r.material.opacity = 0; return; }
      const k = Math.min(1, rt / 1.25);
      const s = 1.5 + easeOutCubic(k) * (9 + ri * 2.5);
      r.scale.set(s, s, 1);
      r.material.opacity = 0.9 * (1 - k);
    });
    for (const p of a.parts) {
      const pt = t - p.userData.delay;
      if (pt <= 0) { p.visible = false; continue; }
      p.visible = true;
      p.position.y += p.userData.vy * dt;
      p.rotation.x += p.userData.spin * dt; p.rotation.y += p.userData.spin * dt;
      p.material.opacity = Math.max(0, 0.95 * (1 - pt / 2.0));
    }
    if (t >= D + 1.0) {
      finishIslandSpawnAnim(a);
      islandSpawnAnims.splice(i, 1);
    }
  }
}
function checkIslandSpawnAnims(prevCount) {
  const n = Math.max(1, gs.unlockedIslands || 1);
  for (let id = 1; id < n; id++) {
    if (islandSpawnSeen.has(id)) continue;
    islandSpawnSeen.add(id);
    if (!islandSpawnBaselining && !hubActive() && gameEnteredNow()) startIslandSpawnAnim(id);
  }
  for (const id of [...islandSpawnSeen]) if (id >= n) islandSpawnSeen.delete(id);
}

function beginPathRevealWait() {
  pathRevealState = 'waiting';
  pathRevealT = 0;
  freePathHidden = new Set(freePathOrder.filter((k) => freePathTiles.has(k)));
  if (freePathHidden.size) { markTilesDirty(); rebuildTileInstanced(); }
}
function startPathReveal() {
  if (pathRevealState !== 'waiting') return;
  pathRevealState = 'revealing';
  pathRevealT = 0;
  pathRevealSfxOk = audio.playSfx('pathReveal');
  pathRevealCount++;
}
function updatePathPreview(dt) {
  syncLocalPath();
  const introOn = !!(stageIntro && stageIntro.isActive());
  if (pathRevealState === 'waiting' && !introOn) startPathReveal(); // 地形動畫結束（或跳過）當下立刻逐格鋪出石板路
  if (pathRevealState === 'revealing') {
    pathRevealT += dt;
    const total = freePathOrder.length;
    const targetShown = total > 0 ? Math.min(total, Math.ceil((pathRevealT / PATH_REVEAL_DUR) * total)) : 0;
    let changed = false;
    for (let i = 0; i < targetShown; i++) {
      const k = freePathOrder[i];
      if (freePathHidden.delete(k)) {
        changed = true;
        const [gx, gz] = k.split(',').map(Number);
        const c = tileToWorld(gx, gz);
        burst(c.x, FLOOR_Y + 0.15, c.z, 0xcbd5e1, 3, 2.2);
      }
    }
    if (pathRevealT >= PATH_REVEAL_DUR || freePathHidden.size === 0) {
      if (freePathHidden.size > 0) { freePathHidden.clear(); changed = true; }
      pathRevealState = 'shown';
    }
    if (changed) markTilesDirty();
  }
}

// ---------- 視覺升級：頭頂標籤依距離淡出 + Lv1 砲台標籤規則 ----------
const _lblPos = new THREE.Vector3();
const _aimO = new THREE.Vector3(), _aimD = new THREE.Vector3(), _aimQ = new THREE.Vector3();
function aimedTowerId() {
  if (!me.id || !towerViews.size) return null;
  raycaster.setFromCamera(_aimCenter, camera);
  _aimO.copy(raycaster.ray.origin); _aimD.copy(raycaster.ray.direction);
  const dx = _aimD.x, dy = _aimD.y, dz = _aimD.z;
  const dXZ2 = dx * dx + dz * dz;
  let best = null, bestT = Infinity;
  for (const [id, tv] of towerViews) {
    const p = tv.group.position;
    let hitT = -1;
    if (dXZ2 > 1e-6) {
      const rx = p.x - _aimO.x, rz = p.z - _aimO.z;
      const t = (rx * dx + rz * dz) / dXZ2;
      if (t > 0.3 && t < 45) {
        const py = _aimO.y + dy * t;
        if (py >= FLOOR_Y - 0.5 && py <= FLOOR_Y + 3.4) {
          const ex = _aimO.x + dx * t - p.x, ez = _aimO.z + dz * t - p.z;
          if (ex * ex + ez * ez < 1.3225) hitT = t;
        }
      }
    }
    if (hitT < 0 && dy < -0.01) {
      const t = (FLOOR_Y - _aimO.y) / dy;
      if (t > 0 && t < 45) {
        const ex = _aimO.x + dx * t - p.x, ez = _aimO.z + dz * t - p.z;
        if (ex * ex + ez * ez < 1.69) hitT = t;
      }
    }
    if (hitT >= 0 && hitT < bestT) { bestT = hitT; best = id; }
  }
  return best;
}
const _aimCenter = new THREE.Vector2(0, 0);
function fadeLabel(sp, allow, near, far) {
  if (!sp) return;
  if (!allow) { sp.visible = false; return; }
  if (!sp.userData.baseScale) sp.userData.baseScale = { x: sp.scale.x, y: sp.scale.y };
  sp.getWorldPosition(_lblPos);
  const d = camera.position.distanceTo(_lblPos);
  const farAlpha = d <= near ? 1 : d >= far ? 0 : 1 - (d - near) / (far - near);
  const nearAlpha = d < 2.2 ? Math.max(0, (d - 1.1) / 1.1) : 1;
  const a = farAlpha * nearAlpha;
  sp.visible = a > 0.03;
  sp.material.opacity = a;
  const ns = Math.max(0.28, Math.min(1, d / 6.0));
  sp.scale.set(sp.userData.baseScale.x * ns, sp.userData.baseScale.y * ns, 1);
}
let _lastLabelCheck = 0;
function updateOverheadLabels() {
  const now = performance.now();
  if (now - _lastLabelCheck < 100) return;
  _lastLabelCheck = now;
  const aimed = aimedTowerId();
  for (const [id, tv] of towerViews) fadeLabel(tv.badge, tv.level >= 2 || id === aimed, 28, 58);
  for (const r of remotes.values()) fadeLabel(r.avatar.label, true, 22, 55);
}

// ---------- 視覺升級：環境動畫（雲、海浪、浪花、天空跟隨鏡頭） ----------
function updateEnvironment(dt, t) {
  skyDome.position.copy(camera.position);
  updateWeather(dt, t);
  updateHubVisuals(dt, t);
  if (window.__cropReady) { updateCrop(dt, t); updateHarvestFx(dt); }
  updatePingMarkers(dt);
  if (typeof positionStageSideHud === 'function') positionStageSideHud();
  for (const c of clouds) {
    c.position.x += c.userData.speed * dt;
    if (c.position.x > 180) c.position.x = -180;
  }
  if (seaTex) { seaTex.offset.x = (t * 0.012) % 1; seaTex.offset.y = (Math.sin(t * 0.25) * 0.02 + t * 0.006) % 1; }
  const breathe = 0.5 + Math.sin(t * 1.6) * 0.5;
  foamMat.opacity = 0.24 + breathe * 0.2;
  foamGlowMat.opacity = 0.14 + breathe * 0.16;
  const fs = 1 + breathe * 0.12;
  rebuildFoam();
}

// ---------------- build mode ----------------
let buildMode = false, buildType = 'mg'; // mg | ice | cannon | floor | remove | removeTower

const ghost = new THREE.Group();
const ghostMat = new THREE.MeshLambertMaterial({ color: 0x00ff00, transparent: true, opacity: 0.45, depthWrite: false, depthTest: false });
const ghostTower = new THREE.Group();
{
  const b = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.15, 1.9), ghostMat); b.position.y = 0.08; ghostTower.add(b);
  const body = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.6, 1.1), ghostMat); body.position.y = 1.0; ghostTower.add(body);
  const hd = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.5, 1.4), ghostMat); hd.position.set(0, 1.8, 0.5); ghostTower.add(hd);
}
const ghostFloor = new THREE.Group();
{
  const top = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE - 0.05, 0.2, TILE_SIZE - 0.05), ghostMat); top.position.y = 0.1; ghostFloor.add(top);
  const side = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE - 0.05, 1.0, TILE_SIZE - 0.05), ghostMat); side.position.y = -0.5; ghostFloor.add(side);
}
ghost.add(ghostTower, ghostFloor);
ghost.visible = false;
scene.add(ghost);
let ghostCell = null, ghostValid = false, ghostAutoFloor = false;
// ---------- 20261228m 🧱 本島原生地形鎖定 ＋ 路障石頭（迷宮改道） ----------
let nativeTiles = new Set();
let mazeStones = new Set();
const mazeStoneGroup = new THREE.Group();
scene.add(mazeStoneGroup);
const mazeStoneMeshes = new Map();
const _stoneGeo = new THREE.BoxGeometry(1, 1, 1);
const _stoneMats = {
  base: new THREE.MeshLambertMaterial({ color: 0x7d848c }),
  mid: new THREE.MeshLambertMaterial({ color: 0x8d949b }),
  top: new THREE.MeshLambertMaterial({ color: 0x9aa1a8 }),
  moss: new THREE.MeshLambertMaterial({ color: 0x6f9a55 }),
  pebble: new THREE.MeshLambertMaterial({ color: 0x6b7178 }),
};
function stoneHash(gx, gz) { let h = (gx * 73856093) ^ (gz * 19349663); h = Math.imul(h ^ (h >>> 13), 0x5bd1e995); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; }
function makeMazeStoneMesh(gx, gz, ghost = false) {
  const g = new THREE.Group();
  const r = stoneHash(gx, gz);
  const mat = (m) => ghost ? ghostMat : m;
  const add = (w, h, d, x, y, z, m, ry = 0) => { const mesh = new THREE.Mesh(_stoneGeo, mat(m)); mesh.scale.set(w, h, d); mesh.position.set(x, y, z); mesh.rotation.y = ry; if (!ghost) { mesh.castShadow = true; mesh.receiveShadow = true; } g.add(mesh); return mesh; };
  add(1.62, 0.34, 1.62, 0, 0.17, 0, _stoneMats.base, (r - 0.5) * 0.12);
  add(1.28, 0.40, 1.34, (r - 0.5) * 0.12, 0.53, (0.5 - r) * 0.1, _stoneMats.mid, (r - 0.5) * 0.3);
  add(0.86, 0.30, 0.80, (0.5 - r) * 0.18, 0.87, (r - 0.5) * 0.16, _stoneMats.top, r * 0.5);
  add(0.42, 0.10, 0.36, 0.48, 0.38, -0.42, _stoneMats.moss);
  add(0.34, 0.22, 0.34, -0.62, 0.45, 0.5, _stoneMats.pebble, r);
  g.userData.stoneHeight = 1.02;
  return g;
}
function stoneBaseY(k) { return FLOOR_Y + (highlandTiles.has(k) ? HIGHLAND_BONUS_Y : 0); }
function syncMazeStoneMeshes() {
  for (const [k, g] of [...mazeStoneMeshes]) if (!mazeStones.has(k)) { mazeStoneGroup.remove(g); mazeStoneMeshes.delete(k); }
  for (const k of mazeStones) {
    if (mazeStoneMeshes.has(k)) continue;
    const [gx, gz] = k.split(',').map(Number);
    const g = makeMazeStoneMesh(gx, gz);
    const c = tileToWorld(gx, gz);
    g.position.set(c.x, stoneBaseY(k), c.z);
    g.scale.setScalar(0.01);
    g.userData.born = performance.now();
    mazeStoneGroup.add(g);
    mazeStoneMeshes.set(k, g);
  }
}
function tickMazeStones(now) {
  for (const g of mazeStoneMeshes.values()) {
    if (g.scale.x >= 1) continue;
    const t = Math.min(1, (now - g.userData.born) / 220);
    const s = t < 1 ? 1 - Math.pow(1 - t, 3) : 1;
    g.scale.setScalar(Math.max(0.01, s * (t < 1 ? 1 + 0.08 * Math.sin(t * Math.PI) : 1)));
    if (t >= 1) g.scale.setScalar(1);
  }
}
function applyMazeStoneState(m) {
  let changed = false;
  if (Array.isArray(m.nativeTiles)) { nativeTiles = new Set(m.nativeTiles); }
  if (Array.isArray(m.mazeStones)) {
    const next = new Set(m.mazeStones);
    if (next.size !== mazeStones.size || [...next].some((k) => !mazeStones.has(k))) changed = true;
    mazeStones = next;
    syncMazeStoneMeshes();
  }
  return changed;
}
function isNativeTileLocal(gx, gz) { const k = tkey(gx, gz); return isStarterPlayerTile(gx, gz) || nativeTiles.has(k) || monsterTiles.has(k); }
function localMazeStoneContext() {
  const reserved = new Set(['0,0']);
  const n = Math.max(1, gs.unlockedIslands || 1);
  for (let i = 0; i < n && i < MONSTER_ISLANDS.length; i++) reserved.add(tkey(MONSTER_ISLANDS[i].tile.gx, MONSTER_ISLANDS[i].tile.gz));
  const groundMobs = [];
  for (const mv of mobViews.values()) {
    if (mv.flying || mv.alive === false) continue;
    const pos = mv.group ? mv.group.position : mv.target;
    groundMobs.push(worldToTile(pos.x, pos.z));
  }
  const tList = towerList();
  const blocked = blockingTowerTilesOf(tList);
  for (const k of mazeStones) blocked.add(k);
  return { walkable: unionTiles(playerTiles, monsterTiles), stones: mazeStones, towerTiles: towerTilesOf(tList), blocked, spawners: MONSTER_ISLANDS.slice(0, n).map((isl) => isl.tile), groundMobs, reserved, quota: Number(gs.floorQuota) || 0 };
}
const stoneGhost = makeMazeStoneMesh(0, 0, true);
const stoneGhostOutline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(TILE_SIZE - 0.08, 0.06, TILE_SIZE - 0.08)), new THREE.LineBasicMaterial({ color: 0x39ff14, depthTest: false, transparent: true, opacity: 0.95 }));
stoneGhostOutline.position.y = 0.06;
stoneGhost.add(stoneGhostOutline);
stoneGhost.visible = false;
scene.add(stoneGhost);
let ghostStoneMode = false;

// ---------- 建造模式：防禦塔攻擊範圍圈 ----------
const rangeRing = new THREE.Group();
const rangeDiscMat = new THREE.MeshBasicMaterial({ color: 0x39ff14, transparent: true, opacity: 0.13, depthWrite: false, depthTest: false, side: THREE.DoubleSide });
const rangeEdgeMat = new THREE.MeshBasicMaterial({ color: 0x39ff14, transparent: true, opacity: 0.9, depthWrite: false, depthTest: false, side: THREE.DoubleSide });
const rangeGlowMat = new THREE.MeshBasicMaterial({ color: 0x39ff14, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
{
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 72), rangeDiscMat); disc.rotation.x = -Math.PI / 2; rangeRing.add(disc);
  const edge = new THREE.Mesh(new THREE.RingGeometry(0.965, 1.0, 96), rangeEdgeMat); edge.rotation.x = -Math.PI / 2; edge.position.y = 0.01; rangeRing.add(edge);
  const glow = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.06, 96), rangeGlowMat); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.005; rangeRing.add(glow);
}
rangeRing.visible = false;
rangeRing.renderOrder = 2;
scene.add(rangeRing);
const RANGE_COLORS = { mg: 0x7cfc00, ice: 0x22d3ee, cannon: 0xfb923c, barracks: 0xfbbf24, spikes: 0xe2e8f0, miner: 0xfacc15, summoner: 0x38bdf8 };
function showRangeRing(x, z, radius, color, invalid = false) {
  const c = invalid ? 0xff1744 : color;
  rangeDiscMat.color.setHex(c); rangeEdgeMat.color.setHex(c); rangeGlowMat.color.setHex(c);
  rangeDiscMat.opacity = invalid ? 0.1 : 0.14;
  rangeRing.position.set(x, FLOOR_Y + 0.06, z);
  rangeRing.scale.set(radius, 1, radius);
  rangeRing.visible = true;
  rangeRing.userData.radius = radius;
}
function hideRangeRing() { rangeRing.visible = false; }
const towerRangeOf = (type, level) => {
  if (type === 'spikes') return TOWER_DEFS.spikes.range * (1 + 0.03 * ((level || 1) - 1));
  if (TOWER_DEFS[type] && TOWER_DEFS[type].globalRange) return 0;
  return TOWER_DEFS[type] ? TOWER_DEFS[type].range * towerLevelMult(level || 1).range : 0;
};
const towerList = () => [...towerViews.values()].map((tv) => ({ id: tv.id, x: tv.group.position.x, z: tv.group.position.z, type: tv.type, ownerId: tv.ownerId, level: tv.level }));
const activeSlots = () => normalizeLoadout(meta.activeLoadout || meta.towerLoadout, hub.cleared);

// ---------- 🏗️ 全隊防禦塔上限（開局每人 BASE_TOWERS_PER_PLAYER=5 座，多人累加＋波末擴編） ----------
const myTowerCount = () => [...towerViews.values()].filter((tv) => tv.ownerId === me.id).length;
const coopActivePlayers = () => Math.max(1, gs.activePlayers || (remotes.size + 1));
const teamCapNow = () => Math.max(BASE_TOWERS_PER_PLAYER, Number(gs.maxTowers) || (coopActivePlayers() * BASE_TOWERS_PER_PLAYER));
const personalCapNow = () => Math.min(teamCapNow(), Math.max(BASE_TOWERS_PER_PLAYER, Number(gs.personalTowerCap) || BASE_TOWERS_PER_PLAYER));
const personalCapReached = () => myTowerCount() >= personalCapNow(); // 個人上限單人也檢查（三選一上限卡只加自己的個人上限）
const towerCapReached = () => personalCapReached() || towerViews.size >= teamCapNow();
const towerCapHint = () => {
  const tm = teamCapNow();
  return personalCapReached()
    ? ('已達你的個人防禦塔上限 ' + personalCapNow() + ' 座' + (coopActivePlayers() >= 2 ? '（全隊上限 ' + tm + ' 座）' : '') + '，可向流浪商人購買「哨塔擴編」，或先按 [6] 拆塔')
    : ('防禦塔已達上限 ' + tm + ' 座，請先按 [6] 拆塔');
};
function updateTowerCap() {
  const teamMode = coopActivePlayers() >= 2;
  const tm = teamMode ? teamCapNow() : personalCapNow();
  const n = teamMode ? towerViews.size : myTowerCount(), left = Math.max(0, tm - n);
  const nearThr = Math.max(1, Math.floor(tm * 0.2));
  let state = left <= 0 ? 'full' : left <= nearThr ? 'near' : 'ok';
  const ct = $('towerCountText');
  if (ct) {
    const txt = n + '/' + tm;
    if (ct.textContent !== txt) ct.textContent = txt;
    const pill = ct.closest('.pill');
    if (pill) { pill.classList.toggle('capNear', state === 'near'); pill.classList.toggle('capFull', state === 'full'); pill.title = '防禦塔 ' + n + '/' + tm + '（開局每人 ' + BASE_TOWERS_PER_PLAYER + ' 座）'; }
  }
  const cap = $('towerCapInfo');
  if (cap) {
    let html = '🗼 防禦塔：已有 <b>' + n + '</b> 座｜剩餘 <b>' + left + '</b> 座（上限 ' + tm + '）';
    {
      const pc = personalCapNow(), mc = myTowerCount();
      if (teamMode) html += '　｜　你 <b>' + mc + '/' + pc + '</b>';
      if (mc >= pc && state !== 'full') { html += '　⛔ 已達個人上限 ' + pc + ' 座'; if (state === 'ok') state = 'near'; }
    }
    html += (state === 'full' ? '　⛔ 已滿，請先按 [6] 拆塔' : state === 'near' && !html.includes('單人上限') ? '　⚠️ 快滿了' : '');
    if (cap.dataset.sig !== html) { cap.innerHTML = html; cap.dataset.sig = html; }
    cap.classList.toggle('near', state === 'near'); cap.classList.toggle('full', state === 'full');
  }
}
function setBuildMode(on) {
  if (on && hub.phase !== 'combat') { showMsg('主城安全島不能建造，請先面向中央 💎 核心按 [E] 選擇關卡出征'); on = false; }
  buildMode = on;
  clearHeldButtons();
  if (on && !['floor', 'remove', 'removeTower', ...activeSlots()].includes(buildType)) {
    buildType = activeSlots()[0];
  }
  ghost.visible = on;
  buildHold = false;
  if (!on) hideRangeRing();
  $('buildBar').classList.toggle('on', on);
  document.body.classList.toggle('buildOn', on);
  $('crosshair').classList.toggle('build', on);
  updateTowerCap();
  updateBuildBar();
}
function updateBuildBar() {
  const list = towerList();
  const hb = $('hotbar');
  if (hb) hb.classList.toggle('hidden', buildMode);
  const slots = [...activeSlots()];
  for (const btn of $('buildBar').querySelectorAll('.bslot')) {
    if (btn.dataset.slot !== undefined) {
      const si = Number(btn.dataset.slot);
      const tKey = slots[si];
      const def = TOWER_DEFS[tKey];
      if (def) {
        btn.dataset.build = tKey;
        btn.title = def.name + '：' + (def.desc || '');
        const icoEl = btn.querySelector('.slotIco');
        if (icoEl && icoEl.dataset.icoKey !== def.icon) { icoEl.innerHTML = icon(def.icon); icoEl.dataset.icoKey = def.icon; }
        const pr = btn.querySelector('.price');
          const cost = getTowerCost(tKey, list.filter((t) => t.ownerId === me.id));
          if (pr && pr.textContent !== '$' + cost) pr.textContent = '$' + cost;
          btn.classList.toggle('poor', me.gold < cost);
      }
      btn.classList.toggle('capFull', towerCapReached());
    }
    const t = btn.dataset.build;
    btn.classList.toggle('sel', buildMode && buildType === t);
  }
  const fq = Math.max(0, Number(gs.floorQuota) || 0);
  const fBtn = $('buildBar').querySelector('[data-build="floor"]');
  const fb = fBtn && fBtn.querySelector('.slotStat');
  if (fb) fb.textContent = String(fq);
  if (fBtn) fBtn.classList.toggle('poor', fq < 1);
  updateFloorQuotaHud();
  updateHotbar();
}

// 拆砲台：沿準心射線找瞄到的砲台
function findDismantleTarget() {
  raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
  const o = raycaster.ray.origin, d = raycaster.ray.direction;
  let best = null, bestT = Infinity;
  for (const [id, tv] of towerViews) {
    const p = tv.group.position;
    let hitT = -1;
    for (let t = 0.3; t < 40; t += 0.15) {
      const q = o.clone().addScaledVector(d, t);
      if (q.y < FLOOR_Y - 0.5) { if (d.y < 0) break; continue; }
      if (q.y > FLOOR_Y + 3) continue;
      if (Math.hypot(q.x - p.x, q.z - p.z) < 1.1) { hitT = t; break; }
    }
    if (hitT < 0 && d.y < -0.01) {
      const t = (FLOOR_Y - o.y) / d.y;
      if (t > 0 && t < 40) { const q = o.clone().addScaledVector(d, t); if (Math.hypot(q.x - p.x, q.z - p.z) < 1.3) hitT = t; }
    }
    if (hitT >= 0 && hitT < bestT) { bestT = hitT; best = { id, tv }; }
  }
  return best;
}

let ghostRejectReason = '';
function setBuildRejectHint(reason) {
  let el = document.getElementById('buildRejectHint');
  if (!el) {
    el = document.createElement('div');
    el.id = 'buildRejectHint';
    el.style.cssText = 'position:fixed;left:50%;top:56%;transform:translateX(-50%);padding:5px 12px;border-radius:999px;background:rgba(185,28,28,0.88);color:#fff;font-size:13px;font-weight:700;pointer-events:none;z-index:25;border:1px solid rgba(254,202,202,0.55);display:none;';
    document.body.appendChild(el);
  }
  if (reason) { el.textContent = '🚫 ' + reason; el.style.display = 'block'; }
  else { el.style.display = 'none'; }
}
function updateGhostCore() {
  ghostRejectReason = '';
  if (!buildMode) { ghost.visible = false; stoneGhost.visible = false; ghostStoneMode = false; hideRangeRing(); setBuildRejectHint(''); return; }
  hideRangeRing();
  // 瞄準已蓋好的砲台（任何建造工具，包括 [6] 拆砲台）：顯示該塔目前實際射程
  if (buildType !== 'removeTower') {
    const hov = findDismantleTarget();
    if (hov) {
      const tv = hov.tv;
      showRangeRing(tv.group.position.x, tv.group.position.z, towerRangeOf(tv.type, tv.level), RANGE_COLORS[tv.type] || 0x7cfc00, false);
    }
  }
  raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
  const o = raycaster.ray.origin, d = raycaster.ray.direction;
  if (buildType === 'removeTower') {
    const tgt = findDismantleTarget();
    if (!tgt) { ghost.visible = false; stoneGhost.visible = false; ghostCell = null; ghostValid = false; return; }
    ghostCell = { towerId: tgt.id };
    ghostValid = true;
    ghostTower.visible = true; ghostFloor.visible = false;
    ghostMat.color.setHex(0xff1744); ghostMat.opacity = 0.5;
    ghost.position.copy(tgt.tv.group.position);
    ghost.visible = true;
    showRangeRing(tgt.tv.group.position.x, tgt.tv.group.position.z, towerRangeOf(tgt.tv.type, tgt.tv.level), RANGE_COLORS[tgt.tv.type] || 0x7cfc00, false);
    return;
  }
  ghostTower.visible = !['floor', 'remove'].includes(buildType);
  ghostFloor.visible = buildType === 'floor' || buildType === 'remove';
  if (buildType !== 'floor') { stoneGhost.visible = false; ghostStoneMode = false; }
  if (buildType === 'remove') {
    let hit = null;
    if (d.y < -0.01) {
      const t = (FLOOR_Y - o.y) / d.y;
      if (t > 0 && t < 80) hit = o.clone().addScaledVector(d, t);
    }
    if (!hit) hit = me.pos.clone().addScaledVector(forwardFlat(), 8);
    const { gx, gz } = worldToTile(hit.x, hit.z);
    ghostCell = { gx, gz };
    const rchk = removeCheck(gx, gz);
    ghostValid = rchk.ok;
    ghostRejectReason = (!rchk.ok && rchk.reason && rchk.reason !== '這裡沒有可拆的地板') ? rchk.reason : '';
    setBuildRejectHint(ghostRejectReason);
    ghostMat.color.setHex(ghostValid ? 0xff1744 : 0x555555);
    ghostMat.opacity = ghostValid ? 0.6 : 0.25;
    const c = tileToWorld(gx, gz);
    ghost.position.set(c.x, FLOOR_Y + 0.05, c.z);
    ghost.visible = true;
    return;
  }
  ghostMat.opacity = 0.45;
  if (buildType === 'floor') {
    // 與 y = 2 平面（或海面）求交，吸附到地塊格
    let hit = null;
    if (d.y < -0.01) {
      const t = (FLOOR_Y - o.y) / d.y;
      if (t > 0 && t < 80) hit = o.clone().addScaledVector(d, t);
    }
    if (!hit) hit = me.pos.clone().addScaledVector(forwardFlat(), 8);
    const { gx, gz } = worldToTile(hit.x, hit.z);
    ghostCell = { gx, gz };
    ghostStoneMode = false;
    stoneGhost.visible = false;
    if (playerTiles.has(tkey(gx, gz)) || monsterTiles.has(tkey(gx, gz))) {
      // 既有可行走地板 → 預覽路障石頭（綠框可放／紅框不可放）
      const sk = tkey(gx, gz);
      const sres = mazeStoneCheck(gx, gz, localMazeStoneContext());
      ghostStoneMode = true;
      ghostValid = sres.ok;
      ghostRejectReason = sres.ok ? '' : sres.reason;
      setBuildRejectHint(ghostRejectReason);
      ghostFloor.visible = false;
      const sc = tileToWorld(gx, gz);
      stoneGhost.position.set(sc.x, stoneBaseY(sk), sc.z);
      stoneGhostOutline.material.color.setHex(ghostValid ? 0x39ff14 : 0xff1744);
      ghostMat.opacity = 0.5;
      stoneGhost.visible = true;
      ghost.visible = false;
      return;
    }
    const floorPillarBlocked = pillarTileSetLocal.has(tkey(gx, gz));
    const hasFloorQuota = (Number(gs.floorQuota) || 0) >= 1;
    const floorHighlandBlocked = highlandTiles.has(tkey(gx, gz)) && !playerTiles.has(tkey(gx, gz));
    ghostValid = !floorPillarBlocked && !floorHighlandBlocked && !canyonWalls.has(tkey(gx, gz)) && canPlaceTile(gx, gz, playerTiles, monsterTiles) && me.gold >= FLOOR_COST && hasFloorQuota;
    if (floorPillarBlocked) ghostRejectReason = '柱子阻擋，無法鋪設地板';
    else if (floorHighlandBlocked) ghostRejectReason = '這裡是高地岩盤，無法鋪設地板';
    else if (!hasFloorQuota) ghostRejectReason = '地板建材不足！每波結束會補充地板建材，也可向流浪商人購買，或敲金礦／開空投／拆舊地板補充';
    setBuildRejectHint(ghostRejectReason);
    ghostMat.color.setHex(ghostValid ? 0x39ff14 : 0xff1744);
    const c = tileToWorld(gx, gz);
    ghost.position.set(c.x, FLOOR_Y, c.z);
    ghost.visible = true;
    return;
  }
  // 與 y = FLOOR_Y 平面求交並吸附到地塊中心（海面空位也能瞄準，用來自動補地板蓋塔）
  let hit = null;
  if (d.y < -0.01) {
    const t = (FLOOR_Y - o.y) / d.y;
    if (t > 0 && t < 80) hit = o.clone().addScaledVector(d, t);
  }
  if (!hit) hit = me.pos.clone().addScaledVector(forwardFlat(), 6);
  const { gx: agx, gz: agz } = worldToTile(hit.x, hit.z);
  const x = agx * TILE_SIZE, z = agz * TILE_SIZE;
  ghostCell = { x, z };
  const tList = towerList();
  const def = TOWER_DEFS[buildType];
  const others = tList;
  const cost = getTowerCost(buildType, tList.filter((t) => t.ownerId === me.id));
  const { gx: cgx, gz: cgz } = worldToTile(x, z);
  const ck = tkey(cgx, cgz);
  // 自動補地板：該格沒地板但緊鄰玩家島 → 視為合法，預覽會同時顯示半透明底座地板
  const towerPillarBlocked = pillarTileSetLocal.has(ck);
  const towerStoneBlocked = mazeStones.has(ck);
  const towerHighlandBlocked = highlandTiles.has(ck) && !playerTiles.has(ck);
  const autoFloor = !towerPillarBlocked && !towerHighlandBlocked && !canyonWalls.has(ck) && !playerTiles.has(ck) && canPlaceTile(cgx, cgz, playerTiles, monsterTiles);
  const planTiles = autoFloor ? new Set(playerTiles).add(ck) : playerTiles;
  ghostFloor.visible = autoFloor;
  const hasAutoFloorQuota = !autoFloor || (Number(gs.floorQuota) || 0) >= 1;
  ghostValid = !towerStoneBlocked && !towerPillarBlocked && !towerHighlandBlocked && !canyonWalls.has(ck) && (autoFloor || canBuildTower(x, z, playerTiles, others)) && me.gold >= cost && hasAutoFloorQuota;
  // 20261224g：防禦塔可蓋在任何合法地板上（含不連通主島的孤立地板）；自動補地板只需緊鄰任一既有玩家地板
  const autoFloorTouchesFloor = !autoFloor || [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => playerTiles.has(tkey(cgx + dx, cgz + dz)));
  if (!autoFloorTouchesFloor) ghostValid = false;
  if (towerStoneBlocked) ghostRejectReason = STONE_TOWER_MSG;
  else if (towerPillarBlocked) ghostRejectReason = '柱子阻擋，無法建造防禦塔';
  else if (towerHighlandBlocked) ghostRejectReason = '這裡是高地岩盤，無法建造防禦塔';
  else if (!autoFloorTouchesFloor) ghostRejectReason = '請蓋在地板上，或緊鄰現有地板的空位';
  else if (!hasAutoFloorQuota) ghostRejectReason = '地板建材不足！請先補充建材或蓋在現有地板上';
  if (autoFloor && (ck === '0,0' || isAnyMonsterCrystalTile(cgx, cgz, gs.unlockedIslands || 1))) ghostValid = false;
  if (ghostValid) {
    const occ = towerTilesOf(others);
    if (occ.has(ck)) ghostValid = false;
    else if (def && (!def.walkable || autoFloor)) {
      const curBlock = blockingTowerTilesOf(tList);
      const nextBlock = blockingTowerTilesOf(others);
      if (!def.walkable) nextBlock.add(ck);
      const n = Math.max(1, gs.unlockedIslands || 1);
      for (let i = 0; i < n && i < MONSTER_ISLANDS.length; i++) {
        if (findPathFrom(MONSTER_ISLANDS[i].tile, playerTiles, monsterTiles, curBlock)) {
          if (!findPathFrom(MONSTER_ISLANDS[i].tile, planTiles, monsterTiles, nextBlock)) {
            ghostValid = false;
            ghostRejectReason = '不能完全封死怪物路線，至少要留一條路';
            break;
          }
        }
      }
    }
  }
  if (towerCapReached()) { ghostValid = false; ghostRejectReason = towerCapHint(); }
  if (towerCapReached()) ghostMat.opacity = 0.72; // 滿額時紅色預覽更明顯
  setBuildRejectHint(ghostRejectReason);
  ghostAutoFloor = autoFloor;
  ghostMat.color.setHex(ghostValid ? 0x39ff14 : 0xff1744);
  ghost.position.set(x, FLOOR_Y, z);
  ghost.visible = true;
  if (def && !rangeRing.visible) {
    const rng = towerRangeOf(buildType, 1);
    showRangeRing(x, z, rng, RANGE_COLORS[buildType] || 0x7cfc00, !ghostValid);
  }
}

function updateGhost() {
  updateGhostCore();
  try { updateBuildBonusPreview(); } catch (e) { console.warn('bonus preview', e); }
}
// ---------- 🏗️ 建塔即時地形格／金礦加成預覽 ----------
let buildBonusEl = null;
const orePreviewLine = new THREE.Line(new THREE.BufferGeometry(), new THREE.LineDashedMaterial({ color: 0xfde047, dashSize: 0.45, gapSize: 0.28, transparent: true, opacity: 0.95, depthTest: false }));
orePreviewLine.renderOrder = 30;
orePreviewLine.frustumCulled = false;
orePreviewLine.visible = false;
scene.add(orePreviewLine);
const orePreviewRing = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.3, 40), new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthTest: false }));
orePreviewRing.rotation.x = -Math.PI / 2;
orePreviewRing.renderOrder = 30;
orePreviewRing.visible = false;
scene.add(orePreviewRing);
// ⛏️ 加粗發光的金色預覽光束：多段亮金方柱＋外層光暈，沿線流動
const oreBeamGroup = new THREE.Group();
oreBeamGroup.visible = false;
scene.add(oreBeamGroup);
const oreBeamSegs = [];
const _beamA = new THREE.Vector3(), _beamB = new THREE.Vector3(), _beamUp = new THREE.Vector3(0, 1, 0), _beamDir = new THREE.Vector3();
let oreBeamTex = null;
function getOreBeamTex() {
  if (oreBeamTex) return oreBeamTex;
  const c = document.createElement('canvas'); c.width = 128; c.height = 64;
  const g = c.getContext('2d');
  const rr = (x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
  rr(2, 4, 124, 56, 26); g.fillStyle = 'rgba(59, 34, 0, 0.92)'; g.fill();
  rr(8, 10, 112, 44, 22); g.fillStyle = 'rgba(255, 179, 0, 0.95)'; g.fill();
  rr(16, 18, 96, 28, 14); g.fillStyle = '#fff6b0'; g.fill();
  oreBeamTex = new THREE.CanvasTexture(c);
  return oreBeamTex;
}
function ensureOreBeamSegs(n) {
  while (oreBeamSegs.length < n) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: getOreBeamTex(), transparent: true, depthTest: false }));
    sp.renderOrder = 32;
    sp.frustumCulled = false;
    sp.scale.set(0.9, 0.45, 1);
    oreBeamGroup.add(sp);
    oreBeamSegs.push(sp);
  }
}
function setOreBeam(a, b) {
  _beamA.copy(a); _beamB.copy(b);
  const len = _beamA.distanceTo(_beamB);
  const n = Math.max(2, Math.round(len / 0.62));
  ensureOreBeamSegs(n);
  _beamDir.subVectors(_beamB, _beamA).normalize();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), _beamDir);
  const step = 1 / n;
  oreBeamSegs.forEach((seg, i) => {
    seg.visible = i < n;
    if (i >= n) return;
    const tm = (i + 0.5) * step;
    seg.position.lerpVectors(_beamA, _beamB, tm);
    const segLen = Math.max(0.7, len * step * 0.72);
    seg.scale.set(segLen * 1.35, 0.5, 1);
    seg.userData.baseLen = segLen;
    seg.userData.tm = tm;
  });
  oreBeamGroup.userData.n = n;
  oreBeamGroup.visible = true;
}
function animateOreBeam() {
  if (!oreBeamGroup.visible) return;
  const t = performance.now() / 1000;
  const n = oreBeamGroup.userData.n || 1;
  for (let i = 0; i < Math.min(n, oreBeamSegs.length); i++) {
    const seg = oreBeamSegs[i];
    const flow = 0.5 + 0.5 * Math.sin((seg.userData.tm || 0) * 14 - t * 7);
    const bl = seg.userData.baseLen || 0.8;
    seg.scale.set(bl * (1.25 + 0.2 * flow), 0.44 + 0.12 * flow, 1);
    seg.material.opacity = 0.8 + 0.2 * flow;
  }
  const rs = 1 + 0.08 * Math.sin(t * 4);
  orePreviewRing.scale.set(rs, rs, 1);
}
function hideBuildBonusPreview() {
  oreBeamGroup.visible = false;
  if (buildBonusEl) buildBonusEl.style.display = 'none';
  orePreviewLine.visible = false;
  orePreviewRing.visible = false;
}
function updateBuildBonusPreview() {
  const placingTower = buildMode && ghost.visible && ghostCell && !['floor', 'remove', 'removeTower'].includes(buildType) && !!TOWER_DEFS[buildType];
  if (!placingTower) { hideBuildBonusPreview(); return; }
  const { gx, gz } = worldToTile(ghostCell.x, ghostCell.z);
  const k = tkey(gx, gz);
  const tags = [];
  const tb = mapState.terrainBuffs || {};
  if ((mapState.overclockTiles || []).includes(k)) {
    const ocPct = Math.round(((tb.overclockHaste || OVERCLOCK_TILE_HASTE) * 100));
    tags.push(['oc', '⚡ 超頻格：攻速 +' + ocPct + '%']);
  }
  if ((mapState.powerTiles || []).includes(k)) {
    const pwPct = Math.round(((tb.powerDmgBonus || 0.18) * 100));
    tags.push(['pw', '🔥 聚能格：塔傷害 +' + pwPct + '%']);
  }
  if ((mapState.randomHighlands || []).includes(k) || highlandTiles.has(k)) {
    const hlRng = Math.round(((tb.highlandRangeBonus || HIGHLAND_RANGE_BONUS) * 100));
    const hlDmg = Math.round(((tb.highlandDmgBonus || 0) * 100));
    tags.push(['hl', '⛰️ 天然高地：射程 +' + hlRng + '%' + (hlDmg > 0 ? '・傷害 +' + hlDmg + '%' : '')]);
  }
  let ore = null;
  if (buildType === 'miner') {
    const rad = (TOWER_DEFS.miner.oreRadius || 6.0);
    let bd = Infinity;
    for (const o of mapState.goldOres || []) {
      if (!o || o.broken) continue;
      const d = Math.hypot(o.x - ghostCell.x, o.z - ghostCell.z);
      if (d <= rad && d < bd) { bd = d; ore = o; }
    }
    if (ore) {
      const oMult = tb.goldOreLv > 0 && tb.oreBoostMult ? tb.oreBoostMult : 2;
      tags.push(['ore', '⛏️ 金礦鄰近：每波結算產金 ×' + oMult]);
    }
  }
  if (ore) {
    const y = FLOOR_Y + 0.9;
    orePreviewLine.geometry.setFromPoints([new THREE.Vector3(ghostCell.x, y, ghostCell.z), new THREE.Vector3(ore.x, FLOOR_Y + 1.3, ore.z)]);
    orePreviewLine.computeLineDistances();
    orePreviewLine.visible = false;
    setOreBeam(new THREE.Vector3(ghostCell.x, FLOOR_Y + 1.15, ghostCell.z), new THREE.Vector3(ore.x, FLOOR_Y + 1.45, ore.z));
    orePreviewRing.position.set(ore.x, FLOOR_Y + 0.12, ore.z);
    orePreviewRing.visible = true;
  } else {
    oreBeamGroup.visible = false;
    orePreviewLine.visible = false;
    orePreviewRing.visible = false;
  }
  if (!tags.length) { if (buildBonusEl) buildBonusEl.style.display = 'none'; return; }
  if (!buildBonusEl) {
    buildBonusEl = document.createElement('div');
    buildBonusEl.id = 'buildBonusPreview';
    document.body.appendChild(buildBonusEl);
  }
  const sig = tags.map((t) => t[0]).join(',');
  if (buildBonusEl.dataset.sig !== sig) {
    buildBonusEl.dataset.sig = sig;
    buildBonusEl.innerHTML = tags.map(([c, txt]) => '<div class="bbTag bb-' + c + '">' + txt + '</div>').join('');
  }
  buildBonusEl.style.display = 'flex';
}

const pendingTiles = new Map(); // key -> 送出時間
function dropPendingTile(k) {
  pendingTiles.delete(k);
  playerTiles.delete(k);
  if (tileMeshes.delete(k)) markTilesDirty();
}
function clearPendingTiles() { for (const k of [...pendingTiles.keys()]) dropPendingTile(k); }
function removeCheck(gx, gz) {
  const k = tkey(gx, gz);
  if (mazeStones.has(k)) return { ok: true, reason: '', stone: true };
  if ((playerTiles.has(k) || monsterTiles.has(k)) && isNativeTileLocal(gx, gz)) return { ok: false, reason: NATIVE_TILE_LOCKED_MSG };
  if (!playerTiles.has(k)) return { ok: false, reason: '這裡沒有可拆的地板' };
  if (isStarterPlayerTile(gx, gz)) return { ok: false, reason: NATIVE_TILE_LOCKED_MSG };
  const tList = towerList();
  const tt = towerTilesOf(tList);
  if (tt.has(k)) return { ok: false, reason: '上面有砲台或陷阱，不能拆除' };
  const next = new Set(playerTiles); next.delete(k);
  const blk = blockingTowerTilesOf(tList);
  const n = Math.max(1, gs.unlockedIslands || 1);
  for (let i = 0; i < n && i < MONSTER_ISLANDS.length; i++) {
    if (findPathFrom(MONSTER_ISLANDS[i].tile, playerTiles, monsterTiles, blk) && !findPathFrom(MONSTER_ISLANDS[i].tile, next, monsterTiles, blk)) {
      return { ok: false, reason: '不能拆斷最後一條連通路線，請先鋪出替代繞路再拆除' };
    }
  }
  return { ok: canRemoveTile(gx, gz, playerTiles, monsterTiles, tt), reason: '這裡不能拆除' };
}
function tryPlace(quiet = false) {
  const warn = (t) => { if (!quiet) showMsg(t); };
  if (!ghostCell) { if (buildType === 'removeTower') warn(towerViews.size ? '請把準心對準要拆的砲台' : '場上沒有砲台'); return; }
  if (buildType === 'removeTower') {
    if (!towerViews.has(ghostCell.towerId)) { warn('請把準心對準要拆的砲台'); return; }
    send({ type: 'remove_tower', towerId: ghostCell.towerId });
    return;
  }
  if (buildType === 'remove') {
    const chk = removeCheck(ghostCell.gx, ghostCell.gz);
    if (!chk.ok) { warn(chk.reason); return; }
    send({ type: 'remove_tile', gx: ghostCell.gx, gz: ghostCell.gz });
    return;
  }
  if (buildType === 'floor') {
    if (!ghostValid) { warn(ghostRejectReason || (me.gold < FLOOR_COST ? '金幣不足' : '這裡不能鋪設地板（只能鋪在地圖範圍內的空海面）')); return; }
    send({ type: 'place_tile', gx: ghostCell.gx, gz: ghostCell.gz });
    if (ghostStoneMode) { audio.playSfx('placeTile'); return; } // 路障石頭等伺服器確認後出現
    // 0ms 本地即時回饋：先在本地長出地板並播音效，等伺服器確認
    const pk = tkey(ghostCell.gx, ghostCell.gz);
    if (!tileMeshes.has(pk)) { addExpansionTile(ghostCell.gx, ghostCell.gz, true); pendingTiles.set(pk, performance.now()); }
    audio.playSfx('placeTile');
    return;
  }
  if (towerCapReached()) { audio.playSfx('buildReject'); warn(towerCapHint()); return; }
  if (!ghostValid) {
    warn(ghostRejectReason || (me.gold < getTowerCost(buildType, towerList().filter((t) => t.ownerId === me.id)) ? '金幣不足（需要 ' + getTowerCost(buildType, towerList().filter((t) => t.ownerId === me.id)) + 'G）' : '這裡不能建造（請蓋在地板上或緊鄰小島的空位、不能蓋核心，也不能完全封死怪物路線）'));
    return;
  }
  send({ type: 'place_tower', x: ghostCell.x, z: ghostCell.z, towerType: buildType });
}

// ⏩ 提前呼叫下一波：伺服器權威判定 earlyWaveReady（波間倒數，或本波出完怪且只剩 ≤ 3 隻殘留怪）
function canCallNextWave() { return gs.crystalState === 'active' && gs.difficulty === 'endless' && !gs.over && !gs.awaitingIslandLink && !!gs.earlyWaveReady; }
function earlyWaveLeft() { return gs.nextWaveIn ? Math.max(0, gs.nextWaveIn - (performance.now() - (gs.nextWaveSeen || performance.now())) / 1000) : 0; }
function refreshEarlyWaveBtn() {
  const b = $('nextWaveBtn');
  const show = canCallNextWave();
  b.classList.toggle('hidden', !show);
  if (!show) return;
  const bonus = gs.earlyWaveMode === 'break' ? 25 + Math.min(5, Math.ceil(earlyWaveLeft())) : (gs.earlyWaveBonus || 25);
  const txt = '⏩ 提前呼叫下一波 [' + (gs.earlyWaveNext || (gs.endlessWave + 1)) + ']（+' + bonus + 'G）';
  const t = b.querySelector('.nwTxt');
  if (t.textContent !== '下一波') t.textContent = '下一波';
  if (b.dataset.uiTip !== txt) b.dataset.uiTip = txt;
}
function canContinueIsland() { return gs.crystalState === 'active' && gs.awaitingIslandLink && gs.allIslandsConnected && !gs.over; }
function continueAfterIsland() {
  if (!me.id || gs.over) return;
  if (!gs.awaitingIslandLink) return;
  if (!gs.allIslandsConnected) { showMsg('請先鋪地板連接所有怪物島才能繼續挑戰！'); return; }
  send({ type: 'continue_after_island' });
}
function callNextWave() {
  if (!me.id) return;
  if (!canCallNextWave()) { if (gs.crystalState === 'active' && gs.difficulty === 'endless' && !gs.over) showMsg('⏩ 本波剩 3 隻以下殘留怪、或波次結束倒數時，才能按 [N] 提前呼叫下一波'); else showMsg('無盡模式開戰中才能按 [N] 呼叫下一波'); return; }
  send({ type: 'next_wave' });
}
function canPickDifficulty() { return (gs.crystalState === 'ready' || gs.crystalState === 'shattered') && !gs.over; }
function startChallenge(diff) {
  if (gs.over) return;
  if (hub.phase === 'combat' && !cropState.seedId) { showMsg('🌱 請先到中央沃土土坑按 [E] 種下難度種子！'); return; }
  if (!canPickDifficulty()) { showMsg(gs.crystalState === 'dormant' ? '先把地板鋪到怪物水晶旁！' : '挑戰進行中'); return; }
  send({ type: 'start_challenge', difficulty: 'endless' });
}
function isTypingTarget(t) { return !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable); }

// ---------------- input ----------------
const keys = {};
let locked = false;
const canControl = () => locked;
function ensureGameAudio(startBgm = false) {
  audio.unlock();
  if (startBgm && !audio.isPlaying()) audio.start();
}
function onUserGestureAudio() {
  if (!hasJoined && !me.id) return;
  if (audio.isReady() && audio.isBgmPlaying()) return;
  ensureGameAudio(true);
}
for (const ev of ['pointerdown', 'keydown', 'click']) {
  window.addEventListener(ev, onUserGestureAudio, { capture: true, passive: true });
}
canvas.addEventListener('click', () => {
  if (me.id || hasJoined) ensureGameAudio(true);
  if (me.id && !locked && !invOpen && !settingsOpen && !lobbyOpen && !inspectTowerId && !playerProfileOpen && !seedPanelOpen && !classPanelOpen() && $('stageResult').classList.contains('hidden') && $('harvestModal').classList.contains('hidden')) canvas.requestPointerLock();
});
document.addEventListener('pointerlockchange', () => {
  const wasLocked = locked;
  const nowLocked = document.pointerLockElement === canvas;
  locked = nowLocked;
  if (!nowLocked) {
    clearHeldButtons();
    if (wasLocked) {
      setTimeout(() => {
        if (suppressUnlockMenu) { suppressUnlockMenu = false; return; }
        if (invOpen || settingsOpen || lobbyOpen || inspectTowerId || playerProfileOpen || marketOpen || seedPanelOpen || classPanelOpen() || classMetaOverlayOpen() || roomHallOpen() || roomPwModalOpen() || anyOverlayModalOpen() || !$('harvestModal').classList.contains('hidden') || !me.id || gs.over) return;
        if (performance.now() - escJustClosedInv < 400) return;
        openSettings();
      }, 0);
    }
  }
});
document.addEventListener('mousemove', (e) => {
  if (orbitMouseMove(e)) return; // 🎥 按住右鍵自由旋轉視角中：只轉鏡頭，不動角色朝向
  if (!locked) return;
  camYaw -= e.movementX * 0.0025 * settings.sensitivity;
  camPitch = Math.max(-0.6, Math.min(1.2, camPitch + e.movementY * 0.0025 * settings.sensitivity));
});
document.addEventListener('keydown', (e) => {
  if (!me.id) return;
  if (e.code === 'Escape' && !e.repeat) {
    if (isTypingTarget(e.target)) return;
    e.preventDefault();
    handleEscapeKey();
    return;
  }
  if (settingsOpen) return;
  if (waveDraftState.open && !e.repeat && !isTypingTarget(e.target)) {
    const idx = (e.code === 'Digit1' || e.code === 'Numpad1') ? 0 : (e.code === 'Digit2' || e.code === 'Numpad2') ? 1 : (e.code === 'Digit3' || e.code === 'Numpad3') ? 2 : -1;
    if (idx >= 0 && waveDraftState.choices[idx]) {
      e.preventDefault();
      pickWaveDraftCard(waveDraftState.choices[idx].id);
      return;
    }
  }
  if (e.code === 'Space' && !e.repeat && !isTypingTarget(e.target) && stageIntro && stageIntro.isActive()) { e.preventDefault(); stageIntro.skip(); return; }
  if (e.code === 'KeyE' && !isTypingTarget(e.target) && isLootSpotlightOpen()) {
    // 🌟 稀有裝備展示彈窗開啟中：E 只負責前進到下一件，不穿透到場景互動（大樹、塔檢視等）
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!e.repeat) advanceLootSpotlight(true);
    spotlightEGuardUntil = performance.now() + 350;
    return;
  }
  if (e.code === 'KeyE' && !e.repeat && !isTypingTarget(e.target) && performance.now() < spotlightEGuardUntil) {
    // 彈窗剛被 E 關閉：短時間內的 E 不再觸發場景互動，避免重開大樹結算
    e.preventDefault();
    return;
  }
  if (e.code === 'KeyE' && !e.repeat && !isTypingTarget(e.target) && !lobbyOpen && !invOpen) {
    e.preventDefault();
    if (playerProfileOpen) { closePlayerProfile(); return; }
    if (playerInteractTarget && hub.phase === 'hub') { requestInspectPlayer(playerInteractTarget.id); return; }
    if (hubTarget && hubActive()) { openStation(hubTarget.id); return; }
    if (merchantView.shopOpen) { closeMerchantShop(); return; }
    if (merchantCanInteract()) { openMerchantShop(); return; }
    if (hub.phase === 'combat') {
      const nearBox = nearAirdropClient();
      if (nearBox) { send({ type: 'airdrop_open', id: nearBox.id }); return; }
      const nearOre = nearGoldOreClient();
      if (nearOre) { send({ type: 'ore_mine', id: nearOre.id }); return; }
      if (nearRuinsGateClient()) { send({ type: 'ruins_gate' }); return; }
    }
    toggleTowerInspector();
    return;
  }
  if (playerProfileOpen || marketOpen) return;
  if (inspectTowerId) return;
  keys[e.code] = true;
  if (isTypingTarget(e.target)) return; // 打字輸入時不觸發任何遊戲按鍵操作
  // 按 Enter 開啟聊天輸入框
  if (!e.repeat && (e.code === 'Enter' || e.code === 'NumpadEnter') && hasJoined && !lobbyOpen && !invOpen && !settingsOpen && !playerProfileOpen) {
    e.preventDefault();
    openChatInput();
    return;
  }
  if (e.code === 'Space') e.preventDefault();
  if (e.code === 'KeyB' && !e.repeat) setBuildMode(!buildMode);
  if (e.code === 'KeyZ' && !e.repeat && !lobbyOpen && !invOpen) { e.preventDefault(); toggleMount(); }
  if (e.code === 'KeyI' && !e.repeat) toggleInventory();
  if (e.code === 'KeyT' && !e.repeat) toggleSpeed();
  if (e.code === 'Tab') { e.preventDefault(); if (!e.repeat) toggleDmgMode(); }
  // 開始波次 / 繼續挑戰：按 G 或 0（Enter 保留給聊天打字）
  // 20261224g：G 同時可開關「自動下一波」。只在 G 目前沒有「立刻開戰／繼續挑戰」作用、且人在關卡內時，才切換自動下一波，避免打架
  if (!e.repeat && (e.code === 'KeyG' || e.code === 'Digit0' || e.code === 'Numpad0')) {
    if (!gs.over && canContinueIsland()) { e.preventDefault(); continueAfterIsland(); }
    else if (!gs.over && canPickDifficulty()) { e.preventDefault(); startChallenge('endless'); }
    else if (e.code === 'KeyG' && hub.phase === 'combat' && !hubActive() && !lobbyOpen && !invOpen && !settingsOpen && !seedPanelOpen && !gs.over) { e.preventDefault(); toggleAutoNext(); }
  }
  // 無盡開戰中按 N：把下一波疊加進來一起打（建造模式中也有效）
  if (e.code === 'KeyN' && !e.repeat) { e.preventDefault(); callNextWave(); }
  if (e.code === 'KeyU' && !e.repeat && !isTypingTarget(e.target) && !lobbyOpen && !invOpen && !settingsOpen && !inspectTowerId) { e.preventDefault(); quickUpgradeAimedTower(); }
  if (buildMode) {
    const sl = activeSlots();
    if (e.code === 'Digit1') { buildHold = false; buildType = sl[0]; updateBuildBar(); }
    if (e.code === 'Digit2') { buildHold = false; buildType = sl[1]; updateBuildBar(); }
    if (e.code === 'Digit3') { buildHold = false; buildType = sl[2]; updateBuildBar(); }
    if (e.code === 'Digit4') { buildHold = false; buildType = 'floor'; updateBuildBar(); }
    if (e.code === 'Digit5') { buildHold = false; buildType = 'remove'; updateBuildBar(); }
    if (e.code === 'Digit6') { buildHold = false; buildType = 'removeTower'; updateBuildBar(); }
  } else {
    if (e.code === 'Digit1') setLocalWeapon('class');
    if (e.code === 'Digit2') setLocalWeapon('hammer');
  }
  if (e.code === 'KeyR' && !e.repeat && !buildMode && me.id) openClassUpgrade();
});
document.addEventListener('keyup', (e) => { keys[e.code] = false; });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());
canvas.addEventListener('auxclick', (e) => { if (e.button === 1) e.preventDefault(); });
let mouseLeftHeld = false, mouseRightHeld = false;
// 建造模式：按住左鍵連續鋪設地板 / 連續拆除地板（蓋塔、拆塔維持單次點擊）
let buildHold = false, buildHoldKey = '', buildHoldAt = 0;
const BUILD_HOLD_MS = 80;
function stopBuildHold() { buildHold = false; }
function buildHoldTick() {
  if (!buildHold) return;
  if (!buildMode || (buildType !== 'floor' && buildType !== 'remove') || !locked || !me.id || invOpen || settingsOpen || lobbyOpen || inspectTowerId || playerProfileOpen || marketOpen) { buildHold = false; return; }
  if (!ghostCell || ghostCell.gx === undefined || !ghostValid) return;
  const k = buildType + ':' + ghostCell.gx + ',' + ghostCell.gz;
  const now = performance.now();
  if (k === buildHoldKey) return; // 同一格不重複送
  if (now - buildHoldAt < BUILD_HOLD_MS) return;
  buildHoldKey = k; buildHoldAt = now;
  tryPlace(true);
}
function clearHeldButtons() { mouseLeftHeld = false; mouseRightHeld = false; buildHold = false; orbitPointerUp(); }
canvas.addEventListener('mousedown', (e) => {
  if (e.button === 1) { e.preventDefault(); trySendPing(e); return; }
  if (e.button === 2) { orbitPointerDown(e); return; }
  if (!me.id || (!locked && hub.phase !== 'hub') || invOpen || settingsOpen || inspectTowerId || playerProfileOpen || marketOpen) return;
  if (buildMode) {
    if (e.button === 0) {
      tryPlace();
      if ((buildType === 'floor' || buildType === 'remove') && ghostCell && ghostCell.gx !== undefined) {
        buildHold = true; buildHoldKey = buildType + ':' + ghostCell.gx + ',' + ghostCell.gz; buildHoldAt = performance.now();
      }
    }
    return;
  }
  if (e.button === 0) {
    if (hub.phase === 'hub' && e.target === canvas) { tryHubSwing(); return; }
    if (hub.phase === 'combat' && !buildMode && merchantClicked(e)) return;
    if (!locked) return;
    mouseLeftHeld = true;
    const eqW = myEquippedWeapon();
    const wDef = PLANT_WEAPON_DEFS[eqW.weaponKey] || PLANT_WEAPON_DEFS[STARTER_WEAPON_KEY];
    if (me.weapon !== 'hammer' && wDef && wDef.chargeable) {
      me._weaponChargeStart = performance.now();
    } else {
      attack(me.weapon);
    }
  }

});
window.addEventListener('mouseup', (e) => {
  if (e.button === 0) {
    if (mouseLeftHeld && me._weaponChargeStart > 0 && hub.phase === 'combat' && me.weapon !== 'hammer') {
      const ch = Math.max(0, Math.min(1, (performance.now() - me._weaponChargeStart) / 650));
      me._weaponChargeStart = 0;
      useWeaponAttackClient(ch);
    } else {
      me._weaponChargeStart = 0;
    }
    mouseLeftHeld = false; buildHold = false;
  }
  if (e.button === 2) { mouseRightHeld = false; orbitPointerUp(); }
});
window.addEventListener('blur', clearHeldButtons);
document.addEventListener('visibilitychange', () => { if (document.hidden) clearHeldButtons(); });
function holdAttackTick() {
  if (ampAuraRings.size) {
    const nowR = performance.now();
    for (const [pid, ent] of [...ampAuraRings]) {
      if (nowR >= ent.until) { scene.remove(ent.mesh); ent.mesh.geometry.dispose(); ent.mesh.material.dispose(); ampAuraRings.delete(pid); }
      else { ent.mesh.rotation.z += 0.008; }
    }
  }
  if (!mouseLeftHeld && !mouseRightHeld) return;
  if (!canControl() || buildMode || invOpen || settingsOpen || lobbyOpen || inspectTowerId || !me.id || me.dead > 0) { clearHeldButtons(); return; }
  if (mouseLeftHeld) {
    const eqW = myEquippedWeapon();
    const wDef = PLANT_WEAPON_DEFS[eqW.weaponKey] || PLANT_WEAPON_DEFS[STARTER_WEAPON_KEY];
    if (me.weapon === 'hammer' || !(wDef && wDef.chargeable)) attack(me.weapon);
  }
}
// ---------- 20261223x 🌿 種下種子 3 秒自動開戰倒數 ＋ ⚡ 自動下一波開關 ----------
function seedStartLeftSec() {
  if (!gs.seedStartLeftMs || gs.crystalState === 'active') return 0;
  return Math.max(0, gs.seedStartLeftMs - (performance.now() - (gs.seedStartSeen || performance.now()))) / 1000;
}
let seedTickLast = -1;
function applySeedStart(m) {
  const prev = gs.seedStartLeftMs || 0;
  gs.seedStartLeftMs = Math.max(0, Number(m.seedStartLeftMs) || 0);
  gs.seedStartSeen = performance.now();
  gs.seedStartPending = !!m.seedStartPending;
  if (prev <= 0 && gs.seedStartLeftMs > 0) seedTickLast = -1;
}
let autoNextLocal = (() => { try { const v = localStorage.getItem('voxelAutoNextWave'); return v === null ? null : v === '1'; } catch (e) { return null; } })();
let autoNextSentPref = false;
function applyAutoNextFromServer(on) {
  gs.autoNextWave = on;
  // 進房後第一次收到房間狀態：若本機記過偏好且與房間不同，套用本機偏好
  if (!autoNextSentPref && me.id) {
    autoNextSentPref = true;
    if (autoNextLocal !== null && autoNextLocal !== on) { send({ type: 'set_auto_next', on: autoNextLocal }); return; }
  }
  updateAutoNextToggle();
}
function updateAutoNextToggle() {
  const btn = $('autoNextToggle');
  if (!btn) return;
  const inStage = hub.phase === 'combat' && !hubActive();
  btn.classList.toggle('hidden', !inStage);
  const on = gs.autoNextWave !== false;
  btn.classList.toggle('on', on);
  btn.classList.toggle('off', !on);
  btn.setAttribute('aria-checked', on ? 'true' : 'false');
  const st = btn.querySelector('.anState');
  if (st && st.textContent !== (on ? '開' : '關')) st.textContent = on ? '開' : '關';
}
function toggleAutoNext() {
  const on = !(gs.autoNextWave !== false);
  gs.autoNextWave = on;
  autoNextLocal = on;
  try { localStorage.setItem('voxelAutoNextWave', on ? '1' : '0'); } catch (e) {}
  send({ type: 'set_auto_next', on });
  audio.playSfx('uiClick');
  updateAutoNextToggle();
  updateHud();
}
{
  const an = $('autoNextToggle');
  if (an) {
    an.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); toggleAutoNext(); });
    an.addEventListener('mousedown', (e) => e.stopPropagation());
  }
}
// 倒數音效：每秒一聲提示音
setInterval(() => {
  const sl = seedStartLeftSec();
  if (sl <= 0) { seedTickLast = -1; return; }
  const n = Math.ceil(sl);
  if (n !== seedTickLast) { seedTickLast = n; audio.playSfx('seedCountdown', { n }); }
  updateHud();
}, 100);

for (const btn of document.querySelectorAll('#startEndlessBtn')) {
  btn.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); startChallenge('endless'); });
  btn.addEventListener('mousedown', (e) => e.stopPropagation());
}
$('nextWaveBtn').addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); callNextWave(); });
$('continueIslandBtn').addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); continueAfterIsland(); });
$('continueIslandBtn').addEventListener('mousedown', (e) => e.stopPropagation());

function setLocalWeapon(w) {
  me.weapon = (w === 'hammer' || w === 'blade') ? 'hammer' : 'class';
  if (avatar) setWeaponVisible(avatar, w);
  updateHud();
}

const gunDef = () => WEAPON_DEFS[me.gunType] || WEAPON_DEFS.rifle;
const maxAmmo = () => gunDef().maxAmmo || 30;
function reload() {
  if (me.reloading > 0 || me.ammo >= maxAmmo()) return;
  audio.playSfx('reload');
  me.reloading = me.gunType === 'sniper' ? 1.6 : 1.2;
}

function forwardFlat() { return new THREE.Vector3(-Math.sin(camYaw), 0, -Math.cos(camYaw)); }
function moveInput() {
  const f = forwardFlat(), r = new THREE.Vector3(-f.z, 0, f.x);
  const v = new THREE.Vector3();
  if (keys.KeyW) v.add(f);
  if (keys.KeyS) v.sub(f);
  if (keys.KeyD) v.add(r);
  if (keys.KeyA) v.sub(r);
  if (v.lengthSq() === 0) return v;
  return v.normalize();
}

const raycaster = new THREE.Raycaster();
function aimRay() {
  raycaster.setFromCamera(new THREE.Vector2(0, 0), camera);
  const target = raycaster.ray.origin.clone().addScaledVector(raycaster.ray.direction, 80);
  const o = raycaster.ray.origin, d = raycaster.ray.direction;
  for (let t = 0.5; t < 80; t += 0.4) {
    const p = o.clone().addScaledVector(d, t);
    if (p.y <= FLOOR_Y && heightAt(p.x, p.z) > 0) { target.copy(p); break; }
  }
  const origin = me.pos.clone().add(new THREE.Vector3(0, 1.35, 0));
  const dir = target.clone().sub(origin).normalize();
  return { origin, dir };
}

const localShots = [], localMelees = [];
function takeLocal(list, now, pick) {
  while (list.length && now - pick(list[0]) > 3000) list.shift();
  return list.length ? list.shift() : null;
}
function attack(kind) {
  if (me.dead > 0) return;
  if (kind === 'hammer' || kind === 'blade') hammerStrike();
  else useClassSkill();
  updateHud();
}

// ==================== 三職業武器系統＋敲擊升級錘（客戶端） ====================
const classInfo = (c) => CLASS_DEFS[validClass(c)];
const myClassLevel = (c) => Math.max(1, Math.min(CLASS_MAX_LEVEL, (me.classLevels && me.classLevels[validClass(c)]) || 1));
const classLockedNow = () => hub.phase !== 'hub';
function applyClassState(m) {
  if (!m) return;
  if (m.playerClass) me.playerClass = validClass(m.playerClass);
  if (m.levels) me.classLevels = { ...me.classLevels, ...m.levels };
  if (m.classTech) me.classTech = normalizeClassTech(m.classTech);
  if (m.locked !== undefined) me.classLocked = !!m.locked;
  if (m.cdLeft) {
    const now = performance.now();
    for (const c of CLASS_IDS) if (m.cdLeft[c] > 0) me.classCdEnd[c] = Math.max(me.classCdEnd[c] || 0, now + m.cdLeft[c]);
  }
  if (avatar) setAvatarClass(avatar, me.playerClass);
  renderClassUI();
  updateHud();
}
function selectClassRequest(cls) {
  cls = validClass(cls);
  if (classLockedNow()) { showMsg('🔒 已進入關卡，本場職業分工已鎖定，回到主城後才能更換職業'); return; }
  me.playerClass = cls;
  try { localStorage.setItem('voxel_class', cls); } catch {}
  if (avatar) setAvatarClass(avatar, cls);
  send({ type: 'select_class', cls });
  renderClassUI();
  updateHud();
}

// 💰 20261228a 掉落金幣：小拋物線彈起再平滑吸向玩家（預先配置的物件池，不逐幀配置）
const JUICE_COIN_MAX = 48;
const juiceCoins = [];
let juiceCoinGeo = null, juiceCoinMat = null, juiceCoinCursor = 0;
function spawnJuiceCoin(x, y, z) {
  if (vfxOff()) return;
  if (!juiceCoinGeo) {
    juiceCoinGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.05, 10);
    juiceCoinMat = new THREE.MeshLambertMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.18 });
  }
  let c = juiceCoins.find((q) => !q.active);
  if (!c && juiceCoins.length < JUICE_COIN_MAX) {
    const m = new THREE.Mesh(juiceCoinGeo, juiceCoinMat);
    m.visible = false; scene.add(m);
    c = { m, active: false }; juiceCoins.push(c);
  }
  if (!c) c = juiceCoins[juiceCoinCursor = (juiceCoinCursor + 1) % juiceCoins.length];
  const a = Math.random() * Math.PI * 2, sp = 0.8 + Math.random() * 1.2;
  c.active = true; c.m.visible = true; c.t = 0;
  c.x0 = x; c.y0 = y; c.z0 = z;
  c.vx = Math.cos(a) * sp; c.vz = Math.sin(a) * sp;
  c.m.position.set(x, y, z);
  c.m.rotation.set(Math.PI / 2, 0, 0);
}
function updateJuiceCoins(dt) {
  for (const c of juiceCoins) {
    if (!c.active) continue;
    c.t += dt;
    if (c.t < 0.45) {
      const k = c.t / 0.45;
      c.m.position.set(c.x0 + c.vx * c.t, c.y0 + Math.sin(k * Math.PI) * 1.1, c.z0 + c.vz * c.t);
    } else {
      const tx = me.pos.x, ty = me.pos.y + 1.0, tz = me.pos.z;
      const kk = 1 - Math.exp(-dt * (6 + (c.t - 0.45) * 10));
      c.m.position.x += (tx - c.m.position.x) * kk;
      c.m.position.y += (ty - c.m.position.y) * kk;
      c.m.position.z += (tz - c.m.position.z) * kk;
      if (Math.hypot(tx - c.m.position.x, tz - c.m.position.z) < 0.5 || c.t > 1.8) { c.active = false; c.m.visible = false; continue; }
    }
    c.m.rotation.z += dt * 9;
  }
}

// 🔧 20261228a 工程師超頻地板加成圈：外圈半徑精準等於伺服器加成半徑（RingGeometry 外緣 = 1 × scale）
const engineerCircles = new Map();
const ENGINEER_CIRCLE_GEO = new THREE.RingGeometry(0.965, 1.0, 64);
const ENGINEER_FILL_GEO = new THREE.CircleGeometry(0.965, 64);
function showEngineerBuffCircle(pid, x, z, radius, duration) {
  let c = engineerCircles.get(pid);
  if (!c) {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(ENGINEER_CIRCLE_GEO, new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide }));
    const fill = new THREE.Mesh(ENGINEER_FILL_GEO, new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; fill.rotation.x = -Math.PI / 2; fill.position.y = -0.005;
    g.add(fill, ring);
    scene.add(g);
    c = { g, ring, fill };
    engineerCircles.set(pid, c);
  }
  const gy = (typeof heightAt === 'function' ? heightAt(x, z) : FLOOR_Y);
  c.g.position.set(x, gy + 0.06, z);
  c.g.scale.setScalar(radius);
  c.g.visible = true;
  c.left = duration; c.dur = duration;
  c.radius = radius;
}
function updateEngineerBuffCircles(dt) {
  for (const c of engineerCircles.values()) {
    if (!c.g.visible) continue;
    c.left -= dt;
    if (c.left <= 0) { c.g.visible = false; continue; }
    const fade = Math.min(1, c.left / 0.6);
    c.ring.material.opacity = 0.55 * fade;
    c.fill.material.opacity = 0.07 * fade;
  }
}

// 地面擴散光環（共用幾何體 + 上限保護）
const FX_RING_MAX = 32;
const fxRings = [];
function spawnRing(x, y, z, radius, color, dur = 0.6) {
  if (vfxOff()) return;
  if (fxRings.length >= FX_RING_MAX) {
    const old = fxRings.shift();
    scene.remove(old.mesh);
    old.mesh.material.dispose();
  }
  const mesh = new THREE.Mesh(VFX_GEO.ring, glowMat(color, 0.88));
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(x, y + 0.1, z);
  mesh.scale.setScalar(0.4);
  scene.add(mesh);
  fxRings.push({ mesh, radius, dur, t: 0 });
}
// 雙層交錯能量斬擊弧光（共用幾何體 + 上限保護）
const FX_ARC_MAX = 20;
const fxArcs = [];
// 🌊 劍氣延展：刀光扇形依伺服器回傳的 halfAngle（半角，Lv.0 為 75°）等比拉寬；幾何快取共用
const slashGeoCache = new Map();
function slashArcGeometry(inner, totalDeg) {
  const baseLen = inner ? Math.PI * 0.76 : Math.PI * 0.84; // 原本幾何的弧長（約 137° / 151°）
  const deg = Math.max(30, Math.min(350, Number(totalDeg) || 150));
  const key = (inner ? 'i' : 'o') + Math.round(deg);
  let g = slashGeoCache.get(key);
  if (!g) {
    const len = Math.min(Math.PI * 1.95, baseLen * (deg / 150));
    g = inner ? new THREE.RingGeometry(0.72, 0.99, 32, 1, -len / 2, len) : new THREE.RingGeometry(0.42, 1.0, 32, 1, -len / 2, len);
    slashGeoCache.set(key, g);
  }
  return g;
}
function spawnSlashArc(x, y, z, dir, range, color, opts = {}) {
  if (vfxOff()) return;
  if (fxArcs.length >= FX_ARC_MAX) {
    const old = fxArcs.shift();
    scene.remove(old.mesh);
    old.mesh.material.dispose();
  }
  const geo = opts.arcDeg ? slashArcGeometry(!!opts.inner, opts.arcDeg) : (opts.inner ? VFX_GEO.slashInner : VFX_GEO.slashArc);
  const mesh = new THREE.Mesh(geo, glowMat(color, opts.opacity || 0.92));
  // VFX_GEO.slashArc 在 XY 平面上、弧心在 theta=0 (+X)；先繞 X 轉 -PI/2 放平到 XZ 平面，
  // 再繞世界 Y 軸轉 atan2(-dz, dx)，讓弧心 (+1,0,0) 精準指向水平前方向量 (dx, 0, dz)
  const dx = (dir && Number.isFinite(dir.x)) ? dir.x : 0;
  const dz = (dir && Number.isFinite(dir.z)) ? dir.z : -1;
  const baseYaw = Math.atan2(-dz, dx);
  const dur = opts.dur || 0.34;
  const sweep = opts.sweep !== undefined ? opts.sweep : 0.72;
  mesh.rotation.order = 'YXZ';
  mesh.rotation.y = baseYaw + (opts.yawOffset || 0);
  mesh.rotation.x = -Math.PI / 2 + (opts.tilt || 0);
  mesh.rotation.z = -sweep * 0.5;
  mesh.position.set(x, y + 1.05 + (opts.yOff || 0), z);
  mesh.scale.setScalar(range);
  scene.add(mesh);
  fxArcs.push({ mesh, t: 0, dur, spin: sweep / dur, baseOp: opts.opacity || 0.92, baseScale: range });
}
// 命中十字斬痕閃光
function spawnCrossSlash(x, y, z, color, size = 1.45) {
  const grp = new THREE.Group();
  grp.position.set(x, y + 1.15, z);
  const mat1 = glowMat(color, 0.95);
  const mat2 = glowMat(0xffffff, 0.95);
  const a = new THREE.Mesh(VFX_GEO.plane, mat1); a.scale.set(size * 1.4, 0.22, 1); a.rotation.z = Math.PI / 4;
  const b = new THREE.Mesh(VFX_GEO.plane, mat2); b.scale.set(size * 1.25, 0.14, 1); b.rotation.z = -Math.PI / 4;
  grp.add(a, b);
  addFx(grp, 0.26, (f, k) => {
    f.mesh.quaternion.copy(camera.quaternion);
    const sc = 0.75 + k * 0.85;
    f.mesh.scale.set(sc, sc, 1);
    mat1.opacity = 0.95 * (1 - k);
    mat2.opacity = 0.95 * (1 - k);
  });
}
// 盾兵六角能量盾牆柱
function spawnShieldBarrier(x, y, z, radius, tint = null) {
  const grp = new THREE.Group();
  grp.position.set(x, y + 0.05, z);
  const postMat = glowMat(tint ?? 0x67e8f9, 0.72);
  const trimMat = glowMat(0xfbbf24, 0.85);
  const n = 6;
  const r = Math.min(radius * 0.88, 7.2);
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2;
    const px = Math.cos(ang) * r, pz = Math.sin(ang) * r;
    const post = new THREE.Mesh(boxGeo, postMat);
    post.scale.set(1.35, 1.9, 0.16);
    post.position.set(px, 0.95, pz);
    post.rotation.y = -ang + Math.PI / 2;
    const cap = new THREE.Mesh(boxGeo, trimMat);
    cap.scale.set(1.42, 0.18, 0.2);
    cap.position.set(px, 1.95, pz);
    cap.rotation.y = -ang + Math.PI / 2;
    grp.add(post, cap);
  }
  addFx(grp, 0.85, (f, k) => {
    const rise = Math.min(1, k * 5.5);
    const fade = k < 0.45 ? 1 : 1 - (k - 0.45) / 0.55;
    f.mesh.scale.set(0.85 + 0.15 * rise, 0.2 + 0.8 * rise, 0.85 + 0.15 * rise);
    f.mesh.rotation.y += 0.012;
    postMat.opacity = 0.68 * fade;
    trimMat.opacity = 0.85 * fade;
  });
}
// 怪物被盾兵定身時的腳底鎖定光環＋浮升結晶粒子（掛在 mobView 上，共用幾何體與材質）
function ensureMobRootFx(mv) {
  if (mv.rootFx) return mv.rootFx;
  const grp = new THREE.Group();
  const ring = new THREE.Mesh(VFX_GEO.ringThin, sharedGlow(0x38bdf8, 0.9));
  ring.rotation.x = -Math.PI / 2; ring.scale.setScalar(0.95); ring.position.y = 0.12;
  grp.add(ring);
  const shards = [];
  for (let i = 0; i < 3; i++) {
    const sh = new THREE.Mesh(VFX_GEO.octa, sharedGlow(i === 0 ? 0xfde047 : 0x67e8f9, 0.9));
    grp.add(sh);
    shards.push(sh);
  }
  grp.userData = { ring, shards };
  grp.visible = false;
  mv.group.add(grp);
  mv.rootFx = grp;
  return grp;
}
// 工程師能量導線／電弧
function spawnElectricArc(from, to, color = 0x22d3ee) {
  const mx = (from.x + to.x) * 0.5 + (Math.random() - 0.5) * 0.9;
  const my = (from.y + to.y) * 0.5 + 0.65 + Math.random() * 0.35;
  const mz = (from.z + to.z) * 0.5 + (Math.random() - 0.5) * 0.9;
  const mid = { x: mx, y: my, z: mz };
  tracer(from, mid, color, 0.11, 0.28);
  tracer(mid, to, color, 0.11, 0.28);
  tracer(from, mid, 0xffffff, 0.045, 0.22);
  tracer(mid, to, 0xffffff, 0.045, 0.22);
}
// 敲擊升級錘：金色升級光柱環
function spawnUpgradePillar(x, y, z) {
  const grp = new THREE.Group();
  grp.position.set(x, y + 0.08, z);
  const colMat = glowMat(0xfde047, 0.72);
  const coreMat = glowMat(0x4ade80, 0.55);
  const col = new THREE.Mesh(VFX_GEO.cyl, colMat);
  col.scale.set(1.25, 3.8, 1.25); col.position.y = 1.9;
  const core = new THREE.Mesh(VFX_GEO.cyl, coreMat);
  core.scale.set(0.85, 4.4, 0.85); core.position.y = 2.2;
  const halo = new THREE.Mesh(VFX_GEO.torus, colMat);
  halo.rotation.x = Math.PI / 2; halo.scale.setScalar(1.2); halo.position.y = 0.25;
  grp.add(col, core, halo);
  addFx(grp, 0.68, (f, k) => {
    const fade = 1 - k;
    colMat.opacity = 0.72 * fade;
    coreMat.opacity = 0.55 * fade;
    col.scale.set(1.25 + k * 0.5, 3.8 * (0.4 + k * 0.8), 1.25 + k * 0.5);
    halo.position.y = 0.25 + k * 3.4;
    halo.scale.setScalar(1.2 + k * 0.45);
    grp.rotation.y += 0.08;
  });
}
function updateClassFx(dt) {
  for (let i = fxRings.length - 1; i >= 0; i--) {
    const r = fxRings[i]; r.t += dt;
    const k = Math.min(1, r.t / r.dur);
    r.mesh.scale.setScalar(0.4 + (r.radius - 0.4) * k);
    r.mesh.material.opacity = 0.88 * (1 - k);
    if (k >= 1) { scene.remove(r.mesh); r.mesh.material.dispose(); fxRings.splice(i, 1); }
  }
  for (let i = fxArcs.length - 1; i >= 0; i--) {
    const a = fxArcs[i]; a.t += dt;
    const k = Math.min(1, a.t / a.dur);
    a.mesh.material.opacity = a.baseOp * (1 - k);
    a.mesh.rotation.z += dt * a.spin;
    a.mesh.scale.setScalar(a.baseScale * (0.94 + k * 0.14));
    if (k >= 1) { scene.remove(a.mesh); a.mesh.material.dispose(); fxArcs.splice(i, 1); }
  }
}

function myEquippedWeapon() {
  if (me.equippedWeapon && PLANT_WEAPON_DEFS[me.equippedWeapon.weaponKey]) return me.equippedWeapon;
  const cores = Array.isArray(meta.plantCores) ? meta.plantCores : [];
  const eq = cores.find((c) => c && c.id === meta.equippedPlantCoreId) || cores.find((c) => c && c.weaponKey === STARTER_WEAPON_KEY) || cores[0];
  if (eq && PLANT_WEAPON_DEFS[eq.weaponKey]) {
    const eff = getWeaponEffectiveStats(eq);
    return {
      id: eq.id, weaponKey: eq.weaponKey, appearanceKey: eff.appearanceKey,
      name: PLANT_WEAPON_DEFS[eq.weaponKey].name, rarity: eq.rarity, level: eq.level || 1,
      vfxTier: eq.vfxTier || 0, awakened: !!eq.awakened, transmogKey: eq.transmogKey || '',
    };
  }
  return { id: 'wp_starter_wooden_stick', weaponKey: STARTER_WEAPON_KEY, appearanceKey: STARTER_WEAPON_KEY, name: '小木棒', rarity: 'common', level: 1, vfxTier: 0, awakened: false, transmogKey: '' };
}

function useWeaponAttackClient(charge = 0) {
  const now = performance.now();
  if (hub.phase !== 'combat') { if (hubActive()) tryHubSwing(); return; }
  if (now < (me.weaponCdEnd || 0)) return;
  const w = myEquippedWeapon();
  const eff = getWeaponEffectiveStats(w);
  me.weaponCdEnd = now + eff.cd * 1000;
  me.weaponCdTotal = eff.cd * 1000;
  const origin = me.pos.clone().add(new THREE.Vector3(0, 1.35, 0));
  const dir = forwardFlat();
  me.yaw = camYaw + Math.PI;
  if (avatar) avatar.group.rotation.y = me.yaw;
  send({ type: 'weapon_attack', origin, dir, charge: +Math.max(0, Math.min(1, charge)).toFixed(2) });
  if (avatar) avatar.swing = 1;
}

function useClassSkill() { useWeaponAttackClient(0); }

function spawnVoxelLineFx(x1, y1, z1, x2, y2, z2, colorHex, dur = 0.24, thickness = 0.14) {
  const dx = x2 - x1, dy = y2 - y1, dz = z2 - z1;
  const len = Math.max(0.2, Math.hypot(dx, dy, dz));
  const mesh = new THREE.Mesh(
    new THREE.BoxGeometry(thickness, thickness, len),
    new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.55 })
  );
  mesh.position.set((x1 + x2) * 0.5, (y1 + y2) * 0.5, (z1 + z2) * 0.5);
  mesh.lookAt(x2, y2, z2);
  scene.add(mesh);
  fxArcs.push({ mesh, age: 0, life: dur });
}

function handleWeaponFx(m) {
  const av = m.id === me.id ? avatar : (remotes.get(m.id)?.avatar || null);
  if (av) av.swing = 1;
  const wk = m.weaponKey || STARTER_WEAPON_KEY;
  const rarCol = { common: 0xf2e6c8, rare: 0x6aa4ee, epic: 0xa874ee, legendary: 0xf6d36a, mythic: 0xff6a5a }[m.rarity] || 0xf2e6c8;
  const y0 = (m.y ?? FLOOR_Y) + 1.15;
  const dx = m.dir ? m.dir.x : 0, dz = m.dir ? m.dir.z : 1;

  // 短促清脆音效（不留長音）
  if (wk === 'wooden_stick') audio.playSfx('blade', { level: 1 });
  else if (wk === 'demon_cannon' || wk === 'demon_bomb') audio.playSfx('cannon', { level: 2 });
  else if (wk === 'sky_bow' || wk === 'insect_crossbow') audio.playSfx('shoot', { level: m.charged ? 3 : 2 });
  else if (wk === 'alien_amplifier') audio.playSfx('levelUp');
  else audio.playSfx('blade', { level: 2 });

  // 柔和方塊體素特效
  if (wk === 'wooden_stick') {
    burst(m.x + dx * 1.8, y0, m.z + dz * 1.8, 0xdca25c, 5, 2.2);
  } else if (wk === 'demon_cannon') {
    spawnVoxelLineFx(m.x, y0, m.z, m.tx ?? (m.x + dx * 10), y0, m.tz ?? (m.z + dz * 10), 0xff9a24, 0.22, 0.24);
    burst(m.tx ?? m.x, y0, m.tz ?? m.z, 0xf2843a, 9, 3.6);
  } else if (wk === 'demon_bomb') {
    spawnVoxelLineFx(m.x, y0 + 0.4, m.z, m.tx ?? (m.x + dx * 8), FLOOR_Y + 0.3, m.tz ?? (m.z + dz * 8), 0xffb347, 0.28, 0.2);
    burst(m.tx ?? m.x, FLOOR_Y + 0.5, m.tz ?? m.z, 0xe8622a, 10, 4.0);
  } else if (wk === 'insect_staff') {
    burst(m.x + dx * 1.5, y0, m.z + dz * 1.5, 0xa8e84a, 7, 2.5);
  } else if (wk === 'insect_crossbow') {
    for (const b of (m.bolts || [])) {
      spawnVoxelLineFx(m.x, y0, m.z, b.tx, y0, b.tz, 0xb8ff3a, 0.16, 0.12);
      if (b.hit) burst(b.tx, y0, b.tz, 0x84cc16, 5, 2.4);
    }
  } else if (wk === 'dragon_sword') {
    const r = m.range || 4.6;
    spawnVoxelLineFx(m.x - dz * r * 0.6, y0, m.z + dx * r * 0.6, m.x + dx * r + dz * r * 0.4, y0, m.z + dz * r - dx * r * 0.4, m.charged ? 0xffe58a : rarCol, 0.24, m.charged ? 0.30 : 0.18);
    burst(m.x + dx * (r * 0.65), y0, m.z + dz * (r * 0.65), 0xf0c040, m.charged ? 10 : 6, 3.2);
  } else if (wk === 'dragon_shield') {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.6, m.radius || 4.5, 18),
      new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(m.x, FLOOR_Y + 0.15, m.z);
    scene.add(ring);
    fxArcs.push({ mesh: ring, age: 0, life: 0.28 });
    burst(m.x, y0, m.z, 0xf6d36a, 8, 3.2);
  } else if (wk === 'alien_amplifier') {
    showAmplifierAuraRing(m.id, m.x, m.z, m.radius || 7.2, m.duration || 6);
    for (const tid of (m.towers || [])) {
      const tv = towerViews.get(tid);
      if (tv) spawnVoxelLineFx(m.x, y0 + 0.5, m.z, tv.group.position.x, tv.group.position.y + 1.4, tv.group.position.z, 0x8fd8f0, 0.45, 0.10);
    }
    burst(m.x, y0 + 0.5, m.z, 0xc8b8ff, 7, 2.8);
  } else if (wk === 'alien_boomerang') {
    burst(m.x + dx * 1.4, y0, m.z + dz * 1.4, 0x4fe0f4, 5, 2.2);
  } else if (wk === 'sky_bow') {
    spawnVoxelLineFx(m.x, y0, m.z, m.tx ?? (m.x + dx * 18), y0, m.tz ?? (m.z + dz * 18), m.charged ? 0xa8dcff : 0xe0f4ff, m.charged ? 0.30 : 0.18, m.charged ? 0.22 : 0.12);
    for (const h of (m.hits || []).slice(0, 6)) burst(h.x, y0, h.z, 0xc8ecff, 4, 2.0);
  } else if (wk === 'sky_spear') {
    const r = m.range || 5.8;
    spawnVoxelLineFx(m.x, y0, m.z, m.x + dx * r, y0, m.z + dz * r, 0xe8f6ff, 0.18, 0.16);
    burst(m.x + dx * r, y0, m.z + dz * r, 0xb8e0fa, 7, 2.6);
  }
}

// 🔨 敲擊升級錘
let lastHammerAt = 0;
// ---------- ⬆️ [U] 免開面板快速升級自己的防禦塔 ----------
let quickUpEl = null, quickUpTimer = 0, lastQuickUpAt = 0, pendingQuickUpgrade = false;
function showQuickUpgradeFloat(text, bad = false) {
  if (!quickUpEl) { quickUpEl = document.createElement('div'); quickUpEl.id = 'quickUpFloat'; document.body.appendChild(quickUpEl); }
  quickUpEl.textContent = text;
  quickUpEl.classList.toggle('bad', !!bad);
  quickUpEl.classList.remove('show'); void quickUpEl.offsetWidth; quickUpEl.classList.add('show');
  clearTimeout(quickUpTimer);
  quickUpTimer = setTimeout(() => quickUpEl.classList.remove('show'), 1700);
}
function quickUpgradeAimedTower() {
  if (!me.id || hub.phase !== 'combat' || buildMode) return;
  const now = performance.now();
  if (now - lastQuickUpAt < 220) return;
  lastQuickUpAt = now;
  const aimedId = aimedTowerId();
  let tv = aimedId ? towerViews.get(aimedId) : null;
  if (tv && Math.hypot(me.pos.x - tv.group.position.x, me.pos.z - tv.group.position.z) > SOCKET_RANGE + 3.5) tv = null;
  if (!tv) tv = hammerTargetTower();
  if (!tv) { showQuickUpgradeFloat('⬆️ 請用準心瞄準要升級的防禦塔', true); audio.playSfx('buildReject'); return; }
  if (tv.ownerId !== me.id) { showQuickUpgradeFloat('只能快速升級自己建造的防禦塔', true); audio.playSfx('buildReject'); return; }
  pendingQuickUpgrade = true;
  send({ type: 'upgrade_tower', towerId: tv.id, quick: true });
}
function hammerTargetTower() {
  const aimedId = aimedTowerId();
  if (aimedId) {
    const tv = towerViews.get(aimedId);
    if (tv && Math.hypot(me.pos.x - tv.group.position.x, me.pos.z - tv.group.position.z) <= SOCKET_RANGE + 3.5) return tv;
  }
  const tv = findInspectTarget();
  if (tv && Math.hypot(me.pos.x - tv.group.position.x, me.pos.z - tv.group.position.z) <= SOCKET_RANGE + 2.0) return tv;
  return null;
}
function hammerStrike() {
  const now = performance.now();
  if (now - lastHammerAt < 380) return;
  lastHammerAt = now;
  if (avatar) avatar.swing = 1;
  audio.playSfx('hammerSwing');
  if (hub.phase !== 'combat') { if (hubActive()) showMsg('🏝️ 升級錘要在關卡中對著防禦塔敲擊'); return; }
  const tv = hammerTargetTower();
  const dir = forwardFlat();
  const hx = tv ? tv.group.position.x : me.pos.x + dir.x * 1.6;
  const hy = (tv ? tv.group.position.y : me.pos.y) + 1.5;
  const hz = tv ? tv.group.position.z : me.pos.z + dir.z * 1.6;
  setTimeout(() => {
    burst(hx, hy, hz, 0xf97316, 7, 4.6);
    burst(hx, hy + 0.15, hz, 0xfef08a, 5, 3.8);
  }, 75);
  if (!tv) { audio.playSfx('hammerFail'); floatText('🔨 請對準防禦塔敲擊', me.pos.x, me.pos.y + 2.4, me.pos.z, '#fde68a', false); return; }
  send({ type: 'hammer_hit', towerId: tv.id });
}
function handleHammerResult(m) {
  const tv = m.towerId ? towerViews.get(m.towerId) : null;
  const px = tv ? tv.group.position.x : me.pos.x, py = tv ? tv.group.position.y : me.pos.y, pz = tv ? tv.group.position.z : me.pos.z;
  if (m.ok) {
    audio.playSfx('hammerUpgrade', { level: m.level });
    spawnUpgradePillar(px, py, pz);
    spawnRing(px, py, pz, 2.6, 0xfde047, 0.52);
    spawnRing(px, py + 0.06, pz, 2.0, 0x4ade80, 0.44);
    burst(px, py + 1.9, pz, 0xf97316, 10, 5.4);
    burst(px, py + 2.2, pz, 0xfde047, 10, 4.6);
    floatText('▲ Lv.' + m.level, px, py + 3.0, pz, '#fde047', true);
    return;
  }
  if (m.branchNeeded && tv) {
    audio.playSfx('hammerBranch');
    spawnRing(px, py, pz, 2.4, 0xc084fc, 0.55);
    inspectorTab = 'combat';
    openTowerInspector(tv);
    showMsg('⭐ 這座塔在 Lv.' + TOWER_BRANCH_LEVEL + ' 需要先選擇升級分支，選完後再敲就能繼續升級');
    return;
  }
  audio.playSfx('hammerFail');
  floatText(m.reason || '無法升級', px, py + 2.6, pz, '#f87171', false);
  if (m.reason) showMsg('🔨 ' + m.reason);
}

// ---------- 🏝️ 初始島（主城）安全試揮展示：只播放動畫／特效／音效，不造成傷害、不消耗資源 ----------
const remoteSkinOf = (id, cls) => { const r = remotes.get(id); return (r && r.avatar && r.avatar.weaponSkins && r.avatar.weaponSkins[validClass(cls)]) || defaultWeaponSkinId(cls); };
let lastHubSwingAt = 0;
function hubSwingBlocked() {
  if (!me.id || !avatar || me.dead > 0) return true;
  if (hub.phase !== 'hub') return true;
  if (buildMode || invOpen || settingsOpen || lobbyOpen || inspectTowerId || playerProfileOpen || marketOpen || seedPanelOpen) return true;
  if (classPanelOpen() || classMetaOverlayOpen()) return true;
  for (const id of ['harvestModal', 'stageResult', 'chatInputWrap', 'codexPanel', 'lootSpotlightModal', 'gachaModal', 'chestTenModal']) { const el = $(id); if (el && !el.classList.contains('hidden')) return true; }
  const ae = document.activeElement;
  if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA' || ae.isContentEditable)) return true;
  return false;
}
function tryHubSwing() {
  if (hubSwingBlocked()) return false;
  const cls = validClass(me.playerClass);
  if (me.weapon === 'hammer') return false;
  const now = performance.now();
  const cd = Math.max(350, classSkillStats(cls, 1).cd * 1000 * (1 - (computeClassMetaBonus(cls, cpEntry(cls).tech).cdReduce || 0)));
  if (now - lastHubSwingAt < cd) return true;
  lastHubSwingAt = now;
  document.body.dataset.hubSwings = String((Number(document.body.dataset.hubSwings) || 0) + 1);
  me.yaw = camYaw + Math.PI;
  avatar.group.rotation.y = me.yaw;
  avatar.swing = 1;
  const dir = forwardFlat();
  send({ type: 'hub_swing', dir: { x: dir.x, z: dir.z } });
  playHubSwingFx(cls, mySkinOf(cls), me.pos.x, me.pos.y, me.pos.z, { x: dir.x, z: dir.z });
  return true;
}
function playHubSwingFx(cls, skin, x, y, z, dir) {
  const F = skinFxOf(cls, skin);
  if (cls === 'swordsman') {
    audio.playSfx('classSword', { level: 1, hits: 0 });
    spawnSlashArc(x, y, z, dir, 4.6, F.main, { tilt: 0.14, sweep: 0.72, dur: 0.9, opacity: 0.92, arcDeg: 150 });
    spawnSlashArc(x, y, z, dir, 4.3, F.inner, { inner: true, yOff: 0.14, tilt: -0.1, sweep: 0.86, dur: 0.8, opacity: 0.98, arcDeg: 150 });
    const baseYaw = Math.atan2(dir.x, dir.z);
    for (let si = -2; si <= 2; si++) { const a = baseYaw + si * 0.32; const d = 4.2 * (0.65 + (si % 2 ? 0.18 : 0)); burst(x + Math.sin(a) * d, y + 1.05, z + Math.cos(a) * d, si % 2 ? F.accent : F.spark, 3, 3.6); }
  } else if (cls === 'shieldbearer') {
    audio.playSfx('classShield', { level: 1 });
    spawnRing(x, y, z, 4.6, F.main, 0.72);
    spawnRing(x, y + 0.08, z, 3.3, F.inner, 0.56);
    shockRing(x, y + 0.04, z, F.accent, 0.6, 4.9, 0.5);
    spawnShieldBarrier(x, y, z, 4.6, F.main);
    burst(x, y + 0.9, z, F.spark, 12, 5.5);
  } else {
    audio.playSfx('classEngineer', { level: 1 });
    spawnRing(x, y, z, 5.2, F.main, 0.75);
    spawnRing(x, y + 0.08, z, 3.2, F.inner, 0.58);
    shockRing(x, y + 0.04, z, F.accent, 0.5, 5.4, 0.48);
    burst(x, y + 1.0, z, F.spark, 12, 5.4);
  }
}
function handleHubSwingFx(m) {
  if (m.id === me.id) return; // 自己的展示特效已在本機立即播放
  const r = remotes.get(m.id);
  if (r && r.avatar) r.avatar.swing = 1;
  playHubSwingFx(validClass(m.cls), m.skin, m.x, m.y, m.z, m.dir || { x: 0, z: -1 });
}
function handleClassFx(m) {
  const FXC = skinFxOf(m.cls, m.skin || (m.id === me.id ? mySkinOf(m.cls) : remoteSkinOf(m.id, m.cls)));
  const skinThemed = !!(m.skin && CLASS_WEAPON_SKIN_MAP[m.skin] && CLASS_WEAPON_SKIN_MAP[m.skin].source !== 'default');
  const r = m.id === me.id ? null : remotes.get(m.id);
  const av = m.id === me.id ? avatar : r ? r.avatar : null;
  if (av && m.id !== me.id) av.swing = 1;
  const lv = m.level || 1;
  if (m.cls === 'swordsman') {
    const dir = m.dir || { x: 0, z: -1 };
    if (r) { r.yaw = Math.atan2(dir.x, dir.z); r.avatar.group.rotation.y = r.yaw; }
    const rng = m.range || 4.8;
    // 🌊 劍氣延展：伺服器 halfAngle 為扇形半角（75° → 最大 105°），刀光總角度 = halfAngle × 2
    const arcDeg = Number.isFinite(m.halfAngle) && m.halfAngle > 0 ? m.halfAngle * 2 : 150;
    const arcK = arcDeg / 150;
    audio.playSfx('classSword', { level: lv, hits: (m.hits || []).length });
    // 雙層交錯發光能量劍氣弧（寬幅熾紅主弧＋內層熾白刃光，以正前方為中心由右往左揮掃）
    spawnSlashArc(m.x, m.y, m.z, dir, rng, FXC.main, { tilt: 0.14, sweep: 0.72, dur: 0.34, opacity: 0.55, arcDeg });
    spawnSlashArc(m.x, m.y, m.z, dir, rng * 0.94, FXC.inner, { inner: true, yOff: 0.14, tilt: -0.1, sweep: 0.86, dur: 0.28, opacity: 0.5, arcDeg });
    if (lv >= 3) {
      spawnSlashArc(m.x, m.y, m.z, dir, rng * 1.12, FXC.accent, { yOff: 0.28, tilt: 0.22, yawOffset: -0.08, sweep: 0.96, dur: 0.38, opacity: 0.78, arcDeg });
    }
    // 沿揮砍扇形軌跡飛濺能量火星
    const baseYaw = Math.atan2(dir.x, dir.z);
    for (let si = -2; si <= 2; si++) {
      const a = baseYaw + si * 0.32 * arcK;
      const d = rng * (0.65 + (si % 2 ? 0.18 : 0));
      burst(m.x + Math.sin(a) * d, m.y + 1.05, m.z + Math.cos(a) * d, si % 2 ? FXC.accent : FXC.spark, 3, 3.6);
    }
    if (m.heal > 0) floatText('❤️ +' + m.heal + ' HP', m.x, m.y + 2.6, m.z, '#fb7185', false);
    for (const h of m.hits || []) {
      spawnCrossSlash(h.x, h.y, h.z, skinThemed ? (h.elite ? FXC.accent : FXC.main) : (h.elite ? 0xfbbf24 : 0xff5a45), h.elite ? 1.85 : 1.45);
      burst(h.x, h.y + 1.0, h.z, 0xfff7ed, 5, 4.4);
      floatText('-' + h.pct + '%', h.x, h.y + 2.0, h.z, h.elite ? '#fbbf24' : '#ff6b6b', !h.elite, true);
    }
  } else if (m.cls === 'shieldbearer') {
    const rad = m.radius || 5.5;
    audio.playSfx('classShield', { level: lv });
    spawnRing(m.x, m.y, m.z, rad, FXC.main, 0.72);
    spawnRing(m.x, m.y + 0.08, m.z, rad * 0.72, FXC.inner, 0.56);
    shockRing(m.x, m.y + 0.04, m.z, FXC.accent, 0.6, rad * 1.06, 0.5);
    spawnShieldBarrier(m.x, m.y, m.z, rad, skinThemed ? FXC.main : null);
    for (const h of m.healed || []) {
      if (!(h.heal > 0)) continue;
      const rp = h.id === me.id ? me.pos : remotes.get(h.id) && remotes.get(h.id).avatar ? remotes.get(h.id).avatar.group.position : null;
      if (rp) floatText('🏰 +' + h.heal + ' HP', rp.x, rp.y + 2.5, rp.z, '#4ade80', false);
    }
    if ((m.reduce || 0) > 0) floatText('🛡️ 減傷 -' + Math.round(m.reduce * 100) + '%', m.x, m.y + 2.8, m.z, '#fbbf24', false);
    burst(m.x, m.y + 0.9, m.z, FXC.spark, 12, 5.5);
    burst(m.x, m.y + 0.6, m.z, FXC.inner, 8, 4.5);
    const rDur = m.root || 2.5;
    for (const id of m.rooted || []) {
      const v = mobViews.get(id);
      if (v) {
        v.rootFxLeft = Math.max(v.rootFxLeft || 0, rDur);
        ensureMobRootFx(v).visible = true;
        const pos = v.group ? v.group.position : v.mesh ? v.mesh.position : null;
        if (pos) {
          burst(pos.x, pos.y + 0.5, pos.z, 0x67e8f9, 5, 3.0);
          floatText('💫 定身', pos.x, pos.y + 2.2, pos.z, '#67e8f9', false);
        }
      }
    }
  } else if (m.cls === 'engineer') {
    const rad = m.radius || 6.5;
    audio.playSfx('classEngineer', { level: lv });
    // 🔧 20261228a 開技能時在地板顯示柔和加成圈，半徑 = 伺服器實際加成半徑，持續時間 = 加成時間
    showEngineerBuffCircle(m.id, m.x, m.z, rad, m.duration || 5);
    if (!vfxOff()) burst(m.x, m.y + 1.0, m.z, FXC.spark, vfxReduced() ? 2 : 4, 3.0);
    if (m.goldGain > 0) floatText('💰 回收 +' + m.goldGain + 'G', m.x, m.y + 2.7, m.z, '#fde047', false);
    const fromP = { x: m.x, y: m.y + 1.35, z: m.z };
    for (const id of m.towers || []) {
      const tv = towerViews.get(id);
      if (tv) {
        const tp = tv.group.position;
        if (!vfxReduced()) spawnElectricArc(fromP, { x: tp.x, y: tp.y + 2.0, z: tp.z }, FXC.main);
        floatText('⚡ +' + Math.round((m.haste || 0.5) * 100) + '% 攻速' + (m.dmgBonus > 0 ? ' · +' + Math.round(m.dmgBonus * 100) + '% 攻擊' : ''), tp.x, tp.y + 3.1, tp.z, '#22d3ee', false);
      }
    }
  }
}


// ---------- ⚙️ 當局武器科技樹（只針對本場選定職業：主技能 + 分支 A + 分支 B） ----------
const techSpeedFactor = () => (me.techSpeedEnd && performance.now() < me.techSpeedEnd ? 1 + (me.techSpeedBonus || 0) : 1);
const myClassTech = () => normalizeClassTech(me.classTech);
const pctI = (v) => Math.round(v * 100) + '%';
function techBranchLines(cls, branch, lv) {
  const t = { a: 0, b: 0 }; t[branch] = lv;
  const b = classTechBonus(cls, t);
  if (lv <= 0) return ['尚未學習'];
  if (cls === 'swordsman' && branch === 'a') return ['揮砍距離 +' + b.rangeAdd + ' 格', '扇形角度 +' + (b.halfAngleAdd * 2) + '°'];
  if (cls === 'swordsman') return ['命中回血 +' + b.heal + ' HP', '移動速度 +' + pctI(b.speedBonus) + '（' + b.speedDur + ' 秒）'];
  if (cls === 'shieldbearer' && branch === 'a') return ['衝擊波半徑 +' + b.radiusAdd + ' 格', '定身中敵人受傷 +' + pctI(b.vuln)];
  if (cls === 'shieldbearer') return ['自己與範圍內隊友回血 +' + b.heal + ' HP', '減傷護盾 -' + pctI(b.reduce) + '（' + b.shieldDur + ' 秒）'];
  if (branch === 'a') return ['超頻半徑 +' + b.radiusAdd + ' 格', '超頻塔攻擊力 +' + pctI(b.towerDmg)];
  return ['每座超頻塔回收 +' + b.goldPerTower + 'G（最多 ' + b.maxTowers + ' 座）', '移動速度 +' + pctI(b.speedBonus) + '（' + b.speedDur + ' 秒）'];
}
function techPips(lv, max) { let o = '<div class="techPips">'; for (let i = 1; i <= max; i++) o += '<span class="techPip' + (i <= lv ? ' on' : '') + '"></span>'; return o + '</div>'; }
// ---------- 🌿 當局武器科技樹：方案 B 由下往上分支技能樹 ----------
const RUN_TECH_COLOR = { swordsman: '#ff6b6b', shieldbearer: '#38bdf8', engineer: '#fbbf24' };
let runTechSel = 'main';
let runTechSelCls = null;
function runTechNodeInfo(key) {
  const c = validClass(me.playerClass);
  const defs = CLASS_TECH_DEFS[c];
  const tech = myClassTech();
  const inCombat = hub.phase === 'combat';
  if (key === 'main') {
    const lv = myClassLevel(c);
    const cost = classUpgradeCost(lv);
    return { key, tag: '主技能', icon: defs.main.icon, name: defs.main.name, lv, max: CLASS_MAX_LEVEL, cost,
      cur: classStatLines(c, lv).map((x) => x.replace('：', ' ')), next: lv < CLASS_MAX_LEVEL ? classStatLines(c, lv + 1).map((x) => x.replace('：', ' ')) : null,
      attr: 'data-clsup="' + c + '"', canBuy: inCombat && lv < CLASS_MAX_LEVEL && me.gold >= cost };
  }
  const bl = tech[key];
  const cost = classTechCost(key, bl);
  return { key, tag: '分支 ' + key.toUpperCase(), icon: defs[key].icon, name: defs[key].name, lv: bl, max: CLASS_TECH_MAX, cost,
    cur: techBranchLines(c, key, bl), next: bl < CLASS_TECH_MAX ? techBranchLines(c, key, bl + 1) : null, desc: defs[key].desc,
    attr: 'data-clstech="' + key + '"', canBuy: inCombat && bl < CLASS_TECH_MAX && me.gold >= cost };
}
function runRingSvg(frac, size, r, shape) {
  const c = 2 * Math.PI * r, cx = size / 2;
  return '<svg class="rtRing" viewBox="0 0 ' + size + ' ' + size + '" aria-hidden="true"><circle cx="' + cx + '" cy="' + cx + '" r="' + r + '" class="rtRingBg"/>'
    + (frac > 0 ? '<circle cx="' + cx + '" cy="' + cx + '" r="' + r + '" class="rtRingFg" stroke-dasharray="' + (c * Math.min(1, frac)).toFixed(2) + ' ' + c.toFixed(2) + '" transform="rotate(-90 ' + cx + ' ' + cx + ')"/>' : '')
    + '</svg>';
}
function runNodeHtml(key, x, y) {
  const n = runTechNodeInfo(key);
  const branch = key !== 'main';
  const size = branch ? 92 : 112;
  return '<button type="button" class="rtNode' + (branch ? ' rtBranch rt' + key.toUpperCase() : ' rtMain') + (n.lv > 0 ? ' lit' : '') + (runTechSel === key ? ' sel' : '') + '" data-runnode="' + key + '" style="left:' + x + '%;top:' + y + '%" title="' + esc(n.name) + '（點選查看，按升級鈕' + (n.lv === 0 && branch ? '學習' : '升級') + '）">'
    + '<span class="rtBadge" style="width:' + size + 'px;height:' + size + 'px">' + runRingSvg(n.lv / n.max, size, size / 2 - 5)
    + (branch ? '<span class="rtShape rtDiamond"></span>' : '<span class="rtShape rtCircle"></span>')
    + '<span class="rtIco">' + n.icon + '</span>' + (runTechSel === key ? '<span class="rtSelRing"></span>' : '') + '</span>'
    + '<span class="rtTag">' + n.tag + '</span><span class="rtName">' + esc(n.name) + '</span><span class="rtLv' + (n.lv > 0 ? ' on' : '') + '">Lv.' + n.lv + ' / ' + n.max + '</span></button>';
}
function runTechTreeHtml() {
  const c = validClass(me.playerClass);
  if (runTechSelCls !== c) { runTechSelCls = c; runTechSel = 'main'; }
  if (!['main', 'a', 'b'].includes(runTechSel)) runTechSel = 'main';
  const d = CLASS_DEFS[c];
  const color = RUN_TECH_COLOR[c] || d.color;
  const tech = myClassTech();
  const inCombat = hub.phase === 'combat';
  const link = (key, path) => tech[key] > 0
    ? '<path d="' + path + '" class="rtLinkGlow"/><path d="' + path + '" class="rtLinkLit"/>'
    : '<path d="' + path + '" class="rtLinkDim"/>';
  const sel = runTechNodeInfo(runTechSel);
  const verb = sel.key !== 'main' && sel.lv === 0 ? '學習' : '升級';
  let btn;
  if (sel.lv >= sel.max) btn = '<button type="button" class="rtUpBtn" disabled>★ 已滿級</button>';
  else if (!inCombat) btn = '<button type="button" class="rtUpBtn" disabled>🔒 只能在戰鬥中升級</button>';
  else btn = '<button type="button" class="rtUpBtn" ' + sel.attr + (sel.canBuy ? '' : ' disabled') + '>⬆ ' + verb + '（' + sel.cost + 'G）' + (me.gold < sel.cost ? '<small>金幣不足</small>' : '') + '</button>';
  const curTxt = sel.lv > 0 || sel.key === 'main' ? sel.cur.map((x) => '<span class="rtStat">' + esc(x) + '</span>').join('') : '尚未學習' + (sel.desc ? '：' + sel.desc : '');
  return '<div class="runTree" style="--cc:' + color + '">'
    + '<div class="rtCanvas">'
    + '<div class="rtClsBadge">' + d.icon + ' ' + d.name + ' · ' + d.skill + '</div>'
    + '<svg class="rtLinks" viewBox="0 0 600 300" preserveAspectRatio="none" aria-hidden="true">'
    + link('a', 'M300 206 C300 150 150 168 150 82') + link('b', 'M300 206 C300 150 450 168 450 82')
    + '</svg>'
    + runNodeHtml('a', 25, 25) + runNodeHtml('b', 75, 25) + runNodeHtml('main', 50, 71)
    + '</div>'
    + '<div class="rtBar">'
    + '<div class="rtSelInfo"><span class="rtSelBadge">' + sel.icon + '</span><div class="rtSelTxt"><b>' + esc(sel.name) + '</b> <small>' + sel.tag + ' · Lv.' + sel.lv + ' / ' + sel.max + '</small>'
    + '<div class="rtCur"><span class="rtLbl">目前效果</span>' + curTxt + '</div>'
    + '<div class="rtNxt"><span class="rtLbl">' + (sel.next ? (sel.lv === 0 && sel.key !== 'main' ? 'Lv.1 效果' : '下一級') : '狀態') + '</span>' + (sel.next ? sel.next.map((x) => '<span class="rtStat">' + esc(x) + '</span>').join('') : '★ 已達最高等級') + '</div></div></div>'
    + '<div class="rtBarRight"><span class="rtGold">💰 ' + Math.floor(me.gold || 0) + 'G</span>' + btn + '</div>'
    + '</div><div class="rtTip">點選節點查看 · 按升級鈕升級</div></div>';
}
function selectRunTechNode(key) {
  if (!['main', 'a', 'b'].includes(key)) return;
  runTechSel = key;
  // 只更新選中光圈與底部操作列，不重建節點 DOM（否則雙擊的第二下會點到已被換掉的節點）
  for (const tree of document.querySelectorAll('.runTree')) {
    for (const nd of tree.querySelectorAll('[data-runnode]')) {
      const on = nd.dataset.runnode === key;
      nd.classList.toggle('sel', on);
      const badge = nd.querySelector('.rtBadge');
      const ring = badge && badge.querySelector('.rtSelRing');
      if (on && badge && !ring) badge.insertAdjacentHTML('beforeend', '<span class="rtSelRing"></span>');
      if (!on && ring) ring.remove();
    }
    const tmp = document.createElement('div');
    tmp.innerHTML = runTechTreeHtml();
    const nb = tmp.querySelector('.rtBar'), ob = tree.querySelector('.rtBar');
    if (nb && ob) ob.replaceWith(nb);
  }
}
function tryUpgradeRunTechNode(key) {
  const n = runTechNodeInfo(key);
  if (hub.phase !== 'combat') { showMsg('⚙️ 當局武器科技樹只能在關卡戰鬥中使用金幣升級'); return; }
  if (n.lv >= n.max) { showMsg('⚙️ 「' + n.name + '」已達最高等級'); return; }
  if (me.gold < n.cost) { showMsg('⚙️ 金幣不足，升級需要 ' + n.cost + 'G'); return; }
  if (key === 'main') send({ type: 'upgrade_class_skill', cls: validClass(me.playerClass) });
  else send({ type: 'upgrade_class_tech', branch: key });
}
function bindRunTechEvents(root) {
  root.addEventListener('click', (e) => {
    const nd = e.target.closest('[data-runnode]');
    if (nd) { e.stopPropagation(); selectRunTechNode(nd.dataset.runnode); }
  });
}

// ==================== 🎭 職業外部成長 UI：等級／經驗／出征次數／武器造型庫／外部科技樹 ====================
let classProgressData = null; // { cls: entryInfo }
let myEquippedSkins = {};
const cpEntry = (c) => (classProgressData && classProgressData[validClass(c)]) || classMetaEntryInfo(validClass(c), null);
function mySkinOf(c) { c = validClass(c); return myEquippedSkins[c] || cpEntry(c).equippedWeaponSkin || defaultWeaponSkinId(c); }
function applyClassProgress(m) {
  if (!m || !m.classes) return;
  classProgressData = m.classes;
  if (m.equippedSkins) myEquippedSkins = { ...m.equippedSkins };
  if (m.diamonds !== undefined) { meta.diamonds = m.diamonds; if (typeof updateDiamondUI === 'function') updateDiamondUI(); }
  if (m.redDiamonds !== undefined) { meta.redDiamonds = Math.max(0, Math.round(Number(m.redDiamonds) || 0)); updateRedDiamondUI(); }
  if (avatar) applyAvatarWeaponSkins(avatar, myEquippedSkins);
  for (const k of Object.keys(previewCache)) delete previewCache[k];
  if (m.skinResult) {
    const r = m.skinResult;
    showMsg(r.action === 'buy' ? '💎 已購買武器造型「' + r.name + '」' : r.action === 'claim' ? '🎁 已領取里程碑造型「' + r.name + '」' : '⚔️ 已換上武器造型「' + r.name + '」');
    audio.playSfx && audio.playSfx('classEngineer', { level: 1 });
  }
  if (m.techResult) showMsg(m.techResult.action === 'reset' ? '🌲 已重置職業科技，返還 ' + m.techResult.refunded + ' 點' : '🌲 「' + m.techResult.name + '」提升到 ' + m.techResult.rank + ' 級');
  renderClassUI();
  renderClassMetaOverlay();
  if (lobbyOpen && shopSubTab === 'weapons') renderShopV2();
}
function applyRemoteWeaponSkins(id, skins, cls, single) {
  const r = remotes.get(id);
  if (!r) return;
  if (skins) applyAvatarWeaponSkins(r.avatar, skins);
  else if (single) { const c = validClass(cls || r.avatar.playerClass); applyAvatarWeaponSkins(r.avatar, { ...(r.avatar.weaponSkins || {}), [c]: single }); }
}
function classMetaCardExtraHtml(c) {
  const e = cpEntry(c);
  const skin = weaponSkinDef(c, e.equippedWeaponSkin);
  const nodes = classMetaTechNodes(c);
  const lit = nodes.filter((n) => (e.tech[n.id] || 0) > 0).length;
  const spent = e.spentTechPoints;
  return '<div class="cpMeta" data-cpmeta="' + c + '">'
    + '<div class="cpLvRow"><b class="cpLv">Lv.' + e.level + '</b><span class="cpXpTxt">' + (e.maxLevel ? 'MAX' : e.curExp + ' / ' + e.nextExp + ' XP') + '</span><span class="cpUses">🚩 出征 ' + e.uses + ' 次</span></div>'
    + '<div class="cpXpBar"><i style="width:' + Math.round(e.pct * 100) + '%"></i></div>'
    + '<div class="cpSkinRow"><span class="cpSkinDot" style="background:' + skin.color + '"></span>武器造型：<b style="color:' + skin.color + '">' + esc(skin.name) + '</b></div>'
    + '<div class="cpTechRow">🌲 外部科技：<b>' + lit + ' / ' + nodes.length + '</b> 節點 · 可用 <b class="cpPts">' + e.availableTechPoints + '</b> 點</div>'
    + '<div class="cpBtns"><button type="button" class="cpBtn cpSkinBtn" data-cpskin="' + c + '">⚔️ 武器造型</button><button type="button" class="cpBtn cpTechBtn" data-cptech="' + c + '">🌲 職業科技樹</button></div>'
    + '</div>';
}
// ---------- 彈出面板（武器造型庫 / 職業科技樹） ----------
let cmOverlay = null, cmMode = null, cmCls = 'swordsman', cmSkinSel = null, cmTechSel = null, cmResetArm = 0;
function ensureCmOverlay() {
  if (cmOverlay) return cmOverlay;
  cmOverlay = document.createElement('div');
  cmOverlay.id = 'classMetaOverlay';
  cmOverlay.className = 'classMetaOverlay hidden';
  document.body.appendChild(cmOverlay);
  cmOverlay.addEventListener('mousedown', (e) => e.stopPropagation());
  cmOverlay.addEventListener('click', (e) => {
    e.stopPropagation();
    if (e.target.closest('[data-cmclose]') || e.target === cmOverlay) { closeClassMetaOverlay(); return; }
    const tab = e.target.closest('[data-cmtab]');
    if (tab) { cmCls = validClass(tab.dataset.cmtab); cmSkinSel = null; cmTechSel = null; renderClassMetaOverlay(); return; }
    const card = e.target.closest('[data-skin]');
    if (card && !e.target.closest('button')) { cmSkinSel = card.dataset.skin; renderClassMetaOverlay(); return; }
    const act = e.target.closest('[data-wskinact]');
    if (act) { send({ type: 'class_skin_action', action: act.dataset.wskinact, cls: cmCls, skinId: act.dataset.sid }); return; }
    const nd = e.target.closest('[data-cmnode]');
    if (nd) { cmTechSel = nd.dataset.cmnode; renderClassMetaOverlay(); return; } // 點節點只選取檢視
    const up = e.target.closest('[data-cmup]');
    if (up) { send({ type: 'class_meta_tech', action: 'upgrade', cls: cmCls, nodeId: up.dataset.cmup }); return; }
    const rs = e.target.closest('[data-cmreset]');
    if (rs) {
      if (performance.now() > cmResetArm) { cmResetArm = performance.now() + 3000; rs.textContent = '⚠ 再按一次確認重置'; rs.classList.add('arm'); return; }
      cmResetArm = 0; send({ type: 'class_meta_tech', action: 'reset', cls: cmCls }); return;
    }
    const pick = e.target.closest('[data-skinpick]');
    if (pick) { cmSkinSel = pick.dataset.skinpick; renderClassMetaOverlay(); }
  });
  return cmOverlay;
}
function openClassMetaOverlay(mode, cls) {
  ensureCmOverlay();
  cmMode = mode; cmCls = validClass(cls); cmSkinSel = null; cmTechSel = null; cmResetArm = 0;
  clearHeldButtons();
  if (document.pointerLockElement) { suppressUnlockMenu = true; document.exitPointerLock(); }
  send({ type: 'class_meta_get' });
  renderClassMetaOverlay();
  cmOverlay.classList.remove('hidden');
}
function closeClassMetaOverlay() { if (cmOverlay) cmOverlay.classList.add('hidden'); cmMode = null; }
const classMetaOverlayOpen = () => !!cmOverlay && !cmOverlay.classList.contains('hidden');
function cmTabsHtml() {
  return '<div class="cmTabs">' + CLASS_IDS.map((c) => { const d = CLASS_DEFS[c]; const e = cpEntry(c); return '<button type="button" class="cmTab' + (c === cmCls ? ' active' : '') + '" data-cmtab="' + c + '" style="--cc:' + d.color + '">' + d.icon + ' ' + d.name + ' <small>Lv.' + e.level + '</small></button>'; }).join('') + '</div>';
}
let cmPreviewRenderer = null;
function skinPreviewCanvas(cls, skinId, w = 220, h = 200) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h; c.className = 'cmPrevCanvas';
  try {
    if (!cmPreviewRenderer) cmPreviewRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    cmPreviewRenderer.setSize(w, h, false);
    const sc = new THREE.Scene();
    sc.add(new THREE.AmbientLight(0xffffff, 0.95));
    const dl = new THREE.DirectionalLight(0xffffff, 1.2); dl.position.set(2, 4, 3); sc.add(dl);
    const wp = makeClassWeapon(cls, skinId);
    const sh = cls === 'shieldbearer';
    wp.rotation.set(sh ? 0 : -0.25, sh ? -0.35 : 0.9, sh ? 0 : -0.9);
    sc.add(wp);
    const cam = new THREE.PerspectiveCamera(38, w / h, 0.1, 50);
    cam.position.set(sh ? 0 : 0.15, sh ? 0.05 : 0.45, sh ? 2.0 : 2.5);
    cam.lookAt(0, 0, sh ? 0.2 : 0.6);
    cmPreviewRenderer.render(sc, cam);
    c.getContext('2d').drawImage(cmPreviewRenderer.domElement, 0, 0);
  } catch (e) { /* 預覽失敗不影響功能 */ }
  return c;
}
const SRC_LABEL = { default: '基礎預設', milestone: '🎁 免費里程碑', diamond: '💎 鑽石商店', bundle: '🎀 禮包' };
function skinLibraryHtml() {
  const c = cmCls, e = cpEntry(c);
  const list = CLASS_WEAPON_SKINS[c];
  if (!cmSkinSel || !list.some((s) => s.id === cmSkinSel)) cmSkinSel = e.equippedWeaponSkin;
  const cards = list.map((s) => {
    const owned = e.weaponSkins.includes(s.id);
    const equipped = e.equippedWeaponSkin === s.id;
    const met = milestoneMet(s, e);
    const state = equipped ? '裝備中' : owned ? '已擁有' : s.source === 'milestone' ? (met ? '可領取' : '未達成') : '💎 ' + s.price;
    return '<div class="cmSkinCard' + (cmSkinSel === s.id ? ' sel' : '') + (equipped ? ' equipped' : '') + '" data-skin="' + s.id + '" style="--sc:' + s.color + '">'
      + '<div class="cmSkinIco" data-skinprev="' + s.id + '"></div>'
      + '<div class="cmSkinName" style="color:' + s.color + '">' + esc(s.name) + '</div>'
      + '<div class="cmSkinSrc">' + SRC_LABEL[s.source] + (s.bundleEligible ? ' · 🎀 可入禮包' : '') + '</div>'
      + '<div class="cmSkinState' + (equipped ? ' eq' : owned ? ' own' : '') + '">' + state + '</div></div>';
  }).join('');
  const s = list.find((x) => x.id === cmSkinSel);
  const owned = e.weaponSkins.includes(s.id);
  const equipped = e.equippedWeaponSkin === s.id;
  let btn = '';
  if (equipped) btn = '<button type="button" class="cmActBtn" disabled>✔ 裝備中</button>';
  else if (owned) btn = '<button type="button" class="cmActBtn" data-wskinact="equip" data-sid="' + s.id + '">⚔️ 裝備此造型</button>';
  else if (s.source === 'milestone') {
    const met = milestoneMet(s, e);
    btn = '<button type="button" class="cmActBtn claim" data-wskinact="claim" data-sid="' + s.id + '"' + (met ? '' : ' disabled') + '>🎁 ' + (met ? '免費領取' : '尚未達成') + '</button>';
  } else btn = '<button type="button" class="cmActBtn buy" data-wskinact="buy" data-sid="' + s.id + '"' + ((meta.diamonds || 0) >= s.price ? '' : ' disabled') + '>💎 購買（' + s.price + ' 鑽石）</button>';
  let cond = '';
  if (s.source === 'milestone') cond = '解鎖條件：' + esc(s.milestoneText || '') + '（目前出征 ' + e.uses + ' 次 · Lv.' + e.level + '）';
  else if (s.source === 'diamond') cond = '鑽石商店購買 · 可加入之後的主城商店精選禮包';
  else cond = '職業基礎武器造型';
  return '<div class="cmSkinLayout"><div class="cmSkinGrid">' + cards + '</div>'
    + '<div class="cmSkinDetail" style="--sc:' + s.color + '"><div class="cmDetailPrev" data-skindetail="' + s.id + '"></div>'
    + '<h3 style="color:' + s.color + '">' + esc(s.name) + '</h3><div class="cmSkinSrc">' + SRC_LABEL[s.source] + '</div>'
    + '<p class="cmCond">' + cond + '</p><p class="cmCond small">換上後 3D 手持武器外型與技能特效顏色會立即改變，其他玩家也看得到。</p>' + btn + '</div></div>';
}
function classTechTreeHtml() {
  const c = cmCls, e = cpEntry(c);
  const tree = CLASS_META_TECH_TREES[c];
  const tech = e.tech || {};
  const avail = e.availableTechPoints;
  const all = classMetaTechNodes(c);
  if (!cmTechSel || !all.some((n) => n.id === cmTechSel)) cmTechSel = tree.a[0].id;
  const info = {};
  for (const n of all) {
    const r = tech[n.id] || 0;
    let state = 'ok', note = '';
    if (n.branch !== 'u' && n.tier > 1) { const prev = tree[n.branch][n.tier - 2]; if (!((tech[prev.id] || 0) >= 1)) { state = 'locked'; note = '🔒 需先學習「' + prev.name + '」'; } }
    if (n.branch === 'u') { const t3 = (tech[tree.a[2].id] || 0) + (tech[tree.b[2].id] || 0); if (t3 < 2) { state = 'locked'; note = '🔒 需第 3 層累計投入 2 級（目前 ' + t3 + '）'; } }
    if (state === 'ok' && r >= n.maxRank) { state = 'maxed'; note = '★ 已滿級'; }
    else if (state === 'ok' && avail < n.cost) { state = 'poor'; note = '✨ 科技點不足'; }
    else if (state === 'ok') note = r > 0 ? '可升級 ▲（按下方升級鈕）' : '可學習 ▲（按下方學習鈕）';
    info[n.id] = { n, r, state, note };
  }
  const X = { 1: 130, 2: 380, 3: 630, 4: 875 };
  const YT = 340, YB = 760;
  const pos = {};
  for (let i = 0; i < 3; i++) { pos[tree.a[i].id] = [X[i + 1], YT]; pos[tree.b[i].id] = [X[i + 1], YB]; }
  pos[tree.ult.id] = [X[4], 550];
  const ring = (frac, size) => { const rr = size / 2 - 5, cc = 2 * Math.PI * rr, cx = size / 2; return '<svg class="rtRing" viewBox="0 0 ' + size + ' ' + size + '" aria-hidden="true"><circle cx="' + cx + '" cy="' + cx + '" r="' + rr + '" class="rtRingBg"/>' + (frac > 0 ? '<circle cx="' + cx + '" cy="' + cx + '" r="' + rr + '" class="rtRingFg" stroke-dasharray="' + (cc * Math.min(1, frac)).toFixed(2) + ' ' + cc.toFixed(2) + '" transform="rotate(-90 ' + cx + ' ' + cx + ')"/>' : '') + '</svg>'; };
  const nodeHtml = (n, tag) => {
    const { r, state } = info[n.id];
    const size = n.tier === 4 ? 76 : 62;
    const [x, y] = pos[n.id];
    return '<button type="button" class="rtNode ttRn cmNode t' + n.tier + ' ' + (n.branch !== 'u' && n.tier > 1 ? 'rtBranch' : 'rtMain') + ' ' + state + (r > 0 ? ' lit' : '') + (cmTechSel === n.id ? ' sel' : '') + '" data-cmnode="' + n.id + '" style="left:' + (x / 10) + '%;top:' + (y / 10) + '%" title="' + esc(n.name) + '：' + esc(n.desc) + '（點選查看，按下方按鈕升級）">'
      + '<span class="rtBadge" style="width:' + size + 'px;height:' + size + 'px">' + (n.tier === 4 ? '<span class="ttHalo"></span>' : '') + ring(r / n.maxRank, size)
      + (n.branch !== 'u' && n.tier > 1 ? '<span class="rtShape rtDiamond"></span>' : '<span class="rtShape rtCircle"></span>')
      + '<span class="rtIco">' + n.icon + (state === 'locked' ? '<span class="ttLockIco">🔒</span>' : '') + '</span>' + (cmTechSel === n.id ? '<span class="rtSelRing"></span>' : '') + '</span>'
      + '<span class="rtTag">' + tag + '</span><span class="rtName">' + esc(n.name) + '</span><span class="rtLv' + (r > 0 ? ' on' : '') + '">' + r + '/' + n.maxRank + '</span></button>';
  };
  const lit = (cond, d) => cond ? '<path d="' + d + '" class="rtLinkGlow"/><path d="' + d + '" class="rtLinkLit"/>' : '<path d="' + d + '" class="rtLinkDim"/>';
  const R = (t) => tech[t] || 0;
  let links = '';
  for (const b of ['a', 'b']) {
    const y = b === 'a' ? YT : YB;
    links += lit(R(tree[b][0].id) > 0, 'M' + (X[1] + 38) + ' ' + y + ' H' + (X[2] - 38));
    links += lit(R(tree[b][1].id) > 0, 'M' + (X[2] + 38) + ' ' + y + ' H' + (X[3] - 38));
    links += lit(R(tree[b][2].id) > 0, 'M' + (X[3] + 38) + ' ' + y + ' C' + 740 + ' ' + y + ' ' + 770 + ' 550 ' + (X[4] - 45) + ' 550');
  }
  const chip = (x, title, sub) => '<div class="ttTierChip ttTierChipH" style="left:' + (x / 10) + '%"><b>' + title + '</b><small>' + sub + '</small></div>';
  const color = CLASS_DEFS[c].color;
  const canvas = '<div class="rtCanvas ttCanvas ttCanvasH cmCanvas" style="--cc:' + color + '">'
    + chip(X[1], '第 1 層 · 基礎', '各 0～3 級') + chip(X[2], '第 2 層 · 進階', '需前一層') + chip(X[3], '第 3 層 · 流派核心', '需前一層') + chip(X[4], '終極強化', '耗 2 點')
    + '<div class="cmLane cmLaneA" style="top:' + (YT / 10 - 13) + '%">' + tree.aName + '</div><div class="cmLane cmLaneB" style="top:' + (YB / 10 + 12) + '%">' + tree.bName + '</div>'
    + '<svg class="rtLinks" viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true">' + links + '</svg>'
    + tree.a.map((n, i) => nodeHtml(n, '流派 A · 第 ' + (i + 1) + ' 層')).join('') + tree.b.map((n, i) => nodeHtml(n, '流派 B · 第 ' + (i + 1) + ' 層')).join('') + nodeHtml(tree.ult, '終極')
    + '</div>';
  const sel = info[cmTechSel], sn = sel.n;
  let upBtn;
  if (sel.state === 'maxed') upBtn = '<button type="button" class="rtUpBtn" disabled>★ 已滿級</button>';
  else if (sel.state === 'locked') upBtn = '<button type="button" class="rtUpBtn" disabled>' + sel.note + '</button>';
  else if (sel.state === 'poor') upBtn = '<button type="button" class="rtUpBtn" disabled>✨ 科技點不足<small>需要 ' + sn.cost + ' 點</small></button>';
  else upBtn = '<button type="button" class="rtUpBtn ttUp" data-cmup="' + sn.id + '">⬆ ' + (sel.r > 0 ? '升級' : '學習') + '（' + sn.cost + ' 點）</button>';
  const b = computeClassMetaBonus(c, tech);
  const labels = { dmg: '傷害', crit: '暴擊率', rangeAdd: '距離 +格', halfAngleAdd: '扇形半角 +°', cdReduce: '冷卻縮減', heal: '回血 HP', radiusAdd: '半徑 +格', rootAdd: '定身 +秒', passiveReduce: '受傷減免', shieldReduce: '盾擊減傷', hasteAdd: '塔攻速加成', durationAdd: '持續 +秒', towerDmg: '塔攻擊力' };
  const pctKeys = ['dmg', 'crit', 'cdReduce', 'passiveReduce', 'shieldReduce', 'hasteAdd', 'towerDmg'];
  const lines = Object.keys(labels).filter((k) => b[k] > 0).map((k) => labels[k] + ' ' + (pctKeys.includes(k) ? '+' + Math.round(b[k] * 100) + '%' : '+' + (+b[k].toFixed(2))));
  return canvas
    + '<div class="rtBar ttBar cmBar"><div class="rtSelInfo"><span class="rtSelBadge">' + sn.icon + '</span><div class="rtSelTxt"><b>' + esc(sn.name) + '</b> <small>' + (sn.branch === 'u' ? '終極強化' : '流派 ' + sn.branch.toUpperCase() + ' · 第 ' + sn.tier + ' 層') + ' · ' + sel.r + '/' + sn.maxRank + '</small>'
    + '<div class="rtCur"><span class="rtLbl">效果</span><span class="rtStat">' + esc(sn.desc) + '</span></div>'
    + '<div class="rtNxt"><span class="rtLbl">狀態</span><span class="ttSelNote ' + sel.state + '">' + sel.note + '</span></div></div></div>'
    + '<div class="rtBarRight"><span class="cmPtsChip">✨ 可用科技點 <b>' + avail + '</b></span>' + upBtn + '<button type="button" class="cmResetBtn" data-cmreset' + (e.spentTechPoints ? '' : ' disabled') + '>↺ 重置科技點</button></div></div>'
    + '<div class="ttSummary cmSummary">' + (b.active ? '📜 目前生效：' + lines.map(esc).join('、') : '📜 尚未投入科技點：點選節點查看詳情，再按「⬆ 學習／升級」才會消耗科技點。職業每升 1 級獲得 1 點。') + '</div>';
}
function renderClassMetaOverlay() {
  if (!cmOverlay || !cmMode) return;
  const d = CLASS_DEFS[cmCls], e = cpEntry(cmCls);
  const title = cmMode === 'skins' ? '⚔️ 武器造型庫' : '🌲 職業外部科技樹';
  cmOverlay.innerHTML = '<div class="cmCard" style="--cc:' + d.color + '"><div class="classHead"><h2>' + title + ' <small class="cmSub">' + d.icon + ' ' + d.name + ' · Lv.' + e.level + ' · 🚩 出征 ' + e.uses + ' 次</small></h2>'
    + '<span class="invDiamond"><span class="diaIco">💎</span>' + (meta.diamonds || 0) + '</span><button type="button" class="clsClose" data-cmclose>✕</button></div>'
    + cmTabsHtml() + (cmMode === 'skins' ? skinLibraryHtml() : classTechTreeHtml())
    + '<p class="clsHint small">' + (cmMode === 'skins' ? '點選造型卡查看 · 里程碑造型免費領取 · 鑽石造型購買後可裝備' : '點選節點只會選取查看，按「⬆ 學習／升級」才會升級 · 兩條流派可同時發展') + ' · <kbd>Esc</kbd> 關閉</p></div>';
  for (const el of cmOverlay.querySelectorAll('[data-skinprev]')) el.appendChild(skinPreviewCanvas(cmCls, el.dataset.skinprev, 170, 140));
  for (const el of cmOverlay.querySelectorAll('[data-skindetail]')) el.appendChild(skinPreviewCanvas(cmCls, el.dataset.skindetail, 230, 210));
}
function bindClassMetaButtons(root) {
  if (!root || root._cmBound) return;
  root._cmBound = true;
  root.addEventListener('click', (e) => {
    const sb = e.target.closest('[data-cpskin]');
    if (sb) { e.stopPropagation(); openClassMetaOverlay('skins', sb.dataset.cpskin); return; }
    const tb = e.target.closest('[data-cptech]');
    if (tb) { e.stopPropagation(); openClassMetaOverlay('tech', tb.dataset.cptech); }
  });
}
// ---------- 大廳／主城：職業選擇面板 ----------
function classStatLines(cls, lv) {
  const st = classSkillStats(cls, lv);
  if (cls === 'swordsman') return ['小怪傷害：最大血量 ' + Math.round(st.pct * 100) + '%', 'Boss／菁英：最大血量 ' + (Math.round(st.pctBoss * 1000) / 10) + '%', '揮砍距離：' + st.range + ' 格', '冷卻：' + st.cd + ' 秒'];
  if (cls === 'shieldbearer') return ['定身範圍：半徑 ' + st.radius + ' 格', '一般怪定身：' + st.root + ' 秒', 'Boss／菁英：' + st.rootBoss + ' 秒', '冷卻：' + st.cd + ' 秒'];
  return ['加速範圍：半徑 ' + st.radius + ' 格', '防禦塔攻速：+' + Math.round(st.haste * 100) + '%', '持續：' + st.duration + ' 秒', '冷卻：' + st.cd + ' 秒'];
}
function classCardsHtml(mode) {
  const cur = validClass(me.playerClass);
  const locked = classLockedNow();
  return CLASS_IDS.map((c) => {
    const d = CLASS_DEFS[c];
    const lv = 1;
    const sel = c === cur;
    let btn = '';
    btn = sel ? '<button type="button" class="clsBtn" disabled>✔ 目前職業</button>'
      : locked ? '<button type="button" class="clsBtn" disabled>🔒 本場已鎖定</button>'
      : '<button type="button" class="clsBtn" data-clspick="' + c + '">選擇' + d.name + '</button>';
    return '<div class="clsCard' + (sel ? ' sel' : '') + '" style="--cc:' + d.color + '" data-cls="' + c + '"><div class="clsIco">' + d.icon + '</div><h3>' + d.name + '</h3>'
      + '<div class="clsWpn">專屬武器：' + d.weapon + '</div><p>' + d.desc + '</p><ul>' + classStatLines(c, 1).map((x) => '<li>' + x + '</li>').join('') + '</ul>'
      + '<div class="clsPrev" data-clsprev="' + c + '"></div>' + classMetaCardExtraHtml(c) + btn + '</div>';
  }).join('');
}
let classPanelEl = null;
function ensureClassPanel() {
  if (classPanelEl) return classPanelEl;
  classPanelEl = document.createElement('div');
  classPanelEl.id = 'classPanel';
  classPanelEl.className = 'classPanel hidden';
  document.body.appendChild(classPanelEl);
  classPanelEl.addEventListener('mousedown', (e) => e.stopPropagation());
  bindRunTechEvents(classPanelEl);
  bindClassMetaButtons(classPanelEl);
  classPanelEl.addEventListener('click', (e) => {
    e.stopPropagation();
    const pick = e.target.closest('[data-clspick]');
    if (pick) { selectClassRequest(pick.dataset.clspick); return; }
    const up = e.target.closest('[data-clsup]');
    if (up) { send({ type: 'upgrade_class_skill', cls: up.dataset.clsup }); return; }
    const tu = e.target.closest('[data-clstech]');
    if (tu) { send({ type: 'upgrade_class_tech', branch: tu.dataset.clstech }); return; }
    if (e.target.closest('[data-clsclose]') || e.target === classPanelEl) closeClassPanel();
  });
  return classPanelEl;
}
let classPanelMode = null;
function openClassPanel() {
  // 職業系統已刪除，改導向鐵匠鋪武器工坊
  if (hub.phase === 'hub' && plantCoreUI) plantCoreUI.open('starup');
  return;
}
function _legacyOpenClassPanel(mode = 'pick') {
  ensureClassPanel();
  classPanelMode = mode;
  clearHeldButtons(); keysClear();
  if (document.pointerLockElement) { suppressUnlockMenu = true; document.exitPointerLock(); }
  renderClassPanel();
  classPanelEl.classList.toggle('upgradeMode', mode === 'upgrade');
  classPanelEl.classList.remove('hidden');
}
function closeClassPanel() { if (classPanelEl) classPanelEl.classList.add('hidden'); classPanelMode = null; }
const classPanelOpen = () => !!classPanelEl && !classPanelEl.classList.contains('hidden');
function renderClassPanel() {
  if (!classPanelEl || !classPanelMode) return;
  const locked = classLockedNow();
  if (classPanelMode === 'upgrade') {
    const ci = classInfo(me.playerClass);
    classPanelEl.innerHTML = '<div class="classCard techTreeCard"><div class="classHead"><h2>⚙️ 當局武器科技樹</h2><span class="clsGold">💰 ' + me.gold + 'G</span><button type="button" class="clsClose" data-clsclose>✕</button></div>'
      + '<p class="clsHint">目前職業：<b class="techCurCls" style="color:' + ci.color + '">' + ci.icon + ' ' + ci.name + '</b>（' + ci.weapon + '）· 只能強化本場選定職業的武器科技，每場從頭開始，回主城後歸零。</p>'
      + '<div class="runTreeWrap">' + runTechTreeHtml() + '</div><p class="clsHint small">按 <kbd>R</kbd> 或點快捷列 [1] 的技能等級可再次開啟 · 按 <kbd>Esc</kbd> 關閉</p></div>';
  } else {
    classPanelEl.innerHTML = '<div class="classCard"><div class="classHead"><h2>🎭 職業選擇</h2><button type="button" class="clsClose" data-clsclose>✕</button></div>'
      + '<p class="clsHint">' + (locked ? '🔒 已進入關卡，本場職業分工已鎖定。' : '在主城（大廳）自由選擇職業，出征進入關卡後本場鎖定。') + ' 快捷鍵 <kbd>1</kbd> 職業武器 · <kbd>2</kbd> 🔨 升級錘</p>'
      + '<div class="clsGrid">' + classCardsHtml('pick') + '</div></div>';
  }
  for (const el of classPanelEl.querySelectorAll('[data-clsprev]')) el.appendChild(classPreviewCanvas(el.dataset.clsprev));
}
function openClassUpgrade() {
  // 關卡鎖定期間（出征倒數／戰鬥／豐收／結算）一律顯示「當局武器科技樹」；只有主城顯示職業選擇
  if (!classLockedNow()) { openClassPanel('pick'); return; }
  openClassPanel('upgrade');
}
function renderClassUI() {
  renderClassPanel();
  if (typeof invOpen !== 'undefined' && invOpen && invTab === 'equip') renderInventory();
  renderLobbyClassPane();
  const hb = $('hubClassBtn');
  if (hb) { hb.classList.add('hidden'); hb.style.display = 'none'; updateMarketCoinUI(); }
}
// 大廳分頁
function renderLobbyClassPane() {
  const pane = document.querySelector('.lobbyPane[data-pane="class"]');
  if (!pane) return;
  const locked = classLockedNow();
  pane.innerHTML = '<div class="techGroupTitle">🎭 職業選擇</div><p class="clsHint">' + (locked ? '🔒 已進入關卡，本場職業分工已鎖定，回到主城後才能更換。' : '選擇你的職業：出征進入關卡後，本場的職業分工就會鎖定。快捷鍵 <kbd>1</kbd> 使用職業武器，<kbd>2</kbd> 拿 🔨 升級錘敲防禦塔直接升級。') + '</p>'
    + '<div class="clsGrid">' + classCardsHtml('pick') + '</div>';
  for (const el of pane.querySelectorAll('[data-clsprev]')) el.appendChild(classPreviewCanvas(el.dataset.clsprev));
}
// 3D 武器即時預覽（把武器模型投影成小圖）
let previewRenderer = null;
const previewCache = {};
function classPreviewCanvas(cls) {
  const c = document.createElement('canvas');
  c.width = 180; c.height = 120; c.className = 'clsPrevCanvas';
  try {
    const pk = cls + '|' + mySkinOf(cls);
    if (previewCache[pk]) { c.getContext('2d').drawImage(previewCache[pk], 0, 0); return c; }
    if (!previewRenderer) previewRenderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    previewRenderer.setSize(180, 120, false);
    const sc = new THREE.Scene();
    sc.add(new THREE.AmbientLight(0xffffff, 0.9));
    const dl = new THREE.DirectionalLight(0xffffff, 1.2); dl.position.set(2, 4, 3); sc.add(dl);
    const w = makeClassWeapon(cls, mySkinOf(cls));
    w.rotation.set(cls === 'shieldbearer' ? 0 : -0.25, cls === 'shieldbearer' ? 0 : 0.9, cls === 'shieldbearer' ? 0 : -0.9);
    sc.add(w);
    const cam = new THREE.PerspectiveCamera(38, 180 / 120, 0.1, 50);
    cam.position.set(cls === 'shieldbearer' ? 0 : 0.2, cls === 'shieldbearer' ? 0.05 : 0.6, cls === 'shieldbearer' ? 2.3 : 3.4);
    cam.lookAt(0, 0, cls === 'shieldbearer' ? 0.2 : 0.55);
    previewRenderer.render(sc, cam);
    c.getContext('2d').drawImage(previewRenderer.domElement, 0, 0);
    // 20261229l 效能：預覽畫完就把暫時場景的幾何／材質釋放，否則每次重建都會在預覽 renderer 留下 VAO 與 attribute（記憶體持續成長）
    disposeObject3D(sc);
    const cp = document.createElement('canvas'); cp.width = 180; cp.height = 120; cp.getContext('2d').drawImage(c, 0, 0);
    previewCache[pk] = cp;
  } catch (e) { /* 預覽失敗不影響功能 */ }
  return c;
}

// ---------------- network ----------------
let ws = null;
function send(obj) { if (ws && ws.readyState === 1) ws.send(JSON.stringify(obj)); }

let pingTimer = null, pingSmooth = null;
function updatePingBadge(ms) {
  const el = $('pingBadge'); if (!el) return;
  pingSmooth = pingSmooth === null ? ms : pingSmooth * 0.5 + ms * 0.5;
  const v = Math.round(pingSmooth);
  el.textContent = 'Ping ' + v + 'ms';
  el.className = v < 80 ? 'pingGood' : v <= 180 ? 'pingMid' : 'pingBad';
}
function startPingLoop() {
  if (pingTimer) clearInterval(pingTimer);
  pingTimer = setInterval(() => { if (ws && ws.readyState === 1 && me.id) send({ type: 'ping', t: performance.now() }); }, 2000);
}
let kickedOut = false;
let joinedName = '', hasJoined = false, reconnectTimer = null, reconnecting = false;
function setConnToast(text) {
  let t = document.getElementById('connToast');
  if (!t) { t = document.createElement('div'); t.id = 'connToast'; t.className = 'hidden'; document.body.appendChild(t); }
  if (text) { t.textContent = text; t.classList.remove('hidden'); } else t.classList.add('hidden');
}
function scheduleReconnect() {
  if (reconnectTimer || !hasJoined) return;
  setConnToast('連線中斷，自動重連中…');
  reconnectTimer = setTimeout(() => { reconnectTimer = null; reconnecting = true; connect(joinedName); }, 1500);
}
let authToken = null, accountInfo = null;
// 🔁 訪客重連 token：存 sessionStorage，自動重連（或重新整理）時帶回伺服器以接回本局進度
let reconnectToken = (() => { try { return sessionStorage.getItem('voxel_reconnect') || ''; } catch { return ''; } })();
function getReconnectToken() { return reconnectToken || undefined; }
function setReconnectToken(t) {
  if (typeof t !== 'string' || !t) return;
  reconnectToken = t;
  try { sessionStorage.setItem('voxel_reconnect', t); } catch {}
}
function connect(name) {
  ensureGameAudio(true);
  const proto = location.protocol === 'https:' ? 'wss://' : 'ws://';
  ws = new WebSocket(proto + location.host);
  const sock = ws;
  joinedName = name;
  const _urlRoomCode = (new URLSearchParams(location.search).get('room') || '').trim().toUpperCase().slice(0, 8);
  ws.onopen = () => { send({ type: 'join', name, token: authToken || undefined, reconnectToken: getReconnectToken(), loadout: normalizeLoadout(meta.towerLoadout, hub.cleared), roomCode: _urlRoomCode || undefined }); send({ type: 'ping', t: performance.now() }); };
  ws.onerror = () => { $('joinErr').textContent = '連線失敗，請確認伺服器已啟動'; };
  ws.onclose = () => {
    if (sock !== ws) return;
    if (pingTimer) { clearInterval(pingTimer); pingTimer = null; }
    const pb = $('pingBadge'); if (pb) { pb.textContent = 'Ping --'; pb.className = ''; }
    if (kickedOut) { setConnToast('這個帳號在其他地方登入了，請重新整理頁面'); return; }
    if (hasJoined) { scheduleReconnect(); return; } // 已進場：不踢回登入畫面，背景自動重連
    if (reconnecting) { scheduleReconnect(); return; }
    $('joinErr').textContent = '連線已中斷'; $('joinBtn').disabled = false;
  };
  ws.onmessage = (ev) => {
    let m; try { m = JSON.parse(ev.data); } catch { return; }
    handle(m);
  };
}

function syncTiles(m, animate) {
  if (m.monsterTiles) {
    const nm = new Set(m.monsterTiles);
    for (const k of [...tileMeshes.keys()]) if (monsterTiles.has(k) && !nm.has(k)) tileMeshes.delete(k);
    monsterTiles = nm;
    markTilesDirty();
  }
  if (Array.isArray(m.highlandTiles) || Array.isArray(m.canyonWalls)) {
    highlandTiles = new Set(m.highlandTiles || []);
    canyonWalls = new Set(m.canyonWalls || []);
    rebuildCanyonMeshes();
  }
  if (Array.isArray(m.freePathTiles)) {
    freePathTiles = new Set(m.freePathTiles);
    for (const k of [...freePathHidden]) if (!freePathTiles.has(k)) freePathHidden.delete(k);
  }
  if (Array.isArray(m.freePathOrder)) freePathOrder = [...m.freePathOrder];
  if (m.playerTiles) {
    const next = new Set(m.playerTiles);
    for (const k of next) if (!playerTiles.has(k)) { const [gx, gz] = k.split(',').map(Number); addExpansionTile(gx, gz, animate); }
    for (const k of pendingTiles.keys()) next.add(k);
    for (const k of [...playerTiles]) if (!next.has(k)) tileMeshes.delete(k);
    playerTiles = next;
    for (const [k, rec] of tileMeshes) {
      if (playerTiles.has(k)) {
        const want = freePathTiles.has(k) ? 'freepath' : (rec.kind === 'freepath' ? 'expansion' : rec.kind);
        if (rec.kind !== want) rec.kind = want;
      }
    }
    markTilesDirty();
  }
  buildInitialTiles();
}

function applyGame(m) {
  b7TrackEndless(m);
  const _prevUnlockedIslands = Math.max(1, gs.unlockedIslands || 1);
  if (m.unlockedIslands !== undefined && m.unlockedIslands !== gs.unlockedIslands) { gs.unlockedIslands = m.unlockedIslands; _pathDirty = true; }
  if (m.awaitingIslandLink !== undefined) gs.awaitingIslandLink = !!m.awaitingIslandLink;
  if (m.nextWaveBlockedByIsland !== undefined) gs.nextWaveBlockedByIsland = !!m.nextWaveBlockedByIsland;
  if (m.allIslandsConnected !== undefined) gs.allIslandsConnected = !!m.allIslandsConnected;
  if (Array.isArray(m.islands)) gs.islands = m.islands;
  if (m.comboStats && typeof m.comboStats === 'object') gs.comboStats = m.comboStats;
  if (Array.isArray(m.islandLayout)) applyMonsterIslandLayout(m.islandLayout);
  if (m.activeIslandLayout !== undefined) { activeIslandLayout = m.activeIslandLayout; buildIslandLayoutProps(activeIslandLayout); }
  if (Array.isArray(m.spawnerKinds)) applySpawnerKinds(m.spawnerKinds);
  if (m.monsterTiles || m.playerTiles || m.freePathTiles || m.highlandTiles || m.canyonWalls) syncTiles(m, false);
  applyMazeStoneState(m);
  if (m.unlockedIslands !== undefined || Array.isArray(m.islands)) syncMonsterIslands(gs.unlockedIslands, gs.islands);
  if (m.unlockedIslands !== undefined) checkIslandSpawnAnims(_prevUnlockedIslands);
  if ((m.previewPaths && typeof m.previewPaths === 'object') || (m.paths && typeof m.paths === 'object')) setIslandPathsFromMsg(m);
  else if (m.path !== undefined) setMobPath(m.path);
  if (m.coreHp !== undefined) { gs.coreHp = m.coreHp; gs.maxCoreHp = m.maxCoreHp; }
  if (m.floorQuota !== undefined) { gs.floorQuota = m.floorQuota; if (m.floorQuotaMax !== undefined) gs.floorQuotaMax = m.floorQuotaMax; updateFloorQuotaHud(); }
  if (m.crystalState !== undefined) gs.crystalState = m.crystalState;
  if (m.hostId !== undefined) gs.hostId = m.hostId;
  if (m.activePlayers !== undefined) gs.activePlayers = m.activePlayers;
  if (m.maxTowers !== undefined) gs.maxTowers = m.maxTowers;
  if (Array.isArray(m.players)) { const selfCap = m.players.find((q) => q && q.id === me.id); if (selfCap && selfCap.personalTowerCap !== undefined) gs.personalTowerCap = selfCap.personalTowerCap; }
  if (m.maxTowers !== undefined || Array.isArray(m.players)) updateTowerCap();
  if (m.offlineDismantleSec !== undefined) gs.offlineDismantleSec = m.offlineDismantleSec;
  if (Array.isArray(m.offlineOwners)) { gs.offlineOwners = m.offlineOwners; gs.offlineSeenAt = performance.now(); gs.offlineServerNow = m.serverNow || Date.now(); }
  if (m.phase !== undefined) applyPhase(m);
  if (m.map) applyMapState(m);
  if (m.difficulty !== undefined) gs.difficulty = m.difficulty;
  if (m.crop) applyCropInfo(m.crop);
  if (m.remainingMobs !== undefined) gs.remainingMobs = m.remainingMobs;
  if (m.totalMobs !== undefined) gs.totalMobs = m.totalMobs;
  if (m.endlessWave !== undefined) gs.endlessWave = m.endlessWave;
  if (m.spawnerWarning !== undefined) gs.spawnerWarning = m.spawnerWarning;
  if (m.spawnerWarning !== undefined || Array.isArray(m.islands)) updateSpawnerLaneVisuals();
  if (m.spawningWaves !== undefined) gs.spawningWaves = m.spawningWaves;
  updateDmgBoard(m);
  if (m.nextWaveIn !== undefined) { gs.nextWaveIn = m.nextWaveIn; gs.nextWaveSeen = performance.now(); }
  if (m.nextWavePaused !== undefined) gs.nextWavePaused = !!m.nextWavePaused;
  if (m.seedStartLeftMs !== undefined) applySeedStart(m);
  if (m.autoNextWave !== undefined) applyAutoNextFromServer(!!m.autoNextWave);
  if (m.earlyWaveReady !== undefined) { gs.earlyWaveReady = !!m.earlyWaveReady; gs.earlyWaveBonus = m.earlyWaveBonus || 0; gs.earlyWaveMode = m.earlyWaveMode || null; gs.earlyWaveNext = m.earlyWaveNext || 0; }
  if (m.towers) syncTowers(m.towers);
  const self = m.players && m.players.find((p) => p.id === me.id);
  if (self && self.gold !== undefined) me.gold = self.gold;
  if (monsterCrystalGroup && gs.crystalState !== 'shattered' && !monsterCrystalGroup.visible) setMonsterCrystalVisible(true);
  if (hubActive()) for (const v of monsterCrystalViews.values()) v.root.visible = false;
  audio.setMode(gs.crystalState === 'active' && !gs.awaitingIslandLink ? 'battle' : 'peace');
  updateTopHud();
}
let _fqDeltaTimer = 0;
function updateFloorQuotaHud(delta = 0) {
  const row = $('floorQuotaRow');
  const val = $('floorQuotaText');
  const q = Math.max(0, Number(gs.floorQuota) || 0);
  if (row) row.classList.toggle('hidden', hubActive());
  if (val) {
    val.textContent = String(q);
    val.classList.toggle('empty', q === 0);
    val.classList.toggle('low', q > 0 && q <= 5);
  }
  const fBtn = $('buildBar') && $('buildBar').querySelector('[data-build="floor"]');
  const fb = fBtn && fBtn.querySelector('.slotStat');
  if (fb) fb.textContent = String(q);
  if (fBtn) fBtn.classList.toggle('poor', q < 1);
  if (delta) {
    const dEl = $('floorQuotaDelta');
    if (dEl) {
      dEl.textContent = (delta > 0 ? '+' : '') + delta;
      dEl.classList.toggle('neg', delta < 0);
      dEl.classList.remove('hidden');
      clearTimeout(_fqDeltaTimer);
      _fqDeltaTimer = setTimeout(() => dEl.classList.add('hidden'), 1800);
    }
  }
}
function updateTopHud() {
  updateFloorQuotaHud();
  $('coreText').textContent = gs.coreHp + '/' + gs.maxCoreHp;
  $('coreFill').style.width = (gs.coreHp / gs.maxCoreHp * 100) + '%';
  const dl = gs.difficulty && DIFFICULTIES[gs.difficulty] ? DIFFICULTIES[gs.difficulty].label : '';
  const badge = $('crystalText');
  let info = '';
  const stHud = (() => {
    const byStage = hub.stage && STAGES[hub.stage];
    if (byStage && (!currentBiome || currentBiome === 'hub' || byStage.biome === currentBiome)) return byStage;
    if (currentBiome && STAGES[currentBiome]) return STAGES[currentBiome];
    return byStage || null;
  })();
  if (hubActive()) { badge.textContent = hub.phase === 'launching' ? '🚀 出征倒數中' : '🏝️ 主城安全島'; info = '面向 🔨 鐵匠鋪、🛒 商店、📘 戰術台、⚖️ 玩家市場 或中央 💎 核心按 [E]'; }
  else if (gs.crystalState === 'dormant') { badge.textContent = (stHud ? stHud.icon + ' ' + stHud.short + ' · ' : '') + '怪物水晶：沉睡中'; info = '路徑尚未連通：按 [B] 用 [4] 鋪地板連到怪物水晶'; }
  else if (gs.crystalState === 'ready') { badge.textContent = (stHud && stHud.id !== 'endless' ? stHud.icon + ' ' + stHud.short + ' · ' : '') + '怪物水晶：已連通'; info = '已鋪好預設路徑 · 中央沃土按 [E] 種難度種子，種下後 3 秒自動開戰'; }
  else if (gs.crystalState === 'active' && gs.difficulty === 'endless') {
    const sideTag = gs.unlockedIslands > 1 ? ' · ' + gs.unlockedIslands + '邊出怪' : '';
    badge.textContent = (stHud && stHud.id !== 'endless' ? stHud.icon + ' ' + stHud.short : '無盡模式') + ' · 第 ' + gs.endlessWave + ' 波' + (stHud && stHud.waves ? ' / ' + stHud.waves : '') + sideTag;
    const left = gs.nextWaveIn ? Math.max(0, gs.nextWaveIn - (performance.now() - (gs.nextWaveSeen || performance.now())) / 1000) : 0;
    if (gs.awaitingIslandLink) {
      const newest = MONSTER_ISLANDS[(gs.unlockedIslands || 2) - 1] || MONSTER_ISLANDS[1];
      info = gs.allIslandsConnected
        ? newest.label + '怪物島已連通！按下「繼續挑戰」開始第 ' + (gs.endlessWave + 1) + ' 波'
        : '⚠️ 新怪物島出現在' + newest.label + '！請鋪地板連接後繼續';
    } else {
      info = gs.nextWaveIn ? (gs.nextWavePaused ? '第 ' + gs.endlessWave + ' 波完成！波間休整中 · 按 [N] 開始第 ' + (gs.endlessWave + 1) + ' 波' : '第 ' + gs.endlessWave + ' 波完成！' + Math.ceil(left) + ' 秒後第 ' + (gs.endlessWave + 1) + ' 波') : '剩餘怪物：' + gs.remainingMobs + ' / ' + gs.totalMobs;
      if (!gs.nextWaveIn && gs.spawningWaves && gs.spawningWaves.length > 1) info += '（第 ' + gs.spawningWaves.join('、') + ' 波同時出怪中）';
    }
  }
  else if (gs.crystalState === 'active') { badge.textContent = '挑戰中（' + dl + '）'; info = '剩餘怪物：' + gs.remainingMobs + ' / ' + gs.totalMobs; }
  else { badge.textContent = '挑戰成功（' + dl + '）'; info = '怪物水晶已碎裂'; }
  badge.className = 'waveBadge ' + gs.crystalState;
  // 20261228x UI 樣板：波次徽章精簡為「W 1/10」，完整文字移到懸停 Tooltip
  {
    const rawBadge = badge.textContent;
    let shortBadge = rawBadge;
    let mm;
    if ((mm = rawBadge.match(/第\s*(\d+)\s*波\s*\/\s*(\d+)/))) shortBadge = 'W ' + mm[1] + '/' + mm[2];
    else if ((mm = rawBadge.match(/第\s*(\d+)\s*波/))) shortBadge = 'W ' + mm[1];
    else if (/沉睡中/.test(rawBadge)) shortBadge = '💤 未連通';
    else if (/已連通/.test(rawBadge)) shortBadge = '✅ 已連通';
    else if (/挑戰中/.test(rawBadge)) shortBadge = '⚔️ 挑戰中';
    else if (/挑戰成功/.test(rawBadge)) shortBadge = '🏆 成功';
    else if (/主城安全島/.test(rawBadge)) shortBadge = '🏝️ 主城';
    if (shortBadge !== rawBadge) {
      const tail = rawBadge.match(/ · (\S+) [^·]*(?:怪物塔|混戰)[^·]*$/);
      badge.textContent = shortBadge + (tail ? ' · ' + tail[1] : '');
      badge.dataset.uiTip = rawBadge;
    }
    else delete badge.dataset.uiTip;
  }
  if (!hubActive() && badge.textContent && spawnerHudText()) {
    // 20261228x UI 樣板：出怪塔種類只留圖示，名稱收進懸停 Tooltip
    const spTxt = spawnerHudText();
    const spIcons = (spTxt.match(/ · (\S+)/) || [])[1] || '';
    badge.dataset.uiTip = (badge.dataset.uiTip || badge.textContent) + spTxt;
    if (spIcons) badge.textContent += ' · ' + spIcons;
  }
  updateSpawnerHud();
  $('crystalInfo').textContent = info;
  // 保持狀態面板位於畫面上方中央，避免在主城時疊在角色與底部互動提示上
  const tcPanel = badge.closest('.top-center');
  if (tcPanel) tcPanel.classList.remove('hubDock');
  $('goldText').textContent = me.gold; syncMerchantShopGold();
  const banner = $('diffBanner');
  const startBtn = $('startEndlessBtn');
  updateAutoNextToggle();
  if (canPickDifficulty() && hub.phase === 'combat' && !gs.over) {
    banner.classList.remove('hidden');
    // 20261223t：開戰按鈕與提示整併進上方中央膠囊
    const stBtn = hub.stage && STAGES[hub.stage] ? STAGES[hub.stage] : null;
    const stShort = stBtn && stBtn.id !== 'endless' ? stBtn.short : '無盡';
    if (startBtn) startBtn.classList.add('hidden');
    if (tcPanel) tcPanel.classList.add('preBattle');
    if (!cropState.seedId) $('crystalInfo').textContent = '🌱 中央沃土按 [E] 種難度種子 · 種下後 3 秒自動開戰 · [B] 蓋塔';
    else {
      const seedNm = cropState.info && cropState.info.seedName ? ((cropState.info.seedIcon || '🌱') + ' ' + cropState.info.seedName) : (stShort || '已種下種子');
      const sl = seedStartLeftSec();
      if (sl > 0) $('crystalInfo').textContent = seedNm + ' · ' + Math.ceil(sl) + 's 後開戰 · 按 [G] 立刻開戰';
      else if (gs.seedStartPending) $('crystalInfo').textContent = seedNm + ' · 路徑連通後 3 秒自動開戰';
      else $('crystalInfo').textContent = seedNm + ' · 準備開戰…';
    }
  } else {
    banner.classList.add('hidden');
    if (startBtn) startBtn.classList.add('hidden');
    if (tcPanel) tcPanel.classList.remove('preBattle');
  }
  const ib = $('islandBanner');
  if (ib) {
    if (gs.awaitingIslandLink && !gs.over && gs.crystalState === 'active') {
      ib.classList.remove('hidden');
      const newest = MONSTER_ISLANDS[(gs.unlockedIslands || 2) - 1] || MONSTER_ISLANDS[1];
      const nextW = (gs.endlessWave || 30) + 1;
      const btn = $('continueIslandBtn');
      if (gs.allIslandsConnected) {
        ib.classList.add('ready');
        $('islandBannerTitle').textContent = '✅ ' + newest.label + '怪物島已連通！準備迎接 ' + gs.unlockedIslands + ' 邊同時進攻';
        $('islandBannerSub').textContent = '點下方按鈕或按 [G] 開始第 ' + nextW + ' 波';
        btn.disabled = false;
        btn.textContent = '▶ 繼續挑戰（第 ' + nextW + ' 波）';
      } else {
        ib.classList.remove('ready');
        $('islandBannerTitle').textContent = '⚠️ 新怪物島出現在' + newest.label + '！（共 ' + gs.unlockedIslands + ' 邊）';
        $('islandBannerSub').textContent = '請鋪地板連接' + newest.label + '怪物島，連通後即可按下「繼續挑戰」';
        btn.disabled = true;
        btn.textContent = '⏳ 請先鋪地板連接' + newest.label + '怪物島';
      }
    } else {
      ib.classList.add('hidden');
    }
  }
  refreshEarlyWaveBtn();
  fitTopCenterHud();
}

// 20261223t：上方中央膠囊若太寬會碰到右上狀態面板（例如無盡 2 邊混戰的長徽章），自動往左平移避開兩側面板
// 20261229k 效能：上方中央 HUD 的避讓計算每次都要讀版面（強制 reflow），而 state 每秒來 ~15 次、每次呼叫兩遍。
// 會影響結果的只有三塊面板的內容／顯示狀態與視窗大小，所以內容沒變就沿用上次結果，不再重讀版面。
let _fitHudSig = '';
function fitTopCenterHud() {
  const tc = document.querySelector('.top-center');
  if (!tc || tc.classList.contains('hubDock')) return;
  const fitRight = document.querySelector('.top-right');
  const fitLeft = document.querySelector('.top-left');
  const sig = window.innerWidth + 'x' + window.innerHeight + '|' + tc.className + '|' + tc.innerHTML
    + '|' + (fitRight ? fitRight.className + '|' + fitRight.innerHTML + '|' + (fitRight.hidden ? 1 : 0) : '')
    + '|' + (fitLeft ? fitLeft.className + '|' + fitLeft.innerHTML + '|' + (fitLeft.hidden ? 1 : 0) : '');
  if (sig === _fitHudSig) return;
  _fitHudSig = sig;
  tc.style.transform = 'translateX(-50%)';
  // 不讀版面就能判斷是否被祖先 hidden 藏起來（例如主城大廳）：藏起來時直接跳過，顯示狀態已包含在簽章裡
  let tcHidden = false;
  for (let el = tc; el && el !== document.body; el = el.parentElement) { if (el.classList.contains('hidden') || el.hidden) { tcHidden = true; break; } }
  if (!tcHidden && document.body.classList.contains('uiProtoHub')) tcHidden = true; // 主城時 ui-pixel.css 以 display:none 隱藏上方中央面板
  if (tcHidden) { _fitHudSig = ''; return; }
  if (!tc.getClientRects().length) { _fitHudSig = ''; return; }
  const r = tc.getBoundingClientRect();
  const vis = (el) => el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const right = document.querySelector('.top-right');
  const left = document.querySelector('.top-left');
  let dx = 0;
  if (vis(right)) { const rr = right.getBoundingClientRect(); if (r.bottom > rr.top && r.top < rr.bottom && r.right > rr.left - 10) dx = (rr.left - 10) - r.right; }
  if (vis(left)) { const lr = left.getBoundingClientRect(); if (r.bottom > lr.top && r.top < lr.bottom && r.left + dx < lr.right + 10) dx = (lr.right + 10) - r.left; }
  if (Math.round(dx)) tc.style.transform = 'translateX(calc(-50% + ' + Math.round(dx) + 'px))';
}
window.addEventListener('resize', () => fitTopCenterHud());
if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { _fitHudSig = ''; fitTopCenterHud(); }).catch(() => {});

let coinView = null;
function getCoinView() {
  if (!coinView) coinView = createCoinView({
    scene, camera, me: () => me,
    playerPos: (id) => id === me.id ? me.pos : (remotes.get(id)?.avatar.group.position || null),
    vfx: () => settings.vfxLevel || 'full',
    hidden: () => hubActive(),
    sound: (name) => audio.playSfx(name),
    setGold: (gold) => { me.gold = gold; updateHud(); },
  });
  return coinView;
}
function handle(m) {
  if (getCoinView().message(m)) return;
  if (handleCropMessages(m)) return;
  switch (m.type) {
    case 'pong': updatePingBadge(Math.max(0, performance.now() - Number(m.t || 0))); break;
    case 'rooms_list': renderPublicRoomsList(m.rooms || []); break;
    case 'room_info': if (m.room) updateCurrentRoomUI(m.room); break;
    case 'room_joined':
      if (m.room) updateCurrentRoomUI(m.room);
      if (m.notice) { showMsg(m.notice); showRoomNotice(m.notice, false); }
      closeRoomPwModal();
      break;
    case 'room_error':
      if (m.error) { showMsg(m.error); showRoomNotice(m.error, true); }
      break;
    case 'room_kicked':
      showMsg(m.reason || '你已被房主移出房間');
      showRoomNotice(m.reason || '你已被房主移出房間', true);
      break;
    case 'room_password_required':
      openRoomPwModal(m.code, m.name, m.error || '');
      break;
    case 'position_correct':
      if (Number.isFinite(m.x) && Number.isFinite(m.z)) { me.x = m.x; me.z = m.z; if (Number.isFinite(m.y)) me.y = m.y; }
      break;
    case 'error_notice':
      if (m.message) showMsg(m.message);
      break;
    case 'tower_stats': myTowerStats = m.stats || {}; _lastTowerDmgHtml = ''; if (dmgMode === 'towers') renderTowerDmgList(); break;
    case 'welcome': {
      islandSpawnBaselining = true;
      hasJoined = true; updateMailBadges();
      if (reconnecting || m.roomSwitch) {
        if (reconnecting) { reconnecting = false; setConnToast(null); showMsg('已重新連線！'); }
        if (avatar) { scene.remove(avatar.group); disposeObject3D(avatar.group); avatar = null; }
        for (const r of remotes.values()) { scene.remove(r.avatar.group); disposeObject3D(r.avatar.group); }
        remotes.clear();
        for (const mv of mobViews.values()) { scene.remove(mv.group); disposeObject3D(mv.group); }
        mobViews.clear(); bossState.clear();
        clearAllMinerBeams();
        for (const tv of towerViews.values()) { scene.remove(tv.group); disposeObject3D(tv.group); }
        towerViews.clear(); updateBossHud();
      }
      if (m.room) updateCurrentRoomUI(m.room);
      me.id = m.id; seed = m.seed;
      if (m.reconnectToken) setReconnectToken(m.reconnectToken);
      pendingTiles.clear(); startPingLoop();
      playerTiles = new Set(m.playerTiles || []); monsterTiles = new Set(m.monsterTiles || []);
      if (!playerTiles.size) { const t = createInitialTiles(); playerTiles = t.playerTiles; monsterTiles = t.monsterTiles; }
      buildSea(); buildInitialTiles(); buildLandmarks(); buildFlowers(currentBiome); buildBiomeLandmarks(currentBiome);
      blockCells = new Set(['0,0', CRYSTAL_POS.x + ',' + CRYSTAL_POS.z]);
      const self = m.players.find((p) => p.id === m.id);
      me.name = self.name;
      me.pos.set(self.x, self.y, self.z);
      me.spawn.copy(me.pos);
      avatar = makePlayer(self.name, self.id, true);
      me.playerClass = validClass(self.playerClass);
      if (self.equippedSkins) { myEquippedSkins = { ...self.equippedSkins }; applyAvatarWeaponSkins(avatar, myEquippedSkins); }
      if (self.classLevels) me.classLevels = { ...me.classLevels, ...self.classLevels };
      if (self.classTech) me.classTech = normalizeClassTech(self.classTech);
      if (self.equippedWeapon) { me.equippedWeapon = self.equippedWeapon; setAvatarEquippedWeapon(avatar, self.equippedWeapon); }
      setAvatarClass(avatar, me.playerClass);
      setWeaponVisible(avatar, self.weapon === 'hammer' ? 'hammer' : 'class');
      {
        let saved = null; try { saved = localStorage.getItem('voxel_class'); } catch {}
        if (!m.account && saved && CLASS_IDS.includes(saved) && saved !== me.playerClass && (m.phase || 'hub') === 'hub') send({ type: 'select_class', cls: saved });
      }
      renderClassUI();
      applyInventory(m);
      accountInfo = m.account || null;
      if (m.playerLevel) setPlayerLevelHud(m.playerLevel);
      if (m.towerMeta) { meta.towerMeta = normalizeClientTowerMeta(m.towerMeta); updateTowerTechTabBadge(); }
      applyMeta({ towerGearBag: m.towerGearBag, towerGearEquipped: m.towerGearEquipped, towerBranchStats: m.towerBranchStats, towerBranchUnlocked: m.towerBranchUnlocked, towerBranchLoadout: m.towerBranchLoadout, clearedStages: m.clearedStages, supplyBuffs: m.supplyBuffs });
      applyMeta({ diamonds: m.diamonds, redDiamonds: m.redDiamonds, marketCoins: m.marketCoins, pendingMarketEarnings: m.pendingMarketEarnings, techTree: m.techTree, skin: m.skin, ownedSkins: m.ownedSkins, appearance: m.appearance, towerLoadout: m.towerLoadout, activeLoadout: m.activeLoadout, maxHp: m.maxHp, moveSpeedMult: m.moveSpeedMult });
      if (m.soldiers) syncSoldiers(m.soldiers);
      if (m.jets !== undefined) syncJets(m.jets);
      if (m.dropPods !== undefined) syncDropPods(m.dropPods);
      if (m.weaponSummons !== undefined) syncWeaponSummons(m.weaponSummons);
      if (m.weaponBoomerangs !== undefined) syncWeaponBoomerangs(m.weaponBoomerangs);
      if (m.weaponFireZones !== undefined) syncWeaponFireZones(m.weaponFireZones);
      if (m.weaponSummons !== undefined) syncWeaponSummons(m.weaponSummons);
      if (m.weaponBoomerangs !== undefined) syncWeaponBoomerangs(m.weaponBoomerangs);
      if (m.weaponFireZones !== undefined) syncWeaponFireZones(m.weaponFireZones);
      if (self) buildPlayerMesh(avatar, self.skin || meta.skin, self.appearance || meta.appearance);
      audio.preloadBossBgm();
      syncBossMusic(false);
      updateRecordHud();
      if (m.lootDrops) syncLoot(m.lootDrops);
      for (const p of m.players) if (p.id !== m.id) upsertRemote(p);
      for (const mb of m.mobs) upsertMob(mb);
      applyGame(m);
      islandSpawnBaselining = false;
      if (m.crystalState === 'shattered') setMonsterCrystalVisible(false);
      if (accountInfo && !reconnecting) showMsg('歡迎，' + accountInfo.username + '！最高波數 ' + accountInfo.bestWave + ' · 最高傷害 ' + Number(accountInfo.bestDamage).toLocaleString(), 2800, true);
      // 預設面向東方，看向怪物水晶
      camYaw = -Math.PI / 2;
      if (params.has('camYaw')) camYaw = Number(params.get('camYaw'));
      if (params.has('camPitch')) camPitch = Number(params.get('camPitch'));
      if (params.has('px') && params.has('pz')) { me.pos.set(Number(params.get('px')), Math.max(heightAt(Number(params.get('px')), Number(params.get('pz'))), 0.2), Number(params.get('pz'))); }
      joinEl.classList.add('hidden'); hudEl.classList.remove('hidden');
      updateHud(); updateBuildBar();
      break;
    }
    case 'state': {
      merchantApplyState(m.merchant || null);
      { const mp = (m.players || []).find((q) => q.id === me.id); if (mp) { myTrialFlight = typeof mp.trialFlight === 'number' ? mp.trialFlight : 0; if (mounted && !mp.mounted && myTrialFlight <= 0 && !(normalizeOwnedMounts(meta.ownedMounts).length > 0 && meta.equippedMount)) { mounted = false; showToast('🦅 試飛時間結束，已降落', 3); } } }
      if (m.towerFx) applyTowerFx(m.towerFx);
      if (m.towerAim) for (const [aid, ay, ap] of m.towerAim) { const atv = towerViews.get(aid); if (atv) { atv.yaw = ay; atv.pitch = ap; atv.aimSynced = true; } }
      {
        const live = new Set();
        for (const mm of m.mobs) if (mm.boss) { live.add(mm.id); bossState.set(mm.id, mm); }
        for (const id of [...bossState.keys()]) if (!live.has(id)) bossState.delete(id);
        updateBossHud();
      }
      const seen = new Set();
      for (const p of m.players) {
        seen.add(p.id);
        if (p.id === me.id) { me.kills = p.kills; continue; }
        upsertRemote(p);
        if (p.id === me.id) {
          if (p.maxHp) me.maxHp = p.maxHp;
          if (p.moveSpeedMult) me.speedMult = p.moveSpeedMult;
          if (p.diamonds !== undefined && p.diamonds !== meta.diamonds) { meta.diamonds = p.diamonds; updateDiamondUI(); }
          setFrostChill(!!p.chilled);
          if (avatar && (p.skin || p.appearance)) buildPlayerMesh(avatar, p.skin || meta.skin, p.appearance || meta.appearance);
          if (p.hp !== undefined && me.dead <= 0) me.hp = p.hp;
        }
        const rr = remotes.get(p.id);
        if (rr && (p.skin || p.appearance)) buildPlayerMesh(rr.avatar, p.skin || rr.avatar.skinId, p.appearance || rr.avatar.appearance);
        if (rr) { if (p.playerClass) setAvatarClass(rr.avatar, p.playerClass); setWeaponVisible(rr.avatar, p.weapon); rr.weapon = rr.avatar.weapon; }
      }
      if (m.lootDrops) syncLoot(m.lootDrops);
      if (m.lootMotion) applyLootMotion(m.lootMotion);
      for (const [id, r] of remotes) if (!seen.has(id)) { scene.remove(r.avatar.group); disposeObject3D(r.avatar.group); remotes.delete(id); }
      const seenM = new Set();
      for (const mb of m.mobs) { seenM.add(mb.id); upsertMob(mb); }
      for (const [id, mv] of mobViews) if (!seenM.has(id)) { scene.remove(mv.group); disposeObject3D(mv.group); mobViews.delete(id); }
      if (m.soldiers) syncSoldiers(m.soldiers);
      if (m.jets !== undefined) syncJets(m.jets);
      if (m.dropPods !== undefined) syncDropPods(m.dropPods);
      applyGame(m);
      syncBossMusic(false);
      $('onlineText').textContent = m.players.length;
      $('killsText').textContent = me.kills;
      break;
    }
    case 'player_join': upsertRemote(m.player); showMsg(m.player.name + ' 加入了世界'); break;
    case 'player_leave': {
      const r = remotes.get(m.id);
      if (r) { scene.remove(r.avatar.group); remotes.delete(m.id); }
      break;
    }
    case 'tile_placed': {
      const tk = tkey(m.gx, m.gz);
      const mine = m.by === me.id && pendingTiles.has(tk);
      pendingTiles.delete(tk);
      if (m.playerTiles) { for (const k of m.playerTiles) if (!playerTiles.has(k)) { const [gx, gz] = k.split(',').map(Number); addExpansionTile(gx, gz, true); } }
      addExpansionTile(m.gx, m.gz, true);
      if (m.floorQuota !== undefined) { gs.floorQuota = m.floorQuota; updateFloorQuotaHud(m.floorDelta || -1); }
      if (!mine) audio.playSfx('placeTile');
      if (m.by === me.id && !m.auto) showMsg('擴建地板（剩餘 ' + (gs.floorQuota ?? 0) + ' 塊）');
      break;
    }
    case 'stone_placed': {
      applyMazeStoneState(m);
      if (m.paths) setIslandPathsFromMsg(m);
      if (m.floorQuota !== undefined) { gs.floorQuota = m.floorQuota; updateFloorQuotaHud(m.floorDelta || -1); }
      { const c = tileToWorld(m.gx, m.gz); burst(c.x, FLOOR_Y + 0.6, c.z, 0x9aa1a8, 12, 3.2); }
      audio.playSfx('placeTile');
      if (m.by === me.id) showMsg('🧱 放置路障石頭（剩餘 ' + (gs.floorQuota ?? 0) + ' 塊地板建材）');
      break;
    }
    case 'stone_removed': {
      { const c = tileToWorld(m.gx, m.gz); burst(c.x, FLOOR_Y + 0.6, c.z, 0x8d949b, 12, 3.2); }
      applyMazeStoneState(m);
      if (m.paths) setIslandPathsFromMsg(m);
      if (m.floorQuota !== undefined) { gs.floorQuota = m.floorQuota; updateFloorQuotaHud(m.floorRefund || 1); }
      audio.playSfx('quotaGain');
      showMsg((m.by === me.id ? '拆除路障石頭' : '有人拆除了一顆路障石頭') + '（退還 +' + (m.floorRefund || 1) + ' 地板建材）');
      break;
    }
    case 'tile_rejected': clearPendingTiles(); audio.playSfx('buildReject'); showMsg(m.reason); break;
    case 'tile_removed': {
      if (m.path !== undefined) setMobPath(m.path);
      const rk = tkey(m.gx, m.gz);
      pendingTiles.delete(rk);
      playerTiles.delete(rk);
      if (tileMeshes.delete(rk)) markTilesDirty();
      if (Array.isArray(m.freePathTiles)) freePathTiles = new Set(m.freePathTiles);
      else freePathTiles.delete(rk);
      freePathHidden.delete(rk);
      applyGame(m);
      if (m.wasFreePath) {
        audio.playSfx('placeTile');
        showMsg(m.by === me.id ? '已拆除系統起始路（免費路徑不退建材）' : '有人拆除了一塊系統起始路（不退建材）');
      } else {
        if (m.floorRefund) updateFloorQuotaHud(m.floorRefund);
        audio.playSfx('quotaGain');
        showMsg(m.by === me.id ? ('拆除地板（退還 +' + (m.floorRefund || 1) + ' 地板建材）') : '有人拆除了一塊地板（退還 +1 建材）');
      }
      break;
    }
    case 'tile_remove_rejected': audio.playSfx('buildReject'); showMsg(m.reason); break;
    case 'path_updated':
      if (m.towers) syncTowers(m.towers);
      applyGame(m);
      break;
    case 'wave_cleared': {
      applyGame(m);
      audio.playSfx('victory');
      const minerTxt = m.minerTotalGold > 0 ? (' · ⛏️ 挖礦塔結算 +' + m.minerTotalGold + 'G') : '';
      if (m.newIsland) {
        showMsg('⚠️ 第 ' + m.wave + ' 波完成！' + minerTxt + ' · 新怪物島出現在' + m.newIsland.label + '，請鋪地板連上！');
      } else {
        showMsg('🎉 第 ' + m.wave + ' 波完成！' + minerTxt + (m.nextWaveIn ? ' · 準備時間 ' + m.nextWaveIn + ' 秒（按 [N] 可提早開下一波）' : ''));
      }
      break;
    }
    case 'wave_draft': {
      break; // 20261229m 三選一已移除
      openWaveDraftModal(m);
      break;
    }
    case 'wave_end_gold': {
      if (m.gold !== undefined) { me.gold = m.gold; updateGoldUI(); }
      if (m.floorQuota !== undefined) { gs.floorQuota = m.floorQuota; if (m.floorQuotaMax !== undefined) gs.floorQuotaMax = m.floorQuotaMax; updateFloorQuotaHud(0); }
      showToast('💰 第 ' + m.wave + ' 波獎勵 +' + m.amount + 'G' + (m.floor > 0 ? ' · 🧱 地板建材 +' + m.floor : ''), 3.6);
      break;
    }
    case 'merchant_shop': {
      if (merchantView.shopOpen) renderMerchantShop(m);
      break;
    }
    case 'merchant_bought': {
      if (m.gold !== undefined) { me.gold = m.gold; updateGoldUI(); }
      merchantShopMsg((m.icon || '🛒') + ' ' + (m.name || '') + '：' + (m.summary || '已購買'), false);
      showToast('🛒 購買 ' + (m.icon || '') + ' ' + (m.name || '') + '：' + (m.summary || ''), 3.2);
      break;
    }
    case 'merchant_rerolled': {
      if (m.gold !== undefined) { me.gold = m.gold; updateGoldUI(); }
      merchantShopMsg('🔄 已刷新商品（-' + m.cost + 'G）', false);
      break;
    }
    case 'merchant_rejected': {
      merchantShopMsg('⚠️ ' + (m.reason || '無法交易'));
      if (!merchantView.shopOpen) showMsg('🛒 ' + (m.reason || '無法交易'));
      break;
    }
    case 'merchant_restock': break;
    case 'merchant_free_tower_used': showToast('🗼 使用免費塔券！' + (m.left > 0 ? '（剩 ' + m.left + ' 張）' : ''), 2.6); break;
    case 'weapon_buff': break;
    case 'wave_draft_applied': {
      closeWaveDraftModal();
      if (m.gold !== undefined) { me.gold = m.gold; updateGoldUI(); }
      if (m.floorQuota !== undefined) { gs.floorQuota = m.floorQuota; if (m.floorQuotaMax !== undefined) gs.floorQuotaMax = m.floorQuotaMax; updateFloorQuotaHud(0); }
      if (m.maxTowers !== undefined) { gs.maxTowers = m.maxTowers; }
      if (m.personalTowerCap !== undefined) { gs.personalTowerCap = m.personalTowerCap; }
      updateTowerCap();
      if (m.coreHp !== undefined) { gs.coreHp = m.coreHp; if (m.maxCoreHp !== undefined) gs.maxCoreHp = m.maxCoreHp; }
      audio.playSfx('victory');
      showToast((m.auto ? '⏱️ 超時自動選擇：' : '🃏 已選取：') + (m.summary || (m.card && m.card.name) || '強化卡'), 4.2);
      break;
    }
    case 'miner_wave_summary': {
      if (m.totalGold > 0) {
        showToast('⛏️ 第 ' + m.wave + ' 波挖礦塔結算：共 +' + m.totalGold + 'G（' + m.towerCount + ' 座' + (m.boostedCount ? '，含 ' + m.boostedCount + ' 座金礦加碼' : '') + '）', 4.5);
      }
      break;
    }
    case 'island_unlocked': {
      applyGame(m);
      if (m.island) {
        burst(m.island.x, FLOOR_Y + 4, m.island.z, 0xff1744, 40, 10);
        showToast('🌋 ' + m.island.label + '出現新怪物島！', 4);
      }
      break;
    }
    case 'island_link_ready': {
      applyGame(m);
      audio.playSfx('victory');
      showMsg('✅ 新怪物島已連通！按下「繼續挑戰」開始多線出怪！');
      break;
    }
    case 'continue_rejected': showMsg(m.reason); break;
    case 'wave_started': {
      applyGame(m);
      audio.setMode('battle');
      showMsg('⚔ 無盡第 ' + m.wave + ' 波來襲！' + (gs.unlockedIslands > 1 ? '（' + gs.unlockedIslands + ' 邊同時出怪！）' : ''));
      for (const v of monsterCrystalViews.values()) burst(v.pos.x, v.pos.y + 3, v.pos.z, 0xff1744, 24, 6);
      break;
    }
    case 'crystal_ready': applyGame(m); showMsg('已連通怪物水晶！到中央沃土按 [E] 種下難度種子，種下後 3 秒自動開戰'); break;
    case 'seed_autostart': applyCropInfo(m); applyGame(m); break;
    case 'seed_autostart_cancel': applyCropInfo(m); applyGame(m); break;
    case 'auto_next_changed': applyGame(m); showMsg('⚡ ' + (m.byName || '玩家') + (m.autoNextWave ? ' 開啟了「自動下一波」：準備時間結束後自動開下一波' : ' 關閉了「自動下一波」：波間休整時按 [N] 開下一波')); break;
    case 'auto_next_state': applyGame(m); break;
    case 'challenge_started': audio.playSfx('seedGo'); audio.setMode('battle'); applyGame(m); showMsg('怪物水晶甦醒！' + (m.stageName || m.label) + '挑戰開始'); burst(CRYSTAL_POS.x, CRYSTAL_POS.y + 3, CRYSTAL_POS.z, 0xff1744, 30, 6); break;
    case 'next_wave_called':
      applyGame(m);
      audio.playSfx('earlyWave');
      showMsg('⏩ ' + (m.byName ? m.byName + ' ' : '') + '提前呼叫第 ' + m.wave + ' 波！全隊 +' + (m.bonus || 25) + 'G');
      burst(CRYSTAL_POS.x, CRYSTAL_POS.y + 3, CRYSTAL_POS.z, 0xff9800, 30, 6);
      break;
    case 'next_wave_rejected': showMsg(m.reason); audio.playSfx('buildReject'); break;
    case 'tail_rush': showMsg('🏃 殘留的 ' + (m.count || '') + ' 隻尾怪開始急行收尾！'); break;
    case 'challenge_rejected': showMsg(m.reason); break;
    case 'crystal_shattered': audio.setMode('peace'); audio.playSfx('victory'); applyGame(m); shatterMonsterCrystal(); showMsg('🎉 挑戰成功！全員獲得 ' + m.reward + 'G'); break;
    case 'crystal_reset': applyGame(m); setMonsterCrystalVisible(true); break;
    case 'shot': {
      if (m.id === me.id) {
        const ls = localShots.length ? localShots[0] : null;
        if (ls && performance.now() - ls.t <= 3000) { if (--ls.n <= 0) localShots.shift(); break; }
        if (ls) localShots.shift();
      }
      audio.playSfx(m.id === me.id ? me.gunType : 'rifle');
      const from = m.id === me.id ? muzzlePos() : m.origin;
      tracer(from, m.end);
      burst(from.x, from.y, from.z, 0xffd54f, 2, 1.5);
      const r = remotes.get(m.id);
      if (r) r.avatar.swing = 0.3;
      break;
    }
    case 'tick_fx': {
      if (m.shots) for (const s of m.shots) handleTowerShot(s);
      if (m.soldierHits) for (const sh of m.soldierHits) handleSoldierHit(sh);
      if (m.gearFx) for (const gx of m.gearFx) handleGearFx(gx);
      if (m.hits) for (const h of m.hits) handleHit(h);
      if (m.deaths) for (const d of m.deaths) handleMobDied(d);
      break;
    }
    case 'tower_shot': handleTowerShot(m); break;
    case 'soldier_hit': handleSoldierHit(m); break;
    case 'towers_sync': syncTowers(m.towers); break;
    case 'tower_placed': {
      audio.playSfx('placeTower');
      { const who = m.by === me.id ? avatar : (remotes.get(m.by) || {}).avatar; if (who) pulseOutfit(who, 1); }
      if (m.towers) syncTowers(m.towers);
      else syncTowers([...towerViews.entries()].map(([id, tv]) => ({ id, type: tv.type, ownerId: tv.ownerId, ownerName: tv.ownerName, paidCost: tv.paidCost, gears: tv.gears, x: tv.group.position.x, y: tv.group.position.y, z: tv.group.position.z, yaw: tv.yaw, level: tv.level })).concat([m.tower]));
      if (m.by === me.id) showMsg('蓋好' + TOWER_DEFS[m.tower.type].name + '！');
      break;
    }
    case 'tower_rejected': audio.playSfx('buildReject'); showMsg(m.reason); break;
    case 'tower_removed': {
      if (inspectTowerId === m.towerId) closeTowerInspector();
      syncTowers(m.towers);
      audio.playSfx('dismantleTower');
      burst(m.tower.x, m.tower.y + 0.8, m.tower.z, 0xff8a65, 12, 3);
      if (m.by === me.id) showMsg('拆掉' + TOWER_DEFS[m.tower.type].name + '，退還 ' + m.refund + 'G' + (m.refundHammers ? '，退還強化鎚 ×' + m.refundHammers : ''));
      else if (m.notice) showMsg('🗑️ ' + m.notice);
      else showMsg((m.name || '隊友') + ' 拆掉了一座' + TOWER_DEFS[m.tower.type].name);
      break;
    }
    case 'tower_remove_rejected': showMsg(m.reason); break;
    case 'loot_spawned': addLootView(m.drop); audio.playSfx('lootDrop'); break;
    case 'loot_expired': removeLootView(m.dropId); break;
    case 'loot_picked': {
      removeLootView(m.dropId);
      if (m.by === me.id && m.item) {
        if (m.item.kind === 'core_material') {
          showToast((m.item.icon || '💧') + ' 獲得核心素材 ' + (m.item.name || '核心材料') + ' ×' + (m.item.qty || 1), 2.5);
          break;
        }
        if (m.item.kind === 'tower_gear') {
          const r = GEAR_RARITIES[m.item.rarity] || GEAR_RARITIES.uncommon;
          const tpl = GEAR_TEMPLATES[m.item.templateId];
          const tags = computeGearStats(m.item).tags.slice(0, 2).join(' · ');
          audio.playSfx('lootPickup', { level: Math.min(5, r.rank + 1) });
          const txt = m.autoDismantled
            ? '⚙️ 裝備庫已滿，自動分解 ' + (tpl ? tpl.icon + ' ' : '') + m.item.name + ' → +' + m.autoDismantled + '💎'
            : '⚙️ 獲得防禦塔裝備 ' + (tpl ? tpl.icon + ' ' : '') + m.item.name + (tags ? '（' + tags + '）' : '');
          showToast(txt, Math.min(5, r.rank));
          burst(me.pos.x, me.pos.y + 1, me.pos.z, r.hex, 18, 4);
        } else {
          audio.playSfx('lootPickup', { level: m.item.level });
          showToast('獲得 ' + (m.item.kind === 'hammer' ? '🔨 ' : '') + m.item.name + '！', m.item.level);
          burst(me.pos.x, me.pos.y + 1, me.pos.z, itemHex(m.item), 12, 3);
        }
      }
      break;
    }
    case 'inventory_update': applyInventory(m); break;
    case 'player_equip': {
      if (m.id === me.id) {
        me.gunType = m.gunType; me.gunLevel = m.gunLevel; me.bladeLevel = m.bladeLevel;
        if (avatar) refreshWeaponModels(avatar, m.gunType, m.gunLevel, m.bladeLevel);
        if (m.item.slot === 'gun') { me.ammo = maxAmmo(); me.reloading = 0; if (me.weapon !== 'hammer') me.weapon = 'class'; }
        showMsg('已裝備 ' + m.item.name);
        updateHud();
      } else {
        const r = remotes.get(m.id);
        if (r) refreshWeaponModels(r.avatar, m.gunType, m.gunLevel, m.bladeLevel);
      }
      break;
    }
    case 'upgrade_rejected': showMsg(m.reason); if (m.quick || pendingQuickUpgrade) { pendingQuickUpgrade = false; showQuickUpgradeFloat('⬆️ ' + m.reason, true); audio.playSfx('buildReject'); } break;
    case 'equip_rejected': case 'sell_rejected': showMsg(m.reason); break;
    case 'class_state': applyClassState(m); break;
    case 'class_progress': applyClassProgress(m); break;
    case 'class_skin_rejected': case 'class_meta_tech_rejected': showMsg('⚠️ ' + m.reason); break;
    case 'class_meta_levelup': showMsg('🎉 ' + m.name + ' 職業提升到 Lv.' + m.level + '！獲得 ' + m.techPointsGained + ' 點職業科技點', 3500); break;
    case 'class_sortie': showMsg('🚩 出征！' + CLASS_DEFS[validClass(m.cls)].name + ' 出征次數 +1（累計 ' + m.uses + ' 次）', 3000); break;
    case 'player_weapon_skin': {
      if (m.id === me.id) { if (m.equippedSkins) { myEquippedSkins = { ...m.equippedSkins }; if (avatar) applyAvatarWeaponSkins(avatar, myEquippedSkins); } }
      else applyRemoteWeaponSkins(m.id, m.equippedSkins, m.playerClass, m.equippedWeaponSkin);
      break;
    }
    case 'hub_swing_fx': handleHubSwingFx(m); break;
    case 'player_class': {
      if (m.id === me.id) { me.playerClass = validClass(m.playerClass); if (avatar) setAvatarClass(avatar, me.playerClass); renderClassUI(); updateHud(); }
      else { const r = remotes.get(m.id); if (r) { setAvatarClass(r.avatar, m.playerClass); if (m.equippedWeaponSkin) applyRemoteWeaponSkins(m.id, null, m.playerClass, m.equippedWeaponSkin); } }
      break;
    }
    case 'class_rejected': showMsg('🔒 ' + m.reason); break;
    case 'class_cd': { if (m.cls) me.classCdEnd[m.cls] = performance.now() + (m.left || 0); break; }
    case 'class_upgrade_rejected': showMsg('⚙️ ' + m.reason); break;
    case 'class_skill_upgraded': {
      const d = classInfo(m.cls);
      showMsg('⚙️ ' + d.icon + ' ' + d.name + '技能升級到 Lv.' + m.level + '（-' + m.cost + 'G）');
      audio.playSfx('melee');
      break;
    }
    case 'class_tech_upgraded': {
      showMsg('⚙️ ' + (m.icon || '') + ' ' + (m.name || '科技') + ' 升級到 Lv.' + m.level + '（-' + m.cost + 'G）');
      audio.playSfx('melee');
      break;
    }
    case 'class_buff': {
      if (m.id === me.id && m.speedBonus > 0) { me.techSpeedBonus = m.speedBonus; me.techSpeedEnd = performance.now() + (m.speedLeft || 0); }
      break;
    }
    case 'class_fx': handleClassFx(m); break;
    case 'weapon_fx': handleWeaponFx(m); break;
    case 'weapon_cd': {
      me.weaponCdEnd = performance.now() + (Number(m.left) || 0);
      if (m.cd) me.weaponCdTotal = m.cd * 1000;
      break;
    }
    case 'player_weapon_changed': {
      if (m.id === me.id && m.equippedWeapon) {
        me.equippedWeapon = m.equippedWeapon;
        if (avatar) setAvatarEquippedWeapon(avatar, m.equippedWeapon);
        updateHud();
      } else if (m.equippedWeapon) {
        const r = remotes.get(m.id);
        if (r && r.avatar) setAvatarEquippedWeapon(r.avatar, m.equippedWeapon);
      }
      break;
    }
    case 'hammer_result': handleHammerResult(m); break;
    case 'towers_sync_overclock': if (m.towers) syncTowers(m.towers); break;
    case 'kicked': hasJoined = false; kickedOut = true; showMsg(m.reason); break;
    case 'auth_expired': try { localStorage.removeItem(LS_TOKEN); } catch {} break;
    case 'item_sold': {
      me.gold = m.gold;
      if (m.diamondTotal !== undefined) { meta.diamonds = m.diamondTotal; updateDiamondUI(); }
      const dia = m.diamonds || 0, gold = m.price || 0;
      const gains = [dia ? '+' + dia + '💎' : '', gold ? '+' + gold + 'G' : ''].filter(Boolean).join('、') || '+0G';
      let txt = m.bulk ? '賣出多餘裝備：獲得 ' + gains : '賣出 ' + (m.item ? m.item.name : '物品') + '，獲得 ' + gains;
      if (dia && m.guest) txt += '（訪客：登入後才能永久保存鑽石）';
      showToast(txt, dia ? 3 : 2);
      updateHud(); renderInventory();
      break;
    }
    case 'meta_update': {
      applyMeta(m);
      if (m.hp !== undefined) me.hp = m.hp;
      renderLobby();
      if (marketOpen) refreshMarketData();
      updateBuildBar();
      if (invOpen) renderInventory();
      updateHud();
      break;
    }
    case 'player_profile': {
      openPlayerProfile(m.profile);
      break;
    }
    case 'player_levelup': {
      if (m.playerLevel) setPlayerLevelHud(m.playerLevel);
      if (m.maxHp) me.maxHp = m.maxHp;
      if (m.moveSpeedMult) me.speedMult = m.moveSpeedMult;
      if (m.diamonds !== undefined) { meta.diamonds = m.diamonds; updateDiamondUI(); }
  if (m.redDiamonds !== undefined) { meta.redDiamonds = Math.max(0, Math.round(Number(m.redDiamonds) || 0)); updateRedDiamondUI(); if (invOpen) renderInventory(); }
      audio.playSfx('levelUp', { milestone: !!(m.milestones && m.milestones.length) });
      {
        const ms = (m.milestones || []).map((x) => '🎁 Lv.' + x.level + ' 里程碑 💎 +' + x.diamonds).join('　');
        showLevelUpToast('🎉 角色升級！Lv.' + m.level + '（最大血量 +' + m.hpGain + '、攻擊 +' + m.dmgGain + '%、移速 +' + m.speedGain + '%）', ms, false);
      }
      refreshLevelsProfile(m);
      break;
    }
    case 'player_exp': { if (m.playerLevel) setPlayerLevelHud(m.playerLevel); refreshLevelsProfile(m); break; }
    case 'tower_meta_levelup': {
      if (m.towerMeta) { meta.towerMeta = normalizeClientTowerMeta(m.towerMeta); updateTowerTechTabBadge(); }
      audio.playSfx('levelUp');
      showLevelUpToast('🗼 ' + (m.name || '防禦塔') + ' 場外升級！Lv.' + m.level, '✨ 獲得 ' + m.techPointsGained + ' 點專屬科技點（可用 ' + m.availableTechPoints + ' 點）· 場外加成 +' + (Math.round((m.bonus || 0) * 1000) / 10).toFixed(1) + '%', true);
      if (inspectTowerId) renderTowerInspector();
      if (lobbyOpen) renderLobby();
      refreshLevelsProfile(m);
      break;
    }
    case 'tower_meta_exp': { if (m.towerMeta) { meta.towerMeta = normalizeClientTowerMeta(m.towerMeta); updateTowerTechTabBadge(); } if (lobbyOpen) renderLobby(); refreshLevelsProfile(m); break; }
    case 'tower_tech_updated': {
      if (m.towerMeta) { meta.towerMeta = normalizeClientTowerMeta(m.towerMeta); updateTowerTechTabBadge(); }
      if (lobbyOpen) renderLobby();
      refreshLevelsProfile(m);
      audio.playSfx(m.action === 'reset' ? 'starReset' : 'starUnlock');
      break;
    }
    case 'tower_tech_rejected': {
      if (m.towerMeta) { meta.towerMeta = normalizeClientTowerMeta(m.towerMeta); updateTowerTechTabBadge(); }
      if (lobbyOpen) renderLobby();
      refreshLevelsProfile(m);
      showLevelUpToast('🌳 無法點選科技', m.reason || '條件不足');
      break;
    }
    case 'achievement_unlocked': {
      if (Array.isArray(m.items)) {
        for (const it of m.items) showAchievementBanner(it);
      }
      if (m.diamonds !== undefined) { me.diamonds = m.diamonds; updateHud(); }
      if (playerProfileOpen && inspectedProfile && inspectedProfile.isSelf) {
        updateOpenProfileData({
          achievements: m.achievements || inspectedProfile.achievements,
          unlockedMedals: m.unlockedMedals || inspectedProfile.unlockedMedals,
          careerStats: m.careerStats || inspectedProfile.careerStats,
        });
      }
      break;
    }
    case 'mastery_levelup': {
      showMasteryBanner(m);
      if (playerProfileOpen && inspectedProfile && inspectedProfile.isSelf) {
        updateOpenProfileData({
          mastery: m.mastery || inspectedProfile.mastery,
          unlockedMedals: m.unlockedMedals || inspectedProfile.unlockedMedals,
        });
      }
      break;
    }
    case 'player_medals_updated': {
      const r = remotes.get(m.id);
      if (r) {
        r.pinnedMedals = Array.isArray(m.pinnedMedals) ? m.pinnedMedals : [];
        applyPlayerColorTag(r.avatar, r.color, r.pinnedMedals);
      }
      if (m.id === me.id && playerProfileOpen && inspectedProfile && inspectedProfile.isSelf) {
        updateOpenProfileData({ pinnedMedals: Array.isArray(m.pinnedMedals) ? m.pinnedMedals : [] });
      }
      break;
    }
    case 'trade_error': {
      showToast('⚠️ ' + (m.reason || '操作失敗'), 3.5);
      break;
    }
    case 'market_error': {
      if (marketOpen) showMarketBanner(m.reason || '市場操作失敗', true);
      else showToast('⚠️ ' + (m.reason || '市場操作失敗'), 3.5);
      break;
    }
    case 'market_notice': {
      showToast(m.message || '市場通知', 4);
      if (marketOpen) refreshMarketData();
      break;
    }
    case 'market_browse_result': {
      handleMarketBrowseResult(m);
      break;
    }
    case 'market_my_state_result': {
      handleMarketMyStateResult(m);
      break;
    }
    case 'magic_core_identify_ok': {
      // 20261229g 開獎音效改由祭壇演出依階段播放（蓄力／爆開／破格），不再直接播輪盤中獎音
      if (plantCoreUI) plantCoreUI.onIdentifyResult(m);
      break;
    }
    case 'plant_core_equip_ok': {
      if (m.equippedPlantCoreId !== undefined) meta.equippedPlantCoreId = m.equippedPlantCoreId;
      const wd = m.weapon && PLANT_WEAPON_DEFS[m.weapon.weaponKey];
      if (plantCoreUI) plantCoreUI.onMutationSuccess('已裝備武器：' + (wd ? wd.name : '武器'));
      updateHud();
      break;
    }
    case 'weapon_upgrade_ok': {
      audio.playSfx('levelUp');
      if (plantCoreUI) plantCoreUI.onMutationSuccess('💧 武器升級成功！目前 Lv.' + (m.core?.level || ''));
      updateHud();
      break;
    }
    case 'weapon_enhance_ok': {
      audio.playSfx('levelUp');
      if (plantCoreUI) plantCoreUI.onMutationSuccess('✨ 特效強化成功！目前 +' + (m.core?.vfxTier || 0));
      updateHud();
      break;
    }
    case 'weapon_awaken_ok': {
      audio.playSfx('levelUp');
      if (plantCoreUI) plantCoreUI.onMutationSuccess('👑 武器覺醒完成！已解鎖終極覺醒招式與外觀');
      updateHud();
      break;
    }
    case 'weapon_transmog_ok': {
      audio.playSfx('uiClick');
      const tk = m.core?.transmogKey;
      const tName = tk && PLANT_WEAPON_DEFS[tk] ? PLANT_WEAPON_DEFS[tk].name : '原外觀';
      if (plantCoreUI) plantCoreUI.onMutationSuccess('🔒 武器外觀已切換為：' + tName);
      updateHud();
      break;
    }
    case 'plant_core_socket_ok': {
      if (m.towerPlantCores) meta.towerPlantCores = m.towerPlantCores;
      if (m.equippedPlantCoreId !== undefined) meta.equippedPlantCoreId = m.equippedPlantCoreId;
      tacTechSocketPickerOpen = false;
      if (m.coreId) {
        audio.playSfx('levelUp');
        tacTechJustSocketedTower = m.towerType || '';
        setTimeout(() => { if (tacTechJustSocketedTower === m.towerType) tacTechJustSocketedTower = ''; }, 1400);
        showToast('🌱 已嵌入植核！專屬外圈分枝已向外生長解鎖', 2.8);
      } else {
        audio.playSfx('uiClick');
        showToast('已卸下該塔植核（天賦進度已保留）', 2.2);
      }
      if (lobbyOpen && lobbyTab === 'tower_tech') renderTacticalTowerTechPane();
      if (plantCoreUI) plantCoreUI.render();
      break;
    }
    case 'plant_core_star_up_ok': {
      audio.playSfx('levelUp');
      const stN = m.nextStars || m.core?.stars || 2;
      const msTip = stN === 3 ? '（已解鎖該塔最外圍終極大節點！）' : stN === 5 ? '（王牌改寫機制強度 +35%！）' : '';
      if (plantCoreUI) plantCoreUI.onMutationSuccess(`⭐ 植核升星成功！目前 ★${stN}${msTip}`);
      if (lobbyOpen && lobbyTab === 'tower_tech') renderTacticalTowerTechPane();
      break;
    }
    case 'plant_core_upgrade_ok': {
      audio.playSfx('levelUp');
      if (plantCoreUI) plantCoreUI.onMutationSuccess(`💧 植核升級成功！Lv.${m.core?.level || ''}`);
      break;
    }
    case 'plant_core_reroll_ok': {
      audio.playSfx('draftPick');
      if (plantCoreUI) plantCoreUI.onMutationSuccess('✨ 植核洗鍊完成（歷史戰績完整保留）');
      break;
    }
    case 'plant_core_inherit_ok': {
      audio.playSfx('levelUp');
      if (plantCoreUI) plantCoreUI.onMutationSuccess('👑 植核繼承完成！主植核歷史戰績已保留');
      break;
    }
    case 'boss_cosmetic_equip_ok': {
      audio.playSfx('skinEquip');
      showToast(m.cosmeticKey ? '👑 已套用 Boss 3D 塔飾品！' : '已卸下該防禦塔飾品', 2.2);
      if (lobbyOpen && (lobbyTab === 'skins' || lobbyTab === 'shop') && shopSubTab === 'cosmetics') renderShopCosmeticsPane();
      break;
    }
    case 'set_ace_tower_ok': {
      audio.playSfx('levelUp');
      showToast(`👑 已將此防禦塔指定為王牌塔（${m.aceCoreName || ''}）`, 2.6);
      if (inspectTowerId) renderTowerInspector();
      break;
    }
    case 'tower_socket_core_ok': {
      tiCorePickerOpen = false;
      if (m.core) {
        audio.playSfx('levelUp');
        spawnCoreSocketBurst(m.towerId, m.core.rarity || 'rare');
        showToast(m.prevTowerId ? ('已將「' + (m.core.name || '植核') + '」轉移至此防禦塔') : ('已裝配植核：' + (m.core.name || '植核')), 2.4);
      } else {
        audio.playSfx('uiClick');
        showToast('已卸下此防禦塔的植核', 2.0);
      }
      if (inspectTowerId) renderTowerInspector();
      break;
    }
    case 'plant_core_error': {
      audio.playSfx('uiError');
      showToast('⚠️ ' + (m.reason || '操作失敗'), 3.0);
      if (plantCoreUI) plantCoreUI.onError(m.reason);
      break;
    }
    case 'market_list_ok': {
      audio.playSfx('uiClick');
      const dTxt = m.delaySec > 0 ? '（約 ' + m.delaySec + ' 秒後公開曝光）' : '（已公開上架）';
      showMarketBanner('✅ 已上架「' + (m.itemName || '物品') + '」×' + (m.quantity || 1) + '，單價 ' + (m.unitPrice || m.price || 0) + ' 市場幣' + dTxt, false);
      mktSelectedItemId = '';
      refreshMarketData();
      break;
    }
    case 'market_cancel_ok': {
      audio.playSfx('uiClick');
      showMarketBanner('↩️ 已下架「' + (m.itemName || '物品') + '」並安全退回背包', false);
      refreshMarketData();
      break;
    }
    case 'market_buy_ok': {
      audio.playSfx('lootPickup', { level: 3 });
      showMarketBanner('🎉 成功購買「' + (m.itemName || '物品') + '」×' + (m.buyQty || 1) + '（花費 ' + (m.price || 0) + ' 市場幣）！已放入背包', false);
      refreshMarketData();
      break;
    }
    case 'market_claim_ok': {
      audio.playSfx('coin');
      showMarketBanner('💰 已領取 ' + (m.claimedAmount || 0).toLocaleString() + ' 💰 市場幣賣出收益！', false);
      meta.pendingMarketEarnings = 0;
      updateMarketCoinUI();
      refreshMarketData();
      break;
    }
    case 'market_sale_notify': {
      audio.playSfx('coin');
      if (m.pendingEarnings !== undefined) { meta.pendingMarketEarnings = Math.max(0, Math.round(Number(m.pendingEarnings) || 0)); updateMarketCoinUI(); }
      showToast('💰 市場成交！「' + (m.itemName || '物品') + '」售出實收 ' + (m.netPayout || 0) + ' 💰（扣 8% 稅 ' + (m.tax || 0) + '），可到玩家市場領取', 5);
      if (marketOpen) refreshMarketData();
      break;
    }
    case 'meta_rejected': $('lobbyErr').textContent = m.reason || '無法完成'; break;
    case 'player_healed': {
      if (m.id === me.id) { me.hp = m.hp; if (m.maxHp) me.maxHp = m.maxHp; if (m.reason !== 'bloodlust' && m.reason !== 'bulwark') floatText('+' + m.amount + ' HP', me.pos.x, me.pos.y + 2.4, me.pos.z, '#4ade80'); updateHud(); }
      break;
    }
    case 'run_restored': showToast('🔁 已接回本局進度：💰 ' + (m.gold || 0) + 'G・職業等級與科技' + (m.towers ? '・' + m.towers + ' 座防禦塔' : ''), 3.5); break;
    case 'hunter_bonus': showToast('🏆 寶藏獵人發動！豐收額外獲得 ' + (m.hunterBonus?.coreName || '種族魔核') + ' ＋ 核心素材包', 3.5); break;
    case 'wargod_buff': { if (inspectTowerId) renderTowerInspector(); break; }
    case 'core_max_changed': { if (m.coreHp !== undefined) { gs.coreHp = m.coreHp; gs.maxCoreHp = m.maxCoreHp; updateHud(); } break; }
    case 'shop_result': if (m.result && m.result.action === 'chest10') { openChestTenModal(m.result); } else if (m.result && m.result.action === 'chest') { lastChestResult = m.result; openGachaRoulette({ chestId: m.result.chestId, gear: m.result.gear, autoDismantled: m.result.autoDismantled, onDone: () => { if (lobbyOpen) renderLobby(); } }); } if (lobbyOpen) renderLobby(); break;
    case 'gear_fused': if (m.result) { lastFuseResult = m.result; } break;
    case 'gear_reforged': if (m.result) showMsg('🎲 重鑄成功！變成「' + ((GEAR_TEMPLATES[m.result.to] || {}).name || m.result.to) + '」'); break;
    case 'stage_cards': if (m.clearedStages) { hub.cleared = normalizeClearedStages(m.clearedStages); meta.clearedStages = hub.cleared; } if (m.supplyBuffs) hub.supply = normalizeSupplyBuffs(m.supplyBuffs); if (lobbyOpen) renderLobby(); break;
    case 'mission_board':
      missionBoardState.board = m.board || generateMissionBoard(Date.now());
      if (m.selectedMissionId) missionBoardState.selectedMissionId = m.selectedMissionId;
      missionBoardState.isHost = m.isHost !== false;
      if (m.endlessDifficultyPick) endlessDiffSel.setPick(m.endlessDifficultyPick);
      endlessDiffSel.setHost(missionBoardState.isHost);
      renderMissionBoard();
      break;
    case 'leaderboard': {
      const cb = lbPending.get(m.reqId);
      if (cb) { lbPending.delete(m.reqId); cb(m); }
      break;
    }
    case 'endless_difficulty_changed':
      endlessDiffSel.setPick(m.endlessDifficultyPick || m.endlessDifficulty || 'normal');
      if (m.byName && m.by !== me.id) showMsg('♾️ ' + m.byName + ' 將無盡難度設為「' + (m.endlessDifficultyLabel || '') + '」');
      break;
    case 'endless_affixes':
      applyGame(m);
      if (Array.isArray(m.affixes) && m.affixes.length) showMsg((m.difficultyLabel || '') + '無盡 第 ' + m.wave + ' 波詞綴：' + m.affixes.map((a) => a.icon + ' ' + a.name).join('、'));
      break;
    case 'leaderboard_recorded':
      if (m.rank) showMsg('🏆 新的榮譽排行榜紀錄！目前第 ' + m.rank + ' 名');
      break;
    case 'mission_selected':
      if (m.missionId) missionBoardState.selectedMissionId = m.missionId;
      if (m.mission && missionBoardState.board && Array.isArray(missionBoardState.board.missions)) {
        const idx = missionBoardState.board.missions.findIndex((x) => x.id === m.mission.id);
        if (idx >= 0) missionBoardState.board.missions[idx] = m.mission;
      }
      missionBoardState.selectedBy = m.byName || '';
      renderMissionBoard();
      break;
    case 'stage_preview_selected':
      if (m.stageId && STAGES[m.stageId]) {
        expSelectedStageId = m.stageId;
        if (m.difficulty) expSelectedDiffMap[m.stageId] = validStageDifficulty(m.stageId, m.difficulty);
        missionBoardState.selectedBy = m.byName || '';
        if (lobbyOpen && lobbyTab === 'stages') renderExpeditionMapSelect();
      }
      break;
    case 'open_map_select':
      if (m.lastPlayedStage) expLastPlayedStage = m.lastPlayedStage;
      if (m.selectedStageId && STAGES[m.selectedStageId]) expSelectedStageId = m.selectedStageId;
      if (m.selectedStageId && m.selectedDifficulty) expSelectedDiffMap[m.selectedStageId] = validStageDifficulty(m.selectedStageId, m.selectedDifficulty);
      hideHarvestModal();
      openStation('core');
      break;
    case 'launch_countdown': applyGame(m); hub.launchByName = m.byName || ''; if (m.launchDifficulty) hub.launchDifficulty = m.launchDifficulty; hubBannerSig = ''; updateHubBanner(); audio.playSfx('socketCore', { level: 3 }); break;
    case 'launch_cancelled': applyGame(m); showMsg('✖ ' + (m.byName || '玩家') + ' 取消了出征'); break;
    case 'map_state': { applyGame(m); break; }
    case 'ping_marker': { spawnPingMarker(m); break; }
    case 'ruins_gate_changed': { applyGame(m); showMapBanner('🗿 引流閘門：' + esc(m.label || '') + '<small>' + esc(m.byName || '') + ' 切換</small>', 'ruins'); audio.playSfx && audio.playSfx('click'); break; }
    case 'ruins_gate_rejected': { showMsg('⚠️ ' + (m.reason || '無法切換引流閘門')); break; }
    case 'storm_event': { applyMapState(m); if (m.active) showMapBanner('⚡ 雷暴超頻！<small>避雷柱周圍 4 格內防禦塔攻速 +35%・小心高速電能突襲怪</small>', 'storm', 4500); else showMapBanner('⚡ 雷暴平息', 'storm', 2200); break; }
    case 'random_event': {
      applyMapState(m); rebuildMapMechanics(); updateWeatherVisual();
      showRandomEventBanner({ kind: m.kind, weather: m.weather, icon: m.icon, title: m.title, desc: m.desc, durationSec: m.durationSec || 0 });
      if (audio && audio.playSfx) audio.playSfx(m.kind === 'weather_surge' ? 'weatherShift' : 'eventAlert', m.weather ? { weather: m.weather } : undefined);
      break;
    }
    case 'gold_ore_hit': {
      applyMapState(m); rebuildMapMechanics();
      if (m.x !== undefined) burst(new THREE.Vector3(m.x, FLOOR_Y + 0.9, m.z), 0xfacc15, 10, 4.5);
      if (audio && audio.playSfx) audio.playSfx('hit');
      break;
    }
    case 'gold_ore_broken': {
      applyMapState(m); rebuildMapMechanics();
      if (m.floorQuota !== undefined) { gs.floorQuota = m.floorQuota; updateFloorQuotaHud(m.floorBonus || 0); }
      if (m.x !== undefined) burst(new THREE.Vector3(m.x, FLOOR_Y + 1.0, m.z), 0xfde047, 26, 7.2);
      showMsg('💎 ' + (m.byName || '玩家') + ' 擊破金礦石！全隊 +' + (m.gold || 0) + 'G' + (m.diamonds ? '、+' + m.diamonds + '💎' : '') + (m.floorBonus ? '、+' + m.floorBonus + ' 地板建材' : ''));
      if (audio && audio.playSfx) audio.playSfx('oreBreak');
      break;
    }
    case 'golden_runner_killed': {
      if (m.x !== undefined) burst(new THREE.Vector3(m.x, m.y || (FLOOR_Y + 0.9), m.z), 0xfde047, 30, 8.0);
      showRandomEventBanner({ kind: 'golden_runner', icon: '💰', title: '黃金史萊姆擊殺成功！', desc: (m.byName || '全隊') + ' 擊殺，地上掉落 ' + (m.gold || 0) + 'G；全隊獲得 +' + (m.diamonds || 3) + '💎！', durationSec: 4 });
      if (audio && audio.playSfx) audio.playSfx('oreBreak');
      break;
    }
    case 'golden_runner_escaped': {
      showMsg('💨 黃金史萊姆溜走了…下次手腳要更快！');
      break;
    }
    case 'airdrop_opened': {
      applyMapState(m); rebuildMapMechanics();
      if (m.floorQuota !== undefined) { gs.floorQuota = m.floorQuota; updateFloorQuotaHud(m.floorBonus || 0); }
      if (m.x !== undefined) burst(new THREE.Vector3(m.x, FLOOR_Y + 1.2, m.z), 0x38bdf8, 28, 7.5);
      showRandomEventBanner({ kind: 'airdrop', icon: '📦', title: '空投補給箱已開啟！', desc: (m.byName || '玩家') + ' 獲得：' + (m.rewardText || '豐厚補給'), durationSec: 5 });
      if (audio && audio.playSfx) audio.playSfx('airdropOpen');
      break;
    }
    case 'weather_lightning': {
      if (m.x !== undefined) spawnWeatherLightningFx(m.x, m.y || FLOOR_Y, m.z);
      if (audio && audio.playSfx) audio.playSfx('skyImpact');
      break;
    }
    case 'weather_ended': {
      applyMapState(m); updateWeatherVisual(); updateMapHud();
      showMsg('🌤️ 突發天氣已平息');
      break;
    }
    case 'stage_started': {
      clearIslandSpawnAnims(); islandSpawnBaselining = true;
      applyGame(m);
      if (m.terrainSummary) showToast(m.terrainSummary, 5.5);
      islandSpawnBaselining = false;
      syncMonsterIslands(gs.unlockedIslands, gs.islands);
      for (const v of monsterCrystalViews.values()) v.root.visible = true;
      setMonsterCrystalVisible(true);
      if (_tileBatchDirty) rebuildTileInstanced();
      if (_foamDirty) rebuildFoam();
      beginPathRevealWait();
      if (stageIntro) {
        stageIntro.start({ stageId: hub.stage, biome: currentBiome, icon: m.icon || '', stageName: m.stageName || '' });
      }
      if (!(stageIntro && stageIntro.isActive())) startPathReveal();
      audio.playSfx('victory');
      const mine = (m.supplies || []).find((s) => s.id === me.id);
      showMsg('⚔️ ' + (m.icon || '') + ' ' + (m.stageName || '') + ' 出征！已鋪好預設路徑，可按 [B] 蓋塔或擴建，到中央沃土按 [E] 種下難度種子，種下後 3 秒自動開戰' + (mine ? '（開局補給：' + (mine.hammers ? '強化鎚 ×' + mine.hammers + ' ' : '') + (mine.gold ? '+' + mine.gold + 'G' : '') + '）' : ''));
      break;
    }
    case 'stage_victory': {
      applyGame(m);
      hub.result = m.result; hub.resultLeft = m.resultLeft || 8; hub.resultSeen = performance.now();
      if (hub.phase === 'harvest') {
        audio.setMode('peace'); audio.setBossBgm(null); audio.playSfx('victory'); audio.playSfx('cropGrow', { stage: 4 });
        setBuildMode(false); clearHeldButtons(); keysClear();
        if (inspectTowerId) closeTowerInspector();
        burst(CORE_POS.x, FLOOR_Y + 3, CORE_POS.z, 0xfde047, 16, 6);
        showMsg('🎉 過關勝利！結算獎勵已直接入帳，獎勵介面即將跳出');
        updateHarvestBanner();
        flushPendingSettledHarvest();
        break;
      }
      audio.setMode('peace'); audio.setBossBgm(null); audio.playSfx('victory');
      setBuildMode(false); clearHeldButtons(); keysClear();
      if (inspectTowerId) closeTowerInspector();
      if (invOpen) toggleInventory(false);
      if (lobbyOpen) closeLobbyToGame();
      closeSettings();
      showVictoryChest(true);
      srSig = ''; updateStageResult();
      break;
    }
    case 'hub_returned': { voxelVfx.clear(); closeWaveDraftModal(); merchantApplyState(null); closeMerchantShop(true);
      if (stageIntro && stageIntro.isActive()) stageIntro.abort();
      freePathTiles.clear(); freePathOrder = []; freePathHidden.clear(); pathRevealState = 'idle';
      clearRandomEventUi();
      closeSeedPanel();
      // 🌳 20261228a 10 秒自動回大廳時，還沒領完／關掉的大樹獎勵畫面要留著，直到玩家自己領取或關閉
      // 🎁 20261228u 玩家已在結算獎勵介面看完並按「返回主城」：回到主城時直接關閉獎勵介面，不必再按一次
      if (harvestReturnClicked) { harvestReturnClicked = false; treeRewardDismissed = true; hideHarvestModal(); }
      else if (treeRewardUiOpen() || treeRewardPendingShow) { treeRewardLobbyHold = true; treeRewardShowPendingIfAny(); }
      else hideHarvestModal();
      cropState.seedId = null; cropState.cropStage = 0; cropModelKey = ''; syncCropVisual(); updateHarvestBanner();
      myTowerStats = {}; _lastTowerDmgHtml = ''; if (dmgMode === 'towers') renderTowerDmgList(); clearLootViews(); bossState.clear(); updateBossHud(); applyTowerFx([]); newestBossId = 0; audio.setBossBgm(null); setFrostChill(false);
      gs.over = false;
      $('gameover').classList.add('hidden');
      $('stageResult').classList.add('hidden');
      showVictoryChest(false);
      clearAllMinerBeams();
      for (const [, tv] of towerViews) { scene.remove(tv.group); disposeObject3D(tv.group); }
      towerViews.clear();
      for (const [, sv] of soldierViews) { scene.remove(sv.group); disposeObject3D(sv.group); }
      soldierViews.clear();
      clearBranchEntities();
      for (const [, mv] of mobViews) { scene.remove(mv.group); disposeObject3D(mv.group); }
      mobViews.clear();
      clearPendingTiles();
      gs.unlockedIslands = 1; gs.awaitingIslandLink = false; gs.allIslandsConnected = false; gs.islands = [];
      clearExpansionTiles();
      monsterTiles = new Set();
      for (const [k, rec] of [...tileMeshes.entries()]) if (rec.kind === 'monster') tileMeshes.delete(k);
      buildInitialTiles();
      for (const [id, v] of [...monsterCrystalViews.entries()]) { scene.remove(v.root); if (v.label) disposeSprite(v.label); releaseMonsterViewModels(v); monsterCrystalViews.delete(id); }
      monsterCrystalGroup = null;
      localPathSig = '';
      setMobPaths([]);
      clearIslandSpawnAnims();
      me.hp = me.maxHp || 100; me.dead = 0; $('dead').classList.add('hidden');
      hub.result = null;
      applyGame(m);
      if (lobbyOpen && lobbyStation !== 'account') closeLobbyToGame();
      showMsg('🏠 已返回主城安全島');
      updateHud(); updateBuildBar();
      break;
    }
    case 'retreat_update': hub.retreatVotes = m.votes || []; hubBannerSig = ''; updateHubBanner(); showMsg(m.cancelled ? (m.byName + ' 取消了返回主城') : '🏠 ' + m.byName + ' 提議返回主城安全島（' + hub.retreatVotes.length + '/' + m.need + '）'); break;
    case 'stage_rejected': showMsg(m.reason); break;
    case 'speed_changed': {
      gameSpeed = m.gameSpeed === 2 ? 2 : 1;
      updateSpeedBtn();
      showMsg((m.byName ? m.byName + ' ' : '') + '將遊戲速度切換為 ' + gameSpeed + ' 倍速');
      break;
    }
    case 'tower_upgraded': {
      audio.playSfx(m.quick || m.multi ? 'quickUpgrade' : 'socketCore');
      const tv = towerViews.get(m.tower.id);
      if (tv) applyTowerLook(tv, m.tower);
      if (m.towers) syncTowers(m.towers);
      if (m.soldiers) syncSoldiers(m.soldiers);
      else if (tv) { tv.aura = m.tower.aura || null; tv.auraStats = m.tower.auraStats || null; }
      if (inspectTowerId) renderTowerInspector();
      floatText('升級 Lv' + m.tower.level, m.tower.x, m.tower.y + 3.6, m.tower.z, '#ffe082');
      if (m.by === me.id && (m.quick || m.multi)) {
        pendingQuickUpgrade = false;
        const nm = (TOWER_DEFS[m.tower.type] && TOWER_DEFS[m.tower.type].name) || '防禦塔';
        const cost = (m.usedHammers ? '🔨×' + m.usedHammers : '') + (m.usedHammers && m.paidGold ? '＋' : '') + (m.paidGold ? '-' + m.paidGold + 'G' : '');
        const brHint = (m.tower.level === TOWER_BRANCH_LEVEL && !m.tower.branch && TOWER_BRANCHES[m.tower.type]) ? ' ⭐ 可選分支' : '';
        showQuickUpgradeFloat('⬆️ ' + nm + (m.steps > 1 ? ' 連升 ' + m.steps + ' 級，' : ' ') + '升至 Lv.' + m.tower.level + (cost ? '（' + cost + '）' : '') + brHint);
      }
      if (m.by === me.id) {
        const brHint = (m.tower.level === TOWER_BRANCH_LEVEL && !m.tower.branch) ? ' ⭐ 已解鎖 Lv.' + TOWER_BRANCH_LEVEL + ' 分支覺醒！' : '';
        showMsg((m.paidGold ? '💰 花費 ' + m.paidGold + 'G ' : '🔨 ') + '防禦塔升級到 Lv' + m.tower.level + '！' + brHint);
      } else showMsg((m.name || '隊友') + ' 把防禦塔升級到 Lv' + m.tower.level);
      break;
    }
    case 'tower_branch_chosen': {
      if (m.tower && m.tower.type === 'barracks') audio.playSfx('soldierEvolve', { branch: m.branch });
      else audio.playSfx('socketCore');
      if (m.towers) syncTowers(m.towers);
      if (m.soldiers) syncSoldiers(m.soldiers);
      if (m.tower) floatText('⭐ ' + (m.branchName || '升級分支'), m.tower.x, m.tower.y + 2.1, m.tower.z, '#fde047', false);
      if (inspectTowerId) renderTowerInspector();
      showMsg((m.by === me.id ? '⭐ 已選擇升級分支：' : (m.name || '隊友') + ' 選擇了分支：') + (m.branchName || ''));
      break;
    }
    case 'tower_branch_rejected': showMsg(m.reason); break;
    case 'tower_branch_loadout_saved': {
      const td = TOWER_DEFS[m.towerType];
      const names = (m.branches || []).map((k) => getTowerBranchDef(m.towerType, k)?.name || k).join(' ＋ ');
      showToast('🌿 已儲存「' + (td?.name || m.towerType) + '」出戰分支：' + names, 2.8);
      if (lobbyOpen && lobbyTab === 'gear') renderLobbyGearPane();
      if (lobbyOpen && lobbyTab === 'loadout') renderLobby();
      break;
    }
    case 'tower_branch_unlocked': {
      audio.playSfx('victory');
      showToast('🎉 解鎖新分支！' + (m.towerName || m.towerType) + ' · ' + (m.icon || '⭐') + ' ' + (m.branchName || m.branch), 4.5);
      if (lobbyOpen && lobbyTab === 'gear') renderLobbyGearPane();
      if (lobbyOpen && lobbyTab === 'loadout') renderLobby();
      break;
    }
    case 'tower_target_updated': {
      if (m.towers) syncTowers(m.towers);
      if (inspectTowerId) renderTowerInspector();
      break;
    }
    case 'tower_target_rejected': showMsg(m.reason); break;
    case 'rally_rejected': showToast('🚩 ' + m.reason, 2); break;
    case 'tower_rally_updated': if (m.towers) syncTowers(m.towers); if (m.soldiers) syncSoldiers(m.soldiers); syncRallyFlags(); showToast('🚩 英雄集結點已移動', 3); break;
    case 'hero_skill': { if (m.x !== undefined) { spawnSoldierEvolveRing(m.x, FLOOR_Y, m.z, m.skill === 'd' ? 0xf97316 : m.skill === 'a' ? 0xfde047 : m.skill === 'c' ? 0xa78bfa : m.skill === 'b' ? 0x67e8f9 : 0xfacc15); burst(m.x, (m.y || FLOOR_Y) + 0.8, m.z, m.skill === 'd' ? 0xfb923c : 0xfde047, 8, 3.2); } break; }
    case 'tower_move_rejected': {
      if (m.reason) showMsg(m.reason);
      break;
    }
    case 'gear_fx': handleGearFx(m); break;
    case 'towers_sync': if (m.towers) syncTowers(m.towers); break;
    case 'miner_extract': {
      audio.playSfx('minerExtract', { boosted: !!m.boosted, floor: (m.floorBonus || 0) > 0 });
      if (m.ownerId === me.id && m.ownerGold !== undefined) { me.gold = m.ownerGold; updateGoldUI(); }
      floatText('⛏️ +' + m.gold + 'G' + (m.boosted ? ' (金礦×2)' : ''), m.x, (m.y || FLOOR_Y) + 3.4, m.z, '#fde047');
      { // 20261224c 挖礦塔產金／建材：新版體素運作特效取代舊爆點
        const mtv = towerViews.get(m.towerId);
        const mgy = mtv ? mtv.group.position.y : (m.y || FLOOR_Y);
        const oreTo = m.ore ? { x: m.ore.x, y: FLOOR_Y + 0.75, z: m.ore.z } : null;
        spawnAuxTowerVfx('miner', mtv, { x: m.x, y: mgy, z: m.z }, oreTo, { branch: (mtv && mtv.branch) || null });
      }
      if (m.floorBonus > 0) {
        if (m.floorQuota !== undefined) { gs.floorQuota = m.floorQuota; if (m.floorQuotaMax !== undefined) gs.floorQuotaMax = m.floorQuotaMax; updateFloorQuotaHud(m.floorBonus || 0); }
        floatText('🧱 +' + m.floorBonus + ' 地板', m.x, (m.y || FLOOR_Y) + 3.9, m.z, '#38bdf8');
      }
      break;
    }
    case 'ally_summoned': {
      audio.playSfx('allySummon', { tier: m.tier || 'vanguard' });
      const stv = towerViews.get(m.towerId);
      if (stv) { // 20261224c 召喚塔出兵：新版體素召喚特效取代舊圓環
        const tp = stv.group.position;
        const sx = m.x, sz = m.z;
        spawnAuxTowerVfx('summoner', stv, { x: tp.x, y: tp.y, z: tp.z }, { x: sx, y: (m.y || FLOOR_Y) + 0.7, z: sz }, { branch: m.branch || stv.branch || null, dir: { x: sx - tp.x, z: sz - tp.z } });
      } else {
        const col = m.tier === 'paladin' ? 0xfde047 : m.tier === 'blademaster' ? 0x38bdf8 : 0x60a5fa;
        spawnSoldierEvolveRing(m.x, m.y || FLOOR_Y, m.z, col);
      }
      break;
    }
    case 'melee': {
      if (m.id === me.id && takeLocal(localMelees, performance.now(), (x) => x)) break;
      audio.playSfx('melee');
      const r = remotes.get(m.id);
      if (r) { r.avatar.swing = 1; }
      const who = m.id === me.id ? me.pos : r ? r.avatar.group.position : null;
      if (who && m.dir) spawnSlashArc(who.x, who.y, who.z, m.dir, 2.6, 0xfde68a, { tilt: 0.12, sweep: 0.7, dur: 0.22, opacity: 0.38, arcDeg: 120 });
      break;
    }
    case 'hit': handleHit(m); break;
    case 'boss_spawn': {
      const d = bossUiDef(m.kind);
      if (m.boss) bossState.set(m.boss.id, m.boss);
      updateBossHud();
      showBossWarning(d, m.wave);
      audio.playBossAlarm();
      newestBossId = m.boss ? m.boss.id : newestBossId;
      syncBossMusic(true, m.kind);
      if (m.boss) burst(m.boss.x, m.boss.y + 2, m.boss.z, d.hex, 50, 8);
      break;
    }
    case 'boss_skill': {
      const d = bossUiDef(m.kind);
      if (m.skill === 'lava_slam') {
        shockRing(m.x, m.y, m.z, 0xff6d00, 0.8, m.radius || 7, 0.9, false, true);
        shockRing(m.x, m.y, m.z, 0xffab40, 0.5, m.stunRadius || 8, 1.2, false, true);
        burst(m.x, m.y + 0.5, m.z, 0xff6d00, 40, 8);
        showBossBanner('🌋 ' + d.name + ' 使出【熔岩震地】！附近砲台麻痺 ' + (m.stunTime || 3) + ' 秒', d.color, 2200);
      } else if (m.skill === 'frost_shield') {
        shockRing(m.x, m.y, m.z, 0x67e8f9, 3.2, 5.5, 1.0, false, true);
        burst(m.x, m.y + 2, m.z, 0x67e8f9, 40, 6);
        showBossBanner('❄️ ' + d.name + ' 展開【極寒護盾】！', d.color, 2600);
      } else if (m.skill === 'void_summon') {
        shockRing(m.x, m.y, m.z, 0xa855f7, 0.6, 4.2, 1.0, false, true);
        const vor = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.22, 8, 32), glowMat(0xc084fc, 0.9));
        vor.position.set(m.x, m.y + 2.2, m.z);
        addFx(vor, 1.1, (f, k) => { f.mesh.rotation.z += 0.25; f.mesh.rotation.x = Math.PI / 2 + Math.sin(k * 6) * 0.3; const sc = 0.4 + k * 1.3; f.mesh.scale.set(sc, sc, sc); f.mesh.material.opacity = 0.9 * (1 - k); });
        burst(m.x, m.y + 1.5, m.z, 0xa855f7, 36, 6);
        showBossBanner('🟣 ' + d.name + ' 開啟【虛空裂隙】！召喚 ' + (m.count || 3) + ' 隻哥布林', d.color, 2200);
      }
      break;
    }
    case 'boss_defeated': {
      const d = bossUiDef(m.kind);
      bossState.delete(m.bossId);
      setTimeout(() => syncBossMusic(false), 50);
      updateBossHud();
      const diaTxt = m.diamonds > 0 ? '・💎 +' + m.diamonds + ' 鑽石（無盡第 ' + (m.bossKillIndex || 1) + ' 隻王）' : '';
      showBossBanner('🏆 擊敗【' + m.name + '】！獲得豐厚獎勵！<small>全員 +' + m.gold + 'G' + diaTxt + '・種族魔核與核心素材會在過關後由中央大樹豐收掉落！</small>', '#facc15', 4800);
      if (m.diamonds > 0) showToast('💎 無盡第 ' + (m.bossKillIndex || 1) + ' 隻王掉落 +' + m.diamonds + ' 鑽石！', 4);
      burst(m.x, m.y + 2, m.z, d.hex, 80, 10);
      burst(m.x, m.y + 3, m.z, 0xfacc15, 50, 8);
      audio.playSfx('bossKill'); // 20261223y Boss 擊殺大爆發（ElevenLabs 音效，未載入時退回合成音）
      break;
    }
    case 'mob_died': handleMobDied(m); break;
    case 'spawner_fx': handleSpawnerFx(m); break;
    case 'spawners_changed': if (Array.isArray(m.spawnerKinds)) applySpawnerKinds(m.spawnerKinds); break;
    case 'mob_spawn': {
      const mv = upsertMob(m.mob);
      mv.alive = true; mv.group.visible = true;
      pulseMonsterAltarForSpawn(m.mob); // 20261224i 出怪時怪物島祭壇／怪物塔脈衝
      burst(m.mob.x, m.mob.y + 0.5, m.mob.z, m.mob.faction === 'sky' ? 0xbae6fd : m.mob.faction === 'magma' ? 0xf97316 : 0xff5252, 8, 3);
      break;
    }
    case 'core_damaged': {
      audio.playSfx('coreHit');
      gs.coreHp = m.coreHp;
      updateTopHud();
      showMsg('核心受到 ' + m.dmg + ' 點傷害！');
      flashCoreVignette();
      burst(CORE_POS.x, CORE_POS.y + 3, CORE_POS.z, 0x4fc3f7, 14, 5);
      break;
    }
    case 'game_over': {
      voxelVfx.clear();
      gs.over = true; audio.setMode('peace'); audio.setBossBgm(null);
      applyGame(m);
      setBuildMode(false);
      clearHeldButtons(); keysClear();
      if (inspectTowerId) closeTowerInspector();
      if (invOpen) toggleInventory(false);
      closeSettings();
      if (document.pointerLockElement) { suppressUnlockMenu = true; document.exitPointerLock(); }
      $('gameover').classList.add('hidden');
      updateTopHud();
      hub.result = m.result || { kind: 'defeat', stage: hub.stage, stageName: hub.stage && STAGES[hub.stage] ? STAGES[hub.stage].name : '', wave: m.endlessWave || 0 };
      if (m.phase === 'harvest') {
        gs.over = false; hub.phase = 'harvest';
        showMsg('🎁 挑戰結束！結算獎勵已直接入帳');
        updateHarvestBanner();
        flushPendingSettledHarvest();
        break;
      }
      hub.phase = 'gameover'; hub.resultLeft = m.resultLeft || 8; hub.resultSeen = performance.now();
      srSig = ''; updateStageResult();
      break;
      const wv = m.endlessWave || gs.endlessWave || 0;
      const banner = wv > 0
        ? '🏁 第 ' + wv + ' 波防守結束！本局紀錄與 💎 鑽石已保存 — 可先升級科技、買造型或更換防禦塔搭配，再開始下一局'
        : '🏁 本局防守結束！可先升級科技樹、購買造型或調整下一次防禦塔搭配，再開始下一局';
      openLobby({ fromGame: true, postGame: true, tab: 'tech', banner });
      break;
    }
    case 'game_restart': voxelVfx.clear(); myTowerStats = {}; _lastTowerDmgHtml = ''; if (dmgMode === 'towers') renderTowerDmgList(); clearLootViews(); bossState.clear(); updateBossHud(); applyTowerFx([]); newestBossId = 0; audio.setBossBgm(null); setFrostChill(false); {
      gs.over = false;
      $('gameover').classList.add('hidden');
      clearAllMinerBeams();
      for (const [, tv] of towerViews) scene.remove(tv.group);
      towerViews.clear();
      for (const [, sv] of soldierViews) scene.remove(sv.group);
      soldierViews.clear();
      clearBranchEntities();
      clearPendingTiles();
      gs.unlockedIslands = 1; gs.awaitingIslandLink = false; gs.allIslandsConnected = false; gs.islands = [];
      clearExpansionTiles();
      buildInitialTiles();
      syncMonsterIslands(1, []);
      localPathSig = '';
      setMobPaths([]);
      clearIslandSpawnAnims();
      setMonsterCrystalVisible(true);
      me.hp = me.maxHp || 100; me.dead = 0; $('dead').classList.add('hidden');
      me.pos.copy(me.spawn);
      applyGame(m);
      if (!lobbyOpen) showMsg('重新開始！');
      updateHud();
      updateBuildBar();
      break;
    }
    case 'chat': {
      appendChatLine(m);
      break;
    }
    case 'mail_received': {
      showToast('📬 收到新郵件：「' + (m.title || '系統郵件') + '」，點右上角郵件領取！', 5);
      break;
    }
    case 'mob_attack_player': {
      const mv = mobViews.get(m.mobId);
      if (mv) { mv.atkAnim = 0.35; mv.yaw = m.yaw; }
      burst(m.x + Math.sin(m.yaw) * 0.8, m.y + 1.0, m.z + Math.cos(m.yaw) * 0.8, m.boss ? 0xff5722 : 0xf87171, m.boss ? 10 : 5, 3.2);
      break;
    }
    case 'player_hit': {
      me.hp = m.hp; audio.playSfx('hurt');
      floatText('-' + (m.dmg || ''), me.pos.x, me.pos.y + 2.2, me.pos.z, '#ff5252', false, true);
      if (m.knock) {
        let kx = m.knock.x, kz = m.knock.z; const kl = Math.hypot(kx, kz);
        if (kl < 0.05) { kx = Math.sin(me.yaw); kz = Math.cos(me.yaw); } else { kx /= kl; kz /= kl; }
        me.pos.x += kx * 2.4; me.pos.z += kz * 2.4; me.vy = Math.max(me.vy, 4.5); me.onGround = false;
      }
      updateHud();
      if (m.dead && me.dead <= 0) {
        me.dead = 3;
        $('dead').classList.remove('hidden');
      }
      break;
    }
  }
}

function mobColor(kind) { if (BOSS_DEFS[kind] || NEW_BOSS_UI[kind]) return bossUiDef(kind).hex; return kind === 'goblin' ? 0x6aa84f : kind === 'golem' ? 0x8d8f96 : 0xc026d3; }

function muzzlePos() {
  const f = forwardFlat();
  return { x: me.pos.x + f.x * 1.1 - 0.35 * f.z, y: me.pos.y + 1.25, z: me.pos.z + f.z * 1.1 + 0.35 * f.x };
}

// 狙擊雷射塔：粗光柱（外層光暈＋高亮核心）殘留約 0.32 秒、砲口閃光、命中衝擊光環與火花
const sniperFx = [];
const SNIPER_BEAM_LIFE = 0.32;
const SNIPER_FX_MAX = 36;
function pushSniperFx(mesh, baseScale, life, grow) {
  if (vfxOff()) return;
  if (sniperFx.length >= SNIPER_FX_MAX) {
    const old = sniperFx.shift();
    scene.remove(old.m);
    old.m.material.dispose();
  }
  mesh.scale.setScalar(baseScale);
  scene.add(mesh);
  sniperFx.push({ m: mesh, base: baseScale, life, max: life, grow });
}
function sniperBeamFx(from, to) {
  tracer(from, to, 0xd946ef, 0.34, SNIPER_BEAM_LIFE);
  tracer(from, to, 0xff3b6b, 0.18, SNIPER_BEAM_LIFE);
  tracer(from, to, 0xffffff, 0.08, SNIPER_BEAM_LIFE);
  const flash = new THREE.Mesh(VFX_GEO.sphere, new THREE.MeshBasicMaterial({ color: 0xfff1f2, transparent: true, opacity: 0.95 }));
  flash.position.set(from.x, from.y, from.z);
  pushSniperFx(flash, 0.55, 0.18, 1.6);
  burst(from.x, from.y, from.z, 0xf0abfc, 6, 2.6);
  const ring = new THREE.Mesh(VFX_GEO.torus, new THREE.MeshBasicMaterial({ color: 0xff4fd8, transparent: true, opacity: 0.95 }));
  ring.rotation.x = Math.PI / 2; ring.position.set(to.x, to.y, to.z);
  pushSniperFx(ring, 0.5, 0.35, 5.5);
  const hit = new THREE.Mesh(VFX_GEO.sphere, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 }));
  hit.position.set(to.x, to.y, to.z);
  pushSniperFx(hit, 0.45, 0.2, 2.2);
  burst(to.x, to.y, to.z, 0xff2d95, 10, 6.0);
  burst(to.x, to.y, to.z, 0xffffff, 5, 4.0);
}
function updateSniperFx(dt) {
  for (let i = sniperFx.length - 1; i >= 0; i--) {
    const f = sniperFx[i];
    f.life -= dt;
    const k = Math.max(0, f.life / f.max);
    f.m.material.opacity = 0.95 * k;
    const sc = (f.base || 1) * (1 + (1 - k) * f.grow);
    f.m.scale.set(sc, sc, sc);
    if (f.life <= 0) { scene.remove(f.m); f.m.material.dispose(); sniperFx.splice(i, 1); }
  }
}

// ---------- 🛰️ 天空砲多階段軌道打擊特效（原版／分支 A 集束轟炸／分支 B 軌道精準） ----------
function spawnSkyTargetLock(x, y, z, splash, flyDur, branch) {
  const rad = Math.max(2.4, splash || 3.4) * (branch === 'a' ? 1.15 : 1.0);
  const dur = Math.max(0.28, Math.min(2.1, flyDur || 0.65));
  const gy = Math.max(FLOOR_Y, y - 0.5) + 0.14;
  const grp = new THREE.Group();
  grp.position.set(x, gy, z);
  const colOuter = branch === 'a' ? 0xf97316 : branch === 'b' ? 0x22d3ee : 0x38bdf8;
  const colInner = branch === 'a' ? 0xfde047 : branch === 'b' ? 0xf0f9ff : 0xfbbf24;
  const outerMat = glowMat(colOuter, 0.85);
  const innerMat = glowMat(colInner, 0.92);
  const outerRing = new THREE.Mesh(VFX_GEO.ringThin, outerMat);
  outerRing.rotation.x = -Math.PI / 2; outerRing.scale.setScalar(rad);
  const innerRing = new THREE.Mesh(VFX_GEO.ring, innerMat);
  innerRing.rotation.x = -Math.PI / 2; innerRing.scale.setScalar(rad * 0.85); innerRing.position.y = 0.03;
  const crossA = new THREE.Mesh(VFX_GEO.plane, innerMat);
  crossA.rotation.x = -Math.PI / 2; crossA.scale.set(rad * 1.9, 0.14, 1); crossA.position.y = 0.04;
  const crossB = new THREE.Mesh(VFX_GEO.plane, innerMat);
  crossB.rotation.x = -Math.PI / 2; crossB.scale.set(0.14, rad * 1.9, 1); crossB.position.y = 0.04;
  grp.add(outerRing, innerRing, crossA, crossB);
  // 分支 B：精密青白雙重雷射瞄準線自高空收束
  let laserL = null, laserR = null;
  if (branch === 'b') {
    const lMat = glowMat(0x67e8f9, 0.78);
    laserL = new THREE.Mesh(VFX_GEO.cyl, lMat);
    laserR = new THREE.Mesh(VFX_GEO.cyl, lMat);
    laserL.scale.set(0.08, 20, 0.08); laserL.position.set(-1.6, 10, 0);
    laserR.scale.set(0.08, 20, 0.08); laserR.position.set(1.6, 10, 0);
    grp.add(laserL, laserR);
  }
  addFx(grp, dur, (f, k) => {
    const shrink = 1 - k * 0.78;
    innerRing.scale.setScalar(rad * shrink);
    crossA.rotation.z = k * Math.PI * 1.8;
    crossB.rotation.z = k * Math.PI * 1.8;
    crossA.scale.set(rad * 1.9 * shrink, 0.14, 1);
    crossB.scale.set(0.14, rad * 1.9 * shrink, 1);
    const pulse = 0.65 + Math.sin(k * Math.PI * 8) * 0.3;
    outerMat.opacity = 0.85 * pulse * (1 - k * 0.25);
    innerMat.opacity = 0.95 * (0.5 + 0.5 * k);
    if (laserL && laserR) {
      const off = (1 - k) * 2.0;
      laserL.position.x = -off; laserR.position.x = off;
      laserL.rotation.z = -off * 0.06; laserR.rotation.z = off * 0.06;
    }
  });
}

function spawnSkyOrbitalImpact(x, y, z, splash, branch, sub = false) {
  const rad = Math.max(2.2, splash || 3.4);
  const gy = Math.max(FLOOR_Y, y - 0.15) + 0.08;

  if (branch === 'a') {
    // 🔥 分支 A（集束轟炸）：天際斜落多枚橙紅／金黃高爆彈頭＋連鎖火球與橘紅衝擊波
    const count = sub ? 2 : 5;
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.5;
      const dist = i === 0 ? 0 : rad * (0.35 + Math.random() * 0.52);
      const tx = x + Math.cos(ang) * dist;
      const tz = z + Math.sin(ang) * dist;
      const delay = i * 0.045;
      const grp = new THREE.Group();
      const bodyMat = glowMat(0xfde047, 0.96);
      const tailMat = glowMat(0xf97316, 0.82);
      const warhead = new THREE.Mesh(VFX_GEO.cylSolid, bodyMat);
      warhead.scale.set(0.32, 1.3, 0.32); warhead.rotation.x = Math.PI;
      const tail = new THREE.Mesh(VFX_GEO.cyl, tailMat);
      tail.scale.set(0.26, 4.2, 0.26); tail.position.y = 2.4;
      grp.add(warhead, tail);
      const sx = tx + (Math.random() - 0.5) * 4.5, sz = tz + (Math.random() - 0.5) * 4.5;
      const sy = gy + 15.5;
      grp.position.set(sx, sy, sz);
      grp.lookAt(tx, gy, tz);
      grp.rotateX(-Math.PI / 2);
      let detonated = false;
      addFx(grp, 0.26 + delay, (f, k) => {
        const localT = f.t - delay;
        if (localT < 0) { f.mesh.visible = false; return; }
        f.mesh.visible = true;
        const p = Math.min(1, localT / 0.24);
        f.mesh.position.set(sx + (tx - sx) * p, sy + (gy - sy) * p, sz + (tz - sz) * p);
        if (p >= 0.95 && !detonated) {
          detonated = true;
          const fbMat = glowMat(i % 2 ? 0xf97316 : 0xfbbf24, 0.92);
          const fb = new THREE.Mesh(VFX_GEO.sphere, fbMat);
          fb.position.set(tx, gy + 0.55, tz);
          addFx(fb, 0.42, (ff, fk) => {
            const s = 0.5 + fk * (sub ? 1.5 : 2.2);
            ff.mesh.scale.set(s, s * 0.82, s);
            fbMat.opacity = 0.92 * (1 - fk);
          });
          shockRing(tx, gy, tz, i % 2 ? 0xef4444 : 0xf97316, 0.4, rad * (i === 0 ? 1.05 : 0.62), 0.44);
          burst(tx, gy + 0.6, tz, 0xf97316, sub ? 5 : 8, 6.2);
          burst(tx, gy + 0.9, tz, 0xfef08a, 4, 4.8);
          if (i === 0 && !sub) voxelBurst(tx, gy + 0.5, tz, 0x9a3412, 6);
        }
      });
    }
    return;
  }

  if (branch === 'b') {
    // ⚡ 分支 B（軌道精準）：巨型青白聚束軌道死光＋高速螺旋電漿環＋垂直電弧＋地面青白十字能量波
    const grp = new THREE.Group();
    grp.position.set(x, gy, z);
    const coreMat = glowMat(0xffffff, 0.98);
    const sheathMat = glowMat(0x22d3ee, 0.78);
    const ringMat = glowMat(0x67e8f9, 0.94);
    const core = new THREE.Mesh(VFX_GEO.cyl, coreMat);
    core.scale.set(sub ? 0.42 : 0.68, 22, sub ? 0.42 : 0.68); core.position.y = 11;
    const sheath = new THREE.Mesh(VFX_GEO.cyl, sheathMat);
    sheath.scale.set(sub ? 0.95 : 1.5, 22, sub ? 0.95 : 1.5); sheath.position.y = 11;
    const rings = [];
    for (let ri = 0; ri < 3; ri++) {
      const rn = new THREE.Mesh(VFX_GEO.torus, ringMat);
      rn.rotation.x = Math.PI / 2;
      rn.scale.setScalar((sub ? 1.0 : 1.55) + ri * 0.25);
      rn.position.y = 14 - ri * 4.5;
      grp.add(rn);
      rings.push(rn);
    }
    // 地面強烈青白十字能量波
    const crossMat = glowMat(0xe0f2fe, 0.95);
    const crA = new THREE.Mesh(VFX_GEO.plane, crossMat); crA.rotation.x = -Math.PI / 2; crA.position.y = 0.09;
    const crB = new THREE.Mesh(VFX_GEO.plane, crossMat); crB.rotation.x = -Math.PI / 2; crB.position.y = 0.1;
    grp.add(core, sheath, crA, crB);
    addFx(grp, 0.56, (f, k) => {
      const fade = 1 - k;
      const wCore = (sub ? 0.42 : 0.68) * (1.25 - k * 0.95);
      const wSheath = (sub ? 0.95 : 1.5) * (1.15 - k * 0.7);
      core.scale.set(Math.max(0.05, wCore), 22, Math.max(0.05, wCore));
      sheath.scale.set(Math.max(0.08, wSheath), 22, Math.max(0.08, wSheath));
      coreMat.opacity = 0.98 * fade;
      sheathMat.opacity = 0.78 * fade;
      ringMat.opacity = 0.94 * fade;
      for (let ri = 0; ri < rings.length; ri++) {
        rings[ri].position.y = Math.max(0.25, 16 - ri * 4.2 - k * 15);
        rings[ri].rotation.z += 0.25 * (ri % 2 ? -1 : 1);
      }
      const cLen = rad * (0.9 + k * 1.4);
      const cW = (sub ? 0.45 : 0.75) * fade;
      crA.scale.set(cLen, Math.max(0.05, cW), 1);
      crB.scale.set(Math.max(0.05, cW), cLen, 1);
      crossMat.opacity = 0.95 * fade;
    });
    // 垂直電弧閃電
    for (let li = 0; li < (sub ? 1 : 2); li++) {
      const pTop = { x: x + (Math.random() - 0.5) * 1.2, y: gy + 16, z: z + (Math.random() - 0.5) * 1.2 };
      const pMid = { x: x + (Math.random() - 0.5) * 2.2, y: gy + 8, z: z + (Math.random() - 0.5) * 2.2 };
      const pBot = { x, y: gy + 0.3, z };
      tracer(pTop, pMid, 0x67e8f9, 0.14, 0.26);
      tracer(pMid, pBot, 0xffffff, 0.1, 0.24);
    }
    shockRing(x, gy, z, 0x22d3ee, 0.5, rad * 1.15, 0.5);
    shockRing(x, gy + 0.05, z, 0xffffff, 0.3, rad * 0.78, 0.36);
    burst(x, gy + 0.6, z, 0x67e8f9, sub ? 6 : 12, 6.8);
    burst(x, gy + 1.0, z, 0xffffff, 6, 5.2);
    return;
  }

  // 🛰️ 原版天空砲：高空核心電漿束＋雙螺旋能量環＋流星拖尾＋多層衝擊波＋碎石火花
  const grp = new THREE.Group();
  grp.position.set(x, gy, z);
  const coreMat = glowMat(0xfef08a, 0.96);
  const outerMat = glowMat(0x38bdf8, 0.72);
  const spiralMat = glowMat(0xfb923c, 0.9);
  const core = new THREE.Mesh(VFX_GEO.cyl, coreMat);
  core.scale.set(0.48, 20, 0.48); core.position.y = 10;
  const outer = new THREE.Mesh(VFX_GEO.cyl, outerMat);
  outer.scale.set(1.08, 20, 1.08); outer.position.y = 10;
  const spA = new THREE.Mesh(VFX_GEO.torus, spiralMat); spA.rotation.x = Math.PI / 2; spA.scale.setScalar(1.35); spA.position.y = 12;
  const spB = new THREE.Mesh(VFX_GEO.torus, outerMat); spB.rotation.x = Math.PI / 2; spB.scale.setScalar(1.75); spB.position.y = 6;
  const blast = new THREE.Mesh(VFX_GEO.sphere, glowMat(0xf97316, 0.85));
  blast.position.y = 0.5;
  grp.add(core, outer, spA, spB, blast);
  addFx(grp, 0.54, (f, k) => {
    const fade = 1 - k;
    core.scale.set(Math.max(0.04, 0.48 * (1.2 - k * 0.95)), 20, Math.max(0.04, 0.48 * (1.2 - k * 0.95)));
    outer.scale.set(Math.max(0.08, 1.08 * (1.1 - k * 0.65)), 20, Math.max(0.08, 1.08 * (1.1 - k * 0.65)));
    coreMat.opacity = 0.96 * fade;
    outerMat.opacity = 0.72 * fade;
    spiralMat.opacity = 0.9 * fade;
    spA.position.y = Math.max(0.25, 13 - k * 14); spA.rotation.z += 0.22;
    spB.position.y = Math.max(0.35, 7 - k * 8); spB.rotation.z -= 0.18;
    const bs = 0.45 + k * 2.1;
    blast.scale.set(bs, bs * 0.75, bs);
    blast.material.opacity = 0.85 * fade;
  });
  shockRing(x, gy, z, 0x38bdf8, 0.5, rad * 1.08, 0.52);
  shockRing(x, gy + 0.05, z, 0xfbbf24, 0.35, rad * 0.72, 0.4);
  burst(x, gy + 0.5, z, 0xf97316, sub ? 6 : 11, 6.6);
  burst(x, gy + 1.4, z, 0x38bdf8, 6, 4.8);
  if (!sub) voxelBurst(x, gy + 0.4, z, 0x64748b, 6);
}

// 20261224c 全部 13 座塔 × 5 型態的體素攻擊／運作特效統一由此觸發
function vfxGroundY(tv, fallback) {
  if (tv && tv.group) return tv.group.position.y;
  return Number.isFinite(fallback) ? fallback : FLOOR_Y;
}
function vfxTowerTopY(tv) {
  if (!tv || !tv.group) return undefined;
  tv.group.updateMatrixWorld(true);
  _vfxBox.setFromObject(tv.group);
  return Number.isFinite(_vfxBox.max.y) ? _vfxBox.max.y : undefined;
}
const _vfxBox = new THREE.Box3();
function nearbyTowerPoints(tv, radius, n, excludeTypes) {
  const out = [];
  if (!tv) return out;
  const p = tv.group.position;
  const arr = [];
  for (const [id, o] of towerViews) {
    if (o === tv || (excludeTypes && excludeTypes.includes(o.type))) continue;
    const d = Math.hypot(o.group.position.x - p.x, o.group.position.z - p.z);
    if (d <= radius) arr.push({ d, o });
  }
  arr.sort((a, b) => a.d - b.d);
  for (const it of arr.slice(0, n)) out.push({ x: it.o.group.position.x, y: it.o.group.position.y + 1.6, z: it.o.group.position.z });
  return out;
}
function spawnAuxTowerVfx(type, tv, from, to, extra = {}) {
  const branch = extra.branch !== undefined ? extra.branch : (tv && tv.branch) || null;
  const gy = vfxGroundY(tv, from.y);
  return voxelVfx.spawnTowerAttack({
    type, branch, from, to: to || undefined,
    groundY: gy, topY: vfxTowerTopY(tv), dir: extra.dir, targets: extra.targets,
  });
}
function handleTowerShot(m) {
  audio.playSfx('towerShot', { towerType: m.towerType, branch: m.branch, pos: m.from, listener: camera.position });
  const tv = towerViews.get(m.towerId);
  if (tv && tv.glbModel) triggerGlbRecoil(tv);
  const br = m.branch || (tv && tv.branch) || null;
  // 20261224g 戰鬥機（mg C）：飛彈／槍口焰／尾煙必須從天上飛行中的戰機發出，不能從底下停機坪的砲口發出
  const isJetShot = m.towerType === 'mg' && (br === 'c' || (tv && tv.branch === 'c'));
  let from;
  if (isJetShot) {
    const jv = jetViews.get(m.towerId);
    if (jv) { const jp = jv.group.position; from = { x: jp.x, y: jp.y - 0.3, z: jp.z }; } // 優先用前端正在天上飛的戰機模型座標（機腹下方）
    else if (m.from && Number.isFinite(m.from.y)) from = { x: m.from.x, y: m.from.y, z: m.from.z }; // 其次用伺服器傳來的戰機空中座標
    else from = { x: m.from ? m.from.x : 0, y: FLOOR_Y + 4.1, z: m.from ? m.from.z : 0 };
  } else {
    from = (tv && m.towerType !== 'spikes' ? getTowerMuzzlePos(tv, m.to) : null) || m.from;
  }
  if (m.towerType === 'spikes' && tv) tv.spikePop = 1.0; // 保留地刺本體彈出動畫
  if (m.towerType === 'spikes') {
    spawnAuxTowerVfx('spikes', tv, { x: m.from.x, y: vfxGroundY(tv, m.from.y - 0.1), z: m.from.z }, null, { branch: br });
    return;
  }
  if (m.towerType === 'miner') {
    // 賞金雷射鑽（挖礦 C）戰鬥雷射
    spawnAuxTowerVfx('miner', tv, { x: (tv ? tv.group.position.x : m.from.x), y: vfxGroundY(tv, m.from.y), z: (tv ? tv.group.position.z : m.from.z) }, m.to, { branch: br || 'c' });
    return;
  }
  if (VFX_SUPPORTED_TYPES.includes(m.towerType)) {
    const gy = vfxGroundY(tv, Math.min(from.y, m.to.y) - 0.9);
    let targets;
    if (m.towerType === 'tesla') {
      // 連鎖分叉：取主目標附近最近的其他怪當作分叉目標（純視覺）
      const others = [];
      for (const mv of mobViews.values()) {
        const q = mv.group.position;
        if (Math.hypot(q.x - m.to.x, q.z - m.to.z) < 0.05) continue;
        const d = Math.hypot(q.x - m.to.x, q.z - m.to.z);
        if (d <= 4.5) others.push({ d, p: { x: q.x, y: q.y + 0.7, z: q.z } });
      }
      if (others.length) { others.sort((a, b) => a.d - b.d); targets = [{ ...m.to }, ...others.slice(0, 2).map((o) => o.p)]; }
    }
    // 20261224e 伺服器真飛行子彈：直接使用伺服器給的飛行時間（2 倍速時伺服器以 sdt 推進，前端同步縮短）
    const flightMs = Number.isFinite(m.flightMs) ? m.flightMs / (gameSpeed === 2 ? 2 : 1) : undefined;
    let fly = m.fly;
    if (Number.isFinite(flightMs) && m.towerType === 'sky_cannon') fly = flightMs / 1000;
    voxelVfx.spawnTowerAttack({ type: m.towerType, branch: br, from, to: m.to, splash: m.splash, fly, flightMs, groundY: gy, targets });
    return;
  }
  tracer(from, m.to, 0xffee58, 0.08, 0.08);
  burst(from.x, from.y, from.z, 0xffd54f, 2, 1.6);
}
const _barracksVfxLast = new Map(); // 同一座英雄塔短時間內多名士兵連擊時節流門前集結特效
function handleSoldierHit(m) {
  const sv = soldierViews.get(m.soldierId);
  if (sv) sv.swing = 1.0;
  const kind = m.kind || (sv && sv.kind) || 'barracks';
  const br = m.branch || (sv && sv.branch) || null;
  const tier = m.tier || (sv && sv.tier) || null;
  if (kind === 'barracks') {
    const home = sv && sv.towerId !== undefined ? towerViews.get(sv.towerId) : null;
    const sp = sv ? sv.group.position : null;
    const now = performance.now();
    const key = home ? 't' + sv.towerId : 's' + m.soldierId;
    if ((now - (_barracksVfxLast.get(key) || -1e9)) >= 220) {
      _barracksVfxLast.set(key, now);
      const base = home ? home.group.position : sp;
      if (base) {
        const from = { x: base.x, y: base.y, z: base.z };
        const dx = m.x - from.x, dz = m.z - from.z;
        spawnAuxTowerVfx('barracks', home, from, { x: m.x, y: m.y, z: m.z }, { branch: br || (home && home.branch) || null, dir: (Math.hypot(dx, dz) > 0.05 ? { x: dx, z: dz } : undefined) });
        return;
      }
    } else if (home || sp) {
      return; // 節流期間略過舊版爆點，避免疊加
    }
  }
  if (kind === 'summoner' && br === 'c' && sv) {
    // 召喚 C 秘法弓法團：遠程盟友攻擊 → 秘法箭
    const sp = sv.group.position;
    voxelVfx.spawnTowerAttack({ type: 'summoner', branch: 'c', from: { x: sp.x, y: sp.y, z: sp.z }, to: { x: m.x, y: m.y, z: m.z }, groundY: sp.y });
    return;
  }
  if (kind === 'barracks' && br === 'a') {
    burst(m.x, m.y, m.z, 0x60a5fa, 6, 3.0);
    burst(m.x, m.y + 0.2, m.z, 0xe0f2fe, 3, 2.2);
    spawnSoldierEvolveRing(m.x, m.y - 0.5, m.z, 0x38bdf8);
  } else if (kind === 'barracks' && br === 'b') {
    burst(m.x, m.y, m.z, 0xf43f5e, m.cleave ? 10 : 6, m.cleave ? 4.2 : 2.8);
    burst(m.x, m.y + 0.15, m.z, 0xfde047, m.cleave ? 7 : 3, 3.0);
    if (m.cleave) spawnSoldierEvolveRing(m.x, m.y - 0.45, m.z, 0xf97316);
  } else if (kind === 'summoner' && tier === 'paladin') {
    burst(m.x, m.y, m.z, 0xfde047, m.cleave ? 10 : 6, 3.5);
    burst(m.x, m.y + 0.2, m.z, 0xffffff, 4, 2.4);
    if (m.cleave) spawnSoldierEvolveRing(m.x, m.y - 0.45, m.z, 0xfde047);
  } else if (kind === 'summoner' && tier === 'blademaster') {
    burst(m.x, m.y, m.z, 0x38bdf8, 5, 2.8);
    burst(m.x, m.y + 0.15, m.z, 0xfde047, 4, 2.6);
  } else {
    burst(m.x, m.y, m.z, 0x93c5fd, 4, 2.2);
  }
}
// 光環塔／挖礦塔沒有固定開火事件：客戶端以低頻節奏播放「運作中」體素特效
const _auxAmbientNext = new Map();
function updateAuxTowerAmbientVfx(dt) {
  if (hub.phase !== 'combat' || gs.over) {
    if (_auxAmbientNext.size) _auxAmbientNext.clear();
    return;
  }
  const now = performance.now();
  for (const [id, tv] of towerViews) {
    if (tv.type !== 'aura' && tv.type !== 'miner') continue;
    let next = _auxAmbientNext.get(id);
    if (next === undefined) { _auxAmbientNext.set(id, now + 600 + Math.random() * 900); continue; }
    if (now < next) continue;
    const p = tv.group.position;
    if (tv.type === 'aura') {
      _auxAmbientNext.set(id, now + 3200);
      const allies = nearbyTowerPoints(tv, 7.5, tv.branch === 'd' ? 2 : 1, ['aura']);
      const to = allies[0] || { x: p.x, y: p.y + 1.6, z: p.z + 3 };
      voxelVfx.spawnTowerAttack({ type: 'aura', branch: tv.branch || null, from: { x: p.x, y: p.y + 1.4, z: p.z }, to, targets: allies.length >= 2 ? allies : undefined, groundY: p.y });
    } else {
      _auxAmbientNext.set(id, now + 2400);
      if (!tv.mineTarget) continue; // 沒鎖定金礦時不播放鑽探
      voxelVfx.spawnTowerAttack({ type: 'miner', branch: tv.branch || null, from: { x: p.x, y: p.y, z: p.z }, to: { x: tv.mineTarget.x, y: FLOOR_Y + 0.75, z: tv.mineTarget.z }, groundY: p.y, topY: vfxTowerTopY(tv) });
    }
  }
  if (_auxAmbientNext.size > towerViews.size + 8) for (const id of [..._auxAmbientNext.keys()]) if (!towerViews.has(id)) _auxAmbientNext.delete(id);
}
function handleGearFx(m) {
  if (m.kind === 'chain' && m.from && m.to) {
    tracer(m.from, m.to, 0xc084fc, 0.1, 0.16);
    const mid = { x: (m.from.x + m.to.x) / 2 + (Math.random() - 0.5) * 0.6, y: (m.from.y + m.to.y) / 2 + 0.4, z: (m.from.z + m.to.z) / 2 + (Math.random() - 0.5) * 0.6 };
    tracer(m.from, mid, 0xffffff, 0.05, 0.12); tracer(mid, m.to, 0xffffff, 0.05, 0.12);
    burst(m.to.x, m.to.y, m.to.z, 0xc084fc, 3, 2.8);
  } else if (m.kind === 'split' && m.from && m.to) {
    tracer(m.from, m.to, 0x38bdf8, 0.09, 0.12);
    burst(m.to.x, m.to.y, m.to.z, 0x38bdf8, 3, 2.2);
  } else if (m.kind === 'tesla' && m.from && m.to) {
    tracer(m.from, m.to, 0x22d3ee, 0.1, 0.16);
    const mid = { x: (m.from.x + m.to.x) / 2 + (Math.random() - 0.5) * 0.7, y: (m.from.y + m.to.y) / 2 + 0.35, z: (m.from.z + m.to.z) / 2 + (Math.random() - 0.5) * 0.7 };
    tracer(m.from, mid, 0xffffff, 0.04, 0.12); tracer(mid, m.to, 0xffffff, 0.04, 0.12);
    burst(m.to.x, m.to.y, m.to.z, 0x67e8f9, 3, 2.6);
  } else if (m.kind === 'shock') {
    burst(m.x, m.y, m.z, 0xfb923c, 7, 4.2);
  } else if (m.kind === 'freeze') {
    burst(m.x, m.y, m.z, 0x67e8f9, 6, 2.8);
  } else if (m.kind === 'thorns') {
    burst(m.x, m.y, m.z, 0xf87171, 5, 2.5);
  } else if (m.kind === 'charm_hit' && m.to) {
    burst(m.to.x, m.to.y, m.to.z, 0xf472b6, 5, 2.8);
  } else if (m.kind === 'combo') {
    try { audio.playComboSfx(m.comboId || 'frost_shatter'); } catch {}
    spawnComboReactionVfx(m.comboId || 'frost_shatter', m.x, m.y, m.z, m.color || '#38bdf8');
    showComboLabel(m.label || '屬性連攜!', m.x, m.y + 2.0, m.z, m.color || '#fde047', m.dmg || 0, !!m.auraBoosted);
  } else if (m.kind === 'orbital' && m.to) {
    audio.playSfx('skyImpact', { branch: m.branch || null, sub: !!m.sub });
    spawnSkyOrbitalImpact(m.to.x, m.to.y, m.to.z, m.splash || 3.4, m.branch || null, !!m.sub);
  } else if (m.kind === 'gold' || m.kind === 'gold_pop') {
    audio.playSfx('coin', { x: m.x, y: m.y, z: m.z, listener: camera.position }); // 20261223y 金幣掉落音
    floatText('+' + (m.amount || m.gold || 5) + 'G', m.x, m.y, m.z, '#fde047');
    burst(m.x, m.y, m.z, 0xfbbf24, 6, 3.2);
    for (let ci = 0; ci < (vfxReduced() ? 1 : 3); ci++) spawnJuiceCoin(m.x, m.y, m.z);
  } else if (m.kind === 'winter_snow') {
    // 🌨️ 寒冰塔 D 冬天塔全圖飄雪視覺提示
    audio.playSfx('freeze');
    showToast('🌨️ 冬天塔全圖寒潮降臨！全場怪物減速', 2.4);
    for (let i = 0; i < 42; i++) {
      const sx = (Math.random() - 0.5) * 44;
      const sz = (Math.random() - 0.5) * 44;
      const sy = FLOOR_Y + 4 + Math.random() * 7;
      burst(sx, sy, sz, 0xe0f2fe, 2, 1.8);
    }
  } else if (m.kind === 'time_bomb_boom' || m.kind === 'super_boom') {
    audio.playSfx('magmaSplit');
    burst(m.x, m.y, m.z, m.kind === 'super_boom' ? 0xfbbf24 : 0xef4444, 24, 7.5);
    burst(m.x, m.y + 0.3, m.z, 0xf97316, 16, 5.5);
    const rr = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.75, 24), new THREE.MeshBasicMaterial({ color: m.kind === 'super_boom' ? 0xfde047 : 0xf87171, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false }));
    rr.rotation.x = -Math.PI / 2; rr.position.set(m.x, FLOOR_Y + 0.14, m.z); scene.add(rr);
    spawnerFxRings.push({ mesh: rr, t: 0, dur: 0.5, max: m.splash || 3.8 });
  } else if (m.kind === 'acid_pool') {
    burst(m.x, m.y + 0.3, m.z, 0x84cc16, 16, 4.5);
  } else if (m.kind === 'drop_pod') {
    burst(m.x, m.y + 0.6, m.z, 0xef4444, 18, 5.5);
  }
}
// ---------- 20261229i 怪物打擊感：受擊閃白 / 依武器輕重頓幀震動 / 武器打擊音 / 打擊火花 / 擊殺碎裂 ----------
const HIT_FLASH_SEC = 0.08;
const _hitWhite = new THREE.Color(0xffffff);
const WEAPON_HIT_SFX = {
  wooden_stick: 'whStick', demon_cannon: 'whCannon', demon_bomb: 'whBomb', insect_staff: 'whStaff', insect_crossbow: 'whCrossbow',
  dragon_sword: 'whSword', dragon_shield: 'whShield', alien_amplifier: 'whAmp', alien_boomerang: 'whBoomerang', sky_bow: 'whBow', sky_spear: 'whSpear',
};
// 打擊火花顏色：魔焰橘紅、蟲群毒綠、古龍金、星界青紫、雲翼冰藍、木棒木屑棕
const WEAPON_SPARK_COLOR = {
  wooden_stick: 0xc9965a, demon_cannon: 0xff8a3d, demon_bomb: 0xff7a45, insect_staff: 0xa3e635, insect_crossbow: 0xbef264,
  dragon_sword: 0xf6cf4e, dragon_shield: 0xf6cf4e, alien_amplifier: 0xc4a6ff, alien_boomerang: 0x67e8f9, sky_bow: 0xbae6fd, sky_spear: 0xa5d8ff,
};
// 頓幀（秒）與鏡頭震動：輕 / 中 / 重
const HIT_TIER_STOP = [0.012, 0.03, 0.06];
const HIT_TIER_SHAKE = [0.0, 0.035, 0.11];
function isDescendantOf(o, root) { for (let q = o; q; q = q.parent) if (q === root) return true; return false; }
function prepareMobFlashMats(mv) {
  if (mv._flashSlots) return;
  const remap = new Map();
  const slots = [];
  mv.group.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    if (mv.bar && isDescendantOf(o, mv.bar)) return;
    if (o === mv.shieldDome || o === mv.shadowDisc) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    if (mats.some((mm) => mm && mm.wireframe)) return;
    const out = mats.map((mat) => {
      if (!mat || (!mat.color && !mat.emissive)) return mat;
      let use = mat;
      if (mat.userData && mat.userData.shared && !mat.userData.hitFlashClone) {
        // 種族／新怪物材質是全域共用快取：先複製一份給這隻怪，閃白才不會影響其他怪，也不會改壞快取
        if (!remap.has(mat)) { const c = mat.clone(); c.userData = { ...(mat.userData || {}) }; delete c.userData.shared; c.userData.hitFlashClone = true; remap.set(mat, c); }
        use = remap.get(mat);
      }
      if (!slots.some((sl) => sl.mat === use)) slots.push({ mat: use, color: use.color ? use.color.getHex() : null, emissive: use.emissive ? use.emissive.getHex() : null, ei: use.emissiveIntensity });
      return use;
    });
    o.material = Array.isArray(o.material) ? out : out[0];
  });
  if (mv.emissiveMats && remap.size) mv.emissiveMats = mv.emissiveMats.map((mm) => remap.get(mm) || mm);
  mv._flashSlots = slots;
}
function triggerMobHitFlash(mv) {
  if (!mv || vfxOff()) return;
  prepareMobFlashMats(mv);
  mv.hitFlash = HIT_FLASH_SEC;
}
function updateMobHitFlash(mv, dt) {
  const slots = mv._flashSlots;
  if (!slots) return;
  if (mv.hitFlash > 0) {
    mv.hitFlash = Math.max(0, mv.hitFlash - dt);
    const k = mv.hitFlash > 0 ? Math.min(1, 0.35 + 0.65 * (mv.hitFlash / HIT_FLASH_SEC)) : 0;
    if (k > 0) {
      for (const sl of slots) {
        if (sl.mat.color && sl.color != null) { sl.mat.color.setHex(sl.color); sl.mat.color.lerp(_hitWhite, 0.8 * k); }
        if (sl.mat.emissive) { sl.mat.emissive.setHex(0xffffff); sl.mat.emissiveIntensity = 0.25 + 0.55 * k; }
      }
      mv._flashOn = true;
      return;
    }
  }
  if (mv._flashOn) {
    mv._flashOn = false;
    for (const sl of slots) {
      if (sl.mat.color && sl.color != null) sl.mat.color.setHex(sl.color);
      if (sl.mat.emissive && sl.emissive != null) { sl.mat.emissive.setHex(sl.emissive); sl.mat.emissiveIntensity = sl.ei; }
    }
    mv.lastTint = 0; // 無狀態時保留原本發光色；有狀態時下一步會重新套用染色
  }
}
function applyWeaponHitImpact(m) {
  if (!m.wk || String(m.by) !== String(me.id)) return;
  if (vfxOff()) return;
  const tier = Math.max(0, Math.min(2, m.wt | 0));
  let stop = HIT_TIER_STOP[tier];
  if (m.crit && tier < 2) stop = Math.max(stop, 0.03);
  if (vfxReduced()) stop *= 0.5;
  if (stop > 0) hitstopLeft = Math.max(hitstopLeft, Math.min(0.07, stop));
  const shake = HIT_TIER_SHAKE[tier];
  if (shake > 0 && !vfxReduced()) {
    const dist = Math.hypot((m.x || 0) - me.pos.x, (m.z || 0) - me.pos.z);
    const atten = Math.max(0.35, 1 - dist / 46);
    camShake = Math.min(0.22, Math.max(camShake, shake * atten));
  }
}
// 打擊火花：專用小物件池（上限 72），沿攻擊反方向少量噴出
const HIT_SPARK_MAX = 72;
const hitSparks = [];
let hitSparkCursor = 0;
const hitSparkGeo = new THREE.BoxGeometry(0.13, 0.13, 0.13);
sharedGeos.add(hitSparkGeo);
function spawnHitSparks(m, tier) {
  if (vfxOff()) return;
  let count = tier >= 2 ? 7 : tier === 1 ? 5 : 4;
  if (settings.quality === 'low') count = Math.max(2, Math.ceil(count / 2));
  if (vfxReduced()) count = Math.max(1, Math.round(count * 0.4));
  const col = WEAPON_SPARK_COLOR[m.wk] ?? 0xffffff;
  const mat = sharedLambert(col);
  let bx = 0, bz = 0;
  if (m.sx !== undefined && m.sz !== undefined) { bx = m.x - m.sx; bz = m.z - m.sz; const l = Math.hypot(bx, bz); if (l > 0.01) { bx /= l; bz /= l; } else { bx = 0; bz = 0; } }
  const y = (m.y ?? FLOOR_Y) - 0.2;
  for (let i = 0; i < count; i++) {
    let p = null;
    for (let j = 0; j < hitSparks.length; j++) if (!hitSparks[j].active) { p = hitSparks[j]; break; }
    if (!p) {
      if (hitSparks.length >= HIT_SPARK_MAX) p = hitSparks[(hitSparkCursor = (hitSparkCursor + 1) % hitSparks.length)];
      else { const mesh = new THREE.Mesh(hitSparkGeo, mat); mesh.castShadow = false; mesh.receiveShadow = false; scene.add(mesh); p = { m: mesh, v: new THREE.Vector3(), life: 0, active: false }; hitSparks.push(p); }
    }
    p.m.material = mat;
    p.m.visible = true; p.active = true;
    p.m.position.set(m.x + (Math.random() - 0.5) * 0.3, y + (Math.random() - 0.5) * 0.3, m.z + (Math.random() - 0.5) * 0.3);
    p.m.rotation.set(Math.random() * 3, Math.random() * 3, 0);
    p.base = 0.7 + Math.random() * 0.6 + tier * 0.15;
    p.m.scale.setScalar(p.base);
    const a = Math.random() * Math.PI * 2, sp = 1.6 + Math.random() * 2.2 + tier * 0.6;
    p.v.set(Math.cos(a) * sp + bx * 2.2, 1.6 + Math.random() * 2.0, Math.sin(a) * sp + bz * 2.2);
    p.life = 0.26 + Math.random() * 0.1;
    p.maxLife = p.life;
  }
}
function updateHitSparks(dt) {
  for (const p of hitSparks) {
    if (!p.active) continue;
    p.life -= dt;
    if (p.life <= 0) { p.active = false; p.m.visible = false; continue; }
    p.v.y -= 14 * dt;
    p.m.position.addScaledVector(p.v, dt);
    p.m.rotation.x += dt * 9;
    p.m.scale.setScalar(p.base * Math.max(0.05, p.life / p.maxLife));
  }
}
function handleHit(m) {
  const mv = mobViews.get(m.mobId);
  // 🛡️ 20261228a 護盾破裂：護盾歸零時播放清脆碎裂聲
  let shieldBroke = false;
  if (mv) {
    if (m.shield !== undefined) { shieldBroke = (mv.lastShield || 0) > 0 && m.shield <= 0; mv.lastShield = m.shield; }
    else if (m.fx === 'shield') { /* 仍有護盾 */ }
    else if ((mv.lastShield || 0) > 0) { shieldBroke = true; mv.lastShield = 0; }
  }
  const wpnSfx = !shieldBroke && m.wk ? WEAPON_HIT_SFX[m.wk] : null;
  if (wpnSfx) audio.playSfx(wpnSfx, { x: m.x, y: m.y, z: m.z, listener: camera.position, heavy: (m.wt | 0) >= 2 });
  else audio.playSfx(shieldBroke ? 'shieldBreak' : m.crit ? 'headshot' : 'hit', { x: m.x, y: m.y, z: m.z, listener: camera.position });
  if (mv) {
    // 20261228a 受擊改為壓扁回彈，不再整隻閃白
    mv.squash = 1;
    mv.recoilTilt = 1;
    if (m.fx !== 'dodge' && (m.dmg || 0) > 0) triggerMobHitFlash(mv);
  }
  if (m.by === me.id || (typeof m.by === 'string' && m.by === me.id)) {
    if (m.crit) { triggerHitstop(0.03); addCameraShake(0.05, m.x, m.z); }
  }
  const fxColor = m.fx === 'chain' ? '#e040fb' : m.fx === 'split' ? '#38bdf8' : m.fx === 'thorns' ? '#fb7185' : null;
  floatText((m.crit ? '💥 ' : '') + m.dmg, m.x, m.y + 0.4, m.z, m.crit ? '#ffd21f' : (fxColor || '#ffffff'), !!m.crit, true);
  if (m.wk && m.fx !== 'dodge') { spawnHitSparks(m, Math.max(0, Math.min(2, m.wt | 0))); applyWeaponHitImpact(m); }
  else burst(m.x, m.y - 0.4, m.z, mv ? mobColor(mv.kind) : 0xc026d3, 3, 2.6);
}
function handleSpawnerFx(m) {
  const x = m.x, y = m.y, z = m.z;
  switch (m.fx) {
    case 'split': audio.playSfx('magmaSplit'); burst(x, y, z, 0xf97316, 16, 5); voxelBurst(x, y, z, 0x7f1d1d, 6); break;
    case 'explode': audio.playSfx('magmaSplit'); burst(x, y, z, 0xfbbf24, 30, 9); burst(x, y, z, 0xef4444, 20, 6); addCameraShake(0.25);
      { const ring = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.7, 28), new THREE.MeshBasicMaterial({ color: 0xfdba74, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }));
        ring.rotation.x = -Math.PI / 2; ring.position.set(x, y + 0.1, z); scene.add(ring); spawnerFxRings.push({ mesh: ring, t: 0, dur: 0.55, max: 4.2 }); }
      break;
    case 'sparks': burst(x, y, z, 0xfb923c, 7, 4); break;
    case 'hound_dash': burst(x, y, z, 0xef4444, 6, 3); break;
    case 'dodge': burst(x, y, z, 0xe0f2fe, 8, 3); floatText('閃避', x, y + 0.8, z, '#e0f2fe'); break;
    case 'zephyr': burst(x, y, z, 0xa5f3fc, 12, 4); break;
    case 'pyro': burst(x, y, z, 0xf97316, 12, 4); break;
    case 'seraph': burst(x, y, z, 0xfde68a, 12, 3); break;
    case 'sovereign': burst(x, y, z, 0x7dd3fc, 24, 6); break;
    case 'overlord': burst(x, y, z, 0xff5722, 26, 7); audio.playSfx('magmaSpireAwake'); break;
  }
}
const spawnerFxRings = [];
function updateSpawnerFxRings(dt) {
  for (let i = spawnerFxRings.length - 1; i >= 0; i--) {
    const r = spawnerFxRings[i]; r.t += dt;
    const k = Math.min(1, r.t / r.dur);
    r.mesh.scale.setScalar(1 + k * r.max);
    r.mesh.material.opacity = 0.85 * (1 - k);
    if (k >= 1) { scene.remove(r.mesh); r.mesh.geometry.dispose(); r.mesh.material.dispose(); spawnerFxRings.splice(i, 1); }
  }
}
function handleMobDied(m) {
  audio.playSfx('mobDeath', { x: m.x, y: m.y, z: m.z, listener: camera.position });
  if (m.kind === 'magma_slime') audio.playSfx('magmaSplit');
  const mv = mobViews.get(m.mobId);
  if (mv) { mv.alive = false; mv.group.visible = false; }
  { const isBossDeath = !!(BOSS_DEFS[m.kind] || NEW_BOSS_UI[m.kind]);
    deathShatter(m.x, m.y + 0.4, m.z, mobColor(m.kind), isBossDeath, mv);
    if (isBossDeath) { triggerHitstop(0.035); addCameraShake(0.09, m.x, m.z); } }
  if (m.gold > 0) floatText('+' + m.gold + 'G', m.x, m.y + 1.6, m.z, '#ffd54f');
  if (m.by === me.id) { me.kills = m.kills; $('killsText').textContent = me.kills; }
}

// 玩家顏色點綴＋釘選 3 枚代表勳章：名牌文字用玩家顏色
function applyPlayerColorTag(av, color, pinnedMedals = null) {
  const hex = validPlayerColor(color) || av?.colorTag || '#ffffff';
  const medalTxt = formatPinnedMedalsText(pinnedMedals);
  const sig = hex + '|' + medalTxt;
  if (!av || av.colorTagSig === sig) return;
  av.colorTag = hex;
  av.colorTagSig = sig;
  const old = av.label;
  const labelText = medalTxt ? (medalTxt + ' ' + av.name) : av.name;
  const lb = makeCapsuleLabel(labelText, hex);
  lb.position.copy(old.position); lb.scale.copy(old.scale); lb.visible = old.visible;
  av.group.remove(old); disposeSprite(old);
  av.group.add(lb); av.label = lb;
}
function upsertRemote(p) {
  let r = remotes.get(p.id);
  if (!r) {
    r = { id: p.id, name: p.name || '玩家', account: !!p.account, color: p.color || '', avatar: makePlayer(p.name, p.id, false), target: new THREE.Vector3(p.x, p.y, p.z), yaw: p.yaw, weapon: p.weapon, moving: false };
    buildPlayerMesh(r.avatar, p.skin || 'default', p.appearance);
    setAvatarClass(r.avatar, p.playerClass); setWeaponVisible(r.avatar, p.weapon);
    r.avatar.group.position.set(p.x, Math.max(p.y, heightAt(p.x, p.z)), p.z);
    remotes.set(p.id, r);
  }
  r.moving = r.target.distanceTo(_tmpRemotePos.set(p.x, p.y, p.z)) > 0.02; // 20261229k 效能：不再每次 state 都 new Vector3
  r.target.set(p.x, p.y, p.z);
  r.name = p.name || r.name || '玩家';
  r.account = !!p.account;
  if (p.color) r.color = p.color;
  r.yaw = p.yaw;
  if (r.weapon !== p.weapon) { r.weapon = p.weapon; setWeaponVisible(r.avatar, p.weapon); }
  if (p.playerClass && r.avatar.playerClass !== p.playerClass) setAvatarClass(r.avatar, p.playerClass);
  r.avatar.group.visible = p.hp > 0;
  if (p.equippedSkins) applyAvatarWeaponSkins(r.avatar, p.equippedSkins);
  if (p.mounted) { const b = ensureMountMesh(r.avatar, p.mountId || 'sky_bird'); b.group.visible = true; }
  else if (r.avatar.bird) r.avatar.bird.group.visible = false;
  r.mounted = !!p.mounted;
  if (Array.isArray(p.pinnedMedals)) r.pinnedMedals = p.pinnedMedals;
  applyPlayerColorTag(r.avatar, p.color, r.pinnedMedals);
  return r;
}

function upsertMob(m) {
  let mv = mobViews.get(m.id);
  if (!mv) {
    mv = makeMob(m);
    mv.group.position.set(m.x, m.y, m.z);
    mobViews.set(m.id, mv);
  }
  mv.target.set(m.x, m.y, m.z);
  mv.yaw = m.yaw;
  mv.alive = m.alive !== false;
  mv.slowed = !!m.slowed;
  if (!!m.tailRush !== !!mv.tailRush) {
    mv.tailRush = !!m.tailRush;
    if (mv.tailRush && !mv.rushLabel) { mv.rushLabel = makeCapsuleLabel('🏃 急行', '#fde047'); mv.rushLabel.position.y = (mv.boss ? 4.2 : 2.3); mv.rushLabel.scale.set(1.3, 0.4, 1); mv.group.add(mv.rushLabel); }
    if (mv.rushLabel) mv.rushLabel.visible = mv.tailRush;
  }
  mv.rooted = !!m.rooted;
  if ((m.bombs || 0) > 0 && !mv.bombMesh) {
    const bm = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 0.38), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    bm.position.set(0, 1.85, 0);
    mv.group.add(bm);
    mv.bombMesh = bm;
  } else if (!(m.bombs > 0) && mv.bombMesh) {
    mv.group.remove(mv.bombMesh);
    mv.bombMesh = null;
  }
  if (mv.bombMesh) {
    const blink = Math.sin(performance.now() * 0.025) > 0;
    mv.bombMesh.material.color.setHex(blink ? 0xfef08a : 0xef4444);
  }
  if (mv.rooted) ensureMobRootFx(mv).visible = true;
  mv.frozen = !!m.frozen;
  mv.burn = !!m.burning || !!m.burn; mv.poison = !!m.poison;
  mv.shocked = !!m.shocked;
  mv.weakpoint = !!m.weakpoint;
  mv.feared = !!m.feared;
  mv.psychic = !!m.psychic;
  mv.corroded = !!m.corroded;
  mv.charmed = !!m.charmed; mv.attacking = !!m.attacking;
  mv.shield = m.shield || 0; mv.shieldMax = m.shieldMax || 0;
  if (mv.newMob || (mv.boss && isNewBossKindClient(mv.kind))) { mv.rage = !!m.rage; mv.dash = !!m.dash; mv.hasted = !!m.hasted; }
  if (mv.boss && mv.extra && mv.extra.dome) mv.extra.dome.visible = mv.shield > 0;
  if (mv.shieldDome) mv.shieldDome.visible = mv.shield > 0;
  if (mv.racialMob) {
    mv.altitudeState = m.altitudeState || null;
    mv.burrowed = !!m.burrowed;
    if (mv.body) {
      mv.body.position.y = mv.burrowed ? -0.68 : 0;
      mv.body.rotation.x = mv.altitudeState === 'low' ? 0.22 : 0;
    }
    if (mv.shadowDisc) {
      mv.shadowDisc.position.y = FLOOR_Y + 0.05 - (mv.group.position.y || FLOOR_Y);
      const sc = mv.altitudeState === 'low' ? 1.15 : 0.72;
      mv.shadowDisc.scale.set(sc, sc, 1);
    }
  }
  mv.group.visible = m.alive;
  const ratio = Math.max(0, m.hp / m.maxHp);
  const shRatio = mv.shieldMax > 0 && mv.shield > 0 ? mv.shield / mv.shieldMax : 0;
  updateHpBar(mv.bar, ratio, mv.charmed ? 0xe879f9 : mv.frozen ? 0x38bdf8 : mv.slowed ? 0x38bdf8 : ratio > 0.5 ? 0x4ade80 : ratio > 0.25 ? 0xfacc15 : 0xef4444, shRatio);
  updateMobAttrBadges(mv);
  return mv;
}

// ---------------- HUD ----------------
let msgTimer = 0;
function showMsg(t, ms = 2500, welcome = false) { const el = $('msg'); el.textContent = t; el.classList.remove('welcomeMsg', 'msgOut'); void el.offsetWidth; el.classList.toggle('welcomeMsg', !!welcome); clearTimeout(msgTimer); clearTimeout(msgFadeTimer); if (welcome) msgFadeTimer = setTimeout(() => el.classList.add('msgOut'), Math.max(0, ms - 600)); msgTimer = setTimeout(() => { el.textContent = ''; el.classList.remove('welcomeMsg', 'msgOut'); }, ms); }
let msgFadeTimer = 0;
function updateHud() {
  const mx = me.maxHp || 100;
  $('hpFill').style.width = Math.max(0, Math.min(100, me.hp / mx * 100)) + '%';
  $('hpText').textContent = me.hp + (mx !== 100 ? '/' + mx : '');
  const gd = WEAPON_DEFS[me.gunType] || WEAPON_DEFS.rifle;
  const rc = (lv) => (lv >= 2 ? RARITIES[lv].color : '#ffffff');
  { const ew = myEquippedWeapon(); $('weaponText').textContent = me.weapon === 'hammer' ? '升級錘' : ew.name; }
  $('killsText').textContent = me.kills;
  $('goldText').textContent = me.gold; syncMerchantShopGold();
  updateHotbar();
}

// ---------- 戰鬥快捷列（圖示） ----------
let hotSig = '';
const HAMMER_SVG = '<svg viewBox="0 0 32 32" width="30" height="30"><rect x="14" y="9" width="4" height="20" rx="1.5" fill="#a16207" transform="rotate(0 16 16)"/><rect x="5" y="4" width="22" height="9" rx="2" fill="#cbd5e1" stroke="#475569" stroke-width="1.5"/><rect x="4" y="3.5" width="4" height="10" rx="1" fill="#f59e0b"/><rect x="24" y="3.5" width="4" height="10" rx="1" fill="#f59e0b"/><path d="M16 6v5M13.5 8.5h5" stroke="#16a34a" stroke-width="1.8"/></svg>';
function updateHotbar() {
  const gEl = $('slotGun'); if (!gEl) return;
  const invN = inv.items.length;
  const ew = myEquippedWeapon();
  const wd = PLANT_WEAPON_DEFS[ew.weaponKey] || PLANT_WEAPON_DEFS[STARTER_WEAPON_KEY];
  const rDef = WEAPON_RARITIES[ew.rarity] || WEAPON_RARITIES.common;
  const lv = ew.level || 1;
  const appKey = ew.appearanceKey || ew.weaponKey || STARTER_WEAPON_KEY;
  const now = performance.now();
  const cdEnd = me.weaponCdEnd || 0;
  const cdTotal = me.weaponCdTotal || (wd.cd * 1000);
  const cdLeft = Math.max(0, cdEnd - now);
  const cdPct = cdLeft > 0 ? Math.min(1, cdLeft / cdTotal) : 0;
  const chPct = (me._weaponChargeStart > 0 && wd.chargeable) ? Math.min(100, Math.round((now - me._weaponChargeStart) / 6.5)) : 0;
  const sig = [me.weapon, ew.weaponKey, appKey, ew.rarity, lv, Math.ceil(cdLeft / 100), chPct, invN, gameSpeed, buildMode, me.gold].join('|');
  updateClassCdBar(cdPct, cdLeft);
  if (sig === hotSig) return;
  hotSig = sig;
  const gIco = '<img class="px-ico px-ico-lg wpPxIco" style="image-rendering:pixelated" src="/ui/weapons/' + esc(appKey) + '.png" alt="" />';
  if (gEl.dataset.icoSig !== gIco) { $('slotGunIco').innerHTML = gIco; gEl.dataset.icoSig = gIco; }
  const ucIco = $('uiClassIco');
  if (ucIco && ucIco.dataset.wp !== appKey) { ucIco.innerHTML = '<img class="px-ico wpPxIco" style="image-rendering:pixelated" src="/ui/weapons/' + esc(appKey) + '.png" alt="" />'; ucIco.dataset.wp = appKey; }
  const ucName = $('uiClassName');
  if (ucName) ucName.textContent = wd.name + ' Lv.' + lv;
  const bIco = HAMMER_SVG;
  if ($('slotBlade').dataset.icoSig !== bIco) { $('slotBladeIco').innerHTML = bIco; $('slotBlade').dataset.icoSig = bIco; }
  gEl.style.setProperty('--rc', rDef.color);
  $('slotBlade').style.setProperty('--rc', '#fbbf24');
  $('slotGunLv').textContent = wd.name + ' Lv' + lv;
  $('slotGunAmmo').textContent = chPct > 0 ? ('蓄力 ' + chPct + '%') : (cdLeft > 0 ? (cdLeft / 1000).toFixed(1) + 's' : '');
  $('slotBladeLv').textContent = '升級錘';
  gEl.title = wd.name + '（' + rDef.name + '・' + wd.categoryName + '）[1]：' + wd.skillDesc;
  $('slotBlade').title = '敲擊升級錘 [2]：對準防禦塔按左鍵直接升級（Lv.3 未選分支時會跳出分支選擇）';
  gEl.classList.toggle('active', !buildMode && me.weapon !== 'hammer');
  $('slotBlade').classList.toggle('active', !buildMode && me.weapon === 'hammer');
  const c = $('slotInvCount'); c.textContent = invN; c.classList.toggle('zero', invN === 0);
  const sp = $('slotSpeedIco'); const fast = gameSpeed === 2;
  if (sp.dataset.fast !== String(fast)) { sp.innerHTML = icon('speed', { fast }); sp.dataset.fast = String(fast); }
}
function hotSigTick() { if (me.id) { updateHotbar(); const hb = $('hubClassBtn'); if (hb) hb.classList.toggle('hidden', !(hub.phase === 'hub' && !lobbyOpen && !settingsOpen)); } }
let _lastCdH = '', _lastCdOn = false;
function updateClassCdBar(pct, left) {
  const bar = $('slotGunCd'); if (!bar) return;
  const h = (pct * 100).toFixed(1) + '%';
  const on = left > 0;
  if (h !== _lastCdH) { bar.style.height = h; _lastCdH = h; }
  if (on !== _lastCdOn) { bar.parentElement.classList.toggle('cooling', on); _lastCdOn = on; }
}
// 快捷列點擊（滑鼠未鎖定時可用）
for (const btn of document.querySelectorAll('#hotbar .slot, #buildBar .bslot')) {
  btn.addEventListener('mousedown', (e) => e.stopPropagation());
  btn.addEventListener('click', (e) => {
    e.stopPropagation(); e.preventDefault();
    btn.blur();
    if (!me.id || settingsOpen) return;
    const h = btn.dataset.hot;
    if (h === 'gun' && !buildMode) setLocalWeapon('class');
    else if (h === 'blade' && !buildMode) setLocalWeapon('hammer');
    else if (h === 'build') setBuildMode(!buildMode);
    else if (h === 'inv') toggleInventory();
    else if (h === 'clsup') openClassUpgrade();
    if (btn.dataset.build && buildMode) { buildType = btn.dataset.build; buildHold = false; updateBuildBar(); }
  });
}
$('buildExitBtn').addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); $('buildExitBtn').blur(); if (buildMode) setBuildMode(false); });
const helpBtn = $('helpBtn'), helpPop = $('helpPop');
helpBtn.addEventListener('mousedown', (e) => e.stopPropagation());
helpBtn.addEventListener('click', (e) => { e.stopPropagation(); helpPop.classList.toggle('hidden'); helpBtn.classList.toggle('on', !helpPop.classList.contains('hidden')); helpBtn.blur(); });

// ---------- 鑽石 / 科技樹 / 造型（大廳資料）----------
const meta = { redDiamonds: 0, marketCoins: 0, pendingMarketEarnings: 0, playerColor: '', ownedMounts: [], equippedMount: '', mailbox: [], diamonds: 0, techTree: {}, skin: 'default', ownedSkins: ['default'], appearance: normalizeAppearance({}), towerLoadout: [...DEFAULT_LOADOUT], activeLoadout: [...DEFAULT_LOADOUT], towerGearBag: [], towerGearEquipped: {}, towerBranchStats: normalizeTowerBranchStats({}), towerBranchUnlocked: normalizeTowerBranchUnlocked({}), towerBranchLoadout: normalizeTowerBranchLoadout({}), loggedIn: false };
let selectedGearTower = 'mg';
let gearBagOnlyTower = true; // 鐵匠鋪裝備庫：預設只顯示目前選取的塔可用的裝備（本塔專屬＋舊版通用）
let convertingLegacyGearId = null;
let newestBossId = 0;
function updateDiamondUI() {
  const d = meta.diamonds || 0;
  if ($('diamondText')) $('diamondText').textContent = d;
  if ($('lobbyDiaText')) $('lobbyDiaText').textContent = d;
  updateRedDiamondUI();
  updateMarketCoinUI();
  updateShopHeader();
}
function updateRedDiamondUI() {
  const r = Math.max(0, Math.round(Number(meta.redDiamonds) || 0)).toLocaleString('en-US');
  if ($('redDiamondText')) $('redDiamondText').textContent = r;
  if ($('lobbyRedDiaText')) $('lobbyRedDiaText').textContent = r;
}
function updateMarketCoinUI() {
  const mc = Math.max(0, Math.round(Number(meta.marketCoins) || 0)).toLocaleString('en-US');
  if ($('marketCoinText')) $('marketCoinText').textContent = mc;
  if ($('mktCoinBalance')) $('mktCoinBalance').textContent = mc;
  const pend = Math.max(0, Math.round(Number(meta.pendingMarketEarnings) || 0));
  const badge = $('hudMarketBadge');
  if (badge) {
    badge.textContent = pend > 999 ? '999+' : String(pend);
    badge.classList.toggle('hidden', pend <= 0);
  }
  const tabBadge = $('mktTabBadge');
  if (tabBadge) {
    tabBadge.textContent = pend > 999 ? '999+' : String(pend);
    tabBadge.classList.toggle('hidden', pend <= 0);
  }
  const mktBtn = $('hudMarketBtn');
  if (mktBtn) {
    const inHub = hub.phase === 'hub';
    mktBtn.classList.toggle('hidden', !inHub);
    mktBtn.disabled = !inHub;
  }
  const pcBtn = $('hudPlantCoreBtn');
  if (pcBtn) {
    const inHub = hub.phase === 'hub';
    pcBtn.classList.toggle('hidden', !inHub);
    pcBtn.disabled = !inHub;
  }
}
function normalizeClientTowerMeta(raw) {
  if (!raw || typeof raw !== 'object') return meta.towerMeta || {};
  const base = normalizeTowerMeta(raw);
  const out = {};
  for (const tk of LOADOUT_TOWERS) {
    const src = raw[tk];
    const exp = Math.max(0, Number(src && src.exp !== undefined ? src.exp : (base[tk] && base[tk].exp) || 0) || 0);
    const techNodes = sanitizeTowerTechNodes(tk, src && src.techNodes);
    const spent = towerTechSpentCost(tk, techNodes);
    const computed = towerMetaInfo(exp, spent);
    out[tk] = (src && typeof src.level === 'number' && typeof src.availableTechPoints === 'number')
      ? { ...computed, ...src, techNodes, spent }
      : { ...computed, techNodes, spent };
  }
  return out;
}
function getTowerMetaEntry(tk) {
  const src = meta.towerMeta && meta.towerMeta[tk];
  if (src && typeof src.level === 'number') {
    const nodes = sanitizeTowerTechNodes(tk, src.techNodes);
    const spent = towerTechSpentCost(tk, nodes);
    const total = src.totalTechPoints !== undefined ? src.totalTechPoints : Math.max(0, src.level - 1);
    const avail = Math.max(0, src.availableTechPoints !== undefined ? src.availableTechPoints : total - spent);
    return { ...src, techNodes: nodes, spent, avail };
  }
  const exp = Math.max(0, Number(src && src.exp) || 0);
  const nodes = sanitizeTowerTechNodes(tk, src && src.techNodes);
  const spent = towerTechSpentCost(tk, nodes);
  const info = towerMetaInfo(exp, spent);
  return { ...info, techNodes: nodes, spent, avail: Math.max(0, info.availableTechPoints || 0) };
}
function computeTotalUnspentTowerTechPoints() {
  let sum = 0;
  for (const tk of LOADOUT_TOWERS) sum += getTowerMetaEntry(tk).avail;
  return sum;
}
function updateTowerTechTabBadge() {
  const badge = $('towerTechTabBadge');
  if (!badge) return;
  const total = computeTotalUnspentTowerTechPoints();
  badge.textContent = String(total);
  badge.classList.toggle('hidden', total <= 0);
}
function applyMeta(m) {
  if (!m) return;
  if (m.playerColor !== undefined) meta.playerColor = resolvePlayerColor(m.playerColor, meta.username || '');
  if (Array.isArray(m.mailbox)) { meta.mailbox = m.mailbox; updateMailBadges(); if (lobbyOpen) renderMailPane(); }
  if (m.ownedMounts !== undefined) meta.ownedMounts = normalizeOwnedMounts(m.ownedMounts);
  if (m.equippedMount !== undefined) meta.equippedMount = m.equippedMount || '';
  if (m.clearedStages) hub.cleared = normalizeClearedStages(m.clearedStages);
  if (m.diamonds !== undefined) meta.diamonds = m.diamonds || 0;
  if (m.redDiamonds !== undefined) meta.redDiamonds = Math.max(0, Math.round(Number(m.redDiamonds) || 0));
  if (m.marketCoins !== undefined) meta.marketCoins = Math.max(0, Math.round(Number(m.marketCoins) || 0));
  if (m.pendingMarketEarnings !== undefined) meta.pendingMarketEarnings = Math.max(0, Math.round(Number(m.pendingMarketEarnings) || 0));
  if (m.materials !== undefined) meta.materials = m.materials || {};
  if (m.magicCores !== undefined) meta.magicCores = m.magicCores || {};
  if (m.corePity !== undefined) meta.corePity = Math.max(0, Number(m.corePity) || 0);
  if (Array.isArray(m.plantCores)) meta.plantCores = m.plantCores;
  if (m.equippedPlantCoreId !== undefined) meta.equippedPlantCoreId = m.equippedPlantCoreId || '';
  if (m.towerPlantCores !== undefined) meta.towerPlantCores = normalizeTowerPlantCores(m.towerPlantCores, meta.plantCores || [], meta.equippedPlantCoreId || '');
  if (m.bossCosmetics !== undefined) meta.bossCosmetics = m.bossCosmetics || { owned: {}, equipped: {} };
  if (typeof plantCoreUI !== 'undefined' && plantCoreUI) plantCoreUI.render();
  if (m.techTree) meta.techTree = m.techTree || {};
  if (m.ownedSkins) meta.ownedSkins = m.ownedSkins;
  if (m.skin) meta.skin = validSkin(m.skin);
  if (m.appearance) meta.appearance = normalizeAppearance(m.appearance);
  if (m.towerLoadout) meta.towerLoadout = normalizeLoadout(m.towerLoadout, hub.cleared);
  if (m.activeLoadout) meta.activeLoadout = normalizeLoadout(m.activeLoadout, hub.cleared);
  else if (!hasJoined && m.towerLoadout) meta.activeLoadout = normalizeLoadout(m.towerLoadout, hub.cleared);
  if (m.towerGearBag) meta.towerGearBag = normalizeTowerGearBag(m.towerGearBag);
  if (m.towerGearEquipped) meta.towerGearEquipped = normalizeTowerGearEquipped(m.towerGearEquipped, meta.towerGearBag);
  if (m.towerBranchStats) meta.towerBranchStats = normalizeTowerBranchStats(m.towerBranchStats);
  if (m.towerBranchUnlocked) meta.towerBranchUnlocked = normalizeTowerBranchUnlocked(m.towerBranchUnlocked, meta.towerBranchStats);
  if (m.towerBranchLoadout) meta.towerBranchLoadout = normalizeTowerBranchLoadout(m.towerBranchLoadout, effectiveTowerBranchUnlocked(meta.towerBranchUnlocked, meta.towerBranchStats));
  if (m.maxHp) me.maxHp = m.maxHp;
  if (m.moveSpeedMult) me.speedMult = m.moveSpeedMult;
  if (m.playerLevel) setPlayerLevelHud(m.playerLevel);
  if (m.towerMeta) { meta.towerMeta = normalizeClientTowerMeta(m.towerMeta); updateTowerTechTabBadge(); }
  if (m.clearedStages) hub.cleared = normalizeClearedStages(m.clearedStages);
  if (m.supplyBuffs) hub.supply = normalizeSupplyBuffs(m.supplyBuffs);
  if (avatar && (m.skin || m.appearance)) buildPlayerMesh(avatar, meta.skin, meta.appearance);
  updateDiamondUI();
}
function setFrostChill(on) {
  if (!!me.chilled === !!on) return;
  me.chilled = !!on;
  $('frostTint').classList.toggle('hidden', !on);
}
// 依目前場上 Boss 決定音樂：優先最新出現的 Boss；牠被打倒而其他 Boss 還在，就換成剩餘 Boss 中波數最高的
function syncBossMusic(fromSpawn, spawnKind) {
  const live = [...bossState.values()];
  if (!live.length) { audio.setBossBgm(null); newestBossId = 0; return; }
  let pick = live.find((b) => b.id === newestBossId);
  if (fromSpawn && spawnKind) { audio.setBossBgm(spawnKind); return; }
  if (!pick) { pick = live.slice().sort((a, b) => (b.wave || 0) - (a.wave || 0) || b.id - a.id)[0]; newestBossId = pick.id; }
  audio.setBossBgm(pick.kind);
}


// ---------- 大廳：開始遊戲 / 角色科技樹 / 造型商店 ----------
let lobbyOpen = false, lobbyTab = 'home', lobbyFromGame = false, lobbyPostGame = false, lobbyBannerText = '', loadoutDraft = null, lobbyProfile = null, lobbyBusy = false, pendingGuestName = '';
const lobbyEl = $('lobby');
function skinPreviewSvg(id) {
  const L = {
    default: { body: '#4f81d9', arm: '#4f81d9', leg: '#34495e', hair: '#4a2f1b' },
    gold_knight: { body: '#f2c230', arm: '#d9a520', leg: '#b8860b', hair: '#f2c230' },
    shadow_ninja: { body: '#1f1f2b', arm: '#1a1a24', leg: '#14141c', hair: '#111118' },
    cyber_neon: { body: '#4c1d95', arm: '#3b1675', leg: '#2a1055', hair: '#2e1065' },
    flame_mage: { body: '#8b1a1a', arm: '#7a1616', leg: '#5c1010', hair: '#6b1414' },
    frost_lord: { body: '#9be7ff', arm: '#7dd3fc', leg: '#38bdf8', hair: '#dff7ff' },
    royal_mecha: { body: '#f1f5f9', arm: '#e2e8f0', leg: '#cbd5e1', hair: '#facc15' },
  }[id] || {};
  const r = (x, y, w, h, c, extra = '') => '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + c + '" ' + extra + '/>';
  let s = '<svg viewBox="0 0 64 80" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg">';
  s += r(6, 74, 52, 4, 'rgba(0,0,0,.35)');
  // legs, body, arms, head
  s += r(22, 54, 9, 20, L.leg) + r(33, 54, 9, 20, L.leg);
  s += r(20, 32, 24, 22, L.body);
  s += r(12, 32, 8, 20, L.arm) + r(44, 32, 8, 20, L.arm);
  s += r(21, 12, 22, 20, '#f1c9a5');
  s += r(20, 10, 24, 6, L.hair);
  const eyes = id === 'shadow_ninja' ? '#ff1744' : '#222';
  s += r(26, 20, 4, 4, eyes) + r(34, 20, 4, 4, eyes);
  if (id === 'default') s += r(22, 40, 20, 3, '#3b6cb7');
  if (id === 'gold_knight') {
    s += r(19, 6, 26, 7, '#f2c230') + r(21, 0, 4, 7, '#fde047') + r(30, -2 + 2, 4, 9, '#fde047') + r(39, 0, 4, 7, '#fde047');
    s += r(10, 29, 11, 5, '#fde047') + r(43, 29, 11, 5, '#fde047') + r(20, 50, 24, 4, '#7c2d12') + r(30, 37, 4, 4, '#ef4444');
  } else if (id === 'shadow_ninja') {
    s += r(20, 17, 24, 4, '#b91c1c') + r(43, 19, 12, 4, '#dc2626') + r(51, 22, 4, 8, '#dc2626');
    s += r(21, 25, 22, 6, '#111118') + r(20, 44, 24, 3, '#b91c1c');
  } else if (id === 'cyber_neon') {
    s += r(22, 19, 20, 5, '#22d3ee') + r(20, 8, 24, 3, '#1e1b4b') + r(38, 0, 3, 9, '#f472b6');
    s += r(9, 28, 12, 5, '#22d3ee') + r(43, 28, 12, 5, '#f472b6') + r(25, 38, 14, 2, '#22d3ee') + r(20, 50, 24, 2, '#f472b6');
  } else if (id === 'flame_mage') {
    s += r(17, 9, 30, 4, '#5c1010') + r(23, 2, 18, 8, '#7a1616') + r(27, -4 + 4, 10, 0, '#000') ;
    s += r(27, 0, 11, 8, '#6b1414') + r(31, 0, 4, 3, '#5c1010') + r(30, 5, 4, 4, '#fb923c');
    s += r(18, 50, 28, 22, '#7a1616') + r(30, 36, 4, 4, '#fb923c') + r(24, 42, 3, 3, '#f97316') + r(37, 42, 3, 3, '#f97316');
  } else if (id === 'frost_lord') {
    s += r(22, 4, 20, 3, '#bae6fd') + r(23, 0, 3, 5, '#67e8f9') + r(31, -2 + 2, 3, 6, '#a5f3fc') + r(39, 0, 3, 5, '#67e8f9');
    s += r(20, 10, 24, 3, '#e0f2fe') + r(9, 28, 12, 5, '#e0f2fe') + r(43, 28, 12, 5, '#e0f2fe') + r(20, 50, 24, 3, '#38bdf8');
  } else if (id === 'royal_mecha') {
    s += r(20, 8, 24, 5, '#facc15') + r(31, 1, 3, 8, '#38bdf8') + r(30, 0, 5, 3, '#fde047') + r(23, 20, 18, 3, '#38bdf8');
    s += r(9, 28, 12, 6, '#facc15') + r(43, 28, 12, 6, '#facc15') + r(26, 35, 12, 8, '#facc15', 'opacity=".7"');
  }
  return s + '</svg>';
}
let shopSubTab = 'bundles';
let previewSkinId = null;
let previewMountId = '';
let customDraft = null;
const SKIN_RARITY_META = {
  common:    { label: '普通', color: '#94a3b8' },
  rare:      { label: '稀有', color: '#60a5fa' },
  epic:      { label: '史詩', color: '#c084fc' },
  legendary: { label: '傳說', color: '#facc15' },
  mythic:    { label: '神話', color: '#f43f5e' },
};
// ---------- 🛒 主城商店 v2：左側 8 大分區導覽 ----------
const SHOP_SECTIONS = {
  bundles: { icon: '🎁', name: '精選禮包', desc: '超值組合包預告：立體造型、坐騎與武器造型一次打包' },
  subs:    { icon: '👑', name: '訂閱方案', desc: '月卡／季卡尊榮訂閱預告：每日鑽石與專屬特權' },
  skins:   { icon: '🧍', name: '立體造型', desc: '點卡片即可免費試穿，購買後可隨時換上' },
  custom:  { icon: '🎨', name: '捏外形', desc: '免費自訂髮型、五官、配色與頭飾，即時同步給隊友' },
  mounts:  { icon: '🐎', name: '坐騎', desc: '飛行坐騎：購買後按 Z 召喚，點卡片可免費試騎' },
  weapons: { icon: '⚔️', name: '武器造型', desc: '12 款職業武器造型：改變 3D 手持外型與技能特效顏色' },
  cosmetics: { icon: '👑', name: '塔飾品', desc: 'Boss 純方塊 3D 塔飾品（純外觀・0 戰力），可自由配戴於任意防禦塔頂部' },
  supply:  { icon: '🧪', name: '補給', desc: '開局補給道具，下一場出征開始時自動生效' },
};
const SHOP_3D_SECTIONS = ['skins', 'custom', 'mounts'];
const SHOP_SECTION_IDS = Object.keys(SHOP_SECTIONS);
const shopFilters = { skins: { own: 'all', rarity: 'all' }, mounts: { own: 'all' }, weapons: { own: 'all', cls: 'all' }, supply: { own: 'all' } };
function setShopSubTab(sub) {
  if (!SHOP_SECTION_IDS.includes(sub)) sub = 'skins';
  shopSubTab = sub;
  for (const b of document.querySelectorAll('#shopSubTabs .shopSubTab')) b.classList.toggle('active', b.dataset.sub === sub);
  for (const p of document.querySelectorAll('.shopSubPane')) p.classList.toggle('hidden', p.dataset.subpane !== sub);
  const layout = $('shopPanel');
  const use3d = SHOP_3D_SECTIONS.includes(sub);
  if (layout) { layout.classList.toggle('no3d', !use3d); layout.dataset.section = sub; }
  if (sub === 'custom') {
    previewSkinId = 'default';
    previewMountId = '';
    if (!customDraft) customDraft = normalizeAppearance(meta.appearance);
    renderCustomizerPane();
  } else if (sub === 'mounts') {
    previewMountId = previewMountId || meta.equippedMount || 'sky_bird';
  } else if (sub === 'skins') {
    previewMountId = '';
  } else if (sub === 'cosmetics') {
    renderShopCosmeticsPane();
  }
  renderShopV2();
  if (use3d) {
    shopTurntable.start && shopTurntable.start();
    requestAnimationFrame(() => { shopTurntable.resize(); syncShopTurntable(); });
    setTimeout(() => { if (SHOP_3D_SECTIONS.includes(shopSubTab) && lobbyOpen) { shopTurntable.resize(); syncShopTurntable(); } }, 60);
  } else {
    shopTurntable.stop();
  }
}
function syncShopTurntable() {
  const cv = $('shop3dCanvas');
  if (!cv) return;
  const activeSkin = previewSkinId || validSkin(meta.skin);
  const activeAp = customDraft || normalizeAppearance(meta.appearance);
  const activeMount = previewMountId || '';
  shopTurntable.mountCanvas(cv);
  shopTurntable.setPreview({ skinId: activeSkin, appearance: activeAp, mountId: activeMount });
  const badge = $('shop3dStatusBadge');
  const info = $('shop3dPreviewInfo');
  const sk = SKINS[activeSkin] || SKINS.default;
  const ownedSkins = meta.ownedSkins || ['default'];
  const isTrySkin = activeSkin !== validSkin(meta.skin);
  const mt = activeMount ? MOUNTS[activeMount] : null;
  if (badge) {
    if (shopSubTab === 'custom') badge.textContent = '✨ 捏外形即時預覽（免費）';
    else if (mt) badge.textContent = '🐉 試騎預覽：' + mt.name;
    else if (isTrySkin) badge.textContent = ownedSkins.includes(activeSkin) ? '👗 預覽已擁有造型' : '✨ 免費試穿未擁有造型';
    else badge.textContent = '✅ 目前裝備中：' + sk.name;
  }
  if (info) {
    if (mt) info.textContent = mt.icon + ' ' + mt.name + ' · ' + mt.desc;
    else if (shopSubTab === 'custom') info.textContent = '自由調整髮型、五官、配色與頭飾，完全免費並即時同步給隊友！';
    else info.textContent = sk.name + '：' + sk.desc;
  }
}
function renderShopCosmeticsPane() {
  const root = $('shopCosmeticsGrid');
  if (!root) return;
  const bc = meta.bossCosmetics || { owned: {}, equipped: {} };
  const ownedMap = bc.owned || {};
  const eqMap = bc.equipped || {};
  const cards = BOSS_COSMETIC_KEYS.map((ck) => {
    const def = BOSS_COSMETICS[ck];
    const cnt = Number(ownedMap[ck]) || 0;
    return '<div class="shopCosCard' + (cnt > 0 ? ' owned' : '') + '" style="--rc:' + def.color + '">'
      + '<div class="scHead"><span class="scIco">' + def.icon + '</span><div><b>' + esc(def.name) + '</b><small>' + (cnt > 0 ? '持有 ×' + cnt : '尚未擁有（種族 Boss／魔核開獎掉落）') + '</small></div></div>'
      + '<div class="scDesc">' + esc(def.desc) + '</div>'
      + '</div>';
  }).join('');
  const ownedKeys = BOSS_COSMETIC_KEYS.filter((k) => (ownedMap[k] || 0) > 0);
  const assignRows = LOADOUT_TOWERS.map((tk) => {
    const cur = eqMap[tk] || '';
    const opts = '<option value="">（未配戴飾品）</option>' + ownedKeys.map((ck) => '<option value="' + ck + '"' + (cur === ck ? ' selected' : '') + '>' + BOSS_COSMETICS[ck].icon + ' ' + esc(BOSS_COSMETICS[ck].name) + '</option>').join('');
    return '<div class="scAssignRow"><span>' + esc(TOWER_SHORT_NAMES[tk] || tk) + '</span><select class="scAssignSel" data-shop-cos-tower="' + tk + '">' + opts + '</select></div>';
  }).join('');
  root.innerHTML = '<div class="scCardsGrid">' + cards + '</div>'
    + '<div class="scAssignBox"><div class="scAssignTitle">🏰 為各防禦塔配戴已擁有的 Boss 3D 塔飾品</div><div class="scAssignGrid">' + assignRows + '</div></div>';
  root.querySelectorAll('.scAssignSel').forEach((sel) => {
    sel.addEventListener('change', () => {
      audio.playSfx('uiClick');
      send({ type: 'boss_cosmetic_equip', towerType: sel.dataset.shopCosTower, cosmeticKey: sel.value });
    });
  });
}
function renderCustomizerPane() {
  const root = $('customizerRoot');
  if (!root) return;
  if (!customDraft) customDraft = normalizeAppearance(meta.appearance);
  const d = customDraft;
  const pills = (field, list) => list.map((it) => '<button type="button" class="custPill' + (d[field] === it.id ? ' active' : '') + '" data-custfield="' + field + '" data-custval="' + it.id + '">' + esc(it.name) + '</button>').join('');
  const swatches = (field, list) => list.map((hex) => '<button type="button" class="custSwatch' + (d[field].toLowerCase() === hex.toLowerCase() ? ' active' : '') + '" data-custfield="' + field + '" data-custval="' + hex + '" style="background:' + hex + '" title="' + hex + '"></button>').join('');
  root.innerHTML = ''
    + '<div class="custActions"><button type="button" class="custSaveBtn" id="custSaveBtn"' + (lobbyBusy ? ' disabled' : '') + '>💾 儲存並套用外觀（免費）</button><button type="button" class="custRandBtn" id="custRandBtn">🎲 隨機搭配</button></div>'
    + (validSkin(meta.skin) !== 'default' ? '<div class="custSkinWarn">🎭 目前穿著「' + esc((SKINS[validSkin(meta.skin)] || {}).name || '') + '」立體造型，按下儲存後會自動換回「探險家」，讓捏好的外形完整顯示</div>' : '')
    + '<div class="custSection"><div class="custLabel"><span>💇 髮型</span><span>免費</span></div><div class="custPills">' + pills('hairStyle', APPEARANCE_HAIR_STYLES) + '</div></div>'
    + '<div class="custSection"><div class="custLabel"><span>😊 五官表情</span></div><div class="custPills">' + pills('face', APPEARANCE_FACES) + '</div></div>'
    + '<div class="custSection"><div class="custLabel"><span>👑 頭飾</span></div><div class="custPills">' + pills('headwear', APPEARANCE_HEADWEAR) + '</div></div>'
    + '<div class="custSection"><div class="custLabel"><span>🎨 膚色</span></div><div class="custSwatches">' + swatches('skinTone', APPEARANCE_SKIN_TONES) + '</div></div>'
    + '<div class="custSection"><div class="custLabel"><span>🖌️ 髮色</span></div><div class="custSwatches">' + swatches('hairColor', APPEARANCE_HAIR_COLORS) + '</div></div>'
    + '<div class="custSection"><div class="custLabel"><span>👕 上衣顏色（探險家造型）</span></div><div class="custSwatches">' + swatches('shirtColor', APPEARANCE_SHIRT_COLORS) + '</div></div>'
    + '<div class="custSection"><div class="custLabel"><span>👖 褲子顏色（探險家造型）</span></div><div class="custSwatches">' + swatches('pantsColor', APPEARANCE_PANTS_COLORS) + '</div></div>';
}
function setLobbyTab(t) {
  if (tblDrawerTower) closeTblDrawer();
  lobbyTab = t;
  const isShopTab = t === 'skins' || t === 'shop';
  for (const b of lobbyEl.querySelectorAll('.lobbyTab')) b.classList.toggle('active', b.dataset.tab === t);
  for (const p of lobbyEl.querySelectorAll('.lobbyPane')) {
    const show = isShopTab ? p.dataset.pane === 'skins' : p.dataset.pane === t;
    p.classList.toggle('hidden', !show);
  }
  if (typeof updateLobbyHeaderForTab === 'function') updateLobbyHeaderForTab();
  if (t === 'class') renderLobbyClassPane();
  if (t === 'tower_tech') { tacTechView.autoFit = true; renderTacticalTowerTechPane(); }
  if (t === 'stages') {
    missionBoardState.drawerOpen = false; // 🏝️ 20261228l 每次打開海圖先收合右側面板，顯示完整群島
    if (!missionBoardState.board) missionBoardState.board = generateMissionBoard(Date.now());
    renderMissionBoard();
    if (ws && ws.readyState === 1) send({ type: 'get_mission_board' });
  }
  if (isShopTab) {
    setShopSubTab(shopSubTab);
    updateShopHeader();
  } else {
    shopTurntable.stop();
  }
  $('lobbyErr').textContent = '';
}
for (const b of lobbyEl.querySelectorAll('.lobbyTab')) b.addEventListener('click', () => setLobbyTab(b.dataset.tab));
bindClassMetaButtons(lobbyEl);
lobbyEl.addEventListener('click', (e) => { const pick = e.target.closest('[data-clspick]'); if (pick) { e.stopPropagation(); selectClassRequest(pick.dataset.clspick); } });
function renderLobby() {
  if (tblDrawerTower) { if (lobbyTab === 'loadout') renderTblDrawer(); else closeTblDrawer(); }
  if (!lobbyEl) return;
  applyStationTabs();
  const logged = !!authToken;
  meta.loggedIn = logged;
  $('lobbyWho').textContent = logged ? '👤 ' + ((lobbyProfile && lobbyProfile.username) || joinedName || '玩家') : '👤 訪客（鑽石與購買只保留到本次遊玩結束）';
  updateDiamondUI();
  const p = lobbyProfile;
  $('lobbyRecord').innerHTML = logged && p
    ? '最高波數：<b>' + (p.bestWave || 0) + '</b>　最高擊殺：<b>' + (p.bestKills || 0) + '</b>　最高傷害：<b>' + Number(p.bestDamage || 0).toLocaleString() + '</b><br>已保存裝備：' + esc(p.equippedGun ? p.equippedGun.name : '—') + '、' + esc(p.equippedBlade ? p.equippedBlade.name : '—') + '　背包 ' + ((p.inventory || []).length) + ' 件'
    : '訪客模式不會保存紀錄、裝備與鑽石。想永久保存請登入帳號。';
  const b = techBonuses(meta.techTree);
  const sk = SKINS[validSkin(meta.skin)];
  const tb = computeTechBonuses(meta.techTree);
  const pct = (v) => '+' + Math.round(v * 100) + '%';
  $('lobbySummary').innerHTML =
    '<div class="sumItem">⚔️ 武器傷害<b>' + pct(b.dmgMult - 1) + '</b></div>'
    + '<div class="sumItem">❤️ 最大生命<b>' + b.maxHp + '</b></div>'
    + '<div class="sumItem">👟 移動速度<b>' + pct(b.speedMult - 1) + '</b></div>'
    + '<div class="sumItem">💥 暴擊率<b>' + pct(tb.critChance) + '</b></div>'
    + '<div class="sumItem">❤️ 擊殺回血<b>+' + tb.leechHp + ' HP</b></div>'
    + '<div class="sumItem">🏰 塔傷 / 塔攻速 / 塔射程<b>' + pct(tb.towerDmgPct) + ' / ' + pct(tb.towerRatePct) + ' / ' + pct(tb.towerRangePct) + '</b></div>'
    + '<div class="sumItem">💎 核心血量<b>' + (20 + tb.coreHpBonus) + '（+' + tb.coreHpBonus + '）</b></div>'
    + '<div class="sumItem">💰 開局金幣<b>' + b.startGold + 'G</b></div>'
    + '<div class="sumItem">🍀 掉落機率<b>' + pct(b.luckMult - 1) + '</b></div>'
    + '<div class="sumItem">💰 殺怪賞金 / 拆塔退費<b>' + pct(tb.bountyPct) + ' / ' + Math.round(tb.refundRate * 100) + '%</b></div>'
    + '<div class="sumItem">📦 裝備升階 / 鐵匠折扣<b>' + pct(tb.appraiseChance) + ' / -' + Math.round(tb.smithDiscount * 100) + '%</b></div>'
    + '<div class="sumItem">🏆 終極天賦<b>' + (tb.keystones.length ? tb.keystones.map((k) => esc(TECH_NODES[k].name.replace('終極天賦・', ''))).join('、') : '尚未解鎖') + '</b></div>'
    + '<div class="sumItem">🎨 造型<b>' + esc(sk.name) + '</b></div>';
  // post-game banner & buttons
  const bEl = $('lobbyBanner');
  if (bEl) { bEl.textContent = lobbyBannerText || ''; bEl.classList.toggle('hidden', !lobbyBannerText); }
  const postBar = $('lobbyPostBar');
  if (postBar) postBar.classList.toggle('hidden', !lobbyPostGame);
  $('lobbyEnterBtn').textContent = '▶ 回到主城';
  $('lobbySwitchBtn').classList.toggle('hidden', lobbyFromGame);
  $('lobbyGuestNote').textContent = logged ? '' : '訪客提示：在遊戲中賣武器得到的鑽石可以在本次大廳使用，但關閉或重新整理後不會保存。';
  // home loadout preview strip
  const lo = normalizeLoadout(meta.towerLoadout, hub.cleared);
  const draft = loadoutDraft ? [...loadoutDraft] : [...lo];
  const draftFull = draft.length === LOADOUT_SIZE;
  const loBar = $('lobbyLoadoutBar');
  if (loBar) {
    loBar.innerHTML = lo.map((tk, i) => '<span class="lTag">[' + (i + 1) + '] ' + icon(TOWER_DEFS[tk].icon) + TOWER_DEFS[tk].name + '</span>').join('')
      + '<button type="button" class="lEditBtn" data-goloadout="1">更換配裝</button>';
  }
  // loadout pane (13 choose 3)
  const slotsEl = $('loadoutSlots'), gridEl = $('loadoutGrid');
  if (slotsEl && gridEl) {
    let slotsHtml = '';
    for (let i = 0; i < LOADOUT_SIZE; i++) {
      const tk = draft[i];
      if (tk) {
        const d = TOWER_DEFS[tk];
        const mInfo = getTowerMetaEntry(tk);
        const col = towerThemeColor(tk);
        slotsHtml += '<div class="loadoutSlot filled" role="button" tabindex="0" data-ltower="' + tk + '" style="--tc:' + col + '"' + (lobbyBusy ? ' aria-disabled="true"' : '') + ' title="點擊快速卸下「' + esc(d.name) + '」">'
          + '<div class="lsTop"><span class="lsKey">建造槽 [' + (i + 1) + ']</span><span class="lsRemove">✕ 點擊卸下</span></div>'
          + '<div class="lsBody">' + renderTowerIconSvg(tk, { cls: 'lsIcoSvg' })
          + '<div class="lsTxt"><b>' + esc(d.name) + '</b><div class="lsMeta"><span class="lsCost">$' + d.cost + 'G</span><span class="lsMetaLv">場外 Lv.' + mInfo.level + '</span></div></div></div>'
          + tblSlotBranchRowHtml(tk)
          + '</div>';
      } else {
        slotsHtml += '<div class="loadoutSlot empty">'
          + '<div class="lsTop"><span class="lsKey">建造槽 [' + (i + 1) + ']</span><span class="lsEmptyTag">空槽</span></div>'
          + '<div class="lsBody"><span class="lsIcoEmpty">＋</span><div class="lsTxt"><b>尚未攜帶</b><small class="lsEmptyHint">點擊下方塔卡片加入</small></div></div>'
          + '</div>';
      }
    }
    slotsEl.innerHTML = slotsHtml;
    gridEl.innerHTML = LOADOUT_TOWERS.map((tk) => {
      const def = TOWER_DEFS[tk];
      const idx = draft.indexOf(tk);
      const unlocked = isTowerUnlocked(tk, hub.cleared);
      const eqN = ((meta.towerGearEquipped && meta.towerGearEquipped[tk]) || []).length;
      const mInfo = getTowerMetaEntry(tk);
      const statusHtml = !unlocked
        ? '<span class="lcLock">' + esc(towerUnlockText(tk)) + '</span>'
        : (idx >= 0 ? '<span class="lcBadge">槽 [' + (idx + 1) + '] ✓</span>' : '');
      return '<button type="button" class="loadoutCard' + (idx >= 0 ? ' picked' : '') + (unlocked ? '' : ' locked') + '" data-ltower="' + tk + '" data-locked="' + (unlocked ? '0' : '1') + '" style="--tc:' + towerThemeColor(tk) + '"' + (lobbyBusy ? ' disabled' : '') + '>'
        + '<div class="lcHead">' + renderTowerIconSvg(tk, { cls: 'lcIcoSvg' })
        + '<div class="lcTitle">'
        + '<div class="lcNameRow"><b class="lcName">' + esc(def.name) + '</b>' + statusHtml + '</div>'
        + '<div class="lcSubRow"><small class="lcCost">$' + def.cost + 'G</small><span class="lcMetaTag">場外 Lv.' + mInfo.level + '</span>' + (eqN ? '<span class="lcGearTag">⚙ ' + eqN + '/3</span>' : '') + '</div>'
        + '</div></div>'
        + '<div class="lcDesc">' + esc(def.desc || '') + '</div>'
        + tblCardBranchRowHtml(tk) + '</button>';
    }).join('');
    if ($('loadoutCount')) $('loadoutCount').textContent = String(draft.length);
  }
  if ($('loadoutTestUnlockTag')) $('loadoutTestUnlockTag').classList.toggle('hidden', !TEST_UNLOCK_ALL_TOWERS_AND_BRANCHES);
  updateTowerTechTabBadge();
  renderTacticalTowerTechPane();
  for (const id of ['lobbyEnterBtn', 'lobbyNextMatchBtn']) {
    const b = $(id);
    if (b) { b.disabled = !draftFull; b.classList.toggle('needLoadout', !draftFull); b.title = draftFull ? '' : '請先選滿 3 座防禦塔'; }
  }
  // tower gear pane
  renderLobbyGearPane();
  // tech tree (player)
  renderTechTree();
  renderHubPanes();
  // skins
  renderPlayerColorRow();
  renderMountShop();
  const owned = meta.ownedSkins || ['default'];
  const curPrev = previewSkinId || validSkin(meta.skin);
  $('skinGrid').innerHTML = SKIN_IDS.map((id) => {
    const s = SKINS[id];
    const rm = SKIN_RARITY_META[s.rarity || 'common'] || SKIN_RARITY_META.common;
    const has = owned.includes(id);
    const eq = validSkin(meta.skin) === id;
    const prev = curPrev === id;
    let actBtn;
    if (eq) actBtn = '<button type="button" class="skBtnEq" disabled>✔ 使用中</button>';
    else if (has) actBtn = '<button type="button" class="skBtnEq" data-skin="' + id + '" data-skinact="equip"' + (lobbyBusy ? ' disabled' : '') + '>換上</button>';
    else actBtn = '<button type="button" class="skBtnBuy" data-skin="' + id + '" data-skinact="buy"' + ((meta.diamonds || 0) < s.cost || lobbyBusy ? ' disabled' : '') + '>購買 💎' + s.cost + '</button>';
    return '<div class="skinCard3d rar-' + (s.rarity || 'common') + (eq ? ' equipped' : '') + (prev ? ' previewing' : '') + '" data-tryskin="' + id + '">'
      + '<div class="skTopRow"><span class="skRarTag" style="color:' + rm.color + '">' + rm.label + '</span>' + (eq ? '<span class="skEqBadge">裝備中</span>' : (has ? '<span class="skEqBadge">已擁有</span>' : '')) + '</div>'
      + '<div class="skTitle">' + esc(s.name) + '</div>'
      + '<div class="skDesc">' + esc(s.desc) + '</div>'
      + '<div class="skActRow"><button type="button" class="skBtnTry" data-tryskin="' + id + '">👁 試穿</button>' + actBtn + '</div>'
      + '</div>';
  }).join('');
  renderCustomizerPane();
  if (lobbyOpen && (lobbyTab === 'skins' || lobbyTab === 'shop') && SHOP_3D_SECTIONS.includes(shopSubTab)) syncShopTurntable();
  if (lobbyOpen && (lobbyTab === 'skins' || lobbyTab === 'shop')) renderShopV2();
}
function items0Rarity() {
  const bag = normalizeTowerGearBag(meta.towerGearBag);
  const g = fuseSel.length ? bag.find((x) => x.id === fuseSel[0]) : null;
  return g ? g.rarity : null;
}
// ---------- 3 大分支科技樹 + 目前生效科技總加成 ----------
function techBonusSummaryHtml() {
  const b = computeTechBonuses(meta.techTree);
  const pc = (v) => '+' + Math.round(v * 100) + '%';
  const col = (title, items) => '<div class="tbsCol"><div class="tbsHead">' + title + '</div>'
    + items.map(([k, v]) => '<div class="tbsItem"><span>' + k + '</span><b>' + v + '</b></div>').join('') + '</div>';
  const ks = b.keystones.length
    ? b.keystones.map((k) => '<span class="tbsKey">🏆 ' + esc(TECH_NODES[k].name.replace('終極天賦・', '')) + '</span>').join('')
    : '<span class="tbsKey none">尚未解鎖終極天賦</span>';
  return '<div class="tbsTitle">📊 目前生效科技總加成</div><div class="tbsGrid">'
    + col('⚔️ 角色', [['技能傷害', pc(b.dmgMult - 1)], ['最大生命', String(b.maxHp)], ['移動速度', pc(b.speedMult - 1)], ['暴擊率', pc(b.critChance)], ['擊殺回血', '+' + b.leechHp + ' HP']])
    + col('🏰 防禦塔', [['塔傷害', pc(b.towerDmgPct)], ['塔攻速', pc(b.towerRatePct)], ['塔射程', pc(b.towerRangePct)], ['核心血量', '+' + b.coreHpBonus + '（上限 ' + (20 + b.coreHpBonus) + '）']])
    + col('💰 經濟與刷寶', [['開局金幣', b.startGold + 'G'], ['掉寶幸運', pc(b.luckMult - 1)], ['殺怪賞金', pc(b.bountyPct)], ['拆塔退費', Math.round(b.refundRate * 100) + '%'], ['裝備升階', pc(b.appraiseChance)], ['鐵匠折扣', '-' + Math.round(b.smithDiscount * 100) + '%']])
    + col('🗺️ 地形勘探', [['⚡超頻格', 'Lv.' + (b.terrain?.overclock || 0)], ['💎金礦石', 'Lv.' + (b.terrain?.goldOre || 0)], ['⛰️天然高地', 'Lv.' + (b.terrain?.highland || 0)], ['🟣詛咒格', 'Lv.' + (b.terrain?.curse || 0)], ['🔥聚能格', 'Lv.' + (b.terrain?.power || 0)], ['💚治癒泉', 'Lv.' + (b.terrain?.heal || 0)]])
    + '</div><div class="tbsKeys"><span class="tbsKeysLbl">🏆 已啟用終極天賦</span>' + ks + '</div>';
}
function myGlobalTechLevel() {
  return Math.max(1, Math.floor(Number(meta.playerLevel && meta.playerLevel.level) || 1));
}
function globalTechNodeLock(id) {
  // 只看解鎖條件（等級／前置），不含點數不足與滿級
  const tree = meta.techTree || {};
  const c = checkGlobalTechUpgrade(tree, id, myGlobalTechLevel());
  if (c.ok || c.lock === 'points' || c.lock === 'maxed') return null;
  return c;
}
let playerTechResetArmedUntil = 0;
function renderGlobalTechBar() {
  const el = $('globalTechBar');
  if (!el) return;
  const tree = meta.techTree || {};
  const plv = myGlobalTechLevel();
  const total = globalTechTotalPointsForLevel(plv);
  const spent = globalTechSpentPoints(tree);
  const avail = Math.max(0, total - spent);
  const any = spent > 0;
  const overCap = spent > GLOBAL_TECH_POINT_CAP;
  const armed = any && Date.now() < playerTechResetArmedUntil;
  el.innerHTML = '<div class="ptBarLeft">'
    + '<div class="ptBarTitle">🧬 玩家科技樹 <span>四大作戰流派自由混點 · 有限天賦點制</span></div>'
    + '<div class="ptBarSub">角色 Lv.' + plv + ' / 50 · 每升 1 級 +2 點（上限 ' + GLOBAL_TECH_POINT_CAP + ' 點）'
    + (overCap ? ' · <b class="ptOverWarn">已超出新版上限，可一鍵免費重置重配</b>' : '')
    + '</div></div>'
    + '<div class="ptBarRight">'
    + '<div class="ptPtsPill' + (avail > 0 ? ' has' : '') + '" title="已用 ' + spent + ' / 本級可配 ' + total + ' / 總上限 ' + GLOBAL_TECH_POINT_CAP + '">⭐ 可用天賦點：<b>' + avail + '</b> <span>/ 上限 ' + GLOBAL_TECH_POINT_CAP + '</span><small>（已用 ' + spent + '）</small></div>'
    + '<button type="button" id="techResetBtn" class="techResetBtn gtbReset' + (armed ? ' armed' : '') + '"' + (!any || lobbyBusy ? ' disabled' : '') + '>'
    + (armed ? '⚠ 再點確認重置（返還 ' + spent + ' 點）' : '↺ 重置天賦' + (any ? '（返還 ' + spent + '）' : ''))
    + '</button></div>';
}
function updateGlobalTechTabBadge() {
  const badge = $('globalTechTabBadge');
  if (!badge) return;
  const avail = globalTechAvailablePoints(meta.techTree || {}, myGlobalTechLevel());
  badge.textContent = String(avail);
  badge.classList.toggle('hidden', avail <= 0);
}
function showTechMigrationNotice(n) {
  n = Math.floor(Number(n) || 0);
  if (n > 0) setTimeout(() => showToast('🧬 全域科技樹已改為角色等級配點：已全額退還 ' + n + ' 💎，請用科技點重新配點（詳見郵件）', 8), 1500);
}
function renderTechResetBtn() {
  renderGlobalTechBar();
  updateGlobalTechTabBadge();
  renderTechDetail();
}
async function resetTechTree() {
  const spent = globalTechSpentPoints(meta.techTree || {});
  if (spent <= 0 || lobbyBusy) return;
  if (Date.now() >= playerTechResetArmedUntil) {
    playerTechResetArmedUntil = Date.now() + 4500;
    renderGlobalTechBar();
    setTimeout(() => { if (Date.now() >= playerTechResetArmedUntil) renderGlobalTechBar(); }, 4600);
    return;
  }
  playerTechResetArmedUntil = 0;
  await lobbyAction('reset_tech', {});
  showToast('↺ 已重置玩家天賦，免費返還全部 ' + spent + ' 點天賦點', 3);
}
function renderPlayerColorRow() {
  const el = $('playerColorRow');
  if (!el) return;
  const cur = validPlayerColor(meta.playerColor);
  el.innerHTML = PLAYER_COLOR_PALETTE.map((c) => '<button type="button" class="colorSwatch' + (c.hex === cur ? ' on' : '') + '" data-pcolor="' + c.hex + '" title="' + c.name + '" style="background:' + c.hex + '"' + (lobbyBusy ? ' disabled' : '') + '></button>').join('');
}
function renderMountShop() {
  const el = $('mountGrid');
  if (!el) return;
  const owned = normalizeOwnedMounts(meta.ownedMounts);
  const cur = meta.equippedMount || '';
  const dia = meta.diamonds || 0;
  el.innerHTML = Object.values(MOUNTS).map((mt) => {
    const has = owned.includes(mt.id);
    const eq = has && cur === mt.id;
    const btn = eq
      ? '<button type="button" disabled>✅ 使用中 · 按 Z 召喚</button>'
      : has
        ? '<button type="button" data-equipmount="' + mt.id + '"' + (lobbyBusy ? ' disabled' : '') + '>裝備此坐騎</button>'
        : '<button type="button" data-buymount="' + mt.id + '"' + (dia < mt.cost || lobbyBusy ? ' disabled' : '') + '>購買 💎 ' + mt.cost + '</button>';
    return '<div class="supplyCard mountCard' + (eq ? ' on' : '') + (previewMountId === mt.id ? ' previewing' : '') + '" data-trymount="' + mt.id + '"><div class="cIco">' + mt.icon + '</div><b>' + esc(mt.name) + ' · ' + mt.cost + '💎</b><small>' + esc(mt.desc) + '</small><div class="skActRow"><button type="button" class="skBtnTry" data-trymount="' + mt.id + '">👁 試騎</button>' + btn + '</div></div>';
  }).join('');
}
// ---------- 🧬 新版玩家科技樹：由上往下三分支發光圖示樹（Top-Down 3-Branch Glowing Icon Tree） ----------
const RADIAL_BRANCH_STYLE = {
  combat:  { color: '#f87171', glow: 'rgba(248,113,113,0.55)', icon: '⚔️', name: '角色戰鬥', x: 128 },
  tower:   { color: '#38bdf8', glow: 'rgba(56,189,248,0.55)',  icon: '🏰', name: '防禦塔工學', x: 374 },
  econ:    { color: '#34d399', glow: 'rgba(52,211,153,0.55)',  icon: '💰', name: '經濟與刷寶', x: 622 },
  terrain: { color: '#fbbf24', glow: 'rgba(251,191,36,0.55)',  icon: '🗺️', name: '地形勘探', x: 870 },
};
// 由上往下四分支座標（viewBox 1000 × 620）
const PLAYER_TREE_POS = {
  core: [500, 50],
  // ⚔️ 角色戰鬥（第 1 支）
  atk: [128, 212], hp: [74, 312], spd: [182, 312], p_crit: [74, 422], p_leech: [182, 422], k_wargod: [128, 536],
  // 🏰 防禦塔工學（第 2 支）
  t_dmg: [374, 212], t_spd: [374, 312], t_rng: [320, 422], t_core: [428, 422], k_artisan: [374, 536],
  // 💰 經濟與刷寶（第 3 支）
  gold: [568, 212], luck: [676, 212], e_bounty: [568, 312], e_refund: [676, 312], e_appraise: [568, 422], e_smith: [676, 422], k_hunter: [622, 536],
  // 🗺️ 地形勘探（第 4 支：6 種特殊增益地形，多人取全隊最高等級）
  terrain_overclock: [816, 212], terrain_gold_ore: [924, 212],
  terrain_highland:  [816, 336], terrain_curse:    [924, 336],
  terrain_power:     [816, 460], terrain_heal:     [924, 460],
};
const PLAYER_TREE_LINKS = {
  combat: [
    ['core', 'atk'], ['atk', 'hp'], ['atk', 'spd'],
    ['hp', 'p_crit'], ['spd', 'p_leech'],
    ['p_crit', 'k_wargod'], ['p_leech', 'k_wargod'],
  ],
  tower: [
    ['core', 't_dmg'], ['t_dmg', 't_spd'],
    ['t_spd', 't_rng'], ['t_spd', 't_core'],
    ['t_rng', 'k_artisan'], ['t_core', 'k_artisan'],
  ],
  econ: [
    ['core', 'gold'], ['core', 'luck'],
    ['gold', 'e_bounty'], ['luck', 'e_refund'],
    ['e_bounty', 'e_appraise'], ['e_refund', 'e_smith'],
    ['e_appraise', 'k_hunter'], ['e_smith', 'k_hunter'],
  ],
  terrain: [
    ['core', 'terrain_overclock'], ['core', 'terrain_gold_ore'],
    ['terrain_overclock', 'terrain_highland'], ['terrain_gold_ore', 'terrain_curse'],
    ['terrain_highland', 'terrain_power'], ['terrain_curse', 'terrain_heal'],
  ],
};
let selectedTechNode = 'atk';
function techEffectText(id, lv) {
  const n = TECH_NODES[id];
  if (n.keystone) return lv > 0 ? '已啟用：' + n.desc : n.desc;
  const v = n.per * lv;
  const pc = (x) => Math.round(x * 100) + '%';
  switch (id) {
    case 'atk': return '職業技能傷害 +' + pc(v);
    case 'hp': return '最大生命 +' + Math.round(v);
    case 'spd': return '移動速度 +' + pc(v);
    case 'p_crit': return '職業技能暴擊率 +' + pc(v) + '（暴擊傷害 ×1.6）';
    case 'p_leech': return '親自擊殺怪物回復 +' + Math.round(v) + ' HP';
    case 't_dmg': return '所有防禦塔基礎傷害 +' + pc(v);
    case 't_spd': return '所有防禦塔攻擊速度 +' + pc(v);
    case 't_rng': return '所有防禦塔射程 +' + pc(v);
    case 't_core': return '基地水晶最大血量 +' + Math.round(v);
    case 'gold': return '開局金幣 +' + Math.round(v) + 'G';
    case 'luck': return '掉落與強化鎚機率 +' + pc(v);
    case 'e_bounty': return '波末賞金金幣 +' + pc(v);
    case 'e_refund': return '拆塔退費比例 ' + Math.round((0.70 + v) * 100) + '%';
    case 'e_appraise': return '魔核掉落與史詩+植核機率 +' + pc(v);
    case 'e_smith': return '塔科技與植核洗鍊消耗 -' + pc(v);
    case 'terrain_overclock': {
      const tv = terrainTechValues(id, lv);
      return lv <= 0 ? '未解鎖（開局不生成金色超頻格）' : '開局生成 ' + tv.count + ' 格，防禦塔攻速 +' + pc(tv.haste);
    }
    case 'terrain_gold_ore': {
      const tv = terrainTechValues(id, lv);
      return lv <= 0 ? '未解鎖（開局不生成金礦石）' : '開局生成 ' + tv.count + ' 座，挖礦塔產金 ×' + tv.oreBoostMult + '・擊破建材 +' + tv.floorBonus;
    }
    case 'terrain_highland': {
      const tv = terrainTechValues(id, lv);
      return lv <= 0 ? '未解鎖（開局不生成隨機高地）' : '開局生成 ' + tv.count + ' 格，高地塔射程 +' + pc(tv.rangeBonus) + '・傷害 +' + pc(tv.dmgBonus);
    }
    case 'terrain_curse': {
      const tv = terrainTechValues(id, lv);
      return lv <= 0 ? '未解鎖（開局不生成詛咒地格）' : '開局生成 ' + tv.count + ' 格，怪物緩速 ' + pc(tv.slow) + '・易傷 +' + pc(tv.vuln);
    }
    case 'terrain_power': {
      const tv = terrainTechValues(id, lv);
      return lv <= 0 ? '未解鎖（開局不生成聚能增幅格）' : '開局生成 ' + tv.count + ' 格，蓋在上面的防禦塔傷害 +' + pc(tv.dmgBonus);
    }
    case 'terrain_heal': {
      const tv = terrainTechValues(id, lv);
      return lv <= 0 ? '未解鎖（開局不生成翠綠治癒泉）' : '開局生成 ' + tv.count + ' 格，玩家站立每秒回復 +' + pc(tv.healPctPerSec) + ' 最大生命';
    }
  }
  return n.desc;
}
function playerTreeBezier(x1, y1, x2, y2, isFromCore) {
  if (isFromCore) {
    const sy = y1 + 36;
    const my = sy + (y2 - sy) * 0.52;
    return 'M ' + x1 + ' ' + sy + ' C ' + x1 + ' ' + my.toFixed(1) + ', ' + x2 + ' ' + (y2 - 58) + ', ' + x2 + ' ' + y2;
  }
  const dy = (y2 - y1) * 0.5;
  return 'M ' + x1 + ' ' + y1 + ' C ' + x1 + ' ' + (y1 + dy).toFixed(1) + ', ' + x2 + ' ' + (y2 - dy).toFixed(1) + ', ' + x2 + ' ' + y2;
}
function playerTreeLinksSvg() {
  const tree = meta.techTree || {};
  let out = '<svg class="ptSvg" viewBox="0 0 1000 620" preserveAspectRatio="none" aria-hidden="true"><defs>';
  for (const bid of TECH_BRANCH_IDS) {
    out += '<filter id="ptGlow_' + bid + '" x="-25%" y="-25%" width="150%" height="150%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>';
  }
  out += '</defs>';
  for (const bid of TECH_BRANCH_IDS) {
    const c = RADIAL_BRANCH_STYLE[bid].color;
    for (const [a, b] of PLAYER_TREE_LINKS[bid]) {
      const [x1, y1] = PLAYER_TREE_POS[a], [x2, y2] = PLAYER_TREE_POS[b];
      const lit = a === 'core' ? (getBranchPoints(tree, bid) > 0 || techLevel(tree, b) > 0) : (techLevel(tree, a) > 0 && techLevel(tree, b) > 0);
      const d = playerTreeBezier(x1, y1, x2, y2, a === 'core');
      if (lit) {
        out += '<path d="' + d + '" class="ptLinkHalo" stroke="' + c + '" filter="url(#ptGlow_' + bid + ')"/>'
          + '<path d="' + d + '" class="ptLinkLit" stroke="' + c + '"/>';
      } else {
        out += '<path d="' + d + '" class="ptLinkDim"/>';
      }
    }
  }
  return out + '</svg>';
}
function playerTreeBranchPillsHtml() {
  const tree = meta.techTree || {};
  return TECH_BRANCH_IDS.map((bid) => {
    const bs = RADIAL_BRANCH_STYLE[bid];
    const k = TECH_IDS.map((i) => TECH_NODES[i]).find((n) => n.branch === bid && n.keystone);
    const pts = getBranchPoints(tree, bid);
    const capTxt = k ? k.reqBranchPts : 18;
    return '<div class="ptBranchPill' + (pts > 0 ? ' lit' : '') + '" style="left:' + (bs.x / 10) + '%;top:' + (134 / 6.2) + '%;--bc:' + bs.color + '">'
      + '<span>' + bs.icon + ' ' + bs.name + '</span>'
      + '<b>' + pts + '<small>/' + capTxt + '</small></b></div>';
  }).join('');
}
function playerTreeNodeHtml(id) {
  const n = TECH_NODES[id];
  const tree = meta.techTree || {};
  const plv = myGlobalTechLevel();
  const lv = techLevel(tree, id);
  const [x, y] = PLAYER_TREE_POS[id];
  const bs = RADIAL_BRANCH_STYLE[n.branch];
  const ks = !!n.keystone;
  const chk = checkGlobalTechUpgrade(tree, id, plv);
  const maxed = lv >= n.max;
  const locked = lv <= 0 && !maxed && (chk.lock === 'level' || chk.lock === 'branch');
  const avail = chk.ok;
  const short = ks ? n.name.replace('終極天賦・', '') : n.name;
  const cls = 'ptNode'
    + (ks ? ' ptKey' : '')
    + (lv > 0 ? ' lit' : '')
    + (maxed ? ' maxed' : '')
    + (locked ? ' locked' : '')
    + (avail ? ' avail' : '')
    + (selectedTechNode === id ? ' sel' : '');
  return '<button type="button" class="' + cls + '" data-technode="' + id + '" style="left:' + (x / 10) + '%;top:' + (y / 6.2) + '%;--bc:' + bs.color + '"'
    + ' title="' + esc(n.name) + '（點擊檢視，按右側「⬆ 學習 / 升級」才會消耗天賦點）">'
    + '<span class="ptBadge' + (ks ? ' ptDiamond' : '') + '">'
    + '<span class="ptBadgeIn"><span class="ptIco">' + n.icon + '</span></span>'
    + '<span class="ptRankPill' + (lv > 0 ? ' on' : '') + '">' + lv + '/' + n.max + '</span>'
    + '</span>'
    + '<span class="ptName">' + (ks ? '★ ' : '') + esc(short) + '</span>'
    + '</button>';
}
function techActiveChipsHtml() {
  const tree = meta.techTree || {};
  const chips = [];
  for (const id of TECH_IDS) {
    const lv = techLevel(tree, id);
    if (lv <= 0) continue;
    const n = TECH_NODES[id];
    const bs = RADIAL_BRANCH_STYLE[n.branch];
    chips.push('<span class="rdChip" style="--bc:' + bs.color + '">' + n.icon + ' ' + esc(n.name.replace('終極天賦・', '')) + ' ' + (n.keystone ? '已啟用' : techEffectText(id, lv).replace(/^.*?([+-]?d)/, '$1')) + '</span>');
  }
  return chips.length ? chips.join('') : '<span class="rdChip none">尚未配置玩家天賦點</span>';
}
function renderTechDetail() {
  const el = $('techDetail');
  if (!el) return;
  const tree = meta.techTree || {};
  const plv = myGlobalTechLevel();
  const avail = globalTechAvailablePoints(tree, plv);
  const spent = globalTechSpentPoints(tree);
  if (!TECH_NODES[selectedTechNode]) selectedTechNode = 'atk';
  const id = selectedTechNode;
  const n = TECH_NODES[id];
  const bs = RADIAL_BRANCH_STYLE[n.branch];
  const lv = techLevel(tree, id);
  const ks = !!n.keystone;
  const maxed = lv >= n.max;
  const chk = checkGlobalTechUpgrade(tree, id, plv);
  const curTxt = lv > 0 ? esc(techEffectText(id, lv)) : '尚未學習（' + esc(n.desc) + '）';
  const nextTxt = maxed ? '★ 此節點已達最高等級' : esc(techEffectText(id, lv + 1));

  let btn = '';
  if (maxed) {
    btn = '<button type="button" class="ttInspUpBtn maxed" disabled>' + (ks ? '★ 已啟用' : '★ 已達最高等級') + '</button>';
  } else if (chk.ok) {
    btn = '<button type="button" class="ttInspUpBtn" data-upgrade="' + id + '"' + (lobbyBusy ? ' disabled' : '') + '>⬆ 學習 / 升級</button>';
  } else {
    btn = '<button type="button" class="ttInspUpBtn locked" data-upgrade="' + id + '" disabled>' + esc(chk.lock === 'cap' ? '⛔ 已達上限 ' + spent + '/' + GLOBAL_TECH_POINT_CAP : (chk.lock === 'points' ? '⭐ 天賦點不足' : '🔒 ' + chk.error)) + '</button>';
  }

  el.innerHTML = '<div class="ttInspector ptInspector" style="--bc:' + bs.color + '">'
    + '<div class="ttInspHead">'
    + '<div class="ttInspIco ptIcoBox" style="--bc:' + bs.color + '">' + n.icon + '</div>'
    + '<div class="ttInspTitle">'
    + '<div class="ttInspMeta">' + bs.icon + ' ' + bs.name + ' · Lv ' + lv + ' / ' + n.max + '</div>'
    + '<h3>' + esc(n.name) + '</h3>'
    + '</div></div>'
    + '<div class="ttInspEffectBox">'
    + '<div class="ttInspEffRow"><small>目前效果</small><div>' + curTxt + '</div></div>'
    + '<div class="ttInspArrow">↓</div>'
    + '<div class="ttInspEffRow next"><small>' + (maxed ? '最高等級' : '下級效果（Lv.' + (lv + 1) + '）') + '</small><div>' + nextTxt + '</div></div>'
    + '</div>'
    + '<div class="ttInspCostRow">'
    + '<span class="ttInspCostPill">⭐ 1 天賦點</span>'
    + '<span class="ttInspCostPill sub">可用 ' + avail + ' · 已用 ' + spent + '/' + GLOBAL_TECH_POINT_CAP + '</span>'
    + '</div>'
    + (!chk.ok && !maxed ? '<div class="ttInspWarn">' + esc(chk.error) + '</div>' : '')
    + '<div class="ttInspAct">' + btn
    + '<div class="ttInspHint">點擊節點僅檢視，按「⬆ 學習 / 升級」才會消耗天賦點</div>'
    + '</div>'
    + '<div class="ttInspSum"><div class="ttInspSumHead">目前已生效天賦加成</div><div class="ttInspChips">' + techActiveChipsHtml() + '</div></div>'
    + '</div>';
  renderGlobalTechBar();
  updateGlobalTechTabBadge();
}
function renderTechTree() {
  const brEl = $('techBranches');
  if (brEl) {
    const [cx, cy] = PLAYER_TREE_POS.core;
    const plv = myGlobalTechLevel();
    brEl.innerHTML = playerTreeLinksSvg()
      + '<div class="ptRoot" style="left:' + (cx / 10) + '%;top:' + (cy / 6.2) + '%">'
      + '<div class="ptRootBox"><span>🌱</span><em class="ptRootLv">Lv.' + plv + '</em></div>'
      + '<div class="ptRootName">防衛隊長核心</div>'
      + '</div>'
      + playerTreeBranchPillsHtml()
      + TECH_IDS.filter((id) => PLAYER_TREE_POS[id]).map(playerTreeNodeHtml).join('');
  }
  renderTechDetail();
}
function selectTechNode(id) {
  if (!TECH_NODES[id]) return;
  selectedTechNode = id;
  const brEl = $('techBranches');
  if (brEl) for (const b of brEl.querySelectorAll('[data-technode]')) {
    b.classList.toggle('sel', b.dataset.technode === id);
  }
  renderTechDetail();
}
function tryUpgradeTechNode(id) {
  const n = TECH_NODES[id];
  if (!n || lobbyBusy) return;
  const chk = checkGlobalTechUpgrade(meta.techTree || {}, id, myGlobalTechLevel());
  if (!chk.ok) { showToast((chk.lock === 'maxed' ? '★ ' : chk.lock === 'points' ? '⭐ ' : chk.lock === 'cap' ? '⛔ ' : '🔒 ') + chk.error, 2); return; }
  lobbyAction('upgrade', { nodeId: id });
}
document.addEventListener('click', (e) => {
  if (e.target.closest('#chestTenOkBtn')) { audio.playSfx('uiClick'); closeChestTenModal(); return; }
  const ag = e.target.closest('#chestTenAgainBtn');
  if (ag) {
    if (ag.disabled || !chestTenLast) return;
    const cid = chestTenLast.chestId;
    closeChestTenModal();
    hubShopAction({ action: 'chest', chestId: cid, count: 10 });
  }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { const m = $('chestTenModal'); if (m && !m.classList.contains('hidden')) closeChestTenModal(); } });
lobbyEl.addEventListener('click', (e) => {
  const nd = e.target.closest('[data-technode]');
  if (nd) selectTechNode(nd.dataset.technode);
});
function techBonusLineHtml(tb) {
  if (!tb || !(tb.dmgPct || tb.ratePct || tb.rangePct)) return '<div class="techBonusLine none">🧬 科技加成：尚未點防禦塔工學科技</div>';
  const pc = (v) => '+' + Math.round((v || 0) * 100) + '%';
  return '<div class="techBonusLine">🧬 科技加成：傷害 ' + pc(tb.dmgPct) + ' / 攻速 ' + pc(tb.ratePct) + ' / 射程 ' + pc(tb.rangePct) + '</div>';
}

function splitGearNameParts(rawName) {
  const s = String(rawName || '');
  const sepIdx = s.search(/[·・]/);
  const prefix = sepIdx > 0 ? s.slice(0, sepIdx) : '';
  const body = sepIdx > 0 ? s.slice(sepIdx + 1) : s;
  const legacyMatch = body.match(/^(.*?)([（(]舊[)）])$/);
  return {
    prefix,
    base: legacyMatch ? legacyMatch[1] : body,
    legacy: legacyMatch ? legacyMatch[2] : '',
  };
}

function renderGearSlotHeadHtml(g, r, tpl) {
  const p = splitGearNameParts(g.name);
  const fullTitle = g.name + (g.level ? ' +' + g.level : '');
  const rarityLabel = p.prefix || r.name || '';
  return '<div class="gearSlotHead" title="' + esc(fullTitle) + '">'
    + '<div class="gearSlotMeta">'
    + '<span class="gIco">' + (tpl.icon || '⚙') + '</span>'
    + (rarityLabel ? '<span class="gearSlotRarity" style="color:' + r.color + '">' + esc(rarityLabel) + '</span>' : '')
    + (g.level ? '<span class="gearSlotLv">+' + g.level + '</span>' : '')
    + '</div>'
    + '<div class="gearSlotName" style="color:' + r.color + '">'
    + '<span class="gearBaseName">' + esc(p.base) + (p.legacy ? '<span class="gearLegacyTag">' + esc(p.legacy) + '</span>' : '') + '</span>'
    + '</div>'
    + '</div>';
}

function renderGearCardTitleHtml(g, r) {
  const p = splitGearNameParts(g.name);
  const fullTitle = g.name + (g.level ? ' +' + g.level : '');
  return '<b class="gearCardTitle" title="' + esc(fullTitle) + '" style="color:' + r.color + '">'
    + (p.prefix ? '<span class="gNamePrefix">' + esc(p.prefix) + '·</span>' : '')
    + '<span class="gNameCore">' + esc(p.base) + (p.legacy ? '<span class="gNameLegacy">' + esc(p.legacy) + '</span>' : '') + '</span>'
    + (g.level ? '<span class="gNameLv">+' + g.level + '</span>' : '')
    + '</b>';
}

// ---------- 🌿 20261223v 戰術與科技 → 防禦塔配裝：Lv.5 升級分支 4 選 2 入口＋選擇抽屜 ----------
let tblDrawerTower = null;
function tblBranchInfo(tk) {
  const stats = normalizeTowerBranchStats(meta.towerBranchStats);
  const unl = effectiveTowerBranchUnlocked(meta.towerBranchUnlocked, stats)[tk] || ['a', 'b']; // 🧪 測試全解鎖時顯示 4/4
  const lo = normalizeTowerBranchLoadout(meta.towerBranchLoadout, effectiveTowerBranchUnlocked(meta.towerBranchUnlocked, stats))[tk] || ['a', 'b'];
  return { stats, unl, lo };
}
function tblSlotColor(tk, bid) {
  const bd = (TOWER_BRANCHES[tk] || {})[bid] || {};
  return bd.slotColor || TOWER_BRANCH_SLOT_COLORS[bid] || '#38bdf8';
}
function tblChipHtml(tk, bid) {
  const bd = (TOWER_BRANCHES[tk] || {})[bid];
  if (!bd) return '';
  return '<span class="lsBrChip" style="--bc:' + tblSlotColor(tk, bid) + '" title="' + esc(bid.toUpperCase() + ' 分支 · ' + bd.name + '：' + (bd.desc || '')) + '"><i class="lsBrLetter">' + bid.toUpperCase() + '</i><span class="lsBrName">' + esc(bd.name) + '</span></span>';
}
function tblSlotBranchRowHtml(tk) {
  if (!TOWER_BRANCHES[tk]) return '';
  const tm = getTowerMetaEntry(tk);
  const lo = getTowerInGameBranchChoices(tk, tm.techNodes);
  const unl = getUnlockedFeatureBranches(tk, tm.techNodes);
  return '<div class="lsBranchRow"><span class="lsBrLbl">星盤分支</span>' + lo.map((bid) => tblChipHtml(tk, bid)).join('')
    + '<button type="button" class="lsBranchBtn" data-tblopen="' + tk + '" title="於 4 向星盤解鎖的 2 條特色分支即為局內 Lv.3 分支覺醒">⭐ 星盤 ' + unl.length + '/2</button></div>';
}
function tblCardBranchRowHtml(tk) {
  if (!TOWER_BRANCHES[tk]) return '';
  const tm = getTowerMetaEntry(tk);
  const lo = getTowerInGameBranchChoices(tk, tm.techNodes);
  const unl = getUnlockedFeatureBranches(tk, tm.techNodes);
  return '<div class="lcBranchRow"><span class="lcBrChips">' + lo.map((bid) => '<i class="lcBrDot" style="--bc:' + tblSlotColor(tk, bid) + '" title="' + esc(bid.toUpperCase() + ' ' + ((TOWER_BRANCHES[tk][bid] || {}).name || '')) + '">' + bid.toUpperCase() + '</i>').join('') + '</span>'
    + '<span class="lcBranchBtn" role="button" data-tblopen="' + tk + '" title="點擊開啟「' + esc(TOWER_DEFS[tk].name) + '」4 向分支星盤（已解鎖 ' + unl.length + '/2）">⭐ 星盤 ' + unl.length + '/2</span></div>';
}
function tblFmtNum(n) { return Math.max(0, Math.floor(Number(n) || 0)).toLocaleString('en-US'); }
function renderTblDrawer() {
  const ov = $('tblOverlay');
  if (!ov) return;
  const tk = tblDrawerTower;
  if (!tk || !TOWER_BRANCHES[tk]) { ov.classList.add('hidden'); return; }
  ov.classList.remove('hidden');
  const def = TOWER_DEFS[tk];
  const all = TOWER_BRANCHES[tk];
  const { stats, unl, lo } = tblBranchInfo(tk);
  if ($('tblHeadIco')) $('tblHeadIco').innerHTML = renderTowerIconSvg(tk, { cls: 'tblIcoSvg' });
  if ($('tblTitle')) $('tblTitle').textContent = def.name + ' · Lv.3 升級分支攜帶（4 選 2 · 已選 ' + lo.length + '/2）';
  if ($('tblCarry')) {
    $('tblCarry').innerHTML = '<span class="tblCarryLbl">目前出戰攜帶</span>' + lo.map((bid) => tblChipHtml(tk, bid)).join('<span class="tblCarryPlus">＋</span>')
      + '<span class="tblCarryUnl">已解鎖 ' + unl.length + ' / 4 個分支</span>';
  }
  if ($('tblGrid')) {
    $('tblGrid').innerHTML = TOWER_BRANCH_IDS.map((bid) => {
      const bd = all[bid];
      if (!bd) return '';
      const unlocked = unl.includes(bid);
      const equipped = lo.includes(bid);
      const prog = getTowerBranchMilestoneProgress(tk, bid, stats);
      const stateHtml = !unlocked
        ? '<span class="gbState lock">🔒 未解鎖</span>'
        : (equipped ? '<span class="gbState on">出戰攜帶 ✓</span>' : '<span class="gbState off">點擊攜帶</span>');
      let msHtml = '';
      if (!unlocked) {
        msHtml = '<div class="gbMsWrap tblMs"><div class="tblMsLabel">🔓 ' + esc(prog.label || '達成里程碑解鎖') + '</div>'
          + '<div class="tblMsBarRow"><div class="gbProgBar"><div class="gbProgFill" style="width:' + Math.max(0, Math.min(100, prog.pct || 0)) + '%"></div></div><b>' + tblFmtNum(prog.current) + ' / ' + tblFmtNum(prog.target) + '</b></div>'
          + (prog.altTarget ? '<div class="tblMsAlt">或另一條件：' + tblFmtNum(prog.altCurrent) + ' / ' + tblFmtNum(prog.altTarget) + '</div>' : '')
          + '</div>';
      }
      return '<button type="button" class="gbCard tblCard' + (equipped ? ' equipped' : '') + (unlocked ? '' : ' locked') + '" data-tbltower="' + tk + '" data-tblbid="' + bid + '" data-tblunl="' + (unlocked ? '1' : '0') + '" style="--bc:' + tblSlotColor(tk, bid) + '"' + (lobbyBusy ? ' disabled' : '') + '>'
        + '<div class="gbTop"><span class="gbSlotBadge">' + esc(TOWER_BRANCH_SLOT_LABELS[bid] || bid.toUpperCase()) + '</span>' + stateHtml + '</div>'
        + '<div class="gbName"><span>' + bd.icon + ' ' + esc(bd.name) + '</span><span class="gbTag">' + esc(bd.tag || '') + '</span></div>'
        + '<div class="gbDesc">' + esc(bd.desc || '') + '</div>'
        + msHtml
        + '</button>';
    }).join('');
  }
}
function openTblDrawer(tk) {
  if (!TOWER_DEFS[tk]) return;
  tacTechViewTower = tk;
  tacTechSelNode = null;
  setLobbyTab('tower_tech');
  renderTacticalTowerTechPane();
}
function closeTblDrawer() {
  if (!tblDrawerTower) return;
  tblDrawerTower = null;
  const ov = $('tblOverlay');
  if (ov) ov.classList.add('hidden');
}
function tblPickBranch(tk, bid, unlocked) {
  if (lobbyBusy) return;
  if (!unlocked) { showToast('🔒 此分支尚未解鎖，達成卡片下方的里程碑條件即可解鎖', 2.6); return; }
  // normalizeTowerBranchLoadout 第二參數要是「每座塔 → 已解鎖分支」物件，不能傳單塔陣列（否則 C/D 會被當成未解鎖而掉回 A/B）
  const unlMap = effectiveTowerBranchUnlocked(meta.towerBranchUnlocked, normalizeTowerBranchStats(meta.towerBranchStats));
  const cur = [...(normalizeTowerBranchLoadout(meta.towerBranchLoadout, unlMap)[tk] || ['a', 'b'])];
  if (cur.includes(bid)) { showToast('此分支已在攜帶清單中，請點擊另一張已解鎖分支卡片來替換', 2.4); return; }
  const next = [cur[1] || cur[0] || 'a', bid];
  meta.towerBranchLoadout[tk] = next;
  renderTblDrawer();
  renderLobby();
  send({ type: 'set_tower_branch_loadout', towerType: tk, branches: next });
}
if ($('tblOverlay')) {
  $('tblOverlay').addEventListener('click', (e) => {
    e.stopPropagation();
    if (e.target === $('tblOverlay') || e.target.closest('#tblCloseBtn') || e.target.closest('#tblDoneBtn')) { closeTblDrawer(); return; }
    const card = e.target.closest('button[data-tblbid]');
    if (card) tblPickBranch(card.dataset.tbltower || tblDrawerTower, card.dataset.tblbid, card.dataset.tblunl === '1');
  });
}

function renderLobbyGearPane() {
  const tabsEl = $('gearTowerTabs'), slotsEl = $('gearSlots'), statsEl = $('gearStatsPreview'), bagEl = $('gearBagGrid');
  if (!tabsEl || !slotsEl || !statsEl || !bagEl) return;
  if (!LOADOUT_TOWERS.includes(selectedGearTower)) selectedGearTower = 'mg';
  const bag = normalizeTowerGearBag(meta.towerGearBag);
  const eq = normalizeTowerGearEquipped(meta.towerGearEquipped, bag);
  const selDef = TOWER_DEFS[selectedGearTower];

  tabsEl.innerHTML = LOADOUT_TOWERS.map((tk) => {
    const d = TOWER_DEFS[tk];
    const cnt = (eq[tk] || []).length;
    const locked = !isTowerUnlocked(tk, hub.cleared);
    return '<button type="button" class="gearTowerTab' + (tk === selectedGearTower ? ' active' : '') + (locked ? ' locked' : '') + '" data-gtower="' + tk + '" title="' + (locked ? esc(towerUnlockText(tk)) + '（仍可預先配置裝備）' : d.name) + '">'
      + icon(d.icon) + '<span class="gtName">' + (locked ? '🔒 ' : '') + d.name + '</span><span class="gtCnt">' + cnt + '/' + TOWER_GEAR_SLOTS + '</span></button>';
  }).join('');

  const eqGears = getEquippedGearsForTower(bag, eq, selectedGearTower);
  if ($('gearTowerTitle')) $('gearTowerTitle').textContent = selDef.name + ' · 裝備槽（' + eqGears.length + '/' + TOWER_GEAR_SLOTS + '）' + (isTowerUnlocked(selectedGearTower, hub.cleared) ? '' : ' · ' + towerUnlockText(selectedGearTower));

  let slotsHtml = '';
  for (let i = 0; i < TOWER_GEAR_SLOTS; i++) {
    const g = eqGears[i];
    if (g) {
      const r = GEAR_RARITIES[g.rarity] || GEAR_RARITIES.uncommon;
      const tpl = GEAR_TEMPLATES[g.templateId] || {};
      const gs = computeGearStats(g, selectedGearTower);
      slotsHtml += '<div class="gearSlot" style="border-color:' + r.color + '">'
        + renderGearSlotHeadHtml(g, r, tpl)
        + '<div class="gearSlotTags">' + gs.tags.map(esc).join('<br>') + '</div>'
        + '<button type="button" class="gearSlotUnequip" data-gact="unequip" data-gid="' + esc(g.id) + '"' + (lobbyBusy ? ' disabled' : '') + '>卸下</button>'
        + '</div>';
    } else {
      slotsHtml += '<div class="gearSlot empty">槽位 ' + (i + 1) + '<br><small>點下方裝備穿上</small></div>';
    }
  }
  slotsEl.innerHTML = slotsHtml;

  const myTowerTech = towerTechBonusOf(meta.techTree);
  const st = computeTowerCombatStats(selectedGearTower, 1, eqGears, myTowerTech);
  const rows = selectedGearTower === 'barracks'
    ? [
        ['英雄', '1 位'],
        ['英雄血量', st.soldierHp],
        ['英雄傷害', st.soldierDmg],
        ['攻速', (1 / st.soldierAtkCd).toFixed(2) + '/秒'],
      ]
    : [
        ['傷害', st.damage],
        ['攻速', st.aps + '/秒'],
        ['射程', st.globalRange ? '全圖' : st.range],
        ['暴擊', Math.round(st.critChance * 100) + '% (×' + st.critMult + ')'],
      ];
  statsEl.innerHTML = '<div class="gsRow">' + rows.map(([k, v]) => '<div class="gsItem"><span>' + k + '</span><b>' + v + '</b></div>').join('') + '</div>'
    + (st.effects.length
      ? '<div class="gsEffects">' + st.effects.map((e) => '<span class="gsTag">' + esc(e) + '</span>').join('') + '</div>'
      : '<div class="gsNone">尚未觸發特殊詞條（從下方裝備庫挑選模組裝上）</div>');
  statsEl.innerHTML += synergyHtml(eqGears, selectedGearTower);
  statsEl.innerHTML += techBonusLineHtml(myTowerTech);
  if (selectedGearTower === 'aura') {
    const au = computeAuraStats(1, eqGears, myTowerTech);
    statsEl.innerHTML = '<div class="auraSelfLine">✨ 光環範圍 ' + au.radius + ' · 友方塔攻速 +' + Math.round(au.rate * 100) + '% · 暴擊 +' + Math.round(au.crit * 100) + '% · 暴傷 +' + Math.round(au.critDmg * 100) + '%（Lv1）</div>' + statsEl.innerHTML;
  }

    // 合成模式的塔分頁是隱藏的，且合成可混搭不同塔的裝備，因此合成模式一律顯示全部裝備
  const onlyTower = gearBagOnlyTower && gearMode !== 'fuse';
  const usable = bag.filter((g) => isGearAllowedOnTower(g, selectedGearTower));
  const filterBtn = $('gearTowerFilterBtn');
  if (filterBtn) {
    filterBtn.classList.toggle('hidden', gearMode === 'fuse');
    filterBtn.classList.toggle('active', gearBagOnlyTower);
    filterBtn.setAttribute('aria-pressed', gearBagOnlyTower ? 'true' : 'false');
    filterBtn.textContent = gearBagOnlyTower ? '🔎 僅看本塔' : '📚 全部裝備';
    filterBtn.title = gearBagOnlyTower ? '目前只顯示「' + selDef.name + '」可用的裝備（本塔專屬＋舊版通用），點一下改為顯示全部裝備' : '目前顯示全部裝備，點一下改為只看「' + selDef.name + '」可用的裝備';
  }
  if ($('gearBagTitle')) $('gearBagTitle').textContent = onlyTower
    ? '🎒 防禦塔裝備庫（' + selDef.name + '可用 ' + usable.length + ' 件｜總計 ' + bag.length + '/' + TOWER_GEAR_MAX_BAG + '）'
    : '🎒 防禦塔裝備庫（' + bag.length + '/' + TOWER_GEAR_MAX_BAG + '）' + (gearMode === 'fuse' ? ' · 合成可混搭不同塔的裝備' : '');
  const bulkBtn = $('gearBulkDismantle');
  const hasBulk = bag.some((g) => !findGearEquippedTower(eq, g.id) && ((GEAR_RARITIES[g.rarity]?.rank || 1) <= 2));
  if (bulkBtn) bulkBtn.disabled = !hasBulk || lobbyBusy;

  const sorted = [...bag].sort((a, b) => {
    const ra = GEAR_RARITIES[a.rarity]?.rank || 0, rb = GEAR_RARITIES[b.rarity]?.rank || 0;
    if (rb !== ra) return rb - ra;
    return (b.level || 0) - (a.level || 0);
  });

  if (!sorted.length) {
    bagEl.innerHTML = '<div class="gearEmpty">目前還沒有防禦塔裝備。進入關卡過關後，到中央大樹收成豐收獎勵即可獲得並永久保存！</div>';
    renderFusionPanel();
    return;
  }

  renderFusionPanel();
  if (gearMode === 'fuse') {
    if (!sorted.length) { bagEl.innerHTML = '<div class="gearEmpty">目前還沒有防禦塔裝備。</div>'; return; }
    const anchor = items0Rarity();
    bagEl.innerHTML = sorted.map((g) => {
      const r = GEAR_RARITIES[g.rarity] || GEAR_RARITIES.uncommon;
      const tpl = GEAR_TEMPLATES[g.templateId] || {};
      const eqTk = findGearEquippedTower(eq, g.id);
      const sel = fuseSel.includes(g.id);
      const dim = !!eqTk || !!g.locked || g.rarity === 'mythic' || (!!anchor && g.rarity !== anchor && !sel);
      const gs = computeGearStats(g, selectedGearTower);
      return '<div class="gearCard fusePick' + (sel ? ' fuseSel' : '') + (dim ? ' fuseDim' : '') + '" data-fusepick="' + esc(g.id) + '" style="border-color:' + r.color + '">'
        + '<div class="gearCardTop"><span class="gIco">' + (tpl.icon || '⚙') + '</span>'
        + '<div class="gName">' + renderGearCardTitleHtml(g, r) + '<small>' + r.name + ' · Lv+' + (g.level || 0) + '</small></div>'
        + (g.locked ? '<span class="gearEqBadge gearLockBadge" style="background:#b45309">🔒 已鎖定</span>' : '')
        + (eqTk ? '<span class="gearEqBadge">已裝：' + TOWER_DEFS[eqTk].name + '</span>' : sel ? '<span class="gearEqBadge">✨ 已放入</span>' : '')
        + '</div><div class="gearCardTags">' + gs.tags.map((t) => '<span>' + esc(t) + '</span>').join('') + '</div></div>';
    }).join('');
    return;
  }
  if (onlyTower && !usable.length) {
    bagEl.innerHTML = '<div class="gearEmpty">目前沒有「' + esc(selDef.name) + '」可使用的裝備，可點上方切換查看「全部裝備」</div>';
    return;
  }
  const ordered = onlyTower
    ? sorted.filter((g) => isGearAllowedOnTower(g, selectedGearTower))
    : [...sorted].sort((a, b) => (isGearAllowedOnTower(b, selectedGearTower) ? 1 : 0) - (isGearAllowedOnTower(a, selectedGearTower) ? 1 : 0));
  bagEl.innerHTML = ordered.map((g) => {
    const r = GEAR_RARITIES[g.rarity] || GEAR_RARITIES.uncommon;
    const tpl = GEAR_TEMPLATES[g.templateId] || {};
    const eqTk = findGearEquippedTower(eq, g.id);
    const onCur = eqTk === selectedGearTower;
    const allowed = isGearAllowedOnTower(g, selectedGearTower);
    const reqName = tpl.towerType && TOWER_DEFS[tpl.towerType] ? TOWER_DEFS[tpl.towerType].name : '';
    const ownerTag = reqName ? '【' + reqName + '專屬】' : (tpl.legacy ? '【舊版通用】' : '');
    const gs = computeGearStats(g, tpl.towerType || selectedGearTower);
    const maxed = (g.level || 0) >= TOWER_GEAR_MAX_LEVEL;
    const upCost = smithCost(gearUpgradeCost(g), meta.techTree);
    const smithDisc = computeTechBonuses(meta.techTree).smithDiscount;
    const disVal = gearDismantleValue(g);
    const canUp = !maxed && (meta.diamonds || 0) >= upCost && !lobbyBusy;
    return '<div class="gearCard' + (allowed ? '' : ' fuseDim') + (g.locked ? ' gearLocked' : '') + '" style="border-color:' + r.color + '">'
      + '<div class="gearCardTop"><span class="gIco">' + (tpl.icon || '⚙') + '</span>'
      + '<div class="gName">' + renderGearCardTitleHtml(g, r)
      + '<small>' + r.name + ' · Lv+' + (g.level || 0) + '/' + TOWER_GEAR_MAX_LEVEL + (ownerTag ? ' · ' + ownerTag : '') + '</small></div>'
      + (g.locked ? '<span class="gearEqBadge gearLockBadge" style="background:#b45309">🔒 已鎖定</span>' : '')
      + (eqTk ? '<span class="gearEqBadge">已裝：' + TOWER_DEFS[eqTk].name + '</span>' : '')
      + '</div>'
      + '<div class="gearCardTags">' + gs.tags.map((t) => '<span>' + esc(t) + '</span>').join('') + '</div>'
      + '<div class="gearCardBtns">'
      + (onCur
        ? '<button type="button" class="gearBtnEq un" data-gact="unequip" data-gid="' + esc(g.id) + '"' + (lobbyBusy ? ' disabled' : '') + '>卸下</button>'
        : allowed
          ? '<button type="button" class="gearBtnEq" data-gact="equip" data-gid="' + esc(g.id) + '"' + (lobbyBusy ? ' disabled' : '') + '>' + (eqTk ? '轉裝到此塔' : '裝備') + '</button>'
          : '<button type="button" class="gearBtnEq" disabled title="此裝備為' + esc(reqName) + '專屬">限 ' + esc(reqName) + '</button>')
      + '<button type="button" class="gearBtnUp" data-gact="upgrade" data-gid="' + esc(g.id) + '"' + (canUp ? '' : ' disabled') + '>' + (maxed ? '已滿級' : '強化 💎' + upCost + (smithDisc > 0 ? ' <small class="smithDisc">-' + Math.round(smithDisc * 100) + '%</small>' : '')) + '</button>'
      + (tpl.legacy ? '<button type="button" class="gearBtnEq" style="background:#7c3aed" data-gact="convert_open" data-gid="' + esc(g.id) + '"' + (lobbyBusy || g.locked ? ' disabled title="🔒 已鎖定，請先解除鎖定"' : '') + '>🎲 免費隨機轉專屬</button>' : '')
      + '<button type="button" class="gearBtnEq gearLockBtn" data-gact="' + (g.locked ? 'unlock' : 'lock') + '" data-gid="' + esc(g.id) + '"' + (lobbyBusy ? ' disabled' : '') + ' title="' + (g.locked ? '解除鎖定後才能分解、重鑄、合成或轉換' : '鎖定後不會被分解、重鑄、合成或轉換') + '">' + (g.locked ? '🔒 解除鎖定' : '🔓 鎖定') + '</button>'
      + '<button type="button" class="gearBtnDis" data-gact="dismantle" data-gid="' + esc(g.id) + '"' + (eqTk || g.locked || lobbyBusy ? ' disabled title="' + (g.locked ? '🔒 已鎖定，請先解除鎖定' : '請先卸下再分解') + '"' : '') + '>分解 +' + disVal + '💎</button>'
      + '</div>'
      + (tpl.legacy && convertingLegacyGearId === g.id ? (() => {
        return '<div class="legacyConvBox" style="margin-top:8px;padding:8px;border-radius:8px;background:rgba(124,58,237,.16);border:1px solid rgba(167,139,250,.45);display:flex;flex-direction:column;gap:6px">'
          + '<div style="font-size:12px;color:#e9d5ff"><b>🎲 免費隨機轉換為專屬裝備</b>（由系統隨機決定轉成哪一座塔的哪一件專屬裝備，無法指定）</div>'
          + '<div style="font-size:11px;color:#c4b5fd">保留 ' + r.name + ' 品質與 Lv+' + (g.level || 0) + ' 強化等級，0 費用；若原本裝在其他塔上且不符合新裝備的專屬限制，會自動卸下。</div>'
          + '<div style="display:flex;gap:6px">'
          + '<button type="button" class="gearBtnEq" style="background:#16a34a" data-gact="convert_confirm" data-gid="' + esc(g.id) + '"' + (lobbyBusy ? ' disabled' : '') + '>確認隨機轉換</button>'
          + '<button type="button" class="gearBtnDis" data-gact="convert_cancel" data-gid="' + esc(g.id) + '">取消</button>'
          + '</div></div>';
      })() : '')
      + '</div>';
  }).join('');
  addReforgeButtons();
}

let tacTechViewTower = null;
let tacTechSelNode = null;
let tacTechCatFilter = 'all';
let tacTechResetArmedTower = null;
let tacTechResetArmedUntil = 0;

function pickDefaultTowerForTech() {
  for (const tk of LOADOUT_TOWERS) {
    if (getTowerMetaEntry(tk).avail > 0) return tk;
  }
  return LOADOUT_TOWERS[0] || 'mg';
}

let tacTechSocketPickerOpen = false;
let tacTechDrawerMode = null; // null | 'node' | 'core'
let tacTechSummaryOpen = false;
let tacTechJustSocketedTower = '';
const tacTechView = { zoom: 1, panX: 0, panY: 0, autoFit: true };

function updateLobbyHeaderForTab() {
  if (!lobbyEl) return;
  const isTactics = lobbyStation === 'tactics' || lobbyTab === 'loadout' || lobbyTab === 'tech' || lobbyTab === 'tower_tech';
  lobbyEl.classList.toggle('tacticsStation', isTactics);
  const isTowerTech = isTactics && lobbyTab === 'tower_tech';
  const matsBox = $('lobbyTechMats');
  if (matsBox) {
    matsBox.classList.toggle('hidden', !isTowerTech);
    if (isTowerTech) {
      const mats = meta.materials || {};
      matsBox.innerHTML = ''
        + '<span class="ttMatChip" title="生命樹露：點選內圈基礎分枝">💧 <b>' + (mats.tree_dew || 0) + '</b></span>'
        + '<span class="ttMatChip" title="精煉微塵：點選植核專屬外圈分枝">✨ <b>' + (mats.refine_dust || 0) + '</b></span>'
        + '<span class="ttMatChip" title="領主精魄：點選 ★3 終極大節點">👑 <b>' + (mats.lord_essence || 0) + '</b></span>';
    }
  }
  const diaEl = lobbyEl.querySelector('.lobbyDia');
  const redEl = $('lobbyRedDiaBox');
  const goldEl = $('lobbyGoldBox');
  if (diaEl) diaEl.classList.toggle('tactHideCur', isTowerTech);
  if (redEl) redEl.classList.toggle('tactHideCur', isTowerTech);
  if (goldEl) goldEl.classList.toggle('tactHideCur', isTowerTech);
}

function applyStarViewTransform(recalcAutoFit = false) {
  const stage = $('ttPlanBStage');
  const world = $('ttStarWorld');
  if (!stage || !world) return;
  if (recalcAutoFit || tacTechView.autoFit) {
    const sw = stage.clientWidth || 960;
    const sh = stage.clientHeight || 520;
    const fit = Math.min((sw - 24) / 860, (sh - 20) / 520);
    tacTechView.zoom = Math.max(0.75, Math.min(1.38, Number(fit.toFixed(3))));
    tacTechView.panX = 0;
    tacTechView.panY = 0;
    tacTechView.autoFit = false;
  }
  world.style.transform = 'translate(-50%, -50%) translate(' + tacTechView.panX.toFixed(1) + 'px, ' + tacTechView.panY.toFixed(1) + 'px) scale(' + tacTechView.zoom.toFixed(3) + ')';
}

function bindTacticalStarInteractions() {
  const root = $('tacticalTowerTechRoot');
  if (!root || root.dataset.starBound === '1') return;
  root.dataset.starBound = '1';

  // 滾輪縮放 (0.75x ~ 1.6x)
  root.addEventListener('wheel', (e) => {
    const stage = e.target.closest('#ttPlanBStage');
    if (!stage || e.target.closest('.ttFloatDrawer') || e.target.closest('.ttSummaryPopover')) return;
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.1 : 0.91;
    tacTechView.zoom = Math.max(0.75, Math.min(1.6, Number((tacTechView.zoom * factor).toFixed(3))));
    tacTechView.autoFit = false;
    applyStarViewTransform(false);
  }, { passive: false });

  // 滑鼠拖曳平移 ＋ 點擊空白處收起抽屜
  let dragging = false;
  let moved = false;
  let startX = 0, startY = 0, origPanX = 0, origPanY = 0;
  root.addEventListener('mousedown', (e) => {
    if (e.button !== 0) return;
    const stage = e.target.closest('#ttPlanBStage');
    if (!stage) return;
    if (e.target.closest('button, .ttFloatDrawer, .ttSummaryPopover')) return;
    dragging = true;
    moved = false;
    startX = e.clientX;
    startY = e.clientY;
    origPanX = tacTechView.panX;
    origPanY = tacTechView.panY;
    stage.classList.add('isDragging');
  });
  window.addEventListener('mousemove', (e) => {
    if (!dragging) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) moved = true;
    tacTechView.panX = Math.max(-360, Math.min(360, origPanX + dx));
    tacTechView.panY = Math.max(-240, Math.min(240, origPanY + dy));
    tacTechView.autoFit = false;
    applyStarViewTransform(false);
  });
  window.addEventListener('mouseup', () => {
    if (!dragging) return;
    dragging = false;
    const stage = $('ttPlanBStage');
    if (stage) stage.classList.remove('isDragging');
    if (!moved && (tacTechDrawerMode || tacTechSummaryOpen)) {
      tacTechDrawerMode = null;
      tacTechSummaryOpen = false;
      renderTacticalTowerTechPane();
    }
  });

  // Hover 預覽浮動提示框
  root.addEventListener('mouseover', (e) => {
    const nodeBtn = e.target.closest('.ttPlanBNode');
    const tip = $('ttHoverTip');
    const stage = $('ttPlanBStage');
    if (!nodeBtn || !tip || !stage) return;
    const nm = nodeBtn.dataset.tipName || '';
    const rk = nodeBtn.dataset.tipRank || '';
    const ef = nodeBtn.dataset.tipEff || '';
    tip.innerHTML = '<div class="ttTipTop"><b>' + esc(nm) + '</b><span>' + esc(rk) + '</span></div>'
      + '<div class="ttTipEff">' + esc(ef) + '</div>'
      + '<div class="ttTipHint">點擊於右側檢視並升級</div>';
    tip.classList.remove('hidden');
    const sr = stage.getBoundingClientRect();
    const nr = nodeBtn.getBoundingClientRect();
    const cx = nr.left - sr.left + nr.width / 2;
    const topY = nr.top - sr.top;
    const tipW = tip.offsetWidth || 220;
    const tipH = tip.offsetHeight || 64;
    const left = Math.max(10, Math.min(sr.width - tipW - 10, cx - tipW / 2));
    const top = topY - tipH - 10 > 8 ? (topY - tipH - 10) : (nr.bottom - sr.top + 10);
    tip.style.left = left.toFixed(0) + 'px';
    tip.style.top = top.toFixed(0) + 'px';
  });
  root.addEventListener('mouseout', (e) => {
    const nodeBtn = e.target.closest('.ttPlanBNode');
    if (!nodeBtn) return;
    if (e.relatedTarget && nodeBtn.contains(e.relatedTarget)) return;
    const tip = $('ttHoverTip');
    if (tip) tip.classList.add('hidden');
  });

  window.addEventListener('resize', () => {
    if (lobbyOpen && lobbyTab === 'tower_tech') applyStarViewTransform(true);
  });
}

function renderTacticalTowerTechPane() {
  const root = $('tacticalTowerTechRoot');
  if (!root) return;
  bindTacticalStarInteractions();
  updateLobbyHeaderForTab();

  if (!tacTechViewTower || !LOADOUT_TOWERS.includes(tacTechViewTower)) {
    tacTechViewTower = pickDefaultTowerForTech();
  }
  const matchCat = (tk, f) => {
    if (f === 'all') return true;
    const c = getTowerCategory(tk);
    if (f === 'sup') return c === 'support' || c === 'economy';
    return c === f;
  };
  const filteredTowers = LOADOUT_TOWERS.filter((tk) => matchCat(tk, tacTechCatFilter));
  if (filteredTowers.length && !filteredTowers.includes(tacTechViewTower)) {
    tacTechViewTower = filteredTowers[0];
    tacTechSelNode = null;
    tacTechDrawerMode = null;
  }

  const tk = tacTechViewTower;
  const def = TOWER_DEFS[tk] || { name: tk };
  const tr = _TTT[tk];
  if (!tr) return;
  const m = getTowerMetaEntry(tk);

  // 4 顆精簡篩選小鈕：全／攻／防／輔
  const filterDefs = [
    { id: 'all', label: '全', color: '#94a3b8' },
    { id: 'offense', label: '攻', color: '#f87171' },
    { id: 'defense', label: '防', color: '#60a5fa' },
    { id: 'sup', label: '輔', color: '#34d399' },
  ];
  const catPills = filterDefs.map((fd) => {
    const on = tacTechCatFilter === fd.id;
    return '<button type="button" class="ttCompactCatBtn' + (on ? ' active' : '') + '" data-tactt="cat" data-cat="' + fd.id + '" style="--cc:' + fd.color + '">'
      + fd.label + '</button>';
  }).join('');

  const cores = Array.isArray(meta.plantCores) ? meta.plantCores : [];
  const tpc = normalizeTowerPlantCores(meta.towerPlantCores, cores, meta.equippedPlantCoreId || '');
  const aceCoreId = meta.equippedPlantCoreId || '';

  // 單行 13 塔小方格列（使用 /ui/towers/<tk>.png 3D 縮圖）
  const towerStrip = filteredTowers.map((tId) => {
    const tDef = TOWER_DEFS[tId] || { name: tId };
    const tm = getTowerMetaEntry(tId);
    const tCat = TOWER_CATEGORIES[getTowerCategory(tId)] || { color: '#94a3b8', name: '主攻' };
    const active = tId === tk;
    const unlN = getUnlockedFeatureBranches(tId, tm.techNodes).length;
    const cid = tpc[tId] || '';
    const cObj = cid ? cores.find((c) => c.id === cid) : null;
    const isAce = !!(cObj && aceCoreId && cObj.id === aceCoreId);
    const badgeTxt = cObj ? ('★' + (cObj.stars || 1)) : (unlN + '/2');
    return '<button type="button" class="ttCompactTile' + (active ? ' active' : '') + (cObj ? ' hasCore' : '') + '" data-tactt="open" data-tower="' + tId + '"'
      + ' title="' + esc(tDef.name + '（' + tCat.name + ' · 分支 ' + unlN + '/2' + (cObj ? ' · ' + cObj.name + ' ★' + (cObj.stars || 1) : '') + '）') + '">'
      + '<img class="ttCompactTileImg" src="/ui/towers/' + encodeURIComponent(tId) + '.png" alt="' + esc(tDef.name) + '" />'
      + '<span class="ttCompactTileBadge' + (cObj ? ' star' : '') + '">' + badgeTxt + '</span>'
      + (isAce ? '<span class="ttCompactAceDot" title="本場出戰王牌塔">👑</span>' : '')
      + '</button>';
  }).join('');

  const curCat = TOWER_CATEGORIES[getTowerCategory(tk)] || { icon: '⚔️', name: '主攻', color: '#f87171' };
  const socketedId = tpc[tk] || '';
  const socketedCore = socketedId ? (cores.find((c) => c.id === socketedId) || null) : null;
  const ownedCoresForTower = cores.filter((c) => c.towerType === tk);
  const isAceTower = !!(socketedCore && aceCoreId === socketedCore.id);
  const smithDiscount = computeTechBonuses(meta.techTree).smithDiscount || 0;
  const mats = meta.materials || {};
  const refundMats = towerTechRefundMaterials(tk, m.techNodes, m.spentMaterials);
  const totalRefundMat = (refundMats.tree_dew || 0) + (refundMats.refine_dust || 0) + (refundMats.lord_essence || 0);
  const armed = totalRefundMat > 0 && tacTechResetArmedTower === tk && Date.now() < tacTechResetArmedUntil;
  const refundText = [
    refundMats.tree_dew ? '💧' + refundMats.tree_dew : '',
    refundMats.refine_dust ? '✨' + refundMats.refine_dust : '',
    refundMats.lord_essence ? '👑' + refundMats.lord_essence : '',
  ].filter(Boolean).join(' ');

  root.innerHTML = '<div class="ocWorkspace ttPlanBWorkspace" data-tt-tower="' + tk + '">'
    + '<div class="ttCompactStrip">'
    + '<div class="ttCompactCats">' + catPills + '</div>'
    + '<div class="ttCompactTiles">' + towerStrip + '</div>'
    + '</div>'
    + renderTowerTechTreeHtml({
      towerId: tk,
      towerName: def.name,
      towerCat: curCat,
      techNodes: m.techNodes,
      materials: mats,
      socketedCore,
      ownedCoresForTower,
      isAceTower,
      smithDiscount,
      selectedNodeId: tacTechSelNode,
      drawerMode: tacTechDrawerMode,
      summaryOpen: tacTechSummaryOpen,
      resetArmed: armed,
      totalRefundMat,
      refundText,
      justSocketed: tacTechJustSocketedTower === tk,
    })
    + '</div>';

  requestAnimationFrame(() => applyStarViewTransform(false));
}

function openLobby(opts = {}) {
  lobbyOpen = true;
  loadoutDraft = null; // 每次打開大廳都以已儲存的 3 座配裝為準
  tacTechViewTower = null;
  tacTechSelNode = null;
  tacTechDrawerMode = null;
  tacTechSummaryOpen = false;
  tacTechView.autoFit = true;
  lobbyFromGame = !!opts.fromGame;
  lobbyPostGame = !!opts.postGame;
  lobbyBannerText = opts.banner || '';
  stageDrawerOpen = false; stageMapSelected = null;
  lobbyEl.classList.remove('hidden');
  joinEl.classList.add('hidden');
  if (lobbyFromGame) { hudEl.classList.add('hidden'); clearHeldButtons(); keysClear(); if (document.pointerLockElement) { suppressUnlockMenu = true; document.exitPointerLock(); } if (invOpen) toggleInventory(false); closeSettings(); }
  if (opts.tab === 'skins' || opts.tab === 'shop') lobbyStation = 'shop';
  else if (opts.tab === 'loadout' || opts.tab === 'tech' || opts.tab === 'tower_tech') lobbyStation = 'tactics';
  setLobbyTab(opts.tab || 'home');
  renderLobby();
  refreshLobbyProfile();
}
let expReturnAfterShortcut = false;
function closeLobbyToGame() {
  if (expReturnAfterShortcut && lobbyStation !== 'core') {
    expReturnAfterShortcut = false;
    closeTblDrawer();
    lobbyStation = 'core';
    setLobbyTab('stages');
    applyStationTabs();
    renderLobby();
    return;
  }
  expReturnAfterShortcut = false;
  closeTblDrawer();
  const wasPost = lobbyPostGame;
  lobbyOpen = false;
  lobbyPostGame = false;
  lobbyBannerText = '';
  lobbyEl.classList.add('hidden');
  shopTurntable.stop();
  hudEl.classList.remove('hidden');
  if (wasPost) {
    if (gs.over) send({ type: 'restart' });
    else send({ type: 'sync_loadout' });
  }
  updateBuildBar();
}
async function refreshLobbyProfile() {
  if (!authToken) return;
  try {
    const r = await fetch('/api/auth/profile', { headers: { Authorization: 'Bearer ' + authToken } });
    if (r.ok) {
      const d = await r.json();
      if (d.ok && d.profile) { lobbyProfile = d.profile; applyMeta(d.profile); renderLobby(); }
    } else if (r.status === 401 || r.status === 404) { try { localStorage.removeItem(LS_TOKEN); } catch {} }
  } catch {}
}
async function choosePlayerColor(hex) {
  const c = validPlayerColor(hex);
  if (!c || lobbyBusy) return;
  meta.playerColor = c;
  renderPlayerColorRow();
  await lobbyAction('color', { color: c });
}
async function lobbyAction(kind, payload) {
  if (lobbyBusy) return;
  lobbyBusy = true; $('lobbyErr').textContent = '';
  renderLobby();
  try {
    if (authToken) {
      const r = await fetch('/api/meta/' + kind, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + authToken }, body: JSON.stringify({ token: authToken, ...payload }) });
      let d = {};
      try { d = await r.json(); } catch {}
      if (d.profile) { lobbyProfile = { ...(lobbyProfile || {}), ...d.profile }; applyMeta(d.profile); }
      if (!d.ok) $('lobbyErr').textContent = d.error || '無法完成，請稍後再試';
      else audio.playSfx(kind === 'skin' ? 'skinEquip' : (kind === 'appearance' ? 'customApply' : 'socketCore'), { level: 3 });
      if (d.ok && d.result && d.result.action === 'fuse') lastFuseResult = d.result;
    } else if (kind === 'loadout') {
      meta.towerLoadout = normalizeLoadout(payload.loadout, hub.cleared);
      if (!hasJoined) meta.activeLoadout = [...meta.towerLoadout];
      if (hasJoined && ws && ws.readyState === 1) {
        send({ type: 'guest_meta', action: 'loadout', loadout: meta.towerLoadout });
        await new Promise((res) => setTimeout(res, 120));
      }
      audio.playSfx('placeTower');
    } else if ((kind === 'color' || kind === 'appearance' || kind === 'buy_mount' || kind === 'equip_mount' || kind === 'reset_tech') && hasJoined && ws && ws.readyState === 1) {
      if (kind === 'appearance') {
        meta.appearance = normalizeAppearance(payload.appearance);
        if (avatar) buildPlayerMesh(avatar, meta.skin, meta.appearance);
        audio.playSfx('customApply');
      }
      send({ type: 'guest_meta', action: kind, color: payload.color, mountId: payload.mountId, appearance: payload.appearance });
      await new Promise((res) => setTimeout(res, 200));
    } else if (kind === 'gear' && hasJoined && ws && ws.readyState === 1) {
      send({ type: 'guest_meta', action: 'gear', gear: payload });
      await new Promise((res) => setTimeout(res, 180));
    } else if (hasJoined && ws && ws.readyState === 1) {
      send({ type: 'guest_meta', action: kind === 'upgrade' ? 'upgrade' : payload.action, nodeId: payload.nodeId, skinId: payload.skinId });
      await new Promise((res) => setTimeout(res, 250));
    } else {
      $('lobbyErr').textContent = '請先登入帳號';
    }
  } catch { $('lobbyErr').textContent = '無法連線到伺服器'; }
  finally { lobbyBusy = false; renderLobby(); }
}
lobbyEl.addEventListener('click', (e) => {
  const tblBtn = e.target.closest('[data-tblopen]');
  if (tblBtn) { e.preventDefault(); e.stopPropagation(); openTblDrawer(tblBtn.dataset.tblopen); return; }
  // 嚴格互動規則：點擊任何科技樹節點僅選取檢視（開啟右側抽屜），絕不發送升級封包
  const ttSelEl = e.target.closest('[data-tt-sel]');
  if (ttSelEl) {
    tacTechSelNode = ttSelEl.dataset.ttSel;
    tacTechDrawerMode = 'node';
    tacTechSummaryOpen = false;
    audio.playSfx('starInspect'); renderTacticalTowerTechPane(); return;
  }
  const ttUpEl = e.target.closest('[data-tt-up]');
  if (ttUpEl) {
    if (tacTechViewTower && ttUpEl.dataset.ttUp) send({ type: 'upgrade_tower_tech_node', towerType: tacTechViewTower, nodeId: ttUpEl.dataset.ttUp });
    return;
  }
  const tactt = e.target.closest('[data-tactt]');
  if (tactt) {
    const act = tactt.dataset.tactt;
    if (act === 'cat') {
      tacTechCatFilter = tactt.dataset.cat || 'all';
      tacTechResetArmedUntil = 0;
      tacTechDrawerMode = null;
      tacTechSummaryOpen = false;
      audio.playSfx('uiClick'); renderTacticalTowerTechPane(); return;
    }
    if (act === 'open') {
      tacTechViewTower = tactt.dataset.tower;
      tacTechSelNode = null;
      tacTechResetArmedUntil = 0;
      tacTechDrawerMode = null;
      tacTechSummaryOpen = false;
      tacTechView.autoFit = true;
      audio.playSfx('uiClick'); renderTacticalTowerTechPane(); return;
    }
    if (act === 'open-core-drawer' || act === 'toggle-socket') {
      tacTechDrawerMode = tacTechDrawerMode === 'core' ? null : 'core';
      tacTechSummaryOpen = false;
      audio.playSfx('uiClick'); renderTacticalTowerTechPane(); return;
    }
    if (act === 'close-drawer') {
      tacTechDrawerMode = null;
      audio.playSfx('uiClick'); renderTacticalTowerTechPane(); return;
    }
    if (act === 'toggle-summary') {
      tacTechSummaryOpen = !tacTechSummaryOpen;
      audio.playSfx('uiClick'); renderTacticalTowerTechPane(); return;
    }
    if (act === 'recenter') {
      tacTechView.autoFit = true;
      applyStarViewTransform(true);
      audio.playSfx('uiClick'); return;
    }
    if (act === 'do-socket') {
      if (tacTechViewTower) {
        audio.playSfx('uiClick');
        send({ type: 'plant_core_socket', towerType: tacTechViewTower, coreId: tactt.dataset.coreId || '' });
      }
      return;
    }
    if (act === 'go-forge') {
      audio.playSfx('uiClick');
      closeLobbyToGame();
      plantCoreUI.open('identify');
      return;
    }
    if (act === 'set-ace') {
      if (tacTechViewTower) {
        audio.playSfx('uiClick');
        send({ type: 'plant_core_set_ace', towerType: tacTechViewTower });
      }
      return;
    }
    if (act === 'sel' || act === 'node') {
      tacTechSelNode = tactt.dataset.node;
      audio.playSfx('uiClick'); renderTacticalTowerTechPane(); return;
    }
    if (act === 'up') {
      if (tacTechViewTower && tactt.dataset.node) send({ type: 'upgrade_tower_tech_node', towerType: tacTechViewTower, nodeId: tactt.dataset.node });
      return;
    }
    if (act === 'reset') {
      if (!tacTechViewTower) return;
      const tmR = getTowerMetaEntry(tacTechViewTower);
      const rm = towerTechRefundMaterials(tacTechViewTower, tmR.techNodes, tmR.spentMaterials);
      const spent = (rm.tree_dew || 0) + (rm.refine_dust || 0) + (rm.lord_essence || 0);
      if (spent <= 0) return;
      if (tacTechResetArmedTower !== tacTechViewTower || Date.now() >= tacTechResetArmedUntil) {
        tacTechResetArmedTower = tacTechViewTower;
        tacTechResetArmedUntil = Date.now() + 4500;
        audio.playSfx('uiClick');
        renderTacticalTowerTechPane();
        setTimeout(() => { if (Date.now() >= tacTechResetArmedUntil) renderTacticalTowerTechPane(); }, 4600);
        return;
      }
      tacTechResetArmedUntil = 0;
      tacTechResetArmedTower = null;
      send({ type: 'reset_tower_tech_tree', towerType: tacTechViewTower });
      return;
    }
    return;
  }
  const gl = e.target.closest('button[data-goloadout]');
  if (gl) { setLobbyTab('loadout'); return; }
  const lt = e.target.closest('[data-ltower]');
  if (lt) {
    const tk = lt.dataset.ltower;
    if (!LOADOUT_TOWERS.includes(tk)) return;
    if (!isTowerUnlocked(tk, hub.cleared)) { $('lobbyErr').textContent = (TOWER_DEFS[tk]?.name || '') + ' 尚未解鎖（' + towerUnlockText(tk).replace('🔒 ', '') + '）'; return; }
    const draft = loadoutDraft ? [...loadoutDraft] : normalizeLoadout(meta.towerLoadout, hub.cleared);
    const idx = draft.indexOf(tk);
    if (idx >= 0) {
      draft.splice(idx, 1); // 再點一次取消
    } else if (draft.length < LOADOUT_SIZE) {
      draft.push(tk);
    } else {
      $('lobbyErr').textContent = '已選滿 3 座，請先點掉一座已選的防禦塔再換';
      return;
    }
    loadoutDraft = draft;
    $('lobbyErr').textContent = draft.length === LOADOUT_SIZE ? '' : '請選滿 3 座防禦塔（目前已選 ' + draft.length + '/3）';
    if (draft.length === LOADOUT_SIZE) { renderLobby(); lobbyAction('loadout', { loadout: [...draft] }); }
    else renderLobby();
    return;
  }
  const up = e.target.closest('button[data-upgrade]');
  if (up) { lobbyAction('upgrade', { nodeId: up.dataset.upgrade }); return; }
  const gm = e.target.closest('button[data-gearmode]');
  if (gm) { gearMode = gm.dataset.gearmode === 'fuse' ? 'fuse' : 'equip'; fuseResult = null; $('lobbyErr').textContent = ''; renderLobbyGearPane(); addReforgeButtons(); return; }
  const fb = e.target.closest('button[data-fuse]');
  if (fb) {
    if (fb.dataset.fuse === 'quick') quickFillFusion();
    else if (fb.dataset.fuse === 'clear') { fuseSel = []; fuseResult = null; renderLobbyGearPane(); }
    else if (fb.dataset.fuse === 'go') doFusion();
    return;
  }
  const fu = e.target.closest('[data-fuseunpick]');
  if (fu) { fuseSel = fuseSel.filter((id) => id !== fu.dataset.fuseunpick); renderLobbyGearPane(); return; }
  const fp = gearMode === 'fuse' ? e.target.closest('[data-fusepick]') : null;
  if (fp) {
    const gid = fp.dataset.fusepick;
    const bag = normalizeTowerGearBag(meta.towerGearBag);
    const eq = normalizeTowerGearEquipped(meta.towerGearEquipped, bag);
    const g = bag.find((x) => x.id === gid);
    if (!g) return;
    if (fuseSel.includes(gid)) { fuseSel = fuseSel.filter((id) => id !== gid); }
    else if (findGearEquippedTower(eq, gid)) { $('lobbyErr').textContent = '已裝備在防禦塔上的裝備不能合成，請先卸下'; return; }
    else if (g.locked) { $('lobbyErr').textContent = '🔒 已鎖定的裝備不能當合成材料，請先解除鎖定'; return; }
    else if (g.rarity === 'mythic') { $('lobbyErr').textContent = '神話裝備已是最高品質，無法再合成升階'; return; }
    else if (fuseSel.length >= 3) { $('lobbyErr').textContent = '合成槽已滿（3/3）'; return; }
    else {
      const anchor = items0Rarity();
      if (anchor && anchor !== g.rarity) { $('lobbyErr').textContent = '只能放入相同品質的裝備'; return; }
      fuseSel.push(gid);
    }
    fuseResult = null; $('lobbyErr').textContent = '';
    renderLobbyGearPane();
    return;
  }
  const gt = e.target.closest('button[data-gtower]');
  if (gt) { selectedGearTower = gt.dataset.gtower; renderLobbyGearPane(); return; }
  const gfb = e.target.closest('#gearTowerFilterBtn');
  if (gfb) { gearBagOnlyTower = !gearBagOnlyTower; renderLobbyGearPane(); return; }
  const bulk = e.target.closest('#gearBulkDismantle');
  if (bulk) { lobbyAction('gear', { action: 'dismantle_bulk', maxRarity: 'rare' }); return; }
  const ga = e.target.closest('button[data-gact]');
  if (ga) {
    const act = ga.dataset.gact;
    const gid = ga.dataset.gid;
    if (act === 'equip') lobbyAction('gear', { action: 'equip', gearId: gid, towerType: selectedGearTower });
    else if (act === 'unequip') lobbyAction('gear', { action: 'unequip', gearId: gid });
    else if (act === 'upgrade') lobbyAction('gear', { action: 'upgrade', gearId: gid });
    else if (act === 'dismantle') lobbyAction('gear', { action: 'dismantle', gearId: gid });
    else if (act === 'lock' || act === 'unlock') lobbyAction('gear', { action: act, gearId: gid });
    else if (act === 'convert_open') { convertingLegacyGearId = gid; renderLobbyGearPane(); }
    else if (act === 'convert_cancel') { convertingLegacyGearId = null; renderLobbyGearPane(); }
    else if (act === 'convert_confirm') { convertingLegacyGearId = null; convertLegacyGearRandom(gid); }
    return;
  }
  const sk = e.target.closest('button[data-skin]');
  if (sk) lobbyAction('skin', { skinId: sk.dataset.skin, action: sk.dataset.skinact });
});
function loadoutIncomplete() {
  if (loadoutDraft && loadoutDraft.length !== LOADOUT_SIZE) {
    setLobbyTab('loadout');
    $('lobbyErr').textContent = '請選滿 3 座防禦塔才能開始（目前已選 ' + loadoutDraft.length + '/3）';
    return true;
  }
  return false;
}
if ($('lobbyNextMatchBtn')) $('lobbyNextMatchBtn').addEventListener('click', () => { if (loadoutIncomplete()) return; audio.unlock(); audio.start(); closeLobbyToGame(); });
$('lobbyEnterBtn').addEventListener('click', () => {
  if (loadoutIncomplete()) return;
  audio.unlock(); audio.start();
  if (lobbyFromGame && hasJoined) { closeLobbyToGame(); return; }
  lobbyOpen = false; lobbyEl.classList.add('hidden');
  $('joinBtn').disabled = true;
  connect(authToken && lobbyProfile ? lobbyProfile.username : (pendingGuestName || '訪客'));
});
$('lobbySwitchBtn').addEventListener('click', () => {
  lobbyOpen = false; lobbyEl.classList.add('hidden');
  authToken = null; lobbyProfile = null;
  try { localStorage.removeItem(LS_TOKEN); } catch {}
  joinEl.classList.remove('hidden');
});
// 🧭 脫離卡死：回到本局初始出生點（落地、歸零速度、解除騎乘）並立刻同步給其他玩家
$('unstuckBtn').addEventListener('click', () => {
  if (!me.id) return;
  send({ type: 'unstuck' });
  if (mounted) { mounted = false; if (avatar && avatar.bird) avatar.bird.group.visible = false; }
  me.pos.copy(me.spawn); me.pos.y = Math.max(heightAt(me.spawn.x, me.spawn.z), FLOOR_Y);
  me.vy = 0; me.onGround = true;
  lastMoveSig = '';
  send({ type: 'move', x: me.pos.x, y: me.pos.y, z: me.pos.z, yaw: me.yaw, weapon: me.weapon, hp: me.hp, mounted });
  closeSettings();
  showToast('🧭 已傳送回初始出生點', 2);
});
$('toLobbyBtn').addEventListener('click', () => {
  if (!me.id) return;
  if (hub.phase === 'hub') { closeSettings(); showMsg('你已經在主城安全島了'); return; }
  if (hub.phase === 'combat' && remotes.size > 0 && !game_retreatArmed) { game_retreatArmed = true; $('toLobbyBtn').textContent = '⚠️ 再按一次確認發起返回主城投票'; return; }
  game_retreatArmed = false; $('toLobbyBtn').textContent = '🏠 返回主城安全島';
  send({ type: 'return_hub' }); closeSettings();
});
let game_retreatArmed = false;
$('accountInfoBtn').addEventListener('click', () => { if (!me.id) return; closeSettings(); openStation('account'); });
function logoutToLogin() {
  try { localStorage.removeItem(LS_TOKEN); } catch {}
  location.reload();
}
$('logoutBtn').addEventListener('click', logoutToLogin);

// ---------- 登入 / 註冊 ----------
let authMode = 'login';
const LS_USER = 'voxel_coop_last_user', LS_TOKEN = 'voxel_coop_token';
function setAuthMode(m) {
  authMode = m;
  $('tabLogin').classList.toggle('active', m === 'login');
  $('tabRegister').classList.toggle('active', m === 'register');
  $('joinBtn').textContent = m === 'login' ? '登入並進入大廳' : '註冊並進入大廳';
  $('pw').autocomplete = m === 'login' ? 'current-password' : 'new-password';
  $('joinErr').textContent = '';
}
$('tabLogin').addEventListener('click', () => setAuthMode('login'));
$('tabRegister').addEventListener('click', () => setAuthMode('register'));
function showRecordBox(p, registered) {
  const box = $('recordBox');
  box.innerHTML = (registered ? '🎉 註冊成功！歡迎，' : '歡迎回來，') + '<b>' + esc(p.username) + '</b><br>最高波數：<b>' + (p.bestWave || 0) + '</b>　最高擊殺：<b>' + (p.bestKills || 0) + '</b>　最高傷害：<b>' + Number(p.bestDamage || 0).toLocaleString() + '</b>'
    + '<br>已保存裝備：' + esc(p.equippedGun ? p.equippedGun.name : '—') + '、' + esc(p.equippedBlade ? p.equippedBlade.name : '—') + '　背包 ' + ((p.inventory || []).length) + ' 件';
  box.classList.remove('hidden');
}
async function authRequest(mode, username, password) {
  const r = await fetch('/api/auth/' + mode, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) });
  let data = {};
  try { data = await r.json(); } catch {}
  return { status: r.status, ...data };
}
let authBusy = false;
async function doAuth() {
  if (authBusy || hasJoined) return;
  audio.unlock(); audio.start();
  const username = $('nick').value.trim();
  const password = $('pw').value;
  if (!username) { $('joinErr').textContent = '請輸入帳號 / 名字'; return; }
  if (password.length < 4) { $('joinErr').textContent = '密碼至少要 4 個字'; return; }
  authBusy = true; $('joinBtn').disabled = true;
  try {
    const res = await authRequest(authMode, username, password);
    if (!res.ok) { $('joinErr').textContent = res.error || '登入失敗，請稍後再試'; return; }
    showTechMigrationNotice(res.techMigrationRefund);
    authToken = res.token;
    try { localStorage.setItem(LS_USER, username); localStorage.setItem(LS_TOKEN, res.token); } catch {}
    lobbyProfile = res.profile || { username };
    applyMeta(lobbyProfile);
    $('joinErr').textContent = '';
    $('joinBtn').disabled = true;
    connect(lobbyProfile.username || username); // 登入後直接落地 3D 主城安全島
  } catch { $('joinErr').textContent = '無法連線到伺服器'; }
  finally { authBusy = false; if (!hasJoined) $('joinBtn').disabled = false; }
}
$('joinBtn').addEventListener('click', doAuth);
$('guestBtn').addEventListener('click', () => {
  if (hasJoined) return;
  audio.unlock(); audio.start();
  authToken = null;
  pendingGuestName = $('nick').value.trim() || '訪客';
  connect(pendingGuestName);
});
$('nick').addEventListener('keydown', (e) => { if (e.key === 'Enter') $('pw').focus(); });
$('pw').addEventListener('keydown', (e) => { if (e.key === 'Enter') doAuth(); });
// 記住上次帳號；若有有效登入權杖，顯示上次保存的紀錄
(async () => {
  try {
    const last = localStorage.getItem(LS_USER);
    if (last && !$('nick').value) $('nick').value = last;
    const tok = localStorage.getItem(LS_TOKEN);
    if (tok) {
      const r = await fetch('/api/auth/profile', { headers: { Authorization: 'Bearer ' + tok } });
      if (r.ok) { const d = await r.json(); if (d.ok && d.profile && !hasJoined && !lobbyOpen) { authToken = tok; lobbyProfile = d.profile; applyMeta(d.profile); showTechMigrationNotice(d.techMigrationRefund); $('joinBtn').disabled = true; connect(d.profile.username); } } // 記住的登入：直接落地 3D 主城安全島

      else if (r.status === 401 || r.status === 404) localStorage.removeItem(LS_TOKEN);
    }
  } catch {}
})();
setAuthMode('login');
if (params.get('autojoin')) { $('guestBtn').click(); }

// ---------- 2 倍速 / 傷害排行榜 ----------
let gameSpeed = 1, dmgBoardVisible = true;
function updateSpeedBtn() {
  const b = $('speedBtn');
  b.textContent = '';
  b.insertAdjacentHTML('beforeend', '<kbd>T</kbd><span class="slotIco" id="slotSpeedIco"></span><span class="slotStat"><b id="speedText">' + gameSpeed + 'x</b></span>');
  b.classList.toggle('fast', gameSpeed === 2);
  hotSig = ''; updateHotbar();
}
function toggleSpeed() { if (me.id) send({ type: 'toggle_speed' }); }
$('speedBtn').addEventListener('click', (e) => { e.stopPropagation(); toggleSpeed(); });
$('speedBtn').addEventListener('mousedown', (e) => e.stopPropagation());
function toggleDmgBoard() { dmgBoardVisible = !dmgBoardVisible; $('dmgBoard').classList.toggle('hidden', !dmgBoardVisible); }
// ---------- Tab：玩家總傷 ⇄ 我的砲台（當局各塔總傷 / 單發最高）----------
let dmgMode = 'players', myTowerStats = {}, _lastTowerDmgHtml = '', _lastDmgBoardMsg = null;
function toggleDmgMode() {
  dmgMode = dmgMode === 'players' ? 'towers' : 'players';
  $('dmgBoard').classList.remove('hidden'); dmgBoardVisible = true;
  renderDmgMode();
}
function renderDmgMode() {
  const tw = dmgMode === 'towers';
  $('dmgList').classList.toggle('hidden', tw);
  $('towerDmgList').classList.toggle('hidden', !tw);
  const bar = $('dmgTitleBar');
  const ico = bar.querySelector('.hudIco'), lab = bar.querySelector('span:not(.hudIco)');
  if (ico) ico.innerHTML = tw ? '🏰' : icon('trophy');
  if (lab) lab.textContent = tw ? '我的砲台' : '玩家總傷';
  if (tw) { $('dmgTotal').textContent = ''; renderTowerDmgList(); }
  else if (_lastDmgBoardMsg) { _lastDmgHtml = ''; updateDmgBoard(_lastDmgBoardMsg); }
}
function renderTowerDmgList() {
  const keys = [...activeSlots()];
  for (const k of Object.keys(myTowerStats)) if (!keys.includes(k) && TOWER_DEFS[k]) keys.push(k);
  const html = keys.map((k) => {
    const d = TOWER_DEFS[k] || { name: k, icon: '' };
    const st = myTowerStats[k] || { total: 0, maxHit: 0 };
    return '<div class="dmgRow towerDmgRow"><span class="tdName">' + (d.icon ? icon(d.icon) : '') + esc(d.name) + '</span><b>' + Number(st.total || 0).toLocaleString() + '</b><i>最高 ' + Number(st.maxHit || 0).toLocaleString() + '</i></div>';
  }).join('') || '<div class="dmgRow"><span>尚無防禦塔</span></div>';
  if (html === _lastTowerDmgHtml) return;
  _lastTowerDmgHtml = html;
  $('towerDmgList').innerHTML = html;
}
$('dmgTitleBar').addEventListener('click', (e) => { e.stopPropagation(); toggleDmgMode(); });
$('dmgTitleBar').addEventListener('mousedown', (e) => e.stopPropagation());
let _lastDmgHtml = '';
renderDmgMode();
function updateDmgBoard(m) {
  if (m.damageBoard) _lastDmgBoardMsg = m;
  if (m.gameSpeed !== undefined && m.gameSpeed !== gameSpeed) { gameSpeed = m.gameSpeed; updateSpeedBtn(); }
  else if (m.gameSpeed !== undefined) gameSpeed = m.gameSpeed;
  if (!m.damageBoard) return;
  const html = m.damageBoard.slice(0, 6).map((r, i) => '<div class="dmgRow' + (r.id === me.id ? ' me' : '') + '"><span>#' + (i + 1) + ' ' + esc(r.name) + formatPinnedMedalsHtml(r.pinnedMedals) + '</span><b>' + Number(r.damage || 0).toLocaleString() + '</b></div>').join('');
  if (html === _lastDmgHtml) return;
  _lastDmgHtml = html;
  $('dmgTotal').textContent = Number(m.totalDamage || 0).toLocaleString();
  $('dmgList').innerHTML = html;
}
function updateRecordHud() {
  const el = $('recordHud');
  if (!accountInfo) { el.classList.add('hidden'); return; }
  el.classList.remove('hidden');
  el.innerHTML = '<img class="px-ico px-ico-sm" src="/ui/icons/profile.png" alt="" />'
    + '<span class="recName">' + esc(accountInfo.username) + '</span>'
    + '<span class="recSep" aria-hidden="true"></span>'
    + '<span class="recItem">最高波數 <b>' + (accountInfo.bestWave || 0) + '</b></span>'
    + '<span class="recDot" aria-hidden="true">·</span>'
    + '<span class="recItem">擊殺 <b>' + (accountInfo.bestKills || 0) + '</b></span>'
    + '<span class="recDot" aria-hidden="true">·</span>'
    + '<span class="recItem">傷害 <b>' + Number(accountInfo.bestDamage || 0).toLocaleString() + '</b></span>';
}
updateSpeedBtn();

// ---------------- main loop ----------------
const clock = new THREE.Clock();
let sendAcc = 0, hudAcc = 0, elapsed = 0;
let lastMoveSig = '', lastMoveAt = 0;
const camTarget = new THREE.Vector3();

function updateLocal(dt) {
  if (me.dead > 0) {
    me.dead -= dt;
    if (me.dead <= 0) {
      send({ type: 'respawn' });
      me.hp = me.maxHp || 100; me.pos.copy(me.spawn); me.vy = 0;
      $('dead').classList.add('hidden');
      updateHud();
    }
    return;
  }
  if (me.reloading > 0) { me.reloading -= dt; if (me.reloading <= 0) { me.reloading = 0; me.ammo = maxAmmo(); } }

  const mvInput = moveInput();
  const moving = mvInput.lengthSq() > 0;
  const curMt = mounted ? currentMountDef() : null;
  const wMoveMult = 1 + ((mapState.activeWeather && mapState.activeWeather.moveBonus) || 0);
  const spd = 6.2 * (me.speedMult || 1) * techSpeedFactor() * wMoveMult * (me.chilled ? 0.75 : 1) * (curMt ? (curMt.speedMult || MOUNT_SPEED_MULT) : 1);
  const vx = mvInput.x * spd, vz = mvInput.z * spd;
  me.yaw = camYaw + Math.PI;

  const nx = me.pos.x + vx * dt, nz = me.pos.z + vz * dt;
  const stepUp = 1.05;
  if (heightAt(nx, me.pos.z) - me.pos.y <= stepUp && !blocked(nx, me.pos.z, me.pos.y)) me.pos.x = nx;
  if (heightAt(me.pos.x, nz) - me.pos.y <= stepUp && !blocked(me.pos.x, nz, me.pos.y)) me.pos.z = nz;
  if (solidPillars.length) {
    const pc = resolvePillarCollision(me.pos.x, me.pos.z, 0.55, solidPillars, me.pos.y);
    me.pos.x = pc.x; me.pos.z = pc.z;
  }

  if (mounted) {
    // 依坐騎飛行高度平滑升空並懸停
    const targetY = groundHeight(me.pos.x, me.pos.z) + (curMt && curMt.flyHeight ? curMt.flyHeight : MOUNT_FLY_HEIGHT);
    me.pos.y += (targetY - me.pos.y) * Math.min(1, dt * 3.2);
    me.vy = 0; me.onGround = false;
  } else {
  if (keys.Space && me.onGround) { me.vy = 8.2; me.onGround = false; }
  me.vy -= 22 * dt;
  me.pos.y += me.vy * dt;
  const g = groundHeight(me.pos.x, me.pos.z);
  if (me.pos.y <= g) {
    me.pos.y = g; me.vy = 0; me.onGround = true;
  } else if (me.onGround && me.vy <= 0 && me.pos.y - g <= 1.05 && heightAt(me.pos.x, me.pos.z) > 0) {
    me.pos.y = g;
  } else me.onGround = false;
  }

  avatar.group.position.copy(me.pos);
  if (mounted && meta.equippedMount) ensureMountMesh(avatar, meta.equippedMount);
  if (avatar.bird) {
    avatar.bird.group.visible = mounted;
    let motion;
    if (mounted) {
      const lp = avatar.bird._lastPos;
      motion = lp ? mountMotionFromDelta(avatar.bird, dt, me.pos.x - lp.x, me.pos.z - lp.z, me.yaw) : undefined;
      avatar.bird._lastPos = { x: me.pos.x, z: me.pos.z };
    } else avatar.bird._lastPos = null;
    animateBird(avatar.bird, dt, mounted, motion);
  }
  avatar.group.rotation.y = me.yaw;
  animatePlayer(avatar, moving, dt);
  applyRiderPoseFor(avatar, mounted ? ((avatar.bird && avatar.bird.mountId) || meta.equippedMount || 'sky_bird') : null);

  sendAcc += dt;
  if (sendAcc >= 0.066) { // 最多 15Hz
    sendAcc = 0;
    const mv = { x: me.pos.x, y: me.pos.y, z: me.pos.z, yaw: me.yaw, weapon: me.weapon, hp: me.hp, mounted };
    const sig = [mv.x.toFixed(3), mv.y.toFixed(3), mv.z.toFixed(3), mv.yaw.toFixed(3), mv.weapon, mv.hp, mounted ? 1 : 0].join('|');
    const nowMs = performance.now();
    if (sig !== lastMoveSig || nowMs - lastMoveAt >= 300) { // 有變動才送；靜止時每 300ms 心跳一次
      lastMoveSig = sig; lastMoveAt = nowMs;
      send({ type: 'move', ...mv });
    }
  }
}


// ---------- 🎥 按住右鍵自由旋轉視角 ＋ 滾輪拉近拉遠 ----------
// 只影響鏡頭（orbit 偏移角），不改 camYaw / camPitch，所以角色朝向、移動與瞄準方向都不受影響。
const ORBIT_DRAG_PX = 4;          // 拖曳超過這個距離才算「自由旋轉」，單純短按右鍵保留原本行為
const CAM_DIST_DEFAULT = 5.0, CAM_DIST_MIN = 3.0, CAM_DIST_MAX = 14.0;
let orbitPending = false, orbitActive = false;
let orbitStartX = 0, orbitStartY = 0, orbitLastX = 0, orbitLastY = 0;
let orbitYaw = 0, orbitPitch = 0;          // 目標偏移
let orbitYawCur = 0, orbitPitchCur = 0;    // 平滑後的偏移
let orbitShoulderFade = 0;
let camDistTarget = CAM_DIST_DEFAULT, camDistCur = CAM_DIST_DEFAULT;
function orbitUiBlocked() {
  if (!me.id || lobbyOpen || settingsOpen || invOpen || inspectTowerId || playerProfileOpen || marketOpen || seedPanelOpen) return true;
  if (typeof classPanelOpen === 'function' && classPanelOpen()) return true;
  for (const id of ['harvestModal', 'stageResult', 'gearFusionPanel', 'seedPanel', 'chestTenModal', 'gachaModal', 'lootSpotlightModal', 'playerProfileModal', 'tradeModal', 'chatInputWrap', 'codexPanel', 'classPanel']) {
    const el = $(id); if (el && !el.classList.contains('hidden')) return true;
  }
  if (stageIntro && stageIntro.isActive && stageIntro.isActive()) return true;
  return false;
}
function orbitPointerDown(e) {
  if (orbitUiBlocked()) return;
  orbitPending = true; orbitActive = false;
  orbitStartX = orbitLastX = e.clientX; orbitStartY = orbitLastY = e.clientY;
}
function orbitPointerUp() {
  orbitPending = false;
  if (orbitActive) { orbitActive = false; }
}
function orbitMouseMove(e) {
  if (!orbitPending) return false;
  if (orbitUiBlocked()) { orbitPointerUp(); return false; }
  if (!(e.buttons & 2)) { orbitPointerUp(); return false; } // 在視窗外放開右鍵
  let dx, dy;
  if (locked) { dx = e.movementX || 0; dy = e.movementY || 0; }
  else { dx = e.clientX - orbitLastX; dy = e.clientY - orbitLastY; orbitLastX = e.clientX; orbitLastY = e.clientY; }
  if (!orbitActive) {
    const moved = locked ? Math.hypot(dx, dy) : Math.hypot(e.clientX - orbitStartX, e.clientY - orbitStartY);
    orbitPendingDist += locked ? moved : 0;
    if ((locked ? orbitPendingDist : moved) <= ORBIT_DRAG_PX) return true;
    orbitActive = true;
  }
  const sens = 0.0052 * (settings.sensitivity || 1);
  orbitYaw -= dx * sens;
  orbitYaw = Math.atan2(Math.sin(orbitYaw), Math.cos(orbitYaw)); // 保持在 -π~π，回正走最短路
  const base = camPitch;
  orbitPitch = Math.max(-0.5 - base, Math.min(1.25 - base, orbitPitch + dy * sens * 0.8));
  return true;
}
let orbitPendingDist = 0;
function updateOrbitCamera(dt) {
  if (!orbitPending) orbitPendingDist = 0;
  if (orbitUiBlocked() && orbitPending) orbitPointerUp();
  if (!orbitActive) {
    // 放開右鍵：約 0.3 秒內平滑回到角色背後
    const k = 1 - Math.exp(-dt * 13);
    orbitYaw += (0 - orbitYaw) * k;
    orbitPitch += (0 - orbitPitch) * k;
    if (Math.abs(orbitYaw) < 0.0015) orbitYaw = 0;
    if (Math.abs(orbitPitch) < 0.0015) orbitPitch = 0;
  }
  // 旋轉中直接跟隨（低延遲），回正時再平滑
  const f = orbitActive ? 1 - Math.exp(-dt * 28) : 1 - Math.exp(-dt * 18);
  // 20261229b 修正：orbitYaw 被正規化在 -π~π，拖過角色正臉中央（+π ↔ -π 邊界）時
  // 直接相減會得到約 ∓2π 的角差，鏡頭會瞬間倒轉一整圈；改走最短角差插值並把結果正規化。
  const dYaw = Math.atan2(Math.sin(orbitYaw - orbitYawCur), Math.cos(orbitYaw - orbitYawCur));
  orbitYawCur = Math.atan2(Math.sin(orbitYawCur + dYaw * f), Math.cos(orbitYawCur + dYaw * f));
  orbitPitchCur += (orbitPitch - orbitPitchCur) * f;
  if (!orbitActive && orbitYaw === 0 && Math.abs(orbitYawCur) < 0.0015) orbitYawCur = 0;
  if (!orbitActive && orbitPitch === 0 && Math.abs(orbitPitchCur) < 0.0015) orbitPitchCur = 0;
  const fadeTarget = Math.min(1, Math.abs(orbitYawCur) / 1.2);
  orbitShoulderFade += (fadeTarget - orbitShoulderFade) * (1 - Math.exp(-dt * 10));
  camDistCur += (camDistTarget - camDistCur) * (1 - Math.exp(-dt * 9));
  if (Math.abs(camDistTarget - camDistCur) < 0.002) camDistCur = camDistTarget;
}
window.addEventListener('wheel', (e) => {
  if (!me.id || orbitUiBlocked()) return;
  const t = e.target;
  if (t && t !== canvas && t !== document.body && t !== document.documentElement) return; // 游標在 HUD / 面板上：保留原本介面行為
  if (!locked && t !== canvas) return;
  e.preventDefault();
  const step = e.deltaMode === 1 ? e.deltaY * 0.6 : e.deltaY * 0.006;
  camDistTarget = Math.max(CAM_DIST_MIN, Math.min(CAM_DIST_MAX, camDistTarget + step));
}, { passive: false });

const _camBack = new THREE.Vector3(), _camRight = new THREE.Vector3(), _camDesired = new THREE.Vector3(), _camLookDir = new THREE.Vector3(), _tmpPrevPos = new THREE.Vector3();
const _tmpRemotePos = new THREE.Vector3(); const _minerBeamDir = new THREE.Vector3(), _minerBeamUp = new THREE.Vector3(0, 1, 0), _minerBeamQ = new THREE.Quaternion(); // 20261229k 效能：重用暫存
let camShake = 0;
let hitstopLeft = 0;
function triggerHitstop(sec) { if (vfxOff()) return; hitstopLeft = Math.max(hitstopLeft, Math.min(0.07, sec || 0.03)); }
function addCameraShake(amount, wx, wz) {
  if (!me.id) return;
  if (settings.vfxLevel === 'off' || settings.vfxLevel === 'reduced') return;
  const dist = Math.hypot((wx || 0) - me.pos.x, (wz || 0) - me.pos.z);
  const atten = Math.max(0, 1 - dist / 46);
  if (atten <= 0.05) return;
  camShake = Math.min(0.22, Math.max(camShake, amount * atten));
}
const _camDesiredLook = new THREE.Vector3();
function computeDesiredCamera() {
  const dist = camDistCur, shoulder = 0.9 * (1 - orbitShoulderFade) * Math.min(1, camDistCur / CAM_DIST_DEFAULT);
  const vYaw = camYaw + orbitYawCur, vPitch = Math.max(-0.5, Math.min(1.25, camPitch + orbitPitchCur));
  const cp = Math.cos(vPitch), sp = Math.sin(vPitch);
  _camBack.set(Math.sin(vYaw), 0, Math.cos(vYaw));
  _camRight.set(Math.cos(vYaw), 0, -Math.sin(vYaw));
  _camDesired.set(me.pos.x, me.pos.y + 2.5 + sp * dist * 0.6, me.pos.z)
    .addScaledVector(_camBack, cp * dist).addScaledVector(_camRight, shoulder);
  const minCamY = Math.max(FLOOR_Y, heightAt(_camDesired.x, _camDesired.z)) + 0.55;
  if (_camDesired.y < minCamY) _camDesired.y = minCamY;
  _camLookDir.set(-Math.sin(vYaw) * cp, -sp, -Math.cos(vYaw) * cp);
  _camDesiredLook.copy(_camDesired).addScaledVector(_camLookDir, 20);
  return { pos: _camDesired, look: _camDesiredLook, minCamY };
}
function updateCamera(dt = 0.016) {
  updateOrbitCamera(dt);
  const { minCamY } = computeDesiredCamera();
  if (stageIntro && stageIntro.isActive()) {
    stageIntro.applyCamera(camera);
    if (camShake > 0.002) {
      camera.position.x += (Math.random() - 0.5) * camShake;
      camera.position.y += (Math.random() - 0.5) * camShake * 0.7;
      camShake = Math.max(0, camShake - dt * 0.65);
    }
    return;
  }
  camera.position.lerp(_camDesired, 0.35);
  if (camera.position.distanceTo(_camDesired) > 8) camera.position.copy(_camDesired);
  if (camera.position.y < minCamY) camera.position.y = minCamY;
  if (camShake > 0.002) {
    camera.position.x += (Math.random() - 0.5) * camShake;
    camera.position.y += (Math.random() - 0.5) * camShake * 0.7;
    camShake = Math.max(0, camShake - dt * 0.65);
  }
  camTarget.copy(camera.position).addScaledVector(_camLookDir, 20);
  camera.lookAt(camTarget);
}

function tick() {
  if (me.id) { updateHubBanner(); if (hub.phase === 'victory' || hub.phase === 'gameover') updateStageResult(); }
  requestAnimationFrame(tick);
  if (tileTipReady) updateTileTip();
  floatersThisFrame = 0;
  let dt = Math.min(0.05, clock.getDelta());
  if (hitstopLeft > 0) { hitstopLeft = Math.max(0, hitstopLeft - dt); dt *= 0.12; } // 20261228a 極短頓幀
  elapsed += dt;
  updateClassFx(dt);
  updateEngineerBuffCircles(dt);
  updateJuiceCoins(dt);
  hotSigTick();
  for (const tv of towerViews.values()) if (tv.coreFx && tv.coreFx.userData && tv.coreFx.userData.crystal) {
    const ud = tv.coreFx.userData;
    ud.crystal.rotation.y += dt * 0.8;
    const fy = ud.baseY + Math.sin(elapsed * 2.2 + (tv.id || 0)) * 0.06;
    ud.crystal.position.y = fy;
    if (ud.halo) { ud.halo.position.y = fy; ud.halo.rotation.z -= dt * 0.7; }
  }
  if (activeCoreSocketBursts.length) updateCoreSocketBursts(dt);
  for (const tv of towerViews.values()) if (tv.ocRing && tv.ocRing.visible) {
    const ud = tv.ocRing.userData;
    if (ud && ud.outer) {
      ud.outer.rotation.z += dt * 3.4;
      ud.inner.rotation.z -= dt * 4.2;
      ud.inner.position.y = 1.15 + Math.sin(elapsed * 5.5) * 0.16;
      tv.ocRing.rotation.y += dt * 2.2;
      for (let bi = 0; bi < ud.beams.length; bi++) {
        const b = ud.beams[bi];
        b.position.y = 0.45 + ((elapsed * 2.4 + bi * 0.65) % 2.1);
      }
    }
  }
  updateVoxelSceneModels(dt, elapsed); // 20261224i 場景升級第 1、2 批動畫與粒子
  animateSpawnerLaneFx(elapsed);
  if (coreCrystal) { coreCrystal.rotation.y += dt * 1.2; const baseY = hubActive() ? CORE_POS.y + 1.65 : CORE_POS.y + 3.0; coreCrystal.position.y = baseY + Math.sin(elapsed * 2) * (hubActive() ? 0.08 : 0.2); coreRing.rotation.z += dt * 0.8; }
  for (const view of monsterCrystalViews.values()) {
    if (view.themeModel) { if (view.themeModel.visible && view.root.visible) animateSpawnerModel(view.themeModel, dt, elapsed, gs.crystalState === 'active'); continue; }
    if (view.altar) {
      if (view.altar.visible && view.root.visible) { try { SceneLM.animateMonsterAltar(view.altar, sceneDt(dt), elapsed); } catch (e) { /* ignore */ } }
      if (view.beacon && view.beacon.visible) {
        view.beacon.material.opacity = 0.26 + Math.sin(elapsed * 4 + view.id) * 0.14;
        view.beacon.rotation.y += dt * 0.8;
      }
      continue;
    }
    if (!view.crystalGroup.visible) continue;
    const active = gs.crystalState === 'active';
    const spd = active ? 3.2 : gs.crystalState === 'ready' ? 1.6 : 0.7;
    view.crystalGroup.rotation.y += dt * spd;
    view.crystalGroup.position.y = view.pos.y + 4.2 + Math.sin(elapsed * (active ? 5 : 2) + view.id) * 0.25;
    view.ring.rotation.z += dt * spd * 0.7;
    view.light.intensity = (active ? 14 : 9) + Math.sin(elapsed * (active ? 8 : 2.5) + view.id) * (active ? 6 : 2);
    if (view.beacon && view.beacon.visible) {
      view.beacon.material.opacity = 0.26 + Math.sin(elapsed * 4 + view.id) * 0.14;
      view.beacon.rotation.y += dt * 0.8;
    }
  }
  if (_tileBatchDirty) rebuildTileInstanced();
  if (spawnerFxRings.length) updateSpawnerFxRings(dt);
  voxelVfx.update(dt);
  updateAuxTowerAmbientVfx(dt);
  if (stageIntro && stageIntro.isActive()) stageIntro.update(dt);
  if (me.id) {
    updateLocal(dt);
    holdAttackTick();
    buildHoldTick();
    updateCamera(dt);
    updateGhost();

    for (const r of remotes.values()) {
      const g = r.avatar.group;
      _tmpPrevPos.copy(g.position);
      g.position.lerp(r.target, Math.min(1, dt * 12));
      if (r.avatar.bird) {
        let motion;
        const lp = r.avatar.bird._lastPos;
        if (r.mounted && r.avatar.bird.group.visible) {
          motion = lp ? mountMotionFromDelta(r.avatar.bird, dt, g.position.x - lp.x, g.position.z - lp.z, g.rotation.y) : undefined;
          r.avatar.bird._lastPos = { x: g.position.x, z: g.position.z };
        } else r.avatar.bird._lastPos = null;
        animateBird(r.avatar.bird, dt, r.mounted, motion);
      }
      const rgy = heightAt(g.position.x, g.position.z);
      if (g.position.y < rgy) g.position.y = rgy;
      let dy = r.yaw - g.rotation.y;
      dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      g.rotation.y += dy * Math.min(1, dt * 12);
      animatePlayer(r.avatar, _tmpPrevPos.distanceTo(g.position) > 0.005, dt);
      applyRiderPoseFor(r.avatar, r.mounted && r.avatar.bird && r.avatar.bird.group.visible ? (r.avatar.bird.mountId || 'sky_bird') : null);
    }
    for (const tv of towerViews.values()) {
      tv.coreGem.rotation.y += dt * 1.5;
      if (tv.level >= 2) tv.ring.material.opacity = 0.65 + Math.sin(elapsed * 4) * 0.3;
      const crystalIdle = !!(tv.glbModel && (tv.glbModel.crystalIdle || tv.glbModel.stationary));
      if (!crystalIdle) { // 免轉頭塔（stationary：寒冰／能量／功能塔與機槍塔 C 停機坪）不隨目標轉頭
        let dy = tv.yaw - tv.head.rotation.y;
        dy = Math.atan2(Math.sin(dy), Math.cos(dy));
        tv.head.rotation.y += dy * Math.min(1, dt * (tv.aimSynced ? 14 : 8));
      }
      if (tv.pitchPivot && !crystalIdle) {
        const wantP = -(tv.pitch || 0); // pitch > 0 = 砲口上仰
        tv.pitchPivot.rotation.x += (wantP - tv.pitchPivot.rotation.x) * Math.min(1, dt * 10);
      }
      if (tv.glbModel && tv.glbModel.kick > 0) {
        tv.glbModel.kick = Math.max(0, tv.glbModel.kick - dt * 7);
        const k = tv.glbModel.kick;
        let rz = -tv.glbModel.recoil * k * k; // 只有砲管往後縮
        if (tv.type === 'mg') { tv.glbModel.vibT = (tv.glbModel.vibT || 0) + dt; rz -= Math.abs(Math.sin(tv.glbModel.vibT * 70)) * 0.035 * k; } // 機槍連射微震
        for (const rp of (tv.glbModel.recoilParts || [tv.glbModel.barrels])) if (rp) rp.position.z = rz;
      }
      if (tv.glbModel && tv.glbModel.floatParts) for (const fp of tv.glbModel.floatParts) fp.mesh.position.y = fp.baseY + Math.sin(elapsed * fp.speed + (fp.phase || 0)) * fp.amp;
      if (tv.spinParts && tv.spinParts.length) for (const sp of tv.spinParts) { if (sp.axis === 'z') sp.mesh.rotation.z += dt * sp.speed; else if (sp.axis === 'x') sp.mesh.rotation.x += dt * sp.speed; else sp.mesh.rotation.y += dt * sp.speed; }
      if (tv.branchModel && window.TowerBranchModels) window.TowerBranchModels.animateBranchTower(tv.branchModel, dt, elapsed);
      if (tv.flagMesh) tv.flagMesh.rotation.y = Math.sin(elapsed * 4) * 0.18;
      if (tv.spikeGroup) {
        tv.spikePop = Math.max(0, (tv.spikePop || 0) - dt * 3.5);
        tv.spikeGroup.position.y = tv.spikePop > 0 ? Math.sin(tv.spikePop * Math.PI) * 0.42 : 0;
      }
      if (tv.stunFx) {
        tv.stunFx.rotation.y += dt * 6;
        const ch = tv.stunFx.children;
        for (let ci = 0; ci < ch.length; ci++) ch[ci].position.y = Math.sin(elapsed * 9 + ci * 2) * 0.15;
      }
      if (tv.frostFx) tv.frostFx.rotation.z += dt * 1.2;
      // ⛏️ 挖礦塔：對鄰近金礦石拉出脈動金色 3D 採礦光束
      if (tv.type === 'miner') {
        if (tv.mineTarget && minerLockAllowed()) {
          if (!tv.minerBeam) {
            const bg = new THREE.Group();
            const outer = new THREE.Mesh(
              new THREE.CylinderGeometry(0.16, 0.16, 1, 8, 1, true),
              new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.52, side: THREE.DoubleSide })
            );
            const inner = new THREE.Mesh(
              new THREE.CylinderGeometry(0.065, 0.065, 1, 8, 1, true),
              new THREE.MeshBasicMaterial({ color: 0xfef9c3, transparent: true, opacity: 0.96 })
            );
            const tipRing = new THREE.Mesh(
              new THREE.TorusGeometry(0.48, 0.07, 6, 18),
              new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.9 })
            );
            tipRing.rotation.x = Math.PI / 2;
            bg.userData.minerBeam = true;
            bg.add(outer, inner, tipRing);
            scene.add(bg);
            tv.minerBeam = { group: bg, outer, inner, tipRing };
          }
          const mb = tv.minerBeam;
          mb.group.visible = true;
          const sx = tv.group.position.x, sy = tv.group.position.y + 2.95, sz = tv.group.position.z;
          const ex = tv.mineTarget.x, ey = FLOOR_Y + 0.75, ez = tv.mineTarget.z;
          const dx = ex - sx, dy2 = ey - sy, dz = ez - sz;
          const len = Math.hypot(dx, dy2, dz) || 0.1;
          const midX = (sx + ex) * 0.5, midY = (sy + ey) * 0.5, midZ = (sz + ez) * 0.5;
          const dir = _minerBeamDir.set(dx, dy2, dz).normalize(); // 20261229k 效能：重用暫存向量，避免每幀配置
          const q = _minerBeamQ.setFromUnitVectors(_minerBeamUp, dir);
          const pulse = 0.88 + Math.sin(elapsed * 10 + tv.id) * 0.22;
          mb.outer.position.set(midX, midY, midZ); mb.outer.quaternion.copy(q); mb.outer.scale.set(pulse, len, pulse);
          mb.inner.position.set(midX, midY, midZ); mb.inner.quaternion.copy(q); mb.inner.scale.set(1, len, 1);
          mb.tipRing.position.set(ex, FLOOR_Y + 0.65 + Math.sin(elapsed * 6) * 0.12, ez);
          mb.tipRing.rotation.z = elapsed * 3.2;
        } else if (tv.minerBeam) {
          disposeMinerBeam(tv);
        }
      }
    }
    for (const sv of soldierViews.values()) {
      _tmpPrevPos.copy(sv.group.position);
      // 士兵固定駐守：小幅平滑，駐守格更新或重生造成的大位移直接定位，避免滑步
      if (_tmpPrevPos.distanceTo(sv.target) > 1.2) sv.group.position.copy(sv.target);
      else sv.group.position.lerp(sv.target, Math.min(1, dt * 18));
      const moved = _tmpPrevPos.distanceTo(sv.group.position) > 0.005;
      let dy = sv.yaw - sv.group.rotation.y;
      dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      sv.group.rotation.y += dy * Math.min(1, dt * 10);
      if (moved) {
        sv.bob += dt * 11;
        sv.legL.rotation.x = Math.sin(sv.bob) * 0.6;
        sv.legR.rotation.x = -Math.sin(sv.bob) * 0.6;
      } else {
        sv.legL.rotation.x *= 0.8; sv.legR.rotation.x *= 0.8;
      }
      sv.swing = Math.max(0, sv.swing - dt * 4.5);
      sv.swordArm.rotation.x = sv.swing > 0 ? -Math.sin(sv.swing * Math.PI) * 1.3 : 0;
      if (sv.offArm && (sv.branch === 'b' || sv.tier === 'blademaster')) {
        sv.offArm.rotation.x = sv.swing > 0 ? -Math.sin(Math.min(1, sv.swing * 1.25) * Math.PI) * 1.15 : 0;
      }
      if (sv.auraRing) sv.auraRing.rotation.z += dt * 1.6;
      if (sv.cape) { sv.bob += moved ? 0 : dt * 2.2; sv.cape.rotation.x = 0.06 + Math.sin(sv.bob * 0.7) * 0.07 + (moved ? 0.16 : 0); }
      sv.bar.quaternion.copy(camera.quaternion);
    }
    syncRallyFlags();
    updateSoldierEvolveRings(dt);
    updateBossFx(dt);
    for (const mv of mobViews.values()) {
      const g = mv.group;
      g.position.lerp(mv.target, Math.min(1, dt * 10));
      let dy = mv.yaw - g.rotation.y;
      dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      g.rotation.y += dy * Math.min(1, dt * 8);
      mv.bob += dt * 5;
      let baseSx = 1, baseSy = 1, baseSz = 1;
      if (mv.kind === 'slime' || mv.kind === 'golden_slime') {
        baseSx = 1 + Math.sin(mv.bob) * 0.06;
        baseSy = 1 - Math.sin(mv.bob) * 0.07;
        baseSz = 1 + Math.sin(mv.bob) * 0.06;
      } else if (!mv.flying && !vfxOff()) {
        // 20261228a 地面怪走路小跳步＋左右輕擺
        const movingM = mv._lx !== undefined && Math.hypot(g.position.x - mv._lx, g.position.z - mv._lz) > 0.002;
        mv._lx = g.position.x; mv._lz = g.position.z;
        mv.walkK = (mv.walkK || 0) + ((movingM ? 1 : 0) - (mv.walkK || 0)) * Math.min(1, dt * 8);
        const hop = Math.abs(Math.sin(mv.bob * 1.6));
        g.position.y = mv.target.y + hop * 0.09 * mv.walkK;
        g.rotation.z = Math.sin(mv.bob * 1.6) * 0.05 * mv.walkK;
      }
      let sq = 0;
      if (mv.squash > 0) {
        mv.squash = Math.max(0, mv.squash - dt * 6);
        sq = Math.sin(mv.squash * Math.PI) * (vfxOff() ? 0.5 : 1);
      }
      // 永遠從乾淨基準縮放計算（絕不每幀 *= 疊乘），且有獨立 body 時只壓縮 body、不壓扁頭頂血條與狀態標籤
      if (mv.body) {
        if (!mv.bodyBaseScale) mv.bodyBaseScale = { x: mv.body.scale.x || 1, y: mv.body.scale.y || 1, z: mv.body.scale.z || 1 };
        const bs = mv.bodyBaseScale;
        mv.body.scale.set(bs.x * (1 + 0.10 * sq), bs.y * (1 - 0.16 * sq), bs.z * (1 + 0.10 * sq));
        g.scale.set(baseSx, baseSy, baseSz);
      } else {
        g.scale.set(baseSx * (1 + 0.10 * sq), baseSy * (1 - 0.16 * sq), baseSz * (1 + 0.10 * sq));
      }
      if (mv.recoilTilt > 0) {
        mv.recoilTilt = Math.max(0, mv.recoilTilt - dt * 7);
        const rTilt = Math.sin(mv.recoilTilt * Math.PI) * 0.12;
        if (mv.body && !(mv.racialMob && mv.altitudeState === 'low')) mv.body.rotation.x = rTilt;
        else if (!mv.body) g.rotation.x = rTilt;
      }
      if (mv.wingL && mv.wingR) { const wa = Math.sin(mv.bob * 2.4) * 0.55; mv.wingL.rotation.z = -wa; mv.wingR.rotation.z = wa; }
      if (mv.newMob) {
        animateNewMob(mv, dt);
        if (mv.body && mv.hoverY) mv.body.position.y = mv.hoverY + Math.sin(mv.bob * 0.7) * 0.12;
      }
      if (mv.boss && mv.extra && mv.extra.body) {
        animateNewMob({ group: mv.extra.body, bob: mv.bob }, dt);
        if (mv.extra.wingL && mv.extra.wingR) { const wa = Math.sin(mv.bob * 1.2) * 0.4; mv.extra.wingL.rotation.z = -wa; mv.extra.wingR.rotation.z = wa; }
      }
      if (mv.boss && mv.extra) {
        const ex = mv.extra;
        if (ex.orbit) { ex.orbit.rotation.y += dt * (mv.kind === 'boss_void' ? 1.6 : 0.9); if (mv.kind === 'boss_frost') ex.orbit.position.y = 4.75 + Math.sin(mv.bob) * 0.12; }
        if (ex.aura) ex.aura.material.opacity = 0.4 + Math.sin(mv.bob * 0.8) * 0.15;
        if (mv.kind === 'boss_void') g.position.y = mv.target.y + 0.35 + Math.sin(mv.bob * 0.6) * 0.15;
        if (ex.dome && ex.dome.visible) { ex.dome.rotation.y += dt * 0.8; ex.dome.material.opacity = 0.22 + Math.sin(mv.bob * 1.5) * 0.06; }
      }
      if (mv.atkAnim > 0) {
        mv.atkAnim = Math.max(0, mv.atkAnim - dt);
        g.rotation.x = Math.sin((mv.atkAnim / 0.35) * Math.PI) * 0.45;
      } else if (g.rotation.x !== 0) {
        g.rotation.x = 0;
      }
      mv.flash = Math.max(0, mv.flash - dt);
      const tint = mv.frozen ? 0x0284c7 : mv.charmed ? 0xc026d3 : mv.burn ? 0x9a3412 : mv.shocked ? 0x0891b2 : mv.corroded ? 0x3f6212 : mv.weakpoint ? 0x991b1b : mv.poison ? 0x2e7d32 : (mv.slowed ? 0x0d47a1 : 0x000000);
      const has3dStatus = mv.frozen || mv.burn || mv.shocked || mv.weakpoint || mv.corroded || mv.charmed || mv.feared || mv.psychic;
      if (has3dStatus || mv.statusFx) {
        const sfx = ensureMobStatusFx(mv);
        sfx.iceShell.visible = !!mv.frozen;
        if (mv.frozen) sfx.iceShell.rotation.y += dt * 0.9;
        sfx.shockRing.visible = !!mv.shocked;
        if (mv.shocked) {
          sfx.shockRing.rotation.z += dt * 7.5;
          sfx.shockRing.rotation.x = Math.PI / 2 + Math.sin(elapsed * 16) * 0.35;
          sfx.shockAcc += dt;
          if (sfx.shockAcc > 0.24) { sfx.shockAcc = 0; burst(g.position.x, g.position.y + 0.9, g.position.z, 0x67e8f9, 2, 2.2); }
        }
        sfx.weakRing.visible = !!mv.weakpoint;
        if (mv.weakpoint) {
          sfx.weakRing.rotation.z -= dt * 2.8;
          const pSc = (mv.boss ? 1.85 : 1.0) * (0.94 + Math.sin(elapsed * 7) * 0.08);
          sfx.weakRing.scale.setScalar(pSc);
        }
        const charmOn = !!(mv.charmed || mv.feared || mv.psychic);
        sfx.charmRing.visible = charmOn;
        if (charmOn) sfx.charmRing.rotation.z += dt * 2.4;
        if (mv.burn) {
          sfx.burnAcc += dt;
          if (sfx.burnAcc > 0.20) { sfx.burnAcc = 0; burst(g.position.x, g.position.y + 0.9, g.position.z, 0xf97316, 2, 2.4); }
        }
        if (mv.corroded) {
          sfx.corrodeAcc += dt;
          if (sfx.corrodeAcc > 0.26) { sfx.corrodeAcc = 0; burst(g.position.x, g.position.y + 0.5, g.position.z, 0x84cc16, 2, 1.9); }
        }
      }
      updateMobHitFlash(mv, dt);
      if (tint !== mv.lastTint) {
        mv.lastTint = tint;
        for (const mat of mv.emissiveMats) mat.emissive.setHex(tint);
      }
      if (mv.rootFx) {
        if (mv.rootFxLeft > 0) mv.rootFxLeft = Math.max(0, mv.rootFxLeft - dt);
        const showRoot = !!(mv.rooted || mv.rootFxLeft > 0);
        mv.rootFx.visible = showRoot;
        if (showRoot) {
          mv.rootFx.userData.ring.rotation.z += dt * 2.4;
          const sh = mv.rootFx.userData.shards;
          for (let si = 0; si < sh.length; si++) {
            const ang = elapsed * 2.5 + (si / sh.length) * Math.PI * 2;
            sh[si].position.set(Math.cos(ang) * 0.78, 0.3 + ((elapsed * 1.2 + si * 0.55) % 1.45), Math.sin(ang) * 0.78);
            sh[si].rotation.y += dt * 3;
          }
        }
      }
      // 血條永遠正面朝向鏡頭：抵銷怪物本身的轉向（否則怪物側身時血條會被看成一條細線甚至看不到）
      mv.group.getWorldQuaternion(_hpBarParentQ).invert();
      mv.bar.quaternion.copy(_hpBarParentQ).multiply(camera.quaternion);
    }

    hudAcc += dt;
    if (hudAcc > 0.1) {
      hudAcc = 0;
      if (me.weapon === 'rifle') updateHud();
      updateTopHud();
      updateComboHud();
    }
  } else {
    camera.position.set(30, 26, 30);
    camera.lookAt(0, 3, 0);
  }

  updateLootViews(dt, elapsed);
  getCoinView().update(dt);
  updateTowerPrompt(dt);
    for (let i = 0; i < particles.length; i++) {
    const p = particles[i];
    if (!p.active) continue;
    p.life -= dt;
    if (p.life <= 0) { p.active = false; p.m.visible = false; continue; }
    p.v.y -= 14 * dt;
    p.m.position.addScaledVector(p.v, dt);
    p.m.rotation.x += dt * 6;
    const gy = Math.max(heightAt(p.m.position.x, p.m.position.z), 1.0);
    if (p.m.position.y < gy + 0.1) { p.m.position.y = gy + 0.1; p.v.set(0, 0, 0); }
    p.m.scale.setScalar(Math.max(0.05, Math.min(1, p.life * 2)));
  }
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i];
    f.life -= dt;
    if (f.crit) {
      const k = 1 - f.life / f.maxLife; f.sp.position.y += dt * (3.2 - k * 3.6); f.sp.position.x += (f.vx || 0) * dt;
      // 20261228a 暴擊數字彈跳放大
      const pop = k < 0.25 ? 1 + Math.sin((k / 0.25) * Math.PI) * 0.45 : 1;
      f.sp.scale.set(2.5 * pop, 0.62 * pop, 1);
    }
    else f.sp.position.y += dt * 1.5;
    f.sp.material.opacity = Math.max(0, Math.min(1, f.life / (f.maxLife * 0.6)));
    if (f.life <= 0) { scene.remove(f.sp); f.sp.material.dispose(); floaters.splice(i, 1); }
  }
  updateComboLabels(dt); updateComboLinks(dt);
  for (let i = 0; i < tracers.length; i++) {
    const t = tracers[i];
    if (!t.active) continue;
    t.life -= dt;
    if (t.life <= 0) { t.active = false; t.m.visible = false; }
  }
  updateVoxelBits(dt);
  updateHitSparks(dt);
  updateSniperFx(dt);
  updateEnvironment(dt, elapsed);
  updatePathPreview(dt, elapsed);
  updateIslandPathLines(dt, elapsed);
  updateIslandSpawnAnims(dt);
  flushDeferredIslandSpawns();
  if (me.id) updateOverheadLabels();
  animateTowerStatusBadges();
  tickMazeStones(performance.now());
  updateMerchantView(dt);
  renderer.render(scene, camera);
  if (window.__perfHook) window.__perfHook(renderer.info, { bossFx: bossFx.length, fxRings: fxRings.length, fxArcs: fxArcs.length, sniperFx: sniperFx.length, floaters: floaters.length });
}


// ================= 掉落物光柱 / 背包 / 砲台核心 =================
const lootViews = new Map();
function makeLootView(d) {
  const it = d.item;
  const r = RARITIES[it.level] || RARITIES[1];
  const isGear = it.kind === 'tower_gear';
  const isHammer = it.kind === 'hammer';
  const isBlade = !isGear && !isHammer && (it.weaponType === 'blade' || it.slot === 'blade');
  const gc = isGear ? (GEAR_RARITIES[it.rarity] || GEAR_RARITIES.uncommon).hex : null;
  const tint = isHammer ? 0xffc107 : isGear ? gc : r.hex;
  const grp = new THREE.Group();
  const spinner = new THREE.Group();
  let orbit = null;
  const metal = (c, extra = {}) => new THREE.MeshLambertMaterial({ color: c, ...extra });
  const accent = metal(tint, { emissive: tint, emissiveIntensity: it.level >= 2 || isGear || isHammer ? 0.45 : 0.08 });
  if (isHammer) {
    // 木柄 + 金色錘頭 + 兩端金屬蓋
    spinner.add(voxel(0.11, 0.86, 0.11, 0x7a4b25, 0, -0.16, 0));
    spinner.add(voxel(0.15, 0.1, 0.15, 0x5d3b22, 0, -0.58, 0));
    spinner.add(voxel(0.15, 0.12, 0.15, 0x9c6b3c, 0, 0.12, 0));
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.34, 0.34), metal(0xf5b700, { emissive: 0xffa000, emissiveIntensity: 0.25 }));
    head.position.y = 0.36; head.castShadow = true; spinner.add(head);
    spinner.add(voxel(0.68, 0.1, 0.36, 0xffe082, 0, 0.5, 0));
    spinner.add(voxel(0.07, 0.38, 0.38, 0xcfd8dc, -0.35, 0.36, 0));
    spinner.add(voxel(0.07, 0.38, 0.38, 0xcfd8dc, 0.35, 0.36, 0));
    spinner.rotation.z = 0.25;
  } else if (isGear) {
    // 防禦塔裝備：品質發光核心水晶 + 環繞光環
    const outerMat = new THREE.MeshLambertMaterial({ color: gc, emissive: gc, emissiveIntensity: 0.8, transparent: true, opacity: 0.85 });
    const outer = new THREE.Mesh(new THREE.OctahedronGeometry(0.48, 0), outerMat); outer.scale.y = 1.35; spinner.add(outer);
    const innerC = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), new THREE.MeshBasicMaterial({ color: 0xffffff })); innerC.scale.y = 1.35; spinner.add(innerC);
    orbit = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.04, 6, 28), new THREE.MeshBasicMaterial({ color: gc, transparent: true, opacity: 0.92 }));
    orbit.rotation.x = Math.PI / 2; spinner.add(orbit);
    const sat = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    sat.position.set(0.62, 0, 0); orbit.add(sat);
  } else if (isBlade) {
    // 光劍：握柄 + 護手 + 發光劍身，傾斜 35°
    const tilt = new THREE.Group(); tilt.rotation.z = -35 * Math.PI / 180;
    tilt.add(voxel(0.1, 0.42, 0.1, 0x5d4037, 0, -0.42, 0));
    tilt.add(voxel(0.13, 0.06, 0.13, 0x90a4ae, 0, -0.66, 0));
    tilt.add(voxel(0.12, 0.05, 0.12, tint, 0, -0.5, 0));
    tilt.add(voxel(0.46, 0.07, 0.14, 0xb0bec5, 0, -0.18, 0));
    const bladeMat = new THREE.MeshLambertMaterial({ color: tint, emissive: tint, emissiveIntensity: 1.1 });
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.95, 0.07), bladeMat); blade.position.y = 0.34; tilt.add(blade);
    const coreB = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.9, 0.08), new THREE.MeshBasicMaterial({ color: 0xffffff })); coreB.position.y = 0.34; tilt.add(coreB);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.06), bladeMat); tip.position.y = 0.84; tip.rotation.z = Math.PI / 4; tilt.add(tip);
    spinner.add(tilt);
  } else {
    // 迷你體素步槍（依槍種調整比例），以稀有度顏色點綴
    const wt = it.weaponType;
    const long = wt === 'sniper', wide = wt === 'shotgun';
    const body = metal(0x4b5568), dark = metal(0x2b3242), wood = metal(wide ? 0x8a5a34 : 0x6b4a2b);
    const rec = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.2, wide ? 0.2 : 0.17), body); rec.castShadow = true; spinner.add(rec);
    spinner.add(voxel(0.64, 0.05, wide ? 0.21 : 0.18, 0x6b7689, 0, 0.11, 0));
    const bl = long ? 0.72 : 0.46;
    const barrel = new THREE.Mesh(new THREE.BoxGeometry(bl, wide ? 0.11 : 0.08, wide ? 0.11 : 0.08), dark); barrel.position.set(0.31 + bl / 2, 0.03, 0); spinner.add(barrel);
    const muzzle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.12), accent); muzzle.position.set(0.31 + bl + 0.02, 0.03, 0); spinner.add(muzzle);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.14), wt === 'rifle' ? body : wood); stock.position.set(-0.45, -0.04, 0); spinner.add(stock);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.11), dark); grip.position.set(-0.16, -0.2, 0); grip.rotation.z = -0.25; spinner.add(grip);
    const mag = new THREE.Mesh(new THREE.BoxGeometry(wide ? 0.2 : 0.14, long ? 0.2 : 0.3, 0.1), wide ? wood : accent); mag.position.set(0.08, -0.22, 0); mag.rotation.z = 0.12; spinner.add(mag);
    if (long) { spinner.add(voxel(0.34, 0.1, 0.1, 0x111827, -0.04, 0.18, 0)); spinner.add(voxel(0.05, 0.12, 0.12, tint, -0.2, 0.18, 0)); }
    else spinner.add(voxel(0.2, 0.07, 0.08, tint, -0.05, 0.16, 0));
    spinner.rotation.z = 0.12;
  }
  spinner.scale.setScalar(1.3);
  spinner.position.y = 0.85;
  grp.add(spinner);
  // 柔和細光柱
  const pillarMat = new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: it.level === 1 && !isHammer && !isGear ? 0.14 : 0.24, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide });
  const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.34, 4.2, 12, 1, true), pillarMat);
  pillar.position.y = 2.1; grp.add(pillar);
  // 地面發光環
  const disc = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.62, 28), new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.75, depthWrite: false, side: THREE.DoubleSide }));
  disc.rotation.x = -Math.PI / 2; disc.position.y = 0.03; grp.add(disc);
  const discIn = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.18, depthWrite: false }));
  discIn.rotation.x = -Math.PI / 2; discIn.position.y = 0.025; grp.add(discIn);
  const gr = isGear ? (GEAR_RARITIES[it.rarity] || GEAR_RARITIES.uncommon) : null;
  const gt = isGear ? (GEAR_TEMPLATES[it.templateId] || {}) : null;
  const tagColor = isHammer ? '#ffe082' : isGear ? gr.color : r.color;
  const tagText = isHammer ? '🔨' : isGear ? ((gt.icon || '⚙') + ' ' + gr.name) : 'Lv' + it.level;
  const tag = makeLabel(tagText, tagColor); tag.position.y = 1.62; tag.scale.set(1.3, 0.5, 1); grp.add(tag);
  grp.position.set(d.x, d.y, d.z);
  scene.add(grp);
  // 吸附飛行時的拖尾光點
  const trailMat = new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false });
  const trail = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 8), trailMat);
  trail.position.y = 0.9; grp.add(trail);
  return { group: grp, spinner, pillar, orbit, trail, flying: d.phase === 'fly', level: it.level, phase: Math.random() * 6 };
}
function addLootView(d) { if (!d || lootViews.has(d.id)) return; lootViews.set(d.id, makeLootView(d)); }
function removeLootView(id) { const v = lootViews.get(id); if (v) { scene.remove(v.group); disposeObject3D(v.group); lootViews.delete(id); } }
function clearLootViews() { for (const id of [...lootViews.keys()]) removeLootView(id); }
function applyLootMotion(list) {
  if (!Array.isArray(list)) return;
  for (const e of list) {
    const v = lootViews.get(e[0]);
    if (!v) continue;
    v.tx = e[1]; v.ty = e[2]; v.tz = e[3];
    if (v.px !== undefined && Math.hypot(e[1] - v.px, e[3] - v.pz) > 0.05) v.flying = true;
    v.px = e[1]; v.pz = e[3];
  }
}
function syncLoot(list) {
  const seen = new Set();
  for (const d of list) { seen.add(d.id); addLootView(d); }
  for (const id of [...lootViews.keys()]) if (!seen.has(id)) removeLootView(id);
}
function updateLootViews(dt, t) {
  for (const v of lootViews.values()) {
    v.spinner.rotation.y += dt * 1.8;
    v.spinner.position.y = 0.75 + Math.sin(t * 2.5 + v.phase) * 0.15;
    v.pillar.material.opacity = (v.level === 1 ? 0.14 : 0.24) + Math.sin(t * 3 + v.phase) * 0.05;
    if (v.orbit) v.orbit.rotation.z += dt * 2.4;
    if (v.tx !== undefined) {
      const k = 1 - Math.exp(-dt * 16);
      v.group.position.x += (v.tx - v.group.position.x) * k;
      v.group.position.y += (v.ty - v.group.position.y) * k;
      v.group.position.z += (v.tz - v.group.position.z) * k;
    }
    if (v.trail) {
      const goal = v.flying ? 0.55 : 0;
      v.trail.material.opacity += (goal - v.trail.material.opacity) * Math.min(1, dt * 8);
      if (v.flying) { v.spinner.rotation.y += dt * 6; v.trail.scale.setScalar(1 + Math.sin(t * 12 + v.phase) * 0.15); }
    }
  }
}

// ---------- 面對防禦塔按 E 查看詳情與數值介面 ----------
let inspectTarget = null;
// ⚡ 面板「直上 Lv5／一鍵連升」按鈕：預估花費只做顯示，實際扣款由伺服器逐級計算
function towerUpgradeDiscountFor(tv) {
  const auraDisc = (tv && tv.aura && tv.aura.upgradeDiscount) || 0;
  const buildDisc = (me && me.runBuffs && me.runBuffs.buildDiscount) || 0;
  return Math.min(0.45, auraDisc + buildDisc);
}
function multiUpgradePlan(tv) {
  const from = tv.level || 1;
  const brPair = TOWER_BRANCHES[tv.type];
  const hasBr = !!(brPair && brPair.a && brPair.b);
  let target = from < TOWER_BRANCH_LEVEL ? TOWER_BRANCH_LEVEL : TOWER_MAX_LEVEL;
  if (!tv.branch && hasBr) target = Math.min(target, TOWER_BRANCH_LEVEL);
  const disc = towerUpgradeDiscountFor(tv);
  let hammers = hammerCount(), gold = Math.floor(me.gold || 0), uh = 0, pg = 0, steps = 0, totalNeed = 0;
  for (let lv = from; lv < target; lv++) {
    const cost = getTowerUpgradeGoldCost(lv, disc);
    totalNeed += cost;
    if (hammers > 0) { hammers--; uh++; }
    else if (gold >= cost) { gold -= cost; pg += cost; }
    else break;
    steps++;
  }
  return { from, target, steps, uh, pg, totalNeed, locked: from === TOWER_BRANCH_LEVEL && !tv.branch && hasBr };
}
function multiUpgradeBtnHtml(tv, isMine) {
  if ((tv.level || 1) >= TOWER_MAX_LEVEL) return '';
  const pl = multiUpgradePlan(tv);
  const toBr = pl.from < TOWER_BRANCH_LEVEL;
  const title = toBr ? '⚡ 直上 Lv.' + TOWER_BRANCH_LEVEL + ' 分支覺醒' : '⚡ 直上 Lv.' + TOWER_MAX_LEVEL + ' 終極滿階';
  let sub, disabled = false;
  if (!isMine) { sub = '限建塔者升級'; disabled = true; }
  else if (pl.locked) { sub = '請先選擇 Lv.' + TOWER_BRANCH_LEVEL + ' 分支覺醒'; disabled = true; }
  else if (!pl.steps) { sub = '資源不足（直上需 ' + pl.totalNeed + 'G）'; disabled = true; }
  else {
    const reach = pl.from + pl.steps;
    sub = (pl.uh ? '🔨×' + pl.uh : '') + (pl.uh && pl.pg ? ' ＋ ' : '') + (pl.pg ? '💰' + pl.pg + 'G' : '') + ' → Lv.' + reach + ' ' + (TOWER_TIER_NAMES[reach] || '') + (reach < pl.target ? '（資源不足，升到這裡）' : '');
  }
  return '<button type="button" class="tiMultiUpBtn" data-ti="upgrade_multi"' + (disabled ? ' disabled' : '') + '>' + title + '<small>' + esc(sub) + '</small></button>';
}
let inspectTowerId = null;
let pendingBranchPick = null; // Lv5 分支：點卡片後先確認 { towerId, branch }
let comboSecOpen = false;
let inspectorTab = 'combat'; // 組合效果區預設收合
const inspectorEl = $('towerInspector');
const promptEl = document.createElement('div');
promptEl.id = 'socketPrompt'; promptEl.className = 'hidden';
document.body.appendChild(promptEl);

function itemHex(it) {
  if (!it) return 0xffffff;
  if (it.kind === 'hammer') return 0xffc107;
  if (it.kind === 'tower_gear') return (GEAR_RARITIES[it.rarity] || GEAR_RARITIES.uncommon).hex;
  return (RARITIES[it.level] || RARITIES[1]).hex;
}
const hammerCount = () => inv.items.filter((it) => it.kind === 'hammer').length;

// 找出玩家正在面對的防禦塔：先判斷準心瞄準（距離 <= 10），再退回玩家面向前方錐形區域（距離 <= 8）
function findInspectTarget() {
  if (!me.id || !towerViews.size) return null;
  const aimedId = aimedTowerId();
  if (aimedId) {
    const tv = towerViews.get(aimedId);
    if (tv && Math.hypot(me.pos.x - tv.group.position.x, me.pos.z - tv.group.position.z) <= 10.0) return tv;
  }
  const fwd = forwardFlat();
  let best = null, bestScore = Infinity;
  for (const tv of towerViews.values()) {
    const dx = tv.group.position.x - me.pos.x;
    const dz = tv.group.position.z - me.pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 8.0) continue;
    const dot = dist < 0.5 ? 1 : (dx * fwd.x + dz * fwd.z) / dist;
    if (dot < 0.52) continue;
    const score = dist * (1.4 - dot);
    if (score < bestScore) { bestScore = score; best = tv; }
  }
  return best;
}

let _promptSig = '';
function updateTowerPrompt() {
  inspectTarget = null;
  hubTarget = null;
  playerInteractTarget = null;
  if (!me.id || invOpen || settingsOpen || lobbyOpen || inspectTowerId || playerProfileOpen || marketOpen) { _promptSig = ''; promptEl.classList.add('hidden'); return; }
  if (hubActive()) {
    const st = findHubTarget();
    const pl = hub.phase === 'hub' ? findNearbyPlayerTarget() : null;
    if (pl && st) {
      const stDist = Math.hypot(st.x - me.pos.x, st.z - me.pos.z);
      if (pl.dist <= stDist) { playerInteractTarget = pl; showPlayerInteractPrompt(pl); return; }
      hubTarget = st; showHubPrompt(st); return;
    }
    if (pl) { playerInteractTarget = pl; showPlayerInteractPrompt(pl); return; }
    if (st) { hubTarget = st; showHubPrompt(st); return; }
    promptEl.classList.add('hidden'); return;
  }
  inspectTarget = findInspectTarget();
  if (!inspectTarget) { promptEl.classList.add('hidden'); return; }
  const tv = inspectTarget;
  const def = TOWER_DEFS[tv.type] || TOWER_DEFS.mg;
  const topR = topGearRarityOf(tv.gears);
  const gearCnt = (tv.gears || []).length;
  const canQuick = tv.ownerId === me.id && !buildMode && hub.phase === 'combat';
  const pSig = tv.id + '|' + tv.type + '|' + tv.level + '|' + gearCnt + '|' + (topR ? topR.color : '') + '|' + (canQuick ? 1 : 0);
  if (pSig !== _promptSig) {
    _promptSig = pSig;
    promptEl.innerHTML = '<div class="pRow"><span class="pItem"><span class="pIco">' + icon(def.icon) + '</span><kbd>E</kbd><b>查看 ' + esc(def.name) + '</b><b class="lv">Lv.' + tv.level + '</b>'
      + (gearCnt ? '<span style="font-size:12px;color:' + (topR ? topR.color : '#7dd3fc') + '">⚙' + gearCnt + '/3</span>' : '')
      + (canQuick ? '<span class="pQuick"><kbd>U</kbd>快速升級</span>' : '')
      + '</span></div>';
    promptEl.style.borderColor = topR ? topR.color : '#38bdf8';
  }
  promptEl.classList.remove('hidden');
}

let tiCorePickerOpen = false;

function openTowerInspector(tv) {
  if (!tv || !inspectorEl) return;
  inspectTowerId = tv.id;
  pendingBranchPick = null;
  tiCorePickerOpen = false;
  clearHeldButtons();
  keysClear();
  if (document.pointerLockElement) { suppressUnlockMenu = true; document.exitPointerLock(); }
  promptEl.classList.add('hidden');
  renderTowerInspector();
  inspectorEl.classList.remove('hidden');
}

function closeTowerInspector() {
  if (!inspectTowerId) return;
  inspectTowerId = null;
  pendingBranchPick = null;
  tiCorePickerOpen = false;
  if (inspectorEl) inspectorEl.classList.add('hidden');
}

if (promptEl) promptEl.addEventListener('click', (e) => { if (inspectTarget) { e.stopPropagation(); openTowerInspector(inspectTarget); } });
function toggleTowerInspector() {
  if (inspectTowerId) { closeTowerInspector(); return; }
  const tv = inspectTarget || findInspectTarget();
  if (tv) openTowerInspector(tv);
}

function renderTowerInspector() {
  if (!inspectTowerId || !inspectorEl) return;
  const tv = towerViews.get(inspectTowerId);
  if (!tv) { closeTowerInspector(); return; }
  const def = TOWER_DEFS[tv.type] || TOWER_DEFS.mg;
  const gears = Array.isArray(tv.gears) ? tv.gears : [];
  const auraBuff = tv.type !== 'aura' ? (tv.aura || null) : null;
  const tvTech = tv.techBonus || null;
  const warGodOn = !!tv.warGod;
  const withWg = (x) => (warGodOn && x ? applyWarGodToStats(x) : x);
  const st = withWg(auraBuff ? applyAuraToStats(computeTowerCombatStats(tv.type, tv.level, gears, tvTech, !!tv.onHighland, tv.branch || null, tv.personalTech || null), auraBuff) : computeTowerCombatStats(tv.type, tv.level, gears, tvTech, !!tv.onHighland, tv.branch || null, tv.personalTech || null));
  const maxed = tv.level >= TOWER_MAX_LEVEL;
  const nextSt0 = maxed ? null : computeTowerCombatStats(tv.type, tv.level + 1, gears, tvTech, !!tv.onHighland, tv.branch || null, tv.personalTech || null);
  const nextSt = withWg(nextSt0 && auraBuff ? applyAuraToStats(nextSt0, auraBuff) : nextSt0);
  const metaK = 1 + (metaLvOf(tv) - 1) * 0.015;
  const withMeta = (x) => {
    if (!x || metaK <= 1) return x;
    const o = { ...x };
    if (typeof o.damage === 'number') o.damage = +(o.damage * metaK).toFixed(2);
    if (o.soldierHp) o.soldierHp = Math.round(o.soldierHp * metaK);
    if (o.soldierDmg) o.soldierDmg = +(o.soldierDmg * metaK).toFixed(2);
    if (o.mineGold) o.mineGold = +(o.mineGold * metaK).toFixed(2);
    return o;
  };
  const hc = hammerCount();
  const refundRate = computeTechBonuses(meta.techTree).refundRate;
  const refundGold = Math.round((tv.paidCost || def.cost || 0) * refundRate);
  const stripEm = (s) => String(s || '').replace(/[\p{Extended_Pictographic}\u2600-\u27BF\uFE0F]/gu, '').replace(/\s+/g, ' ').trim();
  const fmtN = (n) => (typeof n === 'number' ? (+n.toFixed(2)).toString() : String(n ?? ''));
  const upDelta = (cur, nxt, suffix = '', lowerIsBetter = false) => {
    if (nxt == null || cur == null || typeof cur !== 'number' || typeof nxt !== 'number') return '';
    const diff = nxt - cur;
    if (Math.abs(diff) < 0.005) return '';
    if (lowerIsBetter ? diff < 0 : diff > 0) return '<span class="px-up-delta">→' + fmtN(nxt) + suffix + '</span>';
    return '';
  };

  const tbInsp = mapState.terrainBuffs || {};
  const withTerrainDmg = (x) => {
    if (!x) return x;
    let dMult = 1;
    if (tv.onPowerTile && tbInsp.powerDmgBonus > 0) dMult *= (1 + tbInsp.powerDmgBonus);
    if (tv.onHighland && tbInsp.highlandDmgBonus > 0) dMult *= (1 + tbInsp.highlandDmgBonus);
    if (dMult === 1) return x;
    const o = { ...x };
    if (typeof o.damage === 'number') o.damage = +(o.damage * dMult).toFixed(2);
    if (o.soldierDmg) o.soldierDmg = +(o.soldierDmg * dMult).toFixed(2);
    return o;
  };
  const stM = withTerrainDmg(withMeta(st)), nextStM = nextSt ? withTerrainDmg(withMeta(nextSt)) : null;
  const tierLabel = st.allyTier === 'paladin' ? '聖騎士' : st.allyTier === 'blademaster' ? '雙持劍士' : '盾衛';

  // 6 格屬性（每格保證不重複像素圖示 src，完整說明收進 Hover data-ui-tip）
  let statCells;
  if (tv.type === 'miner') {
    statCells = [
      { ico: 'coin', name: '每波產金', val: Math.round(stM.mineGold || 45) + 'G', delta: nextStM ? upDelta(Math.round(stM.mineGold || 45), Math.round(nextStM.mineGold || 45), 'G') : '', tip: '每波結束固定發放金幣' },
      { ico: 'stat_cd', name: '結算時機', val: '波末', delta: '', tip: '每波清完自動結算入帳' },
      { ico: 'buff_ore', name: '金礦加成', val: tv.mineBoosted ? '×2' : '×1', delta: '', tip: tv.mineBoosted ? '已鎖定金礦，產量 ×2 生效中' : '靠近金礦格可獲得 ×2 產金' },
      { ico: 'stat_rng', name: '金礦偵測', val: ((stM.oreRadius || 6) / 2).toFixed(1), delta: '', tip: '自動偵測周圍金礦的格數半徑' },
      { ico: 'stat_star', name: '塔等級', val: 'Lv.' + tv.level, delta: '', tip: '目前防禦塔階級（上限 Lv.' + TOWER_MAX_LEVEL + '）' },
      { ico: 'btn_remove', name: '拆塔退費', val: Math.round(refundRate * 100) + '%', delta: '', tip: '拆除後退還已花費金幣比例' },
    ];
  } else if (tv.type === 'summoner') {
    statCells = [
      { ico: 'stat_ally', name: '當前兵種', val: tierLabel, delta: '', tip: '召喚傳送門派出的盟友兵種' },
      { ico: 'players', name: '盟友上限', val: String(stM.soldierCount || 3), delta: nextStM ? upDelta(stM.soldierCount || 3, nextStM.soldierCount || 3) : '', tip: '同時在場逆推敵軍的盟友人數上限' },
      { ico: 'heart', name: '盟友血量', val: fmtN(stM.soldierHp), delta: nextStM ? upDelta(stM.soldierHp, nextStM.soldierHp) : '', tip: '每位召喚盟友的最大生命值' },
      { ico: 'stat_atk', name: '盟友傷害', val: fmtN(stM.soldierDmg), delta: nextStM ? upDelta(stM.soldierDmg, nextStM.soldierDmg) : '', tip: '召喚盟友每次攻擊造成的傷害' },
      { ico: 'stat_star', name: '塔等級', val: 'Lv.' + tv.level, delta: '', tip: '目前防禦塔階級' },
      { ico: 'coin', name: '拆塔退費', val: '+' + refundGold + 'G', delta: '', tip: '拆除本塔可退還的金幣' },
    ];
  } else if (tv.type === 'barracks') {
    const hs = [...soldierViews.values()].find((sv) => sv.kind !== 'summoner' && sv.towerId === tv.id);
    statCells = [
      { ico: 'heart', name: '英雄血量', val: hs ? (hs.hpNow + '/' + hs.hpMax) : fmtN(stM.soldierHp), delta: nextStM ? upDelta(stM.soldierHp, nextStM.soldierHp) : '', tip: '兵營英雄目前與最大生命值' },
      { ico: 'stat_atk', name: '英雄傷害', val: fmtN(stM.soldierDmg), delta: nextStM ? upDelta(stM.soldierDmg, nextStM.soldierDmg) : '', tip: '英雄每次近戰攻擊傷害' },
      { ico: 'stat_spd', name: '攻擊速度', val: (1 / stM.soldierAtkCd).toFixed(2) + '/s', delta: '', tip: '英雄每秒攻擊次數' },
      { ico: 'stat_crit', name: '暴擊率', val: Math.round(stM.critChance * 100) + '%', delta: '', tip: '英雄攻擊觸發暴擊的機率' },
      { ico: 'stat_cdmg', name: '暴擊傷害', val: '×' + fmtN(stM.critMult), delta: '', tip: '暴擊時的傷害倍率' },
      { ico: 'stat_thorns', name: '近戰反傷', val: Math.round(stM.thornsPct * 100) + '%', delta: '', tip: '英雄承受近戰傷害時反彈比例' },
    ];
  } else if (tv.type === 'aura') {
    const au = tv.auraStats || computeAuraStats(tv.level, gears, tvTech, tv.branch || null, tv.personalTech || null);
    const cov = [...towerViews.values()].filter((o) => o.id !== tv.id && o.type !== 'aura' && Math.hypot(o.group.position.x - tv.group.position.x, o.group.position.z - tv.group.position.z) <= au.radius + 0.01).length;
    statCells = [
      { ico: 'stat_rng', name: '光環範圍', val: fmtN(au.radius), delta: '', tip: '光環可覆蓋並強化友方防禦塔的半徑' },
      { ico: 'stat_spd', name: '友方攻速', val: '+' + Math.round(au.rate * 100) + '%', delta: '', tip: '光環範圍內友方防禦塔攻速加成' },
      { ico: 'stat_crit', name: '友方暴率', val: '+' + Math.round(au.crit * 100) + '%', delta: '', tip: '光環範圍內友方防禦塔暴擊率加成' },
      { ico: 'stat_cdmg', name: '友方暴傷', val: '+' + Math.round(au.critDmg * 100) + '%', delta: '', tip: '光環範圍內友方防禦塔暴擊傷害加成' },
      { ico: 'turret', name: '輔助塔數', val: cov + '座', delta: '', tip: '目前正受到本光環加成的友方防禦塔數' },
      { ico: 'stat_star', name: '塔等級', val: 'Lv.' + tv.level, delta: '', tip: '目前防禦塔階級' },
    ];
  } else {
    const sixth = (tv.type === 'cannon' || stM.splash > 0)
      ? { ico: 'stat_splash', name: '濺射半徑', val: fmtN(stM.splash), delta: nextStM ? upDelta(stM.splash, nextStM.splash) : '', tip: '砲彈爆炸造成的範圍濺射半徑' }
      : (tv.type === 'ice'
        ? { ico: 'stat_slow', name: '冰霜緩速', val: Math.round(stM.slow * 100) + '%', delta: nextStM ? upDelta(Math.round(stM.slow * 100), Math.round((nextStM.slow || 0) * 100), '%') : '', tip: '命中敵人時降低的移動速度比例' }
        : (tv.type === 'tesla'
          ? { ico: 'stat_chain', name: '電弧連鎖', val: (3 + (stM.synergies.includes('storm_chain') ? 2 : 0)) + '名', delta: '', tip: '每次電擊可彈跳命中的敵人數量' }
          : { ico: 'stat_cd', name: '攻擊間隔', val: fmtN(stM.cooldown) + 's', delta: nextStM ? upDelta(stM.cooldown, nextStM.cooldown, 's', true) : '', tip: '兩次攻擊之間的冷卻秒數' }));
    statCells = [
      { ico: 'stat_atk', name: '攻擊傷害', val: fmtN(stM.damage), delta: nextStM ? upDelta(stM.damage, nextStM.damage) : '', tip: '單次命中的實戰攻擊傷害（含光環與科技加成）' },
      { ico: 'stat_spd', name: '攻擊速度', val: fmtN(stM.aps) + '/s', delta: nextStM ? upDelta(stM.aps, nextStM.aps) : '', tip: '每秒攻擊次數' },
      { ico: 'stat_rng', name: '攻擊射程', val: stM.globalRange ? '全圖' : fmtN(stM.range), delta: (!stM.globalRange && nextStM) ? upDelta(stM.range, nextStM.range) : '', tip: '可鎖定與攻擊敵人的最大射程距離' },
      { ico: 'stat_crit', name: '暴擊率', val: Math.round(stM.critChance * 100) + '%', delta: nextStM ? upDelta(Math.round(stM.critChance * 100), Math.round(nextStM.critChance * 100), '%') : '', tip: '攻擊觸發暴擊的機率' },
      { ico: 'stat_cdmg', name: '暴擊傷害', val: '×' + fmtN(stM.critMult), delta: nextStM ? upDelta(stM.critMult, nextStM.critMult) : '', tip: '觸發暴擊時的最終傷害倍率' },
      sixth,
    ];
  }

  const brPair = TOWER_BRANCHES[tv.type];
  const branchLocked = !maxed && tv.level === TOWER_BRANCH_LEVEL && !tv.branch && !!brPair && !!brPair.a && !!brPair.b;
  const stepCost = maxed ? 0 : getTowerUpgradeGoldCost(tv.level || 1, towerUpgradeDiscountFor(tv));
  const isMine = tv.ownerId === me.id;
  const chosenDef = getTowerBranchDef(tv.type, tv.branch);

  // 狀態小標籤（無系統 Emoji，純像素圖示＋精簡字）
  const tagParts = [];
  if (warGodOn) tagParts.push('<span class="pxTiTag buff" data-ui-tip="戰神鼓舞：攻速 +15%"><img class="px-ico px-ico-sm" src="/ui/icons/stat_spd.png" alt="" />戰神 +15%</span>');
  if (auraBuff) tagParts.push('<span class="pxTiTag buff" data-ui-tip="光環輔助：攻速 +' + Math.round(auraBuff.rate * 100) + '% / 暴率 +' + Math.round(auraBuff.crit * 100) + '% / 暴傷 +' + Math.round(auraBuff.critDmg * 100) + '%"><img class="px-ico px-ico-sm" src="/ui/icons/stat_star.png" alt="" />光環輔助</span>');
  if (tv.onPowerTile) {
    const pwPct = Math.round(((tbInsp.powerDmgBonus || 0.18) * 100));
    tagParts.push('<span class="pxTiTag buff" data-ui-tip="聚能增幅格：本塔傷害 +' + pwPct + '%"><img class="px-ico px-ico-sm" src="/ui/icons/stat_atk.png" alt="" />聚能 +' + pwPct + '%</span>');
  }
  if (tv.onOverclockTile) {
    const ocPct = Math.round(((tbInsp.overclockHaste || OVERCLOCK_TILE_HASTE) * 100));
    tagParts.push('<span class="pxTiTag buff" data-ui-tip="金色超頻格：本塔攻速 +' + ocPct + '%"><img class="px-ico px-ico-sm" src="/ui/icons/stat_spd.png" alt="" />超頻 +' + ocPct + '%</span>');
  }
  if (tv.onHighland) {
    const hlRng = Math.round(((tbInsp.highlandRangeBonus || HIGHLAND_RANGE_BONUS) * 100));
    const hlDmg = Math.round(((tbInsp.highlandDmgBonus || 0) * 100));
    tagParts.push('<span class="pxTiTag buff" data-ui-tip="天然高地：射程 +' + hlRng + '%' + (hlDmg > 0 ? '・傷害 +' + hlDmg + '%' : '') + '"><img class="px-ico px-ico-sm" src="/ui/icons/buff_highland.png" alt="" />高地' + (hlDmg > 0 ? ' +' + hlDmg + '%' : '') + '</span>');
  }
  if (st.combatEffects && st.combatEffects.length) {
    for (const ef of st.combatEffects.slice(0, 3)) {
      const cleanEf = stripEm(ef);
      if (cleanEf) tagParts.push('<span class="pxTiTag">' + esc(cleanEf) + '</span>');
    }
  }
  // 20261229k 植核已改為玩家武器，對塔不再有任何效果：塔面板不再顯示植核插槽／裝配／卸下

  // 分支區塊（僅在 Lv.3 可選分支或已選分支時顯示精簡像素卡）
  let brHtml = '';
  const brChoices = brPair ? (Array.isArray(tv.branchChoices) && tv.branchChoices.length >= 1 ? tv.branchChoices : ['a']).map((k) => [k, brPair[k]]).filter(([, v]) => !!v) : [];
  if (brPair && chosenDef) {
    brHtml = '<div class="pxTiBranchSec" data-ui-tip="' + esc(stripEm(chosenDef.desc || '')) + '">'
      + '<div class="pxTiBranchHead"><img class="px-ico px-ico-sm" src="/ui/icons/btn_branch.png" alt="" /><span>已選分支：' + esc(stripEm(chosenDef.name)) + '</span><span class="pxTiBrTag">' + esc(stripEm(chosenDef.tag || '')) + '</span></div>'
      + '</div>';
  } else if (brPair && tv.level >= TOWER_BRANCH_LEVEL) {
    brHtml = '<div class="pxTiBranchSec tiBranchPick">'
      + '<div class="pxTiBranchHead"><img class="px-ico px-ico-sm" src="/ui/icons/btn_branch.png" alt="" /><span>Lv.' + TOWER_BRANCH_LEVEL + ' 分支覺醒（' + (brChoices.length >= 2 ? '二選一・' : '') + '永久保留）</span></div>'
      + '<div class="pxTiBranchGrid' + (brChoices.length === 1 ? ' single' : '') + '">'
      + brChoices.map(([k, bd]) => '<button type="button" class="pxTiBranchCard tiBranchCard" data-ti="branch" data-branch="' + k + '"' + (isMine ? '' : ' disabled') + ' data-ui-tip="' + esc(stripEm(bd.desc || '')) + '">'
        + '<span class="pxTiBrName">' + esc(stripEm(bd.name)) + '</span>'
        + '<span class="pxTiBrTag">' + esc(stripEm(bd.tag || '')) + '</span>'
        + '</button>').join('')
      + '</div>'
      + (() => {
          const pend = pendingBranchPick && pendingBranchPick.towerId === tv.id ? brPair[pendingBranchPick.branch] : null;
          if (!pend || !isMine) return '';
          return '<div class="pxTiBranchConfirm">'
            + '<span>確定進化為 <b>' + esc(stripEm(pend.name)) + '</b>？</span>'
            + '<div class="pxTiBranchConfirmBtns">'
            + '<button type="button" class="px-btn px-btn-green" style="height:30px;padding:0 8px;font-size:11px" data-ti="branch_confirm" data-branch="' + pendingBranchPick.branch + '">確認</button>'
            + '<button type="button" class="px-btn px-btn-slate" style="height:30px;padding:0 8px;font-size:11px" data-ti="branch_cancel">取消</button>'
            + '</div></div>';
        })()
      + '</div>';
  }

  // 底部上排：4 顆目標優先鈕（最先 / 最強 / 空軍 / Boss）
  const TP_ICO = { first: 'tp_first', strong: 'tp_strong', air: 'tp_air', boss: 'tp_boss', close: 'tp_first', near: 'tp_first', weak: 'tp_strong' };
  const TP_SHORT = { first: '最先', strong: '最強', air: '空軍', boss: 'Boss', close: '最近', near: '最近', weak: '最弱', last: '最後' };
  let tgtRowHtml = '';
  if (tv.type !== 'aura' && tv.type !== 'miner') {
    const curP = normalizeTargetPriority(tv.targetPriority);
    const noAir = (tv.type === 'barracks' || tv.type === 'spikes' || tv.type === 'summoner');
    const tpList = TARGET_PRIORITIES.filter((tp) => !(noAir && tp.id === 'air'));
    tgtRowHtml = '<div class="pxTiTargetRow' + (noAir ? ' cols3' : '') + '">'
      + tpList.map((tp) => {
          const tip = stripEm((TARGET_PRIORITY_PERKS[tp.id]?.perk) || tp.desc || tp.label);
          const icoName = TP_ICO[tp.id] || 'tp_first';
          const lbl = TP_SHORT[tp.id] || stripEm(tp.label);
          return '<button type="button" class="px-btn px-btn-slate pxTiTargetBtn tiTargetBtn' + (curP === tp.id ? ' on' : '') + '" data-ti="target" data-tp="' + tp.id + '"' + (isMine ? '' : ' disabled') + ' data-ui-tip="' + esc(lbl + '：' + tip) + '"><img class="px-ico px-ico-sm" src="/ui/icons/' + icoName + '.png" alt="" /><span>' + esc(lbl) + '</span></button>';
        }).join('')
      + '</div>';
  }

  // 底部下排：3 顆四色立體行動鈕（綠 強化 / 金 分支 / 紅 拆除）
  const upTip = branchLocked
    ? '請先選擇 Lv.' + TOWER_BRANCH_LEVEL + ' 分支後即可繼續強化'
    : (maxed ? '已達終極滿階 Lv.' + TOWER_MAX_LEVEL : (hc ? '消耗強化鎚 ×1 升階（持有 ×' + hc + '）' : '花費 ' + stepCost + 'G 升至 Lv.' + (tv.level + 1) + '（目前 ' + Math.floor(me.gold || 0) + 'G）'));
  const upBtnHtml = branchLocked
    ? '<button type="button" class="px-btn px-btn-green pxTiActionBtn tiUpgradeBtn tiUpgradeLocked" data-ti="upgrade_locked" data-ui-tip="' + esc(upTip) + '"><img class="px-ico px-ico-sm" src="/ui/icons/btn_lock.png" alt="" /><span>先選分支</span></button>'
    : '<button type="button" class="px-btn px-btn-green pxTiActionBtn tiUpgradeBtn" data-ti="upgrade"' + (maxed || (!hc && (me.gold || 0) < stepCost) ? ' disabled' : '') + ' data-ui-tip="' + esc(upTip) + '">'
      + '<img class="px-ico px-ico-sm" src="/ui/icons/' + (hc ? 'hammer' : 'btn_upgrade') + '.png" alt="" />'
      + '<span>' + (maxed ? '已滿階' : '強化') + '</span>'
      + (maxed ? '' : '<span class="pxActNum">' + (hc ? '鎚×1' : stepCost) + '</span>')
      + '</button>';

  const brPreviewTip = brChoices.length
    ? 'Lv.' + TOWER_BRANCH_LEVEL + ' 可選分支：' + brChoices.map(([, b]) => stripEm(b.name) + '（' + stripEm(b.tag || '') + '）').join(' / ')
    : '此防禦塔無額外分支';
  const brBtnHtml = (tv.type === 'barracks')
    ? '<button type="button" class="px-btn px-btn-gold pxTiActionBtn tiRallyBtn" data-ti="rally"' + (isMine || (gs.hostId != null && gs.hostId === me.id) ? '' : ' disabled') + ' data-ui-tip="點擊後在金色範圍圈內點地板插旗，移動英雄集結點"><img class="px-ico px-ico-sm" src="/ui/icons/btn_rally.png" alt="" /><span>集結點</span></button>'
    : '<button type="button" class="px-btn px-btn-gold pxTiActionBtn" data-ti="' + (branchLocked ? 'upgrade_locked' : 'branch_focus') + '"' + (!brPair ? ' disabled' : '') + ' data-ui-tip="' + esc(chosenDef ? ('已選：' + stripEm(chosenDef.name) + ' — ' + stripEm(chosenDef.desc || '')) : brPreviewTip) + '">'
      + '<img class="px-ico px-ico-sm" src="/ui/icons/btn_branch.png" alt="" />'
      + '<span>' + (chosenDef ? esc(stripEm(chosenDef.name).slice(0, 4)) : (branchLocked ? '選分支' : '分支')) + '</span>'
      + '</button>';

  const remRight = towerRemoveRight(tv);
  const remBtnHtml = remRight.ok
    ? '<button type="button" class="px-btn px-btn-red pxTiActionBtn tiRemoveBtn" data-ti="remove" data-ui-tip="拆除防禦塔並退還 ' + refundGold + 'G（' + Math.round(refundRate * 100) + '%）"><img class="px-ico px-ico-sm" src="/ui/icons/btn_remove.png" alt="" /><span>拆除</span><span class="pxActNum">+' + refundGold + '</span></button>'
    : '<button type="button" class="px-btn px-btn-red pxTiActionBtn tiRemoveBtn" data-ti="remove_denied" disabled data-ui-tip="' + esc(remRight.reason || '無法拆除隊友防禦塔') + '"><img class="px-ico px-ico-sm" src="/ui/icons/btn_lock.png" alt="" /><span>拆除</span></button>';

  const prevBody = inspectorEl.querySelector('.pxTiBody');
  const prevScrollTop = prevBody ? prevBody.scrollTop : 0;
  inspectorEl.innerHTML = '<div class="tiCard pxTiCard">'
    + '<div class="pxTiHead">'
      + '<div class="pxTiThumbBox"><img class="pxTiThumb3d" src="/ui/towers/' + esc(tv.type) + '.png" alt="' + esc(def.name) + '" /></div>'
      + '<div class="pxTiTitleWrap">'
        + '<div class="pxTiTitleRow"><h2>' + esc(stripEm(def.name)) + '</h2><span class="pxTiLvBadge">Lv.' + tv.level + '/' + TOWER_MAX_LEVEL + '</span></div>'
        + '<div class="pxTiOwnerRow" data-ui-tip="' + esc(stripEm(def.desc || '')) + '">'
          + '<div class="pxTiTierDots">' + [1, 2, 3, 4].map((tLv) => '<span class="pxTiDot' + (tv.level > tLv ? ' done' : (tv.level === tLv ? ' cur' : '')) + '"></span>').join('') + '</div>'
          + '<span class="pxTiOwnerTag">' + esc(stripEm(TOWER_TIER_NAMES[tv.level] || '建造')) + ' · ' + esc(tv.ownerName || '玩家') + '</span>'
        + '</div>'
      + '</div>'
      + '<button type="button" class="px-btn px-btn-slate pxTiClose tiClose" data-ti="close" data-ui-tip="關閉 (E / Esc)"><img class="px-ico px-ico-sm" src="/ui/icons/btn_close.png" alt="✕" /></button>'
    + '</div>'
    + '<div class="pxTiBody">'
      + '<div class="pxTiStatsGrid">'
      + statCells.map((c) => '<div class="pxTiStat" data-ui-tip="' + esc(c.name + '：' + c.tip) + '">'
          + '<img class="px-ico px-ico-md" src="/ui/icons/' + c.ico + '.png" alt="" />'
          + '<div class="pxTiStatValWrap"><div class="pxTiStatNum">' + esc(c.val) + c.delta + '</div><div class="pxTiStatSub">' + esc(c.name) + '</div></div>'
        + '</div>').join('')
      + '</div>'
      + (tagParts.length ? '<div class="pxTiTagsRow">' + tagParts.join('') + '</div>' : '')
      + brHtml
    + '</div>'
    + '<div class="pxTiFoot">'
      + tgtRowHtml
      + '<div class="pxTiActionRow">' + upBtnHtml + brBtnHtml + remBtnHtml + '</div>'
    + '</div>'
  + '</div>';
  const nextBody = inspectorEl.querySelector('.pxTiBody');
  if (nextBody && prevScrollTop > 0) nextBody.scrollTop = prevScrollTop;
}

if (inspectorEl) {
  inspectorEl.addEventListener('mousedown', (e) => e.stopPropagation());
  inspectorEl.addEventListener('click', (e) => {
    if (e.target === inspectorEl) { closeTowerInspector(); return; }
    const b = e.target.closest('button[data-ti]');
    if (!b || !inspectTowerId) return;
    if (b.dataset.ti === 'close') closeTowerInspector();
    else if (b.dataset.ti === 'set_ace') send({ type: 'set_ace_tower', towerId: inspectTowerId });
    else if (b.dataset.ti === 'core_picker_toggle') { audio.playSfx('uiClick'); tiCorePickerOpen = !tiCorePickerOpen; renderTowerInspector(); }
    else if (b.dataset.ti === 'core_socket' && b.dataset.coreId) { audio.playSfx('uiClick'); tiCorePickerOpen = false; send({ type: 'tower_socket_core', towerId: inspectTowerId, coreId: b.dataset.coreId }); }
    else if (b.dataset.ti === 'core_unsocket') { audio.playSfx('uiClick'); tiCorePickerOpen = false; send({ type: 'tower_socket_core', towerId: inspectTowerId, coreId: null }); }
    else if (b.dataset.ti === 'rally') beginRallyPlacement(inspectTowerId);
    else if (b.dataset.ti === 'upgrade') send({ type: 'upgrade_tower', towerId: inspectTowerId });
    else if (b.dataset.ti === 'upgrade_multi') send({ type: 'upgrade_tower_multi', towerId: inspectTowerId });
    else if (b.dataset.ti === 'upgrade_locked') {
      inspectorTab = 'combat'; renderTowerInspector();
      const pick = inspectorEl.querySelector('.tiBranchPick');
      if (pick) { pick.scrollIntoView({ block: 'center', behavior: 'smooth' }); pick.classList.remove('tiBranchNudge'); void pick.offsetWidth; pick.classList.add('tiBranchNudge'); }
      showMsg('🔒 請先選擇 Lv.' + TOWER_BRANCH_LEVEL + ' 進階分支，才能繼續升級到 Lv.' + (TOWER_BRANCH_LEVEL + 1));
    }
    else if (b.dataset.ti === 'branch_focus') {
      const pick = inspectorEl.querySelector('.tiBranchPick');
      if (pick) pick.scrollIntoView({ block: 'center', behavior: 'smooth' });
      else showMsg('升至 Lv.' + TOWER_BRANCH_LEVEL + ' 解鎖防禦塔進階分支');
    }
    else if (b.dataset.ti === 'branch' && b.dataset.branch) { pendingBranchPick = { towerId: inspectTowerId, branch: b.dataset.branch }; renderTowerInspector(); }
    else if (b.dataset.ti === 'branch_confirm' && b.dataset.branch) {
      const pend = pendingBranchPick;
      pendingBranchPick = null;
      if (pend && pend.towerId === inspectTowerId && pend.branch === b.dataset.branch) send({ type: 'choose_tower_branch', towerId: inspectTowerId, branch: pend.branch });
      else renderTowerInspector();
    }
    else if (b.dataset.ti === 'branch_cancel') { pendingBranchPick = null; renderTowerInspector(); }
    else if (b.dataset.ti === 'combo_toggle') { comboSecOpen = !comboSecOpen; renderTowerInspector(); }
    else if (b.dataset.ti === 'tab' && b.dataset.tab) { inspectorTab = b.dataset.tab; renderTowerInspector(); }
    else if (b.dataset.ti === 'target' && b.dataset.tp) {
      const tvp = towerViews.get(inspectTowerId);
      if (!tvp || normalizeTargetPriority(tvp.targetPriority) !== b.dataset.tp) send({ type: 'set_tower_priority', towerId: inspectTowerId, targetPriority: b.dataset.tp });
      audio.playSfx('uiClick');
    }
    else if (b.dataset.ti === 'remove') { send({ type: 'remove_tower', towerId: inspectTowerId }); closeTowerInspector(); }
    else if (b.dataset.ti === 'remove_denied') { audio.playSfx('buildReject'); }
  });
}

// ---------- 🧑‍🤝‍🧑 隊友防禦塔拆除權限（房主／離線逾時） ----------
function ownerOfflineElapsedSec(ownerId) {
  const rec = (gs.offlineOwners || []).find((o) => o.id === ownerId);
  if (!rec) return Infinity; // 無紀錄視為早已離線
  return (gs.offlineServerNow - rec.at) / 1000 + (performance.now() - (gs.offlineSeenAt || performance.now())) / 1000;
}
function towerRemoveRight(tv) {
  if (!tv || tv.ownerId === me.id) return { ok: true, mine: true };
  if (gs.hostId != null && gs.hostId === me.id) return { ok: true, host: true };
  if (!remotes.has(tv.ownerId)) {
    const need = gs.offlineDismantleSec ?? 30;
    if (ownerOfflineElapsedSec(tv.ownerId) >= need) return { ok: true, offline: true };
    return { ok: false, reason: '隊友剛離線' };
  }
  return { ok: false, reason: '在線隊友的塔' };
}
function towerRemoveBtnHtml(tv, refundGold) {
  const r = towerRemoveRight(tv);
  if (r.mine) return '<button type="button" class="tiRemoveBtn" data-ti="remove">🗑️ 拆除防禦塔<br><small>退還 $' + refundGold + 'G</small></button>';
  if (r.ok) return '<button type="button" class="tiRemoveBtn tiRemoveOther" data-ti="remove">🗑️ 拆除隊友防禦塔（' + (r.host ? '房主' : '離線') + '）<br><small>退還 $' + refundGold + 'G</small></button>';
  return '<button type="button" class="tiRemoveBtn" data-ti="remove_denied" disabled>🔒 不能拆除隊友的塔<br><small>' + (r.reason === '隊友剛離線' ? '隊友離線超過 ' + (gs.offlineDismantleSec ?? 30) + ' 秒後可拆' : '只有房主可拆在線隊友的塔') + '</small></button>';
}

// ---------- 背包 UI ----------
let invOpen = false;
const invEl = document.createElement('div');
invEl.id = 'inventory'; invEl.className = 'hidden';
document.body.appendChild(invEl);
const toastWrap = document.createElement('div');
toastWrap.id = 'toasts';
($('rightTopStack') || document.body).appendChild(toastWrap);
function showToast(text, level) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = text;
  t.style.borderColor = (RARITIES[level] || RARITIES[1]).color;
  t.style.color = level === 1 ? '#ffffff' : (RARITIES[level] || RARITIES[1]).color;
  toastWrap.appendChild(t);
  setTimeout(() => t.classList.add('fade'), 2200);
  setTimeout(() => t.remove(), 2800);
}
function toggleInventory(force) {
  invOpen = force === undefined ? !invOpen : !!force;
  invEl.classList.toggle('hidden', !invOpen);
  clearHeldButtons();
  if (invOpen) { if (document.pointerLockElement) { suppressUnlockMenu = true; document.exitPointerLock(); } renderInventory(); }
}
function esc(s) { return String(s).replace(/[<>&"]/g, ''); }
const coinSm = () => icon('coin').replace('<svg', '<svg style="width:15px;height:15px;display:inline-block;vertical-align:-3px"');
function sellBtn(it) {
  if (it && it.kind === 'weapon') return '<button class="sellBtn diaSell" data-act="sell" data-id="' + esc(it.id) + '" title="賣掉武器換鑽石（可在大廳升級科技樹或買造型）"><span class="diaIco" style="font-size:13px">💎</span> +' + sellDiamondPrice(it) + '💎</button>';
  return '<button class="sellBtn" data-act="sell" data-id="' + esc(it.id) + '" title="賣出">' + coinSm() + ' +' + sellPrice(it) + 'G</button>';
}
function weaponIco(it) {
  const r = RARITIES[it.level] || RARITIES[1];
  return it.slot === 'blade' || it.weaponType === 'blade' ? icon('blade', { color: it.level === 1 ? '#bae6fd' : r.color }) : icon('gun', { variant: it.weaponType, color: it.level === 1 ? '#cbd5e1' : r.color });
}
function itemRow(it, action, label) {
  const r = RARITIES[it.level] || RARITIES[1];
  const wd = WEAPON_DEFS[it.weaponType] || {};
  return '<div class="invItem" style="--rc:' + r.color + ';border-left-color:' + r.color + '" title="' + esc(it.name) + '">'
    + '<span class="lvBadge">Lv' + it.level + '</span><div class="cardIco">' + weaponIco(it) + '</div>'
    + '<div class="invName" style="color:' + (it.level === 1 ? '#f8fafc' : r.color) + '">' + esc(it.name) + '</div>'
    + '<div class="invStats"><span>⚔ ' + it.damage + '</span>' + (it.slot === 'gun' ? '<span>▮ ' + it.maxAmmo + '</span>' : '') + (wd.fireCd ? '<span>⏱ ' + wd.fireCd + 's</span>' : '') + '</div>'
    + '<div class="invBtns">' + (action ? '<button class="equipBtn" data-act="' + action + '" data-id="' + esc(it.id) + '">' + label + '</button>' : '') + sellBtn(it) + '</div></div>';
}
function hammerRow(count) {
  const it = inv.items.find((x) => x.kind === 'hammer');
  return '<div class="invItem" style="--rc:#ffc107;border-left-color:#ffc107" title="面對防禦塔按 [E] 開啟介面即可使用強化鎚升級"><span class="cntBadge">×' + count + '</span>'
    + '<div class="cardIco">' + icon('hammer') + '</div>'
    + '<div class="invName" style="color:#ffe082">強化鎚 ×' + count + '</div>'
    + '<div class="invStats"><span><kbd>E</kbd> 介面內升級</span></div>'
    + '<div class="invBtns">' + sellBtn(it) + '</div></div>';
}
function equippedRow(it, slotName) {
  if (!it) return '';
  const r = RARITIES[it.level] || RARITIES[1];
  return '<div class="invItem eq" style="--rc:' + r.color + ';border-left-color:' + r.color + '"><span class="lvBadge">Lv' + it.level + '</span><div class="cardIco">' + weaponIco(it) + '</div>'
    + '<div class="invInfo"><small>' + slotName + '</small><b style="color:' + (it.level === 1 ? '#f8fafc' : r.color) + '">' + esc(it.name) + '</b><span class="invStats"><span>⚔ ' + it.damage + '</span></span></div>'
    + '<span class="eqTag">裝備中</span></div>';
}
function applyInventory(m) {
  if (m.inventory) inv.items = m.inventory;
  if (m.equippedGun) inv.gun = m.equippedGun;
  if (m.equippedBlade) inv.blade = m.equippedBlade;
  if (inspectTowerId) renderTowerInspector();
  if (m.gold !== undefined) me.gold = m.gold;
  if (m.diamonds !== undefined) { meta.diamonds = m.diamonds; updateDiamondUI(); }
  if (m.redDiamonds !== undefined) { meta.redDiamonds = Math.max(0, Math.round(Number(m.redDiamonds) || 0)); updateRedDiamondUI(); if (invOpen) renderInventory(); }
  if (inv.gun) {
    const changed = me.gunType !== inv.gun.weaponType;
    me.gunType = inv.gun.weaponType; me.gunLevel = inv.gun.level;
    if (changed) { me.ammo = maxAmmo(); me.reloading = 0; }
    if (me.weapon !== 'hammer') me.weapon = 'class';
  }
  if (inv.blade) me.bladeLevel = inv.blade.level;
  if (avatar) refreshWeaponModels(avatar, me.gunType, me.gunLevel, me.bladeLevel);
  renderInventory();
  updateHud();
}
let invTab = 'equip'; // 'equip' | 'towers'
function renderInventory() {
  if (!invOpen) return;
  const weapons = inv.items.filter((it) => it.kind === 'weapon').sort((a, b) => b.level - a.level);
  const hammers = hammerCount();
  const slots = [...activeSlots()];
  const inCombat = hub.phase === 'combat';
  const runLocked = classLockedNow(); // 關卡鎖定期間（含出征倒數、豐收）顯示當局武器科技樹
  const tabBar = '<div class="invTabs">'
    + '<button type="button" class="invTab' + (invTab === 'equip' ? ' active' : '') + '" data-invtab="equip">' + (runLocked ? '⚙️ 當局武器科技樹' : '🎭 職業選擇') + '</button>'
    + '<button type="button" class="invTab' + (invTab === 'towers' ? ' active' : '') + '" data-invtab="towers">🏰 防禦塔 (' + hammers + ')</button>'
    + '</div>';
  let bodyHtml = '';
  if (invTab === 'equip') {
    const cur = classInfo(me.playerClass);
    bodyHtml = '<h3>' + (runLocked ? '⚙️ 當局武器科技樹' : '🎭 職業選擇') + ' <span class="n">' + cur.icon + ' 目前職業：' + cur.name + '</span></h3>'
      + '<p class="clsHint">' + (inCombat ? '用金幣強化本場選定職業的武器科技（主技能＋兩條分支），升級後立刻套用（每場從頭開始）。' : runLocked ? '🔒 本場職業分工已鎖定；當局武器科技樹只能在關卡戰鬥中使用金幣升級。' : '在主城選擇你的職業，出征進入關卡後本場鎖定；當局武器科技樹在關卡戰鬥中用金幣升級。') + ' 快捷鍵 <kbd>1</kbd> 職業武器 · <kbd>2</kbd> 🔨 升級錘（對著防禦塔左鍵敲擊直接升級） · <kbd>R</kbd> 開啟科技樹</p>'
      + '<div class="' + (runLocked ? 'invRunTreeWrap' : 'clsGrid invClsGrid') + '">' + (runLocked ? runTechTreeHtml() : classCardsHtml('pick')) + '</div>'
      + (runLocked ? '<div class="cpRunBar"><span>🎭 外部職業成長（跨局保留）</span>' + CLASS_IDS.map((c) => '<button type="button" class="cpBtn cpSkinBtn" data-cpskin="' + c + '">⚔️ ' + CLASS_DEFS[c].name + '造型</button><button type="button" class="cpBtn cpTechBtn" data-cptech="' + c + '">🌲 ' + CLASS_DEFS[c].name + '科技</button>').join('') + '</div>' : '')
      + (weapons.length ? '<div class="invFoot legacyWeapons"><span>💎 你仍有 ' + weapons.length + ' 件舊版武器</span><button class="sellAllBtn" data-act="sellall">一鍵賣出舊武器換鑽石</button></div>' : '');
  } else {
    const towerStrip = '<div class="invTowerStrip">' + slots.map((tk, i) => {
      const def = TOWER_DEFS[tk];
      return '<div class="invTowerCard"><div class="tIco">' + icon(def.icon) + '</div><div class="tMeta"><b>[' + (i + 1) + '] ' + def.name + '</b><small>' + esc(def.desc || '') + '</small></div></div>';
    }).join('') + '</div>';
    bodyHtml = '<h3>本次攜帶防禦塔</h3>' + towerStrip
      + '<h3>強化鎚 <span class="n">' + hammers + '</span></h3><div class="invList">' + (hammers ? hammerRow(hammers) : '<div class="invEmpty">還沒有強化鎚（打怪會掉落；也可以拿 🔨 升級錘敲塔或在塔介面用金幣升級）</div>') + '</div>'
      + '<div class="invFoot"><span><kbd>E</kbd> 面對防禦塔開啟詳情與升級介面 · 🔨 拿升級錘 [2] 對準防禦塔左鍵敲擊可直接升級 · 🌱 植核升星與魔核開獎請至主城「🔨 鐵匠鋪」</span></div>';
  }
  invEl.innerHTML = '<div class="invCard"><div class="invHead"><h2>' + icon('backpack', { cls: 'hudIco' }) + '背包</h2>'
    + '<div class="invHeadR"><span class="invGold">' + icon('coin', { cls: 'hudIco' }) + me.gold + 'G</span><span class="invDiamond"><span class="diaIco">💎</span>' + (meta.diamonds || 0) + '</span><span class="invRedDiamond" title="紅鑽：尊榮貨幣（尊榮商品、精選禮包、訂閱獎勵）">' + icon('red_diamond', { cls: 'curIco' }) + (meta.redDiamonds || 0) + '</span>'
    + '<span class="invClose"><kbd>I</kbd><kbd>Esc</kbd></span><button type="button" class="invCloseBtn" data-act="close" title="關閉背包">✕</button></div></div>'
    + tabBar + bodyHtml + '</div>';
}
bindRunTechEvents(invEl);
bindClassMetaButtons(invEl);
invEl.addEventListener('click', (e) => {
  const cu = e.target.closest('[data-clsup]');
  if (cu) { send({ type: 'upgrade_class_skill', cls: cu.dataset.clsup }); return; }
  const ctu = e.target.closest('[data-clstech]');
  if (ctu) { send({ type: 'upgrade_class_tech', branch: ctu.dataset.clstech }); return; }
  const pick = e.target.closest('[data-clspick]');
  if (pick) { e.stopPropagation(); selectClassRequest(pick.dataset.clspick); return; }
  // 點整張職業卡片（非按鈕區）也視為選擇該職業
  const card = e.target.closest('.invClsGrid .clsCard[data-cls]');
  if (card && !e.target.closest('button') && card.querySelector('[data-clspick]')) { selectClassRequest(card.dataset.cls); return; }
  const tb = e.target.closest('button[data-invtab]');
  if (tb) { invTab = tb.dataset.invtab === 'towers' ? 'towers' : 'equip'; renderInventory(); return; }
  const b = e.target.closest('button[data-act]');
  if (!b) return;
  if (b.dataset.act === 'equip') send({ type: 'equip_weapon', itemId: b.dataset.id });
  if (b.dataset.act === 'sell') send({ type: 'sell_item', itemId: b.dataset.id });
  if (b.dataset.act === 'sellall') send({ type: 'sell_all_unused' });
  if (b.dataset.act === 'close') toggleInventory(false);
});
invEl.addEventListener('mousedown', (e) => e.stopPropagation());
invEl.addEventListener('click', (e) => { if (e.target === invEl) toggleInventory(false); });


// ---------- 設定（滑鼠靈敏度 / 音量）與 Esc 選單 ----------
const VFX_LEVELS = ['full', 'reduced', 'off'];
function vfxOff() { return settings.vfxLevel === 'off'; }
function vfxReduced() { return settings.vfxLevel === 'reduced'; }
function syncVfxBodyClasses() {
  if (typeof document === 'undefined' || !document.body) return;
  document.body.classList.toggle('vfx-low', settings.vfxLevel === 'reduced');
  document.body.classList.toggle('vfx-off', settings.vfxLevel === 'off');
}
const SETTINGS_KEY = 'voxel_coop_settings';
const UI_SCALE_PRESETS = [0.85, 1.0, 1.15, 1.3];
function defaultUiScale() { return (typeof window !== 'undefined' && window.innerWidth >= 1920) ? 1.15 : 1.0; }
const SETTINGS_DEF = { sensitivity: 1.0, master: 75, bgm: 45, sfx: 80, muted: false, quality: 'high', showDamage: true, autoTreeClaim: false, treePopupMode: 'legend', vfxLevel: 'full', vfxLastOn: 'full', uiScale: null };
const TREE_POPUP_MODES = ['all', 'legend', 'silent'];
let settings = loadSettings();
let settingsOpen = false;
let spotlightEGuardUntil = 0;
let escJustClosedInv = 0, settingsOpenedAt = 0, suppressUnlockMenu = false;
function loadSettings() {
  const s = { ...SETTINGS_DEF };
  try {
    const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) || 'null');
    if (raw && typeof raw === 'object') {
      if (isFinite(raw.sensitivity)) s.sensitivity = Math.max(0.2, Math.min(3, Math.round(raw.sensitivity * 10) / 10));
      for (const k of ['master', 'bgm', 'sfx']) if (isFinite(raw[k])) s[k] = Math.max(0, Math.min(100, Math.round(raw[k])));
      if (typeof raw.muted === 'boolean') s.muted = raw.muted;
      if (raw.quality === 'low' || raw.quality === 'high') s.quality = raw.quality;
      if (typeof raw.showDamage === 'boolean') s.showDamage = raw.showDamage;
      if (typeof raw.autoTreeClaim === 'boolean') s.autoTreeClaim = raw.autoTreeClaim;
      if (TREE_POPUP_MODES.includes(raw.treePopupMode)) s.treePopupMode = raw.treePopupMode;
      if (VFX_LEVELS.includes(raw.vfxLevel)) s.vfxLevel = raw.vfxLevel;
      if (raw.vfxLastOn === 'full' || raw.vfxLastOn === 'reduced') s.vfxLastOn = raw.vfxLastOn;
      if (raw.uiScale != null && isFinite(raw.uiScale)) {
        const matched = UI_SCALE_PRESETS.find((p) => Math.abs(p - Number(raw.uiScale)) < 0.01);
        if (matched) s.uiScale = matched;
      }
    }
  } catch {}
  return s;
}
function effectiveUiScale() {
  return (typeof settings.uiScale === 'number' && UI_SCALE_PRESETS.includes(settings.uiScale)) ? settings.uiScale : defaultUiScale();
}
function applyUiScale() {
  const sc = effectiveUiScale();
  document.documentElement.style.setProperty('--hud-scale', String(sc));
}
function saveSettings() { try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); } catch {} }
function syncSettingsUI() {
  $('setSens').value = settings.sensitivity; $('setSensVal').textContent = settings.sensitivity.toFixed(1);
  for (const [id, k] of [['setMaster', 'master'], ['setBgm', 'bgm'], ['setSfx', 'sfx']]) { $(id).value = settings[k]; $(id + 'Val').textContent = settings[k] + '%'; }
  $('setMute').checked = settings.muted; $('setMuteVal').textContent = settings.muted ? '開' : '關';
  for (const el of document.querySelectorAll('#settingsPanel input.setRange')) {
    const mn = Number(el.min), mx = Number(el.max);
    el.style.setProperty('--p', ((Number(el.value) - mn) / (mx - mn) * 100).toFixed(1) + '%');
  }
  const low = settings.quality === 'low';
  for (const b of document.querySelectorAll('#setQuality .setSegBtn')) {
    const on = (b.dataset.quality === 'low') === low;
    b.classList.toggle('on', on); b.setAttribute('aria-checked', on ? 'true' : 'false');
  }
  if ($('setQualityDesc')) $('setQualityDesc').textContent = low ? '降低解析度、關閉陰影並減少戰鬥粒子，畫面更流暢' : '完整解析度、柔和陰影與完整戰鬥特效';
  $('setDmgNum').checked = settings.showDamage !== false;
  $('setDmgNumVal').textContent = settings.showDamage !== false ? '開' : '關';
  {
    const sc = effectiveUiScale();
    for (const b of document.querySelectorAll('#setUiScale .setSegBtn')) {
      const on = Math.abs(Number(b.dataset.uiscale) - sc) < 0.01;
      b.classList.toggle('on', on); b.setAttribute('aria-checked', on ? 'true' : 'false');
    }
    if ($('setUiScaleDesc')) {
      const pct = Math.round(sc * 100);
      $('setUiScaleDesc').textContent = settings.uiScale == null
        ? '自動依螢幕寬度預設（目前 ' + pct + '%；≥1920px 寬螢幕自動預設 115%）· 點選即時預覽'
        : '目前介面縮放：' + pct + '%（已手動儲存；中央大型視窗維持安全上限不爆框）';
    }
    applyUiScale();
  }
  syncVfxSettingsUI();
  applyVfxLevel();
  applyGraphicsQuality();
  audio.setVolumes(settings);
  if (window.VoxelSFX) VoxelSFX.setVolumes({ master: settings.master, bgm: settings.bgm, sfx: settings.sfx, muted: settings.muted });
}
function onSettingInput() {
  settings.sensitivity = Math.round(Number($('setSens').value) * 10) / 10;
  settings.master = Number($('setMaster').value); settings.bgm = Number($('setBgm').value); settings.sfx = Number($('setSfx').value);
  settings.muted = $('setMute').checked;
  settings.showDamage = $('setDmgNum').checked;
  syncSettingsUI(); saveSettings();
  if (!settings.showDamage) clearDamageFloaters();
}
for (const id of ['setSens', 'setMaster', 'setBgm', 'setSfx', 'setMute', 'setDmgNum']) $(id).addEventListener('input', onSettingInput);
$('setDmgNum').addEventListener('change', onSettingInput);
for (const b of document.querySelectorAll('#setUiScale .setSegBtn')) b.addEventListener('click', () => {
  const v = UI_SCALE_PRESETS.find((p) => Math.abs(p - Number(b.dataset.uiscale)) < 0.01);
  if (!v) return;
  settings.uiScale = v;
  syncSettingsUI(); saveSettings();
});
applyUiScale();
window.addEventListener('resize', () => { if (settings.uiScale == null) applyUiScale(); });
for (const b of document.querySelectorAll('#setQuality .setSegBtn')) b.addEventListener('click', () => {
  settings.quality = b.dataset.quality === 'low' ? 'low' : 'high';
  syncSettingsUI(); saveSettings();
});
$('setX').addEventListener('click', () => $('setClose').click());

// ---------- 20261225e 戰鬥特效強度（完整／精簡／全關）＋ Esc 設定四分頁 ----------
const VFX_LEVEL_DESC = {
  full: '完整顯示粒子、彈道尾焰、爆炸、光束與螢幕震動。',
  reduced: '粒子減至約 35%，省略尾跡、碎塊與螢幕震動，保留彈體、光束與範圍提示。',
  off: '關閉粒子、彈道尾焰、爆炸與震動，保留 Boss 預警圈與血條。',
};
function syncVfxSettingsUI() {
  const lv = VFX_LEVELS.includes(settings.vfxLevel) ? settings.vfxLevel : 'full';
  settings.vfxLevel = lv;
  for (const b of document.querySelectorAll('#setVfxLevel .setSegBtn')) {
    const on = b.dataset.vfx === lv;
    b.classList.toggle('on', on); b.setAttribute('aria-checked', on ? 'true' : 'false');
  }
  if ($('setVfxLevelDesc')) $('setVfxLevelDesc').textContent = VFX_LEVEL_DESC[lv];
}
function clearDecorativeVfx() {
  for (const p of particles) if (p.active) { p.active = false; p.m.visible = false; }
  for (const b of voxelBits) if (b.active) { b.active = false; b.m.visible = false; }
  for (const t of tracers) if (t.active) { t.active = false; t.m.visible = false; }
  const drop = (arr, meshOf, dispose) => {
    for (let i = arr.length - 1; i >= 0; i--) {
      const m = meshOf(arr[i]);
      scene.remove(m);
      if (dispose) { if (m.material && m.material.dispose) m.material.dispose(); }
      arr.splice(i, 1);
    }
  };
  drop(fxRings, (r) => r.mesh, true);
  drop(fxArcs, (a) => a.mesh, false);
  drop(sniperFx, (f) => f.m, true);
  drop(spawnerFxRings, (r) => r.mesh, false);
  // bossFx：保留 Boss 技能範圍圈（keep），其餘裝飾光束／爆炸立刻移除
  for (let i = bossFx.length - 1; i >= 0; i--) {
    const f = bossFx[i];
    if (f.keep) continue;
    removeBossFxMesh(f);
    bossFx.splice(i, 1);
  }
  camShake = 0;
}
function applyVfxLevel() {
  const lv = VFX_LEVELS.includes(settings.vfxLevel) ? settings.vfxLevel : 'full';
  try { setVoxelVfxLevel(lv); if (voxelVfx && voxelVfx.setLevel) voxelVfx.setLevel(lv); } catch (e) { console.warn('[vfx] level', e); }
  if (lv === 'off') clearDecorativeVfx();
  else if (lv === 'reduced') camShake = 0;
}
function setVfxLevelSetting(lv, announce = false) {
  lv = VFX_LEVELS.includes(lv) ? lv : 'full';
  if (lv !== 'off') settings.vfxLastOn = lv;
  settings.vfxLevel = lv;
  syncSettingsUI(); saveSettings();
  if (announce) showMsg(lv === 'off' ? '🚫 已關閉戰鬥特效（保留 Boss 預警圈與血條）' : lv === 'reduced' ? '⚡ 戰鬥特效：精簡模式' : '✨ 戰鬥特效：完整特效');
}
for (const b of document.querySelectorAll('#setVfxLevel .setSegBtn')) b.addEventListener('click', () => setVfxLevelSetting(b.dataset.vfx));
let settingsTab = 'gfx';
function setSettingsTab(tab) {
  settingsTab = ['gfx', 'audio', 'sys'].includes(tab) ? tab : 'gfx';
  for (const b of document.querySelectorAll('#setTabs .setTab')) {
    const on = b.dataset.settab === settingsTab;
    b.classList.toggle('on', on); b.setAttribute('aria-selected', on ? 'true' : 'false');
  }
  for (const pane of document.querySelectorAll('#settingsPanel .setPane')) pane.classList.toggle('hidden', pane.dataset.setpane !== settingsTab);
}
for (const b of document.querySelectorAll('#setTabs .setTab')) b.addEventListener('click', () => setSettingsTab(b.dataset.settab));

// 畫面品質：標準 = 完整解析度(上限 2x) + 陰影 + 完整粒子；流暢省電 = 解析度上限 1x + 關閉陰影 + 粒子減半
function applyGraphicsQuality() {
  const low = settings.quality === 'low';
  const dpr = window.devicePixelRatio || 1;
  const want = low ? Math.min(dpr, 1) : Math.min(dpr, 2);
  let changed = false;
  if (Math.abs(renderer.getPixelRatio() - want) > 1e-3) { renderer.setPixelRatio(want); changed = true; }
  if (renderer.shadowMap.enabled === low) {
    renderer.shadowMap.enabled = !low;
    scene.traverse((o) => {
      if (!o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) if (m) m.needsUpdate = true;
    });
    changed = true;
  }
  if (changed) renderer.setSize(window.innerWidth, window.innerHeight);
}
function clearDamageFloaters() {
  for (let i = floaters.length - 1; i >= 0; i--) {
    const f = floaters[i];
    if (!f.dmg) continue;
    scene.remove(f.sp); f.sp.material.dispose(); floaters.splice(i, 1);
  }
}
// 🔊 20261228a 移除「測試音效」按鈕：調整「遊戲音效」滑桿時自動播放一聲輕柔試聽（節流）
let sfxPreviewAt = 0;
if ($('setSfx')) $('setSfx').addEventListener('input', () => {
  const now = performance.now();
  if (now - sfxPreviewAt < 180) return;
  sfxPreviewAt = now;
  try { audio.unlock(); audio.playSfx('sfxPreview'); } catch (e) { /* ignore */ }
});
if ($('restartGameBtn')) $('restartGameBtn').addEventListener('click', () => { if (hub.phase === 'combat') send({ type: 'return_hub' }); closeSettings(); });
$('setReset').addEventListener('click', () => { settings = { ...SETTINGS_DEF }; syncSettingsUI(); saveSettings(); });
$('setClose').addEventListener('click', () => { closeSettings(); if (me.id && !invOpen && !inspectTowerId) canvas.requestPointerLock()?.catch?.(() => {}); });
$('settingsBtn').addEventListener('click', (e) => { e.stopPropagation(); audio.unlock(); toggleSettings(); });
$('settingsPanel').addEventListener('mousedown', (e) => { if (e.target === $('settingsPanel')) closeSettings(); });
function openSettings() {
  if (settingsOpen || !me.id) return;
  settingsOpen = true; settingsOpenedAt = performance.now();
  clearHeldButtons();
  keysClear();
  $('settingsPanel').classList.remove('hidden');
  setSettingsTab('gfx');
  syncSettingsUI();
  if (document.pointerLockElement) document.exitPointerLock();
}
function closeSettings() { if (!settingsOpen) return; settingsOpen = false; $('settingsPanel').classList.add('hidden'); }
function toggleSettings() { if (settingsOpen) closeSettings(); else openSettings(); }
function keysClear() { for (const k in keys) keys[k] = false; }
// 🪟 任何彈窗／覆蓋層開啟中：解除滑鼠鎖定時不可自動彈出 Esc 設定（含鐵匠鋪植核工坊、玩家市場、排行榜、房間大廳、圖鑑等）
const OVERLAY_MODAL_IDS = ['plantCoreModal', 'marketModal', 'lbOverlay', 'roomHallModal', 'roomPwModal', 'lobby', 'codexPanel', 'harvestModal', 'stageResult', 'seedPanel', 'playerProfileModal', 'waveDraftModal', 'merchantShop', 'lootSpotlightModal', 'gearFusionPanel', 'tblOverlay', 'chestTenModal', 'gachaModal', 'settingsPanel', 'inventory', 'classPanel', 'classMetaOverlay', 'tradeModal'];
function anyOverlayModalOpen() {
  for (const id of OVERLAY_MODAL_IDS) {
    const el = document.getElementById(id);
    if (el && !el.classList.contains('hidden')) return true;
  }
  // 其他以 Overlay 類別命名、動態建立的彈窗
  for (const el of document.querySelectorAll('.tradeOverlay, .roomModalOverlay, .lbOverlay, .spotOverlay, .waveDraftOverlay')) {
    if (!el.classList.contains('hidden')) return true;
  }
  return false;
}
function modalVisible(id) { const el = document.getElementById(id); return !!el && !el.classList.contains('hidden'); }
function handleEscapeKey() {
  if (merchantView.shopOpen) { closeMerchantShop(); escJustClosedInv = performance.now(); return; }
  if (modalVisible('plantCoreModal')) { document.getElementById('pcCloseBtn')?.click(); escJustClosedInv = performance.now(); return; }
  if (modalVisible('lbOverlay')) { document.querySelector('#lbOverlay .lbClose')?.click(); escJustClosedInv = performance.now(); return; }
  if (modalVisible('codexPanel')) { escJustClosedInv = performance.now(); return; }
  if (roomPwModalOpen()) { closeRoomPwModal(); escJustClosedInv = performance.now(); return; }
  if (roomHallOpen()) { closeRoomHall(); escJustClosedInv = performance.now(); return; }
  if (rallyPlaceTowerId) { cancelRallyPlacement(); escJustClosedInv = performance.now(); return; }
  if (seedPanelOpen) { closeSeedPanel(); escJustClosedInv = performance.now(); return; }
  if (!$('harvestModal').classList.contains('hidden')) { hideHarvestModal(); escJustClosedInv = performance.now(); return; }
  if (classMetaOverlayOpen()) { closeClassMetaOverlay(); escJustClosedInv = performance.now(); return; }
  if (classPanelOpen()) { closeClassPanel(); escJustClosedInv = performance.now(); return; }
  if (marketOpen) { closeMarketModal(); escJustClosedInv = performance.now(); return; }
  if (playerProfileOpen) { closePlayerProfile(); escJustClosedInv = performance.now(); return; }
  if (lobbyOpen && tblDrawerTower) { closeTblDrawer(); escJustClosedInv = performance.now(); return; }
  if (lobbyOpen) { closeLobbyToGame(); return; }
  if (inspectTowerId) { closeTowerInspector(); escJustClosedInv = performance.now(); return; }
  if (invOpen) { toggleInventory(false); escJustClosedInv = performance.now(); return; }
  if (settingsOpen) { if (performance.now() - settingsOpenedAt > 300) closeSettings(); return; }
  // 滑鼠鎖定中按 Esc：瀏覽器會解除鎖定，交給 pointerlockchange 開啟設定
  if (!locked && !gs.over && !anyOverlayModalOpen()) openSettings();
}
syncSettingsUI(); saveSettings();
window.__voxelAudio = audio;
window.__voxelSettings = () => ({ ...settings, settingsTab, settingsOpen, voxelVfxLevel: (window.__voxelVfx && window.__voxelVfx.levelStats) ? window.__voxelVfx.levelStats() : null, activeVoxelBits: voxelBits.filter((b) => b.active).length, activeTracers: tracers.filter((t) => t.active).length, bossFxCount: bossFx.length, bossFxKept: bossFx.filter((f) => f.keep).length, camShake, mode: audio.getMode(), audioState: audio.state(), pixelRatio: renderer.getPixelRatio(), shadows: renderer.shadowMap.enabled, activeParticles: particles.filter((p) => p.active).length, floaters: floaters.length, dmgFloaters: floaters.filter((f) => f.dmg).length });

// ==================== 主城安全島 / 主題關卡（前端）====================
const hub = { phase: 'hub', stage: null, biome: 'hub', landmarkSeed: 0, launchStage: null, launchLeft: 0, launchSeen: 0, result: null, resultLeft: 0, resultSeen: 0, cleared: [], supply: { hammer: 0, gold: 0 }, retreatVotes: [] };
const hubActive = () => hub.phase === 'hub' || hub.phase === 'launching';

// ---------- 生物群系視覺 ----------
const BIOMES = {
  lava_rift:       { top: 0x1b0b0e, mid: 0x451618, horizon: 0x7c2d12, fog: 0x3b1514, hemiSky: 0xfca5a5, hemiGround: 0x2b1212, hemiInt: 0.82, sun: 0xfdba74, sunInt: 1.75, sea: 0x7f1d1d, seaEmissive: 0x991b1b, seaEmissiveInt: 0.28, floor: 0x450a0a, islandTop: [0x332429, 0x3f262a], islandSide: 0x211518, expTop: [0x462b2d, 0x392124], expSide: 0x261618, trim: 0xb91c1c, weather: 'ember', clouds: 0x5c2420 },
  spore_jungle:    { top: 0x0b261d, mid: 0x1b4d3a, horizon: 0x4d7c5f, fog: 0x1e3f30, hemiSky: 0xa7f3d0, hemiGround: 0x143326, hemiInt: 0.88, sun: 0xd9f99d, sunInt: 1.85, sea: 0x134e4a, seaEmissive: 0x0f766e, seaEmissiveInt: 0.16, floor: 0x0d3b32, islandTop: [0x2a5438, 0x234730], islandSide: 0x1c2e24, expTop: [0x3c5a3e, 0x314a33], expSide: 0x213324, trim: 0x22c55e, weather: null, clouds: 0x6ee7b7 },
  dragon_altar:    { top: 0x1c140a, mid: 0x4d3315, horizon: 0x926227, fog: 0x422d16, hemiSky: 0xfde68a, hemiGround: 0x3b2610, hemiInt: 0.86, sun: 0xfef08a, sunInt: 1.95, sea: 0x452b12, seaEmissive: 0x78350f, seaEmissiveInt: 0.18, floor: 0x2e1c0c, islandTop: [0x57432a, 0x4a3822], islandSide: 0x2e2214, expTop: [0x6e5333, 0x5e462b], expSide: 0x3b2b1a, trim: 0xd97706, weather: null, clouds: 0xd6b588 },
  gravity_crystal: { top: 0x090f24, mid: 0x172554, horizon: 0x1e3a5f, fog: 0x132242, hemiSky: 0xbae6fd, hemiGround: 0x1e293b, hemiInt: 0.85, sun: 0xe0f2fe, sunInt: 1.85, sea: 0x0f172a, seaEmissive: 0x0369a1, seaEmissiveInt: 0.22, floor: 0x0c1933, islandTop: [0x26354d, 0x1e293b], islandSide: 0x111827, expTop: [0x334155, 0x273449], expSide: 0x1e293b, trim: 0x38bdf8, weather: null, clouds: 0x64748b },
  cloud_islands:   { top: 0x1d4ed8, mid: 0x60a5fa, horizon: 0xe0e7ff, fog: 0xc7d2fe, hemiSky: 0xf5f3ff, hemiGround: 0x94a3b8, hemiInt: 0.92, sun: 0xfffbeb, sunInt: 2.10, sea: 0xdbeafe, seaEmissive: 0x818cf8, seaEmissiveInt: 0.12, floor: 0x93c5fd, islandTop: [0xe2e8f0, 0xcbd5e1], islandSide: 0x64748b, expTop: [0xddd6fe, 0xc4b5fd], expSide: 0x6d28d9, trim: 0x8b5cf6, weather: null, clouds: 0xf8fafc },
  hub:     { top: 0x2f86e6, mid: 0x86c8f5, horizon: 0xdff3f8, fog: 0xd3ecf7, hemiSky: 0xcfe6ff, hemiGround: 0x6f9a4e, hemiInt: 0.95, sun: 0xffe3b0, sunInt: 2.35, sea: 0x4fd3e6, seaEmissive: 0x0e7490, seaEmissiveInt: 0.08, floor: 0x1f5f9e, islandTop: [0x6cc04a, 0x6cc04a], islandSide: 0x8a5a34, expTop: [0xd8b170, 0xc99c58], expSide: 0x9c6b3c, trim: 0x3f7a2c, weather: null, clouds: 0xffffff },
  plains:  { top: 0x2f86e6, mid: 0x86c8f5, horizon: 0xdff3f8, fog: 0xd3ecf7, hemiSky: 0xcfe6ff, hemiGround: 0x6f9a4e, hemiInt: 0.95, sun: 0xffe3b0, sunInt: 2.35, sea: 0x4fd3e6, seaEmissive: 0x0e7490, seaEmissiveInt: 0.08, floor: 0x1f5f9e, islandTop: [0x6cc04a, 0x6cc04a], islandSide: 0x8a5a34, expTop: [0xd8b170, 0xc99c58], expSide: 0x9c6b3c, trim: 0x3f7a2c, weather: null, clouds: 0xffffff },
  tundra:  { top: 0x0b1f4d, mid: 0x2f6fa8, horizon: 0xa8e6d8, fog: 0xbcd8ea, hemiSky: 0xcfe8ff, hemiGround: 0x9fb6c9, hemiInt: 0.9, sun: 0xdcebff, sunInt: 1.9, sea: 0xbfe6f5, seaEmissive: 0x1d4e6b, seaEmissiveInt: 0.12, floor: 0x2b5d80, islandTop: [0xeef6fb, 0xdceaf4], islandSide: 0x9fb6c9, expTop: [0xd3ecf7, 0xbcdcea], expSide: 0x8fb0c4, trim: 0x8fd3f4, weather: 'snow', clouds: 0xe8f1f8 },
  hell:    { top: 0x1a0505, mid: 0x5a1208, horizon: 0xc2410c, fog: 0x5a1a0e, hemiSky: 0xffb38a, hemiGround: 0x3b0d0d, hemiInt: 0.8, sun: 0xff9a5c, sunInt: 1.8, sea: 0xff7a1a, seaEmissive: 0xff3d00, seaEmissiveInt: 0.75, floor: 0x7a1d05, islandTop: [0x3a2a33, 0x4a1f22], islandSide: 0x221419, expTop: [0x4a2a2e, 0x3a1f24], expSide: 0x2a1518, trim: 0xff5722, weather: 'ember', clouds: 0x6b2a22 },
  sky:       { top: 0x0284c7, mid: 0x38bdf8, horizon: 0xf0f9ff, fog: 0xe0f2fe, hemiSky: 0xf0f9ff, hemiGround: 0x7dd3fc, hemiInt: 0.95, sun: 0xfffbeb, sunInt: 2.5, sea: 0xe0f2fe, seaEmissive: 0x38bdf8, seaEmissiveInt: 0.15, floor: 0x0369a1, islandTop: [0x86efac, 0x4ade80], islandSide: 0x94a3b8, expTop: [0xddd3be, 0xcbc0a8], expSide: 0x7c7262, trim: 0x38bdf8, weather: null, clouds: 0xffffff },
  boss_rush: { top: 0x1f0714, mid: 0x581c38, horizon: 0x9f1239, fog: 0x3b0d1f, hemiSky: 0xfda4af, hemiGround: 0x450a0a, hemiInt: 0.82, sun: 0xfecdd3, sunInt: 1.95, sea: 0x881337, seaEmissive: 0xbe123c, seaEmissiveInt: 0.45, floor: 0x4c0519, islandTop: [0x3f3f46, 0x27272a], islandSide: 0x18181b, expTop: [0x52525b, 0x3f3f46], expSide: 0x27272a, trim: 0xf43f5e, weather: 'ember', clouds: 0x881337 },
  canyon:    { top: 0x1e3a5f, mid: 0xd97706, horizon: 0xfde68a, fog: 0xfef3c7, hemiSky: 0xfef3c7, hemiGround: 0x92400e, hemiInt: 0.88, sun: 0xfff7ed, sunInt: 2.35, sea: 0x0ea5e9, seaEmissive: 0x0369a1, seaEmissiveInt: 0.1, floor: 0x0c4a6e, islandTop: [0xd97706, 0xb45309], islandSide: 0x78350f, expTop: [0xf59e0b, 0xd97706], expSide: 0x92400e, trim: 0xfbbf24, weather: null, clouds: 0xfef3c7 },
  ruins:     { top: 0x1f3b2d, mid: 0x4d7c5a, horizon: 0xb7d7a8, fog: 0xa8c3a0, hemiSky: 0xd9f2d0, hemiGround: 0x4b5563, hemiInt: 0.85, sun: 0xfff4d6, sunInt: 2.1, sea: 0x2f6f5e, seaEmissive: 0x134e3a, seaEmissiveInt: 0.12, floor: 0x1d3b34, islandTop: [0x9ca3af, 0x8b939e], islandSide: 0x4b5563, expTop: [0xa8b0a0, 0x949c8c], expSide: 0x57534e, trim: 0x65a30d, weather: null, clouds: 0xe5efe0 },
  storm:     { top: 0x050a1f, mid: 0x14224d, horizon: 0x334a8a, fog: 0x1b2550, hemiSky: 0xa5b4fc, hemiGround: 0x1e1b4b, hemiInt: 0.8, sun: 0xc7d2fe, sunInt: 1.7, sea: 0x1e2a5a, seaEmissive: 0x312e81, seaEmissiveInt: 0.3, floor: 0x0b1026, islandTop: [0x334155, 0x2b3648], islandSide: 0x1e293b, expTop: [0x3b4a6b, 0x334155], expSide: 0x1e293b, trim: 0x38bdf8, weather: null, clouds: 0x475569 },
  graveyard: { top: 0x090414, mid: 0x24123d, horizon: 0x4c3575, fog: 0x1d1233, hemiSky: 0xb9a7e6, hemiGround: 0x1f1633, hemiInt: 0.62, sun: 0xc4b5fd, sunInt: 1.25, sea: 0x1a1030, seaEmissive: 0x2e1065, seaEmissiveInt: 0.25, floor: 0x120a22, islandTop: [0x3f3f46, 0x37373d], islandSide: 0x27272a, expTop: [0x4b4458, 0x423c4e], expSide: 0x27272a, trim: 0xa78bfa, weather: null, clouds: 0x3b2d5c },
  endless:   { top: 0x120a2e, mid: 0x3b2470, horizon: 0x6d4bb0, fog: 0x2a1d4d, hemiSky: 0xd8ccff, hemiGround: 0x3a3060, hemiInt: 0.85, sun: 0xe6dcff, sunInt: 1.9, sea: 0x6d4bc4, seaEmissive: 0x2a1060, seaEmissiveInt: 0.25, floor: 0x241548, islandTop: [0x6cc04a, 0x6cc04a], islandSide: 0x8a5a34, expTop: [0xd8b170, 0xc99c58], expSide: 0x9c6b3c, trim: 0x3f7a2c, weather: null, clouds: 0xcfc4f0 },
};
let currentBiome = 'hub';
let biomeChangedForWalls = null;
const biomeDef = () => BIOMES[currentBiome] || BIOMES.hub;
let seaFloorMesh = null;

// 天氣粒子：單一 Points，數量固定且很少（飄雪 420 / 火星 260），不用時隱藏
const WEATHER_N = 420;
const weather = (() => {
  const pos = new Float32Array(WEATHER_N * 3);
  for (let i = 0; i < WEATHER_N; i++) { pos[i * 3] = (Math.random() - 0.5) * 70; pos[i * 3 + 1] = Math.random() * 30; pos[i * 3 + 2] = (Math.random() - 0.5) * 70; }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.28, transparent: true, opacity: 0.85, depthWrite: false, depthTest: false });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  pts.visible = false;
  scene.add(pts);
  return { pts, geo, mat, kind: null };
})();
function setWeather(kind) {
  weather.kind = kind;
  weather.pts.visible = !!kind;
  if (kind === 'snow') { weather.mat.color.setHex(0xffffff); weather.mat.size = 0.3; weather.mat.blending = THREE.NormalBlending; weather.mat.opacity = 0.85; }
  else if (kind === 'ember') { weather.mat.color.setHex(0xff8a2a); weather.mat.size = 0.34; weather.mat.blending = THREE.AdditiveBlending; weather.mat.opacity = 0.9; }
  weather.mat.needsUpdate = true;
}
function updateWeather(dt, t) {
  if (!weather.kind) return;
  const arr = weather.geo.attributes.position.array;
  const cx = camera.position.x, cz = camera.position.z;
  const ember = weather.kind === 'ember';
  for (let i = 0; i < WEATHER_N; i++) {
    const k = i * 3;
    if (ember) { arr[k + 1] += dt * (1.2 + (i % 5) * 0.35); arr[k] += Math.sin(t * 1.3 + i) * dt * 0.6; }
    else { arr[k + 1] -= dt * (1.6 + (i % 4) * 0.4); arr[k] += Math.sin(t * 0.7 + i) * dt * 0.5; arr[k + 2] += dt * 0.4; }
    if (arr[k + 1] < 0 || arr[k + 1] > 30) {
      arr[k] = cx + (Math.random() - 0.5) * 70; arr[k + 2] = cz + (Math.random() - 0.5) * 70;
      arr[k + 1] = ember ? 0.2 : 28 + Math.random() * 2;
    }
    if (Math.abs(arr[k] - cx) > 40) arr[k] = cx + (Math.random() - 0.5) * 70;
    if (Math.abs(arr[k + 2] - cz) > 40) arr[k + 2] = cz + (Math.random() - 0.5) * 70;
  }
  weather.geo.attributes.position.needsUpdate = true;
}
function applyBiome(name, lSeed = hub.landmarkSeed) {
  const b = BIOMES[name] ? name : 'hub';
  const seedNorm = (lSeed >>> 0);
  if (b === currentBiome && applyBiome.done && seedNorm === currentLandmarkSeed) return;
  const biomeChanged = b !== currentBiome || !applyBiome.done;
  currentBiome = b; applyBiome.done = true;
  if (!biomeChanged && seedNorm !== currentLandmarkSeed) {
    buildBiomeLandmarks(b, seedNorm);
    return;
  }
  const d = BIOMES[b];
  const u = skyDome.material.uniforms;
  u.topColor.value.setHex(d.top); u.midColor.value.setHex(d.mid); u.horizonColor.value.setHex(d.horizon);
  if (u.starAmt) u.starAmt.value = (b === 'endless' || b === 'tundra' || b === 'boss_rush' || b === 'graveyard' || b === 'storm') ? 0.9 : (b === 'hell' ? 0.45 : 0.0);
  if (u.auroraAmt) u.auroraAmt.value = (b === 'tundra' ? 1.0 : b === 'endless' ? 0.65 : 0.0);
  if (audio && audio.setBiomeBgm) audio.setBiomeBgm(b);
  if (scene.fog) { scene.fog.color.setHex(d.fog); scene.fog.near = b === 'graveyard' ? 26 : 95; scene.fog.far = b === 'graveyard' ? 78 : 250; }
  scene.background = new THREE.Color(d.fog);
  hemiLight.color.setHex(d.hemiSky); hemiLight.groundColor.setHex(d.hemiGround); hemiLight.intensity = d.hemiInt;
  sun.color.setHex(d.sun); sun.intensity = d.sunInt;
  cloudMat.color.setHex(d.clouds);
  if (seaMesh) {
    seaMesh.material.color.setHex(d.sea);
    seaMesh.material.emissive.setHex(d.seaEmissive);
    seaMesh.material.emissiveIntensity = d.seaEmissiveInt;
  }
  if (seaFloorMesh) seaFloorMesh.material.color.setHex(d.floor);
  setWeather(d.weather);
  buildFlowers(b);
  buildBiomeLandmarks(b, seedNorm);
  buildSolidPillars(solidPillars, b);
  markTilesDirty();
  if (!hubActive() && typeof updateTopHud === 'function') updateTopHud();
}

// ---------- 主城 3D 互動點：鐵匠 / 商店 / 戰術台 ----------
const hubGroup = new THREE.Group();
scene.add(hubGroup);
const hubStations = [];
function hubBox(parent, w, h, d, color, x, y, z, emissive = 0) {
  const mat = emissive ? new THREE.MeshLambertMaterial({ color, emissive, emissiveIntensity: 0.7 }) : sharedLambert(color);
  const m = new THREE.Mesh(boxGeo, mat);
  m.scale.set(w, h, d); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
}
function hubNpcBody(g, cloth, skin, hair) {
  hubBox(g, 0.36, 0.75, 0.36, 0x34495e, -0.2, 0.38, 0);
  hubBox(g, 0.36, 0.75, 0.36, 0x34495e, 0.2, 0.38, 0);
  hubBox(g, 0.8, 0.85, 0.45, cloth, 0, 1.18, 0);
  hubBox(g, 0.24, 0.75, 0.26, cloth, -0.53, 1.16, 0);
  hubBox(g, 0.24, 0.75, 0.26, cloth, 0.53, 1.16, 0);
  hubBox(g, 0.62, 0.62, 0.62, skin, 0, 1.92, 0);
  hubBox(g, 0.66, 0.2, 0.66, hair, 0, 2.28, 0);
  hubBox(g, 0.09, 0.09, 0.04, 0x1a1a1a, -0.14, 1.95, 0.32);
  hubBox(g, 0.09, 0.09, 0.04, 0x1a1a1a, 0.14, 1.95, 0.32);
}
function buildHubStations() {
  if (hubStations.length) return;
  const mk = (id, x, z, label, color) => {
    const g = new THREE.Group();
    g.position.set(x, FLOOR_Y, z);
    g.rotation.y = Math.atan2(-x, -z); // 面向中央核心
    const lab = makeCapsuleLabel(label, color);
    lab.position.y = 3.25; lab.scale.set(2.45, 0.74, 1); lab.userData.baseScale = { x: 2.45, y: 0.74 };
    g.add(lab);
    hubGroup.add(g);
    hubStations.push({ id, x, z, group: g, label: lab });
    return g;
  };
  // 🔨 鐵匠：工匠 + 鐵砧 + 火爐
  const bs = mk('blacksmith', -4.2, 0, '🔨 鐵匠鋪 [E]', '#fdba74');
  const smith = new THREE.Group(); smith.position.set(-0.2, 0, -0.7); bs.add(smith);
  hubNpcBody(smith, 0x6b3e26, 0xe0ac82, 0x3b2416);
  hubBox(smith, 0.72, 0.55, 0.1, 0x3f3f46, 0, 1.05, 0.26); // 圍裙
  hubBox(smith, 0.12, 0.7, 0.12, 0x8a5a34, 0.62, 1.35, 0.25).rotation.x = -0.5; // 鐵鎚柄
  hubBox(smith, 0.42, 0.22, 0.22, 0x9ca3af, 0.62, 1.72, 0.42);
  hubBox(bs, 0.5, 0.45, 0.5, 0x4b5563, 0.1, 0.22, 0.55);
  hubBox(bs, 1.15, 0.28, 0.5, 0x6b7280, 0.1, 0.58, 0.55); // 鐵砧
  hubBox(bs, 1.0, 1.3, 0.9, 0x57534e, -0.9, 0.65, -1.35); // 火爐
  hubBox(bs, 0.6, 0.4, 0.06, 0xff7a1a, -0.9, 0.55, -0.88, 0xff5722);
  // 🛒 商店：商人 + 小貨攤
  const sh = mk('shop', 4.2, 0, '🛒 商店 [E]', '#86efac');
  const merch = new THREE.Group(); merch.position.set(0.1, 0, -0.75); sh.add(merch);
  hubNpcBody(merch, 0x15803d, 0xf1c9a5, 0x7c2d12);
  hubBox(merch, 0.8, 0.12, 0.8, 0xca8a04, 0, 2.4, 0); // 帽子
  hubBox(sh, 1.9, 0.12, 0.8, 0xb45309, 0, 0.95, 0.35); // 攤位桌面
  hubBox(sh, 0.14, 0.9, 0.14, 0x78350f, -0.85, 0.45, 0.35);
  hubBox(sh, 0.14, 0.9, 0.14, 0x78350f, 0.85, 0.45, 0.35);
  hubBox(sh, 0.36, 0.36, 0.36, 0xfacc15, -0.5, 1.2, 0.35, 0xa16207);
  hubBox(sh, 0.32, 0.32, 0.32, 0xc084fc, 0.05, 1.18, 0.35, 0x6b21a8);
  hubBox(sh, 0.3, 0.42, 0.3, 0x38bdf8, 0.55, 1.22, 0.35, 0x0369a1);
  for (const sx of [-1.0, 1.0]) hubBox(sh, 0.12, 2.4, 0.12, 0x78350f, sx, 1.2, -0.05);
  for (let i = 0; i < 6; i++) hubBox(sh, 0.38, 0.08, 1.1, i % 2 ? 0xfef3c7 : 0xdc2626, -0.95 + i * 0.38, 2.42, 0.2); // 條紋棚頂
  // 📘 戰術台：戰術桌 + 配裝石碑
  const tc = mk('tactics', 0, 4.2, '📘 戰術台 [E]', '#93c5fd');
  hubBox(tc, 2.0, 0.16, 1.3, 0x92400e, 0, 1.0, 0.1);
  for (const [lx, lz] of [[-0.85, -0.4], [0.85, -0.4], [-0.85, 0.6], [0.85, 0.6]]) hubBox(tc, 0.16, 1.0, 0.16, 0x78350f, lx, 0.5, lz);
  hubBox(tc, 1.5, 0.04, 0.95, 0xd6c39a, 0, 1.1, 0.1); // 地圖
  hubBox(tc, 0.18, 0.2, 0.18, 0x2563eb, -0.4, 1.2, 0.0);
  hubBox(tc, 0.18, 0.2, 0.18, 0xdc2626, 0.35, 1.2, 0.25);
  hubBox(tc, 0.9, 1.9, 0.25, 0x64748b, 1.45, 0.95, -0.55); // 石碑
  hubBox(tc, 0.6, 0.9, 0.04, 0x38bdf8, 1.45, 1.25, -0.41, 0x0c4a6e);
  // ⚖️ 玩家市場：純方塊拍賣商 + 金色天平 + 貨箱與藍金雨棚
  const mkSt = mk('market', 0, -4.2, '⚖️ 玩家市場 [E]', '#fde047');
  const broker = new THREE.Group(); broker.position.set(0, 0, -0.75); mkSt.add(broker);
  hubNpcBody(broker, 0x1d4ed8, 0xf3cfb3, 0x1e293b);
  hubBox(broker, 0.74, 0.14, 0.74, 0xfacc15, 0, 2.38, 0);
  hubBox(broker, 0.48, 0.26, 0.48, 0x1e3a8a, 0, 2.56, 0);
  hubBox(mkSt, 2.0, 0.14, 0.85, 0x92400e, 0, 0.96, 0.35);
  hubBox(mkSt, 0.16, 0.9, 0.16, 0x78350f, -0.88, 0.45, 0.35);
  hubBox(mkSt, 0.16, 0.9, 0.16, 0x78350f, 0.88, 0.45, 0.35);
  hubBox(mkSt, 0.08, 0.52, 0.08, 0xfacc15, 0, 1.28, 0.35, 0xca8a04);
  hubBox(mkSt, 0.68, 0.06, 0.06, 0xfde047, 0, 1.52, 0.35, 0xca8a04);
  hubBox(mkSt, 0.22, 0.06, 0.22, 0xfef08a, -0.32, 1.32, 0.35, 0xa16207);
  hubBox(mkSt, 0.22, 0.06, 0.22, 0xfef08a, 0.32, 1.32, 0.35, 0xa16207);
  hubBox(mkSt, 0.48, 0.48, 0.48, 0xb45309, -1.35, 0.24, 0.2);
  hubBox(mkSt, 0.3, 0.3, 0.3, 0x34d399, -1.35, 0.64, 0.2, 0x059669);
  hubBox(mkSt, 0.48, 0.48, 0.48, 0xb45309, 1.35, 0.24, 0.2);
  hubBox(mkSt, 0.3, 0.3, 0.3, 0xc084fc, 1.35, 0.64, 0.2, 0x7e22ce);
  for (const sx of [-1.05, 1.05]) hubBox(mkSt, 0.12, 2.4, 0.12, 0x78350f, sx, 1.2, -0.05);
  for (let i = 0; i < 6; i++) hubBox(mkSt, 0.4, 0.08, 1.15, i % 2 ? 0xfef08a : 0x2563eb, -1.0 + i * 0.4, 2.44, 0.2);
}
buildHubStations();
// 主城島外緣四角體素小燈柱（置於島嶼最外角且縮小比例，不擋角色與鏡頭）
(() => {
  const lg = new THREE.Group();
  for (const [lx, lz] of [[-6.55, -6.55], [6.55, -6.55], [-6.55, 6.55], [6.55, 6.55]]) {
    hubBox(lg, 0.38, 0.2, 0.38, 0x475569, lx, FLOOR_Y + 0.1, lz);
    hubBox(lg, 0.15, 1.55, 0.15, 0x64748b, lx, FLOOR_Y + 0.96, lz);
    hubBox(lg, 0.32, 0.09, 0.32, 0x334155, lx, FLOOR_Y + 1.76, lz);
    hubBox(lg, 0.22, 0.28, 0.22, 0xfef08a, lx, FLOOR_Y + 1.94, lz, 0xf59e0b);
    hubBox(lg, 0.36, 0.1, 0.36, 0x334155, lx, FLOOR_Y + 2.13, lz);
  }
  hubGroup.add(lg);
})();
hubStations.push({ id: 'core', x: 0, z: 0, group: null, label: null }); // 中央核心水晶：hub 狀態下按 E 選關

// ---------- 通關大寶箱 ----------
let victoryChest = null;
function showVictoryChest(on) {
  if (on && !victoryChest) {
    const g = new THREE.Group();
    hubBox(g, 1.6, 0.9, 1.1, 0xa16207, 0, 0.45, 0);
    const lid = hubBox(g, 1.7, 0.45, 1.2, 0xca8a04, 0, 1.1, -0.1);
    lid.rotation.x = -0.35;
    hubBox(g, 1.7, 0.14, 1.2, 0xfacc15, 0, 0.9, 0, 0xf59e0b);
    hubBox(g, 0.3, 0.36, 0.1, 0xfde047, 0, 0.82, 0.58, 0xf59e0b);
    const glow = new THREE.PointLight(0xfde047, 14, 14);
    glow.position.y = 1.6; g.add(glow);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.1, 16, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.28, depthWrite: false, blending: THREE.AdditiveBlending }));
    beam.position.y = 8; g.add(beam);
    g.position.set(3.0, FLOOR_Y, 3.0);
    scene.add(g);
    victoryChest = g;
    burst(3.0, FLOOR_Y + 1.4, 3.0, 0xfde047, 40, 7);
  } else if (!on && victoryChest) {
    scene.remove(victoryChest);
    disposeObject3D(victoryChest);
    victoryChest = null;
  }
}

let hubAnimT = 0;
function updateHubVisuals(dt, t) {
  const showNpc = hubActive();
  if (hubGroup.visible !== showNpc) hubGroup.visible = showNpc;
  if (coreSanctuary) {
    // 20261224i 主城中核心聖殿縮小，與舊版核心水晶在主城的縮小比例一致
    coreSanctuary.scale.setScalar(showNpc ? 0.5 : 1.0);
    coreSanctuary.visible = coreShown;
  }
  if (coreCrystal && coreRing) {
    const sc = showNpc ? 0.40 : 1.0;
    coreCrystal.scale.setScalar(sc);
    coreRing.scale.setScalar(sc);
    if (corePedestal) corePedestal.scale.setScalar(showNpc ? 0.58 : 1.0);
    const cy = CORE_POS.y + (showNpc ? 1.65 : 3.0);
    coreCrystal.position.y = cy + Math.sin((t || 0) * 2) * 0.08;
    coreRing.position.y = cy;
  }
  if (showNpc) {
    hubAnimT += dt;
    for (const s of hubStations) if (s.label) {
      s.label.position.y = 3.25 + Math.sin(hubAnimT * 2 + s.x) * 0.08;
      s.label.getWorldPosition(_lblPos);
      const d = camera.position.distanceTo(_lblPos);
      const bs = s.label.userData.baseScale || { x: 2.45, y: 0.74 };
      const ns = Math.max(0.3, Math.min(1, d / 7.5));
      s.label.scale.set(bs.x * ns, bs.y * ns, 1);
      const na = d < 2.6 ? Math.max(0, (d - 1.3) / 1.3) : 1;
      s.label.visible = na > 0.03;
      s.label.material.opacity = na;
    }
  }
  if (victoryChest) victoryChest.rotation.y += dt * 0.6;
  // 主城 / 出征倒數期間隱藏怪物島地標（怪物島尚未升起）
  const hideIslands = hubActive();
  for (const v of monsterCrystalViews.values()) if (v.root.visible === hideIslands) v.root.visible = !hideIslands;
}

// ---------- 面向主城互動點 ----------
let hubTarget = null;
function findHubTarget() {
  if (!me.id || !hubActive() || !hubGroup.visible) return null;
  const fwd = forwardFlat();
  let best = null, bestScore = Infinity;
  for (const s of hubStations) {
    const dx = s.x - me.pos.x, dz = s.z - me.pos.z;
    const dist = Math.hypot(dx, dz);
    const maxD = s.id === 'core' ? 4.6 : 3.8;
    if (dist > maxD) continue;
    const dot = dist < 0.9 ? 1 : (dx * fwd.x + dz * fwd.z) / dist;
    if (dot < 0.35) continue;
    const score = dist * (1.4 - dot);
    if (score < bestScore) { bestScore = score; best = s; }
  }
  return best;
}
const HUB_PROMPT = {
  blacksmith: '鐵匠鋪',
  shop: '商店',
  tactics: '戰術台',
  market: '玩家市場',
  core: '選關出征',
};
function showHubPrompt(s) {
  promptEl.innerHTML = '<div class="pRow"><span class="pItem"><kbd>E</kbd><b>' + HUB_PROMPT[s.id] + '</b></span></div>';
  promptEl.style.borderColor = '#facc15';
  promptEl.classList.remove('hidden');
}

// ---------- 階段同步 ----------
function applyPhase(m) {
  if (!m) return;
  const prevPhase = hub.phase;
  if (m.phase !== undefined) {
    hub.phase = m.phase || 'hub';
    if ((hub.phase === 'combat' || hub.phase === 'launching') && lobbyOpen) closeLobbyToGame();
    if (hub.phase === 'combat' && hasJoined && hudEl && hudEl.classList.contains('hidden') && !lobbyOpen) hudEl.classList.remove('hidden');
  }
  if (m.stage !== undefined) { hub.stage = m.stage; if (m.stage) expLastPlayedStage = m.stage; }
  if (m.launchStage !== undefined) hub.launchStage = m.launchStage;
  if (m.launchDifficulty !== undefined) hub.launchDifficulty = m.launchDifficulty;
  if (m.lastPlayedStage !== undefined && m.lastPlayedStage) expLastPlayedStage = m.lastPlayedStage;
  if (m.selectedStageId && STAGES[m.selectedStageId]) expSelectedStageId = m.selectedStageId;
  if (m.selectedStageId && m.selectedDifficulty) expSelectedDiffMap[m.selectedStageId] = validStageDifficulty(m.selectedStageId, m.selectedDifficulty);
  if (m.launchLeft !== undefined) { hub.launchLeft = m.launchLeft || 0; hub.launchSeen = performance.now(); }
  if (m.resultLeft !== undefined) { hub.resultLeft = m.resultLeft || 0; hub.resultSeen = performance.now(); }
  if (m.result !== undefined) hub.result = m.result;
  if (Array.isArray(m.retreatVotes)) hub.retreatVotes = m.retreatVotes;
  if (m.landmarkSeed !== undefined) hub.landmarkSeed = Number(m.landmarkSeed) || 0;
  if (Array.isArray(m.pillars)) syncSolidPillars(m.pillars);
  let biome = m.biome;
  if (biome === undefined) biome = hub.phase === 'hub' ? 'hub' : (hub.launchStage && STAGES[hub.launchStage] ? STAGES[hub.launchStage].biome : (hub.stage || 'hub'));
  hub.biome = biome || 'hub';
  applyBiome(hub.biome, hub.landmarkSeed);
  // 20261228q 生態 BGM 路由：主城／出征倒數播主城曲，進入戰鬥地圖依生態播放（applyBiome 可能因生態未變而提早返回，所以在這裡同步階段）
  if (audio && audio.setBgmPhase) audio.setBgmPhase(hub.phase);
  // 遺跡岩壁高度依 biome 決定：若牆壁資料比 biome 先套用，這裡補重建一次
  if (biomeChangedForWalls !== currentBiome) { biomeChangedForWalls = currentBiome; rebuildCanyonMeshes(); }
  if (prevPhase !== hub.phase) onPhaseChanged(prevPhase, hub.phase);
  updateTopHud();
  updateHubBanner();
  updateStageResult();
}
function onPhaseChanged(prev, next) {
  if (next !== 'hub') {
    if (playerProfileOpen) closePlayerProfile();
    if (marketOpen) closeMarketModal();
    
  }
  if (next === 'hub') {
    showVictoryChest(false);
    $('stageResult').classList.add('hidden');
    if (lobbyOpen && lobbyStation === 'stages') closeLobbyToGame();
  }
  if (next === 'combat') {
    showVictoryChest(false);
    $('stageResult').classList.add('hidden');
    if (lobbyOpen && lobbyStation !== 'account') closeLobbyToGame();
  }
  if (next !== 'combat') { if (stageIntro && stageIntro.isActive()) stageIntro.abort(); setBuildModeSafe(); }
}
function setBuildModeSafe() { if (buildMode) setBuildMode(false); }

function launchLeftNow() { return hub.launchLeft ? Math.max(0, hub.launchLeft - (performance.now() - hub.launchSeen) / 1000) : 0; }
function resultLeftNow() { return hub.resultLeft ? Math.max(0, hub.resultLeft - (performance.now() - hub.resultSeen) / 1000) : 0; }

let hubBannerSig = '';
function updateHubBanner() {
  const el = $('hubBanner');
  if (!el) return;
  let title = '', sub = '', cancel = false, info = false;
  let showLeave = false;
  if (hub.phase === 'launching') {
    const st = STAGES[hub.launchStage] || STAGES.endless;
    const sd = SEED_DEFS[hub.launchDifficulty] || SEED_DEFS.normal;
    const isHost = isClientMissionHost();
    const multi = !!(currentRoomInfo && Array.isArray(currentRoomInfo.members) && currentRoomInfo.members.length > 1);
    title = '即將前往 ' + st.icon + ' ' + st.name + '（' + (sd.diff || '普通') + '） — ' + Math.max(1, Math.ceil(launchLeftNow())) + ' 秒後出征！';
    sub = (hub.launchByName ? hub.launchByName + ' 選擇了此關卡與難度 · ' : '') + '倒數結束後怪物島升起並自動鋪好預設路徑，按 [B] 蓋塔、準備 3 秒後自動開戰';
    cancel = isHost;
    showLeave = multi && !isHost;
  } else if (hub.phase === 'combat' && hub.retreatVotes.length) {
    title = '🏠 返回主城投票：' + hub.retreatVotes.length + ' 人同意';
    sub = '全隊都在 Esc 選單按下「返回主城安全島」才會撤退（再按一次可取消）';
    info = true;
  } else if (hub.phase === 'hub' && me.id) {
    title = '';
    sub = '走向 🔨 鐵匠鋪、🛒 商店、📘 戰術台、⚖️ 玩家市場 或中央 💎 核心，面向它按 [E] 互動';
    info = true;
  }
  const sig = title + '|' + sub;
  if (sig === hubBannerSig) return;
  hubBannerSig = sig;
  if (!title) { el.classList.add('hidden'); return; }
  $('hubBannerTitle').textContent = title;
  $('hubBannerSub').textContent = sub;
  $('hubBannerCancel').classList.toggle('hidden', !cancel);
  if ($('hubBannerLeave')) $('hubBannerLeave').classList.toggle('hidden', !showLeave);
  el.classList.toggle('info', info);
  el.classList.remove('hidden');
}
$('hubBannerCancel').addEventListener('click', () => send({ type: 'cancel_launch' }));
if ($('hubBannerLeave')) $('hubBannerLeave').addEventListener('click', () => send({ type: 'leave_to_hub' }));

function gearLine(g) {
  if (!g) return '';
  const r = GEAR_RARITIES[g.rarity] || GEAR_RARITIES.uncommon;
  const tpl = GEAR_TEMPLATES[g.templateId] || {};
  return '<span class="srGear" style="color:' + r.color + '">' + (tpl.icon || '⚙') + ' ' + esc(g.name || (GEAR_TEMPLATES[g.templateId] && GEAR_TEMPLATES[g.templateId].name) || g.templateId) + '</span>';
}
let srSig = '';
function updateStageResult() {
  const el = $('stageResult');
  if (!el) return;
  const show = (hub.phase === 'victory' || hub.phase === 'gameover') && !!hub.result;
  if (!show) { if (!el.classList.contains('hidden')) el.classList.add('hidden'); srSig = ''; return; }
  const res = hub.result;
  const left = Math.ceil(resultLeftNow());
  const sig = hub.phase + '|' + left + '|' + (res.rewards ? res.rewards.length : 0) + '|' + (res.towerMvp ? res.towerMvp.length : -1);
  if (sig !== srSig) {
    srSig = sig;
    const card = el.querySelector('.stageResultCard');
    if (res.kind === 'victory') {
      card.classList.remove('defeat');
      $('srTitle').textContent = '🏆 關卡通關！' + (res.icon || '') + ' ' + (res.stageName || '');
      const mine = (res.rewards || []).find((r) => r.id === me.id) || (res.rewards || [])[0];
      let body = '<div class="srReward"><span>🎁 通關寶箱：</span>' + (mine && mine.gear ? gearLine(mine.gear) : '—') + (mine && mine.autoDismantled ? '<small>（倉庫已滿，自動分解 +' + mine.autoDismantled + '💎）</small>' : '') + '</div>';
      body += '<div class="srReward"><span>通關獎勵</span><span class="srDia">💎 +' + (res.diamonds || 0) + '</span></div>';
      if (Array.isArray(res.rewards) && res.rewards.length) {
        body += '<div class="srPlayers">' + res.rewards.map((rw) => '<div class="dmgRow' + (rw.id === me.id ? ' me' : '') + '"><span>' + esc(rw.name || '玩家') + formatPinnedMedalsHtml(rw.pinnedMedals) + '</span><b>💎 +' + (rw.diamonds || 0) + '</b></div>').join('') + '</div>';
      }
      if (res.nextStage && STAGES[res.nextStage]) body += '<div class="srUnlock">🔓 已解鎖下一關：' + STAGES[res.nextStage].icon + ' ' + STAGES[res.nextStage].name + '</div>';
      else if (res.stage === 'hell') body += '<div class="srUnlock">👑 恭喜通關全部主題關卡！可以挑戰 🌌 無盡模式</div>';
      body += towerMvpHtml(res.towerMvp, res.towerDamageTotal);
      body += '<p class="small">種族魔核、核心素材與鑽石已永久存入帳號，回主城後可到鐵匠鋪開獎與升星。</p>';
      $('srBody').innerHTML = body;
    } else {
      card.classList.add('defeat');
      $('srTitle').textContent = '💥 核心被摧毀了！';
      $('srBody').innerHTML = '<p>' + (res.icon || '') + ' ' + esc(res.stageName || '') + (res.wave ? ' · 撐到第 ' + res.wave + ' 波' : '') + '</p><p class="small">本局撿到的防禦塔裝備與鑽石都已保存，回主城整備後再挑戰！</p>';
      $('srBody').innerHTML += towerMvpHtml(res.towerMvp, res.towerDamageTotal);
    }
  }
  $('srAuto').textContent = left > 0 ? left + ' 秒後自動返回主城安全島' : '正在返回主城安全島…';
  if (el.classList.contains('hidden')) {
    if (document.pointerLockElement) { suppressUnlockMenu = true; document.exitPointerLock(); }
    const mine = res.kind === 'victory' ? ((res.rewards || []).find((r) => r.id === me.id) || (res.rewards || [])[0]) : null;
    if (mine && mine.gear && (mine.gear.rarity === 'epic' || mine.gear.rarity === 'legendary' || mine.gear.rarity === 'mythic')) {
      openLootSpotlight([mine.gear], () => el.classList.remove('hidden'));
    } else {
      el.classList.remove('hidden');
    }
  }
}
$('srReturnBtn').addEventListener('click', () => send({ type: 'return_hub' }));

// ---------- 大廳面板改為主城 NPC 介面 ----------
let lobbyStation = 'account';
const STATION_TABS = {
  blacksmith: ['gear'],
  shop: ['shop', 'skins'],
  tactics: ['loadout', 'tech', 'tower_tech'],
  core: ['stages'],
  account: ['home', 'class'],
};
const STATION_TITLE = { blacksmith: '🔨 鐵匠鋪', shop: '🛒 主城商店', tactics: '📘 戰術與科技', core: '💎 關卡出征', account: '👤 帳號資訊' };
function openStation(station) {
  if (!me.id) return;
  if (station === 'blacksmith') {
    plantCoreUI.open('starup');
    return;
  }
  if (station === 'market') {
    openMarketModal('browse');
    return;
  }
  lobbyStation = station;
  openLobby({ fromGame: true, tab: (STATION_TABS[station] && STATION_TABS[station][0]) || 'home' });
}
function applyStationTabs() {
  if (lobbyTab === 'loadout' || lobbyTab === 'tech' || lobbyTab === 'tower_tech') lobbyStation = 'tactics';
  const tabs = STATION_TABS[lobbyStation] || STATION_TABS.account;
  for (const b of lobbyEl.querySelectorAll('.lobbyTab')) b.classList.toggle('hidden', !tabs.includes(b.dataset.tab));
  const h1 = lobbyEl.querySelector('.lobbyTitle h1');
  if (h1) h1.textContent = STATION_TITLE[lobbyStation] || '主城';
  $('lobbyEnterBtn').classList.add('hidden');
  $('lobbySwitchBtn').classList.toggle('hidden', lobbyStation !== 'account');
  $('lobbyCloseBtn').classList.remove('hidden');
  if (typeof updateLobbyHeaderForTab === 'function') updateLobbyHeaderForTab();
}
$('lobbyCloseBtn').addEventListener('click', () => closeLobbyToGame());

// ---------- 鐵匠：重鑄按鈕 ----------
function addReforgeButtons() {
  const bagEl = $('gearBagGrid');
  if (!bagEl) return;
  const bag = normalizeTowerGearBag(meta.towerGearBag);
  for (const btn of bagEl.querySelectorAll('button[data-gact="dismantle"]')) {
    const g = bag.find((x) => x.id === btn.dataset.gid);
    if (!g) continue;
    if (btn.parentNode.querySelector('button[data-greforge]')) continue; // 避免重複加入重鑄按鈕
    const cost = smithCost(gearReforgeCost(g), meta.techTree);
    const rfDisc = computeTechBonuses(meta.techTree).smithDiscount;
    const rb = document.createElement('button');
    rb.type = 'button'; rb.className = 'gearBtnRf'; rb.dataset.greforge = g.id;
    rb.textContent = '🎲 重鑄 💎' + cost + (rfDisc > 0 ? ' (-' + Math.round(rfDisc * 100) + '%)' : '');
    rb.title = '花費鑽石重洗裝備類型（保留品質與強化等級）';
    if ((meta.diamonds || 0) < cost || lobbyBusy || g.locked) rb.disabled = true;
    if (g.locked) { rb.textContent = '🔒 已鎖定'; rb.title = '解除鎖定後才能重鑄'; }
    btn.parentNode.insertBefore(rb, btn);
  }
}

// ---------- 🎰 十連抽 2×5 結算彈窗 ----------
let chestTenLast = null;
const GEAR_STAT_LABELS = { dmgPct: '傷害', ratePct: '攻速', rangePct: '射程', critChance: '暴擊率', critDmg: '暴擊傷害', execBonus: '處決傷害', splashPct: '範圍', slowPct: '減速', splitChance: '分裂機率', splashBonus: '爆炸範圍', freezeChance: '凍結機率', soldierHpPct: '士兵生命', thornsPct: '反傷', chainChance: '連鎖機率', killGold: '擊殺金幣', otherDmgPct: '友塔傷害', otherRatePct: '友塔攻速' };
function gearMainStatsText(gear) {
  const tpl = GEAR_TEMPLATES[gear.templateId] || {};
  const mult = (GEAR_RARITIES[gear.rarity] || GEAR_RARITIES.uncommon).mult || 1;
  const out = [];
  for (const [k, label] of Object.entries(GEAR_STAT_LABELS)) {
    const v = Number(tpl[k]);
    if (v > 0) out.push(label + ' +' + Math.round(v * mult * 100) + '%');
    if (out.length >= 2) break;
  }
  return out.join('・') || '專屬玩法特效';
}
function openChestTenModal(res) {
  const modal = $('chestTenModal');
  if (!modal || !res || !Array.isArray(res.items)) return;
  chestTenLast = res;
  const chest = CHEST_DEFS[res.chestId] || {};
  const pity = GEAR_RARITIES[res.pityRarity] || GEAR_RARITIES.epic;
  $('chestTenTitle').textContent = (chest.icon || '🎁') + ' ' + (res.chestName || '寶箱') + ' · 十連抽結果';
  const best = res.items.reduce((a, it) => Math.max(a, (GEAR_RARITIES[it.gear.rarity] || {}).rank || 1), 1);
  $('chestTenSub').innerHTML = '花費 💎 ' + Number(res.cost || 0).toLocaleString('en-US') + '（9 折）・'
    + (res.pityForced ? '🛡️ 本次觸發保底：' : '✨ 保底達成：') + '<span style="color:' + pity.color + '">' + pity.name + '</span>以上 ×' + res.items.filter((it) => ((GEAR_RARITIES[it.gear.rarity] || {}).rank || 1) >= pity.rank).length
    + (best >= 5 ? ' ・ <b class="ctMythicTxt">神話降臨！</b>' : best >= 4 ? ' ・ <b class="ctLegendTxt">傳說降臨！</b>' : '');
  let refund = 0;
  $('chestTenGrid').innerHTML = res.items.map((it, i) => {
    const g = it.gear || {};
    const r = GEAR_RARITIES[g.rarity] || GEAR_RARITIES.uncommon;
    const tpl = GEAR_TEMPLATES[g.templateId] || {};
    const tdef = tpl.towerType && TOWER_DEFS[tpl.towerType] ? TOWER_DEFS[tpl.towerType] : null;
    refund += it.autoDismantled || 0;
    const badge = it.mark === 'pity' ? '<span class="ctBadge pity">🛡️ 保底</span>' : (it.mark === 'highlight' && r.rank >= pity.rank ? '<span class="ctBadge hl">✨ 亮點</span>' : '');
    return '<div class="ctCard ' + esc(g.rarity || 'uncommon') + (it.mark ? ' marked' : '') + '" style="--rc:' + r.color + ';animation-delay:' + (i * 70) + 'ms">'
      + badge
      + '<div class="ctTag">' + esc(r.name) + '</div>'
      + '<div class="ctIco">' + esc(tpl.icon || '⚙️') + '</div>'
      + '<div class="ctName">' + esc(tpl.name || g.name || '防禦塔裝備') + '</div>'
      + '<div class="ctTower">' + (tdef ? esc(tdef.name) + '專屬' : '通用裝備') + '</div>'
      + '<div class="ctStat">' + esc(gearMainStatsText(g)) + '</div>'
      + (it.autoDismantled ? '<div class="ctDis">倉庫已滿・分解 +' + it.autoDismantled + '💎</div>' : '<div class="ctDis ok">已入裝備庫</div>')
      + '</div>';
  }).join('');
  $('chestTenFoot').textContent = refund ? '倉庫已滿，部分裝備自動分解共返還 +' + refund + '💎' : '10 件裝備已全部收入防禦塔裝備庫';
  const again = $('chestTenAgainBtn');
  const ten = chestTenCost(res.chestId);
  const dia = meta.diamonds || 0;
  again.textContent = '🎰 再抽十連 💎' + ten.toLocaleString('en-US') + '（9折）';
  again.disabled = dia < ten;
  again.title = dia < ten ? '鑽石不足（十連抽需要 ' + ten + '💎）' : '';
  modal.classList.remove('hidden');
  try { audio.playSfx(best >= 4 ? 'gachaWin' : 'socketCore', { rarity: best >= 5 ? 'mythic' : best >= 4 ? 'legendary' : 'epic', level: 3 }); } catch {}
}
function closeChestTenModal() { const m = $('chestTenModal'); if (m) m.classList.add('hidden'); if (lobbyOpen) renderLobby(); }
// ---------- 商店 ----------
let lastChestResult = null;
// ==================== 🛒 主城商店 v2：分區內容、篩選、禮包／訂閱預告、武器造型 ====================
function updateShopHeader() {
  const isShop = lobbyStation === 'shop' && lobbyOpen;
  lobbyEl.classList.toggle('shopStation', isShop);
  const g = $('lobbyGoldText');
  if (g) g.textContent = Math.floor(Number(me.gold) || 0).toLocaleString('en-US');
}
function shopFilterBtn(sec, key, val, label, cur) {
  return '<button type="button" class="shopFBtn' + (cur === val ? ' active' : '') + '" data-shopfilter="' + sec + ':' + key + '" data-fval="' + val + '">' + label + '</button>';
}
function shopOwnFilterHtml(sec, cur) {
  return '<span class="shopFGroup"><span class="shopFLbl">持有</span>' + shopFilterBtn(sec, 'own', 'all', '全部', cur) + shopFilterBtn(sec, 'own', 'owned', '已擁有', cur) + shopFilterBtn(sec, 'own', 'unowned', '未擁有', cur) + '</span>';
}
function shopEmptyHtml(txt) { return '<div class="shopEmpty">' + txt + '</div>'; }

// ---------- 禮包／訂閱：可擴充設定（enabled 改 true 並填入商品即可開賣） ----------
const SHOP_BUNDLES_CONFIG = {
  enabled: false,
  currency: 'red_diamonds',
  banner: { title: '🎁 精選禮包', sub: '紅鑽尊榮專屬：把最受歡迎的立體造型、坐騎與武器造型組成超值組合，一次收藏！' },
  items: [
    { id: 'bundle_starter', currency: 'red_diamonds', name: '新手啟航禮包', tag: '入門推薦', theme: 'sky', price: null, contents: [{ icon: '🧍', text: '立體造型 ×1' }, { icon: '🧪', text: '開局補給 ×2' }, { icon: '💎', text: '鑽石 ×30' }] },
    { id: 'bundle_warrior', currency: 'red_diamonds', name: '勇者武器典藏', tag: '武器造型', theme: 'rose', price: null, contents: [{ icon: '⚔️', text: '翠玉龍牙劍' }, { icon: '🛡️', text: '薔薇聖盾' }, { icon: '🔧', text: '電漿脈衝扳手' }] },
    { id: 'bundle_legend', currency: 'red_diamonds', name: '傳說尊榮典藏', tag: '頂級典藏', theme: 'gold', price: null, contents: [{ icon: '🌌', text: '虛空星界龍坐騎' }, { icon: '🧍', text: '神話立體造型' }, { icon: '⚔️', text: '150💎 武器造型 ×1' }] },
  ],
};
const SHOP_SUBS_CONFIG = {
  enabled: false,
  currency: 'red_diamonds',
  banner: { title: '👑 訂閱方案', sub: '月卡／季卡開通與每日登入皆領取紅鑽，紅鑽為尊榮禮包與限定外觀專用' },
  plans: [
    { id: 'sub_month', currency: 'red_diamonds', name: '尊榮月卡', days: 30, theme: 'gold', daily: 10, instant: 60, perks: ['每日登入領取紅鑽 10', '開通立即獲得紅鑽 60', '專屬月卡頭像框', '郵件獎勵一鍵領取'] },
    { id: 'sub_season', currency: 'red_diamonds', name: '至尊季卡', days: 90, theme: 'violet', daily: 12, instant: 200, perks: ['每日登入領取紅鑽 12', '開通立即獲得紅鑽 200', '專屬季卡立體造型', '專屬稱號與聊天框'] },
  ],
};
function promoBuyBtn(enabled, label) {
  return enabled
    ? '<button type="button" class="promoBuy">' + label + '</button>'
    : '<button type="button" class="promoBuy soon" disabled title="尚未開放，不會扣除任何鑽石或費用">🔒 即將推出</button>';
}
function renderShopBundles() {
  const root = $('shopBundleRoot');
  if (!root) return;
  const cfg = SHOP_BUNDLES_CONFIG;
  root.innerHTML = '<div class="promoBanner bundle">'
    + '<div class="promoBannerText"><div class="promoKicker">PREMIUM BUNDLES</div><h2>' + cfg.banner.title + '</h2><p>' + cfg.banner.sub + '</p>'
    + '<div class="promoSoonPill">🚧 即將推出 · 敬請期待（目前不會開放購買）</div><div class="redDiaPill">' + icon('red_diamond', { cls: 'curIco' }) + '紅鑽尊榮專屬禮包</div></div>'
    + '<div class="promoBannerArt" aria-hidden="true"><span>🎁</span><span>⚔️</span><span>🐉</span></div></div>'
    + '<div class="promoGrid bundleGrid">' + cfg.items.map((b) => '<div class="promoCard theme-' + b.theme + '" data-bundle="' + b.id + '">'
      + '<div class="promoCardTop"><span class="promoTag">' + esc(b.tag) + '</span><span class="redDiaTag" title="此禮包以紅鑽購買">' + icon('red_diamond', { cls: 'curIco' }) + '紅鑽尊榮專屬</span></div>'
      + '<div class="promoCardIco">🎁</div><h3>' + esc(b.name) + '</h3>'
      + '<ul class="promoList">' + b.contents.map((c) => '<li><span>' + c.icon + '</span>' + esc(c.text) + '</li>').join('') + '</ul>'
      + '<div class="promoPrice redPrice">' + icon('red_diamond', { cls: 'curIco' }) + (b.price ? esc(String(b.price)) + ' 紅鑽' : '紅鑽價格待公布') + '</div>'
      + promoBuyBtn(cfg.enabled && b.price, '購買禮包') + '</div>').join('') + '</div>'
    + '<p class="promoNote">🎀 標示「可入禮包」的鑽石武器造型未來可直接編入禮包組合；禮包上架前不會扣除任何鑽石。</p>';
}
function renderShopSubs() {
  const root = $('shopSubsRoot');
  if (!root) return;
  const cfg = SHOP_SUBS_CONFIG;
  const days = (n) => Array.from({ length: n }, (_, i) => '<i class="subDay' + (i === 0 ? ' today' : '') + '">' + (i + 1) + '</i>').join('');
  root.innerHTML = '<div class="promoBanner subs">'
    + '<div class="promoBannerText"><div class="promoKicker">ROYAL SUBSCRIPTION</div><h2>' + cfg.banner.title + '</h2><p>' + cfg.banner.sub + '</p>'
    + '<div class="promoSoonPill">🚧 即將推出，敬請期待（不會扣款、不會自動續訂）</div><div class="redDiaPill">' + icon('red_diamond', { cls: 'curIco' }) + '訂閱獎勵全數為紅鑽</div></div>'
    + '<div class="promoBannerArt" aria-hidden="true"><span>👑</span><span class="bannerRedDia">' + icon('red_diamond') + '</span><span>📅</span></div></div>'
    + '<div class="promoGrid subsGrid">' + cfg.plans.map((p) => '<div class="promoCard subCard theme-' + p.theme + '" data-plan="' + p.id + '">'
      + '<div class="promoCardTop"><span class="promoTag">' + p.days + ' 天</span><span class="promoSoonTag">即將推出</span></div>'
      + '<h3>' + (p.theme === 'gold' ? '👑 ' : '💠 ') + esc(p.name) + '</h3>'
      + '<div class="subInstant">開通立即 <b class="redAmt">' + icon('red_diamond', { cls: 'curIco' }) + p.instant + ' 紅鑽</b></div>'
      + '<div class="subDailyTitle">每日領取 <b class="redAmt">' + icon('red_diamond', { cls: 'curIco' }) + p.daily + ' 紅鑽</b>（預覽）</div>'
      + '<div class="subDays" style="--cols:' + (p.days > 30 ? 15 : 10) + '">' + days(p.days > 30 ? 30 : p.days) + (p.days > 30 ? '<i class="subDay more">…</i>' : '') + '</div>'
      + '<ul class="promoList">' + p.perks.map((t) => '<li><span>✔</span>' + esc(t).replace(/紅鑽 (\d+)/, icon('red_diamond', { cls: 'curIco' }) + '$1') + '</li>').join('') + '</ul>'
      + '<div class="promoPrice">價格待公布</div>'
      + promoBuyBtn(cfg.enabled, '訂閱') + '</div>').join('') + '</div>'
    + '<p class="promoNote">' + icon('red_diamond', { cls: 'curIco' }) + ' 訂閱獎勵為紅鑽（尊榮禮包與限定外觀專用），與免費遊玩取得的藍鑽分開計算。🔒 訂閱方案尚未開放，任何按鈕都不會扣款。</p>';
}

// ---------- 武器造型（串接 shared/class-meta.js 的 12 款） ----------
function renderShopWeapons() {
  const grid = $('shopWeaponGrid'), bar = $('shopWeaponFilter');
  if (!grid || !bar) return;
  const f = shopFilters.weapons;
  bar.innerHTML = '<span class="shopFGroup"><span class="shopFLbl">職業</span>' + shopFilterBtn('weapons', 'cls', 'all', '全部', f.cls)
    + CLASS_IDS.map((c) => shopFilterBtn('weapons', 'cls', c, CLASS_DEFS[c].icon + ' ' + CLASS_DEFS[c].name, f.cls)).join('') + '</span>'
    + shopOwnFilterHtml('weapons', f.own);
  const dia = meta.diamonds || 0;
  let html = '', shown = 0;
  for (const c of CLASS_IDS) {
    if (f.cls !== 'all' && f.cls !== c) continue;
    const e = cpEntry(c);
    for (const s of CLASS_WEAPON_SKINS[c]) {
      const owned = e.weaponSkins.includes(s.id);
      if (f.own === 'owned' && !owned) continue;
      if (f.own === 'unowned' && owned) continue;
      shown++;
      const equipped = e.equippedWeaponSkin === s.id;
      const met = milestoneMet(s, e);
      let btn;
      if (equipped) btn = '<button type="button" class="swBtn eq" disabled>✔ 裝備中</button>';
      else if (owned) btn = '<button type="button" class="swBtn eqp" data-shopwact="equip" data-wcls="' + c + '" data-wsid="' + s.id + '">⚔️ 裝備</button>';
      else if (s.source === 'milestone') btn = '<button type="button" class="swBtn claim" data-shopwact="claim" data-wcls="' + c + '" data-wsid="' + s.id + '"' + (met ? '' : ' disabled') + '>🎁 ' + (met ? '免費領取' : '尚未達成') + '</button>';
      else btn = '<button type="button" class="swBtn buy" data-shopwact="buy" data-wcls="' + c + '" data-wsid="' + s.id + '"' + (dia >= s.price ? '' : ' disabled') + '>💎 購買 ' + s.price + '</button>';
      let how;
      if (s.source === 'default') how = '職業基礎武器造型';
      else if (s.source === 'milestone') how = '條件：' + esc(s.milestoneText || '') + '<br><small>目前出征 ' + e.uses + ' 次 · Lv.' + e.level + '</small>';
      else how = '💎 ' + s.price + ' 鑽石購買';
      html += '<div class="shopWeaponCard' + (equipped ? ' equipped' : '') + '" data-shopweapon="' + s.id + '" style="--sc:' + s.color + '">'
        + '<div class="swTop"><span class="swCls" style="--cc:' + CLASS_DEFS[c].color + '">' + CLASS_DEFS[c].icon + ' ' + CLASS_DEFS[c].name + '</span>'
        + (equipped ? '<span class="swState eq">裝備中</span>' : owned ? '<span class="swState own">已擁有</span>' : '<span class="swState">未擁有</span>') + '</div>'
        + '<div class="swPrev" data-shopwprev="' + s.id + '" data-shopwcls="' + c + '"></div>'
        + '<div class="swName" style="color:' + s.color + '">' + esc(s.name) + '</div>'
        + '<div class="swSrc">' + SRC_LABEL[s.source] + (s.bundleEligible ? ' <span class="swBundle">🎀 可入禮包</span>' : '') + '</div>'
        + '<div class="swHow">' + how + '</div>'
        + btn + '</div>';
    }
  }
  grid.innerHTML = shown ? html : shopEmptyHtml('沒有符合篩選條件的武器造型');
  // 3D 預覽縮圖（每個造型只渲染一次並快取）
  for (const box of grid.querySelectorAll('[data-shopwprev]')) {
    const key = box.dataset.shopwcls + ':' + box.dataset.shopwprev;
    let cv = shopWeaponThumbCache[key];
    if (!cv) { cv = skinPreviewCanvas(box.dataset.shopwcls, box.dataset.shopwprev, 240, 190); shopWeaponThumbCache[key] = cv; }
    box.appendChild(cv);
  }
}
const shopWeaponThumbCache = {};

// ---------- 篩選：立體造型／坐騎／補給 ----------
function applyShopListFilters() {
  const owned = meta.ownedSkins || ['default'];
  const sf = shopFilters.skins;
  const sg = $('skinGrid');
  if (sg) {
    let n = 0;
    for (const card of sg.querySelectorAll('.skinCard3d[data-tryskin]')) {
      const id = card.dataset.tryskin, s = SKINS[id] || {};
      const has = owned.includes(id);
      const okOwn = sf.own === 'all' || (sf.own === 'owned' ? has : !has);
      const okRar = sf.rarity === 'all' || (s.rarity || 'common') === sf.rarity;
      const show = okOwn && okRar;
      card.classList.toggle('shopFiltered', !show);
      if (show) n++;
    }
    let em = sg.querySelector('.shopEmpty');
    if (!n && !em) sg.insertAdjacentHTML('beforeend', shopEmptyHtml('沒有符合篩選條件的立體造型'));
    if (n && em) em.remove();
  }
  const sb = $('shopSkinFilter');
  if (sb) sb.innerHTML = '<span class="shopFGroup"><span class="shopFLbl">稀有度</span>' + shopFilterBtn('skins', 'rarity', 'all', '全部', sf.rarity)
    + Object.entries(SKIN_RARITY_META).map(([k, v]) => shopFilterBtn('skins', 'rarity', k, '<i style="color:' + v.color + '">●</i> ' + v.label, sf.rarity)).join('') + '</span>'
    + shopOwnFilterHtml('skins', sf.own);
  const ownedM = normalizeOwnedMounts(meta.ownedMounts);
  const mf = shopFilters.mounts;
  const mg = $('mountGrid');
  if (mg) {
    let n = 0;
    for (const card of mg.querySelectorAll('[data-trymount].mountCard')) {
      const has = ownedM.includes(card.dataset.trymount);
      const show = mf.own === 'all' || (mf.own === 'owned' ? has : !has);
      card.classList.toggle('shopFiltered', !show);
      if (show) n++;
    }
    let em = mg.querySelector('.shopEmpty');
    if (!n && !em) mg.insertAdjacentHTML('beforeend', shopEmptyHtml('沒有符合篩選條件的坐騎'));
    if (n && em) em.remove();
  }
  const mb = $('shopMountFilter');
  if (mb) mb.innerHTML = shopOwnFilterHtml('mounts', mf.own);
  const sup = normalizeSupplyBuffs(hub.supply);
  const uf = shopFilters.supply;
  const ug = $('supplyGrid');
  if (ug) {
    let n = 0;
    for (const card of ug.querySelectorAll('.supplyCard')) {
      const btn = card.querySelector('button[data-supply]');
      if (!btn) continue;
      const bought = (sup[btn.dataset.supply] || 0) > 0;
      const show = uf.own === 'all' || (uf.own === 'owned' ? bought : !bought);
      card.classList.toggle('shopFiltered', !show);
      if (show) n++;
    }
    let em = ug.querySelector('.shopEmpty');
    if (!n && !em) ug.insertAdjacentHTML('beforeend', shopEmptyHtml('沒有符合篩選條件的補給'));
    if (n && em) em.remove();
  }
  const ub = $('shopSupplyFilter');
  if (ub) ub.innerHTML = '<span class="shopFGroup"><span class="shopFLbl">預購</span>' + shopFilterBtn('supply', 'own', 'all', '全部', uf.own) + shopFilterBtn('supply', 'own', 'owned', '已預購', uf.own) + shopFilterBtn('supply', 'own', 'unowned', '未預購', uf.own) + '</span>';
}

function renderShopV2() {
  if (!$('shopPanel')) return;
  const sec = SHOP_SECTIONS[shopSubTab] || SHOP_SECTIONS.skins;
  const head = $('shopV2PaneHead');
  if (head) head.innerHTML = '<div class="shopV2PaneTitle"><span>' + sec.icon + '</span><b>' + sec.name + '</b></div><div class="shopV2PaneDesc">' + sec.desc + '</div>';
  renderShopBundles();
  renderShopSubs();
  renderShopWeapons();
  applyShopListFilters();
  // 導覽徽章
  const setB = (id, txt) => { const el = $(id); if (el) el.textContent = txt; };
  setB('shopNavBadgeSkins', (meta.ownedSkins || ['default']).length + '/' + SKIN_IDS.length);
  setB('shopNavBadgeMounts', normalizeOwnedMounts(meta.ownedMounts).length + '/' + Object.keys(MOUNTS).length);
  let wo = 0, wt = 0;
  for (const c of CLASS_IDS) { const e = cpEntry(c); wo += e.weaponSkins.length; wt += CLASS_WEAPON_SKINS[c].length; }
  setB('shopNavBadgeWeapons', wo + '/' + wt);
  const sup = normalizeSupplyBuffs(hub.supply);
  setB('shopNavBadgeSupply', ((sup.hammer || 0) + (sup.gold || 0)) ? '已預購' : '');
  updateShopHeader();
}
function renderShopPane() {
  const cg = $('chestGrid'), sg = $('supplyGrid');
  if (!cg || !sg) return;
  const dia = meta.diamonds || 0;
  cg.innerHTML = Object.values(CHEST_DEFS).map((c) => {
    const ten = chestTenCost(c.id);
    const pity = GEAR_RARITIES[chestTenPityRarity(c.id)] || GEAR_RARITIES.epic;
    return '<div class="chestCard ' + c.id + '"><div class="cIco">' + c.icon + '</div><b>' + esc(c.name) + '</b><small>' + esc(c.desc) + '</small>'
      + '<div class="chestBtns"><button type="button" data-chest="' + c.id + '"' + (dia < c.cost || lobbyBusy ? ' disabled' : '') + ' title="' + (dia < c.cost ? '鑽石不足（需要 ' + c.cost + '💎）' : '單抽') + '">單抽 💎 ' + c.cost + '</button>'
      + '<button type="button" class="chestTenBtn" data-chest10="' + c.id + '"' + (dia < ten || lobbyBusy ? ' disabled' : '') + ' title="' + (dia < ten ? '鑽石不足（十連抽需要 ' + ten + '💎）' : '十連抽打 9 折') + '">十連抽 💎' + ten.toLocaleString('en-US') + '<em>（9折）</em></button></div>'
      + '<div class="chestPity" style="--pc:' + pity.color + '">🎁 十連保底：至少 1 件<span style="color:' + pity.color + '">' + pity.name + '</span>以上</div>'
      + (dia < ten ? '<div class="chestLack">💎 鑽石不足' + (dia < c.cost ? '' : '（十連需 ' + ten + '）') + '</div>' : '')
      + '</div>';
  }).join('');
  const sb = normalizeSupplyBuffs(hub.supply);
  sg.innerHTML = Object.values(SUPPLY_DEFS).map((d) => {
    const n = sb[d.id] || 0;
    const full = n >= d.max;
    return '<div class="supplyCard"><div class="cIco">' + d.icon + '</div><b>' + esc(d.name) + '</b><small>' + esc(d.desc) + '</small>'
      + '<div class="supplyCount">已預購 ' + n + ' / ' + d.max + '</div>'
      + '<button type="button" data-supply="' + d.id + '"' + (full || dia < d.cost || lobbyBusy ? ' disabled' : '') + '>' + (full ? '已達上限' : '購買 💎 ' + d.cost) + '</button></div>';
  }).join('');
  const cr = $('chestResult');
  if (cr) {
    if (lastChestResult && lastChestResult.gear) {
      const g = lastChestResult.gear;
      const r = GEAR_RARITIES[g.rarity] || GEAR_RARITIES.uncommon;
      const tpl = GEAR_TEMPLATES[g.templateId] || {};
      const big = (r.rank || 1) >= 4;
      cr.innerHTML = '<div>' + esc(lastChestResult.chestName || '寶箱') + ' 開出了' + (big ? ' 🎉 大獎！' : '') + '</div><div class="crIco">' + (tpl.icon || '⚙') + '</div>'
        + '<div class="crName" style="color:' + r.color + '">' + esc(g.name || (GEAR_TEMPLATES[g.templateId] && GEAR_TEMPLATES[g.templateId].name) || g.templateId) + '</div><div class="small">' + r.name + ' · 已存入防禦塔裝備庫' + (lastChestResult.autoDismantled ? '（倉庫已滿，自動分解 +' + lastChestResult.autoDismantled + '💎）' : '') + '</div>';
      cr.style.borderColor = r.color;
      cr.classList.remove('hidden');
    } else cr.classList.add('hidden');
  }
}

// ---------- 關卡選擇：方塊浮島世界地圖 ----------
const STAGE_COLORS = { plains: '#4ade80', tundra: '#7dd3fc', hell: '#fb7185', sky_islands: '#38bdf8', boss_rush: '#f43f5e', canyon: '#f59e0b', ruins: '#a3b18a', storm: '#818cf8', graveyard: '#a78bfa', endless: '#c084fc' };
// 🗺️ 環形群島：主線與支線島高低錯落圍繞中央海域，Boss 連戰與無盡在右側最深海角
const STAGE_MAP_POS = { plains: [11, 70], canyon: [23, 25], tundra: [33, 82], ruins: [41, 18], hell: [55, 74], storm: [56, 25], graveyard: [71, 81], sky_islands: [73, 20], boss_rush: [89, 27], endless: [89, 73] };
// 島嶼尺寸與微浮動節奏略作變化（[縮放, 浮動秒數, 延遲秒數]）
const STAGE_MAP_FLOAT = { plains: [1.06, 4.6, 0], canyon: [0.94, 5.4, 1.1], tundra: [1.0, 4.9, 0.6], ruins: [1.02, 5.8, 1.8], hell: [1.05, 4.3, 2.3], storm: [0.96, 5.1, 0.3], graveyard: [0.93, 5.6, 1.5], sky_islands: [1.0, 4.7, 2.7], boss_rush: [1.04, 6.2, 0.9], endless: [1.04, 6.6, 2.1] };
// 主打掉落精簡標籤（完整說明仍在關卡詳情抽屜）
const DROP_SHORT_NAMES = { mg: '機槍', barracks: '英雄', spikes: '地刺', ice: '寒冰', aura: '光環', cannon: '加農砲', flamethrower: '噴火槍', sky_cannon: '天空砲', charm: '迷惑', sniper: '狙擊', tesla: '雷電', miner: '挖礦', summoner: '召喚' };
function featuredDropShort(id) {
  const st = STAGES[id];
  if (!st || !Array.isArray(st.featuredTowers) || !st.featuredTowers.length) return '';
  if (st.featuredAll) return id === 'endless' ? '全塔均衡＋高階' : '全塔均衡';
  return st.featuredTowers.map((tk) => DROP_SHORT_NAMES[tk] || tk).join('・');
}
// 等角方塊：cx, cy 為頂面中心
function isoCube(cx, cy, w, h, colTop, colL, colR) {
  const hw = w / 2, qh = w / 4;
  return '<polygon points="' + cx + ',' + (cy - qh) + ' ' + (cx + hw) + ',' + cy + ' ' + cx + ',' + (cy + qh) + ' ' + (cx - hw) + ',' + cy + '" fill="' + colTop + '"/>'
    + '<polygon points="' + (cx - hw) + ',' + cy + ' ' + cx + ',' + (cy + qh) + ' ' + cx + ',' + (cy + qh + h) + ' ' + (cx - hw) + ',' + (cy + h) + '" fill="' + colL + '"/>'
    + '<polygon points="' + (cx + hw) + ',' + cy + ' ' + cx + ',' + (cy + qh) + ' ' + cx + ',' + (cy + qh + h) + ' ' + (cx + hw) + ',' + (cy + h) + '" fill="' + colR + '"/>';
}
function isoTree(cx, cy, s, leaf, leafD) {
  return isoCube(cx, cy, s * 0.35, s * 0.9, '#a16207', '#854d0e', '#713f12')
    + isoCube(cx, cy - s * 0.55, s * 1.25, s * 0.55, leaf, leafD, leafD)
    + isoCube(cx, cy - s * 1.05, s * 0.8, s * 0.45, leaf, leafD, leafD);
}
function isoCrystal(cx, cy, s, c1, c2, c3) {
  return '<polygon points="' + cx + ',' + (cy - s * 1.6) + ' ' + (cx + s * 0.55) + ',' + (cy - s * 0.7) + ' ' + cx + ',' + cy + ' ' + (cx - s * 0.55) + ',' + (cy - s * 0.7) + '" fill="' + c1 + '"/>'
    + '<polygon points="' + cx + ',' + (cy - s * 1.6) + ' ' + cx + ',' + cy + ' ' + (cx - s * 0.55) + ',' + (cy - s * 0.7) + '" fill="' + c2 + '"/>'
    + '<polygon points="' + (cx + s * 0.1) + ',' + (cy - s * 1.25) + ' ' + (cx + s * 0.3) + ',' + (cy - s * 0.75) + ' ' + (cx + s * 0.12) + ',' + (cy - s * 0.55) + '" fill="' + c3 + '" opacity=".9"/>';
}
// 浮島本體：頂面 + 側壁 + 底部岩石尖端
function isoIslandBody(top, sideL, sideR, rock, rockR, edge) {
  return '<polygon points="100,134 62,116 40,100 58,118" fill="' + rock + '"/>'
    + '<polygon points="100,134 138,116 160,100 142,118" fill="' + rockR + '"/>'
    + '<polygon points="100,134 80,112 120,112" fill="' + rockR + '"/>'
    + '<polygon points="22,62 100,101 100,119 22,80" fill="' + sideL + '"/>'
    + '<polygon points="178,62 100,101 100,119 178,80" fill="' + sideR + '"/>'
    + '<polygon points="22,74 44,85 44,93 22,82" fill="' + rock + '" opacity=".55"/>'
    + '<polygon points="132,105 156,93 156,101 132,113" fill="' + rockR + '" opacity=".6"/>'
    + '<polygon points="100,23 178,62 100,101 22,62" fill="' + top + '"/>'
    + (edge ? '<polygon points="100,23 178,62 100,70 22,62" fill="' + edge + '" opacity=".45"/>' : '');
}
const STAGE_ISLAND_SVG = {
  plains: () => isoIslandBody('#4ade80', '#92603a', '#74482a', '#6b4423', '#523318', '#86efac')
    + '<polygon points="60,62 100,42 140,62 100,82" fill="#65d68a" opacity=".5"/>'
    + isoTree(66, 60, 22, '#22c55e', '#15803d') + isoTree(132, 66, 17, '#16a34a', '#166534')
    + isoCrystal(104, 66, 11, '#38bdf8', '#0284c7', '#e0f2fe')
    + '<circle cx="84" cy="72" r="2.2" fill="#fde047"/><circle cx="118" cy="50" r="2" fill="#f9a8d4"/>',
  tundra: () => isoIslandBody('#e0f2fe', '#7dd3fc', '#38bdf8', '#93c5fd', '#60a5fa', '#ffffff')
    + '<polygon points="100,30 160,60 100,66 40,60" fill="#ffffff" opacity=".55"/>'
    + isoCube(70, 58, 26, 12, '#f0f9ff', '#bae6fd', '#7dd3fc')
    + isoCrystal(122, 66, 15, '#a5f3fc', '#22d3ee', '#ffffff') + isoCrystal(104, 74, 10, '#cffafe', '#67e8f9', '#ffffff')
    + isoTree(56, 70, 15, '#e0f2fe', '#bae6fd')
    + '<polygon points="146,76 152,66 158,76" fill="#f8fafc"/>',
  hell: () => isoIslandBody('#57534e', '#44403c', '#292524', '#3f3a36', '#292524', '#78716c')
    + '<polygon points="52,62 70,58 78,66 96,62 92,68 72,70 66,64" fill="#fb923c"/>'
    + '<polygon points="58,63 70,60.5 75,65.5 71,66.5 67,64" fill="#fde047" opacity=".9"/>'
    + '<polygon points="110,78 124,70 140,74 130,80 118,82" fill="#f97316"/>'
    + '<polygon points="86,50 100,46 112,52 100,58" fill="#ef4444" opacity=".9"/>'
    + '<ellipse cx="104" cy="60" rx="17" ry="8" fill="#7f1d1d"/><ellipse cx="104" cy="59" rx="12" ry="5.5" fill="#f97316"/><ellipse cx="104" cy="58.5" rx="6" ry="2.6" fill="#fde047"/>'
    + isoCube(62, 56, 20, 18, '#78716c', '#57534e', '#44403c')
    + isoCube(62, 38, 12, 10, '#71717a', '#52525b', '#3f3f46')
    + '<polygon points="140,66 146,44 152,66" fill="#44403c"/><polygon points="146,44 149,52 143,52" fill="#fb7185"/>',
  sky_islands: () => '<ellipse cx="100" cy="124" rx="66" ry="10" fill="#fde68a" opacity=".35"/>'
    + '<g transform="translate(52,-12) scale(.46)">' + isoIslandBody('#bae6fd', '#94a3b8', '#64748b', '#64748b', '#475569', '#e0f2fe') + isoCrystal(100, 62, 14, '#fde047', '#f59e0b', '#fffbeb') + '</g>'
    + '<g transform="translate(-52,12) scale(.46)">' + isoIslandBody('#86efac', '#94a3b8', '#64748b', '#64748b', '#475569', '#d1fae5') + isoTree(100, 62, 24, '#22c55e', '#15803d') + '</g>'
    + '<g transform="translate(0,22) scale(.78)">' + isoIslandBody('#7dd3fc', '#94a3b8', '#64748b', '#64748b', '#475569', '#e0f2fe')
    + isoCube(76, 58, 24, 12, '#f8fafc', '#e2e8f0', '#cbd5e1') + isoTree(126, 64, 18, '#4ade80', '#16a34a') + '</g>'
    + '<g fill="#fffbeb" opacity=".95"><rect x="22" y="118" width="52" height="9" rx="4"/><rect x="34" y="112" width="18" height="8" rx="3"/><rect x="126" y="120" width="54" height="9" rx="4"/><rect x="146" y="114" width="18" height="8" rx="3"/></g>'
    + '<g fill="#fde68a" opacity=".9"><rect x="78" y="132" width="46" height="8" rx="4"/><rect x="92" y="127" width="16" height="6" rx="3"/></g>',
  canyon: () => isoIslandBody('#c2703e', '#8a4b2a', '#6b371d', '#5b2f19', '#452312', '#d98b55')
    + '<polygon points="100,33 168,67 100,71 32,67" fill="#d98b55" opacity=".6"/>'
    + '<polygon points="100,23 178,62 166,68 100,35 34,68 22,62" fill="#b45309" opacity=".0"/>'
    // S 形峽谷
    + '<path d="M150,58 L150,46 L104,36 L96,44 L96,74 L60,80 L54,70" fill="none" stroke="#5b2f19" stroke-width="11" stroke-linejoin="round" stroke-linecap="round"/>'
    + '<path d="M150,58 L150,46 L104,36 L96,44 L96,74 L60,80 L54,70" fill="none" stroke="#fcd9b0" stroke-width="6" stroke-linejoin="round" stroke-linecap="round"/>'
    + isoCube(124, 60, 18, 9, '#e8a06a', '#b45309', '#92400e')
    + isoCube(74, 56, 18, 9, '#e8a06a', '#b45309', '#92400e')
    + isoCube(128, 80, 14, 7, '#f0b27a', '#b45309', '#92400e')
    + '<polygon points="44,62 48,50 54,62" fill="#7c2d12"/><polygon points="150,78 155,66 160,78" fill="#7c2d12"/>',
  boss_rush: () => isoIslandBody('#4c1d2e', '#2a1020', '#1a0a14', '#1f0a16', '#120610', '#6b2138')
    + '<ellipse cx="100" cy="64" rx="34" ry="16" fill="none" stroke="#f43f5e" stroke-width="2.5" opacity=".9"/>'
    + '<ellipse cx="100" cy="64" rx="22" ry="10" fill="none" stroke="#fb7185" stroke-width="1.5" opacity=".8"/>'
    + '<polygon points="100,54 108,64 100,74 92,64" fill="#ef4444" opacity=".85"/>'
    // 惡魔角門
    + isoCube(74, 50, 14, 26, '#3f3f46', '#27272a', '#18181b') + isoCube(126, 50, 14, 26, '#3f3f46', '#27272a', '#18181b')
    + '<polygon points="70,26 126,22 126,31 70,35" fill="#52525b"/><polygon points="70,35 126,31 126,36 70,40" fill="#27272a"/>'
    + '<polygon points="66,30 56,12 72,24" fill="#e7e5e4"/><polygon points="130,27 140,9 124,21" fill="#e7e5e4"/>'
    + '<polygon points="86,36 110,34 110,56 98,62 86,57" fill="#1c0a12" opacity=".9"/>'
    + isoCrystal(50, 76, 8, '#fb7185', '#be123c', '#fecdd3') + isoCrystal(150, 74, 8, '#fb7185', '#be123c', '#fecdd3'),
  ruins: () => isoIslandBody('#9ca3af', '#6b7280', '#4b5563', '#4b5563', '#374151', '#bef264')
    + '<path d="M150,62 L150,40 L60,40 L60,62" fill="none" stroke="#e7e5e4" stroke-width="7" stroke-linejoin="round"/>'
    + '<path d="M150,62 L150,86 L60,86 L60,62" fill="none" stroke="#e7e5e4" stroke-width="7" stroke-linejoin="round"/>'
    + isoCube(100, 62, 26, 8, '#6b7280', '#4b5563', '#374151')
    + isoCube(84, 36, 9, 22, '#a8a29e', '#78716c', '#57534e') + isoCube(116, 84, 9, 22, '#a8a29e', '#78716c', '#57534e')
    + '<polygon points="150,36 156,44 150,52 144,44" fill="#22d3ee" opacity=".95"/><polygon points="150,74 156,82 150,90 144,82" fill="#f472b6" opacity=".95"/>',
  storm: () => isoIslandBody('#334155', '#1e293b', '#0f172a', '#1e293b', '#0b1120', '#818cf8')
    + '<path d="M30,60 L170,60" stroke="#38bdf8" stroke-width="6" opacity=".8"/>'
    + isoCube(72, 50, 10, 30, '#64748b', '#475569', '#334155') + isoCube(126, 54, 10, 30, '#64748b', '#475569', '#334155')
    + '<polygon points="72,8 80,22 74,22 80,34 64,18 71,18 66,8" fill="#fde047"/><polygon points="126,12 134,26 128,26 134,38 118,22 125,22 120,12" fill="#fde047"/>'
    + isoCrystal(100, 66, 10, '#67e8f9', '#0891b2', '#ecfeff'),
  graveyard: () => isoIslandBody('#3f3f46', '#27272a', '#18181b', '#1f1f23', '#141417', '#6d5a8f')
    + isoCube(64, 62, 14, 16, '#71717a', '#52525b', '#3f3f46') + isoCube(136, 66, 14, 16, '#71717a', '#52525b', '#3f3f46')
    + isoCube(100, 50, 12, 22, '#6b7280', '#4b5563', '#374151')
    + isoCube(118, 44, 6, 22, '#44403c', '#292524', '#1c1917') + '<polygon points="118,20 126,28 118,36 110,28" fill="#fde68a" opacity=".95"/>'
    + '<ellipse cx="100" cy="70" rx="60" ry="16" fill="#c4b5fd" opacity=".18"/>',
  endless: () => isoIslandBody('#312e81', '#1e1b4b', '#15123a', '#17143f', '#0f0d2e', '#4338ca')
    + '<ellipse cx="100" cy="62" rx="40" ry="19" fill="#0b0726"/>'
    + '<path d="M100,62 m-36,0 a36,17 0 1,0 72,0 a36,17 0 1,0 -72,0 M100,62 m-24,0 a24,11 0 1,1 48,0 a24,11 0 1,1 -48,0 M100,62 m-12,0 a12,6 0 1,0 24,0 a12,6 0 1,0 -24,0" fill="#7c3aed" opacity=".75" fill-rule="evenodd"/>'
    + '<path d="M64,62 a36,17 0 0,1 36,-17" fill="none" stroke="#22d3ee" stroke-width="3" stroke-linecap="round"/>'
    + '<path d="M136,62 a36,17 0 0,1 -36,17" fill="none" stroke="#c084fc" stroke-width="3" stroke-linecap="round"/>'
    + '<ellipse cx="100" cy="62" rx="7" ry="3.5" fill="#e0f2fe"/>'
    + '<g transform="translate(52,40) rotate(-12)">' + isoCube(0, 0, 14, 12, '#a5f3fc', '#22d3ee', '#0891b2') + '</g>'
    + '<g transform="translate(148,44) rotate(14)">' + isoCube(0, 0, 12, 10, '#ddd6fe', '#a78bfa', '#7c3aed') + '</g>'
    + '<g transform="translate(140,84) rotate(8)">' + isoCube(0, 0, 10, 8, '#a5f3fc', '#22d3ee', '#0891b2') + '</g>',
};
function stageIslandSvg(id) {
  return '<svg viewBox="0 0 200 150" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">' + (STAGE_ISLAND_SVG[id] || STAGE_ISLAND_SVG.plains)() + '</svg>';
}
const STAGE_GUIDE = {
  plains: { quick: '精良～稀有', tips: ['新手友善的均衡關卡：怪物血量與速度為基準，共 10 波。', '路線單純，適合熟悉鋪路、架塔與升級節奏。', '經濟穩定後優先把主力塔升到 Lv.3 解鎖分支覺醒。'], towers: ['機槍塔', '加農砲', '英雄塔', '寒冰塔'] },
  tundra: { quick: '稀有～史詩', tips: ['地形血量 ×1.65、移速 ×1.15，共 15 波，冰霜敵人更耐打。', '怪物跑得比較快，建議用寒冰塔或地刺減速爭取輸出時間。', '關底 Boss「極寒巨像」，記得保留金幣升級主力塔。'], towers: ['寒冰塔', '機槍塔', '地刺', '狙擊雷射塔'] },
  hell: { quick: '史詩～傳說', tips: ['超高血量重甲火焰與黑曜系敵人，地形血量 ×3.2、額外護甲 18%，共 20 波。', '第 10 波起開放第二面怪物島，需要同時防守兩個方向。', '關底 Boss「煉獄魔王」，建議準備範圍傷害與高階裝備。'], towers: ['加農砲', '噴火槍', '磁暴雷電塔', '狙擊雷射塔'] },
  sky_islands: { quick: '稀有～史詩', tips: ['飛行怪會無視迷宮直接飛向水晶，地面迷宮擋不住牠們。', '騎乘坐騎進行空戰傷害 +30%；天空砲對飛行怪 +35%，並擁有全圖射程。', '共 12 波，關底 Boss「蒼穹暴風領主」。'], towers: ['天空砲', '狙擊雷射塔', '磁暴雷電塔', '機槍塔'] },
  canyon: { quick: '稀有～史詩', tips: ['固定的 S 形峽谷迷宮，怪物會沿著天然彎道前進。', '在高地平台架塔可獲得射程 +25%，俯瞰轉折點最有效率。', '共 15 波，地形血量 ×1.85，關底 Boss「峽谷巨岩領主」。'], towers: ['加農砲', '狙擊雷射塔', '地刺', '噴火槍'] },
  boss_rush: { quick: '史詩～神話', tips: ['6 波帶詞條的 Boss 連戰（疾風、鋼鐵、再生、狂暴）。', '開局額外 +450G，每擊敗一隻 Boss 再 +25💎。', '需要高單體傷害與控制，建議保留金幣集中升級主力塔。'], towers: ['狙擊雷射塔', '加農砲', '磁暴雷電塔', '光環輔助塔'] },
  ruins: { quick: '稀有～史詩', tips: ['左右兩條對稱的古代路線，怪物會分流前進。', '花 60G 切換引流閘門（冷卻 8 秒）：封鎖左路 → 怪強制走右路，反之亦然，把怪導進你的主力火力網。', '共 14 波，地形血量 ×2.0，關底 Boss「遺跡石衛統領」。'], towers: ['狙擊雷射塔', '磁暴雷電塔', '加農砲'] },
  storm: { quick: '稀有～史詩', tips: ['場上有 3 座磁能避雷柱。', '偶數波觸發「雷暴超頻」：避雷柱周圍 4 格內的防禦塔攻速 +35%，同時混入高速電能突襲怪。', '共 15 波，關底 Boss「雷暴磁能巨靈」。'], towers: ['磁暴雷電塔', '光環輔助塔', '機槍塔'] },
  graveyard: { quick: '稀有～史詩', tips: ['夜晚濃霧讓視野變小，路上有 3 座驅魔提燈。', '走進提燈光圈的怪物受到的所有傷害 +25%，把防線佈在光圈要衝最有效。', '共 14 波，地形血量 ×2.45，關底 Boss「墓園亡靈主教」。'], towers: ['迷惑塔', '狙擊雷射塔', '地刺'] },
  endless: { quick: '品質隨波數提升', tips: ['無限波數，怪物會隨波數越來越強，挑戰最高波數紀錄。', '第 30 / 60 / 90 波會依序出現北、西、南方向的怪物島，需要多面防守。', '元素領主輪替登場，擊敗 Boss 可獲得鑽石。'], towers: ['光環輔助塔', '加農砲', '寒冰塔', '磁暴雷電塔'] },
};
let stageMapSelected = null;
let stageDrawerOpen = false;
function stageStateInfo(id, cleared) {
  const st = STAGES[id];
  const unlocked = stageUnlocked(id, cleared);
  const done = cleared.includes(id);
  const req = st.requires && STAGES[st.requires];
  if (!unlocked) return { key: 'locked', unlocked, pill: '🔒 通關' + (req ? req.short : '') + '解鎖', badge: '未解鎖' };
  if (done) return { key: 'done', unlocked, pill: '✓ 已通關', badge: '已通關' };
  if (id === 'endless') return { key: 'open', unlocked, pill: '♾️ 隨時可挑戰', badge: '可出征' };
  return { key: 'open', unlocked, pill: '可出征', badge: '可出征' };
}
function stageMapBackground() {
  const cloud = '<svg viewBox="0 0 120 48" xmlns="http://www.w3.org/2000/svg"><rect x="10" y="26" width="100" height="14" fill="#f8fafc" opacity=".9"/><rect x="26" y="14" width="30" height="14" fill="#ffffff"/><rect x="58" y="8" width="26" height="20" fill="#f1f5f9"/><rect x="4" y="32" width="112" height="8" fill="#dbeafe" opacity=".8"/></svg>';
  // 小礁岩（不可點擊）：深色岩塊＋浪花圈
  const reef = (x, y, s) => '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')"><ellipse cx="0" cy="6" rx="30" ry="11" fill="none" stroke="#e0f2fe" stroke-opacity=".35" stroke-width="1.5"/><ellipse cx="0" cy="4" rx="20" ry="7" fill="#0c4a6e" opacity=".55"/><polygon points="-16,4 -12,-8 -4,-12 2,-4 6,4" fill="#475569"/><polygon points="2,-4 6,-12 14,-9 18,4" fill="#64748b"/><polygon points="-12,-8 -4,-12 -2,-7 -10,-4" fill="#94a3b8"/></g>';
  // 迷你沙洲
  const sandbar = (x, y, s, r) => '<g transform="translate(' + x + ',' + y + ') scale(' + s + ') rotate(' + r + ')"><ellipse cx="0" cy="3" rx="34" ry="12" fill="none" stroke="#e0f2fe" stroke-opacity=".3" stroke-width="1.5"/><ellipse cx="0" cy="0" rx="28" ry="9" fill="#fde68a" opacity=".75"/><ellipse cx="-3" cy="-2" rx="18" ry="5" fill="#fef3c7" opacity=".8"/><polygon points="8,-3 11,-12 14,-3" fill="#4ade80"/><rect x="10.2" y="-4" width="1.6" height="3" fill="#854d0e"/></g>';
  let bg = '<svg class="smBg" viewBox="0 0 1000 560" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">'
    + '<defs><pattern id="smGrid" width="50" height="50" patternUnits="userSpaceOnUse"><path d="M50 0H0V50" fill="none" stroke="#bae6fd" stroke-opacity=".06" stroke-width="1"/></pattern>'
    + '<radialGradient id="smDeep" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#3b0764" stop-opacity=".78"/><stop offset="55%" stop-color="#2e1065" stop-opacity=".5"/><stop offset="100%" stop-color="#1e1b4b" stop-opacity="0"/></radialGradient>'
    + '<radialGradient id="smLagoon" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#22d3ee" stop-opacity=".16"/><stop offset="100%" stop-color="#22d3ee" stop-opacity="0"/></radialGradient></defs>'
    + '<rect width="1000" height="560" fill="url(#smGrid)"/>'
    + '<ellipse cx="470" cy="285" rx="230" ry="120" fill="url(#smLagoon)"/>'
    + '<ellipse cx="900" cy="285" rx="190" ry="290" fill="url(#smDeep)"/>'
    + '<g fill="none" stroke="#e0f2fe" stroke-opacity=".14" stroke-width="1.5"><ellipse cx="470" cy="285" rx="200" ry="100"/><ellipse cx="470" cy="285" rx="140" ry="68"/><ellipse cx="470" cy="285" rx="80" ry="38"/></g>'
    + '<g fill="none" stroke="#c4b5fd" stroke-opacity=".28" stroke-width="2" stroke-linecap="round" stroke-dasharray="10 9"><path d="M800 120 C850 150 880 110 940 140 S985 170 960 210"/><path d="M790 420 C840 390 880 440 940 410 S990 380 970 340"/><path d="M830 285 C870 270 910 300 960 282"/></g>'
    + '<g stroke="#e0f2fe" stroke-opacity=".22" stroke-width="2" stroke-linecap="round"><path d="M60 200q15-8 30 0t30 0"/><path d="M420 520q15-8 30 0t30 0"/><path d="M300 40q15-8 30 0t30 0"/><path d="M440 300q15-8 30 0t30 0"/><path d="M520 250q15-8 30 0t30 0"/></g>'
    + reef(455, 215, 0.9) + reef(520, 350, 0.75) + sandbar(395, 330, 0.9, -12) + reef(330, 250, 0.6) + sandbar(610, 300, 0.7, 10) + reef(690, 470, 0.55)
    + '</svg>';
  bg += ['c1', 'c2', 'c3', 'c4'].map((c) => '<div class="smCloud ' + c + '">' + cloud + '</div>').join('');
  const sparks = [[8, 52], [36, 10], [62, 90], [90, 62], [70, 8], [30, 90], [55, 50], [92, 20]];
  bg += sparks.map((p, i) => '<i class="smSpark" style="left:' + p[0] + '%;top:' + p[1] + '%;animation-delay:' + (i * 0.4).toFixed(1) + 's"></i>').join('');
  bg += '<svg class="smCompass" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"><circle cx="50" cy="50" r="40" fill="rgba(8,20,40,.35)" stroke="#fde68a" stroke-opacity=".6"/><circle cx="50" cy="50" r="32" fill="none" stroke="#fde68a" stroke-opacity=".35" stroke-dasharray="2 4"/>'
    + '<polygon points="50,8 56,50 50,44 44,50" fill="#f87171"/><polygon points="50,92 56,50 50,56 44,50" fill="#fef3c7"/><polygon points="92,50 50,56 56,50 50,44" fill="#fde68a"/><polygon points="8,50 50,56 44,50 50,44" fill="#fef3c7"/>'
    + '<text x="50" y="7" font-size="11" fill="#fef3c7" text-anchor="middle" font-weight="bold">N</text></svg>';
  bg += '<div class="smDeepLabel">深海角・高階挑戰</div>';
  return bg;
}
function buildStageMap(map) {
  const p = STAGE_MAP_POS;
  // 彎曲航道：二次／三次貝茲曲線
  const seg = (a, b, cx, cy) => 'M' + a[0] + ',' + a[1] + ' Q' + cx + ',' + cy + ' ' + b[0] + ',' + b[1];
  const main = [
    ['plains', seg(p.plains, p.tundra, 17, 84)],
    ['tundra', seg(p.tundra, p.hell, 44, 90)],
    ['hell', 'M' + p.hell[0] + ',' + p.hell[1] + ' C64,60 64,38 ' + p.sky_islands[0] + ',' + p.sky_islands[1]],
  ];
  const branch = [seg(p.sky_islands, p.boss_rush, 81, 20), seg(p.boss_rush, p.endless, 95, 50)];
  let h = stageMapBackground();
  h += '<svg class="smRoute" viewBox="0 0 100 100" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">'
    + branch.map((d) => '<path class="routeDeep" vector-effect="non-scaling-stroke" d="' + d + '"/>').join('')
    + main.map((m) => '<path class="routeBase" vector-effect="non-scaling-stroke" d="' + m[1] + '"/>').join('')
    + main.map((m) => '<path class="routeLit hidden" data-route="' + m[0] + '" vector-effect="non-scaling-stroke" d="' + m[1] + '"/>').join('')
    + '</svg>';
  // 舊版海圖已隱藏、改由限時任務板選關；第 6 批 STAGE_IDS 改為種族生態後，只畫海圖上有座標的舊關卡，避免 pos 為 undefined 讓 renderLobby 中斷
  h += STAGE_IDS.filter((id) => Array.isArray(p[id])).map((id) => {
    const pos = p[id];
    const fl = STAGE_MAP_FLOAT[id] || [1, 5, 0];
    const deep = id === 'boss_rush' || id === 'endless' ? ' deepSea' : '';
    return '<button type="button" class="islandNode' + deep + '" data-island="' + id + '" style="left:' + pos[0] + '%;top:' + pos[1] + '%;--sc:' + STAGE_COLORS[id] + ';--isz:' + fl[0] + ';--fd:' + fl[1] + 's;--fdelay:-' + fl[2] + 's">'
      + '<span class="islQuick"></span>'
      + '<span class="islArt"><span class="islBeacon"></span><span class="islRing"></span>' + stageIslandSvg(id) + '</span>'
      + '<span class="islTitle">' + esc(STAGES[id].name) + '</span>'
      + '<span class="islState"></span>'
      + '<span class="islDrop" title="主打掉落：' + esc(featuredDropText(id)) + '">🎯 ' + esc(featuredDropShort(id)) + '</span></button>';
  }).join('');
  h += '<aside class="stageDrawer" id="stageDrawer" aria-hidden="true"></aside>';
  map.innerHTML = h;
  map.dataset.built = '1';
}
function renderStageDrawer(cleared) {
  const dr = $('stageDrawer');
  if (!dr) return;
  const id = stageMapSelected;
  if (!id || !STAGES[id]) { dr.innerHTML = ''; return; }
  const st = STAGES[id];
  const g = STAGE_GUIDE[id] || { tips: [], towers: [], quick: '' };
  const s = stageStateInfo(id, cleared);
  const req = st.requires && STAGES[st.requires];
  const canGo = s.unlocked && !lobbyBusy && hub.phase === 'hub';
  const dropMain = String(st.dropText || '').split('（')[0];
  dr.style.setProperty('--sc', STAGE_COLORS[id]);
  dr.innerHTML = '<div class="sdHead"><div class="sdEmblem">' + stageIslandSvg(id) + '</div>'
    + '<div class="sdTitles"><h3>' + esc(st.name) + '</h3><span class="sdBadge ' + s.key + '">' + (s.key === 'locked' ? '🔒 ' : s.key === 'done' ? '✓ ' : '🟢 ') + s.badge + (s.key === 'locked' && req ? ' · 需通關' + esc(req.short) : '') + '</span></div>'
    + '<button type="button" class="sdClose" data-drawer-close title="收合介紹">✕</button></div>'
    + '<div class="sdBody">'
    + '<div class="sdSec"><h4>📜 玩法特色與攻略提示</h4><ul class="sdTips">' + g.tips.map((t) => '<li>' + esc(t) + '</li>').join('') + '</ul></div>'
    + '<div class="sdSec"><h4>🧭 關卡情報</h4><div class="sdInfo">'
    + '<div class="wide"><small>🎯 建議人數與裝備</small><span class="sdRecBadge">' + esc(st.recommend || '👤 建議 1 人 · 精良裝') + '</span></div>'
    + '<div><small>🌊 波數</small><b>' + (st.waves ? st.waves + ' 波通關' : '無限波數') + '</b></div>'
    + '<div><small>👹 關底 Boss</small><b>' + esc(st.bossName) + '</b></div>'
    + '<div><small>💪 地形血量／傷害</small><b>×' + (st.hpMult || 1).toFixed(2) + ' / ×' + (st.dmgMult || 1).toFixed(2) + '</b></div>'
    + '<div><small>🛡️ 額外護甲／菁英</small><b>' + Math.round((st.armorBonus || 0) * 100) + '% / ' + Math.round((st.eliteChance || 0) * 100) + '%</b></div>'
    + '<div class="wide"><small>🎁 掉落品質</small><b>' + esc(st.dropText) + '</b></div>'
    + '<div class="wide sdFeat"><small>🎯 主打掉落（約 67% 機率優先掉落）</small><b>' + esc(featuredDropText(id)) + '</b></div>'
    + '<div class="wide"><small>🏆 通關獎勵</small><b>' + (st.clearDiamonds ? '+' + st.clearDiamonds + ' 💎 與保底高階裝備' : '依抵達波數獲得鑽石與掉落') + (st.bossRush ? '（另每隻 Boss +' + st.bossRushDiamonds + '💎）' : '') + '</b></div>'
    + '</div></div>'
    + '<div class="sdSec sdTowersSec"><h4>🏰 推薦防禦塔</h4><div class="sdTowers">' + g.towers.map((t) => '<span>' + esc(t) + '</span>').join('') + '</div></div>'
    + '</div>'
    + '<div class="stageSeedHint">🌱 進入關卡後，請到中央沃土土坑按 [E] 種下' + (id === 'endless' ? '無盡魔豆' : '難度') + '種子！</div>'
    + '<div class="sdFoot">' + (s.unlocked
      ? '<button type="button" class="sdGo" data-stage="' + id + '"' + (canGo ? '' : ' disabled') + '>⚔️ 立即出征</button>'
      : '<button type="button" class="sdGo" disabled>🔒 通關' + esc(req ? req.short : '') + '解鎖</button>') + '</div>';
  void dropMain;
}
// ==================== 🗺️ 限時關卡任務板（25 分鐘輪換 ＋ 俯視小地圖預覽） ====================
const missionBoardState = {
  board: null,
  selectedMissionId: null,
  isHost: true,
  selectedBy: '',
  drawerOpen: false,
  drawerKind: 'mission',
};

function formatCountdownMs(ms) {
  const sec = Math.max(0, Math.floor(ms / 1000));
  const mm = String(Math.floor(sec / 60)).padStart(2, '0');
  const ss = String(sec % 60).padStart(2, '0');
  return mm + ':' + ss;
}

function isClientMissionHost() {
  const members = (currentRoomInfo && Array.isArray(currentRoomInfo.members)) ? currentRoomInfo.members : null;
  if (members && members.length <= 1) return true;
  if (currentRoomInfo && currentRoomInfo.hostId != null && me && me.id != null) {
    return currentRoomInfo.hostId === me.id;
  }
  return missionBoardState.isHost !== false;
}

function drawMissionPreviewCanvas(mission, targetCanvas, drawOpts) {
  const canvas = targetCanvas || $('missionPreviewCanvas');
  const dOpts = drawOpts || {};
  if (!canvas || !mission || !mission.preview) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = canvas.width, H = canvas.height;
  const pv = mission.preview;
  const biomeId = mission.biomeId || pv.biomeId || 'lava_rift';

  // 五大種族生態 2.5D 微立體像素調色盤（柔和不刺眼）
  const PALETTES = {
    lava_rift: {
      seaTop: '#160b0f', seaBot: '#261218', wave: 'rgba(251, 146, 60, 0.22)',
      foam: 'rgba(249, 115, 22, 0.42)',
      land: ['#523339', '#5c3940', '#482c32'],
      landTop: 'rgba(254, 215, 170, 0.16)',
      cliff: '#2b181c', cliffDark: '#1c0f12',
      path: '#a8532a', pathHi: '#d97742',
      chev: '#fde68a', accent: '#f97316',
    },
    spore_jungle: {
      seaTop: '#0b1f1a', seaBot: '#133329', wave: 'rgba(52, 211, 153, 0.20)',
      foam: 'rgba(110, 231, 183, 0.36)',
      land: ['#2c593c', '#336645', '#254d33'],
      landTop: 'rgba(187, 247, 208, 0.18)',
      cliff: '#173322', cliffDark: '#0f2217',
      path: '#8a6c43', pathHi: '#b5925d',
      chev: '#fef08a', accent: '#22c55e',
    },
    dragon_altar: {
      seaTop: '#0c1529', seaBot: '#162542', wave: 'rgba(148, 163, 184, 0.20)',
      foam: 'rgba(186, 230, 253, 0.34)',
      land: ['#665339', '#735e40', '#594831'],
      landTop: 'rgba(254, 243, 199, 0.18)',
      cliff: '#3d301f', cliffDark: '#261d12',
      path: '#b47b34', pathHi: '#d99b48',
      chev: '#fef9c3', accent: '#f59e0b',
    },
    gravity_crystal: {
      seaTop: '#080d1f', seaBot: '#131d3d', wave: 'rgba(56, 189, 248, 0.22)',
      foam: 'rgba(125, 211, 252, 0.38)',
      land: ['#2b3a5c', '#33456e', '#23304d'],
      landTop: 'rgba(186, 230, 253, 0.20)',
      cliff: '#172038', cliffDark: '#0e1426',
      path: '#0e6996', pathHi: '#2292c7',
      chev: '#e0f2fe', accent: '#38bdf8',
    },
    cloud_islands: {
      seaTop: '#2a77b5', seaBot: '#4da3db', wave: 'rgba(255, 255, 255, 0.36)',
      foam: 'rgba(255, 255, 255, 0.62)',
      land: ['#5da35a', '#6ab567', '#51914e'],
      landTop: 'rgba(240, 253, 244, 0.28)',
      cliff: '#8c6e54', cliffDark: '#634c38',
      path: '#d9c398', pathHi: '#ede0c2',
      chev: '#ffffff', accent: '#e0f2fe',
    },
  };
  const pal = PALETTES[biomeId] || PALETTES.dragon_altar;

  const tileHash = (gx, gz) => {
    let h = (Math.imul(gx, 374761393) + Math.imul(gz, 668265263) + ((pv.seed || 1) >>> 0)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };

  // 🏝️ 20261228l 群島海圖上的迷你島：背景透明，讓島嶼真正浮在海圖海面上
  if (dOpts.transparent) {
    ctx.clearRect(0, 0, W, H);
  } else {
  // 1. 分層生態海域／背景
  const seaGrad = ctx.createLinearGradient(0, 0, 0, H);
  seaGrad.addColorStop(0, pal.seaTop);
  seaGrad.addColorStop(1, pal.seaBot);
  ctx.fillStyle = seaGrad;
  ctx.fillRect(0, 0, W, H);

  // 生態海面紋理（岩漿紋／荷葉微光／海浪／星塵／雲海）
  ctx.save();
  if (biomeId === 'cloud_islands') {
    for (let i = 0; i < 18; i++) {
      const rx = tileHash(i * 3, 7) * W;
      const ry = tileHash(i * 5, 11) * H;
      const rw = 26 + tileHash(i, 19) * 38;
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      ctx.fillRect(Math.round(rx), Math.round(ry), Math.round(rw), 6);
      ctx.fillRect(Math.round(rx + 6), Math.round(ry - 4), Math.round(rw * 0.65), 4);
    }
  } else if (biomeId === 'gravity_crystal') {
    for (let i = 0; i < 36; i++) {
      const sx = Math.round(tileHash(i, 31) * W);
      const sy = Math.round(tileHash(i, 47) * H);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(125,211,252,0.55)' : 'rgba(226,232,240,0.35)';
      ctx.fillRect(sx, sy, i % 5 === 0 ? 2 : 1, i % 5 === 0 ? 2 : 1);
    }
    ctx.strokeStyle = 'rgba(56,189,248,0.12)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(W * 0.5, H * 0.52, W * 0.42, H * 0.36, 0, 0, Math.PI * 2); ctx.stroke();
  } else {
    ctx.fillStyle = pal.wave;
    for (let i = 0; i < 28; i++) {
      const wx = Math.round(tileHash(i, 13) * (W - 24)) + 8;
      const wy = Math.round(tileHash(i, 29) * (H - 16)) + 8;
      const wl = 10 + Math.round(tileHash(i, 41) * 16);
      ctx.fillRect(wx, wy, wl, 2);
    }
  }
  ctx.restore();
  }

  // 座標系：略微壓扁 Y 軸呈現 2.5D 俯斜微立體感
  const rad = pv.gridRadius || 15;
  const cellW = Math.floor(Math.min((W - 36) / (rad * 2 + 1), 10));
  const cellH = Math.max(5, Math.round(cellW * 0.72));
  const cliffH = Math.max(4, Math.round(cellH * 0.85));
  const ox = Math.floor(W / 2);
  const oz = Math.floor(H / 2) - 2;
  const tileX = (gx) => ox + gx * cellW - Math.floor(cellW / 2);
  const tileY = (gz) => oz + gz * cellH - Math.floor(cellH / 2);

  // 整理完整陸地與怪物島格
  const landSet = new Set();
  const landList = [];
  if (Array.isArray(pv.landTiles) && pv.landTiles.length) {
    for (const pair of pv.landTiles) {
      const k = pair[0] + ',' + pair[1];
      if (!landSet.has(k)) { landSet.add(k); landList.push([pair[0], pair[1]]); }
    }
  } else {
    for (let gx = -3; gx <= 3; gx++) for (let gz = -3; gz <= 3; gz++) {
      landSet.add(gx + ',' + gz); landList.push([gx, gz]);
    }
  }
  const spawnTileSet = new Set();
  const spawnTileList = [];
  for (const sp of (pv.spawnTowers || [])) {
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const k = (sp.gx + dx) + ',' + (sp.gz + dz);
      if (!spawnTileSet.has(k)) { spawnTileSet.add(k); spawnTileList.push([sp.gx + dx, sp.gz + dz]); }
    }
  }
  const pathSet = new Set((pv.pathTiles || []).map((pt) => pt.gx + ',' + pt.gz));
  const allSolidSet = new Set([...landSet, ...spawnTileSet]);

  // 2. 海岸浪花／發光光暈（在所有固體島格周圍）
  ctx.fillStyle = pal.foam;
  for (const [gx, gz] of [...landList, ...spawnTileList]) {
    const px = tileX(gx), py = tileY(gz);
    ctx.fillRect(px - 2, py - 1, cellW + 4, cellH + cliffH + 3);
  }

  // 3. 2.5D 島嶼南側崖壁厚度（先畫由北往南排序，避免覆蓋）
  const sortedLand = [...landList].sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  for (const [gx, gz] of sortedLand) {
    const px = tileX(gx), py = tileY(gz);
    if (!allSolidSet.has(gx + ',' + (gz + 1))) {
      ctx.fillStyle = pal.cliff;
      ctx.fillRect(px, py + cellH, cellW, cliffH);
      ctx.fillStyle = pal.cliffDark;
      ctx.fillRect(px, py + cellH + Math.max(2, cliffH - 2), cellW, 2);
    }
  }
  for (const [gx, gz] of spawnTileList) {
    const px = tileX(gx), py = tileY(gz);
    if (!allSolidSet.has(gx + ',' + (gz + 1))) {
      ctx.fillStyle = '#1e1b2e';
      ctx.fillRect(px, py + cellH, cellW, cliffH);
    }
  }

  // 4. 繪製有機島嶼頂面地塊（帶自然色階變化＋北緣亮邊）
  for (const [gx, gz] of sortedLand) {
    const px = tileX(gx), py = tileY(gz);
    const k = gx + ',' + gz;
    if (pathSet.has(k)) {
      ctx.fillStyle = tileHash(gx, gz) > 0.5 ? pal.path : pal.pathHi;
      ctx.fillRect(px, py, cellW, cellH);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(px, py, cellW, 1);
    } else {
      const ci = Math.floor(tileHash(gx, gz) * pal.land.length);
      ctx.fillStyle = pal.land[ci];
      ctx.fillRect(px, py, cellW, cellH);
      if (!landSet.has(gx + ',' + (gz - 1))) {
        ctx.fillStyle = pal.landTop;
        ctx.fillRect(px, py, cellW, 2);
      }
    }
  }

  // 5. 繪製怪物出怪小島（3×3 暗岩平台＋外框）
  for (const [gx, gz] of spawnTileList) {
    const px = tileX(gx), py = tileY(gz);
    ctx.fillStyle = '#31233d';
    ctx.fillRect(px, py, cellW, cellH);
    ctx.fillStyle = 'rgba(244, 114, 182, 0.22)';
    ctx.fillRect(px, py, cellW, 1);
  }

  // 6. 沿 BFS 驗證路線繪製柔和進軍方向箭頭（›）
  ctx.save();
  ctx.strokeStyle = pal.chev;
  ctx.lineWidth = 1.4;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const rt of (pv.routes || [])) {
    const tiles = rt && Array.isArray(rt.tiles) ? rt.tiles : [];
    for (let i = 3; i < tiles.length - 3; i += 4) {
      const a = tiles[i], b = tiles[Math.min(tiles.length - 1, i + 1)];
      const ax = tileX(a.gx) + cellW / 2, ay = tileY(a.gz) + cellH / 2;
      const bx = tileX(b.gx) + cellW / 2, by = tileY(b.gz) + cellH / 2;
      const ang = Math.atan2(by - ay, bx - ax);
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(-2.5, -2.5);
      ctx.lineTo(1.5, 0);
      ctx.lineTo(-2.5, 2.5);
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();

  // 7. 繪製生態微型像素地標（火山岩／蘑菇／龍柱／晶體／雲松）
  for (const lm of (pv.landmarks || [])) {
    const px = tileX(lm.gx) + Math.floor(cellW / 2);
    const py = tileY(lm.gz) + Math.floor(cellH / 2);
    if (biomeId === 'lava_rift') {
      ctx.fillStyle = '#1c1114'; ctx.fillRect(px - 3, py - 3, 6, 4);
      ctx.fillStyle = '#fb923c'; ctx.fillRect(px - 1, py - 4, 2, 2);
    } else if (biomeId === 'spore_jungle') {
      ctx.fillStyle = '#e5e7eb'; ctx.fillRect(px - 1, py - 2, 2, 3);
      ctx.fillStyle = '#4ade80'; ctx.fillRect(px - 3, py - 4, 6, 3);
    } else if (biomeId === 'dragon_altar') {
      ctx.fillStyle = '#786142'; ctx.fillRect(px - 2, py - 5, 4, 6);
      ctx.fillStyle = '#fbbf24'; ctx.fillRect(px - 2, py - 6, 4, 2);
    } else if (biomeId === 'gravity_crystal') {
      ctx.fillStyle = '#38bdf8'; ctx.fillRect(px - 1, py - 6, 3, 6);
      ctx.fillStyle = '#e0f2fe'; ctx.fillRect(px, py - 7, 1, 3);
    } else {
      ctx.fillStyle = '#92400e'; ctx.fillRect(px - 1, py - 2, 2, 3);
      ctx.fillStyle = '#f8fafc'; ctx.fillRect(px - 3, py - 5, 6, 4);
    }
  }

  // 8. 中央世界樹像素徽章
  const tx = tileX(0) + cellW / 2;
  const ty = tileY(0) + cellH / 2;
  ctx.fillStyle = 'rgba(16, 185, 129, 0.30)';
  ctx.beginPath(); ctx.arc(tx, ty, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#78350f'; ctx.fillRect(Math.round(tx - 2), Math.round(ty - 3), 4, 6);
  ctx.fillStyle = '#16a34a'; ctx.fillRect(Math.round(tx - 6), Math.round(ty - 9), 12, 7);
  ctx.fillStyle = '#4ade80'; ctx.fillRect(Math.round(tx - 4), Math.round(ty - 11), 8, 4);
  ctx.fillStyle = '#dcfce7'; ctx.fillRect(Math.round(tx - 2), Math.round(ty - 10), 3, 2);

  // 9. 1～3 座怪物塔徽章＋防裁切方位標籤
  for (const sp of (pv.spawnTowers || [])) {
    const sx = tileX(sp.gx) + cellW / 2;
    const sy = tileY(sp.gz) + cellH / 2;
    ctx.fillStyle = mission.isGolden ? '#fbbf24' : pal.accent;
    ctx.fillRect(Math.round(sx - 6), Math.round(sy - 8), 12, 12);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(Math.round(sx - 6), Math.round(sy - 8), 12, 12);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(Math.round(sx - 2), Math.round(sy - 5), 4, 4);
    if (dOpts.compact) continue;
    const lbl = (sp.dir || '') + '塔';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const lx = Math.max(24, Math.min(W - 24, sx));
    const ly = sy > H - 26 ? sy - 16 : sy + 13;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
    ctx.fillRect(Math.round(lx - 17), Math.round(ly - 7), 34, 14);
    ctx.fillStyle = mission.isGolden ? '#fde68a' : '#f8fafc';
    ctx.fillText(lbl, lx, ly + 0.5);
  }

  // 10. 金色緊急懸賞邊框與島型標記
  if (mission.isGolden && !dOpts.transparent) {
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(1.5, 1.5, W - 3, H - 3);
  }
}


// ==================== 🏝️ 20261228l 2.5D 動態海圖群島 ＋ 右側滑出出征面板 ====================
const ARCH_SLOTS = [
  { x: 13, y: 27 },
  { x: 36, y: 19 },
  { x: 60, y: 25 },
  { x: 19, y: 66 },
  { x: 43, y: 60 },
  { x: 66, y: 64 },
];
const ARCH_ENDLESS_SLOT = { x: 86, y: 40 };
const ARCH_BIOME_GLOW = {
  lava_rift: 'rgba(249, 115, 22, 0.55)',
  spore_jungle: 'rgba(74, 222, 128, 0.5)',
  dragon_altar: 'rgba(251, 191, 36, 0.5)',
  gravity_crystal: 'rgba(56, 189, 248, 0.55)',
  cloud_islands: 'rgba(224, 242, 254, 0.6)',
};

function archIslandButtonHtml(m, slot, selected) {
  const race = MONSTER_RACES[m.raceId];
  const pv = m.preview || {};
  const glow = m.isGolden ? 'rgba(251, 191, 36, 0.75)' : (ARCH_BIOME_GLOW[m.biomeId] || 'rgba(125, 211, 252, 0.5)');
  const routes = pv.routeCount || (pv.spawnTowers ? pv.spawnTowers.length : 1);
  return '<button type="button" class="archIsland' + (m.isGolden ? ' golden' : '') + (selected ? ' selected' : '') + '" data-mid="' + esc(m.id) + '"'
    + ' style="left:' + slot.x + '%;top:' + slot.y + '%;--archGlow:' + glow + ';" title="' + esc(m.title) + '">'
    + (m.isGolden ? '<span class="archGoldTag">👑 2× 雙倍懸賞</span>' : '')
    + '<span class="archIslandBob" style="animation-delay:-' + (slot.x % 3).toFixed(1) + 's">'
    + '<span class="archBeacon" aria-hidden="true"></span>'
    + '<canvas class="archIslandCanvas" width="240" height="170" data-arch-mid="' + esc(m.id) + '"></canvas>'
    + '</span>'
    + '<span class="archIslandPill"><span class="archPillName">' + esc(m.title) + '</span>'
    + '<span class="archPillSub">' + esc((pv.archetypeIcon || '🏝️') + ' ' + (pv.archetypeShort || '海島') + '・' + routes + ' 路') + '</span></span>'
    + '</button>';
}

function archEndlessButtonHtml(selected) {
  return '<button type="button" class="archIsland archEndless' + (selected ? ' selected' : '') + '" data-endless="1"'
    + ' style="left:' + ARCH_ENDLESS_SLOT.x + '%;top:' + ARCH_ENDLESS_SLOT.y + '%;--archGlow:rgba(167, 139, 250, 0.7);" title="♾️ 無盡深淵島">'
    + '<span class="archVortex" aria-hidden="true"></span>'
    + '<span class="archIslandBob">'
    + '<span class="archBeacon" aria-hidden="true"></span>'
    + '<canvas class="archIslandCanvas" id="archEndlessIslandCanvas" width="240" height="170"></canvas>'
    + '</span>'
    + '<span class="archIslandPill archEndlessPill"><span class="archPillName">♾️ 無盡深淵島</span>'
    + '<span class="archPillSub">🌀 無限波次・島內選種子</span></span>'
    + '</button>';
}

function drawArchRoutes(missions) {
  const svg = $('archipelagoRoutes');
  if (!svg) return;
  const pts = missions.slice(0, ARCH_SLOTS.length).map((m, i) => ({ ...ARCH_SLOTS[i], golden: !!m.isGolden }));
  const e = ARCH_ENDLESS_SLOT;
  const segs = [];
  // 以一條蜿蜒航線串起各島，再分岔到無盡深淵島
  const order = [0, 1, 2, 5, 4, 3];
  for (let i = 0; i < order.length - 1; i++) {
    const a = pts[order[i]], b = pts[order[i + 1]];
    if (a && b) segs.push([a, b]);
  }
  if (pts[2]) segs.push([pts[2], e]);
  if (pts[5]) segs.push([pts[5], e]);
  svg.innerHTML = segs.map(([a, b]) => {
    const ax = a.x * 10, ay = a.y * 6, bx = b.x * 10, by = b.y * 6;
    const mx = (ax + bx) / 2, my = (ay + by) / 2;
    const dx = bx - ax, dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    const bend = Math.min(46, len * 0.16);
    const cx = mx - (dy / len) * bend, cy = my + (dx / len) * bend;
    return '<path d="M' + ax.toFixed(1) + ' ' + ay.toFixed(1) + ' Q' + cx.toFixed(1) + ' ' + cy.toFixed(1) + ' ' + bx.toFixed(1) + ' ' + by.toFixed(1) + '" class="archRoute' + (a.golden || b.golden ? ' gold' : '') + '"/>';
  }).join('');
}

// 🕳️ 無盡深淵島：黑曜石 2.5D 浮島（可選擇是否畫深淵背景）
function drawEndlessVoidIsland(canvas, opts) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const o = opts || {};
  const W = canvas.width, H = canvas.height;
  ctx.clearRect(0, 0, W, H);
  if (!o.transparent) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#0b0618');
    g.addColorStop(1, '#1b0f33');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 40; i++) {
      const sx = (i * 73) % W, sy = (i * 41 + 17) % H;
      ctx.fillStyle = i % 3 ? 'rgba(196, 181, 253, 0.35)' : 'rgba(240, 171, 252, 0.5)';
      ctx.fillRect(sx, sy, i % 4 === 0 ? 2 : 1, i % 4 === 0 ? 2 : 1);
    }
  }
  const cx = W / 2, cy = H * 0.5;
  const R = Math.min(W, H) * (o.transparent ? 0.36 : 0.34);
  // 漩渦環
  ctx.save();
  for (let k = 0; k < 3; k++) {
    ctx.strokeStyle = 'rgba(167, 139, 250, ' + (0.42 - k * 0.11).toFixed(2) + ')';
    ctx.lineWidth = 2.2 - k * 0.5;
    ctx.setLineDash([6 + k * 3, 5 + k * 2]);
    ctx.beginPath();
    ctx.ellipse(cx, cy + R * 0.25, R * (1.35 + k * 0.22), R * (0.62 + k * 0.12), 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  // 以像素格組成橢圓黑曜島
  const cell = Math.max(4, Math.round(R / 5.2));
  const ch = Math.max(3, Math.round(cell * 0.72));
  const cliff = Math.max(4, Math.round(ch * 1.1));
  const cols = Math.ceil((R * 1.25) / cell), rows = Math.ceil((R * 0.8) / ch);
  const solid = (gx, gz) => {
    const nx = gx / (cols + 0.2), nz = gz / (rows + 0.2);
    const wob = 0.08 * Math.sin(gx * 1.7 + gz * 0.9);
    return nx * nx + nz * nz <= 1 + wob && !(gx === cols && gz === -rows);
  };
  const tiles = [];
  for (let gz = -rows - 1; gz <= rows + 1; gz++) for (let gx = -cols - 1; gx <= cols + 1; gx++) if (solid(gx, gz)) tiles.push([gx, gz]);
  const px = (gx) => Math.round(cx + gx * cell - cell / 2);
  const py = (gz) => Math.round(cy + gz * ch - ch / 2);
  ctx.fillStyle = 'rgba(139, 92, 246, 0.38)';
  for (const [gx, gz] of tiles) ctx.fillRect(px(gx) - 2, py(gz) - 1, cell + 4, ch + cliff + 3);
  tiles.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
  for (const [gx, gz] of tiles) {
    if (!solid(gx, gz + 1)) {
      ctx.fillStyle = '#1a1028';
      ctx.fillRect(px(gx), py(gz) + ch, cell, cliff);
      ctx.fillStyle = '#0d0816';
      ctx.fillRect(px(gx), py(gz) + ch + cliff - 2, cell, 2);
    }
  }
  const shades = ['#2a2038', '#312640', '#241b31'];
  for (const [gx, gz] of tiles) {
    const hsh = Math.abs(Math.imul(gx + 7, 92821) ^ Math.imul(gz + 3, 68917)) % 3;
    ctx.fillStyle = shades[hsh];
    ctx.fillRect(px(gx), py(gz), cell, ch);
    if (!solid(gx, gz - 1)) {
      ctx.fillStyle = 'rgba(196, 181, 253, 0.28)';
      ctx.fillRect(px(gx), py(gz), cell, 2);
    }
    if (hsh === 1 && Math.abs(gx) + Math.abs(gz) > 2) {
      ctx.fillStyle = 'rgba(167, 139, 250, 0.55)';
      ctx.fillRect(px(gx) + Math.floor(cell / 2), py(gz) + 1, 2, 1);
    }
  }
  // 中央深淵漩渦核心
  ctx.fillStyle = 'rgba(76, 29, 149, 0.75)';
  ctx.beginPath(); ctx.ellipse(cx, cy, cell * 1.6, ch * 1.3, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#05030a';
  ctx.beginPath(); ctx.ellipse(cx, cy, cell * 1.0, ch * 0.8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(216, 180, 254, 0.8)';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.ellipse(cx, cy, cell * 1.3, ch * 1.05, 0, Math.PI * 0.2, Math.PI * 1.5); ctx.stroke();
  // 黑曜尖塔
  for (const [gx, gz] of [[-cols + 1, 0], [cols - 1, -1], [-1, rows - 1]]) {
    if (!solid(gx, gz)) continue;
    const x = px(gx) + cell / 2, y = py(gz) + ch / 2;
    ctx.fillStyle = '#3b2d52'; ctx.fillRect(Math.round(x - 2), Math.round(y - 9), 4, 9);
    ctx.fillStyle = '#c4b5fd'; ctx.fillRect(Math.round(x - 1), Math.round(y - 11), 2, 3);
  }
}

function setArchDrawerOpen(open) {
  missionBoardState.drawerOpen = !!open;
  const wrap = $('missionBoardWrap');
  const drawer = $('missionDetailPanel');
  if (wrap) wrap.classList.toggle('drawer-open', !!open);
  if (drawer) {
    drawer.classList.toggle('open', !!open);
    drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
  }
  const hint = $('archipelagoHint');
  if (hint) hint.classList.toggle('hidden', !!open);
}

function renderEndlessDrawer() {
  const info = $('missionDetailInfo');
  const btn = $('missionEndlessBtn');
  const canLaunch = isClientMissionHost();
  if (info) {
    info.innerHTML = '<div class="archDrawerTitle endless">♾️ 無盡深淵島</div>'
      + '<div class="archBadgeRow"><span class="archBadge void">🌀 深淵海域</span><span class="archBadge">♾️ 無限波次</span><span class="archBadge">🏆 榮譽排行榜</span></div>'
      + '<div style="color:#94a3b8;font-size:12px;">黑曜浮島中央盤旋著深淵漩渦，怪物一波比一波更強，直到守不住為止。</div>'
      + '<div class="archEndlessSeedBox"><b style="color:#e9d5ff;">🌱 難度在島上的世界樹選擇</b>'
      + '<div style="margin-top:4px;">進入無盡模式後，到中央世界樹（沃土）按 [E]，從 3 顆無盡種子中挑選難度：</div>'
      + '<div class="archSeedRow"><span class="archSeed">🌱 <b>普通</b><small>標準無盡・掉落 ×1.0</small></span>'
      + '<span class="archSeed">👹 <b>噩夢</b><small>每 5 波 1 詞綴・掉落 ×1.5</small></span>'
      + '<span class="archSeed">🕳️ <b>深淵</b><small>每 5 波 2 詞綴・掉落 ×2.2</small></span></div></div>'
      + '<div><b style="color:#e2e8f0;">📈 波次強度：</b><span style="color:#cbd5e1;">怪物血量與攻擊隨波次持續提升，每 5 波為一個階段。</span></div>'
      + '<div><b style="color:#e2e8f0;">🎁 階段獎勵：</b><ul class="mdDrops"><li>每 5 波階段豐收：藍鑽 ＋ 種族魔核與核心素材</li><li>噩夢／深淵種子依難度提高掉落倍率</li></ul></div>'
      + '<div style="font-size:11.5px;color:#93c5fd;">🏆 撐過的最高波數會記入單人／合作榮譽排行榜。</div>';
  }
  if (btn) {
    btn.disabled = !canLaunch;
    btn.textContent = canLaunch ? '♾️ 進入無盡模式' : '⏳ 等待房主發起出征';
  }
}

const LS_STAGE_DIFF = 'voxel_stage_diff_v1';
const RACE_THEME_COLOR = { demon: '#f97316', insect: '#22c55e', dragon: '#eab308', alien: '#a855f7', sky: '#38bdf8', endless: '#818cf8' };
const DIFF_BADGE_KEY = { normal: 'normal', hard: 'hard', nightmare: 'nightmare', hell: 'hell', beanstalk: 'normal', beanstalk_nightmare: 'nightmare', beanstalk_abyss: 'hell' };
const DIFF_BTN_CLASS = { normal: 'd-normal', hard: 'd-hard', nightmare: 'd-nightmare', hell: 'd-hell', beanstalk: 'd-normal', beanstalk_nightmare: 'd-nightmare', beanstalk_abyss: 'd-hell' };
const DIFF_SHORT_LABEL = { normal: '普通', hard: '困難', nightmare: '噩夢', hell: '地獄', beanstalk: '普通', beanstalk_nightmare: '噩夢', beanstalk_abyss: '深淵' };
let expSelectedStageId = null;
let expLastPlayedStage = null;
let expSelectedDiffMap = (() => {
  try { const raw = localStorage.getItem(LS_STAGE_DIFF); const obj = raw ? JSON.parse(raw) : {}; return (obj && typeof obj === 'object') ? obj : {}; } catch { return {}; }
})();
function saveStageDiffMap() {
  try { localStorage.setItem(LS_STAGE_DIFF, JSON.stringify(expSelectedDiffMap)); } catch {}
}
function getPickedDiffForStage(stageId) {
  return validStageDifficulty(stageId, expSelectedDiffMap[stageId]);
}
function computeRecommendedStage() {
  const cleared = normalizeClearedStages([...(meta.clearedStages || []), ...(hub.cleared || [])]);
  const racial = ['lava_rift', 'spore_jungle', 'dragon_altar', 'gravity_crystal', 'cloud_islands'];
  const firstFresh = racial.find((id) => !cleared.includes(id) && id !== expLastPlayedStage);
  if (firstFresh) return firstFresh;
  const anyFresh = racial.find((id) => !cleared.includes(id));
  if (anyFresh) return anyFresh;
  if (expLastPlayedStage && racial.includes(expLastPlayedStage)) {
    return racial[(racial.indexOf(expLastPlayedStage) + 1) % racial.length];
  }
  const golden = missionBoardState.board && Array.isArray(missionBoardState.board.missions)
    ? missionBoardState.board.missions.find((m) => m.isGolden && racial.includes(m.biomeId))
    : null;
  return (golden && golden.biomeId) || racial[0];
}
function renderExpeditionMapSelect() {
  syncVfxBodyClasses();
  const grid = $('expMapGrid');
  if (!grid) return;
  const now = Date.now();
  if (!missionBoardState.board || (missionBoardState.board.expiresAt && now >= missionBoardState.board.expiresAt)) {
    missionBoardState.board = generateMissionBoard(now);
  }
  const board = missionBoardState.board;
  const missions = (board && board.missions) || [];
  const cdEl = $('missionCountdown');
  if (cdEl && board && board.expiresAt) cdEl.textContent = formatCountdownMs(board.expiresAt - now);

  const cleared = normalizeClearedStages([...(meta.clearedStages || []), ...(hub.cleared || [])]);
  const recId = computeRecommendedStage();
  if (!expSelectedStageId || !STAGES[expSelectedStageId]) expSelectedStageId = recId;
  const isHost = isClientMissionHost();
  const multi = !!(currentRoomInfo && Array.isArray(currentRoomInfo.members) && currentRoomInfo.members.length > 1);

  const syncHint = $('missionRoomSyncHint');
  if (syncHint) {
    if (multi) {
      syncHint.classList.remove('hidden');
      syncHint.textContent = isHost ? '👑 你是房主（可選圖出征）' : ('📡 等待房主選圖' + (missionBoardState.selectedBy ? '：' + missionBoardState.selectedBy : ''));
    } else {
      syncHint.classList.add('hidden');
      syncHint.textContent = '';
    }
  }

  grid.innerHTML = STAGE_IDS.map((sid) => {
    const st = STAGES[sid];
    if (!st) return '';
    const isSel = expSelectedStageId === sid;
    const unlocked = stageUnlocked(sid, cleared);
    const isCleared = cleared.includes(sid);
    const isJust = expLastPlayedStage === sid;
    const isRec = recId === sid;
    const matchedM = missions.find((m) => m.biomeId === sid);
    const isGolden = !!(matchedM && matchedM.isGolden);
    const routeCnt = (matchedM && matchedM.preview && matchedM.preview.routeCount) || 1;
    const routeMult = routeCnt >= 3 ? 1.5 : routeCnt === 2 ? 1.25 : 1;
    const missionMult = routeMult * (isGolden ? 2 : 1);
    const raceColor = RACE_THEME_COLOR[st.raceId || (sid === 'endless' ? 'endless' : 'sky')] || '#64748b';
    const pickedDiff = getPickedDiffForStage(sid);
    const pv = stageDropPreview(sid, pickedDiff, missionMult);
    const diffIds = sid === 'endless' ? SEED_IDS_ENDLESS : SEED_IDS_STAGE;

    const tagsLeft = [];
    if (isRec) tagsLeft.push('<span class="expTag rec">⭐ 推薦</span>');
    if (isJust) tagsLeft.push('<span class="expTag just">🕒 剛打過</span>');
    if (sid !== 'endless') {
      if (isCleared) tagsLeft.push('<span class="expTag cleared">✅ 已通關</span>');
      else if (!isJust) tagsLeft.push('<span class="expTag new">🆕 還沒打過</span>');
    }
    const tagsRight = [];
    if (isGolden) tagsRight.push('<span class="expTag golden">👑 2× 雙倍懸賞</span>');

    const dropsHtml = [
      '<span class="expDropChip" title="種族魔核"><img src="/ui/items/' + pv.coreKey + '.png" alt="" />×' + pv.cores + '</span>',
      '<span class="expDropChip" title="生命樹露"><img src="/ui/items/tree_dew.png" alt="" />×' + pv.tree_dew + '</span>',
      '<span class="expDropChip" title="精煉微塵"><img src="/ui/items/refine_dust.png" alt="" />×' + pv.refine_dust + '</span>',
      pv.lord_essence > 0 ? '<span class="expDropChip" title="領主精魄"><img src="/ui/items/lord_essence.png" alt="" />×' + pv.lord_essence + '</span>' : '',
      '<span class="expDropChip dia" title="通關鑽石">💎×' + pv.diamonds + (pv.endlessPerMilestone ? '/5波' : '') + '</span>',
    ].filter(Boolean).join('');

    const diffsHtml = diffIds.map((did) => {
      const on = did === pickedDiff;
      const bKey = DIFF_BADGE_KEY[did] || 'normal';
      const bCls = DIFF_BTN_CLASS[did] || 'd-normal';
      const label = DIFF_SHORT_LABEL[did] || (SEED_DEFS[did] && SEED_DEFS[did].diff) || did;
      return '<button type="button" class="expDiffBtn ' + bCls + (on ? ' on' : '') + '" data-exp-stage="' + sid + '" data-exp-diff="' + did + '"' + (!isHost || !unlocked ? ' disabled' : '') + '>'
        + '<img class="expDiffBadge" src="/ui/difficulty/' + bKey + '_48.png" alt="" />'
        + '<span>' + esc(label) + '</span>'
        + '</button>';
    }).join('');

    return '<div class="expCard' + (isSel ? ' selected' : '') + (!unlocked ? ' locked' : '') + '" data-exp-card="' + sid + '" style="--race-c:' + raceColor + '">'
      + '<div class="expThumbWrap">'
      + '<img class="expThumbImg" src="/ui/maps/' + sid + '.webp?v=20261229o" alt="' + esc(st.name) + '" />'
      + '<div class="expThumbScrim"></div>'
      + '<div class="expTags"><div class="expTagGroup">' + tagsLeft.join('') + '</div><div class="expTagGroup">' + tagsRight.join('') + '</div></div>'
      + '<div class="expCardTitleOverlay">'
      + '<div class="expCardName">' + st.icon + ' ' + esc(st.name) + '</div>'
      + '<div class="expCardBoss"><span>👑 ' + esc(st.bossName || '未知領主') + '</span><span>' + (st.waves ? ('🌊 ' + st.waves + ' 波') : '♾️ 無限波次') + '</span></div>'
      + '</div>'
      + '</div>'
      + '<div class="expCardBody">'
      + '<div class="expDropRow" aria-label="預估通關掉落">' + dropsHtml + '</div>'
      + '<div class="expDiffRow' + (diffIds.length === 3 ? ' endless3' : '') + '">' + diffsHtml + '</div>'
      + '</div>'
      + '</div>';
  }).join('');

  const selSt = STAGES[expSelectedStageId] || STAGES.lava_rift;
  const selDiff = getPickedDiffForStage(selSt.id);
  const selSd = SEED_DEFS[selDiff] || SEED_DEFS.normal;
  const sumEl = $('expSelSummary');
  if (sumEl) {
    sumEl.innerHTML = '已選地圖：<b>' + selSt.icon + ' ' + esc(selSt.name) + '</b>'
      + '<span class="expSelDiffPill"><img class="px-ico px-ico-sm" src="/ui/difficulty/' + (DIFF_BADGE_KEY[selDiff] || 'normal') + '_48.png" alt="" />' + esc(DIFF_SHORT_LABEL[selDiff] || selSd.diff || '普通') + '</span>';
  }
  const launchBtn = $('expLaunchBtn');
  if (launchBtn) {
    const canLaunch = isHost && stageUnlocked(selSt.id, cleared);
    launchBtn.disabled = !canLaunch;
    launchBtn.textContent = isHost ? '⚔️ 立即出征' : '⏳ 等待房主發起出征';
  }
  const leaveBtn = $('expLeaveBtn');
  if (leaveBtn) leaveBtn.classList.toggle('hidden', !(multi && !isHost));
}
if ($('expMapGrid')) {
  $('expMapGrid').addEventListener('click', (e) => {
    const diffBtn = e.target.closest('[data-exp-diff]');
    if (diffBtn) {
      e.stopPropagation();
      if (!isClientMissionHost()) { showMsg('多人房僅限房主選擇地圖與難度'); return; }
      const sid = diffBtn.dataset.expStage;
      const did = diffBtn.dataset.expDiff;
      expSelectedStageId = sid;
      expSelectedDiffMap[sid] = validStageDifficulty(sid, did);
      saveStageDiffMap();
      audio.playSfx('uiClick');
      if (currentRoomInfo && Array.isArray(currentRoomInfo.members) && currentRoomInfo.members.length > 1) {
        send({ type: 'select_stage_preview', stage: sid, difficulty: expSelectedDiffMap[sid] });
      }
      renderExpeditionMapSelect();
      return;
    }
    const card = e.target.closest('[data-exp-card]');
    if (card) {
      if (!isClientMissionHost()) { showMsg('多人房僅限房主選擇地圖與難度'); return; }
      const sid = card.dataset.expCard;
      if (!STAGES[sid] || !stageUnlocked(sid, meta.clearedStages)) return;
      expSelectedStageId = sid;
      audio.playSfx('uiClick');
      if (currentRoomInfo && Array.isArray(currentRoomInfo.members) && currentRoomInfo.members.length > 1) {
        send({ type: 'select_stage_preview', stage: sid, difficulty: getPickedDiffForStage(sid) });
      }
      renderExpeditionMapSelect();
    }
  });
}
if ($('expLaunchBtn')) {
  $('expLaunchBtn').addEventListener('click', () => {
    if (!isClientMissionHost()) { showMsg('多人房僅限房主發起出征'); return; }
    const sid = expSelectedStageId || computeRecommendedStage();
    const did = getPickedDiffForStage(sid);
    audio.playSfx('uiClick');
    send({ type: 'select_stage', stage: sid, difficulty: did });
  });
}
if ($('expLeaveBtn')) {
  $('expLeaveBtn').addEventListener('click', () => {
    audio.playSfx('uiClick');
    closeLobbyToGame();
    send({ type: 'leave_to_hub' });
  });
}
if ($('expShortcutBlacksmith')) {
  $('expShortcutBlacksmith').addEventListener('click', () => {
    audio.playSfx('uiClick');
    expReturnAfterShortcut = true;
    lobbyEl.classList.add('hidden');
    lobbyOpen = false;
    plantCoreUI.open('starup', {
      onClose: () => {
        if (expReturnAfterShortcut) {
          expReturnAfterShortcut = false;
          openStation('core');
        }
      },
    });
  });
}
if ($('expShortcutTactics')) {
  $('expShortcutTactics').addEventListener('click', () => {
    audio.playSfx('uiClick');
    expReturnAfterShortcut = true;
    lobbyStation = 'tactics';
    setLobbyTab('loadout');
    applyStationTabs();
    renderLobby();
  });
}

function renderMissionBoard() {
  renderExpeditionMapSelect();
  return;
  const listEl = $('missionList');
  const detailEl = $('missionDetailInfo');
  const launchBtn = $('missionLaunchBtn');
  if (!listEl || !detailEl) return;
  const now = Date.now();
  if (!missionBoardState.board || (missionBoardState.board.expiresAt && now >= missionBoardState.board.expiresAt)) {
    missionBoardState.board = generateMissionBoard(now);
  }
  const board = missionBoardState.board;
  const missions = board.missions || [];
  if (!missions.some((m) => m.id === missionBoardState.selectedMissionId) && missions.length) {
    missionBoardState.selectedMissionId = missions[0].id;
  }
  const endlessSel = missionBoardState.drawerKind === 'endless';
  const sel = missions.find((m) => m.id === missionBoardState.selectedMissionId) || missions[0];

  const cdEl = $('missionCountdown');
  if (cdEl && board.expiresAt) cdEl.textContent = formatCountdownMs(board.expiresAt - now);

  const sig = missions.map((m) => m.id + (m.isGolden ? 'g' : '')).join('|');
  if (listEl.dataset.sig !== sig || listEl.children.length !== missions.length + 1) {
    listEl.dataset.sig = sig;
    listEl.innerHTML = missions.slice(0, ARCH_SLOTS.length).map((m, i) => archIslandButtonHtml(m, ARCH_SLOTS[i], false)).join('')
      + archEndlessButtonHtml(false);
    for (const cv of listEl.querySelectorAll('canvas[data-arch-mid]')) {
      const m = missions.find((x) => x.id === cv.dataset.archMid);
      if (m) drawMissionPreviewCanvas(m, cv, { transparent: true, compact: true });
    }
    drawEndlessVoidIsland($('archEndlessIslandCanvas'), { transparent: true });
    drawArchRoutes(missions);
  }
  for (const b of listEl.querySelectorAll('.archIsland')) {
    const isSel = missionBoardState.drawerOpen && (b.dataset.endless ? endlessSel : (!endlessSel && sel && b.dataset.mid === sel.id));
    b.classList.toggle('selected', !!isSel);
  }

  const syncHint = $('missionRoomSyncHint');
  if (syncHint) {
    const multi = !!(currentRoomInfo && Array.isArray(currentRoomInfo.members) && currentRoomInfo.members.length > 1);
    syncHint.textContent = (multi && missionBoardState.selectedBy) ? ('📡 房內選擇：' + missionBoardState.selectedBy) : '';
  }

  const kindEl = $('archDrawerKind');
  const mBox = $('missionPreviewBox');
  const eBox = $('endlessPreviewBox');
  const eBtn = $('missionEndlessBtn');
  if (mBox) mBox.classList.toggle('hidden', endlessSel);
  if (eBox) eBox.classList.toggle('hidden', !endlessSel);
  if (launchBtn) launchBtn.classList.toggle('hidden', endlessSel);
  if (eBtn) eBtn.classList.toggle('hidden', !endlessSel);
  if (kindEl) kindEl.textContent = endlessSel ? '♾️ 無盡深淵簡報' : '🏝️ 海島出征簡報';
  const drawer = $('missionDetailPanel');
  if (drawer) drawer.classList.toggle('endless', endlessSel);

  if (endlessSel) {
    renderEndlessDrawer();
    drawEndlessVoidIsland($('endlessPreviewCanvas'), { transparent: false });
  } else if (sel) {
    const race = MONSTER_RACES[sel.raceId];
    const biome = RACIAL_BIOMES[sel.biomeId];
    const pv = sel.preview || {};
    const prevLbl = $('missionPreviewLabel');
    if (prevLbl) {
      prevLbl.textContent = (pv.archetypeIcon || '🏝️') + ' ' + (pv.archetypeName || '隨機島嶼') + '・' + (pv.routeCount || (pv.spawnTowers ? pv.spawnTowers.length : 1)) + ' 路出怪';
    }
    const mobPills = (sel.mobs || []).map((k) => {
      const md = RACIAL_MOBS[k];
      return md ? '<span class="mdPill">' + (md.boss ? '👑 ' : '') + esc(md.name) + '</span>' : '';
    }).join('');
    detailEl.innerHTML = '<div class="archDrawerTitle' + (sel.isGolden ? ' golden' : '') + '">' + esc(sel.title) + '</div>'
      + '<div class="archBadgeRow">'
      + (race ? '<span class="archBadge">' + race.icon + ' ' + esc(race.name) + '</span>' : '')
      + (biome ? '<span class="archBadge">' + esc(biome.short || biome.name) + '</span>' : '')
      + '<span class="archBadge">' + esc((pv.archetypeIcon || '🏝️') + ' ' + (pv.archetypeName || '隨機島嶼') + ' · ' + (pv.routeCount || (pv.spawnTowers ? pv.spawnTowers.length : 1)) + ' 路出怪') + '</span>'
      + '<span class="archBadge">🌊 ' + (sel.waves || 30) + ' 波 · 第 10/20/30 波王戰</span>'
      + '<span class="archBadge">' + spawnerScheduleText(pv.routeCount || (pv.spawnTowers ? pv.spawnTowers.length : 1)) + '</span>'
      + routeDropBadge(pv.routeCount || (pv.spawnTowers ? pv.spawnTowers.length : 1), sel.isGolden)
      + (sel.isGolden ? '<span class="archBadge gold">👑 2× 雙倍懸賞</span>' : '')
      + '</div>'
      + (sel.affix ? '<div class="mdAffix">' + sel.affix.icon + ' <b>金色懸賞詞綴・' + esc(sel.affix.name) + '</b>：' + esc(sel.affix.desc) + '</div>' : '')
      + '<div style="color:#94a3b8;font-size:12px;">' + esc((biome && biome.desc) || '') + '</div>'
      + '<div><b style="color:#e2e8f0;">👾 出沒種族怪物：</b><div class="mdPills" style="margin-top:4px;">' + mobPills + '</div></div>'
      + '<div><b style="color:#e2e8f0;">🎁 戰利品預覽：</b><ul class="mdDrops">' + (sel.dropPreview || []).map((d) => '<li>' + esc(d) + '</li>').join('') + '</ul></div>'
      + (race ? '<div style="font-size:11.5px;color:#93c5fd;">🎯 克制建議：' + esc(race.weakness) + '</div>' : '');
    drawMissionPreviewCanvas(sel);
    const canLaunch = isClientMissionHost();
    if (launchBtn) {
      launchBtn.disabled = !canLaunch;
      launchBtn.textContent = canLaunch ? '⚔️ 立即出征' : '⏳ 等待房主發起出征';
    }
  }
  setArchDrawerOpen(missionBoardState.drawerOpen);
}


if ($('missionList')) {
  $('missionList').addEventListener('click', (e) => {
    const endless = e.target.closest('[data-endless]');
    if (endless) {
      missionBoardState.drawerKind = 'endless';
      missionBoardState.drawerOpen = true;
      renderMissionBoard();
      return;
    }
    const card = e.target.closest('[data-mid]');
    if (!card) return;
    const mid = card.dataset.mid;
    missionBoardState.selectedMissionId = mid;
    missionBoardState.drawerKind = 'mission';
    missionBoardState.drawerOpen = true;
    renderMissionBoard();
    if (ws && ws.readyState === 1 && isClientMissionHost()) {
      send({ type: 'select_mission', missionId: mid });
    }
  });
}
if ($('missionBoardWrap')) {
  $('missionBoardWrap').addEventListener('click', (e) => {
    if (!missionBoardState.drawerOpen) return;
    if (e.target.closest('.archIsland') || e.target.closest('.archipelago-drawer')) return;
    setArchDrawerOpen(false);
    renderMissionBoard();
  });
}
if ($('archDrawerClose')) {
  $('archDrawerClose').addEventListener('click', (e) => {
    e.stopPropagation();
    setArchDrawerOpen(false);
    renderMissionBoard();
  });
}
if ($('missionLaunchBtn')) {
  $('missionLaunchBtn').addEventListener('click', () => {
    const mid = missionBoardState.selectedMissionId;
    if (!mid || !ws || ws.readyState !== 1) return;
    if (!isClientMissionHost()) return;
    send({ type: 'launch_mission', missionId: mid });
    closeLobbyToGame();
  });
}
if ($('missionEndlessBtn')) {
  $('missionEndlessBtn').addEventListener('click', () => {
    if (!ws || ws.readyState !== 1) return;
    if (!isClientMissionHost()) return;
    send({ type: 'select_stage', stage: 'endless' });
    closeLobbyToGame();
  });
}

function renderStagePane() {
  renderMissionBoard();
  const map = $('stageGrid');
  if (!map) return;
  if (!map.dataset.built) buildStageMap(map);
  const cleared = normalizeClearedStages(hub.cleared);
  for (const btn of map.querySelectorAll('.islandNode')) {
    const id = btn.dataset.island;
    const s = stageStateInfo(id, cleared);
    const st = STAGES[id];
    btn.classList.toggle('locked', !s.unlocked);
    btn.classList.toggle('selected', stageDrawerOpen && stageMapSelected === id);
    const pill = btn.querySelector('.islState');
    pill.className = 'islState ' + s.key;
    pill.textContent = s.pill;
    btn.querySelector('.islQuick').textContent = (st.waves ? st.waves + ' 波' : '無限波') + ' · ' + (STAGE_GUIDE[id] ? STAGE_GUIDE[id].quick : '');
  }
  for (const r of map.querySelectorAll('.routeLit')) r.classList.toggle('hidden', !cleared.includes(r.dataset.route));
  map.classList.toggle('drawerOpen', stageDrawerOpen && !!stageMapSelected);
  const dr = $('stageDrawer');
  if (dr) dr.setAttribute('aria-hidden', stageDrawerOpen ? 'false' : 'true');
  renderStageDrawer(cleared);
}
function closeStageDrawer() { stageDrawerOpen = false; renderStagePane(); }
(() => {
  const map = $('stageGrid');
  if (!map) return;
  map.addEventListener('click', (e) => {
    const isl = e.target.closest('.islandNode');
    if (isl) { stageMapSelected = isl.dataset.island; stageDrawerOpen = true; renderStagePane(); return; }
    if (e.target.closest('[data-drawer-close]')) { closeStageDrawer(); return; }
    if (e.target.closest('.stageDrawer')) return;
    if (stageDrawerOpen) closeStageDrawer();
  });
})();

function renderHubPanes() { addReforgeButtons(); renderShopPane(); renderStagePane(); renderMailPane(); }

async function hubShopAction(payload) {
  if (lobbyBusy) return;
  lobbyBusy = true; $('lobbyErr').textContent = '';
  renderLobby();
  try {
    if (authToken) {
      const r = await fetch('/api/meta/shop', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + authToken }, body: JSON.stringify({ token: authToken, ...payload }) });
      let d = {};
      try { d = await r.json(); } catch {}
      if (d.profile) { lobbyProfile = { ...(lobbyProfile || {}), ...d.profile }; applyMeta(d.profile); }
      if (!d.ok) $('lobbyErr').textContent = d.error || '無法完成，請稍後再試';
      else {
        if (d.result && d.result.action === 'chest10') {
          openChestTenModal(d.result);
        } else if (d.result && d.result.action === 'chest') {
          lastChestResult = d.result;
          openGachaRoulette({ chestId: d.result.chestId, gear: d.result.gear, autoDismantled: d.result.autoDismantled, onDone: () => { if (lobbyOpen) renderLobby(); } });
        } else audio.playSfx('socketCore', { level: 3 });
      }
    } else if (hasJoined && ws && ws.readyState === 1) {
      send({ type: 'guest_meta', action: 'shop', shop: payload });
      await new Promise((res) => setTimeout(res, 200));
    }
  } catch { $('lobbyErr').textContent = '無法連線到伺服器'; }
  finally { lobbyBusy = false; renderLobby(); }
}
lobbyEl.addEventListener('click', (e) => {
  const rb = e.target.closest('#techResetBtn');
  if (rb) { if (!rb.disabled) resetTechTree(); return; }
  const cs = e.target.closest('button[data-pcolor]');
  if (cs) { choosePlayerColor(cs.dataset.pcolor); return; }
  const bm = e.target.closest('button[data-buymount]');
  if (bm) { lobbyAction('buy_mount', { mountId: bm.dataset.buymount }); return; }
  const em = e.target.closest('button[data-equipmount]');
  if (em) { lobbyAction('equip_mount', { mountId: em.dataset.equipmount }); return; }
  const rf = e.target.closest('button[data-greforge]');
  if (rf) { lobbyAction('gear', { action: 'reforge', gearId: rf.dataset.greforge }); return; }
  const ch = e.target.closest('button[data-chest]');
  if (ch) { hubShopAction({ action: 'chest', chestId: ch.dataset.chest }); return; }
  const ch10 = e.target.closest('button[data-chest10]');
  if (ch10) { if (!ch10.disabled) hubShopAction({ action: 'chest', chestId: ch10.dataset.chest10, count: 10 }); return; }
  const sp = e.target.closest('button[data-supply]');
  if (sp) { hubShopAction({ action: 'supply', supplyId: sp.dataset.supply }); return; }
  const subBtn = e.target.closest('.shopSubTab[data-sub]');
  if (subBtn) { audio.playSfx('uiClick'); setShopSubTab(subBtn.dataset.sub); return; }
  const flt = e.target.closest('[data-shopfilter]');
  if (flt) { audio.playSfx('uiClick'); const [sec, key] = flt.dataset.shopfilter.split(':'); if (shopFilters[sec]) shopFilters[sec][key] = flt.dataset.fval; renderLobby(); return; }
  const wact = e.target.closest('button[data-shopwact]');
  if (wact) { if (!wact.disabled) { audio.playSfx('uiClick'); send({ type: 'class_skin_action', action: wact.dataset.shopwact, cls: wact.dataset.wcls, skinId: wact.dataset.wsid }); } return; }
  if (e.target.closest('#lobbyHeadCloseBtn')) { closeLobbyToGame(); return; }
  if (e.target.closest('#shop3dResetViewBtn')) { audio.playSfx('uiClick'); shopTurntable.resetView(); return; }
  if (e.target.closest('#shop3dResetWearBtn')) {
    audio.playSfx('uiClick');
    previewSkinId = validSkin(meta.skin);
    previewMountId = '';
    customDraft = normalizeAppearance(meta.appearance);
    renderLobby();
    syncShopTurntable();
    return;
  }
  const cf = e.target.closest('[data-custfield]');
  if (cf) {
    audio.playSfx('uiClick', { pitch: 1.08 });
    if (!customDraft) customDraft = normalizeAppearance(meta.appearance);
    customDraft[cf.dataset.custfield] = cf.dataset.custval;
    previewSkinId = 'default';
    renderCustomizerPane();
    syncShopTurntable();
    return;
  }
  if (e.target.closest('#custRandBtn')) {
    audio.playSfx('uiClick', { pitch: 1.2 });
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    customDraft = normalizeAppearance({
      hairStyle: pick(APPEARANCE_HAIR_STYLES).id,
      hairColor: pick(APPEARANCE_HAIR_COLORS),
      face: pick(APPEARANCE_FACES).id,
      skinTone: pick(APPEARANCE_SKIN_TONES),
      shirtColor: pick(APPEARANCE_SHIRT_COLORS),
      pantsColor: pick(APPEARANCE_PANTS_COLORS),
      headwear: pick(APPEARANCE_HEADWEAR).id,
    });
    previewSkinId = 'default';
    renderCustomizerPane();
    syncShopTurntable();
    return;
  }
  if (e.target.closest('#custSaveBtn')) {
    const ap = normalizeAppearance(customDraft || meta.appearance);
    meta.appearance = ap;
    // 🎭 其他立體造型會蓋住捏外形（頭飾／服裝配色），套用時自動換回「探險家」，確保場內立刻看得到捏好的外形
    const switchedFrom = validSkin(meta.skin) !== 'default' ? (SKINS[validSkin(meta.skin)]?.name || meta.skin) : '';
    if (switchedFrom) meta.skin = 'default';
    previewSkinId = 'default';
    if (avatar) buildPlayerMesh(avatar, 'default', ap);
    (async () => {
      if (switchedFrom) await lobbyAction('skin', { skinId: 'default', action: 'equip' });
      await lobbyAction('appearance', { appearance: ap });
      if (switchedFrom) showToast('🎭 已自動換回「探險家」造型，讓捏好的外形完整顯示在角色上（原造型「' + switchedFrom + '」仍保留在收藏中）', 4.5);
      else showToast('✨ 已儲存並套用捏好的外形', 2.5);
    })();
    return;
  }
  const trySk = e.target.closest('[data-tryskin]');
  if (trySk && !e.target.closest('button[data-skin]')) {
    audio.playSfx('uiClick');
    previewSkinId = trySk.dataset.tryskin;
    previewMountId = '';
    renderLobby();
    syncShopTurntable();
    return;
  }
  const tryMt = e.target.closest('[data-trymount]');
  if (tryMt && !e.target.closest('button[data-buymount]') && !e.target.closest('button[data-equipmount]')) {
    audio.playSfx('uiClick');
    previewMountId = tryMt.dataset.trymount;
    renderLobby();
    syncShopTurntable();
    return;
  }
  const stg = e.target.closest('button[data-stage]');
  if (stg) {
    send({ type: 'select_stage', stage: stg.dataset.stage });
    closeLobbyToGame();
  }
});


// ==================== 主城玩家資料查看 & 🏪 玩家市場系統（前端）====================
let playerInteractTarget = null;
let playerProfileOpen = false;
let inspectedProfile = null;
let marketOpen = false;
let marketTab = 'browse'; // 'browse' | 'sell' | 'mine'
let mktBrowseListings = [];
let mktMyState = { loggedIn: false, myListings: [], pendingEarnings: 0, saleLogs: [], tradableItems: [], canList: false, listGateReason: '', taxRate: 0.08, maxActiveListings: 15 };
let mktSelectedItemId = '';
let mktBrowseStats = {};
let mktBrowseRecent = [];
let mktBrowseCat = 'all';
let mktSellCat = 'all';
let mktSellQty = 1;
let mktSellQtyFor = '';
const mktBuyQty = {};
const MKT_KIND_LABEL = { magic_core: '魔核', core_material: '材料', plant_core: '植核', boss_cosmetic: '塔飾品' };
const MKT_ITEM_NAMES = { tree_dew: '生命樹露', refine_dust: '精煉微塵', lord_essence: '領主精魄', lock_seal: '鎖定印記', demon_core: '惡魔魔核', insect_core: '蟲族魔核', dragon_core: '龍族魔核', alien_core: '異星魔核', sky_core: '天族魔核' };
let mktCountdownTimer = null;

function findNearbyPlayerTarget() {
  if (!me.id || hub.phase !== 'hub' || !hubGroup.visible) return null;
  const fwd = forwardFlat();
  let best = null, bestScore = Infinity;
  for (const [id, r] of remotes) {
    if (!r || !r.avatar || !r.avatar.group.visible) continue;
    const dx = r.target.x - me.pos.x, dz = r.target.z - me.pos.z;
    const dist = Math.hypot(dx, dz);
    if (dist > 4.0) continue;
    const dot = dist < 2.6 ? 1 : (dx * fwd.x + dz * fwd.z) / dist;
    if (dot < 0.2) continue;
    const score = dist * (1.4 - dot);
    if (score < bestScore) { bestScore = score; best = { id, name: r.name || '玩家', dist, score }; }
  }
  return best;
}

function showPlayerInteractPrompt(pl) {
  promptEl.innerHTML = '<div class="pRow"><span class="pItem"><kbd>E</kbd><b>查看 ' + esc(pl.name) + ' 個人資料</b></span></div>';
  promptEl.style.borderColor = '#38bdf8';
  promptEl.classList.remove('hidden');
}

function requestInspectPlayer(targetId) {
  if (!targetId || hub.phase !== 'hub') return;
  send({ type: 'inspect_player', targetId });
}

function requestMyProfile(tab = 'overview') {
  if (!me.id) return;
  setProfileTab(tab);
  send({ type: 'inspect_player', self: true });
}

function openPlayerProfile(profile) {
  if (!profile) return;
  inspectedProfile = profile;
  playerProfileOpen = true;
  clearHeldButtons();
  keysClear();
  if (document.pointerLockElement) { suppressUnlockMenu = true; document.exitPointerLock(); }
  promptEl.classList.add('hidden');
  showProfileModal(profile);
}

function closePlayerProfile() {
  playerProfileOpen = false;
  inspectedProfile = null;
  hideProfileModal();
}

function mktFormatGearSummary(g) {
  if (!g) return '';
  const parts = [];
  if (g.dmgPct) parts.push('傷害 +' + Math.round(g.dmgPct * 100) + '%');
  if (g.ratePct) parts.push('攻速 +' + Math.round(g.ratePct * 100) + '%');
  if (g.rangePct) parts.push('射程 +' + Math.round(g.rangePct * 100) + '%');
  if (g.critPct) parts.push('暴擊 +' + Math.round(g.critPct * 100) + '%');
  if (g.traitDesc) parts.push('✨ ' + g.traitDesc);
  return parts.join(' · ') || '防禦塔裝備';
}

function initMarketTowerFilter() {
  const sel = $('mktTowerFilter');
  if (!sel || sel.options.length > 1) return;
  for (const tk of Object.keys(TOWER_DEFS || {})) {
    const opt = document.createElement('option');
    opt.value = tk;
    opt.textContent = (TOWER_DEFS[tk] && TOWER_DEFS[tk].name) || tk;
    sel.appendChild(opt);
  }
}

function showMarketBanner(text, isErr = false) {
  const el = $('mktBannerMsg');
  if (!el) return;
  if (!text) { el.classList.add('hidden'); el.textContent = ''; return; }
  el.textContent = text;
  el.classList.toggle('err', !!isErr);
  el.classList.remove('hidden');
}

function setMarketTab(tab) {
  marketTab = tab || 'browse';
  document.querySelectorAll('.mktTab').forEach((b) => b.classList.toggle('active', b.dataset.mkttab === marketTab));
  $('mktPaneBrowse')?.classList.toggle('hidden', marketTab !== 'browse');
  $('mktPaneSell')?.classList.toggle('hidden', marketTab !== 'sell');
  $('mktPaneMine')?.classList.toggle('hidden', marketTab !== 'mine');
  if (marketTab === 'browse') requestMarketBrowse();
  else send({ type: 'market_my_state' });
}

function requestMarketBrowse() {
  send({
    type: 'market_browse',
    itemKind: $('mktKindFilter')?.value || 'all',
    query: $('mktSearchInput')?.value || '',
    rarity: $('mktRarityFilter')?.value || 'all',
    towerType: $('mktTowerFilter')?.value || 'all',
    sort: $('mktSortSelect')?.value || 'price_asc',
  });
}

function refreshMarketData() {
  if (!marketOpen) return;
  requestMarketBrowse();
  send({ type: 'market_my_state' });
}

function openMarketModal(initialTab = 'browse', presetFilter = null) {
  if (hub.phase !== 'hub') {
    showToast('⚠️ 玩家市場僅限在主城安全島開啟', 3);
    return;
  }
  initMarketTowerFilter();
  if (presetFilter && typeof presetFilter === 'object') {
    if (presetFilter.kind && $('mktKindFilter')) $('mktKindFilter').value = presetFilter.kind;
    if (presetFilter.cat || presetFilter.kind) { const c = presetFilter.cat || presetFilter.kind; if (['all', 'magic_core', 'plant_core', 'core_material', 'boss_cosmetic'].includes(c)) mktBrowseCat = c; }
    if (presetFilter.tower && $('mktTowerFilter')) $('mktTowerFilter').value = presetFilter.tower;
    if (presetFilter.search !== undefined && $('mktSearchInput')) $('mktSearchInput').value = presetFilter.search;
    if (presetFilter.cat) { if ($('mktRarityFilter')) $('mktRarityFilter').value = 'all'; if (!presetFilter.tower && $('mktTowerFilter')) $('mktTowerFilter').value = 'all'; }
  }
  marketOpen = true;
  clearHeldButtons();
  keysClear();
  if (document.pointerLockElement) { suppressUnlockMenu = true; document.exitPointerLock(); }
  promptEl.classList.add('hidden');
  showMarketBanner('');
  updateMarketCoinUI();
  $('marketModal')?.classList.remove('hidden');
  setMarketTab(initialTab);
  if (mktCountdownTimer) clearInterval(mktCountdownTimer);
  mktCountdownTimer = setInterval(() => {
    if (!marketOpen) return;
    if (marketTab === 'mine' && mktMyState.myListings.some((l) => !l.isVisible)) {
      const now = Date.now();
      let becameVisible = false;
      for (const l of mktMyState.myListings) {
        const left = Math.max(0, Math.ceil((l.visibleAt - now) / 1000));
        if (!l.isVisible && left <= 0) { l.isVisible = true; becameVisible = true; }
        l.visibleInSec = left;
      }
      renderMarketMine();
      if (becameVisible) requestMarketBrowse();
    }
  }, 1000);
}

function closeMarketModal() {
  marketOpen = false;
  if (mktCountdownTimer) { clearInterval(mktCountdownTimer); mktCountdownTimer = null; }
  $('marketModal')?.classList.add('hidden');
}

function handleMarketBrowseResult(m) {
  mktBrowseListings = Array.isArray(m.listings) ? m.listings : [];
  if (m.marketStats && typeof m.marketStats === 'object') mktBrowseStats = m.marketStats;
  if (Array.isArray(m.recentMarketSales)) mktBrowseRecent = m.recentMarketSales;
  if (m.marketCoins !== undefined) meta.marketCoins = Math.max(0, Math.round(Number(m.marketCoins) || 0));
  if (m.pendingEarnings !== undefined) meta.pendingMarketEarnings = Math.max(0, Math.round(Number(m.pendingEarnings) || 0));
  updateMarketCoinUI();
  renderMarketBrowse();
}

function handleMarketMyStateResult(m) {
  mktMyState = {
    loggedIn: !!m.loggedIn,
    myListings: Array.isArray(m.myListings) ? m.myListings : [],
    pendingEarnings: Math.max(0, Math.round(Number(m.pendingEarnings) || 0)),
    saleLogs: Array.isArray(m.saleLogs) ? m.saleLogs : [],
    tradableItems: Array.isArray(m.tradableItems) ? m.tradableItems : [],
    canList: !!m.canList,
    listGateReason: m.listGateReason || '',
    taxRate: Number(m.taxRate) || 0.08,
    maxActiveListings: Number(m.maxActiveListings) || 15,
    marketStats: (m.marketStats && typeof m.marketStats === 'object') ? m.marketStats : {},
    recentMarketSales: Array.isArray(m.recentMarketSales) ? m.recentMarketSales : [],
  };
  if (m.marketCoins !== undefined) meta.marketCoins = Math.max(0, Math.round(Number(m.marketCoins) || 0));
  meta.pendingMarketEarnings = mktMyState.pendingEarnings;
  updateMarketCoinUI();
  renderMarketSell();
  renderMarketMine();
}

function mktCoinHtml() { return '<img class="px-ico mktCoinIco" src="/ui/icons/market_coin.png" alt="" />'; }
function mktStatKey(kind, itemKey) { return kind + '::' + itemKey; }
function mktItemIconSrc(kind, d) {
  d = d || {};
  if (kind === 'plant_core') { const wk = d.weaponKey || d.towerType; return wk && PLANT_WEAPON_DEFS[wk] ? '/ui/weapons/' + encodeURIComponent(wk) + '.png' : ''; }
  const k = d.key || String(d.itemKey || '').split(':')[0];
  return k ? '/ui/items/' + encodeURIComponent(k) + '.png' : '';
}
function mktIconBox(kind, d, count, size) {
  d = d || {};
  const rar = d.rarity || 'uncommon';
  const rc = (GEAR_RARITIES[rar] && GEAR_RARITIES[rar].color) || '#94a3b8';
  const src = mktItemIconSrc(kind, d);
  const cnt = (count !== undefined && count !== null && count !== '') ? '<span class="mktIcoCount">×' + esc(String(count)) + '</span>' : '';
  const img = src ? '<img class="mktIcoImg" src="' + src + '" alt="" draggable="false" onerror="this.style.display=\'none\';this.parentNode.classList.add(\'mktIcoMissing\')" />' : '';
  return '<span class="mktIcoBox rar-' + esc(rar) + '" style="--rc:' + rc + ';--isz:' + (size || 40) + 'px">' + img + '<span class="mktIcoFallback" aria-hidden="true"></span>' + cnt + '</span>';
}
function mktKindOfKey(kind, itemKey) { return kind; }
function mktSaleName(r) {
  if (r && r.name && !/^[a-z_]+$/.test(r.name)) return r.name;
  const base = String((r && r.itemKey) || '').split(':')[0];
  if (MKT_ITEM_NAMES[base]) return MKT_ITEM_NAMES[base];
  if (r && r.itemKind === 'plant_core' && PLANT_WEAPON_DEFS[base]) return PLANT_WEAPON_DEFS[base].name;
  return base || '物品';
}
function mktSaleIcon(r) {
  const base = String((r && r.itemKey) || '').split(':')[0];
  const rar = String((r && r.itemKey) || '').split(':')[1] || 'rare';
  const d = r.itemKind === 'plant_core' ? { weaponKey: base, rarity: rar } : { key: base, rarity: rar };
  return mktIconBox(r.itemKind, d, null, 32);
}
function mktCountCats(list, barId, active) {
  const bar = $(barId);
  if (!bar) return;
  const counts = { all: 0, magic_core: 0, plant_core: 0, core_material: 0, boss_cosmetic: 0 };
  for (const it of list) { counts.all++; if (counts[it.itemKind] !== undefined) counts[it.itemKind]++; }
  bar.querySelectorAll('[data-mktcatcount]').forEach((el) => { el.textContent = String(counts[el.dataset.mktcatcount] || 0); });
  bar.querySelectorAll('[data-mktcat]').forEach((b) => b.classList.toggle('active', b.dataset.mktcat === active));
}

function renderMarketBrowse() {
  const host = $('mktBrowseList');
  if (!host) return;
  const all = mktBrowseListings.filter((l) => l && l.itemKind !== 'tower_gear');
  mktCountCats(all, 'mktBrowseCatBar', mktBrowseCat);
  const list = mktBrowseCat === 'all' ? all : all.filter((l) => l.itemKind === mktBrowseCat);
  if (!list.length) {
    host.innerHTML = '<div class="mktEmptyHint" style="grid-column:1/-1">目前沒有符合條件的商品（或新上架商品正在 15～45 秒驗證中）</div>';
    return;
  }
  const myCoins = Math.max(0, Math.round(Number(meta.marketCoins) || 0));
  const coin = mktCoinHtml();
  host.innerHTML = list.map((l) => {
    const d = l.itemData || {};
    const rar = GEAR_RARITIES[d.rarity] || { name: d.rarity || '精良', color: '#94a3b8' };
    const stock = Math.max(1, Math.floor(Number(l.quantity) || 1));
    const unit = Math.max(0, Math.round(Number(l.unitPrice ?? l.price) || 0));
    const lvTxt = (d.level || 0) > 0 ? ' +' + d.level : '';
    let avgHtml = '<span class="mktAvgLine">近期均價：尚無成交</span>';
    if (l.recentAvgPrice !== null && l.recentAvgPrice !== undefined) {
      const diffPct = Math.round(((unit - l.recentAvgPrice) / Math.max(1, l.recentAvgPrice)) * 100);
      const cls = diffPct <= -8 ? 'cheap' : (diffPct >= 15 ? 'high' : 'fair');
      const tagTxt = diffPct <= -8 ? ('低於均價 ' + Math.abs(diffPct) + '%') : (diffPct >= 15 ? ('高於均價 +' + diffPct + '%') : '接近均價');
      avgHtml = '<span class="mktAvgLine">近期均價：<b>' + coin + ' ' + l.recentAvgPrice.toLocaleString() + '</b> <span class="mktFairTag ' + cls + '">' + tagTxt + '</span></span>';
    }
    let qty = Math.max(1, Math.min(stock, Math.floor(Number(mktBuyQty[l.id]) || 1)));
    mktBuyQty[l.id] = qty;
    const total = unit * qty;
    let actionHtml;
    if (l.isMine) actionHtml = '<span class="mktCountPill">我的商品</span>';
    else if (stock > 1) {
      actionHtml = '<div class="mktBuyBox">'
        + '<div class="mktBuyStepper">'
        + '<button type="button" class="mktStepBtn" data-mktstep="-1" data-mktlid="' + esc(l.id) + '" aria-label="減少">−</button>'
        + '<input type="number" class="mktBuyQtyInput" min="1" max="' + stock + '" step="1" value="' + qty + '" data-mktbuyqty="' + esc(l.id) + '" aria-label="購買數量" />'
        + '<button type="button" class="mktStepBtn" data-mktstep="1" data-mktlid="' + esc(l.id) + '" aria-label="增加">＋</button>'
        + '<button type="button" class="mktStepBtn mktStepAll" data-mktstep="all" data-mktlid="' + esc(l.id) + '">全部</button>'
        + '</div>'
        + '<div class="mktBuyTotal">總價 <b>' + coin + ' ' + total.toLocaleString() + '</b></div>'
        + '<button type="button" class="mktBtnPrimary" data-mktbuy="' + esc(l.id) + '"' + (myCoins < total ? ' disabled title="市場幣不足"' : '') + '>購買 ×' + qty + '</button>'
        + '</div>';
    } else {
      actionHtml = '<button type="button" class="mktBtnPrimary" data-mktbuy="' + esc(l.id) + '"' + (myCoins < unit ? ' disabled title="市場幣不足"' : '') + '>購買</button>';
    }
    const kindLbl = MKT_KIND_LABEL[l.itemKind] || '商品';
    const extra = l.itemKind === 'plant_core' && d.weaponKey && PLANT_WEAPON_DEFS[d.weaponKey] ? (' · ' + PLANT_WEAPON_DEFS[d.weaponKey].categoryName) : '';
    return '<div class="mktItemCard mktRowCard" data-mktcard="' + esc(l.id) + '">'
      + mktIconBox(l.itemKind, d, stock, 40)
      + '<div class="mktRowBody">'
      + '<div class="mktItemTop"><span class="mktItemName" style="color:' + rar.color + '">' + esc(d.name || '商品') + lvTxt + '</span><span class="mktRarityTag" style="color:' + rar.color + '">' + esc(rar.name) + '</span></div>'
      + '<div class="mktItemMeta">' + esc(kindLbl) + esc(extra) + ' · 庫存 ×' + stock + ' · 匿名掛單</div>'
      + avgHtml
      + '<div class="mktItemFoot"><span class="mktPriceTag">' + coin + ' ' + unit.toLocaleString() + '<small> ／個</small></span>' + actionHtml + '</div>'
      + '</div></div>';
  }).join('');
}

function mktSelectedSellItem() {
  const items = (mktMyState.tradableItems || []).filter((it) => it && it.itemKind !== 'tower_gear');
  return items.find((it) => (it.itemKind + '::' + it.itemId) === mktSelectedItemId || it.itemId === mktSelectedItemId) || null;
}
function mktSellMaxQty(sel) {
  if (!sel) return 1;
  if (!(sel.itemKind === 'magic_core' || sel.itemKind === 'core_material')) return 1;
  return Math.max(1, Math.floor(Number(sel.maxQty) || Number(sel.ownedQty) || 1));
}
function mktStatsFor(sel) {
  if (!sel) return null;
  const stats = mktMyState.marketStats || {};
  return stats[mktStatKey(sel.itemKind, sel.itemKey)] || null;
}
function mktTaxOf(price) {
  const p = Math.max(0, Math.round(Number(price) || 0));
  const tax = p > 0 ? Math.max(1, Math.ceil(p * (mktMyState.taxRate || 0.08))) : 0;
  return { tax, net: Math.max(0, p - tax) };
}
function setSellQty(v) {
  const sel = mktSelectedSellItem();
  const max = mktSellMaxQty(sel);
  let n = Math.floor(Number(v));
  if (!Number.isFinite(n)) n = 1;
  mktSellQty = Math.max(1, Math.min(max, n));
  if ($('mktQtyInput')) $('mktQtyInput').value = String(mktSellQty);
  if ($('mktQtySlider')) $('mktQtySlider').value = String(mktSellQty);
  updateSellTaxPreview();
}
function updateSellTaxPreview() {
  const input = $('mktPriceInput');
  const price = Math.max(0, Math.round(Number(input?.value) || 0));
  const sel = mktSelectedSellItem();
  const qty = sel ? Math.max(1, Math.min(mktSellMaxQty(sel), mktSellQty)) : 1;
  const one = mktTaxOf(price);
  const all = mktTaxOf(price * qty);
  if ($('mktTaxVal')) $('mktTaxVal').textContent = '-' + one.tax.toLocaleString();
  if ($('mktNetVal')) $('mktNetVal').textContent = one.net.toLocaleString();
  if ($('mktNetTotalVal')) $('mktNetTotalVal').textContent = all.net.toLocaleString();
  if ($('mktGrossTotalVal')) $('mktGrossTotalVal').textContent = (price * qty).toLocaleString();
}

function renderMarketHotSales(prevBox) {
  const rows = (mktMyState.recentMarketSales && mktMyState.recentMarketSales.length) ? mktMyState.recentMarketSales : mktBrowseRecent;
  const coin = mktCoinHtml();
  if (!rows || !rows.length) {
    prevBox.innerHTML = '<div class="mktHotHead">近期熱門成交</div><div class="mktEmptyHint">市場剛剛開張，還沒有成交紀錄。<br>從左側點選一件商品，就能開始上架囉！</div>';
    return;
  }
  prevBox.innerHTML = '<div class="mktHotHead">近期熱門成交</div><div class="mktHotList">' + rows.slice(0, 8).map((r) => {
    const dt = new Date(r.soldAt || Date.now());
    const tStr = String(dt.getMonth() + 1).padStart(2, '0') + '/' + String(dt.getDate()).padStart(2, '0') + ' ' + String(dt.getHours()).padStart(2, '0') + ':' + String(dt.getMinutes()).padStart(2, '0');
    return '<div class="mktHotRow">' + mktSaleIcon(r) + '<div class="mktHotInfo"><b>' + esc(mktSaleName(r)) + '</b><span>' + esc(MKT_KIND_LABEL[r.itemKind] || '') + ' · ' + tStr + '</span></div>'
      + '<div class="mktHotPrice"><b>' + coin + ' ' + Number(r.unitPrice || 0).toLocaleString() + '</b><span>×' + (r.qty || 1) + '</span></div></div>';
  }).join('') + '</div><div class="mktHotFoot">從左側點選一件商品即可上架</div>';
}

function renderMarketSell() {
  const gateEl = $('mktGateNotice');
  if (gateEl) {
    if (!mktMyState.canList) {
      gateEl.textContent = '🔒 ' + (mktMyState.listGateReason || '尚未達上架資格');
      gateEl.classList.remove('hidden');
    } else {
      gateEl.classList.add('hidden');
    }
  }
  const items = (mktMyState.tradableItems || []).filter((it) => it && it.itemKind !== 'tower_gear');
  mktCountCats(items, 'mktSellCatBar', mktSellCat);
  const shown = mktSellCat === 'all' ? items : items.filter((it) => it.itemKind === mktSellCat);
  if ($('mktTradableCount')) $('mktTradableCount').textContent = shown.length + ' 件';
  const stats = mktMyState.marketStats || {};
  const coin = mktCoinHtml();
  const grid = $('mktSellBagGrid');
  if (grid) {
    if (!shown.length) {
      grid.innerHTML = '<div class="mktEmptyHint" style="grid-column:1/-1">' + (items.length ? '這個分類目前沒有可上架的商品' : '背包中沒有可上架的種族魔核、未嵌星盤植核、核心素材或塔飾品') + '</div>';
    } else {
      grid.innerHTML = shown.map((it) => {
        const d = it.itemData || {};
        const rar = GEAR_RARITIES[d.rarity] || { name: '精良', color: '#94a3b8' };
        const lvTxt = (d.level || 0) > 0 ? ' +' + d.level : '';
        const uid = it.itemKind + '::' + it.itemId;
        const selCls = (uid === mktSelectedItemId || it.itemId === mktSelectedItemId) ? ' selected' : '';
        const owned = Math.max(1, Math.floor(Number(it.ownedQty) || 1));
        const st = stats[mktStatKey(it.itemKind, it.itemKey)];
        const badge = st && st.badge === 'shortage' ? '<span class="mktHeatBadge shortage">缺貨</span>' : (st && st.badge === 'hot' ? '<span class="mktHeatBadge hot">搶手</span>' : (!st ? '<span class="mktHeatBadge shortage">缺貨</span>' : ''));
        const low = st && st.lowestUnitPrice !== null && st.lowestUnitPrice !== undefined ? ('最低 ' + st.lowestUnitPrice) : '場上無貨';
        return '<button type="button" class="mktBagItem mktRowCard' + selCls + '" data-mktsellid="' + esc(uid) + '">' + badge
          + mktIconBox(it.itemKind, d, owned, 40)
          + '<span class="mktRowBody">'
          + '<b class="mktItemName" style="color:' + rar.color + '">' + esc(d.name || '商品') + lvTxt + '</b>'
          + '<span class="mktItemMeta">' + esc(MKT_KIND_LABEL[it.itemKind] || '') + ' · ' + esc(rar.name) + ' · 持有 ×' + owned + '</span>'
          + '<span class="mktBandMini">單價區間 ' + it.priceBand.min + '～' + it.priceBand.max + ' · ' + esc(low) + '</span>'
          + '</span></button>';
      }).join('');
    }
  }

  const sel = mktSelectedSellItem();
  const prevBox = $('mktSellPreviewBox');
  const ctrl = $('mktSellControls');
  if (!sel) {
    if (prevBox) renderMarketHotSales(prevBox);
    if (ctrl) ctrl.classList.add('hidden');
    if ($('mktConfirmListBtn')) $('mktConfirmListBtn').classList.add('hidden');
    return;
  }
  const d = sel.itemData || {};
  const rar = GEAR_RARITIES[d.rarity] || { name: '精良', color: '#94a3b8' };
  const lvTxt = (d.level || 0) > 0 ? ' +' + d.level : '';
  const maxQ = mktSellMaxQty(sel);
  const stackable = maxQ > 1 || sel.itemKind === 'magic_core' || sel.itemKind === 'core_material';
  if (mktSellQtyFor !== mktSelectedItemId) { mktSellQtyFor = mktSelectedItemId; mktSellQty = 1; }
  mktSellQty = Math.max(1, Math.min(maxQ, mktSellQty));
  if (prevBox) {
    prevBox.innerHTML = '<div class="mktPrevRow">' + mktIconBox(sel.itemKind, d, Math.max(1, Math.floor(Number(sel.ownedQty) || 1)), 40)
      + '<div><div style="font-weight:800;color:' + rar.color + '">' + esc(d.name || '商品') + lvTxt + ' (' + esc(rar.name) + ')</div>'
      + '<div style="font-size:12px;color:#cbd5e1;margin-top:3px">' + esc(MKT_KIND_LABEL[sel.itemKind] || '') + (d.desc ? ' · ' + esc(d.desc) : '') + '</div></div></div>';
  }
  if (ctrl) ctrl.classList.remove('hidden');
  if ($('mktConfirmListBtn')) $('mktConfirmListBtn').classList.remove('hidden');
  const qb = $('mktQtyBlock');
  if (qb) qb.classList.toggle('hidden', !stackable);
  if (!stackable) mktSellQty = 1;
  if ($('mktQtyOwned')) $('mktQtyOwned').textContent = '持有 ' + Math.max(1, Math.floor(Number(sel.ownedQty) || 1)) + (maxQ < (sel.ownedQty || 0) ? ('（單筆最多 ' + maxQ + '）') : '');
  for (const id of ['mktQtySlider', 'mktQtyInput']) { const el = $(id); if (el) { el.max = String(maxQ); el.value = String(mktSellQty); } }
  if ($('mktBandRange')) $('mktBandRange').innerHTML = sel.priceBand.min.toLocaleString() + ' ～ ' + sel.priceBand.max.toLocaleString() + ' ' + coin;
  const st = mktStatsFor(sel);
  const lowest = st && st.lowestUnitPrice !== null && st.lowestUnitPrice !== undefined ? st.lowestUnitPrice : null;
  const avg = st && st.avgUnitPrice !== null && st.avgUnitPrice !== undefined ? st.avgUnitPrice : (sel.recentAvgPrice ?? null);
  if ($('mktRefLowest')) $('mktRefLowest').innerHTML = lowest !== null ? (coin + ' ' + lowest.toLocaleString()) : '場上無貨';
  if ($('mktSellAvgPrice')) $('mktSellAvgPrice').innerHTML = avg !== null ? (coin + ' ' + avg.toLocaleString()) : '尚無成交紀錄';
  if ($('mktRefSupply')) $('mktRefSupply').textContent = ((st && st.activeSupply) || 0) + ' 個';
  document.querySelectorAll('[data-mktsmart]').forEach((b) => {
    const mode = b.dataset.mktsmart;
    const has = mode === 'avg' ? avg !== null : lowest !== null;
    b.disabled = !has;
    b.title = has ? '' : (mode === 'avg' ? '尚無成交紀錄' : '目前場上沒有此商品');
  });
  const input = $('mktPriceInput');
  if (input) {
    input.min = String(sel.priceBand.min);
    input.max = String(sel.priceBand.max);
    if (!input.value || Number(input.value) < sel.priceBand.min || Number(input.value) > sel.priceBand.max) {
      const sug = lowest !== null ? lowest : (avg !== null ? avg : Math.round((sel.priceBand.min + Math.min(sel.priceBand.max, sel.priceBand.min * 3)) / 2));
      input.value = String(Math.max(sel.priceBand.min, Math.min(sel.priceBand.max, sug)));
    }
  }
  if ($('mktConfirmListBtn')) $('mktConfirmListBtn').disabled = !mktMyState.canList;
  updateSellTaxPreview();
}

function renderMarketMine() {
  const pend = Math.max(0, Math.round(Number(mktMyState.pendingEarnings) || 0));
  if ($('mktPendingAmt')) $('mktPendingAmt').textContent = pend.toLocaleString();
  if ($('mktClaimBtn')) $('mktClaimBtn').disabled = pend <= 0 || !mktMyState.loggedIn;
  const coin = mktCoinHtml();

  const myListings = mktMyState.myListings || [];
  if ($('mktMyActiveCount')) $('mktMyActiveCount').textContent = myListings.length + ' / ' + (mktMyState.maxActiveListings || 15);
  const listEl = $('mktMyListings');
  if (listEl) {
    if (!myListings.length) {
      listEl.innerHTML = '<div class="mktEmptyHint">目前沒有架上商品</div>';
    } else {
      const now = Date.now();
      listEl.innerHTML = myListings.map((l) => {
        const d = l.itemData || {};
        const rar = GEAR_RARITIES[d.rarity] || { name: '精良', color: '#94a3b8' };
        const lvTxt = (d.level || 0) > 0 ? ' +' + d.level : '';
        const leftHrs = Math.max(1, Math.ceil((l.expiresAt - now) / 3600000));
        const stHtml = l.isVisible
          ? '<span class="mktStatusLive">公開販售中（剩約 ' + leftHrs + 'h）</span>'
          : '<span class="mktStatusWait">上架驗證中（剩 ' + Math.max(1, l.visibleInSec || 0) + 's）</span>';
        const rem = Math.max(1, Math.floor(Number(l.quantity) || 1));
        const init = Math.max(rem, Math.floor(Number(l.initialQuantity) || rem));
        const unit = Math.max(0, Math.round(Number(l.unitPrice ?? l.price) || 0));
        const qtyLine = init > 1 || rem > 1
          ? '<div class="mktMineQty">剩餘 ' + rem + ' / ' + init + ' · 單價 ' + unit.toLocaleString() + ' 幣 · 已售出 ' + Math.max(0, init - rem) + ' 件</div>'
          : '<div class="mktMineQty">單價 ' + unit.toLocaleString() + ' 幣</div>';
        return '<div class="mktMyRow">'
          + '<div style="display:flex;align-items:center;gap:8px;min-width:0">' + mktIconBox(l.itemKind, d, rem, 40) + '<div style="min-width:0"><b style="color:' + rar.color + '">' + esc(d.name || '商品') + lvTxt + '</b>' + qtyLine + '<div style="margin-top:2px">' + stHtml + '</div></div></div>'
          + '<div style="display:flex;align-items:center;gap:8px"><b style="color:#fde047;white-space:nowrap">' + coin + ' ' + unit.toLocaleString() + '</b><button type="button" class="mktBtnDanger" data-mktcancel="' + esc(l.id) + '">下架取回</button></div>'
          + '</div>';
      }).join('');
    }
  }

  const logs = mktMyState.saleLogs || [];
  const logEl = $('mktSaleLogs');
  if (logEl) {
    if (!logs.length) {
      logEl.innerHTML = '<div class="mktEmptyHint">尚無近期賣出成交紀錄</div>';
    } else {
      logEl.innerHTML = logs.map((lg) => {
        const rar = GEAR_RARITIES[lg.rarity] || { color: '#e2e8f0' };
        const lvTxt = (lg.level || 0) > 0 ? ' +' + lg.level : '';
        const dt = new Date(lg.soldAt || Date.now());
        const tStr = String(dt.getMonth() + 1).padStart(2, '0') + '/' + String(dt.getDate()).padStart(2, '0') + ' ' + String(dt.getHours()).padStart(2, '0') + ':' + String(dt.getMinutes()).padStart(2, '0');
        const q = Math.max(1, Math.floor(Number(lg.qty) || 1));
        const qTxt = q > 1 ? ('買家買了 ' + q + ' 件 · ') : '';
        return '<div class="mktLogRow">'
          + '<div><b style="color:' + rar.color + '">' + esc(lg.itemName || '物品') + lvTxt + '</b><div style="font-size:11px;color:#94a3b8">' + tStr + ' · ' + qTxt + '成交 ' + lg.grossPrice + '（稅 -' + lg.tax + '）</div></div>'
          + '<b style="color:#6ee7b7">+' + lg.netPayout.toLocaleString() + ' ' + coin + '</b>'
          + '</div>';
      }).join('');
    }
  }
}

// 綁定 3D 個人資料版面與玩家市場介面事件
initProfileUI({
  onPinMedals: (pinnedMedals) => {
    send({ type: 'pin_medals', pinnedMedals });
  },
  onClose: closePlayerProfile,
  onTowerTech: (action, towerType, nodeId) => {
    if (action === 'reset') send({ type: 'reset_tower_tech_tree', towerType });
    else send({ type: 'upgrade_tower_tech_node', towerType, nodeId });
  },
});
$('hudProfileBtn')?.addEventListener('click', () => { audio.playSfx('uiClick'); requestMyProfile('overview'); });
const plantCoreUI = createPlantCoreUI({
  getState: () => ({
    phase: hub.phase,
    materials: meta.materials || {},
    magicCores: meta.magicCores || {},
    corePity: meta.corePity || 0,
    plantCores: meta.plantCores || [],
    equippedPlantCoreId: meta.equippedPlantCoreId || '',
    towerPlantCores: meta.towerPlantCores || {},
    bossCosmetics: meta.bossCosmetics || { owned: {}, equipped: {} },
    towerLoadout: meta.towerLoadout || [],
    smithDiscount: computeTechBonuses(meta.techTree).smithDiscount || 0,
    appraiseChance: computeTechBonuses(meta.techTree).appraiseChance || 0,
  }),
  send: (obj) => send(obj),
  openMarket: (tab, filter) => openMarketModal(tab, filter),
  openTowerTechWithCore: (towerType, coreId) => {
    lobbyStation = 'tactics';
    tacTechViewTower = towerType;
    tacTechCatFilter = 'all';
    tacTechSelNode = null;
    tacTechSocketPickerOpen = false;
    openLobby({ fromGame: true, tab: 'tower_tech' });
    const tpc = normalizeTowerPlantCores(meta.towerPlantCores, meta.plantCores || [], meta.equippedPlantCoreId || '');
    if (coreId && tpc[towerType] !== coreId) {
      send({ type: 'plant_core_socket', towerType, coreId });
    }
  },
  playClick: () => audio.playSfx('uiClick'),
  showToast: (txt, sec) => showToast(txt, sec),
});
$('hudPlantCoreBtn')?.addEventListener('click', () => { audio.playSfx('uiClick'); plantCoreUI.open('starup'); });
$('mktKindFilter')?.addEventListener('change', () => { refreshMarketData(); });
$('hudMarketBtn')?.addEventListener('click', () => { audio.playSfx('uiClick'); openMarketModal('browse'); });
$('mktCloseBtn')?.addEventListener('click', closeMarketModal);
$('marketModal')?.addEventListener('click', (e) => { if (e.target === $('marketModal')) closeMarketModal(); });
document.querySelectorAll('.mktTab').forEach((btn) => {
  btn.addEventListener('click', () => { audio.playSfx('uiClick'); showMarketBanner(''); setMarketTab(btn.dataset.mkttab); });
});
$('mktRefreshBtn')?.addEventListener('click', () => { audio.playSfx('uiClick'); requestMarketBrowse(); });
$('mktSearchInput')?.addEventListener('input', () => requestMarketBrowse());
$('mktRarityFilter')?.addEventListener('change', () => requestMarketBrowse());
$('mktTowerFilter')?.addEventListener('change', () => requestMarketBrowse());
$('mktSortSelect')?.addEventListener('change', () => requestMarketBrowse());
$('mktBrowseList')?.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-mktbuy]');
  if (!btn) return;
  const lid = btn.dataset.mktbuy;
  if (!lid) return;
  send({ type: 'market_buy_listing', listingId: lid, buyQty: Math.max(1, Math.floor(Number(mktBuyQty[lid]) || 1)) });
});
$('mktBrowseList')?.addEventListener('click', (e) => {
  const sb = e.target.closest('[data-mktstep]');
  if (!sb) return;
  const lid = sb.dataset.mktlid;
  const l = mktBrowseListings.find((x) => x.id === lid);
  if (!l) return;
  const stock = Math.max(1, Math.floor(Number(l.quantity) || 1));
  const cur = Math.max(1, Math.floor(Number(mktBuyQty[lid]) || 1));
  const mode = sb.dataset.mktstep;
  mktBuyQty[lid] = mode === 'all' ? stock : Math.max(1, Math.min(stock, cur + Number(mode)));
  renderMarketBrowse();
});
$('mktBrowseList')?.addEventListener('change', (e) => {
  const inp = e.target.closest('[data-mktbuyqty]');
  if (!inp) return;
  const lid = inp.dataset.mktbuyqty;
  const l = mktBrowseListings.find((x) => x.id === lid);
  const stock = l ? Math.max(1, Math.floor(Number(l.quantity) || 1)) : 1;
  mktBuyQty[lid] = Math.max(1, Math.min(stock, Math.floor(Number(inp.value) || 1)));
  renderMarketBrowse();
});
$('mktBrowseCatBar')?.addEventListener('click', (e) => {
  const b = e.target.closest('[data-mktcat]');
  if (!b) return;
  audio.playSfx('uiClick');
  mktBrowseCat = b.dataset.mktcat || 'all';
  renderMarketBrowse();
});
$('mktSellCatBar')?.addEventListener('click', (e) => {
  const b = e.target.closest('[data-mktcat]');
  if (!b) return;
  audio.playSfx('uiClick');
  mktSellCat = b.dataset.mktcat || 'all';
  renderMarketSell();
});
$('mktQtySlider')?.addEventListener('input', (e) => setSellQty(e.target.value));
$('mktQtyInput')?.addEventListener('input', (e) => setSellQty(e.target.value));
$('mktQtyBlock')?.addEventListener('click', (e) => {
  const b = e.target.closest('[data-mktqty]');
  if (!b) return;
  const max = mktSellMaxQty(mktSelectedSellItem());
  const m = b.dataset.mktqty;
  setSellQty(m === 'all' ? max : (m === 'half' ? Math.max(1, Math.floor(max / 2)) : Number(m)));
});
$('mktRefBar')?.addEventListener('click', (e) => {
  const b = e.target.closest('[data-mktsmart]');
  if (!b || b.disabled) return;
  const sel = mktSelectedSellItem();
  if (!sel) return;
  const st = mktStatsFor(sel);
  const lowest = st && st.lowestUnitPrice !== null && st.lowestUnitPrice !== undefined ? st.lowestUnitPrice : null;
  const avg = st && st.avgUnitPrice !== null && st.avgUnitPrice !== undefined ? st.avgUnitPrice : (sel.recentAvgPrice ?? null);
  let v = null;
  if (b.dataset.mktsmart === 'under' && lowest !== null) v = lowest - 1;
  if (b.dataset.mktsmart === 'lowest' && lowest !== null) v = lowest;
  if (b.dataset.mktsmart === 'avg' && avg !== null) v = avg;
  if (v === null) return;
  v = Math.max(sel.priceBand.min, Math.min(sel.priceBand.max, Math.round(v)));
  if ($('mktPriceInput')) $('mktPriceInput').value = String(v);
  updateSellTaxPreview();
});
$('mktSellBagGrid')?.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-mktsellid]');
  if (!btn) return;
  mktSelectedItemId = btn.dataset.mktsellid || '';
  mktSellQty = 1;
  mktSellQtyFor = mktSelectedItemId;
  if ($('mktPriceInput')) $('mktPriceInput').value = '';
  renderMarketSell();
});
$('mktPriceInput')?.addEventListener('input', updateSellTaxPreview);
$('mktConfirmListBtn')?.addEventListener('click', () => {
  if (!mktSelectedItemId) return;
  const price = Math.round(Number($('mktPriceInput')?.value) || 0);
  const selItem = (mktMyState.tradableItems || []).find((it) => (it.itemKind + '::' + it.itemId) === mktSelectedItemId || it.itemId === mktSelectedItemId);
  send({ type: 'market_list_item', itemKind: (selItem && selItem.itemKind) || '', itemId: (selItem && selItem.itemId) || mktSelectedItemId, quantity: Math.max(1, Math.min(mktSellMaxQty(selItem), mktSellQty)), price, unitPrice: price });
});
$('mktMyListings')?.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-mktcancel]');
  if (!btn) return;
  send({ type: 'market_cancel_listing', listingId: btn.dataset.mktcancel });
});
$('mktClaimBtn')?.addEventListener('click', () => {
  send({ type: 'market_claim_earnings' });
});

if (params.get('debug') === '1') {
  window.__voxelProfile = {
    openSelf: (tab = 'overview') => requestMyProfile(tab),
    openStation: (s) => openStation(s),
    openMarket: (tab = 'browse') => openMarketModal(tab),
    openPlantCores: (tab = 'identify') => plantCoreUI.open(tab),
    setTab: (tab) => { setProfileTab(tab); if (inspectedProfile) showProfileModal(inspectedProfile, tab); },
    showBanner: (item) => showAchievementBanner(item),
    showMastery: (info) => showMasteryBanner(info),
    pinMedals: (ids) => send({ type: 'pin_medals', pinnedMedals: ids }),
    sendRaw: (obj) => send(obj),
    playSfx: (name, opts) => audio.playSfx(name, opts),
  };
}

stageIntro = createStageIntro({
  scene,
  audio,
  burst,
  addCameraShake,
  tileToWorld,
  getCorePos: () => CORE_POS,
  getBaseGroups: () => [tileInstGroup, foamGroup, coreRoot].filter(Boolean),
  getWaveGroups: () => [canyonGroup, solidPillarGroup, decorGroup, biomeLandmarkGroup, mapMechGroup].filter(Boolean),
  getMonsterCrystalViews: () => monsterCrystalViews,
  getMapState: () => mapState,
  getDesiredCamera: () => computeDesiredCamera(),
  onComplete: () => {
    updateMapHud();
    startPathReveal();
    playSpawnerAwakeSfx();
  },
});
if ($('stageIntroSkipBtn')) {
  $('stageIntroSkipBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    if (stageIntro && stageIntro.isActive()) stageIntro.skip();
  });
}

var merchantView = { root: null, body: null, bag: null, label: null, prompt: null, arrow: null, shop: null,
  active: false, x: 0, z: 0, yaw: 0, tx: 0, tz: 0, moving: false, paused: false, seq: 0, flashUntil: 0, flashSeen: 0,
  shopOpen: false, shopData: null, walkPhase: 0, lastGold: 0 };
tick(); // 所有主城 / 關卡狀態初始化完成後才開始渲染迴圈
initShopOverlays();
if (params.get('debug') === '1') window.__voxelTest = { merchant: () => ({ view: merchantView, camera }), coins: () => getCoinView().debug(), setVfx: (v) => { settings.vfxLevel = v; syncVfxBodyClasses(); }, me: () => me, hitFeel: () => ({ hitstopLeft, camShake, sparksActive: hitSparks.filter((p) => p.active).length, sparkPool: hitSparks.length, bitsActive: voxelBits.filter((b) => b.active).length, bitPool: voxelBits.length, flashing: [...mobViews.values()].filter((mv) => mv.hitFlash > 0).length }), send: (o) => send(o), openLobby: (st, tab) => { lobbyStation = st || 'blacksmith'; openLobby({ fromGame: true, tab: tab || 'gear' }); applyStationTabs(); setLobbyTab(tab || 'gear'); renderLobby(); }, closeLobby: () => closeLobbyToGame(), openTower: (id) => { const tv = towerViews.get(id); if (tv) openTowerInspector(tv); }, closeTower: () => closeTowerInspector(), towers: () => [...towerViews.values()].map((tv) => ({ id: tv.id, type: tv.type, level: tv.level, branch: tv.branch, branchChoices: tv.branchChoices })), jets: () => jetViews.size, pods: () => podViews.size, comboLinks: () => comboLinkActiveCount, comboStats: () => gs.comboStats || {}, triggerComboFx: (fx) => handleGearFx(fx), setCam: (yaw, pitch, dist) => { if (yaw !== null && yaw !== undefined) camYaw = yaw; if (pitch !== null && pitch !== undefined) camPitch = pitch; if (dist) { camDistTarget = dist; camDistCur = dist; } orbitYawCur = 0; orbitPitchCur = 0; }, islandFx: () => ({ unlocked: gs.unlockedIslands, pathIds: [...mobPathIds], pathLens: mobPaths.map((p) => p.length), paths: mobPaths.map((p) => p.map((q) => [q.x, q.z])), lines: islandPathLineCount, groupVisible: islandPathGroup.visible, opacity: +islandPathOpacity.toFixed(2), children: islandPathGroup.children.length, anims: islandSpawnAnims.map((a) => ({ id: a.id, t: +a.t.toFixed(2), y: +a.view.root.position.y.toFixed(2), beam: +a.beamMat.opacity.toFixed(2) })), animCount: islandSpawnAnimCount, deferred: [...islandSpawnDeferred], fxInScene: islandSpawnAnims.length, hiddenTiles: islandRiseHidden.size, banner: (() => { const el = document.getElementById('islandSpawnBanner'); return el ? { hidden: el.classList.contains('hidden'), text: el.textContent, rect: (() => { const r = el.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); })() } : null; })(), hub: hubActive() }), pathRibbon: () => ({ hasRibbon: false, state: pathRevealState, freePathCount: freePathTiles.size, freePathHidden: freePathHidden.size, freePathTiles: [...freePathTiles], freePathOrder: [...freePathOrder], introActive: !!(stageIntro && stageIntro.isActive()), sfxOk: pathRevealSfxOk, reveals: pathRevealCount, paths: mobPaths.map((p) => p.map((q) => [Math.round(q.x / 2), Math.round(q.z / 2)])) }), crystals: () => [...monsterCrystalViews.values()].map((v) => ({ id: v.id, x: v.root.position.x, y: +v.root.position.y.toFixed(2), z: v.root.position.z, visible: v.root.visible })), islands: () => MONSTER_ISLANDS.map((m) => ({ id: m.id, gx: m.tile.gx, gz: m.tile.gz, label: m.label })), stageIntro, audio, shop3dApi, setShopSubTab, setPreviewSkin: (id) => { previewSkinId = id; previewMountId = ''; renderLobby(); syncShopTurntable(); }, setPreviewMount: (id) => { previewMountId = id; renderLobby(); syncShopTurntable(); },  getPillars: () => solidPillars.map((p) => ({ ...p, bounds: pillarBounds(p) })), getPillarMeshCount: () => solidPillarGroup.children.length, getLandmarkSeed: () => hub.landmarkSeed, playerTiles: () => [...playerTiles], mazeStones: () => [...mazeStones], mazeStoneMeshCount: () => mazeStoneMeshes.size, nativeTiles: () => [...nativeTiles], stoneGhostState: () => ({ visible: stoneGhost.visible, mode: ghostStoneMode, valid: ghostValid, reason: ghostRejectReason, color: stoneGhostOutline.material.color.getHexString(), cell: ghostCell }), floorQuota: () => ({ quota: gs.floorQuota, max: gs.floorQuotaMax }), placeTile: (gx, gz) => ws && ws.readyState === 1 && ws.send(JSON.stringify({ type: 'place_tile', gx, gz })), removeTile: (gx, gz) => ws && ws.readyState === 1 && ws.send(JSON.stringify({ type: 'remove_tile', gx, gz })), placeTower: (x, z, towerType) => ws && ws.readyState === 1 && ws.send(JSON.stringify({ type: 'place_tower', x, z, towerType })), moveTest: (x, z) => { me.pos.x = x; me.pos.z = z; const c = resolvePillarCollision(me.pos.x, me.pos.z, 0.55, solidPillars, me.pos.y); me.pos.x = c.x; me.pos.z = c.z; return c; }, setBuildMode, setBuildType: (t) => { buildType = t; updateBuildBar(); updateGhost(); }, applyBiome, upsertMob, syncTowers, openTowerInspector, closeTowerInspector, setInspectorTab: (tb) => { inspectorTab = tb; renderTowerInspector(); }, towerViews, mobViews, scene, countMinerBeams, clearAllMinerBeams, openLobby, openStation, camera, me, avatar: () => avatar, getCamYaw: () => camYaw, orbitState: () => ({ orbitYaw, orbitPitch, orbitYawCur, orbitPitchCur, orbitActive, orbitPending, camDistCur, camDistTarget, locked, camPitch, meYaw: me.yaw, phase: hub.phase }), setCamYaw: (y) => { camYaw = y; }, forwardFlat, useClassSkill, spawnSlashArc, getSlashArcs: () => fxArcs, send, THREE, simulatePointerUnlock: () => { locked = true; document.dispatchEvent(new Event('pointerlockchange')); }, openSeedPanel: () => openSeedPanel(), isSeedPanelOpen: () => seedPanelOpen };
if (params.get('debug') === '1') window.__voxelHub = () => ({ phase: hub.phase, stage: hub.stage, biome: currentBiome, weather: weather.kind, weatherVisible: weather.pts.visible, npcVisible: hubGroup.visible, stations: hubStations.length, islands: [...monsterCrystalViews.values()].map((v) => v.root.visible), monsterTiles: monsterTiles.size, tiles: tileMeshes.size, chest: !!victoryChest, skyTop: skyDome.material.uniforms.topColor.value.getHexString(), sea: seaMesh ? seaMesh.material.color.getHexString() + '/' + seaMesh.material.emissive.getHexString() : null, fog: scene.fog.color.getHexString(), result: !$('stageResult').classList.contains('hidden') });

// ---------- 裝備共鳴徽章 ----------
function synergyHtml(gears, towerType) {
  const syn = computeGearSynergies(gears || [], towerType);
  let h = '<div class="synergyBox">';
  if (syn.active.length) h += syn.active.map((a) => '<span class="synBadge' + (a.pair ? ' pair' : '') + '" title="' + esc(a.desc) + '">' + a.icon + ' ' + esc(a.name) + '</span>').join('');
  else h += '<span class="synNone">尚未觸發裝備共鳴（指定 2 件專屬觸發兩件配合；不同 3 件組合觸發對應三件套變化）</span>';
  h += syn.hints.map((x) => '<span class="synHint">' + esc(x.text) + '</span>').join('');
  return h + '</div>';
}

// ---------- 鐵匠鋪 3 合 1 合成升階 ----------
let gearMode = 'equip';
let fuseSel = [];
let fuseResult = null;
function fusionCandidates() {
  const bag = normalizeTowerGearBag(meta.towerGearBag);
  const eq = normalizeTowerGearEquipped(meta.towerGearEquipped, bag);
  return { bag, eq, free: bag.filter((g) => !g.locked && !findGearEquippedTower(eq, g.id)) };
}
function pruneFuseSel() {
  const { bag } = fusionCandidates();
  fuseSel = fuseSel.filter((id) => bag.some((g) => g.id === id)).slice(0, 3);
}
function renderFusionPanel() {
  const panel = $('gearFusionPanel');
  if (!panel) return;
  for (const b of lobbyEl.querySelectorAll('button[data-gearmode]')) b.classList.toggle('active', b.dataset.gearmode === gearMode);
  const fuse = gearMode === 'fuse';
  panel.classList.toggle('hidden', !fuse);
  $('gearTowerTabs').classList.toggle('hidden', fuse);
  const ws = lobbyEl.querySelector('.gearWorkspace');
  if (ws) ws.classList.toggle('hidden', fuse);
  if (!fuse) return;
  pruneFuseSel();
  const { bag } = fusionCandidates();
  const items = fuseSel.map((id) => bag.find((g) => g.id === id)).filter(Boolean);
  let slots = '';
  for (let i = 0; i < 3; i++) {
    const g = items[i];
    if (g) {
      const r = GEAR_RARITIES[g.rarity] || GEAR_RARITIES.uncommon;
      const tpl = GEAR_TEMPLATES[g.templateId] || {};
      slots += '<div class="fuseSlot filled" data-fuseunpick="' + esc(g.id) + '" style="border-color:' + r.color + '" title="點擊取下"><div style="font-size:24px">' + (tpl.icon || '⚙') + '</div><b style="color:' + r.color + '">' + esc(g.name || (GEAR_TEMPLATES[g.templateId] && GEAR_TEMPLATES[g.templateId].name) || g.templateId) + (g.level ? ' +' + g.level : '') + '</b><small>點擊取下</small></div>';
    } else slots += '<div class="fuseSlot">合成槽 ' + (i + 1) + '<br><small>點下方未裝備的裝備放入</small></div>';
  }
  const same = items.length === 3 && items.every((g) => g.rarity === items[0].rarity);
  const next = same ? nextGearRarity(items[0].rarity) : null;
  let preview;
  if (items.length < 3) preview = '請放入 3 件「同品質」且未裝備的防禦塔裝備（目前 ' + items.length + '/3）';
  else if (!same) preview = '3 件裝備品質不同，無法合成';
  else if (!next) preview = '神話裝備已是最高品質，無法再合成升階';
  else preview = '3 件 ' + GEAR_RARITIES[items[0].rarity].name + ' → 1 件 ' + GEAR_RARITIES[next].name + '（若 2 件以上同類型，75% 保留該類型）';
  const canFuse = items.length === 3 && same && !!next && !lobbyBusy;
  let res = '';
  if (fuseResult && fuseResult.gear) {
    const g = fuseResult.gear;
    const r = GEAR_RARITIES[g.rarity] || GEAR_RARITIES.uncommon;
    const tpl = GEAR_TEMPLATES[g.templateId] || {};
    res = '<div class="fuseResult" style="border-color:' + r.color + '"><div>✨ 合成成功！' + esc(GEAR_RARITIES[fuseResult.from]?.name || '') + ' → ' + esc(r.name) + '</div><div class="frIco">' + (tpl.icon || '⚙') + '</div><b style="color:' + r.color + ';font-size:18px">' + esc(g.name || (GEAR_TEMPLATES[g.templateId] && GEAR_TEMPLATES[g.templateId].name) || g.templateId) + '</b>' + (fuseResult.refund ? '<div class="small">💎 已退還材料強化鑽石的 50%：+' + fuseResult.refund + '💎</div>' : '') + '<div class="small">已存入防禦塔裝備庫</div></div>';
  }
  panel.innerHTML = '<div class="gearSecTitle">✨ 3 合 1 合成升階：3 件同品質未裝備的裝備 → 1 件高一階品質裝備</div>'
    + '<div class="fuseSlots">' + slots + '<div class="fuseArrow">➜</div><div class="fuseSlot"' + (next ? ' style="border-color:' + GEAR_RARITIES[next].color + '"' : '') + '>' + (next ? '<b style="color:' + GEAR_RARITIES[next].color + '">？ ' + GEAR_RARITIES[next].name + '裝備</b>' : '<small>合成結果</small>') + '</div></div>'
    + '<div class="fusePreview">' + esc(preview) + '</div>'
    + '<div class="fuseBtns"><button type="button" data-fuse="go"' + (canFuse ? '' : ' disabled') + '>✨ 立即合成</button>'
    + '<button type="button" class="alt" data-fuse="quick"' + (lobbyBusy ? ' disabled' : '') + '>⚡ 快速填入 3 件最低階</button>'
    + '<button type="button" class="alt" data-fuse="clear"' + (fuseSel.length ? '' : ' disabled') + '>清空</button></div>'
    + res;
}
function quickFillFusion() {
  const { free } = fusionCandidates();
  for (const rid of ['uncommon', 'rare', 'epic', 'legendary']) {
    const list = free.filter((g) => g.rarity === rid).sort((a, b) => (a.level || 0) - (b.level || 0));
    if (list.length >= 3) { fuseSel = list.slice(0, 3).map((g) => g.id); fuseResult = null; $('lobbyErr').textContent = ''; renderLobbyGearPane(); return; }
  }
  $('lobbyErr').textContent = '沒有 3 件同品質（神話以下）且未裝備的裝備可合成';
}
async function doFusion() {
  pruneFuseSel();
  if (fuseSel.length !== 3) return;
  const ids = [...fuseSel];
  fuseResult = null;
  if (authToken) {
    await lobbyAction('gear', { action: 'fuse', gearIds: ids });
  } else if (hasJoined && ws && ws.readyState === 1) {
    lobbyBusy = true; renderLobby();
    send({ type: 'fuse_tower_gear', gearIds: ids });
    await new Promise((res) => setTimeout(res, 220));
    lobbyBusy = false;
  }
  if (lastFuseResult) { fuseResult = lastFuseResult; lastFuseResult = null; fuseSel = []; audio.playSfx('socketCore', { level: 3 }); }
  renderLobby();
}
let lastFuseResult = null;

// ---------- 聊天系統（Enter 開啟打字輸入） ----------
const chatHistory = [];
function openChatInput() {
  const box = $('chatBox'), wrap = $('chatInputWrap'), inp = $('chatInput');
  if (!box || !wrap || !inp) return;
  box.classList.remove('hidden');
  wrap.classList.remove('hidden');
  for (const k in keys) keys[k] = false;
  if (document.pointerLockElement) { try { document.exitPointerLock(); } catch {} }
  setTimeout(() => inp.focus(), 0);
}
function closeChatInput() {
  const wrap = $('chatInputWrap'), inp = $('chatInput');
  if (inp) { inp.value = ''; inp.blur(); }
  if (wrap) wrap.classList.add('hidden');
}
function appendChatLine(m) {
  const box = $('chatBox'), log = $('chatLog');
  if (!box || !log) return;
  box.classList.remove('hidden');
  chatHistory.push(m);
  if (chatHistory.length > 30) chatHistory.shift();
  const col = validPlayerColor(m.color) || '#38bdf8';
  const row = document.createElement('div');
  row.className = 'chatLine';
  row.style.borderLeftColor = col;
  row.innerHTML = m.system ? esc(m.text || '') : ('<b style="color:' + col + '">' + esc(m.name || '玩家') + ':</b>' + esc(m.text || ''));
  log.appendChild(row);
  while (log.children.length > 30) log.removeChild(log.firstChild);
  log.scrollTop = log.scrollHeight;
}
if ($('chatInput')) {
  $('chatInput').addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') {
      e.preventDefault();
      const text = $('chatInput').value.trim();
      if (text && ws && ws.readyState === 1) send({ type: 'chat', text });
      closeChatInput();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closeChatInput();
    }
  });
}

// ---------- 系統郵件箱（領取管理員發放的獎品） ----------
function updateMailBadges() {
  const list = Array.isArray(meta.mailbox) ? meta.mailbox : [];
  const unclaimed = list.filter((m) => !m.claimed).length;
  for (const id of ['mailTabBadge', 'hudMailBadge']) {
    const el = $(id);
    if (!el) continue;
    el.textContent = String(unclaimed);
    el.classList.toggle('hidden', unclaimed <= 0);
  }
  const hudBtn = $('hudMailBtn');
  if (hudBtn) hudBtn.classList.toggle('hidden', !hasJoined);
}
function formatMailRewards(rw) {
  if (!rw || typeof rw !== 'object') return [];
  const out = [];
  if (rw.diamonds > 0) out.push('💎 ' + rw.diamonds + ' 鑽石');
  if (Array.isArray(rw.skins)) for (const s of rw.skins) out.push('🎨 造型：' + (SKINS[s]?.name || s));
  if (Array.isArray(rw.mounts)) for (const mt of rw.mounts) out.push((MOUNTS[mt]?.icon || '🦅') + ' 坐騎：' + (MOUNTS[mt]?.name || mt));
  if (Array.isArray(rw.gears)) for (const g of rw.gears) {
    const r = GEAR_RARITIES[g.rarity] || GEAR_RARITIES.rare;
    const t = GEAR_TEMPLATES[g.templateId];
    out.push((t?.icon || '⚙') + ' ' + r.name + '·' + (t?.name || g.templateId) + (g.level ? ' +' + g.level : ''));
  }
  return out;
}
function renderMailPane() {
  updateMailBadges();
  const listEl = $('mailList'), allBtn = $('mailClaimAllBtn');
  if (!listEl) return;
  if (!authToken) {
    listEl.innerHTML = '<div class="gearEmpty">請先登入帳號才能查看與領取系統郵件。</div>';
    if (allBtn) allBtn.disabled = true;
    return;
  }
  const box = Array.isArray(meta.mailbox) ? meta.mailbox : [];
  const unclaimed = box.filter((m) => !m.claimed).length;
  if (allBtn) allBtn.disabled = unclaimed === 0 || lobbyBusy;
  if (!box.length) {
    listEl.innerHTML = '<div class="gearEmpty">目前沒有任何系統郵件。</div>';
    return;
  }
  listEl.innerHTML = box.map((m) => {
    const pills = formatMailRewards(m.rewards).map((t) => '<span class="mailRwPill">' + esc(t) + '</span>').join('');
    const dtStr = m.createdAt ? new Date(m.createdAt).toLocaleString('zh-TW', { hour12: false }) : '';
    return '<div class="mailCard' + (m.claimed ? '' : ' unclaimed') + '">'
      + '<div class="mailCardTop"><b>' + esc(m.title || '系統郵件') + '</b><small>' + esc(m.from || '系統') + (dtStr ? ' · ' + esc(dtStr) : '') + '</small></div>'
      + (m.body ? '<div class="mailCardBody">' + esc(m.body) + '</div>' : '')
      + (pills ? '<div class="mailRewards">' + pills + '</div>' : '')
      + '<div class="mailFoot">'
      + (m.claimed
        ? '<button type="button" class="mailClaimBtn" disabled>✅ 已領取</button>'
        : '<button type="button" class="mailClaimBtn" data-claimmail="' + esc(m.id) + '"' + (lobbyBusy ? ' disabled' : '') + '>🎁 領取獎品</button>')
      + '</div></div>';
  }).join('');
}
async function claimMail(mailId, claimAll = false) {
  if (!authToken || lobbyBusy) return;
  lobbyBusy = true; $('lobbyErr').textContent = ''; renderMailPane();
  try {
    const r = await fetch('/api/mail/claim', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + authToken },
      body: JSON.stringify({ token: authToken, mailId, claimAll }),
    });
    const d = await r.json().catch(() => ({}));
    if (d.profile) { lobbyProfile = { ...(lobbyProfile || {}), ...d.profile }; applyMeta(d.profile); }
    if (!d.ok) $('lobbyErr').textContent = d.error || '領取失敗';
    else { audio.playSfx('victory'); showToast('🎁 已領取 ' + (d.claimedCount || 1) + ' 封郵件獎品！', 4); }
  } catch { $('lobbyErr').textContent = '無法連線到伺服器'; }
  finally { lobbyBusy = false; renderLobby(); }
}
async function convertLegacyGearRandom(gid) {
  if (lobbyBusy || !authToken) { if (!authToken) $('lobbyErr').textContent = '請先登入帳號才能轉換裝備'; return; }
  lobbyBusy = true; $('lobbyErr').textContent = '';
  renderLobby();
  try {
    const r = await fetch('/api/meta/convert_legacy_gear', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + authToken }, body: JSON.stringify({ token: authToken, gearId: gid }) });
    let d = {};
    try { d = await r.json(); } catch {}
    if (d.ok && d.profile) {
      lobbyProfile = { ...(lobbyProfile || {}), ...d.profile }; applyMeta(d.profile);
      const tpl = d.converted && GEAR_TEMPLATES[d.converted.templateId];
      const tk = tpl && tpl.towerType && TOWER_DEFS[tpl.towerType] ? TOWER_DEFS[tpl.towerType].name : '';
      showToast('🎲 隨機轉換成功：' + (tpl ? tpl.icon + tpl.name : '專屬裝備') + (tk ? '（' + tk + '專屬）' : ''), 4);
    } else $('lobbyErr').textContent = d.error || '轉換失敗，請稍後再試';
  } catch { $('lobbyErr').textContent = '無法連線到伺服器'; }
  finally { lobbyBusy = false; renderLobby(); }
}
if ($('hudMailBtn')) {
  $('hudMailBtn').addEventListener('click', (e) => {
    e.stopPropagation();
    openLobby({ fromGame: true });
    setLobbyTab('mail');
  });
}
if ($('mailClaimAllBtn')) {
  $('mailClaimAllBtn').addEventListener('click', () => claimMail(null, true));
}
lobbyEl.addEventListener('click', (e) => {
  const cm = e.target.closest('button[data-claimmail]');
  if (cm) { claimMail(cm.dataset.claimmail, false); return; }
});


$('hubClassBtn')?.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); openClassPanel('pick'); });
$('hubClassBtn')?.addEventListener('mousedown', (e) => e.stopPropagation());

// ==================== 🌱 難度種子土坑 / 作物成長 / 豐收慶典（T-78）====================
const cropState = { seedId: null, cropStage: 0, beanMilestone: 0, endlessEnded: false, harvestClaims: {}, info: null };
let cropRoot = null, cropPit = null, cropModel = null, cropLabel = null;
var CENTER_TREE_SCALE = 0.6; // 🌳 20261229m 地圖中央大樹縮小為 60%
// 🏷️ 種子招牌瘦身：縮小到原本一半以下，且只有玩家靠近中央沃土土坑（≤ 5.5 格）時才淡入
const CROP_LABEL_SCALE = { x: 2.2, y: 0.56 };
const CROP_LABEL_NEAR = 5.5 * TILE_SIZE;
let cropLabelFade = 0;
let cropModelKey = '';
let cropPromptSig = '';
const cropInStage = () => hub.phase === 'combat' || hub.phase === 'harvest' || hub.phase === 'victory' || hub.phase === 'gameover';
function applyCropInfo(c) {
  if (!c) return;
  cropState.info = c;
  cropState.seedId = c.seedId || null;
  cropState.cropStage = c.cropStage || 0;
  cropState.beanMilestone = c.beanMilestone || 0;
  cropState.endlessEnded = !!c.endlessEnded;
  cropState.harvestClaims = c.harvestClaims || {};
  if (Array.isArray(c.harvestReturnVotes)) {
    cropState.returnVotes = c.harvestReturnVotes;
    cropState.returnVoteNames = c.harvestReturnVoteNames || [];
    cropState.returnTotal = c.harvestReturnTotal || 0;
    cropState.returnWaiting = c.harvestReturnWaiting || [];
  }
  if (c.autoClaimDeadline !== undefined) { autoClaim.deadline = c.autoClaimDeadline || 0; autoClaim.offset = c.serverNow ? c.serverNow - Date.now() : 0; autoClaim.total = c.autoClaimMs || 10000; }
  syncCropVisual();
  updateHarvestBanner();
  updateAutoClaimBar();
  if (!$('harvestModal').classList.contains('hidden')) updateHarvestVoteUi();
}
function ensureCropRoot() {
  if (cropRoot || !window.CropModels) return;
  cropRoot = new THREE.Group();
  cropRoot.position.set(CORE_POS.x, FLOOR_Y, CORE_POS.z);
  cropPit = window.CropModels.buildPit();
  cropRoot.add(cropPit);
  cropLabel = makeCapsuleLabel('🌱 按 [E] 種下難度種子', '#fef08a');
  cropLabel.position.y = 3.2; cropLabel.scale.set(CROP_LABEL_SCALE.x, CROP_LABEL_SCALE.y, 1);
  cropLabel.material.opacity = 0; cropLabel.visible = false;
  cropRoot.add(cropLabel);
  cropRoot.visible = false;
  scene.add(cropRoot);
}
function cropLabelText() {
  if (!cropState.seedId) return '🌱 按 [E] 種下難度種子';
  const c = cropState.info || {};
  const nm = (c.seedIcon || '') + ' ' + (c.seedName || '');
  if (hub.phase === 'harvest') return '🎁 結算獎勵已發放 · ' + nm;
  if (hub.stage === 'endless' && cropState.beanMilestone >= 5 && !cropClaimedByMe()) return '🌿 按 [E] 領取第 ' + cropState.beanMilestone + ' 波階段豐收';
  return nm + ' · 成長 ' + cropState.cropStage + '/4';
}
function cropClaimedByMe() {
  const c = cropState.harvestClaims ? cropState.harvestClaims[me.id] : null;
  if (hub.stage === 'endless') {
    if (!Array.isArray(c)) return false;
    if (hub.phase === 'harvest' && cropState.endlessEnded) return c.includes(-1);
    return cropState.beanMilestone >= 5 && c.includes(cropState.beanMilestone);
  }
  return !!c;
}
function setCropLabel(text) {
  if (!cropLabel || cropLabel.userData.text === text) return;
  const nl = makeCapsuleLabel(text, '#fef08a');
  nl.position.copy(cropLabel.position); nl.scale.copy(cropLabel.scale);
  nl.material.opacity = cropLabel.material.opacity; nl.visible = cropLabel.visible;
  nl.userData.text = text;
  cropRoot.remove(cropLabel); disposeSprite(cropLabel);
  cropLabel = nl; cropRoot.add(nl);
}
function syncCropVisual() {
  ensureCropRoot();
  if (!cropRoot) return;
  const show = false; // 20261229o 中央難度種子土坑已移除，空出安全區給流浪商人
  cropRoot.visible = show;
  // 戰鬥關卡隱藏原本的核心水晶，改為沃土土坑
  const hideCore = show;
  if (coreCrystal) coreCrystal.visible = !hideCore || hubActive();
  if (coreRing) coreRing.visible = !hideCore || hubActive();
  if (corePedestal) corePedestal.visible = !hideCore || hubActive();
  coreShown = !hideCore || hubActive();
  if (coreSanctuary) coreSanctuary.visible = coreShown;
  if (!show) return;
  const key = (cropState.seedId || 'none') + '|' + (cropState.cropStage || 0);
  if (key !== cropModelKey) {
    if (cropModel) { if (window.CropModels && window.CropModels.disposeCrop) window.CropModels.disposeCrop(cropModel); else cropRoot.remove(cropModel); cropModel = null; }
    if (cropState.seedId && cropState.cropStage > 0) {
      cropModel = window.CropModels.buildCrop(cropState.seedId, cropState.cropStage);
      cropModel.userData.born = performance.now();
      cropRoot.add(cropModel);
    }
    cropModelKey = key;
  }
  setCropLabel(cropLabelText());
}
function nearCropClient() {
  return Math.hypot(me.pos.x - CORE_POS.x, me.pos.z - CORE_POS.z) <= 6.5;
}
function updateCropPrompt() {
  const el = $('cropPrompt');
  if (!el) return;
  let txt = '';
  if (cropRoot && cropRoot.visible && me.id && nearCropClient() && !seedPanelOpen && $('harvestModal').classList.contains('hidden')) {
    if (!cropState.seedId && hub.phase === 'combat') txt = '🌱 按 [E] 種下難度種子';
    // 🎁 20261228u 已刪除按 [E] 採收：結束時直接跳出結算獎勵介面，不再顯示採收提示
    // 🌳 20261228a 戰鬥進行中不顯示大樹／魔豆樹領獎提示
  }
  if (!txt && hub.phase === 'combat' && me.id && !(stageIntro && stageIntro.isActive())) {
    const nearBox = nearAirdropClient();
    const nearOre = !nearBox ? nearGoldOreClient() : null;
    if (nearBox) txt = '📦 按 [E] 或使用技能開啟空投補給箱！';
    else if (nearOre) txt = '💎 按 [E] 或使用技能敲碎發光金礦石（剩餘 ' + nearOre.hp + '/' + nearOre.maxHp + '）';
  }
  if (txt !== cropPromptSig) { cropPromptSig = txt; el.textContent = txt; el.classList.toggle('hidden', !txt); }
}
function harvestVoteSummary() {
  const votes = cropState.returnVotes || [];
  const total = cropState.returnTotal || 0;
  return { n: votes.length, total, mine: votes.includes(me.id) };
}
function updateHarvestBanner() {
  const el = $('harvestBanner');
  if (!el) return;
  let txt = '';
  let clickable = false;
  if (hub.phase === 'harvest' && cropState.seedId) {
    const v = harvestVoteSummary();
    // 🎁 20261228u 結束時伺服器已直接結算並跳出獎勵介面；橫幅只在玩家關掉介面後提示可重新打開，不再出現按 [E] 採收字樣
    const modalOpen = !$('harvestModal').classList.contains('hidden');
    if (!modalOpen) {
      const v = harvestVoteSummary();
      if (v.total > 1) txt = v.mine
        ? '🏠 ' + v.n + '/' + v.total + ' 位玩家已同意返回主城，等待其他玩家…（點這裡重新打開結算獎勵）'
        : '🎁 結算獎勵已發放！點這裡重新打開結算獎勵介面，按「返回主城」' + (v.n > 0 ? '（' + v.n + '/' + v.total + ' 已同意）' : '');
      else txt = '🎁 結算獎勵已發放！點這裡重新打開結算獎勵介面，按「返回主城」';
      clickable = true;
    }
  }
  if (el.textContent !== txt) el.textContent = txt;
  el.classList.toggle('hidden', !txt);
  el.classList.toggle('hvClickable', clickable);
}
let cropClock = 0;
function updateCrop(dt, t) {
  animateRandomMapFx(dt, t);
  syncCropVisual();
  if (!cropRoot || !cropRoot.visible) { updateCropPrompt(); return; }
  cropClock += dt;
  if (cropPit) {
    for (const ch of cropPit.children) if (ch.userData.guideRing) {
      const pulse = cropState.seedId ? 0.25 : 0.45 + Math.sin(t * 2.4) * 0.2;
      ch.material = cropGuideMat(pulse);
      const k = 1 + Math.sin(t * 2.2) * 0.05; ch.scale.set(2.6 * k, 2.6 * k, 1);
    }
  }
  if (cropModel && window.CropModels) {
    window.CropModels.animateCrop(cropModel, dt, t);
    const age = (performance.now() - (cropModel.userData.born || 0)) / 1000;
    if (age < 0.6) { const k = age / 0.6; cropModel.scale.setScalar(CENTER_TREE_SCALE * (0.3 + 0.7 * k + Math.sin(k * Math.PI) * 0.15)); } else cropModel.scale.setScalar(CENTER_TREE_SCALE);
  }
  if (cropLabel) {
    cropLabel.position.y = (cropState.cropStage >= 4 ? 11.5 : cropState.cropStage >= 2 ? 6.2 : 3.2) * (cropModel ? CENTER_TREE_SCALE : 1) + 0.6 + Math.sin(t * 2) * 0.1;
    const dCore = me.pos ? Math.hypot(me.pos.x - CORE_POS.x, me.pos.z - CORE_POS.z) : Infinity;
    const want = dCore <= CROP_LABEL_NEAR ? 1 : 0;
    cropLabelFade += (want - cropLabelFade) * Math.min(1, dt * 7);
    if (want === 0 && cropLabelFade < 0.02) cropLabelFade = 0;
    if (want === 1 && cropLabelFade > 0.98) cropLabelFade = 1;
    cropLabel.material.opacity = cropLabelFade;
    cropLabel.visible = cropLabelFade > 0.01;
  }
  updateCropPrompt();
}
const cropGuideMats = new Map();
function cropGuideMat(op) {
  const k = Math.round(op * 20);
  let m = cropGuideMats.get(k);
  if (!m) { m = new THREE.MeshBasicMaterial({ color: 0x86efac, transparent: true, opacity: k / 20, depthWrite: false, depthTest: false, side: THREE.DoubleSide }); m.userData.shared = true; cropGuideMats.set(k, m); }
  return m;
}

// ---------- 種子選擇面板 ----------
let seedPanelOpen = false;
function openSeedPanel(choices, endless) {
  const el = $('seedPanel');
  const list = $('seedList');
  list.innerHTML = (choices || []).map((s) => {
    const stars = s.stars ? '★'.repeat(s.stars) + '☆'.repeat(Math.max(0, 4 - s.stars)) : '♾️';
    const gearTxt = s.gearCount[0] === s.gearCount[1] ? s.gearCount[0] + ' 件' : s.gearCount[0] + '~' + s.gearCount[1] + ' 件';
    const extraTags = [];
    if (s.armorBonus > 0) extraTags.push('🛡️ 護甲 +' + Math.round(s.armorBonus * 100) + '%');
    if (s.eliteBonus > 0) extraTags.push('👑 菁英 +' + Math.round(s.eliteBonus * 100) + '%');
    if (s.speedMult > 1) extraTags.push('⚡ 移速 +' + Math.round((s.speedMult - 1) * 100) + '%');
    return '<button type="button" class="seedOpt" data-seed="' + s.id + '" style="--sdc:' + s.color + '">'
      + '<span class="soIco">' + s.icon + '</span><span class="soName">' + esc(s.name) + '</span>'
      + '<span class="soDiff">' + esc(s.diff) + ' ' + stars + '</span>'
      + (s.recommend ? '<span class="soRec">' + esc(s.recommend) + '</span>' : '')
      + '<span class="soRow">' + (String(s.id || '').startsWith('beanstalk') ? (s.endlessDiff === 'abyss' ? '🕳️ 每 5 波 2 詞綴 · 🎁 掉落 ×2.2' : s.endlessDiff === 'nightmare' ? '👹 每 5 波 1 詞綴 · 🎁 掉落 ×1.5' : '🌱 標準無盡 · 無額外詞綴 · 🎁 掉落 ×1.0') : ('💪 血量 ×' + s.hpMult.toFixed(2) + ' · 💎 獎勵 ×' + s.rewardMult.toFixed(2) + ' · ⭐ 經驗 ×' + (s.expMult || 1).toFixed(1))) + '</span>'
      + (extraTags.length ? '<span class="soRow">' + extraTags.join(' · ') + '</span>' : '')
      + '<span class="soRow">' + (String(s.id || '').startsWith('beanstalk') ? '🎁 每 5 波階段豐收：+' + s.diamonds + ' 💎 ＋ 魔核與核心素材' : '🎁 預估豐收：+' + s.diamonds + ' 💎 ＋ 種族魔核與核心素材') + '</span>'
      + '<span class="soCrop">成熟後：' + esc(s.crop) + '</span>'
      + '<span class="soDesc">' + esc(s.desc) + '</span><span class="soPlant">🌱 種下</span></button>';
  }).join('');
  el.querySelector('h2').textContent = endless ? '🌿 種下無盡魔豆種子' : '🌱 選擇難度種子';
  el.classList.remove('hidden');
  seedPanelOpen = true;
  if (document.pointerLockElement) { suppressUnlockMenu = true; document.exitPointerLock(); }
}
function closeSeedPanel() { seedPanelOpen = false; if ($('seedPanel')) $('seedPanel').classList.add('hidden'); }
if ($('seedClose')) $('seedClose').addEventListener('click', closeSeedPanel);
if ($('seedPanel')) $('seedPanel').addEventListener('click', (e) => {
  const b = e.target.closest('[data-seed]');
  if (b) { send({ type: 'plant_seed', seed: b.dataset.seed }); closeSeedPanel(); return; }
  if (e.target === $('seedPanel')) closeSeedPanel();
});

// ---------- 豐收爆噴 3D 粒子（固定池，零洩漏）----------
const HARVEST_POOL = 150;
const harvestPool = [];
let harvestPoolReady = false;
const harvestMats = {};
function ensureHarvestPool() {
  if (harvestPoolReady) return;
  harvestPoolReady = true;
  const cols = { dia: 0x7dd3fc, coin: 0xfbbf24, c1: 0xf472b6, c2: 0x4ade80, c3: 0xa78bfa, c4: 0xfb923c, c5: 0xfef08a };
  for (const [k, c] of Object.entries(cols)) { const m = new THREE.MeshLambertMaterial({ color: c, emissive: c, emissiveIntensity: 0.12 }); m.userData.shared = true; harvestMats[k] = m; }
  for (let i = 0; i < HARVEST_POOL; i++) {
    const m = new THREE.Mesh(boxGeo, harvestMats.dia);
    m.visible = false; m.castShadow = false;
    scene.add(m);
    harvestPool.push({ m, v: new THREE.Vector3(), spin: new THREE.Vector3(), life: 0, max: 1, active: false, bounce: 0, kind: '' });
  }
  harvestBeam = new THREE.Mesh(VFX_GEO.cyl, sharedGlow(0xfde047, 0.55));
  harvestBeam.visible = false; scene.add(harvestBeam);
  harvestRing = new THREE.Mesh(VFX_GEO.ringWide, sharedGlow(0xfef08a, 0.8));
  harvestRing.rotation.x = -Math.PI / 2; harvestRing.visible = false; scene.add(harvestRing);
}
let harvestBeam = null, harvestRing = null, harvestFxT = 0;
let harvestCursor = 0;
function harvestBurstFx() {
  ensureHarvestPool();
  const kinds = ['dia', 'dia', 'coin', 'coin', 'c1', 'c2', 'c3', 'c4', 'c5'];
  for (let i = 0; i < (vfxReduced() ? 24 : 56); i++) { // 🌳 20261228a 開獎粒子減量、調柔
    let p = harvestPool.find((q) => !q.active);
    if (!p) { p = harvestPool[harvestCursor = (harvestCursor + 1) % harvestPool.length]; }
    const k = kinds[i % kinds.length];
    p.kind = k;
    p.m.material = harvestMats[k];
    if (k === 'coin') p.m.scale.set(0.42, 0.08, 0.42); else if (k === 'dia') p.m.scale.set(0.26, 0.42, 0.26); else p.m.scale.set(0.22, 0.05, 0.34);
    p.m.position.set(CORE_POS.x, FLOOR_Y + 1.2, CORE_POS.z);
    const a = Math.random() * Math.PI * 2, sp = 2.5 + Math.random() * 6;
    p.v.set(Math.cos(a) * sp, 7 + Math.random() * 8, Math.sin(a) * sp);
    p.spin.set(Math.random() * 8, Math.random() * 8, Math.random() * 8);
    p.max = p.life = 2.4 + Math.random() * 1.4;
    p.bounce = 0;
    p.active = true; p.m.visible = true;
  }
  harvestFxT = 2.2;
  harvestBeam.position.set(CORE_POS.x, FLOOR_Y + 16, CORE_POS.z);
  harvestBeam.scale.set(2.4, 32, 2.4);
  harvestBeam.visible = false; // 🌳 20261228a 開獎光柱太亮，改為不顯示，只留柔和粒子
  harvestRing.position.set(CORE_POS.x, FLOOR_Y + 0.15, CORE_POS.z);
  harvestRing.visible = false;
  if (cropModel) cropModel.userData.bounce = 1.2;
}
function updateHarvestFx(dt) {
  if (!harvestPoolReady) return;
  for (const p of harvestPool) {
    if (!p.active) continue;
    p.life -= dt;
    if (p.life <= 0) { p.active = false; p.m.visible = false; continue; }
    p.v.y -= 14 * dt;
    p.m.position.addScaledVector(p.v, dt);
    if (p.m.position.y < FLOOR_Y + 0.12 && p.v.y < 0) {
      p.m.position.y = FLOOR_Y + 0.12;
      if (p.bounce < 2) { p.v.y = -p.v.y * 0.42; p.v.x *= 0.7; p.v.z *= 0.7; p.bounce++; } else { p.v.set(0, 0, 0); }
    }
    p.m.rotation.x += p.spin.x * dt; p.m.rotation.y += p.spin.y * dt;
    if (p.life < 0.5) p.m.scale.multiplyScalar(Math.max(0.9, 1 - dt * 2));
  }
  if (harvestFxT > 0) {
    harvestFxT -= dt;
    const k = Math.max(0, harvestFxT / 2.2);
    harvestBeam.material = sharedGlow(0xfde047, 0.55);
    harvestBeam.scale.set(2.4 * (0.6 + k * 0.6), 32, 2.4 * (0.6 + k * 0.6));
    harvestBeam.rotation.y += dt * 1.5;
    const rk = 1 + (1 - k) * 9;
    harvestRing.scale.set(rk, rk, 1);
    if (harvestFxT <= 0) { harvestBeam.visible = false; harvestRing.visible = false; }
  }
}

// ---------- 豐收開獎視窗 ----------
let hvCountAnim = 0;
let hvPopTimers = [];
function clearHvPopTimers() { for (const t of hvPopTimers) clearTimeout(t); hvPopTimers = []; }
function showHarvestModal(m) {
  syncVfxBodyClasses();
  clearHvPopTimers();
  const el = $('harvestModal');
  const seed = m.seed || {};
  const isDefeat = m.settleReason === 'defeat' || m.defeatHarvest || (hub.result && hub.result.kind === 'defeat');
  const badgeEl = $('hvOutcomeBadge');
  if (badgeEl) {
    badgeEl.classList.toggle('defeat', !!isDefeat);
    badgeEl.textContent = m.kind === 'stage' ? (isDefeat ? '💀 挑戰結束' : '🏆 過關勝利') : '🌌 無盡結算';
  }
  $('hvTitle').textContent = m.kind === 'stage' ? (isDefeat ? '本局結算獎勵' : '過關結算獎勵！') : '無盡模式結算！';
  const diffLabel = seed.diff || (SEED_DEFS[cropState.seedId] && SEED_DEFS[cropState.seedId].diff) || '普通';
  const stageLine = (m.icon || '') + ' ' + (m.stageName || '') + ' · 難度：' + diffLabel + (m.milestones && m.milestones.length ? ' · 第 ' + m.milestones.join('、') + ' 波里程碑' : '');
  const hasCompletion = m.kind === 'stage' && typeof m.completionPct === 'number';
  const noReward = hasCompletion && (m.afkNoContribution || m.rewardTier === 'below_threshold' || ((m.diamonds || 0) <= 0 && !Object.values(m.matDrops || {}).some((v) => v > 0) && !Object.values(m.coreDrops || {}).some((v) => v > 0) && !((m.marketCoins || 0) > 0)));
  $('hvSeed').style.whiteSpace = 'pre-line';
  $('hvSeed').textContent = stageLine + (m.rewardReason ? '\n' + (noReward || m.afkNoContribution ? '⚠️ ' : '🎁 ') + m.rewardReason : '');

  const statPillsEl = $('hvStatPills');
  if (statPillsEl) {
    const res = hub.result || {};
    const wv = m.wave || res.wave || gs.endlessWave || 0;
    const pills = [];
    if (hasCompletion) pills.push('<span class="hvStatPill">🌊 ' + (m.completedWaves ?? 0) + ' / ' + (m.totalWaves ?? 0) + ' 波（' + m.completionPct + '%）</span>');
    else if (wv) pills.push('<span class="hvStatPill">🌊 撐過 ' + wv + ' 波</span>');
    if (typeof gs.coreHp === 'number' && m.kind === 'stage') pills.push('<span class="hvStatPill">💚 核心 HP ' + Math.max(0, Math.round(gs.coreHp)) + '/' + Math.round(gs.maxCoreHp || 0) + '</span>');
    statPillsEl.innerHTML = pills.join('');
  }

  const stepMs = vfxOff() ? 0 : (vfxReduced() ? 90 : 140);
  const tiles = [];
  const pushTile = (color, icoHtml, valTxt, nameTxt, subTxt) => {
    const idx = tiles.length;
    const delaySec = (idx * stepMs / 1000).toFixed(2);
    tiles.push('<div class="hvRewardTile" style="--rc:' + color + ';animation-delay:' + delaySec + 's">'
      + icoHtml
      + '<div class="hvTileVal px-num">' + esc(valTxt) + '</div>'
      + '<div class="hvTileName">' + esc(nameTxt) + '</div>'
      + (subTxt ? '<div class="hvTileSub">' + esc(subTxt) + '</div>' : '')
      + '</div>');
  };
  if ((m.diamonds || 0) > 0) {
    pushTile('#38bdf8', '<div class="hvTileEmoji">💎</div>', '+' + m.diamonds, '鑽石', '大廳通用貨幣');
  }
  for (const [ck, cnt] of Object.entries(m.coreDrops || {})) {
    if (!cnt) continue;
    const cd = MAGIC_CORES[ck] || { name: ck, color: '#c084fc' };
    pushTile(cd.color || '#c084fc', '<img class="hvTileIco" src="/ui/items/' + ck + '.png" alt="" />', '+' + cnt, cd.name || ck, '種族魔核');
  }
  for (const [mk, cnt] of Object.entries(m.matDrops || {})) {
    if (!cnt) continue;
    const md = CORE_MATERIALS[mk] || { name: mk, color: '#34d399' };
    pushTile(md.color || '#34d399', '<img class="hvTileIco" src="/ui/items/' + mk + '.png" alt="" />', '+' + cnt, md.name || mk, '養成素材');
  }
  if ((m.marketCoins || 0) > 0) {
    pushTile('#fbbf24', '<div class="hvTileEmoji">💰</div>', '+' + m.marketCoins, '市場幣', '玩家市場貨幣');
  }
  $('hvGears').innerHTML = tiles.length
    ? tiles.join('')
    : '<div class="hvExtra">' + (m.afkNoContribution ? '⚠️ 本局零傷害且未建塔，未發放結算獎勵' : '本局沒有獲得戰利品') + '</div>';

  if (!vfxOff() && tiles.length > 0) {
    for (let i = 0; i < tiles.length; i++) {
      hvPopTimers.push(setTimeout(() => {
        if ($('harvestModal') && !$('harvestModal').classList.contains('hidden')) {
          audio.playSfx('rewardPop', { index: i });
        }
      }, i * stepMs + 40));
    }
  }

  let extra = '';
  if (m.nextStage && STAGES[m.nextStage]) extra = '🔓 已解鎖下一關：' + STAGES[m.nextStage].icon + ' ' + STAGES[m.nextStage].name;
  $('hvExtra').innerHTML = extra + towerMvpHtml(m.towerMvp !== undefined ? m.towerMvp : (hub.result && hub.result.towerMvp), m.towerDamageTotal !== undefined ? m.towerDamageTotal : (hub.result && hub.result.towerDamageTotal));
  const rib = el.querySelector('.hvRibbons');
  if (rib) {
    if (vfxOff() || isDefeat) rib.innerHTML = '';
    else {
      const rc = ['#f472b6', '#4ade80', '#38bdf8', '#facc15', '#a78bfa', '#fb923c'];
      const cnt = vfxReduced() ? 10 : 22;
      rib.innerHTML = Array.from({ length: cnt }, (_, i) => '<i style="left:' + (i * (98 / cnt) + 1).toFixed(1) + '%;--c:' + rc[i % rc.length] + ';animation-duration:' + (2.2 + (i % 5) * 0.5) + 's;animation-delay:-' + ((i * 0.37) % 3).toFixed(2) + 's"></i>').join('');
    }
  }
  el.classList.remove('hidden');
  if (document.pointerLockElement) { suppressUnlockMenu = true; document.exitPointerLock(); }
  cancelAnimationFrame(hvCountAnim);
  $('hvContinueBtn').classList.toggle('hidden', !(m.kind === 'endless' && hub.phase === 'combat'));
  updateHarvestVoteUi();
  updateHarvestBanner();
}
function updateHarvestVoteUi() {
  const btn = $('hvReturnBtn'), nextBtn = $('hvNextMapBtn'), wait = $('hvWait');
  if (!btn || !wait) return;
  const endlessMid = hub.phase !== 'harvest';
  const multi = !!(currentRoomInfo && Array.isArray(currentRoomInfo.members) && currentRoomInfo.members.length > 1);
  const isHost = isClientMissionHost();
  btn.classList.remove('hidden');
  if (nextBtn) {
    if (hub.phase === 'hub' || treeRewardLobbyHold || endlessMid) {
      nextBtn.classList.add('hidden');
    } else {
      nextBtn.classList.remove('hidden');
      nextBtn.disabled = multi && !isHost;
      nextBtn.textContent = (!multi || isHost) ? '🗺️ 下一張地圖' : '⏳ 等待房主選擇下一張地圖';
    }
  }
  if (hub.phase === 'hub' || treeRewardLobbyHold) { btn.textContent = '✅ 收下獎勵並關閉'; btn.classList.remove('hvAgreed'); wait.textContent = ''; return; }
  if (endlessMid) { btn.textContent = '🏠 返回主城'; btn.classList.remove('hvAgreed'); wait.textContent = ''; return; }
  if (!multi) {
    btn.textContent = '🏠 返回主城';
    wait.textContent = '';
    return;
  }
  if (!isHost) {
    btn.textContent = '🏠 返回主城（離開隊伍）';
    wait.textContent = '房主按下「下一張地圖」時會一起打開選圖畫面；若想先回主城抽武器或逛市場，可直接按返回主城離開隊伍，不影響隊友。';
  } else {
    btn.textContent = '🏠 返回主城';
    wait.textContent = '你是房主：按「下一張地圖」可直接帶隊伍前往選圖畫面。';
  }
}
function flushPendingSettledHarvest() { if (!pendingSettledHarvest) return; const pm = pendingSettledHarvest; pendingSettledHarvest = null; if (hub.phase === 'harvest') handleCropMessages({ ...pm, settled: false }); }
function hideHarvestModal() { clearHvPopTimers(); $('harvestModal').classList.add('hidden'); treeRewardLobbyHold = false; treeRewardPendingShow = null; updateHarvestBanner(); }
let harvestReturnClicked = false; // 🎁 20261228u
let pendingSettledHarvest = null; // 🎁 20261228u
let treeRewardLobbyHold = false;     // 回到大廳後仍保留大樹獎勵畫面
let treeRewardPendingShow = null;    // 自動領取但玩家還沒看到的獎勵內容
let treeRewardAutoReqPhase = '';     // 本次結算是否已自動請求彈出
let treeRewardDismissed = false;     // 玩家已自己關掉獎勵畫面
function treeRewardUiOpen() {
  const hm = $('harvestModal');
  return (!!hm && !hm.classList.contains('hidden')) || (typeof isLootSpotlightOpen === 'function' && isLootSpotlightOpen());
}
function treeRewardShowPendingIfAny() {
  if (!treeRewardPendingShow) return;
  const m = treeRewardPendingShow; treeRewardPendingShow = null;
  if (treeRewardDismissed) return;
  showHarvestModal(m);
}
function treeRewardAutoPopupCheck() {
  if (hub.phase !== 'harvest') { if (hub.phase === 'combat' || hub.phase === 'launching') { treeRewardAutoReqPhase = ''; treeRewardDismissed = false; } return; }
  if (!me.id || !cropState.seedId || treeRewardAutoReqPhase === 'harvest') return;
  treeRewardAutoReqPhase = 'harvest';
  treeRewardDismissed = false;
  if (cropClaimedByMe()) send({ type: 'harvest_reopen' });
  else send({ type: 'crop_interact', remote: true, autoPopup: true });
}
setInterval(treeRewardAutoPopupCheck, 300);
if ($('hvNextMapBtn')) $('hvNextMapBtn').addEventListener('click', () => {
  if (!isClientMissionHost()) { showMsg('多人房由房主選擇下一張地圖'); return; }
  audio.playSfx('uiClick');
  send({ type: 'open_next_map' });
});
$('hvReturnBtn').addEventListener('click', () => {
  // 已回到大廳：按鈕只負責關閉獎勵畫面
  if (hub.phase === 'hub' || treeRewardLobbyHold) { treeRewardDismissed = true; hideHarvestModal(); return; }
  harvestReturnClicked = true;
  const multi = !!(currentRoomInfo && Array.isArray(currentRoomInfo.members) && currentRoomInfo.members.length > 1);
  if (multi && !isClientMissionHost()) {
    hideHarvestModal();
    send({ type: 'leave_to_hub' });
    return;
  }
  send({ type: 'return_hub' });
});
if ($('harvestBanner')) $('harvestBanner').addEventListener('click', () => {
  if (hub.phase !== 'harvest') return;
  send({ type: 'harvest_reopen' });
});
$('hvContinueBtn').addEventListener('click', () => hideHarvestModal());

function handleCropMessages(m) {
  switch (m.type) {
    case 'seed_menu': openSeedPanel(m.choices, m.endless); return true;
    case 'seed_rejected': showMsg(m.reason); return true;
    case 'seed_planted':
      applyCropInfo(m);
      closeSeedPanel();
      audio.playSfx('plantSeed');
      burst(CORE_POS.x, FLOOR_Y + 0.6, CORE_POS.z, 0x86efac, 16, 4);
      applyGame(m);
      showMsg('🌱 ' + (m.byName || '玩家') + (m.replanted ? ' 改種了「' : ' 種下了「') + (m.seed ? m.seed.icon + ' ' + m.seed.name : '') + '」（' + (m.seed ? m.seed.diff : '') + '）！' + (m.seedStartLeftMs > 0 ? '3 秒後自動開戰（按 [G] 可立刻開戰）' : '路徑連通後 3 秒自動開戰'));
      return true;
    case 'crop_grown':
      applyCropInfo(m);
      audio.playSfx('cropGrow', { stage: m.stage });
      burst(CORE_POS.x, FLOOR_Y + 1.5, CORE_POS.z, m.stage >= 4 ? 0xfde047 : 0x4ade80, 16, 5);
      if (m.stage >= 4 && hub.phase !== 'harvest') showMsg('✨ 作物長大到第 ' + m.stage + ' 階段！');
      return true;
    case 'bean_milestone':
      applyCropInfo(m);
      showMsg('🌿 撐過第 ' + m.milestone + ' 波！魔豆樹階段豐收會在挑戰結束結算時一起發放');
      return true;
    case 'harvest_burst':
      applyCropInfo(m);
      harvestBurstFx();
      if (m.by === me.id) audio.playSfx('harvestBurst'); else audio.playSfx('lootPickup', { level: 4 });
      return true;
    case 'harvest_result': {
      applyCropInfo(m);
      autoTreePendingAt = 0;
      if (hub.phase === 'combat' && m.settled) { pendingSettledHarvest = m; return true; } // 🎁 結算明細若比階段切換早到，先暫存
      if (hub.phase === 'combat') return true; // 🌳 戰鬥中不跳出大樹獎勵
      treeRewardPendingShow = null;
      const gearList = (m.gears || []).map((x) => x && (x.gear || x)).filter(Boolean);
      const filtered = treePopupFilter(gearList);
      if (filtered && !filtered.length) showTreeSilentToast(m, gearList);
      else if (filtered && filtered.length < gearList.length) showTreeSilentToast(null, gearList.filter((g) => !filtered.includes(g)), true);
      const shownSpot = filtered
        ? openLootSpotlight(filtered, () => showHarvestModal(m), { prefiltered: true, onSkipAll: treeSkipAllToast })
        : openLootSpotlight(gearList, () => showHarvestModal(m), { onSkipAll: treeSkipAllToast });
      if (!shownSpot) showHarvestModal(m);
      return true;
    }
    case 'harvest_rejected': autoTreePendingAt = 0; showMsg(m.reason); return true;
    case 'auto_claim_countdown':
      applyCropInfo(m);
      return true;
    case 'auto_tree_claimed': {
      // 🌳 20261228a 自動領取時改送完整 harvest_result；此處保留相容：若獎勵畫面沒開且玩家沒關過，就補開
      if (!treeRewardUiOpen() && !treeRewardDismissed && m.result) {
        if (hub.phase === 'hub') treeRewardLobbyHold = true;
        showHarvestModal(m.result);
        return true;
      }
      const gearList = (m.gears || []).map((x) => x && (x.gear || x)).filter(Boolean);
      const filtered = treePopupFilter(gearList);
      if (filtered && filtered.length) {
        showAutoClaimToast(m);
        openLootSpotlight(filtered, null, { prefiltered: true, onSkipAll: treeSkipAllToast });
      } else showAutoClaimToast(m);
      return true;
    }
    case 'harvest_return_update':
    case 'harvest_return_votes':
      applyCropInfo(m);
      updateHarvestVoteUi();
      updateHarvestBanner();
      if (m.type === 'harvest_return_votes' && m.byName && hub.phase === 'harvest') {
        const v = harvestVoteSummary();
        showMsg('🏠 ' + m.byName + (m.cancelled ? ' 取消了同意返回主城' : ' 同意返回主城') + '（' + v.n + '/' + v.total + '）');
      }
      return true;
  }
  return false;
}
// ==================== ⏱️ 遊戲結束 10 秒自動領獎倒數條 ＋ 回主城入帳通知 ====================
const autoClaim = { deadline: 0, offset: 0, total: 10000, lastSec: -1 };
function updateAutoClaimBar() {
  const el = $('autoClaimBar');
  if (!el) return;
  const active = false; // 🎁 20261228u 已取消 10 秒自動領取／自動回城倒數，改由玩家在結算獎勵介面按「返回主城」
  if (!active) { if (!el.classList.contains('hidden')) el.classList.add('hidden'); autoClaim.lastSec = -1; return; }
  const leftMs = Math.max(0, autoClaim.deadline - (Date.now() + autoClaim.offset));
  const sec = Math.ceil(leftMs / 1000);
  const claimed = cropClaimedByMe();
  const txt = (claimed ? '🏠 ' : '🌳 ') + sec + ' 秒後' + (claimed ? '自動返回主城安全島' : '自動領取樹獎勵並返回主城');
  if (autoClaim.lastSec !== sec || el.dataset.claimed !== String(claimed)) { $('autoClaimText').textContent = txt; autoClaim.lastSec = sec; el.dataset.claimed = String(claimed); }
  $('autoClaimFill').style.width = (Math.max(0, Math.min(1, leftMs / (autoClaim.total || 10000))) * 100).toFixed(2) + '%';
  el.classList.toggle('acUrgent', sec <= 3);
  el.classList.remove('hidden');
}
setInterval(updateAutoClaimBar, 100);
let autoClaimToastTimer = 0;
function showAutoClaimToast(m) {
  const el = $('autoClaimToast');
  if (!el) return;
  const gears = m.gears || [];
  const gearHtml = gears.length ? gears.map((g) => {
    const r = GEAR_RARITIES[g.rarity] || GEAR_RARITIES.uncommon || { color: '#e2e8f0' };
    const tpl = GEAR_TEMPLATES[g.templateId] || {};
    return '<span class="acGear" style="--rc:' + r.color + '">' + (tpl.icon || '⚙️') + ' ' + esc(g.name || tpl.name || '裝備') + (g.hunterBonus ? ' 🏆' : '') + (g.autoDismantled ? '（已分解 +' + g.autoDismantled + '💎）' : '') + '</span>';
  }).join('') : '<span class="acGear acNone">這次沒有掉落裝備</span>';
  el.innerHTML = '<div class="acToastTitle">🌳 已自動幫你領取樹獎勵並返回主城安全島</div>'
    + '<div class="acToastSub">10 秒內沒有手動領取，獎勵已自動入帳：</div>'
    + '<div class="acToastRow"><span class="acDia">💎 +' + (m.diamonds || 0) + ' 鑽石</span><span class="acGearN">🎁 裝備 ×' + gears.length + '</span></div>'
    + '<div class="acToastGears">' + gearHtml + '</div>';
  el.classList.remove('hidden');
  el.classList.remove('acShow'); void el.offsetWidth; el.classList.add('acShow');
  clearTimeout(autoClaimToastTimer);
  autoClaimToastTimer = setTimeout(() => { el.classList.add('hidden'); el.classList.remove('acShow'); }, 6000);
}

// ==================== 🌳 ESC 設定：自動領大樹獎 ＋ 大獎彈窗稀有度篩選 ====================
let autoTreePendingAt = 0;
let autoTreeLastSent = 0;
function treeRewardAvailable() {
  if (!me.id || !cropState.seedId) return false;
  if (hub.phase === 'harvest') return !cropClaimedByMe();
  if (hub.stage === 'endless' && hub.phase === 'combat' && cropState.beanMilestone >= 5 && !cropClaimedByMe()) return true;
  return false;
}
function autoTreeCheck() {
  return; // 🌳 20261228a 設定中的「自動領大樹獎」已刪除：不再戰鬥中自動領取
  const now = performance.now();
  if (autoTreePendingAt && now - autoTreePendingAt < 3000) return; // 已送出請求，等伺服器回應
  if (now - autoTreeLastSent < 1500) return; // 節流，避免重複送包
  autoTreeLastSent = now; autoTreePendingAt = now;
  send({ type: 'crop_interact', remote: true });
}
setInterval(autoTreeCheck, 500);
// 回傳 null = 沿用原本規則（史詩以上展示）；否則回傳要展示的裝備清單
function treePopupFilter(gearList) {
  return null; // 🌳 20261228a 大獎彈窗設定已刪除，沿用原本規則（史詩以上展示）
  const mode = TREE_POPUP_MODES.includes(settings.treePopupMode) ? settings.treePopupMode : 'legend';
  if (mode === 'silent') return [];
  if (mode === 'all') return gearList.slice();
  return gearList.filter((g) => g && (g.rarity === 'legendary' || g.rarity === 'mythic'));
}
function treeGearChip(g) {
  const r = GEAR_RARITIES[g.rarity] || GEAR_RARITIES.uncommon || { color: '#e2e8f0', name: '' };
  const tpl = GEAR_TEMPLATES[g.templateId] || {};
  return '<span class="acGear" style="--rc:' + r.color + '">' + (tpl.icon || '⚙️') + ' ' + esc(g.name || tpl.name || '裝備') + '</span>';
}
let treeSilentTimer = 0;
function showTreeSilentToast(m, silentGears, partial = false) {
  const el = $('autoClaimToast');
  if (!el) return;
  if (partial && (!silentGears || !silentGears.length)) return;
  const list = partial ? silentGears : ((m && m.gears) || []).map((x) => x && (x.gear || x)).filter(Boolean);
  const title = partial ? '🎁 ' + list.length + ' 件裝備已直接入袋' : '🌳 大樹獎勵已入袋';
  const dia = !partial && m ? '<span class="acDia">💎 +' + (m.diamonds || 0) + ' 鑽石</span>' : '';
  el.innerHTML = '<div class="acToastTitle">' + title + '</div>'
    + '<div class="acToastRow">' + dia + '<span class="acGearN">🎁 裝備 ×' + list.length + '</span></div>'
    + '<div class="acToastGears">' + (list.length ? list.map(treeGearChip).join('') : '<span class="acGear acNone">這次沒有掉落裝備</span>') + '</div>';
  el.classList.remove('hidden');
  el.classList.remove('acShow'); void el.offsetWidth; el.classList.add('acShow');
  clearTimeout(autoClaimToastTimer); clearTimeout(treeSilentTimer);
  treeSilentTimer = setTimeout(() => { el.classList.add('hidden'); el.classList.remove('acShow'); }, 5000);
}
function treeSkipAllToast(remaining) {
  if (remaining > 0) showMsg('⏩ 已略過 ' + remaining + ' 件展示，裝備都已收入背包', 2200);
}

window.__cropReady = true;

// ==================== 🗺️ 新機制地圖 3D 機關 ＋ 🎲 每局隨機特殊地形格 ＋ 戰鬥突發隨機事件 ====================
let mapState = {
  ruinsGate: 'none', ruinsGateCd: 0, stormRods: [], stormActive: false, lanterns: [],
  overclockTiles: [], randomHighlands: [], curseTiles: [], goldOres: [],
  powerTiles: [], healTiles: [], terrainBuffs: null,
  airdrops: [], activeWeather: null, teamBuff: null,
};
let mapMechGroup = null;
let ruinsGateMeshes = [];
let stormRodGlows = [];
let overclockFx = [];
let curseFx = [];
let powerFx = [];
let healFx = [];
let goldOreViews = [];
let airdropViews = [];
let weatherBolts = [];
let rebHideTimer = 0;
let rebTickTimer = 0;
let rebEndsAt = 0;
let lastWeatherApplied = null;

const mapBox = (parent, w, h, d, color, x, y, z, emissive = 0, opacity = 1) => {
  const mat = new THREE.MeshLambertMaterial({ color, emissive: emissive || 0x000000, emissiveIntensity: emissive ? 0.85 : 0, transparent: opacity < 1, opacity });
  const m = new THREE.Mesh(boxGeo, mat);
  m.scale.set(w, h, d); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  parent.add(m);
  return m;
};
function clearMechGroup() {
  if (!mapMechGroup) return;
  scene.remove(mapMechGroup);
  mapMechGroup.traverse((o) => { if (o.geometry && o.geometry !== boxGeo) o.geometry.dispose(); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((mm) => mm.dispose()); });
  mapMechGroup = null; ruinsGateMeshes = []; stormRodGlows = [];
  overclockFx = []; curseFx = []; powerFx = []; healFx = []; goldOreViews = []; airdropViews = [];
}
function nearGoldOreClient() {
  if (!mapState.goldOres || !mapState.goldOres.length) return null;
  let best = null, bd = 5.0;
  for (const o of mapState.goldOres) {
    const d = Math.hypot(me.pos.x - o.x, me.pos.z - o.z);
    if (d <= bd) { bd = d; best = o; }
  }
  return best;
}
function nearAirdropClient() {
  if (!mapState.airdrops || !mapState.airdrops.length) return null;
  let best = null, bd = 5.2;
  for (const a of mapState.airdrops) {
    const d = Math.hypot(me.pos.x - a.x, me.pos.z - a.z);
    if (d <= bd) { bd = d; best = a; }
  }
  return best;
}
function rebuildMapMechanics() {
  clearMechGroup();
  const st = hub.stage;
  const inStage = hub.phase !== 'hub' && hub.phase !== 'launching';
  mapMechGroup = new THREE.Group();
  scene.add(mapMechGroup);
  if (!inStage) { updateMapHud(); return; }
  if (st === 'ruins') {
    for (const [gx, gz] of [[6, -6], [10, -6], [6, 6], [10, 6], [8, -6], [8, 6]]) {
      if (!playerTiles.has(tkey(gx, gz))) continue;
      const p = tileToWorld(gx, gz);
      mapBox(mapMechGroup, 0.9, 3.4, 0.9, 0x9ca3af, p.x + 0.55, FLOOR_Y + 1.7, p.z + 0.55);
      mapBox(mapMechGroup, 1.2, 0.3, 1.2, 0x6b7280, p.x + 0.55, FLOOR_Y + 3.5, p.z + 0.55);
      mapBox(mapMechGroup, 0.94, 0.25, 0.94, 0x4d7c0f, p.x + 0.55, FLOOR_Y + 2.6, p.z + 0.55);
    }
    for (const side of ['left', 'right']) {
      const gz = side === 'left' ? -2 : 2;
      const p = tileToWorld(12, gz);
      const g = new THREE.Group();
      g.position.set(p.x, 0, p.z);
      mapMechGroup.add(g);
      mapBox(g, 0.6, 3.6, 0.6, 0x78716c, 0, FLOOR_Y + 1.8, -1.05);
      mapBox(g, 0.6, 3.6, 0.6, 0x78716c, 0, FLOOR_Y + 1.8, 1.05);
      mapBox(g, 0.8, 0.35, 2.8, 0x57534e, 0, FLOOR_Y + 3.7, 0);
      const col = side === 'left' ? 0x22d3ee : 0xf472b6;
      const barrier = mapBox(g, 0.22, 2.9, 1.7, col, 0, FLOOR_Y + 1.55, 0, col, 0.72);
      const orb = mapBox(g, 0.5, 0.5, 0.5, col, 0, FLOOR_Y + 4.2, 0, col);
      orb.rotation.y = Math.PI / 4;
      ruinsGateMeshes.push({ side, barrier, orb });
    }
    updateRuinsGateVisual();
  }
  if (st === 'storm') {
    for (const r of mapState.stormRods || []) {
      const p = tileToWorld(r.gx, r.gz);
      mapBox(mapMechGroup, 1.7, 0.4, 1.7, 0x1e293b, p.x, FLOOR_Y + 0.2, p.z);
      mapBox(mapMechGroup, 0.55, 5.2, 0.55, 0x475569, p.x, FLOOR_Y + 2.9, p.z);
      mapBox(mapMechGroup, 1.1, 0.25, 1.1, 0x64748b, p.x, FLOOR_Y + 3.6, p.z);
      const tip = mapBox(mapMechGroup, 0.8, 0.9, 0.8, 0x67e8f9, p.x, FLOOR_Y + 5.9, p.z, 0x22d3ee);
      tip.rotation.y = Math.PI / 4;
      const ring = new THREE.Mesh(new THREE.RingGeometry(STORM_ROD_RADIUS * TILE_SIZE - 0.25, STORM_ROD_RADIUS * TILE_SIZE, 64), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(p.x, FLOOR_Y + 0.08, p.z);
      mapMechGroup.add(ring);
      const disc = new THREE.Mesh(new THREE.CircleGeometry(STORM_ROD_RADIUS * TILE_SIZE, 64), new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.06, side: THREE.DoubleSide, depthWrite: false }));
      disc.rotation.x = -Math.PI / 2; disc.position.set(p.x, FLOOR_Y + 0.06, p.z);
      mapMechGroup.add(disc);
      stormRodGlows.push({ tip, ring, disc });
    }
    updateStormVisual();
  }
  if (st === 'graveyard') {
    for (const l of mapState.lanterns || []) {
      const p = tileToWorld(l.gx, l.gz);
      mapBox(mapMechGroup, 1.2, 0.35, 1.2, 0x3f3f46, p.x, FLOOR_Y + 0.18, p.z);
      mapBox(mapMechGroup, 0.32, 3.6, 0.32, 0x292524, p.x, FLOOR_Y + 2.0, p.z);
      mapBox(mapMechGroup, 0.9, 0.18, 0.9, 0x1c1917, p.x, FLOOR_Y + 4.35, p.z);
      mapBox(mapMechGroup, 0.7, 0.8, 0.7, 0xfde68a, p.x, FLOOR_Y + 3.85, p.z, 0xfbbf24);
      const light = new THREE.PointLight(0xfcd34d, 2.2, 16, 1.6);
      light.position.set(p.x, FLOOR_Y + 3.9, p.z);
      mapMechGroup.add(light);
      const R = LANTERN_RADIUS * TILE_SIZE;
      const disc = new THREE.Mesh(new THREE.CircleGeometry(R, 64), new THREE.MeshBasicMaterial({ color: 0xfcd34d, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }));
      disc.rotation.x = -Math.PI / 2; disc.position.set(p.x, FLOOR_Y + 0.07, p.z);
      mapMechGroup.add(disc);
      const ring = new THREE.Mesh(new THREE.RingGeometry(R - 0.22, R, 64), new THREE.MeshBasicMaterial({ color: 0xfde68a, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(p.x, FLOOR_Y + 0.09, p.z);
      mapMechGroup.add(ring);
    }
    for (const [gx, gz] of [[5, 3], [7, -3], [10, 3], [3, -5], [-4, 4], [-5, -3]]) {
      if (!playerTiles.has(tkey(gx, gz))) continue;
      const p = tileToWorld(gx, gz);
      mapBox(mapMechGroup, 0.8, 1.1, 0.25, 0x6b7280, p.x + 0.5, FLOOR_Y + 0.55, p.z + 0.6);
      mapBox(mapMechGroup, 0.5, 0.3, 0.26, 0x6b7280, p.x + 0.5, FLOOR_Y + 1.2, p.z + 0.6);
    }
  }

  // ⚡ 1. 金色超頻格（上方建塔攻速 +30%）
  for (const k of mapState.overclockTiles || []) {
    const [gx, gz] = k.split(',').map(Number);
    const p = tileToWorld(gx, gz);
    const g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    mapMechGroup.add(g);
    const pad = mapBox(g, TILE_SIZE - 0.16, 0.14, TILE_SIZE - 0.16, 0xfacc15, 0, FLOOR_Y + 0.07, 0, 0xca8a04);
    pad.castShadow = false;
    const inner = mapBox(g, TILE_SIZE - 0.82, 0.18, TILE_SIZE - 0.82, 0xfef08a, 0, FLOOR_Y + 0.10, 0, 0xfacc15);
    inner.castShadow = false;
    for (const [cx, cz] of [[-0.95, -0.95], [0.95, -0.95], [-0.95, 0.95], [0.95, 0.95]]) {
      const stud = mapBox(g, 0.26, 0.34, 0.26, 0xfef9c3, cx, FLOOR_Y + 0.22, cz, 0xfde047);
      stud.castShadow = false;
    }
    const mote = mapBox(g, 0.32, 0.32, 0.32, 0xfef9c3, 0, FLOOR_Y + 0.72, 0, 0xfacc15, 0.9);
    mote.rotation.set(Math.PI / 4, Math.PI / 4, 0);
    mote.castShadow = false;
    overclockFx.push({ inner, mote, baseY: FLOOR_Y + 0.72, phase: (gx * 1.7 + gz * 2.3) });
  }

  // ⛰️ 2. 天然高地（上方建塔射程 +25%）— 額外加青綠符文邊框提示
  for (const k of mapState.randomHighlands || []) {
    const [gx, gz] = k.split(',').map(Number);
    const p = tileToWorld(gx, gz);
    const topY = FLOOR_Y + HIGHLAND_BONUS_Y;
    const rim = new THREE.Mesh(
      new THREE.RingGeometry(TILE_SIZE * 0.36, TILE_SIZE * 0.48, 4),
      new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false })
    );
    rim.rotation.x = -Math.PI / 2;
    rim.rotation.z = Math.PI / 4;
    rim.position.set(p.x, topY + 0.06, p.z);
    mapMechGroup.add(rim);
  }

  // 🔮 3. 詛咒沼澤／裂縫（怪物經過緩速 -30% 且受傷 +20%）
  for (const k of mapState.curseTiles || []) {
    const [gx, gz] = k.split(',').map(Number);
    const p = tileToWorld(gx, gz);
    const g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    mapMechGroup.add(g);
    const base = mapBox(g, TILE_SIZE - 0.14, 0.12, TILE_SIZE - 0.14, 0x581c87, 0, FLOOR_Y + 0.06, 0, 0x7e22ce, 0.92);
    base.castShadow = false;
    const pool = mapBox(g, TILE_SIZE - 0.72, 0.15, TILE_SIZE - 0.72, 0xa855f7, 0, FLOOR_Y + 0.08, 0, 0x9333ea, 0.85);
    pool.castShadow = false;
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(TILE_SIZE * 0.34, TILE_SIZE * 0.48, 24),
      new THREE.MeshBasicMaterial({ color: 0x4ade80, transparent: true, opacity: 0.65, side: THREE.DoubleSide, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2; ring.position.set(0, FLOOR_Y + 0.16, 0);
    g.add(ring);
    const bubbles = [];
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2;
      const b = mapBox(g, 0.24, 0.24, 0.24, i % 2 === 0 ? 0x4ade80 : 0xc084fc, Math.cos(ang) * 0.65, FLOOR_Y + 0.3, Math.sin(ang) * 0.65, i % 2 === 0 ? 0x22c55e : 0xa855f7, 0.85);
      b.castShadow = false;
      bubbles.push({ mesh: b, phase: i * 2.1 + gx });
    }
    curseFx.push({ pool, ring, bubbles });
  }

  // 🔥 3b. 聚能增幅格（柔和暖橘紅方塊符文框＋微浮動小晶塊）
  for (const k of mapState.powerTiles || []) {
    const [gx, gz] = k.split(',').map(Number);
    const p = tileToWorld(gx, gz);
    const g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    mapMechGroup.add(g);
    const pad = mapBox(g, TILE_SIZE - 0.16, 0.13, TILE_SIZE - 0.16, 0x9a3412, 0, FLOOR_Y + 0.065, 0, 0x7c2d12, 0.94);
    pad.castShadow = false;
    const inner = mapBox(g, TILE_SIZE - 0.78, 0.16, TILE_SIZE - 0.78, 0xfb923c, 0, FLOOR_Y + 0.09, 0, 0xea580c, 0.88);
    inner.castShadow = false;
    for (const [cx, cz] of [[-0.92, -0.92], [0.92, -0.92], [-0.92, 0.92], [0.92, 0.92]]) {
      const corner = mapBox(g, 0.28, 0.28, 0.28, 0xfdba74, cx, FLOOR_Y + 0.19, cz, 0xf97316, 0.92);
      corner.castShadow = false;
    }
    const crystal = mapBox(g, 0.30, 0.38, 0.30, 0xfed7aa, 0, FLOOR_Y + 0.68, 0, 0xfb923c, 0.86);
    crystal.rotation.set(Math.PI / 5, Math.PI / 4, 0);
    crystal.castShadow = false;
    powerFx.push({ crystal, baseY: FLOOR_Y + 0.68, phase: gx * 1.9 + gz * 1.4 });
  }

  // 💚 3c. 翠綠治癒泉（柔和翠綠方塊水池＋微升起小光點）
  for (const k of mapState.healTiles || []) {
    const [gx, gz] = k.split(',').map(Number);
    const p = tileToWorld(gx, gz);
    const g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    mapMechGroup.add(g);
    const rim = mapBox(g, TILE_SIZE - 0.14, 0.13, TILE_SIZE - 0.14, 0x065f46, 0, FLOOR_Y + 0.065, 0, 0x047857, 0.94);
    rim.castShadow = false;
    const pool = mapBox(g, TILE_SIZE - 0.66, 0.16, TILE_SIZE - 0.66, 0x34d399, 0, FLOOR_Y + 0.09, 0, 0x10b981, 0.82);
    pool.castShadow = false;
    for (const [cx, cz] of [[-0.90, -0.90], [0.90, -0.90], [-0.90, 0.90], [0.90, 0.90]]) {
      const moss = mapBox(g, 0.26, 0.22, 0.26, 0x6ee7b7, cx, FLOOR_Y + 0.16, cz, 0x10b981, 0.85);
      moss.castShadow = false;
    }
    const motes = [];
    for (let i = 0; i < 3; i++) {
      const ang = (i / 3) * Math.PI * 2 + 0.4;
      const m = mapBox(g, 0.18, 0.18, 0.18, 0xa7f3d0, Math.cos(ang) * 0.52, FLOOR_Y + 0.28, Math.sin(ang) * 0.52, 0x34d399, 0.82);
      m.castShadow = false;
      motes.push({ mesh: m, phase: i * 0.33 + gx * 0.17 });
    }
    healFx.push({ pool, motes, phase: gx * 1.3 + gz * 2.1 });
  }

  // 💎 4. 可擊破立體金礦石
  for (const ore of mapState.goldOres || []) {
    const g = new THREE.Group();
    g.position.set(ore.x, 0, ore.z);
    mapMechGroup.add(g);
    // 深色礦石岩座
    mapBox(g, 1.55, 0.38, 1.55, 0x334155, 0, FLOOR_Y + 0.19, 0);
    mapBox(g, 1.15, 0.28, 1.15, 0x475569, 0.1, FLOOR_Y + 0.42, -0.05);
    // 立體金礦晶簇（4 根斜切發光晶體）
    const c1 = mapBox(g, 0.52, 1.55, 0.52, 0xfacc15, 0, FLOOR_Y + 1.05, 0, 0xeab308);
    c1.rotation.set(0.08, 0.45, -0.06);
    const c2 = mapBox(g, 0.38, 1.12, 0.38, 0xfde047, -0.45, FLOOR_Y + 0.82, 0.28, 0xfacc15);
    c2.rotation.set(0.28, 0.2, 0.32);
    const c3 = mapBox(g, 0.36, 1.02, 0.36, 0xfef08a, 0.46, FLOOR_Y + 0.78, -0.22, 0xfde047);
    c3.rotation.set(-0.25, 0.6, -0.30);
    const c4 = mapBox(g, 0.28, 0.78, 0.28, 0xfbbf24, 0.24, FLOOR_Y + 0.66, 0.42, 0xd97706);
    c4.rotation.set(0.32, 0.1, -0.22);
    // 血量格（3 顆小方塊浮在上方）
    for (let i = 0; i < (ore.maxHp || 3); i++) {
      const alive = i < ore.hp;
      const pip = mapBox(g, 0.24, 0.14, 0.12, alive ? 0xfef08a : 0x334155, (i - 1) * 0.32, FLOOR_Y + 2.15, 0, alive ? 0xfacc15 : 0);
      pip.castShadow = false;
    }
    const glowRing = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.18, 24),
      new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false })
    );
    glowRing.rotation.x = -Math.PI / 2; glowRing.position.set(0, FLOOR_Y + 0.08, 0);
    g.add(glowRing);
    goldOreViews.push({ group: g, c1, glowRing, phase: ore.id * 1.3 });
  }

  // 📦 5. 天降空投補給箱（垂直光柱＋3D 補給箱＋旋轉光環）
  for (const box of mapState.airdrops || []) {
    const g = new THREE.Group();
    g.position.set(box.x, 0, box.z);
    mapMechGroup.add(g);
    const crate = new THREE.Group();
    crate.position.set(0, FLOOR_Y + 0.78, 0);
    g.add(crate);
    mapBox(crate, 1.25, 1.05, 1.25, 0x0284c7, 0, 0, 0, 0x0369a1);
    mapBox(crate, 1.32, 0.22, 1.32, 0xfacc15, 0, 0.48, 0, 0xeab308);
    mapBox(crate, 1.32, 0.18, 0.28, 0xfef08a, 0, 0, 0, 0xfacc15);
    mapBox(crate, 0.28, 0.18, 1.32, 0xfef08a, 0, 0, 0, 0xfacc15);
    const beamGeo = new THREE.CylinderGeometry(0.45, 0.85, 22, 16, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.28, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, depthTest: false });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.set(0, FLOOR_Y + 11.2, 0);
    g.add(beam);
    const coreBeam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.26, 22, 12, 1, true),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })
    );
    coreBeam.position.set(0, FLOOR_Y + 11.2, 0);
    g.add(coreBeam);
    const halo = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.55, 32),
      new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false })
    );
    halo.rotation.x = -Math.PI / 2; halo.position.set(0, FLOOR_Y + 0.1, 0);
    g.add(halo);
    airdropViews.push({ crate, beam, halo, phase: box.id * 1.7 });
  }

  updateMapHud();
  updateWeatherVisual();
}

function animateRandomMapFx(dt, t) {
  const _db = $('diffBanner');
  const _pre = !!(hub.phase === 'combat' && _db && !_db.classList.contains('hidden'));
  if (document.body.classList.contains('preCombatHud') !== _pre) document.body.classList.toggle('preCombatHud', _pre);
  const nowS = t || performance.now() * 0.001;
  for (const oc of overclockFx) {
    oc.mote.position.y = oc.baseY + Math.sin(nowS * 3.2 + oc.phase) * 0.16;
    oc.mote.rotation.y += dt * 1.9;
  }
  for (const pf of powerFx) {
    pf.crystal.position.y = pf.baseY + Math.sin(nowS * 2.6 + pf.phase) * 0.13;
    pf.crystal.rotation.y += dt * 1.4;
  }
  for (const hf of healFx) {
    for (const m of hf.motes) {
      const cyc = ((nowS * 0.65 + m.phase) % 1);
      m.mesh.position.y = FLOOR_Y + 0.22 + cyc * 0.68;
      const s = 0.65 + Math.sin(cyc * Math.PI) * 0.45;
      m.mesh.scale.set(0.18 * s, 0.18 * s, 0.18 * s);
    }
  }
  for (const cf of curseFx) {
    cf.ring.rotation.z += dt * 0.65;
    for (const b of cf.bubbles) {
      const cyc = ((nowS * 0.9 + b.phase) % 1);
      b.mesh.position.y = FLOOR_Y + 0.22 + cyc * 0.72;
      const s = 0.7 + Math.sin(cyc * Math.PI) * 0.5;
      b.mesh.scale.set(0.24 * s, 0.24 * s, 0.24 * s);
    }
  }
  for (const ov of goldOreViews) {
    const s = 1 + Math.sin(nowS * 3.4 + ov.phase) * 0.08;
    ov.glowRing.scale.set(s, s, 1);
  }
  for (const av of airdropViews) {
    av.crate.position.y = FLOOR_Y + 0.78 + Math.sin(nowS * 3.0 + av.phase) * 0.14;
    av.crate.rotation.y += dt * 0.9;
    av.halo.rotation.z -= dt * 1.4;
  }
  for (let i = weatherBolts.length - 1; i >= 0; i--) {
    const b = weatherBolts[i];
    b.life -= dt;
    if (b.life <= 0) {
      scene.remove(b.mesh);
      b.mesh.geometry.dispose();
      b.mesh.material.dispose();
      weatherBolts.splice(i, 1);
    } else {
      b.mesh.material.opacity = Math.min(1, b.life / 0.35);
    }
  }
}

function spawnWeatherLightningFx(x, y, z) {
  const pts = [];
  const segs = 7;
  const topY = FLOOR_Y + 18;
  for (let i = 0; i <= segs; i++) {
    const f = i / segs;
    const jit = (i === 0 || i === segs) ? 0 : 0.85;
    pts.push(new THREE.Vector3(x + (Math.random() - 0.5) * jit * 2, topY + (y - topY) * f, z + (Math.random() - 0.5) * jit * 2));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  const mesh = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 14, 0.18, 5, false),
    new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.98, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  scene.add(mesh);
  weatherBolts.push({ mesh, life: 0.42 });
  burst(new THREE.Vector3(x, y + 0.8, z), 0x38bdf8, 18, 6.5);
}

function ensureWeatherVignette() {
  let el = $('weatherVignette');
  if (!el) { el = document.createElement('div'); el.id = 'weatherVignette'; document.body.appendChild(el); }
  return el;
}
function updateWeatherVisual() {
  const w = mapState.activeWeather;
  const wid = (w && hub.phase === 'combat') ? w.id : null;
  const vig = ensureWeatherVignette();
  vig.className = wid || '';
  if (wid === lastWeatherApplied) return;
  lastWeatherApplied = wid;
  if (!wid) {
    if (typeof applyBiomeTheme === 'function' && currentBiome) applyBiomeTheme(currentBiome);
    return;
  }
  if (wid === 'blood_moon') {
    if (scene.fog) scene.fog.color.setHex(0x450a0a);
    scene.background = new THREE.Color(0x450a0a);
  } else if (wid === 'thunderstorm') {
    if (scene.fog) scene.fog.color.setHex(0x0f172a);
    scene.background = new THREE.Color(0x0f172a);
  }
}

function ensureRandomEventBanner() {
  let el = $('randomEventBanner');
  if (!el) {
    el = document.createElement('div');
    el.id = 'randomEventBanner';
    el.className = 'hidden';
    document.body.appendChild(el);
  }
  return el;
}
function showRandomEventBanner(info) {
  const el = ensureRandomEventBanner();
  clearTimeout(rebHideTimer);
  clearInterval(rebTickTimer);
  rebTickTimer = 0;
  const dur = Math.max(4, Number(info.durationSec) || 6);
  rebEndsAt = Date.now() + dur * 1000;
  const cls = [info.kind || '', info.weather || ''].filter(Boolean).join(' ');
  el.className = cls;
  document.body.classList.add('eventBannerActive');
  el.innerHTML = '<div class="rebIcon">' + esc(info.icon || '🎲') + '</div>'
    + '<div class="rebBody"><div class="rebTitle">' + esc(info.title || '突發事件') + '</div>'
    + '<div class="rebDesc">' + esc(info.desc || '') + '</div></div>'
    + (dur >= 10 ? '<div class="rebTimer" id="rebTimer">' + dur + 's</div>' : '');
  const showMs = Math.min(dur * 1000, 7500);
  if (dur >= 10) {
    rebTickTimer = setInterval(() => {
      const tEl = $('rebTimer');
      const left = Math.max(0, Math.ceil((rebEndsAt - Date.now()) / 1000));
      if (tEl) tEl.textContent = left + 's';
      if (left <= 0) { clearInterval(rebTickTimer); rebTickTimer = 0; }
    }, 300);
  }
  rebHideTimer = setTimeout(() => {
    el.classList.add('hidden');
    document.body.classList.remove('eventBannerActive');
    clearInterval(rebTickTimer); rebTickTimer = 0;
  }, showMs);
}
function clearRandomEventUi() {
  clearTimeout(rebHideTimer);
  clearInterval(rebTickTimer); rebTickTimer = 0;
  const el = $('randomEventBanner');
  if (el) el.classList.add('hidden');
  document.body.classList.remove('eventBannerActive');
  mapState.activeWeather = null;
  mapState.teamBuff = null;
  mapState.airdrops = [];
  mapState.goldOres = [];
  updateWeatherVisual();
}

function updateRuinsGateVisual() {
  const mode = mapState.ruinsGate || 'none';
  for (const g of ruinsGateMeshes) {
    const closed = mode === g.side;
    g.barrier.visible = closed;
    g.orb.material.color.setHex(closed ? 0xef4444 : 0x4ade80);
    g.orb.material.emissive.setHex(closed ? 0xdc2626 : 0x16a34a);
  }
}
function updateStormVisual() {
  for (const s of stormRodGlows) {
    s.ring.material.opacity = mapState.stormActive ? 0.9 : 0.3;
    s.ring.material.color.setHex(mapState.stormActive ? 0xfde047 : 0x38bdf8);
    s.disc.material.opacity = mapState.stormActive ? 0.16 : 0.05;
    s.tip.material.emissiveIntensity = mapState.stormActive ? 1.8 : 0.7;
  }
}
function applyMapState(m) {
  if (!m || !m.map) return;
  const prev = JSON.stringify([
    mapState.stormRods, mapState.lanterns, mapState.overclockTiles,
    mapState.randomHighlands, mapState.curseTiles, mapState.goldOres,
    mapState.powerTiles, mapState.healTiles,
    mapState.airdrops, hub.stage, hub.phase,
  ]);
  mapState = { ...mapState, ...m.map };
  if (!m.map.stormRods) mapState.stormRods = [];
  if (!m.map.lanterns) mapState.lanterns = [];
  if (!m.map.overclockTiles) mapState.overclockTiles = [];
  if (!m.map.randomHighlands) mapState.randomHighlands = [];
  if (!m.map.curseTiles) mapState.curseTiles = [];
  if (!m.map.goldOres) mapState.goldOres = [];
  if (!m.map.powerTiles) mapState.powerTiles = [];
  if (!m.map.healTiles) mapState.healTiles = [];
  if (!m.map.airdrops) mapState.airdrops = [];
  const now = JSON.stringify([
    mapState.stormRods, mapState.lanterns, mapState.overclockTiles,
    mapState.randomHighlands, mapState.curseTiles, mapState.goldOres,
    mapState.powerTiles, mapState.healTiles,
    mapState.airdrops, hub.stage, hub.phase,
  ]);
  if (prev !== now) rebuildMapMechanics();
  else { updateRuinsGateVisual(); updateStormVisual(); updateMapHud(); updateWeatherVisual(); }
}
function nearRuinsGateClient() {
  if (hub.stage !== 'ruins' || !me.pos) return false;
  const pL = tileToWorld(12, -2), pR = tileToWorld(12, 2);
  return Math.hypot(me.pos.x - pL.x, me.pos.z - pL.z) <= 8 || Math.hypot(me.pos.x - pR.x, me.pos.z - pR.z) <= 8;
}
function ensureMapDom() {
  let d = $('mapHud');
  if (!d) {
    d = document.createElement('div');
    d.id = 'mapHud';
    document.body.appendChild(d);
    d.addEventListener('click', (e) => {
      const g = e.target.closest('[data-gate]');
      if (g) send({ type: 'ruins_gate', mode: g.dataset.gate });
    });
  }
  let b = $('mapBanner');
  if (!b) { b = document.createElement('div'); b.id = 'mapBanner'; b.className = 'hidden'; document.body.appendChild(b); }
  // 🧹 主打掉落＋隨機地形格統計移到左上資源面板正下方，減輕正上方中央堆疊
  let sd = $('stageSideHud');
  if (!sd) { sd = document.createElement('div'); sd.id = 'stageSideHud'; document.body.appendChild(sd); }
  return d;
}
let mapBannerTimer = 0;
function showMapBanner(html, kind = '', ms = 3200) {
  ensureMapDom();
  const b = $('mapBanner');
  b.className = kind; b.innerHTML = html;
  clearTimeout(mapBannerTimer);
  mapBannerTimer = setTimeout(() => b.classList.add('hidden'), ms);
}
function updateMapHud() {
  const d = ensureMapDom();
  const inStage = hub.phase !== 'hub' && hub.phase !== 'launching' && !!hub.stage;
  d.classList.toggle('hidden', !inStage);
  const sd = $('stageSideHud');
  sd.classList.toggle('hidden', !inStage);
  const sp = $('diffBanner');
  document.body.classList.toggle('preCombatHud', !!(inStage && sp && !sp.classList.contains('hidden')));
  if (!inStage) return;
  let h = '';
  let side = '';
  const ft = featuredDropText(hub.stage);
  if (ft) side += '<div class="mapPill dropPill" id="stageDropPill" title="主打掉落">🎯 ' + esc(ft) + '</div>';

  // 🎲 本場隨機特殊地形格摘要
  const ocN = (mapState.overclockTiles || []).length;
  const hlN = (mapState.randomHighlands || []).length;
  const cuN = (mapState.curseTiles || []).length;
  const oreN = (mapState.goldOres || []).length;
  const pwN = (mapState.powerTiles || []).length;
  const heN = (mapState.healTiles || []).length;
  const tParts = [];
  if (ocN > 0) tParts.push('⚡超頻×' + ocN);
  if (oreN > 0) tParts.push('💎金礦×' + oreN);
  if (hlN > 0) tParts.push('⛰️高地×' + hlN);
  if (cuN > 0) tParts.push('🟣詛咒×' + cuN);
  if (pwN > 0) tParts.push('🔥聚能×' + pwN);
  if (heN > 0) tParts.push('💚治癒×' + heN);
  if (tParts.length > 0) {
    side += '<div class="mapPill randTerrainPill" id="randomTerrainHud" title="本場地形科技加成生成的特殊地格">' + tParts.join(' · ') + '</div>';
  }

  // 🌩️ 當前突發天氣
  if (mapState.activeWeather && mapState.activeWeather.endsAt > Date.now()) {
    const w = mapState.activeWeather;
    const left = Math.max(0, Math.ceil((w.endsAt - Date.now()) / 1000));
    h += '<div class="mapPill weatherPill ' + esc(w.id) + '">' + esc(w.icon) + ' ' + esc(w.name) + '（' + left + 's）</div>';
  }

  // 📦 空投全隊強化
  if (mapState.teamBuff && mapState.teamBuff.endsAt > Date.now()) {
    const left = Math.max(0, Math.ceil((mapState.teamBuff.endsAt - Date.now()) / 1000));
    h += '<div class="mapPill buffPill">📦 ' + esc(mapState.teamBuff.name) + '（' + left + 's）</div>';
  }

  if (hub.stage === 'ruins') {
    const m = mapState.ruinsGate || 'none';
    const cd = mapState.ruinsGateCd || 0;
    const lbl = m === 'left' ? '封左路（走右）' : m === 'right' ? '封右路（走左）' : '兩路全開';
    h += '<div class="gatePanel"><div class="gateTitle">🗿 引流閘門：<b>' + lbl + '</b>' + (cd > 0 ? '（冷卻 ' + cd + 's）' : '（' + RUINS_GATE_COST + 'G）') + '</div><div class="gateBtns">'
      + '<button type="button" data-gate="none"' + (m === 'none' ? ' class="on"' : '') + '>全開</button>'
      + '<button type="button" data-gate="left"' + (m === 'left' ? ' class="on"' : '') + '>封左路</button>'
      + '<button type="button" data-gate="right"' + (m === 'right' ? ' class="on"' : '') + '>封右路</button>'
      + '</div><div class="gateHint">靠近閘門按 [E] 也能直接切換</div></div>';
  }
  if (hub.stage === 'storm') {
    h += '<div class="mapPill stormPill' + (mapState.stormActive ? ' on' : '') + '">' + (mapState.stormActive ? '⚡ 雷暴超頻中！避雷柱 4 格內塔攻速 +35%' : '⚡ 雷暴待機（偶數波觸發超頻）') + '</div>';
  }
  if (hub.stage === 'graveyard') {
    h += '<div class="mapPill lanternPill">🕯️ 驅魔提燈：光圈內怪物受傷 +25%</div>';
  }
  d.innerHTML = h;
  if (sd.innerHTML !== side) sd.innerHTML = side;
  positionStageSideHud();
}
// 側欄貼在左上資源面板正下方（面板高度會隨地板配額列變動）
let _stageSideSig = '';
function positionStageSideHud() {
  const sd = $('stageSideHud');
  const tl = document.querySelector('#hud .top-left');
  if (!sd || !tl) return;
  const hudHidden = !!($('hud') && $('hud').classList.contains('hidden')) || !!($('lobby') && !$('lobby').classList.contains('hidden'));
  sd.classList.toggle('hudHidden', !!hudHidden);
  // 20261229k 效能：每幀讀 getBoundingClientRect 會在 HUD 剛被改寫後強制 reflow；左側面板位置只在內容或視窗變動時才會變，沒變就沿用
  const sideSig = window.innerWidth + 'x' + window.innerHeight + '|' + (hudHidden ? 1 : 0) + '|' + tl.className + '|' + tl.innerHTML;
  if (sideSig === _stageSideSig) return;
  const r = tl.getBoundingClientRect();
  if (r.height > 0) {
    _stageSideSig = sideSig; sd.style.top = Math.round(r.bottom + 8) + 'px'; sd.style.left = Math.round(r.left) + 'px'; }
}
// 每秒刷新突發天氣／空投強化倒數膠囊
setInterval(() => {
  if (hub.phase === 'combat' && ((mapState.activeWeather && mapState.activeWeather.endsAt > Date.now()) || (mapState.teamBuff && mapState.teamBuff.endsAt > Date.now()))) {
    updateMapHud();
  }
}, 1000);

// ==================== 📍 多人連線滑鼠中鍵地面快速標記（Ping）====================
function pingRayPoint(e) {
  // 鎖定準心模式：用畫面中央；自由游標模式：用滑鼠游標位置
  let ndc = new THREE.Vector2(0, 0);
  if (!locked && e && Number.isFinite(e.clientX)) {
    const r = canvas.getBoundingClientRect();
    ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  }
  raycaster.setFromCamera(ndc, camera);
  const o = raycaster.ray.origin, d = raycaster.ray.direction;
  let groundT = Infinity, ground = null;
  if (d.y < -0.005) {
    const t = (FLOOR_Y - o.y) / d.y;
    if (t > 0 && t < 140) { groundT = t; ground = o.clone().addScaledVector(d, t); }
  }
  let best = null, bestT = groundT;
  const probe = (px, py, pz, rad, hgt, tag) => {
    let hitT = -1;
    for (let t = 0.3; t < Math.min(bestT, 120); t += 0.2) {
      const q = o.clone().addScaledVector(d, t);
      if (q.y >= py - 0.6 && q.y <= py + hgt && Math.hypot(q.x - px, q.z - pz) < rad) { hitT = t; break; }
    }
    if (hitT >= 0 && hitT < bestT) { bestT = hitT; best = { x: px, y: py, z: pz, tag }; }
  };
  for (const mv of mobViews.values()) { if (mv.alive === false) continue; const p = mv.group.position; probe(p.x, p.y, p.z, mv.boss ? 2.2 : 1.0, mv.boss ? 5 : 2.6, 'mob'); }
  for (const tv of towerViews.values()) { const p = tv.group.position; probe(p.x, p.y, p.z, 1.2, 3.2, 'tower'); }
  for (const v of monsterCrystalViews.values()) { if (!v.root.visible) continue; const p = v.root.position; probe(p.x, FLOOR_Y, p.z, 2.2, 7, 'crystal'); }
  if (best) return best;
  if (ground) return { x: ground.x, y: FLOOR_Y, z: ground.z, tag: 'ground' };
  return null;
}
function trySendPing(e) {
  if (!me.id || !ws || ws.readyState !== 1) return;
  if (invOpen || settingsOpen || lobbyOpen || inspectTowerId || playerProfileOpen || marketOpen || seedPanelOpen) return;
  const now = performance.now();
  if (now < pingLocalCdUntil) return;
  const hit = pingRayPoint(e);
  if (!hit) return;
  pingLocalCdUntil = now + 850;
  pingLastSent = { ...hit, at: Date.now() };
  send({ type: 'ping_marker', x: +hit.x.toFixed(2), y: +hit.y.toFixed(2), z: +hit.z.toFixed(2) });
}
function makePingLabel(text, color) {
  const c = document.createElement('canvas'); c.width = 320; c.height = 80;
  const g = c.getContext('2d');
  let fs = 34; g.font = 'bold ' + fs + 'px "Microsoft JhengHei", sans-serif';
  let tw = g.measureText(text).width;
  while (tw > 270 && fs > 16) { fs -= 2; g.font = 'bold ' + fs + 'px "Microsoft JhengHei", sans-serif'; tw = g.measureText(text).width; }
  const h = 58, w = Math.min(312, Math.max(90, tw + 36));
  const x = (320 - w) / 2, y = (80 - h) / 2, r = h / 2;
  g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.arc(x + w - r, y + r, r, -Math.PI / 2, Math.PI / 2);
  g.lineTo(x + r, y + h); g.arc(x + r, y + r, r, Math.PI / 2, Math.PI * 1.5); g.closePath();
  g.fillStyle = 'rgba(6, 20, 36, 0.82)'; g.fill();
  g.lineWidth = 4; g.strokeStyle = color || '#fde047'; g.stroke();
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.lineWidth = 5; g.strokeStyle = 'rgba(0,0,0,0.6)'; g.strokeText(text, 160, 41);
  g.fillStyle = '#fef9c3'; g.fillText(text, 160, 41);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  sp.renderOrder = 30; sp.scale.set(4.0, 1.0, 1);
  return sp;
}
function disposePingMarker(pm) {
  scene.remove(pm.group);
  pm.group.traverse((o) => { if (o.isMesh || o.isSprite) { if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } if (o.geometry && !o.isSprite) o.geometry.dispose(); } });
}
function spawnPingMarker(m) {
  if (!m || !Number.isFinite(m.x) || !Number.isFinite(m.z)) return;
  for (const [id, pm] of pingMarkers) if (pm.senderId === m.senderId) { disposePingMarker(pm); pingMarkers.delete(id); }
  while (pingMarkers.size >= 8) { const k = pingMarkers.keys().next().value; disposePingMarker(pingMarkers.get(k)); pingMarkers.delete(k); }
  const col = new THREE.Color(m.color || '#22d3ee');
  const grp = new THREE.Group();
  const gy = Number.isFinite(m.y) ? m.y : FLOOR_Y;
  grp.position.set(m.x, gy, m.z);
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.5, 5.6, 12, 1, true), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.72, depthWrite: false, side: THREE.DoubleSide }));
  beam.position.y = 2.8; grp.add(beam);
  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.1, 5.9, 8, 1, true), new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.95, depthWrite: false }));
  core.position.y = 2.95; grp.add(core);
  const rings = [];
  for (let i = 0; i < 2; i++) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 1.0, 36), new THREE.MeshBasicMaterial({ color: i ? 0xfde047 : col, transparent: true, opacity: 0.9, depthWrite: false, depthTest: false, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.12 + i * 0.02; ring.renderOrder = 25; grp.add(ring); rings.push(ring);
  }
  const base = new THREE.Mesh(new THREE.CircleGeometry(0.7, 28), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.35, depthWrite: false, depthTest: false }));
  base.rotation.x = -Math.PI / 2; base.position.y = 0.06; grp.add(base);
  const diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.42), new THREE.MeshBasicMaterial({ color: 0xfde047 }));
  diamond.position.y = 6.0; grp.add(diamond);
  const label = makePingLabel(m.label || ('📍 ' + (m.senderName || '玩家')), m.color);
  label.position.y = 3.4; grp.add(label);
  scene.add(grp);
  pingMarkers.set(m.id, { group: grp, beam, core, rings, base, diamond, label, born: performance.now(), senderId: m.senderId, labelText: m.label });
  if (audio && audio.playSfx) pingSfxOk = audio.playSfx('pingMarker') || pingSfxOk;
}
function updatePingMarkers(dt) {
  if (!pingMarkers.size) return;
  const now = performance.now();
  for (const [id, pm] of pingMarkers) {
    const age = (now - pm.born) / 1000;
    if (age >= 4.5) { disposePingMarker(pm); pingMarkers.delete(id); continue; }
    const fade = age > 3.7 ? Math.max(0, 1 - (age - 3.7) / 0.8) : 1;
    const pop = age < 0.25 ? 0.4 + 0.6 * (age / 0.25) : 1;
    pm.beam.material.opacity = 0.72 * fade; pm.core.material.opacity = 0.95 * fade;
    pm.beam.scale.set(pop, 1, pop);
    pm.rings.forEach((rg, i) => {
      const ph = ((age * 0.9) + i * 0.5) % 1;
      const k = 0.6 + ph * 2.2; rg.scale.set(k, k, 1);
      rg.material.opacity = 0.95 * (1 - ph) * fade;
    });
    pm.base.material.opacity = 0.35 * fade;
    pm.diamond.rotation.y += dt * 2.5;
    pm.diamond.position.y = 6.0 + Math.sin(age * 4) * 0.15;
    pm.label.material.opacity = fade;
    pm.label.position.y = 3.4 + Math.sin(age * 3) * 0.1;
  }
}


// ---------- 🧭 新手開局 3 步引導條 ----------
const starterGuideEl = document.createElement('div');
starterGuideEl.id = 'starterGuide';
starterGuideEl.className = 'hidden';
document.body.appendChild(starterGuideEl);
let starterGuideSkipped = false, starterGuideSig = '', starterGuideHideTimer = 0;
function starterGuideSteps() {
  const started = gs.crystalState === 'active' || gs.crystalState === 'shattered' || gs.endlessWave >= 1;
  return [
    { done: towerViews.size >= 1, text: '蓋 1 座防禦塔備戰' },
    { done: !!cropState.seedId, text: '種下發芽種子' },
    { done: started, text: '種下種子 3 秒自動開戰' },
  ];
}
function updateStarterGuide() {
  const el = starterGuideEl;
  if (hub.phase !== 'combat') starterGuideSkipped = false;
  const inPrep = hub.phase === 'combat' && gs.crystalState !== 'active' && gs.crystalState !== 'shattered' && !(gs.endlessWave >= 1);
  const show = inPrep && !starterGuideSkipped;
  if (!show) {
    if (!el.classList.contains('hidden') && !el.classList.contains('fadeOut')) {
      el.classList.add('fadeOut');
      clearTimeout(starterGuideHideTimer);
      starterGuideHideTimer = setTimeout(() => { el.classList.add('hidden'); el.classList.remove('fadeOut'); }, 450);
    }
    return;
  }
  clearTimeout(starterGuideHideTimer);
  el.classList.remove('hidden', 'fadeOut');
  const steps = starterGuideSteps();
  const sig = steps.map((s) => (s.done ? 1 : 0)).join('');
  if (sig !== starterGuideSig) {
    starterGuideSig = sig;
    el.innerHTML = '<div class="sgTitle">🧭 開局 3 步 <button type="button" class="sgSkip" title="略過引導">略過</button></div>'
      + steps.map((s, i) => '<div class="sgStep' + (s.done ? ' done' : '') + '"><span class="sgNo">' + ['①', '②', '③'][i] + '</span><span class="sgTxt">' + s.text + '</span><span class="sgMark">' + (s.done ? '✅' : '○') + '</span></div>').join('');
  }
}
starterGuideEl.addEventListener('click', (e) => {
  if (e.target.closest('.sgSkip')) { starterGuideSkipped = true; updateStarterGuide(); }
});
starterGuideEl.addEventListener('mousedown', (e) => e.stopPropagation());
setInterval(updateStarterGuide, 300);

// ---------- 🏆 結算：防禦塔輸出 MVP ----------
function towerMvpHtml(list, total) {
  const arr = Array.isArray(list) ? list : [];
  let h = '<div class="mvpBox"><div class="mvpHead">🏆 防禦塔輸出 MVP（Top 5）' + (total > 0 ? '<small>全隊防禦塔總傷害 ' + Math.round(total).toLocaleString() + '</small>' : '') + '</div>';
  if (!arr.length) return h + '<div class="mvpEmpty">本場沒有防禦塔造成傷害</div></div>';
  const maxPct = Math.max(1, ...arr.map((r) => r.pct || 0));
  h += arr.map((r, i) => {
    const gears = (r.gears || []).map((g) => '<span class="mvpGear" style="--rc:' + ((GEAR_RARITIES[g.rarity] || {}).color || '#cbd5e1') + '">' + (g.icon || '⚙️') + ' ' + esc(g.name || '') + '</span>').join('');
    return '<div class="mvpRow' + (i === 0 ? ' mvp1' : '') + '">'
      + '<div class="mvpRank">' + (i === 0 ? '<span class="mvpCrown">👑 MVP</span>' : '#' + (i + 1)) + '</div>'
      + '<div class="mvpMain"><div class="mvpName"><b>' + esc(r.name || '') + '</b> <span class="mvpLv">Lv.' + (r.level || 1) + '</span>'
      + (r.branchName ? ' <span class="mvpBranch">⚜️ ' + esc(r.branchName) + '</span>' : '')
      + ' <span class="mvpOwner">· ' + esc(r.ownerName || '玩家') + (r.removed ? '（已拆除）' : '') + '</span></div>'
      + '<div class="mvpGears">' + (gears || '<span class="mvpGear none">未裝專屬裝備</span>') + '</div>'
      + '<div class="mvpBar"><i style="width:' + Math.max(3, Math.round(((r.pct || 0) / maxPct) * 100)) + '%"></i></div></div>'
      + '<div class="mvpDmg"><b>' + Math.round(r.damage || 0).toLocaleString() + '</b><small>' + (r.pct || 0) + '%</small></div>'
      + '</div>';
  }).join('');
  return h + '</div>';
}


// ==================== ⭐ 角色等級 HUD 與升級提示 ====================
function personalTechLineHtml(tv) {
  const pt = tv && tv.personalTech;
  if (!pt || !pt.active) return '<div class="tiPersonalTech empty">⭐ 4 向分支星盤：尚未投入素材（大廳 → 戰術室 → ⭐ 專屬科技樹）</div>';
  const lines = describeTowerPersonalTech(pt);
  return '<div class="tiPersonalTech">🌳 專屬科技樹加成【' + esc(towerTechSummaryTitle(pt)) + '】<small>已投入 ' + (pt.spent || 0) + ' 點</small><div class="tiPtTags">' + lines.map((x) => '<span>' + esc(x) + '</span>').join('') + '</div></div>';
}
function metaLvOf(tv) { return Math.max(1, Math.floor(Number(tv && tv.metaLv) || 1)); }
function setPlayerLevelHud(pl) {
  if (!pl) return;
  meta.playerLevel = pl;
  const b = $('plvBadge'); if (b) b.textContent = 'Lv.' + pl.level;
  const f = $('plvFill'); if (f) f.style.width = Math.round((pl.pct || 0) * 100) + '%';
  const e = $('plvExp'); if (e) e.textContent = pl.maxLevel ? 'MAX' : (pl.curExp + '/' + pl.nextExp);
  updateGlobalTechTabBadge();
}
function showLevelUpToast(title, sub, tower) {
  const host = $('levelUpHost'); if (!host) return;
  while (host.children.length >= 2) host.firstChild.remove();
  const el = document.createElement('div');
  el.className = 'levelUpToast' + (tower ? ' tower' : '');
  el.textContent = title;
  if (sub) { const sm = document.createElement('small'); sm.textContent = sub; el.appendChild(sm); }
  host.appendChild(el);
  setTimeout(() => el.remove(), 3700);
}
function refreshLevelsProfile(m) {
  if (!(playerProfileOpen && inspectedProfile && inspectedProfile.isSelf)) return;
  const patch = {};
  if (m.playerLevel) patch.playerLevel = m.playerLevel;
  if (m.towerMeta) patch.towerMeta = m.towerMeta;
  if (m.diamonds !== undefined) patch.diamonds = m.diamonds;
  if (Object.keys(patch).length) updateOpenProfileData(patch);
}

// ==================== 🔎 準心／滑鼠指向特殊格子：用途介紹小卡 ====================
const tileTipEl = (() => {
  const el = document.createElement('div');
  el.id = 'tileTip';
  el.setAttribute('aria-hidden', 'true');
  document.body.appendChild(el);
  return el;
})();
let tileTipMouse = null;      // { x, y } 最近滑鼠位置（client 座標）
let tileTipDirty = true;
let tileTipLastCheck = 0;
let tileTipSig = '';
let tileTipShown = false;
document.addEventListener('mousemove', (e) => { tileTipMouse = { x: e.clientX, y: e.clientY }; tileTipDirty = true; }, { passive: true });
document.addEventListener('mouseleave', () => { tileTipMouse = null; tileTipDirty = true; });
window.addEventListener('blur', () => { tileTipMouse = null; tileTipDirty = true; });

const _ttO = new THREE.Vector3(), _ttD = new THREE.Vector3();
function tileTipBlocked() {
  if (!me.id || lobbyOpen || settingsOpen || invOpen || inspectTowerId || playerProfileOpen || marketOpen || seedPanelOpen) return true;
  if (typeof classPanelOpen === 'function' && classPanelOpen()) return true;
  for (const id of ['harvestModal', 'stageResult', 'gearFusionPanel', 'seedPanel']) { const e = $(id); if (e && !e.classList.contains('hidden')) return true; }
  if (stageIntro && stageIntro.isActive && stageIntro.isActive()) return true;
  if (!locked) {
    if (!tileTipMouse) return true;
    const under = document.elementFromPoint(tileTipMouse.x, tileTipMouse.y);
    if (under && under !== canvas) return true;
  }
  return false;
}
// 沿視線步進，找到第一個碰到地面（含高地／峽谷牆高度）的格子
function tileTipPick(ndcX, ndcY) {
  raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
  _ttO.copy(raycaster.ray.origin); _ttD.copy(raycaster.ray.direction);
  let prevAbove = true;
  for (let t = 0.3; t < 160; t += 0.18) {
    const x = _ttO.x + _ttD.x * t, y = _ttO.y + _ttD.y * t, z = _ttO.z + _ttD.z * t;
    const { gx, gz } = worldToTile(x, z);
    const k = tkey(gx, gz);
    let top = FLOOR_Y;
    if (highlandTiles.has(k)) top = FLOOR_Y + HIGHLAND_BONUS_Y;
    else if (canyonWalls.has(k)) top = FLOOR_Y + 4.6;
    const c = tileToWorld(gx, gz);
    const inside = Math.abs(x - c.x) <= TILE_SIZE / 2 && Math.abs(z - c.z) <= TILE_SIZE / 2;
    if (inside && y <= top + 0.05 && prevAbove) return { gx, gz, k, x, z, t };
    prevAbove = y > top + 0.05;
    if (y < -20) break;
  }
  return null;
}
function tileTipInfo(hit) {
  const k = hit.k;
  const inStage = !hubActive();
  const pct = (v) => Math.round(v * 100) + '%';
  // 怪物水晶／出怪點
  if (monsterTiles.has(k)) {
    for (const v of monsterCrystalViews.values()) {
      const isl = MONSTER_ISLANDS.find((m) => m.id === v.id);
      if (isl && Math.max(Math.abs(isl.tile.gx - hit.gx), Math.abs(isl.tile.gz - hit.gz)) <= 2) {
        return { icon: '🌀', name: (isl.id > 0 ? v.labelText : '怪物水晶') , tag: '出怪點', color: '#f87171',
          desc: '怪物從這裡出生；鋪地板把這裡和中央核心連通後才能開戰，怪物會沿連通路徑前進。' };
      }
    }
    return { icon: '🌀', name: '怪物島地面', tag: '出怪區', color: '#f87171', desc: '怪物出生的島嶼，不能在上面蓋塔或鋪設。' };
  }
  if (!inStage) return null;
  // 中央沃土／發芽種子地塊
  if (cropRoot && cropRoot.visible && Math.hypot(hit.x - CORE_POS.x, hit.z - CORE_POS.z) <= 2.1) {
    let d = '開戰前靠近按 [E] 種下難度種子；作物隨波次成長，遊戲結束時會直接結算並跳出獎勵介面。';
    if (cropState.seedId) d = (cropState.info && cropState.info.seedName ? cropState.info.seedName + ' · ' : '') + (hub.phase === 'harvest' ? '已成熟！結算獎勵已直接發放。' : '成長 ' + (cropState.cropStage || 0) + '/4，遊戲結束時會直接結算並跳出獎勵介面。');
    return { icon: '🌱', name: '中央沃土', tag: '種子地塊', color: '#86efac', desc: d };
  }
  // 遺跡引流閘門
  if (hub.stage === 'ruins') {
    const c0 = MONSTER_ISLANDS[0].tile;
    const turns = c0.gx === 14 ? 0 : c0.gz === 14 ? 1 : c0.gx === -14 ? 2 : c0.gz === -14 ? 3 : 0;
    let bgx = hit.gx, bgz = hit.gz;
    for (let i = 0; i < (4 - turns) % 4; i++) { const nx = bgz; bgz = -bgx; bgx = nx; } // 轉回基準方位
    hit._gate = bgx === 12 && (bgz === -2 || bgz === 2) ? bgz : 0;
  }
  if (hub.stage === 'ruins' && hit._gate) {
    const side = hit._gate === -2 ? '左' : '右';
    return { icon: '🚪', name: '遺跡引流閘門（' + side + '）', tag: '路徑機關', color: '#22d3ee',
      desc: '花 ' + RUINS_GATE_COST + 'G 切換閘門，把怪物引導到左／右路線（冷卻 ' + Math.round(RUINS_GATE_COOLDOWN_MS / 1000) + ' 秒）。' };
  }
  const tb = mapState.terrainBuffs || {};
  // 金礦石
  for (const o of mapState.goldOres || []) {
    if (!o || o.broken) continue;
    if (o.gx === hit.gx && o.gz === hit.gz) {
      const radTiles = (TOWER_DEFS.miner.oreRadius || 6.0) / TILE_SIZE;
      const lv = tb.goldOreLv || 0;
      const mult = lv > 0 && tb.oreBoostMult ? tb.oreBoostMult : 2;
      const flr = lv > 0 && tb.oreFloorBonus ? tb.oreFloorBonus : 2;
      return { icon: '💎', name: '發光金礦石' + (lv > 0 ? '（Lv.' + lv + '）' : ''), tag: '資源', color: '#fde047',
        desc: '附近 ' + radTiles + ' 格內挖礦塔產金 ×' + mult + '。戰鬥中用技能或靠近按 [E] 敲 ' + (o.maxHp || 3) + ' 下可擊破，全隊得金幣與 +' + flr + ' 地板建材。' };
    }
  }
  // 詛咒沼澤
  if ((mapState.curseTiles || []).includes(k)) {
    const lv = tb.curseLv || 0;
    const slow = (lv > 0 && tb.curseSlow) ? tb.curseSlow : CURSE_TILE_SLOW;
    const vuln = (lv > 0 && tb.curseVuln) ? tb.curseVuln : CURSE_TILE_VULN;
    return { icon: '🟣', name: '詛咒地格' + (lv > 0 ? '（Lv.' + lv + '）' : ''), tag: '特殊符文格', color: '#c084fc',
      desc: '怪物經過時移速 -' + pct(slow) + '，且受到的傷害 +' + pct(vuln) + '。' };
  }
  // 超頻格
  if ((mapState.overclockTiles || []).includes(k)) {
    const lv = tb.overclockLv || 0;
    const haste = (lv > 0 && tb.overclockHaste) ? tb.overclockHaste : OVERCLOCK_TILE_HASTE;
    return { icon: '⚡', name: '金色超頻格' + (lv > 0 ? '（Lv.' + lv + '）' : ''), tag: '特殊地形', color: '#facc15',
      desc: '蓋在上面的防禦塔攻速 +' + pct(haste) + '。' };
  }
  // 聚能增幅格
  if ((mapState.powerTiles || []).includes(k)) {
    const lv = tb.powerLv || 0;
    const dmg = (lv > 0 && tb.powerDmgBonus) ? tb.powerDmgBonus : 0.18;
    return { icon: '🔥', name: '聚能增幅格' + (lv > 0 ? '（Lv.' + lv + '）' : ''), tag: '特殊地形', color: '#fb923c',
      desc: '蓋在上面的防禦塔傷害 +' + pct(dmg) + '。' };
  }
  // 翠綠治癒泉
  if ((mapState.healTiles || []).includes(k)) {
    const lv = tb.healLv || 0;
    const heal = (lv > 0 && tb.healPctPerSec) ? tb.healPctPerSec : 0.06;
    return { icon: '💚', name: '翠綠治癒泉' + (lv > 0 ? '（Lv.' + lv + '）' : ''), tag: '回復地形', color: '#34d399',
      desc: '玩家站立其上每秒持續回復 +' + pct(heal) + ' 最大生命。' };
  }
  // 高地
  if (highlandTiles.has(k) || (mapState.randomHighlands || []).includes(k)) {
    const lv = tb.highlandLv || 0;
    const rng = (lv > 0 && tb.highlandRangeBonus) ? tb.highlandRangeBonus : HIGHLAND_RANGE_BONUS;
    const dmg = (lv > 0 && tb.highlandDmgBonus) ? tb.highlandDmgBonus : 0;
    return { icon: '⛰️', name: '天然高地' + (lv > 0 ? '（Lv.' + lv + '）' : ''), tag: '高台', color: '#34d399',
      desc: '蓋在上面的防禦塔射程 +' + pct(rng) + (dmg > 0 ? '、傷害 +' + pct(dmg) : '') + '，站得更高視野更廣。' };
  }
  // 避雷柱
  for (const r of mapState.stormRods || []) {
    if (r.gx === hit.gx && r.gz === hit.gz) return { icon: '🌩️', name: '避雷柱', tag: '地圖機關', color: '#93c5fd', desc: '雷暴期間，' + STORM_ROD_RADIUS + ' 格內的防禦塔攻速 +' + pct(STORM_ROD_HASTE) + '。' };
  }
  // 提燈
  for (const l of mapState.lanterns || []) {
    if (l.gx === hit.gx && l.gz === hit.gz) return { icon: '🏮', name: '墓園提燈', tag: '地圖機關', color: '#fde68a', desc: '光圈 ' + LANTERN_RADIUS + ' 格內的怪物受到的傷害 +' + pct(LANTERN_VULN) + '。' };
  }
  // 免費石板路
  if (freePathTiles.has(k) && playerTiles.has(k)) {
    return { icon: '🧱', name: '免費石板路', tag: '系統鋪設', color: '#cbd5e1',
      desc: '系統免費鋪好的最短路徑，不扣地板配額；鋪出替代繞路後可拆除（拆除不退配額）。' };
  }
  return null;
}
function hideTileTip() {
  if (!tileTipShown) return;
  tileTipShown = false;
  tileTipEl.classList.remove('show');
}
function updateTileTip() {
  const now = performance.now();
  if (!locked && !tileTipDirty && now - tileTipLastCheck < 250) return;
  if (now - tileTipLastCheck < 60) return;
  tileTipLastCheck = now; tileTipDirty = false;
  if (tileTipBlocked()) { hideTileTip(); return; }
  let ndcX = 0, ndcY = 0, ax, ay;
  const r = canvas.getBoundingClientRect();
  if (locked) { ax = window.innerWidth / 2; ay = window.innerHeight / 2; }
  else {
    ax = tileTipMouse.x; ay = tileTipMouse.y;
    ndcX = ((ax - r.left) / r.width) * 2 - 1;
    ndcY = -((ay - r.top) / r.height) * 2 + 1;
  }
  const hit = tileTipPick(ndcX, ndcY);
  const info = hit ? tileTipInfo(hit) : null;
  if (!info) { hideTileTip(); return; }
  const sig = info.name + '|' + info.desc;
  if (sig !== tileTipSig) {
    tileTipSig = sig;
    tileTipEl.innerHTML = '<div class="ttHead"><span class="ttIco">' + info.icon + '</span><b>' + esc(info.name) + '</b><span class="ttTag">' + esc(info.tag) + '</span></div><div class="ttDesc">' + esc(info.desc) + '</div>';
    tileTipEl.style.setProperty('--ttc', info.color);
  }
  const w = tileTipEl.offsetWidth || 260, h = tileTipEl.offsetHeight || 70;
  let lx = ax + (locked ? 22 : 18), ly = ay + (locked ? 22 : 20);
  if (lx + w > window.innerWidth - 8) lx = ax - w - 18;
  if (ly + h > window.innerHeight - 8) ly = ay - h - 18;
  tileTipEl.style.transform = 'translate(' + Math.round(Math.max(8, lx)) + 'px,' + Math.round(Math.max(8, ly)) + 'px)';
  if (!tileTipShown) { tileTipShown = true; tileTipEl.classList.add('show'); }
}
tileTipReady = true;


// ==================== 🃏 波末 Roguelike 三選一 UI（v20261223k → v20261223u 肉鴿大字速讀卡）====================
function updateGoldUI() { const el = $('goldText'); if (el) el.textContent = String(Math.floor(me.gold || 0)); syncMerchantShopGold(); }
const WAVE_DRAFT_LOCK_MS = 500; // 開啟後前 0.5 秒防誤觸（滑鼠點擊與鍵盤 1/2/3 一律忽略）
const waveDraftState = { open: false, wave: 0, choices: [], expiresAt: 0, durationMs: 15000, timerId: null, picking: false, openedAt: -1e9, lockTimer: null, lockRaf: 0 };

// 各張卡的「核心速讀大字」＋分類（依 shared/world.js WAVE_DRAFT_CARDS 的固定效果值）
// cat: dmg 攻擊輸出（暖橘紅）／spd 攻速・射程・控場（電光青）／exp 擴編・地板・升級（翡翠綠）／econ 經濟金幣（耀金）／def 防禦輔助（紫藍）
const WAVE_DRAFT_VIEW = {
  gold_common:       { cat: 'econ', catLabel: '經濟', ico: 'coin',    num: '', unit: 'G', label: '純金幣總計', note: '只有金幣，不會另外再加一份' },
  gold_rare:         { cat: 'econ', catLabel: '經濟', ico: 'coin',    num: '', unit: 'G', label: '純金幣總計', note: '只有金幣，不會另外再加一份' },
  gold_legendary:    { cat: 'econ', catLabel: '經濟', ico: 'coin',    num: '', unit: 'G', label: '純金幣總計', note: '只有金幣，不會另外再加一份' },
  floor_common:      { cat: 'exp',  catLabel: '擴編', ico: 'floor',   num: '+4',  unit: '塊', label: '全隊地板建材', note: '擴建迷宮，拉長怪物路線' },
  floor_rare:        { cat: 'exp',  catLabel: '擴編', ico: 'floor',   num: '+7',  unit: '塊', label: '全隊地板建材', note: '加速拉長怪物路線' },
  floor_legendary:   { cat: 'exp',  catLabel: '擴編', ico: 'floor',   num: '+12', unit: '塊', label: '全隊地板建材', note: '大幅拓展戰場版圖' },
  cap_common:        { cat: 'exp',  catLabel: '塔位', ico: 'tower',   num: '+1',  unit: '座', label: '防禦塔上限', note: '本局個人與全隊上限同步提升' },
  cap_rare:          { cat: 'exp',  catLabel: '塔位', ico: 'tower',   num: '+2',  unit: '座', label: '防禦塔上限', note: '本局個人與全隊上限同步提升' },
  cap_legendary:     { cat: 'exp',  catLabel: '塔位', ico: 'tower',   num: '+3',  unit: '座', label: '防禦塔上限', note: '本局個人與全隊上限同步提升' },
  dmg_common:        { cat: 'dmg',  catLabel: '攻擊', ico: 'sword',   num: '+10%', unit: '', label: '所有防禦塔傷害', note: '本局持續生效' },
  dmg_rare:          { cat: 'dmg',  catLabel: '攻擊', ico: 'fire',    num: '+20%', unit: '', label: '所有防禦塔傷害', note: '本局持續生效' },
  rate_common:       { cat: 'spd',  catLabel: '攻速', ico: 'bolt',    num: '+10%', unit: '', label: '所有防禦塔攻速', note: '本局持續生效' },
  range_common:      { cat: 'spd',  catLabel: '射程', ico: 'scope',   num: '+10%', unit: '', label: '所有防禦塔射程', note: '本局持續生效' },
  crit_rare:         { cat: 'dmg',  catLabel: '暴擊', ico: 'crit',    num: '+8%',  unit: '', label: '防禦塔暴擊率', note: '同時暴擊傷害 +25%' },
  upgrade_rare:      { cat: 'exp',  catLabel: '升級', ico: 'upgrade', num: '+1',  unit: '座', label: '免費升級防禦塔', note: '隨機升級你場上的塔；無可升改發 160G' },
  upgrade_legendary: { cat: 'exp',  catLabel: '升級', ico: 'upgrade', num: '+2',  unit: '座', label: '免費升級防禦塔', note: '隨機升級你場上的塔；不足每座改發 160G' },
  core_repair:       { cat: 'def',  catLabel: '防禦', ico: 'heart',   num: '+5',  unit: '',  label: '核心最大生命', note: '並立即回復 5 點核心生命' },
  gold_overdrive:    { cat: 'econ', catLabel: '經濟', ico: 'spark',   num: '+50%', unit: '', label: '下波挖礦與金錢卡', note: '下一波結算時額外加成' },
  armor_pierce:      { cat: 'dmg',  catLabel: '攻擊', ico: 'pierce',  num: '50%',  unit: '', label: '無視敵人護甲', note: '你的防禦塔與技能皆生效' },
  build_discount:    { cat: 'econ', catLabel: '折扣', ico: 'tag',     num: '-12%', unit: '', label: '建塔與升塔費用', note: '本局可疊加至 -36%' },
};
const WAVE_DRAFT_CAT_FALLBACK = { econ: ['econ', '經濟'], floor: ['exp', '擴編'], cap: ['exp', '塔位'], tower: ['dmg', '強化'], upgrade: ['exp', '升級'], core: ['def', '防禦'], special: ['def', '特殊'] };

// 置中發光純向量 SVG 圖示（不用 emoji，Windows 不會變方框）
function wdSvg(kind) {
  const S = 'fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"';
  const P = {
    coin: '<circle cx="32" cy="32" r="21" fill="currentColor" opacity=".22"/><circle cx="32" cy="32" r="21" ' + S + '/><circle cx="32" cy="32" r="14" ' + S + ' stroke-width="2.2" opacity=".8"/><path d="M32 21v22M26 27h9a4 4 0 0 1 0 8h-6a4 4 0 0 0 0 8h9" ' + S + ' stroke-width="2.8"/>',
    floor: '<path d="M32 10 54 21 32 32 10 21Z" fill="currentColor" opacity=".35"/><path d="M32 10 54 21 32 32 10 21Z" ' + S + '/><path d="M10 21v10l22 11 22-11V21" ' + S + '/><path d="M10 35v9l22 11 22-11v-9" ' + S + ' opacity=".7"/><path d="M32 32v10" ' + S + ' opacity=".7"/>',
    tower: '<path d="M20 54V24h6v-7h5v7h2v-7h5v7h6v30Z" fill="currentColor" opacity=".3"/><path d="M20 54V24h6v-7h5v7h2v-7h5v7h6v30" ' + S + '/><path d="M14 54h36" ' + S + '/><path d="M29 54v-9a3 3 0 0 1 6 0v9" ' + S + '/><path d="M32 17V6l9 4-9 4" ' + S + ' stroke-width="2.6"/>',
    sword: '<path d="M40 8h12v12L30 42l-8-8Z" fill="currentColor" opacity=".28"/><path d="M40 8h12v12L30 42l-8-8Z" ' + S + '/><path d="M18 38l8 8M22 46l-8 8M14 42l8 8" ' + S + '/><path d="m24 8 22 22 8 4-4-8L28 4" fill="currentColor" opacity=".18"/><path d="m24 8 4-4 22 22 4 8-8-4Z" ' + S + ' opacity=".85"/>',
    fire: '<path d="M33 6c2 9 13 13 13 27a14 14 0 0 1-28 0c0-7 4-11 7-15 1 4 3 6 5 7-1-7 0-13 3-19Z" fill="currentColor" opacity=".3"/><path d="M33 6c2 9 13 13 13 27a14 14 0 0 1-28 0c0-7 4-11 7-15 1 4 3 6 5 7-1-7 0-13 3-19Z" ' + S + '/><path d="M32 36c4 3 6 6 6 9a6 6 0 0 1-12 0c0-3 2-6 6-9Z" fill="currentColor" opacity=".7"/>',
    bolt: '<path d="M36 5 16 35h13l-3 24 22-32H34Z" fill="currentColor" opacity=".35"/><path d="M36 5 16 35h13l-3 24 22-32H34Z" ' + S + '/>',
    scope: '<circle cx="32" cy="32" r="19" ' + S + '/><circle cx="32" cy="32" r="7" fill="currentColor" opacity=".35"/><path d="M32 5v12M32 47v12M5 32h12M47 32h12" ' + S + '/><circle cx="32" cy="32" r="2.5" fill="currentColor"/>',
    crit: '<path d="M32 6v12M32 46v12M6 32h12M46 32h12M14 14l8 8M42 42l8 8M50 14l-8 8M22 42l-8 8" ' + S + '/><circle cx="32" cy="32" r="9" fill="currentColor" opacity=".4"/><circle cx="32" cy="32" r="9" ' + S + '/>',
    upgrade: '<path d="M32 8 50 28H40v10H24V28H14Z" fill="currentColor" opacity=".35"/><path d="M32 8 50 28H40v10H24V28H14Z" ' + S + '/><path d="M20 46h24M20 55h24" ' + S + '/>',
    heart: '<path d="M32 55 12 35a12 12 0 0 1 20-13 12 12 0 0 1 20 13Z" fill="currentColor" opacity=".32"/><path d="M32 55 12 35a12 12 0 0 1 20-13 12 12 0 0 1 20 13Z" ' + S + '/><path d="M32 27v14M25 34h14" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>',
    spark: '<path d="M30 6c1 12 8 19 20 22-12 3-19 10-20 22-1-12-8-19-20-22 12-3 19-10 20-22Z" fill="currentColor" opacity=".35"/><path d="M30 6c1 12 8 19 20 22-12 3-19 10-20 22-1-12-8-19-20-22 12-3 19-10 20-22Z" ' + S + '/><path d="M50 6v10M45 11h10" ' + S + ' stroke-width="2.6"/>',
    snow: '<path d="M32 6v52M9.5 19l45 26M9.5 45l45-26" ' + S + '/><path d="m26 11 6 5 6-5M26 53l6-5 6 5M12 27l1-8 8 1M52 37l-1 8-8-1M12 37l1 8 8-1M52 27l-1-8-8 1" ' + S + ' stroke-width="2.6"/>',
    pierce: '<path d="M32 4 40 16v22h-16V16Z" fill="currentColor" opacity=".35"/><path d="M32 4 40 16v22h-16V16Z" ' + S + '/><path d="M18 42h28M32 42v16" ' + S + '/><path d="M8 24 18 30M56 24 46 30M8 40l8-2M56 40l-8-2" ' + S + ' stroke-width="2.6" opacity=".8"/>',
    tag: '<path d="M8 30 30 8h24v24L32 54Z" fill="currentColor" opacity=".3"/><path d="M8 30 30 8h24v24L32 54Z" ' + S + '/><circle cx="44" cy="18" r="4" ' + S + ' stroke-width="2.6"/><path d="M24 38 36 26" ' + S + ' stroke-width="2.6"/><circle cx="25" cy="27" r="2.6" fill="currentColor"/><circle cx="35" cy="37" r="2.6" fill="currentColor"/>',
  };
  return '<svg class="wdSvg" viewBox="0 0 64 64" aria-hidden="true" focusable="false">' + (P[kind] || P.spark) + '</svg>';
}
function wdViewOf(c) {
  const v = WAVE_DRAFT_VIEW[c.id];
  if (v) return v;
  const fb = WAVE_DRAFT_CAT_FALLBACK[c.cat] || ['def', '強化'];
  const m = String(c.desc || '').match(/[+\-−]\s?\d+%?/);
  return { cat: fb[0], catLabel: fb[1], ico: 'spark', num: m ? m[0].replace(/\s/g, '').replace('−', '-') : '★', unit: '', label: c.name || '強化', note: c.desc || '' };
}

function waveDraftLocked() {
  return waveDraftState.open && (performance.now() - waveDraftState.openedAt) < WAVE_DRAFT_LOCK_MS;
}
function clearWaveDraftLockTimers() {
  if (waveDraftState.lockTimer) { clearTimeout(waveDraftState.lockTimer); waveDraftState.lockTimer = null; }
  if (waveDraftState.lockRaf) { cancelAnimationFrame(waveDraftState.lockRaf); waveDraftState.lockRaf = 0; }
}
function unlockWaveDraftIfReady() {
  const el = $('waveDraftModal');
  if (!waveDraftState.open || !el) return;
  const left = WAVE_DRAFT_LOCK_MS - (performance.now() - waveDraftState.openedAt);
  if (left > 0) { waveDraftState.lockTimer = setTimeout(unlockWaveDraftIfReady, left + 5); return; }
  el.classList.remove('wdLocked');
  el.classList.add('wdReady');
}

function closeWaveDraftModal() {
  waveDraftState.open = false;
  waveDraftState.picking = false;
  if (waveDraftState.timerId) { clearInterval(waveDraftState.timerId); waveDraftState.timerId = null; }
  clearWaveDraftLockTimers();
  const el = $('waveDraftModal');
  if (el) { el.classList.add('hidden'); el.classList.remove('wdEnter', 'wdLocked', 'wdReady'); }
}

function updateWaveDraftTimer() {
  if (!waveDraftState.open) return;
  const leftMs = Math.max(0, waveDraftState.expiresAt - Date.now());
  const leftSec = Math.ceil(leftMs / 1000);
  const pct = Math.max(0, Math.min(100, (leftMs / Math.max(1000, waveDraftState.durationMs)) * 100));
  const txt = $('waveDraftTimerTxt');
  const fill = $('waveDraftTimerFill');
  if (txt) txt.textContent = leftSec + 's';
  if (fill) {
    fill.style.width = pct.toFixed(1) + '%';
    fill.parentElement && fill.parentElement.classList.toggle('wdUrgent', leftSec <= 5);
  }
  if (leftMs <= 0 && waveDraftState.timerId) {
    clearInterval(waveDraftState.timerId);
    waveDraftState.timerId = null;
  }
}

function pickWaveDraftCard(cardId) {
  if (!waveDraftState.open || waveDraftState.picking) return false;
  if (waveDraftLocked()) {
    // 0.5 秒防誤觸：忽略這次點擊／按鍵，卡片輕晃提示「鎖定中」
    const el = $('waveDraftModal');
    if (el) { el.classList.remove('wdShake'); void el.offsetWidth; el.classList.add('wdShake'); }
    return false;
  }
  const pickedCard = waveDraftState.choices.find((c) => c.id === cardId);
  if (!pickedCard) return false;
  waveDraftState.picking = true;
  send({ type: 'wave_draft_pick', wave: waveDraftState.wave, cardId });
  try { audio.playSfx('draftPick', { rarity: pickedCard.rarity || 'common' }); } catch (e) {}
  closeWaveDraftModal();
  return true;
}

function openWaveDraftModal(m) {
  const el = $('waveDraftModal');
  const cardsEl = $('waveDraftCards');
  if (!el || !cardsEl) return;
  closeWaveDraftModal();
  const choices = Array.isArray(m.choices) ? m.choices : [];
  if (!choices.length) return;
  const durMs = Math.max(3000, (Number(m.durationSec) || 15) * 1000);
  const offset = m.serverNow ? (Date.now() - Number(m.serverNow)) : 0;
  waveDraftState.open = true;
  waveDraftState.wave = Number(m.wave) || 0;
  waveDraftState.choices = choices;
  waveDraftState.durationMs = durMs;
  waveDraftState.expiresAt = m.expiresAt ? (Number(m.expiresAt) + offset) : (Date.now() + durMs);
  waveDraftState.picking = false;
  // 每次（含下一波重新）彈出都重置防誤觸起點
  waveDraftState.openedAt = performance.now();

  const titleEl = $('waveDraftTitle');
  if (titleEl) titleEl.innerHTML = '<span class="wdTitleWave">第 ' + waveDraftState.wave + ' 波結束</span><span class="wdTitleSep">·</span><span class="wdTitleMain">戰術三選一</span>';
  const bossBadge = $('waveDraftBossBadge');
  if (bossBadge) bossBadge.classList.toggle('hidden', !m.isBossWave);

  const goldVals = choices.map((c) => Math.floor(Number(c.gold) || 0));
  const maxGold = Math.max(...goldVals), minGold = Math.min(...goldVals);
  cardsEl.innerHTML = choices.map((c, i) => {
    const v = wdViewOf(c);
    const rar = ['common', 'rare', 'legendary'].includes(c.rarity) ? c.rarity : 'common';
    const gold = Math.floor(Number(c.gold) || 0);
    const pure = c.pureGold !== undefined ? !!c.pureGold : /^gold_(common|rare|legendary)$/.test(String(c.id));
    const isTop = gold > 0 && gold === maxGold && maxGold !== minGold;
    const topTag = isTop ? '<span class="wdGoldTag">最多</span>' : '';
    const heroNum = pure ? ('+' + gold) : v.num;
    const heroUnit = pure ? 'G' : v.unit;
    // 純金幣卡：大字本身就是全部金幣，底部不再重複列出金額（只在它是三張中金幣最多時顯示「最多」徽章）
    const goldRow = pure
      ? (isTop ? '<div class="wdGoldRow wdGoldPure wdGoldTop">' + topTag + '<span>三張中金幣最多</span></div>' : '<div class="wdGoldRow wdGoldSpacer" aria-hidden="true"></div>')
      : (gold > 0 ? '<div class="wdGoldRow' + (isTop ? ' wdGoldTop' : '') + '">' + icon('coin', { cls: 'curIco' }) + '<span class="wdGoldLbl">另附金幣</span><span class="wdGoldAmt">+' + gold + ' G</span>' + (c.luckyGold ? '<span class="wdGoldTag wdLuckyTag">幸運</span>' : '') + topTag + '</div>' : '');
    return '<button type="button" class="waveDraftCard rarity-' + rar + ' cat-' + v.cat + (pure ? ' wdPure' : '') + '" data-draft-card="' + esc(c.id) + '" data-cat="' + v.cat + '" style="--i:' + i + '" aria-label="' + esc((c.name || '') + ' ' + heroNum + heroUnit) + '">'
      + '<div class="wdRibbon"><span class="wdRarity">' + esc(c.rarityLabel || '普通') + '</span><span class="wdCatChip">' + esc(v.catLabel) + '</span><span class="wdKey"><kbd>' + (i + 1) + '</kbd></span></div>'
      + '<div class="wdBadgeWrap"><span class="wdBadgeGlow"></span><span class="wdBadge">' + wdSvg(v.ico) + '</span></div>'
      + '<div class="wdName">' + esc(c.name || '') + '</div>'
      + '<div class="wdHero"><span class="wdHeroNum">' + esc(heroNum) + '</span>' + (heroUnit ? '<span class="wdHeroUnit">' + esc(heroUnit) + '</span>' : '') + '</div>'
      + '<div class="wdHeroLbl">' + esc(v.label) + '</div>'
      + '<div class="wdDesc">' + esc(v.note || '') + '</div>'
      + goldRow
      + (c.bonusNote ? '<div class="wdBonus">' + esc(c.bonusNote) + '</div>' : '')
      + '<div class="wdPickBtn"><span class="wdPickTxt">選擇</span><kbd>' + (i + 1) + '</kbd></div>'
      + '<span class="wdShine" aria-hidden="true"></span>'
      + '</button>';
  }).join('');

  el.classList.remove('hidden', 'wdReady', 'wdShake', 'wdEnter');
  el.classList.add('wdLocked');
  requestAnimationFrame(() => { if (waveDraftState.open) el.classList.add('wdEnter'); });
  if (document.pointerLockElement) { suppressUnlockMenu = true; document.exitPointerLock(); }
  try { audio.playSfx('draftOpen'); } catch (e) {}
  clearWaveDraftLockTimers();
  waveDraftState.lockTimer = setTimeout(unlockWaveDraftIfReady, WAVE_DRAFT_LOCK_MS + 5);
  updateWaveDraftTimer();
  waveDraftState.timerId = setInterval(updateWaveDraftTimer, 100);
}

(() => {
  const cardsEl = $('waveDraftCards');
  if (!cardsEl) return;
  cardsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-draft-card]');
    if (!btn) return;
    pickWaveDraftCard(btn.dataset.draftCard);
  });
})();


// ==================== 🚪 標準多房間大廳前端控制器（20261228b） ====================
let currentRoomInfo = null;
let publicRoomsCache = [];
let pendingPwRoomCode = '';
let roomHallPollTimer = null;

function roomHallOpen() {
  const el = $('roomHallModal');
  return !!el && !el.classList.contains('hidden');
}
function roomPwModalOpen() {
  const el = $('roomPwModal');
  return !!el && !el.classList.contains('hidden');
}
function showRoomNotice(text, isErr = false) {
  const el = $('rmNotice');
  if (!el) return;
  if (!text) { el.classList.add('hidden'); return; }
  el.textContent = text;
  el.classList.toggle('err', !!isErr);
  el.classList.remove('hidden');
}
function openRoomHall() {
  const el = $('roomHallModal');
  if (!el) return;
  clearHeldButtons();
  keysClear();
  if (document.pointerLockElement) { suppressUnlockMenu = true; document.exitPointerLock(); }
  el.classList.remove('hidden');
  showRoomNotice('');
  send({ type: 'list_rooms' });
  if (currentRoomInfo) renderCurrentRoomPanel();
  if (roomHallPollTimer) clearInterval(roomHallPollTimer);
  roomHallPollTimer = setInterval(() => {
    if (roomHallOpen()) send({ type: 'list_rooms' });
    else { clearInterval(roomHallPollTimer); roomHallPollTimer = null; }
  }, 4000);
}
function closeRoomHall() {
  const el = $('roomHallModal');
  if (el) el.classList.add('hidden');
  if (roomHallPollTimer) { clearInterval(roomHallPollTimer); roomHallPollTimer = null; }
}
function openRoomPwModal(code, name, errMsg = '') {
  pendingPwRoomCode = String(code || '').toUpperCase();
  const el = $('roomPwModal');
  if (!el) return;
  if (document.pointerLockElement) { suppressUnlockMenu = true; document.exitPointerLock(); }
  const lbl = $('rmPwRoomLabel');
  if (lbl) lbl.textContent = '加入「' + (name || pendingPwRoomCode) + '」（房號 ' + pendingPwRoomCode + '）';
  const inp = $('rmPwInput');
  if (inp) { inp.value = ''; setTimeout(() => inp.focus(), 30); }
  const errEl = $('rmPwErr');
  if (errEl) {
    errEl.textContent = errMsg || '';
    errEl.classList.toggle('hidden', !errMsg);
  }
  el.classList.remove('hidden');
}
function closeRoomPwModal() {
  const el = $('roomPwModal');
  if (el) el.classList.add('hidden');
  pendingPwRoomCode = '';
}
function roomInviteUrl(code) {
  return location.origin + '/?room=' + encodeURIComponent(String(code || ''));
}
async function copyCurrentRoomLink() {
  const code = currentRoomInfo && currentRoomInfo.code;
  if (!code) return;
  const url = roomInviteUrl(code);
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) await navigator.clipboard.writeText(url);
    else {
      const ta = document.createElement('textarea');
      ta.value = url; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
    }
    showMsg('📋 已複製房間邀請連結：' + code);
    showRoomNotice('📋 已複製邀請連結：' + url, false);
  } catch {
    showMsg('邀請連結：' + url);
  }
}
function updateCurrentRoomUI(room) {
  currentRoomInfo = room;
  const codeEl = $('hudRoomCode');
  if (codeEl) codeEl.textContent = room.code || '------';
  if (room.code && history && history.replaceState) {
    try {
      const u = new URL(location.href);
      u.searchParams.set('room', room.code);
      history.replaceState(null, '', u.pathname + u.search);
    } catch {}
  }
  renderCurrentRoomPanel();
  renderPublicRoomsList(publicRoomsCache);
  if (lobbyOpen && lobbyTab === 'stages') renderMissionBoard();
}
function renderCurrentRoomPanel() {
  const r = currentRoomInfo;
  if (!r) return;
  const codeBadge = $('rmCurCodeBadge'); if (codeBadge) codeBadge.textContent = r.code;
  const nameEl = $('rmCurName'); if (nameEl) nameEl.textContent = (r.hasPassword ? '🔒 ' : '') + r.name;
  const subEl = $('rmCurSub');
  if (subEl) subEl.textContent = (r.isPublic ? '🌐 公開房' : '🔐 私密房') + ' · ' + (r.stageName || '主城等待中') + (r.wave ? (' · 第 ' + r.wave + ' 波') : '');
  const mc = $('rmMemberCount'); if (mc) mc.textContent = (r.playerCount || 0) + '/' + (r.maxPlayers || 4);
  const amHost = r.hostId === me.id;
  const pubBtn = $('rmTogglePublicBtn');
  if (pubBtn) {
    pubBtn.classList.toggle('hidden', !amHost);
    pubBtn.textContent = r.isPublic ? '🔐 設為私密房' : '🌐 設為公開房';
  }
  const listEl = $('rmMemberList');
  if (!listEl) return;
  const members = Array.isArray(r.members) ? r.members : [];
  if (!members.length) { listEl.innerHTML = '<div class="rmEmpty">尚無成員資料</div>'; return; }
  listEl.innerHTML = members.map((mb) => {
    const isSelf = mb.id === me.id;
    const hostControls = (amHost && !isSelf)
      ? '<div class="rmMemberBtns">'
        + '<button type="button" class="rmBtn ghost sm" data-rm-transfer="' + mb.id + '">👑 移交</button>'
        + '<button type="button" class="rmBtn danger sm" data-rm-kick="' + mb.id + '">踢出</button>'
        + '</div>'
      : '';
    return '<div class="rmMemberRow">'
      + '<div class="rmMemberLeft">'
      + '<span class="rmMemberDot" style="background:' + esc(mb.color || '#38bdf8') + '"></span>'
      + '<span class="rmMemberName">' + esc(mb.name) + (isSelf ? '（你）' : '') + '</span>'
      + (mb.isHost ? '<span class="rmHostTag">👑 房主</span>' : '')
      + '</div>'
      + hostControls
      + '</div>';
  }).join('');
}
function renderPublicRoomsList(list) {
  publicRoomsCache = Array.isArray(list) ? list : [];
  const cntEl = $('rmPublicCount'); if (cntEl) cntEl.textContent = publicRoomsCache.length + ' 間';
  const wrap = $('rmRoomList'); if (!wrap) return;
  if (!publicRoomsCache.length) {
    wrap.innerHTML = '<div class="rmEmpty">目前沒有其他公開房間，點下方建立一個或按「⚡ 快速配對」吧！</div>';
    return;
  }
  wrap.innerHTML = publicRoomsCache.map((r) => {
    const isCur = currentRoomInfo && currentRoomInfo.code === r.code;
    const full = r.playerCount >= r.maxPlayers;
    const btnHtml = isCur
      ? '<span class="rmChip code">目前所在</span>'
      : '<button type="button" class="rmBtn primary sm" data-rm-join="' + esc(r.code) + '" data-rm-locked="' + (r.hasPassword ? '1' : '0') + '" data-rm-name="' + esc(r.name) + '"' + (full ? ' disabled' : '') + '>' + (full ? '已滿' : (r.hasPassword ? '🔒 加入' : '加入')) + '</button>';
    return '<div class="rmRoomItem' + (isCur ? ' cur' : '') + '">'
      + '<div class="rmRoomInfo">'
      + '<div class="rmRoomName">' + (r.hasPassword ? '🔒 ' : '') + esc(r.name) + ' <span style="opacity:.65;font-weight:500;">#' + esc(r.code) + '</span></div>'
      + '<div class="rmRoomMeta">房主 ' + esc(r.hostName) + ' · ' + r.playerCount + '/' + r.maxPlayers + ' 人 · ' + esc(r.stageName || '主城等待中') + (r.wave ? (' (W' + r.wave + ')') : '') + '</div>'
      + '</div>'
      + btnHtml
      + '</div>';
  }).join('');
}

(() => {
  const hallBtn = $('roomHallBtn'); if (hallBtn) hallBtn.addEventListener('click', openRoomHall);
  const copyHudBtn = $('hudCopyRoomLinkBtn'); if (copyHudBtn) copyHudBtn.addEventListener('click', copyCurrentRoomLink);
  const closeBtn = $('rmCloseBtn'); if (closeBtn) closeBtn.addEventListener('click', closeRoomHall);
  const refBtn = $('rmRefreshBtn'); if (refBtn) refBtn.addEventListener('click', () => send({ type: 'list_rooms' }));
  const qmBtn = $('rmQuickMatchBtn'); if (qmBtn) qmBtn.addEventListener('click', () => send({ type: 'quick_match' }));
  const copyBtn = $('rmCopyInviteBtn'); if (copyBtn) copyBtn.addEventListener('click', copyCurrentRoomLink);
  const leaveBtn = $('rmLeaveBtn'); if (leaveBtn) leaveBtn.addEventListener('click', () => send({ type: 'leave_room' }));
  const pubBtn = $('rmTogglePublicBtn');
  if (pubBtn) pubBtn.addEventListener('click', () => {
    if (!currentRoomInfo) return;
    send({ type: 'room_update', isPublic: !currentRoomInfo.isPublic });
  });
  const joinCodeBtn = $('rmJoinCodeBtn');
  const joinCodeInp = $('rmJoinCodeInput');
  if (joinCodeBtn && joinCodeInp) {
    const doJoinCode = () => {
      const code = joinCodeInp.value.trim().toUpperCase();
      if (!code) { showRoomNotice('請先輸入房號', true); return; }
      send({ type: 'join_room', code });
    };
    joinCodeBtn.addEventListener('click', doJoinCode);
    joinCodeInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); doJoinCode(); } });
  }
  const createForm = $('rmCreateForm');
  if (createForm) createForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = ($('rmCreateName')?.value || '').trim();
    const maxPlayers = Number($('rmCreateMax')?.value || 4);
    const password = ($('rmCreatePw')?.value || '').trim();
    const isPublic = !!$('rmCreatePublic')?.checked;
    send({ type: 'create_room', name, maxPlayers, isPublic, password });
    if ($('rmCreatePw')) $('rmCreatePw').value = '';
  });
  const roomListEl = $('rmRoomList');
  if (roomListEl) roomListEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-rm-join]');
    if (!btn || btn.disabled) return;
    const code = btn.dataset.rmJoin;
    if (btn.dataset.rmLocked === '1') openRoomPwModal(code, btn.dataset.rmName || code, '');
    else send({ type: 'join_room', code });
  });
  const memListEl = $('rmMemberList');
  if (memListEl) memListEl.addEventListener('click', (e) => {
    const kickBtn = e.target.closest('[data-rm-kick]');
    if (kickBtn) { send({ type: 'room_kick', targetId: Number(kickBtn.dataset.rmKick) }); return; }
    const trBtn = e.target.closest('[data-rm-transfer]');
    if (trBtn) { send({ type: 'room_transfer_host', targetId: Number(trBtn.dataset.rmTransfer) }); return; }
  });
  const pwCancel = $('rmPwCancelBtn'); if (pwCancel) pwCancel.addEventListener('click', closeRoomPwModal);
  const pwConfirm = $('rmPwConfirmBtn');
  const pwInp = $('rmPwInput');
  const submitPw = () => {
    if (!pendingPwRoomCode) return;
    send({ type: 'join_room', code: pendingPwRoomCode, password: pwInp ? pwInp.value : '' });
  };
  if (pwConfirm) pwConfirm.addEventListener('click', submitPw);
  if (pwInp) pwInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); submitPw(); } });
  const hallOverlay = $('roomHallModal');
  if (hallOverlay) hallOverlay.addEventListener('click', (e) => { if (e.target === hallOverlay) closeRoomHall(); });
  const pwOverlay = $('roomPwModal');
  if (pwOverlay) pwOverlay.addEventListener('click', (e) => { if (e.target === pwOverlay) closeRoomPwModal(); });
})();


// ==================== 🏆 第 7 批：榮譽排行榜 ＋ ♾️ 無盡三難度 ====================
const lbPending = new Map();
let lbReqSeq = 0;
function lbRequestWs(q) {
  return new Promise((resolve) => {
    if (!ws || ws.readyState !== 1) return resolve(null);
    const reqId = ++lbReqSeq;
    lbPending.set(reqId, resolve);
    send({ type: 'get_leaderboard', reqId, ...q });
    setTimeout(() => { if (lbPending.has(reqId)) { lbPending.delete(reqId); resolve(null); } }, 2500);
  });
}
const leaderboardUI = createLeaderboardUI({ getName: () => me.name, requestWs: lbRequestWs });
const endlessDiffSel = createEndlessDifficultySelector({
  onPick: (id) => { if (ws && ws.readyState === 1) send({ type: 'set_endless_difficulty', difficulty: id }); },
});
const b7EndlessState = { stage: null, phase: 'hub', endlessDifficulty: 'normal', endlessAffixes: [] };
function b7TrackEndless(m) {
  if (!m || typeof m !== 'object') return;
  let changed = false;
  if (m.stage !== undefined && m.stage !== b7EndlessState.stage) { b7EndlessState.stage = m.stage; changed = true; }
  if (m.phase !== undefined && m.phase !== b7EndlessState.phase) { b7EndlessState.phase = m.phase; changed = true; }
  if (m.endlessDifficulty !== undefined && m.endlessDifficulty !== b7EndlessState.endlessDifficulty) { b7EndlessState.endlessDifficulty = m.endlessDifficulty; changed = true; }
  if (Array.isArray(m.endlessAffixes)) {
    const sig = m.endlessAffixes.map((a) => a && a.id).join(',');
    if (sig !== b7EndlessState.endlessAffixes.map((a) => a && a.id).join(',')) { b7EndlessState.endlessAffixes = m.endlessAffixes; changed = true; }
  }
  if (m.endlessDifficultyPick !== undefined) endlessDiffSel.setPick(m.endlessDifficultyPick);
  if (changed) renderEndlessAffixHud(b7EndlessState);
}
window.__lb7 = { leaderboardUI, endlessDiffSel, b7EndlessState };

// ==================== 🛒 20261229m 流浪商人（客戶端）====================
/* merchantView 宣告已移到 tick() 之前 */
const MERCHANT_NEAR_DIST = 3 * TILE_SIZE + 0.6;

function merchantBox(w, h, d, color, x, y, z, emissive = 0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color, emissive, emissiveIntensity: emissive ? 0.6 : 0 }));
  m.position.set(x, y, z); m.castShadow = true;
  return m;
}
function merchantMakeBagSprite() {
  const tex = new THREE.TextureLoader().load('/ui/merchant/money_bag_64.png');
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true }));
  sp.renderOrder = 21; sp.scale.set(0.95, 0.95, 1);
  return sp;
}
function merchantEnsureView() {
  if (merchantView.root) return;
  const root = new THREE.Group();
  const body = new THREE.Group();
  // 體素小商人：配色對齊南瓜的頭像（青綠寬帽、圍巾、背包、金色點綴），膚色／髮色沿用主城商店老闆
  const SKIN = 0xf1c9a5, HAIR = 0x7c2d12;
  const TEAL = 0x4fb3a9, TEAL_D = 0x3a8f88, SCARF = 0xd99a4e, SCARF_D = 0xb8772f, PACK = 0x8a5a33, PACK_D = 0x6b4226, GOLD = 0xf2c14e, COAT = 0x2f7f78;
  const legL = merchantBox(0.26, 0.5, 0.28, 0x4a3426, -0.16, 0.25, 0); legL.name = 'legL';
  const legR = merchantBox(0.26, 0.5, 0.28, 0x4a3426, 0.16, 0.25, 0); legR.name = 'legR';
  body.add(legL, legR);
  body.add(merchantBox(0.66, 0.66, 0.42, COAT, 0, 0.83, 0));              // 青綠外套
  body.add(merchantBox(0.7, 0.1, 0.46, 0x5b3a22, 0, 0.56, 0));            // 腰帶
  body.add(merchantBox(0.12, 0.12, 0.04, GOLD, 0, 0.56, 0.24));           // 金色腰帶扣
  body.add(merchantBox(0.2, 0.46, 0.2, COAT, -0.44, 0.88, 0));           // 袖子
  body.add(merchantBox(0.2, 0.46, 0.2, COAT, 0.44, 0.88, 0));
  body.add(merchantBox(0.2, 0.14, 0.2, SKIN, -0.44, 0.6, 0));            // 手
  body.add(merchantBox(0.2, 0.14, 0.2, SKIN, 0.44, 0.6, 0));
  body.add(merchantBox(0.56, 0.2, 0.48, SCARF, 0, 1.2, 0));               // 圍巾
  body.add(merchantBox(0.18, 0.34, 0.08, SCARF_D, 0.14, 0.98, 0.25));     // 圍巾垂下的一端
  body.add(merchantBox(0.54, 0.46, 0.46, HAIR, 0, 1.47, -0.02));          // 頭髮
  body.add(merchantBox(0.5, 0.42, 0.44, SKIN, 0, 1.45, 0.03));            // 臉
  body.add(merchantBox(0.07, 0.09, 0.03, 0x1f2937, -0.11, 1.48, 0.26));   // 眼睛
  body.add(merchantBox(0.07, 0.09, 0.03, 0x1f2937, 0.11, 1.48, 0.26));
  body.add(merchantBox(0.14, 0.04, 0.03, 0xb45309, 0, 1.34, 0.26));       // 微笑
  // 青綠寬帽：大帽簷＋帽冠＋金色帽帶＋羽毛
  body.add(merchantBox(1.15, 0.08, 0.95, TEAL, 0, 1.72, 0));
  body.add(merchantBox(1.17, 0.03, 0.97, TEAL_D, 0, 1.675, 0));
  body.add(merchantBox(0.56, 0.34, 0.52, TEAL, 0, 1.92, 0));
  body.add(merchantBox(0.58, 0.09, 0.54, GOLD, 0, 1.8, 0));
  body.add(merchantBox(0.1, 0.1, 0.04, 0x8a5a2b, 0, 1.8, 0.28));
  const feather = merchantBox(0.08, 0.36, 0.05, 0xf5ecd7, 0.3, 2.02, -0.05); feather.rotation.z = -0.55; body.add(feather);
  // 背包＋側掛小錢袋
  body.add(merchantBox(0.58, 0.66, 0.32, PACK, 0, 0.92, -0.37));
  body.add(merchantBox(0.62, 0.14, 0.36, PACK_D, 0, 1.22, -0.37));
  body.add(merchantBox(0.1, 0.12, 0.04, GOLD, -0.16, 1.02, -0.54));
  body.add(merchantBox(0.1, 0.12, 0.04, GOLD, 0.16, 1.02, -0.54));
  body.add(merchantBox(0.2, 0.22, 0.18, GOLD, 0.34, 0.66, -0.5));
  root.add(body);
  const bag = merchantMakeBagSprite(); bag.position.y = 2.8; root.add(bag);
  const prompt = makeCapsuleLabel('[E] 交易', '#fde68a'); prompt.position.y = 2.25; prompt.scale.set(1.6, 0.5, 1); prompt.visible = false; root.add(prompt);
  root.visible = false;
  scene.add(root);
  merchantView.root = root; merchantView.body = body; merchantView.bag = bag; merchantView.prompt = prompt;

  const arrow = document.createElement('div');
  arrow.id = 'merchantArrow'; arrow.className = 'merchantArrow hidden';
  arrow.innerHTML = '<img class="mArrowIco" src="/ui/merchant/merchant_pointer_48.png" alt="流浪商人方向" draggable="false">';
  arrow.title = '流浪商人';
  document.body.appendChild(arrow);
  merchantView.arrow = arrow;

  const shop = document.createElement('div');
  shop.id = 'merchantShop'; shop.className = 'merchantShop hidden';
  shop.innerHTML = '<div class="msBox"><div class="msHead"><img class="msPortrait" src="/ui/merchant/merchant_portrait_128.png" alt="流浪商人" draggable="false"><div class="msTitle">流浪商人</div><div class="msGold" id="msGold"></div><button type="button" class="msClose" id="msClose" title="關閉 (Esc / E)">✕</button></div>'
    + '<div class="msSub" id="msSub"></div><div class="msItems" id="msItems"></div>'
    + '<div class="msFoot"><button type="button" class="msReroll" id="msReroll">🔄 刷新商品</button><span class="msHint">靠近商人按 [E] 或點商人開啟 · Esc 關閉</span></div><div class="msMsg" id="msMsg"></div></div>';
  document.body.appendChild(shop);
  merchantView.shop = shop;
  shop.addEventListener('mousedown', (e) => e.stopPropagation());
  $('msClose').addEventListener('click', () => closeMerchantShop());
  $('msReroll').addEventListener('click', () => { if (merchantView.shopData) send({ type: 'merchant_reroll', stockId: merchantView.shopData.stockId }); });
  $('msItems').addEventListener('click', (e) => {
    const b = e.target.closest('[data-slot]');
    if (!b || b.disabled || !merchantView.shopData) return;
    send({ type: 'merchant_buy', stockId: merchantView.shopData.stockId, slot: Number(b.dataset.slot) });
  });
}
function merchantApplyState(m) {
  merchantEnsureView();
  if (!m) { merchantView.active = false; merchantView.root.visible = false; if (merchantView.shopOpen) closeMerchantShop(true); merchantView.arrow.classList.add('hidden'); return; }
  if (!merchantView.active) { merchantView.x = m.x; merchantView.z = m.z; }
  merchantView.active = true;
  merchantView.tx = m.x; merchantView.tz = m.z; merchantView.yaw = m.yaw || 0;
  merchantView.moving = !!m.moving; merchantView.paused = !!m.paused;
  if (m.seq !== undefined && m.seq !== merchantView.seq) {
    merchantView.seq = m.seq;
    if (m.seq > 0 && merchantView.flashSeen !== m.seq) { merchantView.flashSeen = m.seq; merchantView.flashUntil = performance.now() + 6000; showToast('🛒 流浪商人換新貨了！' + (m.rare ? '（Boss 後加碼稀有商品）' : ''), 3.5); }
  }
  if (m.flash && merchantView.flashUntil < performance.now() && m.seq > 0 && merchantView.flashSeen !== m.seq) merchantView.flashUntil = performance.now() + 3000;
}
function merchantNearClient() {
  return merchantView.active && hub.phase === 'combat' && me.pos && Math.hypot(me.pos.x - merchantView.x, me.pos.z - merchantView.z) <= MERCHANT_NEAR_DIST;
}
function merchantSeedPending() {
  // 尚未種下難度種子時，中央沃土的 [E] 仍優先用於種種子
  return cropInStage() && !cropState.seedId;
}
function merchantCanInteract() { return merchantNearClient() && !merchantSeedPending() && !buildMode; }
function openMerchantShop() {
  if (!merchantNearClient()) return;
  merchantEnsureView();
  merchantView.shopOpen = true;
  send({ type: 'merchant_open' });
  if (document.pointerLockElement) { suppressUnlockMenu = true; document.exitPointerLock(); }
  keysClear(); clearHeldButtons();
}
function closeMerchantShop(silent = false) {
  if (!merchantView.shopOpen) return;
  merchantView.shopOpen = false;
  if (merchantView.shop) merchantView.shop.classList.add('hidden');
  if (!silent) send({ type: 'merchant_close' });
}
// 商店金幣與左上 HUD 使用同一份 me.gold；只更新金額與按鈕，不重建商品DOM
function merchantLiveGold(d) {
  const g = me.gold !== undefined && me.gold !== null ? Number(me.gold) : Number(d && d.gold);
  return Number.isFinite(g) ? g : 0;
}
function syncMerchantShopGold(force = false) {
  if (typeof merchantView === 'undefined' || !merchantView || !merchantView.shopOpen || !merchantView.shop) return;
  const d = merchantView.shopData;
  if (!d || merchantView.shop.classList.contains('hidden')) return;
  const gold = merchantLiveGold(d);
  if (!force && merchantView.lastGold === gold && merchantView.goldData === d) return;
  merchantView.lastGold = gold; merchantView.goldData = d;
  const text = '💰 ' + Math.floor(gold) + ' G';
  const el = $('msGold');
  if (el.textContent !== text) el.textContent = text;
  const buttons = $('msItems').querySelectorAll('.msBuy');
  buttons.forEach((b, i) => {
    const it = d.items[i];
    if (!it) return;
    const disabled = !!(it.sold || gold < it.price);
    if (b.disabled !== disabled) b.disabled = disabled;
  });
  const rerollDisabled = gold < d.rerollCost;
  const rr = $('msReroll');
  if (rr.disabled !== rerollDisabled) rr.disabled = rerollDisabled;
}
function renderMerchantShop(d) {
  merchantEnsureView();
  merchantView.shopData = d;
  if (!merchantView.shopOpen) return;
  merchantView.shop.classList.remove('hidden');
  const gold = merchantLiveGold(d);
  $('msGold').textContent = '💰 ' + Math.floor(gold) + ' G';
  let sub = '第 ' + (d.wave || 0) + ' 波 · 第 ' + d.nextRestockWave + ' 波結束後換新貨';
  if (d.rare) sub += ' · 👑 稀有商品上架中';
  if (d.freeTower > 0) sub += ' · 🗼 免費塔券 ×' + d.freeTower;
  if (d.weaponBuffLeft > 0) sub += ' · 🗡️ 武器強化剩 ' + d.weaponBuffLeft + ' 秒';
  $('msSub').textContent = sub;
  $('msItems').innerHTML = d.items.map((it) => {
    const afford = gold >= it.price;
    return '<div class="msItem' + (it.rare ? ' rare' : '') + (it.sold ? ' sold' : '') + '">'
      + (it.rare ? '<div class="msRareTag">稀有</div>' : '')
      + '<div class="msIco">' + (it.icon || '🎁') + '</div><div class="msName">' + esc(it.name || '') + '</div>'
      + '<div class="msDesc">' + esc(it.desc || '') + '</div>'
      + '<button type="button" class="msBuy" data-slot="' + it.slot + '"' + (it.sold || !afford ? ' disabled' : '') + '>' + (it.sold ? '已售出' : ('💰 ' + it.price + ' G')) + '</button></div>';
  }).join('');
  $('msReroll').textContent = '🔄 刷新商品（💰 ' + d.rerollCost + ' G）';
  $('msReroll').disabled = gold < d.rerollCost;
  syncMerchantShopGold(true);
}
let merchantMsgTimer = null;
function merchantShopMsg(text, bad = true) {
  merchantEnsureView();
  const el = $('msMsg'); if (!el) return;
  el.textContent = text; el.classList.toggle('bad', bad);
  clearTimeout(merchantMsgTimer); merchantMsgTimer = setTimeout(() => { el.textContent = ''; }, 2600);
}
function merchantClicked(e) {
  if (!merchantView.active || !merchantView.root || !merchantView.root.visible) return false;
  const rc = new THREE.Raycaster();
  if (locked) rc.setFromCamera(new THREE.Vector2(0, 0), camera);
  else { const r = canvas.getBoundingClientRect(); rc.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera); }
  const hits = rc.intersectObject(merchantView.root, true);
  if (!hits.length || hits[0].distance > 40) return false;
  if (!merchantNearClient()) { showMsg('🛒 再靠近一點流浪商人才能交易'); return true; }
  if (merchantSeedPending()) { showMsg('🌱 請先到中央沃土按 [E] 種下難度種子'); return true; }
  openMerchantShop();
  return true;
}
const _merchantTmpV = new THREE.Vector3();
const _merchantAnchor = new THREE.Vector3();
const _merchantViewPos = new THREE.Vector3();
const _merchantUp = new THREE.Vector3();
function updateMerchantView(dt) {
  if (!merchantView.root) { if (!merchantView.active) return; merchantEnsureView(); }
  const show = merchantView.active && hub.phase === 'combat';
  merchantView.root.visible = show;
  if (!show) { if (merchantView.arrow) merchantView.arrow.classList.add('hidden'); if (merchantView.shopOpen) closeMerchantShop(); return; }
  const k = Math.min(1, dt * 8);
  merchantView.x += (merchantView.tx - merchantView.x) * k;
  merchantView.z += (merchantView.tz - merchantView.z) * k;
  const gy = typeof groundHeight === 'function' ? groundHeight(merchantView.x, merchantView.z) : FLOOR_Y;
  merchantView.root.position.set(merchantView.x, gy, merchantView.z);
  let dy = merchantView.yaw - merchantView.root.rotation.y;
  dy = Math.atan2(Math.sin(dy), Math.cos(dy));
  merchantView.root.rotation.y += dy * Math.min(1, dt * 6);
  const t = performance.now() / 1000;
  if (merchantView.moving) merchantView.walkPhase += dt * 7; else merchantView.walkPhase *= 0.8;
  const sw = Math.sin(merchantView.walkPhase) * (merchantView.moving ? 0.5 : 0);
  const legL = merchantView.body.getObjectByName('legL'), legR = merchantView.body.getObjectByName('legR');
  if (legL) legL.rotation.x = sw; if (legR) legR.rotation.x = -sw;
  merchantView.body.position.y = merchantView.moving ? Math.abs(Math.sin(merchantView.walkPhase)) * 0.06 : Math.sin(t * 1.8) * 0.02;
  syncMerchantShopGold();
  // 金色錢袋與 [E] 提示：固定螢幕像素大小；換貨後閃爍 6 秒
  const flashing = performance.now() < merchantView.flashUntil;
  const near = merchantCanInteract() && !merchantView.shopOpen;
  merchantView.prompt.visible = near;
  const root = merchantView.root, bag = merchantView.bag, prompt = merchantView.prompt;
  root.updateMatrixWorld();
  camera.updateMatrixWorld();
  _merchantAnchor.set(0, 2.12, 0);
  root.localToWorld(_merchantAnchor);
  const depth = -_merchantViewPos.copy(_merchantAnchor).applyMatrix4(camera.matrixWorldInverse).z;
  const viewH = renderer.domElement.clientHeight || window.innerHeight || 1080;
  const perPx = 2 * Math.max(0.1, depth) / (Math.abs(camera.projectionMatrix.elements[5]) * viewH);
  _merchantUp.setFromMatrixColumn(camera.matrixWorld, 1).normalize();
  const pulse = flashing ? Math.abs(Math.sin(t * 9)) : 0;
  const promptH = 44, promptVisibleH = promptH * 58 / 80;
  if (near) {
    prompt.scale.set(promptH * 3.2 * perPx, promptH * perPx, 1);
    prompt.position.copy(_merchantAnchor).addScaledVector(_merchantUp, (6 + promptVisibleH / 2) * perPx);
    root.worldToLocal(prompt.position);
  }
  const bagBase = (near ? 6 + promptVisibleH + 6 : 8);
  const bagH = 44 + pulse * 4;
  bag.scale.set(bagH * perPx, bagH * perPx, 1);
  bag.position.copy(_merchantAnchor).addScaledVector(_merchantUp, (bagBase + 24 + Math.sin(t * 2.4) * 1.5) * perPx);
  root.worldToLocal(bag.position);
  bag.material.opacity = flashing ? 0.45 + pulse * 0.55 : 1;
  bag.material.color.setHex(flashing && Math.sin(t * 9) > 0 ? 0xfff3b0 : 0xffffff);
  if (merchantView.shopOpen && !merchantNearClient()) closeMerchantShop();
  // 畫面邊緣箭頭：商人在畫面外時顯示
  const arrow = merchantView.arrow;
  _merchantTmpV.set(merchantView.x, gy + 1.4, merchantView.z);
  const camDir = new THREE.Vector3(); camera.getWorldDirection(camDir);
  const behind = camDir.dot(_merchantTmpV.clone().sub(camera.position)) < 0;
  _merchantTmpV.project(camera);
  let sx = (_merchantTmpV.x * 0.5 + 0.5) * window.innerWidth, sy = (-_merchantTmpV.y * 0.5 + 0.5) * window.innerHeight;
  if (behind) { sx = window.innerWidth - sx; sy = window.innerHeight - sy; }
  const margin = 46;
  const marginBottom = 150; // 避開底部技能列
  const off = behind || sx < margin || sx > window.innerWidth - margin || sy < margin || sy > window.innerHeight - margin;
  if (!off || merchantView.shopOpen || lobbyOpen) { arrow.classList.add('hidden'); return; }
  const cx = window.innerWidth / 2, cy = window.innerHeight / 2;
  let dx = sx - cx, dyy = sy - cy;
  if (Math.abs(dx) < 1e-3 && Math.abs(dyy) < 1e-3) dyy = 1;
  const scale = Math.min((cx - margin) / Math.max(1e-3, Math.abs(dx)), (dyy >= 0 ? cy - marginBottom : cy - margin) / Math.max(1e-3, Math.abs(dyy)));
  const ax = cx + dx * scale, ay = cy + dyy * scale;
  arrow.classList.remove('hidden');
  arrow.style.left = ax + 'px'; arrow.style.top = ay + 'px';
  arrow.querySelector('.mArrowIco').style.transform = 'rotate(' + Math.atan2(dyy, dx) + 'rad)';
  arrow.classList.toggle('flash', flashing);
}
