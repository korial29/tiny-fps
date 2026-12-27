// The run-through's view (beats.ts): the eye's place, its look and its lens, and each blow's throw.
import type { Move } from '../../types';
import { BOOT, COCK, LIFT, OFF, OUT, POINT, PUSH, STAB } from './beats';

/** To a taller head from the stab to the boot. */
export const FOLLOW: Move['follow'] = [
  [10, [0]],
  [COCK, [1]],
  [OFF, [1]],
  [104, [0]],
];

/** Before a Hunter, whose belly is higher, and whose helmet and locks fill more of the picture. */
export const TALLER: Move['taller'] = {
  eye: [-0.1, 0.035, -0.055],
  hips: [0, -0.04, 0.08],
  look: [7, 5, 0],
  lens: 9,
};

export const VIEW: Move['view'] = {
  eye: [
    [0, [0, -1.72, 1.6]],
    [8, [0.03, -1.46, 1.54]],
    [14, [0.07, -1.3, 1.47]],
    [COCK, [0.1, -1.18, 1.43]],
    [POINT, [0.12, -0.9, 1.4]],
    [STAB, [0.12, -0.68, 1.4], true],
    [40, [0.14, -0.64, 1.38]],
    [51, [0.11, -0.66, 1.4]],
    [62, [0.13, -0.63, 1.37]],
    [LIFT, [0.1, -0.67, 1.4]],
    [BOOT, [-0.02, -0.82, 1.48]],
    [OFF + 2, [0.01, -0.79, 1.42]],
    [OUT + 2, [0.06, -0.95, 1.5]],
    [108, [0.03, -1.12, 1.55]],
    [122, [0, -1.3, 1.6]],
  ],
  look: [
    [0, [0, -4, 0]],
    [8, [-2, -12, 2]],
    [15, [2, -16, 3]],
    [COCK, [-3, -17, 5]],
    [STAB, [5, -14, -4], true],
    [39, [4, -17, -2]],
    [52, [8, -14, 1]],
    [63, [5, -17, -1]],
    [BOOT - 4, [-2, -19, 2]],
    [PUSH, [0, -17, 3]],
    [OUT, [0, -13, -2], true],
    [104, [2, -15, 1]],
    [114, [1, -19, 0]],
    [125, [0, -16, 0]],
    [134, [0, -10, 0]],
  ],
  // The shoulders down behind the hilt, so that the forearms come up from the bottom of the picture.
  lean: [
    [COCK - 6, [0, 0, 0]],
    [STAB, [-0.1, 0.08, -0.12]],
    [LIFT, [-0.1, 0.08, -0.12]],
    [OFF, [-0.14, 0.13, -0.05]],
    [102, [0, 0, 0]],
  ],
  lens: [
    [0, [0]],
    [12, [8]],
    [COCK, [6]],
    [STAB, [2], true],
    [42, [2]],
    [61, [3]],
    [BOOT - 3, [1]],
    [OFF + 2, [6], true],
    [104, [0]],
  ],
  knocks: [
    { at: 13, over: 10, beats: 1, throw: [0, -1.2, 0.8, 0] },
    { at: STAB, over: 14, beats: 1.7, throw: [-1.5, 3, -3, -3] },
    { at: 45, over: 12, beats: 1.2, throw: [-0.9, 0.7, 1.2, 0] },
    { at: 60, over: 11, beats: 1.4, throw: [0.8, -1, -1, 0] },
    { at: BOOT, over: 9, beats: 1.4, throw: [0.6, 1.6, 2, 1] },
    { at: OFF, over: 14, beats: 1.5, throw: [-1, -2.5, 2.5, 2] },
  ],
};
