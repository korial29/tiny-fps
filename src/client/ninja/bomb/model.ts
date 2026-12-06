// The ninja's bombs (the user, 2026-12-04), each in its own frame, its middle at the origin and its
// fuse up: the explosive one, a horoku, a round shell of fired clay bound in pale cord, and the smoke
// bomb, smaller, dark and lacquered. The two must read apart at a glance, in the hand and in flight.
import { TAU } from '../../../shared/physics';
import { GLOSS, STRIDE, WEAVE, basis, dress, place, smooth, solid } from '../../mesh';
import type { Vec3 } from '../../mesh';
import { once } from '../../shape/cache';
import { layer } from '../../shape/emit';
import { lathe, ring } from '../../shape/lathe';
import { CORD, LACQUER, NINJA_IRON } from '../parts';
import type { Lod } from '../../shape/cache';

/** The shells' radii (m), the explosive one 9 cm across. */
const BOMB_R = 0.045;
const SMOKE_BOMB_R = 0.04;
/** The end of the explosive one's fuse, which burns. */
export const FUSE: Vec3 = [0.005, 0.073, 0];

/** Fired clay, and the hemp cord round it. */
const CLAY = [0.36, 0.18, 0.1];
const HEMP = [0.66, 0.52, 0.3];

/** By level of detail: the shell's sides and rows, a cord's sides and the steps over its back. */
const DETAIL = [
  [9, 5, 8, 2],
  [12, 7, 14, 2],
  [22, 11, 18, 2],
];
/** How far a cord stands out of the shell, and half its width (m). */
const ROPE = [0.0038, 0.0042];

/** Upright axes: what is lathed along them stands up. */
const UP = basis(0, Math.PI / 2);

/** Multiplies the colour of each vertex of `v` from the float `from` on by `k` of its place. */
const shade = (v: number[], from: number, k: (x: number, y: number, z: number) => number) => {
  for (let i = from; i < v.length; i += STRIDE) {
    const s = k(v[i], v[i + 1], v[i + 2]);
    v[i + 6] *= s;
    v[i + 7] *= s;
    v[i + 9] *= s;
  }
};

/** A cord round the shell, square to the forward of `axes`: only its back, the rest is in the clay. */
const cord = (out: number[], lod: Lod, axes: [Vec3, Vec3, Vec3]) => {
  const [, , sides, steps] = DETAIL[lod];
  const back = Array.from({ length: steps + 1 }, (_, i): [number, number] => {
    const a = Math.PI * (i / steps - 0.5);
    return [BOMB_R - 0.0006 + ROPE[0] * Math.cos(a), ROPE[1] * Math.sin(a)];
  });
  const v = dress(smooth(back, sides), HEMP);
  // Its strands: light and dark in turn along it.
  shade(v, 0, (x, y) => (Math.round((Math.atan2(y, x) / TAU) * sides) & 1 ? 0.5 : 1));
  place(out, v, [0, 0, 0], axes, [0, 0, 0], 1);
};

/** The explosive bomb. */
export const bomb = (lod: Lod): number[] =>
  once(`bomb ${lod}`, () => {
    const out: number[] = [];
    const [sides, rows] = DETAIL[lod];
    const shell = Array.from({ length: rows + 1 }, (_, i): [number, number] => {
      const a = (i * Math.PI) / rows;
      return [BOMB_R * Math.sin(a), -BOMB_R * Math.cos(a)];
    });
    place(out, dress(smooth(shell, sides), CLAY), [0, 0, 0], UP, [0, 0, 0], 1);
    // The kiln's marks: darker round the mouth, and here and there.
    shade(
      out,
      0,
      (x, y, z) =>
        1 -
        0.4 * Math.max(0, y / BOMB_R - 0.55) -
        0.1 * Math.sin(x * 90 + 1) * Math.sin(z * 70 + y * 60),
    );
    // Three turns of the cord, leaning round the shell; far, one less: what shows there is the shell.
    for (let i = 0; i < (lod ? 3 : 2); i++) {
      cord(out, lod, basis((i * TAU) / 3, 0.62));
    }
    // The knot over the mouth, where the cords cross, and the fuse out of it, leaning a little.
    const high = BOMB_R + ROPE[0];
    const knot: [number, number][] = [
      [0.01, -0.005],
      [0.0085, 0.003],
      [0, 0.0055],
    ];
    if (lod) {
      lathe(out, knot, lod, [0, high, 0], HEMP, -1, UP, 1, -1);
    }
    const fuse: [number, number][] = [
      [0.0034, -0.004],
      [0.0028, 0.024],
      [0, 0.0255],
    ];
    const from = out.length;
    lathe(out, fuse, lod, [0, high, 0], CORD, -1, basis(-Math.PI / 2, 1.36), 1, -1);
    shade(out, from, (_x, y) => (y > FUSE[1] - 0.006 ? 0.4 : 1.6));
    return out;
  });

/** A smoke bomb: a round shell of dark clay, a lacquered band and a short fuse. */
export const smokeBomb = (lod: Lod): number[] =>
  once(`smoke ${lod}`, () => {
    const out: number[] = [];
    // The shell: a sphere lathed about its upright axis, a little flattened, finer than the
    // level's own sides (the user: round, not faceted).
    const n = 4 + 3 * lod;
    const shell = Array.from({ length: n + 1 }, (_, i): [number, number] => {
      const a = (i * Math.PI) / n;
      return [SMOKE_BOMB_R * Math.sin(a), 0.037 * (1 - Math.cos(a))];
    });
    lathe(out, shell, lod, [0, -0.037, 0], NINJA_IRON, -1, UP, 1, 2 + 3 * lod);
    // A lacquered band round its middle, and a collar where the fuse goes in.
    ring(out, 0.0395, 0.004, lod, [0, 0, 0], UP, LACQUER, GLOSS);
    ring(out, 0.008, 0.004, lod, [0, 0.036, 0], UP, LACQUER, GLOSS);
    // The fuse: a short cord, rounded at its end, leaning a little.
    const from = out.length;
    place(
      out,
      solid(lod, 0.028, [0.0035, 0.003], [0, 1]),
      [0, 0.036, 0],
      basis(0, 1.35),
      [0, 0, 0],
      1,
      CORD,
    );
    layer(out, from, WEAVE);
    return out;
  });
