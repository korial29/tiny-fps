// The Jarl's den as drawn, in numbers (docs/JARL.md, "The den"; its places are shared/den/data.ts):
// the armoured wall, the sea's barrier, the gate, the reactor, the pylons, what stands on them.
// Metres over the sand unless said; colours linear RGB.
import type { Flesh } from '../jarl/data/body';
import type { Vec3 } from '../mesh';

/** Bone: weathered on what looks up, brown where it is hollow. */
export const BONE = [0.66, 0.58, 0.42];
export const SOCKET = [0.035, 0.025, 0.02];
export const HORN = [0.2, 0.15, 0.11];
/** The war paint on the plates: the Krigare's blood red. */
export const BLOOD = [0.42, 0.045, 0.035];
/** The lamps' red, his own (guards/data/stuff.ts seam), dimmer: a wall of them stays behind his. */
export const GLOW = [1.5, 0.1, 0.07];
/** The dark of a channel or a niche. */
export const SHUT = [0.018, 0.018, 0.022];
/** The reactor's core from its skin to its heart, and its coals. */
export const CORE = [
  [1.5, 0.2, 0.04],
  [2.4, 1.25, 0.45],
];
export const EMBER = [1, 0.36, 0.08];
/** The banners' cloth: a dark red, on which the horned helm's bone and iron read. */
export const CLOTH = [0.3, 0.03, 0.035];

/**
 * The wall (the user, 2027-01-01: "more technological"): metres between two posts, about; how far its plates, its back and a
 * niche stand behind its face; its plating's light, paler than the Jarl's own steel, or he is lost before it.
 */
export const WALL = { bay: 2.95, plate: 0.06, back: 0.3, niche: 1.15, light: 0.62 } as const;
/** The bays that are open niches, by the wall's seed (fence.ts) and the bay's number: what stands in them. */
export const NICHES: Record<string, 'generator' | 'axes' | 'crates'> = {
  '1:4': 'generator',
  '6:3': 'axes',
  '6:8': 'generator',
  '7:3': 'crates',
  '8:0': 'axes',
};

/** The sea's barrier: from z to z, a segment's length and height, the gap its beams of energy cross, their heights. */
export const BARRIER = {
  z: [19.4, 52.6],
  long: 3.3,
  high: 1.3,
  gap: 1.5,
  beams: [0.36, 0.7, 1.04],
} as const;

/** The fires (landfall/smoke.ts): x, z, over the sand, the smoke's height, its radii at the foot and at the top, the flames' scale: the two bowls either side of the gate. */
export const FIRES: readonly number[][] = [
  [54.1, 58, 3.95, 5, 0.3, 1.2, 0.85],
  [67.9, 58, 3.95, 6, 0.3, 1.3, 0.85],
];

/** The reactor behind him: its basin's height, its claws' number and how high they close over the core; its flames as FIRES' last four but for their place off its middle. */
export const REACTOR = {
  rim: 1.05,
  claws: 6,
  high: 4.5,
  flames: [
    [0, 0, 2.7, 24, 0.6, 3.4, 1.55],
    [-1.3, 0.7, 0.9, 1.4, 0.4, 0.7, 0.75],
    [1.35, 0.8, 0.9, 1.4, 0.4, 0.7, 0.7],
  ],
} as const;

/** The gate: its posts' half width and height, its beam's foot and head, its doors' height, the war mask's scale. */
export const PORTAL = { half: 0.5, high: 7.7, beam: [6.5, 7.35], doors: 2.2, mask: 7.2 } as const;

/** The banners: the masts' x along the north fence, their z, the cloth's top over y 0, its size. */
export const BANNERS = {
  x: [56.8, 76.2],
  z: 14.3,
  top: 10.2,
  width: 2.3,
  height: 4.4,
  reach: 0.25,
} as const;
/** The gate's banners, either side of its mask, facing him. */
export const GATE_BANNERS = {
  off: 2.9,
  top: 6.35,
  width: 1.5,
  height: 2.6,
  reach: 0.3,
} as const;

/**
 * The great horned helm on a rock behind the north fence, over his head as red comes in: the
 * outcrop's x, z, radius, height and seed, how deep its foot is sunk, half its width.
 */
