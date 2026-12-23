import { twice } from '../../../shared/twice';
import type { World, WorldDef } from '../../../shared/world';
import { BARE } from '../scene';
import type { Decor } from '../scene';
import { sceneryFor } from './registry';
import type { Scenery } from './types';

/** The scenery of each map already loaded: it is the same each time the map is played. */
export const decors = new Map<WorldDef, Decor>();
/** Those on their way: a page that asked ahead (demo/rts/mount.ts) and its game share one build. */
const coming = new Map<WorldDef, Promise<Decor>>();

/**
 * The scenery of the map `def`, a promise of it unless it was loaded before: from the chunk of
 * the scenery that draws it (maps/sceneries.ts).
 */
export const decor = (def: WorldDef): Decor | Promise<Decor> => {
  const had = decors.get(def);
  if (had) {
    return had;
  }
  let on = coming.get(def);
  if (!on) {
    on = twice(() => sceneryFor(def).load(def))
      .then(d => (decors.set(def, d), d))
      .finally(() => coming.delete(def));
    coming.set(def, on);
  }
  return on;
};

/** All the map's vertices, drawn once, by the scenery that draws it, with `d` its Decor. */
export const sceneryOf = (world: World, d = BARE): Scenery =>
  sceneryFor(world.def).scenery(world, d);

/** All the map's vertices, drawn once (sceneryOf()). */
export const scenery = (world: World, d = BARE): number[] => sceneryOf(world, d).v;
