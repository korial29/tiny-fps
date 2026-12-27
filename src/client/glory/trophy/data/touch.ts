// The hand on the head, the blood, the hands' curls and the sounds of the trophy (beats.ts).
import { JOINT as J } from '../../../rig';
import { SOUND } from '../../../sfx/sounds';
import { KILL } from '../../data';
import type { Move, Trophy } from '../../types';
import { COMES, DRAW, DROP, FALLS, GRAB, KNEES, LAID, LOWER, THROUGH, UP } from './beats';

/**
 * How the hand turns on the skull as it shuts: his head is bowed when it is taken, and the wrist comes
 * straight as he is hauled up. By the arm: a Hunter's is longer, from nearer.
 */
export const SETTLE: Record<'man' | 'hunter', Trophy['settle']> = {
  man: [
    [GRAB - 6, [-55]],
    [GRAB, [-42]],
    [GRAB + 1, [-32]],
    [28, [-27]],
    [31, [-13]],
    [34, [4]],
    [UP, [1]],
    [LAID, [0]],
    [KILL + 4, [-12]],
    [LOWER, [-14]],
    [DROP, [-20]],
    [DROP + 8, [-20]],
  ],
  hunter: [
    [GRAB - 6, [-72]],
    [GRAB + 1, [-74]],
    [28, [-58]],
    [31, [-26]],
    [UP, [-5]],
    [LAID, [0]],
    [KILL + 4, [-10]],
    [LOWER, [-14]],
    [DROP, [-24]],
    [DROP + 8, [-28]],
  ],
};
/** The palm on his temple, the fingers back round the skull and up toward the crown, the thumb over the brow. */
export const heldBy = (settle: Trophy['settle']): Trophy => ({
  at: { man: [0.09, 0.01, -0.062], hunter: [0.151, 0.114, -0.095], xeno: [0.109, 0.061, -0.064] },
  turn: { man: [3.8, -64.2, -6.7], hunter: [9.6, -62.7, 6.8], xeno: [-9.6, -64.7, -5.8] },
  on: [
    [GRAB - 6, [0]],
    [GRAB, [1], true],
    [DROP, [1]],
    [DROP + 8, [0]],
  ],
  settle,
  // Off the neck, up and toward his eyes, turning on the hand; then down by his side.
  way: [
    [KILL, [0, 0, 0, 0, 0, 0]],
    [KILL + 5, [0.01, -0.04, 0.04, 6, 5, -7], true],
    [97, [0.05, -0.03, 0.055, -4, 10, 5]],
    [102, [0.03, -0.045, 0.04, 4, 7, -3]],
    [LOWER, [0.04, -0.035, 0.045, -2, 10, 3]],
    [DROP - 5, [-0.05, -0.2, -0.24, 5, -6, 8]],
    [DROP, [-0.12, -0.38, -0.5, 9, -34, 12]],
    [DROP + 8, [-0.14, -0.44, -0.56, 10, -44, 14]],
  ],
  drop: DROP,
});

export const SPURTS: Move['spurts'] = [
  // After the steel, across to the killer's right.
  {
    at: THROUGH - 1,
    over: 6,
    drops: 90,
    joint: J.NECK,
    path: [
      [-0.05, -0.04, 0.05],
      [0.3, -0.12, 0.06],
    ],
    way: [1.3, -0.25, 0.3],
    scatter: 0.7,
    near: [0.12, 0.34],
  },
  // Out of the neck, by the heart's beats, weaker each time.
  {
    at: KILL + 3,
    over: 8,
    drops: 30,
    joint: J.NECK,
    path: [
      [0, 0, 0.06],
      [0.01, 0, 0.07],
    ],
    way: [0.1, -0.1, 0.85],
    scatter: 0.3,
    near: [0.1, 0.3],
  },
  {
    at: KILL + 15,
    over: 9,
    drops: 16,
    joint: J.NECK,
    path: [
      [0, 0, 0.06],
      [-0.01, 0, 0.07],
    ],
    way: [-0.12, -0.1, 0.6],
    scatter: 0.3,
    near: [0.1, 0.26],
  },
  // Off the head in the hand.
  {
    at: KILL + 5,
    over: 22,
    drops: 24,
    joint: J.HEAD,
    path: [
      [0.03, 0, -0.06],
      [-0.03, -0.02, -0.07],
    ],
    way: [0.05, -0.05, -0.3],
    scatter: 0.12,
    near: [0.1, 0.2],
  },
];

/** The left open to take him, shut on his skull, open to let it fall; the right shut on what it holds. */
export const curlsOf = (right: number): Move['curls'] => [
  [0, [0.7, right]],
  [11, [0.15, right * 0.97]],
  [GRAB - 4, [0.02, right]],
  [GRAB + 1, [0.07, right], true],
  [UP, [0.08, right * 0.98]],
  [LAID, [0.065, right]],
  [KILL + 4, [0.08, right]],
  [LOWER, [0.07, right * 0.97]],
  [DROP - 1, [0.07, right]],
  [DROP + 4, [0, right]],
  [136, [0.6, right]],
];

export const CUES: Move['cues'] = [
  [2, SOUND.GRUNT, 0, 0.45, 1.2],
  [3, SOUND.JUMP, 0, 0.7, 0.9],
  [15, SOUND.LAND, 0, 0.8, 1],
  [GRAB - 3, SOUND.SWISH, 0, 0.7, 0.9],
  [GRAB, SOUND.TACKLE, 1, 0.9, 1.15],
  [GRAB + 2, SOUND.PAIN, 1, 0.9, 1.05, 0, 0, true],
  [30, SOUND.GRUNT, 0, 0.8, 0.85],
  [46, SOUND.PAIN, 1, 0.55, 1.2, 0, 0, true],
  [COMES + 2, SOUND.SHING, 0, 0.5, 0.9],
  [DRAW - 2, SOUND.GRUNT, 0, 0.8, 1],
  [DRAW + 1, SOUND.SWISH, 0, 1, 1.25],
  [THROUGH - 1, SOUND.CLAW, 1, 1.2, 0.6],
];

const secs = (tick: number) => (tick - KILL) / 60;
export const AFTER: Move['after'] = [
  [0, SOUND.CLAW, 1, 0.7, 0.45],
  [secs(THROUGH + 5), SOUND.SHING, 0, 0.6, 1.15],
  // His knees, then the length of him.
  [secs(KNEES - 1), SOUND.THUD, 1, 0.7, 1.4],
  [secs(FALLS - 1), SOUND.THUD, 1, 1, 1.05],
];
