// The Krigare's cover in the first fort's boxes: log piles in forged stakes for the sandbags, vats for the tanks,
// field stone, stakes and plates for the cast barriers. The pods are pods.ts'.
import { TEX } from '../../../../shared/types';
import { roundBox, swept } from '../../../shape/rounded';
import type { Ink } from '../../../yard/kit';
import { rod } from '../../../yard/kit';
import { block as cast } from '../../props/furniture';
import type { Piece } from '../../props/piece';
import { frame } from '../../../yard/kit';
import { chance } from '../../stuff';
import type { Stuff } from '../../stuff';
import { cask, vatOf } from '../cask';
import { palisade, skull, pole } from './logs';
import { forged, line, mark, plate, shield } from './alloy';
import { plumbed } from './pods';
import { turned } from '../walls';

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
  const stake = forged(s, 1.1, to);
  for (const x of [-l / 2 + 0.45, l / 2 - 0.45]) {
    for (const e of [-1, 1]) {
      rod(stake, [x, 0, e * (w / 2 - 0.02)], [x, h + 0.12, e * (w / 2 - 0.02)], 0.07, 5, 0.03);
    }
    pole(
      stake,
      [
        [x, h + 0.03, -w / 2],
        [x, h + 0.03, w / 2],
      ],
      0.05,
      4,
    );
  }
};

/** A vat for the hunt's brew: staves, wide bands, a skull and tusks on it. */
export const vat = (_: number[], s: Stuff, p: Piece) => {
  const { h, l, w, to } = p;
  cask(
    { ...s.of('wood', 0.95), to },
    forged(s, 1.05, to),
    vatOf(p),
    [0, h],
    0.03,
    [0.07, 0.5, 0.93],
    0.13,
  );
  plumbed(s, p);
  for (const e of [-1, 1]) {
    const f = frame([0, h * 0.56, e * (w / 2 + 0.01)], e > 0 ? Math.PI : 0);
    skull(s, ([x, y, z]) => to(f([x, y, -z])), Math.min(1.5, l * 0.45));
  }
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
        forged(s, 1.05, to),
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
  // Three plates over the stakes on each face, cut with marks.
  for (const e of [-1, 1]) {
    const side = turned(to, e, b - 0.09);
    for (const x of [-a + 0.9, 0, a - 0.9]) {
      plate(s, ([p, q, z]) => side([x + p, q, z]), shield(0.42, 0.3, h - 0.3, 0.3, 0.14), {
        deep: 0.13,
        cut: 0.06,
        light: 0.6,
      });
      mark(s, side, [x, 1.45], 0.46, Math.round(x) + 5, 0.135);
      line(
        s,
        side,
        [
          [x, 0.55],
          [x, 1],
        ],
        0.135,
      );
    }
  }
};
