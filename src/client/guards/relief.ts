// A plate as a surface cut in cells, each at its own height over it: gold edges that stand proud, a
// slit sunk in, holes, with a wall between two cells of different heights and round the border
// (guards/data.ts). The surface is given by a function of (u, v), its lines wherever they are asked.
import { cross, dot, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { gridNormals } from '../shape/normal';
import { against, vertex } from '../shape/emit';
import { along } from '../shape/vec';

export type Surface = (u: number, v: number) => Vec3;

/** A cell: how far it stands over the surface, its colour and its layer; none, a hole. */
export type Cell = readonly [up: number, rgb: readonly number[], layer: number];

export interface Relief {
  f: Surface;
  us: readonly number[];
  vs: readonly number[];
  /** The cell between those lines, by its middle. */
  cell: (u: number, v: number) => Cell | undefined;
  /** A place inside: the surface faces away from it. */
  core: Vec3;
  /** Round on itself: the last line of `us` is the first. */
  closed?: boolean;
  /** How deep its border goes in. */
  deep: number;
}

/** The numbers from `a` to `b` in `n` equal steps. */
export const steps = (a: number, b: number, n: number): number[] =>
  Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

/** The table `t` (rows [height, ...], in order) at the height `y`, eased straight between its rows. */
export const rowAt = (t: readonly (readonly number[])[], y: number): number[] => {
  const down = t[0][0] > t[t.length - 1][0];
  let i = 1;
  while (i < t.length - 1 && (down ? t[i][0] > y : t[i][0] < y)) {
    i++;
  }
  const [a, b] = [t[i - 1], t[i]];
  const k = Math.min(1, Math.max(0, (y - a[0]) / (b[0] - a[0])));
  return a.slice(1).map((v, j) => v + (b[j + 1] - v) * k);
};

/** The cells of `R` into `o`. */
export const relief = (o: number[], R: Relief): void => {
  const { f, us, vs, cell, core, closed, deep } = R;
  const [I, J] = [us.length - 1, vs.length - 1];
  const P = us.map(u => vs.map(v => f(u, v)));
  let N = gridNormals(closed ? P.slice(0, I) : P, closed);
  if (closed) {
    N = [...N, N[0]];
  }
  const [mi, mj] = [I >> 1, J >> 1];
  if (dot(N[mi][mj], sub(P[mi][mj], core)) < 0) {
    N = N.map(r => r.map(n => n.map(c => -c) as Vec3));
  }
  const C = steps(0, I - 1, I - 1).map(i =>
    steps(0, J - 1, J - 1).map(j => cell((us[i] + us[i + 1]) / 2, (vs[j] + vs[j + 1]) / 2)),
  );
  const at = (i: number, j: number, h: number) => along(P[i][j], N[i][j], h);
  const face = (p: Vec3[], n: Vec3[], rgb: readonly number[], layer: number) => {
    for (const t of [
      [0, 1, 2],
      [0, 2, 3],
    ]) {
      const [a, b, c] = t.map(k => p[k]);
      const x = cross(sub(b, a), sub(c, a));
      if (dot(x, x) < 1e-14) {
        continue;
      }
      const m = unit([0, 1, 2].map(k => n[t[0]][k] + n[t[1]][k] + n[t[2]][k]) as Vec3);
      for (const k of against(a, b, c, m) ? [t[0], t[2], t[1]] : t) {
        vertex(o, p[k], n[k], rgb as number[], layer);
      }
    }
  };
  for (let i = 0; i < I; i++) {
    for (let j = 0; j < J; j++) {
      const c = C[i][j];
      if (!c) {
        continue;
      }
      const [h, rgb, layer] = c;
      const q = [
        [i, j],
        [i, j + 1],
        [i + 1, j + 1],
        [i + 1, j],
      ];
      face(
        q.map(([a, b]) => at(a, b, h)),
        q.map(([a, b]) => N[a][b]),
        rgb,
        layer,
      );
      // Its walls, down to a lower neighbour or, at the border, to `deep` under the surface.
      const mid = at(i, j, h).map((v, k) => (v + at(i + 1, j + 1, h)[k]) / 2) as Vec3;
      const near: [number, number, number, number][] = [
        [i - 1, j, 0, 1],
        [i, j + 1, 1, 2],
        [i + 1, j, 2, 3],
        [i, j - 1, 3, 0],
      ];
      for (const [a, b, e0, e1] of near) {
        const other = C[closed ? (a + I) % I : a]?.[b];
        const low = other ? other[0] : -deep;
        if (low >= h) {
          continue;
        }
        const [s, t] = [q[e0], q[e1]];
        const p = [at(s[0], s[1], h), at(t[0], t[1], h), at(t[0], t[1], low), at(s[0], s[1], low)];
        const half = p[0].map((v, k) => (v + p[1][k]) / 2) as Vec3;
        const n = unit(sub(half, mid));
        face(p, [n, n, n, n], rgb, layer);
      }
    }
  }
};
