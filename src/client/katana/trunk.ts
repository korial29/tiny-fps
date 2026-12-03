import { strikeAt, through } from './keys';

/**
 * How the trunk moves through each cut, so that the shoulders and the arms carry the blade and not
 * the forearms alone: keys of [share, twist, bend, lean] in radians, the twist turning the chest
 * to the left, the bend forward and the lean to the left; all 0 in the guard. It coils the way the
 * wind-up goes and unwinds through the strike: a cut from the left turns left, then hard to the
 * right; a slash arches back, then folds over; a thrust draws the right shoulder back, then drives
 * it out with a lean into the point.
 */
const ACROSS_TRUNK = (s: number) => [
  [0, 0, 0, 0],
  [0.12, 0.3, -0.04, 0.06],
  [0.24, 0.55, -0.06, 0.1],
  [s - 0.07, 0.32, 0, 0.04],
  [s, 0, 0.06, -0.04],
  [0.5, -0.45, 0.12, -0.1],
  [0.62, -0.55, 0.14, -0.12],
  [0.8, -0.25, 0.06, -0.04],
  [1, 0, 0, 0],
];
/** A key of the cut from the left turned round: the twist and the lean the other way. */
const other = (k: number[]) => [k[0], -k[1], k[2], -k[3]];
const SLASH_TRUNK = (s: number) => [
  [0, 0, 0, 0],
  [0.14, 0, -0.1, 0],
  [0.28, 0.04, -0.26, 0],
  [0.34, 0.04, -0.2, 0],
  [s, 0, 0.16, 0],
  [0.52, 0, 0.4, 0],
  [0.64, 0, 0.42, 0],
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
    [0.3, -0.32, -0.04, 0],
    [strikeAt(0), 0.36, 0.2, 0.04],
    [strikeAt(0) + 0.2, 0.36, 0.2, 0.04],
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
const BODY: number[] = [];

/** The trunk's [twist, bend, lean] (radians, see TRUNK) of cut `cut` at `p` of its swing: one array, rewritten by each call. */
export const trunk = (cut: number, p: number): number[] => through(TRUNK[cut], p, BODY);
