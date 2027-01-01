import { bossOf } from '../shared/boss/kinds';
import { RULES } from '../shared/constants/core';
import { mapKey } from '../shared/maps';
import { defaultModeOn, modeOf, playsOn } from '../shared/mode';
import { tacticsMap } from '../shared/tactics/maps';
import { seedFrom } from '../shared/tactics/open';
import type { Rules } from '../shared/types';

/**
 * Lets the creator's URL query (`?map=landfall&mode=survival&bots=6&botSkill=5`) set a room's
 * map, mode, bots and bot skill over `base`. Every value is validated: an unknown map plays the
 * default, a mode is ctf (the landing on Landfall when none is given) unless 'survival', 'deathmatch', 'zone', 'assassination', 'escort', 'boss' or 'assault', bots are clamped to maxPlayers, botSkill to 0..7 (a
 * non-number is dropped). `mode=tactics` sets Rules.tactics from `map`, `open` and `seed`.
 * Never sets maxPlayers, the limits or lockMap.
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
  // Who is fought in mode 'boss' (Rules.boss): `boss=jarl`, `boss=dreadnought` or `boss=kazehime`, else the Dictator.
  if (query.has('boss')) {
    rules.boss = bossOf(query.get('boss'));
  }
  // Landfall without a mode plays the landing (the user, 2026-12-19); a mode set by the server's
  // own defaults (MODE) or by the query stays.
  if (rules.mode === undefined && rules.map !== undefined) {
    rules.mode = defaultModeOn(rules.map);
  }
  // A map of some modes alone (the insurgent city) plays its default in any other, tactics but: they have their own maps.
  if (rules.mode !== undefined && rules.mode !== 'tactics' && !playsOn(rules.mode, rules.map)) {
    rules.mode = defaultModeOn(rules.map);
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
  // A tactics match (src/server/tactics.ts): its map, the seed of its open map (`open`, a whole
  // number of 32 bits; absent or anything else, the room draws one) and the AI commanders' draws
  // (`seed`, random when absent or not a number).
  if (rules.mode === 'tactics') {
    // A map tactics are not offered on (an arena) plays Highline.
    rules.map = tacticsMap(rules.map);
    const seedOf = (v: number | undefined) =>
      v === undefined ? undefined : Math.floor(Math.abs(v)) % 2 ** 31;
    const open = seedFrom(num('open'));
    rules.tactics = {
      map: rules.map,
      ...(open === undefined ? {} : { open }),
      seed: seedOf(num('seed')) ?? Math.floor(Math.random() * 2 ** 31),
    };
  }
  return rules;
};
