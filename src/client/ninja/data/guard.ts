// The ninja's left hand in his own view as numbers (guard.ts poses it): camera space (right,
// up, forward from the eye, m).
import type { Vec3 } from '../../mesh';

/** The guard in camera space (right, up, forward from the eye, m); guard.ts GUARD, its fingers' way made unit. */
export const GUARDED = {
  /** The left wrist away from the right one (through a throw, as it draws back from it). */
  wrist: [0.1, -0.205, 0.26] as Vec3,
  /**
   * Where the left palm rests on the right wrist: metres from the right wrist toward the eye
   * (across its back), along its fingers (toward the fist) and to its right, and where the palm is
   * from the left wrist, along its fingers and toward its back.
   */
  rest: { out: 0.03, along: -0.035, right: 0.045 },
  palm: [0.055, -0.012],
  /** The fingers' way from the wrist: up and to the right, a little forward (made unit). */
  fing: [0.85, 0.42, 0.25] as Vec3,
  /** Where the elbow bends: down and a little left, under the view. */
  pole: [-0.1, -1, -0.1] as Vec3,
  /** How bent the fingers are (hands()' curl), and how far they fan (its left spread). */
  curl: 0,
  spread: 2.3,
  /** How the guard drops and draws back toward the chest through a throw (m, camera space). */
  back: [-0.14, -0.02, 0] as Vec3,
  /** How it comes up into the guard as it is taken: bowed down and in at its middle. */
  bow: [-0.03, -0.05, -0.02] as Vec3,
};

/**
 * With a bomb in the right hand, whose wrist is turned up: loose on the left, balancing the throws
 * (bomb/trunk.ts ownBalance()).
 */
export const LOOSE = {
  wrist: [-0.2, -0.27, 0.32] as Vec3,
  fing: [0.42, 0.5, 0.76] as Vec3,
};

/** How far the left fingers flex now and then: their curl from GUARD's up to this, and their fan about it. */
export const FLEX = { curl: 0.1, spread: 0.15 };

/** The left float's own pace against the right's, and its own start: they never line up. */
export const PACE = 0.83;
export const START = 11.3;

/** How much less the left float sways than the right's (FLOAT). */
export const FLOAT_LEFT = 0.8;
/** How far the loose fingers follow the bomb hand's balance. */
export const LOOSE_FOLLOW = 2.2;
/** Under this share taken, or past this share drawn back, the guard is not posed (or not on the wrist). */
export const [UNTAKEN, OFF_WRIST] = [0.002, 0.998];
/**
 * The fingers flexing now and then, at rates of their own: the curl's mean, then [share, rate
 * (Hz), phase] of its two waves; the fan's two waves, the first of share 1.
 */
export const FLEXING = {
  curl: [0.5, [0.35, 0.11, 0.5], [0.15, 0.27, 1.9]],
  fan: [
    [1, 0.07, 2.2],
    [0.4, 0.19, 0],
  ],
} as const;
