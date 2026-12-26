// Kazehime's wheel (docs/KAZEHIME.md): a ring of upright blades at the rule's own radius and height, as it runs out;
// three doors in it, at the rule's own bearings, whose posts and floor say where to stand. A cover stops what is behind it.
import { GALE, THICK, WHEEL } from '../../../shared/boss/kaze/data';
import { doorOff, footOf, reachOf } from '../../../shared/boss/kaze/gales';
import { TICK_HZ } from '../../../shared/constants/core';
import type { World } from '../../../shared/world';
import type { Vec3 } from '../../mesh';
import { room } from '../../verts';
import type { Out } from '../../verts';
import { RIBBON, ribbon } from '../storm/ribbon';
import { chevron, strip } from '../storm/shapes';
import { POINT, point } from '../storm/write';
import { GALES, JADE, JADE_DIM, RINGS, ROSE, ROSE_DIM, STEP, WHEEL_SIDES } from './data';
import type { Motes } from './data';
import { FLAT, GROUND, QUAD, clear } from './place';
import { round } from './track';
import type { Track } from './track';

const TURN = 2 * Math.PI;
const N = WHEEL_SIDES;
const MOST =
  N * (12 * POINT + QUAD) + WHEEL.doors * (4 * RIBBON + 3 * QUAD + RINGS.chevrons * 12 * POINT);

export const createWheel = (world: World, motes: Motes) => {
  /** How far each side of each ring goes before a cover or a wall, and whether it was stopped; the throw they are of. */
  const free = new Float64Array(GALES * N);
  const of = new Int32Array(GALES).fill(-1);
  const off = new Uint8Array(GALES * N);

  return (out: Out, T: Track, eye: Vec3, now: number): void => {
    for (let n = 0; n < T.gales.length; n++) {
      const g = T.gales[n];
      if (!g.on || !round(g)) {
        continue;
      }
      if (of[n] !== g.n) {
        of[n] = g.n;
        for (let i = 0; i < N; i++) {
          const b = ((i + 0.5) * TURN) / N;
          free[n * N + i] = clear(world, g.x, g.z, -Math.sin(b), -Math.cos(b), 1, WHEEL.range);
          off[n * N + i] = 0;
        }
      }
      const t = Math.max(0, (now - g.at) * TICK_HZ);
      const r = reachOf(GALE.WHEEL, t);
      if (r > WHEEL.range) {
        continue;
      }
      const told = Math.min(1, t / WHEEL.wind);
      const foot = footOf(g.y, GROUND, r);
      const h = WHEEL.h * Math.min(0.2 + 0.8 * told, (WHEEL.range - r) / 0.6);
      const a = room(out, MOST);
      let w = out.length;
      const y = FLAT + STEP;
      const at = (b: number, d: number) => [g.x - Math.sin(b) * d, g.z - Math.cos(b) * d] as const;
      for (let i = 0; i < N; i++) {
        const b = ((i + 0.5) * TURN) / N;
        if (Math.abs(doorOff(g, b)) <= WHEEL.open / 2) {
          continue;
        }
        if (free[n * N + i] < r - 1e-3) {
          if (!off[n * N + i]) {
            off[n * N + i] = 1;
            const [x, z] = at(b, free[n * N + i] - 0.1);
            motes.burst('air', 2, x, GROUND + 0.5 + (i % 3) * 0.6, z, 2, 1.5, GROUND, now);
          }
          continue;
        }
        // Each a blade that leans the way the ring turns, a point at its top.
        const side = TURN / N;
        const lean = RINGS.lean * side * (1 + 0.35 * Math.sin(i * 2.4 + now * 11));
        const [p, q] = [b - (side * RINGS.wide) / 2, b + (side * RINGS.wide) / 2];
        const [p0, q0, m0] = [at(p, r), at(q, r), at(b + lean * 0.35, r + THICK)];
        const [top, m1] = [at(b + lean, r - THICK), at(b + lean * 0.6, r + THICK * 0.6)];
        const mid = foot + h * 0.45;
        const tall = h * (i % 2 ? 1 : 0.8);
        w = point(a, w, p0[0], foot, p0[1], RINGS.foot);
        w = point(a, w, q0[0], foot, q0[1], RINGS.foot);
        w = point(a, w, m1[0], mid, m1[1], ROSE);
        w = point(a, w, p0[0], foot, p0[1], RINGS.foot);
        w = point(a, w, m1[0], mid, m1[1], ROSE);
        w = point(a, w, m0[0], mid * 0.98 + foot * 0.02, m0[1], ROSE);
        w = point(a, w, m0[0], mid, m0[1], ROSE);
        w = point(a, w, m1[0], mid, m1[1], ROSE);
        w = point(a, w, top[0], foot + tall, top[1], RINGS.top);
        if (t >= WHEEL.wind) {
          // The floor it holds.
          const [e0, e1] = [r - THICK, r + THICK];
          const [A, B, C, D] = [
            at(b - side / 2, e0),
            at(b - side / 2, e1),
            at(b + side / 2, e1),
            at(b + side / 2, e0),
          ];
          w = point(a, w, A[0], y, A[1], ROSE_DIM);
          w = point(a, w, B[0], y, B[1], ROSE);
          w = point(a, w, C[0], y, C[1], ROSE);
          w = point(a, w, A[0], y, A[1], ROSE_DIM);
          w = point(a, w, C[0], y, C[1], ROSE);
          w = point(a, w, D[0], y, D[1], ROSE_DIM);
        }
      }
      for (let k = 0; k < WHEEL.doors; k++) {
        const b = g.yaw + (k * TURN) / WHEEL.doors;
        const i = ((Math.round((b / TURN) * N - 0.5) % N) + N) % N;
        const far = Math.min(free[n * N + i], WHEEL.range);
        if (far < r + 0.3) {
          continue;
        }
        // The way through, on the floor ahead of the ring: longer while it is told.
        const to = Math.min(far, r + RINGS.ahead * (1 + (1 - told)) * Math.min(1, told * 2.5));
        for (let s = -1; s <= 1; s += 2) {
          const e = b + (s * WHEEL.open) / 2;
          const [p, q] = [at(e, r), at(e, to)];
          w = strip(a, w, p[0], y + STEP, p[1], q[0], q[1], RINGS.post, JADE, eye);
          w = ribbon(
            a,
            w,
            p[0],
            foot,
            p[1],
            p[0],
            foot + h * 1.08,
            p[1],
            RINGS.post,
            RINGS.post,
            JADE_DIM,
            JADE,
            eye,
          );
        }
        for (let c = 0; c < RINGS.chevrons; c++) {
          // They come in to her: through it.
          const u = (((c - now * 1.5) % RINGS.chevrons) + RINGS.chevrons) % RINGS.chevrons;
          const d = r + 0.4 + ((to - r - 0.6) * u) / RINGS.chevrons;
          if (d < r + 0.3) {
            continue;
          }
          const [x, z] = at(b, d);
          const [fx, fz] = [Math.sin(b), Math.cos(b)];
          w = chevron(a, w, x, y + STEP, z, fx * 0.42, fz * 0.42, fz * 0.5, -fx * 0.5, JADE);
        }
      }
      out.length = w;
    }
  };
};
