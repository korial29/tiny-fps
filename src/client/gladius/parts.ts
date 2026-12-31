// What the gladius, the bracelet and the shield are turned from: runs of rings, smooth along themselves and round, sharp from one
// run to the next.
import { cross, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { layer, quad, vertex } from '../shape/emit';
import { section, skin } from '../shape/sweep';

/** A ring: how far along, half its size across and the other way. */
export type Row = readonly [along: number, a: number, b: number];

/** Rings along -z round the z axis, `n` points each, squared by `e`, through `rows` in order, in `rgb` on `l`. */
export const turned = (
  out: number[],
  rows: readonly Row[],
  n: number,
  rgb: readonly number[],
  l: number,
  e = 1,
) => {
  const from = out.length;
  const rings = rows.map(([f, a, b]) => section([0, 0, -f], [1, 0, 0], [0, 1, 0], a, b, n, e));
  skin(out, rings, () => [rgb[0], rgb[1], l, rgb[2]]);
  layer(out, from, l);
};

/** The same, each step between two rings on its own: hard edges, as a bevel has. */
export const bevelled = (
  out: number[],
  rows: readonly Row[],
  n: number,
  paint: (step: number) => readonly number[],
  l: number,
  e = 1,
) => {
  for (let i = 1; i < rows.length; i++) {
    turned(out, [rows[i - 1], rows[i]], n, paint(i - 1), l, e);
  }
};

/**
 * A plate across x, `half` thick each side of `x`, its convex outline `at` [ahead, up], its borders bevelled by `bevel` (0: square)
 * in `worn`, the rest in `rgb`.
 */
export const plate = (
  out: number[],
  at: readonly (readonly [number, number])[],
  x: number,
  half: number,
  bevel: number,
  rgb: number[],
  worn: number[],
  l: number,
) => {
  const n = at.length;
  const mid = [0, 1].map(d => at.reduce((s, p) => s + p[d], 0) / n);
  /** The outline's lines, each moved in by `d`: where the i-th meets the one before. */
  const inner = at.map((p, i) => {
    const [a, b] = [at[(i + n - 1) % n], at[(i + 1) % n]].map((o, k) => {
      const v = k ? [o[0] - p[0], o[1] - p[1]] : [p[0] - o[0], p[1] - o[1]];
      const len = Math.hypot(v[0], v[1]);
      const m = [-v[1] / len, v[0] / len];
      const s = m[0] * (mid[0] - p[0]) + m[1] * (mid[1] - p[1]) < 0 ? -1 : 1;
      return [m[0] * s, m[1] * s];
    });
    const k = bevel / (1 + a[0] * b[0] + a[1] * b[1]);
    return [p[0] + (a[0] + b[0]) * k, p[1] + (a[1] + b[1]) * k] as const;
  });
  const middle: Vec3 = [x, mid[1], -mid[0]];
  const face = (p: Vec3[], c: number[]) => {
    const flat = unit(cross(sub(p[1], p[0]), sub(p[2], p[0])));
    const away = sub(p[0], middle);
    const s = flat[0] * away[0] + flat[1] * away[1] + flat[2] * away[2] < 0 ? -1 : 1;
    const m = flat.map(v => v * s) as Vec3;
    quad(
      p,
      () => m,
      i => vertex(out, p[i], m, c, l),
    );
  };
  const on = ([f, y]: readonly [number, number], out: number): Vec3 => [x + out, y, -f];
  const w = half - bevel;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    face([on(at[i], -w), on(at[i], w), on(at[j], w), on(at[j], -w)], rgb);
    for (const s of bevel ? [-1, 1] : []) {
      face(
        [on(at[i], s * w), on(at[j], s * w), on(inner[j], s * half), on(inner[i], s * half)],
        worn,
      );
    }
  }
  for (const s of [-1, 1]) {
    for (let i = 1; i < n - 1; i += 2) {
      face(
        [inner[0], inner[i], inner[i + 1], inner[Math.min(i + 2, n - 1)]].map(p => on(p, s * half)),
        rgb,
      );
    }
  }
};

/** The distance `away` to the half metre, up to where the light's lines are at their widest (BLADE, SHIELD `least`): what a kept mesh is built for. */
export const farAs = (away: number): number =>
  away > 0 ? Math.min(Math.max(1, Math.round(away * 2)), 24) / 2 : 0;
