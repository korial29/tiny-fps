// The tuned numbers of Landfall's generated territories (the user, 2026-12-16: the conquest's
// lesser territories play a simplified, random variant of their region's map, like Diablo's).
// The camps, the headlands, the forest with its bunker and the two spires in the lagoon stay as
// the hand-made map has them; the field of sand between the camps is drawn, red's half written and
// mirrored across z = 125: no wreck, no buggy, no volcano. Metres, x and z as the map's (red's half
// z 125 to 250, blue's its mirror). No DOM, no Node API.
import type { Vec3 } from '../../beach/constants';
import type { WorldDef } from '../../world';
import type { Range } from '../random';

/** Draws of a field, at most, before the fullest is kept (the field's floor, FEATURE_FLOOR). */
export const FIELDS = 20;
/** Sands drawn at most, each FIELDS fields, before a seed gives none: on some, no lane finds dry sand. */
export const SANDS = 3;

/**
 * Where the drawn relief reaches: whole up to x `land[0]`, gone by `land[1]` (the first palms,
 * where the forest's solid is laid on the hand-made ground), and gone from `camp[0]` to `camp[1]`
 * metres off the centre line (the camp's level sand and the headland's rocks, on the hand-made
 * ground too).
 */
export const REACH = { land: [86, 94], camp: [95, 105] } as const;

/** The dunes: their height (the hand-made 0.9), the width of a dune and where they start inland. */
export const DUNE_HIGH: Range = [0.5, 1.7];
export const DUNE_WIDE: Range = [8, 18];
export const DUNE_FROM: Range = [36, 52];
/** A long ridge of sand along the beach, its chance, its line's x, half width and height. */
export const BERM = {
  chance: 0.6,
  x: [50, 72] as Range,
  wide: [5, 9] as Range,
  high: [0.7, 1.5] as Range,
};
/**
 * The tidal inlets, the sea let into the sand: how many, the middle's z, half width, how far
 * inland (x), and the floor's height (wadeable: the runner's floor is DEPTH, -1.4).
 */
export const INLETS: Range = [0, 2];
export const INLET = {
  z: [136, 192] as Range,
  half: [3, 6.5] as Range,
  x: [40, 58] as Range,
  floor: -0.7,
};

/**
 * The bots' lanes (routes.ts), west to east, each from the camp's front (START) to a point on the
 * centre line by two turns: their x ranges, the turns' z. Nothing stands within LANE_CLEAR of a
 * lane, and a lane stays dry.
 */
export const START = [60, 205];
export const LANES: Range[] = [
  [35, 44],
  [52, 68],
  [74, 85],
];
/**
 * The set piece at the middle of the field, one a seed (the user, 2026-12-17: without the hand-made
 * wreck the field read empty): an engine torn off on each side of a heap of wreckage, a wing lying
 * flat with a slab of skin standing on it each side, or a reef of boulders. It lies along the
 * centre line at x `at`, and the lanes keep to the ranges of that slot, LANE_CLEAR off it (the
 * turns round to the lattice's 4 m).
 */
export const SET_SLOTS = [
  {
    // By the water: the west lane moves inland (by the sea the sand is wet).
    at: [37.5, 38.5] as Range,
    lanes: [
      [48, 55],
      [60, 68],
      [76, 85],
    ] as Range[],
  },
  {
    at: [67.5, 68.5] as Range,
    lanes: [
      [35, 44],
      [52, 57],
      [78, 85],
    ] as Range[],
  },
];
export const SETS = ['engines', 'wing', 'reef'] as const;
/** An engine (client hulk/engine.ts: a nacelle of radius 2.5) on the sand: half its width, its length, its top over the sand. */
export const ENGINE = { half: 2.5, long: 9, top: 4.5, from: 3 };
/** The heap between the engines: half its width, half its length along z, its height. */
export const HEAP = { half: 2.2, long: 2.5, h: 2.6 };
/** The wing: half its width and length, its height (a step a runner climbs); its slabs: half width, z off the line, height over it. */
export const WING = { half: 4.5, long: 12, h: 1.1, slab: 4, slabZ: 7, slabH: 3 };
/** The reef: its boulders, their radius from the line outward, height, and how far x wanders. */
export const REEF = {
  rocks: 4,
  r: [3.8, 2.8] as Range,
  h: [4, 5.5] as Range,
  wander: 1,
  step: 4.2,
};
/**
 * Cover at mid distance from the camp (the user, 2026-12-17: the camp's view was bare sand): a
 * boulder or a container in this x and z box, red's, off the lanes; a field without one is redrawn.
 */
