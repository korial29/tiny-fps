// The lit fuse of the ninja's explosive bomb, and the bombs tumbling on their arcs. Solid little
// glows (layer -2), so that they are drawn where the models are: in the hand and in flight.
import { aim, basis, dress, place, smooth, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Out } from '../../verts';
import { layer } from '../../shape/emit';
import type { Lod } from '../../shape/cache';
import { FUSE, bomb, smokeBomb } from './model';

/** A grain of light, 1 m in radius, to place at its size. */
const GRAIN = dress(
  smooth(
    [
      [0, -1],
      [1, 0],
      [0, 1],
    ],
    4,
  ),
  [1, 1, 1],
);
layer(GRAIN, 0, -2);

const [HOT, EMBER] = [
  [3.2, 2.1, 0.9],
  [2.6, 1.1, 0.25],
];
/** The sparks off the end at each level of detail, each one's life (s), how far it flies (m). */
const SPARKS = [0, 2, 3];
const [LIFE, FAR] = [0.22, 0.034];

/** A number in [-1, 1] of `n`: the same each time. */
const hash = (n: number) => {
  const s = Math.sin(n * 127.1) * 43758.5453;
  return 2 * (s - Math.floor(s)) - 1;
};

/** Appends the burning end of a fuse at `at`, `k` times its size, at `clock` seconds. */
export const burning = (out: Out, at: Vec3, clock: number, lod: Lod, k = 1) => {
  const r = 0.0036 * k * (1 + 0.25 * Math.sin(clock * 61) + 0.15 * Math.sin(clock * 97));
  place(out, GRAIN, at, basis(clock * 20, 0), [0, 0, 0], r, HOT);
  for (let i = 0; i < SPARKS[lod]; i++) {
    const t = clock / LIFE + i / SPARKS[lod];
    const [born, u] = [Math.floor(t) + 31 * i, t % 1];
    const d = unit([hash(born), 0.55 + hash(born + 7), hash(born + 13)]);
    const p = at.map((v, j) => v + d[j] * FAR * k * Math.sqrt(u)) as Vec3;
    p[1] -= 0.02 * k * u * u;
    const w = 0.0011 * k * (1 - u);
    place(out, GRAIN, p, aim(d, [d[1], -d[0], 0.01]), [0, 0, 0], [w, w, 4 * w], EMBER);
  }
};

/** The way up of the fuse's end from the middle of a bomb with the axes `ax`, `k` times its size. */
export const fuseOf = (at: Vec3, [r, u, f]: Vec3[], k = 1): Vec3 =>
  at.map((v, i) => v + k * (r[i] * FUSE[0] + u[i] * FUSE[1] - f[i] * FUSE[2])) as Vec3;

/**
 * In flight a bomb is drawn this much larger, to read at a distance: its foes have to see it come.
 * It grows to it over its first metres (GROWN), not at once as it leaves the hand.
 */
const FLYING = 1.5;
const GROWN = 1.2;

/** Appends a bomb in flight at `p`, `tail` metres from its start (Orb.tail), tumbling: the smoke bomb, or the explosive one and its fuse. */
export const tumbling = (out: Out, p: Vec3, smoke: boolean, clock: number, tail: number) => {
  const k = 1 + (FLYING - 1) * Math.min(1, tail / GROWN);
  const axes = basis(clock * 3, clock * 11);
  place(out, smoke ? smokeBomb(1) : bomb(1), p, axes, [0, 0, 0], k);
  if (!smoke) {
    burning(out, fuseOf(p, axes, k), clock, 1, 2 * k);
  }
};
