import { describe, expect, it } from 'vitest';
import { HIGHLINE } from '../../shared/map';
import { TEX } from '../../shared/types';
import { build } from '../../shared/world';
import { STRIDE } from '../mesh';
import { palette } from '../render/level';
import { city } from '../city/drawn';
import { brush, worldOf } from '../../../test/render';
import { bevel, chamferOf, topChamferOf } from './bevel';
import { CHAMFER, TOP_CHAMFER } from './data';

const points = (v: number[]) =>
  Array.from({ length: v.length / STRIDE }, (_, i) => v.slice(i * STRIDE, i * STRIDE + 3));
const normals = (v: number[]) =>
  Array.from({ length: v.length / STRIDE }, (_, i) => v.slice(i * STRIDE + 3, i * STRIDE + 6));
const draw = (w: ReturnType<typeof worldOf>) => bevel(w, palette(w));

describe('chamferOf', () => {
  it('cuts a building by CHAMFER, a crate by a tenth of its smallest size, and leaves a thin slab square', () => {
    expect(chamferOf({ min: [0, -30, 0], max: [20, 26, 20] })).toBe(CHAMFER);
    expect(chamferOf({ min: [0, 0, 0], max: [3, 1.4, 3] })).toBeCloseTo(0.14);
    expect(chamferOf({ min: [0, 0, 0], max: [40, 0.12, 0.5] })).toBe(0);
  });
});

describe('topChamferOf', () => {
  it('caps a building at TOP_CHAMFER and keeps a small crate its own smaller share', () => {
    expect(topChamferOf({ min: [0, -30, 0], max: [20, 26, 20] })).toBe(TOP_CHAMFER);
    expect(chamferOf({ min: [0, -30, 0], max: [20, 26, 20] })).toBe(CHAMFER);
    expect(topChamferOf({ min: [0, 0, 0], max: [1, 1, 1] })).toBeCloseTo(0.1);
  });
});

describe('bevel', () => {
  const lone = worldOf([brush([0, 0, 0], [4, 3, 6], { top: TEX.STEEL, side: TEX.CONCRETE })]);

  it('draws whole triangles, every point on or inside the brush', () => {
    const v = draw(lone);
    expect(v.length % (3 * STRIDE)).toBe(0);
    for (const [x, y, z] of points(v)) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(4);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(3);
      expect(z).toBeGreaterThanOrEqual(0);
      expect(z).toBeLessThanOrEqual(6);
    }
  });

  it('cuts a lone brush’s vertical corners and top edges: slanted normals, unit long', () => {
    const ns = normals(draw(lone));
    for (const n of ns) {
      expect(Math.hypot(...n)).toBeCloseTo(1, 5);
    }
    expect(ns.some(([x, y, z]) => x != 0 && z != 0 && y == 0)).toBe(true);
    expect(ns.some(([x, y]) => x != 0 && y > 0)).toBe(true);
  });

  it('leaves square the edges another brush touches, so joined walls stay seamless', () => {
    const pair = worldOf([brush([0, 0, 0], [4, 3, 6]), brush([4, 0, 0], [8, 3, 6])]);
    const v = draw(pair);
    // Nothing slants toward the face they share.
    for (const [x, , z] of points(v)) {
      expect(x == 4 || Math.abs(x - 4) > 0.2 || z == 0 || z == 6).toBe(true);
    }
    expect(normals(v).some(([x, y]) => Math.abs(x) > 0 && Math.abs(x) < 1 && y > 0)).toBe(true);
  });

  it('draws only the first n brushes, with level()’s tint packing', () => {
    const w = worldOf([
      brush([0, 0, 0], [4, 3, 6], { tint: [1, 0, 0] }),
      brush([9, 0, 0], [12, 3, 6]),
    ]);
    const one = bevel(w, palette(w), 1);
    expect(points(one).every(([x]) => x <= 4)).toBe(true);
    expect(one[9]).toBe(3);
  });

  it('draws Highline’s brushes in whole triangles', () => {
    const d = city(build(HIGHLINE));
    expect(bevel(d, palette(d), HIGHLINE.brushes.length).length % (3 * STRIDE)).toBe(0);
  });
});
