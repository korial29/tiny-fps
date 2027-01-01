// Kazehime bitten by a xeno (boss/bite/; the user, 2027-01-01): light, she is thrown about by it as cloth is; she
// gives, arches away and comes back late, each part well after the one before (her springs add to it), her fans
// between it and her; then she goes limp. Degrees and metres.
import type { Takes } from '../../boss/bite/bite';
import type { Key } from '../acts/stance';

export const TAKES: Takes<Key> = [
  {
    late: 0,
    by: {
      px: { side: -0.06, fight: 0.04 },
      pz: { land: 0.07, push: -0.05, weak: 0.03 },
      py: { push: 0.09, down: -0.02 },
      pp: { land: 9, weight: 5, push: 7, jolt: -4, weak: -5 },
      pt: { side: 9, fight: 7, torn: 6 },
      pr: { side: 7, fight: 5 },
    },
  },
  {
    late: 2,
    by: {
      cp: { land: 16, weight: 13, push: 11, down: -5, jolt: -5, weak: -11, torn: -4 },
      ct: { side: 13, fight: 11, torn: 9 },
      cr: { side: 9, fight: 7, torn: 5 },
    },
  },
  {
    late: 4,
    by: {
      np: { land: 9, weight: 11, push: 6, jolt: -4, weak: -6, teeth: 7, torn: -8 },
      nt: { side: -9, fight: 10, teeth: 9 },
      nr: { side: 6, fight: 5, teeth: 6 },
    },
  },
  {
    late: 6,
    by: {
      hp: { land: 14, weight: 15, push: 8, jolt: -7, weak: -8, teeth: 10, torn: -13 },
      ht: { side: -13, fight: 15, teeth: 15 },
      hr: { side: 8, fight: 8, teeth: 7 },
    },
  },
  {
    late: 3,
    by: {
      rsx: { push: 13, down: -6, fight: 8 },
      rsz: { land: 16, side: -6, fight: 7, torn: 9 },
      rex: { push: -14, jolt: 9, fight: 9 },
      rwx: { jolt: 12, fight: 7 },
      or: { jolt: 0.25, torn: -0.1 },
    },
  },
  {
    late: 6,
    by: {
      lsx: { push: 15, down: -7, fight: 9 },
      lsz: { land: 20, side: 7, fight: 8, torn: 12 },
      lex: { push: -16, jolt: 10, fight: 8 },
      lwx: { jolt: 10, fight: 8 },
      ol: { jolt: 0.2, torn: -0.25 },
    },
  },
];
