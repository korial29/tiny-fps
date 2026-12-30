// The ground a fight of the caves keeps to (Ambush.arena; docs/CAVES.md "The chief"; the user, 2026-12-30: "the fight must take
// place in the plain, the boss stays there, at the centre"). Pure: read by the room's hits, whose bundle has no caves.
import type { PlayerState } from '../types';
import type { Arena, Vec3 } from './types';

/** How far out of the arena's centre (x, z) is, as a share of the way to its edge: over 1, outside. */
export const outward = ({ at, r }: Arena, { x, z }: Pick<PlayerState, 'x' | 'z'>): number =>
  Math.hypot((x - at[0]) / r[0], (z - at[2]) / r[1]);

/** The place of the arena toward `to`, `share` of the way to its edge, `round` radians aside. */
export const placeToward = (
  a: Arena,
  to: Pick<PlayerState, 'x' | 'z'>,
  share: number,
  round = 0,
): Vec3 => {
  const { at, r } = a;
  const way = Math.atan2((to.z - at[2]) / r[1], (to.x - at[0]) / r[0]) + round;
  return [at[0] + share * r[0] * Math.cos(way), at[1], at[2] + share * r[1] * Math.sin(way)];
};

/** Whether a step of `far` metres along `yaw` from `p` leaves him within `share` of the way to the edge, or nearer the centre than he was. */
export const staysIn = (
  a: Arena,
  p: Pick<PlayerState, 'x' | 'z'>,
  yaw: number,
  far: number,
  share: number,
): boolean => {
  const next = outward(a, { x: p.x - Math.sin(yaw) * far, z: p.z - Math.cos(yaw) * far });
  return next <= share || next < outward(a, p);
};
