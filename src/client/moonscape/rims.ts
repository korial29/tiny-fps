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
import { drape } from './drape';
import { ease, span } from '../shape/ease';
import {
  BLANKET,
  CLEAR,
  SETTLE,
  TOP,
  GULLY,
  RIM_FROM,
  RIM_ROWS,
  RIM_SMALL,
  RIM_STEP,
  RIM_TONE,
  WALL,
} from './data';
import type { Dressing, Soil } from './terrain';

/** A large crater: its middle, radius, and the crest's distance on each of its bearings. */
type Rim = { x: number; z: number; r: number; crest: number[] };

/** How small a large crater is: 0 from 32 m in radius, 1 at 14 m (RIM_SMALL). */
const smallness = (r: number) => span(r, RIM_SMALL.from, RIM_SMALL.full);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** The large craters' crests, a bearing every RIM_STEP or so: the highest ground there, eased over five (a flat rim's highest point jumps about). */
export const crests = (def: WorldDef): Rim[] => {
  const { at } = def.relief!;
  return craterOf(def)
    .bowls.filter(([, , r, , ringed]) => r >= RIM_FROM || ringed)
    .map(([x, z, r]) => {
      const count = Math.round((TAU * r) / mix(RIM_STEP, RIM_SMALL.step, smallness(r)));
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

/** Points of a triangle of the band where its height over the lattice is checked, as weights of its corners. */
const CHECKS = Array.from({ length: 7 }, (_, i) =>
  Array.from({ length: 7 - i }, (_, j) => [i / 6, j / 6, (6 - i - j) / 6]),
)
  .flat()
  .filter(w => Math.max(...w) < 1);

/**
 * Raises the band's points a little, at most SETTLE and never over TOP, where the lattice bulges
 * through a triangle: the corners share the gap by their weight there. It spares most of the cuts
 * (drape()). The first and last rows by a quarter of it: a lifted edge throws a shadow.
 */
const settle = (ring: number[][][], land: World) => {
  const last = RIM_ROWS.length - 1;
  const most = ring.map(a =>
    a.map((p, k) =>
      Math.max(
        p[1],
        Math.min(p[1] + (k > 0 && k < last ? SETTLE : SETTLE / 4), ground(land, p[0], p[2]) + TOP),
      ),
    ),
  );
  const gaps: { at: [number, number][]; w: number[]; h: number; sum: number }[] = [];
  ring.forEach((_, i) => {
    const j = (i + 1) % ring.length;
    for (let k = 0; k < last; k++) {
      for (const at of [
        [
          [i, k],
          [j, k + 1],
          [j, k],
        ],
        [
          [i, k],
          [i, k + 1],
          [j, k + 1],
        ],
      ] as [number, number][][]) {
        const p = at.map(([c, r]) => ring[c][r]);
        for (const w of CHECKS) {
          const on = (n: number) => w[0] * p[0][n] + w[1] * p[1][n] + w[2] * p[2][n];
          const h = ground(land, on(0), on(2)) + CLEAR + 0.003;
          if (on(1) < h) {
            gaps.push({ at, w, h, sum: w[0] ** 2 + w[1] ** 2 + w[2] ** 2 });
          }
        }
      }
    }
  });
  for (let round = 0; round < 6; round++) {
    for (const { at, w, h, sum } of gaps) {
      const gap = at.reduce((g, [c, r], m) => g - w[m] * ring[c][r][1], h);
      if (gap > 0) {
        at.forEach(([c, r], m) => {
          ring[c][r][1] = Math.min(ring[c][r][1] + (gap * w[m]) / sum, most[c][r]);
        });
      }
    }
  }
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
    const small = smallness(c.r);
    const apart = mix(GULLY, RIM_SMALL.gully, small);
    const ring = c.crest.map((crest, i) => {
      const [cos, sin] = [Math.cos((TAU * i) / count), Math.sin((TAU * i) / count)];
      // A noise round the crater, without a seam: on the circle, in metres along the crest.
      const along = (metres: number, seed: number) =>
        noise((c.r * cos) / metres + 64, (c.r * sin) / metres + 64, seed + n);
      const broken = ease(1.7 * along(7, 300) - 0.25) * (0.7 + 0.3 * hash(i, n, 87));
      const pale = mix(broken, 1, RIM_SMALL.pale * small);
      const gully = 0.65 * along(apart, 400) + 0.35 * hash(i, n, 88) - 0.5;
      const turn =
        along(apart, 400) -
        noise((c.r * cos - 1.5 * sin) / apart + 64, (c.r * sin + 1.5 * cos) / apart + 64, 400 + n);
      return RIM_ROWS.map(([m, share, up, lean, top]) => {
        const d = crest + m + share * c.r;
        const [x, z] = [c.x + cos * d, c.z + sin * d];
        const [nx, ny, nz, tone] = under(x, z);
        const wall = walled(-share - m / c.r);
        const side = 1.2 * wall * turn;
        const out = lean * (1 + RIM_SMALL.lean * small) * (0.5 + 0.5 * pale);
        return [
          x,
          ground(land, x, z) + up + (top === 1 ? 0.12 * broken : 0),
          z,
          ...unit([nx + out * cos - side * sin, ny, nz + out * sin + side * cos]),
          x,
          z,
          TEX.STONE,
          tone +
            (2 * RIM_TONE.streak * gully + RIM_SMALL.wall * small) * wall +
            (RIM_TONE.crest + RIM_SMALL.crest * small) * pale * top,
        ];
      });
    });
    settle(ring, land);
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % count];
      for (let k = 0; k < RIM_ROWS.length - 1; k++) {
        // Not over a pit or the rille.
        if ([a[k], a[k + 1], b[k], b[k + 1]].every(v => Number.isFinite(v[1]))) {
          // Split from corner to corner the way that takes the fewer points.
          const [one, two] = [
            [...drape([a[k], b[k + 1], b[k]], land), ...drape([a[k], a[k + 1], b[k + 1]], land)],
            [...drape([a[k], a[k + 1], b[k]], land), ...drape([a[k + 1], b[k + 1], b[k]], land)],
          ];
          for (const v of two.length < one.length ? two : one) {
            o.push(...v);
          }
        }
      }
    });
  });
};
