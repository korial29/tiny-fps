// A clump of palms' mass of leaves (shared/beachhead/flora.ts massAt()): what stands for it at every
// distance, as Landfall's canopy stands for its forest past its palms' reach (jungle/canopy.ts,
// landfall/constants.ts GROVE_FAR): a lumpy dome of flat facets on the leaves' layer (LEAF), each
// point its own green, from under the sand at its edge to its top. Drawn with the land, culled by
// its cells (render/cells.ts); the palms stand in it by instance, the ferns round its foot.
import type { Clump } from '../../shared/beachhead/flora';
import { massAt } from '../../shared/beachhead/flora';
import { hash } from '../../shared/maths/hash';
import { LEAF } from '../foliage/layers';
import { CLUMP } from './data';

/** The clump `c`'s mass into `o` on the ground `gy`, in the renderer's format. */
export const clumpMass = (o: number[], c: Clump, gy: (x: number, z: number) => number) => {
  const [x, z, r, , s] = c;
  const rings = Math.max(3, Math.ceil(r / CLUMP.ring));
  const n = Math.max(12, Math.ceil((2 * Math.PI * r) / CLUMP.arc));
  /** The point of ring j (0 the middle, `rings` the edge) at step i round it: x, y, z and its shade. */
  const at = (i: number, j: number): number[] => {
    const a = (2 * Math.PI * (i + (j % 2) * 0.5)) / n;
    const d =
      (r * j) / rings + (j && j < rings ? CLUMP.shake * (hash(s, i * 32 + j, 155) - 0.5) : 0);
    const [px, pz] = [x + d * Math.cos(a), z + d * Math.sin(a)];
    const m = j === rings ? -CLUMP.sink : massAt(c, px, pz);
    return [
      px,
      gy(px, pz) + m,
      pz,
      0.5 + (hash(s, i * 32 + j, 157) - 0.5) * CLUMP.wander + m * 0.05,
    ];
  };
  const tri = (p: number[], q: number[], t: number[]) => {
    const [ux, uy, uz] = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
    const [vx, vy, vz] = [t[0] - p[0], t[1] - p[1], t[2] - p[2]];
    let [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
    // Facing up and out: the other way round when the cross product points down.
    const [b, e] = ny < 0 ? [t, q] : [q, t];
    const l = (ny < 0 ? -1 : 1) / (Math.hypot(nx, ny, nz) || 1);
    [nx, ny, nz] = [nx * l, ny * l, nz * l];
    const k = (p[3] + b[3] + e[3]) / 3;
    for (const v of [p, b, e]) {
      // Landfall's canopy's greens (jungle/canopy.ts): darker in its hollows.
      o.push(v[0], v[1], v[2], nx, ny, nz, 0.02 + 0.06 * k, 0.06 + 0.13 * k, LEAF, 0.02 + 0.03 * k);
    }
  };
  const top = at(0, 0);
  for (let j = 1; j <= rings; j++) {
    for (let i = 0; i < n; i++) {
      const [a, b] = [at(i, j), at(i + 1, j)];
      if (j === 1) {
        tri(top, a, b);
      } else {
        // The ring inside, shifted half a step every other ring.
        const [c0, c1] =
          j % 2 ? [at(i, j - 1), at(i + 1, j - 1)] : [at(i - 1, j - 1), at(i, j - 1)];
        tri(c1, a, b);
        tri(c0, a, c1);
      }
    }
  }
};
