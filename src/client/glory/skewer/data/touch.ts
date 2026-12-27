// Where the blade and the boot meet the foe, the killer's hands, the blood and the sounds (beats.ts).
import { JOINT as J } from '../../../rig';
import { SOUND } from '../../../sfx/sounds';
import type { Move, Spot, Touch } from '../../types';
import { BOOT, COCK, FALLS, LIFT, OFF, OUT, POINT, PUSH, STAB } from './beats';

/** Up through him from under his ribs to between his shoulder blades. */
const WAY: Spot = [0, 0.3, 0.954];

/** In between the navel and the lower ribs, by the place it goes in at on the skin. */
export const STEEL: Move['steel'] = {
  joint: J.SPINE,
  at: { man: [0, 0.03, -0.125], hunter: [0, 0.011, -0.24], xeno: [0, 0.05, -0.1] },
  way: { man: WAY, hunter: WAY, xeno: WAY },
  tip: [
    [POINT - 2, [-0.08]],
    [POINT, [-0.02]],
    [STAB - 2, [0.6], true],
    [STAB, [0.78], true],
    [38, [0.75]],
    [49, [0.79]],
    [58, [0.755]],
    [LIFT, [0.785]],
    [BOOT, [0.69]],
    [PUSH, [0.67]],
    [OFF, [0.6]],
    [OUT, [-0.04]],
    [OUT + 3, [-0.2]],
  ],
  on: [
    [POINT, [0]],
    [STAB - 3, [0.06]],
    [STAB, [1]],
    [OUT - 1, [1]],
    [OUT + 7, [0]],
  ],
};

/** The katana when it is not in him: low before the killer, back at his hip, then swept clear and up again. */
export const HILT: Move['hilt'] = {
  at: [
    [0, [0.12, -1.42, 1.08]],
    [7, [0.17, -1.24, 0.98]],
    [14, [0.21, -1.12, 0.87]],
    [COCK, [0.2, -1.07, 0.84]],
    [POINT, [0.11, -0.89, 0.85]],
    [STAB, [-0.06, -0.24, 0.84], true],
    [PUSH, [-0.06, -0.34, 0.86]],
    [OUT, [0.08, -0.72, 0.92]],
    [102, [0.3, -0.86, 0.84]],
    [110, [0.24, -0.96, 0.94]],
    [122, [0.13, -0.98, 1.08]],
  ],
  aim: [
    [0, [6, 48]],
    [7, [14, 30]],
    [14, [14, 15]],
    [COCK, [10, 14]],
    [POINT, [7, 24]],
    [STAB, [-24, 40], true],
    [PUSH, [-24, 38]],
    [OUT, [2, 12]],
    [101, [-24, -8]],
    [111, [-6, 24]],
    [122, [6, 46]],
  ],
  // Thrust by the right alone, the left reaching for him; it closes behind the right to hold him up.
  left: [
    [2, [1]],
    [10, [0]],
    [STAB, [0]],
    [STAB + 8, [1]],
    [OUT - 4, [1]],
    [OUT + 3, [0]],
  ],
};

/** The right boot on his left side, beside the blade, till he is off it. */
export const TOUCHES: readonly Touch[] = [
  {
    limb: J.THIGH_R,
    joint: J.SPINE,
    off: [0.13, -0.235, -0.12],
    on: [
      [LIFT + 4, [0]],
      [BOOT, [1], true],
      [OFF + 1, [1]],
      [OUT - 2, [0]],
    ],
  },
];

export const SPURTS: Move['spurts'] = [
  // Out of his back with the point.
  {
    at: STAB - 1,
    over: 4,
    drops: 40,
    joint: J.CHEST,
    path: [
      [0, 0.12, 0.05],
      [0.04, 0.3, 0.2],
    ],
    way: [0.1, 1, 1.5],
    scatter: 0.7,
    near: [0.1, 0.3],
  },
  // Welling over the hilt while he hangs on it.
  {
    at: 40,
    over: 34,
    drops: 34,
    joint: J.SPINE,
    path: [
      [0, -0.12, 0],
      [0.02, -0.14, -0.04],
    ],
    way: [0, -0.2, -0.4],
    scatter: 0.2,
    near: [0.1, 0.2],
  },
  // After the steel as he comes off it.
  {
    at: OFF + 1,
    over: 8,
    drops: 80,
    joint: J.SPINE,
    path: [
      [0, -0.14, 0],
      [0, -0.3, -0.04],
    ],
    way: [0.05, -0.8, 0.5],
    scatter: 0.7,
    near: [0.12, 0.34],
  },
  // The trail of his flight.
  {
    at: OUT + 2,
    over: 14,
    drops: 34,
    joint: J.SPINE,
    path: [
      [0, -0.12, 0.05],
      [0, -0.06, 0.1],
    ],
    way: [0, 0.6, 0.7],
    scatter: 0.5,
    near: [0.12, 0.3],
  },
];

/** The right shut on the hilt from first to last; the left opens to reach for him, then closes on it too. */
export const CURLS: Move['curls'] = [
  [0, [0.92, 0.95]],
  [12, [0.4, 0.94]],
  [STAB, [0.2, 1], true],
  [STAB + 8, [1, 1]],
  [55, [0.94, 0.98]],
  [BOOT, [1, 1]],
  [OUT + 6, [0.45, 0.98]],
  [116, [0.75, 0.94]],
];

export const CUES: Move['cues'] = [
  [2, SOUND.GRUNT, 0, 0.45, 1.2],
  [3, SOUND.JUMP, 0, 0.7, 0.9],
  [16, SOUND.LAND, 0, 0.8, 1],
  [COCK + 2, SOUND.SWISH, 0, 0.9, 1.1],
  [COCK + 3, SOUND.GRUNT, 0, 0.8, 0.95],
  // The guard thumps home in it at STAB.
  [POINT + 1, SOUND.GLORY_FLESH, 1, 1, 1],
  [STAB + 2, SOUND.GLORY_GASP, 1, 1, 0.92, 0, 0, true],
  [45, SOUND.GLORY_WRITHE, 1, 1, 0.85],
  [54, SOUND.GLORY_CHOKE, 1, 1, 0.95, 0, 0, true],
  [66, SOUND.GLORY_WRITHE, 1, 0.8, 1],
  [BOOT - 3, SOUND.GRUNT, 0, 0.8, 0.9],
  [BOOT, SOUND.TACKLE, 1, 1, 1.05],
  // The katana rings free at OUT.
  [OFF, SOUND.GLORY_DRAWN, 1, 1, 1],
];

const secs = (tick: number) => (tick - 88) / 60;
export const AFTER: Move['after'] = [
  // His back, then his heels.
  [secs(FALLS - 2), SOUND.THUD, 1, 1, 1.05],
  [secs(FALLS + 6), SOUND.THUD, 1, 0.6, 1.4],
];
