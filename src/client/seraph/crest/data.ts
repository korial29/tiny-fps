// Who holds a camp, in numbers (crest.ts, the user, 2026-12-23: one banner and one statue a camp).
// Red's frame, metres, y up; blue's is its mirror across z = 100. The camp is the same on every
// generated Seraphfall (shared/gen/seraph/), so these hold there too.
import { LEVEL, WING } from '../../../shared/seraph/frame';
import { WALLS } from '../../../shared/seraph/ruins';

/** The banners' cloth, red's and blue's (Tranquility's, moonbase/data.ts CLOTHS). */
export const CREST_CLOTHS = [
  [0.8, 0.08, 0.06],
  [0.05, 0.12, 0.5],
];
/** The share of its colours a banner glows at here. */
export const CREST_LAMP = 0.6;

/**
 * The banner, hung flat on the inner face of the back wall, between the lancet and the arch: the
 * widest it can be with both brackets in standing stone (the broken top is 21.1 m high there, 20.1
 * from x 51.3 on). `x` its middle, `top` its cloth's top edge, `off` the wall's face: past the
 * loosest block (0.11 m) and short of a body against the wall (its radius, 0.4 m); `grip` how deep
 * its brackets go into the wall, past the deepest block.
 */
export const HUNG = {
  x: 50.4,
  top: LEVEL.perch + 4.55,
  z: WALLS.back.z[0],
  off: 0.2,
  width: 1.95,
  tall: 1.9,
  grip: 0.6,
};

/**
 * The statue's shrine: a fragment of the sanctuary hung from Heaven behind the arch in the camp's
 * back wall. Its middle: the arch's across x; past the map's edge (WING.edge, a wall 60 m high) by its
 * half depth and more: nobody gets to it. All of it is over the wing's drooping feathers (11 m high there).
 */
export const SHRINE = { x: 41.7, z: WING.edge + 4.8, top: LEVEL.perch + 5.4 };
/**
 * The statue: its half width, how far its stand is sunk in the shrine's top, how far before the
 * shrine's middle it stands (the chains rise behind it, clear of it), and the share of its colours
 * its emblem glows at: the sun is overhead and its front was near black without.
 */
export const STATUE = { scale: 5, sunk: 0.05, ahead: 1.5, glow: 0.45 };
/**
 * The shrine's masonry from its top down: half its width and depth, and how far under its top;
 * two rows at a height are a ledge. Then `cut`, its corners' chamfer.
 */
export const SHELL = [
  [5.49, 3.19, 0],
  [5.6, 3.3, 0.1],
  [5.6, 3.3, 0.42],
  [5.26, 2.95, 0.72],
  [5.04, 2.71, 0.8],
  [5.04, 2.71, 4],
  [5.32, 3.01, 4.15],
  [5.32, 3.01, 4.45],
  [4.7, 2.48, 4.5],
  [4.54, 2.3, 5.2],
  [3.7, 1.83, 5.25],
  [3.47, 1.65, 6.1],
  [2.35, 1.18, 6.2],
  [2.13, 1.06, 6.9],
  [1.01, 0.59, 7],
  [0.67, 0.41, 7.7],
  [0.0, 0.0, 7.75],
];
export const CUT = 0.3;
/** The row of SHELL whose faces carry the lancets (from it to the next), and the lancets: their middles, half width, sill and springing under the top, depth, and the steps up each haunch. */
export const PANEL = 4;
export const LANCETS = {
  at: [-3.3, -1.1, 1.1, 3.3],
  w: 0.68,
  sill: 3.6,
  spring: 1.95,
  deep: 0.45,
  steps: 4,
};
/** How dark a lancet's back is. */
export const SHADOW = 0.22;

/** The iron band round it the chains hold: how far under the top, how high, how proud; its two eyes, out from its sides and behind its middle. */
export const BAND = { under: 0.92, high: 0.42, proud: 0.09, eye: 0.42, back: 1.9 };

/** The pinnacles at its corners: x and z from its middle, half width, how high the square part and the spire; a spire 0 is broken off. */
export const PINNACLES = [
  [-4.9, 2.6, 0.42, 1.5, 2.6],
  [4.9, 2.6, 0.42, 1.5, 2.6],
  [-4.9, -2.6, 0.42, 0.75, 0],
  [4.9, -2.6, 0.42, 1.2, 0],
];

/**
 * The chains: two from the band's eyes to a shackle `up` over the top and `back` of the middle, behind the statue, then
 * one toward the Gate, up to `rise`. Links of `size` (long, wide, thick), `thin` the count over which the last fade.
 */
export const HANG = {
  up: 34,
  back: 3.2,
  rise: 92,
  size: [7.6, 2.4, 0.4],
  great: [7.6, 4.2, 0.6],
  thin: 5,
};

/** Stones torn off under it, hanging in the ragged masonry: x, under the top, z, half sizes, turn. */
export const TORN = [
  [-3.5, 5.3, -1.3, 0.55, 0.38, 0.4, 0.4],
  [2.9, 6.2, -0.9, 0.5, 0.36, 0.42, -0.5],
  [-1.4, 7, 0.4, 0.45, 0.33, 0.36, 0.9],
  [3.7, 5.3, 1, 0.5, 0.36, 0.4, 0.2],
  [0.9, 7.2, -0.3, 0.4, 0.34, 0.33, -0.3],
];
