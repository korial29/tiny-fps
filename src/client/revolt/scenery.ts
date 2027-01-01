// The insurgent city's scenery as the renderer reads it (maps/sceneries.ts): its chunk and its vertices.
// Before the chunk is in, its brushes plain. No runner's red: no marker explains the level (docs/UPRISING.md).
import { STRIDE } from '../mesh';
import { level } from '../render/level';
import type { MapScenery } from '../render/scenery/types';
import { drive } from '../render/tasks';

export const REVOLT_SCENERY: MapScenery = {
  of: def => def.scenery === 'revolt',
  load: def => import('./revolt').then(m => drive(m.default(def))),
  // Its chunk draws every brush, in its own pieces or bevelled; its dressing after them, its smoke last.
  scenery: (world, d) => {
    if (!d.land.length) {
      return { v: level(world) };
    }
    const dressing = d.dressing?.v ?? [];
    const smoke = d.smoke ?? [];
    return {
      v: ([] as number[]).concat(d.land, dressing, smoke),
      dressed: dressing.length / STRIDE,
      layers: [{ role: 'smoke', n: smoke.length / STRIDE }],
    };
  },
};
