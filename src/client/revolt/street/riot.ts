// What the revolt built and left: barricades in the boxes that stop a body (shared/revolt/data.ts BARRICADES), of
// concrete barriers, sandbags, tyres and furniture; stones, drawings on the walls, cloths hung from the fronts.
import { BARRICADES } from '../../../shared/revolt/data';
import type { Box } from '../../../shared/revolt/data';
import { ARCH } from '../../highline/surface/ids';
import { TEX } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import { block, tube } from '../../shape/rounded';
import { sheet } from '../../shape/sheet';
import { facet, rod, run, slab } from '../../yard/kit';
import type { Ink } from '../../yard/kit';
import { CHROME, LACQUER, dice, mottle, paint, pose, within } from '../kit';
import type { Dice, Rgb, Site, To } from '../kit';
import { turned } from '../cars/parts';
import { worn } from '../shops/front';

/** A concrete barrier along x, its foot splayed, a stripe of paint worn on its face. */
const barrier = (s: Site, at: To, x0: number, x1: number, h: number, half: number) => {
  const k = s.of(ARCH.WALL, 'hall', 0.9, at);
  const p = [
    [-half, 0],
    [half, 0],
    [half, 0.09 * h],
    [half * 0.55, 0.36 * h],
    [half * 0.32, h - 0.04],
    [half * 0.24, h],
    [-half * 0.24, h],
    [-half * 0.32, h - 0.04],
    [-half * 0.55, 0.36 * h],
    [-half, 0.09 * h],
  ] as const;
  // Two convex halves: the foot and the wall.
  run(k, [p[0], p[1], p[2], p[3], p[8], p[9]], 0, x0, x1, 0.03);
  run(k, [p[8], p[3], p[4], p[5], p[6], p[7]], 0, x0, x1, 0.03);
  const red = paint(s.out, worn([0.42, 0.05, 0.04], 5), undefined, at);
  for (const e of [-1, 1]) {
    const y0 = 0.5 * h;
    const y1 = 0.78 * h;
    const z = (y: number) => e * (half * (0.55 - (0.23 * (y - 0.36 * h)) / (0.6 * h)) + 0.006);
    for (let x = x0 + 0.06; x + 0.5 < x1; x += 0.66) {
      facet(
        red,
        [
          [x, y0, z(y0)],
          [x + 0.3, y0, z(y0)],
          [x + 0.48, y1, z(y1)],
          [x + 0.18, y1, z(y1)],
        ],
        [x, y0, 0],
      );
    }
  }
};

/** A sandbag: a pillow, its ends pinched. */
const bag = (s: Site, at: To, d: Dice) => {
  const c = d(0.75, 1.1);
  const k = paint(
    s.out,
    p => {
      const m = (0.75 + 0.5 * mottle(p, 0.12, 4)) * c;
      return [0.24 * m, 0.19 * m, 0.12 * m];
    },
    undefined,
    at,
  );
  sheet(
    k,
    10,
    8,
    (i, j) => {
      const a = (2 * Math.PI * i) / 10;
      const t = j / 4 - 1;
      const e = Math.sqrt(Math.max(0, 1 - Math.abs(t) ** 3.2));
      return [0.3 * t, 0.085 + 0.085 * e * Math.sin(a), 0.155 * (0.25 + 0.75 * e) * Math.cos(a)];
    },
    { flip: true },
  );
};

/** A tyre lying flat at `at`. */
const tyre = (s: Site, at: To, r = 0.33) => {
  const k = paint(
    s.out,
    [0.024, 0.024, 0.026],
    undefined,
    within(at, ([x, y, z]) => [y, x, z]),
  );
  turned(
    k,
    [0.11, 0, 0],
    1,
    [
      [r * 0.58, -0.09],
      [r * 0.7, -0.11],
      [r - 0.03, -0.1],
      [r, -0.05],
      [r, 0.05],
      [r - 0.03, 0.1],
      [r * 0.7, 0.11],
      [r * 0.58, 0.09],
    ],
    18,
  );
  turned(
    k,
    [0.11, 0, 0],
    -1,
    [
      [r * 0.58, -0.09],
      [r * 0.56, 0],
      [r * 0.58, 0.09],
    ],
    18,
  );
};

