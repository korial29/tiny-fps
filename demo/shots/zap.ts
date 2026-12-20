// The `zap` scene: the Tesla gun's bolt, or the pistol's and the laser rifle's shots, on a foe.
import type { PlayerState } from '../../src/shared/types';
import { arms } from '../../src/client/weapons/kit';
import { TICK_HZ } from '../../src/shared/constants/core';
import { beam } from '../../src/shared/rail';
import { LINK_RAMP } from '../../src/shared/tesla/link';
import { LEHMER, lehmer } from '../../src/shared/maths/rng';
import type { Vec3 } from '../shots-types';
import { cfg } from './config';
import { st, id, foeId } from './state';
import { world } from './scene';

/**
 * The branch's strike (tesla/strike.ts) where the tree has it: a reference built from before it
 * has none, and draws the bolt without.
 */
type Strike = (w: typeof world, a: Vec3, b: Vec3, rnd: () => number) => unknown;
const striking = Object.values(
  import.meta.glob<{ strike: Strike }>('../../src/client/tesla/strike.ts', { eager: true }),
)[0]?.strike;
/** A pistol ball's jolt (combat/pistol.ts) and how hard its shot kicks, where the tree has them. */
const pistol = Object.values(
  import.meta.glob<{
    ROUND?: { jolt: number };
    joltOf: (p: PlayerState, at: Vec3, d: Vec3, k?: number) => [number, number];
    PUNCH: number;
  }>('../../src/client/combat/pistol.ts', { eager: true }),
)[0];
const strikeNext = lehmer(11);
const strikeRnd = () => (strikeNext() / LEHMER) * 2 - 1;
/**
 * The `zap` scene's frame: the bolt from the muzzle `a` to where beam() ends on the foe, held
 * harder over LINK_RAMP ticks from its start, his shock, and the hold told to the own body and
 * the camera's feel as a match tells them.
 */
export const zapFrame = (a: Vec3, first: boolean) => {
  if (!st.me || !st.foe) {
    return;
  }
  st.tracer.update(st.dt);
  for (const [t, x] of cfg.zap?.hits ?? []) {
    if (st.elapsed - st.dt < t && t <= st.elapsed) {
      const at: Vec3 = [st.foe.x + x, st.foe.y + 1.35, st.foe.z + 0.36];
      st.me.shots = (st.me.shots + 1) & 255;
      const red = !!cfg.zap?.rifle;
      st.tracer.flash(a, st.own !== undefined && first, red ? -1 : 0);
      st.tracer.burst(at, red);
      // A tree from before the rifle's rounds jolted draws its splash alone.
      if (pistol && (!red || pistol.ROUND)) {
        const way = pistol.joltOf(st.foe, at, [0, 0, -1], red ? pistol.ROUND!.jolt : 1);
        st.tracer.jolt(st.foe.id, way, at, red);
      }
      st.feel.fire(red ? 1 : pistol?.PUNCH);
    }
  }
  st.zapped = st.me.zapping ? st.zapped + st.dt : 0;
  const k = Math.min(1, (st.zapped * TICK_HZ) / LINK_RAMP);
  const r = beam(world, st.me, [st.foe]) as { o: Vec3; d: Vec3; t: number; at?: Vec3 };
  const b = r.at ?? ([0, 1, 2].map(i => r.o[i] + r.d[i] * r.t) as Vec3);
  const zaps = st.me.zapping
    ? [{ a, b, k, on: foeId, id, strike: striking?.(world, a, b, strikeRnd) as never }]
    : [];
  st.tracer.lightning(zaps);
  st.tracer.electrify(arms.victims([st.foe], zaps));
  (st.own as { grip?: (k: number) => void } | undefined)?.grip?.(st.me.zapping ? k : 0);
  (st.feel as { held?: number }).held = st.me.zapping ? k : 0;
};
