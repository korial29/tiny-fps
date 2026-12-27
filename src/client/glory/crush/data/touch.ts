// Where the killer's palms are on the foe's head in the crush, his blood and the sounds (beats.ts).
import { JOINT as J } from '../../../rig';
import { SOUND } from '../../../sfx/sounds';
import type { Lay, Move, Spot, Touch } from '../../types';
import { CLAP, CLASP, GATHER, HOLD, MEET, ONE, PART, PRESS, THREE, TWO } from './beats';

/** Round a Hunter's helmet (its cheek is 14 cm out) and before the back of a xeno's dome: his fingers seen from the eye there too. */
const WIDE: Lay['wide'] = {
  from: 0.025,
  out: 0.065,
  hunter: [0.042, -0.01, -0.04],
  xeno: [0.01, 0, -0.05],
};

/**
 * A palm on each side of his skull from the clap until they part: the heel of the hand before the ear,
 * the fingers up over it and back, the face clear between them. They press in by millimetres, the head
 * keeps its shape until it bursts; then they go on to each other. The left lies lower and further
 * back than the right, which pushes harder.
 */
export const TOUCHES: readonly Touch[] = [
  {
    limb: J.ARM_L,
    joint: J.HEAD,
    lay: {
      wide: WIDE,
      palm: [
        [CLASP, [0.081, 0.062, -0.027]],
        [HOLD, [0.078, 0.066, -0.031]],
        [ONE, [0.076, 0.068, -0.031]],
        [43, [0.079, 0.065, -0.029]],
        [TWO, [0.075, 0.069, -0.032]],
        [60, [0.078, 0.066, -0.029]],
        [THREE, [0.075, 0.069, -0.032]],
        [GATHER, [0.078, 0.065, -0.029]],
        [PRESS, [0.073, 0.07, -0.033]],
        [88, [0.068, 0.071, -0.033]],
        [MEET, [0.022, 0.081, 0.006]],
        [PART, [0.05, 0.066, 0.002]],
      ],
      back: [[CLASP, [0.97, -0.04, 0.0]]],
      finger: [
        [CLASP, [-0.12, 0.86, 0.48]],
        [PRESS, [-0.12, 0.9, 0.42]],
      ],
    },
    on: [
      [8, [0]],
      [CLASP, [1], true],
      [MEET + 1, [1]],
      [PART + 2, [0]],
    ],
  },
  {
    limb: J.ARM_R,
    joint: J.HEAD,
    lay: {
      wide: WIDE,
      palm: [
        [CLAP, [-0.08, 0.078, -0.035]],
        [HOLD, [-0.078, 0.076, -0.037]],
        [ONE + 1, [-0.075, 0.078, -0.039]],
        [45, [-0.078, 0.075, -0.036]],
        [TWO + 1, [-0.075, 0.079, -0.039]],
        [58, [-0.078, 0.076, -0.036]],
        [THREE + 1, [-0.0785, 0.079, -0.04]],
        [GATHER, [-0.078, 0.075, -0.036]],
        [PRESS, [-0.072, 0.08, -0.041]],
        [88, [-0.066, 0.081, -0.041]],
        [MEET, [-0.016, 0.086, 0.014]],
        [PART, [-0.05, 0.076, 0.012]],
      ],
      back: [[CLAP, [-0.975, -0.03, -0.02]]],
      finger: [
        [CLAP, [0.14, 0.8, 0.56]],
        [PRESS, [0.13, 0.84, 0.5]],
      ],
    },
    on: [
      [5, [0]],
      [CLAP, [1], true],
      [MEET, [1]],
      [PART, [0]],
    ],
  },
];

/** The fingers go back over his skull, behind it from the killer's eye: hidden there, the face clear. */
export const ROUND: Move['round'] = [
  [CLAP - 5, [0]],
  [CLAP, [1]],
  [PART, [1]],
  [PART + 6, [0]],
];

/** The burst between the palms: each jet's drops, where it leaves from and its way, m/s. */
const JETS: readonly (readonly [number, Spot, Spot])[] = [
  [30, [0, -0.36, 1.32], [0.2, -0.5, 2.6]],
  [25, [-0.05, -0.37, 1.28], [-1.9, -0.5, 1.2]],
  [25, [0.05, -0.37, 1.28], [1.9, -0.6, 1]],
  [25, [0, -0.38, 1.26], [0.1, -1.5, 0.4]],
  [20, [0.02, -0.34, 1.3], [-0.4, 1, 1.4]],
  [20, [-0.03, -0.35, 1.22], [0.5, -0.4, -1]],
  // At the lens.
  [15, [0, -0.4, 1.3], [0, -2.2, 0.9]],
];
const BURST: Move['spurts'] = JETS.map(([drops, [x, z, y], way], i) => ({
  at: 88,
  over: 1 + (i % 3),
  drops,
  path: [
    [x - 0.06, z + 0.03, y - 0.04],
    [x + 0.06, z - 0.03, y + 0.05],
  ],
  way,
  scatter: i % 2 ? 1.2 : 0.9,
  near: i === JETS.length - 1 ? [0.2, 0.5] : [0.3, 1.1],
}));

