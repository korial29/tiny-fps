// The weapon's inertia on the mouse: how far the hands in the own view trail the look. Drawn only:
// the camera, the shots and the simulation keep the real look.
import { clamp } from '../../../shared/maths/clamp';
import { SWAY_LAG, SWAY_MAX, SWAY_ROLL, SWAY_SNAP, SWAY_SPRING } from './data';

export interface Sway {
  /**
   * Radians added to the look the own body is posed with: yaw (positive left), pitch (positive
   * up) and roll (positive right). Its hands and what they hold go with them; the legs do not.
   */
  readonly hand: [number, number, number];
  /** Advances dt seconds to the look `yaw` and `pitch`; without a look (no player) it settles back. */
  update(dt: number, yaw?: number, pitch?: number): void;
}

/** The shortest turn from `a` to `b`, radians. */
const turned = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

export const createSway = (): Sway => {
  /** The lag across and up, and their speeds. */
  const at = [0, 0];
  const v = [0, 0];
  let last: [number, number] | undefined;
  const hand: [number, number, number] = [0, 0, 0];
  return {
    hand,
    update(dt, yaw, pitch) {
      const want = [0, 0];
      const look = yaw === undefined || pitch === undefined ? undefined : [yaw, pitch];
      // A frozen frame (the hit-stop) leaves the hands where they are.
      if (dt <= 0) {
        return;
      }
      if (look && last) {
        const d = [turned(last[0], look[0]), look[1] - last[1]];
        if (Math.hypot(d[0], d[1]) < SWAY_SNAP) {
          for (let i = 0; i < 2; i++) {
            want[i] = clamp((-d[i] / dt) * SWAY_LAG, -SWAY_MAX[i], SWAY_MAX[i]);
          }
        }
      }
      last = look ? [look[0], look[1]] : undefined;
      // Sub-stepped, so that it settles the same at any frame rate.
      const [w, z] = SWAY_SPRING;
      const n = Math.ceil(dt * 240);
      for (let k = 0; k < n; k++) {
        for (let i = 0; i < 2; i++) {
          v[i] += (w * w * (want[i] - at[i]) - 2 * z * w * v[i]) * (dt / n);
          at[i] += v[i] * (dt / n);
        }
      }
      hand[0] = at[0];
      hand[1] = at[1];
      hand[2] = SWAY_ROLL * at[0];
    },
  };
};
