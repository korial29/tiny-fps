// The Jarl's den as drawn, in numbers (docs/JARL.md, "The den"; its places are shared/den/data.ts):
// the palisade, the barricades, the gate, the great fire, the totems, the skulls, hides and banners.
// Metres over the sand unless said; colours linear RGB.
import type { Vec3 } from '../mesh';

/** The palisade's trunks: metres between two, their radius and their height (ranges), the point on each, its two rails' heights, one trunk in `skull` with a skull on it. */
export const LOGS = {
  step: 0.44,
  r: [0.2, 0.28],
  high: [0.9, 1.08],
  tip: 0.55,
  rails: [0.32, 0.72],
  skull: 6,
} as const;

/** Bone: weathered on what looks up, brown where it is hollow. */
export const BONE = [0.66, 0.58, 0.42];
export const SOCKET = [0.035, 0.025, 0.02];
export const HORN = [0.2, 0.15, 0.11];
/** The totems' and the shields' paints: the Krigare's blood red, soot black. */
export const BLOOD = [0.42, 0.045, 0.035];
export const PITCH = [0.05, 0.042, 0.04];
/** The hides, plain (a texture's weave read as cloth): tan, russet, dun. */
export const PELTS = [
  [0.34, 0.19, 0.09],
  [0.26, 0.11, 0.055],
  [0.4, 0.29, 0.17],
];
/** A mask's eyes and the fire's embers, lit from within. */
export const EYES = [1, 0.22, 0.06];
export const EMBER = [1, 0.36, 0.08];
/** The banners' cloth: a dark red, on which the horned helm's bone and iron read. */
export const CLOTH = [0.3, 0.03, 0.035];

/** The burning barricade on the sea's side: its trunks' rows (over the sand, radius), its stakes a step apart, its shields. */
export const BARRICADE = {
  z: [20, 52],
  rows: [
    [0.25, 0.33],
    [0.78, 0.3],
    [1.22, 0.24],
  ],
  stake: 1.15,
  shield: 2.6,
} as const;

/** The fires on the barricades: x, z, over the sand, the smoke's height, its radii at the foot and at the top, the flames' scale (landfall/smoke.ts). */
export const FIRES: readonly number[][] = [
  [38.9, 27.5, 1.2, 5, 0.35, 1.2, 0.95],
  [38.9, 39, 1.2, 6, 0.4, 1.4, 1.1],
  [38.9, 47.5, 1.2, 5, 0.35, 1.2, 0.9],
  [58.6, 58.1, 1.7, 8, 0.45, 1.8, 1.15],
  [63.8, 58.2, 1.6, 7, 0.4, 1.6, 1],
];

/** The great fire: its stones round the ring, its trunks leaning together (`lean` off the middle at the foot, `high` at their crossing), its flames as FIRES' last four but for their place off its middle. */
export const GREAT = {
  stones: 13,
  trunks: 15,
  lean: 1.9,
  high: 3.6,
  flames: [
    [0, 0, 1, 24, 0.9, 3.6, 2.7],
    [-1.2, 0.7, 0.4, 1.4, 0.5, 0.8, 1.9],
    [1.25, 0.8, 0.4, 1.4, 0.5, 0.8, 1.7],
  ],
} as const;

/** The gate: its posts' radius and height, its beams' heights and how far they run past the posts, the great skull's scale. */
export const PORTAL = { r: 0.42, high: 7.6, beams: [6.7, 7.4], past: 1.1, skull: 2.5 } as const;

/** The banners: the masts' x along the north fence, their z, the cloth's top over y 0, its size. */
export const BANNERS = {
  x: [56.8, 76.2],
  z: 14.3,
  top: 10.2,
  width: 2.3,
  height: 4.4,
  reach: 0.25,
} as const;
/** The gate's banners, either side of its skull, facing him. */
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

/** The hides stretched on the fence: the wall (0 north, 1 east), where along it, the height of its middle, its width and height. */
export const HIDES: readonly (readonly [number, number, number, number, number])[] = [
  [0, 50.6, 2.3, 2.2, 2.6],
  [0, 60, 2.5, 2.6, 3],
  [0, 73.6, 2.3, 2.1, 2.4],
  [1, 27.2, 2.4, 2.4, 2.7],
  [1, 40.5, 2.3, 2.1, 2.6],
  [1, 45.6, 2.5, 2.5, 2.8],
];

/** The duel's ring in the sand: its radius, how many stones, their size. */
export const RING = { r: 7.6, n: 34, size: 0.34 } as const;

/** Heaps of skulls: the middle x, z of each and how many: at the boulders' and the totems' feet, under the hides. */
export const HEAPS: readonly (readonly [number, number, number])[] = [
  [51.2, 39.3, 7],
  [71.6, 38.6, 6],
  [53.2, 26.4, 5],
  [69.8, 25.7, 5],
  [63.4, 15.6, 6],
  [70, 15.6, 6],
];
/** The great skulls hung on the boulders: at, the yaw it looks (a player's), its scale. */
export const TROPHIES: readonly (readonly [Vec3, number, number])[] = [
  [[51.25, 2.5, 37.3], -1.5, 1.35],
  [[71.2, 2.4, 36.3], 1.55, 1.35],
];

/** Bones about the floor: how many, and how far off the middle they lie (from, over): the ring's inside swept, and `clear` metres round where he stands (a skull lay between his feet in his cinematic). */
export const LITTER = { n: 60, from: 9, over: 13, clear: 1.2 } as const;
