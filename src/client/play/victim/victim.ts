// The view of a glory kill's victim (the user, 2026-12-12: friends online were glory killed and never
// saw by whom; then: not in his own eyes). Every glory kill he suffers, a xeno's feast, a
// katana's or fists' execution, a crawler's latch, takes his camera out of his eyes to the kill
// camera (killcam.ts), the two of them seen from the side for its whole length, then gives it back
// to the down view. One path for all of them. Pure, no DOM.
import { EXEC } from '../../../shared/constants/health';
import type { PlayerState } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import { KILLCAM } from '../killcam';

/**
 * The one killing `me` in a glory kill among `others`, if any: the two locked together and `me`
 * not the killer. `beast` tells a xeno's side (its feast and a crawler's latch are on one
 * who is not); an execution says who is who (EXEC). A saber lock is no glory kill.
 */
export const killerOf = (
  me: PlayerState | undefined,
  others: readonly PlayerState[],
  beast: (id: number) => boolean,
): PlayerState | undefined => {
  if (!me?.lock || me.down) {
    return undefined;
  }
  const foe = others.find(q => q.id === me.foe);
  if (!foe?.lock || foe.foe !== me.id) {
    return undefined;
  }
  if (me.exec === EXEC.VICTIM) {
    return foe;
  }
  return !me.exec && beast(foe.id) && !beast(me.id) ? foe : undefined;
};

/**
 * The kill camera's shot of a glory kill `me` suffers (killcam.ts frame()): the killer's feet and
 * his, and the killer's look, which the camera starts from the side of. None when there is no
 * killer: the camera goes back to his eyes, and the down view takes over.
 */
export const victimShot = (
  me: PlayerState | undefined,
  killer: PlayerState | undefined,
): { pair: [Vec3, Vec3]; yaw: number } | undefined =>
  me && killer
    ? {
        pair: [
          [killer.x, killer.y, killer.z],
          [me.x, me.y, me.z],
        ],
        yaw: killer.yaw,
      }
    : undefined;

/**
 * The same shot, frame after frame, held KILLCAM.HOLD past a kill whose fall belongs to it: that of
 * the fists' move (glory/), whose foe goes down from the pose he was in. `falls` tells one.
 */
export const createSuffering = (falls: (killer: PlayerState, me: PlayerState) => boolean) => {
  let shot: ReturnType<typeof victimShot>;
  /** Seconds left of it once he is down. */
  let left = 0;
  return (me: PlayerState | undefined, killer: PlayerState | undefined, dt: number) => {
    if (me && killer) {
      left = falls(killer, me) ? KILLCAM.HOLD : 0;
      shot = victimShot(me, killer);
    } else {
      left = me?.down ? left - dt : 0;
    }
    return killer || left > 0 ? shot : undefined;
  };
};

/**
 * The way the victim's face turns in a kill on his head (a crawler's latch): to his killer's feet,
 * which hold on LATCH_NEAR before his face (shared/survival/crawler/latch.ts) and his body turns
 * to as a feast's prey does; his own look when the two stand on one spot.
 */
export const faceYaw = (pair: [Vec3, Vec3], look: number): number => {
  const [dx, dz] = [pair[0][0] - pair[1][0], pair[0][2] - pair[1][2]];
  return Math.hypot(dx, dz) > 0.1 ? Math.atan2(-dx, -dz) : look;
};
