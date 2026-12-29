// The dropship's solids: a convex solid with its edges bevelled, a wedge between two quads, an outline drawn out, an
// armour plate laid on a quad with its worn edges, its rivets and its scratches. Flat shaded, in the ship's space.
import { add, cross, dot, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { piece } from '../emblem/emit';
import { against, vertex } from '../shape/emit';
import { sinHash2 } from '../shape/sinhash';
import { along, lerp } from '../shape/vec';
import { BRIGHT, PRIMER, WORN } from './data';

export type Quad = readonly [Vec3, Vec3, Vec3, Vec3];

const middle = (p: readonly Vec3[]): Vec3 =>
  [0, 1, 2].map(d => p.reduce((s, q) => s + q[d], 0) / p.length) as Vec3;
const toned = (rgb: readonly number[], k: number) => rgb.map(c => c * k);

/** A flat convex face whose every corner has its own colour. */
const face = (
  out: number[],
  at: readonly Vec3[],
  n: Vec3,
  rgb: (i: number) => number[],
  l = -1,
) => {
  const order = at.map((_, i) => i);
  if (against(at[0], at[1], at[2], n)) {
    order.reverse();
  }
  for (let k = 1; k < order.length - 1; k++) {
    for (const i of [order[0], order[k], order[k + 1]]) {
      vertex(out, at[i], n, rgb(i), l);
    }
  }
};

/** The outline `at` drawn in by `b` from each of its edges. */
export const inset = (at: readonly Vec3[], b: number): Vec3[] =>
  at.map((p, i) => {
    const e = unit(sub(at[(i + at.length - 1) % at.length], p));
    const f = unit(sub(at[(i + 1) % at.length], p));
    const s = Math.hypot(...cross(e, f));
    return along(p, add(e, f), b / Math.max(0.2, s));
  });

export interface SolidLook {
  /** Its edges' bevel, none at 0; how much brighter they are, worn by hands and boots. */
  bevel?: number;
  worn?: number;
  /** How dark its foot is, for the dirt that gathers there: 1 none. */
  foot?: number;
  l?: number;
  /** The faces left out, by their number: those no one sees. */
  but?: readonly number[];
}

/** A convex solid: its corners `v`, its `faces` as their corners in order. */
export const solid = (
  out: number[],
  v: readonly Vec3[],
  faces: readonly (readonly number[])[],
  rgb: readonly number[],
  { bevel: asked = 0, worn = WORN.edge, foot = WORN.foot, l = -1, but = [] }: SolidLook = {},
) => {
  // Too narrow to be seen, a bevel is not drawn.
  const bevel = asked < 0.018 ? 0 : asked;
  const mid = middle(v);
  const [lo, hi] = [Math.min(...v.map(p => p[1])), Math.max(...v.map(p => p[1]))];
  const shade = (p: Vec3) => lerp(foot, 1, (p[1] - lo) / (hi - lo || 1));
  const sides = faces.map(f => {
    const at = f.map(i => v[i]);
    const n = unit(cross(sub(at[1], at[0]), sub(at[2], at[0])));
    const N = dot(n, sub(at[0], mid)) < 0 ? (n.map(c => -c) as Vec3) : n;
    return { f, n: N, at: bevel ? inset(at, bevel) : at };
  });
  sides.forEach(({ at, n }, k) => {
    if (!but.includes(k)) {
      face(out, at, n, i => toned(rgb, shade(at[i])), l);
    }
  });
  if (!bevel) {
    return;
  }
  const edge = (at: Vec3[], ns: Vec3[]) =>
    face(out, at, unit(ns.reduce(add)), i => toned(rgb, worn * shade(at[i])), l);
  sides.forEach((a, k) => {
    a.f.forEach((i, m) => {
      const q = (m + 1) % a.f.length;
      const j = a.f[q];
      const o = sides.findIndex((s, w) => w > k && s.f.includes(i) && s.f.includes(j));
      if (o >= 0 && !(but.includes(k) && but.includes(o))) {
        const b = sides[o];
        edge([a.at[m], a.at[q], b.at[b.f.indexOf(j)], b.at[b.f.indexOf(i)]], [a.n, b.n]);
      }
    });
  });
  v.forEach((_, i) => {
    const near = sides.filter((s, k) => s.f.includes(i) && !but.includes(k));
    if (near.length === 3) {
      edge(
        near.map(s => s.at[s.f.indexOf(i)]),
        near.map(s => s.n),
      );
    }
  });
};

/** A solid between two quads whose corners match. Its faces: `a`, `b`, then from each edge of them. */
export const wedge = (
  out: number[],
  a: Quad,
  b: Quad,
  rgb: readonly number[],
  look: SolidLook = {},
) =>
  solid(
    out,
    [...a, ...b],
    [
      [0, 1, 2, 3],
      [4, 5, 6, 7],
      ...[0, 1, 2, 3].map(i => [i, (i + 1) % 4, 4 + ((i + 1) % 4), 4 + i]),
    ],
    rgb,
    look,
  );

/** A box of half-sizes `h` round `c`. Its faces: down, up, then back, right, front, left (z, x, -z, -x). */
export const box = (
  out: number[],
  [x, y, z]: Vec3,
  [a, b, c]: Vec3,
  rgb: readonly number[],
  look: SolidLook = {},
) => {
  const at = (h: number): Quad => [
    [x - a, y + h, z + c],
    [x + a, y + h, z + c],
    [x + a, y + h, z - c],
    [x - a, y + h, z - c],
  ];
  wedge(out, at(-b), at(b), rgb, look);
};

/** The convex outline `at`, in the two axes other than `axis`, from `a` to `b` along it. Its faces: at a, at b, then each edge's. */
export const drawn = (
  out: number[],
  at: readonly (readonly [number, number])[],
  axis: 'x' | 'z',
  a: number,
  b: number,
  rgb: readonly number[],
  look: SolidLook = {},
) => {
  const n = at.length;
  // Along x the outline is (z, y), along z it is (x, y).
  const put = (t: number) => at.map(([p, q]): Vec3 => (axis === 'x' ? [t, q, p] : [p, q, t]));
  const ring = at.map((_, i) => i);
  solid(
    out,
    [...put(a), ...put(b)],
    [ring, ring.map(i => n + i), ...ring.map(i => [i, (i + 1) % n, n + ((i + 1) % n), n + i])],
    rgb,
    look,
  );
};

/** The point (u, v) of a quad: u along its first edge, v toward its third. */
export const onQuad = (q: Quad, u: number, v: number): Vec3 => {
  const [a, b] = [
    [q[0], q[1]],
    [q[3], q[2]],
  ].map(([p, r]) => p.map((c, i) => lerp(c, r[i], u)) as Vec3);
  return a.map((c, i) => lerp(c, b[i], v)) as Vec3;
};

/** The part of a quad from u0 to u1 and v0 to v1. */
export const partOf = (q: Quad, [u0, u1]: readonly number[], [v0, v1]: readonly number[]): Quad => [
  onQuad(q, u0, v0),
  onQuad(q, u1, v0),
  onQuad(q, u1, v1),
  onQuad(q, u0, v1),
];

export const facing = (q: Quad, from: Vec3): Vec3 => {
  const n = unit(cross(sub(q[2], q[0]), sub(q[3], q[1])));
  return dot(n, sub(middle(q), from)) < 0 ? (n.map(c => -c) as Vec3) : n;
};

/** A rivet's head at `p`, flat on the face that looks along `n`: a dark square is all that shows of it. */
const rivet = (out: number[], p: Vec3, n: Vec3, r: number, rgb: readonly number[]) => {
  const x = unit(cross(Math.abs(n[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0], n));
  const y = cross(n, x);
  const at = [0, 1, 2, 3].map(k => {
    const a = (k * Math.PI) / 2 + 0.4;
    return along(along(along(p, x, r * Math.cos(a)), y, r * Math.sin(a)), n, 0.008);
  });
  piece(out, at, n, rgb as number[]);
};

export interface PlateLook {
  /** The point it turns its back to. */
  from: Vec3;
  t: number;
  /** How much farther out each of its corners stands: a slab that laps another. */
  lift?: readonly number[];
  /** 2 a plain slope to its edges; 3 its edges square then bevelled, riveted and worn. */
  lod: number;
  /** No two plates alike: their number. */
  seed: number;
  l?: number;
  /** Rivets along its long edges, how far apart; none at 0. */
  rivets?: number;
  /** How much it is knocked about, 0 to 1. */
  wear?: number;
}

/** The knocks on a plate: paint chipped off its edges to the primer or the steel, dirt run down it. */
const knocked = (
  out: number[],
  q: Quad,
  n: Vec3,
  seed: number,
  wear: number,
  rgb: readonly number[],
) => {
  const [w, h] = [Math.hypot(...sub(q[1], q[0])), Math.hypot(...sub(q[3], q[0]))];
  const h2 = (k: number) => sinHash2(seed + 3, k + 1);
  const chips = Math.round(wear * WORN.chips * Math.min(2, 0.5 + w * h));
  for (let k = 0; k < chips; k++) {
    const [s, r] = [h2(k * 7), lerp(...WORN.chip, h2(k * 7 + 1) ** 2)];
    // Most of them along its edges.
    const side = Math.floor(h2(k * 7 + 2) * 4);
    const off = (r * 0.9) / (side % 2 ? w : h);
    const [u, v] = [
      [s, off],
      [1 - off, s],
      [s, 1 - off],
      [off, s],
    ][side];
    const at = [0, 1, 2, 3].map(i => {
      const a = (i * Math.PI) / 2 + 3 * s;
      const d = r * (0.45 + 0.55 * h2(k * 7 + i));
      const cl = (x: number) => Math.min(0.995, Math.max(0.005, x));
      const across = side % 2 ? [0.7, 1.7] : [1.7, 0.7];
      return along(
        onQuad(
          q,
          cl(u + (across[0] * d * Math.cos(a)) / w),
          cl(v + (across[1] * d * Math.sin(a)) / h),
        ),
        n,
        0.006,
      );
    });
    piece(out, at, n, (h2(k * 7 + 5) < 0.45 ? BRIGHT : PRIMER) as number[]);
  }
  // Dirt runs down it, or aft where it lies flat.
  const down = [q[0], q[1], q[2], q[3]].map(p => p[1] * 3 - p[2]);
  const [across, falls] =
    Math.abs(down[0] - down[3]) > Math.abs(down[0] - down[1])
      ? [true, down[0] > down[3]]
      : [false, down[0] > down[1]];
  for (let k = 0; k < Math.round(wear * WORN.runs); k++) {
    const u = 0.08 + 0.84 * h2(60 + k * 3);
    const long = lerp(0.35, 0.95, h2(61 + k * 3));
    const b = lerp(...WORN.run, h2(62 + k * 3)) / (across ? w : h);
    const at = [
      [u - b, 0.01],
      [u + b, 0.01],
      [u + b * 0.2, long],
      [u - b * 0.3, long * 0.9],
    ].map(([x, y]) => {
      const t = falls ? y : 1 - y;
      return along(across ? onQuad(q, x, t) : onQuad(q, t, x), n, 0.004);
    });
    const [top, foot] = [toned(rgb, WORN.dirt), toned(rgb, 0.93)];
    face(out, at, n, i => (i < 2 ? top : foot));
  }
};

/** An armour plate `t` thick on the quad `q`, its edges sloped. */
export const plateOn = (
  out: number[],
  q: Quad,
  rgb: readonly number[],
  { from, t, lift, lod, seed, l = -1, rivets = 0, wear = 0 }: PlateLook,
) => {
  const n = facing(q, from);
  const tone = 1 + WORN.tone * (2 * sinHash2(seed + 1, 5) - 1);
  const own = toned(rgb, tone);
  const e = lod > 2 ? Math.min(0.03, t * 0.6) : t * 0.8;
  const foot = q.map(p => along(p, n, -0.02));
  const off = (i: number) => t + (lift?.[i] ?? 0);
  const top = inset(q, e).map((p, i) => along(p, n, off(i))) as unknown as Quad;
  const rings =
    lod > 2 && t > 0.045 ? [foot, q.map((p, i) => along(p, n, off(i) - e)), top] : [foot, top];
  const mid = along(middle(q), n, -1);
  for (let r = 1; r < rings.length; r++) {
    const bright = r === rings.length - 1 ? WORN.edge : 0.8;
    // From the commander's height its two ends are too thin to be seen.
    for (let i = 0; i < 4; i += lod > 2 ? 1 : 2) {
      const j = (i + 1) % 4;
      const at = [rings[r - 1][i], rings[r - 1][j], rings[r][j], rings[r][i]] as const;
      face(out, at, facing(at, mid), () => toned(own, l === -1 ? bright : 1), l);
    }
  }
  const [lo, hi] = [Math.min(...top.map(p => p[1])), Math.max(...top.map(p => p[1]))];
  const grime = l === -1 && hi - lo > 0.15 ? WORN.foot : 1;
  face(out, top, n, i => toned(own, lerp(grime, 1, (top[i][1] - lo) / (hi - lo || 1))), l);
  if (lod < 3 || l !== -1) {
    return;
  }
  if (wear) {
    knocked(out, top, n, seed, wear, own);
  }
  if (rivets) {
    const w = Math.hypot(...sub(top[1], top[0]));
    const h = Math.hypot(...sub(top[3], top[0]));
    const k = Math.max(1, Math.round((w - 0.12) / rivets));
    for (let i = 0; i <= k; i++) {
      const u = lerp(0.06 / w, 1 - 0.06 / w, i / k);
      for (const v of [0.06 / h, 1 - 0.06 / h]) {
        rivet(out, onQuad(top, u, v), n, 0.024, toned(own, 0.5));
      }
    }
  }
};
