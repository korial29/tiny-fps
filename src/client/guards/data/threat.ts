// What the guards do with their halberds as they bar the way (caves/cast/threat.ts), over their guard: at rest
// until he is before them, then on it, which they are back in before the fight takes them on.
import { STAND } from './carry';
import type { Keys, Moment } from './moment';

const guard = (m: Partial<Moment>): Moment => ({ ...STAND, ...m });

/** At rest, before he comes and as the scene starts: the halberd over the right shoulder; upright, its butt by the right foot. */
export const SHOULDERED = guard({
  hips: [0.01, -0.03, -0.01],
  pelvis: [10, 1, 1],
  spine: [5, 5, 1],
  chest: [7, 3, 1],
  head: [2, 1, -2],
  at: [0.167, 0.09, 0.44],
  way: [-66, 34],
  grip: [1.039, 0.628],
  edge: [-20],
  fists: [74.5, -4.8],
});
export const GROUNDED = guard({
  hips: [0.02, -0.02, -0.01],
  pelvis: [-1.6, 9, 2.5],
  spine: [4, 2, 1],
  chest: [-25.6, -2, -1.4],
  head: [-1, 2, 2],
  at: [0.229, 0.111, 0.263],
  way: [-70.4, 80.3],
  grip: [1.353, 1.148],
  edge: [95.7],
  fists: [17.7, 4.1],
});

/** Their chief as he speaks, seconds from SPEAKS_AT: he sweeps his point down at the player, holds it there, jabs it at him twice, no two alike, leans in on "dead", and settles. */
const SPEECH: Keys = [
  [
    0.32,
    guard({
      hips: [-0.03, -0.06, -0.08],
      pelvis: [18, -1, 1],
      chest: [4, -2, 2],
      head: [2, -5, 3],
      at: [0.037, 0.062, 0.476],
      way: [-37.3, 32.1],
      grip: [1.109, 0.551],
      fists: [61.7, 12.2],
    }),
  ],
  [
    0.8,
    guard({
      hips: [0, -0.1, 0.09],
      pelvis: [21, 7, 1],
      chest: [6, 8, 3],
      head: [-3, 9, -5],
      right: [0.05, 0.36, 0, -5, 0],
      at: [-0.048, -0.09, 0.508],
      way: [-23.5, 8.8],
      grip: [1.163, 0.499],
      fists: [36.8, 35.1],
    }),
  ],
  [
    1.32,
    guard({
      hips: [0, -0.11, 0.07],
      pelvis: [23, 6, 1],
      chest: [8, 6, 3],
      head: [-5, 5, -8],
      right: [0.05, 0.36, 0, -5, 0],
      at: [-0.031, -0.083, 0.473],
      way: [-23.8, 14],
      grip: [1.14, 0.534],
      fists: [42, 16.2],
    }),
  ],
  [
    1.62,
    guard({
      hips: [-0.02, -0.12, -0.02],
      pelvis: [30, 2, -1],
      chest: [11, 3, 1],
      head: [-2, 7, -4],
      right: [0.05, 0.36, 0, -5, 6],
      at: [-0.063, -0.073, 0.435],
      way: [-22.9, 12.8],
      grip: [1.122, 0.494],
      fists: [43, 12.9],
    }),
  ],
  [
    1.8,
    guard({
      hips: [0, -0.14, 0.2],
      pelvis: [12, 10, 2],
      chest: [2, 9, 4],
      head: [0, 11, -2],
      left: [-0.07, -0.2, 0, 32, -16],
      right: [0.05, 0.42, 0, -5, 0],
      at: [0.014, -0.127, 0.531],
      way: [-25.7, 11.9],
      grip: [0.973, 0.433],
      fists: [29.5, 4.5],
    }),
  ],
  [
    2.12,
    guard({
      hips: [-0.01, -0.12, 0.04],
      pelvis: [23, 5, 0],
      chest: [8, 5, 2],
      head: [3, 6, 3],
      left: [-0.07, -0.2, 0, 33, -8],
      right: [0.05, 0.42, 0, -5, 3],
      at: [-0.014, -0.08, 0.491],
      way: [-30, 12.6],
      grip: [1.026, 0.401],
      fists: [40.9, -15.3],
    }),
  ],
  [
    2.27,
    guard({
      hips: [0, -0.13, 0.15],
      pelvis: [16, 9, 1],
      chest: [4, 8, 3],
      head: [1, 10, 1],
      left: [-0.07, -0.2, 0, 32, -13],
      right: [0.05, 0.42, 0, -5, 0],
      at: [0.011, -0.043, 0.539],
      way: [-29.3, 20.1],
      grip: [0.964, 0.476],
      fists: [40.4, -18.3],
    }),
  ],
  [
    2.9,
    guard({
      hips: [0, -0.1, 0.05],
      pelvis: [23, 5, 0],
      chest: [8, 5, 2],
      head: [4, 3, 5],
      right: [0.05, 0.4, 0, -5, 0],
      at: [-0.019, -0.076, 0.473],
      way: [-24.7, 13.2],
      grip: [1.132, 0.538],
      fists: [40.1, -13.9],
    }),
  ],
  [
    3.36,
    guard({
      hips: [-0.02, -0.1, 0],
      pelvis: [25, 3, -1],
      chest: [7, 6, 1],
      head: [2, 6, -2],
      right: [0.05, 0.4, 0, -5, 3],
      at: [-0.028, -0.082, 0.468],
      way: [-23.9, 11.7],
      grip: [1.135, 0.52],
      fists: [42, -6],
    }),
  ],
  [
    3.8,
    guard({
      hips: [0.01, -0.13, 0.11],
      pelvis: [19, 8, 1],
      chest: [7, 9, 3],
      head: [-1, 9, 1],
      left: [-0.07, -0.2, 0, 32, -11],
      right: [0.05, 0.41, 0, -5, 0],
      at: [-0.004, -0.092, 0.506],
      way: [-26.8, 14.6],
      grip: [1.09, 0.5],
      fists: [36, -10],
    }),
  ],
  [
    4.36,
    guard({
      hips: [0.01, -0.12, 0.08],
      pelvis: [21, 7, 2],
      chest: [8, 8, 2],
      head: [1, 8, 3],
      right: [0.05, 0.4, 0, -5, 2],
      at: [-0.018, -0.081, 0.488],
      way: [-25.1, 12.4],
      grip: [1.115, 0.522],
      fists: [40, -13],
    }),
  ],
  [
    4.92,
    guard({
      hips: [-0.02, -0.09, -0.01],
      head: [2, 5, 2],
      right: [0.05, 0.28, 0.05, -4, 5],
      at: [-0.013, -0.065, 0.471],
      way: [-26.2, 15.8],
      grip: [1.137, 0.518],
      fists: [54.3, -13.9],
    }),
  ],
  [5.4, STAND],
];

