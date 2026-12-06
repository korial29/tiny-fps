import { reach } from '../../body/reach';
import { basis, mix } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { slerp, solve } from '../../rig';
import type { Pose } from '../../rig';
import { clamp } from '../../../shared/maths/clamp';
export { clamp };

export const length = (v: Vec3) => Math.sqrt(v[0] ** 2 + v[1] ** 2 + v[2] ** 2);
export const ease = (u: number) => u * u * (3 - 2 * u);
export const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
export const X: Vec3 = [1, 0, 0];

/** Where `at` is from the other one, `to`: the yaw that faces him, the unit way to him, its right. */
export const facing = (at: Vec3, to: Vec3): [number, Vec3, Vec3] => {
  const yaw = Math.atan2(-(to[0] - at[0]), -(to[2] - at[2]));
  const [right, , fwd] = basis(yaw, 0);
  return [yaw, fwd, right];
};

/** The point `side` across, `toward` along `f` and `up` over the floor from `o`. */
export const off = (o: Vec3, r: Vec3, f: Vec3, side: number, toward: number, up: number): Vec3 => [
  o[0] + r[0] * side + f[0] * toward,
  o[1] + up,
  o[2] + r[2] * side + f[2] * toward,
];

/**
 * The pose's limb from `j` (thigh or upper arm) onto `to`, the share `m` of the way from where it is.
 * `s`: `q` solved, the same for all its limbs, as none moves another.
 */
export const limb = (q: Pose, j: number, to: Vec3, pole: Vec3, m: number, s = solve(q)) => {
  reach(q, s, j, mix(s.pos[j + 2], to, m), pole);
};

/** limb(), its middle joint swung out to `pole` as `m` grows, `k` of the way: it does not jump there. */
export const seized = (
  q: Pose,
  j: number,
  to: Vec3,
  pole: Vec3,
  m: number,
  s = solve(q),
  k = clamp(3 * m),
) => {
  const own = [q.rot[j], q.rot[j + 1]];
  limb(q, j, to, pole, m, s);
  own.forEach((o, i) => (q.rot[j + i] = slerp(o, q.rot[j + i], k)));
};

/** Of eased keys [tick, value], the value at `e`: a strike's key (`hard`) speeds up into it, as a blow does. */
export const along = <T>(
  keys: [number, T, boolean?][],
  e: number,
  blend: (a: T, b: T, u: number) => T,
): T => {
  let i = 0;
  while (i < keys.length - 1 && e >= keys[i + 1][0]) {
    i++;
  }
  if (i == keys.length - 1 || e <= keys[0][0]) {
    return keys[e <= keys[0][0] ? 0 : i][1];
  }
  const [[t0, a], [t1, b, hard]] = [keys[i], keys[i + 1]];
  const u = clamp((e - t0) / (t1 - t0));
  return blend(a, b, hard ? u * u : ease(u));
};

export const num = (a: number, b: number, u: number) => a + (b - a) * u;
