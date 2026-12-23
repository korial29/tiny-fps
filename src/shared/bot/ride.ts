// A bot's rides in a rover (valet.ts), over its goals (goal.ts): at the wheel of a free car along
// its own way, or in seat 1 beside a mate at the wheel (bot/lift/).
import type { Vec3 } from '../nav';
import { norm } from '../physics';
import { KEY, MODE } from '../types';
import type { PlayerState, Rover } from '../types';
import { driver, roadOf } from '../valet';
import { WALK_TURN } from './constants';
import { turn } from './geometry';
import { BotGoal } from './goal';
import { headingOf } from './lift';
import { LIFT } from './lift/data';
import type { Intent, Sight } from './types';

const { FORWARD, BACK, LEFT, RIGHT, JUMP, SPRINT, DASH, CROUCH, USE } = KEY;
/** The keys a seated body has no use for: it neither walks nor steers, and USE would get it out. */
const MOVES = FORWARD | BACK | LEFT | RIGHT | JUMP | SPRINT | DASH | CROUCH | USE;

export class BotRide extends BotGoal {
  /**
   * Its rides (valet.ts): to a free rover on a long way, at its wheel along its own way, out where
   * the way turns to a leg. In seat 1 of a mate's car (bot/lift/), or on its way to one. None when
   * it is on foot and goes its way.
   */
  protected ride(s: Sight, p: PlayerState, goal: Vec3, t: number): Intent | undefined {
    // Under an order on foot (a hero who drove by hand, then Tab), out of the seat first.
    if (p.mode === MODE.RIDE && s.order && !s.order.seated) {
      return { keys: t & 1 ? USE : 0, yaw: this.look, pitch: 0 };
    }
    if (p.mode === MODE.RIDE && s.lift?.rider === this.id) {
      return this.passenger(s, s.lift, goal, t);
    }
    if (this.lift.left(t)) {
      // Out of the mate's car: a new way from where it lands.
      this.goal = undefined;
    }
    if (driver(p, s.car, this.id)) {
      if (!this.riding) {
        // The way it was on led to the car: a new one, to where it goes.
        this.riding = true;
        this.plan(s.world, p, goal);
        // Of several roads there, one drawn for this ride (the user, 2026-12-19).
        this.valet.start(
          t,
          roadOf(s.world, s.car, goal, () => this.rnd()),
        );
      }
      const way: Vec3[] = [];
      for (const st of this.steps.slice(this.step)) {
        if (st.leg) {
          break;
        }
        way.push(st.to);
      }
      const e = this.valet.drive(s.car, way.length ? way : [goal], s.world, t);
      this.look = this.aim = e.yaw;
      this.why = 'car';
      return e;
    }
    if (this.riding) {
      // Out of the car: a new way from where it stands.
      [this.riding, this.goal] = [false, undefined];
    }
    if (
      p.mode !== MODE.RIDE &&
      !this.lift.board &&
      this.why !== 'flag home' &&
      // Not on an errand to the station: Landfall's bunker is down a forest path no car takes.
      this.why !== 'station' &&
      this.foe < 0 &&
      // Where the world has roads for its cars (Landfall), a car only for a goal at a road's end:
      // its way on foot goes where no car does. Once on its way to the car, it keeps to it.
      (!!this.valet.board || !s.world.def.drives || (!!s.car && !!roadOf(s.world, s.car, goal))) &&
      this.valet.wants(p, s.car, goal, t, this.persona.ride, () => this.rnd())
    ) {
      return s.car ? this.valet.approach(p, s.car, t) : undefined;
    }
    // A lift beside a mate at the wheel, a flag's carrier too: the car takes him home.
    if (
      p.mode !== MODE.RIDE &&
      !this.valet.board &&
      this.why !== 'station' &&
      this.foe < 0 &&
      this.lift.wants(p, s.lift, goal, s.world, t)
    ) {
      return s.lift ? this.lift.approach(p, s.lift, t) : undefined;
    }
    return undefined;
  }

  /**
   * A tick in seat 1 of `car` (to its driver's orders, Order.seated, never out of it): out (USE) when the lift is over (Lift.ride()); else its own gun at
   * the foe it sees, never the wheel; with none, its look sweeps round the car's nose.
   */
  private passenger(s: Sight, car: Rover, goal: Vec3, t: number): Intent {
    this.why = 'lift';
    this.goal = undefined;
    if (!s.order?.seated && this.lift.ride(car, goal)) {
      this.pitch = 0;
      return { keys: t & 1 ? USE : 0, yaw: this.look, pitch: 0 };
    }
    const f = this.fight(s, true, true);
    if (f) {
      this.look = this.aim;
      return { keys: f.keys & ~MOVES, yaw: norm(this.aim + this.flinch), pitch: this.pitch };
    }
    this.pitch = 0;
    const watch = headingOf(car) + LIFT.WATCH * Math.sin(this.ticks / 90 + this.id);
    const off = turn(this.look, watch);
    this.look = this.aim = norm(this.look + Math.max(-WALK_TURN, Math.min(WALK_TURN, off)));
    return { keys: 0, yaw: this.look, pitch: 0 };
  }
}
