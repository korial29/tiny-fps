// What stands along the streets: lamp posts, bare trees in their grates, hydrants, bins, skips, traffic lights,
// signs, a bus shelter's worth of cables overhead. Slim pieces a body slides round; drawn only.
import { ARCH } from '../../highline/surface/ids';
import type { Vec3 } from '../../mesh';
import { block, dome, lid, ring, roundBox, swept, tube } from '../../shape/rounded';
import { sheet } from '../../shape/sheet';
import { facet, rod, slab } from '../../yard/kit';
import type { Ink } from '../../yard/kit';
import { CHROME, LACQUER, LIGHT, dice, mottle, paint, pose, within } from '../kit';
import type { Dice, Rgb, Site } from '../kit';
import { worn } from '../shops/front';
import { CABLES } from './data';
import type { BINS, HYDRANTS, POSTS, SIGNALS, SIGNS, TREES } from './data';

const IRON: Rgb = [0.05, 0.07, 0.065];
/** A street lamp's reach and height. */
export const LAMP_POST = { reach: 1.15, y: 5.1 };

export const post = (s: Site, [x, z, yaw, lit]: (typeof POSTS)[number]) => {
  const k = paint(s.out, worn(IRON, 4), LACQUER);
  const { reach, y } = LAMP_POST;
  swept(k, ring(x, z, 0.06, 12), [
    [0.12, 0],
    [0.12, 0.08],
    [0.07, 0.14],
    [0.06, 0.62],
    [0.085, 0.68],
    [0.085, 0.74],
    [0.03, 0.82],
    [0.012, 2.4],
    [0.03, 2.44],
    [0.03, 2.5],
    [0.01, 2.54],
    [-0.012, y - 0.5],
  ]);
  // The neck, a swan's.
  const at = (o: number, h: number): Vec3 => [x - Math.sin(yaw) * o, h, z - Math.cos(yaw) * o];
  tube(
    k,
    Array.from({ length: 11 }, (_, i) => {
      const t = (Math.PI * i) / 10 / 1.35;
      return at(reach * (1 - Math.cos(t)) * 0.62, y - 0.5 + 0.75 * Math.sin(t * 1.15));
    }),
    0.04,
    7,
  );
  const [hx, hy, hz] = at(reach, y);
  const shade = ring(hx, hz, 0.2, 14);
  swept(k, shade, [
    [0.05, hy - 0.06],
    [0.05, hy - 0.02],
    [-0.02, hy + 0.08],
    [-0.1, hy + 0.15],
    [-0.16, hy + 0.2],
    [-0.16, hy + 0.34],
  ]);
  const bulb = paint(s.out, lit ? [2, 1.45, 0.72] : [0.16, 0.16, 0.15], lit ? LIGHT : LACQUER);
  lid(
    bulb,
    ring(hx, hz, 0.19, 14)
      .slice(0, -1)
      .map(p => [p[0], p[1]]),
    hy - 0.05,
    false,
  );
};

