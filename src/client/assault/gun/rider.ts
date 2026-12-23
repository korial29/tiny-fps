// Where the bunkers' gunner is drawn (issue #963): his body goes round the pivot with the gun's
// yaw, his hands on its grips, and the own eye rides with the cradle between its shield's cheeks. The
// camera and the drawn bodies alone: the shared seat (gunSpot(), arc()) keeps where the simulation
// and the shots have him. No DOM; the gait (third person), the own body and the camera read it.
import { GUN_BACK, GUN_UP } from '../../../shared/assault/data';
import type { Seat } from '../../../shared/assault/types';
import type { PlayerState } from '../../../shared/types';
import { basis } from '../../mesh';
import { disarmed } from '../../soldier/disarm';
import type { Vec3 } from '../../mesh';
import { EYE_IN, HANDS } from './data';

/** The point `p` of the gun's frame (data.ts) in the world, its cradle at `yaw`, `pitch` over `seat`'s pivot. */
export const onGun = (seat: Seat, yaw: number, pitch: number, [x, y, z]: Vec3): Vec3 => {
  const [r, u, f] = basis(yaw, pitch);
  return [0, 1, 2].map(i => seat[i] + r[i] * x + u[i] * y - f[i] * z) as Vec3;
};

/** The gunner's feet as drawn: GUN_BACK behind the pivot along the gun's yaw, GUN_UP under it. */
export const gunnerAt = (seat: Seat, yaw: number): Vec3 => [
  seat[0] + Math.sin(yaw) * GUN_BACK,
  seat[1] - GUN_UP,
  seat[2] + Math.cos(yaw) * GUN_BACK,
];

/** The handles' middles, left then right, in the world: where the gunner's hands close. */
export const gripsAt = (seat: Seat, yaw: number, pitch: number): [Vec3, Vec3] => [
  onGun(seat, yaw, pitch, HANDS[0]),
  onGun(seat, yaw, pitch, HANDS[1]),
];

/** The own gunner's eye as drawn, over the receiver between the cheeks, carried with the cradle. */
export const gunEye = (seat: Seat, yaw: number, pitch: number): Vec3 =>
  onGun(seat, yaw, pitch, EYE_IN);

/** A gunner's drawn copy: his gun's heat (AssaultState.guns, or as predicted), whose rise tells the gait he fires (gait/gun.ts). */
export interface Gunner extends PlayerState {
  gun: number;
  warmth: number;
}

/**
 * `p` as drawn on gun `k` (gunsOf()) on `seat`: round its pivot with its yaw, nothing in hand
 * (the gun's grips take both), `gun` naming it for the gait and the own body, `warmth` its heat.
 */
export const mounted = (p: PlayerState, k: number, seat: Seat, warmth = 0): Gunner => {
  const [x, , z] = gunnerAt(seat, p.yaw);
  return { ...disarmed(p), x, z, gun: k, warmth };
};
