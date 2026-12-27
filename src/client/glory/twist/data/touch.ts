// Where the killer's hands are on the foe in the twist, his blood and the sounds (beats.ts).
import { JOINT as J } from '../../../rig';
import { SOUND } from '../../../sfx/sounds';
import type { Move, Touch } from '../../types';
import { CLASP, GRAB, LET, SEIZE, SHOVE, SNAP, WIND } from './beats';

export const TOUCHES: readonly Touch[] = [
  // The left hand on his right shoulder, dragging it across and round.
  {
    limb: J.ARM_L,
    joint: J.ARM_R,
    off: [
      [SEIZE, [-0.03, -0.14, 0.06]],
      [32, [-0.07, -0.12, 0.02]],
      [40, [-0.1, -0.1, 0.02]],
    ],
    on: [
      [14, [0]],
      [SEIZE, [1], true],
      [37, [1]],
      [44, [0]],
    ],
  },
  // Then on the back of his skull, which it pushes away as the other hauls the jaw round.
  {
    limb: J.ARM_L,
    joint: J.HEAD,
    off: [
      [CLASP, [-0.12, -0.12, 0.1]],
      [64, [-0.11, -0.14, 0.08]],
      [WIND, [-0.1, -0.17, 0.09]],
      [SNAP, [-0.18, -0.03, 0.05], true],
      [92, [-0.17, -0.02, 0.04]],
      [LET, [-0.18, -0.04, 0.03]],
    ],
    on: [
      [44, [0]],
      [CLASP, [1]],
      [LET - 3, [1]],
      [LET + 3, [0]],
    ],
  },
  // The right hand on top of his head, pushing it down; then round onto his jaw.
  {
    limb: J.ARM_R,
    joint: J.HEAD,
    off: [
      [GRAB, [0.03, -0.19, 0.1]],
      [27, [0.05, -0.14, 0.105]],
      [36, [0.04, -0.15, 0.12]],
      [49, [0.14, -0.08, 0.08]],
      [62, [0.15, -0.05, 0.07]],
      [WIND, [0.17, -0.04, 0.07]],
      [SNAP, [0.13, -0.09, 0], true],
      [93, [0.13, -0.07, -0.01]],
      [LET, [0.15, -0.08, -0.02]],
    ],
    on: [
      [10, [0]],
      [GRAB, [1], true],
      [LET - 2, [1]],
      [LET + 4, [0]],
    ],
  },
];

/**
 * Seen from his eyes alone: spat out as he is seized, a dense burst out of the torn neck, up and
 * all round behind the face as it comes to him, then the neck in two beats. 150 drops at once at
 * most, as the kick's.
 */
export const SPURTS: Move['spurts'] = [
  {
    at: SNAP - 1,
    over: 4,
    drops: 125,
    joint: J.NECK,
    path: [
      [-0.2, 0.1, 0.12],
      [0.12, 0.1, 0.16],
    ],
    way: [-0.2, 1.1, 1.3],
    scatter: 2.1,
    near: [0.24, 0.62],
  },
  {
    at: SNAP + 1,
    over: 3,
    drops: 12,
    joint: J.HEAD,
    path: [
      [0.02, -0.12, 0.02],
      [-0.04, -0.13, 0.02],
    ],
    way: [-1.1, -0.5, -0.3],
    scatter: 0.6,
    near: [0.1, 0.22],
  },
  {
    at: 93,
    over: 5,
    drops: 16,
    joint: J.NECK,
    path: [
      [-0.08, 0, 0.02],
      [-0.08, 0, 0.02],
    ],
    way: [-1, 0.5, 0.9],
    scatter: 0.4,
    near: [0.2, 0.45],
  },
  {
    at: SHOVE,
    over: 6,
    drops: 12,
    joint: J.NECK,
    path: [
      [0, 0, 0.02],
      [0, 0, 0.02],
    ],
    way: [0.2, 0.5, 0.9],
    scatter: 0.4,
    near: [0.2, 0.45],
  },
];

/** Open to seize him, closed on him, open again to shove. */
export const CURLS: Move['curls'] = [
  [0, [0.8, 0.9]],
  [8, [0.4, 0.3]],
  [15, [0.12, 0.08]],
  [24, [0.6, 0.45]],
  [39, [0.6, 0.5]],
  [46, [0.34, 0.35]],
  [56, [0.42, 0.45]],
  [WIND, [0.5, 0.55]],
  [98, [0.42, 0.4]],
  [106, [0.1, 0.06]],
  [113, [0.2, 0.15]],
  [128, [0.9, 0.9]],
];

export const CUES: Move['cues'] = [
  [2, SOUND.GRUNT, 0, 0.45, 1.2],
  [3, SOUND.JUMP, 0, 0.7, 0.9],
  [15, SOUND.LAND, 0, 0.9, 1],
  [GRAB, SOUND.GRAB, 1, 1.2, 0.85],
  [SEIZE, SOUND.GRAB, 1, 0.9, 1.05],
  [SEIZE + 1, SOUND.PAIN, 1, 0.8, 0.9, 0, 0, true],
  [28, SOUND.GRUNT, 0, 0.8, 0.95],
  [35, SOUND.STEP, 1, 0.8, 0.9],
  [41, SOUND.STEP, 1, 0.7, 1.05],
  [CLASP - 2, SOUND.GRAB, 1, 0.7, 1.15],
  [54, SOUND.EXHALE, 1, 0.55, 1.5, 17, 72],
  [62, SOUND.INHALE, 1, 0.45, 1.6],
  [68, SOUND.INHALE, 0, 0.5, 1.2],
  [WIND, SOUND.GRUNT, 0, 1, 0.85],
  [WIND + 2, SOUND.SWISH, 0, 0.7, 1.1],
  // The neck: there is no crack of its own; the skull giving in (SMASH) played short and high is the nearest.
  [SNAP, SOUND.SMASH, 1, 1.2, 1.6],
];

export const AFTER: Move['after'] = [
  [0.02, SOUND.EXHALE, 1, 0.5, 0.8],
  // The shove (tick 109), his knees and his chest on the roof (116, 126), then an arm.
  [0.35, SOUND.TACKLE, 1, 0.7, 0.8],
  [0.47, SOUND.THUD, 1, 0.6, 1.5],
  [0.63, SOUND.THUD, 1, 1, 1.05],
  [0.71, SOUND.THUD, 1, 0.35, 1.7],
];
