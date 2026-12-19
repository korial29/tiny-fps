// The control points (lot 1, 2026-12-19): a ring on the ground, a bar that runs toward the one side
// alone in it, the side that holds the majority counting its seconds, and the match's end. Pure,
// no DOM (points.test.ts).
import { ashore, navOf } from '../../src/shared/nav';
import type { Vec3 } from '../../src/shared/nav';
import type { World } from '../../src/shared/world';
import { CAPTURE, POINT_DY, POINT_R, POINTS, WIN_HOLD } from './data';

export interface Point {
  at: Vec3;
  /** The team that holds it, or -1. */
  owner: number;
  /** The capture's bar: +1 red's full, -1 blue's, 0 neutral. */
  bar: number;
}

/** A runner as the points see him. */
export interface Runner {
  team: number;
  x: number;
  y: number;
  z: number;
  down: number;
}

/** The map's points, neutral: POINTS', else red's approach, the middle and blue's, on the nav's floor. */
export const pointsOf = (map: string, w: World): Point[] => {
  const listed = POINTS[map];
  const [r, b] = w.def.teams.map(t => t.base);
  const along = (k: number): Vec3 => r.map((v, i) => v + (b[i] - v) * k) as Vec3;
  const spots = listed ?? [0.3, 0.5, 0.7].map(k => ashore(navOf(w), w, along(k)) ?? along(k));
  return spots.map(at => ({ at, owner: -1, bar: 0 }));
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
 * Both sides in it, or nobody: the bar stands.
 */
export const capture = (points: Point[], runners: readonly Runner[], dt: number): void => {
  for (const p of points) {
    const [red, blue] = crowd(p, runners);
    if (!red === !blue) {
      continue;
    }
    const dir = red ? 1 : -1;
    p.bar = Math.max(-1, Math.min(1, p.bar + (dir * dt) / CAPTURE));
    if (p.owner >= 0 && Math.sign(p.bar) !== (p.owner === 0 ? 1 : -1)) {
      p.owner = -1;
    }
    if (Math.abs(p.bar) === 1) {
      p.owner = p.bar > 0 ? 0 : 1;
    }
  }
};

/** The team that holds more than half the points, or -1. */
export const majority = (points: readonly Point[]): number => {
  for (const team of [0, 1]) {
    if (points.filter(p => p.owner === team).length * 2 > points.length) {
      return team;
    }
  }
  return -1;
};

/**
 * The winner, or -1: the first to hold the majority WIN_HOLD seconds all told, or the side still
 * standing once the other is wiped out (`alive` a side's fighters up).
 */
export const winnerOf = (held: readonly number[], alive: readonly number[]): number => {
  for (const team of [0, 1]) {
    if (held[team] >= WIN_HOLD || (alive[team] > 0 && alive[1 - team] === 0)) {
      return team;
    }
  }
  return -1;
};
