import { describe, expect, it } from 'vitest';
import { BOMB_WIND } from '../../../shared/ninja/constants';
import { TICK_HZ } from '../../../shared/constants/core';
import { STRIDE } from '../../mesh';
import { AT } from '../motion';
import { flow } from './flow';
import { burning, tumbling } from './fuse';
import { bomb } from './model';
import { OWN, SEEN } from './motions';

/** The kunai's vertices at each level of detail, whose place the bomb took. */
const KUNAI = [504, 1188, 2304];

describe("the ninja's explosive bomb", () => {
  it('costs no more than the kunai did, its lit fuse included', () => {
    for (const lod of [0, 1, 2] as const) {
      const fuse: number[] = [];
      burning(fuse, [0, 0, 0], 1, lod);
      expect((bomb(lod).length + fuse.length) / STRIDE).toBeLessThanOrEqual(KUNAI[lod]);
    }
  });

  it('leaves the hand on the tick that the wind-up ends', () => {
    expect(AT.BOMB).toBeGreaterThanOrEqual(BOMB_WIND / TICK_HZ);
    expect(AT.BOMB).toBeLessThanOrEqual((BOMB_WIND + 1) / TICK_HZ);
  });

  it('grows from its size in the hand over the start of its flight', () => {
    const size = (tail: number) => {
      const out: number[] = [];
      tumbling(out, [0, 0, 0], true, 0, tail);
      let r = 0;
      for (let i = 0; i < out.length; i += STRIDE) {
        r = Math.max(r, Math.hypot(out[i], out[i + 1], out[i + 2]));
      }
      return r;
    };
    expect(size(5)).toBeCloseTo(1.5 * size(0), 6);
    expect(size(0.6)).toBeLessThan(size(5));
  });

  it('never stops the hand between the click and its way back', () => {
    for (const m of [OWN.BOMB, SEEN.BOMB, OWN.SMOKE, SEEN.SMOKE]) {
      const keys = m.keys.map(k => [k[0], ...k[1]]);
      for (let t = 0.03; t < m.out[0] - 0.08; t += 0.01) {
        const [a, b] = [flow(keys, t), flow(keys, t + 0.03)];
        expect(Math.hypot(...a.map((v, i) => v - b[i]))).toBeGreaterThan(0.004);
      }
    }
  });
});
