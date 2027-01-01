// The revolt's drawings: a few sprayed marks of strokes, on walls and on the cloths hung from the fronts.
import type { Vec3 } from '../../mesh';
import { tube } from '../../shape/rounded';
import { sheet } from '../../shape/sheet';
import { facet } from '../../yard/kit';
import { dice, paint } from '../kit';
import type { Rgb, Site, To } from '../kit';
import { drape } from '../props';
import { worn } from '../shops/front';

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
      if (s.coarse) {
        return;
      }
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

/** A bill pasted on a wall: pale paper, its drawing printed on it, a corner come off, its neighbour's remains under it. */
export const poster = (s: Site, to: To, x: number, y: number, seed: number) => {
  const d = dice(seed + 700);
  const [w, h] = [d(0.24, 0.34), d(0.36, 0.48)];
  const papers: readonly Rgb[] = [
    [0.42, 0.38, 0.28],
    [0.42, 0.07, 0.05],
    [0.07, 0.12, 0.24],
    [0.45, 0.33, 0.08],
  ];
  const n = Math.floor(d(0, 3.99));
  const a = d(-0.07, 0.07);
  const at: To = ([p, q, o]) =>
    to([x + p * Math.cos(a) - q * Math.sin(a), y + p * Math.sin(a) + q * Math.cos(a), o]);
  const corner = d() > 0.5 ? 1 : -1;
  if (s.coarse) {
    facet(
      paint(s.out, worn(papers[n], seed), undefined, at),
      [
        [-w, -h, 0.012],
        [w, -h, 0.012],
        [w, h, 0.012],
        [-w, h, 0.012],
      ],
      [0, 0, -1],
    );
    return;
  }
  drape(paint(s.out, worn(papers[n], seed), undefined, at), 5, 7, (p, q) => {
    const [u, v] = [p * 2 - 1, q * 2 - 1];
    const off = Math.max(0, u * corner + v - 1) ** 2;
    return [u * w - off * 0.08 * corner, v * h - off * 0.12, 0.012 + off * 0.09];
  });
  const marks = Object.keys(MARKS) as (keyof typeof MARKS)[];
  graffiti(
    s,
    at,
    marks[Math.floor(d(0, 3.99))],
    0,
    0.05,
    w * 0.68,
    n === 0 ? [0.3, 0.04, 0.03] : [0.48, 0.44, 0.36],
    seed,
    0.022,
  );
};
