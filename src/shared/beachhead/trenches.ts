// The trenches behind the bunkers (the user, 2026-12-22: "make trenches behind the bunkers, a network
// of connecting trenches with larger round zones holding military equipment"): where they run. A front
// trench along the clifftop's back, joined to each bunker's back door; a support line of five round
// zones either side of the summit; zigzags between them; ways out up ramps and over fire steps. Not
// mirrored: no two rounds of a size, entrances and approach of their own. ground.ts digs it (at()),
// parapet.ts walls it. Lines are the middles of the floors, x and z. No DOM, no Node API.

type P = [x: number, z: number];

/**
 * How deep a floor lies under the ground (`deep`), its half width (two fighters pass each other at a run), and
 * its walls: the ground's edge raised by a bank `bank` m high, and `cover` m over the floor at least,
 * which hides a marine on his feet. The fire steps are stairs of two treads cut into a wall, each `step` m over
 * the floor and `ledge` m deep: from the upper one a standing marine's eye (1.6 m) is 0.3 m over the bank; higher
 * both where they face up the slope.
 * Wider and deeper since the user, 2027-01-01 ("make the trenches wider and deeper with mud at the bottom"):
 * 1.5 m deep, 2 m wide, 1.9 m of cover and one step of 0.6 m before.
 */
export const DIG = {
  deep: 2,
  half: 1.5,
  bank: 0.4,
  cover: 2.4,
  step: [0.6, 1.1],
  ledge: [0.6, 0.75],
};
/** The middle nest's sap, along x `x`, and its ramp: 2.6 m wide, all that the barbed wire leaves either side of it (wires.ts WIRE.middle). */
export const SAP = { x: 111.7, half: 1.3 };

/**
 * The front trench, from its south end to its north one: bays of 4 to 12 m, offset, no long line of fire. Lines
 * on the even metres, the relief's own nodes: a floor 3 m wide then digs no more of it than one of 2 m on the odd.
 */
export const FRONT: P[] = [
  [124, 12],
  [124, 18],
  [120, 18],
  [120, 24],
  [124, 24],
  [124, 30],
  [120, 30],
  [120, 40],
  [124, 40],
  // 10 m clear of the summit's zone from here to z 72.
  [124, 49.8],
  [118, 49.8],
  [118, 54],
  [121.9, 54],
  [121.9, 58],
  [118.8, 58],
  [118.8, 72],
  [124, 72],
  [124, 80],
  [120, 80],
  [120, 88],
  [124, 88],
  [124, 94],
  [120, 94],
  [120, 102],
  [126, 102],
  [126, 108],
];

/** The other trenches: saps to the nests, zigzags from the front trench to the rounds, and from the rounds on. */
export const COMMS: P[][] = [
  // The south nest's sap; the middle one's, up the lane between the wires, with the rocket's nook.
  [
    [120, 20],
    [116, 20],
  ],
  [
    [118, 54],
    [SAP.x, 54],
    [SAP.x, 64],
  ],
  [
    [SAP.x, 54],
    [SAP.x, 51],
  ],
  // South: the front trench to the mortar pit, to the ammunition dump, and one to the other.
  [
    [132, 22],
    [128, 22],
    [128, 14],
    [124, 14],
  ],
  [
    [124, 28],
    [128, 28],
    [128, 36],
    [140, 36],
    [140, 32],
    [144, 32],
  ],
  [
    [134, 36],
    [134, 25],
  ],
  // The mortar pit and the dump to the rear, and the dump to the summit's foot.
  [
    [138.5, 20],
    [142, 20],
    [142, 14],
    [144, 14],
  ],
  [
    [148, 32],
    [152, 32],
  ],
  [
    [146, 34],
    [146, 36],
  ],
  // North: the front trench to the radio post by two ways, the field gun, the aid post.
  [
    [132, 82],
    [128, 82],
    [128, 76],
    [124, 76],
  ],
  [
    [124, 92],
    [130, 92],
    [130, 86],
    [131, 86],
  ],
  [
    [135.5, 86],
    [140, 86],
    [140, 92],
    [134, 92],
    [134, 99],
  ],
  [
    [140, 92],
    [147, 92],
  ],
  [
    [132, 102],
    [130, 102],
    [130, 106],
    [126, 106],
  ],
  [
    [140.5, 104],
    [144, 104],
    [144, 110],
    [146, 110],
  ],
  // The aid post to the summit's foot and to the rear.
  [
    [150, 88],
    [150, 86],
  ],
  [
    [150, 88],
    [154, 88],
  ],
];

/**
 * The ramps out, from the floor's depth to the ground, 6 m long, a slope of one in three (one in two over 4 m at
 * the summit's foot, whose zone is 10 m clear): at the front trench's
 * ends, by the nests, to the rear and the summit's foot.
 */
export const RAMPS: [from: P, to: P][] = [
  [
    [124, 12],
    [124, 6],
  ],
  [
    [126, 108],
    [126, 114],
  ],
  [
    [116, 20],
    [110, 20],
  ],
  [
    [SAP.x, 64],
    [SAP.x, 70],
  ],
  [
    [144, 14],
    [150, 14],
  ],
  [
    [152, 32],
    [158, 32],
  ],
  [
    [146, 36],
    [146, 40],
  ],
  [
    [150, 86],
    [150, 80],
  ],
  [
    [154, 88],
    [160, 88],
  ],
  [
    [146, 110],
    [152, 110],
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
  { at: [147, 31.4], r: 4.5, kind: 'ammo' },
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
export const PASSAGE = { from: 6, wide: 10.5, level: 12, half: DIG.half, to: [16, 16] };

/**
 * Fire steps: the wall's line they are cut in and which way (into the wall), where they run along it, and how many
 * treads, two but where they face up the slope, whose bank is higher.
 */
export const STEPS: { x: number; way: 1 | -1; z: [number, number]; treads?: number }[] = [
  { x: 122.5, way: -1, z: [13, 15.5] },
  { x: 118.5, way: -1, z: [22, 25] },
  { x: 121.5, way: 1, z: [20, 22], treads: 3 },
  { x: 122.5, way: -1, z: [25.8, 28.2] },
  { x: 118.5, way: -1, z: [38.2, 41] },
  { x: 122.5, way: -1, z: [44, 47.5] },
  { x: 125.5, way: 1, z: [43, 46], treads: 3 },
  { x: 123.4, way: 1, z: [53.5, 57.5], treads: 3 },
  { x: 120.3, way: 1, z: [62.5, 66], treads: 4 },
  { x: 122.5, way: -1, z: [74, 77.5] },
  { x: 118.5, way: -1, z: [79, 81.5] },
  { x: 122.5, way: -1, z: [89.8, 92.2] },
  { x: 118.5, way: -1, z: [96.5, 100] },
  { x: 124.5, way: -1, z: [104.5, 107.5] },
  { x: 129.5, way: 1, z: [15, 18.5], treads: 3 },
  { x: 126.5, way: -1, z: [32.2, 35] },
  { x: 135.5, way: 1, z: [29, 32] },
  { x: 141.5, way: 1, z: [34.4, 37], treads: 4 },
  { x: 143.5, way: 1, z: [16.5, 20] },
  { x: 129.5, way: 1, z: [75.5, 78.5], treads: 3 },
  { x: 128.5, way: -1, z: [87, 90] },
  { x: 141.5, way: 1, z: [86, 89.5] },
  { x: 132.5, way: -1, z: [94, 96.3] },
  { x: 142.5, way: -1, z: [106.5, 110] },
];
