import { describe, expect, it } from 'vitest';
import { LAYOUT, MOON, MOON_SURVIVAL } from '../../shared/moon';
import { PADS } from '../../shared/moon/layout';
import { STRIDE } from '../mesh';
import { level } from '../render/level';
import { build } from '../../shared/world';
import { PAD } from './data';
import { moonscape } from './scene';
import { pad } from './pad';

type P = [x: number, y: number, z: number];

/** The triangles of `v` that face up, whole within `r` metres of (x, z) on both axes and under 2 m. */
const tops = (v: number[], [x, z, r]: number[]): P[][] => {
  const out: P[][] = [];
  for (let i = 0; i < v.length; i += 3 * STRIDE) {
    const t = [0, 1, 2].map(k => v.slice(i + k * STRIDE, i + k * STRIDE + 3) as P);
    const [a, b, c] = t;
    const up = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    const on = (p: P) => Math.abs(p[0] - x) < r && Math.abs(p[2] - z) < r && p[1] < 2;
    if (up > 1e-9 && t.every(on)) {
      out.push(t);
    }
  }
  return out;
};
const area = ([a, b, c]: P[]) =>
  Math.abs((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2])) / 2;

/** How deep two triangles overlap in plan, metres: the least shadow they share on a side's normal, 0 or less when apart. */
const overlap = (s: P[], t: P[]) => {
  let least = Infinity;
  for (const q of [s, t]) {
    for (let k = 0; k < 3; k++) {
      const [a, b] = [q[k], q[(k + 1) % 3]];
      const l = Math.hypot(b[0] - a[0], b[2] - a[2]);
      const [nx, nz] = [(b[2] - a[2]) / l, (a[0] - b[0]) / l];
      const [u, v] = [s, t].map(w => w.map(p => p[0] * nx + p[2] * nz));
      least = Math.min(
        least,
        Math.min(Math.max(...u), Math.max(...v)) - Math.max(Math.min(...u), Math.min(...v)),
      );
    }
  }
  return least;
};

/** The pairs of `l` one over the other in plan with less than 10 cm between their heights. */
const stacked = (l: P[][]) =>
  l.flatMap((s, i) =>
    l
      .slice(i + 1)
      .filter(
        t =>
          Math.min(...s.map(p => p[1])) - Math.max(...t.map(p => p[1])) < 0.1 &&
          Math.min(...t.map(p => p[1])) - Math.max(...s.map(p => p[1])) < 0.1 &&
          overlap(s, t) > 1e-6,
      )
      .map(t => [s, t]),
  );

describe('the landing pads', () => {
  // The depth buffer's step is 2 cm at 180 m and 10 cm at 410 m: closer faces flicker from a ship
  // (the user, 2027-01-02).
  it.each([
    ['the map', MOON],
    ['the survival map', MOON_SURVIVAL],
  ])('lay no face over another within 10 cm on %s, brushes included', (_, def) => {
    const drawn = level(build(def)).concat(moonscape(def));
    for (const [x, z, r] of LAYOUT.pads) {
      const l = tops(drawn, [x, z, r + 0.2]);
      expect(l.length).toBeGreaterThan(300);
      expect(stacked(l)).toHaveLength(0);
    }
    // The probe sees a face 2 cm over another.
    const [x, z, r] = LAYOUT.pads[0];
    const l = tops(drawn, [x, z, r + 0.2]);
    expect(stacked([...l, l[0].map(([a, b, c]): P => [a, b + 0.02, c])]).length).toBeGreaterThan(0);
  });

  it('cover the whole of their brush, which only collides', () => {
    const v: number[] = [];
    pad(v, 0, 0);
    const sum = tops(v, [0, 0, 14]).reduce((s, t) => s + area(t), 0);
    expect(sum).toBeCloseTo((2 * PAD.radius) ** 2, 6);
    for (const [x, z, r] of PADS) {
      expect(r).toBe(PAD.radius);
      const b = MOON.brushes.filter(
        ({ min, max }) => min[0] === x - r && max[0] === x + r && min[2] === z - r,
      );
      expect(b).toHaveLength(1);
      expect([b[0].min[1], b[0].max, b[0].ghost]).toEqual([0, [x + r, PAD.deck, z + r], true]);
    }
  });

  it('have no crack: each edge over the ground is shared by two triangles', () => {
    const v: number[] = [];
    pad(v, 40, 220);
    const edges = new Map<string, number>();
    for (let i = 0; i < v.length; i += 3 * STRIDE) {
      const t = [0, 1, 2].map(k => v.slice(i + k * STRIDE, i + k * STRIDE + 3));
      t.forEach((p, k) => {
        const q = t[(k + 1) % 3];
        if (p[1] || q[1]) {
          const key = [`${p}`, `${q}`].sort().join(' ');
          edges.set(key, (edges.get(key) ?? 0) + 1);
        }
      });
    }
    expect([...edges].filter(([, n]) => n !== 2)).toEqual([]);
  });
});
