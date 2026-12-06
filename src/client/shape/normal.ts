// Smooth normals of parametric surfaces and of point grids, shared by the procedural pieces.
import { cross, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { clamp } from '../../shared/maths/clamp';

/**
 * The cross of the surface `f`'s slopes at (u, v), from `e` either way along u then v, each
 * parameter kept within its bounds (`lo` and `hi`, [u, v]): its normal, not unit length.
 */
export const slopes = (
  f: (u: number, v: number) => Vec3,
  u: number,
  v: number,
  e: number,
  lo = [-Infinity, -Infinity],
  hi = [Infinity, Infinity],
) =>
  cross(
    sub(f(Math.min(u + e, hi[0]), v), f(Math.max(u - e, lo[0]), v)),
    sub(f(u, Math.min(v + e, hi[1])), f(u, Math.max(v - e, lo[1]))),
  );

/**
 * The unit normals of the grid of points `g[i][j]`: each the cross of its slopes along j and
 * along i, taken between its neighbours (clamped at the ends, wrapped round i when `closed`).
 */
export const gridNormals = (g: Vec3[][], closed = false) => {
  const [I, J] = [g.length, g[0].length];
  const pick = (i: number, j: number) =>
    g[closed ? (i + I) % I : clamp(i, 0, I - 1)][clamp(j, 0, J - 1)];
  return g.map((row, i) =>
    row.map((_, j) =>
      unit(cross(sub(pick(i, j + 1), pick(i, j - 1)), sub(pick(i + 1, j), pick(i - 1, j)))),
    ),
  );
};
