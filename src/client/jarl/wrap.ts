// What lies on the Jarl's body: plates fitted by meeting his skin's distance (field.ts meet()) from outside, so that
// each keeps its height off him wherever it is put, and the lamps sunk in them.
import { STRIDE, add, cross, dot, mix, sub, unit } from '../mesh';
import type { Vec3 } from '../mesh';
import { JOINT as J, turn } from '../rig';
import type { Paint } from '../dictator/surface';
import { STUFF } from '../guards/data/stuff';
import { mean, quad, vertex } from '../shape/emit';
import { gridNormals } from '../shape/normal';
import { sinHash } from '../shape/sinhash';
import { along } from '../shape/vec';
import { body } from './body';
import { DARK, EDGE, IRON, METAL } from './data/paint';
import type { UV, Work } from './data/wear';
import { meet, wayOut } from './field';
import { hull } from './hull';
import { CUT, SEAM, mark, paced, stud } from './marks';
import type { Spot } from './marks';
import { BIND, onArm } from './rest';

export type Sheet = (u: number, v: number) => Vec3;

/** Cells of a piece at a level of detail (0 far, 1 near, 3 close): `n` close, fewer further. */
export const cellsOf = (n: number, lod: number, least = 2) =>
  Math.max(least, Math.round(n * (lod > 2 ? 1 : lod ? 0.62 : 0.34)));

/** Steel worn bright along its sides, `k` wide. */
export const worn =
  (k = 0.06): Paint =>
  (u, v) => {
    const e = Math.min(u, 1 - u, v, 1 - v) / k;
    return e < 1 ? [mix(EDGE, IRON, e), METAL] : [IRON, METAL];
  };

/**
 * A plate round a bone: from `a0` to `a1` about it (radians from ahead, towards his right), the ends of its
 * stretch `v` 0 and 1 where `at` puts them; `off` off the skin, `more` at (u, v) added.
 */
export const round = (
  at: (v: number) => Vec3,
  [ahead, aside]: [Vec3, Vec3],
  [a0, a1]: number[],
  off: number,
  more: (u: number, v: number) => number = () => 0,
  /** From how far out it comes in: short of the other leg, or of the trunk beside an arm. */
  from = 0.62,
): Sheet => {
  return (u, v) => {
    const a = a0 + (a1 - a0) * u;
    const d = unit(
      add(ahead.map(c => c * Math.cos(a)) as Vec3, aside.map(c => c * Math.sin(a)) as Vec3),
    );
    const p = add(at(v), d.map(c => c * from) as Vec3);
    return meet(body, p, d.map(c => -c) as Vec3, off + more(u, v), from);
  };
};
/** The frame of his sculpted right arm: ahead, and out from his side. */
export const ARM_FRAME: [Vec3, Vec3] = [[0, 0, -1], turn(BIND.rot[J.ARM_R], [1, 0, 0])];
export const UPRIGHT: [Vec3, Vec3] = [
  [0, 0, -1],
  [1, 0, 0],
];
/** Down his hanging arm from `y0` to `y1`, carried out. */
export const downArm =
  (y0: number, y1: number) =>
  (v: number): Vec3 =>
    onArm([0.046 * Math.min(1, -(y0 + (y1 - y0) * v) / 0.45), y0 + (y1 - y0) * v, 0]);
/** Up a line at (`x`, `z`) from `y0` to `y1`. */
export const upright =
  (x: number, z: number, y0: number, y1: number) =>
  (v: number): Vec3 => [x, y0 + (y1 - y0) * v, z];

/** The mirror of the vertices `s`, on his left. */
export const mirrored = (s: number[]): number[] => {
  const o: number[] = [];
  for (let i = 0; i < s.length; i += 3 * STRIDE) {
    for (const k of [0, 2, 1]) {
      const q = s.slice(i + k * STRIDE, i + (k + 1) * STRIDE);
      [q[0], q[3]] = [-q[0], -q[3]];
      o.push(...q);
    }
  }
  return o;
};

/** The point of the hull at the turn `a` from ahead and the height `y`, `off` off it. */
export const about = (a: number, y: number, off: number): Vec3 => {
  const d: Vec3 = [Math.sin(a), 0, -Math.cos(a)];
  return meet(hull, [0.62 * d[0], y, 0.02 + 0.62 * d[2]], [-d[0], 0, -d[2]], off, 0.62);
};
/** A plate's sheet round his trunk (data/wear.ts Around), `more` at (u, v) added to its height off him, its edges moved up by `lift`. */
export const around =
  (
    [[a0, a1], [y0, y1], off]: readonly [[number, number], [number, number], number, ...unknown[]],
    more: (u: number, v: number) => number = () => 0,
    lift: (u: number, v: number) => number = () => 0,
  ): Sheet =>
  (u, v) =>
    about(a0 + (a1 - a0) * u, y0 + (y1 - y0) * v + lift(u, v), off + more(u, v));

