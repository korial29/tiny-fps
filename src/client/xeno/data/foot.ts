// The xenomorph's foot at the ground as numbers (foot.ts builds it): metres.
//
// The twelfth pass (the user, 2026-12-08, after a close reference of the feet: "the ankle" meant
// this, the joint at the very bottom, where the long metatarsal meets the toes on the ground; a thin
// rod ending in spidery claws before): the metatarsal thickening down into a broad knotted joint
// just over the ground, a knob each side, a heel resting behind it, and long thick toes lying flat,
// knuckled, their claws hooking into the ground. Standing, the ball (FOOT_TIP, the toes' origin)
// is 1.4 cm over the floor, the toe joint level and the metatarsal rising up and back from it.

/**
 * The metatarsal's radii down its points (times META_R, metatarsal()): from inside the ankle's arch
 * to 0.9 of the way to the ball, swelling into the joint at its foot (0.021, 0.022, 0.018, 0.016,
 * 0.02 to the ball before).
 */
// Its top narrower on the tenth pass (the user, 2026-12-08: "the ankles are raw blocks"; 0.022,
// 0.031 before), then from inside the ankle's arch on the eleventh (its ball, 0.017, gone).
export const META_DOWN = [0.021, 0.022, 0.019, 0.019, 0.021];
/**
 * The joint's two condyles, side by side as the end of a bird's metatarsal, on the foot joint: each
 * from and to [across, ahead (the instep) of the bone's bowed middle, up the bone] from FOOT_TIP,
 * and its radii. Broader than
 * the bone over it, their bottom just over the floor standing.
 */
export const CONDYLES = [
  [0.012, -0.004, 0.11],
  [0.021, 0, 0.06],
  [0.026, 0.008, 0.026],
];
export const CONDYLE_R = [0.034, 0.045, 0.046];
/** Its knobs, a malleolus each side over the condyles (the user's word), as CONDYLES, and their radii. */
export const KNOBS = [
  [0.066, -0.004, 0.062],
  [0.07, -0.004, 0.044],
];
export const KNOB_R = [0.02, 0.019];
/** A cord each side wrapping the joint, from the bone's side down its flare and round its knob to its front, as CONDYLES. */
export const WRAP = [
  [0.036, 0, 0.12],
  [0.07, 0.008, 0.074],
  [0.08, 0.024, 0.042],
  [0.05, 0.046, 0.016],
];
export const WRAP_R = [0.005, 0.0065, 0.006, 0.0045];

/**
 * The toes, in the toe joint's frame (level standing, -z ahead, the floor 0.014 under its origin):
 * each digit's points from its root in the joint to its end, as fractions of its length (TOES) ahead
 * of TOE_ROOT, then out per unit of its side (TOE_SPLAY) and up, and its radii: rising from inside
 * the joint down onto the floor, then three phalanges, thick, a few millimetres over it. The
 * knuckles stand over the points TOE_KNUCKLES; far keeps the points TOE_FAR.
 */
export const TOE_ROOT = 0.02;
export const TOE_AT = [-0.12, 0.05, 0.38, 0.7, 1];
export const TOE_SPLAY = [0.01, 0.018, 0.026, 0.036, 0.044];
export const TOE_UP = [0.03, 0.016, 0.012, 0.007, 0.002];
export const TOE_R = [0.026, 0.023, 0.019, 0.015, 0.011];
export const TOE_KNUCKLES = [2, 3];
export const TOE_FAR = [0, 2, 4];
/** The knuckles over its two inner joints: how much higher than the digit, and their radii. */
export const KNUCKLE_UP = 0.006;
export const KNUCKLE_R = [0.02, 0.016];
/** How low its claw's point hooks, under the toe's end: into the floor. */
export const CLAW_DOWN = 0.014;
/** The heel resting on the floor behind the joint, a short digit with its own claw: points and radii. */
export const HEEL_TOE = [
  [0, 0.012, 0.022],
  [0, 0.004, 0.052],
  [0, -0.001, 0.074],
];
export const HEEL_TOE_R = [0.026, 0.02, 0.013];
