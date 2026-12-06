// What the ninja wears on his sash as numbers (sash.ts builds the blades and hangs the cloth):
// metres, in the pelvis' frame unless said.

/**
 * The throwing blades tucked in the sash on the right hip (the user, 2026-11-17): a leaf of
 * polished steel point down, a wrapped grip and a ring over the sash's top. Their places round the
 * waist from the front (radians), the waist's half width and its depth on him and on her, how far
 * out of the waist they stand (on the sash), and their blade's and grip's lengths.
 */
export const KUNAI = {
  a: [0.62, 0.84, 1.06],
  wide: 0.172,
  deep: [0.134, 0.126],
  blade: 0.075,
  grip: 0.04,
  off: 0.031,
};

/** The height at rest of the sash's middle, where the blades are tucked in. */
export const SASH_Y = 1.058;

/**
 * The body the cloth is kept out of, in the pelvis' frame (x across, y up, -z the front), measured
 * on the skin at rest: the waist's half width, depth in front and behind, on him and on her, where
 * the cloth is hung (`y` from the pelvis, under the sash's bottom); the hips' the same, `drop` under
 * it, the body's ending `end` under it (the legs' capsules from there); the radii of a thigh and of
 * a shin at their two ends.
 */
export const HIPS = {
  y: 0.052,
  waist: [
    [0.182, 0.126, 0.096],
    [0.186, 0.119, 0.091],
  ],
  hips: [
    [0.197, 0.128, 0.156],
    [0.21, 0.128, 0.16],
  ],
  drop: 0.11,
  end: 0.24,
  thigh: [0.125, 0.082],
  shin: [0.07, 0.052],
};
/**
 * The tabard: its width, its length, the width of its black edge, the size of a diamond of its
 * quilting across and down and how far it puffs out; how far off the body it hangs, and how far
 * down its top is bent round the waist (under the sash); its pieces down
 * (close and near, far).
 */
export const TABARD = {
  w: 0.112,
  len: 0.41,
  edge: 0.009,
  quilt: [0.0313, 0.046],
  puff: 0.0045,
  off: 0.008,
  wrap: 0.09,
  rows: [8, 3],
};
/**
 * The skirt: its panels' two ends round the waist from the front (degrees: one over each hip, one
 * round the back, split at the sides), its length, how far it flares in front and behind (not at
 * the sides: the hands hang there, their palms 23 cm from the middle), how far off the body it is
 * hung and is kept (more: a piece is straight, the body under it round), and how much less at the
 * very sides, where the thigh's capsule is wider than the thigh (the user, 2026-11-24: narrower,
 * clear of the hands); its columns a panel and its pieces down
 * (close, near, far).
 */
export const SKIRT = {
  panels: [
    [-92, -50],
    [50, 92],
    [96, 264],
  ],
  len: 0.3,
  flare: 0.05,
  off: 0.006,
  clear: 0.016,
  side: 0.028,
  cols: [
    [6, 9],
    [4, 6],
    [2, 3],
  ],
  rows: [5, 4, 2],
};
/** The cloth's black, a shade over the suit's so it shows on it, and the tabard's edge and lining. */
export const CLOTH = [0.085, 0.085, 0.098];
export const EDGE = [0.06, 0.06, 0.07];
/** The speed (m/s) at which the cloth trails in full. */
export const FAST = 7;

/**
 * A blade's leaf: its lathed profile ([radius, length]) and sides round, its steel; its grip's
 * wrap and the ring's steel, each capsule's sides round.
 */
export const LEAF: [number, number][] = [
  [0, 0],
  [1, 0.3],
  [0, 1],
];
export const LEAF_SIDES = 4;
export const LEAF_STEEL = [0.66, 0.68, 0.72];
export const WRAP = [0.04, 0.04, 0.045];
export const RING_STEEL = [0.6, 0.62, 0.66];
export const [GRIP_SIDES, RING_SIDES] = [8, 10];
/**
 * How far a blade leans back down the body (of its way out), how far above the sash's middle it is
 * tucked; its leaf's width and thickness; its grip's radius; the ring past the grip, its size across
 * and through.
 */
export const TUCK_LEAN = 0.12;
export const TUCK_UP = 0.03;
export const TUCK_LEAF = [0.013, 0.0028];
export const TUCK_GRIP = 0.0045;
export const TUCK_RING = [0.008, 0.009, 0.003];
/** The tabard's shade on its quilting: flat, a diamond's middle, its seams; where its puff starts and is full (down from its top). */
export const QUILT = { flat: 0.85, mid: 0.92, seam: 0.5, lean: 0.8, puff: [0.015, 0.05] };
/** Its diamonds either side of the middle. */
export const DIAMONDS = 3;
/** Its edge's and lining's height off the cloth. */
export const [EDGE_UP, LINING] = [0.002, -0.003];
