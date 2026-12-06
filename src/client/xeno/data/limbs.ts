// The xenomorph's limbs as numbers (limbs.ts builds them): metres in each joint's frame unless said.
import type { Vec3 } from '../../mesh';

/** Where the metatarsal (the foot) ends, from the ankle, in the foot joint's frame: longer than the rig's foot. */
export const FOOT_TIP: Vec3 = [0, -0.035, -0.25];

/** The three front toes: how far out to the side each goes (in widths of TOE_W) and its length. */
// Long and fine (the user, 2026-11-17: slimmer, more real feet).
export const TOES = [
  [-1, 0.125],
  [0, 0.15],
  [1, 0.125],
];
export const TOE_W = 0.027;

/** The shoulder's disc: its sides round at each level of detail (none far). */
export const CUFF_SIDES = [8, 20, 24, 36];
/**
 * The shoulder's disc: its middle across (outward), the shoulder's half width and half depth in
 * its plane, the disc's half thickness (negative: from the inner face), how far its rim stands out
 * of the shoulder's section, and how round its faces' domes are (the user, 2026-11-16: the circle
 * filled, thicker and wider).
 */
export const CUFF_MID = -0.024;
export const CUFF_WIDE = 0.054;
export const CUFF_DEEP = 0.058;
export const CUFF_THICK = -0.027;
export const CUFF_RIM = 1.41;
export const CUFF_DOME = 0.55;
