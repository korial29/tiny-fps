// The rehearsal of survival's deaths at load as numbers (warm.ts plays it).

/**
 * Its frames a second: few, as each builds what it draws once. 1.5 s in all on an M2 behind the
 * loading screen, a third of it the ninja's and the Hunter's own pieces. Without it a first rise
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
