// A guard with his halberd (data.ts; the rules shared/halberd/): the keys he presses at a man he
// fights. Pure but for his own rest. No DOM, no Node API.
import { ATTACK, since } from '../../halberd';
import type { PlayerState } from '../../types';
import { BACK, FIRE, FORWARD, HUNT_Y, RIGHT } from '../constants';
import type { Seen } from '../types';
import { APART, BESIDE, CLOSES, FACED, HALT, PAUSE, ROOM, THRUSTS } from './data';

/** The attack for a man `d` metres off, `off` radians aside of the look, if there is one: no thrust when he `closes` in to swing. */
export const pick = (d: number, off: number, closes = false): number | undefined => {
  const far = Math.abs(off);
  if (d < THRUSTS.near || (far > BESIDE.off && d < BESIDE.far)) {
    return far < FACED.swing ? ATTACK.SWING : undefined;
  }
  return !closes && d < THRUSTS.far && far < FACED.thrust ? ATTACK.THRUST : undefined;
};

/** Whether a mate of `me` has only just started an attack. */
export const taken = (me: Seen, others: readonly Seen[]): boolean =>
  others.some(
    ({ id, team, state: q }) =>
      id !== me.id && team === me.team && !!q.halberd && !!q.swing && since(q) < APART,
  );

export class Halberdier {
  /** The tick his rest ends. */
  private rests = 0;
  /** Whether his next attack is one he walks in for (CLOSES). */
  private closes = false;

  /**
   * His keys at tick `t` against `foe`, `d` metres off and `off` radians aside of his look, pressed
   * alone: his feet planted through an attack, so that a step aside or back is one out of it.
   * `ready`: he has seen him long enough to react. `clear`: whether the way ahead (or behind) is
   * open. Undefined: the way to him is not straight, he goes on by his path.
   */
  public keys(
    me: Seen,
    foe: PlayerState,
    others: readonly Seen[],
    { d, off, t, ready }: { d: number; off: number; t: number; ready: boolean },
    clear: (back: boolean) => boolean,
    rnd: () => number,
  ): number | undefined {
    const p = me.state;
    if (p.swing || p.stun) {
      this.rests = t + PAUSE[0] + Math.floor(rnd() * PAUSE[1]);
      this.closes = rnd() < CLOSES;
      return 0;
    }
    if (Math.abs(foe.y - p.y) > HUNT_Y) {
      return undefined;
    }
    const resting = t < this.rests;
    const attack =
      resting || !ready || foe.stun || taken(me, others) ? undefined : pick(d, off, this.closes);
    if (attack !== undefined) {
      return attack === ATTACK.SWING ? FIRE | RIGHT : FIRE;
    }
    const stop = this.closes && !resting ? THRUSTS.near - HALT.swing : THRUSTS.far - HALT.thrust;
    if (d < stop) {
      return resting && d < ROOM && clear(true) ? BACK : 0;
    }
    return clear(false) ? FORWARD : undefined;
  }
}
