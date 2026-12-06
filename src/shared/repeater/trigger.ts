// The triggers of the Hunter's wrist laser, run by gun.ts's step() with it in hand, on the host and
// in the client's prediction alike. No DOM, no Node API.
import {
  REPEATER_COOL,
  REPEATER_HOLD,
  REPEATER_RELOAD,
  REPEATER_REST,
  REPEATER_SALVO,
} from './constants';
import { STRIKE } from '../gun/strike';
import type { Strike } from '../gun/strike';
import { KEY } from '../types';
import type { Input, PlayerState } from '../types';

/**
 * One step with it in hand. A press of FIRE fires a salvo of REPEATER_SALVO, whole even if it is let
 * go; held, the next one follows. Busy hands or the last round end it. SPECIAL launches a rocket, even
 * during a salvo, which it ends.
 */
export const pulse = (p: PlayerState, i: Input, busy: boolean): Strike => {
  if (!busy && i.keys & KEY.SPECIAL && p.shells && !p.loading) {
    p.shells--;
    [p.loading, p.cool, p.burst] = [REPEATER_RELOAD, REPEATER_HOLD, 0];
    [p.power, p.tight] = [1, false];
    p.shots = (p.shots + 1) & 255;
    return STRIKE.ROCKETS;
  }
  if (busy || (p.flak ?? -1) <= 0) {
    p.burst = 0;
    return STRIKE.NONE;
  }
  if (p.cool || !(p.burst || i.keys & KEY.FIRE)) {
    return STRIKE.NONE;
  }
  p.burst = (p.burst || REPEATER_SALVO) - 1;
  p.flak!--;
  p.power = 1;
  p.cool = p.burst ? REPEATER_COOL : REPEATER_REST;
  p.shots = (p.shots + 1) & 255;
  return STRIKE.PULSE;
};
