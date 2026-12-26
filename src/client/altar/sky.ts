// What is round the nave (docs/KAZEHIME.md, "The nave"), out of everybody's reach: the maples on their spurs of rock, the
// chains it hangs from Heaven by, and the pieces of the sanctuary that drift round it, the Hyoko's gates on some.
import { DECK, FLOOR, SLAB } from '../../shared/altar/data';
import { GATE, RISE } from '../../shared/seraph/route';
import type { Vec3 } from '../mesh';
import { quad } from '../open/kit';
import { heaven } from '../seraph/chain';
import { BLOCKY } from '../seraph/matter';
import { noise, rnd } from '../seraph/mesh';
import { stone } from '../seraph/ruins/frame';
import { laid } from '../seraph/ruins/pier';
import { tube } from '../shape/sweep';
import { BARK, GATES, ISLES, LEAF, MAPLES } from './data';
import { gate, loft } from './kit';

/** A piece of the sanctuary torn loose: its paved top round `c`, its rock under it down to a point. */
const isle = (o: number[], [x, y, z]: Vec3, r: number, seed: number) => {
  const n = 11;
  const ring = (h: number, k: number): Vec3[] =>
    Array.from({ length: n }, (_, i) => {
      const a = (2 * Math.PI * i) / n;
      const q = r * k * (0.8 + 0.38 * rnd(seed * 13 + i, Math.round(h * 3)));
      return [
        x + q * Math.cos(a),
        y - h * r * 0.34 * (0.85 + 0.3 * rnd(seed + i, 5)) * (h ? 1 : 0),
        z + q * Math.sin(a),
      ];
    });
  const rings = [
    [0, 1],
    [0.35, 1.04],
    [1.3, 0.82],
    [2.4, 0.55],
    [3.7, 0.28],
    [5, 0.05],
  ].map(([h, k]) => ring(h, k));
  loft(
    o,
    rings,
    p =>
      stone(p, [0, p[1] > y - 0.2 ? 1 : 0.1, 0.9], false, 0.1).map(
        v => v * (0.8 + 0.4 * noise(p, 0.8)),
      ),
    BLOCKY,
  );
};

/** A maple at `at`, `high` metres: a leaning trunk, five limbs, clouds of leaves, each a kite its own way. */
const maple = (o: number[], at: Vec3, high: number, seed: number) => {
  const r = (k: number) => rnd(seed * 37, k);
  const bark = (p: Vec3) =>
    BARK.map(v => v * (0.6 + 0.9 * noise([p[0] * 3, p[1] * 0.7, p[2] * 3])));
  const lean = 2 * Math.PI * r(1);
  const fork: Vec3 = [
    at[0] + 0.12 * high * Math.cos(lean),
    at[1] + 0.42 * high,
    at[2] + 0.12 * high * Math.sin(lean),
  ];
  const mid: Vec3 = [at[0] + 0.02 * high, at[1] + 0.2 * high, at[2] - 0.02 * high];
  tube(o, [[at[0], at[1] - 0.5, at[2]], mid, fork], i => [0.045 * high * (1 - 0.24 * i)], 8, bark);
  const N = 6;
  for (let b = 0; b < N; b++) {
    const a = lean + (2 * Math.PI * (b + 0.5 * rnd(seed + b, 2))) / N;
    const out = high * (0.24 + 0.14 * rnd(seed + b, 3));
    const up = high * (0.2 + 0.34 * rnd(seed + b, 4));
    const tip: Vec3 = [fork[0] + out * Math.cos(a), fork[1] + up, fork[2] + out * Math.sin(a)];
    const bend: Vec3 = [
      fork[0] + 0.55 * out * Math.cos(a),
      fork[1] + 0.35 * up,
      fork[2] + 0.55 * out * Math.sin(a),
    ];
    tube(o, [fork, bend, tip], i => [0.026 * high * (1 - 0.38 * i)], 6, bark);
    for (const [c, size, n] of [
      [tip, 0.19 * high, 190],
      [
        [
          (bend[0] + tip[0]) / 2,
          (bend[1] + tip[1]) / 2 + 0.05 * high,
          (bend[2] + tip[2]) / 2,
        ] as Vec3,
        0.13 * high,
        90,
      ],
    ] as const) {
      for (let i = 0; i < n; i++) {
        const id = seed * 997 + b * 311 + i + n;
        // On a flattened cloud's shell more than in it: maples grow in layers.
        const [u, v] = [2 * Math.PI * rnd(id, 1), 2 * rnd(id, 2) - 1];
        const q = size * (0.55 + 0.45 * rnd(id, 3));
        const s = Math.sqrt(1 - v * v);
        const p: Vec3 = [
          c[0] + q * s * Math.cos(u),
          c[1] + 0.5 * q * v,
          c[2] + q * s * Math.sin(u),
        ];
        const [e, t] = [0.02 * high + 0.1 * rnd(id, 4), 2 * Math.PI * rnd(id, 5)];
        const tilt = 0.9 * (rnd(id, 6) - 0.5);
        const [cx, cz] = [e * Math.cos(t), e * Math.sin(t)];
        const k = (0.55 + 0.35 * (v + 1)) * (0.8 + 0.4 * rnd(id, 7));
        quad(
          o,
          [
            [p[0] + cx, p[1] + tilt * e, p[2] + cz],
            [p[0] - 0.7 * cz, p[1], p[2] + 0.7 * cx],
            [p[0] - cx, p[1] - tilt * e, p[2] - cz],
            [p[0] + 0.7 * cz, p[1], p[2] - 0.7 * cx],
          ],
          v > -0.3
            ? [0.3 * s * Math.cos(u), 0.92, 0.3 * s * Math.sin(u)]
            : [s * Math.cos(u), -0.2, s * Math.sin(u)],
          LEAF[Math.floor(LEAF.length * rnd(id, 8) ** 1.6)].map(x => x * k),
          -1,
        );
      }
    }
  }
};

