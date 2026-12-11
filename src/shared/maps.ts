// The maps a room can play, by the key `Rules.map` and the roster carry.
import { BEACH } from './beach';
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
 * A map's own variant in a game mode, where it has one: Tranquility in survival has no ships and no
 * orbital station (the user, 2026-12-11, MOON_SURVIVAL).
 */
const VARIANTS: Partial<Record<GameMode, Record<string, WorldDef>>> = {
  survival: { tranquility: MOON_SURVIVAL },
};

/**
 * The map of a key, in the game `mode` when given (its variant there, the same object each call):
 * an unknown or missing key is HIGHLINE. The room and the client both build their world from it.
 */
export const mapOf = (key?: string, mode?: GameMode): WorldDef => {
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
