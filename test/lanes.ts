// Test helper: ways across an open tactics map (gen/open/) for a vehicle: the shortest over the
// raster's cells kept `clear` metres from anything solid, as points a metre or so apart.
import { SIDES, ends } from '../src/shared/gen/open/raster';
import type { Raster } from '../src/shared/gen/open/types';

export type P = [x: number, z: number];

/** The cells whose middle is `clear` metres from any solid, void or step. */
export const wide = (r: Raster, clear: number): Uint8Array => {
  const out = new Uint8Array(r.h.length).fill(1);
  const n = Math.ceil(clear);
  const bad = (i: number) => Number.isNaN(r.h[i]) || r.solid[i] > 0;
  for (let z = 0; z < r.l; z++) {
    for (let x = 0; x < r.w; x++) {
      const edge = !bad(x + z * r.w) && SIDES.some(([a, b]) => ends(r, x, z, a, b));
      if (!bad(x + z * r.w) && !edge) {
        continue;
      }
      for (let v = Math.max(0, z - n); v <= Math.min(r.l - 1, z + n); v++) {
        for (let u = Math.max(0, x - n); u <= Math.min(r.w - 1, x + n); u++) {
          const d = Math.hypot(
            Math.max(Math.abs(u - x) - 0.5, 0),
            Math.max(Math.abs(v - z) - 0.5, 0),
          );
          if (d < clear) {
            out[u + v * r.w] = 0;
          }
        }
      }
    }
  }
  return out;
};

/** The nearest cell of `on` to `p`. */
export const snap = (r: Raster, on: Uint8Array, [x, z]: P): P => {
  let [best, at]: [number, P] = [Infinity, [x, z]];
  on.forEach((v, i) => {
    const q: P = [(i % r.w) + 0.5, Math.floor(i / r.w) + 0.5];
    const d = Math.hypot(q[0] - x, q[1] - z);
    if (v && d < best) {
      [best, at] = [d, q];
    }
  });
  return at;
};

/** The way over the cells `on` from `a` to `b`, both snapped to them; none when they are apart. */
export const way = (r: Raster, on: Uint8Array, a: P, b: P): P[] | undefined => {
  const cell = (p: P) => Math.floor(p[0]) + Math.floor(p[1]) * r.w;
  const [from, to] = [cell(snap(r, on, a)), cell(snap(r, on, b))];
  const cost = new Float64Array(on.length).fill(Infinity);
  const back = new Int32Array(on.length).fill(-1);
  cost[from] = 0;
  // Costs of 1 and 1.41: buckets of half a metre keep the order near enough.
  const todo: number[][] = [[from]];
  for (let k = 0; k < todo.length; k++) {
    for (const i of todo[k] ?? []) {
      const [x, z] = [i % r.w, Math.floor(i / r.w)];
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          const [u, v] = [x + dx, z + dz];
          const j = u + v * r.w;
          const c = cost[i] + Math.hypot(dx, dz);
          if (u < 0 || v < 0 || u >= r.w || v >= r.l || !on[j] || c >= cost[j] - 1e-9) {
            continue;
          }
          [cost[j], back[j]] = [c, i];
          (todo[Math.max(k, Math.round(c * 2))] ??= []).push(j);
        }
      }
    }
  }
  if (back[to] < 0) {
    return undefined;
  }
  const out: P[] = [];
  for (let i = to; i >= 0; i = back[i]) {
    out.unshift([(i % r.w) + 0.5, Math.floor(i / r.w) + 0.5]);
  }
  return out;
};
