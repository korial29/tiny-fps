// The numbers of the rock that comes down behind him as it is seen (docs/CAVES.md "The rockfall"): metres, heights over the
// clearing's ground, seconds into the scene `threat`. What stops him is shared/caves/rockfall.ts.
import type { Vec3 } from '../../mesh';
import { BIG, BURIED, ROCKS } from '../../sfx/caves/rockfall/data';
import type { Tint } from '../data';

/** The blast; then, by its sound: the first slab on the ground, the way shut. */
const AT = 0.15;
export const FALLS = { blast: AT, first: AT + ROCKS, shut: AT + BURIED } as const;
/** When each of the slabs lands, as it is heard to. */
export const SLABS = BIG.map(([late]) => AT + late).filter(t => t <= FALLS.shut);

/** The charges on the bridge's front: when each goes off, and where. */
export const CHARGES: readonly (readonly [at: number, p: Vec3])[] = [
  [FALLS.blast, [64.2, 41.6, 53.2]],
  [0.21, [64, 42.6, 50.4]],
  [0.3, [64, 42.2, 56]],
];
/** Where it is heard. */
export const ROCK_AT: Vec3 = [63, 38, 53];

/** The heap's front down its middle: how high it is at each x, the bridge's underside over its top. */
export const FRONT: readonly (readonly [x: number, high: number])[] = [
  [60.6, 7],
  [61.6, 6.3],
  [62.5, 5.4],
  [63.4, 4.2],
  [64.2, 2.8],
  [64.8, 1.45],
  [65.5, 0.6],
  [66.6, 0.05],
  [67.4, -0.1],
];
/** Its two ends, in the cliffs; its middle, out of which it bulges `bulge` m over the ends; its front ragged by so much; its bumps. */
export const HEAP = {
  z: [48, 58],
  middle: 53,
  half: 4.6,
  bulge: 0.55,
  ragged: 0.3,
  bumps: 0.45,
} as const;

/**
 * Its stones, the largest first: how many, their half length, from x to x on its front, how flat (half height and depth by the
 * length), how many faces are hewn off, how closely they lie, and how far they are turned from lying on it (rad).
 */
export interface Lot {
  n: number;
  r: readonly [number, number];
  x: readonly [number, number];
  flat: readonly [number, number];
  cuts: number;
  close: number;
  tilt: number;
  tints: readonly Tint[];
}
const [SLAB, STONE] = [
  [0.36, 0.66],
  [0.62, 0.8],
] as const;
const [HEAVY, LIGHT] = [
  ['rock', 'rock', 'warm'],
  ['rock', 'rock', 'warm', 'warm', 'pale'],
] as const;
export const LOTS: readonly Lot[] = [
  // One a landing of SLABS.
  {
    n: 7,
    r: [1.35, 1.75],
    x: [61.4, 63.8],
    flat: SLAB,
    cuts: 7,
    close: 0.62,
    tilt: 0.45,
    tints: HEAVY,
  },
  {
    n: 30,
    r: [0.72, 1.05],
    x: [61, 64.5],
    flat: STONE,
    cuts: 7,
    close: 0.66,
    tilt: 0.8,
    tints: HEAVY,
  },
  {
    n: 62,
    r: [0.36, 0.6],
    x: [61.4, 65.5],
    flat: STONE,
    cuts: 6,
    close: 0.72,
    tilt: 1.2,
    tints: LIGHT,
  },
  {
    n: 110,
    r: [0.15, 0.3],
    x: [62, 66.4],
    flat: STONE,
    cuts: 4,
    close: 0.8,
    tilt: 1.6,
    tints: LIGHT,
  },
  {
    n: 170,
    r: [0.05, 0.12],
    x: [64.4, 67.8],
    flat: STONE,
    cuts: 3,
    close: 1.1,
    tilt: 1.6,
    tints: LIGHT,
  },
];
/** Under this half length a stone has no worn edges; under TINY.r, TINY.group fall together. */
export const SMALL = 0.31;
export const TINY = { r: 0.13, group: 8 };

/** Their light by that of the rock round them: fresh out of the dark of it, the earth darker; moss (0 to 1) left on some of the larger. */
export const LOOK = { light: 0.84, earth: 0.42, moss: 0.55, mossy: 0.3 };

/** The stones lie so deep in the heap, a share of their half length; the earth between them so far under its front. */
export const SUNK = { stone: 0.3, earth: 0.3 };

/** How they fall: from this box in the bridge, thrown down so fast, to roll so far down the heap; the hops as they land and their time. */
export const DROP = {
  from: { x: [60.6, 62.7], y: [6.3, 8.4] },
  down: [3, 6],
  roll: [0.15, 0.5],
  hop: 0.24,
  hops: 0.28,
  rolls: 0.5,
  spin: [1.5, 5],
} as const;

/** Each charge's smoke, dark: `v` out to the clearing and `up`, m/s. */
export const SMOKE = {
  n: 9,
  v: [0.8, 3.6],
  up: [-1.6, 1.6],
  life: [0.7, 1.5],
  from: 0.7,
  to: [1.3, 2.2],
  thick: 0.5,
} as const;
/** The slabs' as they land, a push of it: less, lower, and soon gone. */
export const PUSH = {
  n: 3,
  v: [0.3, 1.6],
  up: [0.2, 1],
  life: [0.6, 1.1],
  from: 0.5,
  to: [1, 1.6],
  thick: 0.36,
} as const;
/**
 * The dust, of the bridge as it breaks and of each stone from `r` up as it lands: clouds of fine grains, as the ship's wind has them
 * (ship/wash.data.ts DUST: a puff of smoke is a white disc in pixel art). How many grains; how long it lasts; how large it is
 * at first and what it swells by; how fast it goes out to the clearing, and up, and is spent (a second); its roll (rad/s);
 * a grain's width, its least for each metre from the eye, how long it is; none nearer the eye than the first of `clear`.
 */
export const DUST = {
  r: 0.5,
  broken: { n: 7, z: [49, 57], y: [39.4, 41.4] },
  grains: 230,
  lasts: [1.5, 2.5],
  size: 0.45,
  swells: 1.5,
  out: [0.5, 3.4],
  up: [0.5, 1.9],
  spent: 1.9,
  rolls: 1.5,
  wide: 0.022,
  least: 0.0036,
  long: 0.045,
  clear: [2.5, 6],
} as const;
/** Its colours: ground limestone. */
export const DUSTS: readonly Vec3[] = [
  [0.46, 0.4, 0.31],
  [0.55, 0.48, 0.38],
  [0.38, 0.33, 0.26],
  [0.62, 0.55, 0.44],
];
