// The Dictator, the conquest's final boss (mode 'boss', the user, 2026-12-19). Red, the player and
// his bots, fight him and his guards (blue, bots all). Phase 1: he watches from his throne, out of
// reach, while his guards come in three waves; phase 2: he comes down and fights with the saber;
// phase 3, under BUNKER_AT of his health, he falls back to his bunker and fires rockets. Red wins
// when his health runs out, he when the clock does. The cheap part the client reads too.
import { modeOf } from '../mode';
import type { Rules } from '../types';
import type { WorldDef } from '../world';
import { BOSS_HP, BUNKER_AT, LAIRS } from './data';
import type { Lair, Seat } from './data';

export const isBoss = (rules: Pick<Rules, 'mode'>): boolean => modeOf(rules.mode) === 'boss';

/** The health at or under which he falls back to his bunker: BUNKER_AT of BOSS_HP. */
export const BUNKER_HP = Math.floor(BOSS_HP * BUNKER_AT);

/**
 * The Dictator's places on the map `key` (LAIRS), else, on a map with none yet, his team's own
 * points: the throne at blue's flag stand, the arena at red's, the bunker at blue's first spawn.
 */
export const lairOf = (key: string | undefined, def: WorldDef): Lair => {
  if (key !== undefined && Object.hasOwn(LAIRS, key)) {
    return LAIRS[key];
  }
  const [red, blue] = def.teams;
  const seat = ([x, y, z]: readonly number[], yaw: number): Seat => [x, y, z, yaw];
  return {
    throne: seat(blue.base, Math.PI),
    arena: seat(red.base, Math.PI),
    bunker: seat(blue.spawns[0], blue.spawns[0][3] ?? Math.PI),
  };
};
