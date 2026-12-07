// Closed and flat solids of one colour: a box between two corners and a disc facing a way.
// Designed from brick.ts box(), hulk/common.ts box(), highline/escape.ts box() (on
// render/prims/box.ts boxFaces()), and from the discs of hunter/harpoon/lathe.ts, flag.ts,
// beams/geometry.ts and moonbase/moonhull.ts. The capsule is mesh.ts capsule(), the drum
// render/prims/drum.ts; the rod and the ring are in shape/lathe.ts.
import { tri } from '../flag/flag';
import type { Vec3 } from '../mesh';
import { boxFaces } from '../render/prims/box';
import { quadTris } from '../render/prims/quad';
import type { Out } from '../verts';

/**
 * A box of one colour (r, g, b) between the corners `lo` and `hi`, its faces outward and flat
 * shaded, less those whose bit is in `skip`: 1 and 2 its low and high z, 4 and 8 y, 16 and 32 x.
 * Faces in boxFaces()'s order, each as its triangles 0 1 2 and 0 2 3. brick.ts box().
 */
export const box = (o: Out, lo: Vec3, hi: Vec3, rgb: number[], skip = 0) =>
  boxFaces(lo, hi, skip, q => quadTris(q, (a, b, c) => tri(o, a, b, c, rgb)));

/**
 * A flat disc into `out` of radius `r` round `at`, facing `d` (unit), `e` a unit across it where
 * the rim starts: a fan of `n` triangles from the middle, each wound to face `d`, every normal `d`,
 * in `rgb` on `layer`. hunter/harpoon/lathe.ts disc().
 */
export const disc = (
  out: number[],
  at: Vec3,
  d: Vec3,
  e: Vec3,
  r: number,
  n: number,
  rgb: number[],
  layer = -1,
) => {
  const f: Vec3 = [d[1] * e[2] - d[2] * e[1], d[2] * e[0] - d[0] * e[2], d[0] * e[1] - d[1] * e[0]];
  const rim = (a: number) =>
    [0, 1, 2].map(k => at[k] + (e[k] * Math.cos(a) + f[k] * Math.sin(a)) * r) as Vec3;
  for (let i = 0; i < n; i++) {
    const [p, q] = [rim((2 * Math.PI * i) / n), rim((2 * Math.PI * (i + 1)) / n)];
    const [u, v] = [
      [p[0] - at[0], p[1] - at[1], p[2] - at[2]],
      [q[0] - at[0], q[1] - at[1], q[2] - at[2]],
    ];
    const g = u[1] * v[2] - u[2] * v[1];
    const h = u[2] * v[0] - u[0] * v[2];
    const l = u[0] * v[1] - u[1] * v[0];
    for (const c of g * d[0] + h * d[1] + l * d[2] < 0 ? [at, q, p] : [at, p, q]) {
      out.push(c[0], c[1], c[2], d[0], d[1], d[2], rgb[0], rgb[1], layer, rgb[2]);
    }
  }
};
