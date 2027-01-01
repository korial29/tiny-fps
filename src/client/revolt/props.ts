// What is stacked about the insurgent city's quarters: crates, drums, tables, floodlights, generators, tarpaulins,
// coils of cable. Each in its own frame, its foot at 0, turned edges and no bare box.
import type { Vec3 } from '../mesh';
import { cross, sub } from '../mesh';
import { block, lid, ring, roundBox, swept, tube } from '../shape/rounded';
import { sheet } from '../shape/sheet';
import { facet, rod, slab } from '../yard/kit';
import type { Ink } from '../yard/kit';
import { CHROME, LACQUER, LIGHT, dice, mottle, paint, pose, scale } from './kit';
import type { Dye, Rgb, Site, To } from './kit';
import { worn } from './shops/front';

/** Planks: a grain along them and each its own tone. */
export const grain =
  (rgb: Rgb, seed = 1): Dye =>
  ([x, y, z]) =>
    scale(rgb, 0.62 + 0.75 * mottle([x * 1.3, y * 7, z * 1.3], 0.34, seed));

/** A shipping crate: a carcass of planks between corner posts and rails, its bolts, a stencil's band. */
export const crate = (
  s: Site,
  at: To,
  w: number,
  h: number,
  l: number,
  seed: number,
  rgb: Rgb = [0.3, 0.2, 0.1],
) => {
  const d = dice(seed + 77);
  const dark = paint(s.out, [0.03, 0.022, 0.014], undefined, at);
  if (s.coarse) {
    // From afar: its body, its corners and its two belts.
    slab(
      paint(s.out, grain(rgb, seed), undefined, at),
      [-w + 0.02, 0, -l + 0.02],
      [w - 0.02, h, l - 0.02],
    );
    const rim = paint(s.out, grain(scale(rgb, 0.6), seed + 1), undefined, at);
    for (const y of [0.06, h - 0.16]) {
      slab(rim, [-w, y, -l], [w, y + 0.1, l]);
    }
    return;
  }
  slab(dark, [-w + 0.05, 0.03, -l + 0.05], [w - 0.05, h - 0.03, l - 0.05], 0.02);
  const plank = () => paint(s.out, grain(scale(rgb, d(0.78, 1.15)), seed), undefined, at);
  const rows = Math.max(3, Math.round(h / 0.16));
  const t = h / rows;
  for (let i = 0; i < rows; i++) {
    const [y0, y1] = [i * t + 0.008, (i + 1) * t - 0.008];
    for (const e of [-1, 1]) {
      const z = e * (l - 0.035);
      slab(plank(), [-w + 0.02, y0, z - 0.016], [w - 0.02, y1, z + 0.016], 0.008);
      const x = e * (w - 0.035);
      slab(plank(), [x - 0.016, y0, -l + 0.02], [x + 0.016, y1, l - 0.02], 0.008);
    }
  }
  const tops = Math.max(3, Math.round((2 * l) / 0.2));
  for (let i = 0; i < tops; i++) {
    const a = -l + (2 * l * i) / tops;
    slab(
      plank(),
      [-w + 0.01, h - 0.03, a + 0.006],
      [w - 0.01, h, a + (2 * l) / tops - 0.006],
      0.009,
    );
  }
  const rail = paint(s.out, grain(scale(rgb, 0.8), seed + 1), undefined, at);
  for (const e of [-1, 1]) {
    for (const g of [-1, 1]) {
      block(
        rail,
        [Math.min(e * w, e * (w - 0.1)), 0, Math.min(g * l, g * (l - 0.1))],
        [Math.max(e * w, e * (w - 0.1)), h - 0.005, Math.max(g * l, g * (l - 0.1))],
        0.025,
      );
    }
    for (const y of [0.06, h - 0.16]) {
      slab(rail, [-w + 0.09, y, e * l - 0.02], [w - 0.09, y + 0.1, e * l + 0.008], 0.012);
      slab(rail, [e * w - 0.02, y, -l + 0.09], [e * w + 0.008, y + 0.1, l - 0.09], 0.012);
    }
  }
};

