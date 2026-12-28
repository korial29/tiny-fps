// Rounded textured pieces with exact smooth normals, in the inks of the yard's kit (yard/kit.ts): a plan
// with round corners swept up a profile, a dome over a plan, a barrel vault, a block with no raw edge, a
// tube along a path. First written for the night fort (client/fort/, the user, 2026-12-28: "round it, no raw
// angles").
import type { Vec3 } from '../mesh';
import { cross, sub, unit } from '../mesh';
import type { Ink } from '../yard/kit';
import { quad } from './emit';

/** A point of an outline seen from above, and the way it faces: [x, z, nx, nz]. */
export type Rim = readonly [x: number, z: number, nx: number, nz: number];
/** A vertex: its place, its normal, its texture's u and v, metres. */
export type Vert = readonly [p: Vec3, n: Vec3, u: number, v: number];

/** A quad with a normal at each corner, in order round it. */
export const patch = ({ out, tex, w, to }: Ink, at: readonly Vert[]) => {
  const o = to?.([0, 0, 0]);
  const p = at.map(([q]) => (to ? to(q) : q));
  const n = at.map(([, q]) => (to ? sub(to(q), o!) : q));
  quad(
    p,
    t => [0, 1, 2].map(d => n[t[0]][d] + n[t[1]][d] + n[t[2]][d]) as Vec3,
    i => out.push(...p[i], ...n[i], at[i][2], at[i][3], tex, w),
  );
};

/** A fan over a flat outline at `y`, facing up or down. */
export const lid = (k: Ink, plan: readonly (readonly number[])[], y: number, up = true) => {
  const n: Vec3 = [0, up ? 1 : -1, 0];
  const v = ([x, z]: readonly number[]): Vert => [[x, y, z], n, x, z];
  const [first] = plan;
  // Two triangles of the fan at a time.
  for (let i = 1; i + 1 < plan.length; i += 2) {
    const last = plan[Math.min(i + 2, plan.length - 1)];
    patch(k, [v(first), v(plan[i]), v(plan[i + 1]), v(last)]);
  }
};

/** An arc round (x, z) from the angle `a0` to `a1`, `n` pieces. */
export const arc = (x: number, z: number, r: number, a0: number, a1: number, n: number): Rim[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    return [x + r * c, z + r * s, c, s];
  });

/** A whole circle, closed. */
export const ring = (x: number, z: number, r: number, n: number): Rim[] =>
  arc(x, z, r, 0, 2 * Math.PI, n);

/**
 * A closed outline of a box with round corners, `r` in radius (one for all, or [x1 z1, x0 z1, x0 z0, x1 z0]; 0 a
 * square one), `n` pieces to a corner.
 */
export const roundBox = (
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  r: number | readonly [number, number, number, number],
  n = 3,
): Rim[] => {
  const R = typeof r === 'number' ? [r, r, r, r] : r;
  const at = R.flatMap((q, i): Rim[] => {
    const a = (i * Math.PI) / 2;
    const x = i === 0 || i === 3 ? x1 - q : x0 + q;
    const z = i < 2 ? z1 - q : z0 + q;
    return arc(x, z, q, a, a + Math.PI / 2, q > 0 ? n : 1);
  });
  return [...at, at[0]];
};

/** The normals of a profile's points, one before and one after each: apart where it turns by more than 50 degrees. */
const slopes = (profile: readonly (readonly [number, number])[]) => {
  const seg = profile.slice(1).map((b, i) => {
    const [a] = [profile[i]];
    const [o, y] = [b[1] - a[1], a[0] - b[0]];
    const l = Math.hypot(o, y) || 1;
    return [o / l, y / l];
  });
  const at = (i: number, own: number) => {
    const [p, q] = [seg[Math.max(0, i - 1)], seg[Math.min(seg.length - 1, i)]];
    if (p[0] * q[0] + p[1] * q[1] < 0.64) {
      return seg[own];
    }
    const [o, y] = [p[0] + q[0], p[1] + q[1]];
    const l = Math.hypot(o, y);
    return [o / l, y / l];
  };
  return seg.map((_, i) => [at(i, i), at(i + 1, i)]);
};

/**
 * An outline swept up a profile of [offset out of it, height] pairs, from the foot up: u runs round it,
 * v up the profile. With `cap`, closed flat over its last ring.
 */
export const swept = (
  k: Ink,
  plan: readonly Rim[],
  profile: readonly (readonly [number, number])[],
  cap = false,
) => {
  const n = slopes(profile);
  let u = 0;
  plan.slice(1).forEach((b, j) => {
    const a = plan[j];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let v = profile[0][1];
    profile.slice(1).forEach((hi, i) => {
      const lo = profile[i];
      const h = Math.hypot(hi[0] - lo[0], hi[1] - lo[1]);
      const at = (
        p: Rim,
        [o, y]: readonly number[],
        [no, ny]: readonly number[],
        s: number,
        t: number,
      ): Vert => [[p[0] + p[2] * o, y, p[1] + p[3] * o], [p[2] * no, ny, p[3] * no], s, t];
      if (l > 1e-6 || lo[0] + hi[0] > 1e-6) {
        patch(k, [
          at(a, lo, n[i][0], u, v),
          at(b, lo, n[i][0], u + l, v),
          at(b, hi, n[i][1], u + l, v + h),
          at(a, hi, n[i][1], u, v + h),
        ]);
      }
      v += h;
    });
    u += l;
  });
  if (cap) {
    const [o, y] = profile.at(-1)!;
    lid(
      k,
      plan.slice(0, -1).map(p => [p[0] + p[2] * o, p[1] + p[3] * o]),
      y,
    );
  }
};

