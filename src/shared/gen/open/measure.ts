// An open map measured on its raster: what is walked to, how wide the lanes and the passages are,
// how far the eye runs along it. No setting's own. No DOM, no Node API.
import { far } from '../../maths/far';
import { STEP_H } from '../../constants/core';
import { HEAD, LANES, SIGHT } from './data';
import { SOLID } from './types';
import type { Laid, Raster } from './types';

/** The cells walked to from (x, z), a step at most between two: 1 each. */
export const walked = (r: Raster, [x, z]: readonly number[]): Uint8Array => {
  const seen = new Uint8Array(r.w * r.l);
  const todo = [Math.floor(x) + Math.floor(z) * r.w];
  seen[todo[0]] = 1;
  while (todo.length) {
    const i = todo.pop()!;
    const u = i % r.w;
    for (const j of [u > 0 ? i - 1 : -1, u < r.w - 1 ? i + 1 : -1, i - r.w, i + r.w]) {
      if (
        j >= 0 &&
        j < seen.length &&
        !seen[j] &&
        r.solid[j] === SOLID.FREE &&
        Math.abs(r.h[j] - r.h[i]) <= STEP_H
      ) {
        seen[j] = 1;
        todo.push(j);
      }
    }
  }
  return seen;
};

/** The nearest obstacle's cell to each cell of the rows z0 to z1 (itself on an obstacle, -1 with none). */
const nearest = (r: Raster, bar: Uint8Array, z0: number, z1: number): Int32Array => {
  const out = new Int32Array(r.w * r.l).fill(-1);
  const up = new Int32Array(r.w * r.l).fill(-1);
  for (let x = 0; x < r.w; x++) {
    let last = -1;
    for (let z = z0; z < z1; z++) {
      const i = x + z * r.w;
      last = bar[i] ? z : last;
      up[i] = last;
    }
    last = -1;
    for (let z = z1 - 1; z >= z0; z--) {
      const i = x + z * r.w;
      last = bar[i] ? z : last;
      if (last >= 0 && (up[i] < 0 || last - z < z - up[i])) {
        up[i] = last;
      }
    }
  }
  for (let z = z0; z < z1; z++) {
    for (let x = 0; x < r.w; x++) {
      let best = Infinity;
      for (let d = 0; d * d < best && d < r.w; d++) {
        for (const u of d ? [x - d, x + d] : [x]) {
          const v = u >= 0 && u < r.w ? up[u + z * r.w] : -1;
          if (v >= 0 && d * d + (v - z) ** 2 < best) {
            best = d * d + (v - z) ** 2;
            out[x + z * r.w] = u + v * r.w;
          }
        }
      }
    }
  }
  return out;
};

/** The obstacles of the raster: walls, void, buildings; with `clumps`, the cover too. */
const bars = (r: Raster, clumps: boolean): Uint8Array =>
  r.h.reduce((out, h, i) => {
    const s = r.solid[i];
    out[i] = +(
      Number.isNaN(h) ||
      s === SOLID.WALL ||
      s === SOLID.SITE ||
      (clumps && s > SOLID.SITE)
    );
    return out;
  }, new Uint8Array(r.h.length));

/**
 * The narrowest way between two obstacles, metres: at a cell, the gap between its nearest obstacle
 * and a neighbour's when the two stand on opposite sides of it (a corner's two walls do not).
 */
export const passage = (r: Raster): number => tightest(r)[0];

/** passage(), and the cell it is at (for the scratch maps and the tests' messages). */
export const tightest = (r: Raster): [gap: number, x: number, z: number] => {
  const bar = bars(r, true);
  const near = nearest(r, bar, 0, r.l);
  let [least, at] = [Infinity, [0, 0]];
  for (let z = 1; z < r.l - 1; z++) {
    for (let x = 1; x < r.w - 1; x++) {
      const i = x + z * r.w;
      if (bar[i]) {
        continue;
      }
      for (const j of [i + 1, i + r.w]) {
        const [p, q] = [near[i], near[j]];
        if (bar[j] || p < 0 || q < 0 || p === q) {
          continue;
        }
        const [px, pz] = [(p % r.w) - x, Math.floor(p / r.w) - z];
        const [qx, qz] = [(q % r.w) - x, Math.floor(q / r.w) - z];
        const cos = (px * qx + pz * qz) / (far(px, pz) * far(qx, qz) || 1);
        if (cos < -0.85) {
          const gap = far(px - qx, pz - qz) - 1;
          [least, at] = gap < least ? [gap, [x, z]] : [least, at];
        }
      }
    }
  }
  return [least, at[0], at[1]];
};

/**
 * How many lanes `wide` metres wide run side by side from base to base, the cover left out: the
 * fewest any line across the map from one edge to the other cuts, going from obstacle to
 * obstacle and paying floor(gap / wide) for each gap crossed.
 */