/** A steel drum: rolled hoops, its lid sunk, its bungs; `burns`, a brazier. */
export const drum = (s: Site, at: To, rgb: Rgb, seed: number, r = 0.29, h = 0.9) => {
  const k = paint(s.out, worn(rgb, seed), LACQUER, at);
  const n = s.coarse ? 9 : 18;
  const plan = ring(0, 0, r, n);
  swept(k, plan, [
    [-0.012, 0],
    [0.008, 0.015],
    [0, 0.04],
    [0, h * 0.32],
    [0.014, h * 0.34],
    [0, h * 0.36],
    [0, h * 0.64],
    [0.014, h * 0.66],
    [0, h * 0.68],
    [0, h - 0.04],
    [0.008, h - 0.015],
    [-0.012, h],
    [-0.022, h - 0.02],
  ]);
  lid(
    k,
    plan.slice(0, -1).map(p => [p[0] * 0.95, p[1] * 0.95]),
    h - 0.02,
  );
  if (!s.coarse) {
    const bung = paint(s.out, [0.2, 0.2, 0.2], CHROME, at);
    rod(bung, [r * 0.55, h - 0.02, 0], [r * 0.55, h - 0.002, 0], 0.035, 8);
    rod(bung, [-r * 0.6, h - 0.02, 0.03], [-r * 0.6, h - 0.006, 0.03], 0.02, 7);
  }
};

/** A folding table: its top rolled at the edge, two trestles of tube. */
export const table = (s: Site, at: To, w: number, h: number, l: number, rgb: Rgb) => {
  block(paint(s.out, grain(rgb, 4), LACQUER, at), [-w, h - 0.05, -l], [w, h, l], 0.05, 0.02);
  facet(
    paint(s.out, scale(rgb, 0.4), undefined, at),
    [
      [-w, h - 0.05, -l],
      [w, h - 0.05, -l],
      [w, h - 0.05, l],
      [-w, h - 0.05, l],
    ],
    [0, h + 1, 0],
  );
  const iron = paint(s.out, [0.13, 0.13, 0.14], CHROME, at);
  for (const e of [-1, 1]) {
    const x = e * (w - 0.18);
    tube(
      iron,
      [
        [x, h - 0.05, -l + 0.1],
        [x, h - 0.12, -l + 0.07],
        [x, 0.03, -l + 0.04],
        [x, 0.03, l - 0.04],
        [x, h - 0.12, l - 0.07],
        [x, h - 0.05, l - 0.1],
      ],
      0.017,
      6,
    );
    rod(iron, [x, h * 0.45, -l + 0.06], [x, h * 0.45, l - 0.06], 0.012, 5);
  }
};

/** A cable lying on a floor: from `a` to `b` in lazy bends, and a coil at its end. */
export const cable = (s: Site, a: Vec3, b: Vec3, seed: number, coil = true, r = 0.016) => {
  const d = dice(seed + 300);
  const k = paint(s.out, [0.02, 0.02, 0.021], LACQUER);
  const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
  const l = Math.hypot(dx, dz) || 1;
  const [p, q, w] = [d(0, 6), d(1.5, 3), d(0.1, 0.25)];
  const n = s.coarse ? 8 : 18;
  tube(
    k,
    Array.from({ length: n + 1 }, (_, i): Vec3 => {
      const t = i / n;
      const o = w * Math.sin(p + t * q * 3.1) * Math.sin(Math.PI * t);
      return [
        a[0] + dx * t - (dz / l) * o,
        a[1] + (b[1] - a[1]) * t + r,
        a[2] + dz * t + (dx / l) * o,
      ];
    }),
    r,
    s.coarse ? 3 : 6,
  );
  if (coil && !s.coarse) {
    tube(
      k,
      Array.from({ length: 61 }, (_, i): Vec3 => {
        const t = (i / 20) * 2 * Math.PI;
        const e = 0.24 + 0.02 * Math.sin(t * 1.7);
        return [b[0] + e * Math.cos(t), b[1] + r + i * 0.0011, b[2] + e * Math.sin(t)];
      }),
      r,
      5,
    );
  }
};

