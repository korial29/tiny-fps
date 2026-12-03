// The small sums of the triggers (gun.ts re-exports them): a rack's reach, a fall's byte, a charge's strength.
import { CHARGE_MAX, CHARGE_TAP, CHARGE_TICKS, PICK_H } from '../constants/guns';
import type { PlayerState } from '../types';

type Vec3 = [number, number, number];

/** Whether the feet of `p` are within `r` of the point `at` on the floor plane and within PICK_H of its height. */
export const within = (p: PlayerState, at: Vec3, r: number): boolean => {
  const [dx, dz] = [p.x - at[0], p.z - at[2]];
  return dx * dx + dz * dz < r * r && Math.abs(p.y - at[1]) < PICK_H;
};

/** PlayerState.fell of one put down the FALL `kind` by a hit going (dx, dz) on the floor. */
export const felled = (kind: number, dx: number, dz: number): number =>
  (kind << 5) | (Math.round((Math.atan2(-dx, -dz) * 16) / Math.PI) & 31);

/** A bow's draw after `ticks` held: 0 a tap (under CHARGE_TAP), 1 half drawn, 2 fully (CHARGE_TICKS). */
export const drawOf = (ticks: number): number =>
  ticks < CHARGE_TAP ? 0 : ticks < CHARGE_TICKS ? 1 : 2;

/** The strength a charge of `ticks` gives, 1 to CHARGE_MAX: 1 under CHARGE_TAP, CHARGE_MAX at CHARGE_TICKS. */
export const powerOf = (ticks: number): number =>
  ticks < CHARGE_TAP
    ? 1
    : 1 + Math.floor(((CHARGE_MAX - 1) * (ticks - CHARGE_TAP)) / (CHARGE_TICKS - CHARGE_TAP));
