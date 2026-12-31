// The shells that fall round the round's first barges as the own player meets them (schedule.ts): told once each as its
// tick passes, and felt by who is aboard the barge it falls by. Part of the shells' chunk (assault/shells/). What is
// seen is drawn from the same schedule by the landing's weather (pass.ts), and the hull is knocked by it (barge/motion.ts).
import { aboardAt } from '../../../shared/assault/barge';
import type { LaneState } from '../../../shared/assault/lanes';
import type { PlayerState } from '../../../shared/types';
import type { World } from '../../../shared/world';
import type { Vec3 } from '../../mesh';
import type { Effects } from '../../play/effects';
import { SHAKE } from './data';
import { burstsOf, nearness } from './schedule';

/** A burst at `spot`, on the water, `distance` metres from the own eye; `aboard`: of the barge it falls by. What sounds it. */
export type OnBurst = (spot: Vec3, distance: number, aboard: boolean) => void;

/** Ticks the clock may leap in a frame and what fell meanwhile still be told; past that he has just come, or come back. */
const LEAP = 30;
/** Ticks it goes back from which it is another round: under, the drawn clock handed over (play/tide.ts). */
const BACK = 120;

/** The shake (Effects.quake()) of a burst `off` metres from the hull. */
export const shakeOf = (off: number) => SHAKE[1] + (SHAKE[0] - SHAKE[1]) * nearness(off);

export const createApproach = (
  world: Pick<World, 'def'>,
  fx: Pick<Effects, 'quake'>,
  onBurst: OnBurst,
) => {
  const def = world.def.assault;
  let last: number | undefined;
  return {
    /** The round's tick `t` the barges are drawn at, with their lanes' `times`, who holds the hill, the own player and his eye. */
    frame(
      t: number | undefined,
      times: readonly LaneState[] | undefined,
      holder: number | undefined,
      me: PlayerState | undefined,
      eye: Vec3,
    ) {
      if (t === undefined || !def || !times) {
        last = undefined;
        return;
      }
      const from = last;
      if (from !== undefined && t <= from && t > from - BACK) {
        return;
      }
      last = t;
      if (from === undefined || t < from || t > from + LEAP) {
        return;
      }
      for (let k = 0; k < def.barges.length; k++) {
        for (const b of burstsOf(def.barges, k, times[k], holder)) {
          if (b.at <= from || b.at > t) {
            continue;
          }
          const aboard = !!me && aboardAt(def, times, me, t)?.k === k;
          const spot: Vec3 = [b.x, 0, b.z];
          onBurst(spot, Math.hypot(b.x - eye[0], eye[1], b.z - eye[2]), aboard);
          if (aboard) {
            fx.quake(shakeOf(b.off));
          }
        }
      }
    },
  };
};
