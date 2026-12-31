// A blade's guard of one standing ready (soldier/brandish.ts brandish()): alive, turned over now and
// then, dropped as he settles into his legs.
import type { Runner } from '../soldier/types';
import { CLAWS_FLEX, KATANA_READY, LAG, LIVE, NINJA } from './data';
import { tightness } from './gun';
import { drift, dwell, paced, settling } from './life';
import { seedOf } from './trunk';

/**
 * The guard this frame, rewritten by readied(): its share, the katana's hold (as CARRY), and for the
 * Hunter's claws, whose arms are the stance's own (trunk.ts readyArms()), the wrists' flex (left, right).
 */
export const HELD = { k: 0, hold: [0, 0, 0, 0, 0, 0], wrist: [0, 0] };

/** The runner's ready guard, the Hunter's claws (`claws`) or the katana's; none (k 0) on the move, in a cut or a parry. */
export const readied = (r: Runner, claws: boolean): typeof HELD => {
  // The katana's is made for the ninja's bladed body: another with one keeps the plain guard.
  HELD.k = claws || r.gait.stance === NINJA ? tightness(r) : 0;
  if (HELD.k < 0.002) {
    HELD.k = 0;
    return HELD;
  }
  const [t, s] = [paced(r.t, r.gait.stance), seedOf(r.p.id)];
  if (claws) {
    // His blades flexed: the wrists cocked back and eased, each on its own.
    const { cock, every, go, live } = CLAWS_FLEX;
    for (const n of [0, 1]) {
      HELD.wrist[n] =
        cock * Math.max(0, dwell(t, s + 90 + n, every[n], go)) +
        live * LIVE.wrist[0] * drift(t, s + 92 + n, LIVE.wrist[1]);
    }
    return HELD;
  }
  const g = KATANA_READY;
  const on = dwell(t, s + 70, g.every, g.go);
  const down = settling(t - LAG.arms, s);
  const [near, swing, pace] = g.live;
  for (let i = 0; i < 6; i++) {
    const live = (i < 3 ? near : swing) * drift(t, s + 71 + i, pace);
    HELD.hold[i] = g.hold[i] + g.turn[i] * on + live;
  }
  HELD.hold[1] -= g.drop[0] * down;
  HELD.hold[4] -= g.drop[1] * down;
  return HELD;
};
