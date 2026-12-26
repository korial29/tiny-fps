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
