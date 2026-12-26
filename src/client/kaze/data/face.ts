// The cracks of Kazehime's mask in the eye of the cyclone: ways of [across, height] on it, the deepest first,
// and the shard that is gone from it. Metres; x over 0 is her right.
export type Crack = readonly (readonly [x: number, y: number])[];
export const CRACKS: readonly Crack[] = [
  [
    [-0.031, 2.755],
    [-0.04, 2.722],
    [-0.031, 2.694],
    [-0.046, 2.664],
    [-0.043, 2.634],
  ],
  [
    [-0.046, 2.594],
    [-0.055, 2.566],
    [-0.047, 2.54],
    [-0.058, 2.512],
    [-0.05, 2.486],
    [-0.04, 2.462],
  ],
  [
    [-0.055, 2.566],
    [-0.078, 2.556],
    [-0.095, 2.566],
    [-0.113, 2.557],
  ],
  [
    [-0.031, 2.694],
    [-0.008, 2.684],
    [0.004, 2.668],
    [0.022, 2.672],
  ],
  [
    [0.074, 2.742],
    [0.068, 2.716],
    [0.081, 2.692],
    [0.076, 2.672],
  ],
  [
    [-0.058, 2.512],
    [-0.076, 2.505],
    [-0.086, 2.492],
  ],
];
export const SHARD: Crack = [
  [-0.082, 2.6],
  [-0.071, 2.572],
  [-0.09, 2.548],
  [-0.109, 2.569],
  [-0.106, 2.592],
];
