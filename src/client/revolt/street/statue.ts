// The marshal the revolt pulled off his drum: bronze gone green, twice a man's size. His boots are still up there;
// he lies on his back beside the basin, his head rolled away. In its own frame a figure stands on 0 and looks along -z.
import type { Vec3 } from '../../mesh';
import { block, ring, swept, tube } from '../../shape/rounded';
import { sheet } from '../../shape/sheet';
import { rod } from '../../yard/kit';
import type { Ink } from '../../yard/kit';
import { LACQUER, blend, clamp01, mottle, paint } from '../kit';
import type { Dye, Rgb, Site, To } from '../kit';
import { drape } from '../props';
import { limb } from '../shops/stuff';

const BRONZE: Rgb = [0.3, 0.19, 0.085];
const GREEN: Rgb = [0.15, 0.3, 0.235];
/** Rubbed bright where it stands out, green where the rain stays. */
export const bronze: Dye = (p, n) => {
  const t = clamp01(mottle(p, 0.4, 41) * 1.7 - 0.35 + 0.3 * Math.abs(n[1]));
  const k = 0.75 + 0.5 * mottle(p, 0.09, 43);
  const c = blend(BRONZE, GREEN, t);
  return [c[0] * k, c[1] * k, c[2] * k];
};

const metal = (s: Site, to: To): Ink => paint(s.out, bronze, LACQUER, to);

/** His boots to the ankle's break, and the iron that held him. */
export const boots = (s: Site, to: To) => {
  const k = metal(s, to);
  const iron = paint(s.out, [0.16, 0.07, 0.035], undefined, to);
  for (const e of [-1, 1]) {
    const x = e * 0.27;
    // The foot, then the shaft up to where it tore.
    limb(
      k,
      [-0.62, -0.58, -0.42, -0.2, 0.06, 0.2, 0.25].map((z): Vec3 => [x, 0.12, z]),
      [
        [0.02, 0],
        [0.09, 0],
        [0.13, 0],
        [0.125, 0],
        [0.13, 0],
        [0.1, 0],
        [0.02, 0],
      ],
      4,
    );
    const foot = [-0.64, -0.6, -0.48, -0.3, -0.1, 0.08, 0.2, 0.25];
    const wide = [0.01, 0.08, 0.13, 0.135, 0.12, 0.125, 0.09, 0.01];
    const high = [0.05, 0.13, 0.19, 0.24, 0.3, 0.3, 0.28, 0.1];
    sheet(
      k,
      foot.length - 1,
      12,
      (i, j) => {
        const a = (Math.PI * j) / 12;
        return [x - wide[i] * Math.cos(a), high[i] * Math.sin(a) ** 0.7, foot[i]];
      },
      { flip: true },
    );
    const n = 18;
    sheet(
      k,
      n,
      5,
      (i, j) => {
        const a = (2 * Math.PI * i) / n;
        const y = 0.16 + [0, 0.1, 0.22, 0.32, 0.4, 0.5][j];
        const torn = j === 5 ? 0.13 * Math.sin(i * 2.9) + 0.06 * Math.sin(i * 7.1) : 0;
        const r = [0.14, 0.125, 0.12, 0.13, 0.14, 0.145][j];
        return [x + r * Math.cos(a), y + torn, r * Math.sin(a)];
      },
      { flip: true },
    );
    sheet(paint(s.out, [0.01, 0.009, 0.008], undefined, to), n, 1, (i, j) => {
      const a = (2 * Math.PI * i) / n;
      return [x + 0.125 * Math.cos(a), 0.3 + 0.24 * j, 0.125 * Math.sin(a)];
    });
    for (const o of [-0.05, 0.06]) {
      tube(
        iron,
        [
          [x + o, 0.3, 0],
          [x + o, 0.72, 0.02],
          [x + o * 2.4, 0.95, -0.05 - o],
        ],
        0.014,
        5,
      );
    }
  }
  swept(metal(s, to), ring(0, -0.12, 0.72, 28), [
    [0.05, 0],
    [0.05, 0.04],
    [0, 0.07],
    [-0.7, 0.075],
  ]);
};

