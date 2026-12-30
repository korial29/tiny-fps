// The marine's two shots, chosen by ear by the user (2026-12-30) over an energy weapon's.
import type { Recipe, Struck } from '../types';

/** What each is played at for the own gun, dB over the weapons' bus (LEVELS in ../../audio.ts). */
export const SHOT_DB = { pistol: -4, rifle: -5.5 };

/** The slide of a pistol at its stop, and shut. */
const SLIDE: Struck['modes'] = [
  [1430, 0.006, 0.8],
  [2670, 0.006, 1],
  [4180, 0.004, 0.8],
  [6890, 0.003, 0.5],
];
/** The rifle's bolt carrier in its tube: heavier. */
const BOLT: Struck['modes'] = [
  [820, 0.006, 0.9],
  [1690, 0.005, 1],
  [2950, 0.004, 0.8],
  [5210, 0.003, 0.5],
];

/**
 * A service pistol: the crack, the muzzle's blast losing its highs in some 10 ms, the push in the
 * chest, the slide back at 26 ms and shut at 58, then the open air giving it back, darker and darker.
 */
export const PISTOL: Recipe = {
  drive: 1.4,
  vol: 0.95,
  secs: 0.9,
  blasts: [
    [0, 0.0004, 1.6],
    [0.0002, 0.0032, 1.3],
  ],
  noise: [
    { hz: 2600, keep: 'high', tau: 0.0024, vol: 1.1 },
    { hz: [7500, 900], keep: 'low', tau: 0.007, vol: 0.85 },
    { hz: 560, q: 0.7, tau: 0.017, vol: 0.5 },
    { hz: 190, q: 0.7, tau: 0.028, vol: 0.5 },
    { hz: [2600, 420], keep: 'low', rise: 0.012, tau: 0.13, vol: 0.05 },
    { late: 0.026, hz: 3400, tau: 0.004, vol: 0.12 },
    { late: 0.058, hz: 2700, tau: 0.005, vol: 0.1 },
  ],
  struck: [
    {
      vol: 0.42,
      modes: [
        [96, 0.026, 1],
        [163, 0.016, 0.6],
      ],
    },
    { late: 0.026, vol: 0.09, modes: SLIDE },
    { late: 0.058, vol: 0.1, modes: SLIDE },
  ],
  echoes: [
    [0.0061, 0.3, 2600],
    [0.047, 0.055, 1500],
    [0.083, 0.045, 1100],
    [0.137, 0.028, 800],
  ],
};

/**
 * A suppressed assault rifle, 20 a second: the can takes the crack and the tail away, a short dull
 * push, gas let out, and the bolt in the gap.
 */
export const RIFLE: Recipe = {
  drive: 1.7,
  vol: 0.95,
  secs: 0.35,
  blasts: [[0, 0.0018, 1.2]],
  noise: [
    { hz: [3600, 900], keep: 'low', tau: 0.0055, vol: 0.9 },
    { hz: 760, q: 0.7, tau: 0.0075, vol: 0.7 },
    { hz: 230, q: 0.7, tau: 0.009, vol: 0.6 },
    { late: 0.001, hz: [3800, 1900], q: 0.6, rise: 0.001, tau: 0.009, vol: 0.22 },
    { late: 0.026, hz: 3000, tau: 0.003, vol: 0.1 },
    { hz: [1200, 350], keep: 'low', rise: 0.015, tau: 0.05, vol: 0.01 },
  ],
  struck: [
    {
      vol: 0.4,
      modes: [
        [104, 0.01, 1],
        [212, 0.007, 0.7],
      ],
    },
    { late: 0.026, vol: 0.13, modes: BOLT },
  ],
  echoes: [[0.0052, 0.14, 1800]],
};
