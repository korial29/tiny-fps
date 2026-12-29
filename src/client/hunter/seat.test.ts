import { describe, expect, it } from 'vitest';
import { body } from '../skin/pose';
import { seated } from './seat';

describe('the hips the Hunter is sculpted on', () => {
  it('stay as they were when the marine got a smaller seat, the rest his (2026-12-29)', () => {
    for (const lod of [0, 1, 3]) {
      const [his, own] = [body(lod), seated(body(lod), lod)];
      const back = (v: Float32Array, y: number) =>
        Math.max(
          ...Array.from(own.w, (_, i) => (Math.abs(v[6 * i + 1] - y) < 1e-4 ? v[6 * i + 2] : -1)),
        );
      expect(back(own.v, 0.93)).toBeCloseTo(0.15, 4);
      expect(back(his.v, 0.93)).toBeLessThan(0.14);
      // The far one has no ring at 0.85.
      if (lod) {
        expect(back(own.v, 0.85)).toBeCloseTo(0.148, 4);
      }
      expect(own.t).toBe(his.t);
      for (let i = 0; i < own.w.length; i++) {
        const y = his.v[6 * i + 1];
        if (y < 0.7 || y > 1.06) {
          expect(own.v.slice(6 * i, 6 * i + 3)).toEqual(his.v.slice(6 * i, 6 * i + 3));
        }
      }
    }
  });
});