/** His head in its cap, at twice a man's. */
export const head = (s: Site, to: To) => {
  const k = metal(s, to);
  const n = 20;
  // The skull, the jaw brought forward.
  sheet(k, 12, n, (i, j) => {
    const t = (Math.PI * i) / 12;
    const a = (2 * Math.PI * j) / n;
    const [c, q] = [Math.cos(t), Math.sin(t)];
    const jaw = 1 - 0.2 * clamp01(c) * 1.1;
    const nose = Math.exp(-(((a - 1.5 * Math.PI) / 0.2) ** 2) - ((c - 0.12) / 0.24) ** 2) * 0.07;
    return [
      0.235 * q * jaw * Math.cos(a),
      0.34 - 0.34 * c,
      Math.sin(a) * (0.27 * q * (Math.sin(a) < 0 ? 1 - 0.1 * clamp01(c) : 1) + nose),
    ];
  });
  // Brows, a moustache, ears.
  for (const e of [-1, 1]) {
    tube(
      k,
      [
        [e * 0.03, 0.41, -0.25],
        [e * 0.1, 0.43, -0.245],
        [e * 0.17, 0.4, -0.2],
      ],
      0.022,
      6,
    );
    tube(
      k,
      [
        [0, 0.235, -0.285],
        [e * 0.07, 0.225, -0.27],
        [e * 0.15, 0.24, -0.22],
        [e * 0.18, 0.275, -0.19],
      ],
      0.026,
      7,
    );
    block({ ...k }, [e * 0.235 - 0.025, 0.28, -0.05], [e * 0.235 + 0.025, 0.42, 0.05], 0.022);
  }
  rod(k, [0, 0.02, 0.04], [0, -0.16, 0.05], 0.13, 14, 0.15);
  // The cap: its band, its crown swept up in front, its peak.
  const cap = ring(0, 0, 0.25, 24).map(([x, z, a, b]) => [x, z * 1.1, a, b] as const);
  swept(k, cap, [
    [0.005, 0.44],
    [0.012, 0.56],
    [0.06, 0.6],
    [0.11, 0.66],
    [0.07, 0.7],
    [-0.1, 0.72],
    [-0.24, 0.725],
  ]);
  drape(k, 14, 3, (u, v) => {
    const q = (1 + 14 * u) / 16;
    const a = Math.PI + Math.PI * q;
    const r = 1 + 0.42 * v * Math.sin(Math.PI * q);
    return [0.25 * r * Math.cos(a), 0.47 - 0.05 * v ** 2, 0.275 * r * Math.sin(a)];
  });
  rod(k, [0, 0.62, -0.33], [0, 0.63, -0.36], 0.05, 8);
};

/** The forearm that broke off, along -z, a finger still pointing. */
export const forearm = (s: Site, to: To) => {
  const k = metal(s, to);
  // A limb's sections lie level: it is built upright and laid down.
  const down: Ink = { ...k, to: ([x, y, z]) => to([x, z, 0.42 - y]) };
  limb(
    down,
    [0, 0.02, 0.2, 0.42, 0.5, 0.52, 0.56, 0.62, 0.72, 0.8, 0.84].map((y): Vec3 => [0, y, 0]),
    [
      [0.06, 0.06],
      [0.085, 0.09],
      [0.095, 0.1],
      [0.085, 0.09],
      [0.085, 0.09],
      [0.115, 0.12],
      [0.115, 0.12],
      [0.075, 0.065],
      [0.1, 0.06],
      [0.095, 0.055],
      [0.04, 0.03],
    ],
    12,
  );
  tube(
    down,
    [
      [-0.06, 0.8, 0],
      [-0.065, 0.95, -0.01],
      [-0.06, 1.06, 0],
    ],
    0.027,
    7,
  );
  for (const x of [-0.005, 0.045, 0.09]) {
    tube(
      down,
      [
        [x, 0.8, 0],
        [x, 0.9, 0.02],
        [x, 0.89, 0.08],
        [x, 0.81, 0.09],
      ],
      0.026,
      7,
    );
  }
  tube(
    down,
    [
      [-0.08, 0.66, 0.02],
      [-0.13, 0.74, 0.05],
      [-0.1, 0.83, 0.07],
    ],
    0.03,
    7,
  );
};

