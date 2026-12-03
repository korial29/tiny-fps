// The start of a cut that moves the body (gun.ts's step() runs it as a cut starts).
import { DASH_COOLDOWN } from '../constants/movement';
import { LEAP_SPEED, LUNGE_SPEED } from '../constants/blade';
import { forward } from '../physics';
import { CUT, EV, MODE } from '../types';
import type { PlayerState } from '../types';

/**
 * The start of a cut that moves the body, from a floor only: the lunge throws him along the look at
 * LUNGE_SPEED for the burst of a dash, and spends the dash; the leap jumps him LEAP_SPEED up.
 */
export const launch = (p: PlayerState): void => {
  if (p.mode !== MODE.GROUND) {
    return;
  }
  if (p.cut === CUT.LUNGE) {
    const [fx, fz] = forward(p.yaw);
    p.vx = fx * LUNGE_SPEED;
    p.vz = fz * LUNGE_SPEED;
    p.dash = DASH_COOLDOWN;
    p.ev |= EV.DASH;
  } else if (p.cut === CUT.LEAP) {
    p.vy = LEAP_SPEED;
    p.ev |= EV.JUMP;
  }
};
