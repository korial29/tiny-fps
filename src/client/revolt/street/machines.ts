// What the builders left on the ground of the site: shared/revolt/data.ts's MACHINES, each inside its box.
import { MACHINES } from '../../../shared/revolt/data';
import type { Vec3 } from '../../mesh';
import { block, lid, ring, roundBox, swept, tube } from '../../shape/rounded';
import { sheet } from '../../shape/sheet';
import { facet, laid, rod, slab } from '../../yard/kit';
import { CHROME, LACQUER, LIGHT, dice, paint, pose, scale } from '../kit';
import type { Rgb, Site } from '../kit';
import { drape, grain } from '../props';
import { worn } from '../shops/front';
import { papers } from '../shops/stuff';
import { pipe } from './crane';
import { stones } from './riot';

const YELLOW: Rgb = [0.6, 0.37, 0.03];

/** A small digger: tracks, a round body, its cab, its arm folded down to the bucket. In its frame it looks along -z. */
const digger = (s: Site) => {
  const [x0, x1, , h, z0, z1] = MACHINES.digger;
  const at = pose([(x0 + x1) / 2, 0, (z0 + z1) / 2]);
  const [w, l] = [(x1 - x0) / 2, (z1 - z0) / 2];
  const k = paint(s.out, worn(YELLOW, 3), LACQUER, at);
  const dark = paint(s.out, [0.03, 0.03, 0.032], undefined, at);
  const steel = paint(s.out, [0.22, 0.22, 0.22], CHROME, at);
  const back = l;
  // Tracks: a belt round two wheels, its shoes.
  const belt: [number, number][] = Array.from({ length: 33 }, (_, i) => {
    const t = (i / 32) * 2;
    const [a, b] = [back - 2.1, back - 0.35];
    const r = 0.27;
    if (t < 0.6) {
      return [a + ((b - a) * t) / 0.6, 0];
    }
    if (t < 1) {
      const g = ((t - 0.6) / 0.4) * Math.PI;
      return [b + r * Math.sin(g), r - r * Math.cos(g)];
    }
    if (t < 1.6) {
      return [b - ((b - a) * (t - 1)) / 0.6, 2 * r];
    }
    const g = ((t - 1.6) / 0.4) * Math.PI;
    return [a - r * Math.sin(g), r + r * Math.cos(g)];
  });
  for (const e of [-1, 1]) {
    const [a, b] = [e * (w - 0.34), e * w];
    sheet(dark, 32, 1, (i, j) => [j ? b : a, belt[i][1], belt[i][0]], { flip: e < 0 });
    for (const x of [a, b]) {
      facet(
        paint(s.out, [0.07, 0.065, 0.06], undefined, at),
        belt.slice(0, -1).map(([z, y]): Vec3 => [x, y, z]),
        [x === b ? 0 : e * 9, 0.3, back - 1.2],
      );
    }
    for (let i = 0; i < 32; i += s.coarse ? 4 : 1) {
      const [z, y] = belt[i];
      const [p, q] = belt[i + 1];
      rod(
        dark,
        [a - e * 0.01, (y + q) / 2, (z + p) / 2],
        [b + e * 0.005, (y + q) / 2, (z + p) / 2],
        0.03,
        4,
      );
    }
    for (let i = 0; i < 5; i++) {
      const z = back - 2.05 + i * 0.42;
      rod(steel, [b - e * 0.01, 0.24, z], [b + e * 0.012, 0.24, z], 0.13, s.coarse ? 6 : 12);
    }
  }
  // The body swung round on them, its engine behind.
  swept(
    k,
    roundBox(-w + 0.06, w - 0.06, back - 1.95, back - 0.02, [0.55, 0.55, 0.2, 0.2], 6),
    [
      [-0.1, 0.62],
      [0, 0.68],
      [0, 1.12],
      [-0.05, 1.22],
    ],
    true,
  );
  swept(
    k,
    roundBox(-w + 0.1, w - 0.1, back - 0.85, back - 0.04, [0.5, 0.5, 0.15, 0.15], 6),
    [
      [0, 1.2],
      [0, 1.42],
      [-0.08, 1.54],
      [-0.25, 1.58],
    ],
    true,
  );
  for (let i = 0; i < 6; i++) {
    slab(
      dark,
      [-0.42, 0.78 + i * 0.065, back - 0.03],
      [0.42, 0.81 + i * 0.065, back - 0.014],
      0.004,
    );
  }
  // The cab: posts, panes, a round roof.
  const [c0, c1, c2, c3] = [-w + 0.12, 0.2, back - 1.85, back - 0.9];
  swept(
    k,
    roundBox(c0 - 0.03, c1 + 0.03, c2 - 0.05, c3 + 0.03, 0.18, 4),
    [
      [-0.02, h - 0.16],
      [0.02, h - 0.11],
      [0, h - 0.03],
      [-0.1, h],
    ],
    true,
  );
  block(paint(s.out, [0.05, 0.075, 0.085], LACQUER, at), [c0, 1.2, c2], [c1, h - 0.13, c3], 0.12);
  for (const [x, z] of [
    [c0, c2],
    [c1, c2],
    [c1, c3],
    [c0, c3],
  ]) {
    const [p, q] = [x === c0 ? 0.05 : -0.05, z === c2 ? 0.05 : -0.05];
    rod(k, [x + p, 1.18, z + q], [x + p, h - 0.1, z + q], 0.055, 7);
  }
  // Its two arms and their rams, its bucket on the ground.
  const limb = (a: Vec3, b: Vec3, t: number, u: number) => {
    const d = [b[1] - a[1], b[2] - a[2]];
    const g = Math.hypot(d[0], d[1]);
    const [ny, nz] = [d[1] / g, -d[0] / g];
    for (const e of [-1, 1]) {
      facet(
        k,
        [
          [a[0] + e * 0.1, a[1] + ny * t, a[2] + nz * t],
          [b[0] + e * 0.1, b[1] + ny * u, b[2] + nz * u],
          [b[0] + e * 0.1, b[1] - ny * u, b[2] - nz * u],
          [a[0] + e * 0.1, a[1] - ny * t, a[2] - nz * t],
        ],
        [a[0], (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
      );
      facet(
        k,
        [
          [a[0] - 0.1, a[1] + e * ny * t, a[2] + e * nz * t],
          [a[0] + 0.1, a[1] + e * ny * t, a[2] + e * nz * t],
          [b[0] + 0.1, b[1] + e * ny * u, b[2] + e * nz * u],
          [b[0] - 0.1, b[1] + e * ny * u, b[2] + e * nz * u],
        ],
        [a[0], (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
      );
    }
    for (const p of [a, b]) {
      rod(steel, [p[0] - 0.14, p[1], p[2]], [p[0] + 0.14, p[1], p[2]], 0.085, 10);
    }
  };
  const x = 0.42;
  const [root, elbow, wrist]: Vec3[] = [
    [x, 1.1, back - 1.95],
    [x, 2.05, back - 2.75],
    [x, 0.66, back - 3.2],
  ];
  limb(root, elbow, 0.17, 0.13);
  limb(elbow, wrist, 0.14, 0.09);
  rod(steel, [x, 0.85, back - 2.02], [x, 1.5, back - 2.5], 0.045, 8);
  rod(steel, [x, 1.95, back - 2.45], [x, 2.15, back - 2.95], 0.04, 8);
  const scoop = Array.from({ length: 9 }, (_, i) => {
    const a = -0.6 + (i / 8) * 3.3;
    return [0.34 - 0.32 * Math.cos(a), back - 3.3 - 0.3 * Math.sin(a) + 0.05] as const;
  });
  for (const o of [0, 0.03]) {
    sheet(
      steel,
      8,
      1,
      (i, j) => [x + (j ? 0.34 : -0.34), Math.max(0.01, scoop[i][0] + o), scoop[i][1] + o],
      { flip: o > 0 },
    );
  }
  for (const e of [-1, 1]) {
    facet(
      steel,
      scoop.map(([y, z]): Vec3 => [x + e * 0.34, Math.max(0.01, y), z]),
      [x, 0.3, back - 3.3],
    );
  }
  rod(
    paint(s.out, [2.2, 1.9, 1.3], LIGHT, at),
    [c0 + 0.25, h - 0.12, c2 - 0.08],
    [c0 + 0.25, h - 0.12, c2 - 0.13],
    0.07,
    10,
  );
};

const mixer = (s: Site) => {
  const [x0, x1, , , z0, z1] = MACHINES.mixer;
  const at = pose([(x0 + x1) / 2, 0, (z0 + z1) / 2], 0.6);
  const k = paint(s.out, worn([0.5, 0.16, 0.03], 4), LACQUER, at);
  const iron = paint(s.out, [0.1, 0.1, 0.1], CHROME, at);
  for (const e of [-1, 1]) {
    tube(
      iron,
      [
        [e * 0.52, 0.02, -0.5],
        [e * 0.45, 0.5, -0.2],
        [e * 0.4, 0.95, 0],
        [e * 0.45, 0.5, 0.25],
        [e * 0.52, 0.3, 0.5],
      ],
      0.035,
      7,
    );
    rod(
      paint(s.out, [0.03, 0.03, 0.03], undefined, at),
      [e * 0.5, 0.26, 0.5],
      [e * 0.62, 0.26, 0.5],
      0.26,
      16,
    );
    rod(iron, [e * 0.49, 0.26, 0.5], [e * 0.63, 0.26, 0.5], 0.1, 10);
  }
  rod(iron, [-0.52, 0.06, -0.48], [0.52, 0.06, -0.48], 0.03, 6);
  const tilt = pose([0, 1, 0], 0, 0, -0.75);
  const turned = (ink: typeof k, rows: readonly (readonly [number, number])[], flip: boolean) =>
    sheet(
      { ...ink, to: p => at(tilt(p)) },
      s.coarse ? 10 : 24,
      rows.length - 1,
      (i, j) => {
        const a = (2 * Math.PI * i) / (s.coarse ? 10 : 24);
        return [rows[j][0] * Math.cos(a), rows[j][1], rows[j][0] * Math.sin(a)];
      },
      { flip },
    );
  const shell = [
    [0.05, -0.5],
    [0.3, -0.46],
    [0.43, -0.2],
    [0.44, 0],
    [0.43, 0.1],
    [0.29, 0.5],
    [0.3, 0.55],
  ] as const;
  turned(k, shell, true);
  turned(
    paint(s.out, [0.13, 0.125, 0.12]),
    shell.map(([r, y]) => [r - 0.02, y + 0.005] as const),
    false,
  );
  turned(
    iron,
    [
      [0.455, -0.06],
      [0.48, -0.03],
      [0.48, 0.03],
      [0.455, 0.06],
    ],
    true,
  );
  block(k, [0.42, 0.72, -0.2], [0.66, 1.15, 0.2], 0.07);
  tube(
    iron,
    Array.from({ length: 21 }, (_, i): Vec3 => [
      -0.6,
      0.95 + 0.24 * Math.cos((i * Math.PI) / 10),
      0.24 * Math.sin((i * Math.PI) / 10),
    ]),
    0.018,
    5,
  );
};

const pipes = (s: Site) => {
  const [x0, x1, , , z0, z1] = MACHINES.pipes;
  const k = paint(s.out, worn([0.33, 0.3, 0.27], 6));
  const r = 0.17;
  const mid = (z0 + z1) / 2;
  for (const [n, y] of [
    [4, r],
    [3, r * 2.73],
    [2, r * 4.46],
  ]) {
    for (let i = 0; i < n; i++) {
      pipe(
        s,
        k,
        [x0 + 0.06 * ((i * 3) % 4), y, mid + (i - (n - 1) / 2) * 2 * r],
        x1 - 0.05 * ((i * 5) % 4),
        r,
      );
    }
  }
  const wood = paint(s.out, grain([0.3, 0.2, 0.1], 3));
  for (const x of [x0 + 0.5, x1 - 0.5]) {
    for (const e of [-1, 1]) {
      block(
        wood,
        [x - 0.07, 0, mid + e * 0.72 - 0.06],
        [x + 0.07, 0.3, mid + e * 0.72 + 0.06],
        0.02,
      );
    }
  }
};

const spool = (s: Site) => {
  const [x0, x1, , h, z0, z1] = MACHINES.spool;
  const at = pose([(x0 + x1) / 2, h / 2, (z0 + z1) / 2], 0.35);
  const wood = paint(s.out, grain([0.32, 0.22, 0.12], 8), undefined, at);
  const r = h / 2;
  const n = s.coarse ? 12 : 28;
  for (const e of [-1, 1]) {
    rod(wood, [e * 0.34, 0, 0], [e * 0.42, 0, 0], r, n);
    rod(paint(s.out, [0.1, 0.1, 0.1], CHROME, at), [e * 0.42, 0, 0], [e * 0.435, 0, 0], 0.09, 10);
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      rod(
        paint(s.out, [0.12, 0.12, 0.12], CHROME, at),
        [e * 0.42, 0.32 * Math.cos(a), 0.32 * Math.sin(a)],
        [e * 0.43, 0.32 * Math.cos(a), 0.32 * Math.sin(a)],
        0.025,
        6,
      );
    }
  }
  const line = paint(s.out, [0.03, 0.03, 0.032], LACQUER, at);
  for (let i = 0; i < 8; i++) {
    const x = -0.29 + i * 0.083;
    tube(
      line,
      Array.from({ length: n + 1 }, (_, j): Vec3 => {
        const a = (2 * Math.PI * j) / n;
        return [x + (0.083 * j) / n, 0.42 * Math.cos(a), 0.42 * Math.sin(a)];
      }),
      0.045,
      5,
    );
  }
};

const cement = (s: Site) => {
  const [x0, x1, , h, z0, z1] = MACHINES.cement;
  const d = dice(66);
  const wood = paint(s.out, grain([0.3, 0.21, 0.11], 5));
  for (let i = 0; i < 6; i++) {
    const x = x0 + ((x1 - x0 - 0.12) * i) / 5;
    slab(wood, [x, 0.1, z0], [x + 0.12, 0.13, z1], 0.006);
  }
  for (const z of [z0, (z0 + z1) / 2 - 0.05, z1 - 0.1]) {
    slab(wood, [x0, 0, z], [x1, 0.1, z + 0.1], 0.01);
  }
  for (let j = 0; j < 5; j++) {
    for (let i = 0; i < (j === 4 ? 3 : 6); i++) {
      const c: Vec3 = [
        x0 + 0.34 + (i % 2) * 0.62,
        0.13 + j * 0.142,
        z0 + 0.24 + Math.floor(i / 2) * 0.41,
      ];
      const to = pose(c, d(-0.09, 0.09));
      block(
        paint(s.out, worn(scale([0.38, 0.35, 0.29], d(0.8, 1.1)), i + j), undefined, to),
        [-0.3, 0, -0.195],
        [0.3, 0.15, 0.195],
        0.09,
        0.06,
        s.coarse ? 1 : 3,
      );
    }
  }
  drape(paint(s.out, worn([0.07, 0.14, 0.3], 7), LACQUER), 10, 8, (u, v) => [
    x0 - 0.02 + (x1 - x0) * 0.62 * u,
    h -
      0.02 -
      0.7 * Math.max(0, v - 0.55) ** 1.1 -
      0.5 * Math.max(0, 0.18 - u) +
      0.03 * Math.sin(u * 9 + v * 5),
    z0 + 0.3 + (z1 - z0 - 0.26) * Math.min(1, v * 1.5),
  ]);
};

/** The builders' cabin: blue plastic, ribs, a round roof, its door ajar on nothing. */
const cabin = (s: Site) => {
  const [x0, x1, , h, z0, z1] = MACHINES.cabin;
  const k = paint(s.out, worn([0.07, 0.21, 0.42], 9), LACQUER);
  const plan = roundBox(x0, x1, z0, z1, 0.14, 4);
  swept(k, plan, [
    [0, 0],
    [0, 0.14],
    [-0.04, 0.18],
    [-0.04, h - 0.34],
    [0, h - 0.3],
  ]);
  swept(
    paint(s.out, worn([0.45, 0.45, 0.43], 10), LACQUER),
    plan,
    [
      [0, h - 0.3],
      [0.02, h - 0.24],
      [-0.06, h - 0.12],
      [-0.24, h - 0.02],
      [-0.4, h],
    ],
    true,
  );
  const rib = paint(s.out, worn([0.08, 0.23, 0.46], 12), LACQUER);
  for (let o = 0.18; o < x1 - x0 - 0.15; o += 0.19) {
    for (const [a, b] of [
      [z0 + 0.01, z0 + 0.05],
      [z1 - 0.05, z1 - 0.01],
    ]) {
      slab(rib, [x0 + o, 0.3, a], [x0 + o + 0.07, h - 0.46, b], 0.014);
    }
    for (const [a, b] of [
      [x0 + 0.01, x0 + 0.05],
      [x1 - 0.05, x1 - 0.01],
    ]) {
      slab(rib, [a, 0.3, z0 + o], [b, h - 0.46, z0 + o + 0.07], 0.014);
    }
  }
  block(
    paint(s.out, worn([0.07, 0.2, 0.4], 11), LACQUER),
    [x0 + 0.16, 0.2, z0 - 0.0],
    [x1 - 0.16, h - 0.42, z0 + 0.05],
    0.05,
  );
  rod(
    paint(s.out, [0.3, 0.3, 0.3], CHROME),
    [x1 - 0.26, 1.02, z0 - 0.02],
    [x1 - 0.26, 1.16, z0 - 0.02],
    0.018,
    6,
  );
  tube(
    k,
    [
      [x0 + 0.2, h - 0.1, z1 - 0.2],
      [x0 + 0.2, h + 0.25, z1 - 0.2],
    ],
    0.05,
    8,
  );
};

/** The ground of the site: mud, the digger's tracks, planks over the worst. */
const mud = (s: Site) => {
  const d = dice(515);
  const wet = paint(s.out, ([x, , z]) => {
    const k = 0.7 + 0.3 * Math.sin(x * 3.1) * Math.sin(z * 2.7);
    return [0.19 * k, 0.15 * k, 0.105 * k];
  });
  for (const [x, z, r] of [
    [28.5, 10.8, 2.2],
    [36, 5, 2],
    [27, -7.5, 2.3],
    [34.5, -8.6, 2.6],
    [41.2, 7.4, 2],
    [30.5, 3.6, 1.7],
    [40.2, -11, 1.9],
  ]) {
    const [a, b, c] = [d(0, 6), d(0, 6), d(0.7, 1.3)];
    lid(
      wet,
      Array.from({ length: 30 }, (_, i) => {
        const t = (i * Math.PI) / 15;
        const q = r * (1 + 0.22 * Math.sin(t * 3 + a) + 0.12 * Math.sin(t * 7 + b));
        return [x + q * c * Math.cos(t), z + (q / c) * Math.sin(t)];
      }),
      0.005,
    );
  }
  const tread = paint(s.out, [0.1, 0.08, 0.055]);
  for (const x of [39.9, 41.1]) {
    for (let z = 5.2; z < 13.5; z += s.coarse ? 0.6 : 0.19) {
      const o = 0.5 * Math.sin((z - 5) * 0.3) ** 2;
      laid(
        tread,
        [
          [x + o - 0.15, z],
          [x + o + 0.15, z + 0.03],
          [x + o + 0.15, z + 0.1],
          [x + o - 0.15, z + 0.07],
        ],
        0.0065,
      );
    }
  }
  for (let i = 0; i < 5; i++) {
    const at = pose([27.2 + i * 0.32, 0.005, 10.8 + d(-0.3, 0.3)], d(-0.06, 0.06));
    slab(
      paint(s.out, grain(scale([0.26, 0.18, 0.1], d(0.7, 1.1)), i), undefined, at),
      [-0.13, 0, -1.6],
      [0.13, 0.035, 1.6],
      0.01,
    );
  }
};

export const machines = (s: Site) => {
  mud(s);
  digger(s);
  mixer(s);
  pipes(s);
  spool(s);
  cement(s);
  cabin(s);
  if (s.coarse) {
    return;
  }
  stones(s, 24.5, 38, -12.5, 7, 60, 21, () => 0);
  stones(s, 24, 43, 8.5, 13.5, 40, 22, () => 0);
  papers(s, [22, -16], [43, 13], 26, 23, () => 0.006);
  // Cones, knocked over or not.
  const d = dice(88);
  for (const [x, z, down] of [
    [25.2, 9.9, 0],
    [29.6, 12.9, 1],
    [36.9, 12.4, 0],
    [39, 8.2, 1],
    [22.9, 9.4, 1],
  ]) {
    const at = pose([x, down ? 0.14 : 0, z], d(0, 6), down ? 1.35 : 0);
    const orange = paint(
      s.out,
      ([, y]) => (!down && y > 0.24 && y < 0.38 ? [0.5, 0.48, 0.44] : [0.6, 0.14, 0.02]),
      LACQUER,
      at,
    );
    slab(orange, [-0.17, 0, -0.17], [0.17, 0.03, 0.17], 0.012);
    swept(
      orange,
      ring(0, 0, 0.12, 14),
      [
        [0, 0.03],
        [-0.03, 0.24],
        [-0.055, 0.38],
        [-0.09, 0.54],
      ],
      true,
    );
  }
};
