import { moon, sky } from '../music';
import { tide } from './landfall';
import { dirge } from './seraphfall';

/** The music of each map by its key; the others play music(). */
export const SONGS: Record<string, () => Float32Array> = {
  tranquility: moon,
  highline: sky,
  landfall: tide,
  seraphfall: dirge,
};
