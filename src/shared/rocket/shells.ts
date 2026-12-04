// What a volley of the rocket launcher throws: rockets or bouncing grenades, from the eye. Pure: the
// host and the shooter's client make the same ones from the same state. No DOM, no Node API.
import {
  BOUNCER,
  BOUNCER_FUSE,
  BOUNCER_SPEED,
  ROCKET,
  ROCKET_FAN,
  ROCKET_RANGE,
} from './constants';
import { launch } from '../plasma';
import type { Flying } from '../plasma';
import type { PlayerState } from '../types';

/** Whether `b` is the rocket launcher's: a rocket or a grenade of it. */
export const rocketOf = (b: { power?: number; arc?: number }): boolean =>
  !b.arc && (b.power === ROCKET || b.power === BOUNCER);

/**
 * The volley `p` has just launched (`p` the state after the step that did): as many as his `power`,
 * named by the shots up to his count, side by side across the look, ROCKET_FAN apart. A `tight` one
 * of rockets leaves down the look, each with its place in the bundle (rocket/flight.ts).
 */
const volley = (p: PlayerState, team: number, power: number): Flying[] => {
  const n = p.power ?? 1;
  const from = launch({ ...p, rifled: false, power: 1 }, team);
  const [rx, rz] = [Math.cos(p.yaw), -Math.sin(p.yaw)];
  const tight = power === ROCKET && !!p.tight && n > 1;
  return Array.from({ length: n }, (_, k) => {
    const a = tight ? 0 : (k - (n - 1) / 2) * ROCKET_FAN;
    const [s, c] = [Math.sin(a), Math.cos(a)];
    return {
      ...from,
      id: (p.shots - n + 1 + k) & 255,
      dx: from.dx * c + rx * s,
      dy: from.dy * c,
      dz: from.dz * c + rz * s,
      power,
      left: power === ROCKET ? ROCKET_RANGE : BOUNCER_FUSE,
      ...(power === BOUNCER && { v: BOUNCER_SPEED }),
      ...(tight && { bundle: [p.yaw, p.pitch, (k * 2 * Math.PI) / n] as const }),
    };
  });
};

/** The rockets `p` has just launched (STRIKE.ROCKETS). */
export const rockets = (p: PlayerState, team = 0): Flying[] => volley(p, team, ROCKET);

/** The bouncing grenades `p` has just launched (STRIKE.BOUNCERS). */
export const bouncers = (p: PlayerState, team = 0): Flying[] => volley(p, team, BOUNCER);
