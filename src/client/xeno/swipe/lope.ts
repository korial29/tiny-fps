// The xeno's own hands on the run (the user, 2026-12-30): the guard (guard.ts) lets go to the bare
// hands' swing the marine has, one hand after the other, and comes back as it stops. No DOM.
import { MODE } from '../../../shared/types';
import type { PlayerState } from '../../../shared/types';
import { TAU } from '../../../shared/physics';
import { ease } from '../../shape/ease';
import { STAGE } from './charge/charge';
import { LOOSED } from './charge/data';
import { lingerOf, loaded } from './charge/view';
import { LOPE, LOPE_FLAP } from './data';
import type { Swiping } from './swipe';

/** The run's share asked for (0 guard, 1 swing), followed smoothly, and what of the left's and the right's guard has yielded. */
export interface Lope {
  to: number;
  pace: number;
  w: [number, number];
}

/** Moves `l` on by `dt` seconds of `p`: by its pace on the floor, kept as it was off it, so that a jump from a run brings no guard up and one from a stand keeps it. */
export const lope = (l: Lope, p: PlayerState, dt: number, s?: Swiping): Lope => {
  if (p.mode === MODE.CLING || p.mode === MODE.SWIM || p.down) {
    l.to = 0;
  } else if (p.mode === MODE.GROUND || p.mode === MODE.CROUCH) {
    const to = ease((Math.hypot(p.vx, p.vz) - LOPE.from) / (LOPE.to - LOPE.from));
    // The bound of a charged blow (CLAW_LUNGE) is no run.
    l.to = p.heavy && p.swing ? Math.min(l.to, to) : to;
  }
  // Followed twice, it sets off with no jolt: the pace, then each hand.
  l.pace += (l.to - l.pace) * (1 - Math.exp(-dt * LOPE.follow));
  // Charging, both hands take their guard back for it, whose wind-up is drawn from there, until its
  // blow has lingered: they then come back to the swing.
  const wound =
    !!s && loaded(s) && !(s.now.stage === STAGE.LOOSED && s.now.loose > LOOSED + lingerOf(s.now));
  const to = wound ? 0 : l.pace;
  for (const i of [0, 1]) {
    const rate = wound ? LOPE.wound : (to > l.w[i] ? LOPE.yield : LOPE.back)[1 - i];
    l.w[i] += (to - l.w[i]) * (1 - Math.exp(-dt * rate));
    // Standing, the guard alone, exactly.
    l.w[i] = l.to === 0 && l.w[i] < 1e-3 ? 0 : l.w[i];
  }
  return l;
};

/** The swinging hand's bend at the wrist (radians) on side `sd` at the stride's phase: loose, it drags behind the arm. */
export const flap = (phase: number, sd: number): number =>
  LOPE_FLAP[0] * Math.cos(TAU * (phase - LOPE_FLAP[1] * (1 + 0.15 * sd))) * sd;
