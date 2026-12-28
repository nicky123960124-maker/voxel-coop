// ==================== 🌟 13 座防禦塔「4 向分支星盤」（前後端共用）====================
// 每座塔以中心植核槽往四個方向伸出 A／B／C／D 共 4 條線 × 3 格 = 12 格：
// - A 線（基礎常駐線）：預設開啟、永久生效、不佔特色分支額度；3 格（各 0～3 級，消耗生命樹露）
// - B／C／D 線（進階特色分支，最多同時解鎖 2 條，100% 免費重置退還全部材料）：
//   - 第 1 格：🔓 解鎖 [分支名稱]（0～1 級，消耗生命樹露）
//   - 第 2 格：⚡ 分支專屬強化（0～3 級，消耗精煉微塵，須先解鎖第 1 格）
//   - 第 3 格：👑 分支終極質變（0～1 級，消耗領主精魄，須第 2 格 ≥ 1 級）
// 純材料升級制，移除場外塔等級與 8 點上限。

import { LOADOUT_TOWERS } from './world.js';

export const TOWER_TECH_MAX_BRANCHES = 2;
// 保留舊常數匯出以相容既有模組引用
export const TOWER_TECH_POINT_CAP = 0;
export const TOWER_TECH_TIER2_REQ = 1;
export const TOWER_TECH_TIER3_REQ = 1;
export const TOWER_TECH_TIER3_META_LV = 1;
export const TOWER_TECH_ULTIMATE_STAR_REQ = 1;

export const TOWER_TECH_MAT_COST = {
  a: [2, 3, 5],        // A 線每格 0→1 / 1→2 / 2→3（生命樹露）
  unlock: [3],         // B/C/D 第 1 格解鎖（生命樹露）
  boost: [2, 4, 6],    // B/C/D 第 2 格專屬強化（精煉微塵）
  ultimate: [2],       // B/C/D 第 3 格終極質變（領主精魄）
};

// 節點建構子
const N = (id, line, step, icon, name, maxRank, per, desc, extra = {}) => ({
  id, line, step, tier: line === 'a' ? 1 : step, icon, name, maxRank, cost: 1, per, desc, ...extra,
});

