// What a rebel of an uprising does (docs/UPRISING.md), from what he knows alone (uprising/match.ts Rebel):
// his post, a fight or a search on his own quarter's ground, his post again. The leader waits in his hall, then
// holds the square. The orders are an infiltration guard's (GuardSight), which bot/infiltration/goal.ts plays.
import { LOOK_SWEEP, ROUND_SWEEP, SWEEP_SLOW } from '../../infiltration/data';
import type { PlayerState } from '../../types';
import { LOOK_AT, POST_AT } from '../../uprising/data';
import type { Rebel, Uprising } from '../../uprising/match';
import type { World } from '../../world';
import { flat, toward } from '../geometry';
import type { GuardSight } from '../infiltration';

/** The orders of `r`, who stands where `p` says. */
export const ordersOf = (u: Uprising, r: Rebel, p: PlayerState, w: World): GuardSight => {
  /** A look that sweeps `by` radians each side of `yaw`, slowly, each in his own time. */
  const sweep = (yaw: number, by: number) => yaw + by * Math.sin(u.ticks / SWEEP_SLOW + r.id * 2);
  const place = u.lead(r, w);
  if (place) {
    const near = flat(p.x, p.z, place[0], place[2]) < 0.5;
    const yaw = near ? p.yaw : toward(p.x, p.z, place[0], place[2]);
    return {
      to: place,
      near: r.sees ? 0 : LOOK_AT,
      gaze: sweep(yaw, LOOK_SWEEP),
      pace: 'run',
      why: r.sees ? 'chase' : 'search',
    };
  }
  const [x, y, z, yaw] = u.homeOf(r, w);
  return { to: [x, y, z], near: POST_AT, gaze: sweep(yaw, ROUND_SWEEP), pace: 'run', why: 'post' };
};
