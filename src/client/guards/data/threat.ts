// What the guards do with their halberds as they bar the way (caves/cast/threat.ts), by the seconds since each stops: over
// their guard, which they are back in before the fight takes them on.
import { STAND } from './carry';
import type { Keys, Moment } from './moment';

const guard = (m: Partial<Moment>): Moment => ({ ...STAND, ...m });

/** Their chief: he sweeps his point down at the player, holds it there, jabs it at him twice, no two alike, and settles. */
export const THREAT: Keys = [
  [0, STAND],
  [
    0.32,
    guard({
      hips: [-0.03, -0.06, -0.08],
      pelvis: [18, -1, 1],
      chest: [4, -2, 2],
      head: [2, -5, 3],
      at: [0.037, 0.062, 0.476],
      way: [-37.3, 32.1],
      grip: [1.109, 0.551],
      fists: [61.7, 12.2],
    }),
  ],
  [
    0.8,
    guard({
      hips: [0, -0.1, 0.09],
      pelvis: [21, 7, 1],
      chest: [6, 8, 3],
      head: [-3, 9, -5],
      right: [0.05, 0.36, 0, -5, 0],
      at: [-0.048, -0.09, 0.508],
      way: [-23.5, 8.8],
      grip: [1.163, 0.499],
      fists: [36.8, 35.1],
    }),
  ],
  [
    1.32,
    guard({
      hips: [0, -0.11, 0.07],
      pelvis: [23, 6, 1],
      chest: [8, 6, 3],
      head: [-5, 5, -8],
      right: [0.05, 0.36, 0, -5, 0],
      at: [-0.031, -0.083, 0.473],
      way: [-23.8, 14],
      grip: [1.14, 0.534],
      fists: [42, 16.2],
    }),
  ],
  [
    1.62,
    guard({
      hips: [-0.02, -0.12, -0.02],
      pelvis: [30, 2, -1],
      chest: [11, 3, 1],
      head: [-2, 7, -4],
      right: [0.05, 0.36, 0, -5, 6],
      at: [-0.063, -0.073, 0.435],
      way: [-22.9, 12.8],
      grip: [1.122, 0.494],
      fists: [43, 12.9],
    }),
  ],
  [
    1.8,
    guard({
      hips: [0, -0.14, 0.2],
      pelvis: [12, 10, 2],
      chest: [2, 9, 4],
      head: [0, 11, -2],
      left: [-0.07, -0.2, 0, 32, -16],
      right: [0.05, 0.42, 0, -5, 0],
      at: [0.014, -0.127, 0.531],
      way: [-25.7, 11.9],
      grip: [0.973, 0.433],
      fists: [29.5, 4.5],
    }),
  ],
  [
    2.12,
    guard({
      hips: [-0.01, -0.12, 0.04],
      pelvis: [23, 5, 0],
      chest: [8, 5, 2],
      head: [3, 6, 3],
      left: [-0.07, -0.2, 0, 33, -8],
      right: [0.05, 0.42, 0, -5, 3],
      at: [-0.014, -0.08, 0.491],
      way: [-30, 12.6],
      grip: [1.026, 0.401],
      fists: [40.9, -15.3],
    }),
  ],
  [
    2.27,
    guard({
      hips: [0, -0.13, 0.15],
      pelvis: [16, 9, 1],
      chest: [4, 8, 3],
      head: [1, 10, 1],
      left: [-0.07, -0.2, 0, 32, -13],
      right: [0.05, 0.42, 0, -5, 0],
      at: [0.011, -0.043, 0.539],
      way: [-29.3, 20.1],
      grip: [0.964, 0.476],
      fists: [40.4, -18.3],
    }),
  ],
  [
    2.9,
    guard({
      hips: [0, -0.1, 0.05],
      pelvis: [23, 5, 0],
      chest: [8, 5, 2],
      head: [4, 3, 5],
      right: [0.05, 0.4, 0, -5, 0],
      at: [-0.019, -0.076, 0.473],
      way: [-24.7, 13.2],
      grip: [1.132, 0.538],
      fists: [40.1, -13.9],
    }),
  ],
  [
    3.3,
    guard({
      hips: [-0.03, -0.08, -0.02],
      head: [1, 5, 3],
      right: [0.05, 0.28, 0.05, -4, 5],
      at: [-0.013, -0.065, 0.471],
      way: [-26.2, 15.8],
      grip: [1.137, 0.518],
      fists: [54.3, -13.9],
    }),
  ],
  [3.8, STAND],
];

/** His men: each brings his point down as he stops, and shifts his feet under it. */
export const LEVEL: Keys = [
  [0, STAND],
  [
    0.35,
    guard({
      hips: [-0.03, -0.1, -0.05],
      pelvis: [20, -1, 1],
      chest: [5, -1, 2],
      left: [-0.07, -0.2, 0, 33, -4],
      at: [0.047, 0.024, 0.473],
      way: [-36.2, 26.9],
      grip: [1.107, 0.559],
      fists: [54.2, -15.1],
    }),
  ],
  [
    0.85,
    guard({
      hips: [0, -0.12, 0.03],
      pelvis: [24, 7, 0],
      chest: [8, 8, 3],
      head: [-2, 8, -3],
      at: [-0.036, -0.096, 0.489],
      way: [-21.3, 10.7],
      grip: [1.108, 0.517],
      fists: [36.5, -12.1],
    }),
  ],
  [
    1.7,
    guard({
      hips: [-0.02, -0.09, 0],
      head: [2, 4, 4],
      at: [-0.043, -0.08, 0.504],
      way: [-25.5, 14.1],
      grip: [1.092, 0.524],
      fists: [41.8, -5.1],
    }),
  ],
  [2.6, STAND],
];
