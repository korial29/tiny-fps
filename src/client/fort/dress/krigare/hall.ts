// The officer's building as the Krigare's: a longhouse of great logs on field stone, a steep roof of shingles and
// turf under crossed prows, skulls over its door.
import { HQ } from '../../../../shared/fort/data';
import type { House } from '../../../../shared/fort/houses';
import { TEX } from '../../../../shared/types';
import type { Vec3 } from '../../../mesh';
import { patch } from '../../../shape/rounded';
import { frame, rod, slab } from '../../../yard/kit';
import type { Profile } from '../../house';
import { cornersOf } from '../../house';
import type { Stuff } from '../../stuff';
import { hip, ribs } from '../roof';
import type { Row } from '../roof';
import { beam, onFace, plinth, shell, upright } from '../walls';
import { bays } from '../walls';
import { stretched } from './home';
import { bone, laidBark, prow, skull, pole } from './logs';

/** The logs laid one on the other: how thick, how far each bulges. */
const LOG = 0.46;
/** A log's own height in a wall from y0 to y1. */
export const logOf = (y0: number, y1: number) => (y1 - y0) / Math.round((y1 - y0) / LOG);
export const laidUp = (y0: number, y1: number): Profile => {
  const n = Math.round((y1 - y0) / LOG);
  const h = logOf(y0, y1);
  return [
    ...Array.from({ length: n }, (_, i) => {
      const y = y0 + i * h;
      return [
        [0, y],
        [0.11, y + h * 0.28],
        [0.11, y + h * 0.72],
      ] as const;
    }).flat(),
    [0, y1],
  ];
};

/** The roof: its eaves over the long sides, its gables east and west, its ridge. */
const [OVER, GABLE, RIDGE] = [1.5, 1.1, 13.2];

