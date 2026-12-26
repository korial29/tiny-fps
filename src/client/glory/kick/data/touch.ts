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
      [30, [0]],
      [BOOT, [1], true],
      [39, [0.9]],
      [43, [0]],
    ],
  },
  // The hand on the back of his neck, hauling him up, let go of as the hook comes.
  {
    limb: J.ARM_L,
    joint: J.NECK,
    off: [-0.1, -0.06, 0.12],
    on: [
      [52, [0]],
      [59, [1]],
      [77, [1]],
      [83, [0.75]],
      [87, [0]],
    ],
  },
  // The knuckles on his cheek, then through his head.
  {
    limb: J.ARM_R,
    joint: J.HEAD,
    off: [0.12, -0.13, 0.06],
    on: [
      [82, [0]],
      [FIST, [1], true],
      [90, [0]],
    ],
  },
];

/** A fist but for the hand that opens to take him by the neck. */
export const CURLS: Move['curls'] = [
  [0, [0.8, 0.9]],
  [14, [1, 1]],
  [48, [0.9, 0.9]],
  [55, [0.2, 0.85]],
  [60, [0.65, 0.9]],
  [82, [0.7, 1]],
  [88, [0.3, 1]],
  [104, [0.7, 0.9]],
  [120, [0.9, 0.9]],
];

export const CUES: Move['cues'] = [
  [2, SOUND.GRUNT, 0, 0.45, 1.2],
  [3, SOUND.JUMP, 0, 0.7, 0.9],
  [19, SOUND.LAND, 0, 0.9, 1],
  [22, SOUND.STEP, 0, 0.7, 1],
  [30, SOUND.GRUNT, 0, 0.7, 1],
  [31, SOUND.SWISH, 0, 0.7, 0.9],
  [BOOT, SOUND.TACKLE, 1, 1.5, 0.55],
  [37, SOUND.PAIN, 1, 0.9, 0.85, 0, 0, true],
  // His hands and knees on the roof, the boot down beside them.
  [46, SOUND.THUD, 1, 0.8, 1.5],
  [DOWN, SOUND.LAND, 0, 0.8, 0.85],
  [51, SOUND.EXHALE, 1, 0.5, 1.5, 21, 72],
  [61, SOUND.INHALE, 1, 0.45, 1.6],
  [59, SOUND.GRAB, 1, 0.8, 1],
  [66, SOUND.GRUNT, 0, 0.6, 1.1],
  [76, SOUND.INHALE, 0, 0.5, 1.2],
  [82, SOUND.GRUNT, 0, 0.9, 0.9],
  [83, SOUND.SWISH, 0, 0.9, 0.7],
];

export const AFTER: Move['after'] = [
  [0, SOUND.SMASH, 1, 1.5, 1],
  [0, SOUND.TACKLE, 1, 1.1, 0.45],
  // His back on the roof (tick 114), then his arms.
  [0.43, SOUND.THUD, 1, 1, 1.1],
  [0.5, SOUND.THUD, 1, 0.35, 1.7],
];
