// What the station's stalls sell and what the looters left of it (stalls.ts).
import type { Box } from '../../../shared/revolt/data';
import type { Vec3 } from '../../mesh';
import { block, ring, swept, tube } from '../../shape/rounded';
import { sheet } from '../../shape/sheet';
import { facet, rod, slab } from '../../yard/kit';
import { CHROME, LACQUER, paint, pose, scale } from '../kit';
import type { Dice, Rgb, Site, To } from '../kit';
import { worn } from '../shops/front';
import { papers } from '../shops/stuff';

export type Kind = 'fruit' | 'papers' | 'flowers' | 'fish' | 'bread' | 'desk';
export const WARES: readonly (readonly [Kind, Rgb, Rgb])[] = [
  ['fruit', [0.07, 0.17, 0.08], [0.1, 0.34, 0.13]],
  ['papers', [0.17, 0.05, 0.035], [0.44, 0.07, 0.05]],
  ['flowers', [0.16, 0.1, 0.16], [0.42, 0.2, 0.34]],
  ['fish', [0.06, 0.12, 0.18], [0.1, 0.26, 0.42]],
  ['bread', [0.22, 0.12, 0.05], [0.5, 0.3, 0.08]],
  ['desk', [0.13, 0.065, 0.032], [0, 0, 0]],
];

/** A round fruit, a bun, a head of a flower. */
export const ball = (s: Site, [x, y, z]: Vec3, r: number, rgb: Rgb, flat = 1, to?: To) => {
  const [n, m] = s.coarse ? [5, 3] : [8, 5];
  sheet(paint(s.out, rgb, LACQUER, to), m, n, (i, j) => {
    const [a, b] = [(Math.PI * i) / m, (2 * Math.PI * j) / n];
    return [
      x + r * Math.sin(a) * Math.cos(b),
      y - r * flat * Math.cos(a),
      z + r * Math.sin(a) * Math.sin(b),
    ];
  });
};

/** A shallow box of slats tipped to the buyer, half emptied. */
const tray = (s: Site, at: To, rgb: Rgb, goods: Rgb, d: Dice, left: number, r = 0.055) => {
  const k = paint(s.out, worn(rgb, 5), undefined, at);
  const [w, l] = [0.3, 0.24];
  if (s.coarse) {
    slab(k, [-w, 0, -l], [w, 0.1, l]);
    if (left > 0.3) {
      slab(
        paint(s.out, goods, LACQUER, at),
        [-w + 0.03, 0.1, -l + 0.03],
        [w - 0.03, 0.13, l - 0.03],
      );
    }
    return;
  }
  slab(k, [-w, 0, -l], [w, 0.02, l]);
  for (const [a, b] of [
    [
      [-w, 0, -l],
      [w, 0.12, -l + 0.02],
    ],
    [
      [-w, 0, l - 0.02],
      [w, 0.12, l],
    ],
    [
      [-w, 0, -l],
      [-w + 0.02, 0.12, l],
    ],
    [
      [w - 0.02, 0, -l],
      [w, 0.12, l],
    ],
  ] as [Vec3, Vec3][]) {
    slab(k, a, b, 0.005);
  }
  for (let i = 0; i < 20; i++) {
    if (d() < left) {
      const [x, z] = [-0.23 + (i % 5) * 0.115, -0.17 + Math.floor(i / 5) * 0.115];
      ball(
        s,
        [x + d(-0.01, 0.01), 0.02 + r, z + d(-0.01, 0.01)],
        r,
        scale(goods, d(0.75, 1.2)),
        0.95,
        at,
      );
    }
  }
};

export const FRUIT: readonly Rgb[] = [
  [0.55, 0.05, 0.035],
  [0.65, 0.28, 0.03],
  [0.3, 0.42, 0.06],
  [0.6, 0.5, 0.06],
  [0.2, 0.05, 0.16],
];

