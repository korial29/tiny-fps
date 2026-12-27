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
  [THROUGH + 8, [0]],
];

/**
 * One hand on the hilt, the edge to him. It rises to his throat from under the arm that holds him, point
 * first: swept across, the blade would go through that arm. Keys from COMES to THROUGH found together with
 * the elbow's (ELBOW_R) for wrists in range, the blade 4 cm off his own arm and off the foe's chest.
 */
export const SWORD: Move['steel'] = {
  ...KINS,
  drag: [
    [COMES, [-0.135, 0.03, -0.035, 40, 14]],
    [60, [-0.065, -0.035, 0, 51, 23]],
    [LAID, [-0.037, -0.08, -0.017, 50.5, 7]],
    [71, [-0.023, -0.09, 0.008, 43.75, 8]],
    [77, [-0.032, -0.08, 0.018, 46.75, 7]],
    [DRAW, [-0.051, -0.089, -0.003, 49.75, 5]],
    [THROUGH, [0, 0.045, 0.005, 44, 16], true],
    [THROUGH + 6, [0.2, 0.15, -0.13, 18, 16]],
  ],
  tip: [
    [COMES, [0.25]],
    [59, [0.32]],
    [LAID + 1, [0.462]],
    [73, [0.442]],
    [DRAW, [0.502]],
    [THROUGH, [0.3], true],
    [THROUGH + 6, [0.1]],
  ],
  on: [
    [COMES - 5, [0]],
    [COMES + 4, [1]],
    [THROUGH + 1, [1]],
    [THROUGH + 6, [0]],
  ],
};
/** The right elbow, in both views, by the weapon. */
export const ELBOW_R: Record<'katana' | 'claws', Track> = {
  katana: [
    [0, [0.6, -0.3, -1]],
    [13, [0.6, -1, 0.1]],
    [26, [0.5, -1, 0]],
    [39, [0.55, -0.9, -0.1]],
    [48, [0.7, -0.35, -0.35]],
    [COMES, [0.6, -0.3, -0.412]],
    [LAID, [1.05, -0.75, -0.2]],
    [DRAW, [0.15, -0.7, -0.65]],
    [THROUGH + 3, [0.5, -1.2, -0.3]],
    [103, [0.3, -1.8, -1.6]],
    [DROP + 3, [0.5, -1, -1.2]],
  ],
  claws: [
    [0, [0.6, -0.3, -1]],
    [13, [0.6, -1, 0.1]],
    [26, [0.5, -1, 0]],
    [46, [0.6, -1, -0.2]],
    [COMES, [1.237, -0.2, -0.7]],
    [LAID, [0.7, 0.1, -0.9]],
    [DRAW, [1.332, -0.05, -0.887]],
    [THROUGH + 3, [1.1, -0.5, 0.45]],
    [103, [1, -1, -0.85]],
    [DROP + 3, [0.5, -1, -1.2]],
  ],
};
export const HILT: Move['hilt'] = {
  at: [
    [0, [0.16, -1.42, 1.08]],
    [7, [0.24, -1.2, 1]],
    [15, [0.36, -0.6, 0.98]],
    [26, [0.43, -0.4, 0.98]],
    [36, [0.42, -0.36, 1.01]],
    [46, [0.44, -0.27, 0.97]],
    [COMES, [0.57, -0.35, 1.51]],
    [LAID, [0.45, -0.4, 1.4]],
    [THROUGH, [0.5, -0.48, 1.4], true],
    [THROUGH + 5, [0.45, -0.63, 1.26], true],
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
    [46, [2, 1]],
    [COMES, [46.5, 48]],
    [LAID, [58, 4]],
    [THROUGH, [44, 6], true],
    [THROUGH + 5, [-18, 28], true],
    [100, [-34, 17]],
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
    [COMES, [0.17, -0.33, -0.155, 26, 26]],
    [LAID, [0.048, -0.114, -0.02, 42.5, 6]],
    [71, [0.068, -0.124, -0.019, 41.5, 7]],
    [77, [0.048, -0.146, -0.031, 43.5, 5]],
    [DRAW, [0.004, -0.077, -0.005, 41, 15.5]],
    [THROUGH, [0.07, 0.016, -0.025, 36, 11], true],
    [THROUGH + 8, [0.2, -0.01, 0, 26, 10]],
  ],
  tip: [
    [COMES, [0.06]],
    [LAID, [0.115]],
    [73, [0.095]],
    [DRAW, [0.136]],
    [THROUGH, [0.06], true],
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
