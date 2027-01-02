import { clamp } from '../../shared/maths/clamp';
import { LAYOUT, craterOf } from '../../shared/moon';
import { TAU } from '../../shared/physics';
import { ground, raise } from '../../shared/relief';
import { TEX } from '../../shared/types';
import type { World, WorldDef } from '../../shared/world';
import { box, face, lit } from '../moonbase/brick';
import { cross, place, unit } from '../mesh';
import { hash } from '../../shared/maths/hash';
import { C, EARTH, OUT, W, Z } from './constants';
import { noise } from '../../shared/maths/noise';
import { ease } from '../shape/ease';
import { DISH, SHIP, mast } from './props';
import { rifted } from './rift';
import { boulder, pillar, rock, shelf } from './rocks';
import { BOWL } from './data';

/** Whether the arena's floor at y 0, with nothing standing on it, runs under the whole circle, half a metre in from its edge. */
const bare = ({ brushes }: WorldDef, x: number, z: number, r: number) =>
  // No box that stands on the floor within half a metre of the circle.
  !brushes.some(
    b =>
      b.max[1] > 0 &&
      Math.hypot(Math.max(b.min[0] - x, x - b.max[0], 0), Math.max(b.min[2] - z, z - b.max[2], 0)) <
        r + 0.5,
  ) &&
  [0, 1, 2, 3, 4].every(k => {
    const [u, v] = k ? [x + r * Math.cos(k * 1.57), z + r * Math.sin(k * 1.57)] : [x, z];
    return (
      Math.abs(u - C[0]) <= C[0] - 0.5 &&
      Math.abs(v - C[2]) <= C[2] - 0.5 &&
      brushes.some(
        b => b.max[1] == 0 && u > b.min[0] && u < b.max[0] && v > b.min[2] && v < b.max[2],
      )
    );
  });

/**
 * Small craters on the floor, 72 of 1.2 to 5 m wide, where it is level and nothing stands: a shallow bowl
 * darker than the floor and a raised lip, in its stone texture, the slopes' normals steepened
 * so the sun lights one side of the lip and shades the other, and none within 6 m of where a rover
 * is parked. They are not collided with.
 */
export const craters = (o: number[], def: WorldDef) => {
  const N = 12;
  const g = craterOf(def).rift;
  const land = { relief: def.relief && raise(def.relief) } as World;
  /** Whether the relief is level, at 0, under the whole circle: its middle and 16 points round it. */
  const level = (x: number, z: number, r: number) =>
    !def.relief ||
    Array.from({ length: 17 }, (_, k) => (k * TAU) / 16).every(
      (a, k) => ground(land, x + (k ? r * Math.cos(a) : 0), z + (k ? r * Math.sin(a) : 0)) === 0,
    );
  const o0 = craterOf(def).scatter ?? 0;
  for (let k = 0, n = 0; n < 72 && k < 900; k++) {
    const h = (a: number) => hash(k + o0, a, 61);
    const [x, z, r] = [W * h(1), Z * h(2), 0.6 + 2 * h(3) ** 2];
    if (
      !bare(def, x, z, 1.5 * r) ||
      !level(x, z, 1.5 * r) ||
      // Not by the rille's lips: the mounds' sills are there. Nor on the rift's squares.
      Math.abs(z - C[2]) < 24 ||
      [-1, 1].some(a =>
        [-1, 1].some(b =>
          rifted(4 * Math.floor((x + a * 1.5 * r) / 4), 4 * Math.floor((z + b * 1.5 * r) / 4), g),
        ),
      ) ||
      (def.rovers ?? []).some(([a, , b]) => Math.hypot(x - a, z - b) < 6)
    ) {
      continue;
    }
    n++;
    const at = (i: number, j: number) => {
      // A rim that is no ring: each bearing a hash nearer or further, its lip higher or lower.
      const [f0, y0, l] = BOWL[i];
      const [f, y] = [
        f0 * (i && i < 4 ? 0.86 + 0.28 * hash(k, j % N, 67) : 1),
        i === 2 || i === 3 ? y0 * (0.55 + 0.45 * hash(k, j % N, 68)) : y0,
      ];
      const a = (j * TAU) / N;
      const [c, d] = [Math.cos(a), Math.sin(a)];
      const [p, q] = [BOWL[Math.max(i - 1, 0)], BOWL[Math.min(i + 1, BOWL.length - 1)]];
      // The slope along the radius, three times as steep for the light.
      const s = (-3 * (q[1] - p[1])) / ((q[0] - p[0]) * r);
      const m = Math.hypot(s, 1);
      const [u, v] = [x + c * f * r, z + d * f * r];
      return [u, y, v, (s * c) / m, 1 / m, (s * d) / m, u, v, TEX.STONE, l];
    };
    for (let i = 0; i < BOWL.length - 1; i++) {
      for (let j = 0; j < N; j++) {
        const [a, b, c, d] = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
        o.push(...a, ...c, ...b, ...a, ...d, ...c);
      }
    }
  }
};

