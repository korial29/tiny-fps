// Seraphfall's ruins (docs/SERAPH.md): a section's masonry, red's frame. Courses of squared blocks,
// staggered, each its own length, laid on the inner face over a core of rubble walling. Where a
// runner touches the face the blocks lie within SKIN of it, the core's joints too; out of reach they
// are loose: pushed out and in, turned, some gone and their holes showing the core. The core's
// outer face, its ends, its broken top and the window's reveals are flat, the shader's ashlar
// (STONY) drawn on them.
import type { Vec3 } from '../../mesh';
import { unit } from '../../mesh';
import { COURSE, FOOT, THICK } from '../../../shared/seraph/ruins';
import { grid } from '../../shape/grid';
import { ease } from '../../shape/ease';
import { rnd } from '../mesh';
import { HEART_GLOW } from '../data';
import { STONY } from '../matter';
import { block, turned } from './block';
import { BLOCK, CORE, EDGE_GLOW, LOOSE, TIGHT } from './data';
import { glow, normal, stone, type Frame } from './frame';

/** How a stretch of wall is laid. */
export type Work = {
  f: Frame;
  red: boolean;
  /** Its own stones' chances. */
  seed: number;
  s0: number;
  s1: number;
  /** Where its blocks stop (world y, at `s`). */
  top: (s: number) => number;
  /** Under this (world y) a runner touches the face: the blocks lie tight. */
  touch: number;
  /** Whether a block centred at (s, y) is left out: a window's opening and its arch's ring. */
  hole?: (s: number, y: number) => boolean;
  /** Joints every course has (a window's jambs). */
  joints?: number[];
};

/** The courses' bottoms and tops from the foot up to `to`. */
export const courses = (to: number) => {
  const out: number[][] = [];
  let y = FOOT;
  for (let k = 0; y < to - 0.01; k++) {
    const h = k ? COURSE[1] : COURSE[0];
    out.push([y, y + h]);
    y += h;
  }
  return out;
};

/** Where course `k`'s joints fall between `a` and `b` (stops included): staggered, each block its own length. */
const cuts = (a: number, b: number, k: number, seed: number) => {
  const out = [a];
  let s = a + (k % 2 ? 0.5 : 1) * (BLOCK.min + (BLOCK.max - BLOCK.min) * rnd(seed + k, 17));
  for (let i = 0; s < b - BLOCK.min * 0.6; i++) {
    out.push(s);
    s += BLOCK.min + (BLOCK.max - BLOCK.min) * rnd(seed * 7 + k * 31 + i, 19);
  }
  out.push(b);
  return out;
};

/** The broken top's share near a height: 0 a metre and a half under `top`, 1 at it. */
const near = (y: number, top: number) => ease(1 - (top - y) / 1.5);

/** The blocks of stretch `w` on its inner face. */
export const blocks = (o: number[], w: Work) => {
  const { f, red, seed } = w;
  const u = unit(f.dir(1, 0, 0));
  const n = unit(f.dir(0, 0, -1));
  const up: Vec3 = [0, 1, 0];
  const stops = [w.s0, ...(w.joints ?? []).filter(s => s > w.s0 && s < w.s1), w.s1].sort(
    (a, b) => a - b,
  );
  const high = Math.max(
    ...Array.from({ length: 9 }, (_, i) => w.top(w.s0 + ((w.s1 - w.s0) * i) / 8)),
  );
  courses(high).forEach(([y0, y1], k) => {
    for (let q = 0; q < stops.length - 1; q++) {
      const at = cuts(stops[q], stops[q + 1], k, seed + q * 101);
      for (let i = 0; i < at.length - 1; i++) {
        const [a, b] = [at[i], at[i + 1]];
        const sc = (a + b) / 2;
        const yc = (y0 + y1) / 2;
        const top = w.top(sc);
        const out = (q: number, y: number) => w.hole?.(q, y) ?? false;
        if (
          y1 > top + 0.05 ||
          [a + 0.05, sc, b - 0.05].some(q => [y0 + 0.05, yc, y1 - 0.05].some(y => out(q, y)))
        ) {
          continue;
        }
        const id = seed * 977 + k * 61 + q * 13 + i;
        const free = y0 >= w.touch - 0.01;
        const edge = near(y1, top);
        if (rnd(id, 3) < (free ? LOOSE.gone + LOOSE.top * edge : TIGHT.gone)) {
          continue;
        }
        const loose = free && rnd(id, 4) < LOOSE.share + LOOSE.top * edge;
        const r = (k: number) => 2 * rnd(id, k) - 1;
        // Pushed in, or out toward the perch, and turned.
        const disp = loose
          ? rnd(id, 5) < 0.3
            ? -LOOSE.out * rnd(id, 6)
            : LOOSE.in * rnd(id, 6)
          : (rnd(id, 5) < 0.5 ? -TIGHT.out : TIGHT.in) * rnd(id, 6);
        const ax = loose
          ? turned(u, up, n, LOOSE.yaw * r(9), LOOSE.roll * r(10), 0.05 * r(11))
          : turned(u, up, n, TIGHT.turn * r(9), TIGHT.turn * 0.5 * r(10));
        const hd = BLOCK.depth / 2;
        // A loose block slips a little down its course, a tight one keeps its bed.
        const sink = loose ? 0.04 * rnd(id, 12) : 0;
        block(
          o,
          {
            c: f.at(sc + (loose ? 0.05 * r(13) : 0), yc - sink, disp + hd),
            ...ax,
            half: [(b - a) / 2 - BLOCK.joint, (y1 - y0) / 2 - BLOCK.joint, hd],
            bevel: BLOCK.bevel,
            flanks: loose || y1 > top - 0.45 || a == w.s0 || b == w.s1,
          },
          (p, m) => stone(p, m, red, (free ? 0.85 : 0.4) * near(p[1], top)),
        );
      }
    }
  });
};

