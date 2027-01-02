// The large craters as the eye reads them, over the relief (terrain.ts): a dark streaked wall, a
// smoother floor, a broken pale crest and the blanket thrown out round it. Broad tones go on the
// ground's own vertices (dressing()), what its 4 m squares cannot carry on a band laid on the crest
// and the wall (rims()).
import { craterOf } from '../../shared/moon';
import { hash } from '../../shared/maths/hash';
import { noise } from '../../shared/maths/noise';
import { TAU } from '../../shared/physics';
import { ground, raise } from '../../shared/relief';
import { TEX } from '../../shared/types';
import type { World, WorldDef } from '../../shared/world';
import { unit } from '../mesh';
import { ease } from '../shape/ease';
import { BLANKET, RIM_FROM, RIM_ROWS, RIM_STEP, RIM_TONE, MAX_LIFT, WALL } from './data';
import type { Dressing, Soil } from './terrain';

/** A large crater: its middle, radius, and the crest's distance on each of its bearings. */
type Rim = { x: number; z: number; r: number; crest: number[] };

/** The large craters' crests, a bearing every RIM_STEP or so: the highest ground there, eased over five (a flat rim's highest point jumps about). */
export const crests = (def: WorldDef): Rim[] => {
  const { at } = def.relief!;
  return craterOf(def)
    .bowls.filter(([, , r, , ringed]) => r >= RIM_FROM || ringed)
    .map(([x, z, r]) => {
      const count = Math.round((TAU * r) / RIM_STEP);
      const found = Array.from({ length: count }, (_, i) => {
        const [c, s] = [Math.cos((TAU * i) / count), Math.sin((TAU * i) / count)];
        let [crest, high] = [r, -Infinity];
        for (let d = 0.8 * r; d < 1.3 * r; d += 0.5) {
          const h = at(x + c * d, z + s * d);
          [crest, high] = h > high ? [d, h] : [crest, high];
        }
        return crest;
      });
      const crest = found.map(
        (_, i) => [-2, -1, 0, 1, 2].reduce((t, d) => t + found[(i + d + count) % count], 0) / 5,
      );
      return { x, z, r, crest };
    });
};

/** How much of the wall there is at `q`, the share of the radius in from the crest: 0 on the crest and on the floor. */
const walled = (q: number) => ease(q / 0.05) * ease((WALL - q) / 0.2);

/** The broad tones of the large craters on the ground's vertices, added up where they overlap. */
export const dressing =
  (rims: Rim[]): Dressing =>
  (x, z) => {
    let [tone, smooth] = [0, 0];
    for (const c of rims) {
      const [dx, dz] = [x - c.x, z - c.z];
      const d = Math.hypot(dx, dz);
      if (d > 2.1 * c.r) {
        continue;
      }
      const n = c.crest.length;
      const crest = c.crest[Math.round((Math.atan2(dz, dx) / TAU + 1) * n) % n];
      const q = (crest - d) / c.r;
      const floor = ease((q - WALL + 0.15) / 0.15);
      // The blanket, in tongues: further out on some bearings.
      const u = d || 1;
      const tongue = noise((4 * dx) / u + c.x, (4 * dz) / u + c.z, 23);
      const out = Math.max(1 + q / (BLANKET * (0.5 + 0.5 * tongue)), 0);
      tone +=
        RIM_TONE.wall * walled(q) +
        RIM_TONE.floor * floor +
        (q < 0 ? RIM_TONE.blanket * out * out * ease(-q * 12) : 0);
      smooth = Math.max(smooth, floor);
    }
    return [tone, smooth];
  };

/**
 * The band on each large crater, from the wall's foot over the crest: laid on the relief and a few
 * centimetres proud of it, never in its place. Its first and last rows are the ground's own normal
 * and tone, read off the lattice's triangle under them, so no edge shows; between them the gullies
 * run down the wall and the crest stands out, pale and broken.
 */
