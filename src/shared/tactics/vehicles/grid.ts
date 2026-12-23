// Where a jeep may drive on an open map, and its shortest way (the user, 2026-12-22: the shortest and
// most direct way). The floor is read once a world, a cell a metre: the metres each cell lies from
// the nearest solid, step, drop or plane's pad. A way runs over every other cell, then straight
// wherever the floor is wide enough. Pure, no DOM (grid.test.ts).
import { floorAt } from '../../physics';
import type { Vec3 } from '../../nav';
import type { World } from '../../world';
import { PAD_CLEAR, ROOF, ROOMY, SILL, SLOPE, TIGHT, WIDE } from './data';

export interface Grid {
  /** The first cell's corner, and the cells across and along. */
  x0: number;
  z0: number;
  w: number;
  l: number;
  /** Each cell's floor, and how far it lies from what stops a jeep, metres. */
  h: Float32Array;
  room: Float32Array;
}

/** Metres over the raised level the floor is looked for from. */
const OVER = 0.6;
const DIAG = Math.SQRT2;

/** The cells no jeep may stand on: solids at its body's height, steps, drops, wells and pads. */
const stops = (w: World, g: Grid): Uint8Array => {
  const out = new Uint8Array(g.w * g.l);
  const { ground, pools } = w.def.open!;
  for (let j = 0; j < g.l; j++) {
    for (let i = 0; i < g.w; i++) {
      const [k, h] = [i + j * g.w, g.h[i + j * g.w]];
      const steps = [-1, 0, 1].some(b =>
        [-1, 0, 1].some(a => {
          const [u, v] = [i + a, j + b];
          const off = u < 0 || v < 0 || u >= g.w || v >= g.l;
          return off || Math.abs(g.h[u + v * g.w] - h) > SLOPE;
        }),
      );
      const [x, z] = [g.x0 + i + 0.5, g.z0 + j + 0.5];
      const pad = pools.some(p => p.planes.some(q => Math.hypot(q[0] - x, q[2] - z) < PAD_CLEAR));
      out[k] = +(steps || pad || h < ground - 1);
    }
  }
  for (const { min, max } of w.def.brushes) {
    if (max[1] < ground + SILL) {
      continue;
    }
    const [i0, i1] = [min[0] - g.x0, max[0] - g.x0].map(Math.floor);
    const [j0, j1] = [min[2] - g.z0, max[2] - g.z0].map(Math.floor);
    for (let j = Math.max(0, j0); j <= Math.min(g.l - 1, j1); j++) {
      for (let i = Math.max(0, i0); i <= Math.min(g.w - 1, i1); i++) {
        const h = g.h[i + j * g.w];
        out[i + j * g.w] |= +(max[1] > h + SILL && min[1] < h + ROOF);
      }
    }
  }
  return out;
};

/** The distance of each cell to the nearest stopped one: two chamfer sweeps, a metre or its diagonal a step. */
const roomOf = (g: Grid, stop: Uint8Array): void => {
  const at = (i: number, j: number) =>
    i < 0 || j < 0 || i >= g.w || j >= g.l ? 0 : g.room[i + j * g.w];
  stop.forEach((s, k) => (g.room[k] = s ? 0 : 1e3));
  const sweep = (s: 1 | -1) => {
    for (let n = 0; n < g.w * g.l; n++) {
      const k = s > 0 ? n : g.w * g.l - 1 - n;
      const [i, j] = [k % g.w, Math.floor(k / g.w)];
      g.room[k] = Math.min(
        g.room[k],
        at(i - s, j) + 1,
        at(i, j - s) + 1,
        at(i - s, j - s) + DIAG,
        at(i + s, j - s) + DIAG,
      );
    }
  };
  sweep(1);
  sweep(-1);
};

const grids = new WeakMap<World, Grid>();