/** The rest of him, from the torn ankles to the collar: a greatcoat to the calves, one arm broken off at the elbow. */
export const body = (s: Site, to: To) => {
  const k = metal(s, to);
  for (const e of [-1, 1]) {
    limb(
      k,
      [0.42, 0.5, 0.75, 1.1].map((y): Vec3 => [e * 0.27, y, 0]),
      [
        [0.13, 0.13],
        [0.14, 0.14],
        [0.17, 0.18],
        [0.19, 0.2],
      ],
      12,
    );
  }
  // The coat: its skirts fold round him, open on the front.
  const rows = [0.68, 0.72, 0.95, 1.3, 1.62, 1.8, 1.95, 2.3, 2.6, 2.78, 2.9, 2.98];
  const wide = [0.56, 0.575, 0.54, 0.47, 0.4, 0.375, 0.385, 0.46, 0.49, 0.44, 0.26, 0.15];
  const deep = [0.4, 0.41, 0.37, 0.32, 0.28, 0.26, 0.27, 0.31, 0.3, 0.25, 0.17, 0.13];
  const n = 44;
  sheet(k, rows.length - 1, n, (i, j) => {
    const a = (2 * Math.PI * j) / n;
    const skirt = clamp01((1.8 - rows[i]) / 1.1);
    const f = 1 + skirt * (0.07 * Math.sin(a * 9 + 1) + 0.03 * Math.sin(a * 5));
    return [
      wide[i] * f * Math.cos(a),
      rows[i] + 0.02 * skirt * Math.sin(a * 7),
      deep[i] * f * Math.sin(a),
    ];
  });
  // Its lapels, its belt and buckle, two rows of buttons, medals, the collar.
  tube(
    k,
    [
      [0.03, 0.75, -0.44],
      [0.03, 1.3, -0.35],
      [0.03, 1.8, -0.285],
      [0.12, 2.3, -0.325],
      [0.2, 2.72, -0.25],
    ],
    0.022,
    6,
  );
  const plan = ring(0, 0, 1, 30).map(([x, z, a, b]) => [x * 0.385, z * 0.27, a, b] as const);
  swept(k, plan, [
    [0.005, 1.74],
    [0.03, 1.76],
    [0.03, 1.88],
    [0.005, 1.9],
  ]);
  block(k, [-0.07, 1.75, -0.33], [0.07, 1.89, -0.28], 0.02);
  for (let i = 0; i < 5; i++) {
    for (const x of [-0.06, 0.17]) {
      rod(
        k,
        [x, 1.99 + i * 0.13, -0.3 - 0.015 * i],
        [x, 1.99 + i * 0.13, -0.335 - 0.005 * i],
        0.022,
        8,
      );
    }
  }
  for (let i = 0; i < 4; i++) {
    const x = -0.15 - i * 0.065;
    rod(k, [x, 2.44, -0.28], [x, 2.44, -0.315], 0.03, 9);
    rod(k, [x, 2.5, -0.27], [x, 2.47, -0.3], 0.014, 5);
  }
  swept(k, ring(0, 0, 0.15, 18), [
    [0.03, 2.92],
    [0.05, 3],
    [0.03, 3.12],
    [-0.01, 3.1],
  ]);
  for (const e of [-1, 1]) {
    block(k, [e * 0.4 - 0.13, 2.68, -0.14], [e * 0.4 + 0.13, 2.79, 0.14], 0.06);
    for (let i = 0; i < 7; i++) {
      const z = -0.13 + i * 0.043;
      rod(k, [e * 0.53, 2.72, z], [e * 0.545, 2.6, z], 0.014, 5);
    }
  }
  // An arm along him, its glove on the sabre's hilt; the other torn off under the elbow.
  limb(
    k,
    [
      [0.48, 2.7, 0],
      [0.56, 2.45, 0.02],
      [0.6, 2.15, 0],
      [0.57, 1.9, -0.08],
      [0.5, 1.72, -0.16],
      [0.47, 1.62, -0.18],
      [0.45, 1.52, -0.17],
    ],
    [
      [0.13, 0.15],
      [0.125, 0.135],
      [0.1, 0.11],
      [0.085, 0.09],
      [0.1, 0.1],
      [0.07, 0.08],
      [0.03, 0.04],
    ],
    12,
  );
  limb(
    k,
    [
      [-0.48, 2.7, 0],
      [-0.58, 2.5, -0.06],
      [-0.63, 2.28, -0.18],
      [-0.64, 2.2, -0.24],
    ],
    [
      [0.13, 0.15],
      [0.125, 0.135],
      [0.1, 0.11],
      [0.075, 0.085],
    ],
    12,
  );
  tube(
    k,
    [
      [0.47, 1.74, -0.2],
      [0.55, 1.3, -0.02],
      [0.6, 0.95, 0.12],
      [0.62, 0.72, 0.24],
    ],
    0.032,
    8,
  );
  // The ropes they pulled him down with.
  const rope = paint(s.out, [0.3, 0.24, 0.15], undefined, to);
  for (const y of [2.52, 2.57]) {
    tube(
      rope,
      Array.from({ length: 25 }, (_, i): Vec3 => {
        const a = (i * Math.PI) / 12;
        return [0.5 * Math.cos(a), y + 0.05 * Math.sin(a), 0.33 * Math.sin(a)];
      }),
      0.022,
      6,
    );
  }
};