/** At rest, but by so much. */
const ground = (by: Partial<Moment>): Moment => ({
  ...GROUNDED,
  ...Object.fromEntries(
    Object.entries(by).map(([part, v]) => [
      part,
      GROUNDED[part as keyof Moment].map((n, i) => n + v[i]),
    ]),
  ),
});
/** When his point starts down at the player, as his face comes on the screen. */
const SPEAKS_AT = 3.55;
/** When he strikes the ground with his halberd's butt: his men come on guard at it. */
export const STAMP = 0.52;
/** The whole of him, seconds from the scene's start: he strikes the ground, takes the player's measure, and speaks. */
export const THREAT: Keys = [
  [0, GROUNDED],
  [
    0.3,
    ground({
      hips: [-0.01, 0.015, -0.01],
      chest: [-1, -3, 1],
      head: [-1, 2, -1],
      at: [0, 0.075, 0.01],
    }),
  ],
  [
    STAMP,
    ground({ hips: [0.01, -0.035, 0.02], chest: [1, 3, 1], head: [2, 2, 0], at: [0, 0.015, 0] }),
  ],
  [0.86, ground({ hips: [0, -0.01, 0.01], chest: [0, 1, 0], head: [1, -1, 2] })],
  [
    1.75,
    ground({
      hips: [-0.035, -0.015, 0.02],
      pelvis: [4, 0, -3],
      chest: [2, 1, 2],
      head: [3, 3, -7],
    }),
  ],
  [
    2.75,
    ground({ hips: [-0.02, -0.03, 0.035], pelvis: [6, 1, -2], chest: [4, 3, 1], head: [0, 6, -4] }),
  ],
  ...SPEECH.map(([t, m]) => [SPEAKS_AT + t, m] as const),
];

