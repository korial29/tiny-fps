// The stars a territory has earned, kept as a bit each (1, 2, 4) so the best of every star holds
// across matches (the main session on the user's delegation, 2026-12-18).
import type { Conquest } from './types';

export const STAR_COUNT = 3;
export const STAR_MAX = 2 ** STAR_COUNT - 1;

/** "★★☆": a filled star for each bit of the mask. */
export const glyphs = (mask: number): string =>
  Array.from({ length: STAR_COUNT }, (_, i) => (mask & (1 << i) ? '★' : '☆')).join('');

/** The conquest with `mask` merged into the stars of `territory`; the same object when nothing is new. */
export const withStars = (c: Conquest, territory: string, mask: number): Conquest => {
  const old = c.stars?.[territory] ?? 0;
  const next = old | (mask & STAR_MAX);
  return next == old ? c : { ...c, stars: { ...c.stars, [territory]: next } };
};
