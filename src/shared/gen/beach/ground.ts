// The sand of a generated Landfall (the user, 2026-12-16): the hand-made map's slope from the sea
// to the trees, without the hull's furrow and the nose's mound, its dunes drawn for each seed, a
// ridge along the beach and the sea let into the sand by inlets. Under the first palms and past
// them, and from the camp's sand on, it is the hand-made map's ground: the forest's solid, the
// headlands' rocks and the camp are laid on that. Only + - * /, Math.sqrt and the integer hash,
// as every relief. No DOM, no Node API.
import { CELL, FLATS, dune, furrow, level, mound, slope, sm } from '../../beach/ground';
import { MID } from '../../beach/constants';
import { noise } from '../../maths/noise';
import { REACH } from './data';
import type { Sand } from './types';

/** The hand-made map's flats that stay: the bunker's roof and the camp (the first two are the wreck's). */
const KEPT = FLATS.slice(2);

/** How much of the drawn relief is at x and `d` from the centre line: 1 on the field, 0 where the hand-made ground is kept. */
export const share = (x: number, d: number): number =>
  (1 - sm((x - REACH.land[0]) / (REACH.land[1] - REACH.land[0]))) *
  (1 - sm((d - REACH.camp[0]) / (REACH.camp[1] - REACH.camp[0])));

const far = (a: number, b: number) => Math.sqrt(a * a + b * b);

/** The drawn relief alone at x and `d`: the dunes, the ridge, the inlets. */
const drawn = (s: Sand, x: number, d: number, base: number): number => {
  let h = base;
  h +=
    s.dunes[0] *
    sm((x - s.dunes[2]) / 20) *
    (noise(x / s.dunes[1] + s.dunes[3], d / s.dunes[1], 7) - 0.45);
  if (s.berm) {
    const [bx, wide, high] = s.berm;
    // Its crest wanders a little along the beach, and sags in places.
    const off = Math.abs(x - bx - 3 * (noise(d / 23, 0.5, 11) - 0.5)) / wide;
    h += high * (1 - sm(off)) * (0.55 + 0.6 * noise(d / 17, 2.5, 13));
  }
  for (const [z, half, x1] of s.inlets) {
    // Its middle wanders along it and it narrows inland, to a round pool at its end; banks 4 m
    // wide; from the waterline to its end, a 6 m slope.
    const u = Math.min(Math.max((x - 30) / (x1 - 30), 0), 1);
    const mid = z - MID + 9 * (noise(x / 11, z / 7, 17) - 0.5);
    const across = Math.abs(d - mid) - half * (1.2 - 0.55 * u);
    const pool = far(x - x1, d - (z - MID)) - 1.5 * half;
    const m =
      (1 - sm(Math.min(across, pool) / 4)) * sm((x - 29) / 3) * (1 - sm((x - x1 - 1.5 * half) / 5));
    h += (s.floor - h) * m;
  }
  return h;
};

/** The height of a generated beach's ground at a lattice node, brought level on `flats` too (a forest seed's homes, FLATS' form). */
export const groundOf =
  (s: Sand, flats: readonly number[][] = []) =>
  (x: number, z: number): number => {
    // On the field the centre line's nodes take their neighbours' height: the mirrored sand is
    // level across the line, with no crest where a runner stops short of a lane's end (field.ts).
    const d = x < 90 && Math.abs(z - MID) < 1 ? CELL : Math.abs(z - MID);
    const k = share(x, d);
    const base = slope(x);
    // The hand-made map's own terms where it is kept, in its own order.
    let hand = base;
    hand += dune(x, d);
    hand += furrow(x, d);
    hand += mound(x, d);
    const h = k > 0 ? hand + k * (drawn(s, x, d, base) - hand) : hand;
    return level(h, x, d, flats.length ? [...KEPT, ...flats] : KEPT);
  };
