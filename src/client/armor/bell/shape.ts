// The marine's shoulder bell's outer face at rest, and what is laid on it (ninja/pads.ts meshes it).
import type { Vec3 } from '../../mesh';
import { ease, span } from '../../shape/ease';
import { slopes } from '../../shape/normal';
import { BELL, DOME, SEAT } from './data';

/** SEAT's draw at an end (1 the front, 2 the back), `v` down it: between its rows, eased. */
const drawn = (v: number, end: 1 | 2) => {
  const { ends } = SEAT;
  let i = 1;
  while (i < ends.length - 1 && v > ends[i][0]) {
    i++;
  }
  const [a, b] = [ends[i - 1], ends[i]];
  return a[end] + (b[end] - a[end]) * ease(span(v, a[0], b[0]));
};

/** The bell at `u` round it (-1 its front end, 1 its back) and `v` down it, `d` inside its outer face. */
export const bell = (u: number, v: number, d = 0): Vec3 => {
  const { x, r, top, a, len, cut, flare } = BELL;
  const [l, t] = [len - cut * u * u, (Math.min(v / DOME, 1) * Math.PI) / 2];
  // Round as a ball down to its widest, then straight, flaring a little.
  const w = Math.sin(t) + flare * Math.max(v - DOME, 0);
  const drop = l * DOME * (1 - Math.cos(t)) + l * Math.max(v - DOME, 0);
  const { from, swell, at, down } = SEAT;
  // How much of its swell there, and how far inside its plain round `d` is with it.
  const k =
    ease(span(v, down[0], down[1])) * ease(span(u, at[0], at[1])) * ease(span(u, at[2], at[1]));
  const inner =
    d - swell[0] * k + drawn(v, u < 0 ? 1 : 2) * ease(span(Math.abs(u), from[u < 0 ? 0 : 1], 1));
  return [
    x - SEAT.lean * (1 - Math.sin(t)) + (r[0] - inner) * w * Math.cos(u * a),
    top - (d - swell[1] * k) * Math.cos(t) - drop,
    (r[1] - inner) * w * Math.sin(u * a),
  ];
};

/** Its outer face's normal there, off its slopes: smooth shading, no facets. */
export const bellN = (u: number, v: number): Vec3 => {
  const n = slopes(bell, u, v, 1e-3, [-Infinity, 1e-4], [Infinity, 1]);
  const k = Math.hypot(...n);
  // At its top the slopes round it are nil: up.
  return k < 1e-12 ? [0, 1, 0] : [n[0] / k, n[1] / k, n[2] / k];
};

/**
 * The band round the bell (the user, 2026-11-13: more detail on the astronaut): its rows of the
 * bell's outer face, drawn in `pads()`'s `band` colour, and the shade that tells them.
 */
export const BAND = { rows: [8], shade: 2 };
