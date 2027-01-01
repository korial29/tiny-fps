// What a looted shop leaves on a floor or a pavement: mannequins, clothes, boxes, glass, a till, a trolley.
import type { Vec3 } from '../../mesh';
import { block, ring, swept, tube } from '../../shape/rounded';
import { sheet } from '../../shape/sheet';
import { facet, rod, slab } from '../../yard/kit';
import type { Ink } from '../../yard/kit';
import { CHROME, LACQUER, dice, paint, pose, within } from '../kit';
import type { Dice, Rgb, Site, To } from '../kit';

/** A limb or a trunk: round sections along a path, each its two half widths. */
const limb = (k: Ink, path: readonly Vec3[], r: readonly (readonly [number, number])[], n = 9) =>
  sheet(k, path.length - 1, n, (i, j) => {
    const a = (2 * Math.PI * j) / n;
    const [x, y, z] = path[i];
    return [x + r[i][0] * Math.cos(a), y, z + r[i][1] * Math.sin(a)];
  });

/** A shop's figure, faceless, 1.75 m: a hand gone, perhaps its head. */
export const mannequin = (k: Ink, at: To, yaw: number, head = true) => {
  const turn = pose([0, 0, 0], yaw);
  const ink: Ink = { ...k, to: within(k.to ?? (p => p), within(at, turn)) };
  limb(
    ink,
    [
      [0, 0.86, 0],
      [0, 0.95, 0],
      [0, 1.08, 0],
      [0, 1.28, 0],
      [0, 1.4, 0],
      [0, 1.45, 0],
      [0, 1.53, 0],
    ],
    [
      [0.13, 0.1],
      [0.165, 0.12],
      [0.12, 0.09],
      [0.155, 0.11],
      [0.17, 0.085],
      [0.07, 0.06],
      [0.05, 0.05],
    ],
    12,
  );
  for (const s of [-1, 1]) {
    limb(
      ink,
      [
        [s * 0.1, 0.94, 0],
        [s * 0.1, 0.72, -0.02 * s],
        [s * 0.1, 0.48, -0.05 * s],
        [s * 0.1, 0.3, -0.03 * s],
        [s * 0.1, 0.06, 0.02 * s],
        [s * 0.1, 0, 0.02 * s],
      ],
      [
        [0.085, 0.09],
        [0.08, 0.085],
        [0.052, 0.055],
        [0.055, 0.06],
        [0.033, 0.038],
        [0.045, 0.09],
      ],
      8,
    );
    limb(
      ink,
      [
        [s * 0.17, 1.4, 0],
        [s * 0.21, 1.25, 0.01],
        [s * 0.24, 1.08, -0.03],
        [s * 0.25, 0.9, -0.12],
        ...(s > 0 ? [[s * 0.24, 0.8, -0.16] as Vec3] : []),
      ],
      [
        [0.045, 0.05],
        [0.042, 0.045],
        [0.035, 0.038],
        [0.026, 0.028],
        [0.03, 0.02],
      ],
      7,
    );
  }
  if (head) {
    limb(
      ink,
      [0, 1, 2, 3, 4, 5, 6].map((i): Vec3 => [
        0,
        1.52 + 0.13 * (1 - Math.cos((Math.PI * i) / 6)),
        -0.01,
      ]),
      [0, 1, 2, 3, 4, 5, 6].map(
        i =>
          [
            0.004 + 0.076 * Math.sin((Math.PI * i) / 6),
            0.004 + 0.1 * Math.sin((Math.PI * i) / 6),
          ] as const,
      ),
      11,
    );
  }
};

/** A garment dropped: a crumpled sheet. */
export const cloth = (s: Site, [x, y, z]: Vec3, rgb: Rgb, d: Dice) => {
  const [r, a, b] = [d(0.28, 0.46), d(0, 6), d(0, 6)];
  const k = paint(s.out, rgb);
  sheet(
    k,
    7,
    7,
    (i, j) => {
      const [u, v] = [i / 3.5 - 1, j / 3.5 - 1];
      const e = 1 - 0.3 * (Math.abs(u) ** 2 + Math.abs(v) ** 2) * 0.5;
      const h =
        0.05 * (1 + Math.sin(u * 4 + a) * Math.sin(v * 3.3 + b)) * (1 - Math.max(u * u, v * v));
      return [x + r * e * (u + 0.3 * Math.sin(v * 2 + a)), y + 0.008 + h, z + r * e * v * 0.8];
    },
    { flip: true },
  );
};

/** Broken glass on the ground before a front: flat chips, and a few that stand. */
export const glass = (
  s: Site,
  [x0, z0]: readonly number[],
  [x1, z1]: readonly number[],
  n: number,
  seed: number,
  y = 0,
) => {
  const d = dice(seed);
  const k = paint(s.out, [0.17, 0.22, 0.23], LACQUER);
  for (let i = 0; i < n; i++) {
    const [x, z] = [d(x0, x1), d(z0, z1)];
    const r = d(0.02, 0.075);
    const a = d(0, 6);
    const p = (t: number, q: number): Vec3 => [
      x + q * r * Math.cos(a + t),
      y + d(0.012, 0.024),
      z + q * r * Math.sin(a + t),
    ];
    facet(k, [p(0, 1), p(1.9, d(0.5, 1)), p(4, d(0.6, 1.1))], [x, y - 9, z]);
  }
};

