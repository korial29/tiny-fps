// The debris a weak spot throws as it is struck and as it breaks: chips that fly, tumble and fall, matt, one
// store for all of them, written over in place: nothing is allocated as they fly.
import { STRIDE } from '../../mesh';
import { room } from '../../verts';
import type { Out } from '../../verts';
import { chance } from '../stuff';
import { BURST, CHIP } from './data';
import type { Weak } from '../../../shared/infiltration/types';

/** Floats of a chip: its place, its speed, when it was born, its size, its turn, its floor, its colour. */
const CHIPS = 13;
const G = 14;
/** The corners of a chip, a flat splinter with four faces. */
const CORNERS = [
  [1, 0, 0.1],
  [-0.7, 0.5, 0.2],
  [-0.5, -0.7, -0.1],
  [0.1, 0.1, -0.6],
];
const FACES = [
  [0, 1, 2],
  [0, 3, 1],
  [1, 3, 2],
  [2, 3, 0],
];

/** `chips`: a dress's colours in place of CHIP's. */
export const createBurst = (chips?: Partial<typeof CHIP>) => {
  const a = new Float32Array(BURST.most * CHIPS).fill(0);
  for (let i = 0; i < BURST.most; i++) {
    a[i * CHIPS + 6] = -Infinity;
  }
  let next = 0;
  const p = new Float32Array(12);
  return {
    /** `n` chips of `kind` from about (x, y, z), `wide` round it, out along x `way` and up, to fall on `floor`. */
    add: (
      kind: Weak['kind'],
      n: number,
      x: number,
      y: number,
      z: number,
      wide: number,
      way: number,
      floor: number,
      now: number,
    ) => {
      for (let i = 0; i < n; i++) {
        const o = next * CHIPS;
        const c = (k: number) => chance(next, k, 89 + i);
        next = (next + 1) % BURST.most;
        const v = BURST.speed * (0.4 + 0.8 * c(1));
        a[o] = x;
        a[o + 1] = Math.max(floor + 0.05, y + wide * (2 * c(2) - 1));
        a[o + 2] = z + wide * 0.8 * (2 * c(3) - 1);
        a[o + 3] = v * (c(4) < 0.7 ? way : -way) * (0.4 + c(5));
        a[o + 4] = v * (c(6) - 0.15);
        a[o + 5] = v * (c(7) - 0.5);
        a[o + 6] = now;
        a[o + 7] = BURST.size * (0.35 + c(8));
        a[o + 8] = 14 * (c(9) - 0.5);
        a[o + 9] = floor;
        const shade = 0.7 + 0.5 * c(10);
        for (let k = 0; k < 3; k++) {
          a[o + 10 + k] = (chips?.[kind] ?? CHIP[kind])[k] * shade;
        }
      }
    },
    draw: (out: Out, now: number) => {
      for (let i = 0; i < BURST.most; i++) {
        const o = i * CHIPS;
        const t = now - a[o + 6];
        if (!(t >= 0 && t < BURST.life)) {
          continue;
        }
        // Smaller as it goes, lying where it fell.
        const r = a[o + 7] * Math.min(1, (BURST.life - t) * 4);
        const y = Math.max(a[o + 9] + r * 0.4, a[o + 1] + a[o + 4] * t - (G / 2) * t * t);
        const [x, z] = [a[o] + a[o + 3] * t, a[o + 2] + a[o + 5] * t];
        const [c, s] = [Math.cos(a[o + 8] * t), Math.sin(a[o + 8] * t)];
        for (let k = 0; k < 4; k++) {
          const q = CORNERS[k];
          p[k * 3] = x + r * (q[0] * c - q[1] * s);
          p[k * 3 + 1] = y + r * (q[0] * s + q[1] * c);
          p[k * 3 + 2] = z + r * q[2];
        }
        const to = room(out, 12 * STRIDE);
        let w = out.length;
        for (const f of FACES) {
          const [f0, f1, f2] = [f[0] * 3, f[1] * 3, f[2] * 3];
          const [ux, uy, uz] = [p[f1] - p[f0], p[f1 + 1] - p[f0 + 1], p[f1 + 2] - p[f0 + 2]];
          const [vx, vy, vz] = [p[f2] - p[f0], p[f2 + 1] - p[f0 + 1], p[f2 + 2] - p[f0 + 2]];
          const [nx, ny, nz] = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
          const l = Math.hypot(nx, ny, nz) || 1;
          for (const at of f) {
            to[w++] = p[at * 3];
            to[w++] = p[at * 3 + 1];
            to[w++] = p[at * 3 + 2];
            to[w++] = nx / l;
            to[w++] = ny / l;
            to[w++] = nz / l;
            to[w++] = a[o + 10];
            to[w++] = a[o + 11];
            to[w++] = -1;
            to[w++] = a[o + 12];
          }
        }
        out.length = w;
      }
    },
  };
};
