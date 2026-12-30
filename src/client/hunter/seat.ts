// The Hunter's own hips and wrists: he is sculpted on the marine's rest skin, all but the seat and
// the round wrists (ARM_ROUND), which hang at the seat's height and come with it.
import { ARM_ROUND, LEG, TRUNK, remake } from '../skin/lofts';
import type { Loft, Skin } from '../skin/lofts';
import { context } from '../skin/shape/context';
import { lofts } from '../skin/shape/lofts';
import { LEG_SEAT, SEAT_SPAN, TRUNK_SEAT } from './data/seat';

const seat = (L: Loft, by: Record<number, [number, number]>) =>
  remake(L, ([y, x, z, rx, rz, ...rest]) => {
    const [ahead, deep] = by[y] ?? [z, rz];
    return [y, x, ahead, rx, deep, ...rest];
  });
const WORN = [seat(TRUNK, TRUNK_SEAT), seat(LEG, LEG_SEAT), ARM_ROUND];

/**
 * The man's skin `s` of the level `lod` on the Hunter's hips (data/seat.ts): the same vertices, those of the
 * hips placed and weighted by his rings. Their normals stay the man's: marineBuild makes its own.
 */
export const seated = (s: Skin, lod: number): Skin => {
  const own = context(lod, false);
  // The body's vertices come first in the skin, in this order (shape/build.ts), the head's after.
  lofts(own, WORN);
  const [v, j, w] = [s.v.slice(), s.j.slice(), s.w.slice()];
  for (let i = 0; i < own.w.length; i++) {
    const y = own.v[6 * i + 1];
    if (y > SEAT_SPAN[0] && y < SEAT_SPAN[1]) {
      v.set(own.v.slice(6 * i, 6 * i + 3), 6 * i);
      j.set(own.j.slice(2 * i, 2 * i + 2), 2 * i);
      w[i] = own.w[i];
    }
  }
  return { ...s, v, j, w };
};
