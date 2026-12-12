// The crawler's leap at a face, as geometry: where the face is, the arc's speeds that end there,
// whether a crawler in flight has reached it. No room in here (room: latch.ts).
import { TICK_HZ } from '../../constants/core';
import { eyeHeight } from '../../physics';
import type { PlayerState } from '../../types';
import type { Vec3 } from '../../nav';
import {
  CRAWLER_MID,
  FACE_DY,
  FACE_OFF,
  FACE_REACH,
  LEAP_FAR,
  LEAP_RISE,
  LEAP_SHORT,
  LEAP_SPARE,
  LEAP_SPEED,
  LEAP_STEER,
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

/**
 * Whether the crawler `c` in flight has reached the face of `q`: within FACE_REACH of his axis,
 * where his body stops its own, and FACE_DY of his eyes' height.
 */
export const onFace = (c: PlayerState, q: PlayerState): boolean => {
  const [a, b] = [midOf(c), faceOf(q)];
  return Math.hypot(a[0] - b[0], a[2] - b[2]) <= FACE_REACH && Math.abs(a[1] - b[1]) <= FACE_DY;
};

/**
 * The arc from the crawler `c` to the face of `q` under the gravity `g` (m/s²): to FACE_OFF short
 * of his axis, where his body meets its own, at LEAP_SPEED along the ground but in LEAP_SHORT s at
 * least, with the vertical speed that ends it at his eyes' height. Nothing when he is further than
 * LEAP_FAR, or his face more than LEAP_RISE over or under its body.
 */
export const arcTo = (c: PlayerState, q: PlayerState, g: number): Arc | undefined => {
  const dy = faceOf(q)[1] - midOf(c)[1];
  if (Math.hypot(q.x - c.x, q.z - c.z) > LEAP_FAR || Math.abs(dy) > LEAP_RISE) {
    return undefined;
  }
  // Where he will be when it gets there, on his way along the ground (the playtest, 2026-12-12:
  // aimed where he stood, more than half the leaps at a man on the move missed).
  let [dx, dz, d, go, t] = [0, 0, 0, 0, 0];
  for (let k = 0; k < 3; k++) {
    [dx, dz] = [q.x + q.vx * t - c.x, q.z + q.vz * t - c.z];
    d = Math.hypot(dx, dz);
    go = Math.max(0, d - FACE_OFF);
    t = Math.max(go / LEAP_SPEED, LEAP_SHORT);
  }
  const [ux, uz] = d > 1e-3 ? [dx / d, dz / d] : [0, 0];
  const f = Math.fround;
  return {
    vx: f((ux * go) / t),
    vy: f(dy / t + 0.5 * g * t),
    vz: f((uz * go) / t),
    ticks: Math.ceil(t * TICK_HZ) + LEAP_SPARE,
  };
};

/**
 * One tick of the crawler `c` in flight at `q`'s face, `left` ticks before its arc ends: its
 * horizontal speed turns by LEAP_STEER at most toward the one that ends FACE_OFF short of him.
 */
export const steer = (c: PlayerState, q: PlayerState, left: number): void => {
  const [dx, dz] = [q.x - c.x, q.z - c.z];
  const d = Math.hypot(dx, dz);
  if (d < 1e-3) {
    return;
  }
  const t = Math.max(left, 1) / TICK_HZ;
  const go = Math.max(0, d - FACE_OFF) / t;
  const [wx, wz] = [(dx / d) * go + q.vx, (dz / d) * go + q.vz];
  const [ex, ez] = [wx - c.vx, wz - c.vz];
  const e = Math.hypot(ex, ez);
  const k = Math.min(1, LEAP_STEER / TICK_HZ / Math.max(e, 1e-6));
  c.vx = Math.fround(c.vx + ex * k);
  c.vz = Math.fround(c.vz + ez * k);
};
