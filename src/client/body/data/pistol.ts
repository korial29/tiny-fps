// The pistol's reload in first person as numbers (the user, 2026-12-12, after the reference video):
// reload-view.ts moves the gun, swap-hand.ts the left hand. Shares of the reload (gun/data/reload.ts
// has the battery's: PISTOL_STEPS), ticks over GUN_RELOAD, metres in the view (x right, y up, z ahead).
import { GUN_RELOAD } from '../../../shared/constants/guns';
import type { Vec3 } from '../../mesh';

/**
 * Its keys from the aim: the tick of the reload (a share of it once read); metres to the right, up and ahead; degrees its
 * nose turns to the right and up, and its top leans to the right. One key every 0.06 to 0.1 s of the
 * reference, the raise out of aim put before them.
 */
export const PISTOL_KEYS = [
  [0, 0, 0, 0, 0, 0, 0],
  // Thrown up out of aim and rolled on its right side: the left flank to the eye, the grip down to the left.
  [4.5, -0.012, 0.03, -0.006, -10, 11, 22],
  [9, -0.015, 0.1, 0, -28, 26, 52],
  // The old battery falls out; lighter, it goes on up and to the right, and hangs there a beat.
  [14.4, 0.01, 0.14, 0.01, -33, 34, 66],
  [20.7, 0.048, 0.168, 0.012, -31, 42, 67],
  [26.1, 0.052, 0.17, 0.01, -30, 43, 66],
  [32.4, 0.036, 0.165, 0.012, -31, 39, 65],
  // Down and to the left to meet the new one.
  [39.6, -0.012, 0.162, 0.014, -33, 35, 64],
  [46.8, -0.06, 0.155, 0.03, -33, 32, 63],
  // Held out and high enough that the palm is in sight under it, eased down as it draws back.
  [51.8, -0.09, 0.168, 0.048, -32, 33, 62],
  [57, -0.1, 0.162, 0.056, -32, 32, 62],
  [62, -0.104, 0.148, 0.056, -32, 30, 62],
  // Slapped: knocked up along the grip, past where it was, and it settles.
  [64, -0.103, 0.151, 0.056, -31, 33, 61],
  [66.4, -0.092, 0.188, 0.058, -28, 48, 55],
  [69.5, -0.108, 0.148, 0.036, -29, 39, 56],
  // Its nose swung round to the front at once, its top coming up to the eye (the user, 2026-12-13).
  [73, -0.118, 0.104, 0.004, -22, 33, 43],
  [77, -0.082, 0.055, -0.006, -8, 20, 17],
  // Snapped down into aim, a little past it, and settled.
  [81, -0.018, 0.01, -0.002, 1, 4, -2],
  [83.8, 0.002, -0.009, 0.004, 1.4, -2.6, -2.8],
  [86, 0.001, 0.001, 0, -0.3, 0.6, 0.6],
  [GUN_RELOAD, 0, 0, 0, 0, 0, 0],
].map(([tick, ...at]) => [tick / GUN_RELOAD, ...at]);
/** The float of the gun in the hand through it, so that its beats are not frozen: metres, and radians of roll. */
export const PISTOL_SWAY = { gun: [0.003, 0.003, 0.002] as Vec3, roll: 0.03 };

/**
 * The left hand. It sets off for the pouch over `off`, has the battery (feeding()) and slaps it home
 * (palming()); its palm follows through and drops straight down out of the view along `path`, taken
 * up over `open` (the user, 2026-12-13: no hand left in the air), and is at rest again over `gone`.
 */
export const PISTOL_HAND = {
  off: [7.2 / GUN_RELOAD, 18 / GUN_RELOAD],
  open: [64 / GUN_RELOAD, 69 / GUN_RELOAD],
  gone: [68.5 / GUN_RELOAD, 81 / GUN_RELOAD],
  /** Let go: the tick; where the palm is, from its slap down past the view's foot within 0.15 s. */
  path: [
    [64, 0.06, -0.1, 0.39],
    [66, 0.035, -0.14, 0.385],
    [69, -0.03, -0.31, 0.34],
    [72, -0.09, -0.5, 0.27],
    [76, -0.16, -0.6, 0.2],
    [84, -0.2, -0.62, 0.18],
  ].map(([tick, ...at]) => [tick / GUN_RELOAD, ...at]),
  /** Dropping, its fingers trail up and ahead and its palm faces the gun. */
  fingers: [0.2, 0.7, 0.7] as Vec3,
  faces: [0.8, 0.2, 0.3] as Vec3,
  /** Round the battery its elbow goes this way, and it lies across the palm at this slant (radians: at the pouch, at the grip), so that the wrist stays near a man's bend. */
  elbow: [-1, -0.25, 0] as Vec3,
  slant: [0.4, 0.85],
  /** Flat under the battery, its elbow hangs this way: the palm up without the forearm wrung. */
  strikes: [0, -1, -0.5] as Vec3,
  /** How far its fingers come square to the battery: all the way, so that they pass under the guard's bow. */
  square: 1,
  /** How closed the hand is, drawn back. */
  loose: 0.3,
};
