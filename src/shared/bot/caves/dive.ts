// Where one of the caves' brood looks to come off the ceiling onto a man on his way (physics/ceiling.ts: the
// leap goes where it looks, at CLING_LEAP). It is aimed once, as it goes: he who turns in time is missed.
import { PLAYER_H } from '../../constants/core';
import { CEILING, CLING_LEAP } from '../../constants/health';
import { WALL_KICK_SPEED } from '../../constants/movement';
import type { PlayerState } from '../../types';
import { flat, toward } from '../geometry';
import { SHORT } from './data';

type Vec = Pick<PlayerState, 'x' | 'y' | 'z' | 'vx' | 'vz'>;

/** The yaw and pitch that bring `p`, under the ceiling, down on `q` as he goes now, the gravity `g`. */
export const diveAt = (p: Vec, q: Vec, g: number): { yaw: number; pitch: number } => {
  // From its feet once off the rock to the middle of him.
  const h = Math.max(0.1, p.y + CEILING.H - PLAYER_H - q.y - PLAYER_H / 2);
  const slow = WALL_KICK_SPEED / 2;
  let [down, yaw] = [CLING_LEAP, 0];
  for (let k = 0; k < 5; k++) {
    const t = (Math.sqrt(down * down + 2 * g * h) - down) / g;
    const [x, z] = [q.x + q.vx * t, q.z + q.vz * t];
    const go = Math.max(0, flat(p.x, p.z, x, z) - SHORT) / t;
    yaw = toward(p.x, p.z, x, z);
    down = Math.max(slow, Math.sqrt(Math.max(0, CLING_LEAP ** 2 - go * go)));
  }
  return { yaw, pitch: -Math.asin(down / CLING_LEAP) };
};
