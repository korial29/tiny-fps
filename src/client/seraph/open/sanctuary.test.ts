// The open Seraphfall's drawing (sanctuary.ts): every vertex sound, nothing drawn on the floor where
// nothing stands, each cover drawn no wider than its box and up to its top.
import { describe, expect, it } from 'vitest';
import { openPlan } from '../../../shared/gen/open';
import { STRIDE } from '../../mesh';
import { drive } from '../../render/tasks';
import { clump } from './clumps';
import sanctuary from './sanctuary';

/** Metres a drawing may pass its box by; the most vertices of a map. */
const [SKIN, MOST] = [0.4, 260_000];

describe.each([1, 4, 8, 12, 14])('the open Seraphfall of seed %i', seed => {
  const { plan, def } = openPlan('seraphfall', seed)!;

  it('draws sound vertices, few enough', async () => {
    const { land } = await drive(sanctuary(def));
    expect(land.length % STRIDE).toBe(0);
    expect(land.length / STRIDE).toBeLessThan(MOST);
    expect(land.every(Number.isFinite)).toBe(true);
  });

  it('draws each cover within its box, and up to its top', () => {
    for (const c of def.open!.clumps) {
      const o: number[] = [];
      clump(o, c, 0);
      const along = (k: number) => o.filter((_, i) => i % STRIDE === k);
      const [x, z] = [along(0), along(2)];
      expect(Math.min(...x), c.k).toBeGreaterThan(c.q[0] - SKIN);
      expect(Math.max(...x), c.k).toBeLessThan(c.q[2] + SKIN);
      expect(Math.min(...z), c.k).toBeGreaterThan(c.q[1] - SKIN);
      expect(Math.max(...z), c.k).toBeLessThan(c.q[3] + SKIN);
      const y = def.open!.ground + c.h;
      const box = def.brushes.filter(
        b =>
          b.min[0] >= c.q[0] - 0.01 &&
          b.max[0] <= c.q[2] + 0.01 &&
          b.min[2] >= c.q[1] - 0.01 &&
          b.max[2] <= c.q[3] + 0.01 &&
          b.max[1] > y + 0.2,
      );
      const top = Math.max(...box.map(b => b.max[1])) - y;
      expect(Math.max(...along(1)), c.k).toBeGreaterThan(top - SKIN);
    }
    expect(plan.kind).toBeTruthy();
  });
});
