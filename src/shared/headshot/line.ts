// Whether a shot's line meets a body's head (the user, 2026-12-09): the hitbox stays the body's
// cylinder; the head is a thinner one inside it, round its axis, from HEAD_FROM of the height up.
// One test for the balls (room/shots.ts) and the rail gun's beam (room/melee.ts). No DOM, no Node API.
import { HEAD_FROM } from '../constants/guns';
import { CEILING, CEILING_HEAD } from '../constants/health';
import { forward } from '../physics/maths';
import { overhead } from '../physics/state';
import { headOf } from '../survival/crawler/body';
import type { PlayerState } from '../types';

type Vec3 = readonly [number, number, number];

/** The head of one flat under a ceiling: a ball ahead of it, where it is drawn (CEILING_HEAD). */
const prone = (f: PlayerState, o: Vec3, d: Vec3): boolean => {
  const [fx, fz] = forward(f.yaw);
  const { AHEAD, UNDER, R } = CEILING_HEAD;
  const [x, y, z] = [
    f.x + fx * AHEAD - o[0],
    f.y + CEILING.H - UNDER - o[1],
    f.z + fz * AHEAD - o[2],
  ];
  const t = Math.max(0, x * d[0] + y * d[1] + z * d[2]);
  return (x - d[0] * t) ** 2 + (y - d[1] * t) ** 2 + (z - d[2] * t) ** 2 <= R * R;
};

/**
 * Whether the line from `o` along the unit `d` passes within the head's radius (HEAD_R, headOf()) of the vertical axis of `f`
 * at HEAD_FROM of his height or over: where it comes closest to the axis on the part of it inside
 * his body's cylinder of radius `reach` (the one the hit was found with), so a shot that enters
 * by the side of the cylinder's top is not taken for one through the head. The projectile's own
 * radius does not widen HEAD_R: the head is the line's, a precise target.
 */
export const headOn = (f: PlayerState, o: Vec3, d: Vec3, reach: number): boolean => {
  if (f.dread || f.kaze || f.shrine) {
    // A machine: no head (its reactor is its weak spot, boss/dread/armour.ts). Nor for a goddess or a shrine:
    // the hits from the air are what counts more on her (boss/kaze/data.ts AIR).
    return false;
  }
  if (overhead(f)) {
    return prone(f, o, d);
  }
  const [r, h] = headOf(f);
  const [px, pz] = [o[0] - f.x, o[2] - f.z];
  const flat = d[0] * d[0] + d[2] * d[2];
  // The span of the line inside the cylinder: across its round side, then between its caps.
  let [lo, hi] = [-Infinity, Infinity];
  if (flat > 1e-12) {
    const mid = -(px * d[0] + pz * d[2]) / flat;
    const miss = (px + d[0] * mid) ** 2 + (pz + d[2] * mid) ** 2;
    const half = Math.sqrt(Math.max(0, reach * reach - miss) / flat);
    [lo, hi] = [mid - half, mid + half];
  }
  if (Math.abs(d[1]) > 1e-12) {
    const [a, b] = [(f.y - o[1]) / d[1], (f.y + h - o[1]) / d[1]];
    [lo, hi] = [Math.max(lo, Math.min(a, b)), Math.min(hi, Math.max(a, b))];
  }
  // Closest to the axis within that span (the distance falls then rises along the line).
  const mid = flat > 1e-12 ? -(px * d[0] + pz * d[2]) / flat : 0;
  const t = Math.min(Math.max(mid, Math.min(lo, hi)), hi);
  const [x, y, z] = [px + d[0] * t, o[1] + d[1] * t, pz + d[2] * t];
  return x * x + z * z <= r * r && (y - f.y) / h >= HEAD_FROM;
};
