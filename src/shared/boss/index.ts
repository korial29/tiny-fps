// The bosses (kinds.ts): the Jarl, chief of the Krigare (docs/JARL.md, jarl/), the Dreadnought, the Terrans'
// machine (docs/DREADNOUGHT.md, dread/), Kazehime, the Hyoko's goddess of the wind (docs/KAZEHIME.md, kaze/), and the Dictator, the conquest's final boss (mode 'boss', the user, 2026-12-19). Red, the player and
// his bots, fight him and his guards (blue, bots all). Phase 1: he watches from his throne, out of
// reach, while his guards come in three waves; phase 2: he comes down and fights with the saber;
// phase 3: he levitates and calls lightning; phase 4: a shell of stones round him, he throws balls of energy.
// Each of the last three has its bar of health; empty, he is executed, or rises (docs/BOSS.md). Red
// wins when he dies on the last one, he when the clock does. The cheap part the client reads too.
import { modeOf } from '../mode';
import type { Rules } from '../types';
import type { WorldDef } from '../world';
import { BARS, LAIRS, PHASE } from './data';
import type { Lair, Seat } from './data';
import { DREAD_LAIRS } from './dread/data';
import { JARL_LAIRS } from './jarl/data';
import { KAZE_LAIRS } from './kaze/data';
import type { BossKind } from './kinds';

export const isBoss = (rules: Pick<Rules, 'mode'>): boolean => modeOf(rules.mode) === 'boss';

/** The whole of the bar of `phase` (BARS): on his throne, the saber's, still untouched. */
export const barOf = (phase: number): number => BARS[phase] ?? BARS[PHASE.SABER];

/** Each boss's places by map key. */
const PLACES: Readonly<Record<BossKind, Readonly<Record<string, Lair>>>> = {
  dictator: LAIRS,
  jarl: JARL_LAIRS,
  dreadnought: DREAD_LAIRS,
  kazehime: KAZE_LAIRS,
};

/**
 * The places of the boss `kind` on the map `key` (PLACES), else, on a map with none yet, his team's own
 * points: the throne at blue's flag stand, the arena at red's.
 */
export const lairOf = (
  key: string | undefined,
  def: WorldDef,
  kind: BossKind = 'dictator',
): Lair => {
  const places = PLACES[kind];
  if (key !== undefined && Object.hasOwn(places, key)) {
    return places[key];
  }
  const [red, blue] = def.teams;
  const seat = ([x, y, z]: readonly number[], yaw: number): Seat => [x, y, z, yaw];
  return {
    throne: seat(blue.base, Math.PI),
    arena: seat(red.base, Math.PI),
  };
};