/** How thick a cloth is: nothing is culled by its facing, so its two sides stand apart. */
const THICK = 0.005;
/** A cloth of any shape over a grid, seen from both sides: `p(u, v)`, both 0 to 1. */
export const drape = (
  k: Ink | ((i: number, j: number) => Ink),
  n: number,
  m: number,
  p: (u: number, v: number) => Vec3,
) => {
  const e = 0.01;
  for (const flip of [true, false]) {
    sheet(
      k,
      n,
      m,
      (i, j) => {
        const [u, v] = [i / n, j / m];
        const at = p(u, v);
        const a = sub(p(Math.min(1, u + e), v), p(Math.max(0, u - e), v));
        const b = sub(p(u, Math.min(1, v + e)), p(u, Math.max(0, v - e)));
        const q = flip ? cross(b, a) : cross(a, b);
        const l = Math.hypot(...q) || 1;
        return [0, 1, 2].map(x => at[x] + (q[x] / l) * THICK) as Vec3;
      },
      { flip },
    );
  }
};

/** A tarpaulin thrown over a load: its top slack, its skirts in folds to the ground, tied down. */
export const tarp = (s: Site, at: To, w: number, h: number, l: number, rgb: Rgb, seed: number) => {
  const d = dice(seed + 500);
  const a = d(0, 6);
  const k = paint(s.out, worn(rgb, seed), LACQUER, at);
  const n = s.coarse ? 16 : 48;
  const plan = roundBox(-w, w, -l, l, Math.min(w, l) * 0.35, s.coarse ? 2 : 7);
  const fold = (x: number, z: number, t: number) =>
    0.035 * t * Math.sin((Math.atan2(z / l, x / w) + a) * 9 + t * 1.5);
  // Round the plan evenly.
  const long = plan.slice(1).map((b, i) => Math.hypot(b[0] - plan[i][0], b[1] - plan[i][1]));
  const all = long.reduce((p, q) => p + q, 0);
  const on = (u: number) => {
    let t = u * all;
    let i = 0;
    while (i < long.length - 1 && t > long[i]) {
      t -= long[i++];
    }
    const e = long[i] ? Math.min(1, t / long[i]) : 0;
    return [0, 1, 2, 3].map(q => plan[i][q] + (plan[i + 1][q] - plan[i][q]) * e);
  };
  const rows = [0, 0.2, 0.45, 0.72, 0.9, 1];
  sheet(
    k,
    n,
    rows.length - 1,
    (i, j) => {
      const [x, z, nx, nz] = on(i / n);
      const t = 1 - rows[j];
      const o = fold(x, z, t) - 0.05 * (rows[j] > 0.85 ? (rows[j] - 0.85) * 6 : 0);
      return [
        x + nx * o,
        h * rows[j] - 0.03 + 0.03 * Math.sin(i * 1.9 + a) * (j ? 0 : 1),
        z + nz * o,
      ];
    },
    { flip: true },
  );
  sheet(
    k,
    n,
    4,
    (i, j) => {
      const [x, z, nx, nz] = on(i / n);
      const e = [1, 0.94, 0.7, 0.35, 0][j];
      const sag = 0.06 * Math.sin(x * 3 + a) * Math.sin(z * 2.6 + a) * (1 - e);
      return [(x - nx * 0.045) * e, h - 0.03 + 0.05 * (1 - e) + sag, (z - nz * 0.045) * e];
    },
    { flip: true },
  );
  if (!s.coarse) {
    const rope = paint(s.out, [0.24, 0.2, 0.13], undefined, at);
    for (const e of [0.62, 0.3]) {
      tube(
        rope,
        Array.from({ length: n + 1 }, (_, i): Vec3 => {
          const [x, z, nx, nz] = on(i / n);
          const o = fold(x, z, 1 - e) + 0.012;
          return [x + nx * o, h * e, z + nz * o];
        }),
        0.012,
        5,
      );
    }
  }
};

