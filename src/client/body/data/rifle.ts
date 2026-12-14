// The rifle's reload in first person as numbers (the user, 2026-12-12, after the reference video,
// its lever left out): as the pistol's (data/pistol.ts). Shares of the reload (RIFLE_STEPS).
import type { Vec3 } from '../../mesh';

/**
 * Its keys from the aim, as PISTOL_KEYS: the share; metres right, up, ahead; degrees its nose turns
 * right and up, its top leans right; how far the right elbow is tucked (RIFLE_TUCK). Its nose stays
 * about 25 degrees up and 35 to the right, the stock outside the forearm: nearly upright (55 up), it
 * lay along the forearm, 3 cm into it (reported by the user, 2026-12-13; rifle.stock.test.ts). It covers
 * no more of the lower right of the view than it did upright (the user, 2026-12-14).
 */
export const RIFLE_KEYS = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  // Swung up out of aim onto its right side: cradled, the well toward the left.
  [0.05, 0.015, 0.051, 0.007, 7, 9, 10, 0.5],
  [0.1, 0.049, 0.174, 0.018, 23, 20, 32, 1],
  [0.145, 0.088, 0.258, 0.027, 35, 23, 48, 1],
  // Tugged to the left as the hand pulls the old cell, and it springs back.
  [0.19, 0.071, 0.25, 0.027, 33, 21, 46, 1],
  [0.225, 0.081, 0.254, 0.027, 34, 23, 49, 1],
  [0.27, 0.103, 0.268, 0.031, 36, 26, 54, 1],
  // Empty, it drifts.
  [0.35, 0.109, 0.276, 0.035, 36, 27, 53, 1],
  [0.44, 0.099, 0.272, 0.035, 35, 25, 51, 1],
  // Met by the new one, eased down as the palm draws back.
  [0.53, 0.083, 0.264, 0.032, 34, 24, 50, 1],
  [0.58, 0.09, 0.268, 0.032, 35, 25, 51, 1],
  [0.655, 0.075, 0.254, 0.032, 33, 22, 48, 1],
  // Slapped: knocked away to the right, and it settles as it swings round, its top to the eye.
  [0.6875, 0.077, 0.256, 0.032, 33, 23, 49, 1],
  [0.712, 0.113, 0.262, 0.035, 39, 27, 56, 1],
  [0.75, 0.083, 0.19, 0.02, 27, 19, 34, 1],
  [0.8, 0.054, 0.106, 0.009, 14, 14, 10, 0.8],
  [0.85, 0.024, 0.039, 0.005, 3, 7, -4, 0.4],
  // Down into aim, a little past it, and settled.
  [0.91, 0.001, -0.007, 0.004, -0.6, -1.8, -3.5, 0.05],
  [0.955, 0.001, 0.002, 0, 0.2, 0.6, 0.7, 0],
  [1, 0, 0, 0, 0, 0, 0, 0],
];
/** Under the rifle (2026-12-13): where the right elbow goes from the arm's line through it (the view's right, up, ahead), by the keys' last channel. */
export const RIFLE_TUCK: Vec3 = [0.26, -1.34, -0.65];
/** Its float, as PISTOL_SWAY. */
export const RIFLE_SWAY = { gun: [0.003, 0.003, 0.002] as Vec3, roll: 0.02 };

/** The left hand, as PISTOL_HAND: off the handguard over `off`, and straight back onto it from the slap, over `gone` (the user, 2026-12-13: no open hand left in the air). */
export const RIFLE_HAND = {
  off: [0.02, 0.12],
  gone: [0.715, 0.84],
  elbow: [-1, -0.5, 0] as Vec3,
  slant: [0.15, 0.15],
  strikes: [-1, 0, 0] as Vec3,
  square: 1,
};
/** How far out of the straight way the hand goes as it turns from a fist round the cell to a flat palm (metres right, up, ahead): clear of the rifle. */
export const TURN_ROUND: Vec3 = [-0.04, -0.01, 0];
