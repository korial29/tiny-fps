// What the ninja's repeating crossbow is made of (the user, 2026-12-31: a fast crossbow with a magazine, its bolts of
// energy; and his taste for the guns: airy, no hollow ring, no saturation, nothing piercing). Summed clean, without
// the shots' drive (guns/types.ts Recipe.drive): their weight comes from the glue, which bends no wave (glue.ts), and
// each is brought to its own peak (MIX), so that a recipe's `vol` is 1.
import { latch, mechanism, palm, rub } from '../guns/contact';
import type { Contact } from '../guns/contact';
import type { Noise, Recipe } from '../guns/types';

/** Heat let out in the air: a band falling as it cools, catching as fat in a pan does. */
const hiss = (late: number, hz: readonly [number, number], tau: number, vol: number): Noise => ({
  late,
  hz,
  q: 0.5,
  rise: 0.006,
  tau,
  vol,
  grit: 0.6,
});

/** Sparks at `at` (seconds, strength): each a snap of 1 to 2 ms, no two at one pitch nor evenly apart. */
const crackle = (at: readonly (readonly [number, number])[], vol: number): Noise[] =>
  at.map(([late, share], i) => ({
    late,
    hz: 1700 + 600 * ((i * 1.618) % 3),
    q: 0.6,
    rise: 0.0004,
    tau: 0.0011 + 0.0004 * (i % 3),
    vol: vol * share,
  }));

/**
 * A bolt loosed, five a second: gone before the next. The steel string's snap, its slap at the end of its run 7 ms
 * later, both limbs' thump under them, damped in two swings or they would ring; then the bolt's short hot hiss.
 */
export const SHOT: Recipe = {
  vol: 1,
  secs: 0.19,
  blasts: [
    [0, 0.0014, 0.55],
    [0.007, 0.0042, 0.6],
  ],
  noise: [
    { hz: 2900, q: 0.6, tau: 0.0028, vol: 0.55 },
    { hz: [4200, 800], keep: 'low', tau: 0.006, vol: 0.5 },
    { late: 0.007, hz: 1250, q: 0.6, tau: 0.007, vol: 0.5 },
    { late: 0.007, hz: 420, q: 0.6, tau: 0.018, vol: 0.55 },
    { late: 0.007, hz: 170, q: 0.7, tau: 0.028, vol: 0.65 },
    hiss(0.012, [3600, 1300], 0.034, 0.34),
  ],
  struck: [
    // The string: steel, held by its cams, five modes with no root.
    {
      vol: 0.2,
      modes: [
        [610, 0.006, 0.8],
        [1130, 0.005, 1],
        [1870, 0.004, 0.9],
        [2930, 0.003, 0.6],
        [4270, 0.002, 0.4],
      ],
    },
    // The limbs, heavier than the pistol's push.
    {
      late: 0.007,
      vol: 0.6,
      modes: [
        [87, 0.024, 1],
        [139, 0.016, 0.7],
        [223, 0.009, 0.4],
      ],
    },
  ],
};

/** A bolt bursting on anything: a dull pop, then what it struck sizzling and crackling. */
export const HIT: Recipe = {
  vol: 1,
  secs: 0.42,
  blasts: [[0, 0.0022, 0.7]],
  noise: [
    { hz: [3800, 700], keep: 'low', tau: 0.012, vol: 0.45 },
    { hz: 330, q: 0.6, tau: 0.018, vol: 0.35 },
    hiss(0.004, [3300, 1500], 0.075, 0.3),
    { ...hiss(0.03, [2300, 1200], 0.09, 0.14), grit: 1 },
    ...crackle(
      [
        [0.021, 0.9],
        [0.038, 0.6],
        [0.047, 1],
        [0.073, 0.7],
        [0.088, 0.45],
        [0.119, 0.75],
        [0.151, 0.4],
        [0.166, 0.5],
        [0.213, 0.35],
        [0.262, 0.2],
      ],
      0.5,
    ),
  ],
};

