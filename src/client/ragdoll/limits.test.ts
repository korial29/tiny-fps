import { describe, expect, it } from 'vitest';
import { axis } from '../rig';
import { JOINT as J } from '../rig';
import { limit } from './limits';

describe('joint limits', () => {
  it('clamps an elbow bent backward to straight', () => {
    const q = limit(J.FOREARM_L, axis([1, 0, 0], -1));
    expect(Math.abs(q[0])).toBeLessThan(1e-3);
    expect(Math.abs(q[3])).toBeGreaterThan(0.999);
  });

  it('leaves a rotation inside the limits unchanged', () => {
    const q = axis([1, 0, 0], 1);
    const r = limit(J.FOREARM_L, q);
    for (let i = 0; i < 4; i++) {
      expect(r[i]).toBeCloseTo(q[i], 4);
    }
  });

  it('mirrors the left side onto the right', () => {
    const l = limit(J.ARM_L, axis([0, 0, 1], 2));
    const r = limit(J.ARM_R, axis([0, 0, 1], -2));
    expect(r[0]).toBeCloseTo(l[0], 5);
    expect(r[1]).toBeCloseTo(-l[1], 5);
    expect(r[2]).toBeCloseTo(-l[2], 5);
    expect(r[3]).toBeCloseTo(l[3], 5);
  });
});
