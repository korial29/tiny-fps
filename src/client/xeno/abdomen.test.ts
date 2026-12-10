import { describe, expect, it } from 'vitest';
import { JOINT as J, REST } from '../rig';
import type { Vec3 } from '../mesh';
import { abdomen } from './abdomen';

// The chest joint's rest height up the trunk, as ribs() in body.ts takes it.
const CHEST_Y = REST[J.PELVIS][1] + REST[J.SPINE][1] + REST[J.CHEST][1];
const mean = (c: number[]) => c.reduce((a, b) => a + b, 0) / c.length;
/** Point `p`'s distance to the segment from `a` to `b`. */
const toSegment = (p: Vec3, a: Vec3, b: Vec3) => {
  const ab = b.map((v, i) => v - a[i]);
  const ap = p.map((v, i) => v - a[i]);
  const t = Math.min(
    Math.max(ap.reduce((s, v, i) => s + v * ab[i], 0) / ab.reduce((s, v) => s + v * v, 0), 0),
    1,
  );
  return Math.hypot(...ap.map((v, i) => v - t * ab[i]));
};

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

  // 2026-12-10, the user: the top pair cut into the lowest ribs. The ribs stop on the margin's
  // cord, so a block clear of the cord (tubes apart, their whole radii) is clear of the ribs.
  it('keeps every rectus block inside the V, clear of the margin and the ribs on it', () => {
    for (const lod of [1, 2, 3]) {
      const cords = abdomen(CHEST_Y, lod);
      for (const [pts, radii] of cords.slice(2)) {
        for (const [rim, rims] of cords.slice(0, 2)) {
          for (let k = 0; k < pts.length; k++) {
            for (let j = 1; j < rim.length; j++) {
              const gap = toSegment(pts[k], rim[j - 1], rim[j]) - radii[k];
              expect(gap - Math.max(rims[j - 1], rims[j])).toBeGreaterThan(0);
            }
          }
        }
      }
    }
  });
});
