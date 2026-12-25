// The scene's vertices the storm writes by index, plain numbers in and out: nothing allocated (rules
// 4 and 6, docs/PERFORMANCE.md). Unlit, as the tracer's glow (beams/geometry.ts vert()).
import { STRIDE } from '../../mesh';
import type { Floats } from '../../verts';

/** Numbers a vertex takes. */
export const POINT = STRIDE;

type Rgb = readonly number[];

/** Writes a glowing vertex at `w` in `a`, `k` times as bright as `rgb`; where the next goes. */
export const point = (
  a: Floats,
  w: number,
  x: number,
  y: number,
  z: number,
  rgb: Rgb,
  k = 1,
): number => {
  a[w] = x;
  a[w + 1] = y;
  a[w + 2] = z;
  a[w + 3] = 0;
  a[w + 4] = 1;
  a[w + 5] = 0;
  a[w + 6] = rgb[0] * k;
  a[w + 7] = rgb[1] * k;
  a[w + 8] = -2;
  a[w + 9] = rgb[2] * k;
  return w + POINT;
};

/** The unit circle in `n` segments, its first point again at the end: x then z, made once. */
export const circle = (n: number): Float64Array =>
  Float64Array.from({ length: 2 * (n + 1) }, (_, i) => {
    const a = (2 * Math.PI * ((i >> 1) % n)) / n;
    return i & 1 ? Math.sin(a) : Math.cos(a);
  });

/** Writes a flat fan of radius `r` round (x, z) at the height `y`: `n` triangles over `c` (circle(n)). */
export const fan = (
  a: Floats,
  w: number,
  c: Float64Array,
  x: number,
  y: number,
  z: number,
  r: number,
  rgb: Rgb,
  k = 1,
): number => {
  for (let i = 0; i + 3 < c.length; i += 2) {
    w = point(a, w, x, y, z, rgb, k);
    w = point(a, w, x + c[i] * r, y, z + c[i + 1] * r, rgb, k);
    w = point(a, w, x + c[i + 2] * r, y, z + c[i + 3] * r, rgb, k);
  }
  return w;
};

/** Writes a flat band round (x, z) from the radius `r0`, coloured `in0`, to `r1`, coloured `out1`. */
export const band = (
  a: Floats,
  w: number,
  c: Float64Array,
  x: number,
  y: number,
  z: number,
  r0: number,
  r1: number,
  in0: Rgb,
  out1: Rgb,
  k = 1,
): number => {
  for (let i = 0; i + 3 < c.length; i += 2) {
    const ax = c[i];
    const az = c[i + 1];
    const bx = c[i + 2];
    const bz = c[i + 3];
    w = point(a, w, x + ax * r0, y, z + az * r0, in0, k);
    w = point(a, w, x + ax * r1, y, z + az * r1, out1, k);
    w = point(a, w, x + bx * r1, y, z + bz * r1, out1, k);
    w = point(a, w, x + ax * r0, y, z + az * r0, in0, k);
    w = point(a, w, x + bx * r1, y, z + bz * r1, out1, k);
    w = point(a, w, x + bx * r0, y, z + bz * r0, in0, k);
  }
  return w;
};
