// The open Landfall's drawing (clearing.ts): every vertex sound, its banks and kerbs over its walls and
// never in a body's way, the sky clear for the planes and the clearing clear of crowns, each cover drawn
// no wider than its box and up to its top.
import { describe, expect, it } from 'vitest';
import { GROVE, GROVE_SIDE } from '../../../shared/gen/open/beach/clumps';
import { openPlan } from '../../../shared/gen/open';
import { STACK } from '../../../shared/gen/open/types';
import { INST } from '../../instances/types';
import { STRIDE } from '../../mesh';
import { fieldOf } from '../../open/field';
import { drive } from '../../render/tasks';
import { clump } from './clumps';
import clearing from './clearing';
import { feet } from '../../open/feet';
import { bank } from './ground';

/** Metres a drawing may pass its box by; the most vertices of a map, its undergrowth's too, a third of them (drawn within 20 m only). */
const [SKIN, MOST] = [0.4, 460_000];
const KIT = { stone: { warm: 0.5, dark: 1 }, planks: 1 };

describe.each([1, 2, 4, 7, 9, 14])('the open Landfall of seed %i', seed => {
  const { plan, def } = openPlan('landfall', seed)!;
  const open = def.open!;
  const f = fieldOf(open);

  it('draws sound vertices, few enough, the sky clear', async () => {
    const d = await drive(clearing(def));
    let n = 0;
    for (const v of [d.land, d.sand!, d.sea!, d.grass!]) {
      expect(v.length % STRIDE).toBe(0);
      expect(v.every(Number.isFinite)).toBe(true);
      n += v.length / STRIDE;
      // The planes fly from 20 m over the ground: nothing stands that high within 40 m of the site.
      let high = 0;
      for (let i = 0; i < v.length; i += STRIDE) {
        if (v[i] > -40 && v[i] < f.w + 40 && v[i + 2] > -40 && v[i + 2] < f.l + 40) {
          high = Math.max(high, v[i + 1] - open.ground);
        }
      }
      expect(high).toBeLessThan(18);
    }
    expect(n).toBeLessThan(MOST);

    // The palms: over the site only on its groves and islets, 20 m high nowhere near.
    const { inst, near, sphere } = d.instances!;
    const own = open.clumps.filter(c => c.k === GROVE || c.k === STACK);
    near.forEach((_, i) => {
      const [x, , z] = inst.slice(i * INST, i * INST + 3);
      expect(inst.slice(i * INST, (i + 1) * INST).every(Number.isFinite)).toBe(true);
      expect(sphere[4 * i + 1]).toBeLessThan(open.ground + 20);
      if (x > 0 && x < f.w && z > 0 && z < f.l) {
        expect(own.some(({ q }) => x > q[0] && x < q[2] && z > q[1] && z < q[3])).toBe(true);
      }
    });
  });

  it('starts its banks and its kerbs at the walls, no boot sunk before them', () => {
    expect(f.lines.length).toBeGreaterThan(1);
    f.lines.forEach((l, i) => {
      const line = feet(f, l);
      const o: number[] = [];
      bank(o, open, f, line, def.cove!.sand, i);
      for (let k = 0; k < o.length; k += STRIDE) {
        // Where a body's middle can stand, half a wall and a shoulder in from the floor's edge.
        if (f.edge(o[k], o[k + 2]) < -0.75) {
          expect(o[k + 1] - open.ground).toBeLessThan(0.08);
        }
      }
    });
  });

  it('draws each cover within its box, and up to its top', () => {
    for (const c of open.clumps) {
      const o: number[] = [];
      clump(o, c, 0, KIT);
      // An islet's foot spreads in its water, under the ground a body walks on.
      const shown = (i: number) => c.k !== STACK || o[i - (i % STRIDE) + 1] > 0;
      const along = (k: number) => o.filter((_, i) => i % STRIDE === k && shown(i));
      const [x, z] = [along(0), along(2)];
      expect(Math.min(...x), c.k).toBeGreaterThan(c.q[0] - SKIN);
      expect(Math.max(...x), c.k).toBeLessThan(c.q[2] + SKIN);
      expect(Math.min(...z), c.k).toBeGreaterThan(c.q[1] - SKIN);
      expect(Math.max(...z), c.k).toBeLessThan(c.q[3] + SKIN);
      const y = open.ground + c.h;
      const box = def.brushes.filter(
        b =>
          b.min[0] >= c.q[0] - 0.01 &&
          b.max[0] <= c.q[2] + 0.01 &&
          b.min[2] >= c.q[1] - 0.01 &&
          b.max[2] <= c.q[3] + 0.01 &&
          b.max[1] > y + 0.2 &&
          // A grove's trunks are its palms', by instance.
          (c.k !== GROVE || b.max[0] - b.min[0] > GROVE_SIDE / 2),
      );
      const top = Math.max(...box.map(b => b.max[1])) - y;
      expect(Math.max(...along(1)), c.k).toBeGreaterThan(top - SKIN);
    }
    expect(plan.kind).toBeTruthy();
  });
});
