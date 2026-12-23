// Tranquility's scenery as the renderer reads it (maps/sceneries.ts): its chunk, its vertices and
// layers. What it brings to the shaders comes with its chunk (shader.ts, Decor.shader).
import type { WorldDef } from '../../shared/world';
import { landOf } from '../render/scenery/land';
import type { MapScenery } from '../render/scenery/types';
import { drive } from '../render/tasks';

export const MOON_SCENERY: MapScenery = {
  of: def => def.scenery === 'moon',
  load: (def: WorldDef) =>
    // The tactics' open map (gen/open/, the user, 2026-12-22) has a chunk of its own.
    (def.open ? import('./open/outpost') : import('./tranquility')).then(m =>
      drive(m.default(def)),
    ),
  // The Earth (Decor.sky) goes with the eye: the ground's last vertices.
  scenery: (world, d) => landOf(world, [d.land], [{ role: 'heavens', v: d.sky }]),
};
