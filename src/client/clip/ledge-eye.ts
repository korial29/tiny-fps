// The ledge's way and the first person's eye on it (clip/ledge.ts). The climb's way is read off the
// sim's state (its height, then how far in over the top), so the clip keeps to the 0.3 s climb at
// any frame rate. The eye is drawn just over the top while hanging (the sim's eye is under it),
// looks up and dips with the grab, then rises over the edge with the climb, looking down at the
// hands, and stands. Visual only: the shots and the simulation keep the sim's eye.
import { PLAYER_R } from '../../shared/constants/core';
import { CLIMB_INSET, GRAB_GAP, HANG_H } from '../../shared/constants/movement';
import { TOWARD, eyeHeight } from '../../shared/physics';
import { clamp } from '../../shared/maths/clamp';
import { MODE } from '../../shared/types';
import type { PlayerState } from '../../shared/types';
import { channel } from './clip';
import { CLIMB_U, EYE_CLIMB, EYE_GRAB, EYE_HOLD, EYE_OVER, U_AFTER, U_END } from './ledge';

/** Metres from the body to the wall's face as it hangs. */
export const FACE = PLAYER_R + GRAB_GAP;

/**
 * The climb's way for `p` on the ledge at `lip` (where it hung on x and z, the way to the wall,
 * the top): 0 to CLIMB_U as the feet rise to the top, then to 1 as the body moves in over it.
 */
export const ledgeU = (p: Pick<PlayerState, 'x' | 'y' | 'z'>, lip: readonly number[]): number => {
  const [gx, gz, nx, nz, e] = lip;
  if (p.y < e) {
    return CLIMB_U * clamp((p.y - (e - HANG_H)) / HANG_H);
  }
  const went = (p.x - gx) * nx + (p.z - gz) * nz;
  return CLIMB_U + (1 - CLIMB_U) * clamp(went / (FACE + CLIMB_INSET));
};

/** The eye on a ledge: seconds since the grab, the climb's way, seconds since it ended, the ledge, the eye's share. */
export interface LedgeEye {
  t: number;
  u: number;
  after: number;
  lip: number[];
  hold: number;
  /** Metres up, radians of look up and of roll to the right, added to the eye this frame. */
  dy: number;
  pitch: number;
  roll: number;
}

export const ledgeEye = (): LedgeEye => ({
  t: Infinity,
  u: 0,
  after: -1,
  lip: [0, 0, 0, 0, 0],
  hold: 0,
  dy: 0,
  pitch: 0,
  roll: 0,
});

/** One frame on for the own player `me` (undefined: none), `was` his mode the frame before. */
export const ledgeEyeOn = (l: LedgeEye, me: PlayerState | undefined, was: number, dt: number) => {
  const mode = me?.mode ?? -1;
  if (me && mode == MODE.HANG) {
    if (was != MODE.HANG && was != MODE.CLIMB) {
      [l.t, l.u, l.after] = [0, 0, -1];
    } else {
      l.t += dt;
    }
    const [nx, nz] = TOWARD[me.wall];
    l.lip = [me.x, me.z, nx, nz, me.edge];
  } else if (me && mode == MODE.CLIMB) {
    if (was != MODE.HANG && was != MODE.CLIMB) {
      [l.t, l.u, l.after] = [1, 0, -1];
      const [nx, nz] = TOWARD[me.wall];
      l.lip = [me.x, me.z, nx, nz, me.edge];
    }
    l.t += dt;
    l.u = Math.max(l.u, Math.min(ledgeU(me, l.lip), 1));
  } else if (was == MODE.CLIMB && (mode == MODE.GROUND || mode == MODE.CROUCH) && l.u >= CLIMB_U) {
    [l.after, l.u] = [0, 1];
  } else if (l.after >= 0) {
    l.after += dt;
    l.u = 1 + l.after * U_AFTER;
    if (l.u >= U_END || !(mode == MODE.GROUND || mode == MODE.CROUCH)) {
      l.after = -1;
    }
  }
  const on = mode == MODE.HANG || mode == MODE.CLIMB || l.after >= 0;
  l.hold += (+on - l.hold) * Math.min(1, dt * EYE_HOLD);
  if (!me || l.hold < 1e-3) {
    [l.dy, l.pitch, l.roll] = [0, 0, 0];
    return;
  }
  const hung = mode == MODE.HANG;
  const over = hung ? EYE_OVER + channel(EYE_GRAB, 1, l.t) : channel(EYE_CLIMB, 0, l.u);
  l.dy = l.hold * (l.lip[4] + over - me.y - eyeHeight(me));
  l.pitch = l.hold * (hung ? channel(EYE_GRAB, 0, l.t) : channel(EYE_CLIMB, 1, l.u));
  l.roll = l.hold * (hung ? channel(EYE_GRAB, 2, l.t) : 0);
};