export const TOWER_TECH_TREES = {
  mg: {
    a: [
      N('mg_a1', 'a', 1, '🎯', '精準膛線', 3, { dmg: 0.05 }, '基礎傷害 +5% / +9% / +13%', { table: [0.05, 0.09, 0.13] }),
      N('mg_a2', 'a', 2, '⚙️', '潤滑機件', 3, { rate: 0.04 }, '攻速 +4% / +7% / +10%', { table: [0.04, 0.07, 0.10] }),
      N('mg_a3', 'a', 3, '🔧', '穩定槍架', 3, { range: 0.04, buildCostDisc: 0.03 }, '射程 +4%/+7%/+10%，建造費用 -3%/-6%/-9%', { tables: { range: [0.04, 0.07, 0.10], buildCostDisc: [0.03, 0.06, 0.09] } }),
    ],
    b: {
      branchName: '抑制槍', role: '控場：定身＋沉默',
      nodes: [
        N('mg_b1', 'b', 1, '🔓', '解鎖 抑制槍', 1, { unlockBranch: 'b' }, '解鎖局內分支【抑制槍】：對同目標連射滿 6 發釋放範圍定身＋沉默脈衝'),
        N('mg_b2', 'b', 2, '⚡', '壓制節奏', 3, { mgSuppressNeedRed: 1, mgSuppressRadPct: 0.08 }, '觸發連射 6→5/5/4 發，脈衝範圍 +8%/+14%/+20%（定身不延長）', { tables: { mgSuppressNeedRed: [1, 1, 2], mgSuppressRadPct: [0.08, 0.14, 0.20] } }),
        N('mg_b3', 'b', 3, '👑', '沉默回響', 1, { mgSilenceEcho: 1 }, '壓制脈衝結束時，被沉默普通怪 1.5 秒內受機槍傷 +20%（同目標 6 秒限 1 次，Boss 無效）'),
      ],
    },
    c: {
      branchName: '戰鬥機', role: '游擊：全場追擊',
      nodes: [
        N('mg_c1', 'c', 1, '🔓', '解鎖 戰鬥機', 1, { unlockBranch: 'c' }, '解鎖局內分支【戰鬥機】：轉為停機坪，派出 1 架戰鬥機全場追蹤攻擊'),
        N('mg_c2', 'c', 2, '⚡', '僚機彈藥', 3, { mgJetDmgPct: 0.08, mgJetRetarget: 1 }, '戰鬥機傷害 +8%/+14%/+20%，擊殺後更快轉向下一目標（不增機數）', { tables: { mgJetDmgPct: [0.08, 0.14, 0.20], mgJetRetarget: [0.25, 0.45, 0.65] } }),
        N('mg_c3', 'c', 3, '👑', '雙翼掠襲', 1, { mgJetDive: 1 }, '戰鬥機每第 6 次攻擊俯衝掠襲，對路徑上最多 2 名敵人各造成 70% 傷害（5 秒冷卻）'),
      ],
    },
    d: {
      branchName: '金幣槍', role: '經濟：賞金標記',
      nodes: [
        N('mg_d1', 'd', 1, '🔓', '解鎖 金幣槍', 1, { unlockBranch: 'd' }, '解鎖局內分支【金幣槍】：命中掛賞金標記，敵人死亡額外掉金幣'),
        N('mg_d2', 'd', 2, '⚡', '賞金加碼', 3, { mgBountyBonus: 1 }, '金幣標記額外金幣 +1/+1/+2（每座機槍塔每波賞金上限 18 金）', { tables: { mgBountyBonus: [1, 1, 2] } }),
        N('mg_d3', 'd', 3, '👑', '懸賞通緝', 1, { mgWantedBonus: 1 }, '同波標記目標被擊殺達 8 隻時額外發 8 金（每波 1 次；全隊標記類額外金幣上限 60 金/波）'),
      ],
    },
  },

  cannon: {
    a: [
      N('cannon_a1', 'a', 1, '💣', '高爆裝藥', 3, { dmg: 0.05 }, '基礎傷害 +5% / +9% / +13%', { table: [0.05, 0.09, 0.13] }),
      N('cannon_a2', 'a', 2, '💥', '擴散裝藥', 3, { splash: 0.04 }, '爆炸半徑 +4% / +7% / +10%', { table: [0.04, 0.07, 0.10] }),
      N('cannon_a3', 'a', 3, '♻️', '戰地回收', 3, { refundBonus: 0.05 }, '拆除加農砲退還比例 +5% / +10% / +15%（最高不超過 95%）', { table: [0.05, 0.10, 0.15] }),
    ],
    b: {
      branchName: '定時塔', role: '延遲引爆：黏著炸藥',
      nodes: [
        N('cannon_b1', 'b', 1, '🔓', '解鎖 定時塔', 1, { unlockBranch: 'b' }, '解鎖局內分支【定時塔】：黏著定時炸藥 2.5 秒後大範圍引爆（單怪最多 2 顆）'),
        N('cannon_b2', 'b', 2, '⚡', '引信縮短', 3, { cannonFuseRed: 0.3 }, '定時炸藥倒數 2.5 秒 → 2.2 / 2.0 / 1.8 秒（單怪上限 2 顆不變）', { tables: { cannonFuseRed: [0.3, 0.5, 0.7] } }),
        N('cannon_b3', 'b', 3, '👑', '殉爆連鎖', 1, { cannonChainBomb: 1 }, '炸藥引爆時若旁有另一顆未爆炸藥，使其提前引爆（傷害 60%，每輪最多連鎖 1 次）'),
      ],
    },
    c: {
      branchName: '散射炮', role: '全場齊射：含對空',
      nodes: [
        N('cannon_c1', 'c', 1, '🔓', '解鎖 散射炮', 1, { unlockBranch: 'c' }, '解鎖局內分支【散射炮】：齊射射程內全部敵人含飛行怪（單發 62%，上限 16 名）'),
        N('cannon_c2', 'c', 2, '⚡', '齊射校準', 3, { cannonScatterBonus: 0.04 }, '散射單發傷害 62% → 66% / 70% / 74%（目標上限 16 不變）', { tables: { cannonScatterBonus: [0.04, 0.08, 0.12] } }),
        N('cannon_c3', 'c', 3, '👑', '交叉彈幕', 1, { cannonCrossSalvo: 1 }, '齊射後被至少 2 發波及的敵人再受 1 次 40% 散射傷害（每輪最多 1 次）'),
      ],
    },
    d: {
      branchName: '推推炮', role: '位移控場：路徑擊退',
      nodes: [
        N('cannon_d1', 'd', 1, '🔓', '解鎖 推推炮', 1, { unlockBranch: 'd' }, '解鎖局內分支【推推炮】：命中將目標與後方最多 4 名敵人沿路徑推回（Boss 免疫，3 秒冷卻）'),
        N('cannon_d2', 'd', 2, '⚡', '推距穩定', 3, { cannonPushPct: 0.08 }, '擊退距離 +8% / +14% / +20%（3 秒同目標冷卻與 Boss 免疫保留）', { tables: { cannonPushPct: [0.08, 0.14, 0.20] } }),
        N('cannon_d3', 'd', 3, '👑', '回推撞擊', 1, { cannonPushCollide: 1 }, '被推回敵人撞到後方敵人時，後方敵人踉蹌 0.3 秒（同敵人 4 秒免疫，Boss 無效）'),
      ],
    },
  },

  sniper: {
    a: [
      N('sniper_a1', 'a', 1, '🎯', '穿甲彈頭', 3, { dmg: 0.05 }, '基礎傷害 +5% / +9% / +13%', { table: [0.05, 0.09, 0.13] }),
      N('sniper_a2', 'a', 2, '🔭', '狙擊鏡校準', 3, { range: 0.03 }, '射程 +3% / +6% / +9%', { table: [0.03, 0.06, 0.09] }),
      N('sniper_a3', 'a', 3, '💥', '弱點鎖定', 3, { crit: 0.03 }, '暴擊率 +3% / +5% / +7%', { table: [0.03, 0.05, 0.07] }),
    ],
    b: {
      branchName: '獵王狙擊', role: '斬殺：低血與 Boss',
      nodes: [
        N('sniper_b1', 'b', 1, '🔓', '解鎖 獵王狙擊', 1, { unlockBranch: 'b' }, '解鎖局內分支【獵王狙擊】：暴擊 +20%、對 Boss/低血(<40%) +45%，擊殺返還 50% 冷卻'),
        N('sniper_b2', 'b', 2, '⚡', '斬殺窗口', 3, { sniperExecBonus: 0.05 }, '對低血(<40%)與 Boss 增傷 +45% → +50% / +55% / +60%', { tables: { sniperExecBonus: [0.05, 0.10, 0.15] } }),
        N('sniper_b3', 'b', 3, '👑', '連殺裝填', 1, { sniperChainReload: 1 }, '擊殺返還冷卻後，2 秒內再擊殺額外返還 15% 冷卻（3 秒冷卻，單次返還上限 50%）'),
      ],
    },
    c: {
      branchName: '棱鏡灼燒', role: '單體升溫：越照越痛',
      nodes: [
        N('sniper_c1', 'c', 1, '🔓', '解鎖 棱鏡灼燒', 1, { unlockBranch: 'c' }, '解鎖局內分支【棱鏡灼燒】：每 0.68 秒升溫照射單目標，傷害遞增最高 2.1×'),
        N('sniper_c2', 'c', 2, '⚡', '升溫上限', 3, { sniperPrismCapAdd: 0.1 }, '升溫最高倍率 2.1× → 2.2× / 2.3× / 2.4×', { tables: { sniperPrismCapAdd: [0.1, 0.2, 0.3] } }),
        N('sniper_c3', 'c', 3, '👑', '過熱折射', 1, { sniperPrismRefract: 1 }, '升溫達最高後，光束邊緣對目標旁 1 名敵人造成 30% 傷害（切換目標重置）'),
      ],
    },
    d: {
      branchName: '衛星定位塔', role: '團隊標記：全隊增傷',
      nodes: [
        N('sniper_d1', 'd', 1, '🔓', '解鎖 衛星定位塔', 1, { unlockBranch: 'd' }, '解鎖局內分支【衛星定位塔】：掛 4 秒雷射鎖定(全隊 +28%)，每 7 次友塔命中召軌道補刀'),
        N('sniper_d2', 'd', 2, '⚡', '鎖定延長', 3, { sniperLockDurAdd: 0.4 }, '雷射鎖定 4 秒 → 4.4 / 4.8 / 5.2 秒（全隊 +28% 不疊加）', { tables: { sniperLockDurAdd: [0.4, 0.8, 1.2] } }),
        N('sniper_d3', 'd', 3, '👑', '軌道齊落', 1, { sniperOrbitalSplash: 1 }, '軌道雷射補刀命中後，對目標周圍 1.8 格造成 40% 補刀傷害'),
      ],
    },
  },

  tesla: {
    a: [
      N('tesla_a1', 'a', 1, '⚡', '高壓線圈', 3, { dmg: 0.05 }, '基礎傷害 +5% / +9% / +13%', { table: [0.05, 0.09, 0.13] }),
      N('tesla_a2', 'a', 2, '🔋', '快速蓄電', 3, { rate: 0.04 }, '攻速 +4% / +7% / +10%', { table: [0.04, 0.07, 0.10] }),
      N('tesla_a3', 'a', 3, '🔗', '末端導電', 3, { teslaLastChainDmg: 0.06 }, '連鎖最後一跳的傷害 +6% / +10% / +14%（不增跳躍數）', { table: [0.06, 0.10, 0.14] }),
    ],
    b: {
      branchName: '磁暴電場', role: '地面持續：電域',
      nodes: [
        N('tesla_b1', 'b', 1, '🔓', '解鎖 磁暴電場', 1, { unlockBranch: 'b' }, '解鎖局內分支【磁暴電場】：主目標 +25%，腳下留存 2.5 秒高壓電場（單怪上限 2 場）'),
        N('tesla_b2', 'b', 2, '⚡', '電場延長', 3, { teslaFieldDurAdd: 0.3 }, '電場持續 2.5 秒 → 2.8 / 3.1 / 3.4 秒（單怪最多 2 場不變）', { tables: { teslaFieldDurAdd: [0.3, 0.6, 0.9] } }),
        N('tesla_b3', 'b', 3, '👑', '電場短路', 1, { teslaFieldShort: 1 }, '兩個電場重疊處的敵人受到一次 40% 電擊（每 3 秒最多 1 次）'),
      ],
    },
    c: {
      branchName: '蓄能雷柱', role: '單體重擊：必暴',
      nodes: [
        N('tesla_c1', 'c', 1, '🔓', '解鎖 蓄能雷柱', 1, { unlockBranch: 'c' }, '解鎖局內分支【蓄能雷柱】：每 3.8 秒降下 6.4× 必暴巨型雷柱＋定身 1.0 秒'),
        N('tesla_c2', 'c', 2, '⚡', '蓄能提速', 3, { teslaPillarCdRed: 0.2 }, '雷柱間隔 3.8 秒 → 3.6 / 3.4 / 3.2 秒（定身 1.0 秒不延長）', { tables: { teslaPillarCdRed: [0.2, 0.4, 0.6] } }),
        N('tesla_c3', 'c', 3, '👑', '雷柱餘電', 1, { teslaPillarAftershock: 1 }, '雷柱定身結束後，目標 1.5 秒內受雷電傷害 +12%（同目標 4 秒限 1 次）'),
      ],
    },
    d: {
      branchName: '電磁脈衝塔', role: '反制：破盾沉默對空',
      nodes: [
        N('tesla_d1', 'd', 1, '🔓', '解鎖 電磁脈衝塔', 1, { unlockBranch: 'd' }, '解鎖局內分支【電磁脈衝塔】：環形 EMP 震碎護盾、對飛行怪強減速＋沉默 2.0 秒'),
        N('tesla_d2', 'd', 2, '⚡', '破盾加深', 3, { teslaEmpShieldPct: 0.10 }, '對護盾傷害 +10% / +16% / +22%（沉默不延長）', { tables: { teslaEmpShieldPct: [0.10, 0.16, 0.22] } }),
        N('tesla_d3', 'd', 3, '👑', '脈衝餘波', 1, { teslaEmpAfterSlow: 1 }, 'EMP 命中飛行怪在沉默結束後，再輕微減速 1.2 秒（嚴守移速地板）'),
      ],
    },
  },

  sky_cannon: {
    a: [
      N('sky_a1', 'a', 1, '🛰️', '軌道裝藥', 3, { dmg: 0.05 }, '基礎傷害 +5% / +9% / +13%', { table: [0.05, 0.09, 0.13] }),
      N('sky_a2', 'a', 2, '⏱️', '自動裝填', 3, { rate: 0.04 }, '攻速 +4% / +7% / +10%', { table: [0.04, 0.07, 0.10] }),
      N('sky_a3', 'a', 3, '📡', '落點預報', 3, { skyFlightRed: 0.06 }, '砲彈飛行時間 -6% / -10% / -14%（最低 0.25 秒）', { table: [0.06, 0.10, 0.14] }),
    ],
    b: {
      branchName: '軌道精準', role: '對空打王：極速破甲',
      nodes: [
        N('sky_b1', 'b', 1, '🔓', '解鎖 軌道精準', 1, { unlockBranch: 'b' }, '解鎖局內分支【軌道精準】：飛行時間 -45%，對飛行怪/Boss +40% 並破甲 3 秒(+20%)'),
        N('sky_b2', 'b', 2, '⚡', '破甲延長', 3, { skyArmorDurAdd: 0.4 }, '破甲持續 3 秒 → 3.4 / 3.8 / 4.2 秒（+20% 易傷取最高）', { tables: { skyArmorDurAdd: [0.4, 0.8, 1.2] } }),
        N('sky_b3', 'b', 3, '👑', '精準補射', 1, { skyArmorFollowup: 1 }, '對已被破甲的飛行怪或 Boss，下一發額外 +15% 傷害（不疊破甲層數）'),
      ],
    },
    c: {
      branchName: '生化酸雨彈', role: '地面封鎖：腐蝕酸池',
      nodes: [
        N('sky_c1', 'c', 1, '🔓', '解鎖 生化酸雨彈', 1, { unlockBranch: 'c' }, '解鎖局內分支【生化酸雨彈】：落地形成 5 秒腐蝕酸池扣血＋破甲（單怪上限 2 池）'),
        N('sky_c2', 'c', 2, '⚡', '酸池延長', 3, { skyAcidDurAdd: 0.4 }, '酸池持續 5 秒 → 5.4 / 5.7 / 6.0 秒（單怪上限 2 池不變）', { tables: { skyAcidDurAdd: [0.4, 0.7, 1.0] } }),
        N('sky_c3', 'c', 3, '👑', '酸蝕爆散', 1, { skyAcidPop: 1 }, '酸池結束時，對池內敵人造成一次 35% 砲彈傷害（每池限 1 次）'),
      ],
    },
    d: {
      branchName: '補給軌道砲', role: '落地部署：迷你機槍艙',
      nodes: [
        N('sky_d1', 'd', 1, '🔓', '解鎖 補給軌道砲', 1, { unlockBranch: 'd' }, '解鎖局內分支【補給軌道砲】：落地展開 7 秒迷你機槍艙掃射（每塔同時上限 1 座）'),
        N('sky_d2', 'd', 2, '⚡', '艙體續航', 3, { skyPodDurAdd: 0.6 }, '機槍艙存在 7 秒 → 7.6 / 8.2 / 8.8 秒（上限 1 座不變）', { tables: { skyPodDurAdd: [0.6, 1.2, 1.8] } }),
        N('sky_d3', 'd', 3, '👑', '艙體殉爆', 1, { skyPodExplode: 1 }, '機槍艙結束時爆炸，對周圍 2 格造成 60% 砲彈傷害（每座艙限 1 次）'),
      ],
    },
  },

  flamethrower: {
    a: [
      N('flame_a1', 'a', 1, '🔥', '高溫燃料', 3, { dmg: 0.05 }, '基礎傷害 +5% / +9% / +13%', { table: [0.05, 0.09, 0.13] }),
      N('flame_a2', 'a', 2, '🕯️', '餘燼附著', 3, { burnDurAdd: 0.2 }, '燃燒持續時間 +0.2 / +0.4 / +0.6 秒（不改每跳傷）', { table: [0.2, 0.4, 0.6] }),
      N('flame_a3', 'a', 3, '💨', '高壓噴嘴', 3, { range: 0.04 }, '射程 +4% / +7% / +10%', { table: [0.04, 0.07, 0.10] }),
    ],
    b: {
      branchName: '煉獄焦土', role: '地面火海：持續灼燒',
      nodes: [
        N('flame_b1', 'b', 1, '🔓', '解鎖 煉獄焦土', 1, { unlockBranch: 'b' }, '解鎖局內分支【煉獄焦土】：射程 +1.8 格、扇形 +25%，每 4 噴點燃 3 秒焦土火海'),
        N('flame_b2', 'b', 2, '⚡', '火海延長', 3, { flameScorchDurAdd: 0.3 }, '焦土持續 3 秒 → 3.3 / 3.6 / 4.0 秒', { tables: { flameScorchDurAdd: [0.3, 0.6, 1.0] } }),
        N('flame_b3', 'b', 3, '👑', '火海蔓延', 1, { flameScorchSpread: 1 }, '焦土結束時向前延伸 1 格持續 1.5 秒（傷害減半，同塔最多 3 處火區）'),
      ],
    },
    c: {
      branchName: '藍焰熔爐', role: '破防：融甲破盾',
      nodes: [
        N('flame_c1', 'c', 1, '🔓', '解鎖 藍焰熔爐', 1, { unlockBranch: 'c' }, '解鎖局內分支【藍焰熔爐】：窄束遠距高溫噴流，持續融甲(+22%)並對護盾雙倍傷害'),
        N('flame_c2', 'c', 2, '⚡', '熔盾加深', 3, { flameShieldBonus: 0.10 }, '對護盾傷害再 +10% / +16% / +22%（融甲 +22% 不疊加）', { tables: { flameShieldBonus: [0.10, 0.16, 0.22] } }),
        N('flame_c3', 'c', 3, '👑', '藍焰貫盾', 1, { flameShieldBreakBurst: 1 }, '擊破敵人護盾時，造成 1 次 50% 噴火傷害（同敵人 4 秒限 1 次）'),
      ],
    },
    d: {
      branchName: '引爆火油槍', role: '疊層引爆：範圍爆炸',
      nodes: [
        N('flame_d1', 'd', 1, '🔓', '解鎖 引爆火油槍', 1, { unlockBranch: 'd' }, '解鎖局內分支【引爆火油槍】：前 3 噴塗油疊層，第 4 噴引爆所有沾油敵人'),
        N('flame_d2', 'd', 2, '⚡', '油爆加濃', 3, { flameOilBurstPct: 0.08 }, '引爆傷害各層 +8% / +14% / +20%', { tables: { flameOilBurstPct: [0.08, 0.14, 0.20] } }),
        N('flame_d3', 'd', 3, '👑', '油爆殘火', 1, { flameOilEmber: 1 }, '引爆後原地留 2 秒小火（每跳 15% 噴火傷；不疊油也不再引爆）'),
      ],
    },
  },

  barracks: {
    a: [
      N('barracks_a1', 'a', 1, '❤️', '英雄體魄', 3, { soldierHp: 0.06 }, '英雄生命 +6% / +10% / +14%', { table: [0.06, 0.10, 0.14] }),
      N('barracks_a2', 'a', 2, '⚔️', '英雄武藝', 3, { soldierDmg: 0.05 }, '英雄攻擊 +5% / +9% / +13%', { table: [0.05, 0.09, 0.13] }),
      N('barracks_a3', 'a', 3, '⛺', '戰地整備', 3, { heroRespawnRed: 0.08 }, '英雄重生時間 -8% / -14% / -20%', { table: [0.08, 0.14, 0.20] }),
    ],
    b: {
      branchName: '狂風劍聖', role: '高速群斬',
      nodes: [
        N('barracks_b1', 'b', 1, '🔓', '解鎖 狂風劍聖', 1, { unlockBranch: 'b' }, '解鎖局內分支【狂風劍聖】：攻速 +28%、暴擊 +18%，每 3 刀橫掃、每 4.5 秒旋風斬'),
        N('barracks_b2', 'b', 2, '⚡', '連斬節奏', 3, { heroSweepBonus: 0.15 }, '每第 3 刀橫掃 1.6× → 1.75× / 1.9× / 2.05×', { tables: { heroSweepBonus: [0.15, 0.30, 0.45] } }),
        N('barracks_b3', 'b', 3, '👑', '劍舞殘影', 1, { heroWhirlFollow: 1 }, '旋風斬結束後，英雄接下來 2 刀攻速 +20%（不縮短旋風斬冷卻）'),
      ],
    },
    c: {
      branchName: '貫空龍騎', role: '投矛對空',
      nodes: [
        N('barracks_c1', 'c', 1, '🔓', '解鎖 貫空龍騎', 1, { unlockBranch: 'c' }, '解鎖局內分支【貫空龍騎】：5.8 格投矛可打空軍，每 5.5 秒雷霆貫穿槍破甲 4 秒'),
        N('barracks_c2', 'c', 2, '⚡', '長矛貫穿', 3, { heroSpearPiercePct: 0.4 }, '投矛貫穿目標後方 1 名敵人，造成 40% / 50% / 60% 傷害', { tables: { heroSpearPiercePct: [0.40, 0.50, 0.60] } }),
        N('barracks_c3', 'c', 3, '👑', '雷霆落點', 1, { heroThunderDrop: 1 }, '雷霆貫穿槍命中飛行怪時，落雷對下方 2 格地面敵人造成 50% 傷害'),
      ],
    },
    d: {
      branchName: '炎魔狂戰', role: '低血狂暴＋陣亡自爆',
      nodes: [
        N('barracks_d1', 'd', 1, '🔓', '解鎖 炎魔狂戰', 1, { unlockBranch: 'd' }, '解鎖局內分支【炎魔狂戰】：低血高傷、重生減半、陣亡引爆 2.8 格 2.8× 烈焰震波'),
        N('barracks_d2', 'd', 2, '⚡', '餘燼狂性', 3, { heroBerserkCapAdd: 0.05 }, '低血增傷上限 +45% → +50% / +55% / +60%（保留血量 -18% 代價）', { tables: { heroBerserkCapAdd: [0.05, 0.10, 0.15] } }),
        N('barracks_d3', 'd', 3, '👑', '殉焰火痕', 1, { heroDeathTrail: 1 }, '陣亡烈焰震波後留 3 秒火痕持續小額燃燒（同敵人 4 秒限 1 次，不延長暈眩）'),
      ],
    },
  },

  summoner: {
    a: [
      N('summoner_a1', 'a', 1, '🛡️', '盟友體魄', 3, { soldierHp: 0.06 }, '盟友生命 +6% / +10% / +14%', { table: [0.06, 0.10, 0.14] }),
      N('summoner_a2', 'a', 2, '🗡️', '盟友武藝', 3, { soldierDmg: 0.05 }, '盟友攻擊 +5% / +9% / +13%', { table: [0.05, 0.09, 0.13] }),
      N('summoner_a3', 'a', 3, '⏳', '持久契約', 3, { allyDurPct: 0.04 }, '盟友存在時間 +4% / +7% / +10%（不增召喚上限）', { table: [0.04, 0.07, 0.10] }),
    ],
    b: {
      branchName: '狂風先鋒', role: '快攻人海',
      nodes: [
        N('summoner_b1', 'b', 1, '🔓', '解鎖 狂風先鋒', 1, { unlockBranch: 'b' }, '解鎖局內分支【狂風先鋒】：召喚冷卻 -30%、盟友傷害 +18%、攻速 +12%'),
        N('summoner_b2', 'b', 2, '⚡', '先鋒號令', 3, { sumRushCdRed: 0.04 }, '召喚冷卻再 -4% / -7% / -10%（不增上限）', { tables: { sumRushCdRed: [0.04, 0.07, 0.10] } }),
        N('summoner_b3', 'b', 3, '👑', '先鋒接力', 1, { sumDeathRelay: 1 }, '盟友陣亡時，下一隻召喚提前 0.6 秒（每 4 秒最多 1 次）'),
      ],
    },
    c: {
      branchName: '秘法弓法團', role: '遠程對空',
      nodes: [
        N('summoner_c1', 'c', 1, '🔓', '解鎖 秘法弓法團', 1, { unlockBranch: 'c' }, '解鎖局內分支【秘法弓法團】：召喚遠程弓手/法師盟友，可攻擊飛行怪'),
        N('summoner_c2', 'c', 2, '⚡', '對空齊射', 3, { sumAirDmgPct: 0.08 }, '弓法盟友對飛行怪傷害 +8% / +14% / +20%', { tables: { sumAirDmgPct: [0.08, 0.14, 0.20] } }),
        N('summoner_c3', 'c', 3, '👑', '齊射標記', 1, { sumAirMark: 1 }, '弓法命中飛行怪時，該飛行怪 2 秒內受對空傷害 +8%（不疊加）'),
      ],
    },
    d: {
      branchName: '方塊巨像', role: '單體巨像重擊',
      nodes: [
        N('summoner_d1', 'd', 1, '🔓', '解鎖 方塊巨像', 1, { unlockBranch: 'd' }, '解鎖局內分支【方塊巨像】：上限 1 隻，召喚 2 倍體型高血巨像範圍震地'),
        N('summoner_d2', 'd', 2, '⚡', '震地擴張', 3, { sumGolemRadPct: 0.08 }, '巨像震地範圍 +8% / +14% / +20%', { tables: { sumGolemRadPct: [0.08, 0.14, 0.20] } }),
        N('summoner_d3', 'd', 3, '👑', '巨像踏地', 1, { sumGolemStagger: 1 }, '每第 3 次震地使周圍普通敵人踉蹌 0.3 秒（同敵人 4 秒免疫，Boss 減半）'),
      ],
    },
  },

  spikes: {
    a: [
      N('spikes_a1', 'a', 1, '🗡️', '鋒利尖刺', 3, { dmg: 0.05 }, '基礎傷害 +5% / +9% / +13%', { table: [0.05, 0.09, 0.13] }),
      N('spikes_a2', 'a', 2, '🔩', '彈簧機關', 3, { rate: 0.04 }, '觸發速度 +4% / +7% / +10%', { table: [0.04, 0.07, 0.10] }),
      N('spikes_a3', 'a', 3, '💰', '鋪設折扣', 3, { buildCostDisc: 0.04 }, '地刺建造費用 -4% / -7% / -10%', { table: [0.04, 0.07, 0.10] }),
    ],
    b: {
      branchName: '彈射飛針', role: '對空飛針',
      nodes: [
        N('spikes_b1', 'b', 1, '🔓', '解鎖 彈射飛針', 1, { unlockBranch: 'b' }, '解鎖局內分支【彈射飛針】：冷卻 -25%，向 3.5 格內彈射 2 根對空飛刺(65%)'),
        N('spikes_b2', 'b', 2, '⚡', '飛針強化', 3, { spikeNeedleBonus: 0.07 }, '對空飛刺傷害 65% → 72% / 78% / 85%', { tables: { spikeNeedleBonus: [0.07, 0.13, 0.20] } }),
        N('spikes_b3', 'b', 3, '👑', '落針', 1, { spikeNeedleDrop: 1 }, '飛刺命中飛行怪後，斷針對下方 1.5 格地面敵人造成 30% 傷害（2 秒冷卻）'),
      ],
    },
    c: {
      branchName: '彈簧跳板', role: '彈飛回推',
      nodes: [
        N('spikes_c1', 'c', 1, '🔓', '解鎖 彈簧跳板', 1, { unlockBranch: 'c' }, '解鎖局內分支【彈簧跳板】：彈回最多 3 隻怪 2.2 格並短暈 0.7 秒（同怪 5 秒冷卻）'),
        N('spikes_c2', 'c', 2, '⚡', '彈程加長', 3, { spikeBounceAdd: 0.2 }, '彈回距離 2.2 格 → 2.4 / 2.6 / 2.8 格（5 秒冷卻與 Boss 減弱保留）', { tables: { spikeBounceAdd: [0.2, 0.4, 0.6] } }),
        N('spikes_c3', 'c', 3, '👑', '彈飛撞擊', 1, { spikeBounceCollide: 1 }, '被彈回敵人撞到後方敵人時，雙方受 45% 地刺傷（同敵人 5 秒限 1 次，Boss 無效）'),
      ],
    },
    d: {
      branchName: '貪婪捕獸夾', role: '定身賞金',
      nodes: [
        N('spikes_d1', 'd', 1, '🔓', '解鎖 貪婪捕獸夾', 1, { unlockBranch: 'd' }, '解鎖局內分支【貪婪捕獸夾】：每 3.5 秒夾住首名踏入敵人定身 1.8 秒並掛賞金'),
        N('spikes_d2', 'd', 2, '⚡', '夾具重裝', 3, { spikeTrapCdRed: 0.3 }, '重裝時間 3.5 秒 → 3.2 / 3.0 / 2.8 秒（定身不延長）', { tables: { spikeTrapCdRed: [0.3, 0.5, 0.7] } }),
        N('spikes_d3', 'd', 3, '👑', '賞金加封', 1, { spikeTrapGoldPlus: 1 }, '被夾住敵人死亡時額外金幣 +1（每座地刺每波上限 12 金；全隊標記類上限 60 金/波）'),
      ],
    },
  },

  ice: {
    a: [
      N('ice_a1', 'a', 1, '❄️', '寒霜結晶', 3, { dmg: 0.05 }, '基礎傷害 +5% / +9% / +13%', { table: [0.05, 0.09, 0.13] }),
      N('ice_a2', 'a', 2, '🧊', '持久冰凍', 3, { slowTime: 0.06 }, '緩速持續時間 +6% / +10% / +14%（嚴守移速地板）', { table: [0.06, 0.10, 0.14] }),
      N('ice_a3', 'a', 3, '🔭', '寒域延伸', 3, { range: 0.04 }, '射程 +4% / +7% / +10%', { table: [0.04, 0.07, 0.10] }),
    ],
    b: {
      branchName: '群冰塔', role: '範圍緩速',
      nodes: [
        N('ice_b1', 'b', 1, '🔓', '解鎖 群冰塔', 1, { unlockBranch: 'b' }, '解鎖局內分支【群冰塔】：對命中半徑 3.6 格內全部敵人穩定施加範圍緩速'),
        N('ice_b2', 'b', 2, '⚡', '霜環加厚', 3, { iceAoeRadAdd: 0.3 }, '群冰命中半徑 +0.3 / +0.5 / +0.7 格（緩速強度不破地板）', { tables: { iceAoeRadAdd: [0.3, 0.5, 0.7] } }),
        N('ice_b3', 'b', 3, '👑', '霜環回潮', 1, { iceRingRipple: 1 }, '每 7 秒群冰範圍邊緣再擴散一圈弱緩速持續 1 秒（嚴守移速地板）'),
      ],
    },
    c: {
      branchName: '破綻塔', role: '易傷暴擊（不減速）',
      nodes: [
        N('ice_c1', 'c', 1, '🔓', '解鎖 破綻塔', 1, { unlockBranch: 'c' }, '解鎖局內分支【破綻塔】：取消減速，改掛破綻（全傷 +45%、被暴擊率 +18%）'),
        N('ice_c2', 'c', 2, '⚡', '破綻瞄準', 3, { iceWeakCritAdd: 0.04 }, '破綻的被暴擊率 +18% → +22% / +24% / +26%（易傷 +45% 取最高）', { tables: { iceWeakCritAdd: [0.04, 0.06, 0.08] } }),
        N('ice_c3', 'c', 3, '👑', '破綻引爆', 1, { iceWeakCritSplash: 1 }, '破綻目標被暴擊時，對周圍 1.8 格濺射該次暴擊 35% 傷害（同目標 2 秒限 1 次）'),
      ],
    },
    d: {
      branchName: '冬天塔', role: '全圖寒潮',
      nodes: [
        N('ice_d1', 'd', 1, '🔓', '解鎖 冬天塔', 1, { unlockBranch: 'd' }, '解鎖局內分支【冬天塔】：每 8 秒全地圖寒潮，為所有存活敵人施加一層緩速'),
        N('ice_d2', 'd', 2, '⚡', '寒潮預告', 3, { iceWinterCdRed: 0.6 }, '寒潮間隔 8 秒 → 7.4 / 6.8 / 6.2 秒（緩速強度不提高）', { tables: { iceWinterCdRed: [0.6, 1.2, 1.8] } }),
        N('ice_d3', 'd', 3, '👑', '雪幕殘留', 1, { iceWinterVeil: 1 }, '寒潮後全圖留 2 秒薄雪，維持寒潮緩速的一半強度（嚴守移速地板）'),
      ],
    },
  },

  aura: {
    a: [
      N('aura_a1', 'a', 1, '✨', '共鳴水晶', 3, { auraRate: 0.04 }, '光環攻速加成 +4% / +7% / +10%（單塔光環攻速上限 +40%）', { table: [0.04, 0.07, 0.10] }),
      N('aura_a2', 'a', 2, '📡', '擴音法陣', 3, { auraRadius: 0.04 }, '光環半徑 +4% / +7% / +10%', { table: [0.04, 0.07, 0.10] }),
      N('aura_a3', 'a', 3, '🎯', '共鳴暴擊', 3, { auraCrit: 0.02 }, '光環暴擊加成 +2% / +3% / +4%', { table: [0.02, 0.03, 0.04] }),
    ],
    b: {
      branchName: '守護力場', role: '防護：震退淨化',
      nodes: [
        N('aura_b1', 'b', 1, '🔓', '解鎖 守護力場', 1, { unlockBranch: 'b' }, '解鎖局內分支【守護力場】：每 4.5 秒衝擊波震退緩速敵人 2 秒，友塔抗減速暈眩減半'),
        N('aura_b2', 'b', 2, '⚡', '淨化範圍', 3, { auraWardRadPct: 0.08 }, '衝擊波半徑 +8% / +14% / +20%（震退距離不增）', { tables: { auraWardRadPct: [0.08, 0.14, 0.20] } }),
        N('aura_b3', 'b', 3, '👑', '守護餘波', 1, { auraWardAfter: 1 }, '衝擊波後 2 秒內，範圍內友塔受到的減速效果再減 15%'),
      ],
    },
    c: {
      branchName: '財富圖騰', role: '經濟：賞金折扣',
      nodes: [
        N('aura_c1', 'c', 1, '🔓', '解鎖 財富圖騰', 1, { unlockBranch: 'c' }, '解鎖局內分支【財富圖騰】：攻速增幅減半，範圍友塔擊殺掉金幣＋升級 8% 折扣'),
        N('aura_c2', 'c', 2, '⚡', '賞金穩定', 3, { auraGreedBonus: 1 }, '友塔擊殺額外金幣 +1/+1/+1，折扣維持上限 15%（每座光環每波賞金上限 15 金）', { tables: { auraGreedBonus: [1, 1, 1] } }),
        N('aura_c3', 'c', 3, '👑', '豐收帳', 1, { auraHarvestBonus: 1 }, '每波結束時若光環內友塔擊殺達 12 隻，額外 +6 金（全隊標記類上限 60 金/波）'),
      ],
    },
    d: {
      branchName: '同步稜鏡', role: '暴擊連動追擊',
      nodes: [
        N('aura_d1', 'd', 1, '🔓', '解鎖 同步稜鏡', 1, { unlockBranch: 'd' }, '解鎖局內分支【同步稜鏡】：連線最近 2 座輸出塔，任一暴擊另一塔免費追擊（0.6 秒冷卻）'),
        N('aura_d2', 'd', 2, '⚡', '連線穩定', 3, { auraSyncDmgPct: 0.08 }, '追擊傷害 +8% / +14% / +20%（0.6 秒冷卻不變）', { tables: { auraSyncDmgPct: [0.08, 0.14, 0.20] } }),
        N('aura_d3', 'd', 3, '👑', '稜鏡回折', 1, { auraSyncEcho: 1 }, '追擊若暴擊，0.6 秒後再補一次 30% 追擊（每 2 秒最多 1 次）'),
      ],
    },
  },

  charm: {
    a: [
      N('charm_a1', 'a', 1, '💜', '心靈增幅', 3, { dmg: 0.05 }, '精神傷害 +5% / +9% / +13%', { table: [0.05, 0.09, 0.13] }),
      N('charm_a2', 'a', 2, '🌀', '魅惑延續', 3, { charmDur: 0.05 }, '魅惑時間 +5% / +8% / +11%（免疫時間不縮短）', { table: [0.05, 0.08, 0.11] }),
      N('charm_a3', 'a', 3, '🔭', '催眠波段', 3, { range: 0.04 }, '射程 +4% / +7% / +10%', { table: [0.04, 0.07, 0.10] }),
    ],
    b: {
      branchName: '心靈震盪', role: '群體易傷',
      nodes: [
        N('charm_b1', 'b', 1, '🔓', '解鎖 心靈震盪', 1, { unlockBranch: 'b' }, '解鎖局內分支【心靈震盪】：命中釋放 3.5 格心靈波，減速 2 秒＋全傷易傷 +20%'),
        N('charm_b2', 'b', 2, '⚡', '震盪擴散', 3, { charmWaveRadAdd: 0.2 }, '衝擊波半徑 +0.2 / +0.4 / +0.6 格（易傷 +20% 取最高）', { tables: { charmWaveRadAdd: [0.2, 0.4, 0.6] } }),
        N('charm_b3', 'b', 3, '👑', '震盪回聲', 1, { charmWaveEcho: 1 }, '衝擊波結束時，對範圍內敵人造成一次 30% 精神傷害（每波 1 次）'),
      ],
    },
    c: {
      branchName: '恐懼尖塔', role: '逆行恐懼',
      nodes: [
        N('charm_c1', 'c', 1, '🔓', '解鎖 恐懼尖塔', 1, { unlockBranch: 'c' }, '解鎖局內分支【恐懼尖塔】：傷害 +60%，恐懼使普通怪回跑 1.8 秒（6 秒免疫；Boss 強減速）'),
        N('charm_c2', 'c', 2, '⚡', '恐懼餘韻', 3, { charmFearImmRed: 0.4 }, '恐懼免疫 6 秒 → 5.6 / 5.2 / 5.0 秒（最低 5 秒，回跑不延長）', { tables: { charmFearImmRed: [0.4, 0.8, 1.0] } }),
        N('charm_c3', 'c', 3, '👑', '恐懼餘悸', 1, { charmFearVuln: 1 }, '恐懼結束後 2 秒內，該敵人受精神傷害 +12%（不延長逃跑）'),
      ],
    },
    d: {
      branchName: '傀儡複製體', role: '亡魂召喚',
      nodes: [
        N('charm_d1', 'd', 1, '🔓', '解鎖 傀儡複製體', 1, { unlockBranch: 'd' }, '解鎖局內分支【傀儡複製體】：掛 5 秒魂印，死亡誕生紫色幻影作戰 6 秒（每塔上限 3 隻）'),
        N('charm_d2', 'd', 2, '⚡', '幻影續存', 3, { charmGhostDurAdd: 0.5 }, '幻影作戰時間 6 秒 → 6.5 / 7.0 / 7.5 秒（每塔上限 3 隻不變）', { tables: { charmGhostDurAdd: [0.5, 1.0, 1.5] } }),
        N('charm_d3', 'd', 3, '👑', '亡魂交接', 1, { charmGhostPop: 1 }, '幻影消失時，對最近敵人造成一次 40% 精神傷害（不增幻影數）'),
      ],
    },
  },

  miner: {
    a: [
      N('miner_a1', 'a', 1, '💰', '穩定班表', 3, { minerFlatGold: 2 }, '每波結算固定額外 +2 / +4 / +6 金幣（固定小額不乘%）', { table: [2, 4, 6] }),
      N('miner_a2', 'a', 2, '🧭', '勘探標記', 3, { oreRadius: 0.4 }, '金礦偵測範圍 +0.4 / +0.8 / +1.2 格', { table: [0.4, 0.8, 1.2] }),
      N('miner_a3', 'a', 3, '🧱', '礦脈副產', 3, { floorChance: 0.03 }, '地板建材掉率 +3% / +6% / +9%（每波最多多 1 塊）', { table: [0.03, 0.06, 0.09] }),
    ],
    b: {
      branchName: '建材精煉', role: '穩定地板',
      nodes: [
        N('miner_b1', 'b', 1, '🔓', '解鎖 建材精煉', 1, { unlockBranch: 'b' }, '解鎖局內分支【建材精煉】：金礦旁 80% 掉 +2 地板，無金礦也有 25% 掉 +1 地板'),
        N('miner_b2', 'b', 2, '⚡', '精煉提純', 3, { minerNoOreFloorAdd: 0.05 }, '無金礦產地板機率 25% → 30% / 35% / 40%（每波最多多 1 塊）', { tables: { minerNoOreFloorAdd: [0.05, 0.10, 0.15] } }),
        N('miner_b3', 'b', 3, '👑', '建材箱', 1, { minerFloorCrate: 1 }, '每 4 波固定獲得 2 塊地板（固定數量，不隨機）'),
      ],
    },
    c: {
      branchName: '賞金雷射鑽', role: '採礦兼輸出',
      nodes: [
        N('miner_c1', 'c', 1, '🔓', '解鎖 賞金雷射鑽', 1, { unlockBranch: 'c' }, '解鎖局內分支【賞金雷射鑽】：被動產金略降，改主動發射雷射切割敵人並噴金幣'),
        N('miner_c2', 'c', 2, '⚡', '雷射切割', 3, { minerLaserDmgPct: 0.08 }, '雷射傷害 +8% / +14% / +20%（噴金受單波上限）', { tables: { minerLaserDmgPct: [0.08, 0.14, 0.20] } }),
        N('miner_c3', 'c', 3, '👑', '雷射結算', 1, { minerLaserSettle: 1 }, '每波結束若雷射有命中敵人，額外 +6 金（雷射額外金每座上限 12 金/波，全隊挖礦科技上限 24 金/波）'),
      ],
    },
    d: {
      branchName: '淘金賭場', role: '波末大獎',
      nodes: [
        N('miner_d1', 'd', 1, '🔓', '解鎖 淘金賭場', 1, { unlockBranch: 'd' }, '解鎖局內分支【淘金賭場】：波末幸運開礦，機率觸發 2.5× 金幣大獎或建材碎片'),
        N('miner_d2', 'd', 2, '⚡', '幸運加碼', 3, { minerJackpotAdd: 0.03 }, '大獎觸發機率 +3% / +5% / +7%（倍率 2.5× 不變，每波限 1 次）', { tables: { minerJackpotAdd: [0.03, 0.05, 0.07] } }),
        N('miner_d3', 'd', 3, '👑', '保底開礦', 1, { minerPityGold: 1 }, '連續 3 波未中大獎時，第 4 波固定 +10 金（全隊挖礦科技上限 24 金/波）'),
      ],
    },
  },
};

