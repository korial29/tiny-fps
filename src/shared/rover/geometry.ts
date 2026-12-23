import { VEHICLE } from '../constants/core';
import { floorAt, forward } from '../physics';
import { shipBodies, shipHull } from '../ship/bodies';
import type { Body } from '../physics';
import type { PlayerState, Rover } from '../types';
import type { World } from '../world';
import { clamp } from '../maths/clamp';
import { ROVER, AI, BI, DROP, f32, sin, cos } from './constants';
import { vacant } from './vacant';
import type { Vec3 } from './constants';

/**
 * A point of the body, `a` m ahead of the centre, `b` m to its right and `u` m above: it leans with
 * the pitch (nose up) and the roll (right side down).
 */
export const at = (r: Rover, a: number, b: number, u = 0): Vec3 => {
  const [fx, fz] = forward(r.yaw);
  const [ca, cb] = [a * cos(r.pitch), b * cos(r.roll)];
  return [
    r.x + fx * ca - fz * cb,
    r.y + u + a * sin(r.pitch) - b * sin(r.roll),
    r.z + fz * ca + fx * cb,
  ];
};

/**
 * Each wheel's corner of the body, and how far the floor under it squeezes the spring: below 0 the
 * wheel hangs. Its floor is at most WHEEL_STEP above the hub of the spring at rest: what is higher
 * is over it, or a wall for the body.
 */
export const corners = (r: Rover, w: World): [...Vec3, c: number][] =>
  AI.map((a, k) => {
    const [x, y, z] = at(r, a, BI[k]);
    return [x, y, z, DROP + floorAt(w, x, z, y - ROVER.L0 + ROVER.WHEEL_STEP) - y];
  });

/**
 * The wheels, front left, front right, rear left, rear right: the hub, and the spring's compression
 * (0 fully out, as in the air, to CMAX). From the state alone, for the drawing.
 */
export const wheels = (r: Rover, w: World): [...Vec3, c: number][] =>
  corners(r, w).map(([x, y, z, c]) => {
    const k = clamp(c, 0, ROVER.CMAX);
    return [x, y - ROVER.L0 + k, z, k];
  });

/**
 * The body as the brushes and a run-over meet it: the centres of three circles of radius RB along
 * the nose, front first, each at the height of its bottom, BODY_H under its top.
 */
export const footprint = (r: Rover): Vec3[] => ROVER.BODY.map(a => at(r, a, 0, -DROP));

/**
 * The body as the players on foot and the other rovers meet it: the stadium round the front and
 * rear circles of footprint(), RB wide and BODY_H tall. A player walks into it and stands on it.
 */
export const hull = (r: Rover): Body => {
  if (r.ship) {
    return shipHull(r);
  }
  const [a, , b] = footprint(r);
  return { a, b, r: ROVER.RB, h: ROVER.BODY_H };
};

/** Every solid of the vehicle: a rover's hull(), a ship's hull and its two wings; none of an empty slot. */
export const hulls = (r: Rover): Body[] => (vacant(r) ? [] : r.ship ? shipBodies(r) : [hull(r)]);

/**
 * A rover's wreck skids to a stop where it blew up: before each of its steps with nobody at the
 * wheel it keeps VEHICLE.SKID of its speed along the ground. A ship's wreck falls as it flew.
 */
export const skid = (r: Rover): void => {
  if (!r.ship) {
    [r.vx, r.vz] = [f32(r.vx * VEHICLE.SKID), f32(r.vz * VEHICLE.SKID)];
  }
};

/**
 * The vehicles' bodies as the step of `p` on foot meets them: every hull(), but for a player who
 * is down the wrecks' (his own vehicle's among them: he lies where it blew up, and no wreck that
 * moves under him bends his replay).
 */
export const solid = (rovers: readonly Rover[], p: Pick<PlayerState, 'down'>): Body[] =>
  rovers.filter(r => !(p.down && r.wreck)).flatMap(hulls);
