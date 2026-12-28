// The radio's ear: a claw of forged petals on its mast, out of reach over the roof.
import type { Vec3 } from '../../../mesh';
import { cross, unit } from '../../../mesh';
import { facet, rod } from '../../../yard/kit';
import type { Stuff } from '../../stuff';
import { blade, forged, line } from './alloy';
import type { To } from './alloy';

/** Its middle, by the mast (works.ts), and where it listens. */
const [AT, WAY]: Vec3[] = [
  [-30.5, 9.2, -15.5],
  [0.72, 0.4, 0.57],
];
const R = 1.35;

export const dish = (s: Stuff) => {
  const z = unit(WAY);
  const x = unit(cross([0, 1, 0], z));
  const y = cross(z, x);
  const to: To = ([a, b, c]) => [0, 1, 2].map(i => AT[i] + a * x[i] + b * y[i] + c * z[i]) as Vec3;
  const [inner, outer] = [forged(s, 1.25, to), forged(s, 0.85, to)];
  const n = 8;
  const P = (i: number, r: number, c: number): Vec3 => {
    const t = (i * 2 * Math.PI) / n;
    return [r * Math.cos(t), r * Math.sin(t), c];
  };
  for (let i = 0; i < n; i++) {
    for (const [r0, c0, r1, c1] of [
      [0.16, 0, 0.75, 0.16],
      [0.75, 0.16, R, 0.55],
    ]) {
      const q = [P(i, r0, c0), P(i + 1, r0, c0), P(i + 1, r1, c1), P(i, r1, c1)];
      facet(inner, q, [0, 0, -9]);
      facet(outer, q, [0, 0, 9]);
    }
    const t = ((i + 0.5) * 2 * Math.PI) / n;
    const [c, d] = [Math.cos(t), Math.sin(t)];
    blade(
      inner,
      [
        [R * 0.86 * c, R * 0.86 * d, 0.46],
        [R * 1.15 * c, R * 1.15 * d, 0.85],
        [R * 1.18 * c, R * 1.18 * d, 1.35],
      ],
      [0.24, 0.17, 0],
      0.05,
      [c, d, -0.6],
    );
    if (i % 2) {
      line(
        s,
        ([a, b, o]) => to([a * c - b * d, a * d + b * c, 0.02 + a * 0.24 + o]),
        [
          [0.25, 0],
          [0.7, 0],
        ],
        0.02,
        0.05,
      );
    }
  }
  rod(inner, [0, 0, 0], [0, 0, 1], 0.06, 5, 0.03);
  rod(outer, [0, 0, -0.5], [0, 0, 0.02], 0.24, 7, 0.3);
  rod(forged(s, 1), to([0, 0, -0.4]), [-31.6, 8.7, -16.4], 0.1, 6);
};
