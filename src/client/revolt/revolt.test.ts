import { describe, expect, it } from 'vitest';
import { REVOLT } from '../../shared/revolt/level';
import { CARS, boxesOf } from '../../shared/revolt/cars';
import { STRIDE } from '../mesh';
import { drive } from '../render/tasks';
import { car } from './cars/car';
import load from './revolt';

describe("the insurgent city's scenery", () => {
  it('has no vertex out of numbers', async () => {
    const d = await drive(load(REVOLT));
    for (const v of [d.land, d.dressing?.v ?? [], d.smoke ?? []]) {
      expect(v.length % STRIDE).toBe(0);
      expect(v.findIndex(n => !Number.isFinite(n))).toBe(-1);
    }
  }, 60_000);

  it('draws each car within what stops a body, but for its mirrors, doors and teeth of glass', () => {
    for (const [i, c] of CARS.entries()) {
      const out: number[] = [];
      car(out, c, i + 1, true);
      const boxes = boxesOf(c);
      const [x0, x1] = [Math.min(...boxes.map(b => b[0])), Math.max(...boxes.map(b => b[1]))];
      const [z0, z1] = [Math.min(...boxes.map(b => b[4])), Math.max(...boxes.map(b => b[5]))];
      const top = Math.max(...boxes.map(b => b[3]));
      let outside = 0;
      for (let o = 0; o < out.length; o += STRIDE) {
        const [x, y, z] = [out[o], out[o + 1], out[o + 2]];
        const over = Math.max(x0 - x, x - x1, z0 - z, z - z1);
        outside += over > 0.12 || y > top + 0.12 ? 1 : 0;
      }
      expect(outside / (out.length / STRIDE), `${c.model} ${i}`).toBeLessThan(0.12);
    }
  });
});
