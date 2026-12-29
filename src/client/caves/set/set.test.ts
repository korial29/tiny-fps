import { beforeAll, describe, expect, it } from 'vitest';
import { carving, spanAt } from '../../../shared/caves/layout';
import { CAVES_PLACES } from '../../../shared/caves/places';
import { sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { MOUTH } from '../day/data';
import { BEND_ROCKS, FALL_ROCKS } from './data';
import { eggs } from './nest';

// The rock cut once, before the tests: past their 10 s on a loaded machine.
beforeAll(() => void carving(), 60_000);

describe('the pieces set by hand', () => {
  it('lets its rocks in a wall: none stands out by more than 0.6 m', () => {
    for (const [x, y, z, r] of [...FALL_ROCKS, ...BEND_ROCKS, ...MOUTH]) {
      const rock = [0, 1, 2, 3, 4, 5, 6, 7].some(
        a =>
          !spanAt(
            x + (r + 0.6) * Math.cos(a * 0.785),
            Math.max(y, 0.6) + 0.2,
            z + (r + 0.6) * Math.sin(a * 0.785),
          ),
      );
      expect(rock, `${x} ${y} ${z}`).toBe(true);
    }
  });

  it('puts the eggs on the nest’s floor, under a leap’s knee, off the finds and the lairs', () => {
    const all = eggs();
    const keep = [
      ...CAVES_PLACES.finds.map(f => f.at as Vec3),
      ...CAVES_PLACES.ambushes.flatMap(a => a.lairs.map(l => l.at as Vec3)),
    ];
    expect(all.length).toBeGreaterThan(20);
    for (const { p, h } of all) {
      expect(spanAt(p[0], p[1] + 0.5, p[2])?.[0]).toBe(p[1]);
      expect(h).toBeLessThan(0.75);
      expect(Math.min(...keep.map(k => Math.hypot(...sub(k, p))))).toBeGreaterThan(1.2);
    }
  });
});
