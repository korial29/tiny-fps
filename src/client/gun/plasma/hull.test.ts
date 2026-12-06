import { describe, expect, it } from 'vitest';
import type { Station } from '../loft';
import { HULL, HULL_FAR, HULL_NEAR } from './hull';

/** The largest turn, in radians, of the hull's line from one span to the next. */
const kink = (st: Station[]) => {
  let most = 0;
  for (let i = 1; i < st.length - 1; i++) {
    const [a, b] = [
      Math.atan2(st[i][1] - st[i - 1][1], st[i][0] - st[i - 1][0]),
      Math.atan2(st[i + 1][1] - st[i][1], st[i + 1][0] - st[i][0]),
    ];
    most = Math.max(most, Math.abs(b - a));
  }
  return most;
};

describe('the plasma pistol’s hull', () => {
  it('is a smooth curve near, not a polyline (the user, 2026-12-06)', () => {
    // Between its rounded tips, near, it turns far less sharply from span to span than its stations.
    const inner = (st: Station[]) => st.slice(2, -2);
    expect(kink(inner(HULL_NEAR))).toBeLessThan(kink(HULL.slice(1, -1)) * 0.7);
    expect(HULL_NEAR.length).toBeGreaterThan(HULL.length * 1.6);
  });

  it('ends in rounded tips: a narrower ring before each point', () => {
    for (const st of [HULL_NEAR, HULL_FAR]) {
      expect(st[0][2]).toBe(0);
      expect(st[st.length - 1][2]).toBe(0);
      expect(st[1][2]).toBeLessThan(st[2][2] * 0.7);
      expect(st[st.length - 2][2]).toBeLessThan(st[st.length - 3][2] * 0.7);
    }
  });
});
