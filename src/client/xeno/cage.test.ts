import { describe, expect, it } from 'vitest';
import { STRIDE } from '../mesh';
import { ribs } from './body';

/** The widest the cage's vertices reach to a side between two heights up the chest joint. */
const reach = (lo: number, hi: number) => {
  const out: number[] = [];
  ribs(out, [0, 0, 0], [0, 0, 0, 1], 3);
  let w = 0;
  for (let i = 0; i < out.length; i += STRIDE) {
    if (out[i + 1] >= lo && out[i + 1] <= hi) {
      w = Math.max(w, Math.abs(out[i]));
    }
  }
  return w;
};

describe('the xeno rib cage', () => {
  // 2026-12-10, the user: the lower cage stood out at the sides. It tapers toward the waist, and
  // the rows under the pecs keep the pecs' breadth.
  it('tapers: its lowest rows narrower than the rows under the pecs', () => {
    expect(reach(-0.12, -0.06)).toBeLessThan(reach(0.12, 0.18));
  });
});
