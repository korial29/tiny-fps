// What the chief's whirl sounds like, from its first turn to his last breath (slam.ts has the family's rules).
import { WHIRL } from '../../../../shared/caves/chief/data';
import { TICK_HZ } from '../../../../shared/constants/core';
import type { Air } from '../../katana/forge';
import type { Current } from '../current';
import { burst, fluttered, held, over, steady } from './curves';

const [GATHER, SPENT] = [WHIRL.warn / TICK_HZ, WHIRL.after / TICK_HZ];

/** The whirl gathers speed: a turbine that whirs up, its blades chopping the air evenly, faster and faster. */
export const WHIRL_WIND: Current = {
  buzz: [
    {
      hz: over(GATHER, [
        [0, 210],
        [1, 520],
      ]),
      band: over(GATHER, [
        [0, 540],
        [1, 1600],
      ]),
      q: 1.6,
      vol: fluttered(
        over(GATHER, [
          [0, 0.75],
          [0.9, 1],
          [1, 0.6],
        ]),
        17,
        30,
        0.92,
      ),
      rough: 0.05,
    },
  ],
  sparks: [
    {
      rate: held(9000),
      band: over(GATHER, [
        [0, 540],
        [1, 1500],
      ]),
      q: 1,
      vol: fluttered(
        over(GATHER, [
          [0, 0.8],
          [1, 0.9],
        ]),
        17,
        30,
        0.92,
      ),
    },
  ],
  drive: 1.2,
};
/** At full speed: the same, held, under its sweeps. */
export const WHIRL_RUNS: Current = {
  buzz: [
    { hz: held(520), band: held(1500), q: 1.8, vol: steady(0.5), rough: 0.06 },
    { hz: held(94), band: held(420), q: 0.9, vol: steady(0.8), rough: 0.2, body: 0.5 },
  ],
  sparks: [{ rate: held(9000), band: held(1100), q: 0.8, vol: steady(0.5) }],
  drive: 1,
};
/** The blade goes by, once a turn. */
export const PASS: Current = {
  buzz: [
    {
      hz: [
        [0, 96],
        [0.1, 188],
        [0.36, 70],
      ],
      band: [
        [0, 380],
        [0.1, 2100],
        [0.36, 420],
      ],
      q: 0.9,
      vol: [
        [0, 0],
        [0.05, 0.3],
        [0.1, 1],
        [0.18, 0.45],
        [0.36, 0],
      ],
      rough: 0.2,
      body: 0.35,
    },
  ],
  blow: {
    stray: 0.03,
    air: [[260, 1500, 320, 0.9, 0, 0.1, 0.28, 3, 0.6]],
    steel: [[104, -1, 0.05, 0.05, 0.2, 0.7]],
  },
  drive: 1.2,
  glue: 0.45,
};
/** In it: the arc through him, and all the turn's weight that throws him off. */
export const WHIRL_HIT: Current = {
  buzz: [
    {
      hz: [
        [0, 420],
        [0.06, 130],
        [0.34, 60],
      ],
      band: [
        [0, 3200],
        [0.1, 800],
        [0.34, 400],
      ],
      q: 0.9,
      vol: burst(0.7, 0.34),
      rough: 0.22,
      body: 0.4,
    },
  ],
  sparks: [
    { rate: held(4600), band: held(4400), q: 0.7, vol: burst(0.6, 0.06, 0.0004) },
    {
      rate: [
        [0, 2200],
        [0.5, 100],
      ],
      band: held(4600),
      q: 1.3,
      vol: [
        [0, 0],
        [0.04, 0.4],
        [0.2, 0.3],
        [0.5, 0],
      ],
    },
  ],
  blow: {
    air: [[700, 1300, 300, 1, 0.04, 0.06, 0.34, 1, 0.5]],
    steel: [
      [98, -2, 0, 0.002, 0.3, 0.85],
      [205, -3, 0, 0.001, 0.14, 0.35],
    ],
  },
  drive: 1.2,
  glue: 0.55,
};
/** It runs down: slower and slower, choking, to a stop. */
const DOWN = Math.min(0.95, SPENT * 0.6);
export const WHIRL_OFF: Current = {
  buzz: [
    {
      hz: over(DOWN, [
        [0, 500],
        [0.4, 180],
        [1, 34],
      ]),
      band: over(DOWN, [
        [0, 1500],
        [0.4, 760],
        [1, 190],
      ]),
      q: 1.1,
      vol: fluttered(
        over(DOWN, [
          [0, 0],
          [0.03, 1],
          [0.6, 0.6],
          [1, 0],
        ]),
        24,
        5,
        0.85,
      ),
      rough: 0.22,
      body: 0.35,
    },
  ],
  sparks: [
    {
      rate: held(130),
      band: held(2800),
      q: 1.8,
      vol: over(DOWN, [
        [0, 0],
        [0.05, 0.4],
        [1, 0],
      ]),
    },
  ],
  drive: 1.1,
};

/** One breath of a big man, `late`, `k` as strong: out through an open mouth, then drawn in, hoarse. */
const pant = (late: number, k: number): Air[] => [
  [700, 620, 430, 2, late, 0.04, 0.26, 3.4 * k, 0.35],
  [1240, 1120, 850, 2.6, late, 0.04, 0.24, 2.4 * k, 0.35],
  [2500, 2300, 1900, 2.4, late, 0.03, 0.18, 0.9 * k],
  [300, 270, 210, 3, late, 0.05, 0.2, 2 * k, 0.9],
  [900, 1350, 1200, 2.2, late + 0.27, 0.13, 0.07, 1.7 * k, 0.5],
  [2800, 3500, 3300, 2, late + 0.27, 0.12, 0.06, 0.7 * k, 0.4],
];
/** Out of breath, as long as he is open (WHIRL.after): the signal to strike. */
export const WINDED: Current = {
  blow: {
    air: [
      [0.1, 1],
      [0.4, 0.85],
      [0.68, 0.65],
    ].flatMap(([at, k]) => pant(at * SPENT, k)),
    steel: [],
  },
  drive: 1,
};