/** A wall of bags in courses filling a box along its long side. */
const bags = (s: Site, [x0, x1, , h, z0, z1]: Box, d: Dice) => {
  const long = x1 - x0 > z1 - z0;
  const [l, w] = long ? [x1 - x0, z1 - z0] : [z1 - z0, x1 - x0];
  const base = pose([(x0 + x1) / 2, 0, (z0 + z1) / 2], long ? 0 : Math.PI / 2);
  const rows = Math.round(h / 0.155);
  const deep = Math.max(1, Math.round(w / 0.33));
  for (let i = 0; i < rows; i++) {
    const inset = (i / rows) * 0.1;
    for (let j = 0; j < deep; j++) {
      const z =
        (j - (deep - 1) / 2) *
        ((w - 0.3 - inset) / Math.max(1, deep - 1 || 1)) *
        (deep > 1 ? 1 : 0);
      if (j > 0 && j < deep - 1 && i < rows - 1) {
        continue;
      }
      const n = Math.round(l / 0.56);
      for (let k = 0; k < n; k++) {
        const x = -l / 2 + ((k + 0.5 + (i % 2 ? 0.25 : -0.05)) * l) / (n + 0.25);
        bag(s, within(base, pose([x, i * 0.153, z], d(-0.1, 0.1), 0, 0)), d);
      }
    }
  }
};

/** Furniture and crates jammed together up to a height, in a box: cupboards, tables on end, pallets, tyres, sheets of iron. */
const heap = (s: Site, [x0, x1, , h, z0, z1]: Box, d: Dice) => {
  const long = x1 - x0 >= z1 - z0;
  const [l, w] = long ? [x1 - x0, z1 - z0] : [z1 - z0, x1 - x0];
  const base = pose([(x0 + x1) / 2, 0, (z0 + z1) / 2], long ? 0 : Math.PI / 2);
  const woods: readonly Rgb[] = [
    [0.2, 0.11, 0.05],
    [0.13, 0.07, 0.04],
    [0.28, 0.2, 0.11],
    [0.08, 0.13, 0.16],
    [0.26, 0.24, 0.2],
  ];
  const put = (rgb: Rgb, at: To, layer?: number): Ink => paint(s.out, worn(rgb, 11), layer, at);
  for (let y = 0; y < h - 0.3;) {
    const tall = Math.min(h - y, d(0.62, 0.95));
    for (let x = -l / 2; x < l / 2 - 0.2;) {
      const wide = Math.min(l / 2 - x, d(0.7, 1.15));
      const c = x + wide / 2;
      const at = within(base, pose([c, y, 0], d(-0.05, 0.05), d(-0.05, 0.05)));
      const [a, b] = [wide / 2 - 0.02, w / 2 - 0.02];
      const rgb = woods[Math.floor(d(0, woods.length))];
      const kind = d();
      const k = put(rgb, at);
      if (kind < 0.45) {
        // A cupboard: its carcass, its doors in panels, its knobs.
        block(put(rgb, at, LACQUER), [-a, 0, -b], [a, tall, b], 0.05, 0.03);
        for (const e of [-1, 1]) {
          for (const g of [-1, 1]) {
            slab(
              k,
              [Math.min(g * 0.04, g * (a - 0.06)), 0.1, Math.min(e * b, e * (b + 0.018))],
              [Math.max(g * 0.04, g * (a - 0.06)), tall - 0.1, Math.max(e * b, e * (b + 0.018))],
              0.012,
            );
            rod(
              put([0.3, 0.22, 0.08], at, CHROME),
              [g * 0.1, tall * 0.55, e * b],
              [g * 0.1, tall * 0.55, e * (b + 0.05)],
              0.02,
              6,
            );
          }
        }
      } else if (kind < 0.72) {
        // A pallet on end, slats over blocks.
        for (let q = 0; q < 6; q++) {
          const u = -a + ((2 * a - 0.1) * q) / 5;
          for (const e of [-1, 1]) {
            slab(k, [u, 0, e * (b - 0.06) - 0.012], [u + 0.1, tall, e * (b - 0.06) + 0.012], 0.006);
          }
        }
        for (const q of [0.06, tall / 2, tall - 0.06]) {
          slab(k, [-a, q - 0.05, -b + 0.08], [a, q + 0.05, b - 0.08], 0.01);
        }
      } else if (kind < 0.88) {
        for (let q = 0; q * 0.22 < tall - 0.1; q++) {
          tyre(
            s,
            within(at, pose([d(-0.04, 0.04), q * 0.22, d(-0.04, 0.04)])),
            Math.min(a, b, 0.36),
          );
        }
      } else {
        // An old drum and a sheet of iron leant on it.
        const r = Math.min(a, b, 0.3);
        sheet(
          put([0.22, 0.08, 0.04], at),
          14,
          12,
          (i, j) => {
            const t = (2 * Math.PI * i) / 14;
            const o = r + (j % 4 === 2 ? 0.018 : 0) - (j === 12 ? 0.05 : 0);
            return [o * Math.cos(t), (tall * j) / 12, o * Math.sin(t)];
          },
          { flip: true },
        );
        for (const e of [-1, 1]) {
          sheet(
            put([0.26, 0.26, 0.26], at),
            20,
            1,
            (i, j) => [-a + (2 * a * i) / 20, j * tall, b - 0.03 + 0.016 * Math.cos(i * 1.57)],
            { flip: e > 0 },
          );
        }
      }
      x += wide;
    }
    y += tall;
  }
  // Legs of chairs and planks sticking out of it.
  for (let i = 0; i < 5; i++) {
    const at = within(
      base,
      pose([d(-l / 2 + 0.3, l / 2 - 0.3), d(0.3, h - 0.3), 0], d(-0.6, 0.6), d(-0.5, 0.5)),
    );
    slab(put(woods[i], at), [-0.05, -0.02, -w / 2 - 0.16], [0.05, 0.02, w / 2 + 0.16], 0.01);
  }
};

