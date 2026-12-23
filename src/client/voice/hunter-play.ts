// The Hunter's own taunts played through the game's voice path (the user, 2026-12-23): the sprite
// (hunter-opus.ts, hunter-mp3.ts, scripts/hunter.py) loads with import(), never in the main bundle,
// and only once a Hunter is in the room's roster (Audio.load(), play/net.ts).
import type { Sprite } from '../sfx/audio';

/** The lines' sprite in its formats, Opus first: one key, so the game decodes it once. */
export const HUNTER_SPRITE: Sprite = [
  () => import('./hunter-opus').then(m => m.default),
  () => import('./hunter-mp3').then(m => m.default),
];
/**
 * dB his lines gain, in place and over the radio, to sit with the other classes' taunts: made at his
 * mentor's level, they came out 4.2 dB under the six voices' mean in place and 1.8 under it over the
 * radio, whose amplifier evens them out (measured through Audio, 2026-12-23).
 */
export const HUNTER_DB = { air: 4, radio: 2 };
