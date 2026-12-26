// Seraphfall's scenery as the renderer reads it (maps/sceneries.ts): its chunk, its vertices and
// layers (docs/SERAPH.md). What it brings to the shaders comes with its chunk (shader.ts,
// Decor.shader).
import type { WorldDef } from '../../shared/world';
import { landOf } from '../render/scenery/land';
import type { MapScenery } from '../render/scenery/types';
import { drive } from '../render/tasks';

export const SERAPH_SCENERY: MapScenery = {
  of: def => def.scenery === 'seraph',
  // The camps' banners and statues (seraph/crest/): none on the tactics' open map.
  crests: true,
  load: (def: WorldDef, crests) =>
    // The tactics' open map (gen/open/, the user, 2026-12-22) has a chunk of its own.
    def.open
      ? import('../seraph/open/sanctuary').then(m => drive(m.default(def)))
      : Promise.all([
          import('../seraph/seraphfall'),
          // Kazehime's nave (WorldDef.altar): in her fight alone.
          def.altar ? import('../altar') : undefined,
        ]).then(([m, own]) => drive(m.default(def, crests, own))),
  // Its brushes are ghosts, the angel drawn over them is its chunk's (seraph/); last the feathers
  // nobody stands on, drawn see-through.
  scenery: (world, d) => landOf(world, [d.land], [{ role: 'veil', v: d.veil ?? [] }]),
};
