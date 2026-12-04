import { describe, expect, it } from 'vitest';
import { axis, JOINT as J, rest, solve } from '../rig';
import type { Vec3 } from '../mesh';
import { BLOW, strike } from './blows';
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

  const SEC = 12 * 60;
  const run = (r: ReturnType<typeof drop>) => {
    for (let t = 0; t < SEC; t++) {
      step(r, 1 / 60, undefined, 0);
    }
  };
  const height = (r: ReturnType<typeof drop>, j: number) => r.x[j][1];

  it('lays a struck standing body down instead of leaving it upright', () => {
    const s = solve(rest([0, 0, 0], 0, 0));
    const r = ragdoll(
      s,
      s.pos.map(() => [0, 0, 0] as Vec3),
      [0, 0, 0],
    );
    strike(r, [0, 0, -1], BLOW.PISTOL);
    run(r);
    expect(height(r, J.PELVIS)).toBeLessThan(0.5);
    expect(height(r, J.CHEST)).toBeLessThan(0.5);
    expect(height(r, J.HEAD)).toBeLessThan(0.5);
  });

  it('does not freeze in the air a body let go high up', () => {
    const s = solve(rest([0, 9, 0], 0, 0));
    const r = ragdoll(
      s,
      s.pos.map(() => [0, 5, 0] as Vec3),
      [0, 0, 0],
    );
    strike(r, [0, 0, -1], BLOW.PISTOL);
    run(r);
    expect(Math.min(...r.x.map(p => p[1]))).toBeLessThan(0.3);
  });

  it('brings down the raised thighs of a body lying on its back', () => {
    const p = rest([0, 0, 0], 0, 0);
    p.rot[J.PELVIS] = axis([1, 0, 0], Math.PI / 2);
    p.rot[J.THIGH_L] = axis([1, 0, 0], 0.9);
    p.rot[J.THIGH_R] = axis([1, 0, 0], 0.9);
    const s = solve(p);
    const low = Math.min(...s.pos.map(q => q[1]));
    const pos = s.pos.map(q => [q[0], q[1] - low + 0.25, q[2]] as Vec3);
    const r = ragdoll(
      { pos, rot: s.rot },
      pos.map(() => [0, 0, 0] as Vec3),
      [0, 0, 0],
    );
    run(r);
    expect(height(r, J.FOOT_L)).toBeLessThan(0.3);
    expect(height(r, J.FOOT_R)).toBeLessThan(0.3);
    expect(height(r, J.PELVIS)).toBeLessThan(0.25);
  });
});
