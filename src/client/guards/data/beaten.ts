// The guards' chief beaten, over his guard (caves/cast/beaten.ts, the scene `escape`; the user, 2026-12-31): the last blow throws him
// back, he drops on his left knee and catches himself on his halberd, gets his breath with his head hanging, raises it to say
// his last line, then plants himself till he is gone. Seconds from the scene's start; his words from escape.data.ts.
import { CHARGE, SAYS, VANISH } from '../../caves/cast/escape.data';
import type { Key } from '../../caves/cast/track';
import { STAND } from './carry';
import type { Keys, Moment } from './moment';

/** The butt of his halberd takes the ground, then his knee: from when to when. */
export const PLANTS = [0.34, 0.52] as const;
export const KNEELS = [0.4, 0.7] as const;
/** Where his halberd's butt is, his left knee's joint, and the way from it to the ankle: to his right, up, ahead of his place. */
export const GROUND = {
  butt: [0.272, 0.004, 0.382],
  knee: [-0.145, 0.112, -0.07],
  shin: [0.07, 0.066, -0.9954],
} as const;

/** On his knee, his head up. */
const KNELT: Moment = {
  hips: [0.03, -0.42, -0.08],
  pelvis: [9, 5, 2],
  spine: [-4, 6, 2],
  chest: [-10, 5, 3],
  head: [0, 3, 2],
  left: [-0.05, -0.5, 0, 6, -78],
  right: [0.05, 0.2, 0, -8, 0],
  at: [0.24, 0.12, 0.4],
  way: [-30, 89],
  grip: [1.177, 1.004],
  edge: [-35],
  fists: [49.3, -18.7],
};
/** The same, but by so much. */
const but = (by: Partial<Moment>): Moment => ({
  ...KNELT,
  ...Object.fromEntries(
    Object.entries(by).map(([part, v]) => [
      part,
      KNELT[part as keyof Moment].map((n, i) => n + v[i]),
    ]),
  ),
});
const w = (from: number) => SAYS + from;

export const BEATEN: Keys = [
  [0, STAND],
  // His halberd's butt comes round his left leg and before his shins, never through them nor his tabard.
  [
    0.13,
    {
      ...STAND,
      hips: [-0.04, -0.09, -0.1],
      pelvis: [21.9, -3.1, -6.2],
      spine: [3, -5, -2],
      chest: [0.8, -7.5, -3.6],
      head: [7, -9, 8],
      left: [-0.07, -0.36, 0.06, 26, -22],
      right: [0.05, 0.2, 0, -5, 5],
      at: [0.072, 0.035, 0.46],
      way: [-59.5, 41.5],
      grip: [0.987, 0.689],
      edge: [-3],
      fists: [38.3, 11.8],
    },
  ],
  [
    0.23,
    {
      hips: [-0.01, -0.15, -0.1],
      pelvis: [15.1, -8.1, -1.5],
      spine: [3, -5, -2],
      chest: [-5.8, -5.3, -0.5],
      head: [3, 0, 6],
      left: [-0.07, -0.36, 0.06, 26, -22],
      right: [0.05, 0.2, 0, -5, 5],
      at: [0.209, -0.016, 0.496],
      way: [-59.7, 42.5],
      grip: [0.883, 0.667],
      edge: [-15],
      fists: [21.6, 4.8],
    },
  ],
  [
    0.34,
    {
      hips: [0.05, -0.23, -0.1],
      pelvis: [10, 14.8, 4.7],
      spine: [-4, 9, 3],
      chest: [-17, 9.9, 5.4],
      head: [-4, 16, -3],
      left: [-0.05, -0.5, 0.02, 15, -54],
      right: [0.05, 0.2, 0, -8, 0],
      at: [0.164, 0.113, 0.537],
      way: [-52.6, 75.1],
      grip: [1.13, 0.921],
      edge: [-30],
      fists: [36, -10.8],
    },
  ],
  // His knee strikes, and he goes on down over the shaft.
  [
    0.7,
    but({
      hips: [0.01, 0.01, 0.05],
      pelvis: [0.8, 8, -1.5],
      spine: [1, 7, 1],
      chest: [-7, 2, 3],
      head: [-3, 21, -6],
      at: [-0.013, -0.075, 0.049],
      way: [-19.7, -9.2],
      fists: [-8.9, -5.5],
    }),
  ],
  [
    0.93,
    but({
      hips: [0.02, -0.02, -0.05],
      pelvis: [-1, 10, 4],
      spine: [-3, 8, 2],
      chest: [-3, 9, 3],
      head: [-7, 27, -8],
      way: [3, 1],
    }),
  ],
  [
    1.28,
    but({
      hips: [0.01, 0, -0.08],
      pelvis: [1, 9, 1],
      spine: [0, 6, 3],
      chest: [1, 5, 0],
      head: [4, 24, -3],
      way: [-3, 0],
    }),
  ],
  // His head comes up, his eyes before it.
  [
    w(0.02),
    but({
      hips: [-0.01, 0.01, -0.06],
      pelvis: [0, 6, -1],
      spine: [1, 4, 1],
      chest: [2, 3, -1],
      head: [6, 17, 2],
      way: [2, 1],
    }),
  ],
  [
    w(0.5),
    but({
      hips: [-0.015, 0.01, -0.02],
      pelvis: [2, 3, -2],
      spine: [1, 1, 0],
      chest: [3, 0, -2],
      head: [2, 4, 4],
      way: [-4, 1],
    }),
  ],
  [
    w(0.95),
    but({
      hips: [0, 0, -0.05],
      pelvis: [1, 4, 0],
      spine: [0, 2, 1],
      chest: [0, 1, 1],
      head: [-2, 0, 1],
      way: [3, 0],
    }),
  ],
  // He leans in on "convict".
  [
    w(1.46),
    but({
      hips: [0.015, 0, 0.03],
      pelvis: [3, 3, 1],
      spine: [2, 2, 1],
      chest: [4, 3, 1],
      head: [1, 1, -4],
      way: [2, -1],
    }),
  ],
  [
    w(1.95),
    but({
      hips: [0.02, 0, -0.01],
      pelvis: [1, 1, 2],
      spine: [-1, 2, 2],
      chest: [-1, 2, 2],
      head: [3, 4.5, -2],
      way: [1, 0],
    }),
  ],
  [
    w(2.5),
    but({
      hips: [-0.01, 0.01, -0.04],
      pelvis: [-1, 1, -1],
      spine: [-1, -1, -1],
      chest: [-2, -2, -1],
      head: [0, -3, 1],
      way: [-4, 1],
    }),
  ],
  [
    w(3.06),
    but({
      hips: [-0.02, 0.01, -0.02],
      pelvis: [0, 0, -2],
      spine: [0, -2, -2],
      chest: [1, -3, -2],
      head: [-2, -4, 3],
      way: [-2, 2],
    }),
  ],
  // He settles his weight, then pushes up on the shaft as the energy gathers.
  [
    CHARGE - 0.02,
    but({
      hips: [0.01, -0.01, 0.01],
      pelvis: [2, 5, 1],
      spine: [1, 2, 1],
      chest: [2, 2, 2],
      head: [0, 0, 1],
      way: [4, -1],
    }),
  ],
  [
    CHARGE + 0.5,
    but({
      hips: [-0.01, 0.03, 0.08],
      pelvis: [-1, -7, -2],
      spine: [-1, -5, -1],
      chest: [0, -5, -2],
      head: [1, 3, -1],
      way: [-2, 1.5],
    }),
  ],
  [
    VANISH - 0.08,
    but({
      hips: [-0.005, 0.02, 0.06],
      pelvis: [0, -5, -1],
      spine: [-1, -5, -1],
      chest: [0, -5, -1],
      head: [-1, 2.5, 0],
      way: [-3, 1.5],
    }),
  ],
  [
    VANISH + 0.5,
    but({
      hips: [0, 0.02, 0.05],
      pelvis: [1, -5, 0],
      spine: [0, -4, 0],
      chest: [1, -4, 0],
      head: [0, 2.5, 1],
      way: [-2, 2],
    }),
  ],
];

