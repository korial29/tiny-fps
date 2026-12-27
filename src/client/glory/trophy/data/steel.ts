// The right arm of the trophy and its steel (beats.ts), each weapon's own: down by his side while the
// left hauls, then flat on the foe's throat, and drawn through his neck to the killer's right.
import { JOINT as J } from '../../../rig';
import type { Move, Spot, Steel, Track } from '../../types';
import { COMES, DRAW, DROP, LAID, LOWER, THROUGH } from './beats';

/** Where the neck is cut, in its own frame (cut() in skin.ts). */
const ON: Spot = [1, 0, 0];
const KINS: Pick<Steel, 'joint' | 'at' | 'way'> = {
  joint: J.NECK,
  at: { man: [0, 0.035, 0], hunter: [-0.009, 0.151, -0.052], xeno: [0, 0.088, -0.023] },
  way: { man: ON, hunter: ON, xeno: ON },
};
const HELD: Track = [
  [COMES + 1, [0]],
  [LAID - 2, [1]],
  [THROUGH + 1, [1]],
  [THROUGH + 6, [0]],
];

/** One hand on the hilt, the edge to him. */
export const SWORD: Move['steel'] = {
  ...KINS,
  drag: [
    [COMES, [0, -0.3, -0.12, 62, 6]],
    [LAID, [0, -0.074, -0.01, 74, 2]],
    [71, [0.01, -0.09, -0.015, 73, 3]],
    [77, [0, -0.08, -0.005, 75, 1]],
    [DRAW, [0, -0.074, -0.01, 76, 2]],
    [THROUGH, [0.02, 0.06, 0.01, 48, 4], true],
    [THROUGH + 6, [0.2, 0.05, 0.02, 10, 8]],
  ],
  tip: [
    [COMES, [0.6]],
    [LAID, [0.64]],
    [73, [0.62]],
    [DRAW, [0.66]],
    [THROUGH, [0.3], true],
    [THROUGH + 6, [0.1]],
  ],
  on: HELD,
};
export const HILT: Move['hilt'] = {
  at: [
    [0, [0.16, -1.42, 1.08]],
    [7, [0.24, -1.2, 1.0]],
    [15, [0.36, -0.6, 0.98]],
    [26, [0.43, -0.4, 0.98]],
    [36, [0.42, -0.36, 1.01]],
    [46, [0.44, -0.39, 0.97]],
    [COMES, [0.45, -0.42, 1.05]],
    [LAID, [0.4, -0.3, 1.36]],
    [THROUGH, [0.5, -0.48, 1.4], true],
    [THROUGH + 5, [0.6, -0.6, 1.26], true],
    [100, [0.54, -0.44, 1.02]],
    [LOWER, [0.47, -0.41, 0.96]],
    [DROP - 3, [0.34, -0.56, 0.98]],
    [DROP + 9, [0.2, -0.8, 1.08]],
  ],
  aim: [
    [0, [6, 48]],
    [7, [4, 22]],
    [15, [-8, 11]],
    [26, [-14, 14]],
    [36, [-17, 20]],
    [46, [-12, 13]],
    [COMES, [8, 24]],
    [LAID, [72, 4]],
    [THROUGH, [44, 6], true],
    [THROUGH + 5, [-26, 36], true],
    [100, [-26, 25]],
    [LOWER, [-20, 14]],
    [DROP - 3, [-10, 24]],
    [DROP + 9, [2, 46]],
  ],
  left: [
    [2, [1]],
    [10, [0]],
    [134, [0]],
  ],
};

/** The Hunter's, off his wrist: the forearm goes with them, slid out as far as they go. */
export const BLADES: Move['steel'] = {
  ...KINS,
  long: { man: 1.7, hunter: 1.7, xeno: 1.7 },
  // As far round as the arm bends with the forearm in line: the draw carries it across, no turn.
  drag: [
    [COMES, [0.05, -0.3, -0.14, 34, 14]],
    [LAID, [0, -0.074, -0.01, 45, 6]],
    [71, [0.01, -0.09, -0.015, 44, 7]],
    [77, [0, -0.08, -0.005, 46, 5]],
    [DRAW, [0, -0.074, -0.01, 46, 6]],
    [THROUGH, [0.02, 0.05, 0.01, 40, 9], true],
    [THROUGH + 6, [0.2, 0.0, 0.0, 30, 10]],
  ],
  tip: [
    [COMES, [0.06]],
    [LAID, [0.12]],
    [73, [0.1]],
    [DRAW, [0.14]],
    [THROUGH, [0.05], true],
    [THROUGH + 6, [-0.05]],
  ],
  slid: [
    [COMES - 8, [0]],
    [COMES - 2, [1], true],
    [LOWER, [1]],
    [LOWER + 6, [0]],
  ],
  on: HELD,
};
