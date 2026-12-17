// What a ranked marine wears of his armour (the user, 2026-12-17): the pieces of his rank
// (piecesOf(), shared/rank/ladder.ts) as the renderer draws them.
import { piecesOf } from '../../../shared/rank/ladder';
import { PIECE_COVER } from './data';

/** A ranked wearer's armour: the suit's plates he has (COVER), and whether he has the combat helmet. */
export interface Ranked {
  cover: number;
  helmet: boolean;
}

const made = new Map<number, Ranked>();

/** The armour a rank wears; nothing outside a ranked room (`rank` absent): the whole suit then. */
export const rankedOf = (rank?: number): Ranked | undefined => {
  if (rank === undefined) {
    return undefined;
  }
  let r = made.get(rank);
  if (!r) {
    const pieces = piecesOf(rank);
    r = {
      cover: pieces.reduce((c, p) => c | PIECE_COVER[p], 0),
      helmet: pieces.includes('helmet'),
    };
    made.set(rank, r);
  }
  return r;
};
