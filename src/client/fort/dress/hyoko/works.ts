// The Hyoko's gate under its own roof, their open shed, their red bridge.
import { BRIDGE, GATE, PIERS, SHED, WALL } from '../../../../shared/fort/data';
import { TEX } from '../../../../shared/types';
import type { Vec3 } from '../../../mesh';
import { ring, swept, tube } from '../../../shape/rounded';
import type { Ink } from '../../../yard/kit';
import { rod, slab } from '../../../yard/kit';
import type { Stuff } from '../../stuff';
import { upright } from '../walls';
import { ridge, tiled } from './roofs';

/** A leaf: upright boards, two straps with round studs, on the face at `z` that looks to `way`. */
const leaf = (s: Stuff, x0: number, x1: number, z: number, way: 1 | -1) => {
  const at = (o: number) => [Math.min(z, z + way * o), Math.max(z, z + way * o)];
  const [b0, b1] = at(0.035);
  const [i0, i1] = at(0.06);
  const n = Math.round((x1 - x0) / 0.4);
  for (let i = 0; i < n; i++) {
    const [p, q] = [x0 + ((x1 - x0) * i) / n, x0 + ((x1 - x0) * (i + 1)) / n];
    const board = s.of('wood', i % 2 ? 0.95 : 0.8);
    upright(board, () =>
      slab(board, [p + 0.01, 0.06, b0], [q - 0.01, GATE.lintel - 0.05, b1], 0.015),
    );
  }
  const iron = s.of('soot', 1.7, TEX.STEEL);
  for (const y of [0.7, 2, 3.3]) {
    slab(iron, [x0 + 0.03, y - 0.1, i0], [x1 - 0.03, y + 0.1, i1], 0.015);
    for (let i = 0; i < n; i++) {
      const x = x0 + ((x1 - x0) * (i + 0.5)) / n;
      rod(
        s.of('sack', 0.8, TEX.STEEL),
        [x, y, z + way * 0.055],
        [x, y, z + way * 0.1],
        0.05,
        7,
        0.025,
      );
    }
  }
};

export const gate = (_: number[], s: Stuff) => {
  const [z0, z1] = [WALL.half + 0.3, WALL.half + 0.6];
  leaf(s, GATE.x0, GATE.leaf, z1, 1);
  leaf(s, GATE.x0, GATE.leaf, z0, -1);
  slab(
    s.of('wood', 0.8),
    [GATE.x1 + 0.1, 0.05, WALL.out],
    [GATE.x1 + 2.5, GATE.lintel - 0.05, WALL.out + 0.09],
    0.02,
  );
  leaf(s, GATE.x1 + 0.1, GATE.x1 + 2.5, WALL.out + 0.08, 1);
  // Its posts and its two beams, the upper one longer, on both faces.
  const timber = s.of('rust', 0.9, TEX.WOOD);
  for (const [z, way] of [
    [WALL.half, -1],
    [WALL.out, 1],
  ]) {
    for (const x of [GATE.x0 - 0.2, GATE.x1 + 0.2]) {
      swept(s.of('bunker', 1), ring(x, z, 0.2, 12), [
        [0.06, 0],
        [0.05, 0.24],
        [0, 0.3],
      ]);
      tube(
        timber,
        [
          [x, 0.28, z],
          [x, 5.5, z],
        ],
        0.17,
        10,
      );
    }
    const beam = (y: number, l: number, t: number, o: number) =>
      slab(
        timber,
        [-l, y - t, Math.min(z, z + way * o)],
        [l, y + t, Math.max(z, z + way * o)],
        0.05,
      );
    beam(GATE.lintel + 0.18, 3.7, 0.17, 0.24);
    beam(GATE.lintel + 0.95, 4.1, 0.13, 0.3);
    for (const x of [-1.8, 0, 1.8]) {
      upright(timber, () =>
        slab(
          timber,
          [x - 0.12, GATE.lintel + 0.3, Math.min(z, z + way * 0.16)],
          [x + 0.12, GATE.lintel + 0.9, Math.max(z, z + way * 0.16)],
          0.03,
        ),
      );
    }
  }
  // The roof over it, higher than the wall's.
  const q = { x0: -3.7, x1: 3.7, z0: WALL.half - 0.3, z1: WALL.out + 0.3 };
  tiled(s, q, {
    y: 5.75,
    out: 0.8,
    lift: 0.45,
    rows: [
      [0, 0, 6.35, 0.15],
      [0.5, 0.78, 7.1],
    ],
    step: 0.5,
    closed: 0.5,
  });
  const mid = (q.z0 + q.z1) / 2;
  ridge(s, [-3, 7.2, mid], [3, 7.2, mid], 0.15);
};