export const goods = (s: Site, kind: Kind, [x0, x1, , h, z0, z1]: Box, d: Dice) => {
  const mid = (z0 + z1) / 2;
  const n = Math.round((x1 - x0) / 0.66);
  const put = (i: number, y = 0, yaw = 0, pitch = 0) =>
    pose([x0 + ((x1 - x0) * (i + 0.5)) / n, h + y, mid], yaw, 0, pitch);
  if (kind === 'fruit') {
    for (let i = 0; i < n; i++) {
      if (d() > 0.2) {
        tray(
          s,
          put(i, 0.03, d(-0.15, 0.15), 0.16),
          [0.34, 0.24, 0.12],
          FRUIT[i % 5],
          d,
          d(0.1, 0.95),
        );
      }
    }
  } else if (kind === 'bread') {
    for (let i = 0; i < n; i++) {
      if (d() > 0.3) {
        tray(
          s,
          put(i, 0.02, d(-0.3, 0.3)),
          [0.25, 0.15, 0.07],
          [0.46, 0.24, 0.08],
          d,
          d(0, 0.5),
          0.07,
        );
      }
    }
  } else if (kind === 'papers') {
    for (let i = 0; i < n * 2; i++) {
      const at = pose([x0 + 0.25 + i * 0.33, h, mid + d(-0.2, 0.2)], d(-0.2, 0.2));
      const t = d(0.02, 0.24);
      const rgb = scale([0.42, 0.4, 0.35], d(0.7, 1.1));
      for (let y = 0; y < t; y += 0.05) {
        const o = d(-0.012, 0.012);
        slab(
          paint(s.out, scale(rgb, d(0.8, 1)), undefined, at),
          [-0.13 + o, y, -0.18],
          [0.13 + o, Math.min(t, y + 0.046), 0.18],
          0.008,
        );
      }
      if (d() > 0.4) {
        slab(
          paint(s.out, scale(FRUIT[i % 5], 0.8), LACQUER, at),
          [-0.1, t, -0.14],
          [0.1, t + 0.004, 0.02],
        );
      }
    }
  } else if (kind === 'flowers') {
    for (let i = 0; i < n; i++) {
      const at = put(i, 0, 0);
      const zinc = paint(s.out, worn([0.3, 0.31, 0.32], i), CHROME, at);
      const gone = d() < 0.25;
      if (!gone) {
        swept(zinc, ring(0, 0, 0.1, 14), [
          [0, 0],
          [0.03, 0.22],
          [0.045, 0.23],
          [0.03, 0.24],
          [0, 0.1],
        ]);
      }
      for (let j = 0; j < (gone ? 3 : s.coarse ? 5 : 11); j++) {
        const [a, r, y] = [d(0, 6.3), d(0.08, 0.26), d(0.42, 0.62)];
        const tip: Vec3 = gone
          ? [d(-0.25, 0.25), 0.03, d(-0.3, 0.3)]
          : [r * Math.cos(a), y, r * Math.sin(a)];
        const root: Vec3 = gone
          ? [tip[0] + 0.3, 0.01, tip[2] + 0.1]
          : [tip[0] * 0.25, 0.12, tip[2] * 0.25];
        rod(paint(s.out, [0.05, 0.16, 0.04], undefined, at), root, tip, 0.006, 3);
        ball(s, tip, d(0.03, 0.055), FRUIT[(i + (j % 2)) % 5], 0.7, at);
      }
    }
  } else if (kind === 'fish') {
    block(
      paint(
        s.out,
        p =>
          scale([0.5, 0.56, 0.6], 0.7 + 0.5 * Math.abs(Math.sin(p[0] * 41) * Math.sin(p[2] * 37))),
        LACQUER,
      ),
      [x0 + 0.2, h, z0 + 0.14],
      [x1 - 0.2, h + 0.1, z1 - 0.14],
      0.08,
      0.05,
    );
    for (let i = 0; i < (s.coarse ? 0 : 13); i++) {
      const at = pose(
        [d(x0 + 0.4, x1 - 0.4), h + 0.13, mid + d(-0.2, 0.2)],
        d(0.9, 2.2),
        0,
        d(-0.1, 0.1),
      );
      const skin = paint(
        s.out,
        ([, y], q) => (q[1] > 0.2 || y > h + 0.13 ? [0.16, 0.2, 0.24] : [0.5, 0.5, 0.48]),
        CHROME,
        at,
      );
      const l = d(0.13, 0.2);
      const m = s.coarse ? 4 : 9;
      sheet(skin, m, 8, (p, q) => {
        const t = p / m;
        const r = 0.05 * Math.sin(Math.PI * (0.06 + 0.9 * t)) ** 0.8;
        const a = (q * Math.PI) / 4;
        return [0.5 * r * Math.cos(a), r * Math.sin(a) * 0.9, -l + 2 * l * t];
      });
      for (const e of [-1, 1]) {
        facet(
          skin,
          [
            [0.004 * e, 0, l - 0.03],
            [0.004 * e, 0.06, l + 0.07],
            [0.004 * e, -0.05, l + 0.06],
          ],
          [-e, 0, l],
        );
      }
    }
  } else {
    // The desk's: a bell, a lamp out, a window's frame with no glass.
    const brass = paint(s.out, [0.42, 0.28, 0.09], CHROME);
    const a: Vec3 = [x0 + 0.35, h, z1 - 0.3];
    swept(brass, ring(a[0], a[2], 0.07, 14), [
      [0, h],
      [0, h + 0.03],
      [-0.03, h + 0.07],
      [-0.06, h + 0.085],
    ]);
    tube(
      brass,
      [
        [x0 + 0.12, h, mid],
        [x0 + 0.12, h + 0.7, mid],
        [x0 + 0.3, h + 0.92, mid],
        [x1 - 0.3, h + 0.92, mid],
        [x1 - 0.12, h + 0.7, mid],
        [x1 - 0.12, h, mid],
      ],
      0.025,
      7,
    );
    papers(s, [x0 + 0.2, z0 + 0.15], [x1 - 0.2, z1 - 0.15], 9, 8, () => h);
  }
};
