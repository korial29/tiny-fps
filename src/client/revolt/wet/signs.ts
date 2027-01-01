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
  if (!all || all.length >= MOST_SIGNS) {
    return LIGHT;
  }
  all.push({ at: to ? to(at) : at, rgb, r });
  return LIGHT - SIGN_STEP * all.length;
};
