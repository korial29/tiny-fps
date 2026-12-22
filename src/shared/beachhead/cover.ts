// The cover on the landing's beach (docs/ASSAULT.md "Cover on the beach"), uneven on purpose (the user,
// 2026-12-22: "the beach must be the main challenge of the map"): a tight belt by the water (x -14 to
// 3), 15 m of open sand, the bank of shingle (ground.ts BANK) and what stands along it, 18 m of open
// sand, clusters (x 42 to 47), then a few last pieces before the seawall. Steel obstacles on the hedgehogs' boxes (drawn as wedge barriers
// since 2026-12-21, client/beachhead/hedgehog.ts), concrete barriers on arcs (ARC_HIGH: hide crouched behind them), rounded rocks; and the shell
// holes, hollows of the relief (ground.ts HOLES). The drawn shapes are round (the user, 2026-12-19:
// no cubes or boxes on this map); each stands on ghost boxes it is collided with. No DOM, no Node API.
import { STONE, METAL } from '../beach/constants';
import { box, ghost } from '../beach/boxes';
import { massed } from '../beach/rocks';
import type { Brush } from '../world';
import { gy } from './ground';

/** A hedgehog's beams' length, their width, and the box a body meets round its middle (half sizes). */
export const HEDGEHOG = { beam: 2.4, wide: 0.22, half: 0.55, high: 1.35 };
/**
 * A sandbag arc: bags `bag` long, `deep` across and `course` high, `courses` courses; the arc's
 * radius by default, and the tangent of a quarter of how far it turns (0.5: about 106°). The boxes
 * a body meets are `step` apart along it.
 */
export const BAG = { bag: 0.62, deep: 0.36, course: 0.3, courses: 3, r: 2.4, half: 0.5, step: 0.5 };
/**
 * How high the beach's arcs stand, metres: concrete barriers (the user, 2026-12-22: "make the concrete
 * protections a little higher, one is easily hit behind them, even crouched"). It was BAG's three
 * courses, 0.9 m, a crouched body's height: the guns fire down from y 31, so that from the bank on
 * they hit his shoulders over it. At 1.4 the four guns miss a crouched body against it with 0.15 m to
 * spare, and a standing one's head shows (cover.test.ts); a runner jumps and climbs over it.
 */
export const ARC_HIGH = 1.4;

/** Hedgehogs, x, z and the yaw of their first beam. */
export const HEDGEHOGS: [number, number, number][] = [
  // By the water.
  [-13, 9, 0.3],
  [-12, 38, 1.1],
  [-13, 53, 0.6],
  [-12, 82, 2.2],
  [-13, 112, 1.6],
  [-6, 15, 0.9],
  [-5, 51, 2.6],
  [-7, 71, 0.2],
  [-6, 91, 1.4],
  [2, 28, 0.5],
  // In the bank's gaps.
  [22, 22, 0.7],
  [23, 97, 1.8],
  // The clusters.
  [44, 9, 0.4],
  [42, 49, 2.4],
  [46, 73, 1],
  [43, 106, 1.7],
  // The last ones.
  [57, 36, 2.1],
  [58, 98, 0.8],
];

/**
 * Sandbag arcs, x and z of their crown (the middle of the bags' line) and its slant: the crown faces
 * +x (the hill), turned toward +z by `slant` metres a metre. A runner crouches in the hollow behind
 * it, on the sea's side.
 */
export const ARCS: [number, number, number][] = [
  [-13, 23, 0.05],
  [-12, 67, -0.05],
  [-13, 97, 0.1],
  [-6, 31, -0.09],
  [-6, 80, 0.07],
  [1, 14, 0.1],
  [2, 47, -0.05],
  [1, 77, 0.05],
  [2, 110, -0.1],
  // The middle gap of the bank, and on the guns' side of it.
  [21, 59, 0],
  [29, 41, 0.08],
  // The clusters.
  [42, 13, 0.07],
  [44, 33, -0.09],
  [43, 58, 0.04],
  [45, 85, 0.05],
  [42, 101, -0.11],
  // The last ones.
  [58, 14, 0],
  [59, 56, 0.07],
  [57, 82, -0.05],
];

