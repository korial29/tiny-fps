// The shapes the Dreadnought's yard is built of, in the vertex format of mesh.ts: flat facets in the map's
// textures (u and v in metres, a light packed over its paint's slot in the palette, as render/level.ts),
// bevelled slabs, bars, extruded profiles, hoses. Highline's own pieces (highline/parts.ts) go with them.
import type { PAINTS } from '../../shared/yard/data';
import { TEX } from '../../shared/types';
import type { Vec3 } from '../mesh';
import { cross, dot, sub, unit } from '../mesh';
import { against } from '../shape/emit';
import type { Tiers } from '../render/detail/tiers';

export type Paint = keyof typeof PAINTS | 'plain';

/** Where the yard's pieces go: those on the city's whole program, those on the simple one, and each paint's slot. */
export interface Shop {
  full: Tiers;
  flat: Tiers;
  slot: (p: Paint) => number;
}

/** What a piece is made of: its list, texture, packed light, and where its own frame stands in the world. */
export interface Ink {
  out: number[];
  tex: number;
  w: number;
  to?: (p: Vec3) => Vec3;
}

/** An ink of `paint` at `light` (0 to 2). */
export const ink = (
  s: Shop,
  out: number[],
  paint: Paint,
  light = 1,
  tex: number = paint === 'plain' ? TEX.CONCRETE : TEX.PAINT,
  to?: (p: Vec3) => Vec3,
): Ink => ({ out, tex, w: 2 * s.slot(paint) + light, to });

/** A frame at `at`, turned by `yaw` about y (as a player's: its -z looks where he would). */
export const frame = ([x, y, z]: Vec3, yaw = 0): ((p: Vec3) => Vec3) => {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  return ([a, b, d]) => [x + a * c + d * s, y + b, z - a * s + d * c];
};

const mid = (q: readonly Vec3[]): Vec3 =>
  [0, 1, 2].map(i => q.reduce((a, p) => a + p[i], 0) / q.length) as Vec3;

/** A flat convex piece, its face turned away from the point `inside` (both in the ink's frame). */
export const facet = ({ out, tex, w, to }: Ink, at: Vec3[], inside: Vec3) => {
  const q = to ? at.map(to) : at;
  const c = to ? to(inside) : inside;
  let k = 2;
  let n = cross(sub(q[1], q[0]), sub(q[2], q[0]));
  while (Math.hypot(...n) < 1e-9 && ++k < q.length) {
    n = cross(sub(q[1], q[0]), sub(q[k], q[0]));
  }
  if (Math.hypot(...n) < 1e-9) {
    return;
  }
  n = unit(n);
  if (dot(n, sub(mid(q), c)) < 0) {
    n = [-n[0], -n[1], -n[2]];
  }
  const [ax, ay, az] = n.map(Math.abs);
  const [u, v] = ay > ax && ay > az ? [0, 2] : ax > az ? [2, 1] : [0, 1];
  const ring = against(q[0], q[1], q[k], n) ? [...q].reverse() : q;
  for (let i = 1; i + 1 < ring.length; i++) {
    for (const p of [ring[0], ring[i], ring[i + 1]]) {
      out.push(...p, ...n, p[u], p[v], tex, w);
    }
  }
};

/** A box with its twelve edges cut by `cut`. */
export const slab = (k: Ink, min: Vec3, max: Vec3, cut = 0.03) => {
  const c = Math.min(cut, ...[0, 1, 2].map(i => (max[i] - min[i]) * 0.45));
  const o = mid([min, max]);
  /** The corner of signs `s`, drawn in by the cut on every axis but `a`. */
  const at = (s: number[], a: number): Vec3 =>
    [0, 1, 2].map(i => (s[i] > 0 ? max : min)[i] - (i === a ? 0 : s[i] * c)) as Vec3;
  for (let a = 0; a < 3; a++) {
    const [p, q] = [(a + 1) % 3, (a + 2) % 3];
    const sign = (sa: number, sp: number, sq: number) => {
      const s = [0, 0, 0];
      [s[a], s[p], s[q]] = [sa, sp, sq];
      return s;
    };
    for (const e of [-1, 1]) {
      facet(
        k,
        [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([i, j]) => at(sign(e, i, j), a)),
        o,
      );
      // The edges along `a`.
      for (const f of [-1, 1]) {
        const [lo, hi] = [sign(-1, e, f), sign(1, e, f)];
        facet(k, [at(lo, p), at(lo, q), at(hi, q), at(hi, p)], o);
      }
    }
  }
  for (let i = 0; i < 8; i++) {
    const s = [i & 1 ? 1 : -1, i & 2 ? 1 : -1, i & 4 ? 1 : -1];
    facet(k, [at(s, 0), at(s, 1), at(s, 2)], o);
  }
};

