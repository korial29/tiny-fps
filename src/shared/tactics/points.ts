// The control points (lot 1, 2026-12-19): a ring on the ground, a bar that runs toward the one side
// alone in it, the side that holds the majority counting its seconds, and the match's end. Pure,
// no DOM (points.test.ts).
import { ashore, navOf } from '../nav';
import type { Vec3 } from '../nav';
import { MAPS } from '../maps';
import { ownOf } from '../world';
import type { World } from '../world';
import { siteIn } from './buildings/site/brushes';
import { pointOf } from './buildings/site/place';
import { dryAround } from './buildings/site/relief';
import { seraphSpots } from './buildings/site/seraph';
import { CAPTURE, POINT_DY, POINT_R, POINTS, WIN_HOLD } from './data';

export interface Point {
  at: Vec3;
  /** The team that holds it, or -1. */
  owner: number;
  /** The capture's bar: +1 red's full, -1 blue's, 0 neutral. */
  bar: number;
  /** No building stands on it (a partial site's, Site.bare): holding it lends no bonus. */
  bare?: boolean;
}

/** A runner as the points see him. */
export interface Runner {
  /** Whose `rate` it is (capture()). */
  id?: number;
  team: number;
  x: number;
  y: number;
  z: number;
  down: number;
}

/**
 * The map's points, neutral: POINTS' where the world is that hand-made map (or built on it, as the
 * tactics' Highline with its buildings); on a generated Highline with its buildings (lot 3,
 * 2026-12-20, buildings/site/), where they stand; else, on any other definition (a variant
 * without them), red's approach, the middle and blue's, on the nav's floor; on a map with a sea
 * (Landfall's variants, lot 5, 2026-12-20), each moved inland along x to the first dry sand
 * (dryOf()), the twins alike on the mirrored sand.
 */
/** Metres a bare point steps inland at a time to dry sand, and the most it goes. */
const [INLAND, INLAND_FAR] = [1, 40];

/**
 * `at` on a map with a sea, where the sand round it is wet (relief.ts dryAround(), a point's
 * POINT_R): the first spot inland along x (+x, away from the sea at x 0) whose sand is dry, on the
 * nav's floor; else `at`.
 */
const dryOf = (w: World, at: Vec3): Vec3 => {
  const sea = w.def.water;
  if (sea === undefined || !w.relief) {
    return at;
  }
  const r = POINT_R;
  for (let d = 0; d <= INLAND_FAR; d += INLAND) {
    const x = at[0] + d;
    if (dryAround(w, sea, [x - r, at[2] - r, x + r, at[2] + r])) {
      const v: Vec3 = [x, at[1], at[2]];
      return d ? (ashore(navOf(w), w, v) ?? v) : at;
    }
  }
  return at;
};

export const pointsOf = (map: string, w: World): Point[] => {
  const own = Object.hasOwn(MAPS, map) && ownOf(w.def) === MAPS[map];
  const site = siteIn(w.def);
  // A bare point of a partial site (Site.bare) at its spot, no building's point over it.
  const bare = (i: number) => !!site?.bare?.includes(i);
  const listed = site
    ? site.placed.map((p, i) => (bare(i) ? p.at : pointOf(i, p)))
    : own
      ? POINTS[map]
      : undefined;
  const [r, b] = w.def.teams.map(t => t.base);
  const along = (k: number): Vec3 => r.map((v, i) => v + (b[i] - v) * k) as Vec3;
  // Seraphfall's bare points on its stone, A and C in Hell as its buildings (the Seraphfall lot, 2026-12-20).
  const spots =
    listed ??
    seraphSpots(map, w) ??
    [0.3, 0.5, 0.7].map(k => dryOf(w, ashore(navOf(w), w, along(k)) ?? along(k)));
  return spots.map((at, i) =>
    bare(i) ? { at, owner: -1, bar: 0, bare: true } : { at, owner: -1, bar: 0 },
  );
};

/** The point of `points` nearest `at`, across the ground. */
const nearestTo = (points: readonly Point[], at: Vec3): Point | undefined => {
  const d = (p: Point) => Math.hypot(p.at[0] - at[0], p.at[2] - at[2]);
  return points.reduce<Point | undefined>((a, q) => (!a || d(q) < d(a) ? q : a), undefined);
};

