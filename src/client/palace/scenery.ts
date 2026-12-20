// The Dictator's palace's scenery as the renderer reads it (maps/sceneries.ts): its chunk and its
// vertices. Its brushes come bevelled in its chunk's land (palace.ts); before the chunk is in, plain.
import { level } from '../render/level';
import type { MapScenery } from '../render/scenery/types';
import { drive } from '../render/tasks';
import { vision, zones } from '../render/vision';

export const PALACE_SCENERY: MapScenery = {
  of: def => def.scenery === 'palace',
  load: def => import('./palace').then(m => drive(m.default(def))),
  scenery: (world, d) => ({
    v: [...(d.land.length ? d.land : level(world)), ...vision(world.def), ...zones(world.def)],
  }),
};
