// How long a body in the air has before its feet reach the floor, from its height and its upward
// speed: what the landing's reach is timed on. Cheap, no ray of its own: the floor is the one under
// the feet if the caller knows it, else the take-off's. The gravity is measured over the flight, so
// the moon's half gravity needs no flag. Visual only.
import { GRAVITY, STEP_H } from '../../shared/constants/core';
import { clamp } from '../../shared/maths/clamp';

export interface Flight {
  /** Seconds since the feet left the floor; -1 on it. */
  t: number;
  /** The height and the upward speed the flight started at. */
  y0: number;
  vy0: number;
  /** The gravity as measured over the flight so far, m/s². */
  g: number;
  /** Seconds left before the feet reach the floor, as of the last step: 0 on it. */
  left: number;
}

export const flight = (): Flight => ({ t: -1, y0: 0, vy0: 0, g: GRAVITY, left: 0 });

/** The time a body at `h` metres over its floor, rising at `vy` m/s, takes to reach it under `g`. */
export const landIn = (h: number, vy: number, g: number): number =>
  (vy + Math.sqrt(Math.max(vy * vy + 2 * g * Math.max(h, 0), 0))) / g;

/**
 * One frame on, `dt` seconds: in the `air` or not, the feet at `y`, rising at `vy`. `ground`: the
 * floor's height under the feet when a probe found one, else undefined: the take-off's floor then,
 * or a step under the feet once they are below it. Returns the seconds left (Flight.left).
 */
export const fly = (
  f: Flight,
  air: boolean,
  y: number,
  vy: number,
  dt: number,
  ground?: number,
): number => {
  if (!air) {
    f.t = -1;
    f.left = 0;
    return 0;
  }
  if (f.t < 0) {
    // The feet already rose a frame's worth off the floor they left.
    [f.t, f.y0, f.vy0, f.g] = [0, y - Math.max(vy, 0) * dt, vy, GRAVITY];
  } else {
    f.t += dt;
  }
  // Measured once the speed has changed enough to tell: a ballistic flight's is exact.
  const lost = f.vy0 - vy;
  if (f.t > 0.05 && lost > 0.3) {
    f.g = clamp(lost / f.t, 2, 4 * GRAVITY);
  }
  const floor = ground ?? (y >= f.y0 ? f.y0 : y - STEP_H);
  f.left = landIn(y - floor, vy, f.g);
  return f.left;
};
