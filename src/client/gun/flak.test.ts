import { describe, expect, it } from 'vitest';
import { STRIDE } from '../mesh';
import type { Vec3 } from '../mesh';
import {
  FLAK_BREECH,
  FLAK_GRIP,
  FLAK_HINGE,
  FLAK_MUZZLES,
  FLAK_TILT,
  flak,
  flakBarrels,
  hinged,
} from './flak';
import { verts } from './testing';
import { FLAK_SCALE } from './flak/shape';
import { BRUSH_ALONG, BRUSH_BASE, WOOD_BASE } from './flak/glsl';
import { BRUSHED, WALNUT } from '../mesh';

const LODS = [0, 1, 2];
const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dist = (a: Vec3, b: Vec3) => Math.hypot(...sub(a, b));
/** The barrels' vertices in the gun's space, opened by `a`. */
const barrels = (lod: number, a = 0) => verts(flakBarrels(lod)).map(v => hinged(v.p, a));

describe('the flak shotgun', () => {
  it('keeps to its vertex budget at each level: about 400 far, 1 800 near, 7 500 close (rounded, engraved)', () => {
    const n = LODS.map(l => (flak(l).length + flakBarrels(l).length) / STRIDE);
    expect(n[0]).toBeLessThan(450);
    expect(n[1]).toBeLessThan(1900);
    expect(n[2]).toBeLessThan(7800);
    expect(n[0]).toBeLessThan(n[1]);
    expect(n[1]).toBeLessThan(n[2]);
    for (const l of LODS) {
      expect(flak(l).length % (STRIDE * 3)).toBe(0);
      expect(flakBarrels(l).length % (STRIDE * 3)).toBe(0);
    }
  });

  it('has no NaN, and unit normals', () => {
    for (const l of LODS) {
      for (const m of [flak(l), flakBarrels(l)]) {
        expect(m.every(Number.isFinite)).toBe(true);
        for (const v of verts(m)) {
          expect(Math.hypot(...v.n)).toBeCloseTo(1, 3);
        }
      }
    }
  });

  it('closes its breech on the action: the barrels’ back at the breech face, the hinge under it', () => {
    for (const l of LODS) {
      const b = barrels(l);
      // Their rearmost point is the brass at the breech face (FLAK_BREECH), 0.5 mm proud of it as
      // modelled (FLAK_SCALE draws it bigger).
      expect(Math.max(...b.map(p => p[2]))).toBeCloseTo(FLAK_BREECH[0][2], 2);
      expect(Math.max(...b.map(p => p[2]))).toBeLessThan(FLAK_HINGE[2] + 0.005 * FLAK_SCALE[2]);
    }
  });

  it('tips the barrels open about the hinge, muzzles down, still attached at the breech', () => {
    for (const l of LODS) {
      const shut = barrels(l);
      for (const a of [0.2, 0.5, 0.8]) {
        const open = barrels(l, a);
        // A rigid turn about the hinge.
        shut.forEach((p, i) => {
          expect(dist(open[i], FLAK_HINGE)).toBeCloseTo(dist(p, FLAK_HINGE), 6);
          expect(open[i][0]).toBe(p[0]);
        });
        // Some of the barrels' part stays within 2 cm of the pin it turns on.
        expect(Math.min(...open.map(p => dist(p, FLAK_HINGE)))).toBeLessThan(0.02);
        // The muzzles drop; the chambers swing forward off the action's standing breech.
        const [m, br] = [FLAK_MUZZLES[0], FLAK_BREECH[0]].map(p => hinged(sub(p, FLAK_HINGE), a));
        expect(m[1]).toBeLessThan(FLAK_MUZZLES[0][1]);
        expect(br[2]).toBeLessThan(FLAK_BREECH[0][2] - a * 0.02);
        expect(dist(br, FLAK_HINGE)).toBeCloseTo(dist(FLAK_BREECH[0], FLAK_HINGE), 6);
      }
    }
  });

  it('has its muzzles in front of everything, at the ends of the two bores', () => {
    for (const l of LODS) {
      const b = barrels(l);
      const front = Math.min(...b.map(p => p[2]));
      expect(front).toBeCloseTo(FLAK_MUZZLES[0][2], 3);
      expect(Math.min(...verts(flak(l)).map(v => v.p[2]))).toBeGreaterThan(FLAK_HINGE[2]);
      for (const m of FLAK_MUZZLES) {
        expect(
          hinged(sub(m, FLAK_HINGE), 0)
            .map((v, i) => v - m[i])
            .every(d => Math.abs(d) < 1e-9),
        ).toBe(true);
      }
      // Left then right.
      expect(FLAK_MUZZLES[0][0]).toBeLessThan(0);
      expect(FLAK_MUZZLES[1][0]).toBeGreaterThan(0);
      // The bores are near black at the muzzle (the far level has none).
      const bore = verts(flakBarrels(l)).filter(
        v =>
          Math.max(...v.c) < 0.02 && hinged(v.p, 0)[2] < FLAK_MUZZLES[0][2] + 0.01 * FLAK_SCALE[2],
      );
      expect(bore.length, `lod ${l}`).toBeGreaterThan(l ? 2 : -1);
    }
  });

  it('holds the fore-end at FLAK_GRIP, under the barrels, and the wrist at the origin', () => {
    // Within 8 cm of it as modelled, drawn bigger (FLAK_SCALE).
    const b = barrels(2).filter(
      p => Math.abs(p[2] - FLAK_GRIP[2]) < 0.08 * FLAK_SCALE[2] && p[1] < FLAK_GRIP[1] + 0.012,
    );
    expect(Math.min(...b.map(p => p[1]))).toBeLessThan(FLAK_GRIP[1] - 0.012);
    expect(Math.max(...b.map(p => Math.abs(p[0])))).toBeLessThan(0.03 * FLAK_SCALE[0]);
    expect(Math.hypot(...FLAK_TILT)).toBeCloseTo(1, 9);
    // The stock's wrist is round the origin.
    const wrist = verts(flak(2)).filter(v => v.layer === WALNUT && Math.abs(v.p[2]) < 0.02);
    expect(Math.min(...wrist.map(v => v.p[1]))).toBeLessThan(0);
    expect(Math.max(...wrist.map(v => v.p[1]))).toBeGreaterThan(0);
  });

  it('glows only in its ember slits, faintly, at the near levels', () => {
    for (const l of [1, 2]) {
      const glow = verts(flakBarrels(l)).filter(v => v.layer === -2);
      // Two slits on each of the two collars, two triangles each.
      expect(glow.length).toBe(4 * 6);
      for (const v of glow) {
        expect(v.c[0]).toBeLessThan(1.2);
        expect(v.c[0]).toBeGreaterThan(v.c[1] * 3);
      }
    }
  });

  it('carries in the colour of its brushed steel and its walnut where each vertex lies, for the shader', () => {
    for (const l of LODS) {
      const all = [...verts(flak(l)), ...verts(flakBarrels(l))];
      const steel = all.filter(v => v.layer === BRUSHED);
      const wood = all.filter(v => v.layer === WALNUT);
      expect(steel.length, `lod ${l}`).toBeGreaterThan(50);
      expect(wood.length, `lod ${l}`).toBeGreaterThan(50);
      for (const v of steel) {
        // Round an axis through the gun, within its width; along it, inside its length.
        expect(Math.hypot(v.c[0] - BRUSH_BASE[0], v.c[1] - BRUSH_BASE[1])).toBeLessThan(0.06);
        const along = (v.c[2] - BRUSH_BASE[2]) / BRUSH_ALONG;
        expect(along).toBeGreaterThan(0.01);
        expect(along).toBeLessThan(0.56);
      }
      for (const v of wood) {
        for (let i = 0; i < 3; i++) {
          expect(Math.abs(v.c[i] - WOOD_BASE[i])).toBeLessThan(0.1);
        }
      }
    }
  });
});
