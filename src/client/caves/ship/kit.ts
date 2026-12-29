// The evacuation ships' shapes on the common kit: a curved panel with a thickness, a chamfered beam and a round
// pipe along a path, a turned piece on an axis, rivets, a wall round an opening, a faction's emblem. In the
// flat-coloured vertices of mesh.ts, so a ship is the same on any map. Metres; x right, y up, the nose toward -z.
import { STRIDE, cross, dot, sub, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { turned } from '../../dropship/parts';
import type { Axes } from '../../dropship/parts';
import { piece } from '../../emblem/emit';
import { flats } from '../../emblem/relief';
import { layer, mean, quad, vertex } from '../../shape/emit';
import { mirrorX } from '../../shape/mirror';
import { slopes } from '../../shape/normal';
import { sinHash2 } from '../../shape/sinhash';
import { facets, frames, tube } from '../../shape/sweep';
import { along, neg } from '../../shape/vec';

/** What a piece is made of: its colour and its layer (mesh.ts), matte without one. */
export interface Coat {
  readonly rgb: readonly number[];
  readonly l?: number;
}

/** The coat `k` times as bright. */
export const toned = ({ rgb, l }: Coat, k: number): Coat => ({ rgb: rgb.map(c => c * k), l });
/** The coat of the piece (i, j) among like ones, no two quite of one tone: up to `by` darker or lighter. */
export const worn = (c: Coat, i: number, j = 0, by = 0.12): Coat =>
  toned(c, 1 + by * (2 * sinHash2(i + 1, j + 1) - 1));

export const quads = (out: number[], p: Vec3[], n: Vec3[], { rgb, l = -1 }: Coat) =>
  quad(p, mean(n), i => vertex(out, p[i], n[i], rgb as number[], l));

/** A curve through rows of numbers keyed by their first, falling: the row at `z`, smooth. */
export const through =
  (rows: readonly (readonly number[])[]) =>
  (z: number): number[] => {
    const last = rows.length - 1;
    let i = rows.findIndex((r, k) => k > 0 && z >= r[0]);
    i = i < 0 ? last : i;
    const row = (k: number) => rows[Math.max(0, Math.min(last, k))];
    const [p, a, b, q] = [row(i - 2), row(i - 1), row(i), row(i + 1)];
    const w = b[0] - a[0];
    const t = Math.max(0, Math.min(1, (z - a[0]) / w));
    return a.map((v, k) => {
      if (!k) {
        return z;
      }
      const m0 = b[0] === p[0] ? 0 : ((b[k] - p[k]) / (b[0] - p[0])) * w;
      const m1 = q[0] === a[0] ? 0 : ((q[k] - a[k]) / (q[0] - a[0])) * w;
      const [t2, t3] = [t * t, t * t * t];
      return (
        (2 * t3 - 3 * t2 + 1) * v +
        (t3 - 2 * t2 + t) * m0 +
        (3 * t2 - 2 * t3) * b[k] +
        (t3 - t2) * m1
      );
    });
  };

interface PanelLook {
  /** The side its front turns away from. */
  from: Vec3;
  /** How far its back and its front stand off the surface. */
  t: readonly [number, number];
  /** Its back drawn too. */
  back?: Coat;
  /** Its edges; the front's coat when absent, none at all when false. */
  edge?: Coat | false;
  /** Which of its edges show, all when absent: at v 0, at v 1, at u 0, at u 1. */
  rims?: readonly [boolean, boolean, boolean, boolean];
}

/** A smooth panel over the surface `f` (u and v from 0 to 1), `n` by `m` cells, `t` thick. */
export const panel = (
  out: number[],
  n: number,
  m: number,
  f: (u: number, v: number) => Vec3,
  coat: Coat | ((i: number, j: number) => Coat),
  { from, t: [t0, t1], back, edge, rims = [true, true, true, true] }: PanelLook,
) => {
  const of = typeof coat === 'function' ? coat : () => coat;
  const at = Array.from({ length: n + 1 }, (_, i) =>
    Array.from({ length: m + 1 }, (_w, j) => {
      const p = f(i / n, j / m);
      const s = unit(slopes(f, i / n, j / m, 1e-3, [0, 0], [1, 1]));
      return { p, n: dot(s, sub(p, from)) < 0 ? (s.map(v => -v) as Vec3) : s };
    }),
  );
  type Node = (typeof at)[number][number];
  const hi = ({ p, n: s }: Node) => along(p, s, t1);
  const lo = ({ p, n: s }: Node) => along(p, s, t0);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      const c = [at[i][j], at[i + 1][j], at[i + 1][j + 1], at[i][j + 1]];
      quads(
        out,
        c.map(hi),
        c.map(q => q.n),
        of(i, j),
      );
      if (back) {
        quads(
          out,
          c.map(lo),
          c.map(q => neg(q.n)),
          back,
        );
      }
    }
  }
  if (edge === false) {
    return;
  }
  const rim = (a: Node, b: Node, inner: Node, k: Coat) => {
    const w = unit(cross(sub(b.p, a.p), a.n));
    const o = dot(w, sub(a.p, inner.p)) < 0 ? neg(w) : w;
    quads(out, [hi(a), hi(b), lo(b), lo(a)], [o, o, o, o], k);
  };
  for (let i = 0; i < n; i++) {
    if (rims[0]) {
      rim(at[i][0], at[i + 1][0], at[i][1], edge ?? of(i, 0));
    }
    if (rims[1]) {
      rim(at[i][m], at[i + 1][m], at[i][m - 1], edge ?? of(i, m - 1));
    }
  }
  for (let j = 0; j < m; j++) {
    if (rims[2]) {
      rim(at[0][j], at[0][j + 1], at[1][j], edge ?? of(0, j));
    }
    if (rims[3]) {
      rim(at[n][j], at[n][j + 1], at[n - 1][j], edge ?? of(n - 1, j));
    }
  }
};

