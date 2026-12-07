// The woman's body and the posed skin as numbers (pose.ts retargets, relaxes and colours it):
// metres on the man's rest mesh, scales against the man's.
import type { Vec3 } from '../../mesh';

/**
 * Per joint how the woman's parts scale about it from the man's (across, along y, in depth), the
 * skin's two swing joints last: a narrower waist and ribs on hips a little wider, a slimmer neck,
 * a head 4 % smaller, slimmer and shorter arms, smaller hands, slimmer shins, smaller feet.
 */
export const SCALE: number[][] = (() => {
  const [arm, fore, hand] = [
    [0.86, 0.275 / 0.29, 0.86],
    [0.85, 0.25 / 0.26, 0.85],
    [0.9, 0.92, 0.9],
  ];
  const [thigh, shin, foot] = [
    [1, 1, 1],
    [0.93, 1, 0.93],
    [0.9, 1, 0.92],
  ];
  const chest = [0.89, 0.95, 0.9];
  return [
    [1.04, 1, 1],
    [0.87, 0.115 / 0.12, 0.88],
    chest,
    [0.86, 0.955, 0.86],
    [0.96, 0.96, 0.96],
    ...[chest, arm, fore, hand],
    ...[chest, arm, fore, hand],
    ...[thigh, shin, foot, foot],
    ...[thigh, shin, foot, foot],
    arm,
    arm,
  ];
})();

/** How far out the woman's bust stands at its fullest, on the man's rest mesh, metres. */
export const BUST = 0.028;
/** Where it is fullest, metres up (the user, 2026-11-11: a little higher; it was 1.345). */
export const BUST_Y = 1.37;
/**
 * How sharply her bust faces forward and her buttocks back (of the normal's depth); the bust's middle across and
 * its half width, its half height under and over BUST_Y.
 */
export const FACING = 1.6;
export const BUST_X = 0.066;
export const BUST_W = 0.05;
export const BUST_UNDER = 0.042;
export const BUST_OVER = 0.065;
/** Her buttocks: how far out, their middle across and half width, their height and half height. */
export const SEAT = 0.012;
export const SEAT_X = 0.085;
export const SEAT_W = 0.07;
export const SEAT_Y = 0.94;
export const SEAT_H = 0.075;
/**
 * Her hips out at the sides and her waist in under the ribs: how sharply they face sideways, the
 * hips' width, height and half height, the waist's.
 */
export const HIPS_FACE = 1.4;
export const HIPS = 0.009;
export const HIPS_Y = 0.93;
export const HIPS_H = 0.075;
export const WAIST = 0.006;
export const WAIST_Y = 1.175;
export const WAIST_H = 0.05;
/** A vertex weighed this much to an arm is the arm's: her volumes leave it. */
export const ARMED = 0.5;
/** The inside of an open mouth. */
export const MOUTH = [0.09, 0.03, 0.03];
/** How the open mouth's inside of the lips is lighter than MOUTH. */
export const INSIDE_LIPS = 1.5;
/** How much each of the jaw's, the grit's and the bite's channels opens the mouth. */
export const OPEN_JAW = 4;
export const OPEN_GRIT = 3;
export const OPEN_BITE = 0.5;
/** The flush's tint of the cheeks, per channel. */
export const FLUSH: Vec3 = [0.14, -0.12, -0.12];
/** The relaxing's passes (Taubin): each shrinks, then the next inflates back. */
export const RELAX_PASSES = 14;
export const SHRINK = 0.5;
export const INFLATE = -0.53;
