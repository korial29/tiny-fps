// The threat of the chief of the Dictator's guards (docs/CAVES.md "The way out"), its sprite (scripts/guard.py): a chunk of
// its own, fetched and decoded as the caves load (sfx/caves/index.ts ahead()), never in the main bundle.
import type { Clip, Sprite } from '../../sfx/audio';
import { SECS } from './secs';

/** Opus first, and one key, so the game decodes it once. */
export const THREAT: { sprite: Sprite; clip: Clip } = {
  sprite: [
    () => import('./threat-opus').then(m => m.default),
    () => import('./threat-mp3').then(m => m.default),
  ],
  clip: [0, SECS],
};
