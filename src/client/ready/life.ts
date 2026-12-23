// Smooth seeded life for a pose held still: value noise, looks that dwell then go, and sudden
// settles, all from the clock and a seed (the player's own), so that every client sees the same.
// Integer hashes and a few sines at most: read for every runner standing in view, every frame.
import { ease } from '../gait/maths';
import { PACE, SETTLES } from './data';
import type { Stance } from './data';

/** The idle's own clock at the match's `t` seconds: slower than it (PACE), slower yet for a stance with its own pace. */
export const paced = (t: number, st?: Stance): number => t * PACE * (st?.pace ?? 1);

/** A hash of `i` and `seed`, 0 to 1. */
const hash = (i: number, seed: number): number => {
  let h = Math.imul(i, 0x9e3779b1) ^ Math.imul(seed + 0x3c6e, 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
};

const wave = (t: number, seed: number): number => {
  const i = Math.floor(t);
  const f = t - i;
  const a = hash(i, seed);
  return 2 * (a + (hash(i + 1, seed) - a) * f * f * (3 - 2 * f)) - 1;
};

/** Smooth noise, about -1 to 1, that changes its mind `hz` times a second, a quicker one over it. */
export const drift = (t: number, seed: number, hz: number): number =>
  0.62 * wave(t * hz, seed) + 0.46 * wave(t * hz * 2.63 + 7.1, seed + 101);

/**
 * Where he looks, or which leg he is on, -1 to 1: held for a while, then left for the next in `go`
 * seconds, once in each span of `every` seconds but never at the same moment of it.
 */
export const dwell = (t: number, seed: number, every: number, go: number): number => {
  const i = Math.floor(t / every);
  const at = t - i * every - hash(i, seed + 57) * (every - go);
  const [a, b] = [side(i - 1, seed), side(i, seed)];
  return a + (b - a) * ease(at / go);
};

/** The place dwelt on in the span `i`: from side to side mostly, never the same distance. */
const side = (i: number, seed: number): number =>
  ((i + seed) & 1 ? 1 : -1) * (1.15 * hash(i, seed + 13) - 0.15);

/** A sudden settle, 0 at rest, up to about 1 down then rocking back out: one in each span of SETTLES.every. */
export const settling = (t: number, seed: number): number => jolting(t, seed, SETTLES);

/**
 * Sudden jolts as settling()'s, one in each span of `j.every` seconds, at no set moment of it and
 * of no set size, each dying away at `j.decay` and rocking at `j.rate` (radians a second).
 */
export const jolting = (
  t: number,
  seed: number,
  j: { every: number; decay: number; rate: number },
): number => {
  const i = Math.floor(t / j.every);
  // The span's own and the last one's, whose rocking may still run.
  return settle(t, i, seed, j) + settle(t, i - 1, seed, j);
};
const settle = (
  t: number,
  i: number,
  seed: number,
  j: { every: number; decay: number; rate: number },
): number => {
  const at = t - (i + 0.15 + 0.6 * hash(i, seed + 31)) * j.every;
  if (at <= 0 || at > 2.5) {
    return 0;
  }
  return (
    (0.45 + 0.75 * hash(i, seed + 77)) *
    1.7 *
    Math.exp(-j.decay * at) *
    Math.sin(j.rate * at) *
    Math.min(1, at * 9)
  );
};
