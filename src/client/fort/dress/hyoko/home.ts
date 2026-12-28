// The Hyoko's rooms: mats edged in black, chests of drawers, low tables, berths behind lattice; ink landscapes and
// racked blades on the walls. No writing.
import { TEX } from '../../../../shared/types';
import type { Vec3 } from '../../../mesh';
import { block, patch, ring, swept, tube } from '../../../shape/rounded';
import type { Ink } from '../../../yard/kit';
import { laid, rod, slab } from '../../../yard/kit';
import type { Piece } from '../../props/piece';
import type { Room } from '../../rooms';
import { chance } from '../../stuff';
import type { Stuff } from '../../stuff';
import { hip } from '../roof';
import { strip, turned } from '../walls';
import { snowInk } from './data';

/** Mats two by one, turned by pairs, their edges dark; boards round them. */
export const mats = (s: Stuff, { x: [x0, x1], z: [z0, z1], floor }: Room) => {
  const board = s.of('room', 0.75);
  const flat = (k: Ink, a: number, b: number, c: number, d: number, y: number) =>
    laid(
      k,
      [
        [a, c],
        [b, c],
        [b, d],
        [a, d],
      ],
      y,
    );
  flat(board, x0, x1, z0, z1, 0.014);
  if (floor === 'wood') {
    return;
  }
  const n = Math.max(1, Math.floor((x1 - x0 - 0.3) / 2));
  const m = Math.max(1, Math.floor((z1 - z0 - 0.3) / 1));
  const [mx, mz] = [(x1 - x0 - 2 * n) / 2, (z1 - z0 - m) / 2];
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < m; j++) {
      const [a, c] = [x0 + mx + 2 * i, z0 + mz + j];
      const l = 0.72 + 0.16 * chance(a, c);
      flat(s.of('soot', 1.2, TEX.FABRIC), a, a + 2, c, c + 1, 0.018);
      flat(s.of('sack', l, TEX.FABRIC), a + 0.02, a + 1.98, c + 0.06, c + 0.94, 0.022);
    }
  }
};

/** A chest of drawers in black lacquer, brass at its corners; out of doors a boarded bin under a little roof. */
export const chests = (_: number[], s: Stuff, { l, w, h, to, at }: Piece) => {
  const [a, b] = [l / 2, w / 2];
  const [x, y, z] = to([0, 0, 0]);
  const out =
    y === 4 ||
    (y === 0 && !(x < -4 && x > -34 && z < 20 && z > -19) && !(x > 9 && x < 29 && z < -13));
  const brass: Ink = { ...s.of('sack', 0.85, TEX.STEEL), to };
  if (out) {
    const timber: Ink = { ...s.of('wood', 0.9), to };
    const eave = h - 0.36;
    slab(timber, [-a + 0.05, 0, -b + 0.05], [a - 0.05, eave, b - 0.05], 0.05);
    for (const e of [-1, 1]) {
      for (const f of [-1, 1]) {
        slab(
          { ...timber, w: timber.w - 0.25 },
          [e * a - (e > 0 ? 0.12 : 0), 0, f * b - (f > 0 ? 0.12 : 0)],
          [e * a + (e > 0 ? 0 : 0.12), eave, f * b + (f > 0 ? 0 : 0.12)],
          0.03,
        );
      }
    }
    const q = { x0: -a, x1: a, z0: -b, z1: b };
    const tile: Ink = { ...s.of('iron', 1), to };
    hip(
      q,
      [
        [0.1, 0.1, eave],
        [0, 0, eave],
        [0, 0, eave + 0.07],
        [a * 0.5, b - 0.02, h],
      ],
      () => tile,
      1,
    );
    hip(
      q,
      [
        [0.14, 0.14, eave + 0.12],
        [a * 0.5, b - 0.02, h + 0.03],
      ],
      () => ({ ...s.own(...snowInk), to }),
      1,
    );
    return;
  }
  const red = chance(...at) < 0.4;
  const body: Ink = { ...(red ? s.of('rust', 0.8) : s.of('wood', 0.62)), to };
  slab(body, [-a, 0, -b], [a, h, b], 0.04);
  const rows = Math.max(2, Math.round(h / 0.42));
  const cols = Math.max(1, Math.round(l / 0.95));
  for (const e of [-1, 1]) {
    const f: Ink = { ...body, w: body.w + 0.35, to: turned(to, e, b) };
    const g: Ink = { ...brass, to: f.to };
    for (let i = 0; i < cols; i++) {
      for (let j = 0; j < rows; j++) {
        const [p, q] = [
          -a + 0.07 + ((l - 0.14) * i) / cols,
          -a + 0.07 + ((l - 0.14) * (i + 1)) / cols,
        ];
        const [c, d] = [0.1 + ((h - 0.16) * j) / rows, 0.1 + ((h - 0.16) * (j + 1)) / rows];
        strip(f, [p + 0.02, c + 0.02], [q - 0.02, d - 0.02], 0.008);
        strip(
          g,
          [(p + q) / 2 - 0.07, (c + d) / 2 - 0.02],
          [(p + q) / 2 + 0.07, (c + d) / 2 + 0.02],
          0.016,
        );
      }
    }
    for (const x1 of [-a + 0.04, a - 0.04]) {
      strip(g, [x1 - 0.035, 0.05], [x1 + 0.035, h - 0.04], 0.012);
    }
  }
};

