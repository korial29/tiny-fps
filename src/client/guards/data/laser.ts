// The halberd's blades of energy, seen through (guards/laser/; the user, 2026-12-30: "add transparency on the laser
// blade"): a white-hot core along the edge, a blood-red body, a halo that fades out. Metres, linear colours.
export const LASER = {
  /** The body: its colour and how much it hides, from its root or its middle to its edge; at most this many times as deep seen along it. */
  root: [0.95, 0.006, 0.016],
  edge: [1.8, 0.04, 0.045],
  hides: [0.55, 0.8],
  deep: 3,
  /** The core: its colour, half its width, and no less than this share of a pixel. */
  core: [4.2, 2.1, 1.8],
  /** And from where it is thinner than a pixel, in its place: red, or the blade was a white line far off. */
  soft: [1.9, 0.16, 0.13],
  half: 0.0034,
  least: 0.6,
  /** The light round the core: close, how wide and its colour; far, where it ends and its colour; how much each hides, or red over grass were yellow. */
  close: { wide: 0.013, rgb: [2, 0.05, 0.05], hides: 0.65 },
  far: { reach: 0.13, rgb: [1.3, 0.01, 0.022], hides: 0.45 },
  /** Charged to the full (specials/blade.ts): how much wider its core and its halo are, how much more its halo hides, how white it goes. */
  charged: { half: 1.1, reach: 1.7, close: 1.2, hides: 0.35, white: 0.75 },
  /** How bright all of it is in the classic render, whose bloom is wider: at 1 the red went pink over a sky. */
  classic: 0.5,
  /** The shimmer: two slow waves along the blade, each [waves a metre, turns a second], and how much of the light they move. */
  waves: [
    [5.3, 0.31],
    [11.7, -0.23],
  ],
  moves: 0.13,
  /**
   * Out of a dead guard's hands it fails: how much of its light is left, seconds after, [when, how much]: it catches twice
   * and is gone as the sound of it is (OFF in sfx/halberd/data.ts). Its lit seams and rings are dark under `seams`.
   */
  fails: [
    [0, 1],
    [0.2, 0.85],
    [0.26, 0.12],
    [0.3, 0.8],
    [0.48, 0.55],
    [0.53, 0.08],
    [0.57, 0.5],
    [0.95, 0],
  ],
  seams: 0.25,
  /** The rows of the axe (axeRows() in halberd.ts, 6 its edge) its body has, how thick on each (half) and where each lies from root to edge. */
  rows: [
    [2.85, 0.0045, 0],
    [3.53, 0.0058, 0.3],
    [4.37, 0.0058, 0.68],
    [6, 0.0008, 1],
  ],
  /** The row its core runs on. */
  line: 5.35,
};
