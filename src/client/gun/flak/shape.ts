// The flak shotgun's builders: the Blender blockout's axes, a skin over rings, sections and sweeps.
import { TAU } from '../../../shared/physics';
import { unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Out } from '../../verts';
import type { Paint } from '../loft';

/**
 * Model space from the Blender blockout's metres (x right, y forward, z up). The model's origin is
 * the stock's wrist just behind the trigger guard, where the right hand grips: Blender (0, -0.13,
 * 0.025).
 */
export const B = (x: number, y: number, z: number): Vec3 => [x, z - 0.025, -(y + 0.13)];

/**
 * How much bigger the gun is drawn than the blockout's metres, about the right hand's grip (the
 * model's origin), along model x (across), y (up) and z (along): the user, 2026-12-01, "plus
 * large, plus imposant". The section grows more than the length. The builders work in the
 * blockout's metres; grow() scales what they made, grown() each place exported from them.
 */
export const FLAK_SCALE: Vec3 = [1.4, 1.4, 1.3];
/** A point of the blockout's model space (B()) where the drawn gun has it. */
export const grown = (p: Vec3): Vec3 => [
  p[0] * FLAK_SCALE[0],
  p[1] * FLAK_SCALE[1],
  p[2] * FLAK_SCALE[2],
];
/** Scales the vertices of `out` (STRIDE 10: place, normal, paint) by FLAK_SCALE, their normals by its inverse. */
export const grow = (out: number[]) => {
  const [sx, sy, sz] = FLAK_SCALE;
  for (let i = 0; i < out.length; i += 10) {
    out[i] *= sx;
    out[i + 1] *= sy;
    out[i + 2] *= sz;
    const n = unit([out[i + 3] / sx, out[i + 4] / sy, out[i + 5] / sz]);
    [out[i + 3], out[i + 4], out[i + 5]] = n;
  }
};

export const cross = (u: Vec3, v: Vec3): Vec3 => [
  u[1] * v[2] - u[2] * v[1],
  u[2] * v[0] - u[0] * v[2],
  u[0] * v[1] - u[1] * v[0],
];
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** `c` plus `k` times each of the vectors after it. */
export const at = (c: Vec3, ...terms: [Vec3, number][]): Vec3 =>
  terms.reduce<Vec3>((p, [v, k]) => [p[0] + v[0] * k, p[1] + v[1] * k, p[2] + v[2] * k], c);
/** sign(v) |v|^e: e under 1 squares a section's corners off, 1 keeps it an ellipse. */
const pow = (v: number, e: number) => Math.sign(v) * Math.abs(v) ** e;

/**
 * Appends the surface through `rings` in order, quads between each ring and the next (a ring of
 * one point closes a fan), around and back to the first point when `closed`. Triangles with smooth
 * normals shared along each call, each vertex painted. Rings that march forward (-z), each going
 * round from its X toward its Y with X × Y = +z (x then up, as section() does), face outward;
 * `flip` turns every face over.
 */
export const skin = (out: Out, rings: Vec3[][], paint: Paint, closed = true, flip = false) => {
  const N = rings.map(r => r.map((): Vec3 => [0, 0, 0]));
  const T: [number, number][] = [];
  const P = ([i, k]: [number, number]) => rings[i][k];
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
        const same = (x: [number, number], y: [number, number]) => x[0] == y[0] && x[1] == y[1];
        if (same(t[0], t[1]) || same(t[1], t[2]) || same(t[0], t[2])) {
          continue;
        }
        const o = flip ? [t[0], t[2], t[1]] : t;
        const f = cross(sub(P(o[1]), P(o[0])), sub(P(o[2]), P(o[0])));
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

/** A ring of `n` points round `c`: `a` along X, `b` along Y, a superellipse of exponent `e`. */
export const section = (c: Vec3, X: Vec3, Y: Vec3, a: number, b: number, n: number, e = 1) =>
  a || b
    ? Array.from({ length: n }, (_, k) =>
        at(c, [X, a * pow(Math.cos((k * TAU) / n), e)], [Y, b * pow(Math.sin((k * TAU) / n), e)]),
      )
    : [c];

const RIGHT: Vec3 = [1, 0, 0];
const UP: Vec3 = [0, 1, 0];
/**
 * The rings of a body along Blender y about an axis at Blender x `cx`: a row is [y, half width,
 * half height (the width when left out), the axis's Blender z (`cz` when left out)]. A row of no
 * width is a point. Rows in order of y face outward; a row going back toward the axis at the
 * front faces forward.
 */
export const rev = (cx: number, rows: number[][], n: number, cz = 0.066, e = 1): Vec3[][] =>
  rows.map(([y, a, b = a, z = cz]) => section(B(cx, y, z), RIGHT, UP, a, b, n, e));

/** A flat quad facing `n` (its corners in either order), painted. */
export const quad = (out: Out, q: Vec3[], n: Vec3, paint: Paint) => {
  const f = cross(sub(q[1], q[0]), sub(q[2], q[0]));
  const o = dot(f, n) < 0 ? [q[0], q[3], q[2], q[1]] : q;
  for (const p of [o[0], o[1], o[2], o[0], o[2], o[3]]) {
    out.push(...p, ...n, ...paint(p, n));
  }
};

/**
 * The rings of a sweep along `path` (model space): sections `a` along the side `side` (made square
 * to the path) and `b` across both, `a` and `b` constant or one per point; closed at each end by a
 * point `cap` beyond it when `cap` is given.
 */
export const sweep = (
  path: Vec3[],
  side: Vec3,
  a: number | number[],
  b: number | number[],
  n: number,
  e = 1,
  cap = 0,
): Vec3[][] => {
  const ts = path.map((_, i) =>
    unit(sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)])),
  );
  const rings = path.map((p, i) => {
    const t = ts[i];
    const X = unit(at(side, [t, -dot(side, t)]));
    const k = (v: number | number[]) => (typeof v == 'number' ? v : v[i]);
    return section(p, X, cross(X, t), k(a), k(b), n, e);
  });
  if (cap) {
    const z = path.length - 1;
    rings.unshift([at(path[0], [ts[0], -cap])]);
    rings.push([at(path[z], [ts[z], cap])]);
  }
  return rings;
};