export function allTowerTechNodes(towerType) {
  const tr = TOWER_TECH_TREES[towerType];
  if (!tr) return [];
  return [...tr.a, ...tr.b.nodes, ...tr.c.nodes, ...tr.d.nodes];
}

export function findTowerTechNode(towerType, nodeId) {
  return allTowerTechNodes(towerType).find((n) => n.id === nodeId) || null;
}

export function hasLegacyTowerTechNodes(towerType, rawNodes) {
  if (!rawNodes || typeof rawNodes !== 'object') return false;
  const valid = new Set(allTowerTechNodes(towerType).map((n) => n.id));
  for (const [k, v] of Object.entries(rawNodes)) {
    if ((Number(v) || 0) > 0 && !valid.has(k)) return true;
  }
  return false;
}

// 取得該塔目前星盤解鎖的 B/C/D 特色分支（最多 2 條）
export function getUnlockedFeatureBranches(towerType, rawNodes) {
  const tr = TOWER_TECH_TREES[towerType];
  if (!tr || !rawNodes || typeof rawNodes !== 'object') return [];
  const out = [];
  for (const ln of ['b', 'c', 'd']) {
    const id1 = tr[ln].nodes[0].id;
    if ((Math.floor(Number(rawNodes[id1]) || 0)) >= 1) {
      out.push(ln);
      if (out.length >= TOWER_TECH_MAX_BRANCHES) break;
    }
  }
  return out;
}

