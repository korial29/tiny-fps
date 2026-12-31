// The numbers of the caves (docs/CAVES.md): the air cut in the rock, part by part in the order of his way, and
// what stands or hangs in it. Metres, x east, y up, z south; he is thrown down in the south-west and comes out over
// it. The lower floors go north (PIT, TUNNELS, RIVER), the upper ones come back south over them (NEST, ASCENT).
import { GLADE, GROUND, GORGE_ROCKS } from './outside.data';
import type { Vec3 } from './types';

/** The rock: its plan and its heights. The way out and the shaft he was thrown down are open over it. */
export const ROCK = { x: [-34, 115], z: [-62, 77], y: [-10, 44] } as const;
/** The plan is cut in squares of CELL, a floor in steps of RISE, a ceiling in steps of DROP. */
export const CELL = 0.5;
export const RISE = 0.25;
export const DROP = 0.5;
/** Feet under it have left the map. */
export const KILL = -9;

/** A point of a passage: its middle, its floor, half its width and its height. */
export type Point = readonly [x: number, z: number, y: number, w: number, h: number];

/** A cavern: an uneven oval. Its ceiling falls from `h` over the floor in the middle to `eave` at the walls. */
export interface Hall {
  at: readonly [x: number, z: number];
  r: readonly [x: number, z: number];
  y: number;
  h: number;
  eave: number;
  /** Open to the sky. */
  open?: true;
  /** How uneven its outline is, a share of its radius; ROUGH if unset. */
  rough?: number;
  /** Its floor's low mounds from this share of its radius out alone, up to its walls; none close to them if unset. */
  flat?: number;
}
export const ROUGH = 0.1;

export const HALLS = {
  pit: { at: [-18, 46], r: [9, 8], y: 0, h: 8, eave: 3.5 },
  // The chasm between the lookout (east) and the ledge where the marine is taken (west), 20 m apart.
  chasm: { at: [-4, 24], r: [11.5, 8], y: -5, h: 16, eave: 12, rough: 0.05 },
  lookout: { at: [7.4, 25], r: [4.4, 5], y: 3, h: 6.5, eave: 3.5 },
  ledge: { at: [-18.6, 23], r: [4.6, 4.6], y: 4, h: 5.5, eave: 3 },
  river: { at: [-17, -23], r: [10, 15.5], y: 0, h: 14, eave: 10, rough: 0.06 },
  crystals: { at: [17, -42], r: [13, 13.5], y: 9, h: 14, eave: 9, rough: 0.07 },
  // The way on under the water (drowned.data.ts; the user, 2026-12-29): the pool at the lawn's end, the chamber half way, under
  // the crystals, and the well he comes up in, open on their cavern.
  sump: { at: [-5.5, -56], r: [4.8, 4.2], y: 1, h: 13, eave: 11, rough: 0.07 },
  drowned: { at: [25, -45.5], r: [8.5, 7.5], y: -5, h: 11.5, eave: 7, rough: 0.12 },
  well: { at: [0, -46.5], r: [3.8, 3.6], y: 3, h: 12, eave: 9.5, rough: 0.07 },
  nest: { at: [-4, 2], r: [12, 11.5], y: 17, h: 7, eave: 3.5 },
  shaft: { at: [9, 30], r: [12.5, 11.5], y: 20, h: 18, eave: 16.5, rough: 0.03 },
  canyon: { at: [4, 52], r: [12, 6.5], y: 35, h: 9, eave: 9, open: true },
  // The canyon's mouth on the gorge (outside.data.ts), and at its end the clearing where the ship waits, ringed by its
  // cliffs (the user, 2026-12-29).
  mouth: { at: [16.5, 51.6], r: [4.6, 6], y: 35, h: 9, eave: 9, open: true, rough: 0.05, flat: 1 },
  glade: {
    at: GLADE,
    r: [22.5, 17.5],
    y: GROUND,
    h: 9,
    eave: 9,
    open: true,
    rough: 0.07,
    flat: 0.74,
  },
} satisfies Record<string, Hall>;