export const MID_COVER = {
  x: [40, 80] as Range,
  z: [166, 198] as Range,
  r: [2.6, 3.6] as Range,
  h: [3.8, 5.2] as Range,
};
export const TURN_NEAR: Range = [182, 194];
export const TURN_FAR: Range = [148, 166];
export const LANE_CLEAR = 3;
/**
 * Room kept round the flak and rocket racks the field's sand carries (beach/camp.ts FLAKS, ROCKETS;
 * 2026-12-18, a field once laid a lane's pack or a debris beside one): a lane's turn, where a pack
 * lies, `pack` m off one (test/pickups.ts: 4 PACK_R), and a piece or a boulder's reach out of the
 * square `piece` m round it (RACK_R and a margin).
 */
export const RACK_KEEP = { pack: 3.8, piece: 1.5 };
/** The most a lane's turn may rise or fall a metre along z (test/routes.ts: a runner stops within a metre of it, within 20 cm of its height). */
export const TURN_SLOPE = 0.15;
/** The ground at a lane's turns is over DRY (the packs lie there), and under its runs over WADE (an inlet is waded, not swum: SWIM_DEPTH is 1.1). */
export const DRY = 0.05;
export const WADE = -0.8;

/** The field's x and z, red's: features are drawn in it. */
export const FIELD = { x: [33, 87] as Range, z: [127, 199] as Range };
/** The camp's front, z: no boulder's flank reaches past it (the spawns and the flag behind). */
export const CAMP_FRONT = 203.5;

/**
 * The boulders: clusters, rocks in each, how far from the cluster's middle, radius, height. The
 * first rock is the cluster's biggest.
 */
export const CLUSTERS: Range = [3, 5];
export const IN_CLUSTER: Range = [1, 3];
export const CLUSTER_SPREAD = 4;
export const ROCK_R: Range = [2, 5.2];
export const ROCK_H: Range = [1.6, 5.6];
/**
 * A spit of rocks run out into the lagoon (its chance): from x0 in the water to x1 on the sand,
 * its end z drawn off its start by `skew`, so many rocks, their radius from r[1] at sea to r[0].
 */
export const SPIT = {
  chance: 0.5,
  x0: [10, 22] as Range,
  x1: [38, 52] as Range,
  skew: [-20, 20] as Range,
  rocks: [4, 7] as Range,
  r: [1.4, 3.2] as Range,
};
/** Room kept round a rock past its radius (blockOf() reaches 1.15 R at most). */
export const ROCK_REACH = 1.25;

/**
 * The debris, the wreck's that the sea and the crash strewed: how many pieces and their kinds by
 * weight. Each is laid on the sand (beach/boxes.ts lay()): its size, its top over the highest
 * ground under it.
 */
export const DEBRIS: Range = [5, 11];
// Sizes raised 2026-12-17: the user found the first ones tiny from the wide camera.
export const KINDS = [
  // A container on its side, along x or z.
  { kind: 'container', w: 2.6, l: 7.5, h: [2.3, 2.9] as Range, weight: 3 },
  // A slab of the skin standing in the sand: cover a runner's height.
  { kind: 'panel', w: 0.5, l: 6.5, h: [2.3, 3] as Range, weight: 3 },
  // A plate of it lying flat.
  { kind: 'panel', w: 4.5, l: 5, h: [0.3, 0.8] as Range, weight: 2 },
  // A crate.
  { kind: 'crate', w: 3, l: 3, h: [0.1, 0.1] as Range, weight: 2 },
  // A landing gear on its side.
  { kind: 'gear', w: 3.2, l: 3.2, h: [2.8, 3.4] as Range, weight: 1 },
] as const;
/**
 * The skin's paint on a generated beach: weathered and matt, no gloss (white glared on the dark
 * basalt sand, the user, 2026-12-17). Client hulk/debris.ts panel reads it as the brush's tint.
 */
