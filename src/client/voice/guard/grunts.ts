// The grunts of the guards' chief as he fights alone (docs/CAVES.md "The chief"), their sprite (scripts/grunts.py): a chunk
// of its own, fetched and decoded as the caves load (sfx/halberd/index.ts ahead()), never in the main bundle.
import type { Clip, Sprite } from '../../sfx/audio';
import { CLIPS } from './grunts-clips';

/** Opus first, and one key, so the game decodes it once. */
export const GRUNTS_SPRITE: Sprite = [
  () => import('./grunts-opus').then(m => m.default),
  () => import('./grunts-mp3').then(m => m.default),
];
/** As he leaps or starts to turn, on a blow, as he passes half his health. */
export const GRUNTS: Readonly<Record<keyof typeof CLIPS, readonly Clip[]>> = CLIPS;
