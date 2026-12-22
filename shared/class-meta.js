// ==================== 🎭 職業外部成長（跨局永久）：職業等級／經驗、出征次數、武器造型、外部科技樹 ====================
// 前後端共用。每個職業各自維護 uses / xp / level / tech / weaponSkins / equippedWeaponSkin。
import { CLASS_IDS, DEFAULT_CLASS } from './world.js';

export const CLASS_META_MAX_LEVEL = 20;
// 累計 EXP：到達 Lv.L 所需 = 120(L-1) + 25(L-1)(L-2)（與防禦塔場外等級同節奏）
export function classMetaExpForLevel(level) {
  const lv = Math.max(1, Math.min(CLASS_META_MAX_LEVEL, Math.floor(Number(level) || 1)));
  const n = lv - 1;
  return 120 * n + 25 * n * (n - 1);
}
export function classMetaLevelFromExp(exp) {
  const e = Math.max(0, Math.floor(Number(exp) || 0));
  let lv = 1;
  for (let i = 2; i <= CLASS_META_MAX_LEVEL; i++) { if (e >= classMetaExpForLevel(i)) lv = i; else break; }
  return lv;
}
export const CLASS_META_EXP_GAIN = { kill: 10, bossKill: 60, wave: 20, clear: 80, sortie: 15 };

// ---------- 武器造型 ----------
// source: default | milestone | diamond | bundle（預留禮包）
const SK = (id, cls, name, source, price, color, fx, extra = {}) => ({ id, cls, name, source, price, color, fx, bundleEligible: source === 'diamond', ...extra });
export const CLASS_WEAPON_SKINS = {
  swordsman: [
    SK('sw_default', 'swordsman', '能量巨劍', 'default', 0, '#f87171', { main: 0xff4d3d, inner: 0xfff7ed, accent: 0xfbbf24, spark: 0xff6b6b }),
    SK('sw_veteran', 'swordsman', '蒼藍老兵刃', 'milestone', 0, '#38bdf8', { main: 0x38bdf8, inner: 0xe0f2fe, accent: 0x93c5fd, spark: 0x60a5fa }, { milestone: { uses: 3, level: 3 }, milestoneText: '出征 3 次或職業 Lv.3' }),
    SK('sw_emerald', 'swordsman', '翠玉龍牙劍', 'diamond', 80, '#34d399', { main: 0x34d399, inner: 0xecfdf5, accent: 0xa7f3d0, spark: 0x10b981 }),
    SK('sw_void', 'swordsman', '虛空紫焰刃', 'diamond', 150, '#a855f7', { main: 0xa855f7, inner: 0xf5d0fe, accent: 0xe879f9, spark: 0xc084fc }),
  ],
  shieldbearer: [
    SK('sh_default', 'shieldbearer', '能量巨盾', 'default', 0, '#38bdf8', { main: 0x67e8f9, inner: 0xfbbf24, accent: 0x38bdf8, spark: 0x67e8f9 }),
    SK('sh_veteran', 'shieldbearer', '青銅壁壘盾', 'milestone', 0, '#d97706', { main: 0xf59e0b, inner: 0xfde68a, accent: 0xb45309, spark: 0xfbbf24 }, { milestone: { uses: 3, level: 3 }, milestoneText: '出征 3 次或職業 Lv.3' }),
    SK('sh_rose', 'shieldbearer', '薔薇聖盾', 'diamond', 80, '#fb7185', { main: 0xfb7185, inner: 0xffe4e6, accent: 0xf472b6, spark: 0xfda4af }),
    SK('sh_abyss', 'shieldbearer', '深淵晶盾', 'diamond', 150, '#8b5cf6', { main: 0x8b5cf6, inner: 0xddd6fe, accent: 0x22d3ee, spark: 0xa78bfa }),
  ],
  engineer: [
    SK('en_default', 'engineer', '超頻脈衝扳手', 'default', 0, '#22d3ee', { main: 0x22d3ee, inner: 0x3b82f6, accent: 0x67e8f9, spark: 0x22d3ee }),
    SK('en_veteran', 'engineer', '黃銅工匠扳手', 'milestone', 0, '#eab308', { main: 0xfacc15, inner: 0xfef08a, accent: 0xf59e0b, spark: 0xfde047 }, { milestone: { uses: 3, level: 3 }, milestoneText: '出征 3 次或職業 Lv.3' }),
    SK('en_plasma', 'engineer', '電漿脈衝扳手', 'diamond', 80, '#e879f9', { main: 0xe879f9, inner: 0xf0abfc, accent: 0xa855f7, spark: 0xf5d0fe }),
    SK('en_star', 'engineer', '星核齒輪扳手', 'diamond', 150, '#fb923c', { main: 0xfb923c, inner: 0xfed7aa, accent: 0xf97316, spark: 0xfdba74 }),
  ],
};
export const CLASS_WEAPON_SKIN_MAP = Object.fromEntries(Object.values(CLASS_WEAPON_SKINS).flat().map((s) => [s.id, s]));
export const defaultWeaponSkinId = (cls) => (CLASS_WEAPON_SKINS[cls] || CLASS_WEAPON_SKINS[DEFAULT_CLASS])[0].id;
export function weaponSkinDef(cls, id) {
  const list = CLASS_WEAPON_SKINS[cls] || [];
  return list.find((s) => s.id === id) || list[0] || null;
}
export function milestoneMet(skin, entry) {
  if (!skin || skin.source !== 'milestone' || !skin.milestone) return false;
  const e = entry || {};
  return (e.uses || 0) >= skin.milestone.uses || classMetaLevelFromExp(e.xp || 0) >= skin.milestone.level;
}

