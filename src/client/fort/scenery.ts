// The night fort's scenery as the renderer reads it (maps/sceneries.ts): its chunk and its vertices.
// Before the chunk is in, its brushes plain. Nothing the runner's vision paints on the other maps: no
// red on what is climbed, no square round a base. The ways in are to be found (the user, 2026-12-28).
import { ROLE } from '../../shared/kit';
import { level } from '../render/level';
import type { MapScenery } from '../render/scenery/types';
import { drive } from '../render/tasks';
import type { Dress } from './dress/types';

/** The holder's dress of the fort, a chunk of its own each (the user, 2026-12-28): the Terrans' is the fort's own. */
const DRESS: Partial<Record<number, () => Promise<{ default: Dress }>>> = {
  [ROLE.NINJA]: () => import('./dress/hyoko/index'),
  [ROLE.HUNTER]: () => import('./dress/krigare/index'),
};

export const FORT_SCENERY: MapScenery = {
  of: def => def.scenery === 'fort',
  crests: true,
  load: (def, crests) =>
    Promise.all([import('./fort'), DRESS[crests[1][0] ?? -1]?.()]).then(([m, d]) =>
      drive(m.default(def, crests, d?.default)),
    ),
  scenery: (world, d) => ({ v: d.land.length ? d.land : level(world) }),
};
