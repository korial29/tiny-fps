// What the ship's pilot says at its ramp (docs/CAVES.md "The way out"), a sprite a faction (scripts/pilot.py), loaded with
// import() by the page that plays the level as the match loads (caves/pilot.ts), never in the main bundle.
import type { Clip, Sprite } from '../../sfx/audio';
import { CLIPS } from './clips';

/** Opus first, and one key a faction, so the game decodes it once. */
const SPRITES: Readonly<Record<keyof typeof CLIPS, Sprite>> = {
  terran: [
    () => import('./terran-opus').then(m => m.default),
    () => import('./terran-mp3').then(m => m.default),
  ],
  krigare: [
    () => import('./krigare-opus').then(m => m.default),
    () => import('./krigare-mp3').then(m => m.default),
  ],
  hyoko: [
    () => import('./hyoko-opus').then(m => m.default),
    () => import('./hyoko-mp3').then(m => m.default),
  ],
};

/** The faction's pilot: the sprite, and each line in it, in the order they are said. */
export const pilotVoice = (
  faction: keyof typeof CLIPS,
): { sprite: Sprite; clips: readonly Clip[] } => ({
  sprite: SPRITES[faction],
  clips: CLIPS[faction],
});
