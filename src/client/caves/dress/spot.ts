// A place of the skin where something of the caves' scenery stands.
import { spanAt } from '../../../shared/caves/layout';
import type { Vec3 } from '../../mesh';
import type { Tint } from '../data';

export interface Spot {
  /** Where its vertices go: drawn near the eye only, and what is large enough to be seen from afar. */
  out: number[];
  big: number[];
  p: Vec3;
  /** The way out of the rock. */
  n: Vec3;
  /** The rock's light there. */
  l: number;
  /** A number from 0 to 1 of its own for each `k`. */
  r: (k: number) => number;
  slot: (t: Tint) => number;
}

/** A wall within `r` of a point over the floor. */
export const walled = ([x, y, z]: Vec3, r: number) =>
  [0, 1, 2, 3, 4, 5, 6, 7].some(
    a => !spanAt(x + r * Math.cos((a * Math.PI) / 4), y + 1, z + r * Math.sin((a * Math.PI) / 4)),
  );
