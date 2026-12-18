// The recorded voices' sprites, each a lazy chunk (scripts/lazy.mjs): never in the main bundle.
/**
 * The announcer's sprite (voice/clips.ts), each as base64 and loaded only when asked for: Ogg Opus,
 * then MP3 where the browser cannot decode the first (older Safari).
 */
export const SPRITES: (() => Promise<string>)[] = [
  () => import('../voice/opus').then(m => m.default),
  () => import('../voice/mp3').then(m => m.default),
];
/** The players' voices (voice/cast.ts), loaded the same way after the announcer's. */
export const VOICED: (() => Promise<string>)[] = [
  () => import('../voice/cast-opus').then(m => m.default),
  () => import('../voice/cast-mp3').then(m => m.default),
];
