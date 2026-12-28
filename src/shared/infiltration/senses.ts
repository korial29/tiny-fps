// A guard's eyes (docs/INFILTRATION.md): the cone, the night's reach and the clear line, and how fast
// what he sees fills his doubt. Pure. The distance and the cone come first: a ray is cast only to
// what is within both.
import { PLAYER_H, TICK_HZ } from '../constants/core';
import { flat, toward, turn } from '../bot/geometry';
import { unseen } from '../ninja/clouds';
import type { Cloud } from '../ninja/clouds';
import { eyeHeight, heightOf, speedOf } from '../physics';
import { MODE } from '../types';
import type { PlayerState } from '../types';
import type { World } from '../world';
import { CROUCHED, FILL_FAR, FILL_NEAR, NIGHT_REACH, SPRINTED, SPRINT_OVER } from './data';

type Vec3 = [number, number, number];

/** What the eyes look through: the walls and the smoke. */
export interface Scene {
  world: World;
  clouds?: readonly Cloud[];
}

/** Whether `p`, whose class runs at `run` m/s, sprints on the floor. */
export const sprints = (p: PlayerState, run: number): boolean =>
  p.mode === MODE.GROUND && speedOf(p) > run + SPRINT_OVER;

/** How far a guard sees `p` by night: less when he keeps low, more when he sprints. */
export const reachOf = (p: PlayerState, run: number): number =>
  NIGHT_REACH * (heightOf(p) < PLAYER_H ? CROUCHED : sprints(p, run) ? SPRINTED : 1);

/**
 * The metres from the eyes of `p` to the point `at` when he sees it: within `reach`, within `cone`
 * of his look on the floor plane, and with nothing between. Undefined when he does not.
 */
export const sees = (
  s: Scene,
  p: PlayerState,
  at: Vec3,
  reach: number,
  cone: number,
): number | undefined => {
  const eye: Vec3 = [p.x, p.y + eyeHeight(p), p.z];
  const d = Math.hypot(at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]);
  if (d > reach) {
    return undefined;
  }
  // Straight under or over him there is no side to be on.
  const off = flat(p.x, p.z, at[0], at[2]) < 1e-3 ? 0 : turn(p.yaw, toward(p.x, p.z, at[0], at[2]));
  return Math.abs(off) > cone || unseen(s, eye, at, true) ? undefined : d;
};

/** What a tick in sight at `d` metres of a sight of `reach` adds to a doubt, 1 a full one. */
export const fillOf = (d: number, reach: number): number =>
  1 / (TICK_HZ * (FILL_NEAR + (FILL_FAR - FILL_NEAR) * Math.min(1, d / reach)));
