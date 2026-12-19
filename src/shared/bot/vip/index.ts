// The bots in escort (mode 'escort', vip/): the roles of each team round the VIP, and the spots
// they stand at along his route. Pure: the room deals the roles once a tick (room/bots.ts), the bot
// goes by them (vip/goal.ts).
import { EYE } from '../../constants/core';
import { locate, navOf } from '../../nav';
import type { Vec3 } from '../../nav';
import { ESCORTS, ROUTE_NEAR } from '../../vip/data';
import { spotOf } from '../../vip/route';
import type { Route } from '../../vip/route';
import { floorAt } from '../../physics';
import { hidden } from '../../world';
import type { World } from '../../world';
import { KEEP } from '../constants';
import { flat, toward } from '../geometry';
import type { Role, Seen, Squad } from '../types';
import {
  AMBUSH_RAYS,
  AMBUSH_SIDE,
  GUARDS,
  GUARD_AHEAD,
  GUARD_BEHIND,
  GUARD_SIDE,
  HARASS_SHARE,
  HIGH_IN,
  HIGH_OUT,
  HIGH_RAYS,
  HIGH_SPOTS,
  HIGH_STEP,
  HIGH_UP,
  LEG_NEAR,
  WAY_LOOK,
} from './data';

/**
 * What a bot knows of an escort match: the VIP's id (-1 before he is chosen), whether he is
 * escorted, the extraction, his route, his progress along it (`best`) and where along it he stands
 * now (`along`; `best` while he is down or off it).
 */
export interface VipSight {
  id: number;
  escorted: boolean;
  extract: Vec3;
  route: Route;
  best: number;
  along: number;
}

/** Where the VIP is to be guarded or stopped: where he stands, or his comeback spot while he is down. */
export const placeOf = (v: VipSight, vip: Seen | undefined): Vec3 =>
  vip && !vip.state.down ? [vip.state.x, vip.state.y, vip.state.z] : spotOf(v.route, v.best);

/**
 * A team's roles this tick, the same in every bot's head, by the bots' distance to the VIP's place
 * (placeOf()); a tie goes to the lower id, and a bot that had the near role in `last` counts KEEP
 * metres nearer, so that roles do not flip between two bots at the same distance. Red: the GUARDS
 * nearest him 'bodyguard', the others 'scout'. Blue: the nearest floor(n × HARASS_SHARE) 'harass',
 * the others 'ambush'. The VIP takes no role; none before he is chosen.
 */
export const vipSquad = (
  team: number,
  players: readonly Seen[],
  v: VipSight,
  last?: Squad,
): Squad => {
  const roles = new Map<number, Role>();
  if (v.id < 0) {
    return { roles };
  }
  const [x, , z] = placeOf(
    v,
    players.find(o => o.id === v.id),
  );
  const guards = team === ESCORTS;
  const near: Role = guards ? 'bodyguard' : 'harass';
  // Sorted by id, so a tie goes the same way in every head (the sort keeps the order).
  const free = players
    .filter(o => o.team === team && o.bot && !o.state.down && o.id !== v.id)
    .sort((a, b) => a.id - b.id)
    .map(o => ({
      o,
      d: flat(o.state.x, o.state.z, x, z) - (last?.roles.get(o.id) === near ? KEEP : 0),
    }))
    .sort((a, b) => a.d - b.d);
  const n = guards ? Math.min(GUARDS, free.length) : Math.floor(free.length * HARASS_SHARE);
  free.forEach(({ o }, k) => roles.set(o.id, k < n ? near : guards ? 'scout' : 'ambush'));
  return { roles };
};

/** Bot `id`'s place among the bots of `roles` with role `role`, the lower id first. */
export const rankOf = (roles: ReadonlyMap<number, Role>, id: number, role: Role): number => {
  let below = 0;
  for (const [k, r] of roles) {
    if (r === role && k < id) {
      below++;
    }
  }
  return below;
};

/** The point `along` metres along `r` (clamped to its ends), and the yaw of the stretch it is on. */
export const pointAt = (r: Route, along: number): { at: Vec3; yaw: number } => {
  const { points } = r;
  let i = 1;
  while (i < points.length - 1 && r.along[i] < along) {
    i++;
  }
  const [a, b] = [points[i - 1], points[Math.min(i, points.length - 1)]];
  const span = r.along[Math.min(i, points.length - 1)] - r.along[i - 1];
  const t = span > 0 ? Math.max(0, Math.min(1, (along - r.along[i - 1]) / span)) : 0;
  const at: Vec3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  // Yaw 0 faces -z.
  return { at, yaw: Math.atan2(-(b[0] - a[0]), -(b[2] - a[2])) };
};

/** `v` moved `side` metres to the right of the yaw `yaw` and `ahead` metres along it. */
const offset = (v: Vec3, yaw: number, ahead: number, side: number): Vec3 => [
  v[0] - ahead * Math.sin(yaw) + side * Math.cos(yaw),
  v[1],
  v[2] - ahead * Math.cos(yaw) - side * Math.sin(yaw),
];

/** `v` on the mesh when the mesh has a floor under it within half a metre, else undefined. */
export const onMesh = (w: World, v: Vec3, climbs = false): Vec3 | undefined => {
  const [i, on] = locate(navOf(w, climbs), w, v);
  return i >= 0 && on[1] > w.def.floor && flat(on[0], on[2], v[0], v[2]) < 0.5 ? on : undefined;
};

/**
 * The way the VIP at `place`, `along` metres along `r`, goes on: the yaw from him toward the route's
 * point WAY_LOOK metres on, so that it holds where he stands off the route (his spawn, a dodge).
 */
