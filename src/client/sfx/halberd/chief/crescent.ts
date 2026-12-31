// What the chief's crescent sounds like: held back, let go, in flight, sent back at him (slam.ts has the family's rules).
import { CRESCENT } from '../../../../shared/caves/chief/data';
import { TICK_HZ } from '../../../../shared/constants/core';
import type { Current, Curve } from '../current';
import { burst, held, over, steady } from './curves';

const HOLD = CRESCENT.warn / TICK_HZ;

/** When its crackle snaps, shares of the warning: never evenly, closer and closer; the aim set (CRESCENT.set), it holds still. */
const SNAPS = [
  0, 0.05, 0.085, 0.15, 0.185, 0.25, 0.29, 0.36, 0.4, 0.46, 0.5, 0.55, 0.59, 0.63, 0.67, 0.7,
];
const SET = CRESCENT.set / CRESCENT.warn;
const snapping = (v: number): Curve => [
  ...SNAPS.filter(t => t < SET - 0.04).flatMap((t): [number, number][] => [
    [t * HOLD + 0.0001, 0],
    [t * HOLD + 0.001, v],
    [t * HOLD + 0.018, v * 0.6],
    [t * HOLD + 0.03, 0],
  ]),
  [SET * HOLD, 0],
  [SET * HOLD + 0.001, v],
  [SET * HOLD + 0.03, v * 0.35],
  [HOLD * 0.97, v * 0.6],
  [HOLD, 0],
];
/** The crescent held back: dry, broken snaps over a steel stretched thin; his aim set, one last snap and it holds. */
export const CUT_WIND: Current = {
  sparks: [
    { rate: held(4200), band: held(6400), q: 1, vol: snapping(1) },
    { rate: held(900), band: held(3900), q: 3, vol: snapping(0.4) },
  ],
  buzz: [
    {
      hz: over(HOLD, [
        [0, 520],
        [SET, 610],
        [1, 640],
      ]),
      band: held(4300),
      q: 5,
      vol: over(HOLD, [
        [0, 0],
        [0.01, 0.3],
        [SET, 0.5],
        [SET + 0.01, 0.8],
        [0.96, 0.9],
        [1, 0],
      ]),
      rough: 0.08,
    },
  ],
  drive: 1.2,
};
/** Let go: a tear as wide as the clearing, the arc open over it, his weight behind it. */
export const CUT: Current = {
  buzz: [
    {
      hz: [
        [0, 130],
        [0.09, 260],
        [0.55, 48],
      ],
      band: [
        [0, 600],
        [0.09, 3000],
        [0.55, 380],
      ],
      q: 0.8,
      vol: [
        [0, 0],
        [0.05, 0.35],
        [0.09, 1],
        [0.22, 0.5],
        [0.6, 0],
      ],
      rough: 0.24,
      body: 0.3,
    },
  ],
  sparks: [
    {
      rate: held(2400),
      band: [
        [0, 3000],
        [0.09, 5600],
        [0.6, 2200],
      ],
      q: 0.9,
      vol: [
        [0, 0],
        [0.085, 0.2],
        [0.09, 1],
        [0.2, 0.3],
        [0.6, 0],
      ],
    },
  ],
  blow: {
    air: [
      [340, 2100, 420, 0.8, 0, 0.09, 0.5, 3, 0.9],
      [900, 4200, 1300, 1.2, 0, 0.09, 0.3, 1.2, 1],
    ],
    steel: [[122, -1.6, 0.08, 0.004, 0.32, 0.9]],
  },
  drive: 1.2,
  glue: 0.55,
};
/** In flight: a taut hum with an edge on it, pitched enough to be heard to fall as it goes by. */
export const BLADE_FLIES: Current = {
  buzz: [
    { hz: held(148), band: held(620), q: 1.4, vol: steady(0.8), rough: 0.05, body: 0.3 },
    { hz: held(296), band: held(2300), q: 2, vol: steady(0.6), rough: 0.12 },
  ],
  sparks: [{ rate: held(420), band: held(4600), q: 1.6, vol: steady(0.3) }],
  drive: 1,
};
/** Sent back by the katana, over the parry's own ring (../data.ts PARRIED): its steel climbs three steps as the charge turns round. */
export const RETURN: Current = {
  buzz: [
    {
      hz: [
        [0, 140],
        [0.16, 900],
        [0.4, 300],
      ],
      band: [
        [0, 900],
        [0.16, 5200],
        [0.4, 1800],
      ],
      q: 1.1,
      vol: [
        [0, 0],
        [0.002, 0.7],
        [0.05, 0.35],
        [0.16, 0.9],
        [0.4, 0],
      ],
      rough: 0.2,
      body: 0.2,
    },
  ],
  sparks: [{ rate: held(1800), band: held(7000), q: 1.4, vol: burst(0.6, 0.5) }],
  blow: {
    air: [],
    steel: [
      [130, -2, 0, 0.002, 0.2, 0.9],
      [1640, 0, 0, 0.0006, 0.5, 0.35, 3],
      [2460, 0, 0.07, 0.0006, 0.6, 0.35, 4],
      [3280, 0, 0.14, 0.0006, 1, 0.42, 4],
      [4920, 0, 0.14, 0.0006, 0.9, 0.2, 6],
      [6560, 0, 0.145, 0.0008, 0.7, 0.12, 9],
    ],
  },
  drive: 1.2,
};
/** It bursts on him: his own charge through his plates. */
export const BURST: Current = {
  buzz: [
    {
      hz: [
        [0, 1500],
        [0.07, 260],
        [0.7, 52],
      ],
      band: [
        [0, 5600],
        [0.1, 1700],
        [0.7, 420],
      ],
      q: 0.9,
      vol: [
        [0, 0],
        [0.0008, 1],
        [0.08, 0.5],
        [0.13, 0.85],
        [0.24, 0.3],
        [0.31, 0.55],
        [0.7, 0],
      ],
      rough: 0.24,
      body: 0.3,
    },
  ],
  sparks: [
    { rate: held(5200), band: held(5200), q: 0.7, vol: burst(0.6, 0.09, 0.0004) },
    {
      rate: [
        [0, 1900],
        [0.95, 40],
      ],
      band: [
        [0, 4000],
        [0.95, 6200],
      ],
      q: 2,
      vol: [
        [0, 0],
        [0.05, 0.6],
        [0.4, 0.35],
        [0.95, 0],
      ],
    },
  ],
  blow: {
    air: [],
    steel: [
      [140, -2.4, 0, 0.002, 0.4, 0.8],
      [560, -0.3, 0, 0.001, 0.4, 0.3, 6],
      [930, 0, 0, 0.001, 0.5, 0.22, 7],
      [1480, 0, 0, 0.001, 0.4, 0.14, 9],
    ],
  },
  drive: 1.2,
  glue: 0.6,
};
