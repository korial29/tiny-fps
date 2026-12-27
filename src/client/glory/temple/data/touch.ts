// Where the stab meets the foe, the killer's hands, the blood and the sounds (beats.ts).
import { JOINT as J } from '../../../rig';
import { SOUND } from '../../../sfx/sounds';
import type { Move, Touch } from '../../types';
import { OUT, PULL, STAB, THROUGH } from './beats';

/** From his left temple to his right, the near end a little forward as the forearm comes. A Hunter's are
 * level with his helmet's eyes, above the roots of his locks, which would hide the points. */
export const STEEL: Move['steel'] = {
  joint: J.HEAD,
  at: { man: [0, 0.11, -0.01], hunter: [0, 0.22, -0.032], xeno: [0, 0.115, 0] },
  long: { man: 1.303, hunter: 1.721, xeno: 1.303 },
  past: { man: 0, hunter: 0.121, xeno: 0 },
  way: { man: [0.97, 0, 0.105], hunter: [0.97, -0.016, 0.026], xeno: [0.97, 0, 0.105] },
  tip: [
    [26, [-0.02]],
    [STAB, [0.09], true],
    [THROUGH, [0.21], true],
    [41, [0.195]],
    [55, [0.22]],
    [67, [0.2]],
    [PULL, [0.215]],
    [OUT, [-0.09]],
    [OUT + 3, [-0.14]],
  ],
  slid: [
    [STAB - 1, [0]],
    [THROUGH, [1], true],
    [PULL, [1]],
    [OUT, [0]],
  ],
  on: [
    [25, [0]],
    [STAB + 1, [1], true],
    [PULL + 1, [1]],
    [OUT + 2, [0]],
  ],
};

/** The left hand braced on his shoulder for the wrench. */
export const TOUCHES: readonly Touch[] = [
  {
    limb: J.ARM_L,
    joint: J.ARM_R,
    off: [0.02, -0.12, 0.06],
    on: [
      [62, [0]],
      [73, [1]],
      [OUT + 3, [1]],
      [92, [0]],
    ],
  },
];

export const SPURTS: Move['spurts'] = [
  // Out of the far temple with the points.
  {
    at: STAB + 1,
    over: 3,
    drops: 34,
    joint: J.HEAD,
    path: [
      [-0.1, 0, 0.1],
      [-0.2, 0.04, 0.09],
    ],
    way: [0.97, 0, 0.105],
    scatter: 0.7,
    near: [0.1, 0.26],
  },
  // Welling along the steel while he hangs on it.
  {
    at: 42,
    over: 32,
    drops: 34,
    joint: J.HEAD,
    path: [
      [0.1, -0.03, 0.08],
      [0.09, -0.04, 0.07],
    ],
    way: [0.97, 0, 0.105],
    scatter: 0.2,
    near: [0.1, 0.2],
  },
  // After the steel as it comes out, across to the killer's right.
  {
    at: PULL + 1,
    over: 6,
    drops: 80,
    joint: J.HEAD,
    path: [
      [0.08, -0.02, 0.09],
      [0.34, -0.12, 0.06],
    ],
    way: [0.97, 0, 0.105],
    scatter: 0.7,
    near: [0.12, 0.34],
  },
  {
    at: 92,
    over: 8,
    drops: 22,
    joint: J.HEAD,
    path: [
      [0.06, 0, 0.09],
      [0.04, 0, 0.09],
    ],
    way: [0.97, 0, 0.105],
    scatter: 0.45,
    near: [0.12, 0.3],
  },
];

/** Fists under his blades; the left opens to take his shoulder. */
export const CURLS: Move['curls'] = [
  [0, [0.7, 0.95]],
  [12, [0.45, 1]],
  [30, [0.8, 1]],
  [58, [0.55, 1]],
  [68, [0.2, 1]],
  [75, [0.6, 1]],
  [88, [0.35, 1]],
  [108, [0.7, 0.95]],
];

export const CUES: Move['cues'] = [
  [2, SOUND.GRUNT, 0, 0.45, 1.2],
  [3, SOUND.JUMP, 0, 0.7, 0.9],
  [15, SOUND.LAND, 0, 0.8, 1],
  [26, SOUND.SWISH, 0, 0.9, 1.1],
  [27, SOUND.GRUNT, 0, 0.8, 0.95],
  // Its far side gives at THROUGH.
  [STAB, SOUND.GLORY_BONE, 1, 1, 1],
  [THROUGH + 2, SOUND.GLORY_GASP, 1, 1, 1, 0, 0, true],
  [47, SOUND.GLORY_WRITHE, 1, 0.8, 1.1],
  [53, SOUND.GLORY_CHOKE, 1, 1, 1.05, 0, 0, true],
  [64, SOUND.GLORY_WRITHE, 1, 1, 0.9],
  [74, SOUND.GRUNT, 0, 0.8, 0.9],
  // The blades ring free on the tick after OUT.
  [PULL - 2, SOUND.GLORY_DRAWN, 1, 1, 1.25],
];

export const AFTER: Move['after'] = [
  [0, SOUND.GLORY_WRITHE, 1, 1, 0.7],
  [0.17, SOUND.STEP, 1, 0.8, 0.9],
  // His knees, then the length of him.
  [0.42, SOUND.THUD, 1, 0.7, 1.4],
  [0.6, SOUND.THUD, 1, 1, 1.05],
];
