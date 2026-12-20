// The squads' order acknowledgements played through the game's own voice path (2026-12-20): the
// sprite (orders-opus.ts, orders-mp3.ts, scripts/orders.py) and its index load on the first line
// with import(), never in the main bundle; the line goes out over the game's radio (Audio.radio()):
// the player's volume and mute, one speaker at a time with the announcer, the music lowered.
import type { Clip, Sprite } from '../sfx/audio';

/** The orders' sprite in its formats, Opus first: one key, so the game decodes it once. */
export const ORDERS_SPRITE: Sprite = [
  () => import('./orders-opus').then(m => m.default),
  () => import('./orders-mp3').then(m => m.default),
];

/** What says a line: the game (TinyFps), or its Audio. */
export interface Radio {
  radio(sprite: Sprite, clip: Clip): void;
}

/**
 * Says a line of `faction`'s `kind` (ORDERS' indices) over `to`: the one `pick` chooses from
 * the number there are.
 */
export const sayOrder = async (
  to: Radio,
  faction: number,
  kind: number,
  pick: (count: number) => number,
) => {
  const { ORDERS } = await import('./orders');
  const clips = ORDERS[faction][kind];
  to.radio(ORDERS_SPRITE, clips[pick(clips.length)]);
};
