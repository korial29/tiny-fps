// Who gets an escort and what it is called. The room brings it in and out (room/escort.ts), the
// bot follows its owner (bot/follow.ts).
import { ESCORT_RANK } from '../rank/data';
import { hasPerk } from '../perks';
import type { PlayerInfo, Rules } from '../types';
import { OWNER_CHARS, SUFFIX } from './data';

/**
 * Whether the room's officers get an escort: in the conquest's matches alone, whatever their mode
 * (Rules.ranked; the user, 2026-12-16: not in plain survival, capture the flag or deathmatch), but
 * the infiltration, where the player is alone (the user, 2026-12-28), and the uprising, as well.
 */
export const escortsOn = (rules: Pick<Rules, 'ranked' | 'infiltration' | 'uprising'>): boolean =>
  !!rules.ranked && !rules.infiltration && !rules.uprising;

/**
 * Whether this player is owed an escort in a room with these rules: a human of ESCORT_RANK or more,
 * or of any rank with tranquility's region bonus (perks/data.ts; the user, 2026-12-18).
 */
export const owed = (
  rules: Pick<Rules, 'ranked' | 'infiltration' | 'uprising'>,
  info: PlayerInfo,
): boolean =>
  escortsOn(rules) &&
  !info.bot &&
  ((info.rank ?? 1) >= ESCORT_RANK || hasPerk(info.perks, 'tranquility'));

/** The escort's name, after its owner's: "Ludovic's escort". */
export const escortName = (owner: string): string =>
  `${Array.from(owner).slice(0, OWNER_CHARS).join('').trim()}${SUFFIX}`;
