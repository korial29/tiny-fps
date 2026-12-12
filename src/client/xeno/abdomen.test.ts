import { describe, expect, it } from 'vitest';
import { JOINT as J, REST } from '../rig';
import type { Vec3 } from '../mesh';
import { abdomen, pads } from './abdomen';
import { RECTUS } from './data/body';
import { hug } from './hug';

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

// 2026-12-12, the user: the abs read as raw blocks. Each column one fine sheet grown out of the
// skin: at least 8 segments down each block on every near level, its rim no higher than the skin
// and facing within 12 degrees of the skin's own normal there (the tubes met it near square), each
// block's middle still a centimetre proud, the seams between them sunk under 60 % of it.
describe('the xeno rectus as columns grown out of the skin', () => {
  const angle = (a: Vec3, b: Vec3) =>
    (Math.acos(
      Math.min(
        1,
        a.reduce((s, v, i) => s + v * b[i], 0),
      ),
    ) *
      180) /
    Math.PI;
  const unitOf = (v: number[]) => v.map(c => c / Math.hypot(...v)) as Vec3;
  /** Point p's height over the skin, and the skin's normal there off its own slopes. */
  const skinAt = (p: Vec3): [number, Vec3] => {
    const skin = hug(p, CHEST_Y, 0);
    const e = 1e-4;
    // Central differences, as pads() takes them: the skin's rings kink its slope.
    const [a, b] = [0, 1].map(k => {
      const [hi, lo] = [e, -e].map(d =>
        hug(p.map((v, i) => v + (i == k ? d : 0)) as Vec3, CHEST_Y, 0),
      );
      return hi.map((c, i) => c - lo[i]);
    });
    const c = unitOf([
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ]);
    const off = unitOf(hug(p, CHEST_Y, 0.01).map((v, i) => v - skin[i]));
    const n = (c.reduce((s, v, i) => s + v * off[i], 0) < 0 ? c.map(v => -v) : c) as Vec3;
    return [p.reduce((s, v, i) => s + (v - skin[i]) * off[i], 0), n];
  };
  /** A column's row heights (y) and their middle's height over the skin. */
  const middle = (rows: [Vec3, Vec3][][]) =>
    rows.map(r => {
      const p = r.reduce((a, b) => (skinAt(a[0])[0] > skinAt(b[0])[0] ? a : b))[0];
      return [p[1], skinAt(p)[0]];
    });

  // 2026-12-12, the user: the abs packed closer. Rows 2 mm apart at most (12, then 4 before), the
  // inner edges 2 mm off the middle (10, then 4), each column's inner rim on that edge.
  it('packs the blocks close: narrow seams between rows and at the linea alba', () => {
    RECTUS.slice(1).forEach(([top], b) =>
      expect(RECTUS[b][1] - top).toBeLessThanOrEqual(0.002 + 1e-9),
    );
    for (const [, , inn] of RECTUS) {
      expect(inn).toBeLessThanOrEqual(0.002);
    }
    for (const rows of pads(CHEST_Y, 3)) {
      const rim = rows.map(r => r[0][0]);
      const per = (p: Vec3) => Math.abs(Math.atan2(p[0], -p[2]));
      expect(Math.max(...rim.map(per)) * 0.13).toBeLessThan(0.004);
    }
  });

  it('has two columns close up and none far', () => {
    expect(pads(CHEST_Y, 0)).toHaveLength(0);
    for (const lod of [1, 2, 3]) {
      expect(pads(CHEST_Y, lod)).toHaveLength(2);
    }
  });

  it('steps down each block in at least 8 segments', () => {
    for (const lod of [1, 2, 3]) {
      for (const rows of pads(CHEST_Y, lod)) {
        for (const [top, bottom] of RECTUS) {
          const on = rows.filter(r => r[0][0][1] <= top + 1e-9 && r[0][0][1] >= bottom - 1e-9);
          expect(on.length - 1).toBeGreaterThanOrEqual(8);
        }
      }
    }
  });

  it('grows each column out of the skin with no step at its rim', () => {
    for (const lod of [1, 2, 3]) {
      for (const rows of pads(CHEST_Y, lod)) {
        const rim = [
          ...rows[0],
          ...rows[rows.length - 1],
          ...rows.flatMap(r => [r[0], r[r.length - 1]]),
        ];
        for (const [p, n] of rim) {
          const [lift, out] = skinAt(p);
          // Under the skin or on it, by a few millimetres at most.
          expect(lift).toBeLessThanOrEqual(1e-6);
          expect(lift).toBeGreaterThan(-0.004);
          expect(angle(n, out)).toBeLessThan(12);
        }
      }
    }
  });

  it('keeps each block proud and the grooves between them soft but sunk', () => {
    for (const lod of [1, 2, 3]) {
      for (const rows of pads(CHEST_Y, lod)) {
        const mid = middle(rows);
        const peak = (a: number, b: number) =>
          Math.max(...mid.filter(([y]) => y <= a && y >= b).map(([, h]) => h));
        RECTUS.forEach(([top, bottom], b) => {
          const high = peak(top, bottom);
          expect(high).toBeGreaterThan(0.01);
          if (b) {
            // The seam's floor, its lowest row between the blocks: under 60 % of either.
            const groove = Math.min(
              ...mid.filter(([y]) => y <= RECTUS[b - 1][1] && y >= top).map(([, h]) => h),
            );
            expect(groove).toBeLessThan(
              0.6 * Math.min(high, peak(RECTUS[b - 1][0], RECTUS[b - 1][1])),
            );
            expect(groove).toBeGreaterThan(0);
          }
        });
      }
    }
  });
});