/** The passages: a chain of points, straight between two, the walls uneven. */
export const WAYS = {
  // Out of the pit, past the first weapon, round to the lookout over the chasm.
  first: [
    [-11, 45, 0, 1.4, 3.2],
    [-8.5, 45, 0, 1.1, 2.8],
    [-6, 45.4, 0, 1.6, 3.4],
    [0, 49, 0.5, 2.3, 4.6],
    [5, 52.4, 0.5, 1.7, 3.8],
    [11, 52, 1, 2.6, 5.2],
    [15, 46.6, 1.25, 1.7, 3.6],
    [21, 45, 1.5, 2.5, 5],
    [25.6, 40, 1.5, 1.4, 3.4],
    [23.6, 34, 2, 2.5, 5],
    [18.6, 30.6, 2.5, 1.7, 3.8],
    [9, 28.2, 3, 2.2, 4.8],
  ],
  // Round the chasm by the north, past the second weapon in its first pinch, to the marine's ledge.
  round: [
    [8.8, 22.2, 3, 2.2, 4.8],
    [14.4, 16.8, 3, 1.7, 4],
    [15, 11, 3.25, 0.95, 3],
    [10, 6, 3.5, 2.5, 5],
    [3.6, 4, 4, 2.6, 5],
    [-3, 7, 4, 1.5, 3.4],
    [-10, 8, 4, 2.5, 5],
    [-16, 13, 4, 1.7, 4],
    [-18, 19, 4, 2.4, 5],
  ],
  // From the ledge to the stream.
  third: [
    [-20, 22, 4, 2, 4],
    [-25.6, 19, 4.25, 1.4, 3.4],
    [-28, 11.4, 4.5, 2.6, 5.4],
    [-24.6, 4, 4.5, 1.6, 3.6],
    [-20, -2.4, 5, 2.5, 5],
    [-18, -8, 5, 2.4, 5],
  ],
  // The chasm's bottom goes up into the first passage: a fall costs him that detour.
  chasmUp: [
    [-5, 29, -5, 2, 4],
    [-5, 32.8, -5, 1.8, 4],
    [-5.4, 36.6, -3.5, 1.5, 3.4],
    [-3, 41.4, -1.5, 1.7, 3.4],
    [-0.4, 47, 0.5, 1.7, 3.4],
  ],
  // The stream's bed goes up to its south bank.
  bedUp: [
    [-10, -22, 0, 1.6, 4],
    [-4.4, -20, 0.75, 1.6, 3.6],
    [-3.4, -13, 3.25, 1.5, 3.4],
    [-8, -8.4, 5, 1.6, 3.4],
    [-13, -9, 5, 2, 4],
  ],
  // From the north bank to the pool he dives in: wide and calm, a lawn from wall to wall (client/caves/dress/lawn.data.ts).
  fourth: [
    [-18, -36, 5.5, 2.2, 5],
    [-21, -41, 5.5, 1.7, 3.8],
    [-26, -46, 6, 2.6, 5],
    [-24.6, -53, 6.5, 2.6, 4.6],
    [-17, -56.4, 7, 3.9, 5.6],
    [-11.8, -56.2, 8.25, 3, 5.6],
    [-9, -56, 8.75, 2.6, 5.6],
  ],
  // Under the water: down out of the pool, on under the crystals' cavern into the chamber, and up out of it to the well.
  diveIn: [
    [-3.5, -56, 1, 2.3, 4.6],
    [2.5, -57.5, 0, 2, 4],
    [9, -57, -1.25, 2.1, 4.2],
    [15, -53.5, -2.75, 2.2, 4.4],
    [19, -49.8, -3.5, 2.5, 5],
  ],
  diveOut: [
    [29, -39.4, -3, 2.5, 5],
    [29, -36, -2.5, 2.2, 4.6],
    [25, -31.8, -1.5, 2.1, 4.2],
    [17.5, -30.8, -0.5, 2.1, 4.2],
    [10.5, -35, 0.75, 2.1, 4.2],
    [5, -41.5, 2.25, 2.1, 4.4],
    [1.6, -45, 3, 2.3, 4.6],
  ],
  // Out of the well onto the cavern's floor, wide: the crystals' light falls in it.
  wellOut: [
    [2.4, -46.2, 9, 2.2, 5],
    [6, -45.8, 9, 2.4, 6],
  ],
  // Off the crystals' gallery, up over the river to the nest.
  fifth: [
    [20.4, -31, 14.5, 1.8, 4.4],
    [21, -24, 15, 2.5, 5],
    [16, -18, 15.5, 1.6, 3.6],
    [10.4, -14, 16, 2.5, 5],
    [15.6, -7.4, 16.5, 1.7, 3.8],
    [15, 0, 17, 2.2, 4.4],
    [10, 3.4, 17, 1.4, 3.2],
    [6, 3, 17, 2, 4.5],
  ],
  // Out of the nest by a pinch, shut by a wall of eggs (wall.ts), round the west to the great shaft.
  sixth: [
    [-13, 4, 17, 1.8, 3.6],
    [-16.6, 4, 17, 1.1, 2.8],
    [-21, 4.6, 17, 2.4, 5],
    [-27, 9, 17.25, 1.6, 3.8],
    [-28, 17, 17.75, 2.5, 5],
    [-24.6, 24, 18.25, 1.5, 3.4],
    [-23, 31, 18.75, 2.5, 5],
    [-15, 34.6, 19.5, 1.6, 3.6],
    [-8, 33.6, 20, 2.2, 4.6],
    [-1, 33, 20, 2, 4.6],
  ],
  // From the head of the shaft's ledge to the daylight.
  last: [
    [-1, 25, 33.5, 1.8, 3.6],
    [-6, 25, 34, 1.6, 3.6],
    [-11.4, 30, 34.25, 2.4, 4.6],
    [-11.6, 38, 34.5, 1.6, 3.8],
    [-8, 45, 35, 2.3, 5],
    [-3, 50, 35, 2.4, 6],
  ],
  // Side pockets, a body in each.
  pocketPit: [
    [-24, 49, 0, 1.8, 3.4],
    [-29, 52, 0.5, 1.5, 2.8],
  ],
  pocketFirst: [
    [22, 46, 1.5, 1.8, 3.6],
    [27, 49.6, 1.75, 1.7, 3],
  ],
  pocketRound: [
    [9, 5, 3.5, 1.8, 3.6],
    [6, -1.6, 3.75, 1.8, 3],
  ],
  pocketFourth: [
    [-16, -56, 7, 1.8, 3.6],
    [-12.4, -50, 7.25, 1.7, 3],
  ],
  pocketSixth: [
    [-24, 30, 18.75, 1.8, 3.6],
    [-28.4, 35, 19, 1.7, 3],
  ],
} satisfies Record<string, readonly Point[]>;