/**
 * The air in his chest, 0 out to 1 full: knocked out of him, got back in gasps no two alike; in before his words, out on them; held
 * as the energy gathers.
 */
export const AIR: readonly Key[] = [
  [0, 0.45],
  [0.16, 0],
  [0.45, 0.62],
  [0.72, 0.08],
  [1.02, 0.95],
  [1.22, 0.2],
  [w(-0.05), 0.92],
  [w(0.72), 0.4],
  [w(0.9), 0.52],
  [w(1.9), 0.02],
  [w(2.24), 0.86],
  [w(3.2), 0.3],
  [w(3.3), 0.34],
  [w(3.76), 0.06],
  [w(4.08), 0.74],
  [VANISH + 0.2, 0.62],
];
/** What it moves, from empty to full, each so many seconds after it: the chest and the spine open (degrees), his head against them, his collarbones up, the right then the left, his hips (metres). */
export const HEAVES = {
  chest: [8.5, 0],
  spine: [4.5, 0.05],
  head: [6, 0.1],
  collar: [9, 0.04, 6.5, 0.09],
  hips: [0.012, 0.07],
} as const;
/** His arms shake on the shaft: how far it leans, degrees, aside and up, and how many times a second; more so as he pushes up. */
export const SHAKES = { by: [0.5, 0.35], hz: [6.1, 7.7], push: 1.2 };
/** How much of the wandering of his guard the shaft keeps, its butt on the ground. */
export const WANDERS = 0.35;

/** The light of his blade: it fails with the blow, glows, and comes back as the energy gathers. */
export const POWER: readonly Key[] = [
  [0, 1],
  [0.09, 0.3],
  [0.15, 0.75],
  [0.27, 0.1],
  [0.38, 0.42],
  [0.55, 0.06],
  [CHARGE - 0.1, 0.09],
  [CHARGE + 0.12, 0.34],
  [CHARGE + 0.2, 0.2],
  [CHARGE + 0.45, 0.66],
  [CHARGE + 0.54, 0.52],
  [VANISH - 0.04, 1],
];
/** How far its glow flickers under that while it is low, and how many times a second. */
export const FLICKERS = { by: 0.07, hz: 5.3 };
/** From then on his eyes are on the player. */
export const LOOKS = 1.2;
