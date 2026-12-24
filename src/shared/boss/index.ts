// The Dictator, the conquest's final boss (mode 'boss', the user, 2026-12-19). Red, the player and
// his bots, fight him and his guards (blue, bots all). Phase 1: he watches from his throne, out of
// reach, while his guards come in three waves; phase 2: he comes down and fights with the saber;
// phase 3: he levitates and calls lightning; phase 4: he falls back to his bunker and fires rockets.
// Each of the last three has its bar of health; empty, he is executed, or rises (docs/BOSS.md). Red
// wins when he dies on the last one, he when the clock does. The cheap part the client reads too.
import { modeOf } from '../mode';
import type { Rules } from '../types';
import type { WorldDef } from '../world';
import { BROKEN_LAST } from './acts';
import { ACT, BARS, LAIRS, PHASE } from './data';
import type { Lair, Seat } from './data';

export const isBoss = (rules: Pick<Rules, 'mode'>): boolean => modeOf(rules.mode) === 'boss';

/** The whole of the bar of `phase` (BARS): on his throne, the saber's, still untouched. */
export const barOf = (phase: number): number => BARS[phase] ?? BARS[PHASE.SABER];

/** Whether an act and its ticks left say he flies out of his bunker, his last bar empty: nobody takes him yet. */
export const flung = (act: number, t: number): boolean => act === ACT.BROKEN && t > BROKEN_LAST;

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
