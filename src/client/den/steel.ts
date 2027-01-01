// What the Jarl's den is made of (docs/JARL.md; the user, 2027-01-01: "more technological", as his armour is): dark blued
// steel in bevelled plates worn pale at their edges, bolts, thin red lamps, blades. Each piece is laid out in a frame of
// its own, x along, y up, z out to whoever looks at it, into the vertices hulk/common.ts draws (setO()).
import { hash } from '../../shared/maths/hash';
import { TEX } from '../../shared/types';
import { SHINE, basis, place } from '../mesh';
import type { Vec3 } from '../mesh';
import { EDGE, IRON } from '../jarl/data/paint';
import { face, gy, ink, o, tex } from '../hulk/common';
import type { Mat, V } from '../hulk/types';
import { BLOOD, GLOW, SHUT } from './data';
import { skullOfSteel } from './mask';

export type To = (p: V) => V;
/** A point of an outline: along and up. */
export type Pt = readonly [x: number, y: number];

/** The posts' and ribs' forged steel, a plate's worn edge, the dark of a channel, war paint. */
export const STEEL = ink(IRON, 1, SHINE);
export const WORN = ink(EDGE, 0.85, SHINE);
export const DARK = ink(SHUT);
export const PAINT = ink(BLOOD);
/** Plating: the beach's own drawn metal, `k` its light. */
export const plating = (k: number): Mat => tex(TEX.METAL, k);
export const lit = (k = 1): Mat => ink(GLOW, k, -2);

/** The frame at (x, y, z) whose z is the level way `n`. */
export const facing =
  ([x, y, z]: V, [nx, , nz]: V): To =>
  ([a, b, c]) => [x + nz * a + nx * c, y + b, z - nx * a + nz * c];
/** The same on the sand at (x, z), looking along a player's yaw. */
export const standing = (x: number, z: number, yaw: number): To =>
  facing([x, gy(x, z), z], [-Math.sin(yaw), 0, -Math.cos(yaw)]);
/** A frame moved and turned in its own plane by `a`. */
export const moved =
  (to: To, [x, y, z]: V, a = 0): To =>
  ([u, v, w]) =>
    to([x + u * Math.cos(a) - v * Math.sin(a), y + u * Math.sin(a) + v * Math.cos(a), z + w]);

/** A convex outline drawn in by `d`. */
const inset = (q: readonly Pt[], d: number): Pt[] => {
  const n = q.length;
  const area = q.reduce((a, [x, y], i) => a + x * q[(i + 1) % n][1] - q[(i + 1) % n][0] * y, 0);
  const side = (a: Pt, b: Pt): Pt => {
    const l = (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1) * Math.sign(area);
    return [(a[1] - b[1]) / l, (b[0] - a[0]) / l];
  };
  return q.map((p, i) => {
    const [a, b] = [side(q[(i + n - 1) % n], p), side(p, q[(i + 1) % n])];
    const k = d / Math.max(0.35, 1 + a[0] * b[0] + a[1] * b[1]);
    return [p[0] + k * (a[0] + b[0]), p[1] + k * (a[1] + b[1])];
  });
};

/** A rectangle with its corners cut by `c`. */
export const cutRect = (x0: number, y0: number, x1: number, y1: number, c = 0.12): Pt[] => [
  [x0, y0 + c],
  [x0 + c, y0],
  [x1 - c, y0],
  [x1, y0 + c],
  [x1, y1 - c],
  [x1 - c, y1],
  [x0 + c, y1],
  [x0, y1 - c],
];
export const rect = (x0: number, y0: number, x1: number, y1: number): Pt[] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];

export interface Plate {
  /** From `z`, `deep` out; its front edge cut back by `cut`; closed behind too. */
  z?: number;
  deep?: number;
  cut?: number;
  back?: boolean;
  m?: Mat;
  rim?: Mat;
  k?: number | number[];
}
/** A bevelled plate, or a beam when it is deep: a convex outline, its front edge cut and worn. */
export const plate = (
  to: To,
  q: readonly Pt[],
  { z = 0, deep = 0.08, cut = 0.04, back, m = STEEL, rim = WORN, k = 1 }: Plate = {},
) => {
  const c = [0, 1].map(j => q.reduce((a, p) => a + p[j], 0) / q.length);
  const inside = to([...c, z + deep / 2]);
  const at = (p: readonly Pt[], w: number) => p.map(([x, y]) => to([x, y, w]));
  const [root, edge, top] = [at(q, z), at(q, z + deep - cut), at(inset(q, cut), z + deep)];
  face(top, m, inside, k);
  q.forEach((_, i) => {
    const j = (i + 1) % q.length;
    if (deep > cut) {
      face([root[i], root[j], edge[j], edge[i]], m, inside, 0.8);
    }
    face([edge[i], edge[j], top[j], top[i]], rim, inside);
  });
  if (back) {
    face(root, m, inside, 0.8);
  }
};

