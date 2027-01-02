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

// --- rims.ts: the large craters (the user, 2027-01-02: craters that look like the moon's) ---

/** A crater of this radius and more wears a band of detail. */
export const RIM_FROM = 12;
/** Metres of crest a column of the band, about: a gully is two or three of them wide. */
export const RIM_STEP = 1.7;
/** The wall goes down from the crest to this share of the radius in from it; the floor is inside. */
export const WALL = 0.42;
/** Rows of the band: [metres out from the crest, share of the radius, metres proud of the relief, lean of the normal outward]. */
export const RIM_ROWS = [
  [0, -WALL, 0.035, 0],
  [0, -0.28, 0.07, -0.05],
  [0, -0.16, 0.1, -0.12],
  [-0.9, -0.05, 0.12, -0.25],
  [-0.9, 0, 0.13, -0.3],
  [0, 0, 0.1, 0],
  [1.3, 0, 0.1, 0.22],
  [3.6, 0, 0.035, 0],
];
/** The most a point of the band is raised over its row's height where the lattice bulges through, metres. */
export const MAX_LIFT = 0.3;
/** Tones added to the ground's: the wall, its streaks (either way), the floor, the crest, the blanket thrown out. */
export const RIM_TONE = { wall: -0.24, streak: 0.24, floor: -0.06, crest: 0.44, blanket: 0.16 };
/** How far the blanket goes out from the crest, as a share of the radius. */
export const BLANKET = 0.7;

// --- rift.ts ---

/** The walls' courses: depth and tone. The top is the ground's edge. */
export const COURSES = [
  [0, 1],
  [-4, 0.7],
  [-30, 0.12],
];
