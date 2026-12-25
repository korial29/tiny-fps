// The marine's shoulder bells against the body under them (`pose-report --clearance bell_r:sleeve_r`):
// a bell is a shell of its own (ninja/pads.ts), no part of the skin, and what it covers is meant to
// be inside it. So its pairs read the other way round: the least depth of the part under the bell's
// outer face, negative where the part has come out through it; and how far the bell's lower rim
// stands off the arm at most, the flap a bell that does not follow the arm leaves; and how far its
// inner edge stands off the trunk, the loose corner a bell that only follows the arm leaves.
import { nearest } from '../../../shared/maths/triangle';
import { LIMB } from '../../../shared/types';
import { armor, wornOf } from '../../armor/wear';
import { CORNER, TRI } from '../../armor/types';
import { BICEPS } from '../../armor/regions/arm';
import { REGIONS } from '../../armor/regions/table';
import { STRIDE, cross, dot } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { bend } from '../../armor/bell/bend';
import { BELL } from '../../armor/bell/data';
import { bellAt } from '../../armor/bell/pose';
import { bell, bellN } from '../../armor/bell/shape';
import { JOINT as J, turn } from '../../rig';
import type { Skin } from '../../skin/lofts';
import { SWING_L, SWING_R } from '../../skin/lofts';
import { body, skin } from '../../skin/pose';
import type { Solved } from './angles';
import { signed, spheresOf } from './clearance';
import type { Clearance, Pair, Patch } from './clearance';
import { CLEARANCE } from './data';
import { replay } from './run';
import type { Options } from './run';

/** The bell's outer face as a grid: columns round it and rows down it, as the near one is drawn. */
const [COLS, ROWS] = [20, 12];
const at = (c: number, r: number) => c * (ROWS + 1) + r;
const VERTS = (COLS + 1) * (ROWS + 1);

/** The grid's triangles and its open border: its two ends and its lower rim. */
const GRID: Patch = (() => {
  const tris: number[] = [];
  const rimVerts = new Set<number>();
  const rimEdges = new Set<string>();
  const edge = (a: number, b: number) => {
    rimVerts.add(a).add(b);
    rimEdges.add(a < b ? `${a} ${b}` : `${b} ${a}`);
  };
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r < ROWS; r++) {
      tris.push(at(c, r), at(c, r + 1), at(c + 1, r + 1), at(c, r), at(c + 1, r + 1), at(c + 1, r));
    }
    edge(at(c, ROWS), at(c + 1, ROWS));
    // Its top, where all its columns meet, is the ends' too.
    edge(at(c, 0), at(c + 1, 0));
  }
  for (let r = 0; r < ROWS; r++) {
    edge(at(0, r), at(0, r + 1));
    edge(at(COLS, r), at(COLS, r + 1));
  }
  return { verts: [], tris, rimVerts, rimEdges };
})();

/** The grid at rest on the right shoulder, his size: places and normals. */
const REST: [Vec3, Vec3][] = Array.from({ length: VERTS }, (_, i) => {
  const [c, r] = [Math.floor(i / (ROWS + 1)), i % (ROWS + 1)];
  const [u, v] = [(2 * c) / COLS - 1, r / ROWS];
  const [p, n] = [bell(u, v), bellN(u, v)];
  // Out of the bell: away from its middle line, or up at its top.
  const out = n[0] * (p[0] - BELL.x) + n[2] * p[2] + n[1] * Math.max(p[1], 0) < 0 ? -1 : 1;
  return [p, [n[0] * out, n[1] * out, n[2] * out]];
});

/**
 * A frame's reading (metres): the least depth under the bell's outer face, the rim's most gap to the
 * arm, and its inner edge's (its two ends, up to where they meet over the shoulder) to the body.
 */
export interface Reading {
  depth: number;
  gap: number;
  edge: number;
}

/** Farther out of a bell's face than this, a point is the rest of the body beside it, not come through it (metres). */
const REACH = 0.05;

