// Emitting the triangles of the procedural pieces: their grid's cells, the winding that faces a
// normal, and a STRIDE vertex.
import { STRIDE, add, cross, dot, sub } from '../mesh';
import type { Vec3 } from '../mesh';

/** A STRIDE vertex into `out`: position, normal, `rgb` and its layer (between green and blue). */
export const vertex = (out: number[], p: Vec3, n: Vec3, rgb: number[], layer: number) =>
  out.push(p[0], p[1], p[2], n[0], n[1], n[2], rgb[0], rgb[1], layer, rgb[2]);

/** Whether the triangle `a`, `b`, `c` turns its back on `n`: drawn a, c, b then. */
export const against = (a: Vec3, b: Vec3, c: Vec3, n: Vec3) =>
  dot(cross(sub(b, a), sub(c, a)), n) < 0;

/**
 * Each cell of a grid `n` cells by `m` (the outer index, then the inner): its corners' indices
 * (i, j), (i, j + 1), (i + 1, j + 1), (i + 1, j).
 */
export const cells = (n: number, m: number, cell: (q: [number, number][]) => void) => {
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      cell([
        [i, j],
        [i, j + 1],
        [i + 1, j + 1],
        [i + 1, j],
      ]);
    }
  }
};

/**
 * The quad of corners `p` as its two triangles, 0 1 2 and 0 2 3, each wound to face
 * `toward(its corners)`: `put(i)` for each corner in turn.
 */
export const quad = (p: Vec3[], toward: (c: number[]) => Vec3, put: (i: number) => void) => {
  for (const c of [
    [0, 1, 2],
    [0, 2, 3],
  ]) {
    for (const i of against(p[c[0]], p[c[1]], p[c[2]], toward(c)) ? [c[0], c[2], c[1]] : c) {
      put(i);
    }
  }
};

/** A triangle's facing for quad(): the sum of its corners' normals `n`. */
export const mean = (n: Vec3[]) => (c: number[]) => add(add(n[c[0]], n[c[1]]), n[c[2]]);

/** Sets the layer of the vertices of `v` from the float `from` on (place() keeps the source's). */
export const layer = (v: number[], from: number, l: number) => {
  for (let i = from + 8; i < v.length; i += STRIDE) {
    v[i] = l;
  }
};
