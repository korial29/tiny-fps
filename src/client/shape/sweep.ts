// Rings along a spine: the frames that carry a section along a path, the section itself, and the
// skins over a list of rings (smooth or faceted) and the tube that ties them together.
// Designed from seraph/mesh.ts (frames, tube), hunter/model/surface.ts sweep(),
// gun/flak/shape.ts (sweep, skin, section), katana/loft.ts (circ, loft), gun/loft.ts (ring, tube),
// body/fingers.ts tube() and rover/mesh.ts loft(); each function keeps the operation order of the
// call site named on it, so that site ports with the same floats.
import { TAU } from '../../shared/physics';
import { tri } from '../flag/flag';
import { cross, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import type { Out } from '../verts';
import { grid } from './grid';
import { along } from './vec';

/** The colour of a vertex from its place and normal: [r, g, layer, b] (gun/loft.ts Paint). */
export type Paint = (p: Vec3, n: Vec3) => number[];

/**
 * The frames along `path`: at each point its tangent (between its two neighbours, wrapped when
 * `closed`), and two unit axes across it carried from point to point without twist, the first as
 * near `up` as it can be, the second the tangent crossed with the first. With `steer`, a first
 * axis that comes within 8° of the tangent starts again from `steer` (hunter/model/surface.ts
 * sweep(): up [0, 0, 1], steer [1, 0, 0]). Seraph's frames() without it.
 */
export const frames = (
  path: Vec3[],
  up: Vec3,
  closed = false,
  steer?: Vec3,
): [t: Vec3, side: Vec3, up: Vec3][] => {
  const n = path.length;
  let side = up;
  return path.map((_, i) => {
    const a = path[closed ? (i + n - 1) % n : Math.max(i - 1, 0)];
    const b = path[closed ? (i + 1) % n : Math.min(i + 1, n - 1)];
    const t = unit([b[0] - a[0], b[1] - a[1], b[2] - a[2]]);
    if (steer && Math.abs(side[0] * t[0] + side[1] * t[1] + side[2] * t[2]) > 0.99) {
      side = steer;
    }
    const d = side[0] * t[0] + side[1] * t[1] + side[2] * t[2];
    side = unit([side[0] - t[0] * d, side[1] - t[1] * d, side[2] - t[2] * d]);
    return [t, side, cross(t, side)];
  });
};

/** sign(v) |v|^e: e under 1 squares a section's corners off, 1 keeps it an ellipse. */
const pow = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e;

/**
 * A ring of `n` points round `c`, `a` along X and `b` along Y, a superellipse of exponent `e`,
 * from X toward Y; a ring of no extent is the point `c` (it closes a skin). gun/flak/shape.ts
 * section(); katana's circ() is it with X right and Y up.
 */
export const section = (c: Vec3, X: Vec3, Y: Vec3, a: number, b: number, n: number, e = 1) =>
  a || b
    ? Array.from({ length: n }, (_, k) =>
        along(
          along(c, X, a * pow(Math.cos((k * TAU) / n), e)),
          Y,
          b * pow(Math.sin((k * TAU) / n), e),
        ),
      )
    : [c];

/**
 * The surface through `rings` in order into `out`: quads between each ring and the next (a ring
 * of one point closes a fan), round and back to the first point when `closed`. Triangles with
 * smooth normals shared along the call, each vertex painted. Rings that march forward (-z), each
 * going round from its X toward its Y with X × Y = +z, face outward; `flip` turns every face
 * over. gun/flak/shape.ts skin().
 */
export const skin = (out: Out, rings: Vec3[][], paint: Paint, closed = true, flip = false) => {
  const N = rings.map(r => r.map((): Vec3 => [0, 0, 0]));
  const T: [number, number][] = [];
  const P = ([i, k]: [number, number]) => rings[i][k];
  const same = (x: [number, number], y: [number, number]) => x[0] == y[0] && x[1] == y[1];
  for (let i = 1; i < rings.length; i++) {
    const [a, b] = [rings[i - 1], rings[i]];
    const n = Math.max(a.length, b.length);
    const v = (j: number, r: Vec3[], k: number): [number, number] => [
      j,
      r.length == 1 ? 0 : k % r.length,
    ];
    for (let k = 0; k < (closed ? n : n - 1); k++) {
      const [p, q, r, s] = [v(i - 1, a, k), v(i - 1, a, k + 1), v(i, b, k + 1), v(i, b, k)];
      for (const t of [
        [p, r, q],
        [p, s, r],
      ]) {
        if (same(t[0], t[1]) || same(t[1], t[2]) || same(t[0], t[2])) {
          continue;
        }
        const o = flip ? [t[0], t[2], t[1]] : t;
        const [o0, o1, o2] = [P(o[0]), P(o[1]), P(o[2])];
        const f = cross(
          [o1[0] - o0[0], o1[1] - o0[1], o1[2] - o0[2]],
          [o2[0] - o0[0], o2[1] - o0[1], o2[2] - o0[2]],
        );
        for (const [j, k] of o) {
          [0, 1, 2].forEach(d => (N[j][k][d] += f[d]));
        }
        T.push(...o);
      }
    }
  }
  for (const x of T) {
    const p = P(x);
    const n = unit(N[x[0]][x[1]]);
    out.push(...p, ...n, ...paint(p, n));
  }
};

/**
 * The faceted skin over `rings` into `out`, closed polygons one after the next (a ring of one
 * point closes an end), flat shaded: each facet painted `paint(ring, side)` (r, g, b) and facing
 * away from the middle of its two rings; facets of no area left out. katana/loft.ts loft().
 */
export const facets = (out: Out, rings: Vec3[][], paint: (i: number, k: number) => number[]) =>
  rings.slice(1).forEach((b, i) => {
    const a = rings[i];
    const all = [...a, ...b];
    const w = 1 / all.length;
    const mid = [0, 1, 2].map(d => all.reduce((s, p) => s + p[d] * w, 0));
    for (let k = 0; k < Math.max(a.length, b.length); k++) {
      const q = [a[k % a.length], a[(k + 1) % a.length], b[(k + 1) % b.length], b[k % b.length]];
      for (const [i0, i1, i2] of [
        [0, 1, 2],
        [0, 2, 3],
      ]) {
        const [p, r, s] = [q[i0], q[i1], q[i2]];
        const n = cross(
          [r[0] - p[0], r[1] - p[1], r[2] - p[2]],
          [s[0] - p[0], s[1] - p[1], s[2] - p[2]],
        );
        if (Math.hypot(...n) < 1e-12) {
          continue;
        }
        const away = n[0] * (p[0] - mid[0]) + n[1] * (p[1] - mid[1]) + n[2] * (p[2] - mid[2]) > 0;
        tri(out, p, away ? r : s, away ? s : r, paint(i, k));
      }
    }
  });

/**
 * A tube along `path` into `o`, `sides` round, on the grid of shape/grid.ts: its half-widths along
 * the frame's two axes at point i are `sec(i)` (the first along `up`; one number for both), its
 * colour `paint(p, i, a)` with `a` the turn round it (0 to 1). Closed, the path's end joins its
 * start (a link, a ring). Smooth analytic normals. seraph/mesh.ts tube().
 */
export const tube = (
  o: number[],
  path: Vec3[],
  sec: (i: number) => number[],
  sides: number,
  paint: (p: Vec3, i: number, a: number) => number[],
  up: Vec3 = [0, 1, 0],
  closed = false,
  layer = -1,
) => {
  const fr = frames(path, up, closed);
  const n = path.length;
  grid(
    o,
    closed ? n : n - 1,
    sides,
    (i, j) => {
      const k = i % n;
      const [, u, v] = fr[k];
      const [ra, rb = ra] = sec(k);
      const a = (j % sides) / sides;
      const [c, s] = [Math.cos(a * TAU), Math.sin(a * TAU)];
      const p = along(along(path[k], u, ra * c), v, rb * s);
      const m = unit(along(along([0, 0, 0], u, c / (ra || 1)), v, s / (rb || 1)));
      return [p, m, paint(p, k, a)];
    },
    layer,
  );
};
