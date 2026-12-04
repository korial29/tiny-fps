// The trigger of the Hunter's wrist laser, run by gun.ts's step() with it in hand, on the host and
// in the client's prediction alike. No DOM, no Node API.
import { REPEATER_COOL } from './constants';
import { KEY } from '../types';
import type { Input, PlayerState } from '../types';

/** One step with it in hand: true when a shot left, one each REPEATER_COOL ticks while FIRE is held. */
export const pulse = (p: PlayerState, i: Input, busy: boolean): boolean => {
  if (busy || p.cool || !(i.keys & KEY.FIRE) || (p.flak ?? -1) <= 0) {
    return false;
  }
  p.flak!--;
  p.power = 1;
  p.cool = REPEATER_COOL;
  p.shots = (p.shots + 1) & 255;
  return true;
};
