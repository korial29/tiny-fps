import { describe, expect, it } from 'vitest';
import { JOINT as J, rest, solve } from '../rig';
import type { Vec3 } from '../mesh';
import { detach, ragdoll, step } from './create';

const drop = (h: number) => {
  const s = solve(rest([0, h, 0], 0, 0));
  return ragdoll(
    s,
    s.pos.map(() => [0, 0, 0] as Vec3),
    [0, 0, 0],
  );
};
const top = (r: ReturnType<typeof drop>) => Math.max(...r.x.map(p => p[1]));

describe('ragdoll', () => {
  it('settles on a flat floor without going under it and gains no height', () => {
    const r = drop(1.5);
    const start = top(r);
    let high = start;
    let low = Infinity;
    for (let t = 0; t < 180; t++) {
      step(r, 1 / 60, undefined, 0);
      high = Math.max(high, top(r));
      low = Math.min(low, ...r.x.map(p => p[1]));
    }
    expect(high).toBeLessThanOrEqual(start + 1e-6);
    expect(low).toBeGreaterThan(-0.05);
    expect(r.still > 0.4 || r.age > 1).toBe(true);
  });

  it('weighs nothing for a detached limb', () => {
    const r = drop(1.5);
    detach(r, J.ARM_L);
    const off = r.off.map((o, j) => (o ? j : -1)).filter(j => j >= 0);
    expect(off.length).toBeGreaterThan(0);
    for (let t = 0; t < 30; t++) {
      step(r, 1 / 60, undefined, 0);
    }
    off.forEach(j => {
      expect(r.mass[j]).toBe(0);
      expect(r.off[j]).toBe(true);
    });
  });
});