/** His men on guard, in the order they go through them: the point past where it stops, then held, the weight never twice the same. */
const HELD: readonly Moment[] = [
  guard({
    hips: [0, -0.12, 0.03],
    pelvis: [24, 7, 0],
    chest: [8, 8, 3],
    head: [-2, 8, -3],
    at: [-0.036, -0.096, 0.489],
    way: [-21.3, 10.7],
    grip: [1.108, 0.517],
    fists: [36.5, -12.1],
  }),
  guard({
    hips: [-0.02, -0.09, 0],
    head: [2, 4, 4],
    at: [-0.043, -0.08, 0.504],
    way: [-25.5, 14.1],
    grip: [1.092, 0.524],
    fists: [41.8, -5.1],
  }),
  guard({
    hips: [0.01, -0.11, 0.04],
    pelvis: [22, 5, 2],
    chest: [7, 6, 1],
    head: [-1, 7, -1],
    at: [-0.03, -0.09, 0.485],
    way: [-23.2, 11.9],
    grip: [1.1, 0.515],
    fists: [38.6, -9.4],
  }),
  guard({
    hips: [-0.01, -0.1, -0.02],
    pelvis: [25, 3, 0],
    chest: [6, 5, 3],
    head: [1, 5, 2],
    at: [-0.04, -0.084, 0.498],
    way: [-24.6, 13.3],
    grip: [1.097, 0.521],
    fists: [40.7, -6.8],
  }),
  guard({
    hips: [0, -0.12, 0.05],
    pelvis: [21, 6, 1],
    chest: [8, 7, 2],
    head: [-2, 8, -2],
    at: [-0.026, -0.093, 0.49],
    way: [-22.4, 10.9],
    grip: [1.104, 0.516],
    fists: [37.4, -10.6],
  }),
];
/** As the halberd is lifted off the shoulder, or off the ground, before it comes down. */
const LIFTED = guard({
  hips: [-0.04, -0.03, -0.07],
  pelvis: [15, -2, 1],
  chest: [4, -3, 2],
  head: [2, -2, 2],
  left: [-0.07, -0.2, 0, 33, -4],
  at: [0.11, 0.08, 0.42],
  way: [-54, 38],
  grip: [1.08, 0.7],
  edge: [-8],
  fists: [62, 15],
});

/**
 * His men, in the room's order: how each stands at rest, when he comes on guard (seconds into the scene), how long the lift and
 * the fall of his point take, the pose of HELD he goes on from, and the seconds he keeps each.
 */
export const MEN: readonly {
  rest: Moment;
  from: number;
  lift: number;
  fall: number;
  held: number;
  keep: readonly number[];
}[] = [
  { rest: SHOULDERED, from: 0.7, lift: 0.3, fall: 0.42, held: 0, keep: [0.8, 1.3, 1.7, 1.1, 1.45] },
  { rest: GROUNDED, from: 0.92, lift: 0.36, fall: 0.5, held: 2, keep: [1, 1.6, 1.2, 1.5] },
  { rest: GROUNDED, from: 1.62, lift: 0.4, fall: 0.46, held: 1, keep: [1.4, 1.1, 1.8, 0.9] },
  { rest: SHOULDERED, from: 1.2, lift: 0.26, fall: 0.55, held: 3, keep: [0.9, 1.7, 1.3, 1.6] },
  { rest: SHOULDERED, from: 1.95, lift: 0.34, fall: 0.38, held: 4, keep: [1.2, 1.5, 1, 1.4] },
];
/** When each is back in his guard as the fight has it, seconds into the scene. */
const DONE = 8.75;
/** The whole of each, seconds from the scene's start. */
export const COMES_ON: readonly Keys[] = MEN.map(({ rest, from, lift, fall, held, keep }) => {
  const keys: [number, Moment][] = [
    [0, rest],
    [from, rest],
    [from + lift, LIFTED],
  ];
  let t = from + lift + fall;
  keep.forEach((secs, i) => {
    keys.push([t, HELD[(held + i) % HELD.length]]);
    t += secs;
  });
  return [...keys.filter(([at]) => at < DONE - 0.4), [DONE, STAND]];
});
/** A blade as it lights, seconds from the lift: how much of its light it has. */
export const LIGHTS = [
  [0, 0],
  [0.05, 0.55],
  [0.1, 0.12],
  [0.19, 0.8],
  [0.25, 0.5],
  [0.46, 1],
] as const;
