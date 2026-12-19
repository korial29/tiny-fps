// A role's class in the rank tables (shared/rank/data.ts UNLOCKS): the rank panel's weapons and
// the paper doll's armour (hud/inventory/slots.ts) are each class's.
import type { UNLOCKS } from '../../shared/rank/data';
import { ROLE } from '../../shared/kit';

/** The class whose weapons a role unlocks: the astronaut is the marine's class on the moon. */
export const classKey = (role: number): keyof typeof UNLOCKS =>
  role == ROLE.NINJA
    ? 'ninja'
    : role == ROLE.HUNTER
      ? 'hunter'
      : role == ROLE.XENO
        ? 'xeno'
        : 'marine';
