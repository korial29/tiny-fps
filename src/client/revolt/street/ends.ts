// The station's two ends and its roofs' undersides (station.ts): what shuts the hall at the back, and what closes each aisle.
import type { Vec3 } from '../../mesh';
import { tube } from '../../shape/rounded';
import { sheet } from '../../shape/sheet';
import { facet, rod, slab } from '../../yard/kit';
import type { Ink } from '../../yard/kit';
import { CHROME, LACQUER, LIGHT, mottle, paint, scale } from '../kit';
import type { Rgb, Site } from '../kit';
import { worn } from '../shops/front';
import { hung } from './marks';
import { frontOf } from '../shops/frame';

export const [Z0, Z1] = [-40, -25];
/** The aisles from `IN` to `OUT` each side, the nave between; the skylight. */
export const [IN, OUT] = [5, 14];
export const HOLE = { x: 2.5, z0: -38.5, z1: -29.5 };
const IRON: Rgb = [0.05, 0.13, 0.11];
const GOLD: Rgb = [0.4, 0.27, 0.08];
export const EDGE = 0.34;

export const iron = (s: Site, seed = 1) => paint(s.out, worn(scale(IRON, 1.5), seed), LACQUER);
export const gold = (s: Site) => paint(s.out, GOLD, CHROME);

/** An arch of two bands and struts across the nave's two ends, on the street's side the station's ring of light. */
export const ends = (s: Site) => {
  const k = iron(s, 13);
  const g = gold(s);
  for (const z of [Z1 - 0.3, Z0 + 0.3]) {
    const at = (t: number, o: number): Vec3 => {
      const a = Math.PI * t;
      return [-4.5 * Math.cos(a), 3.7 + (1.1 + o) * Math.sin(a) + (o ? 0.35 : 0), z];
    };
    const n = s.coarse ? 10 : 22;
    for (const o of [0, 0.3]) {
      tube(
        k,
        Array.from({ length: n + 1 }, (_, i) => at(i / n, o)),
        0.05,
        6,
      );
    }
    for (let i = 1; i < n; i++) {
      rod(k, at(i / n, 0), at((i + (i % 2 ? 0.7 : -0.7)) / n, 0.3), 0.02, 4);
    }
  }
  // The ring and its bar, white and blue, out on one side; swung on the chain that is left.
  const z = Z1 - 0.1;
  const c: Vec3 = [0, 4.72, z];
  const turn = ([x, y]: readonly [number, number], o = 0): Vec3 => {
    const a = 0.16;
    return [
      c[0] + x * Math.cos(a) - y * Math.sin(a),
      c[1] + x * Math.sin(a) + y * Math.cos(a),
      z + o,
    ];
  };
  const round = (r: number, from: number, to: number, ink: Ink, q: number) =>
    tube(
      ink,
      Array.from({ length: 19 }, (_, i) => {
        const a = from + ((to - from) * i) / 18;
        return turn([r * Math.cos(a), r * Math.sin(a)]);
      }),
      q,
      8,
    );
  round(0.62, 1.95, 7.35, paint(s.out, [0.45, 0.85, 1.5], LIGHT), 0.075);
  round(0.62, 1.12, 1.9, paint(s.out, [0.08, 0.1, 0.13], LACQUER), 0.075);
  tube(
    paint(s.out, [0.95, 0.9, 0.75], LIGHT),
    [turn([-0.95, 0], 0.02), turn([0.95, 0], 0.02)],
    0.1,
    8,
  );
  for (const r of [0.5, 0.74]) {
    round(r, 0, 2 * Math.PI, g, 0.018);
  }
  rod(g, turn([-0.5, 0.45]), [-0.56, 5.6, z], 0.014, 5);
};