/** Where the point nearest `at` stands: `at` itself without any. */
export const nearest = (points: readonly Point[], at: Vec3): Vec3 =>
  nearestTo(points, at)?.at ?? at;

/** `team` holds the point nearest `at` (a defence's start, mount.ts `defend`), its bar full. */
export const defended = (points: Point[], at: Vec3, team: number): void => {
  const p = nearestTo(points, at);
  if (p) {
    p.owner = team;
    p.bar = team === 0 ? 1 : -1;
  }
};

/** Whether a runner stands in the point. */
export const inside = (p: Point, q: Runner): boolean =>
  !q.down &&
  Math.hypot(q.x - p.at[0], q.z - p.at[2]) < POINT_R &&
  Math.abs(q.y - p.at[1]) < POINT_DY;

/** How many of each team stand in the point. */
export const crowd = (p: Point, runners: readonly Runner[]): [number, number] => {
  const n: [number, number] = [0, 0];
  for (const q of runners) {
    if (inside(p, q) && (q.team === 0 || q.team === 1)) {
      n[q.team]++;
    }
  }
  return n;
};

/**
 * `dt` seconds of capture: a side alone in a point runs its bar toward its end (CAPTURE seconds from
 * neutral); the owner loses it once the bar crosses the middle, and the side takes it at its end.
 * Both sides in it, or nobody: the bar stands. It runs at the fastest `rate` of the fighters in it
 * (a conquest army's Assault, the user, 2026-12-24), never their sum, taking a point back as well.
 */
export const capture = (
  points: Point[],
  runners: readonly Runner[],
  dt: number,
  rate: (q: Runner) => number = () => 1,
): void => {
  for (const p of points) {
    const [red, blue] = crowd(p, runners);
    if (!red === !blue) {
      continue;
    }
    const dir = red ? 1 : -1;
    let fastest = 0;
    for (const q of runners) {
      if (inside(p, q) && (q.team === 0 || q.team === 1)) {
        fastest = Math.max(fastest, rate(q));
      }
    }
    p.bar = Math.max(-1, Math.min(1, p.bar + (dir * dt * fastest) / CAPTURE));
    if (p.owner >= 0 && Math.sign(p.bar) !== (p.owner === 0 ? 1 : -1)) {
      p.owner = -1;
    }
    if (Math.abs(p.bar) === 1) {
      p.owner = p.bar > 0 ? 0 : 1;
    }
  }
};

/** The team that holds more than half the points, or -1. */
export const majority = (points: readonly Pick<Point, 'owner'>[]): number => {
  for (const team of [0, 1]) {
    if (points.filter(p => p.owner === team).length * 2 > points.length) {
      return team;
    }
  }
  return -1;
};

/**
 * The team that has won: the one that has held the majority WIN_HOLD seconds, else -1. A
 * side wiped out loses at once as well (wipedOf()).
 */
export const winnerOf = (held: readonly number[]): number =>
  [0, 1].find(team => held[team] >= WIN_HOLD) ?? -1;

/**
 * The teams wiped out: nobody up (`up`, by team) and nothing that keeps them in (`stays`: a drop or a
 * vehicle, and since the user's 2026-12-24 a squad loading, held or not, or the points and the slot
 * for one now). Such a side loses at once (the user, 2026-12-21: no waiting for the enemy's count to
 * run). From 2026-12-21 to 24 its bank did not save it; a side now starts with one squad.
 */
export const wipedOf = (up: readonly number[], stays: (team: number) => boolean): number[] =>
  [0, 1].filter(team => up[team] === 0 && !stays(team));

/**
 * Where an order at `hit` lands (the host's layer and a remote commander's page): a control point
 * clicked near is the point itself, else the nav's floor.
 */
export const landingAt = (points: readonly Point[], w: World, hit: Vec3): Vec3 => {
  const p = points.find(
    q =>
      Math.hypot(q.at[0] - hit[0], q.at[2] - hit[2]) < POINT_R * 1.5 &&
      Math.abs(q.at[1] - hit[1]) < 6,
  );
  return p ? p.at : (ashore(navOf(w), w, hit) ?? hit);
};
