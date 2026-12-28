// The Krigare's cover in the boxes of the first fort's: carts of hides and trophies for the lorries, beast cages for
// the crates; an iron basket of fire for a wall's lamp; and their red-leaved trees.
import { TEX } from '../../../../shared/types';
import type { Vec3 } from '../../../mesh';
import { block, ring, swept, tube } from '../../../shape/rounded';
import type { Ink } from '../../../yard/kit';
import { frame, rod, slab } from '../../../yard/kit';
import type { Piece } from '../../props/piece';
import { chance } from '../../stuff';
import type { Stuff } from '../../stuff';
import { glowing } from '../walls';
import { BONE, COALS, FLAME } from './data';
import { skull } from './logs';

/** A cage of stakes in iron, what is in it lost in the dark. */
export const cage = (_: number[], s: Stuff, { l, w, h, to }: Piece) => {
  const [timber, iron, dark]: Ink[] = [
    { ...s.of('wood', 0.75), to },
    { ...s.of('iron', 0.85, TEX.METAL), to },
    { ...s.of('soot', 0.45), to },
  ];
  const [a, b] = [l / 2, w / 2];
  slab(dark, [-a + 0.16, 0.05, -b + 0.16], [a - 0.16, h - 0.1, b - 0.16], 0.04);
  for (const [y0, y1] of [
    [0, 0.22],
    [h - 0.2, h],
  ]) {
    slab(timber, [-a, y0, -b], [a, y1, b], 0.06);
  }
  for (const x of [-1, 1]) {
    for (const z of [-1, 1]) {
      rod(timber, [x * (a - 0.1), 0, z * (b - 0.1)], [x * (a - 0.1), h, z * (b - 0.1)], 0.1, 8);
    }
  }
  const bars = (n: number, at: (t: number, e: number) => [number, number]) => {
    for (let i = 1; i < n; i++) {
      for (const e of [-1, 1]) {
        const [x, z] = at(-1 + (2 * i) / n, e);
        rod(timber, [x, 0.1, z], [x, h - 0.1, z], 0.05, 5);
      }
    }
  };
  bars(Math.round(l / 0.3), (t, e) => [t * (a - 0.1), e * (b - 0.08)]);
  bars(Math.round(w / 0.3), (t, e) => [e * (a - 0.08), t * (b - 0.1)]);
  slab(iron, [-a + 0.01, h * 0.52, -b + 0.01], [a - 0.01, h * 0.52 + 0.1, b - 0.01], 0.02);
};

/** A cart: solid wheels in iron, stakes for sides, hides over its load, a skull before it. */
export const cart = (_: number[], s: Stuff, { l, w, h, to, at }: Piece) => {
  const timber: Ink = { ...s.of('wood', 0.8), to };
  const iron: Ink = { ...s.of('iron', 0.8, TEX.METAL), to };
  const [a, b] = [l / 2, w / 2];
  const R = 0.72;
  for (const x of [-a + 1.05, a - 1.35]) {
    rod(timber, [x, R, -b + 0.05], [x, R, b - 0.05], 0.09, 7);
    for (const e of [-1, 1]) {
      const z = (o: number) => e * (b - o);
      rod(timber, [x, R, z(0.3)], [x, R, z(0.1)], R - 0.04, 16);
      rod(iron, [x, R, z(0.32)], [x, R, z(0.12)], R, 16);
      rod(iron, [x, R, z(0.12)], [x, R, z(0)], 0.16, 8, 0.1);
      slab(
        { ...iron, w: iron.w - 0.2 },
        [x - R * 0.8, R - 0.06, z(0.095) - 0.015],
        [x + R * 0.8, R + 0.06, z(0.095) + 0.015],
        0.01,
      );
    }
  }
  slab({ ...s.of('soot', 0.5), to }, [-a + 0.4, 0.35, -b + 0.4], [a - 0.7, 0.8, b - 0.4], 0.04);
  slab(timber, [-a + 0.05, 0.78, -b + 0.34], [a - 0.5, 0.96, b - 0.34], 0.05);
  // Its shafts, lying down before it.
  for (const e of [-1, 1]) {
    tube(
      timber,
      [
        [a - 1, 0.85, e * 0.55],
        [a - 0.35, 0.62, e * 0.5],
        [a - 0.02, 0.12, e * 0.45],
      ],
      0.07,
      6,
    );
  }
  // The stakes and rails of its sides.
  for (const e of [-1, 1]) {
    const z = e * (b - 0.2);
    for (let i = 0; i <= 8; i++) {
      const x = -a + 0.15 + ((l - 0.8) * i) / 8;
      const y = 1.75 + 0.16 * chance(at[0] + i, at[1], e);
      rod(timber, [x, 0.85, z * 0.9], [x, y, z], 0.055, 5, 0.03);
    }
    for (const y of [1.15, 1.55]) {
      tube(
        timber,
        [
          [-a + 0.05, y, z * (0.9 + 0.1 * (y - 0.85))],
          [a - 0.55, y, z * (0.9 + 0.1 * (y - 0.85))],
        ],
        0.05,
        5,
      );
    }
  }
  // The load, bound under hides.
  const dyed = chance(...at, 5) < 0.5;
  const hide: Ink = { ...s.of(dyed ? 'rust' : 'sack', 0.75, TEX.HIDE), to };
  const raw: Ink = { ...s.of('sack', 0.6, TEX.HIDE), to };
  block(raw, [-a + 0.12, 0.9, -b + 0.36], [0.4, h - 0.22, b - 0.36], 0.4, 0.5, 4);
  block(hide, [-0.35, 0.9, -b + 0.33], [a - 0.7, h - 0.02, b - 0.33], 0.45, 0.6, 4);
  for (const x of [-a + 0.9, -a + 1.9, 0.5, a - 1.5]) {
    const y = x < -0.2 ? h - 0.2 : h;
    tube(
      { ...s.of('wood', 0.45, TEX.FABRIC), to },
      [
        [x, 1, -b + 0.3],
        [x, y - 0.5, -b + 0.32],
        [x, y - 0.02, -b + 0.85],
        [x, y - 0.02, b - 0.85],
        [x, y - 0.5, b - 0.32],
        [x, 1, b - 0.3],
      ],
      0.035,
      5,
    );
  }
  // Tusks lashed along its side, the skull at its head.
  const bone: Ink = { ...s.own(BONE, 0.6, TEX.WALL), to };
  for (const e of [-1, 1]) {
    const z = e * (b - 0.1);
    const path: Vec3[] = [
      [-a + 0.5, 1.3, z],
      [-a + 1.3, 1.12, z],
      [-a + 2.1, 1.2, z],
      [-a + 2.7, 1.5, z],
    ];
    path
      .slice(1)
      .forEach((q, i) => rod(bone, path[i], q, 0.1 * (1 - i / 3.4), 7, 0.1 * (1 - (i + 1) / 3.4)));
  }
  const head = frame([a - 0.62, 1.75, 0], -Math.PI / 2);
  skull(s, ([x, y, z]) => to(head([x, y, -z])), 0.95);
};

