import { describe, expect, it } from 'vitest';
import { STRIDE } from '../mesh';
import { flowers } from './flower';

describe('foliage', () => {
  it('makes a clump of red flowers: whole triangles over the ground, lit from above', () => {
    const o: number[] = [];
    flowers(o, 3, 1, 4, 7);
    expect(o.length % (3 * STRIDE)).toBe(0);
    expect(o.length / (3 * STRIDE)).toBeGreaterThanOrEqual(2 * 11);
    for (let i = 0; i < o.length; i += STRIDE) {
      expect(o[i + 1]).toBeGreaterThan(1.05);
      expect(Math.hypot(o[i] - 3, o[i + 2] - 4)).toBeLessThan(0.8);
      expect(o[i + 4]).toBeGreaterThan(0.9);
    }
    expect(o.filter((_, i) => i % STRIDE == 6).some(r => r > 0.5)).toBe(true);
  });
});
