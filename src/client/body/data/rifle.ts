// The rifle's reload in first person as numbers (the user, 2026-12-12, after the reference video,
// its lever left out): as the pistol's (data/pistol.ts). Shares of the reload (RIFLE_STEPS).
import type { Vec3 } from '../../mesh';

/**
 * Its keys from the aim, as PISTOL_KEYS: the share; metres right, up, ahead; degrees its nose turns
 * right and up, its top leans right; how far the right elbow is tucked (RIFLE_TUCK). Its nose stays
 * about 20 degrees up and 30 to the right, the stock outside the forearm: nearly upright (55 up), it
 * lay along the forearm, 3 cm into it (reported by the user, 2026-12-13; rifle.stock.test.ts).
 */
export const RIFLE_KEYS = [
  [0, 0, 0, 0, 0, 0, 0, 0],
  // Swung up out of aim onto its right side: cradled, the well toward the left.
  [0.05, 0.016, 0.045, 0.005, 2, 9, 8, 0.5],
  [0.1, 0.05, 0.16, 0.02, 14, 20, 40, 1],
  [0.145, 0.064, 0.24, 0.051, 30, 20, 61, 1],
  // Tugged to the left as the hand pulls the old cell, and it springs back.
  [0.19, 0.047, 0.232, 0.051, 28, 18, 59, 1],
  [0.225, 0.057, 0.236, 0.051, 29, 20, 62, 1],
  [0.27, 0.079, 0.244, 0.053, 31, 21, 67, 1],
  // Empty, it drifts.
  [0.35, 0.085, 0.252, 0.057, 31, 22, 66, 1],
  [0.44, 0.075, 0.248, 0.057, 30, 20, 64, 1],
  // Met by the new one, eased down as the palm draws back.
  [0.53, 0.059, 0.246, 0.056, 29, 21, 63, 1],
  [0.58, 0.066, 0.25, 0.056, 30, 22, 64, 1],
  [0.655, 0.051, 0.236, 0.056, 28, 19, 61, 1],
  // Slapped: knocked away to the right, and it settles as it swings round, its top to the eye.
  [0.6875, 0.053, 0.238, 0.056, 28, 20, 62, 1],
  [0.712, 0.089, 0.244, 0.059, 34, 22, 69, 1],
  [0.75, 0.06, 0.165, 0.03, 24, 20, 48, 1],
  [0.8, 0.042, 0.095, 0.015, 13, 13, 22, 0.8],
  [0.85, 0.022, 0.037, 0.008, 4, 6, 1, 0.4],
  // Down into aim, a little past it, and settled.
  [0.91, 0.001, -0.007, 0.004, -0.6, -1.8, -3.5, 0.05],
  [0.955, 0.001, 0.002, 0, 0.2, 0.6, 0.7, 0],
  [1, 0, 0, 0, 0, 0, 0, 0],
];
/** Under the rifle (2026-12-13): where the right elbow goes from the arm's line through it (the view's right, up, ahead), by the keys' last channel. */
export const RIFLE_TUCK: Vec3 = [0.2, -0.85, 0];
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
