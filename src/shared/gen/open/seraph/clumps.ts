// Seraphfall's cover on an open map: each kind's footprint for the plan and the boxes the bodies and
// the shots meet; the client draws the ruin over them (client/seraph/open/clumps.ts), within a
// hand's breadth. Every box is `sheer` and `slick`, as Highline's (../highline/clumps.ts): nobody
// climbs on it, so the bots' mesh makes no hop of it. Heights over the floor, metres. No DOM, no
// Node API.
import { TEX } from '../../../types';
import type { Brush } from '../../../world';
import { STACK } from '../types';
import type { Clump, ClumpKind, Vec3 } from '../types';
import { GROUND, LAVA } from './data';

export const CLUMPS: readonly ClumpKind[] = [
  { k: 'wall', size: [10, 2], tall: true, weight: 3 },
  { k: 'shrine', size: [6, 5], tall: true, weight: 2 },
  { k: 'columns', size: [7, 5], tall: true, weight: 3 },
  { k: 'crag', size: [7, 5], tall: true, weight: 2 },
  { k: 'balustrade', size: [8, 1], tall: false, weight: 3 },
  { k: 'tomb', size: [4, 3], tall: false, weight: 3 },
  { k: 'rubble', size: [5, 3], tall: false, weight: 3 },
  { k: 'font', size: [5, 5], tall: false, weight: 1 },
];

type Part = [lo: Vec3, hi: Vec3];

/** The broken wall's top, by thirds of its length: from, to (shares), height. */
export const CROWN = [
  [0, 0.22, 4.6],
  [0.22, 0.78, 3.4],
  [0.78, 1, 2.5],
] as const;
/** The four columns' heights over the plinth's PLINTH, each in its corner, broken lower and lower. */
export const [PLINTH, SHAFTS, COLUMN] = [0.6, [5.4, 2.6, 4, 3.2], 0.75];

/** A kind's boxes, its long side L along x, D across. */
const PARTS: Record<string, (L: number, D: number) => Part[]> = {
  [STACK]: (L, D) => [
    [
      [0.3, LAVA - GROUND, 0.3],
      [L - 0.3, 2.4, D - 0.3],
    ],
    [
      [1.6, 2.4, 1.6],
      [L - 1.6, 3.4, D - 1.6],
    ],
  ],
  wall: (L, D) =>
    CROWN.map(([a, b, h]): Part => [
      [a * L, 0, 0.25],
      [b * L, h, D - 0.25],
    ]),
  shrine: (L, D) => [
    [
      [0, 0, 0],
      [L, 0.4, D],
    ],
    [
      [0.5, 0.4, 0.5],
      [L - 0.5, 4, D - 0.5],
    ],
  ],
  columns: (L, D) => [
    [
      [0, 0, 0],
      [L, PLINTH, D],
    ],
    ...SHAFTS.map((h, i): Part => {
      const [x, z] = shaftAt(i, L, D);
      return [
        [x - COLUMN, PLINTH, z - COLUMN],
        [x + COLUMN, PLINTH + h, z + COLUMN],
      ];
    }),
    // The fallen drums between them hide a head.
    [
      [2.4, PLINTH, 1.2],
      [L - 2.4, 1.9, D - 1.2],
    ],
  ],
  crag: (L, D) => [
    [
      [0.3, 0, 0.3],
      [L - 0.3, 1.8, D - 0.3],
    ],
    [
      [1, 1.8, 0.8],
      [L - 2, 3.6, D - 0.8],
    ],
  ],
  balustrade: (L, D) => [
    [
      [0, 0, 0.2],
      [L, 1.2, D - 0.2],
    ],
  ],
  tomb: (L, D) => [
    [
      [0, 0, 0],
      [L, 0.25, D],
    ],
    [
      [0.4, 0.25, 0.4],
      [L - 0.4, 1.3, D - 0.4],
    ],
  ],
  rubble: (L, D) => [
    [
      [0, 0, 0.2],
      [2.6, 1.3, D - 0.2],
    ],
    [
      [2.6, 0, 0.6],
      [L, 0.9, D],
    ],
  ],
  font: (L, D) => [
    [
      [0, 0, 0],
      [L, 0.9, D],
    ],
  ],
};

/** Where column `i`'s middle stands on its plinth. */
export const shaftAt = (i: number, L: number, D: number): [x: number, z: number] => [
  i % 2 ? L - 1.2 : 1.2,
  i > 1 ? D - 1.2 : 1.2,
];

/** A clump's boxes on the floor at `y`. */
export const clumpBrushes = ({ k, q }: Clump, y: number): Brush[] => {
  const [w, d] = [q[2] - q[0], q[3] - q[1]];
  const at = ([a, h, b]: Vec3): Vec3 =>
    w >= d ? [q[0] + a, y + h, q[1] + b] : [q[0] + b, y + h, q[1] + a];
  return PARTS[k](Math.max(w, d), Math.min(w, d)).map(([lo, hi]): Brush => ({
    min: at(lo),
    max: at(hi),
    top: TEX.STONE,
    side: TEX.STONE,
    ghost: true,
    sheer: true,
    slick: true,
  }));
};
