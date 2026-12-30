import crypto from 'node:crypto';
// 體素動作塔防 · 擴建地板 + 怪物水晶挑戰 · 權威伺服器（Node http + ws）
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { createPremiumShopServer } from './premium-shop-server.js';
import { createPremiumShopTradeServer } from './premium-shop-trade-server.js';
import { createPremiumBoostServer } from './premium-shop-boost-server.js';
import { resolveEquippedWeaponSkin } from './premium-shop-stage3.js';
import {
  WORLD_SEED, FLOOR_Y, FLOOR_COST, FLOOR_START_QUOTA, FLOOR_WAVE_BONUS, FLOOR_ORE_BONUS, FLOOR_AIRDROP_BONUS, FLOOR_MAX_QUOTA, BASE_TOWERS_PER_PLAYER, MAX_TOWERS, START_GOLD, CORE_POS, CRYSTAL_POS, MONSTER_ISLANDS, DIFFICULTIES, TOWER_DEFS, getTowerCost,
  HIGHLAND_BONUS_Y, HIGHLAND_RANGE_BONUS, FLYING_MOB_Y, SKY_CANNON_ANTI_AIR_MULT, MOUNT_AIR_COMBAT_MULT,
  BOSS_AFFIXES, BOSS_AFFIX_IDS, createCanyonLayout,
  tkey, TILE_SIZE, worldToTile, tileToWorld, createInitialTiles, isStarterPlayerTile, canRemoveTile, unionTiles, getTileHeight, canPlaceTile, findPath, findPathFrom, canBuildTower,
  monsterTilesForCount, isAnyMonsterCrystalTile, mazeStoneCheck, NATIVE_TILE_LOCKED_MSG, STONE_TOWER_MSG, setMonsterIslandPositions, resetMonsterIslandPositions, CRYSTAL_SAFE_DIST,
  RARITIES, WEAPON_DEFS, LOOT_DROP_CHANCE, PICKUP_RADIUS, SOCKET_RANGE, rollLootDrop, makeLootItem,
  towerLevelMult, BOSS_DEFS, BOSS_KINDS, bossForWave, isBossKind, TOWER_MAX_LEVEL, TOWER_TIER_NAMES, getTowerUpgradeGoldCost, towerEquivLegacyLevel, sellPrice, normalizeItem,
  sellDiamondPrice, isWeaponItem, TECH_NODES, techLevel, techCost, techBonuses, SKINS, validSkin, normalizeOwnedSkins, normalizeAppearance,
  validPlayerColor, resolvePlayerColor, MOUNTS, normalizeOwnedMounts, validEquippedMount, techRefundTotal, MAX_WAVE_MOBS,
  checkGlobalTechUpgrade, legacyTechDiamondSpent, globalTechSpentPoints,
  blockingTowerTilesOf, LOADOUT_TOWERS, LOADOUT_SIZE, DEFAULT_LOADOUT, normalizeLoadout,
  TOWER_UNLOCK_STAGE, isTowerUnlocked, towerUnlockText,
  TOWER_GEAR_MAX_BAG, TOWER_GEAR_SLOTS, TOWER_GEAR_MAX_LEVEL, GEAR_RARITIES, GEAR_TEMPLATES, TOWER_EXCLUSIVE_TEMPLATES,
  gearUpgradeCost, gearDismantleValue, makeTowerGear, makeStarterTowerGear, rollTowerGear,
  normalizeTowerGearBag, normalizeTowerGearEquipped, findGearEquippedTower, getEquippedGearsForTower, computeTowerCombatStats,
  STAGES, STAGE_IDS, LAUNCH_COUNTDOWN, RESULT_AUTO_RETURN,
  RACE_ORDER, MONSTER_RACES, RACIAL_BIOMES, RACIAL_BIOME_IDS, RACIAL_MOBS, RACIAL_MOB_KEYS, RACIAL_BOSS_KEYS, RACE_REGULAR_MOBS,
  isRacialMobKind, isRacialBossKind, getRacialMob, getRaceDef, getBiomeDef, getRaceForBiome,
  pickRacialMobForWave, buildRacialWaveQueue, MISSION_ROTATION_MS, MISSION_AFFIXES, generateMissionBoard, normalizeClearedStages, stageUnlocked, nextStageOf,
  normalizeSupplyBuffs, SUPPLY_DEFS, CHEST_DEFS, chestTenCost, rollChestTen, gearReforgeCost, rollChestGear, rollStageGear, SEED_DEFS, SEED_IDS_STAGE, SEED_IDS_ENDLESS, BEAN_MILESTONE, seedGearCount, rollHarvestGear, harvestDiamondsFor, beanMilestoneDiamonds, DIFFICULTY_DROP_MULT, validStageDifficulty, stageDropPreview,
  GEAR_TEMPLATE_IDS, EXCLUSIVE_GEAR_IDS, TOWER_EXCLUSIVE_GEARS, isGearAllowedOnTower, GEAR_RARITY_IDS,
  computeAuraBuffs, computeAuraStats, applyAuraToStats, checkFusion, fuseGearItems, gearUpgradeSpent,
  computeTechBonuses, techRequirementError, towerTechBonusOf, smithCost, towerRefundGold, appraiseGear,
  PLAYER_CRIT_MULT, WARGOD_RADIUS_TILES, WARGOD_DURATION, HUNTER_EXTRA_CHANCE, applyWarGodToStats,
  TOWER_BRANCH_LEVEL, TOWER_BRANCH_IDS, TOWER_BRANCHES, TOWER_BRANCH_MILESTONES, getTowerBranchDef, normalizeTowerBranchStats, normalizeTowerBranchUnlocked, normalizeTowerBranchLoadout, effectiveTowerBranchUnlocked, TEST_UNLOCK_ALL_TOWERS_AND_BRANCHES, getTowerBranchMilestoneProgress, isValidTargetPriority, normalizeTargetPriority, TOWER_NO_ANTI_AIR, AURA_COMBO_BONUS,
  createRuinsLayout, createStormLayout, createGraveyardLayout, isStormWave, RUINS_GATE_COST, RUINS_GATE_COOLDOWN_MS,
  STORM_ROD_RADIUS, STORM_ROD_HASTE, LANTERN_RADIUS, LANTERN_VULN, featuredDropText,
  OVERCLOCK_TILE_HASTE, CURSE_TILE_SLOW, CURSE_TILE_VULN, GOLD_ORE_MAX_HP, RANDOM_WEATHER_DEFS, RANDOM_WEATHER_IDS, RANDOM_EVENT_DEFS, RANDOM_EVENT_IDS,
  TERRAIN_TECH_IDS, TERRAIN_TECH_TABLE, terrainTechValues,
  BUILD_BOUNDS, CORE_TILE, TOWER_IGNORES_PILLAR_LOS, pillarBounds, pillarTileSet, isTileOccupiedByPillar, isBlockedByPillar, rayHitPillar, resolvePillarCollision,
  coopHpScale, effectiveDifficultyProfile, WAVE_DRAFT_DURATION_SEC, WAVE_DRAFT_CARDS, WAVE_DRAFT_CARD_MAP, computeDraftGoldAmount, materializeDraftCard, rollWaveDraftChoices,
  WAVE_PREP_SEC, WAVE_END_FLOOR, waveEndGoldAmount, MERCHANT_INTERACT_DIST, MERCHANT_SPEED, MERCHANT_RESTOCK_EVERY, merchantRerollCost, MERCHANT_GOODS_MAP, rollMerchantStock,
} from './shared/world.js';
import * as db from './db.js';
import * as market from './market.js';
import {
  TOWER_CATEGORIES, getTowerCategory,
  CORE_MATERIALS, CORE_MATERIAL_KEYS, normalizeMaterials,
  MAGIC_CORES, MAGIC_CORE_KEYS, MAGIC_CORE_PITY_MAX, normalizeMagicCores, normalizeCorePity, pickStageMagicCore,
  BOSS_COSMETICS, BOSS_COSMETIC_KEYS, normalizeBossCosmetics,
  PLANT_CORE_DEFS, PLANT_CORE_MAX_BAG, PLANT_CORE_RARITIES,
  WEAPON_DEFS as PLANT_WEAPON_DEFS, WEAPON_KEYS as PLANT_WEAPON_KEYS, WEAPON_RARITIES,
  STARTER_WEAPON_KEY, STARTER_WEAPON_ID, createStarterWeapon, createWeaponCore,
  normalizePlantCore, normalizePlantCores, normalizeEquippedPlantCoreId, normalizeTowerPlantCores, evaluatePlantCoreBonuses,
  plantCoreEffectivePower, plantCoreAceMechanicMult,
  applyWeaponDrawToBag, identifyMagicCore,
  upgradeWeaponCore, enhanceWeaponVfx, awakenWeaponCore, transmogWeaponCore, getWeaponEffectiveStats,
  WEAPON_ATTACK_CONFIG, weaponProjectileSpeed,
  WEAPON_MAX_ASCEND_TIER, WEAPON_ASCEND_DATA, weaponAscendInfo, ascendWeaponCore,
  INMATCH_WEAPON_MAX_LV, INMATCH_WEAPON_EXP_GAIN, inMatchWeaponLevelFromExp, inMatchWeaponNextExp, getInMatchWeaponMods,
  rollWeaponTemplate, toggleWeaponTemplateLock, normalizeWeaponTemplate, normalizeWeaponTemplateLocks,
  applyWeaponDismantle,
} from './shared/plant-cores.js';
import {
  MASTERY_MAX_LEVEL, MAX_PINNED_MEDALS, MEDALS, ACHIEVEMENTS,
  masteryLevelFromExp, masteryDamageBonus, masteryFrameTier,
  normalizeCareerStats, normalizeMastery, normalizeAchievements,
  computeUnlockedMedals, normalizePinnedMedals, evaluateAchievements,
  PLAYER_EXP_GAIN, TOWER_META_EXP_GAIN, playerLevelInfo, playerLevelFromExp, playerMilestoneReward,
  normalizePlayerExp, normalizeClaimedMilestones, towerMetaInfo, towerMetaLevelFromExp, normalizeTowerMeta,
} from './shared/progression.js';
import { computeTowerPersonalTechBonus, checkTowerTechUpgrade, checkTowerTechMaterialUpgrade, towerTechRefundMaterials, sanitizeTowerTechNodes, towerTechSpentCost, towerTechSummaryTitle, describeTowerPersonalTech, TOWER_TECH_TREES, getUnlockedFeatureBranches, getTowerInGameBranchChoices, hasLegacyTowerTechNodes, TOWER_TECH_MAX_BRANCHES } from './shared/tower-tech-trees.js';
import { SPAWNER_TYPES, SPAWNER_TYPE_IDS, NEW_MOB_TYPES, isSkyMob, isMagmaMob, isNewMob, isNewBossKind, pickLineageKind } from './shared/new-mobs.js';
import {
  ENDLESS_DIFFICULTIES, ENDLESS_AFFIXES, normalizeEndlessDifficulty, endlessDifficultyDef, combineEndlessAffixes, rollEndlessAffixes, isEndlessAffixWave, publicEndlessAffix,
} from './shared/endless-config.js';
import * as leaderboard from './leaderboard.js';
import { createCoinSystem } from './coin-drops.js';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT) || 3000;
const SEED = Number(process.env.WORLD_SEED) || WORLD_SEED;
const TICK_MS = 66; // ~15Hz：降低頻寬與抖動
const MAX_CORE_HP = 20;
const SPAWN_INTERVAL = Number(process.env.SPAWN_INTERVAL) || 1.1;

const ROUTES = {
  '/': ['public/index.html', 'text/html; charset=utf-8'],
  '/index.html': ['public/index.html', 'text/html; charset=utf-8'],
  '/style.css': ['public/style.css', 'text/css; charset=utf-8'],
  '/game.js': ['public/game.js', 'text/javascript; charset=utf-8'],
  '/coin-drops-view.js': ['public/coin-drops-view.js', 'text/javascript; charset=utf-8'],
  '/weapon-template-art.js': ['public/weapon-template-art.js', 'text/javascript; charset=utf-8'],
  '/blacksmith-weapon-preview.js': ['public/blacksmith-weapon-preview.js', 'text/javascript; charset=utf-8'],
  '/blacksmith-weapon.css': ['public/blacksmith-weapon.css', 'text/css; charset=utf-8'],
  '/blacksmith-dismantle.css': ['public/blacksmith-dismantle.css', 'text/css; charset=utf-8'],
  '/blacksmith-dismantle.js': ['public/blacksmith-dismantle.js', 'text/javascript; charset=utf-8'],
  '/weapon-models.js': ['public/weapon-models.js', 'text/javascript; charset=utf-8'],
  '/weapon-skins.js': ['public/weapon-skins.js', 'text/javascript; charset=utf-8'], // 造型預覽
  '/weapon-skin-runtime.js': ['public/weapon-skin-runtime.js', 'text/javascript; charset=utf-8'], // 造型預覽
  '/icons.js': ['public/icons.js', 'text/javascript; charset=utf-8'],
  '/player-outfits.js': ['public/player-outfits.js', 'text/javascript; charset=utf-8'],
  '/codex.js': ['public/codex.js', 'text/javascript; charset=utf-8'],
  '/ui-proto.js': ['public/ui-proto.js', 'text/javascript; charset=utf-8'], // 20261228y UI 核心三畫面像素樣板
  '/ui-pixel.css': ['public/ui-pixel.css', 'text/css; charset=utf-8'], // 20261228y 9-slice 像素 UI 元件層
  '/shared/island-gen.js': ['shared/island-gen.js', 'text/javascript; charset=utf-8'],
  '/shared/racial-mobs.js': ['shared/racial-mobs.js', 'text/javascript; charset=utf-8'],
  '/shared/endless-config.js': ['shared/endless-config.js', 'text/javascript; charset=utf-8'],
  '/leaderboard-ui.js': ['public/leaderboard-ui.js', 'text/javascript; charset=utf-8'],
  '/racial-mobs-3d.js': ['public/racial-mobs-3d.js', 'text/javascript; charset=utf-8'],
  '/tower-branch-models.js': ['public/tower-branch-models.js', 'text/javascript; charset=utf-8'],
  '/voxel-turrets.js': ['public/voxel-turrets.js', 'text/javascript; charset=utf-8'],
  '/voxel-vfx.js': ['public/voxel-vfx.js', 'text/javascript; charset=utf-8'],
  '/voxel-vfx-weapons.js': ['public/voxel-vfx-weapons.js', 'text/javascript; charset=utf-8'],
  '/voxel-vfx-energy.js': ['public/voxel-vfx-energy.js', 'text/javascript; charset=utf-8'],
  '/voxel-vfx-utility.js': ['public/voxel-vfx-utility.js', 'text/javascript; charset=utf-8'],
  '/voxel-turrets-weapons.js': ['public/voxel-turrets-weapons.js', 'text/javascript; charset=utf-8'],
  '/voxel-turrets-energy.js': ['public/voxel-turrets-energy.js', 'text/javascript; charset=utf-8'],
  '/voxel-turrets-utility.js': ['public/voxel-turrets-utility.js', 'text/javascript; charset=utf-8'],
  '/vendor/three/loaders/GLTFLoader.js': ['public/vendor/three/loaders/GLTFLoader.js', 'text/javascript; charset=utf-8'],
  '/vendor/three/utils/BufferGeometryUtils.js': ['public/vendor/three/utils/BufferGeometryUtils.js', 'text/javascript; charset=utf-8'],
  '/soldier-models.js': ['public/soldier-models.js', 'text/javascript; charset=utf-8'],
  '/mount-models.js': ['public/mount-models.js', 'text/javascript; charset=utf-8'],
  '/crop-models.js': ['public/crop-models.js', 'text/javascript; charset=utf-8'],
  '/avatar-models.js': ['public/avatar-models.js', 'text/javascript; charset=utf-8'],
  '/shop-3d.js': ['public/shop-3d.js', 'text/javascript; charset=utf-8'],
  '/premium-shop-ui.js': ['public/premium-shop-ui.js', 'text/javascript; charset=utf-8'],
  '/premium-shop-ui.css': ['public/premium-shop-ui.css', 'text/css; charset=utf-8'],
  '/codex.css': ['public/codex.css', 'text/css; charset=utf-8'],
  '/sfx-synth.js': ['public/sfx-synth.js', 'text/javascript; charset=utf-8'], // 20261224a 統一電子音效引擎
  '/audio.js': ['public/audio.js', 'application/javascript; charset=utf-8'],
  '/audio-manager.js': ['public/audio-manager.js', 'application/javascript; charset=utf-8'],
  '/weapon-feel.js': ['public/weapon-feel.js', 'text/javascript; charset=utf-8'],
  '/cannon-lava.js': ['public/cannon-lava.js', 'text/javascript; charset=utf-8'],
  '/weapon-polish-vfx.js': ['public/weapon-polish-vfx.js', 'text/javascript; charset=utf-8'],
  '/weapon-polish/sword_attack.json': ['public/weapon-polish/sword_attack.json', 'application/json; charset=utf-8'],
  '/weapon-polish/sword_hit.json': ['public/weapon-polish/sword_hit.json', 'application/json; charset=utf-8'],
  '/weapon-polish/sword_skill.json': ['public/weapon-polish/sword_skill.json', 'application/json; charset=utf-8'],
  '/weapon-polish/sword_ult.json': ['public/weapon-polish/sword_ult.json', 'application/json; charset=utf-8'],
  '/weapon-polish/stick_attack.json': ['public/weapon-polish/stick_attack.json', 'application/json; charset=utf-8'],
  '/weapon-polish/stick_hit.json': ['public/weapon-polish/stick_hit.json', 'application/json; charset=utf-8'],
  '/weapon-polish/stick_skill.json': ['public/weapon-polish/stick_skill.json', 'application/json; charset=utf-8'],
  '/weapon-polish/stick_ult.json': ['public/weapon-polish/stick_ult.json', 'application/json; charset=utf-8'],
  '/weapon-polish/cannon_attack.json': ['public/weapon-polish/cannon_attack.json', 'application/json; charset=utf-8'],
  '/weapon-polish/cannon_hit.json': ['public/weapon-polish/cannon_hit.json', 'application/json; charset=utf-8'],
  '/weapon-polish/cannon_skill.json': ['public/weapon-polish/cannon_skill.json', 'application/json; charset=utf-8'],
  '/weapon-polish/cannon_ult.json': ['public/weapon-polish/cannon_ult.json', 'application/json; charset=utf-8'],
  '/bgm_custom.mp3': ['public/bgm_custom.mp3', 'audio/mpeg'],
  '/bgm_boss_lava.mp3': ['public/bgm_boss_lava.mp3', 'audio/mpeg'],
  '/bgm_boss_frost.mp3': ['public/bgm_boss_frost.mp3', 'audio/mpeg'],
  '/bgm_boss_void.mp3': ['public/bgm_boss_void.mp3', 'audio/mpeg'],
  '/bgm_plains.mp3': ['public/bgm_plains.mp3', 'audio/mpeg'],
  '/bgm_tundra.mp3': ['public/bgm_tundra.mp3', 'audio/mpeg'],
  '/bgm_hell.mp3': ['public/bgm_hell.mp3', 'audio/mpeg'],
  '/bgm_lobby.mp3': ['public/bgm_lobby.mp3', 'audio/mpeg'],
  // 20261223y ElevenLabs 核心音效（public/sfx/*.mp3）
  '/sfx/tower_bow.mp3': ['public/sfx/tower_bow.mp3', 'audio/mpeg'],
  '/sfx/tower_cannon.mp3': ['public/sfx/tower_cannon.mp3', 'audio/mpeg'],
  '/sfx/tower_fire.mp3': ['public/sfx/tower_fire.mp3', 'audio/mpeg'],
  '/sfx/tower_ice.mp3': ['public/sfx/tower_ice.mp3', 'audio/mpeg'],
  '/sfx/tower_tesla.mp3': ['public/sfx/tower_tesla.mp3', 'audio/mpeg'],
  '/sfx/tower_arcane.mp3': ['public/sfx/tower_arcane.mp3', 'audio/mpeg'],
  '/sfx/combo_boom.mp3': ['public/sfx/combo_boom.mp3', 'audio/mpeg'],
  '/sfx/combo_ice.mp3': ['public/sfx/combo_ice.mp3', 'audio/mpeg'],
  '/sfx/combo_thunder.mp3': ['public/sfx/combo_thunder.mp3', 'audio/mpeg'],
  '/sfx/mob_pop.mp3': ['public/sfx/mob_pop.mp3', 'audio/mpeg'],
  '/sfx/boss_roar.mp3': ['public/sfx/boss_roar.mp3', 'audio/mpeg'],
  '/sfx/boss_kill.mp3': ['public/sfx/boss_kill.mp3', 'audio/mpeg'],
  '/sfx/coin.mp3': ['public/sfx/coin.mp3', 'audio/mpeg'],
  '/sfx/build_tower.mp3': ['public/sfx/build_tower.mp3', 'audio/mpeg'],
  '/sfx/draft_open.mp3': ['public/sfx/draft_open.mp3', 'audio/mpeg'],
  '/sfx/draft_pick.mp3': ['public/sfx/draft_pick.mp3', 'audio/mpeg'],
  '/sfx/seed_go.mp3': ['public/sfx/seed_go.mp3', 'audio/mpeg'],
  '/shared/world.js': ['shared/world.js', 'text/javascript; charset=utf-8'],
  '/shared/plant-cores.js': ['shared/plant-cores.js', 'text/javascript; charset=utf-8'],
  '/tower-cosmetics-3d.js': ['public/tower-cosmetics-3d.js', 'text/javascript; charset=utf-8'],
  '/plant-core-ui.js': ['public/plant-core-ui.js', 'text/javascript; charset=utf-8'],
  '/shared/progression.js': ['shared/progression.js', 'text/javascript; charset=utf-8'],
  '/shared/tower-tech-trees.js': ['shared/tower-tech-trees.js', 'text/javascript; charset=utf-8'],
  '/shared/new-mobs.js': ['shared/new-mobs.js', 'text/javascript; charset=utf-8'],
  '/spawner-models.js': ['public/spawner-models.js', 'text/javascript; charset=utf-8'],
  '/voxel-scene-landmarks.js': ['public/voxel-scene-landmarks.js', 'text/javascript; charset=utf-8'], // 20261224h 場景升級第 1 批
  '/voxel-scene-nature.js': ['public/voxel-scene-nature.js', 'text/javascript; charset=utf-8'], // 20261224h 場景升級第 2 批
  '/profile-ui.js': ['public/profile-ui.js', 'text/javascript; charset=utf-8'],
  '/tower-tech-ui.js': ['public/tower-tech-ui.js', 'text/javascript; charset=utf-8'],
  '/stage-intro.js': ['public/stage-intro.js', 'text/javascript; charset=utf-8'],
};

let players = new Map();
let killCounter = 0;
let mobs = [];
let electricFields = [];
const SKY_TRIAL_FLIGHT_SEC = 120; // 🦅 浮空群島：沒有飛行坐騎的玩家可試飛 120 秒
let skyShells = []; // 🛰️ 天空砲砲彈飛行中（依距離延遲落彈）
let pendingProjectiles = []; // 🚀 20261224e 伺服器真・飛行子彈：開火時建立，抵達瞬間才結算傷害
let burnZones = []; // 🔥 砲彈燃燒區
let acidZones = []; // 🧪 天空砲 C 腐蝕酸池
let dropPods = [];  // 📦 天空砲 D 迷你空投機槍艙
let weaponSummons = [];    // 🐛 蟲群法杖友軍小蟲
let weaponBoomerangs = []; // 🪃 光刃迴力標
let weaponFireZones = [];
let weaponShots = []; // 💣🚀 20261229r 飛行中的武器投射物（炸彈、砲彈、弩箭、弓箭），抵達才結算  // 🔥 魔焰炸彈地面火焰
let nextWeaponEntId = 1;
let towers = [];
let auraBuffs = new Map();
let auraVersion = 0;
let towerById = new Map();
let soldiers = [];
let nextId = 1, nextMobId = 1, nextTowerId = 1, nextDropId = 1, nextSoldierId = 1;
let lootDrops = [];
let waveDropQuota = new Map();
let settledThrough = 0;
const NORMAL_DROP_WEAPON = 0.055, NORMAL_DROP_HAMMER = 0.0275, NORMAL_DROP_GEAR = 0.032;
const DROP_CHANCE = process.env.LOOT_DROP_CHANCE !== undefined ? Number(process.env.LOOT_DROP_CHANCE) : LOOT_DROP_CHANCE;
// Layer 2: Strictly disable debug_* commands in production unless ENABLE_DEBUG_COMMANDS=1
const DEBUG = process.env.ENABLE_DEBUG_COMMANDS === '1';

function createInitialGame() {
  return {
    playerTiles: new Set(), monsterTiles: new Set(), freePathTiles: new Set(), freePathOrder: [], highlandTiles: new Set(), canyonWalls: new Set(),
    pillars: [], pillarTiles: new Set(), airPolys: {},
    unlockedIslands: 1, awaitingIslandLink: false,
    islandPaths: {}, islandPolys: {}, spawnIslandCursor: 0,
    currentPath: null, poly: null,
    crystalState: 'dormant', difficulty: null, gameover: false,
    activeSpawners: [], totalMobs: 0,
    coreHp: MAX_CORE_HP, coreMaxHp: MAX_CORE_HP,
    floorQuota: FLOOR_START_QUOTA, floorQuotaMax: FLOOR_MAX_QUOTA,
    endlessWave: 0, nextWaveIn: 0, endlessBossKillCount: 0,
    gameSpeed: 1,
    phase: 'hub', stage: null, biome: 'hub', launchStage: null, launchDifficulty: 'normal', launchLeft: 0, launchBy: '', selectedStageId: null, selectedDifficulty: 'normal', lastPlayedStage: null, selectedMissionId: null, activeMission: null,
    landmarkSeed: 0,
    result: null, resultLeft: 0, retreatVotes: new Set(),
    seedId: null, seedBy: '', cropStage: 0, beanMilestone: 0, beanBloomUntilWave: 0, endlessEnded: false,
    harvestClaims: new Map(), harvestReturnVotes: new Set(), autoClaimDeadline: 0,
    ruinsGate: 'none', ruinsGateCdUntil: 0, ruinsLeftGate: [], ruinsRightGate: [],
    stormRods: [], stormActive: false, lanterns: [],
    overclockTiles: [], randomHighlands: [], curseTiles: [], goldOres: [], powerTiles: [], healTiles: [], terrainBuffs: null,
    airdrops: [], activeWeather: null, teamBuff: null,
    randomEventCount: 0, goldOresBroken: 0, goldenRunnersKilled: 0,
    endlessDifficulty: 'normal', endlessDifficultyPick: 'normal', endlessAffixes: [], endlessAffixWave: 0,
    runStartTime: 0, runParticipants: new Map(), runTowerPlacements: new Map(), runRecorded: false, runDebugUsed: false,
    lastRandomEventType: null, randomEventCd: 0, waveEventTriggered: false,
  };
}
let game = createInitialGame();
const _UNUSED_OLD_GAME_SCHEMA = {
  playerTiles: new Set(), monsterTiles: new Set(), freePathTiles: new Set(), freePathOrder: [], highlandTiles: new Set(), canyonWalls: new Set(),
  pillars: [], pillarTiles: new Set(), airPolys: {},
  unlockedIslands: 1, awaitingIslandLink: false,
  islandPaths: {}, islandPolys: {}, spawnIslandCursor: 0,
  currentPath: null, poly: null,
  crystalState: 'dormant', difficulty: null, gameover: false,
  activeSpawners: [], totalMobs: 0,
  coreHp: MAX_CORE_HP, coreMaxHp: MAX_CORE_HP,
  floorQuota: FLOOR_START_QUOTA, floorQuotaMax: FLOOR_MAX_QUOTA,
  endlessWave: 0, nextWaveIn: 0, endlessBossKillCount: 0,
  gameSpeed: 1,
  // 主城安全島流程：hub → launching（5 秒出征倒數）→ combat → victory / gameover → hub
  phase: 'hub', stage: null, biome: 'hub', launchStage: null, launchLeft: 0, launchBy: '',
  landmarkSeed: 0,
  result: null, resultLeft: 0, retreatVotes: new Set(),
  // 🌱 難度種子 / 作物成長 / 豐收
  seedId: null, seedBy: '', cropStage: 0, beanMilestone: 0, beanBloomUntilWave: 0, endlessEnded: false,
  harvestClaims: new Map(), harvestReturnVotes: new Set(), autoClaimDeadline: 0, // 🏠 豐收後返回主城：全員同意制
  // 🗺️ 新機制地圖、🎲 每局隨機特殊地形格與戰鬥突發隨機事件
  ruinsGate: 'none', ruinsGateCdUntil: 0, ruinsLeftGate: [], ruinsRightGate: [],
  stormRods: [], stormActive: false, lanterns: [],
  overclockTiles: [], randomHighlands: [], curseTiles: [], goldOres: [], powerTiles: [], healTiles: [], terrainBuffs: null,
  airdrops: [], activeWeather: null, teamBuff: null,
  randomEventCount: 0, goldOresBroken: 0, goldenRunnersKilled: 0,
  lastRandomEventType: null, randomEventCd: 0, waveEventTriggered: false,
};
// ---------- 🧑‍🤝‍🧑 多人 60 座防卡死：單人保底名額＋離線可拆＋房主可拆 ----------
const OFFLINE_DISMANTLE_SEC = Math.max(0, Number(process.env.OFFLINE_DISMANTLE_SEC ?? 30) || 0);
const TEAMMATE_RESERVE = 15;
let offlineOwners = new Map(); // ownerId -> { at, name }
let hostKey = null;
const hostKeyOf = (p) => runSnapKey(p) || ('id:' + p.id);
function hostPlayer() {
  const online = onlinePlayers();
  if (!online.length) return null;
  let h = hostKey ? online.find((q) => hostKeyOf(q) === hostKey) : null;
  if (!h) { h = online[0]; hostKey = hostKeyOf(h); }
  return h;
}
const isHostPlayer = (p) => !!p && hostPlayer() === p;
function activePlayerCount() { return Math.max(1, onlinePlayers().length); }
function effectiveMaxTowers() {
  return activePlayerCount() * BASE_TOWERS_PER_PLAYER + Math.max(0, Math.floor(Number(game.extraTeamTowerCap) || 0));
}
function runBuffsOf(p) {
  if (!p) return { dmgPct: 0, ratePct: 0, rangePct: 0, critChance: 0, critDmg: 0, armorPierce: 0, buildDiscount: 0, extraTowerCap: 0, goldOverdriveNext: 0 };
  if (!p.runBuffs || typeof p.runBuffs !== 'object') {
    p.runBuffs = { dmgPct: 0, ratePct: 0, rangePct: 0, critChance: 0, critDmg: 0, armorPierce: 0, buildDiscount: 0, extraTowerCap: 0, goldOverdriveNext: 0 };
  }
  return p.runBuffs;
}
function resetPlayerRunBuffs(p) {
  if (!p) return;
  p.runBuffs = { dmgPct: 0, ratePct: 0, rangePct: 0, critChance: 0, critDmg: 0, armorPierce: 0, buildDiscount: 0, extraTowerCap: 0, goldOverdriveNext: 0 };
}
function personalTowerCap(p = null) {
  const teamMax = effectiveMaxTowers();
  const extra = p ? Math.max(0, Math.floor(Number(runBuffsOf(p).extraTowerCap) || 0)) : 0;
  return Math.min(teamMax, BASE_TOWERS_PER_PLAYER + extra);
}
function currentDifficultyProfile() {
  return effectiveDifficultyProfile(game.stage || 'plains', game.seedId || 'normal', activePlayerCount());
}
function ownerOfflineLong(ownerId) {
  if (players.has(ownerId)) return false;
  const rec = offlineOwners.get(ownerId);
  return !rec || Date.now() - rec.at >= OFFLINE_DISMANTLE_SEC * 1000;
}
function towerRemoveDeniedReason(p, t) {
  if (!t || t.ownerId === p.id) return null;
  if (isHostPlayer(p)) return null;
  if (!players.has(t.ownerId) && ownerOfflineLong(t.ownerId)) return null;
  if (!players.has(t.ownerId)) return '隊友剛離線，需離線超過 ' + OFFLINE_DISMANTLE_SEC + ' 秒後才能拆除他的防禦塔';
  return '不能拆除在線隊友的防禦塔（只有房主可以，或等該隊友離線超過 ' + OFFLINE_DISMANTLE_SEC + ' 秒）';
}
function coopInfo() {
  const h = hostPlayer();
  return {
    hostId: h ? h.id : null, activePlayers: activePlayerCount(),
    offlineDismantleSec: OFFLINE_DISMANTLE_SEC,
    offlineOwners: [...offlineOwners.entries()].filter(([id]) => !players.has(id)).map(([id, v]) => ({ id, at: v.at, name: v.name })),
    serverNow: Date.now(),
  };
}

// ---------- 🏆 本局每座防禦塔累積傷害（拆掉的塔仍保留紀錄） ----------
let towerDamageLog = new Map();
function snapshotTowerDamage(t) {
  if (!t) return;
  const prev = towerDamageLog.get(t.id) || { totalDamage: 0 };
  const gears = (Array.isArray(t.gears) ? t.gears : []).slice(0, 3).map((g) => {
    const tpl = GEAR_TEMPLATES[g && g.templateId] || {};
    return { name: (g && g.name) || tpl.name || g.templateId || '裝備', icon: tpl.icon || '⚙️', rarity: (g && g.rarity) || 'uncommon' };
  });
  const br = t.branch ? getTowerBranchDef(t.type, t.branch) : null;
  towerDamageLog.set(t.id, {
    id: t.id, type: t.type, name: (TOWER_DEFS[t.type] && TOWER_DEFS[t.type].name) || t.type,
    ownerId: t.ownerId, ownerName: t.ownerName || '玩家', level: t.level || 1,
    branch: t.branch || null,
    branchChoices: Array.isArray(t.branchChoices) && t.branchChoices.length >= 1 ? t.branchChoices : ['a'], branchName: br ? br.name : '', gears, totalDamage: prev.totalDamage || 0, removed: false,
  });
}
function towerMvpList() {
  for (const t of towers) snapshotTowerDamage(t);
  const all = [...towerDamageLog.values()];
  const total = all.reduce((s, r) => s + (r.totalDamage || 0), 0);
  return all.filter((r) => r.totalDamage > 0).sort((a, b) => b.totalDamage - a.totalDamage).slice(0, 5)
    .map((r, i) => ({ rank: i + 1, id: r.id, type: r.type, name: r.name, ownerName: r.ownerName, level: r.level, branch: r.branch, branchName: r.branchName, gears: r.gears, damage: Math.round(r.totalDamage), pct: total > 0 ? Math.round((r.totalDamage / total) * 1000) / 10 : 0, removed: !!r.removed }));
}
function towerMvpInfo() { return { towerMvp: towerMvpList(), towerDamageTotal: Math.round([...towerDamageLog.values()].reduce((s, r) => s + (r.totalDamage || 0), 0)) }; }

const coinSystem = createCoinSystem({
  game: () => game, players: () => players, towers: () => towers,
  gates: () => ruinsGateBlockedTiles(), mobDef: (k) => MOB_TYPES[k],
  rewardMult: () => {
    const base = currentDifficultyProfile().rewardMult || 1;
    return endlessRunActive() ? Math.max(base, endlessRunDiff().dropMult || 1) : base;
  },
  boostMult: () => (typeof premiumBoost !== 'undefined' && premiumBoost ? premiumBoost.rewardMultNow(activeRoom) : 1),
  tech: (p) => techOf(p), broadcast: (o) => broadcast(o), save: (p) => scheduleSave(p, 500),
});

function initWorld() {
  coinSystem.reset();
  const t = createInitialTiles();
  game.playerTiles = t.playerTiles; game.monsterTiles = t.monsterTiles; game.freePathTiles = new Set(); game.freePathOrder = []; game.highlandTiles = new Set(); game.canyonWalls = new Set();
  game.pillars = []; game.pillarTiles = new Set(); game.airPolys = {};
  game.mazeStones = new Set(); game.nativeTiles = new Set([...game.playerTiles, ...game.monsterTiles]);
  game.unlockedIslands = 1; game.awaitingIslandLink = false;
  game.islandPaths = {}; game.islandPolys = {}; game.spawnIslandCursor = 0;
  game.currentPath = null; game.poly = null;
  game.crystalState = 'dormant'; game.difficulty = null; game.gameover = false;
  game.activeSpawners = []; game.totalMobs = 0; game.coreHp = MAX_CORE_HP; game.coreMaxHp = MAX_CORE_HP;
  game.floorQuota = FLOOR_START_QUOTA; game.floorQuotaMax = FLOOR_MAX_QUOTA;
  game.waveDrafts = new Map(); game.frostDomainSlow = 0; game.extraTeamTowerCap = 0; game.waveHadBoss = false; game.comboStats = {};
  mobs = []; electricFields = []; skyShells = []; burnZones = []; acidZones = []; dropPods = []; weaponSummons = []; weaponBoomerangs = []; weaponFireZones = []; weaponShots.length = 0; clearPendingProjectiles(); towers = []; towerById.clear(); soldiers = []; lootDrops = []; auraBuffs = new Map(); auraVersion++;
  towerDamageLog.clear(); offlineOwners.clear();
  resetWaveQuotas();
  game.endlessWave = 0; game.nextWaveIn = 0; game.endlessBossKillCount = 0;
  game.gameSpeed = 1;
  killCounter = 0; // reset
  // 開機 / 重開一律回到主城安全島：怪物島尚未升起
  game.phase = 'hub'; game.stage = null; game.biome = 'hub'; game.launchStage = null; game.launchLeft = 0; game.launchBy = ''; game.activeMission = null;
  game.endlessDifficulty = 'normal'; game.endlessAffixes = []; game.endlessAffixWave = 0;
  game.endlessDifficultyPick = normalizeEndlessDifficulty(game.endlessDifficultyPick);
  game.landmarkSeed = 0; game.activeIslandLayout = null;
  game.result = null; game.resultLeft = 0; game.retreatVotes = new Set();
  game.seedStartAt = 0; game.seedStartPending = false; // 20261223x 種下種子 3 秒自動開戰
  if (!game.autoNextConfigured) { game.autoNextWave = true; } // 房間「自動下一波」設定跨局保留
  game.seedId = null; game.seedBy = ''; game.cropStage = 0; game.beanMilestone = 0; game.beanBloomUntilWave = 0; game.endlessEnded = false;
  clearAutoClaimCountdown(); game.autoClaimPending = false;
  game.harvestClaims = new Map(); game.harvestReturnVotes = new Set();
  resetMapMechanics();
  game.monsterTiles = new Set();
  game.difficulty = null;
  resetMonsterIslandPositions();
  game.previewPaths = {};
}
function grantFloorQuota(amount) {
  if (!(amount > 0)) return 0;
  const before = Math.max(0, Number(game.floorQuota) || 0);
  const after = Math.min(FLOOR_MAX_QUOTA, before + amount);
  game.floorQuota = after;
  return after - before;
}
const inHub = () => game.phase === 'hub' || game.phase === 'launching';
const stageDef = () => STAGES[game.stage] || null;
const isStageRun = () => !!game.stage && game.stage !== 'endless';
initWorld();

const r2 = (v) => Math.round(v * 100) / 100;
const num = (v, d = 0) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
function vec(v) { return v && typeof v === 'object' ? { x: num(v.x), y: num(v.y), z: num(v.z) } : null; }
function norm(v) { const l = Math.hypot(v.x, v.y, v.z) || 1; return { x: v.x / l, y: v.y / l, z: v.z / l }; }
const allTiles = () => unionTiles(game.playerTiles, game.monsterTiles);
const towerTileSet = () => { const s = new Set(); for (const t of towers) { const { gx, gz } = worldToTile(t.x, t.z); s.add(tkey(gx, gz)); } return s; };
const blockingTowerTileSet = () => { const s = blockingTowerTilesOf(towers); for (const k of ruinsGateBlockedTiles()) s.add(k); if (game.mazeStones) for (const k of game.mazeStones) s.add(k); return s; };
// 20261228m 🧱 開局原生地形（本島、起始路徑、怪物島）鎖定不可拆；之後玩家自己鋪的地板才可拆
function snapshotNativeTiles() { game.nativeTiles = new Set([...(game.playerTiles || []), ...(game.monsterTiles || [])]); }
function isNativeTile(gx, gz, key) { return isStarterPlayerTile(gx, gz) || !!(game.nativeTiles && game.nativeTiles.has(key)) || game.monsterTiles.has(key); }
function mazeStoneContext() {
  const reserved = new Set([tkey(CORE_TILE.gx, CORE_TILE.gz)]);
  for (const isl of activeIslands()) reserved.add(tkey(isl.tile.gx, isl.tile.gz));
  const groundMobs = mobs.filter((m) => !m._dead && !m.flying).map((m) => worldToTile(m.x, m.z));
  return {
    walkable: unionTiles(game.playerTiles, game.monsterTiles), stones: game.mazeStones || new Set(), towerTiles: towerTileSet(),
    blocked: blockingTowerTileSet(), spawners: activeIslands().map((isl) => isl.tile), groundMobs, reserved, quota: game.floorQuota || 0,
  };
}
function mazeStonesInfo() { return { mazeStones: [...(game.mazeStones || [])], nativeTiles: [...(game.nativeTiles || [])] }; }
const activeIslands = () => MONSTER_ISLANDS.slice(0, game.unlockedIslands);
const rebuildMonsterTiles = () => { game.monsterTiles = monsterTilesForCount(game.unlockedIslands); };

// 20261228n 一般種族關卡：分批開啟怪物塔（無盡模式不套用）
const RACIAL_MISSION_IDS = new Set(['lava_rift', 'spore_jungle', 'dragon_altar', 'gravity_crystal', 'cloud_islands']);
const isRacialMissionRun = () => RACIAL_MISSION_IDS.has(game.stage) && game.phase !== 'hub';
function missionRouteCount() {
  const lay = game.activeIslandLayout;
  if (lay && lay.routeCount) return Math.max(1, Math.min(3, lay.routeCount | 0));
  return Math.max(1, Math.min(3, game.unlockedIslands || 1));
}
function spawnerActivateSchedule(routeCount) {
  const rc = Math.max(1, Math.min(3, routeCount | 0));
  if (rc >= 3) return [1, 8, 16];
  if (rc === 2) return [1, 10];
  return [1];
}
function spawnerActivateWave(islandId) {
  if (!isRacialMissionRun()) return 1;
  const sched = spawnerActivateSchedule(missionRouteCount());
  return sched[islandId] || sched[sched.length - 1] || 1;
}
function spawnerLaneState(islandId) {
  if (!isRacialMissionRun()) return null;
  const aw = spawnerActivateWave(islandId);
  const cur = game.endlessWave || 0;
  if (aw <= Math.max(1, cur)) return 'active';
  if (aw === cur + 1) return 'warning';
  return 'dormant';
}
function spawnerIsAwake(islandId, wave) {
  if (!isRacialMissionRun()) return true;
  return spawnerActivateWave(islandId) <= Math.max(1, wave || 1);
}
function awakeSpawnIslandIds(wave) {
  const ids = connectedIslandIds();
  if (!isRacialMissionRun()) return ids;
  const awake = ids.filter((id) => spawnerIsAwake(id, wave));
  return awake.length ? awake : ids.slice(0, 1);
}
function activeSpawnerCountForWave(wave) {
  if (!isRacialMissionRun()) return 1;
  const sched = spawnerActivateSchedule(missionRouteCount());
  const w = Math.max(1, wave || 1);
  return Math.max(1, sched.filter((aw) => aw <= w).length);
}
function routeDropMult() {
  if (!isRacialMissionRun()) return 1;
  const rc = missionRouteCount();
  if (rc >= 3) return 1.30;
  if (rc === 2) return 1.15;
  return 1;
}
function goldenDropMult() {
  return (game.activeMission && game.activeMission.isGolden) ? (game.activeMission.dropMult || 2) : 1;
}
function missionDropMult() {
  return goldenDropMult() * routeDropMult();
}
function racialMissionHpScale(w) {
  const wave = Math.max(1, w || 1);
  if (wave <= 10) return endlessHpScale(wave);
  return endlessHpScale(10) * Math.pow(1.058, wave - 10);
}
function laneFieldsForIsland(id) {
  if (!isRacialMissionRun()) return {};
  return { activateWave: spawnerActivateWave(id), laneState: spawnerLaneState(id) };
}
function spawnerWarningInfo() {
  if (!isRacialMissionRun()) return { spawnerWarning: null };
  const n = Math.max(1, game.unlockedIslands || 1);
  for (let id = 0; id < n; id++) {
    if (spawnerLaneState(id) === 'warning') {
      const aw = spawnerActivateWave(id);
      return { spawnerWarning: { islandId: id, activateWave: aw, text: '⚠️ 第 ' + aw + ' 波將開啟第 ' + (id + 1) + ' 座怪物塔，請提前佈防！' } };
    }
  }
  return { spawnerWarning: null };
}
const pathWith = (ptiles, blocked) => findPath(ptiles, game.monsterTiles, blocked);
function computeIslandPaths(ptiles, blocked) {
  const paths = {};
  for (const isl of activeIslands()) {
    paths[isl.id] = findPathFrom(isl.tile, ptiles, game.monsterTiles, blocked);
  }
  return paths;
}

// ---------- 實體戰術障礙柱子：每場隨機生成（1×1 與 2×2 混合）+ BFS 連通保護 + 飛行怪 A* 繞柱 ----------
const PILLAR_AIR_PAD = 0.85;

function mulberry32(seedVal) {
  let t = (seedVal >>> 0) || 0x6d2b79f5;
  return () => {
    t = (t + 0x6d2b79f5) | 0;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function checkPillarsConnectivity(pillarOccupiedSet) {
  const b = BUILD_BOUNDS;
  const start = tkey(CORE_TILE.gx, CORE_TILE.gz);
  if (pillarOccupiedSet.has(start) || game.canyonWalls.has(start)) return false;
  const visited = new Set([start]);
  const q = [CORE_TILE.gx, CORE_TILE.gz];
  let head = 0;
  while (head < q.length) {
    const gx = q[head++], gz = q[head++];
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (let i = 0; i < 4; i++) {
      const nx = gx + dirs[i][0], nz = gz + dirs[i][1];
      if (nx < b.gxMin || nx > b.gxMax || nz < b.gzMin || nz > b.gzMax) continue;
      const nk = tkey(nx, nz);
      if (visited.has(nk) || pillarOccupiedSet.has(nk) || game.canyonWalls.has(nk)) continue;
      visited.add(nk);
      q.push(nx, nz);
    }
  }
  for (const isl of MONSTER_ISLANDS) {
    if (!visited.has(tkey(isl.tile.gx, isl.tile.gz))) return false;
  }
  return true;
}

function generatePillars(seedVal) {
  const rng = mulberry32(seedVal);
  const b = BUILD_BOUNDS;
  // 建立安全保留區：初始玩家島與既有地板 +1 格緩衝、四方向怪物島 3×3 +1 格緩衝、高地與峽谷岩壁
  const reserved = new Set();
  const markBuffered = (gx, gz, buf) => {
    for (let dx = -buf; dx <= buf; dx++) {
      for (let dz = -buf; dz <= buf; dz++) reserved.add(tkey(gx + dx, gz + dz));
    }
  };
  for (const k of game.playerTiles) {
    const [gx, gz] = k.split(',').map(Number);
    markBuffered(gx, gz, 1);
  }
  for (const k of game.highlandTiles) {
    const [gx, gz] = k.split(',').map(Number);
    markBuffered(gx, gz, 1);
  }
  for (const k of game.canyonWalls) reserved.add(k);
  for (const isl of MONSTER_ISLANDS) {
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) reserved.add(tkey(isl.tile.gx + dx, isl.tile.gz + dz));
    }
  }

  const pillars = [];
  const occupied = new Set();
  const nearPillar = new Set(); // 與既有柱子保持至少 2 格距離，確保走廊寬敞不卡死

  const tryPlace = (size, minGx, maxGx, minGz, maxGz) => {
    const hiX = Math.min(maxGx, b.gxMax - size);
    const loX = Math.max(minGx, b.gxMin + 1);
    const hiZ = Math.min(maxGz, b.gzMax - size);
    const loZ = Math.max(minGz, b.gzMin + 1);
    if (loX > hiX || loZ > hiZ) return false;
    for (let attempt = 0; attempt < 90; attempt++) {
      const gx = loX + Math.floor(rng() * (hiX - loX + 1));
      const gz = loZ + Math.floor(rng() * (hiZ - loZ + 1));
      let ok = true;
      const candKeys = [];
      for (let dx = 0; dx < size && ok; dx++) {
        for (let dz = 0; dz < size && ok; dz++) {
          const k = tkey(gx + dx, gz + dz);
          if (reserved.has(k) || occupied.has(k) || nearPillar.has(k)) { ok = false; break; }
          candKeys.push(k);
        }
      }
      if (!ok) continue;
      for (const k of candKeys) occupied.add(k);
      if (!checkPillarsConnectivity(occupied)) {
        for (const k of candKeys) occupied.delete(k);
        continue;
      }
      for (let dx = -2; dx < size + 2; dx++) {
        for (let dz = -2; dz < size + 2; dz++) nearPillar.add(tkey(gx + dx, gz + dz));
      }
      const height = r2(size === 2 ? (3.2 + rng() * 0.9) : (2.5 + rng() * 0.7));
      pillars.push({ id: pillars.length + 1, gx, gz, size, height, style: Math.floor(rng() * 3) });
      return true;
    }
    return false;
  };

  // 第一批：東方與中圈主要擴建海域（確保開局視野就能看到並遭遇戰術阻擋，1×1 與 2×2 混合）
  tryPlace(2, 5, 10, -6, 6);
  tryPlace(1, 5, 11, -5, 5);
  tryPlace(2, 4, 11, -9, 9);
  tryPlace(1, 4, 11, -8, 8);
  tryPlace(1, -9, 9, -9, 9);

  // 第二批：全海域均勻隨機分布（涵蓋北／西／南方向怪物島路徑與外圍海面）
  const extraSizes = [2, 1, 2, 1, 1, 2, 1, 1, 2, 1, 1];
  for (const sz of extraSizes) {
    tryPlace(sz, -15, 15, -15, 15);
  }

  game.pillars = pillars;
  game.pillarTiles = pillarTileSet(pillars);
  recomputeAirPaths();
}

function buildAirPolyline(pts) {
  const segLens = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const l = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].z - pts[i].z);
    segLens.push(l);
    total += l;
  }
  return { pts, segLens, total: Math.max(0.01, total) };
}

function sampleAirPoly(poly, dist) {
  if (!poly || !poly.pts || !poly.pts.length) return { x: CORE_POS.x, z: CORE_POS.z, yaw: 0 };
  if (poly.pts.length === 1) return { x: poly.pts[0].x, z: poly.pts[0].z, yaw: 0 };
  let rem = Math.max(0, Math.min(poly.total, dist));
  for (let i = 0; i < poly.segLens.length; i++) {
    const l = poly.segLens[i];
    if (rem <= l || i === poly.segLens.length - 1) {
      const a = poly.pts[i], b = poly.pts[i + 1];
      const t = l > 1e-6 ? Math.min(1, rem / l) : 1;
      return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, yaw: Math.atan2(b.x - a.x, b.z - a.z) };
    }
    rem -= l;
  }
  const last = poly.pts[poly.pts.length - 1];
  return { x: last.x, z: last.z, yaw: 0 };
}

function computeAirPoly(startPos, goalPos, pillars) {
  const sPt = { x: startPos.x, z: startPos.z };
  const gPt = { x: goalPos.x, z: goalPos.z };
  if (!pillars || !pillars.length || !isBlockedByPillar(sPt.x, sPt.z, gPt.x, gPt.z, pillars, PILLAR_AIR_PAD)) {
    return buildAirPolyline([sPt, gPt]);
  }
  // 8 方向 A*（1 單位網格，範圍 -38..38），確保飛行怪繞開所有柱子 AABB + PILLAR_AIR_PAD
  const MIN = -38, MAX = 38, W = MAX - MIN + 1;
  const blockedGrid = new Uint8Array(W * W);
  for (const p of pillars) {
    const b = pillarBounds(p);
    const x0 = Math.max(MIN, Math.floor(b.minX - PILLAR_AIR_PAD));
    const x1 = Math.min(MAX, Math.ceil(b.maxX + PILLAR_AIR_PAD));
    const z0 = Math.max(MIN, Math.floor(b.minZ - PILLAR_AIR_PAD));
    const z1 = Math.min(MAX, Math.ceil(b.maxZ + PILLAR_AIR_PAD));
    for (let x = x0; x <= x1; x++) {
      for (let z = z0; z <= z1; z++) {
        if (x >= b.minX - PILLAR_AIR_PAD && x <= b.maxX + PILLAR_AIR_PAD && z >= b.minZ - PILLAR_AIR_PAD && z <= b.maxZ + PILLAR_AIR_PAD) {
          blockedGrid[(x - MIN) * W + (z - MIN)] = 1;
        }
      }
    }
  }
  const clamp = (v) => Math.max(MIN, Math.min(MAX, Math.round(v)));
  const sx = clamp(sPt.x), sz = clamp(sPt.z);
  const gx = clamp(gPt.x), gz = clamp(gPt.z);
  const idx = (x, z) => (x - MIN) * W + (z - MIN);
  const sIdx = idx(sx, sz), gIdx = idx(gx, gz);
  blockedGrid[sIdx] = 0;
  blockedGrid[gIdx] = 0;

  const gScore = new Float32Array(W * W).fill(Infinity);
  const fScore = new Float32Array(W * W).fill(Infinity);
  const cameFrom = new Int32Array(W * W).fill(-1);
  const closed = new Uint8Array(W * W);
  const heap = [];
  const pushHeap = (node) => {
    heap.push(node);
    let i = heap.length - 1;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (fScore[heap[p]] <= fScore[heap[i]]) break;
      const tmp = heap[p]; heap[p] = heap[i]; heap[i] = tmp;
      i = p;
    }
  };
  const popHeap = () => {
    const top = heap[0];
    const last = heap.pop();
    if (heap.length) {
      heap[0] = last;
      let i = 0;
      while (true) {
        let l = i * 2 + 1, r = l + 1, sm = i;
        if (l < heap.length && fScore[heap[l]] < fScore[heap[sm]]) sm = l;
        if (r < heap.length && fScore[heap[r]] < fScore[heap[sm]]) sm = r;
        if (sm === i) break;
        const tmp = heap[i]; heap[i] = heap[sm]; heap[sm] = tmp;
        i = sm;
      }
    }
    return top;
  };

  gScore[sIdx] = 0;
  fScore[sIdx] = Math.hypot(gx - sx, gz - sz);
  pushHeap(sIdx);

  const dirs = [[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.4142],[1,-1,1.4142],[-1,1,1.4142],[-1,-1,1.4142]];
  let found = false;
  while (heap.length) {
    const cur = popHeap();
    if (closed[cur]) continue;
    if (cur === gIdx) { found = true; break; }
    closed[cur] = 1;
    const cx = Math.floor(cur / W) + MIN;
    const cz = (cur % W) + MIN;
    for (let d = 0; d < 8; d++) {
      const dx = dirs[d][0], dz = dirs[d][1], cost = dirs[d][2];
      const nx = cx + dx, nz = cz + dz;
      if (nx < MIN || nx > MAX || nz < MIN || nz > MAX) continue;
      const nIdx = idx(nx, nz);
      if (closed[nIdx] || blockedGrid[nIdx]) continue;
      // 斜角移動需確保兩側正交格皆可通行，避免貼角擦撞柱子
      if (dx !== 0 && dz !== 0 && (blockedGrid[idx(cx + dx, cz)] || blockedGrid[idx(cx, cz + dz)])) continue;
      const ng = gScore[cur] + cost;
      if (ng < gScore[nIdx]) {
        cameFrom[nIdx] = cur;
        gScore[nIdx] = ng;
        fScore[nIdx] = ng + Math.hypot(gx - nx, gz - nz);
        pushHeap(nIdx);
      }
    }
  }
  if (!found) return buildAirPolyline([sPt, gPt]);
  const raw = [];
  for (let c = gIdx; c !== -1; c = cameFrom[c]) {
    raw.push({ x: Math.floor(c / W) + MIN, z: (c % W) + MIN });
  }
  raw.reverse();
  raw[0] = sPt;
  raw[raw.length - 1] = gPt;

  // 視線拉直（String-pulling）：保留最短且完全不碰柱子 AABB + PILLAR_AIR_PAD 的轉折航點
  const smooth = [raw[0]];
  let i = 0;
  while (i < raw.length - 1) {
    let best = i + 1;
    for (let j = raw.length - 1; j > i + 1; j--) {
      if (!isBlockedByPillar(raw[i].x, raw[i].z, raw[j].x, raw[j].z, pillars, PILLAR_AIR_PAD)) {
        best = j;
        break;
      }
    }
    smooth.push(raw[best]);
    i = best;
  }
  return buildAirPolyline(smooth);
}

function recomputeAirPaths() {
  const out = {};
  for (const isl of MONSTER_ISLANDS) {
    out[isl.id] = computeAirPoly(isl.pos, CORE_POS, game.pillars);
  }
  game.airPolys = out;
}

const allIslandsConnected = () => activeIslands().every((isl) => !!game.islandPaths[isl.id]);
const connectedIslandIds = () => activeIslands().filter((isl) => !!game.islandPolys[isl.id]).map((isl) => isl.id);
const publicIslands = () => activeIslands().map((isl) => ({
  id: isl.id, dir: isl.dir, label: isl.label, gx: isl.tile.gx, gz: isl.tile.gz, x: isl.pos.x, z: isl.pos.z,
  connected: !!game.islandPaths[isl.id], path: game.islandPaths[isl.id] || null,
  ...laneFieldsForIsland(isl.id),
}));
const monsterIslandLayout = () => MONSTER_ISLANDS.map((isl) => ({ id: isl.id, gx: isl.tile.gx, gz: isl.tile.gz }));
const lightIslands = () => activeIslands().map((isl) => ({
  id: isl.id, dir: isl.dir, label: isl.label, gx: isl.tile.gx, gz: isl.tile.gz, x: isl.pos.x, z: isl.pos.z,
  connected: !!game.islandPaths[isl.id],
  ...laneFieldsForIsland(isl.id),
}));
const isEndless = () => game.difficulty === 'endless';

// ==================== ♾️ 第 7 批：無盡模式三難度 ＋ 戰鬥詞綴（伺服器強制執行） ====================
const endlessRunActive = () => game.stage === 'endless' && game.phase !== 'hub' && game.phase !== 'launching';
function endlessRunDiff() { return endlessDifficultyDef(endlessRunActive() ? (game.endlessDifficulty || 'normal') : 'normal'); }
function endlessActiveAffixIds() { return endlessRunActive() && Array.isArray(game.endlessAffixes) ? game.endlessAffixes : []; }
function endlessAffixMods() { return combineEndlessAffixes(endlessActiveAffixIds()); }
function endlessDropMultNow() { return endlessRunActive() ? (endlessRunDiff().dropMult || 1) : 1; }
// 期望值倍率：整數部分固定給，小數部分以機率多給 1（例如 ×1.5 → 1 個，另有 50% 機率 +1）
function scaleDropAmount(n, mult) {
  const raw = Math.max(0, Number(n) || 0) * (Number(mult) || 1);
  const base = Math.floor(raw + 1e-9);
  return base + (Math.random() < raw - base ? 1 : 0);
}
function endlessInfo() {
  const pick = normalizeEndlessDifficulty(game.endlessDifficultyPick);
  const runId = endlessRunActive() ? normalizeEndlessDifficulty(game.endlessDifficulty) : pick;
  const d = endlessDifficultyDef(runId);
  return {
    endlessDifficultyPick: pick,
    endlessDifficulty: runId,
    endlessDifficultyLabel: d.label,
    endlessDifficultyIcon: d.icon,
    endlessAffixes: endlessActiveAffixIds().map(publicEndlessAffix).filter(Boolean),
    endlessAffixWave: game.endlessAffixWave || 0,
    endlessDropMult: d.dropMult,
  };
}
// 每進入一波時呼叫：第 5、10、15… 波重新抽出該難度數量的詞綴（普通不抽）
function updateEndlessAffixesForWave(w) {
  if (game.stage !== 'endless') return;
  const d = endlessRunDiff();
  if (!d.affixCount) { game.endlessAffixes = []; game.endlessAffixWave = 0; return; }
  if (isEndlessAffixWave(w)) {
    game.endlessAffixes = rollEndlessAffixes(d.affixCount);
    game.endlessAffixWave = w;
    const names = game.endlessAffixes.map((id) => { const a = ENDLESS_AFFIXES[id]; return a ? a.icon + ' ' + a.name : id; }).join('、');
    broadcast({ type: 'endless_affixes', wave: w, difficulty: d.id, difficultyLabel: d.label, affixes: game.endlessAffixes.map(publicEndlessAffix).filter(Boolean), ...endlessInfo() });
  }
}
function applyEndlessAffixesToMob(m) {
  if (!m || !endlessRunActive()) return;
  const mods = endlessAffixMods();
  if (mods.shieldPct > 0) {
    // 🔮 一次性星界護罩：進場附帶一次性護盾；打破後永不恢復（全遊戲護盾皆不自動回復）
    const add = Math.max(1, Math.round((m.maxHp || m.hp || 1) * mods.shieldPct));
    if ((m.shieldMax || 0) < add) { m.shieldMax = add; m.shield = add; }
    m.astralWard = true;
  }
  if (mods.cdMult !== 1) m.affixCdMult = mods.cdMult;
}
function endlessCdStep(m, sdt) { return sdt * ((m && m.affixCdMult && m.affixCdMult < 1) ? 1 / m.affixCdMult : 1); }

// ==================== 🏆 第 7 批：伺服器驗證榮譽排行榜 ====================
function lbPlayerKey(p) {
  if (!p) return '';
  if (p.accountKey) return 'a:' + p.accountKey;
  return 'g:' + String(p.name || '玩家').trim().toLowerCase();
}
function lbNoteParticipant(p) {
  if (!p || !game.runStartTime || game.runRecorded) return;
  if (!(game.phase === 'combat' || game.crystalState === 'active')) return;
  if (!(game.runParticipants instanceof Map)) game.runParticipants = new Map();
  const k = lbPlayerKey(p);
  if (k && !game.runParticipants.has(k)) game.runParticipants.set(k, { key: k, name: p.name || '玩家', id: p.id });
}
function lbBeginRun() {
  premiumShop.beginRun(game, activeRoom); // 💎 商店：新的一局，產生 runId
  premiumBoost.beginRun(game); // 💎 商店第 3 段：初始化本局加成覆蓋追蹤
  game.runStartTime = Date.now();
  game.runParticipants = new Map();
  game.runTowerPlacements = new Map();
  game.runRecorded = false;
  game.runDebugUsed = false;
  for (const p of players.values()) {
    const k = lbPlayerKey(p);
    if (k) game.runParticipants.set(k, { key: k, name: p.name || '玩家', id: p.id });
  }
}
function lbNoteTowerPlaced(p, type) {
  if (!p || !type || !game.runStartTime) return;
  if (!(game.runTowerPlacements instanceof Map)) game.runTowerPlacements = new Map();
  const k = lbPlayerKey(p);
  const rec = game.runTowerPlacements.get(k) || {};
  rec[type] = (rec[type] || 0) + 1;
  game.runTowerPlacements.set(k, rec);
}
function lbOfflinePlayer(rec) { return rec && (rec.player || rec.p || rec); }
function lbLoadoutSnapshot(part) {
  const counts = { ...(((game.runTowerPlacements instanceof Map) && game.runTowerPlacements.get(part.key)) || {}) };
  let live = null;
  for (const q of players.values()) if (lbPlayerKey(q) === part.key) { live = q; break; }
  if (!live) for (const rec of offlineOwners.values()) { const q = lbOfflinePlayer(rec); if (q && lbPlayerKey(q) === part.key) { live = q; break; } }
  const standing = {};
  for (const t of towers) {
    const owner = players.get(t.ownerId);
    const ok = owner ? lbPlayerKey(owner) === part.key : (t.ownerName && String(t.ownerName) === String(part.name));
    if (ok) standing[t.type] = (standing[t.type] || 0) + 1;
  }
  for (const [ty, c] of Object.entries(standing)) counts[ty] = Math.max(counts[ty] || 0, c);
  const topTowers = Object.entries(counts).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 3)
    .map(([id, count]) => ({ id, name: (TOWER_DEFS[id] && TOWER_DEFS[id].name) || id, count }));
  let aceCore = null;
  const eq = live ? getEquippedPlantCoreOf(live) : (part.ace || null);
  if (eq) aceCore = { towerId: eq.towerType, coreId: eq.id, coreName: eq.name || ((PLANT_CORE_DEFS[eq.towerType] && PLANT_CORE_DEFS[eq.towerType].name) || '王牌植核'), rarity: eq.rarity || 'rare', level: eq.level || 1 };
  return { key: part.key, name: (live && live.name) || part.name || '玩家', topTowers, aceCore };
}
function lbRecordRun(kind) {
  try {
    if (game.runRecorded) return;
    game.runRecorded = true;
    if (!game.runStartTime) return;
    if (game.runDebugUsed || (activeRoom && activeRoom.debugUsed)) return; // 🧪 使用過除錯指令的對局不列入排行
    for (const p of players.values()) lbNoteParticipant(p);
    const parts = [...(game.runParticipants instanceof Map ? game.runParticipants.values() : [])];
    if (!parts.length) return;
    const clearTimeMs = Date.now() - game.runStartTime;
    if (!(clearTimeMs >= 3000)) return;
    const mode = parts.length >= 2 ? 'coop' : 'solo';
    const teamKey = parts.map((x) => x.key).sort().join('|');
    let totalDamage = 0;
    for (const part of parts) {
      let d = part.damage || 0;
      for (const q of players.values()) if (lbPlayerKey(q) === part.key) d = Math.max(d, q.damageDealt || 0);
      totalDamage += d;
    }
    totalDamage = Math.round(totalDamage);
    const snapPlayers = parts.map(lbLoadoutSnapshot);
    let entry = null;
    if (kind === 'endless_end') {
      if (game.stage !== 'endless') return;
      const highestWave = Math.max(0, Math.floor(game.endlessWave || 0));
      if (highestWave < 1) return;
      entry = { category: 'endless', mode, difficulty: normalizeEndlessDifficulty(game.endlessDifficulty), highestWave, clearTimeMs, totalDamage, teamKey, players: snapPlayers };
    } else if (kind === 'stage_clear') {
      if (!game.stage || game.stage === 'endless') return;
      const baseHpPct = game.coreMaxHp > 0 ? Math.round((Math.max(0, game.coreHp) / game.coreMaxHp) * 100) : 0;
      entry = { category: 'speedrun', mode, stageKey: game.stage, clearTimeMs, totalDamage, baseHpPct, highestWave: game.endlessWave || 0, teamKey, players: snapPlayers };
    }
    if (!entry) return;
    entry.boosted = !!game.runBoosted; // 💎 規格 5.6：記錄對局是否使用過全隊加成
    const room = activeRoom;
    leaderboard.recordLeaderboardEntry(entry).then((res) => {
      if (res && res.ok && res.improved && room && rooms.has(room.code)) {
        withRoom(room, () => broadcast({ type: 'leaderboard_recorded', category: entry.category, mode, rank: res.rank, sub: entry.difficulty || entry.stageKey }));
      }
    }).catch((e) => console.warn('[leaderboard] 寫入失敗', e && e.message));
  } catch (e) { console.warn('[leaderboard] 紀錄失敗', e && e.message); }
}
const queuedCount = () => game.activeSpawners.reduce((a, sp) => a + sp.queue.length, 0);
const spawningWaves = () => game.activeSpawners.filter((sp) => sp.queue.length).map((sp) => sp.wave);

function publicMob(m) {
  const o = { id: m.id, kind: m.kind, x: r2(m.x), y: r2(m.y), z: r2(m.z), yaw: r2(m.yaw), hp: m.hp, maxHp: m.maxHp };
  if (m.islandId) o.islandId = m.islandId;
  if (m.isGoldenRunner) { o.isGoldenRunner = true; if (m.escapeLeft > 0) o.escapeLeft = +m.escapeLeft.toFixed(1); }
  if (m.boss) { o.boss = true; o.bossName = m.bossName; o.tier = m.tier; if (m.finalBoss) o.finalBoss = true; o.wave = m.wave || 0; }
  if (m.boss || m.shieldMax > 0) { o.shield = Math.round(m.shield || 0); o.shieldMax = Math.round(m.shieldMax || 0); }
  if (m.slowLeft > 0) o.slowed = true;
  if (m.tailRush) o.tailRush = true;
  if (m.freezeLeft > 0) o.frozen = true;
  if (m.burnLeft > 0 || (m.oilStacks || 0) > 0) o.burning = true;
  if (m.electroLeft > 0 || m.staticLeft > 0) o.shocked = true;
  if (m.charmedLeft > 0) o.charmed = true;
  if (m.psychicLeft > 0 || m.soulMarkLeft > 0) o.psychic = true;
  if (m.corrodeLeft > 0 || m.bleedLeft > 0) o.corroded = true;
  if (m.raider) o.raider = true;
  if (m.elite) o.elite = true;
  if (m.armor > 0) o.armor = m.armor;
  if (m.rootLeft > 0) o.rooted = true;
  if (m.weakpointLeft > 0 || m.markLeft > 0 || m.flareLeft > 0 || m.armorBreakLeft > 0) o.weakpoint = true;
  if (m.goldMark) o.goldMark = true;
  if (m.fearLeft > 0) o.feared = true;
  if (m.silenceLeft > 0) o.silenced = true;
  if (m.reconLeft > 0) o.recon = true;
  if (Array.isArray(m.timeBombs) && m.timeBombs.length) o.bombs = m.timeBombs.length;
  if (m.attackingPlayer) o.attacking = true;
  if (m.flying) o.flying = true;
  if (m.race) o.race = m.race;
  if (m.swoopCycle) o.altitudeState = m.altitudeState || 'high';
  if ((m.burrowedLeft || 0) > 0) o.burrowed = true;
  if (m.rageActive) o.rage = true;
  if (m.faction) { o.faction = m.faction; if (m.hasteLeft > 0) o.hasted = true; if (m.rageActive) o.rage = true; if (m.dashLeft > 0) o.dash = true; }
  if (Array.isArray(m.affixes) && m.affixes.length) o.affixes = m.affixes;
  return o;
}

// 戰鬥進度存檔：同步防禦塔分支並延遲儲存
function persistCombatProgress(p, delay = 800) {
  if (!p) return;
  p.towerBranchStats = normalizeTowerBranchStats(p.towerBranchStats);
  p.towerBranchUnlocked = normalizeTowerBranchUnlocked(p.towerBranchUnlocked, p.towerBranchStats);
  syncPlayerBranchLoadoutFromTech(p);
  scheduleSave(p, delay);
}

function equippedWeaponOf(p) {
  if (!p) return createStarterWeapon();
  const cores = normalizePlantCores(p.plantCores);
  const eqId = normalizeEquippedPlantCoreId(p.equippedPlantCoreId, cores);
  return cores.find((c) => c.id === eqId) || cores[0] || createStarterWeapon();
}
function publicWeaponOf(p) {
  const w = equippedWeaponOf(p);
  const st = getWeaponEffectiveStats(w);
  return {
    id: w.id,
    weaponKey: w.weaponKey,
    appearanceKey: st.appearanceKey,
    name: (PLANT_WEAPON_DEFS[w.weaponKey] && PLANT_WEAPON_DEFS[w.weaponKey].name) || '小木棒',
    rarity: w.rarity,
    level: w.level,
    vfxTier: w.vfxTier,
    ascendTier: w.ascendTier || 0,
    ascendPity: w.ascendPity || 0,
    nightmareCleared: !!w.nightmareCleared,
    awakened: !!w.awakened || (w.ascendTier || 0) >= WEAPON_MAX_ASCEND_TIER,
    template: w.template || null,
    templateLocks: normalizeWeaponTemplateLocks(w.templateLocks),
    transmogKey: w.transmogKey || '',
    matchLv: Math.max(1, Math.min(INMATCH_WEAPON_MAX_LV, Number(p && p.matchWeaponLv) || 1)),
    matchExp: Math.max(0, Number(p && p.matchWeaponExp) || 0),
    weaponSkin: resolveEquippedWeaponSkin(p && p.equippedCosmetics, w.weaponKey) || undefined,
  };
}

function resetMatchWeaponState(p) {
  if (!p) return;
  p.matchWeaponLv = 1;
  p.matchWeaponExp = 0;
  p._weaponSwingCount = 0;
  p.weaponRightCdUntil = 0;
  p.weaponUltCdUntil = 0;
  p.matchWeaponDoubleReadyUntil = 0;
  p.matchWeaponDoubleUsed = false;
  p._wpnPassive = {};
}

function grantInMatchWeaponExp(p, amount) {
  if (!p || game.phase !== 'combat' || game.gameover) return;
  const gain = Math.max(0, Math.round(Number(amount) || 0));
  if (!gain) return;
  const prevLv = Math.max(1, Math.min(INMATCH_WEAPON_MAX_LV, Number(p.matchWeaponLv) || 1));
  if (prevLv >= INMATCH_WEAPON_MAX_LV) return;
  p.matchWeaponExp = (Number(p.matchWeaponExp) || 0) + gain;
  const newLv = inMatchWeaponLevelFromExp(p.matchWeaponExp);
  const leveledUp = newLv > prevLv;
  p.matchWeaponLv = newLv;
  const payload = {
    type: 'match_weapon_lv',
    id: p.id,
    lv: newLv,
    exp: p.matchWeaponExp,
    nextExp: inMatchWeaponNextExp(newLv),
    leveledUp,
    equippedWeapon: leveledUp ? publicWeaponOf(p) : undefined,
  };
  if (leveledUp) broadcast(payload);
  else send(p.ws, payload);
}

// 🏝️ 初始島安全試揮：只轉播武器展示動畫，不造成傷害、不消耗資源
function handleHubSwing(p, msg) {
  if (game.phase !== 'hub' || !p) return;
  const now = Date.now();
  if (now - (p.lastHubSwing || 0) < 250) return;
  p.lastHubSwing = now;
  const w = publicWeaponOf(p);
  const d = msg && msg.dir;
  const len = d ? Math.hypot(Number(d.x) || 0, Number(d.z) || 0) : 0;
  const flat = len > 1e-4 ? { x: d.x / len, z: d.z / len } : { x: Math.sin(p.yaw || 0), z: Math.cos(p.yaw || 0) };
  broadcast({ type: 'hub_swing_fx', id: p.id, weaponKey: w.weaponKey, appearanceKey: w.appearanceKey, rarity: w.rarity, awakened: w.awakened, x: r2(p.x), y: r2(p.y), z: r2(p.z), dir: { x: r2(flat.x), z: r2(flat.z) } });
}

function publicPlayer(p) {
  return { id: p.id, name: p.name, x: r2(p.x), y: r2(p.y), z: r2(p.z), yaw: r2(p.yaw), weapon: p.weapon, hp: p.hp, kills: p.kills, gold: p.gold,
    gunType: p.equippedGun?.weaponType || 'rifle', gunLevel: p.equippedGun?.level || 1, bladeLevel: p.equippedBlade?.level || 1,
    equippedWeapon: publicWeaponOf(p), weaponShieldActive: (p.weaponShieldUntil || 0) > Date.now() || undefined, damageDealt: Math.round(p.damageDealt || 0), account: !!p.accountKey,
    maxHp: p.maxHp || 100, diamonds: p.diamonds || 0, skin: p.skin || 'default', outfit: p.outfit || 'commander', appearance: normalizeAppearance(p.appearance), moveSpeedMult: r2(p.speedMult || 1), chilled: !!p.chilled,
    personalTowerCap: personalTowerCap(p), color: playerColorOf(p), pinnedMedals: playerPinnedMedals(p), mounted: !!p.mounted, mountId: p.equippedMount || '', trialFlight: game.stage === 'sky_islands' && game.phase === 'combat' && !validEquippedMount(p.equippedMount, normalizeOwnedMounts(p.ownedMounts)) ? Math.ceil(p.trialFlightLeft ?? SKY_TRIAL_FLIGHT_SEC) : undefined };
}
function publicTower(t) {
  const gears = Array.isArray(t.gears) ? t.gears : [];
  return {
    id: t.id, type: t.type, x: t.x, y: t.y, z: t.z,
    ownerId: t.ownerId, ownerName: t.ownerName || '玩家', ownerColor: t.ownerColor || '', onHighland: !!t.onHighland, onPowerTile: onPowerTile(t) || undefined, onOverclockTile: onOverclockTile(t) || undefined,
    yaw: r2(t.yaw), level: t.level || 1,
    branch: t.branch || null,
    branchChoices: Array.isArray(t.branchChoices) && t.branchChoices.length >= 1 ? t.branchChoices : ['a'],
    targetPriority: normalizeTargetPriority(t.targetPriority),
    gears,
    stunned: (t.stunLeft || 0) > 0, frosted: !!t.frosted, overclock: (t.overclockLeft || 0) > 0 || undefined,
    damage: r2(towerDamage(t)), paidCost: t.paidCost, metaLv: Math.max(1, Math.floor(Number(t.metaLv) || 1)),
    aura: auraBuffs.get(t.id) || undefined,
    auraStats: t.type === 'aura' ? auraStatsWithMeta(t) : undefined,
    personalTech: t.personalTech && t.personalTech.active ? t.personalTech : undefined,
    techBonus: t.techBonus || undefined,
    warGod: (t.warGodUntil || 0) > Date.now() || undefined,
    guardTile: t.type === 'barracks' && t.guardTile ? { gx: t.guardTile.gx, gz: t.guardTile.gz, x: t.guardTile.x, z: t.guardTile.z } : undefined,
    rallyPos: t.type === 'barracks' && t.rallyPos ? { x: r2(t.rallyPos.x), z: r2(t.rallyPos.z) } : undefined,
    rallyRange: t.type === 'barracks' ? 8.5 : undefined,
    mineTarget: t.type === 'miner' && t.mineTarget ? { id: t.mineTarget.id, x: r2(t.mineTarget.x), z: r2(t.mineTarget.z) } : undefined,
    mineBoosted: t.type === 'miner' ? !!t.mineBoosted : undefined,
    isAce: !!t.aceCore || undefined,
    aceCoreId: t.aceCore ? t.aceCore.id : undefined,
    aceCoreName: t.aceCore ? t.aceCore.name : undefined,
    aceCoreRarity: t.aceCore ? t.aceCore.rarity : undefined,
    aceCoreLevel: t.aceCore ? t.aceCore.level : undefined,
    aceCoreStars: t.aceCore ? Math.max(1, Math.round(Number(t.aceCore.stars) || 1)) : undefined,
    aceCore: t.aceCore ? {
      id: t.aceCore.id,
      towerType: t.aceCore.towerType,
      name: t.aceCore.name,
      rarity: t.aceCore.rarity || 'rare',
      level: t.aceCore.level || 1,
      stars: Math.max(1, Math.round(Number(t.aceCore.stars) || 1)),
      basePower: t.aceCore.basePower || 1,
      mult: plantCoreEffectivePower(t.aceCore),
      traits: Array.isArray(t.aceCore.traits) ? t.aceCore.traits : [],
      substats: Array.isArray(t.aceCore.traits) ? t.aceCore.traits : [],
      mechanicKey: PLANT_CORE_DEFS[t.aceCore.towerType]?.mechanicKey || '',
    } : undefined,
    cosmetic: t.cosmetic || undefined,
  };
}
function publicSoldier(s) { return { id: s.id, towerId: s.towerId, ownerId: s.ownerId, kind: s.kind || 'barracks', tier: s.tier || null, branch: s.branch || null, golem: !!s.golem || undefined, phantom: !!s.phantom || undefined, ranged: !!s.ranged || undefined, x: r2(s.x), y: r2(s.y), z: r2(s.z), yaw: r2(s.yaw), hp: Math.max(0, Math.ceil(s.hp)), maxHp: s.maxHp, engaged: !!s.engagedMobId, level: s.level || 1, lifeLeft: s.lifeLeft !== undefined ? r2(Math.max(0, s.lifeLeft)) : undefined, maxLife: s.maxLife !== undefined ? r2(s.maxLife) : undefined, hero: s.kind === 'barracks' || undefined, skillCd: s.kind === 'barracks' ? r2(Math.max(0, s.skillCd || 0)) : undefined, shield: (s.shieldUntil || 0) > Date.now() || undefined }; }
function publicDrop(d) { return { id: d.id, x: r2(d.x), y: r2(d.y), z: r2(d.z), item: d.item, targetPlayerId: d.targetPlayerId ?? null, phase: d.phase || 'idle' }; }
// 光環輔助：每次塔資料變動（建造／拆除／升級／換裝）時重算，戰鬥 tick 只讀快取
function recomputeAuras() {
  auraBuffs = computeAuraBuffs(towers);
  // 🗼 光環塔場外等級：微幅提升光環攻速／暴擊加成 + 💠 光環王牌植核「超頻中樞核」
  const aceAuraSynergyIds = new Set();
  for (const au of towers) {
    if (au.type !== 'aura' || !au.aceCore || au.aceCore.towerType !== 'aura') continue;
    const cats = new Set();
    const r = (TOWER_DEFS.aura.range || 5.5) * 1.15;
    for (const tw of towers) {
      if (tw.id === au.id) continue;
      if (Math.hypot(tw.x - au.x, tw.z - au.z) <= r) cats.add(getTowerCategory(tw.type));
    }
    if (cats.size >= 2) aceAuraSynergyIds.add(au.id);
  }
  for (const [tid, b] of auraBuffs) {
    const au = towerById.get(b.mainId);
    const k = au ? towerMetaMultOf(au) : 1;
    let next = k > 1 ? { ...b, rate: +(b.rate * k).toFixed(3), crit: +(b.crit * k).toFixed(3), critDmg: +(b.critDmg * k).toFixed(3) } : { ...b };
    if (au && aceAuraSynergyIds.has(au.id)) {
      const aMult = plantCoreAceMechanicMult(au.aceCore);
      next.rate = +(next.rate + 0.12 * aMult).toFixed(3);
      next.aceDmgBonus = +(0.10 * aMult).toFixed(3);
    }
    auraBuffs.set(tid, next);
  }
  auraVersion++;
}
function towerStatsOf(t) {
  // 舊版防禦塔裝備已全面停用，實戰加成強制歸零（保留存檔欄位不毀損）
  const st = computeTowerCombatStats(t.type, t.level || 1, [], t.techBonus || null, !!t.onHighland, t.branch || null, t.personalTech || null);
  const b = auraBuffs.get(t.id);
  let out = b ? applyAuraToStats(st, b) : st;
  if ((t.warGodUntil || 0) > Date.now()) out = applyWarGodToStats(out);
  const mlv = Math.max(1, Math.floor(Number(t.masteryLv) || 1));
  if (mlv > 1) {
    const mMult = 1 + masteryDamageBonus(mlv);
    out = { ...out, damage: +(out.damage * mMult).toFixed(2) };
  }
  // 🗼 場外等級：每級 +1.5% 傷害／士兵與盟友能力／挖礦產金
  const metaLv = Math.max(1, Math.floor(Number(t.metaLv) || 1));
  if (metaLv > 1) {
    const k = 1 + towerMetaInfo(towerMetaExpForLv(metaLv)).dmgMult;
    out = { ...out, damage: +(out.damage * k).toFixed(2) };
    if (out.soldierHp) out.soldierHp = Math.round(out.soldierHp * k);
    if (out.soldierDmg) out.soldierDmg = +(out.soldierDmg * k).toFixed(2);
    if (out.mineGold) out.mineGold = +(out.mineGold * k).toFixed(2);
  }
  const ownerP = t && t.ownerId ? players.get(t.ownerId) : null;
  if (ownerP && ownerP.runBuffs) {
    const rb = ownerP.runBuffs;
    if (rb.dmgPct > 0 || rb.ratePct > 0 || rb.rangePct > 0 || rb.critChance > 0 || rb.critDmg > 0) {
      out = { ...out };
      if (rb.dmgPct > 0) {
        out.damage = +(out.damage * (1 + rb.dmgPct)).toFixed(2);
        if (out.soldierDmg) out.soldierDmg = +(out.soldierDmg * (1 + rb.dmgPct)).toFixed(2);
      }
      if (rb.ratePct > 0 && out.cooldown > 0) {
        out.cooldown = Math.max(0.08, +(out.cooldown / (1 + rb.ratePct)).toFixed(3));
        out.aps = +(1 / out.cooldown).toFixed(2);
      }
      if (rb.rangePct > 0 && !TOWER_DEFS[t.type]?.globalRange) {
        out.range = +(out.range * (1 + rb.rangePct)).toFixed(2);
      }
      if (rb.critChance > 0) out.critChance = Math.min(0.95, +((out.critChance || 0) + rb.critChance).toFixed(3));
      if (rb.critDmg > 0) out.critDmg = +((out.critDmg || 0) + rb.critDmg).toFixed(3);
    }
  }
  if (b && b.aceDmgBonus > 0) {
    out = { ...out, damage: +(out.damage * (1 + b.aceDmgBonus)).toFixed(2) };
  }
  if (false && t && t.aceCore && t.aceCore.towerType === t.type) {
    const loadout = ownerP ? (ownerP.activeLoadout || ownerP.towerLoadout || []) : [];
    const pcBonus = evaluatePlantCoreBonuses(t.aceCore, loadout);
    const aceMechMult = plantCoreAceMechanicMult(t.aceCore);
    out = { ...out, aceActive: true, aceMechanic: PLANT_CORE_DEFS[t.type]?.mechanicKey || '', aceMechMult };
    if (pcBonus.dmgMult !== 1) {
      out.damage = +(out.damage * pcBonus.dmgMult).toFixed(2);
      if (out.soldierDmg) out.soldierDmg = +(out.soldierDmg * pcBonus.dmgMult).toFixed(2);
    }
    let totalRateMult = pcBonus.rateMult;
    if (t.type === 'mg' && (t.aceHeat || 0) > 0) {
      totalRateMult *= (1 + Math.min(10, t.aceHeat) * 0.045 * aceMechMult);
    }
    if (totalRateMult !== 1 && out.cooldown > 0) {
      out.cooldown = Math.max(0.06, +(out.cooldown / totalRateMult).toFixed(3));
      out.aps = +(1 / out.cooldown).toFixed(2);
    }
    if (pcBonus.rangeMult !== 1 && !TOWER_DEFS[t.type]?.globalRange) {
      out.range = +(out.range * pcBonus.rangeMult).toFixed(2);
    }
    if (pcBonus.critBonus > 0) {
      out.critChance = Math.min(0.95, +((out.critChance || 0) + pcBonus.critBonus).toFixed(3));
    }
    if (t.type === 'barracks' && out.soldierHp) {
      out.soldierHp = Math.round(out.soldierHp * (1 + 0.35 * aceMechMult));
    }
    if (t.type === 'miner' && out.mineGold) {
      out.mineGold = +(out.mineGold * (1 + 0.30 * aceMechMult) * pcBonus.goldMult).toFixed(2);
    }
  }
  // 🗺️ 地形勘探科技加成：聚能增幅格（塔傷害）＆ 天然高地（額外射程與傷害）
  if (t && onPowerTile(t)) {
    const pDmg = (game.terrainBuffs && game.terrainBuffs.powerDmgBonus) || 0;
    if (pDmg > 0) {
      out = { ...out, damage: +(out.damage * (1 + pDmg)).toFixed(2) };
      if (out.soldierDmg) out.soldierDmg = +(out.soldierDmg * (1 + pDmg)).toFixed(2);
    }
  }
  if (t && t.onHighland && game.terrainBuffs) {
    const hlRange = game.terrainBuffs.highlandRangeBonus || HIGHLAND_RANGE_BONUS;
    const hlDmg = game.terrainBuffs.highlandDmgBonus || 0;
    if (hlRange > HIGHLAND_RANGE_BONUS + 1e-6 && !TOWER_DEFS[t.type]?.globalRange) {
      const rScale = (1 + hlRange) / (1 + HIGHLAND_RANGE_BONUS);
      out = { ...out, range: +(out.range * rScale).toFixed(2) };
    }
    if (hlDmg > 0) {
      out = { ...out, damage: +(out.damage * (1 + hlDmg)).toFixed(2) };
      if (out.soldierDmg) out.soldierDmg = +(out.soldierDmg * (1 + hlDmg)).toFixed(2);
    }
  }
  return out;
}
function towerMetaExpForLv(lv) { // 反查該等級的累計 EXP（僅用於取加成）
  const n = Math.max(0, lv - 1); return 120 * n + 25 * n * (n - 1);
}
function towerMetaMultOf() { return 1; }
const techOf = (p) => computeTechBonuses(p && p.techTree);
function preferredLoadoutFor(by) {
  const owner = creditPlayer(by);
  if (owner && Array.isArray(owner.activeLoadout) && owner.activeLoadout.length) return owner.activeLoadout;
  for (const p of players.values()) if (Array.isArray(p.activeLoadout) && p.activeLoadout.length) return p.activeLoadout;
  return null;
}
// 💎 核心加固：依房內線上玩家最高 t_core 等級決定基地水晶最大血量
function refreshCoreMaxHp(heal = false) {
  let bonus = 0;
  for (const p of players.values()) bonus = Math.max(bonus, techOf(p).coreHpBonus || 0);
  const next = MAX_CORE_HP + bonus;
  const prev = game.coreMaxHp || MAX_CORE_HP;
  if (next === prev) return false;
  game.coreMaxHp = next;
  if (next > prev && (heal || game.phase === 'combat')) game.coreHp = Math.min(next, game.coreHp + (next - prev));
  if (game.coreHp > next) game.coreHp = next;
  return true;
}
// 🏆 工匠大師：本場戰鬥發給該玩家 1 把強化鎚（每場每人只發一次）
function grantArtisanHammer(p) {
  if (!techOf(p).artisan || p.artisanRunGranted) return false;
  p.artisanRunGranted = true;
  p.inventory.push(makeLootItem('hammer', 1));
  return true;
}
function towerLockedReason(p, type) {
  if (isTowerUnlocked(type, p && p.clearedStages)) return null;
  const need = TOWER_UNLOCK_STAGE[type];
  return '「' + (TOWER_DEFS[type]?.name || type) + '」尚未解鎖，需先通關' + ({ plains: '平原', tundra: '冰原', hell: '地獄' }[need] || need || '');
}
function towerDamage(t) { return towerStatsOf(t).damage; }
function invPayload(p) { scheduleSave(p); return { type: 'inventory_update', inventory: p.inventory, equippedGun: p.equippedGun, equippedBlade: p.equippedBlade, gold: p.gold, diamonds: p.diamonds || 0, redDiamonds: p.redDiamonds || 0 }; }
// 科技樹加成套用到玩家（大廳升級後也會即時套用）
function playerTowerMasteryLevel(p, towerType) {
  const m = normalizeMastery(p && p.mastery);
  return masteryLevelFromExp(m.towers[towerType] || 0);
}
function playerUnlockedMedals(p) {
  return computeUnlockedMedals(p && p.achievements, p && p.mastery);
}
function playerPinnedMedals(p) {
  return normalizePinnedMedals(p && p.pinnedMedals, playerUnlockedMedals(p));
}
function ensurePlayerProgression(p) {
  p.careerStats = normalizeCareerStats(p.careerStats);
  p.mastery = normalizeMastery(p.mastery);
  p.achievements = normalizeAchievements(p.achievements);
  p.pinnedMedals = normalizePinnedMedals(p.pinnedMedals, computeUnlockedMedals(p.achievements, p.mastery));
  p.playerExp = normalizePlayerExp(p.playerExp);
  p.claimedLevelMilestones = normalizeClaimedMilestones(p.claimedLevelMilestones);
  p.towerMeta = normalizeTowerMeta(p.towerMeta, p.mastery);
  // 舊存檔安全遷移：若偵測到舊版科技樹節點，100% 退還等值素材並清空舊節點
  let migrated = false;
  for (const tk of LOADOUT_TOWERS) {
    const e = p.towerMeta[tk];
    if (e && hasLegacyTowerTechNodes(tk, e.techNodes)) {
      const ref = towerTechRefundMaterials(tk, e.techNodes, e.spentMaterials);
      p.materials = normalizeMaterials(p.materials);
      for (const mk of ['tree_dew', 'refine_dust', 'lord_essence']) {
        if ((ref[mk] || 0) > 0) p.materials[mk] = (p.materials[mk] || 0) + ref[mk];
      }
      e.techNodes = {};
      e.spentMaterials = {};
      migrated = true;
    } else if (e) {
      e.techNodes = sanitizeTowerTechNodes(tk, e.techNodes);
    }
  }
  syncPlayerBranchLoadoutFromTech(p);
  if (migrated && p.accountKey) scheduleSave(p, 400);
}
function syncPlayerBranchLoadoutFromTech(p) {
  if (!p) return;
  p.towerBranchLoadout = p.towerBranchLoadout && typeof p.towerBranchLoadout === 'object' ? p.towerBranchLoadout : {};
  for (const tk of LOADOUT_TOWERS) {
    const e = p.towerMeta && p.towerMeta[tk];
    p.towerBranchLoadout[tk] = getTowerInGameBranchChoices(tk, e ? e.techNodes : null);
  }
}
// ==================== ⭐ 玩家角色等級 / 🗼 防禦塔場外等級 ====================
function playerLevelPayload(p) {
  ensurePlayerProgression(p);
  return { ...playerLevelInfo(p.playerExp), claimedMilestones: p.claimedLevelMilestones };
}
function towerMetaPayloadFromRaw(rawTowerMeta, rawMastery) {
  const tm = normalizeTowerMeta(rawTowerMeta, normalizeMastery(rawMastery));
  const out = {};
  for (const tk of LOADOUT_TOWERS) {
    const e = tm[tk];
    out[tk] = { ...towerMetaInfo(e.exp, towerTechSpentCost(tk, e.techNodes)), techNodes: e.techNodes, spentMaterials: e.spentMaterials || {} };
  }
  return out;
}
function towerMetaPayload(p) {
  ensurePlayerProgression(p);
  const out = {};
  for (const tk of LOADOUT_TOWERS) {
    const e = p.towerMeta[tk];
    out[tk] = { ...towerMetaInfo(e.exp, towerTechSpentCost(tk, e.techNodes)), techNodes: e.techNodes, spentMaterials: e.spentMaterials || {} };
  }
  return out;
}
function getSocketedPlantCoreOf(p, towerType) {
  if (!p || !towerType) return null;
  const cores = normalizePlantCores(p.plantCores);
  const tpc = normalizeTowerPlantCores(p.towerPlantCores, cores, p.equippedPlantCoreId);
  const cid = tpc[towerType] || '';
  return cid ? (cores.find((c) => c.id === cid) || null) : null;
}
// 🌳 專屬科技樹：改為消耗核心素材（生命樹露／精煉微塵／領主精魄）＋ 100% 退還重置
async function handleUpgradeTowerTechNode(p, msg) {
  if (!p) return;
  const run = async () => {
    ensurePlayerProgression(p);
    const tk = String(msg.towerType || '');
    const nodeId = String(msg.nodeId || '');
    const reject = (reason) => send(p.ws, { type: 'tower_tech_rejected', towerType: tk, nodeId, reason, towerMeta: towerMetaPayload(p) });
    if (!LOADOUT_TOWERS.includes(tk)) return reject('未知的防禦塔');
    const e = p.towerMeta[tk];
    e.techNodes = sanitizeTowerTechNodes(tk, e.techNodes);
    e.spentMaterials = e.spentMaterials && typeof e.spentMaterials === 'object' ? e.spentMaterials : {};
    p.materials = normalizeMaterials(p.materials);
    const socketedCore = getSocketedPlantCoreOf(p, tk);
    const smithDiscount = techOf(p).smithDiscount || 0;
    const chk = checkTowerTechMaterialUpgrade(tk, e.techNodes, nodeId, { materials: p.materials, socketedCore, smithDiscount });
    if (!chk.ok) return reject(chk.reason);
    p.materials[chk.cost.key] = Math.max(0, (p.materials[chk.cost.key] || 0) - chk.cost.amount);
    e.spentMaterials[chk.cost.key] = (e.spentMaterials[chk.cost.key] || 0) + chk.cost.amount;
    e.techNodes[nodeId] = chk.nextRank;
    syncPlayerBranchLoadoutFromTech(p);
    withRoom(p.room, () => refreshPersonalTechOnTowers(p, tk));
    if (p.accountKey) {
      await savePlayer(p);
      auditLog('tower_tech_upgrade', { account: p.accountKey, towerType: tk, nodeId, rank: chk.nextRank, cost: chk.cost });
    }
    send(p.ws, metaPayload(p));
    send(p.ws, { type: 'tower_tech_updated', action: 'upgrade', towerType: tk, nodeId, rank: chk.nextRank, nodeName: chk.node.name, cost: chk.cost, materials: p.materials, towerMeta: towerMetaPayload(p) });
  };
  try {
    if (p.accountKey) await withAccountLock(p.accountKey, run);
    else await run();
  } catch (err) {
    console.error('[tower_tech_upgrade] error:', err && err.message || err);
  }
}
async function handleResetTowerTechTree(p, msg) {
  if (!p) return;
  const run = async () => {
    ensurePlayerProgression(p);
    const tk = String(msg.towerType || '');
    if (!LOADOUT_TOWERS.includes(tk)) return send(p.ws, { type: 'tower_tech_rejected', towerType: tk, reason: '未知的防禦塔', towerMeta: towerMetaPayload(p) });
    const e = p.towerMeta[tk];
    const refundMats = towerTechRefundMaterials(tk, e.techNodes, e.spentMaterials);
    p.materials = normalizeMaterials(p.materials);
    for (const mk of ['tree_dew', 'refine_dust', 'lord_essence']) {
      if ((refundMats[mk] || 0) > 0) p.materials[mk] = (p.materials[mk] || 0) + refundMats[mk];
    }
    const refunded = (refundMats.tree_dew || 0) + (refundMats.refine_dust || 0) + (refundMats.lord_essence || 0);
    e.techNodes = {};
    e.spentMaterials = {};
    syncPlayerBranchLoadoutFromTech(p);
    withRoom(p.room, () => refreshPersonalTechOnTowers(p, tk));
    if (p.accountKey) {
      await savePlayer(p);
      auditLog('tower_tech_reset', { account: p.accountKey, towerType: tk, refundMats });
    }
    send(p.ws, metaPayload(p));
    send(p.ws, { type: 'tower_tech_updated', action: 'reset', towerType: tk, refunded, refundMats, materials: p.materials, towerMeta: towerMetaPayload(p) });
  };
  try {
    if (p.accountKey) await withAccountLock(p.accountKey, run);
    else await run();
  } catch (err) {
    console.error('[tower_tech_reset] error:', err && err.message || err);
  }
}
async function handleResetPlayerTechWs(p) {
  if (!p) return;
  const run = async () => {
    p.techTree = cleanTech(p.techTree);
    const refund = globalTechSpentPoints(p.techTree);
    if (!Object.keys(p.techTree).length) return send(p.ws, { type: 'meta_rejected', reason: '目前尚未點任何天賦' });
    p.techTree = {};
    withRoom(p.room, () => {
      applyTech(p, p.techTree);
      if (refreshCoreMaxHp()) broadcast({ type: 'core_max_changed', ...gameInfo() });
      syncPlayerTowerTech(p);
    });
    if (p.accountKey) {
      await db.updateMeta(p.accountKey, (meta) => { meta.techTree = {}; return { ok: true }; });
      await savePlayer(p);
      auditLog('player_tech_reset', { account: p.accountKey, refund });
    }
    send(p.ws, { type: 'tech_reset', refund, techTree: {} });
  };
  try {
    if (p.accountKey) await withAccountLock(p.accountKey, run);
    else await run();
  } catch (err) {
    console.error('[player_tech_reset] error:', err && err.message || err);
  }
}
function personalTechSnapshotOf(p, tk) {
  if (!p) return null;
  ensurePlayerProgression(p);
  const e = p.towerMeta && p.towerMeta[tk];
  const b = computeTowerPersonalTechBonus(tk, e ? e.techNodes : null);
  return b.active ? b : null;
}
// 🌳 科技樹點數變動後，同步更新該玩家場上同類型塔的快照
function refreshPersonalTechOnTowers(p, tk) {
  let ch = false;
  const snap = personalTechSnapshotOf(p, tk);
  const choices = getTowerInGameBranchChoices(tk, p.towerMeta && p.towerMeta[tk] ? p.towerMeta[tk].techNodes : null);
  for (const t of towers) if (t.ownerId === p.id && t.type === tk) { t.personalTech = snap; if (!t.branch) t.branchChoices = [...choices]; ch = true; }
  if (ch) {
    recomputeAuras();
    refreshAllMinerTargets();
    broadcast({ type: 'towers_sync', towers: towers.map(publicTower) });
  }
}
function auraStatsWithMeta(t) {
  const a = computeAuraStats(t.level || 1, t.gears || [], t.techBonus || null, t.branch || null, t.personalTech || null);
  const k = towerMetaMultOf(t);
  return k > 1 ? { ...a, rate: +(a.rate * k).toFixed(3), crit: +(a.crit * k).toFixed(3), critDmg: +(a.critDmg * k).toFixed(3) } : a;
}
function playerTowerMetaLevel(p, tk) {
  if (!p) return 1;
  ensurePlayerProgression(p);
  return p.towerMeta[tk] ? towerMetaLevelFromExp(p.towerMeta[tk].exp) : 1;
}
function claimPlayerMilestones(p, level) {
  const got = [];
  for (let l = 5; l <= level; l += 5) {
    if (p.claimedLevelMilestones.includes(l)) continue;
    p.claimedLevelMilestones.push(l);
    const dia = playerMilestoneReward(l);
    p.diamonds = Math.max(0, Math.round((p.diamonds || 0) + dia));
    got.push({ level: l, diamonds: dia });
  }
  p.claimedLevelMilestones.sort((a, b) => a - b);
  return got;
}
function grantPlayerExp(p, amount, reason = '') {
  if (!p || !(amount > 0)) return;
  ensurePlayerProgression(p);
  const prevLv = playerLevelFromExp(p.playerExp);
  const expMul = game.phase === 'combat' ? (currentDifficultyProfile().expMult || 1) : 1;
  let boostMul = 1;
  if (reason === 'kill' || reason === 'bossKill') boostMul = premiumBoost.rewardMultNow(activeRoom);
  else if (reason === 'wave') boostMul = premiumBoost.waveRewardMult(game, p);
  p.playerExp += Math.max(1, Math.round(Math.round(amount * expMul) * boostMul));
  const nextLv = playerLevelFromExp(p.playerExp);
  if (nextLv > prevLv) {
    applyTech(p, p.techTree);
    const milestones = claimPlayerMilestones(p, nextLv);
    scheduleSave(p, 500);
    if (p.ws) {
      const info = playerLevelInfo(p.playerExp);
      send(p.ws, { type: 'player_levelup', level: nextLv, prevLevel: prevLv, hpGain: (nextLv - prevLv) * 4, dmgGain: +((nextLv - prevLv) * 1.5).toFixed(1), speedGain: +((nextLv - prevLv) * 0.4).toFixed(1), milestones, diamonds: p.diamonds || 0, playerLevel: playerLevelPayload(p), maxHp: p.maxHp, moveSpeedMult: r2(p.speedMult || 1) });
      if (milestones.length) send(p.ws, metaPayload(p));
    }
  } else if (p.ws && (reason === 'wave' || reason === 'clear' || Math.random() < 0.34)) {
    send(p.ws, { type: 'player_exp', playerLevel: playerLevelPayload(p) });
  }
}
function grantTowerMetaExp(p, tk, amount, reason = '') {
  if (!p || !(amount > 0) || !LOADOUT_TOWERS.includes(tk)) return;
  ensurePlayerProgression(p);
  const e = p.towerMeta[tk];
  const prevLv = towerMetaLevelFromExp(e.exp);
  const expMul = game.phase === 'combat' ? (currentDifficultyProfile().expMult || 1) : 1;
  e.exp += Math.max(1, Math.round(amount * expMul));
  const nextLv = towerMetaLevelFromExp(e.exp);
  if (nextLv > prevLv) {
    let ch = false;
    for (const t of towers) if (t.ownerId === p.id && t.type === tk) { t.metaLv = nextLv; ch = true; }
    if (ch) { recomputeAuras(); broadcast({ type: 'towers_sync', towers: towers.map(publicTower) }); }
    scheduleSave(p, 500);
    if (p.ws) {
      const info = towerMetaInfo(e.exp, towerTechSpentCost(tk, e.techNodes));
      send(p.ws, { type: 'tower_meta_levelup', key: tk, name: TOWER_DEFS[tk]?.name || tk, level: nextLv, prevLevel: prevLv, techPointsGained: nextLv - prevLv, availableTechPoints: info.availableTechPoints, bonus: info.dmgMult, towerMeta: towerMetaPayload(p) });
    }
  } else if (p.ws && reason === 'wave') {
    send(p.ws, { type: 'tower_meta_exp', towerMeta: towerMetaPayload(p) });
  }
}
function checkAndAwardAchievements(p, opts = {}) {
  if (!p) return null;
  ensurePlayerProgression(p);
  const ev = evaluateAchievements({
    careerStats: p.careerStats,
    mastery: p.mastery,
    achievements: p.achievements,
    bestWave: Math.max(p.bestWave || 0, game.endlessWave || 0),
    bestKills: Math.max(p.bestKills || 0, p.kills || 0),
    clearedStages: p.clearedStages,
    ownedSkins: p.ownedSkins,
    towerGearBag: p.towerGearBag,
  });
  p.careerStats = ev.careerStats;
  p.achievements = ev.achievements;
  if (ev.diamondGain > 0) p.diamonds = Math.max(0, Math.round((p.diamonds || 0) + ev.diamondGain));
  if (ev.newlyUnlocked.length || ev.newMedals.length) {
    scheduleSave(p, 400);
    if (!opts.silent && p.ws) {
      send(p.ws, {
        type: 'achievement_unlocked',
        items: ev.newlyUnlocked,
        newMedals: ev.newMedals,
        diamondGain: ev.diamondGain,
        diamonds: p.diamonds || 0,
        achievements: p.achievements,
        unlockedMedals: ev.unlockedMedals,
        careerStats: p.careerStats,
      });
      send(p.ws, metaPayload(p));
    }
  }
  return ev;
}
function grantMasteryExp(p, kind, key, amount) {
  if (!p || !(amount > 0) || kind !== 'tower') return null;
  ensurePlayerProgression(p);
  const bucket = p.mastery.towers;
  if (bucket[key] === undefined) return null;
  const prevExp = bucket[key] || 0;
  const prevLv = masteryLevelFromExp(prevExp);
  bucket[key] = prevExp + Math.round(amount);
  const nextLv = masteryLevelFromExp(bucket[key]);
  if (nextLv > prevLv) {
    let ch = false;
    for (const t of towers) {
      if (t.ownerId === p.id && t.type === key) { t.masteryLv = nextLv; ch = true; }
    }
    if (ch) broadcast({ type: 'towers_sync', towers: towers.map(publicTower) });
    const label = TOWER_DEFS[key]?.name || key;
    const frameTier = masteryFrameTier(nextLv);
    const unlockedMedal = nextLv >= 20 && prevLv < 20 ? 'medal_mastery_20' : nextLv >= 10 && prevLv < 10 ? 'medal_mastery_10' : nextLv >= 5 && prevLv < 5 ? 'medal_mastery_5' : null;
    if (p.ws) {
      send(p.ws, {
        type: 'mastery_levelup',
        kind, key, name: label, level: nextLv, prevLevel: prevLv,
        frameTier, dmgBonus: masteryDamageBonus(nextLv), unlockedMedal,
        mastery: p.mastery, unlockedMedals: playerUnlockedMedals(p),
      });
    }
    checkAndAwardAchievements(p);
    scheduleSave(p, 500);
    return { leveledUp: true, prevLv, nextLv };
  }
  return { leveledUp: false, prevLv, nextLv };
}
function applyTech(p, tree) {
  p.techTree = tree && typeof tree === 'object' ? tree : {};
  const b = techBonuses(p.techTree);
  const oldMax = p.maxHp || 100;
  const plv = playerLevelInfo(normalizePlayerExp(p.playerExp));
  p.maxHp = b.maxHp + plv.hpBonus; p.dmgMult = +(b.dmgMult * (1 + plv.dmgMult)).toFixed(4); p.speedMult = +(b.speedMult * (1 + plv.speedBonus)).toFixed(4); p.startGold = b.startGold; p.luckMult = b.luckMult;
  if (p.maxHp > oldMax && p.hp > 0) p.hp += p.maxHp - oldMax;
  if (p.hp > p.maxHp) p.hp = p.maxHp;
}
function grantBossCoreDrops() {
  const coreKey = pickStageMagicCore(game.stage || 'plains');
  const coreDef = MAGIC_CORES[coreKey];
  const eDm = endlessDropMultNow() * routeDropMult();
  const eCb = endlessRunActive() ? (endlessRunDiff().marketCoinBonus || 0) : 0;
  for (const op of onlinePlayers()) {
    op.marketCoins = Math.max(0, Math.round(op.marketCoins || 0)) + Math.round(5 * eDm) + eCb;
    op.materials = normalizeMaterials(op.materials);
    op.magicCores = normalizeMagicCores(op.magicCores);
    const bDm = premiumBoost.dropMultNow(activeRoom);
    const lordAdd = premiumBoost.scaleBoostDrop(scaleDropAmount(1, eDm), bDm);
    op.materials.lord_essence = (op.materials.lord_essence || 0) + lordAdd;
    const appBonus = techOf(op).appraiseChance || 0;
    const gotCore = Math.random() < Math.min(0.98, (0.70 + appBonus) * eDm);
    if (gotCore) op.magicCores[coreKey] = (op.magicCores[coreKey] || 0) + premiumBoost.scaleBoostDrop(1, bDm);
    const gotLock = Math.random() < Math.min(0.85, 0.22 * routeDropMult());
    if (gotLock) op.materials.lock_seal = (op.materials.lock_seal || 0) + 1;
    scheduleSave(op, 400);
    send(op.ws, metaPayload(op));
    const dropParts = ['+5 💰', '+1 👑領主精魄'];
    if (gotCore && coreDef) dropParts.push(`+1 ${coreDef.icon}${coreDef.name}`);
    if (gotLock) dropParts.push('+1 🔒鎖定印記');
    send(op.ws, { type: 'chat', system: true, text: `💎 Boss 擊殺獎勵：${dropParts.join('、')}` });
  }
}
function getEquippedPlantCoreOf(p) {
  if (!p) return null;
  const cores = normalizePlantCores(p.plantCores);
  const eqId = normalizeEquippedPlantCoreId(p.equippedPlantCoreId, cores);
  return eqId ? (cores.find((c) => c.id === eqId) || null) : null;
}
function getTowerCosmeticOf(p, towerType) {
  if (!p) return '';
  const bc = normalizeBossCosmetics(p.bossCosmetics);
  return (bc.equipped && bc.equipped[towerType]) || '';
}
function playerColorOf(p) { return resolvePlayerColor(p && p.playerColor, (p && (p.accountKey || p.name)) || ''); }
function metaPayload(p) {
  ensurePlayerProgression(p);
  const bag = normalizeTowerGearBag(p.towerGearBag);
  const eq = normalizeTowerGearEquipped(p.towerGearEquipped, bag);
  const unlockedMedals = playerUnlockedMedals(p);
  return {
    type: 'meta_update', diamonds: p.diamonds || 0, redDiamonds: p.redDiamonds || 0, marketCoins: Math.max(0, Math.round(p.marketCoins || 0)), pendingMarketEarnings: p.accountKey ? market.getPendingEarningsSummary(p.accountKey).amount : 0, techTree: p.techTree || {},
    skin: p.skin || 'default', ownedSkins: p.ownedSkins || ['default'], appearance: normalizeAppearance(p.appearance),
    towerLoadout: normalizeLoadout(p.towerLoadout, p.clearedStages), activeLoadout: normalizeLoadout(p.activeLoadout, p.clearedStages),
    towerGearBag: bag, towerGearEquipped: eq,
    towerBranchStats: normalizeTowerBranchStats(p.towerBranchStats),
    towerBranchUnlocked: effectiveTowerBranchUnlocked(p.towerBranchUnlocked, p.towerBranchStats), // 🧪 下發顯示用（測試全解鎖時為全部 A/B/C/D）
    towerBranchLoadout: (() => { syncPlayerBranchLoadoutFromTech(p); return p.towerBranchLoadout; })(),
    testUnlockAll: TEST_UNLOCK_ALL_TOWERS_AND_BRANCHES,
    maxHp: p.maxHp || 100, hp: p.hp, moveSpeedMult: r2(p.speedMult || 1), startGold: p.startGold || START_GOLD,
    clearedStages: normalizeClearedStages(p.clearedStages), supplyBuffs: normalizeSupplyBuffs(p.supplyBuffs),
    playerColor: playerColorOf(p), ownedMounts: normalizeOwnedMounts(p.ownedMounts), equippedMount: validEquippedMount(p.equippedMount, normalizeOwnedMounts(p.ownedMounts)),
    mailbox: Array.isArray(p.mailbox) ? p.mailbox : [],
    careerStats: p.careerStats, achievements: p.achievements, mastery: p.mastery,
    playerLevel: playerLevelPayload(p), towerMeta: towerMetaPayload(p),
    unlockedMedals, pinnedMedals: normalizePinnedMedals(p.pinnedMedals, unlockedMedals),
    materials: normalizeMaterials(p.materials),
    magicCores: normalizeMagicCores(p.magicCores),
    corePity: normalizeCorePity(p.corePity),
    plantCores: normalizePlantCores(p.plantCores),
    equippedPlantCoreId: normalizeEquippedPlantCoreId(p.equippedPlantCoreId, normalizePlantCores(p.plantCores)),
    towerPlantCores: normalizeTowerPlantCores(p.towerPlantCores, normalizePlantCores(p.plantCores), p.equippedPlantCoreId),
    bossCosmetics: normalizeBossCosmetics(p.bossCosmetics),
  };
}
function damageBoard() {
  const list = [...players.values()].map((p) => ({ id: p.id, name: p.name, damage: Math.round(p.damageDealt || 0), kills: p.kills, pinnedMedals: playerPinnedMedals(p) }));
  list.sort((a, b) => b.damage - a.damage || b.kills - a.kills);
  return { damageBoard: list, totalDamage: list.reduce((a, b) => a + b.damage, 0) };
}
function gameInfo() {
  return {
    ...mazeStonesInfo(),
    playerTiles: [...game.playerTiles], monsterTiles: [...game.monsterTiles], freePathTiles: [...game.freePathTiles], freePathOrder: [...game.freePathOrder], highlandTiles: [...game.highlandTiles], canyonWalls: [...game.canyonWalls],
    unlockedIslands: game.unlockedIslands, awaitingIslandLink: game.awaitingIslandLink,
    allIslandsConnected: allIslandsConnected(), islands: publicIslands(), islandLayout: monsterIslandLayout(), activeIslandLayout: game.activeIslandLayout || null, paths: game.islandPaths, previewPaths: computePreviewPaths(),
    crystalState: game.crystalState, difficulty: game.difficulty, gameover: game.gameover, ...spawnerKindsInfo(),
    remainingMobs: queuedCount() + mobs.length, totalMobs: game.totalMobs, spawningWaves: spawningWaves(), gameSpeed: game.gameSpeed, ...damageBoard(),
    coreHp: game.coreHp, maxCoreHp: game.coreMaxHp || MAX_CORE_HP, floorQuota: game.floorQuota, floorQuotaMax: FLOOR_MAX_QUOTA, maxTowers: effectiveMaxTowers(), towers: towers.map(publicTower), soldiers: soldiers.map(publicSoldier),
    path: game.currentPath, lootDrops: lootDrops.map(publicDrop), coins: coinSystem.snapshot(),
    endlessWave: game.endlessWave, nextWaveIn: nextWaveIn(), nextWaveBlockedByIsland: targetIslandsForWave(game.endlessWave) > game.unlockedIslands,
    ...endlessInfo(),
    comboStats: game.comboStats || {},
    ...seedStartInfo(), nextWavePaused: nextWavePaused(),
    ...earlyWaveInfo(), ...coopInfo(),
    ...phaseInfo(), ...mapInfo(), ...spawnerWarningInfo(),
    routeDropMult: routeDropMult(), routeCount: isRacialMissionRun() ? missionRouteCount() : undefined,
  };
}

// 每 50ms 的 state 廣播只帶輕量純量欄位；playerTiles/monsterTiles/towers/lootDrops/path 改由事件訊息（tile_placed、tower_placed…）與完整 gameInfo 同步
let _lastDmgSig = '', _lastComboSig = '', _hadTowerFx = false, _hadSoldiers = false;
function lightGameInfo() {
  const out = {
    unlockedIslands: game.unlockedIslands, awaitingIslandLink: game.awaitingIslandLink,
    allIslandsConnected: allIslandsConnected(), islands: lightIslands(),
    crystalState: game.crystalState, difficulty: game.difficulty, gameover: game.gameover, ...spawnerKindsInfo(),
    remainingMobs: queuedCount() + mobs.length, totalMobs: game.totalMobs, gameSpeed: game.gameSpeed,
    coreHp: game.coreHp, maxCoreHp: game.coreMaxHp || MAX_CORE_HP,
    floorQuota: game.floorQuota, floorQuotaMax: FLOOR_MAX_QUOTA, maxTowers: effectiveMaxTowers(),
    endlessWave: game.endlessWave, nextWaveIn: nextWaveIn(), ...endlessInfo(), ...earlyWaveInfo(), ...coopInfo(),
    phase: game.phase, stage: game.stage, biome: game.biome, landmarkSeed: game.landmarkSeed,
    ...seedStartInfo(), nextWavePaused: nextWavePaused(), ...spawnerWarningInfo(),
  };
  if (game.phase === 'launching') { out.launchLeft = launchLeftSec(); out.launchStage = game.launchStage; }
  if (game.phase === 'victory' || game.phase === 'gameover') out.resultLeft = resultLeftSec();
  const sw = spawningWaves();
  if (sw.length) out.spawningWaves = sw;
  const db = damageBoard();
  const dSig = db.totalDamage + '|' + db.damageBoard.map((r) => r.id + ':' + r.damage + ':' + r.kills).join(',');
  if (dSig !== _lastDmgSig) { _lastDmgSig = dSig; out.damageBoard = db.damageBoard; out.totalDamage = db.totalDamage; }
  const csObj = game.comboStats || {};
  const cSig = Object.keys(csObj).sort().map((k) => k + ':' + csObj[k].count + ':' + csObj[k].totalDmg).join(',');
  if (cSig !== _lastComboSig) { _lastComboSig = cSig; out.comboStats = csObj; }
  const tfx = [];
  for (const t of towers) if (t.stunLeft > 0 || t.frosted) tfx.push([t.id, t.stunLeft > 0 ? 1 : 0, t.frosted ? 1 : 0]);
  if (tfx.length || _hadTowerFx) { out.towerFx = tfx; _hadTowerFx = tfx.length > 0; }
  { const aim = []; for (const t of towers) if (turretAimCfg(t)) aim.push([t.id, r2(t.yaw || 0), r2(t.pitch || 0)]); if (aim.length || _hadTowerAim) { out.towerAim = aim; _hadTowerAim = aim.length > 0; } }
  if (soldiers.length || _hadSoldiers) { out.soldiers = soldiers.map(publicSoldier); _hadSoldiers = soldiers.length > 0; }
  const jets = [];
  for (const t of towers) if (t.type === 'mg' && t.branch === 'c' && t.jet) jets.push({ tid: t.id, x: r2(t.jet.x), y: r2(t.jet.y), z: r2(t.jet.z), yaw: r2(t.jet.yaw || 0) });
  if (jets.length || game._hadJets) { out.jets = jets; game._hadJets = jets.length > 0; }
  if (dropPods.length || game._hadPods) { out.dropPods = dropPods.map((d) => ({ id: d.id, x: r2(d.x), y: r2(d.y), z: r2(d.z), left: +d.left.toFixed(1) })); game._hadPods = dropPods.length > 0; }
  if (weaponSummons.length || game._hadWSum) { out.weaponSummons = weaponSummons.map((s) => ({ id: s.id, x: r2(s.x), y: r2(s.y), z: r2(s.z), yaw: r2(s.yaw || 0), big: !!s.big, rarity: s.rarity || 'rare', awakened: !!s.awakened })); game._hadWSum = weaponSummons.length > 0; }
  if (weaponBoomerangs.length || game._hadWBoom) { out.weaponBoomerangs = weaponBoomerangs.map((b) => ({ id: b.id, x: r2(b.x), y: r2(b.y), z: r2(b.z), rarity: b.rarity || 'rare', awakened: !!b.awakened, spin: +(b.age * 18).toFixed(2) })); game._hadWBoom = weaponBoomerangs.length > 0; }
  if (weaponFireZones.length || game._hadWFire) { out.weaponFireZones = weaponFireZones.map((f) => ({ id: f.id, x: r2(f.x), z: r2(f.z), r: r2(f.r), left: +f.left.toFixed(1), rarity: f.rarity || 'rare', ...(f.cannonLava ? { cannonLava: true } : {}) })); game._hadWFire = weaponFireZones.length > 0; }
  return out;
}
function nextWavePaused() { return game.nextWaveIn > 0 && game.autoNextWave === false; }
function nextWaveIn() { return game.nextWaveIn > 0 ? Math.max(0, Math.ceil(game.nextWaveIn)) : 0; }

function send(ws, obj) { if (ws.readyState === 1) ws.send(JSON.stringify(obj)); }
function broadcast(obj) { const s = JSON.stringify(obj); for (const p of players.values()) if (p.ws.readyState === 1) p.ws.send(s); }
function broadcastExcept(id, obj) { const s = JSON.stringify(obj); for (const p of players.values()) if (p.id !== id && p.ws.readyState === 1) p.ws.send(s); }

// ---------- 每 tick 戰鬥視覺事件批次合併（根治中後期 AoE WS 封包風暴）----------
const MAX_TICK_HITS = 24, MAX_TICK_SHOTS = 24, MAX_TICK_GEAR_FX = 16, MAX_TICK_SOLDIER_HITS = 12;
let inTick = false;
let tickHits = new Map();
let tickShots = [], tickDeaths = [], tickGearFx = [], tickSoldierHits = [];
const tickStats = { count: 0, sumMs: 0, maxMs: 0 };

const DOT_HIT_FX = new Set(['weapon_bomb_fire', 'burn', 'bleed', 'acid', 'poison']);

function emitHit(h) {
  if (!inTick) { broadcast({ type: 'hit', ...h }); return; }
  const prev = tickHits.get(h.mobId);
  if (prev) {
    // 同 tick 合併直接命中與持續傷害時，保留直接命中的停頓。
    if (prev.dot && !h.dot) prev.dot = false;
    else if (prev.dot === undefined && h.dot) prev.dot = false;
    prev.dmg += h.dmg;
    if (h.crit) prev.crit = true;
    prev.hp = h.hp;
    if (h.shield !== undefined) prev.shield = h.shield;
    if (h.fx && !prev.fx) prev.fx = h.fx;
    if (h.wk && (!prev.wk || (h.wt || 0) > (prev.wt || 0))) { prev.wk = h.wk; prev.wt = h.wt || 0; if (h.sx !== undefined) { prev.sx = h.sx; prev.sz = h.sz; } }
    if (h.source) { prev.source = h.source; prev.castId = h.castId; }
    prev.x = h.x; prev.y = h.y; prev.z = h.z;
  } else {
    tickHits.set(h.mobId, h);
  }
}
function emitTowerShot(s) {
  if (!inTick) { broadcast({ type: 'tower_shot', ...s }); return; }
  if (tickShots.length < MAX_TICK_SHOTS) tickShots.push(s);
}
function emitMobDied(d) {
  if (!inTick) { broadcast({ type: 'mob_died', ...d }); return; }
  tickDeaths.push(d);
}
function emitGearFx(g) {
  if (!inTick) { broadcast({ type: 'gear_fx', ...g }); return; }
  if (tickGearFx.length < MAX_TICK_GEAR_FX) tickGearFx.push(g);
}
function emitSoldierHit(sh) {
  if (!inTick) { broadcast({ type: 'soldier_hit', ...sh }); return; }
  if (tickSoldierHits.length < MAX_TICK_SOLDIER_HITS) tickSoldierHits.push(sh);
}
function flushTickFx() {
  if (!tickHits.size && !tickShots.length && !tickDeaths.length && !tickGearFx.length && !tickSoldierHits.length) return;
  const pkt = { type: 'tick_fx' };
  if (tickHits.size) {
    let arr = [...tickHits.values()];
    if (arr.length > MAX_TICK_HITS) {
      arr.sort((a, b) => ((b.crit ? 1 : 0) - (a.crit ? 1 : 0)) || (b.dmg - a.dmg));
      arr = arr.slice(0, MAX_TICK_HITS);
    }
    pkt.hits = arr;
    tickHits.clear();
  }
  if (tickShots.length) { pkt.shots = tickShots; tickShots = []; }
  if (tickDeaths.length) { pkt.deaths = tickDeaths; tickDeaths = []; }
  if (tickGearFx.length) { pkt.gearFx = tickGearFx; tickGearFx = []; }
  if (tickSoldierHits.length) { pkt.soldierHits = tickSoldierHits; tickSoldierHits = []; }
  broadcast(pkt);
}


// ---------- 路徑（支援最多 4 方向怪物島多路徑）----------
function buildPoly(pth) {
  if (!pth || pth.length < 2) return null;
  const segs = []; let acc = 0;
  for (let i = 0; i < pth.length - 1; i++) {
    const a = pth[i], b = pth[i + 1];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    segs.push({ a, b, len, acc }); acc += len;
  }
  return { segs, total: acc };
}
function setAllPaths(pathsMap) {
  game.islandPaths = pathsMap || {};
  game.islandPolys = {};
  game.fallbackPolys = {};
  for (const isl of activeIslands()) {
    const pth = game.islandPaths[isl.id] || null;
    game.islandPolys[isl.id] = buildPoly(pth);
    // 20261229k 保險：路線被完全堵死（舊狀態或其他來源）時，怪物改沿「無視路障／擋路塔」的路線前進並穿過擋路物，不會永遠停在出生點
    if (!game.islandPolys[isl.id]) {
      let fb = findPathFrom(isl.tile, game.playerTiles, game.monsterTiles, null);
      if (!fb || fb.length < 2) fb = [isl.pos, { x: CORE_POS.x, z: CORE_POS.z }];
      game.fallbackPolys[isl.id] = buildPoly(fb);
    }
  }
  game.currentPath = game.islandPaths[0] || null;
  game.poly = game.islandPolys[0] || null;
  refreshAllBarracksGuards();
}
function setPath(pth) {
  const map = computeIslandPaths(game.playerTiles, blockingTowerTileSet());
  if (pth !== undefined) map[0] = pth;
  setAllPaths(map);
}
function pointAtProgress(p, islandId = 0) {
  const P = game.islandPolys[islandId] || (game.fallbackPolys && game.fallbackPolys[islandId]) || game.poly;
  const isl = MONSTER_ISLANDS[islandId] || MONSTER_ISLANDS[0];
  if (!P) return { x: isl.pos.x, z: isl.pos.z, dx: -1, dz: 0 };
  p = Math.max(0, Math.min(P.total, p));
  for (const s of P.segs) {
    if (p <= s.acc + s.len) {
      const t = s.len ? (p - s.acc) / s.len : 0;
      return { x: s.a.x + (s.b.x - s.a.x) * t, z: s.a.z + (s.b.z - s.a.z) * t, dx: (s.b.x - s.a.x) / (s.len || 1), dz: (s.b.z - s.a.z) / (s.len || 1) };
    }
  }
  return { x: CORE_POS.x, z: CORE_POS.z, dx: -1, dz: 0 };
}
function remapMobsToPath() {
  for (const m of mobs) {
    if (m.flying) continue; // 飛行怪沿空中航線，不受地面路線改變影響
    const id = m.islandId || 0;
    const P = game.islandPolys[id] || (game.fallbackPolys && game.fallbackPolys[id]) || game.poly;
    if (!P) continue;
    let best = Infinity, bp = 0;
    for (let p = 0; p <= P.total; p += 0.25) {
      const q = pointAtProgress(p, id);
      const d = Math.hypot(q.x - m.x, q.z - m.z);
      if (d < best) { best = d; bp = p; }
    }
    m.progress = bp;
  }
}
function recomputePath() {
  const prevSig = JSON.stringify(game.islandPaths);
  const nextPaths = computeIslandPaths(game.playerTiles, blockingTowerTileSet());
  setAllPaths(nextPaths);
  const nextSig = JSON.stringify(game.islandPaths);
  // 挑戰中若路線改變（新增捷徑），把怪物映射到各自路線最近點
  if (game.crystalState === 'active' && nextSig !== prevSig) {
    remapMobsToPath();
  }
  if (game.currentPath || Object.values(game.islandPaths).some(Boolean)) {
    broadcast({ type: 'path_updated', path: game.currentPath, paths: game.islandPaths, previewPaths: computePreviewPaths(), islands: publicIslands(), allIslandsConnected: allIslandsConnected(), awaitingIslandLink: game.awaitingIslandLink });
  }
}
function placeMob(m, facingDir = 1) {
  if (m.debugStill) { m.x = m.debugX; m.z = m.debugZ; return; }
  const pt = pointAtProgress(m.progress, m.islandId || 0);
  m.x = pt.x + -pt.dz * m.lane;
  m.z = pt.z + pt.dx * m.lane;
  m.yaw = facingDir < 0 ? Math.atan2(-pt.dx, -pt.dz) : Math.atan2(pt.dx, pt.dz);
  m.y = FLOOR_Y;
}

// ---------- 怪物水晶挑戰 ----------
const MOB_TYPES = {
  slime: { hp: 30, speed: 2.2, gold: 6, coreDmg: 1 },
  golden_slime: { hp: 85, speed: 4.5, gold: 130, coreDmg: 0, isGoldenRunner: true },
  goblin: { hp: 22, speed: 3.8, gold: 7, coreDmg: 1 },
  golem: { hp: 110, speed: 1.3, gold: 18, coreDmg: 3 },
  wyvern: { hp: 105, speed: 2.35, gold: 26, coreDmg: 2, flying: true },
  // 地區專屬怪物（平原 / 冰原 / 地獄 / 浮空・無盡；數值經平衡校正以維持各波總難度平滑）
  thorn_boar: { hp: 42, speed: 2.6, gold: 12, coreDmg: 2, armor: 0.12 },
  wind_sprite: { hp: 22, speed: 4.1, gold: 11, coreDmg: 1 },
  frost_wolf: { hp: 34, speed: 3.3, gold: 13, coreDmg: 1, slowResist: 0.4 },
  ice_titan: { hp: 82, speed: 1.35, gold: 22, coreDmg: 3, shieldPct: 0.3, slowResist: 0.3 },
  magma_imp: { hp: 28, speed: 3.6, gold: 12, coreDmg: 1, burnImmune: true },
  obsidian_knight: { hp: 90, speed: 1.4, gold: 26, coreDmg: 3, armor: 0.2, burnImmune: true },
  void_wisp: { hp: 44, speed: 2.8, gold: 18, coreDmg: 2, flying: true, shieldPct: 0.25 },
};
// ☁️🔥 天空怪物塔／熔岩煉獄塔的 20 種新怪物（含熔岩史萊姆分裂出的小型熔岩渣）
for (const [nk, nt] of Object.entries(NEW_MOB_TYPES)) {
  if (nt.boss) continue;
  MOB_TYPES[nk] = { hp: nt.hp, speed: nt.speed, gold: nt.gold, coreDmg: nt.coreDmg, armor: nt.armor || 0, shieldPct: nt.shieldPct || 0, burnImmune: !!nt.burnImmune, faction: nt.faction, curseImmune: !!nt.curseImmune, slowImmune: !!nt.slowImmune };
}

// 五大種族 25 隻純方塊怪物註冊（正式上場主力）
for (const [rk, rt] of Object.entries(RACIAL_MOBS)) {
  MOB_TYPES[rk] = { ...rt };
}

// ---------- ☁️🔥 怪物塔類型（每局開局隨機抽出） ----------
game.spawnerKinds = ['void', 'void', 'void', 'void'];
let forcedSpawnerKinds = null; // 除錯用：強制指定
const spawnerKindOf = (islandId) => (game.spawnerKinds && game.spawnerKinds[islandId || 0]) || 'void';
function rollSpawnerKinds(st) {
  const kinds = ['void', 'void', 'void', 'void'];
  if (forcedSpawnerKinds) {
    for (let i = 0; i < 4; i++) kinds[i] = forcedSpawnerKinds[i] || forcedSpawnerKinds[0] || 'void';
    game.spawnerKinds = kinds;
    return;
  }
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  kinds[0] = pick(SPAWNER_TYPE_IDS);
  // 高難度／多塔關卡：第 2 座怪物島（地獄第 10 波、無盡 30 波後…）抽不同主題，形成雙塔混戰
  const multi = !st || st.id === 'endless' || st.id === 'hell' || (st.waves || 0) >= 14 || (st.twoSidesAtWave || 0) > 0;
  if (multi) {
    let pool = SPAWNER_TYPE_IDS.filter((k) => k !== kinds[0]);
    if (kinds[0] === 'void') pool = ['sky', 'magma']; // 混戰時至少出現一座新主題塔
    kinds[1] = Math.random() < 0.8 ? pick(pool) : kinds[0];
  } else kinds[1] = pick(SPAWNER_TYPE_IDS);
  kinds[2] = pick(SPAWNER_TYPE_IDS);
  kinds[3] = pick(SPAWNER_TYPE_IDS.filter((k) => k !== kinds[2]));
  game.spawnerKinds = kinds;
}
function spawnerKindsInfo() {
  const n = Math.max(1, game.unlockedIslands || 1);
  const list = [];
  for (let i = 0; i < n; i++) list.push(spawnerKindOf(i));
  return { spawnerKinds: [...(game.spawnerKinds || ['void', 'void', 'void', 'void'])], activeSpawnerKinds: list };
}
function lineageForIsland(islandId, kind, wave) {
  if (isRacialMobKind(kind)) return kind;
  const sk = spawnerKindOf(islandId);
  if (sk !== 'sky' && sk !== 'magma') return kind;
  if (NEW_MOB_TYPES[kind]) return kind; // 已是新怪（分裂、召喚）
  return pickLineageKind(sk, wave);
}
function buildQueue(diff) {
  const list = [];
  for (let i = 0; i < diff.mobs; i++) {
    const t = diff.types;
    let kind = t[0];
    if (t.length === 2) kind = i % 3 === 2 ? t[1] : t[0];
    if (t.length === 3) kind = i % 6 === 5 ? 'golem' : i % 3 === 2 ? 'goblin' : 'slime';
    list.push(kind);
  }
  return capWaveList(list);
}
// 無盡模式怪物血量等比成長（前 5 波平滑可打，中後期明顯拉開難度，並避免溢位）
function endlessHpScale(w) {
  const n = Math.max(0, Math.min((w || 1) - 1, 150));
  return (1.45 + n * 0.22) * Math.pow(1.08, n);
}
function pickSpawnIslandId(opts) {
  const wave = (opts && opts.wave) || game.endlessWave || 1;
  const ids = awakeSpawnIslandIds(wave);
  if (opts && typeof opts.islandId === 'number' && ids.includes(opts.islandId)) return opts.islandId;
  if (!ids.length) return 0;
  const chosen = ids[game.spawnIslandCursor % ids.length];
  game.spawnIslandCursor = (game.spawnIslandCursor + 1) % 1000000;
  return chosen;
}
function initNewMobState(m) {
  m.skillCd = 2 + Math.random() * 2;
  m.hasteLeft = 0; m.dashLeft = 0; m.dashCd = 2 + Math.random() * 2; m.dodgeCd = 0; m.rageActive = false;
  m.shieldRegenCd = 0; m.bossPhase = 0;
  if (m.kind === 'magma_hound') m.dashCd = 1.5 + Math.random() * 2;
}
function newMobSpeedMult(m) {
  let mult = 1;
  if (m.hasteLeft > 0) mult *= 1.35;
  if (m.dashLeft > 0) mult *= m.kind === 'magma_hound' ? 1.8 : 1.6;
  if (m.rageActive && m.kind === 'magma_juggernaut') mult *= 1.7;
  if (m.kind === 'magma_boss_overlord') mult *= m.bossPhase >= 2 ? 1.5 : m.bossPhase >= 1 ? 1.25 : 1;
  if (m.kind === 'sky_valkyrie') {
    const poly = game.islandPolys[m.islandId || 0] || (game.fallbackPolys && game.fallbackPolys[m.islandId || 0]) || game.poly;
    if (poly && poly.total > 0 && m.progress >= poly.total * 0.65) mult *= 1.3;
  }
  return mult;
}
function spawnChildMob(kind, parent, laneOffset) {
  const before = new Set(mobs.map((q) => q.id));
  spawnMob(kind, parent.wave || 1, { noLineage: true, islandId: parent.islandId || 0, progress: Math.max(0, (parent.progress || 0) - 0.4), laneOffset });
  return mobs.find((q) => !before.has(q.id)) || null;
}
function splitMagmaSlime(m) {
  broadcast({ type: 'spawner_fx', fx: 'split', mobId: m.id, x: r2(m.x), y: r2(m.y + 0.5), z: r2(m.z) });
  for (const lo of [-0.55, 0.55]) {
    const c = spawnChildMob('magma_bit', m, lo);
    if (c) c.fromSplit = true;
  }
}
function tickNewMobs(sdt) {
  const list = mobs.filter((m) => m.faction && !m._dead);
  if (!list.length) return;
  for (const m of list) {
    if (m.hasteLeft > 0) m.hasteLeft = Math.max(0, m.hasteLeft - sdt);
    if (m.dashLeft > 0) m.dashLeft = Math.max(0, m.dashLeft - sdt);
    if (m.dodgeCd > 0) m.dodgeCd = Math.max(0, m.dodgeCd - endlessCdStep(m, sdt));
    m.skillCd = (m.skillCd || 0) - endlessCdStep(m, sdt);
    // 🛡️ 20261228a 所有護盾一律不自動恢復：風盾天衛的風盾打破後不再重新凝聚
    const silenced = (m.silenceLeft || 0) > 0; // 🔇 沉默：怪物技能失效（衝刺、加速、治療、召喚、閃避、分裂）
    if (m.kind === 'magma_juggernaut') m.rageActive = !silenced && m.hp < m.maxHp * 0.5;
    if (m.kind === 'magma_hound' && !silenced) {
      m.dashCd -= endlessCdStep(m, sdt);
      if (m.dashCd <= 0) { m.dashCd = 4; m.dashLeft = 1.2; broadcast({ type: 'spawner_fx', fx: 'hound_dash', mobId: m.id, x: r2(m.x), y: r2(m.y + 0.5), z: r2(m.z) }); }
    }
    if (!silenced && (m.kind === 'sky_zephyr' || m.kind === 'magma_pyro') && m.skillCd <= 0) {
      m.skillCd = 5;
      const fac = m.faction;
      let n = 0;
      for (const o of list) { if (o !== m && o.faction === fac && !o.boss && Math.hypot(o.x - m.x, o.z - m.z) <= 5) { o.hasteLeft = Math.max(o.hasteLeft || 0, 2.5); n++; } }
      if (n) broadcast({ type: 'spawner_fx', fx: fac === 'sky' ? 'zephyr' : 'pyro', mobId: m.id, x: r2(m.x), y: r2(m.y + 1.0), z: r2(m.z) });
    }
    if (!silenced && m.kind === 'sky_seraph' && m.skillCd <= 0) {
      m.skillCd = 4;
      let n = 0;
      for (const o of list) {
        if (o.faction !== 'sky' || o.boss || Math.hypot(o.x - m.x, o.z - m.z) > 5) continue;
        if (o.hp < o.maxHp) { o.hp = Math.min(o.maxHp, o.hp + o.maxHp * 0.06); n++; }
        // 🛡️ 20261228a 聖光治癒只回血，不再補充友軍護盾（護盾一律不恢復）
      }
      if (n) broadcast({ type: 'spawner_fx', fx: 'seraph', mobId: m.id, x: r2(m.x), y: r2(m.y + 1.0), z: r2(m.z) });
    }
    if (!silenced && m.kind === 'sky_boss_sovereign' && m.skillCd <= 0) {
      m.skillCd = 9;
      // 🛡️ 20261228a 翼皇護盾只在第一次施放時展開；之後護盾被打破就不再重新獲得
      if (!m.shieldEverGranted) {
        m.shieldEverGranted = true;
        m.shieldMax = Math.max(m.shieldMax || 0, Math.round(m.maxHp * 0.12));
        m.shield = m.shieldMax;
        bossSkillEvent(m, 'sovereign_shield', {});
      }
      for (let i = 0; i < 3; i++) spawnChildMob('sky_wisp', m, (i - 1) * 0.6);
      broadcast({ type: 'spawner_fx', fx: 'sovereign', mobId: m.id, x: r2(m.x), y: r2(m.y + 2.0), z: r2(m.z) });
    }
    if (m.kind === 'magma_boss_overlord' && !silenced) {
      const ratio = m.hp / m.maxHp;
      const want = ratio <= 0.33 ? 2 : ratio <= 0.66 ? 1 : 0;
      while ((m.bossPhase || 0) < want) {
        m.bossPhase = (m.bossPhase || 0) + 1;
        for (let i = 0; i < 4; i++) spawnChildMob('magma_spark', m, (i - 1.5) * 0.45);
        bossSkillEvent(m, 'overlord_summon', { phase: m.bossPhase });
        broadcast({ type: 'spawner_fx', fx: 'overlord', mobId: m.id, x: r2(m.x), y: r2(m.y + 2.0), z: r2(m.z) });
      }
      m.rageActive = (m.bossPhase || 0) > 0;
    }
  }
}

function racialMobSpeedMult(m) {
  if (!m || !m.race) return 1;
  let mult = 1;
  if (m.hasteLeft > 0) mult *= 1.25;
  if (m.rageActive) mult *= m.boss ? 1.35 : 1.45;
  if ((m.burrowedLeft || 0) > 0) mult *= 1.55;
  if (m.kind === 'sky_glider' && m.altitudeState === 'low') mult *= 1.18;
  return mult;
}

function canTowerHitMob(t, st, m) {
  if (!m || m._dead) return false;
  if ((m.burrowedLeft || 0) > 0) return false; // 潛地中不可鎖定
  if (m.swoopCycle && m.altitudeState === 'high') {
    // ☁️ 天空族高空巡航：僅天空砲、狙擊雷射、磁暴雷電、地刺B彈射毒刺、或機槍對空分支可鎖定
    if (!t) return false;
    if (t.type === 'sky_cannon' || t.type === 'sniper' || t.type === 'tesla') return true;
    const br = (st && st.branch) || t.branch || '';
    if (t.type === 'spikes' && br === 'b') return true;
    if (t.type === 'mg' && (br === 'a' || br === 'c')) return true;
    return false;
  }
  return true;
}

function tickRacialMobs(sdt) {
  for (const t of towers) {
    if ((t.jammedLeft || 0) > 0) t.jammedLeft = Math.max(0, t.jammedLeft - sdt);
  }
  const list = mobs.filter((m) => m.race && !m._dead);
  if (!list.length) return;
  for (const m of list) {
    if (m.hasteLeft > 0) m.hasteLeft = Math.max(0, m.hasteLeft - sdt);
    if ((m.burrowedLeft || 0) > 0) m.burrowedLeft = Math.max(0, m.burrowedLeft - sdt);
    m.racialCd = (m.racialCd || 0) - endlessCdStep(m, sdt);
    const silenced = (m.silenceLeft || 0) > 0;

    // ☁️ 天空族高低俯衝飛行循環（即使沉默仍維持自然飛行高度循環）
    if (m.swoopCycle) {
      m.swoopTimer = (m.swoopTimer || 0) - sdt;
      if (m.swoopTimer <= 0) {
        m.altitudeState = m.altitudeState === 'high' ? 'low' : 'high';
        m.swoopTimer = m.altitudeState === 'high' ? (m.highDur || 4.0) : (m.lowDur || 3.2);
      }
      const targetY = m.altitudeState === 'high' ? (m.highY || 5.0) : (m.lowY || 2.6);
      m.y += (targetY - m.y) * Math.min(1, sdt * 6.0);
    }

    // 🔥 魔族技能
    if (m.kind === 'demon_rusher') {
      m.rageActive = !silenced && m.hp < m.maxHp * 0.4;
    } else if (m.kind === 'demon_boss') {
      m.rageActive = !silenced && m.hp < m.maxHp * 0.5;
      if (!silenced && m.racialCd <= 0) {
        m.racialCd = 6.5;
        for (const t of towers) {
          if (Math.hypot(t.x - m.x, t.z - m.z) <= 4.5 * TILE_SIZE) t.jammedLeft = Math.max(t.jammedLeft || 0, 2.5);
        }
        bossSkillEvent(m, 'demon_scorch', { radius: 4.5 });
      }
    }
    // 🐛 蟲族技能
    else if (m.kind === 'insect_burrower' && !silenced && m.racialCd <= 0) {
      m.racialCd = 6.5;
      m.burrowedLeft = 1.8;
      broadcast({ type: 'spawner_fx', fx: 'burrow', mobId: m.id, x: r2(m.x), y: r2(m.y), z: r2(m.z) });
    } else if (m.kind === 'insect_boss' && !silenced && m.racialCd <= 0) {
      m.racialCd = 7.5;
      m.burrowedLeft = 1.4;
      for (const lo of [-0.6, 0, 0.6]) {
        const c = spawnChildMob('insect_larva', m, lo);
        if (c) { c.fromSplit = true; c.speed *= 1.18; }
      }
      bossSkillEvent(m, 'insect_hatch', { count: 3 });
    }
    // 🐉 龍族技能
    else if (m.kind === 'dragon_shaman' && !silenced && m.racialCd <= 0) {
      m.racialCd = 5.5;
      for (const a of list) {
        if (a.race === 'dragon' && Math.hypot(a.x - m.x, a.z - m.z) <= 5.0 * TILE_SIZE) {
          a.hasteLeft = Math.max(a.hasteLeft || 0, 3.5);
        }
      }
      broadcast({ type: 'spawner_fx', fx: 'dragon_buff', mobId: m.id, x: r2(m.x), y: r2(m.y + 1.0), z: r2(m.z) });
    } else if (m.kind === 'dragon_boss' && !silenced && m.racialCd <= 0) {
      m.racialCd = 7.5;
      for (const t of towers) {
        if (Math.hypot(t.x - m.x, t.z - m.z) <= 5.5 * TILE_SIZE) t.stunLeft = Math.max(t.stunLeft || 0, 1.8);
      }
      bossSkillEvent(m, 'dragon_roar', { radius: 5.5, stun: 1.8 });
    }
    // 👽 外星族技能（護盾絕不自動恢復！）
    else if (m.kind === 'alien_blinker' && !silenced && m.racialCd <= 0) {
      m.racialCd = 5.5;
      const poly = game.islandPolys[m.islandId || 0] || (game.fallbackPolys && game.fallbackPolys[m.islandId || 0]) || game.poly;
      const maxProg = poly ? Math.max(0, poly.total - 1.5) : (m.progress || 0);
      m.progress = Math.min(maxProg, (m.progress || 0) + 2.6);
      placeMob(m);
      broadcast({ type: 'spawner_fx', fx: 'blink', mobId: m.id, x: r2(m.x), y: r2(m.y + 0.8), z: r2(m.z) });
    } else if (m.kind === 'alien_jammer' && !silenced && m.racialCd <= 0) {
      m.racialCd = 4.5;
      let nearest = null, bestD = 3.5 * TILE_SIZE;
      for (const t of towers) {
        const d = Math.hypot(t.x - m.x, t.z - m.z);
        if (d <= bestD) { bestD = d; nearest = t; }
      }
      if (nearest) {
        nearest.jammedLeft = Math.max(nearest.jammedLeft || 0, 2.8);
        broadcast({ type: 'spawner_fx', fx: 'jam', mobId: m.id, x: r2(nearest.x), y: r2(nearest.y + 1.2), z: r2(nearest.z) });
      }
    } else if (m.kind === 'alien_boss' && !silenced && m.racialCd <= 0) {
      m.racialCd = 7.0;
      const poly = game.islandPolys[m.islandId || 0] || (game.fallbackPolys && game.fallbackPolys[m.islandId || 0]) || game.poly;
      const maxProg = poly ? Math.max(0, poly.total - 1.5) : 0;
      for (const a of list) {
        if (a !== m && a.race === 'alien' && Math.hypot(a.x - m.x, a.z - m.z) <= 5.0 * TILE_SIZE) {
          a.progress = Math.min(maxProg, (a.progress || 0) + 2.0);
          placeMob(a);
        }
      }
      let nearest = null, bestD = 6.0 * TILE_SIZE;
      for (const t of towers) {
        const d = Math.hypot(t.x - m.x, t.z - m.z);
        if (d <= bestD) { bestD = d; nearest = t; }
      }
      if (nearest) nearest.jammedLeft = Math.max(nearest.jammedLeft || 0, 3.0);
      bossSkillEvent(m, 'alien_warp', { jammedTowerId: nearest ? nearest.id : null });
    }
    // ☁️ 天空族技能
    else if (m.kind === 'sky_tempest' && !silenced && m.racialCd <= 0) {
      m.racialCd = 5.0;
      for (const a of list) {
        if (a.race === 'sky' && Math.hypot(a.x - m.x, a.z - m.z) <= 5.5 * TILE_SIZE) {
          a.hasteLeft = Math.max(a.hasteLeft || 0, 3.0);
        }
      }
      broadcast({ type: 'spawner_fx', fx: 'sky_tailwind', mobId: m.id, x: r2(m.x), y: r2(m.y), z: r2(m.z) });
    }
  }
}

function spawnMob(kind, wave, opts = null) {
  if (!(opts && opts.noLineage) && kind !== 'golden_slime') {
    const iid = pickSpawnIslandId({ ...(opts || {}), wave: wave });
    kind = lineageForIsland(iid, kind, wave || game.endlessWave || 1);
    opts = { ...(opts || {}), islandId: iid };
  }
  const t = MOB_TYPES[kind];
  const diff = DIFFICULTIES[game.difficulty] || DIFFICULTIES.easy;
  const w = wave || game.endlessWave || 1;
  const hpScale = isEndless() ? (isRacialMissionRun() ? racialMissionHpScale(w) : endlessHpScale(w)) : diff.hpScale;
  const prof = currentDifficultyProfile();
  const eAff = endlessRunActive() ? endlessAffixMods() : null;
  const eDiff = endlessRunActive() ? endlessRunDiff() : null;
  const isElite = kind !== 'golden_slime' && !(opts && opts.noElite) && Math.random() < Math.min(0.75, (prof.eliteChance || 0) + (eAff ? eAff.eliteBonus : 0));
  const eliteHpMult = isElite ? 1.55 : 1;
  const eliteSpdMult = isElite ? 1.06 : 1;
  const mAffix = game.activeMission && game.activeMission.affix ? game.activeMission.affix : null;
  const hp = Math.max(1, Math.round(t.hp * hpScale * prof.hpMult * eliteHpMult * (mAffix ? (mAffix.hpMult || 1) : 1) * (eDiff ? eDiff.hpMult : 1) * (eAff ? eAff.hpMult : 1)));
  const frostMult = 1 - Math.min(0.28, game.frostDomainSlow || 0);
  const spd = (isEndless() ? t.speed * Math.min(1.7, 1 + (w - 1) * 0.07) : t.speed) * prof.speedMult * eliteSpdMult * frostMult * (mAffix ? (mAffix.speedMult || 1) : 1) * (eAff ? eAff.speedMult : 1) * (opts && opts.speedMult ? opts.speedMult : 1);
  const mobArmor = Math.min(eAff && eAff.armorBonus ? 0.62 : 0.50, +(((t.armor || 0) + (prof.armorBonus || 0) + (mAffix ? (mAffix.armorBonus || 0) : 0) + (isElite ? 0.04 : 0) + (eAff ? eAff.armorBonus : 0)).toFixed(3)));
  const lane = ((nextMobId % 3) - 1) * 0.55;
  const islandId = pickSpawnIslandId({ ...(opts || {}), wave: (opts && opts.wave) || w });
  const isl = MONSTER_ISLANDS[islandId] || MONSTER_ISLANDS[0];
  const flying = !!t.flying;
  const airPoly = flying ? (game.airPolys[islandId] || computeAirPoly(isl.pos, CORE_POS, game.pillars)) : null;
  const airDist = flying ? Math.max(1, airPoly ? airPoly.total : Math.hypot(CORE_POS.x - isl.pos.x, CORE_POS.z - isl.pos.z)) : 0;
  const shMax = t.shieldPct ? Math.round(hp * t.shieldPct) : 0;
  const m = { raider: !!(opts && opts.raider) || undefined, elite: isElite || undefined, id: nextMobId++, kind, faction: t.faction || undefined, islandId, flying, airPoly, airDist, airStartX: isl.pos.x, airStartZ: isl.pos.z, progress: 0, lane, x: isl.pos.x, y: flying ? FLYING_MOB_Y : FLOOR_Y, z: isl.pos.z, yaw: -Math.PI / 2, hp, maxHp: hp, shield: shMax, shieldMax: shMax, armor: mobArmor, dmgMult: (prof.dmgMult || 1) * (eDiff ? eDiff.dmgMult : 1) * (eAff ? eAff.dmgMult : 1), slowResist: t.slowResist || 0, burnImmune: !!t.burnImmune, slowLeft: 0, freezeLeft: 0, wave: w, gold: 0, coreDmg: t.coreDmg + (isElite ? 1 : 0), speed: spd, hitCd: 0 };
  if (!flying) placeMob(m);
  else {
    const dx = CORE_POS.x - isl.pos.x, dz = CORE_POS.z - isl.pos.z;
    m.yaw = Math.atan2(dx, dz);
  }
  if (opts && Number.isFinite(opts.progress)) { m.progress = Math.max(0, opts.progress); if (!flying) placeMob(m); }
  if (opts && Number.isFinite(opts.laneOffset)) { m.lane = opts.laneOffset; if (!flying) placeMob(m); }
  if (t.faction) initNewMobState(m);
  if (t.race) {
    m.race = t.race;
    m.racialCd = 2.0 + Math.random() * 2.0;
    m.hasteLeft = 0;
    m.burrowedLeft = 0;
    m.rageActive = false;
    if (t.swoopCycle) {
      m.swoopCycle = true;
      m.altitudeState = 'high';
      m.highDur = t.highDur || 4.0;
      m.lowDur = t.lowDur || 3.2;
      m.highY = t.highY || 5.0;
      m.lowY = t.lowY || 2.6;
      m.swoopTimer = m.highDur * (0.6 + Math.random() * 0.4);
      m.y = m.highY;
    }
  }
  applyEndlessAffixesToMob(m);
  mobs.push(m);
  broadcast({ type: 'mob_spawn', mob: publicMob(m) });
}


// ---------- 每 10 波元素領主 Boss ----------
const BOSS_CORE_DMG = 5;
const BOSS_GOLD_BONUS = 150;
const LAVA_SLAM_CD = 7, LAVA_SLAM_RADIUS = 7, LAVA_STUN_RADIUS = 8, LAVA_STUN_TIME = 3, LAVA_SLAM_DMG = 18;
const FROST_AURA_RADIUS = 8.5, FROST_TOWER_SLOW = 0.45;
const VOID_SUMMON_CD = 6.5, VOID_SUMMON_COUNT = 3;
function bossHpFor(w, tier) {
  // 第 10 波約 3,600，之後隨波數採真等比成長（底數 1.078）並加上輪迴階梯加成
  const wave = Math.max(1, Math.min(w || 10, 150));
  const n = Math.max(0, wave - 10);
  return Math.round(3600 * Math.pow(1.078, n) * Math.pow(1.2, Math.max(0, (tier || 1) - 1)));
}
function spawnBoss(w, kindOverride, opts = null) {
  const eAffB = endlessRunActive() ? endlessAffixMods() : null;
  const eDiffB = endlessRunActive() ? endlessRunDiff() : null;
  const info = bossForWave(w) || { kind: 'boss_lava', tier: Math.floor((w - 1) / 30) + 1 };
  let kind = kindOverride && (BOSS_DEFS[kindOverride] || isNewBossKind(kindOverride)) ? kindOverride : info.kind;
  let def = BOSS_DEFS[kind] || BOSS_DEFS.boss_lava;
  const tier = info.tier;
  const sdB = stageDef();
  const affixes = opts && Array.isArray(opts.affixes) ? opts.affixes.filter((a) => BOSS_AFFIXES[a]) : [];
  const profB = currentDifficultyProfile();
  let hpMult = profB.bossHpMult;
  let spdMult = profB.speedMult * (1 - Math.min(0.28, game.frostDomainSlow || 0));
  for (const af of affixes) {
    if (BOSS_AFFIXES[af].hpMult) hpMult *= BOSS_AFFIXES[af].hpMult;
    if (BOSS_AFFIXES[af].speedMult) spdMult *= BOSS_AFFIXES[af].speedMult;
  }
  const effectiveWave = opts && Number.isFinite(opts.hpWave) ? opts.hpWave : w;
  const hpTier = opts && Number.isFinite(opts.hpTier) ? opts.hpTier : tier; // 只影響血量，不改變 Boss 階級與速度
  let bossBaseHp = bossHpFor(effectiveWave, hpTier);
  if (isRacialMissionRun() && effectiveWave > 10) bossBaseHp = Math.round(bossHpFor(10, hpTier) * Math.pow(1.06, effectiveWave - 10));
  const hp = Math.max(100, Math.round(bossBaseHp * hpMult));
  const mAffixB = game.activeMission && game.activeMission.affix ? game.activeMission.affix : null;
  if (isRacialBossKind(kindOverride)) kind = kindOverride;
  else if (sdB && sdB.bossKind && isRacialBossKind(sdB.bossKind)) kind = sdB.bossKind;
  const rBossDef = isRacialBossKind(kind) ? RACIAL_MOBS[kind] : null;
  const speed = (rBossDef ? rBossDef.speed : isNewBossKind(kind) ? NEW_MOB_TYPES[kind].speed : kind === 'boss_void' ? 1.15 : kind === 'boss_frost' ? 1.0 : 0.95) * Math.min(1.3, 1 + (tier - 1) * 0.08) * spdMult * (mAffixB ? (mAffixB.speedMult || 1) : 1) * (eAffB ? eAffB.speedMult : 1);
  const bossArmor = Math.min(eAffB && eAffB.armorBonus ? 0.60 : 0.45, +(((rBossDef ? (rBossDef.armor || 0) : 0) + (profB.armorBonus || 0) + (mAffixB ? (mAffixB.armorBonus || 0) : 0) + (eAffB ? eAffB.armorBonus : 0)).toFixed(3)));
  const finalHp = Math.max(100, Math.round(hp * (mAffixB ? (mAffixB.hpMult || 1) : 1) * (eDiffB ? eDiffB.hpMult : 1) * (eAffB ? eAffB.hpMult : 1)));
  game.waveHadBoss = true;
  const ids = awakeSpawnIslandIds(w);
  const islandOffset = opts && Number.isFinite(opts.islandOffset) ? opts.islandOffset : 0;
  const islandId = ids.length ? ids[(Math.max(0, Math.floor(w / 10 - 1)) + islandOffset) % ids.length] : 0;
  const isl = MONSTER_ISLANDS[islandId] || MONSTER_ISLANDS[0];
  if (rBossDef) {
    def = { name: rBossDef.name };
  } else {
    const skB = spawnerKindOf(islandId);
    if (isNewBossKind(kindOverride)) kind = kindOverride;
    else if (!(opts && opts.noLineage) && skB === 'sky') kind = 'sky_boss_sovereign';
    else if (!(opts && opts.noLineage) && skB === 'magma') kind = 'magma_boss_overlord';
    if (isNewBossKind(kind)) def = { name: NEW_MOB_TYPES[kind].name };
  }
  const finalBoss = !!(sdB && isStageRun() && w >= sdB.waves);
  const affixTag = affixes.length ? '【' + affixes.map((a) => BOSS_AFFIXES[a].icon + BOSS_AFFIXES[a].name).join('・') + '】' : '';
  const bossName = affixTag + (finalBoss && sdB && sdB.bossName ? sdB.bossName : def.name);
  const lane = opts && Number.isFinite(opts.laneOffset) ? opts.laneOffset : 0;
  const progress = opts && Number.isFinite(opts.progressOffset) ? opts.progressOffset : 0;
  const bFlying = !!(rBossDef && rBossDef.flying);
  const bAirPoly = bFlying ? (game.airPolys[islandId] || computeAirPoly(isl.pos, CORE_POS, game.pillars)) : null;
  const bAirDist = bFlying ? Math.max(1, bAirPoly ? bAirPoly.total : Math.hypot(CORE_POS.x - isl.pos.x, CORE_POS.z - isl.pos.z)) : 0;
  const bShieldMax = (rBossDef && rBossDef.shieldPct) ? Math.round(finalHp * rBossDef.shieldPct) : 0;
  const m = { id: nextMobId++, kind, race: rBossDef ? rBossDef.race : undefined, faction: (!rBossDef && isNewBossKind(kind)) ? NEW_MOB_TYPES[kind].faction : undefined, islandId, boss: true, bossName, finalBoss, tier, affixes, flying: bFlying, airPoly: bAirPoly, airDist: bAirDist, airStartX: isl.pos.x, airStartZ: isl.pos.z, progress, lane, x: isl.pos.x, y: bFlying ? (rBossDef.highY || 5.4) : FLOOR_Y, z: isl.pos.z, yaw: -Math.PI / 2, hp: finalHp, maxHp: finalHp, armor: bossArmor, dmgMult: (profB.dmgMult || 1) * (eDiffB ? eDiffB.dmgMult : 1) * (eAffB ? eAffB.dmgMult : 1), slowResist: (rBossDef && rBossDef.slowResist) || 0, burnImmune: !!(rBossDef && rBossDef.burnImmune), slowLeft: 0, freezeLeft: 0, wave: w, gold: 0, coreDmg: BOSS_CORE_DMG, speed, hitCd: 0,
    shield: bShieldMax, shieldMax: bShieldMax, shieldUsed: false, skillCd: kind === 'boss_lava' ? 4 : kind === 'boss_void' ? 4 : 0, racialCd: 3.5 };
  if (!bFlying) placeMob(m);
  if (rBossDef && rBossDef.swoopCycle) {
    m.swoopCycle = true;
    m.altitudeState = 'high';
    m.highDur = rBossDef.highDur || 4.5;
    m.lowDur = rBossDef.lowDur || 4.5;
    m.highY = rBossDef.highY || 5.4;
    m.lowY = rBossDef.lowY || 2.75;
    m.swoopTimer = m.highDur;
    m.lowVulnerableMult = rBossDef.lowVulnerableMult || 1.25;
  }
  if (m.faction) initNewMobState(m);
  applyEndlessAffixesToMob(m);
  mobs.push(m);
  broadcast({ type: 'mob_spawn', mob: publicMob(m) });
  broadcast({ type: 'boss_spawn', boss: publicMob(m), wave: w, kind, name: bossName, tier, finalBoss });
}
function bossSkillEvent(m, skill, extra = {}) {
  broadcast({ type: 'boss_skill', skill, bossId: m.id, kind: m.kind, name: m.bossName, x: r2(m.x), y: r2(m.y), z: r2(m.z), ...extra });
}
function bossTick(sdt) {
  // 砲台被震地麻痺的計時
  for (const t of towers) { if (t.stunLeft > 0) t.stunLeft = Math.max(0, t.stunLeft - sdt); if (t.overclockLeft > 0) { t.overclockLeft = Math.max(0, t.overclockLeft - sdt); if (t.overclockLeft <= 0) { t.overclockHaste = 0; t.overclockDmgMult = 1; } } }
  const bosses = mobs.filter((m) => m.boss);
  // 極寒領主：寒霜光環（被麻痺的塔也一起標記）
  const frosts = bosses.filter((m) => m.kind === 'boss_frost' && !((m.silenceLeft || 0) > 0));
  for (const t of towers) t.frosted = !(auraBuffs.get(t.id)?.ward) && frosts.some((b) => Math.hypot(b.x - t.x, b.z - t.z) <= FROST_AURA_RADIUS);
  // 極寒領主：寒霜光環也會凍傷附近玩家（移動速度 -25%）
  for (const p of players.values()) p.chilled = p.hp > 0 && frosts.some((b) => Math.hypot(b.x - p.x, b.z - p.z) <= FROST_AURA_RADIUS);
  if (!bosses.length) return;
  for (const b of bosses) {
    if (!mobs.includes(b)) continue;
    const bSilenced = (b.silenceLeft || 0) > 0; // 🔇 沉默：Boss 技能與詞綴失效
    if (!bSilenced && Array.isArray(b.affixes) && b.affixes.length) {
      if (b.affixes.includes('regen') && b.hp > 0 && b.hp < b.maxHp) {
        b.hp = Math.min(b.maxHp, b.hp + b.maxHp * BOSS_AFFIXES.regen.regenPct * sdt);
      }
      b.frenzyActive = b.affixes.includes('frenzy') && b.hp <= b.maxHp * 0.4;
    } else if (bSilenced) {
      b.frenzyActive = false;
    }
    if (b.kind === 'boss_lava' && !bSilenced) {
      b.skillCd -= endlessCdStep(b, sdt);
      if (b.skillCd <= 0) {
        b.skillCd = LAVA_SLAM_CD;
        const hitPlayers = [], stunned = [];
        for (const p of players.values()) {
          if (p.hp <= 0) continue;
          const d = Math.hypot(p.x - b.x, p.z - b.z);
          if (d <= LAVA_SLAM_RADIUS && Math.abs(p.y - b.y) < 4) {
            p.hp = Math.max(0, p.hp - Math.max(1, Math.round(LAVA_SLAM_DMG * techShieldFactor(p))));
            hitPlayers.push(p.id);
            send(p.ws, { type: 'player_hit', hp: p.hp, by: b.id, dead: p.hp <= 0, knock: { x: r2(p.x - b.x), z: r2(p.z - b.z), dist: r2(d) }, boss: true });
          }
        }
        for (const t of towers) if (Math.hypot(t.x - b.x, t.z - b.z) <= LAVA_STUN_RADIUS) { t.stunLeft = auraBuffs.get(t.id)?.ward ? LAVA_STUN_TIME * 0.5 : LAVA_STUN_TIME; stunned.push(t.id); }
        bossSkillEvent(b, 'lava_slam', { radius: LAVA_SLAM_RADIUS, stunRadius: LAVA_STUN_RADIUS, stunTime: LAVA_STUN_TIME, hitPlayers, stunnedTowers: stunned });
      }
    } else if (b.kind === 'boss_frost') {
      if (!bSilenced && !b.shieldUsed && b.hp <= b.maxHp * 0.5) {
        b.shieldUsed = true;
        b.shieldMax = Math.round(b.maxHp * 0.3);
        b.shield = b.shieldMax;
        bossSkillEvent(b, 'frost_shield', { shield: b.shield, shieldMax: b.shieldMax });
      }
    } else if (b.kind === 'boss_void' && !bSilenced) {
      b.skillCd -= endlessCdStep(b, sdt);
      if (b.skillCd <= 0) {
        b.skillCd = VOID_SUMMON_CD;
        const ids = [];
        for (let i = 0; i < VOID_SUMMON_COUNT; i++) {
          const before = nextMobId;
          spawnMob('goblin', b.wave, { summon: true, islandId: b.islandId || 0 });
          const g = mobs.find((mm) => mm.id === before);
          if (g) {
            g.progress = Math.max(0, b.progress - 1.2 - i * 0.6);
            g.lane = ((i % 3) - 1) * 0.7;
            g.speed *= 1.25;
            g.summoned = true;
            placeMob(g);
            ids.push(g.id);
          }
        }
        bossSkillEvent(b, 'void_summon', { summoned: ids, count: ids.length });
      }
    }
  }
}
function bossDeathRewards(m, by = null) {
  // T-122：Boss 死亡不掉金幣（改由波末三選一保底傳說金卡提供豐厚資源）
  const drops = [];
  const w = m.wave || game.endlessWave || 1;
  const put = (d) => { if (d) drops.push(publicDrop(d)); };
  const q = quotaFor(w);
  const before = q.hammer;
  // 🌱 T-78 + 停掉舊武器：Boss 不再掉落防禦塔裝備與舊版武器（改由過關大樹豐收掉落防禦塔裝備；Boss 保留金幣／鑽石／強化鎚）
  put(tryWaveDrop(w, makeLootItem('hammer'), m.x + 0.9, m.z + 0.7));
  q.gear = Math.max(q.gear + 1, q.gearCap);
  const after = q.hammer;
  const extraGold = BOSS_REPLACED_ITEM_GOLD * Math.max(0, 1 - (after - before));
  let bossDiamonds = 0, bossKillIndex = 0;
  const stBD = stageDef();
  if (isEndless() && !isStageRun()) {
    game.endlessBossKillCount = (game.endlessBossKillCount || 0) + 1;
    bossKillIndex = game.endlessBossKillCount;
    bossDiamonds = Math.min(150, 50 + (bossKillIndex - 1) * 10); // 無盡王鑽石上限 150💎（第 1 隻 50、每隻 +10 至 150 封頂）
  } else if (stBD && stBD.bossRush && stBD.bossRushDiamonds) {
    bossDiamonds = stBD.bossRushDiamonds;
  }
  const dropMult = missionDropMult() * endlessDropMultNow();
  const eCoinBonus = endlessRunActive() ? (endlessRunDiff().marketCoinBonus || 0) : 0;
  const raceDef = m.race ? MONSTER_RACES[m.race] : null;
  const racialCoreDrops = {};
  const cosmeticDrops = [];
  for (const p of players.values()) {
    if (bossDiamonds > 0) p.diamonds = (p.diamonds || 0) + bossDiamonds;
    p.marketCoins = Math.max(0, Math.round(p.marketCoins || 0)) + Math.round(5 * dropMult) + eCoinBonus;
    if (raceDef) {
      p.magicCores = normalizeMagicCores(p.magicCores);
      p.materials = normalizeMaterials(p.materials);
      p.bossCosmetics = normalizeBossCosmetics(p.bossCosmetics);
      const bDm = premiumBoost.dropMultNow(activeRoom);
      const coreGain = premiumBoost.scaleBoostDrop(scaleDropAmount(1, dropMult), bDm);
      p.magicCores[raceDef.coreKey] = (p.magicCores[raceDef.coreKey] || 0) + coreGain;
      racialCoreDrops[raceDef.coreKey] = coreGain;
      const lordGain = premiumBoost.scaleBoostDrop(scaleDropAmount(1, dropMult), bDm);
      p.materials.lord_essence = (p.materials.lord_essence || 0) + lordGain;
      const cosChance = Math.min(0.60, 0.15 * dropMult);
      if (raceDef.bossCosmetic && Math.random() < cosChance) {
        p.bossCosmetics.owned[raceDef.bossCosmetic] = (p.bossCosmetics.owned[raceDef.bossCosmetic] || 0) + 1;
        cosmeticDrops.push({ playerId: p.id, cosmetic: raceDef.bossCosmetic });
      }
    }
    // 30 波種族關卡：第 10／20 波階段王額外掉落材料，讓中段里程碑有感
    if (isRacialMissionRun() && (w === 10 || w === 20)) {
      p.materials = normalizeMaterials(p.materials);
      p.magicCores = normalizeMagicCores(p.magicCores);
      const msMult = missionDropMult();
      const bDmMs = premiumBoost.dropMultNow(activeRoom);
      const dewMs = premiumBoost.scaleBoostDrop(scaleDropAmount(w === 20 ? 3 : 2, msMult), bDmMs);
      const dustMs = premiumBoost.scaleBoostDrop(scaleDropAmount(w === 20 ? 2 : 1, msMult), bDmMs);
      p.materials.tree_dew = (p.materials.tree_dew || 0) + dewMs;
      p.materials.refine_dust = (p.materials.refine_dust || 0) + dustMs;
      if (w === 20) {
        const lordMs = premiumBoost.scaleBoostDrop(scaleDropAmount(1, msMult), bDmMs);
        p.materials.lord_essence = (p.materials.lord_essence || 0) + lordMs;
      }
      const ckMs = pickStageMagicCore(game.stage || 'lava_rift');
      const coreMs = premiumBoost.scaleBoostDrop(scaleDropAmount(1, msMult), bDmMs);
      p.magicCores[ckMs] = (p.magicCores[ckMs] || 0) + coreMs;
    }
    scheduleSave(p);
    send(p.ws, metaPayload(p));
  }
  broadcast({ type: 'boss_defeated', bossId: m.id, kind: m.kind, race: m.race || null, name: m.bossName, wave: m.wave, gold: 0, diamonds: bossDiamonds, bossKillIndex, dropMult, racialCoreDrops, cosmeticDrops, drops, x: r2(m.x), y: r2(m.y), z: r2(m.z) });
}

function endlessExtraBossCount(w) {
  return w > 30 ? Math.min(3, Math.floor((w - 1) / 30)) : 0; // 每 30 波 +1 王，最多同時 4 隻王（各怪物島 1 隻）兼顧效能
}
function targetIslandsForWave(w) {
  const stRun = stageDef();
  return stRun && isStageRun()
    ? (stRun.twoSidesAtWave && w >= stRun.twoSidesAtWave ? 2 : 1)
    : Math.min(MONSTER_ISLANDS.length, 1 + Math.floor((w || 0) / 30));
}
// 單波一般怪物硬上限 45（Boss 額外登場，不擠壓一般怪物數量）
function capWaveList(list) {
  return list.length > MAX_WAVE_MOBS ? list.slice(0, MAX_WAVE_MOBS) : list;
}
function endlessQueue(w) {
  const stQ = stageDef();
  if (stQ && stQ.bossRush) return []; // Boss 連戰模式：跳過雜魚，純 Boss 連續挑戰
  // 放緩成長：第 1 波 12 隻、第 5 波 20、第 10 波 30，第 18 波起封頂 45
  let n = Math.min(MAX_WAVE_MOBS, 10 + w * 2);
  if (isRacialMissionRun()) {
    const lanes = activeSpawnerCountForWave(w);
    const laneBonus = lanes >= 3 ? 1.15 : lanes === 2 ? 1.08 : 1;
    n = Math.max(6, Math.round(n * laneBonus));
    if (n > 52) n = 52;
  }
  const biome = stQ ? stQ.biome : 'endless';
  // 五大種族生態主題地圖與無盡模式全面改用 25 隻五大種族純方塊怪（舊怪封存不上場）
  const affixId = game.activeMission && game.activeMission.affix ? game.activeMission.affix.id : null;
  if (stQ && stQ.raceId) {
    return buildRacialWaveQueue(stQ.raceId, w, n, affixId).slice(0, 52);
  }
  if (biome === 'endless') {
    const endlessRace = RACE_ORDER[Math.floor((Math.max(1, w) - 1) / 5) % RACE_ORDER.length];
    return capWaveList(buildRacialWaveQueue(endlessRace, w, n, affixId));
  }
  const region = biome;
  const list = [];
  for (let i = 0; i < n; i++) {
    if (stQ && stQ.hasFlyingMobs) {
      if (w === 1) list.push(i % 4 === 3 || i % 5 === 4 ? 'wind_sprite' : 'slime');
      else if (w === 2) list.push(i % 3 === 2 || i % 4 === 3 ? 'wind_sprite' : 'slime');
      else if (i % 6 === 5 && w >= 4) list.push('void_wisp');
      else if (i % 5 === 4 && w >= 3) list.push('wyvern');
      else list.push(i % 4 === 3 ? 'wind_sprite' : i % 2 ? 'goblin' : 'slime');
      continue;
    }
    if (region === 'tundra') {
      if (w === 1) list.push(i % 4 === 3 ? 'frost_wolf' : 'slime');
      else if (w === 2) list.push(i % 3 === 2 ? 'frost_wolf' : i % 4 === 3 ? 'goblin' : 'slime');
      else if (i % 6 === 5) list.push('ice_titan');
      else if (i % 3 === 2) list.push('frost_wolf');
      else list.push(i % 4 === 3 ? 'goblin' : 'slime');
    } else if (region === 'hell') {
      if (w === 1) list.push(i % 4 === 3 ? 'magma_imp' : 'slime');
      else if (w === 2) list.push(i % 3 === 2 ? 'magma_imp' : i % 4 === 3 ? 'goblin' : 'slime');
      else if (i % 6 === 5) list.push('obsidian_knight');
      else if (w >= 4 && i % 9 === 8) list.push('void_wisp');
      else if (i % 3 === 2) list.push('magma_imp');
      else list.push(i % 4 === 3 ? 'goblin' : 'slime');
    } else if (region === 'canyon') {
      if (w === 1) list.push(i % 6 === 5 ? 'thorn_boar' : 'slime');
      else if (w === 2) list.push(i % 5 === 4 ? 'thorn_boar' : i % 3 === 2 ? 'goblin' : 'slime');
      else if (w >= 4 && i % 6 === 5) list.push('obsidian_knight');
      else if (i % 6 === 5) list.push('golem');
      else if (i % 5 === 4) list.push('thorn_boar');
      else list.push(i % 3 === 2 ? 'goblin' : 'slime');
    } else if (region === 'mixed') {
      if (i % 9 === 8) list.push('void_wisp');
      else if (i % 6 === 5) list.push(i % 12 === 5 ? 'ice_titan' : 'obsidian_knight');
      else if (i % 5 === 4) list.push('thorn_boar');
      else if (i % 4 === 3) list.push('frost_wolf');
      else if (i % 3 === 2) list.push('magma_imp');
      else list.push(i % 2 ? 'wind_sprite' : 'slime');
    } else {
      // 平原（plains）
      if (w === 1) list.push(i % 6 === 5 ? 'thorn_boar' : 'slime');
      else if (w === 2) list.push(i % 5 === 4 ? 'thorn_boar' : i % 3 === 2 ? 'wind_sprite' : 'slime');
      else if (i % 6 === 5) list.push('golem');
      else if (i % 5 === 4) list.push('thorn_boar');
      else if (i % 3 === 2) list.push(i % 2 ? 'wind_sprite' : 'goblin');
      else list.push('slime');
    }
  }
  if (w % 3 === 0) {
    const heavy = stQ && stQ.hasFlyingMobs ? 'wyvern' : region === 'tundra' ? 'ice_titan' : region === 'hell' ? 'obsidian_knight' : 'golem';
    for (let i = 0; i < 2 + Math.floor(w / 6); i++) list.push(heavy);
  }
  return capWaveList(list, w);
}
// 生怪間隔：第 1 波 0.8 秒（原 1.1 秒），每波再縮 0.05 秒，最短 0.4 秒
function endlessSpawnInterval(w) { return Math.max(0.4, 0.8 - ((w || 1) - 1) * 0.05); }
function makeSpawner(w, queue, interval) { return { wave: w, queue, timer: 0.3, interval }; }
// 關卡最終波：固定出現該關的關底 Boss（並使用關底 Boss 名稱）；其餘 Boss 波沿用原本每 10 波的元素領主
function pickRandomAffixes(count) {
  const pool = [...BOSS_AFFIX_IDS];
  const out = [];
  while (out.length < count && pool.length) {
    out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  }
  return out;
}
function spawnWaveBoss(w) {
  const st = stageDef();
  if (st && st.bossRush) {
    const affixCount = w >= 3 ? 2 : 1;
    const hpWave = 80; // Boss 血量以無盡模式第 80 波為基準（各波相同；詞條「鋼鐵」仍另外 +30%）
    const kind = BOSS_KINDS[(w - 1) % BOSS_KINDS.length];
    spawnBoss(w, w >= st.waves ? st.bossKind : kind, { affixes: pickRandomAffixes(affixCount), hpWave, hpTier: 3 });
    if (w >= st.waves) {
      const kind2 = BOSS_KINDS[w % BOSS_KINDS.length];
      spawnBoss(w, kind2, { affixes: pickRandomAffixes(2), hpWave, hpTier: 3, laneOffset: 0.7 });
    }
    return;
  }
  if (st && isStageRun() && w >= st.waves) { spawnBoss(w, st.bossKind); return; }
  if (bossForWave(w)) {
    spawnBoss(w);
    if (isEndless() && !isStageRun()) {
      const extra = endlessExtraBossCount(w);
      for (let i = 0; i < extra; i++) {
        const randKind = BOSS_KINDS[Math.floor(Math.random() * BOSS_KINDS.length)];
        spawnBoss(w, randKind, { islandOffset: i + 1, laneOffset: (i % 2 === 0 ? 0.65 : -0.65) });
      }
    }
  }
}
function startEndlessWave(w) {
  game.endlessWave = w;
  updateEndlessAffixesForWave(w);
  game.waveHadBoss = false;
  updateStormForWave(w);
  refreshCropStage('wave');
  scheduleWaveRandomEvent(w);
  game.nextWaveIn = 0;
  const q = endlessQueue(w);
  game.activeSpawners = [makeSpawner(w, q, endlessSpawnInterval(w))];
  game.totalMobs = q.length;
  spawnWaveBoss(w);
}
// 開戰中呼叫下一波：新增一個「並行」的出怪器，和還在出怪的波次同時出怪（不會排隊等待、也不會跳過）
let lastNextWaveAt = 0;
const NEXT_WAVE_BONUS = 20;
const EARLY_WAVE_BASE_BONUS = 25;
const EARLY_WAVE_TAIL_MAX = 3;
const TAIL_RUSH_AFTER = 15;
const TAIL_RUSH_SPEED = 1.9;
// ⏩ 提前呼叫下一波：只在「波間倒數」或「本波已出完怪且場上只剩 ≤ 3 隻」時開放
function earlyWaveInfo() {
  const none = { earlyWaveReady: false, earlyWaveBonus: 0, earlyWaveMode: null };
  if (!(isEndless() && game.crystalState === 'active' && !game.gameover && game.phase === 'combat')) return none;
  if (game.awaitingIslandLink) return none;
  if (targetIslandsForWave(game.endlessWave) > game.unlockedIslands) return none;
  const stN = stageDef();
  if (stN && isStageRun() && game.endlessWave >= stN.waves) return none;
  if (game.nextWaveIn > 0) return { earlyWaveReady: true, earlyWaveBonus: EARLY_WAVE_BASE_BONUS + Math.min(5, Math.ceil(game.nextWaveIn)), earlyWaveMode: 'break', earlyWaveNext: game.endlessWave + 1 };
  if (game.endlessWave < 1 || queuedCount() > 0) return none;
  const alive = mobs.filter((m) => !m.isGoldenRunner && !m._dead);
  if (alive.length < 1 || alive.length > EARLY_WAVE_TAIL_MAX) return none;
  return { earlyWaveReady: true, earlyWaveBonus: EARLY_WAVE_BASE_BONUS, earlyWaveMode: 'tail', earlyWaveNext: game.endlessWave + 1 };
}
// 🏃 尾怪急行收尾：本波出完怪且只剩 ≤ 3 隻非 Boss 殘留怪超過 15 秒，讓牠們加速（無視緩速）走完
let tailRushSince = 0, tailRushAnnounced = false;
function tailRushTick(sdt) {
  const alive = mobs.filter((m) => !m.isGoldenRunner && !m._dead);
  const cond = isEndless() && game.crystalState === 'active' && !game.gameover && !(game.nextWaveIn > 0) && game.endlessWave >= 1
    && queuedCount() === 0 && alive.length >= 1 && alive.length <= EARLY_WAVE_TAIL_MAX && alive.every((m) => !m.boss);
  if (!cond) { tailRushSince = 0; tailRushAnnounced = false; for (const m of mobs) if (m.tailRush) m.tailRush = false; return; }
  tailRushSince += sdt;
  if (tailRushSince >= TAIL_RUSH_AFTER) {
    for (const m of alive) m.tailRush = true;
    if (!tailRushAnnounced) { tailRushAnnounced = true; broadcast({ type: 'tail_rush', count: alive.length }); }
  }
}
function callNextWave(p) {
  const reject = (reason) => send(p.ws, { type: 'next_wave_rejected', reason });
  if (!(isEndless() && game.crystalState === 'active' && !game.gameover)) return reject('無盡模式開戰中才能呼叫下一波');
  if (game.awaitingIslandLink) return reject('新怪物島已出現！請先鋪地板連接並按下「繼續挑戰」');
  if (targetIslandsForWave(game.endlessWave) > game.unlockedIslands) return reject('本波結束後將出現新怪物島！請先清除本波怪物等待新怪物島刷出');
  const stN = stageDef();
  if (stN && isStageRun() && game.endlessWave >= stN.waves) return reject('已經是本關最終波了');
  const ew = earlyWaveInfo();
  if (!ew.earlyWaveReady) return reject(game.nextWaveIn > 0 ? '目前無法提前呼叫下一波' : '本波還有太多怪物，剩 ' + EARLY_WAVE_TAIL_MAX + ' 隻以下殘留怪或波次結束倒數時才能提前呼叫下一波');
  const now = Date.now();
  if (now - lastNextWaveAt < 800) return;
  lastNextWaveAt = now;
  const bonus = ew.earlyWaveBonus;
  const earlyMode = ew.earlyWaveMode;
  const w = game.endlessWave + 1;
  game.endlessWave = w;
  updateEndlessAffixesForWave(w);
  updateStormForWave(w);
  game.nextWaveIn = 0;
  refreshCropStage('wave');
  scheduleWaveRandomEvent(w);
  const add = endlessQueue(w);
  game.activeSpawners = game.activeSpawners.filter((sp) => sp.queue.length);
  game.activeSpawners.push(makeSpawner(w, add, endlessSpawnInterval(w)));
  game.totalMobs += add.length;
  spawnWaveBoss(w);
  for (const q of players.values()) q.gold += bonus;
  tailRushSince = 0; tailRushAnnounced = false;
  broadcast({ type: 'next_wave_called', wave: w, added: add.length, bonus, early: true, mode: earlyMode, by: p.id, byName: p.name, ...gameInfo() });
}
function endlessWaveCleared() {
  if (game.phase !== 'combat') return;
  premiumShop.settleWave(game, players, activeRoom, game.endlessWave).catch(() => {}); // 💎 完成的波次入帳
  const w = game.endlessWave;
  for (const p of players.values()) {
    ensurePlayerProgression(p);
    p.careerStats.wavesCleared += 1;
    p.bestWave = Math.max(p.bestWave || 0, w);
    for (const tk of normalizeLoadout(p.activeLoadout, p.clearedStages)) grantMasteryExp(p, 'tower', tk, 15);
    grantPlayerExp(p, isBeanRun() ? PLAYER_EXP_GAIN.endlessWave : PLAYER_EXP_GAIN.wave, 'wave');
    for (const tk of normalizeLoadout(p.activeLoadout, p.clearedStages)) grantTowerMetaExp(p, tk, TOWER_META_EXP_GAIN.wave, 'wave');
    persistCombatProgress(p);
    checkAndAwardAchievements(p);
  }
  if (isBeanRun() && game.seedId && w >= BEAN_MILESTONE && w % BEAN_MILESTONE === 0 && w > (game.beanMilestone || 0)) {
    game.beanMilestone = w;
    game.beanBloomUntilWave = w + 2;
    broadcast({ type: 'bean_milestone', milestone: w, ...cropInfo() });
  }
  refreshCropStage('wave');
  // 波次推進後作物成長
  const stRun = stageDef();
  // 關卡最終波清完但關底 Boss 已不在場上（保險）：直接判定通關
  if (stRun && isStageRun() && w >= stRun.waves) { stageVictory(); return; }
  coinSystem.settle();
  // 波末只回收剩下的掉落金幣（50%），不另發固定過波獎勵
  const reward = 0;
  const floorBonus = 0;
  const minerRes = settleMinersForWave(w);
  for (const at of towers) if (at.type === 'aura') { const ao = players.get(at.ownerId); if (ao) incTowerBranchStat(ao, 'aura', 'waves', 1); }
  const isBossWave = !!(game.waveHadBoss || (w % 10 === 0) || (stRun && stRun.bossRush));
  const lvl = w % 3 === 0 ? (Math.random() < 0.5 ? 3 : 4) : (Math.random() < 0.5 ? 2 : 3);
  let drop = null;
  const bonusHammer = null;
  for (let ww = settledThrough + 1; ww <= w; ww++) {
    const q = quotaFor(ww);
    if (q.attrCap >= 1 && q.attribute < 1) {
      const d = tryWaveDrop(ww, makeLootItem('attribute', lvl), 3.2, 2.4);
      if (d && !drop) drop = publicDrop(d);
    }
  }
  settledThrough = Math.max(settledThrough, w);
  for (const p of players.values()) scheduleSave(p);

  // 🛒 20261229m 拿掉波末三選一：改為每波結束固定發金幣＋地板建材，並處理商人換貨
  const waveEndRes = grantWaveEndRewards(w, isBossWave);
  premiumBoost.resetWaveCoverage(game);
  merchantOnWaveCleared(w, isBossWave);

  const targetIslands = targetIslandsForWave(w);
  if (targetIslands > game.unlockedIslands) {
    game.unlockedIslands = Math.min(MONSTER_ISLANDS.length, game.unlockedIslands + 1);
    const newIsl = MONSTER_ISLANDS[game.unlockedIslands - 1];
    rebuildMonsterTiles();
    paveFreeShortestPathsForNewIslands(); // 20261223af 新怪物島解鎖時也免費鋪好最短石板路（與開局一致）
    if (!game.nativeTiles) game.nativeTiles = new Set();
    for (const k of game.monsterTiles) game.nativeTiles.add(k);
    for (const k of game.freePathTiles) game.nativeTiles.add(k);
    setAllPaths(computeIslandPaths(game.playerTiles, blockingTowerTileSet()));
    game.awaitingIslandLink = true;
    game.nextWaveIn = 0;
    const islandPayload = { id: newIsl.id, dir: newIsl.dir, label: newIsl.label, gx: newIsl.tile.gx, gz: newIsl.tile.gz, x: newIsl.pos.x, z: newIsl.pos.z };
    broadcast({ type: 'wave_cleared', wave: w, reward, floorBonus, minerTotalGold: minerRes.totalAll, isBossWave, drop, bonusHammer, nextWaveIn: 0, newIsland: islandPayload, waveEndFloor: waveEndRes.floor, ...gameInfo() });
    broadcast({ type: 'island_unlocked', island: islandPayload, wave: w, ...gameInfo() });
    return;
  }

  game.nextWaveIn = WAVE_PREP_SEC;
  broadcast({ type: 'wave_cleared', wave: w, reward, floorBonus, minerTotalGold: minerRes.totalAll, isBossWave, drop, bonusHammer, nextWaveIn: WAVE_PREP_SEC, waveEndFloor: waveEndRes.floor, ...gameInfo() });
}


// ==================== 🛒 20261229m 波末固定獎勵 ＋ 流浪商人 ====================
function grantWaveEndRewards(w, isBossWave) {
  const floor = grantFloorQuota(WAVE_END_FLOOR);
  for (const p of players.values()) {
    const rb = runBuffsOf(p);
    const overdrive = rb.goldOverdriveNext || 0;
    const baseAmount = waveEndGoldAmount(isBossWave, techOf(p).bountyPct || 0, overdrive);
    const amount = premiumBoost.scaleBoostInt(baseAmount, premiumBoost.waveRewardMult(game, p));
    rb.goldOverdriveNext = 0;
    p.gold = (p.gold || 0) + amount;
    if (p.ws) {
      send(p.ws, { type: 'wave_end_gold', wave: w, amount, isBossWave: !!isBossWave, gold: Math.floor(p.gold), floor, floorQuota: game.floorQuota, floorQuotaMax: FLOOR_MAX_QUOTA, overdrive });
      send(p.ws, invPayload(p));
    }
  }
  return { floor };
}

const merchant = {
  active: false, x: 0, z: 0, yaw: 0, tx: null, tz: null, wait: 0, moving: false,
  cell: null, shops: new Map(), openBy: new Set(), restockSeq: 0, flashUntil: 0, lastRestockWave: 0, rareStock: false, stockSerial: 0,
};
function merchantActive() { return merchant.active && game.phase === 'combat'; }

function merchantPathTiles() {
  const s = new Set();
  const addPath = (pth) => { if (Array.isArray(pth)) for (const pt of pth) { const { gx, gz } = worldToTile(pt.x, pt.z); s.add(tkey(gx, gz)); } };
  for (const isl of Object.values(game.islandPaths || {})) addPath(isl);
  // 尚未鋪路時，預覽路線也避開，免得鋪好後商人站在路上
  if (!s.size) { try { for (const isl of Object.values(computePreviewPaths() || {})) addPath(isl); } catch (e) { /* ignore */ } }
  s.add('0,0');
  return s;
}
function merchantWalkCells() {
  const pathTiles = merchantPathTiles();
  const blocked = blockingTowerTilesOf(towers);
  for (const k of ruinsGateBlockedTiles()) blocked.add(k);
  const land = unionTiles(game.playerTiles, game.monsterTiles);
  const out = [];
  for (let gx = -3; gx <= 3; gx++) for (let gz = -3; gz <= 3; gz++) {
    const k = tkey(gx, gz);
    if (!land.has(k) || pathTiles.has(k) || blocked.has(k)) continue;
    if (game.mazeStones && game.mazeStones.has(k)) continue;
    if (game.canyonWalls && game.canyonWalls.has(k)) continue;
    if (game.pillarTiles && game.pillarTiles.has(k)) continue;
    out.push({ gx, gz, k });
  }
  return out;
}
function merchantCellKey(x, z) { const { gx, gz } = worldToTile(x, z); return tkey(gx, gz); }
function merchantPlaceAt(cell) {
  const w = tileToWorld(cell.gx, cell.gz);
  merchant.x = w.x; merchant.z = w.z; merchant.cell = cell.k; merchant.tx = null; merchant.tz = null; merchant.wait = 1;
}
function merchantSpawn() {
  merchant.active = true;
  merchant.shops = new Map(); merchant.openBy = new Set();
  merchant.restockSeq = 0; merchant.flashUntil = 0; merchant.lastRestockWave = 0; merchant.rareStock = false;
  merchant.yaw = 0; merchant.moving = false;
  const cells = merchantWalkCells();
  // 偏好離中央樹 2 格左右的位置
  const pref = cells.filter((c) => Math.max(Math.abs(c.gx), Math.abs(c.gz)) === 2);
  const pick = (pref.length ? pref : cells)[0] || { gx: 2, gz: 2, k: '2,2' };
  merchantPlaceAt(pick);
  for (const p of players.values()) merchantShopOf(p);
}
function merchantDespawn() { merchant.active = false; merchant.shops = new Map(); merchant.openBy = new Set(); }

function merchantEnsureValid() {
  const cells = merchantWalkCells();
  if (!cells.length) return;
  const ok = new Set(cells.map((c) => c.k));
  const here = merchantCellKey(merchant.x, merchant.z);
  const targetOk = merchant.tx === null || ok.has(merchantCellKey(merchant.tx, merchant.tz));
  if (ok.has(here) && targetOk) return;
  if (ok.has(here)) { merchant.tx = null; merchant.tz = null; merchant.wait = 0.5; return; }
  // 目前位置或目標被塔／石頭佔走：移到最近的可走格
  const { gx, gz } = worldToTile(merchant.x, merchant.z);
  let best = cells[0], bd = Infinity;
  for (const c of cells) { const d = Math.abs(c.gx - gx) + Math.abs(c.gz - gz); if (d < bd) { bd = d; best = c; } }
  merchantPlaceAt(best);
}

function merchantTick(dt) {
  if (!merchantActive()) return;
  if (game.gameover) return;
  merchantEnsureValid();
  merchant.moving = false;
  if (merchant.openBy.size) { for (const id of [...merchant.openBy]) if (!players.has(id)) merchant.openBy.delete(id); }
  if (merchant.openBy.size) return; // 有任何玩家開著商店：商人停下
  if (merchant.tx === null) {
    merchant.wait -= dt;
    if (merchant.wait > 0) return;
    const cells = merchantWalkCells();
    const ok = new Set(cells.map((c) => c.k));
    const { gx, gz } = worldToTile(merchant.x, merchant.z);
    const neigh = [];
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (ok.has(tkey(gx + dx, gz + dz))) neigh.push({ gx: gx + dx, gz: gz + dz });
    if (!neigh.length) {
      if (cells.length && !ok.has(tkey(gx, gz))) merchantPlaceAt(cells[0]);
      merchant.wait = 1; return;
    }
    // 偶爾原地停留
    if (Math.random() < 0.25) { merchant.wait = 1 + Math.random() * 2; return; }
    const n = neigh[Math.floor(Math.random() * neigh.length)];
    const w = tileToWorld(n.gx, n.gz);
    merchant.tx = w.x + (Math.random() - 0.5) * 0.6; merchant.tz = w.z + (Math.random() - 0.5) * 0.6;
    // 目標點仍須落在該格內
    const tc = worldToTile(merchant.tx, merchant.tz);
    if (tc.gx !== n.gx || tc.gz !== n.gz) { merchant.tx = w.x; merchant.tz = w.z; }
    return;
  }
  const dx = merchant.tx - merchant.x, dz = merchant.tz - merchant.z;
  const d = Math.hypot(dx, dz);
  const step = MERCHANT_SPEED * dt;
  if (d <= step || d < 1e-4) { merchant.x = merchant.tx; merchant.z = merchant.tz; merchant.tx = null; merchant.tz = null; merchant.wait = 0.8 + Math.random() * 2.2; return; }
  merchant.x += dx / d * step; merchant.z += dz / d * step;
  merchant.yaw = Math.atan2(dx, dz);
  merchant.moving = true;
}

function merchantShopOf(p) {
  let sh = merchant.shops.get(p.id);
  if (!sh) {
    sh = { stockId: ++merchant.stockSerial, items: rollMerchantStock(merchant.rareStock), rerolls: 0, rare: merchant.rareStock };
    merchant.shops.set(p.id, sh);
  }
  return sh;
}
function merchantRestock(rare) {
  merchant.rareStock = !!rare;
  for (const p of players.values()) {
    merchant.shops.set(p.id, { stockId: ++merchant.stockSerial, items: rollMerchantStock(merchant.rareStock), rerolls: 0, rare: merchant.rareStock });
  }
  merchant.restockSeq++;
  merchant.flashUntil = Date.now() + 6000;
  broadcast({ type: 'merchant_restock', seq: merchant.restockSeq, rare: merchant.rareStock, wave: game.endlessWave });
  for (const p of players.values()) if (merchant.openBy.has(p.id)) sendMerchantShop(p);
}
function merchantOnWaveCleared(w, isBossWave) {
  if (!merchantActive()) return;
  if (w > 0 && w % MERCHANT_RESTOCK_EVERY === 0) { merchant.lastRestockWave = w; merchantRestock(!!isBossWave); }
  else if (isBossWave) merchantRestock(true);
}
function merchantPublic() {
  if (!merchantActive()) return null;
  return { x: r2(merchant.x), z: r2(merchant.z), yaw: r2(merchant.yaw), moving: merchant.moving, paused: merchant.openBy.size > 0, seq: merchant.restockSeq, flash: Date.now() < merchant.flashUntil, rare: merchant.rareStock };
}
function merchantNear(p) {
  return merchantActive() && Math.hypot((p.x || 0) - merchant.x, (p.z || 0) - merchant.z) <= MERCHANT_INTERACT_DIST;
}
function merchantShopPayload(p) {
  const sh = merchantShopOf(p);
  return {
    type: 'merchant_shop', stockId: sh.stockId, rare: !!sh.rare, gold: Math.floor(p.gold || 0),
    rerollCost: merchantRerollCost(sh.rerolls), wave: game.endlessWave,
    nextRestockWave: (Math.floor((game.endlessWave || 0) / MERCHANT_RESTOCK_EVERY) + 1) * MERCHANT_RESTOCK_EVERY,
    freeTower: p.freeTowerCharges || 0,
    weaponBuffLeft: p.weaponBuffUntil && p.weaponBuffUntil > Date.now() ? Math.ceil((p.weaponBuffUntil - Date.now()) / 1000) : 0,
    items: sh.items.map((it) => {
      const g = MERCHANT_GOODS_MAP[it.id] || {};
      return { slot: it.slot, id: it.id, rare: !!it.rare, sold: !!it.sold, icon: g.icon, name: g.name, desc: g.desc, price: g.price };
    }),
  };
}
function sendMerchantShop(p) { if (p && p.ws) send(p.ws, merchantShopPayload(p)); }

function merchantOpen(p) {
  const reject = (reason) => send(p.ws, { type: 'merchant_rejected', reason });
  if (!merchantActive() || game.gameover) return reject('商人目前不在場上');
  if (!merchantNear(p)) return reject('請靠近流浪商人再交易');
  merchantShopOf(p);
  merchant.openBy.add(p.id);
  sendMerchantShop(p);
}
function merchantClose(p) { merchant.openBy.delete(p.id); }
function merchantBuy(p, msg) {
  const reject = (reason) => { send(p.ws, { type: 'merchant_rejected', reason }); sendMerchantShop(p); };
  if (!merchantActive() || game.gameover) return reject('商人目前不在場上');
  if (!merchantNear(p)) return reject('離流浪商人太遠了，請靠近再購買');
  const sh = merchantShopOf(p);
  if (Number(msg.stockId) !== sh.stockId) return reject('商品已更新，請重新選擇');
  const it = sh.items.find((q) => q.slot === Number(msg.slot));
  if (!it) return reject('沒有這個商品');
  if (it.sold) return reject('這個商品已經買過了');
  const g = MERCHANT_GOODS_MAP[it.id];
  if (!g) return reject('沒有這個商品');
  if ((p.gold || 0) < g.price) return reject('金幣不足（需要 ' + g.price + 'G）');
  if (g.effect === 'freeUpgrades' && !towers.some((tw) => tw.ownerId === p.id && (tw.level || 1) < TOWER_MAX_LEVEL)) return reject('你場上沒有可以升級的防禦塔');
  if (g.effect === 'towerCap' && personalTowerCap(p) >= effectiveMaxTowers() && activePlayerCount() >= 2) return reject('全隊防禦塔上限已滿');
  it.sold = true;
  p.gold -= g.price;
  const summary = applyMerchantGood(p, g);
  send(p.ws, { type: 'merchant_bought', slot: it.slot, id: it.id, name: g.name, icon: g.icon, price: g.price, summary, gold: Math.floor(p.gold) });
  send(p.ws, invPayload(p));
  sendMerchantShop(p);
}
function merchantReroll(p, msg) {
  const reject = (reason) => { send(p.ws, { type: 'merchant_rejected', reason }); sendMerchantShop(p); };
  if (!merchantActive() || game.gameover) return reject('商人目前不在場上');
  if (!merchantNear(p)) return reject('離流浪商人太遠了');
  const sh = merchantShopOf(p);
  if (msg.stockId !== undefined && Number(msg.stockId) !== sh.stockId) return reject('商品已更新，請重新選擇');
  const cost = merchantRerollCost(sh.rerolls);
  if ((p.gold || 0) < cost) return reject('金幣不足（刷新需要 ' + cost + 'G）');
  p.gold -= cost;
  sh.rerolls++;
  sh.stockId = ++merchant.stockSerial;
  sh.items = rollMerchantStock(sh.rare);
  send(p.ws, { type: 'merchant_rerolled', cost, gold: Math.floor(p.gold) });
  send(p.ws, invPayload(p));
  sendMerchantShop(p);
}
function applyMerchantGood(p, g) {
  const rb = runBuffsOf(p);
  let needTowerSync = false, needGameSync = false;
  let summary = '';
  switch (g.effect) {
    case 'ratePct': rb.ratePct = +((rb.ratePct || 0) + g.v).toFixed(3); summary = '全塔攻速 +' + Math.round(g.v * 100) + '%'; needTowerSync = true; break;
    case 'dmgPct': rb.dmgPct = +((rb.dmgPct || 0) + g.v).toFixed(3); summary = '全塔傷害 +' + Math.round(g.v * 100) + '%'; needTowerSync = true; break;
    case 'rangePct': rb.rangePct = +((rb.rangePct || 0) + g.v).toFixed(3); summary = '全塔射程 +' + Math.round(g.v * 100) + '%'; needTowerSync = true; break;
    case 'crit': rb.critChance = +((rb.critChance || 0) + g.v).toFixed(3); rb.critDmg = +((rb.critDmg || 0) + (g.v2 || 0)).toFixed(3); summary = '暴擊率 +' + Math.round(g.v * 100) + '%、暴擊傷害 +' + Math.round((g.v2 || 0) * 100) + '%'; needTowerSync = true; break;
    case 'coreHp':
      game.coreMaxHp = (game.coreMaxHp || MAX_CORE_HP) + g.v;
      game.coreHp = Math.min(game.coreMaxHp, (game.coreHp || 0) + g.v);
      summary = '核心血量 +' + g.v + '（' + game.coreHp + '/' + game.coreMaxHp + '）'; needGameSync = true; break;
    case 'weaponBuff': {
      const now = Date.now();
      const base = p.weaponBuffUntil && p.weaponBuffUntil > now ? p.weaponBuffUntil : now;
      p.weaponBuffPct = Math.max(p.weaponBuffUntil && p.weaponBuffUntil > now ? (p.weaponBuffPct || 0) : 0, g.v);
      p.weaponBuffUntil = base + g.dur * 1000;
      summary = '武器傷害 +' + Math.round(p.weaponBuffPct * 100) + '%（剩 ' + Math.ceil((p.weaponBuffUntil - now) / 1000) + ' 秒）';
      send(p.ws, { type: 'weapon_buff', pct: p.weaponBuffPct, until: p.weaponBuffUntil, serverNow: now });
      break;
    }
    case 'freeTower': p.freeTowerCharges = (p.freeTowerCharges || 0) + 1; summary = '下一座建造的防禦塔免費'; break;
    case 'freeUpgrades': {
      let up = 0;
      for (let k = 0; k < g.v; k++) {
        const avail = towers.filter((tw) => tw.ownerId === p.id && (tw.level || 1) < TOWER_MAX_LEVEL);
        if (!avail.length) break;
        const t = avail[Math.floor(Math.random() * avail.length)];
        t.level = (t.level || 1) + 1;
        if (t.type === 'barracks') syncBarracksSoldiers(t);
        if (t.type === 'miner') refreshMinerOreTarget(t);
        up++;
      }
      summary = '免費升級 ' + up + ' 座防禦塔'; needTowerSync = true; break;
    }
    case 'floor': { const added = grantFloorQuota(g.v); summary = '全隊地板建材 +' + added; needGameSync = true; break; }
    case 'towerCap':
      rb.extraTowerCap = (rb.extraTowerCap || 0) + g.v;
      game.extraTeamTowerCap = (game.extraTeamTowerCap || 0) + g.v;
      summary = '個人防禦塔上限 +' + g.v; needGameSync = true; needTowerSync = true; break;
    case 'discountPct': rb.buildDiscount = Math.min(0.36, +((rb.buildDiscount || 0) + g.v).toFixed(3)); summary = '建塔／升塔費用 -' + Math.round(rb.buildDiscount * 100) + '%'; break;
    case 'overdrivePct': rb.goldOverdriveNext = +((rb.goldOverdriveNext || 0) + g.v).toFixed(3); summary = '下波挖礦與波末金幣 +' + Math.round(rb.goldOverdriveNext * 100) + '%'; break;
    case 'armorPierce': rb.armorPierce = Math.min(1, +((rb.armorPierce || 0) + g.v).toFixed(3)); summary = '無視敵人 ' + Math.round(rb.armorPierce * 100) + '% 護甲'; needTowerSync = true; break;
    default: summary = '已購買';
  }
  if (needTowerSync) { recomputeAuras(); broadcast({ type: 'towers_sync', towers: towers.map(publicTower), soldiers: soldiers.map(publicSoldier) }); }
  if (needGameSync) broadcast({ type: 'path_updated', ...lightGameInfo() });
  return summary;
}
function weaponBuffMult(p) {
  if (p && p.weaponBuffUntil && Date.now() < p.weaponBuffUntil) return 1 + (p.weaponBuffPct || 0);
  return 1;
}

function startWaveDraftForAll(wave, isBossWave) {
  if (!game.waveDrafts) game.waveDrafts = new Map();
  game.waveDrafts.clear();
  const expiresAt = Date.now() + WAVE_DRAFT_DURATION_SEC * 1000;
  for (const p of players.values()) {
    const rb = runBuffsOf(p);
    const bountyPct = techOf(p).bountyPct || 0;
    const overdrivePct = rb.goldOverdriveNext || 0;
    const choices = rollWaveDraftChoices(wave, isBossWave, { bountyPct, overdrivePct, floorQuota: game.floorQuota });
    rb.goldOverdriveNext = 0;
    game.waveDrafts.set(p.id, { wave, isBossWave, choices, expiresAt, picked: false });
    if (p.ws) {
      send(p.ws, { type: 'wave_draft', wave, isBossWave, durationSec: WAVE_DRAFT_DURATION_SEC, expiresAt, serverNow: Date.now(), choices });
    }
  }
}

function pickDefaultDraftCard(choices) {
  if (!Array.isArray(choices) || !choices.length) return null;
  const rank = { legendary: 3, rare: 2, common: 1 };
  let best = choices[0];
  for (const c of choices) {
    if ((rank[c.rarity] || 0) > (rank[best.rarity] || 0)) best = c;
  }
  return best;
}

function applyWaveDraftCard(p, wave, cardId, isAuto = false) {
  if (!p || !game.waveDrafts) return false;
  const entry = game.waveDrafts.get(p.id);
  if (!entry || entry.picked || entry.wave !== wave) return false;
  const picked = entry.choices.find((c) => c.id === cardId) || (isAuto ? pickDefaultDraftCard(entry.choices) : null);
  if (!picked) return false;
  entry.picked = true;
  const def = WAVE_DRAFT_CARD_MAP[picked.id];
  if (!def) return false;
  const rb = runBuffsOf(p);
  let summary = picked.icon + ' ' + picked.name;
  let needTowerSync = false;
  let needGameSync = false;

  // 每張卡都附帶骰出的隨機金幣（以發給玩家時骰出的 picked.gold 為準，不再重算、不重複疊加）
  const cardGold = Math.max(0, Math.floor(Number(picked.gold) || 0)) || computeDraftGoldAmount(def, wave, techOf(p).bountyPct || 0, 0);
  let totalGoldGained = cardGold;
  if (cardGold > 0) {
    p.gold = (p.gold || 0) + cardGold;
    if (def.baseGold && def.cat === 'econ') summary += '：+' + cardGold + 'G';
  }
  if (def.floor) {
    const added = grantFloorQuota(def.floor);
    summary += '：地板建材 +' + added;
    needGameSync = true;
  }
  if (def.towerCap) {
    rb.extraTowerCap = (rb.extraTowerCap || 0) + def.towerCap;
    game.extraTeamTowerCap = (game.extraTeamTowerCap || 0) + def.towerCap;
    summary += '：個人防禦塔上限 +' + def.towerCap;
    needGameSync = true;
  }
  if (def.dmgPct) { rb.dmgPct = +((rb.dmgPct || 0) + def.dmgPct).toFixed(3); summary += '：全塔傷害 +' + Math.round(def.dmgPct * 100) + '%'; needTowerSync = true; }
  if (def.ratePct) { rb.ratePct = +((rb.ratePct || 0) + def.ratePct).toFixed(3); summary += '：全塔攻速 +' + Math.round(def.ratePct * 100) + '%'; needTowerSync = true; }
  if (def.rangePct) { rb.rangePct = +((rb.rangePct || 0) + def.rangePct).toFixed(3); summary += '：全塔射程 +' + Math.round(def.rangePct * 100) + '%'; needTowerSync = true; }
  if (def.critChance) { rb.critChance = +((rb.critChance || 0) + def.critChance).toFixed(3); needTowerSync = true; }
  if (def.critDmg) { rb.critDmg = +((rb.critDmg || 0) + def.critDmg).toFixed(3); summary += '：暴擊+' + Math.round((def.critChance || 0) * 100) + '% / 暴傷+' + Math.round(def.critDmg * 100) + '%'; needTowerSync = true; }
  if (def.freeUpgrades) {
    const cands = towers.filter((tw) => tw.ownerId === p.id && (tw.level || 1) < TOWER_MAX_LEVEL);
    let upCount = 0;
    for (let k = 0; k < def.freeUpgrades; k++) {
      const avail = cands.filter((tw) => (tw.level || 1) < TOWER_MAX_LEVEL);
      if (!avail.length) break;
      const pickT = avail[Math.floor(Math.random() * avail.length)];
      pickT.level = (pickT.level || 1) + 1;
      if (pickT.type === 'barracks') syncBarracksSoldiers(pickT);
      if (pickT.type === 'miner') refreshMinerOreTarget(pickT);
      upCount++;
    }
    const missed = Math.max(0, def.freeUpgrades - upCount);
    const fbGold = missed * (def.fallbackGold || 160);
    if (fbGold > 0) { p.gold = (p.gold || 0) + fbGold; totalGoldGained += fbGold; }
    summary += upCount > 0 ? ('：免費升級 ' + upCount + ' 座防禦塔' + (fbGold > 0 ? ' ＋' + fbGold + 'G' : '')) : ('：無可升塔，折換 +' + fbGold + 'G');
    needTowerSync = true;
  }
  if (def.coreHp) {
    game.coreMaxHp = (game.coreMaxHp || MAX_CORE_HP) + def.coreHp;
    game.coreHp = Math.min(game.coreMaxHp, (game.coreHp || 0) + def.coreHp);
    summary += '：核心血量 +' + def.coreHp + '（' + game.coreHp + '/' + game.coreMaxHp + '）';
    needGameSync = true;
  }
  if (def.overdrivePct) {
    rb.goldOverdriveNext = +((rb.goldOverdriveNext || 0) + def.overdrivePct).toFixed(3);
    summary += '：下波挖礦與金錢卡 +' + Math.round(def.overdrivePct * 100) + '%';
  }
  if (def.frostSlow) {
    game.frostDomainSlow = Math.min(0.28, +((game.frostDomainSlow || 0) + def.frostSlow).toFixed(3));
    summary += '：全場敵人移速 -' + Math.round(game.frostDomainSlow * 100) + '%';
  }
  if (def.armorPierce) {
    rb.armorPierce = Math.min(1.0, +((rb.armorPierce || 0) + def.armorPierce).toFixed(3));
    summary += '：無視敵人 ' + Math.round(rb.armorPierce * 100) + '% 護甲';
  }
  if (def.discountPct) {
    rb.buildDiscount = Math.min(0.36, +((rb.buildDiscount || 0) + def.discountPct).toFixed(3));
    summary += '：建塔／升塔費用 -' + Math.round(rb.buildDiscount * 100) + '%';
  }

  if (!(def.baseGold && def.cat === 'econ') && cardGold > 0) summary += ' ＋' + cardGold + ' G';

  if (needTowerSync) {
    recomputeAuras();
    broadcast({ type: 'towers_sync', towers: towers.map(publicTower), soldiers: soldiers.map(publicSoldier) });
  }
  if (needGameSync) {
    broadcast({ type: 'path_updated', ...lightGameInfo() });
  }
  send(p.ws, invPayload(p));
  send(p.ws, {
    type: 'wave_draft_applied',
    wave,
    card: picked,
    auto: !!isAuto,
    summary,
    cardGold,
    goldGained: totalGoldGained,
    gold: Math.floor(p.gold || 0),
    floorQuota: game.floorQuota,
    floorQuotaMax: FLOOR_MAX_QUOTA,
    maxTowers: effectiveMaxTowers(),
    personalTowerCap: personalTowerCap(p),
    coreHp: game.coreHp,
    maxCoreHp: game.coreMaxHp || MAX_CORE_HP,
    runBuffs: { ...rb },
  });

  let allPicked = true;
  for (const [pid, dr] of game.waveDrafts.entries()) {
    if (players.has(pid) && !dr.picked) { allPicked = false; break; }
  }
  if (allPicked && game.autoNextWave === false) {
    // 自動下一波關閉：全員選完也不自動開波，維持波間休整等玩家按 [N]
  } else if (allPicked && game.autoNextWave !== false && game.nextWaveIn > 1) {
    game.nextWaveIn = 1; // 自動下一波開啟：選完三選一後留 1 秒緩衝再自動開下一波
    broadcast({ type: 'path_updated', ...lightGameInfo() });
  } else if (allPicked && game.nextWaveIn > 3) {
    game.nextWaveIn = 3;
    broadcast({ type: 'path_updated', ...lightGameInfo() });
  }
  return true;
}

function waveDraftTick() {
  if (!game.waveDrafts || !game.waveDrafts.size) return;
  const now = Date.now();
  for (const [pid, entry] of [...game.waveDrafts.entries()]) {
    if (entry.picked) continue;
    const p = players.get(pid);
    if (!p) { entry.picked = true; continue; }
    if (now >= entry.expiresAt) {
      const defCard = pickDefaultDraftCard(entry.choices);
      if (defCard) applyWaveDraftCard(p, entry.wave, defCard.id, true);
      else entry.picked = true;
    }
  }
}

function continueAfterIsland(p) {
  const reject = (reason) => send(p.ws, { type: 'continue_rejected', reason });
  if (game.gameover || game.coreHp <= 0) return reject('遊戲已結束');
  if (!game.awaitingIslandLink || game.crystalState !== 'active') return reject('目前不需要等待怪物島連接');
  if (!allIslandsConnected()) return reject('請先鋪地板連接所有怪物島才能繼續挑戰');
  game.awaitingIslandLink = false;
  startEndlessWave(game.endlessWave + 1);
  broadcast({ type: 'wave_started', wave: game.endlessWave, continuedAfterIsland: true, by: p.id, byName: p.name, ...gameInfo() });
}

function removeTile(p, msg) {
  const gx = msg.gx, gz = msg.gz;
  const reject = (reason) => send(p.ws, { type: 'tile_remove_rejected', reason });
  if (game.gameover) return reject('遊戲已結束');
  if (!Number.isInteger(gx) || !Number.isInteger(gz)) return reject('這裡不能拆除');
  const key = tkey(gx, gz);
  if (game.mazeStones && game.mazeStones.has(key)) {
    // 20261228m 🧱 拆路障石頭：移除石頭、退還 1 地板建材，地面怪立即重算路線
    game.mazeStones.delete(key);
    const stoneRefund = grantFloorQuota(1);
    recomputePath();
    broadcast({ type: 'stone_removed', gx, gz, by: p.id, floorRefund: stoneRefund, floorQuota: game.floorQuota, floorQuotaMax: FLOOR_MAX_QUOTA, ...mazeStonesInfo(), path: game.currentPath, paths: game.islandPaths, islands: publicIslands() });
    return;
  }
  if ((game.playerTiles.has(key) || game.monsterTiles.has(key)) && isNativeTile(gx, gz, key)) return reject(NATIVE_TILE_LOCKED_MSG);
  if (!game.playerTiles.has(key)) return reject('這裡沒有可拆的地板');
  if (game.monsterTiles.has(key)) return reject('怪物島的地板不能拆除');
  if (isStarterPlayerTile(gx, gz)) return reject(NATIVE_TILE_LOCKED_MSG);
  if (game.highlandTiles.has(key)) return reject('高地岩盤不能拆除');
  const tt = towerTileSet();
  if (tt.has(key)) return reject('上面有砲台或陷阱，不能拆除');
  const blk = blockingTowerTileSet();
  const curPaths = computeIslandPaths(game.playerTiles, blk);
  const nextTiles = new Set(game.playerTiles); nextTiles.delete(key);
  const nextPaths = computeIslandPaths(nextTiles, blk);
  // 防堵死軟保護：任何已連通的怪物島，不能把最後一條路徑拆斷（尚未連通時則允許自由修正）
  for (const isl of activeIslands()) {
    if (curPaths[isl.id] && !nextPaths[isl.id]) {
      return reject('不能拆斷最後一條連通路線，請先鋪出替代繞路再拆除');
    }
  }
  const wasFreePath = game.freePathTiles.delete(key);
  game.playerTiles.delete(key);
  const floorRefund = wasFreePath ? 0 : grantFloorQuota(1);
  setAllPaths(nextPaths);
  if (game.crystalState === 'active') remapMobsToPath();
  if (!game.currentPath && (game.crystalState === 'ready' || game.crystalState === 'shattered')) game.crystalState = 'dormant';
  broadcast({ type: 'tile_removed', gx, gz, by: p.id, wasFreePath, floorRefund, floorQuota: game.floorQuota, floorQuotaMax: FLOOR_MAX_QUOTA, playerTiles: [...game.playerTiles], freePathTiles: [...game.freePathTiles], ...lightGameInfo(), path: game.currentPath, paths: game.islandPaths, islands: publicIslands() });
}

function placeTile(p, msg) {
  const gx = msg.gx, gz = msg.gz;
  const reject = (reason) => send(p.ws, { type: 'tile_rejected', reason, gold: p.gold });
  if (game.phase !== 'combat') return reject('主城安全島不能擴建地板，請先點中央核心選擇關卡出征');
  if (game.gameover) return reject('遊戲已結束');
  if (game.canyonWalls.has(tkey(gx, gz))) return reject(game.stage === 'ruins' ? '這裡是遺跡岩壁，無法鋪設地板' : '這裡是天然峽谷岩壁，無法鋪設地板');
  if (game.stage === 'ruins') return reject('雙路古代遺跡的路線是固定的，不能另外鋪地板');
  if (game.pillarTiles.has(tkey(gx, gz))) return reject('柱子阻擋，無法在此鋪設地板');
  if (Number.isInteger(gx) && Number.isInteger(gz) && (game.playerTiles.has(tkey(gx, gz)) || game.monsterTiles.has(tkey(gx, gz)))) {
    // 20261228m 🧱 在既有可行走地板上使用地板工具 → 放置路障石頭（消耗 1 地板建材）
    if (!game.mazeStones) game.mazeStones = new Set();
    const chk = mazeStoneCheck(gx, gz, mazeStoneContext());
    if (!chk.ok) return reject(chk.reason);
    game.mazeStones.add(tkey(gx, gz));
    game.floorQuota = Math.max(0, (game.floorQuota || 0) - 1);
    recomputePath();
    broadcast({ type: 'stone_placed', gx, gz, by: p.id, floorDelta: -1, floorQuota: game.floorQuota, floorQuotaMax: FLOOR_MAX_QUOTA, ...mazeStonesInfo(), path: game.currentPath, paths: game.islandPaths, islands: publicIslands() });
    return;
  }
  if (game.highlandTiles.has(tkey(gx, gz))) return reject('這裡是高地岩盤，無法鋪設地板');
  if (!canPlaceTile(gx, gz, game.playerTiles, game.monsterTiles)) return reject('這裡不能鋪設地板（只能鋪在地圖範圍內的空海面）');
  if (p.gold < FLOOR_COST) return reject('金幣不足');
  if ((game.floorQuota || 0) < 1) return reject('地板建材不足！清波、敲金礦、開空投或拆舊地板可補充');
  p.gold -= FLOOR_COST;
  game.floorQuota = Math.max(0, (game.floorQuota || 0) - 1);
  const wasAllConnected = allIslandsConnected();
  game.playerTiles.add(tkey(gx, gz));
  broadcast({ type: 'tile_placed', gx, gz, by: p.id, gold: p.gold, floorDelta: -1, floorQuota: game.floorQuota, floorQuotaMax: FLOOR_MAX_QUOTA, playerTiles: [...game.playerTiles] });
  recomputePath();
  if (game.currentPath && game.crystalState === 'dormant') {
    game.crystalState = 'ready';
    broadcast({ type: 'crystal_ready', ...gameInfo() });
  }
  if (game.awaitingIslandLink && !wasAllConnected && allIslandsConnected()) {
    broadcast({ type: 'island_link_ready', ...gameInfo() });
  }
}
// ---------- 20261223x 🌿 種下難度種子後 3 秒自動開戰（伺服器權威倒數，全房同步） ----------
const SEED_AUTOSTART_MS = 3000;
function seedStartReady() {
  return game.phase === 'combat' && !!game.seedId && !game.gameover && game.coreHp > 0
    && (game.crystalState === 'ready' || game.crystalState === 'shattered') && !!game.currentPath;
}
function seedStartLeftMs() { return game.seedStartAt ? Math.max(0, game.seedStartAt - Date.now()) : 0; }
function seedStartInfo() { return { seedStartLeftMs: Math.ceil(seedStartLeftMs()), seedStartPending: !!game.seedStartPending, autoNextWave: game.autoNextWave !== false, serverNow: Date.now() }; }
function armSeedAutoStart() {
  if (!game.seedId || game.phase !== 'combat' || game.crystalState === 'active') return;
  if (seedStartReady()) { game.seedStartAt = Date.now() + SEED_AUTOSTART_MS; game.seedStartPending = false; }
  else { game.seedStartAt = 0; game.seedStartPending = true; } // 路徑尚未連通：等水晶連通後再開始 3 秒倒數
}
function clearSeedAutoStart() { game.seedStartAt = 0; game.seedStartPending = false; }
function seedAutoStartTick() {
  if (game.seedStartPending && !game.seedStartAt && seedStartReady()) {
    game.seedStartAt = Date.now() + SEED_AUTOSTART_MS; game.seedStartPending = false;
    broadcast({ type: 'seed_autostart', ...cropInfo(), ...gameInfo() });
  }
  if (!game.seedStartAt) return;
  if (!seedStartReady()) { clearSeedAutoStart(); broadcast({ type: 'seed_autostart_cancel', ...cropInfo(), ...gameInfo() }); return; }
  if (Date.now() >= game.seedStartAt) {
    clearSeedAutoStart();
    startChallenge(null, { difficulty: 'endless', auto: true });
  }
}
function setAutoNextWave(p, msg) {
  const on = !!msg.on;
  game.autoNextConfigured = true;
  if ((game.autoNextWave !== false) === on) { send(p.ws, { type: 'auto_next_state', ...seedStartInfo() }); return; }
  game.autoNextWave = on;
  // 波間休整中切換：開啟時若全員已選完三選一，1 秒緩衝後自動開下一波；關閉時暫停自動倒數
  if (game.nextWaveIn > 0 && on && !waveDraftPending()) game.nextWaveIn = Math.min(game.nextWaveIn, 1);
  broadcast({ type: 'auto_next_changed', by: p.id, byName: p.name, ...seedStartInfo(), ...gameInfo() });
}
function waveDraftPending() {
  if (!game.waveDrafts || !game.waveDrafts.size) return false;
  for (const [pid, dr] of game.waveDrafts.entries()) if (players.has(pid) && !dr.picked) return true;
  return false;
}
function startChallenge(p, msg) {
  const diff = DIFFICULTIES[msg.difficulty || 'endless'] || DIFFICULTIES.endless; // 只留無盡模式：未指定難度時預設 endless
  const reject = (reason) => { if (p) send(p.ws, { type: 'challenge_rejected', reason }); };
  if (!diff) return reject('未知的難度');
  if (game.phase !== 'combat') return reject('請先在主城點中央核心選擇關卡出征');
  if (game.gameover || game.coreHp <= 0) return reject('遊戲已結束');
  if (!(game.crystalState === 'ready' || game.crystalState === 'shattered')) return reject('怪物水晶尚未連通或挑戰進行中');
  if (!game.currentPath) return reject('尚未連通怪物水晶');
  if (!game.seedId) return reject('🌱 請先到中央沃土土坑按 [E] 種下難度種子！');
  game.difficulty = diff.id;
  mobs = [];
  clearPendingProjectiles();
  electricFields = [];
  if (diff.id === 'endless') { startEndlessWave(1); }
  else { game.endlessWave = 0; game.nextWaveIn = 0; const q = buildQueue(diff); game.activeSpawners = [makeSpawner(0, q, SPAWN_INTERVAL)]; game.totalMobs = q.length; }
  game.crystalState = 'active';
  clearSeedAutoStart();
  const chSt = STAGES[game.stage];
  broadcast({ type: 'challenge_started', difficulty: diff.id, label: diff.label, stageName: chSt && game.stage !== 'endless' ? chSt.name : '', by: p ? p.id : (game.seedBy || ''), auto: !!(msg && msg.auto), ...gameInfo() });
}
function resetCrystal(p) {
  if (game.crystalState !== 'shattered' || game.gameover) return;
  game.crystalState = game.currentPath ? 'ready' : 'dormant';
  broadcast({ type: 'crystal_reset', ...gameInfo() });
}
let lastRestartAt = 0;
let lastSpeedToggleAt = 0;
function fullReset() {
  initWorld();
  // 重新開始：保留登入玩家身上的裝備與背包（帳號進度不因重開而消失），訪客則重置
  for (const p of players.values()) {
    resetPlayerTechBuffs(p);
    p.gold = p.startGold || START_GOLD; p.kills = 0; p.hp = p.maxHp || 100; p.damageDealt = 0; p.towerStats = {}; p.matchTowersBuilt = 0; resetMatchWeaponState(p);
    p.activeLoadout = normalizeLoadout(p.towerLoadout, p.clearedStages);
    if (!p.accountKey) { p.inventory = []; p.equippedGun = makeLootItem('weapon', 1, 'rifle'); p.equippedBlade = makeLootItem('weapon', 1, 'blade'); }
    send(p.ws, invPayload(p));
    send(p.ws, metaPayload(p));
  }
  broadcast({ type: 'game_restart', ...gameInfo() });
}

// ---------- combat ----------
// 💜 20261228a 魅惑怪的互毆傷害大幅降低（原本基礎 8～18），改為以防禦卡位為主
const CHARM_HIT_MULT = 0.3;
function charmBarricadePoke(m, opp, sdt) {
  if (!opp || opp._dead) return;
  m.charmAtkCd = (m.charmAtkCd || 0) - sdt;
  if (m.charmAtkCd > 0) return;
  m.charmAtkCd = m.charmRage ? 0.75 / 1.35 : 0.75;
  const base = m.kind === 'golem' ? 18 : m.kind === 'goblin' ? 11 : 8;
  const cDmg = Math.max(1, Math.round(base * CHARM_HIT_MULT * (m.charmedDmgMult || 1)));
  damageMob(m.charmedBy || 'tower', opp, cDmg, false, 0, 'charm');
  if (m.charmDrain && m.hp > 0 && !m._dead) m.hp = Math.min(m.maxHp || m.hp, m.hp + Math.max(1, Math.round((m.maxHp || 1) * 0.02)));
  emitGearFx({ kind: 'charm_hit', from: { x: r2(m.x), y: r2(m.y + 0.9), z: r2(m.z) }, to: { x: r2(opp.x), y: r2(opp.y + 0.9), z: r2(opp.z) } });
}
const CHARM_BARRICADE_MAX_BLOCK = 3; // 魅惑路障同時最多擋住的普通怪數
const CHARM_IMMUNE_SEC = 6.0; // 魅惑結束後的免疫時間（秒）
const isHeavyMob = (k) => k === 'golem' || k === 'ice_titan' || k === 'obsidian_knight';
const mobCenter = (m) => ({ x: m.x, y: m.y + (m.boss ? 2.4 : m.flying ? 0.6 : isHeavyMob(m.kind) ? 1.15 : 0.75), z: m.z });
const mobRadius = (m) => (m.boss ? 2.3 : isHeavyMob(m.kind) ? 1.2 : 0.95);
function raySphere(o, d, c, r) {
  const ox = o.x - c.x, oy = o.y - c.y, oz = o.z - c.z;
  const b = ox * d.x + oy * d.y + oz * d.z;
  const cc = ox * ox + oy * oy + oz * oz - r * r;
  const disc = b * b - cc;
  if (disc < 0) return null;
  const t = -b - Math.sqrt(disc);
  return t >= 0 ? t : (cc < 0 ? 0 : null);
}
// 怪物水晶本體（挑戰中可被攻擊）
const crystalCenter = () => ({ x: CRYSTAL_POS.x, y: CRYSTAL_POS.y + 3.2, z: CRYSTAL_POS.z });

// ---------- 傷害統計 ----------
function creditPlayer(by) {
  if (typeof by === 'number') return players.get(by) || null;
  if (typeof by === 'string' && by.startsWith('tower:')) {
    const t = towerById.get(Number(by.slice(6)));
    if (!t) return null;
    return players.get(t.ownerId) || t.ownerRef || null;
  }
  return null;
}
// 每位玩家當局各防禦塔傷害統計：towerStats[type] = { total, maxHit }（含護盾吸收，與傷害排行榜同一計法）
function recordTowerDamage(by, amount) {
  if (!(amount > 0) || typeof by !== 'string' || !by.startsWith('tower:')) return;
  const t = towerById.get(Number(by.slice(6)));
  if (!t || !t.type) return;
  snapshotTowerDamage(t);
  towerDamageLog.get(t.id).totalDamage += Math.round(amount);
  const owner = players.get(t.ownerId);
  if (!owner) return;
  if (!owner.towerStats) owner.towerStats = {};
  const n = Math.round(amount);
  const st = owner.towerStats[t.type] || (owner.towerStats[t.type] = { total: 0, maxHit: 0 });
  st.total += n;
  if (n > st.maxHit) st.maxHit = n;
  if (!owner._towerExpBuf) owner._towerExpBuf = {};
  owner._towerExpBuf[t.type] = (owner._towerExpBuf[t.type] || 0) + n;
  if (owner._towerExpBuf[t.type] >= 150) {
    const expGain = Math.min(20, Math.floor(owner._towerExpBuf[t.type] / 150));
    owner._towerExpBuf[t.type] -= expGain * 150;
    grantMasteryExp(owner, 'tower', t.type, expGain);
  }
}
// 🧊 控場改版（方案 A）：凍結／定身不再讓怪物停在原地，改為「強緩速」，並保留最低移速下限
const FREEZE_SLOW_MULT = 0.25;   // 凍結：減速 75%（吃 slowResist 減免）
const ROOT_SLOW_MULT = 0.30;     // 定身：減速 70%（吃 slowResist 減免）
const NORMAL_SLOW_MULT = 0.45;   // 一般緩速：減速 55%（吃 slowResist 減免）
const MIN_MOB_SPEED_MULT = 0.22; // 普通怪：所有緩速疊加後最低保留 22% 原速
const MIN_BOSS_SPEED_MULT = 0.30; // Boss：所有緩速疊加後最低保留 30% 原速
// 只計算控場造成的減速係數（凍結／定身狀態旗標本身保留，易傷、破甲、碎冰、連攜與前端 frozen/rooted 特效不受影響）
function ccSlowMult(m) {
  const resist = Math.max(0, Math.min(1, m.slowResist || 0));
  let slow = 1;
  if (m.slowLeft > 0) slow *= NORMAL_SLOW_MULT + resist * (1 - NORMAL_SLOW_MULT);
  if (m.freezeLeft > 0) slow *= FREEZE_SLOW_MULT + resist * (1 - FREEZE_SLOW_MULT);
  if (m.rootLeft > 0) slow *= ROOT_SLOW_MULT + resist * (1 - ROOT_SLOW_MULT);
  if (m.flinchLeft > 0) slow *= (m.boss ? 0.85 : 0.22);
  return slow;
}
// 完整移速係數：控場減速 → 詛咒地塊 → 新怪物陣營（免疫減速／加速）→ 尾段衝刺，最後套用最低移速下限
function mobMoveSlowMult(m) {
  let slow = ccSlowMult(m);
  if (slow > 0 && game.curseTiles.length && inCurseTile(m.x, m.z) && !NEW_MOB_TYPES[m.kind]?.curseImmune) slow *= (1 - ((game.terrainBuffs && game.terrainBuffs.curseSlow) || CURSE_TILE_SLOW));
  if (m.faction) { if (NEW_MOB_TYPES[m.kind]?.slowImmune && m.slowLeft > 0 && !(m.freezeLeft > 0) && !(m.rootLeft > 0)) slow = 1; slow *= newMobSpeedMult(m); }
  if (m.tailRush && slow > 0) slow = Math.max(slow, 1);
  if (slow < 1) slow = Math.max(slow, m.boss ? MIN_BOSS_SPEED_MULT : MIN_MOB_SPEED_MULT);
  return slow;
}
// 🛡️ 位移保護：任何把怪物往回推的擊退／拉回，同一隻怪在保護時間內不會再次被往回推，避免被多座塔輪流擊退無限卡在原地
const DISPLACE_IMMUNE_MS = 3000;      // 普通怪 3 秒
const DISPLACE_IMMUNE_BOSS_MS = 2000; // Boss 2 秒
function canDisplaceMob(m, nowMs = Date.now()) { return !((m.kbImmuneUntil || 0) > nowMs); }
function brPtOf(st) {
  return (st && st.branch && st.personalTech && st.personalTech.br) ? (st.personalTech.br[st.branch] || null) : null;
}
function applyStagger(m, sec, immuneMs = 4000, bossImmune = false) {
  if (!m || m._dead) return false;
  if (bossImmune && m.boss) return false;
  const nowS = Date.now();
  if ((m.staggerImmuneUntil || 0) > nowS) return false;
  const dur = m.boss ? sec * 0.5 : sec;
  m.staggerImmuneUntil = nowS + immuneMs;
  if (m.boss) m.slowLeft = Math.max(m.slowLeft || 0, dur);
  else m.rootLeft = Math.max(m.rootLeft || 0, dur);
  return true;
}
function resetWaveEconomyCounters() {
  game.waveMarkGold = 0;
  game.waveMinerTechGold = 0;
  for (const tw of towers) {
    tw._waveExtraGold = 0;
    tw._waveMarkKills = 0;
    tw._waveWantedDone = false;
    tw._waveAuraKills = 0;
    tw._waveLaserHit = false;
    tw._waveLaserGold = 0;
  }
}
function grantCappedMarkGold(owner, tower, amount, towerCap = 18) {
  if (!owner || amount <= 0) return 0;
  const teamLeft = Math.max(0, 60 - (game.waveMarkGold || 0));
  const twLeft = tower ? Math.max(0, towerCap - (tower._waveExtraGold || 0)) : teamLeft;
  const give = Math.min(amount, teamLeft, twLeft);
  if (give <= 0) return 0;
  game.waveMarkGold = (game.waveMarkGold || 0) + give;
  if (tower) tower._waveExtraGold = (tower._waveExtraGold || 0) + give;
  owner.gold = (owner.gold || 0) + give;
  send(owner.ws, invPayload(owner));
  return give;
}
function grantCappedMinerTechGold(owner, tower, amount, towerCap = 24) {
  if (!owner || amount <= 0) return 0;
  const teamLeft = Math.max(0, 24 - (game.waveMinerTechGold || 0));
  const twLeft = tower ? Math.max(0, towerCap - (tower._waveLaserGold || 0)) : teamLeft;
  const give = Math.min(amount, teamLeft, twLeft);
  if (give <= 0) return 0;
  game.waveMinerTechGold = (game.waveMinerTechGold || 0) + give;
  if (tower) tower._waveLaserGold = (tower._waveLaserGold || 0) + give;
  owner.gold = (owner.gold || 0) + give;
  send(owner.ws, invPayload(owner));
  return give;
}
function markDisplaced(m, nowMs = Date.now()) { m.kbImmuneUntil = nowMs + (m.boss ? DISPLACE_IMMUNE_BOSS_MS : DISPLACE_IMMUNE_MS); }
// ---------- 20261229i 武器打擊感：命中標記（wk 武器 / wt 輕重 0 輕 1 中 2 重）＋沿路徑小擊退 ----------
const WEAPON_FX_INFO = {
  weapon_stick: ['wooden_stick', 0], weapon_crossbow: ['insect_crossbow', 0],
  weapon_boomerang_out: ['alien_boomerang', 0], weapon_boomerang_back: ['alien_boomerang', 0], weapon_boomerang_apex: ['alien_boomerang', 0],
  weapon_summon_bite: ['insect_staff', 0], weapon_amp: ['alien_amplifier', 0],
  weapon_spear: ['sky_spear', 1], weapon_spear_frost: ['sky_spear', 1], weapon_bow: ['sky_bow', 1], weapon_bow_gust: ['sky_bow', 1],
  weapon_bomb: ['demon_bomb', 1], weapon_bomb_fire: ['demon_bomb', 0],
  weapon_sword: ['dragon_sword', 1], weapon_sword_wave: ['dragon_sword', 2],
  weapon_cannon: ['demon_cannon', 2], weapon_shield: ['dragon_shield', 2],
};
// 擊退距離（路徑進度單位，約等於格）：輕 0.10～0.20、中 0.26～0.42、重 0.55～0.72（蓄力再 ×1.7）；Boss 只退 8%
const WEAPON_KB_DIST = {
  weapon_stick: 0.20, weapon_crossbow: 0.16, weapon_boomerang_out: 0.14, weapon_boomerang_back: 0.14, weapon_boomerang_apex: 0.18,
  weapon_summon_bite: 0.10, weapon_amp: 0.12,
  weapon_spear: 0.38, weapon_spear_frost: 0.30, weapon_bow: 0.32, weapon_bow_gust: 0.26,
  weapon_bomb: 0.42, weapon_bomb_fire: 0,
  weapon_sword: 0.40, weapon_sword_wave: 0.55,
  weapon_cannon: 0.72, weapon_shield: 0.30,
};
const WEAPON_KB_CD_MS = 450; // 同一隻怪兩次武器擊退最短間隔，避免連打把怪卡在原地
let _wpnHitCtx = null;
let _weaponCastSeq = 1;
// 同一次普攻／右鍵／Q 共用 castId；延遲結算把 source、castId 存在投射物或區域上。
function beginWeaponCast(source, sx, sz, charged) {
  return { sx, sz, charged: !!charged, source, castId: _weaponCastSeq++ };
}
function snapshotWeaponCast() {
  const c = _wpnHitCtx;
  return c && c.castId != null ? { source: c.source, castId: c.castId } : null;
}
function stampWeaponCast(obj, tag) {
  if (obj && tag && tag.castId != null) { obj.castSource = tag.source; obj.castId = tag.castId; }
  return obj;
}
function castTagOf(obj) {
  return obj && obj.castId != null ? { source: obj.castSource, castId: obj.castId } : null;
}
function withWeaponHit(ctx, fn) {
  const prev = _wpnHitCtx;
  // 延遲命中若沒帶標記，且外層仍在同一次施放內，沿用外層的 source / castId。
  if (ctx && ctx.castId == null && prev && prev.castId != null) ctx = Object.assign({}, ctx, { source: prev.source, castId: prev.castId });
  _wpnHitCtx = ctx;
  try { return fn(); } finally { _wpnHitCtx = prev; }
}
function weaponImpactPayload(msg, tag) {
  if (tag && tag.castId != null) { msg.source = tag.source; msg.castId = tag.castId; }
  if (msg.kind === 'cannon') {
    msg.wk = 'demon_cannon';
    for (const h of msg.hits || []) h.wk = 'demon_cannon';
  }
  return msg;
}
// 三把樣板武器的右鍵與 Q：這些傷害標記原本沒有對應武器。
const SKILL_HIT_WEAPON = {
  weapon_stick_r: 'wooden_stick',
  weapon_sword_r: 'dragon_sword',
  weapon_sword_r_wave: 'dragon_sword',
  weapon_cannon_r: 'demon_cannon',
  weapon_ult_wooden_stick: 'wooden_stick',
  weapon_ult_sword: 'dragon_sword',
  weapon_ult_demon_cannon: 'demon_cannon',
};
const POLISHED_SKILL_WEAPONS = new Set(['wooden_stick', 'dragon_sword', 'demon_cannon']);

function tagSkillHits(fx) {
  if (POLISHED_SKILL_WEAPONS.has(fx.weaponKey)) {
    for (const h of fx.hits || []) h.wk = fx.weaponKey;
  }
  return fx;
}

function weaponHitInfoFor(m, fx) {
  const ctx0 = _wpnHitCtx;
  const skillWk = fx && Object.prototype.hasOwnProperty.call(SKILL_HIT_WEAPON, fx) ? SKILL_HIT_WEAPON[fx] : null;
  if (skillWk) {
    // wt=1：技能命中停頓 0.03 秒，與原本 Q 的停頓一致。
    return {
      wk: skillWk, wt: 1,
      sx: ctx0 && Number.isFinite(ctx0.sx) ? r2(ctx0.sx) : undefined,
      sz: ctx0 && Number.isFinite(ctx0.sz) ? r2(ctx0.sz) : undefined,
      source: ctx0 && ctx0.source ? ctx0.source : undefined,
      castId: ctx0 && ctx0.castId != null ? ctx0.castId : undefined,
    };
  }
  if (ctx0 && ctx0.dotWk && (fx === 'burn' || fx === 'weapon_bomb_fire')) {
    return { wk: ctx0.dotWk, wt: 0, sx: undefined, sz: undefined, source: ctx0.source, castId: ctx0.castId };
  }
  const info = WEAPON_FX_INFO[fx];
  if (!info) return null;
  let tier = info[1];
  const ctx = _wpnHitCtx;
  if (ctx && ctx.charged && (fx === 'weapon_sword' || fx === 'weapon_bow')) tier = 2;
  return {
    wk: info[0], wt: tier,
    sx: ctx && Number.isFinite(ctx.sx) ? r2(ctx.sx) : undefined,
    sz: ctx && Number.isFinite(ctx.sz) ? r2(ctx.sz) : undefined,
    source: ctx && ctx.source ? ctx.source : undefined,
    castId: ctx && ctx.castId != null ? ctx.castId : undefined,
  };
}
function applyWeaponKnockback(m, fx) {
  let dist = WEAPON_KB_DIST[fx] || 0;
  if (dist <= 0 || !m || m._dead || m.hp <= 0) return;
  const ctx = _wpnHitCtx;
  if (ctx && ctx.charged && (fx === 'weapon_sword' || fx === 'weapon_bow')) dist *= 1.7;
  const now = Date.now();
  if ((m.wpnKbUntil || 0) > now) return;
  // 沿攻擊方向：只取攻擊方向在路徑切線上的「往回」分量；側向或從背後打也至少保留 35% 的往回推力
  let factor = 1;
  if (ctx && Number.isFinite(ctx.sx) && Number.isFinite(ctx.sz) && !m.flying) {
    const ax = m.x - ctx.sx, az = m.z - ctx.sz, al = Math.hypot(ax, az);
    if (al > 0.05) {
      const pt = pointAtProgress(m.progress || 0, m.islandId || 0);
      const back = -((ax / al) * pt.dx + (az / al) * pt.dz); // >0 表示攻擊把怪往出生點方向推
      factor = Math.max(0.35, Math.min(1, back));
    }
  }
  if (m.boss) factor *= 0.08;
  else if (m.elite) factor *= 0.6;
  const push = dist * factor;
  if (push < 0.005) return;
  m.wpnKbUntil = now + WEAPON_KB_CD_MS;
  m.progress = Math.max(0, (m.progress || 0) - push);
  if (m.flying) {
    const ap = m.airPoly || (game.airPolys && game.airPolys[m.islandId || 0]);
    if (ap) { const pt = sampleAirPoly(ap, m.progress); m.x = pt.x; m.z = pt.z; }
  } else placeMob(m);
}
function damageMob(by, m, dmg, crit, kb = 0, fx = null, trueDmg = false) {
  if (!m || m._dead) return 0;
  const originalDot = DOT_HIT_FX.has(fx);
  // 🪽 雲翼滑翔兵：受到傷害時有機率滑翔閃避
  if (m.kind === 'sky_glider' && m.faction === 'sky' && !((m.silenceLeft || 0) > 0) && !trueDmg && (m.dodgeCd || 0) <= 0 && Math.random() < 0.35) {
    m.dodgeCd = 2.2; m.dashLeft = Math.max(m.dashLeft || 0, 1.0);
    emitHit({ mobId: m.id, by, dmg: 0, crit: false, hp: m.hp, fx: 'dodge', x: r2(m.x), y: r2(m.y + 1.6), z: r2(m.z) });
    broadcast({ type: 'spawner_fx', fx: 'dodge', mobId: m.id, x: r2(m.x), y: r2(m.y + 1.0), z: r2(m.z) });
    return 0;
  }
  const _tsBefore = (m.hp || 0) + (m.shield || 0);
  dmg = Math.max(1, Math.round(dmg));
  // ❄️ 被寒冰減速／凍結的敵人受到所有傷害提高；狙擊／光環標記、靜電也提高受到的傷害（取最高一項）
  { let vuln = 0;
    if ((m.chillLeft > 0) || (m.freezeLeft > 0)) vuln = Math.max(vuln, 0.25);
    if (m.deepFreeze && m.freezeLeft > 0) vuln = Math.max(vuln, 0.40);
    if (m.markLeft > 0) vuln = Math.max(vuln, m.markPct || 0);
    if (m.weakpointLeft > 0) vuln = Math.max(vuln, 0.45); // 方案 C：寒冰 C 破綻 +45%，明顯高於寒冰緩速 +25%
    if (m.reconLeft > 0) vuln = Math.max(vuln, 0.28); // 方案 C：狙擊 D 定位 +28%
    if (m.staticLeft > 0 && typeof by === 'string' && by.startsWith('tower:') && towerById.get(by.slice(6))?.type === 'tesla') vuln = Math.max(vuln, 0.2);
    if (vuln > 0) dmg = dmg * (1 + vuln);
  }
  // 💥 武器破甲易傷：定身期間承受所有傷害提高
  if ((m.shieldVulnLeft || 0) > 0 && (m.shieldVulnMult || 0) > 0) dmg = dmg * (1 + m.shieldVulnMult);
  if ((m.aceShockVulnLeft || 0) > 0) dmg = dmg * 1.15;
  if ((m.aceArmorVulnLeft || 0) > 0) dmg = dmg * 1.15;
  if (m.kind === 'sky_boss' && m.altitudeState === 'low') dmg = dmg * (m.lowVulnerableMult || 1.25);
  if ((m.charmedLeft || 0) > 0 && m.aceCharmShield) dmg = dmg * 0.60;
  // 🌙 暗影墓園：走進提燈照明光圈的怪物受到的傷害 +25%
  if (game.lanterns.length && inLanternLight(m.x, m.z)) dmg = dmg * (1 + LANTERN_VULN);
  // 🔮 詛咒沼澤：怪物經過詛咒地格時受到傷害 +20%
  if (game.curseTiles.length && inCurseTile(m.x, m.z)) dmg = dmg * (1 + ((game.terrainBuffs && game.terrainBuffs.curseVuln) || CURSE_TILE_VULN));
  // 📦 空投補給全隊強化：全場傷害提高
  if (game.teamBuff && Date.now() < game.teamBuff.expiresAt && game.teamBuff.dmgBonus > 0) dmg = dmg * (1 + game.teamBuff.dmgBonus);
  // ⚡ 武器增幅：被超頻的防禦塔攻擊力提高
  if (typeof by === 'string' && by.startsWith('tower:')) {
    const ocT = towerById.get(Number(by.slice(6)));
    if (ocT && (ocT.overclockLeft || 0) > 0 && (ocT.overclockDmgMult || 1) > 1) dmg = dmg * ocT.overclockDmgMult;
  }
  if (m.armor > 0 && !trueDmg) {
    let effArmor = (m.chillLeft > 0 || m.freezeLeft > 0 || m.markLeft > 0 || m.armorBreakLeft > 0) ? m.armor * 0.5 : m.armor;
    const apOwner = creditPlayer(by);
    const apPct = apOwner && apOwner.runBuffs ? Math.min(1, apOwner.runBuffs.armorPierce || 0) : 0;
    if (apPct > 0) effArmor = effArmor * (1 - apPct);
    dmg = dmg * (1 - effArmor);
  }
  dmg = Math.max(1, Math.round(dmg));
  if (m.shield > 0) {
    // 極寒護盾：藍焰熔爐對護盾雙倍傷害
    const shDmg = fx === 'blue_plasma' ? dmg * 2 : dmg;
    const absorbed = Math.min(shDmg, m.shield);
    m.shield -= absorbed;
    const cpS = creditPlayer(by);
    if (cpS) cpS.damageDealt = (cpS.damageDealt || 0) + absorbed;
    dmg -= absorbed;
    if (dmg <= 0) {
      const hs = { mobId: m.id, by, dmg: absorbed, crit, hp: m.hp, shield: Math.round(m.shield), fx: 'shield', x: r2(m.x), y: r2(m.y + 2.6), z: r2(m.z) };
      // 即使被護盾吸收，也保留持續傷害標記。
      if (originalDot) hs.dot = true;
      const wiS = weaponHitInfoFor(m, fx);
      if (wiS) { hs.wk = wiS.wk; hs.wt = wiS.wt; if (wiS.sx !== undefined) { hs.sx = wiS.sx; hs.sz = wiS.sz; } if (wiS.source) { hs.source = wiS.source; hs.castId = wiS.castId; } applyWeaponKnockback(m, fx); }
      emitHit(hs);
      return absorbed;
    }
    fx = fx || 'shield';
  }
  const dealt = Math.min(dmg, m.hp);
  const cp = creditPlayer(by);
  if (cp) cp.damageDealt = (cp.damageDealt || 0) + dealt;
  if (dealt > 0 && typeof by === 'string' && by.startsWith('tower:')) {
    const srcT = towerById.get(Number(by.slice(6)));
    if (srcT && srcT.aceCore && cp && Array.isArray(cp.plantCores)) {
      const pc = cp.plantCores.find((c) => c.id === srcT.aceCore.id);
      if (pc && pc.records) pc.records.totalDamage = Math.round((pc.records.totalDamage || 0) + dealt);
    }
  }
  m.hp = Math.max(0, m.hp - dmg);
  if (kb > 0 && canDisplaceMob(m)) { markDisplaced(m); m.progress = Math.max(0, m.progress - kb); placeMob(m); }
  { const hh = { mobId: m.id, by, dmg, crit, hp: m.hp, fx, x: r2(m.x), y: r2(m.y + 1.2), z: r2(m.z) };
    if (originalDot) hh.dot = true;
    const wi = weaponHitInfoFor(m, fx);
    if (wi) { hh.wk = wi.wk; hh.wt = wi.wt; if (wi.sx !== undefined) { hh.sx = wi.sx; hh.sz = wi.sz; } if (wi.source) { hh.source = wi.source; hh.castId = wi.castId; } applyWeaponKnockback(m, fx); }
    emitHit(hh); }
  if (m.kind === 'sky_aegis') m.shieldRegenCd = 4.5;
  if (m.kind === 'sky_glider' && dealt > 0) m.dashLeft = Math.max(m.dashLeft || 0, 0.8);
  if (m.kind === 'magma_warden' && dealt > 0) broadcast({ type: 'spawner_fx', fx: 'sparks', mobId: m.id, x: r2(m.x), y: r2(m.y + 1.4), z: r2(m.z) });
  if (m.hp <= 0) killMob(m, by);
  recordTowerDamage(by, _tsBefore - ((m.hp || 0) + (m.shield || 0)));
  return dealt;
}
// ---------- 掉落物 ----------
const MAX_GROUND_DROPS = 10; // 地上掉落物同時上限（極端沒有玩家在線時的安全上限）
const BOSS_REPLACED_ITEM_GOLD = 60;
// 每波掉落配額：強化鎚最多 1、武器最多 1、防禦塔裝備一般波 25% 機率最多 1 件（Boss 波必掉 1 件高品質）
function quotaFor(wave) {
  const w = Math.max(0, wave || 0);
  let q = waveDropQuota.get(w);
  if (!q) { q = { hammer: 0, weapon: 0, gear: 0, mat: 0, matCap: 2 }; waveDropQuota.set(w, q); }
  return q;
}
function resetWaveQuotas() { waveDropQuota.clear(); settledThrough = 0; }
// 在該波配額內才生成掉落物；超過上限回傳 null
function tryWaveDrop(wave, item, x, z) {
  if (!item) return null;
  const q = quotaFor(wave);
  const kind = item.kind;
  if (kind === 'hammer') { if (q.hammer >= 1) return null; q.hammer++; }
  else if (kind === 'weapon') return null; // 舊版武器已全面停掉
  else if (kind === 'tower_gear') {
    return null; // 舊版防禦塔裝備已全面停掉
  } else if (kind === 'core_material') {
    if (q.mat >= q.matCap) return null;
    q.mat++;
  }
  return spawnLoot(item, x, z);
}
function onlinePlayers() { return [...players.values()].filter((p) => p.ws && p.ws.readyState === 1); }

function pickLootTarget(d) {
  const list = onlinePlayers();
  if (!list.length) { d.targetPlayerId = null; return null; }
  const p = list[Math.floor(Math.random() * list.length)];
  d.targetPlayerId = p.id;
  return p;
}
function spawnLoot(item, x, z) {
  // 上限只在「沒有玩家在線、掉落物停在地上」時生效；有玩家時掉落物都會在 1～2 秒內被吸走，不會因同時大量掉落而誤刪飛行中的掉落物
  while (lootDrops.length >= MAX_GROUND_DROPS && !onlinePlayers().length) {
    const old = lootDrops.shift();
    broadcast({ type: 'loot_expired', dropId: old.id });
  }
  const d = { id: nextDropId++, x, y: FLOOR_Y, z, item, age: 0, phase: 'pop', targetPlayerId: null };
  pickLootTarget(d); // 無限距離：隨機指定一名線上玩家
  lootDrops.push(d);
  broadcast({ type: 'loot_spawned', drop: publicDrop(d) });
  return d;
}
function giveLoot(d, best) {
  const idx = lootDrops.indexOf(d);
  if (idx >= 0) lootDrops.splice(idx, 1);
  if (d.item && d.item.kind === 'core_material') {
    const mk = d.item.materialKey;
    const baseQty = Math.max(1, Math.round(Number(d.item.qty) || 1));
    const qty = Math.max(1, premiumBoost.scaleBoostDrop(baseQty, d.item.boostMult || 1));
    if (mk && CORE_MATERIALS[mk]) {
      best.materials = normalizeMaterials(best.materials);
      best.materials[mk] = (best.materials[mk] || 0) + qty;
      scheduleSave(best, 300);
      send(best.ws, metaPayload(best));
    }
    broadcast({ type: 'loot_picked', dropId: d.id, by: best.id, item: d.item });
    return;
  }
  if (d.item && d.item.kind === 'tower_gear') {
    best.towerGearBag = normalizeTowerGearBag(best.towerGearBag);
    let autoDismantled = 0;
    if (best.towerGearBag.length < TOWER_GEAR_MAX_BAG) {
      best.towerGearBag.push(d.item);
    } else {
      autoDismantled = gearDismantleValue(d.item);
      best.diamonds = (best.diamonds || 0) + autoDismantled;
    }
    scheduleSave(best, 300);
    send(best.ws, metaPayload(best));
    broadcast({ type: 'loot_picked', dropId: d.id, by: best.id, item: d.item, autoDismantled });
    return;
  }
  best.inventory.push(d.item);
  send(best.ws, invPayload(best));
  broadcast({ type: 'loot_picked', dropId: d.id, by: best.id, item: d.item });
}
const LOOT_POP_TIME = 0.3;     // 出生後先彈起
const LOOT_PICK_DIST = 1.5;    // 飛抵目標身邊即自動拾取
const LOOT_MAX_FLIGHT = 2.6;   // 飛行時間上限保護（秒）
function pickupTick(dt = 0.066) {
  if (!lootDrops.length) return;
  for (const d of [...lootDrops]) {
    d.age += dt;
    let target = d.targetPlayerId != null ? players.get(d.targetPlayerId) : null;
    if (target && !(target.ws && target.ws.readyState === 1)) target = null;
    if (!target) target = pickLootTarget(d); // 沒玩家 / 目標離線 → 重新隨機鎖定
    if (!target) { d.phase = 'idle'; d.y += (FLOOR_Y + 0.2 - d.y) * Math.min(1, dt * 4); continue; }
    if (d.age < LOOT_POP_TIME) {
      d.phase = 'pop';
      d.y = FLOOR_Y + Math.sin((d.age / LOOT_POP_TIME) * Math.PI) * 1.5;
      continue;
    }
    d.phase = 'fly';
    const tx = target.x, ty = (target.y ?? FLOOR_Y) + 1.0, tz = target.z;
    const dx = tx - d.x, dy = ty - d.y, dz = tz - d.z;
    const dist = Math.hypot(dx, dy, dz);
    if (Math.hypot(dx, dz) <= LOOT_PICK_DIST || d.age >= LOOT_POP_TIME + LOOT_MAX_FLIGHT) { giveLoot(d, target); continue; }
    // 飛行時間越久速度越快（起步 16 格/秒），遠距離也會在約 1～2 秒內抵達
    const flyT = d.age - LOOT_POP_TIME;
    const speed = Math.min(60, 16 + flyT * 22 + dist * 0.35);
    const step = speed * dt;
    if (step >= dist) { giveLoot(d, target); continue; }
    d.x += (dx / dist) * step; d.y += (dy / dist) * step; d.z += (dz / dist) * step;
  }
}
function equipWeapon(p, msg) {
  const idx = p.inventory.findIndex((it) => it.id === msg.itemId && it.kind === 'weapon');
  if (idx < 0) return send(p.ws, { type: 'equip_rejected', reason: '背包裡沒有這把武器' });
  const it = p.inventory.splice(idx, 1)[0];
  if (it.slot === 'melee') { p.inventory.push(p.equippedBlade); p.equippedBlade = it; }
  else { p.inventory.push(p.equippedGun); p.equippedGun = it; }
  send(p.ws, invPayload(p));
  broadcast({ type: 'player_equip', id: p.id, gunType: p.equippedGun?.weaponType || 'rifle', gunLevel: p.equippedGun?.level || 1, bladeLevel: p.equippedBlade?.level || 1, item: it });
}
// 在防禦塔詳情介面 [E] 中用強化鎚升級指定防禦塔等級
function upgradeTower(p, msg, onReject = null) {
  const reject = (reason) => { if (onReject) onReject(reason); send(p.ws, { type: 'upgrade_rejected', reason, quick: !!msg.quick }); };
  if (game.gameover) return reject('遊戲已結束');
  const maxDist = SOCKET_RANGE + 3.5;
  const t = msg.towerId ? towers.find((tw) => tw.id === msg.towerId) : null;
  if (!t) return reject('找不到這座防禦塔');
  if (Math.hypot(p.x - t.x, p.z - t.z) > maxDist) return reject('離防禦塔太遠，請靠近後再強化');
  if (msg.quick && t.ownerId !== p.id && players.has(t.ownerId)) return reject('只能快速升級自己建造的防禦塔');
  if ((t.level || 1) >= TOWER_MAX_LEVEL) return reject('這座防禦塔已經是最高等級 Lv' + TOWER_MAX_LEVEL);
  // Lv5 有升級分支的塔種：必須先選定五級分支，才能繼續升級到 Lv6（拒絕時不扣強化鎚／金幣）
  if ((t.level || 1) === TOWER_BRANCH_LEVEL && !t.branch && TOWER_BRANCHES[t.type] && TOWER_BRANCHES[t.type].a && TOWER_BRANCHES[t.type].b) {
    return reject('請先選擇 Lv.' + TOWER_BRANCH_LEVEL + ' 進階分支，才能繼續升級到 Lv.' + (TOWER_BRANCH_LEVEL + 1));
  }
  const hi = p.inventory.findIndex((it) => it.kind === 'hammer');
  const auraDisc = auraBuffs.get(t.id)?.upgradeDiscount || 0;
  const totalDisc = (runBuffsOf(p).buildDiscount || 0) + auraDisc;
  const stepGoldCost = getTowerUpgradeGoldCost(t.level || 1, totalDisc);
  let paidGold = 0;
  if (hi >= 0) {
    p.inventory.splice(hi, 1);
    t.hammersUsed = (t.hammersUsed || 0) + 1;
  } else {
    // 沒有強化鎚時依 4 階質變定價花金幣升級（240/360/480G，累計 1080G）
    if ((p.gold || 0) < stepGoldCost) return reject('沒有強化鎚，升至 Lv.' + ((t.level || 1) + 1) + ' 需要 ' + stepGoldCost + 'G（目前 ' + Math.floor(p.gold || 0) + 'G）');
    p.gold -= stepGoldCost;
    paidGold = stepGoldCost;
    t.upgradeGoldSpent = (t.upgradeGoldSpent || 0) + paidGold;
  }
  t.level = (t.level || 1) + 1;
  recomputeAuras();
  if (t.type === 'barracks') syncBarracksSoldiers(t);
  send(p.ws, invPayload(p));
  if (t.type === 'miner') refreshMinerOreTarget(t);
  broadcast({ type: 'tower_upgraded', tower: publicTower(t), by: p.id, name: p.name, paidGold, gold: Math.floor(p.gold || 0), quick: !!msg.quick, fromLevel: t.level - 1, steps: 1, usedHammers: paidGold ? 0 : 1, towers: towers.map(publicTower), soldiers: soldiers.map(publicSoldier) });
}
const towerHasBranchChoice = (t) => !!(TOWER_BRANCHES[t.type] && TOWER_BRANCHES[t.type].a && TOWER_BRANCHES[t.type].b);
// 連升／直上 Lv.3 分支覺醒：伺服器權威逐階計算強化鎚與金幣花費（240/360/480G），絕不採用前端金額
function upgradeTowerMulti(p, msg) {
  const reject = (reason) => send(p.ws, { type: 'upgrade_rejected', reason, quick: true });
  if (game.gameover) return reject('遊戲已結束');
  const t = msg.towerId ? towers.find((tw) => tw.id === msg.towerId) : null;
  if (!t) return reject('找不到這座防禦塔');
  if (t.ownerId !== p.id && players.has(t.ownerId)) return reject('只能升級自己建造的防禦塔');
  if (Math.hypot(p.x - t.x, p.z - t.z) > SOCKET_RANGE + 3.5) return reject('離防禦塔太遠，請靠近後再強化');
  const from = t.level || 1;
  if (from >= TOWER_MAX_LEVEL) return reject('這座防禦塔已經是最高等級 Lv' + TOWER_MAX_LEVEL);
  if (from === TOWER_BRANCH_LEVEL && !t.branch && towerHasBranchChoice(t)) return reject('請先選擇 Lv.' + TOWER_BRANCH_LEVEL + ' 進階分支，才能繼續升級');
  let target = from < TOWER_BRANCH_LEVEL ? TOWER_BRANCH_LEVEL : TOWER_MAX_LEVEL;
  if (!t.branch && towerHasBranchChoice(t)) target = Math.min(target, TOWER_BRANCH_LEVEL);
  const auraDisc = auraBuffs.get(t.id)?.upgradeDiscount || 0;
  const totalDisc = (runBuffsOf(p).buildDiscount || 0) + auraDisc;
  let hammers = p.inventory.filter((it) => it.kind === 'hammer').length;
  let goldLeft = p.gold || 0;
  let usedHammers = 0, paidGold = 0, steps = 0;
  for (let lv = from; lv < target; lv++) {
    const stepCost = getTowerUpgradeGoldCost(lv, totalDisc);
    if (hammers > 0) { hammers--; usedHammers++; }
    else if (goldLeft >= stepCost) { goldLeft -= stepCost; paidGold += stepCost; }
    else break;
    steps++;
  }
  const firstStepCost = getTowerUpgradeGoldCost(from, totalDisc);
  if (!steps) return reject('資源不足：升至 Lv.' + (from + 1) + ' 需要 1 把強化鎚或 ' + firstStepCost + 'G（目前 ' + Math.floor(p.gold || 0) + 'G）');
  for (let i = 0; i < usedHammers; i++) { const hi = p.inventory.findIndex((it) => it.kind === 'hammer'); if (hi >= 0) p.inventory.splice(hi, 1); }
  t.hammersUsed = (t.hammersUsed || 0) + usedHammers;
  t.upgradeGoldSpent = (t.upgradeGoldSpent || 0) + paidGold;
  p.gold = (p.gold || 0) - paidGold;
  t.level = from + steps;
  recomputeAuras();
  if (t.type === 'barracks') syncBarracksSoldiers(t);
  send(p.ws, invPayload(p));
  if (t.type === 'miner') refreshMinerOreTarget(t);
  broadcast({ type: 'tower_upgraded', tower: publicTower(t), by: p.id, name: p.name, paidGold, usedHammers, gold: Math.floor(p.gold || 0), multi: true, fromLevel: from, steps, reachedTarget: t.level >= target, towers: towers.map(publicTower), soldiers: soldiers.map(publicSoldier) });
}


// ==================== 玩家武器＋敲擊升級錘 ====================
function resetPlayerTechBuffs(p) { p.techSpeedUntil = 0; p.techSpeedBonus = 0; p.techShieldUntil = 0; p.techShieldReduce = 0; }
function techHeal(p, amount, reason) {
  if (!(amount > 0) || p.hp <= 0) return 0;
  const before = p.hp;
  p.hp = Math.min(p.maxHp || 100, p.hp + amount);
  const got = Math.round((p.hp - before) * 10) / 10;
  send(p.ws, { type: 'player_healed', id: p.id, hp: p.hp, maxHp: p.maxHp || 100, amount: got, reason });
  return got;
}
const techShieldFactor = (p) => ((p.weaponShieldUntil || 0) > Date.now() && (p.weaponShieldReduce || 0) > 0 ? 1 - p.weaponShieldReduce : 1);
// ⚡ 雷暴避雷柱超頻 +35%、⚡ 金色超頻格 +30%、💨 順風疾行 +20%、📦 空投全隊強化（攻速倍率）
const mapHasteFactor = (t) => (nearAnyRod(t) ? 1 + STORM_ROD_HASTE : 1) * (onOverclockTile(t) ? 1 + ((game.terrainBuffs && game.terrainBuffs.overclockHaste) || OVERCLOCK_TILE_HASTE) : 1) * (activeWeatherDef()?.hasteBonus ? 1 + activeWeatherDef().hasteBonus : 1) * (game.teamBuff && Date.now() < game.teamBuff.expiresAt && game.teamBuff.hasteBonus ? 1 + game.teamBuff.hasteBonus : 1);
const overclockFactor = (t) => ((t.overclockLeft || 0) > 0 ? 1 + (t.overclockHaste || 0.5) : 1);
function tickWeaponEntities(dt) {
  const now = Date.now();
  for (const m of mobs) {
    if (m && !m._dead && m.flinchLeft > 0) m.flinchLeft = Math.max(0, m.flinchLeft - dt);
  }
  for (let i = weaponFireZones.length - 1; i >= 0; i--) {
    const f = weaponFireZones[i];
    f.left -= dt;
    f.tickCd -= dt;
    if (f.tickCd <= 0) {
      f.tickCd = 0.5;
      for (const m of [...mobs]) {
        if (m._dead || m.flying) continue;
        if (Math.hypot(m.x - f.x, m.z - f.z) <= f.r + mobRadius(m) * 0.4) {
          withWeaponHit({ sx: f.x, sz: f.z, source: f.castSource, castId: f.castId, dotWk: f.cannonLava ? 'demon_cannon' : null }, () => damageMob(f.ownerId, m, Math.max(1, Math.round(f.tickDmg)), false, 0, 'weapon_bomb_fire', true));
          if (!m.burnImmune) { m.burnLeft = Math.max(m.burnLeft || 0, 1.2); m.burnDps = Math.max(m.burnDps || 0, Math.max(4, Math.round(f.tickDmg * 0.5))); m.burnBy = f.ownerId; m.burnCannon = !!f.cannonLava; }
        }
      }
    }
    if (f.left <= 0) weaponFireZones.splice(i, 1);
  }
  for (let i = weaponSummons.length - 1; i >= 0; i--) {
    const s = weaponSummons[i];
    s.left -= dt;
    if (s.left <= 0) { weaponSummons.splice(i, 1); continue; }
    s.atkCd = Math.max(0, (s.atkCd || 0) - dt);
    let target = null, bestD = 14;
    for (const m of mobs) {
      if (m._dead) continue;
      const d = Math.hypot(m.x - s.x, m.z - s.z);
      if (d < bestD) { bestD = d; target = m; }
    }
    if (target) {
      const dx = target.x - s.x, dz = target.z - s.z;
      const dist = Math.hypot(dx, dz) || 1;
      s.yaw = Math.atan2(dx, dz);
      const reach = (s.big ? 2.0 : 1.5) + mobRadius(target) * 0.4;
      if (dist > reach) {
        const step = Math.min(dist - reach * 0.7, (s.speed || 6.5) * dt);
        s.x += (dx / dist) * step;
        s.z += (dz / dist) * step;
      } else if (s.atkCd <= 0) {
        s.atkCd = s.big ? 0.55 : 0.72;
        withWeaponHit({ sx: s.x, sz: s.z, source: s.castSource, castId: s.castId }, () => damageMob(s.ownerId, target, Math.max(1, Math.round(s.dmg)), s.big, 0, 'weapon_summon_bite', true));
        if (s.poisonDps > 0) {
          target.poisonLeft = Math.max(target.poisonLeft || 0, 2.5);
          target.poisonDps = Math.max(target.poisonDps || 0, s.poisonDps);
          target.poisonBy = s.ownerId;
        }
      }
    } else {
      const owner = players.get(s.ownerId);
      if (owner) {
        const ox = owner.x + Math.cos((s.id * 2.1) + now * 0.002) * 2.0;
        const oz = owner.z + Math.sin((s.id * 2.1) + now * 0.002) * 2.0;
        const dx = ox - s.x, dz = oz - s.z, d = Math.hypot(dx, dz);
        if (d > 0.4) {
          s.yaw = Math.atan2(dx, dz);
          const step = Math.min(d, 5.5 * dt);
          s.x += (dx / d) * step;
          s.z += (dz / d) * step;
        }
      }
    }
  }
  for (let i = weaponBoomerangs.length - 1; i >= 0; i--) {
    const b = weaponBoomerangs[i];
    b.age += dt;
    const spd = b.speed || 22;
    if (!b.returning) {
      const step = spd * dt;
      b.x += b.dx * step;
      b.z += b.dz * step;
      b.traveled += step;
      for (const m of [...mobs]) {
        if (m._dead || b.hitOut.has(m.id)) continue;
        if (Math.hypot(m.x - b.x, m.z - b.z) <= b.hitR + mobRadius(m) * 0.5) {
          b.hitOut.add(m.id);
          withWeaponHit({ sx: b.x, sz: b.z, source: b.castSource, castId: b.castId }, () => damageMob(b.ownerId, m, Math.max(1, Math.round(b.dmg)), false, 0, 'weapon_boomerang_out', true));
        }
      }
      if (b.traveled >= b.maxDist) {
        b.returning = true;
        if (b.awakened || b.isMythic) {
          for (const m of [...mobs]) {
            if (m._dead) continue;
            if (Math.hypot(m.x - b.x, m.z - b.z) <= 3.0 + mobRadius(m) * 0.4) {
              withWeaponHit({ sx: b.x, sz: b.z, source: b.castSource, castId: b.castId }, () => damageMob(b.ownerId, m, Math.max(1, Math.round(b.dmg * 0.7)), true, 0, 'weapon_boomerang_apex', true));
            }
          }
        }
      }
    } else {
      const owner = players.get(b.ownerId);
      const tx = owner ? owner.x : b.startX;
      const tz = owner ? owner.z : b.startZ;
      const dx = tx - b.x, dz = tz - b.z;
      const dist = Math.hypot(dx, dz);
      const step = (spd * 1.15) * dt;
      if (dist <= Math.max(1.2, step)) {
        weaponBoomerangs.splice(i, 1);
        continue;
      }
      b.x += (dx / dist) * step;
      b.z += (dz / dist) * step;
      for (const m of [...mobs]) {
        if (m._dead || b.hitBack.has(m.id)) continue;
        if (Math.hypot(m.x - b.x, m.z - b.z) <= b.hitR + mobRadius(m) * 0.5) {
          b.hitBack.add(m.id);
          withWeaponHit({ sx: b.x, sz: b.z, source: b.castSource, castId: b.castId }, () => damageMob(b.ownerId, m, Math.max(1, Math.round(b.dmg * 1.05)), false, 0, 'weapon_boomerang_back', true));
        }
      }
      if (b.age > 3.5) weaponBoomerangs.splice(i, 1);
    }
  }
}

// 🎯 20261229r 準心瞄準：客戶端送來準心射線的落點 aim{x,z}，伺服器換算成「從玩家指向落點」的水平方向與距離，並限制在射程內
function resolveWeaponAim(p, msg, maxRange) {
  const a = msg && msg.aim;
  if (!a || !Number.isFinite(Number(a.x)) || !Number.isFinite(Number(a.z))) return null;
  const dx = Number(a.x) - p.x, dz = Number(a.z) - p.z;
  const d = Math.hypot(dx, dz);
  if (d < 0.35) return null; // 落點幾乎在腳下：沿用角色面向
  const dist = Math.max(1.2, Math.min(maxRange, d));
  return { dx: dx / d, dz: dz / d, dist, x: p.x + (dx / d) * dist, z: p.z + (dz / d) * dist };
}
 // 💣🚀 飛行中的武器投射物（炸彈），抵達才結算
function detonateWeaponBomb(b) {
  const tx = b.tx, tz = b.tz;
  const hits = [];
  withWeaponHit({ sx: tx, sz: tz, charged: false }, () => {
    for (const m of [...mobs]) {
      if (m._dead) continue;
      if (Math.hypot(m.x - tx, m.z - tz) <= b.aoeR + mobRadius(m) * 0.5) {
        const crit = b.critChance > 0 && Math.random() < b.critChance;
        const dmg = Math.max(1, Math.round(b.dmgBase * (crit ? PLAYER_CRIT_MULT : 1)));
        damageMob(b.ownerId, m, dmg, crit, 0, 'weapon_bomb', true);
        hits.push({ id: m.id, x: r2(m.x), y: r2(m.y), z: r2(m.z), dmg, crit });
      }
    }
  });
  if (weaponFireZones.length < 18) {
    weaponFireZones.push(stampWeaponCast({ id: nextWeaponEntId++, ownerId: b.ownerId, x: tx, z: tz, r: b.aoeR * 0.9, left: b.fireDur, tickCd: 0.35, tickDmg: b.tickDmg, rarity: b.rarity }, castTagOf(b) || snapshotWeaponCast()));
  }
  if (b.awakened && weaponFireZones.length < 18) {
    for (const sgn of [-1, 1]) {
      const ex = tx + (-b.dz) * sgn * 2.2, ez = tz + b.dx * sgn * 2.2;
      weaponFireZones.push(stampWeaponCast({ id: nextWeaponEntId++, ownerId: b.ownerId, x: ex, z: ez, r: b.aoeR * 0.62, left: b.fireDur * 0.75, tickCd: 0.4, tickDmg: Math.round(b.tickDmg * 0.7), rarity: b.rarity }, castTagOf(b) || snapshotWeaponCast()));
    }
  }
  broadcast(weaponImpactPayload({ type: 'weapon_impact', kind: 'bomb', ownerId: b.ownerId, x: r2(tx), z: r2(tz), radius: +b.aoeR.toFixed(2), hits }, castTagOf(b) || snapshotWeaponCast()));
  if (hits.length) { const owner = players.get(b.ownerId); if (owner) triggerWarGod(owner); }
}
function tickWeaponShots(dt) {
  for (let i = weaponShots.length - 1; i >= 0; i--) {
    const b = weaponShots[i];
    b.left -= dt;
    if (b.left > 0) continue;
    weaponShots.splice(i, 1);
    if (game.phase !== 'combat') continue;
    const tag = castTagOf(b);
    const prev = _wpnHitCtx;
    if (tag) _wpnHitCtx = { source: tag.source, castId: tag.castId };
    try { if (typeof b.run === 'function') b.run(); else detonateWeaponBomb(b); } catch (e) { console.error('weapon shot', e); }
    finally { _wpnHitCtx = prev; }
  }
}

function useWeaponAttack(p, msg) {
  if (game.phase !== 'combat' || game.gameover) return;
  const w = equippedWeaponOf(p);
  const st = getWeaponEffectiveStats(w);
  const def = PLANT_WEAPON_DEFS[w.weaponKey] || PLANT_WEAPON_DEFS[STARTER_WEAPON_KEY];
  const now = Date.now();
  const until = p.weaponCdUntil || 0;
  if (now < until - 50) { send(p.ws, { type: 'weapon_cd', weaponKey: w.weaponKey, left: until - now }); return; }
  const ascendTier = w.ascendTier || 0;
  const matchLv = Math.max(1, Math.min(INMATCH_WEAPON_MAX_LV, Number(p.matchWeaponLv) || 1));
  const matchMods = getInMatchWeaponMods(matchLv);
  if (!p._wpnPassive) p._wpnPassive = {};
  let stickCdMult = 1;
  if (w.weaponKey === 'wooden_stick' && ascendTier >= 3 && (p._wpnPassive.stickUntil || 0) > now) {
    stickCdMult = Math.max(0.7, 1 - (p._wpnPassive.stickStacks || 0) * 0.06);
  }
  const effCd = +(st.cd * matchMods.cdMult * stickCdMult).toFixed(3);
  p.weaponCdUntil = now + Math.round(effCd * 1000);
  p._weaponSwingCount = (p._weaponSwingCount || 0) + 1;
  const isLv4Proc = !!(matchMods.lv4Proc && p._weaponSwingCount % 5 === 0);

  const dir = vec(msg && msg.dir);
  const flatLen = dir ? Math.hypot(dir.x || 0, dir.z || 0) : 0;
  let flat = flatLen > 1e-4 ? { x: dir.x / flatLen, y: 0, z: dir.z / flatLen } : { x: Math.sin(p.yaw || 0), y: 0, z: Math.cos(p.yaw || 0) };
  const charge = Math.max(0, Math.min(1, Number(msg && msg.charge) || 0));

  const waveScale = 1 + Math.max(0, (game.endlessWave || 1) - 1) * 0.08;
  const playerCrit = techOf(p).critChance || 0;
  const rollDmg = (mult = 1, targetMob = null) => {
    const crit = playerCrit > 0 && Math.random() < playerCrit;
    let passiveMult = 1;
    if (ascendTier >= 3 && targetMob) {
      if (w.weaponKey === 'demon_cannon' && (targetMob.burnLeft || 0) > 0) passiveMult *= 1.22;
      if (w.weaponKey === 'insect_crossbow' && (targetMob.poisonLeft || 0) > 0) passiveMult *= 1.25;
      if (w.weaponKey === 'sky_spear' && ((targetMob.slowLeft || 0) > 0 || (targetMob.freezeLeft || 0) > 0)) passiveMult *= 1.28;
      if (w.weaponKey === 'sky_bow') {
        if (p._wpnPassive.bowMobId === targetMob.id && (p._wpnPassive.bowUntil || 0) > now) {
          p._wpnPassive.bowStacks = Math.min(5, (p._wpnPassive.bowStacks || 0) + 1);
        } else {
          p._wpnPassive.bowMobId = targetMob.id;
          p._wpnPassive.bowStacks = 1;
        }
        p._wpnPassive.bowUntil = now + 5000;
        passiveMult *= (1 + (p._wpnPassive.bowStacks || 0) * 0.10);
      }
    }
    if (ascendTier >= 3 && w.weaponKey === 'dragon_sword' && (p._wpnPassive.swordUntil || 0) > now) {
      passiveMult *= (1 + (p._wpnPassive.swordStacks || 0) * 0.05);
    }
    let d = st.baseDmg * waveScale * mult * matchMods.dmgMult * passiveMult * (p.dmgMult || 1) * weaponBuffMult(p);
    if (crit) d *= PLAYER_CRIT_MULT;
    return { dmg: Math.max(1, Math.round(d)), crit };
  };

  const fx = {
    type: 'weapon_fx',
    id: p.id,
    weaponKey: w.weaponKey,
    appearanceKey: st.appearanceKey,
    rarity: w.rarity,
    level: w.level,
    vfxTier: w.vfxTier,
    vfxLevel: st.vfxLevel,
    awakened: st.awakened,
    charge: +charge.toFixed(2),
    cd: st.cd,
    x: r2(p.x), y: r2(p.y), z: r2(p.z),
    dir: { x: r2(flat.x), z: r2(flat.z) },
    hits: [],
  };

  const wk = w.weaponKey;
  const aimPt = ['demon_cannon', 'demon_bomb', 'insect_crossbow', 'insect_staff', 'alien_boomerang', 'sky_bow'].includes(wk) ? resolveWeaponAim(p, msg, wk === 'sky_bow' ? st.range * 1.15 : st.range) : null;
  if (aimPt) {
    flat = { x: aimPt.dx, y: 0, z: aimPt.dz };
    fx.dir = { x: r2(flat.x), z: r2(flat.z) };
    fx.aimed = true;
  }
  const _prevWpnCtx = _wpnHitCtx;
  _wpnHitCtx = beginWeaponCast('attack', p.x, p.z, charge >= 0.45); p._weaponCastTag = _wpnHitCtx;
  try {
  if (wk === 'wooden_stick') {
    const isAwk = st.awakened && (p._weaponSwingCount % 3 === 0);
    const range = st.range * (isAwk ? 1.35 : 1);
    const halfAng = (isAwk ? 110 : 65) * Math.PI / 180;
    for (const m of [...mobs]) {
      if (m._dead) continue;
      const dx = m.x - p.x, dz = m.z - p.z, dist = Math.hypot(dx, dz);
      if (dist > range + mobRadius(m) * 0.5 || Math.abs(m.y - p.y) > 4) continue;
      const dot = dist < 0.7 ? 1 : (dx * flat.x + dz * flat.z) / dist;
      if (dot < Math.cos(halfAng)) continue;
      const { dmg, crit } = rollDmg(isAwk ? 1.45 : 1);
      damageMob(p.id, m, dmg, crit, 0, 'weapon_stick', true);
      if (!m.boss) m.flinchLeft = Math.max(m.flinchLeft || 0, isAwk ? 0.42 : 0.30);
      else m.flinchLeft = Math.max(m.flinchLeft || 0, 0.05);
      fx.hits.push({ id: m.id, x: r2(m.x), y: r2(m.y), z: r2(m.z), dmg, crit, flinch: !m.boss });
    }
    fx.range = +range.toFixed(2);
    fx.awakenedProc = isAwk;
    hitOresAndAirdropsBySkill(p, range + 1.0, flat, halfAng);
  } else if (wk === 'demon_cannon') {
    // 20261229r：砲彈沿「玩家 → 準心落點」方向飛行；瞄準距離內遇到第一隻怪就在該處爆炸，否則飛到準心落點（或射程盡頭）爆炸
    const maxT = aimPt ? aimPt.dist : st.range;
    let hitX = p.x + flat.x * maxT, hitZ = p.z + flat.z * maxT;
    let bestT = maxT;
    for (const m of mobs) {
      if (m._dead) continue;
      const dx = m.x - p.x, dz = m.z - p.z;
      const proj = dx * flat.x + dz * flat.z;
      if (proj < 0 || proj > bestT) continue;
      const perp = Math.abs(dx * (-flat.z) + dz * flat.x);
      if (perp <= 1.15 + mobRadius(m) * 0.5) { bestT = proj; hitX = m.x; hitZ = m.z; }
    }
    const isAwk = st.awakened && (p._weaponSwingCount % 3 === 0);
    const aoeR = (def.aoeRadius || 2.8) * st.areaMult * (isAwk ? 1.25 : 1);
    const flight = Math.max(0.06, bestT / weaponProjectileSpeed('demon_cannon', 30));
    const ownerId = p.id;
    const run = () => {
      const hits = [];
      withWeaponHit({ sx: hitX, sz: hitZ, charged: false }, () => {
        for (const m of [...mobs]) {
          if (m._dead) continue;
          if (Math.hypot(m.x - hitX, m.z - hitZ) <= aoeR + mobRadius(m) * 0.5) {
            const { dmg, crit } = rollDmg(isAwk ? 1.45 : 1);
            damageMob(ownerId, m, dmg, crit, 0, 'weapon_cannon', true);
            if (!m.burnImmune) { m.burnLeft = Math.max(m.burnLeft || 0, 2.2); m.burnDps = Math.max(m.burnDps || 0, Math.max(6, Math.round(dmg * 0.25))); m.burnBy = ownerId; m.burnCannon = true; }
            hits.push({ id: m.id, x: r2(m.x), y: r2(m.y), z: r2(m.z), dmg, crit });
          }
        }
      });
      broadcast(weaponImpactPayload({ type: 'weapon_impact', kind: 'cannon', ownerId, x: r2(hitX), z: r2(hitZ), radius: +aoeR.toFixed(2), hits }, snapshotWeaponCast()));
      const owner = players.get(ownerId);
      if (hits.length && owner) triggerWarGod(owner);
    };
    if (weaponShots.length < 48) weaponShots.push(stampWeaponCast({ kind: 'cannon', left: flight, run }, snapshotWeaponCast())); else run();
    fx.tx = r2(hitX); fx.tz = r2(hitZ); fx.radius = +aoeR.toFixed(2); fx.awakenedProc = isAwk;
    fx.flight = +flight.toFixed(3); fx.delayed = true;
    hitOresAndAirdropsBySkill(p, 5.0, flat, Math.PI * 0.4);
  } else if (wk === 'demon_bomb') {
    // 20261229r：落點＝準心射線落點（限制在射程內）；沒帶瞄準資料時沿用舊行為（面向 × 72% 射程）
    let throwDist, tx, tz;
    if (aimPt) {
      throwDist = aimPt.dist; tx = aimPt.x; tz = aimPt.z;
    } else {
      throwDist = Math.min(st.range, Math.max(4.5, Number(msg && msg.dist) || st.range * 0.72));
      tx = p.x + flat.x * throwDist; tz = p.z + flat.z * throwDist;
    }
    const aoeR = (def.aoeRadius || 3.1) * st.areaMult;
    const fireDur = (def.fireDur || 3.2) + st.vfxTier * 0.5 + (st.isMythic ? 0.8 : 0);
    const tickDmg = Math.max(5, Math.round(st.baseDmg * waveScale * 0.28));
    const flight = (() => { const pc = WEAPON_ATTACK_CONFIG.demon_bomb.projectile; return Math.max(pc.flightMin, Math.min(pc.flightMax, pc.flightBase + throwDist * pc.flightPerUnit)); })();
    const dmgBase = st.baseDmg * waveScale * (p.dmgMult || 1) * weaponBuffMult(p);
    if (weaponShots.length < 24) {
      weaponShots.push(stampWeaponCast({ kind: 'bomb', ownerId: p.id, sx: p.x, sz: p.z, tx, tz, dx: flat.x, dz: flat.z, left: flight, aoeR, fireDur, tickDmg, dmgBase, critChance: playerCrit, awakened: st.awakened, rarity: w.rarity }, snapshotWeaponCast()));
    } else {
      detonateWeaponBomb({ ownerId: p.id, tx, tz, dx: flat.x, dz: flat.z, aoeR, fireDur, tickDmg, dmgBase, critChance: playerCrit, awakened: st.awakened, rarity: w.rarity });
    }
    fx.tx = r2(tx); fx.tz = r2(tz); fx.radius = +aoeR.toFixed(2); fx.fireDur = +fireDur.toFixed(1);
    fx.flight = +flight.toFixed(3); fx.arc = +(() => { const pc = WEAPON_ATTACK_CONFIG.demon_bomb.projectile; return pc.arcBase + throwDist * pc.arcPerUnit; })().toFixed(2);
    fx.awakenedProc = st.awakened;
    fx.delayed = true;
    hitOresAndAirdropsBySkill(p, 5.0, flat, Math.PI * 0.4);
  } else if (wk === 'insect_staff') {
    const maxCap = (def.summonMax || 3) + (st.isMythic ? 1 : 0) + (st.awakened ? 1 : 0);
    const spawnCnt = (def.summonCount || 2) + (st.awakened ? 1 : 0);
    const dur = (def.summonDur || 13) + st.vfxTier * 1.5;
    const myBugs = weaponSummons.filter((s) => s.ownerId === p.id);
    while (myBugs.length + spawnCnt > maxCap && myBugs.length > 0) {
      const oldest = myBugs.shift();
      const idx = weaponSummons.indexOf(oldest);
      if (idx >= 0) weaponSummons.splice(idx, 1);
    }
    const spawned = [];
    for (let i = 0; i < spawnCnt; i++) {
      const ang = (Math.PI * 2 * i) / spawnCnt + Math.random() * 0.5;
      const isBig = st.awakened && i === 0;
      const bug = {
        id: nextWeaponEntId++,
        ownerId: p.id,
        x: p.x + flat.x * 1.6 + Math.cos(ang) * 1.1,
        y: FLOOR_Y,
        z: p.z + flat.z * 1.6 + Math.sin(ang) * 1.1,
        yaw: Math.atan2(flat.x, flat.z),
        left: dur,
        atkCd: 0.2,
        speed: isBig ? 7.6 : 6.6,
        dmg: Math.max(4, Math.round(st.baseDmg * waveScale * (isBig ? 1.45 : 1))),
        poisonDps: st.isMythic || st.awakened ? Math.max(4, Math.round(st.baseDmg * waveScale * 0.22)) : 0,
        big: isBig,
        rarity: w.rarity,
        awakened: st.awakened,
      };
      weaponSummons.push(stampWeaponCast(bug, snapshotWeaponCast()));
      spawned.push({ id: bug.id, x: r2(bug.x), z: r2(bug.z), big: isBig });
    }
    fx.summons = spawned;
    fx.awakenedProc = st.awakened;
    fx.tx = r2(p.x + flat.x * (aimPt ? Math.min(st.range, Math.max(3, aimPt.dist)) : 4.5));
    fx.tz = r2(p.z + flat.z * (aimPt ? Math.min(st.range, Math.max(3, aimPt.dist)) : 4.5));
    fx.flight = 0.22;
  } else if (wk === 'insect_crossbow') {
    // 20261229r：弩箭沿準心方向飛行，飛到命中點才結算毒爆
    const isVolley = st.awakened && (p._weaponSwingCount % 4 === 0);
    const angles = isVolley ? [-0.16, 0, 0.16] : [0];
    const aoeR = (def.aoeRadius || 1.85) * st.areaMult;
    const maxT = aimPt ? Math.min(st.range, Math.max(aimPt.dist, 0)) : st.range;
    fx.bolts = [];
    const ownerId = p.id;
    let maxFlight = 0;
    for (const ang of angles) {
      const c = Math.cos(ang), s2 = Math.sin(ang);
      const dx0 = flat.x * c - flat.z * s2, dz0 = flat.x * s2 + flat.z * c;
      let hitX = p.x + dx0 * st.range, hitZ = p.z + dz0 * st.range, bestT = st.range, hitMob = null;
      for (const m of mobs) {
        if (m._dead) continue;
        const dx = m.x - p.x, dz = m.z - p.z;
        const proj = dx * dx0 + dz * dz0;
        if (proj < 0 || proj > bestT) continue;
        const perp = Math.abs(dx * (-dz0) + dz * dx0);
        if (perp <= 0.95 + mobRadius(m) * 0.45) { bestT = proj; hitX = m.x; hitZ = m.z; hitMob = m; }
      }
      // 瞄準地面且比射程近、途中沒怪：弩箭落在準心指向的距離
      if (!hitMob && aimPt && aimPt.dist < bestT) { bestT = aimPt.dist; hitX = p.x + dx0 * bestT; hitZ = p.z + dz0 * bestT; }
      const flight = Math.max(0.05, bestT / weaponProjectileSpeed('insect_crossbow', 42));
      maxFlight = Math.max(maxFlight, flight);
      fx.bolts.push({ tx: r2(hitX), tz: r2(hitZ), hit: !!hitMob, flight: +flight.toFixed(3), dx: r2(dx0), dz: r2(dz0) });
      if (hitMob) {
        const target = hitMob;
        const run = () => {
          const hits = [];
          withWeaponHit({ sx: hitX, sz: hitZ, charged: false }, () => {
            for (const m of [...mobs]) {
              if (m._dead) continue;
              if (Math.hypot(m.x - hitX, m.z - hitZ) <= aoeR + mobRadius(m) * 0.45) {
                const { dmg, crit } = rollDmg(m === target ? 1 : 0.65);
                damageMob(ownerId, m, dmg, crit, 0, 'weapon_crossbow', true);
                m.poisonLeft = Math.max(m.poisonLeft || 0, 3.0);
                m.poisonDps = Math.max(m.poisonDps || 0, Math.max(5, Math.round(dmg * 0.28)));
                m.poisonBy = ownerId;
                hits.push({ id: m.id, x: r2(m.x), y: r2(m.y), z: r2(m.z), dmg, crit });
              }
            }
          });
          broadcast(weaponImpactPayload({ type: 'weapon_impact', kind: 'bolt', ownerId, x: r2(hitX), z: r2(hitZ), radius: +aoeR.toFixed(2), hits }, snapshotWeaponCast()));
          const owner = players.get(ownerId);
          if (hits.length && owner) triggerWarGod(owner);
        };
        if (weaponShots.length < 48) weaponShots.push(stampWeaponCast({ kind: 'bolt', left: flight, run }, snapshotWeaponCast())); else run();
      }
    }
    fx.radius = +aoeR.toFixed(2);
    fx.awakenedProc = isVolley;
    fx.flight = +maxFlight.toFixed(3); fx.delayed = true;
    hitOresAndAirdropsBySkill(p, 5.0, flat, Math.PI * 0.35);
  } else if (wk === 'dragon_sword') {
    const charged = charge >= 0.45;
    const range = (charged ? 6.4 : st.range) * (1 + st.vfxTier * 0.05);
    const halfAng = (charged ? 105 : 80) * Math.PI / 180;
    const mult = charged ? (1.35 + charge * 0.45) : 1.0;
    for (const m of [...mobs]) {
      if (m._dead) continue;
      const dx = m.x - p.x, dz = m.z - p.z, dist = Math.hypot(dx, dz);
      if (dist > range + mobRadius(m) * 0.5 || Math.abs(m.y - p.y) > 4.2) continue;
      const dot = dist < 0.7 ? 1 : (dx * flat.x + dz * flat.z) / dist;
      if (dot < Math.cos(halfAng)) continue;
      const { dmg, crit } = rollDmg(mult);
      damageMob(p.id, m, dmg, crit || charged, 0, 'weapon_sword', true);
      fx.hits.push({ id: m.id, x: r2(m.x), y: r2(m.y), z: r2(m.z), dmg, crit: crit || charged });
    }
    if (st.awakened && charged) {
      for (const m of [...mobs]) {
        if (m._dead) continue;
        const dx = m.x - p.x, dz = m.z - p.z;
        const proj = dx * flat.x + dz * flat.z;
        if (proj < range * 0.5 || proj > 11.5) continue;
        const perp = Math.abs(dx * (-flat.z) + dz * flat.x);
        if (perp <= 1.6 + mobRadius(m) * 0.45) {
          const { dmg, crit } = rollDmg(0.95);
          damageMob(p.id, m, dmg, crit, 0, 'weapon_sword_wave', true);
          fx.hits.push({ id: m.id, x: r2(m.x), y: r2(m.y), z: r2(m.z), dmg, crit });
        }
      }
      fx.awakenedProc = true;
    }
    fx.range = +range.toFixed(2);
    fx.charged = charged;
    hitOresAndAirdropsBySkill(p, range + 1.0, flat, halfAng);
  } else if (wk === 'dragon_shield') {
    const dur = (def.blockDur || 1.8) + st.vfxTier * 0.25;
    const red = Math.min(0.85, (def.blockReduce || 0.70) + (st.isMythic ? 0.08 : 0) + (st.awakened ? 0.05 : 0));
    p.weaponShieldUntil = now + Math.round(dur * 1000);
    p.weaponShieldReduce = red;
    const rad = st.range * st.areaMult;
    for (const m of [...mobs]) {
      if (m._dead) continue;
      if (Math.hypot(m.x - p.x, m.z - p.z) > rad + mobRadius(m) * 0.5) continue;
      const { dmg, crit } = rollDmg(1);
      damageMob(p.id, m, dmg, crit, 0, 'weapon_shield', true);
      if (!m.boss && canDisplaceMob(m, now)) {
        m.progress = Math.max(0, (m.progress || 0) - (m.elite ? 0.6 : 1.6));
        m.kbImmuneUntil = now + DISPLACE_IMMUNE_MS;
      }
      m.slowLeft = Math.max(m.slowLeft || 0, m.boss ? 0.8 : 1.6);
      if (st.awakened) {
        m.shieldVulnLeft = Math.max(m.shieldVulnLeft || 0, 2.2);
        m.shieldVulnMult = Math.max(m.shieldVulnMult || 0, 0.15);
      }
      fx.hits.push({ id: m.id, x: r2(m.x), y: r2(m.y), z: r2(m.z), dmg, crit });
    }
    if (st.isMythic || st.awakened) techHeal(p, 10, 'dragon_shield');
    fx.radius = +rad.toFixed(2);
    fx.blockDur = +dur.toFixed(2);
    fx.blockReduce = +red.toFixed(2);
    fx.awakenedProc = st.awakened;
    hitOresAndAirdropsBySkill(p, rad + 0.8, null, Math.PI);
  } else if (wk === 'alien_amplifier') {
    const rad = (def.range || 7.2) * st.areaMult;
    const dur = (def.buffDur || 6.0) + (st.awakened ? 2.0 : 0);
    const haste = +((def.buffHaste || 0.24) * st.skillMult).toFixed(3);
    const dmgBonus = +((def.buffDmg || 0.16) * st.skillMult).toFixed(3);
    const buffed = [];
    for (const t of towers) {
      if (Math.hypot(t.x - p.x, t.z - p.z) > rad) continue;
      const wasOn = (t.overclockLeft || 0) > 0;
      t.overclockHaste = wasOn ? Math.max(t.overclockHaste || 0, haste) : haste;
      t.overclockDmgMult = wasOn ? Math.max(t.overclockDmgMult || 1, 1 + dmgBonus) : (1 + dmgBonus);
      t.overclockLeft = Math.max(t.overclockLeft || 0, dur);
      buffed.push(t.id);
    }
    for (const m of [...mobs]) {
      if (m._dead) continue;
      if (Math.hypot(m.x - p.x, m.z - p.z) <= rad * 0.85) {
        const { dmg, crit } = rollDmg(st.awakened ? 1.35 : 0.75);
        damageMob(p.id, m, dmg, crit, 0, 'weapon_amp', true);
        fx.hits.push({ id: m.id, x: r2(m.x), y: r2(m.y), z: r2(m.z), dmg, crit });
        if (fx.hits.length >= (st.awakened ? 8 : 3)) break;
      }
    }
    fx.radius = +rad.toFixed(2);
    fx.towers = buffed;
    fx.haste = haste;
    fx.dmgBonus = dmgBonus;
    fx.duration = dur;
    fx.awakenedProc = st.awakened;
    broadcast({ type: 'towers_sync_overclock', towers: towers.map(publicTower) });
  } else if (wk === 'alien_boomerang') {
    const { dmg } = rollDmg(1);
    const boom = {
      id: nextWeaponEntId++,
      ownerId: p.id,
      x: p.x + flat.x * 0.8,
      y: p.y + 1.1,
      z: p.z + flat.z * 0.8,
      startX: p.x,
      startZ: p.z,
      dx: flat.x,
      dz: flat.z,
      traveled: 0,
      maxDist: st.range,
      speed: weaponProjectileSpeed('alien_boomerang', 23),
      hitR: 1.35 * st.areaMult,
      dmg,
      returning: false,
      hitOut: new Set(),
      hitBack: new Set(),
      age: 0,
      rarity: w.rarity,
      isMythic: st.isMythic,
      awakened: st.awakened,
    };
    if (weaponBoomerangs.length < 16) weaponBoomerangs.push(stampWeaponCast(boom, snapshotWeaponCast()));
    fx.range = st.range;
    fx.boomId = boom.id;
    fx.awakenedProc = st.awakened;
    hitOresAndAirdropsBySkill(p, 5.0, flat, Math.PI * 0.35);
  } else if (wk === 'sky_bow') {
    // 20261229r：箭沿準心方向飛行，飛到每隻怪的位置時才結算該隻的傷害
    const charged = charge >= 0.45;
    const range = st.range * (charged ? 1.15 : 0.85);
    const maxPierce = charged ? 99 : 2;
    const width = (charged ? 1.25 : 0.9) * (1 + st.vfxTier * 0.08);
    const mult = charged ? (1.40 + charge * 0.55) : 0.85;
    const candidates = [];
    for (const m of mobs) {
      if (m._dead) continue;
      const dx = m.x - p.x, dz = m.z - p.z;
      const proj = dx * flat.x + dz * flat.z;
      if (proj < 0 || proj > range) continue;
      const perp = Math.abs(dx * (-flat.z) + dz * flat.x);
      if (perp <= width + mobRadius(m) * 0.5) candidates.push({ m, proj });
    }
    candidates.sort((a, b) => a.proj - b.proj);
    let endX = p.x + flat.x * range, endZ = p.z + flat.z * range;
    const ownerId = p.id;
    const hitIds = [];
    const schedule = (left, run) => { if (weaponShots.length < 64) weaponShots.push(stampWeaponCast({ kind: 'arrow', left, run }, snapshotWeaponCast())); else run(); };
    const n = Math.min(maxPierce, candidates.length);
    for (let i = 0; i < n; i++) {
      const m = candidates[i].m;
      if (m._dead) continue;
      const decay = (st.isMythic || charged) ? 1 : Math.max(0.75, 1 - i * 0.12);
      const flight = Math.max(0.04, candidates[i].proj / weaponProjectileSpeed('sky_bow', 52));
      hitIds.push(m.id);
      schedule(flight, () => {
        if (m._dead) return;
        const hits = [];
        withWeaponHit({ sx: p.x, sz: p.z, charged }, () => {
          const { dmg, crit } = rollDmg(mult * decay);
          damageMob(ownerId, m, dmg, crit || charged, 0, 'weapon_bow', true);
          hits.push({ id: m.id, x: r2(m.x), y: r2(m.y), z: r2(m.z), dmg, crit: crit || charged });
        });
        const owner = players.get(ownerId);
        if (owner) triggerWarGod(owner);
      });
      if (!charged && i === maxPierce - 1) { endX = m.x; endZ = m.z; }
    }
    if (st.awakened && charged) {
      const gust = [];
      for (const m of [...mobs]) {
        if (m._dead || hitIds.includes(m.id)) continue;
        const dx = m.x - p.x, dz = m.z - p.z;
        const proj = dx * flat.x + dz * flat.z;
        if (proj < 0 || proj > range) continue;
        const perp = Math.abs(dx * (-flat.z) + dz * flat.x);
        if (perp <= width + 1.4) gust.push({ m, proj });
      }
      for (const g of gust) {
        schedule(Math.max(0.04, g.proj / weaponProjectileSpeed('sky_bow', 52)), () => {
          if (g.m._dead) return;
          withWeaponHit({ sx: p.x, sz: p.z, charged }, () => {
            const { dmg, crit } = rollDmg(0.65);
            damageMob(ownerId, g.m, dmg, crit, 0, 'weapon_bow_gust', true);
          });
        });
      }
      fx.awakenedProc = true;
    }
    const endDist = Math.hypot(endX - p.x, endZ - p.z);
    fx.tx = r2(endX); fx.tz = r2(endZ); fx.charged = charged; fx.pierceCount = hitIds.length;
    fx.flight = +(Math.max(0.04, endDist / weaponProjectileSpeed('sky_bow', 52))).toFixed(3); fx.delayed = true;
    hitOresAndAirdropsBySkill(p, 5.5, flat, Math.PI * 0.3);
  } else if (wk === 'sky_spear') {
    const range = st.range * (1 + st.vfxTier * 0.06);
    const width = 1.25 * st.areaMult;
    const slowDur = (def.slowDur || 2.5) + st.vfxTier * 0.35;
    for (const m of [...mobs]) {
      if (m._dead) continue;
      const dx = m.x - p.x, dz = m.z - p.z;
      const proj = dx * flat.x + dz * flat.z;
      if (proj < -0.5 || proj > range + mobRadius(m) * 0.5) continue;
      const perp = Math.abs(dx * (-flat.z) + dz * flat.x);
      if (perp <= width + mobRadius(m) * 0.45 && Math.abs(m.y - p.y) <= 4) {
        const { dmg, crit } = rollDmg(1);
        damageMob(p.id, m, dmg, crit, 0, 'weapon_spear', true);
        m.slowLeft = Math.max(m.slowLeft || 0, slowDur);
        fx.hits.push({ id: m.id, x: r2(m.x), y: r2(m.y), z: r2(m.z), dmg, crit, slowed: true });
      }
    }
    if (st.awakened) {
      const tipX = p.x + flat.x * range, tipZ = p.z + flat.z * range;
      for (const m of [...mobs]) {
        if (m._dead) continue;
        if (Math.hypot(m.x - tipX, m.z - tipZ) <= 2.6 + mobRadius(m) * 0.4) {
          const { dmg, crit } = rollDmg(0.65);
          damageMob(p.id, m, dmg, crit, 0, 'weapon_spear_frost', true);
          m.slowLeft = Math.max(m.slowLeft || 0, slowDur);
          fx.hits.push({ id: m.id, x: r2(m.x), y: r2(m.y), z: r2(m.z), dmg, crit, slowed: true });
        }
      }
      fx.awakenedProc = true;
    }
    fx.range = +range.toFixed(2);
    hitOresAndAirdropsBySkill(p, range + 0.8, flat, Math.PI * 0.35);
  }

    // 三階被動：小木棒／古龍重劍／古龍巨盾／星界增幅法器即時觸發
    if (ascendTier >= 3 && fx.hits.length) {
      if (wk === 'wooden_stick') {
        p._wpnPassive.stickStacks = Math.min(5, ((p._wpnPassive.stickUntil || 0) > now ? (p._wpnPassive.stickStacks || 0) : 0) + fx.hits.length);
        p._wpnPassive.stickUntil = now + 4000;
      } else if (wk === 'dragon_sword') {
        p._wpnPassive.swordStacks = Math.min(6, ((p._wpnPassive.swordUntil || 0) > now ? (p._wpnPassive.swordStacks || 0) : 0) + 1);
        p._wpnPassive.swordUntil = now + 5000;
      } else if (wk === 'dragon_shield') {
        techHeal(p, 5, 'dragon_shield_t3');
        for (const m of [...mobs]) {
          if (m._dead) continue;
          if (Math.hypot(m.x - p.x, m.z - p.z) <= 4.5 + mobRadius(m) * 0.4) {
            const { dmg, crit } = rollDmg(0.8);
            damageMob(p.id, m, dmg, crit, 0, 'weapon_shield_t3', true);
          }
        }
      } else if (wk === 'alien_amplifier') {
        const hitIds = new Set(fx.hits.map((h) => h.id));
        let bounces = 0;
        for (const m of [...mobs]) {
          if (m._dead || hitIds.has(m.id)) continue;
          if (Math.hypot(m.x - p.x, m.z - p.z) <= st.range * 1.15) {
            const { dmg, crit } = rollDmg(0.65);
            damageMob(p.id, m, dmg, crit, 0, 'weapon_amp_chain', true);
            fx.hits.push({ id: m.id, x: r2(m.x), y: r2(m.y), z: r2(m.z), dmg, crit });
            if (++bounces >= 2) break;
          }
        }
      }
    }
    // 當局 Lv.4：每 5 下左鍵觸發專屬附加效果（衝擊波／額外投射物）
    if (isLv4Proc) {
      fx.lv4Proc = true;
      const lv4Range = Math.max(7.5, st.range * 0.9);
      let lv4Hits = 0;
      for (const m of [...mobs]) {
        if (m._dead) continue;
        const dx = m.x - p.x, dz = m.z - p.z;
        const proj = dx * flat.x + dz * flat.z;
        const perp = Math.abs(dx * (-flat.z) + dz * flat.x);
        const inLine = proj >= -0.5 && proj <= lv4Range && perp <= 2.2 + mobRadius(m) * 0.5;
        const inRing = (wk === 'dragon_shield' || wk === 'alien_amplifier') && Math.hypot(dx, dz) <= 6.5 + mobRadius(m) * 0.5;
        if (inLine || inRing) {
          const { dmg, crit } = rollDmg(wk === 'sky_bow' || wk === 'alien_boomerang' ? 0.85 : 1.05, m);
          damageMob(p.id, m, dmg, crit, 0, 'weapon_lv4_' + wk, true);
          if (wk === 'sky_spear') m.slowLeft = Math.max(m.slowLeft || 0, 2.0);
          fx.hits.push({ id: m.id, x: r2(m.x), y: r2(m.y), z: r2(m.z), dmg, crit, lv4: true });
          if (++lv4Hits >= 6) break;
        }
      }
    }
  } finally { _wpnHitCtx = _prevWpnCtx; }
  if (fx.hits.length) triggerWarGod(p);
  fx.cd = effCd;
  fx.ascendTier = ascendTier;
  fx.matchLv = matchLv;
  if (p._weaponCastTag && p._weaponCastTag.castId != null) { fx.source = p._weaponCastTag.source; fx.castId = p._weaponCastTag.castId; }
  broadcast(fx);
  send(p.ws, { type: 'weapon_cd', weaponKey: w.weaponKey, left: Math.round(effCd * 1000), cd: effCd });
}

// ---------------- 20261229s 右鍵專屬技能（武器一階解鎖・四階強化・當局 Lv.5 可連放 2 次） ----------------
function applySafeWeaponFreeze(m, dur) {
  if (!m || m._dead) return;
  if (m.boss) {
    // 嚴守 Boss 控制下限：Boss 不會被完全冰凍，僅短暫緩速 0.5s
    m.slowLeft = Math.max(m.slowLeft || 0, Math.min(0.55, dur * 0.25));
  } else if (m.elite) {
    m.freezeLeft = Math.max(m.freezeLeft || 0, Math.min(1.2, dur * 0.55));
    m.slowLeft = Math.max(m.slowLeft || 0, dur);
  } else {
    m.freezeLeft = Math.max(m.freezeLeft || 0, dur);
    m.slowLeft = Math.max(m.slowLeft || 0, dur + 0.6);
  }
}

function applySafeWeaponPush(m, kb, now) {
  if (!m || m._dead || kb <= 0) return;
  if (m.boss) {
    // 嚴守 Boss 擊退下限（最多 12%，且受免疫窗口保護）
    if (canDisplaceMob(m, now)) {
      m.progress = Math.max(0, (m.progress || 0) - Math.min(0.18, kb * 0.08));
      m.kbImmuneUntil = now + DISPLACE_IMMUNE_MS;
      placeMob(m);
    }
    return;
  }
  if (!canDisplaceMob(m, now)) return;
  const effKb = m.elite ? kb * 0.45 : kb;
  m.progress = Math.max(0, (m.progress || 0) - effKb);
  m.kbImmuneUntil = now + DISPLACE_IMMUNE_MS;
  placeMob(m);
}

function useWeaponRightSkill(p, msg) {
  if (game.phase !== 'combat' || game.gameover || (p.dead || 0) > 0) return;
  const w = equippedWeaponOf(p);
  const tier = w.ascendTier || 0;
  if (tier < 1) {
    send(p.ws, { type: 'weapon_skill_err', kind: 'right', reason: '武器進階至一階才解鎖右鍵技能' });
    return;
  }
  const st = getWeaponEffectiveStats(w);
  const ad = WEAPON_ASCEND_DATA[w.weaponKey] || WEAPON_ASCEND_DATA[STARTER_WEAPON_KEY];
  const rs = ad.rightSkill;
  const matchLv = Math.max(1, Math.min(INMATCH_WEAPON_MAX_LV, Number(p.matchWeaponLv) || 1));
  const matchMods = getInMatchWeaponMods(matchLv);
  const effCd = +(rs.cd * matchMods.rightCdMult).toFixed(2);
  const cdMs = Math.round(effCd * 1000);
  const now = Date.now();

  let doubleCast = false;
  const cdUntil = p.weaponRightCdUntil || 0;
  if (now < cdUntil - 50) {
    if (matchMods.lv5Burst && !p.matchWeaponDoubleUsed && now < (p.matchWeaponDoubleReadyUntil || 0)) {
      doubleCast = true;
      p.matchWeaponDoubleUsed = true;
      p.matchWeaponDoubleReadyUntil = 0;
      p.weaponRightCdUntil = now + cdMs;
    } else {
      send(p.ws, { type: 'weapon_skill_cd', kind: 'right', cd: effCd, leftMs: cdUntil - now, doubleReadyMs: 0 });
      return;
    }
  } else {
    p.weaponRightCdUntil = now + cdMs;
    if (matchMods.lv5Burst) {
      p.matchWeaponDoubleUsed = false;
      p.matchWeaponDoubleReadyUntil = now + 4500;
    } else {
      p.matchWeaponDoubleUsed = true;
      p.matchWeaponDoubleReadyUntil = 0;
    }
  }

  const t4 = tier >= 4;
  const wk = w.weaponKey;
  const dir = vec(msg && msg.dir);
  const flatLen = dir ? Math.hypot(dir.x || 0, dir.z || 0) : 0;
  let flat = flatLen > 1e-4 ? { x: dir.x / flatLen, y: 0, z: dir.z / flatLen } : { x: Math.sin(p.yaw || 0), y: 0, z: Math.cos(p.yaw || 0) };
  const aimPt = resolveWeaponAim(p, msg, Math.max(st.range, rs.range || 16));
  if (aimPt) flat = { x: aimPt.dx, y: 0, z: aimPt.dz };

  const waveScale = 1 + Math.max(0, (game.endlessWave || 1) - 1) * 0.08;
  const playerCrit = techOf(p).critChance || 0;
  const rollDmg = (mult = 1) => {
    const crit = playerCrit > 0 && Math.random() < playerCrit;
    let d = st.baseDmg * waveScale * mult * matchMods.dmgMult * (p.dmgMult || 1) * weaponBuffMult(p);
    if (crit) d *= PLAYER_CRIT_MULT;
    return { dmg: Math.max(1, Math.round(d)), crit };
  };

  const fx = {
    type: 'weapon_skill_fx',
    kind: 'right',
    id: p.id,
    weaponKey: wk,
    skillName: t4 ? ad.t4.name : rs.name,
    enhanced: t4,
    doubleCast,
    x: r2(p.x), y: r2(p.y), z: r2(p.z),
    dir: { x: r2(flat.x), z: r2(flat.z) },
    tx: aimPt ? r2(aimPt.x) : r2(p.x + flat.x * 8),
    tz: aimPt ? r2(aimPt.z) : r2(p.z + flat.z * 8),
    cd: effCd,
    hits: [],
  };

  const _prevWpnCtx = _wpnHitCtx;
  _wpnHitCtx = beginWeaponCast('right', p.x, p.z, true); p._weaponCastTag = _wpnHitCtx;
  try {
    if (wk === 'wooden_stick') {
      const range = rs.range * (t4 ? 1.45 : 1);
      const halfAng = (t4 ? 120 : 85) * Math.PI / 180;
      for (const m of [...mobs]) {
        if (m._dead) continue;
        const dx = m.x - p.x, dz = m.z - p.z, dist = Math.hypot(dx, dz);
        if (dist > range + mobRadius(m) * 0.5) continue;
        const dot = dist < 0.8 ? 1 : (dx * flat.x + dz * flat.z) / dist;
        if (dot < Math.cos(halfAng)) continue;
        const { dmg, crit } = rollDmg(rs.dmgMult + (t4 ? 1.0 : 0));
        damageMob(p.id, m, dmg, crit, 0, 'weapon_stick_r', true);
        applySafeWeaponPush(m, rs.kb * (t4 ? 1.3 : 1), now);
        if (!m.boss) m.flinchLeft = Math.max(m.flinchLeft || 0, t4 ? 0.85 : rs.flinch);
        fx.hits.push({ id: m.id, x: r2(m.x), y: r2(m.y), z: r2(m.z), dmg, crit });
      }
      fx.radius = +range.toFixed(2);
    } else if (wk === 'demon_cannon') {
      const shots = rs.shots || 3;
      const baseDist = aimPt ? aimPt.dist : Math.min(st.range, 12);
      const ownerId = p.id;
      for (let i = 0; i < shots; i++) {
        const isMega = t4 && i === shots - 1;
        const ang = (i - 1) * 0.08;
        const dx = flat.x * Math.cos(ang) - flat.z * Math.sin(ang);
        const dz = flat.x * Math.sin(ang) + flat.z * Math.cos(ang);
        const tx = p.x + dx * baseDist, tz = p.z + dz * baseDist;
        const aoeR = (isMega ? 4.4 : 3.2) * st.areaMult;
        const delay = 0.06 + i * (rs.interval || 0.14) + baseDist / 34;
        const run = () => {
          const hits = [];
          withWeaponHit({ sx: tx, sz: tz, charged: isMega }, () => {
            for (const m of [...mobs]) {
              if (m._dead) continue;
              if (Math.hypot(m.x - tx, m.z - tz) <= aoeR + mobRadius(m) * 0.5) {
                const { dmg, crit } = rollDmg(isMega ? 1.8 : rs.dmgMult);
                damageMob(ownerId, m, dmg, crit, 0, 'weapon_cannon_r', true);
                if (!m.burnImmune) { m.burnLeft = Math.max(m.burnLeft || 0, 3.0); m.burnDps = Math.max(m.burnDps || 0, Math.max(8, Math.round(dmg * 0.3))); m.burnBy = ownerId; m.burnCannon = true; }
                hits.push({ id: m.id, x: r2(m.x), y: r2(m.y), z: r2(m.z), dmg, crit });
              }
            }
          });
          if (isMega && weaponFireZones.length < 18) {
            weaponFireZones.push(stampWeaponCast({ id: nextWeaponEntId++, ownerId, x: tx, z: tz, r: aoeR * 0.85, left: 3.0, tickCd: 0.25, tickDmg: Math.max(8, Math.round(st.baseDmg * waveScale * 0.35)), rarity: w.rarity, cannonLava: true }, snapshotWeaponCast()));
          }
          broadcast(weaponImpactPayload({ type: 'weapon_impact', kind: 'cannon', ownerId, x: r2(tx), z: r2(tz), radius: +aoeR.toFixed(2), hits }, snapshotWeaponCast()));
        };
        if (weaponShots.length < 64) weaponShots.push(stampWeaponCast({ kind: 'cannon_r', left: delay, run }, snapshotWeaponCast())); else run();
      }
      fx.shots = shots; fx.radius = 3.5;
    } else if (wk === 'demon_bomb') {
      const count = rs.count || 3;
      const baseDist = aimPt ? aimPt.dist : Math.min(st.range, 11);
      const targets = [];
      for (let i = 0; i < count; i++) {
        const ang = (i - 1) * (rs.spread || 0.28);
        const dx = flat.x * Math.cos(ang) - flat.z * Math.sin(ang);
        const dz = flat.x * Math.sin(ang) + flat.z * Math.cos(ang);
        const tx = p.x + dx * baseDist, tz = p.z + dz * baseDist;
        const aoeR = 3.2 * st.areaMult;
        const fireDur = 3.5 + (tier >= 2 ? 1.5 : 0);
        const tickDmg = Math.max(6, Math.round(st.baseDmg * waveScale * 0.32));
        const dmgBase = st.baseDmg * waveScale * rs.dmgMult * matchMods.dmgMult * (p.dmgMult || 1) * weaponBuffMult(p);
        const flight = Math.max(0.32, Math.min(0.85, 0.26 + baseDist * 0.045));
        targets.push({ tx: r2(tx), tz: r2(tz), flight: +flight.toFixed(3) });
        if (weaponShots.length < 48) {
          weaponShots.push(stampWeaponCast({ kind: 'bomb', ownerId: p.id, sx: p.x, sz: p.z, tx, tz, dx, dz, left: flight, aoeR, fireDur, tickDmg, dmgBase, critChance: playerCrit, awakened: t4, rarity: w.rarity }, snapshotWeaponCast()));
        } else {
          detonateWeaponBomb({ ownerId: p.id, tx, tz, dx, dz, aoeR, fireDur, tickDmg, dmgBase, critChance: playerCrit, awakened: t4, rarity: w.rarity });
        }
      }
      fx.targets = targets; fx.radius = 3.2;
    } else if (wk === 'insect_staff') {
      const count = t4 ? 6 : (rs.count || 4);
      const sx = aimPt ? aimPt.x : p.x + flat.x * 6;
      const sz = aimPt ? aimPt.z : p.z + flat.z * 6;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2;
        const big = t4 && i < 2;
        const { dmg } = rollDmg(big ? 1.5 : 0.85);
        if (weaponSummons.length < 28) {
          weaponSummons.push(stampWeaponCast({
            id: nextWeaponEntId++, ownerId: p.id,
            x: sx + Math.cos(ang) * 1.3, y: p.y + 0.5, z: sz + Math.sin(ang) * 1.3,
            yaw: p.yaw || 0, dmg, speed: big ? 6.8 : 7.8, left: rs.dur || 8.0, atkCd: 0.15,
            big, rarity: w.rarity, awakened: t4,
          }, snapshotWeaponCast()));
        }
      }
      fx.count = count; fx.tx = r2(sx); fx.tz = r2(sz); fx.radius = 2.6;
    } else if (wk === 'insect_crossbow') {
      const count = t4 ? 7 : (rs.count || 5);
      const spread = t4 ? 0.68 : (rs.spread || 0.52);
      const range = st.range * 1.1;
      const ownerId = p.id;
      const rays = [];
      for (let i = 0; i < count; i++) {
        const ang = ((i / Math.max(1, count - 1)) - 0.5) * spread;
        const dx = flat.x * Math.cos(ang) - flat.z * Math.sin(ang);
        const dz = flat.x * Math.sin(ang) + flat.z * Math.cos(ang);
        const endX = p.x + dx * range, endZ = p.z + dz * range;
        rays.push({ dx: r2(dx), dz: r2(dz), tx: r2(endX), tz: r2(endZ) });
        let pierced = 0;
        const maxP = t4 ? 3 : 1;
        for (const m of [...mobs]) {
          if (m._dead) continue;
          const mx = m.x - p.x, mz = m.z - p.z;
          const proj = mx * dx + mz * dz;
          if (proj < 0 || proj > range) continue;
          const perp = Math.abs(mx * (-dz) + mz * dx);
          if (perp <= 1.0 + mobRadius(m) * 0.45) {
            const { dmg, crit } = rollDmg(rs.dmgMult);
            damageMob(ownerId, m, dmg, crit, 0, 'weapon_crossbow_r', true);
            m.poisonLeft = Math.max(m.poisonLeft || 0, 3.8);
            m.poisonDps = Math.max(m.poisonDps || 0, Math.max(6, Math.round(dmg * 0.3)));
            m.poisonBy = ownerId;
            fx.hits.push({ id: m.id, x: r2(m.x), y: r2(m.y), z: r2(m.z), dmg, crit });
            if (++pierced >= maxP) break;
          }
        }
      }
      fx.rays = rays; fx.count = count;
    } else if (wk === 'dragon_sword') {
      const rad = (rs.radius || 5.4) * st.areaMult * (t4 ? 1.18 : 1);
      const spins = t4 ? 2 : 1;
      for (let s = 0; s < spins; s++) {
        for (const m of [...mobs]) {
          if (m._dead) continue;
          if (Math.hypot(m.x - p.x, m.z - p.z) <= rad + mobRadius(m) * 0.5) {
            const { dmg, crit } = rollDmg(t4 ? 1.45 : rs.dmgMult);
            damageMob(p.id, m, dmg, crit, 0, 'weapon_sword_r', true);
            applySafeWeaponPush(m, rs.kb || 1.4, now);
            fx.hits.push({ id: m.id, x: r2(m.x), y: r2(m.y), z: r2(m.z), dmg, crit });
          }
        }
      }
      if (t4) {
        for (const m of [...mobs]) {
          if (m._dead) continue;
          const d = Math.hypot(m.x - p.x, m.z - p.z);
          if (d > rad && d <= rad + 5.5) {
            const { dmg, crit } = rollDmg(1.2);
            damageMob(p.id, m, dmg, crit, 0, 'weapon_sword_r_wave', true);
            fx.hits.push({ id: m.id, x: r2(m.x), y: r2(m.y), z: r2(m.z), dmg, crit });
          }
        }
      }
      fx.radius = +rad.toFixed(2);
    } else if (wk === 'dragon_shield') {
      const dashDist = t4 ? 11.0 : (rs.dashDist || 8.0);
      const width = rs.width || 2.8;
      p.weaponShieldUntil = Math.max(p.weaponShieldUntil || 0, now + 2200);
      p.weaponShieldReduce = 0.80;
      const sx = p.x, sz = p.z;
      const endX = sx + flat.x * dashDist, endZ = sz + flat.z * dashDist;
      for (const m of [...mobs]) {
        if (m._dead) continue;
        const dx = m.x - sx, dz = m.z - sz;
        const proj = dx * flat.x + dz * flat.z;
        if (proj < -0.8 || proj > dashDist + 1.2) continue;
        const perp = Math.abs(dx * (-flat.z) + dz * flat.x);
        if (perp <= width + mobRadius(m) * 0.5) {
          const { dmg, crit } = rollDmg(rs.dmgMult);
          damageMob(p.id, m, dmg, crit, 0, 'weapon_shield_r', true);
          applySafeWeaponPush(m, rs.kb || 2.8, now);
          m.slowLeft = Math.max(m.slowLeft || 0, m.boss ? 0.5 : 1.8);
          fx.hits.push({ id: m.id, x: r2(m.x), y: r2(m.y), z: r2(m.z), dmg, crit });
        }
      }
      if (t4) {
        for (const m of [...mobs]) {
          if (m._dead) continue;
          if (Math.hypot(m.x - endX, m.z - endZ) <= 5.5 + mobRadius(m) * 0.5) {
            const { dmg, crit } = rollDmg(1.6);
            damageMob(p.id, m, dmg, crit, 0, 'weapon_shield_r_slam', true);
            applySafeWeaponPush(m, 2.2, now);
            fx.hits.push({ id: m.id, x: r2(m.x), y: r2(m.y), z: r2(m.z), dmg, crit });
          }
        }
      }
      fx.tx = r2(endX); fx.tz = r2(endZ); fx.radius = t4 ? 5.5 : 3.2;
    } else if (wk === 'alien_amplifier') {
      const rad = rs.radius || 10.0;
      const dur = rs.dur || 6.0;
      const haste = t4 ? 0.65 : (rs.speedBonus || 0.45);
      const dmgB = t4 ? 0.35 : (rs.dmgBonus || 0.25);
      const buffed = [];
      for (const t of towers) {
        if (Math.hypot(t.x - p.x, t.z - p.z) > rad) continue;
        t.overclockHaste = Math.max(t.overclockHaste || 0, haste);
        t.overclockDmgMult = Math.max(t.overclockDmgMult || 1, 1 + dmgB);
        t.overclockLeft = Math.max(t.overclockLeft || 0, dur);
        buffed.push(t.id);
      }
      if (t4) {
        for (const m of [...mobs]) {
          if (m._dead) continue;
          if (Math.hypot(m.x - p.x, m.z - p.z) <= rad) {
            const { dmg, crit } = rollDmg(1.4);
            damageMob(p.id, m, dmg, crit, 0, 'weapon_amp_r', true);
            fx.hits.push({ id: m.id, x: r2(m.x), y: r2(m.y), z: r2(m.z), dmg, crit });
          }
        }
      }
      fx.radius = rad; fx.towers = buffed; fx.duration = dur;
      broadcast({ type: 'towers_sync_overclock', towers: towers.map(publicTower) });
    } else if (wk === 'alien_boomerang') {
      const orbits = t4 ? 5 : (rs.orbits || 3);
      const rad = (rs.radius || 4.2) * (t4 ? 1.4 : 1);
      const tx = aimPt ? aimPt.x : p.x + flat.x * 9;
      const tz = aimPt ? aimPt.z : p.z + flat.z * 9;
      const ownerId = p.id;
      for (let o = 0; o < orbits; o++) {
        const delay = 0.12 + o * 0.32;
        const run = () => {
          const hits = [];
          withWeaponHit({ sx: tx, sz: tz, charged: t4 }, () => {
            for (const m of [...mobs]) {
              if (m._dead) continue;
              if (Math.hypot(m.x - tx, m.z - tz) <= rad + mobRadius(m) * 0.5) {
                const { dmg, crit } = rollDmg(rs.dmgMult);
                damageMob(ownerId, m, dmg, crit, 0, 'weapon_boom_r', true);
                hits.push({ id: m.id, x: r2(m.x), y: r2(m.y), z: r2(m.z), dmg, crit });
              }
            }
          });
          broadcast(weaponImpactPayload({ type: 'weapon_impact', kind: 'boomerang_orbit', ownerId, x: r2(tx), z: r2(tz), radius: +rad.toFixed(2), hits }, snapshotWeaponCast()));
        };
        if (weaponShots.length < 64) weaponShots.push(stampWeaponCast({ kind: 'boom_r', left: delay, run }, snapshotWeaponCast())); else run();
      }
      fx.tx = r2(tx); fx.tz = r2(tz); fx.radius = +rad.toFixed(2); fx.orbits = orbits;
    } else if (wk === 'sky_bow') {
      const range = rs.range || 26;
      const width = rs.width || 1.8;
      const maxPierce = rs.pierce || 10;
      const cands = [];
      for (const m of mobs) {
        if (m._dead) continue;
        const dx = m.x - p.x, dz = m.z - p.z;
        const proj = dx * flat.x + dz * flat.z;
        if (proj < 0 || proj > range) continue;
        const perp = Math.abs(dx * (-flat.z) + dz * flat.x);
        if (perp <= width + mobRadius(m) * 0.5) cands.push({ m, proj });
      }
      cands.sort((a, b) => a.proj - b.proj);
      const hitList = cands.slice(0, maxPierce);
      for (const item of hitList) {
        const m = item.m;
        if (m._dead) continue;
        const { dmg, crit } = rollDmg(rs.dmgMult);
        damageMob(p.id, m, dmg, true, 0, 'weapon_bow_r', true);
        applySafeWeaponPush(m, 1.0, now);
        fx.hits.push({ id: m.id, x: r2(m.x), y: r2(m.y), z: r2(m.z), dmg, crit: true });
        if (t4) {
          for (const m2 of [...mobs]) {
            if (m2._dead || m2.id === m.id) continue;
            if (Math.hypot(m2.x - m.x, m2.z - m.z) <= 2.8 + mobRadius(m2) * 0.4) {
              const b2 = rollDmg(0.8);
              damageMob(p.id, m2, b2.dmg, b2.crit, 0, 'weapon_bow_r_blast', true);
            }
          }
        }
      }
      fx.tx = r2(p.x + flat.x * range); fx.tz = r2(p.z + flat.z * range); fx.range = range;
    } else if (wk === 'sky_spear') {
      const dashDist = rs.dashDist || 9.0;
      const width = rs.width || 2.4;
      const freezeDur = rs.freezeDur || 2.2;
      const sx = p.x, sz = p.z;
      const endX = sx + flat.x * dashDist, endZ = sz + flat.z * dashDist;
      for (const m of [...mobs]) {
        if (m._dead) continue;
        const dx = m.x - sx, dz = m.z - sz;
        const proj = dx * flat.x + dz * flat.z;
        if (proj < -0.6 || proj > dashDist + 1.2) continue;
        const perp = Math.abs(dx * (-flat.z) + dz * flat.x);
        if (perp <= width + mobRadius(m) * 0.5) {
          const { dmg, crit } = rollDmg(rs.dmgMult);
          damageMob(p.id, m, dmg, crit, 0, 'weapon_spear_r', true);
          applySafeWeaponFreeze(m, freezeDur);
          fx.hits.push({ id: m.id, x: r2(m.x), y: r2(m.y), z: r2(m.z), dmg, crit, frozen: !m.boss });
        }
      }
      if (t4) {
        for (const m of [...mobs]) {
          if (m._dead) continue;
          if (Math.hypot(m.x - endX, m.z - endZ) <= 5.0 + mobRadius(m) * 0.5) {
            const { dmg, crit } = rollDmg(1.5);
            damageMob(p.id, m, dmg, crit, 0, 'weapon_spear_r_nova', true);
            applySafeWeaponFreeze(m, freezeDur);
            fx.hits.push({ id: m.id, x: r2(m.x), y: r2(m.y), z: r2(m.z), dmg, crit, frozen: !m.boss });
          }
        }
      }
      fx.tx = r2(endX); fx.tz = r2(endZ); fx.radius = t4 ? 5.0 : 2.6;
    }
  } finally { _wpnHitCtx = _prevWpnCtx; }

  if (fx.hits.length) triggerWarGod(p);
  if (p._weaponCastTag && p._weaponCastTag.castId != null) { fx.source = p._weaponCastTag.source; fx.castId = p._weaponCastTag.castId; }
  broadcast(tagSkillHits(fx));
  send(p.ws, {
    type: 'weapon_skill_cd',
    kind: 'right',
    cd: effCd,
    leftMs: cdMs,
    doubleReadyMs: p.matchWeaponDoubleReadyUntil > now ? (p.matchWeaponDoubleReadyUntil - now) : 0,
  });
}

// ---------------- 20261229s 五階覺醒終極大招 [Q] ----------------
function useWeaponUltimate(p, msg) {
  if (game.phase !== 'combat' || game.gameover || (p.dead || 0) > 0) return;
  const w = equippedWeaponOf(p);
  const tier = w.ascendTier || 0;
  if (tier < WEAPON_MAX_ASCEND_TIER) {
    send(p.ws, { type: 'weapon_skill_err', kind: 'ultimate', reason: '需要武器五階覺醒才解鎖終極大招 [Q]' });
    return;
  }
  const st = getWeaponEffectiveStats(w);
  const ad = WEAPON_ASCEND_DATA[w.weaponKey] || WEAPON_ASCEND_DATA[STARTER_WEAPON_KEY];
  const ult = ad.t5;
  const now = Date.now();
  const cdMs = Math.round((ult.cd || 30) * 1000);
  if (now < (p.weaponUltCdUntil || 0) - 50) {
    send(p.ws, { type: 'weapon_skill_cd', kind: 'ultimate', cd: ult.cd, leftMs: (p.weaponUltCdUntil || 0) - now });
    return;
  }
  p.weaponUltCdUntil = now + cdMs;

  const wk = w.weaponKey;
  const dir = vec(msg && msg.dir);
  const flatLen = dir ? Math.hypot(dir.x || 0, dir.z || 0) : 0;
  let flat = flatLen > 1e-4 ? { x: dir.x / flatLen, y: 0, z: dir.z / flatLen } : { x: Math.sin(p.yaw || 0), y: 0, z: Math.cos(p.yaw || 0) };
  const aimPt = resolveWeaponAim(p, msg, 18);
  if (aimPt) flat = { x: aimPt.dx, y: 0, z: aimPt.dz };
  const tx = aimPt ? aimPt.x : p.x + flat.x * 10;
  const tz = aimPt ? aimPt.z : p.z + flat.z * 10;

  const matchLv = Math.max(1, Math.min(INMATCH_WEAPON_MAX_LV, Number(p.matchWeaponLv) || 1));
  const matchMods = getInMatchWeaponMods(matchLv);
  const waveScale = 1 + Math.max(0, (game.endlessWave || 1) - 1) * 0.08;
  const rollDmg = (mult = 1) => ({ dmg: Math.max(1, Math.round(st.baseDmg * waveScale * mult * matchMods.dmgMult * (p.dmgMult || 1) * weaponBuffMult(p) * 1.25)), crit: true });

  const fx = {
    type: 'weapon_skill_fx',
    kind: 'ultimate',
    id: p.id,
    weaponKey: wk,
    skillName: ult.name,
    x: r2(p.x), y: r2(p.y), z: r2(p.z),
    dir: { x: r2(flat.x), z: r2(flat.z) },
    tx: r2(tx), tz: r2(tz),
    radius: ult.radius || 7.5,
    cd: ult.cd,
    hits: [],
  };

  const _prevWpnCtx = _wpnHitCtx;
  _wpnHitCtx = beginWeaponCast('ultimate', p.x, p.z, true); p._weaponCastTag = _wpnHitCtx;
  try {
    if (wk === 'alien_amplifier') {
      const rad = ult.radius || 18;
      for (const t of towers) {
        if (Math.hypot(t.x - p.x, t.z - p.z) <= rad) {
          t.overclockHaste = Math.max(t.overclockHaste || 0, ult.speedBonus || 0.75);
          t.overclockDmgMult = Math.max(t.overclockDmgMult || 1, 1 + (ult.dmgBonus || 0.40));
          t.overclockLeft = Math.max(t.overclockLeft || 0, ult.dur || 8.0);
        }
      }
      broadcast({ type: 'towers_sync_overclock', towers: towers.map(publicTower) });
      let struck = 0;
      for (const m of [...mobs]) {
        if (m._dead) continue;
        const { dmg, crit } = rollDmg(ult.dmgMult || 2.5);
        damageMob(p.id, m, dmg, crit, 0, 'weapon_ult_' + wk, true);
        fx.hits.push({ id: m.id, x: r2(m.x), y: r2(m.y), z: r2(m.z), dmg, crit });
        if (++struck >= 12) break;
      }
    } else if (wk === 'insect_staff') {
      const count = ult.count || 8;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2;
        const { dmg } = rollDmg(ult.dmgMult || 1.5);
        if (weaponSummons.length < 34) {
          weaponSummons.push(stampWeaponCast({
            id: nextWeaponEntId++, ownerId: p.id,
            x: tx + Math.cos(ang) * 2.0, y: p.y + 0.5, z: tz + Math.sin(ang) * 2.0,
            yaw: p.yaw || 0, dmg, speed: 9.0, left: ult.dur || 10.0, atkCd: 0.1,
            big: true, rarity: w.rarity, awakened: true,
          }, snapshotWeaponCast()));
        }
      }
      for (const s of weaponSummons) { if (s.ownerId === p.id) { s.dmg = Math.round(s.dmg * 1.5); s.speed *= 1.3; } }
    } else if (wk === 'dragon_sword') {
      const len = ult.length || 16, halfW = (ult.width || 4.8) * 0.5;
      for (const m of [...mobs]) {
        if (m._dead) continue;
        const dx = m.x - p.x, dz = m.z - p.z;
        const proj = dx * flat.x + dz * flat.z;
        const perp = Math.abs(dx * (-flat.z) + dz * flat.x);
        if (proj >= -1 && proj <= len && perp <= halfW + mobRadius(m) * 0.5) {
          const { dmg, crit } = rollDmg(ult.dmgMult || 3.8);
          damageMob(p.id, m, dmg, crit, 0, 'weapon_ult_sword', true);
          applySafeWeaponPush(m, 2.5, now);
          fx.hits.push({ id: m.id, x: r2(m.x), y: r2(m.y), z: r2(m.z), dmg, crit });
        }
      }
    } else {
      // 區域爆發型終極大招（巨木連打、煉獄砲擊、焦土火海、萬毒箭幕、金龍壁壘、星輪風暴、天穹箭雨、極光冰封陣）
      const cx = (wk === 'wooden_stick' || wk === 'dragon_shield' || wk === 'alien_boomerang') ? p.x : tx;
      const cz = (wk === 'wooden_stick' || wk === 'dragon_shield' || wk === 'alien_boomerang') ? p.z : tz;
      const rad = ult.radius || 7.2;
      if (wk === 'dragon_shield') { p.weaponShieldUntil = Math.max(p.weaponShieldUntil || 0, now + 5000); p.weaponShieldReduce = 0.85; }
      if ((wk === 'demon_bomb' || wk === 'demon_cannon') && weaponFireZones.length < 20) {
        weaponFireZones.push(stampWeaponCast({ id: nextWeaponEntId++, ownerId: p.id, x: cx, z: cz, r: rad, left: ult.fireDur || 5.5, tickCd: 0.25, tickDmg: Math.max(12, Math.round(st.baseDmg * waveScale * 0.55)), rarity: w.rarity, ...(wk === 'demon_cannon' ? { cannonLava: true } : {}) }, snapshotWeaponCast()));
      }
      const multi = wk === 'wooden_stick' ? 3 : (wk === 'sky_bow' ? 2 : 1);
      for (const m of [...mobs]) {
        if (m._dead) continue;
        if (Math.hypot(m.x - cx, m.z - cz) <= rad + mobRadius(m) * 0.5) {
          const { dmg, crit } = rollDmg((ult.dmgMult || 2.5) * (multi > 1 ? 0.75 * multi : 1));
          damageMob(p.id, m, dmg, crit, 0, 'weapon_ult_' + wk, true);
          if (wk === 'wooden_stick' || wk === 'dragon_shield') applySafeWeaponPush(m, 3.0, now);
          if (wk === 'sky_spear') applySafeWeaponFreeze(m, ult.freezeDur || 3.0);
          if (wk === 'sky_bow') m.slowLeft = Math.max(m.slowLeft || 0, m.boss ? 0.5 : 2.5);
          if (wk === 'insect_crossbow') { m.poisonLeft = Math.max(m.poisonLeft || 0, 5.0); m.poisonDps = Math.max(m.poisonDps || 0, Math.round(dmg * 0.28)); m.poisonBy = p.id; }
          fx.hits.push({ id: m.id, x: r2(m.x), y: r2(m.y), z: r2(m.z), dmg, crit });
        }
      }
      fx.tx = r2(cx); fx.tz = r2(cz);
    }
  } finally { _wpnHitCtx = _prevWpnCtx; }

  if (fx.hits.length) triggerWarGod(p);
  if (p._weaponCastTag && p._weaponCastTag.castId != null) { fx.source = p._weaponCastTag.source; fx.castId = p._weaponCastTag.castId; }
  broadcast(tagSkillHits(fx));
  send(p.ws, { type: 'weapon_skill_cd', kind: 'ultimate', cd: ult.cd, leftMs: cdMs });
}

// 敲擊升級錘：對準防禦塔敲擊直接升級（沿用原本升級規則：優先消耗強化鎚，否則 120G）
function hammerHit(p, msg) {
  const reject = (reason, extra = {}) => send(p.ws, { type: 'hammer_result', ok: false, towerId: msg.towerId || null, reason, ...extra });
  if (game.phase !== 'combat') return reject('只能在關卡中使用升級錘');
  if (game.gameover) return reject('遊戲已結束');
  const t = msg.towerId ? towers.find((tw) => tw.id === msg.towerId) : null;
  if (!t) return reject('請對準防禦塔敲擊');
  if (Math.hypot(p.x - t.x, p.z - t.z) > SOCKET_RANGE + 3.5) return reject('離防禦塔太遠，請靠近後再敲');
  if ((t.level || 1) >= TOWER_MAX_LEVEL) return reject('這座防禦塔已經是最高等級 Lv' + TOWER_MAX_LEVEL, { maxed: true });
  if ((t.level || 1) === TOWER_BRANCH_LEVEL && !t.branch && TOWER_BRANCHES[t.type] && TOWER_BRANCHES[t.type].a && TOWER_BRANCHES[t.type].b) {
    return reject('請先選擇 Lv.' + TOWER_BRANCH_LEVEL + ' 升級分支', { branchNeeded: true });
  }
  const before = t.level || 1;
  let reason = '';
  // 借用 upgradeTower 的完整規則；攔截它的拒絕原因轉成敲擊結果
  const origSend = null;
  upgradeTower(p, { towerId: t.id }, (r) => { reason = r; });
  if ((t.level || 1) > before) send(p.ws, { type: 'hammer_result', ok: true, towerId: t.id, level: t.level });
  else reject(reason || '無法升級');
}

// ---------- 防禦塔 4 分支里程碑統計、解鎖與戰前 4 選 2 攜帶 ----------
function ensurePlayerBranchData(p) {
  if (!p) return;
  if (!p.towerBranchStats) p.towerBranchStats = normalizeTowerBranchStats({});
  if (!p.towerBranchUnlocked) p.towerBranchUnlocked = normalizeTowerBranchUnlocked({}, p.towerBranchStats);
  if (!p.towerBranchLoadout) p.towerBranchLoadout = normalizeTowerBranchLoadout({}, p.towerBranchUnlocked);
}
function incTowerBranchStat(p, towerType, statKey, amount = 1) {
  if (!p || !towerType || !TOWER_DEFS[towerType] || !(amount > 0)) return;
  ensurePlayerBranchData(p);
  const bag = p.towerBranchStats[towerType] || (p.towerBranchStats[towerType] = {});
  bag[statKey] = Math.max(0, Math.floor((bag[statKey] || 0) + amount));
  const curUnl = p.towerBranchUnlocked[towerType] || ['a', 'b'];
  let newly = [];
  for (const br of ['c', 'd']) {
    if (!curUnl.includes(br) && getTowerBranchMilestoneProgress(towerType, br, p.towerBranchStats).met) {
      curUnl.push(br);
      newly.push(br);
    }
  }
  if (newly.length) {
    p.towerBranchUnlocked[towerType] = TOWER_BRANCH_IDS.filter((b) => curUnl.includes(b));
    scheduleSave(p, 300);
    for (const br of newly) {
      const bd = getTowerBranchDef(towerType, br);
      const td = TOWER_DEFS[towerType];
      if (p.ws) send(p.ws, { type: 'tower_branch_unlocked', towerType, branch: br, towerName: td?.name || towerType, branchName: bd?.name || br, icon: bd?.icon || '⭐' });
    }
    if (p.ws) send(p.ws, metaPayload(p));
  }
}
function setTowerBranchLoadout(p, msg) {
  const reject = (reason) => send(p.ws, { type: 'meta_rejected', reason });
  return reject('局內分支已與 4 向星盤合一，請直接在該塔的「⭐ 4 向分支星盤」解鎖最多 2 條特色分支（100% 免費重置）');
  const tk = String(msg.towerType || '');
  if (!TOWER_DEFS[tk]) return reject('未知的防禦塔');
  ensurePlayerBranchData(p);
  p.towerBranchUnlocked = normalizeTowerBranchUnlocked(p.towerBranchUnlocked, p.towerBranchStats);
  const avail = effectiveTowerBranchUnlocked(p.towerBranchUnlocked, p.towerBranchStats)[tk] || ['a', 'b']; // 🧪 測試全解鎖時 C/D 可攜帶
  const raw = Array.isArray(msg.branches) ? msg.branches : [];
  const picked = [];
  for (const b of raw) {
    if (TOWER_BRANCH_IDS.includes(b) && !picked.includes(b)) picked.push(b);
  }
  if (picked.length !== 2) return reject('每座防禦塔必須攜帶剛好 2 個不同的升級分支');
  for (const b of picked) {
    if (!avail.includes(b)) return reject('分支尚未解鎖，請先達成該塔里程碑');
  }
  p.towerBranchLoadout[tk] = picked;
  scheduleSave(p, 250);
  send(p.ws, metaPayload(p));
  send(p.ws, { type: 'tower_branch_loadout_saved', towerType: tk, branches: picked });
}
function claimTowerBranchMilestone(p, msg) {
  const reject = (reason) => send(p.ws, { type: 'meta_rejected', reason });
  const tk = String(msg.towerType || '');
  const br = String(msg.branch || '');
  if (!TOWER_DEFS[tk] || (br !== 'c' && br !== 'd')) return reject('無效的里程碑分支');
  ensurePlayerBranchData(p);
  const prog = getTowerBranchMilestoneProgress(tk, br, p.towerBranchStats);
  if (!prog.met) return reject('尚未達成解鎖條件（' + prog.current + '/' + prog.target + '）');
  const cur = new Set(p.towerBranchUnlocked[tk] || ['a', 'b']);
  cur.add(br);
  p.towerBranchUnlocked[tk] = TOWER_BRANCH_IDS.filter((b) => cur.has(b));
  scheduleSave(p, 250);
  send(p.ws, metaPayload(p));
  const bd = getTowerBranchDef(tk, br);
  send(p.ws, { type: 'tower_branch_unlocked', towerType: tk, branch: br, towerName: TOWER_DEFS[tk].name, branchName: bd?.name || br, icon: bd?.icon || '⭐' });
}

// ---------- 防禦塔升級分支（Lv5 從攜帶的 2 個分支中擇一） ----------
function chooseTowerBranch(p, msg) {
  const reject = (reason) => send(p.ws, { type: 'tower_branch_rejected', reason });
  if (game.gameover) return reject('遊戲已結束');
  const t = msg.towerId ? towerById.get(msg.towerId) : null;
  if (!t) return reject('找不到這座防禦塔');
  if (t.ownerId !== p.id && players.has(t.ownerId)) return reject('只能為自己建造的防禦塔選擇升級分支');
  if ((t.level || 1) < TOWER_BRANCH_LEVEL) return reject('防禦塔需達到 Lv' + TOWER_BRANCH_LEVEL + ' 才能選擇升級分支');
  if (t.branch) return reject('這座防禦塔已經選好升級分支，無法更換');
  const br = TOWER_BRANCH_IDS.includes(msg.branch) ? msg.branch : null;
  const bDef = getTowerBranchDef(t.type, br);
  if (!bDef) return reject('無效的升級分支');
  ensurePlayerBranchData(p);
  const allowed = Array.isArray(t.branchChoices) && t.branchChoices.length >= 1
    ? t.branchChoices
    : getTowerInGameBranchChoices(t.type, p.towerMeta && p.towerMeta[t.type] ? p.towerMeta[t.type].techNodes : null);
  if (!allowed.includes(br)) return reject('本局該塔只攜帶了「' + allowed.map((k) => getTowerBranchDef(t.type, k)?.name || k).join('／') + '」分支');
  t.branch = br;
  incTowerBranchStat(p, t.type, 'branchPicks', 1);
  if (t.type === 'mg' && br === 'c') {
    t.jet = { x: t.x, y: FLOOR_Y + 4.4, z: t.z, yaw: 0, atkCd: 0.25, targetId: null, orbitAngle: Math.random() * Math.PI * 2 };
  }
  if (t.type === 'ice' && br === 'd') {
    t.winterCd = 2.0; // 選完冬天塔 2 秒後先來第一波寒潮，之後每 8 秒
  }
  if (t.type === 'summoner' && br === 'd') {
    // 巨像上限為 1 隻：若原本已有超過 1 隻盟友先清掉讓位
    soldiers = soldiers.filter((s) => !(s.towerId === t.id && s.kind === 'summoner'));
    t.spawnCd = 0.5;
  }
  recomputeAuras();
  if (t.type === 'barracks') syncBarracksSoldiers(t);
  if (t.type === 'aura') syncAuraBarracks();
  if (t.type === 'miner') refreshMinerOreTarget(t);
  broadcast({ type: 'tower_branch_chosen', tower: publicTower(t), branch: br, branchName: bDef.name, by: p.id, name: p.name, towers: towers.map(publicTower), soldiers: soldiers.map(publicSoldier) });
}

// ---------- 防禦塔攻擊目標優先設定 ----------
function setTowerTarget(p, msg) {
  const reject = (reason) => send(p.ws, { type: 'tower_target_rejected', reason });
  if (game.gameover) return reject('遊戲已結束');
  const t = msg.towerId ? towerById.get(msg.towerId) : null;
  if (!t) return reject('找不到這座防禦塔');
  if (t.ownerId !== p.id && players.has(t.ownerId)) return reject('只能設定自己建造的防禦塔攻擊目標');
  if (!isValidTargetPriority(msg.targetPriority)) return reject('無效的攻擊目標優先選項');
  // 無法對空的塔不接受「飛行中」，避免存下無效設定
  const wantPrio = normalizeTargetPriority(msg.targetPriority);
  if (t.type === 'miner' || t.type === 'aura') return reject('輔助塔不會攻擊，沒有鎖定目標設定');
  if (wantPrio === 'air' && TOWER_NO_ANTI_AIR.has(t.type)) return reject('此防禦塔無法攻擊空中飛行怪，不能設定為「空軍優先」');
  t.targetPriority = wantPrio;
  broadcast({ type: 'tower_target_updated', tower: publicTower(t), targetPriority: t.targetPriority, by: p.id, towers: towers.map(publicTower) });
}

// ---------- 局內搬移防禦塔（已移除，改為明確拒絕請求） ----------
function moveTower(p) {
  send(p.ws, { type: 'tower_move_rejected', reason: '局內搬移防禦塔功能已移除，請改用拆塔後重新建造' });
}

// ---------- 賣出 ----------
function sellItem(p, msg) {
  const idx = p.inventory.findIndex((it) => it.id === msg.itemId);
  if (idx < 0) return send(p.ws, { type: 'sell_rejected', reason: '背包裡沒有這個物品（裝備中的武器不能賣）' });
  const it = p.inventory.splice(idx, 1)[0];
  if (isWeaponItem(it)) {
    const dia = sellDiamondPrice(it);
    p.diamonds = (p.diamonds || 0) + dia;
    scheduleSave(p, 200);
    send(p.ws, invPayload(p));
    send(p.ws, metaPayload(p));
    send(p.ws, { type: 'item_sold', item: it, price: 0, diamonds: dia, diamondTotal: p.diamonds, gold: p.gold, guest: !p.accountKey });
    return;
  }
  const price = sellPrice(it);
  p.gold += price;
  scheduleSave(p, 200);
  send(p.ws, invPayload(p));
  send(p.ws, { type: 'item_sold', item: it, price, diamonds: 0, diamondTotal: p.diamonds || 0, gold: p.gold, guest: !p.accountKey });
}
function sellAllUnused(p) {
  // 一鍵賣出多餘武器：保留全部強化鎚與比目前裝備更高等級的武器
  const keep = new Set();
  for (const it of p.inventory) {
    if (it.kind === 'hammer') keep.add(it.id);
    if (it.kind === 'weapon') {
      const cur = it.slot === 'melee' ? p.equippedBlade : p.equippedGun;
      if ((it.level || 1) > ((cur && cur.level) || 1)) keep.add(it.id);
    }
  }
  let total = 0, dia = 0, count = 0;
  p.inventory = p.inventory.filter((it) => {
    if (keep.has(it.id)) return true;
    if (isWeaponItem(it)) dia += sellDiamondPrice(it); else total += sellPrice(it);
    count++; return false;
  });
  if (!count) return send(p.ws, { type: 'sell_rejected', reason: '沒有可賣出的多餘武器（會保留強化鎚與比身上更高等級的武器）' });
  p.gold += total;
  p.diamonds = (p.diamonds || 0) + dia;
  scheduleSave(p, 200);
  send(p.ws, invPayload(p));
  send(p.ws, metaPayload(p));
  send(p.ws, { type: 'item_sold', count, price: total, diamonds: dia, diamondTotal: p.diamonds, gold: p.gold, bulk: true, guest: !p.accountKey });
}

// 📦 鑑定大師：依玩家（優先掉落歸屬者）的鑑定機率讓裝備品質升一階
function appraiseDrop(gear, who) {
  if (!gear) return gear;
  let chance = who ? (techOf(who).appraiseChance || 0) : 0;
  if (!who) for (const p of players.values()) chance = Math.max(chance, techOf(p).appraiseChance || 0);
  return appraiseGear(gear, chance).gear;
}

function killMob(m, by) {
  if (!m || m._dead) return;
  m._dead = true;
  m.incomingDmg = 0;
  if (m.kind === 'magma_bomber') broadcast({ type: 'spawner_fx', fx: 'explode', mobId: m.id, x: r2(m.x), y: r2(m.y + 0.6), z: r2(m.z) });
  if (m.kind === 'magma_slime' && !((m.silenceLeft || 0) > 0)) splitMagmaSlime(m); // 沉默中死亡不分裂
  if (m.kind === 'demon_bomber' && !((m.silenceLeft || 0) > 0)) {
    for (const tw of towers) {
      if (Math.hypot(tw.x - m.x, tw.z - m.z) <= 3.5 * TILE_SIZE) tw.jammedLeft = Math.max(tw.jammedLeft || 0, 2.2);
    }
    broadcast({ type: 'spawner_fx', fx: 'demon_bomb', mobId: m.id, x: r2(m.x), y: r2(m.y + 0.6), z: r2(m.z) });
  }
  if (m.kind === 'insect_splitter' && !((m.silenceLeft || 0) > 0) && !m.fromSplit) {
    broadcast({ type: 'spawner_fx', fx: 'split', mobId: m.id, x: r2(m.x), y: r2(m.y + 0.5), z: r2(m.z) });
    for (const lo of [-0.55, 0.55]) {
      const c = spawnChildMob('insect_larva', m, lo);
      if (c) { c.fromSplit = true; c.speed *= 1.2; }
    }
  }
  const i = mobs.indexOf(m);
  if (i >= 0) mobs.splice(i, 1);
  const killer = typeof by === 'number' ? players.get(by) : null;
  // 擊殺賞金：不管是玩家或任何玩家的塔擊殺，房內所有在線玩家都各自套用自己的賞金科技獲得賞金；擊殺數（塔擊殺）記給建塔者
  const towerKill = typeof by === 'string' && by.startsWith('tower:');
  const towerOwner = towerKill ? creditPlayer(by) : null;
  if (killer) {
    killer.kills++;
    ensurePlayerProgression(killer);
    killer.careerStats.totalKills += 1;
    if (m.boss) {
      killer.careerStats.bossKills += 1;
      grantBossCoreDrops();
    }
    grantPlayerExp(killer, m.boss ? PLAYER_EXP_GAIN.bossKill : PLAYER_EXP_GAIN.kill, 'kill');
    grantInMatchWeaponExp(killer, m.boss ? INMATCH_WEAPON_EXP_GAIN.boss : (m.elite ? INMATCH_WEAPON_EXP_GAIN.elite : INMATCH_WEAPON_EXP_GAIN.normal));
    persistCombatProgress(killer);
    checkAndAwardAchievements(killer);
  } else if (towerOwner && players.get(towerOwner.id) === towerOwner) {
    towerOwner.kills++;
    ensurePlayerProgression(towerOwner);
    towerOwner.careerStats.totalKills += 1;
    if (m.boss) {
      towerOwner.careerStats.bossKills += 1;
      grantBossCoreDrops();
    }
    const killTower = towerById.get(Number(by.slice(6)));
    if (killTower && killTower.aceCore && Array.isArray(towerOwner.plantCores)) {
      const pc = towerOwner.plantCores.find((c) => c.id === killTower.aceCore.id);
      if (pc && pc.records) pc.records.totalKills = (pc.records.totalKills || 0) + 1;
    }
    if (killTower && killTower.type) grantMasteryExp(towerOwner, 'tower', killTower.type, m.boss ? 40 : 8);
    if (killTower && killTower.type) grantTowerMetaExp(towerOwner, killTower.type, m.boss ? TOWER_META_EXP_GAIN.bossKill : TOWER_META_EXP_GAIN.kill, 'kill');
    grantPlayerExp(towerOwner, m.boss ? PLAYER_EXP_GAIN.bossKill : PLAYER_EXP_GAIN.kill, 'kill');
    grantInMatchWeaponExp(towerOwner, Math.round((m.boss ? INMATCH_WEAPON_EXP_GAIN.boss : (m.elite ? INMATCH_WEAPON_EXP_GAIN.elite : INMATCH_WEAPON_EXP_GAIN.normal)) * INMATCH_WEAPON_EXP_GAIN.towerRatio));
    persistCombatProgress(towerOwner);
    checkAndAwardAchievements(towerOwner);
  }
  // 💣 加農砲 B 定時塔：若敵人在引爆前提前死亡，身上所有黏著炸藥立即原地引爆！
  if (Array.isArray(m.timeBombs) && m.timeBombs.length) {
    const bombs = m.timeBombs.splice(0);
    for (const bm of bombs) detonateTimeBomb(bm, m.x, m.z);
  }
  // 💰 機槍塔 D 金幣槍 / 地刺 D 貪婪捕獸夾：掛有金幣標記的敵人死亡時額外掉金幣（受單塔與全隊 60G/波上限保護）
  if (m.goldMark && m.goldMark.bonus > 0) {
    const gmOwner = players.get(m.goldMark.ownerId) || towerOwner || killer || [...players.values()][0];
    const gmTower = m.goldMark.towerId ? towerById.get(m.goldMark.towerId) : null;
    const gmCap = m.goldMark.cap || 18;
    const given = grantCappedMarkGold(gmOwner, gmTower, m.goldMark.bonus, gmCap);
    if (given > 0) emitGearFx({ kind: 'gold_pop', x: r2(m.x), y: r2(m.y + 1.2), z: r2(m.z), gold: given });
    if (gmTower && gmTower.type === 'mg' && gmTower.branch === 'd' && gmTower.personalTech?.br?.d?.mgWantedBonus) {
      gmTower._waveMarkKills = (gmTower._waveMarkKills || 0) + 1;
      if (!gmTower._waveWantedDone && gmTower._waveMarkKills >= 8) {
        gmTower._waveWantedDone = true;
        const wb = grantCappedMarkGold(gmOwner, null, 8, 60);
        if (wb > 0) emitGearFx({ kind: 'gold_pop', x: r2(gmTower.x), y: r2(gmTower.y + 1.8), z: r2(gmTower.z), gold: wb });
      }
    }
  }
  // 🏺 光環 C 財富圖騰：範圍內友塔擊殺額外掉金幣（每座光環每波上限 15G，全隊標記類上限 60G）
  if (towerKill) {
    const kt = towerById.get(Number(by.slice(6)));
    if (kt && towerOwner) {
      incTowerBranchStat(towerOwner, kt.type, 'kills', 1);
      if (m.boss || m.elite) incTowerBranchStat(towerOwner, kt.type, 'eliteKills', 1);
      if (m.flying || m.boss) incTowerBranchStat(towerOwner, kt.type, 'airBossKills', 1);
      const ab = auraBuffs.get(kt.id);
      if (ab && ab.greedKillGold > 0) {
        const mainAu = towerById.get(ab.mainId);
        grantCappedMarkGold(towerOwner, mainAu, ab.greedKillGold, 15);
      }
      if (ab && Array.isArray(ab.auraIds)) {
        for (const aid of ab.auraIds) {
          const auT = towerById.get(aid);
          if (auT) auT._waveAuraKills = (auT._waveAuraKills || 0) + 1;
          const auOwner = auT ? players.get(auT.ownerId) : null;
          if (auOwner) incTowerBranchStat(auOwner, 'aura', 'auraKills', 1);
        }
      }
    }
  }
  // 🎭 迷惑塔 D 傀儡複製體：掛有 5 秒魂印的敵人死亡時，原地誕生紫色幻影替我方作戰 6 秒（每塔上限 3 隻）
  if (m.soulMark && (m.soulMarkLeft || 0) > 0) {
    const sm = m.soulMark;
    const phantoms = soldiers.filter((s) => s.towerId === sm.towerId && s.phantom && s.hp > 0);
    if (phantoms.length < 3) {
      soldiers.push({
        id: nextSoldierId++, towerId: sm.towerId, ownerId: sm.ownerId,
        kind: 'summoner', tier: 'phantom', branch: 'd', phantom: true,
        x: m.x, y: FLOOR_Y, z: m.z, yaw: m.yaw || 0,
        hp: Math.max(40, Math.round(sm.hp || 80)), maxHp: Math.max(40, Math.round(sm.hp || 80)),
        dmg: Math.max(10, Math.round(sm.dmg || 22)), atkCd: 0.4, lifeLeft: 6.0 + (sm.durAdd || 0), ghostPop: !!sm.ghostPop,
        level: sm.level || 5, islandId: m.islandId || 0, progress: m.progress || 0,
      });
    }
  }
    // 20261229j：怪物死亡掉落地上金幣，玩家須靠近撿取
  const coinDrop = coinSystem.drop(m);
  const bountyShown = coinDrop ? coinDrop.lastValue : 0;
  if (m.isGoldenRunner) {
    game.goldenRunnersKilled = (game.goldenRunnersKilled || 0) + 1;
    const diaGain = 3;
    for (const q of players.values()) {
      q.diamonds = (q.diamonds || 0) + diaGain;
      send(q.ws, invPayload(q));
      send(q.ws, metaPayload(q));
      scheduleSave(q, 200);
    }
    broadcast({ type: 'golden_runner_killed', mobId: m.id, gold: bountyShown, diamonds: diaGain, x: r2(m.x), y: r2(m.y + 0.8), z: r2(m.z), byName: killer ? killer.name : (towerOwner ? towerOwner.name : '防禦塔') });
  }
  // ❤️ 嗜血回復：角色親自擊殺
  if (killer && !m._noLeech) {
    const leech = techOf(killer).leechHp || 0;
    if (leech > 0 && killer.hp > 0 && killer.hp < (killer.maxHp || 100)) {
      killer.hp = Math.min(killer.maxHp || 100, killer.hp + leech);
      send(killer.ws, { type: 'player_healed', id: killer.id, hp: killer.hp, maxHp: killer.maxHp || 100, amount: leech, reason: 'leech' });
    }
  }
  emitMobDied({ mobId: m.id, by, kills: killer ? killer.kills : 0, gold: bountyShown, x: r2(m.x), y: r2(m.y + 0.6), z: r2(m.z), kind: m.kind });
  // ❄️ 寒冰塔專屬三件套（2.A）：被凍結的敵人死亡時冰晶碎裂，對周圍 3.4 格造成傷害並減速 2.5 秒
  if (m.freezeLeft > 0 && m.iceShatterDmg > 0) {
    const shDmg = m.iceShatterDmg;
    const shBy = m.iceShatterBy || by;
    for (const m2 of [...mobs]) {
      if (m2 === m || m2._dead || m2.charmedLeft > 0) continue;
      if (Math.hypot(m2.x - m.x, m2.z - m.z) <= 3.4) {
        m2.slowLeft = Math.max(m2.slowLeft || 0, 2.5);
        emitGearFx({ kind: 'ice_shatter', from: { x: r2(m.x), y: r2(m.y + 0.8), z: r2(m.z) }, to: { x: r2(m2.x), y: r2(m2.y + 0.8), z: r2(m2.z) } });
        damageMob(shBy, m2, shDmg, false, 0, 'ice');
      }
    }
  }
  // 🔥 凝固汽油罐（flame_napalm）：燃燒中的敵人死亡時，火焰蔓延到 2.5 格內最近的敵人
  if (m.burnLeft > 0 && typeof by === 'string' && by.startsWith('tower:')) {
    const ft = towerById.get(by.slice(6));
    const fst = ft && towerStatsOf(ft);
    if (ft && ft.type === 'flamethrower' && hasTr(fst, 'flame_spread')) {
      const wildfire = hasSyn(fst, 'pair_flame_wildfire');
      const spreadR = wildfire ? 3.8 : 2.5;
      const spreadN = wildfire ? 2 : 1;
      const excl = new Set();
      for (let k = 0; k < spreadN; k++) {
        const o = nearestOther(m, spreadR, excl);
        if (!o) break;
        excl.add(o);
        o.burnLeft = Math.max(o.burnLeft || 0, m.burnLeft); o.burnDmg = Math.max(o.burnDmg || 0, m.burnDmg || 3); o.burnBy = by; o.burnCannon = !!m.burnCannon;
        emitGearFx({ kind: 'shock', x: r2(o.x), y: r2(o.y + 0.6), z: r2(o.z) });
      }
    }
  }
  // 🧪 劇毒倒鉤（pair_spike_acid）：腐蝕與流血並存的敵人死亡時，向 2.5 格內擴散流血
  if ((m.bleedLeft || 0) > 0 && (m.corrodeLeft || 0) > 0 && m.bleedAcidSpread) {
    for (const o of [...mobs]) {
      if (o === m || o._dead || o.charmedLeft > 0) continue;
      if (Math.hypot(o.x - m.x, o.z - m.z) <= 2.5) {
        o.bleedLeft = Math.max(o.bleedLeft || 0, 3); o.bleedDmg = Math.max(o.bleedDmg || 0, m.bleedDmg || 2); o.bleedBy = m.bleedBy || by;
      }
    }
  }
  // 💥 接地爆裂核（tesla_nova）+ 靜電引爆（pair_tesla_detonate）
  if ((m.staticLeft || 0) > 0 && m.teslaNovaDmg > 0) {
    const nDmg = m.teslaNovaDmg, nBy = m.teslaNovaBy || by, reStatic = !!m.teslaNovaChain;
    emitGearFx({ kind: 'shock', x: r2(m.x), y: r2(m.y + 0.7), z: r2(m.z) });
    for (const o of [...mobs]) {
      if (o === m || o._dead || o.charmedLeft > 0) continue;
      if (Math.hypot(o.x - m.x, o.z - m.z) <= 2.6) {
        if (reStatic) { o.staticLeft = Math.max(o.staticLeft || 0, 3); o.teslaNovaDmg = Math.max(o.teslaNovaDmg || 0, nDmg); o.teslaNovaBy = nBy; o.teslaNovaChain = true; }
        damageMob(nBy, o, nDmg, false, 0, 'chain');
      }
    }
  }
  // 💔 心碎咒印（charm_detonate）+ 噬魂咒印（pair_charm_vamp）：被魅惑敵人陣亡時引爆心靈衝擊
  if ((m.charmedLeft || 0) > 0 && m.charmDetonateDmg > 0) {
    const cDmg = m.charmDetonateDmg, cBy = m.charmDetonateBy || by, vamp = !!m.charmVamp;
    emitGearFx({ kind: 'shock', x: r2(m.x), y: r2(m.y + 0.8), z: r2(m.z) });
    let hitAny = false;
    for (const o of [...mobs]) {
      if (o === m || o._dead || o.charmedLeft > 0) continue;
      if (Math.hypot(o.x - m.x, o.z - m.z) <= 2.8) { hitAny = true; damageMob(cBy, o, cDmg, false, 0, 'shock'); }
    }
    if (hitAny && vamp) {
      for (const ally of mobs) {
        if (ally !== m && !ally._dead && (ally.charmedLeft || 0) > 0 && Math.hypot(ally.x - m.x, ally.z - m.z) <= 4.5) {
          ally.hp = Math.min(ally.maxHp, ally.hp + Math.max(1, Math.round(ally.maxHp * 0.08)));
        }
      }
    }
  }
  // 📣 共鳴增幅器（aura_haste）+ 狂熱信標（pair_aura_frenzy）
  if (typeof by === 'string' && by.startsWith('tower:')) {
    const kt = towerById.get(by.slice(6));
    if (kt) {
      const hasteAura = towers.find((a) => a.type === 'aura' && Math.hypot(a.x - kt.x, a.z - kt.z) <= (towerStatsOf(a).range || 7) && hasTr(towerStatsOf(a), 'aura_haste'));
      if (hasteAura) {
        const isFrenzy = (m.markLeft || 0) > 0 && hasSyn(towerStatsOf(hasteAura), 'pair_aura_frenzy');
        kt.cd = Math.max(0, (kt.cd || 0) * (isFrenzy ? 0.5 : 0.7));
      }
    }
  }
  killCounter++;
  const luckOwner = killer || null;
  const luck = luckOwner ? (luckOwner.luckMult || 1) : 1;
  if (m.boss) bossDeathRewards(m, by);
  if (m.boss && m.finalBoss && game.phase === 'combat' && isStageRun() && !mobs.some((x) => !x._dead && x.boss && x.finalBoss)) stageVictory();
  else if (!m.summoned) {
    // 普通怪掉落（已全面停掉舊版武器與舊防禦塔裝備）：強化鎚 2.75%、核心素材（生命樹露／精煉微塵）3.2%；幸運尋寶按比例加成
    const r = Math.random();
    const wH = Math.min(0.95, NORMAL_DROP_HAMMER * luck);
    const wM = Math.min(0.95 - wH, NORMAL_DROP_GEAR * luck);
    if (r < wH) tryWaveDrop(m.wave, makeLootItem('hammer', 1), m.x + 0.8, m.z + 0.6);
    else if (r < wH + wM) {
      const mk = Math.random() < 0.55 ? 'tree_dew' : 'refine_dust';
      const md = CORE_MATERIALS[mk];
      tryWaveDrop(m.wave, { kind: 'core_material', materialKey: mk, qty: 1, boostMult: premiumBoost.dropMultNow(activeRoom), name: md.name, icon: md.icon, rarity: md.rarity }, m.x, m.z);
    }
  }
  if (killer && killer.accountKey) scheduleSave(killer);
}
function handleShot(p, origin, dir) {
  const gun = p.equippedGun, def = WEAPON_DEFS[gun.weaponType] || WEAPON_DEFS.rifle;
  const mult = (RARITIES[gun.level] || RARITIES[1]).dmgMult;
  const pellets = def.pellets || 1;
  for (let i = 0; i < pellets; i++) {
    let d = dir;
    if (pellets > 1 || def.spread > 0.01) {
      d = norm({ x: dir.x + (Math.random() - 0.5) * 2 * def.spread, y: dir.y + (Math.random() - 0.5) * 2 * def.spread, z: dir.z + (Math.random() - 0.5) * 2 * def.spread });
    }
    firePellet(p, origin, d, gun, def, mult, pellets > 1);
  }
}
function firePellet(p, origin, dir, gun, def, mult, pellet) {
  let best = null, bestT = 60;
  for (const m of mobs) {
    const t = raySphere(origin, dir, mobCenter(m), mobRadius(m));
    if (t !== null && t < bestT) { bestT = t; best = m; }
  }
  const pillarHitT = game.pillars.length ? rayHitPillar(origin, dir, bestT, game.pillars) : null;
  if (pillarHitT !== null && pillarHitT < bestT) { best = null; bestT = pillarHitT; }
  const end = (best || pillarHitT !== null)
    ? { x: origin.x + dir.x * bestT, y: origin.y + dir.y * bestT, z: origin.z + dir.z * bestT }
    : { x: origin.x + dir.x * 60, y: origin.y + dir.y * 60, z: origin.z + dir.z * 60 };
  broadcast({ type: 'shot', id: p.id, origin, end: { x: r2(end.x), y: r2(end.y), z: r2(end.z) }, hitMob: best ? best.id : null, gunType: gun.weaponType, gunLevel: gun.level, pellet: !!pellet });
  if (!best) return;
  const headY = best.kind === 'slime' ? 0.95 : best.kind === 'golem' ? 1.7 : 1.05;
  const head = end.y > best.y + headY;
  const base = def.baseDamage * mult * (p.dmgMult || 1);
  const pc = techOf(p).critChance || 0;
  const techCrit = pc > 0 && Math.random() < pc;
  const crit = head || techCrit;
  let dmg = head ? base * def.headMult : base;
  if (techCrit) dmg = Math.max(dmg, base * PLAYER_CRIT_MULT);
  if (best.flying && p.mounted) dmg *= MOUNT_AIR_COMBAT_MULT;
  damageMob(p.id, best, Math.round(dmg), crit, gun.weaponType === 'sniper' ? 0.8 : 0.3);
  if (crit) triggerWarGod(p);
}
function handleMelee(p, origin, dir) {
  const blade = p.equippedBlade, bdef = WEAPON_DEFS.blade;
  const bdmg = Math.round(bdef.baseDamage * (RARITIES[blade.level] || RARITIES[1]).dmgMult * (p.dmgMult || 1));
  broadcast({ type: 'melee', id: p.id, origin, dir, bladeLevel: blade.level });
  const flat = norm({ x: dir.x, y: 0, z: dir.z });
  for (const m of [...mobs]) {
    const dx = m.x - p.x, dz = m.z - p.z;
    const dist = Math.hypot(dx, dz);
    if (dist > bdef.range + mobRadius(m) * 0.5) continue;
    if (Math.abs(m.y - p.y) > 3) continue;
    const dot = dist < 0.01 ? 1 : (dx * flat.x + dz * flat.z) / dist;
    if (dot < Math.cos((110 * Math.PI) / 180 / 2)) continue;
    const pc = techOf(p).critChance || 0;
    const crit = pc > 0 && Math.random() < pc;
    const airMult = m.flying && p.mounted ? MOUNT_AIR_COMBAT_MULT : 1;
    damageMob(p.id, m, Math.round((crit ? bdmg * PLAYER_CRIT_MULT : bdmg) * airMult), crit, 0);
    if (crit) triggerWarGod(p);
  }
}

// 🏆 戰神降臨：角色攻擊暴擊時，周圍 7 格內友方防禦塔獲得 3 秒攻速 +15%
function triggerWarGod(p) {
  if (!techOf(p).warGod) return;
  const R = WARGOD_RADIUS_TILES * TILE_SIZE;
  const until = Date.now() + WARGOD_DURATION * 1000;
  const ids = [];
  for (const t of towers) {
    if (Math.hypot(t.x - p.x, t.z - p.z) > R) continue;
    t.warGodUntil = until;
    ids.push(t.id);
  }
  if (ids.length) broadcast({ type: 'wargod_buff', by: p.id, towerIds: ids, until, duration: WARGOD_DURATION, towers: towers.map(publicTower) });
}

// 防禦塔裝備大廳操作（登入帳號與訪客共用同一套規則）
function mutateTowerGear(meta, body) {
  meta.towerGearBag = normalizeTowerGearBag(meta.towerGearBag);
  meta.towerGearEquipped = normalizeTowerGearEquipped(meta.towerGearEquipped, meta.towerGearBag);
  const act = String(body.action || '');
  const gearId = typeof body.gearId === 'string' ? body.gearId : '';

  if (act === 'lock' || act === 'unlock') {
    const g = meta.towerGearBag.find((x) => x.id === gearId);
    if (!g) return { ok: false, error: '找不到這件防禦塔裝備' };
    if (act === 'lock') g.locked = true; else delete g.locked;
    return { ok: true, outcome: { action: act, gearId, locked: act === 'lock' } };
  }

  if (act === 'equip') {
    const tk = String(body.towerType || '');
    if (!LOADOUT_TOWERS.includes(tk)) return { ok: false, error: '未知的防禦塔類型' };
    const g = meta.towerGearBag.find((x) => x.id === gearId);
    if (!g) return { ok: false, error: '找不到這件防禦塔裝備' };
    if (!isGearAllowedOnTower(g, tk)) {
      const reqTk = GEAR_TEMPLATES[g.templateId]?.towerType;
      return { ok: false, error: '此裝備為「' + (TOWER_DEFS[reqTk]?.name || reqTk) + '」專屬，無法裝在其他防禦塔上' };
    }
    const prevTk = findGearEquippedTower(meta.towerGearEquipped, gearId);
    if (prevTk) meta.towerGearEquipped[prevTk] = meta.towerGearEquipped[prevTk].filter((id) => id !== gearId);
    const arr = meta.towerGearEquipped[tk] || [];
    const slotIdx = Number.isInteger(body.slotIndex) && body.slotIndex >= 0 && body.slotIndex < TOWER_GEAR_SLOTS ? body.slotIndex : -1;
    if (slotIdx >= 0 && slotIdx < arr.length) {
      arr[slotIdx] = gearId;
    } else if (arr.length < TOWER_GEAR_SLOTS) {
      arr.push(gearId);
    } else {
      if (prevTk) meta.towerGearEquipped[prevTk].push(gearId);
      return { ok: false, error: (TOWER_DEFS[tk]?.name || '此防禦塔') + ' 的 ' + TOWER_GEAR_SLOTS + ' 個裝備槽已滿，請先卸下一件' };
    }
    meta.towerGearEquipped[tk] = arr;
    return { ok: true, outcome: { action: 'equip', towerType: tk, gearId } };
  }

  if (act === 'unequip') {
    if (gearId) {
      const prevTk = findGearEquippedTower(meta.towerGearEquipped, gearId);
      if (!prevTk) return { ok: false, error: '這件裝備目前沒有裝在防禦塔上' };
      meta.towerGearEquipped[prevTk] = meta.towerGearEquipped[prevTk].filter((id) => id !== gearId);
      return { ok: true, outcome: { action: 'unequip', towerType: prevTk, gearId } };
    }
    const tk = String(body.towerType || '');
    const slotIdx = Number(body.slotIndex);
    if (!LOADOUT_TOWERS.includes(tk) || !Number.isInteger(slotIdx)) return { ok: false, error: '請指定要卸下的裝備' };
    const arr = meta.towerGearEquipped[tk] || [];
    if (slotIdx < 0 || slotIdx >= arr.length) return { ok: false, error: '該裝備槽目前是空的' };
    const removed = arr.splice(slotIdx, 1)[0];
    meta.towerGearEquipped[tk] = arr;
    return { ok: true, outcome: { action: 'unequip', towerType: tk, gearId: removed } };
  }

  if (act === 'upgrade') {
    const g = meta.towerGearBag.find((x) => x.id === gearId);
    if (!g) return { ok: false, error: '找不到這件防禦塔裝備' };
    if ((g.level || 0) >= TOWER_GEAR_MAX_LEVEL) return { ok: false, error: '這件裝備已強化到最高 +' + TOWER_GEAR_MAX_LEVEL };
    const baseCost = gearUpgradeCost(g);
    const cost = smithCost(baseCost, meta.techTree);
    if ((meta.diamonds || 0) < cost) return { ok: false, error: '鑽石不足（需要 ' + cost + '💎）' };
    meta.diamonds -= cost;
    g.level = (g.level || 0) + 1;
    return { ok: true, outcome: { action: 'upgrade', gearId, level: g.level, cost } };
  }

  if (act === 'dismantle') {
    const idx = meta.towerGearBag.findIndex((x) => x.id === gearId);
    if (idx < 0) return { ok: false, error: '找不到這件防禦塔裝備' };
    const eqTk = findGearEquippedTower(meta.towerGearEquipped, gearId);
    if (eqTk) return { ok: false, error: '這件裝備正裝在「' + (TOWER_DEFS[eqTk]?.name || eqTk) + '」上，請先卸下再分解' };
    if (meta.towerGearBag[idx].locked) return { ok: false, error: '🔒 這件裝備已鎖定，請先解除鎖定再分解' };
    const g = meta.towerGearBag.splice(idx, 1)[0];
    const gain = gearDismantleValue(g);
    meta.diamonds = (meta.diamonds || 0) + gain;
    return { ok: true, outcome: { action: 'dismantle', gearId, gain } };
  }

  if (act === 'dismantle_bulk') {
    const maxRarity = body.maxRarity === 'uncommon' ? 'uncommon' : 'rare';
    const maxRank = (GEAR_RARITIES[maxRarity] || GEAR_RARITIES.rare).rank;
    let count = 0, gain = 0;
    const kept = [];
    for (const g of meta.towerGearBag) {
      const r = GEAR_RARITIES[g.rarity] || GEAR_RARITIES.uncommon;
      const isEq = !!findGearEquippedTower(meta.towerGearEquipped, g.id);
      if (!isEq && !g.locked && r.rank <= maxRank) {
        count++;
        gain += gearDismantleValue(g);
      } else {
        kept.push(g);
      }
    }
    if (!count) return { ok: false, error: '沒有可分解的未裝備綠／藍裝' };
    meta.towerGearBag = kept;
    meta.diamonds = (meta.diamonds || 0) + gain;
    return { ok: true, outcome: { action: 'dismantle_bulk', count, gain } };
  }

  return { ok: false, error: '未知的裝備操作' };
}

function syncAuraBarracks() {
  for (const t of towers) if (t.type === 'barracks') syncBarracksSoldiers(t);
}
// 玩家升級防禦塔工學科技後，同步更新他場上已建防禦塔的科技加成
function syncPlayerTowerTech(p) {
  const tb = towerTechBonusOf(p.techTree);
  let changed = false;
  for (const t of towers) if (t.ownerId === p.id) { t.techBonus = tb; changed = true; }
  if (!changed) return;
  recomputeAuras();
  broadcast({ type: 'towers_sync', towers: towers.map(publicTower) });
}
function syncPlayerTowersGear(p) {
  let changed = false;
  for (const t of towers) if (t.ownerId === p.id) t.gears = getEquippedGearsForTower(p.towerGearBag, p.towerGearEquipped, t.type);
  recomputeAuras();
  for (const t of towers) {
    if (t.ownerId !== p.id) continue;
    t.gears = getEquippedGearsForTower(p.towerGearBag, p.towerGearEquipped, t.type);
    if (t.type === 'barracks') syncBarracksSoldiers(t);
    changed = true;
  }
  syncAuraBarracks();
  if (changed) broadcast({ type: 'towers_sync', towers: towers.map(publicTower) });
}

function guestMeta(p, msg) {
  if (p.accountKey) return send(p.ws, { type: 'meta_rejected', reason: '登入帳號請使用大廳購買' });
  p.ownedSkins = normalizeOwnedSkins(p.ownedSkins);
  p.techTree = cleanTech(p.techTree);
  p.towerGearBag = normalizeTowerGearBag(p.towerGearBag);
  p.towerGearEquipped = normalizeTowerGearEquipped(p.towerGearEquipped, p.towerGearBag);
  if (msg.action === 'color') {
    const c = validPlayerColor(msg.color);
    if (!c) return send(p.ws, { type: 'meta_rejected', reason: '無效的顏色' });
    p.playerColor = c;
    const oc = playerColorOf(p);
    for (const t of towers) if (t.ownerId === p.id) t.ownerColor = oc;
    broadcast({ type: 'towers_sync', towers: towers.map(publicTower) });
  } else if (msg.action === 'appearance') {
    p.appearance = normalizeAppearance(msg.appearance);
  } else if (msg.action === 'buy_mount' || msg.action === 'equip_mount') {
    const mt = MOUNTS[String(msg.mountId || 'sky_bird')];
    p.ownedMounts = normalizeOwnedMounts(p.ownedMounts);
    if (!mt) return send(p.ws, { type: 'meta_rejected', reason: '未知的坐騎' });
    if (msg.action === 'equip_mount' || msg.equipOnly) {
      if (!p.ownedMounts.includes(mt.id)) return send(p.ws, { type: 'meta_rejected', reason: '尚未擁有這個坐騎' });
      p.equippedMount = mt.id;
    } else {
      if (p.ownedMounts.includes(mt.id)) return send(p.ws, { type: 'meta_rejected', reason: '已經擁有這個坐騎了' });
      if ((p.diamonds || 0) < mt.cost) return send(p.ws, { type: 'meta_rejected', reason: '鑽石不足（需要 ' + mt.cost + '💎）' });
      p.diamonds -= mt.cost; p.ownedMounts.push(mt.id); p.equippedMount = mt.id;
    }
  } else if (msg.action === 'reset_tech') {
    const refund = globalTechSpentPoints(p.techTree);
    if (!Object.keys(p.techTree).length) return send(p.ws, { type: 'meta_rejected', reason: '目前尚未點任何科技' });
    p.techTree = {}; applyTech(p, p.techTree);
    if (refreshCoreMaxHp()) broadcast({ type: 'core_max_changed', ...gameInfo() });
    syncPlayerTowerTech(p);
    send(p.ws, { type: 'tech_reset', refund });
  } else if (msg.action === 'loadout') {
    if (!validLoadoutInput(msg.loadout)) return send(p.ws, { type: 'meta_rejected', reason: LOADOUT_ERR });
    const lockErr = loadoutLockError(msg.loadout, p.clearedStages);
    if (lockErr) return send(p.ws, { type: 'meta_rejected', reason: lockErr });
    p.towerLoadout = normalizeLoadout(msg.loadout, p.clearedStages);
    if ((game.crystalState === 'dormant' || game.crystalState === 'ready' || game.gameover || inHub())) {
      p.activeLoadout = [...p.towerLoadout];
    }
  } else if (msg.action === 'shop') {
    const sbody = msg.shop || msg;
    if (chestReqLocked('guest:' + p.id, sbody)) return send(p.ws, { type: 'meta_rejected', reason: '操作太快了，請稍候再試' });
    const sr = mutateShop(p, sbody);
    if (!sr.ok) return send(p.ws, { type: 'meta_rejected', reason: sr.error });
    send(p.ws, { type: 'shop_result', result: sr.outcome });
  } else if (msg.action === 'gear') {
    const gbody = msg.gear || msg;
    if (gbody.action === 'fuse') {
      const fu = fuseTowerGear(p, gbody);
      if (!fu.ok) return send(p.ws, { type: 'meta_rejected', reason: fu.error });
      send(p.ws, metaPayload(p));
      send(p.ws, { type: 'gear_fused', result: fu.outcome });
      return;
    }
    if (gbody.action === 'reforge') {
      const rf = reforgeGear(p, gbody);
      if (!rf.ok) return send(p.ws, { type: 'meta_rejected', reason: rf.error });
      syncPlayerTowersGear(p);
      send(p.ws, metaPayload(p));
      send(p.ws, { type: 'gear_reforged', result: rf.outcome });
      return;
    }
    const gr = mutateTowerGear(p, gbody);
    if (!gr.ok) return send(p.ws, { type: 'meta_rejected', reason: gr.error });
    syncPlayerTowersGear(p);
  } else if (msg.action === 'upgrade') {
    const node = TECH_NODES[String(msg.nodeId || '')];
    if (!node) return send(p.ws, { type: 'meta_rejected', reason: '未知的科技項目' });
    const lv = techLevel(p.techTree, node.id);
    const chk = checkGlobalTechUpgrade(p.techTree, node.id, playerLevelFromExp(normalizePlayerExp(p.playerExp)));
    if (!chk.ok) return send(p.ws, { type: 'meta_rejected', reason: chk.error });
    p.techTree[node.id] = lv + 1; applyTech(p, p.techTree);
    if (refreshCoreMaxHp()) broadcast({ type: 'core_max_changed', ...gameInfo() });
    syncPlayerTowerTech(p);
  } else {
    const skin = SKINS[String(msg.skinId || '')];
    if (!skin) return send(p.ws, { type: 'meta_rejected', reason: '未知的造型' });
    if (msg.action === 'buy') {
      if (p.ownedSkins.includes(skin.id)) return send(p.ws, { type: 'meta_rejected', reason: '已經擁有這個造型了' });
      if ((p.diamonds || 0) < skin.cost) return send(p.ws, { type: 'meta_rejected', reason: '鑽石不足（需要 ' + skin.cost + '💎）' });
      p.diamonds -= skin.cost; p.ownedSkins.push(skin.id); p.skin = skin.id;
    } else {
      if (!p.ownedSkins.includes(skin.id)) return send(p.ws, { type: 'meta_rejected', reason: '尚未擁有這個造型' });
      p.skin = skin.id;
    }
  }
  send(p.ws, metaPayload(p));
}

// 英雄塔 Lv5 新增的第 3 名士兵：傷害由 40% 隨等級逐步提升到 Lv9 的 100%，避免 Lv5 傷害暴增
function thirdSoldierFactor(t) { const lv = t.level || 1; return lv >= 4 ? 1 : (lv === 3 ? 0.65 : 0.4); }
function soldierSlotDmg(t, st, slotIdx) { return st.soldierDmg; }
function barracksMaxSoldiers(t) { return 1; } // 🦸 英雄塔：每座只有 1 位英雄
// 英雄塔：每座只挑「旁邊一格」陸地作為唯一駐守格，士兵固定站在那一格內不亂跑
const GUARD_ORTHO = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const GUARD_DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
function pathTileIndexMap() {
  const map = new Map(); // tile key -> 路徑上離核心的格數（越小越靠近核心）
  for (const pth of Object.values(game.islandPaths || {})) {
    if (!pth) continue;
    const n = pth.length;
    pth.forEach((pt, i) => {
      const { gx, gz } = worldToTile(pt.x, pt.z);
      const k = tkey(gx, gz);
      const d = n - 1 - i;
      if (!map.has(k) || d < map.get(k)) map.set(k, d);
    });
  }
  return map;
}
function isStandableGuardTile(gx, gz) {
  const k = tkey(gx, gz);
  if (!game.playerTiles.has(k) && !game.monsterTiles.has(k)) return false; // 海面不能站
  if (gx === 0 && gz === 0) return false; // 基地核心格
  if (isAnyMonsterCrystalTile(gx, gz, game.unlockedIslands)) return false;
  for (const tw of towers) {
    const w = worldToTile(tw.x, tw.z);
    if (w.gx === gx && w.gz === gz && !(TOWER_DEFS[tw.type] && TOWER_DEFS[tw.type].walkable)) return false;
  }
  return true;
}
function makeGuardTile(gx, gz, onPath) {
  const w = tileToWorldSafe(gx, gz);
  return { gx, gz, x: w.x, z: w.z, onPath: !!onPath };
}
function tileToWorldSafe(gx, gz) { return { x: gx * TILE_SIZE, z: gz * TILE_SIZE }; }
function chooseGuardTile(t, paths) {
  const { gx, gz } = worldToTile(t.x, t.z);
  const ortho = GUARD_ORTHO.map(([dx, dz], order) => ({ gx: gx + dx, gz: gz + dz, order })).filter((c) => isStandableGuardTile(c.gx, c.gz));
  const onPath = ortho.filter((c) => paths.has(tkey(c.gx, c.gz)));
  if (onPath.length) {
    // 多格都在路徑上：選離核心較近的，再依固定順序
    onPath.sort((a, b) => (paths.get(tkey(a.gx, a.gz)) - paths.get(tkey(b.gx, b.gz))) || (a.order - b.order));
    return makeGuardTile(onPath[0].gx, onPath[0].gz, true);
  }
  if (ortho.length) return makeGuardTile(ortho[0].gx, ortho[0].gz, false);
  // 極端備援：四週都被佔滿，退回斜角相鄰陸地，再不行站在塔邊緣
  const diag = GUARD_DIAG.map(([dx, dz], order) => ({ gx: gx + dx, gz: gz + dz, order })).filter((c) => isStandableGuardTile(c.gx, c.gz));
  const diagPath = diag.filter((c) => paths.has(tkey(c.gx, c.gz)));
  if (diagPath.length) return makeGuardTile(diagPath[0].gx, diagPath[0].gz, true);
  if (diag.length) return makeGuardTile(diag[0].gx, diag[0].gz, false);
  return makeGuardTile(gx, gz, false);
}
function guardTileAdjacent(t, g) {
  const { gx, gz } = worldToTile(t.x, t.z);
  const dx = Math.abs(g.gx - gx), dz = Math.abs(g.gz - gz);
  return dx <= 1 && dz <= 1;
}
// 檢查/更新駐守格：原格仍有效且在路徑上就保留；原格不在路徑上但旁邊出現路徑格就切過去；原格失效才重選
function refreshBarracksGuard(t, paths) {
  paths = paths || pathTileIndexMap();
  const g = t.guardTile;
  let next = null;
  if (g && guardTileAdjacent(t, g)) {
    const { gx: tgx, gz: tgz } = worldToTile(t.x, t.z);
    const isSelf = g.gx === tgx && g.gz === tgz;
    const isDiag = Math.abs(g.gx - tgx) === 1 && Math.abs(g.gz - tgz) === 1;
    const stillThere = isSelf ? true : isStandableGuardTile(g.gx, g.gz);
    if (stillThere) {
      const nowOnPath = !isSelf && paths.has(tkey(g.gx, g.gz));
      if (nowOnPath && !isDiag) { g.onPath = true; return; }
      const cand = chooseGuardTile(t, paths);
      if (isSelf || isDiag) {
        // 備援格：只要出現正常正交可站格就換回
        const candSelf = cand.gx === tgx && cand.gz === tgz;
        if (!candSelf) next = cand; else { g.onPath = false; return; }
      } else if (cand.onPath) next = cand;
      else { g.onPath = false; return; }
    }
  }
  if (!next) next = chooseGuardTile(t, paths);
  const changed = !g || g.gx !== next.gx || g.gz !== next.gz;
  t.guardTile = next;
  if (t.type === 'barracks' && !t.rallyCustom && next) t.rallyPos = { x: next.x, z: next.z };
  if (changed) positionBarracksSoldiers(t);
}
function refreshAllBarracksGuards() {
  const list = towers.filter((t) => t.type === 'barracks');
  if (!list.length) return;
  const paths = pathTileIndexMap();
  for (const t of list) refreshBarracksGuard(t, paths);
}
// 士兵在駐守格內的固定小陣型（相對格中心，單位：世界座標；一格寬 2）
function soldierFormationOffset(t, slotIdx, count) {
  const g = t.guardTile;
  let ax = g ? g.x - t.x : 1, az = g ? g.z - t.z : 0;
  const len = Math.hypot(ax, az) || 1; ax /= len; az /= len;
  const px = -az, pz = ax; // 垂直於「塔 -> 駐守格」方向
  let side = 0, fwd = 0;
  if (count >= 3) {
    if (slotIdx === 0) { side = -0.62; fwd = 0.12; }
    else if (slotIdx === 1) { side = 0.62; fwd = 0.12; }
    else { side = 0; fwd = -0.42; }
  } else {
    side = slotIdx === 0 ? -0.58 : 0.58;
  }
  return { x: px * side + ax * fwd, z: pz * side + az * fwd };
}
function soldierHome(t, slotIdx) {
  if (!t.guardTile) refreshBarracksGuard(t);
  const g = t.guardTile;
  const off = soldierFormationOffset(t, slotIdx, barracksMaxSoldiers(t));
  return { x: g.x + off.x, z: g.z + off.z };
}
function guardIdleYaw(t) {
  const g = t.guardTile;
  if (!g) return 0;
  for (const pth of Object.values(game.islandPaths || {})) {
    if (!pth) continue;
    const idx = pth.findIndex((pt) => { const w = worldToTile(pt.x, pt.z); return w.gx === g.gx && w.gz === g.gz; });
    if (idx > 0) { const prev = pth[idx - 1]; return Math.atan2(prev.x - g.x, prev.z - g.z); }
  }
  return Math.atan2(g.x - t.x, g.z - t.z);
}
function positionBarracksSoldiers(t) {
  // 🦸 英雄可自由移動：只更新集結點（home），不把英雄強制拉回
  const r = ensureHeroRally(t);
  for (const s of soldiers) {
    if (s.towerId !== t.id) continue;
    s.homeX = r.x; s.homeZ = r.z;
  }
}
function spawnOneSoldier(t, slotIdx) {
  const st = towerStatsOf(t);
  const r = ensureHeroRally(t);
  const maxHp = st.soldierHp;
  const s = {
    id: nextSoldierId++, towerId: t.id, ownerId: t.ownerId, slotIdx: 0,
    homeX: r.x, homeZ: r.z, x: r.x, y: FLOOR_Y, z: r.z, yaw: guardIdleYaw(t),
    hp: maxHp, maxHp, dmg: st.soldierDmg, atkCd: 0.2, engagedMobId: null,
    kind: 'barracks',
    branch: t.branch || null,
    level: t.level || 1,
    skillCd: 2.0,
  };
  soldiers.push(s);
  return s;
}
function syncBarracksSoldiers(t) {
  const st = towerStatsOf(t);
  const newMaxHp = st.soldierHp;
  const newDmg = st.soldierDmg;
  const mine = soldiers.filter((s) => s.towerId === t.id);
  for (const s of mine) {
    const ratio = s.maxHp > 0 ? s.hp / s.maxHp : 1;
    s.maxHp = newMaxHp;
    s.hp = Math.min(newMaxHp, Math.max(1, Math.round(newMaxHp * ratio)));
    s.dmg = soldierSlotDmg(t, st, s.slotIdx || 0);
    s.kind = 'barracks';
    s.branch = t.branch || null;
    s.level = t.level || 1;
  }
  const mineNow = soldiers.filter((s) => s.towerId === t.id && s.kind === 'barracks');
  // 舊場上若殘留多名士兵，只保留 1 位英雄
  if (mineNow.length > 1) {
    const keep = mineNow[0];
    soldiers = soldiers.filter((s) => !(s.towerId === t.id && s.kind === 'barracks' && s !== keep));
  }
  if (!mineNow.length) spawnOneSoldier(t, 0);
  positionBarracksSoldiers(t);
}

function removeTower(p, msg) {
  const reject = (reason) => send(p.ws, { type: 'tower_remove_rejected', reason });
  if (game.gameover) return reject('遊戲已結束');
  const idx = towers.findIndex((tw) => tw.id === msg.towerId);
  if (idx < 0) return reject('找不到這座砲台（可能已經被拆了）');
  const t = towers[idx];
  const denied = towerRemoveDeniedReason(p, t);
  if (denied) return reject(denied);
  const otherOwner = t.ownerId !== p.id;
  const byHost = otherOwner && isHostPlayer(p);
  const ownerWasOffline = otherOwner && !players.has(t.ownerId);
  const isFree = !!(TOWER_DEFS[t.type] && TOWER_DEFS[t.type].free);
  const countOfType = towers.filter((tw) => tw.type === t.type && tw.ownerId === t.ownerId).length;
  const buildBase = isFree ? 0 : (t.paidCost || getTowerCost(t.type, Array.from({ length: Math.max(0, countOfType - 1) }, () => ({ type: t.type }))));
  const base = buildBase + (t.upgradeGoldSpent || 0);
  const ptRef = t.personalTech && t.personalTech.refundBonus ? t.personalTech.refundBonus : 0;
  const baseRate = computeTechBonuses(p.techTree).refundRate || 0.7;
  const effRate = Math.min(0.95, baseRate + ptRef);
  const refund = isFree ? 0 : Math.round(Math.max(0, Number(base) || 0) * effRate);
  snapshotTowerDamage(t); towerDamageLog.get(t.id).removed = true;
  towers.splice(idx, 1); towerById.delete(t.id);
  recomputeAuras();
  if (t.type === 'barracks' || t.type === 'summoner') soldiers = soldiers.filter((s) => s.towerId !== t.id);
  // 拆塔退費與退還的強化鎚歸還給建造該塔的玩家（建塔者已離線時才退給拆除者）
  const twOwner = players.get(t.ownerId);
  const recv = twOwner || p;
  recv.gold += refund;
  // 升級用掉的強化鎚退還一半（向下取整）
  const refundHammers = Math.floor((t.hammersUsed || 0) / 2);
  for (let k = 0; k < refundHammers; k++) recv.inventory.push(makeLootItem('hammer', 1));
  if (refundHammers || recv !== p) send(recv.ws, invPayload(recv));
  recomputePath();
  let notice = '';
  if (otherOwner) {
    const tn = (TOWER_DEFS[t.type] && TOWER_DEFS[t.type].name) || '防禦塔';
    if (byHost) notice = '房主拆除了 ' + (t.ownerName || '隊友') + ' 的 ' + tn + '（釋放塔位）';
    else if (ownerWasOffline) notice = (p.name || '隊友') + ' 拆除了離線隊友 ' + (t.ownerName || '') + ' 的 ' + tn + '（釋放塔位）';
  }
  broadcast({ type: 'tower_removed', towerId: t.id, tower: publicTower(t), by: p.id, name: p.name, refund, refundHammers, notice, towers: towers.map(publicTower), path: game.currentPath, ...coopInfo() });
}

// ---------- towers ----------
function placeTower(p, msg) {
  const x = msg.x, z = msg.z, type = msg.towerType;
  const def = TOWER_DEFS[type];
  const reject = (reason) => send(p.ws, { type: 'tower_rejected', reason, gold: p.gold });
  if (game.phase !== 'combat') return reject('主城安全島不能建造防禦塔，請先點中央核心選擇關卡出征');
  if (type === 'player_tower') return reject('玩家塔已取消，請改用大廳配裝攜帶的 3 座防禦塔');
  if (!def) return reject('未知的砲台');
  if (game.gameover) return reject('遊戲已結束');
  // 全隊共用防禦塔上限：任何玩家、任何塔種，滿額一律拒絕（拆塔後立即釋放名額）
  const teamCap = effectiveMaxTowers();
  // 個人防禦塔上限（開局 5 座，三選一上限卡只加自己的個人上限）：單人也一律檢查，且優先於全隊上限提示
  {
    const pCap = personalTowerCap(p);
    if (towers.filter((tw) => tw.ownerId === p.id).length >= pCap) return reject('已達你的個人防禦塔上限 ' + pCap + ' 座' + (activePlayerCount() >= 2 ? '（全隊上限 ' + teamCap + ' 座）' : '') + '，可向流浪商人購買「哨塔擴編」，或先按 [6] 拆塔');
  }
  if (towers.length >= teamCap) return reject('防禦塔已達全隊上限 ' + teamCap + ' 座，請先按 [6] 拆塔騰出空位');
  const locked = towerLockedReason(p, type);
  if (locked) return reject(locked);
  const allowed = normalizeLoadout(p.activeLoadout, p.clearedStages);
  if (!allowed.includes(type)) {
    return reject('本次未攜帶「' + def.name + '」，請先在大廳配裝');
  }
  const rawCost = getTowerCost(type, towers.filter((tw) => tw.ownerId === p.id)); // 漲價只看自己蓋的同種塔
  const ptBuild = personalTechSnapshotOf(p, type);
  const disc = Math.min(0.42, (runBuffsOf(p).buildDiscount || 0) + ((ptBuild && ptBuild.buildCostDisc) || 0));
  const useFreeTower = (p.freeTowerCharges || 0) > 0; // 🛒 商人「免費塔券」
  const cost = useFreeTower ? 0 : Math.max(10, Math.round(rawCost * (1 - disc)));
  if (p.gold < cost) return reject('金幣不足（需要 ' + cost + 'G）');
  const others = towers;
  if (!Number.isInteger(x) || !Number.isInteger(z)) return reject('這裡不能建造');
  const { gx: tgx, gz: tgz } = worldToTile(x, z);
  const tKey = tkey(tgx, tgz);
  if (game.canyonWalls.has(tKey)) return reject('這裡是天然峽谷岩壁，無法建造防禦塔');
  if (game.pillarTiles.has(tKey)) return reject('柱子阻擋，無法在此建造防禦塔');
  if (game.mazeStones && game.mazeStones.has(tKey)) return reject(STONE_TOWER_MSG);
  // 自動補地板：目標格沒有地板但緊鄰玩家島（海面空位）時，先免費補上這格地板再蓋塔
  const autoFloor = !game.playerTiles.has(tKey);
  if (autoFloor && game.stage === 'ruins') return reject('雙路古代遺跡只能在路線旁的平台上建造防禦塔');
  if (autoFloor) {
    if (game.highlandTiles.has(tKey)) return reject('這裡是高地岩盤，無法建造防禦塔');
    if (!canPlaceTile(tgx, tgz, game.playerTiles, game.monsterTiles)) return reject('請蓋在地板上或地圖範圍內的空位');
    // 20261224g：不再要求連通主島；自動補地板只需緊鄰任一既有玩家地板（含孤立地板），避免在完全不相鄰的空海面直接蓋塔
    if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dz]) => game.playerTiles.has(tkey(tgx + dx, tgz + dz)))) return reject('請蓋在地板上，或緊鄰現有地板的空位');
    if ((game.floorQuota || 0) < 1) return reject('地板建材不足！請先補充建材或蓋在現有地板上');
  } else {
    if (!canBuildTower(x, z, game.playerTiles, others)) return reject('這裡不能建造');
    // 20261224g：防禦塔可蓋在任何合法地板上（含不連通主島的孤立地板），不再檢查是否連通主島
  }
  const planTiles = autoFloor ? new Set(game.playerTiles).add(tKey) : game.playerTiles;
  const curOcc = new Set();
  for (const tw of others) { const { gx, gz } = worldToTile(tw.x, tw.z); curOcc.add(tkey(gx, gz)); }
  if (curOcc.has(tKey)) return reject('這塊地板已經有砲台或陷阱了');
  if (tKey === '0,0' || isAnyMonsterCrystalTile(tgx, tgz, game.unlockedIslands)) return reject('這裡不能建造');
  const wasAllConnected = allIslandsConnected();
  {
    const curPaths = computeIslandPaths(game.playerTiles, blockingTowerTileSet());
    // 20261229k 修正：原本只算其他防禦塔，漏掉路障石頭與遺跡閘門，導致「石頭堵住原路、塔再堵住唯一繞路」時檢查誤判還有路，怪物路線被完全封死
    const nextBlock = blockingTowerTileSet();
    if (!def.walkable) nextBlock.add(tKey);
    const nextPaths = computeIslandPaths(planTiles, nextBlock);
    for (const isl of activeIslands()) {
      const had = !!curPaths[isl.id] || (game.crystalState === 'active' && !game.awaitingIslandLink);
      if (had && (!def.walkable || autoFloor) && !nextPaths[isl.id]) {
        return reject('不能完全封死怪物路線，至少要留一條路');
      }
    }
  }
  if (autoFloor) {
    game.floorQuota = Math.max(0, (game.floorQuota || 0) - 1);
    game.playerTiles.add(tKey);
    broadcast({ type: 'tile_placed', gx: tgx, gz: tgz, by: p.id, gold: p.gold, auto: true, floorDelta: -1, floorQuota: game.floorQuota, floorQuotaMax: FLOOR_MAX_QUOTA, playerTiles: [...game.playerTiles] });
  }
  p.gold -= cost;
  if (useFreeTower) { p.freeTowerCharges = Math.max(0, (p.freeTowerCharges || 0) - 1); send(p.ws, { type: 'merchant_free_tower_used', left: p.freeTowerCharges }); }
  const gears = []; // 舊版防禦塔裝備已全面停用
  const onHighland = game.highlandTiles.has(tKey);
  ensurePlayerBranchData(p);
  const brChoices = getTowerInGameBranchChoices(type, p.towerMeta && p.towerMeta[type] ? p.towerMeta[type].techNodes : null);
  const eqPlantCore = getEquippedPlantCoreOf(p);
  const alreadyHasAce = towers.some((tw) => tw.ownerId === p.id && tw.aceCore);
  const assignAce = !!(eqPlantCore && eqPlantCore.towerType === type && !alreadyHasAce);
  const cosmeticKey = getTowerCosmeticOf(p, type);
  const t = { id: nextTowerId++, type, x, y: onHighland ? FLOOR_Y + HIGHLAND_BONUS_Y : FLOOR_Y, z, onHighland, ownerId: p.id, ownerName: p.name, ownerColor: playerColorOf(p), ownerRef: p, yaw: 0, cd: 0.25, spawnCd: 0, level: 1, branch: null, branchChoices: brChoices, targetPriority: 'first', gears, hammersUsed: 0, paidCost: cost, techBonus: towerTechBonusOf(p.techTree), masteryLv: playerTowerMasteryLevel(p, type), metaLv: playerTowerMetaLevel(p, type), personalTech: personalTechSnapshotOf(p, type), aceCore: null, cosmetic: cosmeticKey };
  lbNoteTowerPlaced(p, type);
  if (assignAce && !p._aceMatchCounted && Array.isArray(p.plantCores)) {
    const pcRef = p.plantCores.find((c) => c.id === eqPlantCore.id);
    if (pcRef && pcRef.records) pcRef.records.matchesUsed = (pcRef.records.matchesUsed || 0) + 1;
    p._aceMatchCounted = true;
    scheduleSave(p, 500);
  }
  incTowerBranchStat(p, type, 'builds', 1);
  ensurePlayerProgression(p);
  p.careerStats.towersBuilt += 1;
  p.matchTowersBuilt = (p.matchTowersBuilt || 0) + 1; // 🧱 T-213 本局建塔數（防掛機結算判定）
  grantMasteryExp(p, 'tower', type, 12);
  grantTowerMetaExp(p, type, TOWER_META_EXP_GAIN.build, 'build');
  checkAndAwardAchievements(p);
  towers.push(t); towerById.set(t.id, t);
  recomputeAuras();
  if (type === 'barracks') syncBarracksSoldiers(t);
  if (type === 'miner') { t.mineCd = 2.0; t.mineCycles = 0; refreshMinerOreTarget(t); }
  if (type === 'summoner') { t.spawnCd = 1.2; }
  if (type === 'aura') syncAuraBarracks();
  broadcast({ type: 'tower_placed', tower: publicTower(t), by: p.id, gold: p.gold, towers: towers.map(publicTower) });
  recomputePath();
  broadcast({ type: 'path_updated', path: game.currentPath, paths: game.islandPaths, previewPaths: computePreviewPaths(), islands: publicIslands(), allIslandsConnected: allIslandsConnected(), awaitingIslandLink: game.awaitingIslandLink, towers: towers.map(publicTower) });
  markCrystalReadyIfConnected(wasAllConnected);
}
function markCrystalReadyIfConnected(wasAllConnected = false) {
  if (game.currentPath && game.crystalState === 'dormant') {
    game.crystalState = 'ready';
    broadcast({ type: 'crystal_ready', ...gameInfo() });
  }
  if (game.awaitingIslandLink && !wasAllConnected && allIslandsConnected()) {
    broadcast({ type: 'island_link_ready', ...gameInfo() });
  }
}
// 防禦塔命中結算：套用裝備的處決增傷、暴擊、擊殺額外金幣、凍結、連鎖閃電，以及裝備共鳴與新塔特性
const isSlowedOrFrozen = (m) => !!m && ((m.slowLeft || 0) > 0 || (m.freezeLeft || 0) > 0);
const isEliteOrBoss = (m) => !!m && (!!m.boss || m.kind === 'golem');
// 🎯 鎖定目標分類：空軍＝飛行怪／懸浮天空系怪；Boss 優先＝Boss／菁英／黃金逃跑史萊姆
const isAirMob = (m) => !!m && (!!m.flying || isSkyMob(m.kind));
const isBossPriorityMob = (m) => !!m && (!!m.boss || !!m.isGoldenRunner || m.kind === 'golden_slime' || isEliteOrBoss(m) || !!(NEW_MOB_TYPES[m.kind] && NEW_MOB_TYPES[m.kind].elite) || ['ice_titan', 'obsidian_knight'].includes(m.kind));
function towerOwnerOf(t) {
  const owner = players.get(t.ownerId) || t.ownerRef;
  if (owner) t.ownerRef = owner;
  return owner;
}
function grantTowerGold(t, m, amount) {
  if (!(amount > 0)) return;
  const owner = towerOwnerOf(t);
  if (owner && players.get(owner.id) === owner) { const bp = techOf(owner).bountyPct || 0; owner.gold += bp > 0 ? Math.round(amount * (1 + bp)) : amount; }
  emitGearFx({ kind: 'gold', amount, x: r2(m.x), y: r2(m.y + 1.8), z: r2(m.z) });
}
function towerKillGold(t, st, m) {
  // T-122：取消怪物死亡掉金（包含防禦塔擊殺賞金詞條）
  return;
}
// 連鎖閃電：從 target 彈跳至附近敵人（opts.jumps 指定彈跳數）
function chainLightning(t, st, target, baseDmg, by, jumps, ratio) {
  const near = [];
  for (const m of mobs) {
    if (m === target || m._dead) continue;
    const d = Math.hypot(m.x - target.x, m.z - target.z);
    if (d <= 5.5) near.push({ m, d });
  }
  near.sort((a, b) => a.d - b.d);
  let from = target;
  const chainDmg = Math.max(1, Math.round(baseDmg * (ratio || 0.55)));
  const lim = Math.min(jumps, near.length);
  for (let i = 0; i < lim; i++) {
    const m = near[i].m;
    emitGearFx({ kind: 'chain', from: { x: r2(from.x), y: r2(from.y + 1.0), z: r2(from.z) }, to: { x: r2(m.x), y: r2(m.y + 1.0), z: r2(m.z) } });
    damageMob(by, m, chainDmg, false, 0, 'chain');
    towerKillGold(t, st, m);
    from = m;
  }
}
const hasSyn = (st, k) => !!(st && Array.isArray(st.synergies) && st.synergies.includes(k));
function applyTowerHit(t, st, target, baseDmg, by, isSecondary = false) {
  if (!target || target._dead) return;
  let dmg = baseDmg;
  // 💫 光環暴擊共鳴（aura_crit_share / 光環三件套 varA）：友軍暫時傷害加成
  if (t && (t.auraEchoLeft || 0) > 0) dmg *= (t.auraEchoMult || 1.10);
  // 🎯 目標優先戰術行為（非純數值加成）
  const prio = normalizeTargetPriority(t && t.targetPriority);
  const nowPrio = Date.now();
  if (!isSecondary) {
    if (prio === 'first' && game.poly && game.poly.total > 0 && (target.progress || 0) / game.poly.total > 0.5 && !((target.prioSlowCd || 0) > nowPrio)) {
      target.slowLeft = Math.max(target.slowLeft || 0, 0.9);
      target.prioSlowCd = nowPrio + 3000;
     } else if (prio === 'strong' && (target.boss || target.kind === 'golem' || target.kind === 'ice_titan' || target.kind === 'obsidian_knight' || (target.maxHp > 0 && target.hp / target.maxHp > 0.6))) {
      target.armorBreakLeft = Math.max(target.armorBreakLeft || 0, 3.0);
    } else if (prio === 'air' && isAirMob(target)) {
      target.slowLeft = Math.max(target.slowLeft || 0, 1.2);
      if (!((t.airBounceCd || 0) > nowPrio)) {
        const air2 = mobs.find((m) => m !== target && !m._dead && m.flying && !(m.charmedLeft > 0) && Math.hypot(m.x - target.x, m.z - target.z) <= 3.5);
        if (air2) {
          t.airBounceCd = nowPrio + 1500;
          emitGearFx({ kind: 'split', from: { x: r2(target.x), y: r2(target.y + 0.8), z: r2(target.z) }, to: { x: r2(air2.x), y: r2(air2.y + 0.8), z: r2(air2.z) } });
          applyTowerHit(t, st, air2, Math.max(1, Math.round(baseDmg * 0.40)), by, true);
        }
      }
    }
  }
  // 🔦 照明彈易傷 / 🧪 腐蝕易傷 / ❄️ 冰矛斬殺 / 🔥 焦油易傷 / 💜 咒印易傷
  if ((target.flareLeft || 0) > 0) {
    dmg *= (target.flareMult || 1.12);
    if (target.flareEmp) { dmg *= 1.15; target.slowLeft = Math.max(target.slowLeft || 0, 1.2); }
  }
  if ((target.corrodeLeft || 0) > 0) dmg *= (target.corrodeMult || 1.14);
  if ((target.charmVulnLeft || 0) > 0) dmg *= (target.charmVulnMult || 1.15);
  if (t && t.type === 'ice' && hasTr(st, 'ice_execute') && isSlowedOrFrozen(target)) {
    const thr = hasSyn(st, 'pair_ice_reaper') && (target.freezeLeft || 0) > 0 ? 0.55 : 0.40;
    if (target.maxHp > 0 && target.hp / target.maxHp <= thr) dmg *= 1.45;
  }
  if (t && t.type === 'flamethrower' && (target.oilLeft || 0) > 0 && hasSyn(st, 'pair_flame_quagmire')) dmg *= 1.18;
  if (st.execBonus > 0 && (target.boss || (target.maxHp > 0 && target.hp / target.maxHp <= 0.35))) {
    dmg *= (1 + st.execBonus);
  }
  if (st.bossBonus > 0 && target.boss) dmg *= (1 + st.bossBonus);
  if (t && t.aceCore && t.aceCore.towerType === t.type) {
    if (t.type === 'tesla') {
      target.aceShockVulnLeft = Math.max(target.aceShockVulnLeft || 0, 3.0);
    }
    if (!isSecondary) {
      if (t.type === 'mg') {
        t.aceHeat = Math.min(10, (t.aceHeat || 0) + 1.25);
        t._aceHeatAt = Date.now();
        if (t.aceHeat >= 10) { dmg *= 1.25; }
      } else if (t.type === 'sniper') {
        if (target.maxHp > 0 && target.hp / target.maxHp < 0.30) dmg *= 1.45;
        if (dmg > target.hp) {
          const overkill = Math.round(dmg - target.hp);
          if (overkill > 0) {
            const near = nearestOther(target, 5.5);
            if (near) {
              emitGearFx({ kind: 'split', from: { x: r2(target.x), y: r2(target.y + 0.9), z: r2(target.z) }, to: { x: r2(near.x), y: r2(near.y + 0.9), z: r2(near.z) } });
              damageMob(by, near, overkill, true, 0, 'sniper');
            }
          }
        }
      } else if (t.type === 'ice' && isSlowedOrFrozen(target)) {
        target.aceFrostStacks = (target.aceFrostStacks || 0) + 1;
        if (target.aceFrostStacks >= 3) {
          target.aceFrostStacks = 0;
          const shatterDmg = Math.max(1, Math.round(st.damage * 1.6));
          emitGearFx({ kind: 'shock', x: r2(target.x), y: r2(target.y + 0.9), z: r2(target.z) });
          for (const sm of [...mobs]) {
            if (sm._dead || sm.charmedLeft > 0) continue;
            if (Math.hypot(sm.x - target.x, sm.z - target.z) <= 2.5) {
              damageMob(by, sm, shatterDmg, false, 0, 'ice');
            }
          }
        }
      } else if (t.type === 'flamethrower') {
        if (!Array.isArray(game.aceScorchZones)) game.aceScorchZones = [];
        if (game.aceScorchZones.length < 12) {
          game.aceScorchZones.push({ x: target.x, z: target.z, dmg: Math.max(2, Math.round(st.damage * 0.55)), left: 3.0, acc: 0, by });
        }
      }
    }
  }
  // 🌳 專屬科技樹：對 Boss／菁英／空軍／緩速目標增傷
  const pt = st.personalTech;
  if (pt) {
    if (pt.boss && target.boss) dmg *= (1 + pt.boss);
    if (pt.elite && isEliteOrBoss(target)) dmg *= (1 + pt.elite);
    if (pt.air && isAirMob(target)) dmg *= (1 + pt.air);
    if (pt.slowVuln && isSlowedOrFrozen(target)) dmg *= (1 + pt.slowVuln);
  }
  const auraDmgBuff = t ? auraBuffs.get(t.id) : null;
  if (auraDmgBuff && auraDmgBuff.dmgPct > 0) dmg *= (1 + auraDmgBuff.dmgPct);
  let isCrit = false;
  // ❄️ 碎冰處決 / 🔋 蓄能必暴 / 🌊 光環脈衝共鳴必暴
  const shatter = !!st.shatterCrit && isSlowedOrFrozen(target);
  const forceCrit = !isSecondary && ((t && t._nextCrit) || (t && t._sniperCharged));
  if (forceCrit && t) { t._nextCrit = false; }
  if (t && t.type === 'mg' && !target.boss && (target.mgEchoLeft || 0) > 0) dmg *= 1.20;
  if (t && t.type === 'tesla' && (target.teslaVulnLeft || 0) > 0) dmg *= 1.12;
  if (t && t.type === 'sky_cannon' && st.branch === 'b' && (target.flying || target.boss) && (target.armorBreakLeft || 0) > 0 && brPtOf(st)?.skyArmorFollowup) dmg *= 1.15;
  if (target.flying && (target.airMarkLeft || 0) > 0) dmg *= 1.08;
  if (t && t.type === 'charm' && (target.fearVulnLeft || 0) > 0) dmg *= 1.12;
  if ((target.shield || 0) > 0) {
    const bpSh = brPtOf(st);
    if (t && t.type === 'tesla' && st.branch === 'd' && bpSh?.teslaEmpShieldPct) dmg *= (1 + bpSh.teslaEmpShieldPct);
    if (t && t.type === 'flamethrower' && st.branch === 'c' && bpSh?.flameShieldBonus) dmg *= (1 + bpSh.flameShieldBonus);
  }
  const wpCrit = (target.weakpointLeft || 0) > 0 ? (target.weakpointCritBonus || 0.18) : 0;
  const effCritChance = Math.min(0.98, (st.critChance || 0) + ((target.armorBreakLeft || 0) > 0 ? 0.12 : 0) + wpCrit);
  if (forceCrit || shatter || (effCritChance > 0 && Math.random() < effCritChance)) {
    isCrit = true;
    dmg *= st.critMult + (shatter ? 0.35 : 0);
  }
  // 💫 光環暴擊共鳴核（aura_crit_share / 三件套 varA 暴擊共振 / hybrid 全域超頻陣）
  if (isCrit && !isSecondary && t && auraBuffs.get(t.id)) {
    const au = towerById.get(auraBuffs.get(t.id).mainId);
    const aust = au ? towerStatsOf(au) : null;
    if (au && aust && hasTr(aust, 'aura_crit_share')) {
      const ar = (au.auraStats && au.auraStats.radius) || aust.range || 7;
      const isVarA = aust.exclusiveSetKey === 'varA';
      const isHyb = aust.exclusiveSetKey === 'hybrid';
      for (const ally of towers) {
        if (ally.type !== 'aura' && Math.hypot(ally.x - au.x, ally.z - au.z) <= ar) {
          ally.auraEchoLeft = Math.max(ally.auraEchoLeft || 0, isVarA ? 3.0 : 2.5);
          ally.auraEchoMult = Math.max(ally.auraEchoMult || 1.10, isVarA ? 1.18 : 1.10);
          if (isVarA && ally.cd > 0) ally.cd *= 0.85;
          if (isHyb) ally.auraHasteLeft = Math.max(ally.auraHasteLeft || 0, 2.5);
        }
      }
    }
  }
  const hadShield = (target.shield || 0) > 0;
  const finalDmg = Math.max(1, Math.round(dmg));
  const dealt = damageMob(by, target, finalDmg, isCrit, 0, isSecondary ? 'split' : null);
  if (isCrit && !isSecondary && (target.weakpointLeft || 0) > 0 && target.weakpointSplash) {
    const nowWp = Date.now();
    if (!((target._wpSplashUntil || 0) > nowWp)) {
      target._wpSplashUntil = nowWp + 2000;
      const spDmg = Math.max(1, Math.round(finalDmg * 0.35));
      for (const o of [...mobs]) {
        if (o === target || o._dead || o.charmedLeft > 0) continue;
        if (Math.hypot(o.x - target.x, o.z - target.z) <= 1.8) damageMob(by, o, spDmg, false, 0, 'ice');
      }
    }
  }
  if (hadShield && (target.shield || 0) <= 0 && !target._dead && t && t.type === 'flamethrower' && st.branch === 'c' && brPtOf(st)?.flameShieldBreakBurst) {
    const nowSb = Date.now();
    if (!((target._shieldBreakUntil || 0) > nowSb)) {
      target._shieldBreakUntil = nowSb + 4000;
      damageMob(by, target, Math.max(1, Math.round(st.damage * 0.50)), false, 0, 'burn');
    }
  }
  if (t && dealt > 0) {
    const ow = players.get(t.ownerId);
    if (ow) {
      incTowerBranchStat(ow, t.type, 'hits', 1);
      incTowerBranchStat(ow, t.type, 'damage', Math.round(dealt));
      if (isCrit) incTowerBranchStat(ow, t.type, 'crits', 1);
    }
    if (!target._dead && (target.reconLeft || 0) > 0) {
      target.reconHits = (target.reconHits || 0) + 1;
      if (target.reconHits >= 7) {
        target.reconHits = 0;
        const rDmg = Math.max(25, Math.round((target.reconDmg || st.damage) * 1.8));
        emitGearFx({ kind: 'orbital', branch: 'd', splash: 2.2, sub: true, from: { x: r2(target.x), y: r2(FLOOR_Y + 14), z: r2(target.z) }, to: { x: r2(target.x), y: r2(target.y + 0.5), z: r2(target.z) } });
        damageMob(target.reconBy || by, target, rDmg, true, 0, 'orbital');
        if (target.reconSplash) {
          for (const om of [...mobs]) {
            if (om === target || om._dead || om.charmedLeft > 0) continue;
            if (Math.hypot(om.x - target.x, om.z - target.z) <= 2.2) damageMob(target.reconBy || by, om, Math.max(1, Math.round(rDmg * 0.40)), false, 0, 'orbital');
          }
        }
      }
    }
    if (isCrit && !isSecondary && !target._dead) {
      const ab = auraBuffs.get(t.id);
      if (ab && Array.isArray(ab.auraIds)) {
        const nowMs = Date.now();
        for (const aid of ab.auraIds) {
          const au = towerById.get(aid);
          if (!au || au.branch !== 'd' || (au._syncCdUntil || 0) > nowMs) continue;
          const peers = towers
            .filter((tw) => tw.id !== t.id && tw.type !== 'aura' && tw.type !== 'miner' && tw.type !== 'barracks' && tw.type !== 'summoner' && Math.hypot(tw.x - au.x, tw.z - au.z) <= 8.5)
            .sort((a, b) => Math.hypot(a.x - au.x, a.z - au.z) - Math.hypot(b.x - au.x, b.z - au.z));
          const partner = peers[0];
          if (partner) {
            au._syncCdUntil = nowMs + 600;
            const pst = towerStatsOf(partner);
            const bpAuD = au.personalTech && au.personalTech.br ? au.personalTech.br.d : null;
            const syncMult = 0.85 + ((bpAuD && bpAuD.auraSyncDmgPct) || 0);
            emitTowerShot({ towerId: partner.id, towerType: partner.type, branch: partner.branch || null, from: { x: r2(partner.x), y: r2(partner.y + 2.0), z: r2(partner.z) }, to: { x: r2(target.x), y: r2(target.y + 0.7), z: r2(target.z) }, targetId: target.id });
            damageMob('tower:' + partner.id, target, Math.max(1, Math.round(pst.damage * syncMult)), false, 0, 'sync');
            if (bpAuD && bpAuD.auraSyncEcho && !((au._syncEchoCd || 0) > nowMs)) {
              au._syncEchoCd = nowMs + 2500;
              const second = peers[1];
              if (second && !target._dead) {
                const pst2 = towerStatsOf(second);
                damageMob('tower:' + second.id, target, Math.max(1, Math.round(pst2.damage * 0.45)), false, 0, 'sync');
              }
            }
            break;
          }
        }
      }
    }
  }
  towerKillGold(t, st, target);
  // 🌪️ 機槍塔終極專精【彈幕風暴】：每第 5 發追加一輪 60% 傷害彈幕
  if (!isSecondary && t && t.type === 'mg' && st.personalTech && st.personalTech.mgStorm) {
    t.ptStormCount = (t.ptStormCount || 0) + 1;
    if (t.ptStormCount % 5 === 0 && !target._dead) {
      emitGearFx({ kind: 'split', from: { x: r2(t.x), y: r2(t.y + 2.0), z: r2(t.z) }, to: { x: r2(target.x), y: r2(target.y + 0.8), z: r2(target.z) } });
      applyTowerHit(t, st, target, Math.max(1, Math.round(baseDmg * 0.6)), by, true);
    }
  }

  // 🔥 重裝超頻：暴擊時對周圍小範圍造成爆震濺射
  if (isCrit && st.critShock && !isSecondary) {
    const shockDmg = Math.max(1, Math.round(finalDmg * 0.35));
    let any = false;
    for (const m of [...mobs]) {
      if (m === target || m._dead) continue;
      if (Math.hypot(m.x - target.x, m.z - target.z) <= 2.2) {
        any = true;
        damageMob(by, m, shockDmg, false, 0, 'shock');
        towerKillGold(t, st, m);
      }
    }
    if (any || true) emitGearFx({ kind: 'shock', x: r2(target.x), y: r2(target.y + 0.6), z: r2(target.z) });
  }

  // 🛡️ 鋼鐵軍團（英雄塔）：士兵攻擊順劈周圍敵人並附加減速
  if (st.legionCleave && !isSecondary) {
    const clDmg = Math.max(1, Math.round(finalDmg * 0.5));
    for (const m of [...mobs]) {
      if (m === target || m._dead) continue;
      if (Math.hypot(m.x - target.x, m.z - target.z) <= 2.4) {
        m.slowLeft = Math.max(m.slowLeft || 0, 1.2);
        damageMob(by, m, clDmg, false, 0, 'split');
        towerKillGold(t, st, m);
      }
    }
    if (!target._dead) target.slowLeft = Math.max(target.slowLeft || 0, 1.2);
  }

  if (!target._dead && st.freezeChance > 0 && Math.random() < st.freezeChance) {
    if (target.boss) {
      target.slowLeft = Math.max(target.slowLeft || 0, 2.0);
    } else {
      target.freezeLeft = Math.max(target.freezeLeft || 0, st.freezeDur || 1.3);
    }
    emitGearFx({ kind: 'freeze', x: r2(target.x), y: r2(target.y + 0.9), z: r2(target.z) });
  }

  // ⚡ 風暴連鎖：分裂彈命中也能觸發連鎖閃電
  const chainAllowed = !isSecondary || !!st.splitCanChain;
  if (chainAllowed && st.chainChance > 0 && st.chainTargets > 0 && Math.random() < st.chainChance) {
    chainLightning(t, st, target, finalDmg, by, st.chainTargets, st.chainDmgRatio || 0.55);
  }
}


const hasTr = (st, k) => !!(st && Array.isArray(st.traits) && st.traits.includes(k));
function canTriggerCombo(m, comboId, cdMs, now) {
  if (!m || m._dead) return false;
  if (!m.comboCd) m.comboCd = {};
  if ((m.comboCd[comboId] || 0) > now) return false;
  m.comboCd[comboId] = now + cdMs;
  return true;
}
// ✨🔗 光環共鳴：觸發組合效果的塔若在光環輔助塔範圍內，該組合效果的傷害（與士兵回血）+40%
function auraComboBoost(t) {
  return !!(t && auraBuffs.get(t.id));
}
function boostComboBonus(mult, boosted) { return boosted ? 1 + (mult - 1) * (1 + AURA_COMBO_BONUS) : mult; }
function comboLabelOf(label, boosted) { return boosted ? label + ' ✨光環強化' : label; }
function recordComboStat(comboId, dmg = 0) {
  if (!comboId) return;
  if (!game.comboStats) game.comboStats = {};
  const rec = game.comboStats[comboId] || (game.comboStats[comboId] = { count: 0, totalDmg: 0 });
  rec.count += 1;
  rec.totalDmg += Math.max(0, Math.round(dmg || 0));
}
function emitComboFx(comboId, label, color, x, y, z, dmg = 0, auraBoosted = false) {
  const dmgInt = Math.max(0, Math.round(dmg || 0));
  recordComboStat(comboId, dmgInt);
  emitGearFx({ kind: 'combo', comboId, label, color, x: r2(x), y: r2(y), z: r2(z), dmg: dmgInt, auraBoosted: !!auraBoosted });
}
function markMob(m, pct, dur) { if (!m || m._dead) return; if (!(m.markLeft > 0) || pct >= (m.markPct || 0)) m.markPct = pct; m.markLeft = Math.max(m.markLeft || 0, dur); }
function nearestOther(from, radius, exclude) {
  let best = null, bd = Infinity;
  for (const m of mobs) { if (m === from || m._dead || m.charmedLeft > 0 || (exclude && exclude.has(m))) continue; const d = Math.hypot(m.x - from.x, m.z - from.z); if (d <= radius && d < bd) { bd = d; best = m; } }
  return best;
}
// 加農砲／天空砲爆炸：對中心範圍內敵人造成傷害並套用專屬裝備玩法
function shellImpact(t, st, cx, cz, by, sky, mult = 1) {
  if (!sky && t && t.type === 'cannon') { t.shellCount = (t.shellCount || 0) + 1; }
  if (!sky && t && t.type === 'cannon' && t.aceCore && t.aceCore.towerType === 'cannon' && mult >= 1) {
    for (const pm of mobs) {
      if (pm._dead || pm.boss || pm.charmedLeft > 0) continue;
      const dx = cx - pm.x, dz = cz - pm.z;
      const dist = Math.hypot(dx, dz);
      if (dist > 0.25 && dist <= 2.6) {
        pm.x += dx * 0.35; pm.z += dz * 0.35;
      }
    }
  }
  if (sky && t && t.type === 'sky_cannon' && t.aceCore && t.aceCore.towerType === 'sky_cannon' && mult >= 1) {
    t.aceSkyCount = (t.aceSkyCount || 0) + 1;
    if (t.aceSkyCount % 3 === 0) {
      const beaconDmg = Math.max(1, Math.round(st.damage * 1.45));
      emitGearFx({ kind: 'shock', x: r2(cx), y: r2(FLOOR_Y + 0.8), z: r2(cz) });
      for (const bm of [...mobs]) {
        if (bm._dead || bm.charmedLeft > 0) continue;
        if (Math.hypot(bm.x - cx, bm.z - cz) <= 2.2) damageMob(by, bm, beaconDmg, true, 0, 'sky');
      }
    }
  }
  const splash = st.splash * (mult < 1 ? 0.6 : 1);
  for (const m of [...mobs]) {
    if (m._dead || m.charmedLeft > 0) continue;
    if (Math.hypot(m.x - cx, m.z - cz) > splash) continue;
    let hitDmg = st.damage * mult * (1 + (st.ptSplashDmg || 0));
    if (!sky && t && t.type === 'cannon' && st.branch === 'c' && mult >= 1) {
      // 方案 C：散射炮每次齊射，同一隻怪最多承受 2 發砲彈的爆炸
      const nowS = Date.now();
      const key = t.id;
      if (!m._scatterWin || m._scatterWin.key !== key || !(m._scatterWin.until > nowS)) m._scatterWin = { key, until: nowS + 350, count: 0 };
      if (m._scatterWin.count >= 2) continue;
      m._scatterWin.count++;
      if (m._scatterWin.count === 2 && brPtOf(st)?.cannonCrossSalvo) hitDmg *= 1.18;
    }
    if (!sky && hasSyn(st, 'pair_cannon_vortex') && Math.hypot(m.x - cx, m.z - cz) <= 1.6) hitDmg *= 1.20;
    if (sky && m.flying) {
        const skyMult = st.exclusiveSetKey === 'classic' ? 1.8 : st.exclusiveSetKey === 'hybrid' ? 1.65 : st.exclusiveSetKey === 'varB' ? 1.60 : st.exclusiveSetKey === 'varA' ? 1.55 : SKY_CANNON_ANTI_AIR_MULT;
        hitDmg *= skyMult * (hasSyn(st, 'pair_sky_aegis') ? 1.25 : 1);
      }
    if (sky && hasSyn(st, 'pair_sky_target') && (m.flareLeft || 0) > 0) hitDmg *= 1.22;
    if (sky && st.branch === 'b' && (m.flying || m.boss)) hitDmg *= 1.40;
    // ❄️💣 組合效果【碎冰爆裂】：寒冰緩速／凍結／破綻中的敵人被加農砲／天空砲擊中時碎裂
    const nowMs = Date.now();
    const frozenOrSlow = isSlowedOrFrozen(m) || (m.weakpointLeft || 0) > 0;
    const shatterTrigger = mult >= 1 && frozenOrSlow && canTriggerCombo(m, 'frost_shatter', 1500, nowMs);
    const wasFrozenForShatter = (m.freezeLeft || 0) > 0;
    applyTowerHit(t, st, m, Math.max(1, Math.round(hitDmg)), by, mult < 1);
    if (shatterTrigger) {
      const auraOn = auraComboBoost(t);
      const bonusMult = (wasFrozenForShatter ? 0.70 : 0.45) * (auraOn ? 1 + AURA_COMBO_BONUS : 1);
      const bonusDmg = Math.max(3, Math.round(hitDmg * bonusMult));
      let totalShatterDmg = bonusDmg;
      if (!m._dead) damageMob(by, m, bonusDmg, true, 0, 'split');
      const fragDmg = Math.max(2, Math.round(hitDmg * 0.30 * (auraOn ? 1 + AURA_COMBO_BONUS : 1)));
      for (const o of [...mobs]) {
        if (o === m || o._dead || o.charmedLeft > 0) continue;
        if (Math.hypot(o.x - m.x, o.z - m.z) <= 3.0) {
          damageMob(by, o, fragDmg, false, 0, 'split');
          totalShatterDmg += fragDmg;
          if (!o._dead) o.slowLeft = Math.max(o.slowLeft || 0, 1.2);
        }
      }
      emitComboFx('frost_shatter', comboLabelOf('碎冰爆裂!', auraOn), '#38bdf8', m.x, m.y + 1.5, m.z, totalShatterDmg, auraOn);
    }
    if (m._dead) continue;
    if (!sky && (hasTr(st, 'cannon_knock') || st.branch === 'b') && !m.boss && !m.flying) {
      if (canDisplaceMob(m)) { markDisplaced(m); m.progress = Math.max(0, (m.progress || 0) - (st.branch === 'b' ? 0.45 : 0.35)); placeMob(m); }
      if (hasSyn(st, 'pair_cannon_inferno')) { m.burnLeft = Math.max(m.burnLeft || 0, 4.0); m.burnDmg = Math.max(m.burnDmg || 0, Math.max(2, st.damage * 0.24)); m.burnBy = by; m.burnCannon = false; }
    }
    if (sky && hasTr(st, 'sky_heavy')) m.slowLeft = Math.max(m.slowLeft || 0, 1.2);
    if (sky && hasTr(st, 'sky_emp') && m.flying) m.slowLeft = Math.max(m.slowLeft || 0, st.exclusiveSetKey === 'varB' ? 2.2 : (hasSyn(st, 'pair_sky_aegis') ? 2.8 : 1.4));
      if (sky && st.exclusiveSetKey === 'varB' && !m.flying) m.slowLeft = Math.max(m.slowLeft || 0, 1.5);
    if (sky && st.branch === 'b') markMob(m, 0.20, 3.0 + ((brPtOf(st)?.skyArmorDurAdd) || 0));
  }
  let pulledCount = 0;
  if (!sky && mult >= 1 && hasTr(st, 'cannon_pull')) {
    const pullR = st.exclusiveSetKey === 'varB' ? 4.0 : 3.0;
    const pullMax = st.exclusiveSetKey === 'varB' ? 0.75 : 0.4;
    for (const m of mobs) {
      if (m._dead || m.boss || m.flying || m.charmedLeft > 0) continue;
      const d = Math.hypot(m.x - cx, m.z - cz);
      if (d > 0.3 && d <= pullR) {
        pulledCount++;
        const pull = Math.min(pullMax, d * 0.45);
        m.x += ((cx - m.x) / d) * pull; m.z += ((cz - m.z) / d) * pull;
        if (st.exclusiveSetKey === 'varB') m.slowLeft = Math.max(m.slowLeft || 0, 1.8);
      }
    }
    if (st.exclusiveSetKey === 'varB' && pulledCount > 0) {
      emitGearFx({ kind: 'shock', x: r2(cx), y: r2(FLOOR_Y + 0.6), z: r2(cz) });
      for (const m of [...mobs]) if (!m._dead && m.charmedLeft <= 0 && Math.hypot(m.x - cx, m.z - cz) <= 2.8) {
        applyTowerHit(t, st, m, Math.max(1, Math.round(st.damage * 0.55)), by, true);
      }
    }
  }
  const hybridPullMult = (!sky && st.exclusiveSetKey === 'hybrid' && pulledCount > 0) ? (1 + Math.min(0.60, pulledCount * 0.12)) : 1;
  const shrapCount = (!sky && hasTr(st, 'cannon_shrapnel')) ? (mult >= 1 ? (st.exclusiveSetKey === 'varA' ? 5 : 3) : (hasSyn(st, 'pair_cannon_cluster') ? 2 : 0)) : 0;
  if (shrapCount > 0) {
    const shR = st.exclusiveSetKey === 'varA' ? 5.5 : 4.5;
    const shTargets = mobs.filter((m) => !m._dead && m.charmedLeft <= 0 && Math.hypot(m.x - cx, m.z - cz) <= shR).slice(0, shrapCount);
    const shDmg = Math.max(1, Math.round(st.damage * (st.exclusiveSetKey === 'varA' ? 0.45 : 0.35) * hybridPullMult));
    for (const sm of shTargets) {
      emitGearFx({ kind: 'split', from: { x: r2(cx), y: r2(FLOOR_Y + 0.8), z: r2(cz) }, to: { x: r2(sm.x), y: r2(sm.y + 0.7), z: r2(sm.z) } });
      applyTowerHit(t, st, sm, shDmg, by, true);
    }
  }
  if (sky && mult >= 1 && hasTr(st, 'sky_flare')) {
    const flR = st.exclusiveSetKey === 'varA' ? 4.5 : 3.5;
    const flT = st.exclusiveSetKey === 'varA' ? 5.0 : 4.0;
    for (const m of mobs) {
      if (!m._dead && m.charmedLeft <= 0 && Math.hypot(m.x - cx, m.z - cz) <= flR) {
        m.flareLeft = Math.max(m.flareLeft || 0, flT);
        if (st.exclusiveSetKey === 'varA') m.flareMult = Math.max(m.flareMult || 1.12, 1.20);
        if (st.exclusiveSetKey === 'hybrid') m.flareEmp = true;
      }
    }
  }
  if (!sky && mult >= 1 && hasTr(st, 'cannon_burn')) burnZones.push({ x: cx, z: cz, r: st.splash, left: 2.5, tickCd: 0.2, dps: Math.max(1, st.damage * 0.12), by });
  if (!sky && mult >= 1 && hasTr(st, 'cannon_double') && t && t.shellCount % 3 === 0) {
    emitGearFx({ kind: 'cannon_bounce', from: { x: r2(cx), y: r2(FLOOR_Y + 4), z: r2(cz) }, to: { x: r2(cx), y: r2(FLOOR_Y + 0.4), z: r2(cz) } });
    shellImpact(t, st, cx, cz, by, false, 0.45);
  }
  if (sky && mult >= 1 && st.branch === 'c' && acidZones.length < 20) {
    const bpAcid = brPtOf(st);
    acidZones.push({ x: cx, z: cz, r: Math.max(2.6, st.splash || 3.0), left: 5.0 + ((bpAcid && bpAcid.skyAcidDurAdd) || 0), tickCd: 0.2, dps: Math.max(4, Math.round(st.damage * 0.16)), popDmg: bpAcid && bpAcid.skyAcidPop ? Math.max(4, Math.round(st.damage * 0.35)) : 0, by });
    emitGearFx({ kind: 'acid_pool', x: r2(cx), y: r2(FLOOR_Y + 0.15), z: r2(cz), splash: r2(Math.max(2.6, st.splash || 3.0)) });
  }
  if (sky && mult >= 1 && st.branch === 'd' && t) {
    const minePods = dropPods.filter((d) => d.towerId === t.id);
    if (minePods.length >= 1) { // 方案 C：每座天空砲同時上限 1 座機槍艙
      const idxOld = dropPods.indexOf(minePods[0]);
      if (idxOld >= 0) dropPods.splice(idxOld, 1);
    }
    const bpPod = brPtOf(st);
    dropPods.push({ id: nextPodId++, towerId: t.id, x: cx, y: FLOOR_Y, z: cz, left: 7.0 + ((bpPod && bpPod.skyPodDurAdd) || 0), atkCd: 0.3, dmg: Math.max(6, Math.round(st.damage * 0.38)), explodeDmg: bpPod && bpPod.skyPodExplode ? Math.max(6, Math.round(st.damage * 0.60)) : 0, by });
    emitGearFx({ kind: 'drop_pod', x: r2(cx), y: r2(FLOOR_Y + 0.4), z: r2(cz) });
  }
    if (false && sky && mult >= 1 && st.branch === 'a') {
    for (let i = 0; i < 3; i++) {
      const ang = (Math.PI * 2 * i) / 3 + Math.random() * 0.5, rr = 1.6 + Math.random() * 1.4;
      const bx = cx + Math.cos(ang) * rr, bz = cz + Math.sin(ang) * rr;
      emitGearFx({ kind: 'orbital', branch: st.branch || null, splash: r2((st.splash || 3.4) * 0.65), sub: true, from: { x: r2(bx), y: r2(FLOOR_Y + 6.5), z: r2(bz) }, to: { x: r2(bx), y: r2(FLOOR_Y + 0.3), z: r2(bz) } });
      const keep = st.splash; st.splash = 2.0;
      shellImpact(t, st, bx, bz, by, true, 0.45);
      st.splash = keep;
    }
  }
  if (sky && mult >= 1 && hasTr(st, 'sky_bomblet')) {
    for (let i = 0; i < 2; i++) {
      const ang = Math.random() * Math.PI * 2, rr = st.splash * (0.9 + Math.random() * 0.6);
      const bx = cx + Math.cos(ang) * rr, bz = cz + Math.sin(ang) * rr;
      emitGearFx({ kind: 'orbital', branch: st.branch || null, splash: r2((st.splash || 3.4) * 0.55), sub: true, from: { x: r2(bx), y: r2(FLOOR_Y + 6), z: r2(bz) }, to: { x: r2(bx), y: r2(FLOOR_Y + 0.3), z: r2(bz) } });
      const keep = st.splash; st.splash = keep * 0.55;
      shellImpact(t, st, bx, bz, by, true, 0.35);
      st.splash = keep;
    }
  }
}
function resolveSkyImpact(tid, t, st, cx, cz, by) {
  emitGearFx({ kind: 'orbital', branch: st.branch || null, splash: r2(st.splash || 3.4), sub: false, from: { x: r2(cx), y: r2(FLOOR_Y + 14), z: r2(cz) }, to: { x: r2(cx), y: r2(FLOOR_Y + 0.3), z: r2(cz) } });
  shellImpact(t, st, cx, cz, by, true, 1);
  // 🛰️ 軌道校準儀（sky_orbital）
  if (st.orbitalStrikeChance > 0 && Math.random() < st.orbitalStrikeChance) {
    let orbT = null;
    for (const m of mobs) { if (m._dead || m.charmedLeft > 0) continue; if (!orbT || m.hp > orbT.hp) orbT = m; }
    if (orbT) {
      const oTo = { x: r2(orbT.x), y: r2(orbT.y + 0.7), z: r2(orbT.z) };
      emitGearFx({ kind: 'orbital', branch: st.branch || 'b', splash: r2((st.splash || 3.4) * 0.85), sub: true, from: { x: oTo.x, y: r2(oTo.y + 14), z: oTo.z }, to: oTo });
      const oDmgBase = Math.max(1, Math.round(st.damage * 0.75));
      for (const m of [...mobs]) {
        if (m._dead || m.charmedLeft > 0) continue;
        if (Math.hypot(m.x - orbT.x, m.z - orbT.z) <= st.splash * 0.85) {
          const oSkyMult = st.exclusiveSetKey === 'classic' ? 1.8 : st.exclusiveSetKey === 'hybrid' ? 1.65 : st.exclusiveSetKey === 'varB' ? 1.60 : st.exclusiveSetKey === 'varA' ? 1.55 : SKY_CANNON_ANTI_AIR_MULT;
        const oDmg = m.flying ? Math.round(oDmgBase * oSkyMult) : oDmgBase;
          applyTowerHit(t, st, m, oDmg, by, true);
        }
      }
      if (hasSyn(st, 'pair_sky_barrage')) {
        for (let i = 0; i < 2; i++) {
          const ang = Math.random() * Math.PI * 2, rr = st.splash * 0.9;
          const bx = orbT.x + Math.cos(ang) * rr, bz = orbT.z + Math.sin(ang) * rr;
          emitGearFx({ kind: 'orbital', branch: st.branch || null, splash: r2((st.splash || 3.4) * 0.55), sub: true, from: { x: r2(bx), y: r2(FLOOR_Y + 6), z: r2(bz) }, to: { x: r2(bx), y: r2(FLOOR_Y + 0.3), z: r2(bz) } });
          const keep = st.splash; st.splash = keep * 0.5;
          shellImpact(t, st, bx, bz, by, true, 0.35);
          st.splash = keep;
        }
      }
    }
  }
}
function tickShellsAndZones(dt) {
  for (const m of [...mobs]) {
    if (m._dead) continue;
    if (m.flareLeft > 0) m.flareLeft = Math.max(0, m.flareLeft - dt);
    if (m.corrodeLeft > 0) m.corrodeLeft = Math.max(0, m.corrodeLeft - dt);
    if (m.oilLeft > 0) { m.oilLeft = Math.max(0, m.oilLeft - dt); m.slowLeft = Math.max(m.slowLeft || 0, 0.35); }
    if (m.ashTimer > 0 && m.burnLeft > 0) {
      m.ashTimer -= dt;
      if (m.ashTimer <= 0 && !m._dead) {
        const ashDmg = Math.max(1, Math.round(m.ashDmg || 10));
        const ashBy = m.ashBy || m.burnBy;
        if (m.ashRefresh) m.burnLeft = Math.max(m.burnLeft || 0, 3.0);
        m.ashTimer = 0; m.ashDmg = 0;
        emitGearFx({ kind: 'shock', x: r2(m.x), y: r2(m.y + 0.8), z: r2(m.z) });
        damageMob(ashBy, m, ashDmg, false, 0, 'burn');
      }
    }
  }
  for (let i = skyShells.length - 1; i >= 0; i--) {
    const sh = skyShells[i]; sh.left -= dt;
    if (sh.left > 0) continue;
    skyShells.splice(i, 1);
    if (sh.tgt && sh.expected > 0) { sh.tgt.incomingDmg = Math.max(0, (sh.tgt.incomingDmg || 0) - sh.expected); if (sh.tgt._dead) sh.tgt.incomingDmg = 0; }
    const t = towerById.get(sh.tid) || null;
    if (!t) continue; // 砲塔已拆除：砲彈取消
    resolveSkyImpact(sh.tid, t, sh.st, sh.x, sh.z, sh.by);
  }
  for (let i = burnZones.length - 1; i >= 0; i--) {
    const z = burnZones[i];
    if (!z) { burnZones.splice(i, 1); continue; }
    z.left -= dt;
    if (z.left <= 0) {
      burnZones.splice(i, 1);
      if (z.spread && !z.isSpread) {
        const sameCnt = burnZones.filter((bz) => bz.towerId === z.towerId).length;
        if (sameCnt < 3) {
          burnZones.push({ towerId: z.towerId, x: z.x + (z.dx || 0), z: z.z + (z.dz || 0), r: Math.max(1.8, z.r * 0.85), left: 1.5, tickCd: 0.25, dps: Math.max(1, z.dps * 0.5), by: z.by, isSpread: true });
        }
      }
      continue;
    }
    z.tickCd -= dt;
    if (z.tickCd > 0) continue;
    z.tickCd += 0.5;
    for (const m of [...mobs]) { if (m._dead || m.charmedLeft > 0) continue; if (Math.hypot(m.x - z.x, m.z - z.z) <= z.r) damageMob(z.by, m, Math.max(1, Math.round(z.dps * 0.5)), false, 0, 'burn'); }
  }
}

// ---------- 52 分支專屬實體與輔助（定時炸彈 / 戰鬥機 / 空投機槍艙 / 腐蝕酸池） ----------
let nextPodId = 1;
function detonateTimeBomb(bm, bx, bz) {
  if (!bm) return;
  const r = bm.splash || 3.4;
  const dmg = Math.max(1, Math.round(bm.dmg || 30));
  emitGearFx({ kind: 'time_bomb_boom', x: r2(bx), y: r2(FLOOR_Y + 0.6), z: r2(bz), splash: r2(r) });
  let chained = false;
  for (const o of [...mobs]) {
    if (o._dead || o.charmedLeft > 0) continue;
    if (Math.hypot(o.x - bx, o.z - bz) <= r) {
      damageMob(bm.by, o, dmg, false, 0, 'explosion');
      if (bm.chainBomb && !bm._isChain && !chained && !o._dead && Array.isArray(o.timeBombs) && o.timeBombs.length) {
        const nextB = o.timeBombs.shift();
        if (nextB) {
          chained = true;
          detonateTimeBomb({ ...nextB, dmg: Math.max(1, Math.round((nextB.dmg || dmg) * 0.60)), _isChain: true }, o.x, o.z);
        }
      }
    }
  }
}
function tickBranchEntities(dt) {
  // 1) 定時炸彈倒數引爆
  for (const m of [...mobs]) {
    if (m._dead || !Array.isArray(m.timeBombs) || !m.timeBombs.length) continue;
    // 先把這一輪到期的炸彈從身上取下，再逐顆引爆：引爆可能炸死這隻敵人，死亡結算會 splice(0) 清掉牠身上
    // 其餘炸彈並提前引爆；舊寫法用索引倒序邊走邊 splice，陣列被清空後下一個索引讀到 undefined 就讓伺服器閃退。
    const due = [];
    const keep = [];
    for (const bm of m.timeBombs) {
      if (!bm || typeof bm !== 'object') continue; // 略過空項目
      bm.left -= dt;
      if (bm.left <= 0) due.push(bm); else keep.push(bm);
    }
    m.timeBombs = keep;
    const bx = m.x, bz = m.z;
    for (const bm of due) detonateTimeBomb(bm, bx, bz);
  }
  // 2) 機槍塔 C 戰鬥機盤旋追蹤與掃射
  for (const t of towers) {
    if (t.type !== 'mg' || t.branch !== 'c') continue;
    if (!t.jet) t.jet = { x: t.x, y: FLOOR_Y + 4.4, z: t.z, yaw: 0, atkCd: 0.25, targetId: null, orbitAngle: 0 };
    const jet = t.jet;
    const st = towerStatsOf(t);
    const by = 'tower:' + t.id;
    let tgt = jet.targetId ? mobs.find((m) => m.id === jet.targetId && !m._dead && !(m.charmedLeft > 0)) : null;
    if (!tgt) {
      let bestD = Infinity;
      let fb = null, fbD = Infinity;
      for (const m of mobs) {
        if (m._dead || m.charmedLeft > 0) continue;
        const d = Math.hypot(m.x - jet.x, m.z - jet.z);
        if (d < fbD) { fbD = d; fb = m; }
        if (mobReservedDead(m)) continue;
        if (d < bestD) { bestD = d; tgt = m; }
      }
      if (!tgt) tgt = fb;
      jet.targetId = tgt ? tgt.id : null;
    }
    const spd = 9.5;
    if (tgt) {
      const dx = tgt.x - jet.x, dz = tgt.z - jet.z, dist = Math.hypot(dx, dz) || 0.001;
      jet.yaw = Math.atan2(dx, dz);
      if (dist > 2.6) {
        const step = Math.min(dist - 2.0, spd * dt);
        jet.x += (dx / dist) * step;
        jet.z += (dz / dist) * step;
      } else {
        jet.orbitAngle = (jet.orbitAngle || 0) + dt * 2.4;
        jet.x += Math.cos(jet.orbitAngle) * 3.0 * dt;
        jet.z += Math.sin(jet.orbitAngle) * 3.0 * dt;
      }
      jet.atkCd = (jet.atkCd || 0) - dt;
      if (jet.atkCd <= 0 && dist <= 7.5) {
        const bpJet = brPtOf(st);
        const retargetBonus = jet._justRetargeted && bpJet?.mgJetRetarget ? (1 - bpJet.mgJetRetarget * 0.4) : 1;
        jet._justRetargeted = false;
        jet.atkCd = Math.max(0.15, st.cooldown * 0.95 * retargetBonus);
        const jFrom = { x: r2(jet.x), y: r2(jet.y - 0.3), z: r2(jet.z) }, jTo = { x: r2(tgt.x), y: r2(tgt.y + 0.7), z: r2(tgt.z) };
        const jFly = projFlightSec(PROJ_FLIGHT.mg.c, jFrom, jTo);
        emitTowerShot({ towerId: t.id, towerType: 'mg', branch: 'c', flightMs: Math.round(jFly * 1000), from: jFrom, to: jTo, targetId: tgt.id });
        const jTgt = tgt, jDmg = Math.max(1, Math.round(st.damage * 1.12 * (1 + ((bpJet && bpJet.mgJetDmgPct) || 0))));
        launchProjectile({ tid: t.id, type: 'mg', target: jTgt, flight: jFly, aoe: false, expected: jDmg, resolve: () => { applyTowerHit(t, st, jTgt, jDmg, by, false); if (jTgt._dead) jet._justRetargeted = true; } });
        jet.shotCount = (jet.shotCount || 0) + 1;
        const nowJv = Date.now();
        if (bpJet?.mgJetDive && jet.shotCount % 6 === 0 && !((jet._diveUntil || 0) > nowJv)) {
          jet._diveUntil = nowJv + 5000;
          const diveTargets = mobs.filter((o) => !o._dead && !(o.charmedLeft > 0) && Math.hypot(o.x - tgt.x, o.z - tgt.z) <= 3.5).slice(0, 2);
          for (const dtgt of diveTargets) applyTowerHit(t, st, dtgt, Math.max(1, Math.round(jDmg * 0.70)), by, true);
        }
      }
    } else {
      jet.orbitAngle = (jet.orbitAngle || 0) + dt * 1.4;
      const hx = t.x + Math.cos(jet.orbitAngle) * 1.6;
      const hz = t.z + Math.sin(jet.orbitAngle) * 1.6;
      const dx = hx - jet.x, dz = hz - jet.z, dist = Math.hypot(dx, dz) || 0.001;
      jet.yaw = Math.atan2(dx, dz);
      const step = Math.min(dist, spd * 0.85 * dt);
      jet.x += (dx / dist) * step;
      jet.z += (dz / dist) * step;
    }
  }
  // 3) 寒冰塔 D 冬天塔全圖寒潮（每 8 秒）
  for (const t of towers) {
    if (t.type !== 'ice' || t.branch !== 'd' || (t.stunLeft || 0) > 0) continue;
    const stW = towerStatsOf(t);
    const bpW = brPtOf(stW);
    const winPeriod = Math.max(5.0, 8.0 - ((bpW && bpW.iceWinterCdRed) || 0));
    t.winterCd = (t.winterCd ?? winPeriod) - dt;
    if (t.winterCd <= 0) {
      t.winterCd = winPeriod;
      const alive = mobs.filter((m) => !m._dead && !(m.charmedLeft > 0));
      if (alive.length) {
        const st = stW;
        const by = 'tower:' + t.id;
        const owner = players.get(t.ownerId);
        const durW = bpW?.iceWinterVeil ? 4.2 : 3.2;
        for (const m of alive) {
          m.slowLeft = Math.max(m.slowLeft || 0, durW);
          m.chillLeft = Math.max(m.chillLeft || 0, durW);
          damageMob(by, m, Math.max(1, Math.round(st.damage * 0.45)), false, 0, 'ice');
        }
        if (owner) incTowerBranchStat(owner, 'ice', 'slows', alive.length);
        emitGearFx({ kind: 'winter_snow', duration: 3.5, x: r2(t.x), y: r2(t.y + 1.5), z: r2(t.z) });
      }
    }
  }
  // 4) 挖礦塔 C 賞金雷射鑽：戰鬥中主動切割敵人噴金幣
  for (const t of towers) {
    if (t.type !== 'miner' || t.branch !== 'c' || (t.stunLeft || 0) > 0) continue;
    t.laserCd = (t.laserCd ?? 0.8) - dt;
    if (t.laserCd <= 0) {
      const st = towerStatsOf(t);
      const tgt = mobs.find((m) => !m._dead && !(m.charmedLeft > 0) && Math.hypot(m.x - t.x, m.z - t.z) <= (st.range || 7.2));
      if (tgt) {
        t.laserCd = 1.05;
        const by = 'tower:' + t.id;
        const bpMl = brPtOf(st);
        const dmg = Math.max(8, Math.round((st.mineGold || 20) * 0.9 * (1 + ((bpMl && bpMl.minerLaserDmgPct) || 0))));
        emitTowerShot({ towerId: t.id, towerType: 'miner', branch: 'c', from: { x: r2(t.x), y: r2(t.y + 1.8), z: r2(t.z) }, to: { x: r2(tgt.x), y: r2(tgt.y + 0.7), z: r2(tgt.z) }, targetId: tgt.id });
        const dealt = damageMob(by, tgt, dmg, false, 0, 'laser');
        const owner = players.get(t.ownerId);
        if (owner && dealt > 0) {
          t._waveLaserHit = true;
          const g = Math.max(1, Math.min(4, Math.round(dealt / 18)));
          const given = grantCappedMinerTechGold(owner, t, g, 12);
          if (given > 0) incTowerBranchStat(owner, 'miner', 'gold', given);
        }
      }
    }
  }
  // 5) 天空砲 C 生化酸雨池
  for (let i = acidZones.length - 1; i >= 0; i--) {
    const az = acidZones[i];
    if (!az) { acidZones.splice(i, 1); continue; }
    az.left -= dt;
    if (az.left <= 0) {
      acidZones.splice(i, 1);
      if (az.popDmg > 0) {
        for (const m of [...mobs]) {
          if (m._dead || m.charmedLeft > 0) continue;
          if (Math.hypot(m.x - az.x, m.z - az.z) <= az.r) damageMob(az.by, m, az.popDmg, false, 0, 'acid');
        }
      }
      continue;
    }
    az.tickCd -= dt;
    if (az.tickCd <= 0) {
      az.tickCd = 0.5;
      for (const m of [...mobs]) {
        if (m._dead || m.charmedLeft > 0) continue;
        if (Math.hypot(m.x - az.x, m.z - az.z) <= az.r) {
          m.armorBreakLeft = Math.max(m.armorBreakLeft || 0, 2.5);
          // 方案 C：同一隻怪每 0.5 秒最多承受 2 個酸池的腐蝕
          const nowA = Date.now();
          if (!((m._acidWinUntil || 0) > nowA)) { m._acidWinUntil = nowA + 450; m._acidWinCount = 0; }
          if ((m._acidWinCount || 0) >= 2) continue;
          m._acidWinCount = (m._acidWinCount || 0) + 1;
          damageMob(az.by, m, Math.max(1, Math.round(az.dps * 0.5)), false, 0, 'acid');
        }
      }
    }
  }
  // 6) 天空砲 D 補給軌道砲迷你機槍艙（7 秒）
  for (let i = dropPods.length - 1; i >= 0; i--) {
    const pod = dropPods[i];
    if (!pod) { dropPods.splice(i, 1); continue; }
    pod.left -= dt;
    if (pod.left <= 0) {
      dropPods.splice(i, 1);
      if (pod.explodeDmg > 0) {
        emitGearFx({ kind: 'shock', x: r2(pod.x), y: r2(pod.y + 0.5), z: r2(pod.z) });
        for (const m of [...mobs]) {
          if (m._dead || m.charmedLeft > 0) continue;
          if (Math.hypot(m.x - pod.x, m.z - pod.z) <= 2.0) damageMob(pod.by, m, pod.explodeDmg, false, 0, 'explosion');
        }
      }
      continue;
    }
    pod.atkCd -= dt;
    if (pod.atkCd <= 0) {
      const tgt = mobs.find((m) => !m._dead && !(m.charmedLeft > 0) && Math.hypot(m.x - pod.x, m.z - pod.z) <= 6.5);
      if (tgt) {
        pod.atkCd = 0.45;
        emitTowerShot({ towerId: pod.towerId, towerType: 'mg', branch: 'd', from: { x: r2(pod.x), y: r2(pod.y + 0.9), z: r2(pod.z) }, to: { x: r2(tgt.x), y: r2(tgt.y + 0.7), z: r2(tgt.z) }, targetId: tgt.id });
        damageMob(pod.by, tgt, pod.dmg, false, 0, 'bullet');
      }
    }
  }
  // 7) 衰減新狀態倒數（破綻、定位、恐懼、沉默、魂印）與幻影壽命
  for (const m of mobs) {
    if (m.weakpointLeft > 0) m.weakpointLeft = Math.max(0, m.weakpointLeft - dt);
    if (m.reconLeft > 0) m.reconLeft = Math.max(0, m.reconLeft - dt);
    if (m.mgEchoLeft > 0) m.mgEchoLeft = Math.max(0, m.mgEchoLeft - dt);
    if (m.teslaVulnLeft > 0) m.teslaVulnLeft = Math.max(0, m.teslaVulnLeft - dt);
    if (m.airMarkLeft > 0) m.airMarkLeft = Math.max(0, m.airMarkLeft - dt);
    if (m.fearVulnLeft > 0) m.fearVulnLeft = Math.max(0, m.fearVulnLeft - dt);
    if (m.fearLeft > 0) {
      m.fearLeft = Math.max(0, m.fearLeft - dt);
      if (m.fearLeft <= 0) {
        m.fearImmuneLeft = Math.max(5.0, 6.0 - (m._fearImmRed || 0));
        if (m._fearVulnOnEnd) m.fearVulnLeft = Math.max(m.fearVulnLeft || 0, 2.0);
      }
    }
    if (m.fearImmuneLeft > 0) m.fearImmuneLeft = Math.max(0, m.fearImmuneLeft - dt);
    if (m.silenceLeft > 0) {
      m.silenceLeft = Math.max(0, m.silenceLeft - dt);
      if (m.silenceLeft <= 0) {
        if (m._mgEchoOnEnd && !m.boss && !((m._mgEchoCdUntil || 0) > Date.now())) {
          m.mgEchoLeft = 1.5;
          m._mgEchoCdUntil = Date.now() + 6000;
          m._mgEchoOnEnd = false;
        }
        if (m._empAfterSlow && m.flying) {
          m.slowLeft = Math.max(m.slowLeft || 0, 1.2);
          m._empAfterSlow = false;
        }
      }
    }
    if (m.soulMarkLeft > 0) {
      m.soulMarkLeft = Math.max(0, m.soulMarkLeft - dt);
      if (m.soulMarkLeft <= 0) m.soulMark = null;
    }
  }
  for (let i = soldiers.length - 1; i >= 0; i--) {
    const s = soldiers[i];
    if (!s) { soldiers.splice(i, 1); continue; }
    if (s.phantom && s.lifeLeft !== undefined) {
      s.lifeLeft -= dt;
      if (s.lifeLeft <= 0) {
        if (s.ghostPop) {
          for (const pm of [...mobs]) {
            if (!pm._dead && !(pm.charmedLeft > 0) && Math.hypot(pm.x - s.x, pm.z - s.z) <= 2.2) {
              damageMob('tower:' + s.towerId, pm, Math.max(4, Math.round((s.dmg || 20) * 0.60)), false, 0, 'charm');
              pm.slowLeft = Math.max(pm.slowLeft || 0, 1.0);
            }
          }
        }
        soldiers.splice(i, 1);
      }
    }
  }
}


// ================= 🚀 20261224e 伺服器真・飛行子彈＋命中才扣血＋防浪費火力（Overkill 預判） =================
// 有實際彈體飛往目標的型態（與前端 voxel-vfx 各檔的 mode:'proj'／mg 彈體／戰鬥機飛彈一致）；
// 光束／噴流／電弧／瞬發／天空砲（已有 skyShells 延遲落彈）不在此表。
// speed/minT/maxT 與前端彈體飛行時間公式完全相同：fly = clamp(dist / speed, minT, maxT)
const PROJ_FLIGHT = {
  mg: { '': { speed: 46, minT: 0.07, maxT: 0.20 }, a: { speed: 60, minT: 0.06, maxT: 0.17 }, b: { speed: 34, minT: 0.10, maxT: 0.26 }, c: { speed: 24, minT: 0.16, maxT: 0.42 }, d: { speed: 36, minT: 0.09, maxT: 0.24 } },
  cannon: { '': { speed: 16, minT: 0.22, maxT: 0.50 }, a: { speed: 13, minT: 0.30, maxT: 0.62 }, b: { speed: 15, minT: 0.26, maxT: 0.55 }, c: { speed: 17, minT: 0.24, maxT: 0.50 }, d: { speed: 18, minT: 0.20, maxT: 0.42 } },
  sniper: { b: { speed: 70, minT: 0.06, maxT: 0.16 } }, // 其餘分支為瞬發雷射光束
  flamethrower: { b: { speed: 13, minT: 0.26, maxT: 0.50 }, d: { speed: 14, minT: 0.22, maxT: 0.45 } }, // 其餘為持續噴流
  ice: { '': { speed: 24, minT: 0.14, maxT: 0.24 }, a: { speed: 28, minT: 0.13, maxT: 0.22 }, b: { speed: 25, minT: 0.15, maxT: 0.24 }, c: { speed: 24, minT: 0.14, maxT: 0.23 } }, // D 冬天塔為全場落雪瞬發
  charm: { '': { speed: 20, minT: 0.16, maxT: 0.26 }, c: { speed: 18, minT: 0.18, maxT: 0.28 } }, // A/B/D 為瞬發能量束／波
};
const PROJ_MAX_PENDING = 400;
function projFlightDef(type, branch) {
  const tbl = PROJ_FLIGHT[type];
  if (!tbl) return null;
  return tbl[branch || ''] || null;
}
function projFlightSec(def, from, to) {
  const dist = Math.hypot((to.x - from.x) || 0, (to.y - from.y) || 0, (to.z - from.z) || 0);
  return Math.min(def.maxT, Math.max(def.minT, dist / def.speed));
}
// 目標中途死亡時仍會在最後位置結算的「範圍型」彈：加農砲全分支、噴火 B/D 拋射、寒冰 B 群冰（扇形彈幕）
function projIsAoe(type, st, target) {
  if (type === 'cannon' || type === 'sky_cannon') return true;
  if (type === 'flamethrower') return true;
  if (type === 'ice' && ((st && st.splash > 0) || (st && st.branch === 'b'))) return true;
  return false;
}
function mobReservedDead(m) { return !!m && !m._dead && (m.hp - (m.incomingDmg || 0)) <= 0; }
function releaseIncoming(p) {
  if (!p || p.released) return;
  p.released = true;
  const m = p.target;
  if (m && p.expected > 0) m.incomingDmg = Math.max(0, (m.incomingDmg || 0) - p.expected);
  if (m && m._dead) m.incomingDmg = 0;
}
function clearPendingProjectiles() {
  for (const sh of skyShells) if (sh.tgt) sh.tgt.incomingDmg = 0;
  skyShells = [];
  for (const p of pendingProjectiles) { releaseIncoming(p); if (p.target) p.target.incomingDmg = 0; }
  pendingProjectiles = [];
  for (const m of mobs) m.incomingDmg = 0;
}
let projSeq = 1;
// 建立在途子彈；shot 為已送出的 towerShot 內容（補上 flightMs 後重送會造成重複，因此改為在 emit 前決定）
function launchProjectile(o) {
  const p = {
    id: projSeq++, tid: o.tid, type: o.type, target: o.target, targetId: o.target ? o.target.id : null,
    left: o.flight, flight: o.flight, aoe: !!o.aoe, expected: Math.max(0, o.expected || 0),
    lx: o.target ? o.target.x : 0, ly: o.target ? o.target.y : 0, lz: o.target ? o.target.z : 0,
    resolve: o.resolve, released: false, fresh: true,
  };
  if (p.target && p.expected > 0 && !p.target._dead) p.target.incomingDmg = (p.target.incomingDmg || 0) + p.expected;
  if (pendingProjectiles.length >= PROJ_MAX_PENDING) { // 極端彈幕保護：最早的一發立即結算
    const old = pendingProjectiles.shift();
    impactProjectile(old);
  }
  pendingProjectiles.push(p);
  return p;
}
function impactProjectile(p) {
  releaseIncoming(p);
  const m = p.target;
  if (p.tid !== undefined && p.tid !== null && !towerById.get(p.tid)) return; // 砲塔已拆除：子彈取消
  const alive = !!m && !m._dead && mobs.includes(m);
  if (!alive) {
    if (!p.aoe) return; // 單體彈：目標中途死亡 → 乾淨消散
    if (m) {
      // 範圍彈：飛到目標最後已知位置引爆
      if (!mobs.includes(m)) { /* 已移出陣列，使用最後座標 */ }
      p.resolve({ deadTarget: true, last: { x: p.lx, y: p.ly, z: p.lz } });
    }
    return;
  }
  p.resolve({ deadTarget: false });
}
function tickPendingProjectiles(dt) {
  if (!pendingProjectiles.length) return;
  const due = [];
  for (let i = pendingProjectiles.length - 1; i >= 0; i--) {
    const p = pendingProjectiles[i];
    const m = p.target;
    if (m && !m._dead) { p.lx = m.x; p.ly = m.y; p.lz = m.z; } // 追蹤活目標：記錄最新位置
    if (p.fresh) { p.fresh = false; continue; } // 發射當 tick 不推進（戰鬥機飛彈在 towerTick 之前發射）
    p.left -= dt;
    if (p.left <= 1e-6) { pendingProjectiles.splice(i, 1); due.push(p); }
  }
  // 先發射的先結算
  due.sort((a, b) => a.id - b.id);
  for (const p of due) {
    try { impactProjectile(p); } catch (err) { console.error('[projectile] impact failed', p.type, err); }
  }
}

function cannonBlast(t, st, target, by, from) {
  const to = { x: r2(target.x), y: r2(target.y + 0.7), z: r2(target.z) };
    shellImpact(t, st, target.x, target.z, by, false, 1);
    // 💣 加農砲專屬三件套（3.B）：砲彈命中後彈向 5.5 格內另一名敵人並再爆炸一次
    if (t.type === 'cannon' && st.exclusiveSetKey === 'classic') {
      let bounce = null, bd = Infinity;
      for (const m of mobs) {
        if (m === target || m._dead || m.charmedLeft > 0) continue;
        const d = Math.hypot(m.x - target.x, m.z - target.z);
        if (d <= 5.5 && d < bd) { bd = d; bounce = m; }
      }
      if (bounce) {
        const bTo = { x: r2(bounce.x), y: r2(bounce.y + 0.7), z: r2(bounce.z) };
        emitGearFx({ kind: 'cannon_bounce', from: to, to: bTo });
        const bSplash = st.splash * 0.85;
        const bDmg = Math.max(1, Math.round(st.damage * 0.8));
        for (const m of [...mobs]) {
          if (m._dead || m.charmedLeft > 0) continue;
          if (Math.hypot(m.x - bounce.x, m.z - bounce.z) <= bSplash) applyTowerHit(t, st, m, bDmg, by, true);
        }
      }
    }
}

// 🎯 20261224 方案 1：真實轉頭才開火＋分塔轉速＋平時預瞄追蹤＋打飛怪仰角
// 需要轉頭的 5 種有砲管的塔（其餘 8 種：ice/charm/tesla/spikes/aura/barracks/miner/summoner 為 360° 免轉頭，維持原本立即攻擊）
// 寒冰塔 v2 改回冰晶核心發射，已移出轉頭名單
const TURRET_AIM = {
  mg: { turn: 9.0, tol: 0.20 },
  flamethrower: { turn: 8.5, tol: 0.22 },
  sniper: { turn: 7.2, tol: 0.14 },
  cannon: { turn: 4.4, tol: 0.20 },
  sky_cannon: { turn: 4.8, tol: 0.22 },
};
const TURRET_PITCH_SPEED = 3.2; // 俯仰轉速 rad/s
function turretAimCfg(t) {
  if (!t || (t.type === 'mg' && t.branch === 'c')) return null; // 機槍塔 C 分支為停機坪，派出戰鬥機，不轉頭
  return TURRET_AIM[t.type] || null;
}
function angleDiffRad(from, to) { return Math.atan2(Math.sin(to - from), Math.cos(to - from)); }
// 每 tick 先依原本索敵規則挑出的目標預瞄：冷卻中也持續轉頭追蹤；回傳是否已轉進開火容差
function updateTurretAim(t, target, dt) {
  const cfg = turretAimCfg(t);
  if (!cfg) return true;
  if (typeof t.yaw !== 'number' || !Number.isFinite(t.yaw)) t.yaw = 0;
  if (typeof t.pitch !== 'number' || !Number.isFinite(t.pitch)) t.pitch = 0;
  if (!target) { t.targetId = null; t.pitch += (0 - t.pitch) * Math.min(1, dt * 3); return false; }
  t.targetId = target.id;
  const desiredYaw = Math.atan2(target.x - t.x, target.z - t.z);
  const muzzleY = t.y + (t.type === 'ice' ? 3.35 : t.type === 'cannon' ? 2.26 : t.type === 'sniper' ? 2.3 : t.type === 'sky_cannon' ? 3.1 : t.type === 'flamethrower' ? 1.85 : 1.75);
  const aimY = (target.y || 0) + (target.flying ? 0.6 : target.boss ? 1.6 : 0.8);
  const dist = Math.max(0.6, Math.hypot(target.x - t.x, target.z - t.z));
  let desiredPitch = Math.atan2(aimY - muzzleY, dist);
  if (target.flying) desiredPitch = Math.max(desiredPitch, 0.2);
  desiredPitch = Math.max(-0.18, Math.min(0.55, desiredPitch));
  const d = angleDiffRad(t.yaw, desiredYaw);
  const step = cfg.turn * dt;
  t.yaw = Math.abs(d) <= step ? desiredYaw : t.yaw + Math.sign(d) * step;
  t.yaw = angleDiffRad(0, t.yaw);
  const pd = desiredPitch - t.pitch, pstep = TURRET_PITCH_SPEED * dt;
  t.pitch += Math.abs(pd) <= pstep ? pd : Math.sign(pd) * pstep;
  return Math.abs(angleDiffRad(t.yaw, desiredYaw)) <= cfg.tol;
}

let _hadTowerAim = false;
function towerTick(dt, now) {
  tickPendingProjectiles(dt);
  tickShellsAndZones(dt);
  // ⚡ 磁暴雷電塔專屬三件套（8.A）：殘留靜電場持續電擊周圍敵人
  for (let fi = electricFields.length - 1; fi >= 0; fi--) {
    const f = electricFields[fi];
    f.left -= dt;
    if (f.left <= 0) {
      if (f.shortDmg > 0) {
        for (const m of [...mobs]) {
          if (!m._dead && !(m.charmedLeft > 0) && Math.hypot(m.x - f.x, m.z - f.z) <= f.radius) {
            damageMob(f.by, m, f.shortDmg, false, 0, 'tesla');
          }
        }
      }
      electricFields.splice(fi, 1);
      continue;
    }
    f.tickCd -= dt;
    if (f.tickCd <= 0) {
      f.tickCd = 0.5;
      for (const m of [...mobs]) {
        if (m._dead || m.charmedLeft > 0) continue;
        if (Math.hypot(m.x - f.x, m.z - f.z) <= f.radius) {
          // 方案 C：同一隻怪每 0.5 秒最多受到 2 個電場的電擊
          const nowF = Date.now();
          if (!((m._fieldWinUntil || 0) > nowF)) { m._fieldWinUntil = nowF + 450; m._fieldWinCount = 0; }
          if ((m._fieldWinCount || 0) >= 2) continue;
          m._fieldWinCount = (m._fieldWinCount || 0) + 1;
          emitGearFx({ kind: 'tesla', from: { x: r2(f.x), y: r2(f.y + 0.5), z: r2(f.z) }, to: { x: r2(m.x), y: r2(m.y + 0.9), z: r2(m.z) } });
          damageMob(f.by, m, f.dps, false, 0, 'tesla');
        }
      }
    }
  }
  // 戰神鼓舞結束時同步一次，讓 E 詳情面板移除「戰神鼓舞中」
  { let ended = false; for (const t of towers) if (t.warGodUntil && t.warGodUntil <= Date.now()) { t.warGodUntil = 0; ended = true; } if (ended) broadcast({ type: 'towers_sync', towers: towers.map(publicTower) }); }
  if (Array.isArray(game.aceScorchZones) && game.aceScorchZones.length) {
    for (let zi = game.aceScorchZones.length - 1; zi >= 0; zi--) {
      const z = game.aceScorchZones[zi];
      z.left -= dt; z.acc += dt;
      if (z.acc >= 0.5) {
        z.acc -= 0.5;
        for (const zm of [...mobs]) {
          if (zm._dead || zm.flying || zm.charmedLeft > 0) continue;
          if (Math.hypot(zm.x - z.x, zm.z - z.z) <= 2.2) damageMob(z.by, zm, z.dmg, false, 0, 'burn');
        }
      }
      if (z.left <= 0) game.aceScorchZones.splice(zi, 1);
    }
  }
  for (const t of towers) {
    if (t.auraHasteLeft > 0) t.auraHasteLeft = Math.max(0, t.auraHasteLeft - dt);
    if (t.auraEchoLeft > 0) t.auraEchoLeft = Math.max(0, t.auraEchoLeft - dt);
    if (t.type === 'sniper') t.sniperIdle = Math.min(10, (t.sniperIdle || 0) + dt);
    if (t.type === 'mg' && t.aceHeat > 0 && Date.now() - (t._aceHeatAt || 0) > 1500) t.aceHeat = Math.max(0, t.aceHeat - dt * 2.5);
    if (t.type === 'aura') {
      const ast = towerStatsOf(t);
      if (hasTr(ast, 'aura_pulse') || ast.branch === 'b') {
        t.pulseCd = (t.pulseCd ?? (ast.branch === 'b' ? 4.5 : 6)) - dt;
        if (t.pulseCd <= 0) {
          t.pulseCd = ast.branch === 'b' ? 4.5 : 6;
          if (hasSyn(ast, 'pair_aura_storm')) {
            const pr2 = ast.range || 7;
            for (const ally of towers) if (ally.type !== 'aura' && Math.hypot(ally.x - t.x, ally.z - t.z) <= pr2) ally._nextCrit = true;
          }
          const bpAu = brPtOf(ast);
          const pr = (ast.range || 7) * (1 + ((bpAu && bpAu.auraWardRadPct) || 0));
          if (bpAu && bpAu.auraWardAfter) t._wardAfterUntil = Date.now() + 2000;
          for (const m of mobs) {
            if (m._dead || m.charmedLeft > 0) continue;
            if (Math.hypot(m.x - t.x, m.z - t.z) <= pr) {
              m.slowLeft = Math.max(m.slowLeft || 0, ast.branch === 'b' ? 2.0 : 1.5);
              if (ast.branch === 'b' && !m.boss && !m.flying && canDisplaceMob(m)) { markDisplaced(m); m.progress = Math.max(0, (m.progress || 0) - 0.35); placeMob(m); }
            }
          }
          emitGearFx({ kind: 'shock', x: r2(t.x), y: r2(t.y + 1.2), z: r2(t.z) });
        }
      }
    }
    if (t.type === 'barracks' || t.type === 'aura' || t.type === 'miner' || t.type === 'summoner' || (t.type === 'mg' && t.branch === 'c')) continue;
    if (t.stunLeft > 0) continue;
    const def = TOWER_DEFS[t.type];
    const st = towerStatsOf(t);
    towerOwnerOf(t);
    const by = 'tower:' + t.id;

    if (t.type === 'spikes') {
      t.cd -= (t.frosted ? dt * (1 - FROST_TOWER_SLOW) : dt) * ((t.jammedLeft || 0) > 0 ? 0.65 : 1) * overclockFactor(t) * mapHasteFactor(t);
      if (t.cd > 0) continue;
      const inRange = mobs.filter((m) => !(m.charmedLeft > 0) && !m.flying && Math.hypot(m.x - t.x, m.z - t.z) <= st.range);
      if (inRange.length >= 2 && hasTr(st, 'spike_shock')) {
        const sDmg = Math.max(1, Math.round(st.damage * 0.4));
        emitGearFx({ kind: 'shock', x: r2(t.x), y: r2(t.y + 0.4), z: r2(t.z) });
        for (const sm of inRange) if (!sm._dead) damageMob('tower:' + t.id, sm, sDmg, false, 0, 'chain');
      }
      if (!inRange.length) continue;
      t.cd = st.cooldown;
      emitTowerShot({ towerId: t.id, towerType: 'spikes', from: { x: t.x, y: r2(t.y + 0.1), z: t.z }, to: { x: t.x, y: r2(t.y + 0.8), z: t.z } });
      for (const m of [...inRange]) {
        const wasHit = !m._dead;
        let spDmg = st.damage;
        const auraOnSp = auraComboBoost(t);
        // 🔥⚙️ 組合效果【熱浪穿刺】：被噴火槍擊退（2.5s內）或燃燒中撞上地刺
        if ((m.flameKnockedUntil || 0) > now && canTriggerCombo(m, 'scorch_impale', 1500, now)) {
          const nextDmg = Math.round(st.damage * boostComboBonus(2.4, auraOnSp));
          const extra = Math.max(1, nextDmg - spDmg);
          spDmg = nextDmg;
          if (!m.boss) m.rootLeft = Math.max(m.rootLeft || 0, 0.9);
          emitComboFx('scorch_impale', comboLabelOf('熱浪穿刺!', auraOnSp), '#f87171', m.x, m.y + 1.3, m.z, extra, auraOnSp);
        } else if ((m.burnLeft || 0) > 0 && canTriggerCombo(m, 'scorch_impale', 1500, now)) {
          const nextDmg = Math.round(st.damage * boostComboBonus(1.55, auraOnSp));
          const extra = Math.max(1, nextDmg - spDmg);
          spDmg = nextDmg;
          emitComboFx('scorch_impale', comboLabelOf('灼熱穿刺!', auraOnSp), '#fb923c', m.x, m.y + 1.3, m.z, extra, auraOnSp);
        }
        // 💜🛡️ 組合效果【混亂夾擊】：心靈脆弱／恐懼／魂印或與叛徒交戰時被地刺命中
        if (((m.psychicLeft || 0) > 0 || (m.fearLeft || 0) > 0 || (m.soulMarkLeft || 0) > 0 || mobs.some((cm) => !cm._dead && cm.charmedLeft > 0 && Math.hypot(cm.x - m.x, cm.z - m.z) <= 3.2)) && canTriggerCombo(m, 'chaos_ambush', 2000, now)) {
          const nextDmg = Math.round(spDmg * boostComboBonus(1.45, auraOnSp));
          const extra = Math.max(1, nextDmg - spDmg);
          spDmg = nextDmg;
          emitComboFx('chaos_ambush', comboLabelOf('混亂夾擊!', auraOnSp), '#f472b6', m.x, m.y + 1.5, m.z, extra, auraOnSp);
        }
        applyTowerHit(t, st, m, spDmg, by, false);
        if (t.aceCore && t.aceCore.towerType === 'spikes') {
          const shockDmg = Math.max(1, Math.round(st.damage * 0.65));
          for (const sm of [...mobs]) {
            if (sm._dead || sm.flying || sm.charmedLeft > 0) continue;
            if (Math.hypot(sm.x - m.x, sm.z - m.z) <= 2.4) {
              sm.aceArmorVulnLeft = Math.max(sm.aceArmorVulnLeft || 0, 2.5);
              if (sm !== m) damageMob(by, sm, shockDmg, false, 0, 'chain');
            }
          }
        }
        if (wasHit && !m._dead) {
          if (st.personalTech && st.personalTech.spikeBleed && !(hasTr(st, 'spike_bleed') || st.branch === 'a')) {
            m.bleedLeft = Math.max(m.bleedLeft || 0, 3); m.bleedDmg = Math.max(m.bleedDmg || 0, st.damage * 0.2); m.bleedBy = by;
          }
          if (hasTr(st, 'spike_bleed')) {
            const dur = st.branch === 'a' ? 3.5 : 3;
            const bDps = st.branch === 'a' ? st.damage * 0.35 : st.damage * 0.2;
            m.bleedLeft = Math.max(m.bleedLeft || 0, dur); m.bleedDmg = Math.max(m.bleedDmg || 0, bDps); m.bleedBy = by;
          }
          if (hasTr(st, 'spike_snare')) m.slowLeft = Math.max(m.slowLeft || 0, 1.2);
          if (hasTr(st, 'spike_corrode')) m.corrodeLeft = Math.max(m.corrodeLeft || 0, 3.5);
          if (hasSyn(st, 'pair_spike_acid')) m.bleedAcidSpread = true;
          if (hasSyn(st, 'pair_spike_hemorrhage') && (m.slowLeft || 0) > 0 && (m.bleedLeft || 0) > 0) m.bleedDmg = Math.max(m.bleedDmg || 0, Math.max(2, Math.round(st.damage * 0.32)));
          if (hasTr(st, 'spike_bounce')) {
            const o = nearestOther(m, 3.0);
            if (o) {
              emitGearFx({ kind: 'split', from: { x: r2(m.x), y: r2(m.y + 0.4), z: r2(m.z) }, to: { x: r2(o.x), y: r2(o.y + 0.4), z: r2(o.z) } });
              applyTowerHit(t, st, o, Math.max(1, Math.round(st.damage * 0.5)), by, true);
              if (hasSyn(st, 'pair_spike_overcharge') && !o._dead) {
                emitGearFx({ kind: 'shock', x: r2(o.x), y: r2(o.y + 0.5), z: r2(o.z) });
                damageMob(by, o, Math.max(1, Math.round(st.damage * 0.4)), false, 0, 'chain');
              }
            }
          }
        }
        if (!m._dead && st.exclusiveSetKey === 'classic') {
          m.rootLeft = Math.max(m.rootLeft || 0, m.boss ? 0.65 : 1.5);
        } else if (!m._dead && st.exclusiveSetKey === 'varA') {
          m.corrodeLeft = Math.max(m.corrodeLeft || 0, 4.0);
          m.corrodeMult = 1.24;
          m.bleedLeft = Math.max(m.bleedLeft || 0, 4.0);
          m.bleedDmg = Math.max(m.bleedDmg || 0, Math.max(2, Math.round(st.damage * 0.35)));
          m.bleedBy = by;
        } else if (!m._dead && (st.exclusiveSetKey === 'varB' || st.exclusiveSetKey === 'hybrid')) {
          const arcPool = mobs.filter((o) => o !== m && !o._dead && !(o.charmedLeft > 0) && Math.hypot(o.x - m.x, o.z - m.z) <= 3.5).slice(0, 2);
          const arcRatio = (st.exclusiveSetKey === 'hybrid' && (m.corrodeLeft || 0) > 0) ? 1.10 : 0.60;
          for (const ao of arcPool) {
            emitGearFx({ kind: 'chain', from: { x: r2(m.x), y: r2(m.y + 0.5), z: r2(m.z) }, to: { x: r2(ao.x), y: r2(ao.y + 0.5), z: r2(ao.z) } });
            applyTowerHit(t, st, ao, Math.max(1, Math.round(st.damage * arcRatio)), by, true);
            if (!ao._dead) {
              ao.slowLeft = Math.max(ao.slowLeft || 0, 1.2);
              if (st.exclusiveSetKey === 'hybrid' && (m.corrodeLeft || 0) > 0) ao.rootLeft = Math.max(ao.rootLeft || 0, 0.9);
            }
          }
        }
        if (!m._dead && st.splitChance > 0 && Math.random() < st.splitChance) {
          applyTowerHit(t, st, m, Math.max(1, Math.round(st.damage * st.splitDmgRatio)), by, true);
        }
      }
      // 🌀 地刺分支 C【彈簧跳板】：將踩中的最多 3 隻怪沿路徑彈回（普通怪 2.2 格、Boss 0.7 格）並短暈 0.7 秒；同一隻怪 5 秒內不會再次被彈飛
      if (st.branch === 'c') {
        const springNow = Date.now();
        const cands = inRange.filter((m) => !m._dead && !m.flying && !((m.springImmuneUntil || 0) > springNow) && canDisplaceMob(m, springNow))
          .sort((a, b) => (b.progress || 0) - (a.progress || 0)).slice(0, 3);
        const bpSpC = brPtOf(st);
        const bDist = 2.2 + ((bpSpC && bpSpC.spikeBounceAdd) || 0);
        for (const sm of cands) {
          sm.springImmuneUntil = springNow + 5000;
          markDisplaced(sm, springNow);
          sm.progress = Math.max(0, (sm.progress || 0) - (sm.boss ? 0.7 : bDist));
          placeMob(sm, -1);
          if (!sm.boss) sm.rootLeft = Math.max(sm.rootLeft || 0, 0.7);
          else sm.slowLeft = Math.max(sm.slowLeft || 0, 0.7);
          emitGearFx({ kind: 'shock', x: r2(sm.x), y: r2(sm.y + 0.4), z: r2(sm.z) });
          if (!sm.boss && bpSpC?.spikeBounceCollide && !((sm._bounceColUntil || 0) > springNow)) {
            const rear = mobs.find((o) => o !== sm && !o._dead && !o.flying && !o.boss && !(o.charmedLeft > 0) && Math.hypot(o.x - sm.x, o.z - sm.z) <= 1.6 && !((o._bounceColUntil || 0) > springNow));
            if (rear) {
              sm._bounceColUntil = springNow + 5000;
              rear._bounceColUntil = springNow + 5000;
              const cDmg = Math.max(1, Math.round(st.damage * 0.45));
              damageMob(by, sm, cDmg, false, 0, 'spikes');
              damageMob(by, rear, cDmg, false, 0, 'spikes');
            }
          }
        }
      }
      // 🪤 地刺分支 D【貪婪捕獸夾】：每 3.5 秒重裝一次，夾住首名踏入的敵人定身 1.8 秒（Boss 0.8 秒）並掛上賞金標記（死亡額外掉金幣）
      if (st.branch === 'd') {
        const trapNow = Date.now();
        if (!((t.trapReadyAt || 0) > trapNow)) {
          const victim = inRange.filter((m) => !m._dead).sort((a, b) => (b.progress || 0) - (a.progress || 0))[0];
          if (victim) {
            const bpSpD = brPtOf(st);
            t.trapReadyAt = trapNow + Math.round(Math.max(2.0, 3.5 - ((bpSpD && bpSpD.spikeTrapCdRed) || 0)) * 1000);
            victim.rootLeft = Math.max(victim.rootLeft || 0, victim.boss ? 0.8 : 1.8);
            const bonus = Math.max(4, Math.round(5 + towerEquivLegacyLevel(t.level || 1) * 1.0)) + ((bpSpD && bpSpD.spikeTrapGoldPlus) ? 1 : 0);
            if (!victim.goldMark || (victim.goldMark.bonus || 0) < bonus) victim.goldMark = { ownerId: t.ownerId, towerId: t.id, cap: 12, bonus };
            emitGearFx({ kind: 'shock', x: r2(victim.x), y: r2(victim.y + 0.4), z: r2(victim.z) });
          }
        }
      }
      // 🌵 地刺分支 B【彈射毒刺】：向 3.2 格內額外彈射 2 根飛刺（可打飛行怪）
      if (st.branch === 'b') {
        const bpSpB = brPtOf(st);
        const dartPool = mobs.filter((m) => !m._dead && !(m.charmedLeft > 0) && Math.hypot(m.x - t.x, m.z - t.z) <= 3.5);
        dartPool.sort((a, b) => (b.flying ? 1 : 0) - (a.flying ? 1 : 0) || b.progress - a.progress);
        const dDmg = Math.max(1, Math.round(st.damage * (0.65 + ((bpSpB && bpSpB.spikeNeedleBonus) || 0))));
        for (const dm of dartPool.slice(0, 2)) {
          emitGearFx({ kind: 'split', from: { x: r2(t.x), y: r2(t.y + 0.4), z: r2(t.z) }, to: { x: r2(dm.x), y: r2(dm.y + 0.7), z: r2(dm.z) } });
          applyTowerHit(t, st, dm, dDmg, by, true);
          if (bpSpB?.spikeNeedleDrop && !dm._dead && !((dm._needleDropCd || 0) > now)) {
            dm._needleDropCd = now + 3000;
            dm.slowLeft = Math.max(dm.slowLeft || 0, 1.0);
          }
        }
      }
      continue;
    }

    let target = null;
    const overkillAware = !!projFlightDef(t.type, t.branch) || t.type === 'sky_cannon';
    const prio = normalizeTargetPriority(t.targetPriority);
    const airPick = prio === 'air' && !TOWER_NO_ANTI_AIR.has(t.type);
    const checkPillarLos = !TOWER_IGNORES_PILLAR_LOS.has(t.type) && game.pillars.length > 0;
    let bestD = Infinity;
    let bestScore = -Infinity;
    let fbTarget = null, fbD = Infinity, fbScore = -Infinity; // Overkill 回退：射程內全部已被預訂打死時用原本目標
    for (const m of mobs) {
      if (m.charmedLeft > 0) continue;
      if (!canTowerHitMob(t, st, m)) continue;
      if (checkPillarLos && isBlockedByPillar(t.x, t.z, m.x, m.z, game.pillars)) continue;
      // 💜 魅惑免疫中的普通怪不會被迷惑塔選為目標（避免浪費射擊）；Boss 不受影響
      if (t.type === 'charm' && !m.boss && (m.charmImmuneLeft || 0) > 0) continue;
      if (t.type === 'charm' && t.branch === 'c' && !m.boss && ((m.fearLeft || 0) > 0 || (m.fearImmuneLeft || 0) > 0)) continue;
      const d = Math.hypot(m.x - t.x, m.z - t.z);
      const effRange = (airPick && isAirMob(m)) ? st.range * 1.15 : st.range;
      if (!st.globalRange && d > effRange) continue;
      // 依 tower.targetPriority 排序：空軍／Boss 優先沒有對應目標時自動回退「最前面」
      const tier = airPick ? (isAirMob(m) ? 1 : 0) : prio === 'boss' ? (isBossPriorityMob(m) ? 1 : 0) : 0;
      const goldUnmarkedBoost = (t.type === 'mg' && t.branch === 'd' && !m.goldMark) ? 1e12 : 0;
      const score = goldUnmarkedBoost + tier * 1e9 + (prio === 'strong' ? (m.hp || 0) * 1e3 : 0) + (m.progress || 0);
      if (!fbTarget || score > fbScore || (score === fbScore && d < fbD)) { fbTarget = m; fbD = d; fbScore = score; }
      // 🛡️ 防浪費火力：已被在途子彈預訂打死的怪，除非沒有其他選擇否則不再選為目標
      if (overkillAware && mobReservedDead(m)) continue;
      if (!target || score > bestScore || (score === bestScore && d < bestD)) { target = m; bestD = d; bestScore = score; }
    }
    if (!target && fbTarget) target = fbTarget;
    const aimCfg = turretAimCfg(t);
    let aimReady = true;
    if (aimCfg) aimReady = updateTurretAim(t, target, dt); // 平時預瞄：冷卻中也持續轉頭追蹤
    else if (target) t.yaw = Math.atan2(target.x - t.x, target.z - t.z);
    t.cd -= (t.frosted ? dt * (1 - FROST_TOWER_SLOW) : dt) * overclockFactor(t) * mapHasteFactor(t);
    if (!target || t.cd > 0) continue;
    // 真實轉頭才開火：尚未轉進容差時不消耗冷卻、不發射，下個 tick 繼續轉
    if (aimCfg && !aimReady) continue;
    let shotCd = (t.auraHasteLeft || 0) > 0 ? Math.max(0.05, +(st.cooldown / 1.12).toFixed(3)) : st.cooldown;
    // 🔫 機槍塔專屬三件套變化（classic 過熱連射 / varA 鎮壓風暴 / varB 曳光齊射 / hybrid 全彈壓制）
    if (t.type === 'mg' && st.exclusiveSet) {
      if (t.rampTargetId === target.id) t.rampStacks = Math.min(10, (t.rampStacks || 0) + 1);
      else { t.rampTargetId = target.id; t.rampStacks = 0; }
      if (st.exclusiveSetKey === 'classic') {
        shotCd = Math.max(0.05, +(shotCd / (1 + t.rampStacks * 0.12)).toFixed(3));
      } else if (st.exclusiveSetKey === 'hybrid' && ((target.markLeft || 0) > 0 || (target.slowLeft || 0) > 0)) {
        shotCd = Math.max(0.05, +(shotCd / 1.45).toFixed(3));
      }
    } else if (t.type === 'mg') { t.rampTargetId = null; t.rampStacks = 0; }
    // 🎯 狙擊雷射塔專屬三件套變化（classic 聚焦升溫 / varA 連環折射 / varB 過載狙擊 / hybrid 蓄能分光）
    let sniperDmgMult = 1;
    const chargeNeed = (t.type === 'sniper' && st.exclusiveSetKey === 'varB') ? 1.8 : 2.5;
    if (t.type === 'sniper' && hasTr(st, 'sniper_charge') && (t.sniperIdle || 0) >= chargeNeed) t._sniperCharged = true;
    else if (t.type === 'sniper') t._sniperCharged = false;
    if (t.type === 'sniper') t.sniperIdle = 0;
    if (t.type === 'sniper' && t._sniperCharged && st.exclusiveSetKey === 'varB') sniperDmgMult *= 1.85;
    if (t.type === 'sniper' && st.exclusiveSetKey === 'classic') {
      if (t.focusTargetId === target.id) t.focusStacks = Math.min(8, (t.focusStacks || 0) + 1);
      else { t.focusTargetId = target.id; t.focusStacks = 0; }
      sniperDmgMult *= (1 + t.focusStacks * 0.25);
    } else if (t.type === 'sniper') { t.focusTargetId = null; t.focusStacks = 0; }
    t.cd = shotCd;
    const muzzleY = t.type === 'ice' ? 3.35 : t.type === 'cannon' ? 2.26 : t.type === 'sniper' ? 2.3 : t.type === 'tesla' ? 3.55 : t.type === 'sky_cannon' ? 3.1 : t.type === 'flamethrower' ? 1.85 : t.type === 'charm' ? 3.2 : 1.75;
    const from = { x: t.x, y: r2(t.y + muzzleY), z: t.z };
    const to = { x: r2(target.x), y: r2(target.y + 0.7), z: r2(target.z) };
    let skyFly = 0;
    if (t.type === 'sky_cannon') {
      // 🛰️ 保留全圖射程，但砲彈有飛行時間：距離越遠落彈越晚（約 0.35～2.0 秒）；sky_fast 縮短 35%
      const dist = Math.hypot(target.x - t.x, target.z - t.z);
      skyFly = Math.min(2.0, 0.35 + dist / 45);
      if (hasTr(st, 'sky_fast')) skyFly *= 0.65;
      if (st.branch === 'b') skyFly *= 0.55;
      if (st.personalTech && st.personalTech.skyFlightRed) skyFly *= (1 - st.personalTech.skyFlightRed);
      skyFly = Math.max(0.25, skyFly);
    }
    const projDef = projFlightDef(t.type, st.branch);
    const projFly = projDef ? projFlightSec(projDef, from, to) : 0;
    emitTowerShot({ towerId: t.id, towerType: t.type, branch: st.branch || null, fly: skyFly ? r2(skyFly) : undefined, flightMs: projDef ? Math.round(projFly * 1000) : (skyFly ? Math.round(skyFly * 1000) : undefined), yaw: r2(t.yaw), from, to, targetId: target.id, splash: st.splash || 0 });
    if (projDef && t.type === 'cannon' && st.branch === 'c') {
      // 散射炮：主目標＋射程內其他地面敵人各自一發，各自依距離飛行後才爆炸
      const cTargets = mobs.filter((m) => !m._dead && !(m.charmedLeft > 0) && Math.hypot(m.x - t.x, m.z - t.z) <= st.range).slice(0, 16); // 方案 C：散射炮也可轟炸飛行怪
      for (const mt of cTargets) {
        const mtTo = { x: r2(mt.x), y: r2(mt.y + 0.7), z: r2(mt.z) };
        const mtFly = mt === target ? projFly : projFlightSec(projDef, from, mtTo);
        if (mt !== target) emitTowerShot({ towerId: t.id, towerType: 'cannon', branch: 'c', flightMs: Math.round(mtFly * 1000), from, to: mtTo, targetId: mt.id, splash: st.splash || 0 });
        launchProjectile({ tid: t.id, type: 'cannon', target: mt, flight: mtFly, aoe: true, expected: st.damage, resolve: () => cannonBlast(t, st, mt, by, from) });
      }
    } else if (projDef) {
      const pTarget = target;
      launchProjectile({ tid: t.id, type: t.type, target: pTarget, flight: projFly, aoe: projIsAoe(t.type, st, pTarget), expected: st.damage,
        resolve: (info) => resolveTowerShotImpact(t, st, def, pTarget, by, from, now, sniperDmgMult, info, skyFly) });
    } else {
    resolveTowerShotImpact(t, st, def, target, by, from, now, sniperDmgMult, null, skyFly);
    }
  }
}

// 命中結算（原本開火當下立即執行的傷害／狀態／連鎖／統計全部移到這裡；飛行子彈在抵達時呼叫）
function resolveTowerShotImpact(t, st, def, target, by, from, now, sniperDmgMult, info, skyFly = 0) {
    if (info && info.deadTarget && info.last) { target.x = info.last.x; target.y = info.last.y; target.z = info.last.z; }
    const to = { x: r2(target.x), y: r2(target.y + 0.7), z: r2(target.z) };
    if (t.type === 'cannon' || t.type === 'sky_cannon') {
      if (t.type === 'sky_cannon') {
        const fly = skyFly > 0 ? skyFly : Math.min(2.0, 0.35 + Math.hypot(target.x - t.x, target.z - t.z) / 45);
        if (skyShells.length < 80) { skyShells.push({ left: fly, x: target.x, z: target.z, tid: t.id, by, st, tgt: target, expected: Math.max(0, st.damage || 0) }); if (!target._dead) target.incomingDmg = (target.incomingDmg || 0) + Math.max(0, st.damage || 0); }
        else resolveSkyImpact(t.id, t, st, target.x, target.z, by);
      } else if (st.branch === 'b') {
        if (!Array.isArray(target.timeBombs)) target.timeBombs = [];
        const bpCb = brPtOf(st);
        const bombObj = { left: Math.max(1.2, 2.5 - ((bpCb && bpCb.cannonFuseRed) || 0)), dmg: Math.round(st.damage * 1.35), splash: st.splash || 3.4, chainBomb: !!(bpCb && bpCb.cannonChainBomb), by };
        if (target.timeBombs.length < 2) {
          target.timeBombs.push(bombObj);
        } else {
          const old = target.timeBombs.shift();
          detonateTimeBomb(old, target.x, target.z);
          target.timeBombs.push(bombObj);
        }
        applyTowerHit(t, st, target, Math.max(1, Math.round(st.damage * 0.25)), by, false);
      } else if (st.branch === 'c') {
        const targets = []; // 20261224e 散射炮已在開火時逐發建立在途子彈
        for (const mt of targets) {
          if (mt !== target) emitTowerShot({ towerId: t.id, towerType: 'cannon', branch: 'c', from, to: { x: r2(mt.x), y: r2(mt.y + 0.7), z: r2(mt.z) }, targetId: mt.id, splash: st.splash || 0 });
          cannonBlast(t, st, mt, by, from);
        }
      } else if (st.branch === 'd') {
        cannonBlast(t, st, target, by, from);
        const nowMs = Date.now();
        const pushList = [target, ...mobs.filter((o) => o !== target && !o._dead && !o.flying && !(o.charmedLeft > 0) && o.islandId === target.islandId && (o.progress || 0) <= (target.progress || 0) && Math.hypot(o.x - target.x, o.z - target.z) <= 3.8).slice(0, 4)];
        const bpCdPush = brPtOf(st);
        const pDist = 1.45 * (1 + ((bpCdPush && bpCdPush.cannonPushPct) || 0));
        for (const pm of pushList) {
          if (pm._dead || pm.boss || pm.flying) continue;
          if (!canDisplaceMob(pm, nowMs)) continue;
          markDisplaced(pm, nowMs);
          pm.progress = Math.max(0, (pm.progress || 0) - pDist);
          placeMob(pm);
          if (bpCdPush?.cannonPushCollide) {
            const rear = mobs.find((o) => o !== pm && !o._dead && !o.boss && !o.flying && !(o.charmedLeft > 0) && Math.hypot(o.x - pm.x, o.z - pm.z) <= 1.5);
            if (rear) applyStagger(rear, 0.3, 4000, true);
          }
        }
      } else {
        // A 線為原版強化，不觸發舊超級大砲特效
        cannonBlast(t, st, target, by, from);
      }
    } else if (t.type === 'flamethrower') {
      const cone = (st.coneAngle || 0.52) * (hasTr(st, 'flame_wide') ? 1.3 : 1);
      const aimX = Math.sin(t.yaw), aimZ = Math.cos(t.yaw);
      for (const m of [...mobs]) {
        if (m.charmedLeft > 0 || m._dead) continue;
        const dx = m.x - t.x, dz = m.z - t.z, dist = Math.hypot(dx, dz);
        if (dist > st.range) continue;
        if (game.pillars.length > 0 && isBlockedByPillar(t.x, t.z, m.x, m.z, game.pillars)) continue;
        const dot = dist > 0.01 ? (dx * aimX + dz * aimZ) / dist : 1;
        if (dist <= 1.8 || Math.acos(Math.max(-1, Math.min(1, dot))) <= cone) {
          let flameDmg = (hasTr(st, 'flame_ignite') && m.burnLeft > 0) ? Math.round(st.damage * 1.2) : st.damage;
          if (st.exclusiveSetKey === 'varA' && (m.oilLeft || 0) > 0) flameDmg = Math.round(flameDmg * 1.30);
          if (hasTr(st, 'flame_oil_pool')) m.oilLeft = Math.max(m.oilLeft || 0, st.exclusiveSetKey === 'varA' ? 4.5 : 3.0);
          if (hasTr(st, 'flame_ash_burst') && !(m.ashTimer > 0)) {
            m.ashTimer = st.exclusiveSetKey === 'varB' ? 1.4 : 2.0;
            const ashRatio = st.exclusiveSetKey === 'hybrid' ? 1.0 : st.exclusiveSetKey === 'varB' ? 0.85 : (hasSyn(st, 'pair_flame_meltdown') ? 1.0 : 0.65);
            m.ashDmg = Math.max(1, Math.round(st.damage * ashRatio));
            m.ashBy = by;
            m.ashRefresh = hasSyn(st, 'pair_flame_meltdown') || st.exclusiveSetKey === 'varB';
            m.ashSpread = st.exclusiveSetKey === 'varB';
            m.ashOilBoom = st.exclusiveSetKey === 'hybrid';
          }
          applyTowerHit(t, st, m, flameDmg, by, false);
          // 🔥 熱浪擊退：classic 三件套保留烈焰擊退；基礎與分支 A 維持原本推力
          const isFlameClassic = st.exclusiveSetKey === 'classic';
          const kbCdMs = isFlameClassic ? 1200 : (st.branch === 'a' ? 1500 : 2200);
          if (!m._dead && !((m.flameKbCd || 0) > now) && canDisplaceMob(m, now) && (!m.boss || isFlameClassic)) {
            markDisplaced(m, now);
            m.flameKbCd = now + kbCdMs;
            const push = m.boss ? 0.1 : (st.branch === 'a' ? 0.55 : (isFlameClassic ? 0.4 : 0.22));
            m.progress = Math.max(0, (m.progress || 0) - push);
            if (!m.flying) { placeMob(m); m.flameKnockedUntil = now + 2500; }
            if (isFlameClassic || st.branch === 'a') m.slowLeft = Math.max(m.slowLeft || 0, 1.4);
          }
          if (!m._dead) {
            m.burnLeft = Math.max(m.burnLeft || 0, st.burnDur || 3.0);
            m.burnDmg = Math.max(m.burnDmg || 0, st.burnDmg || 3);
            m.burnBy = by; m.burnCannon = false;
          }
        }
      }
      if (st.branch === 'c') {
        for (const m of mobs) {
          if (!m._dead && !(m.charmedLeft > 0) && Math.hypot(m.x - t.x, m.z - t.z) <= st.range) {
            m.armorBreakLeft = Math.max(m.armorBreakLeft || 0, 3.0);
            if (m.shield > 0) damageMob(by, m, Math.round(st.damage * 0.8), false, 0, 'blue_plasma');
          }
        }
      } else if (st.branch === 'd') {
        t.oilCycle = ((t.oilCycle || 0) % 4) + 1;
        if (t.oilCycle < 4) {
          for (const m of mobs) {
            if (!m._dead && !(m.charmedLeft > 0) && Math.hypot(m.x - t.x, m.z - t.z) <= st.range) {
              m.oilStacks = Math.min(3, (m.oilStacks || 0) + 1);
              m.slowLeft = Math.max(m.slowLeft || 0, 2.0);
            }
          }
        } else {
          for (const m of [...mobs]) {
            if (!m._dead && (m.oilStacks || 0) > 0 && Math.hypot(m.x - t.x, m.z - t.z) <= st.range + 2.0) {
              const bpFd = brPtOf(st);
              const boomDmg = Math.round(st.damage * (0.55 + 0.25 * m.oilStacks) * (1 + ((bpFd && bpFd.flameOilBurstPct) || 0)));
              m.oilStacks = 0;
              m.burnLeft = Math.max(m.burnLeft || 0, 3.0);
              m.burnDmg = Math.max(m.burnDmg || 0, st.burnDmg || 3);
              m.burnBy = by; m.burnCannon = false;
              emitGearFx({ kind: 'shock', x: r2(m.x), y: r2(m.y + 0.6), z: r2(m.z) });
              damageMob(by, m, boomDmg, false, 0, 'explosion');
              if (bpFd && bpFd.flameOilEmber && burnZones.length < 28) { burnZones.push({ towerId: t.id, x: m.x, z: m.z, r: 1.8, left: 2.0, tickCd: 0.4, dps: Math.max(1, st.damage * 0.15), by, isSpread: true }); }
            }
          }
        }
      }
      if (st.branch === 'b') {
        t.flameShotCount = (t.flameShotCount || 0) + 1;
        if (t.flameShotCount % 4 === 0 && target && burnZones.length < 24) {
          const bpFb = brPtOf(st);
          const fdx = target.x - t.x, fdz = target.z - t.z, fd = Math.hypot(fdx, fdz) || 1;
          burnZones.push({ towerId: t.id, x: target.x, z: target.z, r: 2.3, left: 3.0 + ((bpFb && bpFb.flameScorchDurAdd) || 0), tickCd: 0.25, dps: Math.max(2, st.burnDmg * 1.4), by, spread: !!(bpFb && bpFb.flameScorchSpread), dx: fdx / fd, dz: fdz / fd });
          emitGearFx({ kind: 'shock', x: r2(target.x), y: r2(target.y + 0.4), z: r2(target.z) });
        }
      }
    } else if (t.type === 'charm') {
      if (st.branch === 'c') {
        applyTowerHit(t, st, target, st.damage * (target.boss ? 2.5 : 1.6), by, false);
        if (!target._dead) {
          target.psychicLeft = Math.max(target.psychicLeft || 0, 2.5);
          if (target.boss) target.slowLeft = Math.max(target.slowLeft || 0, 1.8);
          if (!target.boss && (target.fearImmuneLeft || 0) <= 0) {
            const bpCc = brPtOf(st);
            target.fearLeft = 1.8;
            target._fearImmRed = (bpCc && bpCc.charmFearImmRed) || 0;
            target._fearVulnOnEnd = !!(bpCc && bpCc.charmFearVuln);
            emitGearFx({ kind: 'shock', x: r2(target.x), y: r2(target.y + 0.9), z: r2(target.z) });
          }
        }
      } else if (st.branch === 'd') {
        applyTowerHit(t, st, target, st.damage * (target.boss ? 2.5 : 1.15), by, false);
        if (!target._dead) {
          target.soulMarkLeft = 5.0;
          target.psychicLeft = Math.max(target.psychicLeft || 0, 3.0);
          const bpCd = brPtOf(st);
          target.soulMark = { towerId: t.id, ownerId: t.ownerId, dmg: Math.max(12, Math.round(st.damage * 1.1)), hp: Math.max(60, Math.round(st.damage * 4.5)), level: t.level || 5, durAdd: (bpCd && bpCd.charmGhostDurAdd) || 0, ghostPop: !!(bpCd && bpCd.charmGhostPop) };
        }
      } else if (target.boss) {
        target.slowLeft = Math.max(target.slowLeft || 0, 2.0);
        applyTowerHit(t, st, target, st.damage * (st.branch === 'a' ? 4 : 3), by, false);
      } else {
        applyTowerHit(t, st, target, st.damage, by, false);
        if (!target._dead && !((target.charmImmuneLeft || 0) > 0)) {
          const cDur = (st.charmDur || 4.5) + (hasTr(st, 'charm_long') ? 1.2 : 0) + (hasSyn(st, 'pair_charm_legion') ? 0.8 : 0);
          target.charmedLeft = cDur;
          target.charmRage = hasTr(st, 'charm_rage') || st.branch === 'a';
          target.charmDrain = hasTr(st, 'charm_drain');
          target.charmedBy = by;
          if (t && t.aceCore && t.aceCore.towerType === 'charm') target.aceCharmShield = true;
          target.ptCharmDrainMult = 1 + ((st.personalTech && st.personalTech.charmDrain) || 0);
          target.ptCharmVuln = (st.personalTech && st.personalTech.charmVuln) || 0;
          target.charmedDmgMult = (1 + 0.18 * (towerEquivLegacyLevel(t.level || 1) - 1) + (st.synergies.includes('exclusive_set') ? 0.35 : 0) + (hasSyn(st, 'pair_charm_legion') ? 0.30 : 0)) * (st.branch === 'a' ? 1.40 : 1);
          const charmTauntOn = true; // 💜 20261228a 魅惑路障改為基礎內建，不再需要三件套
          if (hasTr(st, 'charm_detonate')) { target.charmDetonateDmg = Math.max(1, Math.round(st.damage * (st.exclusiveSetKey === 'varB' ? 1.2 : 1.1))); target.charmDetonateR = st.exclusiveSetKey === 'varB' ? 3.2 : 2.5; target.charmDetonateBy = by; target.charmVamp = hasSyn(st, 'pair_charm_vamp'); }
          if (st.exclusiveSetKey === 'varB') { target.charmVulnLeft = Math.max(target.charmVulnLeft || 0, cDur); target.charmVulnMult = 1.18; }
          if (st.exclusiveSetKey === 'varA') {
            for (const o of mobs) if (o !== target && !o._dead && !(o.charmedLeft > 0) && Math.hypot(o.x - target.x, o.z - target.z) <= 2.8) o.slowLeft = Math.max(o.slowLeft || 0, 1.5);
          }
          if (st.personalTech && st.personalTech.splash && t.type === 'charm') { // 🌫️ 科技樹【毒霧蔓延】：附近敵人被毒霧緩速並受傷
            const pr = st.splash || 1.5;
            for (const o of [...mobs]) if (o !== target && !o._dead && !(o.charmedLeft > 0) && Math.hypot(o.x - target.x, o.z - target.z) <= pr) {
              o.slowLeft = Math.max(o.slowLeft || 0, 1.2);
              applyTowerHit(t, st, o, Math.max(1, Math.round(st.damage * 0.35)), by, true);
            }
          }
          if (st.exclusiveSetKey === 'hybrid') target.charmCurseOnHit = true;
          const splitChanceCharm = st.exclusiveSetKey === 'varA' ? 0.60 : (hasSyn(st, 'pair_charm_horde') ? 0.48 : 0.30);
          if (hasTr(st, 'charm_split') && Math.random() < splitChanceCharm) {
            let c2 = null, c2d = Infinity;
            for (const o of mobs) { if (o === target || o._dead || o.charmedLeft > 0 || (o.charmImmuneLeft || 0) > 0) continue; const dd = Math.hypot(o.x - target.x, o.z - target.z); if (dd <= 3.0 && dd < c2d) { c2d = dd; c2 = o; } }
            if (c2 && !c2.boss) {
              c2.charmedLeft = cDur; c2.charmRage = target.charmRage; c2.charmDrain = target.charmDrain; c2.charmedBy = by;
              c2.charmedDmgMult = target.charmedDmgMult; c2.charmedTaunt = charmTauntOn; c2.charmCurseOnHit = target.charmCurseOnHit;
              if (hasTr(st, 'charm_detonate')) { c2.charmDetonateDmg = target.charmDetonateDmg; c2.charmDetonateR = target.charmDetonateR; c2.charmDetonateBy = by; c2.charmVamp = target.charmVamp; }
              emitGearFx({ kind: 'charm_hit', to: { x: r2(c2.x), y: r2(c2.y + 0.8), z: r2(c2.z) } });
            }
          }
          target.charmAtkCd = st.branch === 'a' ? 0.16 : 0.25;
          target.blockedBySoldier = false;
          target.blockedByPlayer = 0;
          target.charmedTaunt = charmTauntOn;
          target.attackingPlayer = false;
        }
      }
      if (st.branch === 'b') {
        const bpCb = brPtOf(st);
        const wRad = 3.5 + ((bpCb && bpCb.charmWaveRadAdd) || 0);
        emitGearFx({ kind: 'charm_hit', to: { x: r2(target.x), y: r2(target.y + 0.8), z: r2(target.z) } });
        for (const o of [...mobs]) {
          if (o._dead || o.charmedLeft > 0) continue;
          if (Math.hypot(o.x - target.x, o.z - target.z) <= wRad) {
            o.slowLeft = Math.max(o.slowLeft || 0, 2.0);
            o.psychicLeft = Math.max(o.psychicLeft || 0, 3.5);
            markMob(o, 0.20, 3.5);
            if (bpCb && bpCb.charmWaveEcho) damageMob(by, o, Math.max(1, Math.round(st.damage * 0.30)), false, 0, 'charm');
          }
        }
      }
    } else if (t.type === 'ice') {
      if (st.exclusiveSetKey === 'classic') { target.iceShatterDmg = Math.max(target.iceShatterDmg || 0, Math.round(st.damage * 1.4)); target.iceShatterBy = by; }
      const wasFrozen = target.freezeLeft > 0;
      t.iceShotCount = (t.iceShotCount || 0) + 1;
      const isIceVarB = st.exclusiveSetKey === 'varB' && isSlowedOrFrozen(target) && (t.iceShotCount % 3 === 0);
      applyTowerHit(t, st, target, isIceVarB ? Math.round(st.damage * 1.65) : st.damage, by, false);
      if (isIceVarB && !target._dead) target.freezeLeft = Math.max(target.freezeLeft || 0, (target.freezeLeft || 0) + 0.8);
      if (st.exclusiveSetKey === 'hybrid' && (target._dead || (target.maxHp > 0 && target.hp / target.maxHp <= 0.40))) {
        emitGearFx({ kind: 'shock', x: r2(target.x), y: r2(target.y + 0.6), z: r2(target.z) });
        for (const o of [...mobs]) {
          if (o === target || o._dead || o.charmedLeft > 0) continue;
          if (Math.hypot(o.x - target.x, o.z - target.z) <= 3.0) {
            applyTowerHit(t, st, o, Math.max(1, Math.round(st.damage * 1.10)), by, true);
            if (!o._dead) o.freezeLeft = Math.max(o.freezeLeft || 0, 1.0);
          }
        }
      }
      const iceOwner = players.get(t.ownerId);
      const iceSlowT = st.branch === 'c' ? 0 : (st.slowTime || def.slowTime);
      if (st.branch === 'c') {
        const bpIc = brPtOf(st);
        if (!target._dead) {
          target.weakpointLeft = Math.max(target.weakpointLeft || 0, 4.0);
          target.weakpointCritBonus = 0.18 + ((bpIc && bpIc.iceWeakCritAdd) || 0);
          if (bpIc && bpIc.iceWeakCritSplash) target.weakpointSplash = true;
        }
      } else {
        target.slowLeft = Math.max(target.slowLeft || 0, iceSlowT);
        target.chillLeft = Math.max(target.chillLeft || 0, iceSlowT);
        if (iceOwner) incTowerBranchStat(iceOwner, 'ice', 'slows', 1);
        if (st.branch === 'b' && brPtOf(st)?.iceRingRipple && !((t._iceRippleUntil || 0) > now)) {
          t._iceRippleUntil = now + 7000;
          const rr = (st.splash || 3.6) + 1.4;
          for (const o of mobs) if (!o._dead && !(o.charmedLeft > 0) && Math.hypot(o.x - target.x, o.z - target.z) <= rr) o.slowLeft = Math.max(o.slowLeft || 0, 1.0);
        }
        if (false && st.branch === 'a' && !target._dead) {
          target.iceStacks = (target.iceStacks || 0) + 1;
          if (target.iceStacks >= 4 && (target.freezeImmuneUntil || 0) <= now) {
            target.iceStacks = 0;
            target.freezeLeft = Math.max(target.freezeLeft || 0, target.boss ? 1.5 : 2.2);
            target.freezeImmuneUntil = now + (target.boss ? 5000 : 3500);
            emitGearFx({ kind: 'shock', x: r2(target.x), y: r2(target.y + 0.8), z: r2(target.z) });
          }
        }
      }
      if (hasTr(st, 'ice_deep') && target.freezeLeft > 0) target.deepFreeze = true;
      if (hasTr(st, 'ice_chill_zone')) {
        const czR = st.exclusiveSetKey === 'varA' ? 3.2 : 2.2;
        const czT = st.exclusiveSetKey === 'varA' ? 3.5 : 2.0;
        for (const o of [...mobs]) if (!o._dead && !(o.charmedLeft > 0) && Math.hypot(o.x - target.x, o.z - target.z) <= czR) {
          o.slowLeft = Math.max(o.slowLeft || 0, czT); o.chillLeft = Math.max(o.chillLeft || 0, czT);
          if (st.exclusiveSetKey === 'varA') applyTowerHit(t, st, o, Math.max(1, Math.round(st.damage * 0.25)), by, true);
        }
      }
      if (hasTr(st, 'ice_spread') && (target.slowLeft > 0)) {
        const whiteout = hasSyn(st, 'pair_ice_whiteout');
        const sprR = whiteout ? 4.2 : 3.0;
        for (const o of mobs) {
          if (o === target || o._dead || o.charmedLeft > 0) continue;
          if (Math.hypot(o.x - target.x, o.z - target.z) <= sprR) {
            o.slowLeft = Math.max(o.slowLeft || 0, 1.5); o.chillLeft = Math.max(o.chillLeft || 0, 1.5);
            if (whiteout) markMob(o, 0.12, 2.5);
          }
        }
      }
      if (wasFrozen && hasTr(st, 'ice_shard')) {
        const o = nearestOther(target, 4.0);
        if (o) { emitGearFx({ kind: 'split', from: { x: r2(target.x), y: r2(target.y + 0.8), z: r2(target.z) }, to: { x: r2(o.x), y: r2(o.y + 0.8), z: r2(o.z) } }); applyTowerHit(t, st, o, Math.max(1, Math.round(st.damage * 0.6)), by, true); if (!o._dead) { o.slowLeft = Math.max(o.slowLeft || 0, 1.5); o.chillLeft = Math.max(o.chillLeft || 0, 1.5); } }
      }
      if (st.splash > 0) {
        const spDmg = Math.max(1, Math.round(st.damage * (st.branch === 'b' ? 0.65 : 0.55)));
        for (const m of [...mobs]) {
          if (m !== target && !m._dead && Math.hypot(m.x - target.x, m.z - target.z) <= st.splash) {
            m.slowLeft = Math.max(m.slowLeft || 0, iceSlowT * 0.8);
            m.chillLeft = Math.max(m.chillLeft || 0, iceSlowT * 0.8);
            applyTowerHit(t, st, m, spDmg, by, true);
          }
        }
      }
    } else if (t.type === 'tesla') {
      // ⚡ 磁暴雷電塔：命中主目標並麻痺，天生電弧彈跳連鎖 3 名敵人
      const triggerOverload = (m) => {
        if (!m || m._dead || !((m.burnLeft || 0) > 0 || (m.oilStacks || 0) > 0) || !canTriggerCombo(m, 'overload', 2000, now)) return;
        const auraOnOv = auraComboBoost(t);
        const ovBase = Math.max(5, Math.round(st.damage * 1.15 * (auraOnOv ? 1 + AURA_COMBO_BONUS : 1)));
        let totalOvDmg = 0;
        for (const o of [...mobs]) {
          if (o._dead || o.charmedLeft > 0) continue;
          if (Math.hypot(o.x - m.x, o.z - m.z) <= 3.3) {
            const ovDmg = o.boss ? Math.min(ovBase, Math.max(6, Math.round(o.maxHp * 0.16))) : ovBase;
            damageMob(by, o, ovDmg, true, 0, 'chain');
            totalOvDmg += ovDmg;
            if (!o._dead) { o.slowLeft = Math.max(o.slowLeft || 0, 1.0); o.electroLeft = Math.max(o.electroLeft || 0, 2.0); }
          }
        }
        emitComboFx('overload', comboLabelOf('超載引爆!', auraOnOv), '#fb923c', m.x, m.y + 1.6, m.z, totalOvDmg || ovBase, auraOnOv);
        emitGearFx({ kind: 'shock', x: r2(m.x), y: r2(m.y + 0.8), z: r2(m.z) });
      };
      applyTowerHit(t, st, target, st.damage, by, false);
      if (!target._dead) {
        target.slowLeft = Math.max(target.slowLeft || 0, def.paralyze || 0.6);
        target.electroLeft = Math.max(target.electroLeft || 0, 2.5);
        if (hasTr(st, 'tesla_static') || st.branch === 'a') target.staticLeft = 3;
        triggerOverload(target);
      }
      if (st.branch === 'c') {
        target.rootLeft = Math.max(target.rootLeft || 0, target.boss ? 0.45 : 1.0);
        if (brPtOf(st)?.teslaPillarAftershock && !((target._teslaVulnCd || 0) > now)) { target.teslaVulnLeft = Math.max(target.teslaVulnLeft || 0, 2.5); target._teslaVulnCd = now + 4000; }
        emitGearFx({ kind: 'orbital', branch: 'c', splash: 2.8, sub: false, from: { x: r2(target.x), y: r2(FLOOR_Y + 12), z: r2(target.z) }, to: { x: r2(target.x), y: r2(target.y + 0.5), z: r2(target.z) } });
        for (const o of [...mobs]) if (!o._dead && Math.hypot(o.x - target.x, o.z - target.z) <= 3.2) { o.staticLeft = Math.max(o.staticLeft || 0, 3.5); o.electroLeft = Math.max(o.electroLeft || 0, 2.5); triggerOverload(o); }
      } else if (st.branch === 'd') {
        emitGearFx({ kind: 'shock', x: r2(t.x), y: r2(t.y + 1.4), z: r2(t.z) });
        for (const o of [...mobs]) {
          if (o._dead || o.charmedLeft > 0) continue;
          if (Math.hypot(o.x - t.x, o.z - t.z) <= st.range) {
            const bpTd = brPtOf(st);
            if (o.shield > 0) o.shield = Math.max(0, o.shield - Math.round(st.damage * 4.5 * (1 + ((bpTd && bpTd.teslaEmpShieldPct) || 0))));
            o.silenceLeft = Math.max(o.silenceLeft || 0, 2.0);
            if (bpTd && bpTd.teslaEmpAfterSlow && o.flying) o._empAfterSlow = true;
            o.electroLeft = Math.max(o.electroLeft || 0, 2.5);
            if (o.flying) o.slowLeft = Math.max(o.slowLeft || 0, 3.0);
            triggerOverload(o);
          }
        }
      }
      const tesOw = players.get(t.ownerId);
      if (tesOw) incTowerBranchStat(tesOw, 'tesla', 'chains', Math.max(1, (def.chainJumps || 3)));
      const jumps = (def.chainJumps || 3) + (st.synergies.includes('storm_chain') ? 2 : 0) + (hasTr(st, 'tesla_extra') ? 1 : 0) + (hasSyn(st, 'pair_tesla_chainstorm') ? 1 : 0) + (t.aceCore && t.aceCore.towerType === 'tesla' ? 2 : 0);
      if (hasTr(st, 'tesla_nova')) {
        target.teslaNovaDmg = Math.max(target.teslaNovaDmg || 0, Math.round(st.damage * (st.exclusiveSetKey === 'varB' ? 0.95 : 0.75)));
        target.teslaNovaR = st.exclusiveSetKey === 'varB' ? 3.2 : 2.6;
        target.teslaNovaBy = by;
        if (hasSyn(st, 'pair_tesla_detonate')) target.teslaNovaChain = true;
      }
      const forkChance = st.exclusiveSetKey === 'varA' ? 0.65 : 0.35;
      if (hasTr(st, 'tesla_fork') && Math.random() < forkChance) {
        const fMult = hasSyn(st, 'pair_tesla_matrix') ? 0.65 : 0.50;
        const forkMax = st.exclusiveSetKey === 'varA' ? 3 : 2;
        const forkTargets = mobs.filter((m) => m !== target && !m._dead && !(m.charmedLeft > 0) && Math.hypot(m.x - target.x, m.z - target.z) <= 5.5).slice(0, forkMax);
        for (const fm of forkTargets) {
          emitGearFx({ kind: 'chain', from: { x: r2(target.x), y: r2(target.y + 1), z: r2(target.z) }, to: { x: r2(fm.x), y: r2(fm.y + 1), z: r2(fm.z) } });
          applyTowerHit(t, st, fm, Math.max(1, Math.round(st.damage * fMult)), by, true);
          if (!fm._dead && hasSyn(st, 'pair_tesla_matrix')) fm.slowLeft = Math.max(fm.slowLeft || 0, 0.8);
        }
        if (st.exclusiveSetKey === 'hybrid') {
          emitGearFx({ kind: 'shock', x: r2(target.x), y: r2(target.y + 0.8), z: r2(target.z) });
          for (const hm of [...mobs]) if (hm !== target && !hm._dead && !(hm.charmedLeft > 0) && Math.hypot(hm.x - target.x, hm.z - target.z) <= 2.4) {
            applyTowerHit(t, st, hm, Math.max(1, Math.round(st.damage * 0.55)), by, true);
            if (!hm._dead) hm.staticLeft = Math.max(hm.staticLeft || 0, 3.0);
          }
        }
      }
      const jumpRange = st.branch === 'a' ? 7.5 : 6.0;
      const hitSet = new Set([target]);
      let fromM = target;
      let ratio = (def.chainRatio || 0.72) * (1 + ((st.personalTech && st.personalTech.chainDmg) || 0));
      for (let j = 0; j < jumps; j++) {
        let best = null, bd = Infinity;
        for (const m of mobs) {
          if (hitSet.has(m) || m._dead) continue;
          const d = Math.hypot(m.x - fromM.x, m.z - fromM.z);
          if (d <= jumpRange && d < bd) { bd = d; best = m; }
        }
        if (!best) break;
        hitSet.add(best);
        emitGearFx({ kind: 'tesla', from: { x: r2(fromM.x), y: r2(fromM.y + 1.0), z: r2(fromM.z) }, to: { x: r2(best.x), y: r2(best.y + 1.0), z: r2(best.z) } });
        const lastBonus = (j === jumps - 1 && st.personalTech && st.personalTech.teslaLastChainDmg) ? (1 + st.personalTech.teslaLastChainDmg) : 1;
        applyTowerHit(t, st, best, Math.max(1, Math.round(st.damage * ratio * lastBonus)), by, true);
        if (!best._dead) {
          if (hasTr(st, 'tesla_static') || st.branch === 'a') best.staticLeft = 3;
          best.slowLeft = Math.max(best.slowLeft || 0, def.paralyze || 0.6);
          best.electroLeft = Math.max(best.electroLeft || 0, 2.5);
          triggerOverload(best);
        }
        fromM = best;
        ratio *= 0.9;
      }
      // ⚡ 磁暴雷電塔專屬三件套（8.A）或分支 B【磁暴電場】：生成持續靜電場
      if (hasTr(st, 'tesla_overload') && fromM && !fromM._dead) fromM.slowLeft = Math.max(fromM.slowLeft || 0, 1.5);
      if (st.branch === 'b' && target) {
        if (electricFields.length >= 16) electricFields.shift();
        const bpTb = brPtOf(st);
        electricFields.push({ x: target.x, y: FLOOR_Y + 0.2, z: target.z, radius: 2.8, left: 2.5 + ((bpTb && bpTb.teslaFieldDurAdd) || 0), tickCd: 0.4, dps: Math.max(3, Math.round(st.damage * 0.18)), shortDmg: bpTb && bpTb.teslaFieldShort ? Math.max(4, Math.round(st.damage * 0.40)) : 0, by });
      }
      if (st.exclusiveSetKey === 'classic' && fromM) {
        if (electricFields.length >= 16) electricFields.shift();
        electricFields.push({ x: fromM.x, y: FLOOR_Y + 0.2, z: fromM.z, radius: 3.4, left: 3.5, tickCd: 0.35, dps: Math.max(4, Math.round(st.damage * 0.45)), by });
      }
    } else {
      let baseHitDmg = t.type === 'sniper' ? Math.round(st.damage * sniperDmgMult) : st.damage;
      if (false && t.type === 'mg' && st.branch === 'a') {
        if (t.gatlingTargetId === target.id) {
          t.gatlingStacks = Math.min(12, (t.gatlingStacks || 0) + 1);
          const ramp = Math.min(1.8, 1 + t.gatlingStacks * 0.10); // 方案 C：最高 1.8x
          t.cd = Math.max(0.05, st.cooldown / ramp);
        } else {
          t.gatlingTargetId = target.id;
          t.gatlingStacks = 0;
          t.cd = st.cooldown + 0.14;
        }
      }
      if (t.type === 'mg' && st.branch === 'b') {
        const bpMb = brPtOf(st);
        const needShots = Math.max(4, 6 - ((bpMb && bpMb.mgSuppressNeedRed) || 0));
        const supRad = 2.8 * (1 + ((bpMb && bpMb.mgSuppressRadPct) || 0));
        if (t.suppressTargetId === target.id) t.suppressCount = (t.suppressCount || 0) + 1;
        else { t.suppressTargetId = target.id; t.suppressCount = 1; }
        if (t.suppressCount >= needShots) {
          t.suppressCount = 0;
          emitGearFx({ kind: 'shock', x: r2(target.x), y: r2(target.y + 0.8), z: r2(target.z) });
          for (const om of mobs) {
            if (om._dead || om.charmedLeft > 0) continue;
            if (Math.hypot(om.x - target.x, om.z - target.z) <= supRad) {
              om.silenceLeft = Math.max(om.silenceLeft || 0, om.boss ? 2.5 : 3.0);
              if (bpMb && bpMb.mgSilenceEcho && !om.boss) om._mgEchoOnEnd = true;
              if (om.boss) {
                if ((om.suppressImmuneUntil || 0) <= now) { om.slowLeft = Math.max(om.slowLeft || 0, 2.0); om.suppressImmuneUntil = now + 4000; }
              } else {
                om.rootLeft = Math.max(om.rootLeft || 0, 1.6);
              }
            }
          }
        }
      }
      if (t.type === 'mg' && st.branch === 'd' && !target.goldMark) {
        const bpMd = brPtOf(st);
        const bonus = Math.max(3, Math.round(3 + towerEquivLegacyLevel(t.level || 1) * 0.8)) + ((bpMd && bpMd.mgBountyBonus) || 0);
        target.goldMark = { ownerId: t.ownerId, towerId: t.id, cap: 18, bonus };
      }
      if (t.type === 'sniper' && st.branch === 'c') {
        const bpSc = brPtOf(st);
        const maxCap = 2.1 + ((bpSc && bpSc.sniperPrismCapAdd) || 0);
        if (t.prismTargetId === target.id) t.prismStacks = Math.min(12, (t.prismStacks || 0) + 1);
        else { t.prismTargetId = target.id; t.prismStacks = 0; }
        const pMult = Math.min(maxCap, 1 + t.prismStacks * 0.125);
        baseHitDmg = Math.round(baseHitDmg * pMult);
        if (bpSc?.sniperPrismRefract && pMult >= maxCap - 0.01) {
          const adj = mobs.find((o) => o !== target && !o._dead && !(o.charmedLeft > 0) && Math.hypot(o.x - target.x, o.z - target.z) <= 2.6);
          if (adj) applyTowerHit(t, st, adj, Math.max(1, Math.round(baseHitDmg * 0.30)), by, true);
        }
      }
      if (t.type === 'sniper' && st.branch === 'd') {
        const bpSd = brPtOf(st);
        target.reconLeft = Math.max(target.reconLeft || 0, 4.0 + ((bpSd && bpSd.sniperLockDurAdd) || 0));
        if (bpSd && bpSd.sniperOrbitalSplash) target.reconSplash = true;
        target.reconBy = by;
        target.reconDmg = baseHitDmg;
      }
      if (t.type === 'sniper' && st.branch === 'b' && (target.boss || (target.maxHp > 0 && target.hp / target.maxHp <= 0.40))) baseHitDmg = Math.round(baseHitDmg * (1.45 + ((brPtOf(st)?.sniperExecBonus) || 0)));
      // ⚡🎯 組合效果【導電狙殺】：感電中的敵人被狙擊雷射塔命中
      const snipeConduct = t.type === 'sniper' && ((target.electroLeft || 0) > 0 || (target.staticLeft || 0) > 0) && canTriggerCombo(target, 'conductive_snipe', 2000, now);
      const auraOnSn = snipeConduct && auraComboBoost(t);
      const prevSnipeDmg = baseHitDmg;
      if (snipeConduct) baseHitDmg = Math.round(baseHitDmg * boostComboBonus(1.35, auraOnSn));
      applyTowerHit(t, st, target, baseHitDmg, by, false);
      if (snipeConduct) {
        const arcMult = 0.40 * (auraOnSn ? 1 + AURA_COMBO_BONUS : 1);
        const estComboDmg = Math.max(3, (baseHitDmg - prevSnipeDmg) + Math.round(baseHitDmg * arcMult * 2));
        emitComboFx('conductive_snipe', comboLabelOf('導電狙殺!', auraOnSn), '#22d3ee', target.x, target.y + 1.6, target.z, estComboDmg, auraOnSn);
        chainLightning(t, st, target, baseHitDmg, by, 3, arcMult);
      }
      // 🔫 機槍塔三件套 varA（鎮壓風暴）/ varB（曳光齊射）/ hybrid（全彈壓制）
      if (t.type === 'mg' && st.exclusiveSetKey === 'varA' && (t.rampStacks || 0) >= 2 && !target._dead) {
        for (const o of [...mobs]) if (o !== target && !o._dead && !(o.charmedLeft > 0) && Math.hypot(o.x - target.x, o.z - target.z) <= 2.5) {
          applyTowerHit(t, st, o, Math.max(1, Math.round(st.damage * 0.35)), by, true);
          if (!o._dead) o.slowLeft = Math.max(o.slowLeft || 0, 1.2);
        }
      } else if (t.type === 'mg' && st.exclusiveSetKey === 'varB') {
        t.mgTracerBurst = (t.mgTracerBurst || 0) + 1;
        if (t.mgTracerBurst % 4 === 0) {
          const pool = mobs.filter((o) => !o._dead && !(o.charmedLeft > 0) && Math.hypot(o.x - t.x, o.z - t.z) <= st.range + 2);
          pool.sort((a, b) => ((b.markLeft || 0) > 0 ? 1 : 0) - ((a.markLeft || 0) > 0 ? 1 : 0) || a.hp - b.hp);
          const pick = pool[0];
          if (pick) {
            emitGearFx({ kind: 'split', from, to: { x: r2(pick.x), y: r2(pick.y + 0.8), z: r2(pick.z) } });
            applyTowerHit(t, st, pick, Math.max(1, Math.round(st.damage * 0.85)), by, true);
            if (!pick._dead) markMob(pick, 0.10, 2.0);
          }
        }
      } else if (t.type === 'mg' && st.exclusiveSetKey === 'hybrid' && ((target.markLeft || 0) > 0 || (target.slowLeft || 0) > 0)) {
        for (const o of [...mobs]) if (o !== target && !o._dead && !(o.charmedLeft > 0) && Math.hypot(o.x - target.x, o.z - target.z) <= 2.2) {
          applyTowerHit(t, st, o, Math.max(1, Math.round(st.damage * 0.20)), by, true);
        }
      }
      // 🎯 狙擊雷射塔三件套 varA（連環折射）/ hybrid（蓄能分光）
      if (t.type === 'sniper' && st.exclusiveSetKey === 'varA' && (target._dead || Math.random() < 0.60)) {
        const ric = mobs.filter((o) => o !== target && !o._dead && !(o.charmedLeft > 0) && Math.hypot(o.x - target.x, o.z - target.z) <= 7.0).sort((a, b) => b.hp - a.hp)[0];
        if (ric) {
          emitGearFx({ kind: 'split', from: { x: r2(target.x), y: r2(target.y + 0.8), z: r2(target.z) }, to: { x: r2(ric.x), y: r2(ric.y + 0.8), z: r2(ric.z) } });
          applyTowerHit(t, st, ric, Math.max(1, Math.round(baseHitDmg * (target._dead ? 0.85 : 0.65))), by, true);
        }
      } else if (t.type === 'sniper' && st.exclusiveSetKey === 'hybrid' && t._sniperCharged) {
        const rics = mobs.filter((o) => o !== target && !o._dead && !(o.charmedLeft > 0) && Math.hypot(o.x - target.x, o.z - target.z) <= 7.0).slice(0, 2);
        for (const ric of rics) {
          emitGearFx({ kind: 'split', from: { x: r2(target.x), y: r2(target.y + 0.8), z: r2(target.z) }, to: { x: r2(ric.x), y: r2(ric.y + 0.8), z: r2(ric.z) } });
          applyTowerHit(t, st, ric, Math.max(1, Math.round(baseHitDmg * 0.70)), by, true);
        }
      }
      // ❄️🔫 組合效果【脆冰連射】：機槍塔連擊寒冰減速／凍結／破綻敵人第 5 發擊碎冰層
      if (t.type === 'mg' && !target._dead && (isSlowedOrFrozen(target) || (target.weakpointLeft || 0) > 0)) {
        target.mgIceHits = (target.mgIceHits || 0) + 1;
        if (target.mgIceHits >= 5 && canTriggerCombo(target, 'brittle_barrage', 1800, now)) {
          target.mgIceHits = 0;
          const auraOnBr = auraComboBoost(t);
          const shatterDmg = Math.max(4, Math.round(st.damage * 2.1 * (auraOnBr ? 1 + AURA_COMBO_BONUS : 1)));
          let totalBrittle = shatterDmg;
          damageMob(by, target, shatterDmg, true, 0, 'split');
          const shardDmg = Math.max(2, Math.round(shatterDmg * 0.35));
          for (const o of [...mobs]) {
            if (o === target || o._dead || o.charmedLeft > 0) continue;
            if (Math.hypot(o.x - target.x, o.z - target.z) <= 2.0) {
              damageMob(by, o, shardDmg, false, 0, 'split');
              totalBrittle += shardDmg;
            }
          }
          emitComboFx('brittle_barrage', comboLabelOf('脆冰連射!', auraOnBr), '#7dd3fc', target.x, target.y + 1.4, target.z, totalBrittle, auraOnBr);
        }
      }
      // 🔩 機槍分支 A【穿甲連射】：每 3 發貫穿後方 4.5 格另一敵人
      if (false && t.type === 'mg' && st.branch === 'a') {
        t.mgShotCount = (t.mgShotCount || 0) + 1;
        if (t.mgShotCount % 3 === 0) {
          const fx2 = target.x - t.x, fz2 = target.z - t.z, fl = Math.hypot(fx2, fz2) || 1;
          let pt = null, pd = Infinity;
          for (const o of mobs) {
            if (o === target || o._dead || o.charmedLeft > 0) continue;
            const ox = o.x - target.x, oz = o.z - target.z, along = (ox * fx2 + oz * fz2) / fl;
            if (along <= 0 || along > 4.5) continue;
            if (Math.abs(ox * fz2 - oz * fx2) / fl <= 1.25 && along < pd) { pd = along; pt = o; }
          }
          if (pt) { emitGearFx({ kind: 'split', from: to, to: { x: r2(pt.x), y: r2(pt.y + 0.7), z: r2(pt.z) } }); applyTowerHit(t, st, pt, Math.max(1, Math.round(st.damage * 0.85)), by, true); }
        }
      }
      // 🌪️ 機槍分支 B【彈幕掃射】：35% 機率同時朝附近另一敵人多射 1 發
      if (t.type === 'mg' && st.branch === 'b' && Math.random() < 0.35) {
        let extra = null;
        for (const o of mobs) {
          if (o === target || o._dead || o.charmedLeft > 0) continue;
          if (Math.hypot(o.x - t.x, o.z - t.z) <= st.range && (!extra || o.progress > extra.progress)) extra = o;
        }
        if (extra) { emitGearFx({ kind: 'split', from, to: { x: r2(extra.x), y: r2(extra.y + 0.7), z: r2(extra.z) } }); applyTowerHit(t, st, extra, st.damage, by, true); }
      }
      if (t.type === 'mg') {
        if (t.burstTargetId === target.id) t.burstCount = (t.burstCount || 0) + 1; else { t.burstTargetId = target.id; t.burstCount = 1; }
        t.mgShotCount = (t.mgShotCount || 0) + 1;
        if (hasTr(st, 'mg_pin') && t.burstCount >= 3 && !target._dead) target.slowLeft = Math.max(target.slowLeft || 0, 1.2);
        if (hasTr(st, 'mg_mark') && t.mgShotCount % 3 === 0 && !target._dead) markMob(target, 0.10, 3.0);
        if (hasTr(st, 'mg_burst')) {
          const bMod = (hasSyn(st, 'pair_mg_lock') && (target.markLeft || 0) > 0) ? 3 : 4;
          if (t.burstCount % bMod === 0 && !target._dead) {
            const bDmg = Math.max(1, Math.round(st.damage * 0.5 * (hasSyn(st, 'pair_mg_shred') && target.boss ? 1.15 : 1)));
            applyTowerHit(t, st, target, bDmg, by, true);
            if (hasSyn(st, 'pair_mg_shred')) {
              const po = nearestOther(target, 4.0);
              if (po) applyTowerHit(t, st, po, Math.max(1, Math.round(bDmg * 0.8)), by, true);
            }
          }
        }
      }
      if (t.type === 'mg' && hasTr(st, 'mg_pierce') && !target._dead) {
        const fx2 = target.x - t.x, fz2 = target.z - t.z, fl = Math.hypot(fx2, fz2) || 1;
        let pt = null, pd = Infinity;
        for (const o of mobs) {
          if (o === target || o._dead || o.charmedLeft > 0) continue;
          const ox = o.x - target.x, oz = o.z - target.z, along = (ox * fx2 + oz * fz2) / fl;
          if (along <= 0 || along > 4) continue;
          const lat = Math.abs(ox * fz2 - oz * fx2) / fl;
          if (lat <= 1.2 && along < pd && !isBlockedByPillar(t.x, t.z, o.x, o.z, game.pillars)) { pd = along; pt = o; }
        }
        if (pt) { emitGearFx({ kind: 'split', from: to, to: { x: r2(pt.x), y: r2(pt.y + 0.7), z: r2(pt.z) } }); applyTowerHit(t, st, pt, Math.max(1, Math.round(st.damage * 0.5)), by, true); }
      }
      if (t.type === 'mg' && hasTr(st, 'mg_relay') && target._dead) {
        let rt = null;
        for (const o of mobs) { if (o._dead || o.charmedLeft > 0) continue; if (Math.hypot(o.x - t.x, o.z - t.z) > st.range) continue; if (game.pillars.length > 0 && isBlockedByPillar(t.x, t.z, o.x, o.z, game.pillars)) continue; if (!rt || o.progress > rt.progress) rt = o; }
        if (rt) { emitGearFx({ kind: 'split', from, to: { x: r2(rt.x), y: r2(rt.y + 0.7), z: r2(rt.z) } }); applyTowerHit(t, st, rt, Math.max(1, Math.round(st.damage * 0.55)), by, true); }
      }
      if (t.type === 'sniper') {
        if (hasTr(st, 'sniper_mark')) markMob(target, 0.12, (t._sniperCharged && hasSyn(st, 'pair_sniper_overdrive')) ? 8 : 4);
        if (t._sniperCharged) { if (!target._dead) damageMob(by, target, Math.max(1, Math.round(st.damage * 0.55)), true, 0, 'split'); t._sniperCharged = false; }
        if (target._dead && hasTr(st, 'sniper_bounce')) {
          let best = null;
          for (const m of mobs) if (m !== target && !m._dead && !(m.charmedLeft > 0) && Math.hypot(m.x - target.x, m.z - target.z) <= 7.0 && (!best || m.hp > best.hp)) best = m;
          if (best) {
            const rMult = (hasSyn(st, 'pair_sniper_domino') && best.maxHp > 0 && best.hp / best.maxHp <= 0.4) ? 0.95 : 0.70;
            emitGearFx({ kind: 'split', from: { x: r2(target.x), y: r2(target.y + 1), z: r2(target.z) }, to: { x: r2(best.x), y: r2(best.y + 1), z: r2(best.z) } });
            applyTowerHit(t, st, best, Math.max(1, Math.round(st.damage * rMult)), by, true);
          }
        }
        if (hasTr(st, 'sniper_disrupt') && !target._dead) target.slowLeft = Math.max(target.slowLeft || 0, 0.8);
        if (hasTr(st, 'sniper_pierce')) {
          const fx2 = target.x - t.x, fz2 = target.z - t.z, fl = Math.hypot(fx2, fz2) || 1;
          const pDist = st.branch === 'a' ? 7.0 : 6.0;
          const pMult = st.branch === 'a' ? 0.75 : 0.40;
          for (const o of [...mobs]) {
            if (o === target || o._dead || o.charmedLeft > 0) continue;
            const ox = o.x - target.x, oz = o.z - target.z, along = (ox * fx2 + oz * fz2) / fl;
            if (along <= 0 || along > pDist) continue;
            if (Math.abs(ox * fz2 - oz * fx2) / fl <= 1.1 && !isBlockedByPillar(t.x, t.z, o.x, o.z, game.pillars)) {
              emitGearFx({ kind: 'split', from: to, to: { x: r2(o.x), y: r2(o.y + 0.7), z: r2(o.z) } });
              applyTowerHit(t, st, o, Math.max(1, Math.round(st.damage * pMult)), by, true);
            }
          }
        }
        if (st.branch === 'b' && target._dead) {
          const bpSb = brPtOf(st);
          const nowSk = Date.now();
          let multCd = 0.5;
          if (bpSb?.sniperChainReload && (t._lastSniperKillAt || 0) > nowSk - 2000 && !((t._chainReloadCdUntil || 0) > nowSk)) {
            t._chainReloadCdUntil = nowSk + 3000;
            multCd = 0.5;
          }
          t._lastSniperKillAt = nowSk;
          t.cd = +(t.cd * multCd).toFixed(3);
        }
      }
      if (st.splash > 0) {
        const spDmg = Math.max(1, Math.round(st.damage * 0.55));
        for (const m of [...mobs]) {
          if (m !== target && !m._dead && Math.hypot(m.x - target.x, m.z - target.z) <= st.splash) {
            applyTowerHit(t, st, m, spDmg, by, true);
          }
        }
      }
    }

    if (st.splitChance > 0 && Math.random() < st.splitChance) {
      let splitTarget = null;
      for (const m of mobs) {
        if (m === target || m._dead) continue;
        if (!st.globalRange && Math.hypot(m.x - t.x, m.z - t.z) > st.range + 1.5) continue;
        if (!splitTarget || m.progress > splitTarget.progress) splitTarget = m;
      }
      if (!splitTarget && !target._dead) splitTarget = target;
      if (splitTarget) {
        const sTo = { x: r2(splitTarget.x), y: r2(splitTarget.y + 0.7), z: r2(splitTarget.z) };
        emitGearFx({ kind: 'split', from, to: sTo });
        applyTowerHit(t, st, splitTarget, Math.max(1, Math.round(st.damage * st.splitDmgRatio)), by, true);
      }
    }

    // ✨ 光環輔助塔專屬三件套（7.A）：光環內砲台開火時，有機會讓附近友軍砲台跟著追擊一次
    if (st.assistChance > 0 && target && !target._dead && Math.random() < st.assistChance) {
      let ally = null, ad = Infinity;
      for (const tw of towers) {
        if (tw === t || tw.stunLeft > 0) continue;
        if (tw.type === 'aura' || tw.type === 'barracks' || tw.type === 'spikes' || tw.type === 'miner' || tw.type === 'summoner') continue;
        const dTow = Math.hypot(tw.x - t.x, tw.z - t.z);
        if (dTow > 7.5) continue;
        const aSt = towerStatsOf(tw);
        if (!aSt.globalRange && Math.hypot(target.x - tw.x, target.z - tw.z) > aSt.range) continue;
        if (dTow < ad) { ad = dTow; ally = { tw, aSt }; }
      }
      if (ally) {
        const aFrom = { x: ally.tw.x, y: r2(ally.tw.y + 2.0), z: ally.tw.z };
        const aTo = { x: r2(target.x), y: r2(target.y + 0.7), z: r2(target.z) };
        emitGearFx({ kind: 'aura_assist', from: { x: t.x, y: r2(t.y + 2.2), z: t.z }, to: aFrom });
        emitTowerShot({ towerId: ally.tw.id, towerType: ally.tw.type, yaw: r2(Math.atan2(target.x - ally.tw.x, target.z - ally.tw.z)), from: aFrom, to: aTo, targetId: target.id, splash: 0 });
        applyTowerHit(ally.tw, ally.aSt, target, Math.max(1, Math.round(ally.aSt.damage * 0.75)), 'tower:' + ally.tw.id, true);
        if (hasTr(st, 'aura_mark')) markMob(target, 0.08, 3);
      }
    }
}


function mobInsideTile(m, g, pad) {
  const h = TILE_SIZE / 2 + pad;
  return Math.abs(m.x - g.x) <= h && Math.abs(m.z - g.z) <= h;
}
function soldierTick(sdt) {
  for (const m of mobs) {
    m.blockedBySoldier = false;
    if (m.heroTauntLeft > 0) { m.heroTauntLeft = Math.max(0, m.heroTauntLeft - sdt); if (m.heroTauntLeft <= 0) m.heroTauntId = null; }
  }
  const towerMap = new Map(towers.map((t) => [t.id, t]));
  soldiers = soldiers.filter((s) => towerMap.has(s.towerId) && s.hp > 0);

  // 英雄陣亡後重生計時（於集結點重生）
  for (const t of towers) {
    if (t.type !== 'barracks') continue;
    ensureHeroRally(t);
    const def = TOWER_DEFS.barracks;
    const lm = towerLevelMult(t.level || 1);
    const mine = soldiers.filter((s) => s.towerId === t.id && s.kind === 'barracks');
    if (mine.length < 1) {
      const respawnCd = Math.max(2.0, def.cooldown / lm.rate) * (t.branch === 'd' ? 0.5 : 1) * (hasTr(towerStatsOf(t), 'bar_rally') ? 0.7 : 1) * (1 - (((towerStatsOf(t).personalTech || {}).heroRespawnRed) || 0));
      if (!(t.spawnCd > 0)) t.spawnCd = respawnCd;
      t.spawnCd -= sdt;
      if (t.spawnCd <= 0) { spawnOneSoldier(t, 0); t.spawnCd = 0; }
    } else {
      t.spawnCd = 0;
    }
  }

  for (const t of towers) {
    if (t.type !== 'barracks') continue;
    const rally = ensureHeroRally(t);
    const st = towerStatsOf(t);
    const k = heroBranchKey(t);
    const by = 'tower:' + t.id;
    const owner = players.get(t.ownerId) || t.ownerRef;
    if (owner) t.ownerRef = owner;
    const hero = soldiers.find((s) => s.towerId === t.id && s.kind === 'barracks' && s.hp > 0);
    if (!hero) continue;
    const s = hero;
    s.homeX = rally.x; s.homeZ = rally.z;
    s.branch = t.branch || null;
    s.level = t.level || 1;
    const canAir = k === 'c';
    const rage = heroRageMult(t, s);

    // 迎擊目標：集結點周圍 HERO_LEASH 內的敵人（龍騎可鎖定飛行怪），或被嘲諷的敵人
    let target = null, bd = Infinity;
    for (const m of mobs) {
      if (m._dead || m.charmedLeft > 0) continue;
      if (m.flying && !canAir) continue;
      const fromRally = Math.hypot(m.x - rally.x, m.z - rally.z);
      const fromHero = Math.hypot(m.x - s.x, m.z - s.z);
      const taunted = m.heroTauntId === s.id && m.heroTauntLeft > 0;
      if (fromRally > HERO_LEASH && fromHero > HERO_LEASH + 1.0 && !taunted) continue;
      const score = fromHero + (m.flying ? 0.6 : 0) - (isBossPriorityMobSafe(m) ? 0.8 : 0);
      if (score < bd) { bd = score; target = m; }
    }

    const step = HERO_SPEED * sdt;
    let engaged = false;
    if (target) {
      const dx = target.x - s.x, dz = target.z - s.z;
      const dist = Math.hypot(dx, dz);
      const reach = (canAir && target.flying) ? HERO_SPEAR_RANGE : HERO_MELEE_REACH;
      s.engagedMobId = target.id;
      if (dist > reach * 0.9) {
        // 追擊時不離開集結點太遠
        const nx = s.x + (dx / (dist || 1)) * Math.min(step, Math.max(0, dist - reach * 0.8));
        const nz = s.z + (dz / (dist || 1)) * Math.min(step, Math.max(0, dist - reach * 0.8));
        if (Math.hypot(nx - rally.x, nz - rally.z) <= HERO_LEASH + 1.6 || Math.hypot(s.x - rally.x, s.z - rally.z) > HERO_LEASH + 1.6) { s.x = nx; s.z = nz; }
        s.yaw = Math.atan2(dx, dz);
      } else s.yaw = Math.atan2(dx, dz);
      engaged = dist <= reach;
    } else {
      s.engagedMobId = null;
      const dHome = Math.hypot(rally.x - s.x, rally.z - s.z);
      if (dHome > 0.08) heroMoveToward(s, rally.x, rally.z, step);
      else if (s.hp < s.maxHp) s.hp = Math.min(s.maxHp, s.hp + s.maxHp * 0.06 * sdt);
    }

    // 攔截：英雄周圍 2.1 格內最多 3 隻（聖騎 5 隻）地面怪停下
    const near = mobs.filter((m) => !m._dead && !m.flying && !(m.charmedLeft > 0) && Math.hypot(m.x - s.x, m.z - s.z) <= HERO_BLOCK_RADIUS)
      .sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z));
    const cap = heroBlockCap(t);
    const blocked = near.slice(0, cap);
    for (const m of blocked) m.blockedBySoldier = true;
    // 聖盾嘲諷：被嘲諷的地面怪停下轉火英雄
    for (const m of mobs) if (!m._dead && !m.flying && m.heroTauntId === s.id && m.heroTauntLeft > 0) m.blockedBySoldier = true;

    // 普攻
    if (s.atkCd > 0) s.atkCd -= sdt;
    if (engaged && target && !target._dead && s.atkCd <= 0 && !(t.stunLeft > 0)) {
      s.atkCd = Math.max(0.18, st.soldierAtkCd / rage);
      let solDmg = Math.round(s.dmg * rage);
      if ((st.exclusiveSetKey === 'classic' || st.exclusiveSetKey === 'varB' || st.exclusiveSetKey === 'hybrid') && blocked.includes(target)) solDmg = Math.round(solDmg * 1.2);
      if (st.exclusiveSetKey === 'varA' && s.maxHp > 0 && s.hp / s.maxHp < 0.60) solDmg = Math.round(solDmg * 1.25);
      const nowSol = Date.now();
      if (((target.psychicLeft || 0) > 0 || (target.fearLeft || 0) > 0 || (target.soulMarkLeft || 0) > 0 || mobs.some((cm) => !cm._dead && cm.charmedLeft > 0 && Math.hypot(cm.x - target.x, cm.z - target.z) <= 3.2)) && canTriggerCombo(target, 'chaos_ambush', 2000, nowSol)) {
        const auraOnSol = auraComboBoost(t);
        const prevSol = solDmg;
        solDmg = Math.round(solDmg * boostComboBonus(1.45, auraOnSol));
        const extraSol = Math.max(2, solDmg - prevSol);
        s.hp = Math.min(s.maxHp, s.hp + Math.round(s.maxHp * 0.14 * (auraOnSol ? 1 + AURA_COMBO_BONUS : 1)));
        emitComboFx('chaos_ambush', comboLabelOf('混亂夾擊!', auraOnSol), '#f472b6', target.x, target.y + 1.5, target.z, extraSol, auraOnSol);
      }
      s.hitCount = (s.hitCount || 0) + 1;
      const isCleave = k === 'b' && s.hitCount % 3 === 0;
      const thrown = canAir && Math.hypot(target.x - s.x, target.z - s.z) > HERO_MELEE_REACH;
      if (thrown) emitGearFx({ kind: 'split', from: { x: r2(s.x), y: r2(s.y + 1.3), z: r2(s.z) }, to: { x: r2(target.x), y: r2(target.y + 0.7), z: r2(target.z) } });
      const bpHr = brPtOf(st);
      const cleaveMult = 1.6 + ((k === 'b' && bpHr && bpHr.heroSweepBonus) || 0);
      applyTowerHit(t, st, target, isCleave ? Math.round(solDmg * cleaveMult) : solDmg, by, false);
      if (thrown && !target._dead) {
        target.armorBreakLeft = Math.max(target.armorBreakLeft || 0, 3.0);
        if (bpHr && bpHr.heroSpearPiercePct) {
          const behind = mobs.find((m) => m !== target && !m._dead && !(m.charmedLeft > 0) && Math.hypot(m.x - target.x, m.z - target.z) <= 2.2);
          if (behind) applyTowerHit(t, st, behind, Math.max(1, Math.round(solDmg * bpHr.heroSpearPiercePct)), by, true);
        }
        if (bpHr && bpHr.heroThunderDrop && !((s._thunderCd || 0) > nowSol)) {
          s._thunderCd = nowSol + 4000;
          damageMob(by, target, Math.max(1, Math.round(solDmg * 0.45)), false, 0, 'tesla');
        }
      }
      const splashAround = mobs.filter((m) => !m._dead && m !== target && !(m.charmedLeft > 0) && (canAir || !m.flying) && Math.hypot(m.x - target.x, m.z - target.z) <= 2.2);
      if (isCleave) {
        emitGearFx({ kind: 'shock', x: r2(target.x), y: r2(target.y + 0.6), z: r2(target.z) });
        for (const o of splashAround) applyTowerHit(t, st, o, Math.round(solDmg * (1.0 + ((bpHr && bpHr.heroSweepBonus) || 0))), by, true);
        if (bpHr && bpHr.heroWhirlFollow && !((s._whirlFollowCd || 0) > nowSol)) {
          s._whirlFollowCd = nowSol + 5000;
          for (const o of splashAround) applyTowerHit(t, st, o, Math.max(1, Math.round(solDmg * 0.40)), by, true);
        }
      }
      if (hasTr(st, 'bar_lifesteal')) s.hp = Math.min(s.maxHp, s.hp + Math.max(1, Math.round(s.maxHp * (st.exclusiveSetKey === 'varA' ? 0.18 : 0.10))));
      if (hasTr(st, 'bar_cleave')) {
        const o = splashAround.find((x) => !x._dead);
        if (o) {
          applyTowerHit(t, st, o, Math.max(1, Math.round(solDmg * 0.5)), by, true);
          if (hasSyn(st, 'pair_bar_berserk')) s.hp = Math.min(s.maxHp, s.hp + Math.max(1, Math.round(s.maxHp * 0.08)));
        }
      }
      if (hasTr(st, 'bar_shockwave')) {
        s.atkHits = (s.atkHits || 0) + 1;
        const qMod = (st.exclusiveSetKey === 'varB' || st.exclusiveSetKey === 'hybrid') ? 3 : 4;
        if (s.atkHits % qMod === 0) {
          const qR = (st.exclusiveSetKey === 'varB' || hasSyn(st, 'pair_bar_quake')) ? 3.2 : 2.5;
          emitGearFx({ kind: 'shock', x: r2(s.x), y: r2(s.y + 0.4), z: r2(s.z) });
          let qHits = 0;
          for (const qm of near) {
            if (!qm._dead && Math.hypot(qm.x - s.x, qm.z - s.z) <= qR) {
              qHits++;
              qm.slowLeft = Math.max(qm.slowLeft || 0, st.exclusiveSetKey === 'varB' ? 1.8 : 1.2);
              if (st.exclusiveSetKey === 'varB') applyTowerHit(t, st, qm, Math.max(1, Math.round(solDmg * 0.80)), by, true);
              if (hasSyn(st, 'pair_bar_quake')) qm.quakeWeakUntil = Date.now() + 2500;
            }
          }
          if (st.exclusiveSetKey === 'hybrid' && qHits > 0) s.hp = Math.min(s.maxHp, s.hp + Math.round(s.maxHp * 0.08 * qHits));
        }
      }
      emitSoldierHit({ soldierId: s.id, x: r2(target.x), y: r2(target.y + 0.7), z: r2(target.z), kind: 'barracks', branch: t.branch || null, level: t.level || 1, cleave: !!isCleave });
    }

    // 大招：交戰中自動施放
    s.skillCd = Math.max(0, (s.skillCd ?? 2.0) - sdt);
    if (s.skillCd <= 0 && !(t.stunLeft > 0)) {
      const skillR = k === 'c' ? HERO_SPEAR_RANGE : k === 'a' ? 4.0 : 3.0;
      const anyNear = mobs.some((m) => !m._dead && !(m.charmedLeft > 0) && (canAir || !m.flying) && Math.hypot(m.x - s.x, m.z - s.z) <= skillR);
      if (anyNear) castHeroSkill(t, st, s, target, by);
    }

    // 怪物反擊英雄（傷害隨波次成長）
    const attackers = mobs.filter((m) => !m._dead && !(m.charmedLeft > 0) && ((m.blockedBySoldier && Math.hypot(m.x - s.x, m.z - s.z) <= 4.2) || (!m.flying && Math.hypot(m.x - s.x, m.z - s.z) <= 2.25)));
    for (const m of attackers) {
      if (s.hp <= 0) break;
      m.soldierHitCd = (m.soldierHitCd || 0) - sdt;
      if (m.soldierHitCd > 0) continue;
      m.soldierHitCd = m.boss ? 0.85 : 1.05;
      let mDmg = mobCounterDamage(m, m.wave || game.endlessWave || 1);
      if (hasTr(st, 'bar_guard')) mDmg = Math.max(1, Math.round(mDmg * 0.8));
      if (hasSyn(st, 'pair_bar_phalanx') && (s.spawnShieldUntil || 0) > Date.now()) mDmg = Math.max(1, Math.round(mDmg * 0.5));
      if ((m.quakeWeakUntil || 0) > Date.now()) mDmg = Math.max(1, Math.round(mDmg * 0.75));
      if ((s.shieldUntil || 0) > Date.now()) mDmg = Math.max(1, Math.round(mDmg * 0.5));
      if (t && t.aceCore && t.aceCore.towerType === 'barracks') mDmg = Math.max(1, Math.round(mDmg * 0.80));
      s.hp -= mDmg;
      if (t && t.aceCore && t.aceCore.towerType === 'barracks' && s.hp <= s.maxHp * 0.15 && t.aceRoarWave !== (game.endlessWave || 1)) {
        t.aceRoarWave = game.endlessWave || 1;
        s.hp = Math.min(s.maxHp, Math.max(1, s.hp) + Math.round(s.maxHp * 0.35));
        emitGearFx({ kind: 'shock', x: r2(s.x), y: r2(s.y + 0.9), z: r2(s.z) });
        for (const rm of mobs) {
          if (rm._dead || rm.charmedLeft > 0) continue;
          if (Math.hypot(rm.x - s.x, rm.z - s.z) <= 3.2) rm.stunLeft = Math.max(rm.stunLeft || 0, 1.4);
        }
      }
      const shielded = (s.shieldUntil || 0) > Date.now();
      if ((st.thornsPct > 0 || shielded) && !m._dead) {
        const reflect = Math.max(1, Math.round(mDmg * Math.max(st.thornsPct || 0, shielded ? 0.35 : 0)));
        damageMob(by, m, reflect, false, 0, 'thorns');
        if ((st.branch === 'a' || shielded) && !m._dead) m.slowLeft = Math.max(m.slowLeft || 0, 1.2);
        emitGearFx({ kind: 'thorns', x: r2(m.x), y: r2(m.y + 0.9), z: r2(m.z) });
      }
      if (s.hp <= 0) {
        soldiers = soldiers.filter((x) => x.id !== s.id);
        if (k === 'd') heroDeathBlast(t, st, s);
        t.spawnCd = 0;
      }
    }
  }
}
function isBossPriorityMobSafe(m) { try { return isBossPriorityMob(m); } catch (e) { return !!m.boss; } }


// ---------- 🦸 英雄塔（原士兵塔，內部鍵值仍為 barracks）：1 位強力英雄＋自由插旗集結點 ----------
const HERO_SPEED = 5.0;            // 格/秒
const HERO_BLOCK_RADIUS = 2.1;     // 英雄攔截半徑
const HERO_LEASH = 3.8;            // 以集結點為中心的迎擊範圍
const HERO_MELEE_REACH = 1.7;
const HERO_SPEAR_RANGE = 5.8;      // 貫空龍騎投矛射程
const HERO_SKILL = {
  '': { cd: 6.0, name: '英勇重斬' },
  a: { cd: 6.5, name: '聖盾嘲諷' },
  b: { cd: 4.5, name: '旋風斬' },
  c: { cd: 5.5, name: '雷霆貫穿槍' },
  d: { cd: 5.0, name: '烈焰重劈' },
};
function heroBranchKey(t) { const b = t && t.branch; return (b === 'a' || b === 'b' || b === 'c' || b === 'd') ? b : ''; }
function heroBlockCap(t) { return heroBranchKey(t) === 'a' ? 5 : 3; }
function ensureHeroRally(t) {
  if (!t.guardTile) refreshBarracksGuard(t);
  if (!t.rallyPos) {
    const g = t.guardTile;
    t.rallyPos = g ? { x: g.x, z: g.z } : { x: t.x + 1.6, z: t.z };
  }
  return t.rallyPos;
}
function heroRageMult(t, s) {
  if (heroBranchKey(t) !== 'd' || !s || !(s.maxHp > 0)) return 1;
  const missing = 1 - Math.max(0, Math.min(1, s.hp / s.maxHp));
  return 1 + 0.45 * missing;
}
function heroSkillInfo(t, s) {
  const k = heroBranchKey(t);
  return { skillName: HERO_SKILL[k].name, skillCd: s ? r2(Math.max(0, s.skillCd || 0)) : HERO_SKILL[k].cd, skillMaxCd: HERO_SKILL[k].cd };
}
function heroMoveToward(s, tx, tz, step) {
  const dx = tx - s.x, dz = tz - s.z;
  const d = Math.hypot(dx, dz);
  if (d < 0.05) return d;
  const mv = Math.min(d, step);
  s.x += (dx / d) * mv; s.z += (dz / d) * mv;
  s.yaw = Math.atan2(dx, dz);
  return d;
}
function heroAreaHit(t, st, s, cx, cz, radius, mult, by, opts = {}) {
  let hits = 0;
  for (const m of [...mobs]) {
    if (m._dead || m.charmedLeft > 0) continue;
    if (m.flying && !opts.air) continue;
    if (Math.hypot(m.x - cx, m.z - cz) > radius) continue;
    hits++;
    applyTowerHit(t, st, m, Math.max(1, Math.round((s.dmg || st.soldierDmg) * mult)), by, true);
    if (m._dead) continue;
    if (opts.slow) m.slowLeft = Math.max(m.slowLeft || 0, opts.slow);
    if (opts.armorBreak) m.armorBreakLeft = Math.max(m.armorBreakLeft || 0, opts.armorBreak);
    if (opts.burn) { m.burnLeft = Math.max(m.burnLeft || 0, 3.0); m.burnDmg = Math.max(m.burnDmg || 0, Math.max(2, Math.round((s.dmg || st.soldierDmg) * 0.18))); m.burnBy = by; m.burnCannon = false; }
    if (opts.taunt) { m.heroTauntId = s.id; m.heroTauntLeft = Math.max(m.heroTauntLeft || 0, opts.taunt); }
  }
  return hits;
}
function castHeroSkill(t, st, s, target, by) {
  const k = heroBranchKey(t);
  const rage = heroRageMult(t, s);
  s.skillCd = HERO_SKILL[k].cd;
  s.skillCasts = (s.skillCasts || 0) + 1;
  const fxAt = (x, z, y) => ({ x: r2(x), y: r2(y ?? (FLOOR_Y + 0.5)), z: r2(z) });
  if (k === 'a') {
    s.shieldUntil = Date.now() + 3000;
    const n = heroAreaHit(t, st, s, s.x, s.z, 4.0, 0.6, by, { taunt: 3.0, slow: 1.2 });
    emitGearFx({ kind: 'shock', ...fxAt(s.x, s.z) });
    broadcast({ type: 'hero_skill', soldierId: s.id, towerId: t.id, skill: 'a', name: HERO_SKILL.a.name, x: r2(s.x), y: r2(s.y), z: r2(s.z), radius: 4.0, hits: n });
  } else if (k === 'b') {
    const n = heroAreaHit(t, st, s, s.x, s.z, 3.0, 2.4, by, {});
    emitGearFx({ kind: 'shock', ...fxAt(s.x, s.z) });
    broadcast({ type: 'hero_skill', soldierId: s.id, towerId: t.id, skill: 'b', name: HERO_SKILL.b.name, x: r2(s.x), y: r2(s.y), z: r2(s.z), radius: 3.0, hits: n });
  } else if (k === 'c') {
    const cx = target ? target.x : s.x, cz = target ? target.z : s.z;
    if (target) emitGearFx({ kind: 'split', from: { x: r2(s.x), y: r2(s.y + 1.4), z: r2(s.z) }, to: { x: r2(cx), y: r2(target.y + 0.7), z: r2(cz) } });
    const n = heroAreaHit(t, st, s, cx, cz, 3.2, 2.2, by, { air: true, armorBreak: 4.0 });
    emitGearFx({ kind: 'shock', ...fxAt(cx, cz, target ? target.y + 0.5 : undefined) });
    broadcast({ type: 'hero_skill', soldierId: s.id, towerId: t.id, skill: 'c', name: HERO_SKILL.c.name, x: r2(cx), y: r2(target ? target.y : s.y), z: r2(cz), radius: 3.2, hits: n });
  } else if (k === 'd') {
    const n = heroAreaHit(t, st, s, s.x, s.z, 2.8, 2.1 * rage, by, { burn: true });
    emitGearFx({ kind: 'shock', ...fxAt(s.x, s.z) });
    broadcast({ type: 'hero_skill', soldierId: s.id, towerId: t.id, skill: 'd', name: HERO_SKILL.d.name, x: r2(s.x), y: r2(s.y), z: r2(s.z), radius: 2.8, hits: n });
  } else {
    const n = heroAreaHit(t, st, s, s.x, s.z, 2.6, 1.8, by, { slow: 1.0 });
    emitGearFx({ kind: 'shock', ...fxAt(s.x, s.z) });
    broadcast({ type: 'hero_skill', soldierId: s.id, towerId: t.id, skill: '', name: HERO_SKILL[''].name, x: r2(s.x), y: r2(s.y), z: r2(s.z), radius: 2.6, hits: n });
  }
}
function heroDeathBlast(t, st, s) {
  const by = 'tower:' + t.id;
  const bx = s.x, bz = s.z;
  const boom = Math.max(1, Math.round((s.dmg || st.soldierDmg || 12) * 2.8));
  emitGearFx({ kind: 'shock', x: r2(bx), y: r2(FLOOR_Y + 0.5), z: r2(bz) });
  broadcast({ type: 'spawner_fx', fx: 'explode', mobId: null, x: r2(bx), y: r2(FLOOR_Y + 0.6), z: r2(bz) });
  for (const om of [...mobs]) {
    if (om._dead || om.charmedLeft > 0) continue;
    if (Math.hypot(om.x - bx, om.z - bz) <= 2.8) {
      damageMob(by, om, boom, false, 0, 'explosion');
      if (!om._dead) {
        if (om.boss) om.slowLeft = Math.max(om.slowLeft || 0, 0.9);
        else om.rootLeft = Math.max(om.rootLeft || 0, 0.9);
      }
    }
  }
}
function setRally(p, msg) {
  const reject = (reason) => send(p.ws, { type: 'rally_rejected', reason });
  if (game.gameover) return reject('遊戲已結束');
  const t = msg.towerId ? towerById.get(msg.towerId) : null;
  if (!t) return reject('找不到這座英雄塔');
  if (t.type !== 'barracks') return reject('只有英雄塔可以設定集結點');
  if (t.ownerId !== p.id && players.has(t.ownerId)) return reject('只能設定自己建造的英雄塔集結點');
  let x = Number(msg.x), z = Number(msg.z);
  if (!Number.isFinite(x) || !Number.isFinite(z)) return reject('集結點座標無效');
  const st = towerStatsOf(t);
  const rallyRange = Math.max(8.5, st.range || 0);
  let dx = x - t.x, dz = z - t.z;
  const d = Math.hypot(dx, dz);
  if (d > rallyRange + 0.01) { x = t.x + dx / d * rallyRange; z = t.z + dz / d * rallyRange; }
  // 吸附到最近可站立的陸地格（海面／核心／其他塔佔用格不可插旗）
  const { gx, gz } = worldToTile(x, z);
  let best = null, bd = Infinity;
  for (let ox = -2; ox <= 2; ox++) for (let oz = -2; oz <= 2; oz++) {
    const cx = gx + ox, cz = gz + oz;
    if (!isStandableGuardTile(cx, cz)) continue;
    const w = tileToWorldSafe(cx, cz);
    if (Math.hypot(w.x - t.x, w.z - t.z) > rallyRange + 1.0) continue;
    const dd = Math.hypot(w.x - x, w.z - z);
    if (dd < bd) { bd = dd; best = { gx: cx, gz: cz, x: w.x, z: w.z }; }
  }
  if (!best) return reject('這裡不能插旗，請點選範圍內的陸地');
  // 點在格子內就保留點擊位置，讓集結點可以自由微調；點在不可站立處才吸附到格中心
  const inside = Math.abs(x - best.x) <= TILE_SIZE / 2 && Math.abs(z - best.z) <= TILE_SIZE / 2;
  t.rallyPos = inside ? { x: r2(x), z: r2(z) } : { x: best.x, z: best.z };
  t.rallyCustom = true;
  broadcast({ type: 'tower_rally_updated', towerId: t.id, rallyPos: { x: t.rallyPos.x, z: t.rallyPos.z }, by: p.id, towers: towers.map(publicTower), soldiers: soldiers.map(publicSoldier) });
}

// ---------- ⛏️ 挖礦塔：金礦石鄰近連線＋波次自動採礦 ----------
function isCombatWaveActive() {
  if (game.phase !== 'combat' || game.crystalState !== 'active' || game.gameover) return false;
  if (mobs.some((m) => !m._dead)) return true;
  if (Array.isArray(game.activeSpawners) && game.activeSpawners.some((sp) => sp && sp.queue && sp.queue.length > 0)) return true;
  return false;
}

function refreshMinerOreTarget(t) {
  if (!t || t.type !== 'miner') return false;
  const st = towerStatsOf(t);
  const rad = st.oreRadius || 6.0;
  let best = null, bestD = Infinity;
  for (const ore of (game.goldOres || [])) {
    if (!ore || ore.broken) continue;
    const d = Math.hypot(ore.x - t.x, ore.z - t.z);
    if (d <= rad && d < bestD) { bestD = d; best = ore; }
  }
  const prevId = t.mineTarget ? t.mineTarget.id : null;
  const nextId = best ? best.id : null;
  t.mineTarget = best ? { id: best.id, x: best.x, z: best.z } : null;
  t.mineBoosted = !!best;
  return prevId !== nextId;
}

function refreshAllMinerTargets() {
  let changed = false;
  for (const t of towers) {
    if (t.type === 'miner' && refreshMinerOreTarget(t)) changed = true;
  }
  return changed;
}

function minerTick(sdt) {
  // T-125：挖礦塔取消戰鬥中按秒跳錢，僅同步金礦鎖定雷射目標；實際發錢改為每波結束固定結算（settleMinersForWave）
  const changed = refreshAllMinerTargets();
  if (changed) broadcast({ type: 'towers_sync', towers: towers.map(publicTower) });
}

function settleMinersForWave(wave) {
  refreshAllMinerTargets();
  const perPlayer = new Map();
  let totalAll = 0;
  let totalTowers = 0;
  for (const t of towers) {
    if (t.type !== 'miner') continue;
    totalTowers++;
    t.mineCycles = (t.mineCycles || 0) + 1;
    const st = towerStatsOf(t);
    const baseGold = Math.max(10, Math.round(st.mineGold || TOWER_DEFS.miner.mineGold || 45));
    const boosted = !!t.mineBoosted;
    const boostMult = (game.terrainBuffs && game.terrainBuffs.goldOreLv > 0 ? game.terrainBuffs.oreBoostMult : 0) || st.minerOreBoostMult || TOWER_DEFS.miner.oreBoostMult || 2.0;
    const owner = players.get(t.ownerId) || null;
    const overdrive = owner ? (runBuffsOf(owner).goldOverdriveNext || 0) : 0;
    const rawGold = (boosted ? Math.round(baseGold * boostMult) : baseGold) + (st.minerFlatGold || 0);
    let goldGain = Math.max(10, Math.round(rawGold * (1 + overdrive)));
    let floorGain = 0;
    const bpMn = brPtOf(st);
    if (st.branch === 'b') {
      const noOreCh = 0.25 + ((bpMn && bpMn.minerNoOreFloorAdd) || 0);
      if (boosted && Math.random() < 0.80) floorGain = 2;
      else if (!boosted && Math.random() < noOreCh) floorGain = 1;
      if (bpMn && bpMn.minerFloorCrate && wave > 0 && wave % 4 === 0) floorGain += 2;
    } else if (st.branch === 'c') {
      if (bpMn && bpMn.minerLaserSettle && t._waveLaserHit && owner) {
        grantCappedMinerTechGold(owner, t, 6, 12);
      }
    } else if (st.branch === 'd') {
      const jpCh = 0.30 + ((bpMn && bpMn.minerJackpotAdd) || 0);
      const roll = Math.random();
      if (roll < jpCh) {
        goldGain = Math.round(goldGain * 2.5);
        t._noJackpotStreak = 0;
      } else {
        if (roll < jpCh + 0.25) floorGain = 2;
        t._noJackpotStreak = (t._noJackpotStreak || 0) + 1;
        if (bpMn && bpMn.minerPityGold && t._noJackpotStreak >= 4 && owner) {
          t._noJackpotStreak = 0;
          grantCappedMinerTechGold(owner, null, 10, 24);
        }
      }
    }
    if (floorGain > 0) game.floorQuota = Math.min(FLOOR_MAX_QUOTA, (game.floorQuota || 0) + floorGain);
    if (owner) {
      incTowerBranchStat(owner, 'miner', 'gold', goldGain);
      if (floorGain > 0) incTowerBranchStat(owner, 'miner', 'floors', floorGain);
    }
    totalAll += goldGain;
    if (t.aceCore && t.aceCore.towerType === 'miner' && owner && Math.random() < 0.25) {
      if (Math.random() < 0.55) {
        const mcBonus = 2 + Math.floor(Math.random() * 3);
        owner.marketCoins = Math.max(0, Math.round(owner.marketCoins || 0)) + mcBonus;
        scheduleSave(owner, 400);
        send(owner.ws, metaPayload(owner));
        send(owner.ws, { type: 'chat', system: true, text: `💰 黃金大亨核觸發！額外開採出 +${mcBonus} 💰 市場幣` });
      } else {
        goldGain += 40;
      }
    }
    if (owner) {
      owner.gold = (owner.gold || 0) + goldGain;
      const rec = perPlayer.get(owner.id) || { gold: 0, count: 0, boosted: 0 };
      rec.gold += goldGain; rec.count += 1; if (boosted) rec.boosted += 1;
      perPlayer.set(owner.id, rec);
      send(owner.ws, invPayload(owner));
    } else {
      for (const q of players.values()) {
        q.gold = (q.gold || 0) + goldGain;
        const rec = perPlayer.get(q.id) || { gold: 0, count: 0, boosted: 0 };
        rec.gold += goldGain; rec.count += 1; if (boosted) rec.boosted += 1;
        perPlayer.set(q.id, rec);
        send(q.ws, invPayload(q));
      }
    }
    broadcast({
      type: 'miner_extract',
      waveSettle: true,
      wave,
      towerId: t.id,
      x: r2(t.x), y: r2(t.y), z: r2(t.z),
      gold: goldGain,
      boosted,
      boostMult,
      floorBonus: floorGain,
      ore: t.mineTarget ? { id: t.mineTarget.id, x: r2(t.mineTarget.x), z: r2(t.mineTarget.z) } : null,
      ownerId: t.ownerId,
      ownerGold: owner ? Math.floor(owner.gold || 0) : undefined,
    });
  }
  for (const au of towers) {
    if (au.type === 'aura' && au.branch === 'c' && au.personalTech?.br?.c?.auraHarvestBonus && (au._waveAuraKills || 0) >= 12) {
      const auOw = players.get(au.ownerId);
      if (auOw) grantCappedMarkGold(auOw, null, 6, 60);
    }
  }
  for (const [pid, rec] of perPlayer.entries()) {
    const p = players.get(pid);
    if (p && p.ws) {
      send(p.ws, { type: 'miner_wave_summary', wave, totalGold: rec.gold, towerCount: rec.count, boostedCount: rec.boosted });
    }
  }
  return { totalAll, totalTowers };
}

// ---------- 🛡️ 召喚塔：盟友逆向沿最短路徑推向怪物塔並迎擊敵怪 ----------
const SUMMONER_MAX_ALLIES = 3;
// 🛡️ 怪物對盟友／英雄的反擊傷害：依怪物類型給基礎值，並隨波次平滑成長
function mobCounterDamage(m, wave) {
  const w = Math.max(1, Number(wave || (m && m.wave) || game.endlessWave || 1));
  const waveMult = 1 + Math.max(0, w - 1) * 0.16;
  let base = 11;
  if (m.boss) base = 42;
  else if (m.kind === 'golem' || m.kind === 'ice_titan' || m.kind === 'obsidian_knight' || (NEW_MOB_TYPES[m.kind] && (NEW_MOB_TYPES[m.kind].armor || 0) >= 0.18)) base = 20;
  else if (m.elite || ['goblin', 'wind_sprite', 'frost_wolf', 'magma_imp', 'wyvern', 'void_wisp'].includes(m.kind)) base = 15;
  return Math.max(1, Math.round(base * waveMult * (m.dmgMult || 1)));
}
function summonerAllyLifetime(t, s) {
  if (s && s.phantom) return 6.0;
  const base = (t && t.branch === 'd') ? 36 : (t && (t.branch === 'b' || t.branch === 'c')) ? 28 : 26;
  const ext = (t && t.personalTech && t.personalTech.allyDurPct) ? (1 + t.personalTech.allyDurPct) : 1;
  return +(base * ext).toFixed(2);
}
function summonerTierFor(level) {
  const lv = Number(level) || 1;
  return lv >= 3 ? 'paladin' : lv === 2 ? 'blademaster' : 'vanguard';
}
function summonerMoveSpeed(tier, branch) {
  const base = tier === 'blademaster' ? 3.7 : tier === 'paladin' ? 3.2 : 2.9;
  return branch === 'a' ? base * 1.15 : base;
}
function buildSummonerMarchPath(t) {
  // 找一條從怪物水晶(0)到主堡核心(end)的路徑，反轉後讓盟友從塔附近一路逆向推進至怪物水晶
  let raw = null;
  if (Array.isArray(game.currentPath) && game.currentPath.length >= 2) raw = game.currentPath;
  else {
    for (const pth of Object.values(game.islandPaths || {})) {
      if (Array.isArray(pth) && pth.length >= 2) { raw = pth; break; }
    }
  }
  if (!raw) {
    const prev = computePreviewPaths();
    for (const pth of Object.values(prev || {})) {
      if (Array.isArray(pth) && pth.length >= 2) { raw = pth; break; }
    }
  }
  if (!raw || raw.length < 2) {
    const isl = (MONSTER_ISLANDS && MONSTER_ISLANDS[0]) || { x: CRYSTAL_POS.x, z: CRYSTAL_POS.z };
    return [{ x: t.x, z: t.z }, { x: isl.x, z: isl.z }];
  }
  const rev = [...raw].reverse();
  let bestIdx = 0, bestD = Infinity;
  for (let i = 0; i < rev.length; i++) {
    const d = Math.hypot(rev[i].x - t.x, rev[i].z - t.z);
    if (d < bestD) { bestD = d; bestIdx = i; }
  }
  const slice = rev.slice(bestIdx).map((pt) => ({ x: pt.x, z: pt.z }));
  return slice.length >= 1 ? slice : [{ x: raw[0].x, z: raw[0].z }];
}

function spawnSummonerAlly(t) {
  const st = towerStatsOf(t);
  const tier = st.allyTier || summonerTierFor(t.level || 1);
  const marchPath = buildSummonerMarchPath(t);
  const first = marchPath[0] || { x: t.x, z: t.z };
  const ang = Math.atan2(first.x - t.x, first.z - t.z);
  const sx = t.x + Math.sin(ang) * 0.9;
  const sz = t.z + Math.cos(ang) * 0.9;
  const s = {
    id: nextSoldierId++,
    towerId: t.id,
    ownerId: t.ownerId,
    kind: 'summoner',
    tier,
    branch: t.branch || null,
    level: t.level || 1,
    x: sx, y: FLOOR_Y, z: sz, yaw: ang,
    hp: st.soldierHp, maxHp: st.soldierHp,
    dmg: st.soldierDmg,
    atkCd: 0.25,
    engagedMobId: null,
    hitCount: 0,
    marchPath,
    marchIdx: marchPath.length > 1 ? 1 : 0,
    bornAt: Date.now(),
  };
  s.maxLife = summonerAllyLifetime(t, s) * (t && t.aceCore && t.aceCore.towerType === 'summoner' ? 1.40 : 1);
  s.lifeLeft = s.maxLife;
  if (t && t.aceCore && t.aceCore.towerType === 'summoner') s.aceRateMult = 1.25;
  if (t.branch === 'd') s.golem = true;
  if (t.branch === 'c') s.ranged = true;
  const sOw = players.get(t.ownerId);
  if (sOw) incTowerBranchStat(sOw, 'summoner', 'summons', 1);
  soldiers.push(s);
  broadcast({ type: 'ally_summoned', towerId: t.id, soldierId: s.id, tier, branch: s.branch, level: s.level, x: r2(sx), y: r2(FLOOR_Y), z: r2(sz) });
  return s;
}

function summonerTick(sdt) {
  const waveActive = isCombatWaveActive();
  const towerMap = new Map(towers.map((t) => [t.id, t]));
  // 1. 波次中定時召喚盟友（每塔嚴格上限 <= 3 隻）
  if (waveActive) {
    for (const t of towers) {
      if (t.type !== 'summoner') continue;
      if (t.stunLeft > 0) continue;
      const mine = soldiers.filter((s) => s.towerId === t.id && s.kind === 'summoner' && s.hp > 0);
      const maxAllies = (t.branch === 'd' ? 1 : SUMMONER_MAX_ALLIES) + (t.aceCore && t.aceCore.towerType === 'summoner' ? 1 : 0);
      if (mine.length >= maxAllies) { t.spawnCd = 0; continue; }
      const st = towerStatsOf(t);
      const cd = Math.max(1.8, st.cooldown || 6.0);
      if (!(t.spawnCd > 0)) t.spawnCd = cd;
      const speedMult = (t.frosted ? (1 - FROST_TOWER_SLOW) : 1) * overclockFactor(t) * mapHasteFactor(t);
      t.spawnCd -= sdt * speedMult;
      if (t.spawnCd <= 0) {
        spawnSummonerAlly(t);
        t.spawnCd = (mine.length + 1) < maxAllies ? cd : 0;
      }
    }
  }

  // 1b. 盟友存在時間：倒數歸零即消失（不觸發陣亡爆發）；波次結束後盟友退場，避免波次間越積越多
  for (const s of soldiers) {
    if (s.kind !== 'summoner' || s.phantom || s.hp <= 0) continue;
    if (s.lifeLeft === undefined) { const tt = towerMap.get(s.towerId); s.maxLife = summonerAllyLifetime(tt, s); s.lifeLeft = s.maxLife; }
    if (!waveActive) { s.lifeLeft = Math.min(s.lifeLeft, 1.2); s.retiring = true; }
    s.lifeLeft -= sdt;
    if (s.lifeLeft <= 0) {
      s.hp = 0;
      emitGearFx({ kind: 'shock', x: r2(s.x), y: r2(s.y + 0.6), z: r2(s.z) });
    }
  }
  soldiers = soldiers.filter((s) => !(s.kind === 'summoner' && !s.phantom && s.hp <= 0));

  // 2. 盟友推進與迎擊 AI
  const hostiles = mobs.filter((m) => !m._dead && !(m.charmedLeft > 0));
  for (const s of [...soldiers]) {
    if (s.kind !== 'summoner' || s.hp <= 0) continue;
    const t = towerMap.get(s.towerId);
    if (!t) { s.hp = 0; continue; }
    const st = towerStatsOf(t);
    const by = 'tower:' + t.id;
    s.atkCd = Math.max(0, (s.atkCd || 0) - sdt);

    // 偵測附近敵怪（4.8 格內，地面優先，其次附近飛行怪）
    let target = null, bestD = 4.8, bestScore = -Infinity;
    const allyPrio = normalizeTargetPriority(t.targetPriority);
    for (const m of hostiles) {
      if (m._dead) continue;
      const d = Math.hypot(m.x - s.x, m.z - s.z);
      const effD = m.flying ? d + 0.8 : d;
      if (d > 4.8) continue;
      const tier = allyPrio === 'boss' ? (isBossPriorityMob(m) ? 1 : 0) : allyPrio === 'air' ? (isAirMob(m) ? 1 : 0) : 0;
      const score = tier * 1e9 + (allyPrio === 'strong' ? (m.hp || 0) * 1e3 : 0) - effD;
      if (score > bestScore) { bestScore = score; bestD = effD; target = m; }
    }

    const spd = summonerMoveSpeed(s.tier, t.branch) * (st.summonerSpeedMult || 1);
    // 🚩 三件套變化【聖旗軍團】：每 3 秒為周圍 3 格內其他盟友回復 4% 血量
    if (st.exclusiveSet && st.exclusiveSetKey === 'varA') {
      s.bannerCd = (s.bannerCd ?? 3) - sdt;
      if (s.bannerCd <= 0) {
        s.bannerCd = 3;
        for (const os of soldiers) if (os !== s && os.kind === 'summoner' && os.hp > 0 && Math.hypot(os.x - s.x, os.z - s.z) <= 3.0) os.hp = Math.min(os.maxHp, os.hp + os.maxHp * 0.04);
      }
    }
    if (target) {
      s.engagedMobId = target.id;
      const dx = target.x - s.x, dz = target.z - s.z;
      const dist = Math.hypot(dx, dz) || 0.001;
      s.yaw = Math.atan2(dx, dz);
      const atkReach = s.ranged ? 5.5 : (s.golem ? 2.4 : 1.95);
      const stopDist = s.ranged ? 4.4 : 1.55;
      if (dist > stopDist) {
        const step = Math.min(dist - (stopDist - 0.2), spd * sdt);
        s.x += (dx / dist) * step;
        s.z += (dz / dist) * step;
      }
      if (dist <= atkReach && s.atkCd <= 0) {
        s.atkCd = Math.max(0.22, st.soldierAtkCd || 0.8);
        s.hitCount = (s.hitCount || 0) + 1;
        let hitDmg = s.dmg || st.soldierDmg || 14;
        hitDmg = Math.max(1, Math.round(hitDmg * (st.summonerAllyDmgMult || 1)));
        if ((st.summonerFreshBonus || 0) > 0 && Date.now() - (s.bornAt || 0) < 4000) hitDmg = Math.round(hitDmg * (1 + st.summonerFreshBonus));
        if (st.exclusiveSet && st.exclusiveSetKey === 'varB' && !s.hitCount) hitDmg = Math.round(hitDmg * 1.4);
        const isHolyWave = t.branch === 'a' && s.tier === 'paladin' && (s.hitCount % 3 === 0);
        if (s.ranged) {
          emitGearFx({ kind: 'split', from: { x: r2(s.x), y: r2(s.y + 1.1), z: r2(s.z) }, to: { x: r2(target.x), y: r2(target.y + 0.7), z: r2(target.z) } });
          target.rangedAllyHitId = s.id; // 被遠程盟友射中的怪會反擊該盟友
        }
        const bpSum = brPtOf(st);
        let effHit = isHolyWave ? Math.round(hitDmg * 1.35) : hitDmg;
        if (s.ranged && target.flying && bpSum && bpSum.sumAirDmgPct) effHit = Math.round(effHit * (1 + bpSum.sumAirDmgPct));
        applyTowerHit(t, st, target, effHit, by, false);
        if (s.ranged && target.flying && bpSum && bpSum.sumAirMark) target.airMarkLeft = Math.max(target.airMarkLeft || 0, 2.0);
        if (s.golem) {
          const gRad = 2.6 * (1 + ((bpSum && bpSum.sumGolemRadPct) || 0));
          emitGearFx({ kind: 'shock', x: r2(target.x), y: r2(target.y + 0.5), z: r2(target.z) });
          for (const om of hostiles) {
            if (om !== target && !om._dead && Math.hypot(om.x - target.x, om.z - target.z) <= gRad) {
              applyTowerHit(t, st, om, Math.max(1, Math.round(effHit * 0.65)), by, true);
              if (bpSum && bpSum.sumGolemStagger) applyStagger(om, 0.35, 4500, false);
            }
          }
        }
        if (isHolyWave) {
          emitGearFx({ kind: 'shock', x: r2(target.x), y: r2(target.y + 0.6), z: r2(target.z) });
          for (const om of hostiles) {
            if (!om._dead && Math.hypot(om.x - target.x, om.z - target.z) <= 2.4) {
              om.slowLeft = Math.max(om.slowLeft || 0, 1.5);
            }
          }
        }
        emitSoldierHit({ soldierId: s.id, x: r2(target.x), y: r2(target.y + 0.7), z: r2(target.z), kind: 'summoner', tier: s.tier, branch: t.branch || null, cleave: !!isHolyWave });
      }
    } else {
      s.engagedMobId = null;
      // 沿逆向最短路徑往怪物水晶推進
      if (!Array.isArray(s.marchPath) || !s.marchPath.length) {
        s.marchPath = buildSummonerMarchPath(t);
        s.marchIdx = 0;
      }
      if (s.marchIdx < s.marchPath.length) {
        const wp = s.marchPath[s.marchIdx];
        const dx = wp.x - s.x, dz = wp.z - s.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= 0.35) {
          s.marchIdx = Math.min(s.marchPath.length - 1, s.marchIdx + 1);
        } else {
          s.yaw = Math.atan2(dx, dz);
          const step = Math.min(dist, spd * sdt);
          s.x += (dx / dist) * step;
          s.z += (dz / dist) * step;
        }
      }
      // 非戰鬥狀態微幅回血（盟友有存在時間，回血降為每秒 1.5%）
      if (s.hp < s.maxHp) s.hp = Math.min(s.maxHp, s.hp + s.maxHp * 0.015 * sdt);
    }
  }

  // 3. 怪物反擊召喚盟友（傷害隨波次成長；遠程盟友也會被反擊，不會變成打不死）
  const aliveAllies = soldiers.filter((s) => s.kind === 'summoner' && s.hp > 0);
  if (aliveAllies.length) {
    for (const m of hostiles) {
      if (m._dead) continue;
      m.allyHitCd = (m.allyHitCd || 0) - sdt;
      let victim = null, vd = 2.25;
      for (const s of aliveAllies) {
        if (s.hp <= 0 || s.ranged) continue;
        const d = Math.hypot(m.x - s.x, m.z - s.z);
        if (d < vd) { vd = d; victim = s; }
      }
      let bolt = false;
      if (!victim) {
        // 遠程盟友停在 4.4 格外：飛行／Boss 怪，或曾被該遠程盟友射中的怪，會在 5.0 格內反擊
        let rd = 5.0;
        for (const s of aliveAllies) {
          if (s.hp <= 0 || !s.ranged) continue;
          const d = Math.hypot(m.x - s.x, m.z - s.z);
          if (d > rd) continue;
          if (m.flying || m.boss || m.rangedAllyHitId === s.id) { rd = d; victim = s; bolt = true; }
        }
      }
      if (!victim) continue;
      if (m.allyHitCd > 0) continue;
      m.allyHitCd = m.boss ? 0.9 : 1.15;
      let mDmg = mobCounterDamage(m, m.wave || game.endlessWave || 1);
      if (bolt) mDmg = Math.max(1, Math.round(mDmg * 0.85));
      const vt = towerMap.get(victim.towerId);
      const vst = vt ? towerStatsOf(vt) : null;
      if (vst && vst.summonerDmgTakenMult) mDmg = Math.max(1, Math.round(mDmg * vst.summonerDmgTakenMult));
      if (bolt) emitGearFx({ kind: 'split', from: { x: r2(m.x), y: r2(m.y + 0.8), z: r2(m.z) }, to: { x: r2(victim.x), y: r2(victim.y + 0.8), z: r2(victim.z) } });
      victim.hp -= mDmg;
      if (victim.hp <= 0) {
        soldiers = soldiers.filter((x) => x.id !== victim.id);
        // 🛡️ 召喚塔專屬三件套【聖軍降臨】：盟友陣亡原地爆發聖光並治療同塔其他盟友
        if (vt && vst && vst.exclusiveSet && (vst.exclusiveSetKey === 'classic' || vst.exclusiveSetKey === 'hybrid')) {
          const burst = Math.max(1, Math.round((victim.dmg || vst.soldierDmg || 14) * 1.5));
          emitGearFx({ kind: 'shock', x: r2(victim.x), y: r2(victim.y + 0.6), z: r2(victim.z) });
          for (const om of hostiles) {
            if (!om._dead && Math.hypot(om.x - victim.x, om.z - victim.z) <= 2.8) applyTowerHit(vt, vst, om, burst, 'tower:' + vt.id, true);
          }
          for (const os of soldiers) if (os.kind === 'summoner' && os.towerId === vt.id && os.hp > 0) os.hp = Math.min(os.maxHp, os.hp + os.maxHp * 0.2);
        }
      }
    }
  }
}

function statusTick(sdt) {
  // 🦅 浮空群島試飛：沒有坐騎的玩家騎乘時消耗試飛時間，用完自動降落
  if (game.stage === 'sky_islands' && game.phase === 'combat') {
    for (const p of players.values()) {
      if (!p.mounted || validEquippedMount(p.equippedMount, normalizeOwnedMounts(p.ownedMounts))) continue;
      p.trialFlightLeft = (p.trialFlightLeft ?? SKY_TRIAL_FLIGHT_SEC) - sdt;
      if (p.trialFlightLeft <= 0) { p.trialFlightLeft = 0; p.mounted = false; }
    }
  }
  const hasHostile = mobs.some((x) => !x._dead && !(x.charmedLeft > 0));
  for (const m of [...mobs]) {
    if (m._dead) continue;
    if (m.slowLeft > 0) m.slowLeft = Math.max(0, m.slowLeft - sdt);
    for (const k of ['chillLeft', 'markLeft', 'staticLeft', 'bleedLeft', 'electroLeft', 'psychicLeft', 'armorBreakLeft', 'charmVulnLeft']) if (m[k] > 0) m[k] = Math.max(0, m[k] - sdt);
    if (m.charmImmuneLeft > 0) m.charmImmuneLeft = Math.max(0, m.charmImmuneLeft - sdt);
    if (m.bleedLeft > 0 && !m._dead) {
      m.bleedTick = (m.bleedTick || 0) - sdt;
      if (m.bleedTick <= 0) { m.bleedTick = 0.5; damageMob(m.bleedBy || 'tower', m, Math.max(1, Math.round((m.bleedDmg || 1) * 0.5)), false, 0, 'bleed'); }
    }
    if (m.freezeLeft > 0) m.freezeLeft = Math.max(0, m.freezeLeft - sdt);
    if (m.rootLeft > 0) m.rootLeft = Math.max(0, m.rootLeft - sdt);
    if (m.shieldVulnLeft > 0) { m.shieldVulnLeft = Math.max(0, m.shieldVulnLeft - sdt); if (m.shieldVulnLeft <= 0) m.shieldVulnMult = 0; }
    if (m.aceShockVulnLeft > 0) m.aceShockVulnLeft = Math.max(0, m.aceShockVulnLeft - sdt);
    if (m.aceArmorVulnLeft > 0) m.aceArmorVulnLeft = Math.max(0, m.aceArmorVulnLeft - sdt);
    if (m.burnImmune) { m.burnLeft = 0; }
    if (m.burnLeft > 0) {
      m.burnLeft = Math.max(0, m.burnLeft - sdt);
      m._burnAcc = (m._burnAcc || 0) + sdt;
      if (m._burnAcc >= 0.5) {
        m._burnAcc -= 0.5;
        const bdmg = Math.max(1, Math.round((m.burnDmg || 3) * 0.5));
        if (m.burnCannon) withWeaponHit({ dotWk: 'demon_cannon' }, () => damageMob(m.burnBy || 'tower', m, bdmg, false, 0, 'burn'));
        else damageMob(m.burnBy || 'tower', m, bdmg, false, 0, 'burn');
        if (m._dead) continue;
      }
    }
    if (m.charmedLeft > 0) {
      if (!hasHostile && queuedCount() === 0) m.charmedLeft = 0;
      else m.charmedLeft = Math.max(0, m.charmedLeft - sdt);
      // 💜 20261228a 魅惑塔改為卡位防禦塔：移除「魅惑期間每秒流失 6% 最大生命」
      if (m.charmedLeft <= 0) {
        m._charmDrainAcc = 0;
        m.charmImmuneLeft = CHARM_IMMUNE_SEC; // ⚖️ 魅惑結束後 6 秒內不能再被魅惑
        if (m.aceCharmShield) {
          m.aceCharmShield = false;
          for (const sm of mobs) {
            if (sm._dead || sm === m || sm.charmedLeft > 0) continue;
            if (Math.hypot(sm.x - m.x, sm.z - m.z) <= 2.5) sm.slowLeft = Math.max(sm.slowLeft || 0, 2.0);
          }
        }
        if (m.ptCharmVuln > 0) { // ☠️ 迷惑塔科技樹【劇毒侵蝕】：魅惑結束後易傷
          m.charmVulnLeft = Math.max(m.charmVulnLeft || 0, CHARM_IMMUNE_SEC);
          m.charmVulnMult = Math.max(m.charmVulnMult || 1, 1 + m.ptCharmVuln);
          m.ptCharmVuln = 0;
        }
        const poly = game.islandPolys[m.islandId || 0] || (game.fallbackPolys && game.fallbackPolys[m.islandId || 0]) || game.poly;
        if (!m.flying && poly) {
          m.progress = Math.max(0, Math.min(poly.total, m.progress || 0));
          placeMob(m, 1);
        }
      }
    }
  }
}

// ---------- http / ws ----------
// ---------- 帳號：登入 / 註冊 / 進度儲存 ----------
function cleanName(v) { return String(v || '').replace(/[<>&"'\/\\]/g, '').trim().slice(0, 12); }
function readBody(req, limit = 4096) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (c) => { data += c; if (data.length > limit) { reject(new Error('too large')); req.destroy(); } });
    req.on('end', () => resolve(data));
    req.on('error', reject);
  });
}
function json(res, code, obj) { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(JSON.stringify(obj)); }
function cleanSavedItem(it) {
  it = normalizeItem(it);
  if (!it || typeof it.id !== 'string') return null;
  if (it.kind === 'weapon') return WEAPON_DEFS[it.weaponType] ? makeLootRestore(it) : null;
  if (it.kind === 'hammer') return it;
  return null;
}
function makeLootRestore(it) {
  const fresh = makeLootItem('weapon', it.level || 1, it.weaponType);
  return { ...fresh, id: it.id };
}
function profileOut(a) {
  const towerGearBag = normalizeTowerGearBag(a.towerGearBag);
  const towerGearEquipped = normalizeTowerGearEquipped(a.towerGearEquipped, towerGearBag);
  return {
    username: a.username, bestWave: a.bestWave || 0, bestKills: a.bestKills || 0, bestDamage: a.bestDamage || 0,
    equippedGun: cleanSavedItem(a.equippedGun), equippedBlade: cleanSavedItem(a.equippedBlade),
    inventory: (a.inventory || []).map(cleanSavedItem).filter(Boolean).slice(0, 200),
    diamonds: Math.max(0, Number(a.diamonds) || 0),
    redDiamonds: Math.max(0, Math.round(Number(a.redDiamonds) || 0)),
    marketCoins: Math.max(0, Math.round(Number(a.marketCoins) || 0)),
    materials: normalizeMaterials(a.materials),
    magicCores: normalizeMagicCores(a.magicCores),
    corePity: normalizeCorePity(a.corePity),
    plantCores: normalizePlantCores(a.plantCores),
    equippedPlantCoreId: normalizeEquippedPlantCoreId(a.equippedPlantCoreId, normalizePlantCores(a.plantCores)),
    towerPlantCores: normalizeTowerPlantCores(a.towerPlantCores, normalizePlantCores(a.plantCores), a.equippedPlantCoreId),
    bossCosmetics: normalizeBossCosmetics(a.bossCosmetics),
    equippedCosmetics: a.equippedCosmetics || { weapons: {}, footsteps: "" },
    techTree: cleanTech(a.techTree),
    ownedSkins: normalizeOwnedSkins(a.ownedSkins),
    equippedSkin: normalizeOwnedSkins(a.ownedSkins).includes(validSkin(a.equippedSkin)) ? validSkin(a.equippedSkin) : 'default',
    towerLoadout: normalizeLoadout(a.towerLoadout, a.clearedStages),
    towerBranchStats: normalizeTowerBranchStats(a.towerBranchStats),
    towerBranchUnlocked: normalizeTowerBranchUnlocked(a.towerBranchUnlocked, a.towerBranchStats),
    towerBranchLoadout: normalizeTowerBranchLoadout(a.towerBranchLoadout, effectiveTowerBranchUnlocked(a.towerBranchUnlocked, a.towerBranchStats)),
    towerGearBag,
    towerGearEquipped,
    clearedStages: normalizeClearedStages(a.clearedStages),
    supplyBuffs: normalizeSupplyBuffs(a.supplyBuffs),
    playerColor: resolvePlayerColor(a.playerColor, a.key || a.username),
    ownedMounts: normalizeOwnedMounts(a.ownedMounts),
    equippedMount: validEquippedMount(a.equippedMount, normalizeOwnedMounts(a.ownedMounts)),
    mailbox: Array.isArray(a.mailbox) ? a.mailbox : [],
    appearance: normalizeAppearance(a.appearance),
    careerStats: normalizeCareerStats(a.careerStats),
    achievements: normalizeAchievements(a.achievements),
    mastery: normalizeMastery(a.mastery),
    playerExp: normalizePlayerExp(a.playerExp),
    claimedLevelMilestones: normalizeClaimedMilestones(a.claimedLevelMilestones),
    towerMeta: towerMetaPayloadFromRaw(a.towerMeta, a.mastery),
    unlockedMedals: computeUnlockedMedals(a.achievements, a.mastery),
    pinnedMedals: normalizePinnedMedals(a.pinnedMedals, computeUnlockedMedals(a.achievements, a.mastery)),
  };
}
// set_loadout 嚴格驗證：必須剛好 3 座、不重複、且都是 5 種可選防禦塔之一
function validLoadoutInput(list) {
  if (!Array.isArray(list) || list.length !== LOADOUT_SIZE) return false;
  const set = new Set(list);
  return set.size === LOADOUT_SIZE && list.every((k) => typeof k === 'string' && LOADOUT_TOWERS.includes(k));
}
const LOADOUT_ERR = '請選擇 ' + LOADOUT_SIZE + ' 座不重複的防禦塔（8 選 3）';
function loadoutLockError(list, cleared) {
  for (const k of list || []) {
    if (!isTowerUnlocked(k, cleared)) {
      const need = TOWER_UNLOCK_STAGE[k];
      return '「' + (TOWER_DEFS[k]?.name || k) + '」尚未解鎖，需先通關' + ({ plains: '平原', tundra: '冰原', hell: '地獄' }[need] || '');
    }
  }
  return null;
}
function cleanTech(tree) {
  const out = {};
  for (const id of Object.keys(TECH_NODES)) { const lv = techLevel(tree, id); if (lv > 0) out[id] = lv; }
  return out;
}
const authAttempts = new Map();
setInterval(() => { const now = Date.now(); for (const [k, v] of authAttempts) if (now - v.t > 60000) authAttempts.delete(k); }, 60000).unref();
async function handleAuth(req, res, mode) {
  if (req.method !== 'POST') return json(res, 405, { ok: false, error: '只接受 POST' });
  const ip = req.socket.remoteAddress || '?';
  const now = Date.now();
  const att = authAttempts.get(ip) || { n: 0, t: now };
  if (now - att.t > 60000) { att.n = 0; att.t = now; }
  att.n++; authAttempts.set(ip, att);
  // 清掉超過 60 秒沒有再嘗試的 IP 紀錄，避免長期累積
  for (const [k, v] of authAttempts) if (now - v.t > 60000) authAttempts.delete(k);
  if (att.n > 40) return json(res, 429, { ok: false, error: '嘗試次數太多，請稍後再試' });
  let body;
  try { body = JSON.parse(await readBody(req) || '{}'); } catch { return json(res, 400, { ok: false, error: '格式錯誤' }); }
  const name = cleanName(body.username);
  const pw = String(body.password || '');
  if (!name) return json(res, 400, { ok: false, error: '請輸入帳號 / 名字' });
  if (pw.length < 4 || pw.length > 64) return json(res, 400, { ok: false, error: '密碼長度需為 4～64 個字' });
  const key = db.accountKey(name);
  try {
    const acc = await db.getAccount(key);
    if (mode === 'register') {
      if (acc) return json(res, 409, { ok: false, error: '這個帳號已經有人用了，請改用「登入」或換個名字' });
      const created = await db.createAccount(key, name, db.hashPassword(pw));
      if (!created) return json(res, 409, { ok: false, error: '這個帳號已經有人用了' });
      await migrateTechToLevel(key);
      const giftNew = await ensureLoginGiftMail(key);
      return json(res, 200, { ok: true, registered: true, token: db.signToken(key), profile: profileOut(giftNew.profile || created), loginGift: giftNew.delivered });
    }
    // login
    if (!acc) return json(res, 404, { ok: false, error: '找不到這個帳號，請先按「註冊新帳號」' });
    if (!db.verifyPassword(pw, acc.passwordHash)) return json(res, 401, { ok: false, error: '密碼錯誤' });
    const migLogin = await migrateTechToLevel(key);
    const giftLogin = await ensureLoginGiftMail(key);
    return json(res, 200, { ok: true, registered: false, token: db.signToken(key), profile: profileOut(giftLogin.profile || migLogin.profile || acc), loginGift: giftLogin.delivered, techMigrationRefund: takeTechMigNotice(key) });
  } catch (e) {
    console.error('[auth] error:', e.message);
    return json(res, 500, { ok: false, error: '伺服器資料庫暫時無法使用，請稍後再試或用訪客模式' });
  }
}
async function handleProfile(req, res) {
  const auth = String(req.headers.authorization || '');
  const key = db.verifyToken(auth.replace(/^Bearer\s+/i, ''));
  if (!key) return json(res, 401, { ok: false, error: '登入已失效，請重新登入' });
  try {
    const online = findOnlinePlayerByAccountKey(key);
    if (online && !online.metaBusy) await savePlayer(online); // 大廳顯示最新鑽石
    let acc = await db.getAccount(key);
    if (!acc) return json(res, 404, { ok: false, error: '找不到帳號' });
    const migProf = await migrateTechToLevel(key);
    if (migProf.profile) acc = { ...migProf.profile, passwordHash: acc.passwordHash };
    const giftProf = await ensureLoginGiftMail(key); // 記住登入的自動登入也算登入
    if (giftProf.profile) acc = { ...giftProf.profile, passwordHash: acc.passwordHash };
    return json(res, 200, { ok: true, token: auth.replace(/^Bearer\s+/i, ''), profile: profileOut(acc), loginGift: giftProf.delivered, techMigrationRefund: takeTechMigNotice(key) });
  } catch { return json(res, 500, { ok: false, error: '資料庫暫時無法使用' }); }
}


// ---------- 全域科技樹改綁玩家等級（20261223d）：老帳號一次性全額退還舊鑽石並清空舊科技樹 ----------
const TECH_LEVEL_MIG_FLAG = 'techMigratedToLevelV1';
const techMigNotices = new Map(); // key -> 退還鑽石數（登入時提示一次）
async function migrateTechToLevel(key) {
  if (!key) return { changed: false, refund: 0 };
  try {
    let changed = false, refund = 0;
    const r = await serializeMeta(key, () => db.updateMeta(key, (meta) => {
      const grants = Array.isArray(meta.mailGrants) ? [...meta.mailGrants] : [];
      if (grants.includes(TECH_LEVEL_MIG_FLAG)) return { ok: false, error: 'already' };
      refund = legacyTechDiamondSpent(meta.techTree);
      meta.diamonds = Math.max(0, Math.round(meta.diamonds || 0)) + refund;
      meta.techTree = {};
      grants.push(TECH_LEVEL_MIG_FLAG);
      if (refund > 0) {
        const box = Array.isArray(meta.mailbox) ? [...meta.mailbox] : [];
        const mid = 'tech_level_migration_v1';
        if (!box.some((m) => m && m.id === mid)) box.unshift({
          id: mid,
          title: '🧬 全域科技樹改版：退還 ' + refund + ' 鑽石',
          body: '全域科技樹已改為依角色等級免費配點（每升 1 級 +2 點，Lv.50 剛好點滿全部）。你之前花在全域科技樹的 ' + refund + ' 鑽石已全額退還到你的帳戶，舊的科技配置已重置，請用角色等級獲得的科技點重新配點。',
          from: '系統',
          createdAt: new Date().toISOString(),
          claimed: true,
          rewards: {},
        });
        meta.mailbox = box;
      }
      meta.mailGrants = grants;
      changed = true;
      return { ok: true };
    }));
    if (!changed || !r || !r.ok) return { changed: false, refund: 0 };
    if (refund > 0) techMigNotices.set(key, refund);
    return { changed: true, refund, profile: r.profile || null };
  } catch (e) {
    console.error('[tech-migrate] failed:', e.message);
    return { changed: false, refund: 0 };
  }
}
function takeTechMigNotice(key) {
  if (!key || !techMigNotices.has(key)) return 0;
  const v = techMigNotices.get(key); techMigNotices.delete(key); return v;
}

// ---------- 登入福利郵件：每個帳號登入時自動檢查並補發尚未領發過的活動郵件（每封每帳號限一次） ----------
const LOGIN_GIFT_MAILS = [
  {
    id: 'welcome_50k_diamonds_20261221',
    title: '🎁 登入福利：50,000 鑽石',
    body: '歡迎來到方塊小島！這是送給你的 50,000 鑽石登入福利，點下方「領取獎品」即可入帳。每個帳號限領一次。',
    rewards: { diamonds: 50000 },
  },
  {
    id: 'bonus_50k_diamonds_20261221_2',
    title: '🎁 全服加碼：50,000 鑽石',
    body: '感謝大家遊玩方塊小島！這是額外加碼發放的 50,000 鑽石福利，點下方「領取獎品」即可入帳。每個帳號限領一次。',
    rewards: { diamonds: 50000 },
  },
];
// 以帳號存檔中的 mail_grants（已發放活動 ID 清單）防重，而不是看信箱裡還有沒有這封信；
// 即使玩家領完或信件被移除，重登也不會再補發。回傳 { delivered, profile }。
async function ensureLoginGiftMail(key) {
  if (!key) return { delivered: false, profile: null };
  if (!(await premiumShop.loginMailAllowed(key))) return { delivered: false, profile: null }; // 商店上線後的新帳號不發 10 萬鑽石郵件
  try {
    let delivered = false;
    const r = await serializeMeta(key, () => db.updateMeta(key, (meta) => {
      const grants = Array.isArray(meta.mailGrants) ? [...meta.mailGrants] : [];
      const box = Array.isArray(meta.mailbox) ? [...meta.mailbox] : [];
      let changed = false;
      for (const gift of LOGIN_GIFT_MAILS) {
        if (grants.includes(gift.id)) continue;
        if (!box.some((m) => m && m.id === gift.id)) {
          box.unshift({
            id: gift.id,
            title: gift.title,
            body: gift.body,
            from: '系統',
            createdAt: new Date().toISOString(),
            claimed: false,
            rewards: { ...gift.rewards },
          });
          delivered = true;
        }
        grants.push(gift.id);
        changed = true;
      }
      if (!changed) return { ok: true };
      meta.mailbox = box;
      meta.mailGrants = grants;
      return { ok: true };
    }));
    if (!r || !r.ok) return { delivered: false, profile: null };
    return { delivered, profile: r.profile || null };
  } catch (e) {
    console.error('[mail] login gift failed:', e.message);
    return { delivered: false, profile: null };
  }
}
// 大廳：科技樹升級 / 造型購買與裝備（用登入權杖驗證）
// Layer 3: Reusable per-account atomic lock & append-only JSONL security/economy audit log
const withAccountLock = db.withAccountLock;
function serializeMeta(key, fn) { return withAccountLock(key, fn); }

const premiumShop = createPremiumShopServer({ auditLog: (...a) => auditLog(...a) });
const premiumBoost = createPremiumBoostServer({
  auditLog: (...a) => auditLog(...a),
  send: (...a) => send(...a),
  getRooms: () => rooms,
  broadcastToRoom: (room, payload) => { if (room && rooms.has(room.code)) withRoom(room, () => broadcast(payload)); },
});
const premiumShopTrade = createPremiumShopTradeServer({
  auditLog: (...a) => auditLog(...a),
  send: (...a) => send(...a),
  boostServer: premiumBoost,
  onEquippedChange: (p) => { if (p && p.room && rooms.has(p.room.code)) withRoom(p.room, () => broadcast({ type: 'player_weapon_changed', id: p.id, equippedWeapon: publicWeaponOf(p) })); },
});
const AUDIT_LOG_FILE = process.env.VOXEL_AUDIT_LOG || path.join(db.getDataDir(), 'audit.log');
let auditDirReady = false;
function auditLog(event, detail = {}) {
  try {
    if (!auditDirReady) { fs.mkdirSync(path.dirname(AUDIT_LOG_FILE), { recursive: true }); auditDirReady = true; }
    const line = JSON.stringify({ ts: new Date().toISOString(), event, ...detail }) + '\n';
    fs.promises.appendFile(AUDIT_LOG_FILE, line, 'utf8').catch(() => {});
  } catch {}
}
async function handleMeta(req, res, kind) {
  if (req.method !== 'POST') return json(res, 405, { ok: false, error: '只接受 POST' });
  let body;
  try { body = JSON.parse(await readBody(req) || '{}'); } catch { return json(res, 400, { ok: false, error: '格式錯誤' }); }
  const auth = String(req.headers.authorization || '');
  const key = db.verifyToken(body.token || auth.replace(/^Bearer\s+/i, ''));
  if (!key) return json(res, 401, { ok: false, error: '請先登入帳號才能使用大廳（訪客的鑽石不會永久保存）' });
  const online = findOnlinePlayerByAccountKey(key);
  try {
    await migrateTechToLevel(key); // 必須在 serializeMeta 之外呼叫，避免同一帳號的序列鎖互相等待
    const result = await serializeMeta(key, async () => {
      // 先把線上玩家尚未寫入的進度（含剛賣武器得到的鑽石）存檔，再以資料庫為準
      if (online) { await savePlayer(online); online.metaBusy = true; }
      const acctForLv = await db.getAccount(key);
      const acctPlayerLevel = playerLevelFromExp(normalizePlayerExp(acctForLv && acctForLv.playerExp));
      let outcome = null;
      const r = await db.updateMeta(key, (meta) => {
        meta.ownedSkins = normalizeOwnedSkins(meta.ownedSkins);
        meta.techTree = cleanTech(meta.techTree);
        meta.towerLoadout = normalizeLoadout(meta.towerLoadout, meta.clearedStages);
        if (kind === 'loadout') {
          if (!validLoadoutInput(body.loadout)) { outcome = LOADOUT_ERR; return { ok: false, error: LOADOUT_ERR }; }
          const lockErr = loadoutLockError(body.loadout, meta.clearedStages);
          if (lockErr) { outcome = lockErr; return { ok: false, error: lockErr }; }
          meta.towerLoadout = normalizeLoadout(body.loadout, meta.clearedStages);
          outcome = { action: 'loadout', towerLoadout: meta.towerLoadout };
          return { ok: true };
        }
        if (kind === 'color') {
          const c = validPlayerColor(body.color);
          if (!c) { outcome = '無效的顏色'; return { ok: false, error: outcome }; }
          meta.playerColor = c;
          outcome = { action: 'color', color: c };
          return { ok: true };
        }
        if (kind === 'appearance') {
          meta.appearance = normalizeAppearance(body.appearance);
          outcome = { action: 'appearance', appearance: meta.appearance };
          return { ok: true };
        }
        if (kind === 'medals') {
          const unlocked = computeUnlockedMedals(meta.achievements, meta.mastery);
          meta.pinnedMedals = normalizePinnedMedals(body.pinnedMedals, unlocked);
          outcome = { action: 'medals', pinnedMedals: meta.pinnedMedals };
          return { ok: true };
        }
        if (kind === 'buy_mount' || kind === 'equip_mount') {
          const mid = String(body.mountId || 'sky_bird');
          const mt = MOUNTS[mid];
          meta.ownedMounts = normalizeOwnedMounts(meta.ownedMounts);
          if (!mt) { outcome = '未知的坐騎'; return { ok: false, error: outcome }; }
          if (kind === 'equip_mount' || body.action === 'equip') {
            if (!meta.ownedMounts.includes(mid)) { outcome = '尚未擁有這個坐騎'; return { ok: false, error: outcome }; }
            meta.equippedMount = mid;
            outcome = { action: 'equip_mount', mountId: mid };
            return { ok: true };
          }
          if (meta.ownedMounts.includes(mid)) { outcome = '已經擁有這個坐騎了'; return { ok: false, error: outcome }; }
          if (meta.diamonds < mt.cost) { outcome = '鑽石不足（需要 ' + mt.cost + '💎）'; return { ok: false, error: outcome }; }
          meta.diamonds -= mt.cost;
          meta.ownedMounts.push(mid);
          meta.equippedMount = mid;
          outcome = { action: 'buy_mount', mountId: mid, cost: mt.cost };
          return { ok: true };
        }
        if (kind === 'reset_tech') {
          const refund = globalTechSpentPoints(meta.techTree);
          if (!Object.keys(meta.techTree).length) { outcome = '目前尚未點任何科技'; return { ok: false, error: outcome }; }
          meta.techTree = {};
          outcome = { action: 'reset_tech', refund };
          return { ok: true };
        }
        if (kind === 'shop') {
          if (chestReqLocked('acc:' + key, body)) { outcome = '操作太快了，請稍候再試'; return { ok: false, error: outcome }; }
          const sr = mutateShop(meta, body);
          if (!sr.ok) { outcome = sr.error; return { ok: false, error: sr.error }; }
          outcome = sr.outcome;
          return { ok: true };
        }
        if (kind === 'gear') {
          if (body.action === 'fuse') {
            const fu = fuseTowerGear(meta, body);
            if (!fu.ok) { outcome = fu.error; return { ok: false, error: fu.error }; }
            outcome = fu.outcome;
            return { ok: true };
          }
          if (body.action === 'reforge') {
            const rf = reforgeGear(meta, body);
            if (!rf.ok) { outcome = rf.error; return { ok: false, error: rf.error }; }
            outcome = rf.outcome;
            return { ok: true };
          }
          const gr = mutateTowerGear(meta, body);
          if (!gr.ok) { outcome = gr.error; return { ok: false, error: gr.error }; }
          outcome = gr.outcome;
          return { ok: true };
        }
        if (kind === 'upgrade') {
          const id = String(body.nodeId || '');
          const node = TECH_NODES[id];
          if (!node) { outcome = '未知的科技項目'; return { ok: false, error: outcome }; }
          const lv = techLevel(meta.techTree, id);
          const chkA = checkGlobalTechUpgrade(meta.techTree, id, acctPlayerLevel);
          if (!chkA.ok) { outcome = chkA.error; return { ok: false, error: outcome }; }
          meta.techTree[id] = lv + 1;
          outcome = { action: 'upgrade', nodeId: id, level: lv + 1, cost: 1 };
          return { ok: true };
        }
        const sid = String(body.skinId || '');
        const skin = SKINS[sid];
        if (!skin) { outcome = '未知的造型'; return { ok: false, error: outcome }; }
        const action = body.action === 'buy' ? 'buy' : 'equip';
        if (action === 'buy') {
          if (meta.ownedSkins.includes(sid)) { outcome = '已經擁有這個造型了'; return { ok: false, error: outcome }; }
          if (meta.diamonds < skin.cost) { outcome = '鑽石不足（需要 ' + skin.cost + '💎）'; return { ok: false, error: outcome }; }
          meta.diamonds -= skin.cost;
          meta.ownedSkins.push(sid);
          meta.equippedSkin = sid; // 購買後直接換上
          outcome = { action: 'buy', skinId: sid, cost: skin.cost };
          return { ok: true };
        }
        if (!meta.ownedSkins.includes(sid)) { outcome = '尚未擁有這個造型'; return { ok: false, error: outcome }; }
        meta.equippedSkin = sid;
        outcome = { action: 'equip', skinId: sid, cost: 0 };
        return { ok: true };
      });
      return { r, outcome };
    });
    if (online) online.metaBusy = false;
    const { r, outcome } = result;
    if (r.missing) return json(res, 404, { ok: false, error: '找不到帳號' });
    if (!r.ok) return json(res, 400, { ok: false, error: r.error || '無法完成', profile: r.profile ? profileOut(r.profile) : undefined });
    const profile = profileOut(r.profile);
    // Layer 3: Audit economy/meta mutations
    auditLog('meta_action', { account: key, kind, diamonds: profile.diamonds, redDiamonds: profile.redDiamonds || 0, action: outcome && outcome.action ? outcome.action : kind });
    // 同步到線上玩家（跨所有房間）
    for (const q of allOnlinePlayers()) {
      if (q.accountKey !== key) continue;
      withRoom(q.room, () => {
      q.diamonds = profile.diamonds; q.redDiamonds = Math.max(0, Math.round(profile.redDiamonds || 0));
      applyTech(q, profile.techTree);
      q.ownedSkins = profile.ownedSkins;
      q.skin = profile.equippedSkin;
      q.appearance = normalizeAppearance(profile.appearance);
      q.careerStats = normalizeCareerStats(profile.careerStats);
      q.achievements = normalizeAchievements(profile.achievements);
      q.mastery = normalizeMastery(profile.mastery);
      q.pinnedMedals = normalizePinnedMedals(profile.pinnedMedals, computeUnlockedMedals(q.achievements, q.mastery));
      checkAndAwardAchievements(q);
      q.towerLoadout = normalizeLoadout(profile.towerLoadout, profile.clearedStages);
      q.towerGearBag = normalizeTowerGearBag(profile.towerGearBag);
      q.towerGearEquipped = normalizeTowerGearEquipped(profile.towerGearEquipped, q.towerGearBag);
      q.clearedStages = normalizeClearedStages(profile.clearedStages);
      q.supplyBuffs = normalizeSupplyBuffs(profile.supplyBuffs);
      q.ownedMounts = profile.ownedMounts; q.equippedMount = profile.equippedMount;
      if (!q.equippedMount) q.mounted = false;
      if (q.playerColor !== profile.playerColor) {
        q.playerColor = profile.playerColor;
        const oc = playerColorOf(q);
        let ch = false;
        for (const t of towers) if (t.ownerId === q.id) { t.ownerColor = oc; ch = true; }
        if (ch) broadcast({ type: 'towers_sync', towers: towers.map(publicTower) });
      }
      sendStageCards(q);
      if ((game.crystalState === 'dormant' || game.crystalState === 'ready' || game.gameover || inHub())) {
        q.activeLoadout = [...q.towerLoadout];
      }
      syncPlayerTowersGear(q);
      syncPlayerTowerTech(q);
      if (refreshCoreMaxHp()) broadcast({ type: 'core_max_changed', ...gameInfo() });
      send(q.ws, metaPayload(q));
      });
    }
    return json(res, 200, { ok: true, profile, result: outcome, refund: outcome && outcome.refund });
  } catch (e) {
    if (online) online.metaBusy = false;
    console.error('[meta] error:', e.message);
    return json(res, 500, { ok: false, error: '資料庫暫時無法使用，請稍後再試' });
  }
}

// 每位登入玩家的進度儲存（延遲合併寫入）
function scheduleSave(p, delay = 1500) {
  if (!p || !p.accountKey) return;
  if (p.saveTimer) return;
  p.saveTimer = setTimeout(() => { p.saveTimer = null; savePlayer(p); }, delay);
}
async function savePlayer(p) {
  if (!p || !p.accountKey) return;
  if (p.metaBusy) { scheduleSave(p, 800); return; } // 大廳交易進行中：稍後再存，避免用舊鑽石覆蓋
  if (p.saveTimer) { clearTimeout(p.saveTimer); p.saveTimer = null; }
  const pg = (p.room && p.room.state && p.room.state.game) || game;
  p.bestWave = Math.max(p.bestWave || 0, pg && (pg.crystalState === 'active' || pg.gameover) ? pg.endlessWave || 0 : 0);
  p.bestKills = Math.max(p.bestKills || 0, p.kills || 0);
  p.bestDamage = Math.max(p.bestDamage || 0, Math.round(p.damageDealt || 0));
  try {
    ensurePlayerProgression(p);
    await db.saveProgress(p.accountKey, { bestWave: p.bestWave, bestKills: p.bestKills, bestDamage: p.bestDamage, equippedGun: p.equippedGun, equippedBlade: p.equippedBlade, inventory: p.inventory, diamonds: p.diamonds || 0, towerGearBag: p.towerGearBag || [], towerGearEquipped: p.towerGearEquipped || {}, clearedStages: normalizeClearedStages(p.clearedStages), supplyBuffs: normalizeSupplyBuffs(p.supplyBuffs), careerStats: p.careerStats, achievements: p.achievements, mastery: p.mastery, pinnedMedals: p.pinnedMedals, playerExp: p.playerExp, claimedLevelMilestones: p.claimedLevelMilestones, towerMeta: p.towerMeta, redDiamonds: Math.max(0, Math.round(p.redDiamonds || 0)), marketCoins: Math.max(0, Math.round(p.marketCoins || 0)), materials: normalizeMaterials(p.materials), magicCores: normalizeMagicCores(p.magicCores), corePity: normalizeCorePity(p.corePity), plantCores: normalizePlantCores(p.plantCores), equippedPlantCoreId: normalizeEquippedPlantCoreId(p.equippedPlantCoreId, normalizePlantCores(p.plantCores)), towerPlantCores: normalizeTowerPlantCores(p.towerPlantCores, normalizePlantCores(p.plantCores), p.equippedPlantCoreId), bossCosmetics: normalizeBossCosmetics(p.bossCosmetics), towerBranchStats: normalizeTowerBranchStats(p.towerBranchStats), towerBranchUnlocked: normalizeTowerBranchUnlocked(p.towerBranchUnlocked, p.towerBranchStats), towerBranchLoadout: normalizeTowerBranchLoadout(p.towerBranchLoadout, effectiveTowerBranchUnlocked(p.towerBranchUnlocked, p.towerBranchStats)) });
  } catch (e) { console.error('[db] save failed:', e.message); }
}
setInterval(() => { for (const p of allOnlinePlayers()) if (p.accountKey) savePlayer(p); }, 30000).unref();



// ==================== 主城玩家資料查看 & 玩家市場系統（已移除直接玩家交易）====================
function syncOnlineAccountFromProfile(accountKey, profile) {
  if (!accountKey || !profile) return;
  const key = String(accountKey).trim().toLowerCase();
  const bag = normalizeTowerGearBag(profile.towerGearBag);
  const eq = normalizeTowerGearEquipped(profile.towerGearEquipped, bag);
  for (const q of allOnlinePlayers()) {
    if (q.accountKey !== key) continue;
    q.diamonds = Math.max(0, Math.round(profile.diamonds || 0));
    q.marketCoins = Math.max(0, Math.round(profile.marketCoins || 0));
    q.towerGearBag = bag;
    q.towerGearEquipped = eq;
    q.materials = normalizeMaterials(profile.materials);
    q.magicCores = normalizeMagicCores(profile.magicCores);
    q.corePity = normalizeCorePity(profile.corePity);
    q.plantCores = normalizePlantCores(profile.plantCores);
    q.equippedPlantCoreId = normalizeEquippedPlantCoreId(profile.equippedPlantCoreId, q.plantCores);
    q.towerPlantCores = normalizeTowerPlantCores(profile.towerPlantCores, q.plantCores, q.equippedPlantCoreId);
    q.bossCosmetics = normalizeBossCosmetics(profile.bossCosmetics);
    send(q.ws, metaPayload(q));
  }
}

function notifySellerSaleOnline(sellerAccount, saleInfo) {
  const key = String(sellerAccount || '').trim().toLowerCase();
  if (!key) return;
  const pending = market.getPendingEarningsSummary(key);
  for (const q of allOnlinePlayers()) {
    if (q.accountKey !== key) continue;
    send(q.ws, metaPayload(q));
    send(q.ws, {
      type: 'market_sale_notify',
      itemName: saleInfo.itemName,
      grossPrice: saleInfo.grossPrice,
      tax: saleInfo.tax,
      netPayout: saleInfo.netPayout,
      qty: saleInfo.qty,
      pendingEarnings: pending.amount,
    });
  }
}

setInterval(() => {
  market.sweepExpiredListings({
    auditLog,
    onExpiredReturn: (sellerKey, profile, listing) => {
      syncOnlineAccountFromProfile(sellerKey, profile);
      for (const q of allOnlinePlayers()) {
        if (q.accountKey !== sellerKey) continue;
        send(q.ws, { type: 'market_notice', message: '⏰ 上架滿 48 小時的「' + ((listing.itemData && listing.itemData.name) || '物品') + '」已自動下架並安全退回背包' });
      }
    },
  }).catch((e) => console.error('[market] sweep error:', e.message));
}, 60000).unref();

function handleInspectPlayer(me, msg) {
  const isSelf = !!msg.self || Number(msg.targetId) === me.id || !msg.targetId;
  const target = isSelf ? me : players.get(Number(msg.targetId));
  if (!isSelf) {
    if (game.phase !== 'hub') return send(me.ws, { type: 'trade_error', reason: '僅能在主城安全島查看其他玩家資料' });
    if (!target) return send(me.ws, { type: 'trade_error', reason: '找不到該玩家或已離開' });
    if (Math.hypot(target.x - me.x, target.z - me.z) > 6.5) return send(me.ws, { type: 'trade_error', reason: '距離太遠，請靠近該玩家再按 E' });
  }
  ensurePlayerProgression(target);
  checkAndAwardAchievements(target, { silent: !isSelf });

  const cleared = normalizeClearedStages(target.clearedStages);
  const loadout = normalizeLoadout(target.towerLoadout, cleared);
  const bag = normalizeTowerGearBag(target.towerGearBag);
  const eq = normalizeTowerGearEquipped(target.towerGearEquipped, bag);
  const byId = new Map(bag.map((g) => [g.id, g]));
  const unlockedMedals = playerUnlockedMedals(target);
  const pinnedMedals = normalizePinnedMedals(target.pinnedMedals, unlockedMedals);

  const towersInfo = loadout.map((tk) => ({
    type: tk,
    masteryLv: playerTowerMasteryLevel(target, tk),
    gears: (eq[tk] || []).map((id) => byId.get(id)).filter(Boolean),
  }));

  send(me.ws, {
    type: 'player_profile',
    profile: {
      id: target.id,
      name: target.name,
      account: !!target.accountKey,
      isSelf,
      gold: Math.floor(target.gold || 0),
      diamonds: target.diamonds || 0,
      redDiamonds: target.redDiamonds || 0,
      marketCoins: Math.max(0, Math.round(target.marketCoins || 0)),
      color: playerColorOf(target),
      skin: target.skin || 'default',
      appearance: normalizeAppearance(target.appearance),
      bestWave: target.bestWave || 0,
      bestKills: target.bestKills || 0,
      bestDamage: target.bestDamage || 0,
      clearedStages: cleared,
      towerLoadout: loadout,
      towers: towersInfo,
      careerStats: target.careerStats,
      achievements: target.achievements,
      mastery: target.mastery,
      playerLevel: playerLevelPayload(target),
      towerMeta: towerMetaPayload(target),
      unlockedMedals,
      pinnedMedals,
      ownedSkinsCount: Array.isArray(target.ownedSkins) ? target.ownedSkins.length : 1,
      gearBagCount: bag.length,
      canTrade: false,
      tradeDisabledReason: '',
    },
  });
}


// ==================== 💎 魔核鑑定 / 13 塔植核 / Boss 3D 塔飾品 ====================
async function runPlantCoreMetaMutation(me, mutator, errType = 'plant_core_error') {
  if (me.metaBusy || me.metaStarting) { send(me.ws, { type: errType, reason: '帳號資料處理中，請稍候再試' }); return null; }
  if (me.accountKey) {
    me.metaStarting = true;
    try { await savePlayer(me); }
    finally { me.metaStarting = false; }
    if (me.metaBusy || me._replaced) { send(me.ws, { type: errType, reason: '帳號資料處理中，請稍候再試' }); return null; }
    me.metaBusy = true;
    try {
      let extra = null;
      const res = await db.withAccountLock(me.accountKey, () => db.updateMeta(me.accountKey, (meta) => {
        const r = mutator(meta);
        if (!r || !r.ok) return r || { ok: false, error: '操作失敗' };
        extra = r;
        return { ok: true };
      }));
      if (!res || !res.ok) {
        send(me.ws, { type: errType, reason: (res && res.error) || '操作失敗' });
        return null;
      }
      syncOnlineAccountFromProfile(me.accountKey, res.profile);
      return { profile: res.profile, extra };
    } catch (e) {
      console.error('[plant-core] meta mutation failed:', e);
      send(me.ws, { type: errType, reason: '伺服器處理失敗，請稍後再試' });
      return null;
    } finally {
      me.metaBusy = false;
    }
  } else {
    const meta = {
      materials: normalizeMaterials(me.materials),
      magicCores: normalizeMagicCores(me.magicCores),
      corePity: normalizeCorePity(me.corePity),
      plantCores: normalizePlantCores(me.plantCores),
      equippedPlantCoreId: normalizeEquippedPlantCoreId(me.equippedPlantCoreId, normalizePlantCores(me.plantCores)),
      towerPlantCores: normalizeTowerPlantCores(me.towerPlantCores, normalizePlantCores(me.plantCores), me.equippedPlantCoreId),
      bossCosmetics: normalizeBossCosmetics(me.bossCosmetics),
    };
    const r = mutator(meta);
    if (!r || !r.ok) {
      send(me.ws, { type: errType, reason: (r && r.error) || '操作失敗' });
      return null;
    }
    me.materials = normalizeMaterials(meta.materials);
    me.magicCores = normalizeMagicCores(meta.magicCores);
    me.corePity = normalizeCorePity(meta.corePity);
    me.plantCores = normalizePlantCores(meta.plantCores);
    me.equippedPlantCoreId = normalizeEquippedPlantCoreId(meta.equippedPlantCoreId, me.plantCores);
    me.towerPlantCores = normalizeTowerPlantCores(meta.towerPlantCores, me.plantCores, me.equippedPlantCoreId);
    me.bossCosmetics = normalizeBossCosmetics(meta.bossCosmetics);
    send(me.ws, metaPayload(me));
    return { profile: meta, extra: r };
  }
}

async function handleMagicCoreIdentify(me, msg) {
  if (game.phase !== 'hub') return send(me.ws, { type: 'plant_core_error', reason: '僅限主城安全島鑑定魔核' });
  const coreKey = String(msg.coreKey || '').trim();
  const count = Math.max(1, Math.min(5, Math.round(Number(msg.count) || 1)));
  if (!MAGIC_CORES[coreKey]) return send(me.ws, { type: 'plant_core_error', reason: '無效的魔核類型' });
  const out = await runPlantCoreMetaMutation(me, (meta) => {
    const mc = normalizeMagicCores(meta.magicCores);
    if ((mc[coreKey] || 0) < count) return { ok: false, error: `${MAGIC_CORES[coreKey].name}數量不足（持有 ${mc[coreKey] || 0}）` };
    const cores = normalizePlantCores(meta.plantCores);
    if (cores.length + count > PLANT_CORE_MAX_BAG) {
      return { ok: false, error: `植核背包空間不足（上限 ${PLANT_CORE_MAX_BAG} 顆），請先繼承或上架出售多餘植核` };
    }
    const mats = normalizeMaterials(meta.materials);
    const bc = normalizeBossCosmetics(meta.bossCosmetics);
    let pity = normalizeCorePity(meta.corePity);
    const results = [];
    const appChance = techOf(me).appraiseChance || 0;
    for (let i = 0; i < count; i++) {
      const r = identifyMagicCore({ coreKey, corePity: pity, appraiseChance: appChance });
      if (!r.ok) return r;
      mc[coreKey] -= 1;
      pity = r.nextPity;
      if (r.resultKind === 'plant_core' && r.plantCore) {
        const drawRes = applyWeaponDrawToBag(cores, r.plantCore);
        cores.length = 0;
        for (const c of drawRes.cores) cores.push(c);
        r.duplicate = !!drawRes.duplicate;
        r.expGain = drawRes.expGain || 0;
        r.levelBefore = drawRes.levelBefore || 1;
        r.levelAfter = drawRes.levelAfter || 1;
        r.rarityUpgraded = !!drawRes.rarityUpgraded;
        if (drawRes.targetWeapon) r.plantCore = drawRes.targetWeapon;
      } else if (r.resultKind === 'boss_cosmetic' && r.cosmeticKey) {
        const alreadyOwned = (bc.owned[r.cosmeticKey] || 0) > 0;
        bc.owned[r.cosmeticKey] = (bc.owned[r.cosmeticKey] || 0) + 1;
        if (alreadyOwned) { mats.lord_essence = (mats.lord_essence || 0) + 1; r.duplicateBonusEssence = 1; }
      } else if (r.resultKind === 'materials' && r.materials) {
        for (const [mk, mv] of Object.entries(r.materials)) {
          mats[mk] = (mats[mk] || 0) + mv;
        }
      }
      results.push(r);
    }
    meta.magicCores = mc;
    meta.corePity = pity;
    meta.plantCores = cores;
    meta.materials = mats;
    meta.bossCosmetics = bc;
    return { ok: true, results, coreKey, nextPity: pity };
  });
  if (out && out.extra) {
    send(me.ws, { type: 'magic_core_identify_ok', coreKey: out.extra.coreKey, results: out.extra.results, corePity: out.extra.nextPity });
  }
}

async function handlePlantCoreEquip(me, msg) {
  if (game.phase !== 'hub') return send(me.ws, { type: 'plant_core_error', reason: '請在主城安全島更換裝備武器' });
  const coreId = String(msg.coreId || '').trim();
  const out = await runPlantCoreMetaMutation(me, (meta) => {
    const cores = normalizePlantCores(meta.plantCores);
    const target = cores.find((c) => c.id === coreId) || cores.find((c) => c.weaponKey === STARTER_WEAPON_KEY) || cores[0];
    if (!target) return { ok: false, error: '找不到該把武器植核' };
    meta.plantCores = cores;
    meta.equippedPlantCoreId = target.id;
    meta.towerPlantCores = {};
    return { ok: true, equippedPlantCoreId: target.id, weapon: target, towerPlantCores: {} };
  });
  if (out && out.extra) {
    broadcast({ type: 'player_weapon_changed', id: me.id, equippedWeapon: publicWeaponOf(me) });
    send(me.ws, { type: 'plant_core_equip_ok', equippedPlantCoreId: out.extra.equippedPlantCoreId, weapon: out.extra.weapon, towerPlantCores: {} });
  }
}

async function handleWeaponUpgrade(me, msg) {
  if (game.phase !== 'hub') return send(me.ws, { type: 'plant_core_error', reason: '僅限主城安全島進行武器升級' });
  const coreId = String(msg.coreId || '').trim();
  const out = await runPlantCoreMetaMutation(me, (meta) => {
    const cores = normalizePlantCores(meta.plantCores);
    const idx = cores.findIndex((c) => c.id === coreId);
    if (idx < 0) return { ok: false, error: '找不到該把武器' };
    const r = upgradeWeaponCore(cores[idx], meta.materials);
    if (!r.ok) return r;
    cores[idx] = r.weapon;
    meta.plantCores = cores;
    meta.materials = r.materials;
    return { ok: true, core: r.weapon, cost: r.cost };
  });
  if (out && out.extra) {
    if (me.accountKey) auditLog('weapon_upgrade', { account: me.accountKey, weaponKey: out.extra.core.weaponKey, level: out.extra.core.level });
    broadcast({ type: 'player_weapon_changed', id: me.id, equippedWeapon: publicWeaponOf(me) });
    send(me.ws, { type: 'weapon_upgrade_ok', core: out.extra.core, cost: out.extra.cost });
  }
}

async function handleWeaponEnhance(me, msg) {
  if (game.phase !== 'hub') return send(me.ws, { type: 'plant_core_error', reason: '僅限主城安全島進行特效強化' });
  const coreId = String(msg.coreId || '').trim();
  const out = await runPlantCoreMetaMutation(me, (meta) => {
    const cores = normalizePlantCores(meta.plantCores);
    const idx = cores.findIndex((c) => c.id === coreId);
    if (idx < 0) return { ok: false, error: '找不到該把武器' };
    const r = enhanceWeaponVfx(cores[idx], meta.materials);
    if (!r.ok) return r;
    cores[idx] = r.weapon;
    meta.plantCores = cores;
    meta.materials = r.materials;
    return { ok: true, core: r.weapon, cost: r.cost };
  });
  if (out && out.extra) {
    if (me.accountKey) auditLog('weapon_enhance', { account: me.accountKey, weaponKey: out.extra.core.weaponKey, vfxTier: out.extra.core.vfxTier });
    broadcast({ type: 'player_weapon_changed', id: me.id, equippedWeapon: publicWeaponOf(me) });
    send(me.ws, { type: 'weapon_enhance_ok', core: out.extra.core, cost: out.extra.cost });
  }
}

async function handleWeaponAwaken(me, msg) {
  if (game.phase !== 'hub') return send(me.ws, { type: 'plant_core_error', reason: '僅限主城安全島進行武器覺醒' });
  const coreId = String(msg.coreId || '').trim();
  const out = await runPlantCoreMetaMutation(me, (meta) => {
    const cores = normalizePlantCores(meta.plantCores);
    const idx = cores.findIndex((c) => c.id === coreId);
    if (idx < 0) return { ok: false, error: '找不到該把武器' };
    const r = awakenWeaponCore(cores[idx], meta.materials);
    if (!r.ok) return r;
    cores[idx] = r.weapon;
    meta.plantCores = cores;
    meta.materials = r.materials;
    return { ok: true, core: r.weapon, cost: r.cost };
  });
  if (out && out.extra) {
    if (me.accountKey) auditLog('weapon_awaken', { account: me.accountKey, weaponKey: out.extra.core.weaponKey });
    broadcast({ type: 'player_weapon_changed', id: me.id, equippedWeapon: publicWeaponOf(me) });
    send(me.ws, { type: 'weapon_awaken_ok', core: out.extra.core, cost: out.extra.cost });
  }
}

async function handleWeaponTransmog(me, msg) {
  if (game.phase !== 'hub') return send(me.ws, { type: 'plant_core_error', reason: '僅限主城安全島進行武器幻化' });
  const coreId = String(msg.coreId || '').trim();
  const targetKey = String(msg.targetWeaponKey || '').trim();
  const out = await runPlantCoreMetaMutation(me, (meta) => {
    const cores = normalizePlantCores(meta.plantCores);
    const idx = cores.findIndex((c) => c.id === coreId);
    if (idx < 0) return { ok: false, error: '找不到該把武器' };
    const r = transmogWeaponCore(cores[idx], targetKey, cores, meta.materials);
    if (!r.ok) return r;
    cores[idx] = r.weapon;
    meta.plantCores = cores;
    meta.materials = r.materials;
    return { ok: true, core: r.weapon, cost: r.cost };
  });
  if (out && out.extra) {
    if (me.accountKey) auditLog('weapon_transmog', { account: me.accountKey, weaponKey: out.extra.core.weaponKey, transmogKey: out.extra.core.transmogKey });
    broadcast({ type: 'player_weapon_changed', id: me.id, equippedWeapon: publicWeaponOf(me) });
    send(me.ws, { type: 'weapon_transmog_ok', core: out.extra.core, cost: out.extra.cost });
  }
}


async function handleWeaponAscend(me, msg) {
  if (game.phase !== 'hub') return send(me.ws, { type: 'plant_core_error', reason: '僅限主城安全島進行武器進階' });
  const coreId = String(msg.coreId || '').trim();
  const out = await runPlantCoreMetaMutation(me, (meta) => {
    const cores = normalizePlantCores(meta.plantCores);
    const idx = cores.findIndex((c) => c.id === coreId);
    if (idx < 0) return { ok: false, error: '找不到該把武器' };
    const r = ascendWeaponCore(cores[idx], meta.materials);
    if (!r.ok) return r;
    cores[idx] = r.weapon;
    meta.plantCores = cores;
    meta.materials = r.materials;
    return { ok: true, ...r, core: r.weapon };
  });
  if (out && out.extra) {
    if (me.accountKey) auditLog('weapon_ascend', { account: me.accountKey, weaponKey: out.extra.core.weaponKey, success: out.extra.success, prevTier: out.extra.prevTier, newTier: out.extra.newTier, newPity: out.extra.newPity });
    broadcast({ type: 'player_weapon_changed', id: me.id, equippedWeapon: publicWeaponOf(me) });
    send(me.ws, {
      type: 'weapon_ascend_result',
      success: out.extra.success,
      prevTier: out.extra.prevTier,
      newTier: out.extra.newTier,
      prevPity: out.extra.prevPity,
      newPity: out.extra.newPity,
      effectiveRate: out.extra.effectiveRate,
      cost: out.extra.cost,
      core: out.extra.core,
    });
  }
}

async function handleWeaponTemplateRoll(me, msg) {
  if (game.phase !== 'hub') return send(me.ws, { type: 'plant_core_error', reason: '僅限主城安全島刷取武器模板' });
  const coreId = String(msg.coreId || '').trim();
  const mode = msg.mode === undefined ? 'all' : msg.mode;
  if (mode !== 'all') return send(me.ws, { type: 'plant_core_error', reason: '已移除單格刷新，請使用全部刷新' });
  const out = await runPlantCoreMetaMutation(me, (meta) => {
    const cores = normalizePlantCores(meta.plantCores);
    const idx = cores.findIndex((c) => c.id === coreId);
    if (idx < 0) return { ok: false, error: '找不到該把武器' };
    const r = rollWeaponTemplate(cores[idx], meta.materials, mode);
    if (!r.ok) return r;
    cores[idx] = r.weapon;
    meta.plantCores = cores;
    meta.materials = r.materials;
    return { ok: true, mode: r.mode, rolledSlots: r.rolledSlots, core: r.weapon, cost: r.cost };
  });
  if (out && out.extra) {
    if (me.accountKey) auditLog('weapon_template_roll', { account: me.accountKey, weaponKey: out.extra.core.weaponKey, mode: out.extra.mode, rolledSlots: out.extra.rolledSlots });
    broadcast({ type: 'player_weapon_changed', id: me.id, equippedWeapon: publicWeaponOf(me) });
    send(me.ws, { type: 'weapon_template_roll_ok', mode: out.extra.mode, rolledSlots: out.extra.rolledSlots, core: out.extra.core, cost: out.extra.cost });
  }
}

async function handleWeaponTemplateLock(me, msg) {
  if (game.phase !== 'hub') return send(me.ws, { type: 'plant_core_error', reason: '僅限主城安全島鎖定模板欄位' });
  const coreId = String(msg.coreId || '').trim();
  const slot = String(msg.slot || '').trim();
  const out = await runPlantCoreMetaMutation(me, (meta) => {
    const cores = normalizePlantCores(meta.plantCores);
    const idx = cores.findIndex((c) => c.id === coreId);
    if (idx < 0) return { ok: false, error: '找不到該把武器' };
    const r = toggleWeaponTemplateLock(cores[idx], slot, meta.materials);
    if (!r.ok) return r;
    cores[idx] = r.weapon;
    meta.plantCores = cores;
    meta.materials = r.materials;
    return { ok: true, slot: r.slot, locked: r.locked, core: r.weapon, cost: r.cost };
  });
  if (out && out.extra) {
    if (me.accountKey) auditLog('weapon_template_lock', { account: me.accountKey, weaponKey: out.extra.core.weaponKey, slot: out.extra.slot, locked: out.extra.locked });
    send(me.ws, { type: 'weapon_template_lock_ok', slot: out.extra.slot, locked: out.extra.locked, core: out.extra.core, cost: out.extra.cost });
  }
}

const dismantleLocks = new Set();
const completedDismantles = new WeakMap();
const completedAccountDismantles = new Map();

function dismantleRequestSet(me) {
  if (me.accountKey) {
    if (!completedAccountDismantles.has(me.accountKey)) completedAccountDismantles.set(me.accountKey, new Set());
    return completedAccountDismantles.get(me.accountKey);
  }
  if (!completedDismantles.has(me)) completedDismantles.set(me, new Set());
  return completedDismantles.get(me);
}

function dismantleRoomPhase(me) {
  if (me.room) {
    if (me.room === activeRoom) return game.phase;
    return me.room.state && me.room.state.game ? me.room.state.game.phase : game.phase;
  }
  return game.phase;
}

async function handleWeaponDismantle(me, msg) {
  const requestId = typeof msg.requestId === 'string' ? msg.requestId : '';
  const fail = (reason) => send(me.ws, { type: 'weapon_dismantle_error', requestId, reason });
  if (!/^[A-Za-z0-9_-]{8,80}$/.test(requestId)) return fail('無效的分解請求');
  if (dismantleRoomPhase(me) !== 'hub') return fail('僅限主城安全島分解武器');
  const seen = dismantleRequestSet(me);
  if (seen.has(requestId)) return fail('這筆分解請求已經處理過，請勿重複送出');
  if (me.metaBusy || me.metaStarting || me._replaced) return fail('帳號資料處理中，請稍候再試');
  const account = me.accountKey || '';
  if (account && dismantleLocks.has(account)) return fail('帳號資料處理中，請稍候再試');
  if (account) dismantleLocks.add(account);
  try {
    const out = await runPlantCoreMetaMutation(me, (meta) => {
      if (dismantleRoomPhase(me) !== 'hub') return { ok: false, error: '僅限主城安全島分解武器' };
      if (me._replaced) return { ok: false, error: '帳號已在其他地方登入' };
      if (seen.has(requestId)) return { ok: false, error: '這筆分解請求已經處理過，請勿重複送出' };
      const r = applyWeaponDismantle(meta, msg.coreIds, msg.confirmed === true);
      return r;
    }, 'weapon_dismantle_error');
    if (!out || !out.extra) return;
    seen.add(requestId);
    if (seen.size > 200) seen.delete(seen.values().next().value);
    const r = out.extra;
    if (me.accountKey) auditLog('weapon_dismantle', { account: me.accountKey, requestId, weapons: r.weapons, rewards: r.rewards });
    send(me.ws, { type: 'weapon_dismantle_ok', requestId, count: r.count, removedIds: r.removedIds, rewards: r.rewards, materials: r.materials, essenceRefund: r.essenceRefund, templateBonus: r.templateBonus });
    const peers = me.room && me.room.state && me.room.state.players ? me.room.state.players.values() : players.values();
    for (const q of peers) {
      if (!q || q === me || !q.ws || q.ws.readyState !== 1) continue;
      if (me.accountKey && q.accountKey === me.accountKey) {
        send(q.ws, metaPayload(q));
      } else {
        // 同房玩家只看到這次分解獲得的材料，不公開其他玩家的完整背包
        send(q.ws, { type: 'player_weapon_dismantled', id: me.id, name: me.name, count: r.count, rewards: r.rewards });
      }
    }
  } finally {
    if (account) dismantleLocks.delete(account);
  }
}

async function handleWeaponFavorite(me, msg) {
  if (dismantleRoomPhase(me) !== 'hub') return send(me.ws, { type: 'weapon_dismantle_error', reason: '僅限主城安全島設定收藏武器' });
  if (typeof msg.coreId !== 'string' || !msg.coreId || typeof msg.favorite !== 'boolean') {
    return send(me.ws, { type: 'weapon_dismantle_error', reason: '無效的收藏請求' });
  }
  const out = await runPlantCoreMetaMutation(me, (meta) => {
    if (dismantleRoomPhase(me) !== 'hub' || me._replaced) return { ok: false, error: '目前無法設定收藏武器' };
    const cores = normalizePlantCores(meta.plantCores);
    const c = cores.find((x) => x.id === msg.coreId);
    if (!c) return { ok: false, error: '找不到該把武器' };
    if (msg.favorite) c.favorite = true;
    else delete c.favorite;
    meta.plantCores = cores;
    return { ok: true, coreId: c.id, favorite: msg.favorite };
  }, 'weapon_dismantle_error');
  if (out && out.extra) send(me.ws, { type: 'weapon_favorite_ok', coreId: out.extra.coreId, favorite: out.extra.favorite });
}

async function handlePlantCoreSocket(me, msg) {
  if (game.phase !== 'hub') return send(me.ws, { type: 'plant_core_error', reason: '請在主城安全島嵌入或更換防禦塔植核' });
  const towerType = String(msg.towerType || '').trim();
  const coreId = String(msg.coreId || '').trim();
  if (!PLANT_CORE_DEFS[towerType]) return send(me.ws, { type: 'plant_core_error', reason: '未知的防禦塔類型' });
  const out = await runPlantCoreMetaMutation(me, (meta) => {
    const cores = normalizePlantCores(meta.plantCores);
    const tpc = normalizeTowerPlantCores(meta.towerPlantCores, cores, meta.equippedPlantCoreId);
    const prevId = tpc[towerType] || '';
    if (!coreId) {
      delete tpc[towerType];
      meta.towerPlantCores = tpc;
      if (meta.equippedPlantCoreId === prevId) {
        const remaining = Object.values(tpc);
        meta.equippedPlantCoreId = remaining.length ? remaining[0] : '';
      }
      return { ok: true, towerType, coreId: '', newlySocketed: false, towerPlantCores: tpc, equippedPlantCoreId: meta.equippedPlantCoreId };
    }
    const target = cores.find((c) => c.id === coreId);
    if (!target) return { ok: false, error: '找不到該顆植核' };
    if (target.towerType !== towerType) return { ok: false, error: '此植核不屬於該座防禦塔' };
    tpc[towerType] = coreId;
    meta.towerPlantCores = tpc;
    if (!meta.equippedPlantCoreId || meta.equippedPlantCoreId === prevId) {
      meta.equippedPlantCoreId = coreId;
    }
    return { ok: true, towerType, coreId, newlySocketed: !prevId, towerPlantCores: tpc, equippedPlantCoreId: meta.equippedPlantCoreId };
  });
  if (out && out.extra) {
    if (me.accountKey) auditLog('plant_core_socket', { account: me.accountKey, towerType, coreId });
    send(me.ws, { type: 'plant_core_socket_ok', ...out.extra });
  }
}

async function handlePlantCoreSetAce(me, msg) {
  if (game.phase !== 'hub') return send(me.ws, { type: 'plant_core_error', reason: '請在主城安全島指定出戰王牌塔' });
  const towerType = String(msg.towerType || '').trim();
  const rawCoreId = String(msg.coreId || '').trim();
  const out = await runPlantCoreMetaMutation(me, (meta) => {
    const cores = normalizePlantCores(meta.plantCores);
    const tpc = normalizeTowerPlantCores(meta.towerPlantCores, cores, meta.equippedPlantCoreId);
    let cid = rawCoreId;
    if (!cid && towerType && tpc[towerType]) cid = tpc[towerType];
    if (!cid) {
      meta.equippedPlantCoreId = '';
      return { ok: true, equippedPlantCoreId: '', towerType: '' };
    }
    const target = cores.find((c) => c.id === cid);
    if (!target) return { ok: false, error: '找不到該顆植核' };
    tpc[target.towerType] = cid;
    meta.towerPlantCores = tpc;
    meta.equippedPlantCoreId = cid;
    return { ok: true, equippedPlantCoreId: cid, towerType: target.towerType, towerPlantCores: tpc };
  });
  if (out && out.extra) {
    send(me.ws, { type: 'plant_core_equip_ok', ...out.extra });
  }
}

async function handlePlantCoreStarUp(me, msg) {
  if (game.phase !== 'hub') return send(me.ws, { type: 'plant_core_error', reason: '僅限主城安全島進行植核升星' });
  const coreId = String(msg.coreId || '').trim();
  const fodderIds = Array.isArray(msg.fodderIds) ? msg.fodderIds.map((x) => String(x || '').trim()).filter(Boolean) : [];
  const out = await runPlantCoreMetaMutation(me, (meta) => {
    const cores = normalizePlantCores(meta.plantCores);
    const tpc = normalizeTowerPlantCores(meta.towerPlantCores, cores, meta.equippedPlantCoreId);
    const eqId = normalizeEquippedPlantCoreId(meta.equippedPlantCoreId, cores);
    const socketedSet = new Set(Object.values(tpc));
    const idx = cores.findIndex((c) => c.id === coreId);
    if (idx < 0) return { ok: false, error: '找不到目標植核' };
    const fodders = [];
    for (const fid of fodderIds) {
      if (fid === eqId || socketedSet.has(fid)) {
        return { ok: false, error: '已嵌入星盤或指定為王牌的植核不可作為升星素材，請先卸下' };
      }
      const fc = cores.find((c) => c.id === fid);
      if (!fc) return { ok: false, error: '找不到選取的升星素材植核' };
      fodders.push(fc);
    }
    const r = starUpPlantCore(cores[idx], fodders);
    if (!r.ok) return r;
    const consumedSet = new Set(r.consumedIds);
    cores[idx] = r.core;
    meta.plantCores = cores.filter((c) => !consumedSet.has(c.id));
    meta.towerPlantCores = normalizeTowerPlantCores(tpc, meta.plantCores, eqId);
    return { ok: true, core: r.core, nextStars: r.nextStars, consumedIds: r.consumedIds };
  });
  if (out && out.extra) {
    if (me.accountKey) auditLog('plant_core_star_up', { account: me.accountKey, coreId, nextStars: out.extra.nextStars, consumed: out.extra.consumedIds });
    send(me.ws, { type: 'plant_core_star_up_ok', core: out.extra.core, nextStars: out.extra.nextStars, consumedIds: out.extra.consumedIds });
  }
}

async function handlePlantCoreUpgrade(me, msg) {
  if (game.phase !== 'hub') return send(me.ws, { type: 'plant_core_error', reason: '僅限主城安全島升級植核' });
  const coreId = String(msg.coreId || '').trim();
  const out = await runPlantCoreMetaMutation(me, (meta) => {
    const cores = normalizePlantCores(meta.plantCores);
    const idx = cores.findIndex((c) => c.id === coreId);
    if (idx < 0) return { ok: false, error: '找不到該顆植核' };
    const r = upgradePlantCore(cores[idx], meta.materials);
    if (!r.ok) return r;
    cores[idx] = r.core;
    meta.plantCores = cores;
    meta.materials = r.materials;
    return { ok: true, core: r.core, cost: r.cost };
  });
  if (out && out.extra) send(me.ws, { type: 'plant_core_upgrade_ok', core: out.extra.core, cost: out.extra.cost });
}

async function handlePlantCoreReroll(me, msg) {
  if (game.phase !== 'hub') return send(me.ws, { type: 'plant_core_error', reason: '僅限主城安全島洗鍊植核' });
  const coreId = String(msg.coreId || '').trim();
  const lockTraitIndex = Number.isInteger(msg.lockTraitIndex) ? msg.lockTraitIndex : -1;
  const out = await runPlantCoreMetaMutation(me, (meta) => {
    const cores = normalizePlantCores(meta.plantCores);
    const idx = cores.findIndex((c) => c.id === coreId);
    if (idx < 0) return { ok: false, error: '找不到該顆植核' };
    const r = rerollPlantCore(cores[idx], meta.materials, lockTraitIndex, Math.random, techOf(me).smithDiscount || 0);
    if (!r.ok) return r;
    cores[idx] = r.core;
    meta.plantCores = cores;
    meta.materials = r.materials;
    return { ok: true, core: r.core, cost: r.cost };
  });
  if (out && out.extra) send(me.ws, { type: 'plant_core_reroll_ok', core: out.extra.core, cost: out.extra.cost });
}

async function handlePlantCoreInherit(me, msg) {
  if (game.phase !== 'hub') return send(me.ws, { type: 'plant_core_error', reason: '僅限主城安全島進行植核繼承' });
  const mainCoreId = String(msg.mainCoreId || '').trim();
  const donorCoreId = String(msg.donorCoreId || '').trim();
  const donorTraitIndex = Number.isInteger(msg.donorTraitIndex) ? msg.donorTraitIndex : -1;
  const replaceTraitIndex = Number.isInteger(msg.replaceTraitIndex) ? msg.replaceTraitIndex : -1;
  const out = await runPlantCoreMetaMutation(me, (meta) => {
    const cores = normalizePlantCores(meta.plantCores);
    const eqId = normalizeEquippedPlantCoreId(meta.equippedPlantCoreId, cores);
    if (donorCoreId === eqId) return { ok: false, error: '副植核目前裝備為王牌，請先卸下再作為繼承材料' };
    const mIdx = cores.findIndex((c) => c.id === mainCoreId);
    const dIdx = cores.findIndex((c) => c.id === donorCoreId);
    if (mIdx < 0 || dIdx < 0) return { ok: false, error: '找不到主植核或副植核' };
    const r = inheritPlantCore(cores[mIdx], cores[dIdx], meta.materials, { donorTraitIndex, replaceTraitIndex });
    if (!r.ok) return r;
    cores[mIdx] = r.core;
    cores.splice(dIdx, 1);
    meta.plantCores = cores;
    meta.materials = r.materials;
    meta.equippedPlantCoreId = normalizeEquippedPlantCoreId(eqId, cores);
    return { ok: true, core: r.core, consumedDonorId: r.consumedDonorId, cost: r.cost };
  });
  if (out && out.extra) send(me.ws, { type: 'plant_core_inherit_ok', core: out.extra.core, consumedDonorId: out.extra.consumedDonorId });
}

async function handleBossCosmeticEquip(me, msg) {
  if (game.phase !== 'hub') return send(me.ws, { type: 'plant_core_error', reason: '請在主城安全島更換防禦塔飾品' });
  const towerType = String(msg.towerType || '').trim();
  const cosmeticKey = String(msg.cosmeticKey || '').trim();
  if (!TOWER_DEFS[towerType]) return send(me.ws, { type: 'plant_core_error', reason: '無效的防禦塔類型' });
  const out = await runPlantCoreMetaMutation(me, (meta) => {
    const bc = normalizeBossCosmetics(meta.bossCosmetics);
    if (!cosmeticKey) {
      delete bc.equipped[towerType];
      meta.bossCosmetics = bc;
      return { ok: true, towerType, cosmeticKey: '' };
    }
    if (!BOSS_COSMETICS[cosmeticKey] || (bc.owned[cosmeticKey] || 0) < 1) {
      return { ok: false, error: '尚未擁有此 Boss 3D 塔飾品' };
    }
    bc.equipped[towerType] = cosmeticKey;
    meta.bossCosmetics = bc;
    return { ok: true, towerType, cosmeticKey };
  });
  if (out && out.extra) send(me.ws, { type: 'boss_cosmetic_equip_ok', towerType: out.extra.towerType, cosmeticKey: out.extra.cosmeticKey });
}

function handleSetAceTower(me, msg) {
  return send(me.ws, { type: 'plant_core_error', reason: '防禦塔已不再裝配植核，植核現為玩家武器' });
}
function _legacyHandleSetAceTower(me, msg) {
  if (game.phase !== 'combat') return send(me.ws, { type: 'plant_core_error', reason: '戰鬥中才能切換場上王牌塔' });
  const tid = Number(msg.towerId);
  const t = towerById.get(tid);
  if (!t || t.ownerId !== me.id) return send(me.ws, { type: 'plant_core_error', reason: '只能將自己的防禦塔設為王牌塔' });
  const eqCore = getEquippedPlantCoreOf(me);
  if (!eqCore) return send(me.ws, { type: 'plant_core_error', reason: '你尚未裝備王牌植核' });
  if (t.type !== eqCore.towerType) return send(me.ws, { type: 'plant_core_error', reason: `目前裝備的「${eqCore.name}」僅能指定在${TOWER_DEFS[eqCore.towerType]?.name || eqCore.towerType}上` });
  for (const tw of towers) if (tw.ownerId === me.id && tw.aceCore) tw.aceCore = null;
  t.aceCore = eqCore;
  recomputeAuras();
  if (t.type === 'barracks') syncBarracksSoldiers(t);
  broadcast({ type: 'towers_sync', towers: towers.map(publicTower) });
  send(me.ws, { type: 'set_ace_tower_ok', towerId: t.id, aceCoreName: eqCore.name });
}

function handleTowerSocketCore(me, msg) {
  return send(me.ws, { type: 'plant_core_error', reason: '防禦塔已不再裝配植核，植核現為玩家武器' });
}
function _legacyHandleTowerSocketCore(me, msg) {
  if (game.phase !== 'combat') return send(me.ws, { type: 'plant_core_error', reason: '戰鬥關卡中才能在防禦塔上裝配植核' });
  const tid = Number(msg.towerId);
  const t = towerById.get(tid);
  if (!t || t.ownerId !== me.id) return send(me.ws, { type: 'plant_core_error', reason: '只能操作自己建造的防禦塔' });
  const rawCoreId = msg.coreId === null || msg.coreId === undefined ? '' : String(msg.coreId).trim();
  if (!rawCoreId) {
    t.aceCore = null;
    recomputeAuras();
    if (t.type === 'barracks') syncBarracksSoldiers(t);
    broadcast({ type: 'towers_sync', towers: towers.map(publicTower) });
    send(me.ws, { type: 'tower_socket_core_ok', towerId: t.id, prevTowerId: null, core: null });
    return;
  }
  const bag = Array.isArray(me.plantCores) ? me.plantCores : [];
  const core = bag.find((c) => c && c.id === rawCoreId);
  if (!core) return send(me.ws, { type: 'plant_core_error', reason: '背包中找不到指定的植核' });
  if (core.towerType !== t.type) {
    return send(me.ws, { type: 'plant_core_error', reason: `「${core.name}」僅能裝配在${TOWER_DEFS[core.towerType]?.name || core.towerType}上` });
  }
  let prevTowerId = null;
  for (const oldT of towers) {
    if (oldT.id !== t.id && oldT.ownerId === me.id && oldT.aceCore && oldT.aceCore.id === core.id) {
      oldT.aceCore = null;
      prevTowerId = oldT.id;
      if (oldT.type === 'barracks') syncBarracksSoldiers(oldT);
    }
  }
  t.aceCore = {
    ...core,
    stars: Math.max(1, Math.round(Number(core.stars) || 1)),
    mult: plantCoreEffectivePower(core),
    substats: Array.isArray(core.traits) ? core.traits : [],
    mechanicKey: PLANT_CORE_DEFS[core.towerType]?.mechanicKey || '',
  };
  recomputeAuras();
  if (t.type === 'barracks') syncBarracksSoldiers(t);
  broadcast({ type: 'towers_sync', towers: towers.map(publicTower) });
  send(me.ws, { type: 'tower_socket_core_ok', towerId: t.id, prevTowerId, core: publicTower(t).aceCore });
}

function handleLegacyDirectTradeReject(me) {
  send(me.ws, {
    type: 'trade_error',
    reason: '直接玩家交易已取消，請改用大廳的「🏪 玩家市場」以市場幣安全交易！',
  });
}

async function handleMarketBrowse(me, msg) {
  if (game.phase !== 'hub') return send(me.ws, { type: 'market_error', reason: '僅限主城安全島使用玩家市場' });
  await market.sweepExpiredListings({ auditLog, onExpiredReturn: (k, prof) => syncOnlineAccountFromProfile(k, prof) });
  const listings = market.browseListings(me.accountKey || '', {
    query: msg.query,
    itemKind: msg.itemKind,
    rarity: msg.rarity,
    towerType: msg.towerType,
    sort: msg.sort,
  });
  const pending = me.accountKey ? market.getPendingEarningsSummary(me.accountKey) : { amount: 0, count: 0, logs: [] };
  const gate = me.accountKey ? market.canAccountListOnMarket(me) : { ok: false, reason: '請先登入正式帳號才能在玩家市場交易' };
  send(me.ws, {
    type: 'market_browse_result',
    listings,
    marketCoins: Math.max(0, Math.round(me.marketCoins || 0)),
    pendingEarnings: pending.amount,
    canList: gate.ok,
    listGateReason: gate.reason,
    taxRate: market.MARKET_TAX_RATE,
    marketStats: market.computeMarketStats(),
    recentMarketSales: market.getRecentMarketSales(12),
    serverNow: Date.now(),
  });
}

async function handleMarketMyState(me) {
  if (game.phase !== 'hub') return send(me.ws, { type: 'market_error', reason: '僅限主城安全島使用玩家市場' });
  await market.sweepExpiredListings({ auditLog, onExpiredReturn: (k, prof) => syncOnlineAccountFromProfile(k, prof) });
  if (!me.accountKey) {
    return send(me.ws, {
      type: 'market_my_state_result',
      loggedIn: false,
      myListings: [],
      pendingEarnings: 0,
      saleLogs: [],
      tradableItems: [],
      canList: false,
      listGateReason: '請先登入正式帳號才能在玩家市場上架或領取收益',
      marketCoins: 0,
      taxRate: market.MARKET_TAX_RATE,
      maxActiveListings: market.MARKET_MAX_ACTIVE_PER_SELLER,
      serverNow: Date.now(),
    });
  }
  const st = market.getMyMarketState(me.accountKey, me);
  send(me.ws, {
    type: 'market_my_state_result',
    loggedIn: true,
    marketCoins: Math.max(0, Math.round(me.marketCoins || 0)),
    ...st,
  });
}

async function handleMarketListItem(me, msg) {
  if (game.phase !== 'hub') return send(me.ws, { type: 'market_error', reason: '僅限主城安全島上架商品' });
  if (!me.accountKey) return send(me.ws, { type: 'market_error', reason: '請先登入正式帳號才能上架商品' });
  if (me.metaBusy) return send(me.ws, { type: 'market_error', reason: '帳號資料處理中，請稍候再試' });
  await savePlayer(me);
  me.metaBusy = true;
  try {
    const res = await market.createListing({
      accountKey: me.accountKey,
      itemKind: msg.itemKind || 'tower_gear',
      itemId: msg.itemId,
      quantity: msg.quantity === undefined ? 1 : msg.quantity,
      price: msg.price,
      unitPrice: msg.unitPrice,
      auditLog,
    });
    if (!res.ok) return send(me.ws, { type: 'market_error', reason: res.error || '上架失敗' });
    syncOnlineAccountFromProfile(me.accountKey, res.profile);
    const delaySec = Math.ceil((res.delayMs || 0) / 1000);
    send(me.ws, {
      type: 'market_list_ok',
      listingId: res.listing.id,
      price: res.listing.price,
      unitPrice: res.listing.unitPrice,
      quantity: res.listing.quantity,
      delaySec,
      visibleAt: res.listing.visibleAt,
      itemName: (res.listing.itemData && res.listing.itemData.name) || '物品',
    });
  } catch (e) {
    console.error('[market] list error:', e);
    send(me.ws, { type: 'market_error', reason: '上架失敗，請稍後再試' });
  } finally {
    me.metaBusy = false;
  }
}

async function handleMarketCancelListing(me, msg) {
  if (game.phase !== 'hub') return send(me.ws, { type: 'market_error', reason: '僅限主城安全島操作市場' });
  if (!me.accountKey) return send(me.ws, { type: 'market_error', reason: '請先登入正式帳號' });
  if (me.metaBusy) return send(me.ws, { type: 'market_error', reason: '帳號資料處理中，請稍候再試' });
  await savePlayer(me);
  me.metaBusy = true;
  try {
    const res = await market.cancelListing({
      accountKey: me.accountKey,
      listingId: msg.listingId,
      auditLog,
    });
    if (!res.ok) return send(me.ws, { type: 'market_error', reason: res.error || '下架失敗' });
    syncOnlineAccountFromProfile(me.accountKey, res.profile);
    send(me.ws, {
      type: 'market_cancel_ok',
      listingId: res.listing.id,
      itemName: (res.listing.itemData && res.listing.itemData.name) || '物品',
    });
  } catch (e) {
    console.error('[market] cancel error:', e);
    send(me.ws, { type: 'market_error', reason: '下架失敗，請稍後再試' });
  } finally {
    me.metaBusy = false;
  }
}

async function handleMarketBuyListing(me, msg) {
  if (game.phase !== 'hub') return send(me.ws, { type: 'market_error', reason: '僅限主城安全島購買市場商品' });
  if (!me.accountKey) return send(me.ws, { type: 'market_error', reason: '請先登入正式帳號才能在玩家市場購買' });
  if (me.metaBusy) return send(me.ws, { type: 'market_error', reason: '帳號資料處理中，請稍候再試' });
  await savePlayer(me);
  me.metaBusy = true;
  try {
    const res = await market.buyListing({
      buyerAccount: me.accountKey,
      listingId: msg.listingId,
      buyQty: msg.buyQty === undefined ? 1 : msg.buyQty,
      auditLog,
    });
    if (!res.ok) return send(me.ws, { type: 'market_error', reason: res.error || '購買失敗' });
    syncOnlineAccountFromProfile(me.accountKey, res.buyerProfile);
    const itemName = (res.listing.itemData && res.listing.itemData.name) || '物品';
    notifySellerSaleOnline(res.sellerAccount, {
      itemName,
      qty: res.buyQty,
      grossPrice: res.grossPrice,
      tax: res.tax,
      netPayout: res.netPayout,
    });
    send(me.ws, {
      type: 'market_buy_ok',
      listingId: res.listing.id,
      itemName,
      price: res.grossPrice,
      buyQty: res.buyQty,
      unitPrice: res.unitPrice,
      remaining: res.remaining,
      marketCoins: Math.max(0, Math.round(res.buyerProfile.marketCoins || 0)),
    });
  } catch (e) {
    console.error('[market] buy error:', e);
    send(me.ws, { type: 'market_error', reason: '購買失敗，請稍後再試' });
  } finally {
    me.metaBusy = false;
  }
}

async function handleMarketClaimEarnings(me) {
  if (game.phase !== 'hub') return send(me.ws, { type: 'market_error', reason: '僅限主城安全島領取市場收益' });
  if (!me.accountKey) return send(me.ws, { type: 'market_error', reason: '請先登入正式帳號' });
  if (me.metaBusy) return send(me.ws, { type: 'market_error', reason: '帳號資料處理中，請稍候再試' });
  await savePlayer(me);
  me.metaBusy = true;
  try {
    const res = await market.claimPendingEarnings({
      accountKey: me.accountKey,
      auditLog,
    });
    if (!res.ok) return send(me.ws, { type: 'market_error', reason: res.error || '領取失敗' });
    syncOnlineAccountFromProfile(me.accountKey, res.profile);
    send(me.ws, {
      type: 'market_claim_ok',
      claimedAmount: res.claimedAmount,
      marketCoins: Math.max(0, Math.round(res.profile.marketCoins || 0)),
    });
  } catch (e) {
    console.error('[market] claim error:', e);
    send(me.ws, { type: 'market_error', reason: '領取失敗，請稍後再試' });
  } finally {
    me.metaBusy = false;
  }
}

// ==================== 主城安全島 / 主題關卡流程 ====================
let lastLandmarkSeed = 0;
function nextLandmarkSeed() {
  let s = ((Math.random() * 0xffffffff) >>> 0) || 1;
  if (s === lastLandmarkSeed) s = ((s + 0x9e3779b9) >>> 0) || 1;
  lastLandmarkSeed = s;
  return s;
}
function launchLeftSec() { return game.phase === 'launching' ? Math.max(0, Math.ceil(game.launchLeft)) : 0; }
function resultLeftSec() { return (game.phase === 'victory' || game.phase === 'gameover') ? Math.max(0, Math.ceil(game.resultLeft)) : 0; }
function phaseInfo() {
  return {
    phase: game.phase, stage: game.stage, biome: game.biome, landmarkSeed: game.landmarkSeed, pillars: game.pillars,
    launchStage: game.launchStage, launchDifficulty: game.launchDifficulty || 'normal', launchLeft: launchLeftSec(), launchBy: game.launchBy || '',
    selectedStageId: game.selectedStageId || null, selectedDifficulty: game.selectedDifficulty || 'normal', selectedPreviewMissionId: game.selectedPreviewMissionId || null, lastPlayedStage: game.lastPlayedStage || null,
    result: game.result, resultLeft: resultLeftSec(),
    retreatVotes: [...game.retreatVotes],
    crop: cropInfo(),
  };
}
function stageCardsFor(p) {
  const cleared = normalizeClearedStages(p && p.clearedStages);
  return STAGE_IDS.map((id) => {
    const st = STAGES[id];
    return { id, unlocked: stageUnlocked(id, cleared), cleared: cleared.includes(id), requires: st.requires };
  });
}
function sendStageCards(p) { send(p.ws, { type: 'stage_cards', cards: stageCardsFor(p), clearedStages: normalizeClearedStages(p.clearedStages), supplyBuffs: normalizeSupplyBuffs(p.supplyBuffs) }); sendMissionBoard(p); }

// 發一件防禦塔裝備進帳號倉庫（達到裝備庫上限時自動分解換鑽）
function grantGear(p, gear) {
  if (!gear) return { gear: null, autoDismantled: 0 };
  p.towerGearBag = normalizeTowerGearBag(p.towerGearBag);
  let autoDismantled = 0;
  if (p.towerGearBag.length < TOWER_GEAR_MAX_BAG) p.towerGearBag.push(gear);
  else { autoDismantled = gearDismantleValue(gear); p.diamonds = (p.diamonds || 0) + autoDismantled; }
  p.careerStats = normalizeCareerStats(p.careerStats);
  p.careerStats.gearsCollected += 1;
  if (gear.rarity === 'mythic') p.careerStats.mythicFound += 1;
  return { gear, autoDismantled };
}

// ==================== 🔁 斷線自動重連：保留本局進度與防禦塔歸屬 ====================
// 關卡進行中（非主城）斷線時，以帳號（登入玩家）或重連 token（訪客）暫存本局快照；
// 10 分鐘內回到同一場關卡就還原，並把原本的防禦塔重新綁到新的 player.id。回主城／開新局時全部清空。
const RUN_SNAPSHOT_TTL_MS = 10 * 60 * 1000;
let runSnapshots = new Map(); // key -> snapshot
let runSerial = 0;
const runSnapKey = (p) => (p.accountKey ? 'acc:' + p.accountKey : (p.reconnectToken ? 'guest:' + p.reconnectToken : null));
function clearRunSnapshots() { runSnapshots.clear(); }
function pruneRunSnapshots() {
  const now = Date.now();
  for (const [k, v] of runSnapshots) if (now - v.at > RUN_SNAPSHOT_TTL_MS || v.runSerial !== runSerial) runSnapshots.delete(k);
}
setInterval(() => { for (const r of [...rooms.values()]) withRoom(r, pruneRunSnapshots); }, 60000).unref();
function saveRunSnapshot(p) {
  if (game.phase === 'hub' || p._replaced) return;
  const key = runSnapKey(p);
  if (!key) return;
  runSnapshots.set(key, {
    at: Date.now(), runSerial, oldId: p.id, phase: game.phase,
    gold: p.gold, hp: p.hp, kills: p.kills, damageDealt: p.damageDealt || 0, towerStats: p.towerStats || {}, matchTowersBuilt: p.matchTowersBuilt || 0,
    runBuffs: p.runBuffs ? { ...p.runBuffs } : null, // 🔁 重連保留本局三選一加成（含個人防禦塔上限）
    inventory: p.inventory, equippedGun: p.equippedGun, equippedBlade: p.equippedBlade,
    x: p.x, y: p.y, z: p.z, yaw: p.yaw,
    guest: !p.accountKey ? {
      diamonds: p.diamonds || 0, redDiamonds: p.redDiamonds || 0, techTree: p.techTree || {}, skin: p.skin, ownedSkins: p.ownedSkins,
      towerLoadout: p.towerLoadout, activeLoadout: p.activeLoadout, towerGearBag: p.towerGearBag, towerGearEquipped: p.towerGearEquipped,
      clearedStages: p.clearedStages, supplyBuffs: p.supplyBuffs, playerColor: p.playerColor, ownedMounts: p.ownedMounts, equippedMount: p.equippedMount, appearance: normalizeAppearance(p.appearance),
    } : null,
  });
}
function restoreRunSnapshot(p) {
  if (game.phase === 'hub') return false;
  const key = runSnapKey(p);
  if (!key) return false;
  pruneRunSnapshots();
  const snap = runSnapshots.get(key);
  if (!snap) return false;
  runSnapshots.delete(key);
  if (snap.guest) {
    const g = snap.guest;
    p.diamonds = g.diamonds; p.skin = g.skin || p.skin; p.ownedSkins = g.ownedSkins || p.ownedSkins;
    p.towerLoadout = g.towerLoadout || p.towerLoadout; p.activeLoadout = g.activeLoadout || p.activeLoadout;
    p.towerGearBag = g.towerGearBag || p.towerGearBag; p.towerGearEquipped = g.towerGearEquipped || p.towerGearEquipped;
    p.clearedStages = g.clearedStages || p.clearedStages; p.supplyBuffs = g.supplyBuffs || p.supplyBuffs;
    p.playerColor = g.playerColor; p.ownedMounts = g.ownedMounts || p.ownedMounts; p.equippedMount = g.equippedMount || ''; p.appearance = normalizeAppearance(g.appearance);
    applyTech(p, g.techTree || {});
  }
  if (snap.runBuffs && typeof snap.runBuffs === 'object') p.runBuffs = { ...snap.runBuffs };
  p.gold = snap.gold; p.kills = snap.kills; p.damageDealt = snap.damageDealt; p.towerStats = snap.towerStats || {}; p.matchTowersBuilt = snap.matchTowersBuilt || 0;
  if (Array.isArray(snap.inventory)) p.inventory = snap.inventory;
  if (snap.equippedGun) p.equippedGun = snap.equippedGun;
  if (snap.equippedBlade) p.equippedBlade = snap.equippedBlade;
  p.hp = Math.max(1, Math.min(p.maxHp || 100, snap.hp || p.maxHp || 100));
  if ([snap.x, snap.y, snap.z].every(Number.isFinite)) { p.x = snap.x; p.y = snap.y; p.z = snap.z; }
  if (Number.isFinite(snap.yaw)) p.yaw = snap.yaw;
  // 防禦塔／士兵重新綁定到新的 player.id
  const oldId = snap.oldId;
  let rebound = 0;
  if (oldId !== p.id) {
    for (const t of towers) {
      if (t.ownerId !== oldId) continue;
      t.ownerId = p.id; t.ownerRef = p; t.ownerName = p.name; t.ownerColor = playerColorOf(p);
      rebound++;
    }
    for (const sd of soldiers) if (sd.ownerId === oldId) sd.ownerId = p.id;
    // 訪客的豐收領取紀錄以 guest:<id> 為鍵，一併搬到新 id，避免重連後重複領取
    if (!p.accountKey && game.harvestClaims && game.harvestClaims.has('guest:' + oldId)) {
      game.harvestClaims.set('guest:' + p.id, game.harvestClaims.get('guest:' + oldId));
      game.harvestClaims.delete('guest:' + oldId);
    }
  }
  offlineOwners.delete(oldId); offlineOwners.delete(p.id);
  p._runRestored = { oldId, rebound };
  return true;
}

function resetPlayersForNewRun() {
  for (const p of players.values()) {
    resetPlayerTechBuffs(p);
    p.gold = p.startGold || START_GOLD; p.kills = 0; p.hp = p.maxHp || 100; p.damageDealt = 0; p.towerStats = {}; p.matchTowersBuilt = 0; resetMatchWeaponState(p);
    p.activeLoadout = normalizeLoadout(p.towerLoadout, p.clearedStages);
    if (!p.accountKey) { p.inventory = []; p.equippedGun = makeLootItem('weapon', 1, 'rifle'); p.equippedBlade = makeLootItem('weapon', 1, 'blade'); }
  }
}

// 回到主城安全島：清空本局戰鬥狀態、隱藏怪物島、NPC 重新出現
function returnToHub(reason = '') {
  premiumShop.discardIncomplete(game, reason || 'return_hub'); // 💎 撤退／回城：未完成波次不發
  premiumBoost.onLeaveCombat(activeRoom).catch(() => {});
  for (const _p of players.values()) resetMatchWeaponState(_p);
  if (activeRoom) activeRoom.debugUsed = false; // 回到主城後重新計算下一局是否使用除錯指令
  for (const p of players.values()) p._moveGraceUntil = Date.now() + 2000;
  clearAutoClaimCountdown(); game.autoClaimPending = false;
  clearRunSnapshots(); // 🔁 回主城：清空斷線暫存，避免跨局殘留
  game.waveDrafts = new Map(); game.frostDomainSlow = 0; game.extraTeamTowerCap = 0; game.waveHadBoss = false; game.comboStats = {};
  for (const p of players.values()) { resetPlayerTechBuffs(p); resetPlayerRunBuffs(p); }
  for (const t of towers) { t.overclockLeft = 0; t.overclockHaste = 0; t.overclockDmgMult = 1; }
  const prevPhase = game.phase;
  const carryLastStage = game.stage || game.lastPlayedStage || null;
  initWorld();
  game.lastPlayedStage = carryLastStage;
  resetPlayersForNewRun();
  for (const p of players.values()) p.trialFlightLeft = SKY_TRIAL_FLIGHT_SEC;
  for (const p of players.values()) {
    send(p.ws, invPayload(p));
    send(p.ws, metaPayload(p));
    sendStageCards(p);
    savePlayer(p);
  }
  broadcast({ type: 'hub_returned', reason, prevPhase, ...gameInfo() });
}

function currentMissionBoard() {
  return generateMissionBoard(Date.now());
}
function isRoomMissionHost(p) {
  if (!p) return false;
  const online = onlinePlayers();
  if (online.length <= 1) return true;
  if (activeRoom && activeRoom.hostId != null) return activeRoom.hostId === p.id;
  return isHostPlayer(p);
}
function sendMissionBoard(p) {
  const board = currentMissionBoard();
  const isHost = isRoomMissionHost(p);
  send(p.ws, { type: 'mission_board', board, selectedMissionId: game.selectedMissionId || (board.missions[0] && board.missions[0].id) || null, isHost, endlessDifficultyPick: normalizeEndlessDifficulty(game.endlessDifficultyPick) });
}
function selectMission(p, msg) {
  const board = currentMissionBoard();
  const mid = String(msg.missionId || '');
  const mission = board.missions.find((m) => m.id === mid);
  if (!mission) return send(p.ws, { type: 'stage_rejected', reason: '此限時懸賞已刷新，請重新選擇' });
  if (!isRoomMissionHost(p)) {
    return send(p.ws, { type: 'stage_rejected', reason: '多人房僅限房主選擇懸賞關卡' });
  }
  game.selectedMissionId = mission.id;
  broadcast({ type: 'mission_selected', missionId: mission.id, mission, by: p.id, byName: p.name });
}
function selectStagePreview(p, msg) {
  if (!isRoomMissionHost(p)) {
    return send(p.ws, { type: 'stage_rejected', reason: '多人房僅限房主選擇地圖與難度' });
  }
  const id = String(msg.stage || msg.stageId || '');
  if (!STAGES[id]) return;
  const diff = validStageDifficulty(id, msg.difficulty || msg.seed || msg.seedId);
  const board = currentMissionBoard();
  const mission = msg.missionId ? board.missions.find((m) => m.id === String(msg.missionId) && m.biomeId === id) : null;
  game.selectedStageId = id;
  game.selectedDifficulty = diff;
  game.selectedPreviewMissionId = mission ? mission.id : null;
  broadcast({ type: 'stage_preview_selected', stageId: id, difficulty: diff, missionId: game.selectedPreviewMissionId, by: p.id, byName: p.name });
}

function launchMission(p, msg) {
  const board = currentMissionBoard();
  const mid = String(msg.missionId || game.selectedMissionId || '');
  const mission = board.missions.find((m) => m.id === mid);
  if (!mission) return send(p.ws, { type: 'stage_rejected', reason: '此限時懸賞已刷新，請重新選擇' });
  if (!isRoomMissionHost(p)) {
    return send(p.ws, { type: 'stage_rejected', reason: '多人房僅限房主發起出征' });
  }
  game.selectedMissionId = mission.id;
  game.activeMission = mission;
  broadcast({ type: 'mission_selected', missionId: mission.id, mission, by: p.id, byName: p.name });
  selectStage(p, { stage: mission.biomeId, difficulty: msg.difficulty || msg.seed || msg.seedId });
}

function selectStage(p, msg) {
  const reject = (reason) => send(p.ws, { type: 'stage_rejected', reason });
  if (!isRoomMissionHost(p)) return reject('多人房僅限房主發起出征');
  const id = String(msg.stage || '');
  const st = STAGES[id];
  if (!st) return reject('未知的關卡');
  if (game.phase !== 'hub') return reject(game.phase === 'launching' ? '已經有人選擇關卡，正在出征倒數中' : '目前不在主城安全島');
  if (!stageUnlocked(id, p.clearedStages)) {
    const req = STAGES[st.requires];
    return reject('尚未解鎖：請先通關「' + (req ? req.icon + ' ' + req.name : st.requires) + '」');
  }
  // 若選中種族地圖，自動套用目前限時懸賞中對應的該地圖任務（保留路線與雙倍懸賞），否則清除舊任務
  if (!game.activeMission || game.activeMission.biomeId !== id) {
    const board = currentMissionBoard();
    const matched = (board && Array.isArray(board.missions)) ? board.missions.find((m) => m.biomeId === id) : null;
    game.activeMission = matched || null;
  }
  const diff = validStageDifficulty(id, msg.difficulty || msg.seed || msg.seedId);
  game.selectedStageId = id;
  game.selectedDifficulty = diff;
  game.selectedPreviewMissionId = game.activeMission ? game.activeMission.id : null;
  game.phase = 'launching';
  game.launchStage = id;
  game.launchDifficulty = diff;
  game.launchLeft = LAUNCH_COUNTDOWN;
  game.launchBy = p.name;
  game.biome = st.biome; // 選關後先預覽主題氛圍
  game.landmarkSeed = nextLandmarkSeed();
  const sd = SEED_DEFS[diff] || SEED_DEFS.normal;
  broadcast({ type: 'launch_countdown', ...phaseInfo(), stage: id, launchStage: id, launchDifficulty: diff, difficultyName: sd.diff || '普通', launchLeft: LAUNCH_COUNTDOWN, by: p.id, byName: p.name });
}

function cancelLaunch(p) {
  if (game.phase !== 'launching') return send(p.ws, { type: 'stage_rejected', reason: '目前沒有出征倒數可以取消' });
  if (!isRoomMissionHost(p)) return send(p.ws, { type: 'stage_rejected', reason: '多人房僅限房主取消出征，非房主可點返回主城離開房間' });
  const st = STAGES[game.launchStage];
  game.phase = 'hub'; game.launchStage = null; game.launchLeft = 0; game.launchBy = ''; game.biome = 'hub'; game.landmarkSeed = 0;
  broadcast({ type: 'launch_cancelled', by: p.id, byName: p.name, stageName: st ? st.name : '', ...phaseInfo() });
}

// 倒數結束：進入關卡戰鬥，怪物島升起，套用開局補給
function beginStageCombat() {
  for (const p of players.values()) p._moveGraceUntil = Date.now() + 2000;
  runSerial++; clearRunSnapshots(); // 🔁 開新局：清空斷線暫存
  for (const p of players.values()) { resetPlayerTechBuffs(p); }
  const id = game.launchStage;
  const st = STAGES[id] || STAGES.endless;
  const carryLandmarkSeed = game.landmarkSeed;
  const carryMission = game.activeMission;
  const carryDifficulty = validStageDifficulty(st.id, game.launchDifficulty);
  const carryLaunchBy = game.launchBy || '';
  initWorld();
  game.activeMission = carryMission;
  game.lastPlayedStage = st.id;
  game.seedId = carryDifficulty;
  game.seedBy = carryLaunchBy;
  game.cropStage = 1;
  if (st.id === 'endless') {
    const pickedDiff = normalizeEndlessDifficulty((SEED_DEFS[carryDifficulty] && SEED_DEFS[carryDifficulty].endlessDiff) || 'normal');
    game.endlessDifficulty = pickedDiff;
    game.endlessDifficultyPick = pickedDiff;
    game.endlessAffixes = [];
    game.endlessAffixWave = 0;
  }
  // 直接玩家交易已移除
  game.phase = 'combat';
  resetWaveEconomyCounters();
  merchantSpawn(); // 🛒 20261229m 流浪商人開局就出現
  for (const p of players.values()) { p.freeTowerCharges = 0; p.weaponBuffUntil = 0; p.weaponBuffPct = 0; }
  game.stage = st.id;
  game.biome = st.biome;
  game.landmarkSeed = carryLandmarkSeed || nextLandmarkSeed();
  game.launchStage = null; game.launchLeft = 0;
  const _missionPv = (game.activeMission && game.activeMission.preview && Array.isArray(game.activeMission.preview.spawnTowers) && game.activeMission.preview.spawnTowers.length)
    ? game.activeMission.preview
    : null;
  if (_missionPv) {
    const rc = Math.max(1, Math.min(3, _missionPv.spawnTowers.length));
    game.unlockedIslands = rc;
    setMonsterIslandPositions(_missionPv.spawnTowers.slice(0, rc).map((sp, i) => ({ id: i, gx: sp.gx, gz: sp.gz })));
    game.monsterIslandsSnapshot = MONSTER_ISLANDS.map((m) => ({ id: m.id, gx: m.tile.gx, gz: m.tile.gz }));
    game.monsterTiles = monsterTilesForCount(rc);
    if (Array.isArray(_missionPv.landTiles)) {
      for (const pair of _missionPv.landTiles) {
        if (!Array.isArray(pair) || pair.length < 2) continue;
        const k = tkey(pair[0], pair[1]);
        if (!game.monsterTiles.has(k)) game.playerTiles.add(k);
      }
    }
    if (Array.isArray(_missionPv.pathTiles)) {
      for (const pt of _missionPv.pathTiles) {
        if (!pt || !Number.isInteger(pt.gx) || !Number.isInteger(pt.gz)) continue;
        const k = tkey(pt.gx, pt.gz);
        if (!game.monsterTiles.has(k)) {
          game.playerTiles.add(k);
          game.freePathTiles.add(k);
          game.freePathOrder.push(k);
        }
      }
    }
    game.activeIslandLayout = {
      seed: _missionPv.seed || 0,
      biomeId: _missionPv.biomeId || st.biome,
      archetype: _missionPv.archetype || 'crescent_atoll',
      archetypeName: _missionPv.archetypeName || '隨機島嶼',
      routeCount: rc,
      landmarks: Array.isArray(_missionPv.landmarks) ? _missionPv.landmarks : [],
    };
  } else {
    game.unlockedIslands = 1;
    game.activeIslandLayout = null;
    randomizeMonsterCrystals(st); // 🎲 先隨機決定本局怪物水晶位置
    game.monsterTiles = monsterTilesForCount(1);
  }
  rollSpawnerKinds(st); // ☁️🔥 每局隨機抽出各怪物島的怪物塔類型
  game.difficulty = 'endless'; // 關卡沿用無盡模式的波次系統（自動倒數進下一波）
  game.endlessDifficulty = st.id === 'endless' ? normalizeEndlessDifficulty(game.endlessDifficultyPick) : 'normal';
  game.endlessAffixes = []; game.endlessAffixWave = 0;
  lbBeginRun();
  game.crystalState = 'dormant';
  if (st.id === 'boss_rush' || st.id === 'sky_islands') {
    // 開局直接鋪好玩家島 (gx 3) 到東方怪物島 (gx 14) 的直線通道
    for (let gx = 4; gx <= 13; gx++) game.playerTiles.add(tkey(gx, 0));
  }
  resetMapMechanics();
  if (st.ruinsMap) {
    const lay = createRuinsLayout();
    for (const k of lay.pathTiles) game.playerTiles.add(k);
    for (const k of lay.padTiles) game.playerTiles.add(k);
    game.canyonWalls = lay.wallTiles;
    game.ruinsLeftGate = [...lay.leftGate]; game.ruinsRightGate = [...lay.rightGate];
  }
  if (st.stormMap) {
    const lay = createStormLayout();
    for (const k of lay.pathTiles) game.playerTiles.add(k);
    game.stormRods = lay.rods;
    for (const r of lay.rods) game.playerTiles.add(tkey(r.gx, r.gz));
  }
  if (st.graveyardMap) {
    const lay = createGraveyardLayout();
    for (const k of lay.pathTiles) game.playerTiles.add(k);
    game.lanterns = lay.lanterns;
    for (const l of lay.lanterns) game.playerTiles.add(tkey(l.gx, l.gz));
  }
  if (st.canyonMap) {
    const lay = createCanyonLayout();
    for (const k of lay.mazeTiles) game.playerTiles.add(k);
    for (const k of lay.highlandTiles) game.playerTiles.add(k);
    game.highlandTiles = lay.highlandTiles;
    game.canyonWalls = lay.canyonWalls;
  }
  rotateStageLayoutForCrystal(st); // 🔄 機關地圖／預鋪通道跟著新水晶方位旋轉
  if (st.ruinsMap || _missionPv) game.pillars = []; else generatePillars(game.landmarkSeed);
  if (st.ruinsMap) game.pillarTiles = new Set();
  if (game.stormRods.length || game.lanterns.length) {
    const mech = [...game.stormRods, ...game.lanterns].map((r) => tkey(r.gx, r.gz));
    const hits = (pl) => { const ks = [...pillarTileSet([pl])]; return ks.some((k) => mech.includes(k)); };
    if (game.pillars.some(hits)) { game.pillars = game.pillars.filter((pl) => !hits(pl)); game.pillarTiles = pillarTileSet(game.pillars); recomputeAirPaths(); }
    for (const k of mech) game.pillarTiles.add(k);
  }
  if (!_missionPv || !allIslandsConnected()) autoPaveFreeShortestPaths();
  setAllPaths(computeIslandPaths(game.playerTiles, blockingTowerTileSet()));
  game.mazeStones = new Set();
  snapshotNativeTiles();
  if (game.currentPath) game.crystalState = 'ready';
  resetPlayersForNewRun();
  if (st.startGoldBonus > 0) for (const p of players.values()) p.gold += st.startGoldBonus;
  for (const p of players.values()) p.artisanRunGranted = false;
  game.coreMaxHp = MAX_CORE_HP;
  refreshCoreMaxHp(true);
  game.coreHp = game.coreMaxHp;
  const supplies = [];
  for (const p of players.values()) {
    const sb = normalizeSupplyBuffs(p.supplyBuffs);
    const got = { id: p.id, hammers: 0, gold: 0 };
    for (let k = 0; k < sb.hammer; k++) p.inventory.push(makeLootItem('hammer', 1));
    got.hammers = sb.hammer;
    if (sb.gold > 0) { p.gold += 150 * sb.gold; got.gold = 150 * sb.gold; }
    if (grantArtisanHammer(p)) got.hammers += 1;
    if (sb.hammer || sb.gold) { p.supplyBuffs = { hammer: 0, gold: 0 }; supplies.push(got); }
    else if (got.hammers) supplies.push(got);
    send(p.ws, invPayload(p));
    send(p.ws, metaPayload(p));
    savePlayer(p);
  }
  const terrainRes = generateRandomTerrain();
  const terrainSummary = buildTerrainStartAnnouncement(terrainRes);
  armSeedAutoStart(); // 20261229o 取消中央土坑種種子，開局直接帶入所選難度並開始 3 秒自動開戰倒數
  broadcast({ type: 'stage_started', stage: st.id, stageName: st.name, icon: st.icon, waves: st.waves, supplies, terrainSummary: terrainSummary || undefined, ...gameInfo(), stageDifficulty: game.seedId, difficultyName: (seedDef() && seedDef().diff) || '普通' });
  if (terrainSummary) {
    broadcast({ type: 'chat', system: true, name: '地形科技', color: '#34d399', text: terrainSummary, at: Date.now() });
  }
}


// ==================== 🌱 難度種子土坑 / 作物成長 / 豐收開獎 ====================
const CROP_INTERACT_DIST = 6.5;
const seedPlanted = () => !!game.seedId;
const isBeanRun = () => game.stage === 'endless';
const cropKey = (p) => p.accountKey || ('guest:' + p.id);
function seedDef() { return game.seedId ? SEED_DEFS[game.seedId] : null; }
function seedHpMult() { const s = seedDef(); return s ? s.hpMult || 1 : 1; }
function beanMilestonesReached() { return isBeanRun() ? Math.floor((game.beanMilestone || 0) / BEAN_MILESTONE) : 0; }
function computeCropStage() {
  if (game.phase === 'hub' || game.phase === 'launching') return 0;
  if (!game.seedId) return 0;
  if (game.phase === 'harvest' && !game.endlessEnded) return 4;
  const w = game.endlessWave || 0;
  if (isBeanRun()) {
    const ms = beanMilestonesReached();
    if (ms <= 0) return 1;
    if (game.beanBloomUntilWave && w < game.beanBloomUntilWave && !game.endlessEnded) return 4; // 里程碑開花期間完全綻放
    if (game.endlessEnded && ms >= 1) return Math.min(4, 1 + ms);
    return Math.min(4, 1 + ms);
  }
  const st = stageDef();
  const W = Math.max(1, (st && st.waves) || 10);
  if (w <= Math.ceil(W / 3)) return 1;
  if (w <= Math.ceil((2 * W) / 3)) return 2;
  return 3;
}
function cropInfo() {
  const s = seedDef();
  const claims = {};
  for (const p of players.values()) {
    const c = game.harvestClaims.get(cropKey(p));
    claims[p.id] = isBeanRun() ? (c && c.done ? [...c.done] : []) : !!(c && c.done);
  }
  return {
    seedId: game.seedId, seedBy: game.seedBy || '', seedName: s ? s.name : '', seedIcon: s ? s.icon : '', seedDiff: s ? s.diff : '',
    seedHpMult: s ? s.hpMult : 1, cropStage: game.cropStage || 0, beanMilestone: game.beanMilestone || 0,
    endlessEnded: !!game.endlessEnded, harvestClaims: claims, ...harvestVoteInfo(),
    autoClaimDeadline: game.autoClaimDeadline || 0, serverNow: Date.now(), autoClaimMs: AUTO_CLAIM_MS,
  };
}
function refreshCropStage(reason = '') {
  const prev = game.cropStage || 0;
  const next = computeCropStage();
  game.cropStage = next;
  if (next !== prev && game.seedId) broadcast({ type: 'crop_grown', from: prev, stage: next, reason, ...cropInfo() });
  return next !== prev;
}
function nearCrop(p) { return Math.hypot((p.x || 0) - CORE_POS.x, (p.z || 0) - CORE_POS.z) <= CROP_INTERACT_DIST; }
function seedChoices() {
  const ids = isBeanRun() ? SEED_IDS_ENDLESS : SEED_IDS_STAGE;
  const st = stageDef();
  return ids.map((id) => {
    const s = SEED_DEFS[id];
    const isBean = String(id).startsWith('beanstalk');
    const mult = isBean ? (s.rewardMult || 1) : 1;
    return { ...s, diamonds: isBean ? Math.round(beanMilestoneDiamonds(BEAN_MILESTONE) * mult) : harvestDiamondsFor(game.stage, id), waves: st ? st.waves : 0 };
  });
}
function plantSeed(p) {
  // 20261229o 中央土坑種難度種子流程已取消，難度於選地圖時決定
  return send(p.ws, { type: 'seed_rejected', reason: '難度已改於選地圖時決定，無須再種植難度種子' });
}
const rollHunterBonus = (p) => !!techOf(p).hunter && Math.random() < HUNTER_EXTRA_CHANCE;
function grantHarvestGears(p, count, wave, hunterExtra = false) {
  const gears = [];
  let autoTotal = 0;
  let hunterBonus = null;
  // 🏆 寶藏獵人：豐收結算時 35% 機率額外多獲得 1 件防禦塔裝備
  if (count > 0 && hunterExtra) {
    count += 1;
    hunterBonus = true;
  }
  // 🗿 巨像試煉：過關豐收額外多給 1 件裝備
    for (let i = 0; i < count; i++) {
    const raw = rollHarvestGear(game.stage, game.seedId, p.activeLoadout || p.towerLoadout, wave);
    const gear = appraiseGear(raw, techOf(p).appraiseChance || 0).gear;
    const g = grantGear(p, gear);
    gears.push({ gear: g.gear, autoDismantled: g.autoDismantled });
    autoTotal += g.autoDismantled || 0;
  }
  if (hunterBonus && gears.length) {
    const last = gears[gears.length - 1];
    last.hunterBonus = true;
    hunterBonus = last.gear;
    send(p.ws, { type: 'hunter_bonus', gear: last.gear });
  } else hunterBonus = null;
  return { gears, autoTotal, hunterBonus };
}
function harvestCrop(p, auto = false, remote = false) {
  const reject = (reason) => send(p.ws, { type: 'harvest_rejected', reason });
  if (!game.seedId) return reject('土坑裡還沒有作物');
  if (!auto && !remote && !nearCrop(p)) return reject('請靠近中央作物再按 [E] 收成');
  const st = stageDef();
  const key = cropKey(p);
  if (game.phase === 'harvest' && !game.endlessEnded) {
    const c = game.harvestClaims.get(key);
    if (c && c.done) { if (auto) return null; if (c.result) return send(p.ws, { type: 'harvest_result', ...c.result, reopen: true, ...cropInfo() }); return reject('你已經收成過這次的豐收獎勵了！'); }
    const fullDiamonds = harvestDiamondsFor(game.stage, game.seedId);
    const stageIdx = Math.max(1, (Object.keys(STAGES).indexOf(game.stage) + 1) || 1);
    // 📊 T-213 方案 A：依挑戰完成度發放結算獎勵（失敗）＋零輸出零建塔防掛機
    const totalWaves = Math.max(1, Math.floor(Number(st?.waves) || 30));
    const reachedWave = Math.max(0, Math.floor(Number(game.result && game.result.wave) || game.endlessWave || 0));
    const completedWaves = game.defeatHarvest ? Math.max(0, Math.min(totalWaves, reachedWave)) : totalWaves;
    const completionRatio = game.defeatHarvest ? Math.max(0, Math.min(1, completedWaves / totalWaves)) : 1;
    const completionPct = Math.round(completionRatio * 100);
    const playerDmg = Math.max(0, Number(p.damageDealt) || 0);
    const towerStatsDmg = Object.values(p.towerStats || {}).reduce((sum, v) => sum + Math.max(0, Number(v && v.total) || 0), 0);
    for (const t of towers) snapshotTowerDamage(t);
    const towerLogDmg = [...towerDamageLog.values()].filter((r) => r && (r.ownerId === p.id || (p.name && r.ownerName === p.name))).reduce((sum, r) => sum + Math.max(0, Number(r.totalDamage) || 0), 0);
    const towerDmg = Math.max(towerStatsDmg, towerLogDmg); // 名下防禦塔本局總傷害（含已拆掉的塔）
    const towersBuilt = Math.max(0, Number(p.matchTowersBuilt) || 0);
    const afkNoContribution = (playerDmg + towerDmg) <= 0 && towersBuilt <= 0;
    let diamonds = fullDiamonds;
    let marketCoinsEarned = game.defeatHarvest ? 0 : Math.min(60, 15 + stageIdx * 5);
    const gears = [];
    const autoTotal = 0;
    let hunterBonus = null;
    const coreDrops = {};
    const matDrops = {};
    p.magicCores = normalizeMagicCores(p.magicCores);
    p.materials = normalizeMaterials(p.materials);
    let rewardTier = 'victory';
    let rewardReason = '';
    const boss1Wave = Math.max(1, Math.floor(totalWaves / 3));
    const boss2Wave = Math.max(boss1Wave + 1, Math.floor((totalWaves * 2) / 3));
    if (afkNoContribution) {
      diamonds = 0; marketCoinsEarned = 0;
      rewardTier = 'afk';
      rewardReason = '本局零傷害且未建塔，未發放結算獎勵';
    } else if (!game.defeatHarvest) {
      const pvDrop = stageDropPreview(game.stage || 'lava_rift', game.seedId || 'normal', missionDropMult());
      const appBonus = techOf(p).appraiseChance || 0;
      let numCores = pvDrop.cores;
      if (appBonus > 0 && Math.random() < appBonus) numCores += 1;
      for (let ci = 0; ci < numCores; ci++) {
        const ck = pickStageMagicCore(game.stage || 'lava_rift');
        p.magicCores[ck] = (p.magicCores[ck] || 0) + 1;
        coreDrops[ck] = (coreDrops[ck] || 0) + 1;
      }
      const dewGain = pvDrop.tree_dew;
      const dustGain = pvDrop.refine_dust;
      p.materials.tree_dew = (p.materials.tree_dew || 0) + dewGain;
      p.materials.refine_dust = (p.materials.refine_dust || 0) + dustGain;
      matDrops.tree_dew = dewGain;
      matDrops.refine_dust = dustGain;
      if (pvDrop.lord_essence > 0) {
        p.materials.lord_essence = (p.materials.lord_essence || 0) + pvDrop.lord_essence;
        matDrops.lord_essence = pvDrop.lord_essence;
      }
      if (Math.random() < Math.min(0.9, (0.25 + appBonus * 0.5) * routeDropMult())) {
        p.materials.lock_seal = (p.materials.lock_seal || 0) + 1;
        matDrops.lock_seal = (matDrops.lock_seal || 0) + 1;
      }
      if (rollHunterBonus(p)) {
        const hck = pickStageMagicCore(game.stage || 'lava_rift');
        p.magicCores[hck] = (p.magicCores[hck] || 0) + 1;
        coreDrops[hck] = (coreDrops[hck] || 0) + 1;
        p.materials.tree_dew = (p.materials.tree_dew || 0) + 2;
        p.materials.refine_dust = (p.materials.refine_dust || 0) + 2;
        matDrops.tree_dew = (matDrops.tree_dew || 0) + 2;
        matDrops.refine_dust = (matDrops.refine_dust || 0) + 2;
        hunterBonus = { coreKey: hck, coreName: (MAGIC_CORES[hck] || {}).name || '種族魔核', materials: { tree_dew: 2, refine_dust: 2 } };
        send(p.ws, { type: 'hunter_bonus', hunterBonus });
      }
      rewardTier = 'victory';
      rewardReason = '過關勝利，發放全額結算獎勵';
    } else if (completionRatio < 0.2) {
      diamonds = 0; marketCoinsEarned = 0;
      rewardTier = 'below_threshold';
      rewardReason = '完成度未滿 20%，本局無結算獎勵';
    } else {
      diamonds = Math.max(0, Math.round(fullDiamonds * completionRatio * 0.7));
      marketCoinsEarned = 0;
      const racialClear = isRacialMissionRun();
      const gMult = missionDropMult() * (racialClear ? 2 : 1);
      const fullDew = (3 + Math.min(3, stageIdx)) * gMult;
      const fullDust = (2 + Math.min(2, Math.floor(stageIdx / 2))) * gMult;
      const pctTxt = '失敗按完成度 ' + completionPct + '%×0.7 折算鑽石';
      if (completedWaves < boss1Wave) {
        rewardTier = 'partial_diamonds';
        rewardReason = pctTxt + '，未過第 ' + boss1Wave + ' 波 Boss，不發放素材';
      } else {
        const tier2 = completedWaves >= boss2Wave;
        const frac = tier2 ? 0.65 : 0.3;
        const dewGain = Math.max(1, Math.floor(fullDew * frac));
        const dustGain = Math.max(1, Math.floor(fullDust * frac));
        p.materials.tree_dew = (p.materials.tree_dew || 0) + dewGain;
        p.materials.refine_dust = (p.materials.refine_dust || 0) + dustGain;
        matDrops.tree_dew = dewGain;
        matDrops.refine_dust = dustGain;
        if (tier2) {
          const ck = pickStageMagicCore(game.stage || 'lava_rift');
          p.magicCores[ck] = (p.magicCores[ck] || 0) + 1;
          coreDrops[ck] = (coreDrops[ck] || 0) + 1;
        }
        rewardTier = tier2 ? 'boss2' : 'boss1';
        rewardReason = pctTxt + '，已過第 ' + (tier2 ? boss2Wave : boss1Wave) + ' 波 Boss，發放 ' + (tier2 ? '65' : '30') + '% 基礎素材' + (tier2 ? '＋1 顆種族魔核' : '');
      }
    }
    const cov = premiumBoost.runCoverage(game, p);
    const baseDiamonds = diamonds;
    if (!afkNoContribution && baseDiamonds > 0 && cov.rewardMult > 1) {
      diamonds = premiumBoost.scaleBoostInt(baseDiamonds, cov.rewardMult);
    }
    const bonusDiamonds = Math.max(0, diamonds - baseDiamonds);
    if (!afkNoContribution && cov.dropMult > 1) {
      for (const mk of ['tree_dew', 'refine_dust', 'lord_essence']) {
        const baseM = matDrops[mk] || 0;
        if (baseM > 0) {
          const extraM = Math.max(0, premiumBoost.scaleBoostDrop(baseM, cov.dropMult) - baseM);
          if (extraM > 0) { p.materials[mk] = (p.materials[mk] || 0) + extraM; matDrops[mk] = baseM + extraM; }
        }
      }
      for (const ck of Object.keys(coreDrops)) {
        const baseC = coreDrops[ck] || 0;
        if (baseC > 0) {
          const extraC = Math.max(0, premiumBoost.scaleBoostDrop(baseC, cov.dropMult) - baseC);
          if (extraC > 0) { p.magicCores[ck] = (p.magicCores[ck] || 0) + extraC; coreDrops[ck] = baseC + extraC; }
        }
      }
    }
    const boostSummary = { boosted: cov.boosted, baseDiamonds, bonusDiamonds, rewardCoverage: Math.round(cov.rewardRatio * 100), dropCoverage: Math.round(cov.dropRatio * 100) };
    p.diamonds = (p.diamonds || 0) + diamonds;
    if (marketCoinsEarned > 0) p.marketCoins = Math.max(0, Math.round(p.marketCoins || 0)) + marketCoinsEarned;
    const completionInfo = { completedWaves, totalWaves, completionPct, defeatHarvest: !!game.defeatHarvest, rewardTier, afkNoContribution, rewardReason, boostSummary, contribution: { playerDamage: Math.round(playerDmg), towerDamage: Math.round(towerDmg), towersBuilt } };
    const claimRec = { done: true };
    game.harvestClaims.set(key, claimRec);
    scheduleSave(p, 200);
    send(p.ws, metaPayload(p));
    const online = onlinePlayers();
    const allClaimed = online.every((q) => { const cc = game.harvestClaims.get(cropKey(q)); return cc && cc.done; });
    const payload = { kind: 'stage', by: p.id, byName: p.name, stage: game.stage, stageName: st ? st.name : '', icon: st ? st.icon : '', seed: seedDef(), diamonds, marketCoins: marketCoinsEarned, coreDrops, matDrops, gears, autoDismantled: autoTotal, hunterBonus: hunterBonus || null, ...completionInfo, allClaimed, nextStage: game.result ? game.result.nextStage : null, ...cropInfo(), ...towerMvpInfo() };
    claimRec.result = { ...payload };
    if (auto) { broadcast({ type: 'harvest_burst', by: p.id, byName: p.name, kind: 'stage', allClaimed, auto: true, ...cropInfo() }); for (const q of players.values()) savePlayer(q); return payload; }
    send(p.ws, { type: 'harvest_result', ...payload });
    broadcast({ type: 'harvest_burst', by: p.id, byName: p.name, kind: 'stage', allClaimed, ...cropInfo() });
    for (const q of players.values()) savePlayer(q);
    return;
  }
  // 🌳 20261228a 戰鬥進行中不再能領取魔豆樹階段豐收（避免誤觸）；未領的里程碑會在無盡結束結算時一起發放
  if (isBeanRun() && game.phase === 'combat' && !auto) return reject('🌿 魔豆樹階段豐收會在挑戰結束結算時自動跳出，戰鬥中不能領取');
  if (isBeanRun() && game.phase === 'harvest' && game.endlessEnded) {
    const reached = beanMilestonesReached();
    const prevRec = game.harvestClaims.get(key);
    const claimed = (prevRec && prevRec.done) || new Set();
    const pending = [];
    for (let k = 1; k <= reached; k++) if (!claimed.has(k * BEAN_MILESTONE)) pending.push(k * BEAN_MILESTONE);
    const endBonus = game.endlessEnded && !claimed.has(-1);
    if (!pending.length && !endBonus) {
      if (auto) return null;
      if (reached <= 0 && !game.endlessEnded) return reject('無盡魔豆樹每撐過 5 波（第 5、10、15… 波）開花時才能收成階段豐收獎');
      if (game.phase === 'harvest' && prevRec && prevRec.result) return send(p.ws, { type: 'harvest_result', ...prevRec.result, reopen: true, ...cropInfo() });
      return reject('你已經領取過目前所有的魔豆樹階段豐收獎勵了！');
    }
    let diamonds = 0; let marketCoinsEarned = 0; const gears = []; let autoTotal = 0;
    let hunterLeft = rollHunterBonus(p); // 🏆 寶藏獵人：每次收成結算最多額外 +1 件
    const coreDrops = {};
    const matDrops = {};
    p.magicCores = normalizeMagicCores(p.magicCores);
    p.materials = normalizeMaterials(p.materials);
    const eDmB = endlessDropMultNow();
    for (const ms of pending) {
      diamonds += beanMilestoneDiamonds(ms);
      marketCoinsEarned += 20 + (endlessRunActive() ? (endlessRunDiff().marketCoinBonus || 0) : 0);
      const ck = pickStageMagicCore('endless');
      const ckGain = scaleDropAmount(1, eDmB);
      p.magicCores[ck] = (p.magicCores[ck] || 0) + ckGain;
      coreDrops[ck] = (coreDrops[ck] || 0) + ckGain;
      const dewGainB = scaleDropAmount(2, eDmB);
      const dustGainB = scaleDropAmount(1, eDmB);
      p.materials.tree_dew = (p.materials.tree_dew || 0) + dewGainB;
      p.materials.refine_dust = (p.materials.refine_dust || 0) + dustGainB;
      matDrops.tree_dew = (matDrops.tree_dew || 0) + dewGainB;
      matDrops.refine_dust = (matDrops.refine_dust || 0) + dustGainB;
      if (ms % 10 === 0) {
        const lordB = scaleDropAmount(1, eDmB);
        p.materials.lord_essence = (p.materials.lord_essence || 0) + lordB;
        matDrops.lord_essence = (matDrops.lord_essence || 0) + lordB;
      }
      claimed.add(ms);
    }
    let hunterBonus = null;
    if (endBonus) {
      const w = game.endlessWave || 0;
      diamonds += Math.min(60, 10 + w * 2);
      if (w >= 3) {
        const endDew = Math.max(1, Math.floor(w / 3));
        p.materials.tree_dew = (p.materials.tree_dew || 0) + endDew;
        matDrops.tree_dew = (matDrops.tree_dew || 0) + endDew;
      }
      claimed.add(-1);
    }
    if (hunterLeft && (pending.length || (game.endlessWave || 0) >= 3)) {
      const hck = pickStageMagicCore('endless');
      p.magicCores[hck] = (p.magicCores[hck] || 0) + 1;
      coreDrops[hck] = (coreDrops[hck] || 0) + 1;
      p.materials.tree_dew = (p.materials.tree_dew || 0) + 2;
      p.materials.refine_dust = (p.materials.refine_dust || 0) + 2;
      matDrops.tree_dew = (matDrops.tree_dew || 0) + 2;
      matDrops.refine_dust = (matDrops.refine_dust || 0) + 2;
      hunterBonus = { coreKey: hck, coreName: (MAGIC_CORES[hck] || {}).name || '種族魔核', materials: { tree_dew: 2, refine_dust: 2 } };
      send(p.ws, { type: 'hunter_bonus', hunterBonus });
    }
    const covB = premiumBoost.runCoverage(game, p);
    const baseDiamondsB = diamonds;
    if (baseDiamondsB > 0 && covB.rewardMult > 1) diamonds = premiumBoost.scaleBoostInt(baseDiamondsB, covB.rewardMult);
    const bonusDiamondsB = Math.max(0, diamonds - baseDiamondsB);
    if (covB.dropMult > 1) {
      for (const mk of ['tree_dew', 'refine_dust', 'lord_essence']) {
        const baseM = matDrops[mk] || 0;
        if (baseM > 0) {
          const extraM = Math.max(0, premiumBoost.scaleBoostDrop(baseM, covB.dropMult) - baseM);
          if (extraM > 0) { p.materials[mk] = (p.materials[mk] || 0) + extraM; matDrops[mk] = baseM + extraM; }
        }
      }
      for (const ck of Object.keys(coreDrops)) {
        const baseC = coreDrops[ck] || 0;
        if (baseC > 0) {
          const extraC = Math.max(0, premiumBoost.scaleBoostDrop(baseC, covB.dropMult) - baseC);
          if (extraC > 0) { p.magicCores[ck] = (p.magicCores[ck] || 0) + extraC; coreDrops[ck] = baseC + extraC; }
        }
      }
    }
    const boostSummaryB = { boosted: covB.boosted, baseDiamonds: baseDiamondsB, bonusDiamonds: bonusDiamondsB, rewardCoverage: Math.round(covB.rewardRatio * 100), dropCoverage: Math.round(covB.dropRatio * 100) };
    const beanRec = { done: claimed };
    game.harvestClaims.set(key, beanRec);
    p.diamonds = (p.diamonds || 0) + diamonds;
    if (marketCoinsEarned > 0) p.marketCoins = Math.max(0, Math.round(p.marketCoins || 0)) + marketCoinsEarned;
    scheduleSave(p, 200);
    send(p.ws, metaPayload(p));
    const beanPayload = { kind: game.endlessEnded ? 'endless_end' : 'endless', by: p.id, byName: p.name, stage: game.stage, stageName: st ? st.name : '無盡模式', icon: '🌌', seed: seedDef(), milestones: pending, wave: game.endlessWave || 0, diamonds, marketCoins: marketCoinsEarned, coreDrops, matDrops, hunterBonus, gears, autoDismantled: autoTotal, boostSummary: boostSummaryB, ...towerMvpInfo() };
    beanRec.result = beanPayload;
    if (auto) { broadcast({ type: 'harvest_burst', by: p.id, byName: p.name, kind: 'endless', auto: true, ...cropInfo() }); savePlayer(p); return beanPayload; }
    send(p.ws, { type: 'harvest_result', ...beanPayload, ...cropInfo() });
    broadcast({ type: 'harvest_burst', by: p.id, byName: p.name, kind: 'endless', ...cropInfo() });
    savePlayer(p);
    return;
  }
  return reject('作物還沒成熟，過關後才能收成豐收獎勵');
}

// ==================== ⏱️ 遊戲結束 10 秒自動領取樹獎勵並返回主城 ====================
// 🎁 20261228u 遊戲結束直接結算：不再需要走到中央土坑按 [E] 採收。
//    進入 harvest 當下由伺服器替每位玩家入帳（harvestCrop 以 harvestClaims 防重複發放），並把獎勵明細推送給該玩家，前端立刻彈出結算獎勵介面。
function settleHarvestForAll(reason = '') {
  if (game.phase !== 'harvest') return;
  clearAutoClaimCountdown();
  game.autoClaimPending = false;
  game.autoClaimDeadline = 0;
  for (const q of players.values()) {
    if (!game.seedId) break;
    let payload = null;
    try {
      if (!harvestClaimedBy(q)) payload = harvestCrop(q, true);
      else { const c = game.harvestClaims.get(cropKey(q)); payload = c && c.result ? { ...c.result, reopen: true } : null; }
    } catch (e) { console.error('settle harvest failed', e); }
    if (payload && q.ws && q.ws.readyState === 1) {
      try { send(q.ws, { type: 'harvest_result', ...payload, auto: true, settled: true, settleReason: reason, ...cropInfo() }); } catch (e) { /* 離線玩家略過，重連時再補送 */ }
    }
  }
  for (const q of players.values()) { try { savePlayer(q); } catch (e) { /* ignore */ } }
}
// 重連／重新整理時若仍在結算階段，補送該玩家已入帳的獎勵明細，讓結算介面重新跳出
function resendSettledHarvest(p) {
  if (!p || game.phase !== 'harvest' || !game.seedId) return;
  let payload = null;
  if (!harvestClaimedBy(p)) { try { payload = harvestCrop(p, true); } catch (e) { console.error('resend settle failed', e); } }
  else { const c = game.harvestClaims.get(cropKey(p)); payload = c && c.result ? { ...c.result, reopen: true } : null; }
  if (payload && p.ws && p.ws.readyState === 1) send(p.ws, { type: 'harvest_result', ...payload, auto: true, settled: true, settleReason: 'rejoin', ...cropInfo() });
}
const AUTO_CLAIM_MS = 10000;
var autoClaimTimer = null;
function clearAutoClaimCountdown() {
  if (autoClaimTimer) { clearTimeout(autoClaimTimer); autoClaimTimer = null; }
  game.autoClaimDeadline = 0;
}
function startAutoClaimCountdown() {
  clearAutoClaimCountdown();
  if (game.phase !== 'harvest') return;
  game.autoClaimDeadline = Date.now() + AUTO_CLAIM_MS;
  const token = game.autoClaimDeadline;
  const claimRoom = activeRoom;
  autoClaimTimer = setTimeout(() => {
    if (!claimRoom || !rooms.has(claimRoom.code)) return;
    withRoom(claimRoom, () => {
      autoClaimTimer = null;
      if (game.phase !== 'harvest' || game.autoClaimDeadline !== token) return;
      finishAutoClaimCountdown();
    });
  }, AUTO_CLAIM_MS + 50);
  autoClaimTimer.unref?.();
  broadcast({ type: 'auto_claim_countdown', autoClaimDeadline: game.autoClaimDeadline, serverNow: Date.now(), autoClaimMs: AUTO_CLAIM_MS, ...cropInfo() });
}
function autoClaimSummary(payload) {
  const gears = (payload.gears || []).map((g) => ({ name: (g.gear && g.gear.name) || '', rarity: (g.gear && g.gear.rarity) || '', templateId: (g.gear && g.gear.templateId) || '', autoDismantled: g.autoDismantled || 0, hunterBonus: !!g.hunterBonus }));
  return { kind: payload.kind, diamonds: payload.diamonds || 0, gears, autoDismantled: payload.autoDismantled || 0, milestones: payload.milestones || [], wave: payload.wave || 0, seedName: payload.seed ? payload.seed.name : '', seedIcon: payload.seed ? payload.seed.icon : '', stageName: payload.stageName || '' };
}
function finishAutoClaimCountdown() {
  if (game.phase !== 'harvest') { clearAutoClaimCountdown(); return; }
  const online = onlinePlayers();
  if (!online.length) {
    // 場內沒有人在線：先不結算，等有人重連回來再重新倒數
    game.autoClaimDeadline = 0;
    game.autoClaimPending = true;
    return;
  }
  const autoResults = [];
  for (const q of online) {
    if (harvestClaimedBy(q)) continue; // 已手動領過：絕不重複發獎
    let payload = null;
    try { payload = harvestCrop(q, true); } catch (e) { console.error('auto harvest failed', e); }
    if (payload) autoResults.push({ p: q, summary: autoClaimSummary(payload), payload });
  }
  for (const q of online) savePlayer(q);
  clearAutoClaimCountdown();
  returnToHub('auto_claim');
  // 🌳 20261228a 自動領取後把完整結算內容一起送出，客戶端若還沒看到獎勵畫面就直接打開（回大廳後也保留）
  for (const r of autoResults) send(r.p.ws, { type: 'auto_tree_claimed', ...r.summary, result: { ...r.payload, auto: true } });
}
function cropInteract(p, msg) {
  if (game.phase === 'hub' || game.phase === 'launching') return;
  // 🌳 ESC「自動領大樹獎」：允許遠端領取已成熟的獎勵（不可遠端播種），已領過則靜默忽略、不重開結算
  if (msg && msg.remote) {
    if (!game.seedId) return;
    if (harvestClaimedBy(p) && !(isBeanRun() && game.phase === 'combat')) return;
    if (isBeanRun() && game.phase === 'combat') {
      const c = game.harvestClaims.get(cropKey(p));
      const done = (c && c.done) || new Set();
      let any = false;
      for (let k = 1; k <= beanMilestonesReached(); k++) if (!done.has(k * BEAN_MILESTONE)) any = true;
      if (!any) return;
    }
    return harvestCrop(p, false, true);
  }
  if (game.phase === 'combat') return; // 20261229o 中央土坑種難度流程已移除
  if (game.phase === 'harvest') {
    // 🎁 20261228u 已刪除「按 [E] 採收果實」：結束時已直接結算，按 E 只重新打開結算獎勵介面
    if (!harvestClaimedBy(p) && game.seedId) { try { harvestCrop(p, true); } catch (e) { console.error('late settle failed', e); } }
    return harvestReopen(p);
  }
  return harvestCrop(p);
}
// 🏠 豐收後返回主城：全員同意制
function harvestClaimedBy(p) {
  const c = game.harvestClaims.get(cropKey(p));
  if (!c) return false;
  if (isBeanRun()) return !!(c.done && c.done.has && c.done.has(-1));
  return !!c.done;
}
function harvestVoteInfo() {
  const online = onlinePlayers();
  const ids = new Set(online.map((q) => q.id));
  for (const id of [...game.harvestReturnVotes]) if (!ids.has(id)) game.harvestReturnVotes.delete(id);
  const voters = online.filter((q) => game.harvestReturnVotes.has(q.id));
  return {
    harvestReturns: voters.map((q) => q.id),
    harvestReturnVotes: voters.map((q) => q.id),
    harvestReturnVoteNames: voters.map((q) => q.name),
    harvestReturnTotal: online.length,
    harvestReturnWaiting: online.filter((q) => !game.harvestReturnVotes.has(q.id)).map((q) => ({ id: q.id, name: q.name, claimed: harvestClaimedBy(q) })),
  };
}
function broadcastHarvestVotes(byName = '', cancelled = false) {
  broadcast({ type: 'harvest_return_votes', byName, cancelled, ...harvestVoteInfo(), ...cropInfo() });
}
function checkHarvestReturnAll() {
  if (game.phase !== 'harvest') return false;
  const online = onlinePlayers();
  if (online.length > 0 && online.every((q) => game.harvestReturnVotes.has(q.id))) { returnToHub('harvest'); return true; }
  return false;
}
function harvestReturn(p) {
  if (game.phase !== 'harvest') return;
  // 🎁 20261228u 獎勵已在結束當下由伺服器直接入帳；若因任何原因尚未入帳，這裡補結算，不再要求按 [E]
  if (!harvestClaimedBy(p) && game.seedId) {
    try { const payload = harvestCrop(p, true); if (payload) send(p.ws, { type: 'harvest_result', ...payload, auto: true, settled: true, ...cropInfo() }); } catch (e) { console.error('return settle failed', e); }
  }
  let cancelled = false;
  if (game.harvestReturnVotes.has(p.id)) { game.harvestReturnVotes.delete(p.id); cancelled = true; }
  else game.harvestReturnVotes.add(p.id);
  if (checkHarvestReturnAll()) return;
  broadcastHarvestVotes(p.name, cancelled);
}
function harvestReopen(p) {
  if (game.phase !== 'harvest') return;
  const c = game.harvestClaims.get(cropKey(p));
  if (!harvestClaimedBy(p) || !c || !c.result) return send(p.ws, { type: 'harvest_rejected', reason: '目前沒有可顯示的結算獎勵' });
  send(p.ws, { type: 'harvest_result', ...c.result, reopen: true, ...cropInfo() });
}

function stageVictory() {
  const st = stageDef();
  if (!st || game.phase !== 'combat') return;
  premiumShop.onVictory(game, players, activeRoom).catch(() => {}); // 💎 最後一波＋首勝箱＋掉落箱
  premiumBoost.onLeaveCombat(activeRoom).catch(() => {});
  coinSystem.settle();
  lbRecordRun('stage_clear');
  game.phase = 'harvest'; // 🎁 20261228u 過關後留在關卡，伺服器直接結算並彈出獎勵介面（不再按 E 採收）
  game.defeatHarvest = false;
  game.crystalState = 'shattered';
  mobs = []; clearPendingProjectiles(); game.activeSpawners = []; game.nextWaveIn = 0;
  game.harvestClaims = new Map(); game.harvestReturnVotes = new Set();
  const clearedNow = st.id;
  const nextId = nextStageOf(clearedNow);
  const perPlayer = [];
  for (const p of players.values()) {
    const before = normalizeClearedStages(p.clearedStages);
    const firstClear = !before.includes(clearedNow);
    p.clearedStages = normalizeClearedStages([...before, clearedNow]);
    ensurePlayerProgression(p);
    p.careerStats.gamesCleared += 1;
    if (game.seedId === 'nightmare' || game.seedId === 'hell') {
      const wCores = normalizePlantCores(p.plantCores);
      const eqId = normalizeEquippedPlantCoreId(p.equippedPlantCoreId, wCores);
      const eqIdx = wCores.findIndex((c) => c.id === eqId);
      if (eqIdx >= 0 && !wCores[eqIdx].nightmareCleared) {
        wCores[eqIdx] = { ...wCores[eqIdx], nightmareCleared: true };
        p.plantCores = wCores;
      }
    }
    if (game.randomEventCount > 0 || game.goldOresBroken > 0 || game.goldenRunnersKilled > 0) p.careerStats.mutatorClears += 1;
    for (const tk of normalizeLoadout(p.activeLoadout, p.clearedStages)) grantMasteryExp(p, 'tower', tk, 50);
    grantPlayerExp(p, PLAYER_EXP_GAIN.clear, 'clear');
    for (const tk of normalizeLoadout(p.activeLoadout, p.clearedStages)) grantTowerMetaExp(p, tk, TOWER_META_EXP_GAIN.clear, 'clear');
    persistCombatProgress(p);
    checkAndAwardAchievements(p);
    // 🌱 通關鑽石與防禦塔裝備改為玩家走到成熟作物按 E 收成時才發放
    scheduleSave(p, 200);
    send(p.ws, metaPayload(p));
    sendStageCards(p);
    perPlayer.push({ id: p.id, name: p.name, diamonds: harvestDiamondsFor(st.id, game.seedId || 'normal'), pinnedMedals: playerPinnedMedals(p) });
  }
  const unlockedNow = nextId && perPlayer.length ? nextId : null;
  game.result = { kind: 'victory', stage: st.id, stageName: st.name, icon: st.icon, wave: game.endlessWave, diamonds: harvestDiamondsFor(st.id, game.seedId || 'normal'), nextStage: unlockedNow, rewards: perPlayer, ...towerMvpInfo() };
  game.resultLeft = 0;
  game.cropStage = 4;
  broadcast({ type: 'stage_victory', result: game.result, ...gameInfo() });
  for (const p of players.values()) savePlayer(p);
  settleHarvestForAll('victory'); // 🎁 20261228u 過關當下直接結算並推送獎勵介面
}

function stageGameOver() {
  const st = stageDef();
  if (game.stage === 'endless') premiumShop.onEndlessEnd(game, players, activeRoom).catch(() => {});
  else premiumShop.discardIncomplete(game, 'defeat'); // 💎 失敗：未完成波次不發
  premiumBoost.onLeaveCombat(activeRoom).catch(() => {});
  if (game.stage === 'endless') lbRecordRun('endless_end');
  if (isBeanRun() && game.seedId) {
    // 🌱 無盡模式結束：留在關卡讓玩家去魔豆樹收成
    game.phase = 'harvest'; game.endlessEnded = true;
    game.harvestReturnVotes = new Set();
    game.cropStage = computeCropStage();
    game.result = { kind: 'defeat', stage: game.stage, stageName: st ? st.name : '', icon: st ? st.icon : '', wave: game.endlessWave || 0, endlessHarvest: true, ...towerMvpInfo() };
    game.resultLeft = 0;
    game.defeatHarvest = false;
    return;
  }
  if (game.seedId) {
    // 🌳 20261228a 一般關卡戰敗也進入結算豐收：留在關卡，客戶端自動彈出大樹獎勵領取畫面，10 秒後自動領取並返回主城
    game.phase = 'harvest'; game.defeatHarvest = true;
    game.crystalState = 'shattered';
    game.harvestReturnVotes = new Set();
    game.cropStage = 4;
    game.result = { kind: 'defeat', stage: game.stage, stageName: st ? st.name : '', icon: st ? st.icon : '', wave: game.endlessWave || 0, defeatHarvest: true, ...towerMvpInfo() };
    game.resultLeft = 0;
    return;
  }
  game.phase = 'gameover';
  game.result = { kind: 'defeat', stage: game.stage, stageName: st ? st.name : '', icon: st ? st.icon : '', wave: game.endlessWave || 0, ...towerMvpInfo() };
  game.resultLeft = RESULT_AUTO_RETURN;
}

function requestReturnHub(p) {
  if (game.phase === 'hub') return;
  if (game.phase === 'launching') { cancelLaunch(p); return; }
  if (game.phase === 'harvest') { harvestReturn(p); return; }
  if (game.phase === 'victory' || game.phase === 'gameover') { returnToHub('result'); return; }
  // 戰鬥中：單人直接回城；多人需要全隊都同意撤退
  const online = onlinePlayers();
  if (online.length <= 1) { returnToHub('retreat'); return; }
  if (game.retreatVotes.has(p.id)) { game.retreatVotes.delete(p.id); broadcast({ type: 'retreat_update', votes: [...game.retreatVotes], need: online.length, byName: p.name, cancelled: true }); return; }
  game.retreatVotes.add(p.id);
  const voters = online.filter((q) => game.retreatVotes.has(q.id));
  if (voters.length >= online.length) { returnToHub('retreat'); return; }
  broadcast({ type: 'retreat_update', votes: [...game.retreatVotes], need: online.length, byName: p.name });
}

function phaseTick(dt) {
  if (game.phase === 'launching') {
    game.launchLeft -= dt;
    if (game.launchLeft <= 0) beginStageCombat();
  } else if (game.phase === 'victory' || game.phase === 'gameover') {
    game.resultLeft -= dt;
    if (game.resultLeft <= 0) returnToHub(game.phase);
  }
}

// ---------- 鐵匠重鑄 / 商店盲盒與補給（登入帳號與訪客共用規則）----------
// 防連點：同一玩家 600ms 內重複送出的開箱請求直接拒絕（不扣鑽）
let chestReqAt = new Map();
function chestReqLocked(k, body) {
  if (!body || String(body.action || '') !== 'chest') return false;
  const now = Date.now();
  const last = chestReqAt.get(k) || 0;
  if (now - last < 600) return true;
  chestReqAt.set(k, now);
  if (chestReqAt.size > 5000) for (const [kk, t] of chestReqAt) if (now - t > 60000) chestReqAt.delete(kk);
  return false;
}
function mutateShop(meta, body) {
  meta.supplyBuffs = normalizeSupplyBuffs(meta.supplyBuffs);
  meta.towerGearBag = normalizeTowerGearBag(meta.towerGearBag);
  const act = String(body.action || '');
  if (act === 'chest') {
    return { ok: false, error: '商店輪盤轉蛋已下架，請改於關卡收集種族魔核並至鐵匠鋪開獎' };
  }
  if (false && act === 'chest_legacy_disabled') {
    const c = CHEST_DEFS[String(body.chestId || '')];
    if (!c) return { ok: false, error: '未知的寶箱' };
    const cnt = body.count === undefined || body.count === null ? 1 : Math.floor(Number(body.count));
    if (cnt !== 1 && cnt !== 10) return { ok: false, error: '開箱次數只能是 1 或 10' };
    if (cnt === 10) return openChestTen(meta, c);
    if ((meta.diamonds || 0) < c.cost) return { ok: false, error: '鑽石不足（需要 ' + c.cost + '💎）' };
    meta.diamonds -= c.cost;
    const gear = rollChestGear(c.id, normalizeLoadout(meta.towerLoadout, meta.clearedStages));
    const g = grantGear(meta, gear);
    meta.careerStats = normalizeCareerStats(meta.careerStats);
    meta.careerStats.gachaOpens += 1;
    meta.careerStats.gearsCollected += 1;
    if (gear && gear.rarity === 'mythic') meta.careerStats.mythicFound += 1;
    return { ok: true, outcome: { action: 'chest', chestId: c.id, chestName: c.name, gear, autoDismantled: g.autoDismantled, cost: c.cost } };
  }
  if (act === 'supply') {
    const d = SUPPLY_DEFS[String(body.supplyId || '')];
    if (!d) return { ok: false, error: '未知的補給道具' };
    if ((meta.supplyBuffs[d.id] || 0) >= d.max) return { ok: false, error: '「' + d.name + '」已達購買上限（' + d.max + ' 次），出征後會自動生效' };
    if ((meta.diamonds || 0) < d.cost) return { ok: false, error: '鑽石不足（需要 ' + d.cost + '💎）' };
    meta.diamonds -= d.cost;
    meta.supplyBuffs[d.id] = (meta.supplyBuffs[d.id] || 0) + 1;
    return { ok: true, outcome: { action: 'supply', supplyId: d.id, count: meta.supplyBuffs[d.id], cost: d.cost } };
  }
  return { ok: false, error: '未知的商店操作' };
}
// 🎰 十連抽（伺服器權威）：一次扣 9 折總價，發 10 件，保底至少 1 件高一階稀有度
function openChestTen(meta, c) {
  const cost = chestTenCost(c.id);
  if ((meta.diamonds || 0) < cost) return { ok: false, error: '鑽石不足（十連抽需要 ' + cost + '💎）' };
  meta.diamonds -= cost;
  const rolled = rollChestTen(c.id, normalizeLoadout(meta.towerLoadout, meta.clearedStages));
  const items = rolled.items.map((gear, i) => {
    const g = grantGear(meta, gear);
    meta.careerStats = normalizeCareerStats(meta.careerStats);
    meta.careerStats.gearsCollected += 1; // 與單抽相同的生涯統計規則
    if (gear && gear.rarity === 'mythic') meta.careerStats.mythicFound += 1;
    return { gear, autoDismantled: g.autoDismantled, mark: i === rolled.markIndex ? (rolled.pityForced ? 'pity' : 'highlight') : null };
  });
  meta.careerStats = normalizeCareerStats(meta.careerStats);
  meta.careerStats.gachaOpens += 10;
  return { ok: true, outcome: { action: 'chest10', chestId: c.id, chestName: c.name, cost, count: 10, items, pityForced: rolled.pityForced, pityRarity: rolled.pityRarity, markIndex: rolled.markIndex } };
}

function reforgeGear(meta, body) {
  meta.towerGearBag = normalizeTowerGearBag(meta.towerGearBag);
  const gearId = typeof body.gearId === 'string' ? body.gearId : '';
  const g = meta.towerGearBag.find((x) => x.id === gearId);
  if (!g) return { ok: false, error: '找不到這件防禦塔裝備' };
  if (g.locked) return { ok: false, error: '🔒 這件裝備已鎖定，請先解除鎖定再重鑄' };
  const cost = smithCost(gearReforgeCost(g), meta.techTree);
  if ((meta.diamonds || 0) < cost) return { ok: false, error: '鑽石不足（需要 ' + cost + '💎）' };
  const curTpl = GEAR_TEMPLATES[g.templateId];
  const pool = (curTpl && curTpl.towerType && TOWER_EXCLUSIVE_GEARS[curTpl.towerType])
    ? TOWER_EXCLUSIVE_GEARS[curTpl.towerType].filter((t) => t !== g.templateId)
    : EXCLUSIVE_GEAR_IDS.filter((t) => t !== g.templateId);
  const tpl = pool[Math.floor(Math.random() * pool.length)];
  const from = g.templateId;
  const fresh = makeTowerGear(tpl, g.rarity, g.level || 0, g.id); // 保留品質、強化等級與 id（裝備中的參照不變）
  g.templateId = fresh.templateId; g.name = fresh.name;
  meta.diamonds -= cost;
  return { ok: true, outcome: { action: 'reforge', gearId, from, to: g.templateId, cost, gear: { ...g } } };
}

// 鐵匠鋪 3 合 1 合成升階
function fuseTowerGear(meta, body) {
  meta.towerGearBag = normalizeTowerGearBag(meta.towerGearBag);
  meta.towerGearEquipped = normalizeTowerGearEquipped(meta.towerGearEquipped, meta.towerGearBag);
  const ids = Array.isArray(body.gearIds) ? body.gearIds : [];
  const chk = checkFusion(meta.towerGearBag, meta.towerGearEquipped, ids);
  if (!chk.ok) return chk;
  const lockedIn = chk.items.find((g) => g.locked);
  if (lockedIn) return { ok: false, error: '🔒 「' + lockedIn.name + '」已鎖定，請先解除鎖定再合成' };
  const refund = Math.round(chk.items.reduce((a, g) => a + gearUpgradeSpent(g), 0) * 0.5);
  const idset = new Set(ids);
  meta.towerGearBag = meta.towerGearBag.filter((g) => !idset.has(g.id));
  const gear = fuseGearItems(chk.items, chk.next);
  meta.towerGearBag.push(gear);
  if (refund > 0) meta.diamonds = (meta.diamonds || 0) + refund;
  return { ok: true, outcome: { action: 'fuse', gearIds: ids, from: chk.rarity, to: chk.next, gear: { ...gear }, refund } };
}

function sanitizeRewards(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const diamonds = Math.max(0, Math.min(100000, Math.floor(Number(r.diamonds) || 0)));
  const skins = Array.isArray(r.skins) ? r.skins.filter((s) => typeof s === 'string' && SKINS[s]) : [];
  const mounts = Array.isArray(r.mounts) ? r.mounts.filter((m) => typeof m === 'string' && MOUNTS[m]) : [];
  const gears = Array.isArray(r.gears) ? r.gears.slice(0, 10).map((g) => {
    if (!g || typeof g !== 'object' || !GEAR_TEMPLATES[g.templateId]) return null;
    const rarity = GEAR_RARITIES[g.rarity] ? g.rarity : 'rare';
    const level = Math.max(0, Math.min(TOWER_GEAR_MAX_LEVEL, Math.floor(Number(g.level) || 0)));
    return { templateId: g.templateId, rarity, level };
  }).filter(Boolean) : [];
  return { diamonds, skins, mounts, gears };
}
function applyMailRewardsToMeta(meta, rewards) {
  const rw = sanitizeRewards(rewards);
  let diamonds = rw.diamonds;
  const addedSkins = [], addedMounts = [], addedGears = [];
  meta.ownedSkins = normalizeOwnedSkins(meta.ownedSkins);
  meta.ownedMounts = normalizeOwnedMounts(meta.ownedMounts);
  meta.towerGearBag = normalizeTowerGearBag(meta.towerGearBag);
  for (const s of rw.skins) if (!meta.ownedSkins.includes(s)) { meta.ownedSkins.push(s); addedSkins.push(s); }
  for (const mt of rw.mounts) if (!meta.ownedMounts.includes(mt)) { meta.ownedMounts.push(mt); if (!meta.equippedMount) meta.equippedMount = mt; addedMounts.push(mt); }
  for (const g of rw.gears) {
    const item = makeTowerGear(g.templateId, g.rarity, g.level);
    const res = grantGear(meta, item);
    if (res.autoDismantled) diamonds += res.autoDismantled;
    else if (res.gear) addedGears.push(res.gear);
  }
  meta.diamonds = Math.max(0, Math.round(meta.diamonds || 0)) + diamonds;
  return { diamonds, skins: addedSkins, mounts: addedMounts, gears: addedGears };
}

async function handleConvertLegacyGear(req, res) {
  if (req.method !== 'POST') return json(res, 405, { ok: false, error: 'Method not allowed' });
  let b = {};
  try { b = JSON.parse(await readBody(req, 8192) || '{}'); } catch { return json(res, 400, { ok: false, error: '資料格式錯誤' }); }
  const auth = String(req.headers.authorization || '');
  const key = db.verifyToken(b.token || auth.replace(/^Bearer\s+/i, ''));
  if (!key) return json(res, 401, { ok: false, error: '登入已過期，請重新登入' });
  const gearId = String(b.gearId || '').trim();
  if (!gearId) return json(res, 400, { ok: false, error: '請選擇要轉換的舊版裝備' });
  // 🎲 隨機轉換：結果完全由伺服器從全部專屬裝備中隨機決定，忽略客戶端送來的目標塔／裝備
  if (!EXCLUSIVE_GEAR_IDS.length) return json(res, 500, { ok: false, error: '目前沒有可轉換的專屬裝備' });
  const nextTpl = EXCLUSIVE_GEAR_IDS[crypto.randomInt(EXCLUSIVE_GEAR_IDS.length)];
  const targetTowerType = GEAR_TEMPLATES[nextTpl].towerType;
  let err = null, converted = null;
  const online = findOnlinePlayerByAccountKey(key);
  const updated = await serializeMeta(key, async () => {
    if (online) { await savePlayer(online); online.metaBusy = true; }
    try {
      const r = await db.updateMeta(key, (m) => {
        const bag = normalizeTowerGearBag(m.towerGearBag);
        const eq = normalizeTowerGearEquipped(m.towerGearEquipped, bag);
        const idx = bag.findIndex((g) => g.id === gearId);
        if (idx < 0) return { ok: false, error: '背包裡找不到這件裝備' };
        const oldGear = bag[idx];
        const oldTpl = GEAR_TEMPLATES[oldGear.templateId];
        if (!oldTpl || !oldTpl.legacy) return { ok: false, error: '只有舊版通用裝備可以免費轉換為專屬裝備' };
        if (oldGear.locked) return { ok: false, error: '🔒 這件裝備已鎖定，請先解除鎖定再轉換' };
        const nextGear = { ...oldGear, templateId: nextTpl };
        bag[idx] = nextGear;
        for (const [tk, list] of Object.entries(eq)) {
          if (tk !== targetTowerType && Array.isArray(list)) eq[tk] = list.filter((id) => id !== gearId);
        }
        converted = nextGear;
        m.towerGearBag = bag;
        m.towerGearEquipped = eq;
        return { ok: true };
      });
      if (r && !r.ok && r.error) err = r.error;
      return r && r.ok ? r.profile : null;
    } finally { if (online) online.metaBusy = false; }
  });
  if (err) return json(res, 400, { ok: false, error: err });
  if (!updated) return json(res, 404, { ok: false, error: '找不到帳號' });
  for (const p of allOnlinePlayers()) {
    if (p.accountKey === key) {
      withRoom(p.room, () => {
        p.towerGearBag = normalizeTowerGearBag(updated.towerGearBag);
        p.towerGearEquipped = normalizeTowerGearEquipped(updated.towerGearEquipped, p.towerGearBag);
        syncPlayerTowersGear(p);
        send(p.ws, metaPayload(p));
      });
    }
  }
  return json(res, 200, { ok: true, converted, profile: updated });
}
async function handleMailClaim(req, res) {
  if (req.method !== 'POST') return json(res, 405, { ok: false, error: 'Method not allowed' });
  let body = {};
  try { body = JSON.parse(await readBody(req, 8192) || '{}'); } catch { return json(res, 400, { ok: false, error: '資料格式錯誤' }); }
  const auth = String(req.headers.authorization || '');
  const key = db.verifyToken(body.token || auth.replace(/^Bearer\s+/i, ''));
  if (!key) return json(res, 401, { ok: false, error: '請先登入帳號才能領取郵件獎品' });
  const online = findOnlinePlayerByAccountKey(key);
  try {
    const result = await serializeMeta(key, async () => {
      if (online) { await savePlayer(online); online.metaBusy = true; }
      let claimedCount = 0;
      const totals = { diamonds: 0, skins: [], mounts: [], gears: [] };
      const r = await db.updateMeta(key, (meta) => {
        const box = Array.isArray(meta.mailbox) ? meta.mailbox : [];
        const targets = body.claimAll ? box.filter((m) => !m.claimed) : box.filter((m) => m.id === body.mailId && !m.claimed);
        if (!targets.length) return { ok: false, error: '沒有可領取的郵件' };
        for (const m of targets) {
          m.claimed = true;
          m.claimedAt = new Date().toISOString();
          const got = applyMailRewardsToMeta(meta, m.rewards);
          totals.diamonds += got.diamonds;
          totals.skins.push(...got.skins);
          totals.mounts.push(...got.mounts);
          totals.gears.push(...got.gears);
          claimedCount++;
        }
        meta.mailbox = box;
        return { ok: true };
      });
      return { r, claimedCount, totals };
    });
    if (online) online.metaBusy = false;
    if (!result.r.ok) return json(res, 400, { ok: false, error: result.r.error || '領取失敗' });
    const profile = profileOut(result.r.profile);
    auditLog('mail_claim', { account: key, claimedCount: result.claimedCount, diamonds: result.totals.diamonds });
    for (const q of allOnlinePlayers()) {
      if (q.accountKey !== key) continue;
      q.diamonds = profile.diamonds; q.redDiamonds = Math.max(0, Math.round(profile.redDiamonds || 0));
      q.ownedSkins = profile.ownedSkins;
      q.ownedMounts = profile.ownedMounts;
      q.equippedMount = profile.equippedMount;
      q.towerGearBag = normalizeTowerGearBag(profile.towerGearBag);
      q.towerGearEquipped = normalizeTowerGearEquipped(profile.towerGearEquipped, q.towerGearBag);
      q.mailbox = profile.mailbox;
      send(q.ws, metaPayload(q));
    }
    return json(res, 200, { ok: true, profile, claimedCount: result.claimedCount, rewards: result.totals });
  } catch (e) {
    if (online) online.metaBusy = false;
    return json(res, 500, { ok: false, error: '領取郵件失敗：' + e.message });
  }
}
async function handleAdminSendMail(req, res) {
  if (req.method !== 'POST') return json(res, 405, { ok: false, error: 'Method not allowed' });
  const secret = process.env.ADMIN_MAIL_SECRET || '';
  if (!secret) return json(res, 503, { ok: false, error: '管理員寄信金鑰（ADMIN_MAIL_SECRET）尚未設定，寄信入口已鎖定' });
  const auth = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
  const hdr = String(req.headers['x-admin-secret'] || '');
  if (auth !== secret && hdr !== secret) return json(res, 403, { ok: false, error: '管理員驗證失敗' });
  let body = {};
  try { body = JSON.parse(await readBody(req, 16384) || '{}'); } catch { return json(res, 400, { ok: false, error: '資料格式錯誤' }); }
  const title = String(body.title || '').trim().slice(0, 60);
  const content = String(body.body || '').trim().slice(0, 500);
  const from = String(body.from || '系統管理員').trim().slice(0, 24);
  if (!title) return json(res, 400, { ok: false, error: '請填寫郵件標題' });
  const rewards = sanitizeRewards(body.rewards);
  let targetKeys = [];
  if (body.target === 'all') {
    targetKeys = await db.listAccountKeys();
  } else if (Array.isArray(body.usernames) && body.usernames.length) {
    targetKeys = body.usernames.map((u) => String(u || '').trim().toLowerCase()).filter(Boolean);
  } else {
    return json(res, 400, { ok: false, error: '請指定 target: "all" 或 usernames 陣列' });
  }
  const mailItem = {
    id: 'mail_' + Date.now().toString(36) + '_' + Math.floor(Math.random() * 1e6).toString(36),
    title, body: content, from, createdAt: new Date().toISOString(), claimed: false, rewards,
  };
  const delivered = await db.deliverMail(targetKeys, mailItem);
  for (const q of allOnlinePlayers()) {
    if (q.accountKey && delivered.includes(q.accountKey)) {
      const box = Array.isArray(q.mailbox) ? q.mailbox : [];
      box.unshift({ ...mailItem, claimed: false });
      q.mailbox = box.slice(0, 50);
      send(q.ws, metaPayload(q));
      send(q.ws, { type: 'mail_received', title: mailItem.title });
    }
  }
  return json(res, 200, { ok: true, mailId: mailItem.id, deliveredCount: delivered.length, delivered });
}


// ---------- 本機管理員踢人／禁登指令（僅限本機直連且無 Cloudflare 代理標頭，或帶 ADMIN_MAIL_SECRET） ----------
const BANNED_FILE = path.join(ROOT, 'data', 'banned.json');
let bannedSet = new Set();
try {
  if (fs.existsSync(BANNED_FILE)) {
    const arr = JSON.parse(fs.readFileSync(BANNED_FILE, 'utf8'));
    if (Array.isArray(arr)) bannedSet = new Set(arr.map((x) => String(x || '').trim().toLowerCase()).filter(Boolean));
  }
} catch {}
function saveBanned() {
  try {
    fs.mkdirSync(path.dirname(BANNED_FILE), { recursive: true });
    fs.writeFileSync(BANNED_FILE, JSON.stringify([...bannedSet], null, 2), 'utf8');
  } catch {}
}
function isBannedIdentity(name, accountKey) {
  const n = String(name || '').trim().toLowerCase();
  const k = String(accountKey || '').trim().toLowerCase();
  return (n && bannedSet.has(n)) || (k && bannedSet.has(k));
}
function isAdminReq(req) {
  const secret = process.env.ADMIN_MAIL_SECRET || '';
  const auth = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '').trim();
  const hdr = String(req.headers['x-admin-secret'] || '');
  if (secret && (auth === secret || hdr === secret)) return true;
  const ip = req.socket && req.socket.remoteAddress;
  const isLocal = ip === '127.0.0.1' || ip === '::1' || ip === '::ffff:127.0.0.1';
  const viaProxy = !!(req.headers['cf-connecting-ip'] || req.headers['cf-ray'] || req.headers['x-forwarded-for']);
  return isLocal && !viaProxy;
}
function kickMatchingPlayers(target, reason) {
  const key = String(target || '').trim().toLowerCase();
  const kicked = [];
  if (!key) return kicked;
  for (const q of allOnlinePlayers()) {
    const qn = String(q.name || '').trim().toLowerCase();
    const qk = String(q.accountKey || '').trim().toLowerCase();
    if (qn === key || qk === key) {
      kicked.push({ id: q.id, name: q.name, accountKey: q.accountKey || null, roomCode: q.room ? q.room.code : null });
      const r = q.room;
      try { send(q.ws, { type: 'kicked', reason: reason || '你已被管理員移出伺服器' }); } catch {}
      if (r) {
        withRoom(r, () => {
          broadcast({ type: 'chat', system: true, name: '系統', color: '#f87171', text: '⛔ ' + (q.name || '玩家') + ' 已被移出伺服器', at: Date.now() });
        });
        detachPlayerFromCurrentRoom(q, { disconnected: true, saveSnapshot: false });
      }
      try { q.ws.close(4001, 'kicked'); } catch {}
    }
  }
  return kicked;
}
async function handleAdminKickBan(req, res, mode) {
  if (!isAdminReq(req)) return json(res, 403, { ok: false, error: '管理員驗證失敗' });
  if (mode === 'players') {
    return json(res, 200, {
      ok: true,
      players: allOnlinePlayers().map((q) => ({ id: q.id, name: q.name, accountKey: q.accountKey || null, roomCode: q.room ? q.room.code : null })),
      rooms: [...rooms.values()].map((r) => roomSummaryPublic(r)),
      banned: [...bannedSet],
    });
  }
  if (req.method !== 'POST') return json(res, 405, { ok: false, error: 'Method not allowed' });
  let body = {};
  try { body = JSON.parse(await readBody(req, 8192) || '{}'); } catch { return json(res, 400, { ok: false, error: '資料格式錯誤' }); }
  const target = String(body.target || '').trim();
  if (!target) return json(res, 400, { ok: false, error: '請指定玩家名稱或帳號 target' });
  const reason = String(body.reason || '').trim().slice(0, 120);
  if (mode === 'kick') {
    const kicked = kickMatchingPlayers(target, reason || '你已被管理員移出伺服器');
    return json(res, 200, { ok: true, kicked });
  }
  if (mode === 'ban') {
    bannedSet.add(target.toLowerCase());
    saveBanned();
    const kicked = kickMatchingPlayers(target, reason || '你已被管理員暫時限制進入伺服器');
    return json(res, 200, { ok: true, banned: [...bannedSet], kicked });
  }
  if (mode === 'unban') {
    bannedSet.delete(target.toLowerCase());
    saveBanned();
    return json(res, 200, { ok: true, banned: [...bannedSet] });
  }
  return json(res, 400, { ok: false, error: '未知操作' });
}

const server = http.createServer(async (req, res) => {
  const url = (req.url || '/').split('?')[0];
  if (url === '/api/auth/login') return handleAuth(req, res, 'login');
  if (url === '/api/auth/register') return handleAuth(req, res, 'register');
  if (url === '/api/auth/profile') return handleProfile(req, res);
  if (url === '/api/meta/upgrade') return handleMeta(req, res, 'upgrade');
  if (url === '/api/meta/skin') return handleMeta(req, res, 'skin');
  if (url === '/api/meta/loadout') return handleMeta(req, res, 'loadout');
  if (url === '/api/meta/gear') return handleMeta(req, res, 'gear');
  if (url === '/api/meta/shop') return handleMeta(req, res, 'shop');
  if (url === '/api/meta/color') return handleMeta(req, res, 'color');
  if (url === '/api/meta/appearance') return handleMeta(req, res, 'appearance');
  if (url === '/api/meta/medals') return handleMeta(req, res, 'medals');
  if (url === '/api/meta/buy_mount') return handleMeta(req, res, 'buy_mount');
  if (url === '/api/meta/equip_mount') return handleMeta(req, res, 'equip_mount');
  if (url === '/api/meta/reset_tech') return handleMeta(req, res, 'reset_tech');
  if (url === '/api/meta/convert_legacy_gear') return handleConvertLegacyGear(req, res);
  if (url === '/api/mail/claim') return handleMailClaim(req, res);
  if (url === '/api/admin/send_mail') return handleAdminSendMail(req, res);
  if (url === '/api/admin/players') return handleAdminKickBan(req, res, 'players');
  if (url === '/api/admin/kick') return handleAdminKickBan(req, res, 'kick');
  if (url === '/api/admin/ban') return handleAdminKickBan(req, res, 'ban');
  if (url === '/api/admin/unban') return handleAdminKickBan(req, res, 'unban');
  if (url === '/api/leaderboard') {
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { 'Content-Type': 'application/json; charset=utf-8', Allow: 'GET, HEAD' }); res.end(JSON.stringify({ ok: false, error: '排行榜為唯讀' })); return; }
    const u = new URL(req.url, 'http://localhost');
    const q = leaderboard.queryLeaderboard({ category: u.searchParams.get('category'), mode: u.searchParams.get('mode'), difficulty: u.searchParams.get('difficulty'), stageKey: u.searchParams.get('stageKey') });
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(q));
    return;
  }
  if (url === '/api/health') {
    const h = await db.dbHealth();
    return json(res, 200, { ok: true, db: h.mode, dbOk: h.ok, players: players.size });
  }
  if (url === '/api/mission-board') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-cache' });
    res.end(JSON.stringify(currentMissionBoard()));
    return;
  }
  if (url === '/api/status') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ phase: game.phase, stage: game.stage, biome: game.biome, playerCount: players.size, mobCount: mobs.length, seed: SEED, crystalState: game.crystalState, difficulty: game.difficulty, coreHp: game.coreHp, towerCount: towers.length, maxTowers: effectiveMaxTowers(), tileCount: game.playerTiles.size }));
    return;
  }
  if (url === '/favicon.ico') { res.writeHead(204); res.end(); return; }
  // 20261223z /sfx/<安全檔名>.mp3 直接對應 public/sfx/，只允許小寫英數與底線，避免漏列或路徑跳脫
  // 20261228q /bgm/<安全檔名>.mp3 生態背景音樂，只允許小寫英數與底線；不存在回 404
  const bgmm = /^\/bgm\/([a-z0-9_]+\.mp3)$/.exec(url);
  const sfxm = /^\/sfx\/([a-z0-9_]+\.mp3)$/.exec(url);
  // 20261223aa /models/turrets/<安全檔名>.glb 3D 塔模型，只允許小寫英數與底線；不存在回 404
  const mdlm = /^\/models\/turrets\/([a-z0-9_]+\.glb)$/.exec(url);
  // 20261228y /fonts/* 與 /ui/(frames|icons|towers|cores|items)/*.png 像素 UI 靜態資源
  const fontm = /^\/fonts\/([a-zA-Z0-9_.-]+\.(?:woff2|ttf|txt))$/.exec(url);
  const uim = /^\/ui\/(frames|icons|towers|cores|items|weapons|merchant|difficulty|maps|templates|shop)\/([a-z0-9_-]+\.(?:png|webp|jpg|jpeg|svg))$/.exec(url);
  const uiMime = uim ? (uim[2].endsWith('.webp') ? 'image/webp' : uim[2].endsWith('.svg') ? 'image/svg+xml' : (uim[2].endsWith('.jpg') || uim[2].endsWith('.jpeg')) ? 'image/jpeg' : 'image/png') : null;
  const fontMime = fontm ? (fontm[1].endsWith('.woff2') ? 'font/woff2' : fontm[1].endsWith('.ttf') ? 'font/ttf' : 'text/plain; charset=utf-8') : null;
  const route = bgmm ? ['public/bgm/' + bgmm[1], 'audio/mpeg'] : sfxm ? ['public/sfx/' + sfxm[1], 'audio/mpeg'] : mdlm ? ['public/models/turrets/' + mdlm[1], 'model/gltf-binary'] : fontm ? ['public/fonts/' + fontm[1], fontMime] : uim ? ['public/ui/' + uim[1] + '/' + uim[2], uiMime] : ROUTES[url];
  if (!route) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Not found'); return; }
  fs.readFile(path.join(ROOT, route[0]), (err, data) => {
    if (err) { if (sfxm || mdlm || bgmm || fontm || uim) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Not found'); return; } res.writeHead(500); res.end('Read error'); return; }
    res.writeHead(200, { 'Content-Type': route[1], 'Cache-Control': 'no-cache' });
    res.end(data);
  });
});

// ==================== 🚪 標準多房間大廳（GameRoom 狀態隔離）＋ 五層防外掛安全底層 ====================
const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ROOM_MAX_PLAYERS_LIMIT = 4;
const WORLD_BOUND = 95;
const MAX_CONN_PER_IP = Math.max(1, Number(process.env.MAX_CONN_PER_IP) || 12);
const WS_RATE_WARN = Math.max(20, Number(process.env.WS_RATE_WARN) || 120);
const WS_RATE_BURST = Math.max(40, Number(process.env.WS_RATE_BURST) || 250);

const rooms = new Map(); // code -> GameRoom
let activeRoom = null;
const ipConnections = new Map(); // ip -> Set<ws>
const ipMsgRates = new Map();    // ip -> { winStart, count }

function allOnlinePlayers() {
  const out = [];
  for (const r of rooms.values()) {
    for (const p of r.state.players.values()) out.push(p);
  }
  return out;
}
function findOnlinePlayerByAccountKey(key) {
  if (!key) return null;
  for (const r of rooms.values()) {
    for (const p of r.state.players.values()) {
      if (p.accountKey === key) return p;
    }
  }
  return null;
}

function makeRoomCode() {
  for (let tries = 0; tries < 64; tries++) {
    let code = '';
    const bytes = crypto.randomBytes(6);
    for (let i = 0; i < 6; i++) code += ROOM_CODE_CHARS[bytes[i] % ROOM_CODE_CHARS.length];
    if (!rooms.has(code)) return code;
  }
  return crypto.randomBytes(4).toString('hex').toUpperCase().slice(0, 6);
}

function sanitizeRoomName(name, fallback = '方塊小島房間') {
  const s = String(name || '').replace(/[<>&"'\r\n\t]/g, '').trim().slice(0, 24);
  return s || fallback;
}

function hashRoomPassword(pw) {
  const clean = String(pw || '').trim().slice(0, 32);
  if (!clean) return { salt: null, hash: null };
  const salt = crypto.randomBytes(12).toString('hex');
  const hash = crypto.scryptSync(clean, salt, 24).toString('hex');
  return { salt, hash };
}

function verifyRoomPassword(pw, salt, hash) {
  if (!hash || !salt) return true;
  const clean = String(pw || '').trim().slice(0, 32);
  if (!clean) return false;
  try {
    const derived = crypto.scryptSync(clean, salt, 24);
    const expected = Buffer.from(hash, 'hex');
    return derived.length === expected.length && crypto.timingSafeEqual(derived, expected);
  } catch { return false; }
}

function createRoomState() {
  return {
    players: new Map(),
    killCounter: 0,
    mobs: [],
    electricFields: [],
    skyShells: [],
    pendingProjectiles: [],
    burnZones: [],
    acidZones: [],
    dropPods: [],
    weaponSummons: [],
    weaponBoomerangs: [],
    weaponFireZones: [],
    towers: [],
    auraBuffs: new Map(),
    auraVersion: 0,
    towerById: new Map(),
    soldiers: [],
    lootDrops: [],
    waveDropQuota: new Map(),
    settledThrough: 0,
    game: createInitialGame(),
    offlineOwners: new Map(),
    hostKey: null,
    towerDamageLog: new Map(),
    _lastDmgSig: '', _lastComboSig: '', _hadTowerFx: false, _hadSoldiers: false, _hadTowerAim: false,
    inTick: false,
    tickHits: new Map(),
    tickShots: [], tickDeaths: [], tickGearFx: [], tickSoldierHits: [],
    forcedSpawnerKinds: null,
    lastNextWaveAt: 0, tailRushSince: 0, tailRushAnnounced: false,
    lastRestartAt: 0, lastSpeedToggleAt: 0,
    lastPrimaryCrystalKey: '',
    runSnapshots: new Map(),
    chestReqAt: new Map(),
    autoClaimTimer: null,
    lastTick: Date.now(),
    monsterIslandsPos: MONSTER_ISLANDS.map((isl) => ({ id: isl.id, gx: isl.tile.gx, gz: isl.tile.gz })),
  };
}

function loadRoomState(r) {
  const s = r.state;
  players = s.players; killCounter = s.killCounter; mobs = s.mobs;
  electricFields = s.electricFields; skyShells = s.skyShells;
  pendingProjectiles = s.pendingProjectiles; burnZones = s.burnZones;
  acidZones = s.acidZones; dropPods = s.dropPods; weaponSummons = s.weaponSummons || []; weaponBoomerangs = s.weaponBoomerangs || []; weaponFireZones = s.weaponFireZones || []; towers = s.towers;
  auraBuffs = s.auraBuffs; auraVersion = s.auraVersion; towerById = s.towerById;
  soldiers = s.soldiers; lootDrops = s.lootDrops; waveDropQuota = s.waveDropQuota;
  settledThrough = s.settledThrough; game = s.game; offlineOwners = s.offlineOwners;
  hostKey = s.hostKey; towerDamageLog = s.towerDamageLog;
  _lastDmgSig = s._lastDmgSig; _lastComboSig = s._lastComboSig;
  _hadTowerFx = s._hadTowerFx; _hadSoldiers = s._hadSoldiers; _hadTowerAim = s._hadTowerAim;
  inTick = s.inTick; tickHits = s.tickHits; tickShots = s.tickShots;
  tickDeaths = s.tickDeaths; tickGearFx = s.tickGearFx; tickSoldierHits = s.tickSoldierHits;
  forcedSpawnerKinds = s.forcedSpawnerKinds; lastNextWaveAt = s.lastNextWaveAt;
  tailRushSince = s.tailRushSince; tailRushAnnounced = s.tailRushAnnounced;
  lastRestartAt = s.lastRestartAt; lastSpeedToggleAt = s.lastSpeedToggleAt;
  lastPrimaryCrystalKey = s.lastPrimaryCrystalKey;
  runSnapshots = s.runSnapshots; chestReqAt = s.chestReqAt;
  autoClaimTimer = s.autoClaimTimer; lastTick = s.lastTick;
  if (s.monsterIslandsPos) setMonsterIslandPositions(s.monsterIslandsPos);
  activeRoom = r;
}

function saveRoomState(r) {
  const s = r.state;
  s.players = players; s.killCounter = killCounter; s.mobs = mobs;
  s.electricFields = electricFields; s.skyShells = skyShells;
  s.pendingProjectiles = pendingProjectiles; s.burnZones = burnZones;
  s.acidZones = acidZones; s.dropPods = dropPods; s.weaponSummons = weaponSummons; s.weaponBoomerangs = weaponBoomerangs; s.weaponFireZones = weaponFireZones; s.towers = towers;
  s.auraBuffs = auraBuffs; s.auraVersion = auraVersion; s.towerById = towerById;
  s.soldiers = soldiers; s.lootDrops = lootDrops; s.waveDropQuota = waveDropQuota;
  s.settledThrough = settledThrough; s.game = game; s.offlineOwners = offlineOwners;
  s.hostKey = hostKey; s.towerDamageLog = towerDamageLog;
  s._lastDmgSig = _lastDmgSig; s._lastComboSig = _lastComboSig;
  s._hadTowerFx = _hadTowerFx; s._hadSoldiers = _hadSoldiers; s._hadTowerAim = _hadTowerAim;
  s.inTick = inTick; s.tickHits = tickHits; s.tickShots = tickShots;
  s.tickDeaths = tickDeaths; s.tickGearFx = tickGearFx; s.tickSoldierHits = tickSoldierHits;
  s.forcedSpawnerKinds = forcedSpawnerKinds; s.lastNextWaveAt = lastNextWaveAt;
  s.tailRushSince = tailRushSince; s.tailRushAnnounced = tailRushAnnounced;
  s.lastRestartAt = lastRestartAt; s.lastSpeedToggleAt = lastSpeedToggleAt;
  s.lastPrimaryCrystalKey = lastPrimaryCrystalKey;
  s.runSnapshots = runSnapshots; s.chestReqAt = chestReqAt;
  s.autoClaimTimer = autoClaimTimer; s.lastTick = lastTick;
  s.monsterIslandsPos = MONSTER_ISLANDS.map((isl) => ({ id: isl.id, gx: isl.tile.gx, gz: isl.tile.gz }));
}

function withRoom(room, fn) {
  if (!room) return undefined;
  const prev = activeRoom;
  if (prev && prev !== room) saveRoomState(prev);
  if (prev !== room) loadRoomState(room);
  try {
    return fn();
  } finally {
    saveRoomState(room);
    if (prev && prev !== room && rooms.has(prev.code)) loadRoomState(prev);
    else if (!prev) activeRoom = null;
  }
}

function createGameRoom({ name, maxPlayers = 4, isPublic = true, password = '' } = {}) {
  const code = makeRoomCode();
  const maxP = Math.max(1, Math.min(ROOM_MAX_PLAYERS_LIMIT, Math.round(Number(maxPlayers) || 4)));
  const pw = hashRoomPassword(password);
  const room = {
    id: 'room_' + code,
    code,
    name: sanitizeRoomName(name, '方塊小島 #' + code.slice(0, 3)),
    hostId: null,
    maxPlayers: maxP,
    isPublic: isPublic !== false,
    passwordSalt: pw.salt,
    passwordHash: pw.hash,
    hasPassword: !!pw.hash,
    createdAt: Date.now(),
    state: createRoomState(),
  };
  rooms.set(code, room);
  withRoom(room, () => { initWorld(); });
  return room;
}

function roomStageLabel(r) {
  const g = r.state.game;
  if (!g || g.phase === 'hub') return '主城等待中';
  if (g.phase === 'launching') return '準備出征中';
  const st = g.stage && STAGES[g.stage];
  if (st) return st.name || g.stage;
  return g.difficulty === 'endless' ? '無盡模式' : '戰鬥中';
}

function roomHostPlayer(r) {
  const ps = [...r.state.players.values()];
  if (!ps.length) return null;
  let h = r.hostId ? r.state.players.get(r.hostId) : null;
  if (!h) {
    ps.sort((a, b) => (a.joinedRoomAt || 0) - (b.joinedRoomAt || 0));
    h = ps[0];
    r.hostId = h.id;
    r.state.hostKey = hostKeyOf(h);
  }
  return h;
}

function roomSummaryPublic(r) {
  const host = roomHostPlayer(r);
  const g = r.state.game;
  return {
    code: r.code,
    name: r.name,
    hostId: host ? host.id : null,
    hostName: host ? host.name : '—',
    playerCount: r.state.players.size,
    maxPlayers: r.maxPlayers,
    isPublic: r.isPublic,
    hasPassword: r.hasPassword,
    status: g && g.phase === 'hub' ? 'hub' : 'playing',
    phase: g ? g.phase : 'hub',
    stage: g ? g.stage : null,
    stageName: roomStageLabel(r),
    wave: g ? (g.endlessWave || 0) : 0,
    createdAt: r.createdAt,
  };
}

function roomDetailForMember(r) {
  const base = roomSummaryPublic(r);
  const members = [...r.state.players.values()]
    .sort((a, b) => (a.joinedRoomAt || 0) - (b.joinedRoomAt || 0))
    .map((p) => ({
      id: p.id,
      name: p.name,
      isHost: p.id === base.hostId,
      color: playerColorOf(p),
    }));
  return { ...base, members };
}

function listPublicRooms() {
  const out = [];
  for (const r of rooms.values()) {
    if (!r.isPublic) continue;
    if (r.state.players.size <= 0) continue;
    out.push(roomSummaryPublic(r));
  }
  out.sort((a, b) => {
    if (a.status !== b.status) return a.status === 'hub' ? -1 : 1;
    if (b.playerCount !== a.playerCount) return b.playerCount - a.playerCount;
    return b.createdAt - a.createdAt;
  });
  return out;
}

function cleanupEmptyRoom(r) {
  if (!r || !rooms.has(r.code)) return;
  if (r.state.players.size > 0) return;
  if (r.state.autoClaimTimer) { clearTimeout(r.state.autoClaimTimer); r.state.autoClaimTimer = null; }
  premiumShop.onRoomEmptied(r);
  premiumBoost.onRoomEmptied(r).catch(() => {});
  rooms.delete(r.code);
}

function broadcastRoomInfo(r) {
  if (!r || !rooms.has(r.code)) return;
  const info = roomDetailForMember(r);
  withRoom(r, () => {
    broadcast({ type: 'room_info', room: info, hostId: info.hostId });
  });
}

function detachPlayerFromCurrentRoom(p, { disconnected = false, saveSnapshot = true } = {}) {
  const oldRoom = p && p.room;
  if (!oldRoom || !rooms.has(oldRoom.code)) { if (p) p.room = null; return; }
  let newHost = null;
  withRoom(oldRoom, () => {
    const wasHost = oldRoom.hostId === p.id;
    // 直接玩家交易已移除
    if (saveSnapshot && !p.joining) saveRunSnapshot(p);
    try { lbNoteParticipant(p); const _lp = game.runParticipants instanceof Map ? game.runParticipants.get(lbPlayerKey(p)) : null; if (_lp) { _lp.damage = Math.max(_lp.damage || 0, p.damageDealt || 0); const _eq = getEquippedPlantCoreOf(p); if (_eq) _lp.ace = { towerType: _eq.towerType, id: _eq.id, name: _eq.name, rarity: _eq.rarity, level: _eq.level }; } } catch {}
    if (disconnected && !p.joining && game.phase !== 'hub') offlineOwners.set(p.id, { at: Date.now(), name: p.name });
    players.delete(p.id);
    merchant.openBy.delete(p.id);
    game.retreatVotes.delete(p.id);
    game.harvestReturnVotes.delete(p.id);
    if (refreshCoreMaxHp()) broadcast({ type: 'core_max_changed', ...gameInfo() });
    broadcast({ type: 'player_leave', id: p.id });
    if (players.size > 0) {
      if (wasHost) {
        const remaining = [...players.values()].sort((a, b) => (a.joinedRoomAt || 0) - (b.joinedRoomAt || 0));
        newHost = remaining[0] || null;
        if (newHost) {
          oldRoom.hostId = newHost.id;
          hostKey = hostKeyOf(newHost);
          broadcast({ type: 'chat', system: true, name: '系統', color: '#fbbf24', text: '👑 房主已自動移交給 ' + newHost.name, at: Date.now() });
        }
      }
      if (game.phase === 'combat' && game.retreatVotes.size) {
        const online = onlinePlayers();
        if (online.length && online.every((q) => game.retreatVotes.has(q.id))) returnToHub('retreat');
      }
      if (game.phase === 'harvest') {
        if (!checkHarvestReturnAll() && onlinePlayers().length) broadcastHarvestVotes(p.name, false);
      }
    }
  });
  p.room = null;
  if (oldRoom.state.players.size === 0) {
    cleanupEmptyRoom(oldRoom);
  } else {
    broadcastRoomInfo(oldRoom);
  }
}

function attachPlayerToRoom(p, targetRoom, { isRoomSwitch = false, notice = '' } = {}) {
  if (!p || !targetRoom || !rooms.has(targetRoom.code)) return false;
  if (p.room && p.room !== targetRoom) {
    detachPlayerFromCurrentRoom(p, { disconnected: false, saveSnapshot: false });
  }
  const s = SPAWNS[(p.id - 1) % SPAWNS.length];
  if (isRoomSwitch) {
    p.x = s[0]; p.z = s[1]; p.y = FLOOR_Y; p.yaw = -Math.PI / 2;
    p.mounted = false; p.hp = p.maxHp || 100;
    p.gold = p.startGold || START_GOLD;
    p.kills = 0; p.damageDealt = 0; p.towerStats = {}; p.matchTowersBuilt = 0; resetMatchWeaponState(p);
    resetPlayerTechBuffs(p); resetPlayerRunBuffs(p);
  }
  p._moveGraceUntil = Date.now() + 2000;
  p._lastMoveAt = Date.now();
  p._lastMoveX = p.x; p._lastMoveZ = p.z;
  p.room = targetRoom;
  p.joinedRoomAt = Date.now();

  withRoom(targetRoom, () => {
    if (!targetRoom.hostId || !players.has(targetRoom.hostId)) {
      targetRoom.hostId = p.id;
      hostKey = hostKeyOf(p);
    }
    players.set(p.id, p);
    lbNoteParticipant(p);
    const restored = isRoomSwitch ? false : restoreRunSnapshot(p);
    if (game.phase === 'harvest') { const rp = p; setTimeout(() => { if (rooms.has(targetRoom.code)) withRoom(targetRoom, () => resendSettledHarvest(rp)); }, 1200); }
    if (false && game.phase === 'harvest' && game.autoClaimPending && !game.autoClaimDeadline) {
      game.autoClaimPending = false;
      const rRef = targetRoom;
      setTimeout(() => {
        if (!rooms.has(rRef.code)) return;
        withRoom(rRef, () => { if (game.phase === 'harvest' && !game.autoClaimDeadline && onlinePlayers().length) startAutoClaimCountdown(); });
      }, 1500);
    }
    if (game.phase === 'combat') {
      if (refreshCoreMaxHp()) broadcast({ type: 'core_max_changed', ...gameInfo() });
      if (grantArtisanHammer(p)) send(p.ws, invPayload(p));
    }
    const rDetail = roomDetailForMember(targetRoom);
    send(p.ws, {
      type: 'welcome', id: p.id, seed: SEED, roomSwitch: !!isRoomSwitch, room: rDetail,
      players: [...players.values()].map(publicPlayer), mobs: mobs.map(publicMob), ...gameInfo(),
      inventory: p.inventory, equippedGun: p.equippedGun, equippedBlade: p.equippedBlade,
      account: p.accountKey ? { username: p.name, bestWave: p.bestWave, bestKills: p.bestKills, bestDamage: p.bestDamage } : null,
      diamonds: p.diamonds || 0, redDiamonds: p.redDiamonds || 0, marketCoins: Math.max(0, Math.round(p.marketCoins || 0)), pendingMarketEarnings: p.accountKey ? market.getPendingEarningsSummary(p.accountKey).amount : 0, techTree: p.techTree || {}, skin: p.skin || 'default', ownedSkins: p.ownedSkins || ['default'],
      clearedStages: normalizeClearedStages(p.clearedStages), supplyBuffs: normalizeSupplyBuffs(p.supplyBuffs),
      towerLoadout: normalizeLoadout(p.towerLoadout, p.clearedStages), activeLoadout: normalizeLoadout(p.activeLoadout, p.clearedStages),
      towerGearBag: normalizeTowerGearBag(p.towerGearBag), towerGearEquipped: normalizeTowerGearEquipped(p.towerGearEquipped, p.towerGearBag),
      maxHp: p.maxHp || 100, moveSpeedMult: r2(p.speedMult || 1), startGold: p.startGold || START_GOLD,
      reconnectToken: p.reconnectToken, runRestored: restored || undefined,
      careerStats: p.careerStats, achievements: p.achievements, mastery: p.mastery, playerLevel: playerLevelPayload(p), towerMeta: towerMetaPayload(p), unlockedMedals: playerUnlockedMedals(p), pinnedMedals: playerPinnedMedals(p),
      playerColor: playerColorOf(p), ownedMounts: normalizeOwnedMounts(p.ownedMounts), equippedMount: p.equippedMount || '', appearance: normalizeAppearance(p.appearance),
      materials: normalizeMaterials(p.materials), magicCores: normalizeMagicCores(p.magicCores), corePity: normalizeCorePity(p.corePity),
      plantCores: normalizePlantCores(p.plantCores), equippedPlantCoreId: normalizeEquippedPlantCoreId(p.equippedPlantCoreId, normalizePlantCores(p.plantCores)),
      bossCosmetics: normalizeBossCosmetics(p.bossCosmetics),
    });
    if (p.accountKey || restored) send(p.ws, metaPayload(p));
    if (restored) {
      send(p.ws, invPayload(p));
      send(p.ws, { type: 'run_restored', oldId: p._runRestored.oldId, gold: Math.floor(p.gold || 0), towers: p._runRestored.rebound });
      if (p._runRestored.rebound) broadcast({ type: 'towers_sync', towers: towers.map(publicTower) });
    }
    if (p.loginGiftDelivered) { p.loginGiftDelivered = false; send(p.ws, { type: 'mail_received', title: '🎁 登入福利：50,000 鑽石' }); }
    send(p.ws, { type: 'room_joined', room: rDetail, notice: notice || undefined });
    premiumBoost.sendToPlayer(p, targetRoom);
    broadcastExcept(p.id, { type: 'player_join', player: publicPlayer(p) });
    broadcast({ type: 'room_info', room: rDetail, hostId: rDetail.hostId });
  });
  return true;
}

function getClientIp(req) {
  const xff = req && req.headers && req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) return xff.split(',')[0].trim();
  const cf = req && req.headers && req.headers['cf-connecting-ip'];
  if (typeof cf === 'string' && cf.trim()) return cf.trim();
  return (req && req.socket && req.socket.remoteAddress) || 'unknown';
}

function checkWsRateLimit(ws, me) {
  const now = Date.now();
  if (!ws._rate) ws._rate = { winStart: now, count: 0, warnStreak: 0 };
  const r = ws._rate;
  if (now - r.winStart >= 1000) {
    r.warnStreak = r.count > WS_RATE_WARN ? r.warnStreak + 1 : 0;
    r.winStart = now;
    r.count = 0;
  }
  r.count++;
  const ip = ws._clientIp || 'unknown';
  let ipr = ipMsgRates.get(ip);
  if (!ipr || now - ipr.winStart >= 1000) { ipr = { winStart: now, count: 0 }; ipMsgRates.set(ip, ipr); }
  ipr.count++;

  if (r.count > WS_RATE_BURST || r.warnStreak >= 2 || ipr.count > WS_RATE_BURST * 3) {
    auditLog('rate_limit_kick', { ip, account: me?.accountKey || null, name: me?.name || null, sockRate: r.count, warnStreak: r.warnStreak, ipRate: ipr.count });
    send(ws, { type: 'kicked', reason: '連線封包頻率過高，已自動中斷連線' });
    try { ws.close(4029, 'rate_limited'); } catch {}
    return false;
  }
  if (r.count === WS_RATE_WARN + 1) {
    auditLog('rate_limit_warn', { ip, account: me?.accountKey || null, name: me?.name || null, sockRate: r.count });
  }
  return true;
}

const SPAWNS = [[-2, 4], [-2, -4], [-4, 2], [-4, -2], [0, 4]];
const wss = new WebSocketServer({ server, maxPayload: 64 * 1024, perMessageDeflate: { threshold: 1024 } }); // 20261229k 效能：state 每秒約 15 次、每則約 7.5KB，壓縮後約 1.5KB（單則壓縮約 0.1ms）;
wss.on('connection', (ws, req) => {
  ws.isAlive = true;
  ws._clientIp = getClientIp(req);
  let ipSet = ipConnections.get(ws._clientIp);
  if (!ipSet) { ipSet = new Set(); ipConnections.set(ws._clientIp, ipSet); }
  if (ipSet.size >= MAX_CONN_PER_IP) {
    auditLog('ip_conn_limit', { ip: ws._clientIp, current: ipSet.size, limit: MAX_CONN_PER_IP });
    send(ws, { type: 'kicked', reason: '此 IP 同時連線數已達上限，請關閉多餘分頁後再試' });
    try { ws.close(4029, 'ip_limit'); } catch {}
    return;
  }
  ipSet.add(ws);
  ws.on('pong', () => { ws.isAlive = true; });
  let me = null;
  ws.on('message', (raw) => {
    if (!checkWsRateLimit(ws, me)) return;
    let msg;
    try { msg = JSON.parse(raw.toString()); } catch { return; }
    if (!msg || typeof msg !== 'object') return;
    try {
    if (msg.type === 'ping') { send(ws, { type: 'pong', t: msg.t }); return; }
    if (msg.type === 'list_rooms') { send(ws, { type: 'rooms_list', rooms: listPublicRooms() }); return; }

    // Layer 2: Block all debug_* messages when ENABLE_DEBUG_COMMANDS !== '1'
    if (typeof msg.type === 'string' && msg.type.startsWith('debug_') && me && me.room) { me.room.debugUsed = true; if (me.room.state && me.room.state.game) { me.room.state.game.runDebugUsed = true; premiumShop.onDebug(me.room.state.game, me.room).catch(() => {}); } }
    if (typeof msg.type === 'string' && msg.type.startsWith('debug_') && !DEBUG) {
      auditLog('debug_rejected', { ip: ws._clientIp, account: me?.accountKey || null, name: me?.name || null, cmd: msg.type });
      send(ws, { type: 'error_notice', code: 'debug_disabled', message: '除錯指令已在正式環境停用' });
      return;
    }

    if (msg.type === 'join') {
      if (isBannedIdentity(msg.name, null)) { send(ws, { type: 'kicked', reason: '你已被管理員限制進入伺服器' }); try { ws.close(4003, 'banned'); } catch {} return; }
      if (me) return;
      const name = String(msg.name || '玩家').replace(/[<>&"']/g, '').trim().slice(0, 12) || '玩家';
      const id = nextId++;
      const s = SPAWNS[(id - 1) % SPAWNS.length];
      const guestStarter = [makeStarterTowerGear()];
      me = { id, name, ws, x: s[0], z: s[1], y: FLOOR_Y, yaw: -Math.PI / 2, weapon: 'class', hp: 100, kills: 0, gold: START_GOLD, lastShot: 0, lastMelee: 0,
        inventory: [], equippedGun: makeLootItem('weapon', 1, 'rifle'), equippedBlade: makeLootItem('weapon', 1, 'blade'),
        damageDealt: 0, towerStats: {}, accountKey: null, bestWave: 0, bestKills: 0, bestDamage: 0, saveTimer: null, joining: true,
        diamonds: 0, techTree: {}, skin: 'default', ownedSkins: ['default'], towerLoadout: [...DEFAULT_LOADOUT], activeLoadout: [...DEFAULT_LOADOUT],
        towerGearBag: guestStarter, towerGearEquipped: normalizeTowerGearEquipped({}, guestStarter), maxHp: 100, chilled: false,
        clearedStages: [], supplyBuffs: { hammer: 0, gold: 0 },
        playerColor: '', ownedMounts: [], equippedMount: '', mounted: false, appearance: normalizeAppearance({}),
        careerStats: normalizeCareerStats({}), achievements: {}, mastery: normalizeMastery({}), pinnedMedals: [] };
      applyTech(me, {});
      // 🔁 訪客重連 token：沿用客戶端帶回的 token，沒有就發一組新的
      const rt = typeof msg.reconnectToken === 'string' && /^[a-f0-9]{16,64}$/.test(msg.reconnectToken) ? msg.reconnectToken : crypto.randomBytes(16).toString('hex');
      me.reconnectToken = rt;
      const pending = me;
      (async () => {
        let profile = null;
        const key = msg.token ? db.verifyToken(msg.token) : null;
        if (msg.token && !key) send(ws, { type: 'auth_expired' });
        if (key) {
          try {
            let acc = await db.getAccount(key);
            if (acc) {
              const migJoin = await migrateTechToLevel(key);
              if (migJoin.profile) acc = { ...migJoin.profile, passwordHash: acc.passwordHash };
              const giftJoin = await ensureLoginGiftMail(key);
              if (giftJoin.profile) acc = { ...giftJoin.profile, passwordHash: acc.passwordHash };
              pending.loginGiftDelivered = giftJoin.delivered;
              profile = profileOut(acc);
              pending.accountKey = key; pending.name = cleanName(acc.username) || name;
              pending.bestWave = profile.bestWave; pending.bestKills = profile.bestKills; pending.bestDamage = profile.bestDamage;
              if (profile.equippedGun && profile.equippedGun.slot === 'gun') pending.equippedGun = profile.equippedGun;
              if (profile.equippedBlade && profile.equippedBlade.slot === 'melee') pending.equippedBlade = profile.equippedBlade;
              pending.inventory = profile.inventory;
              pending.diamonds = profile.diamonds || 0; pending.redDiamonds = Math.max(0, Math.round(profile.redDiamonds || 0)); pending.marketCoins = Math.max(0, Math.round(profile.marketCoins || 0));
              pending.materials = normalizeMaterials(profile.materials); pending.magicCores = normalizeMagicCores(profile.magicCores); pending.corePity = normalizeCorePity(profile.corePity);
              pending.plantCores = normalizePlantCores(profile.plantCores); pending.equippedPlantCoreId = normalizeEquippedPlantCoreId(profile.equippedPlantCoreId, pending.plantCores);
              pending.bossCosmetics = normalizeBossCosmetics(profile.bossCosmetics);
              pending.equippedCosmetics = profile.equippedCosmetics || { weapons: {}, footsteps: '' };
              pending.ownedSkins = profile.ownedSkins;
              pending.skin = profile.equippedSkin;
              pending.towerLoadout = normalizeLoadout(profile.towerLoadout, profile.clearedStages);
              pending.activeLoadout = [...pending.towerLoadout];
              pending.towerGearBag = normalizeTowerGearBag(profile.towerGearBag);
              pending.towerGearEquipped = normalizeTowerGearEquipped(profile.towerGearEquipped, pending.towerGearBag);
              pending.clearedStages = normalizeClearedStages(profile.clearedStages);
              pending.supplyBuffs = normalizeSupplyBuffs(profile.supplyBuffs);
              pending.playerColor = profile.playerColor; pending.ownedMounts = profile.ownedMounts; pending.equippedMount = profile.equippedMount; pending.mailbox = Array.isArray(profile.mailbox) ? profile.mailbox : []; pending.appearance = normalizeAppearance(profile.appearance);
              pending.careerStats = normalizeCareerStats(profile.careerStats); pending.achievements = normalizeAchievements(profile.achievements); pending.mastery = normalizeMastery(profile.mastery); pending.pinnedMedals = normalizePinnedMedals(profile.pinnedMedals, computeUnlockedMedals(pending.achievements, pending.mastery)); pending.playerExp = normalizePlayerExp(profile.playerExp); pending.claimedLevelMilestones = normalizeClaimedMilestones(profile.claimedLevelMilestones); pending.towerMeta = normalizeTowerMeta(profile.towerMeta, pending.mastery); claimPlayerMilestones(pending, playerLevelFromExp(pending.playerExp));
              // 🌿 20261224f 讀回帳號真實的分支里程碑統計、真實已解鎖分支與戰前 4 選 2 攜帶（攜帶只依「可否選用」判斷過濾，測試全解鎖時 C/D 攜帶不會被丟掉）
              pending.towerBranchStats = normalizeTowerBranchStats(profile.towerBranchStats);
              pending.towerBranchUnlocked = normalizeTowerBranchUnlocked(profile.towerBranchUnlocked, pending.towerBranchStats);
              pending.towerBranchLoadout = normalizeTowerBranchLoadout(profile.towerBranchLoadout, effectiveTowerBranchUnlocked(pending.towerBranchUnlocked, pending.towerBranchStats));
              checkAndAwardAchievements(pending, { silent: true });
              applyTech(pending, profile.techTree);
              pending.hp = pending.maxHp;
              pending.gold = pending.startGold;
            }
          } catch (e) { console.error('[db] load failed:', e.message); }
        }
        if (!pending.accountKey && Array.isArray(msg.loadout)) {
          pending.towerLoadout = normalizeLoadout(msg.loadout, pending.clearedStages);
          pending.activeLoadout = [...pending.towerLoadout];
        }
        pending.joining = false;
        if (ws.readyState !== 1) return;
        // Layer 4: 單帳號單房／重複登入接管（跨所有房間檢查）
        if (pending.accountKey) {
          for (const q of allOnlinePlayers()) {
            if (q.accountKey === pending.accountKey) {
              auditLog('account_superseded', { account: pending.accountKey, oldId: q.id, newId: pending.id, oldRoom: q.room ? q.room.code : null });
              await savePlayer(q);
              q._replaced = true;
              detachPlayerFromCurrentRoom(q, { disconnected: true, saveSnapshot: false });
              send(q.ws, { type: 'kicked', reason: '這個帳號在其他地方登入了' });
              try { q.ws.close(4002, 'superseded'); } catch {}
            }
          }
        }

        // 決定進哪個房間：若帶有 ?room=CODE 則嘗試加入該房；否則建立一個屬於自己的公開房間
        let targetRoom = null;
        let pwRequiredInfo = null;
        let joinNotice = '';
        const reqCode = typeof msg.roomCode === 'string' ? msg.roomCode.trim().toUpperCase().slice(0, 8) : '';
        if (reqCode) {
          const found = rooms.get(reqCode);
          if (!found) {
            joinNotice = '找不到房號 ' + reqCode + '，已為你建立新房間';
          } else if (found.state.players.size >= found.maxPlayers) {
            joinNotice = '房間 ' + reqCode + ' 人數已滿，已為你建立新房間';
          } else if (found.hasPassword && !verifyRoomPassword(msg.roomPassword || '', found.passwordSalt, found.passwordHash)) {
            pwRequiredInfo = { code: found.code, name: found.name, error: msg.roomPassword ? '房間密碼錯誤' : '' };
          } else {
            targetRoom = found;
          }
        }
        if (!targetRoom) {
          targetRoom = createGameRoom({ name: pending.name + ' 的小島', maxPlayers: 4, isPublic: true });
        }
        attachPlayerToRoom(pending, targetRoom, { isRoomSwitch: false, notice: joinNotice });
        if (pending.accountKey) withRoom(targetRoom, () => { premiumShop.onLogin(pending).catch(() => {}); });
        if (pwRequiredInfo) send(ws, { type: 'room_password_required', ...pwRequiredInfo });
      })();
      return;
    }
    if (!me || me.joining) return;

    // ---------- 🚪 多房間大廳指令（在房間上下文之外處理切換） ----------
    if (msg.type === 'create_room') {
      const name = sanitizeRoomName(msg.name, me.name + ' 的房間');
      const maxPlayers = Math.max(1, Math.min(ROOM_MAX_PLAYERS_LIMIT, Math.round(Number(msg.maxPlayers) || 4)));
      const isPublic = msg.isPublic !== false;
      const password = typeof msg.password === 'string' ? msg.password.trim().slice(0, 32) : '';
      const newRoom = createGameRoom({ name, maxPlayers, isPublic, password });
      attachPlayerToRoom(me, newRoom, { isRoomSwitch: true, notice: '已建立房間 ' + newRoom.code });
      send(ws, { type: 'rooms_list', rooms: listPublicRooms() });
      return;
    }
    if (msg.type === 'join_room') {
      const code = String(msg.code || '').trim().toUpperCase().slice(0, 8);
      const target = rooms.get(code);
      if (!target) { send(ws, { type: 'room_error', error: '找不到房號「' + code + '」' }); return; }
      if (me.room && me.room.code === target.code) { send(ws, { type: 'room_info', room: roomDetailForMember(target), hostId: target.hostId }); return; }
      if (target.state.players.size >= target.maxPlayers) { send(ws, { type: 'room_error', error: '該房間人數已滿（' + target.state.players.size + '/' + target.maxPlayers + '）' }); return; }
      if (target.hasPassword && !verifyRoomPassword(msg.password || '', target.passwordSalt, target.passwordHash)) {
        send(ws, { type: 'room_password_required', code: target.code, name: target.name, error: msg.password ? '房間密碼錯誤，請重試' : '此房間需要密碼' });
        return;
      }
      attachPlayerToRoom(me, target, { isRoomSwitch: true, notice: '已加入房間 ' + target.name + '（' + target.code + '）' });
      return;
    }
    if (msg.type === 'quick_match') {
      const candidates = [...rooms.values()].filter((r) =>
        r.isPublic && !r.hasPassword && r.state.game.phase === 'hub' &&
        r.state.players.size > 0 && r.state.players.size < r.maxPlayers &&
        (!me.room || r.code !== me.room.code)
      ).sort((a, b) => b.state.players.size - a.state.players.size || a.createdAt - b.createdAt);
      if (candidates.length) {
        const picked = candidates[0];
        attachPlayerToRoom(me, picked, { isRoomSwitch: true, notice: '⚡ 快速配對成功！已加入 ' + picked.name });
      } else if (me.room && me.room.isPublic && !me.room.hasPassword && me.room.state.game.phase === 'hub') {
        send(ws, { type: 'room_joined', room: roomDetailForMember(me.room), notice: '目前沒有其他可加入的公開房，你已在公開房間等待隊友加入！' });
      } else {
        const newRoom = createGameRoom({ name: me.name + ' 的公開房', maxPlayers: 4, isPublic: true });
        attachPlayerToRoom(me, newRoom, { isRoomSwitch: true, notice: '⚡ 已建立公開房間 ' + newRoom.code + '，等待其他玩家加入！' });
      }
      return;
    }
    if (msg.type === 'leave_room') {
      if (me.room && me.room.state.players.size <= 1 && me.room.state.game.phase === 'hub') {
        send(ws, { type: 'room_info', room: roomDetailForMember(me.room), hostId: me.room.hostId });
        return;
      }
      const soloRoom = createGameRoom({ name: me.name + ' 的小島', maxPlayers: 4, isPublic: true });
      attachPlayerToRoom(me, soloRoom, { isRoomSwitch: true, notice: '已離開原房間，回到新的主城房間 ' + soloRoom.code });
      return;
    }
    if (msg.type === 'room_kick') {
      const r = me.room;
      if (!r || r.hostId !== me.id) { send(ws, { type: 'room_error', error: '只有房主可以踢出玩家' }); return; }
      const targetId = Number(msg.targetId);
      if (targetId === me.id) return;
      const target = r.state.players.get(targetId);
      if (!target) { send(ws, { type: 'room_error', error: '房間內找不到該玩家' }); return; }
      auditLog('room_kick', { roomCode: r.code, hostId: me.id, hostName: me.name, targetId: target.id, targetName: target.name });
      withRoom(r, () => {
        broadcast({ type: 'chat', system: true, name: '系統', color: '#fbbf24', text: '🚪 ' + target.name + ' 已被房主移出房間', at: Date.now() });
      });
      const fallbackRoom = createGameRoom({ name: target.name + ' 的小島', maxPlayers: 4, isPublic: true });
      attachPlayerToRoom(target, fallbackRoom, { isRoomSwitch: true, notice: '你已被房主移出原房間' });
      send(target.ws, { type: 'room_kicked', reason: '你已被房主移出原房間' });
      broadcastRoomInfo(r);
      return;
    }
    if (msg.type === 'room_transfer_host') {
      const r = me.room;
      if (!r || r.hostId !== me.id) { send(ws, { type: 'room_error', error: '只有房主可以移交房主權限' }); return; }
      const targetId = Number(msg.targetId);
      if (targetId === me.id) return;
      const target = r.state.players.get(targetId);
      if (!target) { send(ws, { type: 'room_error', error: '房間內找不到該玩家' }); return; }
      r.hostId = target.id;
      withRoom(r, () => {
        hostKey = hostKeyOf(target);
        broadcast({ type: 'chat', system: true, name: '系統', color: '#fbbf24', text: '👑 房主已移交給 ' + target.name, at: Date.now() });
      });
      broadcastRoomInfo(r);
      return;
    }
    if (msg.type === 'room_update') {
      const r = me.room;
      if (!r || r.hostId !== me.id) { send(ws, { type: 'room_error', error: '只有房主可以修改房間設定' }); return; }
      if (msg.name !== undefined) r.name = sanitizeRoomName(msg.name, r.name);
      if (msg.isPublic !== undefined) r.isPublic = !!msg.isPublic;
      if (msg.maxPlayers !== undefined) {
        const mp = Math.max(r.state.players.size, Math.min(ROOM_MAX_PLAYERS_LIMIT, Math.round(Number(msg.maxPlayers) || r.maxPlayers)));
        r.maxPlayers = mp;
      }
      if (msg.password !== undefined) {
        const pw = hashRoomPassword(msg.password);
        r.passwordSalt = pw.salt; r.passwordHash = pw.hash; r.hasPassword = !!pw.hash;
      }
      broadcastRoomInfo(r);
      return;
    }

    if (!me.room || !rooms.has(me.room.code)) return;

    // 所有遊戲內封包都在所屬房間的隔離上下文中執行
    withRoom(me.room, () => {
    if (me && typeof msg.type === 'string' && msg.type.startsWith('premium_shop_')) { premiumShopTrade.handle(me, msg).catch(() => {}); return; } // 💎 商店第 2 段：查詢與購買
    if (msg.type === 'chat') {
      const nowC = Date.now();
      if (nowC - (me._lastChat || 0) < 400) return;
      const text = String(msg.text || '').replace(/[\r\n\t]+/g, ' ').trim().slice(0, 120);
      if (!text) return;
      me._lastChat = nowC;
      broadcast({ type: 'chat', id: me.id, name: me.name, color: playerColorOf(me), text, at: nowC });
      return;
    }

    if (msg.type === 'move') {
      const nowM = Date.now();
      let nx = num(msg.x, me.x), ny = num(msg.y, me.y), nz = num(msg.z, me.z);
      // Layer 1: 伺服器權威世界邊界與瞬移／加速外掛檢查
      const ownMount = !!validEquippedMount(me.equippedMount, normalizeOwnedMounts(me.ownedMounts));
      const trialOk = game.stage === 'sky_islands' && game.phase === 'combat' && (me.trialFlightLeft ?? SKY_TRIAL_FLIGHT_SEC) > 0;
      const nextMounted = msg.mounted === true && (ownMount || trialOk);
      nx = Math.max(-WORLD_BOUND, Math.min(WORLD_BOUND, nx));
      nz = Math.max(-WORLD_BOUND, Math.min(WORLD_BOUND, nz));
      ny = nextMounted ? Math.max(FLOOR_Y - 4, Math.min(FLOOR_Y + 16, ny)) : Math.max(FLOOR_Y - 4, Math.min(FLOOR_Y + 8, ny));

      const dtSec = Math.max(0.016, Math.min(1.5, (nowM - (me._lastMoveAt || nowM)) / 1000));
      const dx = nx - me.x, dz = nz - me.z;
      const dist = Math.hypot(dx, dz);
      const maxSpeed = 16 * Math.max(1, Number(me.speedMult) || 1) * (nextMounted ? 2.4 : 1.15);
      const maxAllowed = maxSpeed * dtSec + 6.5;
      const inGrace = nowM < (me._moveGraceUntil || 0);
      if (!inGrace && dist > maxAllowed) {
        if (dist > 45) {
          nx = me.x; nz = me.z;
        } else {
          const ratio = maxAllowed / dist;
          nx = me.x + dx * ratio;
          nz = me.z + dz * ratio;
        }
        me._suspiciousMoveCount = (me._suspiciousMoveCount || 0) + 1;
        if (nowM - (me._lastMoveAuditAt || 0) > 2000) {
          me._lastMoveAuditAt = nowM;
          auditLog('move_clamp', { ip: ws._clientIp, account: me.accountKey || null, name: me.name, roomCode: me.room.code, dist: r2(dist), maxAllowed: r2(maxAllowed), count: me._suspiciousMoveCount });
        }
        send(ws, { type: 'position_correct', x: r2(nx), y: r2(ny), z: r2(nz) });
      }
      me.x = nx; me.y = ny; me.z = nz;
      me._lastMoveAt = nowM; me._lastMoveX = nx; me._lastMoveZ = nz;
      if (game.pillars.length) { const pc = resolvePillarCollision(me.x, me.z, 0.55, game.pillars, me.y); me.x = pc.x; me.z = pc.z; }
      me.yaw = num(msg.yaw, me.yaw);
      me.mounted = nextMounted;
      me.weapon = msg.weapon === 'hammer' ? 'hammer' : 'class';
      return;
    }
    if (msg.type === 'respawn') { me.hp = me.maxHp || 100; me._moveGraceUntil = Date.now() + 1500; return; }
    if (msg.type === 'unstuck') {
      const s = SPAWNS[(me.id - 1) % SPAWNS.length];
      me.x = s[0]; me.z = s[1]; me.y = FLOOR_Y; me.mounted = false; me._moveGraceUntil = Date.now() + 1500;
      broadcast({ type: 'player_unstuck', id: me.id, x: r2(me.x), y: r2(me.y), z: r2(me.z) });
      return;
    }
    // 訪客在大廳購買科技 / 造型：只存在本次連線（不寫入資料庫）
    if (msg.type === 'guest_meta') { guestMeta(me, msg); return; }
    if (msg.type === 'set_outfit') {
      const o = String(msg.outfit || '');
      me.outfit = ['commander', 'warden', 'engineer'].includes(o) ? o : 'commander';
      broadcast({ type: 'player_outfit', id: me.id, outfit: me.outfit });
      return;
    }
    if (msg.type === 'sync_loadout') {
      if ((game.crystalState === 'dormant' || game.crystalState === 'ready' || game.gameover || inHub())) {
        me.activeLoadout = normalizeLoadout(me.towerLoadout, me.clearedStages);
        send(me.ws, metaPayload(me));
      }
      return;
    }
    if (msg.type === 'restart') { const t = Date.now(); if (t - lastRestartAt >= 1000) { lastRestartAt = t; returnToHub('restart'); } return; }
  if (msg.type === 'select_stage') { game.activeMission = null; selectStage(me, msg); return; }
  if (msg.type === 'set_endless_difficulty') {
    if (game.phase !== 'hub') return send(me.ws, { type: 'stage_rejected', reason: '只能在主城安全島選擇無盡難度' });
    if (players.size > 1 && !isHostPlayer(me)) return send(me.ws, { type: 'stage_rejected', reason: '多人房僅限房主選擇無盡難度' });
    const dId = String(msg.difficulty || '');
    if (!ENDLESS_DIFFICULTIES[dId]) return send(me.ws, { type: 'stage_rejected', reason: '未知的無盡難度' });
    game.endlessDifficultyPick = dId;
    broadcast({ type: 'endless_difficulty_changed', by: me.id, byName: me.name, ...endlessInfo() });
    return;
  }
  if (msg.type === 'get_leaderboard') {
    const q = leaderboard.queryLeaderboard({ category: msg.category, mode: msg.mode, difficulty: msg.difficulty, stageKey: msg.stageKey, playerKey: lbPlayerKey(me) });
    send(me.ws, { type: 'leaderboard', reqId: msg.reqId, ...q });
    return;
  }
  if (msg.type === 'get_mission_board') { sendMissionBoard(me); return; }
  if (msg.type === 'select_mission') { selectMission(me, msg); return; }
  if (msg.type === 'launch_mission') { launchMission(me, msg); return; }
  if (msg.type === 'select_stage_preview') { selectStagePreview(me, msg); return; }
  if (msg.type === 'open_next_map') {
    if (game.phase !== 'harvest' && game.phase !== 'victory' && game.phase !== 'gameover' && game.phase !== 'hub') return;
    if (!isRoomMissionHost(me)) {
      send(me.ws, { type: 'stage_rejected', reason: '多人房由房主選擇下一張地圖' });
      return;
    }
    const prevStage = game.stage || game.lastPlayedStage || null;
    if (game.phase !== 'hub') returnToHub('next_map');
    if (prevStage) game.lastPlayedStage = prevStage;
    // 下一張地圖：由房主依推薦重新預選，避免上一局的選擇覆蓋推薦島嶼
    game.selectedStageId = null;
    game.selectedPreviewMissionId = null;
    broadcast({ type: 'open_map_select', lastPlayedStage: game.lastPlayedStage || null, selectedStageId: game.selectedStageId || null, selectedDifficulty: game.selectedDifficulty || 'normal', by: me.id, byName: me.name, hostId: activeRoom ? activeRoom.hostId : me.id });
    return;
  }
  if (msg.type === 'leave_to_hub') {
    if (me.room && me.room.state.players.size > 1) {
      const soloRoom = createGameRoom({ name: me.name + ' 的小島', maxPlayers: 4, isPublic: true });
      attachPlayerToRoom(me, soloRoom, { isRoomSwitch: true, notice: '已離開原隊伍，返回自己的主城安全島' });
      return;
    }
    if (game.phase !== 'hub') returnToHub('result');
    return;
  }
  if (msg.type === 'ping_marker') { handlePingMarker(me, msg); return; }
  if (msg.type === 'ruins_gate') { switchRuinsGate(me, msg); return; }
  if (msg.type === 'ore_mine') { mineGoldOre(me, msg); return; }
  if (msg.type === 'wave_draft_pick') { return; } // 20261229m 三選一已移除
  if (msg.type === 'airdrop_open') { openAirdropBox(me, msg); return; }
  if (DEBUG && msg.type === 'debug_set_floor_quota') { game.floorQuota = Math.max(0, Math.min(FLOOR_MAX_QUOTA, Math.round(Number(msg.amount) || 0))); broadcast({ type: 'path_updated', ...lightGameInfo() }); return; }
  if (DEBUG && msg.type === 'debug_map') { send(ws, { type: 'debug_map', stage: game.stage, phase: game.phase, crystalState: game.crystalState, wave: game.endlessWave, floorQuota: game.floorQuota, floorQuotaMax: FLOOR_MAX_QUOTA, freePathTiles: [...game.freePathTiles], freePathOrder: [...game.freePathOrder], overclockTiles: game.overclockTiles, randomHighlands: game.randomHighlands, curseTiles: game.curseTiles, goldOres: game.goldOres, powerTiles: game.powerTiles, healTiles: game.healTiles, terrainBuffs: game.terrainBuffs, airdrops: game.airdrops, activeWeather: game.activeWeather ? { id: game.activeWeather.id, name: RANDOM_WEATHER_DEFS[game.activeWeather.id]?.name, left: Math.max(0, Math.ceil((game.activeWeather.expiresAt - Date.now()) / 1000)) } : null, teamBuff: game.teamBuff && Date.now() < game.teamBuff.expiresAt ? { name: game.teamBuff.name, hasteBonus: game.teamBuff.hasteBonus, dmgBonus: game.teamBuff.dmgBonus, left: Math.ceil((game.teamBuff.expiresAt - Date.now()) / 1000) } : null, highlandTiles: [...game.highlandTiles], ruinsGate: game.ruinsGate, path: game.currentPath, previewPaths: computePreviewPaths(), islands: publicIslands(), monsterTiles: [...game.monsterTiles], playerTilesAll: [...game.playerTiles], pillars: game.pillars, stormRods: game.stormRods, stormActive: game.stormActive, lanterns: game.lanterns, walls: game.canyonWalls.size, golds: [...players.values()].map((q) => ({ id: q.id, gold: q.gold, diamonds: q.diamonds })), towers: towers.map((t) => ({ id: t.id, type: t.type, x: t.x, z: t.z, level: t.level, onHighland: !!t.onHighland, onPowerTile: onPowerTile(t), onOverclockTile: onOverclockTile(t), damage: towerStatsOf(t).damage, range: towerStatsOf(t).range, haste: mapHasteFactor(t), paidCost: t.paidCost })), mobs: mobs.map((m) => ({ id: m.id, kind: m.kind, x: r2(m.x), z: r2(m.z), hp: m.hp, isGoldenRunner: !!m.isGoldenRunner, inCurse: inCurseTile(m.x, m.z) })) }); return; }
  if (DEBUG && msg.type === 'debug_trigger_event') { triggerRandomEvent(msg.kind, msg.weather || null); return; }
  if (DEBUG && msg.type === 'debug_force_storm') { game.stormActive = !!msg.active; broadcast({ type: 'storm_event', active: game.stormActive, wave: game.endlessWave, ...mapInfo() }); return; }
    if (msg.type === 'cancel_launch') { cancelLaunch(me); return; }
    if (msg.type === 'return_hub' || msg.type === 'harvest_return') { requestReturnHub(me); return; }
    if (msg.type === 'harvest_reopen') { harvestReopen(me); return; }
    if (msg.type === 'stage_cards') { sendStageCards(me); return; }
    if (msg.type === 'inspect_player') { handleInspectPlayer(me, msg); return; }
    if (msg.type === 'pin_medals') {
      ensurePlayerProgression(me);
      const unlocked = playerUnlockedMedals(me);
      me.pinnedMedals = normalizePinnedMedals(msg.pinnedMedals, unlocked);
      scheduleSave(me, 200);
      send(me.ws, metaPayload(me));
      broadcast({ type: 'player_medals_updated', id: me.id, pinnedMedals: me.pinnedMedals });
      return;
    }
    if (DEBUG && msg.type === 'debug_progression') {
      ensurePlayerProgression(me);
      if (msg.addKills) me.careerStats.totalKills += Number(msg.addKills) || 0;
      if (msg.addBossKills) me.careerStats.bossKills += Number(msg.addBossKills) || 0;
      if (msg.addTowers) me.careerStats.towersBuilt += Number(msg.addTowers) || 0;
      if (msg.addGacha) me.careerStats.gachaOpens += Number(msg.addGacha) || 0;
      if (msg.addMutatorClear) me.careerStats.mutatorClears += Number(msg.addMutatorClear) || 0;
      if (msg.addMythic) me.careerStats.mythicFound += Number(msg.addMythic) || 0;
      if (msg.bestWave) me.bestWave = Math.max(me.bestWave || 0, Number(msg.bestWave) || 0);
      if (msg.towerExp && msg.towerKey) grantMasteryExp(me, 'tower', msg.towerKey, Number(msg.towerExp));
      const ev = checkAndAwardAchievements(me);
      if (Array.isArray(msg.pinMedals)) {
        me.pinnedMedals = normalizePinnedMedals(msg.pinMedals, playerUnlockedMedals(me));
        broadcast({ type: 'player_medals_updated', id: me.id, pinnedMedals: me.pinnedMedals });
      }
      scheduleSave(me, 100);
      send(me.ws, metaPayload(me));
      send(me.ws, { type: 'debug_progression_res', dmgMult: me.dmgMult, towerMasteryLv: msg.towerKey ? playerTowerMasteryLevel(me, msg.towerKey) : 1, ev, pinnedMedals: playerPinnedMedals(me), unlockedMedals: playerUnlockedMedals(me), diamonds: me.diamonds || 0, careerStats: me.careerStats, mastery: me.mastery, achievements: me.achievements });
      return;
    }
    if (msg.type === 'trade_request' || msg.type === 'trade_invite_reply' || msg.type === 'trade_update_offer' || msg.type === 'trade_confirm' || msg.type === 'trade_cancel' || msg.type === 'trade_req' || msg.type === 'trade_accept' || msg.type === 'trade_offer') { handleLegacyDirectTradeReject(me); return; }
          if (msg.type === 'market_browse') { handleMarketBrowse(me, msg); return; }
          if (msg.type === 'market_my_state') { handleMarketMyState(me); return; }
          if (msg.type === 'market_list_item') { handleMarketListItem(me, msg); return; }
          if (msg.type === 'market_cancel_listing') { handleMarketCancelListing(me, msg); return; }
          if (msg.type === 'market_buy_listing') { handleMarketBuyListing(me, msg); return; }
          if (msg.type === 'market_claim_earnings') { handleMarketClaimEarnings(me); return; }
          if (msg.type === 'magic_core_identify') { handleMagicCoreIdentify(me, msg); return; }
          if (msg.type === 'plant_core_equip') { handlePlantCoreEquip(me, msg); return; }
          if (msg.type === 'plant_core_upgrade' || msg.type === 'weapon_upgrade') { handleWeaponUpgrade(me, msg); return; }
          if (msg.type === 'weapon_enhance') { handleWeaponEnhance(me, msg); return; }
          if (msg.type === 'weapon_awaken') { handleWeaponAwaken(me, msg); return; }
          if (msg.type === 'weapon_transmog') { handleWeaponTransmog(me, msg); return; }
          if (msg.type === 'weapon_ascend') { handleWeaponAscend(me, msg); return; }
          if (msg.type === 'weapon_template_roll') { handleWeaponTemplateRoll(me, msg); return; }
          if (msg.type === 'weapon_template_lock') { handleWeaponTemplateLock(me, msg); return; }
          if (msg.type === 'weapon_dismantle') { handleWeaponDismantle(me, msg); return; }
          if (msg.type === 'weapon_favorite') { handleWeaponFavorite(me, msg); return; }
          if (msg.type === 'weapon_dismantle_market') { send(me.ws, { type: 'weapon_dismantle_market', ...market.getDismantleMarketPrices() }); return; }
          if (msg.type === 'weapon_right_skill') { useWeaponRightSkill(me, msg); return; }
          if (msg.type === 'weapon_ultimate') { useWeaponUltimate(me, msg); return; }
          if (DEBUG && msg.type === 'debug_weapon_state') {
            const cores = normalizePlantCores(me.plantCores);
            const eqId = normalizeEquippedPlantCoreId(me.equippedPlantCoreId, cores);
            const idx = cores.findIndex((c) => msg.weaponKey ? c.weaponKey === msg.weaponKey : c.id === eqId);
            if (idx >= 0) {
              const c = { ...cores[idx] };
              if (msg.ascendTier !== undefined) { c.ascendTier = Math.max(0, Math.min(WEAPON_MAX_ASCEND_TIER, Number(msg.ascendTier) || 0)); c.awakened = c.ascendTier >= WEAPON_MAX_ASCEND_TIER; }
              if (msg.ascendPity !== undefined) c.ascendPity = Math.max(0, Math.min(10, Number(msg.ascendPity) || 0));
              if (msg.nightmareCleared !== undefined) c.nightmareCleared = !!msg.nightmareCleared;
              if (msg.template !== undefined) c.template = normalizeWeaponTemplate(msg.template);
              cores[idx] = c;
              me.plantCores = cores;
              if (msg.equip) me.equippedPlantCoreId = c.id;
            }
            if (msg.matchWeaponExp !== undefined) {
              me.matchWeaponExp = Math.max(0, Number(msg.matchWeaponExp) || 0);
              me.matchWeaponLv = inMatchWeaponLevelFromExp(me.matchWeaponExp);
              broadcast({ type: 'match_weapon_lv', id: me.id, lv: me.matchWeaponLv, exp: me.matchWeaponExp, nextExp: inMatchWeaponNextExp(me.matchWeaponLv), leveledUp: true, equippedWeapon: publicWeaponOf(me) });
            }
            if (msg.clearCd) { me.weaponCdUntil = 0; me.weaponRightCdUntil = 0; me.weaponUltCdUntil = 0; me.matchWeaponDoubleReadyUntil = 0; me.matchWeaponDoubleUsed = false; }
            broadcast({ type: 'player_weapon_changed', id: me.id, equippedWeapon: publicWeaponOf(me) });
            send(me.ws, metaPayload(me));
            send(me.ws, { type: 'debug_weapon_state_ok', equippedWeapon: publicWeaponOf(me) });
            return;
          }
          if (msg.type === 'plant_core_reroll' || msg.type === 'plant_core_inherit' || msg.type === 'plant_core_socket' || msg.type === 'plant_core_set_ace' || msg.type === 'plant_core_star_up') {
            send(me.ws, { type: 'plant_core_error', reason: '植核已重做為玩家武器系統，此舊操作已停用' });
            return;
          }
          if (DEBUG && msg.type === 'debug_grant_weapons') {
            const cores = normalizePlantCores(me.plantCores);
            const rarity = PLANT_CORE_RARITIES[msg.rarity] ? msg.rarity : 'mythic';
            for (const wk of PLANT_WEAPON_KEYS) {
              if (wk === STARTER_WEAPON_KEY) continue;
              if (!cores.some((c) => c.weaponKey === wk)) cores.push(createWeaponCore(wk, rarity));
            }
            me.plantCores = cores;
            if (msg.equipKey) {
              const found = cores.find((c) => c.weaponKey === msg.equipKey);
              if (found) me.equippedPlantCoreId = found.id;
              me.weaponCdUntil = 0;
            }
            if (msg.materials && typeof msg.materials === 'object') {
              me.materials = normalizeMaterials(me.materials);
              for (const [k, v] of Object.entries(msg.materials)) if (k in me.materials) me.materials[k] += Math.round(Number(v) || 0);
            }
            if (msg.magicCores && typeof msg.magicCores === 'object') {
              me.magicCores = normalizeMagicCores(me.magicCores);
              for (const [k, v] of Object.entries(msg.magicCores)) if (k in me.magicCores) me.magicCores[k] += Math.round(Number(v) || 0);
            }
            broadcast({ type: 'player_weapon_changed', id: me.id, equippedWeapon: publicWeaponOf(me) });
            send(me.ws, metaPayload(me));
            return;
          }
          if (msg.type === 'boss_cosmetic_equip') { handleBossCosmeticEquip(me, msg); return; }
          if (msg.type === 'set_ace_tower') { handleSetAceTower(me, msg); return; }
    if (msg.type === 'tower_socket_core') { handleTowerSocketCore(me, msg); return; }
    if (msg.type === 'fuse_tower_gear') {
      const fu = fuseTowerGear(me, msg);
      if (!fu.ok) return send(me.ws, { type: 'meta_rejected', reason: fu.error });
      scheduleSave(me, 200);
      send(me.ws, metaPayload(me));
      send(me.ws, { type: 'gear_fused', result: fu.outcome });
      return;
    }
    if (DEBUG && msg.type === 'debug_set_cleared') { me.clearedStages = normalizeClearedStages(msg.cleared); scheduleSave(me, 200); sendStageCards(me); return; }
    if (DEBUG && msg.type === 'debug_wave_draft') { // 測試用：立刻對自己發出一次波末三選一（cap:1 時保證含防禦塔上限卡）
      const w = Math.max(1, Math.floor(Number(msg.wave) || game.endlessWave || 1));
      if (!game.waveDrafts) game.waveDrafts = new Map();
      let choices = rollWaveDraftChoices(w, false, { floorQuota: game.floorQuota });
      if (msg.cap) {
        const capDef = WAVE_DRAFT_CARD_MAP['cap_' + (['common', 'rare', 'legendary'].includes(msg.cap) ? msg.cap : 'common')];
        if (capDef && !choices.some((c) => c.cat === 'cap')) { choices = [materializeDraftCard(capDef, w, 0, 0, Math.random), ...choices.slice(0, 2)]; }
      }
      const expiresAt = Date.now() + WAVE_DRAFT_DURATION_SEC * 1000;
      game.waveDrafts.set(me.id, { wave: w, isBossWave: false, choices, expiresAt, picked: false });
      send(me.ws, { type: 'wave_draft', wave: w, isBossWave: false, durationSec: WAVE_DRAFT_DURATION_SEC, expiresAt, serverNow: Date.now(), choices });
      return;
    }
    if (DEBUG && msg.type === 'debug_merchant') {
      const act = msg.action || 'get';
      let result = null;
      if (act === 'gold') { me.gold = Math.max(0, Number(msg.gold) || 0); }
      else if (act === 'near') { me.x = merchant.x + 1.5; me.z = merchant.z; me.y = FLOOR_Y; me._moveGraceUntil = Date.now() + 1500; send(me.ws, { type: 'position_correct', x: me.x, y: me.y, z: me.z }); }
      else if (act === 'far') { me.x = merchant.x + 30; me.z = merchant.z + 30; me._moveGraceUntil = Date.now() + 1500; }
      else if (act === 'restock') merchantRestock(!!msg.rare);
      else if (act === 'wave') { game.activeSpawners = []; mobs = []; game.endlessWave = Number(msg.wave) || game.endlessWave || 1; endlessWaveCleared(); }
      else if (act === 'tower') {
        const gx = Number(msg.gx), gz = Number(msg.gz);
        if (msg.remove) { const i = towers.findIndex((t) => t.x === gx * TILE_SIZE && t.z === gz * TILE_SIZE && t._debugMerchant); if (i >= 0) towers.splice(i, 1); }
        else towers.push({ id: nextTowerId++, type: 'mg', x: gx * TILE_SIZE, y: FLOOR_Y, z: gz * TILE_SIZE, level: 1, ownerId: msg.mine ? me.id : -99, _debugMerchant: true, cd: 0 });
        setAllPaths(computeIslandPaths(game.playerTiles, blockingTowerTileSet()));
      }
      else if (act === 'stone') { const k2 = tkey(Number(msg.gx), Number(msg.gz)); if (msg.remove) game.mazeStones.delete(k2); else game.mazeStones.add(k2); }
      else if (act === 'cells') result = merchantWalkCells();
      else if (act === 'setstock') { const sh = merchantShopOf(me); sh.items = (msg.ids || []).map((id, i) => ({ slot: i, id, rare: !!(MERCHANT_GOODS_MAP[id] && MERCHANT_GOODS_MAP[id].rare), sold: false })); sh.stockId++; }
      else if (act === 'step') { for (let i = 0; i < (Number(msg.n) || 1); i++) merchantTick(Number(msg.dt) || 0.1); }
      const sh = merchant.shops.get(me.id) || null;
      send(me.ws, { type: 'debug_merchant', req: msg.req, result, merchant: { ...merchant, shops: undefined, openBy: [...merchant.openBy], active: merchantActive() }, shop: sh, shops: [...merchant.shops.entries()].map(([id, q]) => ({ id, stockId: q.stockId, ids: q.items.map((it) => it.id + (it.sold ? '*' : '')), rerolls: q.rerolls, rare: q.rare })),
        gold: me.gold, floorQuota: game.floorQuota, coreHp: game.coreHp, coreMaxHp: game.coreMaxHp, runBuffs: { ...runBuffsOf(me) }, freeTowerCharges: me.freeTowerCharges || 0, weaponBuffPct: weaponBuffMult(me) - 1,
        nextWaveIn: game.nextWaveIn, wave: game.endlessWave, phase: game.phase, towers: towers.map((t) => ({ id: t.id, type: t.type, level: t.level, ownerId: t.ownerId, paidCost: t.paidCost, x: t.x, z: t.z })) });
      return;
    }
    if (DEBUG && msg.type === 'debug_coins') {
      const act = msg.action || 'get';
      let result = null;
      if (act === 'clear') { const cs = coinSystem.state(); cs.drops = []; cs.picks = []; cs.dirty = true; }
      else if (act === 'teleport') {
        const p = msg.playerId ? players.get(Number(msg.playerId)) : me;
        if (p) { p.x = Number(msg.x); p.z = Number(msg.z); p.y = FLOOR_Y; p._moveGraceUntil = Date.now() + 1500; send(p.ws, { type: 'position_correct', x: p.x, y: p.y, z: p.z }); }
      } else if (act === 'kill') {
        const before = new Set(mobs.map((q) => q.id));
        if (msg.kind === 'boss') spawnBoss(Number(msg.wave) || 10);
        else spawnMob(MOB_TYPES[msg.kind] ? msg.kind : 'slime', Number(msg.wave) || 1, { noLineage: true, noElite: true });
        const mm = mobs.find((q) => !before.has(q.id));
        if (mm) {
          mm.wave = Number(msg.wave) || mm.wave || 1;
          mm.elite = !!msg.elite || undefined;
          if (msg.kind === 'golden_slime') mm.isGoldenRunner = true;
          if (msg.summoned) mm.summoned = true;
          mm.x = Number(msg.x); mm.z = Number(msg.z);
          if (mm.flying || msg.flying) { mm.flying = true; mm.y = FLOOR_Y + 4; }
          const by = msg.killer === 'tower' ? 'tower:999999' : me.id;
          killMob(mm, by);
          result = { mobId: mm.id, flying: !!mm.flying };
          if (msg.repeat) killMob(mm, by);
        }
      } else if (act === 'terrain') {
        const k = tkey(Number(msg.gx), Number(msg.gz));
        const set = msg.kind === 'wall' ? game.canyonWalls : msg.kind === 'pillar' ? game.pillarTiles : game.mazeStones;
        if (msg.remove) set.delete(k); else set.add(k);
        broadcast({ type: 'path_updated', ...gameInfo() });
      } else if (act === 'tech') {
        me.techTree = { ...(me.techTree || {}), e_bounty: Number(msg.level) || 0 };
      } else if (act === 'collect') {
        result = { amount: coinSystem.collect(Number(msg.id), me) };
        coinSystem.flush();
      } else if (act === 'age') {
        for (const c of coinSystem.state().drops) c.left = Number(msg.left) || 0;
        coinSystem.state().dirty = true;
      } else if (act === 'settle' || act === 'wave') {
        if (act === 'wave') {
          game.activeSpawners = []; mobs = [];
          game.endlessWave = Number(msg.wave) || game.endlessWave || 1;
          endlessWaveCleared();
        } else coinSystem.settle();
      } else if (act === 'fill') {
        const cs = coinSystem.state();
        for (let i = 0; i < 120; i++) {
          const x = -6 + (i % 10) * 0.02, z = -6;
          cs.drops.push({ id: -1 - i, x, y: FLOOR_Y, z, homeX: x, homeZ: z, fromY: FLOOR_Y, value: 1, tier: 2, age: 0, left: 25, target: null });
        }
        cs.dirty = true;
      } else if (act === 'hold') {
        // 阻止所有怪物清空時自動結束波次，供瀏覽器測試使用
        game.activeSpawners = [{ wave: game.endlessWave || 1, queue: ['slime'], timer: 9999, interval: 9999, islandId: 0 }];
      } else if (act === 'queue') {
        const out = [];
        for (let w = 1; w <= (Number(msg.waves) || 10); w++) out.push({ wave: w, queue: endlessQueue(w) });
        result = out;
      }
      const tr = msg.terrainCheck ? coinSystem.terrain() : null;
      send(me.ws, {
        type: 'debug_coins', req: msg.req, result, coins: coinSystem.snapshot(),
        valid: tr ? coinSystem.state().drops.map((c) => tr.valid(c.x, c.z)) : undefined,
        players: [...players.values()].map((p) => ({ id: p.id, x: p.x, y: p.y, z: p.z, gold: p.gold, hp: p.hp })),
        phase: game.phase, wave: game.endlessWave, nextWaveIn: game.nextWaveIn,
      });
      return;
    }

    if (DEBUG && msg.type === 'debug_skip_launch') { if (game.phase === 'launching') beginStageCombat(); return; }
    if (DEBUG && msg.type === 'debug_victory') { if (game.phase === 'combat') stageVictory(); return; }
    if (DEBUG && msg.type === 'debug_hub') { returnToHub('debug'); return; }
    if (msg.type === 'reset_crystal') { resetCrystal(me); return; }
    if (msg.type === 'place_tower') { placeTower(me, msg); return; }
    if (msg.type === 'upgrade_tower_tech_node') { handleUpgradeTowerTechNode(me, msg); return; }
    if (msg.type === 'reset_tower_tech_tree' || msg.type === 'reset_tower_tech') { handleResetTowerTechTree(me, msg); return; }
    if (msg.type === 'reset_player_tech') { handleResetPlayerTechWs(me); return; }
    if (msg.type === 'equip_weapon') { equipWeapon(me, msg); return; }
    if (msg.type === 'upgrade_tower') { upgradeTower(me, msg); return; }
    if (msg.type === 'upgrade_tower_multi') { upgradeTowerMulti(me, msg); return; }
    if (msg.type === 'choose_tower_branch') { chooseTowerBranch(me, msg); return; }
    if (msg.type === 'set_tower_branch_loadout') { setTowerBranchLoadout(me, msg); return; }
    if (msg.type === 'claim_tower_branch_milestone') { claimTowerBranchMilestone(me, msg); return; }
    if (DEBUG && msg.type === 'debug_unlock_branches') {
      ensurePlayerBranchData(me);
      const list = Array.isArray(msg.towers) ? msg.towers : LOADOUT_TOWERS;
      for (const tk of list) {
        if (!TOWER_DEFS[tk]) continue;
        me.towerBranchUnlocked[tk] = ['a', 'b', 'c', 'd'];
      }
      if (msg.stats && typeof msg.stats === 'object') {
        for (const [tk, obj] of Object.entries(msg.stats)) {
          if (!TOWER_DEFS[tk] || !obj || typeof obj !== 'object') continue;
          me.towerBranchStats[tk] = { ...(me.towerBranchStats[tk] || {}), ...obj };
        }
      }
      scheduleSave(me, 100);
      send(me.ws, metaPayload(me));
      send(me.ws, { type: 'debug_branches_unlocked', unlocked: me.towerBranchUnlocked });
      return;
    }
    if (DEBUG && msg.type === 'debug_tower_level') {
      const t = towerById.get(msg.towerId);
      if (t) {
        t.level = Math.max(1, Math.min(TOWER_MAX_LEVEL, Math.floor(Number(msg.level) || TOWER_BRANCH_LEVEL)));
        if (msg.branch && TOWER_BRANCH_IDS.includes(msg.branch)) {
          t.branch = msg.branch;
          if (t.type === 'mg' && t.branch === 'c') t.jet = { x: t.x, y: FLOOR_Y + 4.4, z: t.z, yaw: 0, atkCd: 0.25, targetId: null, orbitAngle: 0 };
          if (t.type === 'ice' && t.branch === 'd') t.winterCd = 1.0;
          if (t.type === 'summoner' && t.branch === 'd') { soldiers = soldiers.filter((s) => !(s.towerId === t.id && s.kind === 'summoner')); t.spawnCd = 0.2; }
        }
        recomputeAuras();
        if (t.type === 'barracks') syncBarracksSoldiers(t);
        broadcast({ type: 'tower_upgraded', tower: publicTower(t), by: me.id, name: me.name, towers: towers.map(publicTower) });
      }
      return;
    }
    if (msg.type === 'set_tower_target' || msg.type === 'set_tower_priority') { setTowerTarget(me, msg); return; }
    if (msg.type === 'set_rally') { setRally(me, msg); return; }
    if (msg.type === 'move_tower') { moveTower(me, msg); return; }
    if (msg.type === 'sell_item') { sellItem(me, msg); return; }
    if (msg.type === 'sell_all_unused') { sellAllUnused(me); return; }
    if (msg.type === 'toggle_speed') {
      const t = Date.now();
      if (t - lastSpeedToggleAt < 400) return;
      lastSpeedToggleAt = t;
      game.gameSpeed = game.gameSpeed === 2 ? 1 : 2;
      broadcast({ type: 'speed_changed', gameSpeed: game.gameSpeed, by: me.id, byName: me.name });
      return;
    }
    if (DEBUG && msg.type === 'debug_spawn_loot') {
      const lvl = [1, 2, 3, 4, 5].includes(msg.level) ? msg.level : 1;
      const item = msg.kind === 'tower_gear'
        ? makeTowerGear(msg.templateId, msg.rarity || 'rare', msg.gearLevel || 0)
        : makeLootItem(msg.kind === 'weapon' ? 'weapon' : 'hammer', lvl, WEAPON_DEFS[msg.weaponType] ? msg.weaponType : 'rifle');
      spawnLoot(item, num(msg.x), num(msg.z));
      return;
    }
    if (DEBUG && msg.type === 'debug_red_diamonds') { premiumShop.debugSetRed(me, msg.amount).then(() => { send(me.ws, metaPayload(me)); send(me.ws, { type: 'red_diamonds_update', redDiamonds: me.redDiamonds }); }).catch(() => {}); return; }
    if (DEBUG && msg.type === 'debug_diamonds') { me.diamonds = Math.max(0, Math.round(Number(msg.amount) || 0)); scheduleSave(me); send(me.ws, metaPayload(me)); return; }
    if (DEBUG && msg.type === 'debug_give') {
      if (msg.kind === 'tower_gear') {
        const g = makeTowerGear(msg.templateId, msg.rarity || 'rare', msg.gearLevel || 0);
        me.towerGearBag = normalizeTowerGearBag(me.towerGearBag);
        me.towerGearBag.push(g);
        scheduleSave(me, 200);
        send(me.ws, metaPayload(me));
        return;
      }
      const lvl = [1, 2, 3, 4, 5].includes(msg.level) ? msg.level : 1;
      me.inventory.push(makeLootItem(msg.kind === 'weapon' ? 'weapon' : 'hammer', lvl, WEAPON_DEFS[msg.weaponType] ? msg.weaponType : 'rifle'));
      send(me.ws, invPayload(me));
      return;
    }
    if (DEBUG && msg.type === 'debug_spawn_boss') { if (!game.poly) setPath(pathWith(game.playerTiles, blockingTowerTileSet())); spawnBoss(Number(msg.wave) || 10, msg.kind); return; }
    if (DEBUG && msg.type === 'debug_gold') { me.gold = Math.max(0, Math.round(Number(msg.amount) || 0)); send(me.ws, invPayload(me)); return; }
    if (DEBUG && msg.type === 'debug_gameover') {
      game.coreHp = 0; game.gameover = true; mobs = []; clearPendingProjectiles(); game.activeSpawners = [];
      stageGameOver();
      broadcast({ type: 'game_over', ...gameInfo() });
      for (const q of players.values()) savePlayer(q);
      settleHarvestForAll('game_over'); // 🎁 20261228u 先讓客戶端切到結算階段，再推送獎勵明細
      return;
    }
    if (DEBUG && msg.type === 'debug_boss_hp') { for (const b of mobs) if (b.boss && (!msg.kind || b.kind === msg.kind)) { b.hp = Math.max(1, Math.round(b.maxHp * Number(msg.ratio))); if (msg.clearShield) { b.shield = 0; } } return; }
    if (DEBUG && msg.type === 'debug_clear_trash') { game.activeSpawners = []; for (const mm of mobs.filter((x) => !x.boss)) mobs.splice(mobs.indexOf(mm), 1); return; }
    if (DEBUG && msg.type === 'debug_boss_progress') { for (const b of mobs) if (b.boss) { b.progress = Number(msg.progress) || 0; placeMob(b); } return; }
    if (DEBUG && msg.type === 'debug_kill_boss') { for (const b of mobs.filter((mm) => mm.boss && (!msg.kind || mm.kind === msg.kind))) { b.shield = 0; damageMob(me.id, b, b.hp + 10, false); } return; }
    if (DEBUG && msg.type === 'debug_kill_all') { game.activeSpawners = []; for (const m of [...mobs]) killMob(m, me.id); return; }
    if (DEBUG && msg.type === 'debug_set_wave') {
      const w = Math.max(1, Math.floor(Number(msg.wave) || 1));
      game.endlessWave = w;
      if (msg.clearMobs) { game.activeSpawners = []; mobs = []; clearPendingProjectiles(); }
      refreshCropStage('wave');
      broadcast({ type: 'path_updated', ...gameInfo() });
      return;
    }
    if (DEBUG && msg.type === 'debug_gear') {
      const bag = Array.isArray(msg.bag) ? msg.bag.map((g, i) => makeTowerGear(g.templateId, g.rarity || 'uncommon', g.level || 0, g.id || ('dbg' + i + '_' + Math.floor(Math.random() * 1e6).toString(36)))) : [];
      me.towerGearBag = normalizeTowerGearBag(bag);
      me.towerGearEquipped = normalizeTowerGearEquipped(msg.equipped || {}, me.towerGearBag);
      syncPlayerTowersGear(me);
      scheduleSave(me, 200);
      send(me.ws, metaPayload(me));
      return;
    }
    if (DEBUG && msg.type === 'debug_give_gold') { me.gold += Math.max(0, Math.round(Number(msg.amount) || 0)); send(me.ws, invPayload(me)); return; }
    if (DEBUG && msg.type === 'debug_towers') {
      send(me.ws, { type: 'debug_towers', auraVersion, towers: towers.map((t) => ({ id: t.id, type: t.type, level: t.level, x: t.x, z: t.z, ownerId: t.ownerId, stats: towerStatsOf(t), aura: auraBuffs.get(t.id) || null })) });
      return;
    }
    if (DEBUG && msg.type === 'debug_spawners') {
      if (Array.isArray(msg.kinds)) { forcedSpawnerKinds = msg.force === false ? null : msg.kinds.map((k) => SPAWNER_TYPE_IDS.includes(k) ? k : 'void'); if (msg.applyNow !== false) { for (let i = 0; i < 4; i++) game.spawnerKinds[i] = forcedSpawnerKinds[i] || forcedSpawnerKinds[0]; } }
      else if (msg.force === false) forcedSpawnerKinds = null;
      if (msg.reroll) rollSpawnerKinds(stageDef());
      broadcast({ type: 'spawners_changed', ...spawnerKindsInfo(), ...gameInfo() });
      send(me.ws, { type: 'debug_spawners', ...spawnerKindsInfo(), forced: forcedSpawnerKinds });
      return;
    }
    if (DEBUG && msg.type === 'debug_newmob') {
      const mm = mobs.find((q) => q.id === msg.id);
      if (mm) { if (Number.isFinite(msg.hp)) mm.hp = Math.max(0, Math.min(mm.maxHp, msg.hp)); if (msg.shield !== undefined) mm.shield = msg.shield; if (msg.progress !== undefined) { mm.progress = msg.progress; placeMob(mm); } if (Number.isFinite(msg.slow)) mm.slowLeft = msg.slow; }
      send(me.ws, { type: 'debug_newmob', curseTiles: game.curseTiles, mobs: mobs.map((q) => ({ id: q.id, kind: q.kind, islandId: q.islandId || 0, faction: q.faction || null, spawner: spawnerKindOf(q.islandId), hp: q.hp, maxHp: q.maxHp, shield: q.shield || 0, shieldMax: q.shieldMax || 0, progress: r2(q.progress), x: r2(q.x), z: r2(q.z), speed: q.speed, rageActive: !!q.rageActive, hasteLeft: r2(q.hasteLeft || 0), dashLeft: r2(q.dashLeft || 0), inCurse: inCurseTile(q.x, q.z), slowLeft: r2(q.slowLeft || 0), boss: !!q.boss, phase: q.bossPhase || 0 })) });
      return;
    }
    if (DEBUG && msg.type === 'debug_hurt_mob') { const mm = mobs.find((q) => q.id === msg.id); if (mm) damageMob(me.id, mm, Number(msg.dmg) || 1, false, 0, null, !!msg.trueDmg); send(me.ws, { type: 'debug_hurt_mob', ok: !!mm }); return; }
    if (DEBUG && msg.type === 'debug_spawn_mob') {
      const kind = MOB_TYPES[msg.kind] ? msg.kind : 'slime';
      const before = new Set(mobs.map((q) => q.id));
      if (msg.kind === 'boss' || isNewBossKind(msg.kind)) spawnBoss(Number(msg.wave) || 10, msg.kind === 'boss' ? undefined : msg.kind); else spawnMob(kind, Number(msg.wave) || 1, msg.lineage ? (typeof msg.islandId === 'number' ? { islandId: msg.islandId } : {}) : { noLineage: true });
      const nm = mobs.find((q) => !before.has(q.id));
      if (nm && Number.isFinite(msg.x) && Number.isFinite(msg.z)) { nm.x = msg.x; nm.z = msg.z; nm.debugX = msg.x; nm.debugZ = msg.z; if (msg.still) { nm.debugStill = true; nm.speed = 0; } }
      if (nm && msg.hp) { nm.hp = nm.maxHp = Number(msg.hp); }
      send(me.ws, { type: 'debug_spawned', mob: nm ? { id: nm.id, kind: nm.kind, hp: nm.hp, maxHp: nm.maxHp, x: nm.x, z: nm.z } : null });
      return;
    }
    if (DEBUG && msg.type === 'debug_player_stats') {
      // 隔離測試用：調整記憶體內的等級與科技，回傳實際玩家數值
      if (msg.playerExp !== undefined) me.playerExp = normalizePlayerExp(msg.playerExp);
      if (msg.techTree !== undefined || msg.playerExp !== undefined) applyTech(me, msg.techTree !== undefined ? msg.techTree : me.techTree);
      send(me.ws, { type: 'debug_player_stats', req: msg.req, hp: me.hp, maxHp: me.maxHp, dmgMult: me.dmgMult, speedMult: me.speedMult, startGold: me.startGold, luckMult: me.luckMult });
      return;
    }
    if (DEBUG && msg.type === 'debug_set_tower') { const t = towers.find((tw) => tw.id === msg.towerId); if (t) { if (msg.level) t.level = msg.level; if (msg.branch !== undefined) t.branch = msg.branch; broadcast({ type: 'towers_sync_overclock', towers: towers.map(publicTower) }); } return; }
    if (DEBUG && msg.type === 'debug_state') { send(ws, { type: 'debug_state', tickStats: { count: tickStats.count, avgMs: tickStats.count ? +(tickStats.sumMs / tickStats.count).toFixed(3) : 0, maxMs: +tickStats.maxMs.toFixed(3) }, unlockedIslands: game.unlockedIslands, awaitingIslandLink: game.awaitingIslandLink, allIslandsConnected: allIslandsConnected(), islands: publicIslands(), spawners: game.activeSpawners.map((sp) => ({ wave: sp.wave, left: sp.queue.length })), mobs: mobs.map((m) => ({ id: m.id, wave: m.wave, islandId: m.islandId || 0, kind: m.kind, hp: m.hp, maxHp: m.maxHp, slow: m.slowLeft || 0, freeze: m.freezeLeft || 0 })), towers: towers.map(publicTower), bosses: mobs.filter((m) => m.boss).map((m) => ({ id: m.id, islandId: m.islandId || 0, kind: m.kind, hp: m.hp, maxHp: m.maxHp, shield: m.shield, shieldMax: m.shieldMax, shieldUsed: m.shieldUsed, skillCd: m.skillCd, wave: m.wave, tier: m.tier, progress: m.progress })), drops: lootDrops.map(publicDrop), waveQuotas: [...waveDropQuota.entries()], gameSpeed: game.gameSpeed, endlessWave: game.endlessWave, inventories: [...players.values()].map((p) => ({ id: p.id, name: p.name, gold: p.gold, inv: p.inventory, gun: p.equippedGun, blade: p.equippedBlade, dmg: p.damageDealt, account: p.accountKey })) }); return; }
    if (msg.type === 'remove_tile') { removeTile(me, msg); return; }
    if (msg.type === 'remove_tower') { removeTower(me, msg); return; }
    if (msg.type === 'place_tile') { placeTile(me, msg); return; }
    if (msg.type === 'start_challenge') { startChallenge(me, msg); return; }
    if (msg.type === 'set_auto_next') { setAutoNextWave(me, msg); return; }
    if (msg.type === 'crop_interact') { cropInteract(me, msg); return; }
    if (msg.type === 'plant_seed') { plantSeed(me, msg); return; }
    if (DEBUG && msg.type === 'debug_crop') { send(ws, { type: 'debug_crop', phase: game.phase, wave: game.endlessWave, drops: lootDrops.map((d) => d.item && d.item.kind), bag: (me.towerGearBag || []).length, diamonds: me.diamonds || 0, ...cropInfo() }); return; }
    if (msg.type === 'next_wave') { callNextWave(me); return; }
    if (msg.type === 'merchant_open') { merchantOpen(me); return; }
    if (msg.type === 'merchant_close') { merchantClose(me); return; }
    if (msg.type === 'merchant_buy') { merchantBuy(me, msg); return; }
    if (msg.type === 'merchant_reroll') { merchantReroll(me, msg); return; }
    if (msg.type === 'continue_after_island') { continueAfterIsland(me); return; }

    if (msg.type === 'shoot' || msg.type === 'melee' || msg.type === 'weapon_attack') {
      if (me.hp <= 0) return;
      const nowAtk = Date.now();
      if (nowAtk - (me._lastAtkPktAt || 0) < 80) return;
      me._lastAtkPktAt = nowAtk;
      useWeaponAttack(me, msg);
      return;
    }
    if (msg.type === 'hammer_hit') {
      const nowHm = Date.now();
      if (nowHm - (me._lastHammerPktAt || 0) < 100) return;
      me._lastHammerPktAt = nowHm;
      hammerHit(me, msg);
      return;
    }
    if (msg.type === 'hub_swing') { handleHubSwing(me, msg); return; }
    }); // end withRoom(me.room)
    } catch (err) {
      console.error('[ws] message handler error:', msg && msg.type, err);
    }
  });
  ws.on('close', () => {
    const ipSetClose = ipConnections.get(ws._clientIp);
    if (ipSetClose) { ipSetClose.delete(ws); if (!ipSetClose.size) ipConnections.delete(ws._clientIp); }
    if (!me) return;
    if (me._replaced) return; // 已被同帳號新連線接管並清理
    if (me.accountKey) savePlayer(me);
    detachPlayerFromCurrentRoom(me, { disconnected: true, saveSnapshot: true });
  });
  ws.on('error', () => {});
});

// ---------- simulation (per-room isolated tick loop) ----------
let lastTick = Date.now();
function runRoomTick() {
  const tickT0 = performance.now();
  const now = Date.now();
  const dt = Math.min(0.2, (now - lastTick) / 1000);
  inTick = true;
  try {
  lastTick = now;
  const sdt = dt * (game.gameSpeed === 2 ? 2 : 1);
  premiumShop.tick(game, players, activeRoom); // 💎 有效戰鬥計時（伺服器實際時間）
  premiumBoost.tick(activeRoom, game, players, sdt); // 💎 全隊加成倒數（遊戲時間 sdt，2 倍速加倍）
  const wasCountingDown = game.nextWaveIn > 0; // 2 倍速：出怪、怪物移動、砲台、狀態效果、波次計時都加速

  if (game.crystalState === 'active') {
    for (const sp of game.activeSpawners) {
      if (!sp.queue.length) continue;
      sp.timer -= sdt;
      let guard = 0;
      while (sp.timer <= 0 && sp.queue.length && guard++ < 5) {
        { const kindQ = sp.queue.shift(); const raider = game.stage === 'storm' && game.stormActive && !MOB_TYPES[kindQ]?.flying && Math.random() < 0.35; spawnMob(raider ? 'wind_sprite' : kindQ, sp.wave, raider ? { speedMult: 1.45, raider: true } : null); }
        sp.timer += sp.interval;
      }
    }
    if (game.activeSpawners.some((sp) => !sp.queue.length)) game.activeSpawners = game.activeSpawners.filter((sp) => sp.queue.length);
  }

  if (!game.gameover) { soldierTick(sdt); summonerTick(sdt); minerTick(sdt); healTileTick(sdt, Date.now()); tickBranchEntities(sdt); tickWeaponEntities(sdt); tickWeaponShots(sdt); waveDraftTick(); }
  const alivePlayers = [...players.values()].filter((p) => p.hp > 0);
  const charmedBlockCount = new Map(); // 本 tick 每個魅惑路障已擋住的敵人數
  tickNewMobs(sdt);
  tickRacialMobs(sdt);
  for (const m of [...mobs]) {
    if (m._dead) continue;
    // 💜 被迷惑塔魅惑的敵人：地面怪嚴格沿關卡道路 waypoints 移動迎戰，不偏離路面或飄到海上
    if (m.charmedLeft > 0) {
      m.blockedByPlayer = 0; m.attackingPlayer = false;
      if (m.flying) {
        let opp = null, od = Infinity;
        for (const other of mobs) {
          if (other === m || other._dead || other.charmedLeft > 0) continue;
          const d = Math.hypot(other.x - m.x, other.z - m.z);
          if (d < od) { od = d; opp = other; }
        }
        if (opp) {
          const dx = opp.x - m.x, dz = opp.z - m.z, dist = Math.hypot(dx, dz) || 0.001;
          m.yaw = Math.atan2(dx, dz);
          const reach = opp.boss ? 2.3 : 1.35;
          if (dist > reach) {
            const step = Math.min(dist - reach * 0.8, m.speed * 1.15 * ccSlowMult(m) * sdt);
            m.x += (dx / dist) * step;
            m.z += (dz / dist) * step;
            if (game.pillars.length) { const fc = resolvePillarCollision(m.x, m.z, PILLAR_AIR_PAD, game.pillars, FLYING_MOB_Y); m.x = fc.x; m.z = fc.z; }
            m.y = FLYING_MOB_Y;
          } else if (dist <= reach) {
            m.charmAtkCd = (m.charmAtkCd || 0) - sdt;
            if (m.charmAtkCd <= 0) {
              m.charmAtkCd = m.charmRage ? 0.75 / 1.35 : 0.75;
              const cDmg = Math.max(1, Math.round((m.kind === 'golem' ? 18 : m.kind === 'goblin' ? 11 : 8) * CHARM_HIT_MULT * (m.charmedDmgMult || 1)));
              damageMob(m.charmedBy || 'tower', opp, cDmg, false, 0, 'charm');
              if (m.charmDrain && m.hp > 0 && !m._dead) m.hp = Math.min(m.maxHp || m.hp, m.hp + Math.max(1, Math.round((m.maxHp || 1) * 0.02)));
              emitGearFx({ kind: 'charm_hit', from: { x: r2(m.x), y: r2(m.y + 0.9), z: r2(m.z) }, to: { x: r2(opp.x), y: r2(opp.y + 0.9), z: r2(opp.z) } });
            }
          }
        }
        continue;
      }
      const mIsland = m.islandId || 0;
      const mPoly = game.islandPolys[mIsland] || (game.fallbackPolys && game.fallbackPolys[mIsland]) || game.poly;
      // 💜 20261228a 魅惑路障（基礎內建）：被魅惑的怪轉身沿路徑「往前」（朝出生點方向）迎向來襲的怪，
      // 撞上後停下當肉盾；後面的普通怪會被它擋住並停下來攻擊它（每個路障最多擋 3 隻，不擋 Boss）。
      let opp = null, bestRoad = Infinity;
      for (const other of mobs) {
        if (other === m || other._dead || other.charmedLeft > 0 || other.flying) continue;
        if ((other.islandId || 0) !== mIsland) continue;
        const rd = (m.progress || 0) - (other.progress || 0); // > 0：對方在出生點那一側（迎面而來）
        if (rd < -0.6) continue; // 已經越過路障、往核心去的怪不追
        const key = Math.abs(rd);
        if (key < bestRoad) { bestRoad = key; opp = other; }
      }
      const holding = mobs.some((o) => o !== m && !o._dead && o.blockedByCharmed === m.id);
      const faceDir = -1;
      if (holding) {
        // 已經擋住怪：原地站穩當牆
        if (mPoly) placeMob(m, faceDir);
        if (opp) m.yaw = Math.atan2(opp.x - m.x, opp.z - m.z);
        charmBarricadePoke(m, opp, sdt);
      } else if (opp) {
        const dx = opp.x - m.x, dz = opp.z - m.z, dist = Math.hypot(dx, dz) || 0.001;
        const reach = opp.boss ? 2.3 : 1.6;
        const deltaP = (opp.progress || 0) - (m.progress || 0);
        const inReach = dist <= reach || (Math.abs(deltaP) <= 0.3 && dist <= reach + 0.6);
        if (!inReach && mPoly) {
          const dir = deltaP >= 0 ? 1 : -1;
          const step = Math.min(Math.abs(deltaP), m.speed * 1.15 * ccSlowMult(m) * sdt);
          m.progress = Math.max(0, Math.min(mPoly.total, (m.progress || 0) + dir * step));
          placeMob(m, dir);
        } else if (mPoly) {
          placeMob(m, deltaP >= 0 ? 1 : -1);
        }
        m.yaw = Math.atan2(dx, dz);
        if (inReach) charmBarricadePoke(m, opp, sdt);
      } else if (mPoly) {
        // 前方沒有來襲的怪：繼續沿路徑往出生點方向前進迎敵
        if ((m.progress || 0) > 0) m.progress = Math.max(0, (m.progress || 0) - m.speed * 1.15 * ccSlowMult(m) * sdt);
        placeMob(m, -1);
      }
      continue;
    }

    // 偵測玩家是否擋住怪物（地面怪由地面玩家擋住；飛行怪只有騎乘飛行坐騎升空的玩家才能空中攔截！）
    const blockRadius = m.boss ? 2.6 : m.flying ? 2.0 : 1.55;
    let blocker = null, bd = Infinity;
    for (const p of alivePlayers) {
      if (m.flying ? (!p.mounted || Math.abs(p.y - m.y) >= 3.2) : (p.mounted || Math.abs(p.y - m.y) >= 2.2)) continue;
      const d = Math.hypot(p.x - m.x, p.z - m.z);
      if (d < blockRadius && d < bd) { bd = d; blocker = p; }
    }
    if (blocker) {
      m.blockedByPlayer = blocker.id;
      m.attackingPlayer = true;
      m.yaw = Math.atan2(blocker.x - m.x, blocker.z - m.z);
    } else {
      m.blockedByPlayer = 0;
      m.attackingPlayer = false;
    }

    // 💜 迷惑塔專屬三件套（11.B）：被迷惑且帶有挑釁路障的敵人可擋住附近怪物，讓其他怪物停下來攻擊它
    m.blockedByCharmed = 0;
    // ⚖️ 魅惑路障平衡：Boss 不會被路障擋住；每個路障同時最多擋住 3 隻普通怪
    if (!m.flying && !m.boss && !(m.charmedLeft > 0)) {
      let cBlocker = null, cbd = Infinity;
      for (const cm of mobs) {
        if (cm === m || cm._dead || !(cm.charmedLeft > 0) || cm.flying) continue;
        const cd = Math.hypot(cm.x - m.x, cm.z - m.z);
        if (cd < 2.1 && cd < cbd) { cbd = cd; cBlocker = cm; }
      }
      if (cBlocker && (charmedBlockCount.get(cBlocker.id) || 0) >= CHARM_BARRICADE_MAX_BLOCK) cBlocker = null;
      if (cBlocker) {
        charmedBlockCount.set(cBlocker.id, (charmedBlockCount.get(cBlocker.id) || 0) + 1);
        m.blockedByCharmed = cBlocker.id;
        m.yaw = Math.atan2(cBlocker.x - m.x, cBlocker.z - m.z);
        m.charmedHitCd = (m.charmedHitCd || 0) - sdt;
        if (m.charmedHitCd <= 0) {
          m.charmedHitCd = m.boss ? 0.85 : 1.05;
          // ⚖️ 魅惑路障平衡：敵怪攻擊被魅惑路障時改為「基礎傷害」與「路障最大生命百分比」取高者，後期高血量路障也會被打死
          const baseAtk = m.boss ? 26 : m.kind === 'golem' ? 14 : m.kind === 'goblin' ? 9 : 6;
          const atkPct = m.boss ? 0.25 : isHeavyMob(m.kind) ? 0.12 : 0.10;
          const mAtk = Math.max(baseAtk, Math.round((cBlocker.maxHp || cBlocker.hp || 1) * atkPct));
          damageMob('mob:' + m.id, cBlocker, mAtk, false, 0, 'charm');
        }
      }
    }
    // 🧊 凍結／定身改為強緩速，疊加後仍保留最低移速（普通怪 22%、Boss 30%），不再被控場卡在原地
    const slow = mobMoveSlowMult(m);
    const rushMult = m.tailRush ? TAIL_RUSH_SPEED : 1;
    const frenzyMult = rushMult * (m.frenzyActive ? BOSS_AFFIXES.frenzy.frenzySpeed : 1) * ((activeWeatherDef() && activeWeatherDef().speedMult) || 1);
    if (m.isGoldenRunner) {
      m.escapeLeft = (m.escapeLeft || 18) - sdt;
      if (m.escapeLeft <= 0) {
        m._dead = true; m.incomingDmg = 0;
        const mi = mobs.indexOf(m); if (mi >= 0) mobs.splice(mi, 1);
        broadcast({ type: 'golden_runner_escaped', mobId: m.id, x: r2(m.x), y: r2(m.y + 0.6), z: r2(m.z) });
        continue;
      }
    }
    if ((m.fearLeft || 0) > 0 && !m.boss && !m.blockedByPlayer) {
      // 👻 迷惑塔 C 恐懼：沿路徑往回狂奔（1.35 倍速），結束後 6 秒免疫恐懼
      m.progress = Math.max(0, (m.progress || 0) - m.speed * 1.35 * sdt);
      if (m.flying) {
        const ap = m.airPoly || game.airPolys[m.islandId || 0];
        if (ap) { const pt = sampleAirPoly(ap, m.progress); m.x = pt.x; m.z = pt.z; m.y = FLYING_MOB_Y; }
        else {
          const ratio = Math.min(1, m.progress / Math.max(1, m.airDist));
          m.x = m.airStartX + (CORE_POS.x - m.airStartX) * ratio;
          m.z = m.airStartZ + (CORE_POS.z - m.airStartZ) * ratio;
          m.y = FLYING_MOB_Y;
        }
      } else placeMob(m, -1);
    } else if (!m.blockedBySoldier && !m.blockedByPlayer && !m.blockedByCharmed && slow > 0) {
      m.progress += m.speed * slow * frenzyMult * racialMobSpeedMult(m) * sdt;
      if (m.flying) {
        const ap = m.airPoly || game.airPolys[m.islandId || 0];
        const flyY = m.swoopCycle ? m.y : FLYING_MOB_Y;
        if (ap) {
          const pt = sampleAirPoly(ap, m.progress);
          m.x = pt.x; m.z = pt.z; m.y = flyY; m.yaw = pt.yaw;
        } else {
          const ratio = Math.min(1, m.progress / Math.max(1, m.airDist));
          m.x = m.airStartX + (CORE_POS.x - m.airStartX) * ratio;
          m.z = m.airStartZ + (CORE_POS.z - m.airStartZ) * ratio;
          m.y = flyY;
          m.yaw = Math.atan2(CORE_POS.x - m.airStartX, CORE_POS.z - m.airStartZ);
        }
      } else {
        placeMob(m);
      }
    }
    const mPoly = game.islandPolys[m.islandId || 0] || (game.fallbackPolys && game.fallbackPolys[m.islandId || 0]) || game.poly;
    const reachedCore = m.flying ? (m.progress >= Math.max(1, m.airDist) - 0.8) : (mPoly && m.progress >= mPoly.total - 0.6);
    if (reachedCore) {
      m._dead = true;
      const mi = mobs.indexOf(m); if (mi >= 0) mobs.splice(mi, 1);
      if (m.isGoldenRunner) {
        broadcast({ type: 'golden_runner_escaped', mobId: m.id, x: r2(m.x), y: r2(m.y + 0.6), z: r2(m.z) });
        continue;
      }
      if (m.kind === 'magma_bomber') broadcast({ type: 'spawner_fx', fx: 'explode', mobId: m.id, x: r2(m.x), y: r2(m.y + 0.6), z: r2(m.z) });
      game.coreHp = Math.max(0, game.coreHp - m.coreDmg);
      broadcast({ type: 'core_damaged', coreHp: game.coreHp, mobId: m.id, dmg: m.coreDmg });
      if (game.coreHp <= 0 && !game.gameover) {
        game.gameover = true;
        mobs = []; clearPendingProjectiles(); game.activeSpawners = [];
        stageGameOver();
        broadcast({ type: 'game_over', ...gameInfo() });
        for (const q of players.values()) savePlayer(q);
        settleHarvestForAll('game_over'); // 🎁 20261228u 先讓客戶端切到結算階段，再推送獎勵明細
      }
      continue;
    }
    if (blocker && now >= m.hitCd) {
      m.hitCd = now + 1000 / (game.gameSpeed === 2 ? 2 : 1);
      const dmg = m.boss ? 25 : m.kind === 'golem' ? 14 : m.kind === 'goblin' ? 8 : 6;
      const blkDmg = Math.max(1, Math.round(dmg * techShieldFactor(blocker)));
      blocker.hp = Math.max(0, blocker.hp - blkDmg);
      send(blocker.ws, { type: 'player_hit', hp: blocker.hp, by: m.id, dmg: blkDmg, dead: blocker.hp <= 0 });
      broadcast({ type: 'mob_attack_player', mobId: m.id, playerId: blocker.id, x: r2(m.x), y: r2(m.y), z: r2(m.z), yaw: r2(m.yaw), dmg, boss: !!m.boss });
    }
  }

  if (!game.gameover) { bossTick(sdt); towerTick(sdt, now); statusTick(sdt); tickRandomEvents(sdt, now); }
  tailRushTick(sdt);
  pickupTick(dt);
  coinSystem.tick(dt);
  merchantTick(dt);
  phaseTick(dt);

  seedAutoStartTick();
  if (game.crystalState === 'active' && isEndless() && game.nextWaveIn > 0 && !game.gameover) {
    if (!nextWavePaused()) game.nextWaveIn -= sdt;
    else if (game.autoNextWave !== false && !waveDraftPending() && game.nextWaveIn > 1) game.nextWaveIn = 1;
  }
  if (game.crystalState === 'active' && isEndless() && game.nextWaveIn <= 0 && wasCountingDown && !game.gameover) {
    startEndlessWave(game.endlessWave + 1);
    broadcast({ type: 'wave_started', wave: game.endlessWave, ...gameInfo() });
  }
  const blockingMobsCount = mobs.filter((m) => !m.isGoldenRunner).length;
  if (game.crystalState === 'active' && isEndless() && !game.awaitingIslandLink && !(game.nextWaveIn > 0) && !wasCountingDown && queuedCount() === 0 && blockingMobsCount === 0 && game.coreHp > 0 && !game.gameover) {
    endlessWaveCleared();
  }

  if (game.crystalState === 'active' && !isEndless() && queuedCount() === 0 && mobs.length === 0 && game.coreHp > 0) {
    coinSystem.settle();
    game.crystalState = 'shattered';
    const diff = DIFFICULTIES[game.difficulty] || DIFFICULTIES.easy;
    for (const p of players.values()) p.gold += diff.reward;
    const bonus = [];
    // 舊版武器已全面停掉，不再於水晶擊破時掉落武器
    broadcast({ type: 'crystal_shattered', difficulty: diff.id, label: diff.label, reward: diff.reward, bonusDrops: bonus, ...gameInfo() });
  }

  flushTickFx();
  for (const p of players.values()) {
    const sig = JSON.stringify(p.towerStats || {});
    if (sig !== p._tsSig) { p._tsSig = sig; send(p.ws, { type: 'tower_stats', stats: p.towerStats || {} }); }
  }
  broadcast({ type: 'state', players: [...players.values()].map(publicPlayer), mobs: mobs.map(publicMob), ...lightGameInfo(), merchant: merchantPublic() || undefined, coins: coinSystem.sync(), lootMotion: lootDrops.length ? lootDrops.map((d) => [d.id, r2(d.x), r2(d.y), r2(d.z), d.targetPlayerId ?? 0]) : undefined, t: now });
  } finally {
    inTick = false;
    const tMs = performance.now() - tickT0;
    tickStats.count++; tickStats.sumMs += tMs; if (tMs > tickStats.maxMs) tickStats.maxMs = tMs;
  }
}
setInterval(() => {
  for (const room of [...rooms.values()]) {
    if (!room.state.players.size) { cleanupEmptyRoom(room); continue; }
    withRoom(room, runRoomTick);
  }
}, TICK_MS);

// 每 15 秒 WebSocket 協議層 ping，讓通道/代理不會因閒置切斷連線；連續沒回應才斷線
setInterval(() => {
  for (const c of wss.clients) {
    if (c.isAlive === false) { try { c.terminate(); } catch {} continue; }
    c.isAlive = false;
    try { c.ping(); } catch {}
  }
}, 15000);
await db.initDb();
try {
  const migReports = await db.migrateAllLegacyPlantCores((rep) => {
    auditLog('legacy_plant_cores_migrated', rep);
  });
  if (migReports.length) console.log('[migration] converted legacy plant cores for', migReports.length, 'accounts');
} catch (e) { console.error('[migration] legacy plant core migration error:', e && e.message); }
try {
  const premMigrated = await db.migrateAllPremiumShop();
  if (premMigrated) console.log('[migration] premium_shop created for', premMigrated, 'accounts');
} catch (e) { console.error('[migration] premium_shop migration error:', e && e.message); }
market.initMarket();
server.listen(PORT, () => console.log('voxel-coop crystal TD server listening on http://localhost:' + PORT));
let _shuttingDown = false;
async function gracefulShutdown(sig) {
  if (_shuttingDown) return;
  _shuttingDown = true;
  try { await premiumBoost.shutdownAll(); } catch (e) { console.error('[shutdown] boost refund error:', e && e.message); }
  try { server.close(); } catch {}
  process.exit(0);
}
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));

// ==================== 🎲 每局開局怪物水晶安全距離外隨機生成 ＋ 最短路徑預覽 ====================
const OPEN_CRYSTAL_SLOTS = [
  [14, 0], [0, -14], [-14, 0], [0, 14],
  [10, -10], [-10, -10], [-10, 10], [10, 10],
  [13, -6], [13, 6], [6, -13], [-6, -13], [-13, 6], [-13, -6], [-6, 13], [6, 13],
];
const CARDINAL_CRYSTAL_SLOTS = OPEN_CRYSTAL_SLOTS.slice(0, 4);
const CRYSTAL_MIN_SEPARATION = 9; // 多座怪物水晶彼此最小距離（格）
let lastPrimaryCrystalKey = '';
const stageHasFixedLayout = (st) => !!(st && (st.ruinsMap || st.stormMap || st.graveyardMap || st.canyonMap || st.id === 'boss_rush' || st.id === 'sky_islands'));
function randomizeMonsterCrystals(st) {
  const slots = (stageHasFixedLayout(st) ? CARDINAL_CRYSTAL_SLOTS : OPEN_CRYSTAL_SLOTS)
    .filter(([gx, gz]) => Math.hypot(gx, gz) >= CRYSTAL_SAFE_DIST);
  let pool = slots.filter(([gx, gz]) => tkey(gx, gz) !== lastPrimaryCrystalKey);
  if (!pool.length) pool = slots;
  const first = pool[Math.floor(Math.random() * pool.length)];
  lastPrimaryCrystalKey = tkey(first[0], first[1]);
  const chosen = [first];
  // 其餘怪物島（無盡模式 30/60/90 波、地獄第 10 波）從四正方位剩下的位置安排，彼此保持間距
  const rest = shuffleArr(CARDINAL_CRYSTAL_SLOTS.filter(([gx, gz]) => !(gx === first[0] && gz === first[1])));
  for (const c of rest) {
    if (chosen.length >= MONSTER_ISLANDS.length) break;
    if (chosen.every(([gx, gz]) => Math.hypot(gx - c[0], gz - c[1]) >= CRYSTAL_MIN_SEPARATION)) chosen.push(c);
  }
  for (const c of rest) { if (chosen.length >= MONSTER_ISLANDS.length) break; if (!chosen.includes(c)) chosen.push(c); }
  setMonsterIslandPositions(chosen.map(([gx, gz], id) => ({ id, gx, gz })));
}
function rotTileN(gx, gz, turns) {
  let x = gx, z = gz;
  for (let i = 0; i < turns; i++) { const nx = -z; z = x; x = nx; } // 每次順時針 90°：(x,z)->(-z,x)
  return [x, z];
}
function rotateStageLayoutForCrystal(st) {
  if (!stageHasFixedLayout(st)) return;
  const c = MONSTER_ISLANDS[0].tile;
  const turns = c.gx === 14 ? 0 : c.gz === 14 ? 1 : c.gx === -14 ? 2 : c.gz === -14 ? 3 : 0;
  if (!turns) return;
  const rk = (k) => { const [gx, gz] = k.split(',').map(Number); const [x, z] = rotTileN(gx, gz, turns); return tkey(x, z); };
  const rset = (set) => new Set([...set].map(rk));
  const outside = [...game.playerTiles].filter((k) => { const [gx, gz] = k.split(',').map(Number); return !isStarterPlayerTile(gx, gz); });
  for (const k of outside) game.playerTiles.delete(k);
  for (const k of outside) game.playerTiles.add(rk(k));
  game.canyonWalls = rset(game.canyonWalls);
  game.highlandTiles = rset(game.highlandTiles);
  game.ruinsLeftGate = game.ruinsLeftGate.map(rk);
  game.ruinsRightGate = game.ruinsRightGate.map(rk);
  const rp = (o) => { const [gx, gz] = rotTileN(o.gx, o.gz, turns); return { ...o, gx, gz }; };
  game.stormRods = game.stormRods.map(rp);
  game.lanterns = game.lanterns.map(rp);
}

// 建議／最短進攻路線：已連橋時就是 BFS 最短路徑；尚未連橋時在「可鋪地板的格子」上做 BFS（避開柱子、岩壁、高地、其他怪物島），畫出最短建議連接路線
function findSuggestedPath(isl, blocked) {
  const b = BUILD_BOUNDS;
  const start = tkey(isl.tile.gx, isl.tile.gz), goal = tkey(CORE_TILE.gx, CORE_TILE.gz);
  const otherMonster = new Set();
  for (const o of MONSTER_ISLANDS) {
    if (o.id === isl.id) continue;
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) otherMonster.add(tkey(o.tile.gx + dx, o.tile.gz + dz));
  }
  const passable = (gx, gz, k) => {
    if (gx < b.gxMin || gx > b.gxMax || gz < b.gzMin || gz > b.gzMax) return false;
    if (game.canyonWalls.has(k) || game.pillarTiles.has(k) || otherMonster.has(k)) return false;
    if (blocked && blocked.has(k)) return false;
    if (game.highlandTiles.has(k) && !game.playerTiles.has(k)) return false;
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
// 開局自動免費鋪設 1 格寬最短路徑石板地板（不扣地板配額，可拆不退配額且保留防堵死保護）
function autoPaveFreeShortestPaths() {
  game.freePathTiles = new Set();
  game.freePathOrder = [];
  const blk = blockingTowerTileSet();
  for (const isl of activeIslands()) {
    const existing = findPathFrom(isl.tile, game.playerTiles, game.monsterTiles, blk);
    const route = existing && existing.length >= 2 ? existing : findSuggestedPath(isl, blk);
    if (!route || route.length < 2) continue;
    for (const pt of route) {
      const { gx, gz } = worldToTile(pt.x, pt.z);
      const k = tkey(gx, gz);
      if (game.monsterTiles.has(k) || isStarterPlayerTile(gx, gz) || game.canyonWalls.has(k) || game.pillarTiles.has(k) || game.highlandTiles.has(k)) continue;
      if (!game.playerTiles.has(k)) game.playerTiles.add(k);
      if (!game.freePathTiles.has(k)) {
        game.freePathTiles.add(k);
        game.freePathOrder.push(k);
      }
    }
  }
}

// 20261223af 後續解鎖的新怪物島：沿最短路線補鋪免費石板路（保留既有免費地板與順序，不清空重鋪）
function paveFreeShortestPathsForNewIslands() {
  const blk = blockingTowerTileSet();
  for (const isl of activeIslands()) {
    const existing = findPathFrom(isl.tile, game.playerTiles, game.monsterTiles, blk);
    if (existing && existing.length >= 2) continue; // 已連通就不重複鋪
    const route = findSuggestedPath(isl, blk);
    if (!route || route.length < 2) continue;
    for (const pt of route) {
      const { gx, gz } = worldToTile(pt.x, pt.z);
      const k = tkey(gx, gz);
      if (game.monsterTiles.has(k) || isStarterPlayerTile(gx, gz) || game.canyonWalls.has(k) || game.pillarTiles.has(k) || game.highlandTiles.has(k)) continue;
      if (!game.playerTiles.has(k)) game.playerTiles.add(k);
      if (!game.freePathTiles.has(k)) {
        game.freePathTiles.add(k);
        game.freePathOrder.push(k);
      }
    }
  }
}

function computePreviewPaths() {
  if (game.phase !== 'combat' || inHub()) return {};
  const out = {};
  const blocked = blockingTowerTileSet();
  for (const isl of activeIslands()) {
    const real = game.islandPaths[isl.id];
    const pth = real && real.length >= 2 ? real : findSuggestedPath(isl, blocked);
    if (pth) out[isl.id] = pth.map((p) => ({ x: p.x, z: p.z }));
  }
  return out;
}

// ==================== 🗺️ 新機制地圖 ＋ 🎲 每局隨機特殊地形格 ＋ 戰鬥突發隨機事件 ====================
let nextGoldOreId = 1;
let nextAirdropId = 1;

function resetMapMechanics() {
  game.ruinsGate = 'none'; game.ruinsGateCdUntil = 0; game.ruinsLeftGate = []; game.ruinsRightGate = [];
  game.stormRods = []; game.stormActive = false; game.lanterns = [];
  game.overclockTiles = []; game.randomHighlands = []; game.curseTiles = []; game.goldOres = []; game.powerTiles = []; game.healTiles = []; game.terrainBuffs = defaultTerrainBuffs(); game.terrainProviders = {};
  game.airdrops = []; game.activeWeather = null; game.teamBuff = null;
  game.randomEventCount = 0; game.goldOresBroken = 0; game.goldenRunnersKilled = 0;
  game.lastRandomEventType = null; game.randomEventCd = 0; game.waveEventTriggered = false;
}
const tileDist = (gx1, gz1, gx2, gz2) => Math.hypot(gx1 - gx2, gz1 - gz2);
function ruinsGateBlockedTiles() {
  if (game.stage !== 'ruins') return [];
  if (game.ruinsGate === 'left') return game.ruinsLeftGate;
  if (game.ruinsGate === 'right') return game.ruinsRightGate;
  return [];
}
function activeWeatherDef() {
  if (!game.activeWeather) return null;
  if (Date.now() >= game.activeWeather.expiresAt) return null;
  return RANDOM_WEATHER_DEFS[game.activeWeather.id] || null;
}
function publicWeather() {
  if (!game.activeWeather) return null;
  const now = Date.now();
  if (now >= game.activeWeather.expiresAt) return null;
  const def = RANDOM_WEATHER_DEFS[game.activeWeather.id];
  if (!def) return null;
  return {
    id: def.id, icon: def.icon, name: def.name, desc: def.desc,
    endsAt: game.activeWeather.expiresAt,
    leftSec: Math.max(0, Math.ceil((game.activeWeather.expiresAt - now) / 1000)),
    moveBonus: def.moveBonus || 0,
  };
}
function publicTeamBuff() {
  if (!game.teamBuff) return null;
  const now = Date.now();
  if (now >= game.teamBuff.expiresAt) return null;
  return {
    name: game.teamBuff.name,
    hasteBonus: game.teamBuff.hasteBonus || 0,
    dmgBonus: game.teamBuff.dmgBonus || 0,
    endsAt: game.teamBuff.expiresAt,
    leftSec: Math.max(0, Math.ceil((game.teamBuff.expiresAt - now) / 1000)),
  };
}
function mapInfo() {
  return {
    map: {
      ruinsGate: game.stage === 'ruins' ? game.ruinsGate : undefined,
      ruinsGateCd: game.stage === 'ruins' ? Math.max(0, Math.ceil((game.ruinsGateCdUntil - Date.now()) / 1000)) : undefined,
      ruinsGateCost: game.stage === 'ruins' ? RUINS_GATE_COST : undefined,
      stormRods: game.stormRods.length ? game.stormRods : undefined,
      stormActive: game.stormRods.length ? !!game.stormActive : undefined,
      lanterns: game.lanterns.length ? game.lanterns : undefined,
      overclockTiles: game.overclockTiles,
      randomHighlands: game.randomHighlands,
      curseTiles: game.curseTiles,
      powerTiles: game.powerTiles || [],
      healTiles: game.healTiles || [],
      terrainBuffs: game.terrainBuffs || defaultTerrainBuffs(),
      goldOres: game.goldOres.filter((o) => !o.broken).map((o) => ({ id: o.id, gx: o.gx, gz: o.gz, x: r2(o.x), z: r2(o.z), hp: o.hp, maxHp: o.maxHp })),
      airdrops: game.airdrops.map((a) => ({ id: a.id, gx: a.gx, gz: a.gz, x: r2(a.x), z: r2(a.z), endsAt: a.expiresAt })),
      activeWeather: publicWeather(),
      teamBuff: publicTeamBuff(),
    },
  };
}
function broadcastMap() { broadcast({ type: 'map_state', ...mapInfo(), ...lightGameInfo() }); }

// ---- 🗿 遺跡引流閘門 ----
function switchRuinsGate(p, msg) {
  const reject = (reason) => send(p.ws, { type: 'ruins_gate_rejected', reason });
  if (game.stage !== 'ruins' || game.phase !== 'combat') return reject('只有在雙路古代遺跡關卡中才能切換引流閘門');
  if (game.gameover) return reject('遊戲已結束');
  const now = Date.now();
  if (now < game.ruinsGateCdUntil) return reject('引流閘門冷卻中（' + Math.ceil((game.ruinsGateCdUntil - now) / 1000) + ' 秒）');
  if ((p.gold || 0) < RUINS_GATE_COST) return reject('金幣不足（切換引流閘門需要 ' + RUINS_GATE_COST + 'G）');
  const order = ['none', 'left', 'right'];
  let want = typeof msg.mode === 'string' && order.includes(msg.mode) ? msg.mode : order[(order.indexOf(game.ruinsGate) + 1) % 3];
  if (want === game.ruinsGate) return reject('引流閘門已經是這個狀態');
  const prev = game.ruinsGate;
  game.ruinsGate = want;
  const paths = computeIslandPaths(game.playerTiles, blockingTowerTileSet());
  if (!paths[0]) { game.ruinsGate = prev; return reject('這樣會完全封死怪物路線，無法切換'); }
  p.gold -= RUINS_GATE_COST;
  game.ruinsGateCdUntil = now + RUINS_GATE_COOLDOWN_MS;
  setAllPaths(paths);
  if (game.crystalState === 'active') remapMobsToPath();
  const label = want === 'left' ? '封鎖左路 → 怪物強制走右路' : want === 'right' ? '封鎖右路 → 怪物強制走左路' : '兩路全開';
  broadcast({ type: 'ruins_gate_changed', mode: want, label, by: p.id, byName: p.name, path: game.currentPath, paths: game.islandPaths, ...mapInfo() });
  for (const q of players.values()) send(q.ws, invPayload(q));
}

// ---- ⚡ 雷暴 ----
function updateStormForWave(w) {
  if (game.stage !== 'storm') return;
  const on = isStormWave(w);
  if (on === game.stormActive) return;
  game.stormActive = on;
  broadcast({ type: 'storm_event', active: on, wave: w, ...mapInfo() });
}
function nearAnyRod(t) {
  if (!game.stormActive || !game.stormRods.length) return false;
  const { gx, gz } = worldToTile(t.x, t.z);
  return game.stormRods.some((r) => tileDist(gx, gz, r.gx, r.gz) <= STORM_ROD_RADIUS + 1e-6);
}
function inLanternLight(x, z) {
  if (!game.lanterns.length) return false;
  const { gx, gz } = worldToTile(x, z);
  return game.lanterns.some((l) => tileDist(gx, gz, l.gx, l.gz) <= LANTERN_RADIUS + 1e-6);
}
function defaultTerrainBuffs() {
  return {
    overclockLv: 0, overclockHaste: 0,
    goldOreLv: 0, oreBoostMult: 1.0, oreGoldMult: 1.0, oreFloorBonus: FLOOR_ORE_BONUS,
    highlandLv: 0, highlandRangeBonus: HIGHLAND_RANGE_BONUS, highlandDmgBonus: 0,
    curseLv: 0, curseSlow: 0, curseVuln: 0,
    powerLv: 0, powerDmgBonus: 0,
    healLv: 0, healPctPerSec: 0,
  };
}
function computeTeamTerrainTech() {
  const levels = {};
  const providers = {};
  for (const id of TERRAIN_TECH_IDS) {
    let bestLv = 0;
    let bestProvider = null;
    for (const p of players.values()) {
      const lv = techLevel(p.techTree, id);
      if (lv > bestLv) {
        bestLv = lv;
        bestProvider = { id: p.id, name: p.name || '玩家', lv };
      }
    }
    levels[id] = bestLv;
    providers[id] = bestProvider;
  }
  const oc = terrainTechValues('terrain_overclock', levels.terrain_overclock);
  const ore = terrainTechValues('terrain_gold_ore', levels.terrain_gold_ore);
  const hl = terrainTechValues('terrain_highland', levels.terrain_highland);
  const cu = terrainTechValues('terrain_curse', levels.terrain_curse);
  const pw = terrainTechValues('terrain_power', levels.terrain_power);
  const he = terrainTechValues('terrain_heal', levels.terrain_heal);
  const buffs = {
    overclockLv: oc.level, overclockHaste: oc.haste,
    goldOreLv: ore.level, oreBoostMult: ore.oreBoostMult, oreGoldMult: ore.goldBonusMult, oreFloorBonus: ore.floorBonus || FLOOR_ORE_BONUS,
    highlandLv: hl.level, highlandRangeBonus: hl.rangeBonus, highlandDmgBonus: hl.dmgBonus,
    curseLv: cu.level, curseSlow: cu.slow, curseVuln: cu.vuln,
    powerLv: pw.level, powerDmgBonus: pw.dmgBonus,
    healLv: he.level, healPctPerSec: he.healPctPerSec,
  };
  const anyActive = TERRAIN_TECH_IDS.some((id) => levels[id] > 0);
  return { levels, providers, buffs, anyActive };
}
function buildTerrainStartAnnouncement(res) {
  if (!res || !res.teamTech || !res.teamTech.anyActive) return '';
  const parts = [];
  const ocN = (game.overclockTiles || []).length;
  const oreN = (game.goldOres || []).length;
  const hlN = (game.randomHighlands || []).length;
  const cuN = (game.curseTiles || []).length;
  const pwN = (game.powerTiles || []).length;
  const heN = (game.healTiles || []).length;
  if (ocN > 0) parts.push('⚡超頻格×' + ocN);
  if (oreN > 0) parts.push('💎金礦石×' + oreN);
  if (hlN > 0) parts.push('⛰️高地×' + hlN);
  if (cuN > 0) parts.push('🟣詛咒格×' + cuN);
  if (pwN > 0) parts.push('🔥聚能格×' + pwN);
  if (heN > 0) parts.push('💚治癒泉×' + heN);
  if (!parts.length) return '';
  const provMap = new Map();
  for (const id of TERRAIN_TECH_IDS) {
    const pr = res.teamTech.providers[id];
    if (pr && pr.lv > 0) provMap.set(pr.name, (provMap.get(pr.name) || 0) + pr.lv);
  }
  const names = [...provMap.entries()].sort((a, b) => b[1] - a[1]).map(([n]) => n);
  const byTxt = names.length > 1
    ? '由 ' + names.join('、') + ' 協力提供最高加成'
    : (names.length === 1 ? '由 ' + names[0] + ' 提供最高加成' : '全隊地形科技生效');
  return '🗺️ 地形科技啟動（' + byTxt + '）：本局生成 ' + parts.join('、');
}
function onOverclockTile(t) {
  if (!game.overclockTiles || !game.overclockTiles.length) return false;
  const { gx, gz } = worldToTile(t.x, t.z);
  return game.overclockTiles.includes(tkey(gx, gz));
}
function onPowerTile(t) {
  if (!game.powerTiles || !game.powerTiles.length) return false;
  const { gx, gz } = worldToTile(t.x, t.z);
  return game.powerTiles.includes(tkey(gx, gz));
}
function inCurseTile(x, z) {
  if (!game.curseTiles || !game.curseTiles.length) return false;
  for (const k of game.curseTiles) {
    const [gx, gz] = k.split(',').map(Number);
    const wx = gx * TILE_SIZE, wz = gz * TILE_SIZE;
    if (Math.hypot(x - wx, z - wz) <= TILE_SIZE * 0.78) return true;
  }
  return false;
}
function onHealTile(x, z) {
  if (!game.healTiles || !game.healTiles.length) return false;
  for (const k of game.healTiles) {
    const [gx, gz] = k.split(',').map(Number);
    const wx = gx * TILE_SIZE, wz = gz * TILE_SIZE;
    if (Math.hypot(x - wx, z - wz) <= TILE_SIZE * 0.72) return true;
  }
  return false;
}
function healTileTick(sdt, now) {
  if (game.phase !== 'combat' || game.gameover || !game.healTiles || !game.healTiles.length) return;
  const pct = (game.terrainBuffs && game.terrainBuffs.healPctPerSec) || 0;
  if (!(pct > 0)) return;
  for (const p of players.values()) {
    if (!p || p.hp <= 0) { if (p) p._healTileAcc = 0; continue; }
    const maxHp = p.maxHp || 100;
    if (p.hp >= maxHp) { p._healTileAcc = 0; continue; }
    if (!onHealTile(p.x, p.z)) { p._healTileAcc = 0; continue; }
    p._healTileAcc = (p._healTileAcc || 0) + maxHp * pct * sdt;
    if (p._healTileAcc >= 1 && now - (p._healTileLast || 0) >= 500) {
      const amt = Math.min(maxHp - p.hp, Math.round(p._healTileAcc * 10) / 10);
      p._healTileAcc = 0;
      p._healTileLast = now;
      if (amt > 0) techHeal(p, amt, 'heal_spring');
    }
  }
}

// ---- 🎲 每局隨機特殊地形格生成（進圖自動隨地形升起，不阻擋路徑） ----
function shuffleArr(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
function pathTileKeySet() {
  const s = new Set();
  const paths = Object.values(game.islandPaths || {});
  if (game.currentPath) paths.push(game.currentPath);
  // 開闊島尚未連橋時，也把「建議最短路線」視為路徑，避免隨機高地／超頻格壓在預告路線上
  for (const p of Object.values(computePreviewPaths() || {})) if (p) paths.push(p);
  for (const p of paths) {
    if (!Array.isArray(p)) continue;
    for (const pt of p) {
      const tile = (pt.gx !== undefined && pt.gz !== undefined) ? pt : worldToTile(pt.x, pt.z);
      s.add(tkey(tile.gx, tile.gz));
    }
  }
  return s;
}
function generateRandomTerrain() {
  const teamTech = computeTeamTerrainTech();
  game.terrainBuffs = teamTech.buffs;
  game.terrainProviders = teamTech.providers;
  game.overclockTiles = [];
  game.randomHighlands = [];
  game.curseTiles = [];
  game.goldOres = [];
  game.powerTiles = [];
  game.healTiles = [];

  const pathSet = pathTileKeySet();
  const used = new Set();
  const occ = towerTileSet();
  const isReserved = (gx, gz, k) => {
    if ((gx === 0 && gz === 0) || (Math.abs(gx) <= 1 && Math.abs(gz) <= 1)) return true;
    if (game.pillarTiles.has(k) || game.canyonWalls.has(k) || occ.has(k)) return true;
    if (game.stormRods.some((r) => r.gx === gx && r.gz === gz)) return true;
    if (game.lanterns.some((l) => l.gx === gx && l.gz === gz)) return true;
    if (game.ruinsLeftGate.includes(k) || game.ruinsRightGate.includes(k)) return true;
    if (MONSTER_ISLANDS.some((isl) => Math.max(Math.abs(gx - isl.tile.gx), Math.abs(gz - isl.tile.gz)) <= 2)) return true;
    return false;
  };

  // 1. 🔮 詛咒沼澤（1～2 格）：優先放在怪物主路徑中段；若為未連橋開闊島，則放在東側怪物進攻走廊
  const pathCands = [];
  const curseRoute = Array.isArray(game.currentPath) && game.currentPath.length > 4 ? game.currentPath : ((computePreviewPaths() || {})[0] || null);
  if (Array.isArray(curseRoute) && curseRoute.length > 4) {
    for (let i = 2; i < curseRoute.length - 2; i++) {
      const pt = curseRoute[i];
      const tile = (pt.gx !== undefined && pt.gz !== undefined) ? pt : worldToTile(pt.x, pt.z);
      const k = tkey(tile.gx, tile.gz);
      if (!game.playerTiles.has(k) || isReserved(tile.gx, tile.gz, k) || game.highlandTiles.has(k)) continue;
      if (!pathCands.includes(k)) pathCands.push(k);
    }
  }
  if (!pathCands.length) {
    for (const k of game.playerTiles) {
      if (game.highlandTiles.has(k)) continue;
      const [gx, gz] = k.split(',').map(Number);
      if (isReserved(gx, gz, k)) continue;
      const c0 = MONSTER_ISLANDS[0].tile;
      if (gx * c0.gx + gz * c0.gz >= 2 * Math.max(1, Math.hypot(c0.gx, c0.gz) * 0.3) && Math.abs(gx * c0.gz - gz * c0.gx) <= 2.2 * Math.hypot(c0.gx, c0.gz)) pathCands.push(k);
    }
  }
  if (!pathCands.length) {
    for (const k of game.playerTiles) {
      if (game.highlandTiles.has(k)) continue;
      const [gx, gz] = k.split(',').map(Number);
      if (isReserved(gx, gz, k)) continue;
      pathCands.push(k);
    }
  }
  shuffleArr(pathCands);
  const curseCount = Math.min(pathCands.length, TERRAIN_TECH_TABLE.terrain_curse.count[teamTech.levels.terrain_curse] || 0);
  for (const k of pathCands) {
    if (game.curseTiles.length >= curseCount) break;
    const [gx, gz] = k.split(',').map(Number);
    if (game.curseTiles.some((ck) => { const [cx, cz] = ck.split(',').map(Number); return tileDist(gx, gz, cx, cz) < 2.5; })) continue;
    game.curseTiles.push(k);
    used.add(k);
  }

  // 收集所有合法「非路徑」可建空地
  const buildable = [];
  for (const k of game.playerTiles) {
    if (used.has(k) || game.highlandTiles.has(k) || pathSet.has(k)) continue;
    const [gx, gz] = k.split(',').map(Number);
    if (isReserved(gx, gz, k)) continue;
    buildable.push(k);
  }
  shuffleArr(buildable);

  const pickSpaced = (pool, count, minDist = 2.0) => {
    const out = [];
    for (const k of pool) {
      if (out.length >= count) break;
      if (used.has(k)) continue;
      const [gx, gz] = k.split(',').map(Number);
      if (out.some((ok) => { const [ox, oz] = ok.split(',').map(Number); return tileDist(gx, gz, ox, oz) < minDist; })) continue;
      out.push(k);
      used.add(k);
    }
    return out;
  };

  // 2. ⚡ 金色超頻格（依科技等級生成 0 / 1 / 2 / 3 格）
  const ocCount = TERRAIN_TECH_TABLE.terrain_overclock.count[teamTech.levels.terrain_overclock] || 0;
  game.overclockTiles = ocCount > 0 ? pickSpaced(buildable, ocCount, 2.2) : [];

  // 3. ⛰️ 天然高地（依科技等級生成 0 / 1 / 2 / 3 格）：不堵死路徑且加入 game.highlandTiles
  const hlCount = TERRAIN_TECH_TABLE.terrain_highland.count[teamTech.levels.terrain_highland] || 0;
  const hadPath = !!game.currentPath;
  const hlPicked = hlCount > 0 ? pickSpaced(buildable, hlCount, 2.2) : [];
  for (const k of hlPicked) {
    game.highlandTiles.add(k);
    if (hadPath && !computeIslandPaths(game.playerTiles, blockingTowerTileSet())[0]) {
      game.highlandTiles.delete(k);
      continue;
    }
    game.randomHighlands.push(k);
  }

  // 4. 💎 可擊破金礦石（依科技等級生成 0 / 1 / 2 / 3 座）
  const oreCount = TERRAIN_TECH_TABLE.terrain_gold_ore.count[teamTech.levels.terrain_gold_ore] || 0;
  const orePicked = oreCount > 0 ? pickSpaced(buildable, oreCount, 2.4) : [];
  for (const k of orePicked) {
    const [gx, gz] = k.split(',').map(Number);
    game.goldOres.push({
      id: nextGoldOreId++,
      gx, gz,
      x: gx * TILE_SIZE,
      z: gz * TILE_SIZE,
      hp: GOLD_ORE_MAX_HP,
      maxHp: GOLD_ORE_MAX_HP,
      broken: false,
    });
  }

  // 5. 🔥 聚能增幅格（新增：依科技等級生成 0 / 1 / 2 / 3 格，塔傷害加成）
  const pwCount = TERRAIN_TECH_TABLE.terrain_power.count[teamTech.levels.terrain_power] || 0;
  game.powerTiles = pwCount > 0 ? pickSpaced(buildable, pwCount, 2.2) : [];

  // 6. 💚 翠綠治癒泉（新增：依科技等級生成 0 / 1 / 2 / 3 格，玩家站立回血）
  const heCount = TERRAIN_TECH_TABLE.terrain_heal.count[teamTech.levels.terrain_heal] || 0;
  game.healTiles = heCount > 0 ? pickSpaced(buildable, heCount, 2.2) : [];

  return { teamTech };
}

// ---- 💎 擊破金礦石 ----
function damageGoldOre(p, ore, dmg = 1) {
  if (!ore || ore.broken) return false;
  ore.hp = Math.max(0, ore.hp - dmg);
  if (ore.hp > 0) {
    broadcast({ type: 'gold_ore_hit', id: ore.id, hp: ore.hp, maxHp: ore.maxHp, x: r2(ore.x), z: r2(ore.z), by: p.id, ...mapInfo() });
    return true;
  }
  ore.broken = true;
  game.goldOresBroken = (game.goldOresBroken || 0) + 1;
  const w = Math.max(1, game.endlessWave || 1);
  const oreGoldMult = (game.terrainBuffs && game.terrainBuffs.oreGoldMult) || 1.0;
  const goldGain = Math.round((80 + w * 12) * oreGoldMult);
  const diaRoll = Math.random() < 0.45 ? 2 : 0;
  for (const q of players.values()) {
    q.gold = (q.gold || 0) + goldGain;
    if (diaRoll > 0) q.diamonds = (q.diamonds || 0) + diaRoll;
    send(q.ws, invPayload(q));
    if (diaRoll > 0) { send(q.ws, metaPayload(q)); scheduleSave(q, 200); }
  }
  const oreFloorAmt = (game.terrainBuffs && game.terrainBuffs.oreFloorBonus) || FLOOR_ORE_BONUS;
  const floorBonus = grantFloorQuota(oreFloorAmt);
  if (refreshAllMinerTargets()) broadcast({ type: 'towers_sync', towers: towers.map(publicTower) });
  broadcast({ type: 'gold_ore_broken', id: ore.id, x: r2(ore.x), z: r2(ore.z), gold: goldGain, diamonds: diaRoll, floorBonus, floorQuota: game.floorQuota, floorQuotaMax: FLOOR_MAX_QUOTA, by: p.id, byName: p.name, ...mapInfo() });
  return true;
}
function mineGoldOre(p, msg) {
  if (game.phase !== 'combat' || game.gameover || p.hp <= 0) return;
  const now = Date.now();
  if (now < (p._oreCdUntil || 0)) return;
  const target = msg && msg.id ? game.goldOres.find((o) => !o.broken && o.id === Number(msg.id))
    : game.goldOres.find((o) => !o.broken && Math.hypot(o.x - p.x, o.z - p.z) <= 5.0);
  if (!target) return;
  if (Math.hypot(target.x - p.x, target.z - p.z) > 5.2) return;
  p._oreCdUntil = now + 320;
  damageGoldOre(p, target, 1);
}
function hitOresAndAirdropsBySkill(p, radius, flatDir, halfAngle) {
  for (const ore of game.goldOres) {
    if (ore.broken) continue;
    const dx = ore.x - p.x, dz = ore.z - p.z;
    const dist = Math.hypot(dx, dz);
    if (dist > radius) continue;
    if (flatDir && dist >= 0.6) {
      const dot = (dx * flatDir.x + dz * flatDir.z) / dist;
      if (dot < Math.cos(halfAngle)) continue;
    }
    damageGoldOre(p, ore, 1);
  }
  for (const box of [...game.airdrops]) {
    const dx = box.x - p.x, dz = box.z - p.z;
    if (Math.hypot(dx, dz) <= radius) openAirdropBox(p, { id: box.id });
  }
}

// ---- 📦 空投補給箱開啟 ----
function openAirdropBox(p, msg) {
  if (game.phase !== 'combat' || game.gameover || p.hp <= 0) return;
  const idx = msg && msg.id ? game.airdrops.findIndex((a) => a.id === Number(msg.id))
    : game.airdrops.findIndex((a) => Math.hypot(a.x - p.x, a.z - p.z) <= 5.2);
  if (idx < 0) return;
  const box = game.airdrops[idx];
  if (Math.hypot(box.x - p.x, box.z - p.z) > 5.5) return;
  game.airdrops.splice(idx, 1);

  const now = Date.now();
  const w = Math.max(1, game.endlessWave || 1);
  const upgradable = towers.filter((t) => (t.level || 1) < TOWER_MAX_LEVEL && !((t.level || 1) === TOWER_BRANCH_LEVEL && !t.branch && TOWER_BRANCHES[t.type]?.a && TOWER_BRANCHES[t.type]?.b));
  const roll = Math.random();
  let rewardKind = 'team_buff';
  let rewardText = '';
  let upgradedTower = null;
  let goldGain = 0;

  if (upgradable.length && roll < 0.36) {
    rewardKind = 'free_upgrade';
    const t = upgradable[Math.floor(Math.random() * upgradable.length)];
    t.level = (t.level || 1) + 1;
    recomputeAuras();
    if (t.type === 'barracks') syncBarracksSoldiers(t);
    if (t.type === 'aura') syncAuraBarracks();
    upgradedTower = { id: t.id, name: TOWER_DEFS[t.type]?.name || t.type, level: t.level };
    rewardText = '免費升級「' + upgradedTower.name + '」至 Lv.' + t.level + '！';
    broadcast({ type: 'towers_sync_overclock', towers: towers.map(publicTower) });
  } else if (roll < 0.72) {
    rewardKind = 'team_buff';
    game.teamBuff = { name: '空投超頻強化', hasteBonus: 0.25, dmgBonus: 0.20, expiresAt: now + 20000 };
    rewardText = '全隊 20 秒超頻強化（塔攻速 +25%・傷害 +20%）！';
  } else {
    rewardKind = 'gold_supply';
    goldGain = 140 + w * 22;
    for (const q of players.values()) { q.gold = (q.gold || 0) + goldGain; send(q.ws, invPayload(q)); }
    rewardText = '空投金庫補給：全隊每人 +' + goldGain + 'G！';
  }

  const floorBonus = grantFloorQuota(FLOOR_AIRDROP_BONUS);
  if (floorBonus > 0) rewardText += ' · +' + floorBonus + ' 地板建材';
  broadcast({ type: 'airdrop_opened', id: box.id, x: r2(box.x), z: r2(box.z), by: p.id, byName: p.name, rewardKind, rewardText, upgradedTower, gold: goldGain, floorBonus, floorQuota: game.floorQuota, floorQuotaMax: FLOOR_MAX_QUOTA, ...mapInfo() });
}

// ---- 🌩️ 戰鬥中突發隨機事件排程與觸發 ----
function scheduleWaveRandomEvent(w) {
  game.waveEventTriggered = false;
  game.randomEventCd = w <= 1 ? 3.5 : (4 + Math.random() * 5);
}

function triggerRandomEvent(forceKind = null, forceWeather = null) {
  if (game.phase !== 'combat' || game.gameover) return null;
  let kind = forceKind && RANDOM_EVENT_DEFS[forceKind] ? forceKind : null;
  if (!kind) {
    const pool = RANDOM_EVENT_IDS.filter((k) => k !== game.lastRandomEventType);
    kind = pool[Math.floor(Math.random() * pool.length)] || RANDOM_EVENT_IDS[0];
  }
  game.lastRandomEventType = kind;
  game.randomEventCount = (game.randomEventCount || 0) + 1;
  const now = Date.now();
  const w = Math.max(1, game.endlessWave || 1);

  if (kind === 'golden_runner') {
    const t = MOB_TYPES.golden_slime;
    const isl = MONSTER_ISLANDS[0];
    const hp = Math.round(75 + w * 30);
    const m = {
      id: nextMobId++, kind: 'golden_slime', isGoldenRunner: true, islandId: 0, flying: false,
      progress: 0, lane: 0, x: isl.pos.x, y: FLOOR_Y, z: isl.pos.z, yaw: -Math.PI / 2,
      hp, maxHp: hp, shield: 0, shieldMax: 0, armor: 0, slowResist: 0.35, burnImmune: false,
      slowLeft: 0, freezeLeft: 0, wave: w, gold: 130 + w * 25, coreDmg: 0, speed: t.speed,
      hitCd: 0, escapeLeft: 18,
    };
    placeMob(m);
    mobs.push(m);
    broadcast({ type: 'mob_spawn', mob: publicMob(m) });
    broadcast({
      type: 'random_event', kind: 'golden_runner',
      icon: '💰', title: '突發事件：黃金史萊姆逃跑！',
      desc: '18 秒內擊殺閃亮黃金史萊姆，爆出大量金幣與 +3 鑽石！',
      durationSec: 18, mobId: m.id, ...mapInfo(),
    });
    return { kind, mobId: m.id };
  }

  if (kind === 'airdrop') {
    const occ = towerTileSet();
    const oreKeys = new Set(game.goldOres.filter((o) => !o.broken).map((o) => tkey(o.gx, o.gz)));
    const cands = [];
    for (const k of game.playerTiles) {
      const [gx, gz] = k.split(',').map(Number);
      if (Math.abs(gx) <= 1 && Math.abs(gz) <= 1) continue;
      if (game.highlandTiles.has(k) || game.pillarTiles.has(k) || game.canyonWalls.has(k) || occ.has(k) || oreKeys.has(k)) continue;
      if (gx > 9 || gx < -6 || Math.abs(gz) > 6) continue;
      cands.push({ gx, gz });
    }
    const pick = cands.length ? cands[Math.floor(Math.random() * cands.length)] : { gx: 2, gz: 0 };
    const box = { id: nextAirdropId++, gx: pick.gx, gz: pick.gz, x: pick.gx * TILE_SIZE, z: pick.gz * TILE_SIZE, spawnedAt: now, expiresAt: now + 35000 };
    game.airdrops.push(box);
    broadcast({
      type: 'random_event', kind: 'airdrop',
      icon: '📦', title: '突發事件：天降空投補給箱！',
      desc: '靠近光柱按 [E] 或用技能開啟，領取全隊強化／免費升塔／金幣補給！',
      durationSec: 35, airdrop: { id: box.id, gx: box.gx, gz: box.gz, x: r2(box.x), z: r2(box.z) }, ...mapInfo(),
    });
    return { kind, airdropId: box.id };
  }

  // weather_surge
  const wid = (forceWeather && RANDOM_WEATHER_DEFS[forceWeather]) ? forceWeather : RANDOM_WEATHER_IDS[Math.floor(Math.random() * RANDOM_WEATHER_IDS.length)];
  const wdef = RANDOM_WEATHER_DEFS[wid];
  game.activeWeather = { id: wid, startedAt: now, expiresAt: now + wdef.duration * 1000, strikeTimer: 1.4 };
  broadcast({
    type: 'random_event', kind: 'weather_surge', weather: wid,
    icon: wdef.icon, title: '突發天氣：' + wdef.name + '！',
    desc: wdef.desc + '（持續 ' + wdef.duration + ' 秒）',
    durationSec: wdef.duration, ...mapInfo(),
  });
  return { kind, weather: wid };
}

function tickRandomEvents(sdt, now) {
  if (game.phase !== 'combat' || game.gameover) return;

  // 1. 檢查隊伍空投強化是否到期
  if (game.teamBuff && now >= game.teamBuff.expiresAt) {
    game.teamBuff = null;
    broadcastMap();
  }

  // 2. 檢查過期空投箱
  if (game.airdrops.length) {
    const before = game.airdrops.length;
    game.airdrops = game.airdrops.filter((a) => now < a.expiresAt);
    if (game.airdrops.length !== before) broadcastMap();
  }

  // 3. 檢查突發天氣到期＆落雷劈擊
  if (game.activeWeather) {
    if (now >= game.activeWeather.expiresAt) {
      const endedId = game.activeWeather.id;
      game.activeWeather = null;
      broadcast({ type: 'weather_ended', weather: endedId, ...mapInfo() });
    } else if (game.activeWeather.id === 'thunderstorm') {
      game.activeWeather.strikeTimer -= sdt;
      if (game.activeWeather.strikeTimer <= 0) {
        game.activeWeather.strikeTimer = RANDOM_WEATHER_DEFS.thunderstorm.strikeInterval;
        const alive = mobs.filter((m) => !m._dead && !(m.charmedLeft > 0));
        if (alive.length) {
          const target = alive[Math.floor(Math.random() * alive.length)];
          const tx = target.x, ty = target.y, tz = target.z;
          const baseDmg = Math.max(28, Math.round((target.maxHp || 80) * 0.22));
          const hits = [];
          for (const m of [...alive]) {
            if (m._dead) continue;
            if (Math.hypot(m.x - tx, m.z - tz) <= 3.2) {
              const dealt = damageMob('weather:thunder', m, baseDmg, false, 0, 'lightning');
              hits.push({ id: m.id, dmg: dealt });
            }
          }
          broadcast({ type: 'weather_lightning', x: r2(tx), y: r2(ty), z: r2(tz), hits });
        }
      }
    }
  }

  // 4. 波次中自動觸發突發隨機事件
  if (game.crystalState === 'active' && !game.waveEventTriggered && mobs.length > 0) {
    game.randomEventCd -= sdt;
    if (game.randomEventCd <= 0) {
      game.waveEventTriggered = true;
      const chance = game.endlessWave <= 1 ? 1.0 : 0.78;
      if (Math.random() < chance) triggerRandomEvent();
    }
  }
}

// ==================== 📍 多人連線地面快速標記（滑鼠中鍵 Ping）====================
const PING_COOLDOWN_MS = 900;
let nextPingId = 1;
function pingContextLabel(x, z) {
  const near = (px, pz, r) => Math.hypot(px - x, pz - z) <= r;
  for (const ore of (game.goldOres || [])) if (ore && !ore.broken && near(ore.x, ore.z, 2.2)) return { label: '💎 金礦石', color: '#fde047' };
  for (const box of (game.airdrops || [])) if (box && near(box.x, box.z, 2.4)) return { label: '📦 空投補給箱', color: '#38bdf8' };
  for (const t of towers) if (near(t.x, t.z, 1.8)) return { label: '🏰 ' + ((TOWER_DEFS[t.type] && TOWER_DEFS[t.type].name) || '防禦塔'), color: '#a7f3d0' };
  for (const m of mobs) if (m && m.alive !== false && near(m.x, m.z, 1.6)) {
    const nm = (NEW_MOB_TYPES[m.kind] && NEW_MOB_TYPES[m.kind].name) || (BOSS_DEFS[m.kind] && BOSS_DEFS[m.kind].name) || (m.isGoldenRunner ? '黃金逃跑怪' : '怪物');
    return { label: (m.boss ? '👹 ' : '⚔️ ') + nm, color: '#fb7185' };
  }
  for (const isl of MONSTER_ISLANDS) if (isl && isl.pos && near(isl.pos.x, isl.pos.z, 3.2)) {
    const k = spawnerKindOf(isl.id);
    return { label: k === 'sky' ? '☁️ 天空怪物塔' : k === 'magma' ? '🔥 熔岩煉獄塔' : '🔮 怪物水晶', color: k === 'magma' ? '#fb923c' : '#7dd3fc' };
  }
  if (near(CORE_POS.x, CORE_POS.z, 3.0)) return { label: '🌱 中央沃土', color: '#86efac' };
  return null;
}
function handlePingMarker(me, msg) {
  if (!me) return;
  const x = Number(msg.x), y = Number(msg.y), z = Number(msg.z);
  if (!Number.isFinite(x) || !Number.isFinite(z)) return;
  const LIM = (Math.max(Math.abs(BUILD_BOUNDS.gxMin), Math.abs(BUILD_BOUNDS.gxMax)) + 6) * TILE_SIZE;
  if (Math.abs(x) > LIM || Math.abs(z) > LIM) return;
  const now = Date.now();
  if (me.lastPingAt && now - me.lastPingAt < PING_COOLDOWN_MS) { send(me.ws, { type: 'ping_rejected', reason: 'cooldown' }); return; }
  me.lastPingAt = now;
  const yy = Number.isFinite(y) ? Math.max(FLOOR_Y - 4, Math.min(FLOOR_Y + 16, y)) : FLOOR_Y;
  const ctxL = pingContextLabel(x, z);
  const senderName = String(me.name || '玩家').slice(0, 16);
  broadcast({
    type: 'ping_marker', id: nextPingId++, senderId: me.id, senderName,
    x: Math.round(x * 100) / 100, y: Math.round(yy * 100) / 100, z: Math.round(z * 100) / 100,
    label: ctxL ? ctxL.label + ' · ' + senderName : '📍 ' + senderName,
    color: ctxL ? ctxL.color : (playerColorOf(me) || '#22d3ee'),
    context: !!ctxL, ts: now,
  });
}