// ---------- 外部科技樹：2 條流派 × 3 層 + 1 終極 = 7 節點 ----------
const N = (id, branch, tier, icon, name, maxRank, cost, per, desc) => ({ id, branch, tier, icon, name, maxRank, cost, per, desc });
export const CLASS_META_TECH_TREES = {
  swordsman: {
    aName: '🔥 烈焰劍聖', bName: '🌪️ 疾風連斬',
    a: [
      N('sw_a1', 'a', 1, '🗡️', '鋒銳劍刃', 3, 1, { dmg: 0.06 }, '斬擊傷害 +6% / 級'),
      N('sw_a2', 'a', 2, '💥', '致命劍心', 3, 1, { crit: 0.05 }, '斬擊暴擊率 +5% / 級（暴擊 ×1.6）'),
      N('sw_a3', 'a', 3, '🌊', '巨刃延展', 3, 1, { rangeAdd: 0.35, halfAngleAdd: 5 }, '揮砍距離 +0.35 格、扇形 +10° / 級'),
    ],
    b: [
      N('sw_b1', 'b', 1, '⚡', '迅捷連斬', 3, 1, { cdReduce: 0.06 }, '技能冷卻 -6% / 級'),
      N('sw_b2', 'b', 2, '❤️', '嗜血回春', 3, 1, { heal: 2 }, '命中敵人時回血 +2 HP / 級'),
      N('sw_b3', 'b', 3, '🩸', '鮮血狂熱', 3, 1, { dmg: 0.05, cdReduce: 0.04 }, '傷害 +5%、冷卻 -4% / 級'),
    ],
    ult: N('sw_ult', 'u', 4, '👑', '終極・劍聖降臨', 1, 2, { dmg: 0.18, crit: 0.1, cdReduce: 0.12 }, '傷害 +18%、暴擊率 +10%、冷卻 -12%'),
  },
  shieldbearer: {
    aName: '🏰 鋼鐵壁壘', bName: '💫 震盪守護',
    a: [
      N('sh_a1', 'a', 1, '🛡️', '鋼鐵體魄', 3, 1, { passiveReduce: 0.03 }, '受到的傷害永久 -3% / 級'),
      N('sh_a2', 'a', 2, '💠', '震盪擴張', 3, 1, { radiusAdd: 0.45 }, '盾擊力場半徑 +0.45 格 / 級'),
      N('sh_a3', 'a', 3, '⏳', '持久定身', 3, 1, { rootAdd: 0.4 }, '定身時間 +0.4 秒 / 級'),
    ],
    b: [
      N('sh_b1', 'b', 1, '⚡', '快速舉盾', 3, 1, { cdReduce: 0.06 }, '技能冷卻 -6% / 級'),
      N('sh_b2', 'b', 2, '🔰', '守護光盾', 3, 1, { shieldReduce: 0.06 }, '盾擊後 4 秒內減傷 +6% / 級'),
      N('sh_b3', 'b', 3, '💚', '壁壘回春', 3, 1, { heal: 3 }, '盾擊時自己與範圍內隊友回血 +3 HP / 級'),
    ],
    ult: N('sh_ult', 'u', 4, '👑', '終極・不動要塞', 1, 2, { passiveReduce: 0.08, radiusAdd: 0.8, rootAdd: 0.6 }, '受到傷害永久 -8%、力場半徑 +0.8 格、定身 +0.6 秒'),
  },
  engineer: {
    aName: '⚡ 超頻增幅', bName: '🔧 精密工程',
    a: [
      N('en_a1', 'a', 1, '⚡', '超頻增幅', 3, 1, { hasteAdd: 0.06 }, '超頻塔攻速加成 +6% / 級'),
      N('en_a2', 'a', 2, '📡', '廣域脈衝', 3, 1, { radiusAdd: 0.5 }, '脈衝半徑 +0.5 格 / 級'),
      N('en_a3', 'a', 3, '⏱️', '持久超頻', 3, 1, { durationAdd: 0.7 }, '超頻持續 +0.7 秒 / 級'),
    ],
    b: [
      N('en_b1', 'b', 1, '🔋', '快速充能', 3, 1, { cdReduce: 0.06 }, '技能冷卻 -6% / 級'),
      N('en_b2', 'b', 2, '🎯', '火力校準', 3, 1, { towerDmg: 0.05 }, '超頻期間塔攻擊力 +5% / 級'),
      N('en_b3', 'b', 3, '🛠️', '工程精通', 3, 1, { hasteAdd: 0.05, durationAdd: 0.4 }, '塔攻速加成 +5%、持續 +0.4 秒 / 級'),
    ],
    ult: N('en_ult', 'u', 4, '👑', '終極・全域超頻', 1, 2, { hasteAdd: 0.15, radiusAdd: 1, durationAdd: 2, towerDmg: 0.1 }, '塔攻速加成 +15%、半徑 +1 格、持續 +2 秒、塔攻擊力 +10%'),
  },
};
export function classMetaTechNodes(cls) {
  const t = CLASS_META_TECH_TREES[cls];
  return t ? [...t.a, ...t.b, t.ult] : [];
}
export function classMetaTechSpent(cls, tech) {
  let s = 0;
  for (const n of classMetaTechNodes(cls)) s += Math.max(0, Math.floor(Number(tech && tech[n.id]) || 0)) * n.cost;
  return s;
}
export function checkClassMetaTechUpgrade(cls, tech, nodeId, avail) {
  const nodes = classMetaTechNodes(cls);
  const n = nodes.find((x) => x.id === nodeId);
  if (!n) return { ok: false, reason: '未知的科技節點' };
  const t = tech || {};
  const r = Math.max(0, Math.floor(Number(t[n.id]) || 0));
  if (r >= n.maxRank) return { ok: false, reason: '「' + n.name + '」已達最高等級' };
  const tree = CLASS_META_TECH_TREES[cls];
  if (n.branch !== 'u' && n.tier > 1) {
    const prev = tree[n.branch][n.tier - 2];
    if (!(Math.floor(Number(t[prev.id]) || 0) >= 1)) return { ok: false, reason: '需先學習前一層「' + prev.name + '」' };
  }
  if (n.branch === 'u') {
    const t3 = (Math.floor(Number(t[tree.a[2].id]) || 0)) + (Math.floor(Number(t[tree.b[2].id]) || 0));
    if (t3 < 2) return { ok: false, reason: '需第 3 層累計投入 2 級（目前 ' + t3 + '）' };
  }
  if (avail < n.cost) return { ok: false, reason: '職業科技點不足（需要 ' + n.cost + ' 點）' };
  return { ok: true, nextRank: r + 1, node: n };
}
export function computeClassMetaBonus(cls, tech) {
  const out = { dmg: 0, crit: 0, rangeAdd: 0, halfAngleAdd: 0, cdReduce: 0, heal: 0, radiusAdd: 0, rootAdd: 0, passiveReduce: 0, shieldReduce: 0, hasteAdd: 0, durationAdd: 0, towerDmg: 0, active: false, points: 0 };
  const t = tech || {};
  for (const n of classMetaTechNodes(cls)) {
    const r = Math.max(0, Math.min(n.maxRank, Math.floor(Number(t[n.id]) || 0)));
    if (!r) continue;
    out.active = true; out.points += r;
    for (const [k, v] of Object.entries(n.per)) out[k] = +((out[k] || 0) + v * r).toFixed(4);
  }
  out.cdReduce = Math.min(0.6, out.cdReduce);
  out.passiveReduce = Math.min(0.5, out.passiveReduce);
  return out;
}

