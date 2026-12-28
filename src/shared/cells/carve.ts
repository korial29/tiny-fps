// Rooms cut out of a solid: the boxes left of it once the air is taken away, none through another and no slot
// between two. For the jails under the palace, where there is more rock than room.
import type { Box } from './data';

/** The boxes that fill `solid` but for `airs`: long along x, then z, then y. */
export const carve = (solid: Box, airs: readonly Box[]): Box[] => {
  const cuts = [0, 2, 4].map(a => {
    const [lo, hi] = [solid[a], solid[a + 1]];
    const all = [lo, hi, ...airs.flatMap(b => [b[a], b[a + 1]])];
    return [...new Set(all.filter(v => v >= lo && v <= hi))].sort((p, q) => p - q);
  });
  const [xs, ys, zs] = cuts;
  const [nx, ny, nz] = cuts.map(c => c.length - 1);
  const at = (i: number, j: number, k: number) => (j * nz + k) * nx + i;
  const full = new Uint8Array(nx * ny * nz);
  for (let j = 0; j < ny; j++) {
    for (let k = 0; k < nz; k++) {
      for (let i = 0; i < nx; i++) {
        const [x, y, z] = [
          (xs[i] + xs[i + 1]) / 2,
          (ys[j] + ys[j + 1]) / 2,
          (zs[k] + zs[k + 1]) / 2,
        ];
        full[at(i, j, k)] = airs.some(
          b => x > b[0] && x < b[1] && y > b[2] && y < b[3] && z > b[4] && z < b[5],
        )
          ? 0
          : 1;
      }
    }
  }
  const out: Box[] = [];
  for (let j = 0; j < ny; j++) {
    for (let k = 0; k < nz; k++) {
      for (let i = 0; i < nx; i++) {
        if (!full[at(i, j, k)]) {
          continue;
        }
        const [i1, k1, j1] = [i, k, j].map(v => v + 1);
        let [a, c, b] = [i1, k1, j1];
        /** Whether every piece of the span is still solid. */
        const whole = (i2: number, j0: number, j2: number, k0: number, k2: number) => {
          for (let q = j0; q < j2; q++) {
            for (let r = k0; r < k2; r++) {
              for (let p = i; p < i2; p++) {
                if (!full[at(p, q, r)]) {
                  return false;
                }
              }
            }
          }
          return true;
        };
        while (a < nx && full[at(a, j, k)]) {
          a++;
        }
        while (c < nz && whole(a, j, j + 1, c, c + 1)) {
          c++;
        }
        while (b < ny && whole(a, b, b + 1, k, c)) {
          b++;
        }
        for (let q = j; q < b; q++) {
          for (let r = k; r < c; r++) {
            full.fill(0, at(i, q, r), at(a - 1, q, r) + 1);
          }
        }
        out.push([xs[i], xs[a], ys[j], ys[b], zs[k], zs[c]]);
      }
    }
  }
  return out;
};
