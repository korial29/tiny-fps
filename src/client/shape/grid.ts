// (u, v) surfaces as grids of vertices: the shape a tube, a ball, a rounded box or a sheet is made
// of. Designed from seraph/mesh.ts grid() (its tube, ball and box), helmet/maths.ts sheet() and
// the ninja pieces' cells() (shape/emit.ts): same corner order as seraph's, so it ports there as is.
import type { Vec3 } from '../mesh';
import { vertex } from './emit';

/** A vertex of a grid: its place, its normal and its colour (r, g, b). */
export type Vert = [p: Vec3, n: Vec3, rgb: number[]];

const same = (a: Vec3, b: Vec3) => a[0] == b[0] && a[1] == b[1] && a[2] == b[2];

/**
 * A grid of `rows` by `cols` quads into `o`, its vertex (i, j) given by `at` (i from 0 to rows, j
 * from 0 to cols, each asked once, row after row): the quad (i, j), (i + 1, j), (i + 1, j + 1),
 * (i, j + 1) as its triangles 0 1 2 and 0 2 3, on `layer`. A triangle collapsed to a line (a pole,
 * a tip) is left out unless `keep`. `seen` is told each vertex written. A closed surface repeats
 * its seam: `at` reads j % cols.
 */
export const grid = (
  o: number[],
  rows: number,
  cols: number,
  at: (i: number, j: number) => Vert,
  layer = -1,
  seen?: (i: number, j: number) => void,
  keep = false,
) => {
  const v: Vert[] = [];
  for (let i = 0; i <= rows; i++) {
    for (let j = 0; j <= cols; j++) {
      v.push(at(i, j));
    }
  }
  const w = cols + 1;
  for (let i = 0; i < rows; i++) {
    for (let j = 0; j < cols; j++) {
      const q = [
        [i, j],
        [i + 1, j],
        [i + 1, j + 1],
        [i, j + 1],
      ];
      for (const t of [
        [0, 1, 2],
        [0, 2, 3],
      ]) {
        const [a, b, c] = t.map(k => v[q[k][0] * w + q[k][1]]);
        if (!keep && (same(a[0], b[0]) || same(b[0], c[0]) || same(a[0], c[0]))) {
          continue;
        }
        for (const k of t) {
          const [p, n, rgb] = v[q[k][0] * w + q[k][1]];
          vertex(o, p, n, rgb, layer);
          seen?.(q[k][0], q[k][1]);
        }
      }
    }
  }
};
