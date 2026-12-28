// A curved sheet from a grid of points, smooth: canvas, pressed metal, a turned piece.
import type { Vec3 } from '../mesh';
import { cross, sub, unit } from '../mesh';
import type { Ink } from '../yard/kit';
import { patch } from './rounded';
import type { Vert } from './rounded';

/**
 * A sheet through `at(i, j)`, i from 0 to `n`, j from 0 to `m`, its normals from its neighbours, on the side
 * `at` turns to when i then j grow (right hand), the other with `flip`. `uv` lays its texture, its place across
 * the grid by default; an ink to each of its cells when `k` tells them apart.
 */
export const sheet = (
  k: Ink | ((i: number, j: number) => Ink),
  n: number,
  m: number,
  at: (i: number, j: number) => Vec3,
  {
    flip = false,
    uv,
  }: { flip?: boolean; uv?: (p: Vec3, i: number, j: number) => [number, number] } = {},
) => {
  const p = Array.from({ length: n + 1 }, (_, i) =>
    Array.from({ length: m + 1 }, (_, j) => at(i, j)),
  );
  const v = p.map((row, i) =>
    row.map((q, j): Vert => {
      const a = sub(p[Math.min(n, i + 1)][j], p[Math.max(0, i - 1)][j]);
      const b = sub(row[Math.min(m, j + 1)], row[Math.max(0, j - 1)]);
      return [
        q,
        unit(flip ? cross(b, a) : cross(a, b)),
        ...(uv?.(q, i, j) ?? [i / n, j / m]),
      ] as Vert;
    }),
  );
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      patch(typeof k === 'function' ? k(i, j) : k, [
        v[i][j],
        v[i + 1][j],
        v[i + 1][j + 1],
        v[i][j + 1],
      ]);
    }
  }
};
