// How the broken pieces lie: turned about their own length, then let down until both their ends rest on the paving.
import type { Vec3 } from '../../mesh';
import { STRIDE, cross, dot, unit } from '../../mesh';
import type { To } from '../kit';
import type { Part } from './cut';
import type { Figure } from './data';

type Axes = [Vec3, Vec3, Vec3];

/** The frame whose x is `n`, turned about it by `roll`: a place told along its three axes. */
export const turnedTo = (n: Vec3, roll: number): Axes => {
  const x = unit(n);
  const side = unit(cross(x, Math.abs(x[1]) > 0.7 ? [0, 0, 1] : [0, 1, 0]));
  const up = cross(side, x);
  const [c, s] = [Math.cos(roll), Math.sin(roll)];
  const y = up.map((v, i) => v * c + side[i] * s) as Vec3;
  return [x, y, cross(x, y)];
};

/** The lowest place of `v` (metres of the statue) in `axes`, from the share `a` to `b` of its length. */
const lowest = (v: number[], k: number, axes: Axes, tilt: number, a: number, b: number): Vec3 => {
  const [c, s] = [Math.cos(tilt), Math.sin(tilt)];
  let low: Vec3 = [0, Infinity, 0];
  for (let i = 0; i < v.length; i += STRIDE) {
    const p: Vec3 = [v[i] * k, v[i + 1] * k, v[i + 2] * k];
    const [x, y] = [dot(p, axes[0]), dot(p, axes[1])];
    if (x >= a && x <= b && x * s + y * c < low[1]) {
      low = [x * c - y * s, x * s + y * c, 0];
    }
  }
  return low;
};

/** `part` on the ground, its length along the heading `yaw` from `at` (its near end, or its middle), sunk by `sunk`. */
export const onto = (
  { skin }: Part,
  axes: Axes,
  { yaw, at }: { yaw: number; at: readonly [number, number] },
  k: number,
  sunk: number,
  end = false,
): To => {
  let [lo, hi, z0, z1] = [Infinity, -Infinity, Infinity, -Infinity];
  for (let i = 0; i < skin.length; i += STRIDE) {
    const p: Vec3 = [skin[i] * k, skin[i + 1] * k, skin[i + 2] * k];
    const [x, z] = [dot(p, axes[0]), dot(p, axes[2])];
    [lo, hi, z0, z1] = [Math.min(lo, x), Math.max(hi, x), Math.min(z0, z), Math.max(z1, z)];
  }
  // Both ends down: each third's lowest place, until they are level.
  let tilt = 0;
  const third = (hi - lo) / 3;
  for (let i = 0; i < 8; i++) {
    const a = lowest(skin, k, axes, tilt, lo, lo + third);
    const b = lowest(skin, k, axes, tilt, hi - third, hi);
    tilt -= Math.atan2(b[1] - a[1], b[0] - a[0]);
  }
  const floor = lowest(skin, k, axes, tilt, lo, hi)[1] + sunk;
  const [c, s] = [Math.cos(tilt), Math.sin(tilt)];
  const [cy, sy] = [Math.cos(yaw), Math.sin(yaw)];
  const from = end ? lo : (lo + hi) / 2;
  const mid = end ? 0 : (z0 + z1) / 2;
  return p => {
    const [x, y, z] = [dot(p, axes[0]), dot(p, axes[1]), dot(p, axes[2]) - mid];
    const [l, h] = [x * c - y * s - from, x * s + y * c - floor];
    return [at[0] + l * cy + z * sy, h, at[1] - l * sy + z * cy];
  };
};

/** Him on his back, his head away from the drum, rolled a little towards the south street. */
export const laidOut = (body: Part, { lie, k }: Figure, sunk: number): To => {
  const [c, s] = [Math.cos(lie.roll), Math.sin(lie.roll)];
  // Up him; his front to the sky and to the south; his left.
  const up: Vec3 = [0, 1, 0];
  const y: Vec3 = [s, 0, -c];
  return onto(body, [up, y, cross(up, y)], lie, k, sunk, true);
};
