import { describe, expect, it } from 'vitest';
import { Room } from '../../src/shared/room';
import { DROP_DELAY, GENERATOR_CUT, INCOME_BASE, INCOME_POINT, TOP_UP } from './data';
import { rebuyOf } from './force';
import { pointsOf } from './points';
import { costOf, dropOf, holds, incomeOf, landingOf, landsAt } from './reinforce';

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

  it('lays the two landing zones mirrored near each base, and takes the pad only to its holder', () => {
    const w = world();
    const [red, blue] = [landingOf(w, 0), landingOf(w, 1)];
    expect(red[0]).toBeCloseTo(blue[0], 1);
    expect(red[2] + blue[2]).toBeCloseTo(240, 1);
    expect(
      Math.hypot(red[0] - w.def.teams[0].base[0], red[2] - w.def.teams[0].base[2]),
    ).toBeLessThan(10);
    const points = pointsOf('highline', w);
    const goal = points[2].at;
    expect(landsAt(w, points, 0, goal, true)).toEqual(red);
    points[2].owner = 0;
    expect(landsAt(w, points, 0, goal, false)).toEqual(points[2].at);
    expect(landsAt(w, points, 0, w.def.teams[0].base, false)).toEqual(red);
    expect(landsAt(w, points, 0, w.def.teams[0].base, true)).toEqual(points[2].at);
    expect(landsAt(w, points, 1, goal, true)).toEqual(blue);
  });
});