const PALETTE = Array.from({ length: 256 }, () => [0, 0, 0]);

/**
 * The triangles (their first vertex, as drawn: the skin's, then the armour's) of the sleeve on
 * `side`: the arm's own skin over the elbow and the biceps' plate. The shoulder's skin that hangs
 * on the trunk too is left out: the bell sits on it. In the `ninja`'s armour, or the marine's.
 */
export const sleeveOf = (s: Skin, side: number, ninja = false) => {
  const limb = side > 0 ? LIMB.ARM_R : LIMB.ARM_L;
  const joints = side > 0 ? [J.ARM_R, SWING_R] : [J.ARM_L, SWING_L];
  const [r, list] = wornOf(s, false, ninja, false, false);
  const tris: number[] = [];
  for (let k = 0; k < s.t.length / 3; k++) {
    const hung = [0, 1, 2].every(q => {
      const i = s.t[k * 3 + q];
      return joints.includes(s.j[i * 2 + (s.w[i] < 0.5 ? 0 : 1)]);
    });
    if (s.l![k] == limb && hung) {
      tris.push(k * 3);
    }
  }
  const biceps = REGIONS.findIndex(g => g.off === BICEPS.off);
  list.forEach((i, n) => {
    const k = r.c[(i / TRI) * 3 * CORNER];
    if (s.l![k] == limb && r.t[i + 5] == biceps) {
      tris.push(s.t.length + n * 3);
    }
  });
  return tris;
};

const W = new Float64Array(3);
/** The body as drawn for the frame read. */
export const drawn: number[] = [];

/** A reader of the bell on `side` (1 the right) against the sleeve under it, on the marine's skin of `build` at `lod`: the pose in, the frame's reading out. */
export const bells = (side: number, build = 0, lod = 1, rifle = false) => {
  const s = body(lod, build);
  const tris = sleeveOf(s, side);
  const verts = tris.flatMap(t => [t, t + 1, t + 2]);
  const k = build ? BELL.fem : 1;
  return (pose: Solved): Reading => {
    drawn.length = 0;
    skin(drawn, s, pose, PALETTE);
    armor(drawn, 0, s, false);
    // The bell's grid, then a slot for each vertex measured.
    const P = new Float64Array((VERTS + 1) * 6);
    const { t: o, q, e } = bellAt(pose, side, build, rifle);
    REST.forEach(([p, n], i) => {
      const [x, y] = bend([p[0] * side, p[1], p[2]], [n[0] * side, n[1], n[2]], e);
      const [a, b] = [turn(q, [x[0] * k, x[1] * k, x[2] * k]), turn(q, y)];
      P.set([a[0] + o[0], a[1] + o[1], a[2] + o[2], ...b], i * 6);
    });
    const spheres = spheresOf(P, GRID);
    const last: { t: number; rim?: boolean } = { t: 0 };
    let depth = Infinity;
    const seen = new Set<string>();
    for (const v of verts) {
      const e = v * STRIDE;
      const key = `${drawn[e]} ${drawn[e + 1]} ${drawn[e + 2]}`;
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);
      P.set([drawn[e], drawn[e + 1], drawn[e + 2]], VERTS * 6);
      const d = -signed(P, VERTS, GRID, spheres, last);
      // Nearest to its rim or its ends: past the bell's opening, not through its face.
      if (!last.rim && d > -REACH) {
        depth = Math.min(depth, d);
      }
    }
    // The rim's own points to the nearest of the part's triangles.
    let gap = 0;
    for (let c = 0; c <= COLS; c++) {
      // Round the arm's outer side; past square to it the rim turns in over the chest and the back.
      if (Math.abs((2 * c) / COLS - 1) * BELL.a > Math.PI / 2) {
        continue;
      }
      const p = at(c, ROWS) * 6;
      let least = Infinity;
      for (const t of tris) {
        const [a, b, d] = [t * STRIDE, (t + 1) * STRIDE, (t + 2) * STRIDE];
        least = Math.min(least, toTri(P, p, a, b, d));
      }
      gap = Math.max(gap, least);
    }
    let edge = 0;
    for (const c of [0, COLS]) {
      for (let r = 0; r <= ROWS; r++) {
        const p = at(c, r) * 6;
        const [x, y, z] = [P[p], P[p + 1], P[p + 2]];
        let least = Infinity;
        for (let t = 0; t < drawn.length / STRIDE; t += 3) {
          const a = t * STRIDE;
          // Too far for a triangle of a body to come any nearer.
          if (
            Math.abs(drawn[a] - x) + Math.abs(drawn[a + 1] - y) + Math.abs(drawn[a + 2] - z) >
            0.4
          ) {
            continue;
          }
          least = Math.min(least, toTri(P, p, a, a + STRIDE, a + 2 * STRIDE));
        }
        // In the body: seated.
        edge = Math.max(edge, inside(P, p, s.t.length / 3) ? 0 : least);
      }
    }
    return { depth, gap, edge };
  };
};

