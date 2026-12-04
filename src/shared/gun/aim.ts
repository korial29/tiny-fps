// The screen the shoulder cannon's lock reads (gun.ts), shared by the host and the client.
import type { PlayerState } from '../types';

/** Whether a Hunter holds a weapon that locks on and guides its shots: the shoulder cannon or the wrist laser. */
export const guides = (p: Pick<PlayerState, 'railed' | 'flaked'>): boolean =>
  !!p.railed || !!p.flaked;

/**
 * The half width and height of the screen as the shoulder cannon's lock reads it, as the tangents
 * of the look's half angles: a 70° view high on a 16:9 screen. Host and client share it, so the
 * lock breaks on both when the target leaves it.
 */
export const SCREEN: readonly [number, number] = [1.2, 0.7];

/** Whether `point` is on the screen of an eye at `eye` looking along `yaw` and `pitch` (SCREEN). */
export const onScreen = (
  eye: readonly number[],
  yaw: number,
  pitch: number,
  point: readonly number[],
): boolean => {
  const [cp, sp, cy, sy] = [Math.cos(pitch), Math.sin(pitch), Math.cos(yaw), Math.sin(yaw)];
  const d = [0, 1, 2].map(i => point[i] - eye[i]);
  // Forward, right and up: yaw zero faces -z with +x on the right.
  const z = -d[0] * sy * cp + d[1] * sp - d[2] * cy * cp;
  const x = d[0] * cy - d[2] * sy;
  const y = d[0] * sy * sp + d[1] * cp + d[2] * cy * sp;
  return z > 0 && Math.abs(x) < SCREEN[0] * z && Math.abs(y) < SCREEN[1] * z;
};