/** An iron basket of coals on a bracket, its flames round the lamp's own bulb. */
export const brazier = (_: number[], s: Stuff, to: (p: Vec3) => Vec3, back: number) => {
  const iron: Ink = { ...s.of('iron', 0.8, TEX.METAL), to };
  slab(iron, [-0.11, -0.45, back - 0.06], [0.11, 0.3, back], 0.02);
  tube(
    iron,
    [
      [0, -0.36, back - 0.03],
      [0, -0.42, back * 0.5],
      [0, -0.3, 0],
    ],
    0.045,
    6,
  );
  for (const [y, r] of [
    [-0.24, 0.14],
    [0, 0.25],
  ]) {
    const round = Array.from({ length: 11 }, (_v, i): Vec3 => {
      const e = (i * 2 * Math.PI) / 10;
      return [r * Math.cos(e), y, r * Math.sin(e)];
    });
    tube(iron, round, 0.022, 5);
  }
  for (let i = 0; i < 8; i++) {
    const e = (i * 2 * Math.PI) / 8;
    const [c, q] = [Math.cos(e), Math.sin(e)];
    rod(iron, [0.13 * c, -0.26, 0.13 * q], [0.27 * c, 0.05, 0.27 * q], 0.018, 4);
  }
  glowing(iron, COALS, k => rod(k, [0, -0.22, 0], [0, -0.02, 0], 0.13, 8, 0.2));
  for (let i = 0; i < 5; i++) {
    const e = i * 2.4;
    const [c, q] = [Math.cos(e), Math.sin(e)];
    const d = i ? 0.09 : 0;
    const tall = i ? 0.16 + 0.05 * (i % 3) : 0.36;
    glowing(iron, i ? COALS.map((v, j) => (v + FLAME[j]) / 2) : FLAME, k => {
      rod(k, [d * c, -0.05, d * q], [d * 1.2 * c, 0.05, d * 1.2 * q], 0.05, 6, 0.075);
      rod(
        k,
        [d * 1.2 * c, 0.05, d * 1.2 * q],
        [d * 0.7 * c, 0.05 + tall, d * 0.7 * q],
        0.075,
        6,
        0,
      );
    });
  }
};

/** An old tree: a trunk that forks, clouds of red leaves. */
export const redleaf = (_: number[], s: Stuff, [x, y, z]: Vec3, h: number) => {
  const c = (k: number) => chance(x, z, k + 60);
  const bark = s.of('wood', 0.32);
  const fork: Vec3 = [x + h * 0.06 * (c(1) - 0.5), y + h * 0.42, z + h * 0.06 * (c(2) - 0.5)];
  rod(bark, [x, y - 0.5, z], fork, h * 0.05, 5, h * 0.03);
  for (let i = 0; i < 3; i++) {
    const e = (i * 2 * Math.PI) / 3 + 6 * c(3);
    const d = h * (0.13 + 0.07 * c(4 + i));
    const o: Vec3 = [x + d * Math.cos(e), y + h * (0.6 + 0.2 * c(7 + i)), z + d * Math.sin(e)];
    rod(bark, fork, o, h * 0.022, 4, h * 0.012);
    const r = h * (0.17 + 0.06 * c(10 + i));
    // A cloud of leaves, leaning its own way.
    const lean = 0.5 * (c(16 + i) - 0.5);
    const cloud: Ink = {
      ...s.of('olive', 0.75 + 0.4 * c(13 + i), TEX.STONE),
      to: ([a, b, q]) => [o[0] + a + lean * b, o[1] + b, o[2] + q],
    };
    swept(cloud, ring(0, 0, r, 7), [
      [-r, -0.5 * r],
      [-0.22 * r, -0.36 * r],
      [0.05 * r, 0.02 * r],
      [-0.3 * r, 0.5 * r],
      [-r, 0.72 * r],
    ]);
  }
};