// 局內升級分支清單：星盤解鎖的 B/C/D（最多 2 條）；不足 2 條時自動補上 'a'（基礎強化原版型態）
export function getTowerInGameBranchChoices(towerType, rawNodes) {
  const nodes = sanitizeTowerTechNodes(towerType, rawNodes);
  const unlocked = getUnlockedFeatureBranches(towerType, nodes);
  if (unlocked.length >= 2) return unlocked.slice(0, 2);
  if (unlocked.length === 1) return ['a', unlocked[0]];
  return ['a'];
}

export function sanitizeTowerTechNodes(towerType, rawNodes) {
  const tr = TOWER_TECH_TREES[towerType];
  if (!tr || !rawNodes || typeof rawNodes !== 'object') return {};
  const out = {};
  // A 線常駐
  for (const n of tr.a) {
    const r = Math.max(0, Math.min(n.maxRank, Math.floor(Number(rawNodes[n.id]) || 0)));
    if (r > 0) out[n.id] = r;
  }
  // B/C/D 最多 2 條解鎖，且嚴格檢查前置
  let unlockedCount = 0;
  for (const ln of ['b', 'c', 'd']) {
    const [n1, n2, n3] = tr[ln].nodes;
    const r1 = Math.max(0, Math.min(n1.maxRank, Math.floor(Number(rawNodes[n1.id]) || 0)));
    if (r1 >= 1 && unlockedCount < TOWER_TECH_MAX_BRANCHES) {
      out[n1.id] = 1;
      unlockedCount++;
      const r2 = Math.max(0, Math.min(n2.maxRank, Math.floor(Number(rawNodes[n2.id]) || 0)));
      if (r2 > 0) {
        out[n2.id] = r2;
        const r3 = Math.max(0, Math.min(n3.maxRank, Math.floor(Number(rawNodes[n3.id]) || 0)));
        if (r3 > 0) out[n3.id] = r3;
      }
    }
  }
  return out;
}

