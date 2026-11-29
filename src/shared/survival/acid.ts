// The xenomorph's acid blood in survival (the user, 2026-11-29): a fallen one lies in a pool of
// it until the next wave, which burns whoever stands in it, and one killed at close range
// splashes it over the humans round it. No DOM.
import type { PlayerState } from '../types';

/**
 * The pool under a fallen xenomorph: POOL_R metres round where it fell. Whoever stands in it, his
 * feet within POOL_DEPTH of its level, loses POOL_HP every POOL_EVERY ticks (2 hp a second).
 */
export const [POOL_R, POOL_DEPTH, POOL_HP, POOL_EVERY] = [1.2, 0.5, 1, 30];

/**
 * A close kill: a xenomorph put down by an enemy within SPLASH_REACH metres of it splashes
 * SPLASH_HP on every human within SPLASH_R metres of it.
 */
export const [SPLASH_REACH, SPLASH_R, SPLASH_HP] = [3, 2.5, 2];

/** Whether `h` stands in the pool of the fallen `x`. */
export const inPool = (h: PlayerState, x: PlayerState): boolean =>
  Math.hypot(h.x - x.x, h.z - x.z) < POOL_R && Math.abs(h.y - x.y) < POOL_DEPTH;

/** The metres between two players, along the floor and up. */
export const apart = (a: PlayerState, b: PlayerState): number =>
  Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
