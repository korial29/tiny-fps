// Tranquility's ground in numbers (docs/MOON.md): the far ranges, the pebbles, the small craters
// and the rift's walls. The arena's frame and the sky's are in constants.ts. Metres unless said.

// --- ranges.ts ---

/**
 * The ranges on the horizon, all round, past the crater wall: radius from the middle of the play
 * area, height of its highest peak, rows of points from foot to crest, its grey in the sun and in
 * the shade (the nearer darker and sharper, the farther paler and flatter, as the eye expects with
 * no air), seed. Low and dark (the user, 2026-11-12: more discreet): about half their first height
 * and grey.
 * Inside the stars' dome and, from the far side of the bound, the far plane.
 */
export const RANGES = [
  [640, 75, 4, 0.17, 0.02, 3],
  [690, 95, 3, 0.16, 0.03, 5],
  [740, 115, 3, 0.15, 0.04, 8],
];

/** Columns a range is drawn in: three quarters of a degree each, no segment shows on its skyline. */
export const RANGE_COLS = 480;

// --- pebbles.ts ---

/** The pebbles' three sizes, metres across: the largest is under a step's height, a body walks through any of them. */
export const PEBBLES = [0.08, 0.2, 0.45];

// --- terrain.ts ---

/** Profile of a small crater, radius 1 across: [radius, height, light] from the bowl's middle to where it meets the floor. */
export const BOWL = [
  [0, 0.02, 0.6],
  [0.55, 0.04, 0.72],
  [0.88, 0.2, 1.05],
  [1, 0.24, 1.12],
  [1.4, 0.015, 1],
];

// --- rift.ts ---

/** The walls' courses: depth and tone. The top is the ground's edge. */
export const COURSES = [
  [0, 1],
  [-4, 0.7],
  [-30, 0.12],
];
