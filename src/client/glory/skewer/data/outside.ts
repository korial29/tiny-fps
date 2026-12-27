// The killer's body in the run-through as the others see it (beats.ts): his pelvis over his feet,
// lunged low behind the hilt, then back over the left leg as the right comes up.
import type { Move } from '../../types';
import { BOOT, COCK, LIFT, OFF, OUT, POINT, STAB } from './beats';

export const OUTSIDE: Move['outside'] = {
  hips: [
    [0, [0, -1.75, 0.92]],
    [7, [0.02, -1.54, 0.86]],
    [14, [0.05, -1.36, 0.82]],
    [COCK, [0.06, -1.3, 0.78]],
    [POINT, [0.05, -1.1, 0.75]],
    [STAB, [0.0, -0.97, 0.69], true],
    [41, [0.01, -0.94, 0.66]],
    [53, [-0.01, -0.96, 0.685]],
    [63, [0.015, -0.93, 0.665]],
    [LIFT, [-0.04, -0.892, 0.722]],
    [BOOT, [-0.13, -0.9, 0.758]],
    [OFF + 2, [-0.209, -0.806, 0.772]],
    [OUT + 2, [0, -0.98, 0.82]],
    [108, [0.02, -1.14, 0.87]],
    [122, [0, -1.3, 0.91]],
  ],
};
