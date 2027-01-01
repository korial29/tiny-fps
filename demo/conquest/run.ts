// One conquest match: how it ends and what follows. Pure, so the page's wiring stays thin.
import { escapeXp, freed } from '../../src/client/conquest/caves';
import { recordPalace } from '../../src/client/conquest/palace';
import { offensiveStars } from '../../src/client/conquest/offensive/army';
import type { OffensiveEnd } from '../../src/client/conquest/offensive/army';
import { record } from '../../src/client/conquest/state';
import { streakBonus } from '../../src/client/conquest/data';
import { STAR_COUNT } from '../../src/client/conquest/stars';
import { createRun } from '../../src/client/profile/run';
import type { Deed } from '../../src/client/profile/run';
import { createProfile } from '../../src/client/profile/store';
import type { LiveProfile } from '../../src/client/profile/store';
import { won } from '../../src/client/conquest/outcome';
import { settleNemesis } from '../../src/client/conquest/nemesis';
import type { NemesisReport } from '../../src/client/conquest/nemesis';
import type { Conquest } from '../../src/client/conquest/types';
import type { TinyFps } from '../../src/client';
import { viewOf } from './view';
import type { View } from './view';
import type { Rise } from './caves/screens';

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
export const after = (
  c: Conquest,
  w: boolean,
  stars = 0,
  grudge?: NemesisReport,
): { c: Conquest; view: View } => {
  // The foe that downed him most becomes his nemesis; the nemesis slain is forgiven (nemesis.ts).
  // Never after a boss: the Jarl would come back as a bot among the next match's foes. Nor after an
  // infiltration, which has no nemesis (the user, 2026-12-28): its guards have no names,
  // nor after the insurgent city: its rebels are called 'Rebel'.
  const mode = c.pending?.mode;
  const next =
    grudge && mode != 'boss' && mode != 'assassination' && mode != 'uprising'
      ? settleNemesis(record(c, w, stars), w, grudge)
      : record(c, w, stars);
  return { c: next, view: viewOf('map', next) };
};

/**
 * The won flag and the stars of an offensive's end (offensive/army.ts offensiveStars()), what its
 * settle (once()) takes: a draw is a defeat, as in the other matches.
 */
export const offensiveResult = (r: OffensiveEnd): [won: boolean, stars: number] => [
  r.won,
  offensiveStars(r),
];

/**
 * The XP of an offensive's end on the profile (the user, 2026-12-20: as a ranked match gives): its
 * tactics room is not ranked, so the game counts none. The match, the win or the loss (a draw the
 * match alone), the streak's bonus on a win and a star's XP each; what the profile gained.
 */
export const offensiveXp = (
  r: OffensiveEnd,
  streak: number,
  profile: LiveProfile = createProfile(),
): number => {
  const run = createRun(profile, undefined, streakBonus(streak));
  run.end(r.won ? 'win' : r.winner === -1 ? 'draw' : 'loss');
  const stars = offensiveStars(r);
  for (let i = 0; i < STAR_COUNT; i++) {
    if (stars & (1 << i)) {
      run.deed(`star${i + 1}` as Deed);
    }
  }
  return run.total();
};

/**
 * The conquest after the palace fight, and the screen that tells it (the user, 2026-12-19): the
 * faction's victory, the credits to follow; else the retry, the Dictator laughing.
 */
export const afterPalace = (c: Conquest, w: boolean, stars = 0): { c: Conquest; view: View } => {
  const next = recordPalace(c, w, stars);
  return { c: next, view: viewOf(w ? 'victory' : 'retry', next) };
};

/**
 * The conquest after the caves (docs/CAVES.md, 2026-12-28), the screen that tells it and what the
 * profile gained: the promotion on a win, paid once, as a conquest is freed once; the caves again
 * after a quit.
 */
export const afterEscape = (
  c: Conquest,
  w: boolean,
  profile: LiveProfile = createProfile(),
): { c: Conquest; view: View; rise: Rise } => {
  const next = w ? freed(c) : c;
  const gained = w && c.jailed ? profile.add(escapeXp(profile.xp())).gained : 0;
  return {
    c: next,
    view: viewOf(w ? 'promotion' : 'escape', next),
    rise: { xp: profile.xp(), gained },
  };
};

/** A local room of its own per fight: a room left from an earlier one would keep its score and its map. */
export const roomOf = (c: Conquest, build: string): string =>
  c.jailed
    ? `conquest-${c.seed}-escape-${build}`
    : c.phase == 'done'
      ? `conquest-${c.seed}-palace-${c.palace?.tries ?? 0}-${build}`
      : `conquest-${c.seed}-${c.turn}-${c.pending?.kind}-${c.pending?.territory}-${build}`;
