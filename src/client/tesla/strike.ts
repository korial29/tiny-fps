// A branch of the Tesla bolt that strikes the wall or the floor near it: one world ray, some frames.
import { ray } from '../../shared/world';
import type { World } from '../../shared/world';
import type { Vec3 } from '../mesh';
import { STRIKE_CHANCE, STRIKE_DOWN, STRIKE_REACH } from './constants';

/**
 * Where a branch of the bolt from `a` to `b` strikes, if it does this frame: from a point `t` along
 * it (0.25 to 0.85), out across and down to the first face within STRIKE_REACH. `rnd` gives numbers
 * in [-1, 1).
 */
export const strike = (
  w: World,
  a: Vec3,
  b: Vec3,
  rnd: () => number,
): { t: number; p: Vec3 } | undefined => {
  if (rnd() * 0.5 + 0.5 > STRIKE_CHANCE) {
    return undefined;
  }
  const t = 0.55 + 0.3 * rnd();
  const o: Vec3 = [0, 1, 2].map(i => a[i] + (b[i] - a[i]) * t) as Vec3;
  const [x, z] = [rnd(), rnd()];
  const y = -STRIKE_DOWN - 0.4 * Math.abs(rnd());
  const l = Math.hypot(x, y, z) || 1;
  const d: Vec3 = [x / l, y / l, z / l];
  const s = ray(w, o, d, STRIKE_REACH);
  return s < STRIKE_REACH
    ? { t, p: [o[0] + d[0] * s, o[1] + d[1] * s, o[2] + d[2] * s] }
    : undefined;
};
