import type { Vec3 } from '../nav';
import { norm } from '../physics';
import type { PlayerState } from '../types';
import { BACK, FORWARD, LEFT, RIGHT } from './constants';

export const flat = (ax: number, az: number, bx: number, bz: number): number =>
  Math.sqrt((bx - ax) ** 2 + (bz - az) ** 2);
/** Yaw that faces from (x0, z0) toward (x1, z1): yaw 0 looks toward -z. */
export const toward = (x0: number, z0: number, x1: number, z1: number): number =>
  norm(Math.atan2(-(x1 - x0), -(z1 - z0)));
/** The signed turn from a to b, in (-π, π]. */
export const turn = (a: number, b: number): number => {
  const d = norm(b - a);
  return d > Math.PI ? d - 2 * Math.PI : d;
};
/** Where a player stands. */
export const at = (p: PlayerState): Vec3 => [p.x, p.y, p.z];

/** The keys that move toward the yaw `dir` while looking along `yaw`: one of eight. */
export const keysFor = (yaw: number, dir: number): number => {
  const k = Math.round(norm(dir - yaw) / (Math.PI / 4)) % 8;
  // Counter-clockwise from ahead: yaw grows to the left.
  return [FORWARD, FORWARD | LEFT, LEFT, BACK | LEFT, BACK, BACK | RIGHT, RIGHT, FORWARD | RIGHT][
    k
  ];
};