/** A tree with its leaves gone: each branch a tube that bends, forks and thins. */
export const tree = (s: Site, [x, z, tall]: (typeof TREES)[number], seed: number) => {
  const d = dice(seed + 20);
  const bark = paint(s.out, ([a, b, c]) => {
    const k = 0.6 + 0.8 * mottle([a * 3, b * 0.6, c * 3], 0.2, 3);
    return [0.085 * k, 0.068 * k, 0.052 * k];
  });
  const grow = (from: Vec3, yaw: number, rise: number, long: number, r: number, depth: number) => {
    const path: Vec3[] = [from];
    let [a, e] = [yaw, rise];
    const n = depth ? 4 : 6;
    for (let i = 0; i < n; i++) {
      const p = path[i];
      const l = long / n;
      path.push([
        p[0] + Math.sin(a) * Math.cos(e) * l,
        p[1] + Math.sin(e) * l,
        p[2] + Math.cos(a) * Math.cos(e) * l,
      ]);
      a += d(-0.35, 0.35);
      e += d(-0.14, 0.2) * (e > 1.3 ? -0.5 : 1);
    }
    // A tube that thins: one length at a time.
    for (let i = 0; i < n; i++) {
      limb(
        bark,
        path[i],
        path[i + 1],
        r * (1 - (0.55 * i) / n),
        r * (1 - (0.55 * (i + 1)) / n),
        depth > 1 ? 4 : 7,
      );
    }
    if (depth < 3) {
      const m = depth === 0 ? 5 : 3;
      for (let i = 0; i < m; i++) {
        const q = path[Math.min(n, Math.max(depth ? 1 : 3, n - (i % (depth ? 3 : 4))))];
        grow(
          q,
          yaw + (i * 6.28) / m + d(-0.4, 0.4),
          d(0.35, 1.05),
          long * d(0.42, 0.62),
          r * 0.5,
          depth + 1,
        );
      }
    }
  };
  grow([x, 0, z], d(0, 6), 1.52, tall * 0.62, 0.13, 0);
  // Its grate: rings of iron round a square of earth.
  const iron = paint(s.out, [0.06, 0.058, 0.055], CHROME);
  lid(
    paint(s.out, [0.03, 0.024, 0.018]),
    ring(x, z, 0.62, 18)
      .slice(0, -1)
      .map(p => [p[0], p[1]]),
    0.006,
  );
  for (const r of [0.3, 0.45, 0.62]) {
    swept(iron, ring(x, z, r, 18), [
      [0.025, 0.004],
      [0.02, 0.018],
      [-0.02, 0.018],
      [-0.025, 0.004],
    ]);
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    rod(
      iron,
      [x + 0.28 * Math.cos(a), 0.012, z + 0.28 * Math.sin(a)],
      [x + 0.62 * Math.cos(a), 0.012, z + 0.62 * Math.sin(a)],
      0.012,
      4,
    );
  }
};

const limb = (k: Ink, a: Vec3, b: Vec3, r: number, r1: number, sides: number) => {
  const v = [0, 1, 2].map(i => b[i] - a[i]);
  const l = Math.hypot(...v) || 1;
  const t = v.map(q => q / l);
  const up: Vec3 = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
  const c = [t[1] * up[2] - t[2] * up[1], t[2] * up[0] - t[0] * up[2], t[0] * up[1] - t[1] * up[0]];
  const m = Math.hypot(...c);
  const e = c.map(q => q / m);
  const f = [t[1] * e[2] - t[2] * e[1], t[2] * e[0] - t[0] * e[2], t[0] * e[1] - t[1] * e[0]];
  sheet(k, sides, 1, (i, j) => {
    const q = (2 * Math.PI * i) / sides;
    const w = j ? r1 : r;
    const o = j ? b : a;
    return [0, 1, 2].map(n => o[n] + w * (Math.cos(q) * e[n] + Math.sin(q) * f[n])) as Vec3;
  });
};

export const hydrant = (s: Site, [x, z]: (typeof HYDRANTS)[number]) => {
  const k = paint(s.out, worn([0.42, 0.05, 0.035], 6), LACQUER);
  const c = ring(x, z, 0.11, 14);
  swept(k, c, [
    [0.07, 0],
    [0.07, 0.05],
    [0.01, 0.07],
    [0, 0.42],
    [0.04, 0.44],
    [0.04, 0.5],
    [0, 0.52],
    [0, 0.58],
  ]);
  dome(k, c, 0.58, 0.13, 4);
  rod(paint(s.out, [0.3, 0.3, 0.3], CHROME), [x, 0.7, z], [x, 0.76, z], 0.03, 5);
  for (const [a, b] of [
    [1, 0],
    [-1, 0],
    [0, 1],
  ]) {
    rod(k, [x + a * 0.08, 0.4, z + b * 0.08], [x + a * 0.19, 0.4, z + b * 0.19], 0.055, 9);
    rod(
      paint(s.out, [0.3, 0.3, 0.3], CHROME),
      [x + a * 0.19, 0.4, z + b * 0.19],
      [x + a * 0.22, 0.4, z + b * 0.22],
      0.035,
      5,
    );
  }
};

