// ☁️🔥 天空怪物塔／熔岩煉獄塔：怪物塔類型與 20 種新怪物定義（伺服器與前端共用）
export const SPAWNER_TYPES = {
  void: { id: 'void', icon: '🔮', name: '原版怪物水晶', short: '原版水晶', color: '#ff5252' },
  sky: { id: 'sky', icon: '☁️', name: '天空怪物塔', short: '天空塔', color: '#7dd3fc' },
  magma: { id: 'magma', icon: '🔥', name: '熔岩煉獄塔', short: '熔岩塔', color: '#fb923c' },
};
export const SPAWNER_TYPE_IDS = ['void', 'sky', 'magma'];

// faction: 'sky' | 'magma'；hover: 懸浮離地高度；curseImmune: 免疫地面詛咒沼澤緩速
export const NEW_MOB_TYPES = {
  // ---------- ☁️ 天空怪物塔 ----------
  sky_wisp: { faction: 'sky', name: '雲靈小精', hp: 20, speed: 4.0, gold: 7, coreDmg: 1, hover: 0.55, curseImmune: true, tier: 0 },
  sky_harpy: { faction: 'sky', name: '疾風翼妖', hp: 24, speed: 4.4, gold: 9, coreDmg: 1, hover: 0.7, curseImmune: true, tier: 0 },
  sky_aegis: { faction: 'sky', name: '風盾天衛', hp: 48, speed: 2.5, gold: 15, coreDmg: 2, hover: 0.45, curseImmune: true, shieldPct: 0.4, shieldRegen: true, tier: 1 },
  sky_zephyr: { faction: 'sky', name: '氣流術師', hp: 40, speed: 2.7, gold: 14, coreDmg: 1, hover: 0.6, curseImmune: true, tier: 1 },
  sky_glider: { faction: 'sky', name: '雲翼滑翔兵', hp: 38, speed: 3.1, gold: 13, coreDmg: 1, hover: 0.6, curseImmune: true, tier: 1 },
  sky_valkyrie: { faction: 'sky', name: '蒼穹女武神', hp: 92, speed: 2.9, gold: 24, coreDmg: 2, hover: 0.6, curseImmune: true, elite: true, tier: 2 },
  sky_stormbird: { faction: 'sky', name: '雷雲巨鷹', hp: 120, speed: 2.3, gold: 26, coreDmg: 3, hover: 0.9, curseImmune: true, slowImmune: true, elite: true, tier: 2 },
  sky_cloudwhale: { faction: 'sky', name: '浮空雲鯨', hp: 260, speed: 1.15, gold: 38, coreDmg: 4, hover: 0.8, curseImmune: true, elite: true, tier: 3 },
  sky_seraph: { faction: 'sky', name: '熾翼聖衛', hp: 76, speed: 2.1, gold: 22, coreDmg: 2, hover: 0.7, curseImmune: true, tier: 2 },
  sky_boss_sovereign: { faction: 'sky', name: '蒼穹翼皇', hp: 0, speed: 1.05, gold: 0, coreDmg: 5, hover: 0.6, curseImmune: true, boss: true, tier: 9 },
  // ---------- 🔥 熔岩煉獄塔 ----------
  magma_spark: { faction: 'magma', name: '火星小鬼', codexId: 'magma_imp（火星小鬼）', hp: 20, speed: 4.2, gold: 7, coreDmg: 1, burnImmune: true, tier: 0 },
  magma_slime: { faction: 'magma', name: '熔岩史萊姆', hp: 52, speed: 2.2, gold: 12, coreDmg: 1, burnImmune: true, split: true, tier: 0 },
  magma_bit: { faction: 'magma', name: '小型熔岩渣', hp: 16, speed: 3.2, gold: 3, coreDmg: 1, burnImmune: true, child: true, tier: 0 },
  magma_bomber: { faction: 'magma', name: '炎爆自爆怪', hp: 34, speed: 3.8, gold: 12, coreDmg: 2, burnImmune: true, tier: 1 },
  magma_hound: { faction: 'magma', name: '煉獄烈犬', hp: 36, speed: 4.3, gold: 13, coreDmg: 1, burnImmune: true, tier: 1 },
  magma_golem: { faction: 'magma', name: '黑曜岩巨像', hp: 150, speed: 1.25, gold: 28, coreDmg: 3, burnImmune: true, armor: 0.4, tier: 2 },
  magma_pyro: { faction: 'magma', name: '灰燼炎術師', hp: 50, speed: 2.4, gold: 16, coreDmg: 1, burnImmune: true, tier: 1 },
  magma_drake: { faction: 'magma', name: '炎鱗幼龍', hp: 125, speed: 2.6, gold: 28, coreDmg: 3, burnImmune: true, elite: true, tier: 2 },
  magma_juggernaut: { faction: 'magma', name: '熔核衝撞者', hp: 150, speed: 1.7, gold: 30, coreDmg: 3, burnImmune: true, armor: 0.15, elite: true, tier: 3 },
  magma_warden: { faction: 'magma', name: '焦炎護法', hp: 200, speed: 1.6, gold: 34, coreDmg: 4, burnImmune: true, armor: 0.2, elite: true, tier: 3 },
  magma_boss_overlord: { faction: 'magma', name: '煉獄熔岩霸主', hp: 0, speed: 0.95, gold: 0, coreDmg: 5, burnImmune: true, boss: true, tier: 9 },
};
export const NEW_MOB_KINDS = Object.keys(NEW_MOB_TYPES);
export const SKY_MOB_KINDS = NEW_MOB_KINDS.filter((k) => NEW_MOB_TYPES[k].faction === 'sky');
export const MAGMA_MOB_KINDS = NEW_MOB_KINDS.filter((k) => NEW_MOB_TYPES[k].faction === 'magma');
export const isSkyMob = (k) => !!NEW_MOB_TYPES[k] && NEW_MOB_TYPES[k].faction === 'sky';
export const isMagmaMob = (k) => !!NEW_MOB_TYPES[k] && NEW_MOB_TYPES[k].faction === 'magma';
export const isNewMob = (k) => !!NEW_MOB_TYPES[k];
export const isNewBossKind = (k) => k === 'sky_boss_sovereign' || k === 'magma_boss_overlord';

