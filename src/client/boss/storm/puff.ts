// A puff of dust, steam or smoke as the bosses' effects write it: a ball of few sides, unlit (layer -2: lit and
// inked they were boulders), darker under. Plain numbers in and out, nothing allocated (rules 4 and 6,
// docs/PERFORMANCE.md).
import { STRIDE, smooth } from '../../mesh';
import type { Floats } from '../../verts';

/** A ball of radius 1 in `sides`: x, y, z and its normal each. Made once. */
export const ball = (sides: number): Float64Array =>
  Float64Array.from(
    smooth(
      [
        [0, -1],
        [0.8, -0.55],
        [0.8, 0.55],
        [0, 1],
      ],
      sides,
    ),
  );

/** The same, rounder from everywhere: a solid of twenty triangles. */
export const clod = (): Float64Array => {
  const g = (1 + Math.sqrt(5)) / 2;
  const at = [-1, 1].flatMap(a =>
    [-g, g].flatMap(b => [
      [0, a, b],
      [a, b, 0],
      [b, 0, a],
    ]),
  );
  const near = (p: number[], q: number[]) =>
    Math.abs(Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) - 2) < 1e-6;
  const l = Math.hypot(1, g);
  const out: number[] = [];
  at.forEach((p, i) =>
    at.forEach((q, j) =>
      at.forEach((r, k) => {
        if (i < j && j < k && near(p, q) && near(q, r) && near(p, r)) {
          out.push(...[p, q, r].flatMap(v => [...v, ...v].map(c => c / l)));
        }
      }),
    ),
  );
  return Float64Array.from(out);
};

/** Writes the ball `b` of radius `size` round (x, y, z), a little flat, `tint` times `rgb` and `under` of that at its foot; where the next goes. */
export const puff = (
  a: Floats,
  w: number,
  b: Float64Array,
  x: number,
  y: number,
  z: number,
  size: number,
  rgb: readonly number[],
  tint: number,
  under: number,
): number => {
  for (let i = 0; i < b.length; i += 6) {
    a[w] = x + b[i] * size;
    a[w + 1] = y + b[i + 1] * size * 0.75;
    a[w + 2] = z + b[i + 2] * size;
    const shade = b[i + 1] < 0 ? tint * under : tint;
    a[w + 3] = b[i + 3];
    a[w + 4] = b[i + 4];
    a[w + 5] = b[i + 5];
    a[w + 6] = rgb[0] * shade;
    a[w + 7] = rgb[1] * shade;
    a[w + 8] = -2;
    a[w + 9] = rgb[2] * shade;
    w += STRIDE;
  }
  return w;
};
