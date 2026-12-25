// The Dictator's balls of energy against the hall (docs/BOSS.md "SHELL"): the walls, the columns and
// the floor stop a ball, the low cover the wave alone. Worked out on the same steps of a burst's age
// wherever it is asked from, so the room and a client that joined late have the same balls.
import type { Burst } from '../types';
import { ray } from '../world';
import type { World } from '../world';
import { orbsOf } from './orbs';
import type { Orb } from './orbs';

/** Ticks of a ball's way looked at in one ray (0.8 m of it: its curve is straight there). */
const SPAN = 6;
/** A ball stops that far from a wall: over the cover's top (1 m) by what is left. */
const SKIN = 0.1;

/** A burst in the hall. */
export interface Flight {
  burst: Burst;
  /** The age (ticks) at which a wall stops each ball, Infinity while none has. */
  ends: number[];
  /** The age up to which the walls were looked for. */
  seen: number;
  /** The balls at that age, and the list the next step fills: the client flies them each frame, with nothing new made. */
  orbs: Orb[];
  spare: Orb[];
}

export const flight = (b: Burst): Flight => ({ burst: b, ends: [], seen: 0, orbs: [], spare: [] });

/** Finds what stops the balls of `f` up to the age `t` and a little past it, `o` the arena's floor point. */
export const fly = (
  w: World,
  f: Flight,
  t: number,
  o: readonly [number, number, number, ...number[]],
): void => {
  if (!f.seen && !f.orbs.length) {
    orbsOf(f.burst, 0, o, f.orbs);
    f.ends = f.orbs.map(() => Infinity);
  }
  while (f.seen <= t && f.ends.length) {
    const next = orbsOf(f.burst, f.seen + SPAN, o, f.spare);
    next.forEach((q, i) => {
      const p = f.orbs[i];
      const [dx, dy, dz] = [q.x - p.x, q.y - p.y, q.z - p.z];
      const len = Math.hypot(dx, dy, dz);
      if (f.ends[i] < Infinity || len < 1e-6) {
        return;
      }
      const hit = ray(w, [p.x, p.y, p.z], [dx / len, dy / len, dz / len], len, SKIN);
      if (hit < len) {
        f.ends[i] = f.seen + (SPAN * hit) / len;
      }
    });
    [f.spare, f.orbs] = [f.orbs, next];
    f.seen += SPAN;
  }
};

/** Whether a wall has stopped ball `i` of `f` by the age `t` (fly() was called up to it). */
export const stopped = (f: Flight, i: number, t: number): boolean => t >= f.ends[i];
