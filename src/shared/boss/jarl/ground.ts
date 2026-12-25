// Where the Jarl may stand, land and throw a red (docs/JARL.md): a floor near the height he leaves from,
// in his bounds, out of the water and with a body's room. Pure: room/boss/jarl/ and the tests use it.
import { PLAYER_H, STEP_H } from '../../constants/core';
import { clear, floorAt } from '../../physics/collision';
import type { PlayerState } from '../../types';
import type { World } from '../../world';
import type { Lair } from '../data';
import { DROP, WET } from './data';

/** Metres between two looks along a way. */
const STRIDE = 0.5;

/** Whether (x, z) is inside the lair's bounds; everywhere is, when it has none. */
export const inside = ({ bounds }: Lair, x: number, z: number): boolean =>
  !bounds || (x >= bounds[0] && x <= bounds[2] && z >= bounds[1] && z <= bounds[3]);

/** The floor he may set a foot on at (x, z), coming from feet at `y`; undefined with none. */
export const footing = (
  w: World,
  lair: Lair,
  x: number,
  z: number,
  y: number,
): number | undefined => {
  const floor = floorAt(w, x, z, y + STEP_H);
  return inside(lair, x, z) &&
    Math.abs(floor - y) <= DROP &&
    floor >= (w.def.water ?? -Infinity) - WET
    ? floor
    : undefined;
};

/** Whether a body thrown from (x, y, z) along the unit (dx, dz) has a floor under it and no wall for `far` metres. */
export const opens = (
  w: World,
  lair: Lair,
  [x, y, z]: readonly [number, number, number],
  [dx, dz]: readonly [number, number],
  far: number,
): boolean => {
  let feet = y;
  for (let s = STRIDE; s <= far; s += STRIDE) {
    const [px, pz] = [x + dx * s, z + dz * s];
    const floor = footing(w, lair, px, pz, feet);
    if (floor === undefined || !clear(w, px, pz, floor + STEP_H, floor + PLAYER_H)) {
      return false;
    }
    feet = floor;
  }
  return true;
};

/**
 * Where a leap from `from` at (x, z) lands: its floor, when the way there is free at the height he goes
 * over it (`up` metres over the straight line, a parabola); undefined when he cannot go.
 */
export const landing = (
  w: World,
  lair: Lair,
  from: readonly [number, number, number],
  [x, y, z]: readonly [number, number, number],
  up: number,
): number | undefined => {
  const floor = footing(w, lair, x, z, y);
  if (floor === undefined || !clear(w, x, z, floor + STEP_H, floor + PLAYER_H)) {
    return undefined;
  }
  const n = Math.ceil(Math.hypot(x - from[0], z - from[2]) / STRIDE);
  for (let k = 1; k < n; k++) {
    const u = k / n;
    const feet = from[1] + (floor - from[1]) * u + up * 4 * u * (1 - u);
    const [px, pz] = [from[0] + (x - from[0]) * u, from[2] + (z - from[2]) * u];
    if (!clear(w, px, pz, feet, feet + PLAYER_H) || floorAt(w, px, pz, feet) > feet) {
      return undefined;
    }
  }
  return floor;
};

/** After a step of his from (x, y, z): a foot off his ground is put back, along x or z alone when that will do. */
export const leash = (
  w: World,
  lair: Lair,
  p: PlayerState,
  x: number,
  y: number,
  z: number,
): void => {
  const on = (px: number, pz: number) => footing(w, lair, px, pz, y) !== undefined;
  if (p.down || on(p.x, p.z)) {
    return;
  }
  if (on(p.x, z)) {
    [p.z, p.vz] = [z, 0];
  } else if (on(x, p.z)) {
    [p.x, p.vx] = [x, 0];
  } else {
    [p.x, p.z, p.vx, p.vz] = [x, z, 0, 0];
  }
};