/** A round litter bin of slats, upright or rolled over with what was in it. */
export const bin = (s: Site, [x, z, down, burns]: (typeof BINS)[number], seed: number) => {
  const d = dice(seed + 60);
  const at = down
    ? within(pose([x, 0.24, z], d(0, 6)), ([a, b, c]) => [a, c, b - 0.4])
    : pose([x, 0, z]);
  const k: Ink = {
    ...paint(s.out, worn(burns ? [0.05, 0.045, 0.04] : [0.06, 0.11, 0.09], 7), LACQUER),
    to: at,
  };
  const dark: Ink = {
    ...paint(s.out, burns ? [1.5, 0.45, 0.06] : [0.01, 0.01, 0.01], burns ? LIGHT : undefined),
    to: at,
  };
  for (let i = 0; i < 16; i++) {
    const a = (i * Math.PI) / 8;
    const p = (q: number, y: number, r: number): Vec3 => [
      r * Math.cos(a + q),
      y,
      r * Math.sin(a + q),
    ];
    facet(
      k,
      [p(-0.14, 0.08, 0.2), p(0.14, 0.08, 0.2), p(0.14, 0.78, 0.235), p(-0.14, 0.78, 0.235)],
      [0, 0.4, 0],
    );
  }
  swept(k, ring(0, 0, 0.2, 16), [
    [0, 0],
    [0.03, 0.03],
    [0.02, 0.09],
  ]);
  swept(k, ring(0, 0, 0.235, 16), [
    [0, 0.76],
    [0.025, 0.78],
    [0.025, 0.84],
    [-0.03, 0.85],
    [-0.04, 0.78],
  ]);
  swept(dark, ring(0, 0, 0.19, 14), [
    [0, 0.06],
    [0.02, 0.72],
  ]);
  lid(
    dark,
    ring(0, 0, 0.2, 14)
      .slice(0, -1)
      .map(p => [p[0], p[1]]),
    0.7,
  );
};

/** A wheeled skip, its lid thrown open. */
export const skip = (s: Site, [x, z, yaw]: readonly number[]) => {
  const at = pose([x, 0, z], yaw);
  const k: Ink = { ...paint(s.out, worn([0.05, 0.14, 0.08], 9), LACQUER), to: at };
  const dark: Ink = { ...paint(s.out, [0.01, 0.01, 0.01]), to: at };
  const plan = roundBox(-0.62, 0.62, -0.4, 0.4, 0.1, 4);
  swept(k, plan, [
    [-0.12, 0.16],
    [-0.06, 0.2],
    [0, 1.02],
    [0.05, 1.05],
    [0.05, 1.12],
    [-0.02, 1.14],
  ]);
  lid(
    dark,
    plan.slice(0, -1).map(p => [p[0] * 0.96, p[1] * 0.96]),
    0.98,
  );
  const top: Ink = { ...k, to: within(at, pose([0, 1.12, 0.42], 0, 0, 1.25)) };
  sheet(top, 10, 4, (i, j) => [
    -0.64 + 0.128 * i,
    0.1 * Math.sin((Math.PI * i) / 10),
    -0.78 * (1 - j / 4) * -1,
  ]);
  sheet(
    top,
    10,
    4,
    (i, j) => [-0.64 + 0.128 * i, 0.1 * Math.sin((Math.PI * i) / 10) - 0.012, 0.78 * (1 - j / 4)],
    { flip: true },
  );
  for (const a of [-0.48, 0.48]) {
    for (const b of [-0.26, 0.26]) {
      rod(dark, [a - 0.03, 0.09, b], [a + 0.03, 0.09, b], 0.09, 10);
    }
  }
  for (const a of [-0.66, 0.66]) {
    tube(
      { ...paint(s.out, [0.2, 0.2, 0.2], CHROME), to: at },
      [
        [a, 0.8, -0.2],
        [a * 1.07, 0.82, -0.16],
        [a * 1.07, 0.82, 0.16],
        [a, 0.8, 0.2],
      ],
      0.016,
      5,
    );
  }
};

