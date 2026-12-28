// The crush's view (beats.ts): the eye's place, its look and its lens, and each blow's throw.
import type { Move } from '../../types';
import { CLAP, CLASP, GATHER, HOLD, MEET, ONE, PRESS, THREE, TWO } from './beats';

/** To a Hunter's taller head from the clap until the palms are apart. */
export const FOLLOW: Move['follow'] = [
  [4, [0]],
  [CLAP, [1]],
  [96, [1]],
  [122, [0]],
];

export const VIEW: Move['view'] = {
  eye: [
    [0, [0, -1.35, 1.6]],
    [5, [0.03, -1.12, 1.54]],
    [10, [0.03, -0.81, 1.58]],
    [CLASP, [0, -0.74, 1.58], true],
    [HOLD, [-0.02, -0.77, 1.47]],
    [ONE, [0.015, -0.75, 1.455]],
    [43, [0.03, -0.775, 1.475]],
    [TWO, [-0.01, -0.745, 1.445]],
    [59, [-0.03, -0.765, 1.465]],
    [THREE, [0.01, -0.735, 1.435]],
    [GATHER, [0.03, -0.77, 1.41]],
    [PRESS, [-0.01, -0.72, 1.45], true],
    [MEET, [-0.01, -0.735, 1.44]],
    [102, [0.02, -0.77, 1.48]],
    [122, [0, -0.85, 1.6]],
  ],
  look: [
    [0, [0, -4, 0]],
    [6, [-2, -9, 2]],
    [CLAP, [2, -8, 3], true],
    [17, [-1, -13, -3]],
    [HOLD + 1, [-2, -21, -2]],
    [ONE, [2, -20, 3]],
    [44, [3, -22, 1]],
    [TWO + 1, [-1, -20, -4]],
    [60, [-3, -23, -1]],
    [THREE + 1, [1, -21, 4]],
    [GATHER, [3, -18, 5]],
    [PRESS + 1, [-2, -21, -4], true],
    [94, [-1, -23, -2]],
    [104, [2, -34, 1]],
    [113, [4, -38, 2]],
    [130, [0, -8, 0]],
  ],
  lens: [
    [0, [0]],
    [9, [8]],
    [CLASP + 1, [0], true],
    [HOLD, [-6]],
    [ONE, [-10]],
    [43, [-8]],
    [TWO, [-13]],
    [58, [-11]],
    [THREE + 2, [-16]],
    [GATHER, [-12]],
    [PRESS, [-19], true],
    [MEET, [-6], true],
    [104, [-2]],
    [124, [0]],
  ],
  // Close behind his hands, for the elbows to stand out on both sides.
  lean: [
    [6, [0, 0, 0]],
    [CLASP, [0, 0.08, 0]],
    [HOLD, [0, 0.07, -0.01]],
    [GATHER, [0, 0.05, -0.02]],
    [PRESS, [0, 0.08, 0], true],
    [MEET, [0, 0.07, 0]],
    [106, [0, 0, 0]],
  ],
  knocks: [
    { at: CLAP, over: 9, beats: 1.4, throw: [-1.4, -1.6, -1.6, -1] },
    { at: CLASP, over: 11, beats: 1.5, throw: [1.8, -2, 2, -2] },
    { at: ONE, over: 8, beats: 1.3, throw: [0.5, -0.7, 0.8, -0.5] },
    { at: TWO + 1, over: 9, beats: 1.6, throw: [-0.6, -0.8, -1, -0.6] },
    { at: THREE, over: 10, beats: 1.4, throw: [0.7, -1, 1.1, -0.8] },
    { at: 88, over: 17, beats: 2, throw: [-1.6, -4.5, 3.4, 5] },
  ],
};
