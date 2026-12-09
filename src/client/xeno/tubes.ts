// The xenomorph's dorsal tubes (TUBES): two pairs of thick horns out of its upper back, faceted
// (the user, 2026-12-08: angular shapes rather than round ones). Numbers in data/tubes.ts.

import type { Vec3 } from '../mesh';
import type { Quat } from '../rig';
import type { Out } from '../verts';
import { facets, frames, section } from '../shape/sweep';
import { on } from './common';
import { CHITIN_X } from './data/common';
import {
  TUBES,
  TUBE_FLAT,
  TUBE_RIDGE,
  TUBE_RIDGES,
  TUBE_RIDGE_W,
  TUBE_ROWS,
  TUBE_SIDES,
  TUBE_TAPER,
  TUBE_TIP,
} from './data/tubes';
import { curve } from './plate';

/** The four tubes on the chest joint at `at` turned `q`, at level of detail `lod`. */
export const tubes = (out: Out, at: Vec3, q: Quat, lod: number): void => {
  const [n, sides] = [TUBE_ROWS[lod], TUBE_SIDES[lod]];
  // Where its rings lie along it (0 to 1): evenly, and near, three more round each ridge.
  const ridges = lod ? TUBE_RIDGES : [];
  const ts = [
    ...Array.from({ length: n + 1 }, (_, i) => i / n),
    ...ridges.flatMap(t => [t - TUBE_RIDGE_W, t, t + TUBE_RIDGE_W]),
  ].sort((a, b) => a - b);
  for (const [pts, r] of TUBES) {
    for (const s of [-1, 1]) {
      const mid = pts.map(([x, y, z]): Vec3 => [s * x, y, z]);
      const path = ts.map(t => curve(mid, t));
      // Its section's axes carried along it from the side (x), with no twist.
      const fr = frames(path, [1, 0, 0]);
      const rings = path.map((p, i) => {
        const t = ts[i];
        const ridge = ridges.some(v => Math.abs(v - t) < 1e-9) ? TUBE_RIDGE : 1;
        const k = r * ridge * (TUBE_TIP + (1 - TUBE_TIP) * (1 - t) ** TUBE_TAPER);
        const [, side, up] = fr[i];
        return section(p, up, side, k, k * TUBE_FLAT, sides).map(v => on(at, q, v));
      });
      // Its root sunk in the back closes in a point inside it, its tip in a blunt point.
      const last = path.length - 1;
      const [a, b] = [path[last - 1], path[last]];
      const end = on(at, q, [0, 1, 2].map(j => b[j] + (b[j] - a[j]) * 0.6) as Vec3);
      facets(out, [[on(at, q, path[0])], ...rings, [end]], () => CHITIN_X);
    }
  }
};
