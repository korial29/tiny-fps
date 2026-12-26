// The shapes Kazehime's nave is built of (docs/KAZEHIME.md, "The nave"), in the vertex format of mesh.ts: flat
// lofts and beams in plain colours, straw ropes with their paper charms, stone lanterns, the Hyoko's red gates. The
// masonry is Seraphfall's own (seraph/ruins/).
import type { Vec3 } from '../mesh';
import { cross, dot, sub, unit } from '../mesh';
import { quad } from '../open/kit';
import { BLOCKY } from '../seraph/matter';
import { noise, rnd } from '../seraph/mesh';
import { vertex } from '../shape/emit';
import { tube } from '../shape/sweep';
import { GOLD, GRANITE, INK, LACQUER, LIGHT, PAPER, ROPE, SEAL } from './data';

/** The unlit layer (render/shader). */
const LIT = -2;
export type Dye = (p: Vec3) => number[];

const mean = (q: readonly Vec3[]): Vec3 =>
  [0, 1, 2].map(i => q.reduce((a, p) => a + p[i], 0) / q.length) as Vec3;

/** A quad facing away from `from`, a colour a corner. */
export const face = (o: number[], q: Vec3[], from: Vec3, dye: Dye, layer = -1) => {
  let n = cross(sub(q[1], q[0]), sub(q[2], q[0]));
  if (Math.hypot(...n) < 1e-9) {
    n = cross(sub(q[2], q[0]), sub(q[3], q[0]));
  }
  if (Math.hypot(...n) < 1e-9) {
    return;
  }
  n = unit(n);
  if (dot(n, sub(mean(q), from)) < 0) {
    n = [-n[0], -n[1], -n[2]];
  }
  quad(o, q, n, q.map(dye), layer);
};

/** Flat facets over closed rings of as many points each, both ends closed. */
export const loft = (o: number[], rings: Vec3[][], dye: Dye, layer = -1) => {
  for (let i = 0; i + 1 < rings.length; i++) {
    const [a, b] = [rings[i], rings[i + 1]];
    const from = mean([...a, ...b]);
    for (let k = 0; k < a.length; k++) {
      const j = (k + 1) % a.length;
      face(o, [a[k], a[j], b[j], b[k]], from, dye, layer);
    }
  }
  for (const [ring, next] of [
    [rings[0], rings[1]],
    [rings.at(-1)!, rings.at(-2)!],
  ]) {
    const [c, from] = [mean(ring), mean(next)];
    const n = unit(sub(c, from));
    for (let i = 1; i + 1 < ring.length; i++) {
      for (const p of [ring[0], ring[i], ring[i + 1]]) {
        vertex(o, p, n, dye(p), layer);
      }
    }
  }
};

/** A square ring of half widths `w` and `d` round (x, z) at `y`, its corners cut by `c`. */
export const ringAt = (
  [x, , z]: Vec3,
  y: number,
  w: number,
  d = w,
  c = 0.15 * Math.min(w, d),
): Vec3[] =>
  [
    [-w, -d + c],
    [-w + c, -d],
    [w - c, -d],
    [w, -d + c],
    [w, d - c],
    [w - c, d],
    [-w + c, d],
    [-w, d - c],
  ].map(([a, b]) => [x + a, y, z + b]);

/** A beam along `path`, `d` its half thickness along `side`, `h` its half height, its long edges cut. */
export const beam = (o: number[], path: Vec3[], side: Vec3, d: number, h: number, dye: Dye) => {
  const c = Math.min(d, h) * 0.25;
  loft(
    o,
    path.map(([x, y, z]) =>
      [
        [-d, -h + c],
        [-d + c, -h],
        [d - c, -h],
        [d, -h + c],
        [d, h - c],
        [d - c, h],
        [-d + c, h],
        [-d, h - c],
      ].map(([a, b]): Vec3 => [x + side[0] * a, y + b, z + side[2] * a]),
    ),
    dye,
  );
};

/** Lacquer or timber: long streaks down the grain, chipped and greyed here and there. */
export const lacquer =
  (rgb: readonly number[] = LACQUER, worn = 0.4): Dye =>
  p => {
    const k = 0.74 + 0.4 * noise([p[0] * 2.3, p[1] * 0.35, p[2] * 2.3]);
    const g = worn * Math.max(0, noise(p, 0.9) - 0.62) * 2;
    return rgb.map(v => v * k * (1 - g) + 0.26 * g);
  };