export function towerTechSpentCost(towerType, rawNodes) {
  const nodes = sanitizeTowerTechNodes(towerType, rawNodes);
  let sum = 0;
  for (const n of allTowerTechNodes(towerType)) sum += (nodes[n.id] || 0);
  return sum;
}

export function towerTechTierInvested(towerType, rawNodes, tier) {
  const nodes = sanitizeTowerTechNodes(towerType, rawNodes);
  let sum = 0;
  for (const n of allTowerTechNodes(towerType)) if (n.tier === tier) sum += (nodes[n.id] || 0);
  return sum;
}

export function towerTechNodeMaterialCost(node, nextRank = 1, smithDiscount = 0) {
  const disc = Math.max(0, Math.min(0.4, Number(smithDiscount) || 0));
  const idx = Math.max(0, Math.floor(nextRank) - 1);
  let key = 'tree_dew';
  let base = 2;
  if (node.line === 'a') {
    key = 'tree_dew';
    base = TOWER_TECH_MAT_COST.a[idx] ?? 5;
  } else if (node.step === 1) {
    key = 'tree_dew';
    base = TOWER_TECH_MAT_COST.unlock[0];
  } else if (node.step === 2) {
    key = 'refine_dust';
    base = TOWER_TECH_MAT_COST.boost[idx] ?? 6;
  } else {
    key = 'lord_essence';
    base = TOWER_TECH_MAT_COST.ultimate[0];
  }
  return { key, amount: Math.max(1, Math.round(base * (1 - disc))) };
}

