// Vector maths the procedural pieces share beyond mesh.ts's (sub, add, dot, cross, unit, mix).
import type { Vec3 } from '../mesh';

/** `v` kept within [lo, hi]. */
export const clamp = (v: number, lo = 0, hi = 1) => Math.min(Math.max(v, lo), hi);

/** `p` moved `k` times `d`. */
export const along = (p: Vec3, d: Vec3, k = 1): Vec3 => [
  p[0] + d[0] * k,
  p[1] + d[1] * k,
  p[2] + d[2] * k,
];

/** `v` turned the other way. */
export const neg = (v: Vec3): Vec3 => [-v[0], -v[1], -v[2]];
