import { describe, expect, it } from 'vitest';
import { JOINT as J, REST } from '../rig';
import { abdomen } from './abdomen';

// The chest joint's rest height up the trunk, as ribs() in body.ts takes it.
const CHEST_Y = REST[J.PELVIS][1] + REST[J.SPINE][1] + REST[J.CHEST][1];
const mean = (c: number[]) => c.reduce((a, b) => a + b, 0) / c.length;

describe('the xeno abdomen after human anatomy', () => {
  it('rises the costal margin from the flanks to the xiphoid in an inverted V', () => {
    for (const lod of [0, 1, 2, 3]) {
      const [left, right] = abdomen(CHEST_Y, lod);
      for (const [pts] of [left, right]) {
        // From the flank to the middle: the apex is above the flank end.
        expect(pts[pts.length - 1][1]).toBeGreaterThan(pts[0][1] + 0.1);
        expect(Math.abs(pts[0][0])).toBeGreaterThan(Math.abs(pts[pts.length - 1][0]));
      }
    }
  });

  it('builds six rectus blocks close up, three either side of the midline, stacked down', () => {
    expect(abdomen(CHEST_Y, 0)).toHaveLength(2);
    for (const lod of [1, 2, 3]) {
      const blocks = abdomen(CHEST_Y, lod).slice(2);
      expect(blocks).toHaveLength(6);
      const apex = Math.max(...abdomen(CHEST_Y, lod)[0][0].map(p => p[1]));
      for (const side of [blocks.slice(0, 3), blocks.slice(3)]) {
        const xs = side.map(([pts]) => mean(pts.map(p => p[0])));
        expect(xs.every(x => Math.sign(x) === Math.sign(xs[0]))).toBe(true);
        expect(Math.min(...xs.map(Math.abs))).toBeGreaterThan(0);
        const ys = side.map(([pts]) => mean(pts.map(p => p[1])));
        expect(ys[0]).toBeGreaterThan(ys[1]);
        expect(ys[1]).toBeGreaterThan(ys[2]);
        expect(ys[0]).toBeLessThan(apex);
      }
      expect(Math.sign(mean(blocks[0][0].map(p => p[0])))).toBe(
        -Math.sign(mean(blocks[3][0].map(p => p[0]))),
      );
    }
  });
});
