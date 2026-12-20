import { describe, expect, it } from 'vitest';
import { sword } from '../katana/sword';
import { wristBlades, wristHousing } from '../katana/wrist';
import { axis } from '../rig';
import { STRIDE } from '../mesh';
import { through, warmSteps } from '../render/shots';
import * as store from '../render/store';
import type { Pieces } from '../render/store';
import { Verts } from '../verts';
import { held } from './held';
import { cycleAt } from './rocket/cycle';
import { drawLauncher } from './rocket/draw';

describe('the weapons at load (gun/warm.ts)', () => {
  it('builds no weapon in a frame of the match: guns through a reload, the launcher, the blades', () => {
    warmSteps().forEach(through);
    const filled = store.filled;
    const out = new Verts();
    const list: Pieces = [];
    const q = axis([0, 1, 0], 0.7);
    const ax = [
      [0.8, 0, -0.6],
      [0, 1, 0],
      [0.6, 0, 0.8],
    ] as [number, number, number][];
    for (const lod of [0, 1, 2]) {
      for (const w of [0, 1, 2, 3, 4]) {
        for (const swap of [-1, 0.13, 0.52, 0.88]) {
          held(out, [3, 1, 2], q, lod, 0.9, undefined, 0, w, 0.4, { list, swap, shots: 2 });
          held(out, [3, 1, 2], q, lod, 0.9, undefined, 0, w, 0.4, { list, swap, skin: !w });
        }
      }
      for (const u of [-1, 0.2, 0.6]) {
        drawLauncher(out, [1, 1, 1], ax, lod, 1, cycleAt(4, 2, u), undefined, list, q);
      }
    }
    for (const lod of [0, 1]) {
      sword(out, [1, 1, 1], ax, lod, 0.3, 1, 1, 0, q, list);
      wristHousing(out, [1, 1, 1], q, lod, list);
      wristBlades(out, [1, 1, 1], q, lod, 1, list);
    }
    expect(list.length).toBeGreaterThan(0);
    expect(store.filled).toBe(filled);
  }, 120000);

  it("builds the launcher's stored parts in the hand's axes: held in a turned hand, it lies as when placed whole", () => {
    // The warm-up once stored them in the world's axes: the own view showed the launcher upright (2026-12-20).
    warmSteps().forEach(through);
    const q = axis([0.3, 0.9, 0.2], 1.1);
    for (const lod of [1, 2]) {
      const [whole, pieced] = [new Verts(), new Verts()];
      const list: Pieces = [];
      held(whole, [3, 1, 2], q, lod, 0.9, undefined, 0, 5, 0);
      held(pieced, [3, 1, 2], q, lod, 0.9, undefined, 0, 5, 0, { list });
      list.forEach(d => store.expand(pieced, d));
      expect(pieced.length).toBe(whole.length);
      for (let i = 0; i < whole.length; i += STRIDE) {
        for (let c = 0; c < 3; c++) {
          expect(pieced.a[i + c]).toBeCloseTo(whole.a[i + c], 4);
        }
      }
    }
  });
});
