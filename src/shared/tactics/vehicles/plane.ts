// A bot at a plane's stick under its commander's orders (the user, 2026-12-22: reconnaissance and a
// light support): straight up off its pad, straight across at its own height over every solid of the
// map, round a circle on patrol, in passes with its missiles at a foe, down on its pad to load more.
// It flies with a player's own keys and look (ship/pilot.ts). Pure but for its memory of a pass, no
// DOM (plane.test.ts).
import type { Intent } from '../../bot/types';
import { flat, toward, turn } from '../../bot/geometry';
import { TICK_HZ } from '../../constants/core';
import type { Vec3 } from '../../nav';
import { forward } from '../../physics';
import { vacant } from '../../rover/vacant';
import { SHIP } from '../../ship/constants';
import { KEY } from '../../types';
import type { Rover } from '../../types';
import type { World } from '../../world';
import { blocked } from '../cover';
import {
  AIMED,
  APART,
  APART_Y,
  CARROT,
  CHANCE,
  CIRCLE,
  CLIMB,
  CRUISE,
  EDGE,
  FIRE_FAR,
  FIRE_NEAR,
  GAP,
  HOP,
  LEAD,
  MEETS,
  OVER_PAD,
  PAST,
  PAUSE,
  RUN_V,
  SINK,
  SOON,
  TOUCHDOWN,
  TURN_V,
} from './data';
import { gridOf } from './grid';

export interface Foe {
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
}

/** What a plane is about this tick. */
export type Flight =
  /** Over a spot; without one it stays down on the ground it stands on. */
  | { kind: 'hold'; at?: Vec3 }
  | { kind: 'patrol'; at: Vec3 }
  | { kind: 'attack'; foe: Foe }
  /** Down on its pad (the floor under its skids, and the way its nose lies). */
  | { kind: 'land'; pad: readonly [number, number, number, number] };

/** The pull it wants before a key goes down (m/s²): a tick of the engines gives 0.4 m/s. */
const NUDGE = 1.5;

/**
 * On the ground: a ship whose pilot lets go of every key hovers at the floor's height without
 * standing on it (pilot.ts), and loads no missile (Room.padded()). Held down, it stands.
 */
const DOWN = KEY.CROUCH;

type Flat = [x: number, z: number];

/** Whether plane `r`, the higher, is about to pass through ship `o`. */
const over = (r: Rover, o: Rover): boolean => {
  if (o === r || !o.ship || vacant(o) || r.y < o.y || r.y - o.y > APART_Y + HOP) {
    return false;
  }
  const [x, z, u, v] = [o.x - r.x, o.z - r.z, o.vx - r.vx, o.vz - r.vz];
  // The moment they are nearest, on their present ways.
  const t = Math.max(0, Math.min(SOON, -(x * u + z * v) / (u * u + v * v || 1)));
  return Math.hypot(x + u * t, z + v * t) < MEETS;
};

