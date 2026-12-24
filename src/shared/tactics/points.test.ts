import { describe, expect, it } from 'vitest';
import { Room } from '../room';
import { navOf, path } from '../nav';
import { CAPTURE, WIN_HOLD } from './data';
import { capture, inside, majority, pointsOf, winnerOf, wipedOf } from './points';
import { tacticsOf } from './buildings/brushes';
import { MAPS } from '../maps';
import type { Point, Runner } from './points';

const at = (team: number, p: Point, down = 0): Runner => ({
  team,
  x: p.at[0] + 1,
  y: p.at[1],
  z: p.at[2],
  down,
});
const run = (points: Point[], runners: Runner[], seconds: number) => {
  for (let t = 0; t < seconds * 10; t++) {
    capture(points, runners, 0.1);
  }
};

describe('control points', () => {
  // The tactics page's Highline: its points are buildings (buildings/, lot 2, 2026-12-20).
  const world = new Room({ map: 'highline' }, tacticsOf(MAPS.highline)).world;

  it('puts Highline’s three points mirrored across z = 120, each reached on the nav from both spawns', () => {
    const points = pointsOf('highline', world);
    expect(points).toHaveLength(3);
    const [a, mid, b] = points.map(p => p.at);
    expect(a[0]).toBe(b[0]);
    expect(a[2] + b[2]).toBe(240);
    expect(mid[2]).toBe(120);
    const nav = navOf(world);
    for (const team of world.def.teams) {
      const [x, y, z] = team.spawns[0];
      for (const p of points) {
        const end = path(nav, world, [x, y, z], p.at).at(-1)!.to;
        expect(Math.hypot(end[0] - p.at[0], end[2] - p.at[2])).toBeLessThan(1);
        expect(Math.abs(end[1] - p.at[1])).toBeLessThan(0.5);
        // Standing there counts as in the point: C's middle is on the pad's deck.
        expect(inside(p, { team: 0, x: end[0], y: end[1], z: end[2], down: 0 })).toBe(true);
      }
    }
  });

  it('runs at the fastest rate of the fighters in it, never their sum, taken or taken back', () => {
    const [p] = pointsOf('highline', world);
    const rate = (q: Runner) => (q.id === 9 ? 1.5 : 1);
    const quick = { ...at(0, p), id: 9 };
    const bar = (runners: Runner[]) => {
      const was = p.bar;
      capture([p], runners, 1, rate);
      return (p.bar - was) * CAPTURE;
    };
    expect(bar([at(0, p), at(0, p)])).toBeCloseTo(1);
    expect(bar([at(0, p), quick, quick])).toBeCloseTo(1.5);
    // Down, or out of the point, he hastens nothing.
    expect(bar([at(0, p), { ...quick, down: 5 }, { ...quick, x: p.at[0] + 50 }])).toBeCloseTo(1);
    expect(bar([{ ...quick, team: 1 }, at(1, p)])).toBeCloseTo(-1.5);
    expect(bar([at(0, p), quick, at(1, p)])).toBe(0);
  });

  it('is taken in CAPTURE seconds by one side alone, stands while contested, and is lost past the middle', () => {
    const [p] = pointsOf('highline', world);
    run([p], [at(0, p)], CAPTURE - 0.5);
    expect(p.owner).toBe(-1);
    run([p], [at(0, p)], 1);
    expect(p).toMatchObject({ owner: 0, bar: 1 });
    run([p], [at(0, p), at(1, p)], 5);
    expect(p.bar).toBe(1);
    // A downed fighter counts for nothing.
    run([p], [at(0, p, 30), at(1, p)], CAPTURE + 0.5);
    expect(p.owner).toBe(-1);
    run([p], [at(1, p)], CAPTURE);
    expect(p).toMatchObject({ owner: 1, bar: -1 });
  });

  it('counts the majority, and wins on WIN_HOLD seconds held alone', () => {
    const points = pointsOf('highline', world);
    points[0].owner = points[1].owner = 1;
    expect(majority(points)).toBe(1);
    points[1].owner = 0;
    expect(majority(points)).toBe(-1);
    expect(winnerOf([WIN_HOLD - 1, 0])).toBe(-1);
    expect(winnerOf([WIN_HOLD, 0])).toBe(0);
    expect(winnerOf([0, WIN_HOLD])).toBe(1);
  });

  it('wipes out a side with nobody up and nothing that keeps it in', () => {
    const only =
      (...teams: number[]) =>
      (team: number) =>
        teams.includes(team);
    expect(wipedOf([3, 1], only())).toEqual([]);
    expect(wipedOf([0, 1], only())).toEqual([0]);
    expect(wipedOf([0, 1], only(1))).toEqual([0]);
    expect(wipedOf([0, 1], only(0))).toEqual([]);
    expect(wipedOf([0, 0], only())).toEqual([0, 1]);
  });
});
