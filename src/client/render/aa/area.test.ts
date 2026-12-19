import { describe, expect, it } from 'vitest';
import { area, areaTexture } from './area';
import { SMAA_SEARCH } from './data';

describe('SMAA area texture (made at load)', () => {
  it('blends nothing without a crossing edge', () => {
    expect(area(0, 0, 3, 4)).toEqual([0, 0]);
  });
  it('blends the pixel toward its neighbour where the outline rises on its side', () => {
    // A crossing on the pixel's side at the run's end: the outline climbs into the pixel's row
    // over the half of the run nearer that end, not the other half.
    const [up, down] = area(0, 1, 7, 0);
    expect(down).toBe(0);
    expect(up).toBeCloseTo(0.4375, 4);
    expect(area(0, 1, 0, 7)).toEqual([0, 0]);
    // On the neighbour's side: the neighbour blends toward the pixel instead.
    expect(area(0, 2, 7, 0)[0]).toBe(0);
    expect(area(0, 2, 7, 0)[1]).toBeCloseTo(0.4375, 4);
  });
  it('draws a Z straight from end to end, mirrored about its middle', () => {
    for (let l = 0; l < 8; l++) {
      const [a, b] = area(2, 1, l, 7 - l);
      const [c, d] = area(2, 1, 7 - l, l);
      expect(a + b).toBeCloseTo(c + d, 6);
    }
    expect(area(2, 1, 0, 7)[1]).toBeGreaterThan(0);
    expect(area(2, 1, 7, 0)[0]).toBeGreaterThan(0);
  });
  it('lays the 9 pairs of ends side by side, in RG bytes', () => {
    const n = SMAA_SEARCH + 1;
    const t = areaTexture(SMAA_SEARCH);
    expect(t.length).toBe(9 * n * n * 2);
    // Pair (0, 1): the third square; its pixel 7 from the start, 0 from the end.
    const at = (0 * 9 * n + 1 * n + 7) * 2;
    expect(t[at]).toBe(Math.round(area(0, 1, 7, 0)[0] * 255));
    expect(Math.max(...t)).toBeLessThanOrEqual(128);
  });
});
