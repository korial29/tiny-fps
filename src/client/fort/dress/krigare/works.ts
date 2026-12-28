// The Krigare's gate of logs under a great skull, their hall for carts, their bridge hung with hides.
import { BRIDGE, GATE, PIERS, SHED, WALL } from '../../../../shared/fort/data';
import { TEX } from '../../../../shared/types';
import type { Vec3 } from '../../../mesh';
import { arc, patch, swept } from '../../../shape/rounded';
import type { Ink } from '../../../yard/kit';
import { frame, rod, slab } from '../../../yard/kit';
import type { Stuff } from '../../stuff';
import { hip, ribs } from '../roof';
import type { Row } from '../roof';
import { upright } from '../walls';
import { stretched } from './home';
import { PELT } from './data';
import { blade, boot, cable, collar, facing, forged, line, mark, plate, shield } from './alloy';
import type { To } from './alloy';
import { bark, bone, skull, pole } from './logs';

/** Half logs side by side on a leaf's face at `z` that looks to `way`, three bands over them. */
const leaf = (s: Stuff, x0: number, x1: number, z: number, way: 1 | -1) => {
  const n = Math.round((x1 - x0) / 0.36);
  const r = (x1 - x0) / n / 2;
  for (let i = 0; i < n; i++) {
    const x = x0 + r * (2 * i + 1);
    const k = s.of('wood', 0.85 + 0.25 * ((i * 7) % 3) * 0.5);
    const e = (way * Math.PI) / 2;
    bark(k, () =>
      upright(k, () =>
        swept(k, arc(x, z - way * r * 0.5, r, e - 1.05, e + 1.05, 4), [
          [0, 0.06],
          [0, GATE.lintel - 0.06],
        ]),
      ),
    );
  }
  // Forged straps, pointed, over a keel up its middle, a line down it.
  const mid = (x0 + x1) / 2;
  const to = facing([mid, 0, z], [0, way]);
  const w = (x1 - x0) / 2 - 0.03;
  for (const y of [0.55, 3.45]) {
    plate(
      s,
      to,
      [
        [-w, y - 0.2],
        [w, y - 0.2],
        [w, y + 0.1],
        [w * 0.3, y + 0.26],
        [-w * 0.3, y + 0.26],
        [-w, y + 0.1],
      ],
      { deep: 0.12, cut: 0.05 },
    );
  }
  plate(s, to, shield(0.42, 0.5, 3.5, 0.42, 0.2), { deep: 0.145, cut: 0.06, light: 1.05 });
  mark(s, to, [0, 2], 0.62, x0 > 0 ? 1 : 2, 0.15);
  line(
    s,
    to,
    [
      [0, 0.9],
      [0, 1.5],
    ],
    0.15,
  );
  line(
    s,
    to,
    [
      [0, 2.5],
      [0, 3.1],
    ],
    0.15,
  );
};

