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
        [80, [-0.034, 0.086, 0.1]],
        [81, [-0.034, 0.086, 0.1]],
        [82, [-0.029, 0.078, 0.1]],
        [83, [0.008, 0.062, 0.104]],
        [84, [0.058, 0.058, 0.07]],
        [85, [0.071, 0.04, 0.038]],
        [SNAP, [0.074, 0.023, 0.02]],
        [87, [0.074, 0.023, 0.02]],
        [LET, [0.074, 0.023, 0.02]],
      ],
      back: [
        [46, [-0.717, -0.009, 0.697]],
        [80, [-0.717, -0.009, 0.697]],
        [81, [-0.717, -0.009, 0.697]],
        [82, [-0.541, -0.151, 0.827]],
        [83, [-0.038, -0.271, 0.962]],
        [84, [0.519, -0.378, 0.766]],
        [85, [0.75, -0.487, 0.448]],
        [SNAP, [0.896, -0.412, 0.169]],
        [87, [0.896, -0.412, 0.169]],
        [LET, [0.896, -0.412, 0.169]],
      ],
      finger: [
        [46, [-0.696, 0.082, -0.714]],
        [80, [-0.696, 0.082, -0.714]],
        [81, [-0.696, 0.082, -0.714]],
        [82, [-0.841, 0.097, -0.533]],
        [83, [-0.984, -0.156, -0.083]],
        [84, [-0.85, -0.136, 0.509]],
        [85, [-0.524, -0.025, 0.851]],
        [SNAP, [-0.216, -0.07, 0.974]],
        [87, [-0.216, -0.07, 0.974]],
        [LET, [-0.216, -0.07, 0.974]],
      ],
    },
    on: [
      [43, [0]],
      [50, [1]],
      [LET - 3, [1]],
      [LET + 3, [0]],
    ],
  },
  // The right hand on top of his head, pushing it down; lifted off as he comes round, and onto his
  // right jaw, fingers along the cheek. The head goes 175 degrees round in the snap, which no hand
  // does: his jaw runs through the palm in those five ticks and it stops on the other cheek.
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
        [46, [0.076, 0.005, -0.009]],
        [80, [0.076, 0.005, -0.009]],
        [81, [0.076, 0.005, -0.009]],
        [82, [0.074, 0.003, -0.034]],
        [83, [0.053, -0.001, -0.071]],
        [84, [-0.037, -0.011, -0.082]],
        [85, [-0.066, -0.001, -0.044]],
        [SNAP, [-0.076, 0.011, -0]],
        [87, [-0.076, 0.011, -0]],
        [LET, [-0.076, 0.011, -0]],
      ],
      back: [
        [GRAB, [-0.408, 0.507, 0.759]],
        [24, [-0.971, 0.045, 0.236]],
        [28, [-0.621, 0.141, 0.771]],
        [32, [0.013, 0.017, 1]],
        [39, [0.506, 0.051, 0.861]],
        [46, [0.932, -0.354, 0.076]],
        [80, [0.932, -0.354, 0.076]],
        [81, [0.932, -0.354, 0.076]],
        [82, [0.89, -0.364, -0.275]],
        [83, [0.711, -0.425, -0.56]],
        [84, [-0.415, -0.435, -0.799]],
        [85, [-0.879, -0.426, -0.216]],
        [SNAP, [-0.884, -0.428, 0.187]],
        [87, [-0.884, -0.428, 0.187]],
        [LET, [-0.884, -0.428, 0.187]],
      ],
      finger: [
        [GRAB, [0.571, -0.508, 0.646]],
        [24, [0.062, -0.902, 0.428]],
        [28, [-0.497, -0.831, -0.248]],
        [32, [-0.997, -0.072, 0.014]],
        [39, [-0.752, 0.1, -0.652]],
        [46, [0.035, -0.121, -0.992]],
        [80, [0.035, -0.121, -0.992]],
        [81, [0.035, -0.121, -0.992]],
        [82, [-0.22, 0.184, -0.958]],
        [83, [-0.566, 0.126, -0.815]],
        [84, [-0.889, 0.007, 0.458]],
        [85, [-0.34, 0.242, 0.909]],
        [SNAP, [0.117, 0.186, 0.976]],
        [87, [0.117, 0.186, 0.976]],
        [LET, [0.117, 0.186, 0.976]],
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
  [46, [0.12, 0.22]],
  [59, [0.14, 0.2]],
  [70, [0.12, 0.23]],
  [81, [0.14, 0.22]],
  [83, [0.19, 0.25]],
  [84, [0.14, 0.26]],
  [SNAP, [0.2, 0.13]],
  [94, [0.22, 0.14]],
  [100, [0.2, 0.13]],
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