/** A convex section, points (out, up), run along x from x0 to x1, closed at its ends: `m` a side's material. */
export const run = (
  to: To,
  q: readonly Pt[],
  x0: number,
  x1: number,
  m: (i: number) => Mat | undefined,
  end = STEEL,
) => {
  const c = [0, 1].map(j => q.reduce((a, p) => a + p[j], 0) / q.length);
  const inside = to([(x0 + x1) / 2, c[1], c[0]]);
  const [a, b] = [x0, x1].map(x => q.map(([z, y]) => to([x, y, z])));
  q.forEach((_, i) => {
    const [j, mat] = [(i + 1) % q.length, m(i)];
    if (mat) {
      face([a[i], a[j], b[j], b[i]], mat, inside);
    }
  });
  face(a, end, inside);
  face(b, end, inside);
};

/** A flat piece laid on a plate at `z`. */
export const flat = (to: To, q: readonly Pt[], z: number, m: Mat, k: number | number[] = 1) =>
  face(
    q.map(([x, y]) => to([x, y, z])),
    m,
    to([q[0][0], q[0][1], z - 1]),
    k,
  );
/** A lamp sunk in a dark channel: from (x0, y0) to (x1, y1), `w` across the light. */
export const lamp = (to: To, [x0, y0]: Pt, [x1, y1]: Pt, z: number, w = 0.05, k = 1) => {
  const l = Math.hypot(x1 - x0, y1 - y0);
  const [u, v] = [(x1 - x0) / l, (y1 - y0) / l];
  const bar = (h: number, e: number): Pt[] => [
    [x0 - u * e - v * h, y0 - v * e + u * h],
    [x0 - u * e + v * h, y0 - v * e - u * h],
    [x1 + u * e + v * h, y1 + v * e - u * h],
    [x1 + u * e - v * h, y1 + v * e + u * h],
  ];
  flat(to, bar(w, w * 0.6), z, DARK);
  flat(to, bar(w / 2, 0), z + 0.006, lit(k));
};
/** A bolt's head, six-sided. */
export const bolt = (to: To, [x, y]: Pt, z: number, r = 0.05) => {
  const q = Array.from({ length: 6 }, (_, i): Pt => [
    x + r * Math.cos((i * Math.PI) / 3),
    y + r * Math.sin((i * Math.PI) / 3),
  ]);
  plate(to, q, { z, deep: 0.03, cut: 0.018 });
};
/** A blade standing on the line y: the head of a spear, `w` its half width, leaning by `lean`. */
export const spear = (to: To, x: number, y: number, h: number, w: number, z: number, lean = 0) => {
  const q: Pt[] = [
    [x - w, y],
    [x + w, y],
    [x + 0.7 * w + 0.45 * lean, y + 0.5 * h],
    [x + lean, y + h],
    [x - 0.7 * w + 0.45 * lean, y + 0.5 * h],
  ];
  plate(to, q, { z: z - 0.05, deep: 0.1, cut: 0.05, back: true });
};

/** A sheet over (x0, y0) to (x1, y1) in `nu` by `nv` cells, each point pushed out and lit by `f`: dented, burnt. */
export const sheet = (
  to: To,
  [x0, y0, x1, y1]: readonly number[],
  [nu, nv]: Pt,
  f: (u: number, v: number) => readonly [out: number, k: number],
  m: Mat,
) => {
  const at = (i: number, j: number) => {
    const [u, v] = [i / nu, j / nv];
    const [z, k] = f(u, v);
    return [to([x0 + (x1 - x0) * u, y0 + (y1 - y0) * v, z]), k] as const;
  };
  for (let i = 0; i < nu; i++) {
    for (let j = 0; j < nv; j++) {
      const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
      const c = to([x0 + ((x1 - x0) * i) / nu, y0 + ((y1 - y0) * j) / nv, -9]);
      for (const t of (i + j) % 2
        ? [
            [0, 1, 2],
            [0, 2, 3],
          ]
        : [
            [0, 1, 3],
            [1, 2, 3],
          ]) {
        face(
          t.map(e => q[e][0]),
          m,
          c,
          t.map(e => q[e][1]),
        );
      }
    }
  }
};

/** Four strokes of war paint across a plate, as claws would, about (x, y). */
export const claws = (to: To, [x, y]: Pt, z: number, size: number, seed: number) => {
  for (let i = 0; i < 4; i++) {
    const h = (k: number) => hash(i, seed * 8 + k, 353);
    const [a, top, l] = [
      x + (i - 1.1) * 0.22 * size,
      y + (0.62 + 0.14 * h(0)) * size,
      (1.1 + 0.35 * h(1)) * size,
    ];
    const at = (u: number, v: number): Pt => [a + u * size - 0.3 * size * v, top - l * v];
    flat(
      to,
      [at(-0.015, 0), at(0.02, 0), at(0.07, 0.45), at(0.012, 1), at(-0.012, 1), at(-0.055, 0.5)],
      z,
      PAINT,
      0.9 + 0.3 * h(2),
    );
  }
};

/** The war mask (mask.ts), `k` times a head's size: its chin at `at`, looking along the yaw. */
export const warMask = (at: V, yaw: number, k: number, pitch = 0) =>
  place(o, skullOfSteel(), at as Vec3, basis(yaw, pitch), [0, 0, 0], k);
