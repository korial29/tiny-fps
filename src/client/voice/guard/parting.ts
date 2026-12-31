// The last words of the chief of the Dictator's guards, beaten (docs/CAVES.md "Sound"), their sprite (scripts/guard.py): a chunk
// of its own, fetched and decoded as the caves load (sfx/caves/index.ts ahead()), never in the main bundle.
import type { Clip, Sprite } from '../../sfx/audio';
import { SECS } from './parting-secs';

/** Opus first, and one key, so the game decodes it once. */
export const PARTING: { sprite: Sprite; clip: Clip } = {
  sprite: [
    () => import('./parting-opus').then(m => m.default),
    () => import('./parting-mp3').then(m => m.default),
  ],
  clip: [0, SECS],
};
