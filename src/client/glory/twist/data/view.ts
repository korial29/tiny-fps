// The twist's view (beats.ts): the eye's place, its look and its lens, and each blow's throw.
import type { Move } from '../../types';
import { CLASP, GRAB, LET, SHOVE, SNAP, WIND } from './beats';

/** To a Hunter's taller head from the grab to the shove. */
export const FOLLOW: Move['follow'] = [
  [4, [0]],
  [GRAB, [1]],
  [LET, [1]],
  [122, [0]],
];

export const VIEW: Move['view'] = {
  eye: [
    [0, [0, -1.35, 1.6]],
    [6, [-0.02, -1.14, 1.53]],
    [12, [-0.03, -0.92, 1.58]],
    [GRAB, [-0.01, -0.785, 1.63], true],
    [27, [0.03, -0.73, 1.6]],
    [40, [0.04, -0.69, 1.52]],
    [CLASP, [0, -0.74, 1.53]],
    [64, [0.03, -0.73, 1.52]],
    [WIND, [0.07, -0.78, 1.5]],
    [SNAP, [-0.02, -0.74, 1.51], true],
    [95, [-0.01, -0.73, 1.49]],
    [LET, [0, -0.75, 1.49]],
    [SHOVE, [0.02, -0.73, 1.52]],
    [122, [0, -0.85, 1.6]],
  ],
  look: [
    [0, [0, -4, 0]],
    [6, [2, -12, -2]],
    [13, [-1, -22, -3]],
    [GRAB + 1, [0, -44, 2], true],
    [24, [-5, -45, 3]],
    [30, [-17, -30, 4]],
    [41, [-11, -17, -4]],
    [CLASP + 1, [0, -12, -2]],
    [65, [-1, -11, 2]],
    [WIND + 1, [1, -12, 6]],
    [SNAP, [14, -13, -4], true],
    [95, [6, -13, -3]],
    [LET, [1, -14, -1]],
    [112, [-7, -20, 2]],
    [121, [-10, -40, 1]],
    [134, [0, -20, 0]],
  ],
  lens: [
    [0, [0]],
    [11, [7]],
    [GRAB, [-5], true],
    [33, [-4]],
    [CLASP, [-9]],
    [WIND, [-13]],
    [SNAP, [-21], true],
    [LET, [-26]],
    [113, [-8]],
    [128, [0]],
  ],
  knocks: [
    { at: 15, over: 9, beats: 1, throw: [0, -1.2, 0.8, 0] },
    { at: GRAB, over: 12, beats: 1.5, throw: [-1.2, -3, 2, -2] },
    { at: 34, over: 14, beats: 1.3, throw: [2, 0.8, -2, 0] },
    { at: SNAP, over: 15, beats: 1.8, throw: [2, 1.5, 4, -4] },
    { at: SHOVE, over: 12, beats: 1.4, throw: [0.6, -2, -1.2, 1.5] },
  ],
};
