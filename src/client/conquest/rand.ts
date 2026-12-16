// The conquest's random draws. The shared rng() hides its state in a closure; the conquest saves
// its state, so a reloaded page goes on with the same sequence: mulberry32 stepped on the object.
import type { Conquest } from './types';

/** A number in [0, 1), advancing c.rng. */
export const draw = (c: Pick<Conquest, 'rng'>): number => {
  c.rng = (c.rng + 0x6d2b79f5) | 0;
  let t = Math.imul(c.rng ^ (c.rng >>> 15), 1 | c.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** One of `list`, at random; the list must not be empty. */
export const pick = <T>(c: Pick<Conquest, 'rng'>, list: readonly T[]): T =>
  list[Math.floor(draw(c) * list.length)];

/** `n` distinct items of `list`, at random (all when fewer). */
export const sample = <T>(c: Pick<Conquest, 'rng'>, list: readonly T[], n: number): T[] => {
  const rest = [...list];
  const out: T[] = [];
  while (out.length < n && rest.length) {
    out.push(...rest.splice(Math.floor(draw(c) * rest.length), 1));
  }
  return out;
};
