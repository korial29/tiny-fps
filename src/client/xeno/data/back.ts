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
// Finer again and nine each side for six (2026-12-13, the user: the neck's tubes slimmer; 0.011
// before).
export const PIPE_R = 0.0072;
/** How much thinner they are at the skull than at the chest, metres (0.0018 at 0.011). */
export const PIPE_TAPER = 0.0012;
/**
 * The neck pipes each side, and where the first and the last lie round the neck (radians from its
 * front): evenly spread between (six from 0.3 to 2.2 before 2026-12-13).
 */
export const PIPES = { count: 9, from: 0.3, to: 2.2 };
/** How far each waves round the neck, radians: never as far as its neighbour (0.06 with six). */
export const PIPE_WAVE = 0.04;
/**
 * How far out of the neck's radius their middles lie, metres, the first pipe's and the last's: half
 * out of the skin all along, the muscles at the neck's sides thicker than its front (at 0, with the
 * finer radius, they broke through in patches).
 */
export const PIPE_LIFT = [0.0055, 0.0095];