export const HELM = { rock: [52, 3.2, 6.5, 6.2, 7], sunk: 0.35, scale: 5 } as const;

/**
 * The duel's ring, flush in the sand: its radius, how many segments, each one's share of its step and its width. Every
 * `lamp`th has a thread of light, dim: in this fight a red disc on the ground is an attack on its way (docs/JARL.md).
 */
export const RING = {
  r: 7.6,
  n: 28,
  share: 0.62,
  wide: 0.3,
  lamp: 2,
  glow: [0.17, 0.02, 0.016],
} as const;

/** The skulls left, mounted on steel on the boulders: at, the yaw it looks (a player's), its scale. */
export const TROPHIES: readonly (readonly [Vec3, number, number])[] = [
  [[51.25, 2.5, 37.3], -1.5, 1.35],
  [[71.2, 2.4, 36.3], 1.55, 1.35],
];

/** Scrap about the floor: how many, and how far off the middle they lie (from, over): the ring's inside swept, and `clear` metres round where he stands (a skull lay between his feet in his cinematic). */
export const LITTER = { n: 36, from: 9, over: 13, clear: 1.2 } as const;

/**
 * The war mask of the gate and the pylons (mask.ts): the Jarl's kind, a skull of steel, never a horn on it (the user,
 * 2027-01-01), bolder than the one he wears, to read from across the den: deeper sockets, hollow cheeks, pale teeth.
 * A head's size, from the point of its chin: y up, -z ahead, its right side's; its masses, then what is cut out of them.
 */
export const SKULL: Flesh[] = [
  { at: [0, 0.222, 0.005], size: [0.134, 0.15, 0.178], k: 0 },
  { at: [0, 0.1, -0.085], size: [0.074, 0.11, 0.108], k: 0.03 },
  { a: [0, 0, -0.16], b: [0.056, 0.026, -0.12], r: [0.026, 0.026], k: 0.02 },
  { a: [0.056, 0.026, -0.12], b: [0.1, 0.1, -0.02], r: [0.026, 0.02], k: 0.015 },
  { a: [0.056, 0.128, -0.166], b: [0.126, 0.152, -0.05], r: [0.017, 0.022], k: 0.01 },
  { a: [0, 0.236, -0.188], b: [0.112, 0.262, -0.108], r: [0.018, 0.018], k: 0.012 },
  { a: [0, 0.24, -0.192], b: [0, 0.176, -0.204], r: [0.014, 0.01], k: 0.01 },
  { a: [0, 0.3, -0.165], b: [0, 0.368, -0.04], r: [0.012, 0.016], k: 0.01 },
  { a: [0, 0.368, -0.04], b: [0, 0.36, 0.1], r: [0.016, 0.014], k: 0.01 },
];
export const HOLES: Flesh[] = [
  { a: [0.046, 0.19, -0.215], b: [0.078, 0.2, -0.18], r: [0.036, 0.034], k: 0 },
  { a: [0.014, 0.122, -0.22], b: [0.003, 0.158, -0.22], r: [0.017, 0.01], k: 0 },
  { a: [0, 0.055, -0.22], b: [0.058, 0.066, -0.17], r: [0.036, 0.03], k: 0 },
  { a: [0.098, 0.092, -0.14], b: [0.096, 0.05, -0.1], r: [0.022, 0.016], k: 0 },
];
/** The eye in its socket: its two ends, its thickness. */
export const GAZE: [Vec3, Vec3, number] = [[0.036, 0.18, -0.168], [0.088, 0.2, -0.146], 0.012];
/** The teeth: across, their root and tip, half as wide; their colour, pale, unlit so that they show in the shade too. */
export const TEETH: readonly (readonly [x: number, root: number, tip: number, half: number])[] = [
  [0.0115, 0.096, 0.056, 0.0105],
  [0.034, 0.096, 0.048, 0.0105],
  [0.0545, 0.096, 0.058, 0.009],
  [0.0115, 0.014, 0.051, 0.0105],
  [0.0335, 0.018, 0.056, 0.01],
  [0.053, 0.026, 0.055, 0.0085],
];
export const IVORY = [0.56, 0.53, 0.45];
