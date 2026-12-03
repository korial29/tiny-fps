import type { Vec3 } from '../../mesh';

/**
 * What one hunter() call draws into: its level of detail, the parts in the order they were
 * started, and `out`, the part being drawn, which every helper appends its vertices to.
 */
export interface Model {
  lod: 0 | 1 | 2;
  parts: Record<string, number[]>;
  out: number[];
}

export type Surface = (u: number, v: number) => Vec3;

export type Frame = (t: number, side: number, rise: number) => Vec3;