/**
 * Seen from his eyes alone: his nose bleeds at the hardest of the squeeze, then a dense cloud out of
 * the hands that fills the middle of the view, and his neck in two beats as he drops.
 */
export const SPURTS: Move['spurts'] = [
  {
    at: THREE,
    over: 6,
    drops: 8,
    joint: J.HEAD,
    path: [
      [0.01, -0.1, 0.06],
      [-0.01, -0.1, 0.06],
    ],
    way: [0.1, -0.35, -0.2],
    scatter: 0.2,
    near: [0.08, 0.16],
  },
  ...BURST,
  {
    at: 95,
    over: 5,
    drops: 14,
    joint: J.NECK,
    path: [
      [0, 0, 0.06],
      [0, 0, 0.06],
    ],
    way: [0.2, 0.1, 2],
    scatter: 0.4,
    near: [0.2, 0.45],
  },
  {
    at: 105,
    over: 6,
    drops: 10,
    joint: J.NECK,
    path: [
      [0, 0, 0.05],
      [0, 0, 0.05],
    ],
    way: [-0.3, 0.5, 1.3],
    scatter: 0.35,
    near: [0.2, 0.45],
  },
];

/** Open to clap on him, the fingers down on his skull, tighter with each surge; shut as they meet. */
export const CURLS: Move['curls'] = [
  [0, [0.8, 0.9]],
  [6, [0.3, 0.2]],
  [CLAP, [0.05, 0.12]],
  [CLASP + 1, [0.14, 0.14]],
  [ONE, [0.17, 0.18]],
  [44, [0.13, 0.15]],
  [TWO, [0.18, 0.2]],
  [59, [0.15, 0.14]],
  [THREE, [0.2, 0.21]],
  [GATHER, [0.14, 0.17]],
  [PRESS, [0.22, 0.24]],
  [MEET, [0.35, 0.3]],
  [PART + 3, [0.2, 0.3]],
  [110, [0.45, 0.55]],
  [126, [0.9, 0.9]],
];

export const CUES: Move['cues'] = [
  [2, SOUND.GRUNT, 0, 0.45, 1.2],
  [3, SOUND.JUMP, 0, 0.7, 0.9],
  [10, SOUND.LAND, 0, 0.9, 1],
  [CLAP, SOUND.GRAB, 1, 1.2, 0.85],
  [CLASP, SOUND.GRAB, 1, 1, 1.05],
  [18, SOUND.PAIN, 1, 0.9, 0.9, 0, 0, true],
  [22, SOUND.STEP, 1, 0.8, 0.9],
  [ONE - 3, SOUND.GRUNT, 0, 0.7, 0.95],
  [41, SOUND.PAIN, 1, 0.8, 1.1, 0, 0, true],
  [46, SOUND.SCUFF, 1, 0.6, 1],
  [TWO - 2, SOUND.GRUNT, 0, 0.85, 0.88],
  // The skull starts to give before it bursts.
  [TWO + 1, SOUND.GLORY_BONE, 1, 0.35, 0.8],
  [61, SOUND.SCUFF, 1, 0.6, 0.85],
  [THREE - 5, SOUND.GLORY_GASP, 1, 0.8, 1],
  [THREE + 1, SOUND.GLORY_BONE, 1, 0.55, 0.7],
  [GATHER - 4, SOUND.INHALE, 0, 0.6, 1.1],
  [GATHER + 1, SOUND.GRUNT, 0, 1.1, 0.78],
  [PRESS, SOUND.GLORY_NECK, 1, 0.7, 0.8],
];

export const AFTER: Move['after'] = [
  [0, SOUND.GLORY_CRUSH, 1, 1.4, 1],
  [0, SOUND.SMASH, 1, 0.7, 0.9],
  // The palms meet; his rump, his back and an arm on the floor (ticks 106, 117, 121).
  [0.05, SOUND.GRAB, 0, 0.8, 0.8],
  [0.3, SOUND.THUD, 1, 0.8, 1.2],
  [0.48, SOUND.THUD, 1, 1, 1],
  [0.55, SOUND.THUD, 1, 0.35, 1.7],
  [0.6, SOUND.EXHALE, 0, 0.5, 0.85],
];
