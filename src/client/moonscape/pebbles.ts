import { FLATS, LAYOUT, LIP, STRIPS } from '../../shared/moon';
import { TAU } from '../../shared/physics';
import { raise } from '../../shared/relief';
import type { WorldDef } from '../../shared/world';
import type { Vec3 } from '../mesh';
import { stone } from '../stone';
import { hash } from '../../shared/maths/hash';
import { Z } from './constants';
import { noise } from './noise';

/**
 * A cap of a sphere as triangles of unit vectors: its top, rings of n points at the elevations
 * given (the sines), the last under the ground. A pebble shows no more of itself.
 */
const cap = (n: number, rings: number[]): Vec3[][] => {
  const at = (k: number, i: number): Vec3 => {
    const [y, a] = [rings[k], (TAU * (i + 0.5 * k)) / n];
    return [Math.sqrt(1 - y * y) * Math.cos(a), y, Math.sqrt(1 - y * y) * Math.sin(a)];
  };
  const out: Vec3[][] = [];
  for (let i = 0; i < n; i++) {
    out.push([[0, 1, 0], at(0, i + 1), at(0, i)]);
    for (let k = 0; k + 1 < rings.length; k++) {
      out.push(
        [at(k, i), at(k, i + 1), at(k + 1, i)],
        [at(k + 1, i), at(k, i + 1), at(k + 1, i + 1)],
      );
    }
  }
  return out;
};
/** The pebbles' meshes by size: 6, 15 and 45 triangles. */
const CAPS = [cap(6, [-0.35]), cap(5, [0.45, -0.35]), cap(9, [0.62, 0.1, -0.35])];
/** The pebbles' three sizes, metres across: the largest is under a step's height, a body walks through any of them. */
export const PEBBLES = [0.08, 0.2, 0.45];
/**
 * Where the pebbles lie, red's half then blue's, its mirror: x, the ground's height, z, the
 * size (an index into PEBBLES) and a seed. No rock stands on the moon's floor any more: where the
 * boulders stood (LAYOUT.sites) pebbles lie thickest, a cluster each; more on the crest of each
 * crater and thrown out round it, along the rille's rim, in loose trails across the floor and in
 * patches where a noise is high. None within 2.5 m of a base, a rover's place, a landing pad, a
 * pack or a spawn (FLATS), none on the strips of the measured jumps (STRIPS), none in a pit's
 * square nor where there is no ground. Six in ten are of the smallest size, a third of the
 * middle one, one in twenty of the largest.
 */
