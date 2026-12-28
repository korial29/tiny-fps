// The Krigare's stores in the first fort's boxes: log piles for the sandbags, ale barrels for the drums, vats for the
// tanks, log strong rooms on runners for the containers, field stone and stakes for the cast barriers.
import { TEX } from '../../../../shared/types';
import { roundBox, swept } from '../../../shape/rounded';
import type { Ink } from '../../../yard/kit';
import { rod, slab } from '../../../yard/kit';
import { block as cast } from '../../props/furniture';
import type { Piece } from '../../props/piece';
import { frame } from '../../../yard/kit';
import { chance } from '../../stuff';
import type { Stuff } from '../../stuff';
import { cask, four, round, vatOf } from '../cask';
import { hip } from '../roof';
import type { Row } from '../roof';
import { laidUp, logOf } from './hall';
import { PELT } from './data';
import { bone, laidBark, palisade, skull, pole } from './logs';

/** Logs piled between stakes, their cut ends pale. */
export const pile = (_: number[], s: Stuff, { l, w, h, to, at }: Piece) => {
  const rows = Math.max(2, Math.round(h / 0.36));
  const r = h / (2 * rows);
  const n = Math.max(1, Math.floor(w / (2 * r)));
  const step = n > 1 ? (w - 2 * r) / (n - 1) : 0;
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < n; i++) {
      const c = chance(at[0] + i, at[1] + j);
      const z = (i - (n - 1) / 2) * step;
      const y = r + j * r * 2;
      const [a, b] = [-l / 2 + 0.14 * c, l / 2 - 0.14 * (1 - c)];
      const k: Ink = { ...s.of('wood', 0.7 + 0.35 * c), to };
      pole(
        k,
        [
          [a, y, z],
          [b, y, z],
        ],
        r * 1.03,
        8,
      );
      for (const [x, e] of [
        [a, -1],
        [b, 1],
      ]) {
        rod({ ...s.of('sack', 1.25, TEX.WALL), to }, [x, y, z], [x + e * 0.012, y, z], r * 0.98, 8);
      }
    }
  }
  const stake: Ink = { ...s.of('wood', 0.8), to };
  for (const x of [-l / 2 + 0.45, l / 2 - 0.45]) {
    for (const e of [-1, 1]) {
      rod(stake, [x, 0, e * (w / 2 - 0.02)], [x, h + 0.12, e * (w / 2 - 0.02)], 0.06, 6, 0.045);
    }
    pole(
      { ...s.of('sack', 0.8, TEX.FABRIC), to },
      [
        [x, h + 0.03, -w / 2],
        [x, h + 0.03, w / 2],
      ],
      0.03,
      4,
    );
  }
};

/** Barrels, bellied, in iron. */
export const barrels = (_: number[], s: Stuff, p: Piece) =>
  four(p, (x, z, r, i) => {
    const wood: Ink = { ...s.of('wood', 0.8 + 0.3 * chance(p.at[0], p.at[1], i)), to: p.to };
    const iron: Ink = { ...s.of('iron', 0.9, TEX.METAL), to: p.to };
    cask(wood, iron, round(x, z, r), [0, p.h], 0.07, [0.12, 0.36, 0.64, 0.88]);
  });

/** A vat for the hunt's brew: staves, wide bands, a skull and tusks on it. */
export const vat = (_: number[], s: Stuff, p: Piece) => {
  const { h, l, w, to } = p;
  cask(
    { ...s.of('wood', 0.95), to },
    { ...s.of('iron', 0.9, TEX.METAL), to },
    vatOf(p),
    [0, h],
    0.03,
    [0.07, 0.36, 0.66, 0.93],
    0.075,
  );
  for (const e of [-1, 1]) {
    const f = frame([0, h * 0.56, e * (w / 2 + 0.01)], e > 0 ? Math.PI : 0);
    skull(s, ([x, y, z]) => to(f([x, y, -z])), Math.min(1.5, l * 0.45));
  }
};

