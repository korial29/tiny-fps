// The crawler's leap at a face, as geometry: where the face is, the arc's speeds that end there,
// whether a crawler in flight has reached it. No room in here (room: latch.ts).
import { TICK_HZ } from '../../constants/core';
import { eyeHeight } from '../../physics';
import type { PlayerState } from '../../types';
import type { Vec3 } from '../../nav';
import {
  CRAWLER_MID,
  LEAP_FAR,
  LEAP_HIT,
  LEAP_NEAR,
  LEAP_RISE,
  LEAP_SPARE,
  LEAP_SPEED,
} from './data';

/** A leap's start: the speeds (float32, as the physics keeps them) and the ticks it flies at most. */
export interface Arc {
  vx: number;
  vy: number;
  vz: number;
  ticks: number;
}

/** The face of `q`: his eye. */
export const faceOf = (q: PlayerState): Vec3 => [q.x, q.y + eyeHeight(q), q.z];

/** The middle of the crawler `c`'s body. */
export const midOf = (c: PlayerState): Vec3 => [c.x, c.y + CRAWLER_MID, c.z];

/** Whether the crawler `c` in flight has reached the face of `q` (LEAP_HIT). */
export const onFace = (c: PlayerState, q: PlayerState): boolean => {
  const [a, b] = [midOf(c), faceOf(q)];
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) <= LEAP_HIT;
};

/**
 * The arc from the crawler `c` to the face of `q` under the gravity `g` (m/s²): LEAP_SPEED along
 * the ground, the vertical speed that ends it at the face. Nothing when he is nearer than LEAP_NEAR,
 * further than LEAP_FAR, or his face more than LEAP_RISE over or under its body.
 */
export const arcTo = (c: PlayerState, q: PlayerState, g: number): Arc | undefined => {
  const [dx, dz] = [q.x - c.x, q.z - c.z];
  const d = Math.hypot(dx, dz);
  const dy = faceOf(q)[1] - midOf(c)[1];
  if (d < LEAP_NEAR || d > LEAP_FAR || Math.abs(dy) > LEAP_RISE) {
    return undefined;
  }
  const t = d / LEAP_SPEED;
  const f = Math.fround;
  return {
    vx: f((dx / d) * LEAP_SPEED),
    vy: f(dy / t + 0.5 * g * t),
    vz: f((dz / d) * LEAP_SPEED),
    ticks: Math.ceil(t * TICK_HZ) + LEAP_SPARE,
  };
};
