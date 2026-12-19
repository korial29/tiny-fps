// The Dictator's cloth and shells (collar, mantle, coat): a surface given by a function of (u, v)
// over a grid, made a shell `thick` deep with its inner face and its four edges, each face painted
// on its own (shape/emit.ts's cells and quads, shape/normal.ts's normals).
import { add, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { cells, mean, quad, vertex } from '../shape/emit';
import { gridNormals } from '../shape/normal';

/** A colour and a layer (mesh.ts: -1 matt, GILT gold, WEAVE cloth...) at (u, v), each 0 to 1. */
export type Paint = (u: number, v: number) => [rgb: number[], layer: number];

/** The faces of a grid of points `g` with normals `n` into `o`, painted at each corner's (u, v). */
const faces = (o: number[], g: Vec3[][], n: Vec3[][], paint: Paint) => {
  const [I, J] = [g.length - 1, g[0].length - 1];
  cells(I, J, q => {
    const p = q.map(([i, j]) => g[i][j]);
    const m = q.map(([i, j]) => n[i][j]);
    quad(p, mean(m), k => {
      const [i, j] = q[k];
      const [rgb, l] = paint(i / I, j / J);
      vertex(o, p[k], m[k], rgb, l);
    });
  });
};

/**
 * The shell of the surface `f` into `o`: `nu` by `nv` cells, its outer face toward `out` (the
 * surface's own normal, or its opposite with `flip`), an inner face `thick` under it, and a strip
 * along each edge between them. `outer`, `inner` and `edge` paint them.
 */
export const shell = (
  o: number[],
  f: (u: number, v: number) => Vec3,
  nu: number,
  nv: number,
  thick: number,
  outer: Paint,
  inner: Paint,
  edge: Paint,
  flip = false,
) => {
  const g = Array.from({ length: nu + 1 }, (_, i) =>
    Array.from({ length: nv + 1 }, (_, j) => f(i / nu, j / nv)),
  );
  const n = gridNormals(g).map(r => r.map(v => (flip ? (v.map(c => -c) as Vec3) : v)));
  const h = g.map((r, i) => r.map((p, j) => sub(p, n[i][j].map(c => c * thick) as Vec3)));
  faces(o, g, n, outer);
  faces(
    o,
    h,
    n.map(r => r.map(v => v.map(c => -c) as Vec3)),
    inner,
  );
  // The edges: along u at v = 0 and 1, along v at u = 0 and 1, each a strip from the outer face's
  // edge to the inner's, facing away from the surface's middle.
  const strip = (pts: Vec3[], low: Vec3[], away: Vec3[], uv: (k: number) => [number, number]) =>
    faces(
      o,
      pts.map((p, k) => [p, low[k]]),
      away.map(a => [unit(a), unit(a)]),
      a => edge(...uv(Math.round(a * (pts.length - 1)))),
    );
  const lastV = nv;
  const lastU = nu;
  strip(
    g.map(r => r[0]),
    h.map(r => r[0]),
    g.map(r => sub(r[0], r[1])),
    k => [k / nu, 0],
  );
  strip(
    g.map(r => r[lastV]),
    h.map(r => r[lastV]),
    g.map(r => sub(r[lastV], r[lastV - 1])),
    k => [k / nu, 1],
  );
  strip(
    g[0],
    h[0],
    g[0].map((p, j) => sub(p, g[1][j])),
    k => [0, k / nv],
  );
  strip(
    g[lastU],
    h[lastU],
    g[lastU].map((p, j) => sub(p, g[lastU - 1][j])),
    k => [1, k / nv],
  );
};

/** `p` moved `k` along `d`. */
export const step = (p: Vec3, d: Vec3, k: number): Vec3 => add(p, d.map(c => c * k) as Vec3);
