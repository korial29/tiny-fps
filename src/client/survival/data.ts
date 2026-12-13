// The rehearsal of survival's deaths at load as numbers (warm.ts plays it).

/**
 * Its frames a second: few, as each builds what it draws once. 1.5 s in all on an M2 behind the
 * loading screen, a third of it the ninja's and the Hunter's own pieces; some 0.3 s more with the
 * hands' steps and the riders (2026-12-13, in Node). Without it a first rise
 * held its frame 50 ms for a ninja, 240 for a Hunter.
 */
export const WARM_FPS = 10;
/** The second each thing starts: the leap, the latch, the death, the rise; how long the zombie is up, then its burst. */
export const WARM_AT = {
  LEAP: 0.1,
  LATCH: 0.2,
  DEATH: 1.2,
  RISE: 1.3,
  UP: 0.4,
  BURST: 0.4,
} as const;
/** How far it is drawn from, metres, a frame each in turn: the nearest level of detail and the far one. */
export const WARM_AWAY = [2, 20] as const;
/** The steps of the curl a dead man's hands go limp through: from a fist to 0.3. */
export const WARM_LIMP = Array.from({ length: 15 }, (_, i) => (20 - i) / 20);
/** The shares of a zombie's blow, a step of its fingers' curl each (TALON_CURL to TALON_STRIKE). */
export const WARM_BLOW = Array.from({ length: 8 }, (_, i) => i / 7);
/** How finely a rise is searched for its hands' steps, shares a second: past a frame's. */
export const WARM_RISE_HZ = 240;
/**
 * The hands all that builds, on the maps with the most classes (warm.test.ts counts them): kept past
 * the cache's own KEPT while the match lasts (keepHands() in body/glove.ts; 2026-12-13).
 */
export const WARM_HANDS = 115;
