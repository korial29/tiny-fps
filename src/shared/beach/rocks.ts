// Landfall's headland and palms (docs/BEACH.md): the rocks, their form and the boxes they collide
// with, and the first row of trunks.
import { PLAYER_H } from '../constants/core';
import { fitted, rockMid } from '../moon/rocks';
import { hash } from '../maths/hash';
import { noise } from '../maths/noise';
import { MID, ZED, type V3 } from './constants';
import { EDGE, FOREST, FRAME } from './frame';
import { walked } from './ground';

/**
 * Red's headland: each rock's x, z, radius, height and seed, a form of blockOf(). Blue's are their
 * twins. The map makes them solid and the scenery draws them, both from this list. Low and
 * scattered on the sand behind the camp, open sand between them, and along the waterline none: the
 * strand runs on past the headland's wall (EDGE.cape), which stands on open sand there, to rocks
 * in the sea that are only drawn. Bigger toward the trees, where the headland's mass begins.
 */
export const ROCKS = [
  // Out on the sand, low.
  [38, 237, 3.5, 2.6, 1],
  [57, 242, 3, 2.2, 2],
  [47, 251, 4, 3, 3],
  [66, 254, 4.5, 3.6, 4],
  [78, 241, 4, 3.4, 5],
  [33, 256, 2.8, 1.8, 6],
  // Toward the trees, bigger: the foot of the mass.
  [87, 250, 5.5, 5, 7],
  [97, 243, 6, 6.5, 8],
  [100, 256, 7.5, 9, 9],
  [89, 262, 7, 7, 10],
];

/**
 * The form of a block of granite of radius R and height H from a seed, as rockOf() in moon.ts: how
 * far it reaches from its middle (rockMid() over the ground) along a unit vector. A rounded box
 * (superellipsoids of the powers 4 and 8 blended: flat faces, rounded edges), turned and stretched by the seed, split
 * by two planes (a corner or a side sheared off, the edge softened), its faces dented by a low
 * noise. Under its middle it goes straight down, as wide as at its middle, to under the ground.
 * Only + - * /, Math.sqrt and the hash: the map's boxes come from it on every side.
 */
export const blockOf = (s: number, R: number, H: number) => {
  const h = (k: number) => hash(s, k, 151);
  // A turn about y with no Math.cos: the point of a circle by its rational parameter.
  const t = 2 * h(1) - 1;
  const [cx, sx] = [(1 - t * t) / (1 + t * t), (2 * t) / (1 + t * t)];
  const c = H - rockMid(H);
  const [a, b] = [R * (0.85 + 0.3 * h(2)), R * (0.6 + 0.3 * h(3))];
  const deep = rockMid(H) + 0.7 * H;
  /** The split planes: a unit normal and how far out of the middle along it, of what the box reaches there. */
  const cuts = [4, 8].map(k => {
    const [nx, ny, nz] = [2 * h(k) - 1, 0.35 * h(k + 1), 2 * h(k + 2) - 1];
    const l = Math.sqrt(nx * nx + ny * ny + nz * nz);
    return [nx / l, ny / l, nz / l, 0.7 + 0.2 * h(k + 3)];
  });
  const box = (u: V3): number => {
    const x = (u[0] * cx + u[2] * sx) / a;
    const z = (u[2] * cx - u[0] * sx) / b;
    const y = u[1] / c;
    const [x4, y4, z4] = [x * x * x * x, y * y * y * y, z * z * z * z];
    // A quarter of the power 4, three of 8: flat faces, the edges rounded but not soft.
    const p4 = Math.sqrt(Math.sqrt(x4 + y4 + z4));
    const p8 = Math.sqrt(Math.sqrt(Math.sqrt(x4 * x4 + y4 * y4 + z4 * z4)));
    return 0.25 / p4 + 0.75 / p8;
  };
  const reach = (u: V3): number => {
    if (u[1] < 0) {
      const l = Math.sqrt(u[0] * u[0] + u[2] * u[2]);
      return l < 1e-6 ? deep : Math.min(reach([u[0] / l, 0, u[2] / l]) / l, deep / -u[1]);
    }
    let r = box(u);
    for (const [nx, ny, nz, k] of cuts) {
      const d = u[0] * nx + u[1] * ny + u[2] * nz;
      if (d > 1e-3) {
        // Where the plane is, softened over 0.2 m: min(r, p) less a round fillet.
        const p = (k * box([nx, ny, nz])) / d;
        const w = Math.max(0.2 - Math.abs(r - p), 0) / 0.2;
        r = Math.min(r, p) - 0.05 * w * w;
      }
    }
    return r * (0.95 + 0.08 * noise(1.3 * u[0] + s, 1.3 * u[2] + 1.1 * u[1], s + 3));
  };
  return { reach };
};

/**
 * Red's first row of palms, the trunks a runner can touch: each x, z and radius at the foot. The
 * map makes them solid and the scenery draws a palm on each; the forest behind is drawn only.
 * The first stands clear of the nose's flank; the forest's path opens between two of them.
 */
