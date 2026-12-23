import { describe, expect, it } from 'vitest';
import { ROLE } from '../../shared/kit';
import { STRIDE, basis, cross, dot, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { mirrorZ } from '../shape/mirror';
import { banner } from './banner';
import { LAMPED } from './data';
import { area, offset, triangles } from './outline';
import type { P } from './data';
import { statue } from './statue';

const FACTIONS = [ROLE.MARINE, ROLE.NINJA, ROLE.HUNTER];
const points = (o: number[]) =>
  Array.from({ length: o.length / STRIDE }, (_, i) => o.slice(i * STRIDE, (i + 1) * STRIDE));
const FOOT: Vec3 = [3, 1.4, -7];
const statueOf = (role: number, yaw = 0) => {
  const o: number[] = [];
  statue(o, { role, foot: FOOT, yaw, scale: 0.9 });
  return o;
};
const CLOTH = [0.8, 0.08, 0.06];
const bannerOf = (role: number, yaw = 0) => {
  const o: number[] = [];
  banner(o, { role, cloth: CLOTH, top: FOOT, yaw, width: 2, height: 3.6, reach: 0.25 });
  return o;
};
/** The flat triangles wound against their normal; the rod's round ones are the kit's (mesh.ts capsule()). */
const inverted = (o: number[]) => {
  const v = points(o);
  let bad = 0;
  for (let i = 0; i < v.length; i += 3) {
    const [a, b, c] = [0, 1, 2].map(k => v[i + k].slice(0, 3) as Vec3);
    const n = cross(sub(b, a), sub(c, a));
    const [m, ...rest] = [0, 1, 2].map(k => v[i + k].slice(3, 6) as Vec3);
    const flat = rest.every(q => dot(q, m) > 1 - 1e-9);
    bad += flat && Math.hypot(...n) > 1e-9 && dot(unit(n), m) < 0.999 ? 1 : 0;
  }
  return bad;
};

describe('the emblems', () => {
  it('are wound to face their normals at any yaw, and once mirrored for a base across the map', () => {
    for (const role of FACTIONS) {
      for (const yaw of [0, 1, Math.PI / 2, -2.5]) {
        for (const o of [statueOf(role, yaw), bannerOf(role, yaw)]) {
          expect(o.every(Number.isFinite)).toBe(true);
          expect(inverted(o)).toBe(0);
          expect(inverted(mirrorZ(o, 280))).toBe(0);
        }
      }
    }
  });

  it('turn with their yaw and nothing else', () => {
    const yaw = 0.7;
    const [r, , f] = basis(yaw, 0);
    for (const make of [statueOf, bannerOf]) {
      const [a, b] = [points(make(ROLE.HUNTER)), points(make(ROLE.HUNTER, yaw))];
      expect(b).toHaveLength(a.length);
      a.forEach(([x, y, z], i) => {
        const [u, w] = [x - FOOT[0], FOOT[2] - z];
        expect(b[i][0]).toBeCloseTo(FOOT[0] + r[0] * u + f[0] * w, 6);
        expect(b[i][1]).toBeCloseTo(y, 6);
        expect(b[i][2]).toBeCloseTo(FOOT[2] + r[2] * u + f[2] * w, 6);
      });
    }
  });

  it('stand whole on their foot, the same on both faces, thick enough to read from the side', () => {
    for (const role of FACTIONS) {
      const v = points(statueOf(role)).map(([x, y, z]) => [x - 3, y - 1.4, z + 7]);
      const most = (k: number) => Math.max(...v.map(p => p[k]));
      const least = (k: number) => Math.min(...v.map(p => p[k]));
      expect(least(1)).toBeCloseTo(0, 6);
      expect(most(1)).toBeGreaterThan(1.7);
      expect(most(1)).toBeLessThan(2.05);
      for (const k of [0, 2]) {
        expect(most(k)).toBeCloseTo(-least(k), 6);
        expect(most(k)).toBeLessThan(0.95);
      }
      expect(most(2)).toBeGreaterThan(0.2);
    }
  });

  it('glow on a statue only when asked, its shape the same', () => {
    for (const role of FACTIONS) {
      const o: number[] = [];
      statue(o, { role, foot: FOOT, yaw: 0, scale: 0.9, glow: 0.5 });
      const [lit, plain] = [points(o), points(statueOf(role))];
      expect(lit.map(p => p.slice(0, 6))).toEqual(plain.map(p => p.slice(0, 6)));
      // The stand stays as it was; the emblem glows at that share of its colours.
      lit.forEach((p, i) => {
        if (p[8] === plain[i][8]) {
          expect(p).toEqual(plain[i]);
        } else {
          expect(p[8]).toBe(-2);
          expect(p[6]).toBeCloseTo(plain[i][6] * 0.5, 9);
        }
      });
      expect(lit.some((p, i) => p[8] !== plain[i][8])).toBe(true);
    }
  });

  it("light the Krigare's eyes only on a statue", () => {
    const lit = FACTIONS.map(role => points(statueOf(role)).some(p => p[8] === -2));
    expect(lit).toEqual([false, false, true]);
  });

  it('light the whole front of a banner evenly, so that it reads in the shade and never burns out', () => {
    for (const role of FACTIONS) {
      // Facing -z, the cloth's front and what lies on it; the rod is over its top.
      const front = points(bannerOf(role)).filter(p => p[1] < 1.3 && p[5] < -0.99);
      expect(front.length).toBeGreaterThan(1000);
      expect(front.every(p => p[8] === -2)).toBe(true);
      const cloth = front.filter(p => CLOTH.every((c, i) => p[[6, 7, 9][i]] === c * LAMPED));
      expect(cloth.length).toBeGreaterThan(0);
      const most = Math.max(...front.map(p => p[6]));
      expect(most > 1).toBe(role === ROLE.HUNTER);
    }
  });

  it('glow at the share the map asks for, LAMPED unless it does', () => {
    const at = {
      role: ROLE.NINJA,
      cloth: CLOTH,
      top: FOOT,
      yaw: 0,
      width: 2,
      height: 3.6,
      reach: 0.25,
    };
    const [plain, same, lit]: number[][] = [[], [], []];
    banner(plain, at);
    banner(same, { ...at, lamp: LAMPED });
    banner(lit, { ...at, lamp: 0.7 });
    expect(same).toEqual(plain);
    expect(points(lit).some(p => p[6] === CLOTH[0] * 0.7)).toBe(true);
    expect(points(lit).some(p => p[6] === CLOTH[0] * LAMPED)).toBe(false);
  });

  it('lie flat on their cloth, in it, each part over the one behind', () => {
    for (const role of FACTIONS) {
      const v = points(bannerOf(role)).map(([x, y, z]) => [x - 3, y - 1.4, -7 - z]);
      // The rod is over the cloth's top: under it, all is within the cloth and 5 cm of it.
      const under = v.filter(p => p[1] < -0.1);
      expect(Math.max(...under.map(p => Math.abs(p[0])))).toBeLessThanOrEqual(1);
      expect(Math.min(...under.map(p => p[1]))).toBeCloseTo(-3.6, 6);
      expect(Math.max(...under.map(p => p[2]))).toBeLessThan(0.05);
      expect(Math.min(...under.map(p => p[2]))).toBeGreaterThan(-0.003);
    }
  });
});

describe('outlines', () => {
  const L: P[] = [
    [0, 0],
    [2, 0],
    [2, 1],
    [1, 1],
    [1, 2],
    [0, 2],
  ];

  it('cuts a hollow outline into triangles that cover it', () => {
    const t = triangles(L);
    expect(t).toHaveLength(4);
    expect(t.every(q => area(q) > 0)).toBe(true);
    expect(t.reduce((s, q) => s + area(q), 0)).toBeCloseTo(area(L), 9);
  });

  it('moves every edge but the seam with the mirror', () => {
    const q = offset(L, -0.1);
    expect(q[0]).toEqual([0, 0.1]);
    expect(q[3][0]).toBeCloseTo(0.9, 9);
    expect(q[3][1]).toBeCloseTo(0.9, 9);
    expect(q[5][0]).toBeCloseTo(0, 9);
  });
});
