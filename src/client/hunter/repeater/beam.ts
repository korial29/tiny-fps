// The Hunter's wrist laser's beams: thin red lines, there at once and gone in an instant.
import { ribbon, disc } from '../../beams/geometry';
import type { Vec3 } from '../../mesh';
import type { Out } from '../../verts';

export interface Beam {
  a: Vec3;
  b: Vec3;
  age: number;
}

/** Seconds a beam lasts. */
export const BEAM = 0.06;
/** Its [halo, core]: half width in metres (the cannon's ball is 0.22 and 0.08 across), colour, lift toward the eye. */
const GLOW: [number, number[], number][] = [
  [0.016, [1.5, 0.1, 0.07], 0],
  [0.005, [3, 1.1, 0.8], 0.01],
];

/** Draws the beams, each fading, with a point of light at both ends. */
export const beams = (out: Out, list: readonly Beam[], eye: Vec3) => {
  for (const { a, b, age } of list) {
    const k = 1 - age / BEAM;
    for (const [r, rgb, lift] of GLOW) {
      const lit = rgb.map(c => c * k);
      ribbon(out, a, b, r, lit, eye, lift, r, 0.1);
      disc(out, a, 2 * r, lit, eye, lift);
      disc(out, b, 5 * r, lit, eye, lift + 0.02);
    }
  }
};
