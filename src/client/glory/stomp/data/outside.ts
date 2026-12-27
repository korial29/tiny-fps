// The killer's body in the stomp as the others see it (beats.ts): his pelvis over the foot he stands
// on, down behind the sweep and behind the boot.
import type { Move } from '../../types';
import { FLOOR, HIGH, LAND, OFF, SWEEP } from './beats';

export const OUTSIDE: Move['outside'] = {
  hips: [
    [0, [0, -1.45, 0.92]],
    [6, [0, -1.17, 0.86]],
    [12, [-0.04, -0.82, 0.91]],
    [17, [-0.08, -0.74, 0.88]],
    [SWEEP, [-0.06, -0.8, 0.86], true],
    [26, [-0.06, -0.83, 0.83]],
    [33, [0.02, -0.84, 0.77]],
    [41, [0.05, -0.88, 0.8]],
    [49, [0.05, -0.91, 0.84]],
    [57, [-0.02, -0.89, 0.87]],
    [66, [-0.12, -0.86, 0.9]],
    [HIGH - 2, [-0.14, -0.85, 0.91]],
    [81, [-0.11, -0.82, 0.9]],
    [LAND, [0.05, -0.68, 0.81], true],
    [FLOOR + 2, [0.1, -0.65, 0.76]],
    [OFF - 3, [0.07, -0.67, 0.8]],
    [111, [-0.02, -0.79, 0.88]],
    [122, [0, -0.85, 0.91]],
  ],
};
