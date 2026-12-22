// The trenches behind the bunkers (the user, 2026-12-22: "make trenches behind the bunkers, a network
// of connecting trenches with larger round zones holding military equipment"): where they run. A front
// trench along the clifftop's back, joined to each bunker's back door; a support line of five round
// zones either side of the summit; zigzags between them; ways out up ramps and over fire steps. Not
// mirrored: no two rounds of a size, entrances and approach of their own. ground.ts digs it (at()),
// parapet.ts walls it. Lines are the middles of the floors, x and z. No DOM, no Node API.

type P = [x: number, z: number];

/**
 * How deep a floor lies under the ground (`deep`), its half width (two fighters pass each other), and
 * its walls: the ground's edge raised by a bank `bank` m high, and `cover` m over the floor at least,
 * which hides a marine on his feet. A fire step `step` m high, `ledge` m deep, cut into a wall.
 */
export const DIG = { deep: 1.5, half: 1, bank: 0.4, cover: 1.9, step: 0.6, ledge: 0.75 };

/** The front trench, from its south end to its north one: bays of 6 to 10 m, offset, no long line of fire. */
export const FRONT: P[] = [
  [125, 11],
  [125, 19],
  [121, 19],
  [121, 25],
  [125, 25],
  [125, 31],
  [121, 31],
  [121, 41],
  [125, 41],
  [125, 49],
  [117, 49],
  [117, 53],
  [121, 53],
  [121, 61],
  [119, 61],
  [119, 67],
  [123, 67],
  [123, 77],
  [119, 77],
  [119, 87],
  [125, 87],
  [125, 95],
  [121, 95],
  [121, 101],
  [127, 101],
  [127, 109],
];

/** The other trenches: saps to the nests, zigzags from the front trench to the rounds, and from the rounds on. */
export const COMMS: P[][] = [
  // The south nest's sap; the middle one's, up the lane between the wires, with the rocket's nook.
  [
    [121, 21],
    [115, 21],
  ],
  [
    [117, 53],
    [112, 53],
    [112, 64],
  ],
  [
    [112, 53],
    [112, 50.5],
  ],
  // South: the front trench to the mortar pit, to the ammunition dump, and one to the other.
  [
    [133, 21],
    [129, 21],
    [129, 15],
    [125, 15],
  ],
  [
    [125, 27],
    [131, 27],
    [131, 31],
    [141, 31],
    [141, 35],
    [146, 35],
  ],
  [
    [135, 31],
    [135, 24],
  ],
  // The mortar pit and the dump to the rear.
  [
    [135, 19],
    [141, 19],
    [141, 15],
    [147, 15],
  ],
  [
    [148, 31],
    [152, 31],
  ],
  // North: the front trench to the radio post by two ways, the field gun, the aid post.
  [
    [133, 81],
    [129, 81],
    [129, 77],
    [123, 77],
  ],
  [
    [125, 91],
    [131, 91],
    [131, 85],
    [133, 85],
  ],
  [
    [133, 85],
    [139, 85],
    [139, 91],
    [137, 91],
    [137, 99],
  ],
  [
    [139, 91],
    [147, 91],
  ],
  [
    [133, 105],
    [131, 105],
    [131, 109],
    [127, 109],
  ],
  [
    [138, 105],
    [143, 105],
    [143, 109],
    [147, 109],
  ],
];

/** The ramps out, from the floor's depth to the ground: at the front trench's ends, by the nests, to the rear and the summit's foot. */
export const RAMPS: [from: P, to: P][] = [
  [
    [125, 11],
    [125, 6],
  ],
  [
    [127, 109],
    [127, 114],
  ],
  [
    [115, 21],
    [110, 21],
  ],
  [
    [112, 64],
    [112, 69],
  ],
  [
    [147, 15],
    [152, 15],
  ],
  [
    [152, 31],
    [156, 31],
  ],
  [
    [145, 36],
    [145, 40],
  ],
  [
    [149, 87],
    [149, 81],
  ],
  [
    [152, 89],
    [156, 89],
  ],
  [
    [147, 109],
    [152, 109],
  ],
];

/** A round zone: its middle, its radius and what it holds. */
export interface Round {
  at: P;
  r: number;
  kind: 'mortar' | 'ammo' | 'radio' | 'gun' | 'aid';
}
export const ROUNDS: Round[] = [
  { at: [135, 22], r: 4.2, kind: 'mortar' },
  { at: [147, 33], r: 4.5, kind: 'ammo' },
  { at: [133, 83], r: 4, kind: 'radio' },
  { at: [136, 102], r: 5, kind: 'gun' },
  { at: [149, 91], r: 4.2, kind: 'aid' },
];
/** The share of the ground's slope a round's floor keeps: near level. */
export const TILT = 0.3;

/**
 * The bunkers' passages: level with their floor from the back door to `level` m behind their middle,
 * `half` m wide either side of their line, then up to the front trench's floor (at `to`, a bunker each).
 */
export const PASSAGE = { from: 6, wide: 10, level: 10, half: 1, to: [16, 14] };

/** Fire steps: the wall's line they are cut in and which way (into the wall), and where they run along it. */
export const STEPS: { x: number; way: 1 | -1; z: [number, number] }[] = [
  { x: 124, way: -1, z: [12, 14] },
  { x: 126, way: 1, z: [20.5, 23] },
  { x: 120, way: -1, z: [23, 25.5] },
  { x: 124, way: -1, z: [28.5, 30] },
  { x: 120, way: -1, z: [38.2, 41] },
  { x: 124, way: -1, z: [44, 47.5] },
  { x: 126, way: 1, z: [43, 46] },
  { x: 120, way: -1, z: [55, 59] },
  { x: 122, way: 1, z: [55, 59] },
  { x: 118, way: -1, z: [62.5, 66] },
  { x: 122, way: -1, z: [69, 73] },
  { x: 118, way: -1, z: [79, 81] },
  { x: 124, way: -1, z: [89, 93] },
  { x: 120, way: -1, z: [96.5, 100] },
  { x: 126, way: -1, z: [105, 108] },
  { x: 130, way: 1, z: [16, 19] },
  { x: 136, way: 1, z: [28, 29.7] },
  { x: 142, way: 1, z: [32.5, 33.8] },
  { x: 128, way: -1, z: [78.5, 81.5] },
  { x: 130, way: -1, z: [86.5, 89.5] },
  { x: 140, way: 1, z: [86.5, 89.5] },
  { x: 136, way: -1, z: [92.5, 96] },
  { x: 142, way: -1, z: [106.5, 109] },
];
