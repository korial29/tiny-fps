// The garrison's yard: its two corrugated huts, and what is stacked along its walls (shared/revolt/data.ts CAMP),
// the first thing a player sees.
import { CAMP, GARRISON, GATE } from '../../../shared/revolt/data';
import type { Box } from '../../../shared/revolt/data';
import { ARCH } from '../../highline/surface/ids';
import type { Vec3 } from '../../mesh';
import { block, lid, ring, swept, tube } from '../../shape/rounded';
import { sheet } from '../../shape/sheet';
import { facet, rod, slab } from '../../yard/kit';
import type { Ink } from '../../yard/kit';
import { CHROME, LACQUER, LIGHT, dice, paint, pose } from '../kit';
import type { Rgb, Site, To } from '../kit';
import { cable, crate, drape, drum, flood, generator, table } from '../props';
import { worn } from '../shops/front';
import { graffiti } from './marks';
import { bags } from './riot';

const OLIVE: Rgb = [0.1, 0.115, 0.055];
const IRON: Rgb = [0.1, 0.1, 0.105];
const middle = ([x0, x1, y0, , z0, z1]: Box): Vec3 => [(x0 + x1) / 2, y0, (z0 + z1) / 2];
const half = ([x0, x1, y0, y1, z0, z1]: Box): Vec3 => [(x1 - x0) / 2, y1 - y0, (z1 - z0) / 2];

