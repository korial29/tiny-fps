// Where an open map's ground ends (Tranquility's, Landfall's), read off its floors (WorldDef.open): the distance to the
// nearest edge at every metre, softened so that the banks and the bowls run round where the floor's
// cells go by steps; the outlines themselves; how much of a surface lies about a point. Pure.
import type { OpenDef } from '../../shared/gen/open/types';
import { SURF } from '../../shared/gen/open/types';
import { clamp } from '../../shared/maths/clamp';
import { FIELD, STEP } from './data';

/** The squared distance of each point of a row to the nearest of its zeros, `f` its squared distances so far (Felzenszwalb's parabolas). */
const row = (f: Float64Array, n: number, d: Float64Array, v: Int32Array, z: Float64Array) => {
  let k = 0;
  v[0] = 0;
  z[0] = -Infinity;
  z[1] = Infinity;
  for (let q = 1; q < n; q++) {
    let s = 0;
    for (;;) {
      const p = v[k];
      s = (f[q] + q * q - (f[p] + p * p)) / (2 * q - 2 * p);
      if (s > z[k]) {
        break;
      }
      k--;
    }
    k++;
    v[k] = q;
    z[k] = s;
    z[k + 1] = Infinity;
  }
  k = 0;
  for (let q = 0; q < n; q++) {
    while (z[k + 1] < q) {
      k++;
    }
    d[q] = (q - v[k]) ** 2 + f[v[k]];
  }
};

/** Metres from each cell's middle to the nearest one marked in `on`. */
const reach = (on: Uint8Array, w: number, l: number): Float64Array => {
  const out = Float64Array.from(on, v => (v ? 0 : 1e9));
  const n = Math.max(w, l);
  const [f, d, z] = [new Float64Array(n), new Float64Array(n), new Float64Array(n + 1)];
  const v = new Int32Array(n);
  const pass = (m: number, len: number, at: (i: number, k: number) => number) => {
    for (let i = 0; i < m; i++) {
      for (let k = 0; k < len; k++) {
        f[k] = out[at(i, k)];
      }
      row(f, len, d, v, z);
      for (let k = 0; k < len; k++) {
        out[at(i, k)] = d[k];
      }
    }
  };
  pass(w, l, (x, k) => x + k * w);
  pass(l, w, (y, k) => k + y * w);
  return Float64Array.from(out, Math.sqrt);
};

/** One softening of a grid: each cell the mean of the nine about it, its own counted most. */
const soft = (g: Float64Array, w: number, l: number): Float64Array => {
  const pass = (a: Float64Array, d: number, last: (i: number) => boolean) =>
    a.map((v, i) => (last(i) ? v : 0.25 * a[i - d] + 0.5 * v + 0.25 * a[i + d]));
  const across = pass(g, 1, i => i % w === 0 || i % w === w - 1);
  return pass(across, w, i => i < w || i >= w * (l - 1));
};

/** What a cell's floor is: none, bare ground, or a plate (a pad, a bridge, a ramp), which has edges of its own. */
const [NONE, BARE, PLATE] = [0, 1, 2];

export interface Field {
  w: number;
  l: number;
  /** Metres past the ground's edge at (x, z): over 0 off it, under 0 on it. */
  past: (x: number, z: number) => number;
  /** The same by the floor's own cells, not softened: where the walls stand. */
  edge: (x: number, z: number) => number;
  /** The way the ground ends at (x, z), unit. */
  way: (x: number, z: number) => [number, number];
  /** Whether the ground there is bare, at the ground's level (true past the edge too where the nearest floor is). */
  bare: (x: number, z: number) => boolean;
  /** The share of the surface `surf` about (x, z), softened over some 3 m. */
  share: (surf: number, x: number, z: number) => number;
  /** The outlines, each closed, its points STEP apart. */
  lines: [number, number][][];
}