export const signal = (s: Site, [x, z, yaw, on]: (typeof SIGNALS)[number]) => {
  const k = paint(s.out, worn([0.07, 0.07, 0.065], 3), LACQUER);
  swept(
    k,
    ring(x, z, 0.06, 10),
    [
      [0.08, 0],
      [0.08, 0.1],
      [0, 0.16],
      [-0.005, 3.3],
    ],
    true,
  );
  const at = pose([x, 0, z], yaw);
  const f = (i: Ink): Ink => ({ ...i, to: at });
  swept(
    f(k),
    roundBox(-0.16, 0.16, -0.24, 0.02, 0.07, 3),
    [
      [-0.05, 2.35],
      [0, 2.4],
      [0, 3.35],
      [-0.05, 3.4],
    ],
    true,
  );
  const hues: readonly Rgb[] = [
    [2.2, 0.1, 0.05],
    [2, 0.95, 0.08],
    [0.1, 1.8, 0.5],
  ];
  hues.forEach((c, i) => {
    const y = 3.2 - i * 0.3;
    const lit = on === i;
    const face = Array.from({ length: 14 }, (_, j): Vec3 => [
      0.1 * Math.cos((j * Math.PI) / 7),
      y + 0.1 * Math.sin((j * Math.PI) / 7),
      -0.245,
    ]);
    facet(
      f(
        paint(
          s.out,
          lit ? c : [c[0] * 0.05 + 0.01, c[1] * 0.05 + 0.01, c[2] * 0.05 + 0.01],
          lit ? LIGHT : LACQUER,
        ),
      ),
      face,
      [0, y, 0],
    );
    // Its hood.
    for (const flip of [true, false]) {
      sheet(
        f(k),
        8,
        1,
        (a, b) => {
          const t = Math.PI * (-0.12 + (1.24 * a) / 8);
          return [0.125 * Math.cos(t), y + 0.125 * Math.sin(t), -0.24 - (b ? 0.16 : 0)];
        },
        { flip },
      );
    }
  });
};

