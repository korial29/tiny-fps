// The lit fuse of the ninja's explosive bomb, and the bombs tumbling on their arcs. Solid little
// glows (layer -2), so that they are drawn where the models are: in the hand and in flight.
import { aim, basis, dress, place, smooth, unit } from '../../mesh';
import type { Vec3 } from '../../mesh';
import type { Out } from '../../verts';
import { layer } from '../../shape/emit';
import { sinHash } from '../../shape/sinhash';
import type { Lod } from '../../shape/cache';
import {
  EMBER,
  FAR,
  FLYING,
  FUSE,
  GLOW,
  GRAIN_PROFILE,
  GRAIN_SIDES,
  GROWN,
  HOT,
  LIFE,
  SPARKS,
  TUMBLE,
  FLAME_R,
  FLAME_FLICKER,
  FLAME_SPIN,
  SPARK_UP,
  SPARK_FALL,
  SPARK_W,
  SPARK_STREAK,
  SPARK_SEEDS,
} from './data';
import { kit } from '../../classes/kit';

/** A grain of light, 1 m in radius, to place at its size. */
const GRAIN = dress(smooth(GRAIN_PROFILE, GRAIN_SIDES), [1, 1, 1]);
layer(GRAIN, 0, -2);

/** A number in [-1, 1] of `n`: the same each time. */
const hash = (n: number) => 2 * sinHash(n * 127.1) - 1;

/** Appends the burning end of a fuse at `at`, `k` times its size, at `clock` seconds. */
export const burning = (out: Out, at: Vec3, clock: number, lod: Lod, k = 1) => {
  const [a1, f1, a2, f2] = FLAME_FLICKER;
  const r = FLAME_R * k * (1 + a1 * Math.sin(clock * f1) + a2 * Math.sin(clock * f2));
  place(out, GRAIN, at, basis(clock * FLAME_SPIN, 0), [0, 0, 0], r, HOT);
  for (let i = 0; i < SPARKS[lod]; i++) {
    const t = clock / LIFE + i / SPARKS[lod];
    const [s0, s1, s2] = SPARK_SEEDS;
    const [born, u] = [Math.floor(t) + s0 * i, t % 1];
    const d = unit([hash(born), SPARK_UP + hash(born + s1), hash(born + s2)]);
    const p = at.map((v, j) => v + d[j] * FAR * k * Math.sqrt(u)) as Vec3;
    p[1] -= SPARK_FALL * k * u * u;
    const w = SPARK_W * k * (1 - u);
    place(out, GRAIN, p, aim(d, [d[1], -d[0], 0.01]), [0, 0, 0], [w, w, SPARK_STREAK * w], EMBER);
  }
};

/** The way up of the fuse's end from the middle of a bomb with the axes `ax`, `k` times its size. */
export const fuseOf = (at: Vec3, [r, u, f]: Vec3[], k = 1): Vec3 =>
  at.map((v, i) => v + k * (r[i] * FUSE[0] + u[i] * FUSE[1] - f[i] * FUSE[2])) as Vec3;

/** Appends a bomb in flight at `p`, `tail` metres from its start (Orb.tail), tumbling: the smoke bomb, or the explosive one and its fuse. */
export const tumbling = (out: Out, p: Vec3, smoke: boolean, clock: number, tail: number) => {
  const k = 1 + (FLYING - 1) * Math.min(1, tail / GROWN);
  const axes = basis(clock * TUMBLE[0], clock * TUMBLE[1]);
  place(out, smoke ? kit.ninja.smokeBomb(1) : kit.ninja.bomb(1), p, axes, [0, 0, 0], k);
  if (!smoke) {
    burning(out, fuseOf(p, axes, k), clock, 1, GLOW * k);
  }
};
