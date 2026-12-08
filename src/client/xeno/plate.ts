// The xenomorph's plates of bone (the user, 2026-12-08, after a reference sculpt): the shoulders'
// hoods, the forearms' blades and the plates hanging over the hips and down the thighs. Each one
// thin leaf along a curve, its edges rounded, its ends drawn to a point.

import { TAU } from '../../shared/physics';
import { sheet } from '../helmet/maths';
import type { Spot } from '../helmet/maths';
import { cross, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { turn } from '../rig';
import type { Quat } from '../rig';
import type { Out } from '../verts';
import { on } from './common';
import { CHITIN_X } from './data/common';

/**
 * A leaf at `s` (0 to 1 along it), in its joint's frame: the point of its middle line, the way
 * across its face (unit), the way its face looks (unit, square to the other), its half width, its
 * half thickness, and how far its edges bend back from the way it looks, in half widths (a cupped
 * plate over a round shape).
 */
export type Leaf = (
  s: number,
) => [p: Vec3, across: Vec3, up: Vec3, w: number, h: number, cup: number];

/** The section of `leaf` at `s`, turn `t` (0 to 1) round it: an ellipse, bent back by its cup. */
const at = (leaf: Leaf, s: number, t: number): Vec3 => {
  const [p, a, u, w, h, cup] = leaf(s);
  const [x, y] = [Math.cos(t * TAU), Math.sin(t * TAU)];
  const k = h * y - cup * w * x * x;
  return [0, 1, 2].map(i => p[i] + a[i] * w * x + u[i] * k) as Vec3;
};

/**
 * The plate `leaf` in the frame (at, q) of a joint, `k` rows along and `n` points round each: a
 * row of no width is one point, so a leaf whose width falls to nothing at an end closes there in a
 * point. Normals by differences, wound out of the plate.
 */
export const plate = (
  out: Out,
  o: Vec3,
  q: Quat,
  leaf: Leaf,
  k: number,
  n: number,
  col: number[] = CHITIN_X,
) => {
  const e = 1e-4;
  const rows = Array.from({ length: k + 1 }, (_, i): Spot[] => {
    const s = i / k;
    const [p, , u, w] = leaf(s);
    if (w < 1e-5) {
      // The point: its normal along the leaf, out of its end.
      const d = unit(sub(p, leaf(s ? s - 0.02 : 0.02)[0]));
      return [[on(o, q, p), turn(q, d)]];
    }
    const row = Array.from({ length: n }, (_, j): Spot => {
      const t = j / n;
      const ds = sub(at(leaf, Math.min(s + e, 1), t), at(leaf, Math.max(s - e, 0), t));
      const dt = sub(at(leaf, s, t + e), at(leaf, s, t - e));
      return [on(o, q, at(leaf, s, t)), unit(cross(dt, ds))];
    });
    // Facing out at the top of its face: the way the leaf looks.
    const m = row[Math.round(n / 4) % n][1];
    const flip = m[0] * u[0] + m[1] * u[1] + m[2] * u[2] < 0 ? -1 : 1;
    return row.map(([v, m]): Spot => [v, turn(q, m.map(c => c * flip) as Vec3)]);
  });
  sheet(rows, col, -1, out);
};

/** The way square to `t` and `a` (unit), on the side of `toward`. */
export const square = (t: Vec3, a: Vec3, toward: Vec3): Vec3 => {
  const u = unit(cross(t, a));
  return u[0] * toward[0] + u[1] * toward[1] + u[2] * toward[2] < 0 ? [-u[0], -u[1], -u[2]] : u;
};

/** The point `s` (0 to 1) of the way along a smooth curve through `pts` (Catmull-Rom, evenly). */
export const curve = (pts: Vec3[], s: number): Vec3 => {
  const f = Math.min(Math.max(s, 0), 1) * (pts.length - 1);
  const i = Math.min(Math.floor(f), pts.length - 2);
  const u = f - i;
  const [a, b, c, d] = [pts[i - 1] ?? pts[i], pts[i], pts[i + 1], pts[i + 2] ?? pts[i + 1]];
  const [u2, u3] = [u * u, u * u * u];
  const w = [-u3 + 2 * u2 - u, 3 * u3 - 5 * u2 + 2, -3 * u3 + 4 * u2 + u, u3 - u2];
  return [0, 1, 2].map(j => (a[j] * w[0] + b[j] * w[1] + c[j] * w[2] + d[j] * w[3]) / 2) as Vec3;
};

/** The value `s` (0 to 1) of the way along `vals`, on a smooth curve through them, never under 0. */
export const eased = (vals: number[], s: number) =>
  Math.max(
    curve(
      vals.map((v): Vec3 => [v, 0, 0]),
      s,
    )[0],
    0,
  );

/** The way along `pts` at `s` (unit). */
export const tangent = (pts: Vec3[], s: number): Vec3 =>
  unit(sub(curve(pts, Math.min(s + 0.01, 1)), curve(pts, Math.max(s - 0.01, 0))));
