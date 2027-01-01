// The Dreadnought bitten by a xeno (boss/bite/; the user, 2027-01-01): a machine, which feels no pain. The weight
// throws its servos off; each tear trips them, and they come back by steps, each part at its own beat (`holds`);
// its fist leaves the floor after the thing at its eye, its gun hunts for it, then the power goes. Degrees and metres.
import type { Takes } from '../../boss/bite/bite';
import type { Bits, Key } from '../acts/stance';

export const TAKES: Takes<Key> = [
  {
    late: 0,
    by: {
      px: { side: -0.03 },
      py: { land: -0.08, down: -0.05, jolt: -0.03, push: 0.1, weak: -0.06, torn: -0.03 },
      pz: { land: 0.05, push: -0.05 },
      pp: { land: 3, push: 5, down: -1.5, jolt: -2, weak: -1 },
      pr: { side: 2.5, fight: 2 },
    },
  },
  {
    late: 2,
    holds: 3,
    by: {
      hp: { land: 7, weight: 4, push: 7, jolt: -3, down: -1, weak: -3, torn: -2 },
      hy: { side: 7, fight: 6, push: -5, torn: 9 },
      hr: { side: 2.5, fight: 2, torn: -3 },
      kr: { jolt: 12, push: 5, fight: 4 },
      vr: { jolt: 18, push: 14 },
      dl: { jolt: 22, fight: 10 },
    },
  },
  {
    late: 4,
    holds: 5,
    by: {
      // The gun comes up for it, over and over, and finds no line.
      rx: { land: 6, push: 26, fight: 7, weak: -12 },
      rz: { push: 9, jolt: 8, weak: -4 },
      ex: { push: 24, jolt: -9, fight: 8, weak: -10 },
      kl: { jolt: 15, push: 6, fight: 5 },
      vl: { jolt: 14, push: 18, weak: 8 },
      dr: { jolt: 24, fight: 9 },
    },
  },
  {
    late: 3,
    holds: 4,
    by: {
      // Its eye after the jaws, by jerks.
      nx: { land: 9, weight: 7, push: 5, jolt: -7, fight: 4, weak: -7, teeth: 5, torn: -6 },
      ny: { side: 15, fight: 14, teeth: -12, torn: 14 },
    },
  },
  {
    late: 2,
    by: {
      lx: { push: 9, jolt: -8, fight: 6 },
      lz: { jolt: -7, fight: 4, push: -5 },
      fx: { push: 10, jolt: -9, fight: 6 },
      wx: { jolt: 11, fight: 8 },
      wt: { push: 22, fight: 16, jolt: 18 },
      fa: { jolt: 16, push: 9 },
      fb: { jolt: 20, push: 6, fight: 6 },
      fc: { jolt: 12, push: 12, fight: 5 },
    },
  },
];

/** Its fist off the floor, up at it and open: what that takes from its stunned stance's. */
export const REACHES: Bits = {
  ...{
    on: -1,
    lx: 34,
    lz: -8,
    fx: 48,
    wx: -12,
    fa: -42,
    fb: -46,
    fc: -38,
    ta: -14,
    tb: -18,
    tc: -10,
  },
};
/** How much harder its engine shakes as it fights. */
export const SHAKES = 1.5;
