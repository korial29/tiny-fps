// The trophy's view (beats.ts): the eye's place, its look and its lens, and each blow's throw.
import type { Move } from '../../types';
import { COMES, DRAW, DROP, GRAB, LAID, LOWER, THROUGH, UP } from './beats';

/** To a taller head from the grab until it is lowered. */
export const FOLLOW: Move['follow'] = [
  [8, [0]],
  [GRAB - 2, [1]],
  [LOWER, [1]],
  [DROP + 4, [0]],
];

/** Before a Hunter, whose helmet fills more of the picture: the lens takes it in, as the arms hang from the eye. */
export const TALLER: Move['taller'] = {
  eye: [0, 0.07, 0.03],
  hips: [0, -0.03, 0.125],
  look: [0, 6.5, 0],
  lens: 11,
};

export const viewFrom = (near: number): Move['view'] => ({
  eye: [
    [0, [0, -0.3 - near, 1.595]],
    [7, [-0.02, -0.13 - near, 1.55]],
    [15, [0.02, -0.91, 1.52]],
    [GRAB - 3, [0.05, -0.74, 1.54]],
    [GRAB + 1, [0.06, -0.62, 1.54], true],
    [33, [0.05, -0.61, 1.605]],
    [UP + 3, [0.04, -0.6, 1.615]],
    [COMES, [0.06, -0.59, 1.62]],
    [LAID, [0.03, -0.53, 1.615]],
    [75, [0.045, -0.54, 1.62]],
    [DRAW, [0.03, -0.52, 1.615]],
    [THROUGH + 3, [0.05, -0.55, 1.63], true],
    [98, [0.04, -0.55, 1.625]],
    [LOWER, [0.03, -0.57, 1.625]],
    [DROP, [0.02, -0.42 - 0.35 * near, 1.55]],
    [134, [0, -near, 1.6]],
  ],
  look: [
    [0, [0, -4, 0]],
    [7, [-2, -12, 2]],
    [15, [1, -13, -2]],
    [GRAB - 4, [3, -9, -3]],
    [GRAB + 1, [5, -5, 4], true],
    [34, [2, -3, 1]],
    [UP + 4, [4, -6, -2]],
    [COMES, [2, -3, 1]],
    [LAID, [0, -3, -2]],
    [76, [2, -2, 1]],
    [DRAW, [0, -3, -2]],
    [THROUGH + 3, [5, 1, 3], true],
    [99, [7, 1, 0]],
    [LOWER, [6, -1.5, 1]],
    [DROP - 2, [10, -22, -1]],
    [130, [2, -20, 0]],
    [142, [0, -8, 0]],
  ],
  lens: [
    [0, [0]],
    [12, [7]],
    [GRAB, [3]],
    [UP, [-1]],
    [COMES, [0]],
    [LAID + 3, [-6]],
    [DRAW, [-11.5]],
    [THROUGH + 2, [-1], true],
    [100, [-7]],
    [DROP, [0]],
  ],
  // The left shoulder forward behind the hand that has him.
  lean: [
    [GRAB - 6, [0, 0, 0]],
    [GRAB + 1, [-0.05, 0.08, 0.06]],
    [COMES, [-0.05, 0.08, 0.06]],
    [LAID, [-0.05, 0.12, 0.07]],
    [DRAW, [-0.05, 0.12, 0.07]],
    [LOWER, [-0.05, 0.08, 0.04]],
    [DROP, [-0.03, 0.13, -0.05]],
    [DROP + 9, [0, 0, 0]],
  ],
  knocks: [
    { at: 13, over: 10, beats: 1, throw: [0, -1.2, 0.8, 0] },
    { at: GRAB, over: 13, beats: 1.6, throw: [3, -1.2, -3, -2] },
    { at: UP - 6, over: 12, beats: 1.2, throw: [0.7, 1.4, 1, 0] },
    { at: 49, over: 11, beats: 1.4, throw: [-0.9, -0.7, -1, 0] },
    { at: LAID, over: 9, beats: 1.3, throw: [-0.5, -0.8, 0.8, 0] },
    { at: DRAW + 3, over: 14, beats: 1.5, throw: [-3.2, 1, 3.6, 2] },
  ],
});
