import { describe, expect, it } from 'vitest';
import { BASE, BEHIND, TIP } from './constants';
import { katana } from './blade';
import type { Vert } from './testing';
import { near, far, range, mean, away, along } from './testing';

describe('the katana model', () => {
  it('is built once per level of detail, in whole triangles with finite unit normals', () => {
    expect(katana(1)).toBe(katana(1));
    for (const v of [near, far]) {
      expect(v.length % 3).toBe(0);
      for (const x of v) {
        expect([...x.p, ...x.n, ...x.c].every(Number.isFinite)).toBe(true);
        expect(Math.hypot(...x.n)).toBeCloseTo(1);
      }
    }
    expect(far.length).toBeLessThan(near.length * 0.7);
    expect(near.length).toBeLessThan(5000);
  });

  it('is a metre from the guard to the point, 1.3 m from the pommel, pointing to -z', () => {
    const [back, front] = range(near, 2);
    expect(back).toBeCloseTo(-TIP, 2);
    // The guard's face is 6.3 cm ahead of the right hand.
    expect(TIP - 0.063).toBeGreaterThan(0.98);
    expect(TIP - 0.063).toBeLessThan(1.03);
    expect(front - back).toBeGreaterThan(1.25);
    expect(front - back).toBeLessThan(1.35);
    // Two hands of grip behind the guard, with a gap between them.
    expect(front).toBeGreaterThan(BEHIND + 0.08);
    expect(front).toBeLessThan(0.25);
  });

  it('has a slightly curved blade as a katana is: the point rises toward the spine, the edge on the outside of the curve', () => {
    const blade = near.filter(v => v.layer == -1 && v.p[2] < -BASE - 0.01);
    const [a, b, c] = [0.07, 0.44, 0.9].map(along);
    const at = (z: number) => blade.filter(v => Math.abs(v.p[2] + z) < 0.005);
    const [root, mid, point] = [a, b, c].map(z => mean(at(z).map(v => v.p[1])));
    // A few centimetres of bend, not a bow.
    expect(point - root).toBeGreaterThan(0.015);
    expect(point - root).toBeLessThan(0.05);
    // The middle is below the chord from the root to the point: the curve is convex on the edge side.
    expect(mid).toBeLessThan(root + ((point - root) * (b - a)) / (c - a) - 0.003);
  });

  it('is a flat blade nearly 4 cm tall, under a centimetre thick, and tapers to a point', () => {
    const blade = near.filter(v => v.layer == -1 && v.p[2] < -BASE - 0.01);
    const section = (z: number) => {
      const v = blade.filter(x => Math.abs(x.p[2] + z) < 0.005);
      return [range(v, 0), range(v, 1)].map(([a, b]) => b - a);
    };
    const [wide, tall] = section(along(0.17));
    expect(wide).toBeGreaterThan(0.007);
    expect(wide).toBeLessThan(0.01);
    expect(tall).toBeGreaterThan(0.035);
    expect(tall).toBeLessThan(0.045);
    // Narrower toward the point, which is one place.
    expect(section(along(0.96))[1]).toBeLessThan(tall * 0.8);
    const tip = blade.filter(v => v.p[2] < -TIP + 1e-6);
    expect(tip.length).toBeGreaterThan(0);
    for (const v of tip) {
      expect(away(v.p, tip[0].p)).toBeLessThan(1e-6);
    }
  });

  it('has a ridge: the faces of a blade section are not all one way', () => {
    const blade = near.filter(v => v.layer == -1 && Math.abs(v.p[2] + along(0.44)) < 0.005);
    const sides = blade.filter(v => Math.abs(v.n[0]) > 0.9);
    // The lower face of a side leans down, the upper one up: the ridge between them.
    const lean = sides.map(v => v.n[1]);
    expect(Math.max(...lean)).toBeGreaterThan(0.05);
    expect(Math.min(...lean)).toBeLessThan(-0.1);
  });

  it('glows cyan along its edge: unlit, above 1 for the bloom, just under the blade', () => {
    const glow = near.filter(v => v.layer == -2);
    expect(glow.length).toBeGreaterThan(300);
    const edge = glow.filter(v => v.p[2] < -BASE - 0.05);
    expect(edge.length).toBeGreaterThan(200);
    for (const v of glow) {
      expect(v.c[1]).toBeGreaterThan(1);
      expect(v.c[2]).toBeGreaterThan(v.c[0] * 2);
    }
    // The lit metal never reaches 1: it does not bloom.
    for (const v of near.filter(x => x.layer == -1)) {
      expect(Math.max(...v.c)).toBeLessThanOrEqual(1);
    }
    // Along the blade the glow is under the steel at the same place.
    const at = (v: Vert[], z: number) =>
      mean(v.filter(x => Math.abs(x.p[2] + z) < 0.01).map(x => x.p[1]));
    const steel = near.filter(v => v.layer == -1 && v.p[2] < -BASE - 0.01);
    expect(at(edge, along(0.44))).toBeLessThan(at(steel, along(0.44)));
  });

  it('has a rounded guard across the blade, a wrapped grip for two hands and a pommel cap', () => {
    const guard = near.filter(
      v => v.p[2] < -0.045 && v.p[2] > -0.07 && Math.hypot(v.p[0], v.p[1]) > 0.025,
    );
    expect(guard.length).toBeGreaterThan(20);
    // Round or rounded square: about 7 cm across, equally wide each way.
    const [x, y] = [range(guard, 0), range(guard, 1)];
    expect(x[1] - x[0]).toBeGreaterThan(0.06);
    expect(x[1] - x[0]).toBeLessThan(0.085);
    expect((y[1] - y[0]) / (x[1] - x[0])).toBeGreaterThan(0.85);
    expect((y[1] - y[0]) / (x[1] - x[0])).toBeLessThan(1.15);
    // The grip: a few centimetres thick, over 25 cm long, in two colours.
    const handle = near.filter(v => v.layer == -1 && v.p[2] > -0.05 && v.p[2] < 0.2);
    expect(range(handle, 2)[1] - range(handle, 2)[0]).toBeGreaterThan(0.24);
    expect(Math.max(...handle.map(v => Math.hypot(v.p[0], v.p[1])))).toBeLessThan(0.03);
    expect(new Set(handle.map(v => v.c.join())).size).toBeGreaterThanOrEqual(2);
    // The pommel is past the second hand.
    expect(range(near, 2)[1]).toBeGreaterThan(BEHIND + 0.08);
  });

  it('has its normals outward on the blade and the grip, wound the way they say', () => {
    const lit = near.filter(v => v.layer == -1);
    let checked = 0;
    for (let i = 0; i < near.length; i += 3) {
      const [a, b, c] = [near[i], near[i + 1], near[i + 2]];
      if (a.layer != -1 || a.p[2] < -along(0.95) || a.p[2] > 0.2) {
        continue;
      }
      const [u, w] = [b, c].map(q => [0, 1, 2].map(k => q.p[k] - a.p[k]));
      const f = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
      expect(f[0] * a.n[0] + f[1] * a.n[1] + f[2] * a.n[2]).toBeGreaterThan(0);
      // Away from the axis of its ring: the mean of the vertices of the part at that place.
      const ring = lit.filter(v => Math.abs(v.p[2] - a.p[2]) < 0.004);
      const centre = [mean(ring.map(v => v.p[0])), mean(ring.map(v => v.p[1]))];
      const mid = [0, 1].map(k => (a.p[k] + b.p[k] + c.p[k]) / 3 - centre[k]);
      expect(a.n[0] * mid[0] + a.n[1] * mid[1]).toBeGreaterThanOrEqual(-1e-9);
      checked++;
    }
    expect(checked).toBeGreaterThan(300);
  });
});
