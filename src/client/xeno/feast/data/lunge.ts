// The swordsman's lunge through the katana's execution as numbers (lunge.ts plays it): ticks of the lock, metres and radians.
import { EXEC } from '../../../../shared/constants/health';
import type { Spine } from '../back';
import { EXECUTE } from '../constants';

/**
 * The swordsman's legs through the katana's execution (the user, 2026-11-19: he stood fixed to the
 * floor): keys [tick of the lock, hips forward, hips down, right foot forward, right foot up]
 * (metres). He draws back, lunges onto his right foot behind the thrust, comes back as he draws
 * the blade out, rises as he raises it, then steps in and sinks under the cut down, and stands
 * up again after it.
 */
export const [c0, home] = [EXEC.CUTS[0], EXECUTE.KNEEL[0]];
export const [top, down] = [EXECUTE.RAISE[0] + EXECUTE.RAISE[1], EXEC.TICKS - 1];
export const LUNGE = [
  [c0 - 4, 0, 0, 0, 0],
  // A tick from the draw and two from the strike, not three each: the thrust strikes 8 ticks in since
  // the user's quicker cuts (2026-11-28), not 10: the lunge keeps 5 ticks between, and is
  // further on by the last key (0.1, 0.08, 0.2, 0.07 before), so that its last two ticks are no jump.
  [c0 + 1, -0.07, 0.05, 0, 0],
  [home - 2, 0.15, 0.1, 0.25, 0.06],
  [home, 0.26, 0.15, 0.34, 0],
  [home + 7, 0.26, 0.15, 0.34, 0],
  [home + 14, 0.1, 0.06, 0.18, 0.06],
  [top - 6, 0, 0.02, 0, 0],
  [top, -0.04, 0, 0, 0],
  [down - 9, -0.04, 0, 0, 0],
  [down - 4, 0.04, 0.06, 0.14, 0.06],
  [down, 0.14, 0.15, 0.26, 0],
  [down + 16, 0.14, 0.15, 0.26, 0],
  [down + 30, 0.04, 0.05, 0.1, 0.05],
  [down + 40, 0, 0, 0, 0],
];

/**
 * His back: rounded as his dash stops, opened as he draws the thrust back, rounded behind it and
 * arched to pull the blade out; arched under the raised blade, then rounded over the cut, and up.
 */
export const BACK: Spine = [
  [14, 0, 0],
  [21, 0.4, 0],
  [27, -0.1, -0.2],
  [home, 0.4, 0.05, true],
  [home + 5, 0.6, 0.08],
  [home + 12, -0.25, -0.1],
  [home + 18, 0.2, 0],
  [top, -0.38, 0.12],
  [top + 8, -0.28, 0.1],
  [down - 7, -0.42, 0.06],
  [down, 0.55, 0, true],
  [down + 6, 0.9, -0.12],
  [down + 16, 0.55, -0.05],
  [down + 28, 0.1, 0.03],
  [down + 39, 0, 0],
];

/** The least the blade points up after the cut, radians. */
export const LEVEL = 0.1;
/** How far back he draws it then, out of the neck and clear of the chest, metres. */
export const DRAWN = 0.1;
/** How far he turns it aside as it goes down, off the body under the neck, radians. */
export const ASIDE = -0.4;
