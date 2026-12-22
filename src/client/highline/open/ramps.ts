// The ramps of an open map, drawn only: one smooth slope through the middles of the treads the
// bodies climb (gen/open/highline/), its parapets along the slope, chevrons up it.
import type { OpenDef } from '../../../shared/gen/open/types';
import { WALL_H, WALL_T } from '../../../shared/gen/open/data';
import { TEX } from '../../../shared/types';
import { climbOf, sides } from '../../open/plan';
import type { Out } from '../parts';
import { slope } from './boxes';

import { COPING, LIFT, PAINT } from './data';

/** The ramps into `out`: `deck` and `trim` the tint codes of their floor and their parapets. */
export const ramps = (open: OpenDef, out: Out, deck: number, trim: number) => {
  for (const r of open.ramps) {
    const c = climbOf(open, r);
    const [t0, t1] = c.a === 0 ? [r.q[1], r.q[3]] : [r.q[0], r.q[2]];
    const tex: [number, number] = [TEX.CONCRETE, TEX.CONCRETE];
    slope(
      out,
      c,
      [c.s0, c.s1],
      [t0, t1],
      [0, 0],
      [TEX.PAINT, TEX.CONCRETE],
      deck + 1,
      open.ground - 0.03,
    );
    for (const [at, up, from, to] of sides(open, c, r)) {
      const [lo, hi] = up ? [at - WALL_T, at] : [at, at + WALL_T];
      slope(out, c, [from, to], [lo, hi], [WALL_H, -0.1], tex, trim + 1);
      const o = COPING.OUT;
      slope(out, c, [from, to], [lo - o, hi + o], [WALL_H + COPING.UP, WALL_H], tex, trim + 0.9);
    }
    // Two lines up its sides, as an avenue's.
    for (const t of [t0 + 0.9, t1 - 1.08]) {
      const n = out.length;
      slope(out, c, [c.s0 + 0.4, c.s1 - 0.4], [t, t + 0.18], [LIFT, LIFT / 2], [-1, -1], 0);
      for (let i = n; i < out.length; i += 10) {
        [out[i + 6], out[i + 7], out[i + 9]] = PAINT.edge;
      }
    }
  }
};