/** Lines across a plate: its bevel's, `k` of it at each end, and `n` cells between. */
const lines = (n: number, k: number) => [
  ...(k ? [0] : []),
  ...Array.from({ length: n + 1 }, (_, i) => k + ((1 - 2 * k) * i) / n),
  ...(k ? [1] : []),
];

export interface Steel {
  /** Cells each way, close. */
  cells: readonly [number, number];
  /** How much of it is bevelled along u's ends and v's. */
  bevel?: readonly [number, number];
  /** How far the bevel comes down, and its side under that. */
  drop?: number;
  deep?: number;
  /** Seen from under: it has an inner face. */
  lined?: boolean;
  rgb?: Vec3;
  layer?: number;
  /** The way it faces in its middle: out of him when absent. */
  out?: Vec3;
  /** What is worked into it (data/wear.ts). */
  work?: Work;
}
/** How thin a mark is still drawn from further than close: the least half width, the least stud. */
const SEEN = { half: 0.0034, stud: 0.0075 };
/** The line round a plate, `k` in from its sides. */
const framed = (k: number): UV[] => [
  [k, k],
  [1 - k, k],
  [1 - k, 1 - k],
  [k, 1 - k],
  [k, k],
];
/** Works `w` into the plate whose lines `us` and `vs` cross at `top`, the normals `n`: on its very triangles. */
const worked = (
  o: number[],
  { seams = [], studs = [], cuts = [], frame, r = 0.007 }: Work,
  [us, vs]: number[][],
  top: Vec3[][],
  n: Vec3[][],
  lod: number,
) => {
  const cell = (l: number[], x: number) => {
    const i = Math.max(1, l.findIndex(y => y >= x) < 0 ? l.length - 1 : l.findIndex(y => y >= x));
    return [i - 1, (x - l[i - 1]) / (l[i] - l[i - 1])];
  };
  const at = ([u, v]: UV): Spot => {
    const [i, a] = cell(us, u);
    const [j, b] = cell(vs, v);
    // The half of the cell it is in: quad()'s two triangles.
    const half = b >= a;
    const of = (g: Vec3[][]) => {
      const [p, q, k] = [g[i][j], half ? g[i][j + 1] : g[i + 1][j], g[i + 1][j + 1]];
      const [x, y] = half ? [b, a] : [a, b];
      return p.map((c, m) => c + (q[m] - c) * x + (k[m] - q[m]) * y) as Vec3;
    };
    return [of(top), unit(of(n))];
  };
  const line = (knots: UV[], half: number, strips: typeof CUT, tips?: number) => {
    if (lod > 2 || half >= SEEN.half) {
      const way = paced(knots, lod > 2 ? 0.022 : 0.045, k => at(k)[0]);
      mark(o, way.map(at), half, strips, lod > 2 ? 0.0016 : 0.003, tips);
    }
  };
  if (frame) {
    line(framed(frame), 0.0026, SEAM, 1);
  }
  seams.forEach(([knots, half]) => line(knots, half, SEAM));
  cuts.forEach(([knots, half]) => line(knots, half, CUT));
  for (const k of lod > 2 || r >= SEEN.stud ? studs : []) {
    stud(o, at(k), r, lod, mix(IRON, EDGE, 0.8));
  }
};
/** A plate of steel over the sheet `f`: its bevel on facets of its own, worn bright, its sides dark. */
export const steel = (
  f: Sheet,
  lod: number,
  { cells, bevel = [0.06, 0.1], drop = 0.01, deep = 0.02, rgb = IRON, ...S }: Steel,
): number[] => {
  const o: number[] = [];
  const layer = S.layer ?? METAL;
  const [us, vs] = [0, 1].map(k => lines(cellsOf(cells[k], lod, 1), lod ? bevel[k] : 0));
  const top = us.map(u => vs.map(v => f(u, v)));
  const [I, J] = [us.length - 1, vs.length - 1];
  let n = gridNormals(top);
  const mid = top[I >> 1][J >> 1];
  if (dot(n[I >> 1][J >> 1], S.out ?? wayOut(body, mid)) < 0) {
    n = n.map(r => r.map(c => c.map(x => -x) as Vec3));
  }
  const rim = (i: number, j: number) => +(i === 0 || j === 0 || i === I || j === J);
  const p = top.map((r, i) => r.map((q, j) => along(q, n[i][j], lod && rim(i, j) ? -drop : 0)));
  const low = p.map((r, i) => r.map((q, j) => along(q, n[i][j], -deep)));
  const put = (q: Vec3[], m: Vec3[], c: Vec3) =>
    quad(q, mean(m), k => vertex(o, q[k], m[k], c, layer));
  const flat = (q: Vec3[], out: Vec3): Vec3[] => {
    const m = unit(cross(sub(q[2], q[0]), sub(q[3], q[1])));
    const s = dot(m, out) < 0 ? (m.map(x => -x) as Vec3) : m;
    return [s, s, s, s];
  };
  for (let i = 0; i < I; i++) {
    for (let j = 0; j < J; j++) {
      const at = [
        [i, j],
        [i, j + 1],
        [i + 1, j + 1],
        [i + 1, j],
      ];
      const q = at.map(([a, b]) => p[a][b]);
      const m = at.map(([a, b]) => n[a][b]);
      const edge = lod && at.some(([a, b]) => rim(a, b));
      if (edge) {
        // Worn where it was struck, here more than there.
        const k = 0.3 + 0.5 * dice(i * 31 + j, cells[0]);
        put(q, flat(q, m[0]), mix(rgb, EDGE, k));
      } else {
        put(q, m, rgb);
      }
      if (S.lined) {
        const under = at.map(([a, b]) => low[a][b]);
        put(
          under,
          m.map(c => c.map(x => -x) as Vec3),
          DARK,
        );
      }
    }
  }
  const side = (a: number[], b: number[], from: number[]) => {
    const q = [p[a[0]][a[1]], p[b[0]][b[1]], low[b[0]][b[1]], low[a[0]][a[1]]];
    put(q, flat(q, sub(p[a[0]][a[1]], p[from[0]][from[1]])), mix(DARK, rgb, 0.5));
  };
  for (let i = 0; i < I; i++) {
    side([i, 0], [i + 1, 0], [i, 1]);
    side([i, J], [i + 1, J], [i, J - 1]);
  }
  for (let j = 0; j < J; j++) {
    side([0, j], [0, j + 1], [1, j]);
    side([I, j], [I, j + 1], [I - 1, j]);
  }
  if (lod && S.work) {
    worked(o, S.work, [us, vs], p, n, lod);
  }
  return o;
};