export function towerTechRefundMaterials(towerType, rawNodes, spentMaterials = null) {
  const out = { tree_dew: 0, refine_dust: 0, lord_essence: 0 };
  if (spentMaterials && typeof spentMaterials === 'object') {
    let any = false;
    for (const k of Object.keys(out)) {
      const v = Math.max(0, Math.floor(Number(spentMaterials[k]) || 0));
      if (v > 0) { out[k] = v; any = true; }
    }
    if (any) return out;
  }
  // 相容舊存檔（若沒有 spentMaterials，依舊節點或新節點估算退還）
  if (hasLegacyTowerTechNodes(towerType, rawNodes)) {
    for (const [k, v] of Object.entries(rawNodes || {})) {
      const r = Math.max(0, Math.floor(Number(v) || 0));
      if (!r) continue;
      if (/_t3$/.test(k)) out.lord_essence += 2 * r;
      else if (/_t2/.test(k)) { for (let i = 0; i < r; i++) out.refine_dust += [2, 4, 6][i] || 6; }
      else { for (let i = 0; i < r; i++) out.tree_dew += [2, 3, 5][i] || 5; }
    }
    return out;
  }
  const nodes = sanitizeTowerTechNodes(towerType, rawNodes);
  for (const n of allTowerTechNodes(towerType)) {
    const r = nodes[n.id] || 0;
    for (let lv = 1; lv <= r; lv++) {
      const c = towerTechNodeMaterialCost(n, lv, 0);
      out[c.key] = (out[c.key] || 0) + c.amount;
    }
  }
  return out;
}

