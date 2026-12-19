// A bot's ride in a rover (the user, 2026-11-26: the bots never used the car on Tranquility): on a
// long way, with a free rover close by, a bot of a driving mind walks to it, gets in, drives along
// its own way (the nodes of its path, up to the first leg of a jump) and gets out where the way
// turns to a leg, ends, or is blocked. It never drives for the sake of it: the way is the flag's.
// Pure, no DOM, no Node API.
import { forward, floorAt, norm } from './physics';
import { nearby } from './rover/seats';
import { KEY, MODE } from './types';
import type { PlayerState, Rover } from './types';
import type { World } from './world';

type Vec3 = [number, number, number];
export type Intent = { keys: number; yaw: number; pitch: number };

const { FORWARD, BACK, USE, SPRINT } = KEY;

/** The ride's numbers: metres. */
export const RIDE = {
  /** The shortest way worth a car, and the farthest car it walks to. */
  LONG: 70,
  NEAR: 25,
  /** The point of its way it steers for is at least this far ahead; it gets out this close to the end of the way. */
  LOOK: 15,
  END: 8,
  /**
   * On a road (WorldDef.drives) it steers for the point this close: a road's turns are tight, as
   * on Landfall's wing, which narrows to its root where the buggy turns in to the gallery's tear.
   */
  ROAD_LOOK: 5,
  /** Metres ahead it looks for a drop, and the fall that stops it. */
  AHEAD: 14,
  DROP: 2.5,
  /** Ticks it walks to a car before it gives up, drives at the longest, and stands still before it gets out. */
  WALK: 300,
  DRIVE: 900,
  STUCK: 40,
  /** Ticks before it thinks of a car again after it got out or gave up. */
  PAUSE: 600,
  /** A road (WorldDef.drives) is taken from a point this close to the car, to a goal this close to its end. */
  ROAD_NEAR: 30,
  ROAD_END: 40,
};

const flat = (ax: number, az: number, bx: number, bz: number) => Math.hypot(bx - ax, bz - az);

/**
 * The road of the world (WorldDef.drives) that takes `car` to `goal`: the rest of it from its point
 * nearest the car, then the goal; none when no road starts near the car and ends near the goal.
 * Of several such roads (a generated Landfall's, one a lane: the user, 2026-12-19, variety), `rnd`
 * (the bot's own dice, so that a match replays) picks one, drawn only when there is a choice;
 * without it, the one passing nearest the car.
 */
export const roadOf = (
  w: World,
  car: Rover,
  goal: Vec3,
  rnd?: () => number,
): Vec3[] | undefined => {
  const ways: { near: number; way: Vec3[] }[] = [];
  for (const road of w.def.drives ?? []) {
    const end = road.at(-1)!;
    if (flat(end[0], end[2], goal[0], goal[2]) > RIDE.ROAD_END) {
      continue;
    }
    let near: number = RIDE.ROAD_NEAR;
    let way: Vec3[] | undefined;
    road.forEach((q, i) => {
      const d = flat(car.x, car.z, q[0], q[2]);
      // Not its last point: what is left of the road is worth the drive.
      if (d < near && i < road.length - 1) {
        [near, way] = [d, [...road.slice(i), goal]];
      }
    });
    if (way) {
      ways.push({ near, way });
    }
  }
  if (ways.length > 1 && rnd) {
    return ways[Math.min(Math.floor(rnd() * ways.length), ways.length - 1)].way;
  }
  // The first of the nearest, as a single pass over the roads found it.
  return ways.reduce<(typeof ways)[number] | undefined>(
    (best, o) => (!best || o.near < best.near ? o : best),
    undefined,
  )?.way;
};
const toward = (x0: number, z0: number, x1: number, z1: number) =>
  norm(Math.atan2(-(x1 - x0), -(z1 - z0)));

/** The bot's memory of a ride. */
export class Valet {
  /** Where it walks to on the ground to board, for its own way finding; none when it is not boarding. */
  public board: Vec3 | undefined;
  private since = 0;
  private idle = 0;
  private index = 0;
  private asleep = -RIDE.PAUSE;
  private walked = 0;
  /** The road it drives this ride (roadOf()), when it took one. */
  private road: Vec3[] | undefined;

