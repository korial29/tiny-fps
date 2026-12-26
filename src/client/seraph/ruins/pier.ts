// A generated Seraphfall's terraces (gen/seraph/terraces.ts, the user, 2026-12-18): a balcony and
// a buttress pier of the sanctuary's masonry beside a lane's stone, drawn over each box. Courses
// of squared blocks, staggered, each its own length, the corners bonded (each course's corner
// stone runs past the next face, the next course the other way), tight within SKIN of every face
// (a runner jumps at them, hangs from their ledges and runs along them); paving over the top; two
// courses of corbels stepping in under the box, and the core showing in the joints. Red's, then
// mirrored for blue, as the ruins round the camps (ruin.ts).
import type { Vec3 } from '../../mesh';
import { MID, type Piece } from '../../../shared/seraph/constants';
import { mirrored, rnd, tone } from '../mesh';
import { block, turned } from './block';
import { BLOCK, PIER, TIGHT } from './data';
import { stone } from './frame';

/** The courses' bottoms and tops from `top` down to `foot`. */
const coursesOf = (foot: number, top: number, seed: number) => {
  const out: number[][] = [];
  let y = top;
  for (let k = 0; y > foot + 1e-6; k++) {
    const [a, b] = PIER.course;
    let y0 = y - (a + (b - a) * rnd(seed + k, 3));
    if (y0 - foot < PIER.least) {
      y0 = foot;
    }
    out.push([y0, y]);
    y = y0;
  }
  return out;
};

/** Cuts from `a` to `b`, `min` to `max` apart, the first staggered by course `k`. */
const cuts = (a: number, b: number, k: number, seed: number, min: number, max: number) => {
  const out = [a];
  let s = a + (k % 2 ? 0.5 : 1) * (min + (max - min) * rnd(seed + k, 17));
  for (let i = 0; s < b - min * 0.6; i++) {
    out.push(s);
    s += min + (max - min) * rnd(seed * 7 + k * 31 + i, 19);
  }
  out.push(b);
  return out;
};

/** A face of the box: the axis it looks along and the way, its normal out of it (its blocks run along (-n.z, 0, n.x)). */
type Face = { a: 0 | 2; way: 1 | -1; u: Vec3; n: Vec3 };
const FACES: Face[] = [
  { a: 0, way: 1, u: [0, 0, 1], n: [1, 0, 0] },
  { a: 0, way: -1, u: [0, 0, -1], n: [-1, 0, 0] },
  { a: 2, way: 1, u: [-1, 0, 0], n: [0, 0, 1] },
  { a: 2, way: -1, u: [1, 0, 0], n: [0, 0, -1] },
];
const UP: Vec3 = [0, 1, 0];

