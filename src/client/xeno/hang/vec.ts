// The little vector sums the hanging body is made of (hang.ts, limbs.ts, pose.ts).
import type { Vec3 } from '../../mesh';
import type { Quat } from '../../rig';

/** a + p b + q c + r d. */
export const along = (a: Vec3, b: Vec3, p: number, c?: Vec3, q = 0, d?: Vec3, r = 0): Vec3 => [
  a[0] + b[0] * p + (c ? c[0] * q : 0) + (d ? d[0] * r : 0),
  a[1] + b[1] * p + (c ? c[1] * q : 0) + (d ? d[1] * r : 0),
  a[2] + b[2] * p + (c ? c[2] * q : 0) + (d ? d[2] * r : 0),
];

/** The turn `q` as a vector: its axis, as long as its angle, the short way round. */
export const spun = ([x, y, z, w]: Quat): Vec3 => {
  const s = Math.hypot(x, y, z);
  const k = s < 1e-9 ? 0 : (2 * Math.atan2(w < 0 ? -s : s, Math.abs(w))) / s;
  return [x * k, y * k, z * k];
};

/** The turn a vector of spun()'s stands for. */
export const turnedBy = ([x, y, z]: Vec3): Quat => {
  const a = Math.hypot(x, y, z);
  const k = a < 1e-9 ? 0.5 : Math.sin(a / 2) / a;
  return [x * k, y * k, z * k, Math.cos(a / 2)];
};