/** What the large craters add to the ground at a point (rims.ts dressing()): to its tone, and how smooth it is, 0 to 1. */
export type Dressing = (x: number, z: number) => [number, number];
export type Soil = (x: number, z: number) => number[];

/** Grid lines 20 m apart over the lattice, from lo to hi, then outward from both ends over the crater wall: four of 20 m, then 40 m. */
const lines = (lo: number, hi: number) => {
  const out = [0, 20, 40, 60, 80, 120, 160, 200, 240];
  return [
    ...out.map(d => lo - d).reverse(),
    ...Array.from({ length: (hi - lo) / 20 - 1 }, (_, i) => lo + 20 * (i + 1)),
    ...out.map(d => hi + d),
  ];
};

/**
 * The relief's drawn vertex at a point: its height, the normal the light takes and the tone, lighter
 * up the wall and darker down the bowls. Shared by the ground (terrain()) and the bands on the large
 * craters' rims (rims.ts), whose edges must match it to the eye.
 */
export const soil = (def: WorldDef, tone: Dressing) => {
  const r = raise(def.relief!);
  const { bowls } = craterOf(def);
  const y = (x: number, z: number) => {
    const [i, j] = [(x - r.x0) / r.cell, (z - r.z0) / r.cell];
    return i % 1 || j % 1 || i < 0 || j < 0 || i >= r.nx || j >= r.nz
      ? def.relief!.at(x, z)
      : r.h[i + j * r.nx];
  };
  /** What a crater threw out, lighter: rays from its rim to 2.4 times its radius, a few on each, fading out. */
  const rays = (x: number, z: number) =>
    bowls.reduce((t, [bx, bz, br]) => {
      const d = Math.hypot(x - bx, z - bz);
      const q = d / br;
      const ray = noise(5 * ((x - bx) / d) + bx, 5 * ((z - bz) / d) + bz, 19);
      return q > 1.05 && q < 2.4
        ? t + 0.22 * ease((ray - 0.55) * 5) * ease((2.4 - q) / 0.9) * ease((q - 1.05) * 6)
        : t;
    }, 0);
  const seen = new Map<number, number[]>();
  const vert = (x: number, z: number) => {
    const k = x * 4096 + z;
    let v = seen.get(k);
    if (!v) {
      const h = y(x, z);
      // Finer than the lattice carries, drawn only: the normal leans by up to 5 degrees from a hash, so the low sun
      // picks out ripples a body does not feel. Not where the ground is level (a base, a spawn, a pack, the arena's edge):
      // nothing there looks like something to trip on.
      const slopes = [y(x - 4, z) - y(x + 4, z), y(x, z - 4) - y(x, z + 4)];
      const level = h === 0 && slopes[0] === 0 && slopes[1] === 0;
      // The craters' walls, floors and blankets (rims.ts), the floors smoother than the field.
      const [worn, smooth] = tone(x, z);
      const lean = (k: number) =>
        level ? 0 : 1.4 * (1 - 0.7 * smooth) * (hash(x, z, 131 + k) - 0.5);
      const n = unit([slopes[0] + lean(0), 8, slopes[1] + lean(1)]);
      v = [x, h, z, ...n, x, z, TEX.STONE, clamp(1 + h / 60, 0.78, 1.2) + rays(x, z) + worn];
      seen.set(k, v);
    }
    return v;
  };
  return vert;
};

