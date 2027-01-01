// What Highline's runners use, seen from the street under it: the teal plate viaduct, platforms hung off the
// towers, footbridges, banners. Out of reach, drawn only.
import { TEX } from '../../../shared/types';
import { roundBox, swept, tube, lid } from '../../shape/rounded';
import { sheet } from '../../shape/sheet';
import { ARCH } from '../../highline/surface/ids';
import type { Vec3 } from '../../mesh';
import { rod, run, slab } from '../../yard/kit';
import { LIGHT, paint, scale } from '../kit';
import type { Rgb, Site } from '../kit';
import { BANNERS, LEDGES, SPANS, TRIMS, VIADUCT } from './data';
import type { Tower } from './data';

/** Highline's teal, on plain colour so that the night keeps it. */
const TEAL: Rgb = [0.05, 0.34, 0.36];
const TEAL_DARK: Rgb = [0.025, 0.17, 0.19];

const viaduct = (s: Site) => {
  const { x0, x1, z, half, y0, y1 } = VIADUCT;
  const plate = paint(s.out, TEAL);
  const dark = paint(s.out, TEAL_DARK);
  const steel = s.of(ARCH.STEEL, 'hall', 1.1);
  slab(plate, [x0, y0, z - half], [x1, y1, z + half], 0.12);
  for (const [a, b, o] of [
    [y0 - 0.05, y0 + 0.7, 0.1],
    [y1 - 0.75, y1 - 0.1, 0.08],
  ]) {
    slab(dark, [x0, a, z - half - o], [x1, b, z + half + o], 0.05);
  }
  slab(steel, [x0, y1 - 0.02, z - half - 0.16], [x1, y1 + 0.12, z + half + 0.16], 0.05);
  for (let x = x0 + 1; x < x1; x += 2) {
    for (const e of [-1, 1]) {
      run(
        plate,
        [
          [z + e * half, y0 + 0.7],
          [z + e * (half + 0.18), y0 + 0.7],
          [z + e * (half + 0.18), y1 - 0.8],
          [z + e * half, y1 - 0.8],
        ],
        0,
        x - 0.06,
        x + 0.06,
        0.02,
      );
      for (const y of [y0 + 0.16, y0 + 0.5, y1 - 0.62, y1 - 0.25]) {
        for (const dx of [0.4, 0.9, 1.4]) {
          const o = e * (half + 0.1);
          rod(steel, [x + dx, y, z + o], [x + dx, y, z + o + e * 0.05], 0.045, 5, 0.02);
        }
      }
    }
  }
  // Its light: a teal line under it, and lamps down on the avenue.
  const glow = paint(s.out, scale(TRIMS.teal, 0.9), LIGHT);
  for (const e of [-1, 1]) {
    rod(
      glow,
      [x0, y0 - 0.1, z + e * (half + 0.02)],
      [x1, y0 - 0.1, z + e * (half + 0.02)],
      0.05,
      5,
    );
  }
};

/** A platform: a dished slab with a round nose, its team's edge lit, its rail, its struts to the wall. */
const ledge = (
  s: Site,
  [x0, x1, z0, z1]: readonly number[],
  y: number,
  trim: NonNullable<Tower['trim']>,
) => {
  const plan = roundBox(x0, x1, z0, z1, 1.1, 5);
  swept(s.of(ARCH.STEEL, 'far', 0.9), plan, [
    [-1.2, y - 1],
    [-0.3, y - 0.62],
    [0, y - 0.4],
  ]);
  lid(
    s.of(TEX.GRATE, 'far', 1),
    plan.slice(0, -1).map(p => [p[0] - p[2] * 1.2, p[1] - p[3] * 1.2]),
    y - 1,
    false,
  );
  swept(paint(s.out, TRIMS[trim], LIGHT), plan, [
    [0, y - 0.4],
    [0.06, y - 0.36],
    [0.06, y - 0.16],
    [0, y - 0.12],
  ]);
  swept(
    s.of(ARCH.WALL, 'hall', 1),
    plan,
    [
      [0, y - 0.12],
      [0, y - 0.03],
      [-0.05, y],
    ],
    true,
  );
  const rail = s.of(ARCH.STEEL, 'hall', 1.2);
  for (const h of [0.55, 1.1]) {
    tube(
      rail,
      plan.map(([x, z, nx, nz]): Vec3 => [x - nx * 0.12, y + h, z - nz * 0.12]),
      0.04,
      5,
    );
  }
  plan.forEach(([x, z, nx, nz], i) => {
    if (i % 3 === 0) {
      rod(
        rail,
        [x - nx * 0.12, y, z - nz * 0.12],
        [x - nx * 0.12, y + 1.1, z - nz * 0.12],
        0.035,
        5,
      );
    }
  });
};

