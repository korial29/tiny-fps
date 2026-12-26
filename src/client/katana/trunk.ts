import { CUT } from '../../shared/types';
import type { Flow, Link } from './flow';
import { along, strikeAt, through, tracks } from './keys';

/**
 * How the trunk moves through each cut, so that the shoulders and the arms carry the blade and not
 * the forearms alone: keys of [share, twist, bend, lean] in radians, the twist turning the chest
 * to the left, the bend forward and the lean to the left; all 0 in the guard. It coils the way the
 * wind-up goes and unwinds through the strike: a cut from the left turns left, then hard to the
 * right; a slash arches back, then folds over; a thrust draws the right shoulder back, then drives
 * it out with a lean into the point. The plain cuts let go of the coil before the hands come down,
 * and stop with them (the user, 2026-12-26): the hips lead, the blade ends the move.
 */
const ACROSS_TRUNK = (s: number) => [
  [0, 0, 0, 0],
  [0.11, 0.3, -0.03, 0.05],
  [0.2, 0.47, -0.06, 0.09],
  [0.27, 0.48, -0.055, 0.085],
  [s - 0.058, 0.31, 0.01, 0.035],
  [s, -0.05, 0.08, -0.04],
  [s + 0.05, -0.38, 0.15, -0.1],
  [s + 0.105, -0.45, 0.135, -0.115],
  [0.62, -0.445, 0.14, -0.105],
  [0.8, -0.29, 0.08, -0.05],
  [0.92, -0.09, 0.02, -0.012],
  [1, 0, 0, 0],
];
/** A key of the cut from the left turned round: the twist and the lean the other way. */
const other = (k: number[]) => [k[0], -k[1], k[2], -k[3]];
const SLASH_TRUNK = (s: number) => [
  [0, 0, 0, 0],
  [0.1, 0.05, -0.08, 0.01],
  [0.2, 0.09, -0.21, 0.02],
  [0.28, 0.1, -0.24, 0.022],
  [0.345, 0.06, -0.12, 0.01],
  [s, 0, 0.17, 0],
  [s + 0.045, -0.05, 0.36, -0.015],
  [0.55, -0.06, 0.39, -0.02],
  [0.64, -0.055, 0.375, -0.016],
  [0.8, -0.03, 0.21, -0.006],
  [0.92, -0.01, 0.06, 0],
  [1, 0, 0, 0],
];
/** The arc's cut: the cut across coiled further, folding forward as it comes down. */
const DIAGONAL_TRUNK = (s: number) => [
  [0, 0, 0, 0],
  [0.14, 0.35, -0.08, 0.1],
  [0.3, 0.6, -0.14, 0.16],
  [s - 0.07, 0.4, -0.04, 0.1],
  [s, 0, 0.14, -0.06],
  [0.56, -0.5, 0.26, -0.14],
  [0.68, -0.58, 0.28, -0.14],
  [0.84, -0.25, 0.1, -0.05],
  [1, 0, 0, 0],
];
const TRUNK: number[][][] = [
  [
    [0, 0, 0, 0],
    [0.13, -0.2, -0.03, -0.01],
    [0.22, -0.32, -0.05, -0.015],
    [0.27, -0.24, -0.02, -0.01],
    [strikeAt(0), 0.36, 0.2, 0.04],
    [strikeAt(0) + 0.055, 0.42, 0.23, 0.05],
    [strikeAt(0) + 0.12, 0.38, 0.205, 0.042],
    [strikeAt(0) + 0.2, 0.37, 0.2, 0.04],
    [0.78, 0.17, 0.09, 0.015],
    [1, 0, 0, 0],
  ],
  ACROSS_TRUNK(strikeAt(1)),
  ACROSS_TRUNK(strikeAt(2)).map(other),
  SLASH_TRUNK(strikeAt(3)),
  [
    [0, 0, 0, 0],
    [0.2, -0.4, -0.06, 0],
    [strikeAt(4), 0.46, 0.3, 0.06],
    [strikeAt(4) + 0.3, 0.46, 0.3, 0.06],
    [1, 0, 0, 0],
  ],
  DIAGONAL_TRUNK(strikeAt(5)),
  DIAGONAL_TRUNK(strikeAt(6)).map(other),
  [
    [0, 0, 0, 0],
    [0.3, 0, -0.26, 0],
    [0.55, 0, -0.26, 0],
    [strikeAt(7) - 0.07, 0, -0.1, 0],
    [strikeAt(7), 0, 0.2, 0],
    [0.8, 0, 0.45, 0],
    [0.9, 0, 0.45, 0],
    [1, 0, 0, 0],
  ],
];
/** What each cut is chained from (keys.ts LINKS): the trunk on its way over to where the next cut coils. */
const LINKS: Record<number, Link> = {
  [CUT.LEFT]: { before: [0.17, 0.13, 0.03], at: [0.36, 0.01, 0.07] },
  [CUT.RIGHT]: { before: [-0.44, 0.09, -0.09], at: [-0.46, 0, -0.085] },
  [CUT.SLASH]: { before: [0.33, 0.05, 0.05], at: [0.19, -0.06, 0.035] },
};
const TRACKS = tracks(TRUNK, LINKS);
/** The execution's trunk (keys.ts DEED). */
const DEED: Record<number, number[][]> = {
  [CUT.THRUST]: [
    [0, 0, 0, 0],
    [0.3, -0.32, -0.04, 0],
    [strikeAt(0), 0.36, 0.2, 0.04],
    [strikeAt(0) + 0.2, 0.36, 0.2, 0.04],
    [1, 0, 0, 0],
  ],
  [CUT.SLASH]: [
    [0, 0, 0, 0],
    [0.14, 0, -0.1, 0],
    [0.28, 0.04, -0.26, 0],
    [0.34, 0.04, -0.2, 0],
    [strikeAt(3), 0, 0.16, 0],
    [0.52, 0, 0.4, 0],
    [0.64, 0, 0.42, 0],
    [1, 0, 0, 0],
  ],
};
const BODY: number[] = [];

/** The trunk's [twist, bend, lean] (radians, see TRUNK) of cut `cut` at `p` of its swing, chained as `f` has it: one array, rewritten by each call. */
export const trunk = (cut: number, p: number, f?: Flow): number[] =>
  f?.exec && DEED[cut] ? through(DEED[cut], p, BODY) : along(TRACKS[cut], p, BODY, f);
