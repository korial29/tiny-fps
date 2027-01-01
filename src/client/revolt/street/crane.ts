// The tower crane over the site, its mast and jib in lattice, its cab lit, a load of tubes left in the air; and the
// builders' hoist. Shared/revolt/data.ts's CRANE and HOIST.
import { CRANE, HOIST } from '../../../shared/revolt/site';
import type { Vec3 } from '../../mesh';
import { block, roundBox, swept, tube } from '../../shape/rounded';
import { facet, rod, slab } from '../../yard/kit';
import type { Ink } from '../../yard/kit';
import { CHROME, LACQUER, LIGHT, paint } from '../kit';
import type { Rgb, Site } from '../kit';
import { worn } from '../shops/front';

const YELLOW: Rgb = [1.15, 0.72, 0.08];

/** Four chords from `a` to `b` along one axis, a zigzag on each side. `w` and `h` are the halves of its section. */
const lattice = (
  s: Site,
  k: Ink,
  axis: 0 | 1,
  from: Vec3,
  to: number,
  w: number,
  h: number,
  step: number,
  r: number,
) => {
  const l = to - from[axis];
  const n = Math.max(2, Math.round(l / (s.coarse ? step * 2 : step)));
  const at = (t: number, p: number, q: number): Vec3 =>
    axis
      ? [from[0] + p * w, from[1] + l * t, from[2] + q * h]
      : [from[0] + l * t, from[1] + q * h, from[2] + p * w];
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ] as const;
  const sides = s.coarse ? 4 : 6;
  for (const [p, q] of corners) {
    rod(k, at(0, p, q), at(1, p, q), r, sides);
  }
  for (let i = 0; i < n; i++) {
    corners.forEach(([p, q], j) => {
      const [u, v] = corners[(j + 1) % 4];
      const [a, b] =
        (i + j) % 2
          ? [at(i / n, p, q), at((i + 1) / n, u, v)]
          : [at(i / n, u, v), at((i + 1) / n, p, q)];
      rod(k, a, b, r * 0.5, s.coarse ? 3 : 4);
      if (!s.coarse) {
        rod(k, at(i / n, p, q), at(i / n, u, v), r * 0.5, 4);
      }
    });
  }
};

