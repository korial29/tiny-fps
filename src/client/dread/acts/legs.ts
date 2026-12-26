// The Dreadnought's legs and its fist's arm, solved to where their ends are: a hip or a shoulder that turns
// every way, then a hinge about x.
import { sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { axis, mul, turn } from '../../rig';
import type { Quat } from '../../rig';
import { JOINT as J, JOINTS } from '../data/joints';

export const RAD = Math.PI / 180;
export const X = (a: number): Quat => axis([1, 0, 0], a);
export const Y = (a: number): Quat => axis([0, 1, 0], a);
export const Z = (a: number): Quat => axis([0, 0, 1], a);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Two bones, the first from its joint to the hinge, the second on to the end, as they stand. */
export interface Limb {
  a: Vec3;
  b: Vec3;
}
const at = (j: number) => JOINTS[j].at;
export const LEGS: readonly Limb[] = [J.HIP_R, J.HIP_L].map(h => ({
  a: sub(at(h + 1), at(h)),
  b: sub(at(h + 2), at(h + 1)),
}));

/** The turns of a limb whose end is at `to` from its joint, in its parent's frame, turned `yaw` about its y; as near as `least` and `most` let its hinge come (radians). */
export const reach = (
  { a, b }: Limb,
  to: Vec3,
  yaw: number,
  [least, most]: readonly [number, number],
): [root: Quat, hinge: number] => {
  const [la, lb] = [Math.hypot(a[1], a[2]), Math.hypot(b[1], b[2])];
  const side = a[0] + b[0];
  const off = wrap(Math.atan2(a[2], a[1]) - Math.atan2(b[2], b[1]));
  const d2 = to[0] ** 2 + to[1] ** 2 + to[2] ** 2 - side ** 2;
  const c = Math.max(-1, Math.min(1, (d2 - la * la - lb * lb) / (2 * la * lb)));
  const k = Math.max(least, Math.min(most, off - Math.sign(off) * Math.acos(c)));
  const v = turn(X(k), b);
  const [y, z] = [a[1] + v[1], a[2] + v[2]];
  const [tx, ty, tz] = turn(Y(-yaw), to);
  const down = -Math.sqrt(Math.max(1e-6, tx * tx + ty * ty - side * side));
  const roll = wrap(Math.atan2(ty, tx) - Math.atan2(down, side));
  const pitch = wrap(Math.atan2(tz, down) - Math.atan2(z, y));
  return [mul(Y(yaw), mul(Z(roll), X(pitch))), k];
};

/** The turn of a joint in its parent's frame as degrees about y, then z, then x: what `reach` and the poses are made of. */
export const angles = (q: Quat): [x: number, y: number, z: number] => {
  const [x, y, z] = [turn(q, [1, 0, 0]), turn(q, [0, 1, 0]), turn(q, [0, 0, 1])];
  return [
    Math.atan2(-z[1], y[1]) / RAD,
    Math.atan2(-x[2], x[0]) / RAD,
    Math.asin(Math.max(-1, Math.min(1, x[1]))) / RAD,
  ];
};