  /**
   * Whether it wants this car now, on foot: it has a long way to go, the car is close and free, and
   * it is of a driving mind this once (`take` the share of the cars it takes, `rnd` its dice).
   * Decided once a PAUSE, then kept for the walk to the car.
   */
  public wants(
    p: PlayerState,
    car: Rover | undefined,
    goal: Vec3,
    t: number,
    take: number,
    rnd: () => number,
  ): boolean {
    if (this.board) {
      if (car && t - this.walked < RIDE.WALK) {
        return true;
      }
      [this.board, this.asleep] = [undefined, t];
      return false;
    }
    if (!car || !p.ground || t - this.asleep < RIDE.PAUSE) {
      return false;
    }
    this.asleep = t;
    const far = flat(p.x, p.z, goal[0], goal[2]);
    const close = flat(p.x, p.z, car.x, car.z);
    if (far < RIDE.LONG || close > far * 0.5 || rnd() >= take) {
      return false;
    }
    this.walked = t;
    this.board = [car.x, car.y, car.z];
    return true;
  }

  /** On foot toward the car `car`: walks to it, then presses USE beside it. */
  public approach(p: PlayerState, car: Rover, t: number): Intent | undefined {
    if (nearby(car, p)) {
      return { keys: t & 1 ? USE : 0, yaw: toward(p.x, p.z, car.x, car.z), pitch: 0 };
    }
    this.board = [car.x, car.y, car.z];
    return undefined;
  }

  /** Called when it sits at the wheel: the ride begins, along `road` when the world has one for it. */
  public start(t: number, road?: Vec3[]): void {
    [this.since, this.idle, this.index, this.board, this.road] = [t, 0, 0, undefined, road];
  }

  /**
   * One tick at the wheel of `car` on its `way` (the points of its path before the first leg; the
   * goal when none), or on the road it started on: the keys and look, or a press of USE to get out.
   * A road's drops are its jumps: it boosts along it, and does not brake for them.
   */
  public drive(car: Rover, path: readonly Vec3[], w: World, t: number): Intent {
    const road = this.road;
    const way = road ?? path;
    const out = (): Intent => {
      this.asleep = t;
      return { keys: t & 1 ? USE : 0, yaw: car.yaw, pitch: 0 };
    };
    const speed = Math.hypot(car.vx, car.vz);
    this.idle = speed < 1.5 && t - this.since > RIDE.STUCK ? this.idle + 1 : 0;
    // Past the nodes it has come up to; on a road, also those it has gone by along their leg, so it
    // never turns back for one it missed by a metre.
    const look = road ? RIDE.ROAD_LOOK : RIDE.LOOK;
    const by = (i: number): boolean => {
      const [p, q] = [way[i - 1], way[i]];
      return !!road && i > 0 && (car.x - q[0]) * (q[0] - p[0]) + (car.z - q[2]) * (q[2] - p[2]) > 0;
    };
    while (
      this.index < way.length - 1 &&
      (flat(car.x, car.z, way[this.index][0], way[this.index][2]) < look || by(this.index))
    ) {
      this.index++;
    }
    const end = way.at(-1);
    const to = way[this.index] ?? end;
    if (
      !to ||
      !end ||
      t - this.since > RIDE.DRIVE ||
      this.idle > RIDE.STUCK ||
      flat(car.x, car.z, end[0], end[2]) < RIDE.END
    ) {
      return out();
    }
    const yaw = toward(car.x, car.z, to[0], to[2]);
    const err = Math.abs(norm(yaw - car.yaw + Math.PI) - Math.PI);
    // A drop ahead: brake, and out once it has stopped.
    const [fx, fz] = forward(car.yaw);
    const ahead = floorAt(w, car.x + fx * RIDE.AHEAD, car.z + fz * RIDE.AHEAD, car.y);
    if (!road && ahead < car.y - RIDE.DROP) {
      return speed < 3 ? out() : { keys: BACK, yaw, pitch: 0 };
    }
    // Slows toward the end of its way, so it gets out at a walking pace.
    const left = flat(car.x, car.z, end[0], end[2]) - RIDE.END;
    if (left < 40 && speed > 5 + left * 0.5) {
      return { keys: BACK, yaw, pitch: 0 };
    }
    // Eases off for a sharp turn, so it does not slide past the point.
    const slow = err > 0.9 || (err > 0.4 && speed > 14);
    const boost = road && err < 0.15 ? SPRINT : 0;
    return { keys: slow ? (speed > 8 ? BACK : 0) : FORWARD | boost, yaw, pitch: 0 };
  }
}

/** Whether `p` is seated at the wheel of `car`. */
export const driver = (p: PlayerState, car: Rover | undefined, id: number): car is Rover =>
  p.mode === MODE.RIDE && !!car && car.driver === id;
