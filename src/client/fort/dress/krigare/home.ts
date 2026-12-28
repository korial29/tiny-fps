// The Krigare's rooms: broad planks under hides, iron-bound chests, split-log tables, berths in furs; on the walls
// painted hides, shields and spears, antlers. No writing.
import { TEX } from '../../../../shared/types';
import type { Vec3 } from '../../../mesh';
import { block, lid, patch, ring, swept } from '../../../shape/rounded';
import type { Rim } from '../../../shape/rounded';
import type { Ink } from '../../../yard/kit';
import { laid, rod, slab } from '../../../yard/kit';
import type { Piece } from '../../props/piece';
import type { Room } from '../../rooms';
import { chance } from '../../stuff';
import type { Stuff } from '../../stuff';
import { strip, turned } from '../walls';
import { PELT } from './data';
import { bone, skull, pole } from './logs';

/** The outline of a hide pegged out, about (0, 0), `a` by `b`: a neck, four legs, a waist. */
const pelt = (a: number, b: number, seed: number, n = 24): [number, number][] =>
  Array.from({ length: n }, (_, i) => {
    const e = (i * 2 * Math.PI) / n;
    const leg = Math.max(0, Math.cos(4 * e - Math.PI)) ** 2;
    const r = 0.74 + 0.3 * leg + 0.05 * chance(i, seed);
    return [a * r * Math.cos(e) * 1.05, b * r * Math.sin(e) * 1.05];
  });

/** Planks in strips, a pelt or two over them. */
export const planks = (s: Stuff, { x: [x0, x1], z: [z0, z1] }: Room) => {
  const n = Math.round((z1 - z0) / 0.9);
  for (let i = 0; i < n; i++) {
    const [a, b] = [z0 + ((z1 - z0) * i) / n, z0 + ((z1 - z0) * (i + 1)) / n];
    laid(
      s.of('room', 1.05 - 0.28 * chance(x0, i)),
      [
        [x0, a],
        [x1, a],
        [x1, b],
        [x0, b],
      ],
      0.016,
    );
  }
  const m = Math.max(1, Math.round((x1 - x0) / 6));
  for (let i = 0; i < m; i++) {
    const c = (k: number) => chance(x0 + i, z0, k);
    const [x, z] = [
      x0 + ((x1 - x0) * (i + 0.35 + 0.3 * c(1))) / m,
      z0 + (z1 - z0) * (0.35 + 0.3 * c(2)),
    ];
    const hide = c(3) < 0.4 ? s.of('rust', 1.76, PELT) : s.of('sack', 1.44 + 0.3 * c(4), PELT);
    const edge = pelt(1.25, 0.95, i).map(([a, b]) => [x + a, z + b]);
    // A fan from its middle, closed.
    lid(hide, [[x, z], ...edge, edge[0]], 0.022);
  }
};

/** A chest of planks in iron: straps, corner plates, a lock; its lid round. */
export const trunk = (_: number[], s: Stuff, { l, w, h, to, at }: Piece) => {
  const [a, b] = [l / 2, w / 2];
  const wood: Ink = { ...s.of('wood', 0.8 + 0.2 * chance(...at)), to };
  const iron: Ink = { ...s.of('iron', 1, TEX.METAL), to };
  const e = Math.min(0.32, b * 0.5);
  const y = h - e;
  slab(wood, [-a + 0.02, 0, -b + 0.02], [a - 0.02, y, b - 0.02], 0.03);
  const over: [number, number][] = [
    [-b, y - 0.04],
    [-b, y + e * 0.35],
    [-b * 0.62, y + e * 0.85],
    [0, h],
    [b * 0.62, y + e * 0.85],
    [b, y + e * 0.35],
    [b, y - 0.04],
  ];
  // The lid: a barrel along x, closed at its ends.
  const arch = (k: Ink, x0: number, x1: number, off: number) => {
    for (let i = 0; i + 1 < over.length; i++) {
      const [[z0, y0], [z1, y1]] = [over[i], over[i + 1]];
      const g = Math.hypot(z1 - z0, y1 - y0);
      const n: Vec3 = [0, (z1 - z0) / g, (y0 - y1) / g];
      const v = (x: number, z: number, q: number) =>
        [[x, q + n[1] * off, z + n[2] * off] as Vec3, n, x, z + q] as const;
      patch(k, [v(x0, z0, y0), v(x1, z0, y0), v(x1, z1, y1), v(x0, z1, y1)]);
    }
  };
  arch(wood, -a, a, 0);
  for (const q of [-1, 1]) {
    const mid: Vec3 = [q * a, y, 0];
    for (let i = 0; i + 1 < over.length; i++) {
      const v = ([z, u]: readonly number[]) =>
        [[q * a, u, z] as Vec3, [q, 0, 0] as Vec3, z, u] as const;
      patch(wood, [[mid, [q, 0, 0], 0, y], v(over[i]), v(over[i + 1]), v(over[i + 1])]);
    }
  }
  const n = Math.max(2, Math.round(l / 0.9));
  for (let i = 0; i <= n; i++) {
    const x = -a + 0.12 + ((l - 0.24) * i) / n;
    arch(iron, x - 0.05, x + 0.05, 0.012);
    for (const q of [-1, 1]) {
      const k: Ink = { ...iron, to: turned(to, q, b) };
      strip(k, [q * x - 0.05, 0.02], [q * x + 0.05, y - 0.02], 0.008);
    }
  }
  for (const q of [-1, 1]) {
    const k: Ink = { ...iron, to: turned(to, q, b) };
    strip(k, [-a, 0.02], [a, 0.12], 0.014);
    strip(k, [-a, y - 0.12], [a, y - 0.03], 0.014);
    slab(k, [-0.1, y - 0.24, 0], [0.1, y + 0.02, 0.04], 0.015);
  }
};