export const fieldOf = (open: OpenDef): Field => {
  const w = Math.max(...open.floors.map(f => f.q[2]));
  const l = Math.max(...open.floors.map(f => f.q[3]));
  const P = FIELD.pad;
  const [W, L] = [w + 2 * P, l + 2 * P];
  const kind = new Uint8Array(W * L);
  const surfs = new Map<number, Float64Array>();
  const fill = (q: readonly number[], g: { [i: number]: number }, v: number) => {
    for (let z = q[1]; z < q[3]; z++) {
      for (let x = q[0]; x < q[2]; x++) {
        g[x + P + (z + P) * W] = v;
      }
    }
  };
  for (const { q, h, surf = 0 } of open.floors) {
    fill(q, kind, h > 0 || surf === SURF.BRIDGE ? PLATE : BARE);
    let g = surfs.get(surf);
    if (!g) {
      surfs.set(surf, (g = new Float64Array(W * L)));
    }
    fill(q, g, 1);
  }
  for (const { q } of open.ramps) {
    fill(q, kind, PLATE);
  }
  const floor = kind.map(v => +(v !== NONE));
  const [off, on] = [
    reach(floor, W, L),
    reach(
      floor.map(v => 1 - v),
      W,
      L,
    ),
  ];
  const hard: Float64Array = off.map((v, i) => (v ? v - 0.5 : 0.5 - on[i]));
  let s = hard;
  for (let k = 0; k < FIELD.soften; k++) {
    s = soft(s, W, L);
  }
  for (const [k, g] of surfs) {
    let m = g;
    for (let i = 0; i < 4; i++) {
      m = soft(m, W, L);
    }
    surfs.set(k, m);
  }
  const read = (g: Float64Array, x: number, z: number) => {
    const u = clamp(x + P - 0.5, 0, W - 1.001);
    const v = clamp(z + P - 0.5, 0, L - 1.001);
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [a, b] = [u - i, v - j];
    const n = i + j * W;
    return (g[n] * (1 - a) + g[n + 1] * a) * (1 - b) + (g[n + W] * (1 - a) + g[n + W + 1] * a) * b;
  };
  const past = (x: number, z: number) => read(s, x, z);
  const way = (x: number, z: number): [number, number] => {
    const [u, v] = [past(x + 1, z) - past(x - 1, z), past(x, z + 1) - past(x, z - 1)];
    const m = Math.hypot(u, v) || 1;
    return [u / m, v / m];
  };
  const bare = (x: number, z: number) => {
    // The nearest floor: back along the way the ground ends.
    const [u, v] = way(x, z);
    for (let d = 0; d <= 3; d += 0.5) {
      const i = Math.floor(x - u * d) + P + (Math.floor(z - v * d) + P) * W;
      if (kind[i]) {
        return kind[i] === BARE;
      }
    }
    return true;
  };
  return {
    w,
    l,
    past,
    edge: (x, z) => read(hard, x, z),
    way,
    bare,
    share: (k, x, z) => (surfs.has(k) ? read(surfs.get(k)!, x, z) : 0),
    lines: contours(s, W, L).map(c => even(c.map(([x, z]) => [x - P + 0.5, z - P + 0.5]))),
  };
};

/** The closed lines where the grid `s` crosses 0, in its cells: marching squares, each crossing keyed by its grid edge. */
const contours = (s: Float64Array, w: number, l: number): [number, number][][] => {
  const next = new Map<number, number>();
  const spot = (e: number): [number, number] => {
    const [i, down] = [e >> 1, e & 1];
    const [x, z] = [i % w, Math.floor(i / w)];
    const [a, b] = [s[i], s[down ? i + w : i + 1]];
    const t = a / (a - b);
    return down ? [x, z + t] : [x + t, z];
  };
  const on = (i: number) => s[i] > 0;
  for (let z = 0; z < l - 1; z++) {
    for (let x = 0; x < w - 1; x++) {
      const i = x + z * w;
      // The square's corners in turn, and the grid edge from each to the next.
      const c = [i, i + 1, i + w + 1, i + w].map(on);
      const e = [2 * i, 2 * (i + 1) + 1, 2 * (i + w), 2 * i + 1];
      // A line enters by the edge that goes on, and leaves by the next that goes off.
      for (let k = 0; k < 4; k++) {
        if (!c[k] && c[(k + 1) % 4]) {
          let m = (k + 1) % 4;
          while (!(c[m] && !c[(m + 1) % 4])) {
            m = (m + 1) % 4;
          }
          next.set(e[k], e[m]);
        }
      }
    }
  }
  const out: [number, number][][] = [];
  while (next.size) {
    const line: [number, number][] = [];
    let at: number | undefined = next.keys().next().value;
    while (at !== undefined && next.has(at)) {
      line.push(spot(at));
      const to = next.get(at);
      next.delete(at);
      at = to;
    }
    if (line.length > 8) {
      out.push(line);
    }
  }
  return out;
};

/** The closed line with its points STEP apart. */
const even = (c: [number, number][]): [number, number][] => {
  const run = [0];
  c.forEach((p, i) => {
    const q = c[(i + 1) % c.length];
    run.push(run[i] + Math.hypot(q[0] - p[0], q[1] - p[1]));
  });
  const total = run.at(-1)!;
  const n = Math.max(8, Math.round(total / STEP));
  let k = 0;
  return Array.from({ length: n }, (_, i) => {
    const d = (total * i) / n;
    while (run[k + 1] < d) {
      k++;
    }
    const t = (d - run[k]) / (run[k + 1] - run[k] || 1);
    const [p, q] = [c[k % c.length], c[(k + 1) % c.length]];
    return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  });
};
