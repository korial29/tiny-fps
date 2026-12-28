// An ink's frame set at a place, turned and leant.
import type { Vec3 } from '../mesh';
import type { Ink } from '../yard/kit';

/** An ink whose frame is set at `at`, turned by `yaw` and leant by `lean`. */
export const tilted = (k: Ink, at: Vec3, yaw: number, lean: number): Ink => {
  const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
  const [u, v] = [Math.sin(lean), Math.cos(lean)];
  const { to = (p: Vec3) => p } = k;
  return {
    ...k,
    to: ([x, y, z]) => {
      const [X, Y] = [x * v - y * u, x * u + y * v];
      return to([at[0] + X * c + z * s, at[1] + Y, at[2] - X * s + z * c]);
    },
  };
};
