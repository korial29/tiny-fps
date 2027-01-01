// What stands in the station hall: the stalls round its aisles, looted, each its goods and its cloth on hoops; its
// benches, its ticket machines, and the crates stacked up to its roof. Boxes: shared/revolt/data.ts.
import { CRATES, STALLS, STATION } from '../../../shared/revolt/data';
import type { Box } from '../../../shared/revolt/data';
import { HEAP, TROLLEYS } from '../../../shared/revolt/solids';
import type { Vec3 } from '../../mesh';
import { block, roundBox, swept, tube } from '../../shape/rounded';
import { facet, rod, slab } from '../../yard/kit';
import { CHROME, LACQUER, LIGHT, dice, paint, pose, scale } from '../kit';
import type { Rgb, Site, To } from '../kit';
import { crate, drape } from '../props';
import { worn } from '../shops/front';
import { carton, cloth, papers, sacks, trolley } from '../shops/stuff';
import { stones } from './riot';
import { FRUIT, WARES, ball, goods } from './wares';
import type { Kind } from './wares';

const stall = (s: Site, box: Box, kind: Kind, wood: Rgb, rgb: Rgb, seed: number) => {
  const [x0, x1, , h, z0, z1] = box;
  const d = dice(seed + 900);
  const plan = roundBox(x0, x1, z0, z1, 0.32, s.coarse ? 3 : 6);
  const k = paint(s.out, worn(wood, seed), LACQUER);
  swept(paint(s.out, worn(scale(wood, 0.4), seed + 2)), plan, [
    [-0.1, 0],
    [-0.1, 0.12],
  ]);
  swept(k, plan, [
    [-0.1, 0.1],
    [-0.03, 0.12],
    [-0.03, h - 0.14],
    [-0.01, h - 0.07],
  ]);
  swept(
    paint(s.out, worn(scale(wood, 1.7), seed + 4), LACQUER),
    plan,
    [
      [-0.02, h - 0.07],
      [0.02, h - 0.05],
      [0.02, h - 0.015],
      [-0.01, h],
    ],
    true,
  );
  // Its panels.
  if (!s.coarse) {
    const gilt = paint(s.out, scale(rgb[0] ? rgb : [0.4, 0.27, 0.08], 0.9), LACQUER);
    for (const [z, e] of [
      [z0 + 0.03, -1],
      [z1 - 0.03, 1],
    ]) {
      for (let x = x0 + 0.42; x < x1 - 0.7; x += 0.72) {
        slab(
          gilt,
          [x, 0.28, Math.min(z, z + e * 0.018)],
          [x + 0.6, h - 0.28, Math.max(z, z + e * 0.018)],
          0.008,
        );
      }
    }
  }
  goods(s, kind, box, d);
  if (kind === 'desk') {
    return;
  }
  // Poles off the counter, hoops, and a striped cloth over them; one end come down.
  const iron = paint(s.out, [0.16, 0.16, 0.16], CHROME);
  // Over the head of who stands on the counter.
  const [y, rise] = [3.16, 0.42];
  const drop = d() > 0.5 ? 0.24 : 0;
  const lean = (x: number) => -drop * Math.max(0, (x - x0) / (x1 - x0) - 0.45) ** 1.2;
  const at = (x: number, t: number): Vec3 => {
    const a = Math.PI * t;
    return [x, y + lean(x) + rise * Math.sin(a), (z0 + z1) / 2 - 0.72 * Math.cos(a)];
  };
  for (const x of [x0 + 0.1, x1 - 0.1]) {
    for (const z of [z0 + 0.12, z1 - 0.12]) {
      rod(iron, [x, h - 0.02, z], [x, y + lean(x) + 0.2, z], 0.022, 6);
    }
    tube(
      iron,
      Array.from({ length: 9 }, (_, i) => at(x, i / 8)),
      0.018,
      5,
    );
  }
  const inks = [
    paint(s.out, worn(rgb, seed + 6)),
    paint(s.out, worn([0.46, 0.42, 0.34], seed + 7)),
  ];
  const none = { ...inks[0], out: [] };
  const n = s.coarse ? 10 : 24;
  const rip = d(0.2, 0.8);
  drape(
    (i, j) => (Math.abs(i / n - rip) < 0.06 && j > 4 ? none : inks[Math.floor(i / 2) % 2]),
    n,
    10,
    (u, v) => {
      const x = x0 - 0.12 + (x1 - x0 + 0.24) * u;
      // The valance hangs straight past each eave.
      const t = (v - 0.1) / 0.8;
      const p = at(x, Math.max(0, Math.min(1, t)));
      const over = Math.max(0, -t, t - 1) * 8;
      const sag = 0.03 * Math.sin(u * 19) * Math.sin(Math.PI * Math.max(0, Math.min(1, t)));
      return [x, p[1] + 0.02 - sag - over * (0.14 + 0.03 * Math.abs(Math.sin(u * n * 1.57))), p[2]];
    },
  );
};