/** A sign's face: its outline, then its drawing on it, in flat colours. */
export const sign = (s: Site, [x, z, yaw, kind, lean]: (typeof SIGNS)[number]) => {
  const at = pose([x, 0, z], yaw, lean);
  const f = (rgb: Rgb, layer?: number): Ink => ({ ...paint(s.out, rgb, layer), to: at });
  const steel = f([0.22, 0.22, 0.23], CHROME);
  rod(steel, [0, 0, 0], [0, 2.75, 0], 0.035, 8);
  const round = (r: number, o: number, n = 24, turn = 0): Vec3[] =>
    Array.from({ length: n }, (_, i) => {
      const a = turn + (2 * Math.PI * i) / n;
      return [r * Math.sin(a), 2.4 + r * Math.cos(a), o];
    });
  const plate = (rgb: Rgb, pts: Vec3[]) => facet(f(rgb, LACQUER), pts, [0, 2.4, 0]);
  const red: Rgb = [0.45, 0.03, 0.025];
  const white: Rgb = [0.55, 0.55, 0.52];
  const n = kind === 'stop' ? 8 : kind === 'kids' ? 4 : 24;
  const turn = kind === 'stop' ? Math.PI / 8 : 0;
  facet(
    steel,
    round(0.33, -0.03, n, turn).map(([a, b]): Vec3 => [a, b, -0.03]),
    [0, 2.4, -1],
  );
  plate(
    kind === 'way' ? [0.03, 0.1, 0.4] : kind === 'kids' ? [0.6, 0.4, 0.03] : red,
    round(0.33, -0.045, n, turn),
  );
  if (kind === 'stop') {
    plate(white, round(0.3, -0.047, 8, turn));
    plate(red, round(0.27, -0.049, 8, turn));
    plate(white, [
      [-0.19, 2.36, -0.051],
      [0.19, 2.36, -0.051],
      [0.19, 2.44, -0.051],
      [-0.19, 2.44, -0.051],
    ]);
  } else if (kind === 'no') {
    plate(white, round(0.25, -0.047));
    plate(red, [
      [-0.2, 2.24, -0.049],
      [-0.16, 2.2, -0.049],
      [0.2, 2.56, -0.049],
      [0.16, 2.6, -0.049],
    ]);
  } else if (kind === 'way') {
    plate(white, [
      [-0.045, 2.16, -0.047],
      [0.045, 2.16, -0.047],
      [0.045, 2.46, -0.047],
      [-0.045, 2.46, -0.047],
    ]);
    plate(white, [
      [-0.16, 2.42, -0.048],
      [0.16, 2.42, -0.048],
      [0, 2.66, -0.048],
    ]);
  } else {
    for (const [a, h] of [
      [-0.08, 1],
      [0.1, 0.8],
    ]) {
      const b = 2.26;
      plate(
        [0.02, 0.02, 0.02],
        Array.from({ length: 10 }, (_, i): Vec3 => [
          a + 0.035 * Math.cos((i * Math.PI) / 5),
          b + 0.27 * h + 0.035 * Math.sin((i * Math.PI) / 5),
          -0.048,
        ]),
      );
      plate(
        [0.02, 0.02, 0.02],
        [
          [a - 0.03, b + 0.1 * h, -0.048],
          [a + 0.03, b + 0.1 * h, -0.048],
          [a + 0.035, b + 0.23 * h, -0.048],
          [a - 0.035, b + 0.23 * h, -0.048],
        ],
      );
      plate(
        [0.02, 0.02, 0.02],
        [
          [a - 0.07, b - 0.03, -0.048],
          [a - 0.045, b - 0.04, -0.048],
          [a + 0.01, b + 0.12 * h, -0.048],
          [a - 0.03, b + 0.12 * h, -0.048],
        ],
      );
      plate(
        [0.02, 0.02, 0.02],
        [
          [a + 0.05, b - 0.04, -0.048],
          [a + 0.08, b - 0.03, -0.048],
          [a + 0.03, b + 0.12 * h, -0.048],
          [a - 0.01, b + 0.12 * h, -0.048],
        ],
      );
    }
  }
};

/** The cables over the streets, and a paper lantern on one. */
export const cables = (s: Site) => {
  const k = paint(s.out, [0.012, 0.012, 0.013]);
  for (const { a, b, sag, lamp } of CABLES) {
    for (const e of lamp ? [0] : [0, 0.12]) {
      const at = (t: number): Vec3 => [
        a[0] + (b[0] - a[0]) * t,
        a[1] + (b[1] - a[1]) * t - (sag + e) * 4 * t * (1 - t),
        a[2] + (b[2] - a[2]) * t + e,
      ];
      tube(
        k,
        Array.from({ length: 15 }, (_, i) => at(i / 14)),
        0.014,
        4,
      );
      if (lamp) {
        // A string of bulbs, some smashed.
        for (let i = 1; i < 14; i++) {
          const [x, y, z] = at(i / 14);
          const on = i % 4 !== 1 && i !== 10;
          rod(k, [x, y, z], [x, y - 0.1, z], 0.02, 5);
          block(
            paint(s.out, on ? [2, 1.25, 0.45] : [0.2, 0.2, 0.18], on ? LIGHT : LACQUER),
            [x - 0.05, y - 0.22, z - 0.05],
            [x + 0.05, y - 0.1, z + 0.05],
            0.049,
          );
        }
      }
    }
  }
  void ARCH;
  void slab;
};
export type { Dice };
