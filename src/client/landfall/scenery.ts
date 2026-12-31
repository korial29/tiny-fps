// Landfall's scenery as the renderer reads it (maps/sceneries.ts): its chunk, its vertices and
// layers. What it brings to the shaders comes with its chunk (shader.ts, Decor.shader).
import { landOf } from '../render/scenery/land';
import type { MapScenery } from '../render/scenery/types';
import { drive } from '../render/tasks';
import { loadWeapons } from '../weapons/kit';
import {
  CLEARING_FAR,
  DUNE_FAR,
  GRASS_FAR,
  GRASS_REACH,
  GRASS_TILE,
  GROVE_FAR,
  GROVE_NEAR,
} from './constants';

export const BEACH_SCENERY: MapScenery = {
  of: def => def.scenery === 'beach',
  // The camps' banners and statues (crest.ts): none on the open tactics maps nor on the landing's.
  crests: true,
  // With the weapons' chunk (weapons/kit.ts): the bunker's dead man and the airliner's dead pilot
  // are runners built through `arms` (bunker/corpse.ts, hulk/pilot.ts), so they share its code
  // rather than pull the runners' code into this chunk too.
  load: (def, crests) =>
    def.open
      ? // An open tactics map (gen/open/beach/): a chunk of its own, no wreck nor bunker in it.
        import('./open/clearing').then(m => drive(m.default(def)))
      : Promise.all([
          import('./landfall'),
          // The Jarl's den (WorldDef.den): in his fight alone.
          def.den ? import('../den') : undefined,
          loadWeapons(),
          // The landing's storm (WorldDef.assault): on its map alone.
          def.assault ? import('../weather/downpour') : undefined,
        ]).then(([m, den, , storm]) => drive(m.default(def, crests, den, storm))),
  // The sand and the wreck, then the layers drawn apart: the undergrowth, the canopy's glass, the
  // smoke and fires, and the sea last, after what stands in it.
  scenery: (world, d) => ({
    ...landOf(
      world,
      [d.sand ?? [], d.land],
      [
        {
          role: 'grass',
          v: d.grass ?? [],
          tiles: {
            size: GRASS_TILE,
            reach: GRASS_REACH,
            low: d.grassFar ?? 0,
            far: GRASS_FAR,
            distant: d.grassDistant ?? 0,
            end: DUNE_FAR,
          },
        },
        { role: 'glass', v: d.glass ?? [] },
        { role: 'smoke', v: d.smoke ?? [] },
        { role: 'sea', v: d.sea ?? [] },
      ],
      d.dressing?.v,
    ),
    // The palms, by instance (render/instanced/): the landing's to its dune's far crest from the sea,
    // an open tactics map's across it from the commander's height.
    instanced: {
      near: GROVE_NEAR,
      far: world.def.open ? CLEARING_FAR : world.def.assault ? DUNE_FAR : GROVE_FAR,
    },
  }),
};
