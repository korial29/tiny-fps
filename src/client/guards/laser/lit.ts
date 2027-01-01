// The weapons of energy drawn this frame (the halberds, guards/draw.ts; the Jarl's, jarl/light.ts), for their blades to be blended over it (over.ts).
import type { Vec3 } from '../../mesh';
import type { Quat } from '../../rig';
import { LASER } from '../data/laser';

export interface Lit {
  at: Vec3;
  q: Quat;
  /** How much of its light is left, 0 to 1. */
  k: number;
  /** How charged they are, 0 as ever to 1: whiter, their halo wider (specials/blade.ts). */
  c: number;
  /** How far from the eye, squared: the pass's own. */
  d: number;
}
/** Kept from frame to frame: `n` of them are this frame's. */
export interface Lights {
  n: number;
  all: Lit[];
}
/** Room for `most` lit at once. */
export const lights = (most: number): Lights => ({
  n: 0,
  all: Array.from({ length: most }, (): Lit => ({
    at: [0, 0, 0],
    q: [0, 0, 0, 1],
    k: 0,
    c: 0,
    d: 0,
  })),
});
/** The halberds: more than ever fight. */
export const lit = lights(12);

/** One whose own 0 (a halberd's butt) is at `at`, turned `q`, its light at `k`, charged by `c`; among `to`. */
export const light = (at: Vec3, q: Quat, k: number, c = 0, to = lit): void => {
  if (to.n === to.all.length || k <= 0) {
    return;
  }
  const l = to.all[to.n++];
  for (let i = 0; i < 3; i++) {
    l.at[i] = at[i];
  }
  for (let i = 0; i < 4; i++) {
    l.q[i] = q[i];
  }
  l.k = k;
  l.c = c;
};

/** How much of its light a halberd has `t` seconds after it was let go of, 0 to 1. */
export const powerAt = (t: number): number => {
  const { fails } = LASER;
  for (let i = 1; i < fails.length; i++) {
    const [[t0, a], [t1, b]] = [fails[i - 1], fails[i]];
    if (t < t1) {
      return a + ((b - a) * (t - t0)) / (t1 - t0);
    }
  }
  return 0;
};
