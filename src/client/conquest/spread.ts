// The bots' ranks round the player's in a conquest match.
import { hash } from '../../shared/maths/hash';
import { RANK_SPREAD } from './data';
import type { Conquest } from './types';

/** RANK_SPREAD shuffled for this turn's match, the same again on a reloaded page. */
export const spreadOf = (c: Conquest): number[] =>
  RANK_SPREAD.map((o, i) => [o, hash(c.turn, i, c.seed)] as const)
    .sort((a, b) => a[1] - b[1])
    .map(([o]) => o);
