import { describe, expect, it } from 'vitest';
import { outlined, SHAPES } from './cursors';
import { MARK_PX } from './data';

describe('the tactics cursors', () => {
  it('are 16 to 28 CSS pixels, each fill pixel outlined, the hot spot on the shape', () => {
    for (const [kind, s] of Object.entries(SHAPES)) {
      const o = outlined(s);
      const size = Math.max(o.rows.length, o.rows[0].length) * MARK_PX;
      expect(size, kind).toBeGreaterThanOrEqual(16);
      expect(size, kind).toBeLessThanOrEqual(28);
      // Every fill pixel's neighbours are fill or outline: never bare against the ground.
      o.rows.forEach((row, j) =>
        [...row].forEach((c, i) => {
          if (c === '1') {
            for (const [di, dj] of [
              [1, 0],
              [-1, 0],
              [0, 1],
              [0, -1],
            ]) {
              expect(o.rows[j + dj][i + di], kind).not.toBe('.');
            }
          }
        }),
      );
      const [hx, hy] = o.hot;
      expect(hx).toBeLessThan(o.rows[0].length);
      expect(hy).toBeLessThan(o.rows.length);
    }
  });
});
