// The victim's throes as numbers (throes.ts plays them): ticks of the lock, metres and radians.
import type { Spine } from '../back';
import { IN, KILL } from './wrestle';

/** His back: away from what leaps at him, folded by its weight, then arched back under it. */
export const BACK: Spine = [
  [14, 0, 0],
  [23, 0.3, 0],
  [33, -0.5, 0.05],
  [41, 0.15, -0.05],
  [52, -0.3, 0.05],
  [78, -0.4, -0.05],
  [103, -0.15, 0],
  [IN, -0.35, 0, true],
  [KILL + 10, -0.4, 0],
];

/** The ticks his left foot goes back on to catch him, and how far (metres). */
export const [FROM, TO, STEP] = [34, 43, 0.2];
