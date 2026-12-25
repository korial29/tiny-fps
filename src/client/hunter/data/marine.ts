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
 * one slope): how far the trapezius' slope comes down, where across from the middle and over what
 * width, above `from`; on the marine's skin, the runner's metres. The collarbone's outer end is no
 * higher than his (2026-12-24: 0.02 up it made a square corner).
 */
export const SHOULDER_LINE = { from: 1.425, sink: 0.016, sinkAt: 0.118, sinkWide: 0.045 };

/**
 * The deltoid's round over the shoulder joint (the user, 2026-12-24: the bare shoulders fell straight
 * into the arms; 0.008 out and a tenth deeper before): how far out it stands, how much deeper it is
 * from front to back, its middle's height and half height, the runner's metres.
 */
export const DELTOID = { out: 0.056, deep: 0.02, y: 1.39, high: 0.068 };

/**
 * The groove between the pectoral and the deltoid (the user, 2026-12-25: the arm one block with the
 * chest), on the finished skin's front in the runner's metres: where it leaves the collarbone and
 * where it comes to the armpit's fold (across, height), how deep it is there and there, its half
 * width, how much deeper the arm's own skin goes, in under the pectoral's edge; then the front of the deltoid beside it: its middle, half sizes and how far out it stands.
 */
export const GROOVE = {
  ...{ from: [0.19, 1.472], to: [0.216, 1.355], deep: [0.016, 0.018], tuck: 0.01, wide: 0.024 },
  front: { x: 0.268, y: 1.375, wide: 0.04, high: 0.05, out: 0.012 },
};
/** The front of the shoulder, where the middle level's faces are cut in four for it: across, up, on the marine's skin. */
export const GROOVE_FINE = { x: [0.13, 0.22], y: [1.33, 1.45] };

/**
 * The cap of the shoulder, where the middle level's faces are cut in four too, on the marine's skin:
 * from how far across, and up (the user, 2026-12-25: angular; a side there turned 63 degrees).
 */
export const CAP_FINE = { x: 0.212, y: [1.35, 1.47] };
/**
 * How much darker the hide is in the hollows between the muscles, in shade: the chest's groove and the
 * arm's; and how much lighter on the arm's muscles where they stand out, in the light.
 */
export const HOLLOW_SHADE = { chest: 0.5, arm: 0.2, crest: 0.06 };

/** How much fainter the hide's dark patches are on the upper arms, where they read as dents (the user, 2026-12-25). */
export const ARM_CALM = 0.65;

/**
 * The hollow of the armpit (the user, 2026-12-25: still too low in the picture), the runner's metres:
 * how far in the flank goes between the pectoral's edge and the back's, its height and half height,
 * how far behind the middle it is deepest and its half depth; and how much higher the arm's inside
 * starts, over what height under it.
 */
export const HOLLOW = {
  deep: 0.055,
  y: 1.325,
  high: 0.085,
  back: 0.03,
  z: 0.09,
  lift: 0.036,
  under: 0.07,
};

/**
 * The arm's sections (the user, 2026-12-23: a man's anatomy) round the bone's line, the hunter's fitted
 * metres: how far along the upper arm's bone (0 the shoulder, 1 the elbow) and then along the
 * forearm's (1 to 2, the wrist), and how far the skin is from the line outward, inward, ahead and
 * behind. The deltoid's cap runs on into the biceps ahead and the triceps behind (the user,
 * 2026-12-25: no hollow where it ends); the forearm is fullest in its upper third.
 */
export const ARM_SECTIONS: [number, number, number, number, number][] = [
  [-0.25, 0.075, 0.034, 0.106, 0.087],
  [0, 0.078, 0.034, 0.107, 0.092],
  [0.14, 0.078, 0.042, 0.1, 0.103],
  [0.28, 0.064, 0.052, 0.079, 0.082],
  [0.41, 0.055, 0.055, 0.073, 0.076],
  [0.57, 0.053, 0.073, 0.08, 0.076],
  [0.7, 0.049, 0.074, 0.076, 0.073],
  [0.85, 0.045, 0.058, 0.065, 0.066],
  [1, 0.05, 0.05, 0.056, 0.062],
  [1.1, 0.057, 0.055, 0.067, 0.062],
  [1.22, 0.061, 0.058, 0.073, 0.062],
  [1.35, 0.056, 0.055, 0.067, 0.058],
  [1.55, 0.043, 0.045, 0.053, 0.048],
  [1.75, 0.034, 0.035, 0.044, 0.042],
  [2, 0.028, 0.035, 0.042, 0.04],
];
/** The sections' roundness (2 an ellipse, more a box). */
export const ARM_ROUND = 2.3;
/** How much fuller his right arm, the claw's, is than the left. */
export const ARM_RIGHT = 1.015;
/** Where along the arm its outer side starts to be on its sections, up on the shoulder's cap. */
export const ARM_CAP = -0.3;
/** Where along the arm its inside leaves the chest wall (the armpit) and is its own. */
export const ARM_FREE = [-0.1, 0];
/** Heights on the marine's skin where the arm gets a ring more: the one his own upper arm ends on (data/muscle.ts). */
export const ARM_RINGS = [1.092];

/**
 * The pectorals (the user, 2026-12-23: less prominent; 0.074 out, their middle at 0.129, 1.371 before):
 * how far they stand out of the ribs, their middle across and up (higher to the outside) and their
 * half sizes, the runner's metres; `under`, the same on the skin round them.
 */
export const PEC = { out: 0.047, x: 0.145, wide: 0.165, y: 1.4, high: 0.125, under: 0.038 };
/**
 * The side armour close on the chest (the user, 2026-12-23: it bulged): how far each plate stands over
 * the next one down, and its thickness as a share of the other plates'.
 */
export const GUARD_STEP = 0.0015;
export const GUARD_THIN = 0.65;
