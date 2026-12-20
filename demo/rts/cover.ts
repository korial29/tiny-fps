// Taking cover (lot 1d, 2026-12-20, after Ground Control): each fighter of a squad looks within
// COVER_R metres for a spot on his floor behind an obstacle (the world's brushes standing on it:
// air-conditioning units, chimneys, low walls, a canopy's pillars) that cuts the line from the
// threat. The shots meet the same brushes (world.ts ray(): plasma, rail, rockets): cover is the
// geometry's, no modifier. Behind one lower than a man, he crouches (half his height, heightOf()).
// No obstacle near: he stays where he is. Pure, no DOM (cover.test.ts).
import { ashore, navOf } from '../../src/shared/nav';
import type { Vec3 } from '../../src/shared/nav';
import { ray } from '../../src/shared/world';
import type { Brush, World } from '../../src/shared/world';
import {
  COVER_GAP,
  COVER_OFF,
  COVER_R,
  COVER_STEP,
  EYE_UP,
  LEVEL,
  LOW_UP,
  MIN_COVER,
  STAND_UP,
} from './data';

/** A fighter to put in cover: his id and where he stands. */
export interface Taker {
  id: number;
  at: Vec3;
}

/** Whether the line from `from` to `to` meets a brush short of `to`. */
export const blocked = (w: World, from: Vec3, to: Vec3): boolean => {
  const d: Vec3 = [to[0] - from[0], to[1] - from[1], to[2] - from[2]];
  const n = Math.hypot(...d);
  return n > 0 && ray(w, from, [d[0] / n, d[1] / n, d[2] / n], n) < n - 0.2;
};

/** The flat distance from (x, z) to a brush's footprint. */
const reach = (b: Brush, x: number, z: number) =>
  Math.hypot(Math.max(b.min[0] - x, 0, x - b.max[0]), Math.max(b.min[2] - z, 0, z - b.max[2]));

/** Spots along the faces of `b` that look away from `threat`, COVER_OFF out from them. */
const behind = (b: Brush, threat: Vec3, y: number): Vec3[] => {
  const cx = (b.min[0] + b.max[0]) / 2;
  const cz = (b.min[2] + b.max[2]) / 2;
  const out: Vec3[] = [];
  const along = (a: number, c: number) => {
    const n = Math.max(1, Math.round((c - a) / COVER_STEP));
    return Array.from({ length: n + 1 }, (_, i) => a + ((c - a) * i) / n);
  };
  // The far faces: the threat on the other side of their plane.
  if (threat[0] < b.min[0]) {
    along(b.min[2], b.max[2]).forEach(z => out.push([b.max[0] + COVER_OFF, y, z]));
  }
  if (threat[0] > b.max[0]) {
    along(b.min[2], b.max[2]).forEach(z => out.push([b.min[0] - COVER_OFF, y, z]));
  }
  if (threat[2] < b.min[2]) {
    along(b.min[0], b.max[0]).forEach(x => out.push([x, y, b.max[2] + COVER_OFF]));
  }
  if (threat[2] > b.max[2]) {
    along(b.min[0], b.max[0]).forEach(x => out.push([x, y, b.min[2] - COVER_OFF]));
  }
  // The middle of the far side first: the best shielded.
  return out.sort((p, q) => Math.hypot(p[0] - cx, p[2] - cz) - Math.hypot(q[0] - cx, q[2] - cz));
};

/**
 * Each fighter's cover from `threat` (an enemy's eyes' height is added): a spot behind a brush on
 * his floor within COVER_R, COVER_GAP from his mates', the nearest to him; `low` the ones whose
 * cover only hides them crouched. A fighter with none is left out (he stays where he is).
 */
export const coverFor = (
  w: World,
  takers: readonly Taker[],
  threat: Vec3,
): { spots: Map<number, Vec3>; low: Set<number> } => {
  const nav = navOf(w);
  const eye: Vec3 = [threat[0], threat[1] + EYE_UP, threat[2]];
  const spots = new Map<number, Vec3>();
  const low = new Set<number>();
  const taken: Vec3[] = [];
  for (const t of takers) {
    const [x, y, z] = t.at;
    let best: { at: Vec3; d: number; low: boolean } | undefined;
    for (const b of w.def.brushes) {
      // An obstacle stands on his floor and over his knees: not the roof under him.
      if (b.min[1] > y + LEVEL || b.max[1] < y + MIN_COVER || reach(b, x, z) > COVER_R) {
        continue;
      }
      for (const v of behind(b, threat, y)) {
        const on = ashore(nav, w, v);
        if (!on || Math.abs(on[1] - y) > LEVEL || Math.hypot(on[0] - v[0], on[2] - v[2]) > 0.5) {
          continue;
        }
        const d = Math.hypot(on[0] - x, on[2] - z);
        if (
          d > COVER_R ||
          (best && d >= best.d) ||
          taken.some(s => Math.hypot(s[0] - on[0], s[2] - on[2]) < COVER_GAP)
        ) {
          continue;
        }
        const stand = blocked(w, eye, [on[0], on[1] + STAND_UP, on[2]]);
        if (stand || blocked(w, eye, [on[0], on[1] + LOW_UP, on[2]])) {
          best = { at: on, d, low: !stand };
        }
      }
    }
    if (best) {
      spots.set(t.id, best.at);
      taken.push(best.at);
      if (best.low) {
        low.add(t.id);
      }
    }
  }
  return { spots, low };
};