/**
 * The relief, in the floor's stone: inside the bound the lattice's own triangles, each square
 * split as ground() splits it, so what is seen is what is stood on. Past the bound, where nobody
 * goes, the same heights on squares of 20 m and more, a fan each, its sides cut where a finer
 * square is next to it: no gap. Lighter up the wall, darker down the bowls.
 */
export const terrain = (o: number[], def: WorldDef, vert: Soil) => {
  const r = raise(def.relief!);
  const { rift: g } = craterOf(def);
  const [cx, cz, a, b] = r.bound;
  const [xs, zs] = [lines(r.x0, cx + a), lines(r.z0, cz + b)];
  /** The square (i, j) of the grid lines: 0 not drawn (the arena, the plain), 1 a fan, 2 the lattice. */
  const kind = (i: number, j: number) => {
    const [x0, x1, z0, z1] = [xs[i], xs[i + 1], zs[j], zs[j + 1]];
    if (!(x0 < x1 && z0 < z1)) {
      return 0;
    }
    // Its nearest point to the middle, in the ellipse's own measure.
    const k = Math.hypot(
      (Math.min(Math.max(cx, x0), x1) - cx) / a,
      (Math.min(Math.max(cz, z0), z1) - cz) / b,
    );
    return k < 1 ? 2 : k < OUT ? 1 : 0;
  };
  for (let i = 0; i < xs.length - 1; i++) {
    for (let j = 0; j < zs.length - 1; j++) {
      const [x0, x1, z0, z1, k] = [xs[i], xs[i + 1], zs[j], zs[j + 1], kind(i, j)];
      if (k > 1) {
        for (let x = x0; x < x1; x += r.cell) {
          for (let z = z0; z < z1; z += r.cell) {
            // Not the rille, nor the rift round it: rift() draws its ground.
            if (
              (x >= r.hole[0] && x < r.hole[2] && z >= r.hole[1] && z < r.hole[3]) ||
              rifted(x, z, g)
            ) {
              continue;
            }
            const [p, q, s, t] = [
              vert(x, z),
              vert(x + r.cell, z),
              vert(x + r.cell, z + r.cell),
              vert(x, z + r.cell),
            ];
            o.push(...p, ...s, ...q, ...p, ...t, ...s);
          }
        }
      } else if (k) {
        // Round the square, each side in steps of a cell where the lattice is across it.
        const rim: number[][] = [];
        for (const [ax, az, bx, bz, fine] of [
          [x0, z0, x1, z0, kind(i, j - 1)],
          [x1, z0, x1, z1, kind(i + 1, j)],
          [x1, z1, x0, z1, kind(i, j + 1)],
          [x0, z1, x0, z0, kind(i - 1, j)],
        ]) {
          const n = fine > 1 ? 5 : 1;
          for (let m = 0; m < n; m++) {
            rim.push(vert(ax + ((bx - ax) * m) / n, az + ((bz - az) * m) / n));
          }
        }
        const mid = vert((x0 + x1) / 2, (z0 + z1) / 2);
        rim.forEach((p, m) => o.push(...mid, ...rim[(m + 1) % rim.length], ...p));
      }
    }
  }
};

/**
 * Red's side of the rille, past what the rift draws (moonscape/rift.ts, both sides): the stones and
 * the pylons, a rock pillar round each box down into the dark; the bottom, a seam that glows far
 * down, rubble.
 */
