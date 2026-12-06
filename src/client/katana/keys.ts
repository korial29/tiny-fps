import { CUTS } from '../../shared/constants/blade';
import type { Vec3 } from '../mesh';
import { GUARD } from './poses';
import { clamp } from '../../shared/maths/clamp';
import { sum } from './maths';
import { cross } from '../mesh';

/** The share of cut `c`'s swing at which it strikes. */
export const strikeAt = (c: number) => CUTS[c].strike / CUTS[c].ticks;
/** The middle of the shoulders in the keys' space, which turns with the chest. */
const SHOULDERS = [0, -0.17, -0.08];
/** The angle the locked wrists hold the blade at, above the line from the shoulders to the grip, all through a cut. */
const WRISTS = 1;
/**
 * The keys of a cut that the arms swing and the wrists do not (the user, 2026-11-08: "the arms and
 * the chest go with the cut, the wrists do not move"): [share, grip x, y, z] between the guards,
 * the blade added to each, WRISTS above the line from the shoulders to the grip, in the plane of
 * the cut rolled `roll` radians to the left of upright. The blade stays ahead in that plane; it
 * rises with the hands over the head and comes down as they drop, and never swings out to a side.
 */
const swung = (roll: number, keys: number[][]) => [
  [0, ...GUARD],
  ...keys.map(([s, x, y, z]) => {
    const n: Vec3 = [Math.cos(roll), Math.sin(roll), 0];
    const a: Vec3 = [x, y - SHOULDERS[1], z - SHOULDERS[2]];
    const o = sum([a, 1], [n, -a[0] * n[0] - a[1] * n[1]]);
    const l = sum([o, 1 / Math.hypot(...o)]);
    return [s, x, y, z, ...sum([l, Math.cos(WRISTS)], [cross(l, n), Math.sin(WRISTS)])];
  }),
  [1, ...GUARD],
];
/** A key of a cut turned round, left for right: the grip's x. */
const mirror = ([s, x, y, z]: number[]) => [s, -x, y, z];
/**
 * The cut from the left, on a diagonal: the hands drawn to the left with the blade raised over the
 * left shoulder, then down across the body, the blade through the middle of the view at the strike,
 * to low on the right with the point ahead. `k` of the way across on the far side.
 */
const ACROSS = (s: number, k = 1) => [
  [0.12, -0.14, -0.12, 0.44],
  [0.24, -0.26, -0.06, 0.4],
  [s - 0.07, -0.16, -0.1, 0.46],
  [s, 0.18 * k, -0.38, 0.4],
  [0.5, 0.22 * k, -0.46, 0.3],
  [0.62, 0.24 * k, -0.5, 0.2],
  [0.8, 0.16 * k, -0.4, 0.3],
];
/** The arc's cut from the left: the cut across wound up further out, on a wider diagonal. */
const DIAGONAL = (s: number, k = 1) => [
  [0.14, -0.16, -0.1, 0.42],
  [0.3, -0.3, -0.02, 0.36],
  [s - 0.07, -0.18, -0.08, 0.44],
  [s, 0.21 * k, -0.36, 0.4],
  [0.56, 0.22 * k, -0.46, 0.3],
  [0.68, 0.24 * k, -0.5, 0.2],
  [0.84, 0.2 * k, -0.4, 0.3],
];
/** The share of the cut down's swing at the top of its wind-up, the blade over the head. */
export const SLASH_TOP = 0.28;
/** Raised over the head, the blade upright, down through the middle to the hands low at the hips and the point ahead. */
const SLASH = (s: number) => [
  [0.14, 0.03, -0.06, 0.44],
  [SLASH_TOP, 0.02, 0.2, 0.28],
  [0.34, 0.02, 0.06, 0.44],
  [s, 0, -0.45, 0.4],
  [0.52, 0, -0.62, 0.16],
  [0.64, 0, -0.64, 0.12],
];
/** How far the plane of a cut across leans, and the arc's. */
const [ROLL, WIDE] = [0.7, 0.85];
/** How far across the cuts from the right go on their far side, where the right arm reaches across the body. */
const FAR = 0.5;
const KEYS: number[][][] = [
  // Drawn back to the right hip, lunged out along the look with the arms straight, held a beat.
  [
    [0, ...GUARD],
    [0.3, 0.12, -0.16, 0.24, -0.08, 0.25, 1],
    [strikeAt(0), 0.04, -0.12, 0.38, -0.02, 0.1, 1],
    [strikeAt(0) + 0.2, 0.04, -0.12, 0.38, -0.02, 0.1, 1],
    [1, ...GUARD],
  ],
  swung(ROLL, ACROSS(strikeAt(1))),
  swung(-ROLL, ACROSS(strikeAt(2), FAR).map(mirror)),
  swung(0, SLASH(strikeAt(3))),
  // The lunge: drawn back deep to the hip, then the arms straight out on the point, held through
  // the throw forward.
  [
    [0, ...GUARD],
    [0.2, 0.13, -0.13, 0.26, -0.08, 0.3, 1],
    [strikeAt(4), 0.04, -0.12, 0.38, -0.02, 0.1, 1],
    [strikeAt(4) + 0.3, 0.04, -0.12, 0.38, -0.02, 0.1, 1],
    [1, ...GUARD],
  ],
  swung(WIDE, DIAGONAL(strikeAt(5))),
  swung(-WIDE, DIAGONAL(strikeAt(6), FAR).map(mirror)),
  // The leap: raised over the head as he jumps, held there to the top, then down on the foe as he
  // comes down, to the hands low and the point ahead.
  swung(0, [
    [0.12, 0.03, -0.04, 0.42],
    [0.3, 0.02, 0.2, 0.28],
    [0.55, 0.02, 0.2, 0.28],
    [strikeAt(7) - 0.07, 0.02, 0.04, 0.44],
    [strikeAt(7), 0, -0.45, 0.4],
    [0.8, 0, -0.62, 0.16],
    [0.9, 0, -0.64, 0.12],
  ]),
];

const NOW: number[] = [];

/** The keys `K` of [share, values...] at `p`, each value through its neighbours' slope (Catmull-Rom), into `out`. */
export const through = (K: number[][], p: number, out: number[]): number[] => {
  let i = K.length - 2;
  while (i > 0 && K[i][0] > p) {
    i--;
  }
  const [a, b] = [K[i], K[i + 1]];
  const h = b[0] - a[0];
  const u = clamp((p - a[0]) / h);
  const [u2, u3] = [u * u, u * u * u];
  for (let j = 1; j < a.length; j++) {
    const m0 = i ? (b[j] - K[i - 1][j]) / (b[0] - K[i - 1][0]) : 0;
    const m1 = K[i + 2] ? (K[i + 2][j] - a[j]) / (K[i + 2][0] - a[0]) : 0;
    out[j - 1] =
      (2 * u3 - 3 * u2 + 1) * a[j] +
      (u3 - 2 * u2 + u) * h * m0 +
      (3 * u2 - 2 * u3) * b[j] +
      (u3 - u2) * h * m1;
  }
  return out;
};

/** The grip and the blade direction (x, y, z each) of cut `cut` at `p` of the swing: one array, rewritten by each call. */
export const stroke = (cut: number, p: number): number[] => through(KEYS[cut], p, NOW);