/** Two split logs side by side on trestles that close it to the floor; a horn, a knife. */
export const board = (_: number[], s: Stuff, { l, w, h, to, at }: Piece) => {
  const [a, b] = [l / 2, w / 2];
  slab(
    { ...s.of('wood', 0.5), to },
    [-a + 0.14, 0, -b + 0.14],
    [a - 0.14, h - 0.1, b - 0.14],
    0.03,
  );
  for (const e of [-1, 1]) {
    const [z0, z1] = e < 0 ? [-b, -0.01] : [0.01, b];
    block({ ...s.of('wood', 1.1 - 0.1 * e), to }, [-a, h - 0.14, z0], [a, h, z1], 0.08, 0.03, 2);
    const n = Math.max(2, Math.round(l / 1.1) + 1);
    for (let i = 0; i < n; i++) {
      const x = -a + 0.2 + ((l - 0.4) * i) / (n - 1);
      rod(
        { ...s.of('wood', 0.85), to },
        [x, 0, e * (b - 0.09)],
        [x, h - 0.12, e * (b - 0.12)],
        0.085,
        7,
      );
    }
  }
  const x = (chance(...at) - 0.5) * (l - 1);
  const horn = bone(s, 0.65, to);
  rod(horn, [x, h + 0.05, 0.1], [x + 0.16, h + 0.05, 0.02], 0.05, 7, 0.035);
  rod(horn, [x + 0.16, h + 0.05, 0.02], [x + 0.3, h + 0.1, 0.04], 0.035, 7, 0.006);
  swept(
    { ...s.of('wood', 1.1), to },
    ring(-x, -0.1, 0.09, 8),
    [
      [-0.03, h],
      [0, h + 0.05],
      [-0.02, h + 0.05],
      [-0.04, h + 0.02],
    ],
    true,
  );
};

/** Two berths between logs, furs hanging over their sides. */
export const berth = (_: number[], s: Stuff, { l, w, h, to, at }: Piece) => {
  const [a, b] = [l / 2, w / 2];
  const timber: Ink = { ...s.of('wood', 0.85), to };
  for (const p of [-1, 1]) {
    for (const q of [-1, 1]) {
      rod(
        timber,
        [p * (a - 0.07), 0, q * (b - 0.07)],
        [p * (a - 0.07), h, q * (b - 0.07)],
        0.07,
        7,
      );
    }
  }
  slab(
    { ...timber, w: timber.w - 0.35 },
    [-a + 0.08, 0, -b + 0.08],
    [a - 0.08, 0.4, b - 0.08],
    0.02,
  );
  for (const [i, y] of [0.42, 1.22].entries()) {
    for (const q of [-1, 1]) {
      pole(
        timber,
        [
          [-a, y, q * (b - 0.07)],
          [a, y, q * (b - 0.07)],
        ],
        0.065,
        6,
      );
    }
    const c = chance(at[0], at[1], i);
    const fur: Ink = {
      ...(c < 0.35 ? s.of('rust', 1.6, PELT) : s.of('sack', 1.2 + 0.4 * c, PELT)),
      to,
    };
    block(fur, [-a + 0.1, y - 0.05, -b + 0.06], [a - 0.1, y + 0.17, b - 0.06], 0.12, 0.07, 2);
    // A fold over the side.
    slab(fur, [-a + 0.7, y - 0.22, -b + 0.005], [a - 0.5, y + 0.12, b - 0.005], 0.04);
    rod(
      { ...s.of('sack', 1.9, PELT), to },
      [-a + 0.3, y + 0.2, -b + 0.2],
      [-a + 0.3, y + 0.2, b - 0.2],
      0.09,
      7,
    );
  }
};

/** Out of the wall is -z in a hung thing's frame. */
const flipped =
  (to: (p: Vec3) => Vec3) =>
  ([x, y, z]: Vec3) =>
    to([-x, y, -z]);

