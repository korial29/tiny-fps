// Where a point of the uniform is on a runner's skin at rest: the skin's own triangle there, so a
// piece laid on it takes its place and its joints from the same corners and bends with them.
import { unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { sgn } from '../skin/head';
import { LEG, TRUNK } from '../skin/lofts';
import type { Loft, Skin } from '../skin/lofts';
import { LIMB } from '../../shared/types';
import { clamp } from '../../shared/maths/clamp';

/** A point of the cloth: its place, its normal, its light, its two joints and the second's weight. */
export interface Spot {
  p: Vec3;
  n: Vec3;
  o: number;
  a: number;
  b: number;
  w: number;
}

/** The height of a bin of triangles, metres. */
const BIN = 0.02;

/** `table` ([x, value] pairs, x rising) at `x`, straight between two of them. */
export const along = (table: readonly (readonly [number, number])[], x: number) => {
  const k = table.findIndex(([at]) => at >= x);
  if (k < 1) {
    return table[k < 0 ? table.length - 1 : 0][1];
  }
  const [[x0, v0], [x1, v1]] = [table[k - 1], table[k]];
  return v0 + ((v1 - v0) * (x - x0)) / (x1 - x0);
};

/** The loft's ellipse at height `y`: its middle (x, z) and half widths. */
const section = (rings: number[][], y: number) => {
  const up = rings[0][0] < rings[rings.length - 1][0];
  const list = up ? rings : [...rings].reverse();
  const k = clamp(
    list.findIndex(r => r[0] >= y),
    1,
    list.length - 1,
  );
  const [a, b] = [list[k - 1], list[k]];
  const t = clamp((y - a[0]) / (b[0] - a[0] || 1));
  return [1, 2, 3, 4].map(i => a[i] + (b[i] - a[i]) * t);
};

/**
 * The reader of the skin `s`: spot(loft, side, y, q) is the outermost point of the part at the
 * height `y`, `q` radians round its loft from the front, + outward on the side `side` (1 the
 * right). The triangle is found on the man's mesh (Skin.u), as the armour's, the place read on `s`.
 */
export const reader = (s: Skin) => {
  const at = s.u ?? s.v;
  const corner = (v: Float32Array, k: number, e = 0): Vec3 => [
    v[k * 6 + e],
    v[k * 6 + e + 1],
    v[k * 6 + e + 2],
  ];
  const bins = new Map<number, number[]>();
  s.l!.forEach((l, i) => {
    const ys = [0, 1, 2].map(e => at[s.t[i * 3 + e] * 6 + 1]);
    for (let b = Math.floor(Math.min(...ys) / BIN); b <= Math.floor(Math.max(...ys) / BIN); b++) {
      const key = l * 1000 + b;
      const list = bins.get(key);
      if (list) {
        list.push(i);
      } else {
        bins.set(key, [i]);
      }
    }
  });
  return (on: Loft, side: number, y: number, q: number, limb?: number): Spot => {
    const [mx, co, rx, ro] = section(on.rings, y);
    const e = (on.e ?? 2) * (on === LEG && y < 0.12 ? 2 : 1);
    const part =
      limb ?? (on === TRUNK ? LIMB.NONE : (on === LEG ? LIMB.LEG_L : LIMB.ARM_L) + +(side > 0));
    const from: Vec3 = [side * mx, y, -co];
    const d = unit([side * rx * sgn(Math.sin(q), e), 0, -ro * sgn(Math.cos(q), e)]);
    let best: [i: number, b: Vec3, t: number, miss: number] | undefined;
    // Scalars, no array a triangle: a close skin asks some thirty thousand of them a piece.
    const [ox, oy, oz] = from;
    const [dx, , dz] = d;
    for (const i of bins.get(part * 1000 + Math.floor(y / BIN)) ?? []) {
      const [a, b, c] = [s.t[i * 3] * 6, s.t[i * 3 + 1] * 6, s.t[i * 3 + 2] * 6];
      const [x0, y0, z0] = [at[a], at[a + 1], at[a + 2]];
      const [ux, uy, uz] = [at[b] - x0, at[b + 1] - y0, at[b + 2] - z0];
      const [vx, vy, vz] = [at[c] - x0, at[c + 1] - y0, at[c + 2] - z0];
      // The ray is level: its cross product with the second edge.
      const [hx, hy, hz] = [-dz * vy, dz * vx - dx * vz, dx * vy];
      const det = ux * hx + uy * hy + uz * hz;
      if (Math.abs(det) < 1e-12) {
        continue;
      }
      const [cx, cy, cz] = [ox - x0, oy - y0, oz - z0];
      const u = (cx * hx + cy * hy + cz * hz) / det;
      const [gx, gy, gz] = [cy * uz - cz * uy, cz * ux - cx * uz, cx * uy - cy * ux];
      const v = (dx * gx + dz * gz) / det;
      const t = (vx * gx + vy * gy + vz * gz) / det;
      // On the triangle, or as near its edge as any: a ray down a seam of two misses both by a hair.
      const miss = Math.max(-u, -v, u + v - 1, 0);
      if (t <= 0 || miss > 0.05) {
        continue;
      }
      const hit = miss < 1e-4;
      if (!best || (hit ? best[3] >= 1e-4 || t > best[2] : miss < best[3])) {
        best = [i, [1 - u - v, u, v], t, miss];
      }
    }
    if (!best) {
      throw new Error(`no cloth at ${y} ${q}`);
    }
    const [i, bary] = best;
    const [p, n]: Vec3[] = [
      [0, 0, 0],
      [0, 0, 0],
    ];
    let o = 0;
    const joints = new Map<number, number>();
    for (let k = 0; k < 3; k++) {
      const v = s.t[i * 3 + k];
      const f = bary[k];
      const [x, m] = [corner(s.v, v), corner(s.v, v, 3)];
      for (let r = 0; r < 3; r++) {
        p[r] += f * x[r];
        n[r] += f * m[r];
      }
      o += f * s.o[v];
      const [a, b, w] = [s.j[v * 2], s.j[v * 2 + 1], s.w[v]];
      joints.set(a, (joints.get(a) ?? 0) + f * (1 - w));
      joints.set(b, (joints.get(b) ?? 0) + f * w);
    }
    // The two joints it hangs on most.
    const two = [...joints].sort((a, b) => b[1] - a[1]).slice(0, 2);
    const [a, b] = two.length > 1 ? two : [two[0], [two[0][0], 0]];
    return { p, n: unit(n), o, a: a[0], b: b[0], w: clamp(b[1] / (a[1] + b[1])) };
  };
};
