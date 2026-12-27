// Where the killer's hands and boot meet the foe in the stomp, his blood and the sounds (beats.ts).
import { JOINT as J } from '../../../rig';
import { SOUND } from '../../../sfx/sounds';
import type { Move, Spot, Touch } from '../../types';
import { FLOOR, GRAB, HIGH, HIPS, LAND, LIFT, OFF, SHOULDER, SKULL, SWEEP, SWEPT } from './beats';

export const TOUCHES: readonly Touch[] = [
  // The left round his right arm under the shoulder, thumb up, fingers behind it: it throws him over.
  {
    limb: J.ARM_L,
    joint: J.ARM_R,
    lay: {
      // As his arm rolls under it, the palm stays on its outer side.
      palm: [
        [GRAB, [0.05, -0.11, 0.02]],
        [SWEEP, [0.055, -0.1, 0.025]],
      ],
      back: [
        [GRAB, [0.75, 0.07, 0.55]],
        [17, [0.74, 0.07, 0.62]],
        [21, [0.86, 0.09, 0.5]],
        [26, [0.78, 0.08, 0.6]],
      ],
      finger: [
        [GRAB, [-0.6, -0.07, 0.8]],
        [17, [-0.68, -0.07, 0.73]],
        [21, [-0.49, -0.05, 0.87]],
        [26, [-0.62, -0.06, 0.78]],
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

/** The burst under the sole: each jet's drops, the edge of the sole it leaves from and its way, m/s. */
const JETS: readonly (readonly [number, Spot, Spot])[] = [
  [25, [0.12, -0.24, 0.07], [-3.3, 0.5, 0]],
  [20, [0.16, -0.12, 0.06], [-1.2, 1.5, 0.1]],
  [30, [0.24, -0.08, 0.06], [0.3, 3.4, 0]],
  [20, [0.32, -0.12, 0.06], [1.3, 1.5, 0.2]],
  [25, [0.36, -0.22, 0.07], [3.5, 0.3, 0]],
  [20, [0.34, -0.36, 0.06], [1.7, -1, 0.1]],
  [15, [0.13, -0.36, 0.06], [-1.6, -0.8, 0.2]],
  // At the lens.
  [10, [0.12, -0.2, 0.14], [-0.6, -1.2, 2.6]],
];
const BURST: Move['spurts'] = JETS.map(([drops, [x, z, y], way], i) => ({
  at: 88,
  over: 1 + (i % 3),
  drops,
  path: [
    [x - 0.08, z + 0.07, y],
    [x + 0.08, z - 0.07, y],
  ],
  way,
  scatter: i % 2 ? 1.25 : 0.95,
  near: i === JETS.length - 1 ? [0.2, 0.5] : [0.3, 1.1],
}));

/**
 * Seen from his eyes alone: spat out as his skull meets the floor and as the sole lands, then a
 * dense burst from under it, low and wide along the floor on every side and at the lens, and his neck in two beats.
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
  ...BURST,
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
  [GRAB, [0.45, 0.45]],
  [21, [0.5, 0.48]],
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
  [SWEEP, SOUND.GLORY_SWEEP, 1, 1, 1],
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
  [LAND, SOUND.GLORY_BOOT, 1, 1, 1],
];

export const AFTER: Move['after'] = [
  [0, SOUND.GLORY_CRUSH, 1, 1.3, 1],
  [0.03, SOUND.LAND, 0, 1.2, 0.7],
  // His arm and his heels on the floor (ticks 97 to 102), the boot ground on it, and off.
  [0.15, SOUND.THUD, 1, 0.4, 1.6],
  [0.23, SOUND.THUD, 1, 0.45, 1.4],
  [(OFF - 88) / 60, SOUND.SCUFF, 0, 0.6, 0.8],
  [0.47, SOUND.STEP, 0, 0.8, 0.9],
];