/** A smooth path through `at`, `n` points to each stretch. */
export const bent = (at: readonly Vec3[], n = 5): Vec3[] => {
  const row = (k: number) => at[Math.max(0, Math.min(at.length - 1, k))];
  const out: Vec3[] = [];
  for (let i = 0; i + 1 < at.length; i++) {
    const [p, a, b, q] = [row(i - 1), row(i), row(i + 1), row(i + 2)];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      out.push(
        a.map(
          (v, d) =>
            v +
            0.5 *
              t *
              (b[d] -
                p[d] +
                t * (2 * p[d] - 5 * v + 4 * b[d] - q[d] + t * (3 * (v - b[d]) + q[d] - p[d]))),
        ) as Vec3,
      );
    }
  }
  return [...out, at[at.length - 1]];
};

/**
 * A beam along `path`, flat faced, its long edges chamfered: `w` across and `h` toward `up`, times `k` along it.
 * `laid` on a surface, a thin one has no underside; `open`, no ends.
 */
export const beam = (
  out: number[],
  path: readonly Vec3[],
  [w, h]: readonly [number, number],
  coat: Coat,
  {
    up = [0, 1, 0],
    k = () => 1,
    laid = false,
    open = false,
  }: { up?: Vec3; k?: (t: number) => number; laid?: boolean; open?: boolean } = {},
) => {
  const from = out.length;
  const fr = frames(path as Vec3[], up);
  const rings = path.map((p, i) => {
    const s = Math.max(0.02, k(i / (path.length - 1)));
    const [a, b] = [(h * s) / 2, (w * s) / 2];
    const c = Math.min(a, b) * 0.42;
    const [, U, V] = fr[i];
    const put = ([x, y]: number[]) => along(along(p, U, x), V, y);
    // Too thin for its chamfers to be seen.
    if (Math.min(w, h) <= 0.135) {
      return [
        [a, -b],
        [a, b],
        [-a, b],
        [-a, -b],
      ].map(put);
    }
    return [
      [a, -b + c],
      [a, b - c],
      [a - c, b],
      [-a + c, b],
      [-a, b - c],
      [-a, -b + c],
      [-a + c, -b],
      [a - c, -b],
    ].map(put);
  });
  const rgb = coat.rgb as number[];
  if (laid && rings[0].length === 4) {
    // Its two sides and its top.
    for (let i = 0; i + 1 < rings.length; i++) {
      const [a, b] = [rings[i], rings[i + 1]];
      const [, U, V] = fr[i];
      for (const [j, n] of [
        [0, U],
        [1, V],
        [3, neg(V)],
      ] as const) {
        const q = (j + 1) % 4;
        piece(out, [a[j], a[q], b[q], b[j]], n, rgb);
      }
    }
  } else {
    facets(out, rings, () => rgb);
  }
  if (!open) {
    piece(out, rings[0], neg(fr[0][0]), rgb);
    piece(out, rings[rings.length - 1], fr[path.length - 1][0], rgb);
  }
  layer(out, from, coat.l ?? -1);
};

