import { describe, expect, it } from 'vitest';
import { GUARD } from '../../gun/data/rifle';
import { CABLES, CASE, CELLS, FORE } from './data';
import { CROSSBOW_FORE, CROSSBOW_WELL } from './hold';

describe('the left hand’s places on the crossbow', () => {
  it('has the palm under the fore stock, between the battery and the cables', () => {
    const [, y, z] = CROSSBOW_FORE;
    // Its block is the rifle's handguard's: its foot is the stock's.
    expect(y - GUARD[1]).toBeCloseTo(FORE[0][1], 3);
    expect(-z).toBeGreaterThan(CELLS.at(-1)![1] + 0.03);
    expect(-z).toBeLessThan(CABLES[0] - 0.03);
  });

  it('has the battery’s foot where the model hangs it', () => {
    expect(CROSSBOW_WELL[0]).toBeCloseTo((CELLS[0][0] + CELLS.at(-1)![1]) / 2, 3);
    expect(CROSSBOW_WELL[1]).toBe(CASE[1]);
  });
});
