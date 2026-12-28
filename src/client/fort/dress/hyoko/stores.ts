// The Hyoko's stores in the first fort's boxes: bales of rice straw for the sandbags, cedar tubs for the drums, a
// cistern for the tanks, sheds on skids for the containers, walls of plaster and stone for the cast barriers.
import { TEX } from '../../../../shared/types';

import { ring, roundBox, swept, tube } from '../../../shape/rounded';
import type { Vec3 } from '../../../mesh';
import type { Ink } from '../../../yard/kit';
import { facet, slab } from '../../../yard/kit';
import type { Piece } from '../../props/piece';
import { block as cast } from '../../props/furniture';
import { chance } from '../../stuff';
import type { Stuff } from '../../stuff';
import { cask, four, round, vatOf } from '../cask';
import { hip } from '../roof';
import type { Row } from '../roof';
import { upright } from '../walls';
import { snowInk } from './data';

/** Straw bales laid across, two courses squarely over each other so that they fill what stops a body, each tied twice; snow on the top one. */
export const bales = (_: number[], s: Stuff, { l, w, h, to, at }: Piece) => {
  const rows = 2;
  const r = h / rows / 2;
  const n = Math.round(l / (2 * r));
  const step = l / n;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < n; i++) {
      const x = -l / 2 + (i + 0.5) * step;
      const c = chance(at[0] + i, at[1] + j);
      const y = r + j * r * 2;
      const z = 0.05 * (c - 0.5);
      const k: Ink = { ...s.of('sack', 0.72 + 0.3 * c, TEX.FABRIC), to };
      const [a, b] = [z - w / 2 + 0.03, z + w / 2 - 0.03];
      const q = Math.min(r, step / 2) * 1.04;
      const ends: Vec3[] = [
        [x, y, a],
        [x, y, b],
      ];
      tube(k, ends, q, 8);
      for (const [e, way] of [
        [a, 1],
        [b, -1],
      ]) {
        const end = ring(x, y, q, 8).slice(0, -1);
        facet(
          { ...k, w: k.w + 0.25 },
          end.map(([u, v]): Vec3 => [u, v, e]),
          [x, y, e + way],
        );
      }
      for (const e of [-0.14, 0.14]) {
        const tie: Ink = { ...s.of('wood', 0.8, TEX.FABRIC), to };
        tube(
          tie,
          [
            [x, y, z + e * w * 1.2 - 0.02],
            [x, y, z + e * w * 1.2 + 0.02],
          ],
          r * 1.1,
          6,
        );
      }
    }
  }
  slab(
    { ...s.own(...snowInk), to },
    [-l / 2 + step / 2, h - 0.05, -w * 0.36],
    [l / 2 - step / 2, h + 0.02, w * 0.36],
    0.03,
  );
};

/** Cedar tubs, hooped in bamboo, a lid of straw on some. */
export const tubs = (_: number[], s: Stuff, p: Piece) => {
  four(p, (x, z, r, i) => {
    const { to, h, at } = p;
    const bound = chance(at[0], at[1], i) < 0.5;
    const wood: Ink = { ...(bound ? s.of('sack', 0.85, TEX.FABRIC) : s.of('wood', 1.15)), to };
    const hoop: Ink = { ...(bound ? s.of('wood', 0.8) : s.of('sack', 0.95)), to };
    cask(wood, hoop, round(x, z, r), [0, h], bound ? 0.05 : 0.02, [0.2, 0.5, 0.8]);
  });
};

/** A cistern: staves, thick rope hoops, a boarded lid under snow. */
export const cistern = (_: number[], s: Stuff, p: Piece) => {
  const { h, to } = p;
  const plan = vatOf(p);
  cask(
    { ...s.of('wood', 1), to },
    { ...s.of('sack', 0.75, TEX.FABRIC), to },
    plan,
    [0, h - 0.18],
    0.02,
    [0.08, 0.35, 0.65, 0.92],
    0.06,
  );
  swept(
    { ...s.own(...snowInk), to },
    plan,
    [
      [-0.06, h - 0.2],
      [-0.04, h - 0.1],
      [-0.4, h],
      [-1.2, h + 0.04],
    ],
    true,
  );
};

