// The ninja's shoulder pads against the body under them, as bells.ts reads the marine's: each of
// the three lames is a shell over the shoulder, so a depth is negative where the arm or the trunk
// has come out through its top.
import { LIMB } from '../../../shared/types';
import { armor } from '../../armor/wear';
import { STRIDE, cross } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { LAMES, THICK } from '../../ninja/data/pads';
import { lame, lameAt, lameN } from '../../ninja/pads';
import { JOINT as J } from '../../rig';
import type { Skin } from '../../skin/lofts';
import { body, skin } from '../../skin/pose';
import type { Solved } from './angles';
import { drawn, inside, sleeveOf, toTri } from './bells';
import { signed, spheresOf } from './clearance';
import type { Patch } from './clearance';

/** Steps across and along a lame's top, as the near one is drawn or finer. */
const [COLS, ROWS] = [16, 10];
const id = (c: number, r: number) => c * (ROWS + 1) + r;
const VERTS = (COLS + 1) * (ROWS + 1);

/** A lame's top as triangles, and its whole outline: open on every side. */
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
      tris.push(id(c, r), id(c, r + 1), id(c + 1, r + 1), id(c, r), id(c + 1, r + 1), id(c + 1, r));
    }
    edge(id(c, 0), id(c + 1, 0));
    // Its end, where all its columns meet, is its sides' too.
    edge(id(c, ROWS), id(c + 1, ROWS));
  }
  for (let r = 0; r < ROWS; r++) {
    edge(id(0, r), id(0, r + 1));
    edge(id(COLS, r), id(COLS, r + 1));
  }
  return { verts: [], tris, rimVerts, rimEdges };
})();

/** Each lame at rest on the right shoulder, his size: places and normals. */
const REST: [Vec3, Vec3][][] = LAMES.map((_, i) =>
  Array.from({ length: VERTS }, (_, k) => {
    const [u, v] = [(2 * Math.floor(k / (ROWS + 1))) / COLS - 1, (k % (ROWS + 1)) / ROWS];
    return [lame(i, u, v), lameN(i, u, v)];
  }),
);

/** The undersides of each lame's inner end, across it: what the sky would show under. */
const INNER = LAMES.map((_, i) =>
  Array.from({ length: COLS / 2 + 1 }, (_, c): [Vec3, Vec3] => {
    const u = (4 * c) / COLS - 1;
    return [lame(i, u, 0, THICK), lameN(i, u, 0)];
  }),
);

/**
 * A frame's reading (metres): the least depth of the arm and of the trunk under a lame's top, the
 * most the lames' inner ends' undersides stand off the body and what he wears, the most the lowest lame's outline does, and the
 * least and the most a lame's top stands over the one under it.
 */
export interface Lames {
  arm: number;
  trunk: number;
  inner: number;
  rim: number;
  stack: [number, number];
}

/**
 * A point out over the rolled edge itself (this much nearer to the face than to the outline, metres)
 * is past the lame's opening: at its end, where its sides close in, the outline alone misses it.
 */
const EDGE = 0.001;

/** The outline's corners in order round it, for its distance. */
const OUTLINE = [
  ...Array.from({ length: ROWS + 1 }, (_, r) => id(0, r)),
  ...Array.from({ length: ROWS + 1 }, (_, r) => id(COLS, ROWS - r)),
  ...Array.from({ length: COLS + 1 }, (_, c) => id(COLS - c, 0)),
];

/** How far (x, y, z) is from the outline of the lame posed in `P`. */
const toOutline = (P: ArrayLike<number>, x: number, y: number, z: number) => {
  let least = Infinity;
  for (let k = 0; k + 1 < OUTLINE.length; k++) {
    const [a, b] = [OUTLINE[k] * 6, OUTLINE[k + 1] * 6];
    const [ux, uy, uz] = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]];
    const [vx, vy, vz] = [x - P[a], y - P[a + 1], z - P[a + 2]];
    const l = ux * ux + uy * uy + uz * uz;
    const t = l && Math.min(Math.max((ux * vx + uy * vy + uz * vz) / l, 0), 1);
    least = Math.min(least, Math.hypot(vx - ux * t, vy - uy * t, vz - uz * t));
  }
  return least;
};

