// What the rock hides (2026-12-29: half of what the GPU drew was behind it). The air's regions are joined by doors (regions.ts), and
// a region is seen through them alone: from the eye's, each door's box on the screen, cut by the one it is seen through, is
// all that may show of what lies past it. A run of vertices is drawn when it is on the screen where a region it is in shows:
// too much at times, never too little. An eye in no air (a picture's, the ship's as it leaves) sees everything.
import { STRIDE } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Cells, Sight } from '../../render/cells';
import { ABOVE, EDGE, FINE, NEAR_EYE, NEAR_POINT } from './data';
import { regionsOf } from './regions';
import type { Regions } from './regions';

let made: Regions | undefined;
export const regions = () => (made ??= regionsOf());

/** The region of the air nearest to a point, -1 when it is in none. */
export const regionAt = ([x, y, z]: Vec3): number => {
  for (const r of [0.01, NEAR_POINT]) {
    const on = new Set<number>();
    if (regions().near(x, y, z, r, on)) {
      return Math.max(...on);
    }
  }
  return -1;
};

/** The regions each run of `cells` is in, from its vertices in `v` (the run's `first` counted from the vertex `from`). */
export const within = (R: Regions, v: ArrayLike<number>, runs: readonly Cells[]): Set<number>[] => {
  const sets = Array.from({ length: runs[0].n }, () => new Set<number>());
  for (const { n, first, count } of runs) {
    for (let r = 0; r < n; r++) {
      const into = sets[r];
      const done = new Set<number>();
      const look = (x: number, y: number, z: number) => {
        // Half-metre cubes, each looked at once.
        const k =
          (Math.floor(x * 2) + 512) * 1048576 +
          (Math.floor(y * 2) + 512) * 1024 +
          (Math.floor(z * 2) + 512);
        if (!done.has(k)) {
          done.add(k);
          R.near(
            (Math.floor(x * 2) + 0.5) / 2,
            (Math.floor(y * 2) + 0.5) / 2,
            (Math.floor(z * 2) + 0.5) / 2,
            NEAR_POINT,
            into,
          );
        }
      };
      for (let o = first[r] * STRIDE; o < (first[r] + count[r]) * STRIDE; o += 3 * STRIDE) {
        const [a, b, c] = [o, o + STRIDE, o + 2 * STRIDE];
        const long = Math.max(
          Math.abs(v[a] - v[b]),
          Math.abs(v[a + 1] - v[b + 1]),
          Math.abs(v[a + 2] - v[b + 2]),
          Math.abs(v[a] - v[c]),
          Math.abs(v[a + 1] - v[c + 1]),
          Math.abs(v[a + 2] - v[c + 2]),
        );
        const k = Math.max(1, Math.ceil(long / FINE));
        for (let i = 0; i <= k; i++) {
          for (let j = 0; i + j <= k; j++) {
            const [s, t] = [i / k, j / k];
            const w = 1 - s - t;
            look(
              v[a] * w + v[b] * s + v[c] * t,
              v[a + 1] * w + v[b + 1] * s + v[c + 1] * t,
              v[a + 2] * w + v[b + 2] * s + v[c + 2] * t,
            );
          }
        }
      }
    }
  }
  return sets;
};

/** A box's corners on the screen: x, y and w before the division, three each. */
const corner = new Float64Array(24);
/** The corners an edge of a box joins, by their bits (x, y, z). */
const EDGES = [0, 1, 2, 3, 4, 5, 6, 7].flatMap(i =>
  [1, 2, 4].filter(b => !(i & b)).map(b => [i * 3, (i | b) * 3] as const),
);
/** How near the eye's plane a box is cut. */
const NEAR_W = 0.05;