/** How each barricade is built, in the order of BARRICADES. */
const KINDS =
  'heap heap heap bags barrier bags heap bags heap heap bags barrier barrier crate heap'.split(' ');

export const barricades = (s: Site) => {
  BARRICADES.forEach((b, i) => {
    const d = dice(i + 200);
    const [x0, x1, , h, z0, z1] = b;
    const kind = KINDS[i];
    if (kind === 'bags') {
      bags(s, b, d);
    } else if (kind === 'barrier') {
      const long = x1 - x0 > z1 - z0;
      const at = pose([(x0 + x1) / 2, 0, (z0 + z1) / 2], long ? 0 : Math.PI / 2);
      const [l, w] = long ? [x1 - x0, z1 - z0] : [z1 - z0, x1 - x0];
      // Two rows side by side, as deep as the box: two lengths each.
      for (const e of [-1, 1]) {
        for (const g of [-1, 1]) {
          barrier(
            s,
            within(at, pose([(g * l) / 4, 0, (e * w) / 4])),
            -l / 4 + 0.02,
            l / 4 - 0.02,
            h,
            w / 4,
          );
        }
      }
    } else if (kind === 'heap') {
      heap(s, b, d);
    } else {
      // A site's container: ribbed sides, its doors' bars.
      const k = paint(s.out, worn([0.32, 0.1, 0.04], 8));
      slab(k, [x0, 0, z0], [x1, 0.16, z1], 0.03);
      slab(k, [x0, h - 0.14, z0], [x1, h, z1], 0.03);
      for (const [x, e] of [
        [x0, -1],
        [x1, 1],
      ]) {
        const n = Math.round((z1 - z0) / 0.07);
        sheet(
          k,
          n,
          1,
          (q, j) => [
            x - e * (0.05 - 0.03 * Math.sign(Math.sin(q * 0.9 + 0.2))),
            0.14 + j * (h - 0.28),
            z0 + ((z1 - z0) * q) / n,
          ],
          { flip: e > 0 },
        );
      }
      for (const [z, e] of [
        [z0, -1],
        [z1, 1],
      ]) {
        facet(
          k,
          [
            [x0, 0.14, z - e * 0.02],
            [x1, 0.14, z - e * 0.02],
            [x1, h - 0.12, z - e * 0.02],
            [x0, h - 0.12, z - e * 0.02],
          ],
          [x0 + 1, 1, z - e],
        );
        for (const t of [0.2, 0.42, 0.58, 0.8]) {
          rod(
            paint(s.out, [0.25, 0.25, 0.26], CHROME),
            [x0 + (x1 - x0) * t, 0.2, z + e * 0.03],
            [x0 + (x1 - x0) * t, h - 0.2, z + e * 0.03],
            0.022,
            6,
          );
        }
      }
    }
  });
};

