// The caves' scenery as the renderer reads it (maps/sceneries.ts): its chunk and its vertices; before the chunk is
// in, its brushes plain.
import { STRIDE } from '../mesh';
import { level } from '../render/level';
import type { MapScenery } from '../render/scenery/types';
import { drive } from '../render/tasks';

export const CAVES_SCENERY: MapScenery = {
  of: def => def.scenery === 'caves',
  load: def => import('./caves').then(m => drive(m.default(def))),
  scenery: (world, d) =>
    d.dressing
      ? { v: d.land.concat(d.dressing.v), dressed: d.dressing.v.length / STRIDE }
      : { v: level(world) },
};
