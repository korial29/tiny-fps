// Vector maths the procedural pieces share beyond mesh.ts's (sub, add, dot, cross, unit, mix).
import type { Vec3 } from '../mesh';

/** `p` moved `k` times `d`. */
export const along = (p: Vec3, d: Vec3, k = 1): Vec3 => [
  p[0] + d[0] * k,
  p[1] + d[1] * k,
  p[2] + d[2] * k,
];

/** `v` turned the other way. */
export const neg = (v: Vec3): Vec3 => [-v[0], -v[1], -v[2]];

/** The numbers of `a` moved the share `t` of the way to those of `b`, `a + (b - a) t` each. */
export const blend = (a: number[], b: number[], t: number): number[] =>
  a.map((v, i) => v + (b[i] - v) * t);

/** sign(v) |v|^e: e under 1 squares a section's corners off, 1 keeps it an ellipse. */
export const pow = (v: number, e: number): number => Math.sign(v) * Math.abs(v) ** e;

/** `a` moved the share `t` of the way to `b`: `a + (b - a) t`. */
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