/** A block with round corners and a rounded top, no bottom: `r` across its corners, `e` over its top's edge. */
export const block = (
  k: Ink,
  [x0, y0, z0]: Vec3,
  [x1, y1, z1]: Vec3,
  r: number,
  e = r * 0.6,
  n = 2,
) =>
  swept(
    k,
    roundBox(x0, x1, z0, z1, r, n),
    [
      [0, y0],
      [0, y1 - e],
      [-e * 0.3, y1 - e * 0.3],
      [-e, y1],
    ],
    true,
  );

/** A dome over an outline, `rise` high from `y`, `n` rings: its outline drawn in to its middle on a quarter of an ellipse. */
export const dome = (k: Ink, plan: readonly Rim[], y: number, rise: number, n = 4) => {
  const m = plan.length - 1;
  const [cx, cz] = [0, 1].map(d => plan.slice(0, m).reduce((s, p) => s + p[d], 0) / m);
  const at = (p: Rim, i: number): Vert => {
    const a = (i * Math.PI) / 2 / n;
    const [c, s] = [Math.cos(a), Math.sin(a)];
    const q: Vec3 = [cx + (p[0] - cx) * c, y + rise * s, cz + (p[1] - cz) * c];
    const R = (p[0] - cx) * p[2] + (p[1] - cz) * p[3] || 1;
    return [q, unit([(p[2] * c) / R, s / rise, (p[3] * c) / R]), q[0], q[2]];
  };
  plan.slice(1).forEach((b, j) => {
    for (let i = 0; i < n; i++) {
      patch(k, [at(plan[j], i), at(b, i), at(b, i + 1), at(plan[j], i + 1)]);
    }
  });
};

/** Half an ellipse across a barrel, from one eave to the other: [across, up, across's normal, up's]. */
const bow = (half: number, rise: number, n: number) =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = (Math.PI * i) / n;
    const [c, s] = [-Math.cos(a), Math.sin(a)];
    const l = Math.hypot(c / half, s / rise);
    return [half * c, rise * s, c / half / l, s / rise / l] as const;
  });

/** A barrel vault over a footprint, its axis along its long side, `n` pieces across, its two gables closed in `gable`. */
export const barrel = (
  k: Ink,
  gable: Ink,
  { x0, x1, z0, z1 }: { x0: number; x1: number; z0: number; z1: number },
  y: number,
  rise: number,
  n = 12,
) => {
  const along = x1 - x0 >= z1 - z0;
  const [s0, s1, t0, t1] = along ? [x0, x1, z0, z1] : [z0, z1, x0, x1];
  const c = (t0 + t1) / 2;
  const P = (s: number, h: number, t: number): Vec3 => (along ? [s, h, t] : [t, h, s]);
  const pts = bow((t1 - t0) / 2, rise, n);
  let v = 0;
  pts.slice(1).forEach((b, i) => {
    const a = pts[i];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const at = (s: number, p: typeof a, t: number): Vert => [
      P(s, y + p[1], c + p[0]),
      P(0, p[3], p[2]),
      s,
      t,
    ];
    patch(k, [at(s0, a, v), at(s1, a, v), at(s1, b, v + l), at(s0, b, v + l)]);
    v += l;
    // The gables: a strip up from the eaves' line under each piece.
    for (const [s, w] of [
      [s0, -1],
      [s1, 1],
    ]) {
      const g = (p: typeof a, h: number): Vert => [
        P(s, y + h, c + p[0]),
        P(w, 0, 0),
        c + p[0],
        y + h,
      ];
      patch(gable, [g(a, 0), g(b, 0), g(b, b[1]), g(a, a[1])]);
    }
  });
};

/** A tube of radius `r` along a path, `sides` round, smooth, its ends open. */
export const tube = (k: Ink, path: readonly Vec3[], r: number, sides = 6) => {
  const last = path.length - 1;
  const rings = path.map((p, i) => {
    const d = unit(sub(path[Math.min(last, i + 1)], path[Math.max(0, i - 1)]));
    const s = unit(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
    const t = cross(d, s);
    return Array.from({ length: sides + 1 }, (_, j): [Vec3, Vec3] => {
      const a = (2 * Math.PI * j) / sides;
      const n = [0, 1, 2].map(q => Math.cos(a) * s[q] + Math.sin(a) * t[q]) as Vec3;
      return [[p[0] + r * n[0], p[1] + r * n[1], p[2] + r * n[2]], n];
    });
  });
  let u = 0;
  for (let i = 0; i < last; i++) {
    const l = Math.hypot(...sub(path[i + 1], path[i]));
    for (let j = 0; j < sides; j++) {
      const at = (a: number, b: number): Vert => [
        ...rings[a][b],
        u + (a - i) * l,
        (b * 2 * Math.PI * r) / sides,
      ];
      patch(k, [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]);
    }
    u += l;
  }
};