export function* around(
  o: number[],
  plain: number[],
  iron: number[],
): Generator<undefined, void, undefined> {
  MAPLES.forEach(([at, high], i) => {
    isle(o, [at[0], at[1], at[2]], 4.4, i + 40);
    maple(plain, at, high, i + 1);
  });
  // The great gate's two footings, corbelled off the floor's edge.
  const [[gx, , gz], span] = GATES[0];
  for (const s of [-1, 1]) {
    const z = gz + s * (span / 2 + 0.45);
    laid(o, [gx - 1.3, DECK - 1.6, z - 1.3], [gx + 1.3, DECK - 0.3, z + 1.3], false);
  }
  yield;
  const [x0, z0, x1, z1] = FLOOR;
  const e = SLAB.past + 0.8;
  for (const x of [x0 - e, x1 + e]) {
    for (const z of [z0 - e, z1 + e]) {
      heaven(iron, [x, DECK - 0.4, z], GATE, RISE);
    }
  }
  yield;
  ISLES.forEach(([at, r, on], i) => {
    isle(o, at, r, i + 7);
    const [x, y, z] = at;
    if (on === 'gate') {
      const a = 0.6 * i;
      gate(plain, at, [Math.cos(a), 0, Math.sin(a)], r * 0.95, r * 1.05, i + 20);
    } else if (on === 'maple') {
      maple(plain, at, r * 1.5, i + 11);
    } else if (on === 'pillars') {
      for (const [k, [a, b]] of [
        [-0.45, -0.2],
        [0.3, 0.35],
        [0.35, -0.45],
      ].entries()) {
        const h = r * (0.55 + 0.5 * rnd(i, k));
        laid(
          o,
          [x + a * r - 0.8, y, z + b * r - 0.8],
          [x + a * r + 0.8, y + h, z + b * r + 0.8],
          false,
        );
      }
    } else {
      laid(o, [x - 0.7 * r, y, z - 0.7], [x + 0.1 * r, y + 0.75 * r, z + 0.7], false);
      laid(o, [x + 0.1 * r, y, z - 0.7], [x + 0.65 * r, y + 0.4 * r, z + 0.7], false);
    }
  });
}
