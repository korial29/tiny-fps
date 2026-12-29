// Test helper: the look of one who swims to a place, or walks to it: forward goes where he looks.
import { MODE } from '../src/shared/types';
import type { PlayerState } from '../src/shared/types';
import { toward } from './pilot';

export const swimTo = (
  p: Pick<PlayerState, 'x' | 'y' | 'z' | 'mode'>,
  [x, y, z]: readonly [x: number, y: number, z: number],
): { yaw: number; pitch: number } => ({
  yaw: toward(p.x, p.z, x, z),
  pitch:
    p.mode === MODE.SWIM ? Math.atan2(y - p.y, Math.max(0.2, Math.hypot(x - p.x, z - p.z))) : 0,
});