export const strewn = (def: WorldDef): number[][] => {
  const r = raise(def.relief!);
  const [cx, cz, ba, bb] = r.bound;
  /** The ground as ground() in relief.ts reads the lattice; NaN in the rille, in a notch or a breach of its lips. */
  const floor = (x: number, z: number) => {
    if (
      (x > r.hole[0] - 0.3 && x < r.hole[2] + 0.3 && z > r.hole[1] - 0.3 && z < r.hole[3] + 0.3) ||
      r.pits.some(q => x >= q[0] - 0.3 && x <= q[2] + 0.3 && z >= q[1] - 0.3 && z <= q[3] + 0.3)
    ) {
      return NaN;
    }
    const [u, v] = [(x - r.x0) / r.cell, (z - r.z0) / r.cell];
    const [i, j] = [Math.floor(u), Math.floor(v)];
    const [fu, fv] = [u - i, v - j];
    const n = i + j * r.nx;
    const [a, b, c, d] = [r.h[n], r.h[n + 1], r.h[n + r.nx], r.h[n + r.nx + 1]];
    return fu >= fv ? a + (b - a) * fu + (d - b) * fv : a + (c - a) * fv + (d - c) * fu;
  };
  const kept = (x: number, z: number) => {
    const zc = z - Z / 2;
    const off = ([x0, z0, x1, z1]: number[]) =>
      Math.hypot(Math.max(x0 - x, x - x1, 0), Math.max(z0 - zc, zc - z1, 0));
    return (
      zc > 0.3 &&
      Math.hypot((x - cx) / ba, (z - cz) / bb) < 0.97 &&
      !FLATS.some(f => off(f) < 2.5) &&
      !STRIPS.some(f => off(f) < 1) &&
      // Nor in a boulder: it reaches 1.3 times its radius at most.
      !LAYOUT.crags.some(c => Math.hypot(x - c.at[0], z - c.at[2]) < 1.3 * c.R) &&
      // Nor on a jump ramp's lamps or the dishes' feet: nothing to see there.
      Number.isFinite(floor(x, z))
    );
  };
  const out: number[][] = [];
  const put = (x: number, z: number, s: number, big = 1) => {
    if (kept(x, z)) {
      const t = hash(s, 3, 211);
      out.push([x, floor(x, z), z, t < 0.62 ? 0 : t < 0.945 + 0.055 * (1 - big) ? 1 : 2, s]);
    }
  };
  // A cluster where each boulder stood: thick at its middle, thinning to twice its radius.
  LAYOUT.sites.forEach(([x, z, R], i) => {
    for (let k = 0; k < Math.round(8 + 5 * R); k++) {
      const h = (j: number) => hash(i, 5 * k + j, 201);
      const d = R * (0.1 + 1.7 * h(1) * h(1));
      put(x + d * Math.cos(TAU * h(2)), z + d * Math.sin(TAU * h(2)), 1000 * i + k);
    }
  });
  // A ring at each boulder's foot: what broke off it, thick against it, thinning to twice its radius.
  LAYOUT.crags.forEach(({ at: [x, , z], R }, i) => {
    for (let k = 0; k < Math.round(8 + 5 * R); k++) {
      const h = (j: number) => hash(i, 5 * k + j, 215);
      const d = R * (1.32 + 0.75 * h(1) * h(1));
      put(x + d * Math.cos(TAU * h(2)), z + d * Math.sin(TAU * h(2)), 500000 + 1000 * i + k);
    }
  });
  // On each crater's crest and thrown out round it, to 2.4 times its radius.
  LAYOUT.bowls.forEach(([x, z, R], i) => {
    for (let k = 0; z >= Z / 2 && k < Math.round(1.1 * R); k++) {
      const h = (j: number) => hash(i, 5 * k + j, 203);
      const q = k % 5 < 2 ? 0.94 + 0.16 * h(1) : 1.15 + 1.25 * h(1) * h(1);
      put(
        x + q * R * Math.cos(TAU * h(2)),
        z + q * R * Math.sin(TAU * h(2)),
        100000 + 1000 * i + k,
      );
    }
  });
  // Along the rille's rim, within 3 m of the lip: its broken edge.
  for (let k = 0; k < 60; k++) {
    const h = (j: number) => hash(k, j, 205);
    const x = 1 + 158 * h(1);
    const lip = LIP[Math.floor(x)];
    put(x, Z / 2 + 8 + Math.max(lip, 0) + 0.5 + 2.5 * h(2) * h(2), 200000 + k, 0.5);
  }
  // Loose trails: a line of them, a pace or two apart, wandering.
  for (let i = 0; i < 18; i++) {
    const h = (j: number) => hash(i, j, 207);
    let [x, z, a] = [cx + ba * (1.8 * h(1) - 0.9), Z / 2 + 4 + (bb - 8) * h(2), TAU * h(3)];
    for (let k = 0; k < 10 + 12 * h(4); k++) {
      a += 0.5 * (hash(i, 10 + k, 208) - 0.5);
      [x, z] = [
        x + (1 + 1.4 * hash(i, 40 + k, 208)) * Math.cos(a),
        z + (1 + 1.4 * hash(i, 40 + k, 208)) * Math.sin(a),
      ];
      put(
        x + 0.8 * (hash(i, 70 + k, 208) - 0.5),
        z + 0.8 * (hash(i, 100 + k, 208) - 0.5),
        300000 + 100 * i + k,
        0.6,
      );
    }
  }
  // Patches, where a noise 20 m to a wave is high: no even sprinkle.
  for (let k = 0; k < 520; k++) {
    const h = (j: number) => hash(k, j, 209);
    const [x, z] = [cx + ba * (2 * h(1) - 1), Z / 2 + bb * h(2)];
    if (noise(x / 20, z / 20, 77) > 0.62 || h(3) < 0.04) {
      put(x, z, 400000 + k, 0.7);
    }
  }
  // Blue's: the same across the centre line, each on its own ground (the lattice's triangles are not split as in a mirror).
  return [...out, ...out.map(([x, , z, size, s]) => [x, floor(x, Z - z), Z - z, size, s])];
};
/**
 * The pebbles, drawn: each a rounded stone like the old rocks in small (stone()), an ellipsoid of
 * its size across turned and squashed by its seed, a little lumpy, two fifths of it under the
 * ground, darker than the regolith and darker still at its foot. 6, 15 and 45 triangles by size:
 * the cap of it that shows. Nothing collides with them.
 */
export const pebbles = (o: number[], def: WorldDef) => {
  for (const [x, g, z, size, s] of strewn(def)) {
    const h = (k: number) => hash(s, k, 213);
    const wide = PEBBLES[size] * (0.88 + 0.24 * h(1));
    const [a, b, tall] = [wide / 2, (wide / 2) * (0.65 + 0.35 * h(2)), wide * (0.5 + 0.3 * h(3))];
    const [c, n] = [Math.cos(TAU * h(4)), Math.sin(TAU * h(4))];
    const mid = g + 0.1 * tall;
    stone(
      o,
      CAPS[size],
      u => {
        const [p, q] = [u[0] * c + u[2] * n, u[2] * c - u[0] * n];
        const t =
          (0.9 + 0.2 * noise(1.3 * u[0] + s, 1.3 * u[2] + u[1], s % 97)) /
          Math.hypot(p / a, (2 * u[1]) / tall, q / b);
        return [x + u[0] * t, mid + u[1] * t, z + u[2] * t];
      },
      g,
      mid + tall / 2,
      s,
      0.5 + 0.25 * h(5),
    );
  }
};
