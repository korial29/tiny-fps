// The caves' scenery as the renderer reads it (maps/sceneries.ts): its chunk and its vertices; before the chunk is
// in, its brushes plain.
import { STRIDE } from '../mesh';
import { level } from '../render/level';
import type { MapScenery } from '../render/scenery/types';
import { drive } from '../render/tasks';
import { loadCavesKit } from './kit';

export const CAVES_SCENERY: MapScenery = {
  of: def => def.scenery === 'caves',
  load: def => loadCavesKit().then(m => drive(m.default(def))),
  scenery: (world, { land, dressing, sea = [], smoke = [] }) =>
    dressing
      ? {
          v: land.concat(dressing.v, smoke, sea),
          dressed: dressing.v.length / STRIDE,
          // The shafts of light, added over the scene (day/rays.ts), and the stream, blended over its bed
          // (render/blend.ts smoke(), sea()).
          layers: [
            { role: 'smoke', n: smoke.length / STRIDE },
            { role: 'sea', n: sea.length / STRIDE },
          ],
        }
      : { v: level(world) },
};