/** Rounded rocks on the sand: x, z, radius, height and seed (beach/rocks.ts blockOf()'s form). */
export const BOULDERS: number[][] = [
  [-7, 4, 1.9, 1.6, 401],
  [-5, 61, 2, 2, 402],
  [-6, 110, 2.1, 1.8, 403],
  [2, 37, 2.2, 2.2, 404],
  [1, 87, 2.1, 2.2, 405],
  // Tall enough to hide a crouched man from the nests too (2026-12-22), one a lane at least.
  [1, 6, 2, 2, 417],
  [2, 64, 2.2, 2.2, 418],
  [2, 98, 2.1, 2.2, 419],
  // Along the bank: the tallest of the beach, a man stands behind them.
  [18, 9, 2.4, 2.4, 406],
  [17, 74, 2.2, 2.2, 407],
  [27, 112, 2.3, 2.1, 408],
  // Either side of the bank, where the middle and the north lanes had next to nowhere to crouch out of
  // all four guns' sight (2026-12-22): no more than 18 m between two such places, up any lane.
  [20.5, 52, 1.9, 1.95, 420],
  [30, 65, 2, 1.95, 421],
  [19.5, 104, 1.9, 1.95, 422],
  [30, 97, 1.9, 1.95, 423],
  [28, 15, 2.1, 2.1, 425],
  // The clusters.
  [46, 18, 2.4, 2.2, 409],
  [46, 63, 2.3, 2.1, 410],
  [43, 90, 2.2, 1.9, 411],
  [45, 114, 2, 1.7, 412],
  [41, 37, 1.8, 1.5, 413],
  // The last ones.
  [58, 25, 2.2, 2, 414],
  [57, 68, 1.9, 1.6, 415],
  [58, 109, 2.1, 1.9, 416],
];

/**
 * The points of an arc's bags' line, x and z, `n` + 1 from one end to the other, radius `r`. With
 * no Math.sin nor Math.cos (host and clients build the same boxes): each point by the rational
 * parameter of its half angle, from -BAG.half to BAG.half.
 */
export const arcLine = ([x, z, slant]: number[], n: number, r = BAG.r): [number, number][] => {
  const l = Math.sqrt(1 + slant * slant);
  const [dx, dz] = [1 / l, slant / l];
  const [cx, cz] = [x - dx * r, z - dz * r];
  return Array.from({ length: n + 1 }, (_, k) => {
    const t = BAG.half * (2 * (k / n) - 1);
    const [c, s] = [(1 - t * t) / (1 + t * t), (2 * t) / (1 + t * t)];
    return [cx + r * (c * dx - s * dz), cz + r * (c * dz + s * dx)];
  });
};

/** The ghost boxes a sandbag line meets, `step` apart along its points, `h` high over the ground. */
export const bagBoxes = (line: [number, number][], h: number, tex = STONE): Brush[] => {
  const half = BAG.deep / 2 + 0.06;
  return line.map(([x, z]) => {
    const g = gy(x, z);
    return ghost(box(x - half, g - 0.4, z - half, x + half, g + h, z + half, tex));
  });
};

/** The steps along an arc that keep its boxes BAG.step apart (2 atan(BAG.half) is about its turn). */
export const arcSteps = (r = BAG.r) => Math.ceil((r * 2 * BAG.half * 1.85) / BAG.step);

/** Every box the beach's cover is collided with. */
export const COVER: Brush[] = [
  ...HEDGEHOGS.map(([x, z]) => {
    const { half, high } = HEDGEHOG;
    const g = gy(x, z);
    return ghost(box(x - half, g - 0.3, z - half, x + half, g + high, z + half, METAL));
  }),
  ...ARCS.flatMap(a => bagBoxes(arcLine(a, arcSteps()), ARC_HIGH)),
  ...BOULDERS.flatMap(([x, z, R, H, s]) =>
    massed(x, z, R, H, s, Infinity, gy).map(([x0, y0, z0, x1, y1, z1]) =>
      ghost(box(x0, y0, z0, x1, y1, z1, STONE)),
    ),
  ),
];
