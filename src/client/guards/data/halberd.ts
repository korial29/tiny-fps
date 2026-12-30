// The guards' halberd (halberd.ts): metres from its butt up, and out on the blade's side. Its
// rules are shared/halberd/'s; how he bears it in a fight and strikes with it, moves.ts'; its sounds are still to come (#1225, lot 3).

/**
 * What it is made of (the user, 2026-12-30: "I prefer to make it 'laser', to keep a technological and futuristic side"): a
 * gunmetal staff, lighter than the plates or it was lost before them, and blades of energy, "blood red rather than violet"
 * (the user, the same day), hot at the core. The energy is painted (layer -2): it blooms, no light on the scene.
 */
export const STUFF = {
  steel: [0.15, 0.155, 0.185],
  /** The staff between its grips, and the grips' own bands. */
  staff: [0.16, 0.165, 0.2],
  /** The steel by its edge, in its light. */
  lit: [0.27, 0.05, 0.06],
  grip: [0.05, 0.05, 0.062],
  /** The energy: at its root, at its core, at its rim; the seams and the rings lit by it. */
  root: [0.62, 0.003, 0.01],
  /** Beside its core, and the core: white hot, for the bloom to carry (the user: "a glowing effect to strengthen the laser side"). */
  near: [1.5, 0.05, 0.05],
  core: [4.2, 2.1, 1.8],
  /** From further, in the core's place; and how far the glow beside it reaches to the rim, on the point and the beak. */
  soft: [2.1, 0.27, 0.22],
  wide: 0.4,
  rim: [0.5, 0.001, 0.008],
  seam: [2, 0.12, 0.1],
};

export const HALBERD = {
  /** The shaft: [height, radius]. */
  shaft: { from: 0.1, to: 1.66, r: 0.0175 },
  /** Where it is wrapped for the hands: as wide as the rest, all they hold is in there. */
  grips: [
    [0.36, 0.8],
    [0.92, 1.26],
  ],
  /** Its lit rings, clear of the hands: [height, half as tall]. */
  rings: [
    [0.2, 0.005],
    [0.86, 0.005],
    [1.32, 0.005],
    [1.56, 0.008],
  ],
  /** Turned on the shaft's line: the butt's gold cap; then the head: gold collars, the generator's steel between them. */
  butt: [
    [0, 0.003],
    [0.006, 0.013],
    [0.03, 0.021],
    [0.09, 0.0215],
    [0.107, 0.027],
    [0.12, 0.018],
  ],
  collars: [
    [
      [1.63, 0.018],
      [1.645, 0.031],
      [1.66, 0.022],
    ],
    [
      [1.735, 0.024],
      [1.75, 0.034],
      [1.766, 0.026],
    ],
    [
      [1.918, 0.024],
      [1.934, 0.034],
      [1.95, 0.022],
    ],
  ],
  housing: [
    [1.65, 0.0225],
    [1.745, 0.0225],
    [1.785, 0.03],
    [1.93, 0.03],
  ],
  /** The generator seen through it, before and behind: lit slots, [height, half as tall]; half as wide; how far out. */
  slots: { at: [1.68, 1.697, 1.714], tall: 0.0045, wide: 0.011, out: 0.0232 },
  /** The point over it, four-sided: [height, half as wide as the blade's plane, half as thick]; its cup of steel, then energy from `cup` on. */
  point: [
    [1.946, 0.022, 0.022],
    [1.965, 0.03, 0.022],
    [1.995, 0.036, 0.017],
    [2.01, 0.034, 0.015],
    [2.06, 0.028, 0.013],
    [2.15, 0.015, 0.009],
    [2.25, 0.001, 0.001],
  ],
  cup: 2,
  /** The axe's blade, a crescent: rows across it from its neck to its edge, each [out, up] at its foot and at its top; the last, `ground` short of the edge. */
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
  thick: 0.0085,
  ground: 0.018,
  /** Its steel ends in a gold lip between these two rows, this thick, and the energy comes out of it; its core lies at this row, its glow this far each side. A lit seam in the steel, between those rows. */
  lip: { rows: [2.35, 2.95], thick: 0.013 },
  core: [3.95, 0.42],
  seam: [1.35, 1.62],
  /** The beak behind: its upper line and its lower, from the socket to its tip; steel, then energy from its place `horn` on. */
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
  horn: 2,
};

/**
 * How the harness poses it on him (hold.ts), by the hands on it: where the left hand is on it from the butt, then the right, if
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
/** The arm that does not hold it: how far out it hangs, how bent its elbow (radians). */
export const FREE = [0.3, 0.42];
