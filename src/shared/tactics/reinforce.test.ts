import { describe, expect, it } from 'vitest';
import { Room } from '../room';
import { DROP_DELAY, FIRST, INCOME_BASE, INCOME_POINT, SQUAD_TYPES } from './data';
import { pointsOf } from './points';
import { ROLES, dropOf, flanksOf, holds, incomeOf, landingOf, landsAt } from './reinforce';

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

  // The user, 2026-12-24: at 30 s, a side behind was often wiped out before its next squad.
  it('pays for a squad of Scouts in 15 s to a side that holds no point', () => {
    const scouts = SQUAD_TYPES.find(k => k.name === FIRST)!;
    const income = incomeOf(0, pointsOf('highline', world()));
    expect(scouts.cost / income).toBeLessThanOrEqual(15);
  });

  it('lends the generator to whoever holds B', () => {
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
