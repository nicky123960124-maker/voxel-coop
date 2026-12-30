// 方塊小島 · 武器演出模組（T4：龍鱗重劍、小木棒、魔焰手砲）
// 資料流：伺服器 weapon_fx / weapon_skill_fx / hit（帶 source、castId）
//   → 本模組用 castId 去重施放、用 castId＋目標＋同一 tick 合併命中
//   → 交給葡萄的粒子池（weapon-polish-vfx.js）與 audio-manager 播放，並回報 hitstop／鏡頭震動／揮擊時間點。
import { createWeaponPolishVfx } from './weapon-polish-vfx.js?v=20261230r';

// 對照表：武器＋招式 → 特效、音效變體、hitstop、鏡頭震動、前搖／後搖。
export const WEAPON_FEEL = {
  dragon_sword: {
    attack: {
      vfx: 'attack',
      castSfx: ['sword_attack_01', 'sword_attack_02', 'sword_attack_03'],
      hitSfx: ['sword_hit_01', 'sword_hit_02', 'sword_hit_03'],
      hitstopScale: 1, shake: false,
      anticipation: 0.055, recovery: 1.35, // 前搖秒數；後搖為揮擊減速倍率（>1 較慢收回）
      particleCap: 10,
    },
    right: {
      vfx: 'skill',
      castSfx: ['sword_skill_cast_01', 'sword_skill_cast_02'],
      hitSfx: ['sword_skill_hit_01', 'sword_skill_hit_02'],
      hitstopScale: 1, shake: false,
      anticipation: 0.07, recovery: 1.45,
      particleCap: 18,
    },
    ultimate: {
      vfx: 'ult',
      castSfx: ['sword_ult_01', 'sword_ult_02'],
      hitSfx: ['sword_skill_hit_01', 'sword_skill_hit_02'], // 規格：Q 有命中時加一聲較小的 skill_hit
      hitGain: 0.62,
      hitstopScale: 1, shake: true, // 鏡頭震動只給 Q，幅度由葡萄 onShake 限制在 0.06 以內
      anticipation: 0.09, recovery: 1.55,
      particleCap: 30,
    },
  },
  wooden_stick: {
    attack: {
      vfx: 'attack',
      castSfx: ['stick_attack_01', 'stick_attack_02', 'stick_attack_03'],
      hitSfx: ['stick_hit_01', 'stick_hit_02', 'stick_hit_03'],
      hitstopScale: 1, shake: false,
      anticipation: 0.05, recovery: 1.3,
      particleCap: 10,
    },
    right: {
      vfx: 'skill',
      castSfx: ['stick_skill_cast_01', 'stick_skill_cast_02'],
      hitSfx: ['stick_skill_hit_01', 'stick_skill_hit_02'],
      hitstopScale: 1, shake: false,
      anticipation: 0.08, recovery: 1.5,
      particleCap: 18,
    },
    ultimate: {
      vfx: 'ult',
      castSfx: ['stick_ult_01', 'stick_ult_02'],
      hitSfx: ['stick_skill_hit_01', 'stick_skill_hit_02'],
      hitGain: 0.62,
      hitstopScale: 1, shake: true,
      anticipation: 0.09, recovery: 1.55,
      particleCap: 30,
    },
  },
  demon_cannon: {
    // 手砲用後座力表現前搖／後搖：recoil 為後座幅度，recovery 為回正速度倍率（越大回正越慢）
    attack: {
      vfx: 'attack',
      castSfx: ['cannon_attack_01', 'cannon_attack_02', 'cannon_attack_03'],
      hitSfx: ['cannon_hit_01', 'cannon_hit_02', 'cannon_hit_03'],
      hitstopScale: 1, shake: false,
      anticipation: 0, recovery: 1.2, recoil: 0.16,
      particleCap: 10,
    },
    right: {
      vfx: 'skill',
      castSfx: ['cannon_skill_cast_01', 'cannon_skill_cast_02'],
      hitSfx: ['cannon_skill_hit_01', 'cannon_skill_hit_02'],
      hitstopScale: 1, shake: false,
      anticipation: 0, recovery: 1.35, recoil: 0.2,
      particleCap: 18,
    },
    ultimate: {
      vfx: 'ult',
      castSfx: ['cannon_ult_01', 'cannon_ult_02'],
      hitSfx: ['cannon_skill_hit_01', 'cannon_skill_hit_02'],
      hitGain: 0.62,
      hitstopScale: 1, shake: true,
      anticipation: 0, recovery: 1.5, recoil: 0.28,
      particleCap: 30,
    },
  },
};

