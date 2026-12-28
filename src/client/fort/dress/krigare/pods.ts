// The Krigare's stores in the first fort's boxes: forged pods bound in hide on a cradle of logs for the containers,
// small ones among the barrels.
import type { Vec3 } from '../../../mesh';
import { ring, swept } from '../../../shape/rounded';
import type { Ink } from '../../../yard/kit';
import { frame, rod, run, slab } from '../../../yard/kit';
import type { Piece } from '../../props/piece';
import { chance } from '../../stuff';
import type { Stuff } from '../../stuff';
import { cask, four, round } from '../cask';
import { turned } from '../walls';
import { cable, forged, line, mark, plate } from './alloy';
import type { To } from './alloy';
import { PELT } from './data';
import { den } from './den';
import { pole, skull } from './logs';

/** The pod's section, points (across, up): eight sides, `o` out of the hull. */
const hull = (b: number, h: number, o: number): [number, number][] => [
  [-b + 0.1 - o, 0.7],
  [-b + 0.1 - o, h - 0.55],
  [-b + 0.5 - o * 0.5, h - 0.08 + o],
  [b - 0.5 + o * 0.5, h - 0.08 + o],
  [b - 0.1 + o, h - 0.55],
  [b - 0.1 + o, 0.7],
  [b - 0.42 + o * 0.5, 0.3 - o],
  [-b + 0.42 - o * 0.5, 0.3 - o],
];

/** The container before the hall (shared/fort/data.ts), a beast's cage. */
const DEN = [26, -6.4] as const;

export const pod = (_: number[], s: Stuff, p0: Piece) => {
  const { l, w, h, to, at } = p0;
  if (Math.hypot(at[0] - DEN[0], at[1] - DEN[1]) < 0.1) {
    den(s, p0);
    return;
  }
  const [a, b] = [l / 2, w / 2];
  slab({ ...s.of('soot', 0.4), to }, [-a + 0.25, 0, -b + 0.35], [a - 0.25, 0.4, b - 0.35], 0.03);
  run(forged(s, 1, to), hull(b, h, 0), 0, -a + 0.05, a - 0.05, 0.14);
  // Hides wrapped round it, two thirds of its length, lashed; forged hoops at their ends.
  const c = chance(...at, 3);
  const [p, q] = c < 0.5 ? [-a + 0.55, a * 0.28] : [-a * 0.28, a - 0.55];
  const hide: Ink = { ...s.of(c < 0.4 ? 'rust' : 'sack', 1.35, PELT), to };
  run(hide, hull(b, h, 0.05), 0, p, q, 0.05);
  for (const x of [-a + 0.3, p, q, a - 0.3]) {
    run(forged(s, 1.3, to), hull(b, h, 0.09), 0, x - 0.1, x + 0.1, 0.03);
  }
  for (let i = 1; i < 4; i++) {
    const x = p + ((q - p) * i) / 4;
    const cord = hull(b, h, 0.065).slice(0, 6);
    cord
      .slice(1)
      .forEach(([z, y], j) =>
        rod({ ...s.of('soot', 1.2), to }, [x, cord[j][1], cord[j][0]], [x, y, z], 0.028, 3),
      );
  }
  for (const e of [-1, 1]) {
    // The cradle: a log on each side, held in forged chocks.
    pole(
      { ...s.of('wood', 0.9), to },
      [
        [-a + 0.04, 0.24, e * (b - 0.24)],
        [a - 0.04, 0.24, e * (b - 0.24)],
      ],
      0.23,
      8,
    );
    for (const x of [-a * 0.62, a * 0.62]) {
      rod(
        forged(s, 1.1, to),
        [x - 0.14, 0.24, e * (b - 0.24)],
        [x + 0.14, 0.24, e * (b - 0.24)],
        0.26,
        8,
      );
    }
    // On its bare third: marks, a line.
    const side: To = turned(to, e, b - 0.1);
    const [m, u] = c < 0.5 ? [(q + a) / 2, e] : [(p - a) / 2, e];
    mark(s, side, [m * u, h * 0.55], 0.5, 4 * c + e + 1, 0.012);
    line(
      s,
      side,
      [
        [m * u - 0.42, 0.86],
        [m * u + 0.1, 0.86],
        [m * u + 0.2, 0.96],
        [m * u + 0.42, 0.96],
      ],
      0.012,
    );
    // A hatch at the end; on one a skull over it.
    const end = frame([e * (a - 0.06), 0, 0], e > 0 ? -Math.PI / 2 : Math.PI / 2);
    const face: To = ([x, y, z]) => to(end([x, y, -z]));
    plate(
      s,
      face,
      [
        [-0.62, 0.62],
        [0.62, 0.62],
        [0.75, 1.3],
        [0.5, h - 0.45],
        [-0.5, h - 0.45],
        [-0.75, 1.3],
      ],
      { deep: 0.07, light: 1.15 },
    );
    if (e > 0) {
      skull(s, ([x, y, z]) => face([x, y + 1.42, z + 0.06]), 0.95);
    } else {
      line(
        s,
        face,
        [
          [-0.35, 0.85],
          [0.35, 0.85],
        ],
        0.075,
      );
      line(
        s,
        face,
        [
          [0, 1.05],
          [0, 1.7],
        ],
        0.075,
      );
    }
  }
};

