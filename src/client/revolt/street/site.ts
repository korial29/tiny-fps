// The skyscraper going up east of the square: its floors with round corners on round columns, its scaffolding of
// tubes and boards, the next storeys over them out of reach, their nets and their bare rods. Its boxes, which a
// body meets, are shared/revolt/data.ts's SLABS, SITE_POSTS, DECKS, RAILS, FLIGHTS, UPPER, RISERS.
import {
  DECKS,
  FLIGHTS,
  RAILS,
  RISERS,
  SITE,
  SITE_POSTS,
  SLAB,
  SLABS,
  UPPER,
} from '../../../shared/revolt/data';
import type { Box, Flight } from '../../../shared/revolt/data';
import { steps } from '../../../shared/revolt/layout';
import { ARCH } from '../../highline/surface/ids';
import type { Vec3 } from '../../mesh';
import { lid, ring, roundBox, swept, tube } from '../../shape/rounded';
import { laid, rod, slab } from '../../yard/kit';
import { CHROME, LACQUER, NOTHING, dice, paint, scale } from '../kit';
import type { Rgb, Site } from '../kit';
import { cable, drape, grain } from '../props';
import { worn } from '../shops/front';

const PINE: Rgb = [0.34, 0.23, 0.12];
const YELLOW: Rgb = [0.55, 0.34, 0.03];
type Radii = readonly [number, number, number, number];

const tubing = (s: Site) => paint(s.out, [0.27, 0.28, 0.29], CHROME);
const rust = (s: Site) => paint(s.out, [0.2, 0.085, 0.04]);

