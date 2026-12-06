// The rocket launcher's builders: solids of any outline along the gun, bevelled close up, and flat marks.
import { cross, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Out } from '../../verts';
import { skin } from '../../shape/sweep';
import type { Paint } from '../loft';
import { P } from './constants';

/** A point of an outline across the gun: right and up of the drum's axis. */
export type Spot = [x: number, z: number];

const toward = (a: Spot, b: Spot, d: number): Spot => {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  const k = Math.min(d / l, 0.45);
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
};
const middle = (o: Spot[]): Spot => [
  o.reduce((m, p) => m + p[0], 0) / o.length,
  o.reduce((m, p) => m + p[1], 0) / o.length,
];
/** `o` with each corner cut by `d` along both its sides. */
const cut = (o: Spot[], d: number): Spot[] =>
  o.flatMap((p, i) => [
    toward(p, o[(i + o.length - 1) % o.length], d),
    toward(p, o[(i + 1) % o.length], d),
  ]);
const ring = (a: number, o: Spot[]): Vec3[] => o.map(([x, z]) => P(x, a, z));

/** A flat face through `q` (anticlockwise seen from outside), painted. */
export const face = (out: Out, q: Vec3[], paint: Paint) => {
  const n = unit(cross(sub(q[1], q[0]), sub(q[2], q[0])));
  for (let i = 2; i < q.length; i++) {
    for (const p of [q[0], q[i - 1], q[i]]) {
      out.push(...p, ...n, ...paint(p, n));
    }
  }
};

/**
 * A solid through outlines (convex, anticlockwise seen from behind, all of as many points) from the
 * back forward. With a `bevel` (metres) every edge is cut by it and its shade runs round it; without
 * one its faces are flat, for the same shape in a third of the vertices.
 */
export const solid = (out: Out, rows: [number, Spot[]][], paint: Paint, bevel = 0) => {
  const last = rows.length - 1;
  if (!bevel) {
    const rings = rows.map(([a, o]) => ring(a, o));
    const n = rings[0].length;
    for (let i = 0; i < last; i++) {
      for (let k = 0; k < n; k++) {
        const j = (k + 1) % n;
        face(out, [rings[i][k], rings[i + 1][k], rings[i + 1][j], rings[i][j]], paint);
      }
    }
    face(out, rings[0], paint);
    face(out, rings[last].slice().reverse(), paint);
    return;
  }
  const cuts = rows.map(([a, o]) => [a, cut(o, bevel)] as [number, Spot[]]);
  /** The outline a bevel from row `i` on its way to row `j`. */
  const near = (i: number, j: number): Vec3[] => {
    const [[a0, o0], [a1, o1]] = [cuts[i], cuts[j]];
    const k = Math.min(bevel / Math.abs(a1 - a0), 0.45);
    return o0.map(([x, z], m) =>
      P(x + (o1[m][0] - x) * k, a0 + (a1 - a0) * k, z + (o1[m][1] - z) * k),
    );
  };
  const cap = (i: number): Vec3[][] => {
    const [a, o] = cuts[i];
    const c = middle(o);
    return [
      [P(c[0], a, c[1])],
      ring(
        a,
        o.map(p => toward(p, c, bevel)),
      ),
    ];
  };
  const rings = [...cap(0), near(0, 1)];
  for (let i = 1; i < last; i++) {
    rings.push(near(i, i - 1), near(i, i + 1));
  }
  rings.push(near(last, last - 1), ...cap(last).reverse());
  skin(out, rings, paint);
};

/** The outline of a box from (x0, z0) to (x1, z1), its top up by `rise` on the right. */
export const block = (x0: number, z0: number, x1: number, z1: number, rise = 0): Spot[] => [
  [x0, z0],
  [x1, z0],
  [x1, z1 + rise],
  [x0, z1],
];

/** A solid of the same outline from `a0` to `a1`. */
export const bar = (out: Out, o: Spot[], a0: number, a1: number, paint: Paint, bevel = 0) =>
  solid(
    out,
    [
      [a0, o],
      [a1, o],
    ],
    paint,
    bevel,
  );

/**
 * A flat place on the gun to mark: (u, v) on it, from `o`, along the unit vectors U and V (U × V
 * out of it), a hair (`lift`) off it.
 */
export const sheet =
  (o: Vec3, U: Vec3, V: Vec3, lift = 0.0006) =>
  (u: number, v: number): Vec3 => {
    const n = cross(U, V);
    return [0, 1, 2].map(i => o[i] + U[i] * u + V[i] * v + n[i] * lift) as Vec3;
  };
export type Sheet = ReturnType<typeof sheet>;
/** A mark on `s` through the points `pts` (anticlockwise). */
export const mark = (out: Out, s: Sheet, pts: number[][], paint: Paint) =>
  face(
    out,
    pts.map(([u, v]) => s(u, v)),
    paint,
  );
/** A rectangle on `s`. */
export const patch = (
  out: Out,
  s: Sheet,
  u0: number,
  v0: number,
  u1: number,
  v1: number,
  paint: Paint,
) =>
  mark(
    out,
    s,
    [
      [u0, v0],
      [u1, v0],
      [u1, v1],
      [u0, v1],
    ],
    paint,
  );