/** A round pipe along `path`, `r` in radius (a number, or its radius `t` of the way along), its ends closed. */
export const pipe = (
  out: number[],
  path: readonly Vec3[],
  r: number | ((t: number) => number),
  sides: number,
  coat: Coat,
) => {
  const n = path.length - 1;
  const of = typeof r === 'number' ? () => r : r;
  const ends = [path[0], ...path, path[n]] as Vec3[];
  // The ends' own points a hair apart, so that the frames along it stay defined.
  const [a, b] = [unit(sub(path[1], path[0])), unit(sub(path[n], path[n - 1]))];
  ends[0] = along(path[0], a, -1e-3);
  ends[n + 2] = along(path[n], b, 1e-3);
  tube(
    out,
    ends,
    i => [i === 0 || i === n + 2 ? 0 : of((i - 1) / n)],
    sides,
    () => coat.rgb as number[],
    Math.abs(a[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0],
    false,
    coat.l ?? -1,
  );
};

/** A piece turned about the unit `axis` through `c`: its `profile` [radius, how far along], from its foot. */
export const lathed = (
  out: number[],
  profile: readonly (readonly [number, number])[],
  sides: number,
  c: Vec3,
  axis: Vec3,
  { rgb, l = -1 }: Coat,
) => {
  const x = unit(cross(Math.abs(axis[1]) > 0.9 ? [0, 0, 1] : [0, 1, 0], axis));
  const axes: Axes = [x, cross(x, axis), axis];
  turned(out, profile as [number, number][], sides, c, axes, rgb as number[], l);
};

/** A rivet's head at `p`, standing along `n`. */
export const stud = (out: number[], p: Vec3, n: Vec3, r: number, coat: Coat) =>
  lathed(
    out,
    [
      [r, -0.01],
      [0, r * 0.7],
    ],
    4,
    p,
    n,
    coat,
  );

/** A block of half-sizes `h` round `c`, its edges along z chamfered by `cut`, or plain where that would not show. */
export const block = (
  out: number[],
  c: Vec3,
  [x, y, z]: Vec3,
  { rgb, l = -1 }: Coat,
  cut = 0.03,
) => {
  const from = out.length;
  const e = cut < 0.02 ? 0 : cut;
  const at: [number, number][] = e
    ? [
        [x, e - y],
        [x, y - e],
        [x - e, y],
        [e - x, y],
        [-x, y - e],
        [-x, e - y],
        [e - x, -y],
        [x - e, -y],
      ]
    : [
        [x, -y],
        [x, y],
        [-x, y],
        [-x, -y],
      ];
  const ring = (d: number) => at.map(([a, b]): Vec3 => [c[0] + a, c[1] + b, c[2] + d]);
  facets(out, [ring(-z), ring(z)], () => rgb as number[]);
  piece(out, ring(-z), [0, 0, -1], rgb as number[]);
  piece(out, ring(z), [0, 0, 1], rgb as number[]);
  layer(out, from, l);
};

/** What `draw` builds on the right, on both sides. */
export const paired = (out: number[], draw: (out: number[]) => void) => {
  const one: number[] = [];
  draw(one);
  for (const v of [one, mirrorX(one)]) {
    for (const f of v) {
      out.push(f);
    }
  }
};

/** `v` about `c`: a part that turns on its own. */
export const about = (v: readonly number[], c: Vec3): number[] =>
  v.map((f, i) => (i % STRIDE < 3 ? f - c[i % STRIDE] : f));

/** paired(), each side on its own: the right one first. */
export const sides = (draw: (out: number[]) => void): [number[], number[]] => {
  const one: number[] = [];
  draw(one);
  return [one, mirrorX(one)];
};

type Flat = readonly [x: number, y: number];
/** The part of a convex outline where a x + b y is under c. */
const clipped = (at: readonly Flat[], a: number, b: number, c: number): Flat[] =>
  at.flatMap((p, i) => {
    const q = at[(i + 1) % at.length];
    const [d, e] = [a * p[0] + b * p[1] - c, a * q[0] + b * q[1] - c];
    const t = d / (d - e);
    return [
      ...(d <= 0 ? [p] : []),
      ...(d < 0 !== e < 0 && d !== e
        ? [[p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t] as const]
        : []),
    ];
  });

/** The rear end of a hull, a convex outline (x, y) at `z` facing back, with a mouth `half` wide a side up to `top`. */
export const sternWall = (
  out: number[],
  outline: readonly Flat[],
  z: number,
  [half, top]: readonly [number, number],
  { rgb, l }: Coat,
) => {
  const mouth = clipped(clipped(outline, 1, 0, half), -1, 0, half);
  for (const part of [
    clipped(outline, 1, 0, -half),
    clipped(outline, -1, 0, -half),
    clipped(mouth, 0, -1, -top),
  ]) {
    if (part.length > 2) {
      piece(
        out,
        part.map(([x, y]) => [x, y, z]),
        [0, 0, 1],
        rgb as number[],
        l,
      );
    }
  }
};

/** A faction's emblem (a ROLE) laid flat round `c`, `X` across and `Y` up it, `k` half its width. */
export const crest = (
  out: number[],
  role: number,
  c: Vec3,
  X: Vec3,
  Y: Vec3,
  k: number,
  tone = 1,
) => {
  const N = cross(X, Y);
  for (const { at, rgb, part } of flats(role)) {
    piece(
      out,
      at.map(([x, y]) => along(along(along(c, X, x * k), Y, y * k), N, 0.006 * (part + 1))),
      N,
      rgb.map(v => v * tone),
    );
  }
};

/** Lights the vertices from `from` on: their colours times `k(p)`, a colour. Those that glow keep theirs. */
export const lit = (out: number[], from: number, k: (p: Vec3) => readonly number[]) => {
  for (let i = from; i < out.length; i += STRIDE) {
    if (out[i + 8] > -2) {
      const [r, g, b] = k([out[i], out[i + 1], out[i + 2]]);
      out[i + 6] *= r;
      out[i + 7] *= g;
      out[i + 9] *= b;
    }
  }
};
