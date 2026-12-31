// The guards' chief gone, beaten (the user, 2026-12-31: "he teleports as he is beaten"): the current of his halberd
// (../current.ts) drawn in round him, all of him gone at once in one dry, heavy blow, then what still crackles and the dust that
// comes down. Low in all its parts: nothing in it whines, holds a note or rings. Two readings of it, VANISH the one he has.
import type { Current, Curve } from '../current';

/** Seconds the current gathers for before he is gone: the sound starts that long before it. */
export const GATHERS = 1;
/** Seconds of near silence just before the blow, the air held: it is what makes it dry. */
const HELD = 0.035;
const FULL = GATHERS - HELD;
/** `c`, its times counted from the blow, nothing before it. */
const gone = (c: Curve): Curve => [[0, 0], ...c.map(([t, v]) => [t + GATHERS, v] as const)];

/**
 * All of it drawn in evenly, a swell, then shut like a door. Under his last word (it ends 0.2 s before the blow), so faint
 * till then.
 */
export const DRAWN_IN: Current = {
  buzz: [
    {
      hz: [
        [0, 34],
        [0.6, 52],
        [FULL, 118],
      ],
      band: [
        [0, 170],
        [0.6, 320],
        [FULL, 900],
      ],
      q: 0.7,
      vol: [
        [0, 0],
        [0.3, 0.04],
        [0.7, 0.1],
        [FULL - 0.02, 0.27],
        [FULL, 0],
      ],
      rough: 0.24,
      body: 0.42,
    },
  ],
  sparks: [
    {
      rate: [
        [0, 25],
        [0.6, 120],
        [FULL, 900],
      ],
      band: [
        [0, 800],
        [FULL, 2300],
      ],
      q: 1.4,
      vol: [
        [0, 0],
        [0.7, 0.07],
        [FULL - 0.02, 0.18],
        [FULL, 0],
      ],
    },
    // The blow's edge.
    {
      rate: [[0, 4800]],
      band: [[0, 1900]],
      q: 0.6,
      vol: gone([
        [0, 0],
        [0.0006, 0.42],
        [0.02, 0.22],
        [0.06, 0.05],
        [0.11, 0],
      ]),
    },
    // What still crackles where he was, ever rarer.
    {
      rate: gone([
        [0, 190],
        [0.5, 60],
        [1.5, 9],
      ]),
      band: gone([
        [0, 1700],
        [1.5, 1000],
      ]).map(([t, v]) => [t, v || 1700] as const),
      q: 1.8,
      vol: gone([
        [0.05, 0],
        [0.12, 0.42],
        [0.6, 0.3],
        [1.5, 0],
      ]),
    },
  ],
  blow: {
    air: [
      [120, 420, 420, 0.8, 0.25, FULL - 0.25, HELD, 0.25, 0.4],
      [420, 250, 85, 0.6, GATHERS, 0.008, 0.85, 1.9, 0.2],
      [230, 170, 70, 0.6, GATHERS + 0.03, 0.03, 0.6, 1.3, 0.2],
      [1100, 760, 330, 0.7, GATHERS, 0.003, 0.32, 0.6, 0.4],
      // The dust.
      [620, 460, 240, 0.6, GATHERS + 0.1, 0.25, 1.4, 0.75, 0.6],
    ],
    steel: [
      [84, -2.2, GATHERS, 0.008, 0.45, 0.6],
      [171, -3, GATHERS, 0.002, 0.2, 0.34],
    ],
  },
  drive: 1.4,
  glue: 0.3,
};

/**
 * It catches in jerks, each closer to the last, and he is torn away in two: a crack, then the air that falls in where he stood,
 * heavier; longer to die down, by fits.
 */
export const TORN_AWAY: Current = {
  buzz: [
    {
      hz: [
        [0, 46],
        [FULL, 92],
      ],
      band: [
        [0, 260],
        [FULL, 1200],
      ],
      q: 0.8,
      vol: [
        ...[0.04, 0.32, 0.54, 0.7, 0.81, 0.89].flatMap((t, i): Curve => {
          const v = 0.1 + 0.09 * i;
          return [
            [t, 0.02],
            [t + 0.015, v],
            [t + 0.07, v * 0.3],
          ];
        }),
        [FULL - 0.002, 0.6],
        [FULL, 0],
      ],
      rough: 0.34,
      body: 0.35,
    },
    // It lets go of the ground in fits.
    {
      hz: gone([
        [0, 74],
        [1.4, 31],
      ]).map(([t, v]) => [t, v || 74] as const),
      band: gone([
        [0, 520],
        [1.4, 210],
      ]).map(([t, v]) => [t, v || 520] as const),
      q: 0.8,
      vol: gone([
        [0.2, 0],
        [0.23, 0.26],
        [0.34, 0.03],
        [0.52, 0.03],
        [0.54, 0.17],
        [0.63, 0.02],
        [0.98, 0.02],
        [1, 0.09],
        [1.1, 0],
      ]),
      rough: 0.4,
      body: 0.4,
    },
  ],
  sparks: [
    {
      rate: [[0, 5200]],
      band: [[0, 2400]],
      q: 0.6,
      vol: gone([
        [0, 0],
        [0.0006, 0.62],
        [0.015, 0.3],
        [0.05, 0.05],
        [0.09, 0],
      ]),
    },
    {
      rate: gone([
        [0, 260],
        [0.7, 90],
        [1.7, 7],
      ]),
      band: gone([
        [0, 2100],
        [1.7, 1100],
      ]).map(([t, v]) => [t, v || 2100] as const),
      q: 2,
      vol: gone([
        [0.08, 0],
        [0.2, 0.42],
        [0.7, 0.32],
        [1.7, 0],
      ]),
    },
  ],
  blow: {
    air: [
      [900, 620, 260, 0.7, GATHERS, 0.002, 0.16, 0.7, 0.3],
      [300, 210, 75, 0.6, GATHERS + 0.07, 0.012, 0.75, 2, 0.35],
      [560, 420, 220, 0.6, GATHERS + 0.25, 0.3, 1.3, 0.6, 0.7],
    ],
    steel: [
      [128, -3, GATHERS, 0.002, 0.14, 0.4],
      [73, -1.8, GATHERS + 0.07, 0.006, 0.5, 0.8],
    ],
  },
  drive: 1.1,
  glue: 0.4,
};

export const VANISH = DRAWN_IN;
