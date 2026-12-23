// The Maya stone of the open Landfall (gen/open/beach/): limestone blocks, bevelled, in the ruins' own
// paint (../ruins.ts, ../granite.ts): the squares' and the platforms' slabs, the platforms' faces, their
// parapets and ramps, the kerbs round the cenotes, the stones that line the ways.
import type { OpenDef, Wall } from '../../../shared/gen/open/types';
import { SURF } from '../../../shared/gen/open/types';
import { WALL_H, WALL_T } from '../../../shared/gen/open/data';
import { FOOTING } from '../../../shared/gen/open/beach/data';
import { hash } from '../../../shared/maths/hash';
import { TEX } from '../../../shared/types';
import { STRIDE, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { climbOf, heightAt, off, sides } from '../../open/plan';
import { lean, slope } from '../../open/slope';
import { lerp } from '../../shape/vec';
import { RUIN_MARK } from '../data';
import { block } from '../ruins';
import { GUARD, KERB, LINING, PAVING, RIM, SLAB } from './data';
import type { Foot } from '../../open/feet';

/** The stone of a map: its warmth and its shade by the palette's sand (../ruins.ts tint()). */
export interface Stone {
  warm: number;
  dark: number;
}

/** A face a b c d of stone with the normal `n`. */
const face = (o: number[], p: Vec3[], n: Vec3, warm: number, moss: number, shade: number) => {
  for (const i of [0, 1, 2, 0, 2, 3]) {
    o.push(...p[i], ...n, RUIN_MARK - 100 * warm, moss, TEX.ROCK, shade);
  }
};

/** What was drawn since `from` turned to stone. */
const stoned = (o: number[], from: number, warm: number, moss: number, shade: number) => {
  for (let i = from; i < o.length; i += STRIDE) {
    [o[i + 6], o[i + 7], o[i + 8], o[i + 9]] = [RUIN_MARK - 100 * warm, moss, TEX.ROCK, shade];
  }
};

/** A block of the seed `s` from `lo` to `hi`, `k` its shade. */
export const hewn = (
  o: number[],
  lo: readonly number[],
  hi: readonly number[],
  { warm, dark }: Stone,
  s: number,
  k = 0.9,
  bevel = 0.08,
  moss = 0.5,
) =>
  block(o, lo as Vec3, hi as Vec3, bevel, dark * k * (0.93 + 0.14 * hash(s, 3, 47)), [
    warm,
    moss * hash(s, 4, 47),
  ]);

/** A block that hangs past what it lies on: hewn(), and its underside. */
export const ledge = (
  o: number[],
  lo: readonly number[],
  hi: readonly number[],
  stone: Stone,
  s: number,
  k = 0.9,
  bevel = 0.08,
  moss = 0.5,
) => {
  hewn(o, lo, hi, stone, s, k, bevel, moss);
  const y = lo[1] + Math.min(bevel, ...hi.map((h, i) => (h - lo[i]) / 3));
  const under: Vec3[] = [
    [lo[0], y, lo[2]],
    [hi[0], y, lo[2]],
    [hi[0], y, hi[2]],
    [lo[0], y, hi[2]],
  ];
  face(o, under, [0, -1, 0], stone.warm, 0, stone.dark * k * 0.5);
};

/** A carving proud of a face that looks along z at `z`, out by `t` (its way): a flat boss of four bevels, `k` its shade. */
export const boss = (
  o: number[],
  [x0, y0, x1, y1]: number[],
  z: number,
  t: number,
  { warm, dark }: Stone,
  k: number,
) => {
  const e = 0.04;
  const [m, w] = [Math.sign(t), z + t];
  const [a, b]: Vec3[][] = [
    [
      [x0, y0, z],
      [x1, y0, z],
      [x1, y1, z],
      [x0, y1, z],
    ],
    [
      [x0 + e, y0 + e, w],
      [x1 - e, y0 + e, w],
      [x1 - e, y1 - e, w],
      [x0 + e, y1 - e, w],
    ],
  ];
  const ways = [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0],
  ];
  face(o, b, [0, 0, m], warm, 0, dark * k);
  ways.forEach(([u, v], i) => {
    const j = (i + 1) % 4;
    face(o, [a[i], a[j], b[j], b[i]], unit([u, v, m]), warm, 0, dark * k * (0.75 + 0.2 * v));
  });
};

/** Cuts between a and b, about SLAB.side apart, neither end. */
const between = (a: number, b: number) => {
  const n = Math.max(1, Math.round((b - a) / SLAB.side));
  return Array.from({ length: n - 1 }, (_, i) => lerp(a, b, (i + 1) / n));
};

