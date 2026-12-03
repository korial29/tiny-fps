import { describe, expect, it } from 'vitest';
import { softClip } from './limiter';

describe('softClip', () => {
  it('leaves values up to 0.8 untouched', () => {
    for (const x of [0, 0.1, 0.5, 0.8, -0.3, -0.8]) {
      expect(softClip(x)).toBe(x);
    }
  });
  it('is odd', () => {
    for (const x of [0.2, 0.9, 1.5, 3, 4]) {
      expect(softClip(-x)).toBe(-softClip(x));
    }
  });
  it('never passes 1, and keeps rising', () => {
    let last = 0;
    for (let x = 0; x <= 4; x += 0.05) {
      const y = softClip(x);
      expect(y).toBeLessThanOrEqual(1);
      expect(y).toBeGreaterThanOrEqual(last);
      last = y;
    }
  });
});
