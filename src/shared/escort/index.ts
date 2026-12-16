// Who gets an escort and what it is called. The room brings it in and out (room/escort.ts), the
// bot follows its owner (bot/follow.ts).
import { ESCORT_RANK } from '../rank/data';
import { isSurvival } from '../survival';
import type { PlayerInfo, Rules } from '../types';
import { OWNER_CHARS, SUFFIX } from './data';

/** Whether the room's officers get an escort: Rules.escorts, on in survival when absent. */
export const escortsOn = (rules: Pick<Rules, 'mode' | 'escorts'>): boolean =>
  rules.escorts ?? isSurvival(rules);

/** Whether this player is owed an escort in a room with these rules: a human of ESCORT_RANK or more. */
export const owed = (rules: Pick<Rules, 'mode' | 'escorts'>, info: PlayerInfo): boolean =>
  escortsOn(rules) && !info.bot && (info.rank ?? 1) >= ESCORT_RANK;

/** The escort's name, after its owner's: "Ludovic's escort". */
export const escortName = (owner: string): string =>
  `${Array.from(owner).slice(0, OWNER_CHARS).join('').trim()}${SUFFIX}`;
