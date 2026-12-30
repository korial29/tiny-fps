// The xeno's forearm in its own eyes as numbers (forearm.ts builds it over its skin): metres in the
// forearm joint's frame at rest (-y down to the hand, x out to the back of the hand, -z the thumb's
// way), angles round it, radians, from the back of the hand toward the thumb.

/**
 * The shell (the user, 2026-12-30: "améliorer le rendu des bras du xeno"): how far under the elbow it
 * comes out of the skin and goes back into it, over the flat wrist (WRIST_X), and the share of its
 * length its hand's end takes to do it. The skin under it, the others' forearm too, is unchanged.
 */
export const SHELL_FROM = 0.046;
export const SHELL_TO = 0.206;
export const SHELL_EASE = 0.03;
/** Its rim under the elbow: how short its own end is, how far it stands out there, clear of the skin the elbow bends, and the share of the shell that takes to go. */
export const RIM = { ease: 0.02, out: 0.0025, long: 0.16 };
/** How deep both ends go under the skin. */
export const SHELL_SUNK = -0.004;
/** How far it stands out of the skin everywhere between. */
export const SHELL_OVER = 0.0008;
/** Sides round it. */
export const SHELL_SIDES = 40;
/** The muscle's belly under the elbow: how far out, how far down the forearm its middle is, its half spread, and the share of it on the inside. */
export const BELLY = { out: 0.009, at: 0.105, wide: 0.042, inside: 0.45 };
/**
 * The plates down the back of the forearm, each over the next one's root as a lobster's tail: how
 * many, how far each one's edge stands out, the share of its length its edge falls over, how far
 * their middle points on toward the hand, the angle of that middle (toward the thumb: the side its own
 * eyes see), and between which cosines from it they fade in.
 */
export const PLATES = {
  n: 9,
  out: 0.0037,
  edge: 0.22,
  point: 0.009,
  turn: 2.4,
  from: -0.45,
  full: 0.35,
};
/** Where the rows lie along a plate, 0 at its root to 1 at the next one's: closer round its edge. */
export const PLATE_ROWS = [0, 0.14, 0.45, 0.72, 0.84, 0.92];
/** The flexors' long bands inside: how many round the arm, how far they stand out. */
export const FLUTES = { n: 9, out: 0.0016 };
/** The tone of the chitin: in the grooves, on the plates' and bands' crests. */
export const TONE = { groove: 0.3, plate: 0.95, crest: 1.5 };
/**
 * Its long sinews [angle, thickness, twist down the arm], over the plates' two edges and down the
 * inside. Smooth: no striated tube on the forearm (the user, 2026-12-14).
 */
export const SINEWS = [
  [3.95, 0.005, -0.2],
  [0.85, 0.005, 0.2],
  [-1.4, 0.0036, 0.15],
  [0.1, 0.0036, -0.2],
];
/** Along a sinew: from and to (shares of the shell), its points, sides, tone, and how far out of the shell its middle runs, of its thickness. */
export const SINEW = { from: 0.03, to: 0.93, points: 18, sides: 8, tone: 1.35, over: 0.55 };
/**
 * The bands of its skin either side of the shell, toned as they run into the hand's tendons:
 * from and to, metres under the elbow, faded in and out over `ease`; how far round each side a
 * band is measured against, in ROUND's steps; the height, metres, that takes the whole tone; and
 * the tones of a groove and a crest.
 */
export const BANDS = { from: -0.02, to: 0.25, ease: 0.02, side: 4, high: 0.0009, tone: [0.4, 1.6] };
