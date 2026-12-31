import { describe, expect, it } from 'vitest';
import { STRIDE, cross, dot, sub } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Lod } from '../../shape/cache';
import { verts } from '../../gun/testing';
import { MUZZLE, NOCK, crossbow, crossbowMag, quarrel } from './model';

const LODS: Lod[] = [0, 1, 2];
const pieces = (lod: Lod) => ({
  cocked: crossbow(lod, true),
  loosed: crossbow(lod, false),
  mag: crossbowMag(lod),
  quarrel: quarrel(lod),
});
/** The most vertices a level may draw, magazine and bolt with it: the laser rifle's counts, but in hand the rail gun's. */
const CAP = [1248, 4572, 6240];

describe('the repeating crossbow', () => {
  it('has finite vertices with unit normals, each face wound the way its normals look', () => {
    for (const lod of LODS) {
      for (const [name, v] of Object.entries(pieces(lod))) {
        expect(v.length % (3 * STRIDE), name).toBe(0);
        expect(v.length, name).toBeGreaterThan(0);
        expect(v.every(Number.isFinite), `${name} ${lod}`).toBe(true);
        const vs = verts(v);
        let wrong = 0;
        for (let i = 0; i < vs.length; i += 3) {
          const [a, b, c] = vs.slice(i, i + 3);
          const f = cross(sub(b.p, a.p), sub(c.p, a.p));
          const n = [0, 1, 2].map(k => a.n[k] + b.n[k] + c.n[k]) as Vec3;
          wrong += +(dot(f, n) <= 0);
          expect(Math.hypot(...a.n)).toBeCloseTo(1, 5);
        }
        expect(wrong, `${name} ${lod}`).toBe(0);
      }
    }
  });

  it('draws no more than the long guns at each level', () => {
    for (const lod of LODS) {
      const { cocked, loosed, mag, quarrel: q } = pieces(lod);
      const all = (Math.max(cocked.length, loosed.length) + mag.length + q.length) / STRIDE;
      expect(all, `lod ${lod}`).toBeLessThanOrEqual(CAP[lod]);
    }
  });

  it('has the bolt on one axis from the string to past the riser, tail at the nock', () => {
    expect([NOCK[0], NOCK[1]]).toEqual([MUZZLE[0], MUZZLE[1]]);
    expect(MUZZLE[2]).toBeLessThan(NOCK[2]);
    const vs = verts(quarrel(2));
    const z = vs.map(v => v.p[2]);
    expect(Math.max(...z)).toBeCloseTo(0, 5);
    // Its tip stands out of the bow.
    expect(NOCK[2] + Math.min(...z)).toBeLessThan(MUZZLE[2] - 0.05);
    for (const axis of [0, 1]) {
      const c = vs.map(v => v.p[axis]);
      expect(Math.max(...c) + Math.min(...c)).toBeCloseTo(0, 2);
    }
    // The cocked string passes through the nock; let go, it lies well ahead of it.
    const at = (cocked: boolean) =>
      Math.min(
        ...verts(crossbow(2, cocked)).map(v => Math.hypot(...v.p.map((x, k) => x - NOCK[k]))),
      );
    expect(at(true)).toBeLessThan(0.003);
    expect(at(false)).toBeGreaterThan(at(true));
  });

  it('keeps the magazine apart: the yellow case is in it, none of it in the body', () => {
    const yellow = (v: number[]) =>
      verts(v).filter(x => x.layer == -1 && x.c[0] > 0.5 && x.c[1] > 0.4 && x.c[2] < 0.3).length;
    for (const lod of LODS) {
      expect(yellow(crossbowMag(lod))).toBeGreaterThan(0);
      expect(yellow(crossbow(lod, true))).toBe(0);
    }
  });
});