/** Under it on a body: flesh and cloth, dense, no pitch, its highs swallowed. */
export const THUD: Recipe = {
  vol: 1,
  secs: 0.2,
  blasts: [[0, 0.0055, 0.9]],
  noise: [
    { hz: [700, 200], keep: 'low', q: 0.6, rise: 0.001, tau: 0.024, vol: 0.9 },
    { hz: 150, q: 0.6, tau: 0.032, vol: 0.6 },
    { hz: 900, q: 0.5, rise: 0.001, tau: 0.006, vol: 0.3 },
  ],
};

/** Seconds into its part: the battery out of its bay; the new one slapped home, after it has slid in. */
const LEAVES = 0.12;
export const SLAP = 0.08;

/** The battery's box in its steel bay: a heavy piece, blunt. */
const bay = (seed: number, late: number, vol: number): Contact => ({
  seed,
  late,
  vol,
  hits: [
    [0, 1],
    [0.009, 0.6],
    [0.019, 0.35],
  ],
  snap: [1500, 0.0022, 0.9],
  metal: [360, 3900, 18, 4, 0.7],
  mass: [0.002, 260, 0.011, 1],
});

/** The battery unlatched, its contacts parting with a spark or two, and drawn out. */
export const OUT: Recipe = mechanism(
  0.24,
  [latch(71, 0, 0.35, 3300), bay(72, 0.006, 0.3), bay(73, LEAVES, 0.4)],
  [
    ...rub(0.02, LEAVES - 0.02, 2900, 0.09),
    ...crackle(
      [
        [0.031, 1],
        [0.044, 0.6],
      ],
      0.12,
    ),
  ],
  1,
);

/** The new one slid in, then slapped home by the palm, its latch shutting on it. */
export const HOME: Recipe = mechanism(
  0.27,
  [bay(74, 0, 0.3), bay(75, SLAP + 0.004, 0.75), latch(76, SLAP + 0.022, 0.5, 3200)],
  [...rub(0.012, SLAP - 0.014, 2900, 0.09), ...palm(0.8).map(n => ({ ...n, late: SLAP }))],
  1,
);

/** The string drawn back over `secs` from `late`: steel on its cams, the limbs creaking low under it, more as they bend. */
const pull = (late: number, secs: number, vol: number): Noise[] => [
  ...rub(late, secs, 2300, vol),
  { late, hz: 260, q: 0.6, rise: 0.9 * secs, tau: 0.01, vol: 1.1 * vol, grit: 0.9 },
];

/** The string caught by the lock: small, hard, with the limbs' weight behind it. */
const caught = (seed: number, late: number, vol: number): Contact[] => [
  latch(seed, late, 0.6 * vol, 3000),
  { ...bay(seed + 1, late + 0.003, vol), hits: [[0, 1]] },
];

/** The string drawn back and caught, then the bolt lighting up on it: heat breathing in, soft, two sparks in it. */
export const READY: Recipe = mechanism(
  0.4,
  caught(77, 0.13, 0.5),
  [
    ...pull(0, 0.125, 0.16),
    { late: 0.13, hz: 1500, q: 0.5, rise: 0.09, tau: 0.045, vol: 0.13, grit: 0.4 },
    { late: 0.13, hz: 480, q: 0.6, rise: 0.08, tau: 0.04, vol: 0.12, grit: 0.3 },
    ...crackle(
      [
        [0.171, 0.8],
        [0.203, 1],
        [0.238, 0.5],
      ],
      0.12,
    ),
  ],
  1,
);

/** It comes to hand: the string alone, shorter. */
export const DRAWN: Recipe = mechanism(0.2, caught(79, 0.1, 0.5), pull(0, 0.095, 0.16), 1);

/** Of each: how much its quieter parts are brought up (glue.ts), and its peak. The reload's keep 6 dB of headroom, as the marine's. */
export const MIX = {
  shot: [0.5, 0.92],
  hit: [0.25, 0.85],
  thud: [0.3, 0.8],
  out: [0.15, 0.42],
  home: [0.15, 0.5],
  ready: [0.15, 0.42],
  drawn: [0.15, 0.38],
} as const satisfies Record<string, readonly [glue: number, peak: number]>;
