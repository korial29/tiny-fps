// The silk lacing of the ninja's shoulder pads as numbers (lacing.ts lays it).

/** The shade code of the lacing in the pads' mesh: drawn in the team's colour, matte (pads()). */
export const LACE = 3;
/** And a shade of it darker, every other step of a cord: the braid. */
export const LACE_DARK = 3.5;
/** The punched holes the cords go through: near black (pads()). */
export const HOLE = 4;
/** How bright the lacing is of the team's colour, and its braid's darker steps: silk, not paint. */
export const LACE_SHADE = [0.66, 0.48];
/** The inside of a punched hole the lacing goes through. */
export const PUNCHED = [0.02, 0.02, 0.024];

/**
 * The cords, at rest in the right pad's frame (m): where they run across it (z, the lames' middle
 * at 0.01: a pair near the front edge, one fore of the middle, one near the back edge), their width
 * and ridge's height, how far over the steel they lie, their step along, where their holes are (in
 * from a lame's end, and on past it onto the lame under it), how deep a cord's end sinks into its
 * hole, its holes' radius, and how steeply a cord falls from the edge (as dy / dx).
 */
export const LACES = {
  z: [-0.042, -0.035, -0.016, -0.009, 0.035, 0.042],
  width: 0.0028,
  ridge: 0.0009,
  lift: 0.0002,
  step: 0.003,
  over: 0.009,
  under: 0.008,
  sink: 0.001,
  hole: 0.0021,
  drape: 2,
};
/** The steps either side of a lame's edge, where a cord falls over it (m). */
export const EDGE_STEP = 0.0005;
