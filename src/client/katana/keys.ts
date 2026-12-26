import { chained } from '../../shared/blade';
import { CUTS } from '../../shared/constants/blade';
import { CUT, SPECIAL_CUT } from '../../shared/types';
import type { Vec3 } from '../mesh';
import { GUARD } from './poses';
import { clamp } from '../../shared/maths/clamp';
import { sum } from './maths';
import { cross } from '../mesh';
import { JOINED, LEAD, PARTED } from './flow';
import type { Flow, Link, Track } from './flow';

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
 * the cut rolled `roll` radians to the left of upright (a key's fifth number: its own share of it).
 * The blade stays ahead in that plane; it rises with the hands over the head and comes down as they
 * drop, and never swings out to a side.
 */
const held = (roll: number, x: number, y: number, z: number): number[] => {
  const n: Vec3 = [Math.cos(roll), Math.sin(roll), 0];
  const a: Vec3 = [x, y - SHOULDERS[1], z - SHOULDERS[2]];
  const o = sum([a, 1], [n, -a[0] * n[0] - a[1] * n[1]]);
  const l = sum([o, 1 / Math.hypot(...o)]);
  return [x, y, z, ...sum([l, Math.cos(WRISTS)], [cross(l, n), Math.sin(WRISTS)])];
};
const swung = (roll: number, keys: number[][]) => [
  [0, ...GUARD],
  ...keys.map(([s, x, y, z, k = 1]) => [s, ...held(roll * k, x, y, z)]),
  [1, ...GUARD],
];
/** A key of a cut turned round, left for right: the grip's x. */
const mirror = ([s, x, y, z, ...k]: number[]) => [s, -x, y, z, ...k];
/**
 * The cut from the left, on a diagonal: the hands drawn to the left with the blade raised over the
 * left shoulder, then down across the body, the blade through the middle of the view at the strike,
 * to low on the right with the point ahead.
 *
 * The four plain cuts are timed as in kenjutsu (the user, 2026-12-26: realistic, not a film's duel):
 * up in the first ticks, the blade hanging there a moment, then all of the way down in four ticks
 * round the strike, stopped clean a little past where it stays, held (zanshin), and slowly back.
 */
const ACROSS = (s: number) => [
  [0.14, -0.15, -0.125, 0.43],
  [0.225, -0.25, -0.055, 0.395],
  [0.285, -0.27, -0.045, 0.39],
  [s - 0.058, -0.17, -0.095, 0.455],
  [s, 0.2, -0.395, 0.395],
  [s + 0.05, 0.24, -0.475, 0.29],
  [s + 0.105, 0.225, -0.462, 0.275],
  [0.62, 0.23, -0.47, 0.265],
  [0.8, 0.18, -0.4, 0.33, 0.85],
  [0.92, 0.11, -0.3, 0.395, 0.4],
];
/** The cut from the right: the same turned round, shorter on the far side, where the right arm reaches across the body. */
const BACKHAND = (s: number) => [
  [0.14, 0.2, -0.14, 0.385],
  [0.225, 0.26, -0.07, 0.385],
  [0.285, 0.275, -0.05, 0.385],
  [s - 0.056, 0.18, -0.105, 0.45],
  [s, -0.145, -0.44, 0.365],
  [s + 0.054, -0.155, -0.49, 0.325],
  [s + 0.115, -0.14, -0.475, 0.31],
  [0.63, -0.147, -0.478, 0.305],
  [0.82, 0, -0.36, 0.38, 0.3],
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
  [0.1, 0.035, -0.09, 0.44],
  [0.2, 0.02, 0.14, 0.32],
  [SLASH_TOP, 0.02, 0.205, 0.27],
  [0.345, 0.02, 0.12, 0.38],
  [s, 0, -0.45, 0.4],
  [s + 0.045, 0, -0.6, 0.21],
  [0.55, 0, -0.62, 0.17],
  [0.64, 0.004, -0.605, 0.175],
  [0.8, 0.025, -0.46, 0.29],
  [0.92, 0.05, -0.31, 0.39],
];
/** How far the plane of a cut across leans, and the arc's. */
const [ROLL, WIDE] = [0.7, 0.85];
/** How far across the arc's cut from the right goes on its far side, where the right arm reaches across the body. */
const FAR = 0.5;
const KEYS: number[][][] = [
  // Drawn back to the right hip, lunged out along the look with the arms straight, a little past
  // where it stays, held a beat.
  [
    [0, ...GUARD],
    [0.12, 0.095, -0.215, 0.345, 0.02, 0.56, 0.88],
    [0.24, 0.125, -0.165, 0.2, -0.08, 0.26, 1],
    [0.285, 0.12, -0.16, 0.2, -0.08, 0.24, 1],
    [strikeAt(0), 0.04, -0.12, 0.38, -0.02, 0.1, 1],
    [strikeAt(0) + 0.055, 0.036, -0.118, 0.395, -0.02, 0.09, 1],
    [strikeAt(0) + 0.12, 0.041, -0.123, 0.378, -0.02, 0.105, 1],
    [strikeAt(0) + 0.2, 0.04, -0.125, 0.38, -0.02, 0.11, 1],
    [0.78, 0.062, -0.19, 0.375, 0.05, 0.42, 0.88],
    [1, ...GUARD],
  ],
  swung(ROLL, ACROSS(strikeAt(1))),
  swung(-ROLL, BACKHAND(strikeAt(2))),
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

/**
 * What each cut is chained from, by CUT, whatever the cut before it (chained()): the hands gathering
 * under where it winds up as the last one lets go, in between the two planes.
 */
const LINKS: Record<number, Link> = {
  [CUT.LEFT]: { before: held(0.35, -0.15, -0.33, 0.28), at: held(0.65, -0.29, -0.18, 0.3) },
  [CUT.RIGHT]: { before: held(0.3, 0.2, -0.37, 0.35), at: held(-0.3, 0.14, -0.18, 0.44) },
  [CUT.SLASH]: { before: held(-0.3, -0.06, -0.32, 0.36), at: held(-0.1, -0.02, -0.12, 0.43) },
};

/**
 * The tracks of `tables` (each cut's keys, by CUT, the guard first and last), with their ways out into
 * the next cut and in from the last one by `links`: each way's keys go on past the hand-over with the
 * other's, so that the blade passes it at its speed.
 */
export const tracks = (tables: number[][][], links: Record<number, Link>): Track[] => {
  /** The first key of cut `c` a chain keeps: the top of its wind-up, its guard's pull left out. */
  const top = (c: number) => tables[c].findIndex(k => k[0] >= 0.18);
  return tables.map((plain, c) => {
    const { ticks } = CUTS[c];
    const next = chained(c);
    const { before, at } = links[next];
    const up = tables[next][top(next)];
    const lead = LEAD / ticks;
    // Kept to where the blade has stopped; a special holds its end longer.
    const stop = strikeAt(c) + (c < SPECIAL_CUT ? 0.21 : 0.31);
    const out = [
      ...plain.filter(k => k[0] < stop && k[0] < 1 - lead - 0.04),
      [1 - lead, ...before],
      [1, ...at],
      [1 + (up[0] * CUTS[next].ticks) / ticks, ...up.slice(1)],
    ];
    const own = links[c];
    const into = own && [[-LEAD / ticks, ...own.before], [0, ...own.at], ...plain.slice(top(c))];
    return { plain, into, out };
  });
};

const TRACKS = tracks(KEYS, LINKS);
/** The execution's thrust and its cut down (Flow.exec): the cuts' keys of before 2026-12-26, which its victim's poses are set on. */
const DEED: Record<number, number[][]> = {
  [CUT.THRUST]: [
    [0, ...GUARD],
    [0.3, 0.12, -0.16, 0.24, -0.08, 0.25, 1],
    [strikeAt(0), 0.04, -0.12, 0.38, -0.02, 0.1, 1],
    [strikeAt(0) + 0.2, 0.04, -0.12, 0.38, -0.02, 0.1, 1],
    [1, ...GUARD],
  ],
  [CUT.SLASH]: swung(0, [
    [0.14, 0.03, -0.06, 0.44],
    [SLASH_TOP, 0.02, 0.2, 0.28],
    [0.34, 0.02, 0.06, 0.44],
    [strikeAt(3), 0, -0.45, 0.4],
    [0.52, 0, -0.62, 0.16],
    [0.64, 0, -0.64, 0.12],
  ]),
};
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

const OTHER: number[] = [];
/** The values of `t` at `p`, as the flow `f` has it come and go, into `out`. */
export const along = (t: Track, p: number, out: number[], f?: Flow): number[] => {
  through(t.plain, p, out);
  const [k, way] =
    f && f.from > 0 && t.into && p < JOINED
      ? [f.from, t.into]
      : f && f.to > 0 && p > PARTED
        ? [f.to, t.out]
        : [0, t.plain];
  if (k > 0) {
    through(way, p, OTHER);
    for (let j = 0; j < out.length; j++) {
      out[j] += (OTHER[j] - out[j]) * k;
    }
  }
  return out;
};

/** The grip and the blade direction (x, y, z each) of cut `cut` at `p` of the swing, chained as `f` has it: one array, rewritten by each call. */
export const stroke = (cut: number, p: number, f?: Flow): number[] =>
  f?.exec && DEED[cut] ? through(DEED[cut], p, NOW) : along(TRACKS[cut], p, NOW, f);
