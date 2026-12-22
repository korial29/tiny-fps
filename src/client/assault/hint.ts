// What E does at one of the landing's guns (issue #961), as the room judges it (room/gun.ts mount()): man a
// free gun of his side within reach; leave the one he holds. The prompt beside the rovers'.
import { gunsOf, holderOf, nearGun } from '../../shared/assault/gun';
import type { AssaultDef } from '../../shared/assault/types';
import { NOBODY } from '../../shared/types';
import type { AssaultState, PlayerState } from '../../shared/types';

export const MAN_ACT = 'man the gun';
export const LEAVE_ACT = 'leave the gun';

/**
 * The prompt for `me` of `team`: MAN_ACT on his feet within reach of a free gun of his side, ''
 * otherwise (down, a `xeno`, who mans none (the user, 2026-12-22), or no gun of his near). Holding one, the caller shows LEAVE_ACT.
 */
export const gunAct = (
  me: Pick<PlayerState, 'x' | 'y' | 'z' | 'down'> | undefined,
  def: AssaultDef,
  a: AssaultState | undefined,
  team: number,
  xeno = false,
): string =>
  me &&
  a &&
  !me.down &&
  !xeno &&
  gunsOf(def).some(
    (g, k) =>
      a.guns[k]?.gunner === NOBODY &&
      holderOf(a.attack, !!a.bunkers[g.of]?.fallen) === team &&
      nearGun(g.gun, me),
  )
    ? MAN_ACT
    : '';
