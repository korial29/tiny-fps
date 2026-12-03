import { BOLT, NADE } from '../constants/guns';
import { forward } from '../physics';
import { PODS, SHIP, SHIP_GUNS } from '../ship/constants';
import { point } from '../ship/axes';
import type { Flying } from '../plasma';
import type { Rover } from '../types';
import { ROVER, GUNS, max } from './constants';
import type { Vec3 } from './constants';

/** Metres from the centre to where the lasers cross along the look: a ship's or a rover's. */
export const aimRange = (r: Rover): number => (r.ship ? SHIP.GUN_AIM : ROVER.GUN_AIM);

/**
 * What the driver's look meets from the vehicle's centre along the unit `d`, within `max` metres:
 * the distance, or Infinity. The room's sight(), the client's reticle.
 */
export type Sight = (o: Vec3, d: Vec3, max: number) => number;

/** The lasers never cross nearer than this: the beams would fly sideways. */
export const AIM_MIN = 8;

/**
 * Where the lasers cross: on what the driver's look meets within the guns' range (`sight`, the
 * user, 2026-11-12: with a cross at a fixed distance the two beams went either side of a rover
 * nearer than it), AIM_MIN at least; else aimRange() metres from the centre along the look.
 */
export const aimOf = (
  r: Rover,
  yaw: number,
  pitch: number,
  sight?: Sight,
): [number, number, number] => {
  const [sy, cy, sp, cp] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)];
  const d: Vec3 = [-sy * cp, sp, -cy * cp];
  const far = r.ship ? SHIP.GUN_RANGE : ROVER.GUN_RANGE;
  const t = sight ? sight([r.x, r.y, r.z], d, far) : Infinity;
  const k = t < far ? max(t, AIM_MIN) : aimRange(r);
  return [r.x + d[0] * k, r.y + d[1] * k, r.z + d[2] * k];
};

/** A muzzle of the vehicle in the world: `m` is right of the centre, above it, ahead of it. */
const muzzle = (r: Rover, [side, up, ahead]: number[]): number[] => {
  if (r.ship) {
    return point(r, side, up, ahead);
  }
  const [fx, fz] = forward(r.yaw);
  return [r.x + fx * ahead - fz * side, r.y + up, r.z + fz * ahead + fx * side];
};

/** From `o` toward the aim, unit. */
const toward = (o: number[], aim: number[]): number[] => {
  const d = aim.map((v, a) => v - o[a]);
  const l = Math.sqrt(d[0] * d[0] + d[1] * d[1] + d[2] * d[2]);
  return d.map(v => v / l);
};

/**
 * The two bolts of one salvo of the rover's lasers, left then right: each from its muzzle toward
 * the point GUN_AIM metres along the driver's look (the yaw and pitch of his input) from the rover's
 * centre, so the beams cross there, chest high on level ground with a level look. `id` names the first, `id + 1` the second.
 */
export const bolts = (
  r: Rover,
  by: number,
  team: number,
  yaw: number,
  pitch: number,
  id: number,
  sight?: Sight,
): Flying[] => {
  const aim = aimOf(r, yaw, pitch, sight);
  return (r.ship ? SHIP_GUNS : GUNS).map((m, k) => {
    const o = muzzle(r, m);
    const d = toward(o, aim);
    return {
      id: (id + k) & 255,
      by,
      team,
      x: o[0],
      y: o[1],
      z: o[2],
      dx: d[0],
      dy: d[1],
      dz: d[2],
      left: r.ship ? SHIP.GUN_RANGE : ROVER.GUN_RANGE,
      burst: false,
      power: BOLT,
    };
  });
};

/**
 * A ship's missile from its pod `k` (0 left, 1 right) toward where its lasers cross: a grenade
 * (plasma.ts's toss() flies it, straight, blast() to MISSILE_R is its burst) launched at
 * MISSILE_SPEED plus the ship's own speed along the way, 63 m/s at most (the wire's six bits).
 */
export const missile = (
  r: Rover,
  by: number,
  team: number,
  yaw: number,
  pitch: number,
  id: number,
  k: number,
  sight?: Sight,
): Flying => {
  const o = muzzle(r, PODS[k]);
  const d = toward(o, aimOf(r, yaw, pitch, sight));
  const own = r.vx * d[0] + r.vy * d[1] + r.vz * d[2];
  return {
    id: id & 255,
    by,
    team,
    x: o[0],
    y: o[1],
    z: o[2],
    dx: d[0],
    dy: d[1],
    dz: d[2],
    left: 2 * SHIP.GUN_RANGE,
    burst: false,
    power: NADE,
    v: Math.min(63, SHIP.MISSILE_SPEED + Math.max(0, own)),
    missile: true,
  };
};
