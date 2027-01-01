// The neon signs as they are built: each takes a number, which its tubes carry in their layer and the shader
// (wet/glsl.ts) gives its own temper, and is kept for the light it throws.
import type { Vec3 } from '../../mesh';
import { LIGHT } from '../kit';
import type { Rgb, To } from '../kit';
import { MOST_SIGNS, SIGN_STEP } from './data';

export interface Sign {
  at: Vec3;
  rgb: Rgb;
  /** Half its size. */
  r: number;
}

/** Keeps a lit sign in `all`, its middle at `at` in the frame `to`, and gives the layer of its tubes; LIGHT alone when none are kept. */
export const lightUp = (
  all: Sign[] | undefined,
  at: Vec3,
  rgb: Rgb,
  r: number,
  to?: To,
): number => {
  if (!all) {
    return LIGHT;
  }
  const p = to ? to(at) : at;
  // Built again for afar, a sign keeps its number: it flickers as one, near or far.
  const k = all.findIndex(s => Math.hypot(s.at[0] - p[0], s.at[1] - p[1], s.at[2] - p[2]) < 0.01);
  if (k >= 0) {
    return LIGHT - SIGN_STEP * (k + 1);
  }
  if (all.length >= MOST_SIGNS) {
    return LIGHT;
  }
  all.push({ at: p, rgb, r });
  return LIGHT - SIGN_STEP * all.length;
};
