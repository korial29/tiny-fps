// The start of a cut that moves the body (gun.ts's step() runs it as a cut starts).
import { HEAVY_MAX, LEAP_SPEED, LUNGE_SPEED } from '../constants/blade';
import { DASH_COOLDOWN } from '../constants/movement';
import { CLAW_LUNGE } from '../constants/health';
import { f32, forward } from '../physics/maths';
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

/**
 * The xeno's bound as its charged swipe is let go (CLAW_LUNGE, by its `charge`): along the look on
 * the floor plane, from the ground only, and not while it stumbles. It spends no dash and is none,
 * so it pins no one. A body already as fast keeps its own speed: no boost. It is one push, which the
 * floor's friction stops; off an edge it falls with the speed it has left, as from a run.
 */
export const bound = (p: PlayerState): void => {
  const v = CLAW_LUNGE * Math.sqrt(Math.min(p.charge ?? 0, HEAVY_MAX) / HEAVY_MAX);
  if (p.mode !== MODE.GROUND || p.stun > 0 || p.vx * p.vx + p.vz * p.vz >= v * v) {
    return;
  }
  const [fx, fz] = forward(p.yaw);
  // Rounded as move() leaves a speed: the snapshot carries what the host goes on from.
  [p.vx, p.vz] = [f32(fx * v), f32(fz * v)];
};
