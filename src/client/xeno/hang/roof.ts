// The rock over the caves as it is drawn, for the claws that hold it (hang.ts): the brushes the physics has are up
// to half a metre off it. Laid once as the scenery is built (caves/caves.ts), read a point at a time.
import { STRIDE } from '../../mesh';

/** Metres a side of the cells the triangles are found by. */
const CELL = 1;
/** How far down a triangle faces to be a ceiling: the least of its normal's y. */
const FACES = -0.25;

let cells: Map<number, number[]> | undefined;
let land: ArrayLike<number> = [];

const key = (i: number, j: number) => (i + 4096) * 8192 + j + 4096;

/** Takes the triangles of `v` (STRIDE numbers a vertex) that face down as the rock over it; none forgets the last. */
export const layRoof = (v?: ArrayLike<number>): void => {
  cells = undefined;
  land = v ?? [];
  if (!v) {
    return;
  }
  cells = new Map();
  for (let o = 0; o + 3 * STRIDE <= v.length; o += 3 * STRIDE) {
    const [b, c] = [o + STRIDE, o + 2 * STRIDE];
    const [ux, uy, uz] = [v[b] - v[o], v[b + 1] - v[o + 1], v[b + 2] - v[o + 2]];
    const [wx, wy, wz] = [v[c] - v[o], v[c + 1] - v[o + 1], v[c + 2] - v[o + 2]];
    const ny = uz * wx - ux * wz;
    if (ny >= FACES * Math.hypot(uy * wz - uz * wy, ny, ux * wy - uy * wx)) {
      continue;
    }
    const at = (k: number) => [v[o + k], v[b + k], v[c + k]];
    const [xs, zs] = [at(0), at(2)];
    for (let i = Math.floor(Math.min(...xs) / CELL); i <= Math.floor(Math.max(...xs) / CELL); i++) {
      for (
        let j = Math.floor(Math.min(...zs) / CELL);
        j <= Math.floor(Math.max(...zs) / CELL);
        j++
      ) {
        const k = key(i, j);
        const list = cells.get(k);
        if (list) {
          list.push(o);
        } else {
          cells.set(k, [o]);
        }
      }
    }
  }
};

/** The height of the rock drawn over (x, z) nearest to `y`, within `off` of it; undefined with none there. */
export const roofAt = (x: number, z: number, y: number, off: number): number | undefined => {
  const list = cells?.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
  if (!list) {
    return undefined;
  }
  let best: number | undefined;
  for (const o of list) {
    const [b, c] = [o + STRIDE, o + 2 * STRIDE];
    const [ax, az] = [land[o], land[o + 2]];
    const [ux, uz, wx, wz] = [land[b] - ax, land[b + 2] - az, land[c] - ax, land[c + 2] - az];
    const d = ux * wz - uz * wx;
    const [px, pz] = [x - ax, z - az];
    const s = (px * wz - pz * wx) / d;
    const t = (ux * pz - uz * px) / d;
    if (s >= 0 && t >= 0 && s + t <= 1) {
      const h = land[o + 1] + s * (land[b + 1] - land[o + 1]) + t * (land[c + 1] - land[o + 1]);
      if (Math.abs(h - y) < Math.min(off, best === undefined ? Infinity : Math.abs(best - y))) {
        best = h;
      }
    }
  }
  return best;
};
