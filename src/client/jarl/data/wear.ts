// What the Jarl wears, as numbers (plates.ts, pack.ts): metres on his body as he is sculpted, his right side's unless
// said; turns in radians from ahead, towards his right.
import type { Vec3 } from '../../mesh';
import type { Flesh } from './body';

/** What his breastplate and his back's are fitted over, on his trunk: fuller and flatter than his muscles. */
export const HULL: Flesh[] = [
  { at: [0, 1.9, 0.04], size: [0.345, 0.285, 0.245], k: 0 },
  { a: [0.1, 1.94, -0.14], b: [0.28, 1.98, -0.1], r: [0.118, 0.108], k: 0.05 },
  { a: [0.1, 2.0, 0.17], b: [0.27, 1.98, 0.14], r: [0.125, 0.115], k: 0.05 },
];

/** Where the plates hide his skin: heights, how far round from ahead, how far from behind. */
export const HIDDEN: [number, number, number, number][] = [
  [1.79, 2.02, 0.95, 0.95],
  [1.5, 1.68, 1.1, 1.1],
];

/** A plate round his trunk: its turns from and to, its bottom and its top, how far off, cells round and up. */
export type Around = [
  turns: [number, number],
  y: [number, number],
  off: number,
  cells: [number, number],
];
/** The breastplate's two plates a side, the keel between, the one at his throat, the one on his back. */
export const BREAST: Around = [[0.05, 1.27], [1.735, 1.94], 0.032, [9, 5]];
export const YOKE: Around = [[0.06, 1.08], [1.905, 2.1], 0.05, [8, 5]];
export const KEEL: Around = [[-0.14, 0.14], [1.745, 2.075], 0.062, [3, 7]];
export const THROAT: Around = [[-0.85, 0.85], [2.055, 2.165], 0.03, [9, 2]];
export const BACK: Around = [[Math.PI - 1.2, Math.PI + 1.2], [1.735, 2.1], 0.036, [13, 6]];
/** The lames under them, top to bottom, ahead and behind: heights, how far off; the joints they hang between and the second's share. */
export const LAMES: [number, number, number, [number, number], number][] = [
  [1.62, 1.765, 0.031, [1, 2], 0.5],
  [1.525, 1.67, 0.024, [0, 1], 0.9],
  [1.43, 1.575, 0.017, [0, 1], 0.35],
];
export const LAME = { turn: 1.42, drop: 0.035, cells: [12, 2] as [number, number] };
/** The plates over the muscles from his neck to his shoulders: across, from ahead to behind, how far off. */
export const TRAP = { x: [0.125, 0.37], z: [-0.08, 0.2], off: 0.042 };

/** The lames of each shoulder, down the arm: from and to, how far off, half their turn, how far the foot flares. */
export const SHOULDER: [number, number, number, number, number][] = [
  [-0.285, -0.14, 0.03, 1.5, 0.016],
  [-0.19, -0.03, 0.058, 1.62, 0.024],
  [-0.085, 0.17, 0.088, 1.68, 0.036],
];
/** How much they go with the arm. */
export const RIDE = 0.6;
/** The elbow's cop: down the arm, its middle's turn, half its own. */
export const ELBOW = { y: [-0.385, -0.525], at: 2.1, turn: 1.15, off: 0.022 };
/** The bracers: down the arm, the sleeve then the plate over it. */
export const BRACER = { sleeve: [-0.56, -0.87], plate: [-0.545, -0.845], off: 0.04 };

/** The thighs' plates, the knees' cops, the greaves, the feet's (from heel to toe, before the bend and past it). */
export const CUISSE = { y: [0.8, 1.13], turns: [-0.45, 2.45], off: 0.022 };
export const KNEE = { y: [0.59, 0.755], turn: 1.1, off: 0.034 };
export const GREAVE = { y: [0.13, 0.565], turn: 2.1, off: 0.02 };
export const SABATON: [number, number, number][] = [
  [0.03, -0.125, 0.018],
  [-0.115, -0.285, 0.011],
];

/** The belt: its heights, how far off; the plates hung from it: how many a side, from and to round him, half their width, how long. */
export const BELT = { y: [1.355, 1.465], off: 0.03 };
export const TASSET = { n: 5, from: 0.2, to: 2.95, wide: [0.088, 0.075], long: 0.3, top: 1.385 };
/** The cloth behind the two in the middle: half its width at the top and the hem, its ends' heights. */
export const APRON = { w: [0.075, 0.085], y: [1.38, 0.86] };

/**
 * The power unit on his back: its middle, half its size, how much of its corners is cut; its two cells' places
 * across, heights and thickness; the cables from their heads over his shoulders to the yoke, by their knots.
 */
export const PACK = { at: [0, 1.845, 0.335] as Vec3, size: [0.13, 0.135, 0.07], cut: 0.03 };
export const CELLS = { x: 0.172, z: 0.33, y: [1.69, 1.985], r: 0.044 };
export const CABLE: Vec3[] = [
  [0.172, 1.97, 0.33],
  [0.2, 2.36, 0.33],
  [0.235, 2.36, 0.02],
  [0.2, 2.2, -0.16],
];