export const rims = (o: number[], def: WorldDef, large: Rim[], soil: Soil) => {
  const relief = raise(def.relief!);
  const land = { relief } as World;
  const { cell } = relief;
  /** The ground's normal and tone at a point as the lattice's triangle there blends them, split as ground() splits it. */
  const under = (x: number, z: number) => {
    const [u, v] = [(x - relief.x0) / cell, (z - relief.z0) / cell];
    const [x0, z0] = [relief.x0 + Math.floor(u) * cell, relief.z0 + Math.floor(v) * cell];
    const [fu, fv] = [u % 1, v % 1];
    const a = soil(x0, z0);
    const d = soil(x0 + cell, z0 + cell);
    const b = fu >= fv ? soil(x0 + cell, z0) : soil(x0, z0 + cell);
    const [s, t] = [Math.max(fu, fv), Math.min(fu, fv)];
    return [3, 4, 5, 9].map(k => a[k] * (1 - s) + b[k] * (s - t) + d[k] * t);
  };
  large.forEach((c, n) => {
    const count = c.crest.length;
    const ring = c.crest.map((crest, i) => {
      const [cos, sin] = [Math.cos((TAU * i) / count), Math.sin((TAU * i) / count)];
      // A noise round the crater, without a seam: on the circle, in metres along the crest.
      const along = (metres: number, seed: number) =>
        noise((c.r * cos) / metres + 64, (c.r * sin) / metres + 64, seed + n);
      const pale = ease(1.7 * along(7, 300) - 0.25) * (0.7 + 0.3 * hash(i, n, 87));
      const gully = Math.min(c.r / 30, 1) * (0.65 * along(3.2, 400) + 0.35 * hash(i, n, 88) - 0.5);
      const turn =
        along(3.2, 400) -
        noise((c.r * cos - 1.5 * sin) / 3.2 + 64, (c.r * sin + 1.5 * cos) / 3.2 + 64, 400 + n);
      return RIM_ROWS.map(([m, share, up, lean], k) => {
        const d = crest + m + share * c.r;
        const [x, z] = [c.x + cos * d, c.z + sin * d];
        const [nx, ny, nz, tone] = under(x, z);
        const wall = walled(-share - m / c.r);
        const top = k === 5 ? 1 : k === 4 || k === 6 ? 0.45 : 0;
        const side = 1.2 * Math.min(c.r / 30, 1) * wall * turn;
        const out = lean * (0.5 + 0.5 * pale);
        return [
          x,
          ground(land, x, z) + up + (top === 1 ? 0.13 * pale : 0),
          z,
          ...unit([nx + out * cos - side * sin, ny, nz + out * sin + side * cos]),
          x,
          z,
          TEX.STONE,
          tone + 2 * RIM_TONE.streak * gully * wall + RIM_TONE.crest * pale * top,
        ];
      });
    });
    // Raised where the lattice bulges through a side of the band between two of its points.
    const lift = ring.map(a => a.map(() => 0));
    ring.forEach((a, i) => {
      const i1 = (i + 1) % count;
      for (let k = 0; k < RIM_ROWS.length; k++) {
        for (const [j, l] of [
          [i, k + 1],
          [i1, k],
          [i1, k + 1],
        ]) {
          const [p, q] = [a[k], ring[j][l]];
          for (const t of q ? [0.25, 0.5, 0.75] : []) {
            const h = ground(land, p[0] + (q[0] - p[0]) * t, p[2] + (q[2] - p[2]) * t);
            const short = h + 0.03 - (p[1] + (q[1] - p[1]) * t);
            lift[i][k] = Math.max(lift[i][k], short);
            lift[j][l] = Math.max(lift[j][l], short);
          }
        }
      }
    });
    // Not the first and last rows, which sink into it: a lifted edge would throw a shadow.
    ring.forEach((a, i) => {
      for (let k = 1; k < RIM_ROWS.length - 1; k++) {
        a[k][1] += Number.isFinite(lift[i][k]) ? Math.min(lift[i][k], MAX_LIFT) : 0;
      }
    });
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % count];
      for (let k = 0; k < RIM_ROWS.length - 1; k++) {
        // Not over a pit or the rille.
        if ([a[k], a[k + 1], b[k], b[k + 1]].every(v => Number.isFinite(v[1]))) {
          o.push(...a[k], ...b[k + 1], ...b[k], ...a[k], ...a[k + 1], ...b[k + 1]);
        }
      }
    });
  });
};
