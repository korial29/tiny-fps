// The ankle kept within a man's as a number (joints.ts keeps it there): radians.

/**
 * How far the toes go up toward the shin (dorsiflexion) on a foot a goal sets: a man's is about
 * 45 degrees in a deep squat (the pose report's limit). Past it the foot rises onto its ball (a
 * knee driven up onto a ledge's top, the user, 2026-12-09: joints within human limits).
 */
export const DORSI = (45 * Math.PI) / 180;
/**
 * How far a sole pressed on a wall turns in (inversion) and out on its shin: a man's whole range,
 * 35 and 20 degrees (the pose report's limits), the foot pushed to the end of it.
 */
export const [SOLE_IN, SOLE_OUT] = [(35 * Math.PI) / 180, (20 * Math.PI) / 180];
