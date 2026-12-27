// Where the killer's hands and boot meet the foe in the stomp, his blood and the sounds (beats.ts).
import { JOINT as J } from '../../../rig';
import { SOUND } from '../../../sfx/sounds';
import type { Move, Touch } from '../../types';
import { FLOOR, GRAB, HIGH, HIPS, LAND, LIFT, OFF, SHOULDER, SKULL, SWEEP, SWEPT } from './beats';

export const TOUCHES: readonly Touch[] = [
  // The left hand on the front of his right shoulder, fingers over the top of it: it throws him over.
  {
    limb: J.ARM_L,
    joint: J.CHEST,
    lay: {
      palm: [[GRAB, [0.17, 0.19, -0.1]]],
      back: [[GRAB, [0.15, 0.25, -1]]],
      // Up, as his shoulder tips away under it.
      finger: [
        [GRAB, [0.4, 1, 0.3]],
        [SWEEP, [1.1, 0.7, 0.3]],
        [26, [1.2, 0.2, 0.2]],
      ],
    },
    on: [
      [7, [0]],
      [GRAB + 1, [1], true],
      [20, [1]],
      [30, [0]],
    ],
  },
  // The right round his left arm, thumb up, fingers behind it: it pulls him down to the floor.
  {
    limb: J.ARM_R,
    joint: J.ARM_L,
    lay: {
      palm: [[GRAB, [-0.06, -0.09, -0.01]]],
      back: [[GRAB, [-0.9, 0.1, -0.4]]],
      finger: [[GRAB, [-0.35, 0.05, 0.9]]],
    },
    on: [
      [6, [0]],
      [GRAB - 1, [1], true],
      [26, [1]],
      [33, [0]],
    ],
  },
  // The boot's instep on the outside of his left ankle, and on with it through the other.
  {
    limb: J.THIGH_R,
    joint: J.FOOT_L,
    off: [0.13, -0.14, 0.03],
    on: [
      [15, [0]],
      [SWEEP, [1], true],
      [SWEEP + 1, [0.8]],
      [SWEPT - 1, [0]],
    ],
  },
  // The sole on his face: the ankle over the middle of his skull.
  {
    limb: J.THIGH_R,
    joint: J.HEAD,
    off: [0.07, -0.13, 0.13],
    on: [
      [81, [0]],
      [LAND, [1], true],
      [87, [1]],
      [FLOOR - 1, [0]],
    ],
  },
];

/**
 * Seen from his eyes alone: spat out as his skull meets the floor and as the sole lands, then a
 * dense burst from under it, low and wide along the floor on every side, and his neck in two beats.
 * 150 drops at once at most, as the kick's.
 */
export const SPURTS: Move['spurts'] = [
  {
    at: SKULL,
    over: 3,
    drops: 8,
    joint: J.HEAD,
    path: [
      [0.06, -0.1, 0.02],
      [0.06, -0.1, 0.02],
    ],
    way: [0.5, -0.7, 0.8],
    scatter: 0.5,
    near: [0.12, 0.28],
  },
  {
    at: 88,
    over: 2,
    drops: 60,
    path: [
      [0.2, -0.36, 0.08],
      [0.24, -0.24, 0.08],
    ],
    way: [-2.7, 0.7, 0.3],
    scatter: 0.9,
    near: [0.3, 0.95],
  },
  {
    at: 88,
    over: 2,
    drops: 55,
    path: [
      [0.38, -0.4, 0.08],
      [0.36, -0.28, 0.08],
    ],
    way: [2.9, 0.5, 0.25],
    scatter: 0.9,
    near: [0.3, 0.95],
  },
  {
    at: 88,
    over: 3,
    drops: 35,
    path: [
      [0.24, -0.24, 0.08],
      [0.38, -0.24, 0.08],
    ],
    way: [0.2, 3, 0.45],
    scatter: 0.9,
    near: [0.3, 0.95],
  },
  {
    at: 95,
    over: 5,
    drops: 12,
    joint: J.NECK,
    path: [
      [0.06, -0.03, 0.04],
      [0.06, -0.03, 0.04],
    ],
    way: [0.8, 0.5, 0.9],
    scatter: 0.4,
    near: [0.2, 0.45],
  },
  {
    at: 107,
    over: 6,
    drops: 10,
    joint: J.NECK,
    path: [
      [0.06, -0.03, 0.04],
      [0.06, -0.03, 0.04],
    ],
    way: [0.7, -0.3, 0.8],
    scatter: 0.35,
    near: [0.2, 0.45],
  },
];

/** Open to take him by the arms, shut round them; open again, spread for balance, shut on the blow. */
export const CURLS: Move['curls'] = [
  [0, [0.8, 0.9]],
  [6, [0.25, 0.2]],
  [GRAB, [0.27, 0.45]],
  [21, [0.33, 0.48]],
  [30, [0.12, 0.45]],
  [38, [0.4, 0.2]],
  [55, [0.6, 0.65]],
  [70, [0.15, 0.3]],
  [HIGH, [0.08, 0.14]],
  [LAND, [0.6, 0.75]],
  [97, [0.45, 0.6]],
  [118, [0.9, 0.9]],
];

export const CUES: Move['cues'] = [
  [2, SOUND.GRUNT, 0, 0.45, 1.2],
  [3, SOUND.JUMP, 0, 0.7, 0.9],
  [12, SOUND.LAND, 0, 0.9, 1],
  [GRAB, SOUND.GRAB, 1, 1.1, 0.9],
  [15, SOUND.GRUNT, 0, 0.8, 0.95],
  [17, SOUND.SWISH, 0, 0.8, 0.85],
  [SWEEP, SOUND.TACKLE, 1, 1.1, 0.75],
  [SWEEP + 1, SOUND.PAIN, 1, 0.8, 0.95, 0, 0, true],
  [HIPS, SOUND.THUD, 1, 1.2, 0.9],
  [HIPS + 1, SOUND.LAND, 0, 0.6, 0.9],
  [SHOULDER, SOUND.THUD, 1, 0.9, 1.2],
  [SKULL, SOUND.THUD, 1, 0.6, 1.8],
  [46, SOUND.EXHALE, 1, 0.6, 1.3],
  [52, SOUND.STEP, 0, 0.7, 0.95],
  [60, SOUND.INHALE, 1, 0.45, 1.6],
  [LIFT + 10, SOUND.INHALE, 0, 0.5, 1.2],
  [71, SOUND.EXHALE, 1, 0.5, 1.6],
  [80, SOUND.GRUNT, 0, 1, 0.8],
  [81, SOUND.SWISH, 0, 1, 0.65],
  [LAND, SOUND.TACKLE, 1, 1.3, 0.5],
];

export const AFTER: Move['after'] = [
  [0, SOUND.SMASH, 1, 1.5, 0.85],
  [0.03, SOUND.LAND, 0, 1.2, 0.7],
  // His arm and his heels on the floor (ticks 97 to 102), the boot ground on it, and off.
  [0.15, SOUND.THUD, 1, 0.4, 1.6],
  [0.23, SOUND.THUD, 1, 0.45, 1.4],
  [(OFF - 88) / 60, SOUND.SCUFF, 0, 0.6, 0.8],
  [0.47, SOUND.STEP, 0, 0.8, 0.9],
];
