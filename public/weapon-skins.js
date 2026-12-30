// 《方塊小島》造型箱：3 款稀有武器造型的「造型覆寫參數」（預覽版，葡萄 2026-12-30）
// 只改外觀：武器模型配色／小配件、特效配色與形狀變體。不改粒子數量、時間、範圍與任何戰鬥數值。
// 特效覆寫以「原色 → 新色」對照表疊在現有 public/weapon-polish/*.json 上，沿用同一個粒子池與 InstancedMesh，不增加 draw call。

export const WEAPON_SKINS = {
  ws_bamboo_stick: {
    id: 'ws_bamboo_stick', name: '青竹・小木棒', weaponKey: 'wooden_stick', rarity: 'rare',
    model: {
      // 原色 → 新色
      recolor: {
        '6a3e1a': '3f6b34', // 握柄底
        '7a6850': '6f9a4a', // 握把纏繩 → 竹青
        '5e4e3c': '3d6b35', // 纏繩箍 → 竹節深綠
        'b87a3a': '8fbf5a', // 棒身 → 青竹
        'dca25c': 'c4e08a', // 棒身高光 → 嫩竹
        '8e5826': '4f7f3a', // 棒頭 → 竹節
        '3a200c': '2f5a28', // 側邊小結
      },
      // 造型小配件（單位：voxel，座標與 buildVoxelWeaponModel 相同）
      parts: [
        { size: [3.5, 3.5, 0.7], pos: [0, 0, 4.2], color: '4f7f3a' },   // 竹節
        { size: [3.5, 3.5, 0.7], pos: [0, 0, 7.2], color: '4f7f3a' },   // 竹節
        { size: [0.35, 1.1, 3.2], pos: [1.75, 0.2, 10.4], color: '6fae4e', rot: [0.0, 0.0, 0.35] }, // 小竹葉
        { size: [0.35, 1.1, 3.2], pos: [-1.75, 0.2, 10.4], color: '6fae4e', rot: [0.0, 0.0, -0.35] },
      ],
    },
    vfx: {
      colors: {
        e6c79a: '2f8f58', d2a866: '247d4b',               // 揮擊弧
        b87a3a: '1d6e43', dca25c: '2b8651', '8e5826': '175b38', // 木屑 → 竹屑
        '9ccc65': '399b61',                               // 葉片碎屑 → 嫩葉
        e0bd8a: '2b8651', c99a5b: '217748',               // 右鍵弧
        c9a36a: '247d4b',                                 // 四階地面環
        c2a27a: '2f8f58', a8875c: '247d4b',               // 四階塵土
        d8b27a: '2d8a53', e0c08c: '2f8f58',               // Q 三段圓環
      },
      // 形狀變體：只改外觀比例，不改數量與時間
      layers: {
        stick_attack_chips: { stretch: 2.2 },             // 竹葉狀細長碎屑
        stick_hit_chips: { stretch: 2.0 },
        stick_skill_hit_chips: { stretch: 2.0 },
        stick_ult_hit_chips: { stretch: 2.0 },
        stick_skill_arc: { innerRatio: 0.8 },             // 弧帶稍厚，讓竹青色更清楚
      },
    },
  },

  ws_ocean_sword: {
    id: 'ws_ocean_sword', name: '海藍・劍', weaponKey: 'dragon_sword', rarity: 'rare',
    model: {
      recolor: {
        '8a5a16': '1f5f8b', // 柄頭、劍脊 → 深海藍
        '5e3a0e': '2b4f6e', // 握柄
        d8a42a: '3f8fc4',  // 護手、劍身 → 海藍
        ffc040: '9fe3f0',  // 護手寶石 → 海沫
        f8dc6a: 'bfeaf5',  // 劍尖 → 浪白
        ffe88a: 'e3f7fb',  // 劍尖亮點
      },
      parts: [
        { size: [1.0, 1.7, 1.6], pos: [2.4, 0, 6.0], color: 'bfeaf5' },  // 波浪刃紋
        { size: [1.0, 1.7, 1.6], pos: [-2.4, 0, 9.0], color: 'bfeaf5' },
        { size: [1.0, 1.7, 1.6], pos: [2.4, 0, 12.0], color: 'bfeaf5' },
        { size: [1.0, 1.7, 1.6], pos: [-2.4, 0, 15.0], color: 'bfeaf5' },
      ],
    },
    vfx: {
      colors: {
        f6cf4e: '087fc0', ffe08a: '1698d2', fff1b8: '249fd0', // 金 → 海藍／浪白
        e8c25a: '0c8bc9',                                     // Q 兩側邊線
      },
      layers: {
        sword_attack_crescent: { innerRatio: 0.7 },
        sword_skill_ring: { innerRatio: 0.8 },
      },
    },
  },

  ws_amber_cannon: {
    id: 'ws_amber_cannon', name: '琥珀・手砲', weaponKey: 'demon_cannon', rarity: 'rare',
    model: {
      recolor: {
        '4a3228': '6b4423', // 握把
        '2c2a38': '7a5230', // 砲尾 → 琥珀深褐
        '403c4e': 'c8873a', // 砲身 → 琥珀
        '5a5468': 'e0a955', // 砲身高光、砲口 → 蜂蜜琥珀
        f25a14: 'ffc35a',   // 裂紋 → 琥珀光
        ff9a24: 'ffb43c',   // 砲口熔岩光
        ffd85a: 'ffe6a0',   // 砲口亮心
      },
      parts: [
        { size: [4.4, 4.4, 0.8], pos: [0, 0, 2.0], color: '8a5a2b' },  // 銅箍
        { size: [4.4, 4.4, 0.8], pos: [0, 0, 6.2], color: '8a5a2b' },  // 銅箍
        { size: [1.4, 1.4, 1.4], pos: [0, 2.3, 4.2], color: 'ffd27a', emissive: 'ffb43c', emissiveIntensity: 0.35 }, // 琥珀晶
      ],
    },
    vfx: {
      colors: {
        ffb347: 'ffc861', f2843a: 'f0a33a', ff9a24: 'f5b041', ff9d1c: 'f5b041', // 火 → 琥珀
        b23a1e: 'c8782a', '8e2a16': 'a8641f',                                   // 深火 → 深琥珀
        '8a7f78': 'b39a78', '6f6660': '9c8466',                                 // 煙 → 暖灰褐
        e8743a: 'e8a23c', d9622b: 'd9952f',                                     // 目標環、火海環
      },
      layers: {
        cannon_hit_ring: { innerRatio: 0.84 },
      },
    },
  },
};

export const SKIN_BY_WEAPON = {};
for (const s of Object.values(WEAPON_SKINS)) SKIN_BY_WEAPON[s.weaponKey] = s.id;
