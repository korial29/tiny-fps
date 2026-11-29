// The soot round the hull's tears (the user, 2026-11-29): the openings in the flanks are cut
// square in the skin's grid, so round each a band of burnt paint, its rim a run of round bites
// (scorch.ts's), makes the hole read as torn and burnt through: black at the edge, then a ring
// of singed paint, browner, out to the rim.
import { HULL as SHAPE, SHIP } from '../../shared/beach';
import type { V } from './types';
import { MID, face, ink } from './common';
import { bites } from './scorch';
import { ends, shell } from './hull';

/** The burnt paint, singed brown at the rim, lit down to black at the opening's edge. */
const SINGE = ink([0.2, 0.15, 0.11]);
/** How far off the skin it lies, along its normal. */
const LIFT = 0.025;
/** How far it reaches past the edge for one metre of scorch.ts's bites. */
const REACH = 1.2;

/** A point of section n's flank on the side sg at (x, h), `e` off the skin, outward. */
const on = (n: number, sg: number, x: number, h: number, e: number): V => {
  const p = shell(n, x, h, sg);
  const [dy, dz] = [p[1] - SHAPE.axis[n], p[2] - MID];
  const l = Math.hypot(dy, dz) || 1;
  return [p[0], p[1] + (e * dy) / l, p[2] + (e * dz) / l];
};

/** The soot round each tear of section n, on both flanks; none past a broken end, where no skin is. */
export const soot = (n: number) => {
  const [x0, x1] = SHAPE.sections[n];
  const torn = ends(n).map(e => e[0]);
  const c: V = [0, SHAPE.axis[n], MID];
  for (const [p, q, a, b] of SHIP[n].tears) {
    // The outline, every 25 cm, from the bottom left round: each point (x, h) with its way out.
    const corners = [
      [p, a, 0, -1],
      [q, a, 1, 0],
      [q, b, 0, 1],
      [p, b, -1, 0],
    ];
    const pts: number[][] = [];
    corners.forEach(([xa, ha, dx, dh], i) => {
      const [xb, hb] = corners[(i + 1) % 4];
      const k = Math.max(2, Math.round(Math.hypot(xb - xa, hb - ha) / 0.25));
      const [px, ph] = corners[(i + 3) % 4].slice(2);
      for (let j = 0; j < k; j++) {
        // A corner's way out is the diagonal.
        pts.push([
          xa + ((xb - xa) * j) / k,
          ha + ((hb - ha) * j) / k,
          dx + (j ? 0 : px),
          dh + (j ? 0 : ph),
        ]);
      }
    });
    pts.push(pts[0]);
    const s = pts.map((_, i) =>
      pts
        .slice(1, i + 1)
        .reduce((t, u, j) => t + Math.hypot(u[0] - pts[j][0], u[1] - pts[j][1]), 0),
    );
    for (const sg of [-1, 1]) {
      // Red's and blue's twins burn alike: the seed is the tear's, not its side's.
      const reach = bites(s[s.length - 1], Math.round(p * 10 + q * 3 + a));
      const ring = pts.map(([x, h, dx, dh], i) => {
        const d = Math.hypot(dx, dh);
        const e = REACH * reach(s[i]);
        const [ox, oh] = [
          Math.min(Math.max(x + (dx / d) * e, x0 + 0.05), x1 - 0.05),
          Math.min(Math.max(h + (dh / d) * e, -6), 6.9),
        ];
        return [on(n, sg, x, h, LIFT), on(n, sg, ox, oh, LIFT)];
      });
      for (let i = 0; i < ring.length - 1; i++) {
        // No soot past a broken end: the opening's side there is the end.
        const [xa, xb] = [pts[i][0], pts[i + 1][0]];
        if (torn.some(t => Math.abs(xa - t) < 0.01 && Math.abs(xb - t) < 0.01)) {
          continue;
        }
        face(
          [ring[i][0], ring[i + 1][0], ring[i + 1][1], ring[i][1]],
          SINGE,
          [pts[i][0], c[1], c[2]],
          [0.2, 0.2, 1, 1],
        );
      }
    }
  }
};
