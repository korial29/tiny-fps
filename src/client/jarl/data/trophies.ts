// The Jarl's trophies as numbers (trophies.ts), on his body as he is sculpted. Metres, radians.
import type { Vec3 } from '../../mesh';
import { JOINT as J } from '../../rig';

/** Each hanging skull: its middle, its size against a man's, its turns (x, y, z), the joint it goes with. */
export const SKULLS: [Vec3, number, Vec3, number][] = [
  [[0, 1.455, -0.285], 1.05, [-0.1, 0, 0], J.PELVIS],
  [[0.235, 1.3, -0.2], 0.82, [0.1, -0.75, 0.1], J.PELVIS],
  [[-0.225, 1.29, -0.215], 0.88, [0.05, 0.7, -0.08], J.PELVIS],
  [[-0.315, 1.27, -0.04], 0.78, [0.1, 1.4, 0], J.PELVIS],
];
/** The great one over his left shoulder, and its two tusks from its middle: three knots each. */
export const SHOULDER_SKULL = {
  at: [-0.53, 2.14, -0.03] as Vec3,
  k: 2.0,
  turns: [0.1, 0.75, 0.28] as Vec3,
};
export const TUSKS: Vec3[][] = [
  [
    [-0.13, 0.03, 0.06],
    [-0.3, 0.06, 0.06],
    [-0.31, 0.27, 0.0],
  ],
  [
    [-0.02, 0.05, -0.12],
    [-0.13, 0.05, -0.28],
    [-0.15, 0.24, -0.3],
  ],
];
