// The raster's cells merged: its floors into boxes, its edges into runs of wall. No setting's own. No DOM, no Node API.
import { ends, SIDES } from './raster';
import { SURF } from './types';
import type { Raster, Rect, Wall } from './types';

/**
 * The floors as rectangles of one height and one surface, the ramps' cells left out; with `slabs`,
 * of one height whatever the surface but a bridge's: as few as the bodies and the bots' mesh need.
 */
export const merged = (r: Raster, slabs = false): { q: Rect; h: number; surf: number }[] => {
  const out: { q: Rect; h: number; surf: number }[] = [];
  const done = Uint8Array.from(r.h, (h, i) => +(Number.isNaN(h) || r.sloped[i]));
  const kind = (i: number) => (slabs ? +(r.surf[i] === SURF.BRIDGE) : r.surf[i]);
  const same = (i: number, j: number) => !done[j] && r.h[i] === r.h[j] && kind(i) === kind(j);
  for (let z = 0; z < r.l; z++) {
    for (let x = 0; x < r.w; x++) {
      const i = x + z * r.w;
      if (done[i]) {
        continue;
      }
      let [x1, z1] = [x + 1, z + 1];
      while (x1 < r.w && same(i, x1 + z * r.w)) {
        x1++;
      }
      const row = (v: number) => {
        for (let u = x; u < x1; u++) {
          if (!same(i, u + v * r.w)) {
            return false;
          }
        }
        return true;
      };
      while (z1 < r.l && row(z1)) {
        z1++;
      }
      for (let v = z; v < z1; v++) {
        done.fill(1, x + v * r.w, x1 + v * r.w);
      }
      out.push({ q: [x, z, x1, z1], h: r.h[i], surf: r.surf[i] });
    }
  }
  return out;
};

/** The floors' edges, over the void or over the ground beside a deck, as runs of one height; a ramp's side a run a cell. */
export const edges = (r: Raster): Wall[] =>
  SIDES.flatMap(([dx, dz]) => {
    const axis = dx ? 0 : 2;
    const up = dx + dz > 0 ? 1 : 0;
    const [n, m] = axis === 0 ? [r.w, r.l] : [r.l, r.w];
    const out: Wall[] = [];
    for (let a = 0; a < n; a++) {
      let run: Wall | undefined;
      for (let b = 0; b < m; b++) {
        const [x, z] = axis === 0 ? [a, b] : [b, a];
        const i = x + z * r.w;
        if (!ends(r, x, z, dx, dz)) {
          run = undefined;
          continue;
        }
        const [h, bridge, slope] = [r.h[i], r.surf[i] === SURF.BRIDGE, !!r.sloped[i]];
        const [u, v] = [x + dx, z + dz];
        const outside = u < 0 || v < 0 || u >= r.w || v >= r.l;
        const deep = outside || Number.isNaN(r.h[u + v * r.w]);
        if (
          run &&
          run.h === h &&
          run.bridge === bridge &&
          run.slope === slope &&
          run.deep === deep
        ) {
          run.to = b + 1;
        } else {
          run = { axis, up, at: a + up, from: b, to: b + 1, h, bridge, slope, deep };
          out.push(run);
        }
      }
    }
    return out;
  });
