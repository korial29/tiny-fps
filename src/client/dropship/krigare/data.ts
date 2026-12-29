// The Krigare's ship in numbers: the iron assault craft the user approved on a blockout (2026-12-29, ticket #1221;
// ~/dev/tiny-fps-refs/evac-ships/blockout.py krigare()): lapped iron slabs, a ram's two jaws past its nose, eyes under a
// heavy brow, an ember reactor in a cage of ribs along its back. "Every class needs a real technological machine": iron
// and steel, no timber nor hides. Rotors, ramp and bay are the Terrans' (shared/tactics/dropship/data.ts), and so is
// how it wears (WORN in ../data.ts). Metres; x right, y up, the nose toward -z.
import type { Joints, Temper } from '../legs';

/** Its coats: the shell, the slabs, the edges boots wear pale, a slab burnt and gone to rust, what is black, bare steel. */
export const SHELL = [0.17, 0.165, 0.165];
export const IRON = [0.34, 0.325, 0.312];
export const WORNED = [0.46, 0.445, 0.425];
export const RUST = [0.265, 0.205, 0.185];
export const GUN = [0.235, 0.228, 0.225];
export const BLACK = [0.045, 0.042, 0.042];
export const STEEL = [0.6, 0.585, 0.555];
export const BRASS = [0.42, 0.29, 0.13];
/** Its red where no team paints it. */
export const RED = [0.56, 0.07, 0.045];
export const EMBER = [2, 0.62, 0.14];
export const EMBER_DEEP = [1.35, 0.3, 0.06];
export const EYE = [2.2, 0.16, 0.08];
export const LAMP = [1.7, 1.1, 0.55];

/** The hull's stations (../stations.ts): the belly's edge, the beam, the shoulder, the roof's edge. */
export const HULL: readonly (readonly number[])[] = [
  [4.5, 1.32, 0.97, 1.72, 1.42, 1.62, 2.7, 1.0, 3.3],
  [-2.5, 1.32, 0.97, 1.72, 1.42, 1.62, 2.75, 1.02, 3.42],
  [-3.3, 1.12, 0.95, 1.5, 1.45, 1.28, 2.7, 0.75, 3.34],
  [-4.85, 0.75, 1.05, 1.1, 1.5, 0.85, 2.2, 0.42, 2.55],
  [-5.9, 0.36, 1.2, 0.56, 1.45, 0.42, 1.8, 0.2, 1.95],
];

