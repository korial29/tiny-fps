// The night fort's scenery as the renderer reads it (maps/sceneries.ts): its chunk and its vertices.
// Before the chunk is in, its brushes plain. Nothing the runner's vision paints on the other maps: no
// red on what is climbed, no square round a base. The ways in are to be found (the user, 2026-12-28).
import { level } from '../render/level';
import type { MapScenery } from '../render/scenery/types';
import { drive } from '../render/tasks';

export const FORT_SCENERY: MapScenery = {
  of: def => def.scenery === 'fort',
  crests: true,
  load: (def, crests) => import('./fort').then(m => drive(m.default(def, crests))),
  scenery: (world, d) => ({ v: d.land.length ? d.land : level(world) }),
};
