import { describe, expect, it } from 'vitest';
import { STRIDE } from '../mesh';
import { arrow, yumi } from './bow';
import type { Lod } from '../shape/cache';
import { YUMI } from './data/bow';

const count = (v: number[]) => v.length / STRIDE;
const zs = (v: number[]) => Array.from({ length: count(v) }, (_, i) => v[i * STRIDE + 2]);
const xs = (v: number[]) => Array.from({ length: count(v) }, (_, i) => v[i * STRIDE]);

describe('recurve bow', () => {
  it('keeps the vertex budget per level of detail', () => {
    const budget = [1116, 3200, 9600];
    for (const lod of [0, 1, 2] as Lod[]) {
      expect(count(yumi(lod, 0.8, true))).toBeLessThanOrEqual(budget[lod]);
    }
  });

  it('keeps the string nock where the hand and arrow placement expect it', () => {
    const draw = 0.8;
    const nockZ = YUMI.bend * (1 + 0.45 * draw) + YUMI.pull * draw + 0.01;
    const back = Math.max(...zs(yumi(2, draw, true)));
    // The string and its nocking point are the rearmost parts, within a serving's thickness of it.
    expect(back).toBeGreaterThanOrEqual(nockZ - 1e-6);
    expect(back).toBeLessThan(nockZ + 0.03);
  });

  it('draws a thick arrow', () => {
    for (const lod of [0, 1, 2] as Lod[]) {
      const x = xs(arrow(lod));
      expect(Math.max(...x) - Math.min(...x)).toBeGreaterThanOrEqual(0.014);
    }
  });
});
