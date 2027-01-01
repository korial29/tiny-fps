// The Dictator bitten by a xeno (boss/bite/; the user, 2027-01-01): he holds himself upright under it, stiff-necked,
// both hands at its belly, turning his face from its jaws; then his back gives way all at once. Radians and metres.
import type { Takes } from '../../boss/bite/bite';
import type { ManKey } from '../../boss/bite/man';

export const TAKES: Takes<ManKey> = [
  {
    late: 0,
    by: {
      px: { side: -0.015, fight: 0.01 },
      pz: { land: 0.02, push: -0.05, weak: 0.03 },
      pp: { land: -0.05, weight: -0.06, push: -0.05, jolt: 0.04, weak: 0.1 },
      pt: { side: 0.03, fight: 0.04 },
      pr: { side: 0.04, fight: 0.04 },
      tl: { jolt: 0.14, push: -0.1, fight: 0.12 },
      tr: { jolt: 0.18, push: -0.14, fight: 0.1 },
    },
  },
  {
    late: 1,
    by: {
      // Upright: what he takes back of his stoop, and what breaks.
      sp: {
        land: -0.14,
        weight: -0.16,
        push: -0.06,
        down: 0.05,
        jolt: 0.06,
        weak: 0.26,
        torn: 0.1,
      },
      st: { side: 0.06, fight: 0.07 },
      sr: { side: 0.06, fight: 0.05, weak: 0.05 },
      ul: { weight: 0.16, push: 0.12, jolt: 0.1, weak: -0.24 },
      al: { left: 0.14, push: 0.1 },
    },
  },
  {
    late: 2,
    by: {
      cp: {
        land: -0.16,
        weight: -0.18,
        push: -0.08,
        down: 0.06,
        jolt: 0.08,
        weak: 0.28,
        torn: 0.14,
      },
      ct: { side: 0.09, fight: 0.1, push: 0.06, torn: -0.1 },
      cr: { side: 0.07, fight: 0.05, weak: 0.05, torn: -0.06 },
      ur: { weight: 0.14, push: 0.14, jolt: 0.1, weak: -0.22 },
      ar: { right: 0.12, push: 0.1 },
      // Pushing it off, his arms giving as it comes back.
      lx: { side: -0.03, fight: 0.02 },
      ly: { push: 0.06, down: -0.03, fight: 0.03 },
      lz: { push: -0.07, jolt: 0.04, fight: 0.02 },
      rx: { side: -0.03, fight: 0.02 },
      ry: { push: 0.08, down: -0.04, fight: 0.03 },
      rz: { push: -0.06, jolt: 0.04, fight: 0.02 },
    },
  },
  {
    late: 3.2,
    by: {
      np: {
        land: -0.12,
        weight: -0.16,
        push: -0.04,
        jolt: 0.05,
        weak: 0.14,
        teeth: -0.1,
        torn: 0.14,
      },
      nt: { side: -0.07, fight: 0.08, teeth: -0.1 },
      nr: { side: 0.07, fight: 0.05, teeth: -0.09 },
    },
  },
  {
    late: 4.5,
    by: {
      hp: {
        land: -0.16,
        weight: -0.2,
        push: -0.07,
        jolt: 0.09,
        weak: 0.16,
        teeth: -0.14,
        torn: 0.18,
      },
      // His face turned from it, his chin up.
      ht: { weight: -0.12, side: -0.12, fight: 0.14, teeth: -0.16, weak: 0.1 },
      hr: { side: 0.1, fight: 0.08, teeth: -0.1 },
    },
  },
];

/** His hands at its belly, as a stance has his arms. */
export const PUSHES = {
  L: [-0.2, 1.02, -0.47, 0, -1, -0.45, 0.25, 0.3, 0.75, -0.55, 0.45, 0.2, -0.85],
  R: [0.22, 1.08, -0.45, 0, 1, -0.35, 0.3, -0.35, 0.7, -0.6, -0.45, 0.2, -0.85],
} as const;
/** His hands on it: how closed, against slack. */
export const HOLDS = 0.3;
/** How much of a shout each tear takes from him, and his teeth shut on the rest. */
export const SHOUTS = [0.85, 0.1] as const;
