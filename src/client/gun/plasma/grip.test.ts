import { describe, expect, it } from 'vitest';
import { STRIDE } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { tube } from '../loft';
import type { Station } from '../loft';
import { metal } from '../paint';
import { receiver } from './body';
import { HULL } from './hull';
import { near, verts } from '../testing';
import { GRIP, GRIP_FAR, grip, trigger } from './grip';

/** The triangles of the closed tube through `st`, or of the receiver. */
const solid = (st?: Station[]): Vec3[][] => {
  const out: number[] = [];
  if (st) {
    tube(out, st, 16, metal());
  } else {
    receiver(out);
  }
  const t: Vec3[][] = [];
  for (let i = 0; i < out.length; i += 3 * STRIDE) {
    t.push([0, 1, 2].map(k => out.slice(i + k * STRIDE, i + k * STRIDE + 3) as Vec3));
  }
  return t;
};
/** Whether `p` is inside the closed `tris`: a ray from it toward +x crosses them an odd number of times. */
const inside = (p: Vec3, tris: Vec3[][]) =>
  tris.filter(([a, b, c]) => {
    // Where the ray's line (y, z fixed) meets the triangle's plane, if inside it in (y, z).
    const d = (u: Vec3, v: Vec3, w: Vec3) =>
      (v[1] - u[1]) * (w[2] - u[2]) - (v[2] - u[2]) * (w[1] - u[1]);
    const q: Vec3 = [0, p[1], p[2]];
    const [s0, s1, s2] = [d(a, b, q), d(b, c, q), d(c, a, q)];
    if (!((s0 > 0 && s1 > 0 && s2 > 0) || (s0 < 0 && s1 < 0 && s2 < 0))) {
      return false;
    }
    const all = s0 + s1 + s2;
    const x = (a[0] * s1 + b[0] * s2 + c[0] * s0) / all;
    return x > p[0];
  }).length %
    2 ==
  1;

/** The points round the grip's first and last rings, from its mesh: the lowest and highest along its line. */
const ends = (lod: number) => {
  const out: number[] = [];
  grip(out, lod);
  const v = verts(out).filter(x => x.layer != -2);
  const along = (p: Vec3) => p[1] * 0.894 - p[2] * 0.447;
  const rings = lod ? GRIP : GRIP_FAR;
  const [lo, hi] = [rings[0][0], rings[rings.length - 1][0]];
  return [lo, hi].map(s => v.filter(x => Math.abs(along(x.p) - s) < 1e-4).map(x => x.p));
};

describe('the plasma pistol’s grip', () => {
  it('runs from the lower shell to inside the body: no gap at either end (the user, 2026-12-06)', () => {
    const [body, shell] = [solid(), solid(HULL)];
    for (const lod of [0, 1]) {
      const [low, high] = ends(lod);
      expect(low.length).toBeGreaterThan(7);
      expect(low.filter(p => p[2] < 0.02).length).toBeGreaterThan(2);
      expect(high.length).toBeGreaterThan(7);
      // Its foot: the front in the shell, the back round the battery's mouth, closed under it.
      expect(low.filter(p => p[2] < 0.02 && !inside(p, shell))).toEqual([]);
      expect(high.filter(p => !inside(p, body))).toEqual([]);
    }
  });

  it('holds the battery: 1.6 cm round wherever it goes up the grip, under 5 mm below the origin', () => {
    for (const [s, a, front, back] of GRIP.filter(r => r[0] < -0.005)) {
      expect(Math.min(a, front, back)).toBeGreaterThan(0.0165);
      expect(s).toBeLessThan(0);
    }
  });

  it('has grooves for three fingers on its front and a palm swell on its back', () => {
    const fronts = GRIP.map(r => r[2]);
    // A groove is a ring whose front is under both its neighbours'.
    const grooves = fronts.filter(
      (f, i) => i > 0 && i < fronts.length - 1 && f < fronts[i - 1] && f < fronts[i + 1],
    );
    expect(grooves.length).toBeGreaterThanOrEqual(3);
    const backs = GRIP.filter(r => Math.abs(r[0]) < 0.03).map(r => r[3]);
    expect(Math.max(...backs)).toBeGreaterThan(Math.min(...backs) + 0.0008);
  });

  it('puts a trigger in front of the grip, under the body, in the gun near and far', () => {
    const out: number[] = [];
    trigger(out, 1);
    const t = verts(out);
    // Ahead of the grip's front at the index (3.5 cm up it, some 3 cm forward), below the body.
    expect(Math.min(...t.map(x => -x.p[2]))).toBeGreaterThan(0.033);
    expect(Math.min(...t.map(x => x.p[1]))).toBeLessThan(0.03);
    expect(
      near.filter(
        x => Math.abs(x.p[0]) < 0.004 && -x.p[2] > 0.036 && x.p[1] > 0.018 && x.p[1] < 0.03,
      ).length,
    ).toBeGreaterThan(3);
  });
});
