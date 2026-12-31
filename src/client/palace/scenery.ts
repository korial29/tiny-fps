// The Dictator's palace's scenery as the renderer reads it (maps/sceneries.ts): its chunk and its
// vertices, with what draws his guards' plates, wool and blades (guards/). Its brushes come bevelled in its chunk's land (palace.ts); before the chunk is in, plain.
import { loadGuardsKit } from '../guards/kit';
import { level } from '../render/level';
import type { MapScenery } from '../render/scenery/types';
import { drive } from '../render/tasks';
import { vision, zones } from '../render/vision';

export const PALACE_SCENERY: MapScenery = {
  of: def => def.scenery === 'palace',
  load: def =>
    Promise.all([import('./palace'), loadGuardsKit()]).then(([m, { lasers, shader }]) =>
      drive(m.default(def)).then(d => ({ ...d, lasers, shader })),
    ),
  scenery: (world, d) => ({
    v: [...(d.land.length ? d.land : level(world)), ...vision(world.def), ...zones(world.def)],
  }),
};
