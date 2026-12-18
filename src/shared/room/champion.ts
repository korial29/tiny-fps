// A conquest capital's champion (Rules.champion, the user, 2026-12-18): one foe bot, ranks over the
// player, that every client draws in gold with his health over his head. The host plays him as any
// other bot: only his rank and the roster's flag set him apart.
import { isDeathmatch } from '../deathmatch';
import { rankFrom } from '../rank/ladder';
import { isSurvival } from '../survival';
import type { Rules } from '../types';
import { smallerTeam } from './shared';
import type { Player } from './shared';

/**
 * The rank of the bot about to join when he is the champion, else undefined: the room wants one
 * (Rules.champion), none is in, a human leads, and the bot is a foe (any bot in deathmatch, one on
 * capture the flag's team with no human). Survival has none.
 */
export const championRank = (rules: Rules, players: readonly Player[]): number | undefined => {
  const up = rules.champion;
  const lead = players.find(p => !p.bot);
  if (up === undefined || !lead || isSurvival(rules) || players.some(p => p.info.champion)) {
    return undefined;
  }
  const team = smallerTeam(players);
  const foe = isDeathmatch(rules) || !players.some(p => !p.bot && p.info.team === team);
  return foe ? rankFrom((lead.info.rank ?? 1) + up) : undefined;
};