/** The grid of `w`, an open map (WorldDef.open): read once, as the match loads (fleet.ts). */
export const gridOf = (w: World): Grid => {
  let g = grids.get(w);
  if (!g) {
    const { slabs, ground, raise } = w.def.open!;
    const floors = w.def.brushes.slice(0, slabs);
    const [x0, z0] = [0, 2].map(a => Math.floor(Math.min(...floors.map(b => b.min[a]))));
    const [x1, z1] = [0, 2].map(a => Math.ceil(Math.max(...floors.map(b => b.max[a]))));
    const [W, L] = [x1 - x0, z1 - z0];
    g = { x0, z0, w: W, l: L, h: new Float32Array(W * L), room: new Float32Array(W * L) };
    for (let k = 0; k < W * L; k++) {
      const [i, j] = [k % W, Math.floor(k / W)];
      g.h[k] = Math.max(-1e4, floorAt(w, x0 + i + 0.5, z0 + j + 0.5, ground + raise + OVER));
    }
    roomOf(g, stops(w, g));
    grids.set(w, g);
  }
  return g;
};

const cellOf = (g: Grid, x: number, z: number): number => {
  const i = Math.max(0, Math.min(g.w - 1, Math.floor(x - g.x0)));
  const j = Math.max(0, Math.min(g.l - 1, Math.floor(z - g.z0)));
  return i + j * g.w;
};

/** The metres clear round (x, z). */
export const roomAt = (g: Grid, x: number, z: number): number => g.room[cellOf(g, x, z)];

/** Whether a jeep drives straight from `a` to `b` with `clear` metres round it all along. */
export const straight = (
  g: Grid,
  a: readonly number[],
  b: readonly number[],
  clear = WIDE,
): boolean => {
  const [dx, dz] = [b[0] - a[0], b[2] - a[2]];
  const n = Math.ceil(Math.hypot(dx, dz) * 2);
  for (let k = 1; k < n; k++) {
    if (roomAt(g, a[0] + (dx * k) / n, a[2] + (dz * k) / n) < clear) {
      return false;
    }
  }
  return true;
};

/** The way's own cells, every other one of the grid's. */
const nodeOf = (g: Grid, k: number) => {
  const [i, j] = [k % g.w, Math.floor(k / g.w)];
  return (i & ~1) + (j & ~1) * g.w;
};

/** The middle of cell `k`, on its floor. */
const spotOf = (g: Grid, k: number): Vec3 => [
  g.x0 + (k % g.w) + 0.5,
  g.h[k],
  g.z0 + Math.floor(k / g.w) + 0.5,
];

/** The way's cell nearest (x, z) with room for a jeep, or -1. */
const nearest = (g: Grid, x: number, z: number): number => {
  const from = nodeOf(g, cellOf(g, x, z));
  const [i0, j0] = [from % g.w, Math.floor(from / g.w)];
  let [best, at] = [Infinity, -1];
  // Rings of cells outward: a found one ends the search once no nearer can be left.
  for (let r = 0; r < Math.max(g.w, g.l) && r <= best + 2; r += 2) {
    for (let j = j0 - r; j <= j0 + r; j += 2) {
      for (let i = i0 - r; i <= i0 + r; i += Math.abs(j - j0) === r ? 2 : 2 * r || 2) {
        const k = i + j * g.w;
        if (i < 0 || j < 0 || i >= g.w || j >= g.l || g.room[k] < WIDE) {
          continue;
        }
        const d = Math.hypot(g.x0 + i + 0.5 - x, g.z0 + j + 0.5 - z);
        if (d < best) {
          [best, at] = [d, k];
        }
      }
    }
  }
  return at;
};

/** Where a jeep sent to `to` stops: there, or the nearest floor with room for it. */
export const parkable = (g: Grid, to: Vec3): Vec3 => {
  if (roomAt(g, to[0], to[2]) >= WIDE) {
    return [to[0], g.h[cellOf(g, to[0], to[2])], to[2]];
  }
  const k = nearest(g, to[0], to[2]);
  return k < 0 ? to : spotOf(g, k);
};

