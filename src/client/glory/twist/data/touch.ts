// Where the killer's hands are on the foe in the twist, his blood and the sounds (beats.ts).
import { JOINT as J } from '../../../rig';
import { SOUND } from '../../../sfx/sounds';
import type { Move, Touch } from '../../types';
import { CLASP, GRAB, LET, SEIZE, SHOVE, SNAP, WIND } from './beats';

export const TOUCHES: readonly Touch[] = [
  // The left hand flat on his right shoulder, dragging it across and round.
  {
    limb: J.ARM_L,
    joint: J.ARM_R,
    lay: {
      palm: [
        [SEIZE, [0.047, -0.004, -0.043]],
        [26, [0.007, 0.035, -0.011]],
        [31, [0.035, 0.01, -0.005]],
        [37, [0.031, 0.015, -0.002]],
      ],
      back: [
        [SEIZE, [0.649, 0.738, -0.185]],
        [26, [0.572, 0.82, -0.017]],
        [31, [0.75, 0.625, -0.217]],
        [37, [0.69, 0.66, -0.296]],
      ],
      finger: [
        [SEIZE, [-0.564, 0.629, 0.535]],
        [26, [-0.81, 0.561, -0.17]],
        [31, [-0.383, 0.142, -0.913]],
        [37, [-0.189, -0.23, -0.955]],
      ],
    },
    on: [
      [14, [0]],
      [SEIZE, [1], true],
      [36, [1]],
      [43, [0]],
    ],
  },
  // Then round the back of his skull, fingers up it, and through the snap to his right temple.
  {
    limb: J.ARM_L,
    joint: J.HEAD,
    lay: {
      palm: [
        [46, [-0.034, 0.086, 0.1]],
        [81, [-0.034, 0.086, 0.1]],
        [82, [-0.04, 0.093, 0.116]],
        [83, [-0.022, 0.114, 0.145]],
        [84, [0.01, 0.126, 0.14]],
        [85, [0.081, 0.08, -0.018]],
        [SNAP, [0.081, 0.08, -0.018]],
        [89, [0.081, 0.08, -0.018]],
        [LET, [0.081, 0.08, -0.018]],
      ],
      back: [
        [46, [-0.717, -0.009, 0.697]],
        [81, [-0.717, -0.009, 0.697]],
        [82, [-0.496, 0.041, 0.867]],
        [83, [-0.011, 0.105, 0.994]],
        [84, [0.639, 0.094, 0.764]],
        [85, [0.994, -0.07, 0.084]],
        [SNAP, [0.993, 0.091, -0.078]],
        [89, [0.993, 0.091, -0.078]],
        [LET, [0.993, 0.091, -0.078]],
      ],
      finger: [
        [46, [-0.696, 0.082, -0.714]],
        [81, [-0.696, 0.082, -0.714]],
        [82, [-0.863, 0.093, -0.497]],
        [83, [-0.993, 0.116, -0.023]],
        [84, [-0.762, 0.22, 0.609]],
        [85, [-0.051, 0.385, 0.922]],
        [SNAP, [-0.04, 0.866, 0.499]],
        [89, [-0.04, 0.866, 0.499]],
        [LET, [-0.04, 0.866, 0.499]],
      ],
    },
    on: [
      [43, [0]],
      [50, [1]],
      [LET - 3, [1]],
      [LET + 3, [0]],
    ],
  },
  // The right hand on top of his head, pushing it down; lifted off as he comes round, then over his
  // right temple. The head goes 175 degrees round in the snap, further than one arm follows, so the
  // hands share it (2026-12-27): the right pulls the temple round to tick 84, turning on its palm; the
  // left lets go of the skull at 81, meets the same temple as it comes past at 85 and carries it
  // to the stop, while the right goes back over to the far jaw. One palm at least is always on him.
  {
    limb: J.ARM_R,
    joint: J.HEAD,
    lay: {
      palm: [
        [GRAB, [-0.045, 0.149, 0.074]],
        [24, [-0.079, 0.128, 0.013]],
        [28, [-0.042, 0.113, 0.089]],
        [32, [0.01, 0.09, 0.102]],
        [39, [0.05, 0.085, 0.1]],
        [46, [0.074, 0.069, 0.052]],
        [80, [0.074, 0.069, 0.052]],
        [81, [0.074, 0.069, 0.052]],
        [82, [0.074, 0.069, 0.052]],
        [83, [0.074, 0.069, 0.052]],
        [84, [0.074, 0.069, 0.052]],
        [85, [0.092, 0.033, -0.103]],
        [SNAP, [-0.105, -0.022, -0.098]],
        [87, [-0.124, 0.006, -0.016]],
        [88, [-0.112, 0.03, -0.015]],
        [90, [-0.079, 0.055, -0.019]],
        [LET, [-0.079, 0.055, -0.019]],
      ],
      back: [
        [GRAB, [-0.408, 0.507, 0.759]],
        [24, [-0.971, 0.045, 0.236]],
        [28, [-0.621, 0.141, 0.771]],
        [32, [0.013, 0.017, 1]],
        [39, [0.506, 0.051, 0.861]],
        [46, [0.989, -0.067, 0.129]],
        [80, [0.989, -0.067, 0.129]],
        [81, [0.99, -0.051, 0.132]],
        [82, [0.99, -0.059, 0.126]],
        [83, [0.989, -0.062, 0.131]],
        [84, [0.993, -0.085, 0.083]],
        [85, [0.474, -0.343, -0.811]],
        [SNAP, [-0.744, -0.439, -0.503]],
        [87, [-0.961, -0.274, -0.032]],
        [88, [-0.986, -0.163, -0.044]],
        [90, [-0.993, -0.121, 0.006]],
        [LET, [-0.993, -0.121, 0.006]],
      ],
      finger: [
        [GRAB, [0.571, -0.508, 0.646]],
        [24, [0.062, -0.902, 0.428]],
        [28, [-0.497, -0.831, -0.248]],
        [32, [-0.997, -0.072, 0.014]],
        [39, [-0.752, 0.1, -0.652]],
        [46, [0.145, 0.392, -0.909]],
        [80, [0.145, 0.392, -0.909]],
        [81, [0.141, 0.333, -0.932]],
        [82, [0.138, 0.373, -0.917]],
        [83, [0.144, 0.373, -0.917]],
        [84, [0.099, 0.21, -0.973]],
        [85, [-0.76, 0.302, -0.575]],
        [SNAP, [-0.648, 0.639, 0.415]],
        [87, [-0.243, 0.812, 0.531]],
        [88, [-0.154, 0.786, 0.599]],
        [90, [-0.092, 0.785, 0.612]],
        [LET, [-0.092, 0.785, 0.612]],
      ],
    },
    on: [
      [10, [0]],
      [GRAB, [1], true],
      [33, [1]],
      [38, [0.1]],
      [46, [1]],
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

/** Open to seize him, each finger down on what it holds (the bends that put the tips on the skin), open again to shove. */
export const CURLS: Move['curls'] = [
  [0, [0.8, 0.9]],
  [8, [0.4, 0.3]],
  [14, [0.06, 0.08]],
  [GRAB, [0.04, 0.17]],
  [SEIZE, [0.05, 0.12]],
  [24, [0.08, 0.05]],
  [28, [0.11, 0.16]],
  [32, [0.13, 0.21]],
  [39, [0.05, 0.06]],
  [48, [0.08, 0.1]],
  [59, [0.1, 0.08]],
  [70, [0.07, 0.1]],
  [81, [0.09, 0.08]],
  [83, [0.02, 0.09]],
  [84, [0.02, 0.1]],
  [85, [0.07, 0.03]],
  [87, [0.08, 0.02]],
  [90, [0.09, 0.05]],
  [94, [0.07, 0.07]],
  [100, [0.09, 0.05]],
  [106, [0.03, 0.04]],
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
