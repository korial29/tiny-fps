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
import { beam, plinth, shell } from '../walls';
import { stretched } from './home';
import { spine } from './spine';
import { blade, boot, cable, collar, forged, line, mark, plate, shield } from './alloy';
import { armour, rib } from './armour';
import type { To } from './alloy';
import { bone, laidBark, skull, pole } from './logs';

/** The logs laid one on the other: how thick, how far each bulges. */
const LOG = 0.65;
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

/** Over the officer's door: forged jambs and a lintel cut with marks, the great skull in a collar of plates, cables from it to the lesser two. */
const door = (s: Stuff, z1: number) => {
  const to: To = ([x, y, z]) => [19 + x, y, z1 + 0.1 + z];
  for (const e of [-1, 1]) {
    const side: To = ([x, y, z]) => to([e * 1.42 + e * x, y, z]);
    plate(s, side, shield(0.3, 0, 1.3, 0.24), { deep: 0.24, cut: 0.06 });
    plate(s, side, shield(0.24, 1.15, 3.1, 0.3), { deep: 0.18, cut: 0.05, light: 1.1 });
    line(
      s,
      side,
      [
        [0.06, 1.45],
        [0.06, 2.2],
        [-0.06, 2.4],
        [-0.06, 2.85],
      ],
      0.185,
    );
  }
  plate(
    s,
    to,
    [
      [-1.95, 3.05],
      [-1.6, 2.75],
      [1.6, 2.75],
      [1.95, 3.05],
      [1.75, 3.6],
      [-1.75, 3.6],
    ],
    { deep: 0.3, cut: 0.08, light: 1.05 },
  );
  for (let i = -2; i <= 2; i++) {
    mark(s, to, [i * 0.52, 3.17], 0.4, i + 5, 0.305);
  }
  // The collar behind the skull: six plates round it.
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + Math.PI / 6;
    const [c, d] = [Math.cos(a), Math.sin(a)];
    const petal: To = ([x, y, z]) => to([c * x - d * y, 5.05 + d * x + c * y, z]);
    plate(
      s,
      petal,
      [
        [0.5, -0.32],
        [1.22, -0.5],
        [1.5, 0],
        [1.22, 0.5],
        [0.5, 0.32],
      ],
      { deep: 0.14, light: 0.9 },
    );
    line(
      s,
      petal,
      [
        [1.18, -0.3],
        [1.3, 0],
        [1.18, 0.3],
      ],
      0.145,
    );
  }
  const great = frame(to([0, 5, 0.1]), Math.PI);
  skull(s, ([a, b, c]) => great([a, b, -c]), 2.7);
  for (const e of [-1, 1]) {
    const tusk = bone(s, 1.3, to);
    const path: Vec3[] = [
      [e * 1.5, 3.4, 0.16],
      [e * 2.25, 3.65, 0.35],
      [e * 2.65, 4.5, 0.4],
      [e * 2.4, 5.5, 0.3],
    ];
    path
      .slice(1)
      .forEach((q, i) =>
        rod(tusk, path[i], q, 0.17 * (1 - i / 3.3), 7, 0.17 * (1 - (i + 1) / 3.3)),
      );
    // The lesser ones at the wall's ends, on its ribs.
    const [x, y] = [e < 0 ? -8.8 : 8.9, 5.35];
    const at: To = ([a, b, c]) => to([x + a, y + b, 0.17 + c]);
    plate(
      s,
      at,
      [
        [-0.75, 0.15],
        [-0.5, -0.65],
        [0, -0.95],
        [0.5, -0.65],
        [0.75, 0.15],
        [0.4, 0.7],
        [-0.4, 0.7],
      ],
      { deep: 0.1 },
    );
    const side = frame(at([0, 0, 0.08]), Math.PI);
    skull(s, ([a, b, c]) => side([a, b, -c]), 1.6);
    cable(s, to([e * 1.2, 5.75, 0.12]), to([e * 5, 5.75, 0.12]), 0.2);
    cable(s, to([e * 5, 5.75, 0.12]), to([x - e * 0.6, 5.65, 0.2]), 0.2);
    // Hides laced in frames over the slits' heads.
    stretched(s, ([a, b, c]) => to([e * 5.95 + a, 3.28 + b, 0.12 + c]), 1.2, 1, 0.2 + e, true);
  }
};

