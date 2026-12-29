import { describe, expect, it } from 'vitest';
import { spanAt } from '../../../shared/caves/layout';
import { CAVES_PLACES } from '../../../shared/caves/places';
import type { Vec3 } from '../../mesh';
import { sub } from '../../mesh';
import { add } from '../dress/shapes';
import { drowned } from '../flow/stretch';
import { lampsOf } from '../light';
import type { Lamp } from '../light';

// Those of the drowned tunnel are nobody's way on foot (dive/).
const all = lampsOf().filter(l => l.great);
const great = all.filter(l => !drowned(l.foot));
/** Points up a cluster, to its tallest one's tip. */
const spine = ({ foot, out, great: c }: Lamp): Vec3[] =>
  [0, 0.25, 0.5, 0.75, 1].map(t => add(foot, out, t * c!.h));
const far = (a: Vec3, b: Vec3) => Math.hypot(...sub(a, b));
const name = (l: Lamp) => `${l.great!.hue} at ${l.foot.map(v => v.toFixed(1)).join(' ')}`;

describe('the great crystals', () => {
  it('grow out of the rock, 1 to 5 m tall, five hues or more', () => {
    for (const l of all) {
      expect(spanAt(...add(l.foot, l.out, 0.5)), name(l)).toBeTruthy();
      expect(l.great!.h).toBeGreaterThanOrEqual(1);
      expect(l.great!.h).toBeLessThanOrEqual(5);
    }
    expect(new Set(great.map(l => l.great!.hue)).size).toBeGreaterThanOrEqual(5);
  });

  it('stand over a leap’s reach, or against a wall’s foot', () => {
    for (const l of great) {
      if (l.great!.on === 'rock') {
        for (const p of spine(l)) {
          const s = spanAt(...p);
          expect(s ? p[1] - s[0] : 9, name(l)).toBeGreaterThan(2.6);
        }
      } else {
        // At a man's height, no further off its wall than his own width.
        expect(Math.hypot(l.out[0], l.out[2]) * 1.8, name(l)).toBeLessThan(0.6);
      }
    }
  });

  it('leave the brood its lairs and its way over the ceiling, and hide no find', () => {
    const lairs = CAVES_PLACES.ambushes.flatMap(a => a.lairs.map(l => l.at as Vec3));
    const [[ax, , az], [bx, , bz]] = CAVES_PLACES.scenes.find(s => s.kind === 'ceiling')!.path;
    for (const l of great) {
      for (const p of spine(l)) {
        for (const o of [...lairs, ...CAVES_PLACES.finds.map(f => f.at as Vec3)]) {
          expect(far(p, o), name(l)).toBeGreaterThan(1.5);
        }
        const t = Math.min(
          1,
          Math.max(
            0,
            ((p[0] - ax) * (bx - ax) + (p[2] - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2),
          ),
        );
        const off = Math.hypot(p[0] - ax - t * (bx - ax), p[2] - az - t * (bz - az));
        expect(p[1] < 17 || off > 1.8, name(l)).toBe(true);
      }
    }
  });
});