/**
 * A lamp sunk in a plate along the way `at` (0 to 1) in `n` pieces, `half` as wide, its plate facing `out` there: a
 * frame of steel, the guards' red energy at its bottom (guards/data/stuff.ts).
 */
export const lamp = (
  o: number[],
  at: (t: number) => Vec3,
  out: (p: Vec3) => Vec3,
  half: number,
  n: number,
  lod: number,
) => {
  const tip = (t: number, past: number) => {
    const [a, b] = [at(Math.max(0, t - 0.02)), at(Math.min(1, t + 0.02))];
    const way = unit(sub(b, a));
    const m = out(at(t));
    return { p: along(at(t), way, past), m, side: unit(cross(m, way)) };
  };
  const mids = Array.from({ length: n + 1 }, (_, i) => tip(i / n, 0));
  // Out from the middle: [how far, how high]; its foot, its crest, its floor.
  const [foot, crest] = [0.011, 0.005];
  const stations = lod
    ? [tip(0, -foot), tip(0, -crest), ...mids, tip(1, crest), tip(1, foot)]
    : mids;
  const over = lod
    ? [-half - foot, -half - crest, -half, half, half + crest, half + foot]
    : [-half, half];
  const ring = (k: number, last: number) => (lod ? Math.min(k, last - k, 2) : 2);
  const high = [-0.006, 0.008, 0.002];
  const g = stations.map(({ p, m, side }, i) =>
    over.map((x, j) =>
      along(
        along(p, side, x),
        m,
        high[Math.min(ring(i, stations.length - 1), ring(j, over.length - 1))],
      ),
    ),
  );
  for (let i = 1; i < g.length; i++) {
    for (let j = 1; j < over.length; j++) {
      const q = [g[i - 1][j - 1], g[i - 1][j], g[i][j], g[i][j - 1]];
      const is = Math.min(
        ...[i - 1, i].map(k => ring(k, g.length - 1)),
        ...[j - 1, j].map(k => ring(k, over.length - 1)),
      );
      const m = stations[i].m;
      let c = unit(cross(sub(q[2], q[0]), sub(q[3], q[1])));
      c = dot(c, m) < 0 ? (c.map(x => -x) as Vec3) : c;
      const [rgb, layer] = is === 2 ? [STUFF.seam, -2] : [mix(IRON, EDGE, is ? 0.1 : 0.5), METAL];
      quad(
        q,
        () => c,
        k => vertex(o, q[k], c, rgb, layer),
      );
    }
  }
};

/** A steady scatter: the `i`th of its numbers, 0 to 1. */
export const dice = (i: number, k = 0) => sinHash(i * 12.9898 + k * 78.233 + 1.37);