export const ravine = (o: number[], def: WorldDef) => {
  const { pillars, rift } = craterOf(def);
  // The east stones on this side: a rock pillar round each box, down into the dark; a generated
  // field's rock shelves past the lips, a block from the ground (its lowest under the box) up.
  const at = def.relief?.at ?? (() => 0);
  pillars.forEach(([x0, z0, x1, z1, y], i) => {
    if (z0 >= 148) {
      const g = Math.min(...[x0, x1].flatMap(x => [z0, z1].map(z => at(x, z))));
      shelf(o, x0, z0, x1, z1, y, g, i + 400);
    } else if (z0 > 140) {
      pillar(o, x0, z0, x1, z1, y, i + 400);
    }
  });
  // The pylons: a rock head (lod 1, a big pebble) on a shaft of basalt into the dark, a box's four sides.
  rift.spec.pylons.forEach(([x, z, h, y], i) => {
    const [x0, z0, x1, z1] = [x - h, 140 + z - h, x + h, 140 + z + h];
    boulder(o, [[x0, y - 3, z0, x1, y, z1]], y - 2.6, i + 420, 1, 0.9);
    box(o, [x0, -30, z0], [x1, y - 2.6, z1], [0.05, 0.05, 0.055], 12);
  });
  // The bottom, black, 30 m down; a seam of light in it along the middle; rubble.
  face(
    o,
    [
      [-2, -30, 140],
      [162, -30, 140],
      [162, -30, 158],
      [-2, -30, 158],
    ],
    [0.012, 0.012, 0.015],
  );
  for (let i = 0; i < 9; i++) {
    const x = 6 + 17 * i + 8 * hash(i, 1, 77);
    lit(o, 0.1, () =>
      face(
        o,
        [
          [x, -29.9, 140],
          [x + 9 + 6 * hash(i, 2, 77), -29.9, 140],
          [x + 5, -29.9, 140.25 + 0.3 * hash(i, 3, 77)],
        ],
        [0.2, 0.55, 1],
      ),
    );
    const r = 1.5 + 2.5 * hash(i, 4, 77);
    rock(o, [x, -29.6, 142.5 + 5 * hash(i, 5, 77)], [r, 0.7 * r, r], i + 200, 0.25, false);
  }
};

/** What stands on the relief, on the map's LAYOUT: the boulder field, the dishes on their hill, an orange lamp each side of a ramp's lip, the wrecked lander in the Bowl, and boulders up the crater wall past the bound. */
export const sites = (o: number[], def: WorldDef) => {
  const { at } = def.relief!;
  // The dishes look at the Earth.
  const side = unit(cross([0, 1, 0], EARTH));
  const frame = [side, cross(EARTH, side), EARTH];
  for (const [x, z] of LAYOUT.dishes) {
    mast(o, x, z, at(x, z), 6, [1, 0.25, 0.15]);
    place(o, DISH, [x, at(x, z) + 5.2, z], frame, [0, 0, -0.9], 1);
  }
  for (const [x, z, ax, az] of LAYOUT.ramps) {
    for (const c of [-8, 8]) {
      mast(o, x + c * az, z - c * ax, at(x + c * az, z - c * ax), 2.2, [1, 0.45, 0.1]);
    }
  }
  // The lander: its hull nose down in the regolith, a torn fin, a beacon still lit.
  const [x, z] = LAYOUT.wreck;
  const h = at(x, z);
  const nose = unit([0.8, -0.35, 0.5]);
  const wing = unit(cross([0, 1, 0], nose));
  place(
    o,
    SHIP,
    [x - 3, h + 3.1, z - 2],
    [wing, cross(nose, wing), nose],
    [0, 0, 0],
    [1.6, 1.4, 0.55],
    [0.6, 0.6, 0.62],
  );
  face(
    o,
    [
      [x + 3, h, z + 4],
      [x + 6.5, h + 0.2, z + 5],
      [x + 4, h + 2.6, z + 5.5],
    ],
    [0.7, 0.3, 0.14],
  );
  mast(o, x - 3.4, z + 2.6, h, 3.5, [1, 0.12, 0.08]);
};
