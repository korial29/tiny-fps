// A zombie's talons out of his fingertips: their length and the fingers' curl (survival/crawler/).
import { brood } from '../survival/kit';
import { TALON_CURL, TALON_STRIKE } from '../body/data/glove';
import type { Runner } from './types';

/** The length of the talons of `r`, 0 to 1: grown as it rises (survival/rise/), whole then. */
export const talonsOf = (r: Pick<Runner, 'rise'>): number => brood.talonsAt?.(r.rise) ?? 1;

/**
 * A zombie's fingers: half open, clawing, and spread wide open as he strikes (r.jab); as it
 * rises from its body, its own (survival/rise/). `i`: 0 the left hand's, 1 the right's.
 */
export const clawing = (r: Pick<Runner, 'rise' | 'jab'>, c: number, i: number): number => {
  const half = Math.min(c, TALON_CURL);
  return r.rise === undefined || !brood.twitching
    ? half + (TALON_STRIKE - half) * r.jab
    : brood.twitching(half, i, r.rise);
};
