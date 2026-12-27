// The stab's view (beats.ts): the eye's place, its look and its lens, and each blow's throw.
import type { Move } from '../../types';
import { OUT, PULL, STAB, THROUGH, WHIP, WIND } from './beats';

/** To a taller head from the stab to the wrench. */
export const FOLLOW: Move['follow'] = [
  [8, [0]],
  [WIND, [1]],
  [WHIP, [1]],
  [112, [0]],
];

/** Before a Hunter, whose helmet's crown stays in the picture, his temples within the arm's reach from outside. */
export const TALLER: Move['taller'] = { eye: [0, 0.01, 0.1], hips: [0, 0.049, 0.09] };

export const VIEW: Move['view'] = {
  eye: [
    [0, [0, -1.35, 1.6]],
    [7, [0.03, -1.1, 1.53]],
    [14, [0.05, -0.88, 1.51]],
    [WIND, [0.07, -0.79, 1.54]],
    [STAB, [-0.126, -0.568, 1.5], true],
    [39, [-0.124, -0.538, 1.48]],
    [52, [-0.144, -0.518, 1.49]],
    [66, [-0.124, -0.548, 1.47]],
    [PULL, [-0.144, -0.518, 1.48]],
    [WHIP, [0.03, -0.74, 1.52]],
    [97, [0.05, -0.82, 1.55]],
    [120, [0, -0.85, 1.6]],
  ],
  look: [
    [0, [0, -4, 0]],
    [7, [-2, -13, 2]],
    [15, [2, -17, 3]],
    [WIND, [-3, -12, 5]],
    [STAB, [-2, -12, -4], true],
    [40, [-11, -14, -2]],
    [54, [-6, -11, 1]],
    [67, [-10, -13, -1]],
    [PULL, [-8, -11, -3]],
    [WHIP, [-7, -12, 5], true],
    [96, [2, -15, 3]],
    [108, [20, -28, -1]],
    [121, [30, -36, 0]],
    [134, [0, -14, 0]],
  ],
  lean: [
    [WIND, [0, 0, 0]],
    [STAB, [0.143, 0.115, 0.06]],
    [PULL, [0.143, 0.115, 0.06]],
    [OUT, [0.1, 0.05, 0.04]],
    [92, [0, 0, 0]],
  ],
  lens: [
    [0, [0]],
    [12, [8]],
    [WIND, [5]],
    [STAB, [2], true],
    [42, [0]],
    [PULL, [-4]],
    [WHIP, [4], true],
    [104, [-2]],
    [124, [0]],
  ],
  knocks: [
    { at: 13, over: 10, beats: 1, throw: [0, -1.2, 0.8, 0] },
    { at: STAB, over: 14, beats: 1.7, throw: [3, -1.5, -4, -3] },
    { at: THROUGH + 14, over: 12, beats: 1.2, throw: [-0.9, 0.7, 1.2, 0] },
    { at: 63, over: 11, beats: 1.4, throw: [1.1, -0.8, -1, 0] },
    { at: WHIP - 3, over: 14, beats: 1.5, throw: [-3.5, 1, 4, 2] },
  ],
};
