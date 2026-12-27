// The stomp's view (beats.ts): the eye's place, its look and its lens, and each blow's throw.
import type { Move } from '../../types';
import { FLOOR, GRAB, HIGH, HIPS, LAND, OFF, SKULL, SWEEP } from './beats';

/** To a Hunter's longer body from the grab until the boot is off him. */
export const FOLLOW: Move['follow'] = [
  [4, [0]],
  [GRAB, [1]],
  [OFF, [1]],
  [122, [0]],
];

export const VIEW: Move['view'] = {
  eye: [
    [0, [0, -1.35, 1.6]],
    [5, [-0.02, -1.1, 1.53]],
    [10, [-0.02, -0.79, 1.57]],
    [14, [-0.03, -0.67, 1.56]],
    [SWEEP, [-0.01, -0.585, 1.5]],
    [27, [0.11, -0.56, 1.34]],
    [HIPS, [0.1, -0.78, 1.24]],
    [45, [0.09, -0.8, 1.22]],
    [57, [0.05, -0.83, 1.28]],
    [68, [-0.13, -0.82, 1.45]],
    [HIGH, [-0.21, -0.8, 1.49]],
    [82, [-0.18, -0.77, 1.45]],
    [LAND, [-0.09, -0.7, 1.3]],
    [FLOOR + 2, [-0.02, -0.66, 1.18]],
    [100, [0, -0.67, 1.23]],
    [110, [0.04, -0.78, 1.44]],
    [122, [0, -0.85, 1.6]],
  ],
  look: [
    [0, [0, -4, 0]],
    [6, [2, -12, -2]],
    [GRAB, [-1, -18, -2], true],
    [15, [-3, -26, 2]],
    [SWEEP, [-6, -42, 6], true],
    [24, [-8, -47, 6]],
    [30, [-10, -47, 4]],
    [HIPS + 1, [-6, -56, 2], true],
    [47, [2, -56, -3]],
    [58, [-3, -54, 2]],
    [69, [-8, -53, -3]],
    [HIGH, [-17, -52, -5]],
    [LAND, [-18, -60, 4], true],
    [96, [-9, -59, 3]],
    [105, [0, -52, 0]],
    [116, [3, -36, -1]],
    [130, [0, -8, 0]],
  ],
  lens: [
    [0, [0]],
    [10, [7]],
    [GRAB + 1, [-3], true],
    [SWEEP, [14]],
    [25, [10]],
    [HIPS, [-6]],
    [52, [-12]],
    [HIGH, [-8]],
    [LAND, [-29], true],
    [98, [-20]],
    [110, [-6]],
    [124, [0]],
  ],
  knocks: [
    { at: 11, over: 9, beats: 1, throw: [0, -1.2, 0.8, 0] },
    { at: GRAB, over: 10, beats: 1.4, throw: [1, -2, -1.4, -2] },
    { at: SWEEP, over: 13, beats: 1.5, throw: [2, 1, -3, -1.5] },
    { at: HIPS, over: 11, beats: 1.4, throw: [-0.8, -2.6, 1.4, 0] },
    { at: SKULL, over: 9, beats: 1.2, throw: [0.4, -0.9, -0.6, 0] },
    { at: LAND, over: 17, beats: 2, throw: [1.5, -5, 3, -5] },
  ],
};
