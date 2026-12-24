import { describe, expect, it } from 'vitest';
import { SQUAD_TYPES } from './data';
import { costOfForce, reserveOf } from './force';

describe('a force’s price', () => {
  it('is the sum of its squads’', () => {
    expect(costOfForce([])).toBe(0);
    expect(costOfForce([0, 1, 2])).toBe(80 + 60 + 110);
  });

  it('keeps the dearest kind’s price in reserve', () => {
    expect(reserveOf(SQUAD_TYPES)).toBe(110);
  });
});
