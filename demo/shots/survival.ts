// The crawler on his face (cfg.latch, cfg.feast) and the zombie rising from his body (cfg.rise).
import { spawn, STILL } from '../../src/shared/physics';
import { KITS, ROLE } from '../../src/shared/kit';
import type { PlayerState } from '../../src/shared/types';
import { TICK_HZ } from '../../src/shared/constants/core';
import { GLORY_TICKS } from '../../src/shared/constants/health';
import { LATCH_NEAR, RISE, RISE_STEP, ZOMBIE_RISE } from '../shots-survival';
import { cfg } from './config';
import { st, id, RISER, LEECH } from './state';
import { world } from './scene';

/** The lock of the crawler or the xenomorph on him, counted down since the reset. */
export const locked = () => Math.max(1, GLORY_TICKS - Math.round(st.elapsed * TICK_HZ));
/** The crawler on his face this frame, or the xenomorph feasting on him, him locked with it. */
export const leech = (): PlayerState[] => {
  if (cfg.feast && st.me) {
    Object.assign(st.me, { lock: locked(), foe: LEECH });
    // A metre on his right (his look at yaw 0 is -z), facing him.
    return [
      {
        ...STILL,
        ...spawn(LEECH, world, 0, 0, KITS[ROLE.XENO]),
        id: LEECH,
        x: st.me.x + 1,
        y: st.me.y,
        z: st.me.z,
        yaw: -Math.PI / 2,
        pitch: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        ground: true,
        lock: locked(),
        foe: id,
      } as PlayerState,
    ];
  }
  if (cfg.latch && st.me) {
    // Locked with it, as a match locks the two (shared/survival/crawler/latch.ts).
    Object.assign(st.me, { lock: locked(), foe: LEECH });
  }
  // LATCH_NEAR before his face and turned to him, where a match puts it: his body turns to its
  // feet as a feast's prey does (xeno/feast/xeno.ts clutched()), and his face with it.
  return cfg.latch && st.me
    ? [
        {
          ...st.me,
          id: LEECH,
          x: st.me.x - Math.sin(st.me.yaw) * LATCH_NEAR,
          z: st.me.z - Math.cos(st.me.yaw) * LATCH_NEAR,
          yaw: st.me.yaw + Math.PI,
          lock: locked(),
          foe: id,
        } as PlayerState,
      ]
    : [];
};
/**
 * The zombie lying in his body's place from ZOMBIE_RISE seconds on, its rise counted down as a
 * snapshot sends it (rounded up to RISE_STEP ticks), then up (cfg.rise).
 */
export const riser = (): PlayerState[] => {
  const t = st.elapsed - ZOMBIE_RISE;
  if (!cfg.rise || !st.me || t < 0) {
    return [];
  }
  const left = Math.max(0, RISE * TICK_HZ - Math.floor(t * TICK_HZ));
  return [
    {
      ...STILL,
      ...spawn(RISER, world, 0, 0, KITS[st.role!]),
      id: RISER,
      x: st.me.x,
      y: st.me.y,
      z: st.me.z,
      yaw: st.me.yaw,
      pitch: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      ground: true,
      ammo: -1,
      rise: Math.ceil(left / RISE_STEP) * RISE_STEP,
    } as PlayerState,
  ];
};
