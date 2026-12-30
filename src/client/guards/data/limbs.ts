// The guards' plates on the limbs (data/look.ts for the axes).

/** The two lames round each hip, on the pelvis: [top, foot, across at each, ahead at each]; round from where to where; how much its foot dips to a point. */
export const FAULD = {
  lames: [
    [1.052, 0.955, 0.186, 0.222, 0.176, 0.202],
    [0.978, 0.86, 0.2, 0.24, 0.186, 0.214],
  ],
  turn: [32, 128],
  rim: [0.016, 5],
  dip: 0.022,
};
/** The lame of a thigh, round its own middle line: as FAULD's. */
export const TASSET = {
  ...FAULD,
  lames: [[0.888, 0.757, 0.136, 0.152, 0.154, 0.162]],
  turn: [12, 122],
};
/** The thigh's plate under it, by height: [y, across, ahead]; half its turn; how much higher its foot is in the middle. */
export const CUISSE = {
  x: 0.1,
  shape: [
    [0.8, 0.108, 0.128],
    [0.68, 0.102, 0.12],
    [0.565, 0.09, 0.106],
  ],
  turn: 104,
  rise: 0.04,
  rim: [0.016, 7],
};

/**
 * A knee's shield, two flat faces on a ridge down its middle (the user, 2026-12-29): its height, half how tall and
 * wide, how far ahead of `z` its ridge and its flanks stand; its gold, shares of those halves.
 */
export const KNEE = {
  at: [0.1, 0.5, -0.02],
  tall: 0.108,
  wide: 0.088,
  ridge: 0.122,
  flank: 0.088,
  rim: [0.16, 0.15],
};
/** An elbow's cop, on a round: its middle, radii, where it looks, how far round and up and down it goes, its edge's (degrees), its point. */
export const ELBOW = {
  at: [0.217, 1.18, 0.004],
  r: [0.072, 0.088, 0.078],
  way: 138,
  turn: 86,
  tall: 66,
  rim: 13,
  beak: 0.34,
};

/** A shin's plate, by height: [y, across, ahead]; half its turn; its ridge; its foot, higher at the sides than in the middle, where it goes ahead over the instep. */
export const GREAVE = {
  x: 0.1,
  shape: [
    [0.43, 0.078, 0.094],
    [0.36, 0.077, 0.09],
    [0.28, 0.07, 0.081],
    [0.19, 0.064, 0.075],
    [0.08, 0.07, 0.086],
  ],
  turn: 128,
  foot: [0.122, 0.034, 70],
  over: 0.012,
  keel: 0.012,
  rim: [0.017, 7],
};

/** A plated shoe, its toe pointed: [z, half across, height] from the heel; `flat` its section's square; from which row on it goes with the toes; its seams' places and how far each runs back at its sides. */
export const SABATON = {
  x: 0.1,
  y: 0.004,
  shape: [
    [0.1, 0.012, 0.045],
    [0.088, 0.04, 0.08],
    [0.055, 0.058, 0.106],
    [0.01, 0.064, 0.12],
    [-0.035, 0.067, 0.114],
    [-0.08, 0.069, 0.097],
    [-0.12, 0.068, 0.08],
    [-0.165, 0.058, 0.063],
    [-0.205, 0.04, 0.045],
    [-0.24, 0.018, 0.026],
    [-0.258, 0.002, 0.012],
  ],
  flat: 2.6,
  toe: 5,
  seams: [-0.055, -0.1, -0.15],
  seam: { back: 0.034, w: 0.0025 },
};

/** A forearm's: a flared cuff all round, by height: [y, across, fore and aft]. */
export const BRACER = {
  x: 0.221,
  shape: [
    [1.128, 0.071, 0.077],
    [1.09, 0.063, 0.068],
    [1.02, 0.057, 0.061],
    [0.958, 0.056, 0.059],
  ],
  rim: 0.014,
};
/** The plate on the back of a hand: along it, across it (half), how far out, how much it falls to its sides. */
export const GAUNTLET = { x: 0.22, y: [0.925, 0.842], half: 0.038, out: 0.023, round: 0.018 };

/** A pauldron, round the arm's joint: its dome, the gold collar that stands on its inner edge, its spike, the three lames under it. */
export const PAULDRON = {
  at: [0.19, 1.462, 0.004],
  r: [0.17, 0.15, 0.15],
  /** How high and low, how far round (degrees); the share of the arm's swing it takes. */
  tall: [88, 3],
  turn: [-14, 194],
  ride: 0.3,
  rim: 9,
  /** The collar: how far across, the radii of its foot and its lip, over which turn from the top, how thick, how much of it is gold; how much wider for a gold edge twice the guard's. */
  collar: { x: 0.158, r: [0.146, 0.178], turn: [-104, 100], thick: 0.012, gold: 0.45, rich: 0.04 },
  /** The spike: where (degrees over the level, round), its radius and its length. */
  spike: { tall: 50, turn: 92, lean: 14, r: 0.03, long: 0.125 },
  /** Each lame: [top, foot, across at each, ahead at each, the share of the arm's swing]. */
  lames: [
    [1.475, 1.392, 0.16, 0.176, 0.148, 0.154, 0.5],
    [1.415, 1.335, 0.147, 0.16, 0.134, 0.14, 0.75],
    [1.358, 1.282, 0.128, 0.14, 0.118, 0.124, 0.95],
  ],
  line: 0.2,
  round: [18, 164],
  edge: [0.017, 5],
};
/** The chief's ridges: half how wide, how proud. */
export const RIDGE = { w: 0.007, up: 0.006 };
