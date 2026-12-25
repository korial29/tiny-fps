// What the ninja wears on his belt as numbers (sash.ts builds the blades and hangs the cloth):
// metres, in the pelvis' frame unless said.

/**
 * The throwing blades tucked in the belt on the right hip (the user, 2026-11-17): a leaf of
 * polished steel point down, a wrapped grip and a ring over the belt's top. Their places round the
 * waist from the front (radians), the waist's half width and its depth on him and on her, how far
 * out of the waist they stand (on the belt), and their blade's and grip's lengths.
 */
export const KUNAI = {
  a: [0.62, 0.84, 1.06],
  wide: 0.172,
  deep: [0.134, 0.126],
  blade: 0.075,
  grip: 0.04,
  off: 0.027,
};

/** The height at rest of the belt's middle, where the blades are tucked in. */
export const SASH_Y = 1.041;

/**
 * The body the cloth is kept out of, in the pelvis' frame (x across, y up, -z the front), measured
 * on the skin at rest: the waist's half width, depth in front and behind, on him and on her, where
 * the cloth is hung (`y` from the pelvis, under the belt's bottom); the hips' the same, `drop` under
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
/** The same further off than close up: the leaf's, the grip's and the ring's sides, and the ring's rows a cap. */
export const FAR_SIDES = [4, 4, 5, 1];
/**
 * How far a blade leans back down the body (of its way out), how far above the belt's middle it is
 * tucked; its leaf's width and thickness; its grip's radius; the ring past the grip, its size across
 * and through.
 */
export const TUCK_LEAN = 0.12;
export const TUCK_UP = 0.026;
export const TUCK_LEAF = [0.013, 0.0028];
export const TUCK_GRIP = 0.0045;
export const TUCK_RING = [0.008, 0.009, 0.003];
