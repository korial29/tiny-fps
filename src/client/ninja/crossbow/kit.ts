// The builders of the crossbow's pieces, over the kit's skins (shape/sweep.ts): bevelled blocks, straps
// bent along a path, turned pieces, and its paints.
import { TAU } from '../../../shared/physics';
import { FORGED, SHINE, STRIDE, add, cross, dot, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Lod } from '../../shape/cache';
import { quad, vertex } from '../../shape/emit';
import { facets, frames, section, skin } from '../../shape/sweep';
import type { Paint } from '../../shape/sweep';
import { along } from '../../shape/vec';
import { GRAIN, LIFT, WOOD_INK } from './data';
import type { Slab } from './data';

/** A point of the crossbow: right, up, ahead of the grip. */
export const at = (x: number, y: number, f: number): Vec3 => [x, y, -f];

/** A colour on `layer`, lighter where it faces up. */
export const tone =
  ([r, g, b]: readonly number[], layer: number): Paint =>
  (_, n) => {
    const k = 1 - LIFT / 2 + LIFT * Math.max(n[1], 0);
    return [r * k, g * k, layer, b * k];
  };
export const forged = (rgb: readonly number[]) => tone(rgb, FORGED);
export const polished = (rgb: readonly number[]) => tone(rgb, SHINE);
export const matt = (rgb: readonly number[]) => tone(rgb, -1);
/** The fore stock's wood: streaks of its grain along it, by the height (GRAIN). */
export const wooden: Paint = (p, n) => {
  const near = GRAIN.reduce((m, r) => (Math.abs(r[0] - p[1]) < Math.abs(m[0] - p[1]) ? r : m));
  return tone(
    WOOD_INK.map(v => v * near[1]),
    -1,
  )(p, n);
};

/** A closed polygon's rings as a flat-shaded solid, its ends shut unless hidden, each vertex painted. */
export const solidOf = (out: number[], rings: Vec3[][], paint: Paint, ends = true) => {
  const from = out.length;
  /** The middle of an end, a hair out of it so that facets() knows which way it looks. */
  const shut = (r: Vec3[], next: Vec3[]): Vec3[] => {
    const mid = (q: Vec3[]) => q.reduce((m, p) => along(m, p, 1 / q.length), [0, 0, 0] as Vec3);
    const [a, b] = [mid(r), mid(next)];
    return [along(a, unit([a[0] - b[0], a[1] - b[1], a[2] - b[2]]), 1e-4)];
  };
  const z = rings.length - 1;
  const all = ends ? [shut(rings[0], rings[1]), ...rings, shut(rings[z], rings[z - 1])] : rings;
  facets(out, all, () => [1, 1, 1]);
  for (let i = from; i < out.length; i += STRIDE) {
    const c = paint(out.slice(i, i + 3) as Vec3, out.slice(i + 3, i + 6) as Vec3);
    for (let k = 0; k < 4; k++) {
      out[i + 6 + k] = c[k];
    }
  }
};

/** A rectangle's outline, half sizes `a` by `b` round the middle, its corners cut by `c`. */
export const outline = (a: number, b: number, c: number): [number, number][] =>
  c
    ? [
        [a, c - b],
        [a, b - c],
        [a - c, b],
        [c - a, b],
        [-a, b - c],
        [-a, c - b],
        [c - a, -b],
        [a - c, -b],
      ]
    : [
        [a, -b],
        [a, b],
        [-a, b],
        [-a, -b],
      ];

/**
 * A block between a slab's corners: in hand its long edges and its ends' are bevelled, near its long
 * edges, far none. `ends` 1 keeps the ends' edges sharp, 0 leaves the ends open: they are hidden.
 */
export const block = (out: number[], lod: Lod, [lo, hi, c]: Slab, paint: Paint, ends = 2) => {
  const [x, y] = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2];
  const [a, b] = [(hi[0] - lo[0]) / 2, (hi[1] - lo[1]) / 2];
  const ring = (f: number, less = 0) =>
    outline(a - less, b - less, lod && c ? Math.max(c - less * 0.5, 0.0005) : 0).map(([u, v]) =>
      at(x + u, y + v, f),
    );
  const full = lod > 1 && ends > 1 && c;
  solidOf(
    out,
    full
      ? [ring(lo[2], c), ring(lo[2] + c), ring(hi[2] - c), ring(hi[2], c)]
      : [ring(lo[2]), ring(hi[2])],
    paint,
    !!ends,
  );
};

/**
 * A strap along `path`, `a(i)` half its width near `up` and `b(i)` half its thickness: smooth along it,
 * its edges sharp, its ends flat, or open without `ends`.
 */
