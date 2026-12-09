// The xenomorph's back, its spines and pipes, as numbers (back.ts builds it).

/**
 * Vertebrae down the whole column, far and nearer, and the rings of one (the user, 2026-11-17: a
 * spine, an alien's): a spool, a rim at each end and a waist between, pinched to a disc at its joints.
 */
export const VERTEBRAE = [14, 34, 34, 34];
export const BEAD = [
  [0.8, 1],
  [0.6, 1, 0.8, 1],
  [0.6, 1, 0.8, 1],
  [0.58, 0.97, 0.84, 0.78, 0.84, 0.97],
];

/**
 * The blade out of the top of each vertebra (the user's picture, 2026-11-17: a comb of thin curved
 * blades down the column; pass 18, 2026-12-08: down the tail only, the back smooth between its
 * tubes and the tail, after the reference): metres high at the coccyx and at its highest on the tail,
 * how far along the tail that is and where the blades stop before the stinger; its lean toward the
 * tail's tip at its root and how much more at its point, radians; half its chord as a share of a
 * vertebra's length, half its thickness as a share of the column's radius; rings by level of detail.
 */
export const FIN = {
  coccyx: 0.13,
  high: 0.16,
  at: 0.22,
  end: 0.84,
  lean: 0.05,
  bend: 0.5,
  chord: 0.4,
  thick: 0.26,
  steps: [0, 2, 3, 4],
};

/** The pipes' colour: a very dark grey, lighter than the chitin. */
export const PIPE = [0.1, 0.1, 0.105];
/**
 * The neck pipes' radius at the chest, tapering 1.8 mm to the skull (pipes() in back.ts): thicker
 * cords (2026-12-08, the user: the neck far too long; the reference's is short, thick and corded;
 * 0.0056 before; 0.011 with the cords side by side, pass 19b: 0.0085 before).
 */
export const PIPE_R = 0.011;
