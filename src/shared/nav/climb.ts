// The xenomorph's climbs (its own mesh, `navOf(w, true)`; the user, 2026-12-02: it has no limit
// on a wall): the checks that a wall between two floors is one it climbs with the real physics.
import { CLING_HOLD } from '../constants/health';
import { PLAYER_H, PLAYER_R, STEP_H } from '../constants/core';
import { TOWARD } from '../physics';
import { clear } from '../physics/collision';
import { holdAt, wallGap } from '../physics/probe';
import type { World } from '../world';

/**
 * Metres off a wall's face its foot is, the metres between the heights where its hold on the wall
 * is checked, the metres each way along the wall it must have clear, and the seconds a climb costs
 * on top of its height at PACE.
 */
export const FOOT = PLAYER_R + 0.1;
const RUNG = 0.5;
const SIDLE = 0.05;
export const CLIMB_COST = 1;
/** The lowest wall it climbs: a lower one it jumps up as a man does (it holds no wall under its head). */
export const CLIMB_MIN = PLAYER_H + STEP_H;

/**
 * Whether the xenomorph takes hold of a wall from its foot at (x, lo, z) on `side` (one box from
 * its knees to its head, as clingTo wants) and holds it up to where the top is under its head,
 * with no box over it on the way (a cornice, a balcony).
 */
export const holds = (
  w: World,
  x: number,
  z: number,
  side: number,
  lo: number,
  hi: number,
): boolean => {
  const start = wallGap({ x, y: lo, z }, w, side, true);
  if (start === undefined) {
    return false;
  }
  // It walks in to touch the wall, then is drawn in to the nearest face it holds as it goes.
  const [nx, nz] = TOWARD[side];
  let [cx, cz] = [x + nx * start, z + nz * start];
  for (let y = lo; y <= Math.max(lo, hi - PLAYER_H + CLING_HOLD); y += RUNG) {
    const hold = holdAt({ x: cx, y, z: cz }, w, side);
    if (!hold) {
      return false;
    }
    [cx, cz] = [cx + nx * hold.gap, cz + nz * hold.gap];
    // A lip over the face it hangs from stops it there, and a box it grazes beside it (a stair's
    // narrow face): SIDLE each way along the wall is clear too.
    for (const k of [-SIDLE, 0, SIDLE]) {
      if (!clear(w, cx - nz * k, cz + nx * k, y + STEP_H, y + PLAYER_H)) {
        return false;
      }
    }
  }
  return true;
};

/**
 * Whether the body stands up at (x, hi, z) on a top, where cling pulls it onto from the wall, with
 * SIDLE clear each way along the wall (axis `n` across it): it grazes nothing beside it.
 */
export const roomy = (w: World, [x, z]: [number, number], n: number, hi: number): boolean =>
  [-SIDLE, 0, SIDLE].every(k =>
    clear(w, x + (n ? k : 0), z + (n ? 0 : k), hi + 0.01, hi + PLAYER_H),
  );