/** A hut of corrugated iron bent over its frame, its windows lit, its door in the gable that looks north. */
const hut = (s: Site, [x0, x1, , top, z0, z1]: Box, door: number, seed: number) => {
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

/** A sheet of mesh in its tube frame: the gate's leaf, run back along the wall. */
const leaf = (s: Site, x0: number, x1: number, y1: number, z: number) => {
  const k = paint(s.out, worn([0.16, 0.18, 0.15], 31), LACQUER);
  const wire = paint(s.out, [0.17, 0.175, 0.17], CHROME);
  tube(
    k,
    [
      [x0, 0.16, z],
      [x1, 0.16, z],
      [x1, y1, z],
      [x0, y1, z],
      [x0, 0.16, z],
    ],
    0.04,
    8,
  );
  for (const t of [1 / 3, 2 / 3]) {
    rod(k, [x0 + (x1 - x0) * t, 0.16, z], [x0 + (x1 - x0) * t, y1, z], 0.028, 7);
  }
  rod(k, [x0, 0.2, z], [x1, y1, z], 0.022, 6);
  const pitch = s.coarse ? 0.5 : 0.17;
  const h = y1 - 0.16;
  for (let u = -h; u < x1 - x0; u += pitch) {
    for (const e of [0, 1]) {
      const a = Math.max(0, u);
      const b = Math.min(x1 - x0, u + h);
      const X = (v: number) => (e ? x1 - v : x0 + v);
      rod(wire, [X(a), 0.16 + a - u, z + 0.012], [X(b), 0.16 + b - u, z + 0.012], 0.005, 3);
    }
  }
  for (const x of [x0 + 0.5, x1 - 0.5]) {
    rod(k, [x, 0.08, z - 0.03], [x, 0.08, z + 0.03], 0.08, 10);
  }
};

/** A board of notices, curling. */
const board = (s: Site, x: number, y: number, z: number) => {
  const to: To = ([a, b, o]) => [x + a, y + b, z + o];
  const d = dice(613);
  block(
    paint(s.out, worn([0.2, 0.13, 0.07], 5), undefined, to),
    [-0.85, -0.55, -0.02],
    [0.85, 0.55, 0.05],
    0.04,
  );
  for (let i = 0; i < 9; i++) {
    const [a, b] = [-0.65 + (i % 5) * 0.32, i < 5 ? 0.26 : -0.24];
    const [w, h, t] = [d(0.1, 0.14), d(0.13, 0.2), d(-0.08, 0.08)];
    const c = d(0.3, 0.44);
    const e = d(0.01, 0.06);
    sheet(
      paint(s.out, i === 2 ? [0.4, 0.05, 0.04] : [c, c * 0.94, c * 0.8], undefined, to),
      2,
      3,
      (p, q) => [
        a + (p - 1) * w + t * q * 0.04,
        b + h * (1 - (2 * q) / 3),
        0.056 + (q === 3 ? e : 0),
      ],
      { flip: true },
    );
  }
};

/** A camouflage net slung over the map table, from the wall to two poles: holes and rags. */
const net = (s: Site) => {
  const [x0, x1, , , z0] = CAMP.table;
  const d = dice(87);
  const [a, b] = [x0 - 1.1, x1 + 0.9];
  const deep = 2.9;
  const at = (u: number, v: number): Vec3 => [
    a + (b - a) * u,
    3.5 -
      0.55 * v -
      0.42 * Math.sin(Math.PI * v) * (0.6 + 0.4 * Math.sin(u * 9)) -
      0.12 * Math.sin(Math.PI * u),
    z0 + deep * v,
  ];
  const hues: readonly Rgb[] = [
    [0.085, 0.1, 0.045],
    [0.13, 0.115, 0.06],
    [0.05, 0.062, 0.034],
  ];
  const [n, m] = s.coarse ? [18, 9] : [44, 22];
  const inks = hues.map(c => paint(s.out, c));
  const none: Ink = { ...inks[0], out: [] };
  const pick = Array.from({ length: n * m }, () => d());
  for (const flip of [true, false]) {
    sheet(
      (i, j) => {
        const q = pick[i * m + j];
        return q < 0.24 ? none : inks[Math.floor(q * 2.99)];
      },
      n,
      m,
      (i, j) => {
        const p = at(i / n, j / m);
        const r = 0.05 * Math.sin(i * 2.1 + j * 3.3);
        return [p[0], p[1] + r, p[2]];
      },
      { flip },
    );
  }
  const pole = paint(s.out, worn([0.16, 0.12, 0.07], 9));
  for (const u of [0.02, 0.98]) {
    const p = at(u, 1);
    rod(pole, [p[0], 0, p[2]], [p[0], p[1] + 0.12, p[2]], 0.03, 8);
    rod(
      paint(s.out, [0.2, 0.17, 0.11]),
      [p[0], p[1], p[2]],
      [p[0] + (u > 0.5 ? 0.5 : -0.5), 0.02, p[2] + 0.5],
      0.008,
      4,
    );
  }
};

export const camp = (s: Site) => {
  hut(s, GARRISON[4], -10.4, 41);
  hut(s, GARRISON[5], 10.3, 57);
  // The gate's leaves, run back on their rail along the wall's inside.
  leaf(s, GATE.half + 0.2, 8, 3.2, 31.08);
  leaf(s, -6.9, -GATE.half - 0.2, 3.2, 31.08);
  const rail = paint(s.out, IRON, CHROME);
  for (const e of [-1, 1]) {
    rod(rail, [e * (GATE.half + 0.1), 3.3, 30.98], [e * 8.2, 3.3, 30.98], 0.04, 7);
  }
  // Under its net, the map on its table, a lamp, a radio, mugs.
  const t = CAMP.table;
  const [tx, , tz] = middle(t);
  const [tw, th, tl] = half(t);
  table(s, pose([tx, 0, tz]), tw - 0.02, th, tl - 0.03, [0.2, 0.14, 0.08]);
  net(s);
  sheet(
    paint(s.out, ([x, , z]) => {
      const road = Math.abs(Math.sin(x * 7 + z * 2)) < 0.12 || Math.abs(Math.sin(z * 9 - x)) < 0.14;
      return road ? [0.12, 0.13, 0.12] : [0.36, 0.34, 0.25];
    }),
    16,
    8,
    (i, j) => [
      tx - 0.95 + (1.5 * i) / 16,
      th + 0.006 + (i === 16 ? 0.05 : 0) + (i === 0 ? 0.03 : 0),
      tz - 0.33 + (0.72 * j) / 8,
    ],
    { flip: true },
  );
  const set = pose([tx + 0.95, th, tz - 0.12], -0.25);
  block(paint(s.out, worn(OLIVE, 3), LACQUER, set), [-0.28, 0, -0.16], [0.28, 0.34, 0.16], 0.035);
  for (const [x, y, r] of [
    [-0.17, 0.23, 0.045],
    [-0.02, 0.23, 0.045],
    [0.15, 0.2, 0.075],
  ]) {
    rod(paint(s.out, IRON, CHROME, set), [x, y, 0.16], [x, y, 0.19], r, 12);
  }
  block(paint(s.out, [0.25, 1.5, 0.4], LIGHT, set), [-0.2, 0.08, 0.15], [-0.05, 0.12, 0.17], 0.01);
  rod(paint(s.out, IRON, CHROME, set), [0.24, 0.3, 0], [0.3, 1.5, -0.05], 0.006, 4);
  for (const x of [-0.5, 0.4]) {
    swept(paint(s.out, [0.3, 0.32, 0.33], LACQUER), ring(tx + x, tz + 0.3, 0.04, 9), [
      [0, th],
      [0, th + 0.09],
      [-0.008, th + 0.09],
      [-0.01, th + 0.02],
    ]);
  }
  bags(s, CAMP.bags, dice(61));
  // Crates, one on the other, drums, the generator and its cables to the floodlights.
  for (const [b, seed] of [
    [CAMP.crates, 3],
    [CAMP.high, 4],
  ] as const) {
    const [w, h, l] = half(b);
    crate(s, pose(middle(b)), w, h, l, seed, [0.17, 0.18, 0.09]);
  }
  const [dx, , dz] = middle(CAMP.drums);
  [
    [-0.58, -0.28],
    [0.05, -0.27],
    [0.6, -0.22],
    [-0.3, 0.29],
    [0.33, 0.3],
  ].forEach(([x, z], i) =>
    drum(s, pose([dx + x, 0, dz + z], i), i === 2 ? [0.3, 0.05, 0.03] : OLIVE, i),
  );
  const g = CAMP.generator;
  const [gw, gh, gl] = half(g);
  generator(s, pose(middle(g)), gw, gh, gl, [0.3, 0.2, 0.03]);
  const beds = CAMP.beds;
  const [bx, , bz] = middle(beds);
  // Two stretchers on their trestles, one still made.
  for (const e of [-1, 1]) {
    const x = bx + e * 0.53;
    for (const o of [-0.3, 0.3]) {
      rod(
        paint(s.out, [0.2, 0.14, 0.08]),
        [x + o, 0.62, beds[4] + 0.02],
        [x + o, 0.62, beds[5] - 0.02],
        0.022,
        7,
      );
    }
    for (const z of [bz - 0.6, bz + 0.6]) {
      tube(
        rail,
        [
          [x - 0.36, 0.01, z],
          [x - 0.3, 0.6, z],
          [x + 0.3, 0.6, z],
          [x + 0.36, 0.01, z],
        ],
        0.016,
        6,
      );
    }
    drape(paint(s.out, worn(OLIVE, 8)), 6, 12, (u, v) => [
      x - 0.3 + 0.6 * u,
      0.62 - 0.07 * Math.sin(Math.PI * u),
      beds[4] + 0.12 + 1.86 * v,
    ]);
    if (e < 0) {
      drape(paint(s.out, [0.26, 0.25, 0.22]), 8, 10, (u, v) => [
        x - 0.34 + 0.68 * u,
        0.67 - 0.05 * Math.abs(u - 0.5) + 0.03 * Math.sin(u * 9 + v * 7),
        beds[4] + 0.55 + 1.4 * v,
      ]);
      block(
        paint(s.out, [0.42, 0.41, 0.38]),
        [x - 0.22, 0.6, beds[4] + 0.16],
        [x + 0.22, 0.74, beds[4] + 0.48],
        0.07,
      );
    }
  }
  board(s, -11.9, 1.75, 30.84);
  // What the wall says, and the lamps that light it.
  graffiti(
    s,
    ([x, y, o]) => [x, y, 30.8 + o],
    'fist',
    -12.9,
    2.75,
    0.62,
    [0.4, 0.05, 0.04],
    88,
    0.16,
  );
  flood(s, pose([8.3, 0, 41.4], 0.9), 2, true);
  flood(s, pose([-8.3, 0, 40.9], -0.8), 2, false);
  cable(s, [7.2, 0, 42.7], [8.3, 0, 41.6], 4, false);
  cable(s, [5.7, 0, 43], [-5.6, 0, 42.2], 9);
  cable(s, [6, 0, 42.6], [8.6, 0, 32.1], 12);
  // A worn flag on its mast, over the yard.
  const mast = paint(s.out, [0.3, 0.31, 0.32], CHROME);
  rod(mast, [-5.4, 0, 31.3], [-5.4, 7.6, 31.3], 0.045, 9, 0.03);
  lid(
    paint(s.out, [0.2, 0.2, 0.19]),
    ring(-5.4, 31.3, 0.2, 12)
      .slice(0, -1)
      .map(p => [p[0], p[1]]),
    0.05,
  );
  swept(paint(s.out, [0.2, 0.2, 0.19]), ring(-5.4, 31.3, 0.2, 12), [
    [0.05, 0],
    [0, 0.05],
  ]);
  drape(paint(s.out, worn([0.12, 0.17, 0.26], 6)), s.coarse ? 8 : 20, 8, (u, v) => [
    -5.35 + 1.7 * u,
    7.4 - 1.05 * v - 0.25 * u * u - (u > 0.97 ? 0.1 * Math.sin(v * 17) : 0),
    31.3 + 0.14 * Math.sin(u * 8 + v * 1.2) * u,
  ]);
  // The tower's foot behind the yard: round ribs, a band, and a goods door rolled down between two of them.
  const stone = s.of(ARCH.PODIUM, 'hall', 0.9);
  for (let x = -12; x <= 12; x += 3) {
    swept(
      stone,
      ring(x, 44.02, 0.2, 14),
      [
        [0.07, 0],
        [0.07, 0.4],
        [0, 0.52],
        [0, 4.3],
        [0.08, 4.5],
      ],
      true,
    );
  }
  slab(stone, [-14, 4.5, 43.8], [14, 4.85, 44], 0.07);
  const slats = paint(s.out, worn([0.16, 0.17, 0.18], 14));
  const rows = s.coarse ? 6 : 44;
  sheet(slats, 1, rows, (i, j) => [
    i ? -2.75 : -0.25,
    (3 * j) / rows,
    43.93 - (j % 2 && !s.coarse ? 0.03 : 0),
  ]);
  for (const x of [-2.8, -0.2]) {
    slab(paint(s.out, IRON, CHROME), [x - 0.06, 0, 43.86], [x + 0.06, 3.1, 44], 0.02);
  }
  block(slats, [-2.95, 3, 43.72], [-0.05, 3.34, 44], 0.1);
  // The posts' foot: plates and bolts of the gate's stop.
  const steel = s.of(ARCH.STEEL, 'base', 1);
  for (const e of [-1, 1]) {
    slab(
      steel,
      [Math.min(e * GATE.half, e * (GATE.half + 0.6)), 0, 30.02],
      [Math.max(e * GATE.half, e * (GATE.half + 0.6)), 0.03, 30.7],
      0.01,
    );
  }
};