/** A strip of paper hung at `at`, across `u`: a zigzag, or a flat charm with its seal; both its faces. */
const charm = (o: number[], at: Vec3, u: Vec3, id: number) => {
  const n: Vec3 = [-u[2], 0, u[0]];
  const swing = 0.12 * (rnd(id, 5) - 0.5);
  const P = (a: number, y: number, d: number): Vec3 => [
    at[0] + 1.45 * (u[0] * a + n[0] * (d + swing * y)),
    at[1] - 1.45 * y,
    at[2] + 1.45 * (u[2] * a + n[2] * (d + swing * y)),
  ];
  const both = (q: Vec3[], rgb: number[]) => {
    for (const s of [-1, 1]) {
      const c = mean(q);
      face(
        o,
        q.map((p): Vec3 => [p[0] + n[0] * s * 0.004, p[1], p[2] + n[2] * s * 0.004]),
        [c[0] - n[0] * s, c[1], c[2] - n[2] * s],
        () => rgb,
      );
    }
  };
  if (id % 3) {
    for (let i = 0; i < 4; i++) {
      const a = i % 2 ? 0.085 : -0.03;
      const [y0, y1] = [i * 0.135, (i + 1) * 0.135 + 0.02];
      both(
        [P(a - 0.075, y0, 0), P(a + 0.075, y0, 0), P(a + 0.095, y1, 0.02), P(a - 0.055, y1, 0.02)],
        PAPER.map(v => v * (i % 2 ? 0.8 : 1)),
      );
    }
    return;
  }
  const h = 0.52 + 0.2 * rnd(id, 7);
  both([P(-0.1, 0, 0), P(0.1, 0, 0), P(0.1, h, 0.03), P(-0.1, h, 0.03)], [...PAPER]);
  for (const s of [-1, 1]) {
    const q = [
      P(-0.045, 0.1, 0),
      P(0.045, 0.1, 0),
      P(0.045, h - 0.1, 0.02),
      P(-0.045, h - 0.1, 0.02),
    ];
    const c = mean(q);
    face(
      o,
      q.map((p): Vec3 => [p[0] + n[0] * s * 0.012, p[1], p[2] + n[2] * s * 0.012]),
      [c[0] - n[0] * s, c[1], c[2] - n[2] * s],
      () => [...SEAL],
    );
  }
};

/** A twisted straw rope from `a` to `b`, sagging by `sag`, a charm every `pitch` metres (0: none). */
export const rope = (
  o: number[],
  a: Vec3,
  b: Vec3,
  sag: number,
  r: number,
  pitch: number,
  seed = 0,
) => {
  const long = Math.hypot(b[0] - a[0], b[2] - a[2]);
  const n = Math.max(4, Math.ceil(long / 0.45));
  const at = (t: number): Vec3 => [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t),
    a[2] + (b[2] - a[2]) * t,
  ];
  tube(
    o,
    Array.from({ length: n + 1 }, (_, i) => at(i / n)),
    i => [r * (1 + 0.18 * (i % 2))],
    6,
    (_, i, t) => ROPE.map(v => v * (0.62 + 0.45 * (((t * 3 + i * 0.5) % 1) + 0.1))),
  );
  if (!pitch) {
    return;
  }
  const u = unit([b[0] - a[0], 0, b[2] - a[2]]);
  const m = Math.floor(long / pitch);
  for (let i = 0; i < m; i++) {
    const id = seed * 71 + i;
    // One in seven is gone.
    if (rnd(id, 2) > 0.14) {
      const p = at((i + 0.5 + 0.3 * (rnd(id, 3) - 0.5)) / m);
      charm(o, [p[0], p[1] - r, p[2]], u, id);
    }
  }
};

/** An upright tube's frame: any level way (shape/sweep.ts frames() has none along the path). */
const ACROSS: Vec3 = [1, 0, 0];

/** A round pole from `a` to `b`, black at its foot, capped with gilt. */
export const pole = (o: number[], a: Vec3, high: number, r: number) => {
  const dye = lacquer();
  tube(
    o,
    [a, [a[0], a[1] + 0.5, a[2]]],
    () => [r * 1.25],
    8,
    () => [...INK],
    ACROSS,
  );
  tube(
    o,
    [0.5, 0.5 * (high + 0.5), high].map((y): Vec3 => [a[0], a[1] + y, a[2]]),
    i => [r * (1 - 0.07 * i)],
    8,
    dye,
    ACROSS,
  );
  loft(
    o,
    [
      ringAt(a, a[1] + high, r * 1.3),
      ringAt(a, a[1] + high + 0.12, r * 1.3),
      ringAt(a, a[1] + high + 0.32, r * 0.3),
    ],
    () => [...GOLD],
  );
};