export const wayOf = (r: Route, along: number, place: Vec3): number => {
  const { at, yaw } = pointAt(r, along + WAY_LOOK);
  return flat(place[0], place[2], at[0], at[2]) > 0.5
    ? toward(place[0], place[2], at[0], at[2])
    : yaw;
};

/**
 * A guard's spot round the VIP at `place` going along the yaw `way` (wayOf()): the first guard
 * (`rank` 0) GUARD_AHEAD on and GUARD_SIDE to his right, the second GUARD_BEHIND back and
 * GUARD_SIDE to his left. His place itself where the mesh has no floor there (a leap's gap).
 */
export const guardSpot = (
  w: World,
  place: Vec3,
  way: number,
  rank: number,
  climbs = false,
): Vec3 => {
  const ahead = rank % 2 === 0;
  const spot = ahead
    ? offset(place, way, GUARD_AHEAD, GUARD_SIDE)
    : offset(place, way, -GUARD_BEHIND, -GUARD_SIDE);
  return onMesh(w, spot, climbs) ?? place;
};

/**
 * Where the guards go together with the VIP at `place`, `along` metres along `r`, while he is on a
 * leg of it or within LEG_NEAR metres of one: its end, past the leap a run-up leads to. Undefined
 * elsewhere, and when he stands ROUTE_NEAR or more off the route (fallen off it). A way planned
 * there takes the run-up and the leap with him, where a guard after his place ran back to the
 * run-up's start each time he moved, and he waited for it on the far roof.
 */
export const landingOf = (r: Route, along: number, place: Vec3): Vec3 | undefined => {
  const [x, y, z] = pointAt(r, along).at;
  if (Math.hypot(place[0] - x, place[1] - y, place[2] - z) >= ROUTE_NEAR) {
    return undefined;
  }
  const last = r.points.length - 1;
  let i = 1;
  while (i < last && r.along[i] <= along) {
    i++;
  }
  let j = r.legs[i] ? i : i < last && r.legs[i + 1] && r.along[i] - along < LEG_NEAR ? i + 1 : -1;
  if (j < 0) {
    return undefined;
  }
  while (j < last && r.legs[j] === 'go' && r.legs[j + 1]) {
    j++;
  }
  return r.points[j];
};

/**
 * The first point of the mesh on `r` from `along` metres back toward `from` metres, two metres at a
 * time: a spot along the route that is not over a leap's gap. The route's point at `from` with none.
 */
export const routeSpot = (
  w: World,
  r: Route,
  along: number,
  from: number,
  climbs = false,
): Vec3 => {
  for (let d = Math.min(along, r.length); d > from; d -= 2) {
    const on = onMesh(w, pointAt(r, d).at, climbs);
    if (on) {
      return on;
    }
  }
  return pointAt(r, from).at;
};

const highs = new WeakMap<Route, Vec3[]>();

/**
 * The high ground near the extraction of `r`: the HIGH_SPOTS highest points of the mesh on rings
 * HIGH_IN to HIGH_OUT metres round it, on the floor under HIGH_UP metres above it, the extraction itself with none. Worked out once a route;
 * the first found wins a tie.
 */
export const highGround = (w: World, r: Route): Vec3[] => {
  let out = highs.get(r);
  if (!out) {
    const all: Vec3[] = [];
    for (let d = HIGH_IN; d <= HIGH_OUT; d += HIGH_STEP) {
      for (let k = 0; k < HIGH_RAYS; k++) {
        const [x, , z] = offset(r.extract, (2 * Math.PI * k) / HIGH_RAYS, d, 0);
        const on = onMesh(w, [x, floorAt(w, x, z, r.extract[1] + HIGH_UP), z]);
        if (on) {
          all.push(on);
        }
      }
    }
    out = all
      .map((v, k) => ({ v, k }))
      .sort((a, b) => b.v[1] - a.v[1] || a.k - b.k)
      .slice(0, HIGH_SPOTS)
      .map(({ v }) => v);
    if (!out.length) {
      out.push(r.extract);
    }
    highs.set(r, out);
  }
  return out;
};

const eye = (v: Vec3): Vec3 => [v[0], v[1] + EYE, v[2]];

/**
 * An ambush by the route's point `at`, against the VIP at `vip`: the first point of the mesh
 * AMBUSH_SIDE metres round it (AMBUSH_RAYS of them, from the -z side round by +x) that his eye
 * cannot see and whose eye sees `at`; else the first he cannot see; else `at` itself.
 */
export const ambushSpot = (w: World, at: Vec3, vip: Vec3, climbs = false): Vec3 => {
  let cover: Vec3 | undefined;
  for (let k = 0; k < AMBUSH_RAYS; k++) {
    const on = onMesh(w, offset(at, (2 * Math.PI * k) / AMBUSH_RAYS, AMBUSH_SIDE, 0), climbs);
    if (!on || !hidden(w, eye(on), eye(vip))) {
      continue;
    }
    if (!hidden(w, eye(on), eye(at))) {
      return on;
    }
    cover ??= on;
  }
  return cover ?? at;
};

/** The k-th of `n` spots on a ring `r` metres round `at`, from the -z side round by +x; `at` off the mesh. */
export const ringSpot = (
  w: World,
  at: Vec3,
  r: number,
  k: number,
  n: number,
  climbs = false,
): Vec3 => onMesh(w, offset(at, (2 * Math.PI * k) / Math.max(1, n), r, 0), climbs) ?? at;
