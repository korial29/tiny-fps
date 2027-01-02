// What the hill's ground is at each point (the user, 2027-01-02): dug earth round the trenches and in patches, grass, the
// dune's sand between. One function for the relief's sand (shore.ts), the spoil banks (trench/spoil.ts) and the sand over the
// bunkers' roofs, so that they meet with no line. The share of earth rides under the sand's layer, the grass's over it
// (landfall/data.ts); the shader breaks both edges up by its textures' height (trench/glsl.ts).
import { FRAME } from '../../../shared/beachhead/frame';
import { turfAt } from '../../../shared/beachhead/flora';
import { fbm, noise } from '../../../shared/maths/noise';
import { MUD_BAND, SAND, TURF_BAND } from '../../landfall/data';
import { STRIDE } from '../../mesh';
import { ease } from '../../shape/ease';
import { blend } from '../../shape/vec';
import { SPOIL } from '../trench/data';
import { offFloor } from '../trench/field';
import { EARTHEN as E, ROUGH } from './data';

/** The sand's layer where it is all earth. */
export const EARTH_LAYER = SAND - MUD_BAND * ROUGH.share;

/** The earth's colour at (x, z), `d` m from the wall: damp by the wall and in the hollows, dry on the crests. */
export const earth = (x: number, z: number, d: number): number[] => {
  const n = fbm(x / 1.4 + 70, z / 1.4 + 70, 331, 3);
  const wide = noise(x / 5 + 20, z / 5 + 20, 337);
  const dry = ease(0.35 + 1.5 * (n - 0.5) + 0.9 * (wide - 0.5) + 0.5 * ease((d - 0.5) / 1.6));
  return blend(blend(SPOIL.fresh, SPOIL.dug, ease(2 * dry)), SPOIL.dry, ease(2 * dry - 1));
};

/** How much of the ground at (x, z), `d` m from a trench's floor, is earth, 0 to 1. */
const earthen = (x: number, z: number, d: number) => {
  const near = ease(
    (E.reach + E.ragged * (fbm(x / E.size, z / E.size, 371, 2) - 0.5) - d) / E.soft,
  );
  const patch = 0.9 * ease((noise(x / E.patch, z / E.patch, 373) - E.cut) / 0.14);
  const beside = Math.max(-z, z - FRAME.wide);
  return Math.max(near, patch) * ease((x - E.from) / E.over) * ease(1 - beside / E.beside);
};

/** The paint at (x, z) over sand of the tone `sand`, at least `least` of it earth, on a face whose normal's y is `up`. */
export const ground = (
  x: number,
  z: number,
  sand: number[],
  up: number,
  least = 0,
): [number, number, number, number] => {
  const d = offFloor(x, z);
  const e = Math.max(earthen(x, z, d), least);
  const grass = least < 1 ? turfAt(x, z) : 0;
  const pool =
    ease((E.low - noise(x / E.pool + 11, z / E.pool + 11, 375)) / 0.12) *
    ease(((up - E.flat) / (1 - E.flat)) * 2);
  const [r, g, b] = blend(sand, blend(earth(x, z, d), E.wet, pool), ease(3 * e));
  const share = grass - e * (1 - grass);
  return [r, g, SAND + (share > 0 ? TURF_BAND : MUD_BAND * ROUGH.share) * share, b];
};

/** Lays it on the sand's vertices `v` (landfall/shore.ts), in place, past EARTHEN.from: the beach under the cliffs keeps its own. */
export const overHill = (v: number[]): number[] => {
  for (let i = 0; i < v.length; i += STRIDE) {
    if (v[i] > E.from && Math.abs(v[i + 8] - SAND) < 0.005) {
      const p = ground(v[i], v[i + 2], [v[i + 6], v[i + 7], v[i + 9]], v[i + 4]);
      p.forEach((c, k) => (v[i + 6 + k] = c));
    }
  }
  return v;
};