export const hall = (s: Stuff, h: House): true => {
  const [log, timber] = [s.of('render', 0.95), s.of('wood', 0.7)];
  laidBark(log, 0, logOf(0, HQ.top), () => shell(log, timber, h, laidUp(0, HQ.top)));
  plinth(s.of('bunker', 0.9), h, [
    [0.15, 0],
    [0.15, 0.6],
    [0.13, 0.92],
    [0, 1],
  ]);
  beam(s.of('wood', 0.6), h, 3.45, 0.16, 0.14);
  // Great posts at the corners, banded; upright ones between the openings.
  for (const c of cornersOf(h)) {
    const [x, z, n, m] = c[Math.floor(c.length / 2)];
    const g = Math.hypot(n, m);
    const at = (y: number): Vec3 => [x - (0.3 * n) / g, y, z - (0.3 * m) / g];
    pole(timber, [at(0), at(HQ.top)], 0.43, 12);
    for (const y of [0.5, 3.45, 6.1]) {
      pole(s.of('iron', 0.8, TEX.METAL), [at(y - 0.12), at(y + 0.12)], 0.46, 12);
    }
  }
  for (const { at, p, open } of bays(h, 3.4)) {
    if (!open(0, 3.3, -1.55) && !open(3.6, 6.6, -1.55)) {
      const k = { ...timber, to: onFace(at) };
      upright(k, () => slab(k, [p - 0.17, 0.95, 0], [p + 0.17, 6.5, 0.2], 0.07));
    }
  }
  const half = (h.z1 - h.z0) / 2;
  const slope: Row[] = [
    [-GABLE, -OVER, 6.05],
    [-GABLE, 0.6, 7.6, 0.1],
    [-GABLE, 3.2, 9.3, 0.3],
    [-GABLE, 6, 11.1, 0.6],
    [-GABLE, half - 0.02, RIDGE, 1],
  ];
  const under: Row[] = [
    [0.1, 0.1, 6.95],
    [-GABLE + 0.05, -OVER + 0.1, 5.88],
  ];
  const [shingle, turf] = [s.of('wood', 0.62), s.own(0.9, TEX.STONE)];
  hip(
    h,
    [...under, ...slope],
    (side, r) =>
      side % 2 ? (r < 2 ? timber : undefined) : r < 2 ? timber : r === 2 ? shingle : turf,
    6,
  );
  // The gables, set back under the roof: upright boards, a skull each.
  const mid = (h.z0 + h.z1) / 2;
  for (const e of [-1, 1]) {
    const x = e > 0 ? h.x1 + 0.02 : h.x0 - 0.02;
    const rows = slope.map(([, dz, y]) => [Math.max(dz, 0), y - (dz < 0 ? -0.9 : 0.05)] as const);
    for (let i = 0; i + 1 < rows.length; i++) {
      const [[a, ya], [b, yb]] = [rows[i], rows[i + 1]];
      const v = (z: number, y: number) => [[x, y, z] as Vec3, [e, 0, 0] as Vec3, y, z] as const;
      patch(s.of('render', 0.75), [
        v(h.z0 + a, ya),
        v(h.z1 - a, ya),
        v(h.z1 - b, yb),
        v(h.z0 + b, yb),
      ]);
    }
    // The barge boards, crossed over the ridge into carved prows.
    const gx = x + e * (GABLE + 0.02);
    for (const w of [-1, 1]) {
      const edge = slope.map(([, dz, y, lift = 0]): Vec3 => [
        gx,
        y + lift + 0.12,
        mid + w * (half - dz),
      ]);
      pole(timber, edge, 0.17, 7);
      const top = edge.at(-1)!;
      prow(
        timber,
        [
          top,
          [top[0] + e * 0.1, top[1] + 0.7, mid - w * 0.55],
          [top[0] + e * 0.3, top[1] + 1.35, mid - w * 0.85],
          [top[0] + e * 0.7, top[1] + 1.8, mid - w * 0.8],
          [top[0] + e * 1.05, top[1] + 1.75, mid - w * 0.66],
        ],
        0.19,
      );
    }
    const face = frame([x, 9.6, mid], e > 0 ? -Math.PI / 2 : Math.PI / 2);
    skull(s, ([a, b, c]) => face([a, b, -c - 0.1]), 2.9);
  }
  // Poles that hold the turf, a log along the eave and the ridge.
  ribs(
    s.of('wood', 0.75),
    h,
    slope.map(([dx, dz, y, l]): Row => [dx, dz, y + 0.1, l ?? 0]),
    2.3,
    0.09,
    [0, 2],
    3,
  );
  const { x0, x1 } = h;
  for (const w of [-1, 1]) {
    const z = mid + w * (half + OVER);
    pole(
      timber,
      [
        [x0 - GABLE, 6, z],
        [x1 + GABLE, 6, z],
      ],
      0.15,
      7,
    );
    const y = slope[1][2] + 0.2;
    pole(
      timber,
      [
        [x0 - GABLE, y + 0.1, mid + w * (half - 0.7)],
        [x0 + 5, y, mid + w * (half - 0.7)],
        [x1 - 5, y, mid + w * (half - 0.7)],
        [x1 + GABLE, y + 0.1, mid + w * (half - 0.7)],
      ],
      0.13,
      6,
    );
  }
  pole(
    timber,
    [
      [x0 - GABLE, RIDGE + 1.1, mid],
      [x0 + 3, RIDGE + 0.35, mid],
      [(x0 + x1) / 2, RIDGE + 0.1, mid],
      [x1 - 3, RIDGE + 0.35, mid],
      [x1 + GABLE, RIDGE + 1.1, mid],
    ],
    0.2,
    8,
  );
  // Over the door: a great skull between tusks, a lesser one on each side.
  const door = frame([19, 5, h.z1 + 0.14], Math.PI);
  skull(s, ([a, b, c]) => door([a, b, -c]), 2.7);
  for (const e of [-1, 1]) {
    const tusk = bone(s, 1.2, p => p);
    const path: Vec3[] = [
      [19 + e * 1.5, 3.35, h.z1 + 0.3],
      [19 + e * 2.2, 3.7, h.z1 + 0.45],
      [19 + e * 2.55, 4.5, h.z1 + 0.5],
      [19 + e * 2.3, 5.4, h.z1 + 0.42],
    ];
    path
      .slice(1)
      .forEach((q, i) =>
        rod(tusk, path[i], q, 0.17 * (1 - i / 3.3), 8, 0.17 * (1 - (i + 1) / 3.3)),
      );
    const side = frame([19 + e * 4.75, 5.15, h.z1 + 0.14], Math.PI);
    skull(s, ([a, b, c]) => side([a, b, -c]), 1.5);
    // Hides laced in frames on the wall beside it.
    const x = 19 + e * 4.75;
    stretched(s, ([a, b, c]) => [x + a, 2.15 + b, h.z1 + 0.16 + c], 0.95, 1.1, 0.2 + e, true);
  }
  return true;
};
