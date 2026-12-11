import { DOWN_TICKS } from '../../shared/constants/guns';
import { STILL } from '../../shared/physics';
import type { PlayerState } from '../../shared/types';
import { STRIDE } from '../mesh';
import { soldier } from '../soldier/draw';
import type { Runner } from '../soldier/types';

export const state = (id: number, over: Partial<PlayerState>): PlayerState => ({
  id,
  x: 0,
  y: 0,
  z: 0,
  vy: 0,
  yaw: 0,
  pitch: 0,
  ground: true,
  ...STILL,
  ...over,
});
/** The lowest of the vertices a runner is drawn with, over its feet. */
export const lowest = (r: Runner) => {
  const out: number[] = [];
  soldier(out as never, r, [0, 0, 1], 3, false, true);
  let m = Infinity;
  for (let i = 1; i < out.length; i += STRIDE) {
    m = Math.min(m, out[i]);
  }
  return m - r.p.y;
};
/** The frames the body lies before it sinks into the floor for its last half second (stance()). */
export const LYING = DOWN_TICKS - 31;