/** Glazed over the towers' feet: cream to a green band, arches, the way down to the trains shut by a lattice, a stopped clock. */
export const back = (s: Site) => {
  const z = -41;
  const at = (x: number, y: number, o: number): Vec3 => [x, y, z + o];
  const glaze = paint(
    s.out,
    p => {
      const k = 0.62 + 0.5 * mottle(p, 1.1, 31);
      const row = Math.abs(((p[1] + 0.01) % 0.3) - 0.15) < 0.01 ? 0.7 : 1;
      return [0.23 * k * row, 0.215 * k * row, 0.165 * k * row];
    },
    LACQUER,
  );
  const green = paint(s.out, worn([0.05, 0.16, 0.12], 33), LACQUER);
  const X = 17.5;
  const n = s.coarse ? 14 : 56;
  sheet(glaze, n, s.coarse ? 4 : 16, (i, j) => [
    X - (2 * X * i) / n,
    (4.9 * j) / (s.coarse ? 4 : 16),
    z + 0.05,
  ]);
  for (const [y0, y1, o] of [
    [0, 0.35, 0.14],
    [1.35, 1.5, 0.1],
    [3.9, 4.05, 0.1],
    [4.75, 4.98, 0.2],
  ]) {
    slab(green, at(-X, y0, 0), at(X, y1, o), 0.04);
  }
  const arch = (x: number, r: number, spring: number, fill: Ink) => {
    const m = s.coarse ? 8 : 18;
    const head = (q: number, o: number) =>
      Array.from({ length: m + 1 }, (_, i) =>
        at(x + q * Math.cos((Math.PI * i) / m), spring + q * Math.sin((Math.PI * i) / m), o),
      );
    facet(fill, [at(x - r, 0, 0.07), at(x + r, 0, 0.07), ...head(r, 0.07)], at(x, 2, -1));
    for (const [q, t] of [
      [r + 0.06, 0.1],
      [r + 0.26, 0.05],
    ]) {
      tube(green, [at(x - q, 0, 0.08), ...head(q, 0.08).reverse(), at(x + q, 0, 0.08)], t, 7);
    }
  };
  // The way down: steps into the dark, its lattice bent open at one corner.
  const r = 2;
  arch(0, r, 1.95, paint(s.out, [0.008, 0.009, 0.01]));
  for (let i = 0; i < 7; i++) {
    const l = 0.05 * (1 - i / 7) ** 1.5;
    const w = r - 0.1 - i * 0.1;
    slab(
      paint(s.out, [l, l * 0.95, l * 0.8]),
      at(-w, 0.02 + i * 0.1, 0.07),
      at(w, 0.07 + i * 0.1, 0.085 - i * 0.001),
    );
  }
  const brass = gold(s);
  for (let i = -9; i <= 9; i++) {
    const x = i * 0.21;
    const top = 1.95 + Math.sqrt(Math.max(0, r * r - x * x)) - 0.04;
    for (const e of [-1, 1]) {
      const far = Math.max(-r + 0.05, Math.min(r - 0.05, x + e * 0.9));
      const pull = Math.exp(-(((x - 1.2) / 0.4) ** 2)) * 0.25;
      tube(brass, [at(x, 0.02, 0.12 + pull), at(far, Math.min(top, 1.9), 0.12)], 0.014, 4);
    }
  }
  for (const x of [-12.2, 12.2]) {
    arch(x, 1.25, 1.9, paint(s.out, worn([0.03, 0.05, 0.05], 35), LACQUER));
  }
  // The clock, its glass starred, at the hour it stopped.
  const c = at(0, 4.62, 0.12);
  const disc = (q: number, o: number) =>
    Array.from({ length: 28 }, (_, i): Vec3 => [
      q * Math.cos((i * Math.PI) / 14),
      c[1] + q * Math.sin((i * Math.PI) / 14),
      c[2] + o,
    ]);
  facet(paint(s.out, [0.62, 0.56, 0.4], LIGHT), disc(0.62, 0.05), [0, c[1], z - 1]);
  tube(green, [...disc(0.68, 0.04), disc(0.68, 0.04)[0]], 0.09, 8);
  tube(brass, [...disc(0.6, 0.07), disc(0.6, 0.07)[0]], 0.02, 5);
  const ink = paint(s.out, [0.02, 0.02, 0.02]);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const p = (q: number): Vec3 => [q * Math.cos(a), c[1] + q * Math.sin(a), c[2] + 0.055];
    rod(ink, p(0.46), p(0.55), i % 3 ? 0.012 : 0.024, 4);
  }
  for (const [a, l, w] of [
    [2.2, 0.3, 0.026],
    [-0.5, 0.48, 0.016],
  ]) {
    rod(ink, [0, c[1], c[2] + 0.06], [l * Math.cos(a), c[1] + l * Math.sin(a), c[2] + 0.06], w, 5);
  }
  for (let i = 0; i < 9; i++) {
    const a = i * 0.72;
    rod(
      ink,
      [0.2, c[1] + 0.15, c[2] + 0.062],
      [
        0.2 + 0.3 * Math.cos(a) * (0.6 + (i % 3) * 0.2),
        c[1] + 0.15 + 0.3 * Math.sin(a) * (0.6 + (i % 2) * 0.4),
        c[2] + 0.062,
      ],
      0.004,
      3,
    );
  }
  const wall = frontOf({ box: [-X, X, 0, 5, z - 1, z + 0.06], face: [2, 1], bays: [] });
  hung(s, wall, -4.3, 4, 1.7, 2.9, [0.4, 0.03, 0.03], 'fist', 61);
  hung(s, wall, 4.4, 4, 1.7, 2.6, [0.03, 0.03, 0.034], 'eye', 62);
};
