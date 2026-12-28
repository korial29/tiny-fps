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

/** Makes the spot at `p`, `up` its way out, `l` its light. */
export type SpotAt = (p: Vec3, up: Vec3, l: number, seed: number) => Spot;

/** Metres from (x, z) on the rock's top to the nearest open air, up to 8: the canyon, the clearing, the hole of the shaft. */
export const offAir = (x: number, z: number) => {
  for (let r = 0; r < 8; r += 0.5) {
    for (let a = 0; a < (r ? 12 : 1); a++) {
      if (spanAt(x + r * Math.cos(a * 0.5236), 43, z + r * Math.sin(a * 0.5236))) {
        return r;
      }
    }
  }
  return 8;
};
