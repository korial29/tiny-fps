import { TAU } from '../../shared/physics';
import type { Vec3 } from '../mesh';
import type { Out } from '../verts';
import { SHELL } from './constants';
import type { Spot } from './maths';
import { inside, normal, pow, quad, shellAt, sub, uOf, unit } from './maths';
import { cross } from '../mesh';

/** How many scratches the close helmet has, and their colours: the shell's paint worn to its grey, or scuffed paler. */
const SCRATCHES = 70;
const WORN = [
  [0.46, 0.47, 0.5],
  [0.6, 0.61, 0.64],
  [0.97, 0.97, 0.98],
];

/**
 * Thin scratches over the shell (the user, 2026-11-10), matte on the gloss: short strokes bent a
 * little, at random but the same every time, kept off the visor; a hair over the shell's surface.
 */
export const scratches = (out: Out) => {
  let seed = 0x5eed;
  const rand = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let z = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    z = (z + Math.imul(z ^ (z >>> 7), 61 | z)) ^ z;
    return ((z ^ (z >>> 14)) >>> 0) / 2 ** 32;
  };
  const a0 = Math.asin(pow((SHELL.rim + 0.015 - SHELL.c[1]) / SHELL.r[1], SHELL.e[1] / 2));
  for (let n = 0; n < SCRATCHES;) {
    const [lat, t] = [a0 + rand() * (1.35 - a0), rand()];
    const p = shellAt(lat, t);
    const keep = !(p[2] < -0.02 && inside(uOf(p), p[1], 1.6));
    const [len, wide, turn, col] = [
      0.01 + rand() * 0.03,
      0.0006 + rand() * 0.0007,
      rand() * TAU,
      WORN[Math.floor(rand() * 3)],
    ];
    const bend = (rand() - 0.5) * 0.8;
    if (!keep) {
      continue;
    }
    n++;
    const nn = normal(p);
    const e1 = unit(cross(nn, Math.abs(nn[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
    const e2 = cross(nn, e1);
    // A stroke of three pieces, on the plane touching the shell, carried back onto it.
    const pts = Array.from({ length: 4 }, (_, i) => {
      const s = (i / 3 - 0.5) * len;
      const a = turn + bend * (i / 3 - 0.5);
      const d = [0, 1, 2].map(k => p[k] + (e1[k] * Math.cos(a) + e2[k] * Math.sin(a)) * s) as Vec3;
      const m = normal(d);
      // Back onto the surface: along the normal to where the implicit form is 1, roughly.
      const [A, B, Dd] = SHELL.r;
      const [pp, q] = SHELL.e;
      const [x, y, z] = sub(d, SHELL.c);
      const f = (Math.abs(x / A) ** pp + Math.abs(z / Dd) ** pp) ** (q / pp) + Math.abs(y / B) ** q;
      const k = f ** (-1 / q);
      return [[SHELL.c[0] + x * k, SHELL.c[1] + y * k, SHELL.c[2] + z * k], m] as Spot;
    });
    for (let i = 0; i < 3; i++) {
      const [[a, m], [b]] = [pts[i], pts[i + 1]];
      const along = unit(sub(b, a));
      const side = cross(m, along).map(v => v * wide) as Vec3;
      const lift = m.map(v => v * 0.0007) as Vec3;
      const c = (o: Vec3, sgn: number): Vec3 =>
        [0, 1, 2].map(k => o[k] + lift[k] + side[k] * sgn) as Vec3;
      quad(out, [c(a, -1), c(b, -1), c(b, 1), c(a, 1)], m, col);
    }
  }
};