type Range = readonly [number, number];
export interface SlabAt {
  k: number;
  i: number;
  u: Range;
  w: Range;
  /** How far its rear edge and its front one stand off the hull: each laps the one behind it. */
  lift: Range;
  coat: 'iron' | 'worn' | 'rust' | 'paint' | 'gun';
}
/** The slabs lapped along its flanks, clear of the legs' housings (z 1.95 and -1.95) and of the vents. */
export const SLABS: readonly SlabAt[] = [
  // The shoulder's, from the stern to the skull.
  { k: 0, i: 2, u: [0.0, 0.2], w: [0.05, 0.97], lift: [0.05, 0.1], coat: 'iron' },
  { k: 0, i: 2, u: [0.2, 0.4], w: [0.05, 0.97], lift: [0.05, 0.12], coat: 'worn' },
  { k: 0, i: 2, u: [0.4, 0.6], w: [0.05, 0.97], lift: [0.05, 0.13], coat: 'rust' },
  { k: 0, i: 2, u: [0.6, 0.8], w: [0.05, 0.97], lift: [0.05, 0.14], coat: 'iron' },
  { k: 0, i: 2, u: [0.8, 1.0], w: [0.05, 0.97], lift: [0.06, 0.16], coat: 'worn' },
  // The flank's: by the stern, over the vents.
  { k: 0, i: 1, u: [0.02, 0.13], w: [0.03, 0.96], lift: [0.05, 0.09], coat: 'iron' },
  { k: 0, i: 1, u: [0.13, 0.265], w: [0.03, 0.96], lift: [0.05, 0.11], coat: 'gun' },
  { k: 0, i: 1, u: [0.47, 0.64], w: [0.5, 0.97], lift: [0.05, 0.1], coat: 'worn' },
  { k: 0, i: 1, u: [0.64, 0.82], w: [0.5, 0.97], lift: [0.05, 0.12], coat: 'iron' },
  // The skull: its neck, its cheeks, the raked paint, the brow over the eyes.
  { k: 1, i: 1, u: [0.02, 0.96], w: [0.03, 0.97], lift: [0.08, 0.16], coat: 'iron' },
  { k: 1, i: 2, u: [0.04, 0.96], w: [0.03, 0.97], lift: [0.1, 0.18], coat: 'gun' },
  { k: 2, i: 1, u: [0.02, 0.5], w: [0.05, 0.96], lift: [0.06, 0.13], coat: 'iron' },
  { k: 2, i: 1, u: [0.5, 0.97], w: [0.05, 0.92], lift: [0.05, 0.11], coat: 'worn' },
  { k: 2, i: 2, u: [-0.02, 0.24], w: [0.0, 1.0], lift: [0.12, 0.17], coat: 'paint' },
  { k: 2, i: 2, u: [0.2, 0.97], w: [0.76, 1.06], lift: [0.17, 0.2], coat: 'iron' },
  { k: 3, i: 1, u: [0.03, 0.8], w: [0.08, 0.92], lift: [0.05, 0.09], coat: 'gun' },
];
/** The paint raked over the skull's top, a side: along it, from its middle out; the rust and the scrape between. */
export const RAKED: readonly { u: Range; w: Range; lift: Range }[] = [
  { u: [-0.35, 0.42], w: [0.02, 0.45], lift: [0.12, 0.17] },
  { u: [0.46, 0.97], w: [0.02, 0.45], lift: [0.1, 0.14] },
];
/** The eye: where on the skull's upper face, its bars. */
export const EYES = { u: [0.28, 0.9], w: [0.24, 0.7], bars: 3 } as const;

/** The ram: a jaw's outline (z, y) in two pieces, from x to x; its tip's steel. */
export const JAW = {
  x: [1.12, 1.5],
  back: [
    [-3.0, 1.15],
    [-4.9, 0.85],
    [-4.9, 1.75],
    [-3.2, 2.02],
  ],
  fore: [
    [-4.88, 0.87],
    [-5.8, 1.08],
    [-5.8, 1.75],
    [-4.88, 1.73],
  ],
  tip: [
    [-5.78, 1.05],
    [-6.72, 1.34],
    [-6.3, 1.76],
    [-5.78, 1.77],
  ],
  tipX: [1.07, 1.55],
} as const;

/** The reactor: its drum (y, radius, z to z), its ribs (the first one's z, how far apart, how long), a rib's outline. */
export const REACTOR = {
  y: 3.4,
  r: 0.46,
  z: [-0.95, 4.0],
  ribs: { n: 6, z: -0.85, step: 0.82, long: 0.36 },
  rib: [
    [0.66, 3.2],
    [0.58, 3.75],
    [0.32, 3.98],
    [-0.32, 3.98],
    [-0.58, 3.75],
    [-0.66, 3.2],
  ],
  /** The cowl before it, (z, y), half as wide; it bears the emblem. */
  cowl: [
    [-0.75, 3.3],
    [-2.42, 3.34],
    [-1.25, 3.95],
    [-0.75, 3.95],
  ],
  cowlW: 0.58,
  crest: 0.42,
} as const;
/** The stacks, a side: their feet's z; from their foot to their mouth (x, y, and z behind the foot), their radii. */
export const STACKS = {
  z: [0.85, 1.95, 3.05],
  foot: [0.86, 3.2],
  head: [1.1, 4.14, 0.56],
  r: [0.2, 0.165],
} as const;
/** The vents glowing on its flanks between the legs: their x, y, half as long, how many. */
export const VENTS = { x: [1.66, 1.9], y: [1.3, 1.98], half: 1.06, n: 6 } as const;

/**
 * The arms: a pair of girders from the hull (x, z of the front's and the rear's) to a yoke of two rails, `rail` over and
 * under the pivot, bent round the pod out of all it sweeps as it tilts: its flats `flat` from the pivot.
 */
