import { describe, expect, it } from 'vitest';
import { FRAME, ISLETS, SPIRES, STEPS, isletOf, walked } from '../../shared/beach';
import { STRIDE } from '../mesh';
import { islets, spires } from './islet';

const [stepsMesh, spiresMesh] = [islets(walked), spires(walked)];
const forms = [
  ...STEPS.map(l => ({ l, o: stepsMesh, all: [...ISLETS, ...STEPS] })),
  ...SPIRES.map(l => ({ l, o: spiresMesh, all: SPIRES })),
];

/** Distance over outline of a point from a form's centre. */
const ratio = (l: number[], x: number, z: number) => {
  const [dx, dz] = [x - l[0], z - l[1]];
  const d = Math.hypot(dx, dz);
  return d < 1e-6 ? 0 : d / isletOf(l).outline(dx / d, dz / d);
};

/** The drawn vertices of a form (those nearest to it among its mesh's forms): [height, ratio]. */
const rel = (o: number[], l: number[], all: number[][]) => {
  const out: number[][] = [];
  for (let i = 0; i < o.length; i += STRIDE) {
    const r = ratio(l, o[i], o[i + 2]);
    if (r > 0 && all.every(m => m === l || ratio(m, o[i], o[i + 2]) >= r)) {
      out.push([o[i + 1], r]);
    }
  }
  return out;
};

/** How wide the form is on average, as a share of its outline, from y0 to y1 (a few fallen blocks barely move it). */
const widest = (vs: number[][], y0: number, y1: number) => {
  const r = vs.filter(v => v[0] >= y0 && v[0] <= y1).map(v => v[1]);
  return r.reduce((a, b) => a + b, 0) / Math.max(1, r.length);
};

describe('Landfall islets', () => {
  it('has no pointed base: as wide at the water as up the walls, wider under it', () => {
    for (const { l, o, all } of forms) {
      const half = (FRAME.water + isletOf(l).mid) / 2;
      const vs = rel(o, l, all);
      const wall = widest(vs, half - 0.4, half + 0.4);
      const atWater = widest(vs, FRAME.water - 0.3, FRAME.water + 0.3);
      const under = widest(vs, FRAME.water - 1.3, FRAME.water - 0.7);
      expect(atWater, `form ${l[4]} at the water`).toBeGreaterThanOrEqual(wall - 0.02);
      expect(under, `form ${l[4]} under the water`).toBeGreaterThan(atWater);
    }
  });

  it('keeps the drawn walls within the outline the boxes follow', () => {
    for (const { l, o } of forms) {
      const { outline } = isletOf(l);
      for (let i = 0; i < o.length; i += STRIDE) {
        const [dx, dz] = [o[i] - l[0], o[i + 2] - l[1]];
        const d = Math.hypot(dx, dz);
        const r = outline(dx / d, dz / d);
        // Only the vertices this form owns: not another's, nor a fallen block's (past 1.3 outlines).
        if (o[i + 1] > 0.5 && d > 1e-6 && d / r < 1.3) {
          expect(d, `form ${l[4]}`).toBeLessThan(r + 0.15);
        }
      }
    }
  });
});
