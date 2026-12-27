// The killer's body in the stab as the others see it (beats.ts): his pelvis over his feet, driven round
// and forward behind the forearm, dropped back as he wrenches. His arm is on the foe either way.
import type { Move } from '../../types';
import { OUT, PULL, STAB, WHIP, WIND } from './beats';

export const OUTSIDE: Move['outside'] = {
  hips: [
    [0, [0, -1.45, 0.92]],
    [6, [0.02, -1.22, 0.87]],
    [14, [0.05, -0.98, 0.86]],
    [WIND, [0.09, -1.02, 0.79]],
    [STAB, [0.221, -0.854, 0.737], true],
    [41, [0.263, -0.812, 0.683]],
    [54, [0.211, -0.832, 0.726]],
    [67, [0.253, -0.827, 0.695]],
    [PULL, [0.26, -0.854, 0.767]],
    [OUT, [0.12, -0.98, 0.72]],
    [WHIP, [0.07, -1.02, 0.79], true],
    [97, [0.06, -0.92, 0.86]],
    [112, [0.02, -0.87, 0.9]],
    [122, [0, -0.85, 0.91]],
  ],
};