/**
 * The core behind the blocks over `cols` (s, sorted), from `bottom` to `top` (world y at s): its
 * face (CORE deep: within SKIN under `touch`, deeper over it), its outer face, and its broken top,
 * glowing faintly along its edge where it is out of reach.
 */
export const core = (
  o: number[],
  f: Frame,
  red: boolean,
  cols: number[],
  bottom: (s: number) => number,
  top: (s: number) => number,
  touch: number,
) => {
  const lo = cols.map(bottom);
  const hi = cols.map((s, i) => Math.max(lo[i], top(s)));
  const m = cols.length - 1;
  const paint = (burnt: number) => (p: Vec3, q: Vec3) => stone(p, q, red, burnt);
  // Its face, a step back over `touch`.
  const rows = (i: number) => {
    if (hi[i] <= lo[i] + 0.01) {
      return [0, 1, 2, 3].map(() => [lo[i], CORE[0]]);
    }
    const t = Math.min(Math.max(touch, lo[i]), hi[i]);
    return [
      [lo[i], CORE[0]],
      [t, CORE[0]],
      [t, CORE[1]],
      [hi[i], CORE[1]],
    ];
  };
  grid(
    o,
    m,
    3,
    (i, j) => {
      const [y, d] = rows(i)[j];
      const p = f.at(cols[i], y, d);
      const q = j == 1 || j == 2 ? normal(f, 0, 1, 0) : normal(f, 0, 0, -1);
      return [p, q, paint(near(y, hi[i]) * 0.8)(p, q)];
    },
    STONY,
  );
  grid(
    o,
    m,
    1,
    (i, j) => {
      const p = f.at(cols[i], j ? hi[i] : lo[i], THICK);
      const q = normal(f, 0, 0, 1);
      return [p, q, paint(j ? 0.8 : 0)(p, q)];
    },
    STONY,
  );
  // The top, face to face, folded to nothing where none stands.
  grid(
    o,
    m,
    1,
    (i, j) => {
      const front = hi[i] > touch + 0.01 ? CORE[1] : 0;
      const p = f.at(cols[i], hi[i], j && hi[i] > lo[i] + 0.01 ? THICK : front);
      const q = normal(f, 0, 1, 0);
      return [p, q, paint(1)(p, q)];
    },
    STONY,
  );
  grid(
    o,
    m,
    1,
    (i, j) => {
      const on = hi[i] > touch + 0.3 && hi[i] > lo[i] + 0.01;
      const y = hi[i] - (j || !on ? 0 : EDGE_GLOW[0]);
      return [
        f.at(cols[i], y, CORE[1] - 0.01),
        normal(f, 0, 0, -1),
        glow(red, on ? EDGE_GLOW[1] : 0),
      ];
    },
    HEART_GLOW,
  );
};

/** A flat end of a section at `s` from the foot to `y`, through the wall, looking `way` along it. */
export const end = (o: number[], f: Frame, red: boolean, s: number, y: number, way: number) =>
  grid(
    o,
    1,
    1,
    (i, j) => {
      const p = f.at(s, i ? y : FOOT - 0.1, j ? THICK : 0);
      const q = normal(f, way, 0, 0);
      return [p, q, stone(p, q, red, i ? 0.8 : 0)];
    },
    STONY,
  );

/** The joint between two courses nearest `y`. */
const joint = (y: number) => {
  const base = FOOT + COURSE[0];
  return base + Math.round((y - base) / COURSE[1]) * COURSE[1];
};

/**
 * The broken top of a stretch out of reach: round `h` (world y), a step every `step` metres, each
 * its own height (`id`) on a course's joint, so the blocks fill it.
 */
export const jagged = (h: number, amp: number, step: number, id: number) => (s: number) =>
  joint(h + amp * (rnd(id * 31 + Math.floor(s / step), 41) - 0.5));

/** Columns `cols` with a pair at each of a jagged top's steps, `step` apart, between them: its risers stand upright. */
export const risers = (cols: number[], step: number) => {
  const [a, b] = [cols[0], cols[cols.length - 1]];
  const out = [...cols];
  for (let k = Math.ceil(a / step); k * step < b; k++) {
    out.push(k * step - 1e-3, k * step + 1e-3);
  }
  return out.filter(s => s >= a && s <= b).sort((x, y) => x - y);
};
