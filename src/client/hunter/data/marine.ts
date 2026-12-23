// The Marine's anatomy under the Hunter's hide as numbers (marine.ts sculpts it): the runner's metres.

/**
 * The upper arm's swell (the user, 2026-11-24: leaner, a man's proportions): how much wider it
 * makes the arm, the height it is fullest at and how far it reaches up and down; then the forearm's.
 */
export const BICEP = 0.2;
export const BICEP_Y = 1.319;
export const BICEP_H = 0.084;
export const FOREARM = 0.36;
export const FOREARM_Y = 1.098;
export const FOREARM_H = 0.073;
/** The heights of the abdominal pairs, before they rise to the flanks. */
export const ABS = [1.065, 1.125, 1.187, 1.25];
/** How far the left hand stays open (hand()'s curl), the right one a fist round the claw's grip (the user, 2026-11-24). */
export const LEFT_OPEN = 0.55;
/**
 * The yoke (the user, 2026-11-24): its lower edge's height in the middle, how much lower it comes
 * at the shoulders and how far out that drop runs (its leather: strap, constants.ts).
 */
export const YOKE_LINE = 1.455;
export const YOKE_DIP = 0.04;
export const YOKE_SPAN = 0.3;
/** The hide's spots (the user, 2026-11-24): the seed of their sequence, the least radius and how much more one can be. */
export const SPOT_SEED = 0x2f6e2b1;
export const SPOT_R = 0.0035;
export const SPOT_GROW = 0.0065;

/**
 * The shoulder line (the user, 2026-12-23: a man's anatomy; it ran down from the neck to the elbow in
 * one slope): how far the trapezius' slope comes down and the collarbone's outer end rises, where
 * across from the middle and over what width, above `from`; on
 * the marine's skin, the runner's metres.
 */
export const SHOULDER_LINE = {
  from: 1.47,
  sink: 0.016,
  sinkAt: 0.118,
  sinkWide: 0.045,
  rise: 0.012,
  riseAt: 0.225,
  riseWide: 0.03,
};