export const hall = (s: Stuff, h: House): true => {
  const [log, timber] = [s.of('render', 1.4), s.of('wood', 0.7)];
  laidBark(log, 0, logOf(0, HQ.top), () => shell(log, forged(s, 1.1), h, laidUp(0, HQ.top)));
  plinth(s.of('bunker', 0.9), h, [
    [0.15, 0],
    [0.15, 0.6],
    [0.13, 0.92],
    [0, 1],
  ]);
  beam(forged(s, 1), h, 3.45, 0.26, 0.16);
  // Great posts at the corners in forged feet and collars; between the openings his armour's plates, one upon the
  // other, a line cut down each.
  for (const c of cornersOf(h)) {
    const [x, z, n, m] = c[Math.floor(c.length / 2)];
    const g = Math.hypot(n, m);
    const at = (y: number): Vec3 => [x - (0.26 * n) / g, y, z - (0.26 * m) / g];
    pole(timber, [at(0), at(HQ.top)], 0.43, 10);
    const [px, , pz] = at(0);
    boot(s, px, pz, 0.43, 1.5);
    collar(s, px, pz, 0.45, 3.2, 3.75);
    collar(s, px, pz, 0.45, 5.7, 6.4);
  }
  armour(s, h, 6.5, {
    k: 1.15,
    every: 3.2,
    // The door and its trophies, the banners.
    skip: [['s', 15, 23]],
  });
  // Two short ones between the slits and the banners, a line along the band over each slit.
  for (const x of [14.66, 23.34]) {
    const to: To = ([a, b, c]) => [x + a, b, h.z1 + c];
    rib(s, to, 0, 3.2, 0.95, 2);
  }
  for (const [a, b] of [
    [11, 14],
    [24, 27],
  ]) {
    const to: To = ([p, q, c]) => [p, q, h.z1 + c];
    line(
      s,
      to,
      [
        [a, 3.4],
        [a + 1.1, 3.4],
        [a + 1.25, 3.5],
        [b, 3.5],
      ],
      0.165,
    );
  }
  const half = (h.z1 - h.z0) / 2;
  const alloy = forged(s, 1);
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
  // Forged scales along the eave, shingles over them.
  const scale: Row = [-GABLE, -0.6, 6.71, 0.04];
  hip(
    h,
    [...under, slope[0], scale, ...slope.slice(1)],
    (side, r) =>
      side % 2 && r > 1 ? undefined : r < 2 || r === 2 ? alloy : r === 3 ? shingle : turf,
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
      // A forged blade in place of a carved prow, a line down its flat.
      const top = edge.at(-1)!;
      const horn: Vec3[] = [
        [top[0], top[1] - 0.7, top[2] + w * 0.55],
        [top[0] + e * 0.05, top[1] + 0.55, mid - w * 0.5],
        [top[0] + e * 0.12, top[1] + 1.5, mid - w * 0.85],
        [top[0] + e * 0.2, top[1] + 2.5, mid - w * 0.6],
      ];
      blade(alloy, horn, [0.3, 0.34, 0.24, 0], 0.13, [1, 0, 0]);
      // Plates over the boards' lower end.
      blade(
        alloy,
        [edge[2], edge[1], edge[0]].map(([a, b, c]): Vec3 => [a + e * 0.02, b, c]),
        [0.12, 0.3, 0.2],
        0.22,
        [1, 0, 0],
      );
    }
    const face = frame([x, 9.6, mid], e > 0 ? -Math.PI / 2 : Math.PI / 2);
    skull(s, ([a, b, c]) => face([a, b, -c - 0.1]), 2.9);
  }
  // Forged ribs that hold the turf, a log along the eave.
  ribs(
    forged(s, 0.9),
    h,
    slope.map(([dx, dz, y, l]): Row => [dx, dz, y + 0.1, l ?? 0]),
    2.3,
    0.13,
    [0, 2],
    3,
  );
  const { x0, x1 } = h;
  for (const w of [-1, 1]) {
    const z = mid + w * (half + OVER);
    // The eave's beam, a broken line down it.
    slab(alloy, [x0 - GABLE, 5.84, z - 0.13], [x1 + GABLE, 6.14, z + 0.13], 0.06);
    if (w > 0) {
      for (let x = x0 - 0.6, i = 0; x < x1 - 1; x += 3.1, i++) {
        const l = i % 3 ? 2.2 : 1.1;
        line(
          s,
          undefined,
          [
            [x, 5.99],
            [x + l, 5.99],
          ],
          z + 0.135,
          0.05,
        );
      }
    }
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
  const up = (t: number) => Math.abs(t) ** 3;
  spine(s, [x0 - GABLE + 0.5, x1 + GABLE - 0.5], mid, t => RIDGE + 0.12 + up(t), {
    down: t => [
      [half - 6, slope[3][2] + 0.6 * up(t) + 0.42],
      [half - 3.4, slope[2][2] + 0.3 * up(t) + 0.12],
    ],
  });
  door(s, h.z1);
  return true;
};
