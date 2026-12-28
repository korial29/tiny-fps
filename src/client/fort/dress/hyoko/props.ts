// The Hyoko's cover in the boxes of the first fort's: sleds for the lorries, lacquered chests for the crates;
// and a paper lantern for a wall's lamp.
import { TEX } from '../../../../shared/types';
import type { Vec3 } from '../../../mesh';
import { block, ring, swept, tube } from '../../../shape/rounded';
import type { Ink } from '../../../yard/kit';
import { rod, slab } from '../../../yard/kit';
import type { Piece } from '../../props/piece';
import { chance } from '../../stuff';
import type { Stuff } from '../../stuff';
import { glowing } from '../walls';
import { LANTERN, snowInk } from './data';

/** A lacquered chest, `p` to `q`: banded, its lid's edge out, iron at its corners. */
const coffer = (
  s: Stuff,
  to: (p: Vec3) => Vec3,
  [x0, y0, z0]: Vec3,
  [x1, y1, z1]: Vec3,
  red: boolean,
) => {
  const body: Ink = { ...(red ? s.of('rust', 0.95) : s.of('soot', 1.3, TEX.WALL)), to };
  const iron: Ink = { ...s.of('sack', 0.8, TEX.STEEL), to };
  const lid = y1 - 0.26;
  slab(body, [x0 + 0.05, y0, z0 + 0.05], [x1 - 0.05, lid, z1 - 0.05], 0.06);
  slab(body, [x0, lid, z0], [x1, y1, z1], 0.09);
  const n = Math.max(1, Math.round((x1 - x0) / 1.1));
  for (let i = 0; i <= n; i++) {
    const x = x0 + 0.16 + ((x1 - x0 - 0.32) * i) / n;
    slab(iron, [x - 0.045, y0, z0 + 0.02], [x + 0.045, y1 + 0.012, z1 - 0.02], 0.02);
  }
  slab(
    iron,
    [(x0 + x1) / 2 - 0.12, lid - 0.14, z0 - 0.01],
    [(x0 + x1) / 2 + 0.12, lid + 0.08, z1 + 0.01],
    0.02,
  );
};

export const chest = (_: number[], s: Stuff, { l, w, h, to, at }: Piece) =>
  coffer(s, to, [-l / 2, 0, -w / 2], [l / 2, h, w / 2], chance(...at) < 0.6);

export const sled = (_: number[], s: Stuff, { l, w, h, to, at }: Piece) => {
  const timber: Ink = { ...s.of('wood', 1), to };
  const [a, b] = [l / 2, w / 2];
  // The runners, curled up before it, and their cross bars.
  for (const z of [-b + 0.16, b - 0.16]) {
    tube(
      timber,
      [
        [-a + 0.05, 0.12, z],
        [a - 0.9, 0.1, z],
        [a - 0.4, 0.22, z],
        [a - 0.12, 0.6, z],
        [a - 0.1, 1, z],
        [a - 0.3, 1.2, z],
      ],
      0.1,
      8,
    );
    slab(timber, [-a + 0.1, 0.42, z - 0.09], [a - 0.35, 0.58, z + 0.09], 0.03);
    for (let x = -a + 0.4; x < a - 0.6; x += 1.05) {
      rod(timber, [x, 0.12, z], [x, 0.46, z], 0.07, 6);
    }
  }
  tube(
    timber,
    [
      [a - 0.3, 1.2, -b + 0.16],
      [a - 0.3, 1.2, b - 0.16],
    ],
    0.08,
    8,
  );
  // Its bed over a dark hollow.
  slab({ ...s.of('soot', 0.6), to }, [-a + 0.3, 0.1, -b + 0.3], [a - 0.9, 0.5, b - 0.3], 0.02);
  slab(timber, [-a, 0.56, -b + 0.04], [a - 0.42, 0.72, b - 0.04], 0.04);
  // Two chests and bales of straw, roped, under snow.
  const red = chance(...at, 3) < 0.5;
  coffer(s, to, [-a + 0.1, 0.72, -b + 0.14], [-0.35, h - 0.12, b - 0.14], red);
  const straw: Ink = { ...s.of('sack', 0.8, TEX.FABRIC), to };
  const e = a - 0.6;
  block(straw, [-0.25, 0.72, -b + 0.12], [e, h - 0.5, b - 0.12], 0.3, 0.3, 3);
  block(straw, [0.05, h - 0.75, -b + 0.35], [e - 0.4, h - 0.08, b - 0.35], 0.3, 0.26, 3);
  for (const x of [0.35, e - 0.65]) {
    tube(
      { ...s.of('wood', 1.3, TEX.FABRIC), to },
      [
        [x, 0.75, -b + 0.09],
        [x, h - 0.6, -b + 0.09],
        [x, h - 0.05, -b + 0.5],
        [x, h - 0.05, b - 0.5],
        [x, h - 0.6, b - 0.09],
        [x, 0.75, b - 0.09],
      ],
      0.035,
      5,
    );
  }
  block(
    { ...s.own(...snowInk), to },
    [-a + 0.2, h - 0.13, -b + 0.24],
    [-0.5, h, b - 0.24],
    0.35,
    0.1,
    3,
  );
};

export const lantern = (_: number[], s: Stuff, to: (p: Vec3) => Vec3, back: number) => {
  const k: Ink = { ...s.of('wood', 0.8), to };
  slab(k, [-0.1, -0.1, back - 0.08], [0.1, 0.5, back], 0.02);
  tube(
    k,
    [
      [0, 0.3, back - 0.04],
      [0, 0.42, back * 0.5],
      [0, 0.4, -0.12],
    ],
    0.045,
    6,
  );
  rod(k, [0, 0.4, 0], [0, 0.26, 0], 0.012, 4);
  const plan = ring(0, 0, 0.12, 12);
  for (const y of [0.22, -0.3]) {
    swept(
      k,
      plan,
      [
        [0.02, y - 0.03],
        [0.04, y],
        [0.02, y + 0.05],
      ],
      true,
    );
  }
  const rows = [-0.28, -0.2, -0.1, 0, 0.1, 0.18, 0.23];
  glowing(k, LANTERN, ink =>
    swept(
      ink,
      plan,
      rows.map(y => [0.12 * Math.sqrt(Math.max(0, 1 - ((y + 0.03) / 0.3) ** 2)), y] as const),
    ),
  );
};
