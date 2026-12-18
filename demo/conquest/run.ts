// One conquest match: how it ends and what follows. Pure, so the page's wiring stays thin.
import { record } from '../../src/client/conquest/state';
import { won } from '../../src/client/conquest/outcome';
import type { Conquest } from '../../src/client/conquest/types';
import type { TinyFps } from '../../src/client';
import { viewOf } from './view';
import type { View } from './view';

/** A match settles once: the first of its end and its quit counts, a later call does nothing. */
export const once = (
  settle: (won: boolean, stars: number) => void,
): ((won: boolean, stars?: number) => void) => {
  let settled = false;
  return (w, stars = 0) => {
    if (!settled) {
      settled = true;
      settle(w, stars);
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

/** The conquest after a match, and the screen that tells it: the map replays the turn. */
export const after = (c: Conquest, w: boolean, stars = 0): { c: Conquest; view: View } => {
  const next = record(c, w, stars);
  return { c: next, view: viewOf('map', next) };
};

/** A local room of its own per fight: a room left from an earlier one would keep its score and its map. */
export const roomOf = (c: Conquest, build: string): string =>
  `conquest-${c.seed}-${c.turn}-${c.pending?.kind}-${c.pending?.territory}-${build}`;
