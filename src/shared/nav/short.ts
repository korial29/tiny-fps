// The shortest way of a bot under a commander's order (the user, 2026-12-22: "when they have a move
// order, they must compute the shortest and most direct way"): what path() does otherwise for it. A
// link costs the time it takes, whatever came down off it (its jumps always succeed, bot/sure/), and
// each walk goes straight to the farthest of its points in sight over floor all along. Pure.
import { PLAYER_R, STEP_H } from '../constants/core';
import { floorAt } from '../physics';
import type { World } from '../world';
import { PACE } from './constants';
import { barred, flat, heightAt } from './geometry';
import { locate } from './locate';
import { PASS } from './types';
import type { Edge, Nav, Poly, Step, Vec3 } from './types';

/**
 * Seconds a link takes over its length run at PACE, measured on every link of Highline, Tranquility
 * and Landfall (2026-12-22): a jump, and a pull up onto a top; and a jump up onto a box.
 */
export const [JUMP, PULL_UP, HOP_UP] = [0.3, 0.9, 0.6];
/** Metres a leap covers at most to be a pull up from standing. */
const SHORT = 2;
/** Metres between two looks at the floor each side of a straight walk. */
const LOOK = 1;
/** The points ahead a walk looks straight for, the farthest first, and the share of them it tries next. */
const [AHEAD, BACK] = [24, 0.7];

/** The seconds the link `e` takes, about: its own cost for a climb or a hang. */
export const quick = (e: Edge): number => {
  if (e.quick === undefined) {
    const legs = e.legs!;
    let [x, z] = [e.from![0], e.from![2]];
    let len = 0;
    for (const l of legs) {
      len += flat(x, z, l.to[0], l.to[1]);
      [x, z] = l.to;
    }
    e.quick = legs.some(l => l.k === 'climb' || l.k === 'hang')
      ? e.cost
      : len / PACE + (legs.length === 1 && len < SHORT ? PULL_UP : JUMP);
  }
  return e.quick;
};

/**
 * The point of the portal a b, square to an axis, where the straight line from (x, z) to (gx, gz)
 * crosses it, or its end nearest that: the nearest point of each portal in turn hugs their ends and
 * bends the way.
 */
export const toward = (
  a: number[],
  b: number[],
  x: number,
  z: number,
  gx: number,
  gz: number,
): [number, number] => {
  const n = a[0] === b[0] ? 0 : 1;
  const [from, to] = n ? [z, gz] : [x, gx];
  const [at, end] = n ? [x, gx] : [z, gz];
  const [lo, hi] = [Math.min(a[1 - n], b[1 - n]), Math.max(a[1 - n], b[1 - n])];
  // Between the two, the crossing; with the goal on this side of it, level with the point.
  const u = (a[n] - from) / (to - from);
  const v = Math.min(Math.max(u >= 0 && u <= 1 ? at + (end - at) * u : at, lo), hi);
  return n ? [v, a[n]] : [a[n], v];
};

/** A point of a walk: its place, the rectangle it is on. */
export interface Spot {
  x: number;
  z: number;
  y: number;
  poly: number;
}

/** Whether a rectangle is walked upright and dry. */
const plain = (p: Poly): boolean => !p.wet && !p.low;

/** The floor under both sides of a body going from `a` by (dx, dz) through `on`: no edge clipped, no crack. */
const firm = (
  nav: Nav,
  w: World,
  a: Spot,
  dx: number,
  dz: number,
  on: readonly [number, number][],
): boolean => {
  const [sx, sz] = [-dz * PLAYER_R, dx * PLAYER_R];
  let d = 0;
  for (const [i, end] of on) {
    for (; d <= end; d += LOOK) {
      const [x, z] = [a.x + dx * d, a.z + dz * d];
      const y = heightAt(w, nav.polys[i], x, z);
      if (
        floorAt(w, x + sx, z + sz, y + STEP_H) < y - STEP_H ||
        floorAt(w, x - sx, z - sz, y + STEP_H) < y - STEP_H
      ) {
        return false;
      }
    }
  }
  return true;
};

