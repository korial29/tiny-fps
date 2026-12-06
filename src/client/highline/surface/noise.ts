// Fast noise for the surfaces' generators: value noise on a lattice worked out once, which wraps
// round its period so every surface tiles, and its sum over octaves.
import { hash } from '../../../shared/maths/hash';
import { HS } from './ids';

/** Smooth value noise that wraps every `period` cells, x and y in cells: in [0, 1). */
export type Noise = (x: number, y: number) => number;

/** Value noise over a lattice of `period` cells a side, from seed `seed`. */
export const lattice = (period: number, seed: number): Noise => {
  const v = new Float32Array(period * period);
  for (let j = 0; j < period; j++) {
    for (let i = 0; i < period; i++) {
      v[j * period + i] = hash(i, j, seed);
    }
  }
  return (x, y) => {
    const fi = Math.floor(x);
    const fj = Math.floor(y);
    let u = x - fi;
    let w = y - fj;
    u = u * u * (3 - 2 * u);
    w = w * w * (3 - 2 * w);
    // x and y are never far below 0: one wrap up keeps the remainder positive.
    const i0 = (fi + period) % period;
    const r0 = ((fj + period) % period) * period;
    const i1 = i0 + 1 === period ? 0 : i0 + 1;
    const r1 = r0 + period === period * period ? 0 : r0 + period;
    const a0 = v[r0 + i0];
    const b0 = v[r1 + i0];
    const a = a0 + (v[r0 + i1] - a0) * u;
    const b = b0 + (v[r1 + i1] - b0) * u;
    return a + (b - a) * w;
  };
};

/**
 * Octaves of value noise over u, v in [0, 1) of a tile: `cells` across the first, twice as many
 * each next one at half the weight; in [0, 1). Worked out once on a grid of four points a cell of
 * the finest octave (at most HS a side) and read back bilinearly: a sum of octaves at each texel
 * was most of a surface's making.
 */
export const fbm = (cells: number, octaves: number, seed: number) => {
  const layers = Array.from({ length: octaves }, (_, k) => lattice(cells << k, seed + k * 7));
  const norm = 2 - 2 ** (1 - octaves);
  const n = Math.min(HS, 4 * (cells << (octaves - 1)));
  const grid = new Float32Array(n * n);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      let sum = 0;
      let w = 1;
      for (let k = 0; k < octaves; k++, w /= 2) {
        sum += w * layers[k]((i / n) * (cells << k), (j / n) * (cells << k));
      }
      grid[j * n + i] = sum / norm;
    }
  }
  return (u: number, v: number) => {
    const x = (u - Math.floor(u)) * n;
    const y = (v - Math.floor(v)) * n;
    const i0 = Math.floor(x) % n;
    const r0 = (Math.floor(y) % n) * n;
    const i1 = i0 + 1 === n ? 0 : i0 + 1;
    const r1 = r0 + n === n * n ? 0 : r0 + n;
    const fu = x - Math.floor(x);
    const a = grid[r0 + i0] + (grid[r0 + i1] - grid[r0 + i0]) * fu;
    const b = grid[r1 + i0] + (grid[r1 + i1] - grid[r1 + i0]) * fu;
    return a + (b - a) * (y - Math.floor(y));
  };
};

/** Per-texel white noise in [0, 1): one value per texel of an n-texel tile, so it wraps too. */
export const grain = (n: number, seed: number) => {
  const g = new Float32Array(n * n);
  for (let i = 0; i < n * n; i++) {
    g[i] = hash(i % n, Math.floor(i / n), seed);
  }
  return g;
};

export const clamp = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** The length of (x, y): Math.hypot is several times slower, in a loop over every texel. */
export const len = (x: number, y: number) => Math.sqrt(x * x + y * y);
