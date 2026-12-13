// The rail gun's beam (the user, 2026-11-07): instant, from the eye along the look to the first
// wall, or the first enemy body on the way, or one near the way in sight (2026-12-12). The host
// resolves it against the enemies as the shooter saw them; every client draws it the same way. No DOM, no Node API.
import { RAIL_RANGE, RAIL_SEEK_FAR, RAIL_SEEK_NEAR } from './constants/guns';
import { eyeHeight } from './physics';
import { cylinder } from './plasma';
import { girthOf, tallOf } from './survival/crawler/body';
import type { PlayerState } from './types';
import { hidden, ray } from './world';
import type { World } from './world';

type Vec3 = [number, number, number];

/**
 * Where the look o + d s (s from 0 to `t`) comes nearest the body of `f` (a cylinder of radius r,
 * height h): `s` along the look, `gap` from the look to his skin, `at` the point of his skin
 * nearest the look. The nearest points of the look and of his axis, as in Ericson's
 * segment-to-segment closest points, the axis upright.
 */
const nearest = (
  o: Vec3,
  d: Vec3,
  t: number,
  f: PlayerState,
  r: number,
  h: number,
): { s: number; gap: number; at: Vec3 } => {
  const q: Vec3 = [o[0] - f.x, o[1] - f.y, o[2] - f.z];
  const [b, c] = [d[1], d[0] * q[0] + d[1] * q[1] + d[2] * q[2]];
  const clamp = (v: number) => Math.min(Math.max(v, 0), t);
  const det = 1 - b * b;
  let s = det > 1e-9 ? clamp((b * q[1] - c) / det) : 0;
  let u = b * s + q[1];
  if (u < 0) {
    [u, s] = [0, clamp(-c)];
  } else if (u > h) {
    [u, s] = [h, clamp(b * h - c)];
  }
  const v: Vec3 = [q[0] + d[0] * s, q[1] + d[1] * s - u, q[2] + d[2] * s];
  const len = Math.hypot(...v);
  const k = len > 0 ? Math.min(r, len) / len : 0;
  return {
    s,
    gap: len - r,
    at: [f.x + v[0] * k, f.y + u + v[1] * k, f.z + v[2] * k],
  };
};

/**
 * The beam `p` fires along his look, turned by `drift` (yaw, pitch): where it starts (his eye), its
 * unit direction, how far it goes (to the first brush, or `range`) and the enemy of `foes` it
 * holds, with `at` the point of his body the bolt ends on. A foe the thin look enters comes first,
 * the nearest; else with `seek` (the rail gun's bolt, the user 2026-12-12) the nearest whose body
 * comes within RAIL_SEEK_NEAR to RAIL_SEEK_FAR of the look before the wall, in sight of the eye.
 * `t` is then how far along the look the bolt reaches him.
 */
export const beam = (
  w: World,
  p: PlayerState,
  foes: PlayerState[] = [],
  range = RAIL_RANGE,
  [dy, dp] = [0, 0],
  seek = true,
): { o: Vec3; d: Vec3; t: number; hit?: PlayerState; at?: Vec3 } => {
  const o: Vec3 = [p.x, p.y + eyeHeight(p), p.z];
  const [yaw, pitch] = [p.yaw + dy, p.pitch + dp];
  const cp = Math.cos(pitch);
  const d: Vec3 = [-Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp];
  const wall = ray(w, o, d, range);
  let t = wall;
  let hit: PlayerState | undefined;
  for (const f of foes) {
    const u = cylinder(o, d, f, girthOf(f), tallOf(f));
    if (u < t) {
      [t, hit] = [u, f];
    }
  }
  if (hit) {
    return { o, d, t, hit, at: [0, 1, 2].map(i => o[i] + d[i] * t) as Vec3 };
  }
  if (!seek) {
    return { o, d, t };
  }
  let at: Vec3 | undefined;
  for (const f of foes) {
    const n = nearest(o, d, wall, f, girthOf(f), tallOf(f));
    const margin = RAIL_SEEK_NEAR + ((RAIL_SEEK_FAR - RAIL_SEEK_NEAR) * n.s) / RAIL_RANGE;
    // Not behind the eye, nor round a corner or through a wall: the eye sees the point a little
    // above his feet, so the ground he stands on does not hide it.
    const seen: Vec3 = [n.at[0], Math.max(n.at[1], f.y + 0.1), n.at[2]];
    if (n.s > 0 && n.s < t && n.gap <= margin && !hidden(w, o, seen)) {
      [t, hit, at] = [n.s, f, n.at];
    }
  }
  return { o, d, t, hit, at };
};
