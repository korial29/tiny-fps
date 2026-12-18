// A conquest's nemesis (Rules.nemesis, 2026-12-18): the bot that downed the human most last time.
// He comes back as the first foe bot of his class, with his name and rank; the host plays him as
// any other bot, only the roster's flag sets him apart. The capital's champion keeps priority.
import { isDeathmatch } from '../deathmatch';
import { RANK_MAX } from '../rank/data';
import { isSurvival } from '../survival';
import type { Rules } from '../types';
import { smallerTeam } from './shared';
import type { Player } from './shared';

/**
 * His name and rank when the bot about to join, of class `role`, is the nemesis, else undefined:
 * the room wants one, none is in, a human leads, the bot is a foe (as in championRank()), his class
 * is the nemesis's, his name is free, and the bot is not the capital's champion (`champion`).
 */
export const nemesisFor = (
  rules: Rules,
  players: readonly Player[],
  role: number,
  champion: boolean,
): { name: string; rank: number } | undefined => {
  const n = rules.nemesis;
  if (
    !n ||
    champion ||
    n.role !== role ||
    !players.some(p => !p.bot) ||
    isSurvival(rules) ||
    players.some(p => p.info.nemesis || p.info.name === n.name)
  ) {
    return undefined;
  }
  const team = smallerTeam(players);
  const foe = isDeathmatch(rules) || !players.some(p => !p.bot && p.info.team === team);
  return foe ? { name: n.name, rank: Math.min(RANK_MAX, Math.max(1, n.rank)) } : undefined;
};