const bench = (s: Site, [x0, x1, , h, z0, z1]: Box, seed: number) => {
  const iron = paint(s.out, [0.05, 0.1, 0.09], LACQUER);
  const mid = (z0 + z1) / 2;
  const w = (z1 - z0) / 2;
  for (let i = 0; i < 5; i++) {
    const z = z0 + 0.06 + ((z1 - z0 - 0.12) * i) / 4;
    const dip = 0.025 * Math.cos(((i - 2) * Math.PI) / 4);
    slab(
      paint(s.out, worn(scale([0.28, 0.15, 0.06], 1 + 0.1 * (i % 2)), seed + i), LACQUER),
      [x0, h - 0.05 - dip, z - 0.05],
      [x1, h - dip, z + 0.05],
      0.015,
    );
  }
  for (const x of [x0 + 0.2, (x0 + x1) / 2, x1 - 0.2]) {
    tube(
      iron,
      [-1, -0.9, -0.55, 0, 0.55, 0.9, 1].map((t): Vec3 => [
        x,
        t === 0 ? 0.28 : Math.abs(t) > 0.95 ? 0.01 : Math.abs(t) > 0.8 ? 0.1 : 0.24,
        mid + t * w,
      ]),
      0.028,
      6,
    );
    for (const e of [-1, 1]) {
      rod(iron, [x, 0.26, mid + e * 0.12], [x, h - 0.07, mid + e * 0.2], 0.024, 6);
    }
  }
};

/** Ticket machines in a row: round shoulders, a dead glass, one still lit, its drawer out. */
const machines = (s: Site, [x0, x1, , h, z0, z1]: Box, seed: number) => {
  const n = Math.round((x1 - x0) / 0.93);
  const w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const [a, b] = [x0 + i * w + 0.02, x0 + (i + 1) * w - 0.02];
    const c = (a + b) / 2;
    const k = paint(s.out, worn(i % 2 ? [0.36, 0.31, 0.2] : [0.08, 0.2, 0.24], seed + i), LACQUER);
    block(k, [a, 0, z0], [b, h, z1], 0.14, 0.14, s.coarse ? 2 : 4);
    const on = (i + seed) % 3 === 1;
    block(
      paint(s.out, [0.03, 0.03, 0.032], LACQUER),
      [a + 0.1, 1.05, z1 - 0.05],
      [b - 0.1, 1.72, z1 + 0.02],
      0.05,
    );
    facet(
      on ? paint(s.out, [0.25, 0.55, 0.62], LIGHT) : paint(s.out, [0.03, 0.05, 0.06], LACQUER),
      [
        [a + 0.16, 1.14, z1 + 0.024],
        [b - 0.16, 1.14, z1 + 0.024],
        [b - 0.16, 1.64, z1 + 0.024],
        [a + 0.16, 1.64, z1 + 0.024],
      ],
      [c, 1.4, z0],
    );
    const steel = paint(s.out, [0.3, 0.3, 0.3], CHROME);
    for (let j = 0; j < 6; j++) {
      rod(steel, [a + 0.2 + j * 0.09, 0.95, z1], [a + 0.2 + j * 0.09, 0.95, z1 + 0.02], 0.024, 8);
    }
    block(steel, [c - 0.2, 0.42, z1 - 0.1], [c + 0.2, 0.62, z1 + (on ? 0.02 : 0.1)], 0.03);
    block(
      paint(s.out, [0.01, 0.01, 0.01]),
      [c - 0.16, 0.47, z1 - 0.02],
      [c + 0.16, 0.58, z1 + (on ? 0.024 : 0.103)],
      0.015,
    );
  }
};