// ---------- 正規化（舊存檔自動補預設值） ----------
export function normalizeClassProgress(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  const out = {};
  for (const cls of CLASS_IDS) {
    const e = r[cls] && typeof r[cls] === 'object' ? r[cls] : {};
    const list = CLASS_WEAPON_SKINS[cls];
    const ids = list.map((s) => s.id);
    const def = list[0].id;
    const xp = Math.max(0, Math.floor(Number(e.xp) || 0));
    const uses = Math.max(0, Math.floor(Number(e.uses) || 0));
    const owned = [def];
    if (Array.isArray(e.weaponSkins)) for (const s of e.weaponSkins) if (ids.includes(s) && !owned.includes(s)) owned.push(s);
    const tech = {};
    if (e.tech && typeof e.tech === 'object') {
      for (const n of classMetaTechNodes(cls)) {
        const v = Math.max(0, Math.min(n.maxRank, Math.floor(Number(e.tech[n.id]) || 0)));
        if (v > 0) tech[n.id] = v;
      }
    }
    const eq = ids.includes(e.equippedWeaponSkin) && owned.includes(e.equippedWeaponSkin) ? e.equippedWeaponSkin : def;
    out[cls] = { uses, xp, level: classMetaLevelFromExp(xp), tech, weaponSkins: owned, equippedWeaponSkin: eq };
  }
  return out;
}
export function classMetaEntryInfo(cls, entry) {
  const e = entry || { xp: 0, uses: 0, tech: {}, weaponSkins: [], equippedWeaponSkin: defaultWeaponSkinId(cls) };
  const xp = Math.max(0, Math.floor(Number(e.xp) || 0));
  const level = classMetaLevelFromExp(xp);
  const base = classMetaExpForLevel(level);
  const maxLevel = level >= CLASS_META_MAX_LEVEL;
  const next = maxLevel ? base : classMetaExpForLevel(level + 1);
  const spent = classMetaTechSpent(cls, e.tech);
  const total = level - 1;
  return {
    uses: e.uses || 0, xp, level, curExp: maxLevel ? 0 : xp - base, nextExp: maxLevel ? 0 : next - base,
    pct: maxLevel ? 1 : Math.max(0, Math.min(1, (xp - base) / Math.max(1, next - base))), maxLevel,
    totalTechPoints: total, spentTechPoints: spent, availableTechPoints: Math.max(0, total - spent),
    tech: { ...(e.tech || {}) }, weaponSkins: [...(e.weaponSkins || [])], equippedWeaponSkin: e.equippedWeaponSkin || defaultWeaponSkinId(cls),
  };
}