export const ARM = {
  x: 1.5,
  z: [-1.5, 1.85],
  rail: 0.17,
  w: 0.15,
  flat: 1.505,
  bend: 0.623,
  pivot: { r: 0.24, x: 1.2 },
} as const;

/** The pod: eight flat sides, [radius at its corners, height] from its foot out and over; the rim's paint; its teeth. */
export const POD = {
  inner: 0.93,
  wall: [
    [0.93, -0.5],
    [1.06, -0.5],
    [1.17, -0.32],
    [1.17, 0.28],
  ],
  rim: [
    [1.17, 0.28],
    [1.12, 0.42],
    [0.93, 0.45],
  ],
  tooth: { r: [1.02, 1.275], w: [0.19, 0.13], h: [-0.42, 0.47], tip: [-0.33, 0.36] },
  hub: { r: [0.27, 0.15], h: [-0.45, 0.02] },
  /** The engine under it: [radius, height] from its shoulder down to its mouth. */
  engine: [
    [0.34, -0.36],
    [0.62, -0.46],
    [0.62, -0.66],
    [0.42, -0.98],
    [0.36, -0.98],
    [0.33, -0.86],
  ],
} as const;
export const BLADE = { n: 4, r: [0.2, 0.83] } as const;

/** The stern: posts (x, y), how far they stand out; the ram's pillar; the hood over the ramp's swing, (z, y). */
export const STERN = {
  post: [1.27, 1.55],
  y: [0.92, 2.58],
  proud: 4.82,
  seat: 4.592,
  cut: [0.95, 2.55],
  pillar: { x: 1.68, z: 4.66, y: [0.98, 2.05, 2.72], r: [0.105, 0.06] },
  hood: [
    [3.85, 3.3],
    [4.5, 3.34],
    [4.58, 3.54],
    [5.02, 3.54],
    [5.06, 3.92],
    [4.4, 4.04],
    [3.85, 3.98],
  ],
  hoodW: 0.86,
} as const;

/** The legs (../legs.ts): the joints of a right one stood. */
export const JOINTS: Joints = { hip: [2.0, 2.0], knee: [2.8, 1.55], ankle: [2.75, 0.42], z: 1.95 };
/** Its legs' temper: heavy and slow, each stops half way as if it stuck, then falls into its lock; the front claws reach first. */
export const TEMPER: Temper = {
  out: {
    from: [0.08, 0.2, 0.02, 0.13],
    long: [0.65, 0.68, 0.68, 0.7],
    lag: [0.09, 0.12],
    hitch: 0.6,
  },
  fold: {
    from: [0, 0.33, 0.21, 0.1],
    long: [0.5, 0.54, 0.52, 0.5],
    lag: [0.09, 0.13],
    hitch: 0.45,
  },
  over: [6.6, 8.5],
  trail: 0.2,
  hang: [0.065, 0.03, 0.045, 0.02],
};
/** A leg's shapes: half as high at each end and half as wide of its thigh and its shin, its pins, its claws. */
export const LEG = {
  thigh: { h: [0.24, 0.2], w: [0.3, 0.25] },
  shin: { h: [0.19, 0.11], w: [0.27, 0.15] },
  hip: 0.26,
  knee: { r: 0.25, half: 0.38 },
  claw: { n: 6, r: [0.05, 0.61], w: [0.15, 0.05], h: [0.38, 0.06] },
  housing: { x: [1.58, 2.18], y: [1.5, 2.34], cheek: [0.35, 0.54] },
} as const;

/** Its position lights, on the right: the horns' tips, the ends of the yokes; from afar the first alone. */
export const LIGHTS = [
  [1.5, 4.0, 5.0],
  [4.2, 2.99, -2.86],
  [4.2, 2.99, 3.01],
] as const;
/** What lights and dirties it: the belly's dark, the soot by the stacks, the reactor's glow on its cage. */
export const GRIME = {
  belly: { y: [0.9, 1.9], k: 0.8 },
  soot: { r: 0.34, k: 0.45 },
  glow: [0.55, 0.12, 0],
} as const;
