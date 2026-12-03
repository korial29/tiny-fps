import { VEHICLE } from '../constants/core';
import { dock } from '../ship/bodies';
import { norm } from '../physics';
import { NOBODY } from '../types';
import type { Rover } from '../types';
import type { World } from '../world';
import { DROP, f32 } from './constants';

/**
 * The map's rovers at rest on their spawns, whole, nobody aboard, then its ships on their pads
 * (ship.ts): the order of the snapshot's.
 */
export const park = (w: World): Rover[] => [...cars(w), ...dock(w.def.ships)];

const cars = (w: World): Rover[] =>
  (w.def.rovers ?? []).map(([x, y, z, yaw]) => ({
    x: f32(x),
    y: f32(y + DROP),
    z: f32(z),
    vx: 0,
    vy: 0,
    vz: 0,
    yaw: f32(norm(yaw)),
    pitch: 0,
    roll: 0,
    wy: 0,
    wp: 0,
    wr: 0,
    steer: 0,
    driver: NOBODY,
    rider: NOBODY,
    hp: VEHICLE.HP,
    wreck: 0,
  }));

/**
 * The team whose base vehicle `k` of park() is parked at: of the rovers, then of the ships, the
 * first half are red's (the renderer paints them so).
 */
export const homeOf = (w: World, k: number): number => {
  const [cars, ships] = [w.def.rovers?.length ?? 0, w.def.ships?.length ?? 0];
  return k < cars ? +(2 * k >= cars) : +(2 * (k - cars) >= ships);
};
