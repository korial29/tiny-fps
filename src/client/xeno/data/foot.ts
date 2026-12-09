// The xenomorph's foot at the ground as numbers (foot.ts builds it): metres.
//
// The twelfth pass (the user, 2026-12-08, after a close reference of the feet: "the ankle" meant
// this, the joint at the very bottom, where the long metatarsal meets the toes on the ground; a thin
// rod ending in spidery claws before): the metatarsal thickening down into a broad knotted joint
// just over the ground, a knob each side, a heel resting behind it, and long thick toes lying flat,
// knuckled, their claws hooking into the ground. Standing, the ball (FOOT_TIP, the toes' origin)
// is 1.4 cm over the floor, the toe joint level and the metatarsal rising up and back from it.
//
// The thirteenth pass (the user, 2026-12-08, against the sculpt reference: the joint read as a
// squared block, the toes as planks, the cords floated and the claws were too long): no condyles,
// knobs nor wrapping cords; the bone itself rounds off into one knuckle over the ball, the toes
// round, tapering and splayed out of it, their claws half as long, hooked down into the floor.

/**
 * The metatarsal's radii down its points (times META_R, metatarsal()): from inside the ankle's arch
 * to 0.8 of the way to the ball, then KNUCKLE's.
 */
// Its top narrower on the tenth pass (the user, 2026-12-08: "the ankles are raw blocks"; 0.022,
// 0.031 before), then from inside the ankle's arch on the eleventh (its ball, 0.017, gone).
// Slim on the fourteenth pass (the user, 2026-12-08: "a rather big cylinder down there", the
// reference's bone lean and worked from the ankle down; 0.021, 0.022, 0.019 and 0.019 before):
// thickest under the ankle's arch, tapering to the knuckle, which flares out of it.
export const META_DOWN = [0.014, 0.0135, 0.0118, 0.0115];
/**
 * Its bony crests: [angle round from its instep (+y on the foot joint) toward its outside (+x),
 * how far each winds round it down its length, radians, and its thickness], each along the bone
 * at RIDGE_AT's fractions of its length, its centre on the bone's skin.
 */
export const META_RIDGES = [
  [2.3, -0.5, 0.0065],
  [-2.3, 0.5, 0.0065],
  [1.45, 0.35, 0.005],
  [-1.45, -0.35, 0.005],
];
export const RIDGE_AT = [0.22, 0.45, 0.68, 0.86];
/**
 * How far the upright segment (the ankle's arch and the metatarsal, standing) bows back toward the
 * heel at its middle, metres, and the length down the foot joint's -z over which it bows: none at
 * the ankle, none from the ball's knuckle on (shankBow() in xeno/shank.ts).
 */
// A "C" opening toward the toes on the sixteenth pass (the user, 2026-12-08, from the model's side
// view: the front edge one long concave arc, the back one convex). It replaces the plantar arch,
// META_BOW, which bowed the bone toward its instep instead (0.022, 0.042 before the fourteenth).
export const SHANK_BOW = 0.04;
// 0.2 on 2026-12-09 with the shorter metatarsal (FOOT_TIP; 0.34 before).
export const SHANK_LEN = 0.2;
/**
 * How far the standing toe joint is tipped against the foot's (radians): the metatarsal, -z on its
 * joint, comes down onto the ball this much off the vertical of the level toes (prowl() in
 * soldier.ts).
 */
export const STOOD = 0.37;
/**
 * The bone's end curling forward through the knuckle over the ball into the toes' roots, on the
 * foot joint but laid out as the standing toes see it: [up from the ball, ahead of it] and radii.
 * Down the bone, then bending ahead along the floor, the bend's back the rounded heel resting over
 * the floor, its front flowing into the toes' tops.
 */
export const KNUCKLE = [
  [0.062, 0.012],
  [0.04, 0.03],
  [0.024, 0.058],
  [0.01, 0.092],
];
export const KNUCKLE_RADII = [0.027, 0.03, 0.024, 0.015];

/**
 * The toes, in the toe joint's frame (level standing, -z ahead, the floor 0.014 under its origin):
 * each digit's points from its root in the knuckle to its end, as fractions of its length (TOES)
 * ahead of TOE_ROOT, then out per unit of its side (TOE_SPLAY) and up, and its radii: out of the
 * knuckle down onto the floor, then three phalanges, round and tapering, arched a little over the
 * knuckles TOE_KNUCKLES and resting on the floor toward the claw. Far keeps the points TOE_FAR.
 */
export const TOE_ROOT = 0;
export const TOE_AT = [-0.1, 0.14, 0.42, 0.72, 1];
// Splayed (the thirteenth pass): side by side the digits merged into a plank.
export const TOE_SPLAY = [0.008, 0.026, 0.046, 0.064, 0.078];
export const TOE_UP = [0.022, 0.024, 0.016, 0.004, -0.004];
export const TOE_R = [0.025, 0.022, 0.018, 0.013, 0.009];
export const TOE_KNUCKLES = [2, 3];
export const TOE_FAR = [0, 2, 4];
/** The knuckles over its two inner joints: how much higher than the digit, and their radii. */
export const KNUCKLE_UP = 0.004;
export const KNUCKLE_R = [0.017, 0.013];
/** How low its claw's point hooks, under the toe's end: into the floor. */
export const CLAW_DOWN = 0.024;
/** The claws' length against TOE_CLAW's (the thirteenth pass: half as long). */
export const CLAW_SHORT = 0.5;
/**
 * The heel behind the knuckle, on the toe joint: out of the bone's back, sloping down to a pad
 * resting on the floor behind its bend, standing out behind it as the reference's, ending in a short
 * claw: points and radii.
 */
export const HEEL_TOE = [
  [0, 0.042, -0.004],
  [0, 0.018, 0.026],
  [0, 0.006, 0.048],
];
export const HEEL_TOE_R = [0.028, 0.023, 0.013];
