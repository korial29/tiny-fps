// The isles' plan drawn as it is and turned left for right (../plan.ts planOf()): its stacks of basalt
// stood on the shores of a turned one, whose voids alone were turned (the coordinator's brief, 2026-12-23).
import { describe, expect, it } from 'vitest';
import { draws } from '../../random';
import { planOf } from '../plan';
import { PLANS } from './plans';

describe('the isles of the open Seraphfall', () => {
  it('keeps every stack out in the lava, turned or not', () => {
    const turned = new Set<number>();
    for (let seed = 1; seed <= 60; seed++) {
      const s = planOf(draws(seed), PLANS, 'isles');
      turned.add(Math.sign(s.a[0]));
      expect(s.stacks!.length).toBeGreaterThan(4);
      for (const [x0, z0, x1, z1] of s.stacks!) {
        const own = s.voids.some(v => x0 > v[0] && z0 > v[1] && x1 < v[2] && z1 < v[3]);
        expect(own, `seed ${seed}, stack ${x0} ${z0} ${x1} ${z1}`).toBe(true);
      }
    }
    expect(turned.size).toBe(2);
  });
});