// 4 向星盤純材料升級檢查
export function checkTowerTechMaterialUpgrade(towerType, rawNodes, nodeId, opts = {}) {
  const tr = TOWER_TECH_TREES[towerType];
  if (!tr) return { ok: false, reason: '未知的防禦塔' };
  const node = findTowerTechNode(towerType, nodeId);
  if (!node) return { ok: false, reason: '未知的科技節點' };
  const nodes = sanitizeTowerTechNodes(towerType, rawNodes);
  const cur = nodes[nodeId] || 0;
  if (cur >= node.maxRank) return { ok: false, code: 'max', reason: '此節點已達滿級' };

  const unlocked = getUnlockedFeatureBranches(towerType, nodes);
  if (node.line !== 'a') {
    const lineNodes = tr[node.line].nodes;
    if (node.step === 1) {
      if (unlocked.length >= TOWER_TECH_MAX_BRANCHES && !unlocked.includes(node.line)) {
        const names = unlocked.map((l) => tr[l].branchName).join('、');
        return {
          ok: false,
          code: 'branch_cap',
          reason: '此塔已解鎖 ' + TOWER_TECH_MAX_BRANCHES + ' 條特色分支（' + names + '），最多同時解鎖 2 條！請先點擊「↺ 免費重置」退還 100% 素材後再重選',
        };
      }
    } else if (node.step === 2) {
      if ((nodes[lineNodes[0].id] || 0) < 1) {
        return { ok: false, code: 'prereq', reason: '請先點亮第 1 格【解鎖 ' + tr[node.line].branchName + '】' };
      }
    } else if (node.step === 3) {
      if ((nodes[lineNodes[1].id] || 0) < 1) {
        return { ok: false, code: 'prereq', reason: '請先投入至少 1 級【' + lineNodes[1].name + '】' };
      }
    }
  }

  const materials = opts.materials || {};
  const smithDiscount = Number(opts.smithDiscount) || 0;
  const nextRank = cur + 1;
  const cost = towerTechNodeMaterialCost(node, nextRank, smithDiscount);
  const have = Math.max(0, Math.floor(Number(materials[cost.key]) || 0));
  if (have < cost.amount) {
    const label = cost.key === 'tree_dew' ? '💧 生命樹露' : cost.key === 'refine_dust' ? '✨ 精煉微塵' : '👑 領主精魄';
    return { ok: false, code: 'material', reason: label + '不足（需要 ' + cost.amount + '，目前 ' + have + '）', cost };
  }
  return { ok: true, node, nextRank, cost };
}

