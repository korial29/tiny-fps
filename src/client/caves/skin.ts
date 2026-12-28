// The caves' skin of rock (the user, 2026-12-28: "don't hesitate to work on the rendering of the cave tunnels"): one
// uneven surface over the brushes nobody sees, made once at load. A net of points, one in each half-metre cube the
// rock's face goes through, is smoothed; then the rock is broken in facets with cracks between them (reliefOf()). No
// point leaves the brushes by more than SKIN.near and SKIN.chip together, but up into a ceiling out of reach.
import type { Carving } from '../../shared/caves/layout';
import { hash, NX, NZ } from '../../shared/caves/layout';
import { CELL, ROCK } from '../../shared/caves/map.data';
import type { Vec3 } from '../mesh';
import { SKIN } from './data';

const [X0, Y0, Z0] = [ROCK.x[0], ROCK.y[0], ROCK.z[0]];
/** Cubes up. */
const NY = (ROCK.y[1] - Y0) / CELL;

/** A smooth noise from -1 to 1 in space, its bumps `size` metres apart. */
export const noise3 = (x: number, y: number, z: number, size: number, seed: number): number => {
  const [px, py, pz] = [x / size, y / size, z / size];
  const [i, j, k] = [Math.floor(px), Math.floor(py), Math.floor(pz)];
  const ease = (f: number) => f * f * (3 - 2 * f);
  const [u, v, w] = [ease(px - i), ease(py - j), ease(pz - k)];
  let sum = 0;
  for (let c = 0; c < 8; c++) {
    const [a, b, d] = [c & 1, (c >> 1) & 1, c >> 2];
    sum +=
      hash(i + a, j + b, (k + d) * 31 + seed) * (a ? u : 1 - u) * (b ? v : 1 - v) * (d ? w : 1 - w);
  }
  return 2 * sum - 1;
};

export interface Skin {
  /** Three numbers a point: where it is, and the way its surface faces. */
  at: Float32Array;
  n: Float32Array;
  /** Four points a face, round it as seen from the air. */
  quads: Uint32Array;
}

/** The skin, a part at a time (tasks.ts drive()). */
export function* skinOf({ air }: Carving): Generator<undefined, Skin, undefined> {
  // Rock or air at the middle of each cube.
  const solid = new Uint8Array(NX * NY * NZ).fill(1);
  const id = (i: number, j: number, k: number) => (k * NX + i) * NY + j;
  const mid = (j: number) => Y0 + (j + 0.5) * CELL;
  air.forEach((spans, c) => {
    for (const [lo, hi] of spans) {
      for (let j = Math.max(0, Math.floor((lo - Y0) / CELL) - 1); j < NY && mid(j) < hi; j++) {
        if (mid(j) >= lo) {
          solid[c * NY + j] = 0;
        }
      }
    }
  });
  yield;
  /** The height where the rock starts or ends between the cubes j and j + 1 of a column. */
  const face = (c: number, j: number) => {
    const [a, b] = [mid(j), mid(j + 1)];
    for (const [lo, hi] of air[c]) {
      if (lo > a && lo <= b) {
        return lo;
      }
      if (hi > a && hi <= b) {
        return hi;
      }
    }
    return (a + b) / 2;
  };
  // A point in each box of eight middles that are not all rock or all air, among the faces' crossings of its edges.
  const point = new Int32Array(NX * NY * NZ).fill(-1);
  const at: number[] = [];
  for (let k = 0; k + 1 < NZ; k++) {
    for (let i = 0; i + 1 < NX; i++) {
      const cs = [k * NX + i, k * NX + i + 1, (k + 1) * NX + i, (k + 1) * NX + i + 1];
      if (cs.every(c => !air[c].length)) {
        continue;
      }
      for (let j = 0; j + 1 < NY; j++) {
        const s = (a: number, b: number, d: number) => solid[cs[d * 2 + a] * NY + j + b];
        let n = 0;
        for (let v = 0; v < 8; v++) {
          n += s(v & 1, (v >> 1) & 1, v >> 2);
        }
        if (n === 0 || n === 8) {
          continue;
        }
        const sum = [0, 0, 0, 0];
        const add = (x: number, y: number, z: number) => {
          sum[0] += x;
          sum[1] += y;
          sum[2] += z;
          sum[3]++;
        };
        const [x, y, z] = [X0 + (i + 0.5) * CELL, mid(j), Z0 + (k + 0.5) * CELL];
        for (let v = 0; v < 4; v++) {
          const [a, b] = [v & 1, v >> 1];
          if (s(0, a, b) !== s(1, a, b)) {
            add(x + CELL / 2, y + a * CELL, z + b * CELL);
          }
          if (s(a, 0, b) !== s(a, 1, b)) {
            add(x + a * CELL, face(cs[b * 2 + a], j), z + b * CELL);
          }
          if (s(a, b, 0) !== s(a, b, 1)) {
            add(x + a * CELL, y + b * CELL, z + CELL / 2);
          }
        }
        point[id(i, j, k)] = at.length / 3;
        at.push(sum[0] / sum[3], sum[1] / sum[3], sum[2] / sum[3]);
      }
    }
    if (k % 32 === 31) {
      yield;
    }
  }
  // A face across each edge between rock and air, turned to the air.
  const quads: number[] = [];
  const quad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a >= 0 && b >= 0 && c >= 0 && d >= 0) {
      quads.push(...(flip ? [a, d, c, b] : [a, b, c, d]));
    }
  };
  for (let k = 1; k + 1 < NZ; k++) {
    for (let i = 1; i + 1 < NX; i++) {
      const c = k * NX + i;
      if (!air[c].length && !air[c + 1].length && !air[c + NX].length) {
        continue;
      }
      for (let j = 1; j + 1 < NY; j++) {
        const s = solid[c * NY + j];
        const p = (a: number, b: number, d: number) => point[id(i - a, j - b, k - d)];
        if (s !== solid[(c + 1) * NY + j]) {
          quad(p(0, 1, 1), p(0, 0, 1), p(0, 0, 0), p(0, 1, 0), !s);
        }
        if (s !== solid[c * NY + j + 1]) {
          quad(p(1, 0, 1), p(1, 0, 0), p(0, 0, 0), p(0, 0, 1), !s);
        }
        if (s !== solid[(c + NX) * NY + j]) {
          quad(p(1, 1, 0), p(0, 1, 0), p(0, 0, 0), p(1, 0, 0), !s);
        }
      }
    }
  }
  yield;
  const n = at.length / 3;
  const base = Float32Array.from(at);
  let now = Float32Array.from(at);
  const normals = () => {
    const out = new Float32Array(n * 3);
    for (let q = 0; q < quads.length; q += 4) {
      const [a, b, c, d] = [quads[q] * 3, quads[q + 1] * 3, quads[q + 2] * 3, quads[q + 3] * 3];
      const u = [0, 1, 2].map(m => now[c + m] - now[a + m]);
      const v = [0, 1, 2].map(m => now[d + m] - now[b + m]);
      const f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      for (const o of [a, b, c, d]) {
        for (let m = 0; m < 3; m++) {
          out[o + m] += f[m];
        }
      }
    }
    for (let o = 0; o < out.length; o += 3) {
      const l = Math.hypot(out[o], out[o + 1], out[o + 2]) || 1;
      for (let m = 0; m < 3; m++) {
        out[o + m] /= l;
      }
    }
    return out;
  };
  /** Keeps a point within `r` of where the brushes have it. */
  const held = (o: number, r: number) => {
    const d = Math.hypot(now[o] - base[o], now[o + 1] - base[o + 1], now[o + 2] - base[o + 2]);
    if (d > r) {
      for (let m = 0; m < 3; m++) {
        now[o + m] = base[o + m] + ((now[o + m] - base[o + m]) * r) / d;
      }
    }
  };
  for (let pass = 0; pass < SKIN.passes; pass++) {
    const sum = new Float32Array(n * 3);
    const count = new Uint8Array(n);
    for (let q = 0; q < quads.length; q += 4) {
      for (let e = 0; e < 4; e++) {
        const [a, b] = [quads[q + e], quads[q + ((e + 1) % 4)]];
        for (let m = 0; m < 3; m++) {
          sum[a * 3 + m] += now[b * 3 + m];
          sum[b * 3 + m] += now[a * 3 + m];
        }
        count[a]++;
        count[b]++;
      }
    }
    const next = now.slice();
    for (let p = 0; p < n; p++) {
      for (let m = 0; m < 3; m++) {
        next[p * 3 + m] += 0.6 * (sum[p * 3 + m] / (count[p] || 1) - next[p * 3 + m]);
      }
    }
    now = next;
    for (let p = 0; p < n; p++) {
      held(p * 3, SKIN.near);
    }
    yield;
  }
  return { at: now, n: normals(), quads: Uint32Array.from(quads) };
}

