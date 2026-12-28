// The near sun window's matrix for each frame (data.ts), and where the shader finds it (glsl.ts Wn).
import type { Vec3 } from '../../mesh';
import { sunProj } from '../camera';
import { SUN_AREA } from '../constants';
import { NEAR_AHEAD, NEAR_AREA } from './data';

/** Wn when there is no near window in a frame: everything is past its edge. */
export const NOWHERE = [9, 9, 9, 0];

/**
 * The near window for an eye looking along `yaw`: its view-projection, snapped to its own texels
 * (sunProj()) so that its edges keep theirs as the eye moves, and Wn, from the clip space of the wide
 * window `wide` of the same sun. Both have the same axes and depth, so a move and a scale do.
 */
export const nearSun = (sunDir: Vec3, eye: Vec3, yaw: number, wide: Float32Array) => {
  const at: Vec3 = [
    eye[0] - Math.sin(yaw) * NEAR_AHEAD,
    eye[1],
    eye[2] - Math.cos(yaw) * NEAR_AHEAD,
  ];
  const m = sunProj(sunDir, at, NEAR_AREA);
  const k = SUN_AREA / NEAR_AREA;
  return { m, wn: [m[12] - k * wide[12], m[13] - k * wide[13], m[14] - wide[14], k] };
};
