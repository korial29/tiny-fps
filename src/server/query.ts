import { RULES } from '../shared/constants/core';
import { mapKey } from '../shared/maps';
import { modeOf } from '../shared/mode';
import type { Rules } from '../shared/types';

/**
 * Lets the creator's URL query (`?map=landfall&mode=survival&bots=6&botSkill=5`) set a room's
 * map, mode, bots and bot skill over `base`. Every value is validated: an unknown map plays the
 * default, a mode is ctf unless 'survival', 'deathmatch', 'zone', 'assassination', 'escort', 'boss' or 'assault', bots are clamped to maxPlayers, botSkill to 0..7 (a
 * non-number is dropped). Never sets maxPlayers, the limits or lockMap.
 */
export const queryRules = (base: Partial<Rules>, query: URLSearchParams): Partial<Rules> => {
  const rules = { ...base };
  const map = query.get('map');
  if (map !== null) {
    rules.map = mapKey(map);
  }
  const mode = query.get('mode');
  if (mode !== null) {
    rules.mode = modeOf(mode);
  }
  const num = (key: string): number | undefined => {
    const v = query.get(key);
    return v !== null && v.trim() !== '' && Number.isFinite(Number(v)) ? Number(v) : undefined;
  };
  const bots = num('bots');
  if (bots !== undefined) {
    rules.bots = Math.max(0, Math.min(Math.floor(bots), base.maxPlayers ?? RULES.maxPlayers));
  }
  const skill = num('botSkill');
  if (skill !== undefined) {
    rules.botSkill = Math.max(0, Math.min(Math.round(skill), 7));
  }
  return rules;
};