export const crane = (s: Site) => {
  const k = paint(s.out, worn(YELLOW, 2));
  const iron = paint(s.out, [0.1, 0.1, 0.1], CHROME);
  const [mast, jib, apex, cab, weight, line, load] = CRANE;
  const mid = ([x0, x1, , , z0, z1]: (typeof CRANE)[number]) => [(x0 + x1) / 2, (z0 + z1) / 2];
  const [mx, mz] = mid(mast);
  // Its foot in concrete, its mast, a ladder inside it, a collar where it turns.
  block(
    paint(s.out, worn([0.3, 0.3, 0.29], 4)),
    [mast[0], 0, mast[4]],
    [mast[1], 0.55, mast[5]],
    0.15,
  );
  lattice(s, k, 1, [mx, 0.5, mz], mast[3] - 0.8, 0.66, 0.66, 1.35, 0.075);
  if (!s.coarse) {
    for (const x of [-0.18, 0.18]) {
      rod(iron, [mx + x, 0.6, mz + 0.3], [mx + x, mast[3] - 1, mz + 0.3], 0.02, 4);
    }
    for (let y = 0.9; y < mast[3] - 1; y += 0.34) {
      rod(iron, [mx - 0.18, y, mz + 0.3], [mx + 0.18, y, mz + 0.3], 0.013, 3);
    }
  }
  const ring = (x: number, z: number, r: number) =>
    Array.from({ length: 21 }, (_, i) => {
      const a = (i * Math.PI) / 10;
      return [x + r * Math.cos(a), z + r * Math.sin(a), Math.cos(a), Math.sin(a)] as const;
    });
  swept(
    iron,
    ring(mx, mz, 0.95),
    [
      [-0.2, mast[3] - 0.85],
      [0, mast[3] - 0.75],
      [0, mast[3] - 0.45],
      [-0.1, mast[3] - 0.35],
      [-0.1, mast[3]],
    ],
    true,
  );
  // The jib over the quarter, its counter-jib behind.
  const jz = mid(jib)[1];
  lattice(s, k, 0, [jib[0] + 0.1, 24.5, jz], jib[1] - 0.1, 0.42, 0.42, 1.15, 0.055);
  // Lamps along it, warm: the red ones are the relays'.
  for (let x = jib[0] + 1; x < jib[1]; x += 4.1) {
    rod(iron, [x, 24.1, jz], [x, 23.95, jz], 0.05, 6);
    rod(paint(s.out, [1.7, 1.25, 0.65], LIGHT), [x, 23.95, jz], [x, 23.82, jz], 0.07, 7);
  }
  // The apex, and its ties.
  const top: Vec3 = [mx, apex[3], mz];
  for (const e of [-1, 1]) {
    for (const g of [-1, 1]) {
      rod(k, [mx + e * 0.75, apex[2] - 0.1, mz + g * 0.6], top, 0.065, 6);
    }
    for (const y of [25.8, 26.7]) {
      const t = (y - 25) / 3;
      const o = 0.75 * (1 - t);
      rod(k, [mx - o, y, mz + e * o * 0.8], [mx + o, y, mz + e * o * 0.8], 0.03, 4);
    }
  }
  for (const x of [jib[0] + 3, jib[0] + 13, jib[1] - 0.5]) {
    for (const e of [-1, 1]) {
      rod(iron, [top[0], top[1] - 0.05, top[2]], [x, 24.95, jz + e * 0.3], 0.022, 4);
    }
  }
  // The cab: round shoulders, its panes, a lamp left on in it.
  const [c0, c1, c2, c3, c4, c5] = cab;
  block(k, [c0 + 0.1, c2, c4 + 0.1], [c1, c2 + 0.75, c5 - 0.1], 0.2);
  block(k, [c0 + 0.1, c3 - 0.25, c4 + 0.1], [c1, c3, c5 - 0.1], 0.2);
  block(
    paint(s.out, [0.5, 0.36, 0.17], LIGHT),
    [c0 + 0.16, c2 + 0.7, c4 + 0.16],
    [c1 - 0.06, c3 - 0.2, c5 - 0.16],
    0.16,
  );
  for (const [x, z] of [
    [c0 + 0.2, c4 + 0.2],
    [c0 + 0.2, c5 - 0.2],
    [c0 + 1.1, c4 + 0.14],
    [c0 + 1.1, c5 - 0.14],
    [c0 + 0.15, (c4 + c5) / 2],
  ]) {
    rod(iron, [x, c2 + 0.7, z], [x, c3 - 0.2, z], 0.045, 6);
  }
  // Its weights, slabs hung in a row.
  for (let i = 0; i < 4; i++) {
    const x = weight[0] + 0.05 + i * 0.58;
    block(
      paint(s.out, worn([0.28, 0.28, 0.27], i + 5)),
      [x, weight[2], weight[4] + 0.1],
      [x + 0.52, weight[3], weight[5] - 0.1],
      0.08,
    );
  }
  // The hook's ropes, its block, and the tubes that hang there since the night began.
  const [lx, lz] = mid(line);
  for (const o of [-0.1, 0.1]) {
    rod(iron, [lx + o, 24.1, lz], [lx + o, 16.1, lz], 0.016, 4);
  }
  block(k, [lx - 0.5, 23.7, lz - 0.4], [lx + 0.5, 24.05, lz + 0.4], 0.1);
  block(k, [lx - 0.24, 15.75, lz - 0.13], [lx + 0.24, 16.3, lz + 0.13], 0.11);
  const [p0, p1, , h, q0, q1] = load;
  const tz = mid(load)[1];
  for (const x of [p0 + 0.45, p1 - 0.45]) {
    for (const z of [q0 + 0.1, q1 - 0.1]) {
      rod(iron, [lx, 15.8, lz], [x, h - 0.3, z], 0.018, 4);
    }
  }
  const steel = paint(s.out, worn([0.34, 0.33, 0.31], 9), CHROME);
  for (const [n, y] of [
    [5, 14.15],
    [4, 14.42],
    [3, 14.69],
  ]) {
    for (let i = 0; i < n; i++) {
      const z = tz + (i - (n - 1) / 2) * 0.285;
      pipe(s, steel, [p0 + 0.03 * ((i * 7) % 4), y, z], p1 - 0.03 * ((i * 5) % 4), 0.135);
    }
  }
};

