import { describe, expect, it } from 'vitest';
import { HIGHLINE, ROOFTOPS } from '../../shared/map';
import { STRIDE } from '../mesh';
import { supports } from './supports';
import { LOWLINE_ROOF, MIDTOWN_X, PLAZA_X, RAISED, SIGN_COLUMNS, ZED } from './data';
import { mirror } from './parts';

const has = (min: number[], max: number[]) =>
  HIGHLINE.brushes.some(
    b =>
      b.min.every((v, i) => Math.abs(v - min[i]) < 1e-9) &&
      b.max.every((v, i) => Math.abs(v - max[i]) < 1e-9),
  );

describe('supports', () => {
  it('holds up brushes that are in Highline as written, and their twins across the line', () => {
    for (const [min, max] of Object.values(RAISED)) {
      expect(has(min, max)).toBe(true);
      expect(has([min[0], min[1], ZED - max[2]], [max[0], max[1], ZED - min[2]])).toBe(true);
    }
    for (const x of MIDTOWN_X) {
      expect(HIGHLINE.brushes.some(b => b.min[0] == x && b.min[1] == 19 && b.min[2] == 209)).toBe(
        true,
      );
    }
    for (const x of PLAZA_X) {
      expect(HIGHLINE.brushes.some(b => b.min[0] == x && b.min[1] == 15 && b.min[2] == 135)).toBe(
        true,
      );
    }
  });

  it('draws whole triangles on Highline, mirrored, and nothing on another map', () => {
    const v = supports(HIGHLINE);
    expect(v.length).toBeGreaterThan(0);
    expect(v.length % (3 * STRIDE)).toBe(0);
    expect(supports(ROOFTOPS)).toEqual([]);
    const zs = Array.from({ length: v.length / STRIDE }, (_, i) => v[i * STRIDE + 2]);
    expect(zs.filter(z => z > ZED / 2 + 1).length).toBe(zs.filter(z => z < ZED / 2 - 1).length);
  });

  it('mirrors a vertex across z = 120 and turns its normal', () => {
    const v = [1, 2, 200, 0, 0, 1, 0, 0, 10, 0.5];
    expect(mirror(v)).toEqual([1, 2, 40, 0, 0, -1, 0, 0, 10, 0.5]);
  });

  it('stands the sign on a column under each end, inside its footprint, on the roof', () => {
    const [min, max] = RAISED.sign;
    expect(SIGN_COLUMNS.every(x => x > min[0] && x < max[0])).toBe(true);
    expect(
      HIGHLINE.brushes.some(
        b =>
          b.max[1] == LOWLINE_ROOF &&
          b.min[0] <= min[0] &&
          b.max[0] >= max[0] &&
          b.min[2] <= min[2] &&
          b.max[2] >= max[2],
      ),
    ).toBe(true);
  });
});
