// The boxes an open map's bodies and wheels stand on: its floors, as few as they merge into, and its
// ramps' treads. No setting's own. No DOM, no Node API.
import { TEX } from '../../types';
import type { Brush } from '../../world';
import { merged } from './cells';
import { TREAD } from './data';
import { climb } from './raster';
import { SURF } from './types';
import type { Laid, Ramp } from './types';

/**
 * The floors the bodies stand on, a box a rectangle of one height, from `base` up to `ground` and
 * over, a bridge's `deck` thick: few and large, so that the bots' mesh is simple and their ways
 * straight. Not drawn: the client draws OpenDef.floors.
 */
export const slabs = (plan: Laid, ground: number, base: number, deck: number): Brush[] =>
  merged(plan.raster, true).map(({ q: [x0, z0, x1, z1], h, surf }): Brush => {
    const steel = surf === SURF.BRIDGE;
    return {
      min: [x0, steel ? ground + h - deck : base, z0],
      max: [x1, ground + h, z1],
      top: steel ? TEX.STEEL : TEX.CONCRETE,
      side: steel ? TEX.STEEL : TEX.CONCRETE,
    };
  });

/** A ramp's treads up to `raise`, for the bodies and the wheels: not drawn, the client draws one slope through them. */
export const treads = (r: Ramp, raise: number, ground: number, base: number): Brush[] => {
  const x = r.way[0] === 'x';
  const [a, b] = x ? [r.q[0], r.q[2]] : [r.q[1], r.q[3]];
  return Array.from({ length: Math.round((b - a) / TREAD) }, (_, i): Brush => {
    const [s0, s1] = [a + i * TREAD, a + (i + 1) * TREAD];
    const m = (s0 + s1) / 2;
    const y = ground + climb(r, m, m) * raise;
    return {
      min: x ? [s0, base, r.q[1]] : [r.q[0], base, s0],
      max: x ? [s1, y, r.q[3]] : [r.q[2], y, s1],
      top: TEX.CONCRETE,
      side: TEX.CONCRETE,
      ghost: true,
    };
  });
};