/** A strong room on runners: logs, iron bands, a low roof of hides on poles, horns at its ends. */
export const strong = (_: number[], s: Stuff, { l, w, h, to, at }: Piece) => {
  const [a, b] = [l / 2, w / 2];
  const timber: Ink = { ...s.of('wood', 0.8), to };
  const iron: Ink = { ...s.of('iron', 0.95, TEX.METAL), to };
  const eave = h - 0.5;
  for (const e of [-1, 1]) {
    pole(
      timber,
      [
        [-a + 0.04, 0.13, e * (b - 0.2)],
        [a - 0.04, 0.13, e * (b - 0.2)],
      ],
      0.13,
      8,
    );
  }
  slab({ ...s.of('soot', 0.6), to }, [-a + 0.2, 0, -b + 0.3], [a - 0.2, 0.3, b - 0.3], 0.02);
  const plan = roundBox(-a + 0.13, a - 0.13, -b + 0.13, b - 0.13, 0.12, 2);
  const logs: Ink = { ...s.of('render', 0.95), to };
  const each = logOf(0.24, eave);
  // The way over a log's round, longer than its height.
  const over = 0.44 * each + 2 * Math.hypot(0.11, 0.28 * each);
  laidBark(logs, 0.24, over, () => swept(logs, plan, laidUp(0.24, eave)));
  for (const y of [0.62, eave - 0.32]) {
    swept(iron, plan, [
      [0.09, y - 0.08],
      [0.13, y - 0.07],
      [0.13, y + 0.07],
      [0.09, y + 0.08],
    ]);
  }
  for (const x of [-a + 0.1, a - 0.1]) {
    for (const z of [-b + 0.1, b - 0.1]) {
      pole(
        timber,
        [
          [x, 0.2, z],
          [x, eave, z],
        ],
        0.1,
        7,
      );
    }
  }
  const q = { x0: -a, x1: a, z0: -b, z1: b };
  const rows: Row[] = [
    [0.1, 0.1, eave],
    [0, 0, eave - 0.04],
    [0, 0, eave + 0.05],
    [0.15, b * 0.5, h - 0.14],
    [0.25, b - 0.03, h],
  ];
  const dyed = chance(...at, 7) < 0.4;
  const hide: Ink = { ...s.of(dyed ? 'rust' : 'sack', 1.52, PELT), to };
  hip(q, rows, (_side, r) => (r < 2 ? timber : hide), 2);
  pole(
    timber,
    [
      [-a + 0.06, h + 0.04, 0],
      [a - 0.06, h + 0.04, 0],
    ],
    0.08,
    6,
  );
  const f = frame([a - 0.02, 1.35, 0], -Math.PI / 2);
  skull(s, ([x, y, z]) => to(f([x, y, -z])), 1.05);
};

/** Field stone, a log over it; the tall ones carry stakes. */
export const rough = (o: number[], s: Stuff, p: Piece) => {
  const { l, w, h, to } = p;
  if (w > 1.5) {
    cast(o, s, p);
    return;
  }
  const [a, b] = [l / 2, w / 2];
  const tall = h > 1.4;
  const y = tall ? 0.9 : h - 0.26;
  const plan = roundBox(-a, a, -b, b, 0.16, 2);
  swept(
    { ...s.of('bunker', 1), to },
    plan,
    [
      [-0.01, 0],
      [0, y * 0.4],
      [-0.03, y * 0.8],
      [-0.12, y],
    ],
    true,
  );
  if (!tall) {
    pole(
      { ...s.of('wood', 0.9), to },
      [
        [-a, h - 0.17, 0],
        [a, h - 0.17, 0],
      ],
      0.18,
      9,
    );
    for (const x of [-a + 0.4, a - 0.4]) {
      pole(
        { ...s.of('iron', 0.9, TEX.METAL), to },
        [
          [x - 0.06, h - 0.17, 0],
          [x + 0.06, h - 0.17, 0],
        ],
        0.2,
        9,
      );
    }
    return;
  }
  // In the world's axes: long along x, as the only tall one stands.
  const at = to([0, 0, 0]);
  const from = o.length;
  palisade(
    s,
    [
      [-a + 0.02, 0, 0, 1],
      [a - 0.02, 0, 0, 1],
    ],
    { y0: 0.7, y1: h - 0.42, r: 0.25, inset: 0, point: 0.4 },
  );
  for (let i = from; i < o.length; i += 10) {
    o[i] += at[0];
    o[i + 1] += at[1];
    o[i + 2] += at[2];
  }
  for (const e of [-1, 1]) {
    pole(
      { ...s.of('wood', 0.75), to },
      [
        [-a, h - 0.75, e * 0.27],
        [a, h - 0.75, e * 0.27],
      ],
      0.08,
      6,
    );
  }
  pole(
    bone(s, 0.65, to),
    [
      [-0.7, h - 0.6, b],
      [-0.2, h - 0.85, b + 0.04],
      [0.2, h - 0.85, b + 0.04],
      [0.7, h - 0.6, b],
    ],
    0.05,
    5,
  );
};
