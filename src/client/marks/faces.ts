// The faces of the map as they are drawn, found by place: the marks are cut out of them, so that a
// mark lies on what is seen, never on the solid boxes under a carved wall. An index of triangles by
// cells of CELL metres on x and z, over the vertices the renderer keeps (Buffers.level).
import { STRIDE } from '../mesh';
import type { Vec3 } from '../mesh';
import { CELL, SLICE } from './data';

/** A run of vertices of the level: [first, count], and whether they are fine pieces drawn near the eye only: they take marks, but stop no shot (ray()). */
export type Run = readonly [first: number, n: number, fine?: boolean];

export interface Faces {
  /** Calls `each` with the first float of every triangle whose box meets the box `lo` to `hi`, once. */
  near(lo: Vec3, hi: Vec3, each: (at: number) => void): void;
  /**
   * The first triangle met from `o` along the unit way `d` within `max` metres that faces it: how
   * far, and its unit normal `n`, written over. Infinity for none.
   */
  ray(o: Vec3, d: Vec3, max: number, n: Vec3): number;
}

const { min, max: most } = Math;

/** The unit normal of the triangle at `i` of `v` into `n`, on the side its vertices' own normals look to. */
export const facing = (v: Float32Array, i: number, n: Vec3): void => {
  const [b, c] = [i + STRIDE, i + 2 * STRIDE];
  const [ax, ay, az] = [v[b] - v[i], v[b + 1] - v[i + 1], v[b + 2] - v[i + 2]];
  const [bx, by, bz] = [v[c] - v[i], v[c + 1] - v[i + 1], v[c + 2] - v[i + 2]];
  const [x, y, z] = [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
  const side =
    x * (v[i + 3] + v[b + 3] + v[c + 3]) +
    y * (v[i + 4] + v[b + 4] + v[c + 4]) +
    z * (v[i + 5] + v[b + 5] + v[c + 5]);
  const k = (side < 0 ? -1 : 1) / (Math.sqrt(x * x + y * y + z * z) || 1);
  n[0] = x * k;
  n[1] = y * k;
  n[2] = z * k;
};

/** Whether the point of its plane is in the triangle at `i`, of normal `m`: on one side of its three edges, whichever way it winds. */
const within = (v: Float32Array, i: number, x: number, y: number, z: number, m: Vec3) => {
  let [pos, neg] = [0, 0];
  for (let k = 0; k < 3; k++) {
    const [a, b] = [i + k * STRIDE, i + ((k + 1) % 3) * STRIDE];
    const [ex, ey, ez] = [v[b] - v[a], v[b + 1] - v[a + 1], v[b + 2] - v[a + 2]];
    const [qx, qy, qz] = [x - v[a], y - v[a + 1], z - v[a + 2]];
    const s = (ey * qz - ez * qy) * m[0] + (ez * qx - ex * qz) * m[1] + (ex * qy - ey * qx) * m[2];
    // A hair of slack: no crack between two triangles that share an edge.
    pos += +(s > 1e-6);
    neg += +(s < -1e-6);
  }
  return !pos || !neg;
};

/**
 * Indexes the triangles of the `runs` of `v` over the rectangle `area` (x0, z0, x1, z1): the city
 * and the hills past it take no shot. A generator, a pause every SLICE triangles.
 */
export function* indexed(
  v: Float32Array,
  runs: readonly Run[],
  [x0, z0, x1, z1]: readonly number[],
): Generator<undefined, Faces, undefined> {
  const nx = most(1, Math.ceil((x1 - x0) / CELL));
  const nz = most(1, Math.ceil((z1 - z0) / CELL));
  const T = 3 * STRIDE;
  /** The cells the triangle at `i` meets, into `box`: false for none. */
  const box = new Int32Array(4);
  const spans = (i: number): boolean => {
    const [b, c] = [i + STRIDE, i + 2 * STRIDE];
    const u0 = min(v[i], v[b], v[c]);
    const u1 = most(v[i], v[b], v[c]);
    const w0 = min(v[i + 2], v[b + 2], v[c + 2]);
    const w1 = most(v[i + 2], v[b + 2], v[c + 2]);
    // What shines by itself (layer -2 and under) takes no mark.
    if (u1 < x0 || u0 > x1 || w1 < z0 || w0 > z1 || v[i + 8] < -1.5) {
      return false;
    }
    box[0] = most(0, Math.floor((u0 - x0) / CELL));
    box[1] = most(0, Math.floor((w0 - z0) / CELL));
    box[2] = min(nx - 1, Math.floor((u1 - x0) / CELL));
    box[3] = min(nz - 1, Math.floor((w1 - z0) / CELL));
    return true;
  };
  // Where each cell's triangles start: counted, then filled.
  const start = new Uint32Array(nx * nz + 1);
  let ids = new Uint32Array(0);
  for (const fill of [false, true]) {
    let done = 0;
    for (const [first, n] of runs) {
      for (let i = first * STRIDE; i < (first + n) * STRIDE; i += T) {
        if (spans(i)) {
          for (let z = box[1]; z <= box[3]; z++) {
            for (let x = box[0]; x <= box[2]; x++) {
              if (fill) {
                ids[--start[x + z * nx]] = i;
              } else {
                start[x + z * nx]++;
              }
            }
          }
        }
        if (++done % SLICE === 0) {
          yield;
        }
      }
    }
    if (!fill) {
      // Each cell's end, which the filling brings down to its start.
      for (let k = 1; k <= nx * nz; k++) {
        start[k] += start[k - 1];
      }
      ids = new Uint32Array(start[nx * nz]);
    }
  }
  const near: Faces['near'] = (lo, hi, each) => {
    const cx0 = most(0, Math.floor((lo[0] - x0) / CELL));
    const cz0 = most(0, Math.floor((lo[2] - z0) / CELL));
    const cx1 = min(nx - 1, Math.floor((hi[0] - x0) / CELL));
    const cz1 = min(nz - 1, Math.floor((hi[2] - z0) / CELL));
    for (let z = cz0; z <= cz1; z++) {
      for (let x = cx0; x <= cx1; x++) {
        const k = x + z * nx;
        for (let j = start[k]; j < start[k + 1]; j++) {
          const i = ids[j];
          const [b, c] = [i + STRIDE, i + 2 * STRIDE];
          if (
            min(v[i + 1], v[b + 1], v[c + 1]) > hi[1] ||
            most(v[i + 1], v[b + 1], v[c + 1]) < lo[1] ||
            min(v[i], v[b], v[c]) > hi[0] ||
            most(v[i], v[b], v[c]) < lo[0] ||
            min(v[i + 2], v[b + 2], v[c + 2]) > hi[2] ||
            most(v[i + 2], v[b + 2], v[c + 2]) < lo[2]
          ) {
            continue;
          }
          // In several cells of the box: only in the first of them.
          spans(i);
          if (x === most(cx0, box[0]) && z === most(cz0, box[1])) {
            each(i);
          }
        }
      }
    }
  };
  const fines = runs.filter(r => r[2]).map(([a, n]) => [a * STRIDE, (a + n) * STRIDE]);
  const m: Vec3 = [0, 0, 0];
  return {
    near,
    ray(o, d, reach, n) {
      let best = Infinity;
      const end = o.map((c, i) => c + d[i] * reach);
      near(o.map((c, i) => min(c, end[i])) as Vec3, o.map((c, i) => most(c, end[i])) as Vec3, i => {
        if (fines.some(([a, b]) => i >= a && i < b)) {
          return;
        }
        facing(v, i, m);
        const slope = m[0] * d[0] + m[1] * d[1] + m[2] * d[2];
        if (slope > -1e-3) {
          return;
        }
        const t =
          ((v[i] - o[0]) * m[0] + (v[i + 1] - o[1]) * m[1] + (v[i + 2] - o[2]) * m[2]) / slope;
        if (t < 0 || t > reach || t >= best) {
          return;
        }
        if (within(v, i, o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t, m)) {
          best = t;
          [n[0], n[1], n[2]] = m;
        }
      });
      return best;
    },
  };
}
