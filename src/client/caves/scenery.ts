// The caves' scenery as the renderer reads it (maps/sceneries.ts): its chunk and its vertices; before the chunk is
// in, its brushes plain.
import { STRIDE } from '../mesh';
import { level } from '../render/level';
import type { MapScenery } from '../render/scenery/types';
import { drive } from '../render/tasks';

export const CAVES_SCENERY: MapScenery = {
  of: def => def.scenery === 'caves',
  load: def => import('./caves').then(m => drive(m.default(def))),
  scenery: (world, { land, dressing, sea = [] }) =>
    dressing
      ? {
          v: land.concat(dressing.v, sea),
          dressed: dressing.v.length / STRIDE,
          // The stream, blended over its bed (render/blend.ts sea()).
          layers: [{ role: 'sea', n: sea.length / STRIDE }],
        }
      : { v: level(world) },
};
