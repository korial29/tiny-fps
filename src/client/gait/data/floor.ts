// The feet kept over the floor after every clip (floor.ts): metres.

/**
 * The sole's heel and ball in the foot's frame (the gait tests' sole(), test/gait.ts): 7 cm
 * behind the ankle and 13 cm ahead of it, 6 cm under it. The toes' tip in the toes' frame.
 */
export const HEEL = [0, -0.06, 0.07] as const;
export const BALL = [0, -0.06, -0.13] as const;
export const TIP = [0, -0.02, -0.06] as const;
/** The floor is looked for this far over the player's feet and this far under them. */
export const PROBE = [0.5, 1.5] as const;
/**
 * How deep (m) a foot may be found under a top and still be a foot on it, then none: deeper, it
 * is against the face of a ledge or an obstacle under its top (a hang, a climb), not on it; the
 * correction fades out between the two, so that it never jumps.
 */
export const DEEP = [0.3, 0.45] as const;
/**
 * The range (radians, up positive) the floor may turn the foot in on its shin (from the rest's
 * line) and the toes in on the foot, inside a man's (pose/report/data.ts HUMAN: the ankle 50
 * down and 45 up, the toes 40 down and 90 up).
 */
export const ANKLE_UP = [-0.8, 0.7] as const;
export const TOE_UP = [-0.6, 1.05] as const;
/**
 * Radians the floor may fold the hip forward to (120 degrees, inside the 125 of HUMAN), unless the
 * clip had it further already; what the leg cannot fold then lifts the whole body.
 */
export const HIP_UP = 2.1;
/** Rounds of foot, toes and fold a foot is brought up in: a fold turns the foot down with its shin. */
export const ROUNDS = 3;