/** Farther out of a lame than this, a point is the body beside it, not come through (metres). */
const REACH = 0.05;

const PALETTE = Array.from({ length: 256 }, () => [0, 0, 0]);

/**
 * The trunk's triangles, by their first vertex, and the shoulder's on `side` that `sleeve` leaves
 * out: not the forearm's and the hand's, which pass over the pad in the open (a bow drawn).
 */
const trunkOf = (s: Skin, side: number, sleeve: number[]) => {
  const arm = side > 0 ? LIMB.ARM_R : LIMB.ARM_L;
  const own = new Set(sleeve);
  const lower = [J.FOREARM_L, J.HAND_L, J.FOREARM_R, J.HAND_R] as number[];
  const past = (t: number) =>
    [0, 1, 2].some(q => {
      const i = s.t[t + q] * 2;
      return lower.includes(s.j[i]) || lower.includes(s.j[i + 1]);
    });
  return Array.from({ length: s.t.length / 3 }, (_, k) => k * 3).filter(
    t => s.l![t / 3] == LIMB.NONE || (s.l![t / 3] == arm && !own.has(t) && !past(t)),
  );
};

/** The corners of `tris` in `drawn`, each place once: triangles that share one keep sharing it. */
const once = (tris: number[]) => [
  ...new Map(
    tris
      .flatMap(t => [t, t + 1, t + 2])
      .map(v => [drawn.slice(v * STRIDE, v * STRIDE + 3).join(), v * STRIDE]),
  ).values(),
];

/** Whether an edge of a triangle of `tris` in `drawn` goes through the lame posed in `P`. */
const crosses = (P: ArrayLike<number>, tris: number[]) => {
  const g = GRID.tris;
  return tris.some(t =>
    [0, 1, 2].some(e => {
      const [a, b] = [(t + e) * STRIDE, (t + ((e + 1) % 3)) * STRIDE];
      const o = [drawn[a], drawn[a + 1], drawn[a + 2]];
      const d = [drawn[b] - o[0], drawn[b + 1] - o[1], drawn[b + 2] - o[2]];
      for (let k = 0; k < g.length; k += 3) {
        const [i, j, l] = [g[k] * 6, g[k + 1] * 6, g[k + 2] * 6];
        const v = [o[0] - P[i], o[1] - P[i + 1], o[2] - P[i + 2]];
        if (Math.abs(v[0]) + Math.abs(v[1]) + Math.abs(v[2]) > 0.2) {
          continue;
        }
        // Moeller and Trumbore's: where along the edge (w), and where in the triangle (x, y).
        const m = [P[j] - P[i], P[j + 1] - P[i + 1], P[j + 2] - P[i + 2]];
        const n = [P[l] - P[i], P[l + 1] - P[i + 1], P[l + 2] - P[i + 2]];
        const h = cross(d as Vec3, n as Vec3);
        const det = m[0] * h[0] + m[1] * h[1] + m[2] * h[2];
        if (Math.abs(det) < 1e-12) {
          continue;
        }
        const x = (v[0] * h[0] + v[1] * h[1] + v[2] * h[2]) / det;
        const q = cross(v as Vec3, m as Vec3);
        const y = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det;
        const w = (n[0] * q[0] + n[1] * q[1] + n[2] * q[2]) / det;
        if (x >= 0 && y >= 0 && x + y <= 1 && w >= 0 && w <= 1) {
          return true;
        }
      }
      return false;
    }),
  );
};

