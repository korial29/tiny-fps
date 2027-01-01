// The garrison's huts (camp.ts).
import type { Box } from '../../../shared/revolt/data';
import type { Vec3 } from '../../mesh';
import { block, ring, swept, tube } from '../../shape/rounded';
import { sheet } from '../../shape/sheet';
import { facet, rod, slab } from '../../yard/kit';
import { CHROME, LACQUER, LIGHT, paint } from '../kit';
import type { Rgb, Site } from '../kit';
import { worn } from '../shops/front';

export const OLIVE: Rgb = [0.1, 0.115, 0.055];
export const IRON: Rgb = [0.1, 0.1, 0.105];
/** A hut of corrugated iron bent over its frame, its windows lit, its door in the gable that looks north. */
export const hut = (s: Site, [x0, x1, , top, z0, z1]: Box, door: number, seed: number) => {
  const c = (x0 + x1) / 2;
  const w = (x1 - x0) / 2;
  const wall = 1.45;
  const rise = top - wall;
  /** Round the section, from one foot to the other. */
  const curve = (t: number): [number, number] => {
    if (t < 0.2) {
      return [-w, (wall * t) / 0.2];
    }
    if (t > 0.8) {
      return [w, (wall * (1 - t)) / 0.2];
    }
    const a = Math.PI * ((t - 0.2) / 0.6);
    return [
      -w * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.72,
      wall + rise * Math.sin(a) ** 0.85,
    ];
  };
  const shell = paint(s.out, worn([0.2, 0.225, 0.2], seed), LACQUER);
  const [n, m] = s.coarse ? [24, 12] : [Math.round((z1 - z0) / 0.045), 26];
  sheet(
    shell,
    n,
    m,
    (i, j) => {
      const [x, y] = curve(j / m);
      const q = s.coarse ? 0 : 0.016 * Math.cos(i * 1.571);
      const k = 1 - q / w;
      return [c + x * k, y * (y > wall ? 1 - q / top : 1), z0 + 0.05 + ((z1 - z0 - 0.1) * i) / n];
    },
    { flip: true },
  );
  // Its ends: boards under the curve, a rolled rim round them.
  const rim = paint(s.out, worn([0.13, 0.15, 0.13], seed + 2), LACQUER);
  const boards = paint(s.out, worn([0.17, 0.19, 0.16], seed + 3));
  const edge = Array.from({ length: 27 }, (_, j) => curve(j / 26));
  for (const [z, e] of [
    [z0, 1],
    [z1, -1],
  ]) {
    tube(
      rim,
      edge.map(([x, y]): Vec3 => [c + x * 0.99, y * 0.99, z + e * 0.05]),
      0.05,
      6,
    );
    const at = z + e * 0.1;
    for (let i = 0; i < 26; i++) {
      const [p, q] = [edge[i], edge[i + 1]];
      facet(
        boards,
        [
          [c + p[0], 0, at],
          [c + q[0], 0, at],
          [c + q[0], q[1], at],
          [c + p[0], p[1], at],
        ],
        [c, 1, at + e],
      );
    }
    for (let x = -w + 0.3; x < w && !s.coarse; x += 0.3) {
      slab(
        rim,
        [c + x - 0.008, 0, at - e * 0.01 - 0.006],
        [c + x + 0.008, wall + rise * 0.5, at - e * 0.01 + 0.006],
        0.004,
      );
    }
  }
  // The door, its frame, its step, a caged lamp over it.
  const frame = paint(s.out, worn([0.24, 0.24, 0.22], seed + 4));
  const leaf = paint(s.out, worn(OLIVE, seed + 5), LACQUER);
  block(leaf, [door - 0.42, 0.06, z0 + 0.03], [door + 0.42, 2, z0 + 0.12], 0.03);
  for (const e of [-1, 1]) {
    slab(frame, [door + e * 0.47 - 0.05, 0, z0], [door + e * 0.47 + 0.05, 2.1, z0 + 0.12], 0.02);
  }
  slab(frame, [door - 0.52, 2, z0], [door + 0.52, 2.1, z0 + 0.12], 0.02);
  rod(
    paint(s.out, [0.3, 0.3, 0.3], CHROME),
    [door + 0.32, 0.95, z0 - 0.03],
    [door + 0.32, 1.1, z0 - 0.03],
    0.016,
    6,
  );
  block(
    paint(s.out, [1.6, 1.1, 0.5], LIGHT),
    [door - 0.09, 2.2, z0 - 0.05],
    [door + 0.09, 2.34, z0 + 0.1],
    0.05,
  );
  // Its long sides: windows behind their bars, warm, a pipe and a cable to the other hut.
  for (const e of [-1, 1]) {
    const x = c + e * w;
    for (const z of [z0 + 1.5, z1 - 1.5]) {
      for (const g of [-1, 1]) {
        slab(
          frame,
          [x - 0.06, 0.78, z + g * 0.52 - 0.04],
          [x + 0.06, 1.42, z + g * 0.52 + 0.04],
          0.02,
        );
      }
      for (const y of [0.75, 1.42]) {
        slab(frame, [x - 0.07, y - 0.035, z - 0.57], [x + 0.07, y + 0.035, z + 0.57], 0.02);
      }
      facet(
        paint(s.out, ([, y]) => [0.5 + 0.5 * y, 0.3 + 0.32 * y, 0.1 + 0.14 * y], LIGHT),
        [
          [x + e * 0.022, 0.78, z - 0.48],
          [x + e * 0.022, 0.78, z + 0.48],
          [x + e * 0.022, 1.4, z + 0.48],
          [x + e * 0.022, 1.4, z - 0.48],
        ],
        [c, 1, z],
      );
      for (const g of [-0.24, 0, 0.24]) {
        rod(
          paint(s.out, IRON, CHROME),
          [x + e * 0.045, 0.78, z + g],
          [x + e * 0.045, 1.4, z + g],
          0.012,
          5,
        );
      }
    }
    for (const z of s.coarse ? [] : [z0 + 2.6, z1 - 2.6]) {
      tube(
        paint(s.out, IRON, LACQUER),
        [
          [x + e * 0.03, 0.02, z],
          [x + e * 0.05, 0.3, z],
          [x + e * 0.05, 1.3, z],
          [x - e * 0.02, 1.62, z],
        ],
        0.03,
        7,
      );
    }
  }
  // Its stove's chimney.
  const chimney = paint(s.out, [0.045, 0.045, 0.048], LACQUER);
  rod(chimney, [c, top - 0.1, z1 - 1.4], [c, top + 0.9, z1 - 1.4], 0.08, 10);
  swept(chimney, ring(c, z1 - 1.4, 0.08, 10), [
    [0.08, top + 0.96],
    [0.05, top + 1.02],
    [-0.07, top + 1.1],
  ]);
};