/** Torn kerb stones, bricks and bottles thrown. */
export const stones = (
  s: Site,
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  n: number,
  seed: number,
  y: (x: number, z: number) => number,
) => {
  const d = dice(seed);
  for (let i = 0; i < n; i++) {
    const [x, z, r] = [d(x0, x1), d(z0, z1), d(0.03, 0.095)];
    const at = pose([x, y(x, z), z], d(0, 6), d(-0.2, 0.2));
    const c = d(0.14, 0.26);
    const brick = d() > 0.6;
    const k = paint(s.out, brick ? [0.26, 0.09, 0.055] : [c, c, c * 0.95], undefined, at);
    slab(k, [-r * 1.4, 0, -r * 0.8], [r * 1.4, r * 0.9, r * 0.8], brick ? 0.008 : r * 0.45);
  }
};

type Stroke = readonly (readonly [number, number])[];
const circle = (r: number, x = 0, y = 0, n = 20): Stroke =>
  Array.from(
    { length: n + 1 },
    (_, i) =>
      [x + r * Math.cos((2 * Math.PI * i) / n), y + r * Math.sin((2 * Math.PI * i) / n)] as const,
  );
/** The revolt's drawings, no words: the raised fist in its ring, a struck-out crown, an open eye, a flame. */
export const MARKS: Record<'fist' | 'crown' | 'eye' | 'flame', readonly Stroke[]> = {
  fist: [
    circle(1),
    [
      [-0.28, -0.75],
      [-0.3, -0.25],
      [-0.45, 0],
      [-0.42, 0.42],
      [-0.22, 0.5],
      [-0.2, 0.08],
    ],
    [
      [-0.2, 0.5],
      [0, 0.58],
      [0.02, 0.1],
    ],
    [
      [0.02, 0.56],
      [0.22, 0.52],
      [0.23, 0.1],
    ],
    [
      [0.23, 0.48],
      [0.42, 0.4],
      [0.42, -0.02],
      [0.28, -0.28],
      [0.27, -0.75],
    ],
    [
      [-0.42, 0.02],
      [0.05, -0.08],
      [0.2, -0.2],
    ],
  ],
  crown: [
    [
      [-0.8, -0.5],
      [-0.9, 0.5],
      [-0.4, 0],
      [0, 0.7],
      [0.4, 0],
      [0.9, 0.5],
      [0.8, -0.5],
      [-0.8, -0.5],
    ],
    [
      [-1.1, -0.8],
      [1.1, 0.85],
    ],
    [
      [-1.1, 0.85],
      [1.1, -0.8],
    ],
  ],
  eye: [
    [
      [-1, 0],
      [-0.55, 0.42],
      [0, 0.56],
      [0.55, 0.42],
      [1, 0],
      [0.55, -0.42],
      [0, -0.56],
      [-0.55, -0.42],
      [-1, 0],
    ],
    circle(0.34),
    circle(0.1, 0, 0, 8),
    [
      [-0.75, 0.62],
      [-0.6, 0.85],
    ],
    [
      [0, 0.8],
      [0, 1.08],
    ],
    [
      [0.75, 0.62],
      [0.6, 0.85],
    ],
  ],
  flame: [
    [
      [0, -0.9],
      [-0.55, -0.6],
      [-0.62, -0.05],
      [-0.2, 0.3],
      [-0.1, 1],
      [0.35, 0.5],
      [0.3, 0.15],
      [0.55, 0.3],
      [0.66, -0.25],
      [0.45, -0.7],
      [0, -0.9],
    ],
    [
      [0, -0.75],
      [-0.2, -0.4],
      [0.05, 0],
      [0.22, -0.45],
      [0, -0.75],
    ],
  ],
};

