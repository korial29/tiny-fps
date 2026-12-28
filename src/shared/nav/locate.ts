import { PLAYER_R, STEP_H } from '../constants/core';
import { key } from '../world';
import type { World } from '../world';
import type { Nav, Poly, Vec3 } from './types';
import { CELL } from './constants';
import { barred, flat, heightAt } from './geometry';
import { cells } from './portals';

/**
 * A rectangle with (x, z) on or within `m` of it and its floor the highest not over y + 0.6, else
 * -1. One the point is on comes before one it is only near, unless that one is a step higher (a
 * ledge the body's edge is on): beside a sliver of floor, a body is on the sliver.
 */
export const under = (nav: Nav, w: World, x: number, y: number, z: number, m: number): number => {
  let best = -1;
  let top = -Infinity;
  let on = false;
  for (const i of nav.grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? []) {
    const p = nav.polys[i];
    const q = p.q;
    if (barred(w, p) || x < q[0] - m || x > q[2] + m || z < q[1] - m || z > q[3] + m) {
      continue;
    }
    const h = heightAt(w, p, Math.min(Math.max(x, q[0]), q[2]), Math.min(Math.max(z, q[1]), q[3]));
    const inside = x >= q[0] && x <= q[2] && z >= q[1] && z <= q[3];
    if (h <= y + 0.6 && h > top + (inside === on ? 0 : inside ? -STEP_H : STEP_H)) {
      [best, top, on] = [i, h, inside];
    }
  }
  return best;
};

/** Whether a body at (x, y, z) is under something too low to stand (Poly.low). */
export const stoops = (nav: Nav, w: World, x: number, y: number, z: number): boolean => {
  const i = under(nav, w, x, y, z, 0);
  return i >= 0 && !!nav.polys[i].low;
};

/** The point of a rectangle nearest (x, z), on its floor. */
export const onto = (w: World, p: Poly, x: number, z: number): Vec3 => {
  const [cx, cz] = [Math.min(Math.max(x, p.q[0]), p.q[2]), Math.min(Math.max(z, p.q[1]), p.q[3])];
  return [cx, heightAt(w, p, cx, cz), cz];
};

/** Metres to the nearest floor of a body on none, and how far above and below him it may be. */
const NEAR = 6;
const ABOVE = 2.2;
const BELOW = 8;

/**
 * The rectangle a body at `v` stands on, or the nearest one within `near` metres, at most `above`
 * over it and BELOW under it, as (index, the point of it to walk to); -1 when none.
 */
export const locate = (nav: Nav, w: World, v: Vec3, above = ABOVE, near = NEAR): [number, Vec3] => {
  const i = under(nav, w, v[0], v[1], v[2], PLAYER_R);
  if (i >= 0 && heightAt(w, nav.polys[i], v[0], v[2]) > v[1] - 1.5) {
    return [i, onto(w, nav.polys[i], v[0], v[2])];
  }
  let best = -1;
  let least = Infinity;
  let pt: Vec3 = v;
  const seen = new Set<number>();
  cells([v[0], v[2], v[0], v[2]], near, k => {
    for (const j of nav.grid.get(k) ?? []) {
      if (seen.has(j)) {
        continue;
      }
      seen.add(j);
      if (barred(w, nav.polys[j])) {
        continue;
      }
      const o = onto(w, nav.polys[j], v[0], v[2]);
      const d = flat(v[0], v[2], o[0], o[2]) + Math.abs(o[1] - v[1]);
      if (d < least && o[1] - v[1] <= above && v[1] - o[1] <= BELOW) {
        [best, least, pt] = [j, d, o];
      }
    }
  });
  return [least <= near ? best : -1, pt];
};

/**
 * Where a swimmer at `v` gets out: the nearest floor no higher than a step over his feet, within
 * twice NEAR. He neither jumps nor climbs in the water, so a float's or a box's top is no way out.
 */
export const ashore = (nav: Nav, w: World, v: Vec3): Vec3 | undefined => {
  const [i, on] = locate(nav, w, v, STEP_H, 2 * NEAR);
  return i < 0 ? undefined : on;
};