/** Catmull-Rom through `pts`, `k` pieces between each point and the next. */
export const through = (pts: number[][], k: number): number[][] => {
  const out: number[][] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [i - 1, i, i + 1, i + 2].map(
      j => pts[Math.min(Math.max(j, 0), pts.length - 1)],
    );
    for (let s = 0; s < k; s++) {
      const t = s / k;
      out.push(
        p1.map(
          (_, d) =>
            0.5 *
            (2 * p1[d] +
              (p2[d] - p0[d]) * t +
              (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t * t +
              (3 * p1[d] - p0[d] - 3 * p2[d] + p3[d]) * t * t * t),
        ),
      );
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
};

/** The cubic Bézier of control points `c`, in `k` pieces. */
export const bezier = (c: number[][], k: number): number[][] =>
  Array.from({ length: k + 1 }, (_, s) => {
    const t = s / k;
    const w = [(1 - t) ** 3, 3 * t * (1 - t) ** 2, 3 * t * t * (1 - t), t ** 3];
    return c[0].map((_, d) => c.reduce((m, p, j) => m + p[d] * w[j], 0));
  });

/** A rounded rectangle's outline about `c`: half sizes `hw` along X and `hh` along Y, corners of radius `r` in `k` pieces (sharp at 0). */
export const rrect = (
  c: Vec3,
  X: Vec3,
  Y: Vec3,
  hw: number,
  hh: number,
  r: number,
  k: number,
): Vec3[] => {
  const pts: Vec3[] = [];
  for (const [q, sx, sy] of [
    [0, 1, 1],
    [1, -1, 1],
    [2, -1, -1],
    [3, 1, -1],
  ]) {
    const [cx, cy] = [sx * (hw - (k ? r : 0)), sy * (hh - (k ? r : 0))];
    for (let j = 0; j <= k; j++) {
      const a = ((q + (k ? j / k : 0.5)) * TAU) / 4;
      pts.push(at(c, [X, cx + (k ? r * Math.cos(a) : 0)], [Y, cy + (k ? r * Math.sin(a) : 0)]));
    }
  }
  return pts;
};

/**
 * The rings of a box with rounded edges along Blender y from `y0` to `y1` about the Blender axis
 * (`cx`, `cz`): half width `hw`, half height `hh`, edges of radius `r`; corners in `k` pieces and
 * each end's edge in `steps` rings, closed by a point in the middle of each end.
 */
export const rbox = (
  cx: number,
  cz: number,
  y0: number,
  y1: number,
  hw: number,
  hh: number,
  r: number,
  k: number,
  steps: number,
): Vec3[][] => {
  const ring = (y: number, d: number) =>
    rrect(B(cx, y, cz), RIGHT, UP, hw - d, hh - d, Math.max(r - d, 0.0005), k);
  // Each ring of an end's edge: how far in from the end, and how much smaller.
  const ends: [number, number][] = [];
  for (let j = 0; j <= steps; j++) {
    const s = (Math.PI / 2) * 0.8 * (1 - j / steps);
    ends.push(steps ? [r * (1 - Math.sin(s)), r * (1 - Math.cos(s))] : [0, 0]);
  }
  return [
    [B(cx, y0, cz)],
    ...ends.map(([y, d]) => ring(y0 + y, d)),
    ...ends.reverse().map(([y, d]) => ring(y1 - y, d)),
    [B(cx, y1, cz)],
  ];
};
