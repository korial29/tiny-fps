// The caves (docs/CAVES.md; the user, 2026-12-28): the room's rules of the conquest's first level, one human
// of his faction's class up out of the caves the Dictator exiled him to.
import { CAVES_FIELD, CAVES_MAP, CAVES_SKILL } from '../../shared/caves/data';
import { XP, XP_RANKS } from '../../shared/rank/data';
import type { Rules } from '../../shared/types';
import type { Conquest } from './types';

/** A conquest just begun, its caves still to climb out of. */
export const exile = (c: Conquest): Conquest => ({ ...c, jailed: true });

/** The conquest once he is out: its turn, its streak and its stars as they were. */
export const freed = ({ jailed: _, ...c }: Conquest): Conquest => c;

/**
 * What the caves' win adds to a profile of `xp` (docs/CAVES.md): enough to reach rank 2, or a
 * won match's when he is there already.
 */
export const escapeXp = (xp: number): number =>
  xp < XP_RANKS[1] ? XP_RANKS[1] - xp : XP.MATCH + XP.WIN;

/** `part`: the one it starts at (caves/types.ts PART), the dev URL's; the pit without. */
export const escapeRules = (part = 0): Partial<Rules> => ({
  map: CAVES_MAP,
  lockMap: true,
  mode: 'survival',
  escape: true,
  ranked: true,
  botSkill: CAVES_SKILL,
  maxPlayers: CAVES_FIELD,
  ...(part ? { escapeStep: part } : {}),
});