const T = new Float64Array(12);
/** How far the point at `p` of `P` is from the triangle whose corners are at `a`, `b` and `c` of `drawn`. */
export const toTri = (P: ArrayLike<number>, p: number, a: number, b: number, c: number) => {
  for (let j = 0; j < 3; j++) {
    T[j] = P[p + j];
    T[3 + j] = drawn[a + j];
    T[6 + j] = drawn[b + j];
    T[9 + j] = drawn[c + j];
  }
  nearest(T, 0, 3, 6, 9, W);
  return Math.hypot(
    ...[0, 1, 2].map(j => T[j] - W[0] * T[3 + j] - W[1] * T[6 + j] - W[2] * T[9 + j]),
  );
};

/** Whether the point `p` is inside the skin, its first `n` triangles drawn: they turn all the way round it (their solid angles' sum). */
export const inside = (P: ArrayLike<number>, p: number, n: number) => {
  let sum = 0;
  const v = (i: number): Vec3 => [
    drawn[i] - P[p],
    drawn[i + 1] - P[p + 1],
    drawn[i + 2] - P[p + 2],
  ];
  for (let t = 0; t < n; t++) {
    const [a, b, c] = [v(t * 3 * STRIDE), v((t * 3 + 1) * STRIDE), v((t * 3 + 2) * STRIDE)];
    const [la, lb, lc] = [Math.hypot(...a), Math.hypot(...b), Math.hypot(...c)];
    const w = la * lb * lc + dot(a, b) * lc + dot(b, c) * la + dot(c, a) * lb;
    sum += 2 * Math.atan2(dot(a, cross(b, c)), w);
  }
  return Math.abs(sum) > 2 * Math.PI;
};

/** The pairs `--clearance` takes here, and the shoulder each is on (1 the right). */
export const BELL_PAIRS: Record<string, number> = { 'bell_r:sleeve_r': 1, 'bell_l:sleeve_l': -1 };

/** The least depth of each of `pairs` (BELL_PAIRS) over the move `o`, as clearance() gives a skin pair's, and the rim's and the inner edge's most gaps. load() must have run. */
export const bellClearance = (
  o: Options,
  pairs: Pair[],
  lod: number = CLEARANCE.lod,
): (Clearance & { gap: number; edge: number })[] => {
  const read = pairs.map(p =>
    bells(BELL_PAIRS[`${p.a}:${p.b}`], o.build, lod, o.weapon == 'rifle'),
  );
  const out = pairs.map(p => ({ ...p, least: Infinity, frame: -1, ok: true, gap: 0, edge: 0 }));
  replay(o, ({ i, s }) =>
    read.forEach((f, k) => {
      const { depth, gap, edge } = f(s);
      if (depth < out[k].least) {
        [out[k].least, out[k].frame] = [depth, i];
      }
      out[k].gap = Math.max(out[k].gap, gap);
      out[k].edge = Math.max(out[k].edge, edge);
    }),
  );
  for (const c of out) {
    c.ok = c.least >= c.min - 1e-9;
  }
  return out;
};