/** A heavy low table, closed to the floor: a red top, a scroll and a tea bowl. */
export const desk = (_: number[], s: Stuff, { l, w, h, to, at }: Piece) => {
  const [a, b] = [l / 2, w / 2];
  slab(
    { ...s.of('wood', 0.7), to },
    [-a + 0.08, 0, -b + 0.08],
    [a - 0.08, h - 0.06, b - 0.08],
    0.04,
  );
  block({ ...s.of('rust', 0.85), to }, [-a, h - 0.08, -b], [a, h, b], 0.1, 0.03, 2);
  for (const e of [-1, 1]) {
    const n = Math.max(1, Math.round(l / 0.9));
    const k: Ink = { ...s.of('wood', 0.95), to: turned(to, e, b - 0.08) };
    for (let i = 0; i < n; i++) {
      const p = -a + 0.14 + ((l - 0.28) * i) / n;
      strip(k, [p + 0.04, 0.12], [p + (l - 0.28) / n - 0.04, h - 0.18], 0.006);
    }
  }
  const x = (chance(...at) - 0.5) * (l - 0.8);
  const paper: Ink = { ...s.of('render', 1.2, TEX.WALL), to };
  slab(paper, [x - 0.3, h, -0.14], [x + 0.3, h + 0.01, 0.14], 0.003);
  rod(
    { ...s.of('wood', 1), to },
    [x - 0.32, h + 0.025, -0.17],
    [x - 0.32, h + 0.025, 0.17],
    0.025,
    6,
  );
  swept(
    { ...s.of('iron', 1.5, TEX.WALL), to },
    ring(-x * 0.7 + 0.2, 0.1, 0.06, 8),
    [
      [-0.03, h],
      [0, h + 0.07],
      [-0.02, h + 0.07],
      [-0.03, h + 0.03],
    ],
    true,
  );
};

/** Two berths in a timber case: mats, quilts, a round pillow. */
export const berth = (_: number[], s: Stuff, { l, w, h, to, at }: Piece) => {
  const [a, b] = [l / 2, w / 2];
  const timber: Ink = { ...s.of('wood', 0.85), to };
  for (const p of [-1, 1]) {
    for (const q of [-1, 1]) {
      const [x, z] = [p * (a - 0.05), q * (b - 0.05)];
      slab(timber, [x - 0.05, 0, z - 0.05], [x + 0.05, h, z + 0.05], 0.015);
    }
  }
  slab(
    { ...timber, w: timber.w - 0.2 },
    [-a + 0.05, 0, -b + 0.05],
    [a - 0.05, 0.4, b - 0.05],
    0.02,
  );
  for (const [i, y] of [0.4, 1.2].entries()) {
    slab(timber, [-a + 0.02, y, -b + 0.02], [a - 0.02, y + 0.09, b - 0.02], 0.02);
    slab(
      { ...s.of('sack', 0.95, TEX.FABRIC), to },
      [-a + 0.05, y + 0.09, -b + 0.05],
      [a - 0.05, y + 0.15, b - 0.05],
      0.02,
    );
    const quilt =
      chance(at[0], at[1], i) < 0.5 ? s.of('rust', 0.9, TEX.FABRIC) : s.of('iron', 1.3, TEX.FABRIC);
    slab({ ...quilt, to }, [-a + 0.55, y + 0.13, -b + 0.04], [a - 0.05, y + 0.26, b - 0.04], 0.05);
    rod(
      { ...s.of('render', 1.1, TEX.FABRIC), to },
      [-a + 0.28, y + 0.22, -b + 0.2],
      [-a + 0.28, y + 0.22, b - 0.2],
      0.08,
      7,
    );
  }
};

