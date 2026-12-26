// Where the kick meets the foe, the killer's hands, and its sounds (beats.ts).
import { JOINT as J } from '../../../rig';
import { SOUND } from '../../../sfx/sounds';
import type { Move, Touch } from '../../types';
import { BOOT, DOWN, FIST } from './beats';

export const TOUCHES: readonly Touch[] = [
  // The boot's sole on the belly, and held there as he folds over it.
  {
    limb: J.THIGH_L,
    joint: J.SPINE,
    off: [0, -0.26, -0.06],
    on: [
      [19, [0]],
      [BOOT, [1], true],
      [26, [0.9]],
      [29, [0]],
    ],
  },
  // The hand on the back of his neck, hauling him up, let go of as the hook comes.
  {
    limb: J.ARM_L,
    joint: J.NECK,
    off: [-0.1, -0.06, 0.12],
    on: [
      [37, [0]],
      [43, [1]],
      [72, [1]],
      [82, [0.75]],
      [87, [0]],
    ],
  },
  // The knuckles on his cheek, then through his head.
  {
    limb: J.ARM_R,
    joint: J.HEAD,
    off: [0.12, -0.13, 0.06],
    on: [
      [80, [0]],
      [FIST, [1], true],
      [90, [0]],
    ],
  },
];

/**
 * Seen from his eyes alone (the user, 2026-12-26: the blood was weak): spat out as the boot lands,
 * a dense burst that goes with the fist, across and at the lens, then his neck in three beats, each
 * weaker. 150 drops at once at most: the burst the others see has 140.
 */
export const SPURTS: Move['spurts'] = [
  {
    at: BOOT + 1,
    over: 3,
    drops: 18,
    joint: J.HEAD,
    path: [
      [0, -0.12, 0.03],
      [0.02, -0.16, -0.02],
    ],
    way: [0.1, -1.5, -0.2],
    scatter: 0.7,
    near: [0.1, 0.26],
  },
  {
    at: 88,
    over: 3,
    drops: 150,
    path: [
      [0.16, -0.12, 1.33],
      [-0.26, -0.4, 1.2],
    ],
    way: [-1.1, -0.45, -0.1],
    scatter: 0.75,
    near: [0.14, 0.46],
  },
  {
    at: 91,
    over: 4,
    drops: 18,
    joint: J.NECK,
    path: [
      [0, 0, 0.06],
      [0, 0, 0.06],
    ],
    way: [0.3, -0.5, 2.6],
    scatter: 0.45,
    near: [0.2, 0.45],
  },
  {
    at: 99,
    over: 5,
    drops: 14,
    joint: J.NECK,
    path: [
      [0, 0, 0.06],
      [0, 0, 0.06],
    ],
    way: [-0.2, 0.3, 2.1],
    scatter: 0.4,
    near: [0.2, 0.45],
  },
  {
    at: 109,
    over: 6,
    drops: 9,
    joint: J.NECK,
    path: [
      [0, 0, 0.05],
      [0, 0, 0.05],
    ],
    way: [0.2, 0.7, 1.1],
    scatter: 0.35,
    near: [0.2, 0.45],
  },
];

/** A fist but for the hand that opens to take him by the neck. */
export const CURLS: Move['curls'] = [
  [0, [0.8, 0.9]],
  [9, [1, 1]],
  [34, [0.9, 0.9]],
  [40, [0.2, 0.85]],
  [46, [0.65, 0.9]],
  [80, [0.7, 1]],
  [88, [0.3, 1]],
  [104, [0.7, 0.9]],
  [120, [0.9, 0.9]],
];

export const CUES: Move['cues'] = [
  [2, SOUND.GRUNT, 0, 0.45, 1.2],
  [3, SOUND.JUMP, 0, 0.7, 0.9],
  [14, SOUND.LAND, 0, 0.9, 1],
  [17, SOUND.GRUNT, 0, 0.7, 1],
  [18, SOUND.SWISH, 0, 0.7, 0.9],
  [BOOT, SOUND.TACKLE, 1, 1.5, 0.55],
  [BOOT + 1, SOUND.PAIN, 1, 0.9, 0.85, 0, 0, true],
  // His hands and knees on the roof, the boot down beside them.
  [32, SOUND.THUD, 1, 0.8, 1.5],
  [DOWN, SOUND.LAND, 0, 0.8, 0.85],
  [36, SOUND.EXHALE, 1, 0.5, 1.5, 21, 62],
  [43, SOUND.GRAB, 1, 0.8, 1],
  [46, SOUND.INHALE, 1, 0.45, 1.6],
  [60, SOUND.GRUNT, 0, 0.6, 1.1],
  [72, SOUND.INHALE, 0, 0.5, 1.2],
  [81, SOUND.GRUNT, 0, 0.9, 0.9],
  [82, SOUND.SWISH, 0, 0.9, 0.7],
];

export const AFTER: Move['after'] = [
  [0, SOUND.SMASH, 1, 1.5, 1],
  [0, SOUND.TACKLE, 1, 1.1, 0.45],
  // His back on the roof (tick 114), then his arms.
  [0.43, SOUND.THUD, 1, 1, 1.1],
  [0.5, SOUND.THUD, 1, 0.35, 1.7],
];
