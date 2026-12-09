// Seeded random sequences: the same numbers at every build and on every engine (integer
// arithmetic only).

/** A sequence in [0, 1) from `seed`: mulberry32. */
export const rng = (seed: number) => (): number => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** The modulus of lehmer(): its integers lie in [1, LEHMER). */
export const LEHMER = 2147483647;

/**
 * The integers of the Park–Miller minimal standard generator from `seed` (in [1, LEHMER)): each
 * the last times 16807, modulo LEHMER. Integers, not fractions, so a caller that scales before it
 * divides keeps its rounding.
 */
export const lehmer = (seed: number) => (): number => (seed = (seed * 16807) % LEHMER);

/**
 * A sequence in [0, 1) from `seed`: the linear congruential generator of Numerical Recipes (times
 * 1664525, plus 1013904223, modulo 2³²), for the particles whose runs only need to repeat.
 */
export const lcg = (seed: number) => (): number => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};

/**
 * A sequence in [-1, 1) from `seed`: the linear congruential generator of the C library (times
 * 1103515245, plus 12345, modulo 2³²), for the voices' and the hiss's noise.
 */
export const lcgSigned = (seed: number) => (): number =>
  ((seed = (Math.imul(seed, 1103515245) + 12345) | 0) >>> 0) / 2 ** 31 - 1;
