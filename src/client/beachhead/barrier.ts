// The landing's field fortifications (the user, 2026-12-21: "modernise the scenery, it looks very
// WWII, notably the stacked sandbags"): where the sandbags were, along the same lines and over the
// same ghost boxes (shared/beachhead/ cover.ts bagBoxes()), two kinds of modern barrier.
// - Precast concrete barriers on the beach's arcs: segments of a safety-shape profile (a plumb toe,
//   a steep lower face, a near-plumb upper one, a rounded crown), chamfered ends, a small gap
//   between each, an armoured steel cap along the crown.
// - Earth-filled gabion cells (wire-mesh baskets lined with geotextile) on the trench's rims and
//   round the command post: rounded cells side by side, their tops of earth, a steel post at
//   each joint.
import { hash } from '../../shared/maths/hash';
import type { Vec3 } from '../mesh';
import { section, skin, type Paint } from '../shape/sweep';
import { BARRIER, CONCRETE, GABION } from './data';
import { walk } from './line';
import { concrete, flat } from './paint';
import { WEAR } from './trench/data';
import { mudLayer } from './trench/mud';

type Ground = (x: number, z: number) => number;

/** A ring of the profile `prof` (across, up), at `c` on the line, X across it; `k` scales it across. */
const ring = (c: Vec3, X: Vec3, prof: [number, number][], k = 1, dy = 0): Vec3[] =>
  prof.map(([u, y]) => [c[0] + X[0] * u * k, c[1] + y + dy, c[2] + X[2] * u * k]);

/** The safety-shape profile `high` m high, from its right toe round over the crown to its left toe. */
const profile = (high: number): [number, number][] => {
  const right = BARRIER.profile.map(([u, y]): [number, number] => [u, y < 0 ? y : y * high]);
  return [...right, ...right.map(([u, y]): [number, number] => [-u, y]).reverse()];
};

/**
 * Concrete barriers along the line through `pts`, `high` m high on the ground `gy`, seeded by `s`:
 * as many segments of about BARRIER.long as fit, each straight along its chord.
 */
export const jersey = (
  o: number[],
  pts: [number, number][],
  high: number,
  gy: Ground,
  s: number,
) => {
  const { total, point } = walk(pts);
  const n = Math.max(1, Math.round(total / BARRIER.long));
  const step = total / n;
  const prof = profile(high);
  const cap = BARRIER.cap;
  for (let k = 0; k < n; k++) {
    const h = (j: number) => hash(s * 64 + k, j, 87);
    const [ax, az] = point(step * k + BARRIER.gap / 2);
    const [bx, bz] = point(step * (k + 1) - BARRIER.gap / 2);
    const l = Math.hypot(bx - ax, bz - az) || 1;
    const [tx, tz] = [(bx - ax) / l, (bz - az) / l];
    // Across, with X × up = -t: the rings march along t and face out (shape/sweep.ts skin()).
    const X: Vec3 = [-tz, 0, tx];
    // On the lower of its ends' ground, its toe sunk into the higher.
    const g = Math.min(gy(ax, az), gy(bx, bz), gy((ax + bx) / 2, (az + bz) / 2));
    const a: Vec3 = [ax, g, az];
    const b: Vec3 = [bx, g, bz];
    const e = BARRIER.chamfer;
    const a1: Vec3 = [ax + tx * e, g, az + tz * e];
    const b1: Vec3 = [bx - tx * e, g, bz - tz * e];
    const light = CONCRETE.barrier * (1 + BARRIER.wander * (h(1) - 0.5));
    skin(
      o,
      [
        [[ax, g + high * 0.5, az]],
        ring(a, X, prof, 0.9, -e),
        ring(a1, X, prof),
        ring(b1, X, prof),
        ring(b, X, prof, 0.9, -e),
        [[bx, g + high * 0.5, bz]],
      ],
      concrete(light, g, 0.7, CONCRETE.panel),
    );
    // The armoured cap along the crown, a little short of the ends.
    const Y: Vec3 = [0, 1, 0];
    const capRing = (c: Vec3) =>
      section([c[0], g + high + cap.lift, c[2]], X, Y, cap.half, cap.high, cap.sides, cap.e);
    const [c0, c1]: Vec3[] = [
      [ax + tx * cap.inset, 0, az + tz * cap.inset],
      [bx - tx * cap.inset, 0, bz - tz * cap.inset],
    ];
    skin(
      o,
      [
        [[c0[0], g + high + cap.lift, c0[2]]],
        capRing(c0),
        capRing(c1),
        [[c1[0], g + high + cap.lift, c1[2]]],
      ],
      flat(BARRIER.steel),
    );
  }
};

