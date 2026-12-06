import type { PlayerState } from '../../shared/types';
import { basis } from '../mesh';
import type { Vec3 } from '../mesh';
export { DASH_RATE, RAW } from './data/common';

/** A point 30 m along the look of `p`, for a runner that has not shot yet. */
export const far = (p: PlayerState): Vec3 => {
  const f = basis(p.yaw, p.pitch)[2];
  return [p.x + f[0] * 30, p.y + 1.6 + f[1] * 30, p.z + f[2] * 30];
};
