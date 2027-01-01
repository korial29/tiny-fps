// The building site's digger (machines.ts), from shared/revolt/data.ts's MACHINES.
import { MACHINES } from '../../../shared/revolt/site';
import type { Vec3 } from '../../mesh';
import { block, roundBox, swept } from '../../shape/rounded';
import { sheet } from '../../shape/sheet';
import { facet, rod, slab } from '../../yard/kit';
import { CHROME, LACQUER, LIGHT, paint, pose } from '../kit';
import type { Rgb, Site } from '../kit';
import { worn } from '../shops/front';

const YELLOW: Rgb = [0.6, 0.37, 0.03];

/** A small digger: tracks, a round body, its cab, its arm folded down to the bucket. In its frame it looks along -z. */
export const digger = (s: Site) => {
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