/** A stone lantern at `at`, `s` its size (2 m high at 1.1): foot, shaft, the lit box, the wide roof and its bud. */
export const lantern = (stone: number[], o: number[], at: Vec3, s: number) => {
  const dye: Dye = p => GRANITE.map(v => v * (0.72 + 0.5 * noise(p, 2.2)));
  const y = at[1];
  const rows = (list: readonly (readonly [number, number])[]) =>
    loft(
      stone,
      list.map(([w, h]) => ringAt(at, y + h * s, w * s)),
      dye,
      BLOCKY,
    );
  rows([
    [0.36, 0],
    [0.36, 0.14],
    [0.27, 0.22],
  ]);
  rows([
    [0.15, 0.2],
    [0.13, 0.6],
    [0.16, 0.95],
  ]);
  rows([
    [0.17, 0.92],
    [0.34, 1.05],
    [0.34, 1.14],
  ]);
  rows([
    [0.52, 1.5],
    [0.54, 1.56],
    [0.3, 1.7],
    [0.1, 1.8],
  ]);
  rows([
    [0.06, 1.78],
    [0.11, 1.88],
    [0.02, 2.02],
  ]);
  // The posts of its box and the light between them.
  for (const [a, b] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ]) {
    const c: Vec3 = [at[0] + a * 0.21 * s, 0, at[2] + b * 0.21 * s];
    loft(
      stone,
      [ringAt(c, y + 1.12 * s, 0.05 * s), ringAt(c, y + 1.52 * s, 0.05 * s)],
      dye,
      BLOCKY,
    );
  }
  loft(
    o,
    [ringAt(at, y + 1.13 * s, 0.17 * s), ringAt(at, y + 1.51 * s, 0.17 * s)],
    () => [...LIGHT],
    LIT,
  );
};

/** A red gate, the middle of its foot at `at`, spanning `span` along `u`, `high` metres high, its rope and charms under the tie beam. */
export const gate = (o: number[], at: Vec3, u: Vec3, span: number, high: number, seed = 1) => {
  const n: Vec3 = [-u[2], 0, u[0]];
  const dye = lacquer();
  const P = (a: number, y: number): Vec3 => [at[0] + u[0] * a, at[1] + y, at[2] + u[2] * a];
  const r = 0.036 * high + 0.05;
  for (const s of [-1, 1]) {
    // They lean in, and stand on black feet in a stone ring.
    const [foot, head] = [s * (span / 2 + 0.028 * high), (s * span) / 2];
    const to = (y: number) => P(foot + ((head - foot) * y) / high, y);
    tube(
      o,
      [to(-1.2), to(0.09 * high)],
      () => [r * 1.3],
      12,
      () => [...INK],
    );
    tube(
      o,
      [to(0.09 * high), to(0.5 * high), to(0.93 * high)],
      i => [r * (1.04 - 0.05 * i)],
      12,
      dye,
    );
    tube(
      o,
      [to(0.09 * high), to(0.1 * high)],
      () => [r * 1.42],
      12,
      () => [...GOLD],
    );
    // The wedges each side of the tie beam.
    beam(
      o,
      [P(head - s * r, 0.755 * high), P(head + s * r * 2, 0.755 * high)],
      n,
      r * 0.32,
      0.045 * high,
      lacquer(INK, 0.1),
    );
  }
  const wide = span / 2 + 0.13 * high;
  beam(o, [P(-wide, 0.7 * high), P(wide, 0.7 * high)], n, r * 0.55, 0.034 * high, dye);
  const curve = (k: number, y: number) =>
    Array.from({ length: 13 }, (_, i) => {
      const t = (i / 12) * 2 - 1;
      return P(t * k, y * high + 0.055 * high * Math.abs(t) ** 2.6);
    });
  beam(o, curve(wide * 1.07, 0.915), n, r * 0.8, 0.03 * high, dye);
  beam(o, curve(wide * 1.16, 0.965), n, r * 1.25, 0.024 * high, lacquer(INK, 0.15));
  beam(o, curve(wide * 1.17, 0.995), n, r * 0.85, 0.013 * high, lacquer([0.1, 0.105, 0.13], 0.2));
  // The strut in the middle and its plaque.
  beam(
    o,
    [P(0, 0.72 * high), P(0, 0.9 * high)].map((p, i): Vec3 => [
      p[0] - (i ? -1 : 1) * u[0] * r * 0.55,
      at[1] + 0.81 * high,
      p[2] - (i ? -1 : 1) * u[2] * r * 0.55,
    ]),
    n,
    r * 0.5,
    0.09 * high,
    dye,
  );
  for (const [w, h, d, rgb] of [
    [0.058, 0.078, 1.05, GOLD],
    [0.045, 0.063, 1.12, INK],
  ] as const) {
    beam(
      o,
      [-1, 1].map((s): Vec3 => {
        const p = P(s * w * high, 0.81 * high);
        return p;
      }),
      n,
      r * d,
      h * high,
      () => [...rgb],
    );
  }
  for (const s of [-1, 1]) {
    // The wind's mark on the plaque, both sides: three gilt strokes.
    for (const k of [-1, 0, 1]) {
      const c = P(k * 0.004 * high, (0.81 + k * 0.032) * high);
      beam(
        o,
        [-1, 1].map((e): Vec3 => [
          c[0] + u[0] * e * 0.026 * high + n[0] * s * r * 1.1,
          c[1] + e * 0.006 * high,
          c[2] + u[2] * e * 0.026 * high + n[2] * s * r * 1.1,
        ]),
        n,
        0.03,
        0.007 * high,
        () => [...GOLD],
      );
    }
  }
  const h = span / 2 - r;
  rope(o, P(-h, 0.655 * high), P(h, 0.655 * high), 0.05 * high, 0.012 * high + 0.03, 0.8, seed);
};