export const WEATHERED: [number, number, number] = [0.3, 0.3, 0.29];
/** The debris strewn along the crash's trail rather than scattered: its chance, and how far off its line a piece lies. */
export const TRAIL = 0.5;
export const TRAIL_OFF = 7;
/** The centre line's own piece, written once across it: a container lying along z, its chance. */
export const CENTRE_CRATE = 0.55;
/** Room kept between two pieces, and between a piece and a rock. */
export const PIECE_GAP = 2;
/** Burning debris: the chance that a container or a gear smokes. */
export const SMOKING = 0.3;

/** The palms on the sand: clumps, palms in each, how far from its middle; the clumps' x. */
export const CLUMPS: Range = [1, 3];
export const IN_CLUMP: Range = [2, 5];
export const CLUMP_SPREAD = 3.5;
export const CLUMP_X: Range = [62, 87];

/**
 * The islets in the lagoon, red's (beach/islets.ts ISLETS' form): how many, where (their foot keeps
 * off x 24, where the drawn ground starts to differ from the hand-made map's that isletOf() reads),
 * radius, low and high tops and the chance of a high one; clear of the columns up to the spires.
 */
export const ISLETS: Range = [5, 14];
export const ISLE_X: Range = [-34, 17];
export const ISLE_Z: Range = [130, 246];
export const ISLE_R: Range = [1.4, 3.4];
export const ISLE_LOW: Range = [0.3, 1.2];
export const ISLE_HIGH: Range = [1.8, 2.6];
export const ISLE_TALL = 0.25;
export const ISLE_FOOT = 24;
/** The columns and the spires (STEPS, SPIRES): x0, z0, x1, z1 no islet comes into. */
export const ISLE_KEEP = [-37, 120, -9, 142];

/**
 * The field's floor: no seed is played with less. A score of what stands on it (each rock's
 * radius times height, each piece's footprint over 4 m², times its height) and at least
 * that many boulders and pieces, red's.
 */
export const FEATURE_FLOOR = 70;
export const LEAST = { rocks: 3, pieces: 5 };

export interface Palette {
  name: string;
  /** The dry sand and the forest's floor of litter (Cove.sand). */
  sand: [Vec3, Vec3];
  /** The sea's shallows, its deep and what a metre of it takes (Cove.sea). */
  sea: [Vec3, Vec3, Vec3];
  sun: WorldDef['sun'];
  sky: WorldDef['sky'];
  fog: NonNullable<WorldDef['fog']>;
}

/** The hand-made map's absorption: red goes first, so pale sand turns turquoise, then blue. */
const CLEAR: Vec3 = [0.42, 0.07, 0.055];

