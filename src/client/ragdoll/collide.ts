// A ragdoll's joints against the world: balls of a radius each, pushed out of the boxes (brushes)
// and above the relief. Pure, no DOM.
import { ground } from '../../shared/relief';
import { near } from '../../shared/world';
import type { Brush, World } from '../../shared/world';
import type { Vec3 } from '../mesh';

/** The brushes near a body: gathered once a step for all its joints. */
export const around = (w: World, at: Vec3, r: number): Brush[] =>
  near(w, at[0], at[2], r).map(i => w.def.brushes[i]);

/**
 * Pushes the ball at `p` (radius `r`, last at `was`) out of the boxes and the relief, the shortest
 * way, upward when it came from above a top. Returns whether it rests on something below it.
 */
export const collide = (
  p: Vec3,
  was: Vec3,
  r: number,
  boxes: Brush[],
  w: World | undefined,
  floor: number,
): boolean => {
  let under = false;
  const g = w ? ground(w, p[0], p[2]) : floor;
  if (p[1] < g + r) {
    p[1] = g + r;
    under = true;
  }
  for (const { min, max } of boxes) {
    if (
      p[0] <= min[0] - r ||
      p[0] >= max[0] + r ||
      p[2] <= min[2] - r ||
      p[2] >= max[2] + r ||
      p[1] <= min[1] - r ||
      p[1] >= max[1] + r
    ) {
      continue;
    }
    // Came down onto the top: out upward, whatever the sides.
    if (was[1] >= max[1] + r - 0.02) {
      p[1] = max[1] + r;
      under = true;
      continue;
    }
    const out = [
      p[0] - (min[0] - r),
      max[0] + r - p[0],
      p[1] - (min[1] - r),
      max[1] + r - p[1],
      p[2] - (min[2] - r),
      max[2] + r - p[2],
    ];
    let k = 0;
    for (let i = 1; i < 6; i++) {
      if (out[i] < out[k]) {
        k = i;
      }
    }
    const axis = k >> 1;
    p[axis] += k & 1 ? out[k] : -out[k];
    under ||= k == 3;
  }
  return under;
};
