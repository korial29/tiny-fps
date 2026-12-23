// A lazy sprite's decoding, shared by the game's Audio and the demo's narrator.
import type { Sprite } from './audio';

/** The first of `formats` the browser decodes; none if it decodes none. */
export const decode = async (
  ctx: BaseAudioContext,
  formats: Sprite,
): Promise<AudioBuffer | undefined> => {
  for (const load of formats) {
    try {
      // The browser reads the base64 off the main thread: a loop over its megabyte of text took
      // tens of ms of a match frame when the sprite came in after the start (2026-12-18).
      const bytes = await (
        await fetch(`data:application/octet-stream;base64,${await load()}`)
      ).arrayBuffer();
      return await ctx.decodeAudioData(bytes);
    } catch {
      // The next format.
    }
  }
};

/** The lazy sprites of one context: each fetched and decoded once, on its first load. */
export const createSprites = (ctx: BaseAudioContext) => {
  const decoding = new Map<Sprite, Promise<AudioBuffer | undefined>>();
  const decoded = new Map<Sprite, AudioBuffer>();
  return {
    load(sprite: Sprite) {
      let d = decoding.get(sprite);
      if (!d) {
        d = decode(ctx, sprite).then(b => {
          if (b) {
            decoded.set(sprite, b);
          }
          return b;
        });
        decoding.set(sprite, d);
      }
      return d;
    },
    /** The sprite once decoded. */
    get: (sprite: Sprite) => decoded.get(sprite),
  };
};