// 依波數決定該血統可出現的怪物池（後期逐步加入菁英）
export function lineagePool(faction, wave) {
  const w = Math.max(1, wave || 1);
  if (faction === 'sky') {
    const pool = [['sky_wisp', 3], ['sky_harpy', 3]];
    if (w >= 2) pool.push(['sky_glider', 2], ['sky_aegis', 2]);
    if (w >= 3) pool.push(['sky_zephyr', 2]);
    if (w >= 4) pool.push(['sky_valkyrie', 2]);
    if (w >= 5) pool.push(['sky_stormbird', 1]);
    if (w >= 6) pool.push(['sky_seraph', 1]);
    if (w >= 7) pool.push(['sky_cloudwhale', 1]);
    return pool;
  }
  const pool = [['magma_spark', 4], ['magma_slime', 3]];
  if (w >= 2) pool.push(['magma_bomber', 2], ['magma_hound', 2]);
  if (w >= 3) pool.push(['magma_pyro', 2]);
  if (w >= 4) pool.push(['magma_golem', 2]);
  if (w >= 5) pool.push(['magma_drake', 2]);
  if (w >= 6) pool.push(['magma_juggernaut', 1]);
  if (w >= 7) pool.push(['magma_warden', 1]);
  return pool;
}
export function pickLineageKind(faction, wave, rnd = Math.random) {
  const pool = lineagePool(faction, wave);
  const total = pool.reduce((a, [, w]) => a + w, 0);
  let r = rnd() * total;
  for (const [k, w] of pool) { r -= w; if (r < 0) return k; }
  return pool[0][0];
}