/** Papers and leaflets, most flat, some curled by the wet. */
export const papers = (
  s: Site,
  [x0, z0]: readonly number[],
  [x1, z1]: readonly number[],
  n: number,
  seed: number,
  y: (x: number, z: number) => number,
) => {
  const d = dice(seed);
  for (let i = 0; i < n; i++) {
    const [x, z, a] = [d(x0, x1), d(z0, z1), d(0, 6)];
    const to = pose([x, y(x, z) + 0.014, z], a);
    const c = d(0.28, 0.42);
    const k = { ...paint(s.out, [c, c * 0.95, c * 0.84]), to };
    const curl = d() > 0.6 ? d(0.02, 0.07) : 0.004;
    sheet(k, 3, 1, (e, j) => [(j - 0.5) * 0.21, curl * (e / 1.5 - 1) ** 2, (e / 3 - 0.5) * 0.3]);
  }
};

/** A cardboard box, its flaps open. */
export const carton = (s: Site, at: To, w: number, h: number, l: number, d: Dice) => {
  const k = { ...paint(s.out, [0.27, 0.18, 0.1]), to: at };
  const dark = { ...paint(s.out, [0.05, 0.035, 0.02]), to: at };
  const o: Vec3 = [0, h / 2, 0];
  const c = [
    [-w, -l],
    [w, -l],
    [w, l],
    [-w, l],
  ] as const;
  c.forEach(([x, z], i) => {
    const [p, q] = c[(i + 1) % 4];
    facet(
      k,
      [
        [x, 0, z],
        [p, 0, q],
        [p, h, q],
        [x, h, z],
      ],
      o,
    );
    const lean = d(0.3, 1.1);
    const [nx, nz] = [Math.sign(x + p) * 0.16, Math.sign(z + q) * 0.16];
    for (const e of [-9, 9]) {
      facet(
        k,
        [
          [x, h, z],
          [p, h, q],
          [p + nx * lean, h + 0.1 * (1.3 - lean), q + nz * lean],
          [x + nx * lean, h + 0.1 * (1.3 - lean), z + nz * lean],
        ],
        [0, h + e, 0],
      );
    }
  });
  facet(
    dark,
    c.map(([x, z]): Vec3 => [x * 0.97, h * 0.6, z * 0.97]),
    [0, -9, 0],
  );
};

/** A shopping trolley, on its wheels or thrown. */
export const trolley = (s: Site, at: To) => {
  const k = { ...paint(s.out, [0.3, 0.31, 0.32], CHROME), to: at };
  const low = [
    [-0.2, 0.5, -0.38],
    [0.2, 0.5, -0.38],
    [0.24, 0.5, 0.36],
    [-0.24, 0.5, 0.36],
    [-0.2, 0.5, -0.38],
  ] as Vec3[];
  const top = [
    [-0.24, 0.9, -0.5],
    [0.24, 0.9, -0.5],
    [0.3, 1, 0.4],
    [-0.3, 1, 0.4],
    [-0.24, 0.9, -0.5],
  ] as Vec3[];
  tube(k, low, 0.012, 5);
  tube(k, top, 0.014, 5);
  for (let i = 0; i < 4; i++) {
    for (let t = 0; t < 1; t += i % 2 ? 0.125 : 0.25) {
      const m = (p: Vec3, q: Vec3): Vec3 => [0, 1, 2].map(e => p[e] + (q[e] - p[e]) * t) as Vec3;
      rod(k, m(low[i], low[i + 1]), m(top[i], top[i + 1]), 0.006, 4);
    }
  }
  for (let t = 0.1; t < 1; t += 0.13) {
    rod(k, [-0.22, 0.5, -0.38 + 0.74 * t], [0.22, 0.5, -0.38 + 0.74 * t], 0.006, 4);
  }
  rod(
    { ...paint(s.out, [0.4, 0.05, 0.04], LACQUER), to: at },
    [-0.3, 1.02, 0.48],
    [0.3, 1.02, 0.48],
    0.022,
    6,
  );
  for (const x of [-0.24, 0.24]) {
    tube(
      k,
      [
        [x, 1.02, 0.48],
        [x, 0.9, 0.42],
        [x, 0.16, 0.36],
        [x * 0.9, 0.14, -0.4],
      ],
      0.014,
      5,
    );
    for (const z of [-0.36, 0.34]) {
      const w = { ...paint(s.out, [0.03, 0.03, 0.03]), to: at };
      rod(w, [x - 0.015, 0.06, z], [x + 0.015, 0.06, z], 0.06, 9);
    }
  }
};

/** A heap of refuse sacks: each a slumped ball, tied at the neck. */
export const sacks = (s: Site, [x, z, n]: readonly number[], seed: number) => {
  const d = dice(seed);
  for (let i = 0; i < n; i++) {
    const r = d(0.24, 0.36);
    const a = (i / n) * 6.28 + d(0, 0.6);
    const q = i < 3 ? 0.1 : 0.42;
    const y = i < 2 ? 0.26 : 0;
    const k = paint(s.out, d() > 0.3 ? [0.018, 0.018, 0.021] : [0.05, 0.07, 0.12], LACQUER);
    const [cx, cz, e] = [x + q * Math.cos(a), z + q * Math.sin(a), d(0, 9)];
    swept(
      k,
      ring(cx, cz, r, 11).map(([px, pz, nx, nz], j) => {
        const w = 0.09 * Math.sin(j * 2.3 + e) * (j % 11 ? 1 : 0);
        return [px + nx * w * r, pz + nz * w * r, nx, nz] as const;
      }),
      [
        [-0.1, y],
        [0, y + 0.09],
        [-0.01, y + 0.24],
        [-0.1, y + 0.38],
        [-r + 0.05, y + 0.47],
        [-r + 0.02, y + 0.52],
        [-r + 0.07, y + 0.6],
      ],
    );
  }
};
void block;
void slab;
