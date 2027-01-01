import { twice } from '../../../shared/twice';
import type { World, WorldDef } from '../../../shared/world';
import { CREST_ROLES } from '../../emblem/crests';
import type { Crests } from '../../emblem/crests';
import { BARE } from '../scene';
import type { Decor } from '../scene';
import { sceneryFor } from './registry';
import type { Scenery } from './types';

/**
 * The scenery of each map already loaded: it is the same each time the map is played, but for the
 * crests of a map that shows them. One a map, the last pair's (`key`), so that neither cache grows
 * with the matches.
 */
const decors = new Map<WorldDef, { key: string; made: Decor }>();
/** Those on their way: a page that asked ahead (demo/rts/mount.ts) and its game share one build. */
const coming = new Map<WorldDef, { key: string; on: Promise<Decor> }>();

/** `made` with an uprising's relays and gate, or the masts alone of a city without one (uprising/relays.ts), whatever scenery draws it. */
const relayed = async ({ revolt, masts }: WorldDef, made: Decor): Promise<Decor> => {
  if (!revolt && !masts) {
    return made;
  }
  const { createMasts, createRelays } = await twice(() => import('../../uprising/relays'));
  return { ...made, weak: revolt ? createRelays(revolt) : createMasts(masts!) };
};

/**
 * The scenery of the map `def` with `crests` at its bases, a promise of it unless it was loaded
 * before: from the chunk of the scenery that draws it (maps/sceneries.ts).
 */
export const decor = (def: WorldDef, crests: Crests = CREST_ROLES): Decor | Promise<Decor> => {
  const scenery = sceneryFor(def);
  const key = scenery.crests ? JSON.stringify(crests) : '';
  const had = decors.get(def);
  if (had?.key === key) {
    return had.made;
  }
  const under = coming.get(def);
  if (under?.key === key) {
    return under.on;
  }
  // A build overtaken by another pair's still answers those who asked for it, and is not kept.
  const last = () => coming.get(def)?.on === on;
  const on: Promise<Decor> = twice(() => scenery.load(def, crests))
    .then(made => (def.revolt || def.masts ? relayed(def, made) : made))
    .then(made => {
      if (last()) {
        decors.set(def, { key, made });
      }
      return made;
    })
    .finally(() => {
      if (last()) {
        coming.delete(def);
      }
    });
  coming.set(def, { key, on });
  return on;
};

/** All the map's vertices, drawn once, by the scenery that draws it, with `d` its Decor. */
export const sceneryOf = (world: World, d = BARE): Scenery =>
  sceneryFor(world.def).scenery(world, d);

/** All the map's vertices, drawn once (sceneryOf()). */
export const scenery = (world: World, d = BARE): number[] => sceneryOf(world, d).v;
