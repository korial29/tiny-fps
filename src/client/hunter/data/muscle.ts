// The Hunter's upper arm as a man's (the user, 2026-12-25: "the biceps very angular, they must be
// rounded to have the shape of the muscles"): its own skin from the deltoid to the bracer
// (model/muscle.ts), in place of the marine's ten flat sides, which bent 36 degrees and more at each edge.

/** Its sides and rows by level of detail, near and close (the far arm keeps the marine's). */
export const ARM_SIDES = [0, 22, 40];
export const ARM_ROWS = [0, 12, 26];
/** The heights on the marine's skin between which it stands: the rings it is sewn to. */
export const ARM_SPAN = [1.361, 1.092];
/** Its first and last rows along the arm (as ARM_SECTIONS), and how much higher the first is inside, by the armpit. */
export const ARM_FROM = 0.23;
export const ARM_TO = 1.1;
export const ARM_TILT = 0.09;

/**
 * The arm without its muscles: how far along (0 the shoulder, 1 the elbow, 2 the wrist), then how far
 * the skin is from the bone's line outward, inward, ahead and behind, the hunter's fitted metres.
 * An ellipse at each height, a smooth curve from one to the next. Its two ends meet ARM_SECTIONS.
 */
export const ARM_BASE: [number, number, number, number, number][] = [
  [0, 0.091, 0.036, 0.094, 0.087],
  [0.14, 0.081, 0.043, 0.1, 0.088],
  [0.25, 0.065, 0.054, 0.091, 0.089],
  [0.42, 0.042, 0.057, 0.061, 0.066],
  [0.6, 0.049, 0.062, 0.064, 0.064],
  [0.74, 0.048, 0.059, 0.062, 0.064],
  [0.88, 0.041, 0.05, 0.056, 0.06],
  [1, 0.045, 0.047, 0.055, 0.06],
  [1.14, 0.058, 0.056, 0.069, 0.062],
  [1.3, 0.059, 0.057, 0.07, 0.06],
];

/**
 * The muscles over it: where round the arm (degrees: 0 outward, 90 ahead, 180 inward, 270 behind) and
 * along it each is fullest, how far it stands out there (or in: the grooves between them), and its half
 * sizes round and along the arm.
 */
export interface Muscle {
  round: number;
  along: number;
  out: number;
  wide: number;
  long: number;
}
export const MUSCLES: Record<string, Muscle> = {
  // The deltoid's point, driven in between the biceps and the triceps.
  deltoid: { round: 5, along: 0.28, out: 0.008, wide: 28, long: 0.13 },
  biceps: { round: 106, along: 0.57, out: 0.031, wide: 40, long: 0.21 },
  // The horseshoe: the long head inside, the short one outside, higher, and their flat tendon under them.
  tricepsLong: { round: 232, along: 0.54, out: 0.018, wide: 34, long: 0.2 },
  tricepsSide: { round: 318, along: 0.52, out: 0.016, wide: 30, long: 0.15 },
  tendon: { round: 276, along: 0.8, out: -0.006, wide: 24, long: 0.14 },
  brachialis: { round: 25, along: 0.77, out: 0.008, wide: 24, long: 0.11 },
  grooveOut: { round: 48, along: 0.54, out: -0.0155, wide: 21, long: 0.19 },
  grooveIn: { round: 170, along: 0.57, out: -0.013, wide: 19, long: 0.2 },
  brachioradialis: { round: 50, along: 1.04, out: 0.008, wide: 30, long: 0.08 },
};
/** The left arm's muscles beside the right's, the claw's: how much further down they are fullest, and their share. */
export const LEFT_ARM = { down: 0.018, out: 0.92 };
