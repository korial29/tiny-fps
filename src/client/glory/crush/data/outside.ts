// The killer's body in the crush as the others see it (beats.ts): his pelvis over his feet, sunk
// behind the squeeze. His hands are on the foe either way (touch.ts).
import type { Move } from '../../types';
import { CLASP, GATHER, HOLD, MEET, ONE, PRESS, THREE, TWO } from './beats';

export const OUTSIDE: Move['outside'] = {
  hips: [
    [0, [0, -1.45, 0.92]],
    [6, [0.02, -1.18, 0.86]],
    [CLASP, [0.02, -0.93, 0.9], true],
    [HOLD, [-0.1, -0.99, 0.75]],
    [ONE, [0.05, -0.96, 0.73]],
    [43, [0.09, -1.02, 0.76]],
    [TWO, [0.03, -1, 0.73]],
    [59, [-0.08, -1.05, 0.75]],
    [THREE, [-0.04, -1.02, 0.73]],
    [GATHER, [0.13, -1.09, 0.73]],
    [PRESS, [-0.04, -0.96, 0.75], true],
    [MEET + 2, [-0.07, -0.99, 0.74]],
    [104, [0.03, -0.92, 0.85]],
    [122, [0, -0.85, 0.91]],
  ],
};