const crossings = (r: Raster, z0: number, z1: number) => {
  const bar = bars(r, false);
  const near = nearest(r, bar, z0, z1);
  // The obstacles, each cell with its piece's number.
  const piece = new Int32Array(bar.length).fill(-1);
  let n = 0;
  for (let i = z0 * r.w; i < z1 * r.w; i++) {
    if (!bar[i] || piece[i] >= 0) {
      continue;
    }
    const todo = [i];
    piece[i] = n;
    while (todo.length) {
      const k = todo.pop()!;
      const [x, z] = [k % r.w, Math.floor(k / r.w)];
      for (let v = Math.max(z0, z - 1); v <= Math.min(z1 - 1, z + 1); v++) {
        for (let u = Math.max(0, x - 1); u <= Math.min(r.w - 1, x + 1); u++) {
          const j = u + v * r.w;
          if (bar[j] && piece[j] < 0) {
            piece[j] = n;
            todo.push(j);
          }
        }
      }
    }
    n++;
  }
  const gaps = new Map<number, number>();
  for (let z = z0; z < z1; z++) {
    for (let x = 0; x < r.w; x++) {
      const i = x + z * r.w;
      for (const j of [x < r.w - 1 ? i + 1 : -1, z < z1 - 1 ? i + r.w : -1]) {
        const [p, q] = [near[i], j < 0 ? -1 : near[j]];
        if (p < 0 || q < 0 || piece[p] === piece[q]) {
          continue;
        }
        const key = Math.min(piece[p], piece[q]) * n + Math.max(piece[p], piece[q]);
        const g = far((p % r.w) - (q % r.w), Math.floor(p / r.w) - Math.floor(q / r.w)) - 1;
        gaps.set(key, Math.min(gaps.get(key) ?? Infinity, g));
      }
    }
  }
  const mid = Math.floor((z0 + z1) / 2) * r.w;
  const [from, to] = [piece[mid], piece[mid + r.w - 1]];
  return (wide: number): number => {
    const cost = new Array<number>(n).fill(Infinity);
    cost[from] = 0;
    // Few pieces: relaxed until nothing moves.
    for (let moved = true; moved;) {
      moved = false;
      for (const [key, g] of gaps) {
        const [a, b] = [Math.floor(key / n), key % n];
        const c = Math.floor(g / wide);
        if (cost[a] + c < cost[b]) {
          [cost[b], moved] = [cost[a] + c, true];
        }
        if (cost[b] + c < cost[a]) {
          [cost[a], moved] = [cost[b] + c, true];
        }
      }
    }
    return cost[to];
  };
};

/** The widest that LANES lanes side by side can all be, whole metres. */
export const laneWidth = ({ raster, bases }: Laid): number => {
  const [a, b] = [Math.ceil(bases[1][1]), Math.floor(bases[0][1])];
  const lanes = crossings(raster, a, b);
  let wide = 40;
  while (wide > 1 && lanes(wide) < LANES) {
    wide--;
  }
  return wide;
};

/** The longest clear line at a head's height along the map at each metre across. */
export const sightLines = (r: Raster): number[] =>
  Array.from({ length: r.w }, (_, x) => {
    let [run, best, eye] = [0, 0, 0];
    for (let z = 0; z < r.l; z++) {
      const i = x + z * r.w;
      const h = Number.isNaN(r.h[i]) ? 0 : r.h[i];
      if (r.solid[i] === SOLID.TALL || r.solid[i] === SOLID.SITE || h > eye + HEAD) {
        [run, eye] = [0, h];
      } else {
        run++;
      }
      best = Math.max(best, run);
    }
    return best;
  });

/** The share of the lines along the map that see farther than SIGHT. */
export const openLines = ({ raster }: Laid): number =>
  sightLines(raster).filter(n => n > SIGHT).length / raster.w;

export interface Measures {
  /** The map's rectangle, m2; the share of it walked to from red's flag; the raised share of that. */
  area: number;
  walkable: number;
  raised: number;
  /** Floor that is not walked to, cells free of any solid. */
  cut: number;
  lane: number;
  passage: number;
  sight: number;
}

export const measure = (plan: Laid): Measures => {
  const { raster: r } = plan;
  const on = walked(r, plan.bases[0]);
  let [n, high, cut] = [0, 0, 0];
  on.forEach((v, i) => {
    n += v;
    high += +(v && r.h[i] > STEP_H);
    cut += +(!v && r.solid[i] === SOLID.FREE && !Number.isNaN(r.h[i]));
  });
  const area = r.w * r.l;
  return {
    area,
    walkable: n / area,
    raised: high / n,
    cut,
    lane: laneWidth(plan),
    passage: passage(r),
    sight: openLines(plan),
  };
};
