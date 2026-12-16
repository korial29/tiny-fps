// One campaign match: how it ends and what follows. Pure, so the page's wiring stays thin.
import { done, over, record } from '../../src/client/campaign/state';
import type { Campaign } from '../../src/client/campaign/state';
import { won } from '../../src/client/campaign/outcome';
import type { TinyFps } from '../../src/client';
import type { View } from './view';

/** A match settles once: the first of its end and its quit counts, a later call does nothing. */
export const once = (settle: (won: boolean) => void): ((won: boolean) => void) => {
  let settled = false;
  return w => {
    if (!settled) {
      settled = true;
      settle(w);
    }
  };
};

/** Whether the player won the match that just ended: a result missing or his team unknown is a defeat. */
export const wonBy = (game: Pick<TinyFps, 'result' | 'you' | 'players'>): boolean => {
  const result = game.result();
  const id = game.you();
  const team = game.players().find(p => p.id == id)?.team;
  return !!result && id !== undefined && team !== undefined && won(result, id, team);
};

/** The campaign after a match, and the screen that tells it. */
export const after = (c: Campaign, w: boolean): { c: Campaign; view: View } => {
  const next = record(c, w);
  return { c: next, view: over(next) ? 'over' : done(next) ? 'won' : 'progress' };
};

/** A local room of its own per attempt: a room left from an earlier one would keep its score and its map. */
export const roomOf = (c: Campaign, build: string): string =>
  `campaign-${c.stage}-${c.results.length}-${build}`;
