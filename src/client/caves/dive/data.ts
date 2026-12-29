// The look of the drowned tunnel (shared/caves/drowned.data.ts; the user, 2026-12-29: "a passage under the water in a
// tunnel, with crystals, a very beautiful passage"), drawn only: its great crystals, the light that falls through its
// water, what drifts and rises in it. Cyan where he dives, violet and amber where it opens, ice where he comes up. No
// xenomorph is in it, so its crystals may stand anywhere off his way.
import type { Vec3 } from '../../mesh';
import type { Cluster } from '../crystals/data';
import type { Hue } from '../data';
import type { Shaft } from '../day/data';

/** Their light in the rock's own, less than in the air's: whole, the chamber was lit from wall to wall and had no depth. */
const DIM = 0.55;
const foot = (hue: Hue, mix: Hue, at: Vec3, h: number, power = 1.5, broken = 0): Cluster => ({
  on: 'foot',
  ...{ at, hue, mix, h, broken, power, bake: DIM },
});
const rock = (hue: Hue, mix: Hue, at: Vec3, to: Vec3, h: number, power = 1.5): Cluster => ({
  on: 'rock',
  ...{ at, to, hue, mix, h, power, bake: DIM },
});

export const DEEP: readonly Cluster[] = [
  // Over the pool, on the wall behind it: what its water shines with.
  rock('teal', 'ice', [-5.5, 11, -56], [-0.4, 11.4, -57.2], 3, 2.6),
  // The pool: one each side of the tunnel's mouth, at its foot, so that the deep end is the brightest thing before him.
  foot('teal', 'ice', [-3.2, 1, -59.4], 3.4, 1.7),
  foot('ice', 'teal', [-2, 1, -53.4], 2.6),
  // Down the tunnel, past each bend.
  foot('blue', 'teal', [5.6, -0.5, -59], 1.8, 1.1),
  foot('teal', 'ice', [14.6, -2.5, -56.2], 2, 1.2),
  // The chamber: violet to the east before him, embers in its far corner, pink by his side, ice to the north.
  foot('violet', 'pink', [33.4, -5, -43], 5, 2.8),
  foot('amber', 'red', [28.6, -5, -52], 4.6, 1.9, 1),
  foot('pink', 'violet', [17.4, -5, -46], 3.6, 2.2),
  foot('teal', 'ice', [23, -5, -52.4], 3.4, 1.2),
  foot('ice', 'blue', [23.4, -5, -38.2], 4.2, 1.5, 1),
  // In its middle, under him as he swims over: the sight of the place.
  rock('violet', 'pink', [26.4, -2, -47.4], [26.4, -7, -47.4], 2.8, 2.4),
  rock('teal', 'ice', [21.4, -2, -47.6], [21.4, -7, -47.6], 1.7, 1.4),
  rock('amber', 'red', [24.2, -2, -42.4], [24.2, -7, -42.4], 1.9, 1.1),
  rock('pink', 'violet', [29.6, -2, -44], [29.6, -7, -44], 1.6, 0),
  rock('ice', 'teal', [22.6, -2, -44.8], [22.6, -7, -44.8], 1.1, 0),
  // On its walls, and down from its roof, what the beams fall from.
  rock('amber', 'pink', [25, -1.6, -45.5], [33.6, 0, -47.6], 2.6, 0),
  rock('teal', 'ice', [25, -1.6, -45.5], [24.6, 0.4, -53], 2.4, 0),
  rock('ice', 'blue', [26, -1, -46.4], [26.4, 6, -46.8], 2.4, 1.2),
  rock('violet', 'blue', [21, -1, -43.4], [20.6, 6, -43], 1.9, 0),
  // On: amber past the turn, then cool.
  foot('amber', 'pink', [29.8, -2, -33.4], 1.9, 1.1),
  foot('violet', 'blue', [22.4, -1.25, -33.4], 1.8, 1.1),
  foot('pink', 'violet', [14.4, 0, -30.2], 1.9, 1.1),
  foot('ice', 'blue', [8.4, 1.25, -36.4], 1.9, 1.1),
  // The well, up whose sides they show the way.
  foot('ice', 'blue', [-2.8, 3, -48.8], 3.6, 1.7),
  foot('blue', 'ice', [-2.4, 3, -44.2], 2.8, 1.2),
];

/** What is left of the rock's own light (data.ts DARK) under the water. */
export const SUNK = 0.2;

/** The light through the water, as beams (day/rays.ts): up out of the pool he dives in, under the chamber's roof, and down the well from the cavern. */
export const WATER_BEAMS: readonly Omit<Shaft, 'lean' | 'gain'>[] = [
  {
    ...{ mouth: [-3.6, 8.6, -56.2], r: 2.3, foot: 1, top: 8.6, power: 0.16, dust: 12 },
    ...{ color: [0.2, 0.8, 0.85], back: { range: 9, color: [0.14, 0.5, 0.52] } },
  },
  {
    ...{ mouth: [27, 2.4, -46.2], r: 2.6, foot: -5, top: 2.4, power: 0.22, dust: 14 },
    ...{ color: [0.35, 0.75, 1], back: { range: 17, color: [0.3, 1.25, 1.75] } },
  },
  {
    ...{ mouth: [0.6, 12, -46.4], r: 2.4, foot: 3, top: 12, power: 0.2, dust: 14 },
    ...{ color: [0.5, 0.85, 1], back: { range: 9, color: [0.25, 0.42, 0.5] } },
  },
];