/** A concrete floor: its edge rolled, a pale rim a jump is judged on, ribs under it. */
const plate = (s: Site, [x0, x1, y0, y1, z0, z1]: Box, r: number | Radii) => {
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
const rods = (s: Site, x: number, z: number, y: number, h: number, seed: number) => {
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

const column = (s: Site, [x0, x1, y0, y1, z0, z1]: Box, held: boolean) => {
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

/** A scaffold's standard: a tube on its plate, couplers at each ledger. */
const standard = (s: Site, x: number, z: number, y0: number, y1: number) => {
  const k = tubing(s);
  rod(k, [x, y0, z], [x, y1, z], 0.05, s.coarse ? 5 : 9);
  if (s.coarse) {
    return;
  }
  slab(k, [x - 0.1, y0, z - 0.1], [x + 0.1, y0 + 0.02, z + 0.1], 0.006);
  rod(k, [x, y0 + 0.02, z], [x, y0 + 0.16, z], 0.066, 8);
  for (let y = y0 + 1.9; y < y1 - 0.1; y += 1.9) {
    rod(rust(s), [x, y - 0.05, z], [x, y + 0.05, z], 0.075, 7);
  }
};

/** Boards side by side on tubes, from end to end of a box the long way, their ends banded in yellow. */
const boards = (s: Site, [x0, x1, , y, z0, z1]: Box, along: 0 | 2, seed: number) => {
  const d = dice(seed + 90);
  const [a0, a1, b0, b1] = along ? [z0, z1, x0, x1] : [x0, x1, z0, z1];
  const n = Math.round((b1 - b0) / (s.coarse ? 0.5 : 0.25));
  const w = (b1 - b0) / n;
  const at = (a: number, h: number, b: number): Vec3 => (along ? [b, h, a] : [a, h, b]);
  const tip = paint(s.out, worn(YELLOW, 7), LACQUER);
  for (let i = 0; i < n; i++) {
    const [p, q] = [b0 + i * w + 0.006, b0 + (i + 1) * w - 0.006];
    const k = paint(s.out, grain(scale(PINE, d(0.72, 1.12)), seed + i));
    const e = d(-0.012, 0);
    slab(k, at(a0, y - 0.05, p), at(a1, y + e, q), 0.01);
    for (const [u, v] of [
      [a0 - 0.006, a0 + 0.13],
      [a1 - 0.13, a1 + 0.006],
    ]) {
      slab(tip, at(u, y - 0.054, p), at(v, y + e + 0.005, q), 0.006);
    }
  }
  const k = tubing(s);
  for (const b of [b0 + 0.08, b1 - 0.08]) {
    rod(k, at(a0 - 0.02, y - 0.17, b), at(a1 + 0.02, y - 0.17, b), 0.045, 7);
  }
  for (let a = a0 + 0.15; a < a1; a += 0.9) {
    rod(k, at(a, y - 0.09, b0 - 0.05), at(a, y - 0.09, b1 + 0.05), 0.04, 6);
  }
};

/** A board fence on the floor's edge, painted red and white along its top. */
const fence = (s: Site, [x0, x1, y0, y1, z0, z1]: Box, seed: number) => {
  const along = x1 - x0 > z1 - z0;
  const [a0, a1] = along ? [x0, x1] : [z0, z1];
  const [b0, b1] = along ? [z0, z1] : [x0, x1];
  const at = (a: number, h: number, b: number): Vec3 => (along ? [a, h, b] : [b, h, a]);
  const d = dice(seed + 120);
  const mid = (b0 + b1) / 2;
  for (let i = 0; i < 3; i++) {
    const h = y0 + 0.02 + i * 0.245;
    slab(
      paint(s.out, grain(scale(PINE, d(0.7, 1.05)), seed + i)),
      at(a0, h, mid - 0.03),
      at(a1, h + 0.235, mid + 0.03),
      0.012,
    );
  }
  const n = Math.round((a1 - a0) / 0.5);
  for (let i = 0; i < n; i++) {
    const p = a0 + ((a1 - a0) * i) / n;
    slab(
      paint(s.out, worn(i % 2 ? [0.5, 0.46, 0.4] : [0.5, 0.05, 0.03], seed), LACQUER),
      at(p, y1 - 0.24, mid - 0.04),
      at(p + (a1 - a0) / n, y1, mid + 0.04),
      0.01,
    );
  }
  const k = tubing(s);
  const m = Math.max(1, Math.round((a1 - a0) / 2));
  for (let i = 0; i <= m; i++) {
    const p = a0 + 0.06 + ((a1 - a0 - 0.12) * i) / m;
    rod(k, at(p, y0, b0 + 0.02), at(p, y1 - 0.02, b0 + 0.02), 0.035, 6);
  }
};

/** The builders' stairs: of boards on a frame, or cast, their shuttering still on their sides. */
const stairs = (s: Site, f: Flight, seed: number) => {
  const d = dice(seed + 150);
  const tip = paint(s.out, worn(YELLOW, 8), LACQUER);
  const cast = s.of(ARCH.WALL, 'hall', 1);
  const { x0, x1, z0, z1, from, to } = f;
  for (const [a0, a1, b0, b1, c0, c1] of steps(f)) {
    if (f.hung) {
      for (const i of [0, 1]) {
        const c = c0 + ((c1 - c0) * i) / 2;
        slab(
          paint(s.out, grain(scale(PINE, d(0.75, 1.15)), seed + i)),
          [a0, b1 - 0.05, c + 0.004],
          [a1, b1, c + (c1 - c0) / 2 - 0.004],
          0.01,
        );
      }
    } else {
      slab(cast, [a0 + 0.05, b0, c0 - 0.02], [a1 - 0.05, b1, c1], 0.02);
    }
    slab(tip, [a0 + 0.06, b1 - 0.052, c1 - 0.05], [a1 - 0.06, b1 + 0.004, c1 + 0.006], 0.01);
  }
  const k = tubing(s);
  for (const x of [x0 + 0.06, x1 - 0.06]) {
    if (f.hung) {
      for (const o of [0.12, 0.34]) {
        rod(k, [x, from - o + 0.1, z1], [x, to - o, z0], 0.045, 7);
      }
      for (let i = 1; i < 8; i++) {
        const t = i / 8;
        const y = from + (to - from) * t;
        rod(
          k,
          [x, y - 0.12, z1 + (z0 - z1) * t],
          [x, y - 0.34, z1 + (z0 - z1) * (t - 0.06)],
          0.02,
          4,
        );
      }
    } else {
      // The shuttering: planks along the slope.
      for (let i = 0; i < 2; i++) {
        const wood = paint(s.out, grain(scale(PINE, d(1, 1.3)), seed + 7 + i));
        const o = -0.02 - i * 0.26;
        const e = x < (x0 + x1) / 2 ? -1 : 1;
        for (const q of [x + e * 0.05, x - e * 0.01]) {
          drape(wood, 6, 1, (u, v) => [
            q,
            Math.max(0.01, from + 0.3 + (to - from - 0.3) * u + o - v * 0.24),
            z1 + (z0 - z1) * u,
          ]);
        }
      }
    }
  }
};

/** Nets and sheets hung from the floors over, torn by the night. */
const nets = (s: Site) => {
  const green = paint(s.out, worn([0.06, 0.15, 0.1], 3));
  const blue = paint(s.out, worn([0.06, 0.12, 0.25], 5), LACQUER);
  const hang = (
    a: readonly [number, number],
    b: readonly [number, number],
    top: number,
    h: number,
    seed: number,
    net: boolean,
  ) => {
    const d = dice(seed + 200);
    const [n, m] = s.coarse ? [8, 5] : [26, 14];
    const holes = Array.from({ length: n * m }, () => d());
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const [nx, nz] = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
    const f = d(0, 6);
    drape(
      (i, j) => {
        const foot = j / m > 0.72 + 0.25 * Math.sin(i * 0.9 + f);
        return foot || (net && holes[i * m + j] < 0.07) ? NOTHING : net ? green : blue;
      },
      n,
      m,
      (u, v) => {
        const o = 0.12 + (0.1 + 0.35 * v) * Math.sin(u * 8 + f + v * 2) * v;
        return [
          a[0] + (b[0] - a[0]) * u + nx * o,
          top - h * v - 0.12 * Math.sin(Math.PI * ((u * 4) % 1)),
          a[1] + (b[1] - a[1]) * u + nz * o,
        ];
      },
    );
  };
  hang([38.05, -4.5], [38.05, -13], 16.2, 3.6, 1, true);
  hang([32, -14.05], [37.4, -14.05], 16.2, 3.9, 2, true);
  hang([37.5, -5.02], [33.5, -5.02], 20.2, 3.4, 3, false);
  hang([30.55, -10], [30.55, -13.2], 20.2, 3.2, 4, true);
  hang([35, -3.56], [32.3, -3.56], 12.2, 2.3, 5, false);
};

/** Steel props and boards under a floor still green, out of the way over the heads. */
const upper = (s: Site) => {
  const d = dice(31);
  UPPER.forEach((b, i) => {
    const r = 3.4 - i * 0.3;
    plate(s, b, [r, r, 0.6, 0.6]);
    const [x0, x1, , y, z0, z1] = b;
    const over = UPPER[i + 1];
    // Rods along the rim, bent over the street.
    const k = rust(s);
    for (let x = x0 + r; x < x1 - r + 0.1; x += s.coarse ? 0.8 : 0.4) {
      const t = d(0.5, 0.9);
      tube(
        k,
        [
          [x, y - 0.12, z1 - 0.1],
          [x, y - 0.1, z1 + t * 0.6],
          [x + d(-0.1, 0.1), y + d(-0.1, 0.3), z1 + t],
        ],
        0.013,
        s.coarse ? 3 : 4,
      );
    }
    if (over) {
      const steel = paint(s.out, worn([0.42, 0.1, 0.04], 9), LACQUER);
      for (let x = Math.max(x0, over[0]) + 1.2; x < x1 - 0.8; x += 1.9) {
        for (let z = z0 + 1.1; z < over[5] - 0.8; z += 2.1) {
          const m = y + 2;
          rod(steel, [x, y, z], [x, m, z], 0.05, s.coarse ? 4 : 7);
          rod(tubing(s), [x, m, z], [x, over[2] - 0.06, z], 0.036, s.coarse ? 4 : 6);
          slab(steel, [x - 0.12, over[2] - 0.06, z - 0.12], [x + 0.12, over[2], z + 0.12]);
        }
      }
    } else {
      for (const [x, z] of [
        [31, -13.7],
        [37.7, -13.7],
        [34.4, -13.7],
        [34.4, -8.2],
      ]) {
        rods(s, x, z, y, 1.5, x);
      }
      // A pour half boxed in.
      slab(paint(s.out, grain(PINE, 14)), [33.9, y, -10.6], [34, y + 1.3, -8.9], 0.01);
      slab(paint(s.out, grain(scale(PINE, 0.8), 15)), [34, y, -10.6], [35.4, y + 1.3, -10.5], 0.01);
    }
  });
};

/** What lies on the floors without stopping a step: joints, a mat of rods, a hose, spilt cement. */
const litter = (s: Site) => {
  const y = SITE.first + 0.006;
  const joint = paint(s.out, [0.06, 0.06, 0.06]);
  for (const x of [28.6, 33.3]) {
    laid(
      joint,
      [
        [x, -13.6],
        [x + 0.02, -13.6],
        [x + 0.02, 7.6],
        [x, 7.6],
      ],
      y,
    );
  }
  for (const z of [-8.5, 2.5]) {
    laid(
      joint,
      [
        [24.4, z],
        [37.6, z],
        [37.6, z + 0.02],
        [24.4, z + 0.02],
      ],
      y,
    );
  }
  const pale = paint(s.out, [0.3, 0.3, 0.29]);
  for (const [x, z, r] of [
    [36.2, 1, 0.8],
    [27, -6, 0.6],
    [34, -11, 0.9],
  ]) {
    const d = dice(x);
    const [a, b] = [d(0, 6), d(0, 6)];
    lid(
      pale,
      Array.from({ length: 20 }, (_, i) => {
        const t = (i * Math.PI) / 10;
        const q = r * (1 + 0.2 * Math.sin(t * 3 + a) + 0.12 * Math.sin(t * 5 + b));
        return [x + q * Math.cos(t), z + q * Math.sin(t)];
      }),
      y + 0.001,
    );
  }
  if (s.coarse) {
    return;
  }
  const k = rust(s);
  for (let i = 0; i < 9; i++) {
    rod(k, [35.2 + i * 0.25, y + 0.005, -1.5], [35.2 + i * 0.25, y + 0.005, 0.5], 0.006, 4);
    rod(k, [35.1, y + 0.014, -1.5 + i * 0.25], [37.3, y + 0.014, -1.5 + i * 0.25], 0.006, 4);
  }
  cable(s, [27, SITE.first, 6.8], [33, SITE.first, 3.2], 71, true, 0.024);
};

export const site = (s: Site) => {
  plate(s, SLABS[0], [0.6, 0.05, 0.05, 1.1]);
  plate(s, SLABS[1], [0.5, 0.4, 0.05, 1.1]);
  boards(s, SLABS[2], 2, 1);
  boards(s, SLABS[3], 2, 2);
  boards(s, DECKS[0], 2, 3);
  boards(s, DECKS[1], 2, 4);
  boards(s, DECKS[2], 2, 5);
  RAILS.forEach((b, i) => fence(s, b, i));
  const first = SITE.first - SLAB;
  for (const b of SITE_POSTS) {
    const [x0, x1, y0, y1, z0, z1] = b;
    const held = Math.abs(y1 - first) < 0.01 || Math.abs(y1 - SITE.second + SLAB) < 0.01;
    if (x1 - x0 < 0.3) {
      standard(s, (x0 + x1) / 2, (z0 + z1) / 2, y0, y1);
    } else {
      column(s, b, held);
      if (!held && y0 < 4) {
        rods(s, (x0 + x1) / 2, (z0 + z1) / 2, y1, 0.9, x0);
      }
    }
  }
  RISERS.forEach(b => column(s, b, true));
  // Ledgers across the decks' standards, and their crosses under them.
  const k = tubing(s);
  for (const [z, top] of [
    [10.9, 4.1],
    [-16.9, 5.5],
  ]) {
    for (const y of [2.5, top - 0.2]) {
      rod(k, [23.9, y, z], [28.1, y, z], 0.042, 6);
    }
    rod(k, [24.1, 2.5, z - 0.06], [27.9, top - 0.2, z - 0.06], 0.035, 6);
    rod(k, [27.9, 2.5, z + 0.06], [24.1, top - 0.2, z + 0.06], 0.035, 6);
  }
  FLIGHTS.slice(1).forEach((f, i) => stairs(s, f, i + 1));
  upper(s);
  nets(s);
  litter(s);
};
