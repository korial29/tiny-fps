// The ships that evacuate the player out of the caves (docs/CAVES.md, The way out), one a faction by its class
// (ROLE.MARINE the Terrans, ROLE.HUNTER the Krigare, ROLE.NINJA the Hyoko): all three on one place on the ground, one
// ramp and one way to fly. Each faction's ship comes in a chunk of its own, fetched by loadShip() (the player sees
// one, so he downloads one), then is built once, a slice at a time (render/tasks.ts drive()), and placed by whoever
// draws it: what is still on it (which a map may keep in its own vertices while it stands), then what moves.
import { ROLE } from '../../../shared/kit';
import { legPlaces } from '../../dropship/legs';
import type { Gear } from '../../dropship/legs';
import { rampAxes } from '../../dropship/ramp';
import { basis, place } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Slices } from '../../shape/slices';
import { twice } from '../../../shared/twice';
import type { Out } from '../../verts';
import { RAMP } from './data';
import type { EvacShip } from './types';

export { RAMP, MOUTH } from './data';
export { layShip, storeShip } from './pieces';
export type { EvacShip, Rotor } from './types';

/** What builds a faction's ship, a part at a time. */
type Maker = () => Slices<EvacShip>;

/** Each faction's chunk, by the role whose ship it is. */
const CHUNKS: Readonly<Record<number, () => Promise<Maker>>> = {
  [ROLE.MARINE]: async () => (await twice(() => import('./terran-ship'))).terran,
  [ROLE.HUNTER]: async () => (await twice(() => import('./krigare-ship'))).krigare,
  [ROLE.NINJA]: async () => (await twice(() => import('./hyoko-ship'))).hyoko,
};

/** The role whose ship `role` leaves in: the Terrans' for one that has none of its own. */
const ownerOf = (role: number): number => (role in CHUNKS ? role : ROLE.MARINE);

const makers = new Map<number, Maker>();
const made = new Map<number, EvacShip>();

/** Fetches the ship of `role`'s faction, that one alone: to be done before buildShip(). */
export const loadShip = async (role: number, chunks = CHUNKS): Promise<void> => {
  const own = ownerOf(role);
  if (!makers.has(own)) {
    makers.set(own, await chunks[own]());
  }
};

/** Builds the ship of a faction, a part at a time, once loadShip() has fetched it. */
export function* buildShip(role: number): Slices<EvacShip> {
  const own = ownerOf(role);
  const had = made.get(own);
  if (had) {
    return had;
  }
  const make = makers.get(own);
  if (!make) {
    throw new Error(`The ship of role ${role} is not loaded`);
  }
  const ship = yield* make();
  made.set(own, ship);
  return ship;
}

/** Where a ship is: the middle of its soles, its heading as a player's yaw (0 its nose to -z), its pitch and roll. */
export interface Berth {
  at: Vec3;
  yaw: number;
  pitch?: number;
  roll?: number;
  /** Its size, 1 unless it is too far to be drawn where it is (flight.ts seenFrom()). */
  k?: number;
}

/** What moves on it. */
export interface Motion {
  /** 0 shut, 1 its lip on the ground. */
  ramp: number;
  /** Its legs' moment (dropship/legs.ts); they stand when absent. */
  legs?: Gear;
  /** The rotors' turns since they started. */
  turns: number;
  /** Its engines' tilt ahead of how they stand, radians: the left ones', then the right ones'. */
  tilt?: readonly [number, number];
  /** The lights' brightness. */
  glow?: number;
}

const FLAT: Vec3 = [0, 0, 0];

/** Adds all of the ship that is still. */
export const placeShip = (out: Out, ship: EvacShip, { at, yaw, pitch = 0, roll = 0 }: Berth) =>
  place(out, ship.still, at, basis(yaw, pitch, roll), FLAT, 1);

/** `v` tilted ahead by `a` about the ship's x. */
const tilted = ([x, y, z]: Vec3, a: number): Vec3 => {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return [x, y * c + z * s, z * c - y * s];
};

/** Adds its ramp, its legs, its engines, its rotors and its lights as they are now. */
export const placeMoving = (
  out: Out,
  ship: EvacShip,
  { at, yaw, pitch = 0, roll = 0 }: Berth,
  { ramp, legs, turns, tilt = [0, 0], glow = 1 }: Motion,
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
  if (ship.legs) {
    const { joints, temper } = ship.legs;
    for (const { piece, at: joint, axes: own } of legPlaces(joints, temper, legs)) {
      const [x, y, z] = own.map(way);
      place(out, ship.legs.pieces[piece], spot(joint), [x, y, back(z)], FLAT, 1);
    }
  }
  for (const [i, rotor] of ship.rotors.entries()) {
    const { c, way: side } = rotor;
    const lean = tilt[side > 0 ? 1 : 0];
    const [X, A, Z] = rotor.axes.map(v => tilted(v, lean));
    const [px, py, pz] = (
      [
        [1, 0, 0],
        [0, 1, 0],
        [0, 0, 1],
      ] as Vec3[]
    ).map(v => way(tilted(v, lean)));
    place(out, ship.pods[i], spot(c), [px, py, back(pz)], FLAT, 1);
    const a = side * turns * 2 * Math.PI;
    const [k, s] = [Math.cos(a), Math.sin(a)];
    const x: Vec3 = [X[0] * k + Z[0] * s, X[1] * k + Z[1] * s, X[2] * k + Z[2] * s];
    const z: Vec3 = [Z[0] * k - X[0] * s, Z[1] * k - X[1] * s, Z[2] * k - X[2] * s];
    place(out, ship.rotor, spot(c), [way(x), way(A), back(way(z))], FLAT, 1);
  }
  place(out, ship.lights, at, axes, FLAT, 1, [glow, glow, glow]);
};