export const PALETTES: Palette[] = [
  {
    // The hand-made map's: high, warm, a turquoise lagoon.
    name: 'caribbean',
    sand: [
      [0.64, 0.59, 0.48],
      [0.3, 0.25, 0.15],
    ],
    sea: [[0.02, 0.42, 0.5], [0.004, 0.09, 0.3], CLEAR],
    sun: { dir: [-0.47, 0.83, 0.3], color: [3.2, 3, 2.6] },
    sky: [
      [0.1, 0.32, 0.75],
      [0.55, 0.75, 0.9],
    ],
    fog: [0.6, 0.78, 0.9, 0.0012],
  },
  {
    // A low sun over the sea: long shadows inland, an orange haze.
    name: 'sunset',
    sand: [
      [0.7, 0.57, 0.44],
      [0.28, 0.2, 0.12],
    ],
    sea: [[0.05, 0.3, 0.42], [0.01, 0.05, 0.2], CLEAR],
    sun: { dir: [-0.86, 0.3, 0.2], color: [3.3, 2.2, 1.35] },
    sky: [
      [0.22, 0.2, 0.42],
      [0.95, 0.58, 0.38],
    ],
    fog: [0.86, 0.6, 0.45, 0.0016],
  },
  {
    // A volcanic island: black sand, a grey sky, a dark green sea.
    name: 'basalt',
    sand: [
      [0.2, 0.19, 0.18],
      [0.16, 0.13, 0.09],
    ],
    sea: [
      [0.02, 0.3, 0.34],
      [0.003, 0.06, 0.18],
      [0.36, 0.08, 0.07],
    ],
    sun: { dir: [-0.3, 0.85, -0.42], color: [2.6, 2.6, 2.65] },
    sky: [
      [0.33, 0.4, 0.5],
      [0.7, 0.74, 0.78],
    ],
    fog: [0.62, 0.67, 0.72, 0.002],
  },
  {
    // Coral sand, pink, a bright shallow lagoon.
    name: 'coral',
    sand: [
      [0.78, 0.6, 0.55],
      [0.32, 0.22, 0.16],
    ],
    sea: [
      [0.04, 0.52, 0.55],
      [0.005, 0.12, 0.34],
      [0.4, 0.06, 0.05],
    ],
    sun: { dir: [0.2, 0.9, 0.38], color: [3.3, 3.1, 2.8] },
    sky: [
      [0.06, 0.28, 0.78],
      [0.6, 0.8, 0.95],
    ],
    fog: [0.62, 0.8, 0.95, 0.0011],
  },
  {
    // A squall coming in: a grey-green sea, a dim white sun, a thick haze.
    name: 'squall',
    sand: [
      [0.56, 0.54, 0.48],
      [0.24, 0.22, 0.15],
    ],
    sea: [
      [0.05, 0.24, 0.24],
      [0.01, 0.05, 0.09],
      [0.3, 0.09, 0.08],
    ],
    sun: { dir: [-0.4, 0.75, -0.5], color: [1.8, 1.9, 2.05] },
    sky: [
      [0.24, 0.27, 0.31],
      [0.52, 0.56, 0.58],
    ],
    fog: [0.46, 0.5, 0.52, 0.0038],
  },
  {
    // Dawn behind the forest: the sun low from inland, a pink sky over the sea.
    name: 'dawn',
    sand: [
      [0.68, 0.62, 0.53],
      [0.26, 0.22, 0.14],
    ],
    sea: [[0.03, 0.36, 0.48], [0.006, 0.08, 0.26], CLEAR],
    sun: { dir: [0.8, 0.36, -0.3], color: [3, 2.45, 2] },
    sky: [
      [0.2, 0.3, 0.6],
      [0.95, 0.74, 0.62],
    ],
    fog: [0.82, 0.72, 0.68, 0.0018],
  },
  {
    // White sand and a milky lagoon under a high sun.
    name: 'atoll',
    sand: [
      [0.8, 0.78, 0.72],
      [0.34, 0.3, 0.2],
    ],
    sea: [
      [0.02, 0.56, 0.56],
      [0.003, 0.12, 0.36],
      [0.38, 0.06, 0.05],
    ],
    sun: { dir: [-0.25, 0.92, 0.3], color: [3.3, 3.2, 3] },
    sky: [
      [0.05, 0.3, 0.8],
      [0.6, 0.82, 0.96],
    ],
    fog: [0.64, 0.82, 0.96, 0.001],
  },
];

/**
 * The buggies' roads on a plain seed (the user, 2026-12-19: bots drive the buggy camp to camp):
 * red's from its parked buggy (BEACH.rovers, 79, 222) past the east crate to `out`, onto a lane at
 * its near turn, along it to the centre line and on by its twin to blue's camp front: a road a
 * lane (the user, 2026-12-19: every clear lane, a bot drawing one a ride). A road is kept only when nothing taller than a step stands
 * within `clear` m of it: the buggy's half width (RB 1.05) and 1.5 m for a bot's cut corners.
 */
/**
 * A road is no longer than `long` m from the buggy to the other camp's front: a bot's ride lasts
 * RIDE.DRIVE ticks at most (valet.ts), and a road by the sea (lanes at x 36..40, 219..223 m) took
 * 800..853 of its 900 over the thirty seeds, against 753 at most for 215 m.
 */
export const ROAD = { out: [80, 204] as [number, number], clear: 2.6, long: 216 };
