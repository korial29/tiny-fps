// The ninja's crossbow's trigger (the user, 2026-12-31), run by gun.ts's step() with it in hand, on
// the host and in the client's prediction alike. No DOM, no Node API.
import { CROSSBOW_COOL, QUARREL } from './constants';
import { STRIKE } from '../gun/strike';
import type { Strike } from '../gun/strike';
import { KEY } from '../types';
import type { Input, PlayerState } from '../types';

/**
 * One step past the reload (gun/trigger.ts swaps its magazine): FIRE held shoots a bolt each
 * CROSSBOW_COOL ticks. SPECIAL is the scope's, the client's alone (play/input.ts).
 */
export const shootBolt = (p: PlayerState, i: Input, busy: boolean): Strike => {
  if (busy || p.reload || p.cool || !((p.rockets ?? 0) > 0) || !(i.keys & KEY.FIRE)) {
    return STRIKE.NONE;
  }
  // One out of the magazine, so one fewer carried.
  p.rockets!--;
  p.flak!--;
  p.power = QUARREL;
  p.cool = CROSSBOW_COOL;
  p.shots = (p.shots + 1) & 255;
  return STRIKE.SHOT;
};
