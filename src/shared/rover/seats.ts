import { DASH_COOLDOWN, DASH_TICKS } from '../constants/movement';
import { PLAYER_H, PLAYER_R } from '../constants/core';
import { step } from '../gun';
import { floorAt, shove } from '../physics';
import { bound } from '../relief';
import { COCKPIT, OUT as SHIP_OUT, SHIP } from '../ship/constants';
import { point } from '../ship/axes';
import { KEY, MODE, NOBODY } from '../types';
import type { Input, PlayerState, Rover } from '../types';
import type { World } from '../world';
import { ROVER, SEATS, DROP, OUT, LEDGE, f32, min, max } from './constants';
import { at } from './geometry';
import { drive } from './drive';
import { vacant } from './vacant';

/**
 * Puts the body of a player on seat `s` (0 the driver's, 1 the rider's) of the rover, with its
 * speed. The seat leans with the body: on a slope he is not left in the air.
 */
export const seat = (p: PlayerState, r: Rover, s: 0 | 1): void => {
  const [side, up, ahead] = r.ship ? COCKPIT : SEATS[s];
  [p.x, p.y, p.z] = (r.ship ? point(r, side, up, ahead) : at(r, ahead, side, up)).map(f32);
  p.vx = r.vx;
  p.vy = r.vy;
  p.vz = r.vz;
};

/**
 * The player takes seat `s`: he rides (MODE.RIDE) from the next step on. What a seated body is not
 * doing ends: a dash's burst (as in stumble()), a hang or a climb, a jump press kept for a landing.
 */
export const board = (p: PlayerState, r: Rover, s: 0 | 1): void => {
  r[s ? 'rider' : 'driver'] = p.id;
  p.mode = MODE.RIDE;
  p.t = 0;
  p.edge = 0;
  p.ground = false;
  p.dash = min(p.dash, DASH_COOLDOWN - DASH_TICKS);
  p.coyote = 0;
  p.buffer = 0;
  seat(p, r, s);
};

/**
 * The player gets out of seat `s`: in the air, with the rover's speed. Beside it on the side of his
 * seat when a standing body fits there on a floor, else on the other side, else on top of it: over
 * a drop, between two walls, in flight. Never in a brush or under the ground. Reads only the two
 * and the world.
 */
export const leave = (p: PlayerState, r: Rover, s: 0 | 1, w: World): void => {
  r[s ? 'rider' : 'driver'] = NOBODY;
  p.mode = MODE.AIR;
  p.t = 0;
  p.coyote = 0;
  [p.vx, p.vy, p.vz] = [r.vx, r.vy, r.vz];
  const side = r.ship ? -SHIP_OUT : s ? OUT : -OUT;
  const [drop, top] = r.ship ? [SHIP.DROP, SHIP.H] : [DROP, ROVER.BODY_H];
  for (const [b, u] of [
    [side, -drop],
    [-side, -drop],
    [0, top - drop],
  ]) {
    const ahead = r.ship ? COCKPIT[2] : SEATS[s][2];
    const [x, y, z] = r.ship ? point(r, b, u, ahead) : at(r, ahead, b, u);
    Object.assign(p, { x, y, z });
    bound(p, w);
    // The floor there, no higher than the rover's centre: his feet on it, never under the ground.
    const floor = floorAt(w, p.x, p.z, r.y);
    p.y = max(y, floor);
    // A side is good with a floor within LEDGE under the wheels and no brush in the way of a
    // standing body. On top, the last resort, he is pushed out of one.
    const [px, pz] = shove(p, w, PLAYER_H, PLAYER_R);
    if (!b || (floor > y - LEDGE && !px && !pz)) {
      break;
    }
  }
  [p.x, p.y, p.z, p.vx, p.vz] = [p.x, p.y, p.z, p.vx, p.vz].map(f32);
};

/**
 * The driver's whole step, on the host and in the predictor alike: the rover is driven by his
 * input, he follows on his seat, and a press of USE gets him out. Returns drive()'s answer. A step
 * that takes him off his seat (move() puts a body under the kill floor back at a spawn) frees it.
 * `fleet` is drive()'s.
 */
export const ride = (
  p: PlayerState,
  r: Rover,
  i: Input,
  w: World,
  team: number,
  fleet: readonly Rover[] = [],
  crash?: (jolt: number) => void,
): boolean => {
  const out = (i.keys & KEY.USE) !== 0 && (p.held & KEY.USE) === 0;
  const fell = drive(r, i, w, fleet, crash);
  // Unarmed at the wheel; the step keeps his timers and `held` running.
  step(p, i, w, team, false);
  if (p.mode !== MODE.RIDE) {
    r.driver = NOBODY;
  } else {
    seat(p, r, 0);
    if (out) {
      leave(p, r, 0, w);
    }
  }
  return fell;
};

/** The squared distance on the floor plane from the vehicle's centre to the player. */
export const gap2 = (r: Rover, p: { x: number; z: number }): number =>
  (r.x - p.x) ** 2 + (r.z - p.z) ** 2;

/**
 * A player on foot near enough to get in: on the floor plane within ENTER_R of the centre, and
 * within the reach in height (a ship's ENTER_H). A wreck has no seat, nor has an empty slot.
 */
export const nearby = (r: Rover, p: { x: number; y: number; z: number }): boolean => {
  const [k, h] = r.ship ? [SHIP.ENTER_R, SHIP.ENTER_H] : [ROVER.ENTER_R, ROVER.ENTER_R];
  return !r.wreck && !vacant(r) && Math.abs(r.y - p.y) <= h && gap2(r, p) <= k * k;
};

/**
 * The seat a player gets: 0 at the wheel (never a flag's carrier), 1 beside it, -1 none. A ship
 * has its pilot's seat only.
 */
export const free = (r: Rover, carrier: boolean): 0 | 1 | -1 =>
  r.driver === NOBODY && !carrier ? 0 : r.rider === NOBODY && !r.ship ? 1 : -1;
