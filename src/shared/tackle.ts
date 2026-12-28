// The tackle, the host's rule: a dash or a slide into an enemy carrier. These are the two tests;
// the room asks them of the tackler's input, against the carriers as the tackler drew them
// (rewind), and applies the result with `stumble()` (physics.ts) and `Room.drop()`.
// The bump is the same blow on an enemy with no flag (2026-12-11, the user: the bump): he
// staggers with his hands stopped (`bump`), and the charger is braked (`brake()`). The host
// decides it; the charger's client brakes on the enemies as it drew them (play/predict.ts).
import {
  BUMP_COOLDOWN,
  BUMP_SPEED,
  DASH_COOLDOWN,
  DASH_TICKS,
  TACKLE_REACH,
} from './constants/movement';
import { GLORY_ARC, GLORY_HP, GLORY_REACH } from './constants/health';
import { PLAYER_H, PLAYER_R } from './constants/core';
import { forward, heightOf } from './physics';
import { overhead } from './physics/state';
import { f32 } from './physics/maths';
import { MODE } from './types';
import type { PlayerState } from './types';
import { hidden } from './world';
import type { World } from './world';

/** Whether the player's body is a weapon: in a slide, or in the burst of a dash. */
export const tackling = (p: PlayerState): boolean =>
  p.mode === MODE.SLIDE || p.dash > DASH_COOLDOWN - DASH_TICKS;

/**
 * Whether `p` may bump an enemy now: in a dash's burst or a slide, up, in no lock, not seated, and
 * BUMP_COOLDOWN past his last bump. Not for a xeno: its dash pounces (pouncing()).
 */
export const ramming = (p: PlayerState): boolean =>
  tackling(p) && !p.down && !p.lock && p.mode !== MODE.RIDE && !(p.ram ?? 0);

/**
 * Whether the enemy `q`, as the charger drew him, takes a bump: up, in no lock (a glory kill, an
 * execution, a saber lock), not seated, with no flag (that one is tackled) and not already
 * stumbling (a tackle, a shock, a hook or a bump runs its course).
 */
export const bumpable = (q: PlayerState): boolean =>
  !q.down && !q.lock && q.mode !== MODE.RIDE && !q.laden && !q.stun;

/**
 * The charger's side of a bump: the dash's burst ends, his speed on the floor plane drops to
 * BUMP_SPEED at most, and he waits BUMP_COOLDOWN to bump again. The host and the charger's
 * prediction both call it after his step, so both see the same float32 state.
 */
export const brake = (p: PlayerState): void => {
  p.dash = Math.min(p.dash, DASH_COOLDOWN - DASH_TICKS);
  const v = Math.hypot(p.vx, p.vz);
  if (v > BUMP_SPEED) {
    [p.vx, p.vz] = [f32((p.vx * BUMP_SPEED) / v), f32((p.vz * BUMP_SPEED) / v)];
  }
  p.ram = BUMP_COOLDOWN;
};

/**
 * Whether a xeno is in the strike of its pounce: the burst of a dash. Only for a xeno:
 * another's dash runs through an enemy.
 */
export const pouncing = (p: PlayerState): boolean => p.dash > DASH_COOLDOWN - DASH_TICKS;

/**
 * Whether the cylinders of `a` and `b` overlap, with TACKLE_REACH of reach on top: closer than
 * two radii and the reach on the floor plane, and their heights (low in a slide) overlap.
 */
export const reaches = (a: PlayerState, b: PlayerState): boolean =>
  Math.hypot(a.x - b.x, a.z - b.z) < 2 * PLAYER_R + TACKLE_REACH &&
  a.y < b.y + heightOf(b) &&
  b.y < a.y + heightOf(a);

/**
 * The enemy `me` would glory kill with E (room.ts feast()), of `foes` as it sees them: the nearest
 * one up, in no lock and not seated, within GLORY_REACH on the floor plane, a body's height above or
 * below and GLORY_ARC of its look. An execution, the katana's or the fists' (`w` undefined), with
 * GLORY_HP health or less; the xeno's in sight through the world `w`, at any health (the user,
 * 2026-11-16). Never a survival crawler: too small for the moves, it bursts (the user, 2026-12-13).
 */
export const glory = (
  me: PlayerState,
  foes: readonly PlayerState[],
  w?: World,
): PlayerState | undefined => {
  // Nobody is taken off a ceiling, nor from one (physics/ceiling.ts).
  if (overhead(me)) {
    return undefined;
  }
  const [fx, fz] = forward(me.yaw);
  let best: PlayerState | undefined;
  let near = GLORY_REACH;
  for (const f of foes) {
    const [dx, dz] = [f.x - me.x, f.z - me.z];
    const d = Math.hypot(dx, dz);
    const facing = d < 1e-3 || Math.acos(Math.min(1, (dx * fx + dz * fz) / d)) <= GLORY_ARC;
    if (
      !f.down &&
      !f.lock &&
      !f.crawler &&
      f.mode !== MODE.RIDE &&
      !overhead(f) &&
      (w ? !hidden(w, [me.x, me.y + 1.3, me.z], [f.x, f.y + 1.3, f.z]) : f.hp <= GLORY_HP) &&
      d <= near &&
      Math.abs(f.y - me.y) < PLAYER_H &&
      facing
    ) {
      [best, near] = [f, d];
    }
  }
  return best;
};