/** The motor pool: round posts, braces, a tiled roof under snow. */
export const shed = (s: Stuff) => {
  const { x0, x1, z0, z1, under, top } = SHED;
  const timber = s.of('wood', 0.9);
  for (const x of [x0 + 0.15, 26.05, 31.15]) {
    for (const z of [z0 + 0.15, z1 - 0.15]) {
      swept(s.of('bunker', 1), ring(x, z, 0.15, 10), [
        [0.1, 0],
        [0.09, 0.2],
        [0.02, 0.26],
      ]);
      tube(
        timber,
        [
          [x, 0.2, z],
          [x, under, z],
        ],
        0.15,
        9,
      );
      const way = z < (z0 + z1) / 2 ? 1 : -1;
      const brace: Vec3[] = [
        [x, under - 1, z],
        [x, under - 0.45, z + way * 0.35],
        [x, under - 0.05, z + way * 1],
      ];
      tube(timber, brace, 0.07, 6);
    }
  }
  for (const z of [z0 + 0.15, z1 - 0.15]) {
    tube(
      timber,
      [
        [x0, under - 0.1, z],
        [x1, under - 0.1, z],
      ],
      0.12,
      7,
    );
  }
  tiled(s, SHED, {
    y: under - 0.02,
    out: 0.7,
    lift: 0.45,
    rows: [
      [0.05, 0.05, top + 0.22, 0.15],
      [2, 2.2, 4.85],
      [3.4, 4.48, 5.7],
    ],
    closed: 0.5,
  });
  const mid = (z0 + z1) / 2;
  ridge(s, [x0 + 3.5, 5.78, mid], [x1 - 3.5, 5.78, mid], 0.17);
};

/** The covered bridge: lacquered rails and posts over boarded sides, timber piers tied across. */
export const bridge = (s: Stuff) => {
  const { x0, x1, z0, z1, under, side } = BRIDGE;
  const red = s.of('rust', 1.05, TEX.WOOD);
  const board = s.of('wood', 0.95);
  for (const [z, out] of [
    [z0, -1],
    [z1, 1],
  ]) {
    const Z = (o: number) => z + out * o;
    const face = (o0: number, o1: number, y0: number, y1: number, k: Ink) =>
      slab(k, [x0, y0, Math.min(Z(o0), Z(o1))], [x1, y1, Math.max(Z(o0), Z(o1))], 0.02);
    face(0.14, 0.19, under + 0.1, side - 0.1, board);
    face(-0.02, 0.02, under + 0.28, side - 0.1, board);
    tube(
      red,
      [
        [x0 + 0.05, side, Z(0.075)],
        [x1 - 0.05, side, Z(0.075)],
      ],
      0.12,
      8,
    );
    tube(
      red,
      [
        [x0 + 0.05, under + 0.02, Z(0.1)],
        [x1 - 0.05, under + 0.02, Z(0.1)],
      ],
      0.15,
      8,
    );
    for (let x = x0 + 1.5; x < x1; x += 1.9) {
      tube(
        red,
        [
          [x, under, Z(0.18)],
          [x, side + 0.12, Z(0.18)],
        ],
        0.075,
        6,
      );
      rod(
        s.of('sack', 0.8, TEX.STEEL),
        [x, side + 0.12, Z(0.18)],
        [x, side + 0.26, Z(0.18)],
        0.09,
        8,
        0.02,
      );
    }
  }
  for (const x of PIERS) {
    swept(s.of('bunker', 1), ring(x, -16, 0.28, 12), [
      [0.12, 0],
      [0.1, 0.35],
      [0, 0.45],
    ]);
    tube(
      red,
      [
        [x, 0.4, -16],
        [x, under, -16],
      ],
      0.24,
      10,
    );
    for (const e of [-1, 1]) {
      tube(
        red,
        [
          [x, under - 0.85, -16],
          [x, under - 0.35, -16 + e * 0.4],
          [x, under - 0.04, -16 + e * 0.95],
        ],
        0.09,
        6,
      );
      tube(
        red,
        [
          [x, under - 0.85, -16],
          [x + e * 0.5, under - 0.3, -16],
          [x + e * 1.2, under - 0.06, -16],
        ],
        0.09,
        6,
      );
    }
  }
};
