// The legs' and arms' lengths and masses the gait's maths reads (maths.ts): metres.

/** Thigh and shin, and the ankle above the floor when the foot is flat. */
export const [THIGH, SHIN, SOLE] = [0.44, 0.43, 0.06];
/** Upper arm and forearm (the rest offsets of the elbow and the wrist). */
export const [ARM_M, FORE_M] = [0.2915, 0.26];
export const LEG = THIGH + SHIN;