/**
 * Gabion cells along the line through `pts`, `high` m high on the ground `gy`, seeded by `s`: as
 * many cells of about GABION.long as fit, side by side, a steel post at each joint. `plain` for
 * afar: fewer sides, straight, a post without its cap.
 */
export const gabion = (
  o: number[],
  pts: [number, number][],
  high: number,
  gy: Ground,
  s: number,
  plain = false,
) => {
  const { total, point } = walk(pts);
  const n = Math.max(1, Math.round(total / GABION.long));
  const step = total / n;
  for (let k = 0; k < n; k++) {
    const h = (j: number) => hash(s * 64 + k, j, 89);
    const [ax, az] = point(step * k);
    const [bx, bz] = point(step * (k + 1));
    const [cx, cz] = [(ax + bx) / 2, (az + bz) / 2];
    const l = Math.hypot(bx - ax, bz - az) || 1;
    const [tx, tz] = [(bx - ax) / l, (bz - az) / l];
    const T: Vec3 = [tx, 0, tz];
    const X: Vec3 = [-tz, 0, tx];
    const g = Math.min(gy(ax, az), gy(bx, bz), gy(cx, cz));
    const top = g + high * (0.97 + 0.06 * h(1));
    const [a, w] = [l / 2 - 0.01, GABION.half];
    // Round from T toward X: T × X = -up, so the rings, climbing, face out; the posts' X × T = up, flipped.
    const at = (y: number, k2: number) =>
      section([cx, y, cz], T, X, a * k2, w * k2, plain ? 8 : GABION.sides, GABION.e);
    const shade = 1 + GABION.wander * (h(2) - 0.5);
    // The trenches' woven cloth (trench/panel-texture.ts), each cell from its own place in it, a little askew for the
    // cells' ends; darker at the foot, where the wet earth stains the liner.
    const cloth: Paint = ([x, y, z]) => {
      const u = (x - cx) * (tx + 0.5 * X[0]) + (z - cz) * (tz + 0.5 * X[2]);
      const t = Math.min(Math.max((y - g) / 0.4, 0), 1);
      return [
        (2 * u) / WEAR.tile + 2 * h(4),
        (2 * (y - g)) / WEAR.tile + 2 * h(5),
        WEAR.cloth,
        GABION.light * shade * (0.72 + 0.28 * t),
      ];
    };
    skin(
      o,
      plain
        ? [at(g - 0.25, 1), at(top, 1)]
        : [
            at(g - 0.25, 1),
            at(g + (top - g) * 0.5, 1 + GABION.bulge),
            at(top - 0.03, 1),
            at(top, 0.97),
          ],
      cloth,
    );
    // The earth inside, a little under the rim, heaped at its middle: the trenches' own.
    const dry = 0.58 + 0.13 * h(3);
    skin(
      o,
      plain
        ? [at(top - 0.02, 0.97), [[cx, top - 0.03, cz]]]
        : [at(top - 0.02, 0.95), at(top - 0.06, 0.6), [[cx, top - 0.03, cz]]],
      () => [GABION.earth[0] * dry, GABION.earth[1] * dry, mudLayer(1), GABION.earth[2] * dry],
    );
    // The steel post at the cell's first joint (and at the last one's end).
    for (const [px, pz] of k === n - 1
      ? [
          [ax, az],
          [bx, bz],
        ]
      : [[ax, az]]) {
      const ring2 = (y: number) =>
        section([px, y, pz], X, T, GABION.post, GABION.post, plain ? 4 : 6, 1);
      skin(
        o,
        [ring2(g - 0.25), ring2(top + 0.02), ...(plain ? [] : [[[px, top + 0.04, pz] as Vec3]])],
        flat(GABION.steel),
        true,
        true,
      );
    }
  }
};
