// The feet of the towers along the streets: their granite set out in bays between flat piers, and in each bay what
// the back of a great building has, an arch of dead glass behind bars, a service door under its hood, a louvre.
// Drawn on the faces of shared/revolt/data.ts's FAR, never more than a hand's depth out.
import { FAR } from '../../../shared/revolt/data';
import { ARCH } from '../../highline/surface/ids';
import type { Vec3 } from '../../mesh';
import { roundBox, swept, tube } from '../../shape/rounded';
import { facet, rod, slab } from '../../yard/kit';
import type { Ink } from '../../yard/kit';
import { CHROME, LACQUER, LIGHT, dice, paint } from '../kit';
import type { Rgb, Site } from '../kit';
import type { Front } from '../shops/data';
import { worn } from '../shops/front';
import { frontOf } from '../shops/frame';
import { graffiti, poster } from './marks';
import type { MARKS } from './marks';

const [NORTH, SOUTH, WEST, EAST] = [
  [2, -1],
  [2, 1],
  [0, -1],
  [0, 1],
] as const;
/** A tower's box (FAR), the face on the street, from where to where along it. */
const RUNS: readonly (readonly [number, Front['face'], number, number])[] = [
  [6, EAST, -4, 2.6],
  [5, EAST, 3.4, 7],
  [5, EAST, 20.4, 26.6],
  [1, NORTH, -43, -20.6],
  [2, NORTH, 20.6, 43.4],
  [3, NORTH, -19.4, -14.3],
  [4, NORTH, 14.3, 19.4],
  [1, EAST, 27.3, 29.9],
  [2, WEST, 27.3, 29.9],
  [9, SOUTH, -43.4, -32.5],
  [10, SOUTH, 32.5, 43.4],
  [7, WEST, -18.9, -9.3],
  [7, WEST, -0.7, 3.4],
  [8, WEST, 4.6, 13.7],
  [8, WEST, 20.8, 26.4],
];
const PITCH = 2.9;
/** How proud the podium stands of its box (towers/tower.ts). */
const SKIN = 0.025;
const SPRAYS: readonly Rgb[] = [
  [0.55, 0.05, 0.05],
  [0.44, 0.4, 0.32],
  [0.5, 0.2, 0.03],
];

export const feet = (near: (x: number, z: number) => Site, far: (x: number, z: number) => Site) => {
  RUNS.forEach(([n, face, a, b], r) => {
    const flat = frontOf({ box: FAR[n], face, bays: [] });
    const to = ([p, q, o]: Vec3) => flat([p, q, o + SKIN]);
    const count = Math.max(1, Math.round((b - a) / PITCH));
    const w = (b - a) / count;
    for (let i = 0; i < count; i++) {
      const mid = a + (i + 0.5) * w;
      const [x, , z] = to([mid, 0, 0.5]);
      for (const s of [near(x, z), far(x, z)]) {
        bay(s, to, mid, w, (i * 3 + r * 2) % 5, r * 20 + i);
      }
    }
  });
};

