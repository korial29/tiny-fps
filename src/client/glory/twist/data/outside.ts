// The killer's body in the twist as the others see it (beats.ts): his pelvis over his feet, low as he
// wrenches, thrown round with the snap. His hands are on the foe either way (touch.ts).
import type { Move } from '../../types';
import { GRAB, LET, SHOVE, SNAP, WIND } from './beats';

export const OUTSIDE: Move['outside'] = {
  hips: [
    [0, [0, -1.45, 0.92]],
    [6, [0, -1.2, 0.85]],
    [12, [0.03, -0.98, 0.92]],
    [GRAB, [-0.02, -0.93, 0.9], true],
    [29, [0.01, -0.94, 0.85]],
    [40, [0.05, -0.97, 0.8]],
    [51, [0.03, -0.96, 0.84]],
    [63, [-0.02, -0.97, 0.82]],
    [WIND, [-0.05, -1.01, 0.8]],
    [SNAP, [0.05, -0.97, 0.85], true],
    [95, [0.05, -0.92, 0.83]],
    [LET, [0.03, -0.92, 0.84]],
    [SHOVE, [0, -0.78, 0.87]],
    [122, [0, -0.85, 0.91]],
  ],
  kneeL: [
    [0, [-0.1, 1, 0.1]],
    [30, [-0.3, 1, 0]],
    [WIND, [-0.25, 1, 0]],
    [90, [-0.7, 1, 0]],
    [102, [-0.35, 1, 0]],
    [120, [-0.1, 1, 0.1]],
  ],
};
