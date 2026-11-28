import type { Brush } from '../world';
import { box, mine, note } from './boxes';
import { METAL, MID, STEEL } from './constants';
import { HULL, SHIP, WING } from './frame';

// ---------------------------------------------------------------------------------------------
// Red's half.

/** How much a row of the wing stands over the next at most, metres. */
export const RISE = 0.15;
/** How thick the wing is at a span, drawn and collided with: a thin aerofoil, 0.6 m at the root and 0.15 m at the tip. */
export const thick = (v: number): number => 0.6 - (0.45 * v) / 47.5;
/** An edge of the wing's outline at a span. */
export const edge = (l: number[][], v: number): number => {
  const k = l.findIndex(p => p[1] > v);
  const [a, b] = [l[k - 1], l[k]];
  return a[0] + ((b[0] - a[0]) * (v - a[1])) / (b[1] - a[1]);
};
/**
 * The wing: each piece in rows across the span, a step down from one to the next, as wide as the
 * outline there and as thin as the wing (thick()), free of the sand under it (the user, 2026-11-26). Then the two rails
 * across the break before it, level with the lower of its two lips.
 */
export const wing = (): Brush[] =>
  WING.pieces.flatMap(([v0, v1, push, y0, y1, shear], n) => {
    // From the lip of the fairing it lies against.
    const z = (v: number, out = push) => MID + HULL.r + SHIP[1].fair[1][2] + WING.span * v + out;
    const coarse = Math.ceil((z(v1) - z(v0)) / 1.4);
    // A row rises RISE at most over the next: a runner climbs it as a slope, and the drawn wing's
    // top (client/hulk.ts) lies within half of that of every row's.
    const rows = Math.max(coarse, Math.ceil((y0 - y1) / RISE - 1e-9) + 1);
    const last = WING.pieces[n - 1];
    return [
      ...Array.from({ length: rows }, (_, k) => {
        const v = v0 + ((v1 - v0) * (k + 0.5)) / rows;
        const dx = shear * coarse * ((k + 0.5) / rows - 0.5);
        const [xa, xb] = [WING.trail, WING.lead].map(l => Math.round(8 * (edge(l, v) + dx)) / 8);
        const [za, zb] = [k, k + 1].map(i => z(v0 + ((v1 - v0) * i) / rows));
        const y = y0 + ((y1 - y0) * k) / (rows - 1);
        return note(mine, 'wingpiece', box(xa, y - thick(v), za, xb, y, zb, METAL));
      }),
      ...(last
        ? WING.rails.map(x => {
            const y = Math.min(last[4], y0);
            return note(
              mine,
              'rail',
              box(x - 0.225, y - 0.45, z(last[1], last[2]), x + 0.225, y, z(v0), STEEL),
            );
          })
        : []),
    ];
  });
