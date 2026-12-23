import { describe, expect, it } from 'vitest';
import { raster } from './raster';

/** A triangle in mesh.ts's layout, facing up, of colour (r, g, b). */
const tri = (y: number, [r, g, b]: number[]) =>
  [
    [-1, y, -1],
    [1, y, -1],
    [0, y, 1],
  ].flatMap(p => [...p, 0, 1, 0, r, g, -1, b]);

describe('a model’s picture', () => {
  const at = (px: Uint8ClampedArray, x: number, y: number) => [
    ...px.slice((y * 32 + x) * 4, (y * 32 + x) * 4 + 4),
  ];

  it('draws the triangles in their colour, lined and clear round them', () => {
    const px = raster(tri(0, [1, 0, 0]), 32);
    const [r, g, b, a] = at(px, 16, 16);
    expect(r).toBeGreaterThan(150);
    expect([g, b, a]).toEqual([0, 0, 255]);
    expect(at(px, 0, 0)).toEqual([0, 0, 0, 0]);
    expect(Array.from({ length: 1024 }, (_, i) => px[i * 4 + 3])).toContain(254);
  });

  it('keeps the nearer of two, whichever comes first', () => {
    const [low, high] = [tri(0, [1, 0, 0]), tri(0.4, [0, 1, 0])];
    for (const v of [
      [...low, ...high],
      [...high, ...low],
    ]) {
      expect(at(raster(v, 32), 16, 14)[0]).toBe(0);
    }
  });
});