/** The rectangle of the box at `b[o]` on the screen of `m`, into `out` (x0, y0, x1, y1), what is behind the eye cut off; whether any is left. */
const rectOf = (m: Float32Array, b: Float32Array, o: number, out: Float64Array): boolean => {
  let x0 = Infinity;
  let y0 = Infinity;
  let x1 = -Infinity;
  let y1 = -Infinity;
  let behind = 0;
  for (let i = 0; i < 8; i++) {
    const x = b[o + (i & 1 ? 3 : 0)];
    const y = b[o + (i & 2 ? 4 : 1)];
    const z = b[o + (i & 4 ? 5 : 2)];
    const c = i * 3;
    const w = m[3] * x + m[7] * y + m[11] * z + m[15];
    corner[c] = m[0] * x + m[4] * y + m[8] * z + m[12];
    corner[c + 1] = m[1] * x + m[5] * y + m[9] * z + m[13];
    corner[c + 2] = w;
    if (w < NEAR_W) {
      behind++;
      continue;
    }
    x0 = Math.min(x0, corner[c] / w);
    y0 = Math.min(y0, corner[c + 1] / w);
    x1 = Math.max(x1, corner[c] / w);
    y1 = Math.max(y1, corner[c + 1] / w);
  }
  if (behind === 8) {
    return false;
  }
  for (let e = 0; behind && e < EDGES.length; e++) {
    const p = EDGES[e][0];
    const q = EDGES[e][1];
    const wp = corner[p + 2] - NEAR_W;
    const wq = corner[q + 2] - NEAR_W;
    if (wp < 0 !== wq < 0) {
      const t = wp / (wp - wq);
      const x = (corner[p] + (corner[q] - corner[p]) * t) / NEAR_W;
      const y = (corner[p + 1] + (corner[q + 1] - corner[p + 1]) * t) / NEAR_W;
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }
  }
  out[0] = x0;
  out[1] = y0;
  out[2] = x1;
  out[3] = y1;
  return true;
};

/** What looks at the runs of `runs`, one box for all of them (render/detail/steps.ts), or one list of runs. */
export const createSight = (v: ArrayLike<number>, runs: readonly Cells[]): Sight =>
  createLook(
    runs[0].box,
    within(regions(), v, runs).map(s => [...s]),
  );

/** What looks at boxes (min then max), given the regions each is in: 1 for those that may show. */
export const createLook = (box: Float32Array, lists: readonly (readonly number[])[]): Sight => {
  const R = regions();
  const n = lists.length;
  const shown = new Uint8Array(n);
  // What shows of each region: a rectangle of the screen, empty at first.
  const vis = new Float64Array(R.n * 4);
  const gates = R.box.length / 6;
  const doors = new Float64Array(gates * 4);
  /** Each door's rectangle this time: 0 not worked out, 1 there, 2 behind. */
  const known = new Uint8Array(gates);
  const from = new Set<number>();
  const todo: number[] = [];
  const rect = new Float64Array(4);
  return (m, eye) => {
    from.clear();
    if (!R.near(eye[0], eye[1], eye[2], NEAR_EYE, from) || eye[1] > ABOVE) {
      return shown.fill(1);
    }
    known.fill(0);
    for (let i = 0; i < vis.length; i += 4) {
      vis[i] = vis[i + 1] = 2;
      vis[i + 2] = vis[i + 3] = -2;
    }
    todo.length = 0;
    for (const r of from) {
      vis[r * 4] = vis[r * 4 + 1] = -1;
      vis[r * 4 + 2] = vis[r * 4 + 3] = 1;
      todo.push(r);
    }
    while (todo.length) {
      const r = todo.pop()! * 4;
      for (const q of R.next[r / 4]) {
        let x0 = vis[r];
        let y0 = vis[r + 1];
        let x1 = vis[r + 2];
        let y1 = vis[r + 3];
        const g = R.gate[q];
        if (g >= 0) {
          if (!known[g]) {
            known[g] = rectOf(m, R.box, g * 6, rect) ? 1 : 2;
            doors.set(rect, g * 4);
          }
          if (known[g] === 2) {
            continue;
          }
          x0 = Math.max(x0, doors[g * 4] - EDGE);
          y0 = Math.max(y0, doors[g * 4 + 1] - EDGE);
          x1 = Math.min(x1, doors[g * 4 + 2] + EDGE);
          y1 = Math.min(y1, doors[g * 4 + 3] + EDGE);
        }
        const k = q * 4;
        if (
          x0 < x1 &&
          y0 < y1 &&
          (x0 < vis[k] || y0 < vis[k + 1] || x1 > vis[k + 2] || y1 > vis[k + 3])
        ) {
          vis[k] = Math.min(vis[k], x0);
          vis[k + 1] = Math.min(vis[k + 1], y0);
          vis[k + 2] = Math.max(vis[k + 2], x1);
          vis[k + 3] = Math.max(vis[k + 3], y1);
          todo.push(q);
        }
      }
    }
    for (let i = 0; i < n; i++) {
      shown[i] = 0;
      const on = lists[i];
      if (!on.length) {
        // Of no region (buried whole, or out of the rock): drawn as before.
        shown[i] = 1;
        continue;
      }
      if (!rectOf(m, box, i * 6, rect)) {
        continue;
      }
      for (let j = 0; j < on.length; j++) {
        const k = on[j] * 4;
        if (
          rect[0] < vis[k + 2] &&
          rect[2] > vis[k] &&
          rect[1] < vis[k + 3] &&
          rect[3] > vis[k + 1]
        ) {
          shown[i] = 1;
          break;
        }
      }
    }
    return shown;
  };
};
