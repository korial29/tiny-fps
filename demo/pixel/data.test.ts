import { describe, expect, it } from 'vitest';
import { CREASE_MIN, DEFAULT_SCALE, SCALE, creaseOf } from './data';

describe('pixel demo data', () => {
  it('defaults to scale 2, inside the 2 to 4 range the keys step through', () => {
    expect(DEFAULT_SCALE).toBe(2);
    expect(DEFAULT_SCALE).toBeLessThanOrEqual(SCALE);
  });

  it('keeps the crease threshold proportional to the scale', () => {
    expect(creaseOf(SCALE)).toBeCloseTo(CREASE_MIN);
    expect(creaseOf(2)).toBeCloseTo(creaseOf(4) / 2);
  });
});
