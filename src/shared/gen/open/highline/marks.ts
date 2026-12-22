// The paint on an open Highline's floors, drawn only: lines along its avenues and a frame inlaid in
// its plazas. No DOM, no Node API.
import { SURF } from '../types';
import type { Laid, Mark, Rect } from '../types';
import { merged } from './cells';

/** Metres: a line's width, its place in from the avenue's side, a dash and its gap, the plaza's frame in from its edge. */
const [LINE, IN, DASH, GAP, FRAME] = [0.18, 0.7, 2.4, 3.6, 1.6];

export const marksOf = (plan: Laid): Mark[] =>
  merged(plan.raster).flatMap(({ q, h, surf }): Mark[] => {
    const [x0, z0, x1, z1] = q;
    const [w, d] = [x1 - x0, z1 - z0];
    if (surf === SURF.AVENUE && Math.min(w, d) >= 6) {
      const tall = d >= w;
      const [a, b, s0, s1] = tall ? [x0, x1, z0, z1] : [z0, z1, x0, x1];
      const at = (u0: number, u1: number, v0: number, v1: number): Rect =>
        tall ? [u0, v0, u1, v1] : [v0, u0, v1, u1];
      const m = (a + b) / 2;
      return [
        { k: 'edge', h, q: at(a + IN, a + IN + LINE, s0, s1) },
        { k: 'edge', h, q: at(b - IN - LINE, b - IN, s0, s1) },
        ...Array.from({ length: Math.floor((s1 - s0 - 1) / (DASH + GAP)) }, (_, i): Mark => {
          const s = s0 + 1 + i * (DASH + GAP);
          return { k: 'dash', h, q: at(m - LINE / 2, m + LINE / 2, s, s + DASH) };
        }),
      ];
    }
    if (surf === SURF.PLAZA && Math.min(w, d) >= 10) {
      const [a, b, c, e] = [x0 + FRAME, z0 + FRAME, x1 - FRAME, z1 - FRAME];
      const t = 2 * LINE;
      const frame: Rect[] = [
        [a, b, c, b + t],
        [a, e - t, c, e],
        [a, b + t, a + t, e - t],
        [c - t, b + t, c, e - t],
      ];
      return frame.map(f => ({ k: 'inlay', h, q: f }));
    }
    return [];
  });