/** The brood's holes, cut last, through the ledges too: where the crawlers and the dead come out of, round a corner. */
export const BURROWS = {
  nestNorth: [
    [-4, -7, 17, 1.2, 2.6],
    [-4.6, -11, 17, 1.1, 2.5],
    [-9.4, -13.4, 17, 1.5, 2.6],
  ],
  nestSouth: [
    [0, 11, 17, 1.2, 2.6],
    [0.6, 15, 17, 1.1, 2.5],
    [-4, 17, 17, 1.5, 2.6],
  ],
  nestWest: [
    [-12.6, -4, 17, 1.3, 2.8],
    [-17, -4.8, 17, 1.2, 2.6],
    [-18.4, -9.4, 17, 1.2, 2.6],
    [-14.2, -12.8, 17, 1.6, 2.8],
  ],
  shaftEast: [
    [17, 32, 20, 1.2, 2.6],
    [23.4, 33, 20, 1.2, 2.6],
    [25.4, 38, 20, 1.6, 2.8],
  ],
  shaftNorth: [
    [11, 23, 20, 1.2, 2.6],
    [12, 16.4, 20, 1.2, 2.6],
    [17, 14.6, 20, 1.6, 2.8],
  ],
} satisfies Record<string, readonly Point[]>;

/** Boxes of air: [x0, x1, z0, z1, y0, y1]. */
export type Air = readonly [x0: number, x1: number, z0: number, z1: number, y0: number, y1: number];
/**
 * The flues the brood waits in: a shaft over a ceiling or up in a wall, open below, whose straight sides a
 * xenomorph holds to. None is seen from where he wakes it.
 */
export const FLUES = {
  third1: [-31, -28.5, 5, 7.5, 6, 13],
  third2: [-23, -20.5, 0.5, 3, 7, 13],
  riverWest1: [-29.5, -26, -22, -19.5, 6, 16],
  riverWest2: [-29.5, -26, -30.5, -28, 6, 16],
  riverEast1: [-8, -4.5, -27.5, -25, 6, 16],
  riverEast2: [-9, -5, -34, -31.5, 8, 16],
  crystal1: [22, 24.5, -51, -48.5, 19, 28],
  crystal2: [25, 27.5, -43, -40.5, 19, 28],
  crystal3: [8, 10.5, -36, -33.5, 18, 28],
  crystal4: [15, 17.5, -53, -50.5, 19, 28],
  crystal5: [28, 32, -36.5, -34, 17, 27],
  crystal6: [22, 24.5, -29.5, -26.5, 18, 25],
  nest1: [-9, -6.5, -9, -6.5, 20, 27],
  nest2: [1, 3.5, 9, 11.5, 20, 27],
  shaftEast: [20, 24, 24, 26.5, 33, 41],
  shaftSouth: [12, 14.5, 40, 43.5, 31, 40],
  shaftNorth: [3, 5.5, 21, 23.5, 35, 42],
  last1: [-15, -12.5, 31, 33.5, 36, 41.5],
} satisfies Record<string, Air>;

