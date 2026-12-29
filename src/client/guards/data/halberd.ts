// The guards' halberd (halberd.ts): metres from its butt up, and out on the blade's side. Its
// rules are shared/halberd/'s; its sounds and its animated attacks are still to come (#1225, lot 3).

export const HALBERD = {
  /** The shaft: [height, radius]. */
  shaft: { from: 0.1, to: 1.66, r: 0.0175 },
  /** Its gold, turned on the shaft's line: the butt's cap, then the socket and its rings. */
  butt: [
    [0, 0.003],
    [0.006, 0.013],
    [0.03, 0.021],
    [0.09, 0.0215],
    [0.1, 0.026],
    [0.115, 0.026],
    [0.12, 0.018],
  ],
  socket: [
    [1.63, 0.018],
    [1.635, 0.03],
    [1.655, 0.03],
    [1.662, 0.0235],
    [1.742, 0.0235],
    [1.748, 0.029],
    [1.764, 0.029],
    [1.77, 0.0235],
    [1.922, 0.0235],
    [1.93, 0.031],
    [1.95, 0.031],
    [1.962, 0.02],
  ],
  /** The point over it, four-sided: [height, half as wide as the blade's plane, half as thick]. */
  point: [
    [1.955, 0.013, 0.013],
    [1.975, 0.017, 0.015],
    [2.01, 0.034, 0.016],
    [2.06, 0.028, 0.013],
    [2.15, 0.015, 0.009],
    [2.25, 0.001, 0.001],
  ],
  /** The axe's blade, a crescent: rows across it from its neck to its edge, each [out, up] at its foot and at its top; the ground edge from `ground` on. */
  blade: [
    [0.016, 1.745, 0.016, 1.9],
    [0.05, 1.74, 0.045, 1.905],
    [0.083, 1.715, 0.07, 1.935],
    [0.108, 1.675, 0.092, 1.99],
    [0.122, 1.625, 0.108, 2.045],
    [0.125, 1.58, 0.122, 2.095],
  ],
  /** Its edge, from foot to top. */
  edge: [
    [0.125, 1.58],
    [0.18, 1.64],
    [0.214, 1.705],
    [0.231, 1.77],
    [0.235, 1.84],
    [0.225, 1.905],
    [0.2, 1.975],
    [0.165, 2.04],
    [0.122, 2.095],
  ],
  thick: 0.007,
  /** The ground edge's width. */
  ground: 0.018,
  /** The beak behind: its upper line and its lower, from the socket to its tip. */
  hook: [
    [
      [-0.016, 1.89],
      [-0.055, 1.885],
      [-0.072, 1.932],
      [-0.1, 1.898],
      [-0.14, 1.872],
      [-0.17, 1.835],
      [-0.185, 1.785],
    ],
    [
      [-0.016, 1.782],
      [-0.05, 1.79],
      [-0.064, 1.808],
      [-0.082, 1.824],
      [-0.115, 1.83],
      [-0.15, 1.818],
      [-0.185, 1.785],
    ],
  ],
};

/**
 * How it is held, by the hands on it: where the left hand is on it from the butt, then the right, if
 * it is; places in his own frame (right, up from the floor, ahead), the shaft's way up, how far the blade is turned round
 * it from the left hand's fingers (degrees), and the elbows' poles.
 */
export const HOLDS = {
  1: {
    left: 1.2,
    right: undefined,
    at: [-0.4, 1.2, 0.3],
    up: [-0.03, 1, 0.01],
    turn: -60,
    curls: [0.9, 0.55],
  },
  2: {
    left: 1.18,
    right: 0.5,
    at: [-0.12, 1.19, 0.47],
    up: [-0.4, 0.22, 0.44],
    turn: 0,
    curls: [0.9, 0.9],
  },
} as const;
/**
 * The attacks, a placeholder (move.ts): where the left hand is and the shaft's way up, as HOLDS has them,
 * wound up by the share `set` of the time to the strike, and as it strikes.
 */
export const MOVES = {
  set: 0.7,
  thrust: {
    wound: { at: [0.02, 1.2, 0.3], up: [-0.08, 0.05, 1] },
    struck: { at: [0.0, 1.25, 0.72], up: [-0.02, 0.02, 1] },
  },
  swing: {
    wound: { at: [0.18, 1.25, 0.4], up: [0.9, 0.35, 0.3] },
    struck: { at: [-0.12, 1.15, 0.52], up: [-0.1, 0, 1] },
  },
} as const;
/** The arm that does not hold it: how far out it hangs, how bent its elbow (radians). */
export const FREE = [0.3, 0.42];