// 圖鑑用：20 種新怪（不含分裂出的小型熔岩渣，但小型熔岩渣也一併列出）
export const NEW_MOB_CODEX = [
  { kind: 'sky_wisp', trait: '高速輕量的漂浮小怪，成群從天空怪物塔飄出，懸浮離地不受地面詛咒沼澤緩速。', skills: ['懸浮：免疫詛咒沼澤的地面緩速。'] },
  { kind: 'sky_harpy', trait: '張開雙翼俯衝的疾風翼妖，跑速極高但血量偏低，容易一口氣衝破薄弱防線。', skills: ['雙翼俯衝：移動速度 4.4，血量低。'] },
  { kind: 'sky_aegis', trait: '自帶再生風護盾的天空守衛，必須先擊破風盾才能傷到本體；脫離攻擊一段時間後風盾會重新凝聚。', skills: ['再生風護盾：出生自帶 40% 血量護盾，護盾被打破後 4.5 秒未受傷會重新生成。'] },
  { kind: 'sky_zephyr', trait: '操控氣流的術師，定時替周圍天空友軍附加短暫加速，讓整群空軍突然提速。', skills: ['氣流加速：每 5 秒讓半徑 5 格內的天空友軍移動速度 +35%，持續 2.5 秒。'] },
  { kind: 'sky_glider', trait: '受到傷害時會側身滑翔閃避，並短暫向前滑行突進，單體慢速攻擊容易被牠晃掉。', skills: ['滑翔閃避：受到傷害時有 35% 機率完全閃避（冷卻 2.2 秒），閃避或受擊後滑行突進 1 秒（速度 +60%）。'] },
  { kind: 'sky_valkyrie', trait: '高攻速的天空菁英戰士，越接近主堡核心衝得越快，突破核心時造成較高傷害。', skills: ['蒼穹衝刺：行進超過路程 65% 後移動速度 +30%。', '突破核心造成 2 點傷害。'] },
  { kind: 'sky_stormbird', trait: '體型巨大的雷雲巨鷹，身上纏繞雷電，完全免疫減速效果。', skills: ['雷霆之軀：免疫所有減速（仍可被凍結／定身）。'] },
  { kind: 'sky_cloudwhale', trait: '超厚血量的空軍重坦，移動緩慢但極難擊殺，需要集中火力。', skills: ['雲鯨厚皮：基礎血量 260，移動速度僅 1.15。'] },
  { kind: 'sky_seraph', trait: '定時為周圍空軍回復少量血量，若友軍帶有風盾也會一併補充護盾。', skills: ['聖光治癒：每 4 秒回復半徑 5 格內天空友軍 6% 最大血量，並補充護盾。'] },
  { kind: 'sky_boss_sovereign', trait: '天空怪物塔專屬 Boss，巨型多翼搭配金色光環，週期性釋放護盾並召喚雲靈小精。', skills: ['翼皇護盾：每 9 秒獲得 12% 最大血量的護盾。', '召喚雲靈：每 9 秒召喚 3 隻雲靈小精。'] },
  { kind: 'magma_spark', trait: '成群快速衝鋒的熔岩小怪，免疫燃燒。', skills: ['焰體免疫：免疫燃燒持續傷害。'] },
  { kind: 'magma_slime', trait: '死亡時會分裂成 2 隻小型熔岩渣繼續往核心衝，清怪時要記得補刀。', skills: ['熔岩分裂：死亡時分裂成 2 隻小型熔岩渣。'] },
  { kind: 'magma_bit', trait: '熔岩史萊姆分裂出的小型熔岩渣，體型小、速度快。', skills: ['由熔岩史萊姆分裂而生。'] },
  { kind: 'magma_bomber', trait: '背上揹著發光火球的自爆怪，移動速度快，死亡或抵達核心時會引爆並產生震盪衝擊波。', skills: ['炎爆：死亡／抵達核心時爆炸，產生震盪視覺衝擊。'] },
  { kind: 'magma_hound', trait: '高速燃燒的四足獵犬，會週期性閃紅光向前衝刺。', skills: ['烈焰衝刺：每 4 秒衝刺 1.2 秒，移動速度 +80%。'] },
  { kind: 'magma_golem', trait: '黑曜石重甲的巨型坦克，擁有 40% 高護甲減傷。', skills: ['黑曜重甲：受到傷害減少 40%（減速／凍結／標記時減半）。'] },
  { kind: 'magma_pyro', trait: '週期性替周圍熔岩怪附加狂熱加速的灰燼術師。', skills: ['灰燼狂熱：每 5 秒讓半徑 5 格內的熔岩友軍移動速度 +35%，持續 2.5 秒。'] },
  { kind: 'magma_drake', trait: '帶火翼與火尾的中高階菁英幼龍，血量與速度兼具。', skills: ['炎鱗：菁英怪，突破核心造成 3 點傷害。'] },
  { kind: 'magma_juggernaut', trait: '血量低於 50% 時進入熔核暴走，全身發亮並大幅加速。', skills: ['熔核暴走：血量低於 50% 時移動速度 +70%。'] },
  { kind: 'magma_warden', trait: '高血量的護航主力，受到攻擊時會反彈火星。', skills: ['火星反彈：受擊時噴出火星特效。', '焦炎護甲：受到傷害減少 20%。'] },
  { kind: 'magma_boss_overlord', trait: '熔岩煉獄塔專屬 Boss，巨型火山角魔搭配雙火環，血量降到 66% 與 33% 時召喚火星小鬼並進入熔核加速。', skills: ['岩漿召喚：血量 66%／33% 時各召喚 4 隻火星小鬼。', '熔核加速：血量低於 66% 後移動速度 +25%，低於 33% 後 +50%。'] },
];
