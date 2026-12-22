// The cover on the landing's beach (docs/ASSAULT.md "Cover on the beach"): five staggered rows from
// the water to the seawall, 9 to 16 m apart along z, lanes left open, so that a runner sprints or
// slides from one to the next. Steel obstacles on the hedgehogs' boxes (drawn as wedge barriers
// since 2026-12-21, client/beachhead/hedgehog.ts), sandbag arcs three bags high (hide crouched behind them), rounded rocks; and the shell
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

/** The rows of cover across x. */
export const ROWS = [33, 42, 51, 60, 66];

/** Hedgehogs, x, z and the yaw of their first beam. */
export const HEDGEHOGS: [number, number, number][] = [
  [33, 6, 0.3],
  [33, 29, 1.1],
  [33, 53, 0.6],
  [33, 76, 2.2],
  [33, 97, 1.6],
  [42, 23, 0.9],
  [42, 58, 2.6],
  [42, 82, 0.2],
  [42, 116, 1.4],
  [51, 5, 1.9],
  [51, 45, 0.5],
  [51, 81, 1.2],
  [51, 104, 2.9],
  [60, 24, 0.7],
  [60, 62, 1.8],
  [60, 88, 0.4],
  [66, 42, 2.4],
  [66, 80, 1.0],
];

/**
 * Sandbag arcs, x and z of their crown (the middle of the bags' line) and its slant: the crown faces
 * +x (the hill), turned toward +z by `slant` metres a metre. A runner crouches in the hollow behind
 * it, on the sea's side.
 */
export const ARCS: [number, number, number][] = [
  [33, 17, 0],
  [33, 64, 0.1],
  [33, 111, -0.12],
  [42, 11, 0.07],
  [42, 70, -0.05],
  [42, 96, 0.15],
  [51, 30, -0.09],
  [51, 57, 0.07],
  [51, 93, 0],
  [60, 10, 0.12],
  [60, 48, -0.03],
  [60, 76, 0.05],
  [60, 112, -0.11],
  [66, 28, 0],
  [66, 50, 0.07],
  [66, 90, -0.05],
  // The middle band's (see BOULDERS).
  [47, 33, 0.1],
  [47, 110, -0.08],
  [56, 70, 0.04],
];

/** Rounded rocks on the sand: x, z, radius, height and seed (beach/rocks.ts blockOf()'s form). */
export const BOULDERS: number[][] = [
  [33, 41, 1.9, 1.6, 401],
  [33, 88, 1.7, 1.5, 402],
  [42, 36, 2.2, 1.8, 403],
  [42, 104, 1.8, 1.4, 404],
  [51, 14, 2, 1.7, 405],
  [51, 70, 1.8, 1.6, 406],
  [51, 116, 2.2, 1.9, 407],
  [60, 36, 1.9, 1.5, 408],
  [60, 105, 2.1, 1.8, 409],
  [66, 6, 2.2, 1.9, 410],
  [66, 68, 1.9, 1.6, 411],
  [66, 110, 2, 1.7, 412],
  // Shoulder-high in the middle band, between the rows (the main session, 2026-12-19: cover within
  // about 10 m of a runner all the way up, and seen as such from standing height), off the lanes.
  [46, 50, 2.4, 2.2, 413],
  [47, 67, 2.3, 2.1, 414],
  [46, 86, 2.4, 2.2, 415],
  [56, 18, 2.2, 2, 416],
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
  ...ARCS.flatMap(a => bagBoxes(arcLine(a, arcSteps()), BAG.courses * BAG.course)),
  ...BOULDERS.flatMap(([x, z, R, H, s]) =>
    massed(x, z, R, H, s, Infinity, gy).map(([x0, y0, z0, x1, y1, z1]) =>
      ghost(box(x0, y0, z0, x1, y1, z1, STONE)),
    ),
  ),
];
