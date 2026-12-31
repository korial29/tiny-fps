// What the special attacks of the guards' chief sound like (the user, 2026-12-30): the current of the guards' halberds
// (../data.ts, ../current.ts), bigger. As long as the rules' own moments are (shared/caves/chief/data.ts): retuned there, they
// follow. Each warning is known in its first fifth of a second, from behind: the slam's two iron knocks; the crescent's dry
// crackle, high and broken; the whirl's even flutter between them, whirring up.
import { SLAM } from '../../../../shared/caves/chief/data';
import { TICK_HZ } from '../../../../shared/constants/core';
import type { Partial } from '../../katana/forge';
import type { Current } from '../current';
import { burst, held, over, steady } from './curves';

const [LOAD, LEAP] = [SLAM.warn / TICK_HZ, (SLAM.strike - SLAM.warn) / TICK_HZ];

/** The slam loaded: the halberd's iron foot rings twice on the rock, then the charge climbs over its own weight to the leap. */
export const SLAM_WIND: Current = {
  buzz: [
    {
      hz: over(LOAD, [
        [0, 44],
        [0.25, 58],
        [1, 205],
      ]),
      band: over(LOAD, [
        [0, 230],
        [0.25, 330],
        [1, 1700],
      ]),
      q: 0.8,
      vol: over(LOAD, [
        [0, 0],
        [0.2, 0.12],
        [0.4, 0.5],
        [0.94, 1],
        [1, 0],
      ]),
      rough: 0.22,
      body: 0.6,
    },
  ],
  sparks: [
    {
      rate: over(LOAD, [
        [0, 10],
        [0.4, 60],
        [1, 700],
      ]),
      band: over(LOAD, [
        [0, 1500],
        [1, 4200],
      ]),
      q: 1.8,
      vol: over(LOAD, [
        [0, 0],
        [0.3, 0.06],
        [0.95, 0.4],
        [1, 0],
      ]),
    },
  ],
  blow: {
    air: [],
    steel: [0, 0.13].flatMap((late): Partial[] => [
      [118, -2, late, 0.002, 0.14, 0.5],
      [342, -0.6, late, 0.001, 0.15, 0.7],
      [561, 0, late, 0.001, 0.17, 0.5, 6],
      [918, 0, late, 0.001, 0.13, 0.32, 9],
      [1470, 0, late, 0.001, 0.08, 0.16, 13],
    ]),
  },
  drive: 1.1,
  glue: 0.2,
};
/** In the air: the ground left behind in one rush, then next to nothing, a thread of current held like a breath to the blow. */
export const SLAM_LEAP: Current = {
  buzz: [
    {
      hz: held(310),
      band: over(LEAP, [
        [0, 2600],
        [1, 5200],
      ]),
      q: 4,
      vol: over(LEAP, [
        [0, 0],
        [0.4, 0.1],
        [0.96, 0.3],
        [1, 0],
      ]),
      rough: 0.1,
    },
  ],
  blow: {
    air: [
      [260, 900, 520, 0.9, 0, 0.07, 0.36 * LEAP, 3, 0.4],
      [1200, 2400, 1500, 1.2, 0, 0.05, 0.3 * LEAP, 0.9, 0.7],
    ],
    steel: [[84, 1, 0, 0.004, 0.1, 0.6]],
  },
  drive: 1,
};
/** The blow on the ground: a crack, all his weight under it, the charge let out through the rock, and what it threw up falling. */
export const SLAM_BLOW: Current = {
  buzz: [
    {
      hz: [
        [0, 760],
        [0.09, 130],
        [0.6, 38],
      ],
      band: [
        [0, 3800],
        [0.1, 900],
        [0.6, 260],
      ],
      q: 0.8,
      vol: burst(0.6, 0.62),
      rough: 0.2,
      body: 0.45,
    },
  ],
  sparks: [
    { rate: held(5200), band: held(3600), q: 0.6, vol: burst(0.55, 0.07, 0.0004) },
    // The stones it threw up.
    {
      rate: [
        [0, 260],
        [1.4, 14],
      ],
      band: [
        [0, 1500],
        [1.4, 900],
      ],
      q: 2.4,
      vol: [
        [0, 0],
        [0.12, 0.1],
        [0.3, 0.4],
        [0.8, 0.16],
        [1.4, 0],
      ],
    },
  ],
  blow: {
    air: [
      // Under 1 in all, his weight first: over it, forge()'s own limit tears it (2026-12-31).
      [620, 420, 130, 0.6, 0, 0.004, 0.65, 1.5, 0.3],
      [1500, 1100, 500, 0.8, 0, 0.003, 0.45, 0.8, 0.4],
    ],
    steel: [
      [92, -1.6, 0, 0.002, 0.75, 0.72],
      [186, -2, 0, 0.001, 0.4, 0.36],
      [392, -1.6, 0, 0.001, 0.26, 0.24],
      [840, -1.2, 0, 0.001, 0.14, 0.14],
    ],
  },
  drive: 1.2,
  glue: 0.6,
};
/** Its ring as it runs over the ground: a low tearing rumble under its sparks. */
export const RING_RUNS: Current = {
  buzz: [{ hz: held(71), band: held(480), q: 0.8, vol: steady(0.8), rough: 0.18, body: 0.55 }],
  sparks: [
    { rate: held(5000), band: held(420), q: 0.9, vol: steady(0.6) },
    { rate: held(520), band: held(3100), q: 1.6, vol: steady(0.5) },
  ],
  drive: 0.9,
};

/** He comes: his halberd's foot on the ground, low and long, and the arc that catches on it. No note, no chord: this level has no music. */
export const COMES: Current = {
  buzz: [
    {
      hz: [
        [0.1, 38],
        [0.45, 84],
        [1.3, 52],
      ],
      band: [
        [0.1, 260],
        [0.45, 760],
        [1.3, 240],
      ],
      q: 0.8,
      vol: [
        [0, 0],
        [0.1, 0.2],
        [0.45, 0.8],
        [1.3, 0],
      ],
      rough: 0.25,
      body: 0.5,
    },
  ],
  blow: {
    air: [[500, 380, 160, 0.8, 0, 0.003, 0.4, 1.6, 0.4]],
    steel: [
      [71, -0.3, 0, 0.003, 1.2, 1.2],
      [167, 0, 0, 0.002, 1.1, 0.55, 2],
      [296, 0, 0, 0.002, 0.9, 0.35, 3],
      [478, 0, 0, 0.001, 0.6, 0.2, 5],
    ],
  },
  drive: 1,
  glue: 0.2,
};
