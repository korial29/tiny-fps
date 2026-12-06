// The moon's box primitives (moonbase.ts re-exports them): a brush or a bare box by its corners.
// No DOM, no Node API.
import type { Brush } from '../world';

export type Vec3 = [number, number, number];

/** A box, corners (x0, y0, z0) and (x1, y1, z1), tops and sides, a tint. */
export const box = (
  x0: number,
  y0: number,
  z0: number,
  x1: number,
  y1: number,
  z1: number,
  top: number,
  side = top,
  tint?: Vec3,
): Brush => ({ min: [x0, y0, z0], max: [x1, y1, z1], top, side, tint });
export const fromBx = ({ min, max }: Bx, top: number, side = top): Brush => ({
  min,
  max,
  top,
  side,
});

/** A box by its corners. */
export interface Bx {
  min: Vec3;
  max: Vec3;
}
export const bx = (x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Bx => ({
  min: [x0, y0, z0],
  max: [x1, y1, z1],
});
