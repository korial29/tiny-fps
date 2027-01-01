// The Jarl bitten by a xeno (boss/bite/; the user, 2027-01-01), heavy and furious: thrown back by its weight, he
// surges up against it with his whole back each time he shoves, wrenches his head away from its jaws, heaves at the
// axe it does not let him lift; each tear takes some of it out of him. Radians and metres.
import type { Takes } from '../../boss/bite/bite';
import type { ManKey } from '../../boss/bite/man';

export const TAKES: Takes<ManKey> = [
  {
    late: 0,
    by: {
      px: { side: -0.035, fight: 0.03 },
      pz: { land: 0.03, push: -0.08, jolt: -0.015, weak: 0.03 },
      pp: { land: -0.08, weight: -0.06, push: -0.07, jolt: 0.05, weak: 0.05 },
      pt: { side: 0.05, fight: 0.06 },
      pr: { side: 0.04, fight: 0.04 },
      tl: { jolt: 0.16, push: -0.14, fight: 0.1 },
      tr: { jolt: 0.2, push: -0.12, fight: 0.12 },
    },
  },
  {
    late: 1.5,
    by: {
      sp: { land: -0.1, weight: -0.07, push: -0.09, down: 0.05, jolt: 0.05, weak: 0.1, torn: 0.08 },
      st: { side: 0.064, fight: 0.064 },
      sr: { side: 0.056, fight: 0.04, weak: -0.024 },
      ul: { weight: 0.14, push: 0.16, jolt: 0.1, weak: -0.14 },
      al: { left: 0.16, push: -0.1, jolt: 0.08 },
    },
  },
  {
    late: 2.8,
    by: {
      cp: {
        land: -0.13,
        weight: -0.08,
        push: -0.11,
        down: 0.06,
        jolt: 0.06,
        weak: 0.12,
        torn: 0.1,
      },
      ct: { side: 0.09, fight: 0.09, push: -0.06, torn: 0.075 },
      cr: { side: 0.064, fight: 0.048, torn: 0.048 },
      ur: { weight: 0.1, push: 0.22, jolt: 0.1, weak: -0.12 },
      ar: { push: -0.12, jolt: 0.1, fight: 0.06 },
      ly: { push: 0.07, side: 0.03, fight: 0.04 },
      lz: { push: -0.09, jolt: 0.04, fight: 0.03 },
      lx: { side: -0.03, fight: 0.03 },
      // He hauls at the axe, and it drops back.
      ry: { push: 0.17, jolt: 0.03, land: 0.04, fight: 0.04 },
      rz: { push: -0.05, land: 0.05, fight: 0.04 },
      rx: { side: -0.02, push: 0.04 },
    },
  },
  {
    late: 4.5,
    by: {
      np: {
        land: -0.1,
        weight: -0.14,
        push: -0.05,
        jolt: 0.05,
        weak: 0.04,
        teeth: -0.1,
        torn: 0.12,
      },
      nt: { side: -0.098, fight: 0.112, teeth: 0.112 },
      nr: { side: 0.084, fight: 0.056, teeth: 0.098 },
    },
  },
  {
    late: 6,
    by: {
      hp: {
        land: -0.13,
        weight: -0.15,
        push: -0.08,
        jolt: 0.08,
        weak: 0.08,
        teeth: -0.12,
        torn: 0.14,
      },
      // Away from its jaws, and back.
      ht: { side: -0.156, fight: 0.169, teeth: 0.156 },
      hr: { side: 0.112, fight: 0.084, teeth: 0.126 },
    },
  },
];

/** His left hand in its flank, as a stance has his arm; how much of the way there. */
export const CLUTCH = [-0.27, 0.98, -0.5, 0, -1, -0.15, 0.35, 0.55, 0.1, 0, 0.15, 1, -0.3];
/** He strains under it: so much of strained() at his hardest. */
export const STRAINS = 0.9;
