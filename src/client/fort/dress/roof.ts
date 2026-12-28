// The pitched roofs of the dresses, on a rectangle: rows of [in from its x ends, in from its z sides, height,
// how far its corners rise], from under the eave up to the ridge. A row that stops going in on one axis makes a gable.
import type { Rect } from '../../../shared/fort/round';
import type { Vec3 } from '../../mesh';
import { patch, tube } from '../../shape/rounded';
import type { Ink } from '../../yard/kit';

export type Row = readonly [dx: number, dz: number, y: number, lift?: number];

/** The point of a row at `t` (0 to 1) along a side: south, east, north, west, each going the same way round. */
const at = (q: Rect, side: number, t: number, [dx, dz, y, lift = 0]: Row): Vec3 => {
  const [x0, x1, z0, z1] = [q.x0 + dx, q.x1 - dx, q.z0 + dz, q.z1 - dz];
  const up = y + lift * Math.abs(2 * t - 1) ** 3;
  return side === 0
    ? [x0 + (x1 - x0) * t, up, z1]
    : side === 1
      ? [x1, up, z1 + (z0 - z1) * t]
      : side === 2
        ? [x1 + (x0 - x1) * t, up, z0]
        : [x0, up, z0 + (z1 - z0) * t];
};

/** `ink`: a surface's by its side and its row, none where it is left out. `n`: pieces to a side. */
export const hip = (
  q: Rect,
  rows: readonly Row[],
  ink: (side: number, row: number) => Ink | undefined,
  n = 6,
) => {
  for (let side = 0; side < 4; side++) {
    let v = 0;
    for (let r = 0; r + 1 < rows.length; r++) {
      const [a, b] = [at(q, side, 0.5, rows[r]), at(q, side, 0.5, rows[r + 1])];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      const k = ink(side, r);
      for (let i = 0; k && i < n; i++) {
        const p = [
          at(q, side, i / n, rows[r]),
          at(q, side, (i + 1) / n, rows[r]),
          at(q, side, (i + 1) / n, rows[r + 1]),
          at(q, side, i / n, rows[r + 1]),
        ];
        // The two diagonals' cross: a normal even where a side has shrunk to a point.
        const [d, e] = [
          [0, 1, 2].map(j => p[2][j] - p[0][j]),
          [0, 1, 2].map(j => p[3][j] - p[1][j]),
        ];
        const m: Vec3 = [
          d[1] * e[2] - d[2] * e[1],
          d[2] * e[0] - d[0] * e[2],
          d[0] * e[1] - d[1] * e[0],
        ];
        const g = Math.hypot(...m);
        if (g < 1e-6) {
          continue;
        }
        const normal = m.map(c => c / g) as Vec3;
        const u = (c: Vec3) => (side % 2 ? c[2] : c[0]);
        patch(k, [
          [p[0], normal, u(p[0]), v],
          [p[1], normal, u(p[1]), v],
          [p[2], normal, u(p[2]), v + l],
          [p[3], normal, u(p[3]), v + l],
        ]);
      }
      v += l;
    }
  }
};

/** Ribs down the slope every `step` metres, `r` their radius, over the rows `from` to `to`. */
export const ribs = (
  k: Ink,
  q: Rect,
  rows: readonly Row[],
  step: number,
  r: number,
  on: readonly number[] = [0, 1, 2, 3],
  sides = 4,
) => {
  for (const side of on) {
    const [a, b] = [at(q, side, 0, rows[0]), at(q, side, 1, rows[0])];
    const j = side % 2 ? 2 : 0;
    const l = Math.abs(b[j] - a[j]);
    const n = Math.round(l / step);
    for (let i = 0; i < n; i++) {
      const c = a[j] + ((b[j] - a[j]) * (i + 0.5)) / n;
      const path: Vec3[] = [];
      for (const row of rows) {
        const [p, s] = [at(q, side, 0, row), at(q, side, 1, row)];
        const t = (c - p[j]) / (s[j] - p[j]);
        if (!(t >= 0 && t <= 1)) {
          break;
        }
        path.push(at(q, side, t, row));
      }
      if (path.length > 1) {
        tube(k, path, r, sides);
      }
    }
  }
};

/** The four hips' lines, corner to corner up the rows. */
export const hips = (q: Rect, rows: readonly Row[]): Vec3[][] =>
  [0, 1, 2, 3].map(side => rows.map(row => at(q, side, 0, row)));
