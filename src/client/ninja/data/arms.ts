// The shuriken as numbers (arms.ts builds it): sizes in metres, lying flat, its face up.

/** The ring at its middle: radius and thickness. */
export const SHURIKEN_RING = [0.016, 0.006];
/**
 * Each of its four points: a flattened cone out from the ring, its length, its solid()'s radii,
 * how far out from the middle it starts, how far it is swept off the radius (rad, 12°), and how
 * flat it is.
 */
export const POINT_LONG = 0.05;
export const POINT_RADII = [0.017, 0.013, 0.006, 0];
export const POINT_OUT = -0.014;
export const POINT_SWEEP = 0.21;
export const POINT_FLAT = 0.16;