/** A tube open at both ends, along x. */
export const pipe = (s: Site, k: Ink, [x, y, z]: Vec3, to: number, r: number) => {
  const sides = s.coarse ? 6 : 12;
  rod(k, [x, y, z], [to, y, z], r, sides);
  const dark = paint(s.out, [0.012, 0.012, 0.012]);
  for (const [a, o] of [
    [x, -1],
    [to, 1],
  ]) {
    facet(
      dark,
      Array.from({ length: sides }, (_, i): Vec3 => [
        a + o * 0.004,
        y + r * 0.84 * Math.cos((2 * Math.PI * i) / sides),
        z + r * 0.84 * Math.sin((2 * Math.PI * i) / sides),
      ]),
      [a - o, y, z],
    );
  }
};

/** The hoist: its mast up the floors, its rack, its cage of mesh at the foot, its door half up. */
export const hoist = (s: Site) => {
  const k = paint(s.out, worn([0.5, 0.12, 0.04], 6), LACQUER);
  const iron = paint(s.out, [0.13, 0.13, 0.14], CHROME);
  const [mast, cage] = HOIST;
  const [x, z] = [(mast[0] + mast[1]) / 2, (mast[4] + mast[5]) / 2];
  lattice(s, k, 1, [x, 0, z], mast[3], 0.24, 0.24, 0.75, 0.035);
  const [x0, x1, , h, z0, z1] = cage;
  for (const y of [0.1, h]) {
    swept(k, roundBox(x0, x1, z0, z1, 0.12, 3), [
      [-0.12, y - 0.1],
      [0, y - 0.08],
      [0, y - 0.02],
      [-0.12, y],
    ]);
  }
  slab(k, [x0 + 0.05, 0.02, z0 + 0.05], [x1 - 0.05, 0.1, z1 - 0.05], 0.02);
  slab(k, [x0 + 0.05, h - 0.07, z0 + 0.05], [x1 - 0.05, h - 0.01, z1 - 0.05], 0.02);
  for (const [a, b] of [
    [x0 + 0.07, z0 + 0.07],
    [x1 - 0.07, z0 + 0.07],
    [x1 - 0.07, z1 - 0.07],
    [x0 + 0.07, z1 - 0.07],
  ]) {
    rod(k, [a, 0, b], [a, h, b], 0.05, 7);
  }
  const wire = s.coarse ? 0.3 : 0.11;
  for (const c of [z0 + 0.05, z1 - 0.05]) {
    for (let a = x0 + 0.1; a < x1 - 0.05; a += wire) {
      rod(iron, [a, 0.1, c], [a, h - 0.1, c], 0.007, 3);
    }
    for (let y = 0.2; y < h - 0.1; y += wire * 1.6) {
      rod(iron, [x0 + 0.05, y, c], [x1 - 0.05, y, c], 0.007, 3);
    }
  }
  for (let y = h - 0.15; y > 1.3; y -= 0.16) {
    rod(iron, [x1 - 0.05, y, z0 + 0.08], [x1 - 0.05, y, z1 - 0.08], 0.018, 5);
  }
  // Its cable, in a loop from the mast.
  tube(
    paint(s.out, [0.02, 0.02, 0.02]),
    [
      [x0 + 0.5, h, z],
      [x0 + 0.4, h + 2.6, z + 0.1],
      [x + 0.3, h + 4.2, z + 0.06],
      [x + 0.14, h + 2.9, z],
      [x + 0.14, 20.6, z],
    ],
    0.025,
    5,
  );
};