export const strap = (
  out: number[],
  path: Vec3[],
  up: Vec3,
  size: (i: number) => readonly number[],
  paint: Paint,
  ends = true,
) => {
  const fr = frames(path, up);
  const rings = path.map((p, i) => {
    const [a, b] = size(i);
    const [, u, v] = fr[i];
    const o = outline(a, b, 0);
    return o.map(([s, t], k) => {
      const [s1, t1] = o[(k + 1) % o.length];
      return {
        p: along(along(p, u, s), v, t),
        n: unit(along(along([0, 0, 0], u, t1 - t), v, s - s1)),
      };
    });
  });
  const put = (p: Vec3, n: Vec3) => {
    const [r, g, l, b] = paint(p, n);
    vertex(out, p, n, [r, g, b], l);
  };
  for (let i = 1; i < rings.length; i++) {
    const [r0, r1] = [rings[i - 1], rings[i]];
    for (let k = 0; k < r0.length; k++) {
      const j = (k + 1) % r0.length;
      const n = [r0[k].n, r0[k].n, r1[k].n, r1[k].n];
      const q = [r0[k].p, r0[j].p, r1[j].p, r1[k].p];
      quad(
        q,
        () => add(n[0], n[2]),
        m => put(q[m], n[m]),
      );
    }
  }
  if (!ends) {
    return;
  }
  for (const [r, t] of [
    [rings[0], fr[0][0].map(x => -x) as Vec3],
    [rings[rings.length - 1], fr[fr.length - 1][0]],
  ] as const) {
    quad(
      r.map(c => c.p),
      () => t,
      m => put(r[m].p, t),
    );
  }
};

/** The axes a piece is turned about: across it, then the way it runs. */
export const AHEAD: [Vec3, Vec3, Vec3] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, -1],
];
export const UPWARD: [Vec3, Vec3, Vec3] = [
  [1, 0, 0],
  [0, 0, -1],
  [0, 1, 0],
];
export const ASIDE: [Vec3, Vec3, Vec3] = [
  [0, 1, 0],
  [0, 0, -1],
  [1, 0, 0],
];

/** A piece turned about `axes`' third from `c`: rows of [radius, how far along], smooth. */
export const turned = (
  out: number[],
  rows: readonly (readonly number[])[],
  n: number,
  paint: Paint,
  c: Vec3 = [0, 0, 0],
  [x, y, z] = AHEAD,
) =>
  skin(
    out,
    rows.map(([r, l]) => section(along(c, z, l), x, y, r, r, n)),
    paint,
    true,
    dot(cross(x, y), z) > 0,
  );

/** A drum between `from` and `to` along `axes`' third: its side smooth, its two ends flat. */
export const drum = (
  out: number[],
  c: Vec3,
  axes: [Vec3, Vec3, Vec3],
  [from, to, r]: readonly number[],
  n: number,
  paint: Paint,
) => {
  for (const [r0, l0, r1, l1] of [
    [0, from, r, from],
    [r, from, r, to],
    [r, to, 0, to],
  ]) {
    turned(
      out,
      [
        [r0, l0],
        [r1, l1],
      ],
      n,
      paint,
      c,
      axes,
    );
  }
};

/** A cord of `n` sides along `path`, open at its ends. */
export const cord = (
  out: number[],
  path: Vec3[],
  r: number,
  n: number,
  [red, green, blue]: readonly number[],
  layer = -1,
) =>
  skin(
    out,
    frames(path, [0, 1, 0], false, [1, 0, 0]).map(([, u, v], i) => section(path[i], u, v, r, r, n)),
    () => [red, green, layer, blue],
    true,
    true,
  );

/** Upright rings about the points of `rows` [height, ahead, half width, half length], squared by `e`. */
export const upright = (
  out: number[],
  rows: readonly (readonly number[])[],
  n: number,
  e: number,
  paint: Paint,
) => {
  const rings = rows.map(([y, f, a, b]) =>
    Array.from({ length: n }, (_, k) => {
      const t = ((k + 0.5) * TAU) / n;
      const p = (v: number) => Math.sign(v) * Math.abs(v) ** e;
      return at(a * p(Math.cos(t)), y, f + b * p(Math.sin(t)));
    }),
  );
  const mid = ([y, f]: readonly number[]): Vec3[] => [at(0, y, f)];
  // Wound for skin(): up, each ring from ahead toward the right.
  skin(
    out,
    [mid(rows[0]), ...rings, mid(rows[rows.length - 1])],
    paint,
    true,
    rows[0][0] < rows[1][0],
  );
};
