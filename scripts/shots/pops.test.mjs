import { describe, expect, it } from 'vitest';
import { bestShift, popsOf, regions } from './pops.mjs';

/**
 * A w x h picture in 2 x 2 blocks, the pixel mode's art pixels on the screen's grid, each the grey of
 * a fine world (a hash, a pixel wide) at its block's middle, the world moved `dx` pixels right.
 */
const picture = (dx, w = 160, h = 90) => {
  const data = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [s, by] = [(x & ~1) + 1 - dx, Math.floor(y / 2)];
      const g = (Math.imul((s * 73856093) ^ (by * 19349663), 2654435761) >>> 24) & 255;
      data.set([g, g, g, 255], (y * w + x) * 4);
    }
  }
  return { w, h, data };
};

describe('pops', () => {
  it('finds the shift between two frames and counts nothing left after it', () => {
    const [a, b] = [picture(0), picture(6)];
    const [sx, sy] = bestShift(a, b);
    expect([sx, sy]).toEqual([6, 0]);
    expect(regions(a, b, sx, sy)).toEqual({ centre: 0, edges: 0 });
  });

  it('counts a picture moved by a part of its blocks as popping', () => {
    // Moved by an art pixel and a half: its blocks show other points of the world.
    const [a, b] = [picture(0), picture(3)];
    const [r] = popsOf([a, b]);
    expect(r.centre).toBeGreaterThan(10);
  });

  it('leaves a pair that does not move out', () => {
    expect(popsOf([picture(0), picture(0)])).toEqual([]);
  });
});