/** A hide laced in a frame of poles, about (0, 0) at z = 0, `a` by `b` its halves, the hunt painted on it if `told`. */
export const stretched = (
  s: Stuff,
  f: (p: Vec3) => Vec3,
  a: number,
  b: number,
  seed: number,
  told = true,
) => {
  const timber: Ink = { ...s.of('wood', 0.85), to: f };
  for (const e of [-1, 1]) {
    pole(
      timber,
      [
        [-a - 0.12, e * b, 0.06],
        [a + 0.12, e * b, 0.06],
      ],
      0.045,
      5,
    );
    pole(
      timber,
      [
        [e * a, -b - 0.12, 0.09],
        [e * a, b + 0.12, 0.09],
      ],
      0.045,
      5,
    );
  }
  const at = pelt(a * 0.92, b * 0.92, seed);
  const flat = (k: Ink, q: readonly [number, number][], z: number) => {
    const v = ([x, y]: readonly [number, number]) =>
      [[x, y, z] as Vec3, [0, 0, 1] as Vec3, x, y] as const;
    const c = q.reduce(
      (m, p) => [m[0] + p[0] / q.length, m[1] + p[1] / q.length] as [number, number],
      [0, 0] as [number, number],
    );
    q.forEach((p, i) => patch(k, [v(c), v(p), v(q[(i + 1) % q.length]), v(q[(i + 1) % q.length])]));
  };
  const hide = s.of(seed % 1 < 0.35 ? 'rust' : 'sack', 1.84, PELT);
  flat({ ...hide, to: f }, at, 0.05);
  // Laced to the poles.
  const cord: Ink = { ...s.of('sack', 1.2, TEX.FABRIC), to: f };
  for (let i = 0; i < at.length; i += 2) {
    const [x, y] = at[i];
    const k = Math.min(a / Math.max(1e-3, Math.abs(x)), b / Math.max(1e-3, Math.abs(y)));
    rod(cord, [x * 0.96, y * 0.96, 0.055], [x * k, y * k, 0.09], 0.009, 3);
  }
  if (told) {
    // Hunters after a great beast: strokes of soot.
    const soot: Ink = { ...s.of('soot', 1.3, TEX.WALL), to: f };
    const u = Math.min(a, b);
    flat(
      soot,
      [
        [-0.1 * u, 0.02 * u],
        [0.3 * u, -0.04 * u],
        [0.52 * u, 0.1 * u],
        [0.4 * u, 0.26 * u],
        [0.05 * u, 0.24 * u],
      ],
      0.056,
    );
    for (const x of [0, 0.12, 0.32, 0.42]) {
      strip(soot, [x * u - 0.02 * u, -0.22 * u], [x * u + 0.02 * u, 0.06 * u], 0.056);
    }
    for (const x of [-0.62, -0.4, -0.24]) {
      strip(soot, [x * u, -0.2 * u], [x * u + 0.045 * u, 0.1 * u], 0.056);
      strip(soot, [x * u - 0.02 * u, 0.02 * u], [x * u + 0.2 * u, 0.045 * u], 0.0565);
    }
  }
};

export const painted = (s: Stuff, to: (p: Vec3) => Vec3, w: number, at: Vec3) =>
  stretched(s, flipped(to), w / 2, Math.min(0.72, w * 0.36), at[0]);

/** A round shield over two crossed spears. */
export const arms = (s: Stuff, to: (p: Vec3) => Vec3, w: number, at: Vec3) => {
  const f = flipped(to);
  const [timber, iron]: Ink[] = [
    { ...s.of('wood', 0.95), to: f },
    { ...s.of('iron', 1.3, TEX.STEEL), to: f },
  ];
  const a = Math.min(0.8, w / 2);
  for (const e of [-1, 1]) {
    const tip: Vec3 = [e * a, 0.72, 0.06];
    rod(timber, [-e * a, -0.78, 0.06], tip, 0.022, 5);
    rod(iron, tip, [e * a * 1.2, 0.95, 0.06], 0.05, 4, 0);
  }
  const disc = (r0: number, z0: number, r1: number, z1: number, k: Ink) => {
    const c: Rim[] = ring(0, 0, 1, 16);
    for (let i = 0; i + 1 < c.length; i++) {
      const v = (p: Rim, r: number, z: number) =>
        [
          [p[0] * r, p[1] * r, z] as Vec3,
          [p[0] * 0.4, p[1] * 0.4, 0.8] as Vec3,
          p[0] * r,
          p[1] * r,
        ] as const;
      patch(k, [v(c[i], r0, z0), v(c[i + 1], r0, z0), v(c[i + 1], r1, z1), v(c[i], r1, z1)]);
    }
  };
  const red = chance(at[0], at[2]) < 0.5;
  disc(0.44, 0.08, 0.4, 0.12, iron);
  disc(0.4, 0.12, 0.13, 0.17, { ...s.of(red ? 'rust' : 'wood', 1.1, TEX.WOOD), to: f });
  disc(0.13, 0.17, 0, 0.25, iron);
};

/** Antlered skulls on boards. */
export const antlers = (s: Stuff, to: (p: Vec3) => Vec3, w: number) => {
  const f = flipped(to);
  const n = Math.max(1, Math.round(w / 1.1));
  for (let i = 0; i < n; i++) {
    const x = -w / 2 + (w * (i + 0.5)) / n;
    slab({ ...s.of('wood', 0.75), to: f }, [x - 0.2, -0.3, 0], [x + 0.2, 0.26, 0.04], 0.02);
    skull(s, ([a, b, c]) => f([x + a, b + 0.05, c + 0.05]), 0.62);
  }
};
