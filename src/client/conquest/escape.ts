// The escape (docs/ESCAPE.md; the user, 2026-12-28): the room's rules of the conquest's first level, one
// human of his faction's class out of the Dictator's jails.
import { ESCAPE_FIELD, ESCAPE_MAP, ESCAPE_SKILL } from '../../shared/escape/data';
import { XP, XP_RANKS } from '../../shared/rank/data';
import type { Rules } from '../../shared/types';
import type { Conquest } from './types';

/** A conquest just begun, its escape still to win. */
export const jail = (c: Conquest): Conquest => ({ ...c, jailed: true });

/** The conquest once the escape is won: its turn, its streak and its stars as they were. */
export const freed = ({ jailed: _, ...c }: Conquest): Conquest => c;

/**
 * What the escape's win adds to a profile of `xp` (docs/ESCAPE.md): enough to reach rank 2, or a
 * won match's when he is there already.
 */
export const escapeXp = (xp: number): number =>
  xp < XP_RANKS[1] ? XP_RANKS[1] - xp : XP.MATCH + XP.WIN;

/** `step`: the one it starts at (escape/types.ts STEP), the dev URL's; the cell without. */
export const escapeRules = (step = 0): Partial<Rules> => ({
  map: ESCAPE_MAP,
  lockMap: true,
  mode: 'assassination',
  infiltration: true,
  escape: true,
  ranked: true,
  botSkill: ESCAPE_SKILL,
  maxPlayers: ESCAPE_FIELD,
  ...(step ? { escapeStep: step } : {}),
});
