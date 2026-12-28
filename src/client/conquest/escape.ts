// The escape (docs/ESCAPE.md; the user, 2026-12-28): the room's rules of the conquest's first level, one
// human of his faction's class out of the Dictator's jails.
import { ESCAPE_FIELD, ESCAPE_MAP, ESCAPE_SKILL } from '../../shared/escape/data';
import type { Rules } from '../../shared/types';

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
