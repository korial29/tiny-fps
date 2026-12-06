// The shuriken as numbers (arms.ts builds it): sizes in metres, lying flat, its face up.

/** The ring at its middle: radius and thickness. */
export const SHURIKEN_RING = [0.016, 0.006];
/**
 * Each of its four points: a flattened cone out from the ring, its length, its solid()'s radii,
 * how far out from the middle it starts, how far it is swept off the radius (rad, 12°), and how
 * flat it is.
 */
export const POINT = {
  long: 0.05,
  radii: [0.017, 0.013, 0.006, 0],
  out: -0.014,
  sweep: 0.21,
  flat: 0.16,
};
