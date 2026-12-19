// The VIP's route on a map, host and test code only (it reads the nav, which the browser entry does
// not carry): the nav's way from red's flag stand to blue's, drawn once per world, and where along
// it a body stands. The client gets the extraction from the roster (protocol/text.ts).
import { PLAYER_H } from '../constants/core';
import { navOf, path } from '../nav';
import type { World } from '../world';
import { ESCORTS, EXTRACT_R, ROUTE_AHEAD, ROUTE_NEAR, STOPPERS } from './data';
import type { Vec3 } from '.';

/** The route: its corners from red's stand on, the metres along it at each, and the extraction. */
export interface Route {
  points: Vec3[];
  /** Metres along the route at each point: 0 at the first, `length` at the last. */
  along: number[];
  /**
   * The kind of the nav's leg (routes/legs.ts) that gets to each point: 'go' for a run-up, 'leap'
   * for a leap…; '' for a walk, and at the first point. The bots keep together over them (bot/vip/).
   */
  legs: string[];
  length: number;
  /** Blue's flag stand: where the VIP is out. */
  extract: Vec3;
}

const routes = new WeakMap<World, Route>();

const dist = (a: Vec3, b: Vec3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/**
 * The route of world `w`, drawn once: the nav's way (nav/path.ts) from red's flag stand to blue's.
 * Where no way gets there (ROOFTOPS' roofs are apart for the nav), it ends at the nearest point it
 * gets to, and the VIP cannot be extracted.
 */
export const routeOf = (w: World): Route => {
  let out = routes.get(w);
  if (!out) {
    const [from, extract] = [w.def.teams[ESCORTS].base, w.def.teams[STOPPERS].base];
    const points: Vec3[] = [[...from]];
    const legs = [''];
    for (const st of path(navOf(w), w, from, extract)) {
      if (dist(st.to, points.at(-1)!) > 0.01) {
        points.push([...st.to]);
        legs.push(st.leg?.k ?? '');
      }
    }
    const along = [0];
    for (let i = 1; i < points.length; i++) {
      along.push(along[i - 1] + dist(points[i - 1], points[i]));
    }
    out = { points, along, legs, length: along.at(-1)!, extract: [...extract] };
    routes.set(w, out);
  }
  return out;
};

/**
 * Metres along `r` at the point of it nearest `at`, among its stretches that start no more than
 * ROUTE_AHEAD past `best` (his progress so far); `best` when none of them is within ROUTE_NEAR.
 */
export const alongOf = (r: Route, at: Vec3, best: number): number => {
  let [out, near] = [best, ROUTE_NEAR];
  for (let i = 1; i < r.points.length && r.along[i - 1] <= best + ROUTE_AHEAD; i++) {
    const [a, b] = [r.points[i - 1], r.points[i]];
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const len2 = d[0] * d[0] + d[1] * d[1] + d[2] * d[2] || 1;
    const t = Math.max(
      0,
      Math.min(1, ((at[0] - a[0]) * d[0] + (at[1] - a[1]) * d[1] + (at[2] - a[2]) * d[2]) / len2),
    );
    const e = dist(at, [a[0] + d[0] * t, a[1] + d[1] * t, a[2] + d[2] * t]);
    if (e <= near) {
      [out, near] = [r.along[i - 1] + t * (r.along[i] - r.along[i - 1]), e];
    }
  }
  return out;
};

/** The last corner of `r` at or before `best` metres along it: a floor, where a downed VIP comes back. */
export const spotOf = (r: Route, best: number): Vec3 => {
  let i = 0;
  while (i + 1 < r.points.length && r.along[i + 1] <= best) {
    i++;
  }
  return r.points[i];
};

/** Whether feet at `at` are out at the extraction: within EXTRACT_R of it sideways, and at its height. */
export const extracted = (r: Route, at: Vec3): boolean =>
  Math.hypot(at[0] - r.extract[0], at[2] - r.extract[2]) <= EXTRACT_R &&
  Math.abs(at[1] - r.extract[1]) < PLAYER_H;