/** A suitcase dropped in the rush. */
const suitcase = (s: Site, at: To, rgb: Rgb) => {
  block(paint(s.out, worn(rgb, 3), LACQUER, at), [-0.3, 0, -0.1], [0.3, 0.42, 0.1], 0.06, 0.05);
  const steel = paint(s.out, [0.4, 0.3, 0.14], CHROME, at);
  for (const x of [-0.18, 0.18]) {
    slab(
      paint(s.out, scale(rgb, 0.4), undefined, at),
      [x - 0.02, -0.002, -0.104],
      [x + 0.02, 0.424, 0.104],
      0.01,
    );
    block(steel, [x - 0.03, 0.3, 0.1], [x + 0.03, 0.35, 0.112], 0.01);
  }
  tube(
    paint(s.out, scale(rgb, 0.5), undefined, at),
    [
      [-0.1, 0.41, 0],
      [-0.08, 0.47, 0],
      [0.08, 0.47, 0],
      [0.1, 0.41, 0],
    ],
    0.014,
    6,
  );
};

/** The crates up to the east aisle's roof: whole ones, strapped, each step as high as its box. */
export const stack = (s: Site) => {
  CRATES.forEach(([x0, x1, , h, z0, z1], n) => {
    const levels = Math.round(h / 1.4);
    const [w, l] = [(x1 - x0) / 4, (z1 - z0) / 2];
    for (let y = 0; y < levels; y++) {
      for (const i of [0, 1]) {
        const at = pose([x0 + w * (1 + 2 * i), y * 1.4, z0 + l], 0);
        const seed = n * 7 + y * 3 + i;
        const rgb: Rgb = seed % 3 ? [0.3, 0.2, 0.1] : [0.13, 0.17, 0.12];
        crate(s, at, w - 0.012, 1.4, l - 0.012, seed, rgb);
      }
    }
  });
};

export const stalls = (s: Site) => {
  STALLS.forEach((b, i) => stall(s, b, ...WARES[i], i + 1));
  STATION.benches.forEach((b, i) => bench(s, b, i + 1));
  STATION.machines.forEach((b, i) => machines(s, b, i + 1));
  if (s.coarse) {
    return;
  }
  const d = dice(77);
  papers(s, [-13, -39.5], [13, -25.5], 70, 12, () => 0.006);
  stones(s, -13, 13, -39.5, -25.5, 50, 13, () => 0);
  for (const [x, z, yaw, lie, rgb] of [
    [-6.4, -28.6, 0.5, 0, [0.28, 0.13, 0.05]],
    [-5.9, -29.2, 2, 1, [0.06, 0.1, 0.16]],
    [6.6, -30.6, 1.2, 1, [0.2, 0.04, 0.04]],
    [12.6, -27.2, 0.2, 0, [0.14, 0.15, 0.08]],
  ] as [number, number, number, number, Rgb][]) {
    const at = pose([x, lie ? 0.1 : 0, z], yaw);
    suitcase(s, lie ? ([a, b, c]) => at([a, c, b]) : at, rgb);
  }
  for (let i = 0; i < 16; i++) {
    const [x, z] = [(d() > 0.5 ? 1 : -1) * d(5.6, 13), d(-39.5, -26)];
    cloth(s, [x, 0, z], [d(0.06, 0.4), d(0.05, 0.25), d(0.05, 0.3)], d);
  }
  // Fruit rolled from the first stall.
  for (let i = 0; i < 26; i++) {
    const r = d(0.045, 0.06);
    ball(s, [d(-12.6, -6), r, d(-37, -34.6)], r, FRUIT[i % 5]);
  }
  for (const [x, z] of [
    [-12.9, -32.2],
    [-12.4, -31.5],
    [12.9, -34.3],
    [12.4, -33.6],
    [12.8, -38.6],
  ]) {
    carton(s, pose([x, 0, z], d(0, 6)), d(0.2, 0.3), d(0.24, 0.4), d(0.18, 0.28), d);
  }
  const [tx, ty, tz, yaw] = TROLLEYS[0];
  trolley(s, pose([tx, ty, tz], yaw));
  sacks(s, HEAP, 9);
};
