// Vector maths the procedural pieces share beyond mesh.ts's (sub, add, dot, cross, unit, mix).
import type { Vec3 } from '../mesh';
import type { Quat } from '../rig';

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

// Moved from hunter/harpoon/draw.ts, for the landing barge's pieces (assault/barge/draw.ts).
/** The turn that carries the model's x, y and z onto `right`, `up` and backward (-`forward`). */
export const quatOf = ([r, u, f]: Vec3[]): Quat => {
  // The turn's matrix by columns: right, up and back.
  const [m00, m10, m20] = r;
  const [m01, m11, m21] = u;
  const [m02, m12, m22] = [-f[0], -f[1], -f[2]];
  const trace = m00 + m11 + m22;
  if (trace > 0) {
    const s = 0.5 / Math.sqrt(trace + 1);
    return [(m21 - m12) * s, (m02 - m20) * s, (m10 - m01) * s, 0.25 / s];
  }
  if (m00 > m11 && m00 > m22) {
    const s = 2 * Math.sqrt(1 + m00 - m11 - m22);
    return [0.25 * s, (m01 + m10) / s, (m02 + m20) / s, (m21 - m12) / s];
  }
  if (m11 > m22) {
    const s = 2 * Math.sqrt(1 + m11 - m00 - m22);
    return [(m01 + m10) / s, 0.25 * s, (m12 + m21) / s, (m02 - m20) / s];
  }
  const s = 2 * Math.sqrt(1 + m22 - m00 - m11);
  return [(m02 + m20) / s, (m12 + m21) / s, 0.25 * s, (m10 - m01) / s];
};
