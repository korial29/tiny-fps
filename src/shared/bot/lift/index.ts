// A bot's lift beside a teammate at the wheel (data.ts): on foot it walks to a car of its team
// that goes its way, takes seat 1 and fights from it; it gets out near its goal, when the car turns
// from it, stops or loses its driver. Pure, no DOM, no Node API: its own memory and the tick alone.
import type { Vec3 } from '../../nav';
import { nearby } from '../../rover/seats';
import { KEY, NOBODY } from '../../types';
import type { PlayerState, Rover } from '../../types';
import { roadOf } from '../../valet';
import type { World } from '../../world';
import { flat, toward, turn } from '../geometry';
import type { Intent } from '../types';
import { LIFT } from './data';

const speedOf = (car: Rover): number => Math.hypot(car.vx, car.vz);

/** Where the car goes: along its speed when it moves, else the way its nose points. */
export const headingOf = (car: Rover): number =>
  speedOf(car) > LIFT.SLOW ? toward(0, 0, car.vx, car.vz) : car.yaw;

/** The turn from the car's heading to `goal`, unsigned. */
const offOf = (car: Rover, goal: Vec3): number =>
  Math.abs(turn(headingOf(car), toward(car.x, car.z, goal[0], goal[2])));

/** The bot's memory of a lift. */
export class Lift {
  /** Where it walks to on the ground to get in, for its own way finding; none when it is not. */
  public board: Vec3 | undefined;
  /** Whether it sat in seat 1 last tick. */
  public seated = false;
  private walked = 0;
  /** The first tick it looks for a lift again. */
  private next = 0;
  /** Seated: the car's nearest to its goal yet, and the ticks it has headed away or stood still. */
  private best = Infinity;
  private away = 0;
  private still = 0;

  /**
   * Whether it wants this car now, on foot (`car` the room's: a mate at its wheel, seat 1 free, close
   * by): its way is long, the car is nearer than half of it, slow enough to catch, and goes toward
   * `goal`, or has a road of the world (WorldDef.drives) that ends near it. Looked at once a THINK,
   * then kept for the walk to the car.
   */
  public wants(p: PlayerState, car: Rover | undefined, goal: Vec3, w: World, t: number): boolean {
    if (this.board) {
      if (car && t - this.walked < LIFT.WALK) {
        return true;
      }
      [this.board, this.next] = [undefined, t + LIFT.PAUSE];
      return false;
    }
    if (!car || !p.ground || t < this.next) {
      return false;
    }
    this.next = t + LIFT.THINK;
    const far = flat(p.x, p.z, goal[0], goal[2]);
    if (
      far < LIFT.LONG ||
      speedOf(car) > LIFT.CATCH ||
      flat(p.x, p.z, car.x, car.z) > far * 0.5 ||
      (offOf(car, goal) > LIFT.CONE && !roadOf(w, car, goal))
    ) {
      return false;
    }
    [this.walked, this.board] = [t, [car.x, car.y, car.z]];
    return true;
  }

  /** On foot toward `car`: walks to it, then presses USE beside it (the room gives seat 1). */
  public approach(p: PlayerState, car: Rover, t: number): Intent | undefined {
    if (nearby(car, p)) {
      return { keys: t & 1 ? KEY.USE : 0, yaw: toward(p.x, p.z, car.x, car.z), pitch: 0 };
    }
    this.board = [car.x, car.y, car.z];
    return undefined;
  }

  /**
   * One tick in seat 1 of `car`: whether it gets out now. Near its goal; the driver gone or the car
   * a wreck; the car heading away from the goal for AWAY ticks, or LOSE metres past its nearest;
   * stood still for STILL ticks.
   */
  public ride(car: Rover, goal: Vec3): boolean {
    if (!this.seated) {
      [this.seated, this.board, this.best, this.away, this.still] = [
        true,
        undefined,
        Infinity,
        0,
        0,
      ];
    }
    const d = flat(car.x, car.z, goal[0], goal[2]);
    this.best = Math.min(this.best, d);
    const speed = speedOf(car);
    this.away = speed > LIFT.SLOW && offOf(car, goal) > LIFT.AWAY_CONE ? this.away + 1 : 0;
    this.still = speed < LIFT.SLOW ? this.still + 1 : 0;
    return (
      car.driver === NOBODY ||
      !!car.wreck ||
      d < LIFT.END ||
      d > this.best + LIFT.LOSE ||
      this.away > LIFT.AWAY ||
      this.still > LIFT.STILL
    );
  }

  /** Off its seat this tick (out, down, the car gone): true once, and no lift for a PAUSE. */
  public left(t: number): boolean {
    if (!this.seated) {
      return false;
    }
    [this.seated, this.next] = [false, t + LIFT.PAUSE];
    return true;
  }
}
