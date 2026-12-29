// His own side's call to the ship at the caves' mouth, his mentor's or the Terrans' pilot's (docs/CAVES.md "The way out"), one sprite a faction (scripts/evac.py), loaded
// with import() by the page that plays the level: what RadioCall.voice asks for (play/types.ts), Audio.load() then Audio.radio().
import type { Clip, Sprite } from '../../sfx/audio';
import { SECS } from './secs';

/** The factions, as the conquest names them. */
export type Mentor = keyof typeof SECS;

/** Opus first, and one key a faction, so the game decodes it once. */
const SPRITES: Readonly<Record<Mentor, Sprite>> = {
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

/** The call of the faction `mentor`: its sprite, and where the call is in it. */
export const evacVoice = (mentor: Mentor): { sprite: Sprite; clip: Clip } => ({
  sprite: SPRITES[mentor],
  clip: [0, SECS[mentor]],
});
