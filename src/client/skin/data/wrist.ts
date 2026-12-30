// The man's wrist, the rings his sleeve ends in under a hand of fingers, near and close: metres at
// rest, [height, centre across, centre ahead, half depth (x, the back of the hand's way), half width
// (z, the thumb's way), bone] (skin/lofts.ts's rings, their colour left out).

/**
 * Full and flattened, wider than deep as a wrist's bones are, on one line from the forearm to the
 * heel of the palm (the user, 2026-12-30: "corrige les poignets du marine et ninja qui font une
 * 'boule'"). It was round, swelling to 3.5 cm of half width under the forearm then pinched to 2.65
 * where the palm, 3.8 wide, starts (WRIST_ROUND). The last ring is the palm's first (glove.ts).
 */
export const WRIST_MAN = [
  [0.95, 0.222, 0, 0.0278, 0.034, 2.6],
  [0.925, 0.222, 0, 0.025, 0.0335, 3],
];
/**
 * The point that closes the sleeve, deep in the palm: from just past the cuff (0.91) its lid turned
 * the cuff's shading 37 degrees toward the fingers, a dark line round the wrist.
 */
export const WRIST_END = [0.85, 0.222, 0, 0, 0, 3];
/** The round wrist the Hunter keeps, its closing point last. */
export const WRIST_ROUND = [
  [0.95, 0.222, 0, 0.035, 0.036, 2.6],
  [0.925, 0.222, 0, 0.0265, 0.0265, 3],
  [0.91, 0.222, 0, 0, 0, 3],
];
/** The arm's rings over and at that round wrist, by height: their half sizes, where the man's are flattened. */
export const ARM_ROUND_ROWS: Record<number, [number, number]> = {
  0.975: [0.033, 0.035],
  0.935: [0.03, 0.031],
};
