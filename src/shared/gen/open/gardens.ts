// The gardens of an open map: flat patches of another ground on what its plan leaves plain, so that the
// wide floors read from above. Walked on like the rest. No setting's own. No DOM, no Node API.
import type { Draw } from '../random';
import { GARDEN, GARDENS, GARDEN_TRIES } from './data';
import { poolCells } from './pools';
import { each, turned } from './raster';
import { SOLID, SURF } from './types';
import type { Laid, Rect } from './types';

/** Lays them, each with its half turn, two metres clear of any other surface, wall or building. */
export const plant = (d: Draw, plan: Laid): void => {
  const { raster: r, w, l } = plan;
  const pools = poolCells(plan.bases[0]);
  const aim = d.int(GARDENS);
  let n = 0;
  for (let t = 0; t < GARDEN_TRIES && n < aim; t++) {
    const [a, b] = [d.int(GARDEN), d.int(GARDEN)];
    const [x, z] = [d.int([2, w - a - 2]), d.int([Math.floor(l / 2), l - b - 2])];
    const q: Rect = [x, z, x + a, z + b];
    const twin = turned(w, l, q);
    const plain = (p: Rect) => {
      let ok = true;
      each(r, [p[0] - 2, p[1] - 2, p[2] + 2, p[3] + 2], i => {
        ok &&= r.surf[i] === SURF.ROOF && r.solid[i] !== SOLID.SITE && r.h[i] === 0;
      });
      return ok;
    };
    const clear = pools.every(p => p[0] >= q[2] || p[2] <= q[0] || p[1] >= q[3] || p[3] <= q[1]);
    if (!clear || !plain(q) || !plain(twin) || !(twin[3] <= q[1] - 2 || twin[2] < q[0] - 2)) {
      continue;
    }
    for (const p of [q, twin]) {
      each(r, p, i => (r.surf[i] = SURF.GARDEN));
    }
    n++;
  }
};
