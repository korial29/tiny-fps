import { TAU } from '../../shared/physics';
import type { Vec3 } from '../mesh';
import type { Out } from '../verts';
import { SHELL } from './constants';
import type { Spot } from './maths';
import { inside, normal, pow, quad, shellAt, sub, uOf, unit } from './maths';
import { cross } from '../mesh';
import { rng } from '../../shared/maths/rng';
import {
  BEHIND_VISOR,
  SCRATCHES,
  SCRATCH_BEND,
  SCRATCH_FROM,
  SCRATCH_L,
  SCRATCH_LIFT,
  SCRATCH_L_MORE,
  SCRATCH_OFF_VISOR,
  SCRATCH_SEED,
  SCRATCH_UP,
  SCRATCH_W,
  SCRATCH_W_MORE,
  WORN,
} from './data';

/**
 * Thin scratches over the shell (the user, 2026-11-10), matte on the gloss: short strokes bent a
 * little, at random but the same every time, kept off the visor; a hair over the shell's surface.
 */
export const scratches = (out: Out) => {
  const rand = rng(SCRATCH_SEED);
  const a0 = Math.asin(pow((SHELL.rim + SCRATCH_FROM - SHELL.c[1]) / SHELL.r[1], SHELL.e[1] / 2));
  for (let n = 0; n < SCRATCHES;) {
    const [lat, t] = [a0 + rand() * (SCRATCH_UP - a0), rand()];
    const p = shellAt(lat, t);
    const keep = !(p[2] < BEHIND_VISOR && inside(uOf(p), p[1], SCRATCH_OFF_VISOR));
    const [len, wide, turn, col] = [
      SCRATCH_L + rand() * SCRATCH_L_MORE,
      SCRATCH_W + rand() * SCRATCH_W_MORE,
      rand() * TAU,
      WORN[Math.floor(rand() * WORN.length)],
    ];
    const bend = (rand() - 0.5) * SCRATCH_BEND;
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
      const lift = m.map(v => v * SCRATCH_LIFT) as Vec3;
      const c = (o: Vec3, sgn: number): Vec3 =>
        [0, 1, 2].map(k => o[k] + lift[k] + side[k] * sgn) as Vec3;
      quad(out, [c(a, -1), c(b, -1), c(b, 1), c(a, 1)], m, col);
    }
  }
};
