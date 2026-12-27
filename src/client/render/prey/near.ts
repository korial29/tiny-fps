import type { PlayerState } from '../../../shared/types';
import { heightOf } from '../../../shared/physics';
import type { Vec3 } from '../../mesh';
import { GLOW_FULL, GLOW_GONE, LINE_WHOLE } from './data';

/** How much of its glow a prey in sight keeps, `d` metres from the eye: 1 from GLOW_FULL on, 0 up to GLOW_GONE. */
export const glowAt = (d: number): number => {
  const k = Math.min(Math.max((d - GLOW_GONE) / (GLOW_FULL - GLOW_GONE), 0), 1);
  return k * k * (3 - 2 * k);
};

/** How much of its width the contour has where the prey keeps `glow` of its glow: none on a whole one. */
export const lineAt = (glow: number): number => Math.min((1 - glow) / LINE_WHOLE, 1);

/** Metres from `eye` to the nearest point of the axis of `p`, from his feet to the top of his head. */
export const reachOf = (eye: Vec3, p: PlayerState): number =>
  Math.hypot(
    p.x - eye[0],
    Math.min(Math.max(eye[1], p.y), p.y + heightOf(p)) - eye[1],
    p.z - eye[2],
  );
