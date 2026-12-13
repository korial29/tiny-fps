// The rifle's reload in first person as numbers (the user, 2026-12-12, after the reference video,
// its lever left out): as the pistol's (data/pistol.ts). Shares of the reload (RIFLE_STEPS).
import type { Vec3 } from '../../mesh';

/** Its keys from the aim, as PISTOL_KEYS: the share; metres right, up, ahead; degrees its nose turns right and up, its top leans right. */
export const RIFLE_KEYS = [
  [0, 0, 0, 0, 0, 0, 0],
  // Swung up out of aim onto its right side: cradled nearly upright, the well toward the left.
  [0.05, 0.012, 0.045, 0.015, 4, 14, 14],
  [0.1, 0.035, 0.15, 0.05, 10, 38, 46],
  [0.145, 0.065, 0.218, 0.08, 13, 53, 72],
  // Tugged to the left as the hand pulls the old cell, and it springs back.
  [0.19, 0.048, 0.21, 0.08, 11, 51, 70],
  [0.225, 0.058, 0.214, 0.08, 12, 53, 73],
  [0.27, 0.08, 0.228, 0.084, 14, 56, 78],
  // Empty, it drifts.
  [0.35, 0.086, 0.236, 0.088, 14, 57, 77],
  [0.44, 0.076, 0.232, 0.088, 13, 55, 75],
  // Met by the new one, eased down as the palm draws back.
  [0.53, 0.06, 0.224, 0.085, 12, 54, 74],
  [0.58, 0.067, 0.228, 0.085, 13, 55, 75],
  [0.655, 0.052, 0.214, 0.085, 11, 52, 72],
  // Slapped: knocked away to the right, and it settles as it swings round, its top to the eye.
  [0.6875, 0.054, 0.216, 0.085, 11, 53, 73],
  [0.712, 0.09, 0.222, 0.088, 17, 57, 80],
  [0.75, 0.066, 0.16, 0.06, 11, 42, 52],
  [0.8, 0.045, 0.09, 0.03, 5, 26, 20],
  [0.85, 0.022, 0.035, 0.01, 1, 10, -2],
  // Down into aim, a little past it, and settled.
  [0.91, 0.001, -0.007, 0.004, -0.6, -1.8, -3.5],
  [0.955, 0.001, 0.002, 0, 0.2, 0.6, 0.7],
  [1, 0, 0, 0, 0, 0, 0],
];
/** Its float, as PISTOL_SWAY. */
export const RIFLE_SWAY = { gun: [0.003, 0.003, 0.002] as Vec3, roll: 0.02 };

/** The left hand, as PISTOL_HAND: off the handguard over `off`, and straight back onto it from the slap, over `gone` (the user, 2026-12-13: no open hand left in the air). */
export const RIFLE_HAND = {
  off: [0.02, 0.12],
  gone: [0.715, 0.84],
  elbow: [-1, -0.5, 0] as Vec3,
  slant: [0.4, 0.6],
  strikes: [-1, 0, 0] as Vec3,
  square: 1,
};
/** How far out of the straight way the hand goes as it turns from a fist round the cell to a flat palm (metres right, up, ahead): clear of the rifle. */
export const TURN_ROUND: Vec3 = [-0.04, -0.01, 0];
