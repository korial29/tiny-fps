// What the Jarl wears, as numbers (tuft.ts, plates.ts): metres on his body as he is sculpted, his
// right side's unless said.

/** The pelt over his shoulders and down his back: tufts a side by rows, how long and wide each is. */
export const PELT = {
  /** Over the shoulders: how far across, from how far ahead to behind, the neck kept clear. */
  top: { x: 0.52, z: [-0.13, 0.3], neck: 0.15, step: [0.06, 0.056] },
  /** Down the back: from and to (height), half its width there. */
  back: { y: [2.16, 1.42], x: [0.44, 0.1], step: [0.064, 0.062] },
  long: 0.2,
  wide: 0.045,
  /** How far a tuft stands off the skin, against its way down. */
  lift: 0.36,
  jitter: 0.45,
};
/** The cuffs of fur over the greaves: the height, the tufts round, their length. */
export const CUFF = { y: 0.645, tufts: 22, long: 0.13, wide: 0.036 };

/** The three lames over his right shoulder: from and to down the arm, how far off, half their turn, then each one's spike. */
export const LAMES: [number, number, number, number, number][] = [
  [-0.24, -0.1, 0.022, 1.65, 0],
  [-0.14, 0.01, 0.036, 1.75, 0.085],
  [-0.05, 0.13, 0.052, 1.6, 0.13],
];
/** The bracers: down the arm from and to. */
export const BRACER = [-0.55, -0.87];
/** The greaves: heights, how far round. */
export const GREAVE = { y: [0.13, 0.6], turn: 2.1, off: 0.016 };
export const KNEE = { y: [0.585, 0.755], turn: 1.05, off: 0.03 };

/** The belt: its heights, and the skirt of straps under it: how many a side, from and to round him, how long. */
export const BELT = { y: [1.365, 1.475], off: 0.02 };
export const SKIRT = { n: 8, from: 0.55, to: 3.0, long: 0.37, top: 1.39 };
/** The cloth ahead and the one behind: half its width at the top and the hem, its ends' heights. */
export const APRON = { w: [0.115, 0.15], y: [1.4, 0.74], back: [1.4, 0.82] };

/** The healed cuts: ahead of him, then behind (x, y). */
export const CUTS: [number[][], number][] = [
  [
    [
      [-0.29, 2.02],
      [-0.21, 1.93],
      [-0.12, 1.83],
      [-0.04, 1.76],
    ],
    0.02,
  ],
  [
    [
      [-0.33, 1.95],
      [-0.25, 1.86],
      [-0.16, 1.77],
      [-0.09, 1.7],
    ],
    0.023,
  ],
  [
    [
      [-0.335, 1.86],
      [-0.27, 1.78],
      [-0.2, 1.7],
      [-0.14, 1.64],
    ],
    0.018,
  ],
  [
    [
      [0.05, 1.66],
      [0.12, 1.62],
      [0.2, 1.6],
    ],
    0.016,
  ],
  [
    [
      [0.14, 2.0],
      [0.2, 1.93],
      [0.235, 1.85],
    ],
    0.014,
  ],
];
