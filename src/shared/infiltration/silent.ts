// The silent kill (docs/INFILTRATION.md): the glory kill on a guard who has not noticed the player,
// given from behind, takes him whatever his health, for every class. The host (room/hunter.ts
// feast()) and the page's prompt (client/play/hudwire.ts) both ask here.
import { toward, turn } from '../bot/geometry';
import { GLORY_HP } from '../constants/health';
import type { PlayerState } from '../types';
import { BEHIND } from './data';

/** Whether `me` stands behind `foe`. */
export const behind = (
  me: Pick<PlayerState, 'x' | 'z'>,
  foe: Pick<PlayerState, 'x' | 'z' | 'yaw'>,
): boolean => Math.abs(turn(foe.yaw, toward(foe.x, foe.z, me.x, me.z))) > BEHIND;

/**
 * The health at which the glory kill (tackle.ts glory()) weighs `foe` for `me`: GLORY_HP at most for
 * a guard not `aware` taken from behind, his own else. Undefined: he may not be taken, the officer
 * a xeno would eat at any health, as he takes damage as usual.
 */
export const takenAt = (
  me: PlayerState,
  foe: PlayerState,
  officer: boolean,
  aware: boolean,
): number | undefined =>
  officer
    ? foe.hp <= GLORY_HP
      ? foe.hp
      : undefined
    : !aware && behind(me, foe)
      ? Math.min(foe.hp, GLORY_HP)
      : foe.hp;
