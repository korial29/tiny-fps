// The killer's body in the trophy as the others see it (beats.ts): his pelvis over his feet, sunk to
// take the weight and driven up with the haul, turned back behind the draw.
import type { Move } from '../../types';
import { COMES, DRAW, DROP, GRAB, LAID, LOWER, THROUGH, UP } from './beats';

/** `back`: how much farther off the foe while he holds him, metres, for an arm with its blade in line. */
export const outsideFrom = (near: number, back = 0): Move['outside'] => ({
  hips: [
    [0, [0, -0.5 - near, 0.92]],
    [6, [-0.02, -0.3 - near, 0.87]],
    [14, [0.02, -0.82 - back / 2, 0.85]],
    [GRAB - 4, [0.05, -0.74 - 1.2 * back, 0.82]],
    [GRAB + 1, [-0.02, -0.6 - 1.7 * back, 0.82], true],
    [UP, [0.0, -0.6 - back, 0.88]],
    [50, [0.02, -0.62 - back, 0.865]],
    [COMES + 2, [0.0, -0.7 - back, 0.88]],
    [LAID, [-0.02, -0.66 - back, 0.865]],
    [76, [-0.005, -0.67 - back, 0.875]],
    [DRAW, [-0.02, -0.655 - back, 0.865]],
    [THROUGH + 3, [0.03, -0.62 - back / 2, 0.86], true],
    [98, [0.02, -0.63, 0.88]],
    [LOWER, [0.03, -0.64, 0.87]],
    [DROP, [0.02, -0.42 - 0.35 * near, 0.83]],
    [134, [0, -near, 0.91]],
  ],
});
