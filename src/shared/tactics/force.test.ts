import { describe, expect, it } from 'vitest';
import {
  BUDGET,
  DEFAULT_FORCE,
  ENEMY_FORCES,
  MAX_SQUADS,
  RESERVE,
  SMALL_FORCES,
  SQUAD_TYPES,
} from './data';
import {
  SHOP,
  canAdd,
  costOfForce,
  enemyForce,
  leftOf,
  rebuyOf,
  valid,
  withType,
  without,
} from './force';

describe('the requisition’s maths', () => {
  it('prices the default force at 250 and leaves 50 of the 300', () => {
    expect(costOfForce(DEFAULT_FORCE)).toBe(250);
    expect(leftOf(DEFAULT_FORCE)).toBe(BUDGET - 250);
    expect(valid(DEFAULT_FORCE)).toBe(true);
  });

  it('refuses a squad the points or the slots cannot take', () => {
    expect(canAdd([2, 2], 2)).toBe(false); // 220 + 110 > 300
    expect(canAdd([2, 2], 1)).toBe(true); // 280
    expect(withType([2, 2], 0)).toEqual([2, 2, 0]); // 300 - 220 = 80 pays an Assault
    expect(withType([2, 2, 0], 1)).toEqual([2, 2, 0]); // nothing left
    const four = [1, 1, 1, 1];
    expect(four).toHaveLength(MAX_SQUADS);
    expect(canAdd(four, 1)).toBe(false);
    expect(withType(four, 1)).toBe(four);
    expect(without([0, 1, 2], 1)).toEqual([0, 2]);
  });

  it('buys a wiped squad back for half its type’s price, rounded, and RESERVE is the dearest', () => {
    expect(SQUAD_TYPES.map((_, t) => rebuyOf(t))).toEqual([40, 30, 55]);
    expect(RESERVE).toBe(Math.max(...SQUAD_TYPES.map((_, t) => rebuyOf(t))));
  });

  it('rejects an empty force, a fifth squad, an unknown type and an overspend', () => {
    expect(valid([])).toBe(false);
    expect(valid([1, 1, 1, 1, 1])).toBe(false);
    expect(valid([3])).toBe(false);
    expect(valid([2, 2, 2])).toBe(false);
    expect(valid([0, 0, 0, 2])).toBe(false);
    expect(valid([1, 1, 1, 1])).toBe(true);
  });
});

describe('the enemy commander’s force', () => {
  it('is always a valid force of the list, and the same for a seed', () => {
    const seen = new Set<string>();
    for (let seed = 0; seed < 200; seed++) {
      const f = enemyForce(seed);
      expect(valid(f)).toBe(true);
      expect(enemyForce(seed)).toBe(f);
      seen.add(f.join());
    }
    expect(seen.size).toBe(ENEMY_FORCES.length);
    expect(ENEMY_FORCES.every(f => valid(f))).toBe(true);
  });

  it('picks a smaller force, still mixed, on a low level’s budget', () => {
    const shop = { ...SHOP, budget: 210 };
    const seen = new Set(Array.from({ length: 60 }, (_, seed) => enemyForce(seed, shop).join()));
    expect(seen.size).toBe(SMALL_FORCES.length);
    expect(SMALL_FORCES.every(f => valid(f, shop))).toBe(true);
  });
});