/** The masonry over red's box lo..hi into `o`, in red's stone or blue's. */
export const laid = (o: number[], lo: Vec3, hi: Vec3, red: boolean) => {
  const seed = Math.round(lo[0] * 13 + lo[2] * 7 + hi[1] * 3) % 9973;
  const hd = BLOCK.depth / 2;
  const paint = (burnt: number) => (p: Vec3, m: Vec3) => stone(p, m, red, burnt);
  /** The box's plane on axis `a` the way `way`, and its span along the other one. */
  const plane = (a: number, way: number) => (way > 0 ? hi[a] : lo[a]);
  /** A block of a ring: `n` out of its face, its middle on that face at (along, y), `id` its chances. */
  const lay = (
    n: Vec3,
    c: Vec3,
    long: number,
    y0: number,
    y1: number,
    id: number,
    tight: boolean,
    ends: boolean,
  ) => {
    const r = (q: number) => 2 * rnd(id, q) - 1;
    const disp = tight
      ? (rnd(id, 5) < 0.5 ? -TIGHT.out : TIGHT.in) * rnd(id, 6)
      : 0.06 * rnd(id, 6);
    const u: Vec3 = [-n[2], 0, n[0]];
    const ax = turned(u, UP, n, TIGHT.turn * r(9), TIGHT.turn * 0.5 * r(10));
    const burnt = tight ? 0.35 * Math.max(0, 1 - (hi[1] - y1) / 1.5) : 0;
    const k = 1 + PIER.tone * r(7);
    block(
      o,
      {
        c: [c[0] - n[0] * (disp + hd), (y0 + y1) / 2, c[2] - n[2] * (disp + hd)],
        ...ax,
        half: [long / 2 - BLOCK.joint, (y1 - y0) / 2 - BLOCK.joint, hd],
        bevel: BLOCK.bevel,
        flanks: ends || !tight,
      },
      (p, m) => tone(paint(burnt)(p, m), k),
    );
  };
  /**
   * A course from y0 to y1, `inset` in from the box: square at its corners, bonded (on even courses
   * the faces across x run the box's length, the others stop short of them by a block's depth; the
   * next course the other way round), or chamfered (`cut`), a block across each corner.
   */
  const ring = (y0: number, y1: number, k: number, inset: number, tight: boolean, cut = 0) => {
    for (const [fi, f] of FACES.entries()) {
      const b = 2 - f.a;
      const short = cut || ((k + f.a / 2) % 2 ? BLOCK.depth : 0);
      const [s0, s1] = [lo[b] + inset + short, hi[b] - inset - short];
      const at = cuts(s0, s1, k, seed + fi * 101, PIER.block[0], PIER.block[1]);
      for (let i = 0; i < at.length - 1; i++) {
        const c: Vec3 = [0, 0, 0];
        c[f.a] = plane(f.a, f.way) - f.way * inset;
        c[b] = (at[i] + at[i + 1]) / 2;
        const id = seed * 977 + k * 61 + fi * 13 + i;
        lay(f.n, c, at[i + 1] - at[i], y0, y1, id, tight, i == 0 || i == at.length - 2);
      }
    }
    if (cut) {
      for (const [j, [sx, sz]] of [
        [1, 1],
        [-1, 1],
        [-1, -1],
        [1, -1],
      ].entries()) {
        const n: Vec3 = [sx * Math.SQRT1_2, 0, sz * Math.SQRT1_2];
        const c: Vec3 = [plane(0, sx) - (sx * cut) / 2, 0, plane(2, sz) - (sz * cut) / 2];
        lay(n, c, cut * Math.SQRT2, y0, y1, seed * 977 + k * 61 + 71 + j, tight, true);
      }
    }
  };
  // The cap's course and the plinth's square, the courses between chamfered.
  const laidCourses = coursesOf(lo[1], hi[1], seed);
  laidCourses.forEach(([y0, y1], k) =>
    ring(y0, y1, k, 0, true, k && k < laidCourses.length - 1 ? PIER.chamfer : 0),
  );
  // The core behind the joints: a flat face a side, PIER.core in.
  for (const f of FACES) {
    const b = 2 - f.a;
    const c: Vec3 = [0, (lo[1] + hi[1]) / 2, 0];
    c[f.a] = plane(f.a, f.way) - f.way * (PIER.core + 0.01);
    c[b] = (lo[b] + hi[b]) / 2;
    block(
      o,
      {
        c,
        u: f.u,
        v: UP,
        n: f.n,
        half: [(hi[b] - lo[b]) / 2 - PIER.core, (hi[1] - lo[1]) / 2 - 0.02, 0.01],
        bevel: 0,
        flanks: false,
      },
      (p, m) => stone(p, m, red, 0.6),
    );
  }
  // The paving: slabs over the top, its rows across x, each row's joints staggered.
  const t = PIER.slabThick / 2;
  const rows = cuts(lo[2], hi[2], 0, seed + 7, PIER.slab[0], PIER.slab[1]);
  for (let j = 0; j < rows.length - 1; j++) {
    const at = cuts(lo[0], hi[0], j, seed + 31 * j, PIER.slab[0], PIER.slab[1]);
    for (let i = 0; i < at.length - 1; i++) {
      const id = seed * 31 + j * 17 + i;
      block(
        o,
        {
          c: [(at[i] + at[i + 1]) / 2, hi[1] - t + 0.005 * rnd(id, 2), (rows[j] + rows[j + 1]) / 2],
          ...turned([1, 0, 0], [0, 0, 1], UP, 0.015 * (2 * rnd(id, 3) - 1), 0),
          half: [
            (at[i + 1] - at[i]) / 2 - BLOCK.joint,
            (rows[j + 1] - rows[j]) / 2 - BLOCK.joint,
            t,
          ],
          bevel: 0.04,
          flanks: false,
        },
        paint(0.25),
      );
    }
  }
  // The corbels under the box, each course stepping in, and the last one's soffit.
  let y = lo[1];
  for (let k = 1; k <= PIER.corbels; k++) {
    const inset = PIER.step * k;
    if (hi[0] - lo[0] < 2 * inset + 1 || hi[2] - lo[2] < 2 * inset + 1) {
      break;
    }
    ring(y - PIER.high, y, k, inset, false);
    y -= PIER.high;
  }
  const inset = PIER.step * PIER.corbels;
  block(
    o,
    {
      c: [(lo[0] + hi[0]) / 2, y + 0.1, (lo[2] + hi[2]) / 2],
      u: [1, 0, 0],
      v: [0, 0, -1],
      n: [0, -1, 0],
      half: [(hi[0] - lo[0]) / 2 - inset, (hi[2] - lo[2]) / 2 - inset, 0.1],
      bevel: 0,
      flanks: false,
    },
    (p, m) => stone(p, m, red, 0.5),
  );
  // Stones torn half out of the soffit, hanging, tilted.
  const [w0, w1] = [lo[0] + inset + 0.5, hi[0] - inset - 0.5];
  const [z0, z1] = [lo[2] + inset + 0.5, hi[2] - inset - 0.5];
  const torn = PIER.torn[0] + Math.floor(rnd(seed, 41) * (PIER.torn[1] - PIER.torn[0] + 1));
  for (let i = 0; i < torn && w1 > w0 && z1 > z0; i++) {
    const id = seed * 53 + i;
    const r = (q: number) => 2 * rnd(id, q) - 1;
    const size = PIER.tornSize[0] + (PIER.tornSize[1] - PIER.tornSize[0]) * rnd(id, 1);
    const half = [size * (0.7 + 0.4 * rnd(id, 2)), size * 0.6, size * (0.5 + 0.3 * rnd(id, 3))];
    block(
      o,
      {
        c: [w0 + (w1 - w0) * rnd(id, 4), y - half[1] * 0.7, z0 + (z1 - z0) * rnd(id, 5)],
        ...turned(
          [1, 0, 0],
          UP,
          [0, 0, -1],
          Math.PI * r(6),
          PIER.tornTilt * r(7),
          PIER.tornTilt * r(8),
        ),
        half,
        taper: rnd(id, 9) < 0.5 ? 1.3 : undefined,
        bevel: 0.05,
        flanks: true,
        back: true,
      },
      (p, m) => tone(stone(p, m, red, 0.4), 0.8 + 0.2 * rnd(id, 10)),
    );
  }
};

/** The masonry over the box of `p`, red's own or blue's mirror of its red twin. */
export const pier = (o: number[], p: Piece) => {
  const red = p.min[2] > MID;
  const lo: Vec3 = red ? p.min : [p.min[0], p.min[1], 2 * MID - p.max[2]];
  const hi: Vec3 = red ? p.max : [p.max[0], p.max[1], 2 * MID - p.min[2]];
  const t: number[] = [];
  laid(t, lo, hi, red);
  for (const v of red ? t : mirrored(t, MID)) {
    o.push(v);
  }
};