/** A binary heap of cells by their cost. */
const heap = () => {
  const [keys, vals]: [number[], number[]] = [[], []];
  const swap = (a: number, b: number) => {
    [keys[a], keys[b], vals[a], vals[b]] = [keys[b], keys[a], vals[b], vals[a]];
  };
  return {
    push(key: number, val: number) {
      let k = keys.push(key) - 1;
      vals.push(val);
      for (let up = (k - 1) >> 1; k > 0 && keys[up] > keys[k]; k = up, up = (k - 1) >> 1) {
        swap(k, up);
      }
    },
    pop(): number | undefined {
      const top = vals[0];
      const [key, val] = [keys.pop(), vals.pop()];
      if (keys.length && key !== undefined && val !== undefined) {
        [keys[0], vals[0]] = [key, val];
        for (let k = 0; ;) {
          const [a, b] = [2 * k + 1, 2 * k + 2];
          const least = b < keys.length && keys[b] < keys[a] ? b : a;
          if (least >= keys.length || keys[least] >= keys[k]) {
            break;
          }
          swap(k, least);
          k = least;
        }
      }
      return top;
    },
  };
};

/**
 * The shortest way of a jeep from `a` to `b` (parkable()): points to drive straight between, `b`
 * last; where no floor with room for it joins them, to the nearest to `b` it can reach. Undefined
 * without any floor for it.
 */
export const wayOf = (w: World, a: Vec3, b: Vec3): Vec3[] | undefined => {
  const g = gridOf(w);
  let end = parkable(g, b);
  if (roomAt(g, a[0], a[2]) >= WIDE && straight(g, a, end, ROOMY)) {
    return [end];
  }
  const from = nearest(g, a[0], a[2]);
  let to = nearest(g, end[0], end[2]);
  if (from < 0 || to < 0) {
    return undefined;
  }
  const cost = new Float32Array(g.w * g.l).fill(Infinity);
  const back = new Int32Array(g.w * g.l).fill(-1);
  const [ti, tj] = [to % g.w, Math.floor(to / g.w)];
  const open = heap();
  cost[from] = 0;
  open.push(0, from);
  for (let k = open.pop(); k !== undefined && k !== to; k = open.pop()) {
    if (cost[k] < 0) {
      continue;
    }
    const was = cost[k];
    // Settled: a cell pushed twice is looked at once.
    cost[k] = -1;
    const [i, j] = [k % g.w, Math.floor(k / g.w)];
    for (let b2 = -2; b2 <= 2; b2 += 2) {
      for (let a2 = -2; a2 <= 2; a2 += 2) {
        const [u, v] = [i + a2, j + b2];
        const n = u + v * g.w;
        if (u < 0 || v < 0 || u >= g.w || v >= g.l || cost[n] < 0 || g.room[n] < WIDE) {
          continue;
        }
        // The cell between the two as well: nothing thin is stepped over.
        if (g.room[i + a2 / 2 + (j + b2 / 2) * g.w] < WIDE) {
          continue;
        }
        const len = Math.hypot(a2, b2);
        const c = was + len * (1 + TIGHT * Math.max(0, ROOMY - g.room[n]));
        if (c < cost[n]) {
          [cost[n], back[n]] = [c, k];
          open.push(c + Math.hypot(u - ti, v - tj), n);
        }
      }
    }
  }
  if (back[to] < 0 && to !== from) {
    // Shut off (a court no gate of which it fits through): every floor it reaches is settled by now.
    let best = Infinity;
    cost.forEach((c, k) => {
      const d = c < 0 ? Math.hypot((k % g.w) - ti, Math.floor(k / g.w) - tj) : Infinity;
      if (d < best) {
        [best, to] = [d, k];
      }
    });
    end = spotOf(g, to);
  }
  const cells: Vec3[] = [end];
  for (let k = to; k !== from && k >= 0; k = back[k]) {
    cells.push(spotOf(g, k));
  }
  cells.push(spotOf(g, from));
  cells.reverse();
  // Straight on to the farthest point the floor allows: as wide as the way itself, no wider.
  const out: Vec3[] = [];
  let at: Vec3 = roomAt(g, a[0], a[2]) >= WIDE ? a : cells[0];
  for (let k = 0; k < cells.length;) {
    let far = k;
    for (let n = Math.min(cells.length - 1, k + 40); n > k; n--) {
      if (straight(g, at, cells[n])) {
        far = n;
        break;
      }
    }
    out.push(cells[far]);
    [at, k] = [cells[far], far + 1];
  }
  return out;
};
