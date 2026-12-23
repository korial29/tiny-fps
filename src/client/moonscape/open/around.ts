// What stands round the open Tranquility's site, drawn only and out of reach: the base behind each
// flag, two domes on their footings and a module between, dishes on the plain, the far ranges. The two
// ends are each other's half turn.
import { GROUND } from '../../../shared/gen/open/moon/data';
import { STRIDE, place, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { cut, taper } from '../../open/kit';
import { grid } from '../../shape/grid';
import { rod } from '../../shape/lathe';
import { tone } from '../../seraph/mesh';
import { C } from '../constants';
import { DISH, mast } from '../props';
import { ranges } from '../ranges';
import { COPING, DOMES, HULL, LAMP, ORANGE, STEEL, WINDOW } from './data';
import { under } from './ground';
import type { Field } from '../../open/field';

const TAU = 2 * Math.PI;

/** A dome: a drum with lit windows, a shell in ribs and rings over it, a lamp at its top. Its foot at `y`, its floor at `floor`. */
const dome = (o: number[], x: number, z: number, r: number, y: number, floor: number) => {
  const N = 32;
  const rise = 0.72 * r;
  const drum = 2.6;
  const on = (a: number, s: number, h: number): Vec3 => [
    x + Math.cos(a) * s,
    h,
    z + Math.sin(a) * s,
  ];
  // The footing down to the plain, then the drum.
  grid(o, 2, N, (i, j) => {
    const a = (j / N) * TAU;
    const [s, h] = [
      [r + 3.5, y],
      [r + 1.2, floor - 0.6],
      [r + 0.4, floor + 0.2],
    ][i];
    return [on(a, s, h), [Math.cos(a), 0.3, Math.sin(a)], tone(STEEL, 0.8)];
  });
  grid(o, 1, N, (i, j) => {
    const a = (j / N) * TAU;
    return [on(a, r, floor + drum * i), [Math.cos(a), 0, Math.sin(a)], tone(HULL, 0.82)];
  });
  for (let j = 0; j < N; j++) {
    const [a, b] = [(j + 0.22) / N, (j + 0.78) / N].map(v => v * TAU);
    const m = (a + b) / 2;
    const glow = j % 7 === 3 ? LAMP : WINDOW;
    grid(
      o,
      1,
      1,
      (i, k) => [
        on(k ? b : a, r + 0.06, floor + 0.9 + 0.9 * i),
        [Math.cos(m), 0, Math.sin(m)],
        glow,
      ],
      -2,
    );
  }
  const shell = (
    s: number,
    rows: number,
    from: number,
    to: number,
    a0: number,
    a1: number,
    n: number,
    rgb: number[],
  ) =>
    grid(o, rows, n, (i, j) => {
      const e = (from + ((to - from) * i) / rows) * (Math.PI / 2);
      const a = a0 + ((a1 - a0) * j) / n;
      const [c, u] = [Math.cos(e), Math.sin(e)];
      return [
        on(a, r * s * c, floor + drum + rise * s * u),
        unit([Math.cos(a) * c, u * 1.25, Math.sin(a) * c]),
        rgb,
      ];
    });
  shell(1, 8, 0, 1, 0, TAU, N, HULL);
  for (let j = 0; j < 8; j++) {
    const a = ((j + 0.5) / 8) * TAU;
    shell(1.012, 8, 0, 0.94, a - 0.03, a + 0.03, 1, tone(HULL, 0.55));
  }
  shell(1.014, 1, 0.42, 0.46, 0, TAU, N, tone(HULL, 0.55));
  shell(1.02, 1, 0, 0.07, 0, TAU, N, ORANGE);
  shell(1.03, 1, 0.9, 1, 0, TAU, N, COPING);
  mast(o, x, z, floor + drum + rise, 1.6, [1.6, 0.25, 0.12]);
};

/** Red's end into `o`: its domes, the tube between them, the masts. */
const base = (o: number[], f: Field) => {
  const mid = f.w / 2;
  const floor = GROUND - 4;
  const at = DOMES.map(([u, out]): [number, number] => [mid + u, f.l + out]);
  DOMES.forEach(([, , r], i) => {
    const [x, z] = at[i];
    dome(o, x, z, r, GROUND + under(f, x, z) - 2, floor);
  });
  // The tube: a hull with rings, on trestles.
  const [[x0, z0], [x1, z1]] = at;
  const y = floor + 2;
  const a: Vec3 = [x0, y, z0];
  const to = unit([x1 - x0, 0, z1 - z0]);
  const side: Vec3 = [-to[2], 0, to[0]];
  const R = 2;
  const long = Math.hypot(x1 - x0, z1 - z0);
  const ringed = (s0: number, s1: number, r: number, rgb: number[]) =>
    grid(o, 1, 14, (i, j) => {
      const t = (j / 14) * TAU;
      const [c, u] = [Math.cos(t), Math.sin(t)];
      const s = i ? s1 : s0;
      return [
        [a[0] + to[0] * s + side[0] * c * r, y + u * r, a[2] + to[2] * s + side[2] * c * r],
        [side[0] * c, u, side[2] * c],
        rgb,
      ];
    });
  ringed(0, long, R, HULL);
  for (let s = DOMES[0][2] + 2; s < long - DOMES[1][2]; s += 3.4) {
    ringed(s - 0.2, s + 0.2, R * 1.05, tone(HULL, 0.55));
    const [x, z] = [a[0] + to[0] * s, a[2] + to[2] * s];
    const foot = GROUND + under(f, x, z);
    taper(
      o,
      [x - 0.9, z - 0.9, x + 0.9, z + 0.9],
      foot - 1,
      [x - 0.3, z - 0.3, x + 0.3, z + 0.3],
      y - R + 0.2,
      STEEL,
      -1,
      false,
    );
  }
  // Masts past the corners, lit over the plain.
  for (const [u, out] of [
    [-0.42 * f.w, 12],
    [0.42 * f.w, 12],
  ]) {
    const [x, z] = [mid + u, f.l + out];
    mast(o, x, z, GROUND + under(f, x, z) - 0.3, 17);
  }
};

/** A dish on the plain, on its tower, looking up at the Earth. */
const ear = (o: number[], f: Field, x: number, z: number, k: number) => {
  const y = GROUND + under(f, x, z) - 0.5;
  for (const [u, v] of [
    [-2, -2],
    [2, -2],
    [2, 2],
    [-2, 2],
  ]) {
    rod(o, 0, [x + u, y, z + v], [x + u * 0.25, y + 9, z + v * 0.25], [0.7, 0, 0.7], 0.16, STEEL);
  }
  cut(o, [x - 1, y + 8.6, z - 1], [x + 1, y + 10, z + 1], HULL, -1, 0.15);
  const to = unit([0.3, 0.75, -0.6]);
  const side = unit([to[2], 0, -to[0]]);
  const up: Vec3 = [
    side[1] * to[2] - side[2] * to[1],
    side[2] * to[0] - side[0] * to[2],
    side[0] * to[1] - side[1] * to[0],
  ];
  place(o, DISH, [x, y + 11, z], [side, up, to], [0, 0, 0], k);
};

/** All of it into `o`, the ranges lit by the sun `sun`. */
export const around = (o: number[], f: Field, sun: Vec3) => {
  const from = o.length;
  base(o, f);
  ear(o, f, -38, f.l * 0.3, 2.6);
  ear(o, f, -52, f.l * 0.3 + 26, 2);
  // Blue's end: the half turn.
  const n = o.length;
  for (let i = from; i < n; i += STRIDE) {
    const v = o.slice(i, i + STRIDE);
    [v[0], v[2], v[3], v[5]] = [f.w - v[0], f.l - v[2], -v[3], -v[5]];
    o.push(...v);
  }
  // The hand-made map's ranges, round this one's middle.
  const r = o.length;
  ranges(o, unit(sun));
  for (let i = r; i < o.length; i += STRIDE) {
    o[i] += f.w / 2 - C[0];
    o[i + 2] += f.l / 2 - C[2];
  }
};
