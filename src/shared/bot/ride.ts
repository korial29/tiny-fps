// A bot's rides in a rover (valet.ts), over its goals (goal.ts): at the wheel of a free car along
// its own way.
import type { Vec3 } from '../nav';
import { MODE } from '../types';
import type { PlayerState } from '../types';
import { driver, roadOf } from '../valet';
import { BotGoal } from './goal';
import type { Intent, Sight } from './types';

export class BotRide extends BotGoal {
  /**
   * Its rides (valet.ts): to a free rover on a long way, at its wheel along its own way, out where
   * the way turns to a leg. None when it is on foot and goes its way.
   */
  protected ride(s: Sight, p: PlayerState, goal: Vec3, t: number): Intent | undefined {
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
    return undefined;
  }
}
