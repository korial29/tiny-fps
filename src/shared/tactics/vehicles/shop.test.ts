import { describe, expect, it } from 'vitest';
import { openOf } from '../../gen/open';
import { MAPS } from '../../maps';
import { GENERATOR_CUT, SQUAD_TYPES } from '../data';
import { SHOP } from '../force';
import { JEEP, PLANE } from './data';
import { leftWith, startOf, stocked, vehicleCost } from './shop';

const shop = stocked(SHOP, openOf('highline', 1)!);

describe('the vehicles’ shop', () => {
  it('sells them on a map with motor pools alone, and no plane', () => {
    expect(shop.vehicles).toHaveLength(1);
    expect(stocked(SHOP, MAPS.highline)).toBe(SHOP);
    expect(vehicleCost(PLANE, { ...shop, budget: 9999 }, true, true)).toBe(Infinity);
  });

  it('sells a lost one again at the squads’ share, GENERATOR_CUT off with the generator', () => {
    expect(vehicleCost(JEEP, shop, false, false)).toBe(50);
    expect(vehicleCost(JEEP, shop, true, false)).toBe(25);
    expect(vehicleCost(JEEP, shop, true, true)).toBe(Math.round(25 * (1 - GENERATOR_CUT)));
  });
});

describe('a side’s start (the user, 2026-12-24)', () => {
  it('is a squad of Scouts, with a jeep where there are motor pools, the rest banked', () => {
    expect(startOf(SHOP)).toEqual({ force: [1], vehicles: [] });
    expect(leftWith(startOf(SHOP), SHOP)).toBe(300 - 60);
    expect(startOf(shop)).toEqual({ force: [1], vehicles: [JEEP] });
    expect(leftWith(startOf(shop), shop)).toBe(300 - 60 - 50);
  });

  it('is of its own kind of that name, or its cheapest without one', () => {
    const [assault, scouts, heavy] = SQUAD_TYPES;
    const of = (kinds: typeof SQUAD_TYPES) => startOf({ budget: 200, kinds }).force;
    expect(of([heavy, { ...scouts, cost: 200 }, assault])).toEqual([1]);
    expect(of([heavy, assault])).toEqual([1]);
  });
});
