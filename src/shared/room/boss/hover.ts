// How a boss off the floor moves (flight.ts, kaze/flight.ts): eased from place to place, or toward a wished spot, and
// down on the floor again.
import { FLY, FLY_ACCEL } from '../../boss/acts';
import type { Throne } from '../../boss/match';
import { TICK_HZ } from '../../constants/core';
import type { Vec3 } from '../../nav';
import { enter } from '../../physics/state';
import { MODE } from '../../types';
import type { PlayerState } from '../../types';

const DT = 1 / TICK_HZ;
/** How near the wished spot he slows down: his speed is that many times the metres left, a second. */
const EASE = 3;

export const smooth = (u: number): number => u * u * (3 - 2 * u);
export const mix = (a: Vec3, b: Vec3, u: number): Vec3 => [
  a[0] + (b[0] - a[0]) * u,
  a[1] + (b[1] - a[1]) * u,
  a[2] + (b[2] - a[2]) * u,
];

/** Down on the floor at `y`, on his feet. */
export const land = (throne: Throne, p: PlayerState, y: number): void => {
  p.y = Math.fround(y);
  [p.vx, p.vy, p.vz, p.ground] = [0, 0, 0, true];
  enter(p, MODE.GROUND);
  throne.air = false;
};

/** Toward `want` at `top` m/s at most, the speed changed by `accel`. */
export const drift = (p: PlayerState, want: Vec3, top = FLY, accel = FLY_ACCEL): void => {
  const d = [want[0] - p.x, want[1] - p.y, want[2] - p.z];
  const far = Math.hypot(...d);
  const v = Math.min(top, far * EASE) / (far || 1);
  const dv = [d[0] * v - p.vx, d[1] * v - p.vy, d[2] * v - p.vz];
  const k = Math.min(1, (accel * DT) / (Math.hypot(...dv) || 1));
  [p.vx, p.vy, p.vz] = [p.vx + dv[0] * k, p.vy + dv[1] * k, p.vz + dv[2] * k];
  [p.x, p.y, p.z] = [p.x + p.vx * DT, p.y + p.vy * DT, p.z + p.vz * DT];
};