/** The rock broken in facets: how far a point goes out along its face, how its face leans, and how deep in a crack it is (0 to 1). */
export interface Relief {
  out: number;
  lean: Vec3;
  crack: number;
}

/**
 * The relief at (x, y, z): the nearest of the rock's knots, one to each cube of `size` metres somewhere in it, gives
 * its facet a slope of its own; between two knots runs a crack. Flatter beds than high: rock lies in layers.
 */
export const reliefOf = (x: number, y: number, z: number, size: number, seed: number): Relief => {
  const [px, py, pz] = [x / size, y / (size * 0.62), z / size];
  // The eight cubes nearest: enough, with the knots kept in their middle.
  const [i, j, k] = [Math.round(px) - 1, Math.round(py) - 1, Math.round(pz) - 1];
  let [d1, d2] = [9, 9];
  let [own, off]: Vec3[] = [
    [0, 0, 0],
    [0, 0, 0],
  ];
  let near = 0;
  const knot = (n: number, m: number) =>
    hash((i + (n & 1)) * 7 + m, j + ((n >> 1) & 1), (k + (n >> 2)) * 13 + seed);
  for (let n = 0; n < 8; n++) {
    const u = px - i - (n & 1) - 0.2 - 0.6 * knot(n, 0);
    const v = py - j - ((n >> 1) & 1) - 0.2 - 0.6 * knot(n, 1);
    const w = pz - k - (n >> 2) - 0.2 - 0.6 * knot(n, 2);
    const l = u * u + v * v + w * w;
    if (l < d1) {
      [d2, d1, near] = [d1, l, n];
      off = [u, v, w];
    } else if (l < d2) {
      d2 = l;
    }
  }
  own = [2 * knot(near, 3) - 1, 2 * knot(near, 4) - 1, 2 * knot(near, 5) - 1];
  const crack = Math.max(0, 1 - (Math.sqrt(d2) - Math.sqrt(d1)) / 0.12);
  const out =
    0.6 * (own[0] + own[1]) * 0.5 - 1.1 * (own[0] * off[0] + own[1] * off[1] + own[2] * off[2]);
  return { out: Math.max(-1, Math.min(1, out)) * (1 - crack) - crack, lean: own, crack };
};
