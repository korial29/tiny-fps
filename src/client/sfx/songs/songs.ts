import type { GameMode } from '../../../shared/mode';
import { moon, sky } from '../music';
import { tide } from './landfall';
import { landing } from './landing/landing';
import { dirge } from './seraphfall';

/** The music of each map by its key; the others play music(). */
export const SONGS: Record<string, () => Float32Array> = {
  tranquility: moon,
  highline: sky,
  landfall: tide,
  seraphfall: dirge,
};

/**
 * The song of a match: the landing's march in the mode 'assault', whatever the map, else the map's
 * own (undefined plays music()).
 */
export const songOf = (key: string, mode?: GameMode): (() => Float32Array) | undefined =>
  mode == 'assault' ? landing : Object.hasOwn(SONGS, key) ? SONGS[key] : undefined;
