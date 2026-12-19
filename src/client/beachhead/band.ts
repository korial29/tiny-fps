// A band swept along a level path (the casemates' walls, the lip over a slit): at each point a
// section rounded at its corners (SECTION), `half` either side of the path and from `y0` to `y1`
// there, so its edges are bevelled; a closed path loops back to its first point, an open one is
// closed by a fan at each end. Rings march along the path with X x Y = -tangent: sweep.ts skin()
// faces them out.
import type { Vec3 } from '../mesh';
import { section, skin, type Paint } from '../shape/sweep';
import { SECTION } from './data';

export const band = (
  o: number[],
  path: [number, number][],
  half: number,
  span: (i: number) => [number, number],
  paint: Paint,
  closed = false,
) => {
  const n = path.length;
  const rings = path.map(([x, z], i) => {
    const [a, b] = [
      path[closed ? (i + n - 1) % n : Math.max(i - 1, 0)],
      path[closed ? (i + 1) % n : Math.min(i + 1, n - 1)],
    ];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const [tx, tz] = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    const [y0, y1] = span(i);
    const c: Vec3 = [x, (y0 + y1) / 2, z];
    return section(c, [-tz, 0, tx], [0, 1, 0], half, (y1 - y0) / 2, SECTION.n, SECTION.e);
  });
  const mid = (r: Vec3[]): Vec3[] => [
    [0, 1, 2].map(k => r.reduce((s, p) => s + p[k], 0) / r.length) as Vec3,
  ];
  skin(o, closed ? [...rings, rings[0]] : [mid(rings[0]), ...rings, mid(rings[n - 1])], paint);
};
