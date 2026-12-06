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
