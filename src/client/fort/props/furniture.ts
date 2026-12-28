// What stands in the fort's rooms and about its yard: cabinets, cast barriers, bunks, desks.
import { TEX } from '../../../shared/types';
import type { Vec3 } from '../../mesh';
import { block as chunk, patch, roundBox, swept, tube } from '../../shape/rounded';
import { lampBox, rod, slab } from '../../yard/kit';
import type { Ink } from '../../yard/kit';
import { chance } from '../stuff';
import type { Stuff } from '../stuff';
import type { Piece } from './piece';

/** A flat rectangle on a face across z, facing `e`. */
const plate = (k: Ink, x0: number, x1: number, y0: number, y1: number, z: number, e: number) => {
  const n: Vec3 = [0, 0, e];
  patch(k, [
    [[x0, y0, z], n, x0, y0],
    [[x1, y0, z], n, x1, y0],
    [[x1, y1, z], n, x1, y1],
    [[x0, y1, z], n, x0, y1],
  ]);
};

/** A steel cabinet with round shoulders: a plinth, doors, slats, a lamp. */
export const machine = (out: number[], s: Stuff, { l, w, h, to, at }: Piece) => {
  const [a, b] = [l / 2, w / 2];
  const [dark, body, door] = [
    s.of('soot', 0.9, TEX.PAINT, to),
    s.of('iron', 0.95, TEX.METAL, to),
    s.of('iron', 1.2, TEX.STEEL, to),
  ];
  chunk(dark, [-a + 0.06, 0, -b + 0.06], [a - 0.06, 0.14, b - 0.06], 0.08, 0.02);
  chunk(body, [-a + 0.01, 0.1, -b + 0.02], [a - 0.01, h, b - 0.02], 0.12, 0.1, 3);
  const n = Math.max(1, Math.round(l / 0.9));
  for (const e of [-1, 1]) {
    for (let i = 0; i < n; i++) {
      const [x0, x1] = [-a + 0.12 + (i * (l - 0.24)) / n, -a + 0.12 + ((i + 1) * (l - 0.24)) / n];
      // The door: its joint dark round it, then its sheet.
      plate(dark, x0 + 0.01, x1 - 0.01, 0.19, h - 0.15, e * (b - 0.016), e);
      plate(door, x0 + 0.03, x1 - 0.03, 0.21, h - 0.17, e * (b - 0.01), e);
      for (let v = 0; v < 4; v++) {
        const y = h * 0.6 + v * 0.07;
        plate(dark, x0 + 0.12, x1 - 0.12, y, y + 0.035, e * (b - 0.004), e);
      }
      tube(
        dark,
        [
          [x0 + 0.1, h * 0.38, e * (b + 0.01)],
          [x0 + 0.1, h * 0.52, e * (b + 0.01)],
        ],
        0.016,
        4,
      );
      const on = chance(at[0], at[1], i + e) < 0.5;
      lampBox(
        out,
        [x1 - 0.14, h * 0.5, e * b - 0.015],
        [x1 - 0.1, h * 0.5 + 0.04, e * b + 0.015],
        on ? [0.2, 1.1, 0.5] : [1.2, 0.35, 0.1],
        to,
      );
    }
  }
};

/** A cast barrier: round ends, its foot spread, its head rolled; two lifting eyes. */
export const block = (_: number[], s: Stuff, { l, w, h, to }: Piece) => {
  const b = w / 2;
  const k = s.of('bunker', 1.1, TEX.CONCRETE, to);
  swept(
    k,
    roundBox(-l / 2, l / 2, -b, b, Math.min(b * 0.9, 0.34), 5),
    [
      [0, 0],
      [0, Math.min(0.2, h * 0.18)],
      [-b * 0.1, Math.min(0.32, h * 0.3)],
      [-b * 0.26, Math.min(0.5, h * 0.44)],
      [-b * 0.3, h - 0.1],
      [-b * 0.36, h - 0.03],
      [-b * 0.52, h],
    ],
    true,
  );
  for (const x of [-l / 4, l / 4]) {
    tube(
      s.of('iron', 0.8, TEX.STEEL, to),
      [0, 1, 2, 3, 4].map((i): Vec3 => {
        const a = (i * Math.PI) / 4;
        return [x + 0.1 * Math.cos(a), h - 0.01 + 0.09 * Math.sin(a), 0];
      }),
      0.02,
      4,
    );
  }
};

/** Two beds one over the other, made, a locker under them. */
export const bunk = (_: number[], s: Stuff, { l, w, h, to, at }: Piece) => {
  const [a, b] = [l / 2, w / 2];
  const iron = s.of('soot', 1.5, TEX.PAINT, to);
  for (const p of [-1, 1]) {
    for (const q of [-1, 1]) {
      rod(iron, [p * (a - 0.05), 0, q * (b - 0.05)], [p * (a - 0.05), h, q * (b - 0.05)], 0.035);
    }
  }
  slab(s.of('olive', 0.8, TEX.PAINT, to), [-a + 0.1, 0, -b + 0.1], [a - 0.1, 0.36, b - 0.1], 0.03);
  for (const [i, y] of [0.4, 1.2].entries()) {
    slab(iron, [-a + 0.03, y, -b + 0.04], [a - 0.03, y + 0.08, b - 0.04], 0.02);
    slab(
      s.of('sack', 1.2, TEX.PAINT, to),
      [-a + 0.06, y + 0.07, -b + 0.07],
      [a - 0.06, y + 0.24, b - 0.07],
      0.06,
    );
    slab(
      s.of('olive', 0.9 + 0.3 * chance(at[0], at[1], i), TEX.PAINT, to),
      [-a + 0.6, y + 0.1, -b + 0.05],
      [a - 0.05, y + 0.27, b - 0.05],
      0.06,
    );
    slab(
      s.of('render', 1.2, TEX.FABRIC, to),
      [-a + 0.1, y + 0.2, -b + 0.2],
      [-a + 0.48, y + 0.32, b - 0.2],
      0.05,
    );
  }
};

/** A closed desk with round corners, papers on it. */
export const table = (_: number[], s: Stuff, { l, w, h, to, at }: Piece) => {
  const [a, b] = [l / 2, w / 2];
  chunk(
    s.of('wood', 0.75, TEX.WOOD, to),
    [-a + 0.08, 0, -b + 0.08],
    [a - 0.08, h - 0.05, b - 0.08],
    0.1,
    0.02,
  );
  swept(
    s.of('wood', 1.1, TEX.WOOD, to),
    roundBox(-a, a, -b, b, 0.14, 3),
    [
      [-0.08, h - 0.075],
      [-0.01, h - 0.06],
      [0, h - 0.03],
      [-0.02, h],
    ],
    true,
  );
  const n = Math.max(1, Math.round(l / 0.8));
  for (let i = 0; i < n; i++) {
    const x = -a + ((i + 0.5) * l) / n;
    for (const e of [-1, 1]) {
      const d = l / n / 2 - 0.14;
      plate(s.of('soot', 1.2, TEX.PAINT, to), x - d, x + d, 0.16, h - 0.2, e * (b - 0.076), e);
      plate(
        s.of('wood', 0.95, TEX.WOOD, to),
        x - d + 0.02,
        x + d - 0.02,
        0.18,
        h - 0.22,
        e * (b - 0.07),
        e,
      );
    }
    const z = (chance(at[0], at[1], i) - 0.5) * (w - 0.5);
    slab(
      s.of('render', 1.2, TEX.CONCRETE, to),
      [x - 0.16, h - 0.005, z - 0.12],
      [x + 0.14, h + 0.012, z + 0.12],
      0.004,
    );
  }
};
