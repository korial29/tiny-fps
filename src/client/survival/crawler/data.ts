// The crawler stand-in's tuned numbers (standin.ts, grip.ts), until its own model.

/** Its chitin, a shade under the xenomorph's. */
export const BLACK = [0.22, 0.22, 0.24];
/** Metres: the body's length and radii, the head's radius, a leg's reach out and its knee's height. */
export const [BODY, BODY_R, HEAD_R, REACH, KNEE] = [0.34, 0.11, 0.07, 0.55, 0.22];
/** Metres along the ground a full step cycle takes, how far a foot swings each way, how high it lifts. */
export const [STRIDE, SWING, LIFT] = [0.45, 0.14, 0.1];

/**
 * The latch (grip.ts), metres: how far before the eyes the body sits, seen by others and by the
 * victim himself (the user, 2026-12-12: he sees it land on his face and fill his view, so in his
 * own eyes it sits past the near plane, 0.1 m, its head about 0.12 m before them); how far below
 * the eyes, seen by others; how far round the face each foot lies out and back past the eyes
 * towards the back of the head.
 */
export const [GRIP_AHEAD, GRIP_AHEAD_OWN, GRIP_DROP, GRIP_OUT, GRIP_WRAP] = [
  0.14, 0.33, 0.05, 0.16, 0.2,
];
/**
 * The latch's share (0 to 1 of the lock) the slam onto the face takes, from GRIP_FROM metres
 * further out with the legs open; then the legs squeeze by GRIP_SQUEEZE metres GRIP_BEAT times a
 * second.
 */
export const [GRIP_SLAM, GRIP_FROM, GRIP_SQUEEZE, GRIP_BEAT] = [0.08, 0.3, 0.012, 3];
