// The legs' and arms' lengths and masses the gait's maths reads (maths.ts): metres.

/** Thigh and shin, and the ankle above the floor when the foot is flat. */
export const [THIGH, SHIN, SOLE] = [0.44, 0.43, 0.06];
/** Upper arm and forearm (the rest offsets of the elbow and the wrist). */
export const [ARM_M, FORE_M] = [0.2915, 0.26];
export const LEG = THIGH + SHIN;
/**
 * How far a knee's hinge turns off the pelvis's with its foot, radians, out (toes out) and in: the
 * hip's own turn. A foot left pointing elsewhere by a turn of the hips (setting off sideways,
 * along a wall) no longer swings the knee in across the other leg (the user rejects knock-knees).
 */
export const [KNEE_OUT, KNEE_IN] = [0.5, 0];
/**
 * How far an ankle turns the sole in (inversion) and out, radians, a little inside a man's range
 * (35 and 20 degrees): a leg that leans further across tips the foot onto its edge.
 */
export const [ANKLE_IN, ANKLE_OUT] = [0.52, 0.28];
/** Under this from hip to ankle, metres, a leg is pointed down by what it lacks (build.ts). */
export const SHORT = 0.3;
