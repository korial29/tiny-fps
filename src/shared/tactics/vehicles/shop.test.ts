import { describe, expect, it } from 'vitest';
import { openOf } from '../../gen/open';
import { MAPS } from '../../maps';
import { SHOP, enemyForce } from '../force';
import { JEEP, PLANE } from './data';
import {
  canAddVehicle,
  costOfVehicles,
  enemyPick,
  leftWith,
  stocked,
  validWith,
  vehicleCost,
} from './shop';

const shop = stocked(SHOP, openOf('highline', 1)!);

describe('the vehicles’ shop', () => {
  it('sells them on a map with motor pools alone', () => {
    expect(shop.vehicles).toHaveLength(2);
    expect(stocked(SHOP, MAPS.highline)).toBe(SHOP);
    expect(validWith([0, 1], [JEEP], SHOP)).toBe(false);
    expect(canAddVehicle([0], [], JEEP, SHOP)).toBe(false);
  });

  it('takes them from the squads’ budget, two a side at most', () => {
    expect(costOfVehicles([JEEP, PLANE], shop)).toBe(120);
    expect(leftWith([0, 1], [JEEP], shop)).toBe(110);
    expect(validWith([0, 1], [JEEP, PLANE], shop)).toBe(true);
    expect(validWith([0, 1, 2], [JEEP], shop)).toBe(true);
    expect(validWith([0, 1, 2], [PLANE], shop)).toBe(false);
    expect(validWith([1], [JEEP, JEEP, JEEP], shop)).toBe(false);
    expect(validWith([], [JEEP], shop)).toBe(false);
    expect(validWith([0], [7], shop)).toBe(false);
    expect(canAddVehicle([0, 1], [JEEP], PLANE, shop)).toBe(true);
    expect(canAddVehicle([0, 1, 1], [], PLANE, { ...shop, budget: 260 })).toBe(false);
  });

  it('sells a lost one again at the squads’ share, a quarter off with the generator', () => {
    expect(vehicleCost(JEEP, shop, false, false)).toBe(50);
    expect(vehicleCost(JEEP, shop, true, false)).toBe(25);
    expect(vehicleCost(PLANE, shop, true, true)).toBe(26);
  });

  it('gives the enemy commander one some of the time, within its budget, the same each time', () => {
    const picks = Array.from({ length: 200 }, (_, s) => enemyPick(s, shop));
    expect(picks.every(p => validWith(p.force, p.vehicles, shop))).toBe(true);
    const n = (k: number) => picks.filter(p => p.vehicles.includes(k)).length;
    expect(n(JEEP)).toBeGreaterThan(30);
    expect(n(PLANE)).toBeGreaterThan(30);
    expect(picks.filter(p => !p.vehicles.length).length).toBeGreaterThan(50);
    expect(enemyPick(9, shop)).toEqual(picks[9]);
  });

  it('leaves its force as it was where none are sold', () => {
    for (let s = 0; s < 50; s++) {
      expect(enemyPick(s, SHOP)).toEqual({ force: enemyForce(s), vehicles: [] });
    }
  });
});
