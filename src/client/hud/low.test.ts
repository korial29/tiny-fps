import { describe, expect, it } from 'vitest';
import { GUN_MAG, RIFLE_CLIP } from '../../shared/constants/guns';
import { isLow, lowAt } from './low';

describe('the low-ammo threshold', () => {
  it('is a quarter of the magazine and at least one round', () => {
    expect(lowAt(GUN_MAG)).toBe(3);
    expect(lowAt(RIFLE_CLIP)).toBe(15);
    expect(lowAt(2)).toBe(1);
  });
  it('is low from the threshold down to one round, not empty or full', () => {
    expect(isLow(3, GUN_MAG)).toBe(true);
    expect(isLow(4, GUN_MAG)).toBe(false);
    expect(isLow(1, GUN_MAG)).toBe(true);
    expect(isLow(0, GUN_MAG)).toBe(false);
  });
});