/** A freight shed on skids: dark boards in lacquered posts, a low tiled roof under snow, a bar across its doors. */
export const shedOn = (_: number[], s: Stuff, { l, w, h, to, at }: Piece) => {
  const [a, b] = [l / 2, w / 2];
  const red = chance(...at) < 0.5;
  const board: Ink = { ...s.of('wood', 0.95), to };
  const post: Ink = { ...(red ? s.of('rust', 1) : s.of('soot', 1.6, TEX.WALL)), to };
  const eave = h - 0.42;
  slab({ ...s.of('soot', 0.6), to }, [-a + 0.1, 0, -b + 0.12], [a - 0.1, 0.24, b - 0.12], 0.02);
  slab(board, [-a + 0.06, 0.2, -b + 0.08], [a - 0.06, eave, b - 0.08], 0.03);
  for (const z of [-b + 0.1, b - 0.1]) {
    slab(post, [-a, 0.02, z - 0.1], [a, 0.24, z + 0.1], 0.04);
    slab(post, [-a, eave - 0.14, z - 0.1], [a, eave, z + 0.1], 0.03);
    const n = Math.round(l / 1.5);
    for (let i = 0; i <= n; i++) {
      const x = -a + 0.1 + ((l - 0.2) * i) / n;
      upright(post, () =>
        slab(post, [x - 0.08, 0.2, z - 0.09], [x + 0.08, eave - 0.1, z + 0.09], 0.03),
      );
    }
  }
  // Its doors' bar and plates.
  const brass: Ink = { ...s.of('sack', 0.8, TEX.STEEL), to };
  slab(post, [a - 0.07, 1.05, -b + 0.2], [a, 1.2, b - 0.2], 0.03);
  slab(brass, [a - 0.05, 0.95, -0.14], [a + 0.01, 1.3, 0.14], 0.02);
  const q = { x0: -a, x1: a, z0: -b, z1: b };
  const rows: Row[] = [
    [0, 0, eave],
    [0, 0, eave + 0.08],
    [0.12, b * 0.55, h - 0.16],
    [0.2, b - 0.02, h],
  ];
  const tile: Ink = { ...s.of('iron', 1), to };
  hip(q, rows, () => tile, 1);
  const up = ([dx, dz, y]: Row): Row => [dx, dz, y + 0.05];
  hip(
    q,
    [[0.05, 0.3, h - 0.32], ...rows.slice(2).map(up)],
    () => ({ ...s.own(...snowInk), to }),
    1,
  );
  tube(
    tile,
    [
      [-a + 0.1, h + 0.03, 0],
      [a - 0.1, h + 0.03, 0],
    ],
    0.07,
    6,
  );
};

/** A cast barrier as a garden wall: stone under plaster, a coping of tiles; the plinth stays a stone. */
export const garden = (o: number[], s: Stuff, p: Piece) => {
  const { l, w, h, to } = p;
  if (w > 1.5) {
    cast(o, s, p);
    return;
  }
  const [a, b] = [l / 2, w / 2];
  const plan = roundBox(-a, a, -b, b, 0.08, 1);
  const low = h < 1.4;
  const foot = low ? h - 0.24 : 0.6;
  swept({ ...s.of('bunker', 0.95), to }, plan, [
    [0, 0],
    [-0.02, foot * 0.6],
    [-0.08, foot],
  ]);
  if (!low) {
    swept({ ...s.of('wall', 1), to }, plan, [
      [-0.08, foot],
      [-0.08, h - 0.34],
    ]);
    const timber: Ink = { ...s.of('wood', 0.8), to };
    const n = Math.round(l / 1.8);
    for (let i = 0; i <= n; i++) {
      const x = -a + 0.14 + ((l - 0.28) * i) / n;
      upright(timber, () =>
        slab(timber, [x - 0.07, foot, -b + 0.03], [x + 0.07, h - 0.3, b - 0.03], 0.02),
      );
    }
  }
  swept(
    { ...s.of('iron', 1), to },
    plan,
    [
      [-0.1, h - 0.34],
      [0, h - 0.28],
      [0, h - 0.2],
      [-b * 0.8, h - 0.04],
    ],
    true,
  );
  swept(
    { ...s.own(...snowInk), to },
    plan,
    [
      [-0.08, h - 0.17],
      [-0.09, h - 0.1],
      [-b * 0.8, h + 0.01],
    ],
    true,
  );
};
