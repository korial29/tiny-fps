// The Dreadnought's trunk: its hull and the plates that stay on it, and the hip block it turns on.
import type { Vec3 } from '../mesh';
import { armour, hideOf, hull, layOn } from './barrel';
import type { Hide } from './barrel';
import { bar, bolts, drum, hose } from './forge';
import type { Outline } from './forge';
import { by, sized } from './bench';
import type { Build } from './bench';
import { JOINT as J } from './data/joints';
import { CROTCH, HULL, PELVIS, PLATES } from './data/hull';
import { COBALT, GUNMETAL, IRON, SLATE, RUBBER, STEEL } from './data/paint';
import { coat, metal } from './paint';
import { hazard } from './marks';

const skin = hideOf(HULL);
export const flip = (q: Outline): Outline => q.map(([a, t]) => [-a, t] as const).reverse();
const middle = (q: Outline) => [0, 1].map(k => q.reduce((s, p) => s + p[k], 0) / q.length);

/** Bolts at the corners of the plate `q`, in from them. */
export const studs = (
  out: number[],
  hide: Hide,
  q: Outline,
  thick: number,
  ink: ReturnType<typeof metal>,
) => {
  const [a, t] = middle(q);
  for (const [x, y] of q) {
    bolts(out, layOn(hide, a + (x - a) * 0.87, t + (y - t) * 0.8), [[0, 0]], 0.017, thick, ink);
  }
};

export const trunk: Build = b => {
  const o = b.on(J.HULL);
  hull(o, HULL, by(b, 11, 20, 34), by(b, 5, 8, 16), metal(IRON, b));
  for (const { at, thick, mirror, dark } of PLATES) {
    for (const q of mirror ? [at, flip(at)] : [at]) {
      armour(o, skin, q, sized(b, thick), coat(dark ? SLATE : COBALT, b, dark ? 4 : 1));
      if (b.q > 1) {
        studs(o, skin, q, thick, metal(STEEL, b));
      }
    }
  }
  // The deck round its neck, the sockets of the shoulders.
  for (const s of [1, -1]) {
    if (b.q) {
      drum(
        o,
        [s * 0.8, 2.84, 0.05],
        [s, 0, 0],
        [
          [0.36, 0],
          [0.36, 0.1],
          [0.32, 0.14],
          [0.27, 0.14],
          [0.24, 0.08],
        ],
        by(b, 8, 14, 22),
        metal(GUNMETAL, b, true),
        [0, 1],
      );
    }
    // A roll bar beside the head, the bracket of the rack.
    bar(
      o,
      [s * 0.36, 3.2, -0.6],
      [0, 0.35, 0.94],
      [0, 1, 0],
      [
        [0.05, 0.08, 0],
        [0.06, 0.12, 0.05],
        [0.06, 0.12, 0.5],
        [0.04, 0.06, 0.6],
      ],
      0.03,
      coat(SLATE, b, 3),
    );
    drum(
      o,
      [s * 0.56, 3.36, 0.12],
      [s, 0, 0],
      [
        [0.1, 0],
        [0.1, 0.32],
      ],
      by(b, 8, 12, 18),
      metal(STEEL, b, true),
    );
    if (b.q) {
      hazard(o, layOn(skin, s * 89, 2.31), 0.66, 0.1, 6, 0.08, b);
      const hoses: Vec3[][] = [
        [
          [s * 0.3, 2.06, -0.62],
          [s * 0.42, 1.93, -0.52],
          [s * 0.6, 1.95, -0.25],
          [s * 0.66, 2.06, 0.1],
        ],
        [
          [s * 0.52, 3.3, 0.44],
          [s * 0.62, 3.36, 0.62],
          [s * 0.6, 3.2, 0.78],
          [s * 0.42, 3, 0.86],
        ],
        [
          [s * 0.44, 3.34, 0.42],
          [s * 0.5, 3.4, 0.62],
          [s * 0.46, 3.22, 0.82],
          [s * 0.3, 3.04, 0.9],
        ],
      ];
      hoses.forEach((p, i) =>
        hose(
          o,
          p,
          i ? 0.035 : 0.045,
          by(b, 4, 6, 9),
          by(b, 6, 10, 26),
          metal(RUBBER, b),
          b.q > 1 ? 1 : 0,
        ),
      );
    }
  }
  // Under the prow, the lens's cowl; the same behind.
  for (const s of [-1, 1]) {
    bar(
      o,
      [0, 1.96, s * 0.5 + 0.02],
      [0, 0, s],
      [0, 1, 0],
      [
        [0.2, 0.09, 0],
        [0.19, 0.09, 0.22],
        [0.13, 0.075, 0.3],
      ],
      0.04,
      metal(GUNMETAL, b, true),
      [0, 1],
    );
    drum(
      o,
      [0, 1.95, s * 0.78],
      [0, 0, s],
      [
        [0.075, 0],
        [0.075, 0.05],
        [0.055, 0.05],
        [0.05, 0.03],
      ],
      by(b, 8, 12, 20),
      metal(STEEL, b, true),
    );
  }
};

export const pelvis: Build = b => {
  const o = b.on(J.PELVIS);
  hull(o, PELVIS, by(b, 9, 16, 26), by(b, 3, 5, 9), metal(IRON, b));
  armour(o, hideOf(PELVIS), CROTCH, sized(b, 0.07), coat(COBALT, b, 6));
  armour(
    o,
    hideOf(PELVIS),
    CROTCH.map(([a, t]) => [a + 180, t] as const),
    sized(b, 0.07),
    coat(SLATE, b, 6),
  );
  // The turret ring, toothed, and the axle through both hips.
  drum(
    o,
    [0, 1.76, 0.05],
    [0, 1, 0],
    [
      [0.44, 0],
      [0.47, 0.02],
      [0.47, 0.07],
      [0.42, 0.09],
      [0.42, 0.13],
    ],
    by(b, 10, 22, 36),
    metal(GUNMETAL, b, true),
  );
  drum(
    o,
    [-0.56, 1.58, 0.02],
    [1, 0, 0],
    [
      [0.16, 0],
      [0.16, 1.12],
    ],
    by(b, 8, 16, 24),
    metal(STEEL, b, true),
  );
  if (b.q > 1) {
    for (let i = 0; i < 28; i++) {
      const a = (i / 28) * 2 * Math.PI;
      const d: Vec3 = [Math.sin(a), 0, Math.cos(a)];
      bar(
        o,
        [d[0] * 0.45, 1.805, 0.05 + d[2] * 0.45],
        d,
        [0, 1, 0],
        [
          [0.025, 0.022, 0],
          [0.016, 0.018, 0.045],
        ],
        0.004,
        metal(STEEL, b),
        [0, 1],
      );
    }
  }
  if (b.q) {
    hazard(o, layOn(hideOf(PELVIS), 0, 1.68), 0.44, 0.07, 4, 0.074, b);
  }
};
