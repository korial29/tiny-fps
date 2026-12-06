// The blows of one with nothing in his hands as numbers (fists.ts plays them): ticks, metres and radians.

/**
 * A punch from the guard (the user, 2026-11-11), a karate reverse punch: the rear hand (the left)
 * driven straight out at the chest's height, the lead one drawn back to the hip, the chest turned
 * behind the blow (radians, the left shoulder forward).
 */
export const JAB = { out: [1.42, 0, 0.1, 0], back: [0.1, 0.12, 0.25, 1.9], twist: 0.4 };

/**
 * The other blows (BLOW, the user 2026-11-13), as JAB's arms: the HOOK's left arm swung round at
 * the shoulder's height, the elbow bent square and out, the chest turned behind it; the LUNGE's right
 * arm driven straight out, further than a jab, the chest turned the other way.
 */
export const HOOK = { out: [1.2, 1.1, 0.1, 1.5], twist: 0.45 };
export const LUNGE = { out: [1.52, -0.05, 0.05, 0], twist: 0.55 };

/** Any strike of the xenomorph's tail, as a blow: none of BLOW's, told apart for its arm and its sound. */
export const TAIL_BLOW = 6;

/** The striking arm of each blow (BLOW): -1 the left, 1 the right; the xenomorph's claws, and its tail (TAIL_BLOW), which takes no arm (0). */
export const SIDE = [-1, 1, -1, 1, -1, 1, 0];