/** A hanging scroll: mountains in washes of ink, a red sun. */
export const scroll = (s: Stuff, to: (p: Vec3) => Vec3, w: number, at: Vec3) => {
  const [a, h] = [w / 2, Math.min(0.62, w * 0.36)];
  // Out of the wall is -z here.
  const f = ([x, y, z]: Vec3) => to([-x, y, -z]);
  strip({ ...s.of('iron', 0.9, TEX.FABRIC), to: f }, [-a, -h], [a, h], 0.012);
  strip(
    { ...s.of('render', 1, TEX.WALL), to: f },
    [-a + 0.08, -h + 0.07],
    [a - 0.08, h - 0.07],
    0.018,
  );
  for (const y of [-h, h]) {
    rod({ ...s.of('wood', 0.7), to: f }, [-a - 0.06, y, 0.03], [a + 0.06, y, 0.03], 0.03, 6);
  }
  for (let i = 0; i < 5; i++) {
    const c = (k: number) => chance(at[0] + i, at[2], k);
    const [x, r] = [-a * 0.8 + (1.6 * a * (i + 0.3 + 0.4 * c(1))) / 5, w * (0.12 + 0.08 * c(2))];
    const y = -h + 0.1;
    const top = y + h * (0.6 + 0.8 * c(3));
    const v = (p: number, q: number, z: number) =>
      [[p, q, z] as Vec3, [0, 0, 1] as Vec3, p, q] as const;
    const z = 0.021 + i * 0.001;
    const [l, e] = [Math.max(-a + 0.09, x - r), Math.min(a - 0.09, x + r)];
    patch({ ...s.of('iron', 0.8 + 0.7 * c(4), TEX.WALL), to: f }, [
      v(l, y, z),
      v(e, y, z),
      v(x + r * 0.15, top, z),
      v(x - r * 0.1, top * 0.98, z),
    ]);
  }
  const sun = ring(a * 0.45, h * 0.45, h * 0.14, 10).slice(0, -1);
  for (let i = 1; i + 1 < sun.length; i += 2) {
    const v = (q: readonly number[]) =>
      [[q[0], q[1], 0.02] as Vec3, [0, 0, 1] as Vec3, q[0], q[1]] as const;
    patch({ ...s.of('rust', 1.2), to: f }, [
      v(sun[0]),
      v(sun[i]),
      v(sun[i + 1]),
      v(sun[Math.min(i + 2, sun.length - 1)]),
    ]);
  }
};

/** Blades sheathed on a rack, three over each other. */
export const rack = (s: Stuff, to: (p: Vec3) => Vec3, w: number, at: Vec3) => {
  const f = ([x, y, z]: Vec3) => to([-x, y, -z]);
  const a = w / 2;
  const timber: Ink = { ...s.of('wood', 0.8), to: f };
  slab(timber, [-a, -0.45, 0], [a, 0.45, 0.03], 0.01);
  for (const x of [-a * 0.55, a * 0.55]) {
    slab(timber, [x - 0.04, -0.42, 0.02], [x + 0.04, 0.42, 0.14], 0.02);
  }
  for (const [i, y] of [-0.26, 0.02, 0.3].entries()) {
    const sheath: Ink = {
      ...(chance(at[0], i) < 0.5 ? s.of('rust', 0.8) : s.of('soot', 1.4, TEX.WALL)),
      to: f,
    };
    // A little curved, its hilt wrapped, its guard round.
    const g = a * 0.42;
    tube(
      sheath,
      [
        [-a * 0.92, y + 0.06, 0.12],
        [-a * 0.2, y + 0.005, 0.12],
        [g, y + 0.02, 0.12],
      ],
      0.026,
      6,
    );
    rod(
      { ...s.of('sack', 0.8, TEX.STEEL), to: f },
      [g, y + 0.02, 0.12],
      [g + 0.02, y + 0.021, 0.12],
      0.05,
      8,
    );
    rod(
      { ...s.of('iron', 1.2, TEX.FABRIC), to: f },
      [g + 0.02, y + 0.02, 0.12],
      [a * 0.8, y + 0.05, 0.12],
      0.026,
      6,
    );
  }
};