// 舊函式相容別名
export function checkTowerTechUpgrade(towerType, rawNodes, nodeId, opts = {}) {
  return checkTowerTechMaterialUpgrade(towerType, rawNodes, nodeId, opts);
}

// 讀取某節點在 rank 級的每個屬性值（支援 table / tables 漸進表）
function nodeValuesAtRank(n, rank) {
  const vals = {};
  if (!n || rank <= 0 || !n.per) return vals;
  const idx = Math.min(n.maxRank, rank) - 1;
  const keys = Object.keys(n.per);
  for (const k of keys) {
    if (k === 'unlockBranch') continue;
    if (n.tables && Array.isArray(n.tables[k])) {
      vals[k] = n.tables[k][Math.min(idx, n.tables[k].length - 1)] || 0;
    } else if (Array.isArray(n.table) && keys.length === 1) {
      vals[k] = n.table[Math.min(idx, n.table.length - 1)] || 0;
    } else {
      vals[k] = n.per[k] * rank;
    }
  }
  return vals;
}

// 計算該塔專屬 4 向星盤加成（A 線掛在根物件永久生效；B/C/D 線掛在 b.br[line]，只對局內選中該分支的塔生效）
export function computeTowerPersonalTechBonus(towerType, rawNodes) {
  const b = {
    active: false,
    unlockedBranches: [],
    dmg: 0, rate: 0, range: 0, crit: 0, critDmg: 0, splash: 0, splashDmg: 0,
    slowDur: 0, slowBonus: 0, burnDmg: 0, burnDur: 0, charmDur: 0,
    soldierHp: 0, soldierDmg: 0, soldierThorns: 0, heroRespawnRed: 0,
    auraDmg: 0, auraRate: 0, auraRadius: 0, mineGold: 0,
    buildCostDisc: 0, refundBonus: 0, skyFlightRed: 0, teslaLastChainDmg: 0, allyDurPct: 0,
    br: { b: {}, c: {}, d: {} },
    keystones: [],
  };
  const tr = TOWER_TECH_TREES[towerType];
  if (!tr) return b;
  const nodes = sanitizeTowerTechNodes(towerType, rawNodes);
  b.unlockedBranches = getUnlockedFeatureBranches(towerType, nodes);

  for (const n of tr.a) {
    const r = nodes[n.id] || 0;
    if (r <= 0) continue;
    b.active = true;
    const vals = nodeValuesAtRank(n, r);
    for (const [k, v] of Object.entries(vals)) b[k] = (b[k] || 0) + v;
  }

  for (const lk of ['b', 'c', 'd']) {
    const lineObj = tr[lk];
    if (!lineObj) continue;
    const [uNode, boostNode, ultNode] = lineObj.nodes;
    if ((nodes[uNode.id] || 0) < 1) continue;
    b.active = true;
    const target = b.br[lk];
    for (const n of [boostNode, ultNode]) {
      const r = nodes[n.id] || 0;
      if (r <= 0) continue;
      const vals = nodeValuesAtRank(n, r);
      for (const [k, v] of Object.entries(vals)) target[k] = (target[k] || 0) + v;
      if (n.step === 3 && r >= 1) b.keystones.push(n.name);
    }
  }
  return b;
}

const STAT_LABELS = {
  dmg: (v) => '傷害 +' + Math.round(v * 100) + '%',
  rate: (v) => '攻速 +' + Math.round(v * 100) + '%',
  range: (v) => '射程 +' + Math.round(v * 100) + '%',
  crit: (v) => '暴擊 +' + Math.round(v * 100) + '%',
  critDmg: (v) => '暴傷 +' + Math.round(v * 100) + '%',
  splash: (v) => '濺射半徑 +' + Math.round(v * 100) + '%',
  splashDmg: (v) => '濺射傷害 +' + Math.round(v * 100) + '%',
  slowDur: (v) => '緩速時長 +' + (+v.toFixed(2)) + 's',
  burnDmg: (v) => '灼燒傷 +' + Math.round(v * 100) + '%',
  burnDur: (v) => '灼燒時長 +' + (+v.toFixed(2)) + 's',
  charmDur: (v) => '迷惑時長 +' + (+v.toFixed(2)) + 's',
  soldierHp: (v) => '血量 +' + Math.round(v * 100) + '%',
  soldierDmg: (v) => '攻擊 +' + Math.round(v * 100) + '%',
  soldierThorns: (v) => '反傷 +' + Math.round(v * 100) + '%',
  heroRespawnRed: (v) => '重生縮短 ' + Math.round(v * 100) + '%',
  auraDmg: (v) => '光環增傷 +' + Math.round(v * 100) + '%',
  auraRate: (v) => '光環攻速 +' + Math.round(v * 100) + '%',
  auraRadius: (v) => '光環半徑 +' + Math.round(v * 100) + '%',
  mineGold: (v) => '產金 +' + Math.round(v * 100) + '%',
  buildCostDisc: (v) => '建費 -' + Math.round(v * 100) + '%',
  refundBonus: (v) => '拆塔返金 +' + Math.round(v * 100) + '%',
  skyFlightRed: (v) => '落彈時間 -' + Math.round(v * 100) + '%',
  teslaLastChainDmg: (v) => '末跳傷害 +' + Math.round(v * 100) + '%',
  allyDurPct: (v) => '盟友存續 +' + Math.round(v * 100) + '%',
};

export function describeTowerPersonalTech(b, onlyLine = null) {
  if (!b || !b.active) return [];
  const list = [];
  if (!onlyLine || onlyLine === 'a') {
    for (const [k, fmt] of Object.entries(STAT_LABELS)) {
      if (b[k] > 0) list.push(fmt(b[k]));
    }
  }
  if (!onlyLine && Array.isArray(b.unlockedBranches) && b.unlockedBranches.length) {
    list.push('已解鎖分支 ' + b.unlockedBranches.map((l) => l.toUpperCase()).join(' / '));
  }
  if (Array.isArray(b.keystones)) {
    for (const ks of b.keystones) if (!onlyLine) list.push('👑 ' + ks);
  }
  return list;
}

export function towerTechSummaryTitle(b) {
  if (!b || !b.active) return '';
  if (b.keystones && b.keystones.length) return b.keystones.join(' · ');
  if (b.unlockedBranches && b.unlockedBranches.length) return '已解鎖 ' + b.unlockedBranches.map((l) => l.toUpperCase()).join('＋');
  return 'A 線常駐強化';
}