/** A drawing sprayed on a wall: soft-ended strokes, its paint run down in places. `to` takes (across, up, out). */
export const graffiti = (
  s: Site,
  to: To,
  mark: keyof typeof MARKS,
  x: number,
  y: number,
  r: number,
  rgb: Rgb,
  seed: number,
  o = 0.012,
) => {
  const d = dice(seed + 400);
  const k = paint(s.out, rgb, undefined, to);
  const w = Math.max(0.03, r * 0.055);
  for (const stroke of MARKS[mark]) {
    stroke.slice(1).forEach(([a1, b1], i) => {
      const [a0, b0] = stroke[i];
      const [p, q] = [
        [x + a0 * r, y + b0 * r],
        [x + a1 * r, y + b1 * r],
      ];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      const [nx, ny] = [(-(q[1] - p[1]) / l) * w, ((q[0] - p[0]) / l) * w];
      facet(
        k,
        [
          [p[0] + nx, p[1] + ny, o],
          [q[0] + nx, q[1] + ny, o],
          [q[0] - nx, q[1] - ny, o],
          [p[0] - nx, p[1] - ny, o],
        ],
        [x, y, o - 1],
      );
      facet(
        k,
        Array.from({ length: 8 }, (_, e): Vec3 => [
          q[0] + w * Math.cos((e * Math.PI) / 4),
          q[1] + w * Math.sin((e * Math.PI) / 4),
          o,
        ]),
        [x, y, o - 1],
      );
      if (d() > 0.72) {
        const drop = d(0.1, 0.42);
        facet(
          k,
          [
            [q[0] - 0.009, q[1], o],
            [q[0] + 0.009, q[1], o],
            [q[0] + 0.006, q[1] - drop, o],
            [q[0] - 0.006, q[1] - drop, o],
          ],
          [x, y, o - 1],
        );
      }
    });
  }
};

/** A cloth hung from a front, painted with a drawing; its foot torn. `to` takes (across, up, out). */
export const hung = (
  s: Site,
  to: To,
  x: number,
  top: number,
  w: number,
  h: number,
  rgb: Rgb,
  mark: keyof typeof MARKS,
  seed: number,
) => {
  const d = dice(seed + 300);
  const a = d(0, 6);
  const out = (u: number, t: number) =>
    0.14 + (0.05 + 0.06 * t) * Math.sin(u * 7 + a + t * 2.4) * (0.25 + t);
  for (const flip of [true, false]) {
    sheet(
      paint(s.out, worn(rgb, seed), undefined, to),
      14,
      10,
      (i, j) => {
        const [u, t] = [i / 14 - 0.5, j / 10];
        const torn = j === 10 ? 0.12 * Math.abs(Math.sin(i * 2.7 + a)) : 0;
        return [
          x + u * w * (1 - 0.05 * t),
          top - t * h - 0.06 * Math.cos(u * 6.28) * (1 - t) * -1 - torn,
          out(u, t),
        ];
      },
      { flip },
    );
  }
  const mid: To = ([p, q, o]) => to([p, q, o + out((p - x) / w, (top - q) / h)]);
  for (const e of [0.02, -0.02]) {
    graffiti(s, mid, mark, x, top - h * 0.48, Math.min(w, h) * 0.32, [0.5, 0.47, 0.4], seed, e);
  }
  const rope = paint(s.out, [0.2, 0.16, 0.1], undefined, to);
  tube(
    rope,
    [
      [x - w / 2 - 0.3, top + 0.16, 0.01],
      [x - w / 2, top, 0.14],
      [x, top - 0.05, 0.14],
      [x + w / 2, top, 0.14],
      [x + w / 2 + 0.3, top + 0.16, 0.01],
    ],
    0.014,
    4,
  );
};
void TEX;
