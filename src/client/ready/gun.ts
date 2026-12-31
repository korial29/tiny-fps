// A long gun at the tight ready of one standing (soldier/carry.ts carried()): its muzzle's life.
import type { PlayerState } from '../../shared/types';
import { ease } from '../gait/maths';
import type { Vec3 } from '../mesh';
import type { Runner } from '../soldier/types';
import { GLANCE, GUN_READY, HANDS, LAG, LOOK } from './data';
import { drift, dwell, paced, settling } from './life';
import { seedOf } from './trunk';

/**
 * How much of the stance his hands take as he looks up or down (LOOK): a long gun goes with a look
 * well off the level, where a foe is, instead of staying down at the ready. The rest keep theirs.
 */
export const lowering = (
  p: Pick<PlayerState, 'pitch' | 'railed' | 'rifled' | 'flaked' | 'crossbow'>,
): number =>
  p.railed || p.rifled || p.flaked || p.crossbow
    ? 1 - ease((Math.abs(p.pitch) - LOOK[0]) / (LOOK[1] - LOOK[0]))
    : 1;

/** How much his hands are the stance's, `dt` seconds on toward `to`: they leave it faster than they take it. */
export const guarding = (was: number | undefined, to: number, dt: number): number =>
  was === undefined ? to : was + (to - was) * (1 - Math.exp(-dt * HANDS[+(to < was)]));

/** How far the runner's hands are in the ready stance, 0 to 1. */
export const tightness = (r: Runner): number => r.gait.taut * (r.guard ?? 1);

const ELBOW: Vec3 = [0, -1, 0];
/** Where the rifle's right elbow goes standing ready (GUN_READY.elbow), working as he takes a new grip; rewritten each frame. */
export const elbowed = (r: Runner): Vec3 => {
  const [t, s] = [paced(r.t, r.gait.stance), seedOf(r.p.id)];
  const [out, down, ahead] = GUN_READY.elbow;
  ELBOW[0] = out + 0.3 * drift(t, s + 62, 1.6) + 0.35 * settling(t - 0.3, s + 1);
  ELBOW[1] = down;
  ELBOW[2] = ahead + 0.25 * drift(t, s + 63, 1.9);
  return ELBOW;
};

const OFF: [number, number] = [0, 0];

/**
 * How far a lowered muzzle is to the left of the look and up (radians), rewritten each frame: the
 * low ready's of a sprint (`low`: down, left), or standing ready GUN_READY's, going with the search
 * of the head, wandering, jolted as he settles or takes a new grip.
 */
export const muzzle = (r: Runner, low: readonly number[]): [number, number] => {
  const w = tightness(r);
  const st = r.gait.stance;
  OFF[0] = low[1];
  OFF[1] = -low[0];
  if (st && w > 0.002) {
    const [t, s] = [paced(r.t, r.gait.stance), seedOf(r.p.id)];
    const { low: at, wander, pace, jolt } = GUN_READY;
    const look = st.follow * st.scan * dwell(t - LAG.follow, s + 6, st.look, GLANCE * 2);
    const down = settling(t - LAG.arms, s);
    OFF[0] +=
      w * (at[1] - low[1] + 0.6 * look + wander[0] * drift(t, s + 60, pace) + 0.05 * jolt * down);
    OFF[1] += w * (low[0] - at[0] + wander[1] * drift(t, s + 61, pace * 1.7) - 0.08 * jolt * down);
  }
  return OFF;
};
