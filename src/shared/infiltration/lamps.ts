// A watchtower's searchlight on the host (docs/INFILTRATION.md): its pool goes back and forth along
// its sweep, hunts round the last place seen in an alarm, stays where it is once its sentry is dead, and is
// out for good once shot. It knows the player by that place alone.
import { forward } from '../physics';
import { unseen } from '../ninja/clouds';
import {
  LAMP_HUNT,
  LAMP_LAG,
  LAMP_PACE,
  LAMP_PAUSE,
  LAMP_R,
  LAMP_REST,
  LAMP_RINGS,
  LAMP_START,
  SEARCH_TURN,
} from './data';
import { TICK_HZ } from '../constants/core';
import { POOL_STEPS, inBeam } from './pools';
import type { Scene } from './senses';
import type { LampState, Searchlight, Vec3 } from './types';

/** A place as the wire has it: the host judges by what the page draws. */
const wired = (v: Vec3): Vec3 => v.map(c => Math.round(c * POOL_STEPS) / POOL_STEPS) as Vec3;

export class Lamp {
  public readonly def: Searchlight;
  public lit = true;
  /** The pool's middle. */
  private at: Vec3;
  /** Its last places, a tick each, the oldest first: the page draws it LAMP_LAG late. */
  private trail: Vec3[];
  /** The point of the sweep it goes to, which way along it, and the ticks it still rests. */
  private k = 0;
  private way = 1;
  private rest = 0;
  /** The place it hunts round, and the points of it done. */
  private round?: Vec3;
  private n = 0;
  /** Its place among the lamps: each hunts on its own side. */
  private readonly side: number;

  public constructor(def: Searchlight, side: number) {
    [this.def, this.side] = [def, side];
    this.at = [...def.sweep[0]];
    this.trail = [wired(this.at)];
  }

  /** Goes on by `m` metres toward `to`: true once there. */
  private go(to: Vec3, m: number): boolean {
    const d = to.map((c, i) => c - this.at[i]);
    const l = Math.hypot(...d);
    const s = l > m ? m / l : 1;
    this.at = this.at.map((c, i) => c + d[i] * s) as Vec3;
    return s === 1;
  }

  /** A tick of a sentry at his lamp: along the sweep, or round `place` in an alarm, clear of the player's `start`. */
  private turn(place: Vec3 | undefined, start: readonly number[]): void {
    const { sweep, r } = this.def;
    if (place) {
      if (!this.round || Math.hypot(...place.map((c, i) => c - this.round![i])) > 0.01) {
        [this.round, this.n, this.rest] = [place, 0, 0];
      }
      const [fx, fz] = forward((this.n + this.side) * SEARCH_TURN);
      const ring = LAMP_RINGS[this.n % LAMP_RINGS.length];
      if (this.rest > 0) {
        this.rest--;
      } else if (
        this.go([place[0] + fx * ring, place[1], place[2] + fz * ring], LAMP_HUNT / TICK_HZ)
      ) {
        [this.n, this.rest] = [this.n + 1, LAMP_REST];
      }
      const [dx, dz] = [this.at[0] - start[0], this.at[2] - start[2]];
      const [d, clear] = [Math.hypot(dx, dz), r + LAMP_START];
      if (d < clear) {
        // Round the start, on the side it came from.
        const [ux, uz] = d > 1e-3 ? [dx / d, dz / d] : [0, -1];
        [this.at[0], this.at[2]] = [start[0] + ux * clear, start[2] + uz * clear];
      }
      return;
    }
    if (this.round) {
      [this.round, this.rest] = [undefined, 0];
    }
    if (this.rest > 0) {
      this.rest--;
    } else if (this.go(sweep[this.k], LAMP_PACE / TICK_HZ) && sweep.length > 1) {
      if (this.k + this.way < 0 || this.k + this.way >= sweep.length) {
        this.way = -this.way;
        this.rest = LAMP_PAUSE;
      }
      this.k += this.way;
    }
  }

  /** One tick: `held` by a sentry on his feet; `place` the last place seen, in an alarm. */
  public tick(held: boolean, place: Vec3 | undefined, start: readonly number[]): void {
    if (held && this.lit) {
      this.turn(place, start);
    }
    this.trail.push(wired(this.at));
    if (this.trail.length > LAMP_LAG + 1) {
      this.trail.shift();
    }
  }

  /** Whether the lamp lights who has his feet at `feet`: in the beam as his page draws it, with nothing between the lamp and his `body`. */
  public lights(s: Scene, feet: Vec3, body: Vec3): boolean {
    const { at, r } = this.def;
    if (!this.lit || !inBeam(at, this.trail[0], r, feet)) {
      return false;
    }
    const d = body.map((c, i) => c - at[i]);
    const l = Math.hypot(...d);
    // From the lamp's rim: its housing is no shade.
    return l <= LAMP_R || !unseen(s, at.map((c, i) => c + (d[i] / l) * LAMP_R) as Vec3, body, true);
  }

  /** Whether a shot that went from `a` to `b` met the lamp's head. */
  public met(a: Vec3, b: Vec3): boolean {
    const { at } = this.def;
    const d = b.map((c, i) => c - a[i]);
    const l2 = d.reduce((n, c) => n + c * c, 0);
    const t = l2 ? d.reduce((n, c, i) => n + c * (at[i] - a[i]), 0) / l2 : 0;
    const k = Math.max(0, Math.min(1, t));
    return Math.hypot(...a.map((c, i) => c + d[i] * k - at[i])) <= LAMP_R;
  }

  public wire(): LampState {
    const [x, y, z] = wired(this.at);
    return { x, y, z, lit: this.lit };
  }
}
