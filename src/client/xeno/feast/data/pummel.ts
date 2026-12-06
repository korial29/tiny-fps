// The pummelling execution as numbers (pummel.ts plays it): ticks of the lock, metres and radians.
import { EXEC } from '../../../../shared/constants/health';
import type { Spine } from '../back';
import { PUMMEL } from '../constants';

export const [g0, c0, home, held, gone] = PUMMEL.GUT;
export const [from, raised, poised, smash] = PUMMEL.SMASH;
export const [follow, back] = PUMMEL.AFTER;
export const end = EXEC.TICKS + follow;

/**
 * His back through it: rounded for the push off and as the landing folds him, opened to the right
 * over the cocked fist, rounded behind the punch; arched and bent away from the raised fist, then
 * whipped round over it as it falls.
 */
export const BACK: Spine = [
  [0, 0, 0],
  [3, 0.35, 0],
  [10, -0.4, 0.05],
  [17, 0, 0],
  [23, 0.4, -0.1],
  [29, -0.05, -0.36],
  [home, 0.4, 0.08],
  [home + 4, 0.75, 0.15],
  [held, 0.5, 0.1],
  [52, 0.05, 0],
  [60, 0.3, 0.12],
  [66, -0.1, 0.2],
  [raised, -0.55, 0.36],
  [poised, -0.62, 0.4],
  [smash, 0.6, -0.15, true],
  [smash + 5, 0.85, -0.25],
  [smash + 15, 0.4, -0.1],
  [end + back - 3, 0, 0],
];

/** His right shoulder as the gut punch lands: across, ahead and up from his feet. */
export const PUNCH = [0.138, 0.207, 1.304];
