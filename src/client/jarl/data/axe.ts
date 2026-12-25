// The Jarl's great axe as numbers (axe.ts), in its own space: the haft up y, the edge towards -z, his
// right fist at 0. Metres. 2.2 m from the butt's spike to the head's.
import type { Vec3 } from '../../mesh';

export const AXE = {
  butt: -0.72,
  top: 1.27,
  r: 0.0205,
  /** The middle of its head, and of its weight. */
  head: 1.06,
  spin: 0.62,
  /** Where the haft is bound with hide. */
  bound: [
    [-0.6, 0.12],
    [0.36, 0.84],
  ],
  /** The little skull tied under the head. */
  skull: [0, 0.8, 0.055] as Vec3,
};
/** The blade's lines, bottom to top, [y, z]: at the haft, then the edge, its beard hanging low. */
export const BLADE = {
  deep: 0.02,
  root: [
    [0.95, -0.02],
    [0.99, -0.03],
    [1.06, -0.03],
    [1.12, -0.03],
    [1.16, -0.02],
  ],
  edge: [
    [0.56, -0.27],
    [0.71, -0.4],
    [0.93, -0.475],
    [1.14, -0.46],
    [1.31, -0.36],
    [1.42, -0.2],
  ],
};
/** The hook behind. */
export const HOOK = {
  deep: 0.019,
  root: [
    [0.98, 0.02],
    [1.05, 0.03],
    [1.12, 0.02],
  ],
  edge: [
    [0.86, 0.3],
    [0.9, 0.305],
    [1.0, 0.25],
  ],
};
/** The bites out of the edge: where along it (0 the beard), how wide, how deep. */
export const NOTCHES: [number, number, number][] = [
  [0.23, 0.03, 0.13],
  [0.46, 0.022, 0.08],
  [0.64, 0.045, 0.2],
  [0.83, 0.025, 0.1],
];
