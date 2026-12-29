// An evacuation ship as pieces of the store (render/store.ts): its vertices go to the GPU once, and a frame only says
// where its hull, its ramp, its rotors and its lights are. In the ships' chunk (load.ts).
import { legPlaces } from '../../dropship/legs';
import type { Legs } from '../../dropship/legs';
import { rampAxes } from '../../dropship/ramp';
import { basis } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { mesh } from '../../render/store';
import type { Mesh, Pieces } from '../../render/store';
import { axis, mul, turn } from '../../rig';
import { quatOf } from '../../shape/vec';
import { RAMP } from './data';
import type { Berth, Motion } from './index';
import type { EvacShip } from './types';

/** What a frame needs of a ship in the store. */
export interface StoredShip {
  still: Mesh;
  ramp: Mesh;
  legs?: Legs<Mesh>;
  pods: Mesh[];
  rotor: Mesh;
  lights: Mesh;
  rotors: EvacShip['rotors'];
}

/** Puts the ship of `role` in the store. */
export const storeShip = (role: number, ship: EvacShip): StoredShip => {
  const laid = (name: string, vs: readonly number[]) =>
    mesh(`evac ${role} ${name}`, out => {
      for (const v of vs) {
        out.push(v);
      }
    });
  const put = (part: 'still' | 'ramp' | 'rotor' | 'lights') => laid(part, ship[part]);
  const { legs } = ship;
  return {
    still: put('still'),
    ramp: put('ramp'),
    ...(legs && {
      legs: {
        joints: legs.joints,
        temper: legs.temper,
        pieces: [
          laid('thigh', legs.pieces[0]),
          laid('shin', legs.pieces[1]),
          laid('foot', legs.pieces[2]),
        ] as const,
      },
    }),
    pods: ship.pods.map((v, i) => laid(`pod ${i}`, v)),
    rotor: put('rotor'),
    lights: put('lights'),
    rotors: ship.rotors,
  };
};

/** The frame's pieces of the ship at `berth`, moved as `motion` has it (index.ts placeMoving()); its lights' pulse is left to who draws them apart. */
export const layShip = (
  pieces: Pieces,
  ship: StoredShip,
  { at, yaw, pitch = 0, roll = 0, k = 1 }: Berth,
  { ramp, legs, turns, tilt = [0, 0] }: Omit<Motion, 'glow'>,
) => {
  const q = quatOf(basis(yaw, pitch, roll));
  const spot = (p: Vec3): Vec3 => {
    const [x, y, z] = turn(q, p);
    return [at[0] + k * x, at[1] + k * y, at[2] + k * z];
  };
  pieces.push({ m: ship.still, q, t: at, k }, { m: ship.lights, q, t: at, k, s: true });
  const [ry, rz] = rampAxes(ramp);
  const hinge = quatOf([[1, 0, 0], ry, [-rz[0], -rz[1], -rz[2]]]);
  pieces.push({ m: ship.ramp, q: mul(q, hinge), t: spot([0, RAMP.y, RAMP.z]), k });
  if (ship.legs) {
    const { joints, temper } = ship.legs;
    for (const { piece, at: joint, axes } of legPlaces(joints, temper, legs)) {
      const [x, y, z] = axes;
      const own = quatOf([x, y, [-z[0], -z[1], -z[2]]]);
      pieces.push({ m: ship.legs.pieces[piece], q: mul(q, own), t: spot(joint), k });
    }
  }
  for (const [i, rotor] of ship.rotors.entries()) {
    const { c, way } = rotor;
    const [x, y, z] = rotor.axes;
    // Its engine tilted about its own middle, the rotor in it.
    const held = mul(q, axis([1, 0, 0], -tilt[way > 0 ? 1 : 0]));
    pieces.push({ m: ship.pods[i], q: held, t: spot(c), k });
    const own = mul(
      quatOf([x, y, [-z[0], -z[1], -z[2]]]),
      axis([0, 1, 0], -way * turns * 2 * Math.PI),
    );
    pieces.push({ m: ship.rotor, q: mul(held, own), t: spot(c), k });
  }
};
