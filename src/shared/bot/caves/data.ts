// How the caves' brood uses the ceiling (stalk.ts), metres and host ticks: the main session's proposal of
// 2026-12-28, to tune by the user's play. How many and how often: src/shared/caves/data.ts ALOFT.

/** The wall it goes up: how far at most, and how near or far its prey is meanwhile. */
export const WALL = { REACH: 8, NEAR: 4, FAR: 30 };
/**
 * Ticks a way up a wall takes at most, played ahead before it goes, STEPS of them a tick; then between two looks
 * for one, and after one that failed on every side. FOOT: how near the wall's foot it turns to it, metres.
 * HELD: the ticks it stays on a wall its way took it up without getting GAIN metres further.
 */
export const CLIMB = {
  TICKS: 150,
  STEPS: 10,
  LOOK: 5,
  AGAIN: 120,
  FOOT: 0.6,
  HELD: 60,
  GAIN: 0.05,
};
/** Ticks it crosses the ceiling for its prey at most, and without coming nearer. */
export const CROSS = { TICKS: 8 * 60, STUCK: 90 };
/** How near on the floor plane it is over him, how near it drops from, and past which it runs to him. */
export const OVER = { NEAR: 1.6, DROP: 4.5, RUN: 2.5 };
/** Seconds ahead of him it goes over the ceiling: its warning and its fall, so that he who runs straight on is under it. */
export const LEAD = 0.9;
/** Ticks it waits over him, at least and at most. */
export const WAIT = [30, 100] as const;
/** Ticks it then fights on the floor before it goes up again. */
export const FLOOR_TICKS = 6 * 60;
/** The rock it looks for ahead under the ceiling, and the turns it tries off its way when there is none. */
export const FEEL = { AHEAD: [0.07, 0.2, 0.45, 0.9], TURNS: [0, 0.5, 1, 1.5, 2.1] };
/** What it aims its drop at: a point that far before him, so its claws reach him and he is not under it. */
export const SHORT = 0.7;
