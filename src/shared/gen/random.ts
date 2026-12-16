// The draws of a map generator (gen/): one seeded sequence (maths/rng.ts), so that the host and
// every client draw the same map from the same seed. No DOM, no Node API.
import { rng } from '../maths/rng';

/** A [low, high] range of a tuned number (data.ts). */
export type Range = readonly [low: number, high: number];

export interface Draw {
  /** A number in [0, 1). */
  next(): number;
  /** A number in the range, on a grid of `grain` metres (half a metre unless given). */
  step(r: Range, grain?: number): number;
  /** An integer in the range, both ends included. */
  int(r: Range): number;
  /** One of `list`, which must not be empty. */
  pick<T>(list: readonly T[]): T;
  /** True with the chance `p`. */
  chance(p: number): boolean;
  /** The list in a random order (a copy). */
  shuffle<T>(list: readonly T[]): T[];
}

/** The draws of `seed`. */
export const draws = (seed: number): Draw => {
  const next = rng(seed);
  const int = ([a, b]: Range) => a + Math.floor(next() * (b - a + 1));
  return {
    next,
    step: ([a, b], grain = 0.5) =>
      a + grain * Math.floor(next() * (Math.round((b - a) / grain) + 1)),
    int,
    pick: list => list[Math.floor(next() * list.length)],
    chance: p => next() < p,
    shuffle: list => {
      const out = [...list];
      for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [out[i], out[j]] = [out[j], out[i]];
      }
      return out;
    },
  };
};
