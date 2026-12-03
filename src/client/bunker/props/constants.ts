import { ZED } from '../../../shared/beach';
import type { Vec3 } from '../../mesh';
import type { Out } from '../../station/kit';
import { rounded } from '../round';

export const MID = ZED / 2;

/** A box between two corners in any order, on layer -1 unless told. */
export const sl = (o: Out, a: Vec3, b: Vec3, rgb: number[], layer = -1) =>
  rounded(o, a, b, rgb, layer);

export const STEEL = [0.32, 0.33, 0.33];
export const DARK = [0.06, 0.06, 0.07];
export const OLIVE = [0.27, 0.31, 0.22];
export const CREAM = [0.7, 0.66, 0.54];
export const WHITE = [0.82, 0.8, 0.72];
export const RED = [0.62, 0.08, 0.06];
export const YELLOW = [0.85, 0.65, 0.1];
export const WOOD = [0.38, 0.25, 0.13];
export const PALE = [0.55, 0.4, 0.24];
export const BROWN = [0.3, 0.19, 0.11];
export const GREEN = [0.22, 0.3, 0.17];
export const BEIGE = [0.6, 0.55, 0.43];
export const ORANGE = [0.7, 0.33, 0.08];
export const TEAL = [0.1, 0.36, 0.38];
export const SPINES = [RED, TEAL, YELLOW, GREEN, ORANGE, BROWN, CREAM, [0.2, 0.22, 0.45]];

/** A small hash in [0, 1). */
export const hash = (i: number, j: number) => {
  const h = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453;
  return h - Math.floor(h);
};
