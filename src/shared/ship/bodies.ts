import { VEHICLE } from '../constants/core';
import { norm } from '../physics';
import type { Body } from '../physics';
import { NOBODY } from '../types';
import type { Rover } from '../types';
import type { Spawn } from '../world';
import { point } from './axes';
import { SHIP, WING_BODY, WING_H, f32, section } from './constants';

/** The map's ships at rest on their pads: whole, full of missiles, nobody aboard. */
export const dock = (ships: readonly Spawn[] = []): Rover[] =>
  ships.map(([x, y, z, yaw]) => ({
    x: f32(x),
    y: f32(y + SHIP.DROP),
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
    ship: true,
    hp: VEHICLE.HP,
    wreck: 0,
    nades: SHIP.MISSILES,
  }));

/**
 * The hull as the players on foot and the rovers meet it: the stadium from the tail to the nose
 * along the floor plane, R wide, from the skids up H. A player walks into it and stands on it.
 */
export const shipHull = (r: Rover): Body => {
  const [a, b] = [SHIP.BODY[0], SHIP.BODY[2]].map(k => point(r, 0, -SHIP.DROP, k));
  return { a, b, r: SHIP.R, h: SHIP.H };
};

/** The wings as solids (WING_BODY), the left one then the right one. */
export const wings = (r: Rover): Body[] =>
  [-1, 1].flatMap(s =>
    WING_BODY.map(([x0, x1, rad]) => {
      const [a, b] = [x0, x1].map(x => {
        const [, le, te, , low] = section(x);
        return point(r, s * x, low - 0.05, (le + te) / 2);
      });
      return { a, b, r: rad, h: WING_H };
    }),
  );

/** Every solid of the ship: its hull, then its wings. */
export const shipBodies = (r: Rover): Body[] => [shipHull(r), ...wings(r)];
