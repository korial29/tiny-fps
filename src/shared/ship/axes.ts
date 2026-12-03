import type { Rover } from '../types';
import { cos, sin } from './constants';
import type { Vec3 } from './constants';

/** The ship's axes in the world: right, up and the nose, pitched and banked (mesh.ts's basis()). */
export const axes = (r: Rover): [Vec3, Vec3, Vec3] => {
  const [sy, cy, sp, cp, sr, cr] = [
    sin(r.yaw),
    cos(r.yaw),
    sin(r.pitch),
    cos(r.pitch),
    sin(r.roll),
    cos(r.roll),
  ];
  const R: Vec3 = [cy, 0, -sy];
  const U: Vec3 = [sy * sp, cp, cy * sp];
  return [
    [R[0] * cr - U[0] * sr, R[1] * cr - U[1] * sr, R[2] * cr - U[2] * sr],
    [U[0] * cr + R[0] * sr, U[1] * cr + R[1] * sr, U[2] * cr + R[2] * sr],
    [-sy * cp, sp, -cy * cp],
  ];
};

/** Points on the same ship share its axes until it turns. */
const frames = new WeakMap<
  Rover,
  { yaw: number; pitch: number; roll: number; axes: [Vec3, Vec3, Vec3] }
>();
const pointAxes = (r: Rover): [Vec3, Vec3, Vec3] => {
  const f = frames.get(r);
  if (f && f.yaw === r.yaw && f.pitch === r.pitch && f.roll === r.roll) {
    return f.axes;
  }
  const next = { yaw: r.yaw, pitch: r.pitch, roll: r.roll, axes: axes(r) };
  frames.set(r, next);
  return next.axes;
};

/** A point of the ship, `b` m right of the centre, `u` m above it and `a` m ahead of it. */
export const point = (r: Rover, b: number, u: number, a: number): Vec3 => {
  const [R, U, F] = pointAxes(r);
  return [
    r.x + R[0] * b + U[0] * u + F[0] * a,
    r.y + R[1] * b + U[1] * u + F[1] * a,
    r.z + R[2] * b + U[2] * u + F[2] * a,
  ];
};
