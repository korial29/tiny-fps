// Which combat-ready stance a runner stands in (data.ts), if any.
import { ROLE } from '../../shared/kit';
import type { Choice } from '../../shared/types';
import { isDictator } from '../dictator/state';
import { kindOf } from '../survival/crawler/kin';
import { HUNTER, MARINE, NINJA, XENO } from './data';
import type { Stance } from './data';

const BY_ROLE: Partial<Record<number, Stance>> = {
  [ROLE.MARINE]: MARINE,
  // The same man in a space suit.
  [ROLE.ASTRONAUT]: MARINE,
  [ROLE.NINJA]: NINJA,
  [ROLE.HUNTER]: HUNTER,
  [ROLE.XENO]: XENO,
};

/** The stance of the player `id` as `look`: none for the Dictator, a crawler or a zombie, whose idles are their own. */
export const stanceOf = (id: number, look?: Choice): Stance | undefined =>
  isDictator(id) || kindOf(id) ? undefined : BY_ROLE[look?.role ?? ROLE.MARINE];
