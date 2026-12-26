// Where a point of the Dreadnought is as it was last drawn (dread/state.ts drawn), nothing allocated: what it
// fires leaves its own muzzle, racks and lens, wherever its acts have them.
import { JOINTS, POINTS } from '../../dread/data/joints';
import type { Point } from '../../dread/data/joints';
import { drawn } from '../../dread/state';

/** The point last asked for, in the world. */
export const P = [0, 0, 0] as [number, number, number];

/** Sets P to `name` on it as drawn, else as it would stand at (x, y, z) facing `yaw`. */
export const locate = (name: Point, x: number, y: number, z: number, yaw: number): typeof P => {
  const { on, at } = POINTS[name];
  const s = drawn.at;
  if (!s) {
    const [c, n] = [Math.cos(yaw), Math.sin(yaw)];
    P[0] = x + at[0] * c + at[2] * n;
    P[1] = y + at[1];
    P[2] = z - at[0] * n + at[2] * c;
    return P;
  }
  const [o, q, j] = [s.pos[on], s.rot[on], JOINTS[on].at];
  const [u, v, w] = [at[0] - j[0], at[1] - j[1], at[2] - j[2]];
  const tx = 2 * (q[1] * w - q[2] * v);
  const ty = 2 * (q[2] * u - q[0] * w);
  const tz = 2 * (q[0] * v - q[1] * u);
  P[0] = o[0] + u + q[3] * tx + q[1] * tz - q[2] * ty;
  P[1] = o[1] + v + q[3] * ty + q[2] * tx - q[0] * tz;
  P[2] = o[2] + w + q[3] * tz + q[0] * ty - q[1] * tx;
  return P;
};