/** The sheets of still water (rock/water.ts draws them as the stream's): their boxes of the plan; the depth they are drawn as, clear to the bottom from over them. */
export const SHEETS = {
  boxes: [
    [-10.5, -61.5, 0.5, -50.5],
    [-4.5, -51, 4.5, -42],
  ],
  depth: 0.16,
} as const;

/** What drifts in the water: how many motes to a metre of his way, and how far off its middle, across and up. */
export const MOTES = { each: 1.1, off: 1.7, up: 1.6 } as const;

/** Where bubbles rise from the bed, in strings: the vents, and how high the water is over each. */
export const VENTS: readonly { at: Vec3; high: number }[] = [
  { at: [-6.6, 1, -57.8], high: 7.6 },
  { at: [-3.4, 1, -54.2], high: 7.6 },
  { at: [6.4, -0.8, -56], high: 2.4 },
  { at: [13.2, -2.3, -53.6], high: 2.4 },
  { at: [21.4, -5, -48.4], high: 6 },
  { at: [29.6, -5, -47.6], high: 6 },
  { at: [23.6, -5, -41], high: 6 },
  { at: [24.6, -1.6, -33], high: 2.2 },
  { at: [12.4, 0.5, -33], high: 2.6 },
  { at: [-1.6, 3, -46], high: 5.6 },
  { at: [1.4, 3, -48.4], high: 5.6 },
];
/**
 * A vent's string: how many bubbles, their radius from the least to the most, metres a second, how far they wander, metres
 * from the eye they are drawn at, and their glow.
 */
export const BUBBLE = {
  n: 9,
  r: [0.012, 0.05],
  rise: 0.75,
  sway: 0.13,
  far: 16,
  color: [0.34, 0.62, 0.72] as Vec3,
} as const;

/** The soft plants: weed, its foot and its tip; anemones, by the glow they stand by, else this. */
export const WEED = {
  foot: [0.01, 0.1, 0.08] as Vec3,
  tip: [0.12, 0.62, 0.4] as Vec3,
  high: [0.6, 1.9],
} as const;
export const ANEMONE: Vec3 = [0.22, 0.5, 0.62];
/** Their colonies, in the hues of their stretch: over how much of the noise they grow on a floor and on a wall, how many of its points have one, one in how many a small crystal. */
export const COLONY = { over: 0.16, wall: 0.42, thick: 0.26, stones: 4 } as const;

/**
 * The nets of light on the rock under the water (caustics.ts; the user, 2026-12-29: "a very beautiful passage"): how strong they
 * are everywhere, what the surface adds within `reach` metres under it, what a beam adds and how far past its edge
 * (`spread`, of its radius), and the `most` of it all; metres a pixel at which they start to go and are gone; cells a metre, how thin the lines
 * are, how much the noise they are the creases of is stretched and how far it is bent; their own colour, and how much of it gives way to that of the crystals near by.
 */
export const NETS = {
  ...{ deep: 1.6, top: 0.7, reach: 2.6, beam: 1.6, spread: 2.3, most: 2.7 },
  fade: [0.05, 0.15],
  ...{ scale: 0.95, thin: 15, gain: 2.4, warp: 1.1 },
  tint: [0.5, 0.95, 1],
  hue: 0.85,
} as const;

/** The weed in the swell (sway.ts): its layer until the vertex shader moves it, how fast (radians a second), and how far its tip goes, of its length. */
export const SWAY = { layer: -2.2, pace: 0.9, far: 0.17 } as const;

/**
 * The surface from under it (surface.ts): what the sheets carry in v (over 1.5: still water, seen from both sides); metres
 * over which it ends at the rock; the light that comes through it in the pool and in the well (the cavern's crystals),
 * two hues each; what it mirrors of the dark past where he sees out.
 */
export const UNDER = {
  still: 2,
  edge: 0.7,
  hues: [
    [
      [0.1, 0.62, 0.66],
      [0.14, 0.47, 0.78],
    ],
    [
      [0.26, 0.66, 0.95],
      [0.34, 0.46, 0.98],
    ],
  ],
  mirror: [0.02, 0.09, 0.11],
  /** Its ripples: how many a metre (radians), which way each runs (radians) and how steep it is. */
  ripples: [
    [2.3, 0.4, 0.13],
    [3.7, 1.9, 0.13],
    [5.9, -0.7, 0.12],
    [8.8, 2.8, 0.1],
    [13.7, 1.2, 0.08],
  ],
} as const;