export const gate = (_: number[], s: Stuff) => {
  leaf(s, GATE.x0, GATE.leaf, WALL.half + 0.6, 1);
  leaf(s, GATE.x0, GATE.leaf, WALL.half + 0.3, -1);
  leaf(s, GATE.x1 + 0.1, GATE.x1 + 2.5, WALL.out + 0.06, 1);
  const [log, alloy] = [s.of('wood', 0.95), forged(s, 1.05)];
  for (const [z, way] of [
    [WALL.half, -1],
    [WALL.out, 1],
  ]) {
    for (const [x, e] of [
      [GATE.x0 - 0.28, -1],
      [GATE.x1 + 0.28, 1],
    ]) {
      // Great posts in forged feet and collars, a blade out of each like his wrist's.
      pole(
        log,
        [
          [x, 0, z],
          [x, 6, z],
        ],
        0.27,
        9,
      );
      boot(s, x, z, 0.27, 1.5);
      collar(s, x, z, 0.28, 2.3, 2.75);
      collar(s, x, z, 0.3, 4.5, 5.9);
      blade(
        alloy,
        [
          [x, 5.6, z + way * 0.1],
          [x + e * 0.2, 6.7, z + way * 0.3],
          [x + e * 0.75, 7.7, z + way * 0.65],
          [x + e * 1.7, 8.5, z + way * 1],
        ],
        [0.26, 0.32, 0.24, 0],
        0.12,
        [0, 0.2, way],
      );
      const face = facing([x, 0, z + way * 0.33], [0, way]);
      plate(s, face, shield(0.2, 2.9, 4.45, 0.24), { z: -0.12, deep: 0.12 });
      line(
        s,
        face,
        [
          [0, 3.1],
          [0, 3.55],
          [0.07, 3.7],
          [0.07, 4.2],
        ],
        0.006,
      );
      // A tusk hung on each, over a man's head.
      const tusk = bone(s, 1.15, p => p);
      const path: Vec3[] = [
        [x - e * 0.1, 4.7, z + way * 0.3],
        [x - e * 0.75, 4.75, z + way * 0.42],
        [x - e * 1.35, 5.1, z + way * 0.46],
        [x - e * 1.6, 5.7, z + way * 0.42],
      ];
      path
        .slice(1)
        .forEach((q, i) =>
          rod(tusk, path[i], q, 0.15 * (1 - i / 3.3), 7, 0.15 * (1 - (i + 1) / 3.3)),
        );
    }
    pole(
      log,
      [
        [GATE.x0 - 0.9, GATE.lintel + 0.27, z + way * 0.08],
        [GATE.x1 + 0.9, GATE.lintel + 0.27, z + way * 0.08],
      ],
      0.27,
      9,
    );
    // The lintel's plates, cut with marks; the great skull in blades between them, cables from it along the wall.
    const to = facing([0, 0, z + way * 0.08], [0, way]);
    for (const e of [-1, 1]) {
      const half: To = ([a, b, c]) => to([e * a, b, c]);
      plate(
        s,
        half,
        [
          [0.75, 3.98],
          [2.75, 3.98],
          [3.1, 4.25],
          [2.75, 4.68],
          [1, 4.82],
        ],
        { z: 0.1, deep: 0.22, cut: 0.07 },
      );
      for (const i of [0, 1, 2]) {
        mark(s, half, [1.2 + i * 0.55, 4.34], 0.42, i + (e > 0 ? 1 : 2), 0.325);
      }
      for (const [a, l] of [
        [0.5, 1],
        [1.05, 0.72],
      ]) {
        blade(
          alloy,
          [
            [e * a, 4.6, z + way * 0.1],
            [e * a * 1.45, 4.6 + 1.3 * l, z + way * 0.12],
            [e * a * 1.5, 4.6 + 2.3 * l, z + way * 0.16],
          ],
          [0.2, 0.26, 0],
          0.07,
          [0, 0, 1],
        );
      }
      cable(s, to([e * 0.5, 5.1, 0.12]), to([e * 3.2, 5.2, 0.1]), 0.4);
    }
    const face = frame([0, 5.25, z + way * 0.16], way > 0 ? Math.PI : 0);
    skull(s, ([a, b, c]) => face([a, b, -c]), 2.3);
  }
  // Hides pegged out on the wall, one on each side of the gate outside, over the leaf's reach.
  for (const [x, i] of [
    [-10.4, 0.2],
    [6.75, 1.6],
  ]) {
    stretched(s, ([a, b, c]) => [x + a, 2.7 + b, WALL.out + 0.14 + c], 1.15, 1.35, i);
  }
};

