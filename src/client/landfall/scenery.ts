// Landfall's scenery as the renderer reads it (maps/sceneries.ts): its chunk, its vertices and
// layers, and what it brings to the shaders.
import type { WorldDef } from '../../shared/world';
import { landOf } from '../render/scenery/land';
import type { MapScenery } from '../render/scenery/types';
import { drive } from '../render/tasks';
import { loadWeapons } from '../weapons/kit';
import { GRASS_FAR, GRASS_REACH, GRASS_TILE, GROVE_FAR, GROVE_NEAR } from './constants';
import {
  BEACH_HEAD,
  BEACH_NOISE,
  BEACH_OWN,
  BEACH_REFLECT,
  BEACH_ROCK,
  BEACH_SKY,
  BEACH_SPEC,
  BEACH_SURFACE,
} from './glsl';
import { lagoon, shore } from './shore';
import { plumes } from './smoke';

export const BEACH_SCENERY: MapScenery = {
  of: def => def.scenery === 'beach',
  // With the weapons' chunk (weapons/kit.ts): the bunker's dead man and the airliner's dead pilot
  // are runners built through `arms` (bunker/corpse.ts, hulk/pilot.ts), so they share its code
  // rather than pull the runners' code into this chunk too.
  load: (def: WorldDef) =>
    Promise.all([import('./landfall'), loadWeapons()]).then(([m]) => drive(m.default(def))),
  // The sand and the wreck, then the layers drawn apart: the undergrowth, the canopy's glass, the
  // smoke and fires, and the sea last, after what stands in it.
  scenery: (world, d) => ({
    ...landOf(
      world,
      [shore(world.def), d.land],
      [
        {
          role: 'grass',
          v: d.grass ?? [],
          tiles: { size: GRASS_TILE, reach: GRASS_REACH, low: d.grassFar ?? 0, far: GRASS_FAR },
        },
        { role: 'glass', v: d.glass ?? [] },
        { role: 'smoke', v: plumes(world.def, d.blazes) },
        { role: 'sea', v: lagoon(world.def) },
      ],
    ),
    // The palms, by instance (render/instanced/).
    instanced: { near: GROVE_NEAR, far: GROVE_FAR },
  }),
  shader: {
    defines: (def, land) => (def.scenery === 'beach' && land ? '#define BEACH\n' : ''),
    prints: def => !!def.relief && def.scenery === 'beach',
    glsl: {
      head: BEACH_HEAD,
      sky: BEACH_SKY,
      noise: BEACH_NOISE,
      own: BEACH_OWN,
      rock: BEACH_ROCK,
      surface: BEACH_SURFACE,
      spec: BEACH_SPEC,
      reflect: BEACH_REFLECT,
    },
  },
};