/** The squares' and the platforms' slabs into `o`: flags of the shader's own (../granite.ts), clean but in their joints and along the paving's edge. */
export const slabs = (o: number[], open: OpenDef, { warm, dark }: Stone) => {
  const { edge: E, plaza, deck } = SLAB;
  const paved = open.floors.filter(({ surf }) => surf === SURF.PLAZA || surf === SURF.DECK);
  const rects = [...paved.map(({ q }) => q), ...open.ramps.map(({ q }) => q)];
  const stone = (x: number, z: number) =>
    rects.some(([x0, z0, x1, z1]) => x > x0 && x < x1 && z > z0 && z < z1);
  /** 1 at a corner on the paving's edge, 0 within it. */
  const rim = (x: number, z: number) =>
    [-0.1, 0.1].every(a => [-0.1, 0.1].every(b => stone(x + a, z + b))) ? 0 : 1;
  for (const { q, h, surf } of paved) {
    const shade = dark * (surf === SURF.DECK ? deck : plaza);
    const y = open.ground + h;
    const cuts = (lo: number, hi: number) =>
      hi - lo > 3 * E ? [lo, lo + E, ...between(lo + E, hi - E), hi - E, hi] : [lo, hi];
    const [xs, zs] = [cuts(q[0], q[2]), cuts(q[1], q[3])];
    for (let j = 0; j + 1 < zs.length; j++) {
      for (let i = 0; i + 1 < xs.length; i++) {
        for (const [a, b] of [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 0],
          [1, 1],
          [0, 1],
        ]) {
          const [x, z] = [xs[i + a], zs[j + b]];
          o.push(x, y, z, 0, 1, 0, RUIN_MARK - 100 * warm, PAVING + rim(x, z), TEX.ROCK, shade);
        }
      }
    }
  }
  // The course let into a square, and the stones along the ways.
  open.marks.forEach(({ q, h, k }, s) => {
    const y = open.ground + h;
    if (k === 'inlay') {
      const at = y + 0.014;
      face(
        o,
        [
          [q[0], at, q[1]],
          [q[2], at, q[1]],
          [q[2], at, q[3]],
          [q[0], at, q[3]],
        ],
        [0, 1, 0],
        warm,
        PAVING,
        dark * 0.62,
      );
    } else if (k === 'edge') {
      const [w, l] = [q[2] - q[0], q[3] - q[1]];
      const long = Math.max(w, l);
      const n = Math.max(1, Math.round(long / LINING.every));
      for (let i = 0; i < n; i++) {
        const t = (long * (i + 0.5)) / n;
        const [x, z] = w > l ? [q[0] + t, (q[1] + q[3]) / 2] : [(q[0] + q[2]) / 2, q[1] + t];
        const r = LINING.half * (0.8 + 0.5 * hash(i, s, 87));
        const seed = 31 * s + i;
        hewn(
          o,
          [x - r, y - 0.2, z - r],
          [x + r, y + LINING.high, z + r],
          { warm, dark },
          seed,
          1.05,
        );
      }
    }
  });
};

/** A parapet of blocks on a run of edge, its floor at `y`. */
const guard = (o: number[], w: Wall, y: number, stone: Stone) => {
  const long = w.to - w.from;
  const n = Math.max(1, Math.round(long / GUARD.pitch));
  for (let i = 0; i < n; i++) {
    const [a, b] = [i, i + 1].map(k => w.from + (long * k) / n);
    const s = Math.round(a * 7 + w.at * 13);
    const high = lerp(GUARD.high[0], GUARD.high[1], hash(s, 1, 89)) * WALL_H;
    hewn(o, ...off(w, a + 0.02, b - 0.02, y, y + high, 0, -WALL_T), stone, s, 0.98, GUARD.bevel);
  }
};

/** The platforms' faces and parapets into `o`; the bare ground's edges are banks and kerbs, the bridges' are wood. */
export const edges = (o: number[], open: OpenDef, stone: Stone) => {
  for (const w of open.walls) {
    if (w.slope || w.bridge || w.h === 0) {
      continue;
    }
    const y = open.ground + w.h;
    const foot = w.deep ? open.ground - FOOTING : open.ground - 0.2;
    const s = Math.round(w.from * 3 + w.at * 5);
    hewn(o, ...off(w, w.from, w.to, foot, y - RIM.high, 0, -WALL_T), stone, s, 0.86, 0.02);
    ledge(o, ...off(w, w.from, w.to, y - RIM.high, y, RIM.out, -WALL_T), stone, s + 1, 1.05, 0.08);
    if (!w.deep) {
      // A step at its foot, inside the wall's own line for a body: a hand's breadth.
      hewn(
        o,
        ...off(w, w.from, w.to, foot, open.ground + 0.35, 0.1, -0.1),
        stone,
        s + 2,
        0.8,
        0.06,
      );
    }
    guard(o, w, y, stone);
  }
};

