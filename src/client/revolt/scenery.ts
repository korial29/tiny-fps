// The insurgent city's scenery as the renderer reads it (maps/sceneries.ts): its chunk and its vertices.
// Before the chunk is in, its brushes plain. No runner's red: no marker explains the level (docs/UPRISING.md).
import { level } from '../render/level';
import type { MapScenery } from '../render/scenery/types';

export const REVOLT_SCENERY: MapScenery = {
  of: def => def.scenery === 'revolt',
  load: def => import('./revolt').then(m => m.default(def)),
  scenery: (world, d) => ({ v: d.land.length ? d.land : level(world) }),
};