export const createPlane = (w: World, level: number) => {
  const { x0, z0, w: wide, l: long } = gridOf(w);
  const high = w.def.open!.ground + level;
  /** `at` kept `edge` metres inside the map. */
  const within = (at: readonly number[], edge = EDGE): Flat => [
    Math.max(x0 + edge, Math.min(x0 + wide - edge, at[0])),
    Math.max(z0 + edge, Math.min(z0 + long - edge, at[at.length - 1])),
  ];
  /** The way its nose stays while it hovers. */
  let face: number | undefined;
  /** A pass at a foe over: the spot it flies out to before the next. */
  let out: Flat | undefined;
  let fired = -Infinity;
  let down = false;

  /** The keys and look that give it the speed (vx, vz) and the height `h`. */
  const fly = (r: Rover, [vx, vz]: Flat, h: number, fleet: readonly Rover[]): Intent => {
    // Off its pad: up over everything first.
    const low = r.y < high - 4 && h > r.y;
    let [ux, uz] = low ? [0, 0] : [vx, vz];
    for (const o of fleet) {
      const d = flat(o.x, o.z, r.x, r.z);
      if (o !== r && o.ship && !vacant(o) && d < APART && Math.abs(o.y - r.y) < APART_Y && !low) {
        const away = (1 - d / APART) * CRUISE;
        ux += ((r.x - o.x) / (d || 1)) * away;
        uz += ((r.z - o.z) / (d || 1)) * away;
      }
    }
    if (!low && fleet.some(o => over(r, o))) {
      h += HOP;
    }
    const speed = Math.hypot(ux, uz);
    // What the engines must give: the speed it lacks, and the drag at the speed it has.
    const [ax, az] = [(ux - r.vx) * 2 + r.vx * 0.5, (uz - r.vz) * 2 + r.vz * 0.5];
    let yaw = face ?? r.yaw;
    if (speed > 3) {
      const [dx, dz] = [ux / speed, uz / speed];
      const on = ax * dx + az * dz;
      const go = Math.max(on, 8);
      yaw = toward(0, 0, dx * go + (ax - dx * on), dz * go + (az - dz * on));
      face = undefined;
    } else {
      face = yaw;
    }
    const [fx, fz] = forward(r.yaw);
    const [push, side] = [ax * fx + az * fz, az * fx - ax * fz];
    const climb = Math.max(-SINK, Math.min(CLIMB, (h - r.y) * 1.2));
    return {
      keys:
        (push > NUDGE ? KEY.FORWARD : push < -NUDGE ? KEY.BACK : 0) |
        (side > NUDGE ? KEY.RIGHT : side < -NUDGE ? KEY.LEFT : 0) |
        (r.vy < climb - 0.4 ? KEY.JUMP : r.vy > climb + 0.4 ? KEY.CROUCH : 0),
      yaw,
      pitch: 0,
    };
  };

  /** Toward (x, z) at `v`, slower as it comes up to it. */
  const to = (r: Rover, [x, z]: Flat, v: number, stop = true): Flat => {
    const d = flat(r.x, r.z, x, z);
    const s = (stop ? Math.min(v, Math.sqrt(12 * d), d * 1.5) : v) / (d || 1);
    return [(x - r.x) * s, (z - r.z) * s];
  };

  /** The missile's trigger at `foe` with the look on him, `gap` seconds after the last; else `i` as it is. */
  const shoot = (r: Rover, i: Intent, foe: Foe, t: number, gap: number, wide: number): Intent => {
    const from: Vec3 = [r.x, r.y, r.z];
    const s = (LEAD * Math.hypot(foe.x - r.x, foe.y - r.y, foe.z - r.z)) / SHIP.MISSILE_SPEED;
    const at: Vec3 = [foe.x + foe.vx * s, foe.y + 0.3, foe.z + foe.vz * s];
    const yaw = toward(r.x, r.z, at[0], at[2]);
    if (
      !r.nades ||
      t - fired < gap * TICK_HZ ||
      Math.abs(turn(r.yaw, yaw)) > wide ||
      blocked(w, from, [foe.x, foe.y + 1, foe.z])
    ) {
      return i;
    }
    fired = t;
    const pitch = Math.atan2(at[1] - r.y, flat(r.x, r.z, at[0], at[2]));
    return { keys: i.keys | KEY.SPECIAL, yaw, pitch };
  };

  /** A pass at `foe`: straight over him, its missiles on the way in, out past him, round and again. */
  const pass = (r: Rover, foe: Foe, t: number, fleet: readonly Rover[]): Intent => {
    const d = flat(r.x, r.z, foe.x, foe.z);
    if (out && flat(r.x, r.z, ...out) < 8) {
      out = undefined;
    }
    if (!out && d < FIRE_NEAR) {
      const v = Math.hypot(r.vx, r.vz) || 1;
      out = within([foe.x + (r.vx / v) * PAST, foe.z + (r.vz / v) * PAST]);
      // Against the map's edge there is no way on: out to the middle's side instead.
      if (flat(...out, foe.x, foe.z) < PAST / 2) {
        const [cx, cz] = [x0 + wide / 2 - foe.x, z0 + long / 2 - foe.z];
        const c = Math.hypot(cx, cz) || 1;
        out = within([foe.x + (cx / c) * PAST, foe.z + (cz / c) * PAST]);
      }
    }
    const i = fly(r, to(r, out ?? within([foe.x, foe.z]), RUN_V, false), high, fleet);
    return !out && d < FIRE_FAR ? shoot(r, i, foe, t, GAP, AIMED) : i;
  };

  const land = (
    r: Rover,
    [x, y, z, yaw]: readonly [number, number, number, number],
    fleet: readonly Rover[],
  ): Intent => {
    const d = flat(r.x, r.z, x, z);
    if (r.steer < 0 && d < OVER_PAD * 2) {
      return { keys: DOWN, yaw, pitch: 0 };
    }
    down = d < (down ? 3 * OVER_PAD : OVER_PAD) && (down || Math.hypot(r.vx, r.vz) < 2);
    if (!down) {
      return fly(r, to(r, [x, z], CRUISE), high, fleet);
    }
    face = yaw;
    const over = r.y - SHIP.DROP - y;
    // The sink eases to a touch: never faster than TOUCHDOWN over the last metres.
    return fly(r, to(r, [x, z], 2.5), r.y - Math.max(TOUCHDOWN / 1.2, over * 0.6), fleet);
  };

  return {
    /** The pilot's input at tick `t`; `prey` the foe a missile may go at beside what it is about. */
    think(r: Rover, f: Flight, t: number, fleet: readonly Rover[], prey?: Foe): Intent {
      if (f.kind !== 'attack') {
        out = undefined;
      }
      if (f.kind !== 'land') {
        down = false;
      }
      if (f.kind === 'attack') {
        return pass(r, f.foe, t, fleet);
      }
      if (f.kind === 'land') {
        return land(r, f.pad, fleet);
      }
      if (f.kind === 'hold' && !f.at) {
        return { keys: DOWN, yaw: r.yaw, pitch: 0 };
      }
      let v: Flat;
      if (f.kind === 'patrol') {
        const [cx, cz] = within([f.at[0], f.at[2]], EDGE + CIRCLE);
        const a = Math.atan2(r.z - cz, r.x - cx) + CARROT;
        const on: Flat = [cx + CIRCLE * Math.cos(a), cz + CIRCLE * Math.sin(a)];
        const far = flat(r.x, r.z, cx, cz) > 2 * CIRCLE;
        v = to(r, on, far ? CRUISE : TURN_V, false);
      } else {
        v = f.at ? to(r, within([f.at[0], f.at[2]]), CRUISE) : [0, 0];
      }
      const i = fly(r, v, high, fleet);
      return prey && r.y > high - 4 && flat(r.x, r.z, prey.x, prey.z) < CHANCE
        ? shoot(r, i, prey, t, PAUSE, 1)
        : i;
    },
  };
};

export type Plane = ReturnType<typeof createPlane>;
