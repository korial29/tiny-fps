import { describe, expect, it } from 'vitest';
import { Room } from '../room';
import { DROP_DELAY, GENERATOR_CUT, INCOME_BASE, INCOME_POINT, TOP_UP } from './data';
import { rebuyOf } from './force';
import { pointsOf } from './points';
import { ROLES, costOf, dropOf, flanksOf, holds, incomeOf, landingOf, landsAt } from './reinforce';

const world = () => new Room({ map: 'highline' }).world;

describe('reinforcements', () => {
  it('earns the base a second, and more for each point held', () => {
    const points = pointsOf('highline', world());
    expect(incomeOf(0, points)).toBe(INCOME_BASE);
    points[0].owner = 0;
    points[2].owner = 0;
    points[1].owner = 1;
    expect(incomeOf(0, points)).toBe(INCOME_BASE + 2 * INCOME_POINT);
    expect(incomeOf(1, points)).toBe(INCOME_BASE + INCOME_POINT);
  });

  it('tops up a squad with 3 up or fewer, buys a wiped one back, and the generator cuts both', () => {
    expect(costOf(4, false, 0)).toBe(Infinity);
    expect(costOf(3, false, 0)).toBe(TOP_UP);
    expect(costOf(2, false, 0)).toBe(TOP_UP);
    expect(costOf(1, false, 0)).toBe(TOP_UP);
    expect(costOf(0, false, 0)).toBe(40);
    expect(costOf(0, false, 1)).toBe(30);
    expect(costOf(0, false, 2)).toBe(rebuyOf(2));
    expect(costOf(2, true, 0)).toBe(TOP_UP * (1 - GENERATOR_CUT));
    expect(costOf(0, true, 0)).toBe(40 * (1 - GENERATOR_CUT));
    expect(costOf(3, true, 0)).toBe(TOP_UP * (1 - GENERATOR_CUT));
    const points = pointsOf('highline', world());
    points[1].owner = 1;
    expect(holds(points, 1, 'generator')).toBe(true);
    expect(holds(points, 0, 'generator')).toBe(false);
  });

  it('lands DROP_DELAY seconds after the purchase', () => {
    const d = dropOf(0, 1, [3, 4], [0, 0, 0], 600, 60);
    expect(d.due).toBe(600 + DROP_DELAY * 60);
  });

  it('lays the two landing zones mirrored near each base', () => {
    const w = world();
    const [red, blue] = [landingOf(w, 0), landingOf(w, 1)];
    expect(red[0]).toBeCloseTo(blue[0], 1);
    expect(red[2] + blue[2]).toBeCloseTo(240, 1);
    expect(
      Math.hypot(red[0] - w.def.teams[0].base[0], red[2] - w.def.teams[0].base[2]),
    ).toBeLessThan(10);
  });

  // The user's identical flanks (2026-12-21): A and C lend the same, B the generator alone.
  it('lends the same bonus from either flank, and none from a bare one', () => {
    expect(ROLES).toEqual(['flank', 'centre', 'flank']);
    for (const k of [0, 2]) {
      const points = pointsOf('highline', world());
      points[k].owner = 1;
      expect(holds(points, 1, 'flank')).toBe(true);
      expect(holds(points, 1, 'generator')).toBe(false);
      expect(flanksOf(points, 1).map(p => p.at)).toEqual([points[k].at]);
      expect(holds(points, 0, 'flank')).toBe(false);
      points[k].bare = true;
      expect(holds(points, 1, 'flank')).toBe(false);
    }
  });

  it('lands on either flank its holder holds, mirrored for both sides', () => {
    const w = world();
    const [red, blue] = [landingOf(w, 0), landingOf(w, 1)];
    const [A, B, C] = [0, 1, 2];
    for (const [team, home, near, far] of [
      [0, red, A, C],
      [1, blue, C, A],
    ] as const) {
      const points = pointsOf('highline', w);
      // None held: the landing zone, Shift or not.
      expect(landsAt(w, points, team, points[B].at, true)).toEqual(home);
      // Its own flank alone: there with Shift whatever the goal, and without it when nearer.
      points[near].owner = team;
      expect(landsAt(w, points, team, points[B].at, true)).toEqual(points[near].at);
      expect(landsAt(w, points, team, points[B].at, false)).toEqual(points[near].at);
      expect(landsAt(w, points, team, w.def.teams[team].base, false)).toEqual(home);
      expect(landsAt(w, points, 1 - team, points[B].at, true)).toEqual(landingOf(w, 1 - team));
      // The enemy's flank alone: the same.
      points[near].owner = -1;
      points[far].owner = team;
      expect(landsAt(w, points, team, points[B].at, true)).toEqual(points[far].at);
      expect(landsAt(w, points, team, w.def.teams[team].base, true)).toEqual(points[far].at);
      // Both: the one nearer the goal; B, as near either, the one nearer home.
      points[near].owner = team;
      expect(landsAt(w, points, team, points[far].at, true)).toEqual(points[far].at);
      expect(landsAt(w, points, team, points[B].at, true)).toEqual(points[near].at);
    }
  });
});
