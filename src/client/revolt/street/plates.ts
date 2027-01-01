// The skyscraper's floors and what holds them (site.ts): plates with round corners, bare rods, round columns.
import type { Box } from '../../../shared/revolt/data';
import { ARCH } from '../../highline/surface/ids';
import type { Vec3 } from '../../mesh';
import { lid, ring, roundBox, swept, tube } from '../../shape/rounded';
import { slab } from '../../yard/kit';
import { LACQUER, dice, paint } from '../kit';
import type { Rgb, Site } from '../kit';

export const PINE: Rgb = [0.34, 0.23, 0.12];
type Radii = readonly [number, number, number, number];

export const rust = (s: Site) => paint(s.out, [0.2, 0.085, 0.04]);

/** A concrete floor: its edge rolled, a pale rim a jump is judged on, ribs under it. */
export const plate = (s: Site, [x0, x1, y0, y1, z0, z1]: Box, r: number | Radii) => {
  const plan = roundBox(x0, x1, z0, z1, r, s.coarse ? 4 : 10);
  const side = s.of(ARCH.WALL, 'hall', 0.95);
  swept(side, plan, [
    [-0.05, y0],
    [0, y0 + 0.05],
    [0, y1 - 0.05],
    [-0.03, y1 + 0.002],
  ]);
  swept(s.of(ARCH.WALL, 'hall', 1.35), plan, [
    [0, y1 - 0.02],
    [-0.02, y1 + 0.005],
    [-0.34, y1 + 0.005],
  ]);
  lid(
    s.of(ARCH.WALL, 'hall', 0.85),
    plan.slice(0, -1).map(p => [p[0] - p[2] * 0.34, p[1] - p[3] * 0.34]),
    y1 + 0.003,
  );
  lid(
    side,
    plan.slice(0, -1).map(p => [p[0] - p[2] * 0.05, p[1] - p[3] * 0.05]),
    y0,
    false,
  );
  // Ribs under it both ways, clear of its round corners.
  const rib = s.of(ARCH.WALL, 'hall', 0.8);
  const [w, l] = [x1 - x0, z1 - z0];
  const n = Math.round(l / 1.9);
  for (let i = 1; i < n; i++) {
    const z = z0 + (l * i) / n;
    slab(rib, [x0 + 0.5, y0 - 0.24, z - 0.1], [x1 - 0.5, y0, z + 0.1], 0.03);
  }
  for (const t of [0.25, 0.5, 0.75]) {
    const x = x0 + w * t;
    slab(rib, [x - 0.16, y0 - 0.3, z0 + 0.5], [x + 0.16, y0, z1 - 0.5], 0.03);
  }
};

/** Rods left standing out of a column's head or a floor's edge. */
export const rods = (s: Site, x: number, z: number, y: number, h: number, seed: number) => {
  const d = dice(seed + 60);
  const k = rust(s);
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4;
    const [p, q] = [x + 0.2 * Math.cos(a), z + 0.2 * Math.sin(a)];
    const t = h * d(0.75, 1.1);
    tube(
      k,
      [
        [p, y - 0.1, q],
        [p, y + t * 0.6, q],
        [p + d(-0.07, 0.07), y + t, q + d(-0.07, 0.07)],
      ],
      0.012,
      s.coarse ? 3 : 5,
    );
  }
  for (const t of s.coarse ? [] : [0.12, 0.3]) {
    tube(
      k,
      Array.from({ length: 13 }, (_, i): Vec3 => [
        x + 0.21 * Math.cos((i * Math.PI) / 6),
        y + t,
        z + 0.21 * Math.sin((i * Math.PI) / 6),
      ]),
      0.008,
      4,
    );
  }
};

export const column = (s: Site, [x0, x1, y0, y1, z0, z1]: Box, held: boolean) => {
  const [x, z] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const plan = ring(x, z, 0.29, s.coarse ? 10 : 24);
  swept(s.of(ARCH.WALL, 'hall', 0.9), plan, [
    [0.05, y0],
    [0.05, y0 + 0.08],
    [0, y0 + 0.14],
    ...(held
      ? ([
          [0, y1 - 0.62],
          [0.05, y1 - 0.45],
          [0.2, y1 - 0.28],
          [0.24, y1],
        ] as const)
      : ([
          [0, y1],
          [-0.29, y1 + 0.005],
        ] as const)),
  ]);
  if (y0 < 4) {
    // Yellow and black round it, where a barrow knocks it.
    for (let i = 0; i < 5; i++) {
      swept(paint(s.out, i % 2 ? [0.05, 0.05, 0.05] : [0.6, 0.38, 0.03], LACQUER), plan, [
        [0.006, y0 + 0.9 + i * 0.1],
        [0.006, y0 + 1 + i * 0.1],
      ]);
    }
  }
};
