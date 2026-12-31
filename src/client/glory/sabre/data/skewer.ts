// The run-through with the marine's sabre (skewer/data/beats.ts has the beats; the foe, the view and the sounds are the katana's):
// one hand on the hilt, close up to him, for the blade is shorter; the left shuts on his arm with the stab, holds him
// up on the blade by it while he hangs there, shoves off him as the boot comes up and flies out for balance.
import { JOINT as J } from '../../../rig';
import { BOOT, COCK, LIFT, OFF, OUT, POINT, PUSH, STAB } from '../../skewer/data/beats';
import { KILLER as BY } from '../../skewer/data/killer';
import { OUTSIDE as SEEN } from '../../skewer/data/outside';
import { STEEL as THROUGH, TOUCHES as BOOTS } from '../../skewer/data/touch';
import type { Figure, Move, Touch } from '../../types';

/** The hand is on his arm, and lets go of it. */
const [CLAPS, LETS] = [STAB + 6, LIFT + 8];

export const STEEL: Move['steel'] = {
  ...THROUGH!,
  tip: [
    [POINT - 2, [-0.08]],
    [POINT, [-0.02]],
    [STAB - 2, [0.42], true],
    [STAB, [0.55], true],
    [38, [0.525]],
    [49, [0.555]],
    [58, [0.53]],
    [LIFT, [0.55]],
    [BOOT, [0.49]],
    [PUSH, [0.47]],
    [OFF, [0.41]],
    [OUT, [-0.04]],
    [OUT + 3, [-0.2]],
  ],
};

export const HILT: Move['hilt'] = {
  at: [
    [0, [0.2, -1.42, 1.12]],
    [7, [0.24, -1.26, 1]],
    [14, [0.22, -1.27, 0.89]],
    [COCK, [0.31, -1.11, 0.9]],
    [POINT, [0.27, -0.62, 0.85]],
    [STAB, [-0.02, -0.24, 0.84], true],
    [PUSH, [-0.02, -0.34, 0.86]],
    [OUT, [0.05, -0.66, 0.78]],
    [102, [0.23, -0.71, 0.83]],
    [110, [0.26, -1.03, 0.86]],
    [122, [0.23, -0.98, 1.12]],
  ],
  aim: [
    [0, [6, 52]],
    [7, [-6, 24]],
    [14, [10, 23]],
    [COCK, [18, 25]],
    [POINT, [25, 39]],
    [STAB, [-24, 40], true],
    [PUSH, [-24, 38]],
    [OUT, [-36, 14]],
    [101, [-3, 16]],
    [111, [-7, 21]],
    [122, [-6, 71]],
  ],
  left: [[0, [0]]],
  lean: [
    [4, [0.84]],
    [19, [0.62]],
    [OUT, [0.83]],
    [116, [1]],
  ],
};

export const KILLER: Figure = {
  ...BY,
  handL: [
    [0, [-0.24, -1.3, 1.22]],
    [8, [-0.32, -1.06, 1.2]],
    [15, [-0.3, -0.84, 1.3]],
    [COCK + 1, [-0.3, -0.7, 1.4]],
    [STAB - 1, [-0.32, -0.34, 1.44]],
    [CLAPS, [-0.24, -0.3, 1.1]],
    [LETS, [-0.3, -0.36, 1.12]],
    [BOOT + 1, [-0.66, -0.64, 1.39]],
    [OFF, [-0.8, -0.74, 1.32]],
    [OUT, [-0.76, -0.98, 1.3]],
    [101, [-0.5, -1.0, 1.09]],
    [112, [-0.38, -0.96, 0.99]],
    [124, [-0.24, -0.98, 1.12]],
  ],
  elbowR: [
    [0, [0.6, -0.3, -1]],
    [13, [0.69, -1.61, 0.45]],
    [COCK, [0.96, -1.29, 0.39]],
    [STAB, [0.43, -0.83, -0.62]],
    [54, [0.42, -1.13, -0.38]],
    [BOOT, [0.33, -1.85, 0.07]],
    [102, [0.71, -1.65, -0.57]],
    [122, [0.74, -1.05, -1.15]],
  ],
  elbowL: [
    [0, [-0.8, -0.6, -0.6]],
    [COCK, [-0.9, -0.3, -0.6]],
    [STAB, [-1.12, -0.57, -0.53]],
    [56, [-0.91, -0.47, -0.72]],
    [BOOT, [-0.81, -0.29, -0.18]],
    [102, [-0.87, -1.56, -0.62]],
    [122, [-0.46, -0.49, -1.56]],
  ],
};

/** Nearer than the katana's, for his hand to have the arm. */
export const OUTSIDE: Move['outside'] = {
  hips: SEEN!.hips!.map(([e, [x, z, y], ...eased]) => [
    e,
    [x, z + (e >= STAB && e <= LIFT ? 0.07 : 0), y],
    ...eased,
  ]),
};
/** The shoulders over the hilt, not behind it, for the same. */
export const LEAN: NonNullable<Move['view']>['lean'] = [
  [COCK - 6, [0, 0, 0]],
  [STAB, [-0.06, 0.08, -0.03]],
  [LIFT, [-0.06, 0.08, -0.03]],
  [BOOT, [-0.1, 0.1, 0.02]],
  [OFF, [-0.12, 0.12, 0]],
  [102, [0, 0, 0]],
];

/** The hand round his right arm at the elbow, whose own hand is at the hilt: it slips and shuts again as he sags. */
export const TOUCHES: readonly Touch[] = [
  ...BOOTS,
  {
    limb: J.ARM_L,
    joint: J.FOREARM_R,
    off: [
      [CLAPS, [-0.045, -0.16, 0.05]],
      [44, [-0.05, -0.18, 0.055]],
      [51, [-0.045, -0.155, 0.045]],
      [61, [-0.05, -0.175, 0.055]],
      [LETS, [-0.045, -0.16, 0.055]],
    ],
    on: [
      [STAB - 4, [0]],
      [CLAPS, [1], true],
      [LETS - 3, [1]],
      [LETS + 4, [0]],
    ],
  },
];

/** The right shut round the grip; the left open as it reaches, shut on him, open again as it shoves. */
export const CURLS: Move['curls'] = [
  [0, [0.75, 0.72]],
  [12, [0.3, 0.73]],
  [STAB - 2, [0.12, 0.76]],
  [CLAPS + 1, [0.42, 0.75], true],
  [52, [0.37, 0.72]],
  [66, [0.44, 0.74]],
  [BOOT, [0.3, 0.76]],
  [OFF, [0.08, 0.76]],
  [OUT + 6, [0.3, 0.73]],
  [118, [0.7, 0.72]],
];