/** A site's floodlight on its tripod, burning or dead: it looks along -z. */
export const flood = (s: Site, at: To, h: number, on: boolean, heads = 2) => {
  const k = paint(s.out, worn([0.45, 0.3, 0.03], 3), LACQUER, at);
  const iron = paint(s.out, [0.12, 0.12, 0.12], CHROME, at);
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3 + 0.5;
    rod(iron, [0, h * 0.42, 0], [0.42 * Math.cos(a), 0.02, 0.42 * Math.sin(a)], 0.016, 6);
  }
  rod(iron, [0, 0.2, 0], [0, h - 0.1, 0], 0.024, 8);
  rod(iron, [-0.3, h - 0.1, 0], [0.3, h - 0.1, 0], 0.018, 6);
  for (let i = 0; i < heads; i++) {
    const x = heads > 1 ? (i - 0.5) * 0.46 : 0;
    const f: To = ([a, b, c]) => pose([x, h, 0], 0, 0, -0.16)([a, b, c]);
    const put = (q: Ink): Ink => ({ ...q, to: p => at(f(p)) });
    swept(
      put(k),
      roundBox(-0.18, 0.18, -0.02, 0.1, 0.05, 3),
      [
        [-0.04, -0.13],
        [0, -0.1],
        [0, 0.12],
        [-0.04, 0.15],
      ],
      true,
    );
    facet(
      put(paint(s.out, on ? [2.4, 2.1, 1.5] : [0.14, 0.15, 0.16], on ? LIGHT : LACQUER)),
      [
        [-0.145, -0.08, -0.024],
        [0.145, -0.08, -0.024],
        [0.145, 0.1, -0.024],
        [-0.145, 0.1, -0.024],
      ],
      [0, 0, 1],
    );
    for (const y of s.coarse ? [] : [-0.04, 0.01, 0.06]) {
      rod(put(iron), [-0.16, y, -0.035], [0.16, y, -0.035], 0.005, 4);
    }
  }
};

/** A generator under its hood: louvres, its panel and its exhaust, on two skids. */
export const generator = (s: Site, at: To, w: number, h: number, l: number, rgb: Rgb) => {
  const k = paint(s.out, worn(rgb, 21), LACQUER, at);
  const dark = paint(s.out, [0.015, 0.015, 0.016], undefined, at);
  const iron = paint(s.out, [0.1, 0.1, 0.1], CHROME, at);
  for (const e of [-1, 1]) {
    block(iron, [-w, 0, e * (l - 0.2) - 0.06], [w, 0.12, e * (l - 0.2) + 0.06], 0.03);
  }
  swept(
    k,
    roundBox(-w + 0.03, w - 0.03, -l + 0.03, l - 0.03, 0.12, 4),
    [
      [-0.05, 0.1],
      [0, 0.14],
      [0, h - 0.18],
      [-0.03, h - 0.08],
      [-0.12, h - 0.03],
    ],
    true,
  );
  for (const e of [-1, 1]) {
    for (let y = 0.34; y < h - 0.3; y += s.coarse ? 0.16 : 0.08) {
      slab(
        dark,
        [-w * 0.62, y, e * (l - 0.03) - 0.006],
        [w * 0.3, y + 0.035, e * (l - 0.03) + 0.006],
        0.004,
      );
    }
    block(
      paint(s.out, [0.06, 0.065, 0.07], LACQUER, at),
      [w * 0.42, h * 0.4, Math.min(e * (l - 0.05), e * (l + 0.01))],
      [w * 0.78, h * 0.72, Math.max(e * (l - 0.05), e * (l + 0.01))],
      0.02,
    );
    facet(
      paint(s.out, [0.3, 1.6, 0.5], LIGHT, at),
      [0, 1, 2, 3, 4, 5].map((i): Vec3 => [
        w * 0.6 + 0.02 * Math.cos(i * 1.047),
        h * 0.62 + 0.02 * Math.sin(i * 1.047),
        e * (l + 0.014),
      ]),
      [w * 0.6, h * 0.6, 0],
    );
  }
  tube(
    iron,
    [
      [-w * 0.6, h - 0.06, 0],
      [-w * 0.6, h + 0.1, 0],
      [-w * 0.6 - 0.05, h + 0.17, 0],
      [-w * 0.6 - 0.14, h + 0.18, 0],
    ],
    0.035,
    8,
  );
};