/** The ramps into `o`: a slope of the same slabs, courses across it, a parapet along each side. */
export const ramps = (o: number[], open: OpenDef, stone: Stone) => {
  const { warm, dark } = stone;
  open.ramps.forEach(r => {
    const c = climbOf(open, r);
    const [t0, t1] = c.a === 0 ? [r.q[1], r.q[3]] : [r.q[0], r.q[2]];
    const p = (u: number, t: number, d = 0): Vec3 =>
      c.a === 0 ? [u, heightAt(c, u) + d, t] : [t, heightAt(c, u) + d, u];
    const n = lean(c);
    const rows = Math.round((c.s1 - c.s0) / 1.5);
    for (let i = 0; i < rows; i++) {
      const [a, b] = [i, i + 1].map(k => c.s0 + ((c.s1 - c.s0) * k) / rows);
      const shade = dark * SLAB.deck * (i % 2 ? 0.94 : 1.04);
      face(o, [p(a, t0), p(b, t0), p(b, t1), p(a, t1)], n, warm, PAVING, shade);
      // A dark joint at each course: a climb, told from the level from above.
      const j = [p(a, t0 + 0.5, 0.012), p(a + 0.16, t0 + 0.5, 0.012)];
      const e = [p(a + 0.16, t1 - 0.5, 0.012), p(a, t1 - 0.5, 0.012)];
      face(o, [...j, ...e], n, warm, 0, dark * 0.5);
    }
    let from = o.length;
    slope(o, c, [c.s0, c.s1], [t0, t1], [0, -0.012], [1, 1, 1], -1, open.ground - 0.05);
    stoned(o, from, warm, 0.3, dark * 0.82);
    from = o.length;
    for (const [at, up, a, b] of sides(open, c, r)) {
      const [lo, hi] = up ? [at - WALL_T, at] : [at, at + WALL_T];
      slope(o, c, [a, b], [lo, hi], [-0.05, WALL_H - 0.1], [1, 1, 1], -1);
      slope(o, c, [a, b], [lo - 0.07, hi + 0.07], [WALL_H - 0.1, WALL_H + 0.03], [1, 1, 1], -1);
    }
    stoned(o, from, warm, 0.35, dark * 0.98);
  });
};

/** The kerb round a cenote into `o`: hewn blocks over the wall along the closed `line`, down into the water. */
export const kerb = (o: number[], ground: number, line: Foot[], { warm, dark }: Stone) => {
  const { thick, foot, high, bevel, gap } = KERB;
  line.forEach((a, i) => {
    const b = line[(i + 1) % line.length];
    if (!a.on && !b.on) {
      return;
    }
    const long = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const g = Math.min(0.2, gap / long);
    /** The block's plan at `d` out of the face and the share `t` along it, `e` its bevel in. */
    const at = (t: number, d: number, y: number): Vec3 => {
      const [u, v] = [lerp(a.u, b.u, t), lerp(a.v, b.v, t)];
      return [lerp(a.x, b.x, t) + u * d, y, lerp(a.z, b.z, t) + v * d];
    };
    const s = Math.round(a.x * 5 + a.z * 11);
    const [y0, y1] = [ground + foot, ground + lerp(high[0], high[1], hash(s, 1, 93))];
    const e = bevel / long;
    const wide = thick + 0.15 * hash(s, 2, 93);
    const ring = (d: number, y: number): Vec3[] => [
      at(g / 2 + d * e, d * bevel, y),
      at(1 - g / 2 - d * e, d * bevel, y),
      at(1 - g / 2 - d * e, wide - d * bevel, y),
      at(g / 2 + d * e, wide - d * bevel, y),
    ];
    const [low, neck, top] = [ring(0, y0), ring(0, y1 - bevel), ring(1, y1)];
    const shade = dark * (0.86 + 0.16 * hash(s, 3, 93));
    const moss = 0.15 + 0.6 * hash(s, 4, 93);
    const [u, v] = [(a.u + b.u) / 2, (a.v + b.v) / 2];
    const ways: Vec3[] = [
      [-u, 0, -v],
      [v, 0, -u],
      [u, 0, v],
      [-v, 0, u],
    ];
    // Its ends look along the line.
    const along = unit([b.x - a.x, 0, b.z - a.z]);
    ways[1] = along;
    ways[3] = [-along[0], 0, -along[2]];
    for (let k = 0; k < 4; k++) {
      const m = (k + 1) % 4;
      const n = unit(ways[k]);
      face(o, [low[k], low[m], neck[m], neck[k]], n, warm, moss, shade * 0.92);
      face(o, [neck[k], neck[m], top[m], top[k]], unit([n[0], 1, n[2]]), warm, moss, shade * 1.08);
    }
    face(o, top, [0, 1, 0], warm, moss, shade);
  });
};
