import { STILL } from '../../shared/physics';
import type { PlayerState } from '../../shared/types';
import { BUILD } from '../rig';

export const F = BUILD.FEMALE;
export const who = (o: Partial<PlayerState> = {}): PlayerState => ({
  id: 1,
  x: 5,
  y: 1,
  z: -3,
  vy: 0,
  yaw: 0,
  pitch: 0,
  ground: true,
  ...STILL,
  ...o,
});
