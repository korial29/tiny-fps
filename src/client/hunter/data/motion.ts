// The Hunter's motion as numbers (motion.ts plays it): radians, seconds and metres unless said.

/**
 * An arm at ease: the upper arm out to its side and forward, its turn inward, and the elbow's
 * bend (radians). The right, then the left, a little apart: nobody stands square.
 */
export const HANG = [
  [0.2, 0.1, 0.3, 0.55],
  [0.24, 0.02, 0.36, 0.42],
];
/** The same for the hand that holds a weapon standing: the elbow bent, the weapon low before him. */
export const LOW_READY = [0.2, -0.08, 0.2, 0.95];
/** The same on the move: the elbow back, the forearm level. */
export const TRAILED = [0.22, -0.3, 0.15, 1.25];
/** How much of the run's swing the arm with a weapon in hand gives up for TRAILED. */
export const HELD = 0.7;
/**
 * The drift of an arm at ease, each a slow wave of its own (hertz, radians): the upper arm out
 * and forward, its turn, the elbow and the wrist. A breath's wave goes over them (BREATH).
 */
export const DRIFT = [
  [0.3, 0.035],
  [0.13, 0.07],
  [0.09, 0.05],
  [0.11, 0.09],
  [0.17, 0.1],
];

/**
 * A man's arm swing, walking then running (the user, 2026-11-30: a natural, human gait; the
 * runner's pump, made for shorter arms, threw his hands up to his head): the upper arm out to its
 * side, its mean forward and its swing either way, its turn inward, the elbow's bend and how much
 * more it bends ahead than behind (radians). Walking the arm is long and swings little; running
 * the elbow is near a right angle and the fist goes from the hip to the chest.
 */
export const SWING = [
  [0.1, 0, 0.28, 0.1, 0.3, 0.18],
  [0.14, -0.12, 0.6, 0.2, 1.4, 0.3],
];
/** The share of a stride the forearm comes after the upper arm. */
export const WHIP = 0.06;
/** Metres per second: under the first he walks, from the second he runs. */
export const PACE = [1.5, 5];

/** Per second: how fast the arms come to ease once he stands, and leave it as he sets off. */
export const SETTLE = [3, 9];