export const TRUNKS = Array.from({ length: 28 }, (_, i) => [
  FRAME.trees + 3 * hash(i, 1, 7),
  // 9.05: the first a body clear of the nose's fairing (z to MID + 8.5), where it stood 0.88 m
  // off, a slot narrower than 2 PLAYER_R + 0.1 (map report, 2026-12-17).
  MID + 9.05 + 4 * i + 2 * hash(i, 2, 7),
  0.22 + 0.1 * hash(i, 3, 7),
]).filter(([, z, r]) => {
  // None in the mouth of the path into the forest (FOREST): it opens between two of them.
  const [, z0, , z1] = FOREST.path[0];
  return z + r + 0.6 < z0 || z - r - 0.6 > z1;
});

/**
 * The boxes a headland rock collides with, x0, y0, z0, x1, y1, z1. Up to a body's height over the
 * highest ground round it, moon.ts fitted() round blockOf(): a body is stopped where the rock is
 * drawn, within 0.16 m. Strips across x up to 3 m wide there, each as long as its narrowest point,
 * let a body 1 to 3 m into the rock (the user, 2026-12-11: "on passe souvent dedans"). Over it,
 * where a body only meets the rock climbing it, layers `tall` high, each cut across x in strips
 * `wide` wide inside what blockOf() draws: fitted() all the way up doubled the bots' mesh. Those
 * wholly behind `back` are left out and the rest cut there: the headland's wall closes the beach.
 * `on` is the ground it stands on: the hand-made map's, or a generated one's (gen/beach/).
 */
export const massed = (
  x: number,
  z: number,
  R: number,
  H: number,
  s: number,
  back: number,
  on: (x: number, z: number) => number = walked,
): number[][] => {
  const rock = blockOf(s, R, H);
  const { reach } = rock;
  const g = on(x, z);
  const mid = g + rockMid(H);
  const top = mid + reach([0, 1, 0]) - 0.1;
  // The ground round it: a body meets the rock from the lowest of it to its height over the highest.
  const span = [-3, -2, -1, 0, 1, 2, 3].map(k => 0.4 * R * k);
  const round = span.flatMap(u => span.map(v => on(x + u, z + v)));
  // Not under the rock itself, which goes on down under its middle's ground.
  const lo = Math.max(Math.min(...round), g - 0.55 * H);
  const band = Math.max(...round) + PLAYER_H;
  // A rock little higher than the band is fitted to its top.
  const cap = top - band < 0.6 ? Infinity : band + 0.2;
  const out = fitted(rock, R, lo - mid, band - mid, lo - 0.5 - mid, cap - mid).map(
    ([x0, y0, z0, x1, y1, z1]) => [x + x0, mid + y0, z + z0, x + x1, mid + y1, z + z1],
  );
  const inside = (dx: number, dy: number, dz: number) => {
    const l = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    return l <= reach([dx / l, dy / l, dz / l]);
  };
  /**
   * The rock's extent along z at (x, y) round its middle: where it starts and ends, or nothing
   * where the line misses it abreast of its middle (a lobe further along is left out: inside).
   */
  const cut = (dx: number, dy: number): [number, number] | undefined => {
    if (!inside(dx, dy, 0)) {
      return undefined;
    }
    const edge = (way: number) => {
      let [a, b] = [0, 1.6 * R];
      for (let k = 0; k < 9; k++) {
        const m = (a + b) / 2;
        if (inside(dx, dy, way * m)) {
          a = m;
        } else {
          b = m;
        }
      }
      return way * a;
    };
    return [edge(-1), edge(1)];
  };
  // Finer across a boulder that stands out on the sand; coarser in the headland's mass.
  const [wide, tall] = [R < 5 ? 1 : R < 8 ? 2 : 3, H < 5 ? 1 : H < 12 ? 2 : 3];
  for (let y0 = cap; y0 < top - 0.3; y0 += tall) {
    const y1 = Math.min(y0 + tall, top);
    for (let x0 = -1.5 * R; x0 < 1.5 * R; x0 += wide) {
      const cuts = [0.1, 0.5, 0.9].flatMap(u => [y0, y1].map(y => cut(x0 + wide * u, y - mid)));
      if (cuts.every(c => c)) {
        const z0 = z + Math.max(...cuts.map(c => c![0]));
        const z1 = z + Math.min(...cuts.map(c => c![1]));
        if (z1 - z0 > 0.4) {
          out.push([x + x0, y0, z0, x + x0 + wide, y1, z1]);
        }
      }
    }
  }
  return out
    .filter(p => p[2] < back - 0.05)
    .map(p => [p[0], p[1], p[2], p[3], p[4], Math.min(p[5], back)]);
};
/** Red's headland: each rock where it stands (x, the ground's height, z), its radius, height and seed, and the boxes it collides with. */
export const CRAGS = ROCKS.map(([x, z, R, H, s]) => ({
  at: [x, walked(x, z), z],
  R,
  H,
  s,
  parts: massed(x, z, R, H, s, ZED - EDGE.cape),
}));
