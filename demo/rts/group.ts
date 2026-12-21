// Several squads sent to one spot (the user, 2026-12-21: all the squads selected at once): each a
// place of its own beside the others across their way, so that they do not pile up. No DOM.
import type { Vec3 } from '../../src/shared/nav';
import { POINT_R } from '../../src/shared/tactics/data';

/** Metres between two squads' spots: in the open, and on a control point (all within POINT_R of it). */
export const [GROUP_GAP, GROUP_POINT_GAP] = [8, 2.5];

/** Metres from its spot under which a squad sent there stands on it. */
export const STANDS = 5;

/**
 * The spots of `n` squads sent to `at`, facing `yaw` (0 faces -z), from left to right; `points` the
 * control points' middles.
 */
export const groupSpots = (
  at: Vec3,
  yaw: number,
  n: number,
  points: readonly { at: Vec3 }[],
): Vec3[] => {
  const on = points.some(p => Math.hypot(p.at[0] - at[0], p.at[2] - at[2]) <= POINT_R);
  const gap = on ? GROUP_POINT_GAP : GROUP_GAP;
  return Array.from({ length: n }, (_, k) => {
    const d = (k - (n - 1) / 2) * gap;
    return [at[0] + Math.cos(yaw) * d, at[1], at[2] - Math.sin(yaw) * d];
  });
};
