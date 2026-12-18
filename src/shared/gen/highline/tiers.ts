// The terraces of a generated Highline's roofs (the user, 2026-12-18: more platforms at different
// heights, the parkour kept): a slab a body jumps onto from its roof and, in one of its corners, a
// deck it pulls itself up onto from the slab, each on a free spot of its roof off the routes' runs
// across it. No DOM, no Node API.
import { box } from '../../highline/brushes';
import { TEX } from '../../types';
import type { Brush } from '../../world';
import type { Draw, Range } from '../random';
import { overlaps } from './connect';
import {
  DECK_CHANCE,
  DECK_RISE,
  DECK_SIDE,
  HIGH,
  TERRACE_CLEAR,
  TERRACE_FLOOR,
  TERRACE_H,
  TERRACE_INSET,
  TERRACE_SIDE,
  TRIES,
} from './data';
import type { Palette } from './data';
import type { Chain } from './routes';
import type { Block, Rect } from './types';

/** A run across a roof: from one point to another, as (x, z). */
type Run = [x0: number, z0: number, x1: number, z1: number];

/** Whether the run from (x0, z0) to (x1, z1) crosses footprint `q` (Liang-Barsky). */
const crosses = ([x0, z0, x1, z1]: Run, q: Rect): boolean => {
  let [t0, t1] = [0, 1];
  const [dx, dz] = [x1 - x0, z1 - z0];
  for (const [p, r] of [
    [-dx, x0 - q[0]],
    [dx, q[2] - x0],
    [-dz, z0 - q[1]],
    [dz, q[3] - z0],
  ]) {
    if (Math.abs(p) < 1e-12) {
      if (r < 0) {
        return false;
      }
    } else {
      const t = r / p;
      if (p < 0) {
        t0 = Math.max(t0, t);
      } else {
        t1 = Math.min(t1, t);
      }
      if (t0 > t1) {
        return false;
      }
    }
  }
  return true;
};

/**
 * The runs the routes take across the roofs (routes.ts), red's: from each chain's start through
 * every leg's end, a leap's take-off included. The bots' other ways go round a terrace on the mesh.
 */
export const runsOf = (chains: Chain[][]): Run[] =>
  chains.flatMap(r =>
    r.slice(0, 2).flatMap(({ from, legs }) => {
      const at: [number, number][] = [
        [from[0], from[2]],
        ...legs.flatMap(l => (l.k === 'leap' ? [l.at, l.to] : l.k === 'go' ? [l.to] : [])),
      ];
      return at.slice(1).map((b, k): Run => [...at[k], ...b]);
    }),
  );

/** The terraces on the roof of `b`, `n` drawn, each kept TERRACE_CLEAR round and off its `runs`; fewer when there is no room. */
export const terraces = (d: Draw, b: Block, runs: Run[], n: Range, palette: Palette): Brush[] => {
  const [x0, z0, x1, z1] = b.q;
  const out: Brush[] = [];
  const [i, c] = [TERRACE_INSET, TERRACE_CLEAR];
  for (let k = d.int(n); k > 0; k--) {
    for (let t = 0; t < TRIES; t++) {
      // Each try its own size, so that a smaller one fits where a larger one did not.
      const [w, l] = [d.step(TERRACE_SIDE), d.step(TERRACE_SIDE)];
      if (x1 - x0 < w + 2 * i || z1 - z0 < l + 2 * i) {
        continue;
      }
      const [x, z] = [d.step([x0 + i, x1 - i - w]), d.step([z0 + i, z1 - i - l])];
      const q: Rect = [x - c, z - c, x + w + c, z + l + c];
      if (b.kept.some(r => overlaps(r, q)) || runs.some(r => crosses(r, q))) {
        continue;
      }
      b.kept.push(q);
      const top = b.h + d.step(TERRACE_H, 0.1);
      // A concrete slab in one of the facades' tints; the deck painted as the high route, a perch
      // told from the crates' steel (on the high route's own paint, in the first of the paints).
      out.push(
        box([x, b.h, z], [x + w, top, z + l], TEX.CONCRETE, TEX.CONCRETE, d.pick(palette.facades)),
      );
      if (d.chance(DECK_CHANCE)) {
        // In a corner, TERRACE_FLOOR of slab left beside it each way.
        const [dw, dl] = [
          Math.min(d.step(DECK_SIDE), w - TERRACE_FLOOR),
          Math.min(d.step(DECK_SIDE), l - TERRACE_FLOOR),
        ];
        const [u, v] = [d.chance(0.5) ? x : x + w - dw, d.chance(0.5) ? z : z + l - dl];
        const rise = d.step(DECK_RISE, 0.1);
        out.push(
          box(
            [u, top, v],
            [u + dw, top + rise, v + dl],
            TEX.STEEL,
            TEX.PAINT,
            b.h >= HIGH ? palette.paints[0] : palette.high,
          ),
        );
      }
      break;
    }
  }
  return out;
};
