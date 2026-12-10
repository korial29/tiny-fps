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
import {
  BAND,
  BOMB_R,
  BURNT,
  CLAY,
  COLLAR,
  DETAIL,
  FUSE,
  FUSE_CORD,
  FUSE_LEAN,
  HEMP,
  KNOT,
  ROPE,
  SMOKE_BOMB_R,
  SMOKE_SHELL,
  SUNK,
  TURNS,
  TURN_LEAN,
  SPREAD,
  SMOKE_FUSE_LONG,
  SMOKE_FUSE_RADII,
  SMOKE_FUSE_LEAN,
} from './data';
import { FIRED, TWINE } from './glsl';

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

/**
 * Gives the vertices of `v` from the float `from` on the layer of fired clay (glsl.ts): each one's
 * place on the unit sphere in its colour, CLAY plus SPREAD times it.
 */
const fired = (v: number[], from: number) => {
  for (let i = from; i < v.length; i += STRIDE) {
    const k = SPREAD / Math.hypot(v[i], v[i + 1], v[i + 2]);
    [v[i + 6], v[i + 7], v[i + 8], v[i + 9]] = [
      CLAY[0] + k * v[i],
      CLAY[1] + k * v[i + 1],
      FIRED,
      CLAY[2] + k * v[i + 2],
    ];
  }
};

/** A cord round the shell, square to the forward of `axes`: only its back, the rest is in the clay. */
const cord = (out: number[], lod: Lod, axes: [Vec3, Vec3, Vec3]) => {
  const [, , sides, steps] = DETAIL[lod];
  const back = Array.from({ length: steps + 1 }, (_, i): [number, number] => {
    const a = Math.PI * (i / steps - 0.5);
    return [BOMB_R - SUNK + ROPE[0] * Math.cos(a), ROPE[1] * Math.sin(a)];
  });
  const v = smooth(back, sides);
  // Its twist, worked per pixel (glsl.ts): across it, and the sine and cosine of the way round.
  const twine: number[] = [];
  for (let i = 0; i < v.length; i += 6) {
    const [x, y, z] = [v[i], v[i + 1], v[i + 2]];
    const k = SPREAD / (Math.hypot(x, y) || 1);
    twine.push(
      ...v.slice(i, i + 6),
      HEMP[0] - (SPREAD * z) / ROPE[1],
      HEMP[1] + k * y,
      TWINE,
      HEMP[2] + k * x,
    );
  }
  place(out, twine, [0, 0, 0], axes, [0, 0, 0], 1);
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
    fired(out, 0);
    // Three turns of the cord, leaning round the shell; far, one less: what shows there is the shell.
    for (let i = 0; i < (lod ? TURNS : TURNS - 1); i++) {
      cord(out, lod, basis((i * TAU) / TURNS, TURN_LEAN));
    }
    // The knot over the mouth, where the cords cross, and the fuse out of it, leaning a little.
    const high = BOMB_R + ROPE[0];
    if (lod) {
      const knot = out.length;
      lathe(out, KNOT, lod, [0, high, 0], HEMP, -1, UP, 1, -1);
      // Twined as the cords are: its strands lean round it, across it from its foot to its top.
      for (let i = knot; i < out.length; i += STRIDE) {
        const [x, y, z] = [out[i], out[i + 1] - high, out[i + 2]];
        const k = SPREAD / (Math.hypot(x, z) || 1);
        const across = Math.max(-1, Math.min(1, y / KNOT[2][1]));
        [out[i + 6], out[i + 7], out[i + 8], out[i + 9]] = [
          HEMP[0] + SPREAD * across,
          HEMP[1] + k * z,
          TWINE,
          HEMP[2] + k * x,
        ];
      }
    }
    const from = out.length;
    lathe(out, FUSE_CORD, lod, [0, high, 0], CORD, -1, basis(-Math.PI / 2, FUSE_LEAN), 1, -1);
    shade(out, from, (_x, y) => (y > FUSE[1] - BURNT[0] ? BURNT[1] : BURNT[2]));
    return out;
  });

/** A smoke bomb: a round shell of dark clay, a lacquered band and a short fuse. */
export const smokeBomb = (lod: Lod): number[] =>
  once(`smoke ${lod}`, () => {
    const out: number[] = [];
    // The shell: a sphere lathed about its upright axis, a little flattened, finer than the
    // level's own sides (the user: round, not faceted).
    const { rows, half, more } = SMOKE_SHELL;
    const n = 4 + rows * lod;
    const shell = Array.from({ length: n + 1 }, (_, i): [number, number] => {
      const a = (i * Math.PI) / n;
      return [SMOKE_BOMB_R * Math.sin(a), half * (1 - Math.cos(a))];
    });
    lathe(out, shell, lod, [0, -half, 0], NINJA_IRON, -1, UP, 1, more[0] + more[1] * lod);
    // A lacquered band round its middle, and a collar where the fuse goes in.
    ring(out, BAND[0], BAND[1], lod, [0, BAND[2], 0], UP, LACQUER, GLOSS);
    ring(out, COLLAR[0], COLLAR[1], lod, [0, COLLAR[2], 0], UP, LACQUER, GLOSS);
    // The fuse: a short cord, rounded at its end, leaning a little.
    const from = out.length;
    place(
      out,
      solid(lod, SMOKE_FUSE_LONG, SMOKE_FUSE_RADII, [0, 1]),
      [0, COLLAR[2], 0],
      basis(0, SMOKE_FUSE_LEAN),
      [0, 0, 0],
      1,
      CORD,
    );
    layer(out, from, WEAVE);
    return out;
  });
