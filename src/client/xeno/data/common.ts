// The xenomorph's shared numbers as data (common.ts and the pieces read them).

/**
 * Its chitin: a near black with a cold sheen, one colour from the skull to the tail: a lighter head
 * drew a collar's line round the neck.
 */
export const CHITIN_X = [0.06, 0.065, 0.078];

/** Sides round a piece at each level of detail (far, near, the own body, close), by how fine it is. */
export const SIDES = [
  [3, 4, 5, 6],
  [3, 5, 7, 9],
  [4, 6, 9, 12],
];

/**
 * The xenomorph's ribbed tubes under its dome (2026-12-08, the user: head reshaped after a
 * reference sculpt; a dark blue-grey metallic): TUBE's grooves (mesh.ts) within its band, painted TUBE_TINT
 * instead of its grey.
 */
export const TUBE_BLUE = -1.193;
export const TUBE_TINT = [0.16, 0.19, 0.26];
/** The silvery light added on their crests (2026-12-08: bright edges). */
export const TUBE_CREST = [0.24, 0.26, 0.3];