const bay = (s: Site, to: (p: Vec3) => Vec3, x: number, w: number, kind: number, seed: number) => {
  const d = dice(seed + 640);
  const f = (k: Ink): Ink => ({ ...k, to });
  const stone = f(s.of(ARCH.PODIUM, 'hall', 1.05));
  const dark = f(paint(s.out, [0.02, 0.024, 0.03], LACQUER));
  const iron = f(paint(s.out, [0.09, 0.09, 0.095], CHROME));
  // A flat pier on the bay's left, its foot and its head.
  swept(stone, roundBox(x - w / 2 - 0.2, x - w / 2 + 0.2, -0.1, 0.1, 0.05, 2), [
    [0.05, 0],
    [0.05, 0.4],
    [0, 0.48],
    [0, 3.5],
    [0.06, 3.62],
    [0.06, 3.86],
  ]);
  slab(stone, [x - w / 2, 0.86, -0.02], [x + w / 2, 0.98, 0.07], 0.03);
  if (kind === 0 || kind === 3) {
    const [r, foot, spring] = [0.78, 1.05, 2.5];
    const n = s.coarse ? 6 : 14;
    const head = (q: number, o: number) =>
      Array.from({ length: n + 1 }, (_, i): Vec3 => [
        x + q * Math.cos((Math.PI * i) / n),
        spring + q * Math.sin((Math.PI * i) / n),
        o,
      ]);
    const lit = d() > 0.72;
    facet(
      lit ? f(paint(s.out, [0.45, 0.27, 0.11], LIGHT)) : dark,
      [[x - r, foot, 0.01], [x + r, foot, 0.01], ...head(r, 0.01)],
      [x, 2, -1],
    );
    tube(
      stone,
      [[x - r - 0.05, foot, 0.03], ...head(r + 0.05, 0.03).reverse(), [x + r + 0.05, foot, 0.03]],
      0.08,
      s.coarse ? 4 : 7,
    );
    slab(stone, [x - r - 0.16, foot - 0.07, -0.02], [x + r + 0.16, foot + 0.03, 0.13], 0.03);
    for (let i = -3; i <= 3; i++) {
      const o = (i * r) / 3.6;
      rod(iron, [x + o, foot, 0.06], [x + o, spring + Math.sqrt(r * r - o * o), 0.06], 0.014, 5);
    }
    for (const y of [1.5, 2.4]) {
      rod(iron, [x - r, y, 0.055], [x + r, y, 0.055], 0.018, 5);
    }
  } else if (kind === 1) {
    // A service door, its hood, its bell.
    const steel = f(paint(s.out, worn([0.13, 0.17, 0.17], seed), LACQUER));
    slab(f(s.of(ARCH.PODIUM, 'far', 1.2)), [x - 0.68, 0, -0.02], [x + 0.68, 2.42, 0.06], 0.03);
    slab(steel, [x - 0.53, 0.02, 0], [x + 0.53, 2.28, 0.085], 0.02);
    for (const y of [0.5, 1.3]) {
      slab(
        f(paint(s.out, worn([0.16, 0.21, 0.21], seed + 1), LACQUER)),
        [x - 0.4, y, 0.07],
        [x + 0.4, y + 0.62, 0.1],
        0.02,
      );
    }
    rod(iron, [x + 0.42, 1.02, 0.12], [x + 0.42, 1.2, 0.12], 0.018, 6);
    const n = s.coarse ? 4 : 9;
    for (const o of [0, 0.03]) {
      for (let i = 0; i < n; i++) {
        const p = (j: number, e: number): Vec3 => {
          const t = (j / n) * (Math.PI / 2);
          return [x + e * 0.72, 2.56 + 0.28 * Math.cos(t) + o, 0.02 + 0.34 * Math.sin(t) + o * 0.5];
        };
        facet(
          steel,
          [p(i, -1), p(i, 1), p(i + 1, 1), p(i + 1, -1)],
          o ? [x, 2.4, -0.1] : [x, 4, 2],
        );
      }
    }
    graffiti(s, to, 'flame', x - 0.98, 1.9, 0.26, SPRAYS[seed % 3], seed, 0.012);
  } else if (kind === 2) {
    // A louvre over its grating, its breath's soot on the stone.
    slab(stone, [x - 0.92, 1.15, -0.02], [x + 0.92, 2.95, 0.07], 0.05);
    slab(dark, [x - 0.8, 1.27, 0], [x + 0.8, 2.83, 0.074], 0.01);
    for (let y = 1.34; y < 2.78; y += s.coarse ? 0.36 : 0.13) {
      facet(
        f(paint(s.out, worn([0.2, 0.21, 0.21], seed))),
        [
          [x - 0.78, y, 0.11],
          [x + 0.78, y, 0.11],
          [x + 0.78, y + 0.09, 0.076],
          [x - 0.78, y + 0.09, 0.076],
        ],
        [x, y - 1, -1],
      );
    }
  } else {
    // A wall for the revolt: a drawing among bills.
    const marks: readonly (keyof typeof MARKS)[] = ['fist', 'eye', 'crown', 'flame'];
    if (kind === 4) {
      graffiti(s, to, marks[seed % 4], x, 2.1, 0.8, SPRAYS[seed % 3], seed, 0.012);
    }
    for (let o = -0.9; o < 1; o += d(0.6, 0.75)) {
      if (!s.coarse) {
        poster(s, to, x + o, 1.48 + d(-0.08, 0.12), seed * 3 + Math.round(o * 10));
      }
    }
  }
  if (seed % 3 === 0) {
    const pipe = f(paint(s.out, [0.1, 0.085, 0.075]));
    const o = x + w / 2 - 0.42;
    tube(
      pipe,
      [
        [o, 3.9, 0.08],
        [o, 0.3, 0.08],
        [o, 0.1, 0.16],
      ],
      0.05,
      7,
    );
    for (const y of [1, 2.2, 3.4]) {
      rod(pipe, [o, y, 0.08], [o, y + 0.07, 0.08], 0.065, 7);
    }
  }
};
