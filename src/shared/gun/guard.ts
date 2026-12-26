// The katana's guard and parry (the user, 2026-12-26). No DOM, no Node API.
import { GUARD_ARC, GUARD_DOWN, GUARD_FULL, GUARD_PARRY, GUARD_REST } from '../constants/blade';
import { forward } from '../physics/maths';
import { KEY } from '../types';
import type { PlayerState } from '../types';

/** Whether the keys ask for the guard: the katana chosen, and KEY.RIFLE with it (the u16 of keys is full; KEY.GUARD). */
export const guardKey = (keys: number): boolean =>
  (keys & (KEY.GUARD | KEY.RAIL | KEY.FISTS)) === KEY.GUARD;

/** Whether `p` holds the katana's guard up. */
export const guarding = (p: Pick<PlayerState, 'wield' | 'guard' | 'swing' | 'down'>): boolean =>
  !!p.wield && !p.swing && !p.down && (p.guard ?? 0) > 0 && p.guard! <= GUARD_FULL;

/** Whether the guard of `p` is so fresh that it parries. */
export const parries = (p: Pick<PlayerState, 'wield' | 'guard' | 'swing' | 'down'>): boolean =>
  guarding(p) && p.guard! <= GUARD_PARRY;

/**
 * One step of the guard of `p`: asked for (`held`) with his hands `free`, it counts up to
 * GUARD_FULL; let go, it rests GUARD_REST ticks, over which it comes up again without the parry, so
 * that a guard tapped again and again does not parry for ever. A cut ends the rest.
 */
export const guard = (p: PlayerState, held: boolean, free: boolean): void => {
  const g = p.guard ?? 0;
  const up = g > 0 && g <= GUARD_FULL;
  if (!free) {
    p.guard = 0;
  } else if (held) {
    p.guard = up ? Math.min(g + 1, GUARD_FULL) : g ? GUARD_FULL : 1;
  } else {
    p.guard = up ? GUARD_DOWN + GUARD_REST : g > GUARD_DOWN + 1 ? g - 1 : 0;
  }
};

/** Whether the guard of `f` is between him and the attacker `p`: up, `p` within GUARD_ARC of his look. */
export const wards = (f: PlayerState, p: Pick<PlayerState, 'x' | 'z'>): boolean => {
  const [dx, dz] = [p.x - f.x, p.z - f.z];
  const [fx, fz] = forward(f.yaw);
  return guarding(f) && fx * dx + fz * dz >= Math.cos(GUARD_ARC) * Math.hypot(dx, dz);
};
