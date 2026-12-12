// The pistol's reload in first person as numbers (the user, 2026-12-12, after the reference video):
// reload-view.ts moves the gun, swap-hand.ts the left hand. Shares of the reload (gun/data/reload.ts
// has the battery's: PISTOL_STEPS), metres in the view (x right, y up, z ahead).
import type { Vec3 } from '../../mesh';

/**
 * Its keys from the aim: the share of the reload; metres to the right, up and ahead; degrees its
 * nose turns to the right and up, and its top leans to the right. One key every 0.06 to 0.1 s of the
 * reference, the raise out of aim put before them.
 */
export const PISTOL_KEYS = [
  [0, 0, 0, 0, 0, 0, 0],
  // Thrown up out of aim and rolled on its right side: the left flank to the eye, the grip down to the left.
  [0.05, -0.012, 0.03, -0.006, -10, 11, 22],
  [0.1, -0.015, 0.1, 0, -28, 26, 52],
  // The old battery falls out; lighter, it goes on up and to the right, and hangs there a beat.
  [0.16, 0.01, 0.14, 0.01, -33, 34, 66],
  [0.23, 0.048, 0.168, 0.012, -31, 42, 67],
  [0.29, 0.052, 0.17, 0.01, -30, 43, 66],
  [0.36, 0.036, 0.165, 0.012, -31, 39, 65],
  // Down and to the left to meet the new one.
  [0.44, -0.012, 0.162, 0.014, -33, 35, 64],
  [0.52, -0.06, 0.145, 0.014, -33, 32, 63],
  [0.575, -0.1, 0.112, 0.012, -32, 33, 62],
  // Home: knocked up along the grip by the push, and it settles.
  [0.605, -0.104, 0.116, 0.014, -31, 37, 61],
  [0.632, -0.096, 0.144, 0.022, -28, 46, 56],
  [0.675, -0.118, 0.122, 0.012, -29, 40, 58],
  [0.725, -0.135, 0.106, 0.004, -28, 39, 55],
  // Its nose swung round to the front, its top coming up to the eye.
  [0.78, -0.148, 0.1, -0.004, -24, 38, 54],
  [0.83, -0.146, 0.092, -0.01, -17, 34, 38],
  [0.88, -0.122, 0.07, -0.01, -8, 26, 18],
  // Snapped down into aim, a little past it, and settled.
  [0.93, -0.045, 0.016, -0.004, 1, 6, -3],
  [0.958, 0.002, -0.01, 0.004, 1.5, -3, -3],
  [0.98, 0.001, 0.001, 0, -0.3, 0.6, 0.6],
  [1, 0, 0, 0, 0, 0, 0],
];
/** The float of the gun in the hand through it, so that its beats are not frozen: metres, and radians of roll. */
export const PISTOL_SWAY = { gun: [0.003, 0.003, 0.002] as Vec3, roll: 0.03 };

/**
 * The left hand. It sets off for the pouch over `off`, stays on the battery (feeding()) and
 * under it under the gun as it is knocked up; it lets go and opens
 * over `open` along `path`, and goes out of the view over `gone`.
 */
export const PISTOL_HAND = {
  off: [0.08, 0.2],
  open: [0.65, 0.75],
  gone: [0.87, 0.97],
  /** Let go: the share; where the palm is. Drawn back to the lower left, then up in sight as it opens, then down. */
  path: [
    [0.65, -0.12, -0.17, 0.36],
    [0.73, -0.16, -0.175, 0.37],
    [0.8, -0.135, -0.14, 0.38],
    [0.86, -0.145, -0.15, 0.38],
    [0.97, -0.24, -0.36, 0.32],
  ],
  /** Open, its fingers go this way and its palm faces that way: up and ahead, toward the gun. */
  fingers: [0.15, 0.95, 0.25] as Vec3,
  faces: [0.6, 0, 0.8] as Vec3,
  /** Round the battery its elbow goes this way, and it lies across the palm at this slant (radians: at the pouch, at the grip), so that the wrist stays near a man's bend. */
  elbow: [-1, -0.25, 0] as Vec3,
  slant: [0.4, 0.85],
  /** How closed the hand is, drawn back. */
  loose: 0.3,
};