/** The hollow in the river's west wall that the stream falls out of, out of his reach (the user, 2026-12-28). */
export const SPOUT: Air = [-29.4, -26.4, -26.1, -24.3, 7.75, 9.8];

/** The shaft he was thrown down, over the pit; and the skylight over the great shaft: round, up to the sky. */
export const HOLES = [
  { at: [-18, 46], r: 2.6, y: 6 },
  { at: [10, 31], r: 4.2, y: 34 },
] as const;

/** A block of stone on a floor: its top, lower toward its edge by `slope`. `y` is where it starts from (the floor under it if unset). */
export interface Block {
  at: readonly [x: number, z: number];
  r: readonly [x: number, z: number];
  top: number;
  slope?: number;
}
export const BLOCKS: Block[] = [
  // The pit: he wakes between them.
  { at: [-13.4, 50], r: [1.6, 1.3], top: 1.25, slope: 0.5 },
  { at: [-21.4, 41.6], r: [2, 1.4], top: 1.75, slope: 0.75 },
  // The stream's stepping stones, a leap apart, south to north.
  { at: [-16, -17], r: [2.2, 2.1], top: 5 },
  { at: [-20.6, -21], r: [2.3, 2.1], top: 5.25 },
  { at: [-15, -24.6], r: [2.3, 2.1], top: 5.5 },
  { at: [-19.2, -29.4], r: [2.2, 2], top: 5.5 },
  // The crystals' floor: blocks to go round, and a shelf to climb.
  { at: [12.6, -47.6], r: [1.6, 1.4], top: 10.75, slope: 0.5 },
  { at: [19.4, -47], r: [1.4, 1.8], top: 11.25, slope: 0.5 },
  { at: [20.4, -38.6], r: [1.8, 1.4], top: 10.5, slope: 0.5 },
  { at: [9.4, -34.6], r: [3, 2.6], top: 12, slope: 0.5 },
  // The nest.
  { at: [-1, -3.4], r: [1.7, 1.4], top: 18.5, slope: 0.5 },
  { at: [-8.4, 7.4], r: [1.6, 1.8], top: 18.25, slope: 0.5 },
  { at: [1.6, 7.6], r: [1.4, 1.2], top: 18.75, slope: 0.5 },
  // The great shaft's floor.
  { at: [6, 33.4], r: [1.6, 1.4], top: 21.5, slope: 0.5 },
  { at: [12.6, 26.6], r: [1.6, 1.8], top: 21.75, slope: 0.5 },
  // The way out.
  { at: [4.4, 50], r: [1.6, 1.3], top: 36.25, slope: 0.5 },
  // The gorge's; the clearing's are taller, of a shape of their own (CRAGS).
  ...GORGE_ROCKS,
];

/** Pillars from floor to ceiling, narrower at their waist: rooms to go round. */
export const PILLARS: {
  at: readonly [x: number, z: number];
  r: number;
  y: readonly [number, number];
}[] = [
  { at: [15.6, -41.6], r: 1.7, y: [8, 24] },
  // Off the line from the nest's entrance to the wall of eggs across from it (the user, 2026-12-29: the place itself
  // has to show the way on).
  { at: [-5, -2], r: 1.4, y: [16, 25] },
  { at: [-23.6, 44.6], r: 1.1, y: [-1, 9] },
  { at: [-1.4, 50.2], r: 0.7, y: [0, 6] },
  { at: [11.4, 54], r: 0.8, y: [0, 7] },
  { at: [3.2, 5.4], r: 0.8, y: [3, 10] },
  { at: [-27.6, 12.2], r: 0.8, y: [4, 11] },
  { at: [-26.2, -47.4], r: 0.8, y: [5, 12] },
  { at: [10.2, -13], r: 0.8, y: [15, 22] },
  { at: [-28.4, 18.6], r: 0.8, y: [17, 24] },
];

