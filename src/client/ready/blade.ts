// A blade's guard of one standing ready (soldier/carry.ts brandish()): alive, turned over now and
// then, dropped as he settles into his legs.
import type { Runner } from '../soldier/types';
import { CLAWS_READY, KATANA_READY, LAG, LIVE, NINJA } from './data';
import { tightness } from './gun';
import { drift, dwell, paced, settling } from './life';
import { seedOf } from './trunk';

/** The guard this frame, rewritten by readied(): its share, the right hand's hold (as CARRY), the left fist's, the wrists' flex (left, right) and the elbows'. */
export const HELD = { k: 0, hold: [0, 0, 0, 0, 0, 0], left: [0, 0, 0], wrist: [0, 0], out: 0 };

/** The runner's ready guard, the Hunter's claws (`claws`) or the katana's; none (k 0) on the move, in a cut or a parry. */
export const readied = (r: Runner, claws: boolean): typeof HELD => {
  // The katana's is made for the ninja's bladed body: another with one keeps the plain guard.
  HELD.k = claws || r.gait.stance === NINJA ? tightness(r) : 0;
  if (HELD.k < 0.002) {
    HELD.k = 0;
    return HELD;
  }
  const g = claws ? CLAWS_READY : KATANA_READY;
  const [t, s] = [paced(r.t), seedOf(r.p.id)];
  const on = dwell(t, s + 70, g.every, g.go);
  const down = settling(t - LAG.arms, s);
  const [near, swing, pace] = g.live;
  for (let i = 0; i < 6; i++) {
    const live = (i < 3 ? near : swing) * drift(t, s + 71 + i, pace);
    HELD.hold[i] = g.hold[i] + g.turn[i] * on + live;
  }
  HELD.hold[1] -= g.drop[0] * down;
  HELD.hold[4] -= g.drop[1] * down;
  if (g.left) {
    // The other claw on its own time.
    const off = dwell(t, s + 80, g.every * 1.31, g.go * 0.8);
    const late = settling(t - LAG.arms - 0.08, s);
    for (let i = 0; i < 3; i++) {
      HELD.left[i] = g.left[i] + g.turn[i] * off + near * drift(t, s + 81 + i, pace * 1.13);
    }
    HELD.left[1] -= 0.8 * g.drop[0] * late;
  }
  for (const n of [0, 1]) {
    // His blades flexed: the wrists cocked back and eased, each on its own.
    const cock = Math.max(0, dwell(t, s + 90 + n, 2.9 + 0.8 * n, 0.35));
    HELD.wrist[n] = 0.2 * cock + 1.4 * LIVE.wrist[0] * drift(t, s + 92 + n, LIVE.wrist[1]);
  }
  HELD.out = g.out;
  return HELD;
};
