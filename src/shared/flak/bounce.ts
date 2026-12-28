// A flak shard's flight (the user, 2026-12-01): straight as a ball, but off a brush it bounces, the
// way a ray of light leaves a mirror, up to FLAK_BOUNCES times, and its path ends at FLAK_RANGE.
// Deterministic and in float32, so the shooter's client can fly his own the same way. No DOM, no
// Node API.
import { FLAK_BOUNCES } from './constants';
import { fly, radiusOf } from '../plasma';
import type { Flying } from '../plasma';
import type { PlayerState } from '../types';
import { ray } from '../world';
import type { World } from '../world';

type Vec3 = [number, number, number];

/** Metres a shard steps back along its flight off the face it met, so it does not start inside it. */
const BACK = 1e-3;
/**
 * Metres past the sphere's radius the face it met is looked for from there, along each axis. Past
 * the radius: ray() finds a brush only in the grid cells the ray crosses, and the grown face is
 * the radius short of the brush's own cell.
 */
const PROBE = 0.05;

/**
 * The axis (0 x, 1 y, 2 z) of the face a sphere of radius `r` going along `d` has just met, just
 * short of it at `at`: the nearest brush or ground ahead along one axis, moving as `d` does on it.
 * -1 when none is that near (the edge of space stopped it, not a brush).
 */
export const faceOf = (w: World, at: Vec3, d: Vec3, r: number): number => {
  let [best, axis] = [r + PROBE, -1];
  for (let a = 0; a < 3; a++) {
    if (!d[a]) {
      continue;
    }
    const e: Vec3 = [0, 0, 0];
    e[a] = Math.sign(d[a]);
    const t = ray(w, at, e, r + PROBE, r);
    if (t < best) {
      [best, axis] = [t, a];
    }
  }
  return axis;
};

/**
 * Flies the shard `b` on by `m` metres (fly(), against the map and `foes`): when a brush stops it
 * with path left and fewer than FLAK_BOUNCES bounces, it turns off that brush's face, the
 * component of its flight across the face reversed at the same speed, and goes on with the rest of
 * the `m` metres. It bursts on a brush after its last bounce, on a foe, or at the end of its path.
 * Returns the foe it burst on.
 */
export const ricochet = (
  w: World,
  b: Flying,
  m: number,
  foes: PlayerState[],
): PlayerState | undefined => {
  const f = Math.fround;
  let go = m;
  let hit: PlayerState | undefined;
  for (;;) {
    const before = b.left;
    hit = fly(w, b, go, foes);
    go -= before - b.left;
    if (hit || !b.burst || b.left <= 0 || (b.bounces ?? 0) >= FLAK_BOUNCES) {
      break;
    }
    const d: Vec3 = [b.dx, b.dy, b.dz];
    const at: Vec3 = [b.x - d[0] * BACK, b.y - d[1] * BACK, b.z - d[2] * BACK];
    const axis = faceOf(w, at, d, radiusOf(b));
    if (axis < 0) {
      break;
    }
    d[axis] = -d[axis];
    [b.dx, b.dy, b.dz] = d;
    [b.x, b.y, b.z] = at;
    b.burst = false;
    b.bounces = (b.bounces ?? 0) + 1;
    (b.met ??= []).push(at);
    if (go <= 0) {
      break;
    }
  }
  [b.x, b.y, b.z, b.dx, b.dy, b.dz, b.left] = [b.x, b.y, b.z, b.dx, b.dy, b.dz, b.left].map(f);
  b.burst ||= b.left <= 0;
  return hit;
};
