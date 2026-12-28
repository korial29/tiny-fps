// The ships that evacuate the player out of the caves (docs/CAVES.md, The way out), one a faction by its class
// (ROLE.MARINE the Terrans, ROLE.HUNTER the Krigare, ROLE.NINJA the Hyoko): all three on one place on the ground, one
// ramp and one way to fly. A ship is built once, a slice at a time (render/tasks.ts drive()), and placed by whoever
// draws it: what is still on it (which a map may keep in its own vertices while it stands), then what moves.
import { ROLE } from '../../../shared/kit';
import { rampAxes } from '../../dropship/ramp';
import { basis, place } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Slices } from '../../shape/slices';
import type { Out } from '../../verts';
import { RAMP } from './data';
import { hyoko } from './hyoko';
import { krigare } from './krigare';
import { terran } from './terran';
import type { EvacShip } from './types';

export { RAMP, MOUTH } from './data';
export { layShip, storeShip } from './pieces';
export type { EvacShip, Rotor } from './types';

const made = new Map<number, EvacShip>();

/** Builds the ship of a faction, a part at a time; the Terrans' for a role that has none of its own. */
export function* buildShip(role: number): Slices<EvacShip> {
  const had = made.get(role);
  if (had) {
    return had;
  }
  const ship = yield* role === ROLE.HUNTER ? krigare() : role === ROLE.NINJA ? hyoko() : terran();
  made.set(role, ship);
  return ship;
}

/** Where a ship is: the middle of its soles, its heading as a player's yaw (0 its nose to -z), its pitch and roll. */
export interface Berth {
  at: Vec3;
  yaw: number;
  pitch?: number;
  roll?: number;
}

/** What moves on it. */
export interface Motion {
  /** 0 shut, 1 its lip on the ground. */
  ramp: number;
  /** The rotors' turns since they started. */
  turns: number;
  /** The lights' brightness. */
  glow?: number;
}

const FLAT: Vec3 = [0, 0, 0];

/** Adds all of the ship that is still. */
export const placeShip = (out: Out, ship: EvacShip, { at, yaw, pitch = 0, roll = 0 }: Berth) =>
  place(out, ship.still, at, basis(yaw, pitch, roll), FLAT, 1);

/** Adds its ramp, its rotors and its lights as they are now. */
export const placeMoving = (
  out: Out,
  ship: EvacShip,
  { at, yaw, pitch = 0, roll = 0 }: Berth,
  { ramp, turns, glow = 1 }: Motion,
) => {
  const axes = basis(yaw, pitch, roll);
  const [r, u, f] = axes;
  const way = ([x, y, z]: Vec3): Vec3 => [
    r[0] * x + u[0] * y - f[0] * z,
    r[1] * x + u[1] * y - f[1] * z,
    r[2] * x + u[2] * y - f[2] * z,
  ];
  const spot = (p: Vec3): Vec3 => {
    const [x, y, z] = way(p);
    return [at[0] + x, at[1] + y, at[2] + z];
  };
  const back = ([x, y, z]: Vec3): Vec3 => [-x, -y, -z];
  const [ry, rz] = rampAxes(ramp).map(way);
  place(out, ship.ramp, spot([0, RAMP.y, RAMP.z]), [r, ry, back(rz)], FLAT, 1);
  for (const {
    c,
    axes: [X, A, Z],
    way: side,
  } of ship.rotors) {
    const a = side * turns * 2 * Math.PI;
    const [k, s] = [Math.cos(a), Math.sin(a)];
    const x: Vec3 = [X[0] * k + Z[0] * s, X[1] * k + Z[1] * s, X[2] * k + Z[2] * s];
    const z: Vec3 = [Z[0] * k - X[0] * s, Z[1] * k - X[1] * s, Z[2] * k - X[2] * s];
    place(out, ship.rotor, spot(c), [way(x), way(A), back(way(z))], FLAT, 1);
  }
  place(out, ship.lights, at, axes, FLAT, 1, [glow, glow, glow]);
};
