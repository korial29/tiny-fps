// The xenomorph's abdomen as numbers (abs.ts builds it): heights are the man's rest trunk's, metres
// from the floor (the lofts', TRUNK_X), widths metres over the skin off the middle.

/**
 * The belly's muscles as one sheet grown out of the skin and posed with it (2026-12-13, the user:
 * « créer un ventre cohérent avec des muscles », remove the ribs on the flanks). Before, the rectus
 * hung rigid on the chest joint over a belly that follows the spine: with the chest leant ahead its
 * lower rows sank in the skin, their tops left out as wedges, and two floating ribs rolled on
 * each flank.
 *
 * The rectus abdominis' three rows each side of the linea alba, top to bottom: [top, bottom]. 2 mm
 * apart (2026-12-12, the user: the abs packed close).
 */
export const ROWS = [
  [1.305, 1.222],
  [1.22, 1.13],
  [1.128, 1.035],
];
/** The rectus' outer edge by height: [height, width], narrowing to the pelvis. */
export const EDGE_X = [
  [1.31, 0.056],
  [1.22, 0.06],
  [1.13, 0.054],
  [1.035, 0.044],
];
/**
 * A block: how far its middle stands out of the skin, and how flat its top is across and down (the
 * power of the way to its edge, then of the fall): a full pillow, its seams narrow.
 */
export const BLOCK = { rise: 0.015, across: [2.6, 0.8], down: [3, 0.7] };
/** How far the seams' floors stand out of the skin: never under it, so no block is cut by it. */
export const SEAM = 0.0055;
/**
 * The external obliques on each flank, off the rectus' edge: broad, shallow bands running down and
 * in from the cage toward the pelvis. How far they stand out, the share of it their grooves keep,
 * a band's height, how steep they climb outward, the height one's lower edge meets the rectus at,
 * and over what width they rise out of the groove along the rectus; then the height they thin out
 * by toward the pelvis, and over how many metres: no ledge over the hip.
 */
export const OBLIQUE = {
  rise: 0.013,
  keep: 0.4,
  band: 0.08,
  climb: 1.1,
  at: 1.0,
  ease: 0.018,
  foot: [1.0, 0.09],
};
/**
 * Where the sheet melts into the skin, sunk `sink` under it at its rim: over how many metres under
 * the costal margin; from what height up, over how many; from what angle round, over how many radians.
 */
export const MELT = { sink: 0.003, margin: 0.025, foot: [0.995, 0.04], side: [1.32, 0.55] };
/**
 * The dip between the waist and the hip's ledge (TRUNK_X's girdle), bare since the floating ribs
 * went, filled so the flank runs smoothly into the hip: its height, half spread and depth, then the
 * angle round it ends at and over how many radians. Neither the waist's width nor the hips' changes.
 */
export const DIP = [1.077, 0.024, 0.009, 2.2, 0.5];
/** Its highest row, over the first block's top, behind the breastbone's foot. */
export const ABS_TOP = 1.345;
/** Rows down a block and over and under the blocks, columns across the rectus and the obliques, by level of detail. */
export const ABS_GRID = [
  [0, 0, 0, 0],
  [8, 3, 6, 12],
  [10, 4, 8, 14],
  [12, 5, 10, 20],
];