/** Four in a box: casks in forged hoops, pods with a belt of hide. */
export const pots = (_: number[], s: Stuff, p: Piece) =>
  four(p, (x, z, r, i) => {
    const c = chance(p.at[0], p.at[1], i);
    if (i % 2) {
      const wood: Ink = { ...s.of('wood', 0.8 + 0.3 * c), to: p.to };
      cask(wood, forged(s, 1.1, p.to), round(x, z, r), [0, p.h], 0.07, [0.14, 0.86]);
      return;
    }
    const plan = ring(x, z, r - 0.03, 9);
    swept(
      forged(s, 1.05, p.to),
      plan,
      [
        [-0.05, 0],
        [0.03, 0.07],
        [0.03, 0.3],
        [-0.04, 0.34],
        [-0.04, p.h - 0.34],
        [0.03, p.h - 0.3],
        [0.03, p.h - 0.08],
        [-0.08, p.h],
      ],
      true,
    );
    swept({ ...s.of(c < 0.5 ? 'rust' : 'sack', 1.4, PELT), to: p.to }, plan, [
      [-0.04, 0.42],
      [0.01, 0.47],
      [0.01, p.h - 0.47],
      [-0.04, p.h - 0.42],
    ]);
  });

/** The vat's machine side: a gauge up each flank, a pipe over it. */
export const plumbed = (s: Stuff, { h, l, w, to }: Piece) => {
  const sides = [-1, 1].flatMap((e): To[] => [
    turned(to, e, w / 2 - 0.06),
    ([x, y, z]) => to([e * (l / 2 - 0.06 + z), y, -e * x]),
  ]);
  for (const side of sides) {
    for (const x of [-0.85, 0.85]) {
      plate(
        s,
        side,
        [
          [x - 0.13, 0.35],
          [x + 0.13, 0.35],
          [x + 0.13, h - 0.4],
          [x - 0.13, h - 0.4],
        ],
        { z: -0.25, deep: 0.33 },
      );
      line(
        s,
        side,
        [
          [x, 0.6],
          [x, x > 0 ? h * 0.42 : h * 0.62],
        ],
        0.085,
        0.05,
      );
    }
  }
  const path: Vec3[] = [
    [0, h * 0.7, -w / 2 + 0.1],
    [0, h + 0.05, -w / 2 + 0.35],
    [0, h + 0.05, w / 2 - 0.35],
    [0, h * 0.7, w / 2 - 0.1],
  ];
  path.slice(1).forEach((q, i) => rod(forged(s, 1.1, to), path[i], q, 0.09, 6));
  cable(s, to([0.5, h, 0.3]), to([0.9, h * 0.5, w / 2 - 0.02]), 0.1);
};