/** A reader of the pad on `side` (1 the right) on the ninja's skin of `build` at `lod`: the pose in, the frame's reading out. */
export const lames = (side: number, build = 0, lod = 1) => {
  const s = body(lod, build);
  const sleeve = sleeveOf(s, side, true);
  const parts = [sleeve, trunkOf(s, side, sleeve)];
  const [last, spheres]: [{ t: number; rim?: boolean }, Float64Array[]] = [{ t: 0 }, []];
  const corners: number[][] = [];
  return (pose: Solved, clipsOnly = false): Lames => {
    drawn.length = 0;
    skin(drawn, s, pose, PALETTE);
    armor(drawn, 0, s, true);
    const P = REST.map((rest, i) => {
      const out = new Float64Array((VERTS + 1) * 6);
      rest.forEach(([p, n], k) => out.set(lameAt(pose, side, build, p, n).flat(), k * 6));
      spheres[i] = spheresOf(out, GRID);
      return out;
    });
    const put = (i: number, x: number, y: number, z: number) => {
      P[i].set([x, y, z], VERTS * 6);
      return signed(P[i], VERTS, GRID, spheres[i], last);
    };
    const joint = pose.pos[side > 0 ? J.ARM_R : J.ARM_L];
    const [arm, trunk] = parts.map((tris, part) => {
      // Over each lame's top, and the least under it.
      const over = LAMES.map(() => Infinity);
      let depth = Infinity;
      for (const o of (corners[part] ??= once(tris))) {
        const [x, y, z] = [drawn[o], drawn[o + 1], drawn[o + 2]];
        if (Math.hypot(x - joint[0], y - joint[1], z - joint[2]) > 0.4) {
          continue;
        }
        LAMES.forEach((_, i) => {
          const d = -put(i, x, y, z);
          if (!last.rim && d > -REACH && (d >= 0 || toOutline(P[i], x, y, z) > EDGE - d)) {
            depth = Math.min(depth, Math.max(d, 0) || Infinity);
            over[i] = Math.min(over[i], d);
          }
        });
      }
      // Over a lame and through it nowhere, it passes over the pad in the open (an arm raised to the head).
      return Math.min(depth, ...over.map((d, i) => (d < 0 && crosses(P[i], tris) ? d : Infinity)));
    });
    /** The most of `most` and of how far the point `k` of lame `i` stands off the body: none inside it. */
    const off = (i: number, k: number, most: number) => {
      const p = k * 6;
      let least = Infinity;
      for (let a = 0; a < drawn.length; a += 3 * STRIDE) {
        const far = [0, 1, 2].reduce((d, j) => d + Math.abs(drawn[a + j] - P[i][p + j]), 0);
        if (far < 0.4) {
          least = Math.min(least, toTri(P[i], p, a, a + STRIDE, a + 2 * STRIDE));
        }
      }
      return least <= most || inside(P[i], p, s.t.length / 3) ? most : least;
    };
    let [inner, rim] = [0, 0];
    for (let c = 0; c <= COLS && !clipsOnly; c += 2) {
      INNER.forEach((ends, i) => {
        P[i].set(lameAt(pose, side, build, ...ends[c / 2])[0], VERTS * 6);
        inner = off(i, VERTS, inner);
      });
      rim = off(0, id(c, ROWS - 1), rim);
    }
    for (let r = 0; r < ROWS && !clipsOnly; r += 2) {
      rim = off(0, id(COLS, r), off(0, id(0, r), rim));
    }
    const stack: [number, number] = [Infinity, -Infinity];
    for (let i = 1; i < LAMES.length; i++) {
      for (let k = 0; k < VERTS; k++) {
        const d = put(i - 1, P[i][k * 6], P[i][k * 6 + 1], P[i][k * 6 + 2]);
        if (!last.rim) {
          [stack[0], stack[1]] = [Math.min(stack[0], d), Math.max(stack[1], d)];
        }
      }
    }
    return { arm, trunk, inner, rim, stack };
  };
};
