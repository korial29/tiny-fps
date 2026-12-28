// The jails' scenery as the renderer reads it (maps/sceneries.ts): its chunk and its vertices; before the chunk
// is in, its brushes plain. Nothing of the runner's vision, as in the night fort: he finds his way by the light.
import { level } from '../render/level';
import type { MapScenery } from '../render/scenery/types';
import { drive } from '../render/tasks';

export const CELLS_SCENERY: MapScenery = {
  of: def => def.scenery === 'cells',
  load: def => import('./cells').then(m => drive(m.default(def))),
  scenery: (world, d) => ({ v: d.land.length ? d.land : level(world) }),
};
