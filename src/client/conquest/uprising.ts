// The insurgent city (docs/UPRISING.md; the user, 2027-01-01): the room's rules of its match, one human of the
// conquest's faction against its rebels. Played from the dev URL alone for now: no draw of the conquest gives it.
import type { Rules } from '../../shared/types';
import { REVOLT_MAP } from '../../shared/uprising/data';
import { FACTIONS, FIELD } from './data';
import { spreadOf } from './state';
import type { Conquest } from './types';

export const uprisingRules = (c: Conquest): Partial<Rules> => ({
  map: REVOLT_MAP,
  lockMap: true,
  mode: 'assassination',
  uprising: true,
  // The player, the leader and nine rebels (uprising/data.ts REBELS).
  maxPlayers: FIELD,
  botSkill: c.skill,
  // Every faction's fighters rise together.
  botRoles: { foes: [...FACTIONS] },
  ranked: true,
  botRankSpread: spreadOf(c),
});
