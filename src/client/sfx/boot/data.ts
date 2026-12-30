// BOOT's rise, a weapon switched on (the user, 2026-12-30): the first one's gesture, its click, whine and
// beep, but airy, its range small, from a fairly high note and never far into the highs. Its click is
// in layers/gear.ts. A purely mechanical sound and an electric motor were refused the same day.

/** The whine's lowest tone as it starts and as it arrives, Hz, and how fast: the time to be two thirds of the way, seconds. It eases onto its note, where synth()'s slides climb until they are cut. */
export const NOTE = { from: 165, to: 290, tau: 0.14 };
/**
 * The tones, multiples of the lowest one, how loud, and where each starts, in turns: the octave above for
 * small speakers, then a trace of a saw. Balanced and phased for the lowest top at the first one's
 * loudness: it is summed clean, and nothing has to be held back.
 */
export const ORDERS = [
  [1, 0.17, 0.886],
  [2, 0.27, 0.166],
  [3, 0.035, 0.913],
  [4, 0.025, 0.829],
  [5, 0.015, 0.421],
] as const;
/** How much the tones over the lowest give way as it climbs, a power of how far it has: never shrill. */
export const YIELDS = 0.5;
/** How far above each tone its quieter companion is, a share: a slow beat, not a chorus. */
export const WIDE = 0.009;
/** Attack, sustain and decay, seconds. */
export type Env = readonly [a: number, s: number, d: number];
export const WHINE: Env = [0.1, 0.25, 0.32];
/** The soft tone as the counter is full (GUN_ON.up, gun/data/reload.ts): when, a twelfth over the note, how loud. */
export const READY = { late: 0.45, order: 3, vol: 0.13, env: [0.02, 0.03, 0.19] as Env };
/** A breath of air rising with the whine: the middle of its band as it starts and its sharpness, shut in over `top`, Hz. */
export const BREATH = {
  hz: (960 * NOTE.from) / NOTE.to,
  q: 1.1,
  top: 1500,
  vol: 0.6,
  env: [0.2, 0.15, 0.33] as Env,
};
/** The whole rise's level: as loud as the first BOOT to a decibel, its top no higher. */
export const LEVEL = 1.189;