/** A lattice footbridge with a round belly. */
const span = (
  s: Site,
  a: readonly number[],
  b: readonly number[],
  trim: NonNullable<Tower['trim']>,
) => {
  const d = [b[0] - a[0], b[2] - a[2]];
  const l = Math.hypot(d[0], d[1]);
  const [ux, uz] = [d[0] / l, d[1] / l];
  const at = (t: number, o: number, y: number): Vec3 => [
    a[0] + ux * t - uz * o,
    a[1] + y - 0.9 * Math.sin((Math.PI * t) / l) * -1,
    a[2] + uz * t + ux * o,
  ];
  const n = Math.round(l / 2.2);
  const steel = s.of(ARCH.STEEL, 'hall', 1);
  const dark = s.of(ARCH.STEEL, 'far', 0.9);
  sheet(dark, n, 8, (i, j) => {
    const t = (Math.PI * j) / 8;
    return at((l * i) / n, 1.3 * Math.cos(t), -0.9 * Math.sin(t));
  });
  sheet(s.of(ARCH.ROOF, 'hall', 1), n, 1, (i, j) => at((l * i) / n, j ? -1.3 : 1.3, 0));
  const line = paint(s.out, TRIMS[trim], LIGHT);
  for (const o of [-1.34, 1.34]) {
    const row = (y: number) => Array.from({ length: n + 1 }, (_, i) => at((l * i) / n, o, y));
    tube(line, row(-0.05), 0.06, 5);
    tube(steel, row(1.9), 0.08, 6);
    for (let i = 0; i < n; i++) {
      rod(steel, at((l * i) / n, o, 0), at((l * (i + (i % 2 ? 0 : 1))) / n, o, 1.9), 0.05, 5);
      rod(steel, at((l * (i + 1)) / n, o, 0), at((l * (i + (i % 2 ? 0 : 1))) / n, o, 1.9), 0.05, 5);
    }
  }
};

/** A cloth down a facade in a team's colour, a little wind in it, lit from its head. */
const banner = (s: Site, { at, w, h, face, team }: (typeof BANNERS)[number]) => {
  const rgb: Rgb = team ? [0.03, 0.12, 0.42] : [0.42, 0.025, 0.03];
  const [a, e] = face;
  const P = (o: number, y: number, out: number): Vec3 =>
    a === 0 ? [at[0] + e * out, y, at[2] + o] : [at[0] + o, y, at[2] + e * out];
  const wave = (o: number, t: number) =>
    0.45 + 0.16 * Math.sin(o * 1.3 + t * 9) * t + 0.1 * Math.sin(t * 14);
  const flip = a === 0 ? e > 0 : e < 0;
  const cloth = (k: number, x0: number, x1: number, y0: number, y1: number, off: number) =>
    sheet(
      paint(s.out, scale(rgb, k)),
      6,
      22,
      (i, j) => {
        const o = (x0 + ((x1 - x0) * i) / 6) * w;
        const t = y0 + ((y1 - y0) * j) / 22;
        const tip = t > 0.999 ? 0.05 * h * (1 - Math.abs((2 * o) / w)) : 0;
        return P(o, at[1] - t * h - tip, wave(o, t) + off);
      },
      { flip },
    );
  cloth(1, -0.5, 0.5, 0, 1, 0);
  cloth(3, -0.42, -0.36, 0.02, 0.98, 0.02);
  cloth(3, 0.36, 0.42, 0.02, 0.98, 0.02);
  rod(
    s.of(ARCH.STEEL, 'far', 1),
    P(-w / 2 - 0.3, at[1] + 0.05, 0.45),
    P(w / 2 + 0.3, at[1] + 0.05, 0.45),
    0.07,
    6,
  );
};

export const overhead = (s: Site) => {
  viaduct(s);
  LEDGES.forEach(l => ledge(s, l.at, l.y, l.trim));
  SPANS.forEach(({ a, b, trim }) => span(s, a, b, trim));
  BANNERS.forEach(b => banner(s, b));
};