/** Whether a body walks straight from `a` to `b`: through walked portals alone, floor under both its sides. */
export const straight = (nav: Nav, w: World, a: Spot, b: Spot): boolean => {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const len = Math.hypot(dx, dz);
  if (!plain(nav.polys[a.poly]) || !plain(nav.polys[b.poly])) {
    return false;
  }
  if (len < 1e-6) {
    return a.poly === b.poly;
  }
  // The rectangles it goes through, and how far along each is left.
  const on: [number, number][] = [];
  let [i, back, t] = [a.poly, -1, 0];
  for (let n = 0; n < nav.polys.length; n++) {
    const p = nav.polys[i];
    let out = 1;
    let next = i === b.poly ? i : -1;
    if (next < 0) {
      const [cx, cz] = [(p.q[0] + p.q[2]) / 2, (p.q[1] + p.q[3]) / 2];
      out = Infinity;
      for (const e of nav.out[i]) {
        if (
          e.pass !== PASS.WALK ||
          e.to === back ||
          !plain(nav.polys[e.to]) ||
          barred(w, nav.polys[e.to])
        ) {
          continue;
        }
        const [[ax, az], [bx, bz]] = [e.a!, e.b!];
        // The portal's line, square to an axis: where the way crosses it, going out of `i`.
        const across = ax === bx;
        const d = across ? dx : dz;
        const c = across ? ax : az;
        if (d === 0 || (c - (across ? cx : cz)) * d <= 0) {
          continue;
        }
        const u = (c - (across ? a.x : a.z)) / d;
        const v = across ? a.z + dz * u : a.x + dx * u;
        const [lo, hi] = across
          ? [Math.min(az, bz), Math.max(az, bz)]
          : [Math.min(ax, bx), Math.max(ax, bx)];
        if (v >= lo && v <= hi && u >= t - 1e-6 && u <= 1 && u < out) {
          [out, next] = [u, e.to];
        }
      }
      if (next < 0) {
        return false;
      }
    }
    on.push([i, out * len]);
    if (next === i) {
      return firm(nav, w, a, dx / len, dz / len, on);
    }
    [back, i, t] = [i, next, out];
  }
  return false;
};

/** The indices of the points of a walk to keep, the first and last always: each the farthest straight on. */
export const skips = (nav: Nav, w: World, spots: readonly Spot[]): number[] => {
  const last = spots.length - 1;
  const kept = [0];
  for (let i = 0; i < last;) {
    let j = Math.min(last, i + AHEAD);
    while (j > i + 1 && !straight(nav, w, spots[i], spots[j])) {
      j = i + Math.max(1, Math.floor((j - i) * BACK));
    }
    kept.push(j);
    i = j;
  }
  return kept;
};

/** The steps ahead a body on its way looks straight for. */
const NEXT = 3;

/**
 * The farthest of the next points of a way a body at `at` walks straight to, its next one (`step`) at
 * least: a point it vaulted or slid past, or was pushed off, is not gone back for. Never past a jump
 * nor its run-up.
 */
export const ahead = (
  nav: Nav,
  w: World,
  at: Vec3,
  steps: readonly Step[],
  step: number,
): number => {
  const plainly = (k: number) => steps[k] && !steps[k].leg && !steps[k].wet;
  let far = step;
  while (far < step + NEXT && plainly(far) && plainly(far + 1) && !steps[far + 2]?.leg) {
    far++;
  }
  if (far === step) {
    return step;
  }
  const spot = (v: Vec3): Spot => ({ x: v[0], y: v[1], z: v[2], poly: locate(nav, w, v)[0] });
  const here = spot(at);
  while (here.poly >= 0 && far > step) {
    const to = spot(steps[far].to);
    if (to.poly >= 0 && straight(nav, w, here, to)) {
      return far;
    }
    far--;
  }
  return step;
};
