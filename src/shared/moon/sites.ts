// The moon's sites: the craters, ridges, mounds, flats and what stands in them (the data the ground and the layout read).

import { hash } from '../maths/hash';
import { c1 } from './rift';
import { ZED } from './constants';

export const sm = (t: number) => c1(t) * c1(t) * (3 - 2 * c1(t));

export const far = (a: number, b: number) => Math.sqrt(a * a + b * b);

// The relief's pieces, x and the distance from the centre line (so blue's half is red's mirror).
/**
 * Craters, x, z, radius and how deep as a share of the radius: a bowl under a rim, both wandering
 * with the bearing (the rim is 0.03 to 0.075 of the radius high and up to 10 % nearer or further),
 * flat for 4 m. The first is the Bowl; the small ones by a big one's rim are its secondaries.
 */
export const BOWLS = [
  [-100, 0, 46, 0.13],
  [-4, 224, 36, 0.12],
  [110, 236, 16],
  [-112, 108, 14],
  [236, 170, 13],
  [-52, 230, 10],
  [80, 184, 14],
  [150, 250, 13],
  [-36, 168, 10],
  [200, 152, 12],
  [262, 134, 14],
  [240, 150, 9],
  [-140, 60, 12],
  [-66, 60, 9],
  [40, 262, 10],
  [118, 200, 11],
];

/** Jump ramps, where the rise starts and the unit way up: 16 m long, 5.6 m high (19 degrees), 12 m wide, the lip flat for 4 m (no knife edge under a rover). */
export const RAMPS = [
  [-20, 0, -1, 0],
  [192, 124, 0, -1],
  [64, 236, 1, 0],
  [-60, 100, 0, 1],
];

/** The ridge east of the arena (x, the z its crest ends at) and the antennas' hill south-east (x, z). */
export const [RIDGE, HILL] = [
  [248, 64],
  [180, 200],
];

/**
 * The mounds by the rille, their middle x: a ramp up to the lip, RISE m long and MOUND m high (21
 * degrees), 8 m wide with 8 m of flank each side. A rover at speed flies the 16 m to the twin
 * across and lands on its back.
 */
export const MOUNDS = [48, 144];

export const [MOUND, RISE] = [3, 8];

/**
 * Where the field stays flat at y 0, x0, z0, x1, z1 with z from the centre line: the landing pad,
 * the dome and the spawns, the modules and tubes, the two rovers, the packs on the
 * floor, the run-up to each mound. The relief is 0 for 6 m round each (so the lattice's
 * triangles are level over it) and back to itself 6 m further. The lips need none: the field
 * starts 12 m behind them.
 */
export const FLATS = [
  [27, 67, 53, 93],
  [0.5, 67, 26.5, 93],
  [56, 74, 104, 133],
  [96, 56, 125, 90],
  [88, 66, 92, 70],
  // Where the field's rover stood: still level, by the rock beside it.
  [98, 36, 102, 40],
  [55, 77, 59, 81],
  [152, 76, 156, 80],
  [30, 45, 30, 45],
  [131, 48, 131, 48],
  [50, 106, 50, 106],
  [35, 104, 35, 104],
  [103, 24.5, 103, 24.5],
  [45, 20, 51, 54],
  // The hollow's middle: the field is level round it, the bowl goes down from there.
  [114, 36, 114, 36],
  [141, 20, 147, 54],
];

/** The boulder field south-west: x, z, radius. */
const FIELD = [
  [0, 0, 4.5],
  [-14, 6, 3],
  [10, -12, 3.5],
  [16, 10, 2.5],
  [-8, -16, 2.2],
  [-20, -8, 3.8],
  [6, 18, 3],
  [22, -4, 2],
  [-12, 20, 2.4],
].map(([x, z, r]) => [x - 50, z + 330, r]);

/** The east stepping stones in the rille, x0, z0, x1, z1 and the top. */
export const PILLARS = [
  [126, 143, 131, 147, 1.2],
  [130, 138.5, 135, 141.5, 2.4],
  [126, 133, 131, 137, 1.2],
];

/**
 * Two rock spires in the middle of the rille on the centre line, a power-up on each (the user,
 * 2026-11-28): x0, z0, x1, z1 and the top, drawn as the stones are. 7 to 8 m from either lip and
 * over 2 m up: a sprint, a double jump and a pull up, over the void. The double damage on the
 * west one, the super armour on the east one, in sight of the bridge.
 */
export const SPIRES = [
  [49.1, 139.1, 50.9, 140.9, 2.6],
  [115.1, 139.1, 116.9, 140.9, 2.3],
];

/** The three dishes on the hill and the lander wrecked in the Bowl. */
export const DISHES = [
  [180, 340],
  [173, 346],
  [186, 347],
];

export const WRECK = [BOWLS[0][0] - 4.5, ZED / 2];

/** Where the boulders stood, red's (x, z, radius): the field's six stones, those along the three walls of the half, and the boulder field's. No rock there now, no box: the scenery scatters pebbles thickest round each. */
export const SITES = [
  [8, 184, 2.5],
  [36, 156.5, 3.1],
  [72, 159.5, 1.9],
  [100, 167, 2.8],
  [128, 177.5, 3.4],
  [14, 164, 2.2],
  ...Array.from({ length: 36 }, (_, i) => {
    const h = (k: number) => hash(i, k, 41);
    const b = Math.floor(h(1) * 3);
    const [x, z0] =
      b < 2 ? [(b ? 151 : 0) + h(2) * 9, 150 + h(3) * 122] : [5 + h(2) * 150, 273 + h(3) * 7];
    return [x, z0 + (b === 0 && Math.abs(z0 - 174) < 8 ? 16 : 0), 0.6 + 2.4 * h(4) * h(4)];
  }),
  ...FIELD,
];
