// When the advisor speaks full screen before the briefing (the user, 2026-12-21): the conquest's big
// moments only, so that a press more is never the rule. Pure.
import { CAPITAL } from '../../../src/client/conquest/data';
import type { Conquest } from '../../../src/client/conquest/types';

/** The wins in a row the advisor comes to greet, once each. */
const STREAKS: readonly number[] = [3, 5];

/** The first attack, the player's capital under attack, or a streak that has just reached 3 or 5. */
export const isMoment = (c: Conquest): boolean => {
  const p = c.pending!;
  return p.kind == 'attack'
    ? c.turn == 0 || STREAKS.includes(c.streak)
    : p.territory == CAPITAL[c.role] || STREAKS.includes(c.streak);
};

/** The moment's name: heard once, even when the player goes back to the map and picks another target. */
export const momentOf = (c: Conquest): string =>
  `${c.seed} ${c.turn} ${c.pending!.kind == 'attack' ? 'attack' : 'defence'}`;
