// 第 7 批：無盡模式三難度（普通／噩夢／深淵）＋ 無盡戰鬥詞綴（伺服器與客戶端共用）
export const ENDLESS_DIFFICULTY_IDS = ['normal', 'nightmare', 'abyss'];

export const ENDLESS_DIFFICULTIES = {
  normal: {
    id: 'normal', label: '普通', icon: '🌱', hpMult: 1.0, dmgMult: 1.0, affixCount: 0, dropMult: 1.0, marketCoinBonus: 0,
    desc: '基準無盡怪物強度，不會出現週期詞綴，掉落倍率 1.0×',
  },
  nightmare: {
    id: 'nightmare', label: '噩夢', icon: '😈', hpMult: 1.25, dmgMult: 1.18, affixCount: 1, dropMult: 1.5, marketCoinBonus: 10,
    desc: '怪物血量 ×1.25、攻擊 ×1.18；第 5、10、15… 波各隨機 1 個戰鬥詞綴；種族魔核與材料掉落 ×1.5',
  },
  abyss: {
    id: 'abyss', label: '深淵', icon: '🕳️', hpMult: 1.55, dmgMult: 1.35, affixCount: 2, dropMult: 2.2, marketCoinBonus: 25,
    desc: '怪物血量 ×1.55、攻擊 ×1.35；第 5、10、15… 波各隨機 2 個不同戰鬥詞綴；種族魔核與 Boss 飾品掉落 ×2.2',
  },
};

export function normalizeEndlessDifficulty(id) {
  return ENDLESS_DIFFICULTY_IDS.includes(id) ? id : 'normal';
}
export function endlessDifficultyDef(id) {
  return ENDLESS_DIFFICULTIES[normalizeEndlessDifficulty(id)];
}

export const ENDLESS_AFFIX_INTERVAL = 5;

export const ENDLESS_AFFIXES = {
  swift_march:    { id: 'swift_march', icon: '💨', name: '迅捷行軍', desc: '怪物移動速度 +18%', speedMult: 1.18 },
  steel_shell:    { id: 'steel_shell', icon: '🛡️', name: '鋼鐵外殼', desc: '怪物血量 +25%', hpMult: 1.25 },
  berserk_raid:   { id: 'berserk_raid', icon: '😡', name: '狂暴突襲', desc: '怪物攻擊 +20%', dmgMult: 1.20 },
  astral_ward:    { id: 'astral_ward', icon: '🔮', name: '一次性星界護罩', desc: '怪物進場附帶 20% 血量的一次性護盾（打破後永不恢復）', shieldPct: 0.20 },
  elite_tide:     { id: 'elite_tide', icon: '⭐', name: '菁英潮', desc: '菁英怪出現比例提高 +20%', eliteBonus: 0.20 },
  heavy_armor:    { id: 'heavy_armor', icon: '🛡️', name: '重甲行進', desc: '怪物額外減傷 12%', armorBonus: 0.12 },
  elemental_haste:{ id: 'elemental_haste', icon: '⚡', name: '元素加速', desc: '怪物技能冷卻縮短 25%', cdMult: 0.75 },
};
export const ENDLESS_AFFIX_IDS = Object.keys(ENDLESS_AFFIXES);

export function publicEndlessAffix(id) {
  const a = ENDLESS_AFFIXES[id];
  return a ? { id: a.id, icon: a.icon, name: a.name, desc: a.desc } : null;
}

// 合併目前生效詞綴的倍率
export function combineEndlessAffixes(ids) {
  const out = { speedMult: 1, hpMult: 1, dmgMult: 1, shieldPct: 0, eliteBonus: 0, armorBonus: 0, cdMult: 1 };
  for (const id of Array.isArray(ids) ? ids : []) {
    const a = ENDLESS_AFFIXES[id];
    if (!a) continue;
    if (a.speedMult) out.speedMult *= a.speedMult;
    if (a.hpMult) out.hpMult *= a.hpMult;
    if (a.dmgMult) out.dmgMult *= a.dmgMult;
    if (a.shieldPct) out.shieldPct = Math.max(out.shieldPct, a.shieldPct);
    if (a.eliteBonus) out.eliteBonus += a.eliteBonus;
    if (a.armorBonus) out.armorBonus += a.armorBonus;
    if (a.cdMult) out.cdMult *= a.cdMult;
  }
  return out;
}

// 從詞綴池中抽出 count 個「不同」詞綴
export function rollEndlessAffixes(count, rng = Math.random, exclude = []) {
  const pool = ENDLESS_AFFIX_IDS.filter((id) => !exclude.includes(id));
  const out = [];
  const n = Math.max(0, Math.min(pool.length, Math.floor(count) || 0));
  while (out.length < n && pool.length) {
    const i = Math.floor(rng() * pool.length);
    out.push(pool.splice(i, 1)[0]);
  }
  return out;
}

export function isEndlessAffixWave(w) {
  const n = Math.floor(Number(w) || 0);
  return n >= ENDLESS_AFFIX_INTERVAL && n % ENDLESS_AFFIX_INTERVAL === 0;
}
