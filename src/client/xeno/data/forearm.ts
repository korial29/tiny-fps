// The relief of the xeno's forearms in its own eyes as numbers (forearm.ts works it into its skin):
// metres under the elbow joint (`down`) and out of the skin; angles round the forearm, radians, from
// the back of the hand toward the thumb.

/**
 * Where the relief is (the user, 2026-12-30: "améliorer le rendu des bras du xeno"): from and to, and
 * how far each end takes to come out of the skin: from nothing to nothing, so no rim shows where the
 * arm bends at the elbow or twists at the wrist. The skin's rings outside it stay as they are.
 */
export const SPAN = { from: -0.03, to: 0.236, rise: 0.09, fall: 0.075 };
/** The muscle's belly: how far out, how far down its middle is, its half spread, and the share of it on the inside. */
export const BELLY = { out: 0.008, at: 0.1, wide: 0.05, inside: 0.45 };
/**
 * The plates, each over the next one's root as a lobster's tail: how many; how far one's edge stands
 * out; the share of its length its edge falls over; how far its middle points on toward the hand; the
 * angle of that middle (the side its own eyes see); between which cosines from it they fade in; and
 * how much shorter they get toward the hand (a power of the way down, under 1).
 */
export const PLATES = {
  n: 10,
  out: 0.0042,
  edge: 0.12,
  point: 0.009,
  turn: 2.4,
  from: -0.45,
  full: 0.35,
  crowd: 0.85,
};
/** Where the rows lie along a plate, 0 at its root to 1 at the next one's: at its edge's two ends. */
export const PLATE_ROWS = [0, 0.45, 0.88];
/** The tone of the chitin in the plates' grooves and on their crests, against its skin's. */
export const TONES = [0.22, 1.7];
/** Its long sinews, ridges down a line of the skin's vertices: [angle, how far out], and how much of the light tone they take. */
export const SINEWS = [
  [3.95, 0.003],
  [0.85, 0.003],
  [-1.4, 0.002],
];
export const SINEW_TONE = 0.6;
/**
 * The skin's own bands, toned too, on into the hand's tendons: to where, metres, faded out over
 * `ease`; how many vertices round each side a band is measured against; the height that takes the
 * whole tone.
 */
export const BANDS = { from: -0.02, to: 0.25, ease: 0.02, side: 2, high: 0.0009 };