const HIT_MERGE_MS = 80; // 同一 castId 的命中在這個時間內視為同一 tick，只播一聲

export function feelMoveOf(source, kind) {
  if (source === 'ultimate' || kind === 'ultimate') return 'ultimate';
  if (source === 'right' || kind === 'right') return 'right';
  return 'attack';
}

// 判斷逐隻怪物的通用命中：技能與持續傷害的聲音改由專屬事件統一處理。
export function genericSkillHitKind(m) {
  if (!m || !WEAPON_FEEL[m.wk]) return null;
  if (m.wk === 'demon_cannon' && (m.fx === 'burn' || m.fx === 'weapon_bomb_fire')) return 'dot';
  if (m.source === 'right' || m.source === 'ultimate') return 'skill';
  return null;
}

export function createWeaponFeel(opts) {
  const { THREE, scene, audioManager, getLevel, getLocalId, onShake, onHitstop, onSwing, onHitMarker } = opts;
  let vfx = null;
  let ready = false;
  const castSeen = new Map();      // castId → 已播施放
  const hitTargets = new Map();    // castId|target → 已播命中特效
  const hitSoundAt = new Map();    // castId → 上次命中音時間
  const variantAt = new Map();     // 音效組 → 下一個變體索引
  const stats = { castSfx: 0, castVfx: 0, hitSfx: 0, hitVfx: 0, dupCast: 0, mergedHitSfx: 0, peakParticles: 0, peakWeaponVoices: 0, peakDraws: 0 };

  function level() {
    const lv = getLevel ? getLevel() : 'full';
    return lv === 'low' ? 'reduced' : (lv === 'reduced' || lv === 'off' ? lv : 'full');
  }

  async function loadDefs() {
    const names = ['sword_attack', 'sword_hit', 'sword_skill', 'sword_ult', 'stick_attack', 'stick_hit', 'stick_skill', 'stick_ult', 'cannon_attack', 'cannon_hit', 'cannon_skill', 'cannon_ult'];
    const defs = {};
    await Promise.all(names.map(async (n) => {
      const res = await fetch('/weapon-polish/' + n + '.json?v=20261230r');
      if (!res.ok) throw new Error('vfx def ' + n + ' ' + res.status);
      defs[n] = await res.json();
    }));
    vfx = createWeaponPolishVfx(THREE, scene, {
      defs, floorY: opts.floorY ?? 1,
      level: level(),
      onShake: (amp, sec) => { if (onShake) onShake(Math.min(0.06, amp), Math.min(0.15, sec)); },
    });
    ready = true;
  }
  const loading = loadDefs().catch((e) => { console.warn('[weapon-feel] defs', e); });

  function row(weaponKey, move) {
    const w = WEAPON_FEEL[weaponKey];
    return w ? w[move] : null;
  }
  function handles(weaponKey) { return !!WEAPON_FEEL[weaponKey]; }

  function nextVariant(list) {
    if (!list || !list.length) return null;
    const key = list[0];
    const i = variantAt.get(key) || 0;
    variantAt.set(key, (i + 1) % list.length);
    return list[i];
  }
  function playSfx(name, gain) {
    if (!name || !audioManager) return;
    audioManager.play(name, { gain: gain == null ? 1 : gain });
    const b = globalThis.__voxelVoiceBudget;
    if (b && b.snapshot) {
      const s = b.snapshot();
      if ((s.weapon || 0) > stats.peakWeaponVoices) stats.peakWeaponVoices = s.weapon || 0;
    }
  }
  function remember(map, key, now) {
    map.set(key, now);
    if (map.size > 400) {
      for (const [k, t] of map) if (now - t > 15000) map.delete(k);
    }
  }

  function samplePeaks() {
    if (!vfx) return;
    const st = vfx.getStats();
    const n = (st.particles || 0) + (st.aliveParticles || 0) + (st.activeParticles || 0);
    const particles = Number.isFinite(st.particles) ? st.particles : (Number.isFinite(st.alive) ? st.alive : n);
    if (particles > stats.peakParticles) stats.peakParticles = particles;
    const draws = st.drawCalls ?? st.draws;
    if (Number.isFinite(draws) && draws > stats.peakDraws) stats.peakDraws = draws;
  }

  // 施放：同一 castId 的施放音與特效只播一次。沒有 castId 的舊事件用「玩家＋招式＋時間」代替。
  function onCast(m, move) {
    const cfg = row(m.weaponKey, move);
    if (!cfg) return false;
    const now = performance.now();
    const id = m.castId != null ? 'c' + m.castId : 'f' + m.id + ':' + move + ':' + Math.round(now / 40);
    if (castSeen.has(id)) { stats.dupCast++; return true; }
    remember(castSeen, id, now);
    if (ready && vfx) {
      vfx.setLevel(level());
      const local = String(m.id) === String(getLocalId());
      if (move === 'attack') vfx.attack({ ...m, hits: [] }, { local });
      else vfx.skill({ ...m, kind: move === 'ultimate' ? 'ultimate' : 'right', hits: [] }, { local });
      stats.castVfx++;
    }
    playSfx(nextVariant(cfg.castSfx));
    stats.castSfx++;
    // 手砲右鍵第 2、3 發：每 140ms 複用普攻發射音，降低 3dB；前一聲開始播放後再排下一聲，避免延遲後重疊。
    if (m.weaponKey === 'demon_cannon' && move === 'right') {
      const shots = Number.isInteger(m.shots) && m.shots > 0 ? Math.min(m.shots, 3) : 3;
      let shot = 1;
      const playNextShot = () => {
        shot++;
        playSfx(nextVariant(WEAPON_FEEL.demon_cannon.attack.castSfx), Math.pow(10, -3 / 20));
        if (shot < shots) setTimeout(playNextShot, 140);
      };
      if (shots > 1) setTimeout(playNextShot, 140);
    }
    const av = opts.getAvatar ? opts.getAvatar(m.id) : null;
    if (av && onSwing) onSwing(av, cfg);
    // 施放事件若已帶命中，交給命中流程，避免另外再播一次施放
    if (Array.isArray(m.hits) && m.hits.length) {
      for (const h of m.hits) onHit({ ...h, mobId: h.id ?? h.mobId, wk: m.weaponKey, by: m.id, source: m.source || move, castId: m.castId, x: h.x, y: h.y, z: h.z }, { fromCast: true });
    }
    samplePeaks();
    return true;
  }

  // 命中：特效以 castId＋目標去重；命中音同一 castId 在 HIT_MERGE_MS 內合併成一聲。
  function onHit(m) {
    const move = feelMoveOf(m.source, m.kind);
    const cfg = row(m.wk || m.weaponKey, move);
    if (!cfg) return false;
    const now = performance.now();
    const castKey = m.castId != null ? String(m.castId) : 'x' + (m.by || '');
    const target = m.mobId ?? m.id ?? '';
    const tKey = castKey + '|' + target;
    if (!hitTargets.has(tKey)) {
      remember(hitTargets, tKey, now);
      if (ready && vfx) {
        vfx.setLevel(level());
        const src = move === 'attack' ? 'attack' : move === 'ultimate' ? 'ult' : 'skill';
        // 手砲的爆炸由 weapon_impact（砲彈抵達）播放，逐隻怪的 hit 只負責聲音與手感
        if ((m.wk || m.weaponKey) !== 'demon_cannon') {
          vfx.hit({ weaponKey: m.wk || m.weaponKey || 'dragon_sword', id: m.by, hits: [{ x: m.x, y: m.y, z: m.z }] }, { source: src, castId: m.castId, local: String(m.by) === String(getLocalId()) });
          stats.hitVfx++;
        }
      }
    }
    const last = hitSoundAt.get(castKey);
    if (last == null || now - last > HIT_MERGE_MS) {
      hitSoundAt.set(castKey, now);
      playSfx(nextVariant(cfg.hitSfx), cfg.hitGain);
      stats.hitSfx++;
    } else {
      stats.mergedHitSfx++;
    }
    if (String(m.by) === String(getLocalId())) {
      if (onHitstop) onHitstop(m, cfg);
      if (onHitMarker) onHitMarker(!!m.crit);
    }
    samplePeaks();
    return true;
  }


  // 手砲砲彈抵達：weapon_impact 帶 source（attack／right）與 castId，普攻與右鍵砲彈的爆炸因此分開。
  // 同一次施放的同一發只爆一次；右鍵三連砲共用 castId，用抵達順序當 shotIndex。
  const impactSeen = new Map();
  const shotIndex = new Map();
  function onImpact(m) {
    if (!m || m.kind !== 'cannon') return false;
    const wk = 'demon_cannon';
    const move = m.source === 'right' ? 'right' : m.source === 'ultimate' ? 'ultimate' : 'attack';
    if (move === 'ultimate') return false; // Q 的爆炸由大招特效自己排程
    const cfg = row(wk, move);
    if (!cfg) return false;
    const now = performance.now();
    const castKey = m.castId != null ? String(m.castId) : 'x' + (m.ownerId || '');
    const key = castKey + '|' + move + '|' + Math.round((m.x || 0) * 10) + '|' + Math.round((m.z || 0) * 10);
    if (impactSeen.has(key) && now - impactSeen.get(key) < 120) return true;
    remember(impactSeen, key, now);
    let idx = 0;
    if (move === 'right') {
      idx = shotIndex.get(castKey) || 0;
      shotIndex.set(castKey, idx + 1);
      if (shotIndex.size > 200) shotIndex.clear();
    }
    // 手砲右鍵命中音：同一 castId 在 80ms 內合併成一聲；爆炸特效仍各自分開。
    if (move === 'right' && Array.isArray(m.hits) && m.hits.length) {
      const last = hitSoundAt.get(castKey);
      if (last == null || now - last > HIT_MERGE_MS) {
        remember(hitSoundAt, castKey, now);
        playSfx(nextVariant(cfg.hitSfx), cfg.hitGain);
        stats.hitSfx++;
      } else {
        stats.mergedHitSfx++;
      }
    }
    if (ready && vfx) {
      vfx.setLevel(level());
      vfx.hit({ weaponKey: wk, ownerId: m.ownerId, x: m.x, z: m.z, radius: m.radius, hits: Array.isArray(m.hits) ? m.hits : [] }, {
        source: move === 'right' ? 'skill' : 'attack', shotIndex: idx, local: String(m.ownerId) === String(getLocalId()),
      });
      stats.hitVfx++;
    }
    samplePeaks();
    return true;
  }

  function update(dt, camera, frameDt = dt) {
    if (!ready || !vfx) return;
    const lv = level();
    if (vfx.getLevel() !== lv) vfx.setLevel(lv);
    // 低影格率時依實際時間推進；命中停頓最多只讓特效停一小段，不放大成整個長影格。
    const normalDt = Math.min(Math.max(0, frameDt), 0.05);
    const pauseLoss = Math.max(0, normalDt - dt);
    let remaining = Math.max(dt, Math.max(0, frameDt) - pauseLoss);
    // 長時間切到背景後直接清除舊特效，避免一次補算過多影格。
    if (remaining > 10) { vfx.clear(); samplePeaks(); return; }
    do {
      const step = Math.min(remaining, 0.05);
      vfx.update(step, camera);
      remaining -= step;
    } while (remaining > 0.00001);
    samplePeaks();
  }

  function recoilOf(weaponKey, move) {
    const cfg = row(weaponKey, move);
    return cfg && cfg.recoil ? cfg.recoil : 0;
  }

  function swingTiming(weaponKey, move) {
    const cfg = row(weaponKey, move);
    return cfg ? { anticipation: cfg.anticipation, recovery: cfg.recovery } : null;
  }

  return {
    loading, handles, onCast, onHit, onImpact, update, swingTiming, recoilOf,
    stats: () => ({ ...stats, vfx: vfx ? vfx.getStats() : null, level: level() }),
    vfxStats: () => (vfx ? vfx.getStats() : null),
    clear: () => { if (vfx) vfx.clear(); },
  };
}