/** A convex profile, points (across, up), run from `s0` to `s1` along x (`axis` 0, across is z) or z (2, across is x), its ends cut in by `cut`. */
export const run = (
  k: Ink,
  profile: readonly (readonly [number, number])[],
  axis: 0 | 2,
  s0: number,
  s1: number,
  cut = 0.03,
) => {
  const P = ([a, y]: readonly number[], s: number): Vec3 => (axis === 0 ? [s, y, a] : [a, y, s]);
  const n = profile.length;
  const c = [0, 1].map(i => profile.reduce((t, p) => t + p[i], 0) / n);
  const o = P(c, (s0 + s1) / 2);
  const inner = profile.map(p => p.map((v, i) => v + (c[i] - v) * Math.min(0.3, cut / 0.3)));
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    facet(
      k,
      [
        P(profile[i], s0 + cut),
        P(profile[j], s0 + cut),
        P(profile[j], s1 - cut),
        P(profile[i], s1 - cut),
      ],
      o,
    );
    for (const [end, by] of [
      [s0, cut],
      [s1, -cut],
    ]) {
      facet(
        k,
        [P(profile[i], end + by), P(profile[j], end + by), P(inner[j], end), P(inner[i], end)],
        o,
      );
    }
  }
  facet(
    k,
    inner.map(p => P(p, s0)),
    o,
  );
  facet(
    k,
    inner.map(p => P(p, s1)),
    o,
  );
};

/** A round bar from `a` to `b`, radius `r` at its start and `r1` at its end, of `sides` flats, its ends closed. */
export const rod = (k: Ink, a: Vec3, b: Vec3, r: number, sides = 6, r1 = r) => {
  const d = unit(sub(b, a));
  const s = unit(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
  const t = cross(d, s);
  const ring = (c: Vec3, q: number): Vec3[] =>
    Array.from({ length: sides }, (_, i) => {
      const e = (2 * Math.PI * (i + 0.5)) / sides;
      return [0, 1, 2].map(j => c[j] + q * (Math.cos(e) * s[j] + Math.sin(e) * t[j])) as Vec3;
    });
  const [p, q] = [ring(a, r), ring(b, r1)];
  const o = mid([a, b]);
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    facet(k, r1 > 0 ? [p[i], p[j], q[j], q[i]] : [p[i], p[j], b], o);
  }
  facet(k, p, o);
  if (r1 > 0) {
    facet(k, q, o);
  }
};

/** A flat piece laid on a floor at `y`, points (x, z). */
export const laid = (k: Ink, at: readonly (readonly [number, number])[], y: number) =>
  facet(
    k,
    at.map(([x, z]): Vec3 => [x, y, z]),
    [at[0][0], y - 9, at[0][1]],
  );

/** A flat piece of light, unlit and bright: `rgb` as the map's glowing layer has it. */
export const lamp = (
  out: number[],
  at: Vec3[],
  inside: Vec3,
  rgb: readonly number[],
  to?: (p: Vec3) => Vec3,
) => {
  const from = out.length;
  facet({ out, tex: -2, w: rgb[2], to }, at, inside);
  for (let i = from; i < out.length; i += 10) {
    [out[i + 6], out[i + 7]] = [rgb[0], rgb[1]];
  }
};

/** A box of light. */
export const lampBox = (
  out: number[],
  min: Vec3,
  max: Vec3,
  rgb: readonly number[],
  to?: (p: Vec3) => Vec3,
) => {
  const o = mid([min, max]);
  for (let a = 0; a < 3; a++) {
    const [p, q] = [(a + 1) % 3, (a + 2) % 3];
    for (const end of [min, max]) {
      lamp(
        out,
        [
          [min, min],
          [max, min],
          [max, max],
          [min, max],
        ].map(([i, j]) => {
          const v: Vec3 = [0, 0, 0];
          [v[a], v[p], v[q]] = [end[a], i[p], j[q]];
          return v;
        }),
        o,
        rgb,
        to,
      );
    }
  }
};

/**
 * Warning stripes, soot over yellow, on the flat strip from `at` along `u` (its length, metres) and `v`
 * (its height), facing `n`: the yellow first, then the slanted bars a few millimetres over it.
 */
export const stripes = (
  s: Shop,
  out: number[],
  at: Vec3,
  u: Vec3,
  v: Vec3,
  n: Vec3,
  pitch = 0.5,
  to?: (p: Vec3) => Vec3,
) => {
  const l = Math.hypot(...u);
  const h = Math.hypot(...v);
  const P = (a: number, b: number, d: number): Vec3 =>
    [0, 1, 2].map(i => at[i] + (u[i] * a) / l + (v[i] * b) / h + n[i] * d) as Vec3;
  const inside = P(l / 2, h / 2, -1);
  facet(
    ink(s, out, 'hazard', 1, TEX.PAINT, to),
    [P(0, 0, 0), P(l, 0, 0), P(l, h, 0), P(0, h, 0)],
    inside,
  );
  const dark = ink(s, out, 'soot', 1, TEX.PAINT, to);
  for (let a = -h; a < l; a += pitch) {
    // A bar slanted at 45 degrees, clipped to the strip: its low edge a to a + pitch / 2, its high one h further.
    const quad = [
      [a, 0],
      [a + pitch / 2, 0],
      [a + pitch / 2 + h, h],
      [a + h, h],
    ];
    const cut = clip(clip(quad, 0, 1), l, -1);
    if (cut.length > 2) {
      facet(
        dark,
        cut.map(([x, y]) => P(x, y, 0.006)),
        inside,
      );
    }
  }
};

/** The part of a polygon where way * (x - at) is over 0. */
const clip = (q: number[][], at: number, way: number): number[][] =>
  q.flatMap((p, i) => {
    const r = q[(i + 1) % q.length];
    const [a, b] = [way * (p[0] - at), way * (r[0] - at)];
    const out = a >= 0 ? [p] : [];
    if (a * b < 0) {
      const t = a / (a - b);
      out.push([p[0] + t * (r[0] - p[0]), p[1] + t * (r[1] - p[1])]);
    }
    return out;
  });
