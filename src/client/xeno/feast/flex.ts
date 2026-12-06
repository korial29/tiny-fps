// What keeps the executions' bodies from moving as one block (the user, 2026-12-03: too stiff): the
// small motions laid over their keys. Each is a function of the lock's ticks `e` and of the kill's
// `v` (fateOf()), so everyone watching sees the same one at any frame rate, and each is exactly 0
// outside its own ticks, so the blows still land where and when their keys put them.
import { TAU } from '../../../shared/physics';
import { clamp, ease } from './helpers';

/** The body after a knock on tick `from`: thrown its way at once, back past where it was, still after `over` ticks. */
export const ring = (e: number, from: number, over: number, beats = 1): number => {
  const u = (e - from) / over;
  return u <= 0 || u >= 1 ? 0 : Math.sin(TAU * beats * u) * (1 - u) ** 2;
};

/** 0 until tick `a`, 1 from `b` to `c`, 0 again from `d`, eased. */
export const swell = (e: number, a: number, b: number, c: number, d: number): number =>
  e <= a || e >= d ? 0 : ease(clamp((e - a) / (b - a))) * (1 - ease(clamp((e - c) / (d - c))));

/** A slow wander in [-1, 1] that does not repeat within a kill, `n` telling one wander from another. */
export const drift = (e: number, v: number, n = 0): number => {
  const t = e / 60;
  return (
    (Math.sin(TAU * (0.8 * t + v + 0.37 * n)) +
      0.6 * Math.sin(TAU * (1.9 * t + 3 * v + 0.71 * n)) +
      0.3 * Math.sin(TAU * (3.7 * t + 7 * v + 0.13 * n))) /
    1.9
  );
};

/** A slow breath, in [-1, 1]: one in three seconds and a half, none quite as the last. */
export const breathe = (e: number, v: number): number =>
  0.75 * Math.sin(TAU * (e / 210 + v)) + 0.25 * Math.sin(TAU * (e / 330 + 3 * v));

/** A strained muscle's shake, in [-1, 1]. */
export const tremble = (e: number, v: number, n = 0): number => {
  const t = e / 60;
  return (
    0.6 * Math.sin(TAU * (8.3 * t + 5 * v + 0.43 * n)) +
    0.4 * Math.sin(TAU * (12.1 * t + 2 * v + 0.29 * n))
  );
};

/**
 * Where the kill's small motions start, 0 to 1: the same for everyone, as its two players and the
 * killer's count of hits (PlayerState.hits) are on the wire, and another from kill to kill.
 */
export const fateOf = (killer: number, victim: number, hits: number): number =>
  (killer * 0.382 + victim * 0.271 + hits * 0.618) % 1;
