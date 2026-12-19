// The maps a room can play, by the key `Rules.map` and the roster carry.
import { BEACH } from './beach';
import { BEACHHEAD } from './beachhead/level';
import { generator } from './gen/registry';
import { HIGHLINE } from './map';
import type { GameMode } from './mode';
import { MOON, MOON_SURVIVAL } from './moon';
import { SERAPH } from './seraph';
import type { WorldDef } from './world';

export const MAPS: Record<string, WorldDef> = {
  highline: HIGHLINE,
  tranquility: MOON,
  landfall: BEACH,
  seraphfall: SERAPH,
};

/**
 * The modes a map may have a variant in: the game modes, and the landing's ('assault', #968) until
 * its rules add it to MODES (mode.ts), when this union is GameMode again.
 */
type VariantMode = GameMode | 'assault';

/**
 * A map's own variant in a game mode, where it has one: Tranquility in survival has no ships and no
 * orbital station (the user, 2026-12-11, MOON_SURVIVAL). Landfall in the landing ('assault') is its
 * own asymmetric map, the beachhead (the user, 2026-12-19, docs/ASSAULT.md): barges, a beach under
 * fire, a hill with two bunkers and a command post; the symmetric Landfall stays for the others.
 */
const VARIANTS: Partial<Record<VariantMode, Record<string, WorldDef>>> = {
  survival: { tranquility: MOON_SURVIVAL },
  assault: { landfall: BEACHHEAD },
};

/** The fallback's warning is said once. */
let warned = false;

/**
 * The map of a key, in the game `mode` when given (its variant there, the same object each call):
 * an unknown or missing key is HIGHLINE. With a `seed`, a key with a generator (gen/) gives its
 * map drawn from the seed instead, the same for every caller (the conquest's lesser territories,
 * the user, 2026-12-16). The room and the client both build their world from it, each once its
 * library has loaded the generators' chunk (gen/registry.ts loadGenerators()). Before that, a
 * seed plays the hand-made map, with a warning: host and client fall back alike.
 */
export const mapOf = (key?: string, mode?: VariantMode, seed?: number): WorldDef => {
  const gen = generator();
  if (seed !== undefined && key !== undefined && !gen && !warned) {
    warned = true;
    console.warn(
      `mapOf(): seed ${seed} without the generators' chunk: the hand-made map is played`,
    );
  }
  const drawn = seed !== undefined && key !== undefined ? gen?.(key, seed) : undefined;
  if (drawn) {
    return drawn;
  }
  const own = mode && VARIANTS[mode];
  return (
    (key !== undefined &&
      ((own && Object.hasOwn(own, key) && own[key]) || (Object.hasOwn(MAPS, key) && MAPS[key]))) ||
    HIGHLINE
  );
};

/** The key of a known map, else 'highline'. */
export const mapKey = (key?: string): string =>
  key !== undefined && Object.hasOwn(MAPS, key) ? key : 'highline';