/** The motor pool: trunks with their forks for posts, a turf roof on poles. */
export const shed = (s: Stuff) => {
  const { x0, x1, z0, z1, under, top } = SHED;
  const [log, turf] = [s.of('wood', 0.9), s.own(0.95, TEX.STONE)];
  const alloy = forged(s, 1);
  for (const x of [x0 + 0.15, 26.05, 31.15]) {
    for (const z of [z0 + 0.15, z1 - 0.15]) {
      pole(
        log,
        [
          [x, 0, z],
          [x, under, z],
        ],
        0.19,
        9,
      );
      boot(s, x, z, 0.19, 0.95);
      collar(s, x, z, 0.2, under - 1.35, under - 0.95);
      const way = z < (z0 + z1) / 2 ? 1 : -1;
      rod(log, [x, under - 1.1, z], [x, under - 0.05, z + way * 0.95], 0.1, 6, 0.08);
    }
  }
  const half = (z1 - z0) / 2;
  const rows: Row[] = [
    [0.5, 0.5, under],
    [-0.55, -0.6, under - 0.08],
    [-0.55, -0.6, under + 0.12],
    [0.2, 0.3, top + 0.3],
    [1.6, 2.5, 5.1],
    [2.4, half - 0.02, 6],
  ];
  hip(SHED, rows, (_, r) => (r < 3 ? log : turf), 5);
  ribs(
    alloy,
    SHED,
    rows.slice(2).map(([a, b, y]): Row => [a, b, y + 0.08]),
    2.4,
    0.09,
    [0, 2],
    4,
  );
  const mid = (z0 + z1) / 2;
  pole(
    log,
    [
      [x0 + 2, 6.08, mid],
      [x1 - 2, 6.08, mid],
    ],
    0.18,
    7,
  );
  for (const [x, e] of [
    [x0 + 2, -1],
    [x1 - 2, 1],
  ]) {
    blade(
      alloy,
      [
        [x - e * 0.5, 6.1, mid],
        [x + e * 0.5, 6.5, mid],
        [x + e * 1.2, 7.3, mid],
        [x + e * 1.25, 8.2, mid],
      ],
      [0.2, 0.32, 0.24, 0],
      0.11,
      [0, 0, 1],
    );
  }
  // Over the way in, from the yard: a skull on the eave's log.
  pole(
    log,
    [
      [x0 - 0.1, under + 0.14, z0 - 0.1],
      [x0 - 0.1, under + 0.14, z1 + 0.1],
    ],
    0.16,
    7,
  );
  const f = frame([x0 - 0.3, under + 0.45, mid], Math.PI / 2);
  skull(s, ([a, b, c]) => f([a, b, -c]), 1.4);
};

export const bridge = (s: Stuff) => {
  const { x0, x1, z0, z1, under, side } = BRIDGE;
  const [log, alloy] = [s.of('wood', 0.95), forged(s, 1.05)];
  for (const [z, out] of [
    [z0, -1],
    [z1, 1],
  ]) {
    const Z = (o: number) => z + out * o;
    const planked = (o0: number, o1: number, k: Ink) =>
      slab(
        k,
        [x0, under + 0.12, Math.min(Z(o0), Z(o1))],
        [x1, side - 0.06, Math.max(Z(o0), Z(o1))],
        0.02,
      );
    planked(0.14, 0.18, s.of('wood', 0.75));
    planked(-0.02, 0.02, s.of('wood', 0.75));
    pole(
      log,
      [
        [x0 + 0.05, side - 0.02, Z(0.075)],
        [x1 - 0.05, side - 0.02, Z(0.075)],
      ],
      0.14,
      8,
    );
    pole(
      log,
      [
        [x0 + 0.05, under + 0.04, Z(0.1)],
        [x1 - 0.05, under + 0.04, Z(0.1)],
      ],
      0.18,
      8,
    );
    for (let x = x0 + 1.5, i = 0; x < x1; x += 1.9, i++) {
      rod(alloy, [x, under - 0.12, Z(0.2)], [x, side + 0.32, Z(0.2)], 0.1, 4, 0.03);
      if (i % 3 === 1 && x + 1.9 < x1) {
        // A hide over the rail, between two posts.
        const hide = s.of(i % 2 ? 'sack' : 'rust', 1.76, PELT);
        const f = (a: number, y: number, o: number) =>
          [[x + 0.25 + a, y, Z(o)] as Vec3, [0, 0, out] as Vec3, a, y] as const;
        const foot = (a: number) => side - 0.95 + 0.16 * Math.abs(Math.sin(a * 4.3));
        for (let j = 0; j < 5; j++) {
          const [p, q] = [(1.4 * j) / 5, (1.4 * (j + 1)) / 5];
          const face = [
            f(p, foot(p), 0.24),
            f(q, foot(q), 0.24),
            f(q, side + 0.13, 0.2),
            f(p, side + 0.13, 0.2),
          ];
          patch(hide, out > 0 ? face : [...face].reverse());
        }
      }
    }
  }
  for (const x of PIERS) {
    pole(
      log,
      [
        [x, 0.5, -16],
        [x, under, -16],
      ],
      0.27,
      10,
    );
    boot(s, x, -16, 0.28, 1.4);
    collar(s, x, -16, 0.28, 2.15, 2.55);
    for (const e of [-1, 1]) {
      rod(log, [x, under - 0.95, -16], [x, under - 0.05, -16 + e * 0.9], 0.11, 6, 0.09);
      rod(log, [x, under - 0.95, -16], [x + e * 1.1, under - 0.05, -16], 0.11, 6, 0.09);
    }
  }
};