/** The big stalactites, volumes that stop shots: their tip's height, wider up to the ceiling. */
export const FANGS: { at: readonly [x: number, z: number]; r: number; tip: number }[] = [
  { at: [-14.6, 42.6], r: 1.1, tip: 3.75 },
  { at: [-22, 49], r: 1, tip: 3.25 },
  { at: [21.4, 46.4], r: 0.9, tip: 4.5 },
  { at: [23, 35.6], r: 0.9, tip: 5 },
  { at: [10.8, 7], r: 0.9, tip: 6.5 },
  { at: [-10, 7], r: 0.9, tip: 7 },
  { at: [-3, 20], r: 1.6, tip: 5 },
  { at: [-8, 28], r: 1.4, tip: 4 },
  { at: [-13, -21], r: 1.6, tip: 9.5 },
  { at: [-22, -26], r: 1.4, tip: 10 },
  { at: [-15, -30], r: 1.2, tip: 10.5 },
  { at: [11, -42], r: 1.6, tip: 16 },
  { at: [21, -43], r: 1.8, tip: 15.5 },
  { at: [17, -35], r: 1.4, tip: 17 },
  { at: [-9, -2], r: 1.1, tip: 20.5 },
  { at: [3, 1.6], r: 1.1, tip: 20.25 },
  { at: [-27, 16], r: 0.9, tip: 20.75 },
  { at: [2.4, 36], r: 1.3, tip: 33 },
];

/**
 * The ledges that climb round a hall's wall: whatever is past `from` of its outline (a share of its radius)
 * near the chain, solid up to the chain's height there.
 */
export interface Ledge {
  hall: keyof typeof HALLS;
  from: number;
  /** Metres from the chain it is made in. */
  near: number;
  at: readonly (readonly [x: number, z: number, y: number])[];
}
export const LEDGES: Ledge[] = [
  // The river's banks.
  {
    hall: 'river',
    from: 0,
    near: 4,
    at: [
      [-20, -8.4, 5],
      [-14, -8.4, 5],
    ],
  },
  {
    hall: 'river',
    from: 0,
    near: 4,
    at: [
      [-22, -37.4, 5.5],
      [-13, -37.4, 5.5],
    ],
  },
  // The shore of the pool he dives in, and the lip of the well he comes up in.
  {
    hall: 'sump',
    from: 0,
    near: 2,
    at: [
      [-9.6, -58.8, 8.75],
      [-9.6, -53.2, 8.75],
    ],
  },
  // The crystals' gallery, by the east wall up to the south.
  {
    hall: 'crystals',
    from: 0.66,
    near: 5,
    at: [
      [22, -53, 9.25],
      [27, -48.6, 10.75],
      [28.4, -42, 12.25],
      [27, -35.4, 13.75],
      [23.4, -31.4, 14.5],
      [19, -30, 14.5],
    ],
  },
  // The great shaft's: once round, south first, from its floor to its head.
  {
    hall: 'shaft',
    from: 0.7,
    near: 6,
    at: [
      [-1, 33, 20],
      [1.4, 37, 21.25],
      [9, 39.8, 23.25],
      [16.6, 37, 25.25],
      [19.6, 30, 27],
      [16.6, 23, 28.75],
      [9, 20.4, 30.5],
      [1.4, 22.6, 32.5],
      [-1.4, 25, 33.5],
    ],
  },
];

/** Tints of the rock, linear RGB: its own by depth, moss, wet stone, and what the crystals and mushrooms colour. */
export const TINTS = {
  rock: [0.56, 0.53, 0.51],
  warm: [0.66, 0.55, 0.44],
  pale: [0.82, 0.78, 0.72],
  dark: [0.36, 0.36, 0.41],
  moss: [0.32, 0.52, 0.18],
  /** Rock with a thin green film: no hard edge against the bare rock. */
  film: [0.5, 0.56, 0.38],
  wet: [0.3, 0.42, 0.48],
  /** The rock under the drowned tunnel's water: what is left of its cream down there. */
  sunk: [0.1, 0.42, 0.56],
  nest: [0.54, 0.36, 0.38],
  bone: [0.8, 0.76, 0.64],
  root: [0.3, 0.2, 0.12],
  cloth: [0.16, 0.2, 0.16],
  web: [0.85, 0.87, 0.9],
  cap: [0.75, 0.4, 0.2],
} satisfies Record<string, Vec3>;
